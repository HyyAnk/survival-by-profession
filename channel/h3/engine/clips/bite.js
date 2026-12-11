// Bites on the living (2026-12-10): the dead get hold of a LIVING one and bite; the living hold the face off, struggle,
// break free, are pulled down, are bitten. Two bodies, the reverse of wave 4 (clips/twobody.js: the living hold the dead).
// Hand-keyed for this rig (a head 45 cm across on a short body) — never motion capture for grapples (moves-roadmap.md).
//
// How the pair is wired (no new engine code): the dead one plays a z_* pose loop here and gets a `bite` contact (its face
// strains at a part of the prey, its hands grab — `hands: [pointL, pointR]`); the living one plays its pose loop here and
// gets `hold` contacts on the dead one — with `strut` for an arm that holds the face OFF (the forearm across the throat,
// the palm on the face): the held spot cannot come closer than that arm lets it. A bite LANDS when the holds end (or there
// are none: from behind, on a raised arm, on one pinned under it). Scene JSON: docs/h3-architecture.md "Bites on the
// living"; test stage pipeline/h3/motion-bite-living.mjs.
//
// Owner rules: the dead lunge to BITE — the face always thrusts at the prey (jaw first, the head tipped back so the mouth
// leads; never a bow), the hands grab and cling, no human martial moves (claws, grabs, bites only — every dead clip here
// is z_*, none has a `strike`); cartoon, never gory (no blood, no wound: a bite is a snap of the jaws and a recoil);
// standing bodies overlap ≤ 10 %; the dead never speak.
//
// Conventions as human.js / combat2.js (shoulder x < 0 = arm forward / up, z = spread (left +); elbow < 0 = bent; hip x < 0
// = thigh forward, knee > 0 = bent, ankle > 0 = toe down; spine x > 0 = bend forward, y > 0 = turn to its left, z > 0 = lean
// to its right; head x < 0 = tip back). Arms placed by `armTo` in CHEST space (+x its left, +y up, +z forward; shoulders
// (±0.15, 0.22, 0), head centre (0, 0.5, 0), radius 0.215), solved once at load with the core's arm IK.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { ZOMBIE_STAND as ZSTAND } from "./zombie.js";
import { LEG } from "./combat.js";
import { BRACE } from "./combat2.js";

const D = dimsForRig(null);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;
/** The wrist at `hand` (chest space), the elbow toward `pole` -> { shX, elX } (the Euler triplet nearest `ref`). */
function armTo(side, hand, pole, ref = side === "L" ? [-1.1, 0, 0.2] : [-1.1, 0, -0.2]) {
  const s = solveArm(side === "L" ? D.shL : D.shR, new THREE.Vector3(...hand), new THREE.Vector3(...pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
const arms = (L, R) => ({ ...(L ? armTo("L", ...L) : {}), ...(R ? armTo("R", ...R) : {}) });
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const NONE = { L: [], R: [] };
const SNAP = (n, u0 = 0) => Array.from({ length: n }, (_, i) => [u0 + i / n, i % 2 ? "bite_open" : "bite_snap"]);

// ===================================================================================================================
// The dead
// ===================================================================================================================
// --- z_clinch_bite: face to face with a living one on its feet, both hands clamped on its shoulders / collar, the legs
// driving, the face thrusting in jaw-first, one side then the other (every 0.45 s). With a `bite` contact (point "neck"
// or "shoulderL" / "shoulderR", hands ["shoulderR", "shoulderL"]) the bite layer aims the torso and the face; the
// living one's `forearm_bar` / `held_struggle` holds (strut) keep the face off until they let go. Stand it ~0.6 m from
// the prey (root to root, figure metres x scale).
const Z_CL = {
  ...ZSTAND, pelvisPos: [0, 0.79, 0], pelvisRot: [0.16, 0, 0.03], lowSpineRot: [0.2, 0, -0.03], upChestRot: [0.16, 0, 0], headRot: [-0.42, 0, 0.08],
  hipL: [-0.5, 0, 0.1], kneeL: 0.64, ankleL: -0.16, hipR: [0.24, 0.1, -0.1], kneeR: 0.42, ankleR: -0.5,
  ...arms([[0.17, 0.18, 0.42], [1, -0.8, 0]], [[-0.17, 0.18, 0.42], [-1, -0.8, 0]]),
};
// a thrust: the upper chest drives the face in, the head tips back as it goes (the mouth leads), to one side
const Z_THRUST = (s) => ({ lowSpineRot: [0.27, 0.04 * s, -0.03], upChestRot: [0.3, 0.1 * s, 0.04 * s], headRot: [-0.62, -0.14 * s, 0.08 + 0.05 * s] });
const Z_BACKOFF = { lowSpineRot: [0.18, 0, -0.03], upChestRot: [0.12, 0, 0], headRot: [-0.38, 0, 0.08] };
const zClinchBite = {
  name: "z_clinch_bite", label: "Zombie túm vai người sống, chồm mặt cắn liên tục", kind: "pose", dur: 0.9, base: Z_CL, contacts: BOTH,
  expr: SNAP(4), hands: "claw", events: [{ u: 0.22, name: "snap" }, { u: 0.72, name: "snap" }],
  keys: [
    { u: 0, pose: { ...Z_BACKOFF, pelvisPos: [0, 0.79, 0], kneeL: 0.64, kneeR: 0.42 } },
    { u: 0.22, ease: "in", pose: { ...Z_THRUST(1), pelvisPos: [0.012, 0.775, 0.06], kneeL: 0.76, kneeR: 0.34 } },
    { u: 0.45, pose: { ...Z_BACKOFF, pelvisPos: [0, 0.79, 0.01], kneeL: 0.66, kneeR: 0.42 } },
    { u: 0.72, ease: "in", pose: { ...Z_THRUST(-1), pelvisPos: [-0.012, 0.775, 0.06], kneeL: 0.78, kneeR: 0.32 } },
  ],
};
// --- z_grab_front: from a stand or a shamble, the arms come up and forward, a step in, the hands clamp on the shoulders
// (event `grab`) and it pulls itself in — then `z_clinch_bite`. Start it ~0.85 m from the prey (it steps 0.26).
const zGrabFront = {
  name: "z_grab_front", label: "Zombie vồ túm vai người sống từ phía trước", kind: "oneshot", dur: 0.72, base: ZSTAND, then: "z_clinch_bite", previewFrom: "z_shamble",
  root: [{ u: 0, z: 0 }, { u: 0.55, z: 0.24, ease: "inOut" }, { u: 1, z: 0.26 }], contacts: { L: [[0, 0.12], [0.52, 1]], R: [[0, 1]] },
  expr: [[0, "dead_snarl"], [0.2, "bite_open"], [0.62, "bite_snap"], [0.74, "bite_open"]], hands: [[0, "claw"], [0.2, "reach"], [0.56, "claw"]],
  events: [{ u: 0.56, name: "grab" }],
  keys: [
    { u: 0, pose: { ...ZSTAND } },
    { u: 0.34, ease: "out", pose: {
      pelvisPos: [0, 0.81, 0.02], pelvisRot: [0.12, 0, 0.02], lowSpineRot: [0.16, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.4, 0, 0.06],
      ...LEG.swing, ...arms([[0.22, 0.3, 0.46], [1, -0.4, -0.2]], [[-0.22, 0.3, 0.46], [-1, -0.4, -0.2]]),
    } },
    { u: 0.56, ease: "in", pose: { ...Z_CL, ...Z_THRUST(1), pelvisPos: [0, 0.78, 0.05] } },
    { u: 1, pose: { ...Z_CL } },
  ],
};

// --- z_back_bite: from behind (it goes on from `z_grab_back`'s end pose): the arms locked round the prey's chest, the
// face driving down past the prey's head at its shoulder and neck, gnawing — a `bite` contact (point "shoulderL" or
// "shoulderR", hands false) aims the face; two `hold`s put the hands on the prey's chest (offset ±0.11 across its front).
// Stand it ~0.42 m behind the prey, the same way round.
const Z_BK = {
  ...ZSTAND, pelvisPos: [0, 0.8, 0.1], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.5, 0, 0.15],
  shL: [-1.35, 0, -0.25], elL: -1.35, shR: [-1.35, 0, 0.25], elR: -1.35, ...LEG.lunge,
};
const zBackBite = {
  name: "z_back_bite", label: "Zombie ôm chặt từ sau, cắn vào vai / cổ", kind: "pose", dur: 1.0, base: Z_BK, contacts: BOTH,
  expr: SNAP(4), hands: "claw", events: [{ u: 0.25, name: "snap" }, { u: 0.75, name: "snap" }],
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.8, 0.1], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.5, 0, 0.15] } },
    // gnaw: the face drives in and worries side to side, the arms crush
    { u: 0.25, ease: "in", pose: { pelvisPos: [0.01, 0.79, 0.13], lowSpineRot: [0.3, 0.05, 0], upChestRot: [0.3, 0.08, 0], headRot: [-0.62, -0.18, 0.22], elL: -1.45, elR: -1.45 } },
    { u: 0.5, pose: { pelvisPos: [0, 0.8, 0.11], lowSpineRot: [0.26, 0, 0], upChestRot: [0.22, 0, 0], headRot: [-0.52, 0.12, 0.12], elL: -1.35, elR: -1.35 } },
    { u: 0.75, ease: "in", pose: { pelvisPos: [-0.01, 0.79, 0.13], lowSpineRot: [0.3, -0.05, 0], upChestRot: [0.3, -0.06, 0], headRot: [-0.62, 0.16, 0.08], elL: -1.45, elR: -1.45 } },
  ],
};

