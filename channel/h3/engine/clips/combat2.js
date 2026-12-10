// Wave 1 (rest) of the H3 move list, the living: brace, close blows (knee, elbow, side kick), the punch chain, weapon
// methods (fend, pin), the floor fight, hit recoils. Hand-keyed for this rig (see combat.js). Roadmap rows 1, 4, 5, 9, 13, 14.
//
// Conventions as human.js / combat.js (shoulder x < 0 = arm forward / up, z = spread, left +; elbow < 0 = bent; hip x < 0 =
// thigh forward, knee > 0 = bent, ankle > 0 = toe down; spine x > 0 = bend forward, y > 0 = turn to its left, z > 0 = lean to
// its right). Hands that must be at a spot are placed by `armTo` (chest space: +x its left, +y up, +z forward; shoulders at
// (±0.15, 0.22, 0), the head's centre at (0, 0.5, 0), radius 0.194) — solved once at load with the core's arm IK.
//
// Clip flags read by the combat system (motion-track.js, contact kind "attack"):
//   auto: false            never picked by `move: "auto"` (fend, pin — asked for by name)
//   result                 the default result of the blow ("stagger" for fend, "pin" for pin) — the contact's `result` wins
//   strike.reach: false    the blow lands by its keyed pose (an elbow, a knee: no hand / foot goes to the spot)
//   strike.offset / surface   where on the target point the striking hand goes (a shaft held crosswise)
//   grip                   while this clip plays, the second hand sits that far along the handle (a shaft held crosswise)
//   holds: [{ limb, point, offset, u0, u1, hand, strut }]   hands that hold the target during the clip (u1: "hold" = to the
//                          end of the hold that follows) — the clinch, the pin
//   hold / holdFor         the clip the attacker stays in after the blow and for how long (the pin: `pin_hold`)
//   recoil                 (on the one who is hit) — see `hit_gut`, `hit_head`, `hit_stagger`
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig, fkPose } from "../motion-ik.js";
import { defineClip, sampleClip } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { LEG } from "./combat.js";

const D = dimsForRig(null);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** The wrist at `hand` (chest space), the elbow toward `pole` -> { shX, elX } (the Euler triplet nearest `ref`). */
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
const POLE_L = [0.6, -1, -0.1], POLE_R = [-0.6, -1, -0.1];

// ===================================================================================================================
// Row 1 — brace: THE ready stance while the dead come (H2 step `brace`). Feet wide, the left foot forward, knees bent,
// weight low, a little side-on, both fists up at the jaw. It only breathes (owner rule: a waiting figure is one brace,
// never fidgeting). The upper-body weapon stances (`melee_ready`, `blade_ready`, `knife_ready`) lie over it.
// ===================================================================================================================
const BRACE_LEGS = { hipL: [-0.77, 0.12, 0.13], kneeL: 1.03, ankleL: -0.32, hipR: [-0.085, -0.04, -0.15], kneeR: 0.81, ankleR: -0.79 };
// (the guard: the lead fist in front of the chin, the rear fist against the jaw — chest space, head centre at y 0.5)
const GUARD_L = armTo("L", [0.08, 0.34, 0.27], POLE_L), GUARD_R = armTo("R", [-0.07, 0.35, 0.19], POLE_R);
const GUARD = { ...GUARD_L, ...GUARD_R };
export const BRACE = {
  ...STAND, pelvisPos: [0, 0.8, 0], pelvisRot: [0.06, -0.15, 0], lowSpineRot: [0.06, 0.02, 0], upChestRot: [0.09, 0.03, 0], headRot: [-0.12, 0.1, 0],
  ...BRACE_LEGS, ...GUARD, wristL: [0.2, 0, 0], wristR: [0.2, 0, 0],
};
const brace = {
  name: "brace", label: "Thủ thế chờ (chân rộng, hạ thấp, tay giơ)", kind: "pose", dur: 3.4, base: BRACE, contacts: BOTH, expr: "grim", hands: "fist",
  keys: [
    // a slow breath: the chest rises, the hips sink a little on the out-breath; nothing else moves
    { u: 0, pose: { pelvisPos: [0, 0.8, 0], upChestRot: [0.09, 0.03, 0], headRot: [-0.12, 0.1, 0] } },
    { u: 0.4, pose: { pelvisPos: [0, 0.804, -0.004], upChestRot: [0.06, 0.03, 0], headRot: [-0.14, 0.1, 0] } },
    { u: 0.75, pose: { pelvisPos: [0, 0.795, 0.002], upChestRot: [0.11, 0.03, 0], headRot: [-0.11, 0.1, 0] } },
  ],
};
// crouched: lower on both bent knees (~100 deg each, the rear foot well under the body — never a half-kneel), the torso
// over the front knee, the fists still at the chin (under a low threat, behind cover)
const BRACE_LOW = {
  ...BRACE, pelvisPos: [0, 0.7, 0], pelvisRot: [0.2, -0.15, 0], lowSpineRot: [0.1, 0.02, 0], upChestRot: [0.08, 0.03, 0], headRot: [-0.36, 0.1, 0],
  hipL: [-1.229, 0.12, 0.14], kneeL: 1.406, ankleL: -0.377, hipR: [-0.809, -0.04, -0.16], kneeR: 1.464, ankleR: -0.855,
  ...arms([[0.08, 0.33, 0.29], POLE_L], [[-0.07, 0.34, 0.21], POLE_R]),
};
const braceLow = {
  name: "brace_low", label: "Thủ thế thấp (khom)", kind: "pose", dur: 3.4, base: BRACE_LOW, contacts: BOTH, expr: "grim", hands: "fist",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.7, 0], upChestRot: [0.08, 0.03, 0] } },
    { u: 0.4, pose: { pelvisPos: [0, 0.704, -0.004], upChestRot: [0.05, 0.03, 0] } },
    { u: 0.75, pose: { pelvisPos: [0, 0.696, 0.002], upChestRot: [0.1, 0.03, 0] } },
  ],
};

// ===================================================================================================================
// Rows 4 + 5 — bare-hand blows. A short shuffle in (the lead foot, then the rear foot follows), the guard kept at the jaw
// by the hand that does not strike. All land at the HEAD of one on its feet (level high) except the knee (mid). Bare
// hands never kill the dead: the default result is a stagger (a push: a knockdown).
// (the engine's follow-through lets the arms trail the body by 0.06 s: the arms are keyed that much ahead of
// the body, so the fist is fully out ON the strike frame)
// (`stepMin`: the shuffle is short, but a blow may step back up to 2.5x its length when the other is already close)
// ===================================================================================================================
const SHUFFLE = (len) => [{ u: 0.06, z: 0 }, { u: 0.36, z: len, ease: "inOut" }, { u: 1, z: len }];
const SHUFFLE_FEET = { L: [[0, 0.06], [0.32, 1]], R: [[0, 0.5], [0.74, 1]] };
const ARM_KEYS = ["shL", "elL", "wristL", "shR", "elR", "wristR"];
const armsOf = (p) => Object.fromEntries(ARM_KEYS.filter((k) => p[k] != null).map((k) => [k, p[k]]));
const bodyOf = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => !ARM_KEYS.includes(k)));
const ARM_LAG = 0.08; // = the engine's follow-through of the arms (motion-track LAG_ENDS: 0.06 s)
const blow = (o) => {
  const dur = o.dur ?? 0.5, sU = o.strikeU ?? 0.42, wU = o.windU ?? 0.2, fU = o.followU ?? sU + 0.16;
  // (the blow is held fully out a moment round the strike — from `pre` s before to `post` s after — so it reads)
  const pre = (o.pre ?? 0.045) / dur, post = (o.post ?? 0.03) / dur;
  // (the arms on their own keys, ARM_LAG ahead of the body: on screen they arrive with it)
  const d = o.armsEarly === false ? 0 : ARM_LAG / dur;
  const at = (k, u, pose) => (d ? [{ u, ease: k.ease, pose: bodyOf(pose) }, { u: Math.max(0.01, u - d), ease: k.ease, pose: armsOf(pose) }] : [{ u, ease: k.ease, pose }]);
  return {
    name: o.name, label: o.label, kind: "oneshot", dur, base: BRACE, previewFrom: "brace",
    root: o.root || SHUFFLE(o.step ?? 0.12), contacts: o.contacts || SHUFFLE_FEET, stepMin: o.stepMin ?? -2.5,
    strike: { u: sU, limb: o.limb, ...(o.reach === false ? { reach: false } : {}) },
    range: o.range, level: o.level ?? "high", family: "unarmed", blow: o.blow, push: !!o.push, ...(o.extra || {}),
    events: [{ u: sU, name: "strike" }, { u: Math.min(0.92, fU + 0.1), name: "recover" }],
    expr: [[0, "grim"], [wU, "shout"], [fU + 0.1, "grim"]], hands: o.hands || "fist",
    keys: [
      { u: 0, pose: { ...BRACE } },
      ...at({ ease: "out" }, wU, o.wind),
      ...at({ ease: o.hitEase || "in" }, sU - pre, o.hit),
      ...at({}, sU + post, o.hit),
      ...at({}, fU, o.follow),
      ...(o.extraKeys || []),
      { u: 1, ease: "inOut", pose: { ...BRACE } },
    ],
  };
};
// (the legs through a shuffle: the lead knee takes the weight as the blow lands)
const LEGS_IN = { hipL: [-0.84, 0.12, 0.13], kneeL: 1.14, ankleL: -0.3, hipR: [-0.06, -0.04, -0.15], kneeR: 0.8, ankleR: -0.8 };

