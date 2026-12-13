// Wave 6 (vehicles, roadmap rows 39–40): riding a vehicle seat. The body is put on the seat by `motion.ride: [{ vehicle,
// seat }]` (motion-carry.js) — these clips only say HOW it sits there: a car seat is lower and leans back further than a
// chair, the thighs rise a little toward the pedals, the feet rest forward under the dash. No foot contacts: the feet ride
// with the vehicle (a pinned foot would stay behind in the world).
//   sit_drive   the driver: both hands forward at the wheel (the stage puts them ON the rim with `reach` targets
//               `{ vehicle, point: "wheel_l" | "wheel_r" }`, which turn with the steering), eyes on the road
//   sit_ride    a passenger: hands on the thighs, looks out now and then
// Chest space as in acting.js (authoring units, height 1: +x the figure's left, +y up, +z forward).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { mirrorClip, FALL_CLIPS_Z } from "./falls.js";

const D = dimsForRig(null);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export function armTo(side, hand, pole, ref = side === "L" ? [0.05, 0, 0.12] : [0.05, 0, -0.12]) {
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

// the seated legs of a car seat: pelvis leaned back, thighs rising ≈ 20° (over the seat's front edge), shins almost upright
// so the feet go in UNDER the dash (the kit car's dash comes down to 0.42 m, 0.53 m ahead of the backrest: measured with
// pipeline/h3/motion-wave6-vehicles.mjs --probe — knees clear the dash and the wheel rim by 1–3 cm)
export const CAR_SEAT = {
  pelvisPos: [0, 0.55, 0], pelvisRot: [-0.36, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.1, 0, 0],
  hipL: [-1.56, -0.05, 0.27], kneeL: 1.66, ankleL: 0.16, hipR: [-1.56, 0.05, -0.27], kneeR: 1.66, ankleR: 0.16,
};
const WHEEL_ARMS = arms([[0.17, 0.02, 0.36], [1, -0.6, -0.1]], [[-0.17, 0.02, 0.36], [-1, -0.6, -0.1]]);
const LAP_ARMS = arms([[0.12, -0.26, 0.3], [1, -0.3, -0.2]], [[-0.12, -0.26, 0.3], [-1, -0.3, -0.2]]);

const sitDrive = {
  name: "sit_drive", label: "Lái xe (ngồi ghế lái, tay trên vô lăng)", kind: "pose", dur: 6, base: { ...CAR_SEAT, ...WHEEL_ARMS },
  expr: "focused", hands: "grip", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.1, 0, 0] } },
    { u: 0.4, pose: { headRot: [-0.12, 0.08, 0] } },
    { u: 0.75, pose: { headRot: [-0.09, -0.06, 0] } },
  ],
};
const sitRide = {
  name: "sit_ride", label: "Ngồi xe (hành khách)", kind: "pose", dur: 7, base: { ...CAR_SEAT, ...LAP_ARMS },
  expr: "calm", hands: "open", seat: true,
  keys: [
    { u: 0, pose: { headRot: [0.12, 0, 0], upChestRot: [0.06, 0, 0] } },
    { u: 0.3, pose: { headRot: [0.08, 0.45, 0], upChestRot: [0.06, 0.08, 0] } },
    { u: 0.55, pose: { headRot: [0.12, 0.2, 0] } },
    { u: 0.85, pose: { headRot: [0.1, -0.3, 0], upChestRot: [0.07, -0.05, 0] } },
  ],
};

/** Backing up: the driver turns to look over the right shoulder (the chest a little, the head most), hands stay on the wheel
 *  (the reach holds them there). */
const sitDriveBack = {
  name: "sit_drive_back", label: "Lùi xe (ngoái qua vai phải)", kind: "pose", dur: 4,
  base: { ...CAR_SEAT, ...WHEEL_ARMS, lowSpineRot: [0.3, -0.06, 0], upChestRot: [0.08, -0.3, 0], headRot: [-0.06, -1.45, 0] },
  expr: "focused", hands: "grip", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.06, -1.45, 0] } },
    { u: 0.5, pose: { headRot: [-0.1, -1.52, 0.04] } },
  ],
};

