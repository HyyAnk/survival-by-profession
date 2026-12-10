// Clips of the living (proof set, wave 1). Key poses written by hand on the rig's own pose channels
// (Euler XYZ per joint — see motion.js); the gaits are baked from foot-space descriptions (gait.js).
// Conventions: shoulder x < 0 = arm forward / up, z = spread (left +, right -), y = twist; elbow < 0 = bent;
// hip x < 0 = thigh forward, knee > 0 = bent, ankle > 0 = toe down; spine x > 0 = bend forward, y > 0 = turn to
// its left, z > 0 = lean to its right. Weapon frame (chest space): +z = barrel, +y = up.
import { bakeGait } from "./gait.js";

// --- stance: alert, weight on both feet, left foot a little forward
const STAND = {
  pelvisPos: [0, 0.865, 0], pelvisRot: [0.03, 0, 0], lowSpineRot: [0.04, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.05, 0, 0],
  hipL: [-0.15, 0, 0.07], kneeL: 0.27, ankleL: -0.12, hipR: [0.07, 0, -0.07], kneeR: 0.21, ankleR: -0.28,
  shL: [0.05, 0, 0.12], elL: -0.35, shR: [0.05, 0, -0.12], elR: -0.35,
};
const BOTH = { L: [[0, 1]], R: [[0, 1]] };

const idleAlert = {
  name: "idle_alert", label: "Đứng cảnh giác", kind: "pose", dur: 4.4, base: STAND, contacts: BOTH, stand: true,
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.865, 0], upChestRot: [0.03, 0, 0], headRot: [-0.05, 0, 0], shL: [0.05, 0, 0.12], shR: [0.05, 0, -0.12] } },
    { u: 0.22, pose: { pelvisPos: [0.012, 0.862, 0], upChestRot: [0.035, 0.07, 0], shL: [0.07, 0, 0.12], shR: [0.03, 0, -0.12] } },
    { u: 0.3, pose: { headRot: [-0.04, 0.32, 0] } },
    { u: 0.5, pose: { pelvisPos: [0.004, 0.866, 0], upChestRot: [0.03, 0, 0], shL: [0.05, 0, 0.12], shR: [0.05, 0, -0.12] } },
    { u: 0.56, pose: { headRot: [-0.05, 0.05, 0] } },
    { u: 0.74, pose: { pelvisPos: [-0.01, 0.861, 0], upChestRot: [0.035, -0.06, 0] } },
    { u: 0.82, pose: { headRot: [-0.04, -0.27, 0] } },
  ],
};

// --- gaits
const walk = bakeGait({
  name: "walk", label: "Đi", period: 1.02, stride: 1.32, duty: 0.6, stepH: 0.085, stepW: 0.082, toeOut: 0.1,
  pelvisH: 0.848, bob: 0.017, sway: 0.022, pelvisYaw: 0.1, pelvisRoll: 0.035, lean: 0.07, chestYaw: 0.09,
  armBias: 0.02, armSwing: 0.42, elbow: 0.28, elbowSwing: 0.28, armOut: 0.1, heelStrike: 0.27, toeOff: 0.55,
});
const run = bakeGait({
  name: "run", label: "Chạy", period: 0.66, stride: 2.4, duty: 0.34, zBias: -0.1, stepH: 0.21, humpSkew: 0.6, stepW: 0.05, toeOut: 0.06,
  pelvisH: 0.8, bob: -0.034, sway: 0.012, pelvisYaw: 0.14, pelvisRoll: 0.03, lean: 0.26, chestYaw: 0.17,
  armBias: -0.05, armSwing: 0.85, elbow: 1.42, elbowSwing: 0.28, armOut: 0.12, armLag: 0.02, heelStrike: 0.1, toeOff: 0.75,
});
// a light run (owner 2026-12-09, engine/pace.js): 200 % of the walk — between the walk and the flat-out `run` (280 %)
const jog = bakeGait({
  name: "jog", label: "Chạy nhẹ", period: 0.72, stride: 1.863, duty: 0.4, zBias: -0.07, stepH: 0.15, humpSkew: 0.6, stepW: 0.06, toeOut: 0.08,
  pelvisH: 0.82, bob: -0.024, sway: 0.014, pelvisYaw: 0.12, pelvisRoll: 0.03, lean: 0.16, chestYaw: 0.13,
  armBias: -0.03, armSwing: 0.6, elbow: 1.35, elbowSwing: 0.22, armOut: 0.11, armLag: 0.02, heelStrike: 0.14, toeOff: 0.65,
});
const backpedal = bakeGait({
  name: "backpedal", label: "Giật lùi (sợ)", period: 0.56, stride: 0.9, backward: true, duty: 0.55, stepH: 0.07, stepW: 0.12, toeOut: 0.14,
  pelvisH: 0.79, bob: 0.012, sway: 0.03, pelvisYaw: 0.07, pelvisRoll: 0.03, lean: -0.1, chestYaw: 0.05,
  armBias: 0, armSwing: 0, elbow: 1.4, heelStrike: 0, toeOff: 0.22, heelOff: 0.75,
  expr: "panic", hands: "spread",
  // hands up between it and the threat, shoulders hunched, the head pulled back; a small shake against the steps
  upper: (ph, { a }) => ({
    lowSpineRot: [-0.02, 0, 0], upChestRot: [0.1, 0.04 * a, 0], headRot: [0.02, 0, 0],
    shL: [-1.05 + 0.08 * a, -0.25, 0.38], elL: -1.45 - 0.08 * a, shR: [-1.15 - 0.08 * a, 0.25, -0.34], elR: -1.5 + 0.08 * a,
    wristL: [0, -0.5, 0.9], wristR: [0, 0.5, -0.9],
  }),
});

