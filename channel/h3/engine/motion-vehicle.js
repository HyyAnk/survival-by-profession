// H3 motion core: vehicles — a moving thing that can HIT (the fall system's cause "vehicle") and, since wave 6, a City Kit
// model that turns, steers, rolls, opens its doors and carries riders (motion-carry.js `ride: [{ vehicle, seat }]`).
//
// scene.json "vehicles": [{
//   id, type: "car" | "van" | "pickup",          the OLD box drawing (no `model`) — unchanged
//   model: "car" | { id, variant, state, seed },  wave 6: a City Kit model (channel/atlas/kit/models/<id>.mjs), drawn by
//                                                 engine/items.js; its geometry (seats, wheel, doors) via vehicle-geo.js
//   scale: 1.12,                                  the model's size (default VEHICLE_SCALE below)
//   color,
//   path: [{ t, pos: [x, z], v?, stop? }, …],     where it is when
//   curve: true, round: 4,                        wave 6: straight runs between the points, each corner rounded `round` m
//                                                 back along both runs (key `round` overrides), heading = its tangent, distance(t) a monotone cubic through the keys
//                                                 (`v` = the speed at a key, m/s; `stop: true` = a cusp: it stops there
//                                                 and the next leg may run the other way). Without `curve` the old
//                                                 straight runs apply, exactly as before.
//   ease: "linear" | "brake" | "smooth" | "start", the ends of the speed curve: brake = stops at the last key, start = sets
//                                                 off from rest at the first, smooth = both
//   reverse: [[t0, t1]],                          windows driven backwards (the legs in them; set `stop` keys at their ends)
//   joints: { door_fl: [[t, deg], …], … },        keyed joints of the model (doors, tailgate, hood, stand …), eased
//                                                 between keys; the steering, the steering wheel and the wheels follow the
//                                                 path by themselves (a key list for them overrides)
//   steerRatio: 3.5, roll: true, pitch: true }]   the steering wheel turns 3.5 x the front wheels; body roll / brake dive
//
// Everything is a pure function of t (tables at 120 Hz built once per spec). No physics: the stage says where it drives.
import * as THREE from "../vendor/three.module.js";
import { vehicleGeo, modelOf, VEHICLE_SCALE, vehicleScale, IS_WATERCRAFT, IS_AIRCRAFT, IS_HELICOPTER, IS_FIXED_WING, IS_RAIL } from "./vehicle-geo.js";
import { railAt, railFrame, railDoorAt, railLocalPoint } from "./rail.js";
import { waterWaveAt } from "./water.js";
import { applyStunts, crashedAt } from "./motion-bike.js"; // (wave 6c-2: skid / wheelie / stoppie / jump / crash)

export { modelOf, VEHICLE_SCALE, vehicleScale, IS_WATERCRAFT, IS_AIRCRAFT, IS_HELICOPTER, IS_FIXED_WING, IS_RAIL };

const SIZES = {
  car: { len: 4.2, wid: 1.75, body: 0.62, cabin: 0.5, cabinLen: 2.1, cabinBack: -0.25, wheel: 0.32, clear: 0.24 },
  van: { len: 4.9, wid: 1.9, body: 0.75, cabin: 0.95, cabinLen: 3.9, cabinBack: -0.35, wheel: 0.34, clear: 0.26 },
  pickup: { len: 5.0, wid: 1.85, body: 0.68, cabin: 0.62, cabinLen: 1.7, cabinBack: 0.55, wheel: 0.36, clear: 0.3 },
};
const smooth = (x) => x * x * (3 - 2 * x);
const SOOT = new THREE.Color(0x17130f); // (F7: what paint, glass and trim darken to in a fire)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const HZ = 120;
/** The steering wheel turns this many times the front wheels: a real car ~15, but then the hands would have to go hand over
 *  hand round a full turn — at 3.5 the wheel goes at most ±120° and both hands stay on the rim (wave 6a). */
export const STEER_RATIO = 3.5;
const GRIP_HOLD = 45;
const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;

// ---------------------------------------------------------------------------------------------------------------------
// F7 (cluster 3, 2026-12-10): what happens TO a vehicle — read from the scene's fx list (docs/h3-fx-roadmap.md F7), so the
// picture (fx-scene.js), the blast reactions (motion-track.js) and the car itself all come from the same events:
//   { kind: "car_crash", vehicle, t, state: "wrecked", glass: true, smoke: true }   it turns `wrecked` at t (glass, sparks)
//   { kind: "car_fire",  vehicle, t, fire: 2.5, until, size: 1, soot: 0.8 }        bonnet smoke from t, flames from t + fire;
//                                                                                    the paint darkens to soot while it burns
//   { kind: "car_blast", vehicle, t, size: 1.3, flip: true | { side, h, dist, roll, yawSpin, pitch }, parts: ["hood", "door_fl"],
//                        fire: true, until, zones, wave }                           the tank goes: it turns `burnt`, lifts, rolls
//                                                                                    over and lands on its roof (flip: false = stays)
//   { kind: "car_tip",   vehicle, t, side: "left" | "right", dur: 0.8 }             falls onto its side (and slides on with sparks
//                                                                                    while its path still moves)
//   { kind: "scrape_sparks", vehicle, t, until, point: "front" | "left" | "right" | "under" }
// ---------------------------------------------------------------------------------------------------------------------
const VFX = new WeakMap();
const SHOVES = new WeakMap(); // vehicle spec -> resolved plow_shove displacements + pusher recoils
const BUMPS = new WeakMap();  // vehicle spec -> [{ t, speed, sign }] run-over wheel bumps
const RECOIL_EV = new WeakMap(); // vehicle spec -> [{ t, dist, dur, peakT, isTank, pitchKick, rollKick, gunJump, turRad }]
const TRACK_PLAN = new WeakMap(); // vehicle spec -> { T0, N, tracks: { [name]: Float64Array }, end }
const TURRET_ATTACHED = new WeakSet();

const _clamp6d = (x, a, b) => (x < a ? a : x > b ? b : x);
const _wrapPi6d = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export function resetVehicleBumps(vehicles) {
  for (const v of vehicles || []) if (v) BUMPS.delete(v);
}

export function addVehicleBumps(spec, list) {
  if (!spec || !list?.length) return;
  const cur = BUMPS.get(spec) || [];
  for (const b of list) {
    if (!b || b.t == null) continue;
    // dedupe near-simultaneous bumps on the same axle side
    if (cur.some((e) => Math.abs(e.t - b.t) < 0.04 && (e.side || 0) === (b.side || 0))) continue;
    cur.push({ t: b.t, speed: Math.max(1.5, Math.abs(b.speed || 6)), side: b.side || 0 });
  }
  cur.sort((a, b) => a.t - b.t);
  BUMPS.set(spec, cur);
}

export function vehicleBumps(spec) {
  return BUMPS.get(spec) || [];
}

export function vehicleShoves(spec) {
  return SHOVES.get(spec) || [];
}

function findShoveContact(A, B, maxT) {
  const Ba = vehicleBox(A), Bb = vehicleBox(B);
  const dt = 0.03;
  const probe = [[-Ba.halfW * 0.78, Ba.halfL], [0, Ba.halfL], [Ba.halfW * 0.78, Ba.halfL]];
  for (let t = 0; t <= maxT; t += dt) {
    const pa = plainAt(A, t), pb = plainAt(B, t);
    if ((pa.speed || 0) < 0.4) continue;
    const ca = Math.cos(pa.yaw), sa = Math.sin(pa.yaw);
    const cb = Math.cos(pb.yaw), sb = Math.sin(pb.yaw);
    for (const [lx, lz] of probe) {
      const wx = pa.x + lx * ca + lz * sa;
      const wz = pa.z - lx * sa + lz * ca;
      const dx = wx - pb.x, dz = wz - pb.z;
      const bx = dx * cb - dz * sb, bz = dx * sb + dz * cb;
      if (Math.abs(bx) <= Bb.halfW + 0.14 && bz >= -Bb.back - 0.14 && bz <= Bb.halfL + 0.14) return t;
    }
  }
  return null;
}

/** Separating-axis overlap of two vehicle footprints (A, B at poses pa, pb): { depth, nx, nz } (n points from A to B) or null. */
function footOverlap(Ba, pa, Bb, pb, pad = 0.04) {
  const box = (Bx, p) => {
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), off = (Bx.halfL - Bx.back) / 2;
    return { cx: p.x + s * off, cz: p.z + c * off, hx: Bx.halfW + pad, hz: (Bx.halfL + Bx.back) / 2 + pad, ax: [c, -s], az: [s, c] };
  };
  const A = box(Ba, pa), B = box(Bb, pb);
  const corners = (R) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => [R.cx + R.ax[0] * i * R.hx + R.az[0] * k * R.hz, R.cz + R.ax[1] * i * R.hx + R.az[1] * k * R.hz]);
  const ca = corners(A), cbx = corners(B);
  let best = null;
  for (const ax of [A.ax, A.az, B.ax, B.az]) {
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of ca) { const v = x * ax[0] + z * ax[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const [x, z] of cbx) { const v = x * ax[0] + z * ax[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    const o = Math.min(a1, b1) - Math.max(a0, b0);
    if (o <= 0) return null;
    if (!best || o < best.depth) {
      const dir = (B.cx - A.cx) * ax[0] + (B.cz - A.cz) * ax[1] >= 0 ? 1 : -1;
      best = { depth: o, nx: ax[0] * dir, nz: ax[1] * dir };
    }
  }
  return best;
}

/** The pushed vehicle's offsets after t0, solved at 60 Hz: { dt, dx[], dz[], dyaw[], dur }. */
function solveShove(A, B, t0, { side, wxPush, wzPush, dur, dYaw, lurch, maxT }) {
  const Ba = vehicleBox(A), Bb = vehicleBox(B), dt = 1 / 60;
  const pb0 = plainAt(B, t0);
  const pa0 = plainAt(A, t0), speed = Math.max(2, pa0.speed || 6);
  // kick: the planned push spread over `dur` (fast at first), plus a spin
  let vx = (wxPush / dur) * 2.2, vz = (wzPush / dur) * 2.2, w = (dYaw / dur) * 2.2;
  let dx = 0, dz = 0, dyaw = 0;
  const out = { dt, dx: [0], dz: [0], dyaw: [0], dur };
  const lurchAt = (a) => (a < 0.35 ? lurch * Math.sin((Math.PI / 2) * (a / 0.35)) : lurch * 0.5 * (1 + Math.cos(Math.PI * _clamp6d((a - 0.35) / 1.6, 0, 1))));
  const T = Math.max(dur + 1, maxT - t0);   // (to the scene's end: A may reach B again after it came to rest)
  let rest = 0;
  for (let a = dt; a <= T + 1e-9; a += dt) {
    const fr = Math.exp(-dt * 3.2);              // tyres scrubbing sideways
    vx *= fr; vz *= fr; w *= Math.exp(-dt * 3.8);
    dx += vx * dt; dz += vz * dt; dyaw += w * dt;
    const p = plainAt(A, t0 + a);
    const L = lurchAt(a);
    const pa = { x: p.x - Math.sin(p.yaw) * L, z: p.z - Math.cos(p.yaw) * L, yaw: p.yaw };
    const pb = { x: pb0.x + dx, z: pb0.z + dz, yaw: pb0.yaw + dyaw };
    const o = footOverlap(Ba, pa, Bb, pb);
    if (o) {
      // pushed straight out of A's body; it takes A's speed along that axis (and slides on from there)
      dx += o.nx * (o.depth + 0.01); dz += o.nz * (o.depth + 0.01);
      const vn = vx * o.nx + vz * o.nz, sp = Math.max(0, (p.speed || 0) * (Math.sin(p.yaw) * o.nx + Math.cos(p.yaw) * o.nz));
      if (vn < sp) { vx += o.nx * (sp - vn); vz += o.nz * (sp - vn); }
      rest = 0;
    } else rest += dt;
    out.dx.push(dx); out.dz.push(dz); out.dyaw.push(dyaw);
  }
  out.dur = (out.dx.length - 1) * dt;
  return out;
}

export function attachVehicleShoves(vehicles, duration = 20) {
  if (!vehicles?.length) return [];
  for (const v of vehicles) if (v) SHOVES.delete(v);
  const byId = new Map(vehicles.filter((v) => v?.id).map((v) => [v.id, v]));
  let maxT = Math.max(8, duration || 20);
  for (const v of vehicles) for (const k of v?.path || []) if (k?.t > maxT) maxT = k.t + 1;
  const events = [];
  const pushShove = (spec, entry) => {
    const cur = SHOVES.get(spec) || [];
    cur.push(entry);
    SHOVES.set(spec, cur);
  };
  for (const A of vehicles) {
    const list = Array.isArray(A?.shoves) ? A.shoves : A?.shoves ? [A.shoves] : [];
    for (const sh of list) {
      const B = typeof sh.target === "string" ? byId.get(sh.target) : sh.target;
      if (!B || B === A) continue;
      const t0 = typeof sh.t === "number" ? sh.t : findShoveContact(A, B, maxT);
      if (t0 == null) continue;
      const pa = plainAt(A, t0), pb = plainAt(B, t0);
      const Ba = vehicleBox(A), Bb = vehicleBox(B);
      // B center in A's local frame (+x = left of rammer, +z = ahead of rammer)
      const ca = Math.cos(pa.yaw), sa = Math.sin(pa.yaw);
      const dx0 = pb.x - pa.x, dz0 = pb.z - pa.z;
      const latA = dx0 * ca - dz0 * sa;
      const side = sh.side === "l" ? 1 : sh.side === "r" ? -1 : (latA >= 0 ? 1 : -1);
      const dist = sh.pushDist ?? Math.max(2.6, Ba.halfW + Bb.halfW + 1.2);
      const fwdPush = sh.fwd ?? dist * 0.48;
      const sidePush = side * (sh.aside ?? dist * 0.88);
      const wxPush = sidePush * ca + fwdPush * sa;
      const wzPush = -sidePush * sa + fwdPush * ca;
      const dur = Math.max(0.35, sh.dur ?? 1.15);
      // spin direction: pushing the nose of B spins B away from A's path
      const cb = Math.cos(pb.yaw), sb = Math.sin(pb.yaw);
      const aFrontX = pa.x + sa * Ba.halfL, aFrontZ = pa.z + ca * Ba.halfL;
      const hitAlongB = (aFrontX - pb.x) * sb + (aFrontZ - pb.z) * cb;
      const autoYaw = (hitAlongB >= 0 ? -1 : 1) * side * 0.72;
      const dYaw = sh.yawTo != null ? _wrapPi6d(sh.yawTo - pb.yaw) : (sh.dYaw ?? autoYaw);
      const roll = sh.roll ?? (-side * 0.12);
      // the rammer slows and lurches at the hit (owner 2026-12-11: never through): it loses `lurch` m against its path and
      // makes it up again over the next ~1.6 s (the riders, the camera and the gates all read vehicleAt, so they follow)
      const lurch = sh.lurch ?? Math.min(1.1, 0.12 * (pa.speed || 0));
      if (sh.recoil !== false) pushShove(A, { kind: "pusher", t0, dur: Math.min(0.45, dur * 0.5), pitch: -0.028, lurch, lurchIn: 0.35, lurchOut: 1.6 });
      // the shove is SOLVED, not drawn on a curve (2026-12-11): B is kicked off sideways + ahead, slides on its tyres and
      // whenever A's body still reaches it, it is pushed straight out of A (the separating axis), so the two bodies never
      // pass through each other; B comes to rest where friction stops it. Pure + deterministic (a table, seek-safe).
      const table = solveShove(A, B, t0, { side, wxPush, wzPush, dur, dYaw, lurch, maxT });
      pushShove(B, { kind: "target", t0, dur: table.dur, dx: table.dx.at(-1), dz: table.dz.at(-1), dYaw: table.dyaw.at(-1), roll, rollDur: dur, table });
      events.push({ pusher: A.id, target: B.id, t0, dur, speed: pa.speed || 0, x: aFrontX, z: aFrontZ });
    }
  }
  return events;
}

function applyShovesAndBumps(spec, t, p) {
  const shoves = SHOVES.get(spec);
  const bumps = BUMPS.get(spec);
  const recoils = RECOIL_EV.get(spec);
  if (!shoves?.length && !bumps?.length && !recoils?.length) return p;
  let { x, y = 0, z, yaw, pitch = 0, roll = 0 } = p;
  if (shoves) {
    for (const s of shoves) {
      if (t <= s.t0) continue;
      if (s.kind === "pusher") {
        const u = _clamp6d((t - s.t0) / s.dur, 0, 1);
        pitch += s.pitch * Math.sin(Math.PI * u);
        if (s.lurch) {
          const a = t - s.t0, L = a < s.lurchIn ? s.lurch * Math.sin((Math.PI / 2) * (a / s.lurchIn)) : s.lurch * 0.5 * (1 + Math.cos(Math.PI * _clamp6d((a - s.lurchIn) / s.lurchOut, 0, 1)));
          x -= Math.sin(yaw) * L;
          z -= Math.cos(yaw) * L;
        }
      } else if (s.table) {
        const T = s.table, f = (t - s.t0) / T.dt, i = Math.min(T.dx.length - 1, Math.floor(f)), j = Math.min(T.dx.length - 1, i + 1), k = _clamp6d(f - i, 0, 1);
        x += T.dx[i] + (T.dx[j] - T.dx[i]) * k;
        z += T.dz[i] + (T.dz[j] - T.dz[i]) * k;
        yaw += T.dyaw[i] + (T.dyaw[j] - T.dyaw[i]) * k;
        const rk = _clamp6d((t - s.t0) / ((s.rollDur ?? s.dur) * 0.55), 0, 1);
        roll += s.roll * Math.sin(Math.PI * rk) * (1 - rk * 0.4);
      } else {
        const u = _clamp6d((t - s.t0) / s.dur, 0, 1);
        const k = 1 - Math.pow(1 - u, 2.3); // sharp impulse then tire friction decay
        x += s.dx * k;
        z += s.dz * k;
        yaw += s.dYaw * k;
        const rk = _clamp6d((t - s.t0) / (s.dur * 0.55), 0, 1);
        roll += s.roll * Math.sin(Math.PI * rk) * (1 - rk * 0.4);
      }
    }
  }
  if (bumps && !TWO_WHEEL(spec)) {
    const B = vehicleBox(spec);
    const wb = Math.max(1.4, (B.halfL + B.back) * 0.62);
    for (const b of bumps) {
      const dtF = t - b.t;
      if (dtF > -0.22 && dtF < 0.9) {
        const wF = Math.exp(-((dtF / 0.085) ** 2));
        const tRear = b.t + wb / b.speed;
        const dtR = t - tRear;
        const wR = Math.exp(-((dtR / 0.085) ** 2));
        y += 0.055 * (wF + 0.85 * wR);
        pitch += -0.042 * wF + 0.042 * wR;
        if (b.side) roll += b.side * 0.048 * (wF + wR);
      }
    }
  }
  if (recoils) {
    for (const rc of recoils) {
      const dt = t - rc.t;
      if (dt > 0 && dt < 0.95) {
        const env = Math.sin(Math.PI * Math.min(1, dt / 0.22)) * Math.exp(-dt * 4.6);
        pitch += -rc.pitchKick * Math.cos(rc.turRad) * env;
        roll += rc.rollKick * Math.sin(rc.turRad) * env;
        y += -0.022 * (rc.isTank ? 1 : 0.3) * env;
      }
    }
  }
  return { ...p, x, y, z, yaw, pitch, roll };
}
const GRAV = 9.81;
/** The size of a vehicle box (scaled): { halfL (front), back, halfW, H (roof top) }. Model geo when prepared, else the old sizes. */
export function vehicleBox(spec) {
  const g = vehicleGeo(spec), s = vehicleScale(spec);
  if (g) return { halfL: g.front * s, back: g.back * s, halfW: g.halfW * s, H: g.bbox.max[1] * s };
  const m = modelOf(spec), S = SIZES[(m && m.id) || spec.type] || SIZES.car;
  return { halfL: (S.len / 2) * s, back: (S.len / 2) * s, halfW: (S.wid / 2) * s, H: (S.clear + S.body + S.cabin) * s };
}
const wrapDeg = (a) => Math.atan2(Math.sin(a * RAD), Math.cos(a * RAD)) * DEG;

function resolveTurretTargetAt(tgt, t, rootOf) {
  if (!tgt) return null;
  let pt = tgt;
  if (Array.isArray(tgt) && Array.isArray(tgt[0])) {
    const ks = tgt;
    if (t <= ks[0][0]) pt = ks[0][1];
    else if (t >= ks.at(-1)[0]) pt = ks.at(-1)[1];
    else {
      let i = 0;
      while (i + 1 < ks.length && ks[i + 1][0] < t) i++;
      const a = resolveTurretTargetAt(ks[i][1], t, rootOf);
      const b = resolveTurretTargetAt(ks[i + 1][1], t, rootOf);
      const u = clamp((t - ks[i][0]) / Math.max(1e-4, ks[i + 1][0] - ks[i][0]), 0, 1);
      if (a && b) return [a[0] + (b[0] - a[0]) * u, (a[1] != null && b[1] != null) ? a[1] + (b[1] - a[1]) * u : (a[1] ?? b[1] ?? null), a[2] + (b[2] - a[2]) * u];
      return a || b;
    }
  }
  if (pt && typeof pt === "object" && !Array.isArray(pt) && pt.actor && rootOf) {
    const r = rootOf(pt.actor, t);
    if (r) return [r.x + (pt.dx ?? 0), (r.y ?? 0) + (pt.dy ?? 1.1), r.z + (pt.dz ?? 0)];
    return null;
  }
  if (Array.isArray(pt) && pt.length >= 2) {
    return pt.length >= 3 ? [pt[0], pt[1], pt[2]] : [pt[0], null, pt[1]];
  }
  return null;
}

function solveTurretAimAngles(v, g, tgtPos, t) {
  const jt = g?.joints?.turret;
  if (!jt || !tgtPos) return null;
  const p = plainAt(v, t);
  const gs = vehicleGroundSeat(v, p.x, p.z, p.yaw);
  const q = new THREE.Quaternion().setFromAxisAngle(Y, p.yaw);
  if (gs) q.multiply(new THREE.Quaternion().setFromAxisAngle(X, gs.pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, gs.roll));
  q.multiply(new THREE.Quaternion().setFromAxisAngle(X, p.pitch || 0)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, p.roll || 0));
  const pos = new THREE.Vector3(p.x, (p.y || 0) + (gs ? gs.y : 0), p.z);
  const sc = vehicleScale(v) || 1;
  const ty = tgtPos[1] != null ? tgtPos[1] : pos.y + (jt.pivot[1] + 0.35) * sc;
  const loc = new THREE.Vector3(tgtPos[0], ty, tgtPos[2]).sub(pos).applyQuaternion(q.invert()).divideScalar(sc);
  const dx = loc.x - jt.pivot[0], dz = loc.z - jt.pivot[2];
  const turDeg = clamp(wrapDeg(Math.atan2(dx, dz) * DEG), jt.min ?? -135, jt.max ?? 135);
  let gunDeg = g.joints.gun ? (g.joints.gun.rest ?? 0) : 0;
  if (g.joints.gun && tgtPos[1] != null) {
    const jg = g.joints.gun;
    const gp = new THREE.Vector3(...jg.pivot).sub(new THREE.Vector3(...jt.pivot))
      .applyAxisAngle(new THREE.Vector3(...jt.axis).normalize(), turDeg * RAD)
      .add(new THREE.Vector3(...jt.pivot));
    const dh = Math.hypot(loc.x - gp.x, loc.z - gp.z);
    gunDeg = clamp(Math.atan2(loc.y - gp.y, Math.max(0.5, dh)) * DEG, jg.min ?? -10, jg.max ?? 40);
  }
  return { turDeg, gunDeg };
}

