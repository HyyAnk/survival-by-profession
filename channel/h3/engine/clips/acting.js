// Everyday acting (moves roadmap, wave 3 rows 24–27, 2026-12-09): standing variants, low work, sitting / lying,
// gestures — most of an episode's non-fight screen time. Hand-keyed on the rig's own pose channels (see human.js for the
// axis conventions). Hands that must land on a spot (on the hips, across the chest, at the brow, at the ear, a phone in
// front of the face) are placed by `armTo`: a target for the wrist in CHEST space and a direction for the elbow, solved
// once at load with the same two-bone arm IK the core uses — so the numbers below read as "where the hand is".
//
// Chest space (authoring units, height 1): origin at the chest joint, +x = the figure's left, +y up, +z forward.
// The shoulders are at (±0.15, 0.22, 0), the neck at (0, 0.28, 0), the head's centre at (0, 0.5, 0) (radius ≈ 0.2),
// the hips at (±0.095, -0.26, 0) while the spine is straight.
//
// Kinds: standing / sitting / lying poses are full-body `pose` clips (they loop: small breathing and weight moves inside);
// gestures are `pose` / `cycle` / `oneshot` clips with an upper-body mask, to be laid over any full-body clip as a layer
// (`motion.upper` or `motion.layers`). Getting down and up again: hand-keyed one-shots (`sit_chair_down`, …) that start
// from the standing stance and end in the pose (or the reverse), so a chain stand -> sit_chair_down -> sit_chair reads
// as one move. A body that sits or lies on the floor says `groundK: 1` (it rests on the ground: the core settles it there,
// whatever the rig's leg length); a kneeling one is carried by its knees.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { HUMAN_STAND as STAND } from "./human.js";

const D = dimsForRig(null);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/**
 * The wrist at `hand` (chest space), the elbow toward `pole` -> { shX: [x, y, z], elX } for side "L" | "R".
 * Clip channels are interpolated as Euler angles one by one, so of the two Euler triplets of one shoulder turn the one
 * nearest the standing arm is kept (`ref`): keys written this way blend into each other and into the stance without
 * the arm swinging round the long way (a raised arm near the Euler pole is written by hand instead — see `reach_up`).
 */
function armTo(side, hand, pole, ref = side === "L" ? [0.05, 0, 0.12] : [0.05, 0, -0.12]) {
  const sh = side === "L" ? D.shL : D.shR;
  const s = solveArm(sh, V(hand), V(pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  const r = (x) => Math.round(x * 1000) / 1000;
  return { ["sh" + side]: e.map((v, i) => r(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r(s.elbow) };
}
const arms = (L, R) => ({ ...(L ? armTo("L", ...L) : {}), ...(R ? armTo("R", ...R) : {}) });
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const HANG = { shL: [0.04, 0, 0.1], elL: -0.18, shR: [0.04, 0, -0.1], elR: -0.18 };

// ===================================================================================================================
// 1. Standing variants (row 24)
// ===================================================================================================================
// relaxed: the weight on the right leg, the left knee soft, the hip dropped on the free side, arms hanging loose
const RELAX = {
  ...STAND, pelvisPos: [-0.022, 0.872, 0], pelvisRot: [0.0, 0.05, -0.06], lowSpineRot: [0.0, -0.03, 0.05], upChestRot: [-0.01, -0.02, 0.03],
  headRot: [0.02, 0.08, -0.03], hipL: [-0.1, 0, 0.1], kneeL: 0.2, ankleL: -0.1, hipR: [0.02, 0, -0.02], kneeR: 0.04, ankleR: -0.06,
  ...HANG,
};
const standRelaxed = {
  name: "stand_relaxed", label: "Đứng thả lỏng (dồn chân phải)", kind: "pose", stand: true, dur: 5.2, base: RELAX, contacts: BOTH, expr: "calm", hands: "open",
  keys: [
    { u: 0, pose: { pelvisPos: [-0.022, 0.872, 0], headRot: [0.02, 0.08, -0.03], shL: [0.04, 0, 0.1], shR: [0.04, 0, -0.1] } },
    { u: 0.3, pose: { headRot: [0.0, 0.3, -0.02] } },
    { u: 0.45, pose: { pelvisPos: [-0.026, 0.87, 0.004], shL: [0.07, 0, 0.11], shR: [0.0, 0, -0.1] } },
    { u: 0.62, pose: { headRot: [0.05, -0.12, -0.04] } },
    { u: 0.8, pose: { pelvisPos: [-0.019, 0.873, -0.003], shL: [0.02, 0, 0.1], shR: [0.06, 0, -0.11] } },
  ],
};

// hands on the hips: chest up, elbows out and a little back, the weight even
const HIPS = {
  ...STAND, pelvisPos: [0, 0.875, 0], pelvisRot: [-0.02, 0, 0], lowSpineRot: [-0.04, 0, 0], upChestRot: [-0.04, 0, 0], headRot: [0.0, 0, 0],
  hipL: [-0.06, 0, 0.1], kneeL: 0.08, ankleL: -0.02, hipR: [0.02, 0, -0.1], kneeR: 0.06, ankleR: -0.08,
  ...arms([[0.2, -0.24, -0.02], [1, -0.2, -0.5]], [[-0.2, -0.24, -0.02], [-1, -0.2, -0.5]]),
  wristL: [0, 0, -0.5], wristR: [0, 0, 0.5],
};
const handsOnHips = {
  name: "hands_on_hips", label: "Chống hông", kind: "pose", stand: true, dur: 4.6, base: HIPS, contacts: BOTH, expr: "grim", hands: "flat",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.875, 0], upChestRot: [-0.04, 0, 0], headRot: [0.0, 0, 0] } },
    { u: 0.31, pose: { headRot: [0.03, 0.28, 0] } },
    { u: 0.37, pose: { pelvisPos: [0.012, 0.873, 0], upChestRot: [-0.05, 0.08, 0] } },
    { u: 0.66, pose: { headRot: [-0.02, -0.2, 0] } },
    { u: 0.72, pose: { pelvisPos: [-0.01, 0.874, 0], upChestRot: [-0.03, -0.06, 0] } },
  ],
};

