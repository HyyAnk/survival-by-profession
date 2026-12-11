// Wave 6f (Aircraft: Helicopter + Fixed-Wing): pilot & cabin seats, boarding/alighting (skid, ladder, stairs, step), escape slide, cabin crew.
// Chest/figure space as in vehicles.js (height 1: +x figure's left, +y up, +z forward).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { CAR_SEAT, reverseClip } from "./vehicles.js";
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

// Helicopter pilot seat: upright, right hand on center cyclic stick, left hand on collective lever beside left hip
const HELI_PILOT_SEAT = {
  ...CAR_SEAT,
  pelvisPos: [0, 0.56, 0], pelvisRot: [-0.22, 0, 0], lowSpineRot: [0.18, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.06, 0, 0],
  hipL: [-1.45, -0.05, 0.22], kneeL: 1.52, ankleL: 0.12, hipR: [-1.45, 0.05, -0.22], kneeR: 1.52, ankleR: 0.12,
};
const PILOT_ARMS = arms([[0.22, -0.16, 0.24], [1, -0.5, -0.2]], [[-0.04, -0.04, 0.34], [-1, -0.5, -0.2]]);
const heliSitPilot = {
  name: "heli_sit_pilot", label: "Lái trực thăng (tay phải cần lái cyclic, tay trái cần ga collective)", kind: "pose", dur: 5.5,
  base: { ...HELI_PILOT_SEAT, ...PILOT_ARMS },
  expr: "focused", hands: "grip", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.06, 0, 0], ...PILOT_ARMS } },
    { u: 0.35, pose: { headRot: [-0.02, 0.14, 0], ...arms([[0.22, -0.14, 0.25], [1, -0.5, -0.2]], [[-0.03, -0.04, 0.35], [-1, -0.5, -0.2]]) } },
    { u: 0.72, pose: { headRot: [-0.08, -0.12, 0], ...arms([[0.22, -0.17, 0.23], [1, -0.5, -0.2]], [[-0.05, -0.05, 0.33], [-1, -0.5, -0.2]]) } },
  ],
};

// Helicopter rear cabin bench: upright, hands resting on knees or ready, glancing out doorway
const CABIN_SEAT = {
  ...CAR_SEAT,
  pelvisPos: [0, 0.56, 0], pelvisRot: [-0.14, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.04, 0, 0],
  hipL: [-1.42, -0.04, 0.2], kneeL: 1.48, ankleL: 0.05, hipR: [-1.42, 0.04, -0.2], kneeR: 1.48, ankleR: 0.05,
  ...arms([[0.16, -0.24, 0.28], [1, -0.4, -0.2]], [[-0.16, -0.24, 0.28], [-1, -0.4, -0.2]]),
};
const heliSitCabin = {
  name: "heli_sit_cabin", label: "Ngồi khoang trực thăng (sẵn sàng triển khai)", kind: "pose", dur: 5.0,
  base: CABIN_SEAT, expr: "focused", hands: "open", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.04, 0, 0] } },
    { u: 0.4, pose: { headRot: [-0.02, 0.22, 0], upChestRot: [0.08, 0.06, 0] } },
    { u: 0.78, pose: { headRot: [-0.06, -0.18, 0], upChestRot: [0.06, -0.04, 0] } },
  ],
};

// Timing tables (u in 0..1) read by motion-aircraft.js
export const HELI_TIMES = {
  heli_board_skid: { dur: 2.8, ride: [0.16, 0.24], ground: 0.24, skid: 0.42, floor: 0.64, sit: [0.76, 0.96], grab: [0.14, 0.64] },
  heli_ladder_in: { dur: 2.3, rung: [0.0, 0.34], ledge: [0.34, 0.68], step: 0.56, cabin: 0.78, crouch: 0.88 },
  heli_jump_out: { dur: 1.15, brace: [0.08, 0.44], crouch: 0.44, spring: 0.58, release: 0.68 },
};
HELI_TIMES.heli_alight_skid = Object.fromEntries(
  Object.entries(HELI_TIMES.heli_board_skid).map(([k, v]) => [k, Array.isArray(v) ? [+(1 - v[1]).toFixed(4), +(1 - v[0]).toFixed(4)] : typeof v === "number" && k !== "dur" ? +(1 - v).toFixed(4) : v])
);
HELI_TIMES.heli_ladder_out = Object.fromEntries(
  Object.entries(HELI_TIMES.heli_ladder_in).map(([k, v]) => [k, Array.isArray(v) ? [+(1 - v[1]).toFixed(4), +(1 - v[0]).toFixed(4)] : typeof v === "number" && k !== "dur" ? +(1 - v).toFixed(4) : v])
);

