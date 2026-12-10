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
import { vehicleGeo, modelOf } from "./vehicle-geo.js";
import { applyStunts, crashedAt } from "./motion-bike.js"; // (wave 6c-2: skid / wheelie / stoppie / jump / crash)

const SIZES = {
  car: { len: 4.2, wid: 1.75, body: 0.62, cabin: 0.5, cabinLen: 2.1, cabinBack: -0.25, wheel: 0.32, clear: 0.24 },
  van: { len: 4.9, wid: 1.9, body: 0.75, cabin: 0.95, cabinLen: 3.9, cabinBack: -0.35, wheel: 0.34, clear: 0.26 },
  pickup: { len: 5.0, wid: 1.85, body: 0.68, cabin: 0.62, cabinLen: 1.7, cabinBack: 0.55, wheel: 0.36, clear: 0.3 },
};
/** The size a model is drawn at: the channel figure (a 45 cm head on a 1.83 m body) needs a little more cabin than the
 *  kit's real-size cars give — at 1.0 the head of a seated rider meets the roof (wave 6 measurement, 2026-12-10). */
export const VEHICLE_SCALE = { car: 1.16, pickup: 1.08, van: 1.04, truck: 1, bus: 1, emergency: 1, motorbike: 1 };
const smooth = (x) => x * x * (3 - 2 * x);
const SOOT = new THREE.Color(0x17130f); // (F7: what paint, glass and trim darken to in a fire)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const HZ = 120;
/** The steering wheel turns this many times the front wheels: a real car ~15, but then the hands would have to go hand over
 *  hand round a full turn — at 3.5 the wheel goes at most ±120° and both hands stay on the rim (wave 6a). */
export const STEER_RATIO = 3.5;
const GRIP_HOLD = 45;
const DEG = 180 / Math.PI;

export const vehicleScale = (spec) => {
  const m = modelOf(spec);
  return m ? spec.scale ?? VEHICLE_SCALE[m.id] ?? 1 : 1;
};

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
      pushShove(B, { kind: "target", t0, dur, dx: wxPush, dz: wzPush, dYaw, roll });
      if (sh.recoil !== false) pushShove(A, { kind: "pusher", t0, dur: Math.min(0.45, dur * 0.5), pitch: -0.028 });
      events.push({ pusher: A.id, target: B.id, t0, dur, speed: pa.speed || 0, x: aFrontX, z: aFrontZ });
    }
  }
  return events;
}

