// Combat clips of the H3 motion core — written by hand FOR THIS RIG (a head 45 cm across on a short body: a swing
// that is right on a human skeleton drags the hands through the head here, so motion capture is not used for blows
// with a weapon). Same conventions as human.js. A weapon lies in the right hand along the hand's +z: with the wrist
// at 0 it stands at a right angle to the forearm (a hammer grip); wrist x > 0 lays it forward, in line with the arm.
//
// Every attack clip carries what the combat system (motion-track.js, contact kind "attack") needs:
//   strike { u, limb, tip }   the moment of the blow, the limb that lands, how far along the weapon it lands
//   range                     root-to-target distance (figure metres, target centre) at which the blow lands — the
//                             attacker's step-in is scaled so that it ends there
//   level                     "high" (a head on its feet) | "mid" (a chest) | "low" (something on the ground)
//   root + contacts           a step in with the left foot during the wind-up, the right foot follows after the blow
import { HUMAN_STAND as STAND } from "./human.js";

const READY_ARMS = { shR: [-0.5, 0.55, -0.05], elR: -1.5, shL: [-0.7, -0.6, 0.05], elL: -1.35, wristR: [0, 0, 0] };
const READY = { ...STAND, lowSpineRot: [0.05, -0.08, 0], upChestRot: [0.06, -0.12, 0], headRot: [-0.04, 0.18, 0], ...READY_ARMS };
// legs of a step in (root space): left foot swings forward, lands, carries the weight; the right foot stays behind
export const LEG = {
  swing: { hipL: [-0.74, 0, 0.07], kneeL: 1.12, ankleL: -0.1, hipR: [0.2, 0, -0.07], kneeR: 0.22, ankleR: -0.3 },
  lunge: { hipL: [-0.5, 0, 0.08], kneeL: 0.56, ankleL: -0.06, hipR: [0.32, 0, -0.08], kneeR: 0.28, ankleR: -0.45 },
  deep: { hipL: [-0.58, 0, 0.08], kneeL: 0.7, ankleL: -0.08, hipR: [0.36, 0, -0.08], kneeR: 0.36, ankleR: -0.5 },
  stand: { hipL: STAND.hipL, kneeL: STAND.kneeL, ankleL: STAND.ankleL, hipR: STAND.hipR, kneeR: STAND.kneeR, ankleR: STAND.ankleR },
};
const STEP_ROOT = (len) => [{ u: 0.08, z: 0 }, { u: 0.42, z: len, ease: "inOut" }, { u: 1, z: len }];
const STEP_CONTACTS = { L: [[0, 0.1], [0.4, 1]], R: [[0, 0.62], [0.86, 1]] };

// --- overhead blow, both hands: up over the head (the hands stay IN FRONT of it), down onto the target
const batOverhead = {
  name: "bat_overhead", label: "Gậy: bổ từ trên xuống (hai tay)", kind: "oneshot", dur: 1.0, base: READY, previewFrom: "idle_alert",
  root: STEP_ROOT(0.24), contacts: STEP_CONTACTS,
  strike: { u: 0.5, limb: "handR", tip: [0, 0, 0.55] }, range: 1.3, level: "high", weapon: true, twoHanded: true, family: "bat", blow: "down",
  events: [{ u: 0.12, name: "windup" }, { u: 0.5, name: "strike" }, { u: 0.72, name: "recover" }],
  expr: [[0, "grim"], [0.26, "shout"], [0.72, "grim"]], hands: "grip",
  keys: [
    { u: 0, pose: { ...READY } },
    { u: 0.3, ease: "out", pose: {
      pelvisPos: [0, 0.87, -0.03], pelvisRot: [-0.03, 0, 0], lowSpineRot: [-0.12, 0, 0], upChestRot: [-0.16, 0, 0], headRot: [0.2, 0, 0],
      shR: [-2.3, 0, -0.12], elR: -0.9, wristR: [0.84, 0, 0], shL: [-2.3, 0, 0.12], elL: -0.9, ...LEG.swing,
    } },
    { u: 0.5, ease: "in", pose: {
      pelvisPos: [0, 0.8, 0.05], pelvisRot: [0.08, 0, 0], lowSpineRot: [0.24, 0, 0], upChestRot: [0.3, 0, 0], headRot: [-0.36, 0, 0],
      shR: [-1.2, 0, -0.05], elR: -0.25, wristR: [1.0, 0, 0], shL: [-1.2, 0, 0.05], elL: -0.3, ...LEG.lunge,
    } },
    { u: 0.64, pose: {
      pelvisPos: [0, 0.78, 0.06], lowSpineRot: [0.27, 0, 0], upChestRot: [0.31, 0, 0], headRot: [-0.42, 0, 0],
      shR: [-0.75, 0, -0.05], elR: -0.2, wristR: [1.25, 0, 0], shL: [-0.75, 0, 0.05], elL: -0.25, ...LEG.deep,
    } },
    { u: 0.86, pose: { pelvisPos: [0, 0.85, 0.02], lowSpineRot: [0.1, -0.05, 0], upChestRot: [0.1, -0.08, 0], headRot: [-0.1, 0.1, 0], ...LEG.stand } },
    { u: 1, pose: { ...READY } },
  ],
};

