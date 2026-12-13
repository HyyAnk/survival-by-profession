// Wave 2 of the H3 move list: firearm handling — long gun stances, pump / reload / dry fire, the pistol set, the long gun
// as a club. Hand-keyed for this rig. Roadmap rows 18, 19, 20, 22.
//
// Conventions as human.js / combat2.js (shoulder x < 0 = arm forward / up, z = spread, left +; elbow < 0 = bent; spine
// x > 0 = bend forward, y > 0 = turn to its left). Chest space: +x its left, +y up, +z forward; shoulders at (±0.15,
// 0.22, 0), the head's centre at (0, 0.5, 0), radius ~0.2. The weapon frame (`wpnPos` / `wpnRot`, chest space) is the
// long gun's pistol grip (+z = barrel) or, for the pistol, the right hand itself (motion-track WEAPONS).
//
// How a support hand WORKS the gun (pump, magazine, shells, charging handle): the core puts that hand on one fixed
// grip (`suppK` 1). For the work the clip lets go (`suppK` -> 0) at a pose where its own keyed arm IS that grip (solved
// here, at load, with the core's arm IK — so letting go shows nothing), keys the hand along the gun, and takes the grip
// again. The gun parts follow the hand by `prop` tags (motion-props.js: `pump`, `charge`, `mag:L`, `shell:L`, `pmag:L`,
// `prack`, `holster`). A keyed hand is placed for the clip's own gun: under a strong `motion.aim` correction it can sit a
// little off the gun — work the gun between aims (the pump after the shot, as the aim window fades).
//
// Full-body clips with keyed hands on a gun (reload_kneel, gun_club_down) key the arms 0.06 s AHEAD of the gun: the
// core's follow-through lets the arms trail by that much (motion-track preIKPose), the weapon frame does not.
//
// The long gun as a club (`butt_strike`, `gun_club_down`, `muzzle_shove`): family "longgun", the blow lands by its keyed
// pose (`strike.reach: false` — the gun is placed by the weapon frame, a reach would pull the hand off it); `range` puts
// the striking end (`strike.end`: "butt" | "muzzle") on the target point. A stage gives such an actor `carry: false` and
// holds its stance in `upper` (so a blow can let go of it — see the wave-2 stage).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig, fkPose } from "../motion-ik.js";
import { defineClip, sampleClip } from "../motion.js";
import { HUMAN_CLIPS, HUMAN_STAND as STAND } from "./human.js";
import { ACTING_CLIPS } from "./acting.js";
import { LEG } from "./combat.js";
import { GUN_PARTS, MAG_GRIP, SHELL_GRIP } from "../motion-props.js";

const D = dimsForRig("d");
const DEBUG = !!(globalThis.process && globalThis.process.env && globalThis.process.env.H3_FIREARM_DEBUG);
let DEBUG_AT = "";
const at_ = (label) => (DEBUG_AT = label);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const r3 = (x) => Math.round(x * 1000) / 1000;
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const Qe = (e) => new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2], "XYZ"));
const Eq = (q) => (_e.setFromQuaternion(q, "XYZ"), [r3(_e.x), r3(_e.y), r3(_e.z)]);
const rx = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
const ry = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
const spec = (list, n) => list.find((c) => c.name === n);

// --- the stances this file builds on (human.js / acting.js specs, read, not changed)
const UPPER_KEYS = ["lowSpineRot", "upChestRot", "headRot", "shL", "elL", "shR", "elR", "wristL", "wristR", "wpnPos", "wpnRot", "wpnK", "suppK"];
const upperOf = (p) => Object.fromEntries(UPPER_KEYS.filter((k) => p[k] != null).map((k) => [k, p[k]]));
const LG_AIM = upperOf(spec(HUMAN_CLIPS, "longgun_aim").base);
const LG_READY = upperOf(spec(HUMAN_CLIPS, "longgun_ready").base);
const P_AIM = upperOf(spec(HUMAN_CLIPS, "pistol_aim").base);
const P_REST = upperOf(spec(HUMAN_CLIPS, "pistol_draw").base);
const KNEEL = spec(ACTING_CLIPS, "kneel").base;
const KNEEL_LEGS = { ...Object.fromEntries(["pelvisPos", "pelvisRot", "hipL", "kneeL", "ankleL", "hipR", "kneeR", "ankleR"].map((k) => [k, KNEEL[k]])), kneeR: 1.4, ankleR: 0.55 }; // (the back foot: shin flatter, toes tucked onto the ground)
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const KNEEL_FEET = { L: [[0, 1]], R: [] };

// --- the guns' grips (= motion-track WEAPONS; copied so this file does not import the track compiler)
const HAND_ON_WPN = rx(-Math.PI / 2);
const LG = { gripR: [0, -0.045, -0.075], gripL: GUN_PARTS.gripL, handL: HAND_ON_WPN.clone().multiply(ry(1.15)), butt: [0, -0.01, -0.3], muzzle: [0, 0.034, 0.64] };
const PI = { gripL: [0.052, -0.03, -0.012], handL: HAND_ON_WPN.clone().multiply(ry(0.5)) };

