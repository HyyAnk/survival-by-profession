// Stance, Carry & Stow/Draw clips for H3 (Phase 3, item_stance_and_carry_design.md):
//   - Shield:  shield_carry_horiz (armL), shield_guard (armL), shield_brace (upper), shield_bash (upper),
//              shield_carry_to_guard (armL), shield_guard_to_carry (armL)
//   - Firearms: pistol_carry_low (armR), pistol_holster (upper), longgun_carry_onehand (armR), longgun_sling_chest (upper)
//   - Melee:   melee_carry_low (armR), melee_carry_shoulder (armR), knife_carry_low (armR), pole_carry_horiz (upper), melee_ready_1h (armR)
//   - Transitions: back_draw / back_stow (armR), belt_draw / belt_stow (armR), belt_draw_l / belt_stow_l (armL)
// All arm positions are solved in chest space (+x left, +y up, +z forward; shoulders ±0.15, 0.22, 0; head 0, 0.5, 0 r=0.215).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { LEG } from "./combat.js";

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

const POLE_L = [0.65, -0.8, -0.35];
const POLE_R = [-0.65, -0.8, -0.35];

// ===================================================================================================================
// 1. Riot Shield (armL layer so walk/idle/right-hand baton/pistol work simultaneously)
// ===================================================================================================================
const SHIELD_CARRY_L = { ...armTo("L", [0.24, -0.24, 0.10], [0.85, -0.45, -0.4]), wristL: [0.05, 0, 0.12] };
const SHIELD_GUARD_L = { ...armTo("L", [0.18, 0.14, 0.28], [0.55, -0.8, -0.35]), wristL: [0.8, 0.6, 0.0] };

const shieldCarryHoriz = {
  name: "shield_carry_horiz", label: "Khiên: kẹp ngang hông (di chuyển bình thường)", kind: "pose", dur: 3.4, mask: "armL",
  hands: { L: "grip" },
  base: { ...STAND, ...SHIELD_CARRY_L },
  keys: [
    { u: 0, pose: { ...SHIELD_CARRY_L } },
    { u: 0.5, pose: { ...armTo("L", [0.245, -0.232, 0.11], [0.85, -0.45, -0.4]), wristL: [0.05, 0, 0.12] } },
  ],
};

const shieldGuard = {
  name: "shield_guard", label: "Khiên: dựng đứng che thân (sẵn sàng)", kind: "pose", dur: 3.2, mask: "armL",
  hands: { L: "grip" },
  base: { ...STAND, ...SHIELD_GUARD_L },
  keys: [
    { u: 0, pose: { ...SHIELD_GUARD_L } },
    { u: 0.5, pose: { ...armTo("L", [0.18, 0.15, 0.285], [0.55, -0.8, -0.35]), wristL: [0.8, 0.6, 0.0] } },
  ],
};

const shieldCarryToGuard = {
  name: "shield_carry_to_guard", label: "Khiên: nâng từ ngang lên thủ", kind: "oneshot", dur: 0.45, mask: "armL",
  then: "shield_guard", hands: { L: "grip" },
  events: [{ u: 0.5, name: "shield_raise" }],
  base: { ...STAND, ...SHIELD_CARRY_L },
  keys: [
    { u: 0, pose: { ...SHIELD_CARRY_L } },
    { u: 0.45, ease: "inOut", pose: { ...armTo("L", [0.22, -0.02, 0.24], [0.7, -0.6, -0.35]), wristL: [0.42, 0.3, 0.06] } },
    { u: 1, ease: "out", pose: { ...SHIELD_GUARD_L } },
  ],
};

const shieldGuardToCarry = {
  name: "shield_guard_to_carry", label: "Khiên: hạ từ thủ xuống kẹp ngang", kind: "oneshot", dur: 0.45, mask: "armL",
  then: "shield_carry_horiz", hands: { L: "grip" },
  events: [{ u: 0.5, name: "shield_lower" }],
  base: { ...STAND, ...SHIELD_GUARD_L },
  keys: [
    { u: 0, pose: { ...SHIELD_GUARD_L } },
    { u: 0.5, ease: "inOut", pose: { ...armTo("L", [0.22, -0.02, 0.24], [0.7, -0.6, -0.35]), wristL: [0.42, 0.3, 0.06] } },
    { u: 1, ease: "out", pose: { ...SHIELD_CARRY_L } },
  ],
};

