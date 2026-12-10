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

export const VEHICLE_CLIPS = [sitDrive, sitRide, sitDriveBack];