const SKID_STEP = {
  ...STAND, pelvisPos: [0, 0.82, -0.04], pelvisRot: [0.22, 0, 0], lowSpineRot: [0.16, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.14, 0, 0],
  hipR: [-1.15, 0, -0.08], kneeR: 1.45, ankleR: -0.25, hipL: [0.05, 0, 0.08], kneeL: 0.25, ankleL: -0.2,
  ...arms([[0.24, 0.35, 0.28], [1, -0.4, 0]], [[-0.24, 0.35, 0.28], [-1, -0.4, 0]]),
};
const CAB_CROUCH = {
  ...STAND, pelvisPos: [0, 0.68, -0.02], pelvisRot: [0.38, 0, 0], lowSpineRot: [0.28, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.32, 0, 0],
  hipL: [-0.85, 0, 0.12], kneeL: 1.2, ankleL: -0.35, hipR: [-0.85, 0, -0.12], kneeR: 1.2, ankleR: -0.35,
  ...arms([[0.22, 0.15, 0.32], [1, -0.4, -0.2]], [[-0.22, 0.15, 0.32], [-1, -0.4, -0.2]]),
};
const heliBoardSkid = {
  name: "heli_board_skid", label: "Bước lên càng trực thăng vào khoang ngồi", kind: "oneshot", dur: HELI_TIMES.heli_board_skid.dur,
  base: STAND, expr: "focused", hands: [[0, "open"], [0.14, "grip"], [0.68, "open"]],
  contacts: { L: [[0, 0.36]], R: [[0, 0.22]] },
  events: [{ u: 0.38, name: "step_skid" }, { u: 0.85, name: "sit" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.18, pose: { ...STAND, ...arms([[0.22, 0.25, 0.36], [1, -0.4, 0]], [[-0.22, 0.25, 0.36], [-1, -0.4, 0]]) } },
    { u: 0.42, ease: "inOut", pose: { ...SKID_STEP } },
    { u: 0.64, ease: "inOut", pose: { ...CAB_CROUCH } },
    { u: 0.82, ease: "inOut", pose: { ...CABIN_SEAT, lowSpineRot: [0.24, 0, 0] } },
    { u: 1, pose: { ...CABIN_SEAT } },
  ],
};
const heliAlightSkid = reverseClip(heliBoardSkid, "heli_alight_skid", "Từ khoang trực thăng bước xuống càng tiếp đất");

// Rope ladder top -> crouch into cabin doorway (keeps head below cabin roof!)
const LADDER_TOP_HANG = {
  ...STAND, pelvisPos: [0, 0.78, -0.10], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.28, 0, 0],
  hipL: [-0.65, 0, 0.12], kneeL: 1.0, ankleL: 0.1, hipR: [-0.35, 0, -0.1], kneeR: 0.65, ankleR: 0.1,
  ...arms([[0.18, 0.46, 0.34], [1, -0.3, -0.1]], [[-0.18, 0.50, 0.34], [-1, -0.3, -0.1]]),
};
const SILL_PULL = {
  ...CAB_CROUCH, pelvisPos: [0, 0.62, -0.06], pelvisRot: [0.48, 0, 0], lowSpineRot: [0.32, 0, 0], upChestRot: [0.16, 0, 0], headRot: [-0.38, 0, 0],
  hipL: [-1.15, 0, 0.14], kneeL: 1.55, ankleL: -0.25, hipR: [-0.55, 0, -0.12], kneeR: 0.95, ankleR: -0.1,
  ...arms([[0.22, 0.05, 0.38], [1, -0.3, -0.2]], [[-0.22, 0.05, 0.38], [-1, -0.3, -0.2]]),
};
const heliLadderIn = {
  name: "heli_ladder_in", label: "Từ đỉnh thang dây kéo người vào cửa khoang trực thăng", kind: "oneshot", dur: HELI_TIMES.heli_ladder_in.dur,
  base: LADDER_TOP_HANG, expr: [[0, "grim"], [0.75, "focused"]],
  hands: [[0, "grip"], [0.34, "flat"], [0.8, "open"]],
  contacts: { L: [], R: [] },
  events: [{ u: 0.56, name: "step_sill" }, { u: 0.85, name: "in_cabin" }],
  keys: [
    { u: 0, pose: { ...LADDER_TOP_HANG } },
    { u: 0.34, ease: "inOut", pose: { ...SILL_PULL } },
    { u: 0.58, ease: "inOut", pose: { ...CAB_CROUCH, pelvisPos: [0, 0.64, -0.02], hipL: [-1.25, 0, 0.14], kneeL: 1.65 } },
    { u: 0.82, ease: "inOut", pose: { ...CAB_CROUCH } },
    { u: 1, pose: { ...CAB_CROUCH, pelvisPos: [0, 0.72, 0], pelvisRot: [0.24, 0, 0] } },
  ],
};
const heliLadderOut = reverseClip(heliLadderIn, "heli_ladder_out", "Từ cửa khoang trực thăng bước ra bám thang dây tụt xuống");

