// H3 Rail / Train Clips: level platform step-in/out across doorway threshold,
// commuter/metro seat ride, and standing stanchion-pole brace.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { mirrorClip } from "./falls.js";
import { reverseClip } from "./vehicles.js";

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

const flipTimes = (T) =>
  Object.fromEntries(
    Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? [+(1 - v[1]).toFixed(4), +(1 - v[0]).toFixed(4)] : v])
  );

export const TRAIN_BOARD_TIMES = {
  train_step_in: { dur: 1.8, step: [0.18, 0.58], floor: 0.58, settle: [0.64, 0.96] },
};
TRAIN_BOARD_TIMES.train_step_out = flipTimes(TRAIN_BOARD_TIMES.train_step_in);

const TRAIN_SEAT = {
  pelvisPos: [0, 0.58, 0],
  pelvisRot: [-0.12, 0, 0],
  lowSpineRot: [0.10, 0, 0],
  upChestRot: [0.05, 0, 0],
  headRot: [-0.04, 0, 0],
  hipL: [-1.42, -0.04, 0.14],
  kneeL: 1.48,
  ankleL: 0.04,
  hipR: [-1.42, 0.04, -0.14],
  kneeR: 1.48,
  ankleR: 0.04,
  ...arms([[0.15, -0.25, 0.26], [1, -0.4, -0.2]], [[-0.15, -0.25, 0.26], [-1, -0.4, -0.2]]),
};

const POLE_STANCE = {
  ...STAND,
  pelvisPos: [0, 0.88, 0],
  pelvisRot: [0.02, 0, 0],
  lowSpineRot: [0.03, 0, 0],
  upChestRot: [0.02, 0, 0],
  headRot: [-0.02, 0, 0],
  hipL: [-0.10, 0, 0.14],
  kneeL: 0.20,
  ankleL: -0.08,
  hipR: [-0.10, 0, -0.14],
  kneeR: 0.20,
  ankleR: -0.08,
  ...arms([[0.17, -0.24, 0.08], [1, -0.35, -0.2]], [[-0.22, 0.08, 0.30], [-1, -0.5, -0.15]]),
};

const trainStandPole = {
  name: "train_stand_pole",
  label: "Đứng trên tàu (tay vịn cột)",
  kind: "pose",
  dur: 5.5,
  hands: "grip",
  expr: "calm",
  base: POLE_STANCE,
  keys: [
    { u: 0, pose: { headRot: [-0.02, 0, 0] } },
    { u: 0.35, pose: { headRot: [-0.02, 0.24, 0], upChestRot: [0.02, 0.06, 0] } },
    { u: 0.72, pose: { headRot: [-0.03, -0.22, 0], upChestRot: [0.02, -0.05, 0] } },
    { u: 1, pose: { headRot: [-0.02, 0, 0] } },
  ],
};

const trainSitRide = {
  name: "train_sit_ride",
  label: "Ngồi ghế tàu điện / tàu hỏa",
  kind: "pose",
  dur: 6.0,
  seat: true,
  hands: "open",
  expr: "calm",
  base: TRAIN_SEAT,
  keys: [
    { u: 0, pose: { headRot: [-0.04, 0, 0] } },
    { u: 0.32, pose: { headRot: [-0.02, 0.36, 0], upChestRot: [0.05, 0.07, 0] } },
    { u: 0.68, pose: { headRot: [-0.05, -0.30, 0], upChestRot: [0.05, -0.05, 0] } },
    { u: 1, pose: { headRot: [-0.04, 0, 0] } },
  ],
};

const STEP_GAP = {
  ...STAND,
  pelvisPos: [0, 0.85, 0],
  pelvisRot: [0.08, 0, 0],
  lowSpineRot: [0.10, 0, 0],
  upChestRot: [0.04, 0, 0],
  headRot: [-0.10, 0, 0],
  hipL: [-0.56, 0, 0.10],
  kneeL: 0.68,
  ankleL: -0.08,
  hipR: [0.14, 0, -0.10],
  kneeR: 0.24,
  ankleR: -0.16,
  ...arms([[0.18, -0.22, 0.16], [1, -0.3, -0.2]], [[-0.22, -0.12, 0.28], [-1, -0.4, -0.1]]),
};

const trainStepIn = {
  name: "train_step_in",
  label: "Bước từ sân ga qua cửa lên toa tàu",
  kind: "oneshot",
  dur: TRAIN_BOARD_TIMES.train_step_in.dur,
  base: STAND,
  hands: [[0, "open"], [0.65, "grip"]],
  expr: [[0, "focused"]],
  keys: [
    { u: 0, pose: { ...STAND, headRot: [-0.08, 0, 0] } },
    { u: 0.20, ease: "inOut", pose: { ...STAND, lowSpineRot: [0.08, 0, 0], kneeL: 0.22, kneeR: 0.22 } },
    { u: 0.42, ease: "inOut", pose: { ...STEP_GAP } },
    { u: 0.62, ease: "inOut", pose: { ...POLE_STANCE, pelvisPos: [0, 0.86, 0], kneeL: 0.28, kneeR: 0.28 } },
    { u: 1, pose: { ...POLE_STANCE } },
  ],
};
const trainStepOut = reverseClip(trainStepIn, "train_step_out", "Bước từ toa tàu ra sân ga");

const MIRRORED = [
  mirrorClip(trainStepIn, "train_step_in_m", trainStepIn.label + " (đổi bên)"),
  mirrorClip(trainStepOut, "train_step_out_m", trainStepOut.label + " (đổi bên)"),
];

export const RAIL_CLIPS = [trainStandPole, trainSitRide, trainStepIn, trainStepOut, ...MIRRORED];
