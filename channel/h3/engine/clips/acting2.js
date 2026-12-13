// Wave 3 rest of everyday acting — fear, tired / hurt (varied), doors and things. Roadmap rows 28, 29, 30 (2026-12-10).
// Hand-keyed for this rig (head 45 cm across on a short body).
//
// Authoring helpers (all solved once at load, so the numbers below read as "where the hand / foot is"):
//   armTo(side, wrist, pole)      the wrist at a point of CHEST space (see acting.js: +x = the figure's left, +y up,
//                                 +z forward; shoulders (±0.15, 0.22, 0), head centre (0, 0.5, 0) r 0.215 on rig D)
//   armAt(pose, side, p, pole, root)   the wrist at a point of the ACTOR's frame (x = its left, y up from the floor,
//                                 z = its front; rig-D figure units = metres / scale) for THAT pose: the pose's chest
//                                 frame is found by FK, so a hand stays on a knee, a door handle or a box while the body
//                                 moves; `root` = the clip's root offset [x, z] at that moment (one-shots that travel)
//   legsTo(pelvisPos, pelvisRot, { L: [x, y, z, pitch], R })   the legs solved to ankle spots of the root frame (as
//                                 gait.js does) — feet that must not move stay exactly where they are in every key
// World-anchored hands (door handle, box, wall) are solved on rig D's skeleton (its pelvis sits 0.088 lower than the
// authoring rig's): the cast of every H3 stage. Legs are solved on the authoring skeleton like the gaits.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, solveLeg, ankleForPitch, dimsForRig, fkPose } from "../motion-ik.js";
import { qposeFromPose } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { bakeGait } from "./gait.js";

const DV = dimsForRig(null); // authoring skeleton (legs, arms)
const DD = dimsForRig("d"); // rig D: where the chest really is over the floor
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const X_AXIS = new THREE.Vector3(1, 0, 0);
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;
const smooth = (s) => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function armTo(side, hand, pole, ref = side === "L" ? [0.05, 0, 0.12] : [0.05, 0, -0.12]) {
  const sh = side === "L" ? DV.shL : DV.shR;
  const s = solveArm(sh, V(hand), V(pole), DV.arm1, DV.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
/** A point of the actor's frame (rig D figure units) -> chest space of `pose` (root offset [x, z]). */
function toChest(pose, p, root = [0, 0]) {
  const F = fkPose(qposeFromPose(pose), DD);
  const v = V([p[0] - root[0], p[1], p[2] - root[1]]).sub(F.chestP).applyQuaternion(F.chestQ.clone().invert());
  return [v.x, v.y, v.z];
}
const armAt = (pose, side, p, pole, root) => armTo(side, toChest(pose, p, root), pole);
/** FK of a pose on rig D (actor frame): joints for hands that go to the body (knees, shins). */
const fkD = (pose) => fkPose(qposeFromPose(pose), DD);
const arr = (v) => [v.x, v.y, v.z];

function legsTo(pelvisPos, pelvisRot, feet, toeOut = 0.1) {
  const Qp = new THREE.Quaternion().setFromEuler(_e.set(...pelvisRot, "XYZ"));
  const inv = Qp.clone().invert();
  const pose = {};
  for (const s of ["L", "R"]) {
    const sg = s === "L" ? 1 : -1;
    const hip = V([sg * DV.hipX, 0, 0]).applyQuaternion(Qp).add(V(pelvisPos));
    const f = feet[s];
    const kneeDir = f[4] ?? [Math.sin(sg * toeOut), 0, Math.cos(sg * toeOut)];
    const sol = solveLeg(hip, V([f[0], f[1], f[2]]), V(kneeDir), DV.legLen);
    _e.setFromQuaternion(inv.clone().multiply(sol.q), "XYZ");
    pose["hip" + s] = [r3(_e.x), r3(_e.y), r3(_e.z)];
    pose["knee" + s] = r3(sol.knee);
    pose["ankle" + s] = r3(ankleForPitch(sol.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, sol.knee)), f[3] ?? 0));
  }
  return pose;
}
const AH = DV.ankleH;
// the alert stance's ankles (human.js STAND, measured by FK): left a little forward, right back
const FL = [0.155, AH, -0.013], FR = [-0.156, AH, -0.178];
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const NONE = { L: [], R: [] };
const HANG = { shL: [0.04, 0, 0.1], elL: -0.18, shR: [0.04, 0, -0.1], elR: -0.18 };
const STAND_ARMS = { shL: STAND.shL, elL: STAND.elL, shR: STAND.shR, elR: STAND.elR, wristL: [0, 0, 0], wristR: [0, 0, 0] };
/** A torso pose + legs to fixed feet: the standing / crouching body every key below starts from. */
const body = (pelvisPos, pelvisRot, spine, chest, head, feet = { L: FL, R: FR }, toeOut) => ({
  pelvisPos, pelvisRot, lowSpineRot: spine, upChestRot: chest, headRot: head, ...legsTo(pelvisPos, pelvisRot, feet, toeOut),
});

// ===================================================================================================================
// 1. Fear (row 28)
// ===================================================================================================================
// cower: down on the heels, the forearms up in front of the face (the head is too big for arms OVER it: they would go
// through it), elbows down and in, the head tucked behind them; a fast small tremble
const COWER_FEET = { L: [0.15, AH, 0.0], R: [-0.15, AH, -0.08] };
const cowerKey = (dy, dx, shake) => {
  const b = body([dx, 0.47 + dy, -0.1], [0.36, 0, 0], [0.14, 0, 0], [0.12 + shake, 0.02 * Math.sign(dx), 0], [0.4, 0.06 * Math.sign(dx), 0], COWER_FEET, 0.35);
  return { ...b, ...armTo("L", [0.1, 0.6 + dy * 0.5, 0.25], [0.25, -1, 0.6]), ...armTo("R", [-0.1, 0.59 + dy * 0.5, 0.26], [-0.25, -1, 0.6]),
    wristL: [0.3, 0, -0.2], wristR: [0.3, 0, 0.2] };
};
const COWER = cowerKey(0, 0, 0);
const cower = {
  name: "cower", label: "Co rúm, tay che đầu (sợ)", kind: "pose", dur: 1.4, base: COWER, contacts: BOTH, expr: "panic", hands: "spread",
  keys: [
    { u: 0, pose: cowerKey(0, 0, 0) },
    { u: 0.21, pose: cowerKey(-0.006, 0.004, 0.02) },
    { u: 0.43, pose: cowerKey(0.002, -0.003, -0.01) },
    { u: 0.62, pose: cowerKey(-0.005, 0.002, 0.025) },
    { u: 0.82, pose: cowerKey(0.003, -0.004, 0.0) },
  ],
};

// hands up ("don't shoot"): standing, both open hands up by the head, elbows out and down, the chest back, a tremble
const upKey = (lift, turn) => ({
  ...body([0, 0.866, -0.012], [-0.03, 0, 0], [-0.03, 0, 0], [-0.05, turn * 0.3, 0], [-0.04, turn, 0]),
  ...armTo("L", [0.33, 0.53 + lift, 0.1], [1, -1, -0.3]), ...armTo("R", [-0.33, 0.53 + lift, 0.1], [-1, -1, -0.3]),
  wristL: [-0.25, 0, 0], wristR: [-0.25, 0, 0],
});
const HANDS_UP = upKey(0, 0);
const handsUp = {
  name: "hands_up", label: "Giơ hai tay đầu hàng", kind: "pose", stand: true, dur: 2.6, base: HANDS_UP, contacts: BOTH, expr: "panic", hands: "spread",
  keys: [
    { u: 0, pose: upKey(0, 0) },
    { u: 0.18, pose: upKey(0.008, 0.05) },
    { u: 0.34, pose: upKey(-0.004, 0.14) },
    { u: 0.55, pose: upKey(0.006, 0.08) },
    { u: 0.74, pose: upKey(-0.003, -0.1) },
  ],
};

// hands to the face (shock, grief): the palms over the mouth and cheeks, fingers up the face, elbows in, the head bowed,
// shoulders hunched; sobs shake the chest. The wrists stay ~0.3 from the head's centre: the palms lie ON the face
const faceKey = (sob, tilt) => ({
  ...body([0, 0.862, 0.004], [0.04, 0, 0], [0.08 + sob * 0.4, 0, 0], [0.14 + sob, 0, 0], [0.27 + sob * 0.5, 0, tilt]),
  ...armTo("L", [0.13, 0.43 - sob * 0.1, 0.22], [0.5, -1, 0.3]), ...armTo("R", [-0.13, 0.43 - sob * 0.1, 0.22], [-0.5, -1, 0.3]),
  wristL: [0.1, 0.6, 0.15], wristR: [0.1, -0.6, -0.15],
});
const FACE = faceKey(0, 0);
const handsToFace = {
  name: "hands_to_face", label: "Hai tay ôm mặt (sốc, đau buồn)", kind: "pose", stand: true, dur: 2.8, base: FACE, contacts: BOTH, expr: "sad", hands: "flat",
  events: [{ u: 0.12, name: "sob" }, { u: 0.45, name: "sob" }],
  keys: [
    { u: 0, pose: faceKey(0, 0) },
    { u: 0.12, ease: "out", pose: faceKey(0.06, 0.02) },
    { u: 0.26, pose: faceKey(0.01, 0.04) },
    { u: 0.45, ease: "out", pose: faceKey(0.07, 0.0) },
    { u: 0.6, pose: faceKey(0.015, -0.04) },
    { u: 0.82, pose: faceKey(0.03, -0.02) },
  ],
};

