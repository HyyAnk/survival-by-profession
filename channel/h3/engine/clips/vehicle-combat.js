// Wave 6d: combat attached to a vehicle — strikes / kicks / punches from the seat, 1H/2H shooting from bike,
// car window, pickup bed and roof hatch, driver ducking for pillion fire, and seated crossbow cocking (`xbow_span_seat`).
// Roadmap rows 45–46 (2026-12-10). Hand-keyed for the H3 rig (head 45 cm across).
//
// Right-side attacks (`ride_strike_*`, `ride_punch`, `ride_kick`) target -x (right side of vehicle) using `RIDE_UPPER_R`
// or `RIDE_KICK_R` so the left hand stays on the handlebar / steering wheel (one-hand rule while driving). Left-side
// variants (`*_l`) are mirrored by `mirrorCombatClip`, swapping R<->L limbs, hands and masks.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { mirrorClip } from "./falls.js";

const D = dimsForRig(null);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;

function armTo(side, hand, pole, ref = side === "L" ? [0.05, 0, 0.12] : [0.05, 0, -0.12]) {
  const sh = side === "L" ? D.shL : D.shR;
  const s = solveArm(sh, V(hand), V(pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}

const RIDE_UPPER_R = { lowSpineRot: 0.75, upChestRot: 1, headRot: 0.9, shR: 1, elR: 1, wristR: 1 };
const RIDE_AIM_R = { ...RIDE_UPPER_R, wpnPos: 1, wpnRot: 1, wpnK: 1, suppK: 1 };
const RIDE_UPPER_BOTH = { lowSpineRot: 0.75, upChestRot: 1, headRot: 0.9, shL: 1, elL: 1, wristL: 1, shR: 1, elR: 1, wristR: 1, wpnPos: 1, wpnRot: 1, wpnK: 1, suppK: 1 };
const RIDE_DUCK_MASK = { lowSpineRot: 1, upChestRot: 1, headRot: 1 };
const RIDE_KICK_R = { lowSpineRot: 0.45, upChestRot: 0.5, headRot: 0.6, hipR: 1, kneeR: 1, ankleR: 1 };

const SWAP_LIMB = { handR: "handL", handL: "handR", footR: "footL", footL: "footR" };
const swapMaskKey = (k) => k.endsWith("R") ? k.slice(0, -1) + "L" : k.endsWith("L") ? k.slice(0, -1) + "R" : k;

function mirrorCombatClip(clip, name) {
  const m = mirrorClip(clip, name);
  if (clip.mask && typeof clip.mask === "object") {
    const mask = {};
    for (const [k, v] of Object.entries(clip.mask)) mask[swapMaskKey(k)] = v;
    m.mask = mask;
  }
  if (clip.hands) m.hands = { ...(clip.hands.R ? { L: clip.hands.R } : {}), ...(clip.hands.L ? { R: clip.hands.L } : {}) };
  if (clip.strike) m.strike = { ...clip.strike, limb: SWAP_LIMB[clip.strike.limb] || clip.strike.limb };
  if (clip.family) m.family = clip.family;
  if (clip.blow) m.blow = clip.blow;
  if (clip.level) m.level = clip.level;
  if (clip.range != null) m.range = clip.range;
  if (clip.knock) m.knock = clip.knock;
  if (clip.side) m.side = clip.side === "r" ? "l" : "r";
  if (clip.events) m.events = clip.events.map((e) => ({ ...e }));
  return m;
}

const READY_R_ARM = armTo("R", [-0.3, 0.3, 0.24], [-1, -0.35, -0.1]);

const rideMeleeReady = {
  name: "ride_melee_ready", label: "Giữ vũ khí trên xe (một tay)", kind: "pose", dur: 2.8, mask: RIDE_UPPER_R,
  hands: { R: "grip" }, expr: "focused",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
    { u: 0.5, pose: { lowSpineRot: [0.08, -0.06, 0.04], upChestRot: [0.1, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...armTo("R", [-0.31, 0.32, 0.25], [-1, -0.35, -0.1]), wristR: [0, 0, -0.15] } },
    { u: 1, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
  ],
};

// 1) Overhead chop / club from the seat (`bat`, `axe`, `heavy`)
const rideStrikeOver = {
  name: "ride_strike_over", label: "Vung chém từ trên xuống trên xe (phải)", kind: "oneshot", dur: 0.78,
  family: "bat", blow: "down", level: "ride", range: 1.55, side: "r",
  strike: { u: 0.45, limb: "handR", tip: [0, 0.55, 0] },
  mask: RIDE_UPPER_R, hands: { R: "grip" }, expr: [[0, "focused"], [0.22, "shout"], [0.68, "focused"]],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
    { u: 0.24, pose: { lowSpineRot: [-0.06, -0.16, -0.08], upChestRot: [-0.08, -0.18, -0.08], headRot: [0.04, -0.22, 0], ...armTo("R", [-0.28, 0.62, -0.05], [-1, 0.5, 0.2]), wristR: [-0.35, 0, 0] } },
    { u: 0.45, pose: { lowSpineRot: [0.18, -0.3, 0.26], upChestRot: [0.2, -0.32, 0.26], headRot: [-0.1, -0.36, -0.12], ...armTo("R", [-0.55, -0.04, 0.28], [-0.4, 0.6, 0.2]), wristR: [0.65, 0, -0.3] } },
    { u: 0.66, pose: { lowSpineRot: [0.2, -0.22, 0.2], upChestRot: [0.18, -0.24, 0.2], headRot: [-0.08, -0.24, -0.08], ...armTo("R", [-0.48, -0.16, 0.26], [-0.5, 0.3, 0.1]), wristR: [0.75, 0, -0.25] } },
    { u: 1, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
  ],
};

// 2) Low underhand slash up (`blade`, `knife`, `bat`)
const rideStrikeUnder = {
  name: "ride_strike_under", label: "Hất chém từ dưới lên trên xe (phải)", kind: "oneshot", dur: 0.74,
  family: "blade", blow: "up", level: "ride", range: 1.5, side: "r",
  strike: { u: 0.46, limb: "handR", tip: [0, 0.45, 0] },
  mask: RIDE_UPPER_R, hands: { R: "grip" }, expr: [[0, "focused"], [0.24, "shout"], [0.68, "focused"]],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
    { u: 0.24, pose: { lowSpineRot: [0.2, -0.24, 0.2], upChestRot: [0.2, -0.24, 0.22], headRot: [-0.08, -0.3, -0.1], ...armTo("R", [-0.42, -0.22, -0.08], [-1, 0.2, -0.4]), wristR: [0.35, 0, 0.2] } },
    { u: 0.46, pose: { lowSpineRot: [0.08, -0.16, 0.12], upChestRot: [0.08, -0.18, 0.14], headRot: [-0.06, -0.3, -0.06], ...armTo("R", [-0.56, 0.14, 0.34], [-0.4, -0.7, 0.1]), wristR: [-0.4, 0, -0.2] } },
    { u: 0.66, pose: { lowSpineRot: [0.02, -0.08, 0.06], upChestRot: [0.04, -0.08, 0.06], headRot: [-0.06, -0.16, 0], ...armTo("R", [-0.44, 0.32, 0.36], [-0.5, -0.4, 0.2]), wristR: [-0.35, 0, -0.15] } },
    { u: 1, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
  ],
};

// 3) Backhand horizontal sweep out from chest (`bat`, `blade`)
const rideStrikeBack = {
  name: "ride_strike_back", label: "Vụt ngang tay trái sang phải trên xe", kind: "oneshot", dur: 0.74,
  family: "bat", blow: "back", level: "ride", range: 1.6, side: "r",
  strike: { u: 0.46, limb: "handR", tip: [0, 0.55, 0] },
  mask: RIDE_UPPER_R, hands: { R: "grip" }, expr: [[0, "focused"], [0.22, "shout"], [0.68, "focused"]],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
    { u: 0.24, pose: { lowSpineRot: [0.1, 0.24, -0.06], upChestRot: [0.1, 0.3, -0.08], headRot: [-0.08, -0.25, 0], ...armTo("R", [0.14, 0.16, 0.34], [0, -0.8, 0.4]), wristR: [0, 0.4, 0.3] } },
    { u: 0.46, pose: { lowSpineRot: [0.12, -0.28, 0.2], upChestRot: [0.14, -0.34, 0.2], headRot: [-0.1, -0.36, -0.1], ...armTo("R", [-0.58, 0.16, 0.22], [-0.2, -0.8, -0.3]), wristR: [0.15, -0.45, -0.45] } },
    { u: 0.66, pose: { lowSpineRot: [0.1, -0.32, 0.16], upChestRot: [0.12, -0.36, 0.16], headRot: [-0.08, -0.28, -0.06], ...armTo("R", [-0.46, 0.12, -0.08], [-0.4, -0.6, -0.5]), wristR: [0.1, -0.4, -0.35] } },
    { u: 1, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0, 0, -0.15] } },
  ],
};