// ===================================================================================================================
// Wave 6b: getting in and out of a car door (motion.board / motion.alight, engine/motion-board.js). The clip says what the
// body does; the engine moves it: the step from the spot beside the door into the opening is the segment's own root path,
// the way into the seat is the ride's path (seat edge facing out -> the legs swing in -> the seat), the door joint and the
// hands on the handle / the door's edge / the inside pull come from the same table. Authored for a door whose hinge is on
// the LEFT of one who faces the car (the kit car's left doors); `_m` = mirrored, for the other side.
//   BOARD_TIMES: u (0..1 of the clip) of each phase — engine/motion-board.js reads them
// ===================================================================================================================
export const BOARD_TIMES = {
  car_get_in: { dur: 2.6, handle: [0.03, 0.2], open: [0.08, 0.28], step: [0.22, 0.42], edge: [0.28, 0.5], sit: [0.42, 0.6], swing: [0.6, 0.84], pull: [0.8, 1.03], shut: [0.86, 0.95] },
  car_get_out: { dur: 2.5, pull: [0.04, 0.2], open: [0.08, 0.24], swing: [0.16, 0.38], edge: [0.36, 0.56], stand: [0.38, 0.56], step: [0.56, 0.74], push: [0.74, 0.87], shut: [0.8, 0.9] },
  car_dive_in: { dur: 1.6, handle: [0.0, 0.12], open: [0.0, 0.16], step: [0.1, 0.3], sit: [0.26, 0.42], swing: [0.42, 0.72], pull: [0.74, 0.98], shut: [0.82, 0.9] },
};
const SIT_EDGE = {
  pelvisPos: [0, 0.575, -0.39], pelvisRot: [0.1, 0, 0], lowSpineRot: [0.22, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.3, 0, 0],
  hipL: [-1.38, -0.06, 0.12], kneeL: 1.38, ankleL: 0.0, hipR: [-1.38, 0.06, -0.12], kneeR: 1.38, ankleR: 0.0,
  ...arms([[0.2, -0.32, 0.12], [1, -0.3, -0.2]], [[-0.2, -0.32, 0.12], [-1, -0.3, -0.2]]),
};
const HINGE_OUT = {
  pelvisPos: [0, 0.7, -0.25], pelvisRot: [0.38, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.15, 0, 0], headRot: [0.25, 0, 0],
  hipL: [-1.25, -0.06, 0.12], kneeL: 1.45, ankleL: -0.28, hipR: [-1.25, 0.06, -0.12], kneeR: 1.45, ankleR: -0.28,
  ...arms([[0.22, -0.4, -0.12], [1, -0.4, 0]], [[-0.2, 0.25, 0.3], [-1, -0.4, 0]]),
};
const TUCK = {
  ...SIT_EDGE, pelvisRot: [-0.15, 0, 0], lowSpineRot: [0.12, 0, 0], headRot: [0.15, 0, 0],
  hipL: [-1.95, -0.05, 0.14], kneeL: 2.05, ankleL: 0.3, hipR: [-1.95, 0.05, -0.14], kneeR: 2.05, ankleR: 0.3,
};
const SEATED = { ...CAR_SEAT, ...LAP_ARMS };
// reaching out of the door for its inside pull: leaned toward the door (the figure's left), the near arm out
const PULL_LEAN = { ...CAR_SEAT, lowSpineRot: [0.3, 0.14, -0.4], upChestRot: [0.1, 0.28, -0.26], headRot: [-0.05, 0.35, 0], ...arms([[0.45, -0.05, 0.25], [1, -0.3, -0.3]], [[-0.12, -0.26, 0.3], [-1, -0.3, -0.2]]) };
const carGetIn = {
  name: "car_get_in", label: "Lên xe (mở cửa, ngồi vào, đóng cửa)", kind: "oneshot", dur: 2.6, base: STAND, expr: "focused",
  hands: [[0, "open"], [0.03, "grip"], [0.3, "open"], [0.34, "grip"], [0.62, "open"], [0.8, "grip"], [0.97, "open"]],
  contacts: { L: [[0, 0.26], [0.34, 0.6]], R: [[0, 0.33], [0.41, 0.62]] },
  events: [{ u: 0.2, name: "door_open" }, { u: 0.55, name: "sit" }, { u: 0.95, name: "door_shut" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.12, pose: { ...STAND, upChestRot: [0.12, 0.1, 0], headRot: [0.15, 0.25, 0], ...arms([[0.25, -0.05, 0.42], [1, -0.4, 0]], null) } },
    { u: 0.26, pose: { ...STAND, lowSpineRot: [-0.04, 0.08, 0], headRot: [0.1, 0.3, 0], ...arms([[0.3, -0.02, 0.36], [1, -0.4, 0]], null) } },
    { u: 0.36, pose: { ...STAND, pelvisPos: [0, 0.84, 0], hipL: [-0.3, 0, 0.08], kneeL: 0.45, hipR: [-0.2, 0, -0.08], kneeR: 0.35, headRot: [0.1, 0, 0] } },
    { u: 0.47, ease: "inOut", pose: { ...HINGE_OUT } },
    { u: 0.6, ease: "out", pose: { ...SIT_EDGE } },
    { u: 0.7, pose: { ...TUCK } },
    { u: 0.8, ease: "inOut", pose: { ...SEATED } },
    { u: 0.87, pose: { ...PULL_LEAN } },
    { u: 0.96, ease: "inOut", pose: { ...CAR_SEAT, upChestRot: [0.1, 0.1, 0], ...arms([[0.25, -0.1, 0.25], [1, -0.3, -0.2]], [[-0.12, -0.26, 0.3], [-1, -0.3, -0.2]]) } },
    { u: 1, pose: { ...SEATED } },
  ],
};
const carGetOut = {
  name: "car_get_out", label: "Xuống xe (mở cửa, bước ra, đóng cửa)", kind: "oneshot", dur: 2.5, base: SEATED, expr: "focused",
  hands: [[0, "grip"], [0.2, "open"], [0.3, "grip"], [0.62, "open"], [0.7, "flat"], [0.9, "open"]],
  contacts: { L: [[0.44, 0.64], [0.71, 1]], R: [[0.42, 0.6], [0.67, 1]] },
  events: [{ u: 0.12, name: "door_open" }, { u: 0.5, name: "stand" }, { u: 0.86, name: "door_shut" }],
  keys: [
    { u: 0, pose: { ...SEATED } },
    { u: 0.06, pose: { ...CAR_SEAT, upChestRot: [0.1, 0.12, 0], ...arms([[0.25, -0.1, 0.25], [1, -0.3, -0.2]], [[-0.12, -0.26, 0.3], [-1, -0.3, -0.2]]) } },
    { u: 0.16, pose: { ...PULL_LEAN } },
    { u: 0.26, pose: { ...TUCK } },
    { u: 0.38, ease: "out", pose: { ...SIT_EDGE } },
    { u: 0.47, ease: "inOut", pose: { ...HINGE_OUT } },
    { u: 0.56, pose: { ...STAND, headRot: [0.05, 0, 0] } },
    { u: 0.66, pose: { ...STAND, pelvisPos: [0, 0.84, 0], hipL: [-0.2, 0, 0.08], kneeL: 0.35, hipR: [-0.3, 0, -0.08], kneeR: 0.45 } },
    { u: 0.76, pose: { ...STAND, lowSpineRot: [0.1, 0.1, 0], upChestRot: [0.1, 0.15, 0], headRot: [0.1, 0.25, 0], ...arms([[0.3, 0.02, 0.4], [1, -0.4, 0]], null) } },
    { u: 0.86, pose: { ...STAND, lowSpineRot: [0.12, 0.05, 0], upChestRot: [0.08, 0.1, 0], headRot: [0.12, 0.15, 0], ...arms([[0.22, -0.02, 0.45], [1, -0.4, 0]], null) } },
    { u: 1, pose: { ...STAND } },
  ],
};
const DIVE = {
  pelvisPos: [0, 0.74, 0.05], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.4, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.25, 0, 0],
  hipL: [-0.9, -0.05, 0.1], kneeL: 1.2, ankleL: -0.2, hipR: [-0.2, 0.05, -0.1], kneeR: 0.5, ankleR: -0.3,
  ...arms([[0.18, -0.2, 0.55], [1, -0.3, 0]], [[-0.18, -0.2, 0.55], [-1, -0.3, 0]]),
};
const CRAWL_IN = {
  pelvisPos: [0, 0.6, 0], pelvisRot: [0.35, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.1, 0, 0],
  hipL: [-1.7, -0.05, 0.12], kneeL: 1.9, ankleL: 0.2, hipR: [-1.4, 0.05, -0.12], kneeR: 1.7, ankleR: 0.2,
  ...arms([[0.2, -0.3, 0.4], [1, -0.3, 0]], [[-0.2, -0.3, 0.4], [-1, -0.3, 0]]),
};
const carDiveIn = {
  name: "car_dive_in", label: "Lao vào xe (giật cửa, chui vào, sập cửa)", kind: "oneshot", dur: 1.6, base: STAND, expr: "panic",
  hands: [[0, "grip"], [0.16, "open"], [0.72, "grip"], [0.93, "open"]],
  contacts: { L: [[0, 0.2]], R: [[0, 0.26]] },
  events: [{ u: 0.1, name: "door_open" }, { u: 0.4, name: "sit" }, { u: 0.9, name: "door_shut" }],
  keys: [
    { u: 0, pose: { ...STAND, ...arms([[0.25, 0.0, 0.42], [1, -0.4, 0]], null) } },
    { u: 0.3, ease: "out", pose: { ...DIVE } },
    { u: 0.45, pose: { ...CRAWL_IN } },
    { u: 0.72, ease: "inOut", pose: { ...SEATED } },
    { u: 0.8, pose: { ...PULL_LEAN } },
    { u: 0.92, ease: "inOut", pose: { ...CAR_SEAT, upChestRot: [0.1, 0.1, 0], ...arms([[0.25, -0.1, 0.25], [1, -0.3, -0.2]], [[-0.12, -0.26, 0.3], [-1, -0.3, -0.2]]) } },
    { u: 1, pose: { ...SEATED } },
  ],
};
// ===================================================================================================================
// Wave 6b-2: the high places — up a cab step, over a dropped tailgate into a pickup bed, standing in the bed. The way out is
// the way in played backwards (`reverseClip`): down a truck step facing the cab, back over the tailgate — and the door / the
// tailgate shut at the end. The body's path (up the step, onto the tailgate …) is the engine's floor ride (motion-board.js).
// ===================================================================================================================
/** The clip played backwards (keys, contacts, hand shapes, events: door_open <-> door_shut, sit <-> stand). */
export function reverseClip(c, name, label) {
  // (a key's ease is the way INTO it: backwards, the way into key i is the old way into the key after it — speeding up
  //  becomes slowing down)
  const EZ = { in: "out", out: "in" };
  const keys = c.keys.slice().reverse().map((k, i) => {
    const e = i ? c.keys[c.keys.length - i].ease : undefined;
    return { ...k, u: +(1 - k.u).toFixed(4), ease: EZ[e] || e };
  });
  const flip = (w) => (w || []).map(([a, b]) => [+(1 - b).toFixed(4), +(1 - a).toFixed(4)]).reverse();
  const tags = (list) => {
    if (!Array.isArray(list)) return list;
    const out = [];
    for (let i = list.length - 1; i >= 0; i--) out.push([i === list.length - 1 ? 0 : +(1 - list[i + 1][0]).toFixed(4), list[i][1]]);
    return out;
  };
  const SW = { door_open: "door_shut", door_shut: "door_open", sit: "stand", stand: "sit", tailgate_down: "tailgate_up" };
  return {
    ...c, name, label, base: { ...c.base, ...keys[0].pose },
    keys, contacts: c.contacts ? { L: flip(c.contacts.L), R: flip(c.contacts.R) } : c.contacts,
    hands: tags(c.hands), expr: tags(c.expr),
    events: (c.events || []).map((e) => ({ ...e, u: +(1 - e.u).toFixed(4), name: SW[e.name] || e.name })).sort((a, b) => a.u - b.u),
  };
}
/** u windows played backwards (the timing table of a reversed clip). */
const flipTimes = (T) => Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? [+(1 - v[1]).toFixed(4), +(1 - v[0]).toFixed(4)] : v]));