// jab: the lead (left) fist straight out at the head, the left shoulder turns in, the chin behind the right fist
const punchJab = blow({
  name: "punch_jab", label: "Đấm thẳng tay trước (jab)", limb: "handL", blow: "jab", range: 0.78, dur: 0.5, strikeU: 0.44, step: 0.12,
  wind: { pelvisPos: [0, 0.79, 0.01], lowSpineRot: [0.08, -0.04, 0], upChestRot: [0.1, -0.06, 0], ...armTo("L", [0.08, 0.32, 0.32], POLE_L), ...GUARD_R },
  hit: { pelvisPos: [0, 0.78, 0.03], pelvisRot: [0.1, -0.3, 0], lowSpineRot: [0.12, -0.12, 0], upChestRot: [0.14, -0.2, 0], headRot: [-0.2, 0.32, 0], ...LEGS_IN, ...armTo("L", [0.04, 0.58, 0.55], [1, -0.6, 0]), wristL: [0.1, 0, 0], ...GUARD_R },
  follow: { pelvisPos: [0, 0.79, 0.02], pelvisRot: [0.08, -0.22, 0], upChestRot: [0.12, -0.12, 0], headRot: [-0.16, 0.24, 0], ...armTo("L", [0.07, 0.34, 0.42], POLE_L), ...GUARD_R },
});
// cross: the rear (right) fist, the hips and the chest turn through, the rear heel lifts (it is carried by the turn)
const punchCross = blow({
  name: "punch_cross", label: "Đấm thẳng tay sau (cross)", limb: "handR", blow: "cross", range: 0.8, dur: 0.52, strikeU: 0.44, step: 0.12,
  wind: { pelvisPos: [0, 0.79, 0], pelvisRot: [0.07, -0.24, 0], upChestRot: [0.1, -0.1, 0], ...GUARD_L, ...armTo("R", [-0.08, 0.33, 0.2], POLE_R) },
  hit: { pelvisPos: [0, 0.78, 0.04], pelvisRot: [0.1, 0.2, 0], lowSpineRot: [0.12, 0.14, 0], upChestRot: [0.14, 0.26, 0], headRot: [-0.2, -0.36, 0], ...LEGS_IN, ankleR: -0.4, ...GUARD_L, ...armTo("R", [-0.02, 0.58, 0.55], [-1, -0.6, 0]), wristR: [0.1, 0, 0] },
  follow: { pelvisPos: [0, 0.79, 0.03], pelvisRot: [0.08, 0.1, 0], upChestRot: [0.12, 0.14, 0], headRot: [-0.16, -0.2, 0], ...GUARD_L, ...armTo("R", [-0.07, 0.34, 0.4], POLE_R) },
});
// hook: the lead fist comes round flat, the elbow lifted to shoulder height and bent at a right angle; the chest turns
// hard to the right and carries it; it stops at the centre line (never a straight-arm swing across)
const HOOK_POLE = [1, 0.4, 0.1];
const punchHook = blow({
  name: "punch_hook", label: "Đấm móc ngang (hook)", limb: "handL", blow: "hook", range: 0.66, dur: 0.54, strikeU: 0.46, windU: 0.24, step: 0.12,
  wind: { pelvisPos: [0, 0.78, 0], pelvisRot: [0.07, 0.12, 0], lowSpineRot: [0.08, 0.1, 0], upChestRot: [0.1, 0.18, 0], headRot: [-0.14, -0.14, 0], ...armTo("L", [0.13, 0.34, 0.22], [1, -0.2, 0]), ...GUARD_R },
  hit: { pelvisPos: [0, 0.77, 0.03], pelvisRot: [0.1, -0.36, 0], lowSpineRot: [0.12, -0.16, 0], upChestRot: [0.12, -0.3, 0], headRot: [-0.2, 0.5, 0], ...LEGS_IN, ...armTo("L", [0.0, 0.42, 0.3], HOOK_POLE), wristL: [0, 0, 0], ...GUARD_R },
  follow: { pelvisPos: [0, 0.78, 0.03], pelvisRot: [0.08, -0.38, 0], lowSpineRot: [0.12, -0.17, 0], upChestRot: [0.12, -0.32, 0], headRot: [-0.16, 0.52, 0], ...armTo("L", [-0.02, 0.42, 0.3], HOOK_POLE), ...GUARD_R },
});
// uppercut: dips on the knees, the rear fist drops low, then drives straight up under the chin with the legs
const punchUppercut = blow({
  name: "punch_uppercut", label: "Đấm móc lên (uppercut)", limb: "handR", blow: "upper", range: 0.62, dur: 0.56, strikeU: 0.47, windU: 0.26, step: 0.12,
  wind: { pelvisPos: [0, 0.73, 0.01], pelvisRot: [0.12, -0.22, 0], lowSpineRot: [0.14, -0.08, 0], upChestRot: [0.12, -0.12, 0], headRot: [-0.28, 0.2, 0],
    hipL: [-1.0, 0.12, 0.13], kneeL: 1.36, ankleL: -0.4, hipR: [-0.36, -0.04, -0.15], kneeR: 1.2, ankleR: -0.88, ...GUARD_L, ...armTo("R", [-0.1, 0.02, 0.22], [-1, -0.3, -0.3]) },
  hit: { pelvisPos: [0, 0.8, 0.03], pelvisRot: [0.02, 0.16, 0], lowSpineRot: [0.0, 0.12, 0], upChestRot: [-0.02, 0.22, 0], headRot: [-0.04, -0.3, 0], ...LEGS_IN, kneeL: 0.98, ...GUARD_L, ...armTo("R", [0.0, 0.47, 0.36], [-1, -0.5, 0]), wristR: [-0.4, 0, 0] },
  follow: { pelvisPos: [0, 0.8, 0.03], upChestRot: [0.0, 0.16, 0], headRot: [-0.08, -0.2, 0], ...GUARD_L, ...armTo("R", [-0.03, 0.46, 0.3], [-1, -0.5, 0]) },
});
// elbow: a short flat elbow to the head — the upper arm lifted to the chin line, the forearm folded back so the fist
// sits out by the right ear; the elbow is swept across by the turn of the chest (`strike.reach: false`)
const ELBOW_POLE = [0.15, 0.7, 0.7];
const elbow = blow({
  name: "elbow", label: "Thúc cùi chỏ ngang", limb: "handR", reach: false, blow: "elbow", range: 0.6, dur: 0.54, strikeU: 0.46, windU: 0.18, step: 0.12,
  // (the arm turns ~120 deg from the guard to the raised elbow: an even sweep, never a snap at the end)
  hitEase: "linear",
  wind: { pelvisPos: [0, 0.78, 0], pelvisRot: [0.07, -0.24, 0], lowSpineRot: [0.08, -0.1, 0], upChestRot: [0.1, -0.16, 0], headRot: [-0.14, 0.34, 0], ...GUARD_L, ...armTo("R", [-0.14, 0.3, 0.1], [-0.3, -1, -0.6]) },
  hit: { pelvisPos: [0, 0.77, 0.04], pelvisRot: [0.1, 0.15, 0], lowSpineRot: [0.12, 0.12, 0], upChestRot: [0.14, 0.18, 0], headRot: [-0.2, -0.3, 0], ...LEGS_IN, ...GUARD_L, ...armTo("R", [-0.3, 0.5, -0.24], ELBOW_POLE, [-1.03, 0.25, -0.43]) },
  follow: { pelvisPos: [0, 0.78, 0.04], pelvisRot: [0.08, 0.22, 0], lowSpineRot: [0.12, 0.16, 0], upChestRot: [0.12, 0.24, 0], headRot: [-0.16, -0.36, 0], ...GUARD_L, ...armTo("R", [-0.29, 0.5, -0.23], ELBOW_POLE, [-1.03, 0.25, -0.43]) },
});
// knee in a clinch: both hands on the head of the one in front (the hold contacts put them there), pulled down onto
// the right knee that drives up into its belly — the thigh flexed past level (~100 deg), the shin hanging, the hips
// pushed in. A short lead-foot step first (the rear foot stays planted), then the rear knee comes straight up.
const KNEE_STAND = { hipL: [-0.2, 0.08, 0.1], kneeL: 0.42, ankleL: -0.22 };
const kneeClinch = blow({
  name: "knee_clinch", label: "Ôm đầu, thúc gối", limb: "footR", reach: false, blow: "knee", level: "mid", range: 0.6, dur: 0.66, strikeU: 0.5, windU: 0.2,
  hands: "grip", stepMin: -3, armsEarly: false, pre: 0, post: 0.04,
  extra: { holds: [
    { limb: "handL", point: "head", offset: [-0.13, -0.06, -0.04], u0: 0.12, u1: 0.74, hand: "grip" },
    { limb: "handR", point: "head", offset: [0.13, -0.06, -0.04], u0: 0.12, u1: 0.74, hand: "grip" },
  ] },
  contacts: { L: [[0, 0.04], [0.18, 1]], R: [[0, 0.27], [0.76, 1]] }, root: [{ u: 0.04, z: 0 }, { u: 0.18, z: 0.1, ease: "inOut" }, { u: 1, z: 0.1 }],
  wind: { pelvisPos: [0, 0.8, 0.02], pelvisRot: [0.04, -0.06, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.16, 0, 0.1],
    hipL: [-0.55, 0.1, 0.12], kneeL: 0.8, ankleL: -0.3, hipR: [0.12, -0.04, -0.12], kneeR: 0.62, ankleR: -0.72,
    ...arms([[0.12, 0.42, 0.42], [1, -0.5, -0.2]], [[-0.12, 0.42, 0.42], [-1, -0.5, -0.2]]) },
  hit: { pelvisPos: [0, 0.84, 0.06], pelvisRot: [-0.12, 0, 0], lowSpineRot: [0.24, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.1, 0, 0.12], ...KNEE_STAND,
    hipR: [-1.62, 0, -0.05], kneeR: 1.62, ankleR: 0.25, ...arms([[0.12, 0.3, 0.4], [1, -0.5, -0.2]], [[-0.12, 0.3, 0.4], [-1, -0.5, -0.2]]) },
  follow: { pelvisPos: [0, 0.83, 0.05], pelvisRot: [-0.06, 0, 0], lowSpineRot: [0.2, 0, 0], headRot: [-0.12, 0, 0.12], ...KNEE_STAND, hipR: [-1.2, 0, -0.06], kneeR: 1.5, ankleR: 0.2 },
  extraKeys: [{ u: 0.8, pose: { pelvisPos: [0, 0.81, 0.03], ...KNEE_STAND, hipR: [-0.3, -0.04, -0.1], kneeR: 0.7, ankleR: -0.4 } }],
});
// side kick: the hips turn side-on, the right knee is chambered across, the heel driven out sideways at the body; the
// torso leans away. A push: it throws the one in front back (a knockdown).
const kickSide = blow({
  name: "kick_side", label: "Đá ngang (đạp gót)", limb: "footR", blow: "side", push: true, level: "mid", range: 0.8, dur: 0.86, strikeU: 0.56, windU: 0.4, stepMin: -2,
  armsEarly: false,
  contacts: { L: [[0, 0.04], [0.19, 1]], R: [[0, 0.24], [0.86, 1]] }, root: [{ u: 0.04, z: 0 }, { u: 0.19, z: 0.14, ease: "inOut" }, { u: 1, z: 0.14 }],
  // (the lead foot steps in first, hips still square; only then the hips turn and the rear knee comes up)
  extraKeys: [{ u: 0.115, pose: { hipL: [-0.75, 0.1, 0.13], kneeL: 1.3, ankleL: -0.35 } }, { u: 0.21, pose: { pelvisPos: [0, 0.8, 0.02], pelvisRot: [0.06, -0.05, 0], hipL: [-0.7, 0.12, 0.13], kneeL: 0.95, ankleL: -0.3, hipR: [0.08, -0.04, -0.15], kneeR: 0.85, ankleR: -0.93 } }],
  wind: { pelvisPos: [0, 0.83, 0], pelvisRot: [0.0, 0.9, -0.1], lowSpineRot: [0.04, -0.35, 0.1], upChestRot: [0.06, -0.3, 0.06], headRot: [-0.06, -0.3, 0],
    hipL: [-0.25, -0.75, 0.1], kneeL: 0.45, ankleL: -0.2, hipR: [-1.3, 0.2, -0.3], kneeR: 2.0, ankleR: -0.2, ...GUARD_L, ...GUARD_R },
  hit: { pelvisPos: [0, 0.82, 0.04], pelvisRot: [0.0, 1.25, -0.42], lowSpineRot: [0.0, -0.45, -0.24], upChestRot: [0.02, -0.4, -0.12], headRot: [0.0, -0.5, 0.26],
    hipL: [-0.15, -1.05, 0.15], kneeL: 0.3, ankleL: -0.15, hipR: [-0.35, 0.3, -1.25], kneeR: 0.08, ankleR: -0.5, ...arms([[0.18, 0.2, 0.22], POLE_L], [[-0.3, 0.0, 0.1], [-1, -0.6, -0.2]]) },
  follow: { pelvisPos: [0, 0.83, 0.03], pelvisRot: [0.0, 0.95, -0.15], lowSpineRot: [0.04, -0.35, 0.06], upChestRot: [0.06, -0.3, 0.04], headRot: [-0.04, -0.35, 0.1],
    hipL: [-0.22, -0.8, 0.1], kneeL: 0.42, ankleL: -0.2, hipR: [-1.2, 0.2, -0.35], kneeR: 1.9, ankleR: -0.2, ...GUARD_L, ...GUARD_R },
});