// 4) Forward/outward stab/jab (`knife`, `blade`)
const rideStrikeThrust = {
  name: "ride_strike_thrust", label: "Đâm nhanh sang bên từ trên xe (phải)", kind: "oneshot", dur: 0.68,
  family: "knife", blow: "thrust", level: "ride", range: 1.5, side: "r",
  strike: { u: 0.44, limb: "handR", tip: [0, 0.3, 0] },
  mask: RIDE_UPPER_R, hands: { R: "grip" }, expr: [[0, "focused"], [0.22, "shout"], [0.66, "focused"]],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0.35, 0, 0] } },
    { u: 0.22, pose: { lowSpineRot: [0.08, 0.08, -0.04], upChestRot: [0.08, 0.12, -0.04], headRot: [-0.08, -0.25, 0], ...armTo("R", [-0.14, 0.14, 0.08], [-1, 0, -0.4]), wristR: [0.95, 0, 0] } },
    { u: 0.44, pose: { lowSpineRot: [0.14, -0.24, 0.18], upChestRot: [0.16, -0.26, 0.2], headRot: [-0.1, -0.38, -0.1], ...armTo("R", [-0.52, 0.16, 0.42], [-0.4, -0.8, 0]), wristR: [1.15, 0, -0.2] } },
    { u: 0.64, pose: { lowSpineRot: [0.12, -0.2, 0.14], upChestRot: [0.14, -0.22, 0.16], headRot: [-0.08, -0.26, -0.08], ...armTo("R", [-0.42, 0.16, 0.34], [-0.5, -0.6, 0]), wristR: [0.9, 0, -0.1] } },
    { u: 1, pose: { lowSpineRot: [0.06, -0.06, 0.04], upChestRot: [0.08, -0.08, 0.04], headRot: [-0.08, 0.08, 0], ...READY_R_ARM, wristR: [0.35, 0, 0] } },
  ],
};

