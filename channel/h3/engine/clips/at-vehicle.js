// Wave 6e (2026-12-10, moves roadmap rows 48–49 + the bus aisle of row 40): the dead at a car, and getting onto / off a
// MOVING vehicle. Hand-keyed for this rig (a head 45 cm across on a short body). The engine places and times them
// (engine/motion-board-moving.js): the spot at the glass, the slaps / claws (`reach` pulses onto the pane or the one
// inside), the rides on the bonnet / the bed, the flight off a vehicle that brakes or swerves (the vehicle's own speed)
// and the hand-offs ground <-> vehicle. These clips only say what the body does.
//
// Owner rules: the dead go for a BITE — the face strains at the prey (through the glass: pressed to it), hands grab and
// slap, never a bow away; no human martial moves (slaps, claws, hauls only); cartoon, never gory. The dead stay OUTSIDE
// a pane that is there (`glass` of the window, vehicle-glass.js); an arm goes in only through an open / broken window.
//
// (the names say "car": `z_glass_slap` / `z_reach_in_window` are the barrier kit's own, zombie-barriers.js)
//   the dead                   z_car_glass_slap    at a side window: palms slap the glass in turn, the face at the pane
//                              z_car_reach_in      leaned in over the sill of an open window, both arms in, clawing
//                              z_glass_in          the step in to the glass from a walk (arms up first; `_window_in`:
//                              z_window_in         the same into an open window, arms raised over the sill)
//                              z_bonnet_climb      from in front of the nose up onto the bonnet, crawls to the windscreen
//                              z_bonnet_claw       on its knees on the bonnet, face and palms at the windscreen
//                              z_drag_out          at an open door: grabs the one in the seat by the collar, hauls it out
//                                                  and drags it back on the ground (the hands are the engine's reaches)
//   the living                 sit_fend_window     in the seat, leaning away from the window, the near arm up (`_m`: right)
//                              car_dragged_out     hauled out of the seat by the collar, onto its back, dragged (`_m`)
//                              bed_jump_on         from a run behind a moving pickup: hands on the bed, a knee onto the
//                                                  dropped tailgate, up, two steps to the cab (then `stand_ride`)
//                              bed_hauled_in       the same, one arm up, pulled in by the wrist (belly onto the tailgate)
//                              haul_in             in the bed: to the tailgate, down on one knee, a hand out to the runner,
//                                                  heaves it in, sits back, up
//                              bed_jump_off        from standing in the bed: to the side, hands on the rail, over it
//                              land_roll           lands with the vehicle's speed: down onto the right side, a log roll
//                                                  along the way it was going, up onto the knees, stands (`_m`: to the left)
//                              stand_ride_pole     standing in a bus aisle, one hand up on a grab pole, swaying
// Chest space for the arms (authoring units, height 1): +x the figure's left, +y up, +z forward; shoulders (±0.15, 0.22, 0).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { HUMAN_STAND as HS } from "./human.js";
import { ZOMBIE_STAND as ZS } from "./zombie.js";
import { mirrorClip } from "./falls.js";
import { CAR_SEAT } from "./vehicles.js";