// arms crossed: the left forearm under, the right over it, hands tucked against the upper arms
const CROSS = {
  ...STAND, pelvisPos: [0.012, 0.872, 0], pelvisRot: [0.0, 0, 0.03], lowSpineRot: [-0.02, 0, -0.02], upChestRot: [-0.02, 0, 0], headRot: [0.04, 0, 0.03],
  hipL: [-0.06, 0, 0.1], kneeL: 0.06, ankleL: -0.02, hipR: [-0.02, 0, -0.06], kneeR: 0.16, ankleR: -0.12,
  ...arms([[-0.13, -0.04, 0.17], [1, -0.7, 0.2]], [[0.13, 0.0, 0.21], [-1, -0.7, 0.2]]),
  wristL: [0, 0, -0.25], wristR: [0, 0, 0.25],
};
const armsCrossed = {
  name: "arms_crossed", label: "Khoanh tay", kind: "pose", stand: true, dur: 5, base: CROSS, contacts: BOTH, expr: "grim", hands: "flat",
  keys: [
    { u: 0, pose: { pelvisPos: [0.012, 0.872, 0], headRot: [0.04, 0, 0.03] } },
    { u: 0.36, pose: { headRot: [0.02, 0.22, 0.02] } },
    { u: 0.42, pose: { pelvisPos: [0.016, 0.87, 0.003] } },
    { u: 0.71, pose: { headRot: [0.06, -0.1, 0.04] } },
    { u: 0.77, pose: { pelvisPos: [0.009, 0.873, -0.002] } },
  ],
};

// waiting: the weight goes from one leg to the other, a look round, a breath out — long enough not to read as a loop
const waitShift = {
  name: "wait_shift", label: "Đứng chờ, đổi chân", kind: "pose", stand: true, dur: 7.5, base: RELAX, contacts: BOTH, expr: "calm", hands: "open",
  keys: [
    // on the right leg
    { u: 0, pose: { pelvisPos: [-0.024, 0.872, 0], pelvisRot: [0, 0.05, -0.06], lowSpineRot: [0, -0.03, 0.05], hipL: [-0.1, 0, 0.1], kneeL: 0.2, hipR: [0.02, 0, -0.02], kneeR: 0.04 } },
    { u: 0.16, pose: { headRot: [0.0, 0.35, -0.02] } },
    { u: 0.3, pose: { pelvisPos: [-0.024, 0.872, 0], pelvisRot: [0, 0.05, -0.06], lowSpineRot: [0, -0.03, 0.05], hipL: [-0.1, 0, 0.1], kneeL: 0.2, hipR: [0.02, 0, -0.02], kneeR: 0.04, headRot: [0.02, 0.05, -0.03] } },
    // a breath out, the shoulders drop
    { u: 0.38, pose: { upChestRot: [-0.04, -0.02, 0.03], shL: [0.02, 0, 0.12], shR: [0.02, 0, -0.12] } },
    { u: 0.46, pose: { upChestRot: [0.03, -0.02, 0.03], shL: [0.05, 0, 0.1], shR: [0.05, 0, -0.1], headRot: [0.02, -0.08, 0.01] } },
    // over to the left leg (gaze leads the weight shift slightly)
    { u: 0.5, ease: "inOut", pose: { pelvisPos: [0.024, 0.872, 0], pelvisRot: [0, -0.05, 0.06], lowSpineRot: [0, 0.03, -0.05], hipL: [0.02, 0, 0.02], kneeL: 0.04, hipR: [-0.1, 0, -0.1], kneeR: 0.2 } },
    { u: 0.62, pose: { headRot: [0.03, -0.32, 0.03] } },
    { u: 0.8, pose: { pelvisPos: [0.024, 0.872, 0], pelvisRot: [0, -0.05, 0.06], lowSpineRot: [0, 0.03, -0.05], hipL: [0.02, 0, 0.02], kneeL: 0.04, hipR: [-0.1, 0, -0.1], kneeR: 0.2, headRot: [0.05, -0.05, 0.02] } },
    { u: 0.9, ease: "inOut", pose: { pelvisPos: [-0.01, 0.871, 0], pelvisRot: [0, 0.02, -0.02], lowSpineRot: [0, -0.01, 0.02], hipL: [-0.06, 0, 0.08], kneeL: 0.12, hipR: [-0.02, 0, -0.06], kneeR: 0.1 } },
  ],
};