// --- side swing: wound up beside the right shoulder, swept flat across at head height (the torso does the work)
const batSide = {
  name: "bat_side", label: "Gậy: vung ngang (phải sang trái)", kind: "oneshot", dur: 0.9, base: READY, previewFrom: "idle_alert",
  root: STEP_ROOT(0.22), contacts: STEP_CONTACTS,
  strike: { u: 0.48, limb: "handR", tip: [0, 0, 0.55] }, range: 1.3, level: "high", weapon: true, family: "bat", blow: "side",
  events: [{ u: 0.1, name: "windup" }, { u: 0.48, name: "strike" }, { u: 0.7, name: "recover" }],
  expr: [[0, "grim"], [0.24, "shout"], [0.7, "grim"]], hands: "grip",
  keys: [
    { u: 0, pose: { ...READY } },
    { u: 0.28, ease: "out", pose: {
      pelvisPos: [0, 0.85, -0.02], pelvisRot: [0, -0.25, 0], lowSpineRot: [0, -0.35, 0], upChestRot: [0.02, -0.45, 0], headRot: [0, 0.8, 0],
      shR: [-0.8, 0, -0.6], elR: -2.1, wristR: [1.6, -0.6, 0], shL: [-1.3, -0.5, -0.3], elL: -1.3, ...LEG.swing,
    } },
    { u: 0.48, ease: "in", pose: {
      pelvisPos: [0, 0.81, 0.04], pelvisRot: [0.04, 0.2, 0], lowSpineRot: [0.1, 0.3, 0], upChestRot: [0.12, 0.4, 0], headRot: [-0.12, -0.7, 0],
      shR: [-1.5, 0, 0.15], elR: -0.3, wristR: [1.35, 0, 0], shL: [-1.3, 0, 0.3], elL: -0.9, ...LEG.lunge,
    } },
    { u: 0.64, pose: {
      pelvisPos: [0, 0.8, 0.05], pelvisRot: [0.04, 0.3, 0], lowSpineRot: [0.12, 0.45, 0], upChestRot: [0.15, 0.6, 0], headRot: [-0.1, -0.9, 0],
      shR: [-1.3, 0, 0.75], elR: -0.95, wristR: [1.3, 0, 0], shL: [-0.9, 0, 0.5], elL: -1.2, ...LEG.lunge,
    } },
    { u: 0.86, pose: { pelvisPos: [0, 0.85, 0.02], pelvisRot: [0.03, 0.05, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, -0.05, 0], headRot: [-0.05, 0.1, 0], ...LEG.stand } },
    { u: 1, pose: { ...READY } },
  ],
};

// --- a blow down onto something on the ground (the head of one that crawls, of one that is getting up)
const batDown = {
  name: "bat_down", label: "Gậy: bổ xuống đất (mục tiêu thấp)", kind: "oneshot", dur: 1.05, base: READY, previewFrom: "idle_alert",
  root: STEP_ROOT(0.24), contacts: STEP_CONTACTS,
  strike: { u: 0.52, limb: "handR", tip: [0, 0, 0.55] }, range: 0.95, level: "floor", weapon: true, twoHanded: true, family: "bat", blow: "down",
  events: [{ u: 0.12, name: "windup" }, { u: 0.52, name: "strike" }, { u: 0.74, name: "recover" }],
  expr: [[0, "grim"], [0.26, "shout"], [0.74, "grim"]], hands: "grip",
  keys: [
    { u: 0, pose: { ...READY } },
    { u: 0.3, ease: "out", pose: {
      pelvisPos: [0, 0.87, -0.03], pelvisRot: [-0.03, 0, 0], lowSpineRot: [-0.12, 0, 0], upChestRot: [-0.16, 0, 0], headRot: [0.45, 0, 0],
      shR: [-2.3, 0, -0.12], elR: -0.9, wristR: [0.84, 0, 0], shL: [-2.3, 0, 0.12], elL: -0.9, ...LEG.swing,
    } },
    { u: 0.52, ease: "in", pose: {
      pelvisPos: [0, 0.62, 0.04], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.42, 0, 0], upChestRot: [0.42, 0, 0], headRot: [-0.5, 0, 0],
      shR: [-0.5, 0, -0.05], elR: -0.25, wristR: [0.75, 0, 0], shL: [-0.5, 0, 0.05], elL: -0.3,
      hipL: [-1.15, 0, 0.1], kneeL: 1.15, ankleL: -0.12, hipR: [0.05, 0, -0.1], kneeR: 0.95, ankleR: -0.75,
    } },
    { u: 0.66, pose: { pelvisPos: [0, 0.61, 0.045], lowSpineRot: [0.44, 0, 0], upChestRot: [0.44, 0, 0], shR: [-0.52, 0, -0.05], wristR: [0.7, 0, 0] } },
    { u: 0.88, pose: { pelvisPos: [0, 0.84, 0.02], pelvisRot: [0.04, 0, 0], lowSpineRot: [0.1, -0.05, 0], upChestRot: [0.1, -0.08, 0], headRot: [-0.2, 0.1, 0], ...LEG.stand } },
    { u: 1, pose: { ...READY } },
  ],
};

// --- a shove with both palms: drawn to the chest, driven out with a step
const shove = {
  name: "shove", label: "Xô bằng hai tay", kind: "oneshot", dur: 0.75, base: STAND, previewFrom: "idle_alert",
  root: STEP_ROOT(0.22), contacts: STEP_CONTACTS,
  strike: { u: 0.44, limb: "handR", both: true }, range: 0.78, level: "mid", family: "unarmed", blow: "push", push: true,
  events: [{ u: 0.44, name: "strike" }, { u: 0.7, name: "recover" }],
  expr: [[0, "grim"], [0.2, "shout"], [0.72, "grim"]], hands: "flat",
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.24, ease: "out", pose: {
      pelvisPos: [0, 0.83, -0.04], lowSpineRot: [-0.06, 0, 0], upChestRot: [-0.08, 0, 0], headRot: [0.05, 0, 0],
      shL: [-0.85, 0, 0.3], elL: -1.95, shR: [-0.85, 0, -0.3], elR: -1.95, ...LEG.swing,
    } },
    { u: 0.44, ease: "in", pose: {
      pelvisPos: [0, 0.8, 0.06], pelvisRot: [0.08, 0, 0], lowSpineRot: [0.16, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.25, 0, 0],
      shL: [-1.45, 0, 0.08], elL: -0.12, shR: [-1.45, 0, -0.08], elR: -0.12, ...LEG.lunge,
    } },
    { u: 0.62, pose: { pelvisPos: [0, 0.8, 0.07], lowSpineRot: [0.2, 0, 0], upChestRot: [0.22, 0, 0], shL: [-1.4, 0, 0.1], elL: -0.2, shR: [-1.4, 0, -0.1], elR: -0.2, ...LEG.lunge } },
    { u: 0.88, pose: { pelvisPos: [0, 0.855, 0.02], lowSpineRot: [0.06, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.06, 0, 0], shL: [-0.5, 0, 0.14], elL: -0.9, shR: [-0.5, 0, -0.14], elR: -0.9, ...LEG.stand } },
    { u: 1, pose: { ...STAND } },
  ],
};

