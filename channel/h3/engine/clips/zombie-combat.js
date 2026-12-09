// The attacks of the dead and their falls by kind of blow — hand-keyed for this rig (see combat.js for the why
// and for the fields of an attack clip). Content rules: the dead never use the moves of the living (no punches,
// no kicks, no weapons): hands that claw and grab, a face that bites. Cartoon, never gory: a head hit closes the
// eyes and the body drops; a body hit only knocks it down.
import { attack, LEG, Z_CROUCH, CROUCH_LEGS } from "./combat.js";
import { ZOMBIE_STAND as STAND, ZOMBIE_FALLS } from "./zombie.js";

const z = (o) => attack({ family: "zombie", ready: STAND, hands: "claw", previewFrom: "z_idle", expr: [[0, "dead_snarl"], [0.2, "bite_open"], [0.8, "dead_snarl"]], ...o });

// --- a claw from high up, raked down at the head
const zClawHigh = z({
  name: "z_claw_high", label: "Zombie cào từ trên xuống (đầu)", blow: "down", level: "high", limb: "handR", range: 0.8, step: 0.3, dur: 0.8,
  wind: { pelvisPos: [0, 0.84, -0.02], pelvisRot: [0.04, 0, 0], lowSpineRot: [-0.05, -0.15, 0], upChestRot: [-0.1, -0.2, 0], headRot: [-0.2, 0.3, 0.1], shR: [-2.6, 0, -0.3], elR: -0.8, shL: [-0.9, 0, 0.2], elL: -1.0 },
  hit: { pelvisPos: [0, 0.78, 0.08], pelvisRot: [0.2, 0, 0], lowSpineRot: [0.3, 0.15, 0], upChestRot: [0.28, 0.2, 0], headRot: [-0.5, -0.2, 0.1], shR: [-1.5, 0, 0.1], elR: -0.5, shL: [-1.3, 0, 0.15], elL: -0.7 },
  follow: { pelvisPos: [0, 0.76, 0.09], pelvisRot: [0.2, 0, 0], lowSpineRot: [0.3, 0.2, 0], upChestRot: [0.3, 0.3, 0], headRot: [-0.55, -0.3, 0.1], shR: [-0.7, 0, 0.3], elR: -0.6, shL: [-1.3, 0, 0.15], elL: -0.7 },
});
// --- a swipe across at chest height with the left arm
const zClawSwipe = z({
  name: "z_claw_swipe", label: "Zombie quạt ngang (thân)", blow: "side", level: "mid", limb: "handL", range: 0.78, step: 0.26, dur: 0.78, strikeU: 0.48,
  wind: { pelvisPos: [0, 0.83, -0.02], pelvisRot: [0.08, 0.2, 0], lowSpineRot: [0.1, 0.35, 0], upChestRot: [0.1, 0.45, 0], headRot: [-0.2, -0.7, 0], shL: [-1.3, 0, 1.0], elL: -1.0, shR: [-0.8, 0, -0.2], elR: -1.0 },
  hit: { pelvisPos: [0, 0.78, 0.08], pelvisRot: [0.16, -0.15, 0], lowSpineRot: [0.25, -0.3, 0], upChestRot: [0.25, -0.4, 0], headRot: [-0.4, 0.6, 0], shL: [-1.45, 0, -0.25], elL: -0.3, shR: [-0.5, 0, -0.4], elR: -0.9 },
  follow: { pelvisPos: [0, 0.77, 0.09], pelvisRot: [0.16, -0.22, 0], lowSpineRot: [0.28, -0.45, 0], upChestRot: [0.28, -0.6, 0], headRot: [-0.4, 0.85, 0], shL: [-1.2, 0, -0.8], elL: -0.9, shR: [-0.4, 0, -0.5], elR: -0.9 },
});
// --- a dive at the legs / the waist, both hands
const zLungeLow = z({
  name: "z_lunge_low", label: "Zombie lao thấp (chân, hông)", blow: "thrust", level: "low", limb: "handR", both: true, range: 0.74, step: 0.36, dur: 0.86,
  legs: { wind: LEG.deep, hit: CROUCH_LEGS, follow: CROUCH_LEGS },
  wind: { pelvisPos: [0, 0.7, -0.03], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.5, 0, 0.1], shL: [0.4, 0, 0.3], elL: -1.0, shR: [0.4, 0, -0.3], elR: -1.0 },
  hit: { pelvisPos: [0, 0.55, 0.1], pelvisRot: [0.7, 0, 0], lowSpineRot: [0.4, 0, 0], upChestRot: [0.3, 0, 0], headRot: [-0.95, 0, 0.1], shL: [-1.9, 0, 0.15], elL: -0.2, shR: [-1.9, 0, -0.15], elR: -0.2 },
  follow: { pelvisPos: [0, 0.53, 0.11], pelvisRot: [0.72, 0, 0], lowSpineRot: [0.42, 0, 0], upChestRot: [0.32, 0, 0], headRot: [-0.95, 0, 0.1], shL: [-1.8, 0, 0.1], elL: -0.6, shR: [-1.8, 0, -0.1], elR: -0.6 },
});
// --- onto one who lies on the ground: it drops into a crouch over the body and STAYS there (a `bite` follows)
const zPounceFloor = z({
  name: "z_pounce_floor", label: "Zombie nhào xuống người nằm", blow: "down", level: "floor", limb: "handR", both: true, range: 0.62, step: 0.34, dur: 0.9, strikeU: 0.52, followU: 0.68,
  legs: { wind: LEG.deep, hit: CROUCH_LEGS, follow: {} },
  wind: { pelvisPos: [0, 0.74, -0.03], pelvisRot: [0.25, 0, 0], lowSpineRot: [0.2, 0, 0], upChestRot: [0.15, 0, 0], headRot: [-0.3, 0, 0.1], shL: [-2.3, 0, 0.4], elL: -0.5, shR: [-2.3, 0, -0.4], elR: -0.5 },
  hit: { pelvisPos: [0, 0.55, 0.06], pelvisRot: [0.6, 0, 0], lowSpineRot: [0.42, 0, 0], upChestRot: [0.32, 0, 0], headRot: [-0.6, 0, 0.1], shL: [-1.1, 0, 0.2], elL: -0.3, shR: [-1.1, 0, -0.2], elR: -0.3 },
  follow: { ...Z_CROUCH },
  end: { ...Z_CROUCH },
});
// --- arms thrown round one who has its back to it
const zGrabBack = z({
  name: "z_grab_back", label: "Zombie ôm chụp từ sau", blow: "grab", level: "high", limb: "handR", both: true, range: 0.5, step: 0.38, dur: 0.8,
  wind: { pelvisPos: [0, 0.84, -0.02], lowSpineRot: [0.0, 0, 0], upChestRot: [-0.06, 0, 0], headRot: [-0.25, 0, 0.1], shL: [-1.4, 0, 1.0], elL: -0.4, shR: [-1.4, 0, -1.0], elR: -0.4 },
  hit: { pelvisPos: [0, 0.8, 0.1], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.5, 0, 0.15], shL: [-1.4, 0, -0.2], elL: -1.2, shR: [-1.4, 0, 0.2], elR: -1.2 },
  follow: { pelvisPos: [0, 0.8, 0.11], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.27, 0, 0], upChestRot: [0.22, 0, 0], headRot: [-0.55, 0.1, 0.2], shL: [-1.35, 0, -0.25], elL: -1.35, shR: [-1.35, 0, 0.25], elR: -1.35 },
  end: { ...STAND, pelvisPos: [0, 0.8, 0.1], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.5, 0, 0.15], shL: [-1.35, 0, -0.25], elL: -1.35, shR: [-1.35, 0, 0.25], elR: -1.35, ...LEG.lunge },
});