// ===================================================================================================================
// 2. Low work (row 25)
// ===================================================================================================================
// squatting on the heels, the forearms on the knees (feet flat: the knees go out over the toes)
const CROUCH = {
  pelvisPos: [0, 0.47, -0.1], pelvisRot: [0.42, 0, 0], lowSpineRot: [0.22, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.42, 0, 0],
  hipL: [-1.75, -0.12, 0.2], kneeL: 2.3, ankleL: -0.55, hipR: [-1.75, 0.12, -0.2], kneeR: 2.3, ankleR: -0.55,
  ...arms([[0.12, -0.3, 0.32], [1, -0.4, 0]], [[-0.12, -0.3, 0.32], [-1, -0.4, 0]]),
};
const crouch = {
  name: "crouch", label: "Ngồi xổm", kind: "pose", dur: 4.2, base: CROUCH, contacts: BOTH, expr: "focused", hands: "open",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.47, -0.1], headRot: [-0.42, 0, 0] } },
    { u: 0.4, pose: { pelvisPos: [0.01, 0.465, -0.095], headRot: [-0.38, 0.3, 0] } },
    { u: 0.75, pose: { pelvisPos: [-0.008, 0.47, -0.1], headRot: [-0.44, -0.22, 0] } },
  ],
};

// one knee down (the right), the left foot planted in front; the right foot on its toes behind
const KNEEL = {
  pelvisPos: [0, 0.45, -0.02], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [0.04, 0, 0], headRot: [0.06, 0, 0],
  hipL: [-1.5, -0.08, 0.1], kneeL: 1.6, ankleL: -0.12, hipR: [0.12, 0.06, -0.06], kneeR: 1.68, ankleR: 0.6,
  ...arms([[0.14, -0.34, 0.32], [1, -0.4, -0.2]], null), shR: [0.08, 0, -0.1], elR: -0.25,
};
const kneel = {
  name: "kneel", label: "Quỳ một gối", kind: "pose", dur: 4.4, base: KNEEL, contacts: { L: [[0, 1]], R: [] }, expr: "focused", hands: { L: "open", R: "open" },
  keys: [
    { u: 0, pose: { upChestRot: [0.04, 0, 0], headRot: [0.06, 0, 0] } },
    { u: 0.4, pose: { upChestRot: [0.05, 0.1, 0], headRot: [0.02, 0.3, 0] } },
    { u: 0.78, pose: { upChestRot: [0.03, -0.06, 0], headRot: [0.1, -0.18, 0] } },
  ],
};

// kneeling on both knees over someone (or something) on the floor, the hands working on it: pressing, turning
// chest compressions: up on both knees (thighs upright), the body leaning over the patient, both arms straight down from
// the shoulders onto the middle of the chest, hands stacked. Chest pitch ~0.75 rad: in chest space "straight down" is
// (0, -0.73, 0.68), so the hands sit ~0.5 along it from the shoulders. Stage it with the knees ~0.33 from the patient's
// centre line, facing it.
const cprArms = (d = 0) => arms([[0.025, -0.175 - d, 0.375 + d * 0.9], [1, -0.2, 0.3]], [[-0.025, -0.155 - d, 0.385 + d * 0.9], [-1, -0.2, 0.3]]);
const TEND = {
  pelvisPos: [0, 0.52, 0], pelvisRot: [0.45, 0, 0], lowSpineRot: [0.2, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.3, 0, 0],
  hipL: [-0.45, -0.04, 0.1], kneeL: 1.62, ankleL: 0.65, hipR: [-0.45, 0.04, -0.1], kneeR: 1.62, ankleR: 0.65,
  ...cprArms(),
};
const kneelTend = {
  name: "kneel_tend", label: "Quỳ hai gối, ép tim người dưới sàn", kind: "pose", dur: 0.6, base: TEND, contacts: { L: [], R: [] }, expr: "focused", hands: "flat",
  events: [{ u: 0.3, name: "press" }],
  keys: [
    // one compression a cycle (100 a minute): the hips and shoulders drop onto straight arms, then come back up
    { u: 0, pose: { pelvisPos: [0, 0.52, 0], upChestRot: [0.1, 0, 0], ...cprArms(0) } },
    { u: 0.3, ease: "inOut", pose: { pelvisPos: [0, 0.505, 0.01], upChestRot: [0.14, 0, 0], ...cprArms(0.035) } },
  ],
};

