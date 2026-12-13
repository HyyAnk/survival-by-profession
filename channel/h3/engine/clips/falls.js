// The fall system of the H3 motion core: every way a body goes down, by CAUSE x ZONE x DIRECTION.
//   cause   shot | melee | push (shove, kick) | vehicle | blast | height | trip
//   zone    head | torso | leg                 (where it is hit)
//   dir     back | front | left | right        (where the BODY falls: away from where the hit came from)
// Hand-keyed for this rig. Every clip is written for the dead (`z_…`) and gets a twin for the living (`fall_…`,
// `knockdown_…`): the same keys from the living stance. Left / right twins are mirrored (`mirrorClip`).
// Whether the one who falls is dead or only down is NOT in the clip: the scene says so (`kill`), and the segment
// closes the eyes / lets the hands go limp. Owner rule: for the dead only a HEAD hit kills; anything else puts it
// down and it gets up again. Cartoon, never gory.
// Each clip carries `fall: { dir, zones, causes, ends, rank }` — `ends` = how it lies at the end ("supine" | "prone"
// | "side"), which decides the get-up. The scene compiler picks by these (motion-track.js, `pickFallClip`).
import { ZOMBIE_STAND as ZS, ZOMBIE_FALLS } from "./zombie.js";
import { HUMAN_STAND as HS } from "./human.js";

const B = ZOMBIE_FALLS.back, C = ZOMBIE_FALLS.crumple;
const SUPINE = B.keys[B.keys.length - 1].pose;
const PRONE = C.keys[C.keys.length - 1].pose;
const SIDE_R = {
  pelvisPos: [0, 0.14, 0], pelvisRot: [0.1, 0, 1.5], lowSpineRot: [0.15, 0, 0.02], upChestRot: [0.15, 0, 0.02], headRot: [0.15, 0, 0.15],
  hipL: [-0.75, 0, 0.1], kneeL: 1.2, ankleL: 0.6, hipR: [-0.45, 0, -0.05], kneeR: 0.9, ankleR: 0.6, shL: [-0.7, 0, 0.2], elL: -0.7, shR: [-0.3, 0, -0.3], elR: -0.4, groundK: 1,
};
const HEAD_SNAP = C.keys[1];

// --- left <-> right: swap the limbs, mirror every rotation and offset in the body's middle plane
const SWAP = { shL: "shR", shR: "shL", hipL: "hipR", hipR: "hipL", wristL: "wristR", wristR: "wristL", elL: "elR", elR: "elL", kneeL: "kneeR", kneeR: "kneeL", ankleL: "ankleR", ankleR: "ankleL" };
const mirrorPose = (pose) => {
  if (!pose) return pose;
  const out = {};
  for (const [k, v] of Object.entries(pose)) {
    const key = SWAP[k] || k;
    out[key] = !Array.isArray(v) ? v : k === "pelvisPos" ? [-v[0], v[1], v[2]] : [v[0], -v[1], -v[2]];
  }
  return out;
};
export function mirrorClip(c, name, label) {
  return {
    ...c, name, label,
    base: mirrorPose(c.base),
    keys: c.keys.map((k) => ({ ...k, pose: mirrorPose(k.pose) })),
    root: (c.root || []).map((r) => ({ ...r, x: r.x != null ? -r.x : r.x, yaw: r.yaw != null ? -r.yaw : r.yaw })),
    contacts: c.contacts ? { L: c.contacts.R, R: c.contacts.L } : c.contacts,
    fall: c.fall ? { ...c.fall, dir: c.fall.dir === "left" ? "right" : c.fall.dir === "right" ? "left" : c.fall.dir, side: c.fall.side === "L" ? "R" : c.fall.side === "R" ? "L" : c.fall.side } : c.fall,
  };
}

const fall = (o) => ({ kind: "oneshot", base: ZS, expr: [[0, "bite_open"], [0.5, "dead_snarl"]], hands: [[0, "claw"], [0.3, "spread"]], ...o });

// ---------------------------------------------------------------------------
// to the SIDE
// ---------------------------------------------------------------------------
// struck on the side of the head: it goes over stiff, onto its side
const zDeadSideR = fall({
  name: "z_dead_side_r", label: "Zombie trúng đầu từ bên trái → đổ nghiêng sang phải", dur: 1.1,
  fall: { dir: "right", zones: ["head"], ends: "side", rank: 1 },
  root: [{ u: 0.06, x: 0, z: 0 }, { u: 0.5, x: -0.34, z: 0, ease: "in" }, { u: 0.64, x: -0.52, z: 0 }, { u: 1, x: -0.56, z: 0, ease: "out" }],
  contacts: { L: [[0, 0.22]], R: [[0, 0.44]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.62, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.07, ease: "out", pose: { headRot: [-0.1, 0, 0.7], upChestRot: [0, 0, 0.25], lowSpineRot: [0, 0, 0.12], shL: [-0.4, 0, 0.9], elL: -0.4, shR: [-0.2, 0, -0.3], elR: -0.5 } },
    { u: 0.38, pose: {
      pelvisPos: [-0.05, 0.78, 0], pelvisRot: [0.04, 0, 0.55], lowSpineRot: [0.04, 0, 0.1], upChestRot: [0.04, 0, 0.12], headRot: [0, 0, 0.4],
      hipL: [-0.1, 0, 0.5], kneeL: 0.3, ankleL: 0.3, hipR: [0.0, 0, -0.35], kneeR: 0.2, shL: [-0.5, 0, 1.3], elL: -0.3, shR: [-0.3, 0, -0.5], elR: -0.6, groundK: 0,
    } },
    { u: 0.62, ease: "in", pose: {
      pelvisPos: [0, 0.2, 0], pelvisRot: [0.08, 0, 1.4], lowSpineRot: [0.1, 0, -0.1], upChestRot: [0.1, 0, -0.1], headRot: [0.1, 0, -0.2],
      hipL: [-0.4, 0, 0.3], kneeL: 0.7, hipR: [-0.2, 0, -0.1], kneeR: 0.5, shL: [-0.9, 0, 0.6], elL: -0.5, shR: [-0.5, 0, -0.3], elR: -0.4, groundK: 0.8,
    } },
    { u: 0.78, pose: { pelvisPos: [0, 0.17, 0], headRot: [0.2, 0, 0.3], kneeL: 1.0, kneeR: 0.7 } },
    { u: 1, pose: { ...SIDE_R } },
  ],
});
// a blow into the body from its left: stumbles sideways, down on its side, rolls onto its back (it is not dead)
const zKnockSideR = fall({
  name: "z_knockdown_side_r", label: "Zombie trúng thân từ bên trái → loạng choạng ngã sang phải", dur: 1.45,
  fall: { dir: "right", zones: ["torso"], ends: "supine", rank: 1 },
  root: [{ u: 0, x: 0, z: 0 }, { u: 0.14, x: -0.18, z: 0, ease: "out" }, { u: 0.42, x: -0.7, z: 0 }, { u: 0.62, x: -0.92, z: 0, ease: "out" }, { u: 1, x: -0.98, z: 0, ease: "out" }],
  contacts: { L: [[0, 0.08], [0.2, 0.3]], R: [[0, 0.24]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.56, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.08, ease: "out", pose: { pelvisRot: [0.05, 0, 0.12], lowSpineRot: [0.05, 0, 0.3], upChestRot: [0.05, 0, 0.4], headRot: [0, 0, -0.35], shL: [-0.6, 0, 1.2], elL: -0.3, shR: [-0.4, 0, -0.6], elR: -0.4 } },
    { u: 0.24, pose: {
      pelvisPos: [-0.03, 0.78, 0], pelvisRot: [0.05, 0, 0.3], lowSpineRot: [0.05, 0, 0.2], upChestRot: [0.05, 0, 0.25], headRot: [0, 0, -0.1],
      hipL: [-0.2, 0, 0.7], kneeL: 0.6, ankleL: 0.2, hipR: [0.05, 0, -0.5], kneeR: 0.25, shL: [-0.9, 0, 1.3], shR: [-0.6, 0, -0.9],
    } },
    { u: 0.4, pose: {
      pelvisPos: [0, 0.55, 0], pelvisRot: [-0.2, 0, 0.9], lowSpineRot: [0.1, 0, 0.1], upChestRot: [0.05, 0, 0.1], headRot: [0.2, 0, 0.2],
      hipL: [-0.6, 0, 0.5], kneeL: 0.8, hipR: [-0.3, 0, -0.2], kneeR: 0.9, shL: [-1.2, 0, 1.0], shR: [-0.8, 0, -0.7], groundK: 0,
    } },
    { u: 0.56, ease: "in", pose: {
      pelvisPos: [0, 0.18, 0], pelvisRot: [-0.5, 0, 1.3], lowSpineRot: [0.15, 0, 0], upChestRot: [0.15, 0, 0], headRot: [0.3, 0, 0.2],
      hipL: [-0.9, 0, 0.3], kneeL: 1.0, hipR: [-0.5, 0, -0.1], kneeR: 0.8, shL: [-1.0, 0, 0.8], elL: -0.5, shR: [-0.5, 0, -0.5], elR: -0.5, groundK: 0.8,
    } },
    // … and over onto its back
    { u: 0.8, pose: { pelvisPos: [0, 0.13, 0], pelvisRot: [-1.4, 0, 0.5], lowSpineRot: [0.08, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.2, 0.2, 0], hipL: [-0.5, 0, 0.2], kneeL: 0.6, hipR: [-0.3, 0, -0.2], kneeR: 0.5, shL: [-0.2, 0, 1.1], elL: -0.2, shR: [-0.1, 0, -0.9], elR: -0.3, groundK: 1 } },
    { u: 1, pose: { ...SUPINE } },
  ],
});