// ===================================================================================================================
// Row 14 — hit recoils of the living (short one-shots on top of the procedural hit; the combat system picks one by
// zone x strength: head -> hit_head, body -> hit_gut, a hard one / a leg -> hit_stagger). They end in the plain stance.
// ===================================================================================================================
const RECOIL_END = { ...STAND };
const hitGut = {
  name: "hit_gut", label: "Trúng bụng: gập người, lùi nửa bước", kind: "oneshot", dur: 0.62, base: STAND, recoil: "torso",
  root: [{ u: 0, z: 0 }, { u: 0.32, z: -0.16, ease: "out" }, { u: 1, z: -0.2, ease: "out" }],
  contacts: { L: [[0, 0.08], [0.4, 1]], R: [[0, 0.5], [0.76, 1]] },
  events: [{ u: 0.02, name: "hit" }], expr: [[0, "shout"], [0.75, "grim"]], hands: [[0, "spread"], [0.2, "open"], [0.8, "fist"]],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.22, ease: "out", pose: {
      pelvisPos: [0, 0.8, -0.05], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.34, 0, 0], upChestRot: [0.3, 0, 0], headRot: [0.05, 0, 0],
      hipL: [0.15, 0, 0.09], kneeL: 0.6, ankleL: -0.3, hipR: [-0.2, 0, -0.09], kneeR: 0.55, ankleR: -0.1,
      ...arms([[0.06, -0.14, 0.2], [1, -0.4, 0]], [[-0.06, -0.12, 0.2], [-1, -0.4, 0]]),
    } },
    { u: 0.5, pose: { pelvisPos: [0, 0.8, -0.03], lowSpineRot: [0.28, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.1, 0, 0], hipL: [0.05, 0, 0.08], kneeL: 0.45, ankleL: -0.3, hipR: [0.02, 0, -0.08], kneeR: 0.4, ankleR: -0.3 } },
    { u: 1, ease: "inOut", pose: { ...RECOIL_END } },
  ],
};
const hitHead = {
  name: "hit_head", label: "Trúng đầu: đầu bật ngửa, lùi một bước", kind: "oneshot", dur: 0.66, base: STAND, recoil: "head",
  root: [{ u: 0, z: 0 }, { u: 0.36, z: -0.24, ease: "out" }, { u: 1, z: -0.28, ease: "out" }],
  contacts: { L: [[0, 0.06], [0.36, 1]], R: [[0, 1]] },
  events: [{ u: 0.02, name: "hit" }], expr: [[0, "blink"], [0.2, "shout"], [0.7, "grim"]], hands: [[0, "spread"], [0.75, "fist"]],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.14, ease: "out", pose: {
      pelvisPos: [0, 0.85, -0.03], pelvisRot: [-0.1, 0.08, 0.03], lowSpineRot: [-0.16, 0.1, 0.04], upChestRot: [-0.2, 0.14, 0.05], headRot: [0.55, 0.42, 0.12],
      ...arms([[0.3, 0.0, 0.18], [1, -0.6, 0]], [[-0.32, 0.02, 0.16], [-1, -0.6, 0]]),
    } },
    { u: 0.34, pose: { pelvisPos: [0, 0.83, -0.02], pelvisRot: [-0.04, 0.04, 0], upChestRot: [-0.08, 0.06, 0], headRot: [0.25, 0.2, 0.06], hipL: [0.2, 0, 0.09], kneeL: 0.45, ankleL: -0.2, hipR: [-0.24, 0, -0.08], kneeR: 0.4, ankleR: 0 } },
    { u: 0.62, pose: { pelvisPos: [0, 0.82, 0], upChestRot: [0.06, 0, 0], headRot: [-0.1, 0.05, 0], hipL: [-0.1, 0, 0.08], kneeL: 0.4, ankleL: -0.3, hipR: [0.06, 0, -0.08], kneeR: 0.35, ankleR: -0.4, ...arms([[0.08, 0.1, 0.3], POLE_L], [[-0.08, 0.1, 0.3], POLE_R]) } },
    { u: 1, ease: "inOut", pose: { ...RECOIL_END } },
  ],
};
// thrown back: two steps back (left, then right), the arms out for balance, caught, upright again
const hitStagger = {
  name: "hit_stagger", label: "Bị đẩy lùi hai bước, dang tay giữ thăng bằng", kind: "oneshot", dur: 1.05, base: STAND, recoil: "hard",
  root: [{ u: 0, z: 0 }, { u: 0.3, z: -0.2, ease: "out" }, { u: 0.62, z: -0.56 }, { u: 1, z: -0.64, ease: "out" }],
  contacts: { L: [[0, 0.04], [0.3, 1]], R: [[0, 0.36], [0.62, 1]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.3, name: "step_L" }, { u: 0.62, name: "step_R" }], expr: [[0, "shout"], [0.3, "panic"], [0.85, "grim"]], hands: "spread",
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.16, ease: "out", pose: {
      pelvisPos: [0, 0.83, -0.04], pelvisRot: [-0.14, 0, 0], lowSpineRot: [-0.14, 0, 0], upChestRot: [-0.2, 0, 0], headRot: [0.3, 0, 0],
      hipL: [0.35, 0, 0.1], kneeL: 0.7, ankleL: 0.2, hipR: [-0.2, 0, -0.1], kneeR: 0.3, ankleR: -0.1,
      ...arms([[0.42, 0.04, 0.14], [1, -0.3, -0.4]], [[-0.42, 0.04, 0.14], [-1, -0.3, -0.4]]),
    } },
    { u: 0.34, pose: { pelvisPos: [0, 0.82, -0.02], pelvisRot: [-0.1, 0, 0.03], upChestRot: [-0.14, 0, 0], headRot: [0.18, 0, 0], hipL: [0.28, 0, 0.1], kneeL: 0.35, ankleL: -0.55, hipR: [-0.38, 0, -0.1], kneeR: 0.35, ankleR: -0.1 } },
    { u: 0.5, pose: { pelvisPos: [0, 0.81, -0.02], pelvisRot: [-0.06, 0, -0.03], hipL: [-0.05, 0, 0.1], kneeL: 0.4, ankleL: -0.3, hipR: [0.05, 0, -0.1], kneeR: 0.8, ankleR: 0.2,
      ...arms([[0.46, 0.0, 0.08], [1, -0.3, -0.4]], [[-0.46, 0.0, 0.08], [-1, -0.3, -0.4]]) } },
    { u: 0.72, pose: { pelvisPos: [0, 0.8, 0], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.08, 0, 0], hipL: [-0.25, 0, 0.09], kneeL: 0.4, ankleL: -0.2, hipR: [0.2, 0, -0.09], kneeR: 0.4, ankleR: -0.55,
      ...arms([[0.3, -0.06, 0.16], POLE_L], [[-0.3, -0.06, 0.16], POLE_R]) } },
    { u: 1, ease: "inOut", pose: { ...RECOIL_END } },
  ],
};

