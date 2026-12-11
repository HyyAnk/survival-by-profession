// H3 Watercraft Clips: seated & standing boat crew/passenger poses, rowing stroke cycle,
// low-pier step-in/out, tall-quay climb-in/out (~1.8 m drop), and large-craft deck boarding.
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

// Boat bench / thwart posture: lower knees & slight forward brace vs car bucket seat
export const BOAT_SEAT = {
  pelvisPos: [0, 0.56, 0],
  pelvisRot: [-0.14, 0, 0],
  lowSpineRot: [0.16, 0, 0],
  upChestRot: [0.08, 0, 0],
  headRot: [-0.08, 0, 0],
  hipL: [-1.45, -0.06, 0.16],
  kneeL: 1.52,
  ankleL: 0.12,
  hipR: [-1.45, 0.06, -0.16],
  kneeR: 1.52,
  ankleR: 0.12,
};

const DECK_STANCE = {
  ...STAND,
  pelvisPos: [0, 0.855, 0],
  pelvisRot: [0.06, 0, 0],
  lowSpineRot: [0.05, 0, 0],
  upChestRot: [0.03, 0, 0],
  headRot: [-0.04, 0, 0],
  hipL: [-0.18, 0, 0.17],
  kneeL: 0.34,
  ankleL: -0.14,
  hipR: [-0.18, 0, -0.17],
  kneeR: 0.34,
  ankleR: -0.14,
};

const ROW_FWD_ARMS = arms([[0.19, -0.06, 0.34], [1, -0.45, -0.15]], [[-0.19, -0.06, 0.34], [-1, -0.45, -0.15]]);
const ROW_PULL_ARMS = arms([[0.22, -0.08, 0.16], [1, -0.5, -0.15]], [[-0.22, -0.08, 0.16], [-1, -0.5, -0.15]]);
const HELM_ARMS = arms([[0.17, 0.02, 0.34], [1, -0.5, -0.15]], [[-0.17, 0.02, 0.34], [-1, -0.5, -0.15]]);
const BENCH_ARMS = arms([[0.24, -0.22, 0.14], [1, -0.3, -0.2]], [[-0.24, -0.22, 0.14], [-1, -0.3, -0.2]]);
const STAND_HELM_ARMS = arms([[0.17, 0.0, 0.34], [1, -0.55, -0.15]], [[-0.17, 0.0, 0.34], [-1, -0.55, -0.15]]);

const boatSitRow = {
  name: "boat_sit_row",
  label: "Chèo thuyền (ngồi kéo mái chèo)",
  kind: "cycle",
  dur: 1.8,
  seat: true,
  hands: "grip",
  expr: "focused",
  base: { ...BOAT_SEAT, ...ROW_FWD_ARMS },
  keys: [
    { u: 0, pose: { pelvisRot: [-0.04, 0, 0], lowSpineRot: [0.22, 0, 0], upChestRot: [0.14, 0, 0], headRot: [-0.18, 0, 0], ...ROW_FWD_ARMS } },
    { u: 0.48, ease: "inOut", pose: { pelvisRot: [-0.26, 0, 0], lowSpineRot: [-0.02, 0, 0], upChestRot: [-0.02, 0, 0], headRot: [0.12, 0, 0], ...ROW_PULL_ARMS } },
    { u: 0.72, ease: "inOut", pose: { pelvisRot: [-0.16, 0, 0], lowSpineRot: [0.10, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.04, 0, 0], ...ROW_PULL_ARMS } },
    { u: 1, pose: { pelvisRot: [-0.04, 0, 0], lowSpineRot: [0.22, 0, 0], upChestRot: [0.14, 0, 0], headRot: [-0.18, 0, 0], ...ROW_FWD_ARMS } },
  ],
};

const boatSitHelm = {
  name: "boat_sit_helm",
  label: "Lái xuồng / ca nô (ngồi giữ lái)",
  kind: "pose",
  dur: 5.5,
  seat: true,
  hands: "grip",
  expr: "focused",
  base: { ...BOAT_SEAT, ...HELM_ARMS },
  keys: [
    { u: 0, pose: { headRot: [-0.08, 0, 0] } },
    { u: 0.35, pose: { headRot: [-0.1, 0.12, 0] } },
    { u: 0.72, pose: { headRot: [-0.06, -0.1, 0] } },
    { u: 1, pose: { headRot: [-0.08, 0, 0] } },
  ],
};

const boatStandHelm = {
  name: "boat_stand_helm",
  label: "Đứng lái tàu (giữ vô lăng)",
  kind: "pose",
  dur: 5.0,
  seat: true,
  hands: "grip",
  expr: "focused",
  base: { ...DECK_STANCE, ...STAND_HELM_ARMS },
  keys: [
    { u: 0, pose: { headRot: [-0.04, 0, 0] } },
    { u: 0.4, pose: { headRot: [-0.05, 0.14, 0], upChestRot: [0.03, 0.04, 0] } },
    { u: 0.8, pose: { headRot: [-0.04, -0.12, 0], upChestRot: [0.03, -0.04, 0] } },
    { u: 1, pose: { headRot: [-0.04, 0, 0] } },
  ],
};