// standing in a moving bed: feet wide, knees soft, weight low; a hand goes on the rail by a `reach` (motion-board `hold`)
const RIDE_STAND = {
  pelvisPos: [0, 0.855, 0], pelvisRot: [0.08, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.04, 0, 0],
  hipL: [-0.2, 0, 0.16], kneeL: 0.38, ankleL: -0.16, hipR: [-0.2, 0, -0.16], kneeR: 0.38, ankleR: -0.16,
  shL: [0.1, 0, 0.18], elL: -0.4, shR: [0.1, 0, -0.18], elR: -0.4,
};
const standRide = {
  name: "stand_ride", label: "Đứng trên thùng xe (chân rộng, gối chùng)", kind: "pose", dur: 3.6, base: RIDE_STAND, expr: "focused",
  keys: [
    { u: 0, pose: { ...RIDE_STAND } },
    { u: 0.35, pose: { pelvisPos: [0.01, 0.85, 0], upChestRot: [0.04, 0.08, 0], headRot: [-0.02, 0.25, 0] } },
    { u: 0.7, pose: { pelvisPos: [-0.01, 0.855, 0], upChestRot: [0.03, -0.05, 0], headRot: [-0.05, -0.15, 0] } },
    { u: 1, pose: { ...RIDE_STAND } },
  ],
};

// --- over a dropped tailgate (facing the bed): drop it, hands on its end, hop a knee up, the other knee, stand in the bed
export const CLIMB_TIMES = {
  // (bed: the climb, then two careful steps up the bed to the cab, the hands on its roof)
  bed_climb: { dur: 4.2, gate: [0.0, 0.143], drop: [0.043, 0.157], hands: [0.2, 0.36], ride: [0.243, 0.257], ground: 0.286, off: 0.286, hop: 0.33, knee: 0.371, kneel: 0.457, up: 0.557, spot: 0.93, hold: 0.9 },
  // (cab: up the step, in, the door pulled shut from the doorway — sitting, the open door is out of reach — then down
  //  into the seat)
  cab_climb_in: { dur: 3.6, handle: [0.0, 0.18], open: [0.05, 0.22], step: [0.18, 0.3], ride: [0.31, 0.33], ground: 0.4, off: 0.44, tread: 0.52, floor: 0.64, tread0: 0.41, tread1: 0.57, grab: [0.28, 0.56], grab2: [0.4, 0.62], pull: [0.64, 0.82], shut: [0.7, 0.8], sit: [0.82, 0.96] },
};
CLIMB_TIMES.bed_climb_out = flipTimes(CLIMB_TIMES.bed_climb);
CLIMB_TIMES.cab_climb_out = flipTimes(CLIMB_TIMES.cab_climb_in);
const KNEE_UP = {
  pelvisPos: [0, 0.5, -0.04], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.35, 0, 0],
  // (the near shin flat on the gate, the foot out over its end; the other knee coming up behind)
  hipR: [-0.5, 0, -0.06], kneeR: 1.55, ankleR: 0.5, hipL: [0.3, 0, 0.08], kneeL: 1.2, ankleL: 0.4,
  ...arms([[0.18, -0.36, 0.3], [1, -0.3, -0.2]], [[-0.18, -0.36, 0.3], [-1, -0.3, -0.2]]),
};
// the hop up onto the gate: the arms push, the near knee drives up toward the gate's top, the other leg pushes off the
// ground and trails extended (toe down)
const HOP = {
  pelvisPos: [0, 0.62, -0.03], pelvisRot: [0.5, 0, 0], lowSpineRot: [0.32, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.35, 0, 0],
  hipR: [-1.85, 0, -0.06], kneeR: 2.6, ankleR: 0.4, hipL: [0.3, 0, 0.08], kneeL: 0.25, ankleL: 0.5,
  ...arms([[0.18, -0.2, 0.32], [1, -0.3, -0.2]], [[-0.18, -0.2, 0.32], [-1, -0.3, -0.2]]),
};
const KNEEL = {
  ...KNEE_UP, pelvisPos: [0, 0.48, -0.04], pelvisRot: [0.4, 0, 0], lowSpineRot: [0.2, 0, 0], headRot: [-0.2, 0, 0],
  // (both shins flat on the gate, the feet out behind)
  hipR: [-0.38, 0, -0.06], kneeR: 1.55, ankleR: 0.5, hipL: [-0.38, 0, 0.06], kneeL: 1.55, ankleL: 0.5,
};
const CROUCH_LOAD = {
  pelvisPos: [0, 0.74, -0.06], pelvisRot: [0.5, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.4, 0, 0],
  hipL: [-0.75, 0, 0.1], kneeL: 1.0, ankleL: -0.3, hipR: [-0.75, 0, -0.1], kneeR: 1.0, ankleR: -0.3,
  ...arms([[0.2, 0.05, 0.4], [1, -0.4, 0]], [[-0.2, 0.05, 0.4], [-1, -0.4, 0]]),
};
const bedClimb = {
  name: "bed_climb", label: "Trèo lên thùng bán tải (hạ cửa hậu, lên tới cabin)", kind: "oneshot", dur: 4.2, base: STAND, expr: "focused",
  hands: [[0, "grip"], [0.157, "open"], [0.2, "flat"], [0.357, "open"], [0.9, "grip"]],
  contacts: { L: [[0, 0.295]], R: [[0, 0.27]] },
  events: [{ u: 0.13, name: "tailgate_down" }, { u: 0.371, name: "land" }],
  keys: [
    { u: 0, pose: { ...STAND, ...arms([[0.2, 0.3, 0.36], [1, -0.4, 0]], [[-0.2, 0.3, 0.36], [-1, -0.4, 0]]) } },
    { u: 0.086, pose: { ...STAND, lowSpineRot: [0.16, 0, 0], upChestRot: [0.06, 0, 0], ...arms([[0.2, 0.32, 0.4], [1, -0.4, 0]], [[-0.2, 0.32, 0.4], [-1, -0.4, 0]]) } },
    { u: 0.157, pose: { ...STAND, pelvisPos: [0, 0.85, -0.02], lowSpineRot: [0.2, 0, 0], headRot: [0.15, 0, 0], ...arms([[0.2, 0.0, 0.4], [1, -0.4, 0]], [[-0.2, 0.0, 0.4], [-1, -0.4, 0]]) } },
    { u: 0.214, pose: { ...STAND, lowSpineRot: [0.3, 0, 0], pelvisRot: [0.2, 0, 0], ...arms([[0.2, 0.0, 0.42], [1, -0.4, 0]], [[-0.2, 0.0, 0.42], [-1, -0.4, 0]]) } },
    { u: 0.286, ease: "inOut", pose: { ...CROUCH_LOAD } },
    { u: 0.33, ease: "inOut", pose: { ...HOP } },
    { u: 0.371, ease: "inOut", pose: { ...KNEE_UP } },
    { u: 0.457, ease: "inOut", pose: { ...KNEEL } },
    { u: 0.557, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.85, 0], kneeL: 0.35, kneeR: 0.35, lowSpineRot: [0.1, 0, 0] } },
    // (two careful steps up the bed: left, pass, right, together — the hands go up to the cab roof)
    { u: 0.65, pose: { ...STAND, pelvisPos: [0, 0.85, 0], hipL: [-0.42, 0, 0.08], kneeL: 0.25, ankleL: 0.05, hipR: [0.22, 0, -0.07], kneeR: 0.3, ankleR: -0.25 } },
    { u: 0.74, pose: { ...STAND, pelvisPos: [0, 0.87, 0], hipL: [-0.05, 0, 0.07], kneeL: 0.1, hipR: [-0.35, 0, -0.07], kneeR: 0.95, ankleR: 0.1 } },
    { u: 0.83, pose: { ...STAND, pelvisPos: [0, 0.85, 0], hipR: [-0.42, 0, -0.08], kneeR: 0.25, ankleR: 0.05, hipL: [0.22, 0, 0.07], kneeL: 0.3, ankleL: -0.25, ...arms([[0.2, 0.25, 0.4], [1, -0.4, 0]], [[-0.2, 0.25, 0.4], [-1, -0.4, 0]]) } },
    { u: 0.93, ease: "inOut", pose: { ...RIDE_STAND, ...arms([[0.18, 0.2, 0.45], [1, -0.4, 0]], [[-0.18, 0.2, 0.45], [-1, -0.4, 0]]) } },
    { u: 1, pose: { ...RIDE_STAND, ...arms([[0.18, 0.2, 0.45], [1, -0.4, 0]], [[-0.18, 0.2, 0.45], [-1, -0.4, 0]]) } },
  ],
};

