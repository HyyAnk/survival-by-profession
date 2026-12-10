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
import { BOARD_TIMES, CLIMB_TIMES } from "./clips/vehicles.js";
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
    // wave 6b-2: a climb — over the tailgate into the bed (`onto: "bed"`), or up a high cab door (its sill > 0.6 m)
    const climb = ev.kind === "board" ? (ev.onto === "bed" ? "bed" : D && D.yMin * vehicleFrame(vs, ev.t).scale > 0.6 ? "cab" : null) : open && open.climb;
    if (climb) {
      if (ev.kind === "board" && open) warn.push(`[H3 motion] ${id}: boards again at ${ev.t}s without getting out of "${open.vehicle}" first`);
      const r = climbEvent({ m, id, ev, vid, vs, g, door, D, kind: climb, open, duration, addDoor, warn });
      open = ev.kind === "board" ? r : null;
      continue;
    }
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
      // (a seat far in from the door — a pickup's wide cab: the hand on the door's edge draws it in as it sits, so the
      //  inside pull is within reach after — wave 6b-2)
      const sp = vehicleLocalPoint(vs, seat, ev.t), far = !dive && sp && Math.abs(D.innerX - sp.x) > 0.38;
      const drawDeg = far ? Math.min(openDeg, 32) : openDeg;
      if (!dive) reach(R, "edge_" + door, T.edge[0], far ? T.sit[1] : T.edge[1], 0.06);
      reach(L, "pull_" + door, T.pull[0], T.pull[1], 0.06);
      addDoor(vs, dj, [[at(T.open[0]), 0], [at(T.open[1]), openDeg, dive ? "out" : "smooth"], ...(far ? [[at((T.edge[1] + T.sit[0]) / 2), openDeg], [at(T.sit[1]), drawDeg]] : []), [at(T.shut[0]), drawDeg], [at(T.shut[1]), 0, "in"]]);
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
// ---------------------------------------------------------------------------------------------------------------------
// Wave 6b-2: climbs (`bed_climb` over a dropped tailgate, `cab_climb_in` up a high cab step) — and the way out, the same
// plan played backwards (`bed_climb_out`, `cab_climb_out`: down the step facing the cab, back over the tailgate, the
// tailgate / door shut at the end). A plan in u (0..1 of the clip): the actor's own root path, the rides (a floor ride —
// `point: "root"`, the feet on the step / tailgate / floor — and the seat ride on top of it), the reaches, the joint keys.
// ---------------------------------------------------------------------------------------------------------------------
function climbPlan(kind, vs, g, door, D, ev) {
  const L3 = (n) => vehicleLocalPoint(vs, n, ev.t);
  const yawF = worldYaw(vs, ev.t, 0);
  // (a floor ride stands the soles on its spot; on the ground before it, the foot plant keeps the soles there with the
  //  pelvis an ankle height lower — the ground keys sit that much lower, so the hand-over does not jump; and they hold
  //  until the last foot leaves the ground, `off`: a root that rises under a planted foot sinks the pelvis, then pops)
  const g0 = -0.035 / vehicleFrame(vs, ev.t).scale;
  if (kind === "bed") {
    const C = CLIMB_TIMES.bed_climb, T = g.tailgate, bed = L3("bed");
    if (!T || !bed) return { error: `vehicle has no tailgate / "bed" (a pickup?)` };
    const tb = L3("tail_board"), top = T.pivot[1] + 0.04;
    // where it rides: standing up near the cab, both hands on the back edge of the cab roof (found from the body: the
    // highest flat face across the middle, ahead of the bed); `spot: [x, z]` (bed metres) / `hold: false` override
    const roof = cabRoofEdge(g);
    const spot = ev.spot || (roof ? [0, roof.z - 0.55 - bed.z] : [0, 0]);
    const holds = ev.hold === false || !roof ? [] : [
      { limb: "handL", point: `bed+0.3,${(roof.y - bed.y).toFixed(3)},${(roof.z - 0.04 - bed.z).toFixed(3)}` },
      { limb: "handR", point: `bed+-0.3,${(roof.y - bed.y).toFixed(3)},${(roof.z - 0.04 - bed.z).toFixed(3)}` },
    ];
    const rel = (x, y, z) => [x - bed.x, y - bed.y, z - bed.z];
    const tbW = worldXZ(vs, tb, ev.t);
    return {
      clip: "bed_climb", out: "bed_climb_out", dur: C.dur,
      root: [{ u: 0 }, { u: 0.06, yaw: yawF, ease: "inOut" }],
      rootOut: [{ u: 0, pos: tbW, yaw: yawF }],
      rides: [{ anchor: "bed", point: "root", keys: [
        { u: C.ride[0], pos: rel(0, g0, tb.z), yaw: 0 }, { u: C.ground, pos: rel(0, g0, tb.z), yaw: 0 }, { u: C.off, pos: rel(0, g0, tb.z), yaw: 0 },
        { u: C.hop, pos: rel(0, top * 0.6, (tb.z + T.pivot[2] - 0.12) / 2), yaw: 0 },
        { u: C.knee, pos: rel(0, top, T.pivot[2] - 0.12), yaw: 0 }, { u: C.kneel, pos: rel(0, top, T.pivot[2] - 0.02), yaw: 0 },
        { u: C.up, pos: [0, 0, T.pivot[2] + 0.3 - bed.z], yaw: 0 }, { u: C.spot, pos: [spot[0], 0, spot[1]], yaw: 0 },
      ], u0: C.ride[0], fadeIn: C.ride[1] - C.ride[0], fadeOut: 0, persistent: true }],
      // (facing the nose, the figure's left is the vehicle's +x)
      reaches: [
        { limb: "handL", point: "gate_px", u0: C.gate[0], u1: C.gate[1], f: 0.04 }, { limb: "handR", point: "gate_nx", u0: C.gate[0], u1: C.gate[1], f: 0.04 },
        // (then pushing down on the bed floor just inside the hinge, in front of the body as it comes up)
        { limb: "handL", point: `bed+0.3,0,${(T.pivot[2] + 0.08 - bed.z).toFixed(3)}`, u0: C.hands[0], u1: C.hands[1], f: 0.05 },
        { limb: "handR", point: `bed+-0.3,0,${(T.pivot[2] + 0.08 - bed.z).toFixed(3)}`, u0: C.hands[0], u1: C.hands[1], f: 0.05 },
      ],
      joints: [{ name: "tailgate", keys: [[C.drop[0], 0], [C.drop[1], T.open, "in"]] }],
      then: "stand_ride",
      holds: holds.map((h) => ({ ...h, u: C.hold })),
    };
  }
  // a high cab door
  const C = CLIMB_TIMES.cab_climb_in, s = D.side, P = D.pivot;
  const seat = ev.seat ?? SEAT_OF[door] ?? "seat_driver", sp = L3(seat);
  if (!sp) return { error: `vehicle has no "${seat}"` };
  const climbL = L3("climb_" + door), zM = climbL.z;
  const stepX = D.step ? D.step.x : D.outerX, tread = D.step ? D.step.y : D.yMin * 0.5;
  const rel = (x, y, z) => [x - sp.x, y - sp.y, z - sp.z];
  const boardW = worldXZ(vs, L3("board_" + door), ev.t), climbW = worldXZ(vs, climbL, ev.t), handleW = worldXZ(vs, L3("handle_" + door), ev.t);
  const faceHandle = Math.atan2(handleW[0] - boardW[0], handleW[1] - boardW[1]);
  const inYaw = worldYaw(vs, ev.t, (-s * Math.PI) / 2), yIn = (-s * Math.PI) / 2;
  const L = s > 0 ? "handL" : "handR", R = s > 0 ? "handR" : "handL";
  const openDeg = Math.min(D.max ?? 70, 68), floorX = D.innerX - s * 0.16;
  const isDriver = seat === "seat_driver" && g.wheel;
  return {
    clip: s > 0 ? "cab_climb_in" : "cab_climb_in_m", out: s > 0 ? "cab_climb_out" : "cab_climb_out_m", dur: C.dur,
    root: [{ u: 0 }, { u: 0.08, yaw: faceHandle, ease: "inOut" }, { u: C.step[0], yaw: faceHandle }, { u: C.step[1], pos: climbW, yaw: inYaw, ease: "inOut" }],
    rootOut: [{ u: 0, pos: climbW, yaw: inYaw }, { u: 1 - C.step[1], pos: climbW, yaw: inYaw }, { u: 1 - C.step[0], pos: boardW, yaw: faceHandle, ease: "inOut" }],
    rides: [
      { anchor: seat, point: "root", keys: [
        { u: C.ride[0], pos: rel(climbL.x, g0, zM), yaw: yIn }, { u: C.ground, pos: rel(climbL.x, g0, zM), yaw: yIn }, { u: C.off, pos: rel(climbL.x, g0, zM), yaw: yIn },
        { u: C.tread, pos: rel(stepX, tread, zM), yaw: yIn }, { u: C.floor, pos: rel(floorX, D.yMin, zM), yaw: yIn }, { u: C.sit[1], pos: rel(floorX, D.yMin, zM), yaw: yIn },
      ], u0: C.ride[0], u1: C.sit[1], fadeIn: C.ride[1] - C.ride[0], fadeOut: 0 },
      { anchor: seat, point: "pelvis", layer: 1, keys: [
        { u: C.sit[0], pos: [s * 0.22, 0.04, 0.05], yaw: yIn * 0.7 }, { u: C.sit[1], pos: [0, 0, 0], yaw: 0 },
      ], u0: C.sit[0], fadeIn: C.sit[1] - C.sit[0], fadeOut: 0, persistent: true },
    ],
    reaches: [
      { limb: L, point: "handle_" + door, u0: C.handle[0], u1: C.handle[1], f: 0.05 },
      { limb: L, point: "grab_" + door, u0: C.grab[0], u1: C.grab[1], f: 0.06 },
      { limb: R, point: "grab2_" + door, u0: C.grab2[0], u1: C.grab2[1], f: 0.06 },
      // (the leading foot on the step, until the other one is on the cab floor)
      { limb: s > 0 ? "footR" : "footL", point: "tread_" + door, u0: C.tread0, u1: C.tread1, f: 0.06 },
      { limb: L, point: "pull_" + door, u0: C.pull[0], u1: C.pull[1], f: 0.06 },
    ],
    joints: [{ name: "door_" + door, keys: [[C.open[0], 0], [C.open[1], openDeg], [C.shut[0], openDeg], [C.shut[1], 0, "in"]] }],
    then: ev.then || (isDriver ? "sit_drive" : "sit_ride"), wheel: (ev.wheel ?? isDriver) ? true : false, seat,
  };
}