const D = dimsForRig(null);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;
// the wrist at `hand` (chest space), the elbow toward `pole` -> { shX, elX } (the Euler triplet nearest `ref`)
function armTo(side, hand, pole, ref) {
  const s = solveArm(side === "L" ? D.shL : D.shR, new THREE.Vector3(...hand), new THREE.Vector3(...pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
// (the dead: arms raised forward; the living: arms down at the sides — the reference triplets the solver keeps near)
const ZL = (hand, pole = [1, -0.5, -0.2]) => armTo("L", hand, pole, [-1.2, 0, 0.2]);
const ZR = (hand, pole = [-1, -0.5, -0.2]) => armTo("R", hand, pole, [-1.2, 0, -0.2]);
const HL = (hand, pole = [1, -0.5, -0.2]) => armTo("L", hand, pole, [0.05, 0, 0.12]);
const HR = (hand, pole = [-1, -0.5, -0.2]) => armTo("R", hand, pole, [0.05, 0, -0.12]);
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const NONE = { L: [], R: [] };

// ===================================================================================================================
// The dead at the car
// ===================================================================================================================
// --- z_car_glass_slap: square to a side window, close against the door, the chest leaned in so the face is at the pane
// (a hair off it — the engine stands the root `glass.z` from the glass). The arms are up, the hands drawn back a hand's
// breadth off the pane; each slap is the engine's reach pulse onto the glass (`slap`: when, which hand), the face snaps
// in after it. The hands stay OUTSIDE the glass.
const GS = {
  pelvisPos: [0, 0.79, 0.03], pelvisRot: [0.12, 0, 0.02], lowSpineRot: [0.14, 0, -0.02], upChestRot: [0.1, 0, 0], headRot: [-0.3, 0, 0.06],
  hipL: [-0.3, 0, 0.1], kneeL: 0.44, ankleL: -0.12, hipR: [0.04, 0.08, -0.1], kneeR: 0.34, ankleR: -0.3,
};
const GS_BACK_L = ZL([0.26, 0.34, 0.2], [1, -0.4, -0.3]), GS_BACK_R = ZR([-0.26, 0.34, 0.2], [-1, -0.4, -0.3]);
const GS_UP_L = ZL([0.28, 0.44, 0.15], [1, -0.2, -0.4]), GS_UP_R = ZR([-0.28, 0.44, 0.15], [-1, -0.2, -0.4]);
const GS_HIT_L = ZL([0.24, 0.3, 0.27], [1, -0.6, -0.1]), GS_HIT_R = ZR([-0.24, 0.3, 0.27], [-1, -0.6, -0.1]);
const zGlassSlap = {
  name: "z_car_glass_slap", label: "Zombie đập tay vào kính xe, mặt dí sát kính", kind: "pose", dur: 1.2, base: { ...GS, ...GS_BACK_L, ...GS_UP_R },
  contacts: BOTH, expr: [[0, "bite_open"], [0.24, "bite_snap"], [0.4, "bite_open"], [0.74, "bite_snap"], [0.9, "bite_open"]], hands: "claw",
  // root -> the pane (figure metres at height 1); slaps: u of each palm on the glass, held `hold` (of the clip)
  glass: { z: 0.6 }, slap: { R: [0.25], L: [0.75], hold: 0.1 },
  events: [{ u: 0.25, name: "slap_R" }, { u: 0.75, name: "slap_L" }],
  keys: [
    // right: up and back, in onto the glass (0.25), drawn back; left half a cycle later
    { u: 0, pose: { ...GS_UP_R } },
    { u: 0.22, ease: "in", pose: { ...GS_HIT_R } },
    { u: 0.4, pose: { ...GS_BACK_R } },
    { u: 0.6, pose: { ...GS_BACK_R } },
    { u: 0.1, pose: { ...GS_BACK_L } },
    { u: 0.5, pose: { ...GS_UP_L } },
    { u: 0.72, ease: "in", pose: { ...GS_HIT_L } },
    { u: 0.9, pose: { ...GS_BACK_L } },
    // the body drives in with each slap, the face pressed at the pane (level: the face leads, it never bows)
    { u: 0.05, pose: { pelvisPos: [0, 0.79, 0.02], upChestRot: [0.08, 0.04, 0], headRot: [-0.28, 0.05, 0.08] } },
    { u: 0.26, ease: "in", pose: { pelvisPos: [-0.01, 0.785, 0.05], upChestRot: [0.14, -0.05, 0], headRot: [-0.34, -0.06, 0.03] } },
    { u: 0.55, pose: { pelvisPos: [0, 0.79, 0.02], upChestRot: [0.08, -0.04, 0], headRot: [-0.28, -0.05, 0.08] } },
    { u: 0.76, ease: "in", pose: { pelvisPos: [0.01, 0.785, 0.05], upChestRot: [0.14, 0.05, 0], headRot: [-0.34, 0.06, 0.1] } },
  ],
};

// --- z_car_reach_in: the window is open (wrecked, burnt, no pane drawn): bent over the sill, the head in the opening,
// both arms in clawing at the one in the seat — the hands are the engine's reach pulses onto that body (grab, pull, let
// go), the elbows kept up off the sill. Root `window.z` from the window plane.
const RI = {
  pelvisPos: [0, 0.83, 0.03], pelvisRot: [0.2, 0.03, 0.02], lowSpineRot: [0.16, 0.04, 0], upChestRot: [0.1, 0.04, 0], headRot: [-0.42, -0.08, 0.06],
  hipL: [-0.28, 0, 0.1], kneeL: 0.22, ankleL: 0.0, hipR: [-0.08, 0.08, -0.1], kneeR: 0.16, ankleR: -0.12,
};
const RI_IN_L = ZL([0.1, 0.14, 0.58], [1, 0.4, -0.2]), RI_IN_R = ZR([-0.1, 0.14, 0.58], [-1, 0.4, -0.2]);
const RI_BACK_L = ZL([0.18, 0.2, 0.42], [1, 0.4, -0.3]), RI_BACK_R = ZR([-0.18, 0.2, 0.42], [-1, 0.4, -0.3]);
const zReachInWindow = {
  name: "z_car_reach_in", label: "Zombie chồm qua cửa kính vỡ, thò hai tay vào cào người trong xe", kind: "pose", dur: 1.4,
  base: { ...RI, ...RI_IN_L, ...RI_BACK_R },
  contacts: BOTH, expr: [[0, "bite_open"], [0.3, "bite_snap"], [0.44, "bite_open"], [0.8, "bite_snap"], [0.92, "bite_open"]],
  hands: [[0, "reach"], [0.18, "claw"], [0.5, "reach"], [0.68, "claw"]],
  window: { z: 0.36 }, claw: { L: [0.2], R: [0.7], hold: 0.24 },
  keys: [
    { u: 0, pose: { ...RI_IN_L } },
    { u: 0.38, pose: { ...RI_BACK_L } },
    { u: 0.62, pose: { ...RI_BACK_L } },
    { u: 0.9, pose: { ...RI_IN_L } },
    { u: 0.1, pose: { ...RI_BACK_R } },
    { u: 0.5, pose: { ...RI_IN_R } },
    { u: 0.86, pose: { ...RI_BACK_R } },
    // the body strains in with each claw (the face toward the prey: the engine's look)
    { u: 0.2, ease: "inOut", pose: { pelvisPos: [0.01, 0.825, 0.05], upChestRot: [0.14, 0.1, 0], headRot: [-0.46, -0.14, 0.04] } },
    { u: 0.7, ease: "inOut", pose: { pelvisPos: [-0.01, 0.825, 0.05], upChestRot: [0.14, -0.02, 0], headRot: [-0.46, 0.0, 0.08] } },
  ],
};

// --- z_bonnet_claw: on its knees on the bonnet, the chest leaned down toward the windscreen, the face pressed to it
// (the engine puts the root so the head is at the pane: `screen.head` = the head centre's [z, y] from the root, figure
// metres at height 1), the palms slap and claw at the glass by its head (reach pulses, `slap`).
const BC = {
  // (on all fours, the chest down low over the bonnet: a kneeling body would put its head over the roof line)
  pelvisPos: [0, 0.53, 0.0], pelvisRot: [1.0, 0, 0.02], lowSpineRot: [0.22, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-1.25, 0, 0.06],
  hipL: [-1.0, 0, 0.12], kneeL: 1.62, ankleL: 0.55, hipR: [-1.0, 0, -0.12], kneeR: 1.6, ankleR: 0.55,
};
const BC_BACK_L = ZL([0.26, 0.12, 0.26], [1, -0.3, -0.3]), BC_BACK_R = ZR([-0.26, 0.12, 0.26], [-1, -0.3, -0.3]);
const BC_HIT_L = ZL([0.26, 0.2, 0.34], [1, -0.5, -0.1]), BC_HIT_R = ZR([-0.26, 0.2, 0.34], [-1, -0.5, -0.1]);
const zBonnetClaw = {
  name: "z_bonnet_claw", label: "Zombie quỳ trên nắp capo, đập cào kính chắn gió", kind: "pose", dur: 1.25, base: { ...BC, ...BC_BACK_L, ...BC_HIT_R },
  contacts: NONE, expr: [[0, "bite_open"], [0.26, "bite_snap"], [0.42, "bite_open"], [0.76, "bite_snap"], [0.92, "bite_open"]], hands: "claw",
  screen: { head: [0.77, 0.67] }, slap: { R: [0.25], L: [0.75], hold: 0.12 },
  events: [{ u: 0.25, name: "slap_R" }, { u: 0.75, name: "slap_L" }],
  keys: [
    { u: 0, pose: { ...BC_BACK_R } },
    { u: 0.22, ease: "in", pose: { ...BC_HIT_R } },
    { u: 0.45, pose: { ...BC_BACK_R } },
    { u: 0.1, pose: { ...BC_BACK_L } },
    { u: 0.5, pose: { ...BC_BACK_L } },
    { u: 0.72, ease: "in", pose: { ...BC_HIT_L } },
    { u: 0.95, pose: { ...BC_BACK_L } },
    { u: 0.26, ease: "in", pose: { upChestRot: [0.12, -0.05, 0], headRot: [-1.3, -0.05, 0.02] } },
    { u: 0.55, pose: { upChestRot: [0.08, 0, 0], headRot: [-1.25, 0, 0.08] } },
    { u: 0.76, ease: "in", pose: { upChestRot: [0.12, 0.05, 0], headRot: [-1.3, 0.05, 0.1] } },
  ],
};

// --- z_bonnet_climb: from in front of the nose, facing it: both hands slam on the bonnet, a push-hop, one knee up onto it,
// the other, on its knees, then two crawls up the bonnet on its hands to the windscreen, into the claw pose. The body's
// path (up and along) is the engine's floor ride; the hands on the bonnet are its reaches (`CLIMB_DEAD` times).
export const BONNET_TIMES = { dur: 2.6, hands: [0.07, 0.31], ride: [0.16, 0.2], ground: 0.2, hop: 0.27, knee: 0.33, kneel: 0.43, crawl: 0.62, at: 0.9 };
const B_REACH = { ...ZS, pelvisPos: [0, 0.8, 0], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.22, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.55, 0, 0.06],
  ...ZL([0.2, 0.3, 0.4], [1, -0.4, -0.1]), ...ZR([-0.2, 0.3, 0.4], [-1, -0.4, -0.1]) };
const B_LOAD = { pelvisPos: [0, 0.72, -0.06], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.32, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.85, 0, 0.06],
  hipL: [-0.8, 0, 0.1], kneeL: 1.05, ankleL: -0.3, hipR: [-0.8, 0, -0.1], kneeR: 1.05, ankleR: -0.3,
  ...ZL([0.2, 0.14, 0.4], [1, -0.4, -0.1]), ...ZR([-0.2, 0.14, 0.4], [-1, -0.4, -0.1]) };
const B_HOP = { pelvisPos: [0, 0.62, -0.03], pelvisRot: [0.62, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.9, 0, 0.06],
  hipR: [-1.85, 0, -0.06], kneeR: 2.6, ankleR: 0.4, hipL: [0.3, 0, 0.08], kneeL: 0.25, ankleL: 0.5,
  ...ZL([0.2, -0.04, 0.36], [1, -0.4, -0.2]), ...ZR([-0.2, -0.04, 0.36], [-1, -0.4, -0.2]) };
const B_KNEE = { pelvisPos: [0, 0.5, -0.04], pelvisRot: [0.88, 0, 0], lowSpineRot: [0.32, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-1.15, 0, 0.06],
  hipR: [-0.86, 0, -0.06], kneeR: 1.6, ankleR: 0.5, hipL: [0.05, 0, 0.08], kneeL: 1.2, ankleL: 0.4,
  ...ZL([0.2, -0.14, 0.36], [1, -0.3, -0.2]), ...ZR([-0.2, -0.14, 0.36], [-1, -0.3, -0.2]) };
// on all fours on the bonnet (a crawl step: one hand forward, the other knee)
const B_FOURS = { ...BC, pelvisPos: [0, 0.46, 0.0], pelvisRot: [0.95, 0, 0], lowSpineRot: [0.32, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-1.2, 0, 0.06],
  hipL: [-0.95, 0, 0.12], kneeL: 1.6, ankleL: 0.55, hipR: [-0.95, 0, -0.12], kneeR: 1.6, ankleR: 0.55,
  ...ZL([0.2, -0.36, 0.3], [1, -0.2, -0.2]), ...ZR([-0.2, -0.36, 0.3], [-1, -0.2, -0.2]) };
const B_CRAWL_A = { ...B_FOURS, ...ZL([0.2, -0.3, 0.42], [1, -0.2, -0.2]), hipR: [-1.2, 0, -0.12], kneeR: 1.95 };
const B_CRAWL_B = { ...B_FOURS, ...ZR([-0.2, -0.3, 0.42], [-1, -0.2, -0.2]), hipL: [-1.2, 0, 0.12], kneeL: 1.95 };
const zBonnetClimb = {
  name: "z_bonnet_climb", label: "Zombie trèo lên nắp capo, bò tới kính chắn gió", kind: "oneshot", dur: BONNET_TIMES.dur, base: ZS,
  expr: [[0, "bite_open"], [0.3, "bite_snap"], [0.4, "bite_open"]], hands: [[0, "reach"], [0.1, "claw"]],
  contacts: { L: [[0, 0.215]], R: [[0, 0.2]] }, events: [{ u: 0.12, name: "hands_on" }, { u: 0.33, name: "land" }],
  keys: [
    { u: 0, pose: { ...ZS } },
    { u: 0.05, pose: { ...B_REACH } },
    { u: 0.2, ease: "inOut", pose: { ...B_LOAD } },
    { u: 0.27, ease: "inOut", pose: { ...B_HOP } },
    { u: 0.33, ease: "inOut", pose: { ...B_KNEE } },
    { u: 0.43, ease: "inOut", pose: { ...B_FOURS } },
    { u: 0.53, ease: "inOut", pose: { ...B_CRAWL_A } },
    { u: 0.63, ease: "inOut", pose: { ...B_CRAWL_B } },
    { u: 0.73, ease: "inOut", pose: { ...B_CRAWL_A } },
    { u: 0.9, ease: "inOut", pose: { ...BC, ...BC_BACK_L, ...BC_BACK_R } },
    { u: 1, pose: { ...BC, ...BC_BACK_L, ...BC_HIT_R } },
  ],
};

// --- z_drag_out: at an open door, facing into the car: lunges in, both hands on the collar of the one in the seat (the
// engine's reaches onto its neck), heaves back — two steps back as the body comes out over the sill — then drags it
// back along the ground, bent at the hips, walking backward. Its root path is the engine's (`DRAG_TIMES`).
export const DRAG_TIMES = { dur: 3.4, grab: [0.08, 0.2], haul: [0.2, 0.52], out: [0.4, 0.6], drop: [0.55, 0.68], drag: [0.68, 1], lunge: 0.14 };
const ZD_LEAN = { pelvisPos: [0, 0.78, 0.04], pelvisRot: [0.4, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.15, 0, 0], headRot: [-0.75, 0, 0.06],
  hipL: [-0.55, 0, 0.1], kneeL: 0.5, ankleL: 0.0, hipR: [0.1, 0.06, -0.1], kneeR: 0.3, ankleR: -0.3,
  ...ZL([0.12, 0.1, 0.42], [1, 0, -0.3]), ...ZR([-0.12, 0.1, 0.42], [-1, 0, -0.3]) };
const ZD_HEAVE = { pelvisPos: [0, 0.72, -0.12], pelvisRot: [-0.25, 0, 0], lowSpineRot: [0.0, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.2, 0, 0.06],
  hipL: [-0.25, 0, 0.1], kneeL: 0.55, ankleL: -0.2, hipR: [0.35, 0, -0.1], kneeR: 0.6, ankleR: 0.1,
  ...ZL([0.12, 0.02, 0.3], [1, -0.3, -0.4]), ...ZR([-0.12, 0.02, 0.3], [-1, -0.3, -0.4]) };
// dragging: bent at the hips over the body on the ground, the collar low in front
const ZD_DRAG = { pelvisPos: [0, 0.76, -0.14], pelvisRot: [0.8, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.95, 0, 0.06],
  hipL: [-0.72, 0, 0.1], kneeL: 0.3, ankleL: 0.1, hipR: [-0.72, 0, -0.1], kneeR: 0.3, ankleR: 0.1,
  ...ZL([0.12, -0.2, 0.36], [1, 0, -0.4]), ...ZR([-0.12, -0.2, 0.36], [-1, 0, -0.4]) };
const stepBack = (u, side, lift) => ({ u, pose: side === "L"
  ? { hipL: [0.35 * lift, 0, 0.1], kneeL: 0.9 * lift + 0.3, ankleL: 0.2 }
  : { hipR: [0.35 * lift, 0, -0.1], kneeR: 0.9 * lift + 0.3, ankleR: 0.2 } });
// The walk backward (the haul to the drop, then the drag) is keyed against the root's own travel (the engine's root plan
// for it, DRAG_WALK: metres back from the door's spot by u, figure m, the default `dist` 2.4): a planted foot stays where
// it landed while the hips go back over it (the thigh swings from behind the hip to in front of it), so when it lifts its
// clip pose is where the contact held it — no snap. `h0` keeps the legs under the bent body (the hips' bend).
export const DRAG_WALK = [[0.44, 0], [0.61, 1.0], [0.68, 1.0], [1, 2.65]];
const walkS = (u) => {
  const W = DRAG_WALK;
  if (u <= W[0][0]) return 0;
  for (let i = 1; i < W.length; i++) if (u <= W[i][0]) return W[i - 1][1] + ((W[i][1] - W[i - 1][1]) * (u - W[i - 1][0])) / (W[i][0] - W[i - 1][0]);
  return W[W.length - 1][1];
};
const BEND = [[0.3, 0.3], [0.44, -0.25], [0.52, -0.1], [0.63, 0.8], [1, 0.8]]; // (the pelvis' bend by u: the torso keys)
const bendAt = (u) => { for (let i = 1; i < BEND.length; i++) if (u <= BEND[i][0]) return BEND[i - 1][1] + ((BEND[i][1] - BEND[i - 1][1]) * (u - BEND[i - 1][0])) / (BEND[i][0] - BEND[i - 1][0]); return BEND[BEND.length - 1][1]; };
// swings [side, u0, u1]: the rest of the time that foot is planted
const SWINGS = [["L", 0.44, 0.5], ["R", 0.5, 0.555], ["L", 0.555, 0.61], ["R", 0.68, 0.744], ["L", 0.744, 0.808], ["R", 0.808, 0.872], ["L", 0.872, 0.936], ["R", 0.936, 0.995]];
function dragWalk() {
  const LEG = 0.86, keys = [], contacts = { L: [], R: [] };
  for (const side of ["L", "R"]) {
    const sw = SWINGS.filter((w) => w[0] === side);
    // its stances: before the first swing (from 0.4), between swings, after the last (to 1)
    const st = [];
    let a = 0.4;
    for (const w of sw) { st.push([a, w[1]]); a = w[2]; }
    st.push([a, 1]);
    const foot = st.map(([a0, b0], k) => (k === 0 ? walkS(a0) : k === st.length - 1 ? walkS(1) : walkS((a0 + b0) / 2)));
    const hipAt = (u, p) => -Math.max(0, bendAt(u) - 0.05) * 0.9 - Math.atan((walkS(u) - p) / LEG);
    const z = side === "L" ? 0.1 : -0.1;
    const leg = (u, hip, knee, ankle) => keys.push({ u, pose: { ["hip" + side]: [hip, 0, z], ["knee" + side]: knee, ["ankle" + side]: ankle } });
    st.forEach(([a0, b0], k) => {
      // (not to the very end: what follows the clip starts from free feet)
      contacts[side].push([+(a0 + (k ? 0.008 : 0)).toFixed(3), +(b0 - (k < st.length - 1 ? 0.008 : 0.02)).toFixed(3)]);
      for (let u = a0; u < b0 - 1e-6; u += 0.02) leg(+u.toFixed(3), hipAt(u, foot[k]), 0.3, 0.1);
      leg(b0, hipAt(b0, foot[k]), 0.3, 0.1);
      if (k < sw.length) {
        // the swing: lifted at its middle, the thigh going back from in front of the hip to behind it
        const w = sw[k], um = (w[1] + w[2]) / 2;
        leg(+um.toFixed(3), (hipAt(w[1], foot[k]) + hipAt(w[2], foot[k + 1])) / 2 + 0.12, 1.15, 0.25);
      }
    });
  }
  return { keys, contacts };
}
const WALK = dragWalk();
const LEGS = ["hipL", "kneeL", "ankleL", "hipR", "kneeR", "ankleR"];
const noLegs = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => !LEGS.includes(k)));
const zDragOut = {
  name: "z_drag_out", label: "Zombie túm cổ áo lôi người ra khỏi xe, kéo lê xuống đất", kind: "oneshot", dur: DRAG_TIMES.dur, base: ZS,
  expr: [[0, "bite_open"], [0.14, "bite_snap"], [0.24, "bite_open"], [0.6, "bite_snap"], [0.7, "bite_open"]], hands: [[0, "reach"], [0.12, "grip"]],
  contacts: { L: [[0, 0.24], [0.33, 0.44], ...WALK.contacts.L.slice(1)], R: [[0, 0.3], ...WALK.contacts.R] },
  events: [{ u: 0.14, name: "grab" }, { u: 0.6, name: "drop_body" }],
  keys: [
    { u: 0, pose: { ...ZS } },
    { u: DRAG_TIMES.lunge, ease: "out", pose: { ...ZD_LEAN } },
    { u: 0.3, pose: { ...ZD_LEAN, pelvisRot: [0.3, 0, 0] } },
    { u: 0.44, ease: "inOut", pose: noLegs(ZD_HEAVE) },
    { u: 0.52, ease: "inOut", pose: { pelvisRot: [-0.1, 0, 0] } },
    { u: 0.63, ease: "inOut", pose: noLegs(ZD_DRAG) },
    // the steps in to the door (the stepping foot lifts while the other one holds: `contacts`), then the walk back
    stepBack(0.28, "L", 1), stepBack(0.33, "L", 0),
    stepBack(0.345, "R", 0.8),
    ...WALK.keys,
    { u: 1, pose: noLegs(ZD_DRAG) },
  ],
};