// ---------------------------------------------------------------------------
// FORWARD (hit from behind) — alive
// ---------------------------------------------------------------------------
const zKnockFwd = fall({
  name: "z_knockdown_fwd", label: "Zombie trúng thân từ sau → ngã sấp (chống tay)", dur: 1.25,
  fall: { dir: "front", zones: ["torso"], ends: "prone", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.16, z: 0.2, ease: "out" }, { u: 0.45, z: 0.6 }, { u: 0.66, z: 0.86, ease: "out" }, { u: 1, z: 0.9, ease: "out" }],
  contacts: { L: [[0, 0.1], [0.22, 0.34]], R: [[0, 0.24]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.4, name: "knees_ground" }, { u: 0.64, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.08, ease: "out", pose: { pelvisRot: [0.2, 0, 0], lowSpineRot: [-0.15, 0, 0], upChestRot: [-0.25, 0, 0], headRot: [-0.4, 0, 0], shL: [0.4, 0, 0.5], elL: -0.4, shR: [0.4, 0, -0.5], elR: -0.4 } },
    { u: 0.26, pose: {
      pelvisPos: [0, 0.74, 0], pelvisRot: [0.45, 0, 0.04], lowSpineRot: [0.15, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.3, 0, 0],
      hipL: [-0.9, 0, 0.1], kneeL: 0.9, ankleL: -0.2, hipR: [-0.1, 0, -0.1], kneeR: 0.7, shL: [-1.5, 0, 0.3], elL: -0.5, shR: [-1.5, 0, -0.3], elR: -0.5,
    } },
    { u: 0.42, pose: {
      pelvisPos: [0, 0.42, 0], pelvisRot: [0.75, 0, 0.05], lowSpineRot: [0.1, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.5, 0, 0],
      hipL: [-0.9, 0, 0.12], kneeL: 1.7, ankleL: 0.5, hipR: [-0.7, 0, -0.14], kneeR: 1.6, ankleR: 0.5, shL: [-1.7, 0, 0.3], elL: -0.3, shR: [-1.7, 0, -0.3], elR: -0.3, groundK: 0,
    } },
    { u: 0.64, ease: "in", pose: {
      pelvisPos: [0, 0.14, 0], pelvisRot: [1.45, 0, 0.08], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.15, 0, 0], headRot: [-0.4, 0.3, 0],
      hipL: [0.0, 0, 0.1], kneeL: 0.8, ankleL: 0.7, hipR: [0.05, 0, -0.15], kneeR: 0.5, ankleR: 0.7, shL: [-2.6, 0, 0.5], elL: -0.9, shR: [-2.6, 0, -0.5], elR: -0.9, groundK: 1,
    } },
    { u: 1, pose: { ...PRONE, shL: [-2.5, 0, 0.6], elL: -1.0, shR: [-2.4, 0, -0.5], elR: -0.9 } },
  ],
});
// up again from the front: pushes itself up, a knee under it, onto its feet
const zGetupFront = fall({
  name: "z_getup_front", label: "Zombie đứng dậy (từ nằm sấp)", dur: 2.2, base: PRONE, previewFrom: "z_knockdown_fwd",
  root: [{ u: 0.3, z: 0 }, { u: 0.7, z: -0.18, ease: "inOut" }, { u: 1, z: -0.2 }],
  contacts: { L: [[0.6, 1]], R: [[0.7, 1]] },
  events: [{ u: 0.3, name: "sit_up" }, { u: 0.92, name: "on_feet" }],
  expr: [[0, "dead_snarl"], [0.3, "bite_open"], [0.85, "dead_snarl"]], hands: "claw",
  keys: [
    { u: 0, pose: { ...PRONE } },
    { u: 0.16, pose: { shL: [-1.4, 0, 0.9], elL: -1.9, shR: [-1.4, 0, -0.9], elR: -1.9, headRot: [-0.6, 0, 0] } },
    { u: 0.38, pose: {
      pelvisPos: [0, 0.34, 0], pelvisRot: [1.15, 0, 0], lowSpineRot: [-0.15, 0, 0], upChestRot: [-0.2, 0, 0], headRot: [-0.7, 0, 0.1],
      hipL: [-1.15, 0, 0.14], kneeL: 1.6, ankleL: 0.6, hipR: [-1.1, 0, -0.14], kneeR: 1.6, ankleR: 0.6, shL: [-1.2, 0, 0.25], elL: -0.15, shR: [-1.2, 0, -0.25], elR: -0.15, groundK: 0.4,
    } },
    { u: 0.6, pose: {
      pelvisPos: [0, 0.46, 0], pelvisRot: [0.7, 0, 0.05], lowSpineRot: [0.1, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.6, 0, 0.1],
      hipL: [-1.7, 0, 0.16], kneeL: 1.6, ankleL: -0.3, hipR: [-0.6, 0, -0.14], kneeR: 1.9, ankleR: 0.6, shL: [-0.9, 0, 0.2], elL: -0.3, shR: [-0.7, 0, -0.2], elR: -0.3, groundK: 0,
    } },
    { u: 0.8, pose: { pelvisPos: [0, 0.66, 0], pelvisRot: [0.4, 0, 0.04], hipL: [-1.0, 0, 0.1], kneeL: 1.0, ankleL: -0.2, hipR: [-0.6, 0, -0.1], kneeR: 1.0, ankleR: -0.3, shL: [-0.5, 0, 0.14], shR: [-0.6, 0, -0.12] } },
    { u: 1, pose: { ...ZS } },
  ],
});

