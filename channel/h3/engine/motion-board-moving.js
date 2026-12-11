// H3 motion core — wave 6e (2026-12-10, moves roadmap rows 48–49 + the bus aisle of row 40): the dead at a car, and
// getting onto / off a MOVING vehicle. Expanded like the boards of motion-board.js (into the motion copy
// compileSceneTracks works on, never the scene JSON), from the same lists, so a stage that uses none of it is untouched:
//
//   the dead   board: [{ t, vehicle, how: "slap",     window: "fl", t1, at: <actor in the seat> }]
//                at a side window: a step in, square to the door, palms slapping the pane in turn, the face pressed at
//                it (z_glass_in -> z_car_glass_slap, the slaps = reaches onto the glass), until t1; `at` = who it looks at
//              board: [{ t, vehicle, how: "reach_in", window: "fl", t1, at: <actor> }]
//                the same through an OPEN window (no pane: a wrecked / burnt car, `vehicle-glass.js`): bent in over the
//                sill, both arms in, clawing at `at` (z_window_in -> z_car_reach_in, the claws = reaches onto its body).
//                With a pane there it slaps it instead (a warning).
//              board: [{ t, vehicle, how: "bonnet", off, land: "back", getup: false }]
//                from in front of the nose up onto the bonnet, crawls to the windscreen (z_bonnet_climb), claws at it
//                (z_bonnet_claw) — the vehicle may drive off with it; at `off` (the stage brakes or swerves there) it
//                keeps the speed it had: it slides off the bonnet and falls (z_fall_air -> z_land_back / _front)
//              board: [{ t, vehicle, how: "drag_out", door: "fl", who: <the one in the seat>, dist: 2.4 }]
//                at an OPEN side door: grabs the one in the seat by the collar, hauls it out, drags it back (z_drag_out;
//                the one in the seat: `alight: [{ t, how: "dragged", by: <the dead> }]` — the same t)
//   the living board: [{ t, vehicle, onto: "bed", how: "jump" }]      a runner at the dropped tailgate of a moving pickup
//                (a walk / run `to: { vehicle, point: "tail_board" }` brings it there at t): hands on the bed, up onto it,
//                two steps to the cab, the hands on its roof (bed_jump_on, then stand_ride)
//              board: [{ t, vehicle, onto: "bed", how: "pulled", by: <rider> }]   the same, pulled in by the wrist
//                (bed_hauled_in); the rider in the bed: board: [{ t: <t - HAUL_LEAD>, how: "haul", who: <runner> }]
//                (haul_in: back to the tailgate, kneels, a hand out, heaves, back to its spot)
//              alight: [{ t, how: "jump", side: "left" | "right" }]   off the bed of a moving pickup over its side rail:
//                a release with the vehicle's speed, a flight under gravity, a landing roll along the way it was going,
//                up (bed_jump_off -> land_roll / land_roll_m)
//              board: [{ t, vehicle, onto: "aisle", spot: z, pole: true }]   standing in a bus aisle (`spot` = metres
//                behind `aisle_front`), the right hand on the nearest grab pole (stand_ride_pole)
// The glass, the windscreen, the bonnet and the poles come from the model (vehicle-glass.js, `geo.glass`).
import * as THREE from "../vendor/three.module.js";
import { vehicleGeo } from "./vehicle-geo.js";
import { vehicleFrame, vehicleLocalPoint, vehicleAt, setAutoJoint } from "./motion-vehicle.js";
import { windowX, hoodY } from "./vehicle-glass.js";
import { getClip } from "./motion.js";
import { DRAG_TIMES, BONNET_TIMES, JUMP_ON_TIMES, HAUL_TIMES, JUMP_OFF_TIMES } from "./clips/at-vehicle.js";

const V3 = THREE.Vector3;
const G = 9.81;
const STEP_IN = 0.6; // z_glass_in / z_window_in
/** The runner's `pulled` t = the hauler's `haul` t + this (the hauler's hand reaches down as the runner's comes up). */
export const HAUL_LEAD = HAUL_TIMES.grip[0] * HAUL_TIMES.dur;
const MINE_BOARD = new Set(["slap", "reach_in", "bonnet", "drag_out", "jump", "pulled", "haul"]);
const MINE_ALIGHT = new Set(["dragged", "jump"]);

/** Take this wave's events out of the motion copy's board / alight lists (so motion-board.js never sees them). */
export function takeMoving(m) {
  const isB = (e) => MINE_BOARD.has(e.how) || e.onto === "aisle";
  const isA = (e) => MINE_ALIGHT.has(e.how);
  const b = (m.board || []).filter(isB), a = (m.alight || []).filter(isA);
  if (!b.length && !a.length) return null;
  m.board = (m.board || []).filter((e) => !isB(e));
  m.alight = (m.alight || []).filter((e) => !isA(e));
  return [...b.map((e) => ({ ...e, kind: "board" })), ...a.map((e) => ({ ...e, kind: "alight" }))].sort((x, y) => x.t - y.t);
}

// --- the vehicle's frame ---------------------------------------------------------------------------------------------
const toW = (vs, local, t) => {
  const F = vehicleFrame(vs, t);
  return local.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
};
const toL = (vs, world, t) => {
  const F = vehicleFrame(vs, t);
  return world.clone().sub(F.pos).applyQuaternion(F.quat.clone().invert()).divideScalar(F.scale);
};
const wxz = (vs, local, t) => { const p = toW(vs, local, t); return [p.x, p.z]; };
const wYaw = (vs, t, yawLocal) => vehicleFrame(vs, t).at.yaw + yawLocal;
/** The vehicle's world velocity at t (finite difference of its path). */
function velW(vs, t) {
  const h = 0.02, t0 = Math.max(0, t - h), a = vehicleAt(vs, t0), b = vehicleAt(vs, t + h), dt = t + h - t0;
  return new V3((b.x - a.x) / dt, 0, (b.z - a.z) / dt);
}
/** A model point as a vehicle point name, relative to `anchor` ("anchor+dx,dy,dz"). */
const ptName = (vs, anchor, p, t) => {
  const a = vehicleLocalPoint(vs, anchor, t);
  const f = (v) => (Math.abs(v) < 5e-4 ? "0" : v.toFixed(3));
  return `${anchor}+${f(p.x - a.x)},${f(p.y - a.y)},${f(p.z - a.z)}`;
};
const anchorOf = (g) => (g.anchors.seat_driver ? "seat_driver" : Object.keys(g.anchors)[0]);