// ===================================================================================================================
// The living — in the seat at a window
// ===================================================================================================================
// --- sit_fend_window: the window on its LEFT (the driver's door): leaning away to its right, the head turned to the threat,
// the near (left) forearm up in front of the face, the right hand braced on the seat
const FEND = {
  ...CAR_SEAT, lowSpineRot: [0.24, -0.12, 0.3], upChestRot: [0.06, -0.1, 0.22], headRot: [-0.05, 0.55, -0.1],
  ...HL([0.2, 0.3, 0.26], [1, -0.5, 0.2]), ...HR([-0.3, -0.3, 0.05], [-1, -0.3, -0.3]),
};
const sitFendWindow = {
  name: "sit_fend_window", label: "Ngồi trong xe né khỏi cửa kính, giơ tay che (cửa bên trái)", kind: "pose", dur: 1.6, base: FEND, expr: "panic", hands: { L: "spread", R: "grip" }, seat: true,
  keys: [
    { u: 0, pose: { lowSpineRot: [0.24, -0.12, 0.3], headRot: [-0.05, 0.55, -0.1] } },
    { u: 0.35, pose: { lowSpineRot: [0.26, -0.16, 0.36], headRot: [-0.08, 0.45, -0.14], ...HL([0.22, 0.34, 0.3], [1, -0.5, 0.2]) } },
    { u: 0.7, pose: { lowSpineRot: [0.23, -0.1, 0.28], headRot: [-0.03, 0.6, -0.08], ...HL([0.18, 0.26, 0.24], [1, -0.5, 0.2]) } },
  ],
};