// --- z_arm_bite: the prey has thrown an arm up between them: both claws clamp on that forearm (wrist and elbow), pull it
// in to the mouth, the face worries at it. A `bite` contact (point "elbowL" / "elbowR", hands [{ point: "handL" },
// { point: "elbowL" }] — or the right arm) does the aiming. Stand it ~0.6 m from the prey.
const Z_ARM = {
  ...ZSTAND, pelvisPos: [0, 0.8, -0.02], pelvisRot: [0.18, 0, 0], lowSpineRot: [0.22, 0, 0], upChestRot: [0.14, 0, 0], headRot: [-0.32, 0, 0.06],
  hipL: [-0.45, 0, 0.1], kneeL: 0.6, ankleL: -0.16, hipR: [0.26, 0.1, -0.1], kneeR: 0.44, ankleR: -0.52,
  ...arms([[0.1, 0.26, 0.38], [1, -0.8, 0]], [[-0.1, 0.24, 0.36], [-1, -0.8, 0]]),
};
const zArmBite = {
  name: "z_arm_bite", label: "Zombie túm cánh tay giơ lên, kéo vào miệng cắn", kind: "pose", dur: 0.8, base: Z_ARM, contacts: BOTH,
  expr: SNAP(4), hands: "claw", events: [{ u: 0.2, name: "snap" }, { u: 0.7, name: "snap" }],
  keys: [
    // (worrying: the head shakes the bite, the hips tug back on the arm)
    { u: 0, pose: { pelvisPos: [0, 0.8, -0.02], upChestRot: [0.14, 0, 0], headRot: [-0.32, 0.0, 0.06] } },
    { u: 0.2, ease: "in", pose: { pelvisPos: [0.01, 0.79, -0.05], upChestRot: [0.24, 0.06, 0], headRot: [-0.5, -0.2, 0.14] } },
    { u: 0.45, pose: { pelvisPos: [0, 0.8, -0.03], upChestRot: [0.16, 0, 0], headRot: [-0.36, 0.08, 0.02] } },
    { u: 0.7, ease: "in", pose: { pelvisPos: [-0.01, 0.79, -0.05], upChestRot: [0.24, -0.06, 0], headRot: [-0.5, 0.2, -0.02] } },
  ],
};