/**
 * Expand this wave's events of one actor (mutates `m`). `addDoor` = motion-board's door-key collector when it runs (else
 * the keys go straight to the vehicle). Returns the warnings.
 */
export function expandMoving(m, id, vehicles, duration, mine, addDoor = null) {
  const warn = [];
  m.segs = [...(m.segs || [])];
  m.ride = [...(m.ride || [])];
  m.reach = [...(m.reach || [])];
  m.look = [...(m.look || [])];
  const doors = new Map();
  const door = addDoor || ((vs, joint, keys) => {
    const d = doors.get(vs) || doors.set(vs, {}).get(vs);
    (d[joint] = d[joint] || []).push(...keys);
  });
  let lastV = null;
  for (const ev of mine) {
    const vid = ev.vehicle ?? lastV ?? openRide(m, duration)?.vehicle;
    const vs = vehicles.get(vid);
    const g = vs && vehicleGeo(vs);
    if (!g) { warn.push(`[H3 motion] ${id}: ${ev.how || ev.onto} at ${ev.t}s — no vehicle "${vid}"`); continue; }
    lastV = vid;
    const ctx = { m, id, ev, vid, vs, g, duration, warn, door };
    if (ev.kind === "board" && ev.onto === "aisle") aisle(ctx);
    else if (ev.how === "slap" || ev.how === "reach_in") atWindow(ctx);
    else if (ev.how === "bonnet") bonnet(ctx);
    else if (ev.how === "drag_out") dragOut(ctx);
    else if (ev.how === "dragged") dragged(ctx);
    else if (ev.how === "jump" && ev.kind === "board") jumpOn(ctx);
    else if (ev.how === "pulled") jumpOn(ctx);
    else if (ev.how === "haul") haul(ctx);
    else if (ev.how === "jump") jumpOff(ctx);
  }
  for (const [vs, joints] of doors) for (const [j, keys] of Object.entries(joints)) if (!(vs.joints && vs.joints[j])) setAutoJoint(vs, j, keys.slice().sort((a, b) => a[0] - b[0]));
  return warn;
}

/** The ride the actor is on at the end (a board's persistent ride), or null. */
function openRide(m, duration, vid = null) {
  const r = (m.ride || []).filter((e) => e.t1 > duration && (vid == null || e.vehicle === vid));
  return r.length ? r[r.length - 1] : null;
}
/** Cut every hold onto the vehicle (rail, roof, wheel) still on at t. */
function cutHolds(m, vid, t, fadeOut = 0.12) {
  const cut = [];
  m.reach = m.reach.map((r) => {
    if (!(r.target && r.target.vehicle === vid && r.t0 <= t && r.t1 > t)) return r;
    cut.push({ ...r });
    return { ...r, t1: t + fadeOut, fadeOut };
  });
  return cut;
}
/** The open ride, as this motion copy's own object (a stage's ride entry is never changed). */
function own(m, R) {
  if (!R) return R;
  const i = m.ride.indexOf(R), c = { ...R, path: R.path ? R.path.slice() : R.path };
  if (i >= 0) m.ride[i] = c;
  return c;
}
/** The world flight of a body let go at t0 at `p0` with velocity `v0` (world), sampled until it is on the ground. */
function flight(p0, v0, ground, dt = 1 / 30) {
  const out = [];
  for (let s = 0; s < 4; s += dt) {
    const y = p0.y + v0.y * s - 0.5 * G * s * s;
    if (y <= ground && s > 0) {
      const s1 = s - dt + (out.length ? (out[out.length - 1].y - ground) / (out[out.length - 1].y - y) : 0) * dt;
      out.push({ s: s1, p: new V3(p0.x + v0.x * s1, ground, p0.z + v0.z * s1) });
      return out;
    }
    out.push({ s, p: new V3(p0.x + v0.x * s, y, p0.z + v0.z * s), y });
  }
  return out;
}
/** A skid on the ground from `p` at speed `v` (world xz) slowing at `a`: rootPlan keys over the clip (u of `dur`). */
function skidPlan(p, v, a, dur, yaw, t0u = 0) {
  const sp = Math.hypot(v.x, v.z), T = sp / a, keys = [{ u: t0u, pos: [p.x, p.z], yaw }];
  if (sp < 0.05) return keys;
  const dx = v.x / sp, dz = v.z / sp;
  for (let s = 0.1; s < T + 0.1; s += 0.1) {
    const k = Math.min(s, T), d = sp * k - 0.5 * a * k * k;
    keys.push({ u: Math.min(1, t0u + k / dur), pos: [p.x + dx * d, p.z + dz * d] });
  }
  return keys;
}