// ---------------------------------------------------------------------------
// Falls of one that is killed (a head hit) — one per kind of blow, so no two of them drop the same way.
// ---------------------------------------------------------------------------
const B = ZOMBIE_FALLS.back, C = ZOMBIE_FALLS.crumple;
const PRONE = C.keys[C.keys.length - 1].pose;

// struck from the side: it turns on its feet as it goes over, down on its back
const zDeadSpin = {
  ...B, name: "z_dead_spin", label: "Zombie trúng đầu → xoay người, đổ ngửa", dur: 1.2, fallFor: { side: 1, back: 1 },
  root: [{ u: 0.05, z: 0, yaw: 0 }, { u: 0.3, z: -0.12, yaw: 1.2, ease: "out" }, { u: 0.5, z: -0.36, yaw: 2.2 }, { u: 0.64, z: -0.52, yaw: 2.6 }, { u: 1, z: -0.56, yaw: 2.75, ease: "out" }],
  contacts: { L: [[0, 0.16]], R: [[0, 0.1]] },
  keys: [
    ...B.keys.slice(0, 2),
    { u: 0.2, pose: { upChestRot: [-0.1, 0.5, 0.2], lowSpineRot: [-0.05, 0.3, 0.1], headRot: [-0.3, 0.5, 0.3], shL: [-1.1, 0, 0.8], elL: -0.8, shR: [-0.3, 0.3, -0.55], elR: -1.0 } },
    // (the arms of the plain fall are flung wide — seen from the front as it turns that is a T: one arm up, one across)
    { ...B.keys[2], pose: { ...B.keys[2].pose, shL: [-1.5, 0, 0.45], elL: -0.9, shR: [-0.45, 0.3, -0.6], elR: -1.2 } },
    ...B.keys.slice(3),
  ],
};
// a blow that lifts it: off its feet, a long way back
const zDeadThrown = {
  ...B, name: "z_dead_thrown", label: "Zombie trúng đầu → hất văng ngửa", dur: 1.05, fallFor: { up: 1, push: 2, thrust: 3 },
  root: [{ u: 0.03, z: 0 }, { u: 0.45, z: -1.0, ease: "out" }, { u: 0.62, z: -1.3 }, { u: 1, z: -1.42, ease: "out" }],
  contacts: { L: [[0, 0.07]], R: [[0, 0.07]] },
  keys: [
    B.keys[0], B.keys[1],
    { u: 0.26, pose: {
      pelvisPos: [0, 0.98, 0], pelvisRot: [-0.7, 0, 0.04], lowSpineRot: [0.1, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.3, 0.1, 0.1],
      hipL: [-0.9, 0, 0.1], kneeL: 0.5, ankleL: 0.3, hipR: [-0.6, 0, -0.1], kneeR: 0.9, ankleR: 0.3, shL: [-1.6, 0, 0.9], elL: -0.3, shR: [-1.5, 0, -1.0], elR: -0.3, groundK: 0,
    } },
    { u: 0.45, ease: "in", pose: { pelvisPos: [0, 0.6, 0], pelvisRot: [-1.2, 0, 0.05], hipL: [-0.7, 0, 0.1], kneeL: 0.3, hipR: [-0.5, 0, -0.1], kneeR: 0.5, groundK: 0 } },
    ...B.keys.slice(4),
  ],
};
// it folds at the waist and pitches onto its face
const zDeadFold = {
  ...C, name: "z_dead_fold", label: "Zombie trúng đầu → gập người, đổ sấp", dur: 1.25, fallFor: { thrust: 2, down: 3 },
  root: [{ u: 0.2, z: 0 }, { u: 0.5, z: 0.14, ease: "in" }, { u: 0.7, z: 0.5 }, { u: 1, z: 0.54, ease: "out" }],
  contacts: { L: [[0, 0.4]], R: [[0, 0.4]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.7, name: "hit_ground" }],
  keys: [
    C.keys[0], C.keys[1],
    { u: 0.3, pose: {
      pelvisPos: [0, 0.78, -0.08], pelvisRot: [0.35, 0, 0.04], lowSpineRot: [0.65, 0, 0], upChestRot: [0.55, 0, 0], headRot: [0.5, 0, 0.15],
      hipL: [-0.45, 0, 0.1], kneeL: 0.3, ankleL: -0.1, hipR: [-0.35, 0, -0.1], kneeR: 0.26, ankleR: -0.2, shL: [-0.5, 0, 0.15], elL: -0.15, shR: [-0.5, 0, -0.15], elR: -0.15, groundK: 0,
    } },
    { u: 0.52, ease: "in", pose: {
      pelvisPos: [0, 0.55, 0], pelvisRot: [0.9, 0, 0.06], lowSpineRot: [0.4, 0, 0], upChestRot: [0.3, 0, 0], headRot: [0.3, 0.2, 0.1],
      hipL: [-0.5, 0, 0.12], kneeL: 0.9, hipR: [-0.4, 0, -0.14], kneeR: 0.8, shL: [-0.7, 0, 0.4], elL: -0.3, shR: [-0.7, 0, -0.4], elR: -0.3, groundK: 0.3,
    } },
    { u: 0.7, ease: "in", pose: { ...C.keys[6].pose } },
    { u: 0.84, pose: { kneeL: 0.45, kneeR: 0.62 } },
    { u: 1, pose: { ...PRONE } },
  ],
};
// stiff as a board, straight forward onto its face
const zDeadFwd = {
  ...C, name: "z_dead_fwd", label: "Zombie trúng đầu → đổ thẳng về trước", dur: 1.05, fallFor: { down: 4, back: 3 },
  root: [{ u: 0.1, z: 0 }, { u: 0.5, z: 0.3, ease: "in" }, { u: 0.66, z: 0.62 }, { u: 1, z: 0.68, ease: "out" }],
  contacts: { L: [[0, 0.5]], R: [[0, 0.5]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.66, name: "hit_ground" }],
  keys: [
    C.keys[0], C.keys[1],
    { u: 0.4, ease: "in", pose: {
      pelvisPos: [0, 0.76, 0], pelvisRot: [0.55, 0, 0.04], lowSpineRot: [0.02, 0, 0], upChestRot: [0.0, 0, 0], headRot: [0.2, 0, 0.1],
      hipL: [0.05, 0, 0.08], kneeL: 0.1, ankleL: 0.5, hipR: [0.08, 0, -0.1], kneeR: 0.08, ankleR: 0.5, shL: [0.1, 0, 0.2], elL: -0.15, shR: [0.1, 0, -0.2], elR: -0.15, groundK: 0,
    } },
    { u: 0.66, ease: "in", pose: { ...C.keys[6].pose, kneeL: 0.2, kneeR: 0.25 } },
    { u: 0.78, pose: { pelvisPos: [0, 0.15, 0], kneeL: 0.4, kneeR: 0.3, groundK: 0.7 } },
    { u: 1, pose: { ...PRONE } },
  ],
};
// down onto its knees, a beat, then over onto its side
const zDeadKnees = {
  ...C, name: "z_dead_knees", label: "Zombie trúng đầu → quỵ gối, đổ nghiêng", dur: 1.45, fallFor: { down: 2, side: 3 },
  root: [{ u: 0.2, z: 0 }, { u: 0.4, z: 0.05, ease: "inOut" }, { u: 0.78, z: 0.08, x: -0.3, ease: "in" }, { u: 1, z: 0.08, x: -0.34, ease: "out" }],
  contacts: { L: [[0, 0.14]], R: [[0, 0.14]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.3, name: "knees_ground" }, { u: 0.78, name: "hit_ground" }],
  keys: [
    C.keys[0], C.keys[1],
    { u: 0.29, ease: "in", pose: { ...C.keys[2].pose } },
    { u: 0.36, pose: { pelvisPos: [0, 0.5, 0] } },
    // sitting back on its heels, the head lolls
    { u: 0.52, pose: { pelvisPos: [0, 0.4, -0.06], pelvisRot: [-0.05, 0, 0.1], lowSpineRot: [0.25, 0, 0.1], upChestRot: [0.3, 0, 0.12], headRot: [0.5, 0, 0.3], hipL: [-0.55, 0, 0.14], kneeL: 2.2, hipR: [-0.5, 0, -0.16], kneeR: 2.2, shL: [0.1, 0, 0.15], shR: [0.1, 0, -0.15] } },
    { u: 0.78, ease: "in", pose: {
      pelvisPos: [0, 0.16, 0], pelvisRot: [0.1, 0, 1.45], lowSpineRot: [0.2, 0, 0.05], upChestRot: [0.2, 0, 0.05], headRot: [0.2, 0, 0.2],
      hipL: [-0.9, 0, 0.1], kneeL: 1.4, ankleL: 0.5, hipR: [-0.6, 0, -0.05], kneeR: 1.1, ankleR: 0.5, shL: [-0.6, 0, 0.2], elL: -0.6, shR: [-0.4, 0, -0.3], elR: -0.5, groundK: 1,
    } },
    { u: 1, pose: {
      pelvisPos: [0, 0.14, 0], pelvisRot: [0.1, 0, 1.5], lowSpineRot: [0.15, 0, 0.02], upChestRot: [0.15, 0, 0.02], headRot: [0.15, 0, 0.15],
      hipL: [-0.75, 0, 0.1], kneeL: 1.2, ankleL: 0.6, hipR: [-0.45, 0, -0.05], kneeR: 0.9, ankleR: 0.6, shL: [-0.7, 0, 0.2], elL: -0.7, shR: [-0.3, 0, -0.3], elR: -0.4, groundK: 1,
    } },
  ],
};

