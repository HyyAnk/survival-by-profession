// Wave 4 two bodies — lifts and carries, drags, help up / embrace / tend, two carry one thing, throw over a rail / slam.
// Roadmap rows 32–36 (2026-12-10). Hand-keyed for this rig (head 45 cm across on a short body).
//
// Two kinds of clip here:
//  - the one who carries / drags / holds: ordinary clips (gaits baked by `bakeGait` with the arms held by `upper`, poses,
//    one-shots). Its arms round the other body are KEYED (in chest space, solved once by `armTo` like acting.js) — never a
//    reach onto the carried body (the carrier must not read its rider: engine/motion-carry.js).
//  - the one who is carried: its pose while it rides (`carried_*`, `dragged_*`, `z_hoisted`, `z_held_struggle`). Its place
//    and turn come from `motion.ride` (engine/motion-carry.js): its PELVIS (or neck / feet) is put on a joint of the
//    carrier, and the clip's own `pelvisRot` is read in that joint's frame turned by the ride's `yaw`.
//
// Chest space (authoring units, height 1): origin at the chest joint, +x = the figure's left, +y up, +z forward; shoulders
// (±0.15, 0.22, 0), neck (0, 0.28, 0), head centre (0, 0.5, 0) — radius 0.215: ANY other body part must stay ~0.31 from it.
//
// The ride numbers that go with each pair (offsets in METRES for a height-1 rig D figure, scale 1.04) are in TWOBODY_RIDES
// below and in docs/h3-architecture.md "Two bodies (wave 4)"; the test stage is pipeline/h3/motion-wave4-pairs.mjs.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig, fkPose } from "../motion-ik.js";
import { qposeFromPose } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { ZOMBIE_STAND as ZSTAND } from "./zombie.js";
import { bakeGait } from "./gait.js";

const D = dimsForRig(null);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** The wrist at `hand` (chest space), the elbow toward `pole` -> { shX, elX } (as acting.js). */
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
/** Arms to hands given in FIGURE space (the root frame: x = its left, y up, z = its front) for the whole `pose`. */
function armsFig(pose, L, R) {
  const F = fkPose(qposeFromPose({ ...STAND, ...pose }), D);
  const inv = F.chestQ.clone().invert();
  const cs = (p) => V(p).sub(F.chestP).applyQuaternion(inv).toArray();
  return arms(L && [cs(L[0]), L[1]], R && [cs(R[0]), R[1]]);
}
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const NONE = { L: [], R: [] };
const HANG = { shL: [0.04, 0, 0.1], elL: -0.18, shR: [0.04, 0, -0.1], elR: -0.18 };