// wounded / shot in the torso: uneven limp (~65 % of walk), right hand guarding the ribs
const limp = bakeGait({
  name: "limp", label: "Đi tập tễnh (bị thương)", period: 1.05, stride: 0.88, duty: 0.66, stepH: 0.07, stepW: 0.095, toeOut: 0.12,
  pelvisH: 0.83, bob: 0.015, sway: 0.044, lurch: 0.026, pelvisYaw: 0.11, pelvisRoll: 0.075, lean: 0.16, chestYaw: 0.06,
  armBias: 0.02, armSwing: 0.22, elbow: 0.45, elbowSwing: 0.12, armOut: 0.11, heelStrike: 0.2, toeOff: 0.5, phaseR: 0.43,
  R: { stepH: 0.02, toeOff: 0.32, heelStrike: 0.05, stepW: 0.115, toeOut: 0.2 },
  expr: "grim",
  upper: (ph, { a, roll, lean }) => ({
    lowSpineRot: [lean * 0.3, 0.04 * a, -roll * 0.25 + 0.08],
    upChestRot: [lean * 0.25, 0.05 * a, -roll * 0.15 + 0.08],
    shR: [-0.32, 0.38, -0.14], elR: -1.45,
  }),
});

// --- fear: the start of the backpedal — a flinch and a hop back
const startle = {
  name: "startle_back", label: "Giật mình lùi", kind: "oneshot", dur: 0.52, base: STAND, previewThen: "backpedal",
  root: [{ u: 0.12, z: 0 }, { u: 0.62, z: -0.26, ease: "out" }, { u: 1, z: -0.32, ease: "out" }],
  contacts: { L: [[0, 0.2], [0.78, 1]], R: [[0, 0.36], [0.9, 1]] },
  expr: [[0, "surprised"], [0.55, "panic"]], hands: "spread",
  events: [{ u: 0.08, name: "gasp" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.3, ease: "out", pose: {
      pelvisPos: [0, 0.8, -0.03], pelvisRot: [-0.1, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.12, 0, 0], headRot: [-0.16, 0, 0],
      shL: [-1.25, -0.25, 0.5], elL: -1.65, shR: [-1.3, 0.25, -0.48], elR: -1.7, wristL: [0, -0.5, 0.9], wristR: [0, 0.5, -0.9],
      hipL: [-0.5, 0, 0.1], kneeL: 0.75, ankleL: -0.2, hipR: [-0.05, 0, -0.1], kneeR: 0.5, ankleR: -0.3,
    } },
    { u: 0.62, pose: { pelvisPos: [0, 0.83, -0.01], hipL: [0.05, 0, 0.12], kneeL: 0.5, ankleL: -0.2, hipR: [-0.35, 0, -0.12], kneeR: 0.6, ankleR: -0.2 } },
    { u: 1, pose: {
      pelvisPos: [0, 0.79, 0], pelvisRot: [-0.045, 0, 0], lowSpineRot: [-0.02, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.02, 0, 0],
      shL: [-1.05, -0.25, 0.38], elL: -1.45, shR: [-1.15, 0.25, -0.34], elR: -1.5, wristL: [0, -0.5, 0.9], wristR: [0, 0.5, -0.9],
      hipL: [-0.3, 0, 0.12], kneeL: 0.6, ankleL: -0.3, hipR: [-0.1, 0, -0.12], kneeR: 0.5, ankleR: -0.4,
    } },
  ],
};