// --- an overhand lob (a grenade, a bottle with a burning rag): the arm goes up and back, the left hand points at the
// target, a step in with the left foot, the hand lets go at u = 0.52 over the shoulder (fx-expand.js THROW_CLIP)
const throwLob = {
  name: "throw_lob", label: "Ném vồng tay trên (lựu đạn, chai xăng)", kind: "oneshot", dur: 1.0, base: STAND, previewFrom: "idle_alert",
  root: STEP_ROOT(0.16), contacts: STEP_CONTACTS,
  events: [{ u: 0.52, name: "release" }], expr: [[0, "focused"], [0.3, "shout"], [0.75, "focused"]], hands: "fist",
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.3, ease: "out", pose: {
      pelvisPos: [0, 0.84, -0.05], lowSpineRot: [-0.1, -0.3, 0], upChestRot: [-0.2, -0.45, 0], headRot: [0.04, 0.55, 0],
      shR: [-3.05, 0, -0.3], elR: -2.05, wristR: [0.5, 0, 0], shL: [-1.35, 0, 0.25], elL: -0.3, ...LEG.swing,
    } },
    { u: 0.52, ease: "in", pose: {
      pelvisPos: [0, 0.82, 0.05], lowSpineRot: [0.16, 0.18, 0], upChestRot: [0.2, 0.3, 0], headRot: [-0.12, -0.3, 0],
      shR: [-2.1, 0, -0.18], elR: -0.3, shL: [-0.55, 0, 0.35], elL: -1.25, ...LEG.lunge,
    } },
    { u: 0.72, pose: {
      pelvisPos: [0, 0.81, 0.07], lowSpineRot: [0.24, 0.26, 0], upChestRot: [0.28, 0.36, 0], headRot: [-0.18, -0.34, 0],
      shR: [-0.95, 0, 0.35], elR: -0.45, shL: [-0.35, 0, 0.3], elL: -1.1, ...LEG.lunge,
    } },
    { u: 1, pose: { ...STAND } },
  ],
};

// --- the dead in a clinch: it does not stand still against the arms that hold it — it surges in, is forced back,
// surges again, the legs driving (the `bite` layer lays the torso and the face onto the prey on top of this)
const Z_STAND = {
  pelvisPos: [0, 0.8, 0], pelvisRot: [0.14, 0, 0.03], lowSpineRot: [0.2, 0, -0.03], upChestRot: [0.16, 0, 0], headRot: [-0.3, 0, 0.1],
  hipL: [-0.5, 0, 0.1], kneeL: 0.62, ankleL: -0.16, hipR: [0.22, 0.1, -0.1], kneeR: 0.4, ankleR: -0.5,
  shL: [-1.4, -0.4, 0.14], elL: -0.8, shR: [-1.4, 0.4, -0.14], elR: -0.8,
};
const zGrapple = {
  name: "z_grapple", label: "Zombie giằng co, chồm tới liên tục", kind: "pose", dur: 0.86, base: Z_STAND, contacts: { L: [[0, 1]], R: [[0, 1]] },
  expr: "bite_open", hands: "claw",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.8, 0], pelvisRot: [0.14, 0, 0.03], lowSpineRot: [0.2, 0, -0.03], kneeL: 0.62, kneeR: 0.4, headRot: [-0.3, 0, 0.1] } },
    { u: 0.22, ease: "in", pose: { pelvisPos: [0.02, 0.77, 0.09], pelvisRot: [0.22, 0.06, 0], lowSpineRot: [0.3, 0.06, 0], kneeL: 0.8, kneeR: 0.3, headRot: [-0.45, 0.12, 0.2] } },
    { u: 0.4, pose: { pelvisPos: [0.01, 0.79, 0.04], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.22, 0, 0], kneeL: 0.68, kneeR: 0.38, headRot: [-0.25, -0.1, 0] } },
    { u: 0.62, ease: "in", pose: { pelvisPos: [-0.02, 0.76, 0.1], pelvisRot: [0.24, -0.06, 0], lowSpineRot: [0.32, -0.07, 0], kneeL: 0.84, kneeR: 0.28, headRot: [-0.48, -0.14, -0.12] } },
    { u: 0.8, pose: { pelvisPos: [0, 0.81, -0.02], pelvisRot: [0.1, 0, 0.03], lowSpineRot: [0.16, 0, -0.03], kneeL: 0.56, kneeR: 0.44, headRot: [-0.22, 0.06, 0.12] } },
  ],
};

