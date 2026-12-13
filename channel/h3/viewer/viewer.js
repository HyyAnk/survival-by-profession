// H3 character viewer: orbit a figure, switch rig / outfit / expression / pose / look, drive single joints.
// Served by `node pipeline/h3/viewer.mjs` (static, read-only: it never writes project files).
import * as THREE from "../vendor/three.module.js";
import { OrbitControls } from "../vendor/addons/controls/OrbitControls.js";
import { makeToonGradient, makeScorchShieldTexture, loadImageTexture } from "../engine/materials.js";
import { createH3Renderer, createOutlineComposer } from "../engine/renderer.js";
import { createCineComposer } from "../engine/cine.js";
import { applyPoseState, neutralPoseState, setPistolHolstered } from "../engine/rig.js";
import { createFigure3 } from "../engine/rig3.js";
import { preloadRigAssets } from "../engine/assets.js";
import { evalStandAlert, evalTacticalWalk, evalZombieSprint, evalTacticalAim, evalStaggerBack } from "../engine/anim.js";
// Motion mode (the motion core): clips, crossfades, layers, foot pinning — docs/h3-architecture.md "Motion core"
import { clipCatalog, getClip } from "../engine/clips/index.js";
import { dimsFromFig } from "../engine/motion-ik.js";
import { compileTrack, evalTrack, applyTrackResult, worldJoints, firstEvent, speedAt } from "../engine/motion-track.js";
import { attachLongGun, applyProps } from "../engine/motion-props.js";