// --- pistol (upper body): draw from the holster -> aim, both hands on the gun
const P_REST = { shR: [0.05, 0, -0.12], elR: -0.35, shL: [0.05, 0, 0.12], elL: -0.35, wpnK: 0, suppK: 0, wpnPos: [-0.2, -0.22, 0.0], wpnRot: [1.45, 0, 0] };
const P_AIM = {
  lowSpineRot: [0.05, 0, 0], upChestRot: [0.07, 0, 0], headRot: [-0.03, 0, 0],
  shR: [-1.5, 0.5, 0.12], elR: -0.5, shL: [-1.5, -0.5, -0.12], elL: -0.62,
  wpnPos: [-0.02, 0.47, 0.44], wpnRot: [0, 0, 0], wpnK: 1, suppK: 1,
};
const pistolDraw = {
  name: "pistol_draw", label: "Rút súng ngắn → ngắm", kind: "oneshot", dur: 0.86, mask: "upper", then: "pistol_aim", base: { ...STAND, ...P_REST },
  events: [{ u: 0.33, name: "unholster" }, { u: 0.98, name: "aim_ready" }],
  expr: [[0, "focused"]], hands: [[0, { L: "open", R: "open" }], [0.26, { L: "open", R: "trigger" }], [0.6, { L: "cup", R: "trigger" }]],
  keys: [
    { u: 0, pose: { ...P_REST, lowSpineRot: [0.04, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.05, 0, 0] } },
    // the hand drops onto the grip (hand IK on the holster), the chest turns a little toward it
    { u: 0.26, ease: "inOut", pose: { wpnK: 1 } },
    { u: 0.28, ease: "inOut", pose: { shR: [0.5, 0, -0.25], elR: -1.25, wpnPos: [-0.2, -0.22, 0.0], wpnRot: [1.45, 0, 0], upChestRot: [0.05, -0.1, 0.03], headRot: [0.02, -0.12, 0], shL: [-0.1, -0.2, 0.1], elL: -0.6 } },
    { u: 0.35, ease: "hold", pose: { wpnPos: [-0.2, -0.22, 0.0], wpnRot: [1.45, 0, 0] } },
    // clear the holster, up to the chest, the left hand meets it
    { u: 0.58, pose: { shR: [-0.4, 0.4, -0.1], elR: -1.7, wpnPos: [-0.06, 0.12, 0.2], wpnRot: [0.3, 0, 0], upChestRot: [0.06, -0.04, 0], headRot: [-0.03, 0, 0], shL: [-0.6, -0.5, 0.08], elL: -1.6, suppK: 0 } },
    { u: 0.8, ease: "inOut", pose: { suppK: 1 } },
    // press out to the eye line
    { u: 1, ease: "out", pose: { ...P_AIM } },
  ],
};
const pistolAim = {
  name: "pistol_aim", label: "Ngắm súng ngắn", kind: "pose", dur: 3.1, mask: "upper", base: { ...STAND, ...P_AIM },
  expr: "focused", hands: { L: "cup", R: "trigger" },
  keys: [
    { u: 0, pose: { wpnPos: [-0.02, 0.47, 0.44], wpnRot: [0, 0, 0] } },
    { u: 0.3, pose: { wpnPos: [-0.023, 0.473, 0.438], wpnRot: [-0.006, 0.004, 0] } },
    { u: 0.65, pose: { wpnPos: [-0.017, 0.468, 0.442], wpnRot: [0.005, -0.005, 0] } },
  ],
};
// one continuous upper clip for the viewer: draw -> aim (hold)
const pistolLow = {
  name: "pistol_low", label: "Súng ngắn hạ thấp (sẵn sàng)", kind: "pose", dur: 3.4, mask: "upper", base: { ...STAND, ...P_AIM },
  expr: "focused", hands: { L: "cup", R: "trigger" },
  keys: [
    { u: 0, pose: { wpnPos: [-0.04, 0.06, 0.3], wpnRot: [0.7, 0, 0], shR: [-0.5, 0.45, 0], elR: -1.2, shL: [-0.5, -0.45, 0], elL: -1.3, upChestRot: [0.05, 0, 0], headRot: [-0.05, 0, 0] } },
    { u: 0.5, pose: { wpnPos: [-0.04, 0.064, 0.3], wpnRot: [0.71, 0.01, 0] } },
  ],
};