const SHIELD_BRACE_POSE = {
  ...STAND,
  lowSpineRot: [0.08, -0.14, 0], upChestRot: [0.10, -0.18, 0], headRot: [-0.12, 0.28, 0],
  ...armTo("L", [0.11, 0.16, 0.28], [0.55, -0.8, -0.35]), wristL: [-0.15, 0.35, -0.15],
  ...armTo("R", [-0.04, 0.14, 0.26], POLE_R), wristR: [0, 0, 0],
};

const shieldBrace = {
  name: "shield_brace", label: "Khiên: tì vai chống đẩy", kind: "pose", dur: 3.0, mask: "upper",
  hands: { L: "grip", R: "fist" },
  base: SHIELD_BRACE_POSE,
  keys: [
    { u: 0, pose: { upChestRot: [0.10, -0.18, 0], ...armTo("L", [0.11, 0.16, 0.28], [0.55, -0.8, -0.35]) } },
    { u: 0.45, pose: { upChestRot: [0.12, -0.19, 0], ...armTo("L", [0.11, 0.165, 0.29], [0.55, -0.8, -0.35]) } },
  ],
};

const shieldBash = {
  name: "shield_bash", label: "Khiên: húc đẩy tới trước", kind: "oneshot", dur: 0.68,
  base: { ...STAND, ...SHIELD_BRACE_POSE }, previewFrom: "shield_brace",
  root: [{ u: 0.08, z: 0 }, { u: 0.44, z: 0.24, ease: "inOut" }, { u: 1, z: 0.24 }],
  contacts: { L: [[0, 0.1], [0.42, 1]], R: [[0, 0.56], [0.84, 1]] },
  strike: { u: 0.44, limb: "handL", offset: [0, 0, 0.08], surface: 0.12, keepHand: true },
  range: 0.85, level: "mid", family: "shield", blow: "push", push: true, knockBack: 2.8,
  events: [{ u: 0.16, name: "windup" }, { u: 0.44, name: "strike" }, { u: 0.72, name: "recover" }],
  expr: [[0, "grim"], [0.24, "shout"], [0.76, "grim"]], hands: { L: "grip", R: "fist" },
  keys: [
    { u: 0, pose: { ...SHIELD_BRACE_POSE } },
    { u: 0.2, ease: "out", pose: { pelvisPos: [0, 0.84, -0.02], lowSpineRot: [0.04, -0.22, 0], upChestRot: [0.05, -0.26, 0], ...armTo("L", [0.14, 0.16, 0.20], [0.55, -0.8, -0.35]), ...LEG.swing } },
    { u: 0.44, ease: "in", pose: { pelvisPos: [0, 0.81, 0.06], pelvisRot: [0.06, -0.08, 0], lowSpineRot: [0.12, -0.06, 0], upChestRot: [0.14, -0.06, 0], headRot: [-0.16, 0.12, 0], ...armTo("L", [0.08, 0.18, 0.46], [0.55, -0.8, -0.35]), ...armTo("R", [-0.06, 0.15, 0.36], POLE_R), ...LEG.lunge } },
    { u: 0.62, pose: { pelvisPos: [0, 0.82, 0.05], lowSpineRot: [0.10, -0.10, 0], upChestRot: [0.12, -0.10, 0], ...armTo("L", [0.09, 0.17, 0.42], [0.55, -0.8, -0.35]), ...LEG.lunge } },
    { u: 1, ease: "inOut", pose: { ...SHIELD_BRACE_POSE, ...LEG.stand } },
  ],
};

// ===================================================================================================================
// 2. Firearms Carry & Holster
// ===================================================================================================================
const PISTOL_CARRY_R = { ...armTo("R", [-0.21, -0.22, 0.10], POLE_R), wristR: [0.25, 0, 0], wpnK: 0, suppK: 0 };

const pistolCarryLow = {
  name: "pistol_carry_low", label: "Súng ngắn: cầm xuôi bên hông (tuần tra)", kind: "pose", dur: 3.4, mask: "armR",
  hands: { R: "trigger" },
  base: { ...STAND, ...PISTOL_CARRY_R },
  keys: [
    { u: 0, pose: { ...PISTOL_CARRY_R } },
    { u: 0.5, pose: { ...armTo("R", [-0.215, -0.214, 0.11], POLE_R), wristR: [0.25, 0, 0] } },
  ],
};