// a body blow that does not put it down: thrown back half a step, it catches itself (and comes on again)
const zStagger = {
  name: "z_stagger_back", label: "Zombie trúng thân → loạng choạng lùi nửa bước", kind: "oneshot", dur: 0.42, base: STAND,
  root: [{ u: 0, z: 0 }, { u: 0.4, z: -0.2, ease: "out" }, { u: 1, z: -0.24, ease: "out" }],
  contacts: { L: [[0, 0.12], [0.5, 1]], R: [[0, 0.34], [0.75, 1]] },
  events: [{ u: 0.02, name: "hit" }], expr: [[0, "bite_open"], [0.6, "dead_snarl"]], hands: "claw",
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.2, ease: "out", pose: {
      pelvisPos: [0, 0.83, -0.03], pelvisRot: [-0.08, 0, 0.03], lowSpineRot: [-0.22, 0.1, 0], upChestRot: [-0.32, 0.15, 0], headRot: [0.3, 0, 0.1],
      shL: [-1.2, 0, 0.5], elL: -0.4, shR: [-1.3, 0, -0.5], elR: -0.4, hipL: [0.2, 0, 0.08], kneeL: 0.5, ankleL: 0.1, hipR: [-0.2, 0.1, -0.1], kneeR: 0.36, ankleR: -0.2,
    } },
    { u: 0.6, pose: {
      pelvisPos: [0, 0.81, 0], pelvisRot: [0.06, 0, 0.03], lowSpineRot: [0.06, 0, -0.03], upChestRot: [0.04, 0, 0], headRot: [-0.05, 0.05, 0.12],
      shL: [-0.8, 0, 0.3], elL: -0.6, shR: [-0.9, 0, -0.3], elR: -0.5, hipL: [0.24, 0, 0.08], kneeL: 0.38, ankleL: -0.3, hipR: [-0.24, 0.1, -0.1], kneeR: 0.5, ankleR: -0.2,
    } },
    { u: 1, pose: { ...STAND } },
  ],
};

// killed where it lies (on its back, after a knockdown): no fall — it goes still
const zDeadStill = {
  name: "z_dead_still", label: "Zombie đang nằm ngửa → bất động", kind: "pose", dur: 4, base: { ...B.keys[B.keys.length - 1].pose },
  expr: "dead_closed", hands: "limp", contacts: { L: [], R: [] }, keys: [{ u: 0, pose: { groundK: 1 } }],
};

// (each fall says with `fallFor` which kinds of blow it suits, 1 = first choice: the combat system takes the best
// one that is not the fall before it)
export const ZOMBIE_COMBAT_CLIPS = [zClawHigh, zClawSwipe, zLungeLow, zPounceFloor, zGrabBack, zDeadSpin, zDeadThrown, zDeadFold, zDeadFwd, zDeadKnees, zDeadStill, zStagger];