// Jump out from hovering helicopter doorway/skid onto rooftop (ends in airborne landing-ready pose for fall_air -> land_roll / land)
const HJ_STAND = {
  ...CAB_CROUCH, pelvisPos: [0, 0.74, 0], pelvisRot: [0.22, 0, 0],
  ...arms([[0.22, 0.22, 0.32], [1, -0.4, 0]], [[-0.22, 0.22, 0.32], [-1, -0.4, 0]]),
};
const HJ_CROUCH = {
  pelvisPos: [0, 0.58, -0.04], pelvisRot: [0.46, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.42, 0, 0],
  hipL: [-1.28, 0, 0.14], kneeL: 1.75, ankleL: -0.45, hipR: [-1.28, 0, -0.14], kneeR: 1.75, ankleR: -0.45,
  ...arms([[0.26, -0.22, 0.34], [1, -0.4, -0.2]], [[-0.26, -0.22, 0.34], [-1, -0.4, -0.2]]),
};
const HJ_LEAP = {
  pelvisPos: [0, 0.76, 0.02], pelvisRot: [0.26, 0, 0], lowSpineRot: [0.16, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.22, 0, 0],
  hipL: [-0.85, 0, 0.16], kneeL: 1.15, ankleL: -0.2, hipR: [-0.45, 0, -0.16], kneeR: 0.7, ankleR: -0.15,
  ...arms([[0.38, 0.12, 0.24], [1, -0.2, -0.3]], [[-0.38, 0.12, 0.24], [-1, -0.2, -0.3]]),
  groundK: 0,
};
const HJ_AIR = {
  pelvisPos: [0, 0.8, 0], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.15, 0, 0],
  hipL: [-0.55, 0, 0.14], kneeL: 0.75, ankleL: -0.1, hipR: [-0.45, 0, -0.14], kneeR: 0.6, ankleR: -0.1,
  ...arms([[0.42, 0.1, 0.1], [1, -0.2, -0.3]], [[-0.42, 0.1, 0.1], [-1, -0.2, -0.3]]),
  groundK: 0,
};
const heliJumpOut = {
  name: "heli_jump_out", label: "Nhảy khỏi cửa trực thăng xuống nóc nhà", kind: "oneshot", dur: HELI_TIMES.heli_jump_out.dur,
  base: HJ_STAND, expr: [[0, "focused"], [0.45, "grim"]], hands: [[0, "grip"], [0.46, "spread"]],
  contacts: { L: [], R: [] }, events: [{ u: 0.56, name: "leap" }],
  keys: [
    { u: 0, pose: { ...HJ_STAND } },
    { u: 0.24, ease: "inOut", pose: { ...HJ_STAND, pelvisPos: [0, 0.7, 0.02] } },
    { u: HELI_TIMES.heli_jump_out.crouch, ease: "inOut", pose: { ...HJ_CROUCH } },
    { u: HELI_TIMES.heli_jump_out.spring, ease: "out", pose: { ...HJ_LEAP } },
    { u: 0.85, ease: "inOut", pose: { ...HJ_AIR } },
    { u: 1, pose: { ...HJ_AIR } },
  ],
};