// ===================================================================================================================
// Row 32 — lifts and carries
// ===================================================================================================================
// --- fireman's carry: the load over the RIGHT shoulder, its legs down the carrier's front, its body down the back. The
// carrier's right arm wraps the backs of its thighs; the head leans left, away from the load (the head is 45 cm across:
// the load sits on the OUTER edge of the shoulder, its pelvis ~0.31 from the head's centre).
// Ride: joint "chest", point "pelvis", yaw PI, offset [-0.26, 0.33, 0.04] m (chest space -0.25, 0.32, 0.04).
const FM_ARMS = arms([[0.2, -0.22, 0.12], [1, -0.6, -0.3]], [[-0.09, 0.08, 0.25], [-1, -0.7, 0.1]]);
const FM_UP = { upChestRot: [0.08, 0.05, -0.1], headRot: [-0.1, 0.12, -0.3] };
const FM_STAND = {
  ...STAND, pelvisPos: [0, 0.85, 0], pelvisRot: [0.12, 0, 0.03], lowSpineRot: [0.12, 0, -0.04], ...FM_UP,
  hipL: [-0.14, 0, 0.09], kneeL: 0.3, ankleL: -0.14, hipR: [0.08, 0, -0.09], kneeR: 0.26, ankleR: -0.3, ...FM_ARMS,
};
const firemanCarry = {
  name: "fireman_carry", label: "Vác người trên vai (đứng)", kind: "pose", stand: true, dur: 3.6, base: FM_STAND, contacts: BOTH, expr: "grim", hands: { L: "open", R: "grip" },
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.85, 0], ...FM_UP } },
    { u: 0.5, pose: { pelvisPos: [0.008, 0.845, 0], upChestRot: [0.1, 0.02, -0.1], headRot: [-0.12, 0.25, -0.28] } },
  ],
};
const firemanWalk = bakeGait({
  name: "fireman_walk", label: "Vác người trên vai (đi)", period: 1.2, stride: 1.0, duty: 0.64, stepH: 0.06, stepW: 0.1, toeOut: 0.12,
  pelvisH: 0.83, bob: 0.016, sway: 0.03, pelvisYaw: 0.06, pelvisRoll: 0.03, lean: 0.24, chestYaw: 0.04,
  armBias: 0, armSwing: 0.22, elbow: 0.35, elbowSwing: 0.2, armOut: 0.16, heelStrike: 0.2, toeOff: 0.45,
  expr: "grim", hands: { L: "open", R: "grip" },
  upper: (ph, { twist, roll }) => ({ ...armTo("R", [-0.09, 0.08, 0.25], [-1, -0.7, 0.1]), upChestRot: [0.14, twist, -0.1 - roll * 0.35], headRot: [-0.18, 0.12, -0.3] }),
});
// the lift — a real hand-off (3.4 s; the one on the floor plays `carried_lift` from the same t0): down on the right knee in
// front of one who sits slumped on the floor facing it (`limp_sit`, its feet ~0.45 m in front), leaning in, both hands on
// its wrists (u .2 — the stage holds its wrists in them); the pull: it comes up off the floor, bent over, its belly into the
// carrier's right shoulder (u .36–.46); the right arm goes round the backs of its thighs, the left hand on its waist; the
// ride fades in over u .46–.54 (≤ 0.3 s) while it hangs draped there (its feet still on the floor), then up with the legs.
// Events: grab .2, drape .46, heave .56, up .86.
// the kneeling right leg: knee on the floor, the shin FLAT behind it (the knee bend = 90° minus the thigh's lean back,
// which is the pelvis pitch + the hip angle), the instep down; the front (left) knee over its foot, not splayed
const kneelR = (pelvisPitch) => ({ hipR: [0.2, 0.05, -0.06], kneeR: Math.round((1.5 - pelvisPitch - 0.2) * 1000) / 1000, ankleR: 0.95 });
const KNEEL_R = {
  pelvisPos: [0, 0.47, -0.06], pelvisRot: [0.24, 0.1, -0.04], lowSpineRot: [0.16, 0.14, -0.12], upChestRot: [0.08, 0.16, -0.16], headRot: [-0.3, 0.3, -0.2],
  hipL: [-1.28, -0.12, 0.1], kneeL: 1.55, ankleL: -0.1, ...kneelR(0.24),
};
// the carrier's chest pitch at the hand-off = the ride's `rot` (TWOBODY_RIDES.fireman), so the draped body does not turn
// when the ride takes it: pelvis 0.2 + low spine 0.12 + chest 0.08
const FM_RIDE_LEAN = 0.4;
const KNEEL_GRAB = { ...KNEEL_R, pelvisPos: [0, 0.47, -0.05], pelvisRot: [0.3, 0.05, -0.02], lowSpineRot: [0.2, 0.06, -0.04], upChestRot: [0.1, 0.06, 0], headRot: [-0.3, 0.1, 0], ...kneelR(0.3) };
const KNEEL_PULL = { ...KNEEL_R, pelvisPos: [0, 0.47, -0.08], pelvisRot: [0.2, 0.05, -0.02], lowSpineRot: [0.12, 0.06, -0.04], upChestRot: [0.06, 0.04, 0], headRot: [-0.3, 0.15, -0.1], ...kneelR(0.2) };
const KNEEL_DUCK = { ...KNEEL_R, pelvisPos: [0, 0.48, -0.05], pelvisRot: [0.2, 0.1, 0.04], lowSpineRot: [0.12, 0.08, 0.04], upChestRot: [0.08, 0.06, 0.02], headRot: [-0.1, 0.35, -0.34], ...kneelR(0.2) };
// hands in figure space (x = its left, z = its front): on the wrists of the one sitting ~0.45 m in front (its middle at
// x -0.2), pulling them in and up, then the left hand on its waist and the right arm round the backs of its thighs
const FM_GRAB = armsFig(KNEEL_GRAB, [[-0.14, 0.42, 0.48], [1, -0.5, 0]], [[-0.42, 0.42, 0.48], [-1, -0.5, 0]]);
const FM_PULL = armsFig(KNEEL_PULL, [[0.0, 0.55, 0.3], [1, -0.4, 0]], [[-0.16, 0.55, 0.26], [-1, -0.4, 0]]);
const FM_DUCK = { ...armsFig(KNEEL_DUCK, [[-0.05, 0.86, 0.36], [1, -0.6, 0]], null), ...arms(null, [[-0.09, 0.08, 0.25], [-1, -0.7, 0.1]]) };
const FM_HEAVE = { ...KNEEL_DUCK, pelvisPos: [0, 0.6, -0.02], kneeL: 1.2, kneeR: 1.3, ...FM_ARMS };
const firemanLift = {
  name: "fireman_lift", label: "Nhấc người lên vai (quỳ, kéo cổ tay, vai đỡ bụng, đứng dậy)", kind: "oneshot", dur: 3.4, base: STAND, then: "fireman_carry",
  contacts: { L: [[0, 0.04], [0.18, 1]], R: [[0, 0.1], [0.86, 1]] }, expr: "grim", hands: [[0, "open"], [0.17, "grip"]],
  events: [{ u: 0.2, name: "grab" }, { u: 0.46, name: "drape" }, { u: 0.56, name: "heave" }, { u: 0.86, name: "up" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.2, ease: "inOut", pose: { ...KNEEL_GRAB, ...FM_GRAB } },
    { u: 0.25, pose: { ...KNEEL_GRAB, ...FM_GRAB } },
    { u: 0.36, ease: "inOut", pose: { ...KNEEL_PULL, ...FM_PULL } },
    { u: 0.46, ease: "inOut", pose: { ...KNEEL_DUCK, ...FM_DUCK } },
    { u: 0.55, pose: { ...KNEEL_DUCK, ...FM_DUCK } },
    { u: 0.68, ease: "inOut", pose: { ...FM_HEAVE } },
    { u: 0.86, ease: "inOut", pose: { ...FM_STAND, pelvisPos: [0, 0.82, -0.02], kneeL: 0.5, kneeR: 0.45 } },
    { u: 1, pose: { ...FM_STAND } },
  ],
};
// the set-down, the lift in reverse (3.4 s; the load plays `carried_set_down` from the same t0): down on the right knee,
// the load's feet come to the floor (draped, u .42), the ride fades out over the 0.28 s before u .56 (event `release`), the hands go to its
// wrists and let it down onto its seat, then up again
const firemanSetDown = {
  name: "fireman_set_down", label: "Đặt người xuống từ vai (quỳ, chân chạm đất, đỡ cổ tay cho ngồi)", kind: "oneshot", dur: 3.4, base: FM_STAND,
  contacts: { L: [[0, 0.05], [0.18, 1]], R: [[0, 0.1], [0.92, 1]] }, expr: "grim", hands: [[0, "grip"], [0.84, "open"]],
  events: [{ u: 0.26, name: "lower" }, { u: 0.56, name: "release" }],
  keys: [
    { u: 0, pose: { ...FM_STAND } },
    // (down to the knee slowly, ~0.9 s, with the body still on the shoulder)
    { u: 0.26, ease: "inOut", pose: { ...FM_HEAVE } },
    { u: 0.42, ease: "inOut", pose: { ...KNEEL_DUCK, ...FM_DUCK } },
    { u: 0.56, pose: { ...KNEEL_DUCK, ...FM_DUCK } },
    { u: 0.67, ease: "inOut", pose: { ...KNEEL_PULL, ...FM_PULL } },
    { u: 0.79, ease: "inOut", pose: { ...KNEEL_GRAB, ...FM_GRAB } },
    { u: 0.95, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.84, -0.02], ...HANG } },
    { u: 1, pose: { ...STAND } },
  ],
};
// the one over the shoulder: folded over it belly-down, legs down the front, body and arms hanging down the back, limp
const CARRIED_FM = {
  pelvisPos: [0, 0.865, 0], pelvisRot: [1.72 - FM_RIDE_LEAN, 0.1, 0], // (read in the chest frame turned by the ride's `rot`) lowSpineRot: [0.42, 0, -0.28], upChestRot: [0.38, 0.1, -0.25], headRot: [0.45, 0.35, 0.1],
  hipL: [-1.3, 0.04, 0.1], kneeL: 0.42, ankleL: 0.35, hipR: [-1.36, -0.04, -0.06], kneeR: 0.3, ankleR: 0.4,
  shL: [-2.45, 0, 0.22], elL: -0.25, shR: [-2.55, 0, -0.18], elR: -0.35, wristL: [0, 0, 0.2], wristR: [0, 0, -0.2], groundK: 0,
};
const carriedShoulder = {
  name: "carried_shoulder", label: "Bị vác trên vai (mềm người)", kind: "pose", dur: 2.4, base: CARRIED_FM, contacts: NONE, expr: "blink", hands: "open",
  keys: [
    { u: 0, pose: { shL: [-2.45, 0, 0.22], shR: [-2.55, 0, -0.18], headRot: [0.45, 0.35, 0.1] } },
    { u: 0.5, pose: { shL: [-2.55, 0.05, 0.16], shR: [-2.45, -0.05, -0.24], headRot: [0.5, 0.3, 0.14] } },
  ],
};
// limp on the floor, sitting slumped forward over its knees and to its left (before a fireman's lift / after the set-down)
const LIMP_SIT = {
  pelvisPos: [0, 0.19, -0.5], pelvisRot: [0.05, 0, 0], lowSpineRot: [0.38, 0, -0.14], upChestRot: [0.3, 0.06, -0.12], headRot: [0.55, 0.25, 0.15],
  hipL: [-1.95, -0.14, 0.22], kneeL: 1.4, ankleL: 0.3, hipR: [-1.85, 0.12, -0.2], kneeR: 1.2, ankleR: 0.35,
  shL: [-0.3, 0, 0.18], elL: -0.35, shR: [-0.25, 0, -0.2], elR: -0.3, groundK: 1, shadowScale: 1.3,
};
const limpSit = {
  name: "limp_sit", label: "Ngồi gục dưới sàn (bất tỉnh)", kind: "pose", dur: 5, base: LIMP_SIT, contacts: NONE, expr: "blink", hands: "open",
  keys: [{ u: 0, pose: { upChestRot: [0.3, 0.06, -0.12] } }, { u: 0.5, pose: { upChestRot: [0.33, 0.06, -0.12] } }],
};
// pulled half up by the wrists (its knees under it, the seat off the floor) and draped: up off the floor, bent over at the
// hips into the carrier's right shoulder, the feet still on the floor, the body hanging over the shoulder down its back.
// (Its own +z = toward the carrier.) DRAPED's pelvisRot is the same in the world as on the ride (the ride's `rot` = the
// carrier's chest pitch at the hand-off), so the ride takes it without a turn.
const PULLED = {
  pelvisPos: [0, 0.54, -0.18], pelvisRot: [0.5, 0, 0.05], lowSpineRot: [0.35, 0, -0.3], upChestRot: [0.25, 0.05, -0.3], headRot: [0.3, 0.2, -0.2],
  hipL: [-1.6, -0.1, 0.12], kneeL: 1.5, ankleL: -0.3, hipR: [-1.6, 0.1, -0.12], kneeR: 1.5, ankleR: -0.3,
  shL: [-1.3, 0, 0.12], elL: -0.1, shR: [-1.3, 0, -0.12], elR: -0.1, groundK: 0,
};
const DRAPED = {
  pelvisPos: [0, 0.83, 0.1], pelvisRot: [0.95, 0, 0.08], lowSpineRot: [0.5, 0, -0.3], upChestRot: [0.35, 0.05, -0.3], headRot: [0.4, 0.3, -0.1],
  hipL: [-1.0, 0.04, 0.08], kneeL: 0.25, ankleL: 0.1, hipR: [-1.05, -0.04, -0.06], kneeR: 0.2, ankleR: 0.1,
  shL: [-1.75, 0, 0.2], elL: -0.3, shR: [-1.8, 0, -0.2], elR: -0.3, wristL: [0, 0, 0.2], wristR: [0, 0, -0.2], groundK: 0,
};
// (its wrists held out to the carrier's hands, the slump less deep so the carrier's arms pass beside its head)
const SIT_HELD = { lowSpineRot: [0.22, 0, -0.1], upChestRot: [0.12, 0.04, -0.1], headRot: [0.55, 0.2, 0.15], shL: [-0.75, 0, 0.1], elL: -0.1, shR: [-0.75, 0, -0.1], elR: -0.1 };
const carriedLift = {
  name: "carried_lift", label: "Bị kéo dậy, gục lên vai rồi bị vác lên", kind: "oneshot", dur: 3.4, base: LIMP_SIT, then: "carried_shoulder", contacts: NONE, expr: "blink", hands: "open",
  keys: [
    { u: 0, pose: { ...LIMP_SIT } },
    { u: 0.18, ease: "inOut", pose: { ...LIMP_SIT, ...SIT_HELD } },
    { u: 0.25, pose: { ...LIMP_SIT, ...SIT_HELD } },
    { u: 0.36, ease: "inOut", pose: { ...PULLED } },
    { u: 0.46, ease: "inOut", pose: { ...DRAPED } },
    { u: 0.56, pose: { ...DRAPED } },
    { u: 0.86, ease: "inOut", pose: { ...CARRIED_FM } },
    { u: 1, pose: { ...CARRIED_FM } },
  ],
};
const carriedSetDown = {
  name: "carried_set_down", label: "Được đặt xuống từ vai, ngồi gục", kind: "oneshot", dur: 3.4, base: CARRIED_FM, then: "limp_sit", contacts: NONE, expr: "blink", hands: "open",
  keys: [
    { u: 0, pose: { ...CARRIED_FM } },
    { u: 0.26, ease: "inOut", pose: { ...CARRIED_FM } },
    { u: 0.42, ease: "inOut", pose: { ...DRAPED } },
    { u: 0.56, pose: { ...DRAPED } },
    { u: 0.68, ease: "inOut", pose: { ...PULLED } },
    { u: 0.82, ease: "inOut", pose: { ...LIMP_SIT, ...SIT_HELD } },
    { u: 0.92, pose: { ...LIMP_SIT, ...SIT_HELD } },
    { u: 1, ease: "inOut", pose: { ...LIMP_SIT } },
  ],
};