function attachVehicleTurretAndRecoil(v, fx = null, rootOf = null) {
  if (!v) return;
  TURRET_ATTACHED.add(v);
  RECOIL_EV.delete(v);
  const g = vehicleGeo(v), m = modelOf(v);
  const isTank = m?.id === "military" && m.params?.variant === "tank";
  const isApc = m?.id === "military" && m.params?.variant === "apc";

  // 1) Collect firing events (`tank_fire`, `cannon_fire`, `apc_fire`, `turret_fire` in fx + `v.fire`)
  const fireEvs = [
    ...((fx || []).filter((e) => e && e.vehicle === v.id && /^(tank_fire|cannon_fire|apc_fire|turret_fire)$/.test(e.kind))),
    ...(Array.isArray(v.fire) ? v.fire : v.fire ? [v.fire] : []),
  ].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));

  const rawRecoils = [];
  const fireTargets = [];
  for (const e of fireEvs) {
    const heavy = e.kind === "tank_fire" || e.kind === "cannon_fire" || (e.kind !== "apc_fire" && isTank);
    const bursts = Math.max(1, e.bursts ?? 1);
    const rate = e.rate ?? (heavy ? 2.2 : 0.16);
    const tFirst = e.t ?? 0;
    const tLast = tFirst + (bursts - 1) * rate;
    const dist = e.recoil ?? (g?.gun?.maxRecoil ? g.gun.maxRecoil * 0.92 : heavy ? 0.42 : 0.14);
    const dur = e.recoilDur ?? (heavy ? 0.62 : 0.15);
    const peakT = heavy ? 0.045 : 0.024;
    for (let bi = 0; bi < bursts; bi++) {
      rawRecoils.push({
        t: tFirst + bi * rate,
        dist,
        dur,
        peakT,
        isTank: heavy,
        pitchKick: e.pitchKick ?? (heavy ? 0.032 : 0.008),
        rollKick: e.rollKick ?? (heavy ? 0.026 : 0.006),
        gunJump: e.gunJump ?? (heavy ? 1.5 : 0.45),
        turRad: 0,
      });
    }
    if (e.target != null || e.yaw != null || e.gunPitch != null) {
      fireTargets.push({
        tFirst,
        tLast,
        lead: e.lead ?? (heavy ? 1.5 : 0.85),
        hold: e.hold ?? (heavy ? 0.75 : 0.50),
        target: e.target ?? null,
        yaw: e.yaw ?? null,
        gunPitch: e.gunPitch ?? null,
      });
    }
  }

  // 2) Turret & gun auto-aiming (water_cannon legacy + military tank/apc combat + v.turret target/sweep/scan)
  const wc = (fx || []).filter((e) => e && e.kind === "water_cannon" && e.vehicle === v.id).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  if (wc.length && !(v.joints && v.joints.turret)) {
    const keys = [];
    for (const e of wc) {
      const t0 = e.t ?? 0, t1 = e.until ?? t0 + 8;
      if (Array.isArray(e.sweep)) {
        for (const k of e.sweep) keys.push(k);
      } else if (e.sweep && typeof e.sweep === "object") {
        const a0 = e.sweep.a0 ?? -35, a1 = e.sweep.a1 ?? 35, freq = e.sweep.freq ?? 0.35, dt = 0.2;
        for (let tt = t0; tt <= t1 + 1e-4; tt += dt) {
          const k = 0.5 - 0.5 * Math.cos((tt - t0) * freq * Math.PI * 2);
          keys.push([tt, clamp(a0 + (a1 - a0) * k, -90, 90), "linear"]);
        }
      } else if (Array.isArray(e.target)) {
        for (let tt = t0; tt <= t1 + 1e-4; tt += 0.25) {
          const tgt = resolveTurretTargetAt(e.target, tt, rootOf);
          if (!tgt) continue;
          const p = plainAt(v, tt), ang = Math.atan2(tgt[0] - p.x, tgt[2] - p.z) - p.yaw;
          const deg = Math.atan2(Math.sin(ang), Math.cos(ang)) * DEG;
          keys.push([tt, clamp(deg, -90, 90), "linear"]);
        }
      }
    }
    if (keys.length) setAutoJoint(v, "turret", keys);
  } else if (g?.joints?.turret) {
    const tCfg = (v.turret && typeof v.turret === "object" && !Array.isArray(v.turret)) ? v.turret : null;
    const hasAutoTurret = !!(tCfg && (tCfg.target || tCfg.sweep || tCfg.scan));
    if ((fireTargets.length || hasAutoTurret) && !((v.joints && v.joints.turret) && (v.joints && v.joints.gun))) {
      const jt = g.joints.turret;
      const jg = g.joints.gun || null;
      const maxRate = tCfg?.maxRate ?? (isTank ? 42 : isApc ? 80 : 90);
      const gunRate = tCfg?.gunRate ?? (isTank ? 28 : 55);
      let maxT = Math.max(12, tCfg?.t1 ?? 0);
      for (const k of v.path || []) if (k?.t > maxT) maxT = k.t + 1;
      for (const ft of fireTargets) maxT = Math.max(maxT, ft.tLast + ft.hold + 1);
      const dt = 0.08;
      const N = Math.ceil(maxT / dt) + 1;

      // Build lead-adjusted active windows for firing targets
      const windows = [];
      let prevEnd = 0;
      for (const ft of fireTargets) {
        let needLead = ft.lead;
        if (ft.target) {
          const tp = resolveTurretTargetAt(ft.target, ft.tFirst, rootOf);
          const ang = tp ? solveTurretAimAngles(v, g, tp, ft.tFirst) : null;
          if (ang) needLead = Math.max(needLead, Math.abs(ang.turDeg - (jt.rest ?? 0)) / Math.max(10, maxRate) + 0.28);
        }
        const tAim0 = Math.max(prevEnd, ft.tFirst - needLead);
        const tEnd = ft.tLast + ft.hold;
        windows.push({ ...ft, tAim0, tEnd });
        prevEnd = ft.tLast + 0.12;
      }

      const desTur = new Float64Array(N);
      const desGun = new Float64Array(N);
      const restTur = tCfg?.rest ?? jt.rest ?? 0;
      const restGun = tCfg?.gunPitch != null && typeof tCfg.gunPitch === "number" ? tCfg.gunPitch : (jg?.rest ?? 0);

      for (let i = 0; i < N; i++) {
        const tt = i * dt;
        let td = restTur, gd = restGun;
        const win = windows.find((w) => tt >= w.tAim0 && tt <= w.tEnd)
          || windows.filter((w) => tt > w.tEnd).at(-1)
          || null;
        if (win && tt <= win.tEnd) {
          if (win.target) {
            const tp = resolveTurretTargetAt(win.target, tt, rootOf);
            const ang = tp ? solveTurretAimAngles(v, g, tp, tt) : null;
            if (ang) { td = ang.turDeg; gd = ang.gunDeg; }
          }
          if (win.yaw != null) td = clamp(win.yaw, jt.min ?? -135, jt.max ?? 135);
          if (win.gunPitch != null && jg) gd = clamp(win.gunPitch, jg.min ?? -10, jg.max ?? 40);
        } else if (tCfg?.target) {
          const tp = resolveTurretTargetAt(tCfg.target, tt, rootOf);
          const ang = tp ? solveTurretAimAngles(v, g, tp, tt) : null;
          if (ang) { td = ang.turDeg; gd = ang.gunDeg; }
          if (typeof tCfg.gunPitch === "number" && jg) gd = clamp(tCfg.gunPitch, jg.min ?? -10, jg.max ?? 40);
        } else if (tCfg?.sweep) {
          if (Array.isArray(tCfg.sweep)) td = clamp(easeKeys(tCfg.sweep, tt, restTur), jt.min ?? -135, jt.max ?? 135);
          else {
            const a0 = tCfg.sweep.a0 ?? -35, a1 = tCfg.sweep.a1 ?? 35, freq = tCfg.sweep.freq ?? 0.25;
            const k = 0.5 - 0.5 * Math.cos(tt * freq * Math.PI * 2);
            td = clamp(a0 + (a1 - a0) * k, jt.min ?? -135, jt.max ?? 135);
          }
        } else if (tCfg?.scan) {
          const sc = tCfg.scan === true ? {} : tCfg.scan;
          const a0 = sc.a0 ?? -30, a1 = sc.a1 ?? 30, period = Math.max(1.5, sc.period ?? 7.0);
          const k = 0.5 - 0.5 * Math.cos((tt / period) * Math.PI * 2);
          td = clamp(a0 + (a1 - a0) * k, jt.min ?? -135, jt.max ?? 135);
          if (sc.gunPitch != null && jg) gd = clamp(sc.gunPitch, jg.min ?? -10, jg.max ?? 40);
        } else if (win) {
          // Hold last firing aim smoothly until end or next window
          const tp = win.target ? resolveTurretTargetAt(win.target, win.tEnd, rootOf) : null;
          const ang = tp ? solveTurretAimAngles(v, g, tp, tt) : null;
          if (ang) { td = ang.turDeg; gd = ang.gunDeg; }
          if (win.yaw != null) td = clamp(win.yaw, jt.min ?? -135, jt.max ?? 135);
          if (win.gunPitch != null && jg) gd = clamp(win.gunPitch, jg.min ?? -10, jg.max ?? 40);
        }
        desTur[i] = td;
        desGun[i] = gd;
      }

      // Slew-rate limit with smooth approach damping
      const turKeys = [];
      const gunKeys = [];
      let curTur = (windows[0]?.tAim0 === 0 || tCfg?.target) ? desTur[0] : restTur;
      let curGun = (windows[0]?.tAim0 === 0 || tCfg?.target) ? desGun[0] : restGun;
      const maxStep = maxRate * dt;
      const maxGStep = gunRate * dt;
      for (let i = 0; i < N; i++) {
        const tt = +(i * dt).toFixed(3);
        const errT = desTur[i] - curTur;
        const stepT = Math.abs(errT) < maxStep * 1.4 ? errT * 0.65 : Math.sign(errT) * maxStep;
        curTur = clamp(curTur + stepT, jt.min ?? -135, jt.max ?? 135);
        turKeys.push([tt, curTur, "linear"]);
        if (jg) {
          const errG = desGun[i] - curGun;
          const stepG = Math.abs(errG) < maxGStep * 1.4 ? errG * 0.65 : Math.sign(errG) * maxGStep;
          curGun = clamp(curGun + stepG, jg.min ?? -10, jg.max ?? 40);
          gunKeys.push([tt, curGun, "linear"]);
        }
      }
      if (!(v.joints && v.joints.turret) && turKeys.length) setAutoJoint(v, "turret", turKeys);
      if (jg && !(v.joints && v.joints.gun) && gunKeys.length) setAutoJoint(v, "gun", gunKeys);
    }
  }

  // 3) Finalize recoil impulses with precomputed turret azimuth (avoids recursion in vehicleAt)
  if (rawRecoils.length) {
    for (const rc of rawRecoils) {
      const turDeg = g?.joints?.turret ? jointAt(v, "turret", rc.t, plainAt(v, rc.t)) : 0;
      rc.turRad = turDeg * RAD;
    }
    RECOIL_EV.set(v, rawRecoils);
  }
}

/** Barrel recoil slide distance (metres >= 0 along -Z of gun) at time t. Pure & seek-safe. */
export function barrelRecoilAt(spec, t) {
  if (!spec) return 0;
  if (!TURRET_ATTACHED.has(spec) && (spec.turret || spec.fire)) attachVehicleTurretAndRecoil(spec, null, null);
  if (spec.joints?.recoil) return Math.max(0, easeKeys(spec.joints.recoil, t, 0));
  const list = RECOIL_EV.get(spec);
  if (!list || !list.length) return 0;
  let out = 0, cap = 0.5;
  for (const rc of list) {
    cap = Math.max(cap, rc.dist * 1.15);
    const dt = t - rc.t;
    if (dt < 0 || dt >= rc.dur) continue;
    let r = 0;
    if (dt < rc.peakT) {
      const u = dt / Math.max(1e-4, rc.peakT);
      r = rc.dist * (1 - (1 - u) * (1 - u));
    } else {
      const u = (dt - rc.peakT) / Math.max(1e-4, rc.dur - rc.peakT);
      r = rc.dist * Math.pow(1 - u, 2.2) * (1 + 0.16 * Math.sin(u * Math.PI));
    }
    out = Math.min(cap, Math.max(out, r) + 0.22 * Math.min(out, r));
  }
  return out;
}

function gunMuzzleJumpAt(spec, t) {
  const list = RECOIL_EV.get(spec);
  if (!list || !list.length) return 0;
  let jump = 0;
  for (const rc of list) {
    const dt = t - rc.t;
    const jDur = rc.isTank ? 0.38 : 0.12;
    if (dt > 0 && dt < jDur) {
      const u = dt / jDur;
      jump += rc.gunJump * Math.sin(Math.PI * Math.min(1, dt / 0.055)) * Math.pow(1 - u, 1.8);
    }
  }
  return jump;
}

function trackPlanOf(spec) {
  let tbl = TRACK_PLAN.get(spec);
  if (tbl) return tbl;
  const g = vehicleGeo(spec);
  if (!g?.tracks) return null;
  const entries = Object.entries(g.tracks);
  if (!entries.length) return null;
  let T0 = 0, N = 2, sdArr = null, yawArr = null;
  if (spec.curve) {
    const pl = planOf(spec);
    if (pl && pl.N >= 2) {
      T0 = pl.T0;
      N = pl.N;
      sdArr = pl.tab.sd;
      yawArr = pl.tab.yaw;
    }
  }
  if (!sdArr) {
    const P = (spec.path || []).slice().sort((a, b) => a.t - b.t);
    if (P.length >= 2) {
      T0 = P[0].t;
      const T1 = P.at(-1).t;
      N = Math.max(2, Math.ceil((T1 - T0 + 1.0) * HZ) + 2);
      sdArr = new Float64Array(N);
      yawArr = new Float64Array(N);
      for (let j = 0; j < N; j++) {
        const s = straightAt(spec, T0 + j / HZ);
        sdArr[j] = s.dist;
        yawArr[j] = s.yaw;
      }
    } else {
      tbl = { T0: 0, N: 1, tracks: Object.fromEntries(entries.map(([n]) => [n, new Float64Array([0])])) };
      TRACK_PLAN.set(spec, tbl);
      return tbl;
    }
  }
  const tracks = {};
  for (const [tName, trk] of entries) {
    const arr = new Float64Array(N);
    for (let j = 1; j < N; j++) {
      const ds = sdArr[j] - sdArr[j - 1];
      const dYaw = Math.atan2(Math.sin(yawArr[j] - yawArr[j - 1]), Math.cos(yawArr[j] - yawArr[j - 1]));
      arr[j] = arr[j - 1] + ds - dYaw * trk.x;
    }
    tracks[tName] = arr;
  }
  tbl = { T0, N, tracks };
  TRACK_PLAN.set(spec, tbl);
  return tbl;
}