// --- thrown off while it crouches over its prey (a kick in the chest, a shove): from the crouch straight onto its
// back — it does not stand up first. A body hit: it is not dead, a get-up follows.
export const Z_CROUCH = {
  pelvisPos: [0, 0.5, 0], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.4, 0, 0], upChestRot: [0.3, 0, 0], headRot: [-0.5, 0, 0.1],
  hipL: [-1.5, 0, 0.14], kneeL: 1.75, ankleL: -0.3, hipR: [-1.2, 0, -0.14], kneeR: 1.7, ankleR: -0.45,
  shL: [-1.2, 0, 0.2], elL: -0.5, shR: [-1.2, 0, -0.2], elR: -0.5,
};
const zKnockoff = {
  name: "z_knockoff_crouch", label: "Zombie đang khom bị hất văng ngửa", kind: "oneshot", dur: 1.2, base: Z_CROUCH, previewThen: "z_getup_back",
  root: [{ u: 0, z: 0 }, { u: 0.12, z: -0.12, ease: "out" }, { u: 0.5, z: -0.72 }, { u: 0.7, z: -0.88, ease: "out" }, { u: 1, z: -0.92, ease: "out" }],
  contacts: { L: [[0, 0.1]], R: [[0, 0.14]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.52, name: "hit_ground" }],
  expr: [[0, "bite_open"], [0.5, "dead_snarl"]], hands: [[0, "claw"], [0.2, "spread"], [0.6, "limp"]],
  keys: [
    { u: 0, pose: { ...Z_CROUCH, groundK: 0 } },
    { u: 0.1, ease: "out", pose: {
      pelvisPos: [0, 0.56, 0], pelvisRot: [0.1, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.3, 0, 0], headRot: [0.35, 0, 0],
      shL: [-1.7, 0, 0.5], elL: -0.35, shR: [-1.8, 0, -0.55], elR: -0.35,
    } },
    { u: 0.3, pose: {
      pelvisPos: [0, 0.5, 0], pelvisRot: [-0.55, 0, 0.05], lowSpineRot: [0.05, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [0.4, 0, 0],
      hipL: [-1.3, 0, 0.14], kneeL: 0.9, ankleL: 0.2, hipR: [-1.0, 0, -0.14], kneeR: 1.1, ankleR: 0.2,
      shL: [-2.0, 0, 0.5], shR: [-1.9, 0, -0.6], groundK: 0,
    } },
    { u: 0.52, ease: "in", pose: {
      pelvisPos: [0, 0.16, 0], pelvisRot: [-1.2, 0, 0.05], lowSpineRot: [0.22, 0, 0], upChestRot: [0.2, 0, 0], headRot: [0.4, 0, 0],
      hipL: [-1.0, 0, 0.14], kneeL: 0.7, hipR: [-0.8, 0, -0.16], kneeR: 0.9,
      shL: [-1.2, 0, 0.9], elL: -0.3, shR: [-1.1, 0, -1.0], elR: -0.3, groundK: 1,
    } },
    { u: 0.68, pose: { pelvisPos: [0, 0.13, 0], pelvisRot: [-1.5, 0, 0.04], lowSpineRot: [0.08, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.15, -0.2, 0], hipL: [-0.45, 0, 0.14], kneeL: 0.3, hipR: [-0.3, 0, -0.18], kneeR: 0.45 } },
    { u: 1, pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [-1.571, 0, 0.04], lowSpineRot: [0.05, 0, 0], upChestRot: [0.07, 0, 0], headRot: [0.06, -0.4, 0],
      hipL: [0.0, 0, 0.14], kneeL: 0.08, ankleL: 0.6, hipR: [-0.06, 0.1, -0.2], kneeR: 0.24, ankleR: 0.5,
      shL: [0.04, 0, 1.15], elL: -0.15, shR: [0.05, 0, -0.7], elR: -0.25, groundK: 1,
    } },
  ],
};

// ---------------------------------------------------------------------------
// A blow from its key poses: ready -> wind-up -> strike -> follow-through -> ready, with a step in.
//   family   whose blow it is: "bat" (bat, pipe: a long blunt thing, both hands) | "blade" (machete, one hand) |
//            "knife" | "unarmed" | "zombie" — the combat system picks among the blows of the attacker's family
//   blow     the kind of blow: "down" | "side" | "back" (backhand) | "thrust" | "up" | "push" — never the same kind
//            twice in a row, and the fall of the one who is killed follows it
//   level    the height it lands at: "high" (a head on its feet) | "mid" (a chest) | "low" (knees, a crouching one)
//            | "floor" (something that lies)
// ---------------------------------------------------------------------------
export function attack(o) {
  const ready = o.ready || READY;
  const wU = o.windU ?? 0.3, sU = o.strikeU ?? 0.5, fU = o.followU ?? sU + 0.14;
  const legs = o.legs || {};
  return {
    name: o.name, label: o.label, kind: "oneshot", dur: o.dur ?? 0.9, base: ready, previewFrom: o.previewFrom || "idle_alert",
    root: o.root || STEP_ROOT(o.step ?? 0.22), contacts: o.contacts || STEP_CONTACTS,
    strike: { u: sU, limb: o.limb || "handR", ...(o.tip ? { tip: o.tip } : {}), ...(o.both ? { both: true } : {}) },
    range: o.range, level: o.level, family: o.family, blow: o.blow, weapon: !!o.tip, twoHanded: !!o.twoHanded, push: !!o.push, reverseGrip: !!o.reverseGrip,
    events: [{ u: 0.12, name: "windup" }, { u: sU, name: "strike" }, { u: Math.min(0.9, fU + 0.08), name: "recover" }],
    expr: o.expr || [[0, "grim"], [wU - 0.04, "shout"], [fU + 0.08, "grim"]], hands: o.hands || "grip",
    keys: [
      { u: 0, pose: { ...ready } },
      { u: wU, ease: "out", pose: { ...(legs.wind || LEG.swing), ...o.wind } },
      { u: sU, ease: "in", pose: { ...(legs.hit || LEG.lunge), ...o.hit } },
      { u: fU, pose: { ...(legs.follow || legs.hit || LEG.lunge), ...o.follow } },
      ...(o.end
        ? [{ u: 1, pose: { ...o.end } }]
        : [{ u: 0.87, pose: { pelvisPos: [0, 0.85, 0.02], pelvisRot: [0.03, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, -0.05, 0], headRot: [-0.05, 0.1, 0], ...LEG.stand } }, { u: 1, pose: { ...ready } }]),
    ],
  };
}
export const CROUCH_LEGS = { hipL: [-1.15, 0, 0.1], kneeL: 1.15, ankleL: -0.12, hipR: [0.05, 0, -0.1], kneeR: 0.95, ankleR: -0.75 };

