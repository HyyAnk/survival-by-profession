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
import { BOARD_TIMES, CLIMB_TIMES, BIKE_TIMES, HATCH_TIMES, ROOF_TIMES, TRUCK_CLIMB_TIMES } from "./clips/vehicles.js";
import { vehicleGeo } from "./vehicle-geo.js";
import * as THREE from "../vendor/three.module.js";
import { vehicleFrame, vehicleLocalPoint, vehicleAt, setAutoJoint, jointAt, TWO_WHEEL, IS_AIRCRAFT } from "./motion-vehicle.js";
import { SEAT_OFFSET } from "./motion-carry.js";
import { crashOf } from "./motion-bike.js";
import { takeMoving, expandMoving } from "./motion-board-moving.js"; // (wave 6e: the dead at a car, onto / off a moving vehicle)
import { takeWatercraftBoards, expandWatercraftBoards } from "./motion-board-water.js";
import { takeRailBoards, expandRailBoards } from "./motion-board-rail.js";
import { expandAircraftMoves } from "./motion-aircraft.js";

function takeAircraftBoards(m, vehicles) {
  const isAir = (vid) => { const vs = vid && vehicles.get(vid); return !!(vs && IS_AIRCRAFT(vs)); };
  const all = [
    ...(m.board || []).map((b, i) => ({ ...b, kind: "board", _src: "b", _i: i })),
    ...(m.alight || []).map((b, i) => ({ ...b, kind: "alight", _src: "a", _i: i })),
  ].sort((a, b) => a.t - b.t);
  if (!all.length) return null;
  let lastAir = (m.ride || []).some((r) => isAir(r?.vehicle));
  const air = [], rmB = new Set(), rmA = new Set();
  for (const ev of all) {
    const airMatch = ev.vehicle ? isAir(ev.vehicle) : (ev.how === "rope_ladder" || (ev.kind === "alight" && lastAir));
    if (airMatch) {
      air.push(ev);
      if (ev._src === "b") rmB.add(ev._i); else rmA.add(ev._i);
      lastAir = ev.kind === "board";
    } else if (ev.vehicle && !isAir(ev.vehicle)) {
      lastAir = false;
    }
  }
  if (!air.length) return null;
  if (rmB.size) m.board = (m.board || []).filter((_, i) => !rmB.has(i));
  if (rmA.size) m.alight = (m.alight || []).filter((_, i) => !rmA.has(i));
  return air;
} // watercraft pier/quay boarding & alighting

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
export function expandBoards(m, id, vehicles, duration, world = null) {
  const airEvs = takeAircraftBoards(m, vehicles);
  const mine = takeMoving(m); // (wave 6e)
  const waterEvs = takeWatercraftBoards(m, vehicles);
  const railEvs = takeRailBoards(m, vehicles);
  const events = [
    ...(m.board || []).map((b) => ({ ...b, kind: "board" })),
    ...(m.alight || []).map((b) => ({ ...b, kind: "alight" })),
  ].sort((a, b) => a.t - b.t);
  const doorKeys = new Map(); // vehicle spec -> { door joint -> [[t, deg, ease]] }
  const addDoor = (vs, joint, keys) => {
    const m2 = doorKeys.get(vs) || doorKeys.set(vs, {}).get(vs);
    (m2[joint] = m2[joint] || []).push(...keys);
  };
  if (!events.length) {
    const out = [];
    if (airEvs) out.push(...expandAircraftMoves(m, id, vehicles, duration, airEvs, addDoor, world));
    if (mine) out.push(...expandMoving(m, id, vehicles, duration, mine, addDoor));
    if (waterEvs) out.push(...expandWatercraftBoards(m, id, vehicles, duration, waterEvs));
    if (railEvs) out.push(...expandRailBoards(m, id, vehicles, duration, railEvs));
    for (const [vs, joints] of doorKeys) {
      for (const [joint, keys] of Object.entries(joints)) {
        if (vs.joints && vs.joints[joint]) continue;
        setAutoJoint(vs, joint, mergeDoorKeys(keys));
      }
    }
    return out;
  }
  const warn = [];
  // (wave 6c-2: a two-wheeler that crashes throws whoever is on it — a later alight / board of it is dropped)
  const crashT = (vid) => { const v = vehicles.get(vid), c = v && crashOf(v); return c ? c.t : null; };
  let onV = null;
  for (let i = 0; i < events.length; i++) {
    const ev = events[i], vid = ev.vehicle ?? onV, tc = vid != null ? crashT(vid) : null;
    if (tc != null && ev.t > tc && (ev.kind === "alight" ? onV === vid : true)) {
      warn.push(`[H3 motion] ${id}: ${ev.kind} of "${vid}" at ${ev.t}s comes after it crashed (${tc}s) — dropped`);
      events.splice(i--, 1);
      if (ev.kind === "alight") onV = null;
      continue;
    }
    onV = ev.kind === "board" ? vid : null;
  }
  m.segs = [...(m.segs || [])];
  m.ride = [...(m.ride || [])];
  m.reach = [...(m.reach || [])];
  let open = null; // the board whose ride is still open
  const bikes = []; // wave 6c: the spans spent on a two-wheeler's seat (feet on the pegs / down at a stop)
  for (const ev of events) {
    const vid = ev.vehicle ?? (open && open.vehicle);
    const vs = vehicles.get(vid);
    const g = vehicleGeo(vs);
    const door = ev.door ?? (open && open.door) ?? "fl";
    const D = g && g.doors && g.doors["door_" + door];
    // wave 6b-2: a climb — over the tailgate into the bed (`onto: "bed"`), or up a high cab door (its sill > 0.6 m)
    // (wave 6c: a two-wheeler — mounted astride from its left, `bike_mount` / `bike_dismount`, the same plan machinery)
    const onto = ev.onto || (
      /^hatch/.test(ev.seat || "") ? "hatch" :
      /^roof_/.test(ev.seat || "") ? "roof" :
      ev.seat === "cargo" ? "cargo" :
      /^fork/.test(ev.seat || "") ? "fork" :
      /^(bucket|basket)/.test(ev.seat || "") ? "bucket" :
      /^ladder/.test(ev.seat || "") ? "ladder" :
      ev.seat === "crane_seat" ? "crane" : null
    );
    const seatName = ev.seat ?? (open && open.seat) ?? SEAT_OF[door] ?? "seat_driver";
    const climb = ev.kind === "board" ? (
      vs && TWO_WHEEL(vs) ? "bike" :
      onto === "fork" || onto === "bucket" || onto === "ladder" || onto === "crane" || onto === "hatch" || onto === "roof" ? onto :
      (onto === "bed" || onto === "cargo") ? (g && !g.tailgate && g.cargo ? "truck" : "bed") :
      D && D.yMin * vehicleFrame(vs, ev.t).scale > 0.6 ? "cab" :
      (!D && g && g.anchors[seatName] && (g.hydraulics || g.hatches || g.anchors.enter_l) ? "cab_open" : null)
    ) : open && open.climb;
    if (climb) {
      if (ev.kind === "board" && open) warn.push(`[H3 motion] ${id}: boards again at ${ev.t}s without getting out of "${open.vehicle}" first`);
      if (ev.kind === "alight" && open && open.bike) {
        // (the feet leave the pegs / the ground spots as the dismount begins; the machine stands up straight)
        const dur = BIKE_TIMES.bike_dismount.dur / (ev.rate ?? 1);
        open.bike.t1 = ev.t + 0.12 * dur;
        open.bike.tOff = ev.t;
      }
      const r = climbEvent({ m, id, ev, vid, vs, g, door, D, kind: climb, open, duration, addDoor, warn });
      if (ev.kind === "board" && r && r.bike) bikes.push(r.bike), (r.bike.res = r);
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
  if (airEvs) warn.push(...expandAircraftMoves(m, id, vehicles, duration, airEvs, addDoor, world));
  if (mine) warn.push(...expandMoving(m, id, vehicles, duration, mine, addDoor)); // (wave 6e)
  if (waterEvs) warn.push(...expandWatercraftBoards(m, id, vehicles, duration, waterEvs));
  if (railEvs) warn.push(...expandRailBoards(m, id, vehicles, duration, railEvs));
  for (const b of bikes) bikeThrown(m, id, b, vehicles.get(b.vehicle), duration);
  for (const b of bikes) bikeFeet(m, b, vehicles.get(b.vehicle), duration, addDoor);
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
  if (kind === "fork" || kind === "bucket" || kind === "ladder" || kind === "crane") {
    return hydraulicClimbPlan(kind, vs, g, ev);
  }
  if (kind === "hatch") {
    const H = g && g.hatch;
    if (!H) return { error: `vehicle has no roof hatch` };
    const goSeat = (ev.how === "drop" || ev.seat === "seat_driver") && g.anchors.seat_driver;
    const seat = goSeat ? "seat_driver" : "hatch_top";
    const C = HATCH_TIMES[goSeat ? "hatch_drop_in" : "hatch_in"];
    const deck = L3("hatch_deck"), top = L3("hatch_top"), sp = L3(seat);
    if (!deck || !top || !sp) return { error: `missing hatch geometry for "${seat}"` };
    const relDeck = (p) => [p.x - deck.x, p.y - deck.y, p.z - deck.z];
    const deckW = worldXZ(vs, deck, ev.t);
    const faceHatch = Math.atan2(top.x - deck.x, top.z - deck.z);
    const faceW = worldYaw(vs, ev.t, faceHatch);
    const shutAfter = !!(goSeat && ev.shut !== false);
    const jKeys = [[C.open[0], 0], [C.open[1], H.open, "out"], ...(shutAfter ? [[0.8, H.open], [0.95, 0, "in"]] : [])];
    const relTop = relDeck(top);
    const uMid = (C.drop[0] + C.drop[1]) * 0.5;
    return {
      clip: goSeat ? "hatch_drop_in" : "hatch_in", out: goSeat ? "hatch_climb_out" : "hatch_out", dur: C.dur, seat,
      root: [{ u: 0, pos: deckW, yaw: faceW, ease: "inOut" }, { u: 1, pos: deckW, yaw: faceW }],
      rootOut: [{ u: 0, pos: deckW, yaw: faceW }, { u: 1, pos: deckW, yaw: faceW }],
      rides: [
        { anchor: "hatch_deck", point: "root", sway: 0.25, noFloor: true, u0: 0, u1: C.seat[1], fadeIn: 0, fadeOut: 0.08,
          keys: [
            { u: 0, pos: [0, 0, 0], yaw: faceHatch },
            { u: C.drop[0], pos: [0, 0, 0], yaw: faceHatch },
            { u: uMid, pos: [relTop[0] * 0.5, relTop[1] * 0.5 - 0.12, relTop[2] * 0.5], yaw: faceHatch * 0.5 },
            { u: C.drop[1], pos: [relTop[0], relTop[1] - (goSeat ? 0.85 : 0.48), relTop[2]], yaw: 0 },
          ] },
        { anchor: seat, point: "pelvis", layer: 1, offset: goSeat ? SEAT_OFFSET : [0, 0, 0], sway: 0.45,
          u0: C.seat[0], fadeIn: C.seat[1] - C.seat[0], fadeOut: 0, persistent: true,
          keys: [{ u: C.seat[0], pos: [0, 0, 0], yaw: 0 }, { u: C.seat[1], pos: [0, 0, 0], yaw: 0 }] },
      ],
      reaches: [
        { limb: "handL", point: "hatch_handle", u0: C.handle[0], u1: C.handle[1], f: 0.05 },
        { limb: "handL", point: "hatch_rim_l", u0: C.rim[0], u1: C.rim[1], f: 0.05 },
        { limb: "handR", point: "hatch_rim_r", u0: C.rim[0], u1: C.rim[1], f: 0.05 },
      ],
      joints: [{ name: H.name, keys: jKeys }],
      then: ev.then || (goSeat ? "sit_drive" : "hatch_gunner"),
    };
  }
  if (kind === "roof") {
    const R = g && g.roof, top = L3("roof_top"), edge = L3("roof_edge"), step = L3("roof_step"), brd = L3("roof_board");
    if (!R || !top || !edge || !brd) return { error: `vehicle has no climbable roof` };
    const C = ROOF_TIMES.roof_climb;
    const rel = (x, y, z) => [x - top.x, y - top.y, z - top.z];
    const spot = ev.spot || [0, 0];
    const brdW = worldXZ(vs, brd, ev.t);
    const stepPos = step ? rel(step.x, step.y, step.z) : rel(0, R.stepY, R.zBackEdge + 0.14);
    return {
      clip: "roof_climb", out: "roof_climb_out", dur: C.dur, seat: "roof_top",
      root: [{ u: 0 }, { u: 0.08, yaw: yawF, ease: "inOut" }, { u: C.step[0], pos: brdW, yaw: yawF }],
      rootOut: [{ u: 0, pos: brdW, yaw: yawF }, { u: 1, pos: brdW, yaw: yawF }],
      rides: [{
        anchor: "roof_top", point: "root", sway: 0.65,
        keys: [
          { u: C.ride[0], pos: rel(brd.x, g0, brd.z), yaw: 0 },
          { u: C.off, pos: rel(brd.x, g0, brd.z), yaw: 0 },
          { u: C.tread, pos: stepPos, yaw: 0 },
          { u: C.hop, pos: rel(0, Math.min(R.y - 0.38, Math.max(stepPos[1] + top.y, (stepPos[1] + top.y + R.y) * 0.5 - 0.12)), (brd.z + edge.z) * 0.5), yaw: 0 },
          { u: C.kneel, pos: rel(0, R.y, edge.z + 0.06), yaw: 0 },
          { u: C.up, pos: [spot[0], 0, spot[1] - 0.2], yaw: 0 },
          { u: C.stand, pos: [spot[0], 0, spot[1]], yaw: 0 },
        ],
        u0: C.ride[0], fadeIn: C.ride[1] - C.ride[0], fadeOut: 0, persistent: true,
      }],
      reaches: [
        { limb: "handL", point: "roof_step_grab_l", u0: C.grabLow[0], u1: C.grabLow[1], f: 0.06 },
        { limb: "handR", point: "roof_step_grab_r", u0: C.grabLow[0], u1: C.grabLow[1], f: 0.06 },
        { limb: "handL", point: "roof_grab_l", u0: C.grab[0], u1: C.grab[1], f: 0.06 },
        { limb: "handR", point: "roof_grab_r", u0: C.grab[0], u1: C.grab[1], f: 0.06 },
      ],
      joints: [], holds: [],
      then: ev.then || (ev.crouch ? "roof_crouch" : "roof_stand"),
    };
  }
  if (kind === "truck") {
    const CG = g && g.cargo;
    if (!CG) return { error: `vehicle has no cargo bed` };
    const C = TRUCK_CLIMB_TIMES.truck_climb, anchor = CG.anchor, cg = L3(anchor), cb = L3("cargo_board"), step = L3("cargo_step");
    if (!cg || !cb) return { error: `missing cargo bed anchors` };
    const defaultZ = CG.rack ? Math.max(CG.zMin - cg.z + 0.45, Math.min(CG.zMax - cg.z - 0.35, CG.rack.z - 0.55 - cg.z)) : 0;
    const spot = ev.spot || [0, defaultZ];
    const rel = (x, y, z) => [x - cg.x, y - cg.y, z - cg.z];
    const cbW = worldXZ(vs, cb, ev.t);
    const stepPos = step ? rel(step.x, step.y, step.z) : rel(0, CG.stepY, CG.zBack + 0.08);
    const joints = CG.openJoint && CG.openMax ? [{ name: CG.openJoint, keys: [[C.open[0], 0], [C.open[1], CG.openMax, "in"]] }] : [];
    const gripY = CG.rack ? Math.max(0.85, Math.min(CG.rack.y - cg.y, 1.45)) : Math.max(0.85, Math.min(CG.railY - cg.y, 1.35));
    const holds = ev.hold === false ? [] : (CG.rack && CG.rack.y - cg.y >= 0.85) ? [
      { limb: "handL", point: `${anchor}+0.28,${gripY.toFixed(3)},${(CG.rack.z - 0.04 - cg.z).toFixed(3)}` },
      { limb: "handR", point: `${anchor}+-0.28,${gripY.toFixed(3)},${(CG.rack.z - 0.04 - cg.z).toFixed(3)}` },
    ] : (CG.railY - CG.yFloor >= 0.65 && CG.railY - CG.yFloor <= 1.45) ? [
      { limb: "handL", point: `${anchor}+${CG.halfW.toFixed(3)},${gripY.toFixed(3)},${(spot[1] + 0.15).toFixed(3)}` },
      { limb: "handR", point: `${anchor}+-${CG.halfW.toFixed(3)},${gripY.toFixed(3)},${(spot[1] + 0.15).toFixed(3)}` },
    ] : [];
    const lipZ = CG.zMin + 0.12;
    return {
      clip: "truck_climb", out: "truck_climb_out", dur: C.dur, seat: anchor,
      root: [{ u: 0 }, { u: 0.08, yaw: yawF, ease: "inOut" }, { u: 0.2, pos: cbW, yaw: yawF }],
      rootOut: [{ u: 0, pos: cbW, yaw: yawF }, { u: 1, pos: cbW, yaw: yawF }],
      rides: [{
        anchor, point: "root", sway: 0.9,
        keys: [
          { u: C.ride[0], pos: rel(cb.x, g0, cb.z), yaw: 0 },
          { u: C.off, pos: rel(cb.x, g0, cb.z), yaw: 0 },
          { u: C.step, pos: stepPos, yaw: 0 },
          { u: C.hop, pos: rel(0, Math.min(CG.stepY, CG.yFloor * 0.62), (stepPos[2] + cg.z + lipZ) * 0.5), yaw: 0 },
          { u: C.kneel, pos: rel(0, CG.yFloor - 0.14, lipZ), yaw: 0 },
          { u: C.up, pos: [0, 0, lipZ + 0.35 - cg.z], yaw: 0 },
          { u: C.spot, pos: [spot[0], 0, spot[1]], yaw: 0 },
        ],
        u0: C.ride[0], fadeIn: C.ride[1] - C.ride[0], fadeOut: 0, persistent: true,
      }],
      reaches: [
        { limb: "handL", point: `${anchor}+0.26,0.06,${(lipZ + 0.02 - cg.z).toFixed(3)}`, u0: C.hands[0], u1: C.hands[1], f: 0.05 },
        { limb: "handR", point: `${anchor}+-0.26,0.06,${(lipZ + 0.02 - cg.z).toFixed(3)}`, u0: C.hands[0], u1: C.hands[1], f: 0.05 },
      ],
      joints,
      then: ev.then || "stand_ride",
      holds: holds.map((h) => ({ ...h, u: C.hold })),
    };
  }
  if (kind === "cab_open") {
    const C = CLIMB_TIMES.cab_open_in;
    const rightSide = ev.side === "right" || ev.door === "fr";
    const sfx = rightSide ? "_r" : "";
    const seat = ev.seat ?? (rightSide ? "seat_front" : "seat_driver"), sp = L3(seat);
    if (!sp) return { error: `vehicle has no "${seat}"` };
    const entL = L3("cab_enter" + sfx), stepL = L3("cab_step" + sfx);
    const sg = entL ? (Math.sign(entL.x - sp.x) || 1) : (rightSide ? -1 : 1);
    const rel = (x, y, z) => [x - sp.x, y - sp.y, z - sp.z];
    const entW = worldXZ(vs, entL, ev.t);
    const yIn = (-sg * Math.PI) / 2, inYaw = worldYaw(vs, ev.t, yIn);
    const isDriver = seat === "seat_driver" && !!(g.wheel || g.hydraulics?.wheelFallback);
    const floorX = sp.x + sg * 0.18, floorY = stepL ? Math.max(stepL.y, sp.y - 0.42) : Math.max(0.4, sp.y - 0.42);
    const L = sg > 0 ? "handL" : "handR", R = sg > 0 ? "handR" : "handL";
    return {
      clip: sg > 0 ? "cab_open_in" : "cab_open_in_m", out: sg > 0 ? "cab_open_out" : "cab_open_out_m", dur: C.dur,
      root: [{ u: 0 }, { u: 0.08, yaw: inYaw, ease: "inOut" }, { u: C.step[1], pos: entW, yaw: inYaw, ease: "inOut" }],
      rootOut: [{ u: 0, pos: entW, yaw: inYaw }, { u: 1, pos: entW, yaw: inYaw }],
      rides: [
        { anchor: seat, point: "root", keys: [
          { u: C.ride[0], pos: rel(entL.x, g0, entL.z), yaw: yIn }, { u: C.off, pos: rel(entL.x, g0, entL.z), yaw: yIn },
          { u: C.tread, pos: rel(stepL.x, stepL.y, stepL.z), yaw: yIn }, { u: C.floor, pos: rel(floorX, floorY, sp.z), yaw: yIn },
        ], u0: C.ride[0], u1: C.sit[1], fadeIn: C.ride[1] - C.ride[0], fadeOut: 0 },
        { anchor: seat, point: "pelvis", layer: 1, offset: SEAT_OFFSET, keys: [
          { u: C.sit[0], pos: [sg * 0.2, 0.04, 0.05], yaw: yIn * 0.7 }, { u: C.sit[1], pos: [0, 0, 0], yaw: 0 },
        ], u0: C.sit[0], fadeIn: C.sit[1] - C.sit[0], fadeOut: 0, persistent: true },
      ],
      reaches: [
        { limb: L, point: "cab_grab" + sfx, u0: C.grab[0], u1: C.grab[1], f: 0.06 },
        { limb: R, point: "cab_grab2" + sfx, u0: C.grab2[0], u1: C.grab2[1], f: 0.06 },
        { limb: sg > 0 ? "footR" : "footL", point: "cab_step" + sfx, u0: C.tread0, u1: C.tread1, f: 0.06 },
      ],
      joints: [], then: ev.then || (isDriver ? "sit_drive" : "sit_ride"), wheel: !!(ev.wheel ?? isDriver), seat,
    };
  }
  if (kind === "bike") {
    // astride a two-wheeler, from its left: the hands on the grips (a pillion: round the rider's waist, `hold: <actor>`),
    // the stand folded as it is pulled upright, the right leg swung over (the root goes across to under the seat), the
    // seat ride takes the pelvis down onto the seat
    // (6c-2: `side: "right"` = from its right — the clip mirrored, the left leg goes over, the near hand is the right)
    const B = BIKE_TIMES.bike_mount, seat = ev.seat ?? "seat_driver", pill = seat === "seat_pillion", right = ev.side === "right", sg = right ? -1 : 1;
    const sp = L3(seat);
    if (!sp) return { error: `vehicle has no "${seat}"` };
    const mountW = worldXZ(vs, L3(pill ? (right ? "mount_pillion_r" : "mount_pillion") : right ? "mount_r" : "mount_l"), ev.t), seatW = worldXZ(vs, new THREE.Vector3(sp.x, 0, sp.z), ev.t);
    const astride = [seatW[0] + (mountW[0] - seatW[0]) * 0.25, seatW[1] + (mountW[1] - seatW[1]) * 0.25];
    const hands = pill
      ? (ev.hold ? [["handL", { actor: ev.hold, point: "pelvis", offset: [0.15, 0.1, 0.02] }], ["handR", { actor: ev.hold, point: "pelvis", offset: [-0.15, 0.1, 0.02] }]] : [])
      : [["handL", null, "grip_bar_l"], ["handR", null, "grip_bar_r"]];
    // (the far hand hangs until the body leans over the machine to swing the leg, then takes the far grip; it comes FIRST
    //  in the list: a reach the arm is short for leans the torso in, and the near hand is then solved on the leaned body)
    const [near, far] = right ? ["R", "L"] : ["L", "R"];
    const reaches = pill
      ? hands.map(([limb, target, point]) => ({ limb, target, point, u0: B.bars[0], u1: 1, f: 0.05, pole: WAIST_POLE[limb.slice(-1)] }))
      : [{ limb: "hand" + far, point: "grip_bar_" + far.toLowerCase(), u0: B.far[0], u1: 1, f: 0.06, pole: GRIP_POLE[far] }, { limb: "hand" + near, point: "grip_bar_" + near.toLowerCase(), u0: B.bars[0], u1: 1, f: 0.05, pole: GRIP_POLE[near] }];
    // (6c-2 pass 2: a tall seat — over PEG_SEAT —, a seat with a pillion seat + backrest behind it (the cruiser) and the
    //  pillion itself: the near foot steps up onto its peg / pedal and the body rises on it while the other leg goes over
    //  the saddle; it sits down from there. Only a low plain seat (street, scooter) is mounted standing on the ground)
    const seatH = g.anchors[seat] ? g.anchors[seat].pos[1] : 0.7, peg = pill ? !right : seatH > PEG_SEAT || !!g.anchors.seat_pillion;
    const lift = [];
    if (peg) {
      // (standing on the near peg / pedal: the pelvis over it at a standing leg's height; the rise over the seat line follows)
      const pp = pill ? "pillion_l" : (g.joints.crank ? "pedal_" : "foot_") + near.toLowerCase();
      const pv = vehicleLocalPoint(vs, pp, ev.t) || new THREE.Vector3(sg * 0.2, 0.38, 0);
      const rise = Math.max(0.04, pv.y + PEG_LEG - (sp.y + BIKE_OFFSET[1])), px = pv.x * 0.6, pz = pill ? 0 : pv.z - sp.z; // (a pillion stays back off the rider)
      reaches.push({ limb: "foot" + near, point: pp, u0: 0.3, u1: B.seat[0] + 0.06, f: 0.06 });
      // (it springs up once the far foot has left the ground (the peg clip lets both feet go at 0.3))
      lift.push({ anchor: seat, point: "pelvis", offset: BIKE_OFFSET, sway: 0, u0: 0.31, u1: B.seat[1], fadeIn: 0.09, fadeOut: 0.04, layer: 0,
        keys: [{ u: 0.31, pos: [px, rise - 0.03, pz], yaw: 0 }, { u: B.swing[0] + 0.06, pos: [px * 0.8, rise, pz * 0.8], yaw: 0 },
          { u: B.swing[1] - 0.02, pos: [px * 0.2, rise * 0.6, pz * 0.2], yaw: 0 }, { u: B.seat[0] + 0.05, pos: [0, 0.04, 0], yaw: 0 }] });
    }
    const pegClip = peg ? "_peg" : "";
    return {
      clip: pill ? `pillion_mount${pegClip}` : (right ? `bike_mount${pegClip}_r` : `bike_mount${pegClip}`), out: pill ? `pillion_dismount${pegClip}` : (right ? `bike_dismount${pegClip}_r` : `bike_dismount${pegClip}`), dur: B.dur, side: ev.side,
      // (standing astride, the root (between the feet) is still a little toward the side it came from: the planted foot stays
      //  in reach — the seat ride takes the pelvis the rest of the way over)
      root: [{ u: 0 }, { u: 0.1, yaw: yawF, ease: "inOut" }, { u: B.swing[0], pos: mountW, yaw: yawF }, { u: B.swing[1], pos: astride, yaw: yawF, ease: "inOut" }],
      rootOut: [{ u: 0, pos: astride, yaw: yawF }, { u: 1 - B.swing[1], pos: astride, yaw: yawF }, { u: 1 - B.swing[0], pos: mountW, yaw: yawF, ease: "inOut" }],
      rides: [...lift, { anchor: seat, point: "pelvis", offset: BIKE_OFFSET, sway: 0, keys: [{ u: B.seat[0], pos: [0, 0, 0], yaw: 0 }], u0: B.seat[0], fadeIn: B.seat[1] - B.seat[0], fadeOut: 0, persistent: true }],
      reaches,
      // (off its stand it is tipped toward the rider while the leg goes over — a tall seat further — and stood up as it sits)
      joints: pill ? [] : [...(g.joints.stand ? [{ name: "stand", keys: [[B.lift[0], STAND_DOWN], [B.lift[1], 0]] }] : []),
        { name: "_lean", keys: [[B.lift[1], 0], [B.swing[0] + 0.04, sg * mountTilt(g)], [B.swing[1] - 0.06, sg * mountTilt(g)], [B.seat[0] + 0.06, 0]] }],
      then: ev.then || (pill ? "pillion_ride" : "bike_ride"), seat,
      holds: hands.map(([limb, target, point]) => ({ limb, target, point, u: 1, pole: (pill ? WAIST_POLE : GRIP_POLE)[limb.slice(-1)] })),
      bike: { seat, pill },
    };
  }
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
  const P = climbPlan(kind, vs, g, door, D, back ? { ...ev, seat: open.seat, hold: open.hold, spot: open.spot, side: ev.side ?? open.side } : ev);
  if (P.error) { warn.push(`[H3 motion] ${id}: ${ev.kind} at ${ev.t}s — "${vid}": ${P.error}`); return open; }
  const rate = ev.rate ?? 1, dur = P.dur / rate;
  const U = (u) => (back ? 1 - u : u);
  const at = (u) => ev.t + u * dur;
  // the clip + the actor's own root
  m.segs.push({ t0: ev.t, clip: back ? P.out : P.clip, rate, fade: 0.2, board: true, noGrips: true, rootPlan: back ? P.rootOut : P.root });
  // the rides (forward: as planned; backwards: each transient ride mirrored, the persistent one — still open from the
  // board — ends where the forward one began, its path played back)
  for (const r of P.rides) {
    const keys = r.keys.map((k) => ({ t: at(U(k.u)), pos: k.pos, yaw: k.yaw, ...(k.rot ? { rot: k.rot } : {}), lead: 0 })).sort((a, b) => a.t - b.t);
    if (back && r.persistent) {
      const o = open.rides && open.rides.find((x) => x.point === r.point);
      if (!o) continue;
      o.t1 = at(1 - r.u0);
      o.fadeOut = r.fadeIn * dur;
      o.path.push(...keys);
      continue;
    }
    const t0 = back ? at(1 - (r.u1 ?? 1)) : at(r.u0), t1 = r.persistent ? duration + 60 : back ? at(1 - r.u0) : at(r.u1);
    const e = {
      t0, t1, vehicle: vid, seat: r.anchor, point: r.point, path: keys,
      fade: (back ? r.fadeOut : r.fadeIn) * dur, fadeOut: (back ? r.fadeIn : r.fadeOut) * dur,
      sway: ev.sway ?? 1, board: true, layer: r.layer ?? 0,
      ...(r.worldUp != null ? { worldUp: r.worldUp } : {}),
      ...(r.noFloor != null ? { noFloor: r.noFloor } : {}),
    };
    if (r.point === "root") e.offset = [0, 0, 0];
    if (r.offset) e.offset = r.offset;
    if (r.sway != null) e.sway = r.sway;
    m.ride.push(e);
  }
  const res = back ? null : { vehicle: vid, door, climb: kind, seat: P.seat, hold: ev.hold, spot: ev.spot, side: ev.side, rides: m.ride.filter((x) => x.board && x.t1 > duration + 1 && x.vehicle === vid && x.t0 >= ev.t - 1e-6) };
  for (const r of P.reaches) m.reach.push({ t0: at(back ? 1 - r.u1 : r.u0), t1: at(back ? 1 - r.u0 : r.u1), limb: r.limb, target: r.target || { vehicle: vid, point: r.point }, ...(r.pole ? { pole: r.pole } : {}), fade: r.f * dur, fadeOut: r.f * dur, ...(r.limb.startsWith("hand") ? { hand: "grip" } : {}), board: true });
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
    for (const h of P.holds || []) res.holds.push({ t0: at(h.u), t1: duration + 60, limb: h.limb, target: h.target || { vehicle: vid, point: h.point }, ...(h.pole ? { pole: h.pole } : {}), fade: 0.3, fadeOut: 0, hand: "grip", board: true });
    if (P.bike) res.bike = { ...P.bike, vehicle: vid, t0: at(1), tSeat: at(BIKE_TIMES.bike_mount.seat[0]), t1: duration + 60, tOff: null, ride: res.rides.find((x) => x.point === "pelvis") };
    if (P.wheel) for (const [limb, pt] of [["handL", "wheel_l"], ["handR", "wheel_r"]]) res.holds.push({ t0: end, t1: duration + 60, limb, target: { vehicle: vid, point: pt }, fade: 0.3, fadeOut: 0, hand: "grip", board: true });
    m.reach.push(...res.holds);
    return res;
  }
  for (const h of open.holds || []) { h.t1 = ev.t + 0.08 * dur; h.fadeOut = 0.08 * dur; }
  return null;
}

/** Boarding/climbing plans for hydraulic vehicle platforms: forklift, line_truck bucket, fire_engine aerial ladder, mobile_crane cab. */
function hydraulicClimbPlan(kind, vs, g, ev) {
  const H = g && g.hydraulics;
  if (!H) return { error: `vehicle has no hydraulic platform geometry` };
  const sc = vehicleFrame(vs, ev.t).scale || 1;
  const g0 = -0.035 / sc;
  const L3 = (n) => vehicleLocalPoint(vs, n, ev.t);
  const yawF = worldYaw(vs, ev.t, 0);

  if (kind === "fork") {
    if (H.kind !== "forklift") return { error: `not a forklift` };
    const ap = L3("fork_approach"), fs = L3("fork_stand");
    if (!ap || !fs) return { error: `missing forklift anchors` };
    const facing = ev.yaw ?? Math.PI; // Math.PI = face backrest
    const dur = ev.dur ?? 1.1;
    const apW = worldXZ(vs, ap, ev.t), fsW = worldXZ(vs, fs, ev.t);
    const faceBack = worldYaw(vs, ev.t, facing);
    const holdL = Math.cos(facing) < 0 ? "fork_grab_r" : "fork_grab_l";
    const holdR = Math.cos(facing) < 0 ? "fork_grab_l" : "fork_grab_r";
    const holds = ev.hold === false ? [] : [
      { limb: "handL", point: holdL, u: 0.65 },
      { limb: "handR", point: holdR, u: 0.65 },
    ];
    return {
      clip: "walk", out: "walk", dur, seat: "fork_stand",
      root: [{ u: 0, pos: apW }, { u: 0.35, pos: fsW, yaw: faceBack, ease: "inOut" }, { u: 1, pos: fsW, yaw: faceBack }],
      rootOut: [{ u: 0, pos: fsW, yaw: faceBack }, { u: 0.65, pos: apW, yaw: yawF, ease: "inOut" }, { u: 1, pos: apW, yaw: yawF }],
      rides: [{
        anchor: "fork_stand", point: "root", worldUp: true, sway: 0.25,
        keys: [
          { u: 0.25, pos: [0, g0, ap.z - fs.z], yaw: facing },
          { u: 0.55, pos: [0, 0.04, (ap.z - fs.z) * 0.3], yaw: facing },
          { u: 0.85, pos: [0, 0, 0], yaw: facing },
        ],
        u0: 0.25, fadeIn: 0.25, fadeOut: 0, persistent: true,
      }],
      reaches: [], joints: [], holds, then: ev.then || "idle_alert",
    };
  }

  if (kind === "bucket") {
    if (H.kind !== "line_truck") return { error: `not a line_truck / bucket truck` };
    const ent = L3("bucket_enter"), st = L3("bucket_stand");
    if (!ent || !st) return { error: `missing bucket anchors` };
    const facing = ev.yaw ?? 0;
    const dur = ev.dur ?? 1.5;
    const entW = worldXZ(vs, ent, ev.t), stW = worldXZ(vs, st, ev.t);
    const faceW = worldYaw(vs, ev.t, facing);
    const rimHolds = ev.hold === false ? [] : ev.hold === "controls"
      ? [{ limb: "handL", point: "bucket_grab_l", u: 0.7 }, { limb: "handR", point: "bucket_controls", u: 0.7 }]
      : [{ limb: "handL", point: "bucket_grab_l", u: 0.7 }, { limb: "handR", point: "bucket_grab_r", u: 0.7 }];
    return {
      clip: "cab_climb_in", out: "cab_climb_out", dur, seat: "bucket_stand",
      root: [{ u: 0, pos: entW, yaw: yawF }, { u: 0.5, pos: stW, yaw: faceW, ease: "inOut" }, { u: 1, pos: stW, yaw: faceW }],
      rootOut: [{ u: 0, pos: stW, yaw: faceW }, { u: 0.5, pos: entW, yaw: yawF, ease: "inOut" }, { u: 1, pos: entW, yaw: yawF }],
      rides: [{
        anchor: "bucket_stand", point: "root", worldUp: true, sway: 0.2,
        keys: [
          { u: 0.2, pos: [0, ent.y - st.y + g0, ent.z - st.z], yaw: facing },
          { u: 0.55, pos: [0, 0.35, (ent.z - st.z) * 0.45], yaw: facing },
          { u: 0.9, pos: [0, 0, 0], yaw: facing },
        ],
        u0: 0.2, fadeIn: 0.2, fadeOut: 0, persistent: true,
      }],
      reaches: [], joints: [], holds: rimHolds, then: ev.then || "idle_alert",
    };
  }

  if (kind === "ladder") {
    if (H.kind !== "fire_engine") return { error: `not a fire_engine` };
    const base = L3("ladder_base"), topP = L3("ladder_top_stand");
    if (!base || !topP) return { error: `missing ladder anchors` };
    const ladDeg = Math.max(12, Math.abs(jointAt(vs, "ladder", ev.t)));
    const ladRad = (ladDeg * Math.PI) / 180;
    const ladLen = Math.max(3.0, H.zTip - H.zBack);
    const dur = ev.dur ?? Math.max(2.8, Math.min(6.2, ladLen / 1.45));
    const lean = Math.max(0.28, Math.min(0.65, (Math.PI / 2 - ladRad) * 0.85));
    // Shoulder sits ~1.18m along climber spine, right along the tilted rails
    const handDu = Math.min(0.24, Math.max(0.10, (1.15 * Math.cos(lean - (Math.PI / 2 - ladRad))) / ladLen));
    const relTop = (p) => [p.x - topP.x, p.y - topP.y, p.z - topP.z];
    const baseW = worldXZ(vs, base, ev.t), r0 = L3("ladder_rung@0");
    const keys = [{ u: 0.12, pos: relTop(new THREE.Vector3(base.x, g0, base.z)), yaw: 0, rot: [0, 0, 0] }];
    const steps = 8;
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const u = 0.22 + f * (0.88 - 0.22);
      const rp = L3(`ladder_rung@${f.toFixed(3)}`) || r0;
      keys.push({ u, pos: relTop(rp), yaw: 0, rot: [lean, 0, 0] });
    }
    const topYaw = ev.yaw ?? 0;
    keys.push({ u: 0.96, pos: [0, 0, 0], yaw: topYaw, rot: [0, 0, 0] });
    // Overlapping sliding rail hand-holds while hands stay below ladder top
    const reaches = [];
    const gripSlices = 16;
    const uStart = 0.20, uClimbEnd = 0.80;
    for (let k = 0; k < gripSlices; k++) {
      const f0 = k / gripSlices, f1 = (k + 1) / gripSlices;
      const fMid = (f0 + f1) * 0.5 * 0.82;
      const fm = Math.min(0.98, fMid + handDu * 0.72);
      const u0 = uStart + f0 * (uClimbEnd - uStart) - (k > 0 ? 0.02 : 0);
      const u1 = uStart + f1 * (uClimbEnd - uStart) + (k < gripSlices - 1 ? 0.02 : 0);
      reaches.push(
        { limb: "handL", point: `ladder_rail_l@${fm.toFixed(3)}`, u0, u1, f: 0.025 },
        { limb: "handR", point: `ladder_rail_r@${fm.toFixed(3)}`, u0, u1, f: 0.025 },
      );
    }
    const topW = worldXZ(vs, topP, ev.t);
    const outYaw = worldYaw(vs, ev.t, topYaw);
    return {
      clip: "climb_ladder", out: "climb_ladder_down", dur, seat: "ladder_top_stand",
      root: [{ u: 0, pos: baseW, yaw: yawF }, { u: 0.16, pos: baseW, yaw: yawF }, { u: 0.96, pos: topW, yaw: outYaw }],
      rootOut: [{ u: 0, pos: topW, yaw: outYaw }, { u: 0.86, pos: baseW, yaw: yawF }, { u: 1, pos: baseW, yaw: yawF }],
      rides: [{
        anchor: "ladder_top_stand", point: "root", worldUp: true, noFloor: false, sway: 0.15,
        keys, u0: 0.12, fadeIn: 0.10, fadeOut: 0.10, persistent: true,
      }],
      reaches, joints: [], holds: [], then: ev.then || "idle_alert",
    };
  }

  // mobile_crane slew-mounted operator cab
  if (H.kind !== "mobile_crane") return { error: `not a mobile_crane` };
  const C = CLIMB_TIMES.cab_climb_in;
  const ent = L3("crane_enter"), seatP = L3("crane_seat");
  if (!ent || !seatP) return { error: `missing crane_seat / crane_enter` };
  const entW = worldXZ(vs, ent, ev.t);
  const inYaw = worldYaw(vs, ev.t, -Math.PI / 2);
  return {
    clip: "cab_climb_in", out: "cab_climb_out", dur: C.dur, seat: "crane_seat",
    root: [{ u: 0, pos: entW, yaw: inYaw }, { u: 1, pos: entW, yaw: inYaw }],
    rootOut: [{ u: 0, pos: entW, yaw: inYaw }, { u: 1, pos: entW, yaw: yawF }],
    rides: [{
      anchor: "crane_seat", point: "pelvis", sway: 0.4,
      keys: [
        { u: C.ride[0], pos: [ent.x - seatP.x, g0 - seatP.y + 0.9, ent.z - seatP.z], yaw: -Math.PI / 2 },
        { u: C.sit[1], pos: [0, 0.03, -0.10], yaw: 0 },
      ],
      u0: C.ride[0], fadeIn: C.ride[1] - C.ride[0], fadeOut: 0, persistent: true,
    }],
    reaches: [], joints: [], holds: [], then: ev.then || "sit_drive",
  };
}