/** Track scroll travel (metres) for `track_l` / `track_r` at time t, accounting for differential steering & pivot turns. */
export function trackDistAt(spec, name, t) {
  const tbl = trackPlanOf(spec);
  const arr = tbl?.tracks?.[name];
  if (!arr || arr.length < 2) return 0;
  const f = clamp((t - tbl.T0) * HZ, 0, tbl.N - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
}

/** Read the car_* / water_cannon / tank_fire / apc_fire events of `fx` onto the vehicle specs (idempotent). */
export function attachVehicleFx(vehicles, fx, rootOf = null) {
  attachVehicleHydraulics(vehicles, fx);
  for (const v of vehicles || []) {
    TRACK_PLAN.delete(v);
    attachVehicleTurretAndRecoil(v, fx, rootOf);
    const ev = (fx || []).filter((e) => e && e.vehicle === v.id && /^car_|^scrape_sparks$/.test(e.kind)).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
    if (!ev.length) { VFX.delete(v); continue; }
    const o = { states: [], soot: [], flip: null, tip: null, parts: [], events: ev };
    const blast = ev.find((e) => e.kind === "car_blast");
    for (const e of ev) {
      const t = e.t ?? 0;
      if (e.kind === "car_crash" && e.state !== false) o.states.push([t, e.state || "wrecked"]);
      if (e.kind === "car_crash" && e.crumple !== 0) o.crumple = { t, k: e.crumple ?? 0.34, side: e.side || "front" };
      if (e.kind === "car_fire") {
        const tf = t + (e.fire ?? 2.5), tEnd = Math.min(e.until ?? Infinity, blast ? blast.t : Infinity);
        const k = e.soot ?? 0.8, ramp = Math.min(8, Number.isFinite(tEnd) ? Math.max(1, tEnd - tf) : 8);
        o.soot.push([t, 0], [tf, k * 0.25], [tf + ramp, k]); // (the smoke already stains it before the flames)
      }
      if (e.kind === "car_blast") {
        o.states.push([t + 0.04, "burnt"]);
        for (const n of e.parts ?? ["hood", "door_fl"]) o.parts.push({ name: n, t });
        if (e.flip !== false) {
          const f = e.flip === true || !e.flip ? {} : e.flip, S = e.size ?? 1.3;
          const h = f.h ?? 1.7 * Math.sqrt(S), vy = Math.sqrt(2 * GRAV * h);
          // (it comes down on its roof: a burnt car has no roof panel left, its pillars fold — the body sinks to the belt line;
          //  `crush` 0 = lands on an intact roof)
          const H = vehicleBox(v).H, drop = (f.crush ?? 1) * 0.36 * H;
          o.flip = { t, side: f.side || "left", h, vy, drop, T: (vy + Math.sqrt(vy * vy + 2 * GRAV * drop)) / GRAV, dist: f.dist ?? 1.8, roll: f.roll ?? Math.PI, yawSpin: f.yawSpin ?? 0.55, pitch: f.pitch ?? 0.28 };
        }
      }
      if (e.kind === "car_tip") o.tip = { t, side: e.side || "left", dur: e.dur ?? 0.8 };
    }
    VFX.set(v, o);
  }
}
export const vehicleFx = (spec) => VFX.get(spec) || null;
/** The state the model is drawn in at t (its own `model.state`, then the events'). */
export function vehicleStateAt(spec, t) {
  const m = modelOf(spec), o = VFX.get(spec);
  let st = (m && m.params.state) || "clean";
  if (o) for (const [tt, s2] of o.states) if (t >= tt) st = s2;
  return st;
}
const QY = new THREE.Quaternion(), QX = new THREE.Quaternion(), QZ = new THREE.Quaternion();
/** The frame with the events applied (null = none at t): the flip of a blast, the fall of a tip. */
function fxFrame(spec, t, o) {
  const B = vehicleBox(spec), Yv = new THREE.Vector3(0, 1, 0), Xv = new THREE.Vector3(1, 0, 0), Zv = new THREE.Vector3(0, 0, 1);
  if (o.flip && t > o.flip.t) {
    const f = o.flip, p = vehicleAt(spec, f.t), a = t - f.t, hc = B.H / 2, sg = f.side === "right" ? 1 : -1;
    // (the middle of the box flies a ballistic arc and comes down at the same height: upright or on its roof, the middle
    //  of a box H tall is H / 2 off the ground; it rolls about its long axis the whole way)
    const side = [Math.cos(p.yaw) * -sg, -Math.sin(p.yaw) * -sg]; // the local +x (left) or -x (right), in the world
    let y, d, roll, yaw, pitch;
    if (a < f.T) {
      const u = a / f.T;
      y = hc + f.vy * a - 0.5 * GRAV * a * a;
      d = f.dist * (1 - Math.pow(1 - u, 1.4));
      roll = f.roll * u;
      yaw = f.yawSpin * u;
      pitch = f.pitch * Math.sin(Math.PI * u);
    } else {
      // (one small hop on the roof, a rock that dies away, a short slide)
      const a2 = a - f.T, vb = Math.sqrt(2 * GRAV * Math.min(0.05, f.h * 0.03)), tb = (2 * vb) / GRAV;
      y = hc - f.drop + (a2 < tb ? vb * a2 - 0.5 * GRAV * a2 * a2 : 0);
      d = f.dist + 0.45 * (1 - Math.exp(-a2 * 3.5));
      roll = f.roll + 0.14 * Math.exp(-a2 * 4.5) * Math.sin(a2 * 13);
      yaw = f.yawSpin + 0.08 * (1 - Math.exp(-a2 * 3));
      pitch = 0.05 * Math.exp(-a2 * 5) * Math.sin(a2 * 11);
    }
    // (it rolls the way it is thrown: the roof goes over toward the side it flies to)
    const q = new THREE.Quaternion().setFromAxisAngle(Yv, p.yaw + yaw).multiply(QX.setFromAxisAngle(Xv, pitch)).multiply(QZ.setFromAxisAngle(Zv, sg * roll));
    const C = new THREE.Vector3(p.x + side[0] * d, y, p.z + side[1] * d);
    return { pos: C.sub(new THREE.Vector3(0, hc, 0).applyQuaternion(q)), quat: q };
  }
  if (o.tip && t > o.tip.t) {
    const f = o.tip, p = vehicleAt(spec, t), a = t - f.t, u = Math.min(1, a / f.dur), sg = f.side === "right" ? 1 : -1;
    // (it goes over about the wheels' edge on that side, slowly then faster — gravity — and rocks once on the door panels)
    let phi = (Math.PI / 2) * u * u;
    if (u >= 1) { const a2 = a - f.dur; phi = Math.PI / 2 - 0.1 * Math.exp(-a2 * 6) * Math.abs(Math.sin(a2 * 15)); }
    const qy = new THREE.Quaternion().setFromAxisAngle(Yv, p.yaw), qz = new THREE.Quaternion().setFromAxisAngle(Zv, sg * phi);
    const piv = new THREE.Vector3(-sg * B.halfW, 0, 0);
    const off = piv.clone().sub(piv.clone().applyQuaternion(qz)).applyQuaternion(qy);
    return { pos: new THREE.Vector3(p.x, 0, p.z).add(off), quat: qy.multiply(qz) };
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// The old straight runs (no `curve`) — unchanged (3D y/alt supported when present)
// ---------------------------------------------------------------------------------------------------------------------
const keyXZ = (k) => (Array.isArray(k?.pos) ? (k.pos.length >= 3 ? [k.pos[0], k.pos[2]] : [k.pos[0], k.pos[1]]) : [0, 0]);
const keyY = (k) => (k?.y ?? k?.alt ?? (Array.isArray(k?.pos) && k.pos.length >= 3 ? k.pos[1] : 0));

function straightAt(spec, t) {
  const P = spec.path || [];
  if (!P.length) return { x: 0, y: keyY(spec), z: 0, yaw: spec.yaw ?? 0, speed: 0, dist: 0 };
  const at = (tt) => {
    const p0 = keyXZ(P[0]), y0 = keyY(P[0]);
    if (tt <= P[0].t) return { x: p0[0], y: y0, z: p0[1], i: 0 };
    for (let i = 0; i + 1 < P.length; i++) {
      if (tt <= P[i + 1].t) {
        let k = (tt - P[i].t) / Math.max(1e-6, P[i + 1].t - P[i].t);
        if (spec.ease === "brake" && i === P.length - 2) k = 1 - (1 - k) * (1 - k);
        else if (spec.ease === "smooth") k = smooth(k);
        const a = keyXZ(P[i]), b = keyXZ(P[i + 1]), ya = keyY(P[i]), yb = keyY(P[i + 1]);
        return { x: a[0] + (b[0] - a[0]) * k, y: ya + (yb - ya) * k, z: a[1] + (b[1] - a[1]) * k, i };
      }
    }
    const L = P[P.length - 1], lp = keyXZ(L);
    return { x: lp[0], y: keyY(L), z: lp[1], i: P.length - 2 };
  };
  const a = at(t), b = at(t + 1 / 120), c = at(Math.max(P[0].t, t - 1 / 120));
  const i = Math.max(0, Math.min(P.length - 2, a.i));
  const pa = P.length > 1 ? keyXZ(P[i]) : [0, 0], pb = P.length > 1 ? keyXZ(P[i + 1]) : [0, 0];
  const yaw = P.length > 1 && Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) > 1e-4 ? Math.atan2(pb[0] - pa[0], pb[1] - pa[1]) : spec.yaw ?? 0;
  let dist = 0;
  for (let j = 0; j < i; j++) {
    const u = keyXZ(P[j]), v = keyXZ(P[j + 1]);
    dist += Math.hypot(v[0] - u[0], v[1] - u[1]);
  }
  dist += Math.hypot(a.x - pa[0], a.z - pa[1]);
  return { x: a.x, y: a.y, z: a.z, yaw, speed: Math.hypot(b.x - c.x, b.z - c.z) * 60, dist };
}

// ---------------------------------------------------------------------------------------------------------------------
// Curves (wave 6)
// ---------------------------------------------------------------------------------------------------------------------
const PLAN = new WeakMap();

/** A drive line through keys: straight runs joined by rounded corners (a cubic Bézier fillet each, `round` metres back
 *  from the corner along both runs — its curvature is 0 where it meets the runs, so the steering eases in and out).
 *  -> { pts: [{ x, z }], keyIdx: [sample index of each key: the key itself at the ends, the middle of its fillet inside] } */
function driveLine(keys, roundDefault, per = 36) {
  // (keys that repeat a place — a vehicle that waits — share one point of the line)
  const P = [], R = [], map = [];
  for (const k of keys) {
    const last = P.at(-1);
    if (!last || Math.hypot(k.pos[0] - last[0], k.pos[1] - last[1]) > 1e-4) {
      P.push(k.pos);
      R.push(k.round);
    }
    map.push(P.length - 1);
  }
  // (a point on the straight between its neighbours is a pass-through: it times the drive, it is not a corner — the
  //  corners round off as if it was not there)
  const turn = (a, b, c) => {
    const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1];
    return Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz));
  };
  const pass = P.map((p, i) => i > 0 && i < P.length - 1 && turn(P[i - 1], p, P[i + 1]) < 0.012);
  const corner = P.map((p, i) => i).filter((i) => !pass[i]);
  const out = [{ x: P[0][0], z: P[0][1] }];
  const at = new Array(P.length).fill(0);
  if (P.length === 1) return { pts: out, keyIdx: map.map(() => 0) };
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const along = (a, b, d) => { const l = len(a, b) || 1; return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]; };
  const line = (a, b) => {
    const n = Math.max(1, Math.ceil(len(a, b) / 0.25));
    for (let k = 1; k <= n; k++) out.push({ x: a[0] + ((b[0] - a[0]) * k) / n, z: a[1] + ((b[1] - a[1]) * k) / n });
  };
  let from = P[0];
  for (let c = 1; c < corner.length - 1; c++) {
    const i = corner[c], pi = P[corner[c - 1]], ni = P[corner[c + 1]];
    const r = Math.min(R[i] ?? roundDefault, 0.48 * len(pi, P[i]), 0.48 * len(P[i], ni));
    const A = along(P[i], pi, r), B = along(P[i], ni, r);
    line(from, A);
    const c1 = [A[0] + (P[i][0] - A[0]) * 0.72, A[1] + (P[i][1] - A[1]) * 0.72], c2 = [B[0] + (P[i][0] - B[0]) * 0.72, B[1] + (P[i][1] - B[1]) * 0.72];
    for (let k = 1; k <= per; k++) {
      const u = k / per, w = 1 - u;
      out.push({ x: w * w * w * A[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * B[0], z: w * w * w * A[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * B[1] });
      if (k === per / 2) at[i] = out.length - 1;
    }
    from = B;
  }
  line(from, P.at(-1));
  at[P.length - 1] = out.length - 1;
  // a pass-through key = the sample nearest to it (they are 25 cm apart on a straight), never before the key ahead of it
  for (let i = 1; i < P.length - 1; i++) {
    if (!pass[i]) continue;
    let best = at[i - 1], bd = Infinity;
    for (let k = at[i - 1]; k < out.length; k++) {
      const d = Math.hypot(out[k].x - P[i][0], out[k].z - P[i][1]);
      if (d < bd) { bd = d; best = k; }
      if (d > bd + 1) break;
    }
    at[i] = best;
  }
  return { pts: out, keyIdx: map.map((u) => at[u]) };
}

/** Monotone cubic Hermite through (ts[i], ss[i]) with end-slope rules -> { at(t), d(t) }. */
function monotone(ts, ss, m0Zero, mnZero, vKeys) {
  const n = ts.length;
  const h = [], d = [];
  for (let i = 0; i + 1 < n; i++) {
    h.push(Math.max(1e-6, ts[i + 1] - ts[i]));
    d.push((ss[i + 1] - ss[i]) / h[i]);
  }
  const m = new Array(n).fill(0);
  if (n > 1) {
    m[0] = m0Zero ? 0 : d[0];
    m[n - 1] = mnZero ? 0 : d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else {
        const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    for (let i = 0; i < n; i++) if (vKeys[i] != null) m[i] = vKeys[i];
    // (keep it monotone: a key speed that would overshoot is cut to 3 x the secant)
    for (let i = 0; i + 1 < n; i++) {
      if (Math.abs(d[i]) < 1e-9) m[i] = m[i + 1] = 0;
      else {
        m[i] = clamp(m[i], 0, 3 * d[i]);
        m[i + 1] = clamp(m[i + 1], 0, 3 * d[i]);
      }
    }
  }
  const seg = (t) => {
    let i = 0;
    while (i < n - 2 && t > ts[i + 1]) i++;
    return i;
  };
  return {
    at(t) {
      if (n === 1 || t <= ts[0]) return ss[0];
      if (t >= ts[n - 1]) return ss[n - 1];
      const i = seg(t), u = (t - ts[i]) / h[i], u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ss[i] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * ss[i + 1] + (u3 - u2) * h[i] * m[i + 1];
    },
  };
}

/** Signed monotone cubic Hermite through (ts[i], ys[i]) — supports both ascent and descent without overshoot. */
function monotoneSigned(ts, ys, m0Zero = true, mnZero = true) {
  const n = ts.length;
  const h = [], d = [];
  for (let i = 0; i + 1 < n; i++) {
    h.push(Math.max(1e-6, ts[i + 1] - ts[i]));
    d.push((ys[i + 1] - ys[i]) / h[i]);
  }
  const m = new Array(n).fill(0);
  if (n > 1) {
    m[0] = m0Zero ? 0 : d[0];
    m[n - 1] = mnZero ? 0 : d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else {
        const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    for (let i = 0; i + 1 < n; i++) {
      if (Math.abs(d[i]) < 1e-9) m[i] = m[i + 1] = 0;
      else {
        const lo = Math.min(0, 3 * d[i]), hi = Math.max(0, 3 * d[i]);
        m[i] = clamp(m[i], lo, hi);
        m[i + 1] = clamp(m[i + 1], lo, hi);
      }
    }
  }
  const seg = (t) => {
    let i = 0;
    while (i < n - 2 && t > ts[i + 1]) i++;
    return i;
  };
  return {
    at(t) {
      if (n === 1 || t <= ts[0]) return ys[0];
      if (t >= ts[n - 1]) return ys[n - 1];
      const i = seg(t), u = (t - ts[i]) / h[i], u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h[i] * m[i + 1];
    },
  };
}

/** The driving plan of a curve spec: tables at 120 Hz. */
function planOf(spec) {
  let pl = PLAN.get(spec);
  if (pl) return pl;
  const P = (spec.path || []).slice().sort((a, b) => a.t - b.t);
  const isAir = IS_AIRCRAFT(spec);
  const p0xz = P.length ? keyXZ(P[0]) : [0, 0];
  const p0y = P.length ? keyY(P[0]) : keyY(spec);
  const hasXZ = P.some((k) => { const xz = keyXZ(k); return Math.hypot(xz[0] - p0xz[0], xz[1] - p0xz[1]) > 1e-4; });
  const hasY = P.some((k) => Math.abs(keyY(k) - p0y) > 1e-4);
  const hasYaw = P.some((k) => k.yaw != null);
  // (parked: fewer than two different places — vehicleAt stands it at the first)
  if (!P.length || (!hasXZ && !hasY && !hasYaw)) {
    pl = { N: 0, T0: 0 };
    PLAN.set(spec, pl);
    return pl;
  }
  const rev = spec.reverse || [];
  const inRev = (t) => rev.some(([a, b]) => t > a && t < b);
  const geo = vehicleGeo(spec), sc = vehicleScale(spec), isBoat = IS_WATERCRAFT(spec);
  const L = isBoat ? (geo ? Math.max(1.6, (geo.front + geo.back) * 0.52 * sc) : 2.6) : (geo ? geo.wheelbase * sc : 2.6);
  const T0 = P[0].t, T1 = P.at(-1).t;
  const SETTLE = P.length > 1 ? 1.5 : 0;
  const N = Math.max(2, Math.ceil((T1 - T0 + SETTLE) * HZ) + 2);
  const tab = { x: [], y: [], z: [], yaw: [], s: [], sd: [], speed: [], steer: [], roll: [], pitch: [], k: [], acc: [], vy: [], ay: [] };
  const yCurve = monotoneSigned(P.map((k) => k.t), P.map((k) => keyY(k)), true, true);
  if (!hasXZ) {
    // stationary in XZ (e.g. vertical helicopter takeoff / hover / landing / yawing in place)
    const yawKeys = P.filter((k) => k.yaw != null);
    const yaw0 = yawKeys.length ? yawKeys[0].yaw : (spec.yaw ?? 0);
    const yawUnwrapped = [yaw0];
    for (let i = 1; i < yawKeys.length; i++) {
      const prev = yawUnwrapped[i - 1];
      yawUnwrapped.push(prev + Math.atan2(Math.sin(yawKeys[i].yaw - prev), Math.cos(yawKeys[i].yaw - prev)));
    }
    const yawCurve = yawKeys.length > 1 ? monotoneSigned(yawKeys.map((k) => k.t), yawUnwrapped, true, true) : null;
    for (let j = 0; j < N; j++) {
      const t = T0 + j / HZ;
      tab.x.push(p0xz[0]);
      tab.z.push(p0xz[1]);
      tab.y.push(yCurve.at(t));
      tab.yaw.push(yawCurve ? yawCurve.at(t) : yaw0);
      tab.s.push(0); tab.sd.push(0); tab.k.push(0); tab.speed.push(0); tab.acc.push(0); tab.steer.push(0);
    }
  } else {
    // legs: split at `stop` keys and at keys that start / end a reverse window (nearest key)
    const cut = new Set();
    P.forEach((k, i) => { if (k.stop && i > 0 && i < P.length - 1) cut.add(i); });
    for (const [a, b] of rev) for (const tt of [a, b]) {
      let best = -1, bd = 0.26;
      P.forEach((k, i) => { if (i > 0 && i < P.length - 1 && Math.abs(k.t - tt) < bd) { bd = Math.abs(k.t - tt); best = i; } });
      if (best > 0) cut.add(best);
    }
    const idx = [0, ...[...cut].sort((a, b) => a - b), P.length - 1];
    // samples along each leg: { x, z, s (cumulative over all legs), head (travel direction), leg }
    const S = [];
    const legs = [];
    let s0 = 0;
    for (let l = 0; l + 1 < idx.length; l++) {
      const keys = P.slice(idx[l], idx[l + 1] + 1).map((k) => ({ ...k, pos: keyXZ(k) }));
      if (keys.length < 2) continue;
      const { pts: smp, keyIdx } = driveLine(keys, spec.round ?? 4);
      const first = S.length;
      let s = s0;
      smp.forEach((p, i) => {
        if (i) s += Math.hypot(p.x - smp[i - 1].x, p.z - smp[i - 1].z);
        S.push({ x: p.x, z: p.z, s, leg: legs.length });
      });
      const ks = keyIdx.map((i) => S[first + i].s);
      const midT = (keys[0].t + keys.at(-1).t) / 2;
      const back = inRev(midT);
      const firstLeg = l === 0, lastLeg = l + 2 === idx.length;
      const zeroStart = !firstLeg || spec.ease === "smooth" || spec.ease === "start";
      const zeroEnd = !lastLeg || spec.ease === "smooth" || spec.ease === "brake";
      legs.push({ t0: keys[0].t, t1: keys.at(-1).t, i0: first, i1: S.length - 1, back, time: monotone(keys.map((k) => k.t), ks, zeroStart, zeroEnd, keys.map((k) => k.v ?? null)) });
      s0 = s;
    }
    // heading of travel per sample (central difference), unwrapped; curvature dθ/ds over ±0.4 m
    for (let i = 0; i < S.length; i++) {
      let a = i, b = i;
      while (b < S.length - 1 && S[b + 1].leg === S[i].leg && S[b].s - S[i].s < 0.05) b++;
      while (a > 0 && S[a - 1].leg === S[i].leg && S[i].s - S[a].s < 0.05) a--;
      if (S[b].s - S[a].s < 1e-6) { S[i].head = i ? S[i - 1].head : 0; continue; }
      S[i].head = Math.atan2(S[b].x - S[a].x, S[b].z - S[a].z);
    }
    for (let i = 1; i < S.length; i++) {
      if (S[i].leg !== S[i - 1].leg) continue;
      S[i].head = S[i - 1].head + Math.atan2(Math.sin(S[i].head - S[i - 1].head), Math.cos(S[i].head - S[i - 1].head));
    }
    for (let i = 0; i < S.length; i++) {
      let a = i, b = i;
      while (a > 0 && S[a - 1].leg === S[i].leg && S[i].s - S[a - 1].s < 0.4) a--;
      while (b < S.length - 1 && S[b + 1].leg === S[i].leg && S[b + 1].s - S[i].s < 0.4) b++;
      S[i].k = b > a && S[b].s > S[a].s ? (S[b].head - S[a].head) / (S[b].s - S[a].s) : 0;
    }
    const sampleAt = (s) => {
      let lo = 0, hi = S.length - 1;
      if (s <= S[0].s) return { ...S[0] };
      if (s >= S[hi].s) return { ...S[hi] };
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (S[m].s <= s) lo = m;
        else hi = m;
      }
      const A = S[lo], B = S[hi], k = (s - A.s) / Math.max(1e-9, B.s - A.s);
      if (A.leg !== B.leg) return { ...A };
      return { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, s, head: A.head + (B.head - A.head) * k, k: A.k + (B.k - A.k) * k, leg: A.leg };
    };
    const legAt = (t) => legs.find((g) => t >= g.t0 && t <= g.t1) || (t < T0 ? legs[0] : legs.at(-1));
    let sd = 0, prevS = null;
    for (let j = 0; j < N; j++) {
      const t = T0 + j / HZ;
      const g = legAt(t);
      const s = g ? g.time.at(clamp(t, g.t0, g.t1)) : 0;
      const p = sampleAt(s);
      const back = g ? g.back : false;
      let yaw = p.head + (back ? Math.PI : 0);
      if (j && Math.abs(yaw - tab.yaw[j - 1]) > Math.PI) yaw = tab.yaw[j - 1] + Math.atan2(Math.sin(yaw - tab.yaw[j - 1]), Math.cos(yaw - tab.yaw[j - 1]));
      if (prevS != null) sd += (s - prevS) * (back ? -1 : 1);
      prevS = s;
      tab.x.push(p.x); tab.y.push(yCurve.at(t)); tab.z.push(p.z); tab.yaw.push(yaw); tab.s.push(s); tab.sd.push(sd);
      tab.k.push((back ? -1 : 1) * (p.k || 0));
    }
    // speeds (m/s, signed by the body: backing = negative), smoothed acceleration
    for (let j = 0; j < N; j++) {
      const a = Math.max(0, j - 1), b = Math.min(N - 1, j + 1);
      tab.speed.push(b > a ? ((tab.sd[b] - tab.sd[a]) * HZ) / (b - a) : 0);
    }
    for (let j = 0; j < N; j++) {
      const a = Math.max(0, j - 12), b = Math.min(N - 1, j + 12);
      tab.acc.push(b > a ? ((tab.speed[b] - tab.speed[a]) * HZ) / (b - a) : 0);
    }
  }
  for (let j = 0; j < N; j++) {
    const a = Math.max(0, j - 1), b = Math.min(N - 1, j + 1);
    tab.vy.push(b > a ? ((tab.y[b] - tab.y[a]) * HZ) / (b - a) : 0);
  }
  for (let j = 0; j < N; j++) {
    const a = Math.max(0, j - 12), b = Math.min(N - 1, j + 12);
    tab.ay.push(b > a ? ((tab.vy[b] - tab.vy[a]) * HZ) / (b - a) : 0);
  }
  const ema = (arr, tau) => {
    const a = 1 - Math.exp(-1 / (HZ * tau));
    const f = arr.slice();
    for (let j = 1; j < f.length; j++) f[j] = f[j - 1] + (f[j] - f[j - 1]) * a;
    for (let j = f.length - 2; j >= 0; j--) f[j] = f[j + 1] + (f[j] - f[j + 1]) * a;
    return f;
  };
  if (hasXZ) {
    // steering: front-wheel angle of a bicycle model from the body curvature, smoothed both ways (no lag, no snap)
    const raw = tab.k.map((k) => clamp(Math.atan(L * k), -0.61, 0.61));
    tab.steer = ema(raw, 0.12);
  }
  // body roll out of a turn (lateral acceleration v² κ), dive on the brake / squat on the throttle — a few degrees at most
  const latK = spec.roll === false ? 0 : 0.012, lonK = spec.pitch === false ? 0 : 0.006;
  // (a two-wheeler leans INTO the turn instead: atan(v² κ / g), up to 42° — wave 6c)
  // (watercraft: planing craft lean INTO turns + squat bow-up on throttle; displacement hulls heel gently outward)
  // (aircraft / helicopter: accelerates nose-DOWN (+pitch), flares nose-UP (-pitch) on decel, banks INTO turns)
  if (isAir) {
    const isFW = IS_FIXED_WING(spec);
    if (isFW) {
      const fev = computeFlightEvents(T0, tab, spec._ground, spec);
      tab._planeEvents = fev;
      const bankK = spec.bankScale ?? 1.0;
      tab.roll = ema(tab.speed.map((v, j) => {
        if (spec.roll === false) return 0;
        const gy = spec._ground ? spec._ground(tab.x[j], tab.z[j]) : 0;
        const airK = clamp((tab.y[j] - (Number.isFinite(gy) ? gy : 0)) / 0.45, 0, 1);
        const lat = v * v * tab.k[j];
        return airK * clamp(-Math.atan((lat / 9.81) * bankK), -0.65, 0.65);
      }), 0.24);
      const vrPitch = -(spec.vrPitch ?? 0.14);
      const flarePitch = -(spec.flarePitch ?? 0.11);
      const aoaCruise = -(spec.aoaCruise ?? 0.025);
      tab.pitch = ema(tab.speed.map((v, j) => {
        if (spec.pitch === false) return 0;
        const t = T0 + j / HZ;
        const gy = spec._ground ? spec._ground(tab.x[j], tab.z[j]) : 0;
        const agl = tab.y[j] - (Number.isFinite(gy) ? gy : 0);
        const airK = clamp(agl / 0.35, 0, 1);
        const vy = tab.vy[j];
        const gamma = -Math.atan2(vy, Math.max(Math.abs(v), 2.5));
        let airPitch = clamp(gamma + aoaCruise, -0.36, 0.24);
        let gndPitch = 0;
        for (const tk of fev.takeoffs) {
          if (t >= tk.tVr && t <= tk.tLift + 1.0) {
            const kUp = smooth(clamp((t - tk.tVr) / Math.max(0.4, tk.tLift - tk.tVr), 0, 1));
            const kBlend = 1 - smooth(clamp((t - tk.tLift) / 0.85, 0, 1));
            gndPitch = Math.min(gndPitch, vrPitch * kUp * kBlend);
            if (t >= tk.tLift - 0.1) airPitch = Math.min(airPitch, vrPitch * kBlend + airPitch * (1 - kBlend));
          }
        }
        for (const ld of fev.landings) {
          if (t >= ld.tFlare && t <= ld.tTouch) {
            const kFl = smooth(clamp((t - ld.tFlare) / Math.max(0.4, ld.tTouch - ld.tFlare), 0, 1));
            airPitch = airPitch * (1 - kFl) + flarePitch * kFl;
          } else if (t > ld.tTouch && t <= ld.tDerotEnd) {
            const kDer = 1 - smooth(clamp((t - ld.tTouch) / Math.max(0.4, ld.tDerotEnd - ld.tTouch), 0, 1));
            gndPitch = Math.min(gndPitch, flarePitch * kDer);
          }
        }
        return clamp(airPitch * airK + gndPitch * (1 - airK * 0.5), -0.38, 0.24);
      }), 0.22);
    } else {
      const accelK = spec.pitchAccel ?? 0.044, cruiseK = spec.pitchCruise ?? 0.016, bankK = spec.bankScale ?? 0.95;
      tab.roll = ema(tab.speed.map((v, j) => {
        if (spec.roll === false) return 0;
        const gy = spec._ground ? spec._ground(tab.x[j], tab.z[j]) : 0;
        const airK = clamp((tab.y[j] - (Number.isFinite(gy) ? gy : 0)) / 0.35, 0, 1);
        const lat = v * v * tab.k[j];
        return airK * clamp(-Math.atan((lat / 9.81) * bankK), -0.58, 0.58);
      }), 0.22);
      tab.pitch = ema(tab.acc.map((a, j) => {
        if (spec.pitch === false) return 0;
        const gy = spec._ground ? spec._ground(tab.x[j], tab.z[j]) : 0;
        const airK = clamp((tab.y[j] - (Number.isFinite(gy) ? gy : 0)) / 0.35, 0, 1);
        return airK * clamp(a * accelK + tab.speed[j] * cruiseK, -0.42, 0.40);
      }), 0.22);
    }
  } else if (isBoat) {
    const planing = spec.heel === "in" ? true : spec.heel === "out" ? false : !!geo?.hull?.planing;
    const len = geo ? (geo.front + geo.back) * sc : 4.5;
    const sizeDamp = clamp(8 / Math.max(4, len), 0.2, 1.1);
    const maxRoll = planing ? 0.30 : 0.09 * sizeDamp;
    tab.roll = ema(tab.speed.map((v, j) => {
      if (spec.roll === false) return 0;
      const lat = v * v * tab.k[j];
      return planing ? clamp(-Math.atan(lat / 24), -maxRoll, maxRoll) : clamp(lat * 0.032 * sizeDamp, -maxRoll, maxRoll);
    }), 0.24);
    tab.pitch = ema(tab.speed.map((v, j) => {
      if (spec.pitch === false) return 0;
      const a = tab.acc[j];
      if (planing) return clamp(-Math.abs(v) * 0.011 - a * 0.016, -0.14, 0.06);
      return clamp(-a * 0.008 * sizeDamp, -0.04, 0.04);
    }), 0.22);
  } else {
    tab.roll = TWO_WHEEL(spec)
      ? ema(tab.speed.map((v, j) => (spec.roll === false ? 0 : clamp(-Math.atan((v * v * tab.k[j]) / 9.81), -0.73, 0.73))), 0.22)
      : ema(tab.speed.map((v, j) => clamp(v * v * tab.k[j] * latK, -0.035, 0.035)), 0.18);
    tab.pitch = ema(tab.acc.map((a) => clamp(-a * lonK, -0.025, 0.025)), 0.15);
  }
  pl = { T0, T1, N, tab };
  PLAN.set(spec, pl);
  return pl;
}

const lookup = (arr, f) => {
  const i = Math.min(arr.length - 2, Math.max(0, Math.floor(f)));
  const k = clamp(f - i, 0, 1);
  return arr[i] + (arr[i + 1] - arr[i]) * k;
};

/** Place of a vehicle at t: { x, z, yaw, speed (m/s), vel (m/s along its nose: < 0 backing up), dist (m — the wheels turn by it), steer (rad, front wheels; + = left),
 *  roll, pitch (rad), kappa }. Pure. */
export function vehicleAt(spec, t) {
  const p0 = plainAt(spec, t);
  const p = spec.stunts ? applyStunts(spec, t, p0, (tt) => plainAt(spec, tt), vehicleScale(spec)) : p0;
  return applyShovesAndBumps(spec, t, p);
}
/** The place WITHOUT the stunts (bike-decor.js: where a jump's ramp stands). */
export const vehiclePlainAt = (spec, t) => plainAt(spec, t);
function plainAt(spec, t) {
  if (IS_RAIL(spec)) {
    const r = railAt(spec, t);
    if (r) return r;
  }
  if (!spec.curve) {
    const p = straightAt(spec, t);
    return { steer: 0, roll: 0, pitch: 0, kappa: 0, vel: p.speed, ...p };
  }
  const pl = planOf(spec);
  if (pl.N < 2 || !(spec.path || []).length) {
    // (parked: one point, or the same point again — it stands there, nose to `yaw`)
    const p0 = (spec.path && spec.path[0] && keyXZ(spec.path[0])) || [0, 0];
    const y0 = (spec.path && spec.path[0] && keyY(spec.path[0])) || keyY(spec);
    return { x: p0[0], y: y0, z: p0[1], yaw: spec.yaw ?? 0, speed: 0, vel: 0, vy: 0, dist: 0, steer: 0, roll: 0, pitch: 0, kappa: 0 };
  }
  const f = clamp((t - pl.T0) * HZ, 0, pl.N - 1);
  const T = pl.tab;
  return { x: lookup(T.x, f), y: lookup(T.y, f), z: lookup(T.z, f), yaw: lookup(T.yaw, f), speed: Math.abs(lookup(T.speed, f)), vel: lookup(T.speed, f), vy: lookup(T.vy, f), dist: lookup(T.sd, f), steer: lookup(T.steer, f), roll: lookup(T.roll, f), pitch: lookup(T.pitch, f), kappa: lookup(T.k, f) };
}

/** Half length of a vehicle (root is its middle): where its front bumper is. */
export const vehicleHalfLength = (spec) => {
  const g = vehicleGeo(spec);
  return g ? g.front * vehicleScale(spec) : (SIZES[spec.type] || SIZES.car).len / 2;
};
/** How far to the side of the vehicle's line a body is still hit (the old boxes: 1.05 m). */
export const vehicleHalfReach = (spec) => {
  const g = vehicleGeo(spec);
  return g ? g.halfW * vehicleScale(spec) + 0.15 : 1.05;
};

// ---------------------------------------------------------------------------------------------------------------------
// The body frame, joints and points of a model vehicle
// ---------------------------------------------------------------------------------------------------------------------
const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
/** The vehicle's frame at t: { pos (ground point under its middle), quat (yaw, then pitch, then roll), scale, at }. */
// City ground (owner 2026-12-10): director.js gives each vehicle spec, in a city scene, a hidden `_ground(x, z) → y`
// (city.surfaceAt − the stage height; `ground: false` on the vehicle / scene / world.city = none). The vehicle then stands on
// the plane through the ground under its four wheels — a kerb, a dropped kerb, a slope, a bridge deck — lifted by the plane's
// twist so no wheel sinks; a two-wheeler only pitches. Without `_ground` nothing changes (the flat stage y = 0).
const GSEAT = new WeakMap();
export function vehicleGroundSeat(spec, x, z, yaw) {
  const G = spec && spec._ground; if (!G) return null;
  let memo = GSEAT.get(spec); if (!memo) GSEAT.set(spec, (memo = new Map()));
  const key = `${x.toFixed(3)},${z.toFixed(3)},${yaw.toFixed(4)}`;
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 2048) memo.clear();
  const B = vehicleBox(spec), zf = B.halfL * 0.7, zr = -B.back * 0.7, aw = TWO_WHEEL(spec) ? 0 : B.halfW * 0.85;
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, lz) => G(x + lx * c + lz * s, z - lx * s + lz * c);
  const fl = at(aw, zf), fr = at(-aw, zf), rl = at(aw, zr), rr = at(-aw, zr);
  let out = null;
  if ([fl, fr, rl, rr].every(Number.isFinite)) {
    const sF = ((fl + fr) - (rl + rr)) / 2 / (zf - zr), sX = aw > 0 ? ((fl + rl) - (fr + rr)) / 2 / (2 * aw) : 0;
    const tw = Math.abs(fl - fr - rl + rr) / 4, y = (fl + fr + rl + rr) / 4 - sF * (zf + zr) / 2 + tw;
    out = { y, pitch: -Math.atan(sF), roll: Math.atan(sX) };
  }
  memo.set(key, out); return out;
}