// --- car_dragged_out: the door on its LEFT (as `car_get_out`; `_m` = the right): grabbed by the collar, hauled sideways out
// of the seat (its back to the door), out over the sill, dropped onto its back outside, dragged on its back by the collar
// (the shoulders lifted by the hands at its collar, the heels trailing, its hands on the wrists that hold it). Its place is
// the engine's: the seat ride's path (seat -> the edge -> out over the sill -> the ground), then its own root on the
// ground (DRAG_TIMES, shared with z_drag_out).
const SEATED = { ...CAR_SEAT, ...HL([0.12, -0.26, 0.3], [1, -0.3, -0.2]), ...HR([-0.12, -0.26, 0.3], [-1, -0.3, -0.2]) };
const GRABBED = { ...CAR_SEAT, lowSpineRot: [0.2, 0.2, -0.3], upChestRot: [0.05, 0.25, -0.2], headRot: [-0.1, 0.6, 0],
  ...HL([0.12, 0.3, 0.12], [1, -0.4, -0.3]), ...HR([-0.02, 0.32, 0.14], [-1, -0.4, 0]) };
// hauled: leaned back toward the door (its back to it), the legs drawn up out from under the dash, hands on the wrists
const HAULED = { pelvisPos: [0, 0.55, 0], pelvisRot: [-0.55, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [0.35, 0, 0],
  hipL: [-1.8, -0.05, 0.14], kneeL: 1.9, ankleL: 0.2, hipR: [-1.7, 0.05, -0.14], kneeR: 1.8, ankleR: 0.2,
  ...HL([0.08, 0.3, 0.1], [1, -0.3, -0.3]), ...HR([-0.08, 0.3, 0.1], [-1, -0.3, -0.3]) };
// out over the sill: half sitting on the air, leaned well back (the collar held up high), the legs trailing back to the car
const OVER_SILL = { ...HAULED, pelvisRot: [-0.75, 0, 0], lowSpineRot: [0.05, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.9, 0, 0],
  hipL: [-0.9, -0.05, 0.14], kneeL: 0.9, ankleL: 0.3, hipR: [-0.7, 0.05, -0.14], kneeR: 0.7, ankleR: 0.3 };
// on its back on the ground, the shoulders lifted by the collar
const DRAGGED = { pelvisPos: [0, 0.12, 0], pelvisRot: [-1.05, 0, 0], lowSpineRot: [-0.05, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.85, 0.1, 0],
  hipL: [-0.46, 0, 0.1], kneeL: 0.12, ankleL: 0.45, hipR: [-0.4, 0, -0.1], kneeR: 0.2, ankleR: 0.4,
  ...HL([0.1, 0.32, 0.05], [1, 0, -0.4]), ...HR([-0.1, 0.32, 0.05], [-1, 0, -0.4]), groundK: 0 };
const carDraggedOut = {
  name: "car_dragged_out", label: "Bị túm cổ áo lôi khỏi ghế xe, ngã ngửa, bị kéo lê (cửa bên trái)", kind: "oneshot", dur: DRAG_TIMES.dur, base: SEATED,
  expr: [[0, "shout"], [0.1, "panic"]], hands: [[0, "open"], [0.1, "grip"]], contacts: NONE,
  events: [{ u: 0.12, name: "grabbed" }, { u: 0.6, name: "hit_ground" }],
  keys: [
    { u: 0, pose: { ...SEATED } },
    { u: 0.12, ease: "out", pose: { ...GRABBED } },
    { u: 0.2, pose: { ...GRABBED, lowSpineRot: [0.1, 0.3, -0.4] } },
    { u: 0.36, ease: "inOut", pose: { ...HAULED } },
    { u: 0.5, ease: "inOut", pose: { ...OVER_SILL } },
    { u: 0.62, ease: "in", pose: { ...DRAGGED, pelvisPos: [0, 0.14, 0], headRot: [0.9, 0, 0], groundK: 0.6 } },
    { u: 0.7, ease: "out", pose: { ...DRAGGED } },
    { u: 0.85, pose: { ...DRAGGED, hipL: [-0.3, 0, 0.12], kneeL: 0.3, headRot: [0.8, 0.25, 0] } },
    { u: 1, pose: { ...DRAGGED, headRot: [0.85, -0.1, 0] } },
  ],
};

// ===================================================================================================================
// The living — onto / off a moving pickup
// ===================================================================================================================
// (the floor ride of the bed: the root path the engine plans — `JUMP_ON_TIMES`; poses as bed_climb's in clips/vehicles.js)
export const JUMP_ON_TIMES = {
  bed_jump_on: { dur: 2.5, hands: [0.05, 0.19], ride: [0.04, 0.12], hop: 0.18, knee: 0.27, kneel: 0.38, up: 0.52, spot: 0.88, hold: 0.86, off: 0.12 },
  bed_hauled_in: { dur: 2.7, grip: [0.0, 0.36], ride: [0.04, 0.12], hop: 0.24, knee: 0.3, kneel: 0.42, up: 0.56, spot: 0.9, hold: 0.88, off: 0.12 },
};
const RIDE_STAND = {
  pelvisPos: [0, 0.855, 0], pelvisRot: [0.08, 0, 0], lowSpineRot: [0.06, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.04, 0, 0],
  hipL: [-0.2, 0, 0.16], kneeL: 0.38, ankleL: -0.16, hipR: [-0.2, 0, -0.16], kneeR: 0.38, ankleR: -0.16,
};
const RUN_REACH = { pelvisPos: [0, 0.8, 0.02], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.35, 0, 0],
  hipL: [-0.7, 0, 0.08], kneeL: 0.5, ankleL: -0.1, hipR: [0.35, 0, -0.08], kneeR: 0.7, ankleR: 0.3,
  ...HL([0.2, -0.05, 0.45], [1, -0.4, 0]), ...HR([-0.2, -0.05, 0.45], [-1, -0.4, 0]) };
