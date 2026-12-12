// Wave 7 survival life kit — camp-life clips (roadmap rows 54–56, 2026-12-11).
// Hand-keyed for Rig D (head 45 cm across on a short body: headR = 0.215, handR = 0.050, mouth at [0, 0.399, 0.190] in
// chest space). Every face/mouth clip keeps wrist and fist centres outside the head sphere (dist >= headR + handR = 0.265).
//
// Authoring helpers match acting.js / acting2.js:
//   armTo(side, wrist, pole)           wrist in chest space (+x left, +y up, +z forward)
//   armAt(pose, side, p, pole, root)   wrist in actor frame (rig-D floor-relative units)
//   fkD(pose)                          FK on rig D
//
// Exports:
//   SURVIVAL_CAMP_CLIPS   24 clips for rows 54 (food & fire), 55 (rest & watch), 56 (care & tools)
//   CAMP_FX_CONVENTIONS   metadata for `flame` fx (light_match, light_lighter, light_lantern) & `tally_wall` decal
//   paintTallyMarks()     deterministic chalk tally painter (grouped in 5s, no text/numbers, supports day reveal)
import * as THREE from "../../vendor/three.module.js";
import { solveArm, solveLeg, ankleForPitch, dimsForRig, fkPose } from "../motion-ik.js";
import { qposeFromPose } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";

const DV = dimsForRig(null); // authoring skeleton (arms, legs)
const DD = dimsForRig("d");  // Rig D (where chest/head sit over the floor)
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const X_AXIS = new THREE.Vector3(1, 0, 0);
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (s) => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));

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
const arms = (L, R) => ({ ...(L ? armTo("L", ...L) : {}), ...(R ? armTo("R", ...R) : {}) });

function toChest(pose, p, root = [0, 0]) {
  const F = fkPose(qposeFromPose(pose), DD);
  const v = V([p[0] - root[0], p[1], p[2] - root[1]]).sub(F.chestP).applyQuaternion(F.chestQ.clone().invert());
  return [v.x, v.y, v.z];
}
const armAt = (pose, side, p, pole, root) => armTo(side, toChest(pose, p, root), pole);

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
const FL = [0.155, AH, -0.013], FR = [-0.156, AH, -0.178];
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const NONE = { L: [], R: [] };
const HANG = { shL: [0.04, 0, 0.1], elL: -0.18, shR: [0.04, 0, -0.1], elR: -0.18, wristL: [0, 0, 0], wristR: [0, 0, 0] };

const body = (pelvisPos, pelvisRot, spine, chest, head, feet = { L: FL, R: FR }, toeOut) => ({
  pelvisPos, pelvisRot, lowSpineRot: spine, upChestRot: chest, headRot: head, ...legsTo(pelvisPos, pelvisRot, feet, toeOut),
});

// Seated chair/crate base (matches acting.js CHAIR, thighs horizontal to form a flat lap)
const CHAIR_BODY = {
  pelvisPos: [0, 0.575, -0.39], pelvisRot: [-0.06, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.04, 0, 0],
  hipL: [-1.38, -0.06, 0.12], kneeL: 1.38, ankleL: 0.0, hipR: [-1.38, 0.06, -0.12], kneeR: 1.38, ankleR: 0.0,
};
// Seated on floor base (matches acting.js FLOOR)
const FLOOR_SEAT = {
  pelvisPos: [0, 0.19, 0], pelvisRot: [-0.22, 0, 0], lowSpineRot: [0.24, 0, 0], upChestRot: [0.18, 0, 0], headRot: [0.12, 0, 0],
  hipL: [-2.14, -0.14, 0.2], kneeL: 1.85, ankleL: 0.5, hipR: [-2.14, 0.14, -0.2], kneeR: 1.85, ankleR: 0.5,
  groundK: 1, shadowScale: 1.3,
};
// Lying on back / side bases (matches acting.js LIE_B / LIE_S)
const LIE_BACK = {
  pelvisPos: [0, 0.1, 0], pelvisRot: [-1.57, 0, 0], lowSpineRot: [0.02, 0, 0], upChestRot: [0.02, 0, 0], headRot: [0.1, 0.25, 0],
  hipL: [-0.02, 0, 0.08], kneeL: 0.08, ankleL: 0.5, hipR: [-0.7, 0.08, -0.1], kneeR: 1.25, ankleR: -0.1,
  shL: [0.0, 0, 0.3], elL: -0.2, shR: [0.0, 0, -0.38], elR: -0.5, groundK: 1, shadowScale: 1.7,
};
const LIE_SIDE = {
  pelvisPos: [0, 0.14, 0], pelvisRot: [0, 0, -1.5], lowSpineRot: [0.12, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.18, 0, 0.12],
  hipL: [-0.95, 0, 0.0], kneeL: 1.35, ankleL: 0.35, hipR: [-1.1, 0, 0.0], kneeR: 1.45, ankleR: 0.35,
  shL: [-1.4, 0, 0.1], elL: -1.9, shR: [-0.5, 0, -0.05], elR: -0.9, groundK: 1, shadowScale: 1.7,
};

const POLE_L = [0.6, -0.95, -0.1];
const POLE_R = [-0.6, -0.95, -0.1];
const UP = (o) => ({ ...STAND, ...o });

// ===================================================================================================================
// Row 54 — food & fire (8 clips)
// ===================================================================================================================

// 1. eat_can: spoon from can (left hand) to front of mouth (right hand), loop; mask "upper" works sitting or standing
const EAT_CAN_L = { ...armTo("L", [0.11, -0.02, 0.27], [0.65, -0.9, -0.1]), wristL: [0.1, 0, -0.15] };
const eatCan = {
  name: "eat_can", label: "Ăn đồ hộp bằng thìa (lớp thân trên)", kind: "cycle", stand: true, dur: 2.2, mask: "upper",
  contacts: BOTH, expr: "focused", prop: "can:L", hands: { L: "grip", R: "grip" },
  events: [{ u: 0.1, name: "scoop" }, { u: 0.5, name: "eat_bite" }],
  base: UP({ lowSpineRot: [0.04, 0, 0], upChestRot: [0.04, 0, 0], headRot: [0.14, 0.04, 0], ...EAT_CAN_L, ...armTo("R", [0.05, 0.05, 0.27], POLE_R), wristR: [0.3, 0, 0.2] }),
  keys: [
    // spoon inside can
    { u: 0, pose: { upChestRot: [0.04, 0, 0], headRot: [0.14, 0.04, 0], ...EAT_CAN_L, ...armTo("R", [0.05, 0.05, 0.27], POLE_R), wristR: [0.3, 0, 0.2] } },
    // scoop swirl
    { u: 0.14, ease: "inOut", pose: { ...armTo("R", [0.06, 0.04, 0.29], POLE_R), wristR: [0.22, 0.1, 0.15] } },
    // lift spoon up toward mouth
    { u: 0.3, ease: "inOut", pose: { upChestRot: [0.05, 0, 0], headRot: [0.08, 0.02, 0], ...armTo("R", [0.01, 0.2, 0.31], [-0.55, -0.95, 0.0]), wristR: [0.05, 0.25, 0.2] } },
    // at mouth: wrist at [-0.03, 0.34, 0.29] -> dist to head centre (0,0.5,0) = 0.332 m > 0.265 m
    { u: 0.48, ease: "inOut", pose: { upChestRot: [0.06, 0, 0], headRot: [0.1, 0, 0], ...armTo("R", [-0.03, 0.34, 0.29], [-0.55, -0.95, 0.05]), wristR: [-0.1, 0.25, 0.2] } },
    { u: 0.58, pose: { upChestRot: [0.06, 0, 0], headRot: [0.12, 0, 0], ...armTo("R", [-0.03, 0.335, 0.295], [-0.55, -0.95, 0.05]), wristR: [-0.08, 0.22, 0.18] } },
    // lower back down to can
    { u: 0.8, ease: "inOut", pose: { upChestRot: [0.04, 0, 0], headRot: [0.16, 0.04, 0], ...armTo("R", [0.04, 0.12, 0.28], POLE_R), wristR: [0.2, 0.05, 0.2] } },
  ],
};

