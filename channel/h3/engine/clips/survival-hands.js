// Wave 7 (row 57) — fine hand acting for survival / desk / comms / ammo work (2026-12-11).
// Hand-keyed on the rig's pose channels in chest space (+x left, +y up, +z forward; shoulders (±0.15, 0.22, 0),
// head centre (0, 0.50, 0) with Rig D radius 0.215 m). Authored via `armTo` from motion-ik.js.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { hash01 } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";

const D = dimsForRig(null);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;

function armTo(side, hand, pole, ref = side === "L" ? [0.05, 0, 0.12] : [0.05, 0, -0.12]) {
  const sh = side === "L" ? D.shL : D.shR;
  const s = solveArm(sh, V(hand), V(pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
const arms = (L, R) => ({ ...(L ? armTo("L", ...L) : {}), ...(R ? armTo("R", ...R) : {}) });
const UP = (o) => ({ ...STAND, ...o });

const POLE_DESK_L = [0.65, -0.85, -0.25];
const POLE_DESK_R = [-0.65, -0.85, -0.25];

// -------------------------------------------------------------------------------------------------------------------
// 1. type_keyboard — both hands on the desktop_pc keyboard plane (desk 0.75 m + keys 0.024 m = 0.774 m;
//    seated in sit_chair chestP.y is 0.775 m, so chest-space y ≈ +0.048..+0.064 puts wrists/palms right over the keys
//    at 0.78..0.80 m while the arms stay well below the monitor screen at y = 0.90..1.12 m).
// -------------------------------------------------------------------------------------------------------------------
const TYPE_BASE = UP({
  lowSpineRot: [0.10, 0, 0],
  upChestRot: [0.09, 0, 0],
  headRot: [0.18, 0, 0],
  ...arms([[0.09, 0.056, 0.31], POLE_DESK_L], [[-0.09, 0.056, 0.31], POLE_DESK_R]),
  wristL: [0.18, 0, -0.1],
  wristR: [0.18, 0, 0.1],
});
const typeKey = (lx, ly, lz, rx, ry, rz, wL, wR, hdY = 0) => ({
  headRot: [0.18, hdY, 0],
  ...arms([[lx, ly, lz], POLE_DESK_L], [[rx, ry, rz], POLE_DESK_R]),
  wristL: [wL, 0, -0.1],
  wristR: [wR, 0, 0.1],
});
const typeKeyboard = {
  name: "type_keyboard",
  label: "Gõ bàn phím (lớp thân trên)",
  kind: "cycle",
  dur: 1.6,
  mask: "upper",
  expr: "focused",
  hands: "flat",
  base: TYPE_BASE,
  events: [
    { u: 0.12, name: "key_tap" },
    { u: 0.36, name: "key_tap" },
    { u: 0.62, name: "key_tap" },
    { u: 0.86, name: "key_tap" },
  ],
  keys: [
    { u: 0, pose: typeKey(0.09, 0.058, 0.31, -0.09, 0.054, 0.31, 0.14, 0.24, 0.0) },
    { u: 0.14, pose: typeKey(0.105, 0.050, 0.32, -0.08, 0.064, 0.30, 0.26, 0.10, 0.03) },
    { u: 0.34, pose: typeKey(0.08, 0.064, 0.30, -0.10, 0.050, 0.32, 0.10, 0.28, 0.04) },
    { u: 0.56, pose: typeKey(0.11, 0.052, 0.315, -0.075, 0.062, 0.305, 0.25, 0.12, -0.02) },
    { u: 0.78, pose: typeKey(0.085, 0.062, 0.305, -0.11, 0.050, 0.32, 0.12, 0.27, -0.04) },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 2. mouse_click — right hand on mouse beside keyboard (x ≈ -0.19, y ≈ 0.054), small clicks + subtle sweep;
//    left hand rests near keyboard edge; live screen stays unobstructed.
// -------------------------------------------------------------------------------------------------------------------
const MOUSE_BASE = UP({
  lowSpineRot: [0.10, 0, 0],
  upChestRot: [0.09, -0.02, 0],
  headRot: [0.16, -0.04, 0],
  ...arms([[0.11, 0.048, 0.29], POLE_DESK_L], [[-0.19, 0.054, 0.31], POLE_DESK_R]),
  wristL: [0.22, 0, -0.12],
  wristR: [0.20, 0, 0.06],
});
const mouseClick = {
  name: "mouse_click",
  label: "Nhấp chuột máy tính (lớp thân trên)",
  kind: "cycle",
  dur: 1.8,
  mask: "upper",
  expr: "focused",
  hands: { L: "flat", R: "point" },
  base: MOUSE_BASE,
  events: [
    { u: 0.20, name: "mouse_click" },
    { u: 0.34, name: "mouse_click" },
    { u: 0.72, name: "mouse_click" },
  ],
  keys: [
    { u: 0, pose: { ...armTo("R", [-0.19, 0.054, 0.31], POLE_DESK_R), wristR: [0.20, 0, 0.06], headRot: [0.16, -0.04, 0] } },
    { u: 0.16, ease: "inOut", pose: { ...armTo("R", [-0.185, 0.055, 0.32], POLE_DESK_R), wristR: [0.16, 0, 0.06] } },
    { u: 0.22, ease: "out", pose: { ...armTo("R", [-0.185, 0.049, 0.32], POLE_DESK_R), wristR: [0.30, 0, 0.06] } },
    { u: 0.30, pose: { ...armTo("R", [-0.185, 0.055, 0.32], POLE_DESK_R), wristR: [0.16, 0, 0.06] } },
    { u: 0.36, ease: "out", pose: { ...armTo("R", [-0.185, 0.049, 0.32], POLE_DESK_R), wristR: [0.30, 0, 0.06] } },
    { u: 0.56, ease: "inOut", pose: { ...armTo("R", [-0.205, 0.054, 0.30], POLE_DESK_R), wristR: [0.18, 0, 0.06], headRot: [0.15, 0.03, 0] } },
    { u: 0.72, ease: "out", pose: { ...armTo("R", [-0.205, 0.048, 0.30], POLE_DESK_R), wristR: [0.30, 0, 0.06] } },
    { u: 0.84, pose: { ...armTo("R", [-0.195, 0.054, 0.305], POLE_DESK_R), wristR: [0.18, 0, 0.06] } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 3. scroll_phone — thumb scroll over `hold_phone` (standing or sitting via upper mask).
//    Matches acting.js `hold_phone` left-hand hold ([0.03, 0.17, 0.3], wristL: [0.9, 0, 0]) and head pitch.
// -------------------------------------------------------------------------------------------------------------------
const SCROLL_BASE = UP({
  upChestRot: [0.16, 0, 0],
  headRot: [0.62, 0, 0],
  ...arms([[0.03, 0.17, 0.30], [1, -0.7, 0]], [[-0.03, 0.175, 0.295], [-1, -0.7, 0]]),
  wristL: [0.9, 0, 0],
  wristR: [0.25, -0.25, 0.15],
});
const scrollPhone = {
  name: "scroll_phone",
  label: "Vuốt màn hình điện thoại (lớp thân trên)",
  kind: "cycle",
  dur: 1.8,
  mask: "upper",
  expr: "focused",
  prop: "phone:L",
  hands: { L: "grip", R: "thumb" },
  base: SCROLL_BASE,
  events: [
    { u: 0.18, name: "screen_scroll" },
    { u: 0.62, name: "screen_scroll" },
  ],
  keys: [
    { u: 0, pose: { ...armTo("R", [-0.03, 0.175, 0.295], [-1, -0.7, 0]), wristR: [0.28, -0.25, 0.15] } },
    { u: 0.14, ease: "in", pose: { ...armTo("R", [-0.028, 0.172, 0.288], [-1, -0.7, 0]), wristR: [0.34, -0.25, 0.15] } },
    { u: 0.34, ease: "out", pose: { ...armTo("R", [-0.028, 0.222, 0.292], [-1, -0.7, 0]), wristR: [0.06, -0.25, 0.15] } },
    { u: 0.48, ease: "inOut", pose: { ...armTo("R", [-0.032, 0.176, 0.302], [-1, -0.7, 0]), wristR: [0.26, -0.25, 0.15] } },
    { u: 0.60, ease: "in", pose: { ...armTo("R", [-0.030, 0.174, 0.288], [-1, -0.7, 0]), wristR: [0.34, -0.25, 0.15] } },
    { u: 0.80, ease: "out", pose: { ...armTo("R", [-0.030, 0.224, 0.292], [-1, -0.7, 0]), wristR: [0.08, -0.25, 0.15] } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 4. radio_talk — walkie-talkie raised in front of the mouth (Rig D head centre (0, 0.50, 0), r = 0.215).
//    In `radio.mjs` walkie variant: grip_r = [0,0,0], axis = [0,1,0] -> hand +Z, palm = [0,0,-1] -> hand +X,
//    speaker = [0, +0.059, +0.018] (along hand +Z, -X), PTT button along hand +Y.
//    Wrist at chest-space [-0.09, 0.33, 0.27] is 0.332 m from head centre (> headR + handR = 0.265 m),
//    keeping both wrist and fist cleanly outside the head sphere while speaker sits ~6 cm in front of the mouth.
// -------------------------------------------------------------------------------------------------------------------
const RADIO_ARM = (dy = 0, dz = 0) => ({
  ...armTo("R", [-0.09, 0.33 + dy, 0.27 + dz], [-0.75, -0.9, 0.15]),
  wristR: [0.08, 0.25, -0.15],
});
const RADIO_BASE = UP({
  upChestRot: [0.04, 0, 0],
  headRot: [0.08, -0.06, 0],
  ...arms([[0.15, -0.22, 0.14], [1, -0.4, -0.2]], null),
  ...RADIO_ARM(),
  wristL: [0, 0, -0.1],
});
const radioTalk = {
  name: "radio_talk",
  label: "Nói bộ đàm (lớp thân trên)",
  kind: "pose",
  dur: 2.8,
  mask: "upper",
  expr: "focused",
  prop: "radio:R",
  hands: { L: "open", R: "grip" },
  base: RADIO_BASE,
  events: [
    { u: 0.10, name: "ptt_press" },
    { u: 0.88, name: "ptt_release" },
  ],
  keys: [
    { u: 0, pose: { headRot: [0.08, -0.06, 0], ...RADIO_ARM(0, 0) } },
    { u: 0.22, ease: "inOut", pose: { headRot: [0.10, -0.04, 0], ...RADIO_ARM(0.008, -0.005) } },
    { u: 0.55, ease: "inOut", pose: { headRot: [0.07, -0.10, 0], ...RADIO_ARM(0.004, 0.004) } },
    { u: 0.84, ease: "inOut", pose: { headRot: [0.09, -0.06, 0], ...RADIO_ARM(0, 0) } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 5. load_magazine — two-hand coordination: left holds magazine upright in front of chest,
//    right thumb/pinch feeds rounds one by one down into the feed lips.
// -------------------------------------------------------------------------------------------------------------------
const MAG_BASE = UP({
  lowSpineRot: [0.06, 0, 0],
  upChestRot: [0.10, 0, 0],
  headRot: [0.46, 0, 0],
  ...arms([[0.06, 0.06, 0.29], [0.8, -0.8, -0.2]], [[-0.06, 0.08, 0.29], [-0.8, -0.8, -0.2]]),
  wristL: [0.55, -0.2, 0.35],
  wristR: [0.35, 0.3, -0.2],
});
const loadMagazine = {
  name: "load_magazine",
  label: "Nạp đạn vào băng đạn (lớp thân trên)",
  kind: "cycle",
  dur: 1.5,
  mask: "upper",
  expr: "focused",
  prop: "ammo_kit:L",
  hands: { L: "grip", R: "pinch" },
  base: MAG_BASE,
  events: [{ u: 0.48, name: "mag_round_in" }],
  keys: [
    // reach right hand beside/down for a fresh round
    { u: 0, pose: { ...arms([[0.06, 0.06, 0.29], [0.8, -0.8, -0.2]], [[-0.10, 0.02, 0.27], [-0.8, -0.8, -0.2]]), wristR: [0.25, 0.2, -0.1] } },
    // bring round above the magazine feed lips
    { u: 0.28, ease: "inOut", pose: { ...arms([[0.06, 0.06, 0.29], [0.8, -0.8, -0.2]], [[-0.01, 0.14, 0.30], [-0.8, -0.8, -0.2]]), wristR: [0.45, 0.35, -0.25] } },
    // thumb presses round down & back into feed lips
    { u: 0.50, ease: "out", pose: { ...arms([[0.06, 0.052, 0.29], [0.8, -0.8, -0.2]], [[0.03, 0.105, 0.285], [-0.8, -0.8, -0.2]]), wristR: [0.65, 0.4, -0.3] } },
    // release pressure, lift slightly before next round
    { u: 0.72, ease: "inOut", pose: { ...arms([[0.06, 0.06, 0.29], [0.8, -0.8, -0.2]], [[-0.05, 0.09, 0.29], [-0.8, -0.8, -0.2]]), wristR: [0.35, 0.25, -0.15] } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 6. hand_tremble — additive fine shake of both hands, deterministic & seek-safe (baked via hash01 + harmonics).
// -------------------------------------------------------------------------------------------------------------------
const TREMBLE_N = 16;
const trembleKeys = [];
for (let i = 0; i < TREMBLE_N; i++) {
  const u = i / TREMBLE_N;
  const env = Math.sin(Math.PI * u); // smooth envelope returning to 0 at u=0 / u=1 seam
  const h = (s) => (hash01(i * 19.37 + s) - 0.5) * 2 * env;
  const s1 = Math.sin(u * Math.PI * 6) * env;
  const s2 = Math.sin(u * Math.PI * 8 + 0.5) * env;
  trembleKeys.push({
    u,
    pose: {
      shL: [r3(0.020 * s1 + 0.010 * h(1)), r3(0.014 * h(2)), r3(0.016 * s2)],
      shR: [r3(-0.020 * s2 + 0.010 * h(3)), r3(0.014 * h(4)), r3(-0.016 * s1)],
      elL: r3(0.036 * s2 + 0.016 * h(5)),
      elR: r3(-0.036 * s1 + 0.016 * h(6)),
      wristL: [r3(0.080 * s1 + 0.032 * h(7)), r3(0.048 * h(8)), r3(0.085 * s2)],
      wristR: [r3(-0.080 * s2 + 0.032 * h(9)), r3(0.048 * h(10)), r3(-0.085 * s1)],
    },
  });
}
const handTremble = {
  name: "hand_tremble",
  label: "Run tay (lớp cộng)",
  kind: "additive",
  dur: 0.8,
  mask: "arms",
  keys: trembleKeys,
};

// -------------------------------------------------------------------------------------------------------------------
// 7. count_rounds — counting / sorting rounds in cupped left hand or on a table surface in front.
// -------------------------------------------------------------------------------------------------------------------
const COUNT_BASE = UP({
  lowSpineRot: [0.08, 0, 0],
  upChestRot: [0.10, 0, 0],
  headRot: [0.44, 0, 0],
  ...arms([[0.09, 0.02, 0.29], POLE_DESK_L], [[-0.04, 0.06, 0.30], POLE_DESK_R]),
  wristL: [0.85, -0.4, 0.2],
  wristR: [0.30, 0.25, -0.15],
});
const countRounds = {
  name: "count_rounds",
  label: "Đếm / phân loại đạn (lớp thân trên)",
  kind: "cycle",
  dur: 2.2,
  mask: "upper",
  expr: "focused",
  hands: { L: "cup", R: "pinch" },
  base: COUNT_BASE,
  events: [
    { u: 0.18, name: "count_tick" },
    { u: 0.46, name: "count_tick" },
    { u: 0.74, name: "count_tick" },
  ],
  keys: [
    { u: 0, pose: { headRot: [0.44, 0.04, 0], ...armTo("R", [0.02, 0.065, 0.30], POLE_DESK_R), wristR: [0.30, 0.25, -0.15] } },
    { u: 0.18, ease: "inOut", pose: { headRot: [0.47, 0.06, 0], ...armTo("R", [0.075, 0.042, 0.29], POLE_DESK_R), wristR: [0.45, 0.30, -0.2] } },
    { u: 0.32, pose: { headRot: [0.45, 0.02, 0], ...armTo("R", [-0.01, 0.070, 0.30], POLE_DESK_R), wristR: [0.25, 0.20, -0.1] } },
    { u: 0.46, ease: "inOut", pose: { headRot: [0.47, 0.04, 0], ...armTo("R", [0.055, 0.042, 0.295], POLE_DESK_R), wristR: [0.45, 0.30, -0.2] } },
    { u: 0.60, pose: { headRot: [0.44, -0.02, 0], ...armTo("R", [-0.03, 0.072, 0.305], POLE_DESK_R), wristR: [0.25, 0.20, -0.1] } },
    { u: 0.74, ease: "inOut", pose: { headRot: [0.47, -0.04, 0], ...armTo("R", [0.040, 0.042, 0.285], POLE_DESK_R), wristR: [0.45, 0.30, -0.2] } },
  ],
};

export const SURVIVAL_HANDS_CLIPS = [
  typeKeyboard,
  mouseClick,
  scrollPhone,
  radioTalk,
  loadMagazine,
  handTremble,
  countRounds,
];