/** Nearest quay/pier berth edge & bollards to world/scene (x, z) within maxDist (m). */
export function nearestBerth(berths, x, z, maxDist = 14) {
  if (!berths || !berths.length) return null;
  let best = null, bestD = maxDist;
  for (const b of berths) {
    for (const e of b.edges || []) {
      const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], l2 = dx * dx + dz * dz || 1e-6;
      const u = clamp(((x - e.a[0]) * dx + (z - e.a[1]) * dz) / l2, 0, 1);
      const ex = e.a[0] + dx * u, ez = e.a[1] + dz * u;
      const d = Math.hypot(x - ex, z - ez);
      if (d < bestD) {
        bestD = d;
        const yEdge = e.yA != null && e.yB != null ? e.yA + (e.yB - e.yA) * u : (b.topY ?? 1.8);
        best = {
          berth: b, edge: e, dist: d, edgePt: [ex, ez], topY: yEdge,
          waterLvl: e.lvl ?? b.waterLvl ?? 0,
          waterNormal: e.waterNormal || [0, 1],
          bollards: b.bollards || [],
        };
      }
    }
  }
  return best;
}

/** Active mooring window for a watercraft at time t, or null. */
export function resolveMooring(spec, t, at = null) {
  if (!IS_WATERCRAFT(spec) || spec.mooring === false) return null;
  const list = Array.isArray(spec.mooring) ? spec.mooring : spec.mooring ? [spec.mooring] : null;
  if (list) {
    for (const m of list) {
      if (!m) continue;
      const t0 = m.t0 ?? -Infinity, t1 = m.t1 ?? Infinity;
      if (t >= t0 && t <= t1) return m;
    }
    return null;
  }
  // auto-moor when stationary beside a quay/pier if `autoMoor !== false`
  const p = at || vehicleAt(spec, t);
  if (spec.autoMoor !== false && p.speed < 0.12 && spec._berths?.length) {
    const B = vehicleBox(spec);
    const nb = nearestBerth(spec._berths, p.x, p.z, B.halfW + 3.2);
    if (nb) return { auto: true, slack: 0.12, berth: nb };
  }
  return null;
}

/** Buoyancy height, wave pitch & roll, moored slack sway, and boarding weight dip for watercraft. */
export function watercraftSeat(spec, x, z, yaw, t, speed = 0) {
  const W = (spec._water && spec._water(x, z)) || { level: spec.waterLevel ?? 0, flow: spec.flow || null, sea: spec.sea || "chop", depth: spec.depth ?? 8 };
  const level = W.level ?? spec.waterLevel ?? 0;
  if (spec.buoyancy === false) return { y: level, pitch: 0, roll: 0, dx: 0, dz: 0, dyaw: 0, level };
  const B = vehicleBox(spec);
  const len = Math.max(2, B.halfL + B.back);
  const damp = clamp(3.6 / Math.max(3.6, len), 0.08, 1.0);
  const zf = B.halfL * 0.62, zr = -B.back * 0.62, aw = B.halfW * 0.72;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const wOpts = { sea: spec.sea ?? W.sea ?? "chop", amp: spec.waveAmp ?? W.waveAmp, flow: spec.flow ?? W.flow, wind: spec.wind ?? W.wind, depth: W.depth ?? spec.depth ?? 8 };
  const at = (lx, lz) => waterWaveAt(x + lx * c + lz * s, z - lx * s + lz * c, t, wOpts).y;
  const wf = at(0, zf), wr = at(0, zr), wp = at(aw, 0), ws = at(-aw, 0);
  const heave = ((wf + wr + wp + ws) * 0.25) * damp;
  const wavePitch = -Math.atan((wf - wr) / Math.max(1.5, zf - zr)) * damp;
  const waveRoll = Math.atan((wp - ws) / Math.max(0.8, 2 * aw)) * damp;

  // Gentle moored drift within tether slack when stationary
  let dx = 0, dz = 0, dyaw = 0;
  const moor = resolveMooring(spec, t, { x, z, yaw, speed });
  if (moor && speed < 0.15) {
    const sl = (moor.slack ?? 0.12) * clamp(1 - speed / 0.15, 0, 1);
    const surge = Math.sin(t * 0.75 + 0.4) * sl * 0.45;
    const sway = Math.cos(t * 0.58 + 1.1) * sl * 0.35;
    dx = sway * c + surge * s;
    dz = -sway * s + surge * c;
    dyaw = Math.sin(t * 0.52 + 2.0) * 0.018 * damp;
  }

  // Boarding weight dip (auto-keyed by motion-board-water.js)
  const boardDip = jointAt(spec, "_boardDip", t, { speed }) || 0;
  const boardRoll = ((jointAt(spec, "_boardRoll", t, { speed }) || 0) * Math.PI) / 180;
  return { y: level + heave - boardDip, pitch: wavePitch, roll: waveRoll + boardRoll, dx, dz, dyaw, level };
}

export function vehicleFrame(spec, t) {
  const p = vehicleAt(spec, t), o = VFX.get(spec), X3 = o && fxFrame(spec, t, o);
  if (X3) {   // (a blast / flip: its own arc, from the ground where it stands)
    const gy = spec._ground ? spec._ground(X3.pos.x, X3.pos.z) : 0;
    return { pos: Number.isFinite(gy) && gy ? X3.pos.clone().setY(X3.pos.y + gy) : X3.pos, quat: X3.quat, scale: vehicleScale(spec), at: p };
  }
  if (IS_RAIL(spec)) {
    const rf = railFrame(spec, t);
    if (rf) return rf;
  }
  if (IS_WATERCRAFT(spec)) {
    const ws = watercraftSeat(spec, p.x, p.z, p.yaw, t, p.speed);
    const q = new THREE.Quaternion().setFromAxisAngle(Y, p.yaw + ws.dyaw);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(X, ws.pitch + p.pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, ws.roll + p.roll));
    return { pos: new THREE.Vector3(p.x + ws.dx, (p.y || 0) + ws.y, p.z + ws.dz), quat: q, scale: vehicleScale(spec), at: p, water: ws };
  }
  if (IS_AIRCRAFT(spec)) {
    const gs = vehicleGroundSeat(spec, p.x, p.z, p.yaw);
    const gy = gs ? gs.y : 0;
    const alt = Math.max(gy, p.y || 0);
    const air = clamp((alt - gy) / 0.25, 0, 1);
    const isFW = IS_FIXED_WING(spec);
    const hoverOn = !isFW && air > 0.02 && spec.hover !== false;
    const hoverAmp = spec.hoverAmp ?? 1;
    const hoverBob = hoverOn ? Math.sin(t * 2.15 + 0.7) * 0.038 * air * hoverAmp : 0;
    const hoverPitch = hoverOn ? Math.sin(t * 1.45) * 0.012 * air * hoverAmp : 0;
    const hoverRoll = hoverOn ? Math.cos(t * 1.75 + 0.5) * 0.014 * air * hoverAmp : 0;
    const gPitch = gs ? gs.pitch * (1 - air) : 0;
    const gRoll = gs ? gs.roll * (1 - air) : 0;
    const q = new THREE.Quaternion().setFromAxisAngle(Y, p.yaw);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(X, gPitch + p.pitch + hoverPitch)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, gRoll + p.roll + hoverRoll));
    return { pos: new THREE.Vector3(p.x, alt + hoverBob, p.z), quat: q, scale: vehicleScale(spec), at: p, air, groundY: gy };
  }
  const gs = vehicleGroundSeat(spec, p.x, p.z, p.yaw);
  // (a two-wheeler: its lean into turns, + it leans over onto its kickstand (to its left, +x: 9° with the stand down), +
  //  the engine's `_lean` keys — a foot put down at a stop, wave 6c)
  const roll = TWO_WHEEL(spec) ? p.roll + twoWheelLean(spec, t) : p.roll;
  const q = new THREE.Quaternion().setFromAxisAngle(Y, p.yaw);
  if (gs) q.multiply(new THREE.Quaternion().setFromAxisAngle(X, gs.pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, gs.roll));   // the ground's slope
  q.multiply(new THREE.Quaternion().setFromAxisAngle(X, p.pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, roll));
  return { pos: new THREE.Vector3(p.x, (p.y || 0) + (gs ? gs.y : 0), p.z), quat: q, scale: vehicleScale(spec), at: p };
}

/** A motorbike / scooter / bicycle (the kit's `motorbike` family). */
export const TWO_WHEEL = (spec) => {
  const m = modelOf(spec);
  return !!m && m.id === "motorbike";
};
const STAND_DOWN = 44, STAND_LEAN = 0.16;
function twoWheelLean(spec, t) {
  if (spec.stunts && crashedAt(spec, t)) return 0; // (down on its side: the crash's own roll)
  const g = vehicleGeo(spec);
  const st = g && g.joints.stand ? jointAt(spec, "stand", t) : 0;
  // (`_lean` keys in degrees, + = toward its left: a foot put down at a stop)
  return -(clamp(st / STAND_DOWN, 0, 1) * STAND_LEAN) - (jointAt(spec, "_lean", t) * Math.PI) / 180;
}

// a key = [t, value] or [t, value, ease]: the way INTO that key — "smooth" (default), "in" (speeds up: a door slammed),
// "out" (slows down), "linear"
const KEY_EASE = { smooth, in: (u) => u * u * u, out: (u) => 1 - (1 - u) ** 3, linear: (u) => u };
const easeKeys = (keys, t, rest) => {
  if (!keys || !keys.length) return rest;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i + 1 < keys.length; i++) {
    if (t > keys[i + 1][0]) continue;
    const e = KEY_EASE[keys[i + 1][2]] || smooth;
    return keys[i][1] + (keys[i + 1][1] - keys[i][1]) * e((t - keys[i][0]) / Math.max(1e-6, keys[i + 1][0] - keys[i][0]));
  }
  return keys.at(-1)[1];
};
// joint keys written by the engine itself (wave 6b: a door opened / shut by someone getting in or out — motion-board.js);
// the stage's own `joints` keys win
const AUTO = new WeakMap();
const AUTO_HOIST = new WeakMap();
/** Set (replace) the engine's keys of one joint of a vehicle. */
export function setAutoJoint(spec, name, keys) {
  const m = AUTO.get(spec) || AUTO.set(spec, {}).get(spec);
  m[name] = keys;
}
/** Extra vertical crane cable drop below the rest hook (metres, >= 0) at time t. */
export function hoistDropAt(spec, t) {
  const keys = spec?.hoist || AUTO_HOIST.get(spec);
  if (!keys) return 0;
  if (typeof keys === "number") return Math.max(0, keys);
  if (Array.isArray(keys)) return Math.max(0, easeKeys(keys, t, 0));
  return Math.max(0, easeKeys(_phaseKeys(keys, 0, Infinity), t, 0));
}
function _phaseKeys(cfg, min = -Infinity, max = Infinity, easeDef = "smooth") {
  const clampJ = (v) => clamp(v, min, max);
  if (typeof cfg === "number") return [[0, clampJ(cfg), easeDef]];
  if (Array.isArray(cfg)) return cfg.map((k) => [k[0] ?? 0, clampJ(k[1] ?? 0), k[2] || easeDef]);
  if (cfg && typeof cfg === "object") {
    const t0 = cfg.t0 ?? 0, t1 = cfg.t1 ?? t0 + 1.5;
    const normVal = (x) => (cfg.norm && Number.isFinite(min) && Number.isFinite(max)) ? min + clamp(x, 0, 1) * (max - min) : x;
    const from = clampJ(normVal(cfg.from ?? 0));
    const to = clampJ(normVal(cfg.to ?? cfg.val ?? from));
    const ease = cfg.ease || easeDef;
    const out = [[t0, from, ease], [t1, to, ease]];
    if (cfg.back != null || cfg.t2 != null) {
      const t2 = cfg.t2 ?? (t1 + (cfg.hold ?? 0.5));
      const t3 = cfg.t3 ?? (t2 + Math.max(0.5, t1 - t0));
      const back = clampJ(normVal(cfg.back ?? from));
      out.push([t2, to, ease], [t3, back, ease]);
    }
    return out;
  }
  return null;
}
const HYD_JOINT_ALIASES = ["mast", "boom", "ladder", "slew", "blade", "header", "bucket", "plow", "turret", "gun", "cage", "ramp", "hatch"];
/**
 * Compile declarative hydraulic joint controls (`spec.hydraulics`, `spec.crane`, `spec.lift`, per-joint shortcuts,
 * and automatic crane/turret target tracking) into `AUTO` and `AUTO_HOIST`. Manual `spec.joints` keys always win.
 */