// 2. eat_hands: bread / ration bar brought to mouth by hand, loop; mask "upper" works sitting or standing
const eatHands = {
  name: "eat_hands", label: "Ăn lương khô / bánh bằng tay (lớp thân trên)", kind: "cycle", stand: true, dur: 2.4, mask: "upper",
  contacts: BOTH, expr: "focused", hands: { L: "open", R: "pinch" },
  events: [{ u: 0.38, name: "eat_bite" }],
  base: UP({ lowSpineRot: [0.03, 0, 0], upChestRot: [0.03, 0, 0], headRot: [0.06, 0, 0], shL: [0.06, 0, 0.12], elL: -0.32, ...armTo("R", [-0.08, 0.02, 0.26], POLE_R), wristR: [0.15, 0, 0.1] }),
  keys: [
    { u: 0, pose: { headRot: [0.06, 0, 0], ...armTo("R", [-0.08, 0.02, 0.26], POLE_R), wristR: [0.15, 0, 0.1] } },
    // bring bread/bar to front of mouth: wrist [-0.03, 0.34, 0.28] -> dist to headP = 0.324 m > 0.265 m
    { u: 0.32, ease: "inOut", pose: { upChestRot: [0.05, 0, 0], headRot: [0.1, 0, 0], ...armTo("R", [-0.03, 0.34, 0.28], [-0.55, -0.95, 0.05]), wristR: [-0.1, 0.2, 0.2] } },
    { u: 0.46, pose: { upChestRot: [0.05, 0, 0], headRot: [0.14, 0, 0], ...armTo("R", [-0.03, 0.335, 0.285], [-0.55, -0.95, 0.05]), wristR: [-0.12, 0.2, 0.2] } },
    // lower slightly while chewing
    { u: 0.68, ease: "inOut", pose: { upChestRot: [0.03, 0, 0], headRot: [0.08, 0, 0], ...armTo("R", [-0.07, 0.08, 0.27], POLE_R), wristR: [0.1, 0.05, 0.1] } },
    { u: 0.82, pose: { headRot: [0.12, 0, 0] } },
  ],
};

// 3. drink_bottle: unscrew cap, raise bottle to mouth & tip back, cap back on
const BOTTLE_HOLD_R = { ...armTo("R", [-0.06, 0.03, 0.27], POLE_R), wristR: [0.05, 0, 0] };
const BOTTLE_AT_MOUTH = { ...armTo("R", [-0.02, 0.33, 0.3], [-0.55, -0.95, 0.05]), wristR: [-0.08, 0.15, 0.1] };
const drinkBottle = {
  name: "drink_bottle", label: "Mở nắp, uống nước từ chai, đậy nắp", kind: "oneshot", stand: true, dur: 3.4, mask: "upper",
  contacts: BOTH, expr: "focused", prop: "bottle:R",
  hands: [[0, { L: "open", R: "grip" }], [0.12, { L: "pinch", R: "grip" }], [0.32, { L: "open", R: "grip" }], [0.72, { L: "pinch", R: "grip" }], [0.92, { L: "open", R: "grip" }]],
  events: [{ u: 0.22, name: "cap_off" }, { u: 0.48, name: "drink" }, { u: 0.8, name: "cap_on" }],
  base: UP({ lowSpineRot: [0.03, 0, 0], upChestRot: [0.03, 0, 0], headRot: [0.04, 0, 0], shL: [0.06, 0, 0.12], elL: -0.32, wristL: [0, 0, 0], ...BOTTLE_HOLD_R }),
  keys: [
    { u: 0, pose: { headRot: [0.04, 0, 0], shL: [0.06, 0, 0.12], elL: -0.32, ...BOTTLE_HOLD_R } },
    // left hand grabs & twists cap off
    { u: 0.14, ease: "inOut", pose: { headRot: [0.18, 0, 0], ...armTo("L", [-0.01, 0.14, 0.27], POLE_L), wristL: [0.1, -0.2, 0.2], ...BOTTLE_HOLD_R } },
    { u: 0.26, ease: "out", pose: { headRot: [0.14, 0, 0], ...armTo("L", [0.06, 0.18, 0.27], POLE_L), wristL: [0.1, 0.4, 0.2], ...BOTTLE_HOLD_R } },
    // raise bottle to mouth (L hand lowers holding cap)
    { u: 0.42, ease: "inOut", pose: { upChestRot: [-0.04, 0, 0], headRot: [-0.22, 0, 0], ...armTo("L", [0.14, -0.1, 0.22], POLE_L), wristL: [0, 0, 0], ...BOTTLE_AT_MOUTH } },
    // drink tilt
    { u: 0.56, ease: "inOut", pose: { upChestRot: [-0.06, 0, 0], headRot: [-0.26, 0, 0], ...armTo("R", [-0.02, 0.34, 0.3], [-0.55, -0.95, 0.05]), wristR: [-0.14, 0.15, 0.1] } },
    // lower bottle back to chest
    { u: 0.72, ease: "inOut", pose: { upChestRot: [0.03, 0, 0], headRot: [0.16, 0, 0], ...armTo("L", [-0.01, 0.14, 0.27], POLE_L), wristL: [0.1, 0.3, 0.2], ...BOTTLE_HOLD_R } },
    // cap back on
    { u: 0.84, ease: "inOut", pose: { headRot: [0.14, 0, 0], ...armTo("L", [-0.01, 0.14, 0.27], POLE_L), wristL: [0.1, -0.2, 0.2], ...BOTTLE_HOLD_R } },
    { u: 1, ease: "inOut", pose: { upChestRot: [0.03, 0, 0], headRot: [0.04, 0, 0], shL: [0.06, 0, 0.12], elL: -0.32, wristL: [0, 0, 0], ...BOTTLE_HOLD_R } },
  ],
};

// 4. drink_share: quick sip then pass bottle forward (`release` tag + `handover` metadata for pair hand-off)
const drinkShare = {
  name: "drink_share", label: "Uống xong đưa chai cho người khác", kind: "oneshot", stand: true, dur: 2.6, mask: "upper",
  contacts: BOTH, expr: "calm", prop: [[0, "bottle:R"], [0.68, null]],
  release: { u: 0.68, hand: "R" },
  handover: { gap: 0.9, at: 0.68 },
  hands: [[0, { L: "open", R: "grip" }], [0.7, { L: "open", R: "open" }]],
  events: [{ u: 0.24, name: "drink" }, { u: 0.68, name: "release" }, { u: 0.68, name: "give" }],
  base: UP({ lowSpineRot: [0.03, 0, 0], upChestRot: [0.03, 0, 0], headRot: [0.02, 0, 0], shL: [0.06, 0, 0.12], elL: -0.32, ...BOTTLE_HOLD_R }),
  keys: [
    { u: 0, pose: { upChestRot: [0.03, 0, 0], headRot: [0.02, 0, 0], ...BOTTLE_HOLD_R } },
    // sip at mouth
    { u: 0.22, ease: "inOut", pose: { upChestRot: [-0.04, 0, 0], headRot: [-0.2, 0, 0], ...BOTTLE_AT_MOUTH } },
    { u: 0.34, pose: { upChestRot: [-0.04, 0, 0], headRot: [-0.22, 0, 0], ...armTo("R", [-0.02, 0.34, 0.3], [-0.55, -0.95, 0.05]), wristR: [-0.12, 0.15, 0.1] } },
    // lower & look to partner
    { u: 0.48, ease: "inOut", pose: { upChestRot: [0.04, 0.04, 0], headRot: [0.0, 0, 0], ...armTo("R", [-0.05, 0.06, 0.31], POLE_R), wristR: [0.05, 0, 0] } },
    // extend out to hand over (release at u = 0.68)
    { u: 0.64, ease: "inOut", pose: { lowSpineRot: [0.06, 0, 0], upChestRot: [0.06, 0.06, 0], headRot: [-0.02, -0.04, 0], ...armTo("R", [-0.04, 0.06, 0.44], [-0.65, -0.9, -0.15]), wristR: [0.0, 0, 0.2] } },
    { u: 0.72, pose: { lowSpineRot: [0.06, 0, 0], upChestRot: [0.06, 0.06, 0], ...armTo("R", [-0.04, 0.06, 0.43], [-0.65, -0.9, -0.15]), wristR: [0.0, 0, 0.15] } },
    // retract to standing rest
    { u: 1, ease: "inOut", pose: { lowSpineRot: [0.04, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.05, 0, 0], shR: STAND.shR, elR: STAND.elR, wristR: [0, 0, 0] } },
  ],
};