// hugging the knees on the floor: knees drawn up, the arms round the shins, the forehead toward the knees, rocking
// a little at the hips (the feet stay on their spot: the legs are re-solved for every key, the hands follow the shins)
const HUG_FEET = { L: [0.06, AH, -0.12, 0.2], R: [-0.06, AH, -0.12, 0.2] };
const hugKey = (rock) => {
  const b = { ...body([0, 0.19, -0.42], [-0.3 + rock, 0, 0], [0.58 + rock * 0.4, 0, 0], [0.38, 0, 0], [0.3 - rock, 0, 0], HUG_FEET, -0.08), groundK: 1, shadowScale: 1.3 };
  const F = fkD(b);
  // the hands meet in front of the shins, a third of the way down from the knees
  const sh = (s) => F["kn" + s + "P"].clone().lerp(F["an" + s + "P"], 0.22);
  const L = sh("L"), R = sh("R");
  const mid = L.clone().add(R).multiplyScalar(0.5);
  return { ...b, ...armAt(b, "L", [mid.x - 0.04, mid.y, mid.z + 0.1], [1, -0.2, 0.2]), ...armAt(b, "R", [mid.x + 0.04, mid.y + 0.02, mid.z + 0.1], [-1, -0.2, 0.2]),
    wristL: [0, 0.4, -0.6], wristR: [0, -0.4, 0.6] };
};
const HUG = hugKey(0);
const hugKnees = {
  name: "hug_knees", label: "Ngồi ôm gối, đung đưa", kind: "pose", dur: 3.2, base: HUG, contacts: NONE, expr: "sad", hands: "grip",
  keys: [
    // (groundK keyed in every key: the body rests on the floor from frame 1)
    { u: 0, pose: hugKey(-0.07) },
    { u: 0.5, ease: "inOut", pose: hugKey(0.08) },
  ],
};

// ===================================================================================================================
// 2. Tired / hurt (row 29) — OWNER RULE (2026-11-20): rest is varied, as the line says (a wall, knees, the floor)
// ===================================================================================================================
// bent over, hands on the knees, panting: the torso ~60 degrees forward, arms straight onto the knees, head up to look
const KNEE_FEET = { L: [0.15, AH, 0.04], R: [-0.15, AH, -0.04] };
const kneesKey = (pant) => {
  const b = body([0, 0.76 + pant * 0.05, -0.15], [0.55, 0, 0], [0.28 + pant, 0, 0], [0.22 + pant, 0, 0], [-0.62 - pant, 0, 0], KNEE_FEET, 0.2);
  const F = fkD(b);
  const on = (s) => {
    const k = F["kn" + s + "P"], h = F["hip" + s + "P"];
    // the heel of the hand on the thigh just above the kneecap, fingers over it
    const p = k.clone().lerp(h, 0.2);
    return [p.x + (s === "L" ? 0.02 : -0.02), p.y + 0.085, p.z + 0.03];
  };
  return { ...b, ...armAt(b, "L", on("L"), [1, 0.2, -0.6]), ...armAt(b, "R", on("R"), [-1, 0.2, -0.6]), wristL: [0.5, 0, 0], wristR: [0.5, 0, 0] };
};
const KNEES = kneesKey(0);
const kneesKeys = [];
for (let i = 0; i < 8; i++) kneesKeys.push({ u: i / 8, ease: "inOut", pose: kneesKey(i % 2 ? 0.05 : -0.015) });
const handsOnKnees = {
  name: "hands_on_knees", label: "Chống tay lên gối thở dốc", kind: "pose", dur: 2.2, base: KNEES, contacts: BOTH, expr: "grim", hands: "flat",
  events: [{ u: 0, name: "pant" }, { u: 0.25, name: "pant" }, { u: 0.5, name: "pant" }, { u: 0.75, name: "pant" }],
  keys: kneesKeys,
};

// back to a wall: the feet out in front, the butt and the BACK OF THE HEAD on the wall (the head is the widest thing:
// the spine leans ~9 degrees forward of the hips so that both touch), arms hanging, the face up. Stand it with the wall
// face WALL_Z behind the root (figure units: x the actor's scale) — `lean_wall.wall.z`.
const WALL_Z = -0.42;
const WALL_FEET = { L: [0.13, AH, 0.03], R: [-0.13, AH, -0.02] };
// the hips against the wall (rig D pelvis radius 0.098), the head's back on it
const leanKey = (br, look) => ({
  ...body([0, 0.83, WALL_Z + 0.105], [-0.06, 0, 0], [0.1 + br * 0.5, 0, 0], [0.16 + br, look * 0.3, 0], [-0.32 - br, look, 0], WALL_FEET, 0.12),
  shL: [0.12, 0, 0.14], elL: -0.3, shR: [0.12, 0, -0.14], elR: -0.3,
});
const LEAN = leanKey(0, 0);
const leanWall = {
  name: "lean_wall", label: "Dựa lưng vào tường, thở", kind: "pose", dur: 4.2, base: LEAN, contacts: BOTH, expr: "sad", hands: "open",
  wall: { z: WALL_Z },
  keys: [
    { u: 0, pose: leanKey(0, 0) },
    { u: 0.4, ease: "inOut", pose: leanKey(0.035, 0.15) },
    { u: 0.75, ease: "inOut", pose: leanKey(0.005, -0.08) },
  ],
};
// sitting against the wall, knees up, forearms on the knees, the head back on the wall (the feet never moved: the
// slide down keeps them on their spot)
const sitWallKey = (br, look) => {
  const b = { ...body([0, 0.19, WALL_Z + 0.105], [-0.25, 0, 0], [0.3 + br * 0.5, 0, 0], [0.145 + br, look * 0.3, 0], [-0.12 - br, look, 0], WALL_FEET, 0.18), groundK: 1, shadowScale: 1.35 };
  const F = fkD(b);
  // the forearms lie over the knees, the hands hang past them
  const over = (s) => { const k = F["kn" + s + "P"]; return [k.x + (s === "L" ? -0.02 : 0.02), k.y + 0.12, k.z + 0.12]; };
  return { ...b, ...armAt(b, "L", over("L"), [0.4, -0.6, 0.2]), ...armAt(b, "R", over("R"), [-0.4, -0.6, 0.2]), wristL: [0.9, 0, 0], wristR: [0.9, 0, 0] };
};
const SIT_WALL = sitWallKey(0, 0);
const sitWall = {
  name: "sit_wall", label: "Ngồi dựa tường, co gối", kind: "pose", dur: 4.8, base: SIT_WALL, contacts: BOTH, expr: "sad", hands: "open",
  wall: { z: WALL_Z },
  keys: [
    { u: 0, pose: sitWallKey(0, 0) },
    { u: 0.45, ease: "inOut", pose: sitWallKey(0.04, 0.12) },
    { u: 0.8, ease: "inOut", pose: sitWallKey(0.01, -0.06) },
  ],
};
// the slide: hips down along the wall, the feet stay, the palms ride down the wall at the sides
const slideKey = (k) => {
  const py = lerp(0.83, 0.19, k);
  const b = { ...body([0, py, WALL_Z + 0.105], [lerp(-0.06, -0.25, k), 0, 0], [lerp(0.1, 0.3, k), 0, 0], [lerp(0.16, 0.145, k), 0, 0], [lerp(-0.32, -0.12, k), 0, 0], WALL_FEET, 0.15),
    groundK: smooth((k - 0.82) / 0.18), shadowScale: lerp(1, 1.35, k) };
  // the palms ride down the front of the thighs toward the knees
  const F = fkD(b);
  const on = (s) => { const p = F["hip" + s + "P"].clone().lerp(F["kn" + s + "P"], lerp(0.6, 0.95, k)); return [p.x + (s === "L" ? 0.02 : -0.02), p.y + 0.085, p.z + 0.02]; };
  return { ...b, ...armAt(b, "L", on("L"), [0.45, -1, -0.2]), ...armAt(b, "R", on("R"), [-0.45, -1, -0.2]), wristL: [0.4, 0, 0], wristR: [0.4, 0, 0] };
};
const slideWall = {
  name: "slide_wall", label: "Trượt lưng xuống tường", kind: "oneshot", dur: 1.9, base: LEAN, contacts: BOTH, then: "sit_wall", expr: "sad",
  previewFrom: "lean_wall", wall: { z: WALL_Z },
  hands: [[0, "open"], [0.15, "flat"], [0.85, "open"]], events: [{ u: 0.08, name: "slide" }, { u: 0.86, name: "sit" }],
  keys: [
    { u: 0, pose: { ...LEAN, groundK: 0, shadowScale: 1 } },
    { u: 0.18, pose: slideKey(0.06) },
    { u: 0.45, pose: slideKey(0.42) },
    { u: 0.7, pose: slideKey(0.78) },
    { u: 0.86, ease: "out", pose: slideKey(1) },
    { u: 1, pose: SIT_WALL },
  ],
};