const boatSitRide = {
  name: "boat_sit_ride",
  label: "Ngồi thuyền (hành khách)",
  kind: "pose",
  dur: 6.5,
  seat: true,
  hands: "open",
  expr: "calm",
  base: { ...BOAT_SEAT, ...BENCH_ARMS },
  keys: [
    { u: 0, pose: { headRot: [0.04, 0, 0] } },
    { u: 0.32, pose: { headRot: [0.02, 0.38, 0], upChestRot: [0.07, 0.08, 0] } },
    { u: 0.68, pose: { headRot: [0.04, -0.32, 0], upChestRot: [0.07, -0.06, 0] } },
    { u: 1, pose: { headRot: [0.04, 0, 0] } },
  ],
};

const boatStandDeck = {
  name: "boat_stand_deck",
  label: "Đứng trên boong tàu (chân rộng giữ thăng bằng)",
  kind: "pose",
  dur: 4.5,
  expr: "focused",
  base: DECK_STANCE,
  keys: [
    { u: 0, pose: { ...DECK_STANCE } },
    { u: 0.35, pose: { pelvisPos: [0.012, 0.85, 0], upChestRot: [0.04, 0.1, 0], headRot: [-0.02, 0.22, 0] } },
    { u: 0.72, pose: { pelvisPos: [-0.012, 0.855, 0], upChestRot: [0.03, -0.08, 0], headRot: [-0.04, -0.18, 0] } },
    { u: 1, pose: { ...DECK_STANCE } },
  ],
};

// Timing tables (u in 0..1) consumed by motion-board-water.js
export const WATERCRAFT_BOARD_TIMES = {
  // Low pier -> small boat (~0.25-0.6 m height delta)
  boat_step_in: { dur: 2.2, grab: [0.42, 0.58], step: [0.16, 0.48], deck: 0.48, sit: [0.54, 0.94] },
  // Tall city quay (~1.8 m drop) -> small boat (grab gunwale once lowered onto boat deck level)
  boat_climb_in: { dur: 3.0, brace: [0.04, 0.44], drop: [0.18, 0.64], grab: [0.60, 0.75], deck: 0.64, sit: [0.70, 0.96] },
  // Pier or quay -> large craft (big_boat / cruise_ship) side deck
  boat_board_deck: { dur: 2.4, grab: [0.36, 0.72], step: [0.20, 0.64], deck: 0.62, settle: [0.68, 0.96] },
};
WATERCRAFT_BOARD_TIMES.boat_step_out = flipTimes(WATERCRAFT_BOARD_TIMES.boat_step_in);
WATERCRAFT_BOARD_TIMES.boat_climb_out = flipTimes(WATERCRAFT_BOARD_TIMES.boat_climb_in);
WATERCRAFT_BOARD_TIMES.boat_alight_deck = flipTimes(WATERCRAFT_BOARD_TIMES.boat_board_deck);

// Boarding authored assuming the boat gunwale/deck lies on the actor's LEFT (+x) or straight ahead (+z),
// with `_m` mirrorClip variants generated automatically for opposite side berths.
const STEP_IN_POSE = {
  pelvisPos: [0, 0.78, 0],
  pelvisRot: [0.14, 0, 0],
  lowSpineRot: [0.18, 0, 0],
  upChestRot: [0.08, 0, 0],
  headRot: [-0.18, 0, 0],
  hipL: [-0.88, -0.06, 0.14],
  kneeL: 1.05,
  ankleL: -0.1,
  hipR: [0.12, 0, -0.08],
  kneeR: 0.48,
  ankleR: -0.25,
  ...arms([[0.22, -0.18, 0.25], [1, -0.4, 0]], [[-0.2, -0.25, 0.15], [-1, -0.4, 0]]),
};

const boatStepIn = {
  name: "boat_step_in",
  label: "Bước từ bến xuống thuyền nhỏ",
  kind: "oneshot",
  dur: WATERCRAFT_BOARD_TIMES.boat_step_in.dur,
  seat: true,
  base: { ...STAND },
  hands: [[0, "open"], [0.08, "grip"], [0.62, "open"]],
  expr: [[0, "focused"]],
  keys: [
    { u: 0, pose: { ...STAND, lowSpineRot: [0.12, 0, 0], headRot: [-0.16, 0, 0] } },
    { u: 0.22, ease: "inOut", pose: { ...STEP_IN_POSE } },
    { u: 0.48, ease: "inOut", pose: { ...DECK_STANCE, pelvisPos: [0, 0.62, 0], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.28, 0, 0], headRot: [-0.22, 0, 0], kneeL: 0.95, kneeR: 0.95 } },
    { u: 0.72, ease: "inOut", pose: { ...BOAT_SEAT, ...BENCH_ARMS, pelvisRot: [-0.08, 0, 0], lowSpineRot: [0.22, 0, 0] } },
    { u: 1, pose: { ...BOAT_SEAT, ...HELM_ARMS } },
  ],
};
const boatStepOut = reverseClip(boatStepIn, "boat_step_out", "Bước từ thuyền nhỏ lên bến");