// 5. cook_stir: crouch at a camp stove, left hand steadies near stove/knee, right hand stirs in a smooth circle
const COOK_FEET = { L: [0.16, AH, 0.02], R: [-0.16, AH, -0.02] };
const COOK_BODY = body([0, 0.47, -0.1], [0.42, 0, 0], [0.22, 0, 0], [0.12, 0, 0], [-0.46, 0, 0], COOK_FEET, 0.3);
const cookKey = (ang) => {
  // stove/pot in actor frame: ~0.42 m ahead of root, rim height ~0.34 m above floor
  const px = -0.04 + Math.cos(ang) * 0.045;
  const pz = 0.43 + Math.sin(ang) * 0.045;
  return {
    ...COOK_BODY,
    upChestRot: [0.12 + Math.sin(ang) * 0.02, -0.04 * Math.cos(ang), 0],
    headRot: [-0.46 + Math.sin(ang) * 0.02, 0.04 * Math.cos(ang), 0],
    ...armAt(COOK_BODY, "L", [0.16, 0.46, 0.22], [0.8, -0.5, -0.2]),
    ...armAt(COOK_BODY, "R", [px, 0.38, pz], [-0.75, -0.6, -0.2]),
    wristL: [0.1, 0, 0], wristR: [0.35, 0, 0.1],
  };
};
const cookStir = {
  name: "cook_stir", label: "Ngồi xổm khuấy nồi trên bếp dã chiến", kind: "cycle", dur: 1.6, base: cookKey(0),
  contacts: BOTH, expr: "focused", hands: { L: "open", R: "grip" },
  events: [{ u: 0.25, name: "stir" }, { u: 0.75, name: "stir" }],
  keys: [
    { u: 0, pose: cookKey(0) },
    { u: 0.25, pose: cookKey(Math.PI * 0.5) },
    { u: 0.5, pose: cookKey(Math.PI) },
    { u: 0.75, pose: cookKey(Math.PI * 1.5) },
  ],
};

// 6. light_match: strike match on box, lift & shield flame (`flame` fx event at `flame` anchor)
const MATCH_BOX_L = { ...armTo("L", [0.09, -0.02, 0.26], POLE_L), wristL: [0.1, -0.3, 0] };
const lightMatch = {
  name: "light_match", label: "Quẹt diêm, chắn gió giữ lửa", kind: "oneshot", stand: true, dur: 2.2, mask: "upper",
  contacts: BOTH, expr: "focused",
  hands: [[0, { L: "grip", R: "pinch" }], [0.4, { L: "cup", R: "pinch" }]],
  events: [{ u: 0.28, name: "strike_match" }, { u: 0.34, name: "flame", point: "flame", dur: 4.0 }],
  fx: { kind: "flame", point: "flame", hand: "R", atU: 0.34, size: 0.05 },
  base: UP({ lowSpineRot: [0.04, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.22, 0, 0], ...MATCH_BOX_L, ...armTo("R", [0.02, 0.04, 0.25], POLE_R), wristR: [0.1, 0.2, 0] }),
  keys: [
    { u: 0, pose: { headRot: [0.22, 0, 0], ...MATCH_BOX_L, ...armTo("R", [0.02, 0.04, 0.25], POLE_R) } },
    // cock matchstick back
    { u: 0.16, ease: "inOut", pose: { ...armTo("R", [-0.01, 0.04, 0.22], POLE_R), wristR: [0.05, 0.2, -0.1] } },
    // brisk strike across box
    { u: 0.28, ease: "in", pose: { ...armTo("R", [0.07, -0.01, 0.29], POLE_R), wristR: [0.2, 0.1, 0.15] } },
    // lift lit match, left hand cups beside it to shield flame
    { u: 0.45, ease: "out", pose: { headRot: [0.14, 0, 0], ...armTo("L", [0.05, 0.08, 0.31], POLE_L), wristL: [0.2, -0.5, 0.2], ...armTo("R", [-0.04, 0.1, 0.3], POLE_R), wristR: [0.0, 0.2, 0] } },
    { u: 0.72, pose: { headRot: [0.12, 0, 0], ...armTo("L", [0.04, 0.09, 0.31], POLE_L), ...armTo("R", [-0.03, 0.11, 0.31], POLE_R) } },
    { u: 1, pose: { headRot: [0.12, 0, 0], ...armTo("L", [0.04, 0.09, 0.31], POLE_L), ...armTo("R", [-0.03, 0.11, 0.31], POLE_R) } },
  ],
};

// 7. light_lighter: flip lid, flick spark wheel, hold flame (`flame` fx event at `flame` anchor)
const lightLighter = {
  name: "light_lighter", label: "Bật bật lửa (mở nắp, đánh lửa)", kind: "oneshot", stand: true, dur: 1.6, mask: "upper",
  contacts: BOTH, expr: "focused",
  hands: [[0, { L: "open", R: "grip" }], [0.46, { L: "cup", R: "grip" }]],
  events: [{ u: 0.22, name: "lighter_open" }, { u: 0.4, name: "spark" }, { u: 0.46, name: "flame", point: "flame", dur: 4.0 }],
  fx: { kind: "flame", point: "flame", hand: "R", atU: 0.46, size: 0.055 },
  base: UP({ lowSpineRot: [0.04, 0, 0], upChestRot: [0.04, 0, 0], headRot: [0.18, 0, 0], shL: [0.06, 0, 0.12], elL: -0.32, ...armTo("R", [-0.05, 0.05, 0.28], POLE_R), wristR: [0, 0, 0] }),
  keys: [
    { u: 0, pose: { headRot: [0.18, 0, 0], shL: [0.06, 0, 0.12], elL: -0.32, ...armTo("R", [-0.05, 0.05, 0.28], POLE_R), wristR: [0, 0, 0] } },
    // wrist flick flips lid open
    { u: 0.22, ease: "out", pose: { ...armTo("R", [-0.04, 0.08, 0.3], POLE_R), wristR: [-0.35, 0, 0.2] } },
    // spark wheel thumb snap
    { u: 0.4, ease: "inOut", pose: { headRot: [0.14, 0, 0], ...armTo("L", [0.04, 0.07, 0.3], POLE_L), wristL: [0.2, -0.5, 0.2], ...armTo("R", [-0.04, 0.07, 0.3], POLE_R), wristR: [0.08, 0, 0] } },
    // steady flame held forward
    { u: 0.6, ease: "out", pose: { headRot: [0.12, 0, 0], ...armTo("L", [0.04, 0.08, 0.31], POLE_L), ...armTo("R", [-0.03, 0.09, 0.31], POLE_R), wristR: [0.02, 0, 0] } },
    { u: 1, pose: { headRot: [0.12, 0, 0], ...armTo("L", [0.04, 0.08, 0.31], POLE_L), ...armTo("R", [-0.03, 0.09, 0.31], POLE_R), wristR: [0.02, 0, 0] } },
  ],
};

