// Wave 2 of the H3 move list, the SYSTEM half: fire on the move (roadmap row 21) and cover (row 23). Hand-keyed for this
// rig (a head 45 cm across on a short body: the gun is held across the body, the stock never near the head).
//
// 1) Gaits that travel one way while the body faces another — the aim set. `aimGait(theta)` bakes (and caches) the gait
//    for a travel angle in the body frame (theta = atan2(left, front): 0 = ahead, +pi/2 = to its left, pi = back) from three
//    foot-space descriptions blended by the angle: a tactical walk (knees soft, short stride, the chest steady), a side-step
//    (wide base, the feet never cross) and a step back. Every one travels exactly `stride` per cycle along its own angle
//    (clips/gait.js `travel`), so phase = distance / stride keeps the feet planted. Named members for the catalogue:
//    `aim_walk`, `strafe_l` / `strafe_r`, `strafe_fl` / `_fr` / `_bl` / `_br`, `back_step`. The track picks them by itself
//    (motion-track.js: a gait segment with `face` + `to`, or `strafe: true`).
// 2) Cover: `run_to_cover` (a low run) -> `cover_arrive` (the last stride, braking down into the crouch) -> `cover_crouch`
//    (squatting behind something low, gun at high port across the body); `cover_pop` (rise, shoulder the gun — an `aim`
//    window over its middle steers it —, drop back); `roll_to_cover` (a log roll to its right along behind the cover that ends in
//    the crouch — a dive roll cannot clear this rig's head); `flinch_fire` (additive: ducking under incoming fire — head down, shoulders hunched, knees dip, the gun kept tucked)
//    + `flinch_jolt` (additive, a 0.25 s twitch per round that lands near).
//    The cover clips own the arms (`upperOwn`): a long gun's carry layer steps aside while they play.
import { bakeGait } from "./gait.js";
import { registerClips, getClip, restPose } from "../motion.js";

const DEG = Math.PI / 180;
// The cheek weld (every shouldered long-gun aim): this rig's 45 cm head is fixed on the chest (no neck joint — it only
// turns about its own centre), so the head cannot drop onto the stock. The aim's look (motion-track) tips the face down
// the sights by this offset (pitch down, turned toward the gun side so the right eye comes over it, canted onto the
// stock); the keyed aims lean the chest forward and bring the gun up under the cheek (stock 0-1 cm off the head sphere).
export const WELD_HEAD = [0.4, -0.3, 0.42];
const BOTH = { L: [[0, 1]], R: [[0, 1]] };

// ---------------------------------------------------------------------------
// 1) the aim set: one gait per travel angle
// ---------------------------------------------------------------------------
// (numbers in clip units — the reference skeleton; speed = stride / period: ahead 88 %, aside 54 %, back 67 % of the walk)
const AIM_FWD = {
  period: 0.92, stride: 1.05, duty: 0.62, stepH: 0.07, humpSkew: 0.85, stepW: 0.1, toeOut: 0.12, zBias: 0,
  pelvisH: 0.815, bob: 0.01, sway: 0.016, pelvisYaw: 0.06, pelvisRoll: 0.022, lean: 0.1, chestYaw: 0,
  armBias: -0.1, armSwing: 0.04, elbow: 1.2, elbowSwing: 0, armOut: 0.14, heelStrike: 0.2, toeOff: 0.4, heelOff: 0.66,
};
// the side-step: a wide base (the feet 12–62 cm apart, never crossing), the lead foot reaches out, the other closes
const AIM_SIDE = {
  period: 0.72, stride: 0.5, duty: 0.55, stepH: 0.075, humpSkew: 0.85, stepW: 0.18, toeOut: 0.12, zBias: 0,
  pelvisH: 0.8, bob: 0.008, sway: 0.01, pelvisYaw: 0, pelvisRoll: 0.018, lean: 0.1, chestYaw: 0,
  armBias: -0.1, armSwing: 0, elbow: 1.2, elbowSwing: 0, armOut: 0.14, heelStrike: 0.03, toeOff: 0.1, heelOff: 0.7,
};
// a step back: the toe lands first, the heel lifts late; the foot stays up to the end of its reach back and comes down
// steeply (`humpSkew` > 1), so it never brushes the ground still travelling
const AIM_BACK = {
  period: 0.9, stride: 0.78, duty: 0.62, stepH: 0.065, humpSkew: 1.4, stepW: 0.11, toeOut: 0.12, zBias: 0,
  pelvisH: 0.8, bob: 0.01, sway: 0.018, pelvisYaw: 0.05, pelvisRoll: 0.022, lean: 0.06, chestYaw: 0,
  armBias: -0.1, armSwing: 0.03, elbow: 1.2, elbowSwing: 0, armOut: 0.14, heelStrike: 0, toeOff: 0.3, heelOff: 0.75,
};
const mix = (A, B, w) => Object.fromEntries(Object.keys(A).map((k) => [k, A[k] + (B[k] - A[k]) * w]));