/** The wrist at `hand` (chest space), the elbow toward `pole` -> { shX, elX } (the Euler triplet nearest `ref`). */
function armTo(side, hand, pole, ref = side === "L" ? [0.05, 0, 0.12] : [0.05, 0, -0.12]) {
  const sh = side === "L" ? D.shL : D.shR;
  if (DEBUG && sh.distanceTo(V(hand)) > D.arm1 + D.arm2 - 0.005) console.warn(`[firearms] ${side} hand out of reach by ${((sh.distanceTo(V(hand)) - D.arm1 - D.arm2) * 100).toFixed(1)} cm at ${hand.map((v) => v.toFixed(2))} (${DEBUG_AT})`);
  const s = solveArm(sh, V(hand), V(pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
/** The wrist that gives that arm the hand turn `handQ` (chest space). */
function wristFor(side, arm, handQ) {
  const fore = Qe(arm["sh" + side]).multiply(rx(arm["el" + side]));
  return Eq(fore.invert().multiply(handQ));
}
/** A frame whose +z is `z` and whose +y leans toward `yHint` -> quaternion. */
function frameQ(z, yHint = [0, 1, 0]) {
  const Z = V(z).normalize();
  const Y = V(yHint).addScaledVector(Z, -V(yHint).dot(Z)).normalize();
  const X = Y.clone().cross(Z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
}
/** The weapon frame that puts the gun's point `local` at `at` (chest space), barrel along `dir` -> { wpnPos, wpnRot }. */
function gunAt(at, local, dir, yHint) {
  const q = frameQ(dir, yHint);
  const p = V(at).sub(V(local).applyQuaternion(q));
  return { wpnPos: p.toArray().map(r3), wpnRot: Eq(q) };
}
const gunQ = (g) => Qe(g.wpnRot);
/** A point of the gun (weapon frame) in chest space. */
const onGun = (g, local) => V(local).applyQuaternion(gunQ(g)).add(V(g.wpnPos)).toArray();
/** The support (left) arm keyed exactly where the core's grip would put it: on `local` of the gun, turned `handQ`. */
function handOn(g, local, { pole = [0.7, -1, -0.2], handQ = LG.handL, side = "L" } = {}) {
  const arm = armTo(side, onGun(g, local), pole);
  return { ...arm, ["wrist" + side]: wristFor(side, arm, gunQ(g).multiply(handQ)) };
}
/** The support arm at a point of the chest (a pouch, a fending palm), its hand turned `handQ` (chest space) or left as it is. */
function handAt(at, pole = [0.7, -1, -0.2], handQ = null, side = "L") {
  const arm = armTo(side, at, pole);
  return handQ ? { ...arm, ["wrist" + side]: wristFor(side, arm, handQ) } : arm;
}
const along = (p, dz) => [p[0], p[1], p[2] + dz];
const add3 = (a, b) => a.map((v, i) => r3(v + b[i]));

// key the arm channels of a full-body clip `lag` s ahead (the core's follow-through: arms trail the body by 0.06 s)
const ARM_CH = ["shL", "elL", "wristL", "shR", "elR", "wristR"];
const LAG = 0.06;
function armsAhead(keys, dur) {
  const d = LAG / dur;
  const out = [];
  for (const k of keys) {
    const arms = Object.fromEntries(Object.entries(k.pose).filter(([c]) => ARM_CH.includes(c)));
    const rest = Object.fromEntries(Object.entries(k.pose).filter(([c]) => !ARM_CH.includes(c)));
    if (Object.keys(rest).length) out.push({ ...k, pose: rest });
    if (Object.keys(arms).length) out.push({ ...k, u: k.u === 0 || k.u === 1 ? k.u : Math.max(0.005, k.u - d), pose: arms });
  }
  return out;
}

// =====================================================================================================================
// Row 18 — long gun stances: kneeling aim, aim down / up (the aim layer alone pivots the gun about the eye and tips the
// stock into the face for a steep target: these lean the whole chest — head and gun ride on it, the cheek weld is kept),
// the patrol carry (high ready: muzzle up across the chest — an upper clip that rides over any gait)
// =====================================================================================================================
const BUTT_AIM = onGun(LG_AIM, LG.butt); // the shoulder pocket of the aim (chest space)

// kneeling aim: the right knee down, the left foot planted forward, the body tipped a little over the front knee (in the
// pelvis — the chest keeps longgun_aim's turn, so an upper `longgun_aim` / the aim layer lie over it unchanged)
// cheek weld (as longgun_aim): the head is fixed on the chest (it only turns about its own centre), so the chest leans
// forward and a little over the gun side, the gun comes up under the cheek (the stock 0-1 cm off the head sphere, never
// through) and the face tips down the sights (firefight.js WELD_HEAD, kept by the aim's look). Each pose is baked for
// its own target (the keyed gun points at it from the keyed chest): kneeling level, down at ~20 deg, up at ~37 deg.
const WELD_KNEEL = { lowSpineRot: [0.08, -0.12, 0], upChestRot: [0.14, -0.2, 0.1], headRot: [0.08, 0.011, 0.394], wpnPos: [-0.073, 0.33, 0.222], wpnRot: [-0.363, 0.311, 0.002] };
const AIM_KNEEL = { ...STAND, ...LG_AIM, ...KNEEL_LEGS, pelvisRot: [0.16, 0.05, 0], ...WELD_KNEEL };
const WELD = AIM_KNEEL; // (the sway keys below)
const longgunAimKneel = {
  name: "longgun_aim_kneel", label: "Quỳ một gối ngắm súng dài", kind: "pose", dur: 3.6, base: AIM_KNEEL, contacts: KNEEL_FEET,
  expr: "focused", hands: { L: "grip", R: "trigger" },
  keys: [
    { u: 0, pose: { pelvisPos: KNEEL.pelvisPos, wpnPos: WELD.wpnPos } },
    { u: 0.45, pose: { pelvisPos: add3(KNEEL.pelvisPos, [0, 0.004, 0]), wpnPos: add3(WELD.wpnPos, [0, -0.001, 0]) } },
  ],
};
// (aim down: the chest bent forward 0.7 rad over the hips; aim up: leaned back 0.42 rad — legs are the gait's)
const AIM_DOWN = { ...LG_AIM, lowSpineRot: [0.36, -0.12, 0], upChestRot: [0.34, -0.2, 0.1], headRot: [0.364, -0.039, 0.317], wpnPos: [-0.054, 0.31, 0.217], wpnRot: [-0.116, 0.33, -0.106] };
const AIM_UP = { ...LG_AIM, lowSpineRot: [-0.22, -0.12, 0], upChestRot: [-0.2, -0.2, 0.1], headRot: [0.125, -0.008, 0.382], wpnPos: [-0.063, 0.36, 0.251], wpnRot: [-0.346, 0.314, 0.035] };
const aimPose = (name, label, P) => ({
  name, label, kind: "pose", dur: 3.3, mask: "upper", base: { ...STAND, ...P }, expr: "focused", hands: { L: "grip", R: "trigger" },
  keys: [{ u: 0, pose: { wpnPos: P.wpnPos } }, { u: 0.5, pose: { wpnPos: add3(P.wpnPos, [0, -0.002, -0.001]) } }],
});
const longgunAimDown = aimPose("longgun_aim_down", "Ngắm súng dài chúc xuống (mục tiêu dưới thấp)", AIM_DOWN);
const longgunAimUp = aimPose("longgun_aim_up", "Ngắm súng dài lên cao", AIM_UP);

// patrol: high ready — the gun across the chest, muzzle up past the left shoulder and well in front of the face
at_("PATROL_GUN");
const PATROL_GUN = gunAt([-0.08, -0.04, 0.27], [0, 0, 0], [0.42, 0.78, 0.46], [0, 0.2, 1]);
const PATROL = {
  lowSpineRot: [0.05, -0.04, 0], upChestRot: [0.06, -0.08, 0], headRot: [-0.06, 0.08, 0],
  ...PATROL_GUN, wpnK: 1, suppK: 1,
  ...handOn(PATROL_GUN, LG.gripL), ...armTo("R", onGun(PATROL_GUN, LG.gripR), [-0.8, -1, -0.3]),
};
const longgunPatrol = {
  name: "longgun_patrol", label: "Đi tuần, súng dài cầm chéo ngực (nòng chếch lên)", kind: "pose", dur: 3.4, mask: "upper", base: { ...STAND, ...PATROL },
  expr: "focused", hands: { L: "grip", R: "trigger" },
  keys: [
    { u: 0, pose: { wpnPos: PATROL.wpnPos, headRot: [-0.06, 0.08, 0] } },
    { u: 0.35, pose: { wpnPos: add3(PATROL.wpnPos, [0, 0.004, 0]), headRot: [-0.05, 0.3, 0] } },
    { u: 0.7, pose: { wpnPos: add3(PATROL.wpnPos, [0, -0.002, 0.002]), headRot: [-0.06, -0.18, 0] } },
  ],
};

// =====================================================================================================================
// Row 19 — working the gun: pump, reloads (rifle magazine standing / kneeling, shotgun shells), the empty click
// =====================================================================================================================
// pump (after a shot): the support hand racks the fore-end back and forward, the gun dips a little off the cheek.
// The work is done on the SQUARED aim (`SQ_AIM` = longgun_aim as the aim layer leaves it for a target straight ahead,
// measured with evalTrack): under a running `motion.aim` the core then has almost nothing left to turn, so the keyed
// hand stays on the slide whether the shooter still aims or not (on the bladed stance it was 13 cm off under an aim).
const SQ_AIM = { ...LG_AIM, lowSpineRot: [0.11, 0.035, -0.015], upChestRot: [0.123, -0.082, 0.065], headRot: [0.169, -0.205, 0.403], wpnPos: [-0.106, 0.337, 0.218], wpnRot: [-0.277, 0.087, -0.028] };
at_("DIP");
const DIP = { ...SQ_AIM, wpnPos: add3(SQ_AIM.wpnPos, [0, -0.016, -0.012]) };
const MID = { ...SQ_AIM, wpnPos: add3(SQ_AIM.wpnPos, [0, -0.006, -0.004]) };
const ON_AIM = handOn(LG_AIM, LG.gripL), ON_SQ = handOn(SQ_AIM, LG.gripL);
const shotgunPump = {
  name: "shotgun_pump", label: "Lên đạn shotgun (kéo bơm)", kind: "oneshot", dur: 0.55, mask: "upper", base: { ...STAND, ...LG_AIM, ...ON_AIM }, then: "longgun_aim",
  previewFrom: "longgun_aim", expr: "focused", hands: { L: "grip", R: "trigger" }, prop: [[0.04, "pump"], [0.86, null]],
  events: [{ u: 0.36, name: "pump_back" }, { u: 0.6, name: "pump_fwd" }],
  keys: [
    { u: 0, pose: { ...LG_AIM, ...ON_AIM } },
    { u: 0.14, ease: "inOut", pose: { ...SQ_AIM, ...ON_SQ, suppK: 1 } },
    { u: 0.2, ease: "inOut", pose: { suppK: 0 } },
    { u: 0.36, ease: "out", pose: { wpnPos: DIP.wpnPos, upChestRot: add3(SQ_AIM.upChestRot, [0.015, 0, 0]), headRot: add3(SQ_AIM.headRot, [-0.04, 0, 0]), ...handOn(DIP, along(LG.gripL, -GUN_PARTS.fore.travel + 0.005)) } },
    { u: 0.43, pose: { ...handOn(DIP, along(LG.gripL, -GUN_PARTS.fore.travel + 0.002)) } },
    { u: 0.6, ease: "in", pose: { wpnPos: MID.wpnPos, ...handOn(MID, LG.gripL) } },
    { u: 0.68, ease: "inOut", pose: { suppK: 0 } },
    { u: 0.8, ease: "inOut", pose: { ...SQ_AIM, ...ON_SQ, suppK: 1 } },
    { u: 1, ease: "inOut", pose: { ...LG_AIM, ...ON_AIM } },
  ],
};

// the gun held in to work on it: stock under the right arm, muzzle forward-down and a little left, turned on its side
at_("WORK");
const WORK = gunAt([-0.19, 0.06, -0.1], LG.butt, [0.42, -0.3, 0.86], [-0.35, 1, 0.2]);
const WORK_UP = { lowSpineRot: [0.08, -0.04, 0], upChestRot: [0.1, -0.08, 0], headRot: [0.42, 0.12, -0.04] };
const WORK_R = armTo("R", onGun(WORK, LG.gripR), [-0.8, -1, -0.4]);
const POUCH_LS = [0.16, -0.27, 0.13]; // a pouch on the belt, left front of the hip (chest space)
// (on one knee the left thigh runs forward at belt height: the pouch hand stays above and behind it)
const POUCH_LK = [0.22, -0.11, 0.0];
const ON_WORK = handOn(WORK, LG.gripL);
// shotgun shells: the gun pulled in against the body, muzzle lower, rolled on its right side so the loading port
// (under the receiver) faces out to the left, where the left hand feeds it
at_("WORK_SH");
const WORK_SH = gunAt([-0.24, 0.13, -0.08], LG.butt, [0.55, -0.66, 0.52], [-0.85, 0.45, 0.15]);
const WORK_SH_UP = { lowSpineRot: [0.1, -0.06, 0], upChestRot: [0.12, -0.12, 0], headRot: [0.5, 0.2, -0.04] };
const WORK_SH_R = armTo("R", onGun(WORK_SH, LG.gripR), [-0.8, -1, -0.4]);
const ON_WORK_SH = handOn(WORK_SH, LG.gripL);
// (on one knee the muzzle stays higher, over the raised left knee)
const WORK_SH_K = gunAt([-0.24, 0.12, -0.08], LG.butt, [0.42, -0.1, 0.9], [-0.85, 0.45, 0.15]);
const WORK_SHK = { g: WORK_SH_K, on: handOn(WORK_SH_K, LG.gripL), r: armTo("R", onGun(WORK_SH_K, LG.gripR), [-0.8, -1, -0.4]) };
/** The keys of a reload on the gun held `WORK`; `kind` "mag" (rifle) | "shells" (shotgun). From u 0 at READY. */
const WORK_SHS = { g: WORK_SH, on: ON_WORK_SH, r: WORK_SH_R };
const WORK_MS = { g: WORK, on: ON_WORK, r: WORK_R };
// on one knee: the gun higher and less across the body, so the muzzle stays over the raised left knee, not on it
at_("WORK_K");
const WORK_K = gunAt([-0.19, 0.08, -0.08], LG.butt, [0.28, -0.02, 0.96], [-0.35, 1, 0.2]);
const WORK_MK = { g: WORK_K, on: handOn(WORK_K, LG.gripL), r: armTo("R", onGun(WORK_K, LG.gripR), [-0.8, -1, -0.4]) };
function reloadKeys(kind, kneel = false) {
  const SH = kneel ? WORK_SHK : WORK_SHS, MG = kneel ? WORK_MK : WORK_MS;
  const POUCH_L = kneel ? POUCH_LK : POUCH_LS;
  const Wk = kind === "shells" ? SH.g : MG.g, ON_W = kind === "shells" ? SH.on : MG.on;
  const R_W = kind === "shells" ? SH.r : MG.r, UP_W = kind === "shells" ? WORK_SH_UP : WORK_UP;
  const P = [];
  // (every key of the work holds the gun + body where it is: a key without them would ease back toward the base)
  const HOLD = { wpnPos: Wk.wpnPos, wpnRot: Wk.wpnRot, ...UP_W, ...R_W, wpnK: 1 };
  const k = (u, pose, ease) => P.push({ u, ...(ease ? { ease } : {}), pose: u > 0.05 && u < 0.97 ? { ...HOLD, ...pose } : pose });
  k(0, { ...LG_READY, ...handOn(LG_READY, LG.gripL) });
  k(0.1, { ...Wk, ...UP_W, ...R_W, wpnK: 1, ...ON_W, suppK: 1 }, "inOut");
  k(0.14, { suppK: 1 }, "linear");
  k(0.19, { suppK: 0, ...ON_W }, "inOut");
  if (kind === "mag") {
    const magAt = MAG_GRIP.at;
    k(0.27, handOn(Wk, along(magAt, 0.0), { pole: [0.9, -1, 0] }), "inOut"); // the hand to the magazine
    k(0.34, handOn(Wk, add3(magAt, [0, -0.06, -0.01]), { pole: [0.9, -1, 0] }), "out"); // pulled out
    if (kneel) k(0.4, handAt(add3(POUCH_L, [-0.04, 0.07, 0.1]), [1, -0.3, -0.4], gunQ(Wk).multiply(LG.handL))); // (over the raised thigh)
    k(0.46, handAt(POUCH_L, [1, -0.3, -0.4], gunQ(Wk).multiply(LG.handL)), "inOut"); // stowed, the new one drawn
    k(0.52, handAt(add3(POUCH_L, [0, 0.03, 0]), [1, -0.3, -0.4], gunQ(Wk).multiply(LG.handL)));
    k(0.63, handOn(Wk, add3(magAt, [0, -0.06, -0.01]), { pole: [0.9, -1, 0] }), "inOut"); // to the well
    k(0.69, handOn(Wk, magAt, { pole: [0.9, -1, 0] }), "in"); // seated (a slap)
    // over the top to the charging handle, back, let go
    const b = GUN_PARTS.bolt.pos;
    // (the hand comes over the left of the receiver, the elbow out and down, the fist closing on the handle; pole and turn
    // searched so the shoulder and wrist go there from the seated magazine and back to the fore-end with the least turn,
    // <= 32 deg each way — an elbow straight up turned the shoulder ~140-175 deg in 3-5 frames)
    const OVER = { pole: [1.28, -0.33, -0.6], handQ: HAND_ON_WPN.clone().multiply(rx(1.26)).multiply(ry(1.24)).multiply(new THREE.Quaternion().setFromAxisAngle(V([0, 0, 1]), -1.5)) };
    // the wrist where the fist (motion-track GRIP, mirrored) sits 1.5 cm over the handle, at the handle's z + 4 cm (what
    // motion-props' `charge` reads off the wrist)
    const FIST = V([-0.012, -0.071, 0]).applyQuaternion(OVER.handQ);
    const WR = [r3(b[0] - FIST.x), r3(b[1] + 0.015 - FIST.y), r3(b[2] + 0.04)];
    k(0.77, handOn(Wk, add3(WR, [0.005, 0.015, 0]), OVER), "inOut");
    k(0.8, handOn(Wk, WR, OVER));
    k(0.84, handOn(Wk, add3(WR, [0, 0, -GUN_PARTS.bolt.travel]), OVER), "out"); // (back, and off it: 4 frames to the fore-end)
  } else {
    // three shells: belt -> port, thumbed in
    const at = SHELL_GRIP.at;
    const T = [0.32, 0.49, 0.66];
    for (const t of T) {
      k(t - 0.07, handAt(POUCH_L, [1, -0.3, -0.4], gunQ(Wk).multiply(LG.handL)), "inOut");
      k(t + 0.01, handOn(Wk, add3(at, [0, -0.05, -0.02]), { pole: [0.9, -1, 0] }), "inOut");
      k(t + 0.04, handOn(Wk, add3(at, [0, 0, 0.03]), { pole: [0.9, -1, 0] }), "in");
    }
    // back on the fore-end and one pump
    k(0.76, { ...ON_W }, "inOut");
    k(0.8, handOn(Wk, along(LG.gripL, -GUN_PARTS.fore.travel + 0.005)), "out");
    k(0.85, { ...ON_W }, "in");
  }
  k(0.9, { ...ON_W, suppK: 0 }, "inOut");
  k(0.94, { suppK: 1 }, "inOut");
  k(1, { ...LG_READY, ...handOn(LG_READY, LG.gripL) }, "inOut");
  return P;
}
const MAG_TAGS = [[0.32, "mag:L"], [0.69, null], [0.785, "charge"], [0.85, null]];
const SHELL_TAGS = [[0.25, "shell:L"], [0.36, null], [0.42, "shell:L"], [0.53, null], [0.59, "shell:L"], [0.7, null], [0.77, "pump"], [0.88, null]];
const RELOAD_EVENTS = [{ u: 0.32, name: "mag_out" }, { u: 0.69, name: "mag_in" }, { u: 0.84, name: "charge" }];
const SHELL_EVENTS = [{ u: 0.36, name: "shell_in" }, { u: 0.53, name: "shell_in" }, { u: 0.7, name: "shell_in" }, { u: 0.8, name: "pump_back" }, { u: 0.85, name: "pump_fwd" }];
const RELOAD_HANDS = [[0, { L: "grip", R: "trigger" }], [0.22, { L: "grab", R: "trigger" }], [0.9, { L: "grip", R: "trigger" }]];
at_("reload");
const reload = {
  name: "reload", label: "Thay băng đạn súng trường (đứng)", kind: "oneshot", dur: 2.3, mask: "upper", base: { ...STAND, ...LG_READY }, then: "longgun_ready",
  previewFrom: "longgun_ready", expr: [[0, "focused"]], hands: RELOAD_HANDS, prop: MAG_TAGS, events: RELOAD_EVENTS, keys: reloadKeys("mag"),
};
at_("reloadShells");
const reloadShells = {
  name: "reload_shells", label: "Nạp đạn shotgun từng viên (đứng)", kind: "oneshot", dur: 2.8, mask: "upper", base: { ...STAND, ...LG_READY }, then: "longgun_ready",
  previewFrom: "longgun_ready", expr: [[0, "focused"]], hands: [[0, { L: "grip", R: "trigger" }], [0.22, { L: "pinch", R: "trigger" }], [0.74, { L: "grip", R: "trigger" }]],
  prop: SHELL_TAGS, events: SHELL_EVENTS, keys: reloadKeys("shells"),
};
// kneeling: the same hands (keyed 0.06 s ahead), on the kneel; the body bows a little more over the work
const kneelReload = (name, label, kind, dur, extra) => ({
  name, label, kind: "oneshot", dur, base: { ...STAND, ...LG_READY, ...KNEEL_LEGS, pelvisRot: [0.16, 0.05, 0] }, contacts: KNEEL_FEET, then: "longgun_aim_kneel",
  previewFrom: "longgun_aim_kneel", ...extra,
  keys: [
    ...armsAhead(reloadKeys(kind, true), dur),
    { u: 0, pose: { ...KNEEL_LEGS, pelvisRot: [0.16, 0.05, 0] } },
    { u: 0.12, pose: { pelvisPos: add3(KNEEL.pelvisPos, [0, -0.01, 0]), pelvisRot: [0.22, 0.05, 0] } },
    { u: 0.9, pose: { pelvisPos: add3(KNEEL.pelvisPos, [0, -0.01, 0]), pelvisRot: [0.22, 0.05, 0] } },
    { u: 1, pose: { pelvisPos: KNEEL.pelvisPos, pelvisRot: [0.16, 0.05, 0] } },
  ],
});
at_("reloadKneel");
const reloadKneel = kneelReload("reload_kneel", "Thay băng đạn (quỳ một gối)", "mag", 2.3, { expr: [[0, "focused"]], hands: RELOAD_HANDS, prop: MAG_TAGS, events: RELOAD_EVENTS });
const reloadShellsKneel = kneelReload("reload_shells_kneel", "Nạp đạn shotgun (quỳ một gối)", "shells", 2.8, {
  expr: [[0, "focused"]], hands: reloadShells.hands, prop: SHELL_TAGS, events: SHELL_EVENTS,
});

// the empty click: the trigger goes, nothing happens — a beat — the gun comes off the cheek and he looks at it
at_("LOOK_GUN");
const LOOK_GUN = { ...gunAt([-0.15, 0.14, -0.04], LG.butt, [0.35, -0.3, 0.9], [-0.25, 1, 0]), lowSpineRot: [0.08, -0.1, 0], upChestRot: [0.1, -0.16, 0], headRot: [0.38, 0.16, -0.08] };
const LOOK_HOLD = { wpnPos: LOOK_GUN.wpnPos, wpnRot: LOOK_GUN.wpnRot, lowSpineRot: LOOK_GUN.lowSpineRot, upChestRot: LOOK_GUN.upChestRot };
const ON_LOOK = handOn(LOOK_GUN, LG.gripL);
const DF = 1.5, df = (sec) => sec / DF;
const dryFire = {
  name: "dry_fire", label: "Bóp cò — hết đạn (click), vỗ băng đạn, nghiêng đầu kiểm tra", kind: "oneshot", dur: DF, mask: "upper", base: { ...STAND, ...LG_AIM },
  previewFrom: "longgun_aim", expr: [[0, "focused"], [df(0.15), "surprised"], [df(0.8), "grim"]],
  hands: [[0, { L: "grip", R: "trigger" }], [df(0.44), { L: "flat", R: "trigger" }], [df(0.82), { L: "grip", R: "trigger" }]],
  events: [{ u: df(0.1), name: "dry_click" }, { u: df(0.62), name: "mag_tap" }],
  keys: [
    { u: 0, pose: { ...LG_AIM } },
    { u: df(0.1), ease: "linear", pose: { wpnRot: add3(LG_AIM.wpnRot, [0.008, 0, 0]) } }, // (the trigger: the muzzle barely moves — no round)
    { u: df(0.28), pose: { ...LG_AIM, headRot: add3(LG_AIM.headRot, [-0.06, 0, 0]) } }, // a beat: still on target
    { u: df(0.44), ease: "inOut", pose: { ...LOOK_GUN, ...ON_LOOK, suppK: 1 } }, // down off the shoulder, in to the body
    { u: df(0.48), pose: { ...LOOK_HOLD, suppK: 0, ...ON_LOOK } },
    // the tap: the support hand under the magazine and a slap up into the well
    { u: df(0.56), ease: "inOut", pose: { ...LOOK_HOLD, ...handOn(LOOK_GUN, add3(MAG_GRIP.at, [0, -0.06, 0]), { pole: [0.9, -1, 0] }), headRot: [0.42, 0.08, -0.04] } },
    { u: df(0.62), ease: "in", pose: { ...LOOK_HOLD, ...handOn(LOOK_GUN, add3(MAG_GRIP.at, [0, 0.005, 0]), { pole: [0.9, -1, 0] }), wpnPos: add3(LOOK_GUN.wpnPos, [0, 0.006, 0]) } },
    { u: df(0.68), pose: { ...LOOK_HOLD, ...handOn(LOOK_GUN, add3(MAG_GRIP.at, [0, -0.01, 0]), { pole: [0.9, -1, 0] }) } },
    { u: df(0.84), ease: "inOut", pose: { ...LOOK_HOLD, suppK: 0, ...ON_LOOK } },
    { u: df(0.92), pose: { ...LOOK_HOLD, suppK: 1, ...ON_LOOK } },
    // the check: the head tips over to the port (right side of the receiver) and looks in
    { u: df(1.08), ease: "inOut", pose: { ...LOOK_HOLD, wpnRot: add3(LOOK_GUN.wpnRot, [0, 0, -0.25]), headRot: [0.5, 0.3, -0.3] } },
    { u: 1, pose: { ...LOOK_HOLD, wpnRot: add3(LOOK_GUN.wpnRot, [0, 0, -0.25]), headRot: [0.52, 0.24, -0.3] } },
  ],
};

// =====================================================================================================================
// Row 20 — the pistol: two-hand Weaver, point blank, holster (+ reload, the empty click, a draw after a holster)
// The pistol's weapon frame is the right hand (gripR = 0): `wpnPos` = where the gun hand is.
// =====================================================================================================================
// Weaver: bladed (the chest turned 0.34 to its right), the gun arm nearly straight, the support elbow bent down and pulling
// back. (pistol_aim is the square, isosceles stance.) The gun points straight ahead of the body below.
at_("WV_TURN");
const WV_TURN = -0.34;
const WV_GUN = { wpnPos: V([-0.03, 0.44, 0.43]).applyQuaternion(ry(-WV_TURN)).toArray().map(r3), wpnRot: [0, r3(-WV_TURN), 0] };
const WEAVER = {
  lowSpineRot: [0.05, 0, 0], upChestRot: [0.07, WV_TURN, 0], headRot: [-0.02, -WV_TURN + 0.04, -0.06], ...WV_GUN, wpnK: 1, suppK: 1,
  ...armTo("R", WV_GUN.wpnPos, [-0.3, -1, 0.2]), ...armTo("L", onGun(WV_GUN, PI.gripL), [1, -0.9, -0.2]),
};
const pistolAim2 = {
  name: "pistol_aim2", label: "Ngắm súng ngắn hai tay kiểu Weaver (người nghiêng)", kind: "pose", dur: 3.1, mask: "upper", base: { ...STAND, ...WEAVER },
  expr: "focused", hands: { L: "cup", R: "trigger" },
  keys: [
    { u: 0, pose: { wpnPos: WEAVER.wpnPos } },
    { u: 0.35, pose: { wpnPos: add3(WEAVER.wpnPos, [-0.002, 0.003, -0.001]) } },
    { u: 0.7, pose: { wpnPos: add3(WEAVER.wpnPos, [0.002, -0.002, 0.001]) } },
  ],
};
// point blank: the gun hand tucked at the right of the chest, the muzzle up at a head half a metre away, the other arm out
// straight, palm flat on the one that comes (a `hold` contact puts it on that body); the head pulled back and away
at_("PB_GUN");
const PB_GUN = gunAt([-0.15, 0.04, 0.24], [0, 0, 0], [0.12, 0.42, 0.9]);
const POINT_BLANK = {
  lowSpineRot: [-0.02, 0.04, 0], upChestRot: [-0.06, 0.1, 0], headRot: [-0.2, -0.24, 0.06], ...PB_GUN, wpnK: 1, suppK: 0,
  ...armTo("R", PB_GUN.wpnPos, [-1, -0.6, -0.6]), ...handAt([0.1, 0.3, 0.46], [1, -1, 0], frameQ([0, 0.3, 1], [-1, 0, 0])),
};
const pistolPointBlank = {
  name: "pistol_point_blank", label: "Bắn súng ngắn sát người (tay kia đẩy ra)", kind: "pose", dur: 2.4, mask: "upper", base: { ...STAND, ...POINT_BLANK },
  expr: "grim", hands: { L: "flat", R: "trigger" },
  keys: [
    { u: 0, pose: { wpnPos: POINT_BLANK.wpnPos, headRot: POINT_BLANK.headRot } },
    { u: 0.5, pose: { wpnPos: add3(POINT_BLANK.wpnPos, [0, 0.004, 0.003]), headRot: add3(POINT_BLANK.headRot, [-0.03, -0.03, 0]) } },
  ],
};
// holster: the draw backwards — the support hand lets go, the gun comes in to the chest, down into the holster (`holster`
// tag from 0.6: motion-props puts the pistol on the hip), the hand lets go of it and the arms hang
at_("P_CHEST");
const P_CHEST = { shR: [-0.4, 0.4, -0.1], elR: -1.7, wpnPos: [-0.06, 0.12, 0.2], wpnRot: [0.3, 0, 0] };
const P_HIP = { shR: [0.5, 0, -0.25], elR: -1.25, wpnPos: [-0.2, -0.22, 0.0], wpnRot: [1.45, 0, 0] };
const holster = {
  name: "holster", label: "Cất súng ngắn vào bao", kind: "oneshot", dur: 0.9, mask: "upper", base: { ...STAND, ...P_AIM }, previewFrom: "pistol_aim",
  events: [{ u: 0.6, name: "holster" }], prop: [[0.6, "holster"]],
  expr: [[0, "focused"], [0.7, "calm"]], hands: [[0, { L: "cup", R: "trigger" }], [0.16, { L: "open", R: "trigger" }], [0.7, { L: "open", R: "open" }]],
  keys: [
    { u: 0, pose: { ...P_AIM } },
    { u: 0.14, ease: "inOut", pose: { suppK: 0 } },
    { u: 0.34, pose: { ...P_CHEST, upChestRot: [0.06, -0.04, 0], headRot: [0.02, -0.04, 0], shL: [-0.1, -0.2, 0.1], elL: -0.6 } },
    { u: 0.6, ease: "inOut", pose: { ...P_HIP, upChestRot: [0.05, -0.1, 0.03], headRot: [0.12, -0.16, 0] } },
    { u: 0.64, ease: "hold", pose: { wpnPos: P_HIP.wpnPos, wpnRot: P_HIP.wpnRot } },
    { u: 0.66, ease: "inOut", pose: { wpnK: 1 } },
    { u: 0.78, ease: "inOut", pose: { wpnK: 0 } },
    { u: 1, ease: "inOut", pose: { ...P_REST, lowSpineRot: [0.04, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.05, 0, 0] } },
  ],
};
// a draw after a holster: `pistol_draw` with the gun on the hip until the hand has it (a stage's segment `prop: "holster"`
// held it there; this one's tag takes over and lets go at the draw's own unholster moment)
const pdSpec = spec(HUMAN_CLIPS, "pistol_draw");
const pistolRedraw = { ...pdSpec, name: "pistol_redraw", label: "Rút lại súng ngắn (sau khi cất)", prop: [[0, "holster"], [0.33, "hand"]], events: [{ u: 0.33, name: "redraw" }, { u: 0.98, name: "aim_ready" }] };

// pistol reload: the gun in close and up, the support hand to the belt for a magazine, into the grip, a rack of the slide
at_("PR_GUN");
const PR_GUN = { wpnPos: [-0.05, 0.16, 0.3], wpnRot: [-0.42, 0.3, 0.35] };
const PR = { ...PR_GUN, ...armTo("R", PR_GUN.wpnPos, [-0.8, -1, -0.2]), upChestRot: [0.08, -0.05, 0], headRot: [0.32, 0.06, 0], wpnK: 1 };
const PISTOL_POUCH = [0.15, -0.3, 0.12];
const pistolReload = {
  name: "pistol_reload", label: "Thay băng đạn súng ngắn", kind: "oneshot", dur: 1.6, mask: "upper", base: { ...STAND, ...P_AIM }, then: "pistol_aim",
  previewFrom: "pistol_aim", expr: [[0, "focused"]], hands: [[0, { L: "cup", R: "trigger" }], [0.14, { L: "open", R: "trigger" }], [0.3, { L: "grab", R: "trigger" }], [0.86, { L: "cup", R: "trigger" }]],
  prop: [[0.33, "pmag:L"], [0.58, null], [0.66, "prack"], [0.74, null]],
  events: [{ u: 0.12, name: "mag_drop" }, { u: 0.58, name: "mag_in" }, { u: 0.74, name: "slide" }],
  keys: [
    { u: 0, pose: { ...P_AIM } },
    { u: 0.12, ease: "inOut", pose: { ...PR, suppK: 1, ...handOn(PR, PI.gripL, { handQ: PI.handL, pole: [1, -1, -0.2] }) } },
    { u: 0.16, ease: "inOut", pose: { ...PR, suppK: 0 } },
    { u: 0.33, ease: "inOut", pose: { ...PR, ...handAt(PISTOL_POUCH, [1, -0.3, -0.4]) } },
    { u: 0.48, ease: "inOut", pose: { ...PR, ...handOn(PR, [0, -0.2, -0.03], { handQ: PI.handL, pole: [1, -1, -0.2] }) } },
    { u: 0.58, ease: "in", pose: { ...PR, ...handOn(PR, [0, -0.13, -0.03], { handQ: PI.handL, pole: [1, -1, -0.2] }) } },
    { u: 0.64, ease: "inOut", pose: { ...PR, ...handOn(PR, [0.01, 0.07, -0.02], { handQ: HAND_ON_WPN.clone().multiply(rx(0.5)), pole: [0.6, 0.4, -0.5] }) } },
    { u: 0.72, ease: "out", pose: { ...PR, ...handOn(PR, [0.01, 0.07, -0.09], { handQ: HAND_ON_WPN.clone().multiply(rx(0.5)), pole: [0.6, 0.4, -0.5] }) } },
    { u: 0.82, ease: "inOut", pose: { ...PR, ...handOn(PR, PI.gripL, { handQ: PI.handL, pole: [1, -1, -0.2] }) } },
    { u: 0.86, ease: "inOut", pose: { ...PR, suppK: 1 } },
    { u: 1, ease: "out", pose: { ...P_AIM } },
  ],
};
// the empty click with the pistol: the trigger, nothing, the gun turned on its side to look at it
// the empty click with the pistol: the trigger, nothing — a palm slap on the base of the grip (tap), then the gun turned
// on its side and the head tipped to look at it
const PD_TAP_G = { wpnPos: [-0.05, 0.18, 0.32], wpnRot: [-0.12, 0.15, 0.08] };
const PD_TAP = { ...PD_TAP_G, ...armTo("R", PD_TAP_G.wpnPos, [-0.8, -1, -0.2]), upChestRot: [0.06, -0.04, 0], headRot: [0.24, 0.04, 0], wpnK: 1 };
const PD_LOOK_G = { wpnPos: [-0.06, 0.22, 0.36], wpnRot: [0.1, 0.35, 0.9] };
const PD_LOOK = { ...PD_LOOK_G, ...armTo("R", PD_LOOK_G.wpnPos, [-0.8, -1, -0.2]), upChestRot: [0.08, 0, 0], wpnK: 1 };
const PDF = 1.3, pdf = (sec) => sec / PDF, CUP = { handQ: PI.handL, pole: [1, -1, -0.2] };
const pistolDryFire = {
  name: "pistol_dry_fire", label: "Súng ngắn hết đạn (click), vỗ đáy báng, nhìn súng", kind: "oneshot", dur: PDF, mask: "upper", base: { ...STAND, ...P_AIM },
  previewFrom: "pistol_aim", expr: [[0, "focused"], [pdf(0.15), "surprised"], [pdf(0.8), "grim"]],
  hands: [[0, { L: "cup", R: "trigger" }], [pdf(0.46), { L: "flat", R: "trigger" }], [pdf(0.72), { L: "cup", R: "trigger" }]],
  events: [{ u: pdf(0.1), name: "dry_click" }, { u: pdf(0.6), name: "mag_tap" }],
  keys: [
    { u: 0, pose: { ...P_AIM } },
    { u: pdf(0.1), ease: "linear", pose: { wpnRot: [0.01, 0, 0] } },
    { u: pdf(0.28), pose: { ...P_AIM } },
    { u: pdf(0.42), ease: "inOut", pose: { ...PD_TAP, suppK: 1, ...handOn(PD_TAP, PI.gripL, CUP) } },
    { u: pdf(0.46), pose: { ...PD_TAP, suppK: 0, ...handOn(PD_TAP, PI.gripL, CUP) } },
    { u: pdf(0.54), ease: "inOut", pose: { ...PD_TAP, ...handOn(PD_TAP, [0, -0.135, -0.03], CUP) } }, // the palm under the base
    { u: pdf(0.6), ease: "in", pose: { ...PD_TAP, ...handOn(PD_TAP, [0, -0.093, -0.03], CUP), wpnPos: add3(PD_TAP.wpnPos, [0, 0.008, 0]) } }, // slap
    { u: pdf(0.66), pose: { ...PD_TAP, ...handOn(PD_TAP, [0, -0.105, -0.03], CUP) } },
    { u: pdf(0.9), ease: "inOut", pose: { ...PD_LOOK, ...handOn(PD_LOOK, PI.gripL, CUP), headRot: [0.34, -0.12, -0.26] } }, // turned on its side, head tipped
    { u: 1, pose: { ...PD_LOOK, ...handOn(PD_LOOK, PI.gripL, CUP), headRot: [0.36, -0.16, -0.28] } },
  ],
};

// =====================================================================================================================
// Row 22 — the long gun as a club (out of rounds, or one too close). Family "longgun".
// =====================================================================================================================
const STEP_ROOT = (len, u = 0.46) => [{ u: 0.08, z: 0 }, { u, z: len, ease: "inOut" }, { u: 1, z: len }];
const STEP_FEET = { L: [[0, 0.1], [0.42, 1]], R: [[0, 0.62], [0.86, 1]] };
const READY_FULL = { ...STAND, ...LG_READY, ...handOn(LG_READY, LG.gripL) };

// butt strike: from the ready the stock drops back by the right hip (muzzle forward-down), then the right hand drives
// the butt forward and UP into the face while the left pulls the barrel down and back — a vertical butt stroke
at_("BS_WIND");
const BS_WIND = gunAt([-0.24, -0.1, -0.05], LG.butt, [0.35, 0.3, 0.88], [0, 1, 0]); // stock back at the right hip, muzzle up and forward
at_("BS_MID");
const BS_MID = gunAt([-0.15, 0.16, 0.36], LG.butt, [0.92, 0.05, -0.2], [0, 1, 0]); // swung round level: the butt comes forward, the muzzle goes left
at_("BS_HIT");
const BS_HIT = gunAt([-0.06, 0.5, 0.58], LG.butt, [0.55, -0.42, -0.72], [0, 1, 0]); // butt leading at head height, muzzle low behind (~25 deg)
const BS_FOLLOW = gunAt([-0.03, 0.51, 0.61], LG.butt, [0.57, -0.47, -0.67], [0, 1, 0]);
const BS_BACK = gunAt([-0.2, 0.16, 0.26], LG.butt, [0.82, -0.52, 0.1], [0, 1, 0]); // back round low (the muzzle by the left hip)
const lgArms = (g, poleR = [-0.8, -1, -0.3], poleL = [0.8, -1, -0.2]) => ({ ...g, ...armTo("R", onGun(g, LG.gripR), poleR), ...handOn(g, LG.gripL, { pole: poleL }) });
const buttStrike = {
  name: "butt_strike", label: "Báng súng thúc vào đầu", kind: "oneshot", dur: 0.78, base: READY_FULL, previewFrom: "idle_alert",
  root: STEP_ROOT(0.22), contacts: STEP_FEET,
  strike: { u: 0.5, limb: "handR", reach: false, end: "butt" }, range: 0.98, level: "high", family: "longgun", blow: "butt", weapon: true, stepMin: -2.5,
  events: [{ u: 0.28, name: "windup" }, { u: 0.5, name: "strike" }, { u: 0.74, name: "recover" }],
  expr: [[0, "grim"], [0.3, "shout"], [0.7, "grim"]], hands: { L: "grip", R: "trigger" },
  keys: [
    { u: 0, pose: { ...READY_FULL } },
    { u: 0.28, ease: "out", pose: { pelvisPos: [0, 0.84, -0.04], pelvisRot: [-0.02, -0.12, 0], lowSpineRot: [-0.02, -0.14, 0], upChestRot: [-0.02, -0.2, 0], headRot: [-0.02, 0.3, 0], ...lgArms(BS_WIND), ...LEG.swing } },
    { u: 0.4, pose: { pelvisPos: [0, 0.83, 0.04], pelvisRot: [0.03, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.1, 0, 0], ...lgArms(BS_MID) } },
    { u: 0.48, ease: "in", pose: { pelvisPos: [0, 0.79, 0.15], pelvisRot: [0.06, 0.05, 0], lowSpineRot: [0.15, 0.05, 0], upChestRot: [0.14, 0.08, 0], headRot: [-0.24, -0.08, 0], ...lgArms(BS_HIT), ...LEG.lunge } },
    { u: 0.56, pose: { pelvisPos: [0, 0.79, 0.15], pelvisRot: [0.06, 0.05, 0], lowSpineRot: [0.17, 0.06, 0], upChestRot: [0.16, 0.1, 0], headRot: [-0.26, -0.1, 0], ...lgArms(BS_FOLLOW), ...LEG.lunge } },
    { u: 0.72, ease: "inOut", pose: { ...lgArms(BS_BACK) } },
    { u: 0.78, pose: { pelvisPos: [0, 0.84, 0.03], pelvisRot: [0.04, 0, 0], lowSpineRot: [0.08, -0.04, 0], upChestRot: [0.08, -0.08, 0], headRot: [-0.06, 0.12, 0], ...LEG.stand } },
    { u: 1, ease: "inOut", pose: { ...READY_FULL } },
  ],
};

// muzzle shove: the gun pulled back to the hip, then driven straight out — the muzzle into the chest; it is shoved off
// (a stagger), never a kill
at_("MS_WIND");
const MS_WIND = gunAt([-0.2, -0.12, -0.2], [0, 0, 0], [0.1, 0.55, 0.83], [0, 1, 0]); // drawn back: grip behind the right hip, muzzle up close in front
at_("MS_HIT");
const MS_HIT = gunAt([-0.12, 0.14, 0.25], [0, 0, 0], [0.14, 0.12, 1], [0, 1, 0]); // driven out level, arms long
const MS_BACK = gunAt([-0.14, -0.02, 0.12], [0, 0, 0], [0.25, -0.25, 0.94], [0, 1, 0]);
const muzzleShove = {
  name: "muzzle_shove", label: "Thúc nòng súng đẩy ra (không giết)", kind: "oneshot", dur: 0.7, base: READY_FULL, previewFrom: "idle_alert",
  root: STEP_ROOT(0.2, 0.44), contacts: { L: [[0, 0.1], [0.4, 1]], R: [[0, 0.62], [0.86, 1]] },
  strike: { u: 0.47, limb: "handR", reach: false, end: "muzzle" }, range: 1.32, level: "mid", family: "longgun", blow: "shove", weapon: true,
  auto: false, result: "stagger", knockBack: 2.2, stepMin: -2.5,
  events: [{ u: 0.24, name: "windup" }, { u: 0.47, name: "strike" }, { u: 0.7, name: "recover" }],
  expr: [[0, "grim"], [0.26, "shout"], [0.66, "grim"]], hands: { L: "grip", R: "trigger" },
  keys: [
    { u: 0, pose: { ...READY_FULL } },
    { u: 0.24, ease: "out", pose: { pelvisPos: [0, 0.84, -0.03], lowSpineRot: [-0.02, -0.06, 0], upChestRot: [-0.02, -0.12, 0], headRot: [-0.04, 0.16, 0], ...lgArms(MS_WIND), ...LEG.swing } },
    { u: 0.42, ease: "in", pose: { pelvisPos: [0, 0.8, 0.08], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.14, 0.04, 0], ...lgArms(MS_HIT), ...LEG.lunge } },
    { u: 0.56, pose: { pelvisPos: [0, 0.8, 0.08], lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], ...lgArms(MS_HIT), ...LEG.lunge } },
    { u: 0.8, pose: { pelvisPos: [0, 0.84, 0.03], lowSpineRot: [0.06, -0.04, 0], upChestRot: [0.06, -0.08, 0], headRot: [-0.06, 0.12, 0], ...lgArms(MS_BACK), ...LEG.stand } },
    { u: 1, ease: "inOut", pose: { ...READY_FULL } },
  ],
};

// gun club (held by the barrel like a bat, the stock is the club head): up over the head — the hands IN FRONT of it —
// and down onto the head. Here the GUN is keyed (where the fists hold the barrel + its pitch: the club swings in the
// chest's own up-down plane, a little right of the head) and both arms are worked out from it at load on every 1/60 s
// of the clip (dense channels: the arms shown at t are the keyed arms at t - 0.06 s, so they are solved for the gun at
// u + lag). wpnK = suppK = 0: the core's grips (pistol grip, fore-end) are not where these hands are.
const CLUB_AT = 0.5; // the right fist's place on the barrel (weapon frame z); the left fist 0.11 nearer the muzzle
const HAND_GRIP = V([0.012, -0.071, 0]); // where a handle runs through a closed fist (motion-track GRIP)
// gun axes in the hand: gun +z = hand -z (muzzle out of the little-finger side, the stock out of the thumb side, like a
// bat's head), gun +y = hand +x
const CLUB_IN_HAND = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V([0, 1, 0]), V([1, 0, 0]), V([0, 0, -1])));
// The club's path (the right fist's grip on the barrel `at`, chest space; the butt's direction by pitch `th` — 0 = straight
// back, pi/2 = up, ~pi = forward — and `yaw` (+ = the butt leans to the figure's right)). The gun's roll in the fists is
// free (a round barrel): it is turned so the fists' wrists lie toward the shoulders (no wrist bent past its stop).
const clubButt = (th, yaw) => V([-Math.sin(yaw), Math.sin(th) * Math.cos(yaw), -Math.cos(th) * Math.cos(yaw)]).normalize();
function clubFrame(at, th, yaw) {
  const Z = clubButt(th, yaw).negate(); // gun +z = toward the muzzle (the end in the fists)
  const toBody = V([0, 0.22, -0.05]).sub(V(at));
  const X = toBody.addScaledVector(Z, -toBody.dot(Z)).normalize(); // gun +x = the fists' wrist side (hand +y)
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Z.clone().cross(X), Z));
  return { q, p: V(at).sub(V([0, 0.034, CLUB_AT]).applyQuaternion(q)) };
}
const CLUB_EASE = { linear: (s) => s, in: (s) => s * s, out: (s) => 1 - (1 - s) * (1 - s), inOut: (s) => s * s * (3 - 2 * s) };
function clubPathAt(path, u) {
  let i = 1;
  while (i < path.length - 1 && path[i].u < u) i++;
  const A = path[i - 1], B = path[i];
  const s = CLUB_EASE[B.ease || "inOut"](Math.min(1, Math.max(0, (u - A.u) / (B.u - A.u))));
  const L = (x, y) => x + (y - x) * s;
  return clubFrame(A.at.map((v, k) => L(v, B.at[k])), L(A.th, B.th), L(A.yaw ?? 0, B.yaw ?? 0));
}
/** Both fists on the barrel of the gun at (chest space) q / p -> arm channels as quaternions / numbers. */
function clubArms(q, p) {
  const hq = q.clone().multiply(CLUB_IN_HAND.clone().invert()); // both hands turned alike (the left closes from the other side)
  const out = {};
  for (const [side, z, g, pole] of [["R", CLUB_AT, HAND_GRIP, [-0.9, -0.7, -0.1]], ["L", CLUB_AT + 0.11, V([-HAND_GRIP.x, HAND_GRIP.y, HAND_GRIP.z]), [0.9, -0.7, -0.1]]]) {
    const wrist = V([0, 0.034, z]).applyQuaternion(q).add(p).sub(g.clone().applyQuaternion(hq));
    const arm = armTo(side, wrist.toArray(), pole);
    const sq = Qe(arm["sh" + side]);
    out[side] = { sq, el: arm["el" + side], wq: sq.clone().multiply(rx(arm["el" + side])).invert().multiply(hq) };
  }
  return out;
}
const CLUB_RDY_AT = { at: [-0.2, 0.1, 0.3], th: 1.2, yaw: 0.35 };
const CLUB_PATH = [
  { u: 0, ...CLUB_RDY_AT },
  { u: 0.3, at: [-0.06, 0.74, 0.29], th: 0.75, yaw: 0.08, ease: "out" }, // wound up: fists up over the head (just in front of the crown), stock cocked back (the fists forward enough that the receiver stays 4 cm clear of the head on the way up)
  { u: 0.41, at: [-0.05, 0.66, 0.33], th: 2.0, yaw: 0.03, ease: "in" },
  { u: 0.5, at: [-0.04, 0.56, 0.4], th: 3.0, yaw: 0, ease: "linear" }, // on the head: fists at eye height out in front, the stock 17 deg below level
  { u: 0.64, at: [-0.04, 0.3, 0.44], th: 3.7, yaw: 0, ease: "out" },
  { u: 0.86, at: [-0.14, 0.1, 0.36], th: 2.3, yaw: 0.2, ease: "inOut" },
  { u: 1, ...CLUB_RDY_AT, ease: "inOut" },
];
const CLUB_BODY = { lowSpineRot: [0.05, -0.08, 0], upChestRot: [0.06, -0.12, 0], headRot: [-0.04, 0.18, 0] };
at_("clubSpec");
const clubSpec = {
  name: "gun_club_down", label: "Cầm nòng súng dài, bổ báng xuống đầu", kind: "oneshot", dur: 1.0, previewFrom: "gun_club_ready",
  base: { ...STAND, ...CLUB_BODY, wpnK: 0, suppK: 0 },
  root: STEP_ROOT(0.24, 0.42), contacts: { L: [[0, 0.1], [0.4, 1]], R: [[0, 0.62], [0.86, 1]] },
  strike: { u: 0.512, limb: "handR", reach: false, end: "butt" }, range: 1.5, level: "high", family: "longgun", blow: "down", weapon: true, twoHanded: true, stepMin: -2.5,
  events: [{ u: 0.12, name: "windup" }, { u: 0.5, name: "strike" }, { u: 0.72, name: "recover" }],
  expr: [[0, "grim"], [0.26, "shout"], [0.72, "grim"]], hands: "grip",
  keys: [
    { u: 0, pose: { ...CLUB_BODY } },
    { u: 0.3, ease: "out", pose: { pelvisPos: [0, 0.87, -0.03], pelvisRot: [-0.03, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.14, 0, 0], headRot: [0.18, 0, 0], ...LEG.swing } },
    { u: 0.5, ease: "in", pose: { pelvisPos: [0, 0.8, 0.05], pelvisRot: [0.04, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.2, 0, 0], ...LEG.lunge } },
    { u: 0.64, pose: { pelvisPos: [0, 0.78, 0.06], lowSpineRot: [0.2, 0, 0], upChestRot: [0.22, 0, 0], headRot: [-0.32, 0, 0], ...LEG.deep } },
    { u: 0.86, pose: { pelvisPos: [0, 0.85, 0.02], lowSpineRot: [0.1, -0.05, 0], upChestRot: [0.1, -0.08, 0], headRot: [-0.1, 0.1, 0], ...LEG.stand } },
    { u: 1, pose: { ...CLUB_BODY, ...LEG.stand } },
  ],
};
// dense: the gun along its path; the arms solved on the gun at u + lag (the arms shown at t are the keyed arms at t - lag)
{
  const n = 61, dur = clubSpec.dur;
  const ch = { wpnPos: [], wpnRot: [], shR: [], elR: [], wristR: [], shL: [], elL: [], wristL: [] };
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const g = clubPathAt(CLUB_PATH, u);
    ch.wpnPos.push(...g.p.toArray());
    ch.wpnRot.push(g.q.x, g.q.y, g.q.z, g.q.w);
    const ga = clubPathAt(CLUB_PATH, Math.min(1, u + LAG / dur));
    const A = clubArms(ga.q, ga.p);
    for (const s of ["R", "L"]) {
      ch["sh" + s].push(A[s].sq.x, A[s].sq.y, A[s].sq.z, A[s].sq.w);
      ch["el" + s].push(A[s].el);
      ch["wrist" + s].push(A[s].wq.x, A[s].wq.y, A[s].wq.z, A[s].wq.w);
    }
  }
  clubSpec.dense = { n, channels: ch };
}
const gunClubDown = clubSpec;