const J_LOAD = { pelvisPos: [0, 0.72, -0.04], pelvisRot: [0.5, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.45, 0, 0],
  hipL: [-0.8, 0, 0.1], kneeL: 1.0, ankleL: -0.3, hipR: [-0.2, 0, -0.1], kneeR: 0.6, ankleR: 0.2,
  ...HL([0.2, -0.05, 0.4], [1, -0.4, 0]), ...HR([-0.2, -0.05, 0.4], [-1, -0.4, 0]) };
const J_HOP = { pelvisPos: [0, 0.62, -0.03], pelvisRot: [0.5, 0, 0], lowSpineRot: [0.32, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.35, 0, 0],
  hipR: [-1.85, 0, -0.06], kneeR: 2.6, ankleR: 0.4, hipL: [0.3, 0, 0.08], kneeL: 0.25, ankleL: 0.5,
  ...HL([0.18, -0.2, 0.32], [1, -0.3, -0.2]), ...HR([-0.18, -0.2, 0.32], [-1, -0.3, -0.2]) };
const J_KNEE = { pelvisPos: [0, 0.5, -0.04], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.35, 0, 0],
  hipR: [-0.5, 0, -0.06], kneeR: 1.55, ankleR: 0.5, hipL: [0.3, 0, 0.08], kneeL: 1.2, ankleL: 0.4,
  ...HL([0.18, -0.36, 0.3], [1, -0.3, -0.2]), ...HR([-0.18, -0.36, 0.3], [-1, -0.3, -0.2]) };
const J_KNEEL = { ...J_KNEE, pelvisPos: [0, 0.48, -0.04], pelvisRot: [0.4, 0, 0], lowSpineRot: [0.2, 0, 0], headRot: [-0.2, 0, 0],
  hipR: [-0.38, 0, -0.06], kneeR: 1.55, ankleR: 0.5, hipL: [-0.38, 0, 0.06], kneeL: 1.55, ankleL: 0.5 };