// 8. light_lantern: left hand holds lantern bail, right hand strikes/brings flame into lantern burner (`flame` fx)
const LANTERN_HOLD_L = { ...armTo("L", [0.13, 0.06, 0.3], POLE_L), wristL: [0, 0, 0] };
const lightLantern = {
  name: "light_lantern", label: "Châm đèn bão bằng diêm / bật lửa", kind: "oneshot", stand: true, dur: 2.6, mask: "upper",
  contacts: BOTH, expr: "focused", prop: "lantern:L",
  hands: [[0, { L: "grip", R: "pinch" }], [0.82, { L: "grip", R: "open" }]],
  events: [{ u: 0.2, name: "strike_match" }, { u: 0.32, name: "flame", point: "flame", dur: 2.0 }, { u: 0.58, name: "light_lantern" }, { u: 0.62, name: "flame", point: "light", dur: 12.0 }],
  fx: { kind: "flame", point: "light", hand: "L", atU: 0.62, size: 0.07 },
  base: UP({ lowSpineRot: [0.05, 0, 0], upChestRot: [0.06, 0, 0], headRot: [0.22, 0.08, 0], ...LANTERN_HOLD_L, ...armTo("R", [-0.06, 0.02, 0.26], POLE_R), wristR: [0.1, 0, 0] }),
  keys: [
    { u: 0, pose: { headRot: [0.22, 0.08, 0], ...LANTERN_HOLD_L, ...armTo("R", [-0.06, 0.02, 0.26], POLE_R) } },
    // strike / light source
    { u: 0.24, ease: "inOut", pose: { ...armTo("R", [0.0, 0.0, 0.29], POLE_R), wristR: [0.15, 0.1, 0] } },
    // reach flame into lantern burner (globe sits ~17 cm below bail grip_r at y = 0.06 -> y ≈ -0.11)
    { u: 0.52, ease: "inOut", pose: { upChestRot: [0.08, 0.06, 0], headRot: [0.26, 0.1, 0], ...LANTERN_HOLD_L, ...armTo("R", [0.06, -0.11, 0.32], POLE_R), wristR: [0.05, 0.2, 0.2] } },
    { u: 0.68, pose: { upChestRot: [0.08, 0.06, 0], headRot: [0.26, 0.1, 0], ...LANTERN_HOLD_L, ...armTo("R", [0.06, -0.11, 0.32], POLE_R), wristR: [0.05, 0.2, 0.2] } },
    // pull right hand back, lift lantern slightly to inspect glow
    { u: 0.88, ease: "inOut", pose: { upChestRot: [0.03, 0, 0], headRot: [0.1, 0.1, 0], ...armTo("L", [0.14, 0.1, 0.32], POLE_L), shR: STAND.shR, elR: STAND.elR, wristR: [0, 0, 0] } },
    { u: 1, pose: { upChestRot: [0.03, 0, 0], headRot: [0.1, 0.1, 0], ...armTo("L", [0.14, 0.1, 0.32], POLE_L), shR: STAND.shR, elR: STAND.elR, wristR: [0, 0, 0] } },
  ],
};

// ===================================================================================================================
// Row 55 — rest & watch (9 clips)
// ===================================================================================================================

// 9. bedroll_lay: crouch/kneel, set and unroll sleeping bag along the floor, smooth it flat, stand up
const BED_MID = body([0, 0.72, -0.04], [0.24, 0, 0], [0.14, 0, 0], [0.09, 0, 0], [-0.22, 0, 0], COOK_FEET, 0.2);
const BED_LOW = body([0, 0.48, -0.06], [0.46, 0, 0], [0.26, 0, 0], [0.16, 0, 0], [-0.42, 0, 0], COOK_FEET, 0.28);
const bedrollLay = {
  name: "bedroll_lay", label: "Trải túi ngủ dưới sàn", kind: "oneshot", dur: 2.6, base: STAND, contacts: BOTH, expr: "focused",
  hands: [[0, "grip"], [0.42, "flat"], [0.85, "open"]],
  release: { u: 0.42, hand: "R" },
  events: [{ u: 0.36, name: "unroll" }, { u: 0.68, name: "smooth_bag" }],
  keys: [
    { u: 0, pose: { ...STAND, ...armTo("L", [0.14, -0.06, 0.24], POLE_L), ...armTo("R", [-0.14, -0.06, 0.24], POLE_R) } },
    { u: 0.13, ease: "inOut", pose: { ...BED_MID, ...armAt(BED_MID, "L", [0.14, 0.56, 0.28], POLE_L), ...armAt(BED_MID, "R", [-0.14, 0.56, 0.28], POLE_R) } },
    // crouch with bag near floor
    { u: 0.26, ease: "inOut", pose: { ...BED_LOW, ...armAt(BED_LOW, "L", [0.14, 0.16, 0.34], [0.7, -0.5, -0.2]), ...armAt(BED_LOW, "R", [-0.14, 0.16, 0.34], [-0.7, -0.5, -0.2]) } },
    // push/unroll forward along floor
    { u: 0.46, ease: "out", pose: { ...BED_LOW, pelvisPos: [0, 0.47, -0.04], ...armAt(BED_LOW, "L", [0.18, 0.12, 0.56], [0.7, -0.4, -0.2]), ...armAt(BED_LOW, "R", [-0.18, 0.12, 0.56], [-0.7, -0.4, -0.2]) } },
    // smooth fabric out to sides
    { u: 0.66, ease: "inOut", pose: { ...BED_LOW, ...armAt(BED_LOW, "L", [0.26, 0.12, 0.46], [0.8, -0.4, -0.2]), ...armAt(BED_LOW, "R", [-0.26, 0.12, 0.46], [-0.8, -0.4, -0.2]) } },
    { u: 0.83, ease: "inOut", pose: { ...BED_MID, ...HANG } },
    // rise back to standing
    { u: 1, ease: "inOut", pose: { ...STAND, ...HANG } },
  ],
};

// 10. sleep_side: full-body lying on side with deep sleeping breath + small shifts (loop)
const sleepSide = {
  name: "sleep_side", label: "Ngủ nằm nghiêng (thở đều, khẽ cựa)", kind: "pose", dur: 7.2, base: LIE_SIDE,
  contacts: NONE, expr: "dead_closed", hands: "open",
  keys: [
    { u: 0, pose: { upChestRot: [0.12, 0, 0], lowSpineRot: [0.12, 0, 0], headRot: [0.18, 0, 0.12], kneeL: 1.35, shR: [-0.5, 0, -0.05] } },
    { u: 0.22, ease: "inOut", pose: { upChestRot: [0.07, 0, 0], lowSpineRot: [0.1, 0, 0], headRot: [0.17, 0.02, 0.12] } },
    { u: 0.46, ease: "inOut", pose: { upChestRot: [0.13, 0, 0], lowSpineRot: [0.12, 0, 0], kneeL: 1.42, shR: [-0.55, 0, -0.08] } },
    { u: 0.68, ease: "inOut", pose: { upChestRot: [0.08, 0.03, 0], headRot: [0.2, -0.04, 0.14], kneeL: 1.4 } },
    { u: 0.85, ease: "inOut", pose: { upChestRot: [0.12, 0, 0], headRot: [0.18, 0, 0.12], kneeL: 1.35, shR: [-0.5, 0, -0.05] } },
  ],
};

