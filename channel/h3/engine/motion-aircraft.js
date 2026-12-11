// H3 Aircraft / Helicopter engine:
//   - attachAircraftEnv()    binds rooftop/pad ground elevation onto IS_AIRCRAFT specs
//   - expandAircraftMoves()  skid boarding/alighting, rope-ladder climb, winch hang, rooftop jump-out
//   - createAircraftDecor()  seek-safe 3D rope ladders & extended hoist winch cables (`apply(t)`)
//   - aircraftDownwashFx()   deterministic radial rotor-wash dust puffs for fx-scene.js
import * as THREE from "../vendor/three.module.js";
import { vehicleGeo } from "./vehicle-geo.js";
import { makeRng } from "./materials.js";
import {
  IS_AIRCRAFT,
  IS_FIXED_WING,
  fixedWingEvents,
  vehicleFrame,
  vehicleScale,
  vehicleLocalPoint,
  ropeLadderCfg,
  ropeLadderAt,
  jointAt,
  aircraftDownwashAt,
  setAutoJoint,
} from "./motion-vehicle.js";
import { HELI_TIMES, PLANE_TIMES } from "./clips/aircraft.js";

const smooth = (x) => x * x * (3 - 2 * x);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Resolve door info on a fixed-wing aircraft from vehicleGeo(spec). */
function planeDoorSpec(vs, doorName) {
  const g = vehicleGeo(vs);
  const gp = g?.plane;
  if (!gp) return null;
  const dn = (doorName && gp.doors?.[doorName]) ? doorName : (Object.keys(gp.doors || {})[0] || null);
  const d = (dn && gp.doors[dn]) || null;
  const side = d ? (d.side || -1) : -1;
  const xDoor = d ? d.xDoor : side * (gp.wingSpan * 0.14 || 1.6);
  const ySill = d ? d.ySill : gp.ySill;
  const zMid = d ? d.zMid : (gp.cockpitSeat?.[2] ?? 2.0);
  return {
    doorName: dn || "door_fl",
    side,
    xDoor,
    ySill,
    zMid,
    max: d?.max ?? 85,
  };
}

/** Shared stair geometry metrics in plane local space (`footL`, `topL`, `sillL`, `rollAway`, `run`, `ySill`). */
export function stairsGeometry(spec) {
  if (!IS_FIXED_WING(spec) || !spec.stairs) return null;
  const cfg = typeof spec.stairs === "object" ? spec.stairs : {};
  const ds = planeDoorSpec(spec, cfg.door || "door_fl");
  if (!ds) return null;
  const sc = vehicleScale(spec);
  const ySill = ds.ySill;
  const platW = cfg.platW ?? 0.85;
  const run = cfg.run ?? Math.max(2.1, ySill * 1.15);
  const xTop = ds.xDoor + ds.side * 0.18;
  const xPlatOut = ds.xDoor + ds.side * platW;
  const xFoot = ds.xDoor + ds.side * (platW + run);
  return {
    cfg,
    sc,
    side: ds.side,
    doorName: ds.doorName,
    ySill,
    platW,
    run,
    zMid: ds.zMid,
    xTop,
    xPlatOut,
    xFoot,
    sillL: new THREE.Vector3(ds.xDoor - ds.side * 0.25, ySill, ds.zMid),
    topL: new THREE.Vector3(xTop, ySill, ds.zMid),
    footL: new THREE.Vector3(xFoot + ds.side * 0.45, 0, ds.zMid),
  };
}

/** Shared emergency escape slide geometry in plane local space (`sillL`, `botL`, `run`, `width`). */
export function escapeSlideGeometry(spec) {
  if (!IS_FIXED_WING(spec) || !spec.escapeSlide) return null;
  const cfg = typeof spec.escapeSlide === "object" ? spec.escapeSlide : {};
  const ds = planeDoorSpec(spec, cfg.door || "door_rl");
  if (!ds) return null;
  const ySill = ds.ySill;
  const run = cfg.length ?? Math.max(2.6, ySill * 1.25);
  const width = cfg.width ?? 1.05;
  const xTop = ds.xDoor + ds.side * 0.10;
  const xBot = ds.xDoor + ds.side * (0.10 + run);
  return {
    cfg,
    side: ds.side,
    doorName: ds.doorName,
    ySill,
    zMid: ds.zMid,
    run,
    width,
    at: cfg.at ?? 0,
    dur: cfg.dur ?? 1.6,
    xTop,
    xBot,
    sillL: new THREE.Vector3(xTop, ySill, ds.zMid),
    botL: new THREE.Vector3(xBot + ds.side * 0.35, 0, ds.zMid),
  };
}

const worldPos = (vs, local, t) => {
  const F = vehicleFrame(vs, t);
  return local.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
};

const worldYaw = (vs, t, dy) => vehicleFrame(vs, t).at.yaw + dy;

/** Bind ground / rooftop elevation query `_ground(x, z)` onto IS_AIRCRAFT specs if missing. */
export function attachAircraftEnv(sceneSpec, world = null, extra = null) {
  const helis = (sceneSpec?.vehicles || []).filter(IS_AIRCRAFT);
  if (!helis.length) return;
  const boxes = [];
  for (const p of world?.prefabs || []) {
    if (!p || (p.type !== "wall_box" && p.type !== "floor_plane" && p.type !== "platform" && p.type !== "roof")) continue;
    const pos = p.pos || [0, 0, 0];
    if (p.type === "floor_plane") {
      const [sx, sz] = p.size || [80, 80];
      boxes.push({ x0: pos[0] - sx * 0.5, x1: pos[0] + sx * 0.5, z0: pos[2] - sz * 0.5, z1: pos[2] + sz * 0.5, top: pos[1] });
    } else if (Array.isArray(p.size)) {
      const [sx, sy, sz] = p.size;
      boxes.push({ x0: pos[0] - sx * 0.5, x1: pos[0] + sx * 0.5, z0: pos[2] - sz * 0.5, z1: pos[2] + sz * 0.5, top: pos[1] + sy * 0.5 });
    }
  }
  const city = extra?.city;
  const sceneToCityXZ = extra?.sceneToCityXZ;
  const stY = city?.stageY || 0;
  for (const vs of helis) {
    if (vs._ground || vs.ground === false) continue;
    const fn = (x, z) => {
      let best = typeof vs.groundY === "number" ? vs.groundY : 0;
      if (city?.surfaceAt && sceneToCityXZ) {
        const [cx, cz] = sceneToCityXZ(x, z);
        const cy = city.surfaceAt(cx, cz);
        if (Number.isFinite(cy)) best = Math.max(best, cy - stY);
      }
      for (const b of boxes) {
        if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.top > best) best = b.top;
      }
      return best;
    };
    Object.defineProperty(vs, "_ground", { value: fn, configurable: true, writable: true, enumerable: false });
  }
}

/** Extract helicopter board / alight events from a character's motion spec copy. */
export function takeAircraftBoards(m, vehicles) {
  if (!vehicles) return null;
  const boards = (m.board || []).map((e) => ({ ...e, kind: "board" }));
  const alights = (m.alight || []).map((e) => ({ ...e, kind: "alight" }));
  const all = [...boards, ...alights].sort((a, b) => a.t - b.t);
  if (!all.length) return null;

  const picked = [];
  let activeV = null;
  for (const ev of all) {
    const vid = ev.vehicle ?? (ev.kind === "alight" ? activeV : null);
    const vs = vid ? vehicles.get(vid) : null;
    if (IS_AIRCRAFT(vs)) {
      picked.push({ ...ev, vehicle: vid });
      activeV = ev.kind === "board" ? vid : null;
    } else if (ev.kind === "board") {
      activeV = vid;
    } else if (ev.kind === "alight" && !ev.vehicle) {
      activeV = null;
    }
  }
  if (!picked.length) return null;

  const isAirEv = new Set();
  let curV = null;
  for (const ev of all) {
    const vid = ev.vehicle ?? (ev.kind === "alight" ? curV : null);
    const vs = vid ? vehicles.get(vid) : null;
    if (IS_AIRCRAFT(vs)) isAirEv.add(ev);
    if (ev.kind === "board") curV = vid;
    else if (ev.kind === "alight") curV = null;
  }
  const dropPicked = (arr, kind) =>
    (arr || []).filter(
      (e) => ![...isAirEv].some((x) => x.kind === kind && x.t === e.t && (e.vehicle == null || x.vehicle === e.vehicle))
    );
  m.board = dropPicked(m.board, "board");
  m.alight = dropPicked(m.alight, "alight");
  return picked;
}