// --- the rest of the bat family
const batBackhand = attack({
  name: "bat_backhand", label: "Gậy: vung ngược (trái sang phải)", family: "bat", blow: "back", level: "high", range: 1.3, tip: [0, 0, 0.55], dur: 0.9, strikeU: 0.48,
  wind: { pelvisPos: [0, 0.85, -0.02], pelvisRot: [0, 0.22, 0], lowSpineRot: [0, 0.32, 0], upChestRot: [0.02, 0.42, 0], headRot: [0, -0.75, 0], shR: [-1.25, 0, 0.75], elR: -2.0, wristR: [1.4, 0.7, 0], shL: [-1.2, 0, 0.5], elL: -1.6 },
  hit: { pelvisPos: [0, 0.81, 0.04], pelvisRot: [0.04, -0.18, 0], lowSpineRot: [0.1, -0.28, 0], upChestRot: [0.12, -0.36, 0], headRot: [-0.12, 0.62, 0], shR: [-1.5, 0, -0.25], elR: -0.3, wristR: [1.35, 0, 0], shL: [-1.3, 0, 0.1], elL: -0.9 },
  follow: { pelvisPos: [0, 0.8, 0.05], pelvisRot: [0.04, -0.28, 0], lowSpineRot: [0.12, -0.42, 0], upChestRot: [0.15, -0.55, 0], headRot: [-0.1, 0.85, 0], shR: [-1.35, 0, -0.85], elR: -0.9, wristR: [1.3, 0, 0], shL: [-1.0, 0, -0.1], elL: -1.2 },
});
const batThrust = attack({
  name: "bat_thrust", label: "Gậy: thọc thẳng", family: "bat", blow: "thrust", level: "high", range: 1.38, tip: [0, 0, 0.74], dur: 0.8, windU: 0.3, strikeU: 0.5, step: 0.28,
  wind: { pelvisPos: [0, 0.84, -0.04], pelvisRot: [0, -0.15, 0], lowSpineRot: [0, -0.2, 0], upChestRot: [0, -0.25, 0], headRot: [0, 0.45, 0], shR: [0.25, 0, -0.2], elR: -1.75, wristR: [1.55, 0, 0], shL: [-0.9, 0, 0.1], elL: -1.2 },
  hit: { pelvisPos: [0, 0.8, 0.07], pelvisRot: [0.06, 0.12, 0], lowSpineRot: [0.16, 0.15, 0], upChestRot: [0.18, 0.2, 0], headRot: [-0.28, -0.3, 0], shR: [-1.5, 0, 0.08], elR: -0.12, wristR: [1.5, 0, 0], shL: [-1.4, 0, 0.1], elL: -0.5 },
  follow: { pelvisPos: [0, 0.8, 0.07], lowSpineRot: [0.16, 0.12, 0], upChestRot: [0.18, 0.16, 0], shR: [-1.45, 0, 0.08], elR: -0.3, wristR: [1.5, 0, 0] },
});
const batLow = attack({
  name: "bat_low", label: "Gậy: quét thấp (ngang gối)", family: "bat", blow: "side", level: "low", range: 1.25, tip: [0, 0, 0.55], dur: 0.95, strikeU: 0.5,
  legs: { hit: LEG.deep, follow: LEG.deep },
  wind: { pelvisPos: [0, 0.83, -0.02], pelvisRot: [0, -0.25, 0], lowSpineRot: [0, -0.35, 0], upChestRot: [0.02, -0.45, 0], headRot: [0.1, 0.8, 0], shR: [-0.8, 0, -0.6], elR: -2.1, wristR: [1.6, -0.6, 0], shL: [-1.3, -0.5, -0.3], elL: -1.3 },
  hit: { pelvisPos: [0, 0.7, 0.04], pelvisRot: [0.16, 0.2, 0], lowSpineRot: [0.3, 0.3, 0], upChestRot: [0.3, 0.38, 0], headRot: [-0.2, -0.6, 0], shR: [-0.85, 0, 0.15], elR: -0.25, wristR: [1.3, 0, 0], shL: [-0.9, 0, 0.3], elL: -0.8 },
  follow: { pelvisPos: [0, 0.69, 0.05], pelvisRot: [0.16, 0.3, 0], lowSpineRot: [0.3, 0.42, 0], upChestRot: [0.3, 0.55, 0], headRot: [-0.2, -0.85, 0], shR: [-0.8, 0, 0.7], elR: -0.8, wristR: [1.3, 0, 0], shL: [-0.7, 0, 0.5], elL: -1.1 },
});

