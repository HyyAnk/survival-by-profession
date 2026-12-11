// H3 Rail / Train boarding & alighting planner (platform <-> train doorway through sliding doors).
// Stripped from motion copy by takeRailBoards so car/bike/watercraft logic stays untouched.
import * as THREE from "../vendor/three.module.js";
import { vehicleGeo } from "./vehicle-geo.js";
import { IS_RAIL, vehicleFrame, vehicleLocalPoint, setAutoJoint } from "./motion-vehicle.js";
import { TRAIN_BOARD_TIMES } from "./clips/rail.js";

const worldXZ = (vs, local, t) => {
  const F = vehicleFrame(vs, t);
  const w = local.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
  return [w.x, w.z];
};

const worldPos = (vs, local, t) => {
  const F = vehicleFrame(vs, t);
  return local.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
};

const worldYaw = (vs, t, dy) => vehicleFrame(vs, t).at.yaw + dy;

/** Extract rail board / alight events from a character's motion spec copy. */
export function takeRailBoards(m, vehicles) {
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
    if (IS_RAIL(vs)) {
      picked.push({ ...ev, vehicle: vid });
      activeV = ev.kind === "board" ? vid : null;
    } else if (ev.kind === "board") {
      activeV = vid;
    } else if (ev.kind === "alight" && !ev.vehicle) {
      activeV = null;
    }
  }
  if (!picked.length) return null;

  const isRailEv = new Set();
  let curV = null;
  for (const ev of all) {
    const vid = ev.vehicle ?? (ev.kind === "alight" ? curV : null);
    const vs = vid ? vehicles.get(vid) : null;
    if (IS_RAIL(vs)) isRailEv.add(ev);
    if (ev.kind === "board") curV = vid;
    else if (ev.kind === "alight") curV = null;
  }
  const dropPicked = (arr, kind) =>
    (arr || []).filter(
      (e) => ![...isRailEv].some((x) => x.kind === kind && x.t === e.t && (e.vehicle == null || x.vehicle === e.vehicle))
    );
  m.board = dropPicked(m.board, "board");
  m.alight = dropPicked(m.alight, "alight");
  return picked;
}