// picking something up from the floor in front: bend the knees and the hips, the right hand down, a grab, up again
// with the hand at the chest (holds the last pose)
const PICK_LOW = {
  pelvisPos: [0, 0.47, -0.17], pelvisRot: [0.74, 0, 0], lowSpineRot: [0.42, 0.1, 0], upChestRot: [0.26, 0.12, 0], headRot: [-0.3, 0, 0],
  hipL: [-1.62, -0.1, 0.16], kneeL: 2.08, ankleL: -0.5, hipR: [-1.48, 0.1, -0.14], kneeR: 1.98, ankleR: -0.52,
  // (the chest is bent ~80 degrees: its +z points at the floor — a hand straight down to the floor is chest +z)
  ...arms([[0.2, -0.05, 0.3], [1, -0.3, -0.2]], [[-0.08, 0.2, 0.355], [-1, 0.3, 0]]),
};
const pickFloor = {
  name: "pick_floor", label: "Cúi nhặt đồ dưới sàn", kind: "oneshot", dur: 1.9, base: STAND, contacts: BOTH, expr: "focused",
  hands: [[0, "open"], [0.48, "grab"]], events: [{ u: 0.48, name: "grab" }], prop: [[0, null], [0.48, "can:R"]],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.44, ease: "inOut", pose: { ...PICK_LOW } },
    { u: 0.52, pose: { ...PICK_LOW, ...arms(null, [[-0.08, 0.19, 0.36], [-1, 0.3, 0]]) } },
    { u: 1, ease: "inOut", pose: {
      ...STAND, pelvisPos: [0, 0.86, 0], upChestRot: [0.05, 0, 0], headRot: [0.18, 0, 0],
      ...arms(null, [[-0.06, -0.06, 0.26], [-1, -0.5, -0.2]]), wristR: [0, 0, 0.3],
    } },
  ],
};

// reaching (upper body): the right hand out in front at chest height, or up over the head (full body: on the toes)
const reachForward = {
  name: "reach_forward", label: "Với tay ra trước (lớp thân trên)", kind: "pose", dur: 3, mask: "upper", expr: "focused", hands: { R: "open" },
  base: { ...STAND, lowSpineRot: [0.08, 0.04, 0], upChestRot: [0.08, 0.1, 0], headRot: [0.04, -0.08, 0], ...arms(null, [[-0.12, 0.08, 0.5], [-1, -0.6, 0]]), shL: [0.06, 0, 0.12], elL: -0.3 },
  keys: [
    { u: 0, pose: { ...arms(null, [[-0.12, 0.08, 0.5], [-1, -0.6, 0]]) } },
    { u: 0.5, pose: { ...arms(null, [[-0.1, 0.1, 0.51], [-1, -0.6, 0]]) } },
  ],
};
const REACH_UP = {
  ...STAND, pelvisPos: [0, 0.9, 0.01], pelvisRot: [-0.04, 0, 0.02], lowSpineRot: [-0.06, 0, 0.04], upChestRot: [-0.06, 0, 0.04], headRot: [-0.42, 0, 0],
  hipL: [0.0, 0, 0.06], kneeL: 0.02, ankleL: 0.0, hipR: [0.0, 0, -0.06], kneeR: 0.02, ankleR: 0.0,
  ...arms([[0.16, -0.12, 0.14], [1, -0.4, 0]], null), shR: [-2.85, 0.1, -0.12], elR: -0.12,
};
const reachUp = {
  name: "reach_up", label: "Với tay lên cao", kind: "pose", stand: true, dur: 2.8, base: REACH_UP, contacts: BOTH, expr: "focused", hands: { L: "open", R: "grab" },
  keys: [
    { u: 0, pose: { shR: [-2.85, 0.1, -0.12], elR: -0.12, pelvisPos: [0, 0.9, 0.01] } },
    { u: 0.5, pose: { shR: [-2.92, 0.1, -0.1], elR: -0.06, pelvisPos: [0, 0.905, 0.012] } },
  ],
};

// ===================================================================================================================
// 3. Sitting and lying (row 26)
// ===================================================================================================================
// on a chair: the seat for rig D is about 0.42 m (`chair` prefab, seatH 0.42). Feet flat, hands on the thighs.
const CHAIR = {
  pelvisPos: [0, 0.575, -0.39], pelvisRot: [-0.06, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.04, 0, 0],
  hipL: [-1.38, -0.06, 0.12], kneeL: 1.38, ankleL: 0.0, hipR: [-1.38, 0.06, -0.12], kneeR: 1.38, ankleR: 0.0,
  ...arms([[0.14, -0.3, 0.3], [1, -0.3, -0.2]], [[-0.14, -0.3, 0.3], [-1, -0.3, -0.2]]),
};
const sitChair = {
  name: "sit_chair", label: "Ngồi ghế", kind: "pose", dur: 5, base: CHAIR, contacts: BOTH, expr: "calm", hands: "open",
  keys: [
    { u: 0, pose: { upChestRot: [0.08, 0, 0], headRot: [0.04, 0, 0] } },
    { u: 0.35, pose: { upChestRot: [0.1, 0.06, 0], headRot: [0.0, 0.25, 0] } },
    { u: 0.7, pose: { upChestRot: [0.07, -0.04, 0], headRot: [0.08, -0.15, 0] } },
  ],
};
// stand -> chair (the chair is behind the figure: it sits straight down, hands going to the thighs)
const CHAIR_HINGE = {
  pelvisPos: [0, 0.66, -0.28], pelvisRot: [0.38, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.2, 0, 0],
  hipL: [-1.3, -0.06, 0.12], kneeL: 1.55, ankleL: -0.3, hipR: [-1.3, 0.06, -0.12], kneeR: 1.55, ankleR: -0.3,
  ...arms([[0.18, -0.24, 0.34], [1, -0.3, -0.2]], [[-0.18, -0.24, 0.34], [-1, -0.3, -0.2]]),
};
const sitChairDown = {
  name: "sit_chair_down", label: "Ngồi xuống ghế", kind: "oneshot", dur: 1.15, base: STAND, contacts: BOTH, then: "sit_chair", expr: "calm", hands: "open",
  events: [{ u: 0.78, name: "sit" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.55, ease: "inOut", pose: { ...CHAIR_HINGE } },
    { u: 0.8, ease: "out", pose: { ...CHAIR, pelvisPos: [0, 0.565, -0.4], lowSpineRot: [0.2, 0, 0] } },
    { u: 1, pose: { ...CHAIR } },
  ],
};
const sitChairUp = {
  name: "sit_chair_up", label: "Đứng dậy khỏi ghế", kind: "oneshot", dur: 1.6, base: CHAIR, contacts: BOTH, expr: "calm", hands: "flat",
  events: [{ u: 0.45, name: "push_up" }],
  keys: [
    { u: 0, pose: { ...CHAIR } },
    // lean forward over the feet, hands push on the thighs
    { u: 0.38, ease: "inOut", pose: { ...CHAIR, pelvisPos: [0, 0.585, -0.37], pelvisRot: [0.4, 0, 0], lowSpineRot: [0.34, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.22, 0, 0], ...arms([[0.14, -0.34, 0.24], [1, -0.3, -0.2]], [[-0.14, -0.34, 0.24], [-1, -0.3, -0.2]]) } },
    { u: 0.62, pose: { ...CHAIR_HINGE, pelvisPos: [0, 0.7, -0.25] } },
    // half up: the hips straighten while the chest comes back over them (spline keys: no speed jump)
    { u: 0.82, pose: { ...STAND, pelvisPos: [0, 0.84, -0.2], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.12, 0, 0], headRot: [-0.06, 0, 0],
      hipL: [-0.62, -0.04, 0.08], kneeL: 0.7, ankleL: -0.12, hipR: [-0.62, 0.04, -0.08], kneeR: 0.7, ankleR: -0.12 } },
    { u: 1, pose: { ...STAND } },
  ],
};

