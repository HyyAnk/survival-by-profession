// H3 motion core — getting in and out of a vehicle through a side door (wave 6b, 2026-12-10).
//
//   actors.<id>.motion.board:  [{ t, vehicle, door: "fl", seat, how: "walk" | "dive", then, wheel }]
//   actors.<id>.motion.alight: [{ t, how: "step" | "quick", shut: true, vehicle, door }]
//
//   board   the actor stands at the door's `board_<door>` spot (a walk `to: { vehicle, point: "board_fl" }` brings it
//           there) and at t: takes the handle, the door opens, it steps into the opening with its back to the seat, sits
//           on the seat's edge, swings its legs in, pulls the door shut — `car_get_in` (2.6 s). `how: "dive"` = yanks it
//           open and goes in head first under threat, the door slammed behind (`car_dive_in`, 1.6 s).
//           seat: by the door — fl -> seat_driver, fr -> seat_front, rl -> seat_rear_l, rr -> seat_rear_r.
//           then: the clip it sits on with (default: the driver `sit_drive`, else `sit_ride`) unless the stage writes its own
//           segment by then; wheel: the driver's hands go on the wheel (`wheel_l` / `wheel_r` reaches) after it, until
//           it gets out (default true for seat_driver of a vehicle with a steering wheel).
//   alight  the reverse (`car_get_out`, 2.5 s): the inside pull, the door opens, the legs swing out, it stands up in the
//           opening, steps out of the door's arc to the `shut_<door>` spot and pushes the door shut by its far end
//           (`shut: false` = leaves it open);
//           `how: "quick"` = the same, faster (×1.6), and the door stays open. The vehicle and door default to the last
//           board. The actor then stands at `shut_<door>` (or in the opening, door left open): the stage writes the walk
//           away from there.
//
// What it writes (into the motion copy compileSceneTracks works on — the scene JSON is never changed):
//   - a segment with that clip and `rootPlan`: the step from where the actor is to the door's gap (world points, turned)
//   - one `ride` entry per board … alight: from the sit-down to the stand-up, with a `path` (seat edge facing out ->
//     the seat facing forward, and back) and a `handoff` (where the root stands when the ride lets go: the gap)
//   - `reach` entries: the handle, the door's top edge while it sits / stands, the inside pull, the wheel
//   - the door joint's keys (open, held, shut — the slam speeds up into the frame), unless the stage keys that door itself
// The vehicle must stand still from t to the end of the clip (it is not checked: a stage that drives off sooner sees the
// body pulled along with the seat).
import { BOARD_TIMES } from "./clips/vehicles.js";
import { vehicleGeo } from "./vehicle-geo.js";
import * as THREE from "../vendor/three.module.js";
import { vehicleFrame, vehicleLocalPoint, setAutoJoint } from "./motion-vehicle.js";
import { SEAT_OFFSET } from "./motion-carry.js";

// how far ahead of the pelvis the feet are, sitting on the seat's edge (clips/vehicles.js SIT_EDGE: 0.39 × the body scale)
const LEAD = 0.405;
const SEAT_OF = { fl: "seat_driver", fr: "seat_front", rl: "seat_rear_l", rr: "seat_rear_r" };

/** World [x, z] of a vehicle point at t (model point -> its frame). */
function worldXZ(vs, local, t) {
  const F = vehicleFrame(vs, t);
  const p = local.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
  return [p.x, p.z];
}
/** World yaw of a direction given as a yaw in the vehicle's frame. */
const worldYaw = (vs, t, yawLocal) => vehicleFrame(vs, t).at.yaw + yawLocal;

/**
 * Expand `board` / `alight` of one actor's motion copy (mutates `m`: segs, ride, reach). `vehicles` = Map id -> spec
 * (prepareVehicles done). Returns the warnings.
 */