// --- cradle: the body across both forearms in front, its back on the left arm, its knees over the right, the seat
// sagging between them; the carrier leans back a little against the weight. The upper arms hang, the forearms run forward.
// Ride: joint "chest", point "pelvis", yaw -PI/2 (its head to the carrier's left), offset [0.16, -0.12, 0.3] m.
const CR_ARMS = arms([[0.2, -0.07, 0.27], [1, -0.9, -0.3]], [[-0.2, -0.07, 0.27], [-1, -0.9, -0.3]]);
const CR_STAND = {
  ...STAND, pelvisPos: [0, 0.855, 0.02], pelvisRot: [-0.04, 0, 0], lowSpineRot: [-0.06, 0, 0], upChestRot: [-0.02, 0, 0], headRot: [0.3, 0.25, 0],
  ...CR_ARMS, wristL: [0, 0, -0.3], wristR: [0, 0, 0.3],
};
const cradleCarry = {
  name: "cradle_carry", label: "Bế ngang trên hai tay (đứng)", kind: "pose", stand: true, dur: 3.4, base: CR_STAND, contacts: BOTH, expr: "sad", hands: "open",
  keys: [{ u: 0, pose: { headRot: [0.3, 0.25, 0] } }, { u: 0.5, pose: { headRot: [0.36, 0.15, 0] } }],
};
const cradleWalk = bakeGait({
  name: "cradle_walk", label: "Bế ngang trên hai tay (đi)", period: 1.12, stride: 1.0, duty: 0.62, stepH: 0.06, stepW: 0.1, toeOut: 0.12,
  pelvisH: 0.835, bob: 0.014, sway: 0.028, pelvisYaw: 0.05, pelvisRoll: 0.03, lean: -0.08, chestYaw: 0.03,
  armBias: 0, armSwing: 0, elbow: 1.5, armOut: 0.1, heelStrike: 0.2, toeOff: 0.45, expr: "sad", hands: "open",
  upper: (ph, { twist }) => ({ ...CR_ARMS, wristL: [0, 0, -0.3], wristR: [0, 0, 0.3], lowSpineRot: [-0.06, twist * 0.5, 0], upChestRot: [-0.02, twist * 0.5, 0], headRot: [0.32, 0.2, 0] }),
});
// the one in the arms: half sitting in the air, reclined, its knees up over the right forearm and the shins hanging,
// the head rolled toward the carrier's chest, one arm over its belly, the other hanging
const CARRIED_CR = {
  pelvisPos: [0, 0.865, 0], pelvisRot: [-1.0, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.15, -0.55, 0],
  hipL: [-0.92, 0.04, 0.1], kneeL: 1.75, ankleL: 0.35, hipR: [-0.86, -0.04, -0.1], kneeR: 1.65, ankleR: 0.4,
  shL: [0.75, 0, 0.18], elL: -0.25, shR: [-0.55, 0, -0.42], elR: -1.6, wristR: [0, 0, 0.3], groundK: 0,
};
const carriedCradle = {
  name: "carried_cradle", label: "Được bế ngang (mềm người)", kind: "pose", dur: 2.6, base: CARRIED_CR, contacts: NONE, expr: "blink", hands: "open",
  keys: [{ u: 0, pose: { shL: [0.75, 0, 0.18], headRot: [0.15, -0.55, 0] } }, { u: 0.5, pose: { shL: [0.65, 0.05, 0.22], headRot: [0.2, -0.5, 0.05] } }],
};

// --- piggyback: the carrier bent forward, the hands behind it under the rider's thighs; the rider's chest on its back,
// the legs round its waist, the arms over its shoulders. The rider's head leans out to the carrier's LEFT (two heads 45 cm
// across cannot be one behind the other). Ride: joint "chest", point "pelvis", yaw 0, offset [0.08, -0.34, -0.27] m.
// (the hands hooked under the rider's knees — the rider sits out to the carrier's left, so the hands do too)
const PB_ARMS = arms([[0.337, -0.29, 0.0], [1, 0.2, -0.6]], [[-0.202, -0.29, 0.0], [-1, 0.2, -0.6]]);
const PB_STAND = {
  ...STAND, pelvisPos: [0, 0.84, -0.03], pelvisRot: [0.22, 0, 0], lowSpineRot: [0.16, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.3, 0, 0],
  ...PB_ARMS, hipL: [-0.2, 0, 0.09], kneeL: 0.36, hipR: [0.02, 0, -0.09], kneeR: 0.3,
};
const piggyback = {
  name: "piggyback", label: "Cõng trên lưng (đứng)", kind: "pose", stand: true, dur: 3.4, base: PB_STAND, contacts: BOTH, expr: "grim", hands: "grip",
  keys: [{ u: 0, pose: { headRot: [-0.3, 0, 0] } }, { u: 0.5, pose: { headRot: [-0.28, 0.2, 0] } }],
};
const piggybackWalk = bakeGait({
  name: "piggyback_walk", label: "Cõng trên lưng (đi)", period: 1.14, stride: 1.05, duty: 0.63, stepH: 0.065, stepW: 0.1, toeOut: 0.12,
  pelvisH: 0.825, bob: 0.016, sway: 0.026, pelvisYaw: 0.06, pelvisRoll: 0.03, lean: 0.42, chestYaw: 0.04,
  armBias: 0, armSwing: 0, elbow: 0.3, armOut: 0.1, heelStrike: 0.22, toeOff: 0.45, expr: "grim", hands: "grip",
  upper: (ph, { twist }) => ({ ...PB_ARMS, headRot: [-0.42, 0.05, 0], upChestRot: [0.1, twist * 0.6, 0] }),
});
// the rider: legs round the waist (thighs forward and out, shins down), chest on the back, head out to the left, arms over
// the shoulders (hold contacts put the hands on the carrier's chest)
const PB_RIDE = {
  pelvisPos: [0, 0.865, 0], pelvisRot: [0.18, 0, 0], lowSpineRot: [0.08, 0, -0.22], upChestRot: [0.02, -0.05, -0.36], headRot: [0.05, 0.3, 0.2],
  hipL: [-1.85, -0.3, 0.62], kneeL: 1.55, ankleL: 0.3, hipR: [-1.85, 0.3, -0.62], kneeR: 1.55, ankleR: 0.3,
  ...arms([[-0.007, 0.352, 0.366], [-0.1, 0.18, 0.07]], [[-0.187, 0.406, 0.362], [-0.04, 0.23, 0.01]]), groundK: 0,
};
const piggybackRide = {
  name: "piggyback_ride", label: "Được cõng (ôm vai)", kind: "pose", dur: 2.8, base: PB_RIDE, contacts: NONE, expr: "sad", hands: "grip",
  keys: [{ u: 0, pose: { headRot: [0.05, 0.3, 0.2] } }, { u: 0.5, pose: { headRot: [0.1, 0.4, 0.22] } }],
};