// on the floor, knees up, forearms on the knees (tired, waiting)
const FLOOR = {
  // (thighs 45 degrees up, shins down to feet flat ~0.47 in front of the hips; the hips land 0.55 behind the root, so the
  // feet stay on the spot they stood on — nothing slides when the locks let go)
  pelvisPos: [0, 0.19, -0.55], pelvisRot: [-0.22, 0, 0], lowSpineRot: [0.24, 0, 0], upChestRot: [0.18, 0, 0], headRot: [0.12, 0, 0],
  hipL: [-2.14, -0.14, 0.2], kneeL: 1.85, ankleL: 0.5, hipR: [-2.14, 0.14, -0.2], kneeR: 1.85, ankleR: 0.5,
  ...arms([[0.12, -0.12, 0.34], [1, -0.5, 0]], [[-0.12, -0.12, 0.34], [-1, -0.5, 0]]),
  groundK: 1, shadowScale: 1.3,
};
const sitFloor = {
  name: "sit_floor", label: "Ngồi bệt, co gối", kind: "pose", dur: 5.5, base: FLOOR, contacts: { L: [], R: [] }, expr: "calm", hands: "open",
  keys: [
    { u: 0, pose: { upChestRot: [0.18, 0, 0], headRot: [0.12, 0, 0] } },
    { u: 0.3, pose: { upChestRot: [0.22, 0, 0], headRot: [0.3, 0, 0] } },
    { u: 0.6, pose: { upChestRot: [0.16, 0.06, 0], headRot: [0.04, 0.3, 0] } },
    { u: 0.85, pose: { upChestRot: [0.18, 0, 0], headRot: [0.1, 0.05, 0] } },
  ],
};
// standing -> sitting on the floor: squat, a hand back to the floor, sit back
const sitFloorDown = {
  name: "sit_floor_down", label: "Ngồi bệt xuống sàn", kind: "oneshot", dur: 1.9, base: STAND, contacts: { L: [[0, 0.7]], R: [[0, 0.7]] }, then: "sit_floor", expr: "calm",
  hands: [[0, "open"], [0.45, "flat"], [0.85, "open"]], events: [{ u: 0.7, name: "sit" }],
  keys: [
    // (groundK / shadowScale keyed from the start: a channel keyed only later holds its first value from u 0)
    { u: 0, pose: { ...STAND, groundK: 0, shadowScale: 1 } },
    { u: 0.42, ease: "inOut", pose: { ...CROUCH, pelvisPos: [0, 0.5, -0.12], groundK: 0, shadowScale: 1.1, ...arms([[0.12, -0.3, 0.32], [1, -0.4, 0]], [[-0.24, -0.5, -0.12], [-1, 0, 0.5]]) } },
    // the right hand takes the weight on the floor behind, the hips lower under control (groundK only from here)
    { u: 0.57, pose: { ...CROUCH, pelvisPos: [0, 0.33, -0.3], pelvisRot: [0.12, 0, 0], hipL: [-1.45, -0.12, 0.2], hipR: [-1.45, 0.12, -0.2], kneeL: 2.25, kneeR: 2.25, ankleL: -0.35, ankleR: -0.35, headRot: [-0.1, 0, 0], groundK: 0, shadowScale: 1.15,
      ...arms([[0.12, -0.24, 0.32], [1, -0.4, 0]], [[-0.26, -0.48, -0.16], [-1, 0, 0.5]]) } },
    { u: 0.74, pose: { ...FLOOR, pelvisPos: [0, 0.2, -0.53], groundK: 1, ...arms([[0.12, -0.2, 0.32], [1, -0.4, 0]], [[-0.26, -0.42, -0.16], [-1, 0, 0.5]]) } },
    { u: 1, pose: { ...FLOOR } },
  ],
};
// sitting on the floor -> standing: a hand to the floor, onto the feet in a squat, up
const sitFloorUp = {
  name: "sit_floor_up", label: "Đứng dậy từ sàn", kind: "oneshot", dur: 1.6, base: FLOOR, contacts: { L: [[0.42, 1]], R: [[0.42, 1]] }, expr: "calm",
  hands: [[0, "open"], [0.15, "flat"], [0.6, "open"]], events: [{ u: 0.45, name: "push_up" }],
  keys: [
    { u: 0, pose: { ...FLOOR } },
    { u: 0.22, pose: { ...FLOOR, pelvisRot: [0.05, 0.1, 0], lowSpineRot: [0.4, 0.1, 0], ...arms([[0.14, 0.02, 0.34], [1, -0.4, 0]], [[-0.22, -0.48, -0.08], [-1, 0, 0.5]]), groundK: 1 } },
    { u: 0.45, ease: "inOut", pose: { ...CROUCH, pelvisPos: [0, 0.48, -0.1], groundK: 0, shadowScale: 1.1 } },
    { u: 1, ease: "inOut", pose: { ...STAND, groundK: 0, shadowScale: 1 } },
  ],
};