/** Expand helicopter skid boarding, rope-ladder climb, winch hang, and rooftop jump-out. */
export function expandAircraftMoves(m, id, vehicles, duration, events, addDoor = null, world = null) {
  const warn = [];
  if (!events || !events.length) return warn;
  void world;

  m.segs = [...(m.segs || [])];
  m.ride = [...(m.ride || [])];
  m.reach = [...(m.reach || [])];

  const HELI_DOOR_KEY = Symbol.for("h3.aircraft.doorIntervals");
  const trackDoor = (vs, doorJoint, maxSlide, t0, t1) => {
    if (vs.doorsOpen || (vs.joints && vs.joints[doorJoint])) return;
    const o0 = Math.max(0, t0 - 0.5), o1 = Math.max(0, t0), c0 = t1, c1 = t1 + 0.6;
    const byDoor = (vs[HELI_DOOR_KEY] = vs[HELI_DOOR_KEY] || {});
    const ivs = (byDoor[doorJoint] = byDoor[doorJoint] || []);
    if (!ivs.some((x) => Math.abs(x.o0 - o0) < 1e-4 && Math.abs(x.c0 - c0) < 1e-4)) {
      ivs.push({ o0, o1, c0, c1 });
    }
    ivs.sort((a, b) => a.o0 - b.o0);
    const merged = [];
    for (const iv of ivs) {
      const last = merged[merged.length - 1];
      if (last && iv.o0 <= last.c1 + 0.05) {
        last.o1 = Math.min(last.o1, iv.o1);
        last.c0 = Math.max(last.c0, iv.c0);
        last.c1 = Math.max(last.c1, iv.c1);
      } else {
        merged.push({ ...iv });
      }
    }
    const keys = [];
    for (const iv of merged) {
      keys.push([iv.o0, 0], [iv.o1, maxSlide, "smooth"], [iv.c0, maxSlide], [iv.c1, 0, "smooth"]);
    }
    setAutoJoint(vs, doorJoint, keys);
  };

  let open = null;

  for (const ev of events) {
    const vid = ev.vehicle ?? (open && open.vehicle);
    const vs = vehicles.get(vid);
    const g = vs && vehicleGeo(vs);
    if (!vs || !g || (!g.heli && !g.plane)) {
      warn.push(`[H3 motion] ${id}: aircraft ${ev.kind} at ${ev.t}s — missing aircraft geometry for "${vid}"`);
      continue;
    }

    if (IS_FIXED_WING(vs) && g.plane) {
      const ds = planeDoorSpec(vs, ev.door || open?.doorName || (ev.how === "slide" ? vs.escapeSlide?.door : vs.stairs?.door));
      const side = ds.side;
      const doorJoint = ds.doorName;
      const doorMax = ds.max;
      const seat = ev.seat ?? open?.seat ?? "seat_driver";
      const rate = ev.rate ?? 1;
      const how = ev.how || (vs.escapeSlide && (ev.kind === "alight" || doorJoint === (vs.escapeSlide.door || "door_rl")) ? "slide" : (vs.stairs || ds.ySill > 1.55) ? "stairs" : "step");
      const inYaw = worldYaw(vs, ev.t, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      const outYaw = inYaw + Math.PI;

      if (ev.kind === "board") {
        if (open) warn.push(`[H3 motion] ${id}: boards "${vid}" at ${ev.t}s without alighting "${open.vehicle}" first`);
        const sg = how === "stairs" ? (stairsGeometry(vs) || {
          sillL: new THREE.Vector3(ds.xDoor - side * 0.25, ds.ySill, ds.zMid),
          topL: new THREE.Vector3(ds.xDoor + side * 0.18, ds.ySill, ds.zMid),
          footL: new THREE.Vector3(ds.xDoor + side * Math.max(2.4, ds.ySill * 1.25), 0, ds.zMid),
        }) : {
          sillL: new THREE.Vector3(ds.xDoor - side * 0.22, ds.ySill, ds.zMid),
          topL: new THREE.Vector3(ds.xDoor + side * 0.20, ds.ySill, ds.zMid),
          footL: new THREE.Vector3(ds.xDoor + side * 0.95, 0, ds.zMid),
        };
        const seatArr = g.anchors?.[seat]?.pos || g.plane.cockpitSeat || [0, ds.ySill + 0.30, ds.zMid];
        const seatL = new THREE.Vector3(...seatArr);
        const footW = worldPos(vs, sg.footL, ev.t);
        const topW = worldPos(vs, sg.topL, ev.t);
        const sillW = worldPos(vs, sg.sillL, ev.t);
        const T = how === "stairs" ? PLANE_TIMES.plane_board_stairs : PLANE_TIMES.plane_board_step;
        const dur = T.dur / rate;
        const at = (u) => ev.t + u * dur;
        const clip = how === "stairs"
          ? (side > 0 ? "plane_board_stairs" : "plane_board_stairs_m")
          : (side > 0 ? "plane_board_step" : "plane_board_step_m");
        const stepU = how === "stairs" ? T.walk[1] : 0.22;

        m.segs.push({
          t0: ev.t,
          clip,
          rate,
          fade: 0.2,
          board: true,
          rootPlan: [
            { u: 0 },
            { u: 0.12, yaw: inYaw, ease: "inOut" },
            { u: stepU, pos: [footW.x, footW.z], yaw: inYaw },
            { u: T.sill, pos: [topW.x, topW.z], yaw: inYaw, ease: "inOut" },
            { u: 1, pos: [sillW.x, sillW.z], yaw: worldYaw(vs, ev.t, 0), ease: "inOut" },
          ],
        });

        const relToSeat = (p) => [p.x - seatL.x, p.y - seatL.y, p.z - seatL.z];
        const ride = {
          t0: at(stepU),
          t1: duration + 60,
          vehicle: vid,
          seat,
          point: "root",
          noFloor: true,
          sway: ev.sway ?? 0.25,
          fade: 0.12,
          fadeOut: 0,
          board: true,
          path: [
            { t: at(stepU), pos: relToSeat(sg.footL), yaw: inYaw - worldYaw(vs, ev.t, 0) },
            { t: at(T.sill), pos: relToSeat(sg.topL), yaw: inYaw - worldYaw(vs, ev.t, 0) },
            { t: at(T.sit[1]), pos: [0, -0.54, -0.02], yaw: 0 },
          ],
        };
        m.ride.push(ride);

        const isPilot = seat === "seat_driver" || seat === "seat_front";
        const thenClip = ev.then || (isPilot ? "plane_sit_pilot" : "cabin_sit_passenger");
        m.segs.push({ t0: at(1) - 0.15, t1: duration + 60, clip: thenClip, fade: 0.25, board: true });
        trackDoor(vs, doorJoint, doorMax, ev.t - 0.5, at(1) + 0.5);
        open = { vehicle: vid, sideTag: side < 0 ? "l" : "r", doorName: doorJoint, seat, ride, seatYawLocal: 0 };
        continue;
      }

      // Fixed-wing alight (stairs, step, or escape slide)
      if (!open) {
        const preRide = m.ride.find((r) => r && r.vehicle === vid && r.t0 <= ev.t && (r.t1 ?? Infinity) >= ev.t);
        if (preRide) open = { vehicle: vid, doorName: doorJoint, seat: preRide.seat || seat, ride: preRide, seatYawLocal: 0 };
        else warn.push(`[H3 motion] ${id}: alights plane "${vid}" at ${ev.t}s without boarding first`);
      }
      const prevRideSeg = m.segs.findLast((sg2) => sg2.board && sg2.t1 > ev.t);
      if (prevRideSeg) prevRideSeg.t1 = ev.t;

      const seatArr = g.anchors?.[open?.seat || seat]?.pos || g.plane.cockpitSeat || [0, ds.ySill + 0.30, ds.zMid];
      const seatL = new THREE.Vector3(...seatArr);
      const relToSeat = (p) => [p.x - seatL.x, p.y - seatL.y, p.z - seatL.z];

      if (how === "slide") {
        const slg = escapeSlideGeometry(vs) || {
          sillL: new THREE.Vector3(ds.xDoor + side * 0.10, ds.ySill, ds.zMid),
          botL: new THREE.Vector3(ds.xDoor + side * Math.max(2.6, ds.ySill * 1.25), 0, ds.zMid),
        };
        const T = PLANE_TIMES.plane_slide_evac;
        const dur = T.dur / rate;
        const at = (u) => ev.t + u * dur;
        const sillW = worldPos(vs, slg.sillL, ev.t);
        const botW = worldPos(vs, slg.botL, ev.t);
        const gyBot = vs._ground ? vs._ground(botW.x, botW.z) : 0;
        const botY = Number.isFinite(gyBot) ? gyBot : 0;

        if (open?.ride) {
          open.ride.noFloor = true;
          open.ride.t1 = at(T.land);
          open.ride.fadeOut = Math.max(0.12, (1 - T.land) * dur);
          open.ride.path.push(
            { t: ev.t, pos: [0, -0.54, -0.02], yaw: open.seatYawLocal ?? 0 },
            { t: at(T.launch), pos: relToSeat(slg.sillL), yaw: outYaw - worldYaw(vs, ev.t, 0) },
            { t: at(T.slide[1]), pos: relToSeat(slg.botL), yaw: outYaw - worldYaw(vs, ev.t, 0) }
          );
        }
        m.segs.push({
          t0: ev.t,
          y: +botY.toFixed(3),
          clip: "plane_slide_evac",
          rate,
          fade: 0.16,
          board: true,
          rootPlan: [
            { u: 0, pos: [sillW.x, sillW.z], yaw: outYaw },
            { u: T.launch, pos: [sillW.x, sillW.z], yaw: outYaw, ease: "inOut" },
            { u: T.slide[1], pos: [botW.x, botW.z], yaw: outYaw, ease: "out" },
            { u: 1, pos: [botW.x, botW.z], yaw: outYaw },
          ],
        });
        const tAfter = at(1);
        if (!m.segs.some((sg2) => !sg2.board && sg2.t0 >= tAfter - 0.05 && sg2.t0 < tAfter + 0.5)) {
          m.segs.push({ t0: tAfter, clip: ev.then || "idle_alert", y: +botY.toFixed(3), yaw: outYaw, fade: 0.22, board: true });
        }
        for (const sg2 of m.segs) if (!sg2.board && sg2.t0 >= tAfter - 0.05 && sg2.y == null) sg2.y = +botY.toFixed(3);
        trackDoor(vs, doorJoint, doorMax, ev.t - 0.6, at(1) + 2.0);
        open = null;
        continue;
      }

      const sg = how === "stairs" ? (stairsGeometry(vs) || {
        sillL: new THREE.Vector3(ds.xDoor - side * 0.25, ds.ySill, ds.zMid),
        topL: new THREE.Vector3(ds.xDoor + side * 0.18, ds.ySill, ds.zMid),
        footL: new THREE.Vector3(ds.xDoor + side * Math.max(2.4, ds.ySill * 1.25), 0, ds.zMid),
      }) : {
        sillL: new THREE.Vector3(ds.xDoor - side * 0.22, ds.ySill, ds.zMid),
        topL: new THREE.Vector3(ds.xDoor + side * 0.20, ds.ySill, ds.zMid),
        footL: new THREE.Vector3(ds.xDoor + side * 0.95, 0, ds.zMid),
      };
      const sillW = worldPos(vs, sg.sillL, ev.t);
      const topW = worldPos(vs, sg.topL, ev.t);
      const footW = worldPos(vs, sg.footL, ev.t);
      const T = how === "stairs" ? PLANE_TIMES.plane_alight_stairs : PLANE_TIMES.plane_alight_step;
      const dur = T.dur / rate;
      const at = (u) => ev.t + u * dur;
      const clip = how === "stairs"
        ? (side > 0 ? "plane_alight_stairs" : "plane_alight_stairs_m")
        : (side > 0 ? "plane_alight_step" : "plane_alight_step_m");
      const landU = how === "stairs" ? (Array.isArray(T.climb) ? T.climb[1] : 0.86) : 0.78;

      if (open?.ride) {
        open.ride.noFloor = true;
        open.ride.t1 = at(landU);
        open.ride.fadeOut = Math.max(0.14, (1 - landU) * dur * 0.5);
        open.ride.path.push(
          { t: ev.t, pos: [0, -0.54, -0.02], yaw: open.seatYawLocal ?? 0 },
          { t: at(T.sill), pos: relToSeat(sg.topL), yaw: outYaw - worldYaw(vs, ev.t, 0) },
          { t: at(landU), pos: relToSeat(sg.footL), yaw: outYaw - worldYaw(vs, ev.t, 0) }
        );
      }
      m.segs.push({
        t0: ev.t,
        y: +footW.y.toFixed(3),
        clip,
        rate,
        fade: 0.2,
        board: true,
        rootPlan: [
          { u: 0, pos: [sillW.x, sillW.z], yaw: worldYaw(vs, ev.t, 0) },
          { u: T.sill, pos: [topW.x, topW.z], yaw: outYaw, ease: "inOut" },
          { u: landU, pos: [footW.x, footW.z], yaw: outYaw, ease: "inOut" },
          { u: 1, pos: [footW.x, footW.z], yaw: outYaw },
        ],
      });
      trackDoor(vs, doorJoint, doorMax, ev.t - 0.5, at(1) + 0.5);
      open = null;
      continue;
    }

    const sideTag = ev.side === "l" || ev.side === "left" || ev.door === "l" ? "l"
      : ev.side === "r" || ev.side === "right" || ev.door === "r" ? "r"
      : (open?.sideTag || "r");
    const sgn = sideTag === "l" ? -1 : 1;
    const doorJoint = "door_" + sideTag;
    const doorMax = g.heli.doors?.[doorJoint]?.max ?? 1.22;
    const seat = ev.seat ?? open?.seat ?? "seat_cabin";
    const how = ev.how === "rope_ladder" ? "ladder" : (ev.how || (seat === "winch" ? "winch" : "skid"));
    const rate = ev.rate ?? 1;

    const inYaw = worldYaw(vs, ev.t, sgn > 0 ? -Math.PI / 2 : Math.PI / 2);
    const outYaw = inYaw + Math.PI;

    if (ev.kind === "board") {
      if (open) warn.push(`[H3 motion] ${id}: boards "${vid}" at ${ev.t}s without alighting "${open.vehicle}" first`);

      if (how === "winch") {
        const fIn = ev.t <= 0.01 ? 0 : 0.25;
        const ride = {
          t0: ev.t,
          t1: duration + 60,
          vehicle: vid,
          seat: "rope_top_winch",
          point: "pelvis",
          offset: [0, -0.68, -0.06],
          worldUp: true,
          sway: ev.sway ?? 0.6,
          fade: fIn,
          fadeOut: 0,
          board: true,
        };
        m.ride.push(ride);
        m.segs.push({ t0: ev.t, t1: duration + 60, clip: ev.then || "heli_winch_hang", fade: fIn, board: true });
        m.reach.push(
          { t0: ev.t, t1: duration + 60, limb: "handL", target: { vehicle: vid, point: "rope_top_winch" }, fade: fIn, fadeOut: 0.2, hand: "grip", lean: 0.5, board: true },
          { t0: ev.t, t1: duration + 60, limb: "handR", target: { vehicle: vid, point: "rope_top_winch" }, fade: fIn, fadeOut: 0.2, hand: "grip", lean: 0.5, board: true }
        );
        open = { vehicle: vid, sideTag, seat: "rope_top_winch", ride };
        continue;
      }

      if (how === "ladder") {
        const cfg = ropeLadderCfg(vs) || { side: sideTag, anchor: `rope_top_${sideTag}`, length: ev.length ?? 4.0 };
        const lad = ropeLadderAt(vs, cfg, ev.t);
        const climbDur = ev.climbDur ?? 2.6;
        const T = HELI_TIMES.heli_ladder_in;
        const tIn = ev.t + climbDur;
        const ladDur = T.dur / rate;
        const at = (u) => tIn + u * ladDur;
        const ladClip = sgn > 0 ? "heli_ladder_in" : "heli_ladder_in_m";
        const edgeL = vehicleLocalPoint(vs, "door_edge_" + sideTag, tIn);
        const topL = vehicleLocalPoint(vs, cfg.anchor, tIn);
        const edgeRel = [edgeL.x - topL.x, edgeL.y - topL.y, edgeL.z - topL.z];
        const seatL = vehicleLocalPoint(vs, seat, at(1)) || edgeL;
        const seatRel = [seatL.x - topL.x, seatL.y - topL.y, seatL.z - topL.z];
        const seatYawLocal = seat === "seat_cabin_l" ? Math.PI / 2 : seat === "seat_cabin_r" ? -Math.PI / 2 : 0;

        const len = lad?.fullLen ?? cfg.length ?? 4.0;
        m.segs.push({ t0: ev.t, t1: tIn, clip: "climb_rope", fade: 0.2, board: true, noGrips: true });
        m.segs.push({ t0: tIn, t1: at(1), clip: ladClip, rate, fade: 0.2, board: true });
        const thenClip = ev.then || (seat === "seat_driver" || seat === "seat_front" ? "heli_sit_pilot" : "heli_sit_cabin");
        m.segs.push({ t0: at(1) - 0.15, t1: duration + 60, clip: thenClip, fade: 0.25, board: true });

        const ride = {
          t0: ev.t,
          t1: duration + 60,
          vehicle: vid,
          seat: cfg.anchor,
          point: "root",
          worldUp: true,
          sway: 0.4,
          fade: 0.25,
          fadeOut: 0,
          board: true,
          path: [
            { t: ev.t, pos: [0, -Math.max(1.2, len - 0.8), 0], yaw: inYaw - vehicleFrame(vs, ev.t).at.yaw },
            { t: tIn, pos: [0, -1.05, 0], yaw: inYaw - vehicleFrame(vs, tIn).at.yaw },
            { t: at(T.cabin), pos: edgeRel, yaw: inYaw - vehicleFrame(vs, at(T.cabin)).at.yaw },
            { t: at(1), pos: [seatRel[0], seatRel[1] - 0.30, seatRel[2]], yaw: seatYawLocal },
          ],
        };
        m.ride.push(ride);
        trackDoor(vs, doorJoint, doorMax, ev.t - 0.3, at(1) + 0.4);
        open = { vehicle: vid, sideTag, seat, ride, seatYawLocal };
        continue;
      }

      // Default: skid boarding (`heli_board_skid`)
      const T = HELI_TIMES.heli_board_skid;
      const dur = T.dur / rate;
      const at = (u) => ev.t + u * dur;
      const clip = sgn > 0 ? "heli_board_skid" : "heli_board_skid_m";

      const boardL = vehicleLocalPoint(vs, "board_" + sideTag, ev.t);
      const skidL = vehicleLocalPoint(vs, "skid_" + sideTag, ev.t);
      const edgeL = vehicleLocalPoint(vs, "door_edge_" + sideTag, ev.t);
      const seatL = vehicleLocalPoint(vs, seat, ev.t);
      if (!seatL || !boardL || !skidL || !edgeL) {
        warn.push(`[H3 motion] ${id}: helicopter board missing anchor for "${seat}" on "${vid}"`);
        continue;
      }

      const boardW = worldPos(vs, boardL, ev.t);
      const skidW = worldPos(vs, skidL, ev.t);
      const edgeW = worldPos(vs, edgeL, ev.t);
      const seatYawLocal = seat === "seat_cabin_l" ? Math.PI / 2 : seat === "seat_cabin_r" ? -Math.PI / 2 : 0;

      m.segs.push({
        t0: ev.t,
        clip,
        rate,
        fade: 0.2,
        board: true,
        rootPlan: [
          { u: 0 },
          { u: 0.12, yaw: inYaw, ease: "inOut" },
          { u: T.ground, pos: [boardW.x, boardW.z], yaw: inYaw },
          { u: T.skid, pos: [skidW.x, skidW.z], yaw: inYaw, ease: "inOut" },
          { u: T.floor, pos: [edgeW.x, edgeW.z], yaw: inYaw, ease: "inOut" },
          { u: 1, pos: [edgeW.x, edgeW.z], yaw: worldYaw(vs, ev.t, seatYawLocal), ease: "inOut" },
        ],
      });

      const relToSeat = (p) => [p.x - seatL.x, p.y - seatL.y, p.z - seatL.z];
      const ride = {
        t0: at(T.ground),
        t1: duration + 60,
        vehicle: vid,
        seat,
        point: "root",
        noFloor: true,
        sway: ev.sway ?? 0.6,
        fade: Math.max(0.15, (T.skid - T.ground) * dur),
        fadeOut: 0,
        board: true,
        path: [
          { t: at(T.ground), pos: relToSeat(boardL), yaw: inYaw - worldYaw(vs, ev.t, 0) },
          { t: at(T.skid), pos: relToSeat(skidL), yaw: inYaw - worldYaw(vs, ev.t, 0) },
          { t: at(T.floor), pos: relToSeat(edgeL), yaw: inYaw - worldYaw(vs, ev.t, 0) },
          { t: at(T.sit[1]), pos: [0, -0.54, -0.02], yaw: seatYawLocal },
        ],
      };
      m.ride.push(ride);

      const grabLimb = sgn > 0 ? "handR" : "handL";
      m.reach.push({
        t0: at(T.skid - 0.08),
        t1: at(T.grab[1]),
        limb: grabLimb,
        target: { vehicle: vid, point: "door_grab_" + sideTag },
        fade: 0.14,
        fadeOut: 0.16,
        hand: "grip",
        lean: 0.65,
        board: true,
      });

      const isPilot = seat === "seat_driver" || seat === "seat_front";
      const thenClip = ev.then || (isPilot ? "heli_sit_pilot" : "heli_sit_cabin");
      m.segs.push({ t0: at(1) - 0.15, t1: duration + 60, clip: thenClip, fade: 0.25, board: true });
      trackDoor(vs, doorJoint, doorMax, ev.t - 0.4, at(1) + 0.5);

      open = { vehicle: vid, sideTag, seat, ride, seatYawLocal };
    } else {
      if (!open) {
        const preRide = m.ride.find((r) => r && r.vehicle === vid && r.t0 <= ev.t && (r.t1 ?? Infinity) >= ev.t);
        if (preRide) {
          const rs = preRide.seat === "seat_cabin_l" || preRide.seat === "seat_driver" ? "l" : "r";
          open = { vehicle: vid, sideTag: ev.side || rs, seat: preRide.seat || seat, ride: preRide, seatYawLocal: preRide.seat === "seat_cabin_l" ? Math.PI / 2 : preRide.seat === "seat_cabin_r" ? -Math.PI / 2 : 0 };
        } else {
          warn.push(`[H3 motion] ${id}: alights helicopter "${vid}" at ${ev.t}s without boarding first`);
        }
      }
      const prevRideSeg = m.segs.findLast((sg) => sg.board && sg.t1 > ev.t);
      if (prevRideSeg) prevRideSeg.t1 = ev.t;

      if (how === "ladder") {
        const cfg = ropeLadderCfg(vs) || { side: sideTag, anchor: `rope_top_${sideTag}`, length: ev.length ?? 4.5 };
        const T = HELI_TIMES.heli_ladder_out;
        const ladDur = T.dur / rate;
        const climbDur = ev.climbDur ?? 2.2;
        const tOut = ev.t;
        const tClimb = tOut + ladDur;
        const tOff = tClimb + climbDur;
        const at = (u) => tOut + u * ladDur;
        const ladClip = sgn > 0 ? "heli_ladder_out" : "heli_ladder_out_m";

        const topL = vehicleLocalPoint(vs, cfg.anchor, tOut) || new THREE.Vector3(sgn * 1.1, 0.5, 1.6);
        const edgeL = vehicleLocalPoint(vs, "door_edge_" + sideTag, tOut) || topL;
        const seatL = vehicleLocalPoint(vs, seat, tOut) || edgeL;
        const lad0 = ropeLadderAt(vs, cfg, tOut);
        const topW0 = lad0?.topW || worldPos(vs, topL, tOut);
        const dropY = ev.toY ?? ev.ground ?? (vs._ground ? vs._ground(topW0.x, topW0.z) : 0) ?? 0;
        const dropDist = Math.max(1.2, Math.min(lad0?.fullLen ?? cfg.length ?? 4.5, topW0.y - dropY));

        const edgeRel = [edgeL.x - topL.x, edgeL.y - topL.y, edgeL.z - topL.z];
        const seatRel = [seatL.x - topL.x, seatL.y - topL.y, seatL.z - topL.z];
        const ladOff = ropeLadderAt(vs, cfg, tOff);
        const botXZ = ladOff ? [ladOff.botW.x, ladOff.botW.z] : [topW0.x, topW0.z];

        if (open?.ride && open.ride.seat === cfg.anchor) {
          open.ride.t1 = tOff;
          open.ride.fadeOut = 0.22;
          open.ride.sway = 0.35;
          open.ride.path.push(
            { t: tOut, pos: [seatRel[0], seatRel[1] - 0.30, seatRel[2]], yaw: open?.seatYawLocal ?? 0 },
            { t: at(T.cabin), pos: edgeRel, yaw: inYaw - vehicleFrame(vs, at(T.cabin)).at.yaw },
            { t: tClimb, pos: [0, -1.05, 0], yaw: inYaw - vehicleFrame(vs, tClimb).at.yaw },
            { t: tOff - 0.05, pos: [0, -dropDist, 0], yaw: inYaw - vehicleFrame(vs, tOff).at.yaw }
          );
        } else {
          if (open?.ride) {
            open.ride.t1 = tOut;
            open.ride.fadeOut = 0;
          }
          m.ride.push({
            t0: tOut,
            t1: tOff,
            vehicle: vid,
            seat: cfg.anchor,
            point: "root",
            worldUp: true,
            sway: 0.35,
            fade: 0,
            fadeOut: 0.22,
            board: true,
            path: [
              { t: tOut, pos: [seatRel[0], seatRel[1] - 0.30, seatRel[2]], yaw: open?.seatYawLocal ?? 0 },
              { t: at(T.cabin), pos: edgeRel, yaw: inYaw - vehicleFrame(vs, at(T.cabin)).at.yaw },
              { t: tClimb, pos: [0, -1.05, 0], yaw: inYaw - vehicleFrame(vs, tClimb).at.yaw },
              { t: tOff - 0.05, pos: [0, -dropDist, 0], yaw: inYaw - vehicleFrame(vs, tOff).at.yaw },
            ],
          });
        }
        m.segs.push({
          t0: tOut, t1: tClimb, clip: ladClip, y: dropY, rate, fade: 0.18, board: true,
          rootPlan: [{ u: 0, pos: botXZ, yaw: inYaw }, { u: 1, pos: botXZ, yaw: inYaw }],
        });
        m.segs.push({
          t0: tClimb, t1: tOff, clip: "climb_rope_down", y: dropY, fade: 0.18, board: true, noGrips: true, treadmill: true,
          rootPlan: [{ u: 0, pos: botXZ, yaw: inYaw }, { u: 1, pos: botXZ, yaw: inYaw }],
        });
        if (!m.segs.some((sg) => !sg.board && sg.t0 >= tOff - 0.05 && sg.t0 < tOff + 0.5)) {
          m.segs.push({
            t0: tOff, clip: ev.then || "idle_alert", y: dropY, fade: 0.25, board: true,
            rootPlan: [{ u: 0, pos: botXZ, yaw: inYaw }, { u: 1, pos: botXZ, yaw: inYaw }],
          });
        }
        for (const sg of m.segs) if (!sg.board && sg.t0 >= tOff - 0.05 && sg.y == null) sg.y = dropY;
        trackDoor(vs, doorJoint, doorMax, tOut - 0.4, tClimb + 0.4);
        open = null;
        continue;
      }

      if (how === "jump") {
        const T = HELI_TIMES.heli_jump_out;
        const dur = T.dur / rate;
        const at = (u) => ev.t + u * dur;
        const tRel = at(T.release);
        const edgeL = vehicleLocalPoint(vs, "door_edge_" + sideTag, ev.t);
        const edgeW = worldPos(vs, edgeL, ev.t);
        const dropY = ev.toY ?? ev.ground ?? (vs._ground ? vs._ground(edgeW.x, edgeW.z) : 0) ?? 0;
        const fallH = Math.max(0.4, edgeW.y - dropY);
        const tFall = Math.sqrt((2 * fallH) / 9.81);
        const tLand = tRel + tFall;
        const jumpDist = ev.dist ?? 1.45;
        const dx = Math.sin(outYaw) * jumpDist, dz = Math.cos(outYaw) * jumpDist;
        const landPos = [edgeW.x + dx, edgeW.z + dz];

        if (open?.ride) {
          open.ride.t1 = tRel;
          open.ride.fadeOut = 0;
        }
        m.segs.push({
          t0: ev.t,
          t1: tRel,
          y: edgeW.y,
          clip: "heli_jump_out",
          rate,
          fade: 0.18,
          board: true,
          rootPlan: [
            { u: 0, pos: [edgeW.x, edgeW.z], yaw: outYaw },
            { u: 1, pos: [edgeW.x + dx * 0.25, edgeW.z + dz * 0.25], yaw: outYaw },
          ],
        });
        m.segs.push({
          t0: tRel,
          t1: tLand,
          y: edgeW.y,
          drop: { to: dropY },
          clip: "fall_air",
          to: landPos,
          arrive: tLand,
          yaw: outYaw,
          fade: 0.12,
          board: true,
        });
        const landClipName = ev.landClip || "land_roll";
        m.segs.push({
          t0: tLand,
          clip: landClipName,
          y: dropY,
          yaw: outYaw,
          fade: 0.1,
          board: true,
          rootPlan: [{ u: 0, pos: landPos, yaw: outYaw }, { u: 1, pos: landPos, yaw: outYaw }],
        });
        const tAfter = tLand + 1.05;
        if (!m.segs.some((sg) => !sg.board && sg.t0 >= tAfter - 0.05 && sg.t0 < tAfter + 0.5)) {
          m.segs.push({ t0: tAfter, clip: ev.then || "idle_alert", y: dropY, yaw: outYaw, fade: 0.25, board: true });
        }
        for (const sg of m.segs) if (!sg.board && sg.t0 >= tAfter - 0.05 && sg.y == null) sg.y = dropY;
        trackDoor(vs, doorJoint, doorMax, ev.t - 0.5, tRel + 0.3);
        open = null;
        continue;
      }

      // Default: skid alight (`heli_alight_skid`)
      const T = HELI_TIMES.heli_alight_skid;
      const dur = T.dur / rate;
      const at = (u) => ev.t + u * dur;
      const clip = sgn > 0 ? "heli_alight_skid" : "heli_alight_skid_m";

      const boardL = vehicleLocalPoint(vs, "board_" + sideTag, ev.t);
      const skidL = vehicleLocalPoint(vs, "skid_" + sideTag, ev.t);
      const edgeL = vehicleLocalPoint(vs, "door_edge_" + sideTag, ev.t);
      const seatL = vehicleLocalPoint(vs, seat, ev.t);
      const boardW = worldPos(vs, boardL, ev.t);
      const skidW = worldPos(vs, skidL, ev.t);
      const edgeW = worldPos(vs, edgeL, ev.t);
      const relToSeat = (p) => [p.x - seatL.x, p.y - seatL.y, p.z - seatL.z];

      if (open?.ride) {
        open.ride.noFloor = true;
        open.ride.t1 = at(T.ground);
        open.ride.fadeOut = Math.max(0.14, (1 - T.ground) * dur * 0.45);
        open.ride.path.push(
          { t: ev.t, pos: [0, -0.54, -0.02], yaw: open.seatYawLocal ?? 0 },
          { t: at(T.floor), pos: relToSeat(edgeL), yaw: outYaw - worldYaw(vs, ev.t, 0) },
          { t: at(T.skid), pos: relToSeat(skidL), yaw: outYaw - worldYaw(vs, ev.t, 0) },
          { t: at(T.ground), pos: relToSeat(boardL), yaw: outYaw - worldYaw(vs, ev.t, 0) }
        );
      }
      m.segs.push({
        t0: ev.t,
        y: +boardW.y.toFixed(3),
        clip,
        rate,
        fade: 0.2,
        board: true,
        rootPlan: [
          { u: 0, pos: [edgeW.x, edgeW.z], yaw: worldYaw(vs, ev.t, open?.seatYawLocal ?? 0) },
          { u: T.floor, pos: [edgeW.x, edgeW.z], yaw: outYaw, ease: "inOut" },
          { u: T.skid, pos: [skidW.x, skidW.z], yaw: outYaw, ease: "inOut" },
          { u: T.ground, pos: [boardW.x, boardW.z], yaw: outYaw, ease: "inOut" },
          { u: 1, pos: [boardW.x, boardW.z], yaw: outYaw },
        ],
      });
      trackDoor(vs, doorJoint, doorMax, ev.t - 0.4, at(1) + 0.4);
      open = null;
    }
  }
  return warn;
}

/**
 * Create seek-safe 3D aircraft props & decor (`apply(t)`):
 * - Helicopters: rope ladders & extended hoist winch cables
 * - Fixed-wing planes: runway touchdown tyre skid marks, mobile boarding stairs, inflatable escape slides
 */
export function createAircraftDecor(vehicles, vehicleItems = null, noInk = null, toonGrad = null) {
  void vehicleItems;
  const air = (vehicles || []).filter(IS_AIRCRAFT);
  if (!air.length) return null;

  const group = new THREE.Group();
  group.name = "aircraft-decor";
  const ropeMat = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0xc8b288, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0xc8b288, roughness: 0.9 });
  const rungMat = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0x6e553b, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0x6e553b, roughness: 0.85 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.55, metalness: 0.6 });
  const stairSteelMat = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0xd0d6dd, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0xd0d6dd, roughness: 0.55 });
  const stairRailMat = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0xebb126, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0xebb126, roughness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.9 });
  const slideMat = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0xe6a825, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0xe6a825, roughness: 0.55 });
  const slideMat2 = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0xd4dade, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0xd4dade, roughness: 0.5 });
  const skidMat = new THREE.MeshBasicMaterial({
    color: 0x18191d, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });

  const ladders = [];
  const winches = [];
  const skids = [];
  const stairsList = [];
  const slidesList = [];

  for (const spec of air) {
    const cfg = ropeLadderCfg(spec);
    if (cfg) {
      const ladGroup = new THREE.Group();
      const railGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
      const railL = new THREE.Mesh(railGeo, ropeMat);
      const railR = new THREE.Mesh(railGeo, ropeMat);
      ladGroup.add(railL, railR);

      const nRungs = Math.max(4, Math.floor(cfg.length / cfg.rungGap));
      const rungGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.36, 6);
      rungGeo.rotateZ(Math.PI / 2);
      const rungs = [];
      for (let i = 0; i < nRungs; i++) {
        const m = new THREE.Mesh(rungGeo, rungMat);
        m.castShadow = true;
        ladGroup.add(m);
        rungs.push(m);
      }
      if (noInk) noInk.push(railL, railR);
      group.add(ladGroup);
      ladders.push({ spec, cfg, ladGroup, railL, railR, rungs, nRungs });
    }

    const g = vehicleGeo(spec);
    if (g?.heli) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), cableMat);
      cable.visible = false;
      if (noInk) noInk.push(cable);
      group.add(cable);
      winches.push({ spec, g, cable });
    }

    if (IS_FIXED_WING(spec) && g?.plane) {
      // 1) Runway touchdown rubber skid streaks
      if (!g.plane.hasFloats) {
        const fev = fixedWingEvents(spec);
        for (const ld of fev.landings) {
          const skidGroup = new THREE.Group();
          const len = clamp(ld.vTouch * 0.28, 3.5, 11.0);
          const geo = new THREE.PlaneGeometry(0.38, len);
          geo.rotateX(-Math.PI / 2);
          geo.translate(0, 0, len * 0.5);
          const xMain = (g.plane.xMain || 2.2) * vehicleScale(spec);
          const zMain = (g.plane.zMain || 0) * vehicleScale(spec);
          const fwd = [Math.sin(ld.yaw), Math.cos(ld.yaw)];
          const right = [Math.cos(ld.yaw), -Math.sin(ld.yaw)];
          const cx = ld.x + fwd[0] * zMain;
          const cz = ld.z + fwd[1] * zMain;
          const mL = new THREE.Mesh(geo, skidMat);
          const mR = new THREE.Mesh(geo, skidMat);
          mL.position.set(cx - right[0] * xMain, ld.y + 0.016, cz - right[1] * xMain);
          mR.position.set(cx + right[0] * xMain, ld.y + 0.016, cz + right[1] * xMain);
          mL.rotation.y = ld.yaw;
          mR.rotation.y = ld.yaw;
          mL.visible = false;
          mR.visible = false;
          if (noInk) noInk.push(mL, mR);
          skidGroup.add(mL, mR);
          group.add(skidGroup);
          skids.push({ tTouch: ld.tTouch, mL, mR });
        }
      }

      // 2) Mobile passenger boarding stairs
      const sg = stairsGeometry(spec);
      if (sg) {
        const stG = new THREE.Group();
        const sc = sg.sc;
        const ySill = sg.ySill * sc;
        const platW = sg.platW * sc;
        const run = sg.run * sc;
        const side = sg.side;
        const zLen = 1.15 * sc;
        const xInner = 0; // local frame origin at (ds.xDoor, 0, ds.zMid) along plane's side axis
        const xPlatC = side * (platW * 0.5 + 0.08 * sc);
        const xFootEnd = side * (platW + run);

        const deck = new THREE.Mesh(new THREE.BoxGeometry(platW, 0.07 * sc, zLen), stairSteelMat);
        deck.position.set(xPlatC, ySill - 0.04 * sc, 0);
        deck.castShadow = true;
        deck.receiveShadow = true;
        stG.add(deck);

        // Chassis frame & 4 ground wheels
        const chLen = platW + run * 0.88;
        const chC = side * (platW + run * 0.44);
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(chLen, 0.14 * sc, zLen * 0.92), stairSteelMat);
        chassis.position.set(chC, 0.24 * sc, 0);
        chassis.castShadow = true;
        stG.add(chassis);

        const wGeo = new THREE.CylinderGeometry(0.18 * sc, 0.18 * sc, 0.12 * sc, 12);
        wGeo.rotateX(Math.PI / 2);
        for (const wx of [side * (platW * 0.65), xFootEnd - side * 0.28 * sc]) {
          for (const wz of [-zLen * 0.48, zLen * 0.48]) {
            const w = new THREE.Mesh(wGeo, tireMat);
            w.position.set(wx, 0.18 * sc, wz);
            w.castShadow = true;
            stG.add(w);
          }
        }

        // Twin vertical rear supports under platform
        const postH = Math.max(0.4, ySill - 0.28 * sc);
        const postGeo = new THREE.BoxGeometry(0.08 * sc, postH, 0.08 * sc);
        for (const pz of [-zLen * 0.42, zLen * 0.42]) {
          const post = new THREE.Mesh(postGeo, stairSteelMat);
          post.position.set(side * (platW * 0.65), 0.24 * sc + postH * 0.5, pz);
          post.castShadow = true;
          stG.add(post);
        }

        // Stair treads & twin angled handrails from sill platform down to foot
        const nSteps = Math.max(4, Math.round(ySill / (0.24 * sc)));
        const stepGeo = new THREE.BoxGeometry((run / nSteps) * 0.92, 0.045 * sc, zLen * 0.88);
        for (let i = 0; i < nSteps; i++) {
          const f = (i + 0.5) / nSteps;
          const sxPos = side * (platW + f * run);
          const syPos = ySill * (1 - f);
          const step = new THREE.Mesh(stepGeo, stairSteelMat);
          step.position.set(sxPos, syPos, 0);
          step.castShadow = true;
          step.receiveShadow = true;
          stG.add(step);
        }
        const slopeLen = Math.hypot(run, ySill - 0.16 * sc);
        const slopeAng = Math.atan2(ySill - 0.16 * sc, run);
        const railGeo = new THREE.BoxGeometry(slopeLen, 0.045 * sc, 0.045 * sc);
        for (const rz of [-zLen * 0.45, zLen * 0.45]) {
          const rail = new THREE.Mesh(railGeo, stairRailMat);
          rail.position.set(side * (platW + run * 0.5), (ySill + 0.16 * sc) * 0.5 + 0.86 * sc, rz);
          rail.rotation.z = side > 0 ? -slopeAng : slopeAng;
          stG.add(rail);
          const topRail = new THREE.Mesh(new THREE.BoxGeometry(platW, 0.045 * sc, 0.045 * sc), stairRailMat);
          topRail.position.set(xPlatC, ySill + 0.86 * sc, rz);
          stG.add(topRail);
        }
        void xInner;
        group.add(stG);
        stairsList.push({ spec, sg, stG });
      }

      // 3) Inflatable emergency escape slide
      const slg = escapeSlideGeometry(spec);
      if (slg) {
        const slideG = new THREE.Group();
        const sc = vehicleScale(spec);
        const ySill = slg.ySill * sc;
        const run = slg.run * sc;
        const w = slg.width * sc;
        const side = slg.side;
        const chuteLen = Math.hypot(run, ySill);
        const chuteAng = Math.atan2(ySill, run);

        const bodyPivot = new THREE.Group();
        const bed = new THREE.Mesh(new THREE.BoxGeometry(chuteLen, 0.08 * sc, w * 0.72), slideMat2);
        bed.position.set(side * chuteLen * 0.5, 0, 0);
        bed.castShadow = true;
        bodyPivot.add(bed);
        const tubeGeo = new THREE.CylinderGeometry(0.16 * sc, 0.16 * sc, chuteLen, 10);
        tubeGeo.rotateZ(Math.PI / 2);
        for (const tz of [-w * 0.44, w * 0.44]) {
          const tube = new THREE.Mesh(tubeGeo, slideMat);
          tube.position.set(side * chuteLen * 0.5, 0.12 * sc, tz);
          tube.castShadow = true;
          bodyPivot.add(tube);
        }
        bodyPivot.rotation.z = side > 0 ? -chuteAng : chuteAng;
        slideG.add(bodyPivot);
        slideG.visible = false;
        group.add(slideG);
        slidesList.push({ spec, slg, slideG, bodyPivot, chuteAng, side });
      }
    }
  }

  if (!ladders.length && !winches.length && !skids.length && !stairsList.length && !slidesList.length) return null;

  const pTop = new THREE.Vector3(), pBot = new THREE.Vector3();

  const apply = (t) => {
    for (const L of ladders) {
      const pose = ropeLadderAt(L.spec, L.cfg, t);
      if (!pose || pose.len < 0.15) {
        L.ladGroup.visible = false;
        continue;
      }
      L.ladGroup.visible = true;
      L.ladGroup.position.copy(pose.topW);
      L.ladGroup.quaternion.copy(pose.quat);
      const halfW = 0.17;
      L.railL.scale.set(1, pose.len, 1);
      L.railL.position.set(-halfW, -pose.len * 0.5, 0);
      L.railR.scale.set(1, pose.len, 1);
      L.railR.position.set(halfW, -pose.len * 0.5, 0);
      for (let i = 0; i < L.rungs.length; i++) {
        const y = -((i + 1) * L.cfg.rungGap);
        L.rungs[i].visible = Math.abs(y) <= pose.len;
        L.rungs[i].position.set(0, y, 0);
      }
    }
    for (const W of winches) {
      const slide = jointAt(W.spec, "winch", t);
      const maxM = W.g.joints?.winch?.max ?? 1.85;
      if (slide <= maxM + 0.05) {
        W.cable.visible = false;
        continue;
      }
      const F = vehicleFrame(W.spec, t);
      const wp = W.g.heli.winchPos;
      pTop.set(wp[0], wp[1] - maxM, wp[2]).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
      pBot.set(wp[0], wp[1] - slide, wp[2]).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
      const len = Math.max(0.05, pTop.distanceTo(pBot));
      W.cable.visible = true;
      W.cable.position.lerpVectors(pTop, pBot, 0.5);
      W.cable.scale.set(1, len, 1);
      W.cable.quaternion.copy(F.quat);
    }
    for (const S of skids) {
      if (t < S.tTouch) {
        S.mL.visible = false;
        S.mR.visible = false;
      } else {
        const kGrow = clamp((t - S.tTouch) / 0.35, 0.04, 1);
        S.mL.visible = true;
        S.mR.visible = true;
        S.mL.scale.set(1, 1, kGrow);
        S.mR.scale.set(1, 1, kGrow);
      }
    }
    for (const ST of stairsList) {
      const tRef = ST.sg.cfg.rollAway != null ? Math.min(t, ST.sg.cfg.rollAway) : t;
      const F = vehicleFrame(ST.spec, tRef);
      const ds = planeDoorSpec(ST.spec, ST.sg.doorName);
      const rollOff = ST.sg.cfg.rollAway != null
        ? smooth(clamp((t - ST.sg.cfg.rollAway) / (ST.sg.cfg.rollDur ?? 2.4), 0, 1)) * (ST.sg.cfg.rollDist ?? 4.5)
        : 0;
      const anchorW = new THREE.Vector3(ds.xDoor + ST.sg.side * rollOff, 0, ds.zMid)
        .multiplyScalar(F.scale)
        .applyQuaternion(F.quat)
        .add(F.pos);
      const gy = ST.spec._ground ? ST.spec._ground(anchorW.x, anchorW.z) : 0;
      ST.stG.position.set(anchorW.x, Number.isFinite(gy) ? gy : 0, anchorW.z);
      ST.stG.rotation.y = F.at.yaw;
    }
    for (const SL of slidesList) {
      const u = (t - SL.slg.at) / Math.max(0.25, SL.slg.dur);
      if (t < SL.slg.at) {
        SL.slideG.visible = false;
        continue;
      }
      const k = smooth(clamp(u, 0, 1));
      SL.slideG.visible = k > 0.02;
      const F = vehicleFrame(SL.spec, t);
      const sillW = SL.slg.sillL.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
      SL.slideG.position.copy(sillW);
      SL.slideG.rotation.y = F.at.yaw;
      SL.slideG.scale.set(Math.max(0.05, k), Math.max(0.15, k), Math.max(0.3, k));
    }
  };

  return { group, apply };
}

