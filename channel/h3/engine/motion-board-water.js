// H3: Watercraft boarding & alighting planner (quays & piers -> small_boat / big_boat / cruise_ship).
// Stripped from motion copy by takeWatercraftBoards so car/bike logic in motion-board.js stays untouched.
import * as THREE from "../vendor/three.module.js";
import { vehicleGeo } from "./vehicle-geo.js";
import {
  IS_WATERCRAFT,
  vehicleFrame,
  vehicleLocalPoint,
  vehicleBox,
  vehicleScale,
  nearestBerth,
  setAutoJoint,
} from "./motion-vehicle.js";
import { WATERCRAFT_BOARD_TIMES } from "./clips/watercraft.js";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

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

/** Extract watercraft board / alight events from a character's motion spec copy. */
export function takeWatercraftBoards(m, vehicles) {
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
    if (IS_WATERCRAFT(vs)) {
      picked.push({ ...ev, vehicle: vid });
      activeV = ev.kind === "board" ? vid : null;
    } else if (ev.kind === "board") {
      activeV = vid;
    } else if (ev.kind === "alight" && !ev.vehicle) {
      activeV = null;
    }
  }
  if (!picked.length) return null;

  const pickedSet = new Set(picked.map((e) => `${e.kind}:${e.t}:${e.vehicle || ""}`));
  // Preserve order while removing picked entries from m.board / m.alight
  const dropPicked = (arr, kind) => {
    const out = [];
    let curV = null;
    const merged = [...boards, ...alights].sort((a, b) => a.t - b.t);
    const isWaterEv = new Set();
    for (const ev of merged) {
      const vid = ev.vehicle ?? (ev.kind === "alight" ? curV : null);
      const vs = vid ? vehicles.get(vid) : null;
      if (IS_WATERCRAFT(vs)) isWaterEv.add(ev);
      if (ev.kind === "board") curV = vid;
      else if (ev.kind === "alight") curV = null;
    }
    for (const e of arr || []) {
      const match = pickedSet.has(`${kind}:${e.t}:${e.vehicle || ""}`) || [...isWaterEv].some((x) => x.kind === kind && x.t === e.t && (e.vehicle == null || x.vehicle === e.vehicle));
      if (!match) out.push(e);
    }
    return out;
  };
  m.board = dropPicked(m.board, "board");
  m.alight = dropPicked(m.alight, "alight");
  return picked;
}

function boatSizeDip(vs) {
  const B = vehicleBox(vs), sc = vehicleScale(vs);
  const len = Math.max(2.0, (B.halfL + B.back) * sc);
  return clamp(4.0 / len, 0.08, 1.0);
}

/** Pick default riding clip for a watercraft based on model/variant & seat. */
function defaultRideClip(vs, g, seat, explicitThen) {
  if (explicitThen) return explicitThen;
  const v = (g.hull && g.hull.variant) || vs.variant || "rowboat";
  if (g.id === "big_boat" || g.id === "cruise_ship") {
    if (seat === "helm") return "boat_stand_helm";
    return seat && seat.startsWith("seat") ? "boat_sit_ride" : "boat_stand_deck";
  }
  if (seat === "seat_driver" || seat === "helm") {
    if (v === "rowboat" || v === "canoe" || v === "raft") return "boat_sit_row";
    return "boat_sit_helm";
  }
  return "boat_sit_ride";
}

/** Determine side (+1 port/+X, -1 starboard/-X), berth metadata, and boarding clip mode. */
function resolveSideAndMode(vs, g, ev, open) {
  const F = vehicleFrame(vs, ev.t), p = F.at;
  const B = vehicleBox(vs), sc = vehicleScale(vs);
  const nb = nearestBerth(vs._berths, p.x, p.z, B.halfW * sc + 10);

  let sgn = open?.sgn ?? 1;
  if (ev.side === "port" || ev.side === "left") sgn = 1;
  else if (ev.side === "starboard" || ev.side === "right") sgn = -1;
  else if (nb) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    const lx = (nb.edgePt[0] - p.x) * c - (nb.edgePt[1] - p.z) * s;
    sgn = lx >= 0 ? 1 : -1;
  }

  const dockY = ev.dockY ?? nb?.topY ?? open?.dockY ?? 0.32;
  const floorWorldY = F.pos.y + ((g.hull && g.hull.floorY) ?? 0) * sc;
  const dh = dockY - floorWorldY;

  let baseClip;
  if (g.id === "big_boat" || g.id === "cruise_ship") {
    baseClip = ev.kind === "board" ? "boat_board_deck" : "boat_alight_deck";
  } else if (dh > 0.9 || ev.how === "climb") {
    baseClip = ev.kind === "board" ? "boat_climb_in" : "boat_climb_out";
  } else {
    baseClip = ev.kind === "board" ? "boat_step_in" : "boat_step_out";
  }

  return { sgn, nb, dockY, dh, baseClip };
}