function applyShovesAndBumps(spec, t, p) {
  const shoves = SHOVES.get(spec);
  const bumps = BUMPS.get(spec);
  if (!shoves?.length && !bumps?.length) return p;
  let { x, y = 0, z, yaw, pitch = 0, roll = 0 } = p;
  if (shoves) {
    for (const s of shoves) {
      if (t <= s.t0) continue;
      if (s.kind === "pusher") {
        const u = _clamp6d((t - s.t0) / s.dur, 0, 1);
        pitch += s.pitch * Math.sin(Math.PI * u);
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
/** Read the car_* events of `fx` onto the vehicle specs (idempotent: the same list gives the same result). */
export function attachVehicleFx(vehicles, fx) {
  for (const v of vehicles || []) {
    // F8: water_cannon turret auto-aim / sweep when `joints.turret` is not hand-keyed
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
          const evalTgt = (t) => {
            let pt = e.target;
            if (Array.isArray(e.target[0])) {
              const ks = e.target;
              if (t <= ks[0][0]) pt = ks[0][1];
              else if (t >= ks.at(-1)[0]) pt = ks.at(-1)[1];
              else {
                let i = 0;
                while (i + 1 < ks.length && ks[i + 1][0] < t) i++;
                const a = ks[i][1], b = ks[i + 1][1];
                const u = clamp((t - ks[i][0]) / Math.max(1e-4, ks[i + 1][0] - ks[i][0]), 0, 1);
                if (Array.isArray(a) && Array.isArray(b)) {
                  const az = a.length >= 3 ? a[2] : a[1], bz = b.length >= 3 ? b[2] : b[1];
                  pt = [a[0] + (b[0] - a[0]) * u, az + (bz - az) * u];
                } else pt = a;
              }
            }
            return Array.isArray(pt) ? [pt[0], pt.length >= 3 ? pt[2] : pt[1]] : null;
          };
          for (let tt = t0; tt <= t1 + 1e-4; tt += 0.25) {
            const xzT = evalTgt(tt);
            if (!xzT) continue;
            const p = vehicleAt(v, tt), ang = Math.atan2(xzT[0] - p.x, xzT[1] - p.z) - p.yaw;
            const deg = Math.atan2(Math.sin(ang), Math.cos(ang)) * DEG;
            keys.push([tt, clamp(deg, -90, 90), "linear"]);
          }
        }
      }
      if (keys.length) setAutoJoint(v, "turret", keys);
    }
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
// The old straight runs (no `curve`) — unchanged
// ---------------------------------------------------------------------------------------------------------------------
function straightAt(spec, t) {
  const P = spec.path || [];
  if (!P.length) return { x: 0, z: 0, yaw: spec.yaw ?? 0, speed: 0, dist: 0 };
  const at = (tt) => {
    if (tt <= P[0].t) return { x: P[0].pos[0], z: P[0].pos[1], i: 0 };
    for (let i = 0; i + 1 < P.length; i++) {
      if (tt <= P[i + 1].t) {
        let k = (tt - P[i].t) / Math.max(1e-6, P[i + 1].t - P[i].t);
        if (spec.ease === "brake" && i === P.length - 2) k = 1 - (1 - k) * (1 - k);
        else if (spec.ease === "smooth") k = smooth(k);
        return { x: P[i].pos[0] + (P[i + 1].pos[0] - P[i].pos[0]) * k, z: P[i].pos[1] + (P[i + 1].pos[1] - P[i].pos[1]) * k, i };
      }
    }
    const L = P[P.length - 1];
    return { x: L.pos[0], z: L.pos[1], i: P.length - 2 };
  };
  const a = at(t), b = at(t + 1 / 120), c = at(Math.max(P[0].t, t - 1 / 120));
  const i = Math.max(0, Math.min(P.length - 2, a.i));
  const yaw = P.length > 1 ? Math.atan2(P[i + 1].pos[0] - P[i].pos[0], P[i + 1].pos[1] - P[i].pos[1]) : spec.yaw ?? 0;
  let dist = 0;
  for (let j = 0; j < i; j++) dist += Math.hypot(P[j + 1].pos[0] - P[j].pos[0], P[j + 1].pos[1] - P[j].pos[1]);
  dist += Math.hypot(a.x - P[i].pos[0], a.z - P[i].pos[1]);
  return { x: a.x, z: a.z, yaw, speed: Math.hypot(b.x - c.x, b.z - c.z) * 60, dist };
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

/** The driving plan of a curve spec: tables at 120 Hz. */
function planOf(spec) {
  let pl = PLAN.get(spec);
  if (pl) return pl;
  const P = (spec.path || []).slice().sort((a, b) => a.t - b.t);
  // (parked: fewer than two different places — vehicleAt stands it at the first)
  if (!P.some((k) => k.pos[0] !== P[0].pos[0] || k.pos[1] !== P[0].pos[1])) {
    pl = { N: 0, T0: 0 };
    PLAN.set(spec, pl);
    return pl;
  }
  const rev = spec.reverse || [];
  const inRev = (t) => rev.some(([a, b]) => t > a && t < b);
  // legs: split at `stop` keys and at keys that start / end a reverse window (nearest key)
  const cut = new Set();
  P.forEach((k, i) => { if (k.stop && i > 0 && i < P.length - 1) cut.add(i); });
  for (const [a, b] of rev) for (const tt of [a, b]) {
    let best = -1, bd = 0.26;
    P.forEach((k, i) => { if (i > 0 && i < P.length - 1 && Math.abs(k.t - tt) < bd) { bd = Math.abs(k.t - tt); best = i; } });
    if (best > 0) cut.add(best);
  }
  const idx = [0, ...[...cut].sort((a, b) => a - b), P.length - 1];
  const geo = vehicleGeo(spec), sc = vehicleScale(spec);
  const L = geo ? geo.wheelbase * sc : 2.6;
  // samples along each leg: { x, z, s (cumulative over all legs), head (travel direction), leg }
  const S = [];
  const legs = [];
  let s0 = 0;
  for (let l = 0; l + 1 < idx.length; l++) {
    const keys = P.slice(idx[l], idx[l + 1] + 1);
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
  // the tables
  const T0 = P.length ? P[0].t : 0, T1 = P.length ? P.at(-1).t : 0;
  // (and a tail past the last point, standing there: the brake dive / the roll settle back once it has stopped — without
  //  it the last sample's dive stayed on for good, the tail 8 cm up on a parked pickup; wave 6b-2)
  const SETTLE = P.length > 1 ? 1.5 : 0;
  const N = Math.max(2, Math.ceil((T1 - T0 + SETTLE) * HZ) + 2);
  const tab = { x: [], z: [], yaw: [], s: [], sd: [], speed: [], steer: [], roll: [], pitch: [], k: [], acc: [] };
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
    tab.x.push(p.x); tab.z.push(p.z); tab.yaw.push(yaw); tab.s.push(s); tab.sd.push(sd);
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
  // steering: front-wheel angle of a bicycle model from the body curvature, smoothed both ways (no lag, no snap)
  const raw = tab.k.map((k) => clamp(Math.atan(L * k), -0.61, 0.61));
  const ema = (arr, tau) => {
    const a = 1 - Math.exp(-1 / (HZ * tau));
    const f = arr.slice();
    for (let j = 1; j < f.length; j++) f[j] = f[j - 1] + (f[j] - f[j - 1]) * a;
    for (let j = f.length - 2; j >= 0; j--) f[j] = f[j + 1] + (f[j] - f[j + 1]) * a;
    return f;
  };
  tab.steer = ema(raw, 0.12);
  // body roll out of a turn (lateral acceleration v² κ), dive on the brake / squat on the throttle — a few degrees at most
  const latK = spec.roll === false ? 0 : 0.012, lonK = spec.pitch === false ? 0 : 0.006;
  // (a two-wheeler leans INTO the turn instead: atan(v² κ / g), up to 42° — wave 6c)
  tab.roll = TWO_WHEEL(spec)
    ? ema(tab.speed.map((v, j) => (spec.roll === false ? 0 : clamp(-Math.atan((v * v * tab.k[j]) / 9.81), -0.73, 0.73))), 0.22)
    : ema(tab.speed.map((v, j) => clamp(v * v * tab.k[j] * latK, -0.035, 0.035)), 0.18);
  tab.pitch = ema(tab.acc.map((a) => clamp(-a * lonK, -0.025, 0.025)), 0.15);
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
  if (!spec.curve) {
    const p = straightAt(spec, t);
    return { steer: 0, roll: 0, pitch: 0, kappa: 0, vel: p.speed, ...p };
  }
  const pl = planOf(spec);
  if (pl.N < 2 || !(spec.path || []).length) {
    // (parked: one point, or the same point again — it stands there, nose to `yaw`)
    const p0 = (spec.path && spec.path[0] && spec.path[0].pos) || [0, 0];
    return { x: p0[0], z: p0[1], yaw: spec.yaw ?? 0, speed: 0, vel: 0, dist: 0, steer: 0, roll: 0, pitch: 0, kappa: 0 };
  }
  const f = clamp((t - pl.T0) * HZ, 0, pl.N - 1);
  const T = pl.tab;
  return { x: lookup(T.x, f), z: lookup(T.z, f), yaw: lookup(T.yaw, f), speed: Math.abs(lookup(T.speed, f)), vel: lookup(T.speed, f), dist: lookup(T.sd, f), steer: lookup(T.steer, f), roll: lookup(T.roll, f), pitch: lookup(T.pitch, f), kappa: lookup(T.k, f) };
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

export function vehicleFrame(spec, t) {
  const p = vehicleAt(spec, t), o = VFX.get(spec), X3 = o && fxFrame(spec, t, o);
  if (X3) {   // (a blast / flip: its own arc, from the ground where it stands)
    const gy = spec._ground ? spec._ground(X3.pos.x, X3.pos.z) : 0;
    return { pos: Number.isFinite(gy) && gy ? X3.pos.clone().setY(X3.pos.y + gy) : X3.pos, quat: X3.quat, scale: vehicleScale(spec), at: p };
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
/** Set (replace) the engine's keys of one joint of a vehicle. */
export function setAutoJoint(spec, name, keys) {
  const m = AUTO.get(spec) || AUTO.set(spec, {}).get(spec);
  m[name] = keys;
}
/** The value of one model joint at t (hinge deg, slide m, spin deg). */
const CRANK_RATIO = 2.6;
export function jointAt(spec, name, t, at = null) {
  const g = vehicleGeo(spec);
  const j = g && g.joints[name];
  const keys = (spec.joints && spec.joints[name]) || (AUTO.get(spec) || {})[name];
  if (keys) return easeKeys(keys, t, j ? j.rest : 0);
  if (!j) return 0;
  const p = at || vehicleAt(spec, t);
  if (/^steer(_f[lr])?$/.test(name)) return clamp(p.steer * DEG, j.min ?? -35, j.max ?? 35);
  if (name === "steering_wheel") return clamp(-p.steer * DEG * (spec.steerRatio ?? STEER_RATIO), j.min ?? -450, j.max ?? 450);
  // (a bicycle's cranks: one turn per 2.6 turns of the wheels)
  if (name === "crank") return (p.dist / (g.wheelR || 0.32) / vehicleScale(spec) / CRANK_RATIO) * DEG;
  if (j.kind === "spin") return (p.dist / (g.wheelR || 0.32) / vehicleScale(spec)) * DEG;
  return j.rest ?? 0;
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
  // any point + an offset in model metres: "bed_rail_l+0,0,-0.6"
  const om = /^(.+)\+(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)$/.exec(name);
  if (om) {
    const p = vehicleLocalPoint(spec, om[1], t, at);
    return p ? p.add(new THREE.Vector3(+om[2], +om[3], +om[4])) : null;
  }
  const A = g.anchors[name];
  if (A && name === "nozzle" && g.joints.turret) {
    const j = g.joints.turret, v = new THREE.Vector3(...A.pos).sub(new THREE.Vector3(...j.pivot));
    v.applyAxisAngle(new THREE.Vector3(...j.axis).normalize(), (jointAt(spec, "turret", t, at) * Math.PI) / 180);
    return v.add(new THREE.Vector3(...j.pivot));
  }
  return A ? new THREE.Vector3(...A.pos) : null;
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
  return p;
}

// ---------------------------------------------------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------------------------------------------------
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
    for (const st of states) {
      const it = items.api.makeItem(items.kit, m.id, { params: { ...m.params, state: st }, toonGrad });
      body.add(it.group);
      it.group.visible = st === st0;
      byState[st] = it;
    }
    body.scale.setScalar(vehicleScale(spec));
    g.add(body);
    g.traverse((o2) => { if (o2.isMesh) { o2.castShadow = o2.castShadow !== false; o2.receiveShadow = true; } });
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
    return { group: g, body, item: byState[st0], items: byState, mats, sootK: -1, wheels: [], spec };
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
