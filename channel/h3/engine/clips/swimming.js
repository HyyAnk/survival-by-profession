// The shoulder turns through 360° per crawl. Bake dense quaternions so the last frame never unwinds.
import { qposeFromPose, smooth01 } from "../motion.js";

const tau = 2 * Math.PI;
const { sin, cos } = Math;
function sampleLoop(sample, n = 36) {
  const channels = {};
  for (let j = 0; j < n; j++) {
    const pose = sample(tau * j / n), p = qposeFromPose(pose);
    for (const k of Object.keys(pose)) {
      const values = (p.q[k] ?? p.pos[k])?.toArray() ?? [p.n[k]];
      (channels[k] ??= []).push(...values);
    }
  }
  return { n, channels };
}

function stroke(t, style) {
  const back = style === "back" || style === "tow" || style === "float";
  const side = style === "side" || style === "hurt";
  const submerged = style === "deep" || style === "glide";
  const paired = ["breast", "fly", "deep"].includes(style);
  const slow = style === "tired" || style === "pack";
  const breath = Math.max(0, sin(t - 0.3)) ** 2;
  const pitch = submerged ? 1.55 : back ? 1.4 : slow ? 1.1 : 1.36;
  const roll = back ? Math.PI : side ? 1.03 : paired ? 0 : 0.36 * sin(t);
  const p = {
    pelvisPos: [0, 0.55 + 0.028 * sin(2 * t), 0], pelvisRot: [pitch, roll, 0],
    lowSpineRot: [paired ? -0.13 * sin(t) : -0.07, 0, 0],
    upChestRot: [back ? 0.1 : submerged ? 0 : -0.14 - 0.11 * breath, paired ? 0 : 0.1 * sin(t), 0],
    headRot: [back ? 0.12 : submerged ? -0.24 : -0.65, back || paired ? 0 : 0.68 * breath, 0],
  };
  for (const [s, sign] of [["L", 1], ["R", -1]]) {
    const a = t + (paired || sign > 0 ? 0 : Math.PI);
    const kick = sin((paired || side ? 1 : 3) * t) * (paired ? 1 : sign);
    const pull = (1 - cos(a)) / 2;
    const frog = style === "breast" || style === "deep";
    const draw = frog ? Math.max(0, -sin(t + 0.72)) ** 2 : 0;
    p["hip" + s] = [-0.22 * kick - 0.82 * draw, sign * draw * 0.2, sign * (0.07 + 0.37 * draw)];
    p["knee" + s] = 0.16 + 1.45 * draw + 0.34 * Math.max(0, kick);
    p["ankle" + s] = 1.0 - draw;
    let angle = back ? Math.PI - a : a - Math.PI;
    let spread = 0.22 + 0.27 * pull, elbow = -0.18 - 0.74 * sin(a) ** 2;
    if (frog || side || slow || style === "tow") {
      angle = -2.95 + (slow ? 1.35 : 2.1) * pull;
      spread = 0.33 + (frog ? 0.97 : 0.52) * Math.max(0, sin(a));
      elbow = -0.24 - 1.26 * Math.max(0, -sin(a));
    }
    if (style === "glide" || (style === "side" && sign > 0)) { angle = -3.02; spread = 0.12; elbow = -0.12; }
    if ((style === "hurt" || style === "tow") && sign < 0) { angle = -0.32; spread = 0.46; elbow = -0.8; }
    if (style === "float") {
      angle = -0.09 + 0.07 * sin(a); spread = 0.15; elbow = -0.23;
      p["hip" + s] = [0.02 * kick, 0, sign * 0.08];
      p["knee" + s] = 0.16 + 0.06 * kick;
    }
    p["sh" + s] = [angle, 0, sign * spread];
    p["el" + s] = elbow;
    p["wrist" + s] = [0.14 * cos(a), 0, 0.13 * sign];
  }
  return p;
}