const MIRRORED = [
  mirrorClip(heliBoardSkid, "heli_board_skid_m", heliBoardSkid.label + " (bên kia)"),
  mirrorClip(heliAlightSkid, "heli_alight_skid_m", heliAlightSkid.label + " (bên kia)"),
  mirrorClip(heliLadderIn, "heli_ladder_in_m", heliLadderIn.label + " (bên kia)"),
  mirrorClip(heliLadderOut, "heli_ladder_out_m", heliLadderOut.label + " (bên kia)"),
];

// Hanging in rescue hoist harness under helicopter winch
const WINCH_HANG_BASE = {
  ...STAND,
  pelvisPos: [0, 0.84, 0],
  pelvisRot: [0.06, 0, 0],
  lowSpineRot: [0.08, 0, 0],
  upChestRot: [0.06, 0, 0],
  headRot: [-0.22, 0, 0],
  hipL: [-0.28, 0, 0.10],
  kneeL: 0.42,
  ankleL: 0.18,
  hipR: [-0.22, 0, -0.10],
  kneeR: 0.34,
  ankleR: 0.16,
  ...arms([[0.12, 0.46, 0.14], [1, -0.35, -0.15]], [[-0.12, 0.46, 0.14], [-1, -0.35, -0.15]]),
};
const heliWinchHang = {
  name: "heli_winch_hang",
  label: "Treo dây tời cứu hộ dưới trực thăng",
  kind: "cycle",
  dur: 2.8,
  hands: "grip",
  expr: "grim",
  base: WINCH_HANG_BASE,
  keys: [
    { u: 0, pose: { ...WINCH_HANG_BASE } },
    { u: 0.5, ease: "inOut", pose: { ...WINCH_HANG_BASE, pelvisRot: [0.09, 0.04, 0.03], hipL: [-0.34, 0, 0.12], hipR: [-0.18, 0, -0.12], headRot: [-0.26, 0.08, 0] } },
    { u: 1, pose: { ...WINCH_HANG_BASE } },
  ],
};

export const AIRCRAFT_CLIPS = [
  heliSitPilot, heliSitCabin, heliBoardSkid, heliAlightSkid, heliLadderIn, heliLadderOut, heliJumpOut, heliWinchHang, ...MIRRORED,
];

// ── Fixed-Wing Aircraft & Passenger Cabin Clips ──────────────────────────────────────────────────────────────────

export const PLANE_TIMES = {
  plane_board_stairs: { dur: 3.4, walk: [0.0, 0.14], climb: [0.14, 0.76], sill: 0.76, sit: [0.80, 0.98] },
  plane_board_step: { dur: 2.2, step: 0.42, sill: 0.68, sit: [0.76, 0.96] },
  plane_slide_evac: { dur: 2.0, crouch: 0.18, launch: 0.34, slide: [0.34, 0.80], land: 0.88 },
};
PLANE_TIMES.plane_alight_stairs = Object.fromEntries(
  Object.entries(PLANE_TIMES.plane_board_stairs).map(([k, v]) => [k, Array.isArray(v) ? [+(1 - v[1]).toFixed(4), +(1 - v[0]).toFixed(4)] : typeof v === "number" && k !== "dur" ? +(1 - v).toFixed(4) : v])
);
PLANE_TIMES.plane_alight_step = Object.fromEntries(
  Object.entries(PLANE_TIMES.plane_board_step).map(([k, v]) => [k, Array.isArray(v) ? [+(1 - v[1]).toFixed(4), +(1 - v[0]).toFixed(4)] : typeof v === "number" && k !== "dur" ? +(1 - v).toFixed(4) : v])
);