// --- long gun (upper body): low ready -> shouldered aim. The chest is bladed to the right, the gun crosses it.
const LG_READY = {
  lowSpineRot: [0.06, -0.06, 0], upChestRot: [0.06, -0.1, 0], headRot: [-0.04, 0.16, 0],
  shR: [0.15, 0.2, -0.3], elR: -1.55, shL: [-0.6, -0.6, 0.05], elL: -1.15,
  wpnPos: [-0.1, 0.02, 0.2], wpnRot: [0.72, 0.42, 0], wpnK: 1, suppK: 1,
};
// (cheek weld, wave 2: the head is fixed on the chest, so the chest leans forward and a little over the gun side, the gun
// comes up under the cheek — the stock 0-1 cm off the head sphere — and the face tips down the sights, the right eye over
// them; the aim's look keeps that tip (clips/firefight.js WELD_HEAD). Baked for a level target straight ahead.)
const LG_AIM = {
  lowSpineRot: [0.18, -0.12, 0], upChestRot: [0.14, -0.2, 0.1], headRot: [0.167, -0.014, 0.37],
  shR: [-0.85, 0.5, -0.65], elR: -1.95, shL: [-1.2, -0.5, -0.1], elL: -0.8,
  wpnPos: [-0.07, 0.34, 0.238], wpnRot: [-0.266, 0.298, -0.029], wpnK: 1, suppK: 1,
};
const longgunReady = {
  name: "longgun_ready", label: "Súng dài hạ thấp (sẵn sàng)", kind: "pose", dur: 3.6, mask: "upper", base: { ...STAND, ...LG_READY },
  expr: "focused", hands: { L: "grip", R: "trigger" },
  keys: [
    { u: 0, pose: { wpnPos: [-0.1, 0.02, 0.2], wpnRot: [0.72, 0.42, 0] } },
    { u: 0.5, pose: { wpnPos: [-0.1, 0.026, 0.2], wpnRot: [0.71, 0.43, 0] } },
  ],
};
const longgunRaise = {
  name: "longgun_raise", label: "Nâng súng dài → ngắm", kind: "oneshot", dur: 0.48, mask: "upper", then: "longgun_aim", base: { ...STAND, ...LG_READY },
  expr: "focused", hands: { L: "grip", R: "trigger" }, events: [{ u: 0.95, name: "aim_ready" }],
  keys: [
    { u: 0, pose: { ...LG_READY } },
    // the muzzle leads, the stock comes into the shoulder a beat later
    { u: 0.55, pose: { wpnRot: [0.12, 0.36, 0], wpnPos: [-0.09, 0.2, 0.27], shR: [-0.5, 0.4, -0.5], elR: -1.85, shL: [-1.05, -0.55, 0], elL: -0.9 } },
    { u: 0.7, pose: { lowSpineRot: [0.06, -0.11, 0], upChestRot: [0.08, -0.18, 0] } },
    { u: 0.85, pose: { headRot: [0.12, 0.08, 0.22] } }, // (the head goes down to the sights last: on its way to the cheek weld)
    { u: 1, ease: "out", pose: { ...LG_AIM } },
  ],
};
const longgunAim = {
  name: "longgun_aim", label: "Ngắm súng dài", kind: "pose", dur: 3.3, mask: "upper", base: { ...STAND, ...LG_AIM },
  expr: "focused", hands: { L: "grip", R: "trigger" },
  keys: [
    { u: 0, pose: { wpnPos: [-0.07, 0.34, 0.238], wpnRot: [-0.266, 0.298, -0.029] } },
    { u: 0.35, pose: { wpnPos: [-0.072, 0.341, 0.237], wpnRot: [-0.27, 0.302, -0.029] } },
    { u: 0.7, pose: { wpnPos: [-0.068, 0.339, 0.239], wpnRot: [-0.262, 0.295, -0.029] } },
  ],
};