const P_AIM_POSE = {
  lowSpineRot: [0.05, 0, 0], upChestRot: [0.07, 0, 0], headRot: [-0.03, 0, 0],
  shR: [-1.5, 0.5, 0.12], elR: -0.5, shL: [-1.5, -0.5, -0.12], elL: -0.62,
  wpnPos: [-0.02, 0.47, 0.44], wpnRot: [0, 0, 0], wpnK: 1, suppK: 1,
};
const P_REST_POSE = { shR: [0.05, 0, -0.12], elR: -0.35, shL: [0.05, 0, 0.12], elL: -0.35, wpnK: 0, suppK: 0, wpnPos: [-0.2, -0.22, 0.0], wpnRot: [1.45, 0, 0] };

const pistolHolster = {
  name: "pistol_holster", label: "Cất súng ngắn vào bao hông", kind: "oneshot", dur: 0.72, mask: "upper",
  events: [{ u: 0.65, name: "holster" }],
  expr: [[0, "calm"]], hands: [[0, { L: "cup", R: "trigger" }], [0.35, { L: "open", R: "trigger" }], [0.75, { L: "open", R: "open" }]],
  base: { ...STAND, ...P_AIM_POSE },
  keys: [
    { u: 0, pose: { ...P_AIM_POSE } },
    { u: 0.35, ease: "inOut", pose: { shR: [-0.4, 0.4, -0.1], elR: -1.7, wpnPos: [-0.06, 0.12, 0.2], wpnRot: [0.3, 0, 0], upChestRot: [0.06, -0.04, 0], shL: [-0.6, -0.5, 0.08], elL: -1.6, suppK: 0 } },
    { u: 0.68, ease: "inOut", pose: { shR: [0.5, 0, -0.25], elR: -1.25, wpnPos: [-0.2, -0.22, 0.0], wpnRot: [1.45, 0, 0], upChestRot: [0.05, -0.1, 0.03], headRot: [0.02, -0.12, 0], shL: [-0.1, -0.2, 0.1], elL: -0.6, wpnK: 1 } },
    { u: 0.78, pose: { wpnK: 0 } },
    { u: 1, ease: "out", pose: { ...P_REST_POSE, lowSpineRot: [0.04, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.05, 0, 0] } },
  ],
};

const LONGGUN_ONEHAND_R = { ...armTo("R", [-0.23, -0.22, 0.08], POLE_R), wristR: [0.85, 0, 0], wpnK: 0, suppK: 0 };
const longgunCarryOnehand = {
  name: "longgun_carry_onehand", label: "Súng dài: xách một tay xuôi bên hông", kind: "pose", dur: 3.4, mask: "armR",
  hands: { R: "grip" },
  base: { ...STAND, ...LONGGUN_ONEHAND_R },
  keys: [
    { u: 0, pose: { ...LONGGUN_ONEHAND_R } },
    { u: 0.5, pose: { ...armTo("R", [-0.235, -0.214, 0.09], POLE_R), wristR: [0.85, 0, 0] } },
  ],
};

const longgunSlingChest = {
  name: "longgun_sling_chest", label: "Súng dài: treo dây trước ngực (rảnh hai tay)", kind: "pose", dur: 3.6, mask: "upper",
  hands: { L: "open", R: "open" },
  base: { ...STAND, shL: [0.05, 0, 0.14], elL: -0.32, shR: [0.05, 0, -0.14], elR: -0.32, wpnK: 0, suppK: 0 },
  keys: [
    { u: 0, pose: { shL: [0.05, 0, 0.14], shR: [0.05, 0, -0.14] } },
    { u: 0.5, pose: { shL: [0.07, 0, 0.14], shR: [0.03, 0, -0.14] } },
  ],
};

// ===================================================================================================================
// 3. Melee & Tool Carry Stances
// ===================================================================================================================
const MELEE_LOW_R = { ...armTo("R", [-0.22, -0.22, 0.06], POLE_R), wristR: [0.45, 0, 0] };
const meleeCarryLow = {
  name: "melee_carry_low", label: "Cận chiến: xách xuôi bên đùi (di chuyển)", kind: "pose", dur: 3.4, mask: "armR",
  hands: { R: "grip" },
  base: { ...STAND, ...MELEE_LOW_R },
  keys: [
    { u: 0, pose: { ...MELEE_LOW_R } },
    { u: 0.5, pose: { ...armTo("R", [-0.225, -0.212, 0.07], POLE_R), wristR: [0.45, 0, 0] } },
  ],
};