// ---------------------------------------------------------------------------
// the BELLY (a shot, a thrust): it folds over the wound, a step back, the knees go, down on its back — alive
// ---------------------------------------------------------------------------
const zGutFold = fall({
  name: "z_gut_fold", label: "Zombie trúng bụng → gập người, khuỵu, ngã ngửa", dur: 1.6,
  fall: { dir: "back", zones: ["torso"], causes: ["shot", "melee"], ends: "supine", rank: { shot: 0, default: 3 } },
  root: [{ u: 0, z: 0 }, { u: 0.2, z: -0.16, ease: "out" }, { u: 0.55, z: -0.3 }, { u: 0.8, z: -0.5, ease: "out" }, { u: 1, z: -0.54, ease: "out" }],
  // Let the heels leave before the knees land, while the shins are still upright.
  contacts: { L: [[0, 0.12], [0.26, 0.43]], R: [[0, 0.43]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.5, name: "knees_ground" }, { u: 0.78, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.1, ease: "out", pose: { pelvisPos: [0, 0.8, -0.04], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.6, 0, 0], upChestRot: [0.5, 0, 0], headRot: [0.3, 0, 0], shL: [-0.5, -0.5, -0.3], elL: -1.7, shR: [-0.5, 0.5, 0.3], elR: -1.7 } },
    { u: 0.32, pose: { pelvisPos: [0, 0.76, -0.02], pelvisRot: [0.3, 0, 0.04], lowSpineRot: [0.65, 0, 0.05], upChestRot: [0.5, 0, 0.05], headRot: [0.4, 0, 0.1], hipL: [-0.3, 0, 0.1], kneeL: 0.5, hipR: [-0.5, 0, -0.1], kneeR: 0.7 } },
    { u: 0.5, ease: "in", pose: {
      pelvisPos: [0, 0.46, 0], pelvisRot: [0.05, 0, 0.05], lowSpineRot: [0.5, 0, 0], upChestRot: [0.45, 0, 0], headRot: [0.4, 0, 0.1],
      hipL: [-0.3, 0, 0.14], kneeL: 1.85, ankleL: 0.6, hipR: [-0.28, 0, -0.16], kneeR: 1.82, ankleR: 0.6, groundK: 0,
    } },
    { u: 0.62, pose: { pelvisPos: [0, 0.42, -0.05], pelvisRot: [-0.3, 0, 0.05], lowSpineRot: [0.3, 0, 0], upChestRot: [0.25, 0, 0], shL: [-0.3, -0.3, 0.2], elL: -1.2, shR: [-0.3, 0.3, -0.2], elR: -1.2 } },
    { u: 0.78, ease: "in", pose: {
      pelvisPos: [0, 0.15, 0], pelvisRot: [-1.4, 0, 0.05], lowSpineRot: [0.1, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.3, 0, 0],
      hipL: [-1.3, 0, 0.14], kneeL: 1.9, hipR: [-1.2, 0, -0.16], kneeR: 1.8, shL: [-0.1, 0, 0.9], elL: -0.6, shR: [-0.1, 0, -0.8], elR: -0.7, groundK: 1,
    } },
    { u: 1, pose: { ...SUPINE, hipL: [-0.5, 0, 0.18], kneeL: 0.9, hipR: [-0.6, 0, -0.25], kneeR: 1.1 } },
  ],
});

// ---------------------------------------------------------------------------
// the LEGS
// ---------------------------------------------------------------------------
// one leg is shot / struck from under it: that knee gives way, it goes down forward onto its hands — alive
const zLegOutR = fall({
  name: "z_leg_out_r", label: "Zombie trúng chân phải → khuỵu chân, ngã sấp về trước", dur: 1.2,
  fall: { dir: "front", zones: ["leg"], side: "R", ends: "prone", rank: 1 },
  root: [{ u: 0, x: 0, z: 0 }, { u: 0.3, x: -0.08, z: 0.14, ease: "out" }, { u: 0.62, x: -0.14, z: 0.6 }, { u: 1, x: -0.16, z: 0.7, ease: "out" }],
  contacts: { L: [[0, 0.5]], R: [[0, 0.06]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.34, name: "knees_ground" }, { u: 0.62, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.1, ease: "out", pose: { hipR: [0.5, 0, -0.1], kneeR: 1.3, ankleR: 0.5, pelvisRot: [0.14, 0, -0.2], upChestRot: [0.2, 0, 0.2], headRot: [-0.3, 0, 0.2], shL: [-1.0, 0, 0.6], elL: -0.4, shR: [-0.3, 0, -0.8], elR: -0.4 } },
    { u: 0.34, ease: "in", pose: {
      pelvisPos: [-0.05, 0.5, 0], pelvisRot: [0.3, 0, -0.3], lowSpineRot: [0.2, 0, 0.15], upChestRot: [0.2, 0, 0.15], headRot: [-0.4, 0, 0.1],
      hipL: [-0.9, 0, 0.2], kneeL: 1.2, ankleL: -0.2, hipR: [-0.1, 0, -0.15], kneeR: 1.9, ankleR: 0.6, shL: [-1.5, 0, 0.3], elL: -0.5, shR: [-1.4, 0, -0.4], elR: -0.5, groundK: 0,
    } },
    { u: 0.62, ease: "in", pose: {
      pelvisPos: [0, 0.14, 0], pelvisRot: [1.45, 0, 0.1], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.15, 0, 0], headRot: [-0.4, -0.3, 0],
      hipL: [0.0, 0, 0.12], kneeL: 0.5, ankleL: 0.7, hipR: [0.1, 0, -0.3], kneeR: 0.8, ankleR: 0.7, shL: [-2.5, 0, 0.5], elL: -0.9, shR: [-2.5, 0, -0.5], elR: -1.0, groundK: 1,
    } },
    { u: 1, pose: { ...PRONE, hipR: [0.1, 0, -0.35], kneeR: 0.45, shL: [-2.5, 0, 0.6], elL: -1.0, shR: [-2.4, 0, -0.5], elR: -0.9 } },
  ],
});
// both legs taken from under it (a low sweep from the front): the feet fly up, flat onto its back — alive
const zSweepBack = fall({
  name: "z_sweep_back", label: "Zombie bị quét chân → hai chân hất lên, ngã ngửa", dur: 0.95,
  fall: { dir: "back", zones: ["leg"], ends: "supine", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.3, z: 0.22, ease: "out" }, { u: 1, z: 0.26, ease: "out" }],
  contacts: { L: [[0, 0.05]], R: [[0, 0.05]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.5, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.22, ease: "out", pose: {
      pelvisPos: [0, 0.74, -0.12], pelvisRot: [-0.8, 0, 0.04], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [0.4, 0, 0],
      hipL: [-1.3, 0, 0.12], kneeL: 0.3, ankleL: 0.4, hipR: [-1.1, 0, -0.14], kneeR: 0.5, ankleR: 0.4, shL: [-1.6, 0, 0.7], elL: -0.3, shR: [-1.5, 0, -0.8], elR: -0.3, groundK: 0,
    } },
    { u: 0.5, ease: "in", pose: {
      pelvisPos: [0, 0.13, -0.3], pelvisRot: [-1.6, 0, 0.04], lowSpineRot: [0.06, 0, 0], upChestRot: [0.06, 0, 0], headRot: [0.1, 0, 0],
      hipL: [-0.9, 0, 0.14], kneeL: 0.3, hipR: [-0.7, 0, -0.16], kneeR: 0.5, shL: [-0.3, 0, 1.3], elL: -0.2, shR: [-0.3, 0, -1.2], elR: -0.25, groundK: 1,
    } },
    { u: 0.68, pose: { hipL: [-0.4, 0, 0.14], hipR: [-0.3, 0, -0.18], headRot: [0.25, -0.2, 0] } },
    { u: 1, pose: { ...SUPINE, pelvisPos: [0, 0.12, -0.3] } },
  ],
});