// Fixed-wing pilot: upright in cockpit seat, hands gripping control yoke + occasional instrument/throttle check
const PLANE_PILOT_SEAT = {
  ...CAR_SEAT,
  pelvisPos: [0, 0.56, 0], pelvisRot: [-0.20, 0, 0], lowSpineRot: [0.16, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.04, 0, 0],
  hipL: [-1.45, -0.05, 0.22], kneeL: 1.50, ankleL: 0.10, hipR: [-1.45, 0.05, -0.22], kneeR: 1.50, ankleR: 0.10,
};
const YOKE_ARMS = arms([[0.18, -0.05, 0.31], [1, -0.45, -0.2]], [[-0.18, -0.05, 0.31], [-1, -0.45, -0.2]]);
const planeSitPilot = {
  name: "plane_sit_pilot", label: "Lái máy bay cánh bằng (tay giữ cần lái yoke)", kind: "pose", dur: 5.5,
  base: { ...PLANE_PILOT_SEAT, ...YOKE_ARMS },
  expr: "focused", hands: "grip", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.04, 0, 0], ...YOKE_ARMS } },
    { u: 0.35, pose: { headRot: [-0.02, 0.16, 0], ...arms([[0.18, -0.04, 0.32], [1, -0.45, -0.2]], [[-0.08, -0.14, 0.30], [-1, -0.5, -0.2]]) } },
    { u: 0.72, pose: { headRot: [-0.06, -0.14, 0], ...YOKE_ARMS } },
  ],
};

// Airline passenger seat: relaxed upright, forearms on armrests
const PASSENGER_SEAT = {
  ...CAR_SEAT,
  pelvisPos: [0, 0.56, 0], pelvisRot: [-0.14, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.02, 0, 0],
  hipL: [-1.42, -0.04, 0.16], kneeL: 1.46, ankleL: 0.04, hipR: [-1.42, 0.04, -0.16], kneeR: 1.46, ankleR: 0.04,
  ...arms([[0.22, -0.16, 0.24], [1, -0.5, -0.2]], [[-0.22, -0.16, 0.24], [-1, -0.5, -0.2]]),
};
const cabinSitPassenger = {
  name: "cabin_sit_passenger", label: "Ngồi ghế khoang hành khách", kind: "pose", dur: 5.0,
  base: PASSENGER_SEAT, expr: "neutral", hands: "open", seat: true,
  keys: [
    { u: 0, pose: { headRot: [-0.02, 0, 0] } },
    { u: 0.42, pose: { headRot: [0.02, 0.22, 0] } },
    { u: 0.78, pose: { headRot: [-0.04, -0.16, 0] } },
  ],
};

// Brace for emergency landing impact
const CABIN_BRACE_BASE = {
  ...CAR_SEAT,
  pelvisPos: [0, 0.54, 0], pelvisRot: [-0.10, 0, 0], lowSpineRot: [0.68, 0, 0], upChestRot: [0.52, 0, 0], headRot: [0.48, 0, 0],
  hipL: [-1.46, -0.05, 0.18], kneeL: 1.50, ankleL: 0.06, hipR: [-1.46, 0.05, -0.18], kneeR: 1.50, ankleR: 0.06,
  ...arms([[0.12, 0.22, 0.16], [1, 0.2, 0.2]], [[-0.12, 0.22, 0.16], [-1, 0.2, 0.2]]),
};
const cabinBrace = {
  name: "cabin_brace", label: "Tư thế cúi người chống va chạm trên ghế máy bay", kind: "pose", dur: 3.0,
  base: CABIN_BRACE_BASE, expr: "grim", hands: "grip", seat: true,
  keys: [
    { u: 0, pose: { lowSpineRot: [0.68, 0, 0] } },
    { u: 0.5, pose: { lowSpineRot: [0.74, 0, 0], headRot: [0.54, 0, 0] } },
    { u: 1, pose: { lowSpineRot: [0.68, 0, 0] } },
  ],
};