// ===================================================================================================================
// Row 9 — weapon methods with a long thing (bat, pipe, pole: family "bat"), asked for by name only (`auto: false`).
// The shaft is held CROSSWISE: the right fist at the right end, the hand turned so the shaft runs to the left (wristR
// y = +pi/2), the left hand 0.42 along it (`grip`). Neither kills.
// ===================================================================================================================
// the right wrist that lays what the hand holds along `dir` (chest space) for that arm — solved once at load
function wristFor(armR, dir) {
  const z = V(dir).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
  const basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const F = fkPose(sampleClip(defineClip({ name: "_wrist", kind: "pose", base: armR, keys: [] }), 0), D);
  _e.setFromQuaternion(F.elRQ.clone().invert().multiply(F.chestQ.clone().multiply(basis)), "XYZ");
  return [_e.x, _e.y, _e.z].map((v) => Math.round(v * 1000) / 1000);
}
// (the ready hold of `melee_ready`, the shaft pointing forward-up and out to the right — clear of the head)
const READY_ARMS = { shR: [-0.5, 0.55, -0.05], elR: -1.5, shL: [-0.7, -0.6, 0.05], elL: -1.35 };
const READY_M = { ...STAND, lowSpineRot: [0.05, -0.08, 0], upChestRot: [0.06, -0.12, 0], headRot: [-0.04, 0.18, 0], ...READY_ARMS, wristR: wristFor(READY_ARMS, [-0.35, 0.5, 0.8]) };
// crosswise: the shaft runs along the chest's +x (to the left), the hands about shoulder width apart (`grip` 0.36)
const crossWrist = (armR) => wristFor(armR, [1, 0, 0]);
const CROSS_W = 0.18, CROSS_GRIP = 2 * CROSS_W;
const crossAt = (z, y = 0.02) => {
  const R = armTo("R", [-CROSS_W, y, z], [-1, -0.6, -0.3]);
  return { ...armTo("L", [CROSS_W, y, z], [1, -0.6, -0.3]), ...R, wristR: crossWrist(R), wristL: [0, 0, 0] };
};
// fend: the shaft brought across the chest and driven out into the body that comes — it is shoved off (a stagger)
const fend = {
  name: "fend", label: "Gạt đẩy bằng cán (cầm ngang, không giết)", kind: "oneshot", dur: 0.82, base: READY_M, previewFrom: "idle_alert",
  root: [{ u: 0.1, z: 0 }, { u: 0.46, z: 0.24, ease: "inOut" }, { u: 1, z: 0.24 }], contacts: { L: [[0, 0.12], [0.42, 1]], R: [[0, 0.6], [0.84, 1]] },
  strike: { u: 0.46, limb: "handR", offset: [CROSS_W, 0.02, 0], surface: 0.09, keepHand: true }, range: 0.58, level: "mid", family: "bat", blow: "fend", grip: CROSS_GRIP,
  auto: false, result: "stagger", knockBack: 2.6, weapon: false,
  events: [{ u: 0.2, name: "windup" }, { u: 0.46, name: "strike" }, { u: 0.76, name: "recover" }],
  expr: [[0, "grim"], [0.3, "shout"], [0.72, "grim"]], hands: "grip",
  keys: [
    { u: 0, pose: { ...READY_M } },
    // (the shaft comes across in front of the chest, then the arms drive it out nearly straight — the back stays up)
    { u: 0.26, ease: "out", pose: { pelvisPos: [0, 0.83, -0.03], lowSpineRot: [-0.02, 0, 0], upChestRot: [-0.02, 0, 0], headRot: [-0.06, 0, 0], ...crossAt(0.28, 0.06), ...LEG.swing } },
    { u: 0.4, ease: "in", pose: { ...crossAt(0.48, 0.0) } },
    { u: 0.46, ease: "in", pose: { pelvisPos: [0, 0.8, 0.08], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.14, 0, 0], ...crossAt(0.48, 0.0), ...LEG.lunge } },
    { u: 0.62, pose: { pelvisPos: [0, 0.8, 0.08], lowSpineRot: [0.08, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.12, 0, 0], ...crossAt(0.47, 0.0), ...LEG.lunge } },
    { u: 0.84, pose: { pelvisPos: [0, 0.85, 0.02], lowSpineRot: [0.06, -0.04, 0], upChestRot: [0.06, -0.08, 0], headRot: [-0.06, 0.1, 0], ...crossAt(0.3, 0.04), ...LEG.stand } },
    { u: 1, ease: "inOut", pose: { ...READY_M } },
  ],
};
// pin: the shaft across the chest of the one in front, driven in and pressed — it is held flat against what is
// behind it (a wall) for `holdFor` seconds (`pin_hold`), its side is `z_pinned`. Ends in the press.
const PIN = {
  ...READY_M, pelvisPos: [0, 0.76, 0.05], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.1, 0.18, 0],
  hipL: [-0.62, 0, 0.1], kneeL: 0.78, ankleL: -0.16, hipR: [0.3, 0, -0.1], kneeR: 0.2, ankleR: -0.5, ...crossAt(0.48, 0.1),
};
const pin = {
  name: "pin", label: "Ghim vào tường bằng cán (đè giữ)", kind: "oneshot", dur: 0.8, base: READY_M, previewFrom: "idle_alert", previewThen: "pin_hold",
  root: [{ u: 0.08, z: 0 }, { u: 0.5, z: 0.3, ease: "inOut" }, { u: 1, z: 0.34, ease: "out" }], contacts: { L: [[0, 0.1], [0.46, 1]], R: [[0, 0.58], [0.86, 1]] },
  strike: { u: 0.5, limb: "handR", offset: [CROSS_W, 0.0, 0], surface: 0.09, keepHand: true }, range: 0.54, level: "mid", family: "bat", blow: "pin", grip: CROSS_GRIP,
  auto: false, result: "pin", weapon: false, hold: "pin_hold", holdFor: 2.0,
  holds: [{ limb: "handR", point: "chest", offset: [CROSS_W, 0.0, 0], u0: 0.5, u1: "hold", surface: 0.09, hand: "grip", lean: 0.15, keepHand: true }],
  events: [{ u: 0.2, name: "windup" }, { u: 0.5, name: "strike" }],
  expr: [[0, "grim"], [0.3, "shout"], [0.8, "grim"]], hands: "grip",
  keys: [
    { u: 0, pose: { ...READY_M } },
    { u: 0.28, ease: "out", pose: { pelvisPos: [0, 0.83, -0.02], lowSpineRot: [0.02, 0, 0], upChestRot: [0.0, 0, 0], headRot: [-0.1, 0.06, 0], ...crossAt(0.26), ...LEG.swing } },
    { u: 0.5, ease: "in", pose: { ...PIN, pelvisPos: [0, 0.8, 0.06] } },
    { u: 1, ease: "out", pose: { ...PIN } },
  ],
};
const pinHold = {
  name: "pin_hold", label: "Đè giữ bằng cán (dồn sức)", kind: "pose", dur: 1.2, base: PIN, contacts: BOTH, expr: "grim", hands: "grip", grip: CROSS_GRIP,
  keys: [
    // he drives it in (the hips 3 cm and the hands ~6 cm forward, at chest height), eases off, drives again — a press
    // every 0.6 s; the back foot stays flat on the floor
    { u: 0, pose: { pelvisPos: [0, 0.76, 0.03], lowSpineRot: [0.06, 0, 0], headRot: [-0.1, 0.16, 0], ...crossAt(0.45, 0.1) } },
    { u: 0.25, ease: "in", pose: { pelvisPos: [0.005, 0.75, 0.06], lowSpineRot: [0.13, 0.03, 0], headRot: [-0.14, 0.22, 0.04], ...crossAt(0.52, 0.1) } },
    { u: 0.5, pose: { pelvisPos: [0, 0.76, 0.03], lowSpineRot: [0.06, 0, 0], headRot: [-0.1, 0.16, 0], ...crossAt(0.45, 0.1) } },
    { u: 0.75, ease: "in", pose: { pelvisPos: [-0.005, 0.75, 0.06], lowSpineRot: [0.13, -0.03, 0], headRot: [-0.14, 0.12, -0.04], ...crossAt(0.52, 0.1) } },
  ],
};
// the dead, pinned: the back flat on the wall, the shoulders pushing off it, the FACE straining at the pinner to bite
// (owner bite rule: the face leads, the hands grab — it never bows its head), the knees working
const Z_PIN = {
  pelvisPos: [0, 0.82, -0.02], pelvisRot: [-0.04, 0, 0], lowSpineRot: [-0.06, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.36, 0, 0],
  hipL: [-0.12, 0.05, 0.12], kneeL: 0.3, ankleL: -0.18, hipR: [-0.1, -0.05, -0.12], kneeR: 0.28, ankleR: -0.18,
  shL: [-1.0, -0.3, 0.3], elL: -0.5, shR: [-1.0, 0.3, -0.3], elR: -0.5,
};
// (a thrust: the neck and the upper chest drive the face forward, the jaw first — the head tips back as it goes, so it
// stays upright and the mouth leads; one to each side, every 0.4 s)
const Z_THRUST = (s) => ({ lowSpineRot: [0.0, 0.04 * s, 0], upChestRot: [0.24, 0.1 * s, 0.04 * s], headRot: [-0.58, -0.14 * s, 0.06 * s] });
const zPinned = {
  name: "z_pinned", label: "Zombie bị ghim vào tường: giãy, mặt chồm tới cắn", kind: "pose", dur: 0.8, base: Z_PIN, contacts: BOTH, expr: [[0, "bite_open"], [0.2, "bite_snap"], [0.4, "bite_open"], [0.7, "bite_snap"], [0.9, "bite_open"]], hands: "claw",
  keys: [
    { u: 0, pose: { lowSpineRot: [-0.06, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.36, 0, 0], kneeL: 0.3, kneeR: 0.28, shL: [-1.0, -0.3, 0.3], shR: [-1.0, 0.3, -0.3], pelvisPos: [0, 0.82, -0.02] } },
    { u: 0.22, ease: "in", pose: { ...Z_THRUST(1), kneeL: 0.42, shL: [-1.15, -0.3, 0.2], shR: [-0.88, 0.3, -0.4], pelvisPos: [0.015, 0.81, -0.01] } },
    { u: 0.5, pose: { lowSpineRot: [-0.06, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.36, 0, 0], kneeL: 0.32, kneeR: 0.3, shL: [-0.97, -0.3, 0.3], shR: [-1.0, 0.3, -0.3], pelvisPos: [0, 0.82, -0.02] } },
    { u: 0.72, ease: "in", pose: { ...Z_THRUST(-1), kneeR: 0.42, shL: [-0.88, -0.3, 0.4], shR: [-1.15, 0.3, -0.2], pelvisPos: [-0.015, 0.81, -0.01] } },
  ],
};