// 5) Couched pole / spear thrust ahead along vehicle travel (`lance`)
const rideLance = {
  name: "ride_lance", label: "Kẹp thương/gậy dài húc thẳng từ trên xe", kind: "oneshot", dur: 0.9,
  family: "lance", blow: "thrust", level: "ride", range: 2.1, side: "r",
  strike: { u: 0.45, limb: "handR", tip: [0, 1.05, 0] },
  mask: RIDE_UPPER_R, hands: { R: "grip" }, expr: [[0, "focused"], [0.22, "shout"], [0.74, "focused"]],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.1, -0.04, 0.04], upChestRot: [0.12, -0.06, 0.04], headRot: [-0.12, 0.06, 0], ...armTo("R", [-0.26, 0.14, 0.16], [-1, -0.2, -0.4]), wristR: [1.25, 0, 0] } },
    { u: 0.25, pose: { lowSpineRot: [0.16, -0.1, 0.08], upChestRot: [0.18, -0.12, 0.08], headRot: [-0.16, 0.08, 0], ...armTo("R", [-0.28, 0.14, 0.28], [-1, -0.2, -0.2]), wristR: [1.35, 0, 0] } },
    { u: 0.45, pose: { lowSpineRot: [0.22, -0.14, 0.1], upChestRot: [0.22, -0.14, 0.1], headRot: [-0.2, 0.1, 0], ...armTo("R", [-0.34, 0.16, 0.56], [-0.8, -0.4, 0.1]), wristR: [1.42, 0, -0.05] } },
    { u: 0.7, pose: { lowSpineRot: [0.18, -0.12, 0.08], upChestRot: [0.18, -0.12, 0.08], headRot: [-0.16, 0.08, 0], ...armTo("R", [-0.32, 0.15, 0.48], [-0.9, -0.3, 0]), wristR: [1.35, 0, 0] } },
    { u: 1, pose: { lowSpineRot: [0.1, -0.04, 0.04], upChestRot: [0.12, -0.06, 0.04], headRot: [-0.12, 0.06, 0], ...armTo("R", [-0.26, 0.14, 0.16], [-1, -0.2, -0.4]), wristR: [1.25, 0, 0] } },
  ],
};