// ---------------------------------------------------------------------------
// THROWN: a vehicle, a blast
// ---------------------------------------------------------------------------
// struck from the front by something big and fast: folded over it, thrown a long way back, lands on its back and skids
const zVehicleBack = fall({
  name: "z_vehicle_back", label: "Zombie bị xe tông từ trước → gập người, văng ngửa ra xa", dur: 1.5,
  fall: { dir: "back", zones: ["torso", "leg", "head"], causes: ["vehicle", "blast"], ends: "supine", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.08, z: -0.25 }, { u: 0.5, z: -3.3 }, { u: 0.7, z: -4.0, ease: "out" }, { u: 1, z: -4.3, ease: "out" }],
  contacts: { L: [[0, 0.03]], R: [[0, 0.03]] },
  events: [{ u: 0.01, name: "hit" }, { u: 0.52, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    // folded over what hit it
    { u: 0.07, ease: "out", pose: { pelvisPos: [0, 0.9, -0.1], pelvisRot: [0.5, 0, 0], lowSpineRot: [0.6, 0, 0], upChestRot: [0.5, 0, 0], headRot: [0.4, 0, 0], hipL: [-0.9, 0, 0.1], kneeL: 0.3, hipR: [-0.8, 0, -0.1], kneeR: 0.4, shL: [-1.6, 0, 0.3], elL: -0.3, shR: [-1.6, 0, -0.3], elR: -0.3 } },
    // in the air, turning onto its back
    { u: 0.26, pose: {
      pelvisPos: [0, 1.25, 0], pelvisRot: [-0.9, 0, 0.1], lowSpineRot: [0.2, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.3, 0.1, 0.1],
      hipL: [-1.1, 0, 0.2], kneeL: 0.7, ankleL: 0.3, hipR: [-0.6, 0, -0.2], kneeR: 1.1, ankleR: 0.3, shL: [-1.8, 0, 1.0], elL: -0.3, shR: [-1.5, 0, -1.1], elR: -0.4, groundK: 0,
    } },
    { u: 0.42, ease: "in", pose: { pelvisPos: [0, 0.75, 0], pelvisRot: [-1.4, 0, 0.1], hipL: [-0.8, 0, 0.2], kneeL: 0.4, hipR: [-0.5, 0, -0.2], kneeR: 0.7, shL: [-1.0, 0, 1.2], shR: [-0.9, 0, -1.2], groundK: 0 } },
    { u: 0.52, ease: "in", pose: {
      pelvisPos: [0, 0.14, 0], pelvisRot: [-1.6, 0, 0.06], lowSpineRot: [0.06, 0, 0], upChestRot: [0.06, 0, 0], headRot: [0.1, 0, 0],
      hipL: [-0.7, 0, 0.2], kneeL: 0.3, hipR: [-0.5, 0, -0.25], kneeR: 0.5, shL: [-0.3, 0, 1.3], elL: -0.2, shR: [-0.2, 0, -1.2], elR: -0.25, groundK: 1,
    } },
    { u: 0.7, pose: { hipL: [-0.2, 0, 0.2], hipR: [-0.3, 0.1, -0.3], kneeR: 0.7, headRot: [0.3, -0.3, 0] } },
    { u: 1, pose: { ...SUPINE } },
  ],
});
// struck from BEHIND by something big, or a blast behind it: thrown forward, lands on its front and skids
const zThrownFwd = fall({
  name: "z_thrown_fwd", label: "Zombie bị tông / hất từ sau → văng sấp ra xa", dur: 1.4,
  fall: { dir: "front", zones: ["torso", "leg", "head"], causes: ["vehicle", "blast"], ends: "prone", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.08, z: 0.25 }, { u: 0.5, z: 2.9 }, { u: 0.72, z: 3.5, ease: "out" }, { u: 1, z: 3.7, ease: "out" }],
  contacts: { L: [[0, 0.03]], R: [[0, 0.03]] },
  events: [{ u: 0.01, name: "hit" }, { u: 0.52, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    // the back arches under the blow, the head whips back
    { u: 0.07, ease: "out", pose: { pelvisPos: [0, 0.9, 0.06], pelvisRot: [-0.1, 0, 0], lowSpineRot: [-0.4, 0, 0], upChestRot: [-0.4, 0, 0], headRot: [-0.6, 0, 0], shL: [0.6, 0, 0.6], elL: -0.3, shR: [0.6, 0, -0.6], elR: -0.3, hipL: [0.3, 0, 0.1], kneeL: 0.5, hipR: [0.4, 0, -0.1], kneeR: 0.6 } },
    { u: 0.28, pose: {
      pelvisPos: [0, 1.15, 0], pelvisRot: [1.1, 0, 0.08], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.15, 0, 0], headRot: [-0.6, 0, 0.1],
      hipL: [0.3, 0, 0.2], kneeL: 0.7, ankleL: 0.5, hipR: [0.1, 0, -0.2], kneeR: 1.0, ankleR: 0.5, shL: [-2.4, 0, 0.6], elL: -0.3, shR: [-2.3, 0, -0.7], elR: -0.3, groundK: 0,
    } },
    { u: 0.44, ease: "in", pose: { pelvisPos: [0, 0.6, 0], pelvisRot: [1.4, 0, 0.08], hipL: [0.1, 0, 0.2], kneeL: 0.5, hipR: [0.1, 0, -0.2], kneeR: 0.6, groundK: 0 } },
    { u: 0.52, ease: "in", pose: {
      pelvisPos: [0, 0.14, 0], pelvisRot: [1.5, 0, 0.1], lowSpineRot: [-0.05, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.3, 0.6, 0],
      hipL: [0.0, 0, 0.14], kneeL: 0.9, ankleL: 0.7, hipR: [0.05, 0, -0.2], kneeR: 0.5, ankleR: 0.7, shL: [-2.6, 0, 0.7], elL: -0.5, shR: [-2.5, 0, -0.6], elR: -0.5, groundK: 1,
    } },
    { u: 0.72, pose: { kneeL: 0.4, kneeR: 0.6 } },
    { u: 1, pose: { ...PRONE } },
  ],
});

// ---------------------------------------------------------------------------
// From a HEIGHT: the drop itself is the track's (a segment with `drop`: the root comes down as a stone falls);
// these are the body in the air and the landings.
// ---------------------------------------------------------------------------
const AIR = {
  pelvisPos: [0, 0.86, 0], pelvisRot: [0.5, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.15, 0, 0], headRot: [-0.3, 0, 0],
  hipL: [-0.5, 0, 0.2], kneeL: 0.9, ankleL: 0.4, hipR: [0.2, 0, -0.2], kneeR: 0.6, ankleR: 0.4, shL: [-2.2, 0, 0.7], elL: -0.5, shR: [-1.9, 0, -0.9], elR: -0.6, groundK: 0,
};
const zFallAir = {
  name: "z_fall_air", label: "Zombie đang rơi (quẫy trong không trung)", kind: "pose", dur: 0.5, base: AIR, contacts: { L: [], R: [] }, expr: "bite_open", hands: "spread",
  keys: [
    { u: 0, pose: { ...AIR } },
    { u: 0.5, pose: { pelvisRot: [0.62, 0, 0.08], hipL: [0.2, 0, 0.2], kneeL: 0.6, hipR: [-0.5, 0, -0.2], kneeR: 0.9, shL: [-1.9, 0, 0.9], elL: -0.6, shR: [-2.2, 0, -0.7], elR: -0.5, headRot: [-0.4, 0.1, 0] } },
  ],
};
// lands flat on its front
const zLandFront = fall({
  name: "z_land_front", label: "Zombie rơi xuống → đập sấp xuống đất", dur: 0.9, base: AIR,
  fall: { dir: "front", zones: ["torso", "head", "leg"], causes: ["height"], ends: "prone", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.2, z: 0.25, ease: "out" }, { u: 1, z: 0.3 }],
  contacts: { L: [], R: [] }, events: [{ u: 0.02, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...AIR } },
    { u: 0.1, ease: "in", pose: { ...PRONE, pelvisPos: [0, 0.14, 0], shL: [-2.5, 0, 0.8], elL: -0.6, shR: [-2.4, 0, -0.7], elR: -0.6, kneeL: 0.9, kneeR: 0.7, groundK: 1 } },
    // a small bounce
    { u: 0.26, pose: { pelvisPos: [0, 0.2, 0], kneeL: 0.5, kneeR: 0.9, headRot: [-0.5, 0.3, 0], groundK: 0.5 } },
    { u: 0.44, pose: { pelvisPos: [0, 0.12, 0], groundK: 1 } },
    { u: 1, pose: { ...PRONE } },
  ],
});
// lands on its back
const zLandBack = fall({
  name: "z_land_back", label: "Zombie rơi xuống → đập ngửa xuống đất", dur: 0.9, base: AIR,
  fall: { dir: "back", zones: ["torso", "head", "leg"], causes: ["height"], ends: "supine", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.2, z: -0.2, ease: "out" }, { u: 1, z: -0.24 }],
  contacts: { L: [], R: [] }, events: [{ u: 0.02, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...AIR, pelvisRot: [-0.6, 0, 0] } },
    { u: 0.1, ease: "in", pose: { ...SUPINE, pelvisPos: [0, 0.14, 0], hipL: [-0.9, 0, 0.2], kneeL: 0.5, hipR: [-0.7, 0, -0.2], kneeR: 0.7, shL: [-0.4, 0, 1.3], shR: [-0.3, 0, -1.2], groundK: 1 } },
    { u: 0.26, pose: { pelvisPos: [0, 0.2, 0], hipL: [-0.5, 0, 0.2], hipR: [-0.4, 0, -0.2], headRot: [0.4, 0, 0], groundK: 0.5 } },
    { u: 0.44, pose: { pelvisPos: [0, 0.12, 0], groundK: 1 } },
    { u: 1, pose: { ...SUPINE } },
  ],
});
// the living only: lands on its feet, deep into the knees, a hand down, up again (a drop of a floor, not of a roof)
const landFeet = {
  name: "land_feet", label: "Nhảy / rơi xuống → tiếp đất bằng chân, chống tay, đứng dậy", kind: "oneshot", dur: 1.0, base: HS,
  fall: { dir: "feet", zones: ["torso", "head", "leg"], causes: ["height"], ends: "feet", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.3, z: 0.2, ease: "out" }, { u: 1, z: 0.3, ease: "inOut" }],
  contacts: { L: [[0.02, 1]], R: [[0.02, 1]] }, events: [{ u: 0.02, name: "land" }],
  expr: [[0, "shout"], [0.4, "grim"]], hands: "spread",
  keys: [
    { u: 0, pose: { ...HS, pelvisPos: [0, 0.82, 0], hipL: [-0.4, 0, 0.1], kneeL: 0.6, hipR: [-0.3, 0, -0.1], kneeR: 0.5, shL: [-1.2, 0, 0.6], elL: -0.5, shR: [-1.2, 0, -0.6], elR: -0.5 } },
    { u: 0.16, ease: "out", pose: {
      pelvisPos: [0, 0.42, 0.02], pelvisRot: [0.35, 0, 0], lowSpineRot: [0.4, 0, 0], upChestRot: [0.3, 0, 0], headRot: [-0.5, 0, 0],
      hipL: [-1.7, 0, 0.16], kneeL: 2.1, ankleL: -0.5, hipR: [-1.5, 0, -0.16], kneeR: 2.0, ankleR: -0.4, shL: [-0.9, 0, 0.3], elL: -0.3, shR: [-1.0, 0, -0.2], elR: -0.2,
    } },
    { u: 0.4, pose: { pelvisPos: [0, 0.46, 0.04], shR: [-1.1, 0, -0.1], elR: -0.1, headRot: [-0.4, 0, 0] } },
    { u: 0.75, pose: { pelvisPos: [0, 0.74, 0.02], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.1, 0, 0], hipL: [-0.6, 0, 0.1], kneeL: 0.9, ankleL: -0.25, hipR: [-0.4, 0, -0.1], kneeR: 0.8, ankleR: -0.3, shL: [-0.2, 0, 0.14], elL: -0.5, shR: [-0.2, 0, -0.14], elR: -0.5 } },
    { u: 1, pose: { ...HS } },
  ],
};