// ===================================================================================================================
// Row 33 — drags
// ===================================================================================================================
// --- by the collar: walking BACKWARD, bent at the HIPS (legs near straight, the collar well out in front of its knees), both hands at the collar of the one on its back in front of it.
// Ride (the dragged one): joint "hands", point "neck", yaw 0 (its head toward the dragger), at [0, 1.3], ground: true.
const DC_ARMS = arms([[0.29, 0.42, 0.48], [1, 0, 0]], [[-0.29, 0.42, 0.48], [-1, 0, 0]]);
const dragCollar = bakeGait({
  name: "drag_collar", label: "Kéo cổ áo, đi lùi (hai tay)", period: 1.15, stride: 0.66, backward: true, duty: 0.66, stepH: 0.055, stepW: 0.12, toeOut: 0.14,
  pelvisH: 0.8, pelvisZ: -0.1, bob: 0.012, sway: 0.025, pelvisYaw: 0.05, pelvisRoll: 0.035, lean: 1.3, chestYaw: 0.04,
  armBias: 0, armSwing: 0, elbow: 0.3, armOut: 0.1, heelStrike: 0.05, toeOff: 0.3, heelOff: 0.7, expr: "grim", hands: "grip",
  upper: (ph, { twist, c1 }) => ({ ...DC_ARMS, upChestRot: [0.1 + 0.03 * c1, twist * 0.5, 0], headRot: [-0.75, 0, 0] }),
});
// one hand at the collar, the other arm out for balance (the right hand pulls, behind the body's line)
const dragCollar1h = bakeGait({
  name: "drag_collar_1h", label: "Kéo cổ áo, đi lùi (một tay)", period: 1.1, stride: 0.66, backward: true, duty: 0.65, stepH: 0.055, stepW: 0.12, toeOut: 0.14,
  pelvisH: 0.8, pelvisZ: -0.1, bob: 0.012, sway: 0.025, pelvisYaw: 0.06, pelvisRoll: 0.035, lean: 1.3, chestYaw: 0.05,
  armBias: 0, armSwing: 0, elbow: 0.3, armOut: 0.1, heelStrike: 0.05, toeOff: 0.3, heelOff: 0.7, expr: "grim", hands: { L: "open", R: "grip" },
  upper: (ph, { twist, c1 }) => ({ ...arms([[0.22, -0.17, 0.27], [1, 0.3, -0.3]], [[-0.26, 0.42, 0.48], [-1, 0, 0]]), upChestRot: [0.1, twist * 0.5 - 0.15, -0.06], headRot: [-0.7, 0.15, 0] }),
});
// the dragged one: on its back, shoulders lifted by the collar, legs straight, the heels on the ground, the arms limp,
// trailing along its sides on the floor, the head hanging back under the collar (its centre below the hands, clear of the
// dragger's forearms and knees)
const DRAGGED_C = {
  pelvisPos: [0, 0.1, 0], pelvisRot: [-1.3, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-1.2, 0.05, 0], headRot: [-0.3, 0.3, 0.3],
  hipL: [-0.3, 0, 0.1], kneeL: 0.12, ankleL: 0.45, hipR: [-0.25, 0, -0.1], kneeR: 0.2, ankleR: 0.4,
  shL: [1.1, 0, 0.3], elL: -0.2, shR: [1.1, 0, -0.35], elR: -0.25, groundK: 0, shadowScale: 1.7,
};
const draggedCollar = {
  name: "dragged_collar", label: "Bị kéo cổ áo (nằm ngửa)", kind: "pose", dur: 2.2, base: DRAGGED_C, contacts: NONE, expr: "blink", hands: "open",
  keys: [{ u: 0, pose: { headRot: [-0.3, 0.3, 0.3] } }, { u: 0.5, pose: { headRot: [-0.25, 0.38, 0.35] } }],
};
// --- by the ankles: both ankles held at the hips, walking forward with the body behind (`drag_ankles`) or backward
// facing it (`drag_ankles_back`). Ride: joint "hands", point "feet", ground: true — forward: yaw 0, at [0, -1.0];
// backward: yaw PI, at [0, 1.0].
const DA_FWD = arms([[0.2, -0.3, -0.06], [1, 0, -0.4]], [[-0.2, -0.3, -0.06], [-1, 0, -0.4]]);
const dragAnkles = bakeGait({
  name: "drag_ankles", label: "Kéo cổ chân, đi tới (người phía sau)", period: 1.1, stride: 0.72, duty: 0.64, stepH: 0.06, stepW: 0.11, toeOut: 0.12,
  pelvisH: 0.8, bob: 0.014, sway: 0.028, pelvisYaw: 0.05, pelvisRoll: 0.035, lean: 0.38, chestYaw: 0.04,
  armBias: 0, armSwing: 0, elbow: 0.3, armOut: 0.1, heelStrike: 0.18, toeOff: 0.5, expr: "grim", hands: "grip",
  upper: (ph, { twist }) => ({ ...DA_FWD, upChestRot: [0.08, twist * 0.5, 0], headRot: [-0.35, 0, 0] }),
});
const DA_BACK = arms([[0.12, -0.32, 0.3], [1, -0.3, -0.3]], [[-0.12, -0.32, 0.3], [-1, -0.3, -0.3]]);
const dragAnklesBack = bakeGait({
  name: "drag_ankles_back", label: "Kéo cổ chân, đi lùi (nhìn người)", period: 1.12, stride: 0.66, backward: true, duty: 0.66, stepH: 0.055, stepW: 0.12, toeOut: 0.14,
  pelvisH: 0.79, pelvisZ: -0.05, bob: 0.012, sway: 0.025, pelvisYaw: 0.05, pelvisRoll: 0.035, lean: 0.3, chestYaw: 0.04,
  armBias: 0, armSwing: 0, elbow: 0.3, armOut: 0.1, heelStrike: 0.05, toeOff: 0.3, heelOff: 0.7, expr: "grim", hands: "grip",
  upper: (ph, { twist }) => ({ ...DA_BACK, upChestRot: [0.08, twist * 0.5, 0], headRot: [-0.3, 0, 0] }),
});
// the one dragged by the ankles: on its back, the legs raised straight to the hands, the arms trailing over its head
const DRAGGED_A = {
  pelvisPos: [0, 0.1, 0], pelvisRot: [-1.57, 0, 0], lowSpineRot: [0.0, 0, 0], upChestRot: [-0.04, 0, 0], headRot: [-0.2, 0.25, 0],
  hipL: [-0.46, 0, 0.08], kneeL: 0.08, ankleL: 0.3, hipR: [-0.46, 0, -0.08], kneeR: 0.12, ankleR: 0.3,
  shL: [0, 0, 2.75], elL: -0.15, shR: [0, 0, -2.75], elR: -0.2, groundK: 0, shadowScale: 1.7, // (overhead, swept round the side on the floor: the let-go blends them back along the floor, not up into a V)
};
const draggedAnkles = {
  name: "dragged_ankles", label: "Bị kéo cổ chân (nằm ngửa)", kind: "pose", dur: 2.2, base: DRAGGED_A, contacts: NONE, expr: "blink", hands: "open",
  keys: [{ u: 0, pose: { headRot: [-0.2, 0.25, 0] } }, { u: 0.5, pose: { headRot: [-0.15, 0.32, 0.05] } }],
};