// 6) Bare-hand side punch / knock-down blow from seat (`unarmed`)
const ridePunch = {
  name: "ride_punch", label: "Đấm gục bên hông từ yên xe (phải)", kind: "oneshot", dur: 0.68,
  family: "unarmed", blow: "side", level: "ride", range: 1.28, knock: "down", side: "r",
  strike: { u: 0.44, limb: "handR" },
  mask: RIDE_UPPER_R, hands: { R: "fist" }, expr: [[0, "focused"], [0.22, "shout"], [0.66, "focused"]],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, -0.04, 0.04], upChestRot: [0.08, -0.06, 0.04], headRot: [-0.08, 0.04, 0], ...armTo("R", [-0.24, 0.14, 0.22], [-0.6, -0.8, -0.2]), wristR: [0, 0, 0] } },
    { u: 0.22, pose: { lowSpineRot: [0.06, 0.14, -0.06], upChestRot: [0.08, 0.18, -0.08], headRot: [-0.06, -0.28, 0], ...armTo("R", [-0.2, 0.22, -0.02], [-1, 0, -0.5]), wristR: [0, 0.1, 0] } },
    { u: 0.44, pose: { lowSpineRot: [0.14, -0.3, 0.22], upChestRot: [0.16, -0.34, 0.24], headRot: [-0.1, -0.4, -0.1], ...armTo("R", [-0.58, 0.18, 0.28], [-0.3, -0.7, -0.2]), wristR: [0, -0.2, -0.15] } },
    { u: 0.64, pose: { lowSpineRot: [0.12, -0.24, 0.18], upChestRot: [0.14, -0.26, 0.18], headRot: [-0.08, -0.3, -0.08], ...armTo("R", [-0.46, 0.16, 0.18], [-0.5, -0.6, -0.2]), wristR: [0, -0.1, -0.1] } },
    { u: 1, pose: { lowSpineRot: [0.06, -0.04, 0.04], upChestRot: [0.08, -0.06, 0.04], headRot: [-0.08, 0.04, 0], ...armTo("R", [-0.24, 0.14, 0.22], [-0.6, -0.8, -0.2]), wristR: [0, 0, 0] } },
  ],
};