// ---------------------------------------------------------------------------
// CRAWLING on: a leg is gone, it is not dead — it drags itself after its prey on its arms
// ---------------------------------------------------------------------------
const CRAWL = {
  pelvisPos: [0, 0.12, 0], pelvisRot: [1.5, 0, 0], lowSpineRot: [-0.3, 0, 0], upChestRot: [-0.35, 0, 0], headRot: [-0.75, 0, 0],
  hipL: [0.0, 0, 0.1], kneeL: 0.2, ankleL: 0.8, hipR: [0.05, 0, -0.2], kneeR: 0.45, ankleR: 0.8,
  shL: [-2.6, 0, 0.35], elL: -0.5, shR: [-1.5, 0, -0.5], elR: -1.7, groundK: 1, shadowScale: 1.5,
};
const zCrawl = {
  name: "z_crawl", label: "Zombie bò lết bằng tay (chân kéo lê)", kind: "cycle", dur: 1.2, stride: 0.62, base: CRAWL,
  contacts: { L: [], R: [] }, expr: "bite_open", hands: "claw", events: [{ u: 0.25, name: "drag_L" }, { u: 0.75, name: "drag_R" }],
  keys: [
    // left arm reaches out along the ground, hauls the body up to it; then the right
    { u: 0, pose: { shL: [-2.7, 0, 0.35], elL: -0.35, shR: [-1.4, 0, -0.55], elR: -1.8, upChestRot: [-0.35, 0.12, 0], pelvisRot: [1.5, 0.06, 0.06], headRot: [-0.75, -0.1, 0] } },
    { u: 0.3, ease: "in", pose: { shL: [-1.5, 0, 0.5], elL: -1.7, upChestRot: [-0.42, 0.04, 0], pelvisPos: [0.015, 0.12, 0] } },
    { u: 0.5, pose: { shR: [-2.7, 0, -0.35], elR: -0.35, shL: [-1.4, 0, 0.55], elL: -1.8, upChestRot: [-0.35, -0.12, 0], pelvisRot: [1.5, -0.06, -0.06], headRot: [-0.75, 0.1, 0] } },
    { u: 0.8, ease: "in", pose: { shR: [-1.5, 0, -0.5], elR: -1.7, upChestRot: [-0.42, -0.04, 0], pelvisPos: [-0.015, 0.12, 0] } },
    { u: 0.25, pose: { hipR: [0.05, 0.1, -0.25], kneeR: 0.55 } },
    { u: 0.75, pose: { hipR: [0.05, -0.05, -0.15], kneeR: 0.35 } },
  ],
};
// crawling on purpose, legs sound (owner 2026-12-09, engine/pace.js: 60 % — `z_crawl`, by the arms alone, is 40 %):
// an arm reaches and hauls while the knee of the other side is drawn up and pushes
const zCrawlActive = {
  name: "z_crawl_active", label: "Zombie bò chủ động (tay kéo, gối đẩy)", kind: "cycle", dur: 1.2, stride: 0.932, base: CRAWL,
  contacts: { L: [], R: [] }, expr: "bite_open", hands: "claw", events: [{ u: 0.25, name: "drag_L" }, { u: 0.75, name: "drag_R" }],
  keys: [
    { u: 0, pose: {
      shL: [-2.75, 0, 0.35], elL: -0.3, shR: [-1.4, 0, -0.55], elR: -1.8, upChestRot: [-0.4, 0.14, 0], pelvisRot: [1.46, 0.08, 0.1], pelvisPos: [0, 0.15, 0], headRot: [-0.8, -0.1, 0],
      hipR: [-0.55, 0, -0.75], kneeR: 1.35, ankleR: 0.3, hipL: [0.05, 0, 0.12], kneeL: 0.15, ankleL: 0.8,
    } },
    { u: 0.3, ease: "in", pose: { shL: [-1.5, 0, 0.5], elL: -1.7, upChestRot: [-0.45, 0.04, 0], pelvisPos: [0.02, 0.14, 0], hipR: [-0.1, 0, -0.3], kneeR: 0.5 } },
    { u: 0.5, pose: {
      shR: [-2.75, 0, -0.35], elR: -0.3, shL: [-1.4, 0, 0.55], elL: -1.8, upChestRot: [-0.4, -0.14, 0], pelvisRot: [1.46, -0.08, -0.1], pelvisPos: [0, 0.15, 0], headRot: [-0.8, 0.1, 0],
      hipL: [-0.55, 0, 0.75], kneeL: 1.35, ankleL: 0.3, hipR: [0.05, 0, -0.12], kneeR: 0.15, ankleR: 0.8,
    } },
    { u: 0.8, ease: "in", pose: { shR: [-1.5, 0, -0.5], elR: -1.7, upChestRot: [-0.45, -0.04, 0], pelvisPos: [-0.02, 0.14, 0], hipL: [-0.1, 0, 0.3], kneeL: 0.5 } },
  ],
};
// down and nowhere to go: propped on one arm, the other clawing at the air
const zProneReach = {
  name: "z_prone_reach", label: "Zombie nằm sấp, chống tay vươn cào", kind: "pose", dur: 1.8, base: CRAWL, contacts: { L: [], R: [] }, expr: "bite_open", hands: "claw",
  keys: [
    { u: 0, pose: { shL: [-2.5, 0, 0.3], elL: -0.5, headRot: [-0.8, 0.1, 0] } },
    { u: 0.4, pose: { shL: [-2.2, 0, 0.5], elL: -0.9, headRot: [-0.7, -0.15, 0], upChestRot: [-0.4, 0.06, 0] } },
    { u: 0.7, pose: { shL: [-2.6, 0, 0.2], elL: -0.3, headRot: [-0.85, 0.05, 0] } },
  ],
};
const zDeadStillFront = {
  name: "z_dead_still_front", label: "Zombie đang nằm sấp → bất động", kind: "pose", dur: 4, base: { ...PRONE }, expr: "dead_closed", hands: "limp", contacts: { L: [], R: [] }, keys: [{ u: 0, pose: { groundK: 1 } }],
};