// ===================================================================================================================
// Row 34 — help up, embrace, tend
// ===================================================================================================================
// --- help up: the helper stands ~0.95 m from the root (the FEET) of one who sits on the floor facing it (`sit_floor`).
// Both clips run together (same dur, same t0): the right hands meet at u 0.18 (event `grip`, held to u 0.3 before the pull; a `hold` contact by the helper
// on the sitter's handR makes the meeting exact), the helper leans back and pulls, the sitter comes up over its feet.
const HU_BEND = {
  ...STAND, pelvisPos: [0, 0.8, -0.06], pelvisRot: [0.45, 0, 0], lowSpineRot: [0.28, 0.12, 0], upChestRot: [0.16, 0.12, 0], headRot: [-0.4, -0.1, 0],
  hipL: [-0.5, 0, 0.08], kneeL: 0.55, ankleL: -0.1, hipR: [-0.28, 0, -0.08], kneeR: 0.5, ankleR: -0.28,
};
const helpUp = {
  name: "help_up", label: "Kéo người khác đứng dậy", kind: "oneshot", dur: 2.3, base: STAND, contacts: { L: [[0, 0.32], [0.54, 1]], R: [[0, 0.4], [0.66, 1]] }, expr: "focused",
  // (the pull: a step back as the weight goes back)
  root: [{ u: 0, z: 0 }, { u: 0.3, z: 0 }, { u: 0.64, z: -0.32, ease: "inOut" }, { u: 1, z: -0.32 }],
  hands: [[0, "open"], [0.18, "grip"], [0.86, "open"]], events: [{ u: 0.18, name: "grip" }, { u: 0.5, name: "pull" }, { u: 0.84, name: "let_go" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.16, ease: "inOut", pose: { ...HU_BEND, ...arms([[0.22, -0.3, 0.12], [1, -0.3, -0.3]], [[0.03, 0.18, 0.48], [-1, -0.4, 0]]) } },
    { u: 0.3, pose: { ...HU_BEND, ...arms([[0.22, -0.3, 0.12], [1, -0.3, -0.3]], [[0.03, 0.16, 0.49], [-1, -0.4, 0]]) } },
    // the pull: the weight goes back, the arm draws in, the back straightens
    { u: 0.62, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.83, -0.1], pelvisRot: [0.02, 0, 0], lowSpineRot: [-0.08, 0.1, 0], upChestRot: [-0.04, 0.1, 0], headRot: [0.05, -0.05, 0],
      hipL: [-0.32, 0, 0.08], kneeL: 0.45, hipR: [0.1, 0, -0.08], kneeR: 0.3, ...arms([[0.22, -0.26, 0.0], [1, -0.3, -0.3]], [[0.0, -0.12, 0.38], [-1, -0.5, 0]]) } },
    { u: 0.84, ease: "inOut", pose: { ...STAND, ...arms([[0.2, -0.32, 0.04], [1, -0.3, -0.3]], [[-0.02, -0.1, 0.36], [-1, -0.5, 0]]) } },
    { u: 1, pose: { ...STAND } },
  ],
};
const HU_FLOOR = {
  pelvisPos: [0, 0.19, -0.55], pelvisRot: [-0.22, 0, 0], lowSpineRot: [0.24, 0, 0], upChestRot: [0.18, 0, 0], headRot: [-0.2, 0, 0],
  hipL: [-2.14, -0.14, 0.2], kneeL: 1.85, ankleL: 0.5, hipR: [-2.14, 0.14, -0.2], kneeR: 1.85, ankleR: 0.5, groundK: 1, shadowScale: 1.3,
};
const HU_SQUAT = {
  pelvisPos: [0, 0.44, -0.18], pelvisRot: [0.38, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.02, 0, 0], headRot: [-0.35, 0, 0],
  hipL: [-1.85, -0.12, 0.2], kneeL: 2.3, ankleL: -0.5, hipR: [-1.85, 0.12, -0.2], kneeR: 2.3, ankleR: -0.5, groundK: 0, shadowScale: 1.1,
};
const helpedUp = {
  name: "helped_up", label: "Được kéo đứng dậy (từ ngồi bệt)", kind: "oneshot", dur: 2.3, base: HU_FLOOR, contacts: { L: [[0.42, 1]], R: [[0.42, 1]] }, expr: "sad",
  hands: [[0, "open"], [0.18, "grip"], [0.86, "open"]], events: [{ u: 0.18, name: "grip" }, { u: 0.45, name: "on_feet" }],
  keys: [
    { u: 0, pose: { ...HU_FLOOR, ...arms([[0.14, -0.14, 0.3], [1, -0.5, 0]], [[-0.14, -0.14, 0.3], [-1, -0.5, 0]]) } },
    // the right hand up to the helper's (across to its left — a handshake grip), the left hand back on the floor
    { u: 0.16, ease: "inOut", pose: { ...HU_FLOOR, lowSpineRot: [0.3, -0.1, 0], upChestRot: [0.2, -0.1, 0], ...arms([[0.24, -0.42, -0.14], [1, 0, 0.5]], [[0.04, 0.14, 0.44], [-1, -0.4, 0]]) } },
    { u: 0.3, pose: { ...HU_FLOOR, lowSpineRot: [0.32, -0.1, 0], upChestRot: [0.2, -0.1, 0], ...arms([[0.24, -0.42, -0.14], [1, 0, 0.5]], [[0.04, 0.14, 0.45], [-1, -0.4, 0]]) } },
    // pulled forward over its feet into a squat, then up
    { u: 0.46, ease: "inOut", pose: { ...HU_SQUAT, ...arms([[0.2, -0.3, 0.2], [1, -0.4, 0]], [[0.02, 0.06, 0.46], [-1, -0.4, 0]]) } },
    { u: 0.8, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.84, 0.02], pelvisRot: [0.12, 0, 0], ...arms([[0.18, -0.3, 0.06], [1, -0.3, -0.3]], [[0.0, -0.08, 0.38], [-1, -0.5, 0]]), groundK: 0, shadowScale: 1 } },
    { u: 1, pose: { ...STAND, groundK: 0, shadowScale: 1 } },
  ],
};

// --- embrace: two facing each other, ~0.36 m root to root, the same clip for both. Each leans its upper body to its OWN
// left, so the two heads (45 cm across) pass beside each other; the left arm high over the other's right shoulder, the
// right arm round its waist (with `hold` contacts on the other's back); the feet staggered (right foot forward).
const EMB = {
  ...STAND, pelvisPos: [0.02, 0.86, -0.02], pelvisRot: [0.02, 0.1, 0.05], lowSpineRot: [0.06, 0.08, -0.16], upChestRot: [0.02, 0.1, -0.2], headRot: [0.1, 0.55, -0.12],
  hipL: [0.12, 0.1, 0.12], kneeL: 0.22, ankleL: -0.25, hipR: [-0.24, -0.06, -0.08], kneeR: 0.3, ankleR: -0.1,
  ...arms([[-0.02, 0.18, 0.4], [1, 0.4, -0.2]], [[-0.24, -0.22, 0.34], [-1, -0.3, -0.2]]),
};
const embrace = {
  name: "embrace", label: "Ôm nhau", kind: "pose", stand: true, dur: 3.2, base: EMB, contacts: BOTH, expr: "sad", hands: "open",
  keys: [
    { u: 0, pose: { pelvisPos: [0.02, 0.86, -0.02], upChestRot: [0.02, 0.1, -0.2], headRot: [0.1, 0.55, -0.12] } },
    { u: 0.5, ease: "inOut", pose: { pelvisPos: [0.025, 0.855, -0.015], upChestRot: [0.04, 0.13, -0.21], headRot: [0.14, 0.6, -0.14] } },
  ],
};