// 7) Side kick from motorbike seat — BOTH hands stay on the handlebars!
const rideKick = {
  name: "ride_kick", label: "Đạp ngang từ yên xe (tay giữ ghi-đông)", kind: "oneshot", dur: 0.72,
  family: "unarmed", blow: "push", level: "ride", range: 1.38, knock: "down", side: "r",
  strike: { u: 0.42, limb: "footR" },
  mask: RIDE_KICK_R, expr: [[0, "focused"], [0.22, "shout"], [0.68, "focused"]],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.22, 0, 0], hipR: [-1.05, -0.1, -0.14], kneeR: 1.25, ankleR: -0.1 } },
    { u: 0.2, pose: { lowSpineRot: [0.08, -0.1, -0.14], upChestRot: [0.1, -0.12, -0.16], headRot: [-0.16, -0.34, 0.08], hipR: [-1.42, -0.36, -0.45], kneeR: 1.65, ankleR: 0.15 } },
    { u: 0.42, pose: { lowSpineRot: [0.06, -0.18, -0.26], upChestRot: [0.08, -0.22, -0.28], headRot: [-0.14, -0.48, 0.14], hipR: [-0.75, -0.52, -1.22], kneeR: 0.18, ankleR: -0.25 } },
    { u: 0.62, pose: { lowSpineRot: [0.08, -0.14, -0.18], upChestRot: [0.1, -0.16, -0.2], headRot: [-0.16, -0.38, 0.1], hipR: [-1.1, -0.32, -0.65], kneeR: 0.95, ankleR: -0.1 } },
    { u: 1, pose: { lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.22, 0, 0], hipR: [-1.05, -0.1, -0.14], kneeR: 1.25, ankleR: -0.1 } },
  ],
};

// 8) 1-handed pistol aim from bike/driver seat (keeps left hand on handlebar / wheel)
const bikePistolAim = {
  name: "bike_pistol_aim", label: "Bắn súng ngắn một tay khi lái xe", kind: "pose", dur: 3.0,
  mask: RIDE_AIM_R, hands: { R: "grip" }, expr: "focused",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.08, -0.04, 0.04], upChestRot: [0.1, -0.06, 0.04], headRot: [-0.14, 0.02, 0], wpnPos: [-0.26, 0.34, 0.48], wpnRot: [0, 0, 0], wpnK: 1, suppK: 0 } },
    { u: 0.5, pose: { lowSpineRot: [0.09, -0.04, 0.04], upChestRot: [0.11, -0.06, 0.04], headRot: [-0.15, 0.02, 0], wpnPos: [-0.26, 0.35, 0.48], wpnRot: [0, 0, 0], wpnK: 1, suppK: 0 } },
    { u: 1, pose: { lowSpineRot: [0.08, -0.04, 0.04], upChestRot: [0.1, -0.06, 0.04], headRot: [-0.14, 0.02, 0], wpnPos: [-0.26, 0.34, 0.48], wpnRot: [0, 0, 0], wpnK: 1, suppK: 0 } },
  ],
};

// 9) Driver ducks low onto bike tank/bars so pillion shooter can fire over head cleanly
const bikeDuck = {
  name: "bike_duck", label: "Lái xe cúi thấp đầu cho người sau bắn qua", kind: "pose", dur: 2.5,
  mask: RIDE_DUCK_MASK, expr: "focused",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.46, 0, 0], upChestRot: [0.48, 0, 0], headRot: [-0.36, 0, 0] } },
    { u: 0.5, pose: { lowSpineRot: [0.48, 0, 0], upChestRot: [0.5, 0, 0], headRot: [-0.38, 0, 0] } },
    { u: 1, pose: { lowSpineRot: [0.46, 0, 0], upChestRot: [0.48, 0, 0], headRot: [-0.36, 0, 0] } },
  ],
};