// Tall city quay (~1.8 m drop): crouch low on ledge, lower leading foot down toward boat cockpit, transfer & sit
const QUAY_CROUCH = {
  pelvisPos: [0, 0.54, -0.04],
  pelvisRot: [0.32, 0, 0],
  lowSpineRot: [0.35, 0, 0],
  upChestRot: [0.14, 0, 0],
  headRot: [-0.42, 0, 0],
  hipL: [-1.25, 0, 0.16],
  kneeL: 1.75,
  ankleL: -0.25,
  hipR: [-1.15, 0, -0.16],
  kneeR: 1.65,
  ankleR: -0.25,
  ...arms([[0.22, -0.35, 0.22], [1, -0.3, -0.1]], [[-0.22, -0.35, 0.22], [-1, -0.3, -0.1]]),
};

const QUAY_REACH_DOWN = {
  pelvisPos: [0, 0.66, 0.02],
  pelvisRot: [0.22, 0, 0],
  lowSpineRot: [0.26, 0, 0],
  upChestRot: [0.12, 0, 0],
  headRot: [-0.32, 0, 0],
  hipL: [-0.52, -0.05, 0.12],
  kneeL: 0.45,
  ankleL: 0.25,
  hipR: [-0.95, 0.04, -0.14],
  kneeR: 1.45,
  ankleR: -0.2,
  ...arms([[0.24, -0.22, 0.26], [1, -0.4, 0]], [[-0.2, -0.28, 0.18], [-1, -0.4, 0]]),
};

const boatClimbIn = {
  name: "boat_climb_in",
  label: "Trèo từ kè đá cao xuống thuyền",
  kind: "oneshot",
  dur: WATERCRAFT_BOARD_TIMES.boat_climb_in.dur,
  seat: true,
  base: { ...STAND },
  hands: [[0, "open"], [0.06, "grip"], [0.76, "open"]],
  expr: [[0, "focused"]],
  keys: [
    { u: 0, pose: { ...STAND, lowSpineRot: [0.14, 0, 0], headRot: [-0.24, 0, 0] } },
    { u: 0.22, ease: "inOut", pose: { ...QUAY_CROUCH } },
    { u: 0.48, ease: "inOut", pose: { ...QUAY_REACH_DOWN } },
    { u: 0.66, ease: "inOut", pose: { ...DECK_STANCE, pelvisPos: [0, 0.60, 0], pelvisRot: [0.14, 0, 0], lowSpineRot: [0.30, 0, 0], kneeL: 1.0, kneeR: 1.0 } },
    { u: 1, pose: { ...BOAT_SEAT, ...HELM_ARMS } },
  ],
};
const boatClimbOut = reverseClip(boatClimbIn, "boat_climb_out", "Trèo từ thuyền lên kè đá cao");

// Large craft side-deck boarding (striding across gap onto gunwale / enter_side deck)
const boatBoardDeck = {
  name: "boat_board_deck",
  label: "Bước sang boong tàu lớn",
  kind: "oneshot",
  dur: WATERCRAFT_BOARD_TIMES.boat_board_deck.dur,
  base: { ...STAND },
  hands: [[0, "open"], [0.08, "grip"], [0.68, "open"]],
  expr: [[0, "focused"]],
  keys: [
    { u: 0, pose: { ...STAND, lowSpineRot: [0.08, 0, 0] } },
    { u: 0.30, ease: "inOut", pose: { ...STEP_IN_POSE, pelvisPos: [0, 0.82, 0], lowSpineRot: [0.1, 0, 0] } },
    { u: 0.64, ease: "inOut", pose: { ...DECK_STANCE, pelvisPos: [0, 0.82, 0], kneeL: 0.48, kneeR: 0.48 } },
    { u: 1, pose: { ...DECK_STANCE } },
  ],
};
const boatAlightDeck = reverseClip(boatBoardDeck, "boat_alight_deck", "Bước từ boong tàu lớn lên bến");

export const WATERCRAFT_CLIPS = [
  boatSitRow,
  boatSitHelm,
  boatStandHelm,
  boatSitRide,
  boatStandDeck,
  boatStepIn,
  mirrorClip(boatStepIn, "boat_step_in_m", "Bước từ bến xuống thuyền nhỏ (mạn phải)"),
  boatStepOut,
  mirrorClip(boatStepOut, "boat_step_out_m", "Bước từ thuyền nhỏ lên bến (mạn phải)"),
  boatClimbIn,
  mirrorClip(boatClimbIn, "boat_climb_in_m", "Trèo từ kè đá cao xuống thuyền (mạn phải)"),
  boatClimbOut,
  mirrorClip(boatClimbOut, "boat_climb_out_m", "Trèo từ thuyền lên kè đá cao (mạn phải)"),
  boatBoardDeck,
  mirrorClip(boatBoardDeck, "boat_board_deck_m", "Bước sang boong tàu lớn (mạn phải)"),
  boatAlightDeck,
  mirrorClip(boatAlightDeck, "boat_alight_deck_m", "Bước từ boong tàu lớn lên bến (mạn phải)"),
];