// --- melee weapon (upper body): held in front of the right hip, the left hand comes over to it (a `reach` on the
// right hand keeps it there — see the contact test stage)
const meleeReady = {
  name: "melee_ready", label: "Cầm gậy hai tay (sẵn sàng)", kind: "pose", dur: 3.4, mask: "upper", hands: { L: "grip", R: "grip" },
  base: { ...STAND, lowSpineRot: [0.05, -0.08, 0], upChestRot: [0.06, -0.12, 0], headRot: [-0.04, 0.18, 0], shR: [-0.5, 0.55, -0.05], elR: -1.5, shL: [-0.7, -0.6, 0.05], elL: -1.35 },
  keys: [{ u: 0, pose: { shR: [-0.5, 0.55, -0.05], elR: -1.5 } }, { u: 0.5, pose: { shR: [-0.52, 0.56, -0.05], elR: -1.52 } }],
};

// --- holding something off at arm's length: braced, one foot back, the torso and the head lean AWAY from it.
// (the arms are only a start: a `hold` contact puts the palms on the body that comes in)
const holdOff = {
  name: "hold_off", label: "Chống đỡ, ngả người ra sau", kind: "pose", dur: 1.05, contacts: BOTH, expr: "panic", hands: "flat",
  base: {
    ...STAND, pelvisPos: [0, 0.82, -0.03], pelvisRot: [-0.05, 0, 0], lowSpineRot: [-0.12, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.22, 0.3, 0.08],
    hipL: [-0.42, 0, 0.09], kneeL: 0.56, ankleL: -0.12, hipR: [0.3, 0, -0.11], kneeR: 0.34, ankleR: -0.52,
    shL: [-1.2, 0, 0.16], elL: -0.75, shR: [-1.2, 0, -0.16], elR: -0.75,
  },
  keys: [
    // not a statue: he drives it back, is forced back himself, drives again
    { u: 0, pose: { pelvisPos: [0, 0.82, -0.03], lowSpineRot: [-0.12, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.22, 0.3, 0.08], kneeL: 0.56 } },
    { u: 0.25, ease: "in", pose: { pelvisPos: [0.015, 0.8, 0.035], lowSpineRot: [-0.04, 0.06, 0], upChestRot: [-0.03, 0.08, 0.02], headRot: [-0.3, 0.42, 0.1], kneeL: 0.72 } },
    { u: 0.5, pose: { pelvisPos: [0, 0.825, -0.065], lowSpineRot: [-0.19, 0, 0], upChestRot: [-0.15, -0.04, 0], headRot: [-0.18, 0.2, 0.05], kneeL: 0.5 } },
    { u: 0.75, ease: "in", pose: { pelvisPos: [-0.015, 0.805, 0.01], lowSpineRot: [-0.07, -0.06, 0], upChestRot: [-0.06, -0.08, -0.02], headRot: [-0.28, 0.36, 0.1], kneeL: 0.66 } },
  ],
};