// a hurt arm held (layer: `layers: [{ mask: "arms", segs: [{ t0, clip: "clutch_arm" }] }]` over any gait or stance):
// the LEFT forearm across the belly, the right hand holding it below the elbow
const clutchArmKey = (k) => ({
  ...armTo("L", [-0.01 + k, -0.13, 0.2], [1, -1, -0.1]),
  ...armTo("R", [0.07 + k, -0.04 + k, 0.19], [-1, -0.6, 0.1]),
  wristL: [0, -0.3, 0.2], wristR: [0.2, -0.9, 0.5],
});
const clutchArm = {
  name: "clutch_arm", label: "Ôm cánh tay đau (lớp tay)", kind: "pose", dur: 2.4, mask: "arms", expr: "grim", hands: { L: "limp", R: "grip" },
  base: { ...STAND, ...clutchArmKey(0) },
  keys: [
    { u: 0, pose: clutchArmKey(0) },
    { u: 0.5, ease: "inOut", pose: clutchArmKey(0.008) },
  ],
};
// a hurt side held (layer `mask: "armR"`: the other arm keeps swinging with the gait): the right palm pressed on the
// right flank under the ribs, the elbow out and back
const clutchSideKey = (k) => ({ ...armTo("R", [-0.13 - k, -0.14, 0.13], [-0.55, -1, -0.5]), wristR: [0.1, 0.5, -0.1] });
const clutchSide = {
  name: "clutch_side", label: "Ôm hông đau (lớp tay phải)", kind: "pose", dur: 2.4, mask: "armR", expr: "grim", hands: { R: "flat" },
  base: { ...STAND, lowSpineRot: [0.1, 0, 0.06], upChestRot: [0.08, 0, 0.06], ...clutchSideKey(0) },
  keys: [
    { u: 0, pose: clutchSideKey(0) },
    { u: 0.5, ease: "inOut", pose: clutchSideKey(0.006) },
  ],
};

// breath layers (ADDITIVE: `motion.add: [{ t0, t1, clip: "breath_hard", fade }]`): offsets from the rest pose on the
// torso, shoulders and head — on top of any clip, standing, walking or sitting. light = calm (~19 a minute),
// hard = after a run (~70 a minute, the shoulders heave), spent = exhausted (slow deep heaves, the head drops on each out)
const breath = (name, label, dur, chest, spine, head, sh, extra = []) => ({
  name, label, kind: "additive", dur, mask: "torso",
  keys: [
    { u: 0, ease: "inOut", pose: { upChestRot: [0, 0, 0], lowSpineRot: [0, 0, 0], headRot: [0, 0, 0], shL: [0, 0, 0], shR: [0, 0, 0] } },
    // breathing in: the chest rises (extends), the shoulders lift a little (the arms open)
    { u: 0.4, ease: "inOut", pose: { upChestRot: [-chest, 0, 0], lowSpineRot: [-spine, 0, 0], headRot: [-head, 0, 0], shL: [0, 0, sh], shR: [0, 0, -sh] } },
    ...extra,
  ],
});
const breathLight = breath("breath_light", "Thở nhẹ (lớp cộng)", 3.2, 0.025, 0.008, 0.012, 0.012);
const breathHard = breath("breath_hard", "Thở gấp (lớp cộng)", 0.86, 0.06, 0.025, 0.04, 0.045);
const breathSpent = breath("breath_spent", "Thở kiệt sức (lớp cộng)", 1.9, 0.075, 0.03, -0.02, 0.03, [
  // the out-breath: the chest sinks past rest and the head drops
  { u: 0.75, ease: "inOut", pose: { upChestRot: [0.05, 0, 0], lowSpineRot: [0.03, 0, 0], headRot: [0.12, 0, 0], shL: [0, 0, -0.01], shR: [0, 0, 0.01] } },
]);

// ===================================================================================================================
// 3. Doors and things (row 30)
// ===================================================================================================================
// A hinged door. Each door clip carries `door`: where the door stands in the actor's frame AT THE CLIP'S START (rig D
// figure units), its leaf, and how it swings over the clip — a stage turns it into a `hinged_door` prefab (openAnim
// with the same smoothstep), see pipeline/h3/motion-wave3-acting.mjs. The hand rides the handle while it can reach it.
//   door.hinge [x, z] · door.width · door.handle { inset, y } · door.plane z · door.swing { u0, u1, from, to } (radians,
//   0 = shut; + = away from the actor, - = toward it) · door.hingeSide "L" | "R" (the actor's side)
const DOOR_W = 0.92, H_IN = 0.07, H_Y = 0.963, DZ = 0.42;
const handleAt = (door, th) => {
  // (hinge on the actor's left: the leaf runs to -x when shut; on its right: to +x)
  const sg = door.hingeSide === "L" ? -1 : 1, r = door.width - H_IN;
  return [door.hinge[0] + sg * r * Math.cos(th), H_Y, door.hinge[1] + r * Math.sin(th)];
};
const swingAt = (door, u) => lerp(door.swing.from, door.swing.to, smooth((u - door.swing.u0) / (door.swing.u1 - door.swing.u0)));
const rootAt = (root, u) => {
  let a = { u: 0, x: 0, z: 0 };
  for (const b of root) {
    if (u <= b.u) { const s = b.u - a.u < 1e-9 ? 1 : (u - a.u) / (b.u - a.u); const k = b.ease === "inOut" ? smooth(s) : s; return [lerp(a.x ?? 0, b.x ?? 0, k), lerp(a.z ?? 0, b.z ?? 0, k)]; }
    a = b;
  }
  return [a.x ?? 0, a.z ?? 0];
};

// --- push a door open and step into the doorway (then a gait carries on through). Hinge on the actor's left, the
// handle in front of its right shoulder; the door is thrown open by the push and swings on by itself to ~77 degrees.
const PUSH_DOOR = { hingeSide: "L", hinge: [-0.2 + (DOOR_W - H_IN), DZ], width: DOOR_W, plane: DZ, handle: { inset: H_IN, y: H_Y }, swing: { u0: 0.24, u1: 0.74, from: 0, to: 1.35 } };
const PUSH_ROOT = [{ u: 0.22, x: 0, z: 0 }, { u: 0.42, x: 0.02, z: 0.1, ease: "inOut" }, { u: 0.66, x: 0.05, z: 0.4, ease: "inOut" }];
// feet in the root frame at the START (world spots: they are pinned while they stand)
const pushPose = (u, o) => {
  const root = rootAt(PUSH_ROOT, u);
  // the left foot steps 0.36 forward (u 0.24 -> 0.4), the right one comes up past it (0.46 -> 0.64)
  const fl = u < 0.24 ? FL : u < 0.4 ? lerp3(FL, [0.14, AH, 0.36], smooth((u - 0.24) / 0.16)) : [0.14, AH, 0.36];
  const fr = u < 0.46 ? FR : u < 0.64 ? lerp3(FR, [-0.12, AH, 0.24], smooth((u - 0.46) / 0.18)) : [-0.12, AH, 0.24];
  const lift = (u0, u1) => (u > u0 && u < u1 ? 0.09 * Math.sqrt(Math.sin((Math.PI * (u - u0)) / (u1 - u0))) : 0);
  const feet = { L: [fl[0] - root[0], fl[1] + lift(0.24, 0.4), fl[2] - root[1], lift(0.24, 0.4) * 2], R: [fr[0] - root[0], fr[1] + lift(0.46, 0.64), fr[2] - root[1], lift(0.46, 0.64) * 2] };
  const pz = o.pz ?? 0;
  return { root, b: body([o.px ?? 0, o.py ?? 0.862, pz], [o.pr ?? 0.03, 0, 0], [o.sp ?? 0.04, o.tw ?? 0, 0], [o.ch ?? 0.03, o.tw ?? 0, 0], [o.hd ?? -0.05, 0, 0], feet) };
};
const doorPushKeys = () => {
  const keys = [];
  const at = (u, o, hand, extra = {}) => {
    const { root, b } = pushPose(u, o);
    let arms;
    if (hand === "handle") arms = armAt(b, "R", handleAt(PUSH_DOOR, swingAt(PUSH_DOOR, u)), [-1, -0.7, -0.2], root);
    else if (hand === "reach") arms = armAt(b, "R", lerp3(handleAt(PUSH_DOOR, 0), [-0.2, 0.75, 0.1], o.k), [-1, -0.7, -0.2], root);
    // (let go: the open hand drops from where it left the handle — no swing back toward the shut door's handle)
    else if (hand === "drop") { const h = handleAt(PUSH_DOOR, swingAt(PUSH_DOOR, 0.38)); arms = armAt(b, "R", [h[0] - 0.02, h[1] - 0.2, h[2] - 0.08], [-1, -0.7, -0.2], root); }
    else arms = { shR: STAND.shR, elR: STAND.elR };
    keys.push({ u, pose: { ...b, ...STAND_ARMS, ...arms, wristR: hand === "handle" ? [0, 0, 0.6] : [0, 0, 0], ...extra } });
  };
  at(0, {}, "rest");
  at(0.1, { k: 0.45, sp: 0.06 }, "reach");
  at(0.2, { sp: 0.1, ch: 0.06, pz: 0.01 }, "handle");
  at(0.26, { sp: 0.16, ch: 0.08, pz: 0.03, py: 0.85 }, "handle");
  at(0.32, { sp: 0.2, ch: 0.1, pz: 0.05, py: 0.84 }, "handle");
  at(0.38, { sp: 0.22, ch: 0.1, pz: 0.05, py: 0.845 }, "handle");
  // the door flies on: the hand leaves the handle, the arm comes back down as the right foot comes through
  at(0.46, { sp: 0.16, ch: 0.06, pz: 0.03, py: 0.85 }, "drop");
  at(0.6, { sp: 0.08, pz: 0.01 }, "rest");
  at(0.8, {}, "rest");
  at(1, {}, "rest");
  return keys;
};
const doorPush = {
  name: "door_push", label: "Đẩy cửa mở, bước vào", kind: "oneshot", dur: 2.4, base: STAND, door: PUSH_DOOR, root: PUSH_ROOT,
  contacts: { L: [[0, 0.24], [0.4, 1]], R: [[0, 0.46], [0.64, 1]] }, expr: "focused",
  hands: [[0, "open"], [0.16, "grip"], [0.42, "open"]], events: [{ u: 0.2, name: "handle" }, { u: 0.26, name: "door_open" }, { u: 0.4, name: "step_L" }, { u: 0.64, name: "step_R" }],
  keys: doorPushKeys(),
};