// slumped against a wall (the wall is behind the figure): legs out, head down, arms limp at the sides
const SLUMP = {
  pelvisPos: [0, 0.12, 0], pelvisRot: [-0.62, 0, 0], lowSpineRot: [0.16, 0, 0.04], upChestRot: [0.2, 0, 0.06], headRot: [0.5, 0.2, 0.18],
  hipL: [-0.95, -0.2, 0.16], kneeL: 0.42, ankleL: 0.3, hipR: [-0.86, 0.1, -0.08], kneeR: 0.95, ankleR: 0.05,
  shL: [0.12, 0, 0.32], elL: -0.5, shR: [0.1, 0, -0.34], elR: -0.38, groundK: 1, shadowScale: 1.4,
};
const sitSlump = {
  name: "sit_slump", label: "Ngồi gục dựa tường", kind: "pose", dur: 6, base: SLUMP, contacts: { L: [], R: [] }, expr: "sad", hands: "open",
  keys: [
    { u: 0, pose: { upChestRot: [0.2, 0, 0.06], headRot: [0.5, 0.2, 0.18] } },
    { u: 0.5, pose: { upChestRot: [0.15, 0, 0.06], headRot: [0.44, 0.24, 0.2] } },
  ],
};

// lying on the back: arms at the sides, one knee up (a body that rests — sleeping, hurt)
const LIE_B = {
  pelvisPos: [0, 0.1, 0], pelvisRot: [-1.57, 0, 0], lowSpineRot: [0.02, 0, 0], upChestRot: [0.02, 0, 0], headRot: [0.1, 0.25, 0],
  hipL: [-0.02, 0, 0.08], kneeL: 0.08, ankleL: 0.5, hipR: [-0.7, 0.08, -0.1], kneeR: 1.25, ankleR: -0.1,
  shL: [0.0, 0, 0.3], elL: -0.2, shR: [0.0, 0, -0.38], elR: -0.5, groundK: 1, shadowScale: 1.7,
};
const lieBack = {
  name: "lie_back", label: "Nằm ngửa", kind: "pose", dur: 6, base: LIE_B, contacts: { L: [], R: [] }, expr: "calm", hands: "open",
  keys: [
    { u: 0, pose: { upChestRot: [0.02, 0, 0] } },
    { u: 0.5, pose: { upChestRot: [-0.03, 0, 0] } },
  ],
};
// lying on the left side, knees drawn up, the right arm resting over the body, the head on the left arm
const LIE_S = {
  pelvisPos: [0, 0.14, 0], pelvisRot: [0, 0, -1.5], lowSpineRot: [0.12, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.18, 0, 0.12],
  hipL: [-0.95, 0, 0.0], kneeL: 1.35, ankleL: 0.35, hipR: [-1.1, 0, 0.0], kneeR: 1.45, ankleR: 0.35,
  shL: [-1.4, 0, 0.1], elL: -1.9, shR: [-0.5, 0, -0.05], elR: -0.9, groundK: 1, shadowScale: 1.7,
};
const lieSide = {
  name: "lie_side", label: "Nằm nghiêng, co gối", kind: "pose", dur: 6, base: LIE_S, contacts: { L: [], R: [] }, expr: "calm", hands: "open",
  keys: [
    { u: 0, pose: { upChestRot: [0.12, 0, 0] } },
    { u: 0.5, pose: { upChestRot: [0.08, 0, 0] } },
  ],
};

// ===================================================================================================================
// 4. Gestures (row 27) — upper-body layers
// ===================================================================================================================
const UP = (o) => ({ ...STAND, ...o });