// 11. sleep_back: full-body lying on back with deep sleeping breath + small head/arm shifts (loop)
const sleepBack = {
  name: "sleep_back", label: "Ngủ nằm ngửa (thở đều, khẽ cựa)", kind: "pose", dur: 7.2, base: LIE_BACK,
  contacts: NONE, expr: "dead_closed", hands: "open",
  keys: [
    { u: 0, pose: { upChestRot: [0.02, 0, 0], lowSpineRot: [0.02, 0, 0], headRot: [0.1, 0.25, 0], shR: [0, 0, -0.38] } },
    { u: 0.24, ease: "inOut", pose: { upChestRot: [-0.03, 0, 0], lowSpineRot: [0.0, 0, 0], headRot: [0.1, 0.22, 0] } },
    { u: 0.48, ease: "inOut", pose: { upChestRot: [0.02, 0, 0], headRot: [0.12, 0.12, -0.03], shR: [-0.08, 0, -0.34] } },
    { u: 0.72, ease: "inOut", pose: { upChestRot: [-0.03, 0, 0], headRot: [0.12, 0.16, -0.02], kneeR: 1.18 } },
    { u: 0.88, ease: "inOut", pose: { upChestRot: [0.02, 0, 0], headRot: [0.1, 0.25, 0], kneeR: 1.25, shR: [0, 0, -0.38] } },
  ],
};

// 12. wake_start: jolts awake and sits up fast from lying on back
const SIT_END_ARMS = arms([[0.12, -0.12, 0.34], [1, -0.5, 0]], [[-0.12, -0.12, 0.34], [-1, -0.5, 0]]);
const wakeStart = {
  name: "wake_start", label: "Giật mình bật dậy nhanh từ nằm", kind: "oneshot", dur: 1.1, base: LIE_BACK,
  contacts: NONE, expr: [[0, "surprised"], [0.4, "panic"], [0.82, "focused"]],
  hands: [[0, "open"], [0.25, "flat"], [0.75, "open"]],
  events: [{ u: 0.12, name: "gasp" }, { u: 0.55, name: "sit_up" }],
  keys: [
    { u: 0, pose: { ...LIE_BACK } },
    // intermediate jolt: torso lifts partway, right arm swings toward rear brace smoothly
    { u: 0.13, ease: "inOut", pose: { ...FLOOR_SEAT, pelvisPos: [0, 0.12, 0], pelvisRot: [-1.22, 0, 0], lowSpineRot: [0.24, 0, 0], upChestRot: [0.22, 0, 0], headRot: [-0.05, -0.06, 0],
      hipL: [-1.42, -0.08, 0.14], kneeL: 1.05, ankleL: 0.25, hipR: [-1.45, 0.08, -0.14], kneeR: 1.12, ankleR: 0.25,
      ...arms([[0.16, -0.10, 0.28], [1, -0.4, 0]], [[-0.22, -0.20, 0.08], [-1, 0, 0.4]]) } },
    // snap chest & head forward, legs draw up, right palm braces behind
    { u: 0.28, ease: "out", pose: { ...FLOOR_SEAT, pelvisPos: [0, 0.14, 0], pelvisRot: [-0.85, 0, 0], lowSpineRot: [0.42, 0, 0], upChestRot: [0.3, 0, 0], headRot: [-0.15, -0.12, 0],
      hipL: [-1.45, -0.12, 0.18], kneeL: 1.6, ankleL: 0.3, hipR: [-1.55, 0.12, -0.18], kneeR: 1.7, ankleR: 0.3,
      ...arms([[0.18, -0.16, 0.34], [1, -0.4, 0]], [[-0.24, -0.36, -0.14], [-1, 0, 0.5]]) } },
    // upright seated on floor, quick look left/right
    { u: 0.62, ease: "out", pose: { ...FLOOR_SEAT, upChestRot: [0.14, 0.08, 0], headRot: [-0.05, 0.32, 0], ...SIT_END_ARMS } },
    { u: 1, ease: "inOut", pose: { ...FLOOR_SEAT, upChestRot: [0.16, 0, 0], headRot: [0.02, -0.18, 0], ...SIT_END_ARMS } },
  ],
};

// 13. wake_slow: rolls onto elbow, pushes up slowly to sitting
const wakeSlow = {
  name: "wake_slow", label: "Từ từ ngồi dậy sau giấc ngủ", kind: "oneshot", dur: 2.6, base: LIE_BACK,
  contacts: NONE, expr: [[0, "dead_closed"], [0.22, "blink"], [0.46, "calm"]],
  hands: [[0, "open"], [0.32, "flat"], [0.85, "open"]],
  events: [{ u: 0.32, name: "groan" }, { u: 0.78, name: "sit_up" }],
  keys: [
    { u: 0, pose: { ...LIE_BACK } },
    // stir & prop onto left elbow
    { u: 0.32, ease: "inOut", pose: { ...FLOOR_SEAT, pelvisPos: [0, 0.13, 0], pelvisRot: [-1.1, 0.12, -0.15], lowSpineRot: [0.28, 0.08, 0], upChestRot: [0.22, 0.06, 0], headRot: [0.22, 0.15, 0],
      hipL: [-1.0, -0.1, 0.14], kneeL: 1.25, ankleL: 0.35, hipR: [-1.15, 0.1, -0.14], kneeR: 1.4, ankleR: 0.35,
      shL: [0.4, 0, 0.42], elL: -1.35, shR: [0.05, 0, -0.3], elR: -0.4 } },
    // push up with hand behind
    { u: 0.64, ease: "inOut", pose: { ...FLOOR_SEAT, pelvisPos: [0, 0.17, 0], pelvisRot: [-0.52, 0, 0], lowSpineRot: [0.34, 0, 0], upChestRot: [0.24, 0, 0], headRot: [0.16, 0, 0],
      ...arms([[0.22, -0.32, -0.12], [1, 0, 0.5]], [[-0.14, -0.16, 0.34], [-1, -0.5, 0]]) } },
    // settle upright sitting
    { u: 1, ease: "inOut", pose: { ...FLOOR_SEAT, ...SIT_END_ARMS } },
  ],
};

// 14. keep_watch_sit: seated on chair/crate, weapon resting across the lap, head scans carefully
const WATCH_ARMS = {
  ...arms([[0.12, -0.26, 0.28], [0.85, -0.45, -0.15]], [[-0.12, -0.26, 0.28], [-0.85, -0.45, -0.15]]),
  wristL: [0.15, -0.3, 0], wristR: [0.15, 0.3, 0],
};
const keepWatchSit = {
  name: "keep_watch_sit", label: "Ngồi gác, đặt vũ khí ngang đùi, đảo mắt quan sát", kind: "pose", dur: 5.6,
  contacts: BOTH, expr: "focused", hands: "grip",
  base: { ...CHAIR_BODY, upChestRot: [0.1, 0, 0], headRot: [-0.04, 0, 0], ...WATCH_ARMS },
  keys: [
    { u: 0, pose: { upChestRot: [0.1, 0, 0], headRot: [-0.04, 0, 0] } },
    { u: 0.24, ease: "inOut", pose: { upChestRot: [0.09, 0.08, 0], headRot: [-0.06, 0.38, 0] } },
    { u: 0.42, pose: { upChestRot: [0.09, 0.08, 0], headRot: [-0.05, 0.34, 0] } },
    { u: 0.68, ease: "inOut", pose: { upChestRot: [0.1, -0.08, 0], headRot: [-0.06, -0.38, 0] } },
    { u: 0.84, pose: { upChestRot: [0.1, -0.07, 0], headRot: [-0.04, -0.32, 0] } },
  ],
};