// --- z_pin_bite: on its knees over a living one on its back (knees astride its legs), the claws pinning its shoulders
// to the floor, the face driven down at its neck / shoulder in surges. With a `bite` contact (point "neck" or
// "shoulderL", hands ["shoulderR", "shoulderL"], crouch 0) the face reaches the prey when its holds let go. Stage it
// facing along the body toward the head, its root ~0.45 m past the prey's hips toward the feet: there the bite does not
// move its hips (they stay a torso's length from the bite).
const Z_TOP = {
  pelvisPos: [0, 0.44, 0], pelvisRot: [0.95, 0, 0], lowSpineRot: [0.18, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.35, 0, 0.06],
  hipL: [-0.95, 0, 0.36], kneeL: 1.55, ankleL: 0.6, hipR: [-0.95, 0, -0.36], kneeR: 1.55, ankleR: 0.6,
  ...arms([[0.16, -0.05, 0.48], [1, -0.4, 0.2]], [[-0.16, -0.05, 0.48], [-1, -0.4, 0.2]]), groundK: 0,
};
const zPinBite = {
  name: "z_pin_bite", label: "Zombie quỳ đè người sống, ghì vai, chồm mặt cắn xuống cổ", kind: "pose", dur: 1.1, base: Z_TOP, contacts: NONE,
  expr: SNAP(4), hands: "claw", events: [{ u: 0.3, name: "snap" }, { u: 0.75, name: "snap" }],
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.44, 0], pelvisRot: [0.95, 0, 0], lowSpineRot: [0.18, 0, 0], headRot: [-0.35, 0, 0.06] } },
    // surge: the hips drive forward and down, the chest after them, the face tipped back so the jaw leads
    { u: 0.3, ease: "inOut", pose: { pelvisPos: [0, 0.41, 0.05], pelvisRot: [1.05, -0.04, 0], lowSpineRot: [0.30, -0.04, 0], headRot: [-0.5, -0.1, 0.1] } },
    { u: 0.52, pose: { pelvisPos: [0, 0.44, 0.0], pelvisRot: [0.95, 0, 0], lowSpineRot: [0.18, 0, 0], headRot: [-0.33, 0, 0.06] } },
    { u: 0.75, ease: "inOut", pose: { pelvisPos: [0.01, 0.42, 0.04], pelvisRot: [1.02, 0.05, 0], lowSpineRot: [0.27, 0.06, 0], headRot: [-0.48, 0.12, 0.02] } },
  ],
};
// --- z_drag_down: in the clinch, it hangs its weight on the shoulders it holds and goes down WITH the prey (who plays
// `pulled_down` from the same t0): knees bend, it falls forward onto its knees, then over the prey — `z_pin_bite`.
// It travels 0.62 forward (root): start it at the clinch distance (z_grab_front `gap` ~0.8) and it ends with its root over
// the prey's thighs (pulled_down moves the prey 0.28 back).
const zDragDown = {
  name: "z_drag_down", label: "Zombie đu người kéo người sống ngã xuống, đè lên", kind: "oneshot", dur: 1.6, base: Z_CL, then: "z_pin_bite",
  root: [{ u: 0, z: 0 }, { u: 0.22, z: 0.04 }, { u: 0.62, z: 0.52, ease: "inOut" }, { u: 0.85, z: 0.6, ease: "out" }, { u: 1, z: 0.62 }],
  contacts: { L: [[0, 0.24]], R: [[0, 0.32]] },
  expr: [[0, "bite_open"], [0.3, "bite_snap"], [0.42, "bite_open"], [0.86, "bite_snap"], [0.94, "bite_open"]], hands: "claw",
  events: [{ u: 0.18, name: "drag" }, { u: 0.6, name: "knees_ground" }],
  keys: [
    { u: 0, pose: { ...Z_CL } },
    // the weight drops onto the arms that hold: knees give, the hips sink and go back
    { u: 0.22, ease: "inOut", pose: { ...Z_CL, pelvisPos: [0, 0.64, -0.05], pelvisRot: [0.32, 0, 0], lowSpineRot: [0.26, 0, 0], upChestRot: [0.16, 0, 0], headRot: [-0.5, 0, 0.06],
      hipL: [-0.95, 0, 0.12], kneeL: 1.3, ankleL: -0.3, hipR: [-0.35, 0.08, -0.12], kneeR: 1.1, ankleR: -0.55 } },
    // falling forward with the prey, onto the knees
    { u: 0.45, ease: "in", pose: { pelvisPos: [0, 0.52, 0.02], pelvisRot: [0.6, 0, 0], lowSpineRot: [0.26, 0, 0], upChestRot: [0.14, 0, 0], headRot: [-0.42, 0, 0.06],
      hipL: [-1.2, 0, 0.2], kneeL: 1.7, ankleL: 0.2, hipR: [-1.1, 0, -0.2], kneeR: 1.7, ankleR: 0.2,
      ...arms([[0.16, 0.0, 0.48], [1, -0.4, 0.2]], [[-0.16, 0.0, 0.48], [-1, -0.4, 0.2]]) } },
    { u: 0.62, ease: "out", pose: { ...Z_TOP, pelvisPos: [0, 0.45, 0.02], pelvisRot: [0.85, 0, 0] } },
    { u: 0.86, ease: "inOut", pose: { ...Z_TOP, pelvisPos: [0, 0.42, 0.05], pelvisRot: [1.02, 0, 0], lowSpineRot: [0.28, 0, 0], headRot: [-0.5, 0, 0.06] } },
    { u: 1, pose: { ...Z_TOP } },
  ],
};