/** The spec of the aim-set gait for travel angle theta (radians, body frame: + = to its left). */
export function aimGaitSpec(theta, name, label) {
  const a = Math.min(Math.PI, Math.abs(theta));
  const P = a <= Math.PI / 2 ? mix(AIM_FWD, AIM_SIDE, a / (Math.PI / 2)) : mix(AIM_SIDE, AIM_BACK, (a - Math.PI / 2) / (Math.PI / 2));
  const tx = Math.sin(theta), tz = Math.cos(theta);
  const spec = bakeGait({ ...P, name, label: label || `Đi hướng ${Math.round(theta / DEG)}° (mặt giữ hướng)`, travel: [Math.abs(tx) < 1e-9 ? 0 : tx, tz], backward: a > Math.PI / 2 + 1e-6, expr: "focused" });
  // the angle it travels at, seen from its own front (the track faces it `travel angle` away from where it goes)
  return { ...spec, travelAngle: Math.abs(a - Math.PI) < 1e-9 ? Math.PI : theta, steer: "aim" };
}

/** The aim-set gait for a travel angle (whole degrees, baked once and kept in the clip library). */
export function aimGait(theta) {
  const deg = Math.max(-180, Math.min(180, Math.round(theta / DEG)));
  const d = deg === -180 ? 180 : deg;
  const name = `aim_gait_${d < 0 ? "m" + -d : d}`;
  if (!getClip(name)) registerClips([aimGaitSpec(d * DEG, name)]);
  return getClip(name);
}

const NAMED = [
  ["aim_walk", 0, "Đi ngắm súng (bước chiến thuật)"], ["strafe_l", 90, "Bước ngang sang trái (mặt giữ hướng)"],
  ["strafe_r", -90, "Bước ngang sang phải (mặt giữ hướng)"], ["strafe_fl", 45, "Bước chéo lên trái"], ["strafe_fr", -45, "Bước chéo lên phải"],
  ["strafe_bl", 135, "Lùi chéo sang trái"], ["strafe_br", -135, "Lùi chéo sang phải"], ["back_step", 180, "Lùi từng bước (ngắm súng)"],
];
const AIM_SET = NAMED.map(([name, deg, label]) => aimGaitSpec(deg * DEG, name, label));