// ===================================================================================================================
// Row 13 — the living on the floor (on the back = the engine's supine pose: head toward the root's -z, feet toward +z,
// where the threat is). The body rests on the ground (groundK 1); nothing is pinned.
// ===================================================================================================================
const SUPINE_L = {
  pelvisPos: [0, 0.12, 0], pelvisRot: [-1.571, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.1, 0.2, 0],
  hipL: [-0.08, 0, 0.18], kneeL: 0.14, ankleL: 0.5, hipR: [-0.22, 0, -0.25], kneeR: 0.5, ankleR: 0.4,
  shL: [0.04, 0, 0.95], elL: -0.14, shR: [0.05, 0, -1.1], elR: -0.2, groundK: 1, shadowScale: 1.5,
};
// guard: flat on the back, the head and the shoulders just off the floor, knees up, the forearms crossed in front of the face, working against what is on top
const G_GUARD = {
  ...SUPINE_L, lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.5, 0.15, 0],
  hipL: [-1.2, 0, 0.18], kneeL: 1.6, ankleL: -0.35, hipR: [-1.0, 0, -0.18], kneeR: 1.35, ankleR: -0.25,
  ...arms([[-0.03, 0.44, 0.38], [1, -0.6, 0.2]], [[0.03, 0.4, 0.4], [-1, -0.6, 0.2]]), wristL: [0.3, 0, 0], wristR: [0.3, 0, 0],
};
const groundGuard = {
  name: "ground_guard", label: "Nằm ngửa: co gối, hai tay chắn trước mặt (giãy)", kind: "pose", dur: 1.15, base: G_GUARD, contacts: { L: [], R: [] }, expr: "panic", hands: "fist",
  keys: [
    { u: 0, pose: { pelvisRot: [-1.571, 0, 0], upChestRot: [0.12, 0, 0], kneeR: 1.35, hipR: [-1.0, 0, -0.18], ...arms([[-0.03, 0.44, 0.38], [1, -0.6, 0.2]], [[0.03, 0.4, 0.4], [-1, -0.6, 0.2]]) } },
    { u: 0.3, ease: "in", pose: { pelvisRot: [-1.571, 0.08, 0.04], upChestRot: [0.16, -0.1, 0], kneeR: 1.0, hipR: [-1.3, 0, -0.18], ...arms([[-0.02, 0.42, 0.46], [1, -0.6, 0.2]], [[0.05, 0.38, 0.47], [-1, -0.6, 0.2]]) } },
    { u: 0.55, pose: { pelvisRot: [-1.571, 0, 0], upChestRot: [0.1, 0.02, 0], kneeR: 1.45, hipR: [-0.95, 0, -0.18], ...arms([[-0.03, 0.45, 0.36], [1, -0.6, 0.2]], [[0.03, 0.41, 0.38], [-1, -0.6, 0.2]]) } },
    { u: 0.8, ease: "in", pose: { pelvisRot: [-1.571, -0.08, -0.04], upChestRot: [0.16, 0.1, 0], kneeL: 1.25, hipL: [-1.35, 0, 0.18], ...arms([[-0.05, 0.4, 0.47], [1, -0.6, 0.2]], [[0.02, 0.43, 0.45], [-1, -0.6, 0.2]]) } },
  ],
};
// pushing off from below: both palms up into the chest / shoulders of the one on top (a `hold` contact with `strut`
// keeps it at arm's length), the right foot drawn up and driving into it, the face turned away from the teeth
const G_PUSH = {
  ...SUPINE_L, lowSpineRot: [0.08, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.35, 0.5, 0.1],
  hipL: [-1.1, 0, 0.18], kneeL: 1.5, ankleL: -0.3, hipR: [-1.75, 0, -0.12], kneeR: 1.3, ankleR: 0.2,
  ...arms([[0.12, 0.3, 0.5], [1, -0.8, 0]], [[-0.12, 0.3, 0.5], [-1, -0.8, 0]]), wristL: [-0.8, 0, 0], wristR: [-0.8, 0, 0],
};
const groundPushOff = {
  name: "ground_push_off", label: "Nằm ngửa: hai tay + chân đẩy kẻ đè lên ra", kind: "pose", dur: 0.95, base: G_PUSH, contacts: { L: [], R: [] }, expr: "shout", hands: "flat",
  // (as an `attack` it throws off the one on top: a push -> its knockdown; never picked by `move: "auto"`)
  strike: { u: 0.3, limb: "handR", both: true, freeze: true }, range: 0.5, level: "low", family: "unarmed", blow: "push", push: true, auto: false,
  events: [{ u: 0.3, name: "kick_R" }],
  keys: [
    { u: 0, pose: { upChestRot: [0.08, 0, 0], kneeR: 1.3, hipR: [-1.75, 0, -0.12], ...arms([[0.12, 0.3, 0.46], [1, -0.8, 0]], [[-0.12, 0.3, 0.46], [-1, -0.8, 0]]) } },
    { u: 0.3, ease: "out", pose: { upChestRot: [0.12, 0, 0], kneeR: 0.1, hipR: [-0.72, 0, -0.12], ankleR: -0.3, ...arms([[0.12, 0.32, 0.52], [1, -0.8, 0]], [[-0.12, 0.32, 0.52], [-1, -0.8, 0]]) } },
    { u: 0.62, pose: { upChestRot: [0.06, 0, 0], kneeR: 1.45, hipR: [-1.8, 0, -0.12], ...arms([[0.12, 0.29, 0.42], [1, -0.8, 0]], [[-0.12, 0.29, 0.42], [-1, -0.8, 0]]) } },
  ],
};
// roll away to its left and up onto hands and knees. Three phases: (1) still on the back it gathers itself while the
// root turns half round (the pelvis turns back by as much about the world's vertical — nothing moves on screen: the
// clip changes frame so that it can end facing its root), (2) the roll over the left side onto the front, (3) up onto
// hands and knees, the head away from where the threat was. The root then faces away from the threat: the next
// segment turns it round (a stand with `yaw`), or it crawls / gets up (`getup_kneel`) that way.
const ALL4 = {
  pelvisPos: [0, 0.53, 0], pelvisRot: [1.28, 0, 0], lowSpineRot: [0.0, 0, 0], upChestRot: [-0.04, 0, 0], headRot: [-0.6, 0, 0],
  hipL: [-1.28, 0, 0.05], kneeL: 1.57, ankleL: 0.9, hipR: [-1.28, 0, -0.05], kneeR: 1.57, ankleR: 0.9,
  shL: [-1.22, 0, 0.04], elL: -0.12, shR: [-1.22, 0, -0.04], elR: -0.12, groundK: 0, shadowScale: 1.4,
};
const TUCK = { lowSpineRot: [0.2, 0, 0], upChestRot: [0.2, 0, 0], headRot: [0.3, 0, 0], hipL: [-1.0, 0, 0.14], kneeL: 1.5, ankleL: 0, hipR: [-1.1, 0, -0.14], kneeR: 1.6, ankleR: 0,
  ...arms([[0.05, 0.2, 0.3], [1, -0.6, 0.2]], [[-0.05, 0.2, 0.3], [-1, -0.6, 0.2]]) };