// pointing at something in front (turn the actor to face it; `look` turns the head)
const point = {
  name: "point", label: "Chỉ tay (lớp thân trên)", kind: "pose", dur: 2.4, mask: "upper", expr: "focused", hands: { R: "point" },
  base: UP({ upChestRot: [0.0, 0.12, 0], headRot: [-0.04, -0.1, 0], ...arms(null, [[-0.18, 0.32, 0.5], [-1, -0.5, 0]]), wristR: [-0.1, 0, 0] }),
  keys: [
    { u: 0, pose: { ...arms(null, [[-0.18, 0.32, 0.5], [-1, -0.5, 0]]) } },
    { u: 0.5, pose: { ...arms(null, [[-0.17, 0.34, 0.51], [-1, -0.5, 0]]) } },
  ],
};

// beckoning: the forearm swings in toward the chest and out again ("come here")
const beckon = {
  name: "beckon", label: "Vẫy gọi lại (lớp thân trên)", kind: "cycle", dur: 0.9, mask: "upper", expr: "focused", hands: [[0, { R: "open" }], [0.28, { R: "grab" }], [0.72, { R: "open" }]],
  base: UP({ upChestRot: [0, 0.06, 0], headRot: [0.02, -0.05, 0], ...arms(null, [[-0.2, 0.06, 0.45], [-1, -0.7, 0]]), wristR: [0, 0, 0.3] }),
  keys: [
    // (the hand opens out, then the wrist folds the curled fingers back toward the chest: "come here")
    // (the right palm is the hand's -x: folding the fingers up toward it is a turn about the hand's z)
    { u: 0, pose: { ...arms(null, [[-0.2, 0.06, 0.45], [-1, -0.7, 0]]), wristR: [0, 0, 0.3] } },
    { u: 0.3, pose: { ...arms(null, [[-0.18, 0.1, 0.34], [-1, -0.7, 0]]), wristR: [0, 0, -0.7] } },
    { u: 0.55, ease: "inOut", pose: { ...arms(null, [[-0.16, 0.14, 0.24], [-1, -0.7, 0]]), wristR: [0, 0, -1.35] } },
  ],
};

// waving: the hand up by the head, the forearm rocking side to side
const wave = {
  name: "wave", label: "Vẫy tay chào (lớp thân trên)", kind: "cycle", dur: 0.7, mask: "upper", expr: "happy", hands: { R: "open" },
  base: UP({ upChestRot: [-0.02, 0, -0.04], ...arms(null, [[-0.36, 0.56, 0.1], [-1, -0.4, 0]]) }),
  keys: [
    { u: 0, pose: { ...arms(null, [[-0.4, 0.54, 0.1], [-1, -0.4, 0]]), wristR: [0, 0, -0.25] } },
    { u: 0.5, ease: "inOut", pose: { ...arms(null, [[-0.24, 0.6, 0.12], [-1, -0.4, 0]]), wristR: [0, 0, 0.25] } },
  ],
};

// yes / no (head layer: `motion.layers: [{ mask: "head", segs: [...] }]`)
const nod = {
  name: "nod", label: "Gật đầu (lớp đầu)", kind: "oneshot", dur: 1.1, mask: "head", base: { headRot: [0, 0, 0] },
  keys: [
    { u: 0, pose: { headRot: [0, 0, 0] } },
    { u: 0.22, ease: "out", pose: { headRot: [0.32, 0, 0] } },
    { u: 0.42, pose: { headRot: [-0.04, 0, 0] } },
    { u: 0.64, ease: "out", pose: { headRot: [0.26, 0, 0] } },
    { u: 1, pose: { headRot: [0.02, 0, 0] } },
  ],
};
const shakeHead = {
  name: "shake_head", label: "Lắc đầu (lớp đầu)", kind: "oneshot", dur: 1.2, mask: "head", base: { headRot: [0, 0, 0] },
  keys: [
    { u: 0, pose: { headRot: [0.06, 0, 0] } },
    { u: 0.2, pose: { headRot: [0.1, 0.36, 0] } },
    { u: 0.42, pose: { headRot: [0.1, -0.36, 0] } },
    { u: 0.64, pose: { headRot: [0.1, 0.28, 0] } },
    { u: 0.84, pose: { headRot: [0.08, -0.14, 0] } },
    { u: 1, pose: { headRot: [0.06, 0, 0] } },
  ],
};

// a hand to the ear (an earpiece, a radio, listening hard)
const handToEar = {
  name: "hand_to_ear", label: "Áp tay lên tai (lớp thân trên)", kind: "pose", dur: 3, mask: "upper", expr: "focused", hands: { L: "cup" },
  base: UP({ upChestRot: [0.04, 0, 0.04], headRot: [0.12, -0.15, -0.1], ...arms([[0.25, 0.37, 0.02], [1, 0.5, -0.4]], null), wristL: [0.1, -2.2, -1] }),
  keys: [
    { u: 0, pose: { headRot: [0.12, -0.15, -0.1] } },
    { u: 0.5, pose: { headRot: [0.16, -0.08, -0.12] } },
  ],
};