export function attachVehicleHydraulics(vehicles, fx = null) {
  for (const v of vehicles || []) {
    if (!v) continue;
    const g = vehicleGeo(v);
    if (!g) continue;
    const acc = {};
    const hoistKeys = [];
    const pushJoint = (jn, cfg) => {
      if (jn === "hoist") {
        const hk = _phaseKeys(cfg, 0, 30);
        if (hk) hoistKeys.push(...hk);
        return;
      }
      const j = g.joints[jn];
      if (!j || (v.joints && v.joints[jn])) return;
      const keys = _phaseKeys(cfg, j.min ?? -180, j.max ?? 180);
      if (keys && keys.length) (acc[jn] ||= []).push(...keys);
    };
    const pushTargetPhase = (targetCfg, t0 = 0, t1 = null) => {
      const H = g.hydraulics;
      const isCrane = (H?.kind === "mobile_crane" || H?.kind === "excavator") && g.joints.slew && g.joints.boom;
      const isBoomOnly = !isCrane && g.joints.boom && !g.joints.slew;
      const isTurret = !isCrane && !isBoomOnly && g.joints.turret;
      if (!isCrane && !isBoomOnly && !isTurret) return;
      const evalT = Array.isArray(targetCfg) && Array.isArray(targetCfg[0])
        ? (tt) => {
            if (tt <= targetCfg[0][0]) return targetCfg[0][1];
            for (let i = 1; i < targetCfg.length; i++) {
              if (tt <= targetCfg[i][0]) {
                const a = targetCfg[i - 1], b = targetCfg[i];
                const u = smooth((tt - a[0]) / Math.max(1e-4, b[0] - a[0]));
                return [a[1][0] + (b[1][0] - a[1][0]) * u, (a[1][1] ?? 0) + ((b[1][1] ?? 0) - (a[1][1] ?? 0)) * u, a[1][2] + (b[1][2] - a[1][2]) * u];
              }
            }
            return targetCfg[targetCfg.length - 1][1];
          }
        : () => targetCfg;
      const ta = Array.isArray(targetCfg) && Array.isArray(targetCfg[0]) ? targetCfg[0][0] : t0;
      const tb = t1 ?? (Array.isArray(targetCfg) && Array.isArray(targetCfg[0]) ? targetCfg[targetCfg.length - 1][0] : t0);
      if (isTurret && ta > 0.25 && !(v.joints && v.joints.turret) && !(acc.turret && acc.turret.length)) {
        (acc.turret ||= []).push([0, g.joints.turret.rest ?? 0, "smooth"], [Math.max(0, ta - 0.9), g.joints.turret.rest ?? 0, "smooth"]);
        if (g.joints.gun && !(v.joints && v.joints.gun) && !(acc.gun && acc.gun.length)) {
          (acc.gun ||= []).push([0, g.joints.gun.rest ?? 0, "smooth"], [Math.max(0, ta - 0.9), g.joints.gun.rest ?? 0, "smooth"]);
        }
      }
      const dt = 0.25;
      for (let tt = ta; tt <= tb + 1e-4; tt += dt) {
        const tgt = evalT(tt);
        if (!Array.isArray(tgt) || tgt.length < 2) continue;
        const tx = tgt[0], ty = tgt.length >= 3 ? tgt[1] : null, tz = tgt.length >= 3 ? tgt[2] : tgt[1];
        const F = vehicleFrame(v, tt);
        const loc = new THREE.Vector3(tx, ty ?? F.pos.y, tz).sub(F.pos).applyQuaternion(F.quat.clone().invert()).divideScalar(F.scale || 1);
        if (isCrane) {
          const js = g.joints.slew, jb = g.joints.boom;
          const dx = loc.x - js.pivot[0], dz = loc.z - js.pivot[2];
          const slewDeg = clamp(Math.atan2(dx, dz) * DEG, js.min ?? -120, js.max ?? 120);
          const distSlew = Math.hypot(dx, dz);
          const distBoom = distSlew + (js.pivot[2] - jb.pivot[2]);
          const hr = H.hookRest || [0, 2.16, 6.56];
          const dz0 = Math.max(1.0, hr[2] - jb.pivot[2]);
          const boomRad = Math.acos(clamp(distBoom / dz0, 0.12, 1));
          const boomDeg = clamp(boomRad * DEG, jb.min ?? -2, jb.max ?? 65);
          if (!(v.joints && v.joints.slew)) (acc.slew ||= []).push([tt, slewDeg, "smooth"]);
          if (!(v.joints && v.joints.boom)) (acc.boom ||= []).push([tt, boomDeg, "smooth"]);
          if (ty != null) {
            if (H?.kind === "excavator" && g.joints.bucket && !(v.joints && v.joints.bucket)) {
              const jbk = g.joints.bucket;
              const levelDeg = clamp(-boomDeg * 0.65, jbk.min ?? -45, jbk.max ?? 90);
              (acc.bucket ||= []).push([tt, levelDeg, "smooth"]);
            } else {
              const dy0 = hr[1] - jb.pivot[1];
              const hookY = jb.pivot[1] + dy0 * Math.cos(boomDeg * RAD) + dz0 * Math.sin(boomDeg * RAD);
              hoistKeys.push([tt, Math.max(0, hookY - loc.y), "smooth"]);
            }
          }
        } else if (isBoomOnly) {
          const jb = g.joints.boom;
          const elev = clamp(Math.atan2((ty ?? (jb.pivot[1] + 2)) - jb.pivot[1], Math.max(1.2, Math.hypot(loc.x - jb.pivot[0], loc.z - jb.pivot[2]))) * DEG, jb.min ?? 0, jb.max ?? 60);
          if (!(v.joints && v.joints.boom)) (acc.boom ||= []).push([tt, elev, "smooth"]);
        } else if (isTurret) {
          const jt = g.joints.turret;
          const dx = loc.x - jt.pivot[0], dz = loc.z - jt.pivot[2];
          const yawDeg = clamp(Math.atan2(dx, dz) * DEG, jt.min ?? -135, jt.max ?? 135);
          if (!(v.joints && v.joints.turret)) (acc.turret ||= []).push([tt, yawDeg, "smooth"]);
          if (ty != null && g.joints.gun && !(v.joints && v.joints.gun)) {
            const jg = g.joints.gun;
            const elev = clamp(Math.atan2(loc.y - jg.pivot[1], Math.max(0.5, Math.hypot(dx, dz))) * DEG, jg.min ?? -10, jg.max ?? 40);
            (acc.gun ||= []).push([tt, elev, "smooth"]);
          }
        }
        if (tt === tb) break;
      }
    };
    const applyBlock = (blk) => {
      if (!blk) return;
      if (Array.isArray(blk)) {
        for (const item of blk) {
          if (!item || typeof item !== "object") continue;
          if (item.joint) pushJoint(item.joint, item);
          if (item.target) pushTargetPhase(item.target, item.t0 ?? 0, item.t1 ?? item.t0 ?? 0);
          for (const k of [...HYD_JOINT_ALIASES, "hoist"]) if (item[k] != null && k !== item.joint) {
            const val = typeof item[k] === "number" ? { ...item, val: item[k], to: item[k] } : item[k];
            pushJoint(k, val);
          }
        }
        return;
      }
      if (typeof blk === "object") {
        if (blk.target) pushTargetPhase(blk.target, blk.t0 ?? 0, blk.t1 ?? null);
        for (const [k, val] of Object.entries(blk)) {
          if (k === "target" || k === "t0" || k === "t1" || k === "ease" || k === "norm") continue;
          pushJoint(k, val);
        }
      }
    };
    applyBlock(v.hydraulics);
    applyBlock(v.crane);
    applyBlock(v.lift);
    for (const k of [...HYD_JOINT_ALIASES, "hoist"]) {
      if (v[k] == null) continue;
      if ((k === "turret" || k === "gun") && typeof v[k] === "object" && !Array.isArray(v[k]) && (v[k].target || v[k].sweep || v[k].scan)) continue;
      pushJoint(k, v[k]);
    }
    // Dozer / plow_beast auto blade dip during explicit plow_shove or pusher collision shoves
    const colPushes = (SHOVES.get(v) || []).filter((s) => s.kind === "pusher").map((s) => ({ at: s.t0, dur: s.dur }));
    const autoShoves = v.plow_shove ? (Array.isArray(v.plow_shove) ? v.plow_shove : [v.plow_shove]) : colPushes;
    if (autoShoves.length && !(v.joints?.blade || v.joints?.plow || acc.blade || acc.plow)) {
      const jn = g.joints.blade ? "blade" : g.joints.plow ? "plow" : null;
      if (jn) {
        const j = g.joints[jn];
        const ks = [];
        for (const s of autoShoves) {
          const t0 = s.at ?? 0, dur = s.dur ?? 1.4;
          ks.push([Math.max(0, t0 - 0.35), j.rest ?? 0, "smooth"], [t0, clamp(-6, j.min, j.max), "smooth"], [t0 + dur * 0.75, clamp(-6, j.min, j.max), "smooth"], [t0 + dur + 0.4, j.rest ?? 0, "smooth"]);
        }
        if (ks.length) acc[jn] = ks;
      }
    }
    // Tank / APC auto turret+gun aiming from fx (`tank_fire`, `cannon_fire`, `apc_fire`, `turret_fire`) or `spec.turret`
    const turFx = (fx || []).filter((e) => e && e.vehicle === v.id && (e.kind === "tank_fire" || e.kind === "cannon_fire" || e.kind === "apc_fire" || e.kind === "turret_fire")).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
    if (turFx.length && g.joints.turret && !(v.joints && v.joints.turret) && !acc.turret) {
      for (const e of turFx) {
        if (e.target) pushTargetPhase(e.target, e.t ?? 0, e.until ?? (e.t ?? 0) + (e.dur ?? 1.2));
        else if (e.yaw != null) pushJoint("turret", { t0: e.t ?? 0, t1: e.until ?? (e.t ?? 0) + (e.dur ?? 1.0), to: e.yaw });
        if (e.gun != null) pushJoint("gun", { t0: e.t ?? 0, t1: e.until ?? (e.t ?? 0) + (e.dur ?? 1.0), to: e.gun });
      }
    }
    if (v.turret != null && g.joints.turret && !(v.joints && v.joints.turret) && !acc.turret) {
      if (typeof v.turret === "object" && !Array.isArray(v.turret) && v.turret.target) {
        pushTargetPhase(v.turret.target, v.turret.t0 ?? 0, v.turret.t1 ?? null);
      } else {
        pushJoint("turret", v.turret);
      }
    }
    for (const [jn, ks] of Object.entries(acc)) {
      ks.sort((a, b) => a[0] - b[0]);
      setAutoJoint(v, jn, ks);
    }
    if (hoistKeys.length) {
      hoistKeys.sort((a, b) => a[0] - b[0]);
      AUTO_HOIST.set(v, hoistKeys);
    }
  }
}
// ---------------------------------------------------------------------------------------------------------------------
// Aircraft / Helicopter: deterministic rotor RPM, integrated spin angles, and ground downwash
// ---------------------------------------------------------------------------------------------------------------------
const ROTOR_PLAN = new WeakMap();
const ROTOR_MAIN_DPS = 1440; // deg/s at rpm = 1.0 (visually clear spinning blades + blur disc at 30 fps)
const ROTOR_TAIL_RATIO = 4.2;
const WHEEL_DIST = new WeakMap();

function computeFlightEvents(T0, tab, groundFn, opts = {}) {
  const N = tab.x.length;
  const takeoffs = [];
  const landings = [];
  const gyAt = (j) => {
    const gy = groundFn ? groundFn(tab.x[j], tab.z[j]) : 0;
    return Number.isFinite(gy) ? gy : 0;
  };
  let prevFly = tab.y[0] - gyAt(0) > 0.14;
  const startedAirborne = prevFly;
  let maxAgl = prevFly ? tab.y[0] - gyAt(0) : 0;
  for (let j = 1; j < N; j++) {
    const agl = tab.y[j] - gyAt(j);
    const fly = agl > 0.14;
    if (fly) maxAgl = Math.max(maxAgl, agl);
    if (!prevFly && fly) {
      const tLift = T0 + j / HZ;
      takeoffs.push({
        j,
        tLift,
        tVr: Math.max(T0, tLift - (opts.vrLead ?? 1.4)),
        vLift: tab.speed[j],
        x: tab.x[j],
        z: tab.z[j],
      });
    } else if (prevFly && !fly && (maxAgl > 0.25 || takeoffs.length || startedAirborne)) {
      const tTouch = T0 + j / HZ;
      const yaw = tab.yaw[j] ?? 0;
      landings.push({
        j,
        tTouch,
        tFlare: Math.max(T0, tTouch - (opts.flareLead ?? 1.8)),
        tDerotEnd: tTouch + (opts.derotDur ?? 1.4),
        vTouch: tab.speed[j],
        x: tab.x[j],
        y: gyAt(j),
        z: tab.z[j],
        yaw,
      });
      maxAgl = 0;
    }
    prevFly = fly;
  }
  return { startedAirborne, takeoffs, landings };
}

/** Flight events (takeoffs & landings) for a fixed-wing aircraft spec. Pure function of spec. */
export function fixedWingEvents(spec) {
  if (!IS_FIXED_WING(spec)) return { startedAirborne: false, takeoffs: [], landings: [] };
  const pl = spec.curve ? planOf(spec) : null;
  if (pl?.tab?._planeEvents) return pl.tab._planeEvents;
  if (pl && pl.N >= 2) {
    pl.tab._planeEvents = computeFlightEvents(pl.T0, pl.tab, spec._ground, spec);
    return pl.tab._planeEvents;
  }
  return { startedAirborne: false, takeoffs: [], landings: [] };
}

/** Integrated runway wheel travel (metres) for fixed-wing wheels: rolls on runway, coasts briefly after liftoff, stops in cruise. */
function groundWheelDistAt(spec, t) {
  if (!IS_FIXED_WING(spec)) return null;
  let tbl = WHEEL_DIST.get(spec);
  if (!tbl) {
    const pl = spec.curve ? planOf(spec) : null;
    if (!pl || pl.N < 2) return 0;
    const dist = new Float64Array(pl.N);
    let lastGroundT = pl.T0;
    let lastGroundV = 0;
    for (let j = 1; j < pl.N; j++) {
      const gx = spec._ground ? spec._ground(pl.tab.x[j], pl.tab.z[j]) : 0;
      const gy = Number.isFinite(gx) ? gx : 0;
      const agl = pl.tab.y[j] - gy;
      const tj = pl.T0 + j / HZ;
      if (agl <= 0.14) {
        dist[j] = dist[j - 1] + pl.tab.speed[j] / HZ;
        lastGroundT = tj;
        lastGroundV = pl.tab.speed[j];
      } else {
        const dtAir = Math.max(0, tj - lastGroundT);
        const coastV = lastGroundV * Math.exp(-dtAir / 0.85);
        dist[j] = dist[j - 1] + (coastV > 0.1 ? coastV / HZ : 0);
      }
    }
    tbl = { T0: pl.T0, N: pl.N, dist };
    WHEEL_DIST.set(spec, tbl);
  }
  const f = (t - tbl.T0) * HZ;
  if (f <= 0) return tbl.dist[0];
  if (f >= tbl.N - 1) return tbl.dist[tbl.N - 1];
  const i = Math.floor(f);
  return tbl.dist[i] + (tbl.dist[i + 1] - tbl.dist[i]) * (f - i);
}

/** Fixed-wing landing gear state { norm, doorNorm } at time t: 0 = down & open, 1 = retracted & closed. */
export function gearAt(spec, t) {
  if (!IS_FIXED_WING(spec)) return { norm: 0, doorNorm: 0 };
  const g = vehicleGeo(spec);
  if (g?.plane && !g.plane.retractable && spec.gear == null) return { norm: 0, doorNorm: 0 };
  if (spec.gear != null) {
    let norm = 0;
    if (typeof spec.gear === "boolean") norm = spec.gear ? 0 : 1;
    else if (spec.gear === "up") norm = 1;
    else if (spec.gear === "down") norm = 0;
    else if (typeof spec.gear === "number") norm = clamp(spec.gear, 0, 1);
    else if (Array.isArray(spec.gear)) norm = clamp(easeKeys(spec.gear, t, 0), 0, 1);
    const doorNorm = smooth(clamp((norm - 0.25) / 0.75, 0, 1));
    return { norm, doorNorm };
  }
  const fev = fixedWingEvents(spec);
  const pl = spec.curve ? planOf(spec) : null;
  if (!pl || pl.N < 2) {
    const gy0 = spec._ground ? spec._ground(keyXZ((spec.path || [])[0] || [0, 0])[0], keyXZ((spec.path || [])[0] || [0, 0])[1]) : 0;
    const alt0 = spec.path?.length ? keyY(spec.path[0]) : 0;
    const up = alt0 - (Number.isFinite(gy0) ? gy0 : 0) > 1.2 ? 1 : 0;
    return { norm: up, doorNorm: up };
  }
  // Build clean retract/extend phases from takeoff & landing events
  let norm = fev.startedAirborne ? 1 : 0;
  const phases = [];
  for (let i = 0; i < fev.takeoffs.length; i++) {
    const tk = fev.takeoffs[i];
    const nextLd = fev.landings.find((l) => l.tTouch > tk.tLift);
    const ret0 = tk.tLift + (spec.gearRetractDelay ?? 1.0);
    const retDur = Math.min(spec.gearRetractDur ?? 2.4, nextLd ? Math.max(0.8, (nextLd.tTouch - tk.tLift) * 0.35) : 2.4);
    phases.push({ type: "up", t0: ret0, t1: ret0 + retDur });
  }
  for (let i = 0; i < fev.landings.length; i++) {
    const ld = fev.landings[i];
    const prevTk = [...fev.takeoffs].reverse().find((k) => k.tLift < ld.tTouch);
    const minStart = prevTk ? prevTk.tLift + 1.5 : pl.T0;
    const ext1 = Math.max(minStart + 0.8, ld.tTouch - (spec.gearLockLead ?? 2.2));
    const ext0 = Math.max(minStart, ext1 - (spec.gearExtendDur ?? 2.6));
    phases.push({ type: "down", t0: ext0, t1: ext1 });
  }
  phases.sort((a, b) => a.t0 - b.t0);
  for (const ph of phases) {
    if (t < ph.t0) break;
    const u = smooth(clamp((t - ph.t0) / Math.max(0.25, ph.t1 - ph.t0), 0, 1));
    norm = ph.type === "up" ? u : (1 - u);
  }
  const doorNorm = smooth(clamp((norm - 0.25) / 0.75, 0, 1));
  return { norm, doorNorm };
}

/** Normalized rotor / prop / turbofan RPM (0..1+) at time t. Pure function of t. */
export function rotorRpmAt(spec, t, at = null) {
  if (!IS_AIRCRAFT(spec)) return 0;
  const st = vehicleStateAt(spec, t);
  if (st === "wrecked" || st === "burnt") return 0;
  const ctrl = spec.throttle ?? spec.rotor;
  if (ctrl != null) {
    if (typeof ctrl === "number") return Math.max(0, ctrl);
    if (Array.isArray(ctrl)) return Math.max(0, easeKeys(ctrl, t, 0));
    if (typeof ctrl === "object") {
      if (Array.isArray(ctrl.keys)) return Math.max(0, easeKeys(ctrl.keys, t, ctrl.rpm ?? 1));
      if (ctrl.rpm != null) return Math.max(0, ctrl.rpm);
    }
  }
  if (spec.engine === false) return 0;
  if (spec.engine === true || spec.ropeLadder) return 1;
  const P = spec.path || [];
  if (!P.length) return 0;
  const g0 = spec._ground ? spec._ground(keyXZ(P[0])[0], keyXZ(P[0])[1]) : 0;
  const gy0 = Number.isFinite(g0) ? g0 : 0;
  // Find first/last flight activity (airborne or moving horizontally)
  const pNow = at || plainAt(spec, t);
  const pl = spec.curve ? planOf(spec) : null;
  if (IS_FIXED_WING(spec)) {
    if (pl && pl.N >= 2) {
      let f0 = -1, f1 = -1;
      for (let j = 0; j < pl.N; j++) {
        const gx = spec._ground ? spec._ground(pl.tab.x[j], pl.tab.z[j]) : 0;
        const gy = Number.isFinite(gx) ? gx : 0;
        const moving = pl.tab.y[j] > gy + 0.08 || Math.abs(pl.tab.speed[j]) > 0.2;
        if (moving) { if (f0 < 0) f0 = j; f1 = j; }
      }
      if (f0 < 0) return keyY(P[0]) > gy0 + 0.08 ? 1 : 0;
      const t0 = pl.T0 + f0 / HZ, t1 = pl.T0 + f1 / HZ;
      if (t < t0 - 1.5) return 0;
      if (t > t1 + 2.5) return spec.idleAfterLand ? 0.25 : 0;
      const gyNow = spec._ground ? spec._ground(pNow.x, pNow.z) : 0;
      const aglNow = (pNow.y || 0) - (Number.isFinite(gyNow) ? gyNow : 0);
      const tgt = aglNow > 0.14 || Math.abs(pNow.speed || 0) > 7.0 ? 1.0 : Math.abs(pNow.speed || 0) > 0.2 ? 0.42 : 0.28;
      const rampIn = f0 === 0 ? 1 : smooth(clamp((t - (t0 - 1.5)) / 1.5, 0, 1));
      const rampOut = t <= t1 ? 1 : (1 - smooth(clamp((t - t1) / 2.4, 0, 1)) * (spec.idleAfterLand ? 0.72 : 1));
      return clamp(tgt * rampIn * rampOut, 0, 1.2);
    }
    const flyingNow = (pNow.y || 0) > gy0 + 0.12 || Math.abs(pNow.speed || 0) > 7.0;
    return flyingNow ? 1 : Math.abs(pNow.speed || 0) > 0.2 ? 0.42 : 0;
  }
  if (pl && pl.N >= 2) {
    let f0 = -1, f1 = -1;
    for (let j = 0; j < pl.N; j++) {
      const gx = spec._ground ? spec._ground(pl.tab.x[j], pl.tab.z[j]) : 0;
      const gy = Number.isFinite(gx) ? gx : 0;
      const flying = pl.tab.y[j] > gy + 0.08 || Math.abs(pl.tab.speed[j]) > 0.15 || Math.abs(pl.tab.vy[j]) > 0.05;
      if (flying) { if (f0 < 0) f0 = j; f1 = j; }
    }
    if (f0 < 0) return keyY(P[0]) > gy0 + 0.08 ? 1 : 0;
    const tFlight0 = pl.T0 + f0 / HZ, tFlight1 = pl.T0 + f1 / HZ;
    if (f0 === 0 && t <= tFlight1) return 1;
    if (t < tFlight0) return t < tFlight0 - 1.5 ? 0 : smooth(clamp((t - (tFlight0 - 1.5)) / 1.5, 0, 1));
    if (t <= tFlight1) return 1;
    if (spec.idleAfterLand) return Math.max(0.45, 1 - 0.55 * smooth(clamp((t - tFlight1) / 1.8, 0, 1)));
    return 1 - smooth(clamp((t - tFlight1) / 2.2, 0, 1));
  }
  const flyingNow = (pNow.y || 0) > gy0 + 0.08 || (pNow.speed || 0) > 0.15;
  return flyingNow ? 1 : 0;
}

function rotorTable(spec) {
  let rt = ROTOR_PLAN.get(spec);
  if (rt) return rt;
  const P = spec.path || [];
  let maxT = P.length ? Math.max(...P.map((k) => k.t || 0)) + 4 : 10;
  const ctrl = spec.throttle ?? spec.rotor;
  if (Array.isArray(ctrl)) for (const k of ctrl) if (k && k[0] > maxT) maxT = k[0] + 2;
  maxT = Math.max(maxT, 30);
  const N = Math.ceil(maxT * HZ) + 2;
  const deg = new Float64Array(N);
  const baseDps = spec.rotorSpeed ?? ROTOR_MAIN_DPS;
  let prevRpm = rotorRpmAt(spec, 0);
  for (let j = 1; j < N; j++) {
    const r = rotorRpmAt(spec, j / HZ);
    deg[j] = deg[j - 1] + 0.5 * (prevRpm + r) * baseDps * (1 / HZ);
    prevRpm = r;
  }
  rt = { N, maxT, deg, endRpm: prevRpm, baseDps };
  ROTOR_PLAN.set(spec, rt);
  return rt;
}

function rotorAngleAt(spec, t) {
  if (t <= 0) return 0;
  const rt = rotorTable(spec);
  const f = t * HZ;
  if (f >= rt.N - 1) return rt.deg[rt.N - 1] + rt.endRpm * rt.baseDps * (t - (rt.N - 1) / HZ);
  const i = Math.floor(f);
  return rt.deg[i] + (rt.deg[i + 1] - rt.deg[i]) * (f - i);
}

/** Query active helicopter downwash sources at time t (used by fx-scene.js, city-paint.js, prefabs.js, fx-foley.mjs). */
export function aircraftDownwashAt(vehicles, t) {
  const out = [];
  for (const spec of vehicles || []) {
    if (!IS_AIRCRAFT(spec) || (IS_FIXED_WING(spec) && !spec.downwash) || spec.downwash === false) continue;
    const g = vehicleGeo(spec), sc = vehicleScale(spec);
    const rpm = rotorRpmAt(spec, t);
    if (rpm <= 0.08) continue;
    const F = vehicleFrame(spec, t);
    const mastLocal = g?.heli?.rotorMain?.pivot ? new THREE.Vector3(...g.heli.rotorMain.pivot) : new THREE.Vector3(0, 3.4, 1.12);
    const mastW = mastLocal.multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
    const rotorR = (g?.heli?.rotorMain?.radius ?? 5.05) * sc;
    const gy = spec._ground ? spec._ground(mastW.x, mastW.z) : (spec.groundY ?? 0);
    const groundY = Number.isFinite(gy) ? gy : 0;
    const hAGL = Math.max(0, F.pos.y - groundY);
    const maxH = spec.downwashHeight ?? Math.max(12, rotorR * 2.6);
    const altK = clamp(1 - hAGL / maxH, 0, 1);
    const strength = clamp(rpm, 0, 1.3) * (0.25 + 0.75 * altK) * (altK > 0.02 ? 1 : 0) * (spec.downwashPower ?? 1);
    if (strength <= 0.04) continue;
    out.push({
      id: spec.id || "heli",
      x: mastW.x,
      y: mastW.y,
      z: mastW.z,
      groundY,
      hAGL,
      rotorR,
      rpm,
      strength,
      radius: spec.downwashRadius ?? rotorR * (1.55 + 0.55 * altK),
    });
  }
  return out;
}