// 10) Pillion high-shouldered two-handed long-gun aim over the ducked driver
const pillionLonggunAim = {
  name: "pillion_longgun_aim", label: "Ngồi sau ngắm súng dài qua đầu người lái", kind: "pose", dur: 3.0,
  mask: RIDE_UPPER_BOTH, hands: { L: "grip", R: "grip" }, expr: "focused",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.02, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.04, 0, 0], wpnPos: [-0.06, 0.46, 0.25], wpnRot: [-0.12, 0.2, -0.02], wpnK: 1, suppK: 1 } },
    { u: 0.5, pose: { lowSpineRot: [0.03, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.05, 0, 0], wpnPos: [-0.06, 0.465, 0.25], wpnRot: [-0.12, 0.2, -0.02], wpnK: 1, suppK: 1 } },
    { u: 1, pose: { lowSpineRot: [0.02, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.04, 0, 0], wpnPos: [-0.06, 0.46, 0.25], wpnRot: [-0.12, 0.2, -0.02], wpnK: 1, suppK: 1 } },
  ],
};

// 11) Leaning out of left / right car window to shoot
const carWindowAimL = {
  name: "car_window_aim_l", label: "Nghiêng người thò súng bắn qua cửa xe trái", kind: "pose", dur: 3.0,
  mask: RIDE_AIM_R, hands: { R: "grip" }, expr: "focused", side: "l",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.1, 0.24, -0.34], upChestRot: [0.1, 0.28, -0.38], headRot: [-0.08, -0.1, 0.2], wpnPos: [0.64, 0.36, 0.18], wpnRot: [0, 0.35, 0], wpnK: 1, suppK: 0 } },
    { u: 0.5, pose: { lowSpineRot: [0.11, 0.24, -0.35], upChestRot: [0.11, 0.28, -0.39], headRot: [-0.09, -0.1, 0.2], wpnPos: [0.65, 0.365, 0.18], wpnRot: [0, 0.35, 0], wpnK: 1, suppK: 0 } },
    { u: 1, pose: { lowSpineRot: [0.1, 0.24, -0.34], upChestRot: [0.1, 0.28, -0.38], headRot: [-0.08, -0.1, 0.2], wpnPos: [0.64, 0.36, 0.18], wpnRot: [0, 0.35, 0], wpnK: 1, suppK: 0 } },
  ],
};
const carWindowAimR = {
  name: "car_window_aim_r", label: "Nghiêng người thò súng bắn qua cửa xe phải", kind: "pose", dur: 3.0,
  mask: RIDE_AIM_R, hands: { R: "grip" }, expr: "focused", side: "r",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.1, -0.24, 0.34], upChestRot: [0.1, -0.28, 0.38], headRot: [-0.08, 0.1, -0.2], wpnPos: [-0.64, 0.36, 0.18], wpnRot: [0, -0.35, 0], wpnK: 1, suppK: 0 } },
    { u: 0.5, pose: { lowSpineRot: [0.11, -0.24, 0.35], upChestRot: [0.11, -0.28, 0.39], headRot: [-0.09, 0.1, -0.2], wpnPos: [-0.65, 0.365, 0.18], wpnRot: [0, -0.35, 0], wpnK: 1, suppK: 0 } },
    { u: 1, pose: { lowSpineRot: [0.1, -0.24, 0.34], upChestRot: [0.1, -0.28, 0.38], headRot: [-0.08, 0.1, -0.2], wpnPos: [-0.64, 0.36, 0.18], wpnRot: [0, -0.35, 0], wpnK: 1, suppK: 0 } },
  ],
};

// 12) Standing in pickup bed firing over cab
const bedShootAim = {
  name: "bed_shoot_aim", label: "Đứng thùng xe bán tải bắn qua nóc cabin", kind: "pose", dur: 3.0,
  mask: RIDE_UPPER_BOTH, hands: { L: "grip", R: "grip" }, expr: "focused",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.08, 0, 0], wpnPos: [-0.06, 0.4, 0.28], wpnRot: [-0.14, 0.22, -0.02], wpnK: 1, suppK: 1 } },
    { u: 0.5, pose: { lowSpineRot: [0.07, 0, 0], upChestRot: [0.09, 0, 0], headRot: [-0.09, 0, 0], wpnPos: [-0.06, 0.405, 0.28], wpnRot: [-0.14, 0.22, -0.02], wpnK: 1, suppK: 1 } },
    { u: 1, pose: { lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.08, 0, 0], wpnPos: [-0.06, 0.4, 0.28], wpnRot: [-0.14, 0.22, -0.02], wpnK: 1, suppK: 1 } },
  ],
};