// The blows land by their keyed pose, so `range` (root to the target point, figure metres) is measured here from the
// clip itself: where the striking end is at the strike frame, plus the target's half-depth (a head ~0.17, a chest ~0.13).
// (FIT_H: the height it is keyed for — a standing one's head ~1.34, chest ~0.97; DEBUG prints the fit.)
const FIT = { butt: [0, -0.01, -0.3], muzzle: [0, 0.034, 0.64] };
function strikeEnd(spec) {
  const c = defineClip({ ...spec, kind: "oneshot" });
  const P = sampleClip(c, spec.strike.u);
  const F = fkPose(P, D);
  const p = V(FIT[spec.strike.end]).applyQuaternion(F.chestQ.clone().multiply(P.q.wpnRot)).add(P.pos.wpnPos.clone().applyQuaternion(F.chestQ).add(F.chestP));
  let rz = 0;
  for (let i = 1; i < (spec.root || []).length; i++) if (spec.root[i].u <= spec.strike.u + 1e-9) rz = spec.root[i].z;
  return { fwd: p.z, side: p.x, up: p.y + D.s0, step: rz };
}
for (const [spec, depth, fitH] of [[buttStrike, 0.17, 1.34], [muzzleShove, 0.13, 0.97], [gunClubDown, 0.17, 1.34]]) {
  const e = strikeEnd(spec);
  spec.range = r3(e.fwd + depth);
  if (DEBUG) console.warn(`[firearms] ${spec.name}: end at fwd ${e.fwd.toFixed(2)} side ${e.side.toFixed(2)} up ${e.up.toFixed(2)} (keyed for ${fitH}) -> range ${spec.range}`);
}
// the stance with the gun held by the barrel, the stock up past the right shoulder (after the last round: `upper` ->
// gun_club_ready; gun_club_down then starts from it). From longgun_ready the crossfade turns the gun over in the hands.
const CLUB_STANCE = (() => {
  const g = clubFrame(CLUB_RDY_AT.at, CLUB_RDY_AT.th, CLUB_RDY_AT.yaw);
  const A = clubArms(g.q, g.p);
  return { ...CLUB_BODY, wpnPos: g.p.toArray().map(r3), wpnRot: Eq(g.q), shR: Eq(A.R.sq), elR: r3(A.R.el), wristR: Eq(A.R.wq), shL: Eq(A.L.sq), elL: r3(A.L.el), wristL: Eq(A.L.wq), wpnK: 0, suppK: 0 };
})();
const gunClubReady = {
  name: "gun_club_ready", label: "Cầm nòng súng dài như gậy (hết đạn, sẵn sàng)", kind: "pose", dur: 3.4, mask: "upper", base: { ...STAND, ...CLUB_STANCE },
  expr: "grim", hands: "grip",
  keys: [{ u: 0, pose: { upChestRot: CLUB_STANCE.upChestRot } }, { u: 0.5, pose: { upChestRot: add3(CLUB_STANCE.upChestRot, [0.012, 0, 0]) } }],
};

export const FIREARM_CLIPS = [
  longgunAimKneel, longgunAimDown, longgunAimUp, longgunPatrol,
  shotgunPump, reload, reloadShells, reloadKneel, reloadShellsKneel, dryFire,
  pistolAim2, pistolPointBlank, holster, pistolRedraw, pistolReload, pistolDryFire,
  buttStrike, muzzleShove, gunClubDown, gunClubReady,
];