// --- pull a door toward you: grab, lean back, step back and to the right out of its way while it comes, let go — it
// swings on to ~83 degrees; a gait then goes forward-left through the gap. Hinge on the actor's left.
const PULL_DOOR = { hingeSide: "L", hinge: [-0.2 + (DOOR_W - H_IN), DZ], width: DOOR_W, plane: DZ, handle: { inset: H_IN, y: H_Y }, swing: { u0: 0.22, u1: 0.82, from: 0, to: -1.45 } };
const PULL_ROOT = [{ u: 0.26, x: 0, z: 0 }, { u: 0.42, x: -0.16, z: -0.2, ease: "inOut" }, { u: 0.6, x: -0.26, z: -0.36, ease: "inOut" }];
const pullPose = (u, o) => {
  const root = rootAt(PULL_ROOT, u);
  // the right foot steps back-right first (0.26 -> 0.42), the left follows (0.46 -> 0.6)
  const fr = u < 0.26 ? FR : u < 0.42 ? lerp3(FR, [-0.42, AH, -0.5], smooth((u - 0.26) / 0.16)) : [-0.42, AH, -0.5];
  const fl = u < 0.46 ? FL : u < 0.6 ? lerp3(FL, [-0.11, AH, -0.37], smooth((u - 0.46) / 0.14)) : [-0.11, AH, -0.37];
  const lift = (u0, u1) => (u > u0 && u < u1 ? 0.09 * Math.sqrt(Math.sin((Math.PI * (u - u0)) / (u1 - u0))) : 0);
  const feet = { L: [fl[0] - root[0], fl[1] + lift(0.46, 0.6), fl[2] - root[1]], R: [fr[0] - root[0], fr[1] + lift(0.26, 0.42), fr[2] - root[1]] };
  return { root, b: body([o.px ?? 0, o.py ?? 0.862, o.pz ?? 0], [o.pr ?? 0.03, 0, 0], [o.sp ?? 0.04, o.tw ?? 0, 0], [o.ch ?? 0.03, o.tw ?? 0, 0], [o.hd ?? -0.05, -(o.tw ?? 0), 0], feet) };
};
const doorPullKeys = () => {
  const keys = [];
  const at = (u, o, hand) => {
    const { root, b } = pullPose(u, o);
    let arms;
    if (hand === "handle") arms = armAt(b, "R", handleAt(PULL_DOOR, swingAt(PULL_DOOR, u)), [-1, -0.8, -0.3], root);
    else if (hand === "reach") arms = armAt(b, "R", lerp3(handleAt(PULL_DOOR, swingAt(PULL_DOOR, u)), [-0.2, 0.75, 0.1], o.k), [-1, -0.7, -0.2], root);
    else arms = { shR: STAND.shR, elR: STAND.elR };
    keys.push({ u, pose: { ...b, ...STAND_ARMS, ...arms, wristR: hand === "handle" ? [0, 0, 0.6] : [0, 0, 0] } });
  };
  at(0, {}, "rest");
  at(0.1, { k: 0.45, sp: 0.08, pz: 0.02 }, "reach");
  at(0.2, { sp: 0.12, ch: 0.06, pz: 0.03 }, "handle");
  // the pull: weight back, the chest turns a little to open toward the door coming round
  at(0.28, { sp: -0.02, ch: 0.0, pz: -0.03, py: 0.85, tw: 0.08 }, "handle");
  at(0.35, { sp: -0.04, ch: 0.0, pz: -0.04, py: 0.845, tw: 0.15 }, "handle");
  at(0.42, { sp: 0.0, ch: 0.02, pz: -0.02, py: 0.85, tw: 0.2 }, "handle");
  at(0.48, { sp: 0.04, ch: 0.04, pz: 0, py: 0.855, tw: 0.2 }, "handle");
  at(0.56, { k: 0.4, sp: 0.04, tw: 0.15 }, "reach");
  at(0.72, { tw: 0.08 }, "rest");
  at(1, {}, "rest");
  return keys;
};
const doorPull = {
  name: "door_pull", label: "Kéo cửa về phía mình, lùi tránh", kind: "oneshot", dur: 2.6, base: STAND, door: PULL_DOOR, root: PULL_ROOT,
  contacts: { L: [[0, 0.46], [0.6, 1]], R: [[0, 0.26], [0.42, 1]] }, expr: "focused",
  hands: [[0, "open"], [0.16, "grip"], [0.52, "open"]], events: [{ u: 0.2, name: "handle" }, { u: 0.24, name: "door_open" }, { u: 0.42, name: "step_R" }, { u: 0.6, name: "step_L" }],
  keys: doorPullKeys(),
};