// ---------------------------------------------------------------------------
// STAIRS: head over heels down a flight (the track brings the root down the slope: segment `ramp`)
// ---------------------------------------------------------------------------
const TUCK = { hipL: [-1.6, 0, 0.14], kneeL: 1.8, ankleL: 0.3, hipR: [-1.4, 0, -0.16], kneeR: 1.6, ankleR: 0.3 };
const zStairsTumble = fall({
  name: "z_stairs_tumble", label: "Zombie lộn nhào xuống cầu thang", dur: 2.1,
  fall: { dir: "front", zones: ["torso", "head", "leg"], causes: ["stairs"], ends: "prone", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.12, z: 0.3, ease: "out" }, { u: 0.8, z: 2.8 }, { u: 1, z: 3.0, ease: "out" }],
  contacts: { L: [[0, 0.06]], R: [[0, 0.04]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.2, name: "hit_ground" }, { u: 0.5, name: "hit_ground" }, { u: 0.8, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    // pitches forward, the hands go out
    { u: 0.1, ease: "out", pose: { pelvisPos: [0, 0.7, 0], pelvisRot: [0.9, 0, 0.05], lowSpineRot: [0.3, 0, 0], upChestRot: [0.3, 0, 0], headRot: [-0.3, 0, 0], shL: [-2.0, 0, 0.4], elL: -0.4, shR: [-2.0, 0, -0.4], elR: -0.4, hipL: [-0.4, 0, 0.1], kneeL: 0.6, hipR: [0.2, 0, -0.1], kneeR: 0.9 } },
    // over its head: one full turn, tucked
    { u: 0.24, pose: { pelvisPos: [0, 0.42, 0], pelvisRot: [2.4, 0, 0.1], lowSpineRot: [0.5, 0, 0], upChestRot: [0.5, 0, 0], headRot: [0.5, 0, 0], ...TUCK, shL: [-1.2, 0, 0.6], elL: -1.2, shR: [-1.0, 0, -0.7], elR: -1.3, groundK: 0.5 } },
    { u: 0.4, pose: { pelvisPos: [0, 0.34, 0], pelvisRot: [4.4, 0, -0.1], lowSpineRot: [0.4, 0, 0], upChestRot: [0.3, 0, 0], headRot: [0.3, 0, 0], hipL: [-1.0, 0, 0.3], kneeL: 1.0, hipR: [-1.5, 0, -0.2], kneeR: 1.7, shL: [-0.6, 0, 1.2], elL: -0.5, shR: [-1.6, 0, -0.6], elR: -0.9, groundK: 0.5 } },
    { u: 0.56, pose: { pelvisPos: [0, 0.4, 0], pelvisRot: [6.6, 0, 0.1], lowSpineRot: [0.4, 0, 0], upChestRot: [0.3, 0, 0], headRot: [0.2, 0, 0], ...TUCK, shL: [-1.8, 0, 0.5], elL: -0.8, shR: [-0.7, 0, -1.1], elR: -0.6, groundK: 0.5 } },
    // … and half a turn more, flat onto its front at the bottom
    { u: 0.8, ease: "in", pose: { pelvisPos: [0, 0.14, 0], pelvisRot: [7.75, 0, 0.1], lowSpineRot: [-0.05, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.3, 0.5, 0], hipL: [0, 0, 0.14], kneeL: 0.8, ankleL: 0.7, hipR: [0.05, 0, -0.2], kneeR: 0.5, ankleR: 0.7, shL: [-2.4, 0, 0.8], elL: -0.6, shR: [-0.4, 0, -0.9], elR: -0.5, groundK: 1 } },
    { u: 1, pose: { ...PRONE, pelvisRot: [1.571 + Math.PI * 2, 0, 0.12] } },
  ],
});