// Boarding mobile stairs -> doorway sill -> cabin/cockpit seat
const STAIR_STEP_A = {
  ...STAND, pelvisPos: [0, 0.84, 0], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.10, 0, 0],
  hipL: [-0.82, 0, 0.08], kneeL: 1.05, ankleL: -0.18, hipR: [0.18, 0, -0.08], kneeR: 0.24, ankleR: -0.12,
  ...arms([[0.28, 0.12, 0.28], [1, -0.4, 0]], [[-0.28, 0.18, 0.26], [-1, -0.4, 0]]),
};
const STAIR_STEP_B = {
  ...STAND, pelvisPos: [0, 0.84, 0], pelvisRot: [0.16, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.10, 0, 0],
  hipR: [-0.82, 0, -0.08], kneeR: 1.05, ankleR: -0.18, hipL: [0.18, 0, 0.08], kneeL: 0.24, ankleL: -0.12,
  ...arms([[0.28, 0.18, 0.26], [1, -0.4, 0]], [[-0.28, 0.12, 0.28], [-1, -0.4, 0]]),
};
const planeBoardStairs = {
  name: "plane_board_stairs", label: "Leo cầu thang lên cửa máy bay vào ghế", kind: "oneshot", dur: PLANE_TIMES.plane_board_stairs.dur,
  base: STAND, expr: "focused", hands: [[0, "open"], [0.14, "grip"], [0.76, "open"]],
  contacts: { L: [[0, 0.12]], R: [[0, 0.12]] },
  events: [{ u: 0.16, name: "step_stairs" }, { u: 0.76, name: "step_sill" }, { u: 0.90, name: "sit" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.14, ease: "inOut", pose: { ...STAIR_STEP_A } },
    { u: 0.32, ease: "inOut", pose: { ...STAIR_STEP_B } },
    { u: 0.50, ease: "inOut", pose: { ...STAIR_STEP_A } },
    { u: 0.66, ease: "inOut", pose: { ...STAIR_STEP_B, hipL: [-0.35, 0, 0.08], kneeL: 0.55 } },
    { u: 0.78, ease: "inOut", pose: { ...CAB_CROUCH } },
    { u: 0.92, ease: "inOut", pose: { ...PASSENGER_SEAT, lowSpineRot: [0.22, 0, 0] } },
    { u: 1, pose: { ...PASSENGER_SEAT } },
  ],
};
const planeAlightStairs = reverseClip(planeBoardStairs, "plane_alight_stairs", "Từ cửa máy bay bước xuống cầu thang");

// Small plane / wing step boarding
const planeBoardStep = {
  name: "plane_board_step", label: "Bước lên bậc cửa máy bay nhỏ vào buồng lái", kind: "oneshot", dur: PLANE_TIMES.plane_board_step.dur,
  base: STAND, expr: "focused", hands: [[0, "open"], [0.16, "grip"], [0.72, "open"]],
  contacts: { L: [[0, 0.28]], R: [[0, 0.18]] },
  events: [{ u: 0.42, name: "step_wing" }, { u: 0.85, name: "sit" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.18, ease: "inOut", pose: { ...STAND, ...arms([[0.22, 0.24, 0.34], [1, -0.4, 0]], [[-0.22, 0.24, 0.34], [-1, -0.4, 0]]) } },
    { u: 0.42, ease: "inOut", pose: { ...SKID_STEP } },
    { u: 0.68, ease: "inOut", pose: { ...CAB_CROUCH } },
    { u: 0.90, ease: "inOut", pose: { ...PLANE_PILOT_SEAT, lowSpineRot: [0.22, 0, 0] } },
    { u: 1, pose: { ...PLANE_PILOT_SEAT } },
  ],
};
const planeAlightStep = reverseClip(planeBoardStep, "plane_alight_step", "Từ buồng lái máy bay nhỏ bước xuống đất");