// ===================================================================================================================
// The living
// ===================================================================================================================
const BRACED_LEGS = { hipL: [-0.42, 0, 0.09], kneeL: 0.56, ankleL: -0.12, hipR: [0.3, 0, -0.11], kneeR: 0.34, ankleR: -0.52 };
// --- forearm_bar: the classic — braced, leaning away, the RIGHT forearm across the dead one's throat (the hand at the
// right side of its neck, the elbow at the left), the left hand shoving its right shoulder, the head turned far away
// from the teeth. Not a statue: it drives the thing back, is forced back, drives again. Holds (scene contacts):
//   { kind: "hold", by: <living>, limb: "handR", on: <dead>, point: "neck", offset: [-0.09, 0, 0.02], strut: 0.6, hand: "fist" }
//   { kind: "hold", by: <living>, limb: "handL", on: <dead>, point: "shoulderR", offset: [0, -0.04, 0.03], strut: 0.8, hand: "flat" }
const BAR = {
  ...STAND, pelvisPos: [0, 0.81, -0.04], pelvisRot: [-0.05, 0.12, 0], lowSpineRot: [-0.1, 0.1, 0], upChestRot: [-0.06, 0.14, 0.02], headRot: [-0.1, 0.62, 0.14],
  ...BRACED_LEGS,
  ...arms([[0.16, 0.12, 0.42], [1, -0.8, 0]], [[0.08, 0.25, 0.34], [-1, -0.3, 0.4]]),
};
const forearmBar = {
  name: "forearm_bar", label: "Chặn cẳng tay ngang cổ zombie, đẩy ra, ngoảnh mặt", kind: "pose", dur: 1.0, base: BAR, contacts: BOTH,
  expr: [[0, "panic"], [0.25, "shout"], [0.5, "panic"], [0.75, "shout"]], hands: { L: "flat", R: "fist" },
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.81, -0.04], lowSpineRot: [-0.1, 0.1, 0], upChestRot: [-0.06, 0.14, 0.02], headRot: [-0.1, 0.62, 0.14], kneeL: 0.56 } },
    // forced back a little
    { u: 0.25, ease: "in", pose: { pelvisPos: [0.01, 0.8, -0.07], lowSpineRot: [-0.17, 0.12, 0], upChestRot: [-0.12, 0.16, 0.03], headRot: [-0.16, 0.72, 0.18], kneeL: 0.5 } },
    // drives it back
    { u: 0.5, pose: { pelvisPos: [0, 0.81, -0.02], lowSpineRot: [-0.04, 0.08, 0], upChestRot: [-0.02, 0.12, 0.02], headRot: [-0.08, 0.55, 0.12], kneeL: 0.64 } },
    { u: 0.75, ease: "in", pose: { pelvisPos: [-0.01, 0.8, -0.06], lowSpineRot: [-0.15, 0.13, 0], upChestRot: [-0.1, 0.17, 0.02], headRot: [-0.14, 0.7, 0.16], kneeL: 0.52 } },
  ],
};
// --- held_struggle: caught face to face — the left palm shoving the snapping face away (a strut on its head), the right
// hand tearing at the arm that holds it, the body twisting side to side to get loose, the head kept turned away.
//   { kind: "hold", by, limb: "handL", on, point: "head", offset: [-0.1, -0.04, 0.12], strut: 0.78, hand: "flat" }
//   { kind: "hold", by, limb: "handR", on, point: "elbowL", hand: "grip" }
const STRUG = {
  ...STAND, pelvisPos: [0, 0.82, -0.04], pelvisRot: [-0.04, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.08, 0, 0], headRot: [-0.12, 0.55, 0.1],
  ...BRACED_LEGS,
  ...arms([[0.08, 0.27, 0.42], [1, -0.6, 0]], [[-0.14, 0.06, 0.38], [-1, -0.8, 0]]),
};
const heldStruggle = {
  name: "held_struggle", label: "Bị túm: tay đẩy mặt zombie ra, vặn người giằng thoát", kind: "pose", dur: 1.1, base: STRUG, contacts: BOTH,
  expr: [[0, "panic"], [0.3, "shout"], [0.55, "panic"], [0.8, "shout"]], hands: { L: "flat", R: "grip" },
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.82, -0.04], pelvisRot: [-0.04, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.08, 0, 0], headRot: [-0.12, 0.55, 0.1] } },
    // twist hard to its left, wrenching
    { u: 0.28, ease: "inOut", pose: { pelvisPos: [0.01, 0.81, -0.06], pelvisRot: [-0.04, 0.12, 0], lowSpineRot: [-0.14, 0.2, 0.03], upChestRot: [-0.1, 0.22, 0.04], headRot: [-0.16, 0.6, 0.14] } },
    { u: 0.52, pose: { pelvisPos: [0, 0.82, -0.04], pelvisRot: [-0.04, 0, 0], lowSpineRot: [-0.08, 0, 0], upChestRot: [-0.06, 0, 0], headRot: [-0.1, 0.5, 0.08] } },
    // and to its right
    { u: 0.78, ease: "inOut", pose: { pelvisPos: [-0.01, 0.81, -0.07], pelvisRot: [-0.04, -0.1, 0], lowSpineRot: [-0.15, -0.15, -0.03], upChestRot: [-0.1, -0.12, -0.02], headRot: [-0.18, 0.62, 0.12] } },
  ],
};
// --- break_free: out of the clinch — twist and load (the arms drawn in to the chest), both palms drive into its chest
// (the `strike`, u 0.34: as an `attack` contact, move "break_free", it staggers the dead one back — never picked by
// "auto"), then two stumbling steps back to a brace. A push, not a kill.
const breakFree = {
  name: "break_free", label: "Giằng thoát, xô bằng hai tay, loạng choạng lùi", kind: "oneshot", dur: 1.3, base: STRUG, then: "brace",
  strike: { u: 0.34, limb: "handR", both: true }, range: 0.46, level: "mid", family: "unarmed", blow: "push", push: true, auto: false, result: "stagger", knockBack: 1.6,
  root: [{ u: 0, z: 0 }, { u: 0.34, z: 0.06, ease: "inOut" }, { u: 0.62, z: -0.3, ease: "out" }, { u: 0.86, z: -0.52, ease: "inOut" }, { u: 1, z: -0.54 }],
  contacts: { L: [[0, 0.4], [0.7, 1]], R: [[0, 0.46], [0.6, 0.72], [0.9, 1]] },
  expr: [[0, "panic"], [0.18, "shout"], [0.6, "panic"], [0.9, "grim"]], hands: [[0, { L: "flat", R: "grip" }], [0.2, "flat"], [0.7, "fist"]],
  events: [{ u: 0.34, name: "strike" }, { u: 0.62, name: "step_R" }, { u: 0.86, name: "step_L" }],
  keys: [
    { u: 0, pose: { ...STRUG } },
    // the load: a twist to the right, both hands drawn to the chest under its arms, elbows down
    { u: 0.18, ease: "inOut", pose: { ...STRUG, pelvisPos: [0, 0.79, -0.05], pelvisRot: [0, -0.12, 0], lowSpineRot: [-0.04, -0.22, 0], upChestRot: [-0.04, -0.2, 0], headRot: [-0.05, 0.2, 0.04],
      ...arms([[0.1, -0.02, 0.22], [1, -1, -0.3]], [[-0.1, -0.02, 0.22], [-1, -1, -0.3]]) } },
    // the drive: the hips come through, both palms out at chest height
    { u: 0.34, ease: "in", pose: { pelvisPos: [0, 0.79, 0.04], pelvisRot: [0.06, 0.05, 0], lowSpineRot: [0.14, 0.02, 0], upChestRot: [0.16, 0, 0], headRot: [-0.2, 0, 0],
      ...LEG.lunge, ...arms([[0.09, 0.08, 0.5], [1, -0.5, -0.3]], [[-0.09, 0.08, 0.5], [-1, -0.5, -0.3]]) } },
    { u: 0.44, pose: { pelvisPos: [0, 0.79, 0.04], lowSpineRot: [0.12, 0, 0], upChestRot: [0.12, 0, 0], ...LEG.lunge, ...arms([[0.1, 0.06, 0.48], [1, -0.5, -0.3]], [[-0.1, 0.06, 0.48], [-1, -0.5, -0.3]]) } },
    // stumbling back: off balance, the arms out
    { u: 0.62, ease: "out", pose: { ...STAND, pelvisPos: [0, 0.8, -0.06], pelvisRot: [-0.1, 0.06, 0], lowSpineRot: [-0.12, 0, 0.04], upChestRot: [-0.1, 0, 0.04], headRot: [0.1, 0.1, 0],
      hipL: [-0.5, 0, 0.12], kneeL: 0.5, hipR: [0.15, 0, -0.14], kneeR: 0.4, ...arms([[0.34, -0.04, 0.2], [1, -0.4, -0.4]], [[-0.34, -0.04, 0.18], [-1, -0.4, -0.4]]) } },
    { u: 0.86, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.81, -0.02], pelvisRot: [-0.02, -0.06, 0], lowSpineRot: [0.02, 0, -0.02], upChestRot: [0.04, 0, 0], headRot: [-0.06, 0, 0],
      ...arms([[0.2, 0.1, 0.24], [1, -0.8, -0.2]], [[-0.2, 0.1, 0.22], [-1, -0.8, -0.2]]) } },
    { u: 1, ease: "inOut", pose: { ...BRACE } },
  ],
};
// --- pulled_down: the dead one in the clinch hangs its weight on him (`z_drag_down` from the same t0): the knees buckle,
// he sits down backward, goes over onto his back (event `hit_ground`), the legs apart, the arms up at it — then
// `pinned_bar`. The root goes back 0.28 (the body ends lying along its root's -z, the feet toward the threat).
const SUP = { pelvisPos: [0, 0.12, 0], pelvisRot: [-1.571, 0, 0], groundK: 1, shadowScale: 1.5 };
// on the back under it, legs apart round its knees, the right forearm across its throat, the left hand shoving its
// face, the head turned away from the teeth (supine: chest space +z points UP at the one on top)
const PINB = {
  ...SUP, lowSpineRot: [0.08, 0, 0], upChestRot: [0.2, 0, 0], headRot: [0.3, 0.7, 0.08],
  hipL: [-0.42, 0.12, 0.42], kneeL: 0.8, ankleL: 0.25, hipR: [-0.36, -0.12, -0.42], kneeR: 0.7, ankleR: 0.25,
  ...arms([[0.14, 0.34, 0.4], [1, -0.4, 0.3]], [[0.06, 0.3, 0.34], [-1, -0.2, 0.4]]),
};
const pinnedBar = {
  name: "pinned_bar", label: "Nằm ngửa bị đè: cẳng tay chặn cổ zombie, tay đẩy mặt ra", kind: "pose", dur: 1.05, base: PINB, contacts: NONE,
  expr: [[0, "panic"], [0.3, "shout"], [0.55, "panic"], [0.8, "shout"]], hands: { L: "flat", R: "fist" },
  keys: [
    { u: 0, pose: { upChestRot: [0.2, 0, 0], headRot: [0.3, 0.7, 0.08], kneeL: 0.8, kneeR: 0.7 } },
    { u: 0.3, ease: "in", pose: { upChestRot: [0.14, 0.06, 0], headRot: [0.24, 0.8, 0.12], kneeL: 0.95, hipL: [-0.55, 0.12, 0.42] } },
    { u: 0.55, pose: { upChestRot: [0.22, 0, 0], headRot: [0.32, 0.66, 0.06], kneeL: 0.78, kneeR: 0.72 } },
    { u: 0.8, ease: "in", pose: { upChestRot: [0.15, -0.06, 0], headRot: [0.26, 0.78, 0.1], kneeR: 0.92, hipR: [-0.5, -0.12, -0.42] } },
  ],
};
const pulledDown = {
  name: "pulled_down", label: "Bị zombie kéo ngã ngửa xuống sàn", kind: "oneshot", dur: 1.6, base: STRUG, then: "pinned_bar",
  root: [{ u: 0, z: 0 }, { u: 0.2, z: 0.02 }, { u: 0.55, z: -0.22, ease: "inOut" }, { u: 0.8, z: -0.28, ease: "out" }, { u: 1, z: -0.28 }],
  contacts: { L: [[0, 0.3]], R: [[0, 0.24]] },
  expr: [[0, "panic"], [0.25, "shout"], [0.6, "panic"]], hands: [[0, { L: "flat", R: "grip" }], [0.3, "spread"], [0.7, { L: "flat", R: "fist" }]],
  events: [{ u: 0.24, name: "buckle" }, { u: 0.56, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...STRUG } },
    // knees buckle under the weight, pulled forward and down
    { u: 0.22, ease: "inOut", pose: { ...STRUG, pelvisPos: [0, 0.62, 0.02], pelvisRot: [0.14, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.2, 0.4, 0.08],
      hipL: [-0.9, 0, 0.14], kneeL: 1.35, ankleL: -0.32, hipR: [-0.5, 0, -0.14], kneeR: 1.25, ankleR: -0.5 } },
    // sat down backward
    { u: 0.4, ease: "in", pose: { pelvisPos: [0, 0.3, -0.06], pelvisRot: [-0.55, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.12, 0.45, 0.06],
      hipL: [-1.0, 0.1, 0.3], kneeL: 1.5, ankleL: -0.1, hipR: [-0.95, -0.1, -0.3], kneeR: 1.45, ankleR: -0.1,
      ...arms([[0.2, 0.3, 0.38], [1, -0.4, 0.2]], [[-0.1, 0.3, 0.36], [-1, -0.4, 0.2]]), groundK: 0.4 } },
    // over onto the back
    { u: 0.56, ease: "in", pose: { ...PINB, upChestRot: [0.3, 0, 0], headRot: [0.45, 0.5, 0.05], hipL: [-0.7, 0.12, 0.4], kneeL: 1.2, hipR: [-0.65, -0.12, -0.4], kneeR: 1.1 } },
    { u: 0.75, ease: "out", pose: { ...PINB, upChestRot: [0.16, 0, 0] } },
    { u: 1, pose: { ...PINB } },
  ],
};