// --- shut a door behind you and lean on it. The door stands open TOWARD the actor on its right (it has just come
// through and turned round): the right hand takes the edge, swings it shut walking with it, then the actor puts its
// right shoulder and both palms on it and leans (ends in `door_hold`, the same pose with shoves).
const SHUT_Z = 0.85;
const SHUT_DOOR = { hingeSide: "R", hinge: [-0.8, SHUT_Z], width: DOOR_W, plane: SHUT_Z, handle: { inset: H_IN, y: H_Y }, swing: { u0: 0.16, u1: 0.52, from: -1.25, to: 0 } };
// (the actor drifts right as it walks with the door, so that it ends square in front of the shut door)
const SHUT_ROOT = [{ u: 0.16, x: 0, z: 0 }, { u: 0.34, x: -0.12, z: 0.05, ease: "inOut" }, { u: 0.5, x: -0.26, z: 0.36 }, { u: 0.66, x: -0.33, z: 0.5, ease: "out" }];
const shutFeet = (u) => {
  // right foot out to the right (0.18 -> 0.34), the left one forward with the door (0.34 -> 0.5), the right up behind it into a brace (0.54 -> 0.66)
  const fr0 = FR, fr1 = [-0.38, AH, 0.0], fr2 = [-0.48, AH, 0.3];
  const fl0 = FL, fl1 = [-0.2, AH, 0.62];
  let fr = u < 0.18 ? fr0 : u < 0.34 ? lerp3(fr0, fr1, smooth((u - 0.18) / 0.16)) : u < 0.54 ? fr1 : u < 0.66 ? lerp3(fr1, fr2, smooth((u - 0.54) / 0.12)) : fr2;
  const fl = u < 0.34 ? fl0 : u < 0.5 ? lerp3(fl0, fl1, smooth((u - 0.34) / 0.16)) : fl1;
  const lift = (u0, u1, h = 0.07) => (u > u0 && u < u1 ? h * Math.sqrt(Math.sin((Math.PI * (u - u0)) / (u1 - u0))) : 0);
  return { L: [fl[0], fl[1] + lift(0.34, 0.5), fl[2]], R: [fr[0], fr[1] + lift(0.18, 0.34) + lift(0.54, 0.66, 0.04), fr[2]] };
};
// the end: braced against the door, leaning in on both palms either side of the bowed head, the right leg back.
// (On this rig the head is wider than the shoulders: a shoulder ON the door would put the head through it — so the
// weight goes through the arms, the forehead a few cm off the door.)
const holdBody = (root, k, push = 0) => {
  const f = shutFeet(1);
  const feet = { L: [f.L[0] - root[0], AH, f.L[2] - root[1]], R: [f.R[0] - root[0], AH, f.R[2] - root[1]] };
  return body([0, lerp(0.862, 0.835, k), lerp(0, -0.14 + push, k)], [lerp(0.03, 0.14, k), 0, 0], [lerp(0.04, 0.12 + push, k), 0, 0],
    [lerp(0.03, 0.1, k), 0, 0], [lerp(-0.05, 0.42, k), 0, 0], feet);
};
const holdArms = (b, root, push = 0) => {
  const z = SHUT_Z - 0.065; // the palm's wrist sits a hand's thickness off the door
  // (palms either side of the head, ~0.22 out from the middle of the shut door, at head height; elbows down and out)
  const cx = SHUT_DOOR.hinge[0] + (SHUT_DOOR.hingeSide === "L" ? -1 : 1) * SHUT_DOOR.width / 2;
  return { ...armAt(b, "L", [cx + 0.22, 1.37 - push, z], [0.5, -1, 0.4], root), ...armAt(b, "R", [cx - 0.22, 1.36 - push, z], [-0.5, -1, 0.4], root), wristL: [0, 0, 0], wristR: [0, 0, 0] };
};
const doorShutKeys = () => {
  const keys = [];
  const at = (u, hand, k = 0, o = {}) => {
    const root = rootAt(SHUT_ROOT, u);
    const f = shutFeet(u);
    const feet = { L: [f.L[0] - root[0], f.L[1], f.L[2] - root[1]], R: [f.R[0] - root[0], f.R[1], f.R[2] - root[1]] };
    let b = k > 0 ? holdBody(root, k) : body([0, o.py ?? 0.862, o.pz ?? 0], [0.03, 0, 0], [o.sp ?? 0.04, o.tw ?? 0, 0], [o.ch ?? 0.03, o.tw ?? 0, 0], [-0.05, -(o.tw ?? 0) * 0.5, 0], feet);
    if (k > 0) b = { ...b, ...legsTo(b.pelvisPos, b.pelvisRot, feet) };
    let arms;
    if (hand === "edge") arms = armAt(b, "R", handleAt(SHUT_DOOR, swingAt(SHUT_DOOR, u)), [-1, -0.8, -0.3], root);
    else if (hand === "reach") arms = armAt(b, "R", lerp3(handleAt(SHUT_DOOR, swingAt(SHUT_DOOR, 0)), [-0.22, 0.75, 0.05], o.k), [-1, -0.8, -0.2], root);
    else if (hand === "hold") arms = holdArms(b, root);
    else arms = { shR: STAND.shR, elR: STAND.elR };
    keys.push({ u, pose: { ...b, ...STAND_ARMS, ...arms, ...(hand === "edge" ? { wristR: [0, 0, 0.6] } : {}) } });
  };
  at(0, "rest");
  at(0.08, "reach", 0, { k: 0.5, tw: -0.12, sp: 0.05 });
  at(0.16, "edge", 0, { tw: -0.2, sp: 0.06 });
  at(0.24, "edge", 0, { tw: -0.14, sp: 0.08, pz: 0.02 });
  at(0.32, "edge", 0, { tw: -0.06, sp: 0.1, pz: 0.03 });
  at(0.4, "edge", 0, { tw: 0.02, sp: 0.12, pz: 0.04 });
  at(0.48, "edge", 0, { tw: 0.08, sp: 0.14, pz: 0.05 });
  at(0.54, "edge", 0, { tw: 0.1, sp: 0.14, pz: 0.05 });
  // into the lean: shoulder to the door, both palms on it
  at(0.66, "hold", 0.8);
  at(0.8, "hold", 1);
  at(1, "hold", 1);
  return keys;
};
const doorShut = {
  name: "door_shut", label: "Đóng cửa sau lưng, tì vai giữ", kind: "oneshot", dur: 2.8, base: STAND, door: SHUT_DOOR, root: SHUT_ROOT, then: "door_hold",
  contacts: { L: [[0, 0.34], [0.5, 1]], R: [[0, 0.18], [0.34, 0.54], [0.66, 1]] }, expr: [[0, "focused"], [0.55, "grim"]],
  hands: [[0, "open"], [0.12, "grip"], [0.56, "flat"]], events: [{ u: 0.16, name: "handle" }, { u: 0.52, name: "door_slam" }, { u: 0.66, name: "lean" }],
  keys: doorShutKeys(),
};
// holding a door shut (the end of `door_shut`, or on its own: stand 0.35 x scale from the door, facing it — `door.plane`):
// shoulder and palms on the door, braced; a shove now and then as something hits it from the other side
const HOLD_ROOT = rootAt(SHUT_ROOT, 1);
const holdKey = (push) => {
  const b = holdBody(HOLD_ROOT, 1, push);
  return { ...b, ...STAND_ARMS, ...holdArms(b, HOLD_ROOT, push * 0.3) };
};
const DOOR_HOLD = holdKey(0);
const doorHold = {
  name: "door_hold", label: "Tì vai giữ cửa", kind: "pose", dur: 2.2, base: (DOOR_HOLD), contacts: BOTH, expr: "grim", hands: "flat",
  door: { plane: SHUT_Z - HOLD_ROOT[1] },
  events: [{ u: 0.2, name: "shove" }],
  keys: [
    { u: 0, pose: (holdKey(0)) },
    { u: 0.2, ease: "out", pose: (holdKey(0.015)) },
    { u: 0.42, ease: "inOut", pose: (holdKey(-0.005)) },
    { u: 0.75, ease: "inOut", pose: (holdKey(0.01)) },
  ],
};

// --- push a heavy thing (a car, a cabinet, a crate) / haul one backward: slow heavy gaits (`to` moves, stride per cycle)
const pushHeavy = bakeGait({
  name: "push_heavy", label: "Tì vai đẩy vật nặng", period: 1.5, stride: 0.5, duty: 0.72, zBias: -0.2, stepH: 0.05, stepW: 0.1, toeOut: 0.12,
  pelvisH: 0.8, bob: 0.008, sway: 0.012, pelvisYaw: 0.05, pelvisRoll: 0.02, lean: 0.42, chestYaw: 0.04, headPitch: 0.08,
  armSwing: 0, elbow: 1.2, heelStrike: 0.05, toeOff: 0.6, heelOff: 0.6,
  expr: "grim", hands: "flat",
  // the right shoulder leads into the thing, both palms on it at chest height, the arms bent to take the weight
  upper: (ph, { c1 }) => ({
    upChestRot: [0.42 * 0.25, 0.16, 0], lowSpineRot: [0.42 * 0.3, 0.08 + 0.03 * c1, 0],
    // (the hands well out in front of the head: the palms meet the thing before the face does)
    ...armTo("L", [0.13, 0.14, 0.5 + 0.01 * c1], [1, -0.7, 0]), ...armTo("R", [-0.11, 0.13, 0.48 - 0.01 * c1], [-1, -0.7, 0]),
    wristL: [-0.9, 0, -0.5], wristR: [-0.9, 0, 0.5],
  }),
});
pushHeavy.load = { kind: "box", ahead: 0.62, y: 0.95 }; // where the pushed thing's near face is (figure units from the root)
pushHeavy.events.push({ u: 0, name: "strain" });
const pullHeavy = bakeGait({
  name: "pull_heavy", label: "Kéo lùi vật nặng", period: 1.6, stride: 0.46, backward: true, duty: 0.72, zBias: 0.14, stepH: 0.05, stepW: 0.11, toeOut: 0.14,
  pelvisH: 0.78, bob: 0.008, sway: 0.014, pelvisYaw: 0.05, pelvisRoll: 0.02, lean: -0.3, chestYaw: 0.03, headPitch: 0.35,
  armSwing: 0, elbow: 0.3, heelStrike: 0.0, toeOff: 0.3, heelOff: 0.72,
  expr: "grim", hands: "grip",
  // both fists together low in front, the arms long: the weight hangs on them
  upper: (ph, { c1 }) => ({
    ...armTo("L", [0.045, -0.2 + 0.01 * c1, 0.44], [1, -0.4, 0]), ...armTo("R", [-0.045, -0.19 + 0.01 * c1, 0.44], [-1, -0.4, 0]),
    wristL: [0, -0.4, 0], wristR: [0, 0.4, 0],
  }),
});
pullHeavy.events.push({ u: 0, name: "strain" });