// --- the blade family (a machete): one hand, the left arm keeps its guard
const GUARD_L = { shL: [-0.95, -0.35, 0.22], elL: -1.6 };
const READY_BLADE = { ...READY, shR: [-0.6, 0.3, -0.25], elR: -1.7, wristR: [0.6, 0, 0], ...GUARD_L };
const bladeCutSide = attack({
  name: "blade_cut_side", label: "Dao rựa: chém ngang", family: "blade", blow: "side", level: "high", range: 1.15, tip: [0, 0, 0.45], dur: 0.78, strikeU: 0.47, ready: READY_BLADE,
  wind: { pelvisPos: [0, 0.85, -0.02], pelvisRot: [0, -0.25, 0], lowSpineRot: [0, -0.35, 0], upChestRot: [0.02, -0.45, 0], headRot: [0, 0.8, 0], shR: [-0.8, 0, -0.6], elR: -2.1, wristR: [1.6, -0.6, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.81, 0.04], pelvisRot: [0.04, 0.2, 0], lowSpineRot: [0.1, 0.3, 0], upChestRot: [0.12, 0.4, 0], headRot: [-0.12, -0.7, 0], shR: [-1.5, 0, 0.15], elR: -0.3, wristR: [1.35, 0, 0], shL: [-0.5, 0, 0.5], elL: -1.2 },
  follow: { pelvisPos: [0, 0.8, 0.05], pelvisRot: [0.04, 0.3, 0], lowSpineRot: [0.12, 0.45, 0], upChestRot: [0.15, 0.6, 0], headRot: [-0.1, -0.9, 0], shR: [-1.3, 0, 0.75], elR: -0.95, wristR: [1.3, 0, 0], shL: [-0.3, 0, 0.6], elL: -1.0 },
});
const bladeCutDown = attack({
  name: "blade_cut_down", label: "Dao rựa: bổ chéo xuống", family: "blade", blow: "down", level: "high", range: 1.12, tip: [0, 0, 0.45], dur: 0.8, strikeU: 0.5, ready: READY_BLADE,
  wind: { pelvisPos: [0, 0.87, -0.03], pelvisRot: [-0.02, -0.15, 0], lowSpineRot: [-0.1, -0.2, 0], upChestRot: [-0.12, -0.28, 0], headRot: [0.2, 0.45, 0], shR: [-2.25, 0, -0.35], elR: -1.15, wristR: [0.9, 0, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.8, 0.05], pelvisRot: [0.08, 0.15, 0], lowSpineRot: [0.22, 0.18, 0], upChestRot: [0.26, 0.25, 0], headRot: [-0.34, -0.4, 0], shR: [-1.25, 0, 0.1], elR: -0.28, wristR: [1.1, 0, 0], shL: [-0.4, 0, 0.45], elL: -1.3 },
  follow: { pelvisPos: [0, 0.78, 0.06], lowSpineRot: [0.26, 0.25, 0], upChestRot: [0.3, 0.35, 0], headRot: [-0.4, -0.55, 0], shR: [-0.7, 0, 0.35], elR: -0.3, wristR: [1.3, 0, 0], shL: [-0.2, 0, 0.5], elL: -1.1 },
});
const bladeThrust = attack({
  name: "blade_thrust", label: "Dao rựa: đâm thẳng", family: "blade", blow: "thrust", level: "high", range: 1.22, tip: [0, 0, 0.56], dur: 0.72, strikeU: 0.5, step: 0.28, ready: READY_BLADE,
  wind: { pelvisPos: [0, 0.84, -0.04], pelvisRot: [0, -0.2, 0], lowSpineRot: [0, -0.25, 0], upChestRot: [0, -0.3, 0], headRot: [0, 0.55, 0], shR: [0.25, 0, -0.2], elR: -1.75, wristR: [1.55, 0, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.8, 0.07], pelvisRot: [0.06, 0.2, 0], lowSpineRot: [0.16, 0.22, 0], upChestRot: [0.18, 0.3, 0], headRot: [-0.28, -0.5, 0], shR: [-1.5, 0, 0.1], elR: -0.1, wristR: [1.5, 0, 0], shL: [0.3, 0, 0.3], elL: -1.2 },
  follow: { pelvisPos: [0, 0.8, 0.07], lowSpineRot: [0.16, 0.2, 0], upChestRot: [0.18, 0.26, 0], shR: [-1.45, 0, 0.1], elR: -0.3, wristR: [1.5, 0, 0], shL: [0.3, 0, 0.3], elL: -1.2 },
});
const bladeFloor = attack({
  name: "blade_floor", label: "Dao rựa: bổ xuống đất", family: "blade", blow: "down", level: "floor", range: 0.85, tip: [0, 0, 0.45], dur: 0.95, strikeU: 0.52, followU: 0.66, ready: READY_BLADE,
  legs: { hit: CROUCH_LEGS, follow: CROUCH_LEGS },
  wind: { pelvisPos: [0, 0.87, -0.03], lowSpineRot: [-0.1, -0.15, 0], upChestRot: [-0.12, -0.2, 0], headRot: [0.45, 0.3, 0], shR: [-2.25, 0, -0.35], elR: -1.15, wristR: [0.9, 0, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.62, 0.04], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.42, 0.1, 0], upChestRot: [0.42, 0.15, 0], headRot: [-0.5, -0.2, 0], shR: [-0.5, 0, -0.05], elR: -0.25, wristR: [0.75, 0, 0], shL: [-0.2, 0, 0.5], elL: -1.2 },
  follow: { pelvisPos: [0, 0.61, 0.045], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.44, 0.1, 0], upChestRot: [0.44, 0.15, 0], headRot: [-0.5, -0.2, 0], shR: [-0.8, 0, -0.05], elR: -0.55, wristR: [0.7, 0, 0], shL: [-0.2, 0, 0.5], elL: -1.2 },
});