// ---------------------------------------------------------------------------
// 2) cover
// ---------------------------------------------------------------------------
// squatting low behind cover: the hips down on the heels, the torso bowed forward so the big head stays below the top, the eyes up; the gun at high port across
// the body — grip at the right hip, the muzzle up and out to the left, so the stock is low and nowhere near the head
const PORT = {
  wpnPos: [-0.1, -0.02, 0.22], wpnRot: [-1.1, 1.0, 0], wpnK: 1, suppK: 1,
  shR: [-0.25, 0.35, -0.3], elR: -1.6, shL: [-0.85, -0.55, 0.1], elL: -1.25,
};
const COVER = {
  pelvisPos: [0, 0.4, -0.14], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.2, 0, 0], upChestRot: [0.15, 0, 0], headRot: [-0.55, 0, 0],
  hipL: [-2.0, -0.1, 0.2], kneeL: 2.5, ankleL: -0.6, hipR: [-1.85, 0.12, -0.24], kneeR: 2.55, ankleR: -0.65,
  ...PORT, groundK: 0,
};
// (shouldered with the cheek weld, as longgun_aim: the chest bladed to the right and leaned forward over the gun, the
// gun up under the cheek, the face tipped down the sights — the chest's lean in the world is longgun_aim's, the pelvis's
// forward tip taken off the low spine)
const POP_TIP = 0.24;
const SHOULDER = {
  lowSpineRot: [0.18 - POP_TIP, -0.12, 0], upChestRot: [0.14, -0.2, 0.1], headRot: [0.167, -0.014, 0.37],
  shR: [-0.85, 0.5, -0.65], elR: -1.95, shL: [-1.2, -0.5, -0.1], elL: -0.8,
  wpnPos: [-0.07, 0.34, 0.238], wpnRot: [-0.266, 0.298, -0.029], wpnK: 1, suppK: 1,
};
// risen to fire over the cover: only the head, the tops of the shoulders and the gun clear it (a crate at the crouched
// head + 6 cm; the shoulder joints ~2 cm under its top) — deep in the knees, the hips back over the feet, the pelvis
// tipped forward (the feet stay where the crouch planted them: the legs are solved onto them)
const POPPED = {
  pelvisPos: [0, 0.665, -0.06], pelvisRot: [POP_TIP, 0, 0],
  hipL: [-1.0, -0.05, 0.12], kneeL: 1.45, ankleL: -0.4, hipR: [-0.85, 0.06, -0.14], kneeR: 1.4, ankleR: -0.45,
  ...SHOULDER,
};
const HANDS = { L: "grip", R: "trigger" };

const coverCrouch = {
  name: "cover_crouch", label: "Núp sau vật thấp (ngồi xổm, súng chéo ngực)", kind: "pose", dur: 3.4, base: COVER, contacts: BOTH,
  expr: "focused", hands: HANDS, upperOwn: true,
  keys: [
    // breathing, a glance to either side along the cover
    { u: 0, pose: { pelvisPos: [0, 0.4, -0.14], upChestRot: [0.15, 0, 0], headRot: [-0.55, 0, 0] } },
    { u: 0.3, pose: { pelvisPos: [0.006, 0.394, -0.137], upChestRot: [0.17, 0.05, 0], headRot: [-0.5, 0.35, 0] } },
    { u: 0.55, pose: { pelvisPos: [0, 0.402, -0.14], upChestRot: [0.15, 0, 0], headRot: [-0.57, 0.04, 0] } },
    { u: 0.8, pose: { pelvisPos: [-0.006, 0.396, -0.138], upChestRot: [0.165, -0.05, 0], headRot: [-0.52, -0.3, 0] } },
  ],
};