function tread(t, mode) {
  const rush = mode === "panic", rest = mode === "rest";
  const p = {
    pelvisPos: [0, 0.94 + (rush ? 0.07 : 0.028) * sin(2 * t), 0],
    pelvisRot: [rest ? -0.38 : 0.06, 0.12 * sin(t), 0.04 * cos(t)],
    upChestRot: [-0.13, 0, 0], headRot: [rest ? -0.34 : -0.14, mode === "scan" ? 0.94 * sin(t) : 0.08 * cos(t), 0],
  };
  for (const [s, sign] of [["L", 1], ["R", -1]]) {
    const a = t + (sign < 0 ? Math.PI : 0);
    p["hip" + s] = [-0.54 + 0.38 * cos(a), sign * 0.24 * sin(a), sign * (0.31 + 0.2 * sin(a))];
    p["knee" + s] = 0.92 - 0.65 * cos(a - 0.5);
    p["ankle" + s] = 0.52 + 0.35 * sin(a);
    p["sh" + s] = [-0.95 + (rush ? 0.91 : 0.33) * sin(a), 0, sign * (1.1 + 0.29 * cos(t))];
    p["el" + s] = -0.77 + 0.38 * sin(t);
    p["wrist" + s] = [0.25 * cos(t), 0, sign * 0.4];
  }
  return p;
}
const water = { upperOwn: true, aquatic: true, hands: "flat", expr: "focused" };
const swim = (id, label, dur, stride, depth = 0.68) => ({
  ...water, name: "swim_" + id, label, kind: "cycle", dur, stride, floatY: depth,
  dense: sampleLoop(t => stroke(t, id)), expr: ["tired", "hurt"].includes(id) ? "grim" : "focused",
  events: [{ u: 0.02, name: "stroke_l" }, { u: 0.52, name: "stroke_r" }],
});
const hold = (id, label, dur, floatY) => ({
  ...water, name: "swim_" + id, label, kind: "pose", dur, floatY,
  dense: sampleLoop(t => tread(t, id)), expr: id === "panic" ? "panic" : "focused",
});
function change(id, label, dur, floatY, from, to, bend) {
  const keys = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, k = smooth01(u);
    const pose = {};
    for (const key of new Set([...Object.keys(from), ...Object.keys(to)])) {
      const a = from[key] ?? to[key], b = to[key] ?? from[key];
      pose[key] = Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * k) : a + (b - a) * k;
    }
    pose.upChestRot[0] += bend * sin(u * Math.PI);
    keys.push({ u, pose });
  }
  return { ...water, name: "swim_" + id, label, kind: "oneshot", dur, floatY, keys };
}
const upright = tread(0, "tread"), deep = stroke(0, "glide"), front = stroke(0, "breast");
export const SWIMMING_CLIPS = [
  swim("crawl", "Bơi sải", 1.32, 1.93), swim("back", "Bơi ngửa", 1.72, 1.72, 0.54),
  swim("breast", "Bơi ếch, ngụp thở", 1.85, 1.8), swim("fly", "Bơi bướm", 1.28, 1.81),
  swim("side", "Bơi nghiêng", 1.8, 1.4), swim("hurt", "Bơi nghiêng, giữ tay đau", 2.15, 1.13),
  swim("tired", "Bơi đuối sức", 2.28, 0.95, 0.81), swim("pack", "Bơi mang ba lô", 1.77, 1.02, 0.86),
  swim("tow", "Bơi ngửa kéo người", 1.86, 1.14, 0.55),
  swim("float", "Nằm ngửa được kéo đi", 2.15, 1.31, 0.52),
  swim("deep", "Bơi ếch dưới nước", 1.83, 1.92, 1.78), swim("glide", "Lướt ngầm đạp chân", 1.44, 2.06, 1.64),
  hold("tread", "Đạp nước tại chỗ", 1.64, 1.23), hold("scan", "Nổi quan sát", 2.95, 1.21),
  hold("panic", "Quẫy nước hoảng loạn", 0.97, 1.29), hold("rest", "Ngả người lấy hơi", 2.62, 1.24),
  change("dive", "Chúi người lặn", 1.2, 1.64, upright, deep, 0.42),
  change("surface", "Ngẩng lên ngoi thở", 1.08, 1.2, deep, upright, -0.25),
  change("push", "Đạp người rời thành", 0.85, 0.69, upright, front, 0.19),
  change("stop", "Thu chân đứng nước", 0.92, 1.23, front, upright, -0.14),
  change("entry", "Chạm nước và nổi lên", 1.12, 1.24, { ...upright, pelvisPos: [0, 1.48, 0], kneeL: 0.1, kneeR: 0.1 }, upright, 0.3),
];