// 15. look_out_window: body tucked beside the window frame, leaning sideways so half the face peeks past the edge
const WIN_BASE = {
  ...body([-0.04, 0.86, 0], [0.03, -0.16, 0], [0.05, 0.08, -0.09], [0.06, 0.14, -0.12], [-0.04, 0.22, -0.08]),
  ...arms([[0.22, 0.12, 0.26], [0.75, -0.75, -0.2]], [[-0.14, -0.02, 0.28], [-0.6, -0.9, -0.2]]),
  wristL: [-0.2, 0, -0.3], wristR: [-0.15, 0, 0.2],
};
const lookOutWindow = {
  name: "look_out_window", label: "Nép cạnh khung cửa sổ, ghé nửa mặt nhìn ra", kind: "pose", stand: true, dur: 4.4,
  contacts: BOTH, expr: "focused", hands: { L: "flat", R: "flat" },
  base: WIN_BASE,
  keys: [
    { u: 0, pose: { lowSpineRot: [0.05, 0.08, -0.09], upChestRot: [0.06, 0.14, -0.12], headRot: [-0.04, 0.22, -0.08] } },
    // peek out slightly more & scan right/left
    { u: 0.3, ease: "inOut", pose: { lowSpineRot: [0.06, 0.1, -0.12], upChestRot: [0.07, 0.16, -0.15], headRot: [-0.06, 0.34, -0.1] } },
    { u: 0.52, ease: "inOut", pose: { lowSpineRot: [0.06, 0.08, -0.11], upChestRot: [0.07, 0.12, -0.13], headRot: [-0.02, 0.04, -0.08] } },
    // pull head back behind frame briefly
    { u: 0.76, ease: "inOut", pose: { lowSpineRot: [0.04, 0.04, -0.04], upChestRot: [0.05, 0.08, -0.06], headRot: [0.02, 0.1, -0.03] } },
  ],
};

// 16. rest_head_hands: seated despair — elbows forward toward knees/lap, hands at temples/forehead (OUTSIDE head sphere)
const DESPAIR_ARMS = {
  // wrists at [±0.18, 0.43, 0.23] -> dist to headP (0, 0.50, 0) = 0.300 m (> headR + handR = 0.265 m)
  ...arms([[0.18, 0.43, 0.23], [0.4, -1, 0.45]], [[-0.18, 0.43, 0.23], [-0.4, -1, 0.45]]),
  wristL: [0.05, -0.45, -0.15], wristR: [0.05, 0.45, 0.15],
};
const restHeadHands = {
  name: "rest_head_hands", label: "Ôm đầu tuyệt vọng (hai tay áp thái dương)", kind: "pose", dur: 4.8,
  contacts: BOTH, expr: "sad", hands: "flat",
  base: { ...CHAIR_BODY, lowSpineRot: [0.28, 0, 0], upChestRot: [0.22, 0, 0], headRot: [0.26, 0, 0], ...DESPAIR_ARMS },
  keys: [
    { u: 0, pose: { upChestRot: [0.22, 0, 0], headRot: [0.26, 0, 0], ...DESPAIR_ARMS } },
    { u: 0.35, ease: "inOut", pose: { upChestRot: [0.25, 0, 0.02], headRot: [0.3, 0.06, 0.03], ...arms([[0.18, 0.425, 0.235], [0.4, -1, 0.45]], [[-0.18, 0.425, 0.235], [-0.4, -1, 0.45]]) } },
    { u: 0.72, ease: "inOut", pose: { upChestRot: [0.21, 0, -0.02], headRot: [0.24, -0.06, -0.02], ...DESPAIR_ARMS } },
  ],
};

// 17. tally_wall: chalk mark on a wall in front — one crisp stroke (`tally_mark` event drives wall decal stroke)
const tallyWall = {
  name: "tally_wall", label: "Vạch phấn lên tường đánh dấu ngày", kind: "oneshot", stand: true, dur: 1.8,
  contacts: BOTH, expr: "focused",
  hands: [[0, { L: "open", R: "pinch" }], [0.88, { L: "open", R: "open" }]],
  events: [{ u: 0.34, name: "chalk_start" }, { u: 0.62, name: "tally_mark" }],
  fx: { kind: "tally", decal: "tally", event: "tally_mark" },
  base: UP({ lowSpineRot: [0.04, 0, 0], upChestRot: [0.04, 0, 0], headRot: [0.02, 0, 0], ...HANG }),
  keys: [
    { u: 0, pose: { ...HANG, headRot: [-0.02, 0, 0] } },
    // lift chalk hand to top of stroke at wall surface (z ≈ 0.38)
    { u: 0.3, ease: "inOut", pose: { upChestRot: [0.04, 0.08, 0], headRot: [-0.08, 0, 0], ...armTo("R", [-0.04, 0.26, 0.38], POLE_R), wristR: [0.1, 0, 0] } },
    // draw one crisp downward stroke
    { u: 0.62, ease: "linear", pose: { upChestRot: [0.06, 0.06, 0], headRot: [-0.02, 0, 0], ...armTo("R", [-0.04, 0.14, 0.39], POLE_R), wristR: [0.15, 0, 0] } },
    // pull hand back slightly, look at mark
    { u: 0.8, ease: "out", pose: { upChestRot: [0.04, 0.02, 0], headRot: [-0.04, 0, 0], ...armTo("R", [-0.1, 0.1, 0.28], POLE_R), wristR: [0.05, 0, 0] } },
    { u: 1, ease: "inOut", pose: { ...HANG, upChestRot: [0.03, 0, 0], headRot: [-0.04, 0, 0] } },
  ],
};

// ===================================================================================================================
// Row 56 — care & tools (7 clips)
// ===================================================================================================================

// 18. bandage_self: left forearm held across torso, right hand winds bandage roll smoothly round the forearm
const BAND_L = { ...armTo("L", [0.02, -0.05, 0.26], [0.65, -0.9, -0.1]), wristL: [0, -0.35, 0.15] };
const bandageSelf = {
  name: "bandage_self", label: "Tự quấn băng quanh cẳng tay (lớp thân trên)", kind: "cycle", stand: true, dur: 2.0, mask: "upper",
  contacts: BOTH, expr: "grim", prop: "bandage:R", hands: { L: "flat", R: "grip" },
  events: [{ u: 0.25, name: "wrap" }, { u: 0.75, name: "wrap" }],
  base: UP({ lowSpineRot: [0.08, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.34, 0.08, 0], ...BAND_L, ...armTo("R", [-0.02, -0.01, 0.24], POLE_R), wristR: [0.2, 0, 0] }),
  keys: [
    { u: 0, pose: { ...BAND_L, ...armTo("R", [-0.02, -0.01, 0.24], POLE_R), wristR: [0.2, 0, 0] } },
    { u: 0.25, pose: { ...armTo("R", [0.05, -0.03, 0.34], POLE_R), wristR: [0.1, -0.4, 0.1] } },
    { u: 0.5, pose: { ...armTo("R", [0.03, -0.11, 0.27], POLE_R), wristR: [-0.2, -0.2, 0.2] } },
    { u: 0.75, pose: { ...armTo("R", [-0.04, -0.07, 0.2], POLE_R), wristR: [0.1, 0.2, -0.1] } },
  ],
};

// 19. bandage_other: pair clip (gap 0.85 m, partner extends arm with `reach_forward`), works standing or over `kneel`
const bandageOther = {
  name: "bandage_other", label: "Băng bó tay cho người đối diện (lớp thân trên)", kind: "cycle", stand: true, dur: 2.0, mask: "upper",
  contacts: BOTH, expr: "focused", prop: "bandage:R", hands: { L: "cup", R: "grip" },
  pair: { gap: 0.85, partnerClip: "reach_forward" },
  handover: { gap: 0.85, at: 0.5 },
  events: [{ u: 0.25, name: "wrap" }, { u: 0.75, name: "wrap" }],
  base: UP({ lowSpineRot: [0.08, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.18, 0, 0], ...armTo("L", [0.05, 0.04, 0.38], POLE_L), wristL: [0.1, -0.4, 0], ...armTo("R", [-0.04, 0.08, 0.38], POLE_R), wristR: [0.1, 0.2, 0] }),
  keys: [
    { u: 0, pose: { ...armTo("L", [0.05, 0.04, 0.38], POLE_L), ...armTo("R", [-0.04, 0.08, 0.38], POLE_R), wristR: [0.1, 0.2, 0] } },
    { u: 0.25, pose: { ...armTo("R", [0.03, 0.06, 0.44], POLE_R), wristR: [0.0, -0.3, 0.1] } },
    { u: 0.5, pose: { ...armTo("R", [0.01, -0.02, 0.39], POLE_R), wristR: [-0.2, -0.1, 0.2] } },
    { u: 0.75, pose: { ...armTo("R", [-0.06, 0.02, 0.34], POLE_R), wristR: [0.1, 0.3, -0.1] } },
  ],
};