// --- the knife family: close in, short steps, quick
const READY_KNIFE = { ...READY, shR: [-0.7, 0.2, -0.15], elR: -1.5, wristR: [1.4, 0, 0], ...GUARD_L };
const knifeThrust = attack({
  name: "knife_thrust", label: "Dao: đâm thẳng", family: "knife", blow: "thrust", level: "high", range: 0.86, tip: [0, 0, 0.2], dur: 0.6, strikeU: 0.5, step: 0.24, ready: READY_KNIFE,
  wind: { pelvisPos: [0, 0.84, -0.03], pelvisRot: [0, -0.2, 0], lowSpineRot: [0, -0.22, 0], upChestRot: [0, -0.28, 0], headRot: [0, 0.5, 0], shR: [0.2, 0, -0.2], elR: -1.7, wristR: [1.5, 0, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.81, 0.06], pelvisRot: [0.05, 0.18, 0], lowSpineRot: [0.12, 0.2, 0], upChestRot: [0.14, 0.28, 0], headRot: [-0.2, -0.46, 0], shR: [-1.55, 0, 0.08], elR: -0.1, wristR: [1.5, 0, 0], shL: [0.2, 0, 0.3], elL: -1.3 },
  follow: { pelvisPos: [0, 0.81, 0.06], lowSpineRot: [0.12, 0.18, 0], upChestRot: [0.14, 0.24, 0], shR: [-1.5, 0, 0.08], elR: -0.35, wristR: [1.5, 0, 0], shL: [0.2, 0, 0.3], elL: -1.3 },
});
const knifeUp = attack({
  name: "knife_up", label: "Dao: đâm ngược lên (dưới cằm)", family: "knife", blow: "up", level: "high", range: 0.7, tip: [0, 0, 0.2], dur: 0.62, strikeU: 0.5, step: 0.26, ready: READY_KNIFE,
  legs: { wind: LEG.deep },
  wind: { pelvisPos: [0, 0.76, -0.02], pelvisRot: [0.08, -0.15, 0], lowSpineRot: [0.15, -0.2, 0], upChestRot: [0.12, -0.25, 0], headRot: [-0.3, 0.45, 0], shR: [0.3, 0, -0.15], elR: -1.1, wristR: [0.7, 0, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.86, 0.06], pelvisRot: [-0.02, 0.12, 0], lowSpineRot: [-0.04, 0.15, 0], upChestRot: [-0.06, 0.2, 0], headRot: [0.05, -0.3, 0], shR: [-1.3, 0, 0.05], elR: -1.25, wristR: [0.25, 0, 0], shL: [0.2, 0, 0.3], elL: -1.3 },
  follow: { pelvisPos: [0, 0.87, 0.06], lowSpineRot: [-0.06, 0.15, 0], upChestRot: [-0.08, 0.2, 0], shR: [-1.55, 0, 0.05], elR: -1.3, wristR: [0.2, 0, 0], shL: [0.2, 0, 0.3], elL: -1.3 },
});
const knifeIcepick = attack({
  name: "knife_icepick", label: "Dao: cầm ngược, đâm từ trên xuống", family: "knife", blow: "down", level: "high", range: 0.72, tip: [0, 0, -0.2], reverseGrip: true, dur: 0.66, strikeU: 0.5, step: 0.26, ready: READY_KNIFE,
  wind: { pelvisPos: [0, 0.87, -0.02], lowSpineRot: [-0.1, -0.1, 0], upChestRot: [-0.12, -0.15, 0], headRot: [0.18, 0.25, 0], shR: [-2.5, 0, -0.2], elR: -1.1, wristR: [0, 0, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.82, 0.05], pelvisRot: [0.06, 0.1, 0], lowSpineRot: [0.18, 0.12, 0], upChestRot: [0.22, 0.18, 0], headRot: [-0.3, -0.28, 0], shR: [-1.6, 0, 0.05], elR: -0.9, wristR: [0, 0, 0], shL: [-0.5, 0, 0.4], elL: -1.3 },
  follow: { pelvisPos: [0, 0.81, 0.06], lowSpineRot: [0.22, 0.12, 0], upChestRot: [0.26, 0.18, 0], headRot: [-0.36, -0.28, 0], shR: [-1.2, 0, 0.05], elR: -0.8, wristR: [0, 0, 0], shL: [-0.5, 0, 0.4], elL: -1.3 },
});
const knifeSlash = attack({
  name: "knife_slash", label: "Dao: rạch ngược tay", family: "knife", blow: "back", level: "high", range: 0.8, tip: [0, 0, 0.2], dur: 0.6, strikeU: 0.48, step: 0.22, ready: READY_KNIFE,
  wind: { pelvisPos: [0, 0.85, -0.02], pelvisRot: [0, 0.18, 0], lowSpineRot: [0, 0.28, 0], upChestRot: [0.02, 0.36, 0], headRot: [0, -0.64, 0], shR: [-1.3, 0, 0.8], elR: -1.8, wristR: [1.5, 0, 0], shL: [-0.6, 0, 0.5], elL: -1.5 },
  hit: { pelvisPos: [0, 0.82, 0.05], pelvisRot: [0.04, -0.15, 0], lowSpineRot: [0.08, -0.22, 0], upChestRot: [0.1, -0.3, 0], headRot: [-0.1, 0.52, 0], shR: [-1.5, 0, -0.2], elR: -0.4, wristR: [1.5, 0, 0], shL: [-0.3, 0, 0.5], elL: -1.2 },
  follow: { pelvisPos: [0, 0.82, 0.05], pelvisRot: [0.04, -0.22, 0], lowSpineRot: [0.08, -0.34, 0], upChestRot: [0.1, -0.46, 0], headRot: [-0.1, 0.75, 0], shR: [-1.4, 0, -0.75], elR: -0.8, wristR: [1.5, 0, 0], shL: [-0.3, 0, 0.5], elL: -1.2 },
});
const knifeFloor = attack({
  name: "knife_floor", label: "Dao: đâm xuống đất", family: "knife", blow: "down", level: "floor", range: 0.62, tip: [0, 0, 0.2], dur: 0.8, strikeU: 0.52, followU: 0.66, ready: READY_KNIFE,
  legs: { hit: CROUCH_LEGS, follow: CROUCH_LEGS },
  wind: { pelvisPos: [0, 0.86, -0.02], lowSpineRot: [-0.06, -0.1, 0], upChestRot: [-0.08, -0.15, 0], headRot: [0.45, 0.2, 0], shR: [-2.0, 0, -0.3], elR: -1.5, wristR: [1.5, 0, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.6, 0.04], pelvisRot: [0.32, 0, 0], lowSpineRot: [0.44, 0.08, 0], upChestRot: [0.44, 0.12, 0], headRot: [-0.5, -0.15, 0], shR: [-0.45, 0, -0.05], elR: -0.2, wristR: [1.5, 0, 0], shL: [-0.2, 0, 0.5], elL: -1.2 },
  follow: { pelvisPos: [0, 0.6, 0.04], pelvisRot: [0.32, 0, 0], lowSpineRot: [0.44, 0.08, 0], upChestRot: [0.44, 0.12, 0], headRot: [-0.5, -0.15, 0], shR: [-0.45, 0, -0.05], elR: -0.3, wristR: [1.5, 0, 0], shL: [-0.2, 0, 0.5], elL: -1.2 },
});