// --- on the ground, on the back: propped on the elbows, kicking out with one leg after the other and pushing
// itself backward (a cycle that travels against its facing; the body rests on the ground: groundK 1)
const G_KICK = {
  rest: (s) => ({ hip: [-1.18, 0, 0.12 * s], knee: 1.35, ankle: -0.25 }),
  chamber: (s) => ({ hip: [-1.78, 0, 0.1 * s], knee: 1.9, ankle: -0.3 }),
  out: (s) => ({ hip: [-1.0, 0, 0.05 * s], knee: 0.16, ankle: 0.3 }),
  drop: (s) => ({ hip: [-0.8, 0, 0.08 * s], knee: 0.42, ankle: 0.1 }),
};
const gLeg = (side, shape) => {
  const g = G_KICK[shape](side === "L" ? 1 : -1);
  return { ["hip" + side]: g.hip, ["knee" + side]: g.knee, ["ankle" + side]: g.ankle };
};
const groundKick = {
  name: "ground_kick_back", label: "Ngã ngửa: chống khuỷu, đạp và lùi", kind: "cycle", dur: 0.92, stride: 0.24, backward: true,
  contacts: { L: [], R: [] }, expr: "panic", hands: "flat",
  events: [{ u: 0.2, name: "kick_L" }, { u: 0.7, name: "kick_R" }],
  base: {
    pelvisPos: [0, 0.11, 0], pelvisRot: [-1.0, 0, 0], lowSpineRot: [0.2, 0, 0], upChestRot: [0.26, 0, 0], headRot: [0.3, 0, 0],
    shL: [0.62, 0, 0.34], elL: -1.5, shR: [0.62, 0, -0.34], elR: -1.5, wristL: [0, 0, 0], wristR: [0, 0, 0],
    ...gLeg("L", "rest"), ...gLeg("R", "rest"), groundK: 1, shadowScale: 1.5,
  },
  keys: [
    // left leg: drawn up, kicked out, dropped, back under the body
    { u: 0, pose: gLeg("L", "chamber") },
    { u: 0.2, ease: "out", pose: gLeg("L", "out") },
    { u: 0.4, pose: gLeg("L", "drop") },
    { u: 0.72, pose: gLeg("L", "rest") },
    // right leg: half a cycle later
    { u: 0.5, pose: gLeg("R", "chamber") },
    { u: 0.7, ease: "out", pose: gLeg("R", "out") },
    { u: 0.9, pose: gLeg("R", "drop") },
    { u: 0.22, pose: gLeg("R", "rest") },
    // the torso works with the kicks, the hips shuffle back
    { u: 0, pose: { pelvisPos: [0.01, 0.11, 0], pelvisRot: [-1.02, 0.05, 0], upChestRot: [0.28, -0.08, 0], headRot: [0.3, 0.05, 0] } },
    { u: 0.2, pose: { pelvisPos: [0, 0.115, 0.012], pelvisRot: [-0.96, 0.02, 0], upChestRot: [0.22, -0.03, 0] } },
    { u: 0.5, pose: { pelvisPos: [-0.01, 0.11, 0], pelvisRot: [-1.02, -0.05, 0], upChestRot: [0.28, 0.08, 0], headRot: [0.3, -0.05, 0] } },
    { u: 0.7, pose: { pelvisPos: [0, 0.115, 0.012], pelvisRot: [-0.96, -0.02, 0], upChestRot: [0.22, 0.03, 0] } },
  ],
};

// --- one foot up on what lies in front of it (a body on the ground, a step, a crate): the right foot is lifted and
// set down half a step ahead; the foot finds its own height (evalTrack puts a planted foot ON a body that lies there —
// on an empty floor this is a short step forward). The pose holds until the next segment.
const footOnBody = {
  name: "foot_on_body", label: "Đặt một chân lên xác (hoặc bậc)", kind: "oneshot", dur: 0.95, base: STAND,
  contacts: { L: [[0, 1]], R: [[0, 0.1], [0.66, 1]] },
  events: [{ u: 0.66, name: "step_R" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.36, ease: "out", pose: {
      pelvisPos: [0, 0.872, 0.01], pelvisRot: [0.02, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.1, 0, 0],
      hipL: [-0.06, 0, 0.07], kneeL: 0.16, ankleL: -0.1, hipR: [-1.0, 0, -0.07], kneeR: 1.5, ankleR: 0.25,
      shL: [0.2, 0, 0.16], elL: -0.45, shR: [-0.15, 0, -0.14], elR: -0.5,
    } },
    { u: 0.66, pose: {
      pelvisPos: [0, 0.858, 0.06], pelvisRot: [0.05, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.18, 0, 0],
      hipL: [0.14, 0, 0.07], kneeL: 0.14, ankleL: -0.28, hipR: [-0.86, 0, -0.07], kneeR: 0.9, ankleR: -0.06,
      shL: [0.22, 0, 0.16], elL: -0.4, shR: [-0.42, 0, -0.1], elR: -0.62,
    } },
    { u: 1, ease: "out", pose: {
      pelvisPos: [0, 0.852, 0.085], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.13, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.22, 0, 0],
      hipL: [0.2, 0, 0.07], kneeL: 0.12, ankleL: -0.32, hipR: [-0.9, 0, -0.07], kneeR: 0.98, ankleR: -0.08,
      shL: [0.22, 0, 0.16], elL: -0.38, shR: [-0.5, 0, -0.08], elR: -0.7,
    } },
  ],
};

export const HUMAN_CLIPS = [idleAlert, walk, jog, run, limp, startle, backpedal, pistolDraw, pistolAim, pistolLow, longgunReady, longgunRaise, longgunAim, meleeReady, holdOff, groundKick, footOnBody];
export const HUMAN_STAND = STAND;