const groundRollAway = {
  name: "ground_roll_away", label: "Lăn sang trái, chống tay và gối dậy", kind: "oneshot", dur: 1.6, base: SUPINE_L,
  root: [{ u: 0, x: 0, z: 0, yaw: 0 }, { u: 0.4, x: 0, z: 0, yaw: Math.PI, ease: "inOut" }, { u: 0.44, x: 0, z: 0, yaw: Math.PI }, { u: 0.74, x: 0.48, z: 0, yaw: Math.PI, ease: "inOut" }, { u: 1, x: 0.52, z: 0, yaw: Math.PI, ease: "out" }],
  contacts: { L: [], R: [] }, events: [{ u: 0.5, name: "roll" }, { u: 0.74, name: "hit_ground" }], expr: [[0, "panic"], [0.8, "grim"]], hands: [[0, "fist"], [0.7, "flat"]],
  keys: [
    { u: 0, pose: { ...SUPINE_L } },
    // (1) the frame change: pelvis z = -(root yaw) while the body lies flat on its back
    { u: 0.4, ease: "inOut", pose: { ...TUCK, pelvisRot: [-1.571, 0, -Math.PI] } },
    { u: 0.41, ease: "hold", pose: { pelvisRot: [1.571, Math.PI, 0] } },
    // (2) over the left side (y: pi -> 2 pi) onto the front
    { u: 0.58, pose: { pelvisPos: [0, 0.18, 0], pelvisRot: [1.571, Math.PI * 1.5, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [0.2, 0, 0], groundK: 1 } },
    { u: 0.74, ease: "out", pose: { pelvisPos: [0, 0.14, 0], pelvisRot: [1.571, Math.PI * 2, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.0, 0, 0], headRot: [-0.4, 0, 0],
      hipL: [-0.12, 0, 0.08], kneeL: 0.3, ankleL: 0.7, hipR: [-0.1, 0, -0.08], kneeR: 0.25, ankleR: 0.7, shL: [-0.25, 0, 0.12], elL: -1.9, shR: [-0.25, 0, -0.12], elR: -1.9, groundK: 1 } },
    // (3) up onto hands and knees
    { u: 1, ease: "inOut", pose: { ...ALL4, pelvisRot: [ALL4.pelvisRot[0], Math.PI * 2, 0] } },
  ],
};
// from hands and knees: the hands stay down while the right knee comes forward, then up on one knee (the left shin flat
// on the floor), then onto the feet and into the brace (facing where the head was)
const getupKneel = {
  name: "getup_kneel", label: "Từ bò bốn chân đứng dậy (qua quỳ một gối)", kind: "oneshot", dur: 1.1, base: ALL4,
  root: [{ u: 0.36, z: 0 }, { u: 0.9, z: 0.2, ease: "inOut" }], contacts: { L: [[0.82, 1]], R: [[0.42, 1]] },
  events: [{ u: 0.42, name: "step_R" }, { u: 0.9, name: "on_feet" }], expr: [[0, "grim"]], hands: [[0, "flat"], [0.5, "fist"]],
  keys: [
    { u: 0, pose: { ...ALL4 } },
    { u: 0.22, pose: { pelvisPos: [0, 0.52, -0.02], pelvisRot: [1.2, 0, 0], hipL: [-1.2, 0, 0.05], kneeL: 1.57, ankleL: 0.9, hipR: [-1.9, 0, -0.05], kneeR: 2.1, ankleR: 0.3,
      shL: [-1.12, 0, 0.04], elL: -0.12, shR: [-1.12, 0, -0.04], elR: -0.12 } },
    { u: 0.42, pose: {
      pelvisPos: [0, 0.51, 0.02], pelvisRot: [0.15, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.2, 0, 0],
      hipL: [0.05, 0, 0.08], kneeL: 1.37, ankleL: 0.7, hipR: [-1.72, 0, -0.08], kneeR: 1.57, ankleR: 0.0,
      ...arms([[0.12, 0.06, 0.3], POLE_L], [[-0.12, 0.06, 0.3], POLE_R]), groundK: 0,
    } },
    { u: 0.7, pose: {
      pelvisPos: [0, 0.74, 0.03], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.1, 0, 0],
      hipL: [-0.25, 0, 0.1], kneeL: 0.9, ankleL: 0.2, hipR: [-0.75, 0, -0.1], kneeR: 0.9, ankleR: -0.25, ...arms([[0.1, 0.22, 0.3], POLE_L], [[-0.1, 0.24, 0.24], POLE_R]),
    } },
    { u: 1, ease: "inOut", pose: { ...BRACE, groundK: 0 } },
  ],
};
// a fast get-up from the back: sits up onto the right hand behind it, the left foot planted, the hips lifted, the right
// leg swept back under, up into a lunge and onto the feet — the eyes on the threat all the way
const getupFast = {
  name: "getup_fast", label: "Bật dậy nhanh từ nằm ngửa (chống tay, rút chân)", kind: "oneshot", dur: 1.15, base: SUPINE_L,
  root: [{ u: 0.3, z: 0 }, { u: 1, z: 0.26, ease: "inOut" }], contacts: { L: [[0.2, 1]], R: [[0.66, 1]] },
  events: [{ u: 0.2, name: "sit_up" }, { u: 0.66, name: "step_R" }, { u: 0.92, name: "on_feet" }], expr: [[0, "panic"], [0.5, "grim"]], hands: [[0, "flat"], [0.7, "fist"]],
  keys: [
    { u: 0, pose: { ...SUPINE_L } },
    { u: 0.2, ease: "out", pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [-0.95, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.22, 0, 0], headRot: [0.12, 0, 0],
      hipL: [-1.3, 0, 0.14], kneeL: 1.9, ankleL: 0.25, hipR: [-0.6, 0, -0.14], kneeR: 0.15, ankleR: 0.5,
      shR: [0.75, 0, -0.35], elR: -0.12, ...armTo("L", [0.1, 0.24, 0.32], POLE_L), groundK: 1,
    } },
    { u: 0.42, pose: {
      pelvisPos: [0, 0.35, -0.04], pelvisRot: [-0.35, 0, 0.12], lowSpineRot: [0.3, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.1, 0, 0],
      hipL: [-1.6, 0, 0.12], kneeL: 1.9, ankleL: -0.1, hipR: [0.2, 0, -0.12], kneeR: 1.55, ankleR: 1.9,
      shR: [0.2, 0, -0.32], elR: -0.05, ...armTo("L", [0.1, 0.24, 0.32], POLE_L), groundK: 0.3,
    } },
    { u: 0.66, pose: {
      pelvisPos: [0, 0.56, -0.06], pelvisRot: [0.18, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.15, 0, 0],
      hipL: [-1.35, 0, 0.1], kneeL: 1.55, ankleL: -0.2, hipR: [0.3, 0, -0.1], kneeR: 1.35, ankleR: -0.35,
      ...armTo("L", [0.08, 0.24, 0.32], POLE_L), ...armTo("R", [-0.08, 0.2, 0.26], POLE_R), groundK: 0,
    } },
    { u: 0.84, pose: { pelvisPos: [0, 0.76, -0.02], pelvisRot: [0.1, 0, 0], hipL: [-0.6, 0, 0.1], kneeL: 0.9, ankleL: -0.3, hipR: [0.1, 0, -0.1], kneeR: 0.6, ankleR: -0.5 } },
    { u: 1, ease: "inOut", pose: { ...BRACE, groundK: 0 } },
  ],
};