// --- kicks: the left foot steps in and carries, the right leg is drawn up and driven out, the arms keep a guard
const KICK_ROOT = (len) => [{ u: 0.05, z: 0 }, { u: 0.3, z: len, ease: "inOut" }, { u: 1, z: len }];
const KICK_CONTACTS = { L: [[0, 0.07], [0.28, 1]], R: [[0, 0.3], [0.82, 1]] };
const GUARD_UP = { shL: [-0.9, -0.3, 0.2], elL: -1.9, shR: [-0.9, 0.3, -0.2], elR: -1.9 };
const KICK_STAND = { hipL: [-0.3, 0, 0.08], kneeL: 0.34, ankleL: -0.1 };
const kick = (o) => attack({
  family: "unarmed", limb: "footR", level: "mid", hands: "fist", ready: STAND, root: KICK_ROOT(o.step ?? 0.18), contacts: KICK_CONTACTS, windU: 0.36, strikeU: 0.52, followU: 0.66, dur: 0.78,
  legs: {
    wind: { ...KICK_STAND, hipR: [-1.25, 0, -0.05], kneeR: 1.8, ankleR: -0.2 },
    hit: { ...KICK_STAND, hipR: [-1.45, 0, -0.05], kneeR: 0.1, ankleR: -0.4 },
    follow: { ...KICK_STAND, hipR: [-1.15, 0, -0.05], kneeR: 1.55, ankleR: -0.2 },
  },
  ...o,
});
const kickFront = kick({
  name: "kick_front", label: "Đá thẳng (búng)", blow: "thrust", range: 0.98,
  wind: { pelvisPos: [0, 0.86, 0], pelvisRot: [-0.06, 0, 0], lowSpineRot: [-0.06, 0, 0], upChestRot: [0.02, 0, 0], headRot: [0, 0, 0], ...GUARD_UP },
  hit: { pelvisPos: [0, 0.87, 0.04], pelvisRot: [-0.14, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.04, 0, 0], headRot: [0.14, 0, 0], ...GUARD_UP },
  follow: { pelvisPos: [0, 0.86, 0.02], pelvisRot: [-0.06, 0, 0], lowSpineRot: [-0.04, 0, 0], ...GUARD_UP },
});
const kickPush = kick({
  name: "kick_push", label: "Đá đẩy (đạp văng)", blow: "push", push: true, range: 1.02, step: 0.24, dur: 0.86,
  wind: { pelvisPos: [0, 0.85, -0.02], pelvisRot: [-0.1, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.02, 0, 0], headRot: [0.06, 0, 0], ...GUARD_UP },
  hit: { pelvisPos: [0, 0.86, 0.08], pelvisRot: [-0.28, 0, 0], lowSpineRot: [-0.16, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [0.3, 0, 0], shL: [-0.6, 0, 0.5], elL: -1.0, shR: [-0.2, 0, -0.5], elR: -0.9 },
  follow: { pelvisPos: [0, 0.86, 0.05], pelvisRot: [-0.14, 0, 0], lowSpineRot: [-0.08, 0, 0], ...GUARD_UP },
});

export const COMBAT_STANCE = { bat: "melee_ready", blade: "blade_ready", knife: "knife_ready" };
const stance = (name, label, pose) => ({ name, label, kind: "pose", dur: 3.2, mask: "upper", hands: { R: "grip" }, base: pose, keys: [{ u: 0, pose: { shR: pose.shR, elR: pose.elR } }, { u: 0.5, pose: { shR: [pose.shR[0] - 0.02, pose.shR[1], pose.shR[2]], elR: pose.elR - 0.02 } }] });
const bladeReady = stance("blade_ready", "Cầm dao rựa (sẵn sàng)", READY_BLADE);
const knifeReady = stance("knife_ready", "Cầm dao (sẵn sàng)", READY_KNIFE);

export const COMBAT_CLIPS = [
  batOverhead, batSide, batDown, batBackhand, batThrust, batLow, shove, throwLob,
  bladeReady, bladeCutSide, bladeCutDown, bladeThrust, bladeFloor,
  knifeReady, knifeThrust, knifeUp, knifeIcepick, knifeSlash, knifeFloor,
  kickFront, kickPush,
  zGrapple, zKnockoff,
];