/** Resolve rope ladder config on a helicopter spec, or null if none. */
export function ropeLadderCfg(spec) {
  if (!IS_AIRCRAFT(spec) || !spec.ropeLadder) return null;
  const r = spec.ropeLadder === true ? {} : spec.ropeLadder;
  const side = r.side === "l" ? "l" : r.side === "winch" ? "winch" : "r";
  return {
    side,
    anchor: r.anchor || (side === "winch" ? "rope_top_winch" : side === "l" ? "rope_top_l" : "rope_top_r"),
    length: r.length ?? 4.2,
    rungGap: r.rungGap ?? 0.29,
    deploy: Array.isArray(r.deploy) ? r.deploy : null,
    deployAt: r.deployAt ?? null,
    deployDur: r.deployDur ?? 1.1,
    retractAt: r.retractAt ?? null,
    retractDur: r.retractDur ?? 1.1,
    sway: r.sway ?? 1,
  };
}

const _ladEul = new THREE.Euler();
/** Deterministic world pose of a helicopter's hanging rope ladder at time t (pure, Node-safe). */
export function ropeLadderAt(spec, cfg, t) {
  const c = cfg || ropeLadderCfg(spec);
  if (!c) return null;
  const F = vehicleFrame(spec, t);
  const topL = vehicleLocalPoint(spec, c.anchor, t, F.at) || new THREE.Vector3(1.1, 0.6, 1.6);
  const topW = topL.clone().multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
  const sgn = c.side === "l" ? -1 : 1;
  const outYaw = F.at.yaw + (sgn * Math.PI) / 2;
  let deploy = 1;
  if (c.deploy) {
    deploy = clamp(easeKeys(c.deploy, t, 0), 0, 1);
  } else {
    if (c.deployAt != null) {
      deploy *= t < c.deployAt ? 0.08 : smooth(clamp((t - c.deployAt) / Math.max(0.1, c.deployDur), 0, 1));
    }
    if (c.retractAt != null && t > c.retractAt) {
      deploy *= 1 - smooth(clamp((t - c.retractAt) / Math.max(0.1, c.retractDur), 0, 1));
    }
  }
  const rpm = rotorRpmAt(spec, t, F.at);
  const swayK = c.sway * (0.25 + 0.75 * rpm) * deploy;
  const trail = clamp((F.at.vel || 0) * 0.03, -0.22, 0.28);
  const swayPitch = (Math.sin(t * 2.3 + 0.4) * 0.035 + trail * 0.45) * swayK;
  const swayRoll = (Math.cos(t * 1.85 + 1.1) * 0.042 - trail * 0.65 * sgn) * swayK;
  const quat = new THREE.Quaternion().setFromAxisAngle(Y, outYaw).multiply(new THREE.Quaternion().setFromEuler(_ladEul.set(swayPitch, 0, swayRoll, "YXZ")));
  const len = c.length * deploy;
  const botW = new THREE.Vector3(0, -len, 0).applyQuaternion(quat).add(topW);
  return { topW, botW, quat, outYaw, inYaw: outYaw + Math.PI, len, fullLen: c.length, deploy, rungGap: c.rungGap, sgn };
}

/** The value of one model joint at t (hinge deg, slide m, spin deg). */
const CRANK_RATIO = 2.6;
export function jointAt(spec, name, t, at = null) {
  if (!TURRET_ATTACHED.has(spec) && (spec?.turret || spec?.fire)) attachVehicleTurretAndRecoil(spec, null, null);
  const g = vehicleGeo(spec);
  const j = g && g.joints[name];
  const keys = (spec.joints && spec.joints[name]) || (AUTO.get(spec) || {})[name];
  if (keys) {
    const base = easeKeys(keys, t, j ? j.rest : 0);
    if (name === "gun" && !(spec.joints && spec.joints.gun)) {
      return clamp(base + gunMuzzleJumpAt(spec, t), j?.min ?? -10, j?.max ?? 40);
    }
    return base;
  }
  if (!j) return name === "recoil" ? barrelRecoilAt(spec, t) : 0;
  if (name === "recoil") return barrelRecoilAt(spec, t);
  const p = at || vehicleAt(spec, t);
  if (IS_RAIL(spec)) {
    const rd = railDoorAt(spec, name, t, p);
    if (rd != null) return rd;
  }
  if (IS_AIRCRAFT(spec)) {
    if (IS_FIXED_WING(spec)) {
      if (name.startsWith("prop_") || name.startsWith("fan_")) {
        return rotorAngleAt(spec, t) * (spec.propDir ?? 1) * (name.startsWith("fan_") ? 1.25 : 1.0);
      }
      if (name === "gear_f" || name === "gear_l" || name === "gear_r") {
        return gearAt(spec, t).norm * (j.max ?? 90);
      }
      if (name.startsWith("gear_door_")) {
        return gearAt(spec, t).doorNorm * (j.max ?? 88);
      }
      if (name === "wheel_f" || name === "wheel_l" || name === "wheel_r") {
        const wd = groundWheelDistAt(spec, t) ?? p.dist;
        const wr = g.plane?.wheels?.[name]?.radius || g.wheelR || 0.35;
        return (wd / wr / vehicleScale(spec)) * DEG;
      }
      const stairsDoor = spec.stairs && (typeof spec.stairs === "object" ? (spec.stairs.door || "door_fl") : "door_fl");
      const slideDoor = spec.escapeSlide && (typeof spec.escapeSlide === "object" ? (spec.escapeSlide.door || "door_rl") : "door_rl");
      const doorAuto =
        (stairsDoor === name) ||
        (slideDoor === name && t >= ((typeof spec.escapeSlide === "object" ? spec.escapeSlide.at : 0) ?? 0) - 0.5) ||
        (spec.doorsOpen === true || spec.doorsOpen === name || (Array.isArray(spec.doorsOpen) && spec.doorsOpen.includes(name)));
      if (doorAuto && g.plane?.doors?.[name]) return j.max ?? 85;
    } else {
      if (name === "rotor_main") return rotorAngleAt(spec, t) * (spec.rotorMainDir ?? 1);
      if (name === "rotor_tail") return rotorAngleAt(spec, t) * (spec.rotorTailRatio ?? ROTOR_TAIL_RATIO) * (spec.rotorTailDir ?? 1);
      if ((name === "door_l" || name === "door_r") && spec.doorsOpen) {
        const want = spec.doorsOpen === true || spec.doorsOpen === name || (Array.isArray(spec.doorsOpen) && spec.doorsOpen.includes(name));
        if (want) return j.max ?? 1.22;
      }
    }
  }
  if (IS_WATERCRAFT(spec)) {
    if (name === "radar") {
      const st = vehicleStateAt(spec, t);
      if (st === "wrecked" || st === "blackout" || st === "abandoned") return j.rest ?? 0;
      return (t * (spec.radarSpeed ?? 140)) % 360;
    }
    if (name === "motor") {
      if (vehicleStateAt(spec, t) === "wrecked") return j.rest ?? 24;
      return clamp(-p.speed * 0.8, j.min ?? -10, j.max ?? 65);
    }
    if (name === "oar_l" || name === "oar_r") {
      if (p.speed <= 0.12) return j.rest ?? 0;
      const stroke = Math.sin(p.dist * 2.1 + t * 0.35);
      return clamp(24 + 26 * stroke, j.min ?? -5, j.max ?? 60);
    }
  }
  if (/^steer(_f[lr])?$/.test(name)) return clamp(p.steer * DEG, j.min ?? -35, j.max ?? 35);
  if (name === "steering_wheel") return clamp(-p.steer * DEG * (spec.steerRatio ?? STEER_RATIO), j.min ?? -450, j.max ?? 450);
  // (a bicycle's cranks: one turn per 2.6 turns of the wheels)
  if (name === "crank") return (p.dist / (g.wheelR || 0.32) / vehicleScale(spec) / CRANK_RATIO) * DEG;
  if (j.kind === "spin") return (p.dist / (g.wheelR || 0.32) / vehicleScale(spec)) * DEG;
  if (j.kind === "scroll") return trackDistAt(spec, name, t) / (vehicleScale(spec) || 1);
  if (name === "gun") return clamp((j.rest ?? 0) + gunMuzzleJumpAt(spec, t), j.min ?? -10, j.max ?? 40);
  return j.rest ?? 0;
}

/** Transform a local model-space vector through a joint and all of its parent joints up to chassis space. */
export function applyJointChain(spec, localVec, jointName, t, at = null) {
  const g = vehicleGeo(spec);
  const v = localVec.clone();
  if (!g || !jointName) return v;
  let cur = jointName;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const j = g.joints[cur];
    if (!j) break;
    const val = jointAt(spec, cur, t, at);
    if (j.kind === "slide") {
      const ax = new THREE.Vector3(...j.axis).normalize();
      v.addScaledVector(ax, val);
    } else if (j.kind === "hinge" || j.kind === "spin") {
      const p0 = new THREE.Vector3(...j.pivot);
      const ax = new THREE.Vector3(...j.axis).normalize();
      v.sub(p0).applyAxisAngle(ax, (val * Math.PI) / 180).add(p0);
    }
    cur = j.parent;
  }
  return v;
}

/** Return the primary joint node that carries a seat or hydraulic point on a vehicle, or null. */
export function seatJointNode(spec, name) {
  const g = vehicleGeo(spec);
  if (!g || !name) return null;
  if (/^hatch_(top|ring|rim_[lrfb]|deck|drop)$/.test(name)) return g.hatch?.parent && g.joints[g.hatch.parent] ? g.hatch.parent : null;
  if (g.anchors[name]?.node && g.joints[g.anchors[name].node]) return g.anchors[name].node;
  const H = g.hydraulics;
  if (!H) return null;
  if (H.kind === "forklift" && /^fork_/.test(name) && name !== "fork_approach") return "mast";
  if (H.kind === "line_truck" && /^(bucket|basket)_/.test(name) && !/^(bucket|basket)_enter$/.test(name)) return "boom";
  if (H.kind === "fire_engine" && /^ladder_/.test(name) && name !== "ladder_base") return "ladder";
  if (H.kind === "mobile_crane") {
    if (name === "crane_seat" || name === "crane_enter") return "slew";
    if (name === "boom_head" || /^hook/.test(name)) return "boom";
  }
  return null;
}

/** Combined local orientation quaternion of a joint chain (`root -> ... -> jointName`) in chassis space. */
export function jointChainQuat(spec, jointName, t, at = null) {
  const g = vehicleGeo(spec);
  const Q = new THREE.Quaternion();
  if (!g || !jointName) return Q;
  const chain = [];
  let cur = jointName;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    if (g.joints[cur]) chain.push(cur);
    cur = g.joints[cur]?.parent;
  }
  for (let i = chain.length - 1; i >= 0; i--) {
    const j = g.joints[chain[i]];
    if (j.kind === "hinge" || j.kind === "spin") {
      const ax = new THREE.Vector3(...j.axis).normalize();
      Q.multiply(new THREE.Quaternion().setFromAxisAngle(ax, (jointAt(spec, chain[i], t, at) * Math.PI) / 180));
    }
  }
  return Q;
}

/** A point of the model in its OWN frame (metres, unscaled) at t: an anchor, or a point on the steering-wheel rim
 *  (`wheel_l` / `wheel_r` = the hands at ten to two, `wheel_top`, or `wheel@<deg>` — 0 = the car's left, 90 = up) turned with the wheel. */