// 13) Roof / turret hatch gunner (base standing braced in hatch + aiming pose)
const hatchGunner = {
  name: "hatch_gunner", label: "Xạ thủ nhô nửa người qua cửa nóc xe bọc thép", kind: "pose", dur: 3.2,
  hands: { L: "grip", R: "grip" }, expr: "focused",
  base: {
    pelvisPos: [0, 0.48, 0], pelvisRot: [0.04, 0, 0],
    hipL: [-0.08, 0, 0.08], kneeL: 0.16, ankleL: -0.08,
    hipR: [0.04, 0, -0.08], kneeR: 0.12, ankleR: -0.08,
    lowSpineRot: [0.04, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.04, 0, 0],
    ...armTo("L", [0.12, 0.28, 0.3], [0.5, -0.7, 0.1]),
    ...armTo("R", [-0.1, 0.26, 0.26], [-0.5, -0.7, 0.1]),
  },
  keys: [
    { u: 0, pose: { headRot: [-0.04, 0.08, 0] } },
    { u: 0.5, pose: { headRot: [-0.06, -0.08, 0] } },
    { u: 1, pose: { headRot: [-0.04, 0.08, 0] } },
  ],
};
const hatchGunnerAim = {
  name: "hatch_gunner_aim", label: "Ngắm bắn từ cửa nóc xe bọc thép", kind: "pose", dur: 3.0,
  mask: RIDE_UPPER_BOTH, hands: { L: "grip", R: "grip" }, expr: "focused",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.04, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.06, 0, 0], wpnPos: [-0.06, 0.38, 0.26], wpnRot: [-0.14, 0.22, -0.02], wpnK: 1, suppK: 1 } },
    { u: 0.5, pose: { lowSpineRot: [0.05, 0, 0], upChestRot: [0.07, 0, 0], headRot: [-0.07, 0, 0], wpnPos: [-0.06, 0.385, 0.26], wpnRot: [-0.14, 0.22, -0.02], wpnK: 1, suppK: 1 } },
    { u: 1, pose: { lowSpineRot: [0.04, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.06, 0, 0], wpnPos: [-0.06, 0.38, 0.26], wpnRot: [-0.14, 0.22, -0.02], wpnK: 1, suppK: 1 } },
  ],
};

// 14) Seated crossbow aim + saddle span (brace nose down -> pull string back onto latch -> return)
const xbowAimSeat = {
  name: "xbow_aim_seat", label: "Ngắm nỏ trên yên xe", kind: "pose", dur: 3.0,
  mask: RIDE_UPPER_BOTH, hands: { L: "grip", R: "grip" }, expr: "focused",
  keys: [
    { u: 0, pose: { lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.08, 0, 0], wpnPos: [-0.06, 0.35, 0.28], wpnRot: [-0.1, 0.18, -0.02], wpnK: 1, suppK: 1 } },
    { u: 0.5, pose: { lowSpineRot: [0.07, 0, 0], upChestRot: [0.09, 0, 0], headRot: [-0.09, 0, 0], wpnPos: [-0.06, 0.355, 0.28], wpnRot: [-0.1, 0.18, -0.02], wpnK: 1, suppK: 1 } },
    { u: 1, pose: { lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.08, 0, 0], wpnPos: [-0.06, 0.35, 0.28], wpnRot: [-0.1, 0.18, -0.02], wpnK: 1, suppK: 1 } },
  ],
};