/** Deterministic tire smoke bursts & floatplane water splash puffs on fixed-wing runway/water touchdown. */
export function aircraftTouchdownFx(vehicles, duration = 20, wind = [0.35, 0.05]) {
  const puffs = [];
  const waterPuffs = [];
  const timeline = [];
  const planes = (vehicles || []).filter(IS_FIXED_WING);
  if (!planes.length) return { puffs, waterPuffs, timeline };

  const rnd = makeRng(7713);
  for (const spec of planes) {
    const g = vehicleGeo(spec);
    if (!g?.plane) continue;
    const sc = vehicleScale(spec);
    const fev = fixedWingEvents(spec);
    for (const ld of fev.landings) {
      if (ld.tTouch < 0 || ld.tTouch > duration) continue;
      const F = vehicleFrame(spec, ld.tTouch);
      const isFloat = g.plane.hasFloats;
      const fwd = [Math.sin(ld.yaw), Math.cos(ld.yaw)];
      const contactOffsets = isFloat
        ? [[-0.95, 0.1, 0], [0.95, 0.1, 0]]
        : [
            g.plane.wheels?.wheel_l ? [g.plane.wheels.wheel_l.pivot[0], 0.06, g.plane.wheels.wheel_l.pivot[2]] : [-(g.plane.xMain || 2.1), 0.06, g.plane.zMain || 0],
            g.plane.wheels?.wheel_r ? [g.plane.wheels.wheel_r.pivot[0], 0.06, g.plane.wheels.wheel_r.pivot[2]] : [(g.plane.xMain || 2.1), 0.06, g.plane.zMain || 0],
          ];
      for (const lp of contactOffsets) {
        const wPos = new THREE.Vector3(lp[0], lp[1], lp[2]).multiplyScalar(sc).applyQuaternion(F.quat).add(F.pos);
        const nPuff = isFloat ? 14 : 18;
        for (let i = 0; i < nPuff; i++) {
          const dtP = rnd() * (isFloat ? 0.55 : 0.42);
          const sideSign = lp[0] < 0 ? -1 : 1;
          if (isFloat) {
            waterPuffs.push({
              ground: ld.y,
              t: ld.tTouch + dtP,
              life: 0.42 + rnd() * 0.35,
              p0: [wPos.x + (rnd() - 0.5) * 0.25, ld.y + 0.05, wPos.z + (rnd() - 0.5) * 0.35],
              v: [sideSign * (1.8 + rnd() * 2.4), 1.4 + rnd() * 2.0, -fwd[1] * ld.vTouch * 0.15 + (rnd() - 0.5) * 1.2],
              acc: [wind[0] * 0.3, -9.81 * 0.85, wind[1] * 0.3],
              drag: 0.9,
              s0: 0.14 + rnd() * 0.08,
              s1: 0.42 + rnd() * 0.22,
              alpha: 0.72,
              fadeIn: 0.02,
              color: [0.88, 0.96, 1.0],
              seed: rnd(),
            });
          } else {
            puffs.push({
              ground: ld.y,
              t: ld.tTouch + dtP,
              life: 0.65 + rnd() * 0.55,
              p0: [wPos.x + (rnd() - 0.5) * 0.28, ld.y + 0.08, wPos.z + (rnd() - 0.5) * 0.28],
              v: [
                -fwd[0] * clamp(ld.vTouch * 0.22, 1.8, 5.5) + sideSign * (0.6 + rnd() * 1.6),
                0.45 + rnd() * 0.85,
                -fwd[1] * clamp(ld.vTouch * 0.22, 1.8, 5.5) + (rnd() - 0.5) * 1.2,
              ],
              acc: [wind[0] * 0.5, 0.25, wind[1] * 0.5],
              drag: 2.1,
              s0: 0.36 + rnd() * 0.16,
              s1: 1.55 + rnd() * 0.75,
              alpha: 0.56,
              fadeIn: 0.02,
              color: [0.87, 0.88, 0.90],
              seed: rnd(),
            });
          }
        }
      }
      timeline.push({
        t: +ld.tTouch.toFixed(2),
        kind: isFloat ? "water_touchdown" : "touchdown",
        vehicle: spec.id,
        at: [+ld.x.toFixed(2), +ld.y.toFixed(2), +ld.z.toFixed(2)],
        speed: +ld.vTouch.toFixed(2),
      });
    }
  }
  return { puffs, waterPuffs, timeline };
}