// ---------------------------------------------------------------------------------------------------------------------
// The dead at a side window: slap the pane / reach in through the open window
// ---------------------------------------------------------------------------------------------------------------------
function atWindow({ m, id, ev, vid, vs, g, warn }) {
  const wn = "door_" + (ev.window || "fl"), W = g.glass && g.glass.windows[wn];
  if (!W) { warn.push(`[H3 motion] ${id}: ${ev.how} at ${ev.t}s — "${vid}" has no window "${wn}"`); return; }
  let how = ev.how;
  if (how === "reach_in" && W.glass && !ev.broken) {
    warn.push(`[H3 motion] ${id}: reach_in at ${ev.t}s — the "${wn}" window of "${vid}" has its pane (not wrecked / burnt): slaps it instead`);
    how = "slap";
  }
  const clip = getClip(how === "slap" ? "z_car_glass_slap" : "z_car_reach_in");
  const s = W.side, t = ev.t, sc = vehicleFrame(vs, t).scale;
  // the spot: square to the pane, `glass.z` / `window.z` out from it, level with the middle of the window (a little
  // toward its front, where the one in the seat sits)
  const seat = g.anchors[ev.seat || "seat_driver"];
  const zc = ev.along != null ? W.z0 + (W.z1 - W.z0) * ev.along : Math.min(W.z1 - 0.2, Math.max(W.z0 + 0.2, seat ? seat.pos[2] + 0.1 : (W.z0 + W.z1) / 2));
  const out = (how === "slap" ? clip.glass.z : clip.window.z) / sc;
  const spotL = new V3(W.xBot + s * out, 0, zc);
  const yaw = wYaw(vs, t, (-s * Math.PI) / 2);
  const t1 = Math.max(t + STEP_IN + clip.dur, ev.t1 ?? t + 4);
  m.segs.push({ t0: t, clip: how === "slap" ? "z_glass_in" : "z_window_in", fade: 0.15, board: true, rootPlan: [{ u: 0 }, { u: 0.85, pos: wxz(vs, spotL, t), yaw, ease: "inOut" }, { u: 1, pos: wxz(vs, spotL, t), yaw }] });
  const t0 = t + STEP_IN;
  m.segs.push({ t0, clip: clip.name, fade: 0.12, board: true });
  if (ev.at) m.look.push({ t0, t1, target: { actor: ev.at, point: "head" }, weight: 0.6, fade: 0.3 });
  const anchor = anchorOf(g), dur = clip.dur;
  // (+z of the figure's left hand: facing the car from its left side (s > 0) the figure's left is the vehicle's front)
  const zOf = { L: zc + s * 0.19, R: zc - s * 0.19 };
  if (how === "slap") {
    const hr = 0.052 / sc, yMid = Math.min(W.yTop - 0.1, Math.max(W.yBot + 0.12, 1.24 / sc));
    for (let k = 0; t0 + k * dur < t1; k++) {
      for (const side of ["R", "L"]) for (const u of clip.slap[side]) {
        const th = t0 + (k + u) * dur;
        if (th > t1 - 0.1) continue;
        const y = yMid + (side === "R" ? -0.03 : 0.04) / sc + ((k % 2) * 0.05) / sc;
        const p = new V3(windowX(W, y) + s * hr, y, zOf[side] + (((k * 7) % 3) - 1) * 0.04);
        m.reach.push({ t0: th - 0.07, t1: th + clip.slap.hold * dur, limb: "hand" + side, target: { vehicle: vid, point: ptName(vs, anchor, p, t) }, fade: 0.07, fadeOut: 0.12, hand: "spread", surface: 0, lean: 0, board: true });
      }
    }
  } else {
    // the claws: onto the near shoulder / the neck / the chest of the one in the seat, in turn
    const targets = s > 0 ? ["shoulderL", "neck"] : ["shoulderR", "neck"];
    for (let k = 0; t0 + k * dur < t1; k++) {
      for (const side of ["L", "R"]) for (const u of clip.claw[side]) {
        const th = t0 + (k + u) * dur;
        if (th > t1 - 0.15 || !ev.at) continue;
        m.reach.push({ t0: th - 0.12, t1: th + clip.claw.hold * dur, limb: "hand" + side, target: { actor: ev.at, point: targets[(k + (side === "L" ? 0 : 1)) % 2] }, fade: 0.14, fadeOut: 0.16, hand: "claw", lean: 0, weight: 0.9, board: true });
      }
    }
  }
  if (ev.then) m.segs.push({ t0: t1, clip: ev.then, fade: 0.3, board: true });
}