// --- arm_guard_bitten: an arm thrown up between them (the LEFT forearm, across in front of the face) — it is caught and
// bitten: the body twists away from it, the head turned the other way, the right palm shoving the dead one's head off
// (a strut); the shoulders jerk on each snap. With the dead one in `z_arm_bite`.
//   { kind: "hold", by, limb: "handR", on, point: "head", offset: [0.04, 0.1, 0.1], strut: 0.85, hand: "flat" }
const ARMG = {
  ...STAND, pelvisPos: [0, 0.81, -0.05], pelvisRot: [-0.05, -0.18, 0], lowSpineRot: [-0.12, -0.14, 0], upChestRot: [-0.08, -0.1, -0.03], headRot: [-0.12, -0.62, -0.1],
  ...BRACED_LEGS,
  ...arms([[0.06, 0.26, 0.42], [1, 0.1, 0.4]], [[-0.06, 0.2, 0.42], [-1, -0.7, 0]]),
};
const armGuardBitten = {
  name: "arm_guard_bitten", label: "Giơ tay đỡ bị zombie cắn vào cẳng tay, vặn người kéo ra", kind: "pose", dur: 0.8, base: ARMG, contacts: BOTH,
  expr: [[0, "panic"], [0.2, "shout"], [0.45, "panic"], [0.7, "shout"]], hands: { L: "spread", R: "flat" },
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.81, -0.05], lowSpineRot: [-0.12, -0.14, 0], upChestRot: [-0.08, -0.1, -0.03], headRot: [-0.12, -0.62, -0.1] } },
    { u: 0.2, ease: "in", pose: { pelvisPos: [0.01, 0.8, -0.08], lowSpineRot: [-0.18, -0.2, 0.02], upChestRot: [-0.12, -0.16, -0.05], headRot: [-0.2, -0.75, -0.16] } },
    { u: 0.45, pose: { pelvisPos: [0, 0.81, -0.05], lowSpineRot: [-0.1, -0.12, 0], upChestRot: [-0.06, -0.1, -0.03], headRot: [-0.1, -0.6, -0.08] } },
    { u: 0.7, ease: "in", pose: { pelvisPos: [-0.01, 0.8, -0.08], lowSpineRot: [-0.17, -0.18, -0.02], upChestRot: [-0.12, -0.14, -0.02], headRot: [-0.18, -0.72, -0.14] } },
  ],
};
// --- back_grabbed: arms locked round the chest from behind (the dead one in `z_back_bite`): bent forward, driving away
// from it, both hands prying at the forearms round the chest, the head ducked away from the side it bites.
//   { kind: "hold", by, limb: "handL", on, point: "handR", hand: "grip" } + the same for handR on its handL
const BACKG = {
  ...STAND, pelvisPos: [0, 0.8, 0.03], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.14, 0, 0.04], upChestRot: [0.1, -0.1, 0.06], headRot: [0.02, -0.55, -0.22],
  hipL: [-0.6, 0, 0.09], kneeL: 0.66, ankleL: -0.1, hipR: [0.26, 0, -0.1], kneeR: 0.42, ankleR: -0.46,
  ...arms([[0.12, -0.02, 0.3], [1, -0.6, -0.2]], [[-0.12, -0.02, 0.3], [-1, -0.6, -0.2]]),
};
const backGrabbed = {
  name: "back_grabbed", label: "Bị ôm chặt từ sau: chúi người giằng ra, gỡ tay zombie, né mặt", kind: "pose", dur: 1.0, base: BACKG, contacts: BOTH,
  expr: [[0, "panic"], [0.3, "shout"], [0.6, "panic"]], hands: "grip",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.8, 0.03], lowSpineRot: [0.14, 0, 0.04], upChestRot: [0.1, -0.1, 0.06], headRot: [0.02, -0.55, -0.22] } },
    // a lunge away, pulling the thing with it
    { u: 0.3, ease: "in", pose: { pelvisPos: [0.01, 0.79, 0.07], lowSpineRot: [0.22, -0.06, 0.06], upChestRot: [0.16, -0.16, 0.08], headRot: [0.08, -0.65, -0.26] } },
    { u: 0.55, pose: { pelvisPos: [0, 0.8, 0.02], lowSpineRot: [0.12, 0.04, 0.02], upChestRot: [0.08, -0.04, 0.04], headRot: [0.0, -0.5, -0.2] } },
    { u: 0.8, ease: "in", pose: { pelvisPos: [-0.01, 0.79, 0.06], lowSpineRot: [0.2, 0.08, 0.02], upChestRot: [0.14, -0.02, 0.06], headRot: [0.06, -0.6, -0.24] } },
  ],
};