// Inflatable emergency escape slide evacuation
const SLIDE_TUCK = {
  ...STAND,
  pelvisPos: [0, 0.56, 0.04], pelvisRot: [-0.34, 0, 0], lowSpineRot: [0.28, 0, 0], upChestRot: [0.14, 0, 0], headRot: [-0.12, 0, 0],
  hipL: [-1.18, 0, 0.08], kneeL: 0.20, ankleL: 0.12, hipR: [-1.18, 0, -0.08], kneeR: 0.20, ankleR: 0.12,
  ...arms([[0.12, 0.02, 0.22], [1, -0.2, 0.3]], [[-0.12, 0.02, 0.22], [-1, -0.2, 0.3]]),
  groundK: 0,
};
const SLIDE_LAND = {
  ...STAND,
  pelvisPos: [0, 0.68, 0.02], pelvisRot: [0.22, 0, 0], lowSpineRot: [0.24, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.18, 0, 0],
  hipL: [-0.72, 0, 0.14], kneeL: 1.05, ankleL: -0.28, hipR: [-0.62, 0, -0.14], kneeR: 0.92, ankleR: -0.24,
  ...arms([[0.28, 0.10, 0.30], [1, -0.4, -0.2]], [[-0.28, 0.10, 0.30], [-1, -0.4, -0.2]]),
};
const planeSlideEvac = {
  name: "plane_slide_evac", label: "Trượt phao thoát hiểm khẩn cấp xuống đường băng", kind: "oneshot", dur: PLANE_TIMES.plane_slide_evac.dur,
  base: CAB_CROUCH, expr: [[0, "grim"], [0.4, "panic"], [0.85, "focused"]], hands: [[0, "open"], [0.24, "grip"], [0.84, "spread"]],
  contacts: { L: [[0.86, 1.0]], R: [[0.86, 1.0]] },
  events: [{ u: 0.34, name: "slide_launch" }, { u: 0.88, name: "slide_land" }],
  keys: [
    { u: 0, pose: { ...CAB_CROUCH } },
    { u: 0.18, ease: "inOut", pose: { ...SLIDE_TUCK, pelvisPos: [0, 0.62, 0.02] } },
    { u: 0.34, ease: "out", pose: { ...SLIDE_TUCK } },
    { u: 0.78, ease: "inOut", pose: { ...SLIDE_TUCK, pelvisRot: [-0.26, 0, 0] } },
    { u: 0.88, ease: "out", pose: { ...SLIDE_LAND } },
    { u: 1, ease: "inOut", pose: { ...STAND } },
  ],
};

// Flight attendant: pushing galley service cart down aisle
const CART_PUSH_BASE = {
  ...STAND,
  pelvisRot: [0.10, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.06, 0, 0],
  ...arms([[0.18, -0.02, 0.36], [1, -0.4, -0.1]], [[-0.18, -0.02, 0.36], [-1, -0.4, -0.1]]),
};
const cabinCartPush = {
  name: "cabin_cart_push", label: "Đẩy xe đẩy phục vụ dọc lối đi khoang hành khách", kind: "cycle", dur: 1.05,
  base: CART_PUSH_BASE, expr: "focused", hands: "grip",
  contacts: { L: [[0, 0.42]], R: [[0.5, 0.92]] },
  keys: [
    { u: 0, pose: { ...CART_PUSH_BASE, pelvisPos: [0, 0.87, 0], hipL: [-0.36, 0, 0.06], kneeL: 0.32, ankleL: -0.04, hipR: [0.24, 0, -0.06], kneeR: 0.22, ankleR: -0.10 } },
    { u: 0.25, pose: { ...CART_PUSH_BASE, pelvisPos: [0, 0.89, 0], hipL: [-0.08, 0, 0.06], kneeL: 0.12, ankleL: -0.04, hipR: [-0.14, 0, -0.06], kneeR: 0.56, ankleR: -0.14 } },
    { u: 0.5, pose: { ...CART_PUSH_BASE, pelvisPos: [0, 0.87, 0], hipL: [0.24, 0, 0.06], kneeL: 0.22, ankleL: -0.10, hipR: [-0.36, 0, -0.06], kneeR: 0.32, ankleR: -0.04 } },
    { u: 0.75, pose: { ...CART_PUSH_BASE, pelvisPos: [0, 0.89, 0], hipL: [-0.14, 0, 0.06], kneeL: 0.56, ankleL: -0.14, hipR: [-0.08, 0, -0.06], kneeR: 0.12, ankleR: -0.04 } },
    { u: 1, pose: { ...CART_PUSH_BASE, pelvisPos: [0, 0.87, 0], hipL: [-0.36, 0, 0.06], kneeL: 0.32, ankleL: -0.04, hipR: [0.24, 0, -0.06], kneeR: 0.22, ankleR: -0.10 } },
  ],
};