export function vehicleLocalPoint(spec, name, t, at = null) {
  const g = vehicleGeo(spec);
  if (!g) return null;
  if (/^wheel(_l|_r|_top|@-?[\d.]+)$/.test(name) && g.wheel) {
    const W = g.wheel;
    const deg = name === "wheel_l" ? 28 : name === "wheel_r" ? 152 : name === "wheel_top" ? 90 : Number(name.split("@")[1]);
    // (the joint turns the rim about its axis: a rim point at angle φ goes to φ + θ — φ - θ when the plane's v was flipped;
    //  the hand grips `wheel_l` / `wheel_r` go with the rim up to ±GRIP_HOLD°, past that the rim slides through the hands —
    //  further round, the shoulders could not follow)
    let th = jointAt(spec, "steering_wheel", t, at);
    if (name === "wheel_l" || name === "wheel_r") th = GRIP_HOLD * Math.tanh(th / GRIP_HOLD);
    const a = ((deg + W.sgn * th) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return new THREE.Vector3(W.pivot[0] + W.r * (c * W.u[0] + s * W.v[0]), W.pivot[1] + W.r * (c * W.u[1] + s * W.v[1]), W.pivot[2] + W.r * (c * W.u[2] + s * W.v[2]));
  }
  // wave 6b: points of a side door (`handle_fl`, `pull_fl`, `edge_fl`, `rim_fl` — they swing with the door), and the spots on the
  // ground beside it (`board_fl` = where one stands to open it, `shut_fl` = where one stands to push it shut); a high cab door
  // adds `grab_fl` / `grab2_fl` (the frame by the hinge / the rear post of the opening) and `climb_fl` (the ground facing its step)
  const dm = /^(handle|pull|edge|rim|board|shut|grab|grab2|climb|tread)_(\w+)$/.exec(name);
  if (dm && g.doors && g.doors["door_" + dm[2]]) return doorPoint(spec, g.doors["door_" + dm[2]], "door_" + dm[2], dm[1], t, at);
  // wave 6b-2: the tailgate — `gate_px` / `gate_nx` (its free edge, on the +x / −x side: shut it is the top, dropped the far
  // end) and `tail_board` (the ground behind it, where one drops it and climbs)
  if (g.tailgate && (name === "gate_px" || name === "gate_nx" || name === "tail_board")) {
    const T = g.tailgate;
    // (close enough to take the shut tailgate's top, and to put the hands on its end once it is down)
    if (name === "tail_board") return new THREE.Vector3(0, 0, T.pivot[2] - 0.6);
    const v = new THREE.Vector3(name === "gate_px" ? 0.32 : -0.32, T.top - 0.02 - T.pivot[1], T.z - T.pivot[2]);
    v.applyAxisAngle(new THREE.Vector3(...T.axis), (jointAt(spec, "tailgate", t, at) * Math.PI) / 180);
    return v.add(new THREE.Vector3(...T.pivot));
  }
  // a two-wheeler's grips turn with the bars (the `steer` joint), a bicycle's pedals go round with the cranks; `ground_l` /
  // `ground_r` = where a foot goes down at a stop (beside the pegs, on the ground) — wave 6c
  if (TWO_WHEEL(spec)) {
    if ((name === "grip_bar_l" || name === "grip_bar_r") && g.joints.steer && g.anchors[name]) {
      const j = g.joints.steer, v = new THREE.Vector3(...g.anchors[name].pos).sub(new THREE.Vector3(...j.pivot));
      v.applyAxisAngle(new THREE.Vector3(...j.axis).normalize(), (jointAt(spec, "steer", t, at) * Math.PI) / 180);
      return v.add(new THREE.Vector3(...j.pivot));
    }
    if ((name === "pedal_l" || name === "pedal_r") && g.joints.crank && g.anchors[name === "pedal_l" ? "foot_l" : "foot_r"]) {
      // (the foot_l / foot_r points sit on the pedals at rest: turned with the cranks)
      const j = g.joints.crank, P0 = new THREE.Vector3(...j.pivot);
      const v = new THREE.Vector3(...g.anchors[name === "pedal_l" ? "foot_l" : "foot_r"].pos).sub(P0);
      return v.applyAxisAngle(new THREE.Vector3(...j.axis).normalize(), (jointAt(spec, "crank", t, at) * Math.PI) / 180).add(P0);
    }
    if (name === "ground_l" || name === "ground_r") {
      const f = g.anchors[name === "ground_l" ? "foot_l" : "foot_r"], S = g.anchors.seat_driver;
      // (beside the seat, a little ahead of it: straight down from the hip)
      if (f && S) return new THREE.Vector3(Math.sign(f.pos[0] || 1) * Math.max(0.36, Math.abs(f.pos[0]) + 0.1), 0, S.pos[2] + 0.12);
    }
    // the spots to stand at to get on (the machine's left): beside the seat / the pillion seat; the pillion's feet (no pegs
    // drawn on the models yet: by the swingarm, under the pillion seat's front)
    // (6c-2: `mount_r` / `mount_pillion_r` = the same on its right)
    const S = g.anchors[/^(mount_pillion|pillion_[lr])/.test(name) ? "seat_pillion" : "seat_driver"];
    // (the rider's spot: its near grip an easy arm's length ahead — the pillion's: beside its seat)
    const G = g.anchors[name === "mount_r" ? "grip_bar_r" : "grip_bar_l"];
    // (a tall seat: it stands further out — the machine is tipped over toward it as the leg goes over, motion-board mountTilt)
    const out = 0.34 + Math.max(0, (g.anchors.seat_driver ? g.anchors.seat_driver.pos[1] : 0.7) - 0.72) * 0.35;
    // (on its right it leans away on its kickstand, the grip further off: a step nearer)
    if (S && (name === "mount_l" || name === "mount_r")) return new THREE.Vector3(S.pos[0] + (name === "mount_r" ? 0.03 - out : out), 0, G ? G.pos[2] - 0.42 : S.pos[2]);
    // (the pillion: a little ahead of its seat — its leg goes over the seat, not the backrest behind it; not so far forward that it stands in the rider)
    if (S && (name === "mount_pillion" || name === "mount_pillion_r")) return new THREE.Vector3(S.pos[0] + (name === "mount_pillion_r" ? -0.42 : 0.42), 0, S.pos[2] + 0.2);
    if (S && (name === "pillion_l" || name === "pillion_r")) return new THREE.Vector3(name === "pillion_l" ? 0.2 : -0.2, 0.3, S.pos[2] + 0.28);
  }
  // watercraft derived points: gunwale rails, cockpit/deck step spots, dock berth points, live oar grips, helm wheel grips
  if (IS_WATERCRAFT(spec) && g.hull) {
    const H = g.hull;
    if (name === "gunwale_l" || name === "gunwale_r") {
      const sgn = name === "gunwale_l" ? 1 : -1;
      return new THREE.Vector3(sgn * H.halfW * 0.84, H.gunwaleY, H.boardZ);
    }
    if (name === "deck_l" || name === "deck_r" || name === "cockpit") {
      const sgn = name === "deck_l" ? 1 : name === "deck_r" ? -1 : 0;
      return new THREE.Vector3(sgn * H.halfW * 0.34, H.floorY, H.boardZ);
    }
    if (name === "dock_port" || name === "dock_stbd" || name === "dock_side") {
      const sgn = name === "dock_stbd" ? -1 : 1;
      return new THREE.Vector3(sgn * (H.halfW + 0.65), 0, H.boardZ);
    }
    if ((name === "oar_grip_l" || name === "oar_grip_r") && g.anchors[name === "oar_grip_l" ? "oar_l" : "oar_r"]) {
      const jn = name === "oar_grip_l" ? "oar_l" : "oar_r";
      const j = g.joints[jn], A = g.anchors[jn];
      if (!j) return new THREE.Vector3(...A.pos);
      const v = new THREE.Vector3(...A.pos).sub(new THREE.Vector3(...j.pivot));
      v.applyAxisAngle(new THREE.Vector3(...j.axis).normalize(), (jointAt(spec, jn, t, at) * Math.PI) / 180);
      return v.add(new THREE.Vector3(...j.pivot));
    }
    if (name === "helm_l" || name === "helm_r") {
      const sgn = name === "helm_l" ? 1 : -1;
      const hd = g.anchors.helm || g.anchors.seat_driver;
      if (hd) {
        if (g.id === "big_boat") return new THREE.Vector3(hd.pos[0] + sgn * 0.16, hd.pos[1] - 0.08, hd.pos[2] + 0.22);
        return new THREE.Vector3(hd.pos[0] + sgn * 0.12, hd.pos[1] + 0.20, hd.pos[2] + 0.26);
      }
    }
  }
  if (IS_RAIL(spec)) {
    const rp = railLocalPoint(spec, name, t, at);
    if (rp) return rp;
  }
  // aircraft (helicopter) derived points: cabin bench seats, doorway edges, skid steps, sliding door handles, rope ladder anchors
  if (IS_AIRCRAFT(spec) && g.heli) {
    const H = g.heli;
    if (name === "seat_cabin") return new THREE.Vector3(0, H.yBench, H.zBench);
    if (name === "seat_cabin_l") return new THREE.Vector3(-H.xCab * 0.44, H.yBench, H.zBench);
    if (name === "seat_cabin_r") return new THREE.Vector3(H.xCab * 0.44, H.yBench, H.zBench);
    if (name === "door_edge_l") return new THREE.Vector3(-(H.xCab - 0.14), H.yFloor, H.zDoorMid);
    if (name === "door_edge_r") return new THREE.Vector3(H.xCab - 0.14, H.yFloor, H.zDoorMid);
    if (name === "skid_l") return new THREE.Vector3(-H.xSkid, H.ySkidStep, H.zDoorMid);
    if (name === "skid_r") return new THREE.Vector3(H.xSkid, H.ySkidStep, H.zDoorMid);
    if (name === "board_l") return new THREE.Vector3(-(H.xDoorMax + 0.55), 0, H.zDoorMid);
    if (name === "board_r") return new THREE.Vector3(H.xDoorMax + 0.55, 0, H.zDoorMid);
    if (name === "rope_top_r") return new THREE.Vector3(Math.max(H.xCab + 0.18, H.xSkid + 0.24), H.yFloor + 0.05, H.zDoorMid);
    if (name === "rope_top_l") return new THREE.Vector3(-Math.max(H.xCab + 0.18, H.xSkid + 0.24), H.yFloor + 0.05, H.zDoorMid);
    if (name === "rope_top_winch") {
      const slide = jointAt(spec, "winch", t, at);
      return new THREE.Vector3(H.winchPos[0], H.winchPos[1] - slide, H.winchPos[2]);
    }
    if (name === "door_handle_l" || name === "door_handle_r") {
      const dn = name === "door_handle_l" ? "door_l" : "door_r";
      const d = H.doors?.[dn];
      if (d) {
        const slide = jointAt(spec, dn, t, at);
        return new THREE.Vector3(d.xDoor + d.side * 0.04, d.yMin + 0.65, d.zMax - 0.2 - slide);
      }
    }
    if (name === "door_grab_l" || name === "door_grab_r") {
      const dn = name === "door_grab_l" ? "door_l" : "door_r";
      const d = H.doors?.[dn];
      if (d) {
        // Fixed front door-frame grab handle (stays put when the sliding cabin door opens)
        return new THREE.Vector3(d.xDoor - d.side * 0.04, d.yMin + 0.72, H.zDoorMid + 0.34);
      }
    }
    const lm = /^ladder@(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)$/.exec(name);
    if (lm) {
      const L = ropeLadderAt(spec, null, t);
      if (L) {
        const F = vehicleFrame(spec, t);
        const wp = new THREE.Vector3(+lm[2], -Number(lm[1]), +lm[3]).applyQuaternion(L.quat).add(L.topW);
        return wp.sub(F.pos).applyQuaternion(F.quat.clone().invert()).divideScalar(F.scale);
      }
    }
  }
  // any point + an offset in model metres: "bed_rail_l+0,0,-0.6"
  const om = /^(.+)\+(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)$/.exec(name);
  if (om) {
    const p = vehicleLocalPoint(spec, om[1], t, at);
    return p ? p.add(new THREE.Vector3(+om[2], +om[3], +om[4])) : null;
  }
  // Hydraulic joint-attached standing/grip/work points (forklift, line_truck, fire_engine, mobile_crane)
  const H = g.hydraulics;
  if (H) {
    if (H.kind === "forklift") {
      const zMid = H.forkZ0 + Math.min(0.36, (H.forkZ1 - H.forkZ0) * 0.45);
      if (name === "fork_stand") return applyJointChain(spec, new THREE.Vector3(0, H.forkTopY, zMid), "mast", t, at);
      if (name === "fork_l") return applyJointChain(spec, new THREE.Vector3(0.23, H.forkTopY, zMid), "mast", t, at);
      if (name === "fork_r") return applyJointChain(spec, new THREE.Vector3(-0.23, H.forkTopY, zMid), "mast", t, at);
      if (name === "fork_grab_l") return applyJointChain(spec, new THREE.Vector3(0.24, H.backrestTopY - 0.02, H.backrestZ), "mast", t, at);
      if (name === "fork_grab_r") return applyJointChain(spec, new THREE.Vector3(-0.24, H.backrestTopY - 0.02, H.backrestZ), "mast", t, at);
      if (name === "fork_approach") return new THREE.Vector3(0, 0, H.forkZ1 + 0.45);
      if (name === "lever_mast") return new THREE.Vector3(...H.leverMast);
      if ((name === "wheel_l" || name === "wheel_r") && !g.wheel && H.wheelFallback) {
        const w = H.wheelFallback, sgn = name === "wheel_l" ? 1 : -1;
        return new THREE.Vector3(w.pos[0] + sgn * w.r * 0.88, w.pos[1] + 0.03, w.pos[2]);
      }
    }
    if (H.kind === "line_truck") {
      const [fx, fy, fz] = H.floorPos;
      if (/^(bucket|basket)_(floor|stand)$/.test(name)) return applyJointChain(spec, new THREE.Vector3(fx, fy, fz), "boom", t, at);
      if (/^(bucket|basket)_rim_f$/.test(name)) return applyJointChain(spec, new THREE.Vector3(fx, H.rimY, fz + H.halfD), "boom", t, at);
      if (/^(bucket|basket)_rim_b$/.test(name)) return applyJointChain(spec, new THREE.Vector3(fx, H.rimY, fz - H.halfD), "boom", t, at);
      if (/^(bucket|basket)_rim_l$/.test(name)) return applyJointChain(spec, new THREE.Vector3(fx + H.halfW, H.rimY, fz), "boom", t, at);
      if (/^(bucket|basket)_rim_r$/.test(name)) return applyJointChain(spec, new THREE.Vector3(fx - H.halfW, H.rimY, fz), "boom", t, at);
      if (/^(bucket|basket)_grab_[lr]$/.test(name)) {
        const sgn = name.endsWith("_l") ? 1 : -1;
        const boomRad = clamp(jointAt(spec, "boom", t, at) * RAD, 0, Math.PI * 0.48);
        const zRim = fz - H.halfD * clamp(Math.sin(boomRad) * 1.15, 0, 1);
        return applyJointChain(spec, new THREE.Vector3(fx + sgn * H.halfW, H.rimY, zRim), "boom", t, at);
      }
      if (/^(bucket|basket)_controls$/.test(name)) return applyJointChain(spec, new THREE.Vector3(...H.controlPos), "boom", t, at);
      if (/^(bucket|basket)_enter$/.test(name)) return new THREE.Vector3(fx, 0, fz - H.halfD - 0.55);
    }
    if (H.kind === "fire_engine") {
      if (name === "ladder_top_stand") return applyJointChain(spec, new THREE.Vector3(...H.tipStand), "ladder", t, at);
      if (name === "ladder_grab_l") return applyJointChain(spec, new THREE.Vector3(...H.tipGrabL), "ladder", t, at);
      if (name === "ladder_grab_r") return applyJointChain(spec, new THREE.Vector3(...H.tipGrabR), "ladder", t, at);
      if (name === "ladder_base") return new THREE.Vector3(0, 0, H.zBack - 0.65);
      const lm = /^ladder_(rung|rail_l|rail_r)@(-?[\d.]+)$/.exec(name);
      if (lm) {
        const u = clamp(Number(lm[2]), 0, 1);
        const z = (H.zBack + 0.25) + u * ((H.zTip - 0.20) - (H.zBack + 0.25));
        const x = lm[1] === "rail_l" ? H.halfW : lm[1] === "rail_r" ? -H.halfW : 0;
        const y = lm[1] === "rung" ? H.lY + 0.02 : H.lY + 0.08;
        return applyJointChain(spec, new THREE.Vector3(x, y, z), "ladder", t, at);
      }
    }
    if (H.kind === "mobile_crane") {
      if (name === "boom_head") return applyJointChain(spec, new THREE.Vector3(...H.boomHead), "boom", t, at);
      if (name === "crane_seat") return applyJointChain(spec, new THREE.Vector3(...H.craneCabSeat), "slew", t, at);
      if (name === "crane_enter") return applyJointChain(spec, new THREE.Vector3(...H.craneCabEnter), "slew", t, at);
      if (name === "hook_hang" || name === "hook_drop") {
        const hp = applyJointChain(spec, new THREE.Vector3(...H.hookRest), "boom", t, at);
        const drop = hoistDropAt(spec, t);
        if (drop > 0) {
          const dt = 0.05;
          const slewRate = (jointAt(spec, "slew", t + dt) - jointAt(spec, "slew", t - dt)) / (2 * dt);
          const sway = clamp((slewRate * RAD) * 0.22, -0.35, 0.35);
          const sc = vehicleScale(spec) || 1;
          hp.y -= drop / sc;
          hp.x += sway * Math.min(1, drop * 0.4);
        }
        return hp;
      }
    }
  }
  // Roof hatch geometry (`geo.hatch`): lid handle swings with `hatch`, while ring / hatch_top / coaming rims follow ONLY `H.parent` (e.g. `turret` on a tank)
  if (g.hatch && /^hatch_/.test(name)) {
    const H = g.hatch;
    const roofY = g.roof ? Math.max(H.yBase, g.roof.y) : H.yBase;
    if (name === "hatch_ring" || name === "hatch_top") {
      const base = name === "hatch_top" && g.anchors.hatch_top ? new THREE.Vector3(...g.anchors.hatch_top.pos) : new THREE.Vector3(H.cx, H.yBase + 0.02, H.zMid);
      return H.parent ? applyJointChain(spec, base, H.parent, t, at) : base;
    }
    if (name === "hatch_handle") {
      const zFree = H.openDir > 0 ? H.zBack + 0.05 : H.zFront - 0.05;
      return applyJointChain(spec, new THREE.Vector3(H.cx, H.yBase + 0.03, zFree), H.name, t, at);
    }
    if (name === "hatch_rim_l" || name === "hatch_rim_r" || name === "hatch_rim_f" || name === "hatch_rim_b") {
      const dx = name === "hatch_rim_l" ? H.rLid * 0.72 : name === "hatch_rim_r" ? -H.rLid * 0.72 : 0;
      const dz = name === "hatch_rim_f" ? H.rLid * 0.72 : name === "hatch_rim_b" ? -H.rLid * 0.72 : 0;
      const base = new THREE.Vector3(H.cx + dx, H.yBase + 0.08, H.zMid + dz);
      return H.parent ? applyJointChain(spec, base, H.parent, t, at) : base;
    }
    if (name === "hatch_deck") {
      const zStand = H.zMid - H.openDir * (H.rLid + 0.24);
      const base = new THREE.Vector3(H.cx, roofY, zStand);
      return H.parent ? applyJointChain(spec, base, H.parent, t, at) : base;
    }
    if (name === "hatch_drop") {
      const seatD = g.anchors.seat_driver;
      const yDrop = seatD ? seatD.pos[1] : Math.max(0.28, H.yBase - 0.95);
      const base = new THREE.Vector3(H.cx, yDrop, H.zMid);
      return H.parent ? applyJointChain(spec, base, H.parent, t, at) : base;
    }
  }
  // Walkable roof deck (`geo.roof`): roof climb approach, rear step, roof rim grips, and standing/crouching spots
  if (g.roof && /^roof_/.test(name)) {
    const R = g.roof;
    if (name === "roof_top") return new THREE.Vector3(0, R.y, R.zMid);
    if (name === "roof_front") return new THREE.Vector3(0, R.y, Math.min(R.zMax - 0.25, R.zMid + 0.5));
    if (name === "roof_back") return new THREE.Vector3(0, R.y, Math.max(R.zMin + 0.25, R.zMid - 0.5));
    if (name === "roof_edge") return new THREE.Vector3(0, R.y, R.zMin);
    if (name === "roof_step") return new THREE.Vector3(0, R.stepY, R.zBackEdge + 0.14);
    if (name === "roof_board") return new THREE.Vector3(0, 0, R.zBackEdge - 0.36);
    if (name === "roof_grab_l" || name === "roof_grab_r" || name === "roof_step_grab_l" || name === "roof_step_grab_r") {
      const sgn = name.endsWith("_l") ? 1 : -1;
      if (name.startsWith("roof_step_grab")) {
        return new THREE.Vector3(sgn * Math.min(0.4, R.halfW * 0.65), Math.min(R.y, Math.max(1.05, R.stepY + 0.14)), R.zBackEdge + 0.12);
      }
      return new THREE.Vector3(sgn * Math.min(0.45, R.halfW * 0.72), R.y, R.zMin + 0.05);
    }
  }
  // Unified cargo / large truck bed points (`geo.cargo`): `cargo_*`, `ramp_*`, `tail_board` / `bed_rail_*` / `cab_roof_edge_*` fallbacks
  if (g.cargo) {
    const C = g.cargo;
    if (name === "cargo_floor" || (name === "bed" && !g.anchors.bed)) return new THREE.Vector3(0, C.yFloor, C.zMid);
    if (name === "cargo_rail_l" || name === "cargo_rail_r" || ((name === "bed_rail_l" || name === "bed_rail_r") && !g.anchors[name])) {
      const sgn = name.endsWith("_l") ? 1 : -1;
      return new THREE.Vector3(sgn * C.halfW, C.railY, C.zMid);
    }
    if ((name === "cargo_rack_l" || name === "cargo_rack_r" || name === "cab_roof_edge_l" || name === "cab_roof_edge_r") && C.rack) {
      const sgn = name.endsWith("_l") ? 1 : -1;
      return new THREE.Vector3(sgn * 0.26, C.rack.y, C.rack.z);
    }
    if (name === "cargo_step") return new THREE.Vector3(0, C.stepY, C.zBack + 0.08);
    if (name === "cargo_board" || (name === "tail_board" && !g.tailgate)) {
      const rampOff = C.ramp ? C.ramp.len * 0.85 + 0.35 : 0.42;
      return new THREE.Vector3(0, 0, C.zBack - rampOff);
    }
    if (name === "ramp_end" && C.ramp) {
      const R = C.ramp;
      const v = new THREE.Vector3(0, R.top - R.pivot[1], 0);
      v.applyAxisAngle(new THREE.Vector3(...R.axis), (jointAt(spec, "ramp", t, at) * Math.PI) / 180);
      return v.add(new THREE.Vector3(...R.pivot));
    }
    if (name === "cargo_edge_l" || name === "cargo_edge_r") {
      const sgn = name === "cargo_edge_l" ? 1 : -1;
      return new THREE.Vector3(sgn * Math.min(0.36, C.halfW * 0.55), C.yFloor, C.zMin);
    }
  }
  // Open / doorless cab boarding points (`cab_enter`, `cab_step`, `cab_grab`, `cab_grab2`) for work_machine & military
  if (/^cab_(enter|step|grab|grab2)(_[lr])?$/.test(name)) {
    const rightSide = name.endsWith("_r");
    const ent = g.anchors[rightSide ? "enter_r" : "enter_l"] || g.anchors.enter_l;
    const seat = g.anchors[rightSide ? "seat_front" : "seat_driver"] || g.anchors.seat_driver;
    const sgn = ent ? Math.sign(ent.pos[0] || 1) : (rightSide ? -1 : 1);
    const sx = ent ? ent.pos[0] : (seat ? seat.pos[0] + sgn * 0.72 : sgn * (g.halfW + 0.36));
    const sz = ent ? ent.pos[2] : (seat ? seat.pos[2] : 0.25);
    const sy = seat ? seat.pos[1] : 0.9;
    const base = name.startsWith("cab_enter") ? new THREE.Vector3(sx + sgn * 0.12, 0, sz)
      : name.startsWith("cab_step") ? new THREE.Vector3(sx - sgn * 0.16, Math.min(0.42, Math.max(0.24, sy * 0.38)), sz)
      : name.startsWith("cab_grab2") ? new THREE.Vector3(sx - sgn * 0.24, sy + 0.56, sz - 0.24)
      : new THREE.Vector3(sx - sgn * 0.22, sy + 0.62, sz + 0.26);
    return ent?.node && g.joints[ent.node] ? applyJointChain(spec, base, ent.node, t, at) : base;
  }
  const A = g.anchors[name];
  if (!A) return null;
  const v = new THREE.Vector3(...A.pos);
  if (name === "muzzle" && A.node === "gun" && !g.joints.recoil) v.z -= barrelRecoilAt(spec, t);
  return A.node && g.joints[A.node] ? applyJointChain(spec, v, A.node, t, at) : v;
}
// how far along a door its inside pull is: 0.28 of it, or nearer the seat on a long door (a pickup's) — within reach of
// the one sitting there (wave 6b-2; a high cab door is pulled shut standing in the doorway: 0.28)
const PULL_SEAT = { door_fl: "seat_driver", door_fr: "seat_front", door_rl: "seat_rear_l", door_rr: "seat_rear_r" };
function pullAlong(spec, d, joint) {
  const A = vehicleGeo(spec).anchors[PULL_SEAT[joint]];
  const base = d.len * 0.28;
  // (only a wide cab: the seat far in from the door, as motion-board.js draws such a door in while sitting)
  return A && d.yMin < 0.6 && Math.abs(d.innerX - A.pos[0]) > 0.38 ? Math.min(d.len * 0.5, Math.max(base, Math.abs(d.pivot[2] - A.pos[2]) - 0.24)) : base;
}
/** A point of a side door (model metres, its own frame), turned with the door's joint at t. */
function doorPoint(spec, d, joint, kind, t, at) {
  const s = d.side, [ax, az] = d.along, P = d.pivot, H = d.yMax - d.yMin;
  // (both spots stand outside the arc the door's far end sweeps: board = behind it, to open it; shut = beside its far end
  //  as it stands open, to push it shut from outside)
  if (kind === "board") return new THREE.Vector3(P[0] + s * 0.42 + ax * d.len, 0, P[2] + az * (d.len + 0.3));
  if (kind === "shut") return new THREE.Vector3(d.outerX + s * 0.5, 0, P[2] + az * (d.len + 0.25));
  // (a high cab: the spot facing its step, and the grab handles on the frame — they stay with the body, not the door)
  if (kind === "climb") return new THREE.Vector3((d.step ? d.step.x : d.outerX) + s * 0.42, 0, P[2] + az * d.len * 0.5);
  if (kind === "tread") return new THREE.Vector3(d.step ? d.step.x : d.outerX, d.step ? d.step.y : d.yMin * 0.5, P[2] + az * d.len * 0.5);
  if (kind === "grab") return new THREE.Vector3(d.outerX - s * 0.06, d.yMin + 0.72, P[2] + az * 0.22);
  if (kind === "grab2") return new THREE.Vector3(d.outerX - s * 0.04, d.yMin + 0.6, P[2] + az * (d.len + 0.03));
  // handle = outside, near the far end; pull = the inside pull, near the hinge (reachable from the seat with the door open);
  // edge = the panel's inner face at its far end, just under the window (held from inside, getting in / out); rim = its
  // outer face there (pushed from outside to shut it)
  // (the handle of a high door is low on it — where the kit draws it — a hand from the ground reaches)
  const p = kind === "handle" ? [d.outerX + s * 0.025, d.yMin > 0.6 ? d.yMin + 0.48 : d.yMin + H * 0.55, P[2] + az * d.len * 0.8]
    : kind === "pull" ? [d.innerX - s * 0.1, d.yMin + H * 0.5, P[2] + az * pullAlong(spec, d, joint)]
      : kind === "edge" ? [d.innerX - s * 0.03, d.yMin + H * 0.56, P[2] + az * d.len * 0.9]
        : [d.outerX + s * 0.03, d.yMin + H * 0.56, P[2] + az * d.len * 0.9];
  const v = new THREE.Vector3(p[0] - P[0], p[1] - P[1], p[2] - P[2]);
  v.applyAxisAngle(new THREE.Vector3(...d.axis), (jointAt(spec, joint, t, at) * Math.PI) / 180);
  return v.add(new THREE.Vector3(...P));
}
/** The same point in the world at t. */
export function vehiclePoint(spec, name, t) {
  const F = vehicleFrame(spec, t);
  const p = vehicleLocalPoint(spec, name, t, F.at);
  if (!p) return null;
  p.multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
  // (a spot on the ground stays on the ground, however the machine leans: wave 6c)
  if (/^(ground_[lr]|mount_[lr]|mount_pillion(_r)?)$/.test(name)) p.y = 0;
  if (/^(fork_approach|ladder_base|crane_enter|bucket_enter|basket_enter|roof_board|cargo_board|tail_board|cab_enter(_[lr])?)$/.test(name)) p.y = F.pos.y;
  // (a dock spot on a quay/pier sits on the quay/pier top at its edge)
  if (/^dock_(port|stbd|side)$/.test(name)) {
    const nb = spec._berths?.length ? nearestBerth(spec._berths, p.x, p.z, 5.0) : null;
    if (nb) {
      const [nx, nz] = nb.waterNormal;
      p.x = nb.edgePt[0] - nx * 0.55;
      p.z = nb.edgePt[1] - nz * 0.55;
      p.y = nb.topY;
    } else if (spec.dockY != null) {
      p.y = spec.dockY;
    } else if (spec._ground) {
      const gy = spec._ground(p.x, p.z);
      if (Number.isFinite(gy)) p.y = gy;
    } else {
      p.y = F.water?.level ?? 0;
    }
  }
  return p;
}

/** World position and direction `{ pos, dir }` of an anchor at time t (follows joint chain, recoil, and vehicle frame). */
export function vehiclePointPose(spec, name, t) {
  const g = vehicleGeo(spec);
  const F = vehicleFrame(spec, t);
  const pos = vehiclePoint(spec, name, t);
  if (!pos) return null;
  const A = g?.anchors?.[name];
  const dir = new THREE.Vector3(...(A?.dir || [0, 0, 1]));
  if (A?.node && g?.joints?.[A.node]) dir.applyQuaternion(jointChainQuat(spec, A.node, t, F.at));
  dir.applyQuaternion(F.quat).normalize();
  return { pos, dir };
}

// ---------------------------------------------------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------------------------------------------------
let _rotorBlurTex = null;
function rotorBlurTexture() {
  if (_rotorBlurTex || typeof document === "undefined") return _rotorBlurTex;
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d"), cx = S / 2, cy = S / 2, R = S * 0.48;
  ctx.clearRect(0, 0, S, S);
  // Subtle translucent swept disc
  const g = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R);
  g.addColorStop(0.0, "rgba(25,28,32,0.0)");
  g.addColorStop(0.14, "rgba(28,32,36,0.22)");
  g.addColorStop(0.84, "rgba(22,26,30,0.20)");
  g.addColorStop(0.91, "rgba(230,192,48,0.42)");
  g.addColorStop(0.96, "rgba(230,192,48,0.18)");
  g.addColorStop(1.0, "rgba(0,0,0,0.0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  // 4 motion-blurred blade streaks
  for (let b = 0; b < 4; b++) {
    const a0 = (b * Math.PI) / 2;
    for (let k = 0; k < 14; k++) {
      const a = a0 - k * 0.045;
      const al = 0.24 * (1 - k / 14);
      ctx.strokeStyle = `rgba(18,20,24,${al.toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.14, cy + Math.sin(a) * R * 0.14);
      ctx.lineTo(cx + Math.cos(a) * R * 0.90, cy + Math.sin(a) * R * 0.90);
      ctx.stroke();
    }
  }
  _rotorBlurTex = new THREE.CanvasTexture(c);
  _rotorBlurTex.needsUpdate = true;
  return _rotorBlurTex;
}

function attachRotorBlurDiscs(it, geo) {
  const tex = rotorBlurTexture();
  const discs = [], noInk = [];
  if (!tex || (!geo?.heli && !geo?.plane?.props?.length)) return { discs, noInk };
  const makeDisc = (radius, parentName, pivot, axisMode) => {
    const parent = it.innerNode?.(parentName);
    if (!parent) return;
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), mat);
    mesh.position.set(
      pivot[0],
      pivot[1] + (axisMode === "y" ? 0.01 : 0),
      pivot[2] + (axisMode === "z" ? 0.03 : 0),
    );
    if (axisMode === "y") mesh.rotation.x = -Math.PI / 2;
    else if (axisMode === "x") {
      mesh.rotation.y = Math.PI / 2;
      mesh.position.x -= 0.03;
    }
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.visible = false;
    mesh.renderOrder = 14;
    mesh.userData.noInk = true;
    parent.add(mesh);
    discs.push(mesh);
    noInk.push(mesh);
  };
  if (geo.heli) {
    makeDisc(geo.heli.rotorMain.radius, "rotor_main", geo.heli.rotorMain.pivot, "y");
    makeDisc(geo.heli.rotorTail.radius, "rotor_tail", geo.heli.rotorTail.pivot, "x");
  }
  if (geo.plane?.props) {
    for (const p of geo.plane.props) {
      makeDisc(p.radius * 0.96, p.name, p.pivot, "z");
    }
  }
  return { discs, noInk };
}

/** Attach SpotLight / PointLight beams onto `light_head*`, `light_mast`, and `light_roof` anchors of a vehicle item. */
export function createVehicleLights(spec, targetIt, itemsApi, noInk = []) {
  const entries = [];
  if (!targetIt || !itemsApi?.itemLight) return entries;
  const m = modelOf(spec);
  if (IS_RAIL(spec) && m?.params?.cab === false) return entries;

  const addSpot = (point, opts) => {
    if (!targetIt.anchor(point)) return;
    const L = itemsApi.itemLight(targetIt, { point, noInk, ...opts });
    if (!L) return;
    entries.push({
      kind: opts.beacon ? "beacon" : "spot",
      light: L,
      beam: targetIt._itemLight?.beam || null,
      baseIntensity: L.intensity,
    });
  };

  if (IS_AIRCRAFT(spec) && spec.searchlight) {
    const slCfg = typeof spec.searchlight === "object" ? spec.searchlight : {};
    addSpot("light_head", { color: 0xfff5dc, intensity: 28, distance: 45, angle: 0.36, cone: true, ...slCfg });
  }
  if (spec.lights && spec.lights !== false) {
    const hlCfg = typeof spec.lights === "object" && !Array.isArray(spec.lights) ? spec.lights : {};
    const defDist = IS_RAIL(spec) ? 38 : IS_WATERCRAFT(spec) ? 34 : 26;
    const defInt = IS_RAIL(spec) ? 14 : 12;
    for (const pt of ["light_head_l", "light_head_r", "light_head", "light_mast"]) {
      if (pt === "light_head" && IS_AIRCRAFT(spec) && spec.searchlight) continue;
      addSpot(pt, { color: 0xfff4d4, intensity: defInt, distance: defDist, angle: 0.42, cone: false, ...hlCfg });
    }
    if ((spec.beacon || hlCfg.beacon) && targetIt.anchor("light_roof")) {
      const a = targetIt.anchor("light_roof");
      const parent = targetIt.innerNode?.(a.node ?? null) || targetIt.group;
      const pl = new THREE.PointLight(hlCfg.beaconColor ?? 0x4b7eff, hlCfg.beaconIntensity ?? 6.5, hlCfg.beaconDistance ?? 14, 1.8);
      pl.position.set(...a.pos);
      parent.add(pl);
      entries.push({ kind: "beacon", light: pl, beam: null, baseIntensity: pl.intensity });
    }
  }
  return entries;
}

function applyVehicleLights(v, t, st) {
  if (!v.lights?.length) return;
  const spec = v.spec;
  const broken = st === "wrecked" || st === "burnt" || st === "blackout" || spec.blackout === true;
  let k = broken ? 0 : 1;
  if (k > 0) {
    if (Array.isArray(spec.lights)) k = clamp(easeKeys(spec.lights, t, 1), 0, 2);
    else if (typeof spec.lights === "object" && spec.lights.offAt != null && t >= spec.lights.offAt) k = 0;
  }
  for (const e of v.lights) {
    let ek = k;
    if (e.kind === "beacon" && ek > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 11.5);
      ek *= 0.25 + 0.75 * pulse;
      if (e.light.color) e.light.color.setHex(Math.sin(t * 5.75) >= 0 ? 0xe0392b : 0x2f6dff);
    }
    e.light.visible = ek > 0.01;
    e.light.intensity = e.baseIntensity * ek;
    if (e.beam) e.beam.visible = ek > 0.01;
  }
}

function extractGunRecoilGroups(byState, gq0) {
  const groups = [];
  if (!gq0?.gun || gq0.joints?.recoil) return groups;
  const cutZ = gq0.gun.cutZ;
  for (const it of Object.values(byState)) {
    const gunInner = it.innerNode?.("gun");
    if (!gunInner) continue;
    const bg = new THREE.Group();
    bg.name = "gun_barrel_recoil";
    const meshes = gunInner.children.filter((c) => c.isMesh && c.geometry?.attributes?.position);
    for (const m of meshes) {
      const pos = m.geometry.attributes.position;
      const nrm = m.geometry.attributes.normal;
      const keepP = [], keepN = [], movP = [], movN = [];
      for (let i = 0; i + 2 < pos.count; i += 3) {
        const mz = Math.max(pos.getZ(i), pos.getZ(i + 1), pos.getZ(i + 2));
        const tp = mz > cutZ ? movP : keepP;
        const tn = mz > cutZ ? movN : keepN;
        for (let j = 0; j < 3; j++) {
          const idx = i + j;
          tp.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
          if (nrm) tn.push(nrm.getX(idx), nrm.getY(idx), nrm.getZ(idx));
        }
      }
      if (!movP.length) continue;
      if (keepP.length) {
        const gKeep = new THREE.BufferGeometry();
        gKeep.setAttribute("position", new THREE.BufferAttribute(new Float32Array(keepP), 3));
        if (keepN.length) gKeep.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(keepN), 3));
        m.geometry.dispose();
        m.geometry = gKeep;
      } else {
        m.visible = false;
      }
      const gMov = new THREE.BufferGeometry();
      gMov.setAttribute("position", new THREE.BufferAttribute(new Float32Array(movP), 3));
      if (movN.length) gMov.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(movN), 3));
      const mm = new THREE.Mesh(gMov, m.material);
      mm.castShadow = m.castShadow;
      mm.receiveShadow = m.receiveShadow;
      bg.add(mm);
    }
    if (bg.children.length) {
      gunInner.add(bg);
      groups.push(bg);
    }
  }
  return groups;
}

/** Build the vehicle. With a `model` and the item kit (`items` = { api: engine/items.js, kit: loadItemKit() }) it is the
 *  City Kit model; else the old boxes: a body, a cabin with dark glass, four wheels, two lamps. */
export function createVehicle(spec, items = null, toonGrad = null) {
  const m = modelOf(spec);
  if (m && items) {
    // (F7: one model per state it goes through — clean → wrecked → burnt — swapped under the event's flash / puff)
    const o = VFX.get(spec), st0 = (m.params.state) || "clean";
    const states = [st0, ...new Set((o ? o.states : []).map((s2) => s2[1]).filter((s2) => s2 !== st0))];
    const g = new THREE.Group();
    const body = new THREE.Group();
    const byState = {};
    const rotorDiscs = [], noInk = [], glassMeshes = [];
    const gq0 = vehicleGeo(spec);
    for (const st of states) {
      const it = items.api.makeItem(items.kit, m.id, { params: { ...m.params, state: st }, toonGrad });
      body.add(it.group);
      it.group.visible = st === st0;
      byState[st] = it;
      // Clear glass (windscreens, side windows) must never block Sobel ink outlines on cabin interiors or road ahead
      it.group.traverse((o2) => {
        if (o2.isMesh && o2.material && !Array.isArray(o2.material) && o2.material.transparent && o2.material.depthWrite === false) {
          o2.userData.noInk = true;
          noInk.push(o2);
          glassMeshes.push({ mesh: o2, baseOpacity: o2.material.opacity ?? 0.4 });
        }
      });
      if (IS_AIRCRAFT(spec) && st !== "wrecked" && st !== "burnt") {
        const rb = attachRotorBlurDiscs(it, gq0);
        rotorDiscs.push(...rb.discs);
        noInk.push(...rb.noInk);
      }
    }
    const barrelGroups = extractGunRecoilGroups(byState, gq0);
    const lights = st0 !== "wrecked" && st0 !== "burnt" ? createVehicleLights(spec, byState[st0], items.api, noInk) : [];
    let craneDrop = null;
    if (gq0?.hydraulics?.kind === "mobile_crane") {
      const wireMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.4, metalness: 0.75 });
      const hookMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.35, metalness: 0.85 });
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), wireMat);
      cable.position.set(0, -0.5, 0);
      const hookMesh = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.028, 8, 16, Math.PI * 1.45), hookMat);
      hookMesh.rotation.z = Math.PI * 0.78;
      const dg = new THREE.Group();
      dg.add(cable, hookMesh);
      dg.visible = false;
      body.add(dg);
      craneDrop = { group: dg, cable, hookMesh };
    }
    body.scale.setScalar(vehicleScale(spec));
    g.add(body);
    g.traverse((o2) => { if (o2.isMesh && !o2.userData.noInk) { o2.castShadow = o2.castShadow !== false; o2.receiveShadow = true; } });
    if (o) {
      // (its own materials: soot and char must not darken another car that shares the kit's)
      const own = new Map();
      body.traverse((o2) => { if (o2.isMesh && o2.material) { if (!own.has(o2.material)) own.set(o2.material, o2.material.clone()); o2.material = own.get(o2.material); } });
      // a burnt shell is char all over (the kit's rust rims read red-hot)
      if (byState.burnt) {
        const done = new Set();
        byState.burnt.group.traverse((o2) => { if (o2.isMesh && !done.has(o2.material)) { done.add(o2.material); o2.material.color.lerp(SOOT, 0.92); if (o2.material.emissive) o2.material.emissive.setRGB(0, 0, 0); } });
      }
      // a crash crumples the front of every state it goes on to (model coords: the front at geo.front)
      const gq = vehicleGeo(spec);
      if (o.crumple && gq) {
        const c = o.crumple, F = gq.front, B = gq.back, L = 1.15, zc = F - L;
        for (const [st, it] of Object.entries(byState)) {
          if (!o.states.some(([tt, s2]) => s2 === st && tt >= c.t)) continue;
          it.group.traverse((o2) => {
            if (!o2.isMesh || !o2.geometry || !o2.geometry.attributes.position) return;
            o2.geometry = o2.geometry.clone();
            const P = o2.geometry.attributes.position;
            for (let i = 0; i < P.count; i++) {
              const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
              if (z <= zc) continue;
              const u = Math.min(1, (z - zc) / L);
              // pushed back (the nose most), the bonnet buckles up in the middle, the corners fold in
              P.setXYZ(i, x * (1 - 0.06 * u), y + 0.07 * Math.sin(u * Math.PI) - 0.05 * u * u, z - c.k * Math.pow(u, 1.25));
            }
            P.needsUpdate = true;
            o2.geometry.computeVertexNormals();
          });
          void B;
        }
      }
    }
    // soot: every material of the drawn states, with its own colour kept to darken from
    const mats = [];
    if (o && o.soot.length) {
      const seen = new Set();
      body.traverse((o2) => { if (o2.isMesh && o2.material && !seen.has(o2.material)) { seen.add(o2.material); mats.push({ m: o2.material, c: o2.material.color.clone(), e: o2.material.emissiveIntensity ?? 0 }); } });
    }
    return { group: g, body, item: byState[st0], items: byState, mats, sootK: -1, wheels: [], rotorDiscs, barrelGroups, lights, craneDrop, glassMeshes, noInk, spec };
  }
  const S = SIZES[spec.type] || SIZES.car;
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.color || "#8a2f2a"), roughness: 0.45, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.35, metalness: 0.4 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.9 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffe2a0, emissiveIntensity: spec.lights === false ? 0 : 2.2 });
  const box = (w, h, l, mat, x, y, z) => {
    const mm = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    mm.position.set(x, y, z);
    mm.castShadow = true;
    mm.receiveShadow = true;
    g.add(mm);
    return mm;
  };
  box(S.wid, S.body, S.len, paint, 0, S.clear + S.body / 2, 0);
  box(S.wid * 0.9, S.cabin, S.cabinLen, paint, 0, S.clear + S.body + S.cabin / 2, S.cabinBack);
  // glass: a dark band round the cabin, a hair outside it (no coplanar faces)
  box(S.wid * 0.9 + 0.03, S.cabin * 0.55, S.cabinLen - 0.2, dark, 0, S.clear + S.body + S.cabin * 0.52, S.cabinBack);
  box(S.wid * 0.8, S.cabin * 0.55, S.cabinLen + 0.03, dark, 0, S.clear + S.body + S.cabin * 0.52, S.cabinBack);
  // bumpers, lamps
  box(S.wid * 1.02, 0.16, 0.14, dark, 0, S.clear + 0.14, S.len / 2 + 0.03);
  box(S.wid * 1.02, 0.16, 0.14, dark, 0, S.clear + 0.14, -S.len / 2 - 0.03);
  box(0.3, 0.14, 0.05, lamp, S.wid * 0.32, S.clear + S.body * 0.62, S.len / 2 + 0.03);
  box(0.3, 0.14, 0.05, lamp, -S.wid * 0.32, S.clear + S.body * 0.62, S.len / 2 + 0.03);
  const wheels = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(S.wheel, S.wheel, 0.24, 20), tyre);
    w.rotation.z = Math.PI / 2;
    const hub = new THREE.Group();
    hub.position.set(sx * (S.wid / 2 - 0.08), S.wheel, sz * S.len * 0.31);
    hub.add(w);
    w.castShadow = true;
    g.add(hub);
    wheels.push({ hub, r: S.wheel });
  }
  return { group: g, wheels, spec };
}

/** Put a built vehicle where it is at t (and, for a model, pose its joints). */
export function applyVehicle(v, t) {
  if (v.item) {
    const F = vehicleFrame(v.spec, t);
    v.group.position.copy(F.pos);
    v.group.quaternion.copy(F.quat);
    const g = vehicleGeo(v.spec), o = VFX.get(v.spec);
    const st = o ? vehicleStateAt(v.spec, t) : null;
    for (const [s2, it] of Object.entries(v.items || {})) {
      const on = !o || s2 === st || (Object.keys(v.items).length === 1);
      it.group.visible = on;
      if (!on) continue;
      if (g) for (const name of Object.keys(g.joints)) it.setJoint(name, jointAt(v.spec, name, t, F.at));
      // parts blown off (fx-scene.js flies a copy of each from its t)
      if (o) for (const pt of o.parts) { const P = it.part && it.part(pt.name); if (P) P.visible = t < pt.t; }
    }
    if (v.barrelGroups?.length) {
      const rec = barrelRecoilAt(v.spec, t);
      for (const bg of v.barrelGroups) bg.position.z = -rec;
    }
    applyVehicleLights(v, t, st || modelOf(v.spec)?.params?.state || "clean");
    if (v.craneDrop && g?.hydraulics?.kind === "mobile_crane") {
      const drop = hoistDropAt(v.spec, t);
      if (drop > 0.02) {
        const topP = applyJointChain(v.spec, new THREE.Vector3(...g.hydraulics.hookRest), "boom", t, F.at);
        const botP = vehicleLocalPoint(v.spec, "hook_hang", t, F.at) || topP.clone().add(new THREE.Vector3(0, -drop, 0));
        const delta = botP.clone().sub(topP);
        const len = Math.max(0.02, delta.length());
        v.craneDrop.group.visible = true;
        v.craneDrop.group.position.copy(topP);
        v.craneDrop.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), delta.normalize());
        v.craneDrop.cable.scale.set(1, len, 1);
        v.craneDrop.cable.position.set(0, -len * 0.5, 0);
        v.craneDrop.hookMesh.position.set(0, -len - 0.05, 0);
      } else {
        v.craneDrop.group.visible = false;
      }
    }
    if (v.rotorDiscs?.length) {
      const rpm = rotorRpmAt(v.spec, t, F.at);
      const op = smooth(clamp((rpm - 0.25) / 0.55, 0, 1)) * 0.62;
      for (const d of v.rotorDiscs) {
        d.visible = op > 0.01;
        d.material.opacity = op;
      }
    }
    if (o && o.soot.length && v.mats.length) {
      const k = easeKeys(o.soot, t, 0);
      if (Math.abs(k - v.sootK) > 1e-3) {
        v.sootK = k;
        for (const { m, c, e } of v.mats) {
          m.color.copy(c).lerp(SOOT, k);
          if (m.emissiveIntensity != null) m.emissiveIntensity = e * (1 - k);
        }
      }
    }
    return;
  }
  const p = vehicleAt(v.spec, t), gs = vehicleGroundSeat(v.spec, p.x, p.z, p.yaw);
  v.group.position.set(p.x, gs ? gs.y : 0, p.z);
  if (gs) v.group.rotation.set(gs.pitch, p.yaw, gs.roll, "YXZ"); else v.group.rotation.y = p.yaw;   // (YXZ: yaw, then the ground's pitch / roll)
  for (const w of v.wheels) w.hub.rotation.x = p.dist / w.r;
}

/**
 * Bind water surfaces (`_water(x, z)`) and quay/pier berth metadata (`_berths`) onto every
 * watercraft spec in `sceneSpec.vehicles` (shared by director.js, motion-check.mjs, fx-foley.mjs).
 */
export function attachWatercraftEnv(sceneSpec, world = null, extra = null) {
  const boats = (sceneSpec?.vehicles || []).filter(IS_WATERCRAFT);
  if (!boats.length) return;

  const waters = [];
  const berths = [];

  if (extra?.colliders?.all) {
    for (const c of extra.colliders.all()) {
      if (c.kind === "water") waters.push(c);
      else if (c.kind === "berth") berths.push(c);
    }
  } else if (world?.prefabs?.length) {
    for (const sp of world.prefabs) {
      if (!sp) continue;
      if (sp.type === "water" || sp.type === "water_surface") {
        const pos = sp.pos || [0, 0, 0];
        const [sx, sz] = sp.size || [sp.width ?? 8, sp.length ?? 8];
        const level = sp.level ?? sp.y ?? pos[1] ?? 0.4;
        const depth = sp.depth ?? 0.6;
        waters.push({
          kind: "water",
          level,
          bedY: level - depth,
          depth,
          flow: sp.waterFlow || null,
          sea: sp.sea || "calm",
          waveAmp: sp.waveAmp ?? null,
          min: [pos[0] - sx * 0.5, level - depth, pos[2] - sz * 0.5],
          max: [pos[0] + sx * 0.5, level, pos[2] + sz * 0.5],
        });
      } else if (sp.type === "quay") {
        const pos = sp.pos || [0, 0, 0];
        const [sx, , sz] = sp.size || [24, 2.6, 6];
        const topY = sp.topY ?? pos[1];
        const side = sp.waterSide || "+z";
        const alongX = side === "+z" || side === "-z";
        const sgn = side === "+z" || side === "+x" ? 1 : -1;
        const edgeLen = alongX ? sx : sz;
        const edgeOffset = sgn * ((alongX ? sz : sx) * 0.5);
        const a = alongX ? [pos[0] - sx * 0.5, pos[2] + edgeOffset] : [pos[0] + edgeOffset, pos[2] - sz * 0.5];
        const b = alongX ? [pos[0] + sx * 0.5, pos[2] + edgeOffset] : [pos[0] + edgeOffset, pos[2] + sz * 0.5];
        const waterNormal = alongX ? [0, sgn] : [sgn, 0];
        const step = sp.bollardEvery ?? 7.5;
        const nBol = Math.max(2, Math.floor((edgeLen - 1.6) / step) + 1);
        const bollards = [];
        for (let i = 0; i < nBol; i++) {
          const u = nBol === 1 ? 0 : -edgeLen * 0.5 + 1.2 + (i / (nBol - 1)) * (edgeLen - 2.4);
          const lx = alongX ? u : edgeOffset - sgn * 0.65;
          const lz = alongX ? edgeOffset - sgn * 0.65 : u;
          bollards.push([pos[0] + lx, topY + 0.36, pos[2] + lz]);
        }
        berths.push({
          id: sp.id || "quay",
          kind: "berth",
          berthKind: "quay",
          topY,
          waterLvl: sp.waterLevel ?? sp.level ?? 0,
          edges: [{ a, b, yA: topY, yB: topY, waterNormal, lvl: sp.waterLevel ?? sp.level ?? 0 }],
          bollards,
        });
      } else if (sp.type === "pier") {
        const pos = sp.pos || [0, 0, 0];
        const [sx, , sz] = sp.size || [3.6, 0.26, 12];
        const topY = sp.topY ?? pos[1];
        const yaw = sp.yaw ?? sp.rotY ?? 0;
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const pt2 = (lx, lz) => [pos[0] + lx * c + lz * s, pos[2] - lx * s + lz * c];
        const dir2 = (lx, lz) => [lx * c + lz * s, -lx * s + lz * c];
        const bollards = [];
        const nRows = Math.max(2, Math.round(sz / 3.8) + 1);
        for (let i = 0; i < nRows; i++) {
          const lz = -sz * 0.5 + 0.65 + (i / Math.max(1, nRows - 1)) * (sz - 1.3);
          for (const sd of [-1, 1]) {
            if (i % 2 === 0) {
              const p = pt2(sd * (sx * 0.5 - 0.24), lz);
              bollards.push([p[0], topY + 0.30, p[1]]);
            }
          }
        }
        berths.push({
          id: sp.id || "pier",
          kind: "berth",
          berthKind: "pier",
          topY,
          waterLvl: sp.waterLevel ?? sp.level ?? 0,
          edges: [
            { a: pt2(sx * 0.5, -sz * 0.5), b: pt2(sx * 0.5, sz * 0.5), yA: topY, yB: topY, waterNormal: dir2(1, 0), lvl: sp.waterLevel ?? sp.level ?? 0 },
            { a: pt2(-sx * 0.5, sz * 0.5), b: pt2(-sx * 0.5, -sz * 0.5), yA: topY, yB: topY, waterNormal: dir2(-1, 0), lvl: sp.waterLevel ?? sp.level ?? 0 },
            { a: pt2(-sx * 0.5, sz * 0.5), b: pt2(sx * 0.5, sz * 0.5), yA: topY, yB: topY, waterNormal: dir2(0, 1), lvl: sp.waterLevel ?? sp.level ?? 0 },
          ],
          bollards,
        });
      }
    }
  }

  let cityWaterAt = null;
  if (extra?.city) {
    const { city, cityToSceneXZ, cityYaw = 0 } = extra;
    const stY = city.stageY || 0;
    const cy = Math.cos(cityYaw), sy = Math.sin(cityYaw);
    const rotN = (nx, nz) => [nx * cy + nz * sy, -nx * sy + nz * cy];
    for (const q of city.quays || []) {
      const edges = (q.edges || []).map((e) => ({
        a: cityToSceneXZ(e.a[0], e.a[1]),
        b: cityToSceneXZ(e.b[0], e.b[1]),
        yA: (e.yA ?? 1.8) - stY,
        yB: (e.yB ?? 1.8) - stY,
        waterNormal: e.waterNormal ? rotN(e.waterNormal[0], e.waterNormal[1]) : [0, 1],
        lvl: (e.lvl ?? 0) - stY,
      }));
      const bollards = (q.bollards || []).map((p) => {
        const [bx, bz] = cityToSceneXZ(p[0], p[2] ?? p[1]);
        return [bx, (p.length >= 3 ? p[1] : 1.8) - stY, bz];
      });
      berths.push({ id: q.id || "city_quay", kind: "berth", berthKind: "quay", topY: edges[0]?.yA ?? 1.8 - stY, waterLvl: edges[0]?.lvl ?? -stY, edges, bollards });
    }
    for (const p of city.piers || []) {
      const topY = (p.topY ?? 0.3) - stY;
      const lvl = (p.waterLvl ?? 0) - stY;
      const edges = (p.edges || []).map((e) => ({
        a: cityToSceneXZ(e.a[0], e.a[1]),
        b: cityToSceneXZ(e.b[0], e.b[1]),
        yA: topY,
        yB: topY,
        waterNormal: e.waterNormal ? rotN(e.waterNormal[0], e.waterNormal[1]) : [0, 1],
        lvl,
      }));
      const bollards = (p.bollards || []).map((pt) => {
        const [bx, bz] = cityToSceneXZ(pt[0], pt[2] ?? pt[1]);
        return [bx, (pt.length >= 3 ? pt[1] : p.topY ?? 0.3) - stY, bz];
      });
      berths.push({ id: p.id || "city_pier", kind: "berth", berthKind: "pier", topY, waterLvl: lvl, edges, bollards });
    }
    if (city.waterAt && extra.sceneToCityXZ) {
      cityWaterAt = (sx, sz) => {
        const [lx, lz] = extra.sceneToCityXZ(sx, sz);
        const w = city.waterAt(lx, lz);
        return w ? { ...w, level: w.lvl - stY } : null;
      };
    }
  }

  const queryWater = (x, z) => {
    for (const w of waters) {
      if (x >= w.min[0] && x <= w.max[0] && z >= w.min[2] && z <= w.max[2]) return w;
    }
    if (cityWaterAt) return cityWaterAt(x, z);
    return waters[0] || null;
  };

  for (const vs of boats) {
    Object.defineProperty(vs, "_water", { value: queryWater, configurable: true, writable: true, enumerable: false });
    if (berths.length) {
      Object.defineProperty(vs, "_berths", { value: berths, configurable: true, writable: true, enumerable: false });
    }
  }
}