// --- up a cab step (facing the cab, hands on the grab handles): a foot on the tread, up, in, turn, down into the seat
const FOOT_UP = {
  pelvisPos: [0, 0.9, -0.05], pelvisRot: [0.25, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.15, 0, 0],
  hipR: [-1.75, 0, -0.08], kneeR: 1.85, ankleR: 0.1, hipL: [0.05, 0, 0.06], kneeL: 0.15, ankleL: -0.25,
  // (the far hand down at the side until it takes the rear post — and back down there after, getting out)
  ...arms([[0.22, 0.42, 0.3], [1, -0.4, 0]], null), shR: STAND.shR, elR: STAND.elR,
};
const STEP_ON = {
  pelvisPos: [0, 0.86, -0.04], pelvisRot: [0.2, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.04, 0, 0], headRot: [0.05, 0, 0],
  // (the trailing leg hangs under the body, toe down — kicked back it would hit the open door)
  hipR: [-0.3, 0, -0.06], kneeR: 0.4, ankleR: -0.1, hipL: [-0.12, 0, 0.0], kneeL: 0.5, ankleL: 0.4,
  ...arms([[0.22, 0.3, 0.25], [1, -0.4, 0]], [[-0.22, 0.22, 0.25], [-1, -0.4, 0]]),
};
const CAB_STAND = {
  pelvisPos: [0, 0.8, 0], pelvisRot: [0.32, 0, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.1, 0, 0],
  hipL: [-0.4, 0, 0.08], kneeL: 0.55, ankleL: -0.15, hipR: [-0.3, 0, -0.08], kneeR: 0.45, ankleR: -0.15,
  ...arms([[0.22, 0.2, 0.2], [1, -0.4, 0]], [[-0.22, 0.1, 0.2], [-1, -0.4, 0]]),
};
// pulling the door shut from the doorway: the chest turned out toward the hinge side, the near arm out and back
const CAB_PULL = { ...CAB_STAND, pelvisRot: [0.2, 0.15, 0], lowSpineRot: [0.15, 0.35, -0.1], upChestRot: [0.05, 0.45, -0.08], headRot: [0, 0.7, 0] };
const cabClimbIn = {
  name: "cab_climb_in", label: "Leo lên cabin cao (bậc, tay nắm, đóng cửa, ngồi)", kind: "oneshot", dur: 3.6, base: STAND, expr: "focused",
  hands: [[0, "open"], [0.03, "grip"], [0.18, "open"], [0.28, "grip"], [0.84, "open"]],
  contacts: { L: [[0, 0.05], [0.12, 0.18], [0.24, 0.44]], R: [[0, 0.2], [0.27, 0.36]] },
  events: [{ u: 0.15, name: "door_open" }, { u: 0.79, name: "door_shut" }, { u: 0.95, name: "sit" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.09, pose: { ...STAND, upChestRot: [0.05, 0.1, 0], headRot: [0.05, 0.2, 0], ...arms([[0.26, 0.05, 0.42], [1, -0.4, 0]], null) } },
    { u: 0.2, pose: { ...STAND, headRot: [0.1, 0.2, 0] } },
    { u: 0.28, pose: { ...STAND, pelvisPos: [0, 0.85, 0], ...arms([[0.22, 0.42, 0.3], [1, -0.4, 0]], null) } },
    { u: 0.4, ease: "inOut", pose: { ...FOOT_UP } },
    { u: 0.52, ease: "inOut", pose: { ...STEP_ON } },
    { u: 0.64, ease: "inOut", pose: { ...CAB_STAND } },
    { u: 0.73, ease: "inOut", pose: { ...CAB_PULL } },
    { u: 0.82, ease: "inOut", pose: { ...CAB_STAND } },
    { u: 0.96, ease: "inOut", pose: { ...SEATED } },
    { u: 1, pose: { ...SEATED } },
  ],
};
const CAB_OPEN_IN = {
  name: "cab_open_in", label: "Leo lên cabin mở (bậc, tay nắm, ngồi vào ghế)", kind: "oneshot", dur: 2.8, base: STAND, expr: "focused",
  hands: [[0, "open"], [0.06, "grip"], [0.85, "open"]],
  contacts: { L: [[0, 0.22]], R: [[0, 0.14]] },
  events: [{ u: 0.28, name: "step_up" }, { u: 0.92, name: "sit" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.14, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.85, 0], ...arms([[0.22, 0.42, 0.3], [1, -0.4, 0]], null) } },
    { u: 0.32, ease: "inOut", pose: { ...FOOT_UP } },
    { u: 0.5, ease: "inOut", pose: { ...STEP_ON } },
    { u: 0.7, ease: "inOut", pose: { ...CAB_STAND } },
    { u: 0.92, ease: "inOut", pose: { ...SEATED } },
    { u: 1, pose: { ...SEATED } },
  ],
};
CLIMB_TIMES.cab_open_in = { dur: 2.8, step: [0.05, 0.24], ride: [0.24, 0.28], ground: 0.24, off: 0.26, tread: 0.38, floor: 0.62, tread0: 0.32, tread1: 0.44, grab: [0.06, 0.66], grab2: [0.22, 0.7], sit: [0.72, 0.95] };
CLIMB_TIMES.cab_open_out = flipTimes(CLIMB_TIMES.cab_open_in);