// 20. wash_face: pour water from bottle into cupped left hand, bring both cupped hands to FRONT of face (dist >= 0.28 m)
const washFace = {
  name: "wash_face", label: "Đổ nước ra tay rửa mặt", kind: "oneshot", stand: true, dur: 3.2, mask: "upper",
  contacts: BOTH, expr: [[0, "focused"], [0.46, "blink"], [0.85, "calm"]],
  hands: [[0, { L: "cup", R: "grip" }], [0.36, { L: "cup", R: "cup" }], [0.88, { L: "open", R: "open" }]],
  events: [{ u: 0.22, name: "pour_water" }, { u: 0.5, name: "splash_face" }],
  base: UP({ lowSpineRot: [0.05, 0, 0], upChestRot: [0.06, 0, 0], headRot: [0.18, 0, 0], ...armTo("L", [0.05, 0.0, 0.28], POLE_L), wristL: [0.2, -0.8, 0], ...armTo("R", [-0.08, 0.08, 0.28], POLE_R), wristR: [0.1, 0, 0] }),
  keys: [
    { u: 0, pose: { headRot: [0.18, 0, 0], ...armTo("L", [0.05, 0.0, 0.28], POLE_L), wristL: [0.2, -0.8, 0], ...armTo("R", [-0.08, 0.08, 0.28], POLE_R), wristR: [0.1, 0, 0] } },
    // pour water from bottle into cupped L hand
    { u: 0.22, ease: "inOut", pose: { headRot: [0.22, 0, 0], ...armTo("L", [0.04, 0.0, 0.28], POLE_L), wristL: [0.2, -0.8, 0], ...armTo("R", [-0.04, 0.1, 0.28], POLE_R), wristR: [0.55, 0, 0.45] } },
    // cup both hands together
    { u: 0.36, ease: "inOut", pose: { headRot: [0.14, 0, 0], ...armTo("L", [0.05, 0.12, 0.28], POLE_L), wristL: [0.15, -0.6, 0], ...armTo("R", [-0.05, 0.12, 0.28], POLE_R), wristR: [0.15, 0.6, 0] } },
    // hands to FRONT of face: [±0.065, 0.36, 0.26] -> dist to headP (0,0.5,0) = 0.302 m > 0.265 m
    { u: 0.52, ease: "inOut", pose: { upChestRot: [0.1, 0, 0], headRot: [0.16, 0, 0], ...armTo("L", [0.065, 0.36, 0.26], [0.45, -0.95, 0.1]), wristL: [0.1, -0.5, -0.15], ...armTo("R", [-0.065, 0.36, 0.26], [-0.45, -0.95, 0.1]), wristR: [0.1, 0.5, 0.15] } },
    // wipe down cheeks in front of face
    { u: 0.66, ease: "inOut", pose: { upChestRot: [0.08, 0, 0], headRot: [0.1, 0, 0], ...armTo("L", [0.075, 0.31, 0.27], [0.45, -0.95, 0.1]), wristL: [0.1, -0.5, -0.1], ...armTo("R", [-0.075, 0.31, 0.27], [-0.45, -0.95, 0.1]), wristR: [0.1, 0.5, 0.1] } },
    { u: 0.78, ease: "inOut", pose: { upChestRot: [0.06, 0, 0], headRot: [0.04, 0, 0], ...armTo("L", [0.065, 0.35, 0.27], [0.45, -0.95, 0.1]), ...armTo("R", [-0.065, 0.35, 0.27], [-0.45, -0.95, 0.1]) } },
    // lower hands cleanly
    { u: 1, ease: "inOut", pose: { upChestRot: [0.03, 0, 0], headRot: [0.0, 0, 0], ...HANG } },
  ],
};

// 21. sharpen_blade: hand-keyed whetstone tool motion (NOT mocap!)
const SHARP_L = { ...armTo("L", [0.06, -0.04, 0.3], POLE_L), wristL: [0.2, -0.4, 0.25] };
const sharpenBlade = {
  name: "sharpen_blade", label: "Mài dao bằng đá mài (key tay)", kind: "cycle", stand: true, dur: 1.3, mask: "upper",
  contacts: BOTH, expr: "focused", hands: { L: "grip", R: "grip" },
  events: [{ u: 0.25, name: "sharpen_stroke" }, { u: 0.75, name: "sharpen_stroke" }],
  base: UP({ lowSpineRot: [0.08, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.36, 0.04, 0], ...SHARP_L, ...armTo("R", [-0.05, 0.02, 0.27], POLE_R), wristR: [0.25, 0.3, 0] }),
  keys: [
    { u: 0, pose: { ...SHARP_L, ...armTo("R", [-0.05, 0.02, 0.27], POLE_R), wristR: [0.25, 0.3, 0] } },
    // forward sweep along edge
    { u: 0.32, ease: "out", pose: { upChestRot: [0.09, 0.03, 0], ...armTo("R", [0.07, -0.02, 0.35], POLE_R), wristR: [0.15, 0.25, 0.1] } },
    // slight lift on return
    { u: 0.56, ease: "inOut", pose: { upChestRot: [0.08, 0.01, 0], ...armTo("R", [0.03, 0.02, 0.31], POLE_R), wristR: [0.22, 0.28, 0.05] } },
    { u: 0.86, ease: "out", pose: { upChestRot: [0.08, -0.01, 0], ...armTo("R", [-0.06, 0.02, 0.27], POLE_R), wristR: [0.25, 0.3, 0] } },
  ],
};

// 22. clean_gun: seated with pistol / long gun on the lap, right hand wipes/brushes along receiver
const CLEAN_L = { ...armTo("L", [0.06, -0.24, 0.3], [0.7, -0.5, -0.3]), wristL: [0.2, -0.4, 0.2] };
const cleanGun = {
  name: "clean_gun", label: "Ngồi lau súng trên đùi", kind: "pose", dur: 2.8,
  contacts: BOTH, expr: "focused", hands: { L: "grip", R: "grip" },
  events: [{ u: 0.3, name: "wipe_gun" }, { u: 0.75, name: "wipe_gun" }],
  base: { ...CHAIR_BODY, upChestRot: [0.16, 0, 0], headRot: [0.42, 0, 0], ...CLEAN_L, ...armTo("R", [-0.06, -0.22, 0.32], POLE_R), wristR: [0.25, 0.2, 0] },
  keys: [
    { u: 0, pose: { upChestRot: [0.16, 0, 0], ...armTo("R", [-0.06, -0.22, 0.32], POLE_R) } },
    { u: 0.28, ease: "inOut", pose: { upChestRot: [0.18, 0.03, 0], ...armTo("R", [0.02, -0.21, 0.35], POLE_R) } },
    { u: 0.56, ease: "inOut", pose: { upChestRot: [0.15, -0.02, 0], ...armTo("R", [-0.09, -0.23, 0.29], POLE_R) } },
    { u: 0.8, ease: "inOut", pose: { upChestRot: [0.17, 0.02, 0], ...armTo("R", [-0.02, -0.21, 0.34], POLE_R) } },
  ],
};