const ROOF_HANDS = { ...HL([0.18, 0.2, 0.45], [1, -0.4, 0]), ...HR([-0.18, 0.2, 0.45], [-1, -0.4, 0]) };
const bedSteps = (u0) => [
  { u: u0, ease: "inOut", pose: { ...HS, pelvisPos: [0, 0.85, 0], kneeL: 0.35, kneeR: 0.35, lowSpineRot: [0.1, 0, 0] } },
  { u: u0 + 0.1, pose: { ...HS, pelvisPos: [0, 0.85, 0], hipL: [-0.42, 0, 0.08], kneeL: 0.25, ankleL: 0.05, hipR: [0.22, 0, -0.07], kneeR: 0.3, ankleR: -0.25 } },
  { u: u0 + 0.2, pose: { ...HS, pelvisPos: [0, 0.87, 0], hipL: [-0.05, 0, 0.07], kneeL: 0.1, hipR: [-0.35, 0, -0.07], kneeR: 0.95, ankleR: 0.1 } },
  { u: u0 + 0.28, pose: { ...HS, pelvisPos: [0, 0.85, 0], hipR: [-0.42, 0, -0.08], kneeR: 0.25, ankleR: 0.05, hipL: [0.22, 0, 0.07], kneeL: 0.3, ankleL: -0.25, ...HL([0.2, 0.25, 0.4], [1, -0.4, 0]), ...HR([-0.2, 0.25, 0.4], [-1, -0.4, 0]) } },
];
const bedJumpOn = {
  name: "bed_jump_on", label: "Chạy theo xe bán tải, chống tay nhảy lên thùng (cửa hậu đã hạ)", kind: "oneshot", dur: JUMP_ON_TIMES.bed_jump_on.dur, base: RUN_REACH, expr: "focused",
  hands: [[0, "open"], [0.06, "flat"], [0.3, "open"], [0.86, "grip"]],
  // (the last foot pushes off the ground as the hands land: the body is carried on with the pickup from there)
  contacts: { L: [[0, 0.12]], R: [] }, events: [{ u: 0.06, name: "hands_on" }, { u: 0.27, name: "land" }],
  keys: [
    { u: 0, pose: { ...RUN_REACH } },
    { u: 0.08, ease: "out", pose: { ...J_LOAD } },
    { u: 0.18, ease: "inOut", pose: { ...J_HOP } },
    { u: 0.27, ease: "inOut", pose: { ...J_KNEE } },
    { u: 0.38, ease: "inOut", pose: { ...J_KNEEL } },
    ...bedSteps(0.52),
    { u: 0.88, ease: "inOut", pose: { ...RIDE_STAND, ...ROOF_HANDS } },
    { u: 1, pose: { ...RIDE_STAND, ...ROOF_HANDS } },
  ],
};
// pulled in: the right arm up and out to the hand that takes it, then belly-first onto the tailgate, a knee up, kneel, up
const HAUL_REACH = { ...RUN_REACH, upChestRot: [0.0, 0.1, 0], headRot: [-0.5, 0.05, 0], ...HL([0.2, -0.05, 0.4], [1, -0.4, 0]), ...HR([-0.08, 0.42, 0.42], [-1, -0.2, -0.2]) };
const BELLY = { pelvisPos: [0, 0.6, -0.06], pelvisRot: [1.05, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.0, 0, 0], headRot: [-0.8, 0, 0],
  hipL: [0.15, 0, 0.1], kneeL: 0.5, ankleL: 0.4, hipR: [0.2, 0, -0.1], kneeR: 0.7, ankleR: 0.4,
  ...HL([0.22, -0.3, 0.3], [1, -0.3, -0.2]), ...HR([-0.08, 0.42, 0.44], [-1, -0.2, -0.2]) };
const bedHauledIn = {
  name: "bed_hauled_in", label: "Chạy theo xe, được kéo cổ tay lôi lên thùng (bụng lên cửa hậu, bò vào)", kind: "oneshot", dur: JUMP_ON_TIMES.bed_hauled_in.dur, base: HAUL_REACH, expr: [[0, "panic"], [0.5, "focused"]],
  hands: [[0, { L: "open", R: "grip" }], [0.36, "open"], [0.88, "grip"]],
  contacts: { L: [[0, 0.07]], R: [] }, events: [{ u: 0.17, name: "pulled" }, { u: 0.3, name: "land" }],
  keys: [
    { u: 0, pose: { ...HAUL_REACH } },
    { u: 0.1, ease: "out", pose: { ...HAUL_REACH, ...J_LOAD, ...HR([-0.06, 0.58, 0.36], [-1, -0.2, -0.2]) } },
    { u: 0.2, ease: "inOut", pose: { ...BELLY } },
    { u: 0.3, ease: "inOut", pose: { ...J_KNEE } },
    { u: 0.42, ease: "inOut", pose: { ...J_KNEEL } },
    ...bedSteps(0.56),
    { u: 0.9, ease: "inOut", pose: { ...RIDE_STAND, ...ROOF_HANDS } },
    { u: 1, pose: { ...RIDE_STAND, ...ROOF_HANDS } },
  ],
};
// --- haul_in: standing in the bed (at its spot by the cab, hands on the roof): turns and walks back to the dropped
// tailgate (the engine moves and turns its floor ride), down on the left knee at the end, leaning out, the right hand down
// to the runner's wrist (the engine's reach), heaves back as the runner comes up, lets go, up, and walks back to its spot
export const HAUL_TIMES = { dur: 3.8, walk: [0.02, 0.22], kneel: 0.29, grip: [0.32, 0.52], heave: 0.5, up: 0.68, back: [0.7, 0.92] };
const HAUL_KNEEL = { pelvisPos: [0, 0.5, -0.02], pelvisRot: [0.45, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.15, 0, 0], headRot: [-0.1, 0, 0],
  hipL: [-0.4, 0, 0.12], kneeL: 1.65, ankleL: 0.55, hipR: [-1.5, 0, -0.14], kneeR: 1.7, ankleR: -0.2,
  ...HL([0.25, -0.2, 0.2], [1, -0.4, -0.2]), ...HR([-0.12, -0.25, 0.5], [-1, -0.4, 0]) };