// looking far off, the right hand flat over the eyes against the light
const lookFar = {
  name: "look_far", label: "Che mắt nhìn xa (lớp thân trên)", kind: "pose", dur: 3.4, mask: "upper", expr: "focused", hands: { R: "flat" },
  base: UP({ upChestRot: [-0.04, 0, 0], headRot: [-0.1, 0, 0], ...arms(null, [[-0.17, 0.56, 0.31], [-1, -0.2, 0.1]]), wristR: [-0.55, -0.75, 0.5] }),
  keys: [
    { u: 0, pose: { upChestRot: [-0.04, -0.1, 0], headRot: [-0.1, -0.2, 0] } },
    { u: 0.5, ease: "inOut", pose: { upChestRot: [-0.04, 0.1, 0], headRot: [-0.1, 0.2, 0] } },
  ],
};

// a phone: held in the left hand in front of the chest, read (head down), the right forefinger taps — `prop: "phone:L"`
const holdPhone = {
  name: "hold_phone", label: "Xem điện thoại (lớp thân trên)", kind: "pose", dur: 2.4, mask: "upper", expr: "focused", prop: "phone:L",
  hands: { L: "grip", R: "point" },
  base: UP({ upChestRot: [0.16, 0, 0], headRot: [0.62, 0, 0], ...arms([[0.03, 0.17, 0.3], [1, -0.7, 0]], [[-0.03, 0.2, 0.3], [-1, -0.7, 0]]), wristL: [0.9, 0, 0] }),
  keys: [
    { u: 0, pose: { ...arms(null, [[-0.03, 0.2, 0.3], [-1, -0.7, 0]]) } },
    { u: 0.15, pose: { ...arms(null, [[-0.02, 0.18, 0.31], [-1, -0.7, 0]]) } },
    { u: 0.3, pose: { ...arms(null, [[-0.03, 0.205, 0.3], [-1, -0.7, 0]]) } },
    { u: 0.65, pose: { ...arms(null, [[-0.04, 0.18, 0.29], [-1, -0.7, 0]]) } },
    { u: 0.8, pose: { ...arms(null, [[-0.03, 0.205, 0.3], [-1, -0.7, 0]]) } },
  ],
};
// a call: the phone at the right ear
const phoneToEar = {
  name: "phone_to_ear", label: "Nghe điện thoại (lớp thân trên)", kind: "pose", dur: 3.2, mask: "upper", expr: "focused", prop: "phone:R",
  hands: { R: "grip" },
  base: UP({ upChestRot: [0.04, 0, -0.03], headRot: [0.1, 0.12, 0.08], ...arms(null, [[-0.24, 0.35, 0.08], [-1, -0.8, 0.2]]), wristR: [0, -1, -0.7] }),
  keys: [
    { u: 0, pose: { headRot: [0.1, 0.12, 0.08] } },
    { u: 0.5, pose: { headRot: [0.04, 0.24, 0.08] } },
  ],
};

// talking: open hands in front, small beats on the words, one hand then the other
const talk = {
  name: "talk", label: "Nói kèm cử chỉ tay (lớp thân trên)", kind: "cycle", dur: 2.6, mask: "upper", expr: "calm", hands: "open",
  base: UP({ upChestRot: [0.02, 0, 0], ...arms([[0.14, 0.12, 0.3], [1, -0.8, 0]], [[-0.14, 0.12, 0.3], [-1, -0.8, 0]]), wristL: [1, -0.6, 0.6], wristR: [1, 0.6, -0.6] }),
  keys: [
    { u: 0, pose: { ...arms([[0.14, 0.12, 0.3], [1, -0.8, 0]], [[-0.14, 0.12, 0.3], [-1, -0.8, 0]]), upChestRot: [0.02, 0, 0], headRot: [0, 0, 0] } },
    { u: 0.12, ease: "out", pose: { ...arms(null, [[-0.2, 0.2, 0.36], [-1, -0.8, 0]]), headRot: [0.06, -0.06, 0] } },
    { u: 0.3, pose: { ...arms(null, [[-0.15, 0.12, 0.3], [-1, -0.8, 0]]), headRot: [-0.02, 0, 0] } },
    { u: 0.48, ease: "out", pose: { ...arms([[0.22, 0.18, 0.34], [1, -0.8, 0]], null), upChestRot: [0.03, 0.06, 0], headRot: [0.05, 0.1, 0] } },
    { u: 0.66, pose: { ...arms([[0.14, 0.12, 0.3], [1, -0.8, 0]], null) } },
    { u: 0.78, ease: "out", pose: { ...arms([[0.17, 0.18, 0.34], [1, -0.8, 0]], [[-0.17, 0.18, 0.34], [-1, -0.8, 0]]), headRot: [0.07, 0, 0] } },
    { u: 0.92, pose: { ...arms([[0.14, 0.12, 0.3], [1, -0.8, 0]], [[-0.14, 0.12, 0.3], [-1, -0.8, 0]]), upChestRot: [0.02, 0, 0] } },
  ],
};

export const ACTING_CLIPS = [
  standRelaxed, handsOnHips, armsCrossed, waitShift,
  crouch, kneel, kneelTend, pickFloor, reachForward, reachUp,
  sitChair, sitChairDown, sitChairUp, sitFloor, sitFloorDown, sitFloorUp, sitSlump, lieBack, lieSide,
  point, beckon, wave, nod, shakeHead, handToEar, lookFar, holdPhone, phoneToEar, talk,
];