export function expandBoards(m, id, vehicles, duration) {
  const events = [
    ...(m.board || []).map((b) => ({ ...b, kind: "board" })),
    ...(m.alight || []).map((b) => ({ ...b, kind: "alight" })),
  ].sort((a, b) => a.t - b.t);
  if (!events.length) return [];
  const warn = [];
  m.segs = [...(m.segs || [])];
  m.ride = [...(m.ride || [])];
  m.reach = [...(m.reach || [])];
  const doorKeys = new Map(); // vehicle spec -> { door joint -> [[t, deg, ease]] }
  const addDoor = (vs, joint, keys) => {
    const m2 = doorKeys.get(vs) || doorKeys.set(vs, {}).get(vs);
    (m2[joint] = m2[joint] || []).push(...keys);
  };
  let open = null; // the board whose ride is still open
  for (const ev of events) {
    const vid = ev.vehicle ?? (open && open.vehicle);
    const vs = vehicles.get(vid);
    const g = vehicleGeo(vs);
    const door = ev.door ?? (open && open.door) ?? "fl";
    const D = g && g.doors && g.doors["door_" + door];
    if (!D) {
      warn.push(`[H3 motion] ${id}: ${ev.kind} at ${ev.t}s — vehicle "${vid}" has no side door "door_${door}" (a City Kit model with doors?)`);
      continue;
    }
    const s = D.side; // +1: the hinge is on the left of one who faces the car (the clip as authored), -1: mirrored
    const name = ev.kind === "board" ? (ev.how === "dive" ? "car_dive_in" : "car_get_in") : "car_get_out";
    const T = BOARD_TIMES[name];
    const rate = ev.kind === "alight" && ev.how === "quick" ? 1.6 : 1;
    const dur = T.dur / rate;
    const at = (u) => ev.t + u * dur;
    const clip = s > 0 ? name : name + "_m";
    const L = s > 0 ? "handL" : "handR", R = s > 0 ? "handR" : "handL"; // L = the hand on the hinge side (facing the car)
    const seat = ev.seat ?? (open && open.seat) ?? SEAT_OF[door] ?? "seat_driver";
    // the gap: where the feet stand when it sits on the seat's edge facing out — so the ride takes the body over from its
    // own clip without a jump (the seat + SEAT_OFFSET + the edge, then LEAD ahead of the pelvis, out of the door)
    const seatP = vehicleLocalPoint(vs, seat, ev.t);
    if (!seatP) { warn.push(`[H3 motion] ${id}: ${ev.kind} at ${ev.t}s — vehicle "${vid}" has no "${seat}"`); continue; }
    const sc = vehicleFrame(vs, ev.t).scale;
    const gapL = seatP.clone().add(new THREE.Vector3(SEAT_OFFSET[0] + s * 0.34, 0, SEAT_OFFSET[2] + 0.1));
    gapL.x += (s * LEAD) / sc;
    gapL.y = 0;
    const gapW = worldXZ(vs, gapL, ev.t);
    const boardW = worldXZ(vs, vehicleLocalPoint(vs, "board_" + door, ev.t), ev.t);
    const handleW = worldXZ(vs, vehicleLocalPoint(vs, "handle_" + door, ev.t), ev.t);
    const outYaw = worldYaw(vs, ev.t, (s * Math.PI) / 2); // facing out of the door
    const inYaw = worldYaw(vs, ev.t, (-s * Math.PI) / 2);
    const faceHandle = Math.atan2(handleW[0] - boardW[0], handleW[1] - boardW[1]);
    const edge = [s * 0.34, 0, 0.1]; // the seat's edge, facing out (model metres off the seat + SEAT_OFFSET)
    const reach = (limb, point, u0, u1, f = 0.1) => m.reach.push({ t0: at(u0), t1: at(u1), limb, target: { vehicle: vid, point }, fade: f * dur, fadeOut: f * dur, hand: "grip", board: true });
    const dj = "door_" + door, openDeg = D.open;
    if (ev.kind === "board") {
      if (open) warn.push(`[H3 motion] ${id}: boards again at ${ev.t}s without getting out of "${open.vehicle}" first`);
      const dive = ev.how === "dive";
      // the segment: from the spot beside the door into the opening (a dive goes in facing the car, no turn)
      m.segs.push({
        t0: ev.t, clip, rate, fade: 0.2, board: true,
        rootPlan: dive
          ? [{ u: 0 }, { u: 0.08, yaw: faceHandle, ease: "inOut" }, { u: T.step[1], pos: gapW, yaw: inYaw, ease: "inOut" }]
          : [{ u: 0 }, { u: 0.08, yaw: faceHandle, ease: "inOut" }, { u: T.step[0], yaw: faceHandle }, { u: T.step[1], pos: gapW, yaw: outYaw, ease: "inOut", turn: s > 0 ? 1 : -1 }],
      });
      const path = dive
        ? [{ t: at(T.sit[0]), pos: [s * 0.3, 0.1, 0.05], yaw: -s * Math.PI / 2 }, { t: at(T.sit[1]), pos: [s * 0.18, 0.04, 0.05], yaw: -s * Math.PI / 2 }, { t: at(T.swing[1]), pos: [0, 0, 0], yaw: 0 }]
        : [{ t: at(T.sit[0]), pos: edge, yaw: (s * Math.PI) / 2, lead: LEAD }, { t: at(T.sit[1]), pos: edge, yaw: (s * Math.PI) / 2, lead: LEAD }, { t: at(T.swing[1]), pos: [0, 0, 0], yaw: 0, lead: 0 }];
      open = { vehicle: vid, door, seat, ride: { t0: at(T.sit[0]), t1: duration + 60, vehicle: vid, seat, fade: (T.sit[1] - T.sit[0]) * dur, fadeOut: 0, path, sway: ev.sway ?? 1, board: true } };
      m.ride.push(open.ride);
      reach(L, "handle_" + door, T.handle[0], T.handle[1], 0.05);
      if (!dive) reach(R, "edge_" + door, T.edge[0], T.edge[1], 0.06);
      reach(L, "pull_" + door, T.pull[0], T.pull[1], 0.06);
      addDoor(vs, dj, [[at(T.open[0]), 0], [at(T.open[1]), openDeg, dive ? "out" : "smooth"], [at(T.shut[0]), openDeg], [at(T.shut[1]), 0, "in"]]);
      // what it sits on with, and the hands on the wheel
      const end = at(1);
      const own = m.segs.some((x) => !x.board && x.t0 > ev.t - 1e-6 && x.t0 < end + 0.5);
      const isDriver = seat === "seat_driver" && g.wheel;
      if (!own) m.segs.push({ t0: end, clip: ev.then || (isDriver ? "sit_drive" : "sit_ride"), fade: 0.3, board: true });
      open.wheel = (ev.wheel ?? isDriver) ? end : null;
    } else {
      if (!open) {
        warn.push(`[H3 motion] ${id}: gets out at ${ev.t}s but never got in`);
        continue;
      }
      const quick = ev.how === "quick", shut = ev.shut ?? !quick;
      const r = open.ride;
      r.t1 = at(T.stand[1]);
      r.fadeOut = (T.stand[1] - T.stand[0]) * dur;
      r.path.push({ t: at(T.swing[0]), pos: [0, 0, 0], yaw: 0, lead: 0 }, { t: at(T.swing[1]), pos: edge, yaw: (s * Math.PI) / 2, lead: LEAD }, { t: r.t1, pos: edge, yaw: (s * Math.PI) / 2, lead: LEAD });
      // the segment: unseen while it is seated, the root is put in the opening facing out; after the stand-up it steps out
      // of the door's arc to the spot beside its far end, turned to the door, and pushes it shut with the near hand
      const shutW = worldXZ(vs, vehicleLocalPoint(vs, "shut_" + door, ev.t), ev.t);
      const edgeOpen = worldXZ(vs, vehicleLocalPoint(vs, "edge_" + door, at(T.shut[0])), at(T.shut[0]));
      const toDoor = Math.atan2(edgeOpen[0] - shutW[0], edgeOpen[1] - shutW[1]);
      m.segs.push({
        t0: ev.t, clip, rate, fade: 0.2, board: true,
        rootPlan: [{ u: 0, yaw: outYaw }, { u: 0.06, pos: gapW, yaw: outYaw }, { u: T.step[0], pos: gapW, yaw: outYaw },
          ...(shut ? [{ u: T.step[1], pos: shutW, yaw: toDoor, ease: "inOut", turn: s > 0 ? 1 : -1 }] : [])],
      });
      if (open.wheel != null) {
        // (the near hand leaves the wheel first: it goes for the door's pull)
        m.reach.push({ t0: open.wheel, t1: ev.t + 0.08 * dur, limb: "handL", target: { vehicle: vid, point: "wheel_l" }, fade: 0.3, fadeOut: 0.08 * dur, hand: "grip", board: true });
        m.reach.push({ t0: open.wheel, t1: ev.t + 0.2 * dur, limb: "handR", target: { vehicle: vid, point: "wheel_r" }, fade: 0.3, fadeOut: 0.15 * dur, hand: "grip", board: true });
      }
      reach(L, "pull_" + door, T.pull[0], T.pull[1], 0.06);
      reach(R, "edge_" + door, T.edge[0], T.edge[1], 0.06);
      // (from beside the open door's far end it stands on the door's INNER side: the hand on that face swings it shut)
      if (shut) reach(L, "edge_" + door, T.push[0], T.push[1], 0.06);
      addDoor(vs, dj, [[at(T.open[0]), 0], [at(T.open[1]), openDeg], ...(shut ? [[at(T.shut[0]), openDeg], [at(T.shut[1]), 0, "in"]] : [])]);
      open = null;
    }
  }
  if (open && open.wheel != null) {
    m.reach.push({ t0: open.wheel, t1: duration + 60, limb: "handL", target: { vehicle: open.vehicle, point: "wheel_l" }, fade: 0.3, fadeOut: 0, hand: "grip", board: true });
    m.reach.push({ t0: open.wheel, t1: duration + 60, limb: "handR", target: { vehicle: open.vehicle, point: "wheel_r" }, fade: 0.3, fadeOut: 0, hand: "grip", board: true });
  }
  for (const [vs, joints] of doorKeys) {
    for (const [joint, keys] of Object.entries(joints)) {
      if (vs.joints && vs.joints[joint]) continue; // (the stage keys this door itself)
      setAutoJoint(vs, joint, mergeDoorKeys(keys));
    }
  }
  return warn;
}
/** Several actors' keys on one door, time-sorted (a door already open stays open: the later key wins its own time). */
function mergeDoorKeys(keys) {
  return keys.slice().sort((a, b) => a[0] - b[0]);
}