const coverPop = {
  name: "cover_pop", label: "Nhô lên khỏi chỗ núp → ngắm, bắn → thụp xuống", kind: "oneshot", dur: 1.7, base: COVER, contacts: BOTH,
  expr: "focused", hands: HANDS, upperOwn: true, previewFrom: "cover_crouch", then: "cover_crouch",
  // (the stage puts an `aim` window and its shots inside [0.3, 0.72] of the clip: the aim layer steers the shouldered gun)
  aimWindow: [0.3, 0.72],
  events: [{ u: 0.06, name: "rise" }, { u: 0.3, name: "aim_ready" }, { u: 0.76, name: "drop" }, { u: 0.97, name: "in_cover" }],
  keys: [
    { u: 0, pose: { ...COVER } },
    // the legs drive up, the muzzle leads the stock into the shoulder
    { u: 0.12, ease: "in", pose: { pelvisPos: [0, 0.52, -0.08], pelvisRot: [0.36, 0, 0], upChestRot: [0.06, -0.04, 0] } },
    { u: 0.2, pose: { wpnRot: [-0.15, 0.55, 0], wpnPos: [-0.09, 0.16, 0.26], shR: [-0.55, 0.45, -0.5], elR: -1.85, shL: [-1.05, -0.55, 0], elL: -0.95, headRot: [-0.05, 0.2, -0.06] } },
    { u: 0.3, ease: "out", pose: { ...POPPED } },
    // up and on the sights (the aim layer turns the chest and the gun onto the target)
    { u: 0.72, ease: "hold", pose: { ...POPPED } },
    // back down: the head goes first, the gun comes back across the body
    { u: 0.82, ease: "in", pose: { pelvisPos: [0, 0.6, -0.05], pelvisRot: [0.3, 0, 0], headRot: [-0.15, 0.1, 0], lowSpineRot: [0.08, -0.05, 0], upChestRot: [0.1, -0.08, 0] } },
    { u: 0.86, pose: { wpnRot: [-0.35, 0.8, 0], wpnPos: [-0.1, 0.06, 0.24], shR: [-0.4, 0.4, -0.4], elR: -1.7, shL: [-0.95, -0.55, 0.05], elL: -1.1 } },
    { u: 1, ease: "out", pose: { ...COVER } },
  ],
};

// the low run: hips down, the torso pitched forward (a long gun rides at low ready on its carry layer)
const runToCover = bakeGait({
  name: "run_to_cover", label: "Chạy khom tới chỗ núp", period: 0.66, stride: 1.75, duty: 0.38, zBias: -0.06, stepH: 0.13, humpSkew: 0.6, stepW: 0.07, toeOut: 0.08,
  pelvisH: 0.72, bob: -0.02, sway: 0.012, pelvisYaw: 0.1, pelvisRoll: 0.025, lean: 0.4, chestYaw: 0.08, headPitch: -0.1,
  armBias: -0.2, armSwing: 0.35, elbow: 1.4, elbowSwing: 0.2, armOut: 0.14, armLag: 0.02, heelStrike: 0.1, toeOff: 0.6, expr: "focused",
});

// the arrival: the last stride brakes the run down into the crouch (root: 0.44 m in 0.5 s, the run's speed at the start)
const coverArrive = {
  name: "cover_arrive", label: "Tới chỗ núp: phanh bước cuối → ngồi thụp", kind: "oneshot", dur: 0.5, base: COVER, expr: "focused", hands: HANDS,
  upperOwn: true, previewFrom: "run_to_cover", then: "cover_crouch",
  root: [{ u: 0, z: 0 }, { u: 1, z: 0.44, ease: "out" }],
  contacts: { L: [[0.3, 1]], R: [[0.74, 1]] },
  events: [{ u: 0.3, name: "step_L" }, { u: 0.74, name: "step_R" }, { u: 0.98, name: "in_cover" }],
  keys: [
    { u: 0, pose: {
      pelvisPos: [0, 0.7, 0], pelvisRot: [0.2, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.32, 0, 0],
      hipL: [-0.9, 0, 0.08], kneeL: 0.7, ankleL: -0.2, hipR: [0.3, 0, -0.08], kneeR: 1.1, ankleR: 0.4,
      wpnPos: [-0.1, 0.02, 0.2], wpnRot: [0.5, 0.6, 0], wpnK: 1, suppK: 1, shR: [0.1, 0.2, -0.3], elR: -1.55, shL: [-0.6, -0.6, 0.05], elL: -1.15,
    } },
    // the left foot lands well ahead, the hips sink behind it
    { u: 0.3, pose: { pelvisPos: [0, 0.6, -0.08], pelvisRot: [0.3, 0, 0], hipL: [-1.2, -0.05, 0.12], kneeL: 1.1, ankleL: -0.3, hipR: [0.1, 0.05, -0.12], kneeR: 1.5, ankleR: 0.5 } },
    { u: 0.45, pose: { wpnRot: [-0.1, 0.85, 0], wpnPos: [-0.1, 0.0, 0.21], shR: [-0.15, 0.3, -0.3], elR: -1.6, shL: [-0.75, -0.55, 0.08], elL: -1.2 } },
    // the right foot comes up beside it, down into the squat
    { u: 0.74, pose: { pelvisPos: [0, 0.5, -0.1], pelvisRot: [0.4, 0, 0], hipL: [-1.7, -0.1, 0.18], kneeL: 2.1, ankleL: -0.45, hipR: [-1.4, 0.12, -0.22], kneeR: 2.2, ankleR: -0.5 } },
    { u: 1, ease: "out", pose: { ...COVER } },
  ],
};