const errBox = document.getElementById("err");
const showError = (e) => {
  errBox.style.display = "block";
  errBox.textContent = String(e && e.stack ? e.stack : e);
};
window.addEventListener("error", (e) => showError(e.error || e.message));
window.addEventListener("unhandledrejection", (e) => showError(e.reason));

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------
const RIGS = [["d", "D — rig H3 (duy nhất từ 2026-12-10)"]];
const OUTFITS = {
  survivor: ["Người sống sót (áo trùm, mũ, ba lô)", { hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737" }],
  police: ["Cảnh sát cơ động (áo giáp, mũ bảo hộ, súng)", { shirt: "#2b4257", vest: "#1a2026", helmet: "#1d2329", trousers: "#1c2530", shoes: "#22262b", pistol: true }],
  survivor_pistol: ["Người sống sót + súng ngắn", { hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", pistol: true }],
  police_longgun: ["Cảnh sát + súng dài", { shirt: "#2b4257", vest: "#1a2026", helmet: "#1d2329", trousers: "#1c2530", shoes: "#22262b", longGun: true }],
  sergeant: ["Trung sĩ (sơ mi, cà vạt)", { shirt: "#c7d3d8", tie: "#1f262c", hair: "crop", hairColor: "#6a6e73", trousers: "#262b33", shoes: "#22262b" }],
  officer: ["Cảnh sát (áo giáp, tóc chải)", { shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b" }],
  coatman: ["Người mặc áo khoác dài", { coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" }],
  bare: ["Không trang phục (chỉ thân)", {}],
  z_tee: ["Zombie áo thun rách", { zombie: true, shirt: "#8f8676", trousers: "#2d3548", shoes: "#4e3c2f" }],
  z_coat: ["Zombie áo khoác, tóc bù xù", { zombie: true, coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26", trousers: "#2f3238", shoes: "#3a3530" }],
  z_woman: ["Zombie nữ, tóc búi", { zombie: true, shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714", trousers: "#2d3548", shoes: "#4e3c2f" }],
  z_bare: ["Zombie không trang phục", { zombie: true }],
};
// + the wardrobe table (channel/h3/wardrobe.json): every job's protagonist and the stock side characters, drawn
// with today's blocks. "*" = a block is still missing (python pipeline/h3/wardrobe_sheet.py lists them).
try {
  const wardrobe = await (await fetch("../wardrobe.json")).json();
  for (const [group, mark] of [["jobs", "Nghề"], ["extras", "Phụ"]]) {
    for (const e of wardrobe[group] || []) OUTFITS[`${group}_${e.id}`] = [`${mark} · ${e.label_vi}${(e.missing || []).length ? " *" : ""}`, e.cast];
  }
} catch (err) {
  console.warn("[H3] wardrobe.json not loaded", err);
}
const EXPR_HUMAN = [["calm", "Bình thường"], ["focused", "Tập trung"], ["grim", "Cau có"], ["shout", "Hét"], ["panic", "Hoảng"], ["surprised", "Ngạc nhiên"], ["sad", "Buồn"], ["happy", "Cười"], ["blink", "Nhắm mắt"]];
const EXPR_ZOMBIE = [["dead_snarl", "Gầm"], ["bite_open", "Há miệng"], ["bite", "Cắn"], ["bite_snap", "Nghiến răng"], ["dead_blind", "Mù mắt (nhắm mắt, gầm)"], ["dead_closed", "Nhắm mắt (đã gục)"]];

// Sliders: [key, label, min, max, sign = 1] — key = pose field, optionally .index. The slider shows
// value × sign, so left and right joints move the same way on screen (S.joints keeps real pose values).
const JOINTS = [
  ["shR.0", "Vai phải: đưa ra trước", -1.2, 3.1, -1],
  ["shR.2", "Vai phải: dang ra", -0.4, 2.9, -1],
  ["shR.1", "Vai phải: xoay tay vào trong", -1.6, 1.6],
  ["elR", "Khuỷu phải: gập", 0, 2.4, -1],
  ["shL.0", "Vai trái: đưa ra trước", -1.2, 3.1, -1],
  ["shL.2", "Vai trái: dang ra", -0.4, 2.9],
  ["shL.1", "Vai trái: xoay tay vào trong", -1.6, 1.6, -1],
  ["elL", "Khuỷu trái: gập", 0, 2.4, -1],
  ["hipR.0", "Hông phải: đưa ra trước", -0.9, 1.9, -1],
  ["hipR.2", "Hông phải: dang ra", -0.3, 1.2, -1],
  ["kneeR", "Gối phải: gập", 0, 2.4],
  ["hipL.0", "Hông trái: đưa ra trước", -0.9, 1.9, -1],
  ["hipL.2", "Hông trái: dang ra", -0.3, 1.2],
  ["kneeL", "Gối trái: gập", 0, 2.4],
  ["upChestRot.0", "Cúi / ngửa thân", -0.7, 0.9],
  ["upChestRot.1", "Xoay thân", -1.0, 1.0],
  ["headRot.1", "Quay đầu", -1.2, 1.2],
  ["pelvisPos.1", "Hạ người (ngồi xổm)", 0.3, 0.88],
  ["wristR.1", "Cổ tay phải: xoay lòng bàn tay", -1.6, 1.6],
  ["wristR.2", "Cổ tay phải: gập / ngửa", -1.2, 1.2],
  ["wristR.0", "Cổ tay phải: nghiêng", -0.7, 0.7],
  ["wristL.1", "Cổ tay trái: xoay lòng bàn tay", -1.6, 1.6, -1],
  ["wristL.2", "Cổ tay trái: gập / ngửa", -1.2, 1.2, -1],
  ["wristL.0", "Cổ tay trái: nghiêng", -0.7, 0.7],
];
const HAND_OPTIONS = [
  ["fist", "Nắm (mặc định)"], ["open", "Mở thả lỏng"], ["flat", "Xòe thẳng (khép ngón)"], ["spread", "Xòe rộng"],
  ["point", "Chỉ tay"], ["thumb", "Giơ ngón cái"], ["two", "Hai ngón (chữ V)"], ["grip", "Cầm cán"], ["pinch", "Nhón vật nhỏ"],
  ["trigger", "Cầm súng"], ["cup", "Khum tay"], ["grab", "Vồ / bám"],
  ["claw", "Xác sống: móc (mặc định)"], ["reach", "Xác sống: xòe vồ"], ["limp", "Xác sống: buông thõng"],
];
const POSES = {
  stand: ["Đứng thẳng", {}],
  aim: ["Ngắm súng (hai tay)", { "shR.0": -1.5, "shR.1": 0.9, "shR.2": 0.22, elR: -0.3, "shL.0": -1.5, "shL.1": -0.9, "shL.2": -0.22, elL: -0.3 }],
  carry: ["Gập khuỷu, tay trước bụng", { "shR.1": 0.5, elR: -1.45, "shL.1": -0.5, elL: -1.45 }],
  overhead: ["Giơ hai tay qua đầu (đưa ra trước)", { "shR.0": -2.9, "shL.0": -2.9 }],
  overheadSide: ["Giơ hai tay qua đầu (dang ngang lên)", { "shR.2": -2.6, "shL.2": 2.6 }],
  oneArm: ["Một tay giơ cao, một tay buông", { "shR.0": -2.9 }],
  tpose: ["Dang ngang", { "shR.2": -1.57, "shL.2": 1.57 }],
  reach: ["Với tới (kiểu zombie)", { "shR.0": -1.45, "shR.1": 0.5, elR: -0.35, "shL.0": -1.6, "shL.1": -0.5, elL: -0.25 }],
  highknee: ["Nâng đùi", { "hipL.0": -1.4, kneeL: 1.3 }],
  sidekick: ["Đá ngang", { "hipR.2": -0.8 }],
  stride: ["Bước dài", { "hipR.0": -0.9, kneeR: 1.0, "hipL.0": 0.35, "shR.0": 0.5, "shL.0": -0.6 }],
  squat: ["Ngồi xổm", { "pelvisPos.1": 0.46, "hipR.0": -1.75, "hipL.0": -1.75, kneeR: 2.25, kneeL: 2.25, "upChestRot.0": 0.35 }],
};
const MOTIONS = [["none", "Không (dùng tư thế bên dưới)"], ["breathe", "Đứng thở"], ["walk", "Đi"], ["aim", "Ngắm súng (rung nhẹ)"], ["zsprint", "Zombie lao tới"], ["stagger", "Lùi loạng choạng"]];

// ---------------------------------------------------------------------------
// State (kept in the URL hash, so a reload — and a look switch — keeps everything)
// ---------------------------------------------------------------------------
const DEFAULT = {
  rig: "d", outfit: "survivor", expr: "focused", hands: "fist", look: "cine", pose: "stand", motion: "none", spin: false, dof: true, pink: false, joints: {},
  // Motion mode
  mm: false, mclip: "walk", mfrom: "", mupper: "", mhit: "", mfade: 0.3, mspeed: 1, mplay: true, mgrid: true, mmarks: true, mfollow: true,
};
let S = { ...DEFAULT };
try {
  if (location.hash.length > 1) S = { ...DEFAULT, ...JSON.parse(decodeURIComponent(location.hash.slice(1))) };
} catch (_) {}
if (!OUTFITS[S.outfit]) S.outfit = DEFAULT.outfit;
const saveState =() => history.replaceState(null, "", "#" + encodeURIComponent(JSON.stringify(S)));
const isZombie = () => !!OUTFITS[S.outfit][1].zombie;

// ---------------------------------------------------------------------------
// Renderer, scene, stage
// ---------------------------------------------------------------------------
const canvas = document.getElementById("c");
const renderer = createH3Renderer(canvas);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.08, 65);
camera.position.set(1.6, 1.35, 4.3);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.95, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.minDistance = 0.5;
controls.maxDistance = 9;
controls.maxPolarAngle = Math.PI * 0.56;
controls.update();

const CINE = S.look === "cine";
const toonGrad = makeToonGradient();
const shared = { toonGrad, inkMat: new THREE.MeshBasicMaterial({ color: 0x0b0d10 }), scorchShieldTex: makeScorchShieldTexture() };

function buildStage(floorTex) {
  const dir = (color, intensity, pos, shadow) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(...pos);
    l.target.position.set(0, 0.9, 0);
    if (shadow) {
      l.castShadow = true;
      l.shadow.mapSize.set(2048, 2048);
      l.shadow.camera.near = 1;
      l.shadow.camera.far = 22;
      Object.assign(l.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5 });
      l.shadow.bias = -0.0004;
      l.shadow.radius = 5;
      l.shadow.camera.updateProjectionMatrix();
    }
    scene.add(l, l.target);
  };
  if (CINE) {
    scene.background = new THREE.Color("#070b12");
    scene.fog = new THREE.FogExp2(0x0a111c, 0.04);
    scene.add(new THREE.HemisphereLight(0x5f78a6, 0x151821, 0.5));
    dir(0xffe9d2, 1.85, [3.5, 4.6, 5.5], true);
    dir(0x7fa6ff, 3.0, [-5.0, 4.2, -3.0], false);
    dir(0xff9d4d, 1.7, [5.0, 2.6, -3.5], false);
    // far lamps all around: they turn into soft discs behind the figure
    const h = (i, n) => {
      const x = Math.sin((i + 1) * n) * 43758.5453;
      return x - Math.floor(x);
    };
    const orb = new THREE.SphereGeometry(1, 16, 12);
    for (let i = 0; i < 34; i++) {
      const a = h(i, 12.9898) * Math.PI * 2;
      const r = 8 + h(i, 39.425) * 8;
      const teal = i % 5 === 3;
      const m = new THREE.Mesh(orb, new THREE.MeshBasicMaterial({ color: new THREE.Color(teal ? "#6fc7ff" : "#ffae55").multiplyScalar(teal ? 3.2 : 4.2), fog: false }));
      m.scale.setScalar(0.08 + h(i, 4.1) * 0.13);
      m.position.set(Math.sin(a) * r, 2.4 + h(i, 78.233) * 3.4, Math.cos(a) * r);
      scene.add(m);
    }
  } else {
    scene.background = new THREE.Color("#c6d3d6");
    scene.add(new THREE.HemisphereLight(0xf2f7f7, 0x6d7d80, 1.25));
    dir(0xffffff, 1.2, [3.5, 6.0, 5.5], true);
    const p1 = new THREE.PointLight(0xeef6f6, 1.35, 14, 1.2);
    p1.position.set(-3.5, 2.8, 3.8);
    const p2 = new THREE.PointLight(0xd8ecee, 1.25, 12, 1.2);
    p2.position.set(0, 2.8, -2.2);
    scene.add(p1, p2);
  }
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(CINE || S.mm ? 30 : 7, 64),
    new THREE.MeshToonMaterial({ map: floorTex, color: CINE ? 0x566070 : 0xffffff, gradientMap: toonGrad })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
}

let composer = null;
let fig = null;
let dirty = true;

function buildFigure() {
  if (fig) scene.remove(fig.root);
  const cfg = { height: 1.0, ...OUTFITS[S.outfit][1], hands: S.hands };
  if (S.pink) cfg.body = "#ff00ff";
  fig = createFigure3({ ...cfg, rig: "d" }, shared);
  if (cfg.longGun) attachLongGun(fig, cfg.longGun);
  scene.add(fig.root);
  motion.track = null; // Motion mode: the track is compiled for this figure's skeleton
  const list = isZombie() ? EXPR_ZOMBIE : EXPR_HUMAN;
  if (!list.some((e) => e[0] === S.expr)) S.expr = list[0][0];
  fig.setExpr(S.expr);
  dirty = true;
}

// ---------------------------------------------------------------------------
// Pose
// ---------------------------------------------------------------------------
function jointState() {
  const st = neutralPoseState();
  st.wristL = [0, 0, 0];
  st.wristR = [0, 0, 0];
  for (const [key, , lo, hi, sign = 1] of JOINTS) {
    const v = S.joints[key];
    if (v == null) continue;
    const [field, idx] = key.split(".");
    const val = Math.min(hi, Math.max(lo, v * sign)) * sign;
    if (idx == null) st[field] = val;
    else {
      st[field] = st[field].slice();
      st[field][Number(idx)] = val;
    }
  }
  return st;
}
function motionState(t) {
  switch (S.motion) {
    case "breathe": return evalStandAlert(t, { calmBreath: true });
    case "walk": return evalTacticalWalk(t * 1.15, t, { shieldRaise: 0, speedMix: 1 });
    case "aim": return evalTacticalAim(t, {});
    case "zsprint": return evalZombieSprint(t * 3.2, t, 0.2);
    case "stagger": return evalStaggerBack((t % 1.6) / 1.6, t);
    default: return null;
  }
}

// ---------------------------------------------------------------------------
// Motion mode: play the clips of the motion core on this figure — one clip, a "from -> to" transition, an upper-body
// layer on top, a hit from a side — with a ground grid and foot-contact markers to judge skating and pops.
// ---------------------------------------------------------------------------
const CATALOG = clipCatalog();
const motion = { track: null, t: 0, w0: 0, w1: 6, prev: null, drift: 0, grid: null, marks: null, lastRoot: null, unholsterAt: null, hasUpper: false };
const HIT_DIRS = { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0] }; // push direction in the actor's frame for a hit FROM that side
const nominalSpeed = (c) => c.stride / c.dur;

/** A closed lap (24 straight pieces) so a gait can run for a long time in front of the camera. */
function lapSegs(clipName, speed, laps, backward, radius = 4.5) {
  const n = 24;
  const dt = (2 * Math.PI * radius) / n / speed;
  const segs = [];
  for (let i = 0; i < n * laps; i++) {
    const a = ((i + 1) / n) * 2 * Math.PI * (backward ? -1 : 1);
    segs.push({ t0: i * dt, clip: clipName, to: [radius * Math.sin(a), (backward ? -1 : 1) * radius * (1 - Math.cos(a))], fade: 0 });
  }
  return { segs, lap: n * dt };
}

function buildMotionTrack() {
  const zombie = isZombie();
  const idle = zombie ? "z_idle" : "idle_alert";
  const C = getClip(S.mclip) || getClip(idle);
  const D = dimsFromFig(fig);
  const ws = D.k * D.scale;
  const cfg = OUTFITS[S.outfit][1];
  const from = S.mfrom ? getClip(S.mfrom) : C.kind === "oneshot" && C.previewFrom ? getClip(C.previewFrom) : null;
  let segs = [];
  let t = 0;
  let w0 = 0;
  let w1;
  let pos = [0, 0];
  const fwd = (dist) => (pos = [pos[0], pos[1] + dist]);
  const travel = (c, d) => fwd((c.backward ? -1 : 1) * nominalSpeed(c) * ws * d);
  // lead-in
  if (from) {
    if (from.kind === "cycle") {
      segs.push({ t0: 0, clip: from.name, to: travel(from, 1.9) });
      t = 1.9;
    } else if (from.kind === "oneshot") {
      segs.push({ t0: 0, clip: idle }, { t0: 0.5, clip: from.name, fade: 0.12 });
      t = 0.5 + from.dur + 0.4;
    } else {
      segs.push({ t0: 0, clip: from.name });
      t = 1.2;
    }
  } else if (C.kind === "oneshot") {
    segs.push({ t0: 0, clip: idle });
    t = 0.7;
  }
  if (C.kind === "cycle" && !from) {
    // steady state: laps of a circle, the second one is shown
    const lap = lapSegs(C.name, nominalSpeed(C) * ws, 3, C.backward);
    segs = lap.segs;
    w0 = lap.lap;
    w1 = 2 * lap.lap;
  } else if (C.kind === "cycle") {
    segs.push({ t0: t, clip: C.name, to: travel(C, 3.2), fade: S.mfade });
    segs.push({ t0: t + 3.2, clip: idle, fade: 0.45 });
    w1 = t + 3.2 + 1.6;
  } else if (C.kind === "oneshot") {
    segs.push({ t0: t, clip: C.name, fade: from ? S.mfade : 0.15 });
    let end = t + C.dur;
    if (C.previewThen) {
      const N = getClip(C.previewThen);
      if (N.kind === "cycle") {
        segs.push({ t0: end, clip: N.name, to: [0, -2.4 * ws], fade: 0.14 }, { t0: end + 1.8, clip: idle, fade: 0.45 });
        end += 2.6;
      } else {
        segs.push({ t0: end + 0.9, clip: N.name, fade: 0.3 });
        end += 0.9 + N.dur;
      }
    }
    w1 = end + 1.4;
  } else {
    segs.push(from ? { t0: t, clip: C.name, fade: S.mfade } : { t0: 0, clip: C.name });
    w1 = t + Math.max(2, C.dur);
  }
  const spec = { start: { pos: [0, 0], yaw: 0 }, segs };
  // upper-body layer + shots once it aims
  const shots = [];
  const U = S.mupper && !zombie ? getClip(S.mupper) : null;
  if (U) {
    const u0 = w0 + 0.6;
    spec.upper = [{ t0: u0, clip: U.name, clipMask: true, fade: 0.15 }];
    let ready = u0 + 0.4;
    if (U.kind === "oneshot") {
      ready = u0 + U.dur;
      if (U.then) spec.upper.push({ t0: ready, clip: U.then, clipMask: true, fade: 0.08 });
    }
    if (C.kind !== "cycle" || from) w1 = Math.max(w1, ready + 2.6);
    if (/aim|draw|raise/.test(U.name)) for (let ts = ready + 0.55; ts < w1 - 0.3; ts += 0.9) shots.push(ts);
  }
  if (S.mhit) spec.hits = [{ t: w0 + Math.min(1.0, (w1 - w0) * 0.4), local: HIT_DIRS[S.mhit], strength: 1 }];
  const track = compileTrack(spec, { dims: D, duration: w1 + 0.5, shots, weapon: cfg.longGun ? "longgun" : cfg.pistol ? "pistol" : null, zombie, seed: 1.3 });
  Object.assign(motion, { track, w0, w1, prev: null, drift: 0, lastRoot: null, unholsterAt: firstEvent(track, "unholster"), hasUpper: !!U });
  if (motion.t < w0 || motion.t >= w1) motion.t = w0;
}

function motionHelpers() {
  if (motion.grid) return;
  const grid = new THREE.GridHelper(80, 80, 0x9fb6cf, 0x53627a);
  grid.position.y = 0.006;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  grid.material.depthWrite = false;
  scene.add(grid);
  motion.grid = grid;
  const flat = (geo, color, order) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide, fog: false }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = order;
    scene.add(m);
    return m;
  };
  const ring = () => flat(new THREE.RingGeometry(0.085, 0.115, 28), 0x9aa0a6, 10);
  const pin = () => flat(new THREE.CircleGeometry(0.03, 16), 0xffffff, 11);
  motion.marks = { L: ring(), R: ring(), pinL: pin(), pinR: pin() };
}
const MARK_COLORS = { planted: 0x4be08a, stepping: 0xffd24a, free: 0x8a9099 };
const FOOT_VI = { planted: "ghim", stepping: "bước chỉnh", free: "trên không" };

function renderMotion() {
  if (!motion.track) buildMotionTrack();
  motionHelpers();
  const tr = motion.track;
  const res = evalTrack(tr, motion.t);
  if (fig.pistolGroup) setPistolHolstered(fig, motion.unholsterAt != null ? motion.t < motion.unholsterAt : !motion.hasUpper);
  applyTrackResult(fig, res);
  applyProps(fig, res);
  if (fig.setHands) fig.setHands(res.hands ?? undefined);
  if (res.expr) fig.setExpr(res.expr);
  const W = worldJoints(tr, res);
  // markers: a ring under each ankle (green = pinned, yellow = settling step, grey = in the air) + the pinned spot
  motion.grid.visible = S.mgrid;
  const state = {};
  for (const s of ["L", "R"]) {
    const ring = motion.marks[s], pinM = motion.marks["pin" + s];
    const a = W["an" + s + "P"];
    state[s] = res.feet[s].stepping ? "stepping" : res.feet[s].planted ? "planted" : "free";
    ring.visible = S.mmarks;
    ring.position.set(a.x, 0.012, a.z);
    ring.material.color.setHex(MARK_COLORS[state[s]]);
    pinM.visible = S.mmarks && state[s] === "planted";
    pinM.position.set(a.x, 0.014, a.z);
  }
  // live number: how far a pinned ankle moved between two drawn frames (must stay 0)
  if (motion.prev && Math.abs(motion.t - motion.prev.t) < 0.1) {
    for (const s of ["L", "R"]) {
      if (res.feet[s].w > 0.999 && motion.prev.res.feet[s].w > 0.999) {
        const a = W["an" + s + "P"], b = motion.prev.W["an" + s + "P"];
        motion.drift = Math.max(motion.drift, Math.hypot(a.x - b.x, a.z - b.z));
      }
    }
  }
  motion.prev = { t: motion.t, res, W };
  // the camera travels with the figure
  if (S.mfollow && motion.lastRoot) {
    const dx = res.root.x - motion.lastRoot.x, dz = res.root.z - motion.lastRoot.z;
    camera.position.x += dx;
    camera.position.z += dz;
    controls.target.x += dx;
    controls.target.z += dz;
  }
  motion.lastRoot = { x: res.root.x, z: res.root.z };
  document.getElementById("mstats").textContent =
    `${res.clip}   ${speedAt(tr, motion.t).toFixed(2)} m/s\nchân trái: ${FOOT_VI[state.L]}   chân phải: ${FOOT_VI[state.R]}\ntrôi chân ghim (lớn nhất): ${(motion.drift * 1000).toFixed(2)} mm`;
  transport.sync();
}

// transport under the picture: play / pause, frame steps, scrub, speed
const transport = (() => {
  const box = document.getElementById("transport");
  const mk = (tag, attrs = {}, text = "") => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    n.textContent = text;
    return n;
  };
  const step = (d) => {
    S.mplay = false;
    motion.t = Math.min(motion.w1 - 1e-4, Math.max(motion.w0, motion.t + d));
    apply();
  };
  const play = mk("button", { onclick: () => { S.mplay = !S.mplay; apply(); } });
  const back = mk("button", { onclick: () => step(-1 / 30), title: "Lùi 1 khung" }, "◀ khung");
  const fwd = mk("button", { onclick: () => step(1 / 30), title: "Tới 1 khung" }, "khung ▶");
  const scrub = mk("input", { type: "range", min: 0, max: 1, step: 0.0005, oninput: (e) => { S.mplay = false; motion.t = motion.w0 + Number(e.target.value) * (motion.w1 - motion.w0); apply(); } });
  const speed = mk("select", { onchange: (e) => { S.mspeed = Number(e.target.value); apply(); } });
  for (const [v, text] of [[1, "1× (thật)"], [0.5, "0,5× (nửa tốc)"], [0.25, "0,25×"], [0.1, "0,1×"]]) speed.append(mk("option", { value: v }, text));
  const time = mk("span", { class: "time" });
  box.append(play, back, fwd, scrub, speed, time);
  return {
    sync() {
      box.classList.toggle("on", !!S.mm);
      play.textContent = S.mplay ? "❚❚ Dừng" : "▶ Chạy";
      speed.value = String(S.mspeed);
      if (document.activeElement !== scrub) scrub.value = String((motion.t - motion.w0) / Math.max(1e-6, motion.w1 - motion.w0));
      time.textContent = `${(motion.t - motion.w0).toFixed(2)} / ${(motion.w1 - motion.w0).toFixed(2)} giây`;
    },
  };
})();

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------
const panel = document.getElementById("panel");
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids) n.append(kid);
  return n;
};
const select = (label, options, value, onChange) => {
  const s = el("select", { onchange: (e) => onChange(e.target.value) });
  for (const [v, text] of options) s.append(el("option", { value: v }, text));
  s.value = value;
  panel.append(el("label", { class: "row wide" }, el("span", {}, label), s));
  return s;
};
const check = (label, value, onChange) => {
  const c = el("input", { type: "checkbox", onchange: (e) => onChange(e.target.checked) });
  c.checked = value;
  panel.append(el("label", { class: "check" }, c, el("span", {}, label)));
  return c;
};

const sliders = new Map();
let exprSelect = null;
let jointBox = null;
function resetCameraButton() {
  return el("button", { onclick: () => {
    camera.position.set(1.6, 1.35, 4.3);
    controls.target.set(0, 0.95, 0);
    controls.update();
    dirty = true;
  } }, "Đặt lại máy quay");
}

function buildPanel() {
  panel.textContent = "";
  panel.append(el("h1", {}, "Xem nhân vật 3D"));
  const review = document.createElement("a");
  review.href = "./props.html";
  review.className = "prop-link";
  review.textContent = "Cầm nắm & đạo cụ";
  panel.append(review);

  panel.append(el("h2", {}, "Nhân vật"));
  if (RIGS.length > 1) select("Kiểu rig", RIGS, S.rig, (v) => { S.rig = v; apply(true); });
  const outfit = select("Trang phục", Object.entries(OUTFITS).map(([k, v]) => [k, v[0]]), S.outfit, (v) => {
    const was = isZombie();
    S.outfit = v;
    apply(true, true);
    if (S.mm && was !== isZombie()) {
      S.mupper = "";
      S.mfrom = "";
      motion.track = null;
      motion.t = 0;
      buildPanel().focus({ preventScroll: true });
      apply();
    }
  });
  exprSelect = S.mm ? null : select("Biểu cảm", isZombie() ? EXPR_ZOMBIE : EXPR_HUMAN, S.expr, (v) => { S.expr = v; fig.setExpr(v); apply(); });
  if (!S.mm) select("Bàn tay (rig D)", HAND_OPTIONS, S.hands, (v) => { S.hands = v; apply(true); });

  panel.append(el("h2", {}, "Kiểu dựng hình"));
  select("Kiểu", [["cine", "Điện ảnh (đêm, bóng mềm, quầng sáng)"], ["toon", "Mặc định (sáng, viền mực)"]], S.look, (v) => { S.look = v; saveState(); location.reload(); });
  if (CINE) check("Làm mờ nền theo điểm nhìn", S.dof, (v) => { S.dof = v; saveState(); location.reload(); });
  check("Tự xoay vòng", S.spin, (v) => { S.spin = v; apply(); });
  check("Tô hồng thân bên trong (soi chỗ lộ qua áo)", S.pink, (v) => { S.pink = v; apply(true); });

  // Motion mode (the motion core)
  panel.append(el("h2", {}, "Motion"));
  check("Bật chế độ Motion", S.mm, (v) => {
    S.mm = v;
    saveState();
    location.reload(); // the stage differs (a floor wide enough to travel on), like a look switch
  });
  if (S.mm) {
    const zombie = isZombie();
    const eligible = CATALOG.filter(c => c.shared || c.zombie === zombie);
    const base = eligible.filter((c) => c.mask === "full").map((c) => [c.name, c.label]);
    const upper = eligible.filter((c) => c.mask !== "full").map((c) => [c.name, c.label]);
    if (!base.some((b) => b[0] === S.mclip)) S.mclip = base[0][0];
    if (S.mfrom && !base.some((b) => b[0] === S.mfrom)) S.mfrom = "";
    const retrack = () => { motion.track = null; motion.t = 0; apply(); };
    select("Động tác", base, S.mclip, (v) => { S.mclip = v; retrack(); });
    select("Chuyển từ → (tùy chọn)", [["", "— (chỉ xem động tác)"], ...base], S.mfrom, (v) => { S.mfrom = v; retrack(); });
    if (!zombie && upper.length) select("Lớp thân trên", [["", "— không"], ...upper], S.mupper, (v) => { S.mupper = v; retrack(); });
    select("Trúng đòn (cộng thêm)", [["", "— không"], ["front", "Từ phía trước"], ["back", "Từ phía sau"], ["left", "Từ bên trái"], ["right", "Từ bên phải"]], S.mhit, (v) => { S.mhit = v; retrack(); });
    const fadeVal = el("span", { class: "val" }, S.mfade.toFixed(2));
    panel.append(el("label", { class: "row" }, el("span", {}, "Thời gian chuyển (giây)"),
      el("input", { type: "range", min: 0.05, max: 0.8, step: 0.01, value: S.mfade, oninput: (e) => { S.mfade = Number(e.target.value); fadeVal.textContent = S.mfade.toFixed(2); retrack(); } }), fadeVal));
    check("Lưới mặt đất (ô 1 m)", S.mgrid, (v) => { S.mgrid = v; apply(); });
    check("Đánh dấu tiếp đất của bàn chân", S.mmarks, (v) => { S.mmarks = v; apply(); });
    check("Máy quay đi theo nhân vật", S.mfollow, (v) => { S.mfollow = v; apply(); });
    panel.append(el("div", { class: "note" }, "Xanh là chân ghim, vàng là bước chỉnh, xám là chân trên không."));
    panel.append(el("div", { class: "btns" }, resetCameraButton(),
      el("button", { onclick: savePng }, "Lưu khung hình PNG")));
    return outfit;
  }

  panel.append(el("h2", {}, "Chuyển động"));
  select("Động tác", MOTIONS, S.motion, (v) => { S.motion = v; jointBox.classList.toggle("dim", v !== "none"); apply(); });

  panel.append(el("h2", {}, "Tư thế và từng khớp"));
  const poseSel = select("Tư thế mẫu", Object.entries(POSES).map(([k, v]) => [k, v[0]]), S.pose, (v) => {
    S.pose = v;
    S.joints = { ...POSES[v][1] };
    syncSliders();
    apply();
  });
  jointBox = el("div", {});
  panel.append(jointBox);
  sliders.clear();
  const base = { ...neutralPoseState(), wristL: [0, 0, 0], wristR: [0, 0, 0] };
  for (const [key, label, lo, hi, sign = 1] of JOINTS) {
    const [field, idx] = key.split(".");
    const rest = (idx == null ? base[field] : base[field][Number(idx)]) * sign;
    const val = el("span", { class: "val" });
    const r = el("input", {
      type: "range", min: lo, max: hi, step: 0.01,
      oninput: (e) => { S.joints[key] = Number(e.target.value) * sign; val.textContent = Number(e.target.value).toFixed(2); apply(); },
    });
    sliders.set(key, { r, val, rest, sign });
    jointBox.append(el("label", { class: "row" }, el("span", {}, label), r, val));
  }
  jointBox.classList.toggle("dim", S.motion !== "none");
  syncSliders();
  panel.append(el("div", { class: "btns" },
    el("button", { onclick: () => { S.pose = "stand"; S.joints = {}; poseSel.value = "stand"; syncSliders(); apply(); } }, "Đặt lại tư thế"),
    resetCameraButton()));

  panel.append(el("h2", {}, "Lưu ảnh"));
  panel.append(el("button", { onclick: savePng }, "Lưu khung hình PNG"));
  return outfit;
}
function syncSliders() {
  for (const [key, { r, val, rest, sign }] of sliders) {
    const v = S.joints[key] != null ? S.joints[key] * sign : rest;
    r.value = v;
    val.textContent = Number(v).toFixed(2);
  }
}
function apply(rebuild = false, refreshExpr = false) {
  if (rebuild) buildFigure();
  if (refreshExpr && exprSelect) {
    exprSelect.textContent = "";
    for (const [v, text] of isZombie() ? EXPR_ZOMBIE : EXPR_HUMAN) exprSelect.append(el("option", { value: v }, text));
    exprSelect.value = S.expr;
  }
  saveState();
  dirty = true;
}
function savePng() {
  renderFrame(performance.now() / 1000);
  canvas.toBlob((blob) => {
    const a = el("a", { href: URL.createObjectURL(blob), download: `h3_${S.rig}_${S.outfit}_${S.motion === "none" ? S.pose : S.motion}.png` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, "image/png");
}

// ---------------------------------------------------------------------------
// Loop: draw only when something changed (orbit, option, motion)
// ---------------------------------------------------------------------------
const stats = document.getElementById("stats");
let spinAngle = 0;
let last = performance.now();
function renderFrame(t) {
  if (S.mm) renderMotion();
  else {
    if (motion.grid) motion.grid.visible = motion.marks.L.visible = motion.marks.R.visible = motion.marks.pinL.visible = motion.marks.pinR.visible = false;
    document.getElementById("mstats").textContent = "";
    transport.sync();
    const poseNow = motionState(t) || jointState();
    applyPoseState(fig, poseNow);
    if (fig.setWrists) fig.setWrists(poseNow.wristL, poseNow.wristR);
    fig.root.rotation.y = spinAngle;
  }
  composer.setFocusPoint?.(controls.target);
  composer.render();
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (controls.update()) dirty = true;
  if (S.spin) spinAngle += dt * 0.6;
  const motionPlays = S.mm && S.mplay;
  if (motionPlays && motion.track) {
    motion.t += dt * S.mspeed;
    if (motion.t >= motion.w1) {
      motion.t = motion.w0 + ((motion.t - motion.w0) % (motion.w1 - motion.w0));
      motion.drift = 0;
    }
  }
  if (!(dirty || S.spin || S.motion !== "none" || motionPlays)) return;
  dirty = false;
  renderFrame(now / 1000);
  let tris = 0;
  fig.root.traverse((o) => {
    if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  const moving = S.spin || S.motion !== "none" || motionPlays;
  stats.textContent = `${Math.round(tris).toLocaleString("vi-VN")} tam giác` + (moving ? ` · ${Math.round(1 / Math.max(dt, 0.001))} khung/giây` : "");
}

async function start() {
  const floorTex = await loadImageTexture("../textures/common/floor_concrete.jpg", { repeatX: CINE || S.mm ? 14 : 3, repeatY: CINE || S.mm ? 14 : 3 });
  await preloadRigAssets();
  buildStage(floorTex);
  composer = CINE
    ? createCineComposer(renderer, scene, camera, {
        tone: "aces", exposure: 1.0, env: 0.14, ao: { radius: 0.35, intensity: 1.0 },
        bloom: { strength: 0.32, radius: 0.6, threshold: 1.12 }, dof: S.dof ? { aperture: 0.0012, maxblur: 0.007 } : null, vignette: 0.4,
      })
    : createOutlineComposer(renderer, scene, camera, { excludeFromOutline: [], inkStrength: 0.6 });
  buildFigure();
  buildPanel();
  window.__viewer = { scene, camera, controls, renderer, get fig() { return fig; }, state: S, motion, render: () => renderFrame(performance.now() / 1000) };
  requestAnimationFrame(loop);
}
start().catch(showError);