// --- tend: kneeling on both knees beside one who lies on its back, leaning over it, both hands pressed on the wound
// (one over the other), a press every cycle, the head turning from the wound to the face and back. Stage: the knees
// ~0.3 m from the patient's centre line, facing it; `hold` contacts put the hands exactly on the wound.
// (`kneel_help_mocap` stays as a loose alternative: captured, but its hands are not on anything)
const TEND_K = {
  pelvisPos: [0, 0.46, -0.04], pelvisRot: [0.4, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.22, 0, 0], headRot: [0.2, 0, 0],
  hipL: [-0.55, -0.06, 0.12], kneeL: 1.75, ankleL: 0.7, hipR: [-0.55, 0.06, -0.12], kneeR: 1.75, ankleR: 0.7,
};
const tendArms = (d = 0) => arms([[0.05, -0.3 - d, 0.3 + d * 0.5], [1, -0.4, 0.1]], [[-0.04, -0.27 - d, 0.33 + d * 0.5], [-1, -0.4, 0.1]]);
const tend = {
  name: "tend", label: "Quỳ chăm người bị thương (đè vết thương)", kind: "pose", dur: 3.6, base: { ...TEND_K, ...tendArms() }, contacts: NONE, expr: "focused", hands: "flat",
  events: [{ u: 0.2, name: "press" }, { u: 0.7, name: "press" }],
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.46, -0.04], upChestRot: [0.22, 0, 0], headRot: [0.2, 0, 0], ...tendArms(0) } },
    { u: 0.2, ease: "inOut", pose: { pelvisPos: [0, 0.45, -0.03], upChestRot: [0.26, 0, 0], ...tendArms(0.03) } },
    { u: 0.38, pose: { pelvisPos: [0, 0.46, -0.04], upChestRot: [0.2, 0.06, 0], headRot: [0.1, 0.45, 0], ...tendArms(0) } },
    { u: 0.55, pose: { headRot: [0.12, 0.5, 0] } },
    { u: 0.7, ease: "inOut", pose: { pelvisPos: [0, 0.45, -0.03], upChestRot: [0.26, 0.02, 0], headRot: [0.22, 0.05, 0], ...tendArms(0.03) } },
    { u: 0.88, pose: { pelvisPos: [0, 0.46, -0.04], upChestRot: [0.22, 0, 0], headRot: [0.2, 0, 0], ...tendArms(0) } },
  ],
};
// down onto both knees from standing (to `tend`) and up again
const tendDown = {
  name: "tend_down", label: "Quỳ xuống bên người bị thương", kind: "oneshot", dur: 1.3, base: STAND, then: "tend", contacts: { L: [[0, 0.5]], R: [[0, 0.5]] }, expr: "focused",
  hands: [[0, "open"], [0.8, "flat"]], events: [{ u: 0.6, name: "knees" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.45, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.6, -0.1], pelvisRot: [0.35, 0, 0], hipL: [-1.3, -0.08, 0.12], kneeL: 1.9, ankleL: -0.4, hipR: [-1.3, 0.08, -0.12], kneeR: 1.9, ankleR: -0.4, ...arms([[0.14, -0.3, 0.26], [1, -0.4, 0]], [[-0.14, -0.3, 0.26], [-1, -0.4, 0]]) } },
    { u: 0.75, ease: "inOut", pose: { ...TEND_K, ...tendArms(0) } },
    { u: 1, pose: { ...TEND_K, ...tendArms(0) } },
  ],
};

// ===================================================================================================================
// Row 35 — two carry one thing (the thing: engine/props-pair.js, its grips follow the two pairs of hands)
// ===================================================================================================================
// Front bearer of a stretcher: the poles BEHIND it at the hips; rear bearer: the poles in front of it. Both walk the same
// gait at the same speed (in step). Crate: the lead walks BACKWARD facing the other, both hold it in front, low.
// Beam: on the right shoulders, the right hand up on it.
const ST_FRONT = arms([[0.24, -0.33, -0.12], [1, 0.2, -0.5]], [[-0.24, -0.33, -0.12], [-1, 0.2, -0.5]]);
const ST_REAR = arms([[0.24, -0.3, 0.3], [1, -0.4, -0.3]], [[-0.24, -0.3, 0.3], [-1, -0.4, -0.3]]);
// Crate (2026-12-10, grip fix): both palms on its two SIDE faces — figure space CRATE_X to each side, CRATE_Z in front of
// the root — at the SAME spot in the hold, the carry, the squat and every key of the lift / set, so the thing (whose grips
// follow the hands) never slides in them. The squat keeps the old lean to each one's own left (heads apart), the arms
// reach back to the centre line; the lift / set keys are solved densely (a joint blend of two keys would pull the hands in).
const CRATE_X = 0.214, CRATE_Z = 0.33, CRATE_Y = 0.878, CRATE_Y_LOW = 0.36;
const crateArms = (body, y) => armsFig(body, [[CRATE_X, y, CRATE_Z], [1, -0.4, -0.3]], [[-CRATE_X, y, CRATE_Z], [-1, -0.4, -0.3]]);
const CRATE = crateArms({}, CRATE_Y);
const BEAM = arms([[0.24, -0.2, 0.12], [1, -0.3, -0.3]], [[-0.27, 0.22, 0.06], [-1, -0.6, 0.2]]);
// (`o.steady`: a load held in both hands in front — the chest does not twist or roll with the pelvis and the hips barely
// sway, so the hands stay square on the thing between two bearers)
const loadGait = (name, label, armsPose, o = {}) =>
  bakeGait({
    name, label, period: 1.08, stride: 1.06, duty: 0.62, stepH: 0.065, stepW: 0.09, toeOut: 0.11,
    pelvisH: 0.84, bob: 0.014, sway: 0.024, pelvisYaw: 0.06, pelvisRoll: 0.03, lean: 0.1, chestYaw: 0.03,
    armBias: 0, armSwing: 0, elbow: 0.3, armOut: 0.1, heelStrike: 0.24, toeOff: 0.5, expr: "focused", hands: "grip", ...o,
    upper: (ph, { twist, roll }) => ({
      ...armsPose,
      ...(o.steady
        ? { lowSpineRot: [0.04, twist, -roll * 0.55], upChestRot: [0.03, twist, -roll * 0.45] }
        : { lowSpineRot: [0.04, twist * 0.4, 0], upChestRot: [0.03, twist * 0.4, 0] }),
      ...(o.extra || {}),
    }),
  });
const stretcherFront = loadGait("stretcher_front", "Khiêng cáng (người đi trước, tay sau lưng)", ST_FRONT, { lean: 0.14 });
const stretcherRear = loadGait("stretcher_rear", "Khiêng cáng (người đi sau, tay phía trước)", ST_REAR, { lean: 0.06 });
const CRATE_GAIT = { lean: 0.06, steady: true, chestYaw: 0, sway: 0.006 };
const crateFwd = loadGait("crate_follow", "Khiêng thùng (đi tới, tay phía trước)", CRATE, CRATE_GAIT);
const crateBack = loadGait("crate_lead_back", "Khiêng thùng (đi lùi, tay phía trước)", CRATE, { ...CRATE_GAIT, backward: true, stride: 1.06, heelStrike: 0.05, toeOff: 0.3, heelOff: 0.7 });
const beamShoulder = loadGait("beam_shoulder", "Vác xà trên vai phải (hai người)", BEAM, { lean: 0.06, extra: { headRot: [-0.05, 0.12, -0.18] } });
// the same holds standing (a pause, the start / end of a carry)
const holdPose = (name, label, armsPose, extra = {}) => ({
  name, label, kind: "pose", stand: true, dur: 3, base: { ...STAND, ...armsPose, ...extra }, contacts: BOTH, expr: "focused", hands: "grip",
  keys: [{ u: 0, pose: { pelvisPos: [0, 0.865, 0] } }, { u: 0.5, pose: { pelvisPos: [0.006, 0.862, 0] } }],
});
const stretcherFrontHold = holdPose("stretcher_front_hold", "Khiêng cáng (đứng, người trước)", ST_FRONT, { pelvisRot: [0.08, 0, 0] });
const stretcherRearHold = holdPose("stretcher_rear_hold", "Khiêng cáng (đứng, người sau)", ST_REAR);
const crateHold = holdPose("crate_hold", "Khiêng thùng (đứng)", CRATE);
// both lift a crate from the floor in front of them (squat, grip, stand) / set it down (the reverse); event `lift` / `set`
// (each leans to its own left: the two 45 cm heads pass beside each other over the thing instead of meeting)
const LIFT_LOW_BODY = {
  pelvisPos: [0, 0.5, -0.16], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.3, 0, -0.22], upChestRot: [0.12, 0, -0.1], headRot: [-0.5, 0, 0.1],
  hipL: [-1.7, -0.12, 0.2], kneeL: 2.1, ankleL: -0.45, hipR: [-1.7, 0.12, -0.2], kneeR: 2.1, ankleR: -0.45,
};
// half-way up (or down)
const LIFT_MID_BODY = {
  pelvisPos: [0, 0.68, -0.08], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.3, 0, 0],
  hipL: [-1.0, -0.06, 0.12], kneeL: 1.3, ankleL: -0.4, hipR: [-1.0, 0.06, -0.12], kneeR: 1.3, ankleR: -0.4,
};
const STAND_BODY = Object.fromEntries(Object.keys(LIFT_LOW_BODY).map((k) => [k, STAND[k]]));
const lerpBody = (a, b, s) => Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * s) : a[k] + (b[k] - a[k]) * s]));
/** The lift at s (0 = the squat, 1 = standing with the crate): body low -> mid -> standing, the hands on the faces. */
function liftAt(s) {
  const body = s < 0.5 ? lerpBody(LIFT_LOW_BODY, LIFT_MID_BODY, s * 2) : lerpBody(LIFT_MID_BODY, STAND_BODY, s * 2 - 1);
  return { ...body, ...crateArms(body, CRATE_Y_LOW + (CRATE_Y - CRATE_Y_LOW) * s) };
}
const LIFT_LOW = liftAt(0);
const smooth = (x) => x * x * (3 - 2 * x);
/** Keys from u0 (pose at s0) to u1 (pose at s1), n steps, the time eased in / out. */
const liftKeys = (u0, u1, s0, s1, n = 8) =>
  Array.from({ length: n }, (_, i) => {
    const f = (i + 1) / n;
    return { u: u0 + (u1 - u0) * f, pose: liftAt(s0 + (s1 - s0) * smooth(f)) };
  });