function nearestPoleIndex(g, spotLocal) {
  const poles = g?.rail?.poles || [];
  if (!poles.length) return -1;
  let best = 0, bd = Infinity;
  for (let i = 0; i < poles.length; i++) {
    const d = Math.hypot(poles[i].x - spotLocal.x, poles[i].z - spotLocal.z);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Expand rail train boarding / alighting into segments, rides, reaches, and door keys (if unscheduled). */
export function expandRailBoards(m, id, vehicles, duration, events) {
  const warn = [];
  if (!events || !events.length) return warn;

  m.segs = [...(m.segs || [])];
  m.ride = [...(m.ride || [])];
  m.reach = [...(m.reach || [])];

  const doorWin = new Map();
  let open = null;

  for (const ev of events) {
    const vid = ev.vehicle ?? (open && open.vehicle);
    const vs = vehicles.get(vid);
    const g = vs && vehicleGeo(vs);
    if (!vs || !g || !g.rail) {
      warn.push(`[H3 motion] ${id}: rail ${ev.kind} at ${ev.t}s — missing train geometry for "${vid}"`);
      continue;
    }

    const doorTag = (ev.door || open?.door || "l1").replace(/^doors_/, "");
    const doorJoint = "doors_" + doorTag;
    const D = g.rail.doors[doorJoint] || Object.values(g.rail.doors)[0];
    if (!D) {
      warn.push(`[H3 motion] ${id}: rail ${ev.kind} at ${ev.t}s — train "${vid}" has no door "${doorJoint}"`);
      continue;
    }

    const s = D.side; // -1 left (-X), +1 right (+X)
    const baseClip = ev.kind === "board" ? "train_step_in" : "train_step_out";
    const T = TRAIN_BOARD_TIMES[baseClip];
    const rate = ev.rate ?? 1;
    const dur = T.dur / rate;
    const at = (u) => ev.t + u * dur;
    const clip = s < 0 ? baseClip : baseClip + "_m";

    const platL = vehicleLocalPoint(vs, "platform_" + doorTag, ev.t) || new THREE.Vector3(s * (g.halfW + 0.62), g.rail.floorY - 0.04, D.z);
    const thresholdL = vehicleLocalPoint(vs, "door_spot_" + doorTag, ev.t) || new THREE.Vector3(s * (g.halfW - 0.55), g.rail.floorY, D.z);

    // Optional cabin standing spot near a stanchion pole
    const poleIdx = ev.pole === false ? -1 : typeof ev.pole === "number" ? ev.pole : nearestPoleIndex(g, thresholdL);
    const poleL = poleIdx >= 0 ? g.rail.poles[poleIdx] : null;
    const standOffset = ev.spot
      ? [ev.spot[0] ?? 0, 0, ev.spot[1] ?? ev.spot[2] ?? 0]
      : poleL
        ? [poleL.x - thresholdL.x - 0.16 * s, 0, poleL.z - thresholdL.z - 0.24]
        : [-0.35 * s, 0, 0];

    const F = vehicleFrame(vs, ev.t);
    const platW = worldPos(vs, platL, ev.t);
    const threshW = worldPos(vs, thresholdL, ev.t);
    const inYaw = worldYaw(vs, ev.t, s < 0 ? Math.PI / 2 : -Math.PI / 2); // facing inward (+X from left, -X from right)
    const outYaw = inYaw + Math.PI;
    const rideYaw = ev.yaw ?? 0; // local yaw inside car (0 = facing +Z forward)

    const platRel = [platL.x - thresholdL.x, platL.y - thresholdL.y, platL.z - thresholdL.z];

    if (ev.kind === "board") {
      if (open) warn.push(`[H3 motion] ${id}: boards train "${vid}" at ${ev.t}s without alighting "${open.vehicle}" first`);

      const u0 = T.step[0], u1 = T.floor;
      m.segs.push({
        t0: ev.t,
        y: +platW.y.toFixed(3),
        clip,
        rate,
        fade: 0.2,
        board: true,
        rootPlan: [
          { u: 0 },
          { u: 0.12, yaw: inYaw, ease: "inOut" },
          { u: u0, pos: [platW.x, platW.z], yaw: inYaw },
          { u: u1, pos: [threshW.x, threshW.z], yaw: inYaw, ease: "inOut" },
          { u: 1, pos: [threshW.x, threshW.z], yaw: worldYaw(vs, ev.t, rideYaw), ease: "inOut" },
        ],
      });

      const ride = {
        t0: at(u0),
        t1: duration + 60,
        vehicle: vid,
        seat: "door_spot_" + doorTag,
        point: "root",
        sway: ev.sway ?? 1,
        fade: Math.max(0.14, (u1 - u0) * dur * 0.5),
        fadeOut: 0,
        board: true,
        path: [
          { t: at(u0), pos: platRel, yaw: (s < 0 ? Math.PI / 2 : -Math.PI / 2) },
          { t: at(u1), pos: [0, 0, 0], yaw: (s < 0 ? Math.PI / 2 : -Math.PI / 2) },
          { t: at(1), pos: standOffset, yaw: rideYaw },
        ],
      };
      m.ride.push(ride);

      const thenClip = ev.then || "train_stand_pole";
      m.segs.push({ t0: at(1) - 0.15, t1: duration + 60, clip: thenClip, fade: 0.28, board: true });

      const holds = [];
      if (poleIdx >= 0 && thenClip === "train_stand_pole") {
        const h = {
          t0: at(0.88),
          t1: duration + 60,
          limb: "handR",
          target: { vehicle: vid, point: `pole_${poleIdx}` },
          fade: 0.22,
          fadeOut: 0.2,
          hand: "grip",
          lean: 0.45,
          board: true,
        };
        m.reach.push(h);
        holds.push(h);
      }

      // Auto-open door if stage didn't define stops or doors schedule
      if (!vs.stops?.length && !vs.doors?.length && !(vs.joints && vs.joints[doorJoint])) {
        const key = `${vid}:${doorJoint}`;
        const cur = doorWin.get(key) || { vs, doorJoint, max: D.slide, t0: ev.t - 0.5, t1: at(u1) + 0.6 };
        cur.t0 = Math.min(cur.t0, ev.t - 0.5);
        cur.t1 = Math.max(cur.t1, at(u1) + 0.6);
        doorWin.set(key, cur);
      }

      open = { vehicle: vid, door: doorTag, ride, holds, standOffset, rideYaw };
    } else {
      if (!open) {
        warn.push(`[H3 motion] ${id}: alights train "${vid}" at ${ev.t}s without boarding first`);
      }
      if (open?.holds) for (const h of open.holds) h.t1 = Math.min(h.t1, ev.t + 0.12);
      const prevRideSeg = m.segs.findLast((sg) => sg.board && sg.t1 > ev.t);
      if (prevRideSeg) prevRideSeg.t1 = ev.t;

      const uFloor = T.floor, uEnd = T.step[1];
      if (open?.ride) {
        open.ride.t1 = at(uEnd);
        open.ride.fadeOut = Math.max(0.14, (1 - uEnd) * dur * 0.6);
        open.ride.path.push(
          { t: ev.t, pos: open.standOffset, yaw: open.rideYaw },
          { t: at(uFloor), pos: [0, 0, 0], yaw: (s < 0 ? -Math.PI / 2 : Math.PI / 2) },
          { t: at(uEnd), pos: platRel, yaw: (s < 0 ? -Math.PI / 2 : Math.PI / 2) }
        );
      }

      m.segs.push({
        t0: ev.t,
        y: +platW.y.toFixed(3),
        clip,
        rate,
        fade: 0.2,
        board: true,
        rootPlan: [
          { u: 0, pos: [threshW.x, threshW.z], yaw: worldYaw(vs, ev.t, open?.rideYaw ?? 0) },
          { u: uFloor, pos: [threshW.x, threshW.z], yaw: outYaw, ease: "inOut" },
          { u: uEnd, pos: [platW.x, platW.z], yaw: outYaw, ease: "inOut" },
          { u: 1, pos: [platW.x, platW.z], yaw: outYaw },
        ],
      });

      if (!vs.stops?.length && !vs.doors?.length && !(vs.joints && vs.joints[doorJoint])) {
        const key = `${vid}:${doorJoint}`;
        const cur = doorWin.get(key) || { vs, doorJoint, max: D.slide, t0: ev.t - 0.5, t1: at(uEnd) + 0.6 };
        cur.t0 = Math.min(cur.t0, ev.t - 0.5);
        cur.t1 = Math.max(cur.t1, at(uEnd) + 0.6);
        doorWin.set(key, cur);
      }
      open = null;
    }
    void F;
  }

  for (const w of doorWin.values()) {
    setAutoJoint(w.vs, w.doorJoint, [
      [Math.max(0, w.t0 - 0.6), 0],
      [Math.max(0, w.t0), w.max, "smooth"],
      [w.t1, w.max],
      [w.t1 + 0.7, 0, "smooth"],
    ]);
  }
  return warn;
}