// ===================================================================================================================
// Fire extinguisher base blows (FX Phase F8, docs/h3-fx-roadmap.md §10): family "ext", both hands on the bottle
// ===================================================================================================================
const EXT_READY = {
  ...BRACE,
  ...arms([[-0.02, 0.14, 0.34], POLE_L], [[-0.14, 0.08, 0.18], POLE_R]),
  wristL: [0.3, 0, 0], wristR: [0.6, 0, 0],
};
const extRam = blow({
  name: "ext_ram", label: "Bình chữa cháy: húc thẳng bằng đáy bình", limb: "handR", family: "ext", blow: "thrust",
  level: "high", range: 0.96, dur: 0.72, strikeU: 0.46, step: 0.22, ready: EXT_READY,
  extra: { weapon: true, twoHanded: true, prop: "ext_ram", strike: { u: 0.46, limb: "handR", tip: [0, 0, 0.36], both: true } },
  wind: { pelvisPos: [0, 0.8, -0.02], lowSpineRot: [0.04, -0.1, 0], upChestRot: [0.06, -0.12, 0], ...arms([[-0.02, 0.16, 0.24], POLE_L], [[-0.12, 0.12, 0.12], POLE_R]), wristL: [0.3, 0, 0], wristR: [0.7, 0, 0] },
  hit: { pelvisPos: [0, 0.79, 0.06], pelvisRot: [0.08, -0.05, 0], lowSpineRot: [0.12, 0.08, 0], upChestRot: [0.14, 0.12, 0], headRot: [-0.2, -0.08, 0], ...LEGS_IN, ...arms([[-0.04, 0.42, 0.44], POLE_L], [[-0.12, 0.38, 0.32], POLE_R]), wristL: [0.3, 0, 0], wristR: [1.1, 0, 0] },
  follow: { pelvisPos: [0, 0.8, 0.05], upChestRot: [0.12, 0.08, 0], ...arms([[-0.04, 0.36, 0.38], POLE_L], [[-0.12, 0.32, 0.26], POLE_R]), wristL: [0.3, 0, 0], wristR: [1.0, 0, 0] },
});
const extSmash = blow({
  name: "ext_smash", label: "Bình chữa cháy: giơ lên giáng xuống đầu", limb: "handR", family: "ext", blow: "down",
  level: "high", range: 0.92, dur: 0.88, strikeU: 0.5, windU: 0.28, step: 0.2, ready: EXT_READY,
  extra: { weapon: true, twoHanded: true, prop: "ext_ram", strike: { u: 0.5, limb: "handR", tip: [0, 0, 0.36], both: true } },
  wind: { pelvisPos: [0, 0.84, -0.02], lowSpineRot: [-0.08, 0, 0], upChestRot: [-0.12, 0, 0], headRot: [0.12, 0, 0], shL: [-2.1, 0, 0.12], elL: -0.9, shR: [-2.1, 0, -0.12], elR: -0.9, wristL: [0.3, 0, 0], wristR: [0.7, 0, 0] },
  hit: { pelvisPos: [0, 0.77, 0.04], pelvisRot: [0.1, 0, 0], lowSpineRot: [0.2, 0, 0], upChestRot: [0.24, 0, 0], headRot: [-0.3, 0, 0], ...LEGS_IN, ...arms([[0.04, 0.28, 0.42], POLE_L], [[-0.08, 0.26, 0.32], POLE_R]), wristL: [0.4, 0, 0], wristR: [0.9, 0, 0] },
  follow: { pelvisPos: [0, 0.76, 0.05], lowSpineRot: [0.24, 0, 0], upChestRot: [0.26, 0, 0], ...arms([[0.04, 0.14, 0.38], POLE_L], [[-0.08, 0.12, 0.28], POLE_R]), wristL: [0.4, 0, 0], wristR: [0.9, 0, 0] },
});
const extHook = blow({
  name: "ext_hook", label: "Bình chữa cháy: vung ngang", limb: "handR", family: "ext", blow: "side",
  level: "high", range: 0.95, dur: 0.82, strikeU: 0.48, windU: 0.25, step: 0.18, ready: EXT_READY,
  extra: { weapon: true, twoHanded: true, prop: "ext_ram", strike: { u: 0.48, limb: "handR", tip: [0, 0, 0.36], both: true } },
  wind: { pelvisPos: [0, 0.8, -0.02], pelvisRot: [0.06, -0.28, 0], lowSpineRot: [0.06, -0.18, 0], upChestRot: [0.08, -0.26, 0], headRot: [-0.1, 0.4, 0], ...arms([[-0.08, 0.24, 0.28], POLE_L], [[-0.22, 0.22, 0.14], POLE_R]), wristR: [0.8, 0, 0] },
  hit: { pelvisPos: [0, 0.79, 0.04], pelvisRot: [0.08, 0.16, 0], lowSpineRot: [0.12, 0.18, 0], upChestRot: [0.14, 0.26, 0], headRot: [-0.2, -0.35, 0], ...LEGS_IN, ...arms([[0.02, 0.4, 0.42], POLE_L], [[-0.08, 0.38, 0.32], POLE_R]), wristR: [1.0, 0, 0] },
  follow: { pelvisPos: [0, 0.8, 0.04], pelvisRot: [0.08, 0.26, 0], upChestRot: [0.14, 0.34, 0], headRot: [-0.18, -0.45, 0], ...arms([[0.12, 0.36, 0.34], POLE_L], [[0.0, 0.34, 0.24], POLE_R]), wristR: [1.0, 0, 0] },
});
const extDrop = blow({
  name: "ext_drop", label: "Bình chữa cháy: nện xuống mục tiêu dưới sàn", limb: "handR", family: "ext", blow: "down",
  level: "floor", range: 0.82, dur: 0.92, strikeU: 0.52, windU: 0.28, step: 0.2, ready: EXT_READY,
  extra: { weapon: true, twoHanded: true, prop: "ext_ram", strike: { u: 0.52, limb: "handR", tip: [0, 0, 0.36], both: true } },
  wind: { pelvisPos: [0, 0.83, -0.02], lowSpineRot: [-0.04, 0, 0], upChestRot: [-0.08, 0, 0], headRot: [0.35, 0, 0], shL: [-2.0, 0, 0.12], elL: -0.9, shR: [-2.0, 0, -0.12], elR: -0.9, wristR: [0.7, 0, 0] },
  hit: { pelvisPos: [0, 0.62, 0.04], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.38, 0, 0], upChestRot: [0.38, 0, 0], headRot: [-0.45, 0, 0], hipL: [-1.15, 0, 0.1], kneeL: 1.15, ankleL: -0.12, hipR: [0.05, 0, -0.1], kneeR: 0.95, ankleR: -0.75, ...arms([[0.04, 0.06, 0.42], POLE_L], [[-0.08, 0.04, 0.34], POLE_R]), wristR: [0.8, 0, 0] },
  follow: { pelvisPos: [0, 0.62, 0.04], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.4, 0, 0], upChestRot: [0.4, 0, 0], ...arms([[0.04, 0.04, 0.4], POLE_L], [[-0.08, 0.02, 0.32], POLE_R]), wristR: [0.8, 0, 0] },
});

export const COMBAT2_CLIPS = [
  brace, braceLow, punchJab, punchCross, punchHook, punchUppercut, elbow, kneeClinch, kickSide,
  extRam, extSmash, extHook, extDrop,
  fend, pin, pinHold, zPinned,
  groundGuard, groundPushOff, groundRollAway, getupKneel, getupFast,
  hitGut, hitHead, hitStagger,
];