// The roll to cover. A dive roll over the head is impossible on this rig (the head is 45 cm across on a short body: rolling
// over it, the head would have to pass through the ground — the first try did, and the spine flipped). So it is a COMBAT LOG
// ROLL: down onto the right side, the body lying along the line it faced (drawn back half a metre, clear of the cover in
// front), half a turn about its own long axis — over the back onto the left side — travelling ~1 m to its RIGHT along
// behind the cover, then up off the left side onto the knees into the crouch, facing the way it faced. The gun is held down
// the front of the body (grip at the belly, muzzle to the feet, the stock below the chin).
const P2 = Math.PI / 2;
const LIE_LEGS = { hipL: [0.04, -0.02, 0.06], kneeL: 0.15, ankleL: 0.3, hipR: [0.06, 0.02, -0.06], kneeR: 0.12, ankleR: 0.3 };
// (the grip a hand higher than the belly and the muzzle less steep: the support hand reaches the fore-end with a bent arm)
const HUG = { wpnPos: [0.02, -0.04, 0.16], wpnRot: [1.2, 0, 0], wpnK: 1, suppK: 1, shR: [0.1, 0.25, -0.25], elR: -1.6, shL: [-0.2, -0.4, 0.25], elL: -1.6 };
// (the long axis rises 0.24 rad toward the head: the head is the widest part, the body rolls on it like a cone — level, the
// head would sink and the spine arch out of it a different way every quarter turn; the spine and head straight, so nothing
// wobbles as it turns)
const lie = (psi) => ({ pelvisPos: [0, 0.11, 0], pelvisRot: [P2 - 0.24, psi, 0], lowSpineRot: [0, 0, 0], upChestRot: [0, 0, 0], headRot: [0, 0, 0], ...LIE_LEGS, groundK: 1 });
const ROLL_R = 0.21; // (what the body rolls on: about the big head's radius)
// timed in seconds (`S`): the drop onto the hip takes 0.7 s and the push-up 0.78 s, so no joint turns more than ~25 deg
// a frame at 30 fps (the first cut did it in 0.46 s with the hips, knees and shoulders at 40-52 deg a frame)
const ROLL_DUR = 1.9, S = (sec) => sec / ROLL_DUR;
const rollToCover = {
  name: "roll_to_cover", label: "Lăn người sang phải tới chỗ núp (lăn dọc thân)", kind: "oneshot", dur: ROLL_DUR, base: COVER, expr: "focused", hands: HANDS,
  upperOwn: true, previewFrom: "cover_crouch", then: "cover_crouch",
  root: [{ u: 0, x: 0, z: 0 }, { u: S(0.16), x: -0.02, z: -0.06 }, { u: S(0.62), x: -0.22, z: -0.45 }, { u: S(1.12), x: -0.22 - Math.PI * ROLL_R, z: -0.45 }, { u: S(1.64), x: -0.4 - Math.PI * ROLL_R, z: 0, ease: "out" }],
  contacts: { L: [[0, S(0.05)], [S(1.7), 1]], R: [[0, S(0.06)], [S(1.74), 1]] }, // (the feet let go before the hips move: the legs are keyed from there)
  events: [{ u: S(0.42), name: "hit_ground" }, { u: S(1.14), name: "push_up" }, { u: S(1.7), name: "step_L" }, { u: S(1.84), name: "in_cover" }],
  keys: [
    { u: 0, pose: { ...COVER } },
    // (the gun goes down the front of the body only while it lies: from port, across to its left as it drops, down the front
    // as it lands on its right side, level across the belly as it rises)
    { u: S(0.05), pose: { ...PORT } },
    { u: S(0.3), pose: { wpnPos: [-0.12, -0.08, 0.17], wpnRot: [-0.1, 1.25, 0], shR: [-0.2, 0.3, -0.2], elR: -1.8, shL: [-0.6, -0.6, 0.2], elL: -1.5 } },
    { u: S(0.65), pose: { ...HUG } },
    { u: S(0.9), pose: { ...HUG } },
    // (on the left side the muzzle turns a little up off the floor: the feet end of the body lies lowest)
    { u: S(1.08), pose: { ...HUG, wpnRot: [1.15, -0.4, 0] } },
    // pushing up: the muzzle swings through the front (level while it lies on its side) to point past the right of the head
    // (forward, level, while it is bowed face-down on the way up), then to port
    { u: S(1.46), pose: { wpnPos: [-0.2, -0.1, 0.12], wpnRot: [-1.35, -0.25, 0], shR: [-0.6, 0.3, -0.3], elR: -1.7, shL: [-0.9, -0.5, 0.1], elL: -1.3 } },
    { u: S(1.52), pose: { wpnPos: [-0.2, -0.1, 0.12], wpnRot: [-1.35, -0.25, 0] } },
    { u: S(1.7), pose: { wpnPos: [-0.16, -0.07, 0.22], wpnRot: [-1.42, 0.4, 0] } }, // (out in front while it turns to port: the barrel never sweeps the face)
    { u: S(1.88), pose: { ...PORT, wpnRot: [-1.5, 1.05, 0] } },
    // down onto the right hip, turning onto the right side with the knees drawn up, then
    // stretched out along the ground
    { u: S(0.16), pose: { pelvisPos: [0, 0.34, -0.1], pelvisRot: [0.68, 0.1, -0.08], lowSpineRot: [0.16, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.46, 0, 0], hipL: [-1.97, -0.1, 0.2], kneeL: 2.45, ankleL: -0.58, hipR: [-1.82, 0.12, -0.24], kneeR: 2.5, ankleR: -0.62, groundK: 0.15 } },
    { u: S(0.34), pose: { pelvisPos: [0, 0.26, -0.07], pelvisRot: [0.97, 0.58, -0.04], lowSpineRot: [0.11, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.3, 0, 0], hipL: [-1.6, -0.08, 0.17], kneeL: 2.05, ankleL: -0.3, hipR: [-1.35, 0.08, -0.1], kneeR: 1.85, ankleR: -0.25, groundK: 0.55 } },
    { u: S(0.48), pose: { pelvisPos: [0, 0.16, -0.03], pelvisRot: [1.2, 1.12, 0], lowSpineRot: [0.05, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.12, 0, 0], hipL: [-0.85, -0.05, 0.1], kneeL: 1.05, ankleL: 0.1, hipR: [-0.75, 0.05, -0.1], kneeR: 0.95, ankleR: 0.1, groundK: 0.85 } },
    { u: S(0.7), ease: "out", pose: lie(P2) },
    // over the back onto the left side (half a turn)
    { u: S(0.9), pose: lie(Math.PI) },
    { u: S(1.12), pose: lie(3 * P2) },
    // pushing up off the left side, turning face-down as the hips come up — onto the knees, into the crouch
    { u: S(1.38), pose: { pelvisPos: [0, 0.55, -0.05], pelvisRot: [1.3, 1.85 * Math.PI, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.4, 0, 0], hipL: [-1.2, -0.06, 0.14], kneeL: 1.6, ankleL: 0.3, hipR: [-1.1, 0.06, -0.16], kneeR: 1.5, ankleR: 0.3, groundK: 0.4 } },
    { u: S(1.62), pose: { pelvisPos: [0, 0.48, -0.08], pelvisRot: [0.95, 2 * Math.PI, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.5, 0, 0], hipL: [-1.55, -0.08, 0.16], kneeL: 2.3, ankleL: 0.3, hipR: [-1.45, 0.08, -0.18], kneeR: 2.3, ankleR: 0.3, groundK: 0 } },
    { u: 1, ease: "out", pose: { ...COVER, pelvisRot: [0.55, 2 * Math.PI, 0] } },
  ],
};