// 23. write_notebook: notebook held in left hand (live `page` anchor), right hand writes across page
const NOTE_L = { ...armTo("L", [0.1, 0.02, 0.29], POLE_L), wristL: [0.25, -0.35, -0.15] };
const writeNotebook = {
  name: "write_notebook", label: "Viết sổ tay (mặt trang động)", kind: "cycle", stand: true, dur: 2.2, mask: "upper",
  contacts: BOTH, expr: "focused", prop: "notebook:L", hands: { L: "grip", R: "pinch" },
  events: [{ u: 0.2, name: "write_stroke" }, { u: 0.65, name: "write_stroke" }],
  base: UP({ lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.44, 0.1, 0], ...NOTE_L, ...armTo("R", [0.0, 0.06, 0.3], POLE_R), wristR: [0.35, 0.2, 0] }),
  keys: [
    { u: 0, pose: { ...NOTE_L, ...armTo("R", [0.0, 0.06, 0.3], POLE_R), wristR: [0.35, 0.2, 0] } },
    { u: 0.28, ease: "inOut", pose: { ...armTo("R", [0.05, 0.065, 0.32], POLE_R), wristR: [0.35, 0.15, 0] } },
    { u: 0.44, ease: "out", pose: { ...armTo("R", [0.01, 0.045, 0.3], POLE_R), wristR: [0.38, 0.22, 0] } },
    { u: 0.72, ease: "inOut", pose: { ...armTo("R", [0.055, 0.045, 0.32], POLE_R), wristR: [0.36, 0.14, 0] } },
  ],
};

// 24. read_map_table: leaned over table, both palms on map, right forefinger lifts & traces a route
const MAP_BODY = body([0, 0.85, -0.04], [0.16, 0, 0], [0.16, 0, 0], [0.14, 0, 0], [0.28, 0, 0]);
const MAP_PALM_L = { ...armTo("L", [0.16, -0.18, 0.38], [0.7, -0.7, -0.2]), wristL: [-0.4, 0, 0] };
const MAP_PALM_R = { ...armTo("R", [-0.16, -0.18, 0.38], [-0.7, -0.7, -0.2]), wristR: [-0.4, 0, 0] };
const readMapTable = {
  name: "read_map_table", label: "Chống tay đọc bản đồ trên bàn, ngón tay dò đường", kind: "pose", stand: true, dur: 3.6,
  contacts: BOTH, expr: "focused",
  hands: [[0, { L: "flat", R: "flat" }], [0.2, { L: "flat", R: "point" }], [0.84, { L: "flat", R: "flat" }]],
  events: [{ u: 0.28, name: "trace_map" }],
  base: { ...MAP_BODY, ...MAP_PALM_L, ...MAP_PALM_R },
  keys: [
    { u: 0, pose: { upChestRot: [0.14, 0, 0], headRot: [0.28, 0.04, 0], ...MAP_PALM_L, ...MAP_PALM_R } },
    { u: 0.24, ease: "inOut", pose: { headRot: [0.28, -0.08, 0], ...armTo("R", [-0.1, -0.15, 0.42], [-0.7, -0.7, -0.2]), wristR: [-0.3, 0, 0] } },
    { u: 0.5, ease: "inOut", pose: { upChestRot: [0.15, 0.04, 0], headRot: [0.26, 0.06, 0], ...armTo("R", [0.02, -0.16, 0.44], [-0.7, -0.7, -0.2]), wristR: [-0.28, 0.1, 0] } },
    { u: 0.72, ease: "inOut", pose: { headRot: [0.3, 0.08, 0], ...armTo("R", [0.05, -0.17, 0.36], [-0.7, -0.7, -0.2]), wristR: [-0.32, 0.1, 0] } },
    { u: 0.88, ease: "inOut", pose: { upChestRot: [0.14, 0, 0], headRot: [0.28, 0.04, 0], ...MAP_PALM_R } },
  ],
};

// ===================================================================================================================
// Helpers & conventions for `flame` FX (Row 54) and `tally_wall` decal (Row 55)
// ===================================================================================================================

/**
 * Conventions read by `fx-scene.js` / `prefabs-dressing.js` / SA7-SA8 builders:
 *   - flame: clips `light_match`, `light_lighter`, `light_lantern` emit `{ name: "flame", point }` events and carry
 *     `clip.fx = { kind: "flame", point, hand, atU, size }`. At event time `t`, resolve `getAnchorWorld(item, point)`
 *     (fallback: hand world position + [0, 0.06, 0]), emit small `pools.flame` + spark burst + warm flickering PointLight.
 *   - tally: `tally_wall` emits `{ name: "tally_mark" }` and carries `clip.fx = { kind: "tally", decal: "tally", event: "tally_mark" }`.
 *     `prefabs-dressing.js` already supports `decal` type `"tally"`; `paintTallyMarks()` below draws exact day-count
 *     chalk strokes grouped in 5s (`||||` + `/`), with optional stroke-in-progress reveal (`progress: 0..1`).
 */
export const CAMP_FX_CONVENTIONS = {
  flame: {
    clips: ["light_match", "light_lighter", "light_lantern"],
    eventName: "flame",
    defaultSize: 0.055,
    lightColor: 0xffa04a,
    lightIntensity: 0.65,
    lightDistance: 4.5,
  },
  tally: {
    clip: "tally_wall",
    eventName: "tally_mark",
    decalType: "tally",
    defaultTint: "#eceae0",
  },
};

/**
 * Deterministic chalk tally marks grouped in 5s (4 vertical strokes + 1 diagonal slash), no text or numbers.
 * Intended for `prefabs-dressing.js` `PAINT.tally` when a wall decal specifies `days` (or runtime reveal on `tally_mark`).
 */
export function paintTallyMarks(g, W, H, { days = 5, color = "rgba(236, 234, 224, 0.88)", progress = 1, seed = 1 } = {}) {
  const n = Math.max(0, Math.floor(days));
  if (!n) return;
  const hash = (k) => {
    const x = Math.sin((k + seed * 17.3) * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  g.save();
  g.strokeStyle = color;
  g.lineWidth = Math.max(2, Math.round(H * 0.022));
  g.lineCap = "round";

  const padX = Math.max(8, W * 0.04);
  const padY = Math.max(10, H * 0.1);
  const strokeH = Math.min(36, H * 0.28);
  const stepX = Math.max(7, W * 0.028);
  const groupW = stepX * 4 + Math.max(16, W * 0.06);
  const rowH = strokeH + Math.max(14, H * 0.12);

  let x = padX;
  let y = padY;
  for (let i = 0; i < n; i++) {
    const inGroup = i % 5;
    const isLast = i === n - 1;
    const k = isLast ? Math.max(0, Math.min(1, progress)) : 1;
    if (k <= 0) break;

    const jx = (hash(i * 3 + 1) - 0.5) * 2.4;
    const jy = (hash(i * 3 + 2) - 0.5) * 2.0;
    g.beginPath();
    if (inGroup < 4) {
      const sx = x + inGroup * stepX;
      const sy = y + jy;
      g.moveTo(sx, sy);
      g.lineTo(sx + jx * k, sy + strokeH * k);
    } else {
      const x0 = x - 3;
      const y0 = y + strokeH * 0.82;
      const x1 = x + stepX * 3 + 4;
      const y1 = y + strokeH * 0.14;
      g.moveTo(x0, y0);
      g.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
    }
    g.stroke();

    if (inGroup === 4) {
      x += groupW;
      if (x + stepX * 4 > W - padX) {
        x = padX;
        y += rowH;
      }
    }
  }
  g.restore();
}

export const SURVIVAL_CAMP_CLIPS = [
  // Row 54: food & fire
  eatCan, eatHands, drinkBottle, drinkShare, cookStir, lightMatch, lightLighter, lightLantern,
  // Row 55: rest & watch
  bedrollLay, sleepSide, sleepBack, wakeStart, wakeSlow, keepWatchSit, lookOutWindow, restHeadHands, tallyWall,
  // Row 56: care & tools
  bandageSelf, bandageOther, washFace, sharpenBlade, cleanGun, writeNotebook, readMapTable,
];