// ---------------------------------------------------------------------------------------------------------------------
// Onto the bonnet, at the windscreen, thrown off by a brake / a swerve
// ---------------------------------------------------------------------------------------------------------------------
function bonnet({ m, id, ev, vid, vs, g, duration, warn }) {
  const H = g.glass && g.glass.hood, WS = g.glass && g.glass.windscreen;
  if (!H || !WS) { warn.push(`[H3 motion] ${id}: bonnet at ${ev.t}s — "${vid}" has no bonnet / windscreen (a car / pickup?)`); return; }
  const B = BONNET_TIMES, t = ev.t, dur = B.dur, at = (u) => t + u * dur, sc = vehicleFrame(vs, t).scale;
  const anchor = anchorOf(g), A = vehicleLocalPoint(vs, anchor, t);
  const rel = (x, y, z) => [x - A.x, y - A.y, z - A.z];
  const claw = getClip("z_bonnet_claw");
  // where the knees go: the head (claw.screen.head ahead / up of the root, figure metres) a hair off the windscreen
  const hz = claw.screen.head[0] / sc, hy = claw.screen.head[1] / sc, headR = 0.226 / sc;
  const dist = (zk) => (zk - hz - WS.zBot) * WS.n[2] + (hoodY(H, zk) + hy - WS.yBot) * WS.n[1];
  let lo = H.z0, hi = H.z1;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (dist(mid) < headR + 0.045 / sc) lo = mid; else hi = mid; }
  const zk = hi;
  // (facing the windscreen = facing the vehicle's back: local yaw π)
  const yIn = Math.PI, noseL = new V3(0, 0, H.z1 + 0.42), nose = wxz(vs, noseL, t);
  const g0 = -0.035 / sc, top = hoodY(H, H.z1 - 0.1);
  m.segs.push({ t0: t, clip: "z_bonnet_climb", fade: 0.2, board: true, rootPlan: [{ u: 0 }, { u: 0.1, pos: nose, yaw: wYaw(vs, t, yIn), ease: "inOut" }, { u: 1, pos: nose }] });
  const keys = [
    { u: B.ride[0], pos: rel(0, g0, noseL.z) }, { u: B.ground, pos: rel(0, g0, noseL.z) },
    { u: B.hop, pos: rel(0, top * 0.6, H.z1 + 0.2) }, { u: B.knee, pos: rel(0, top + 0.06 / sc, H.z1 - 0.1) },
    { u: B.kneel, pos: rel(0, hoodY(H, H.z1 - 0.2) + 0.03 / sc, H.z1 - 0.2) },
    { u: B.crawl, pos: rel(0, hoodY(H, (H.z1 - 0.2 + zk) / 2) + 0.05 / sc, (H.z1 - 0.2 + zk) / 2) },
    { u: B.at, pos: rel(0, hoodY(H, zk) + 0.01 / sc, zk) },
  ].map((k) => ({ t: at(k.u), pos: k.pos, yaw: yIn, lead: 0 }));
  const ride = { t0: at(B.ride[0]), t1: duration + 60, vehicle: vid, seat: anchor, point: "root", offset: [0, 0, 0], path: keys, fade: (B.ride[1] - B.ride[0]) * dur, fadeOut: 0, sway: 0.6, board: true, layer: 0 };
  m.ride.push(ride);
  // the hands slam on the bonnet in front of the nose, then the claws at the windscreen
  const hr = 0.052 / sc;
  for (const [limb, x] of [["handL", -0.22], ["handR", 0.22]]) {
    const z = H.z1 - 0.18;
    m.reach.push({ t0: at(B.hands[0]), t1: at(B.hands[1]), limb, target: { vehicle: vid, point: ptName(vs, anchor, new V3(x, hoodY(H, z) + hr, z), t) }, fade: 0.03 * dur, fadeOut: 0.03 * dur, hand: "spread", surface: 0, board: true });
  }
  // (then crawling up it: the palms on the bonnet ahead of the shoulders, three placings — where the body is then)
  const rootZ = (u) => {
    const ks = keys, tt = at(u);
    let i = 1;
    while (i < ks.length - 1 && ks[i].t < tt) i++;
    const a = ks[i - 1], b = ks[i], k = Math.min(1, Math.max(0, (tt - a.t) / (b.t - a.t || 1)));
    return A.z + a.pos[2] + (b.pos[2] - a.pos[2]) * k;
  };
  for (const [u0, u1, uz] of [[B.hands[1] - 0.02, 0.53, 0.42], [0.51, 0.71, 0.56], [0.69, 0.82, 0.74]]) {
    const zz = Math.max(rootZ(uz) - 0.42 / sc, WS.zBot + 0.06);
    for (const [limb, x] of [["handL", -0.2], ["handR", 0.2]]) m.reach.push({ t0: at(u0), t1: at(u1), limb, target: { vehicle: vid, point: ptName(vs, anchor, new V3(x, hoodY(H, zz) + hr, zz), t) }, fade: 0.04 * dur, fadeOut: 0.04 * dur, hand: "spread", surface: 0, board: true });
  }
  const tc = at(1), off = ev.off ?? duration + 60;
  m.segs.push({ t0: tc, clip: "z_bonnet_claw", fade: 0.25, board: true });
  const yH = hoodY(H, zk) + hy - 0.36 / sc; // (beside and below the face: the pane slopes toward the body down there)
  const wsP = (x, y) => { const zz = WS.zBot + ((y - WS.yBot) * (WS.zTop - WS.zBot)) / (WS.yTop - WS.yBot); return new V3(x, y + WS.n[1] * hr, zz + WS.n[2] * hr); };
  for (let k = 0; tc + k * claw.dur < off; k++) {
    for (const side of ["R", "L"]) for (const u of claw.slap[side]) {
      const th = tc + (k + u) * claw.dur;
      if (th > off - 0.1) continue;
      // (it faces the vehicle's back: its left hand is on the vehicle's −x side)
      const x = (side === "L" ? -0.24 : 0.24) + ((k % 3) - 1) * 0.03;
      m.reach.push({ t0: th - 0.1, t1: th + claw.slap.hold * claw.dur, limb: "hand" + side, target: { vehicle: vid, point: ptName(vs, anchor, wsP(x, yH + ((k % 2) * 0.06 - 0.02) / sc), t) }, fade: 0.1, fadeOut: 0.12, hand: "spread", surface: 0, lean: 0.5, board: true });
    }
  }
  if (off > duration) return;
  // thrown: from `off` the body keeps the velocity it had; on the bonnet it slides (the bonnet under it), past its edge it
  // falls. Its path in the vehicle's frame goes into the ride; on the ground it is its own (z_land_back + a skid).
  const F0 = vehicleFrame(vs, off), Lk = vehicleLocalPoint(vs, anchor, off).add(new V3(...keys[keys.length - 1].pos));
  const p0 = toW(vs, Lk, off), v0 = velW(vs, off);
  const yaw0 = wYaw(vs, off, yIn), ground = F0.pos.y;
  const path = [];
  let fallFrom = null, land = null;
  for (let s = 0; s < 4; s += 1 / 30) {
    const tt = off + s, ph = new V3(p0.x + v0.x * s, 0, p0.z + v0.z * s);
    const L = toL(vs, new V3(ph.x, vehicleFrame(vs, tt).pos.y, ph.z), tt);
    const onHood = !fallFrom && Math.abs(L.x) < H.halfW && L.z > H.z0 - 0.3 && L.z < H.z1 + 0.05;
    let yw;
    // (z_fall_air holds the pelvis higher over the root than the crawl: the root goes that much under the surface, the
    //  bent feet still over it)
    if (onHood) yw = toW(vs, new V3(L.x, hoodY(H, Math.min(L.z, H.z1)), L.z), tt).y - DROP * Math.min(1, s / 0.3);
    else {
      if (!fallFrom) fallFrom = { s, y: path.length ? path[path.length - 1].y : p0.y };
      const tau = s - fallFrom.s;
      yw = fallFrom.y - 0.5 * G * tau * tau;
      if (yw <= ground) {
        land = { s, p: new V3(ph.x, ground, ph.z) };
        path.push({ s, y: ground, L: toL(vs, land.p, tt), yaw: yaw0 - vehicleFrame(vs, tt).at.yaw });
        break;
      }
    }
    path.push({ s, y: yw, L: toL(vs, new V3(ph.x, yw, ph.z), tt), yaw: yaw0 - vehicleFrame(vs, tt).at.yaw });
  }
  if (!land) { warn.push(`[H3 motion] ${id}: bonnet at ${ev.t}s — at off (${off}s) "${vid}" does not throw it (brake harder / swerve): it stays on`); return; }
  ride.t1 = off - 1e-3;
  ride.fadeOut = 0;
  const tl = off + land.s;
  m.ride.push({ t0: off, t1: tl, vehicle: vid, seat: anchor, point: "root", offset: [0, 0, 0], path: path.map((k) => ({ t: off + k.s, pos: [k.L.x - Lk.x + keys[keys.length - 1].pos[0], k.L.y - Lk.y + keys[keys.length - 1].pos[1], k.L.z - Lk.z + keys[keys.length - 1].pos[2]], yaw: k.yaw, lead: 0 })), fade: 0, fadeOut: 0, sway: 0, board: true, layer: 0 });
  m.reach = m.reach.map((r) => (r.board && r.limb.startsWith("hand") && r.t0 < off && r.t1 > off && r.target.vehicle === vid ? { ...r, t1: off + 0.06, fadeOut: 0.06 } : r));
  m.reach = m.reach.filter((r) => !(r.board && r.t0 >= off && r.target && r.target.vehicle === vid));
  m.segs = m.segs.filter((x) => !(x.t0 > off - 1e-6 && x.board));
  m.segs.push({ t0: off, clip: "z_fall_air", fade: 0.3, board: true });
  // (it faces the windscreen and goes the way the nose points: onto its back; a swerve that throws it forward: its front)
  const fwd = new V3(Math.sin(yaw0), 0, Math.cos(yaw0)), back = v0.dot(fwd) < 0;
  const clip = ev.land ? "z_land_" + ev.land : back ? "z_land_back" : "z_land_front";
  m.segs.push({ t0: tl, clip, fade: 0.08, impact: true, board: true, rootPlan: skidPlan(land.p, v0, 5.5, getClip(clip).dur, yaw0) });
  if (ev.getup && tl + 2 < duration) m.segs.push({ t0: tl + 1.6, clip: clip === "z_land_back" ? "z_getup_back" : "z_getup_front", fade: 0.3, board: true });
}