/** Several actors' keys on one door, time-sorted (a door already open stays open: the later key wins its own time). */
function mergeDoorKeys(keys) {
  return keys.slice().sort((a, b) => a[0] - b[0]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Wave 6c: the feet of one who sits a two-wheeler — on the pegs (a bicycle: on the pedals, turning with the cranks) while
// it moves; at a stop the left foot goes down beside it and the machine leans onto it (`_lean`, motion-vehicle.js); a
// pillion keeps its feet up by the swingarm all the way.
// ---------------------------------------------------------------------------------------------------------------------
// (the elbows on the bars: out to the side and a little down and back, in the chest's frame — +x = the figure's left)
const GRIP_POLE = { L: [1, -0.55, -0.25], R: [-1, -0.55, -0.25] };
// (round the rider's waist: the elbows out to the sides, a little down — 6c-2: no flip as the body bends to swing the leg)
const WAIST_POLE = { L: [1, -0.35, 0], R: [-1, -0.35, 0] };
// (a few degrees: tipped further, a tall seat comes over into the hip of the one standing beside it)
const mountTilt = (g) => 6 + Math.max(0, (g.anchors.seat_driver ? g.anchors.seat_driver.pos[1] : 0.7) - 0.72) * 40;
const PEG_SEAT = 0.85, PEG_LEG = 0.76; // (a seat over 0.85 m is mounted off the near peg / pedal: the pelvis rises to a standing leg over it)
const BIKE_OFFSET = [0, 0.05, 0.05]; // (the pelvis over a saddle: a little above its top, a touch ahead of the anchor — a cruiser's forward pegs in reach)
const STAND_DOWN = 44, STOP_LEAN = 6, MOVING = 0.7;
// ---------------------------------------------------------------------------------------------------------------------
// Wave 6c-2: thrown off in a crash (`stunts: [{ kind: "crash", t, side, riders: { <actor>: "lie" | "getup" } }]` on the
// vehicle, motion-bike.js) — the seat, the grips, the pegs let go; `bike_thrown` takes the body on from the seat, out over
// the bars with the speed the machine had, onto its front, a skid; then it gets up (or lies there: "lie")
// ---------------------------------------------------------------------------------------------------------------------
const THROWN = { dur: 1.8, land: 0.21, stop: 0.72 };
function bikeThrown(m, id, b, vs, duration) {
  const c = crashOf(vs);
  if (!c || c.t <= b.t0 || (b.tOff != null && b.tOff <= c.t)) return;
  const tc = c.t, r = b.res;
  b.t1 = tc + 0.03;
  for (const e of r.rides || []) { e.t1 = tc + 0.2; e.fadeOut = 0.2; }
  for (const h of r.holds || []) { h.t1 = tc + 0.03; h.fadeOut = 0.08; }
  m.segs = m.segs.filter((s) => s.t0 < tc - 1e-6);
  const p = vehicleAt(vs, tc), side = c.side === "right" ? -1 : 1;
  const st = vehicleLocalPoint(vs, b.seat, tc);
  const F = vehicleFrame(vs, tc), sw = st.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
  // (out over the bars the way it was going — the machine digs in and stops short (motion-bike mu 0.9), the bodies fly on —
  //  angled away from the side it goes down on, clear of it; a pillion further out to that side, the two not on each other)
  const v = p.speed, h = p.yaw + (p.vel < 0 ? Math.PI : 0) - side * (b.pill ? 0.42 : 0.16);
  const fly = 0.5 + v * 0.42, skid = Math.min(9, (v * v) / (2 * 0.55 * 9.81));
  const at = (d) => [sw.x + Math.sin(h) * d, sw.z + Math.cos(h) * d];
  m.segs.push({
    t0: tc, clip: "bike_thrown", fade: 0.1, impact: true, board: true,
    rootPlan: [{ u: 0, pos: [sw.x, sw.z], yaw: h }, { u: THROWN.land, pos: at(fly) }, { u: THROWN.stop, pos: at(fly + skid), ease: "out" }, { u: 1, pos: at(fly + skid) }],
  });
  const how = (c.riders && c.riders[id]) || "getup";
  if (how !== "lie") {
    const up = tc + THROWN.dur + 0.6;
    if (up < duration) m.segs.push({ t0: up, clip: "getup_front", fade: 0.3, board: true }, { t0: up + 2.2, clip: "idle_alert", fade: 0.3, board: true });
  }
}
function bikeFeet(m, b, vs, duration, addDoor) {
  const g = vehicleGeo(vs);
  const reach = (limb, point, t0, t1, fade, fadeOut) => m.reach.push({ t0, t1, limb, target: { vehicle: b.vehicle, point }, fade, fadeOut, board: true });
  if (b.pill) {
    reach("footL", "pillion_l", b.t0 - 0.3, b.t1, 0.3, 0.2);
    reach("footR", "pillion_r", b.t0 - 0.3, b.t1, 0.3, 0.2);
    return;
  }
  const pedals = !!g.joints.crank, end = Math.min(b.t1, duration + 0.5);
  // (a tall seat — a dirt bike, a bicycle — leaves the foot short of the ground: it leans over further and the rider
  //  slides toward that foot, forward off the saddle; a low cruiser just leans a little)
  const seatH = g.anchors[b.seat] ? g.anchors[b.seat].pos[1] : 0.7, extra = Math.max(0, seatH - 0.72);
  const leanDeg = STOP_LEAN + extra * 45, slide = [extra * 0.3, -extra * 0.8, extra * 0.3];
  const segs = [];
  for (let t = b.t0; t <= end + 1e-6; t += 0.05) {
    const mv = vehicleAt(vs, t).speed > MOVING;
    if (!segs.length || segs.at(-1).mv !== mv) segs.push({ mv, a: t, b: t });
    segs.at(-1).b = t;
  }
  const lean = [];
  segs.forEach((sg, i) => {
    const first = i === 0, last = i === segs.length - 1;
    // (the foot goes out as it slows and lands as it stops: on the ground, at full weight, once the lean is in)
    const a = first ? b.tSeat : sg.mv ? sg.a - 0.15 : sg.a - 0.05, z = last ? b.t1 : sg.b + 0.2, fi = first ? 0.25 : 0.3;
    // (just astride, the left foot stands where it was planted getting on: it steps — up, then onto the ground spot)
    if (first && !sg.mv) reach("footL", "ground_l+0,0.1,-0.06", a, a + 0.32, 0.14, 0.16);
    reach("footL", sg.mv ? (pedals ? "pedal_l" : "foot_l") : "ground_l", first && !sg.mv ? a + 0.16 : a, z, first && !sg.mv ? 0.2 : fi, last ? 0.2 : 0.3);
    reach("footR", pedals ? "pedal_r" : "foot_r", a, z, fi, last ? 0.2 : 0.3);
    if (!sg.mv) {
      // (the first stop: from the moment it sits down after getting on)
      const t0 = first ? b.tSeat : sg.a, t1 = last ? (b.tOff ?? duration + 60) : sg.b;
      const on = t0 + 0.25, off = Math.max(on, t1 - 0.2), done = t1 + (last ? 0.35 : 0.2);
      lean.push([t0 - 0.05, 0], [on, leanDeg], [off, leanDeg], [done, 0]);
      if (b.ride && extra > 0) b.ride.path.push({ t: t0 - 0.05, pos: [0, 0, 0], yaw: 0, lead: 0 }, { t: on, pos: slide, yaw: 0, lead: 0 }, { t: off, pos: slide, yaw: 0, lead: 0 }, { t: done, pos: [0, 0, 0], yaw: 0, lead: 0 });
    }
  });
  if (lean.length) addDoor(vs, "_lean", lean);
  // (over a jump the rider stands up on the pegs — up off the seat, the knees taking the landing — 6c-2 pass 2)
  if (b.ride) for (const s of vs.stunts || []) {
    if (!s || s.kind !== "jump" || s.t0 < b.tSeat + 0.5 || s.t1 > b.t1 - 0.5) continue;
    const up = [0, STAND_UP, -0.06];
    b.ride.path.push({ t: s.t0 - 0.5, pos: [0, 0, 0], yaw: 0, lead: 0 }, { t: s.t0 - 0.2, pos: up, yaw: 0, lead: 0 }, { t: s.t1, pos: up, yaw: 0, lead: 0 },
      { t: s.t1 + 0.12, pos: [0, STAND_UP * 0.45, -0.03], yaw: 0, lead: 0 }, { t: s.t1 + 0.45, pos: [0, 0, 0], yaw: 0, lead: 0 });
  }
  if (b.ride) b.ride.path.sort((p, q) => p.t - q.t);
}
const STAND_UP = 0.27;

/** Trim/split automatic `board` limb holds (wheel, handlebar, footpeg, rail) while combat or aiming uses that limb. */
export function releaseBoardLimbs(m, busyWindows) {
  if (!m?.reach?.length || !busyWindows?.length) return;
  const byLimb = new Map();
  for (const w of busyWindows) {
    if (!w || w.t1 <= w.t0) continue;
    if (!byLimb.has(w.limb)) byLimb.set(w.limb, []);
    byLimb.get(w.limb).push([w.t0, w.t1]);
  }
  for (const [k, arr] of byLimb) {
    arr.sort((a, b) => a[0] - b[0]);
    const merged = [arr[0].slice()];
    for (let i = 1; i < arr.length; i++) {
      const last = merged[merged.length - 1];
      if (arr[i][0] <= last[1] + 0.05) last[1] = Math.max(last[1], arr[i][1]);
      else merged.push(arr[i].slice());
    }
    byLimb.set(k, merged);
  }
  const out = [];
  for (const r of m.reach) {
    if (!r?.board || !byLimb.has(r.limb)) { out.push(r); continue; }
    let cur = { ...r };
    for (const [a, b] of byLimb.get(r.limb)) {
      if (b <= cur.t0 || a >= cur.t1) continue;
      if (a > cur.t0 + 0.04) out.push({ ...cur, t1: a, fadeOut: Math.min(cur.fadeOut ?? 0.25, 0.24) });
      cur = { ...cur, t0: b, fade: Math.min(cur.fade ?? 0.28, 0.26) };
      if (cur.t0 >= cur.t1 - 0.04) { cur = null; break; }
    }
    if (cur && cur.t1 > cur.t0 + 0.04) out.push(cur);
  }
  m.reach = out;
}