export const HATCH_TIMES = {
  hatch_in: { dur: 3.4, handle: [0.06, 0.22], open: [0.06, 0.26], rim: [0.58, 0.76], roofOff: 0.34, ride: [0.0, 0.04], drop: [0.18, 0.66], seat: [0.68, 0.92] },
  hatch_drop_in: { dur: 3.8, handle: [0.06, 0.22], open: [0.06, 0.26], rim: [0.54, 0.76], roofOff: 0.32, ride: [0.0, 0.04], drop: [0.18, 0.72], seat: [0.74, 0.96] },
};
HATCH_TIMES.hatch_out = flipTimes(HATCH_TIMES.hatch_in);
HATCH_TIMES.hatch_climb_out = flipTimes(HATCH_TIMES.hatch_drop_in);

const HATCH_GUNNER_POSE = {
  pelvisPos: [0, 0.48, 0], pelvisRot: [0.05, 0, 0], lowSpineRot: [0.04, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.04, 0, 0],
  hipL: [-0.1, 0, 0.08], kneeL: 0.15, ankleL: -0.05, hipR: [-0.1, 0, -0.08], kneeR: 0.15, ankleR: -0.05,
  ...arms([[0.22, 0.12, 0.36], [1, -0.45, 0]], [[-0.22, 0.12, 0.36], [-1, -0.45, 0]]),
};
const hatchIn = {
  name: "hatch_in", label: "Mở cửa nóc xe bọc thép rồi tụt vào tháp pháo", kind: "oneshot", dur: 3.4, base: STAND, expr: "focused",
  hands: [[0, "open"], [0.04, "grip"], [0.26, "open"], [0.3, "grip"], [0.76, "open"]],
  contacts: { L: [], R: [] },
  events: [{ u: 0.16, name: "hatch_open" }, { u: 0.78, name: "hatch_settled" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.12, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.54, 0], pelvisRot: [0.58, 0, 0], lowSpineRot: [0.42, 0, 0], headRot: [-0.28, 0, 0], hipL: [-1.15, 0, 0.12], kneeL: 1.9, ankleL: -0.55, hipR: [-1.15, 0, -0.12], kneeR: 1.9, ankleR: -0.55, ...arms([[0.18, -0.22, 0.36], [1, -0.4, 0]], null) } },
    { u: 0.28, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.62, 0], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.22, 0, 0], hipL: [-0.95, 0, 0.1], kneeL: 1.55, ankleL: -0.4, hipR: [-0.95, 0, -0.1], kneeR: 1.55, ankleR: -0.4, ...arms([[0.22, 0.2, 0.36], [1, -0.4, 0]], [[-0.22, 0.2, 0.36], [-1, -0.4, 0]]) } },
    { u: 0.45, ease: "inOut", pose: { ...CROUCH_LOAD, pelvisPos: [0, 0.52, 0], ...arms([[0.24, -0.15, 0.3], [1, -0.5, 0]], [[-0.24, -0.15, 0.3], [-1, -0.5, 0]]) } },
    { u: 0.68, ease: "inOut", pose: { pelvisPos: [0, 0.48, 0], pelvisRot: [0.1, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.06, 0, 0], hipL: [-0.25, 0, 0.08], kneeL: 0.35, ankleL: 0.05, hipR: [-0.25, 0, -0.08], kneeR: 0.35, ankleR: 0.05, ...arms([[0.24, -0.05, 0.3], [1, -0.5, 0]], [[-0.24, -0.05, 0.3], [-1, -0.5, 0]]) } },
    { u: 0.92, ease: "inOut", pose: { ...HATCH_GUNNER_POSE } },
    { u: 1, pose: { ...HATCH_GUNNER_POSE } },
  ],
};
const hatchDropIn = {
  ...hatchIn, name: "hatch_drop_in", label: "Tụt hẳn qua cửa nóc xuống ghế lái trong xe", dur: 3.8,
  keys: [
    ...hatchIn.keys.slice(0, 5),
    { u: 0.85, ease: "inOut", pose: { ...SEATED, pelvisPos: [0, 0.52, 0] } },
    { u: 1, pose: { ...SEATED } },
  ],
};

export const ROOF_TIMES = {
  roof_climb: { dur: 3.2, step: [0.06, 0.24], grabLow: [0.06, 0.3], grab: [0.38, 0.6], off: 0.28, ride: [0.28, 0.32], tread: 0.38, hop: 0.5, kneel: 0.62, up: 0.78, stand: 0.94 },
};
ROOF_TIMES.roof_climb_out = flipTimes(ROOF_TIMES.roof_climb);