const HAUL_PULL = { ...HAUL_KNEEL, pelvisPos: [0, 0.42, -0.12], pelvisRot: [-0.05, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [0.0, 0, 0], headRot: [0.15, 0, 0],
  hipL: [-0.9, 0, 0.12], kneeL: 2.3, ankleL: 0.5, hipR: [-1.7, 0, -0.14], kneeR: 2.2, ankleR: 0.0,
  ...HL([0.3, -0.25, -0.1], [1, -0.4, -0.3]), ...HR([-0.12, 0.0, 0.2], [-1, -0.5, -0.4]) };
const steps = (u0, u1) => {
  const d = (u1 - u0) / 4;
  return [
    { u: u0 + d, pose: { ...RIDE_STAND, hipL: [-0.42, 0, 0.12], kneeL: 0.35, ankleL: 0.0, hipR: [0.15, 0, -0.12], kneeR: 0.45, ankleR: -0.3 } },
    { u: u0 + 2 * d, pose: { ...RIDE_STAND, hipL: [-0.1, 0, 0.12], kneeL: 0.3, hipR: [-0.45, 0, -0.12], kneeR: 1.0, ankleR: 0.1 } },
    { u: u0 + 3 * d, pose: { ...RIDE_STAND, hipR: [-0.42, 0, -0.12], kneeR: 0.35, ankleR: 0.0, hipL: [0.15, 0, 0.12], kneeL: 0.45, ankleL: -0.3 } },
  ];
};
const haulIn = {
  name: "haul_in", label: "Ra cửa hậu, quỳ, chìa tay kéo người đang chạy lên thùng xe, quay lại chỗ", kind: "oneshot", dur: HAUL_TIMES.dur, base: RIDE_STAND, expr: [[0, "focused"], [0.32, "shout"], [0.66, "focused"]],
  hands: [[0, "open"], [0.32, { L: "flat", R: "grip" }], [0.6, "open"]],
  // (no contacts: it stands on the moving bed floor — a planted contact pins a foot to the road)
  contacts: NONE,
  events: [{ u: 0.32, name: "grab" }, { u: 0.58, name: "let_go" }],
  keys: [
    { u: 0, pose: { ...RIDE_STAND, ...ROOF_HANDS } },
    ...steps(HAUL_TIMES.walk[0], HAUL_TIMES.walk[1]),
    { u: HAUL_TIMES.walk[1], pose: { ...RIDE_STAND } },
    { u: HAUL_TIMES.kneel, ease: "inOut", pose: { ...HAUL_KNEEL } },
    { u: 0.34, pose: { ...HAUL_KNEEL, pelvisRot: [0.8, 0, 0], lowSpineRot: [0.35, 0, 0], headRot: [-0.4, 0, 0], ...HR([-0.1, -0.42, 0.45], [-1, -0.4, 0]) } },
    { u: 0.41, ease: "inOut", pose: { ...HAUL_KNEEL, pelvisRot: [0.55, 0, 0], lowSpineRot: [0.25, 0, 0], headRot: [-0.25, 0, 0], ...HR([-0.1, -0.2, 0.4], [-1, -0.4, 0]) } },
    { u: HAUL_TIMES.heave, ease: "inOut", pose: { ...HAUL_PULL } },
    { u: 0.58, pose: { ...HAUL_PULL, ...HR([-0.2, -0.2, 0.2], [-1, -0.5, -0.3]) } },
    { u: 0.63, ease: "inOut", pose: { ...HAUL_KNEEL, pelvisRot: [0.25, 0, 0], ...HL([0.2, -0.3, 0.25], [1, -0.4, -0.2]), ...HR([-0.2, -0.3, 0.25], [-1, -0.4, -0.2]) } },
    { u: HAUL_TIMES.up, ease: "inOut", pose: { ...RIDE_STAND } },
    ...steps(HAUL_TIMES.back[0], HAUL_TIMES.back[1]),
    { u: HAUL_TIMES.back[1], pose: { ...RIDE_STAND } },
    { u: 1, ease: "inOut", pose: { ...RIDE_STAND, ...ROOF_HANDS } },
  ],
};
// --- bed_jump_off: standing in the bed, turned to face the side it jumps off (the engine turns it and lets it go at
// `JUMP_OFF_TIMES.release`): a step to the side wall, both hands on its top rail, a crouch, a spring up and out over the
// rail (the knees tucked over it), the legs come down under it in the air for the landing (the flight is the engine's:
// the vehicle's speed + the jump, under gravity)
export const JUMP_OFF_TIMES = { dur: 1.3, rail: [0.32, 0.49], crouch: 0.42, spring: 0.52, release: 0.6, land: 1 };
const JO_CROUCH = { pelvisPos: [0, 0.6, -0.04], pelvisRot: [0.45, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.4, 0, 0],
  hipL: [-1.25, 0, 0.14], kneeL: 1.75, ankleL: -0.45, hipR: [-1.25, 0, -0.14], kneeR: 1.75, ankleR: -0.45,
  ...HL([0.25, -0.3, 0.3], [1, -0.4, -0.2]), ...HR([-0.25, -0.3, 0.3], [-1, -0.4, -0.2]) };
const JO_TUCK = { pelvisPos: [0, 0.7, 0.0], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.2, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.2, 0, 0],
  hipL: [-1.6, 0, 0.16], kneeL: 2.0, ankleL: -0.2, hipR: [-1.6, 0, -0.16], kneeR: 2.0, ankleR: -0.2,
  ...HL([0.28, -0.35, 0.15], [1, -0.4, -0.2]), ...HR([-0.28, -0.35, 0.15], [-1, -0.4, -0.2]) };
const JO_AIR = { pelvisPos: [0, 0.8, 0.0], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.15, 0, 0],
  hipL: [-0.55, 0, 0.14], kneeL: 0.75, ankleL: -0.1, hipR: [-0.45, 0, -0.14], kneeR: 0.6, ankleR: -0.1,
  ...HL([0.42, 0.1, 0.1], [1, -0.2, -0.3]), ...HR([-0.42, 0.1, 0.1], [-1, -0.2, -0.3]), groundK: 0 };
const bedJumpOff = {
  name: "bed_jump_off", label: "Nhảy khỏi thùng xe đang chạy (chống tay lên thành, bật qua)", kind: "oneshot", dur: JUMP_OFF_TIMES.dur, base: RIDE_STAND, expr: [[0, "focused"], [0.5, "grim"]],
  hands: [[0, "open"], [0.2, "flat"], [0.62, "spread"]], contacts: NONE, events: [{ u: 0.52, name: "leap" }],
  keys: [
    { u: 0, pose: { ...RIDE_STAND } },
    { u: 0.2, ease: "inOut", pose: { ...RIDE_STAND, pelvisPos: [0, 0.82, 0], ...HL([0.25, -0.1, 0.35], [1, -0.4, -0.2]), ...HR([-0.25, -0.1, 0.35], [-1, -0.4, -0.2]) } },
    { u: JUMP_OFF_TIMES.crouch, ease: "inOut", pose: { ...JO_CROUCH } },
    { u: JUMP_OFF_TIMES.spring, ease: "out", pose: { ...JO_TUCK } },
    { u: 0.7, pose: { ...JO_TUCK, hipL: [-1.2, 0, 0.16], kneeL: 1.5, hipR: [-1.2, 0, -0.16], kneeR: 1.5, ...HL([0.4, 0.0, 0.15], [1, -0.2, -0.3]), ...HR([-0.4, 0.0, 0.15], [-1, -0.2, -0.3]) } },
    { u: 0.88, ease: "inOut", pose: { ...JO_AIR } },
    { u: 1, pose: { ...JO_AIR } },
  ],
};
// --- land_roll: lands with the speed it had, the way it was going is to its RIGHT: deep into the knees, tipped over
// onto the right hip and side, lying along the way it faced, half a turn about its long axis (over the back onto the left
// side) — a log roll that carries it along — then up off the left side onto the knees and on its feet. (A dive roll over
// the head is impossible on this rig: roll_to_cover in clips/firefight.js, the same roll without a gun.) The root path
// along the ground is the engine's (the speed it lands with, slowing at μ g).
const P2 = Math.PI / 2;
const LIE_LEGS = { hipL: [0.04, -0.02, 0.06], kneeL: 0.15, ankleL: 0.3, hipR: [0.06, 0.02, -0.06], kneeR: 0.12, ankleR: 0.3 };
const TUCKED_ARMS = { ...HL([0.12, -0.05, 0.2], [1, -0.3, -0.2]), ...HR([-0.12, -0.05, 0.2], [-1, -0.3, -0.2]) };
const lieRoll = (psi) => ({ pelvisPos: [0, 0.11, 0], pelvisRot: [P2 - 0.24, psi, 0], lowSpineRot: [0, 0, 0], upChestRot: [0, 0, 0], headRot: [0, 0, 0], ...LIE_LEGS, ...TUCKED_ARMS, groundK: 1 });
const LAND_DEEP = { pelvisPos: [0, 0.48, 0.0], pelvisRot: [0.4, 0, -0.15], lowSpineRot: [0.3, 0, -0.1], upChestRot: [0.15, 0, 0], headRot: [-0.4, 0, 0.1],
  hipL: [-1.6, 0, 0.18], kneeL: 2.1, ankleL: -0.5, hipR: [-1.5, 0, -0.22], kneeR: 2.0, ankleR: -0.45,
  ...HL([0.35, -0.1, 0.25], [1, -0.3, -0.2]), ...HR([-0.4, -0.25, 0.15], [-1, -0.3, -0.2]) };