const MELEE_SHOULDER_R = { ...armTo("R", [-0.26, 0.21, 0.12], [-0.75, -0.65, -0.25]), wristR: [-1.0, -0.8, 1.2] };
const meleeCarryShoulder = {
  name: "melee_carry_shoulder", label: "Rìu / gậy: vác trên vai phải", kind: "pose", dur: 3.5, mask: "armR",
  hands: { R: "grip" },
  base: { ...STAND, ...MELEE_SHOULDER_R },
  keys: [
    { u: 0, pose: { ...MELEE_SHOULDER_R } },
    { u: 0.5, pose: { ...armTo("R", [-0.26, 0.22, 0.12], [-0.75, -0.65, -0.25]), wristR: [-1.0, -0.8, 1.2] } },
  ],
};

const KNIFE_LOW_R = { ...armTo("R", [-0.21, -0.22, 0.05], POLE_R), wristR: [-0.35, 0, 0] };
const knifeCarryLow = {
  name: "knife_carry_low", label: "Dao / rựa: cầm xuôi bên hông (mũi chếch sau)", kind: "pose", dur: 3.4, mask: "armR",
  hands: { R: "grip" },
  base: { ...STAND, ...KNIFE_LOW_R },
  keys: [
    { u: 0, pose: { ...KNIFE_LOW_R } },
    { u: 0.5, pose: { ...armTo("R", [-0.215, -0.212, 0.06], POLE_R), wristR: [-0.35, 0, 0] } },
  ],
};

const POLE_HORIZ_ARMS = {
  ...arms([[-0.18, -0.10, 0.25], POLE_L], [[-0.22, -0.14, -0.02], POLE_R]),
  wristL: [0, 0, 0], wristR: [0.35, 0.55, 0],
};
const poleCarryHoriz = {
  name: "pole_carry_horiz", label: "Cán dài: kẹp ngang hông hai tay", kind: "pose", dur: 3.6, mask: "upper",
  hands: { L: "grip", R: "grip" },
  base: { ...STAND, ...POLE_HORIZ_ARMS },
  keys: [
    { u: 0, pose: { ...POLE_HORIZ_ARMS } },
    { u: 0.5, pose: { ...arms([[-0.18, -0.09, 0.26], POLE_L], [[-0.22, -0.13, -0.01], POLE_R]), wristR: [0.35, 0.55, 0] } },
  ],
};

const MELEE_1H_R = { ...armTo("R", [-0.20, 0.06, 0.26], POLE_R), wristR: [0.3, 0, 0] };
const meleeReady1h = {
  name: "melee_ready_1h", label: "Cận chiến một tay (sẵn sàng, tay trái rảnh)", kind: "pose", dur: 3.2, mask: "armR",
  hands: { R: "grip" },
  base: { ...STAND, ...MELEE_1H_R },
  keys: [
    { u: 0, pose: { ...MELEE_1H_R } },
    { u: 0.5, pose: { ...armTo("R", [-0.20, 0.075, 0.265], POLE_R), wristR: [0.3, 0, 0] } },
  ],
};

// ===================================================================================================================
// 4. Body-Mount Draw & Stow Transitions (Back & Belt)
// ===================================================================================================================
const BACK_REACH_R = { ...armTo("R", [-0.19, 0.36, -0.16], [-0.55, 0.7, -0.6], [-2.2, -0.2, -0.35]), wristR: [0.2, 0, 0] };
const HANG_R = { shR: [0.05, 0, -0.12], elR: -0.35, wristR: [0, 0, 0] };
const HANG_L = { shL: [0.05, 0, 0.12], elL: -0.35, wristL: [0, 0, 0] };

const backDraw = {
  name: "back_draw", label: "Rút vũ khí đeo sau lưng", kind: "oneshot", dur: 0.72, mask: "armR",
  events: [{ u: 0.42, name: "equip" }],
  hands: [[0, { R: "open" }], [0.42, { R: "grip" }]],
  base: { ...STAND, ...HANG_R },
  keys: [
    { u: 0, pose: { ...HANG_R } },
    { u: 0.20, ease: "inOut", pose: { ...armTo("R", [-0.26, 0.10, -0.04], POLE_R), wristR: [0.1, 0, 0] } },
    { u: 0.42, ease: "inOut", pose: { ...BACK_REACH_R } },
    { u: 0.74, ease: "out", pose: { ...armTo("R", [-0.26, 0.16, 0.16], POLE_R), wristR: [0.2, 0, 0] } },
    { u: 1, ease: "inOut", pose: { ...MELEE_1H_R } },
  ],
};