// ---------------------------------------------------------------------------------------------------------------------
// Dragged out of the seat by the collar
// ---------------------------------------------------------------------------------------------------------------------
// (the shared plan of the two: the door's spot, the way back from it, where the body lies)
const DRAG_GAP = 0.82; // (the one dragged: its plan's spots on the ground — only their travel counts, it lies where the seat ride left it)
const DRAG_BACK = 1.0; // the dead's root this far back from the door's spot when the body is down (its collar under the hands)
const DROP = 0.2; // (bonnet: the root this far under the surface while it slides off — z_fall_air holds the pelvis higher)
function dragPlan(vs, g, doorId, t, dist) {
  const D = g.doors && g.doors["door_" + doorId];
  if (!D) return null;
  const s = D.side, sc = vehicleFrame(vs, t).scale;
  const anchor = g.anchors["seat_" + (doorId === "fl" ? "driver" : doorId === "fr" ? "front" : doorId === "rl" ? "rear_l" : "rear_r")] ? "seat_" + (doorId === "fl" ? "driver" : doorId === "fr" ? "front" : doorId === "rl" ? "rear_l" : "rear_r") : "seat_driver";
  const seat = vehicleLocalPoint(vs, anchor, t);
  const outX = D.outerX + s * 0.42 / sc, z = seat.z + 0.05;
  const yaw = wYaw(vs, t, (-s * Math.PI) / 2); // facing the car
  const away = new V3(s, 0, 0); // local
  const spot = new V3(outX, 0, z);
  const far = spot.clone().addScaledVector(away, dist / sc);
  return { D, s, sc, anchor, seat, spot, far, yaw, outW: wxz(vs, spot, t), farW: wxz(vs, far, t), dirW: (() => { const a = toW(vs, spot, t), b = toW(vs, far, t); return b.sub(a).setY(0).normalize(); })() };
}
function dragOut({ m, id, ev, vid, vs, g, warn }) {
  const T = DRAG_TIMES, t = ev.t, dur = T.dur, at = (u) => t + u * dur;
  const P = dragPlan(vs, g, ev.door || "fl", t, ev.dist ?? 2.4);
  if (!P) { warn.push(`[H3 motion] ${id}: drag_out at ${t}s — "${vid}" has no door "${ev.door || "fl"}"`); return; }
  // the haul: two steps back as the body comes over the sill (to the drop), then the drag, backward
  const dropW = [P.outW[0] + P.dirW.x * DRAG_BACK, P.outW[1] + P.dirW.z * DRAG_BACK];
  const farW = [P.farW[0] + P.dirW.x * (DRAG_BACK - 0.75), P.farW[1] + P.dirW.z * (DRAG_BACK - 0.75)];
  m.segs.push({ t0: t, clip: "z_drag_out", fade: 0.15, board: true, rootPlan: [
    // (the walk back at an even pace — the clip's steps are keyed against it: DRAG_WALK)
    { u: 0 }, { u: 0.08, pos: P.outW, yaw: P.yaw, ease: "inOut" }, { u: 0.44, pos: P.outW },
    { u: 0.61, pos: dropW }, { u: T.drag[0], pos: dropW }, { u: 1, pos: farW },
  ] });
  if (ev.who) {
    // (the front of the collar: in the other one's own frame — it faces forward in the seat, then the car as it lies)
    for (const [limb, off] of [["handL", [0.09, -0.02, 0.11]], ["handR", [-0.09, -0.02, 0.11]]]) m.reach.push({ t0: at(T.grab[0]), t1: at(1) + (ev.hold ?? 0.4), limb, target: { actor: ev.who, point: "neck", offset: off }, fade: (T.grab[1] - T.grab[0]) * dur * 0.6, fadeOut: 0.35, hand: "grip", lean: 0.4, board: true });
    m.look.push({ t0: t, t1: at(1), target: { actor: ev.who, point: "head" }, weight: 0.5, fade: 0.3 });
  }
}
function dragged({ m, id, ev, vid, vs, g, warn, door }) {
  const T = DRAG_TIMES, t = ev.t, dur = T.dur, at = (u) => t + u * dur;
  const R = own(m, openRide(m, t + 1e-3, vid) || (m.ride || []).find((e) => e.vehicle === vid && e.t0 <= t && e.t1 > t));
  const doorId = ev.door || (R && R.seat && { seat_driver: "fl", seat_front: "fr", seat_rear_l: "rl", seat_rear_r: "rr" }[R.seat]) || "fl";
  const P = dragPlan(vs, g, doorId, t, ev.dist ?? 2.4);
  if (!P || !R) { warn.push(`[H3 motion] ${id}: dragged at ${t}s — not in a seat of "${vid}" with a door "${doorId}"`); return; }
  const s = P.s, D = P.D, sc = P.sc;
  // the door opens before (the dead pulls it: unless the stage keys it)
  door(vs, "door_" + doorId, [[t - 0.5, 0], [t - 0.05, Math.min(D.open, 70), "out"]]);
  // the seat ride: out of the seat sideways, its back to the door, over the sill, down onto the ground
  cutHolds(m, vid, at(0.1), 0.15);
  const seatL = vehicleLocalPoint(vs, R.seat || "seat_driver", t);
  const off = R.offset || [0, 0.03, -0.13];
  const pel = (x, y, z) => [x - seatL.x - off[0], y - seatL.y - off[1], z - seatL.z - off[2]];
  const yOut = (-s * Math.PI) / 2; // (yaw in the seat frame: facing away from the door — its back to it)
  const sillY = D.yMin + 0.12, gnd = 0.14 / sc;
  R.path = [...(R.path || []),
    { t: at(0.2), pos: [0, 0, 0], yaw: 0, lead: 0 },
    { t: at(0.3), pos: [s * 0.24, 0.05, 0.08], yaw: 0, lead: 0 },
    { t: at(0.4), pos: [s * 0.4, 0.1, 0.12], yaw: yOut * 0.5, lead: 0 },
    { t: at(0.5), pos: pel(D.outerX + s * 0.12, sillY + 0.1, seatL.z + 0.05), yaw: yOut, lead: 0 },
    { t: at(0.6), pos: pel(D.outerX + s * 0.6 / sc, gnd, seatL.z + 0.05), yaw: yOut, lead: 0 },
  ];
  R.t1 = at(0.66);
  R.fadeOut = 0.06 * dur;
  // on the ground: its own root, the dead's path + DRAG_GAP toward the car (lying with its feet to the car)
  const toward = new V3(-P.dirW.x, 0, -P.dirW.z), gap = DRAG_GAP;
  const dropW = [P.outW[0] + P.dirW.x * 0.75 + toward.x * gap, P.outW[1] + P.dirW.z * 0.75 + toward.z * gap];
  const farW = [P.farW[0] + toward.x * gap, P.farW[1] + toward.z * gap];
  // (one segment, its root on the ground from the start — hidden under the seat ride until that fades: a clip entered
  // part-way would count its travel from there and lose these world spots)
  m.segs = m.segs.filter((x) => !(x.board && x.t0 > t - 1e-6));
  m.segs.push({ t0: t, clip: s > 0 ? "car_dragged_out" : "car_dragged_out_m", fade: 0.2, board: true, rootPlan: [
    { u: 0, pos: dropW, yaw: P.yaw }, { u: T.drag[0], pos: dropW }, { u: 1, pos: farW },
  ] });
  // (it looks up at the one that has it, in the seat; then the chin goes down to its chest as it comes out)
  if (ev.by) m.look.push({ t0: t, t1: at(0.38), target: { actor: ev.by, point: "head" }, weight: 0.6, fade: 0.2, fadeOut: 0.3 });
}