/** Deterministic radial ground downwash dust puffs for fx-scene.js (`pools.dust`). */
export function aircraftDownwashFx(vehicles, duration = 20, wind = [0.35, 0.05]) {
  const puffs = [];
  const timeline = [];
  const helis = (vehicles || []).filter(IS_AIRCRAFT);
  if (!helis.length) return { puffs, timeline };

  const rnd = makeRng(6609);
  const dt = 0.14;
  let lastLog = -10;
  for (let t = 0; t <= duration; t += dt) {
    const wash = aircraftDownwashAt(helis, t);
    for (const w of wash) {
      const n = Math.max(2, Math.round(w.strength * 4));
      for (let i = 0; i < n; i++) {
        const ang = rnd() * Math.PI * 2;
        const r0 = w.rotorR * (0.28 + rnd() * 0.42);
        const spd = (4.2 + rnd() * 3.8) * w.strength;
        puffs.push({
          ground: w.groundY,
          t: t + rnd() * 0.05,
          life: 0.65 + rnd() * 0.65,
          p0: [w.x + Math.cos(ang) * r0, w.groundY + 0.08, w.z + Math.sin(ang) * r0],
          v: [Math.cos(ang) * spd, 0.35 + rnd() * 0.55, Math.sin(ang) * spd],
          acc: [wind[0] * 0.6, 0.12, wind[1] * 0.6],
          drag: 2.3,
          s0: 0.25 + 0.25 * w.strength,
          s1: 0.9 + 0.85 * w.strength,
          alpha: 0.28 * Math.min(1, w.strength),
          fadeIn: 0.05,
          color: [0.56, 0.52, 0.46],
          seed: rnd(),
        });
      }
      if (w.strength > 0.15 && t - lastLog >= 0.5) {
        lastLog = t;
        timeline.push({ t: +t.toFixed(2), kind: "downwash", vehicle: w.id, at: [w.x, w.groundY, w.z], power: +w.strength.toFixed(2) });
      }
    }
  }
  return { puffs, timeline };
}