// Flight attendant: reaching out to serve passenger row
const cabinServe = {
  name: "cabin_serve", label: "Tiếp viên cúi trao khay phục vụ hành khách", kind: "cycle", dur: 2.6,
  base: STAND, expr: "calm", hands: "open",
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.35, ease: "inOut", pose: { ...STAND, pelvisRot: [0.12, 0.25, 0], lowSpineRot: [0.18, 0.22, 0], upChestRot: [0.10, 0.20, 0], headRot: [-0.08, 0.18, 0], ...arms([[0.36, 0.04, 0.42], [1, -0.3, -0.2]], [[-0.20, -0.02, 0.38], [-1, -0.3, -0.2]]) } },
    { u: 0.72, ease: "inOut", pose: { ...STAND, pelvisRot: [0.12, 0.25, 0], lowSpineRot: [0.18, 0.22, 0], upChestRot: [0.10, 0.20, 0], headRot: [-0.08, 0.18, 0], ...arms([[0.32, 0.02, 0.38], [1, -0.3, -0.2]], [[-0.20, -0.04, 0.34], [-1, -0.3, -0.2]]) } },
    { u: 1, pose: { ...STAND } },
  ],
};

// Reaching up to overhead luggage bin latch
const cabinBinReach = {
  name: "cabin_bin_reach", label: "Với tay đóng mở hộc hành lý phía trên khoang", kind: "oneshot", dur: 2.2,
  base: STAND, expr: "focused", hands: [[0, "open"], [0.35, "grip"], [0.80, "open"]],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.42, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.90, 0], upChestRot: [-0.14, 0, 0], headRot: [-0.36, 0, 0], ...arms([[0.18, 0.62, 0.28], [1, -0.2, 0]], [[-0.18, 0.62, 0.28], [-1, -0.2, 0]]) } },
    { u: 0.68, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.89, 0], upChestRot: [-0.10, 0, 0], headRot: [-0.28, 0, 0], ...arms([[0.18, 0.56, 0.30], [1, -0.2, 0]], [[-0.18, 0.56, 0.30], [-1, -0.2, 0]]) } },
    { u: 1, ease: "inOut", pose: { ...STAND } },
  ],
};

// Cabin safety demonstration briefing (exit gestures left/right/forward)
const cabinSafetyBrief = {
  name: "cabin_safety_brief", label: "Hướng dẫn an toàn bay và chỉ cửa thoát hiểm", kind: "cycle", dur: 3.6,
  base: STAND, expr: "focused", hands: "flat",
  keys: [
    { u: 0, pose: { ...STAND, ...arms([[0.22, 0.08, 0.28], [1, -0.4, 0]], [[-0.22, 0.08, 0.28], [-1, -0.4, 0]]) } },
    { u: 0.28, ease: "inOut", pose: { ...STAND, headRot: [0, 0.25, 0], ...arms([[0.58, 0.28, 0.14], [1, -0.1, 0]], [[-0.20, -0.12, 0.24], [-1, -0.4, 0]]) } },
    { u: 0.52, ease: "inOut", pose: { ...STAND, ...arms([[0.20, -0.02, 0.32], [1, -0.4, 0]], [[-0.20, -0.02, 0.32], [-1, -0.4, 0]]) } },
    { u: 0.78, ease: "inOut", pose: { ...STAND, headRot: [0, -0.25, 0], ...arms([[0.20, -0.12, 0.24], [1, -0.4, 0]], [[-0.58, 0.28, 0.14], [-1, -0.1, 0]]) } },
    { u: 1, pose: { ...STAND, ...arms([[0.22, 0.08, 0.28], [1, -0.4, 0]], [[-0.22, 0.08, 0.28], [-1, -0.4, 0]]) } },
  ],
};

const PLANE_MIRRORED = [
  mirrorClip(planeBoardStairs, "plane_board_stairs_m", planeBoardStairs.label + " (bên kia)"),
  mirrorClip(planeAlightStairs, "plane_alight_stairs_m", planeAlightStairs.label + " (bên kia)"),
  mirrorClip(planeBoardStep, "plane_board_step_m", planeBoardStep.label + " (bên kia)"),
  mirrorClip(planeAlightStep, "plane_alight_step_m", planeAlightStep.label + " (bên kia)"),
];

AIRCRAFT_CLIPS.push(
  planeSitPilot, cabinSitPassenger, cabinBrace,
  planeBoardStairs, planeAlightStairs, planeBoardStep, planeAlightStep, planeSlideEvac,
  cabinCartPush, cabinServe, cabinBinReach, cabinSafetyBrief,
  ...PLANE_MIRRORED,
);