const ROOF_CROUCH_POSE = {
  pelvisPos: [0, 0.58, 0], pelvisRot: [0.28, 0, 0], lowSpineRot: [0.18, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.24, 0, 0],
  hipL: [-0.95, 0, 0.14], kneeL: 1.45, ankleL: -0.42, hipR: [-0.75, 0, -0.14], kneeR: 1.15, ankleR: -0.35,
  ...arms([[0.2, 0.15, 0.38], [1, -0.5, 0]], [[-0.2, 0.15, 0.38], [-1, -0.5, 0]]),
};
const roofClimb = {
  name: "roof_climb", label: "Trèo lên nóc xe (bám gờ nóc, bước cản sau, đứng vững)", kind: "oneshot", dur: 3.2, base: STAND, expr: "focused",
  hands: [[0, "open"], [0.08, "grip"], [0.64, "open"]],
  contacts: { L: [[0, 0.29]], R: [[0, 0.24]] },
  events: [{ u: 0.28, name: "step_up" }, { u: 0.6, name: "land" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.14, ease: "inOut", pose: { ...STAND, lowSpineRot: [0.12, 0, 0], headRot: [0.22, 0, 0], ...arms([[0.2, 0.45, 0.32], [1, -0.35, 0]], [[-0.2, 0.45, 0.32], [-1, -0.35, 0]]) } },
    { u: 0.32, ease: "inOut", pose: { ...FOOT_UP, headRot: [0.2, 0, 0], ...arms([[0.2, 0.42, 0.32], [1, -0.35, 0]], [[-0.2, 0.42, 0.32], [-1, -0.35, 0]]) } },
    { u: 0.48, ease: "inOut", pose: { ...HOP } },
    { u: 0.6, ease: "inOut", pose: { ...KNEE_UP } },
    { u: 0.76, ease: "inOut", pose: { ...ROOF_CROUCH_POSE } },
    { u: 0.92, ease: "inOut", pose: { ...RIDE_STAND } },
    { u: 1, pose: { ...RIDE_STAND } },
  ],
};
const roofStand = {
  name: "roof_stand", label: "Đứng giữ thăng bằng trên nóc xe", kind: "pose", dur: 3.6, base: RIDE_STAND, expr: "focused",
  keys: [
    { u: 0, pose: { ...RIDE_STAND } },
    { u: 0.4, pose: { pelvisPos: [0.012, 0.85, 0], upChestRot: [0.04, 0.1, 0], headRot: [-0.04, 0.28, 0] } },
    { u: 0.75, pose: { pelvisPos: [-0.012, 0.855, 0], upChestRot: [0.03, -0.08, 0], headRot: [-0.04, -0.2, 0] } },
    { u: 1, pose: { ...RIDE_STAND } },
  ],
};
const roofCrouch = {
  name: "roof_crouch", label: "Cúi thấp giữ thăng bằng trên nóc xe", kind: "pose", dur: 3.0, base: ROOF_CROUCH_POSE, expr: "focused",
  keys: [
    { u: 0, pose: { ...ROOF_CROUCH_POSE } },
    { u: 0.5, pose: { ...ROOF_CROUCH_POSE, headRot: [-0.22, 0.22, 0] } },
    { u: 1, pose: { ...ROOF_CROUCH_POSE } },
  ],
};

export const TRUCK_CLIMB_TIMES = {
  truck_climb: { dur: 3.8, open: [0.0, 0.2], hands: [0.36, 0.5], ride: [0.22, 0.26], ground: 0.26, off: 0.28, step: 0.34, hop: 0.44, kneel: 0.56, up: 0.7, spot: 0.94, hold: 0.9 },
};
TRUCK_CLIMB_TIMES.truck_climb_out = flipTimes(TRUCK_CLIMB_TIMES.truck_climb);
const truckClimb = {
  ...bedClimb, name: "truck_climb", label: "Trèo lên thùng xe tải lớn (mở cửa/bửng, bước vào thùng)", dur: 3.8,
  events: [{ u: 0.14, name: "tailgate_down" }, { u: 0.42, name: "land" }],
};

const CLIMB_CLIPS = [
  bedClimb, cabClimbIn, mirrorClip(cabClimbIn, "cab_climb_in_m", cabClimbIn.label + " (bên kia)"),
  CAB_OPEN_IN, mirrorClip(CAB_OPEN_IN, "cab_open_in_m", CAB_OPEN_IN.label + " (bên kia)"),
  hatchIn, reverseClip(hatchIn, "hatch_out", "Trèo từ cửa nóc xe bọc thép ra ngoài"),
  hatchDropIn, reverseClip(hatchDropIn, "hatch_climb_out", "Trèo từ ghế trong xe lên qua cửa nóc"),
  roofClimb, reverseClip(roofClimb, "roof_climb_out", "Trèo từ nóc xe xuống đất"),
  roofStand, roofCrouch,
  truckClimb, reverseClip(truckClimb, "truck_climb_out", "Trèo từ thùng xe tải lớn xuống đất"),
];
CLIMB_CLIPS.push(reverseClip(bedClimb, "bed_climb_out", "Leo xuống thùng bán tải (nâng cửa hậu)"));
CLIMB_CLIPS.push(reverseClip(cabClimbIn, "cab_climb_out", "Leo xuống cabin cao (quay mặt vào xe)"));
CLIMB_CLIPS.push(reverseClip(CLIMB_CLIPS[2], "cab_climb_out_m", "Leo xuống cabin cao (bên kia)"));
CLIMB_CLIPS.push(reverseClip(CAB_OPEN_IN, "cab_open_out", "Leo xuống cabin mở (quay mặt vào xe)"));
CLIMB_CLIPS.push(reverseClip(CLIMB_CLIPS[4], "cab_open_out_m", "Leo xuống cabin mở (bên kia)"));