// --- a box: picked up off the floor with a straight back (knees bent), carried in front with both hands (upper layer
// over a gait), put down again. `box` = its size and where it stands on the floor in the actor's frame (figure units).
const BOX = { size: [0.36, 0.26, 0.28], floor: [0, 0.5] };
const CARRY_C = [0, -0.17, 0.27]; // the box's centre in chest space while carried
// carry (upper layer: `upper: [{ t0, clip: "carry_box" }]` over `walk`): the box hugged in front of the belly, the
// chest a little back against its weight
const CARRY_UP = { lowSpineRot: [-0.03, 0, 0], upChestRot: [-0.05, 0, 0], headRot: [0.02, 0, 0] };
const carryArms = (c = CARRY_C) => ({
  ...armTo("L", [c[0] + BOX.size[0] / 2 + 0.035, c[1] - 0.02, c[2] + 0.02], [1, -0.6, -0.4]),
  ...armTo("R", [c[0] - BOX.size[0] / 2 - 0.035, c[1] - 0.02, c[2] + 0.02], [-1, -0.6, -0.4]),
  wristL: [0, 0, -1.1], wristR: [0, 0, 1.1],
});
const carryBox = {
  name: "carry_box", label: "Bê thùng trước bụng (lớp thân trên)", kind: "pose", dur: 1.6, mask: "upper", expr: "focused", hands: "flat",
  box: BOX, carry: { chest: CARRY_C },
  base: { ...STAND, ...CARRY_UP, ...carryArms() },
  keys: [
    { u: 0, pose: { ...carryArms(), upChestRot: [-0.05, 0, 0] } },
    { u: 0.5, ease: "inOut", pose: { ...carryArms([0, -0.165, 0.27]), upChestRot: [-0.06, 0, 0] } },
  ],
};
// the full-body stand while carrying (the end of pick_box / the start of put_box)
const CARRY_STAND = { ...STAND, ...CARRY_UP, ...carryArms() };
const SQUAT = (k) => body([0, lerp(0.862, 0.44, k), lerp(0, -0.12, k)], [lerp(0.03, 0.62, k), 0, 0], [lerp(0.04, 0.22, k), 0, 0], [lerp(0.03, 0.12, k), 0, 0], [lerp(-0.05, -0.55, k), 0, 0], { L: FL, R: FR }, lerp(0.1, 0.45, k));
/** Hands on the box's sides; the box centre at `c` in the actor frame (level, square to the actor). */
const boxHands = (b, c) => ({
  ...armAt(b, "L", [c[0] + BOX.size[0] / 2 + 0.035, c[1] - 0.02, c[2] + 0.02], [1, -0.4, -0.5]),
  ...armAt(b, "R", [c[0] - BOX.size[0] / 2 - 0.035, c[1] - 0.02, c[2] + 0.02], [-1, -0.4, -0.5]),
  wristL: [0, 0, -1.1], wristR: [0, 0, 1.1],
});
const chestToActor = (pose, c) => { const F = fkD(pose); return arr(V(c).applyQuaternion(F.chestQ).add(F.chestP)); };
const BOX_FLOOR = [BOX.floor[0], BOX.size[1] / 2, BOX.floor[1]];
const BOX_CARRIED = chestToActor(CARRY_STAND, CARRY_C);
const pickBox = {
  name: "pick_box", label: "Ngồi xuống bê thùng lên", kind: "oneshot", dur: 2.0, base: STAND, contacts: BOTH, then: "carry_box", expr: "focused",
  box: BOX, grab: 0.42, hands: [[0, "open"], [0.36, "flat"]], events: [{ u: 0.42, name: "grab" }, { u: 0.6, name: "lift" }],
  keys: (() => {
    const k = [];
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    { const b = SQUAT(0.6); k.push({ u: 0.22, pose: { ...b, ...boxHands(b, [0, 0.42, 0.42]) } }); }
    { const b = SQUAT(1); k.push({ u: 0.42, ease: "inOut", pose: { ...b, ...boxHands(b, BOX_FLOOR) } }); }
    // the lift: legs first, the box comes up close to the body
    for (const [u, s] of [[0.58, 0.3], [0.74, 0.65], [0.88, 0.9]]) {
      const b = SQUAT(1 - s);
      const c = lerp3(BOX_FLOOR, BOX_CARRIED, s);
      c[2] = lerp(BOX_FLOOR[2], BOX_CARRIED[2], Math.min(1, s * 1.3));
      k.push({ u, pose: { ...b, ...boxHands(b, c) } });
    }
    k.push({ u: 1, pose: CARRY_STAND });
    return k;
  })(),
};
pickBox.box.carried = BOX_CARRIED;
const putBox = {
  name: "put_box", label: "Đặt thùng xuống", kind: "oneshot", dur: 1.9, base: CARRY_STAND, contacts: BOTH, expr: "focused",
  previewFrom: "carry_stand", box: BOX, release: 0.55, hands: [[0, "flat"], [0.6, "open"]], events: [{ u: 0.5, name: "set_down" }],
  keys: (() => {
    const k = [];
    k.push({ u: 0, pose: CARRY_STAND });
    for (const [u, s] of [[0.15, 0.85], [0.3, 0.55], [0.5, 0]]) {
      const b = SQUAT(1 - s);
      const c = lerp3(BOX_FLOOR, BOX_CARRIED, s);
      c[2] = lerp(BOX_FLOOR[2], BOX_CARRIED[2], Math.min(1, s * 1.3));
      k.push({ u, pose: { ...b, ...boxHands(b, c) } });
    }
    { const b = SQUAT(0.9); k.push({ u: 0.62, pose: { ...b, ...boxHands(b, [0, 0.36, 0.42]) } }); }
    k.push({ u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } });
    return k;
  })(),
};
// (standing still holding the box — the full-body twin of carry_box, the start of put_box)
const carryStand = {
  name: "carry_stand", label: "Đứng ôm thùng", kind: "pose", stand: true, dur: 3, base: CARRY_STAND, contacts: BOTH, expr: "focused", hands: "flat",
  keys: [{ u: 0, pose: { upChestRot: CARRY_UP.upChestRot } }, { u: 0.5, pose: { upChestRot: [-0.06, 0.04, 0] } }],
};