// --- bitten reactions: the arm torn free and clutched, two steps back; the neck / shoulder clutched, staggering. Both end
// in a hurt stance that loops (`bitten_hold_arm`, `bitten_hold_neck`); afterwards the clutch rides on any gait as a layer:
// `clutch_arm` (acting2.js, the LEFT forearm held — the arm these clips bite) or `clutch_neck` below.
const clutchArmL = (k = 0) => arms([[-0.01 + k, -0.13, 0.2], [1, -1, -0.1]], [[0.07 + k, -0.04 + k, 0.19], [-1, -0.6, 0.1]]);
const HURT = { pelvisPos: [0, 0.83, 0], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.2, -0.08, 0.04], upChestRot: [0.16, -0.06, 0.04], headRot: [0.28, 0.2, 0] };
const BH_ARM = { ...STAND, ...HURT, ...clutchArmL(0), wristL: [0, -0.3, 0.2], wristR: [0.2, -0.9, 0.5] };
const bittenHoldArm = {
  name: "bitten_hold_arm", label: "Bị cắn: khom người ôm cẳng tay trái, nhìn vết cắn", kind: "pose", dur: 2.2, base: BH_ARM, contacts: BOTH,
  expr: [[0, "grim"], [0.5, "panic"]], hands: { L: "spread", R: "grip" },
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.83, 0], upChestRot: [0.16, -0.06, 0.04], headRot: [0.28, 0.2, 0], ...clutchArmL(0) } },
    { u: 0.5, ease: "inOut", pose: { pelvisPos: [0, 0.825, 0.005], upChestRot: [0.2, -0.04, 0.04], headRot: [0.34, 0.14, 0.03], ...clutchArmL(0.01) } },
  ],
};
const bittenRecoilArm = {
  name: "bitten_recoil_arm", label: "Bị cắn tay: giật tay ra, ôm lấy, loạng choạng lùi", kind: "oneshot", dur: 1.25, base: ARMG, then: "bitten_hold_arm",
  root: [{ u: 0, z: 0 }, { u: 0.12, z: -0.06 }, { u: 0.4, z: -0.32, ease: "inOut" }, { u: 0.7, z: -0.52, ease: "inOut" }, { u: 1, z: -0.55 }],
  contacts: { L: [[0, 0.2], [0.42, 0.56], [0.78, 1]], R: [[0, 0.08], [0.3, 0.6], [0.72, 1]] },
  expr: [[0, "shout"], [0.3, "panic"], [0.85, "grim"]], hands: [[0, { L: "spread", R: "flat" }], [0.2, { L: "spread", R: "grip" }]],
  events: [{ u: 0.1, name: "yank" }, { u: 0.3, name: "step_R" }, { u: 0.42, name: "step_L" }],
  keys: [
    { u: 0, pose: { ...ARMG } },
    // the yank: the arm torn back to the chest, the body twisting away
    { u: 0.12, ease: "out", pose: { ...ARMG, pelvisPos: [0, 0.8, -0.08], lowSpineRot: [-0.16, -0.32, 0.04], upChestRot: [-0.1, -0.28, 0.02], headRot: [0.06, -0.4, -0.06],
      ...arms([[0.12, 0.08, 0.18], [1, -1, -0.2]], [[-0.04, 0.02, 0.3], [-1, -0.7, 0]]) } },
    // stumbling back, clutching it
    { u: 0.4, ease: "inOut", pose: { ...STAND, ...HURT, pelvisPos: [0, 0.81, -0.03], lowSpineRot: [0.08, -0.16, 0.04], upChestRot: [0.08, -0.1, 0.04], headRot: [0.12, 0.05, 0],
      hipL: [-0.3, 0, 0.1], kneeL: 0.45, hipR: [0.22, 0, -0.1], kneeR: 0.4, ...clutchArmL(0) } },
    { u: 0.7, ease: "inOut", pose: { ...STAND, ...HURT, pelvisPos: [0, 0.82, -0.01], lowSpineRot: [0.16, -0.1, 0.04], ...clutchArmL(0) } },
    { u: 1, ease: "inOut", pose: { ...BH_ARM } },
  ],
};
// the neck / shoulder: the right palm clapped on the left side of the neck, the head tilted onto it, the left arm out
const clutchNeckR = (k = 0) => arms(null, [[0.12 + k, 0.24, 0.06], [-1, -0.4, 0.6]]);
const BH_NECK = { ...STAND, ...HURT, headRot: [0.18, -0.25, 0.22], ...clutchNeckR(0), shL: [0.1, 0, 0.3], elL: -0.5, wristR: [0, 0.6, 0.3] };
const bittenHoldNeck = {
  name: "bitten_hold_neck", label: "Bị cắn cổ: khom người, tay ôm cổ / vai trái", kind: "pose", dur: 2.2, base: BH_NECK, contacts: BOTH,
  expr: [[0, "grim"], [0.5, "panic"]], hands: { L: "spread", R: "flat" },
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.83, 0], upChestRot: [0.16, -0.06, 0.04], headRot: [0.18, -0.25, 0.22], ...clutchNeckR(0) } },
    { u: 0.5, ease: "inOut", pose: { pelvisPos: [0, 0.825, 0.005], upChestRot: [0.2, -0.04, 0.05], headRot: [0.22, -0.2, 0.26], ...clutchNeckR(0.008) } },
  ],
};
const bittenRecoilNeck = {
  name: "bitten_recoil_neck", label: "Bị cắn cổ: giật đầu ra, ôm cổ, loạng choạng lùi", kind: "oneshot", dur: 1.25, base: STRUG, then: "bitten_hold_neck",
  root: [{ u: 0, z: 0 }, { u: 0.12, z: -0.05 }, { u: 0.4, z: -0.3, ease: "inOut" }, { u: 0.7, z: -0.5, ease: "inOut" }, { u: 1, z: -0.52 }],
  contacts: { L: [[0, 0.2], [0.42, 0.56], [0.78, 1]], R: [[0, 0.08], [0.3, 0.6], [0.72, 1]] },
  expr: [[0, "shout"], [0.3, "panic"], [0.85, "grim"]], hands: [[0, { L: "flat", R: "grip" }], [0.14, { L: "spread", R: "flat" }]],
  events: [{ u: 0.1, name: "yank" }, { u: 0.3, name: "step_R" }, { u: 0.42, name: "step_L" }],
  keys: [
    { u: 0, pose: { ...STRUG } },
    { u: 0.12, ease: "out", pose: { ...STRUG, pelvisPos: [0, 0.8, -0.08], lowSpineRot: [-0.2, 0.1, 0.08], upChestRot: [-0.14, 0.1, 0.1], headRot: [0.05, -0.3, 0.3],
      ...clutchNeckR(0), shL: [-0.6, 0, 0.5], elL: -0.4 } },
    { u: 0.4, ease: "inOut", pose: { ...STAND, ...HURT, pelvisPos: [0, 0.81, -0.03], lowSpineRot: [0.06, -0.06, 0.06], upChestRot: [0.06, -0.04, 0.06], headRot: [0.1, -0.25, 0.24],
      hipL: [-0.3, 0, 0.1], kneeL: 0.45, hipR: [0.22, 0, -0.1], kneeR: 0.4, ...clutchNeckR(0), shL: [-0.2, 0, 0.45], elL: -0.4 } },
    { u: 0.7, ease: "inOut", pose: { ...STAND, ...HURT, pelvisPos: [0, 0.82, -0.01], headRot: [0.16, -0.25, 0.22], ...clutchNeckR(0), shL: [0.05, 0, 0.35], elL: -0.5 } },
    { u: 1, ease: "inOut", pose: { ...BH_NECK } },
  ],
};
// bitten from BEHIND (out of `back_grabbed`, the arms round him gone — the dead one killed or thrown off): he lurches
// FORWARD out of it, away from what held him, two steps, the right hand clapped on the bitten neck / shoulder
const bittenLurchNeck = {
  name: "bitten_lurch_neck", label: "Bị cắn cổ từ sau: chúi người thoát ra phía trước, ôm cổ", kind: "oneshot", dur: 1.2, base: BACKG, then: "bitten_hold_neck",
  root: [{ u: 0, z: 0 }, { u: 0.1, z: 0.04 }, { u: 0.42, z: 0.36, ease: "inOut" }, { u: 0.72, z: 0.58, ease: "inOut" }, { u: 1, z: 0.6 }],
  contacts: { L: [[0, 0.16], [0.4, 0.54], [0.78, 1]], R: [[0, 0.06], [0.28, 0.62], [0.74, 1]] },
  expr: [[0, "shout"], [0.3, "panic"], [0.85, "grim"]], hands: [[0, "grip"], [0.14, { L: "spread", R: "flat" }]],
  events: [{ u: 0.1, name: "lurch" }, { u: 0.28, name: "step_L" }, { u: 0.42, name: "step_R" }],
  keys: [
    { u: 0, pose: { ...BACKG } },
    { u: 0.14, ease: "out", pose: { ...BACKG, pelvisPos: [0, 0.78, 0.08], lowSpineRot: [0.3, 0.08, 0.06], upChestRot: [0.22, 0.06, 0.08], headRot: [0.1, -0.3, 0.28],
      ...clutchNeckR(0), shL: [-0.7, 0, 0.45], elL: -0.5 } },
    { u: 0.42, ease: "inOut", pose: { ...STAND, ...HURT, pelvisPos: [0, 0.8, 0.04], lowSpineRot: [0.26, -0.04, 0.06], upChestRot: [0.16, -0.04, 0.06], headRot: [0.14, -0.25, 0.24],
      hipL: [-0.55, 0, 0.1], kneeL: 0.6, hipR: [0.3, 0, -0.1], kneeR: 0.35, ...clutchNeckR(0), shL: [-0.4, 0, 0.45], elL: -0.4 } },
    { u: 0.72, ease: "inOut", pose: { ...STAND, ...HURT, pelvisPos: [0, 0.82, 0.01], headRot: [0.16, -0.25, 0.22], ...clutchNeckR(0), shL: [0.05, 0, 0.35], elL: -0.5 } },
    { u: 1, ease: "inOut", pose: { ...BH_NECK } },
  ],
};
// the neck clutch as a LAYER over any gait or stance: `layers: [{ mask: { shR: 1, elR: 1, wristR: 1, headRot: 0.6 },
// segs: [{ t0, clip: "clutch_neck" }] }]` (the other arm keeps swinging with the gait)
const clutchNeck = {
  name: "clutch_neck", label: "Ôm cổ bị cắn (lớp tay phải + đầu)", kind: "pose", dur: 2.4, mask: "armR", expr: "grim", hands: { R: "flat" },
  base: { ...STAND, headRot: [0.1, -0.2, 0.22], ...clutchNeckR(0), wristR: [0, 0.6, 0.3] },
  keys: [
    { u: 0, pose: { ...clutchNeckR(0), headRot: [0.1, -0.2, 0.22] } },
    { u: 0.5, ease: "inOut", pose: { ...clutchNeckR(0.006), headRot: [0.13, -0.18, 0.24] } },
  ],
};

export const BITE_CLIPS = [
  zClinchBite, zGrabFront, zBackBite, zArmBite, zPinBite, zDragDown,
  forearmBar, heldStruggle, breakFree, pinnedBar, pulledDown, armGuardBitten, backGrabbed,
  bittenHoldArm, bittenRecoilArm, bittenHoldNeck, bittenRecoilNeck, bittenLurchNeck, clutchNeck,
];