// ---------------------------------------------------------------------------------------------------------------------
// Onto a moving pickup's bed (a jump / pulled in) and the one who pulls; off it over the side rail
// ---------------------------------------------------------------------------------------------------------------------
function bedGeo(vs, g, t, ev = {}) {
  const T = g.tailgate;
  if (T && g.anchors.bed) {
    const bed = vehicleLocalPoint(vs, "bed", t);
    const roof = g.roofBack || null, tb = vehicleLocalPoint(vs, "tail_board", t);
    const spot = ev.spot || (roof ? [0, roof.z - 0.55 - bed.z] : [0, 0]);
    const holds = !roof || ev.hold === false ? [] : [
      { limb: "handL", point: `bed+${(spot[0] + 0.28).toFixed(3)},${(roof.y - bed.y).toFixed(3)},${(roof.z - 0.04 - bed.z).toFixed(3)}` },
      { limb: "handR", point: `bed+${(spot[0] - 0.28).toFixed(3)},${(roof.y - bed.y).toFixed(3)},${(roof.z - 0.04 - bed.z).toFixed(3)}` },
    ];
    return { anchor: "bed", openJoint: "tailgate", openVal: T.open, pivotZ: T.pivot[2], lipZ: T.pivot[2] - T.len, bed, roof, tb, spot, holds, halfW: g.cargo ? g.cargo.halfW : 0.9, railY: g.cargo ? g.cargo.railY : bed.y + 0.4, top: T.pivot[1] + 0.04, rel: (x, y, z) => [x - bed.x, y - bed.y, z - bed.z] };
  }
  const CG = g.cargo;
  if (!CG) return null;
  const anchor = CG.anchor, bed = vehicleLocalPoint(vs, anchor, t);
  if (!bed) return null;
  const tb = vehicleLocalPoint(vs, "cargo_board", t);
  const defaultZ = CG.rack ? Math.max(CG.zMin - bed.z + 0.45, Math.min(CG.zMax - bed.z - 0.35, CG.rack.z - 0.55 - bed.z)) : 0;
  const spot = ev.spot || [0, defaultZ];
  const gripY = CG.rack ? Math.min(CG.rack.y - bed.y, 1.45) : Math.min(CG.railY - bed.y, 1.35);
  const holds = ev.hold === false ? [] : CG.rack ? [
    { limb: "handL", point: `${anchor}+${(spot[0] + 0.28).toFixed(3)},${gripY.toFixed(3)},${(CG.rack.z - 0.04 - bed.z).toFixed(3)}` },
    { limb: "handR", point: `${anchor}+${(spot[0] - 0.28).toFixed(3)},${gripY.toFixed(3)},${(CG.rack.z - 0.04 - bed.z).toFixed(3)}` },
  ] : (CG.railY - CG.yFloor >= 0.65 && CG.railY - CG.yFloor <= 1.45) ? [
    { limb: "handL", point: `${anchor}+${CG.halfW.toFixed(3)},${gripY.toFixed(3)},${(spot[1] + 0.15).toFixed(3)}` },
    { limb: "handR", point: `${anchor}+-${CG.halfW.toFixed(3)},${gripY.toFixed(3)},${(spot[1] + 0.15).toFixed(3)}` },
  ] : [];
  const lipZ = CG.ramp ? CG.ramp.pivot[2] - CG.ramp.len : CG.zMin;
  return { anchor, openJoint: CG.openJoint, openVal: CG.openMax ?? 0, pivotZ: CG.ramp ? CG.ramp.pivot[2] : CG.zMin + 0.15, lipZ, bed, roof: CG.rack, tb, spot, holds, halfW: CG.halfW, railY: CG.railY, top: CG.yFloor + 0.02, rel: (x, y, z) => [x - bed.x, y - bed.y, z - bed.z] };
}
function jumpOn({ m, id, ev, vid, vs, g, duration, warn, door }) {
  const name = ev.how === "pulled" ? "bed_hauled_in" : "bed_jump_on", C = JUMP_ON_TIMES[name];
  const B = bedGeo(vs, g, ev.t, ev);
  if (!B) { warn.push(`[H3 motion] ${id}: ${ev.how} onto the bed at ${ev.t}s — "${vid}" has no tailgate / cargo bed`); return; }
  const t = ev.t, dur = C.dur, at = (u) => t + u * dur, sc = vehicleFrame(vs, t).scale;
  const g0 = -0.035 / sc, { anchor, tb, rel } = B;
  // the tailgate / rear ramp is down already (it runs behind a moving vehicle): unless the stage keys it, it was opened before
  if (B.openJoint && B.openVal) door(vs, B.openJoint, [[0, B.openVal]]);
  const dx = ev.how === "pulled" ? -0.3 : 0, tbx = tb.clone().add(new V3(dx, 0, 0));
  m.segs.push({ t0: t, clip: name, fade: 0.12, board: true, rootPlan: [{ u: 0 }, { u: C.ride[1], pos: wxz(vs, tbx, at(C.ride[1])), yaw: wYaw(vs, at(C.ride[1]), 0) }, { u: C.off + 0.02, pos: wxz(vs, tbx, at(C.off + 0.02)) }] });
  const lip = B.lipZ;
  const keys = [
    { u: C.ride[0], pos: rel(dx, g0, tb.z) }, { u: C.off, pos: rel(dx, g0, tb.z) },
    { u: C.hop, pos: rel(dx, B.top * 0.7, (tb.z + lip) / 2 + 0.05) },
    { u: C.knee, pos: rel(dx, B.top, lip + 0.12) }, { u: C.kneel, pos: rel(dx, B.top, B.pivotZ - 0.05) },
    { u: C.up, pos: [dx, 0, B.pivotZ + 0.3 - B.bed.z] }, { u: C.spot, pos: [B.spot[0], 0, B.spot[1]] },
  ].map((k) => ({ t: at(k.u), pos: k.pos, yaw: 0, lead: 0 }));
  m.ride.push({ t0: at(C.ride[0]), t1: duration + 60, vehicle: vid, seat: anchor, point: "root", offset: [0, 0, 0], path: keys, fade: (C.ride[1] - C.ride[0]) * dur, fadeOut: 0, sway: 1, board: true, layer: 0, onBed: true });
  const gate = (x) => `${anchor}+${x},${(B.top - B.bed.y + 0.05 / sc).toFixed(3)},${(lip + 0.2 - B.bed.z).toFixed(3)}`;
  if (ev.how !== "pulled") for (const [limb, x] of [["handL", 0.28], ["handR", -0.28]]) m.reach.push({ t0: at(C.hands[0]), t1: at(C.hands[1]), limb, target: { vehicle: vid, point: gate(x) }, fade: 0.05 * dur, fadeOut: 0.05 * dur, hand: "flat", surface: 0, board: true });
  else {
    m.reach.push({ t0: at(0.1), t1: at(0.22), limb: "handL", target: { vehicle: vid, point: gate(+(dx + 0.28).toFixed(3)) }, fade: 0.05 * dur, fadeOut: 0.05 * dur, hand: "flat", surface: 0, board: true });
    m.reach.push({ t0: at(0), t1: at(0.34), limb: "handR", target: { vehicle: vid, point: `${anchor}+${(dx * 0.5).toFixed(3)},${(B.top - B.bed.y + 0.4 / sc).toFixed(3)},${((lip + 0.12 + B.pivotZ - 0.1) / 2 - B.bed.z).toFixed(3)}` }, fade: 0.04 * dur, fadeOut: 0.06 * dur, hand: "grip", surface: 0, board: true });
  }
  for (const h of B.holds) m.reach.push({ t0: at(C.hold), t1: duration + 60, limb: h.limb, target: { vehicle: vid, point: h.point }, fade: 0.3, fadeOut: 0, hand: "grip", board: true });
  const own = m.segs.some((x) => !x.board && x.t0 > t - 1e-6 && x.t0 < at(1) + 0.5);
  if (!own) m.segs.push({ t0: at(1), clip: "stand_ride", fade: 0.3, board: true });
}
function haul({ m, id, ev, vid, vs, g, duration, warn }) {
  const R = own(m, openRide(m, duration, vid));
  const B = bedGeo(vs, g, ev.t);
  if (!R || !B || (R.seat !== "bed" && R.seat !== "cargo")) { warn.push(`[H3 motion] ${id}: haul at ${ev.t}s — not standing in the bed of "${vid}"`); return; }
  const C = HAUL_TIMES, t = ev.t, dur = C.dur, at = (u) => t + u * dur;
  const holds = cutHolds(m, vid, t - 0.3, 0.3); // (let go of the roof before turning round)
  const here = R.path && R.path.length ? R.path[R.path.length - 1].pos : [B.spot[0], 0, B.spot[1]];
  const end = [0.2, 0, B.pivotZ + 0.24 - B.bed.z];
  R.path = [...(R.path || []),
    { t: at(0), pos: here, yaw: 0, lead: 0 }, { t: at(0.08), pos: here, yaw: Math.PI, lead: 0 },
    { t: at(C.walk[1]), pos: end, yaw: Math.PI, lead: 0 }, { t: at(C.up), pos: end, yaw: Math.PI, lead: 0 },
    { t: at(C.back[0] + 0.03), pos: end, yaw: 0, lead: 0 }, { t: at(C.back[1]), pos: here, yaw: 0, lead: 0 },
  ];
  m.segs.push({ t0: t, clip: "haul_in", fade: 0.25, board: true });
  if (ev.who) m.reach.push({ t0: at(C.grip[0]), t1: at(C.grip[1]), limb: "handR", target: { actor: ev.who, point: "handR" }, fade: 0.06 * dur, fadeOut: 0.05 * dur, hand: "grip", board: true });
  for (const h of holds) m.reach.push({ ...h, t0: at(0.96), t1: duration + 60, fade: 0.25, fadeOut: 0 });
  if (!m.segs.some((x) => !x.board && x.t0 > t - 1e-6 && x.t0 < at(1) + 0.5)) m.segs.push({ t0: at(1), clip: "stand_ride", fade: 0.3, board: true });
  if (ev.who) m.look.push({ t0: at(0.1), t1: at(C.up), target: { actor: ev.who, point: "head" }, weight: 0.7, fade: 0.3 });
}
function jumpOff({ m, id, ev, vid, vs, g, duration, warn }) {
  const R = own(m, openRide(m, duration, vid));
  const B = bedGeo(vs, g, ev.t);
  if (!R || !B || (R.seat !== "bed" && R.seat !== "cargo")) { warn.push(`[H3 motion] ${id}: jump off at ${ev.t}s — not standing in the bed of "${vid}"`); return; }
  const J = JUMP_OFF_TIMES, t = ev.t, dur = J.dur, at = (u) => t + u * dur, sc = vehicleFrame(vs, t).scale;
  const s = ev.side === "right" ? -1 : 1; // (the vehicle's left is its +x)
  const railL = vehicleLocalPoint(vs, "bed_rail_l", t), railX = railL ? Math.abs(railL.x) : B.halfW, railY = railL ? railL.y : B.railY;
  cutHolds(m, vid, t + 0.02, 0.15);
  const here = R.path && R.path.length ? R.path[R.path.length - 1].pos : [B.spot[0], 0, B.spot[1]];
  const yOut = (s * Math.PI) / 2;
  const by = [s * (railX - 0.3 / sc) - B.bed.x, 0, here[2] - 0.25];
  R.path = [...(R.path || []), { t: at(0), pos: here, yaw: 0, lead: 0 }, { t: at(0.2), pos: by, yaw: yOut, lead: 0 }, { t: at(J.spring), pos: [by[0], 0.06 / sc, by[2]], yaw: yOut, lead: 0 }];
  const tr = at(J.release);
  R.t1 = tr;
  R.fadeOut = 0;
  for (const [limb, dz] of [["handL", -s * 0.2], ["handR", s * 0.2]]) m.reach.push({ t0: at(J.rail[0]), t1: at(J.rail[1]), limb, target: { vehicle: vid, point: `${B.anchor}+${(s * (railX - 0.03) - B.bed.x).toFixed(3)},${(railY - B.bed.y + 0.05 / sc).toFixed(3)},${(by[2] + dz).toFixed(3)}` }, fade: 0.06 * dur, fadeOut: 0.05 * dur, hand: "flat", surface: 0, board: true });
  // the flight (world): the vehicle's speed + the spring (out and up), under gravity, until the root is on the road
  const P0 = toW(vs, vehicleLocalPoint(vs, B.anchor, tr).add(new V3(by[0], 0.06 / sc, by[2])), tr);
  const outW = toW(vs, new V3(s, 0, 0), tr).sub(toW(vs, new V3(0, 0, 0), tr)).normalize();
  const v0 = velW(vs, tr).addScaledVector(outW, ev.push ?? 1.7).add(new V3(0, ev.up ?? 2.4, 0));
  const ground = vehicleFrame(vs, tr).pos.y;
  const fl = flight(P0, v0, ground);
  const land = fl[fl.length - 1];
  const yawW0 = wYaw(vs, tr, yOut);
  const bedL = (tt) => vehicleLocalPoint(vs, B.anchor, tt);
  m.ride.push({ t0: tr, t1: tr + land.s, vehicle: vid, seat: B.anchor, point: "root", offset: [0, 0, 0], fade: 0, fadeOut: 0, sway: 0, board: true, layer: 0,
    path: fl.map((k) => { const tt = tr + k.s, L = toL(vs, k.p, tt).sub(bedL(tt)); return { t: tt, pos: [L.x, L.y, L.z], yaw: yawW0 - vehicleFrame(vs, tt).at.yaw, lead: 0 }; }) });
  const tl = tr + land.s;
  m.segs.push({ t0: t, clip: s > 0 ? "bed_jump_off" : "bed_jump_off_m", fade: 0.25, board: true });
  // the landing: the roll goes the way it was going (to the figure's right: land_roll; its left: land_roll_m)
  const hv = new V3(v0.x, 0, v0.z), right = new V3(-Math.cos(yawW0), 0, Math.sin(yawW0));
  const clip = hv.dot(right) >= 0 ? "land_roll" : "land_roll_m", cd = getClip(clip).dur;
  m.segs = m.segs.filter((x) => !(x.board && x.t0 > t + 1e-6 && x.clip !== "bed_jump_off" && x.clip !== "bed_jump_off_m"));
  m.segs.push({ t0: tl, clip, fade: 0.05, impact: true, board: true, rootPlan: skidPlan(land.p, hv, Math.max(2.2, hv.length() / 1.1), cd, yawW0) });
  if (tl + cd < duration && !m.segs.some((x) => !x.board && x.t0 > tl)) m.segs.push({ t0: tl + cd, clip: "idle_alert", fade: 0.3, board: true });
}