// --- hand something over / take it: two people facing each other, 0.9 x scale apart (root to root). The thing is
// a hand prop (`prop`, e.g. "can:R"): it leaves the giver's hand and shows in the taker's at the same u (0.52) —
// start both clips at the same t0. `handover.gap` = the distance they stand apart.
const HO_GAP = 0.9;
const HO_P = [-0.035, 0.98, HO_GAP / 2 - 0.02]; // where each one's right hand meets the other's (its own frame)
const offerBody = (k) => body([0, 0.862, lerp(0, 0.02, k)], [0.03, 0, 0], [lerp(0.04, 0.09, k), 0, 0], [lerp(0.03, 0.06, k), lerp(0, 0.06, k), 0], [lerp(-0.05, 0.12, k), 0, 0]);
const offer = (k, z = HO_P[2]) => { const b = offerBody(k); return { ...b, ...STAND_ARMS, ...armAt(b, "R", [HO_P[0], HO_P[1], z], [-1, -0.8, -0.3]), wristR: [0, 0, 0.3] }; };
const handOver = {
  name: "hand_over", label: "Đưa đồ cho người đối diện", kind: "oneshot", dur: 2.2, base: STAND, contacts: BOTH, expr: "calm",
  handover: { gap: HO_GAP, at: 0.52 }, prop: [[0, "can:R"], [0.52, null]], hands: [[0, "grip"], [0.54, "open"]], events: [{ u: 0.52, name: "release" }],
  keys: [
    { u: 0, pose: { ...STAND, ...STAND_ARMS } },
    { u: 0.26, ease: "inOut", pose: { ...offer(0.85), headRot: [0.1, 0, 0] } },
    { u: 0.32, ease: "inOut", pose: offer(1) },
    { u: 0.52, pose: offer(1, HO_P[2] + 0.005) },
    { u: 0.57, pose: { ...offer(0.9, HO_P[2] - 0.025), wristR: [0, 0, 0.16] } },
    { u: 0.9, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};
const takeFrom = {
  name: "take_from", label: "Nhận đồ từ người đối diện", kind: "oneshot", dur: 2.2, base: STAND, contacts: BOTH, expr: "calm",
  handover: { gap: HO_GAP, at: 0.52 }, prop: [[0, null], [0.52, "can:R"]], hands: [[0, "open"], [0.5, "grip"]], events: [{ u: 0.5, name: "take" }],
  keys: [
    { u: 0, pose: { ...STAND, ...STAND_ARMS } },
    { u: 0.22, pose: { ...offerBody(0.3), ...STAND_ARMS, headRot: [0.06, 0, 0] } },
    { u: 0.48, ease: "inOut", pose: offer(1, HO_P[2] + 0.02) },
    // weight transfers at u 0.52: the receiving wrist yields slightly downward before pulling back
    { u: 0.55, pose: (() => { const b = offerBody(1); return { ...b, ...STAND_ARMS, ...armAt(b, "R", [HO_P[0], HO_P[1] - 0.016, HO_P[2] + 0.01], [-1, -0.8, -0.3]), wristR: [0.08, 0, 0.36] }; })() },
    // gaze dips to the item ahead of the arm settling, then down to the side
    { u: 0.68, pose: { headRot: [0.28, 0, 0] } },
    { u: 0.76, ease: "inOut", pose: (() => { const b = offerBody(0.5); return { ...b, ...STAND_ARMS, ...armTo("R", [-0.08, -0.1, 0.24], [-1, -0.7, -0.2]), wristR: [0, 0, 0.3], headRot: [0.24, 0, 0] }; })() },
    { u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};

// ===================================================================================================================
// Smoke and gas (FX cluster 2, docs/h3-fx-roadmap.md F2, 2026-12-10) — motion-track.js lays cover_mouth + cough on the
// living whose head is in thick smoke by itself (fx-expand.js smokeAreas); they can also be put by hand.
// ===================================================================================================================
// the right forearm (the sleeve) across the nose and mouth, the elbow up and out in front, the head bowed a little
// (layer `mask: "armR"`: the left arm keeps swinging with the gait; with the cough below on top)
const coverKey = (k) => ({ ...armTo("R", [0.03 + k, 0.41 + k, 0.22], [-1, 0.55, 0.7]), wristR: [0.15, -0.3, -0.1] });
const coverMouth = {
  name: "cover_mouth", label: "Che mũi miệng bằng tay áo (lớp tay phải)", kind: "pose", dur: 2.2, mask: "armR", expr: "grim", hands: { R: "grip" },
  base: { ...STAND, headRot: [0.14, 0, 0], ...coverKey(0) },
  keys: [
    { u: 0, pose: coverKey(0) },
    { u: 0.5, ease: "inOut", pose: coverKey(0.006) },
  ],
};
// a cough (ADDITIVE, `motion.add: [{ t0, t1, clip: "cough", mask: "torso" }]`): two sharp jerks of the chest and head
// forward, the shoulders hunching, then a breath — every 1.6 s
// (the head jerks with the chest, hardly on its own: a sleeve held over the mouth stays over it)
const coughJerk = (k) => ({ upChestRot: [0.17 * k, 0, 0], lowSpineRot: [0.07 * k, 0, 0], headRot: [0.05 * k, 0, 0], shL: [0, 0, -0.05 * k], shR: [0, 0, 0.05 * k] });
const cough = {
  name: "cough", label: "Ho sặc (lớp cộng)", kind: "additive", dur: 1.6, mask: "torso",
  events: [{ u: 0.08, name: "cough" }, { u: 0.33, name: "cough" }],
  keys: [
    { u: 0, ease: "out", pose: coughJerk(0) },
    { u: 0.08, ease: "inOut", pose: coughJerk(1) },
    { u: 0.2, ease: "inOut", pose: coughJerk(-0.12) },
    { u: 0.33, ease: "inOut", pose: coughJerk(0.85) },
    { u: 0.48, ease: "inOut", pose: coughJerk(-0.1) },
    { u: 0.75, ease: "inOut", pose: coughJerk(0) },
  ],
};
// bent over coughing (tear gas, thick smoke): the left hand on the knee, the right fist at the mouth, the chest heaving
const coughBentKey = (c) => {
  const b = body([0, 0.8 - c * 0.02, -0.12], [0.42, 0, 0], [0.2 + c * 0.6, 0, 0], [0.16 + c, 0, 0], [-0.3 + c * 0.5, 0, 0], KNEE_FEET, 0.2);
  const F = fkD(b);
  const k = F.knLP, h = F.hipLP, pk = k.clone().lerp(h, 0.2);
  // (the head sphere's centre is ~0.2 above headP; the mouth on its front, a little below the middle)
  const mouth = new THREE.Vector3(0, 0.05, 0.24).applyQuaternion(F.headQ).add(F.headP);
  return { ...b, ...armAt(b, "L", [pk.x + 0.02, pk.y + 0.035, pk.z + 0.04], [1, 0.2, -0.6]), ...armAt(b, "R", [mouth.x + 0.04, mouth.y - 0.05, mouth.z + 0.06], [-1, -0.6, 0.2]), wristL: [0.5, 0, 0], wristR: [0.2, -0.4, 0] };
};
const coughBent = {
  name: "cough_bent", label: "Cúi gập người ho", kind: "pose", dur: 1.8, base: coughBentKey(0), contacts: BOTH, expr: "grim", hands: { L: "flat", R: "grip" },
  events: [{ u: 0.1, name: "cough" }, { u: 0.35, name: "cough" }, { u: 0.6, name: "cough" }],
  keys: [
    { u: 0, ease: "inOut", pose: coughBentKey(0) },
    { u: 0.1, ease: "inOut", pose: coughBentKey(0.14) },
    { u: 0.22, ease: "inOut", pose: coughBentKey(0) },
    { u: 0.35, ease: "inOut", pose: coughBentKey(0.12) },
    { u: 0.47, ease: "inOut", pose: coughBentKey(0) },
    { u: 0.6, ease: "inOut", pose: coughBentKey(0.1) },
    { u: 0.78, ease: "inOut", pose: coughBentKey(-0.02) },
  ],
};

// ===================================================================================================================
// Water vs fire (FX Phase F8, docs/h3-fx-roadmap.md §10): extinguisher, fire hose, douse (water / dirt / stomp / blanket)
// ===================================================================================================================
const EXT_FEET = { L: [0.16, AH, 0.08], R: [-0.16, AH, -0.16] };
const extSprayKey = (aimY, sweep) => {
  const b = body([0, 0.83, -0.02], [0.06, -0.1, 0], [0.08, 0.04, 0], [0.1, 0.06 + sweep, 0], [-0.14, 0.02 - sweep * 0.4, 0], EXT_FEET, 0.16);
  return {
    ...b,
    ...armTo("R", [-0.2, -0.12, 0.18], [-0.55, -1, -0.4]),
    ...armTo("L", [0.02 + sweep * 0.25, aimY, 0.44], [0.45, -0.8, -0.2]),
    wristL: [0.1, 0, 0], wristR: [0.15, 0, 0],
  };
};
const extSpray = {
  name: "ext_spray", label: "Xịt bình chữa cháy (tầm ngang)", kind: "pose", dur: 2.2, prop: "ext_spray",
  base: extSprayKey(0.06, 0), contacts: BOTH, expr: "focused", hands: { L: "grip", R: "grip" },
  keys: [
    { u: 0, pose: extSprayKey(0.06, -0.05) },
    { u: 0.5, ease: "inOut", pose: extSprayKey(0.06, 0.05) },
  ],
};
const extSprayLow = {
  name: "ext_spray_low", label: "Xịt bình chữa cháy (cúi thấp)", kind: "pose", dur: 2.2, prop: "ext_spray",
  base: { ...extSprayKey(-0.14, 0), lowSpineRot: [0.22, 0.04, 0], upChestRot: [0.22, 0.06, 0], headRot: [-0.32, 0, 0] },
  contacts: BOTH, expr: "focused", hands: { L: "grip", R: "grip" },
  keys: [
    { u: 0, pose: { ...extSprayKey(-0.14, -0.06), lowSpineRot: [0.22, 0.04, 0], upChestRot: [0.22, 0.0, 0], headRot: [-0.32, 0, 0] } },
    { u: 0.5, ease: "inOut", pose: { ...extSprayKey(-0.14, 0.06), lowSpineRot: [0.22, 0.04, 0], upChestRot: [0.22, 0.1, 0], headRot: [-0.32, -0.04, 0] } },
  ],
};
const extSprayHigh = {
  name: "ext_spray_high", label: "Xịt bình chữa cháy (hướng lên)", kind: "pose", dur: 2.2, prop: "ext_spray",
  base: extSprayKey(0.24, 0), contacts: BOTH, expr: "focused", hands: { L: "grip", R: "grip" },
  keys: [
    { u: 0, pose: extSprayKey(0.24, -0.05) },
    { u: 0.5, ease: "inOut", pose: extSprayKey(0.24, 0.05) },
  ],
};
const EXT_PIN_BASE = {
  ...body([0, 0.85, 0], [0.03, 0, 0], [0.05, 0, 0], [0.06, 0, 0], [0.16, 0, 0]),
  ...armTo("R", [-0.14, 0.02, 0.24], [-0.5, -1, -0.2]),
  ...armTo("L", [-0.02, 0.08, 0.26], [0.5, -1, -0.2]),
};
const extPin = {
  name: "ext_pin", label: "Rút chốt bình chữa cháy", kind: "oneshot", dur: 0.85, prop: "ext_pin",
  base: EXT_PIN_BASE, contacts: BOTH, expr: "focused", hands: { L: "pinch", R: "grip" },
  events: [{ u: 0.55, name: "pin_out" }],
  keys: [
    { u: 0, pose: EXT_PIN_BASE },
    { u: 0.35, ease: "inOut", pose: { ...EXT_PIN_BASE, ...armTo("L", [-0.06, 0.08, 0.26], [0.5, -1, -0.2]) } },
    { u: 0.65, ease: "out", pose: { ...EXT_PIN_BASE, ...armTo("L", [0.18, 0.1, 0.26], [0.7, -0.8, -0.2]) } },
    { u: 1, ease: "inOut", pose: { ...extSprayKey(0.06, 0) } },
  ],
};
const EXT_GUARD_BASE = {
  ...body([0, 0.82, -0.02], [0.07, -0.14, 0], [0.06, 0.04, 0], [0.08, 0.04, 0], [-0.14, 0.08, 0], EXT_FEET, 0.18),
  ...armTo("R", [-0.14, 0.06, 0.18], [-0.6, -1, -0.3]),
  ...armTo("L", [0.02, 0.1, 0.35], [0.5, -1, -0.2]),
  wristL: [0.3, 0, 0], wristR: [0.6, 0, 0],
};
const extGuard = {
  name: "ext_guard", label: "Thủ thế bình chữa cháy (hai tay)", kind: "pose", dur: 2.6, prop: "ext_ram",
  base: EXT_GUARD_BASE, contacts: BOTH, expr: "grim", hands: "grip",
  keys: [
    { u: 0, pose: EXT_GUARD_BASE },
    { u: 0.5, ease: "inOut", pose: { ...EXT_GUARD_BASE, pelvisPos: [0, 0.824, -0.024], upChestRot: [0.06, 0.04, 0] } },
  ],
};
const hoseSprayKey = (sw) => {
  const b = body([0, 0.81, -0.04], [-0.05, -0.1, 0], [0.05, 0.03, 0], [0.06, 0.05 + sw, 0], [-0.05, 0, 0], EXT_FEET, 0.22);
  return {
    ...b,
    ...armTo("R", [-0.16, -0.06, 0.24], [-0.6, -1, -0.3]),
    ...armTo("L", [0.02 + sw * 0.2, 0.06, 0.44], [0.5, -0.8, -0.2]),
    wristL: [0.2, 0, 0], wristR: [0.3, 0, 0],
  };
};
const hoseSpray = {
  name: "hose_spray", label: "Giữ vòi cứu hỏa phun nước", kind: "pose", dur: 2.4, prop: "hose",
  base: hoseSprayKey(0), contacts: BOTH, expr: "grim", hands: "grip",
  keys: [
    { u: 0, pose: hoseSprayKey(-0.04) },
    { u: 0.5, ease: "inOut", pose: hoseSprayKey(0.04) },
  ],
};
// douse with water (bucket / pot heave forward)
const douseWater = {
  name: "douse_water", label: "Tạt nước dập lửa", kind: "oneshot", dur: 1.2, prop: "bucket:R",
  base: STAND, contacts: BOTH, expr: "focused", hands: "grip",
  events: [{ u: 0.48, name: "splash" }],
  keys: [
    { u: 0, pose: { ...STAND, ...armTo("L", [0.15, -0.06, 0.26], [0.7, -1, -0.2]), ...armTo("R", [-0.15, -0.06, 0.26], [-0.7, -1, -0.2]) } },
    { u: 0.24, ease: "out", pose: { ...body([0, 0.82, -0.05], [0.12, -0.18, 0], [0.1, -0.1, 0], [0.12, -0.15, 0], [-0.16, 0.2, 0]), ...armTo("L", [0.04, -0.08, 0.14], [0.6, -1, -0.3]), ...armTo("R", [-0.16, -0.08, 0.12], [-0.6, -1, -0.3]) } },
    { u: 0.48, ease: "in", pose: { ...body([0, 0.82, 0.06], [0.22, 0.1, 0], [0.16, 0.08, 0], [0.18, 0.12, 0], [-0.26, -0.1, 0]), ...armTo("L", [0.1, 0.1, 0.48], [0.7, -0.6, 0]), ...armTo("R", [-0.1, 0.1, 0.48], [-0.7, -0.6, 0]) } },
    { u: 0.72, pose: { ...body([0, 0.84, 0.04], [0.14, 0.06, 0], [0.12, 0.04, 0], [0.12, 0.06, 0], [-0.18, -0.05, 0]), ...armTo("L", [0.12, 0.04, 0.4], [0.7, -0.7, 0]), ...armTo("R", [-0.12, 0.04, 0.4], [-0.7, -0.7, 0]) } },
    { u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};
// douse with dirt (crouch scoop + toss forward)
const douseDirt = {
  name: "douse_dirt", label: "Hốt đất ném dập lửa", kind: "oneshot", dur: 1.1,
  base: STAND, contacts: BOTH, expr: "focused", hands: [[0, "open"], [0.25, "cup"], [0.55, "spread"], [0.85, "open"]],
  events: [{ u: 0.5, name: "throw_dirt" }],
  keys: [
    { u: 0, pose: { ...STAND, ...STAND_ARMS } },
    { u: 0.28, ease: "inOut", pose: { ...body([0, 0.62, -0.08], [0.55, 0, 0], [0.35, 0, 0], [0.25, 0, 0], [-0.45, 0, 0], KNEE_FEET, 0.2), ...armTo("L", [0.12, -0.08, 0.34], [0.7, -0.8, 0]), ...armTo("R", [-0.12, -0.08, 0.34], [-0.7, -0.8, 0]) } },
    { u: 0.52, ease: "out", pose: { ...body([0, 0.82, 0.04], [0.18, 0, 0], [0.12, 0, 0], [0.12, 0, 0], [-0.22, 0, 0]), ...armTo("L", [0.12, 0.14, 0.46], [0.7, -0.6, 0]), ...armTo("R", [-0.12, 0.14, 0.46], [-0.7, -0.6, 0]) } },
    { u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};
// stomp out embers (alternating sharp heel stomps)
const stompKey = (side, lift) => {
  const fL = side === "L" ? [0.14, AH + lift * 0.18, 0.16 * lift - 0.02] : [0.15, AH, -0.02];
  const fR = side === "R" ? [-0.14, AH + lift * 0.18, 0.16 * lift - 0.02] : [-0.15, AH, -0.06];
  return {
    ...body([0, 0.84 - (1 - lift) * 0.02, 0], [0.12, 0, 0], [0.12, 0, 0], [0.14, 0, 0], [0.18, 0, 0], { L: fL, R: fR }, 0.15),
    shL: [0.1, 0, 0.32], elL: -0.5, shR: [0.1, 0, -0.32], elR: -0.5,
  };
};
const stompFire = {
  name: "stomp_fire", label: "Giậm chân dập tàn lửa", kind: "cycle", dur: 0.9,
  base: stompKey("R", 0), contacts: { L: [[0.3, 1]], R: [[0, 0.45], [0.8, 1]] }, expr: "grim", hands: "fist",
  events: [{ u: 0.25, name: "stomp" }, { u: 0.75, name: "stomp" }],
  keys: [
    { u: 0, pose: stompKey("L", 0.9) },
    { u: 0.25, ease: "in", pose: stompKey("L", 0) },
    { u: 0.5, pose: stompKey("R", 0.9) },
    { u: 0.75, ease: "in", pose: stompKey("R", 0) },
  ],
};
// douse with blanket (spread and press blanket down over fire)
const douseBlanket = {
  name: "douse_blanket", label: "Phủ chăn dập lửa", kind: "oneshot", dur: 1.3,
  base: STAND, contacts: BOTH, expr: "focused", hands: "flat",
  events: [{ u: 0.55, name: "cover" }],
  keys: [
    { u: 0, pose: { ...STAND, ...armTo("L", [0.24, 0.16, 0.32], [0.8, -0.7, 0]), ...armTo("R", [-0.24, 0.16, 0.32], [-0.8, -0.7, 0]) } },
    { u: 0.55, ease: "inOut", pose: { ...body([0, 0.66, 0.02], [0.48, 0, 0], [0.28, 0, 0], [0.24, 0, 0], [-0.36, 0, 0], KNEE_FEET, 0.2), ...armTo("L", [0.22, -0.02, 0.44], [0.8, -0.6, 0]), ...armTo("R", [-0.22, -0.02, 0.44], [-0.8, -0.6, 0]) } },
    { u: 0.78, pose: { ...body([0, 0.68, 0.01], [0.44, 0, 0], [0.26, 0, 0], [0.22, 0, 0], [-0.34, 0, 0], KNEE_FEET, 0.2), ...armTo("L", [0.2, 0.0, 0.42], [0.8, -0.6, 0]), ...armTo("R", [-0.2, 0.0, 0.42], [-0.8, -0.6, 0]) } },
    { u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};

export const ACTING2_CLIPS = [
  coverMouth, cough, coughBent,
  extSpray, extSprayLow, extSprayHigh, extPin, extGuard, hoseSpray, douseWater, douseDirt, stompFire, douseBlanket,
  cower, handsUp, handsToFace, hugKnees,
  handsOnKnees, leanWall, slideWall, sitWall, clutchArm, clutchSide, breathLight, breathHard, breathSpent,
  doorPush, doorPull, doorShut, doorHold, pushHeavy, pullHeavy, carryBox, carryStand, pickBox, putBox, handOver, takeFrom,
];