// ===================================================================================================================
// Wave 6c: two wheels (the kit's `motorbike` family: cruiser, dirt, street, scooter, bicycle). The rider sits astride the
// seat (motion.ride, the pelvis on `seat_driver`), leans WITH the machine (the ride follows its frame: the lean into a
// turn, motion-vehicle.js), hands on the grips and feet on the pegs / the turning pedals by reaches the engine writes
// (motion-board.js: feet on the pegs while it moves, the left foot down at a stop — the machine leans onto it).
//   bike_ride        seated astride, a little forward, eyes ahead
//   bike_tuck        flat out: chest down to the tank, head up
//   bike_look_back   a look over the right shoulder (the hands stay on the grips)
//   pillion_ride     the one behind: upright, the arms round the rider's waist (reaches)
//   bike_mount       from the machine's LEFT: hands on the grips, pulls it upright off the kickstand, the right leg swings
//                    back and over the seat, stands astride, sits; `bike_dismount` = played backwards
// ===================================================================================================================
const BIKE_SEAT = {
  pelvisPos: [0, 0.62, 0], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.2, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.35, 0, 0],
  hipL: [-1.25, 0, 0.25], kneeL: 1.5, ankleL: 0.05, hipR: [-1.25, 0, -0.25], kneeR: 1.5, ankleR: 0.05,
  ...arms([[0.22, -0.02, 0.42], [1, -0.6, -0.1]], [[-0.22, -0.02, 0.42], [-1, -0.6, -0.1]]),
};
const bikeRide = {
  name: "bike_ride", label: "Lái xe máy / xe đạp (ngồi dạng chân, nghiêng theo xe)", kind: "pose", dur: 5, base: BIKE_SEAT,
  expr: "focused", hands: "grip", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.35, 0, 0] } },
    { u: 0.45, pose: { headRot: [-0.37, 0.1, 0] } },
    { u: 0.8, pose: { headRot: [-0.34, -0.07, 0] } },
  ],
};
const BIKE_TUCK = { ...BIKE_SEAT, pelvisRot: [0.55, 0, 0], lowSpineRot: [0.42, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.8, 0, 0] };
const bikeTuck = {
  name: "bike_tuck", label: "Rạp người phóng hết ga", kind: "pose", dur: 4, base: BIKE_TUCK, expr: "focused", hands: "grip", seat: true,
  keys: [{ u: 0, pose: { headRot: [-0.8, 0, 0] } }, { u: 0.5, pose: { headRot: [-0.82, 0.05, 0] } }],
};
const bikeLookBack = {
  name: "bike_look_back", label: "Ngoái lại sau khi đang lái xe", kind: "pose", dur: 3,
  base: { ...BIKE_SEAT, pelvisRot: [0.2, 0, 0], lowSpineRot: [0.15, -0.2, 0], upChestRot: [0.04, -0.45, 0], headRot: [-0.15, -1.0, 0] },
  expr: "focused", hands: "grip", seat: true,
  keys: [{ u: 0, pose: { headRot: [-0.15, -1.0, 0] } }, { u: 0.5, pose: { headRot: [-0.12, -1.08, 0.04] } }],
};
const PILLION_SEAT = {
  ...BIKE_SEAT, pelvisRot: [0.12, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.1, 0, 0],
  hipL: [-1.1, 0, 0.3], kneeL: 1.7, hipR: [-1.1, 0, -0.3], kneeR: 1.7,
  ...arms([[0.2, -0.1, 0.3], [1, -0.4, -0.2]], [[-0.2, -0.1, 0.3], [-1, -0.4, -0.2]]),
};
const pillionRide = {
  name: "pillion_ride", label: "Ngồi sau xe máy (ôm eo người lái)", kind: "pose", dur: 6, base: PILLION_SEAT, expr: "calm", hands: "open", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.1, 0, 0] } },
    { u: 0.35, pose: { headRot: [-0.08, 0.5, 0] } },
    { u: 0.7, pose: { headRot: [-0.1, -0.25, 0] } },
  ],
};
export const BIKE_TIMES = {
  // bars: the near hand goes on its grip (far: the far hand takes its grip as the body leans over to swing the leg); lift: pulls it upright off the kickstand (the stand folds up); swing: the right leg
  // back, over the seat, down on the far side (the root goes across); seat: the seat ride takes the pelvis down onto it
  bike_mount: { dur: 2.4, bars: [0.03, 0.16], lift: [0.14, 0.3], swing: [0.44, 0.7], seat: [0.71, 0.88], far: [0.36, 0.48] },
};
BIKE_TIMES.bike_dismount = flipTimes(BIKE_TIMES.bike_mount);
const MOUNT_LEAN = { ...STAND, pelvisPos: [0, 0.855, 0], pelvisRot: [0.06, 0, 0], lowSpineRot: [0.05, -0.1, -0.08], upChestRot: [0.03, -0.15, -0.06], headRot: [0, -0.1, 0] };
const SWING_BACK = {
  pelvisPos: [0, 0.84, 0], pelvisRot: [0.25, 0, 0], lowSpineRot: [0.1, 0, -0.08], upChestRot: [0.04, 0, 0], headRot: [-0.3, 0, 0],
  hipL: [-0.05, 0, 0.12], kneeL: 0.15, ankleL: -0.1, hipR: [0.7, 0, -1.2], kneeR: 1.5, ankleR: 0.3,
};
const SWING_OVER = { ...SWING_BACK, hipR: [0.2, 0, -1.4], kneeR: 1.2, ankleR: 0.2 };
const STRADDLE = {
  pelvisPos: [0, 0.83, 0], pelvisRot: [0.22, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.2, 0, 0],
  hipL: [-0.12, 0, 0.2], kneeL: 0.3, ankleL: -0.15, hipR: [-0.12, 0, -0.2], kneeR: 0.3, ankleR: -0.15,
};
const SIT_ASTRIDE = {
  pelvisPos: [0, 0.7, 0], pelvisRot: [0.22, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.25, 0, 0],
  hipL: [-0.75, 0, 0.28], kneeL: 0.8, ankleL: -0.1, hipR: [-0.75, 0, -0.28], kneeR: 0.8, ankleR: -0.1,
};
const BARS = arms([[0.22, -0.02, 0.42], [1, -0.6, -0.1]], [[-0.22, -0.02, 0.42], [-1, -0.6, -0.1]]);
const bikeMount = {
  name: "bike_mount", label: "Lên xe máy / xe đạp (gạt chân chống, vắt chân qua yên)", kind: "oneshot", dur: 2.4, base: STAND, expr: "focused",
  hands: [[0, "open"], [0.1, "grip"]],
  // (the feet are let go once it stands astride: the engine's reaches put them on the ground spot / the peg — a tall seat
  //  lifts the pelvis above a standing one's, a planted foot would hold it down)
  // (the swung leg is not planted again: it comes down by the clip and the engine's reach takes it — 6c-2)
  contacts: { L: [[0, 0.7]], R: [[0, 0.36]] },
  events: [{ u: 0.26, name: "stand_up" }, { u: 0.86, name: "sit" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.14, ease: "inOut", pose: { ...MOUNT_LEAN, ...arms([[0.22, -0.02, 0.42], [1, -0.6, -0.1]], null) } },
    { u: 0.3, ease: "inOut", pose: { ...MOUNT_LEAN, pelvisPos: [0, 0.84, 0], ...arms([[0.22, -0.02, 0.42], [1, -0.6, -0.1]], null) } },
    { u: 0.4, ease: "inOut", pose: { ...SWING_BACK, pelvisPos: [0, 0.87, 0], pelvisRot: [0.45, 0, 0], hipL: [-0.4, 0, 0.12], kneeL: 0.1, hipR: [1.0, 0, -0.3], kneeR: 1.45, ...BARS } },
    { u: 0.48, ease: "inOut", pose: { ...SWING_BACK, pelvisPos: [0, 0.87, 0], pelvisRot: [0.55, 0, 0], hipL: [-0.5, 0, 0.12], kneeL: 0.1, hipR: [1.1, 0, -0.95], kneeR: 1.1, ...BARS } },
    { u: 0.58, ease: "inOut", pose: { ...SWING_OVER, pelvisPos: [0, 0.87, 0], pelvisRot: [0.45, 0, 0], hipL: [-0.4, 0, 0.2], kneeL: 0.1, hipR: [0.6, 0, -1.45], kneeR: 0.8, ...BARS } },
    { u: 0.7, ease: "inOut", pose: { ...STRADDLE, ...BARS } },
    { u: 0.88, ease: "inOut", pose: { ...SIT_ASTRIDE, ...BARS } },
    { u: 1, pose: { ...SIT_ASTRIDE, ...BARS } },
  ],
};
// --- wave 6c-2: thrown off in a crash (motion-board.js bikeThrown: the root path out over the bars is the engine's, from
// the machine's speed; land 0.21, skid to a stop by 0.72). From the seat: up and out head first, the arms thrown forward,
// the legs trailing; onto the front, a bounce, the skid, lying face down (the end pose = the falls' PRONE: getup_front)
const PRONE = FALL_CLIPS_Z.find((c) => c.name === "z_thrown_fwd").keys.at(-1).pose;
const bikeThrown = {
  name: "bike_thrown", label: "Ngã xe → văng qua tay lái, đập sấp, trượt dài", kind: "oneshot", dur: 1.8, base: BIKE_SEAT,
  expr: [[0, "shout"], [0.3, "panic"]], hands: [[0, "grip"], [0.06, "spread"]],
  contacts: { L: [], R: [] }, events: [{ u: 0.02, name: "hit" }, { u: 0.21, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...BIKE_SEAT, groundK: 0 } },
    // up off the seat, pitched over the bars, the hands still on them a moment
    { u: 0.05, ease: "out", pose: { pelvisPos: [0, 0.82, 0.05], pelvisRot: [0.75, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0, 0, 0], headRot: [-0.7, 0, 0],
      hipL: [-0.6, 0, 0.25], kneeL: 1.0, ankleL: 0.3, hipR: [-0.5, 0, -0.25], kneeR: 0.9, ankleR: 0.3, ...arms([[0.25, 0.05, 0.5], [1, -0.4, 0]], [[-0.25, 0.05, 0.5], [-1, -0.4, 0]]), groundK: 0 } },
    // flying head first: the arms out in front, the legs trailing up behind
    { u: 0.13, pose: { pelvisPos: [0, 1.0, 0], pelvisRot: [1.25, 0, 0.06], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.15, 0, 0], headRot: [-0.7, 0, 0.1],
      hipL: [0.25, 0, 0.2], kneeL: 0.6, ankleL: 0.5, hipR: [0.1, 0, -0.2], kneeR: 0.9, ankleR: 0.5, shL: [-2.5, 0, 0.6], elL: -0.3, shR: [-2.4, 0, -0.7], elR: -0.3, groundK: 0 } },
    { u: 0.21, ease: "in", pose: { pelvisPos: [0, 0.14, 0], pelvisRot: [1.5, 0, 0.1], lowSpineRot: [-0.05, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.3, 0.5, 0],
      hipL: [0.0, 0, 0.14], kneeL: 0.9, ankleL: 0.7, hipR: [0.05, 0, -0.2], kneeR: 0.5, ankleR: 0.7, shL: [-2.6, 0, 0.7], elL: -0.5, shR: [-2.5, 0, -0.6], elR: -0.5, groundK: 1 } },
    { u: 0.29, pose: { pelvisPos: [0, 0.22, 0], kneeL: 0.5, kneeR: 0.9, headRot: [-0.5, 0.3, 0], groundK: 0.6 } },
    { u: 0.38, pose: { pelvisPos: [0, 0.14, 0], kneeL: 0.7, kneeR: 0.6, headRot: [-0.4, 0.5, 0], groundK: 1 } },
    { u: 0.72, pose: { kneeL: 0.2, kneeR: 0.3, hipL: [-0.04, 0, 0.12], hipR: [-0.04, 0, -0.2], shL: [-2.2, 0, 0.8], shR: [-2.1, 0, -0.8] } },
    // (lying flat: the legs down along the ground, not the shins up — 6c-2 pass 2)
    { u: 1, pose: { ...PRONE, kneeL: 0.04, kneeR: 0.08, hipL: [-0.08, 0, 0.12], hipR: [-0.08, 0, -0.2] } },
  ],
};
const BIKE_CLIPS = [bikeRide, bikeTuck, bikeLookBack, pillionRide, bikeMount, bikeThrown];
BIKE_CLIPS.push(reverseClip(bikeMount, "bike_dismount", "Xuống xe máy / xe đạp (vắt chân ra, hạ chân chống)"));
for (const c of BIKE_CLIPS) if (c.events) c.events = c.events.map((e) => (e.name === "stand_up" && c.name === "bike_dismount" ? { ...e, name: "stand_down" } : e));
// (6c-2: the pillion — right behind the rider, it does not bend far over (its chest would go into the rider's back);
//  hands on the rider's waist are the engine's reaches)
{
  const up = (k) => (k.u > 0.32 && k.u < 0.7 ? { ...k, pose: { ...k.pose, pelvisRot: [Math.min(0.3, k.pose.pelvisRot ? k.pose.pelvisRot[0] : 0.3), 0, 0], hipL: [Math.max(-0.28, k.pose.hipL ? k.pose.hipL[0] : -0.2), 0, k.pose.hipL ? k.pose.hipL[2] : 0.12] } } : k);
  const pm = { ...bikeMount, name: "pillion_mount", label: "Lên ngồi sau xe máy (vắt chân qua yên sau)", keys: bikeMount.keys.map(up) };
  BIKE_CLIPS.push(pm, reverseClip(pm, "pillion_dismount", "Xuống khỏi yên sau xe máy"));
  // (6c-2 pass 2: off the pillion peg — both feet leave the ground at 0.3, the body rises on the peg over the backrest)
  //  the leg goes OUT to the side, nearly straight, and over — not kicked back (the backrest is right behind)
  const side = (k) => (k.u > 0.36 && k.u < 0.66 ? { ...k, pose: { ...k.pose, hipR: [0.25, 0, -1.25], kneeR: 0.15 } } : k);
  const pp = { ...pm, name: "pillion_mount_peg", label: "Lên yên sau (bước lên gác chân sau)", contacts: { L: [[0, 0.3]], R: [[0, 0.31]] }, keys: pm.keys.map(side) };
  BIKE_CLIPS.push(pp, reverseClip(pp, "pillion_dismount_peg", "Xuống yên sau (đứng trên gác chân sau rồi bước xuống)"));
}
// (6c-2: from its right — the same, mirrored: the left leg goes over)
BIKE_CLIPS.push(mirrorClip(bikeMount, "bike_mount_r", "Lên xe máy / xe đạp từ bên phải"), mirrorClip(BIKE_CLIPS.find((c) => c.name === "bike_dismount"), "bike_dismount_r", "Xuống xe máy / xe đạp sang bên phải"));
// (6c-2 pass 2: a TALL seat — dirt bike, bicycle: the near foot leaves the ground as the machine is pulled upright and
//  steps up onto its peg / pedal (the engine's reach); the body rises on it (a ride) so the leg clears the saddle)
{
  // (risen on the peg the leg needs less kick behind: the hip extension down a little)
  const less = (k) => (k.u > 0.36 && k.u < 0.66 && k.pose.hipR ? { ...k, pose: { ...k.pose, hipR: [k.pose.hipR[0] * 0.88, k.pose.hipR[1], k.pose.hipR[2]] } } : k);
  const peg = { ...bikeMount, name: "bike_mount_peg", label: "Lên xe yên cao (bước lên gác chân rồi vắt chân)", contacts: { L: [[0, 0.3]], R: [[0, 0.31]] }, keys: bikeMount.keys.map(less) };
  const pegOut = reverseClip(peg, "bike_dismount_peg", "Xuống xe yên cao (đứng trên gác chân rồi bước xuống)");
  BIKE_CLIPS.push(peg, pegOut, mirrorClip(peg, "bike_mount_peg_r", "Lên xe yên cao từ bên phải"), mirrorClip(pegOut, "bike_dismount_peg_r", "Xuống xe yên cao sang bên phải"));
}

const BOARD_CLIPS = [carGetIn, carGetOut, carDiveIn];
const BOARD_MIRRORED = BOARD_CLIPS.map((c) => mirrorClip(c, c.name + "_m", c.label + " (bên kia)"));

export const VEHICLE_CLIPS = [sitDrive, sitRide, sitDriveBack, ...BOARD_CLIPS, ...BOARD_MIRRORED, standRide, ...CLIMB_CLIPS, ...BIKE_CLIPS];
