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
import { mirrorClip } from "./falls.js";

const D = dimsForRig(null);
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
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
const BOARD_CLIPS = [carGetIn, carGetOut, carDiveIn];
const BOARD_MIRRORED = BOARD_CLIPS.map((c) => mirrorClip(c, c.name + "_m", c.label + " (bên kia)"));

export const VEHICLE_CLIPS = [sitDrive, sitRide, sitDriveBack, ...BOARD_CLIPS, ...BOARD_MIRRORED];