// ---------------------------------------------------------------------------
// Over a RAIL (waist high). Two clips each way: over it — the body hangs head down past the rail — and the landing.
// Between the two the track lets it drop if the far side is lower (a balcony).
// ---------------------------------------------------------------------------
// driven BACK against a rail: the hips stop, the rest goes on — over backward
const zRailBack = fall({
  name: "z_over_rail_back", label: "Zombie bị đẩy lùi vào lan can → lộn ngửa qua lan can", dur: 0.95,
  fall: { dir: "back", zones: ["torso", "head"], causes: ["rail"], ends: "air", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.2, z: -0.22, ease: "out" }, { u: 0.6, z: -0.42 }, { u: 1, z: -0.8, ease: "in" }],
  contacts: { L: [[0, 0.34]], R: [[0, 0.3]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.2, name: "rail" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.2, ease: "out", pose: { pelvisPos: [0, 0.88, 0], pelvisRot: [-0.3, 0, 0], lowSpineRot: [-0.35, 0, 0], upChestRot: [-0.35, 0, 0], headRot: [0.4, 0, 0], shL: [-1.9, 0, 0.6], elL: -0.3, shR: [-2.0, 0, -0.6], elR: -0.3, hipL: [-0.3, 0, 0.1], kneeL: 0.3, hipR: [-0.2, 0, -0.1], kneeR: 0.3 } },
    // the feet leave the ground: it lies back over the rail
    { u: 0.5, pose: { pelvisPos: [0, 1.04, 0], pelvisRot: [-1.45, 0, 0.05], lowSpineRot: [-0.3, 0, 0], upChestRot: [-0.3, 0, 0], headRot: [-0.3, 0, 0], shL: [-2.8, 0, 0.5], elL: -0.2, shR: [-2.8, 0, -0.5], elR: -0.2, hipL: [-0.5, 0, 0.14], kneeL: 0.5, hipR: [-0.2, 0, -0.14], kneeR: 0.8, groundK: 0 } },
    { u: 0.78, pose: { pelvisPos: [0, 1.06, 0], pelvisRot: [-2.4, 0, 0.05], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [0, 0, 0], hipL: [-0.9, 0, 0.2], kneeL: 0.7, hipR: [-0.4, 0, -0.2], kneeR: 1.0, shL: [-2.6, 0, 0.8], shR: [-2.5, 0, -0.9], groundK: 0 } },
    { u: 1, ease: "in", pose: { pelvisPos: [0, 1.14, 0], pelvisRot: [-3.1, 0, 0.05], lowSpineRot: [0.1, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.2, 0, 0], hipL: [-1.0, 0, 0.2], kneeL: 0.9, hipR: [-0.6, 0, -0.2], kneeR: 1.1, shL: [-2.2, 0, 0.9], elL: -0.4, shR: [-2.1, 0, -1.0], elR: -0.4, groundK: 0 } },
  ],
});
const RAIL_BACK_END = zRailBack.keys[zRailBack.keys.length - 1].pose;
const zRailLandFront = fall({
  name: "z_rail_land_front", label: "Zombie rơi sau khi lộn ngửa qua lan can → đập sấp", dur: 0.7, base: RAIL_BACK_END,
  fall: { dir: "railback", zones: ["torso"], causes: ["rail"], ends: "prone", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.3, z: -0.8 }, { u: 1, z: -1.05, ease: "out" }],
  contacts: { L: [], R: [] }, events: [{ u: 0.3, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...RAIL_BACK_END } },
    // it topples about its head: the hips come down along that arc (the head is never pushed into the ground)
    { u: 0.1, pose: { pelvisPos: [0, 1.0, 0], pelvisRot: [-3.7, 0, 0.06], lowSpineRot: [0.05, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.15, 0.1, 0] } },
    { u: 0.2, pose: { pelvisPos: [0, 0.66, 0], pelvisRot: [-4.3, 0, 0.08], lowSpineRot: [0, 0, 0], upChestRot: [0, 0, 0], headRot: [0, 0.3, 0] } },
    { u: 0.3, pose: { ...PRONE, pelvisPos: [0, 0.14, 0], pelvisRot: [1.571 - Math.PI * 2, 0, 0.1], kneeL: 0.9, kneeR: 0.7, shL: [-2.5, 0, 0.8], elL: -0.6, shR: [-2.4, 0, -0.7], elR: -0.6, groundK: 1 } },
    { u: 0.5, pose: { pelvisPos: [0, 0.2, 0], kneeL: 0.5, kneeR: 0.9, groundK: 0.5 } },
    { u: 0.7, pose: { pelvisPos: [0, 0.12, 0], groundK: 1 } },
    { u: 1, pose: { ...PRONE, pelvisRot: [1.571 - Math.PI * 2, 0, 0.12] } },
  ],
});
// thrown FORWARD onto a rail: folds over it at the hips, the legs come up behind — over forward
const zRailFwd = fall({
  name: "z_over_rail_fwd", label: "Zombie lao / bị hất về trước vào lan can → lộn sấp qua lan can", dur: 0.95,
  fall: { dir: "front", zones: ["torso", "head"], causes: ["rail"], ends: "air", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.2, z: 0.22, ease: "out" }, { u: 0.6, z: 0.42 }, { u: 1, z: 0.8, ease: "in" }],
  contacts: { L: [[0, 0.3]], R: [[0, 0.34]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.2, name: "rail" }],
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    { u: 0.2, ease: "out", pose: { pelvisPos: [0, 0.9, 0], pelvisRot: [0.5, 0, 0], lowSpineRot: [0.45, 0, 0], upChestRot: [0.4, 0, 0], headRot: [-0.2, 0, 0], shL: [-2.2, 0, 0.4], elL: -0.3, shR: [-2.2, 0, -0.4], elR: -0.3, hipL: [0.2, 0, 0.1], kneeL: 0.3, hipR: [0.3, 0, -0.1], kneeR: 0.4 } },
    { u: 0.5, pose: { pelvisPos: [0, 1.04, 0], pelvisRot: [1.5, 0, 0.05], lowSpineRot: [0.35, 0, 0], upChestRot: [0.3, 0, 0], headRot: [0.2, 0, 0], shL: [-2.6, 0, 0.5], elL: -0.3, shR: [-2.6, 0, -0.5], elR: -0.3, hipL: [0.3, 0, 0.14], kneeL: 0.6, hipR: [0.1, 0, -0.14], kneeR: 0.9, groundK: 0 } },
    { u: 0.78, pose: { pelvisPos: [0, 1.06, 0], pelvisRot: [2.4, 0, 0.05], lowSpineRot: [0.2, 0, 0], upChestRot: [0.15, 0, 0], hipL: [0.1, 0, 0.2], kneeL: 0.9, hipR: [-0.2, 0, -0.2], kneeR: 0.6, shL: [-2.2, 0, 0.9], shR: [-2.1, 0, -0.9], groundK: 0 } },
    { u: 1, ease: "in", pose: { pelvisPos: [0, 1.14, 0], pelvisRot: [3.1, 0, 0.05], lowSpineRot: [0.1, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.2, 0, 0], hipL: [-0.4, 0, 0.2], kneeL: 0.8, hipR: [-0.7, 0, -0.2], kneeR: 0.6, shL: [-1.6, 0, 1.0], elL: -0.4, shR: [-1.5, 0, -1.1], elR: -0.4, groundK: 0 } },
  ],
});
const RAIL_FWD_END = zRailFwd.keys[zRailFwd.keys.length - 1].pose;
const zRailLandBack = fall({
  name: "z_rail_land_back", label: "Zombie rơi sau khi lộn sấp qua lan can → đập ngửa", dur: 0.7, base: RAIL_FWD_END,
  fall: { dir: "railfront", zones: ["torso"], causes: ["rail"], ends: "supine", rank: 1 },
  root: [{ u: 0, z: 0 }, { u: 0.3, z: 0.8 }, { u: 1, z: 1.05, ease: "out" }],
  contacts: { L: [], R: [] }, events: [{ u: 0.3, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...RAIL_FWD_END } },
    { u: 0.16, pose: { pelvisPos: [0, 0.66, 0], pelvisRot: [4.15, 0, 0.05], lowSpineRot: [0.1, 0, 0], upChestRot: [0.15, 0, 0], headRot: [0.3, 0, 0] } },
    { u: 0.3, ease: "in", pose: { ...SUPINE, pelvisPos: [0, 0.14, 0], pelvisRot: [-1.571 + Math.PI * 2, 0, 0.05], hipL: [-0.9, 0, 0.2], kneeL: 0.5, hipR: [-0.7, 0, -0.2], kneeR: 0.7, shL: [-0.4, 0, 1.3], shR: [-0.3, 0, -1.2], groundK: 1 } },
    { u: 0.5, pose: { pelvisPos: [0, 0.2, 0], hipL: [-0.5, 0, 0.2], hipR: [-0.4, 0, -0.2], groundK: 0.5 } },
    { u: 0.7, pose: { pelvisPos: [0, 0.12, 0], groundK: 1 } },
    { u: 1, pose: { ...SUPINE, pelvisRot: [-1.571 + Math.PI * 2, 0, 0.05] } },
  ],
});