const pairLift = {
  name: "pair_lift", label: "Hai người nâng đồ lên (ngồi xổm -> đứng)", kind: "oneshot", dur: 1.9, base: STAND, then: "crate_hold", contacts: BOTH, expr: "focused",
  hands: [[0, "open"], [0.4, "grip"]], events: [{ u: 0.42, name: "lift" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.38, ease: "inOut", pose: { ...LIFT_LOW } },
    { u: 0.46, pose: { ...LIFT_LOW } },
    ...liftKeys(0.46, 0.9, 0, 1),
    { u: 1, pose: { ...STAND, ...CRATE } },
  ],
};
const pairSet = {
  name: "pair_set", label: "Hai người đặt đồ xuống", kind: "oneshot", dur: 1.8, base: { ...STAND, ...CRATE }, contacts: BOTH, expr: "focused",
  hands: [[0, "grip"], [0.6, "open"]], events: [{ u: 0.55, name: "set" }],
  keys: [
    { u: 0, pose: { ...STAND, ...CRATE } },
    ...liftKeys(0, 0.5, 1, 0),
    { u: 0.6, pose: { ...LIFT_LOW } },
    { u: 1, ease: "inOut", pose: { ...STAND } },
  ],
};

// ===================================================================================================================
// Row 36 — throw over a rail, slam into a wall (the dead are thrown; the living do the throwing)
// ===================================================================================================================
// --- throw over: the dead one stands ~0.6 m in front, its back to a waist-high rail ~0.4 m behind it. The thrower
// steps in, both hands at its belt, drops its hips, drives up and forward — the body is hoisted to the rail and tipped
// back over it. Event `release` (u 0.62) = end of the ride + a `fall` contact (cause "rail", from the thrower) there.
// Ride (the dead one): joint "hands", point "pelvis", yaw PI, offset [0, 0.04, 0.12] m (the hands on its belt), at [0, 0.5], frame "root"; fade it in at `grab` (≈ 0.25 s, the hands are on its belt: it hardly moves).
const throwOver = {
  name: "throw_over", label: "Nhấc xác sống ném qua lan can", kind: "oneshot", dur: 2.0, base: STAND, contacts: { L: [[0, 0.05], [0.2, 1]], R: [[0, 0.5], [0.66, 1]] }, expr: "shout",
  hands: [[0, "open"], [0.16, "grip"], [0.66, "flat"], [0.9, "open"]], events: [{ u: 0.18, name: "grab" }, { u: 0.42, name: "heave" }, { u: 0.62, name: "release" }],
  root: [{ u: 0, z: 0 }, { u: 0.2, z: 0.12, ease: "inOut" }, { u: 0.62, z: 0.3, ease: "inOut" }, { u: 1, z: 0.28 }],
  keys: [
    { u: 0, pose: { ...STAND } },
    // grab low at the belt: hips down, back bent
    { u: 0.2, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.64, -0.1], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [-0.02, 0, 0], headRot: [-0.05, 0, 0],
      hipL: [-1.1, 0, 0.12], kneeL: 1.45, ankleL: -0.35, hipR: [-0.6, 0, -0.12], kneeR: 1.2, ankleR: -0.55, ...arms([[0.16, -0.1, 0.46], [1, -0.4, -0.2]], [[-0.16, -0.1, 0.46], [-1, -0.4, -0.2]]) } },
    // a beat to take the grip (the dead one fights it), then the drive
    { u: 0.27, pose: { ...STAND, pelvisPos: [0, 0.62, -0.1], pelvisRot: [0.18, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [-0.02, 0, 0], headRot: [-0.05, 0, 0],
      hipL: [-1.15, 0, 0.12], kneeL: 1.5, ankleL: -0.35, hipR: [-0.62, 0, -0.12], kneeR: 1.25, ankleR: -0.55, ...arms([[0.16, -0.08, 0.46], [1, -0.4, -0.2]], [[-0.16, -0.08, 0.46], [-1, -0.4, -0.2]]) } },
    // the drive: legs straighten, the hands come up to the chest
    { u: 0.44, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.84, -0.02], pelvisRot: [0.05, 0, 0], lowSpineRot: [-0.08, 0, 0], upChestRot: [-0.08, 0, 0], headRot: [0.05, 0, 0],
      ...arms([[0.14, -0.12, 0.44], [1, -0.5, -0.2]], [[-0.14, -0.12, 0.44], [-1, -0.5, -0.2]]) } },
    // up and over: the arms push up and forward, the body follows through
    { u: 0.62, ease: "out", pose: { ...STAND, pelvisPos: [0, 0.86, 0.04], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.15, 0, 0],
      hipL: [-0.2, 0, 0.08], kneeL: 0.2, hipR: [0.35, 0, -0.08], kneeR: 0.3, ankleR: 0.2, ...arms([[0.12, -0.06, 0.64], [1, -0.4, -0.2]], [[-0.12, -0.06, 0.64], [-1, -0.4, -0.2]]) } },
    { u: 1, ease: "inOut", pose: { ...STAND } },
  ],
};
// the dead one hoisted: legs dangling back, away from the thrower's belly, arms clawing toward the thrower's head, tipping back
const Z_HOIST = {
  ...ZSTAND, pelvisPos: [0, 0.865, 0], pelvisRot: [-0.75, 0, 0], lowSpineRot: [-0.05, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.35, 0, 0],
  hipL: [0.3, 0, 0.12], kneeL: 0.9, ankleL: 0.5, hipR: [0.4, 0, -0.12], kneeR: 1.0, ankleR: 0.6,
  shL: [-2.0, 0, 0.35], elL: -0.5, shR: [-1.8, 0, -0.4], elR: -0.6, groundK: 0,
};
const zHoisted = {
  name: "z_hoisted", label: "Xác sống bị nhấc bổng", kind: "pose", dur: 1.2, base: Z_HOIST, contacts: NONE, expr: "bite_open", hands: "claw",
  keys: [
    { u: 0, pose: { shL: [-2.0, 0, 0.35], shR: [-1.8, 0, -0.4], hipL: [0.3, 0, 0.12], hipR: [0.4, 0, -0.12] } },
    { u: 0.5, pose: { shL: [-1.75, 0, 0.42], shR: [-2.1, 0, -0.3], hipL: [0.42, 0, 0.12], hipR: [0.26, 0, -0.12] } },
  ],
};
// --- slam into a wall: the dead one comes on; the living one catches it by the chest (both hands), pivots a half turn
// on its feet and drives it back first into the wall — the head hits, it slides down dead (`z_wall_slump`, the one
// bare-hand kill). Event `slam` (u 0.72) = end of the ride + `{ kind: "fall", clip: "z_wall_slump", kill: true }`.
// The pivot turns the slammer's root by PI (it ends facing where the dead one came FROM … turned round: the wall must be
// on the side the dead one came from, 0.25 figure-m behind where it is let go). Ride: joint "hands", point "chest",
// yaw PI, frame "root", offset [0, 0, 0.05] m, at [0, 0.55].
const slamWall = {
  name: "slam_wall", label: "Tóm xác sống, xoay người đập vào tường", kind: "oneshot", dur: 1.7, base: STAND,
  contacts: { L: [[0, 0.1], [0.5, 1]], R: [[0, 0.16], [0.42, 0.62], [0.82, 1]] }, expr: "shout",
  hands: [[0, "open"], [0.1, "grip"], [0.74, "flat"], [0.9, "open"]], events: [{ u: 0.12, name: "grab" }, { u: 0.72, name: "slam" }],
  root: [{ u: 0, z: 0, yaw: 0 }, { u: 0.12, z: 0, yaw: 0 }, { u: 0.5, z: -0.05, yaw: Math.PI, ease: "inOut" }, { u: 0.72, z: -0.3, yaw: Math.PI, ease: "in" }, { u: 1, z: -0.32, yaw: Math.PI }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.12, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.82, -0.04], pelvisRot: [0.1, 0, 0], lowSpineRot: [-0.05, 0, 0], upChestRot: [-0.05, 0, 0], headRot: [0.05, 0, 0],
      ...arms([[0.12, 0.02, 0.48], [1, -0.4, -0.2]], [[-0.12, 0.02, 0.48], [-1, -0.4, -0.2]]) } },
    // the pivot: leaning into the turn, the arms locked
    { u: 0.45, pose: { ...STAND, pelvisPos: [0, 0.8, -0.04], pelvisRot: [0.12, -0.25, 0.08], lowSpineRot: [0.05, -0.2, 0.06], upChestRot: [0.02, -0.15, 0], headRot: [0, 0.2, 0],
      ...arms([[0.12, 0.02, 0.48], [1, -0.4, -0.2]], [[-0.12, 0.02, 0.48], [-1, -0.4, -0.2]]) } },
    // the drive: a step in, the arms shoot forward
    { u: 0.72, ease: "in", pose: { ...STAND, pelvisPos: [0, 0.79, 0.02], pelvisRot: [0.08, 0, 0], lowSpineRot: [0.04, 0, 0], upChestRot: [-0.04, 0, 0], headRot: [-0.05, 0, 0],
      hipL: [-0.75, 0, 0.08], kneeL: 0.9, hipR: [0.3, 0, -0.08], kneeR: 0.4, ankleR: 0.1, ...arms([[0.12, 0.04, 0.5], [1, -0.4, -0.2]], [[-0.12, 0.04, 0.5], [-1, -0.4, -0.2]]) } },
    // the forearms stay pressed on the chest while the body sags against the wall, then let go
    { u: 0.84, ease: "out", pose: { ...STAND, pelvisPos: [0, 0.79, 0.045], pelvisRot: [0.0, 0, 0], lowSpineRot: [-0.06, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [0.1, 0, 0],
      hipL: [-0.75, 0, 0.08], kneeL: 0.9, hipR: [0.3, 0, -0.08], kneeR: 0.4, ankleR: 0.1, ...arms([[0.12, -0.06, 0.64], [1, -0.4, -0.2]], [[-0.12, -0.06, 0.64], [-1, -0.4, -0.2]]) } },
    { u: 1, ease: "inOut", pose: { ...STAND } },
  ],
};
// the dead one in the grip: leaning in against the arms, clawing at the collar / shoulders of the one who holds it (the
// hands stop short of its head), the feet dragging round
const Z_HELD = {
  ...ZSTAND, pelvisPos: [0, 0.83, 0], pelvisRot: [-0.26, 0, 0], lowSpineRot: [0.0, 0, 0], upChestRot: [0.0, 0, 0], headRot: [0.2, 0, 0],
  hipL: [-0.25, 0, 0.1], kneeL: 0.35, ankleL: 0.2, hipR: [0.2, 0, -0.1], kneeR: 0.4, ankleR: 0.35,
  shL: [-1.0, 0.1, 0.3], elL: -0.75, shR: [-1.05, -0.1, -0.28], elR: -0.65, groundK: 0,
};
const zHeldStruggle = {
  name: "z_held_struggle", label: "Xác sống bị tóm, giãy cào", kind: "pose", dur: 0.9, base: Z_HELD, contacts: NONE, expr: "bite_open", hands: "claw",
  keys: [
    { u: 0, pose: { shL: [-1.0, 0.1, 0.3], shR: [-1.05, -0.1, -0.28], headRot: [-0.15, 0, 0] } },
    { u: 0.5, pose: { shL: [-1.12, 0.1, 0.26], shR: [-0.92, -0.1, -0.32], headRot: [-0.1, 0.15, 0] } },
  ],
};