/** The back edge of a pickup's cab roof (model metres, vehicle-geo.js `roofBack`). */
function cabRoofEdge(g) {
  return g.roofBack || null;
}

function climbEvent({ m, id, ev, vid, vs, g, door, D, kind, open, duration, addDoor, warn }) {
  const back = ev.kind === "alight";
  const P = climbPlan(kind, vs, g, door, D, back ? { ...ev, seat: open.seat, hold: open.hold, spot: open.spot } : ev);
  if (P.error) { warn.push(`[H3 motion] ${id}: ${ev.kind} at ${ev.t}s — "${vid}": ${P.error}`); return open; }
  const rate = ev.rate ?? 1, dur = P.dur / rate;
  const U = (u) => (back ? 1 - u : u);
  const at = (u) => ev.t + u * dur;
  // the clip + the actor's own root
  m.segs.push({ t0: ev.t, clip: back ? P.out : P.clip, rate, fade: 0.2, board: true, rootPlan: back ? P.rootOut : P.root });
  // the rides (forward: as planned; backwards: each transient ride mirrored, the persistent one — still open from the
  // board — ends where the forward one began, its path played back)
  for (const r of P.rides) {
    const keys = r.keys.map((k) => ({ t: at(U(k.u)), pos: k.pos, yaw: k.yaw, lead: 0 })).sort((a, b) => a.t - b.t);
    if (back && r.persistent) {
      const o = open.rides && open.rides.find((x) => x.point === r.point);
      if (!o) continue;
      o.t1 = at(1 - r.u0);
      o.fadeOut = r.fadeIn * dur;
      o.path.push(...keys);
      continue;
    }
    const t0 = back ? at(1 - (r.u1 ?? 1)) : at(r.u0), t1 = r.persistent ? duration + 60 : back ? at(1 - r.u0) : at(r.u1);
    const e = { t0, t1, vehicle: vid, seat: r.anchor, point: r.point, path: keys, fade: (back ? r.fadeOut : r.fadeIn) * dur, fadeOut: (back ? r.fadeIn : r.fadeOut) * dur, sway: ev.sway ?? 1, board: true, layer: r.layer ?? 0 };
    if (r.point === "root") e.offset = [0, 0, 0];
    m.ride.push(e);
  }
  const res = back ? null : { vehicle: vid, door, climb: kind, seat: P.seat, hold: ev.hold, spot: ev.spot, rides: m.ride.filter((x) => x.board && x.t1 > duration + 1 && x.vehicle === vid && x.t0 >= ev.t - 1e-6) };
  for (const r of P.reaches) m.reach.push({ t0: at(back ? 1 - r.u1 : r.u0), t1: at(back ? 1 - r.u0 : r.u1), limb: r.limb, target: { vehicle: vid, point: r.point }, fade: r.f * dur, fadeOut: r.f * dur, ...(r.limb.startsWith("hand") ? { hand: "grip" } : {}), board: true });
  for (const j of P.joints) {
    if (vs.joints && vs.joints[j.name]) continue;
    const keys = j.keys.map(([u, v, e]) => [at(U(u)), v, e]).sort((a, b) => a[0] - b[0]);
    // (backwards: eased both ways — the hand on the handle / the tailgate goes with it as it shuts)
    if (back) keys.forEach((k) => { k[2] = undefined; });
    addDoor(vs, j.name, keys);
  }
  if (!back) {
    const end = at(1);
    const own = m.segs.some((x) => !x.board && x.t0 > ev.t - 1e-6 && x.t0 < end + 0.5);
    if (!own && P.then) m.segs.push({ t0: end, clip: P.then, fade: 0.3, board: true });
    // the hold on the rail / the hands on the wheel — until it gets out (cut then, see below)
    res.holds = [];
    for (const h of P.holds || []) res.holds.push({ t0: at(h.u), t1: duration + 60, limb: h.limb, target: { vehicle: vid, point: h.point }, fade: 0.3, fadeOut: 0, hand: "grip", board: true });
    if (P.wheel) for (const [limb, pt] of [["handL", "wheel_l"], ["handR", "wheel_r"]]) res.holds.push({ t0: end, t1: duration + 60, limb, target: { vehicle: vid, point: pt }, fade: 0.3, fadeOut: 0, hand: "grip", board: true });
    m.reach.push(...res.holds);
    return res;
  }
  for (const h of open.holds || []) { h.t1 = ev.t + 0.08 * dur; h.fadeOut = 0.08 * dur; }
  return null;
}

/** Several actors' keys on one door, time-sorted (a door already open stays open: the later key wins its own time). */
function mergeDoorKeys(keys) {
  return keys.slice().sort((a, b) => a[0] - b[0]);
}