const xbowSpanSeat = {
  name: "xbow_span_seat", label: "Lên dây nỏ trên yên xe", kind: "oneshot", dur: 1.5,
  mask: RIDE_UPPER_BOTH, hands: { L: "grip", R: "grip" }, expr: [[0, "focused"], [0.42, "grim"], [0.8, "focused"]],
  xbowSpan: { draw: [0.2, 0.66], latch: 0.7 },
  events: [{ u: 0.2, name: "xbow_draw" }, { u: 0.7, name: "xbow_latch" }],
  keys: [
    { u: 0, pose: { lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.1, 0, 0], wpnPos: [-0.04, 0.24, 0.32], wpnRot: [0.35, 0.12, 0], wpnK: 0.8, suppK: 1 } },
    { u: 0.18, pose: { lowSpineRot: [0.18, 0, 0], upChestRot: [0.22, 0, 0], headRot: [0.28, 0, 0], ...armTo("L", [0.04, 0.02, 0.38], [0.4, -0.8, 0.2]), ...armTo("R", [-0.02, 0.08, 0.42], [-0.4, -0.8, 0.2]), wpnPos: [0.02, 0.08, 0.42], wpnRot: [1.1, 0, 0], wpnK: 0, suppK: 0 } },
    { u: 0.44, pose: { lowSpineRot: [0.16, -0.06, 0], upChestRot: [0.18, -0.08, 0], headRot: [0.24, 0.04, 0], ...armTo("L", [0.04, 0.02, 0.38], [0.4, -0.8, 0.2]), ...armTo("R", [-0.06, 0.18, 0.3], [-0.8, -0.5, 0]), wpnPos: [0.02, 0.08, 0.42], wpnRot: [1.1, 0, 0], wpnK: 0, suppK: 0 } },
    { u: 0.68, pose: { lowSpineRot: [0.12, -0.08, 0], upChestRot: [0.12, -0.1, 0], headRot: [0.18, 0.06, 0], ...armTo("L", [0.04, 0.02, 0.38], [0.4, -0.8, 0.2]), ...armTo("R", [-0.1, 0.26, 0.2], [-1, -0.2, -0.2]), wpnPos: [0.02, 0.1, 0.4], wpnRot: [1.0, 0, 0], wpnK: 0, suppK: 0 } },
    { u: 0.82, pose: { lowSpineRot: [0.08, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.06, 0, 0], wpnPos: [-0.05, 0.28, 0.3], wpnRot: [0.2, 0.16, 0], wpnK: 1, suppK: 1 } },
    { u: 1, pose: { lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.08, 0, 0], wpnPos: [-0.06, 0.35, 0.28], wpnRot: [-0.1, 0.18, -0.02], wpnK: 1, suppK: 1 } },
  ],
};

export const VEHICLE_COMBAT_CLIPS = [
  rideMeleeReady, mirrorCombatClip(rideMeleeReady, "ride_melee_ready_l"),
  rideStrikeOver, mirrorCombatClip(rideStrikeOver, "ride_strike_over_l"),
  rideStrikeUnder, mirrorCombatClip(rideStrikeUnder, "ride_strike_under_l"),
  rideStrikeBack, mirrorCombatClip(rideStrikeBack, "ride_strike_back_l"),
  rideStrikeThrust, mirrorCombatClip(rideStrikeThrust, "ride_strike_thrust_l"),
  rideLance, mirrorCombatClip(rideLance, "ride_lance_l"),
  ridePunch, mirrorCombatClip(ridePunch, "ride_punch_l"),
  rideKick, mirrorCombatClip(rideKick, "ride_kick_l"),
  bikePistolAim, mirrorCombatClip(bikePistolAim, "bike_pistol_aim_l"),
  bikeDuck,
  pillionLonggunAim,
  carWindowAimL,
  carWindowAimR,
  bedShootAim,
  hatchGunner,
  hatchGunnerAim,
  xbowAimSeat,
  xbowSpanSeat,
].map((c) => c.strike && !c.events ? { ...c, events: [{ u: 0.12, name: "windup" }, { u: c.strike.u, name: "strike" }, { u: 0.72, name: "recover" }] } : c);