// ---------------------------------------------------------------------------------------------------------------------
// Standing in a bus aisle, a hand on a grab pole
// ---------------------------------------------------------------------------------------------------------------------
function aisle({ m, id, ev, vid, vs, g, duration, warn }) {
  const A = vehicleLocalPoint(vs, "aisle_front", ev.t);
  if (!A) { warn.push(`[H3 motion] ${id}: aisle at ${ev.t}s — "${vid}" has no "aisle_front" (a bus?)`); return; }
  const z = A.z - (ev.spot ?? 1.2), sc = vehicleFrame(vs, ev.t).scale;
  const poles = (g.glass && g.glass.poles) || [];
  // (the right hand: a pole on the figure's right (−x), a little ahead of it)
  let best = null;
  for (const p of poles) if (p.x < 0) { const d = Math.abs(p.z - (z + 0.28)); if (!best || d < best.d) best = { ...p, d }; }
  m.ride.push({ t0: ev.t, t1: duration + 60, vehicle: vid, seat: "aisle_front", point: "root", offset: [0, 0, 0], path: [{ t: ev.t, pos: [0, 0, z - A.z], yaw: 0, lead: 0 }], fade: ev.t > 0 ? 0.3 : 0, fadeOut: 0, sway: 1, board: true, layer: 0 });
  m.segs.push({ t0: ev.t, clip: "stand_ride_pole", fade: ev.t > 0 ? 0.3 : 0, board: true });
  if (best && ev.pole !== false) {
    const pz = best.z, y = A.y + 1.5 / sc;
    m.reach.push({ t0: ev.t, t1: duration + 60, limb: "handR", target: { vehicle: vid, point: `aisle_front+${(best.x + 0.03).toFixed(3)},${(y - A.y).toFixed(3)},${(pz - A.z).toFixed(3)}` }, fade: ev.t > 0 ? 0.3 : 0, fadeOut: 0, hand: "grip", surface: 0.02, board: true });
    if (Math.abs(pz - z) > 0.7) warn.push(`[H3 motion] ${id}: aisle at ${ev.t}s — the nearest pole is ${Math.abs(pz - z).toFixed(2)} m away (a spot by a pole?)`);
  }
}