const backStow = {
  name: "back_stow", label: "Đeo vũ khí ra sau lưng", kind: "oneshot", dur: 0.72, mask: "armR",
  events: [{ u: 0.58, name: "stow" }],
  hands: [[0, { R: "grip" }], [0.62, { R: "open" }]],
  base: { ...STAND, ...MELEE_1H_R },
  keys: [
    { u: 0, pose: { ...MELEE_1H_R } },
    { u: 0.28, ease: "inOut", pose: { ...armTo("R", [-0.26, 0.16, 0.16], POLE_R), wristR: [0.2, 0, 0] } },
    { u: 0.58, ease: "inOut", pose: { ...BACK_REACH_R } },
    { u: 0.80, ease: "inOut", pose: { ...armTo("R", [-0.26, 0.10, -0.04], POLE_R), wristR: [0.1, 0, 0] } },
    { u: 1, ease: "out", pose: { ...HANG_R } },
  ],
};

const BELT_REACH_R = { ...armTo("R", [-0.22, -0.20, 0.04], [-0.7, -0.4, -0.5]), wristR: [0, 0, 0] };
const beltDraw = {
  name: "belt_draw", label: "Rút đồ đeo thắt lưng (tay phải)", kind: "oneshot", dur: 0.55, mask: "armR",
  events: [{ u: 0.38, name: "equip" }],
  hands: [[0, { R: "open" }], [0.38, { R: "grip" }]],
  base: { ...STAND, ...HANG_R },
  keys: [
    { u: 0, pose: { ...HANG_R } },
    { u: 0.38, ease: "inOut", pose: { ...BELT_REACH_R } },
    { u: 1, ease: "out", pose: { ...MELEE_1H_R } },
  ],
};

const beltStow = {
  name: "belt_stow", label: "Cất đồ vào thắt lưng (tay phải)", kind: "oneshot", dur: 0.55, mask: "armR",
  events: [{ u: 0.55, name: "stow" }],
  hands: [[0, { R: "grip" }], [0.60, { R: "open" }]],
  base: { ...STAND, ...MELEE_1H_R },
  keys: [
    { u: 0, pose: { ...MELEE_1H_R } },
    { u: 0.55, ease: "inOut", pose: { ...BELT_REACH_R } },
    { u: 1, ease: "out", pose: { ...HANG_R } },
  ],
};

const BELT_REACH_L = { ...armTo("L", [0.22, -0.20, 0.04], [0.7, -0.4, -0.5]), wristL: [0, 0, 0] };
const READY_1H_L = { ...armTo("L", [0.20, 0.06, 0.26], POLE_L), wristL: [0.3, 0, 0] };
const beltDrawL = {
  name: "belt_draw_l", label: "Rút đồ đeo thắt lưng (tay trái)", kind: "oneshot", dur: 0.55, mask: "armL",
  events: [{ u: 0.38, name: "equip" }],
  hands: [[0, { L: "open" }], [0.38, { L: "grip" }]],
  base: { ...STAND, ...HANG_L },
  keys: [
    { u: 0, pose: { ...HANG_L } },
    { u: 0.38, ease: "inOut", pose: { ...BELT_REACH_L } },
    { u: 1, ease: "out", pose: { ...READY_1H_L } },
  ],
};

const beltStowL = {
  name: "belt_stow_l", label: "Cất đồ vào thắt lưng (tay trái)", kind: "oneshot", dur: 0.55, mask: "armL",
  events: [{ u: 0.55, name: "stow" }],
  hands: [[0, { L: "grip" }], [0.60, { L: "open" }]],
  base: { ...STAND, ...READY_1H_L },
  keys: [
    { u: 0, pose: { ...READY_1H_L } },
    { u: 0.55, ease: "inOut", pose: { ...BELT_REACH_L } },
    { u: 1, ease: "out", pose: { ...HANG_L } },
  ],
};

export const CARRY_CLIPS = [
  shieldCarryHoriz, shieldGuard, shieldCarryToGuard, shieldGuardToCarry, shieldBrace, shieldBash,
  pistolCarryLow, pistolHolster, longgunCarryOnehand, longgunSlingChest,
  meleeCarryLow, meleeCarryShoulder, knifeCarryLow, poleCarryHoriz, meleeReady1h,
  backDraw, backStow, beltDraw, beltStow, beltDrawL, beltStowL,
];