/** The ride numbers that go with each pair (see the clip comments; offsets in metres for a rig D figure of height 1). */
export const TWOBODY_RIDES = {
  fireman: { joint: "chest", point: "pelvis", yaw: Math.PI, offset: [-0.26, 0.33, 0.04], rot: [FM_RIDE_LEAN, 0, 0], at: [-0.28, 0.45] },
  cradle: { joint: "chest", point: "pelvis", yaw: -Math.PI / 2, offset: [0.16, -0.12, 0.3], at: [0, 0.3] },
  piggyback: { joint: "chest", point: "pelvis", yaw: 0, offset: [0.08, -0.34, -0.31], at: [0, -0.3] },
  drag_collar: { joint: "hands", point: "neck", yaw: 0, frame: "root", ground: true, offset: [0, -0.05, 0], at: [0, 1.3] },
  drag_ankles: { joint: "hands", point: "feet", yaw: 0, frame: "root", ground: true, at: [0, -1.0] },
  drag_ankles_back: { joint: "hands", point: "feet", yaw: Math.PI, frame: "root", ground: true, at: [0, 1.0] },
  throw_over: { joint: "hands", point: "pelvis", yaw: Math.PI, frame: "root", offset: [0, 0.04, 0.12], at: [0, 0.5] },
  slam_wall: { joint: "hands", point: "chest", yaw: Math.PI, frame: "root", offset: [0, 0, 0.05], at: [0, 0.62] },
};

// --- the one who lies on a stretcher: flat on its back, both legs straight, the arms along the sides; the upper spine curls a
// little so the 45 cm head rests on the canvas next to the shoulders (tipping the whole body head-up instead sends the
// heels through the canvas). Ride it on the rear bearer's hands, point "pelvis", yaw pi.
const LIE_STRETCHER = {
  pelvisPos: [0, 0.1, 0], pelvisRot: [-1.57, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.14, 0, 0], headRot: [0.05, 0.2, 0],
  hipL: [0.02, 0, 0.07], kneeL: 0.06, ankleL: 0.55, hipR: [0.02, 0, -0.07], kneeR: 0.08, ankleR: 0.5,
  shL: [0.0, 0, 0.2], elL: -0.15, shR: [0.0, 0, -0.22], elR: -0.25, groundK: 0, shadowScale: 1.7,
};
const lieStretcher = {
  name: "lie_stretcher", label: "Nằm trên cáng", kind: "pose", dur: 6, base: LIE_STRETCHER, contacts: { L: [], R: [] }, expr: "calm", hands: "open",
  keys: [{ u: 0, pose: { upChestRot: [0.14, 0, 0] } }, { u: 0.5, pose: { upChestRot: [0.11, 0, 0] } }],
};

export const TWOBODY_CLIPS = [
  firemanLift, firemanCarry, firemanWalk, firemanSetDown, carriedShoulder, limpSit, carriedLift, carriedSetDown,
  cradleCarry, cradleWalk, carriedCradle, piggyback, piggybackWalk, piggybackRide,
  dragCollar, dragCollar1h, draggedCollar, dragAnkles, dragAnklesBack, draggedAnkles,
  helpUp, helpedUp, embrace, tend, tendDown,
  stretcherFront, stretcherRear, crateFwd, crateBack, beamShoulder, stretcherFrontHold, stretcherRearHold, crateHold, pairLift, pairSet, lieStretcher,
  throwOver, zHoisted, slamWall, zHeldStruggle,
];