export const LAND_ROLL_TIMES = { dur: 2.1, land: 0.0, side: 0.3, over: 0.62, up: 0.82 };
const RS = (sec) => sec / LAND_ROLL_TIMES.dur;
const landRoll = {
  name: "land_roll", label: "Tiếp đất khi đang lao theo xe → ngã nghiêng, lăn dọc thân, đứng dậy (lăn sang phải)", kind: "oneshot", dur: LAND_ROLL_TIMES.dur, base: JO_AIR,
  expr: [[0, "grim"], [0.3, "shout"], [0.8, "focused"]], hands: "open",
  // (the feet: planted on the landing only — from the drop onto the hip, the legs are keyed)
  contacts: { L: [[0.0, RS(0.12)], [RS(1.9), 1]], R: [[0.0, RS(0.14)], [RS(1.95), 1]] },
  events: [{ u: 0, name: "land" }, { u: RS(0.45), name: "hit_ground" }, { u: RS(1.2), name: "push_up" }],
  keys: [
    { u: 0, pose: { ...JO_AIR } },
    { u: RS(0.1), ease: "out", pose: { ...LAND_DEEP } },
    // over onto the right hip and side (as roll_to_cover), the arms tucked in
    { u: RS(0.3), pose: { pelvisPos: [0, 0.3, -0.08], pelvisRot: [0.8, 0.35, -0.08], lowSpineRot: [0.14, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.4, 0, 0], hipL: [-1.8, -0.1, 0.2], kneeL: 2.2, ankleL: -0.5, hipR: [-1.6, 0.12, -0.24], kneeR: 2.2, ankleR: -0.5, ...TUCKED_ARMS, groundK: 0.4 } },
    { u: RS(0.48), pose: { pelvisPos: [0, 0.16, -0.03], pelvisRot: [1.2, 1.12, 0], lowSpineRot: [0.05, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.12, 0, 0], hipL: [-0.85, -0.05, 0.1], kneeL: 1.05, ankleL: 0.1, hipR: [-0.75, 0.05, -0.1], kneeR: 0.95, ankleR: 0.1, ...TUCKED_ARMS, groundK: 0.85 } },
    { u: RS(0.68), ease: "out", pose: lieRoll(P2) },
    { u: RS(0.88), pose: lieRoll(Math.PI) },
    { u: RS(1.08), pose: lieRoll(3 * P2) },
    // up off the left side, face-down onto the knees, and up
    { u: RS(1.34), pose: { pelvisPos: [0, 0.55, -0.05], pelvisRot: [1.3, 1.85 * Math.PI, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.4, 0, 0], hipL: [-1.2, -0.06, 0.14], kneeL: 1.6, ankleL: 0.3, hipR: [-1.1, 0.06, -0.16], kneeR: 1.5, ankleR: 0.3, ...HL([0.2, -0.4, 0.3], [1, -0.3, -0.2]), ...HR([-0.2, -0.4, 0.3], [-1, -0.3, -0.2]), groundK: 0.4 } },
    { u: RS(1.58), pose: { pelvisPos: [0, 0.5, -0.08], pelvisRot: [0.8, 2 * Math.PI, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.4, 0, 0], hipL: [-1.55, -0.08, 0.16], kneeL: 2.2, ankleL: -0.3, hipR: [-1.45, 0.08, -0.18], kneeR: 2.2, ankleR: -0.3, ...TUCKED_ARMS, groundK: 0 } },
    { u: RS(1.9), ease: "inOut", pose: { ...HS, pelvisRot: [0.1, 2 * Math.PI, 0], pelvisPos: [0, 0.8, 0], kneeL: 0.5, kneeR: 0.5 } },
    { u: 1, ease: "out", pose: { ...HS, pelvisRot: [0.03, 2 * Math.PI, 0] } },
  ],
};

// --- stand_ride_pole: standing in a bus aisle, feet apart, the right hand up on a grab pole (the engine's reach), the
// left arm loose; swaying with the bus (the ride's sway)
const POLE_STAND = { ...RIDE_STAND, ...HR([-0.2, 0.45, 0.2], [-1, -0.3, -0.3]), ...HL([0.2, -0.38, 0.06], [1, -0.4, 0]) };
const standRidePole = {
  name: "stand_ride_pole", label: "Đứng trên xe buýt, một tay nắm cột vịn", kind: "pose", dur: 3.4, base: POLE_STAND, expr: "calm", hands: { L: "open", R: "grip" },
  keys: [
    { u: 0, pose: { ...POLE_STAND } },
    { u: 0.4, pose: { pelvisPos: [0.01, 0.85, 0], headRot: [-0.02, 0.3, 0] } },
    { u: 0.75, pose: { pelvisPos: [-0.01, 0.855, 0], headRot: [-0.05, -0.2, 0] } },
  ],
};

// --- the step in to the car (from the walk / the chase): one step, square to the door, into the slap / reach pose (the
// engine's root plan: from where it stands to its spot at the glass)
// (the arms go up to where they will be first, then the step: never forward into the door under the sill)
const ARMS = ["shL", "elL", "shR", "elR"];
const stepIn = (name, label, to) => ({
  name, label, kind: "oneshot", dur: 0.6, base: ZS, expr: "bite_open", hands: "claw",
  contacts: { L: [[0, 0.3], [0.62, 1]], R: [[0, 1]] },
  keys: [
    { u: 0, pose: { ...ZS } },
    { u: 0.3, pose: Object.fromEntries(ARMS.map((k) => [k, to[k]])) },
    { u: 0.45, pose: { hipL: [-0.5, 0, 0.1], kneeL: 0.8, ankleL: 0.1, pelvisPos: [0, 0.8, 0.02] } },
    { u: 1, ease: "out", pose: { ...to } },
  ],
});
const zGlassIn = stepIn("z_glass_in", "Zombie bước sát cửa xe, giơ tay đập kính", zGlassSlap.base);
// (to the open window the arms come up first — over the sill, never into the door under it)
const zWindowIn = stepIn("z_window_in", "Zombie bước sát cửa sổ vỡ, chồm vào", { ...RI, ...ZL([0.2, 0.3, 0.24], [1, 0.3, -0.3]), ...ZR([-0.2, 0.3, 0.24], [-1, 0.3, -0.3]) });

const MIRRORED = [
  mirrorClip(sitFendWindow, "sit_fend_window_m", "Ngồi trong xe né khỏi cửa kính, giơ tay che (cửa bên phải)"),
  mirrorClip(carDraggedOut, "car_dragged_out_m", "Bị túm cổ áo lôi khỏi ghế xe (cửa bên phải)"),
  mirrorClip(landRoll, "land_roll_m", "Tiếp đất khi đang lao theo xe → lăn sang trái, đứng dậy"),
  mirrorClip(bedJumpOff, "bed_jump_off_m", "Nhảy khỏi thùng xe đang chạy (bên kia)"),
];

export const AT_VEHICLE_CLIPS = [
  zGlassSlap, zReachInWindow, zGlassIn, zWindowIn, zBonnetClimb, zBonnetClaw, zDragOut,
  sitFendWindow, carDraggedOut, bedJumpOn, bedHauledIn, haulIn, bedJumpOff, landRoll, standRidePole, ...MIRRORED,
];