// ---------------------------------------------------------------------------
// A SMALL ROUND IN THE HEAD (a handgun, owner 2026-12-09): the strings are cut. It drops straight down where it
// stands, onto its seat, sits there a beat with its chin on its chest — and tips over. Which way it tips is the
// scene's seeded throw (engine/ballistics.js); the clip only says `topple`. `dir: "sit"` keeps these out of the
// general pick (no cause x zone x direction query asks for "sit").
// ---------------------------------------------------------------------------
const SIT = {
  pelvisPos: [0, 0.13, 0], pelvisRot: [-0.16, 0, 0.03], lowSpineRot: [0.3, 0, 0.02], upChestRot: [0.32, 0, 0.03], headRot: [0.55, 0.05, 0.16],
  hipL: [-1.2, 0, 0.22], kneeL: 1.65, ankleL: -0.25, hipR: [-1.12, 0, -0.26], kneeR: 1.5, ankleR: -0.2,
  shL: [0.12, 0, 0.2], elL: -0.2, shR: [0.1, 0, -0.22], elR: -0.25, groundK: 1,
};
const SIT_DOWN = [
  { u: 0, pose: { ...ZS, groundK: 0 } },
  // the head snaps a little (a small round: no throw), the arms jerk and go slack
  { u: 0.04, ease: "out", pose: { headRot: [-0.42, 0.05, 0.1], upChestRot: [-0.06, 0, 0], shL: [-0.25, 0, 0.2], elL: -0.5, shR: [-0.35, 0, -0.2], elR: -0.4 } },
  // the knees fold under it
  { u: 0.17, ease: "in", pose: {
    pelvisPos: [0, 0.5, 0], pelvisRot: [0.05, 0, 0.04], lowSpineRot: [0.2, 0, 0], upChestRot: [0.22, 0, 0], headRot: [0.3, 0, 0.12],
    hipL: [-0.75, 0, 0.16], kneeL: 1.75, ankleL: 0.5, hipR: [-0.7, 0, -0.18], kneeR: 1.7, ankleR: 0.5, shL: [0.1, 0, 0.14], elL: -0.15, shR: [0.1, 0, -0.14], elR: -0.15, groundK: 0,
  } },
  // the seat hits the ground, the head nods late
  { u: 0.27, ease: "in", pose: { ...SIT, pelvisPos: [0, 0.12, 0], headRot: [0.2, 0, 0.1] } },
  { u: 0.33, pose: { pelvisPos: [0, 0.15, 0], upChestRot: [0.36, 0, 0.03], headRot: [0.62, 0.05, 0.18] } },
  { u: 0.42, pose: { ...SIT } },
];
const sitFall = (o) => fall({
  dur: 2.0, expr: [[0, "bite_open"], [0.04, "dead_closed"]], hands: [[0, "claw"], [0.04, "limp"]],
  root: [{ u: 0.04, x: 0, z: 0 }, { u: 0.27, x: 0, z: -0.2, ease: "in" }, { u: 1, x: 0, z: -0.2 }],
  contacts: { L: [[0, 0.5]], R: [[0, 0.5]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.27, name: "seat_ground" }, { u: 0.78, name: "hit_ground" }],
  ...o,
  fall: { dir: "sit", zones: ["head"], causes: ["shot"], rank: 1, ...o.fall },
});
// … over backward, the knees still up, then they fall open
const zHeadSitBack = sitFall({
  name: "z_head_sit_back", label: "Zombie trúng đầu (súng ngắn) → gục ngồi, đổ ngửa", fall: { topple: "back", ends: "supine" },
  keys: [
    ...SIT_DOWN,
    { u: 0.52, pose: { pelvisRot: [-0.3, 0, 0.03], upChestRot: [0.26, 0, 0.03], headRot: [0.5, 0.05, 0.16] } },
    { u: 0.7, ease: "in", pose: {
      pelvisPos: [0, 0.13, 0], pelvisRot: [-1.2, 0, 0.04], lowSpineRot: [0.12, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.3, 0, 0.1],
      hipL: [-1.3, 0, 0.22], kneeL: 1.5, hipR: [-1.2, 0, -0.26], kneeR: 1.4, shL: [-0.2, 0, 0.7], elL: -0.3, shR: [-0.2, 0, -0.7], elR: -0.3,
    } },
    { u: 0.78, ease: "in", pose: { pelvisRot: [-1.571, 0, 0.04], lowSpineRot: [0.05, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.1, -0.2, 0], shL: [0.0, 0, 1.1], elL: -0.3, shR: [0.0, 0, -1.0], elR: -0.35 } },
    { u: 0.86, pose: { headRot: [0.12, -0.3, 0] } },
    { u: 1, pose: { ...SUPINE, hipL: [-0.7, 0, 0.3], kneeL: 1.3, ankleL: 0.3, hipR: [-0.45, 0, -0.34], kneeR: 0.8, ankleR: 0.3 } },
  ],
});
// … onto its right side, curled as it sat
const zHeadSitR = sitFall({
  name: "z_head_sit_r", label: "Zombie trúng đầu (súng ngắn) → gục ngồi, đổ nghiêng phải", fall: { topple: "right", ends: "side" },
  keys: [
    ...SIT_DOWN,
    { u: 0.52, pose: { pelvisRot: [-0.16, 0, 0.22], upChestRot: [0.3, 0, 0.14], headRot: [0.5, 0, 0.32] } },
    { u: 0.7, ease: "in", pose: {
      pelvisPos: [0, 0.14, 0], pelvisRot: [-0.1, 0, 1.0], lowSpineRot: [0.25, 0, 0.1], upChestRot: [0.25, 0, 0.1], headRot: [0.3, 0, 0.35],
      hipL: [-1.1, 0, 0.3], kneeL: 1.5, hipR: [-1.0, 0, -0.1], kneeR: 1.4, shL: [-0.3, 0, 0.3], shR: [-0.3, 0, -0.9], elR: -0.5,
    } },
    { u: 0.78, ease: "in", pose: { ...SIDE_R, pelvisPos: [0, 0.15, 0], headRot: [0.15, 0, -0.1] } },
    { u: 0.86, pose: { pelvisPos: [0, 0.14, 0], headRot: [0.15, 0, 0.25] } },
    { u: 1, pose: { ...SIDE_R } },
  ],
});
// … forward over its own legs, folded in two
const zHeadSitFront = sitFall({
  name: "z_head_sit_front", label: "Zombie trúng đầu (súng ngắn) → gục ngồi, gập người về trước", fall: { topple: "front", ends: "prone" },
  keys: [
    ...SIT_DOWN,
    { u: 0.52, pose: { pelvisRot: [-0.05, 0, 0.03], lowSpineRot: [0.4, 0, 0.02], upChestRot: [0.42, 0, 0.03], headRot: [0.6, 0, 0.16] } },
    { u: 0.74, ease: "in", pose: {
      pelvisRot: [0.35, 0, 0.04], lowSpineRot: [0.75, 0, 0.03], upChestRot: [0.65, 0, 0.03], headRot: [0.5, 0.2, 0.1],
      hipL: [-1.75, 0, 0.3], kneeL: 0.9, ankleL: 0.3, hipR: [-1.7, 0, -0.34], kneeR: 0.7, ankleR: 0.3, shL: [-0.9, 0, 0.3], elL: -0.3, shR: [-0.8, 0, -0.3], elR: -0.35,
    } },
    { u: 0.82, pose: { lowSpineRot: [0.68, 0, 0.03], headRot: [0.35, 0.2, 0.1] } },
    { u: 1, pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [0.42, 0, 0.05], lowSpineRot: [0.8, 0, 0.04], upChestRot: [0.7, 0, 0.04], headRot: [0.5, 0.3, 0.1],
      hipL: [-1.85, 0, 0.32], kneeL: 0.55, ankleL: 0.4, hipR: [-1.8, 0, -0.36], kneeR: 0.4, ankleR: 0.4, shL: [-1.0, 0, 0.3], elL: -0.25, shR: [-0.9, 0, -0.3], elR: -0.3, groundK: 1,
    } },
  ],
});

// ---------------------------------------------------------------------------
// metadata for the falls that live in other files, the twins, the registry
// ---------------------------------------------------------------------------
/** `fall` metadata of clips defined elsewhere (zombie.js, zombie-combat.js) — attached at registration (index.js). */
export const FALL_META = {
  z_dead_back: { dir: "back", zones: ["head"], ends: "supine", rank: 1 },
  z_dead_spin: { dir: "back", zones: ["head"], ends: "supine", rank: 2 },
  z_dead_thrown: { dir: "back", zones: ["head", "torso"], causes: ["blast", "melee", "shot"], ends: "supine", rank: 3 },
  z_dead_crumple: { dir: "front", zones: ["head"], ends: "prone", rank: 2 },
  z_dead_fold: { dir: "front", zones: ["head"], ends: "prone", rank: 3 },
  z_dead_fwd: { dir: "front", zones: ["head"], ends: "prone", rank: 1 },
  z_dead_knees: { dir: "right", zones: ["head"], ends: "side", rank: 2 },
  z_knockdown_back: { dir: "back", zones: ["torso"], ends: "supine", rank: 1 },
  z_knockoff_crouch: { dir: "back", zones: ["torso"], ends: "supine", rank: 9, low: true },
};
const zombieFalls = [zDeadSideR, zKnockSideR, zKnockFwd, zGutFold, zLegOutR, zSweepBack, zVehicleBack, zThrownFwd, zLandFront, zLandBack, zStairsTumble, zRailBack, zRailLandFront, zRailFwd, zRailLandBack, zHeadSitBack, zHeadSitR, zHeadSitFront];
const lefts = [
  { ...mirrorClip(zHeadSitR, "z_head_sit_l", "Zombie trúng đầu (súng ngắn) → gục ngồi, đổ nghiêng trái"), fall: { ...zHeadSitR.fall, topple: "left" } },
  mirrorClip(zDeadSideR, "z_dead_side_l", "Zombie trúng đầu từ bên phải → đổ nghiêng sang trái"),
  mirrorClip(zKnockSideR, "z_knockdown_side_l", "Zombie trúng thân từ bên phải → loạng choạng ngã sang trái"),
  mirrorClip(zLegOutR, "z_leg_out_l", "Zombie trúng chân trái → khuỵu chân, ngã sấp về trước"),
];
export const FALL_CLIPS_Z = [...zombieFalls, ...lefts, zGetupFront, zFallAir, zCrawl, zCrawlActive, zProneReach, zDeadStillFront];

/** The same fall for the living: from the living stance, a frightened face (the segment closes the eyes when it must). */
export function livingTwin(z) {
  const name = z.name.replace(/^z_dead_/, "fall_").replace(/^z_/, "");
  const first = z.keys[0] && z.keys[0].pose.groundK === 0 && z.base === ZS;
  return {
    ...z, name, label: (z.label || name).replace(/^Zombie/, "Người"),
    base: z.base === ZS ? HS : z.base,
    keys: first ? [{ ...z.keys[0], pose: { ...HS, groundK: 0 } }, ...z.keys.slice(1)] : z.keys.map((k) => (k.pose === ZS || (k === z.keys[z.keys.length - 1] && z.name.startsWith("z_getup")) ? { ...k, pose: { ...HS } } : k)),
    expr: z.kind === "pose" ? "panic" : [[0, "shout"], [0.5, "panic"]], hands: "spread",
    previewFrom: undefined, previewThen: undefined,
  };
}
export const LAND_FEET = landFeet;