// ducking under incoming fire (ADDITIVE, on whatever the body does: standing, walking, in cover): the head drops, the
// shoulders hunch, the knees dip — the chest bows only a little more (in cover ~7 deg: it stays a crouch, never folds flat)
// and the gun stays tucked where it was (it rides up the chest as the chest bows). 0.75 s: the duck in 0.14 s, a beat held,
// back up (the duck over 0.14 s: one frame would snap the arms on the gun). Each round that lands near adds `flinch_jolt` (a 0.25 s twitch) on its own event — a short pulse per round.
const R0 = restPose();
const dPos = (k, d) => [R0[k][0] + d[0], R0[k][1] + d[1], R0[k][2] + d[2]];
const ZERO_ADD = { pelvisPos: R0.pelvisPos, wpnPos: R0.wpnPos, pelvisRot: [0, 0, 0], lowSpineRot: [0, 0, 0], upChestRot: [0, 0, 0], headRot: [0, 0, 0], shL: [0, 0, 0], shR: [0, 0, 0], elL: 0, elR: 0 };
const DUCK = {
  pelvisPos: dPos("pelvisPos", [0, -0.045, -0.015]), pelvisRot: [0.03, 0, 0], lowSpineRot: [0.04, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.34, 0.12, 0.06],
  shL: [-0.12, 0, 0.12], shR: [-0.12, 0, -0.12], elL: -0.25, elR: -0.25, wpnPos: dPos("wpnPos", [0, 0.045, -0.03]),
};
const flinchFire = {
  name: "flinch_fire", label: "Thụp đầu tránh đạn bắn tới (cộng thêm)", kind: "additive", loop: false, dur: 0.75, mask: null,
  events: [{ u: 0.02, name: "flinch" }],
  keys: [
    { u: 0, pose: ZERO_ADD },
    { u: 0.19, pose: DUCK },
    { u: 0.5, ease: "hold", pose: DUCK },
    { u: 1, ease: "inOut", pose: ZERO_ADD },
  ],
};
// one round cracking past (ADDITIVE, 0.25 s, on its own event): the head snaps down and away, the shoulders jerk up
const JOLT = { pelvisPos: dPos("pelvisPos", [0, -0.012, 0]), upChestRot: [0.05, 0.04, 0], headRot: [0.16, -0.1, 0.05], shL: [-0.06, 0, 0.06], shR: [-0.06, 0, -0.06] };
const flinchJolt = {
  name: "flinch_jolt", label: "Giật mình khi một viên đạn bay sát (cộng thêm)", kind: "additive", loop: false, dur: 0.25, mask: null,
  events: [{ u: 0.02, name: "flinch" }],
  keys: [
    { u: 0, pose: ZERO_ADD },
    { u: 0.16, ease: "out", pose: JOLT },
    { u: 1, ease: "inOut", pose: ZERO_ADD },
  ],
};

export const FIREFIGHT_CLIPS = [...AIM_SET, runToCover, coverArrive, coverCrouch, coverPop, rollToCover, flinchFire, flinchJolt];