/** Expand watercraft boarding/alighting into segments, rides, reaches, and boat heel/dip keys. */
export function expandWatercraftBoards(m, id, vehicles, duration, events) {
  const warn = [];
  if (!events || !events.length) return warn;

  m.segs = [...(m.segs || [])];
  m.ride = [...(m.ride || [])];
  m.reach = [...(m.reach || [])];

  const dipKeys = new Map(); // vehicle -> [[t, m]]
  const rollKeys = new Map(); // vehicle -> [[t, deg]]
  const pushKey = (map, vs, keys) => {
    const arr = map.get(vs) || map.set(vs, []).get(vs);
    arr.push(...keys);
  };

  let open = null;

  for (const ev of events) {
    const vid = ev.vehicle ?? (open && open.vehicle);
    const vs = vehicles.get(vid);
    const g = vs && vehicleGeo(vs);
    if (!vs || !g || !g.hull) {
      warn.push(`[H3 motion] ${id}: watercraft ${ev.kind} at ${ev.t}s — missing model geometry for "${vid}"`);
      continue;
    }

    const { sgn, nb, dockY, baseClip } = resolveSideAndMode(vs, g, ev, open);
    const T = WATERCRAFT_BOARD_TIMES[baseClip];
    const rate = ev.rate ?? 1;
    const dur = T.dur / rate;
    const at = (u) => ev.t + u * dur;

    // Clips are authored for boat on actor's LEFT (boarding port side from facing bow); starboard uses `_m`.
    const clip = sgn > 0 ? baseClip : baseClip + "_m";
    const deckAnchor = g.id === "small_boat" ? (sgn > 0 ? "deck_l" : "deck_r") : (g.anchors.enter_side ? "enter_side" : "deck");
    const gunwalePoint = sgn > 0 ? "gunwale_l" : "gunwale_r";
    const seat = ev.seat ?? open?.seat ?? (g.anchors.seat_driver ? "seat_driver" : g.anchors.helm ? "helm" : deckAnchor);
    const hasSeat = !!(seat && seat !== deckAnchor && g.anchors[seat]);

    // Boat deck world position and dock standing point
    const deckL = vehicleLocalPoint(vs, deckAnchor, ev.t) || new THREE.Vector3(0, g.hull.floorY, g.hull.boardZ);
    const deckW = worldPos(vs, deckL, ev.t);
    const dockAnchorL = vehicleLocalPoint(vs, sgn > 0 ? "dock_port" : "dock_stbd", ev.t) || new THREE.Vector3(sgn * (g.hull.halfW + 0.65), 0, g.hull.boardZ);

    let dockXZ;
    if (ev.dockAt) {
      dockXZ = [ev.dockAt[0], ev.dockAt[ev.dockAt.length >= 3 ? 2 : 1]];
    } else if (nb) {
      // Stand 0.45 m onto the quay/pier back from the water edge
      const wn = nb.waterNormal || [0, 1];
      dockXZ = [nb.edgePt[0] - wn[0] * 0.45, nb.edgePt[1] - wn[1] * 0.45];
    } else {
      dockXZ = worldXZ(vs, dockAnchorL, ev.t);
    }

    const F = vehicleFrame(vs, ev.t);
    const sc = F.scale;
    // Offset of dock spot expressed in boat-local metres relative to deckAnchor
    const toLocalDelta = (wx, wy, wz) => {
      const d = new THREE.Vector3(wx, wy, wz).sub(deckW).applyQuaternion(F.quat.clone().invert()).divideScalar(sc);
      return [d.x, d.y, d.z];
    };
    const dockRel = toLocalDelta(dockXZ[0], dockY, dockXZ[1]);
    const faceBoatYaw = Math.atan2(deckW.x - dockXZ[0], deckW.z - dockXZ[1]);
    const inYaw = worldYaw(vs, ev.t, 0);
    const outYaw = Math.atan2(dockXZ[0] - deckW.x, dockXZ[1] - deckW.z);

    const kDip = boatSizeDip(vs);
    const dipAmp = +(0.11 * kDip).toFixed(3);
    const rollAmp = +(sgn * 6.0 * kDip).toFixed(2);

    const grabLimb = sgn > 0 ? "handL" : "handR"; // hand on the gunwale side facing bow (+Z)
    const braceLimb = sgn > 0 ? "handR" : "handL";

    if (ev.kind === "board") {
      if (open) warn.push(`[H3 motion] ${id}: boards "${vid}" at ${ev.t}s without alighting "${open.vehicle}" first`);

      const stepU0 = T.step ? T.step[0] : T.drop[0];
      const stepU1 = T.deck;
      const legStart = { u: 0 };
      const legBoard = {
        t0: ev.t,
        clip,
        rate,
        fade: 0.22,
        board: true,
        rootPlan: [
          legStart,
          { u: 0.1, yaw: faceBoatYaw, ease: "inOut" },
          { u: stepU0, pos: dockXZ, yaw: faceBoatYaw },
          { u: stepU1, pos: [deckW.x, deckW.z], yaw: inYaw, ease: "inOut" },
        ],
      };
      m.segs.push(legBoard);

      // Layer 0 ride: smooth vertical & horizontal carry from dock edge height down/across onto boat cockpit/deck floor
      const deckFade = Math.max(0.12, (stepU1 - stepU0) * dur * 0.45);
      const deckKeys = [
        { u: stepU0, pos: dockRel, yaw: faceBoatYaw - inYaw },
        { u: (stepU0 + stepU1) * 0.5, pos: [dockRel[0] * 0.45, Math.max(dockRel[1], 0.25) + 0.12, dockRel[2] * 0.45], yaw: (faceBoatYaw - inYaw) * 0.4 },
        { u: stepU1, pos: [0, 0, 0], yaw: 0 },
      ];
      const deckRide = {
        t0: at(stepU0),
        t1: hasSeat && T.sit ? at(T.sit[1]) : duration + 60,
        vehicle: vid,
        seat: deckAnchor,
        point: "root",
        layer: 0,
        sway: hasSeat ? 0 : 0.7,
        fade: deckFade,
        fadeOut: hasSeat ? 0.12 : 0,
        board: true,
        path: deckKeys.map((k) => ({ t: at(k.u), pos: k.pos, yaw: k.yaw })),
      };
      m.ride.push(deckRide);

      let activeRide = deckRide;
      if (hasSeat && T.sit) {
        const sitFade = Math.max(0.15, (T.sit[1] - T.sit[0]) * dur);
        const seatRide = {
          t0: at(T.sit[0]),
          t1: duration + 60,
          vehicle: vid,
          seat,
          point: "pelvis",
          offset: [0, 0.04, 0],
          layer: 1,
          sway: ev.sway ?? 1,
          fade: sitFade,
          fadeOut: 0,
          board: true,
          path: [
            { t: at(T.sit[0]), pos: [sgn * 0.14, 0.12, 0], yaw: 0 },
            { t: at(T.sit[1]), pos: [0, 0, 0], yaw: 0 },
          ],
        };
        m.ride.push(seatRide);
        activeRide = seatRide;
      }

      // Gunwale grab reach during step-over / climb
      const grabWin = T.grab || [0.08, 0.65];
      m.reach.push({
        t0: at(grabWin[0]),
        t1: at(grabWin[1]),
        limb: grabLimb,
        target: { vehicle: vid, point: gunwalePoint },
        fade: 0.16,
        fadeOut: 0.18,
        hand: "grip",
        board: true,
      });

      // Boat dip & heel toward boarding side when foot lands in boat
      const tStep = at(stepU1);
      pushKey(dipKeys, vs, [[at(stepU0), 0], [tStep, dipAmp], [tStep + 0.45, dipAmp * 0.45], [at(1), dipAmp * 0.28]]);
      pushKey(rollKeys, vs, [[at(stepU0), 0], [tStep, rollAmp], [tStep + 0.55, -rollAmp * 0.25], [tStep + 1.1, 0]]);

      // Post-boarding riding segment & helm/oar hand holds
      const thenClip = defaultRideClip(vs, g, seat, ev.then);
      const tRide0 = at(1) - 0.15;
      m.segs.push({ t0: tRide0, t1: duration + 60, clip: thenClip, fade: 0.25, board: true });

      const holds = [];
      if (thenClip === "boat_sit_row" && g.anchors.oar_l && g.anchors.oar_r) {
        holds.push(
          { t0: at(0.95), t1: duration + 60, limb: "handL", target: { vehicle: vid, point: "oar_grip_l" }, fade: 0.22, fadeOut: 0.18, hand: "grip", board: true },
          { t0: at(0.95), t1: duration + 60, limb: "handR", target: { vehicle: vid, point: "oar_grip_r" }, fade: 0.22, fadeOut: 0.18, hand: "grip", board: true }
        );
      } else if ((thenClip === "boat_sit_helm" || thenClip === "boat_stand_helm") && (g.anchors.helm || g.anchors.seat_driver)) {
        holds.push(
          { t0: at(0.95), t1: duration + 60, limb: "handL", target: { vehicle: vid, point: "helm_l" }, fade: 0.22, fadeOut: 0.18, hand: "grip", board: true },
          { t0: at(0.95), t1: duration + 60, limb: "handR", target: { vehicle: vid, point: "helm_r" }, fade: 0.22, fadeOut: 0.18, hand: "grip", board: true }
        );
      }
      m.reach.push(...holds);

      open = { vehicle: vid, sgn, dockY, seat, deckRide, ride: activeRide, holds, baseClip };
    } else {
      // ALIGHT
      if (!open) {
        warn.push(`[H3 motion] ${id}: alights at ${ev.t}s without an active watercraft board`);
      }

      if (open && open.holds) {
        for (const h of open.holds) h.t1 = Math.min(h.t1, ev.t + 0.12);
      }

      // Trim any auto riding clip right before alight starts
      const prevRideSeg = m.segs.findLast((s) => s.board && s.t1 > ev.t);
      if (prevRideSeg) prevRideSeg.t1 = ev.t;

      const sitWin = T.sit || [0.04, 0.38];
      const offU = T.deck;
      const stepEndU = T.step ? T.step[1] : T.drop ? T.drop[1] : 0.85;

      if (open && open.ride) {
        open.ride.t1 = at(sitWin[1]);
        open.ride.fadeOut = Math.max(0.14, (sitWin[1] - sitWin[0]) * dur);
      }
      if (open && open.deckRide && open.deckRide !== open.ride) {
        open.deckRide.t1 = at(sitWin[1]);
      }

      // Deck ride carrying actor out of cockpit/deck up to dock standing point
      const deckOutRide = {
        t0: ev.t + sitWin[0] * dur,
        t1: at(stepEndU),
        vehicle: vid,
        seat: deckAnchor,
        point: "root",
        layer: 0,
        sway: 0,
        fade: 0.15,
        fadeOut: Math.max(0.16, (1 - stepEndU) * dur * 0.5),
        board: true,
        path: [
          { t: at(sitWin[0]), pos: [0, 0, 0], yaw: 0 },
          { t: at(offU), pos: [0, 0, 0], yaw: outYaw - inYaw },
          { t: at(stepEndU), pos: dockRel, yaw: outYaw - inYaw },
        ],
      };
      m.ride.push(deckOutRide);

      m.segs.push({
        t0: ev.t,
        clip,
        rate,
        fade: 0.22,
        board: true,
        rootPlan: [
          { u: 0, pos: [deckW.x, deckW.z], yaw: inYaw },
          { u: offU, pos: [deckW.x, deckW.z], yaw: outYaw, ease: "inOut" },
          { u: stepEndU, pos: dockXZ, yaw: outYaw, ease: "inOut" },
          { u: 1, pos: dockXZ, yaw: outYaw },
        ],
      });

      const grabWin = T.grab || [0.35, 0.9];
      m.reach.push({
        t0: at(grabWin[0]),
        t1: at(grabWin[1]),
        limb: grabLimb,
        target: { vehicle: vid, point: gunwalePoint },
        fade: 0.16,
        fadeOut: 0.16,
        hand: "grip",
        board: true,
      });

      const tOff = at(offU);
      pushKey(dipKeys, vs, [[ev.t, dipAmp * 0.28], [tOff, dipAmp * 0.7], [at(stepEndU), 0]]);
      pushKey(rollKeys, vs, [[ev.t, 0], [tOff, rollAmp * 0.7], [at(stepEndU), -rollAmp * 0.2], [at(1), 0]]);

      open = null;
    }
  }

  for (const [vs, keys] of dipKeys) setAutoJoint(vs, "_boardDip", keys);
  for (const [vs, keys] of rollKeys) setAutoJoint(vs, "_boardRoll", keys);
  return warn;
}
