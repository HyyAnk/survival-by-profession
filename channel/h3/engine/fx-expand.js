import { Vector3 } from "../vendor/three.module.js";
import { COLLAPSE_KINDS, planCollapse } from "./fx-collapse.js";
import { attachVehicleFx, vehicleBox, vehicleFrame, vehicleFx, vehiclePointPose, modelOf } from "./motion-vehicle.js";
import { sprinklerSmokeFactor } from "./fx-water.js";
// FX cluster 1 (docs/h3-fx-roadmap.md F1 / F3 / F4, 2026-12-10): thrown things and fire on the ground, as plain data.
// Pure maths (three.js only for Vector3 and the vehicle frames): motion-track.js (who is thrown / burns / flees) and fx-scene.js (what is drawn) both read the SAME
// expansion, so the blast, the pool of fire and the bodies always agree.
//
//   { kind: "grenade", by: "<actor>" | from: [x, y, z], t, to: [x, z], fuse: 2.2, size: 0.8, roll: 0.7, blast: { …explosion } }
//        t = the moment it leaves the hand (`by`: the actor gets the `throw_lob` clip round it, turned to face `to`);
//        an arc, a bounce, a short roll, then an explosion where it lies at t + fuse (all explosion options in `blast`)
//   { kind: "molotov", by | from, t, to: [x, z], spread: 1.6, dur: 10, flee: true }
//        a bottle with a burning rag, spinning; it smashes where it lands (glass, a burst of flame) and leaves a fuel_sheet
//   { kind: "fuel_sheet", at: [x, z], r: 1.6 | poly: [[x, z], …] (+ wobble: 0.22), t, spread: 1.2, ignite: { t, from: [x, z], speed: 3 } | false,
//     dur: 10, die: 2, h: 0.8, burnt: true, flee: true }
//        a spill that spreads out from its centre (a dark wet sheen), then a fire front runs across it from `ignite.from`,
//        burns `dur` s as a low carpet and dies, leaving a burnt patch. Everyone of the dead who walks into the fire while it
//        burns catches fire (cast `fireproof: true` never; the living only with `burnable: true`) and goes down 2–3 s later;
//        the dead 0.5 m–`fleeR` (default 3 + 1.5 × its size, ≤ 8.5 m) from its edge when it lights turn and hurry away (not one on the charge, z_chase: it keeps coming, unless cast `timid`) (`flee: false` = off; cast `fearless: true`).
//   fire `{ kind: "fire", at, w, t, until }` sets the dead who walk into it alight too (its footprint = a disc of 0.55 w).

//
// Cluster 2 (F2, 2026-12-10): smoke, gas, dust — and the smoke model the bodies react to (smokeAreas below).
//   { kind: "room_smoke", box: [x0, z0, x1, z1], ceil: 2.8, t, pre: 0, from: [x, z], speed: 1.2, fill: 12, low: 1.0, dark: 0.16,
//     alpha: 1, clear: { t, dur } }       (`pre` = s it has already been coming in at t)
//        smoke rolls along under the ceiling from `from` (a doorway, a fire) at `speed` m/s, then the layer comes down,
//        reaching `low` m above the floor `fill` s after it got there; `clear` thins it away
//   { kind: "smoke_grenade" | "tear_gas", by | from, t, to: [x, z], fuse: 1.2, dur: 16, spread: 4 (tear gas 5), h: 2.6
//     (tear gas 2.0), color: [r, g, b] }
//        a canister thrown like a grenade (`by`: throw_lob); it pops, hisses a jet of smoke and builds a cloud that spreads
//        to `spread` m; tear gas is pale and hugs the ground
//   { kind: "dust_wave", at: [x, z] | line: [[x, z], [x, z]], dir: [dx, dz], t, r: 6, speed: 6, h: 0.9, color, hang: 4 }
//        a ring (or, from a line, a front) of dust rolling out along the ground; `explosion { wave: true | { … } }` adds one
//   { kind: "motes", type: "ash" | "dust" | "embers", box: [x0, z0, x1, z1], y: [0.2, 3], n: 120, t, until }
//   { kind: "steam", at, t, until, w: 0.4, rate: 7 }
// The living whose head is in thick smoke / gas cover their mouth (`cover_mouth` on the right arm) and cough (`cough`,
// additive) — motion-track.js plans it from smokeAreas; crouch or crawl under a room's layer and the head is clear.
// Cast `smokeReact: false` = never; the dead never react.

export const THROWN = ["grenade", "molotov", "smoke_grenade", "tear_gas"];
const LOB_DUR = 1.0, LOB_RELEASE = 0.52; // clips/combat.js throw_lob: the hand lets go at u = 0.52
export const THROW_CLIP = { name: "throw_lob", dur: LOB_DUR, release: LOB_RELEASE };

const hashStr = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
};
const xz = (at) => [at[0], at.length >= 3 ? at[2] : at[1]];

/** the flight of a thrown thing: p0 (in the hand) -> p1 (lands) at tLand; a grenade then hops and rolls to p2 by tRest */
function flight(p0, to, t, { roll = 0, bounce = true, seed = 0 } = {}) {
  const dx = to[0] - p0[0], dz = to[1] - p0[2], d = Math.hypot(dx, dz) || 1e-6;
  const dur = Math.min(1.5, Math.max(0.55, 0.38 + d * 0.085)), apex = Math.max(0.7, d * 0.28);
  const dir = [dx / d, dz / d];
  const p1 = [to[0], 0.05, to[1]], tLand = t + dur;
  const hop = bounce ? Math.max(0.1, roll * 0.45) : 0;
  const pHop = [p1[0] + dir[0] * hop, 0.05, p1[2] + dir[1] * hop];
  const p2 = [p1[0] + dir[0] * (hop + roll * 0.55), 0.05, p1[2] + dir[1] * (hop + roll * 0.55)];
  return { p0, p1, pHop, p2, t0: t, tLand, tHop: tLand + (bounce ? 0.28 : 0), tRest: tLand + (bounce ? 0.28 + 0.55 : 0), apex, dir, seed };
}

/** where a thrown thing is at t (closed form) and how it turns */
export function flightAt(g, t) {
  if (t <= g.t0) return { p: g.p0.slice(), spin: 0, state: "hand" };
  if (t < g.tLand) {
    const u = (t - g.t0) / (g.tLand - g.t0);
    return { p: [g.p0[0] + (g.p1[0] - g.p0[0]) * u, g.p0[1] + (g.p1[1] - g.p0[1]) * u + 4 * g.apex * u * (1 - u), g.p0[2] + (g.p1[2] - g.p0[2]) * u], spin: (t - g.t0) * 14, state: "air" };
  }
  if (t < g.tHop) {
    const u = (t - g.tLand) / (g.tHop - g.tLand);
    return { p: [g.p1[0] + (g.pHop[0] - g.p1[0]) * u, 0.05 + 0.16 * 4 * u * (1 - u), g.p1[2] + (g.pHop[2] - g.p1[2]) * u], spin: (g.tLand - g.t0) * 14 + u * 3, state: "hop" };
  }
  if (t < g.tRest) {
    const u = (t - g.tHop) / (g.tRest - g.tHop), e = 1 - (1 - u) * (1 - u);
    return { p: [g.pHop[0] + (g.p2[0] - g.pHop[0]) * e, 0.05, g.pHop[2] + (g.p2[2] - g.pHop[2]) * e], spin: (g.tLand - g.t0) * 14 + 3 + e * 4, state: "roll" };
  }
  return { p: g.p2.slice(), spin: (g.tLand - g.t0) * 14 + 7, state: "rest" };
}

/** the outline of a spill: `poly`, or a lumpy disc of radius r (seeded, the same every time) */
export function sheetPoly(e) {
  if (Array.isArray(e.poly) && e.poly.length >= 3) {
    // a spill never has ruler-straight sides: each side is cut into ~0.35 m steps pushed in / out by a smooth hashed
    // wobble (`wobble` m, default 0.22; 0 = the outline as given)
    const wob = e.wobble ?? 0.22, P = e.poly.map((p) => [p[0], p[1]]);
    if (!wob) return P;
    const s0 = hashStr(JSON.stringify(e.poly)), out = [];
    let run = 0;
    for (let i = 0; i < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.35));
      const nx = -(bz - az) / (L || 1), nz = (bx - ax) / (L || 1);
      for (let k = 0; k < n; k++) {
        const u = k / n, w = run + u * L, j = k === 0 ? 0.3 : 1;
        const off = wob * j * (0.6 * Math.sin(w * 1.7 + s0 * 40) + 0.4 * Math.sin(w * 4.3 + s0 * 17));
        out.push([ax + (bx - ax) * u + nx * off, az + (bz - az) * u + nz * off]);
      }
      run += L;
    }
    return out;
  }
  const [cx, cz] = xz(e.at), r = e.r ?? 1.6, n = 22, s = hashStr(JSON.stringify(e.at) + r);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, j = 0.82 + 0.3 * (0.5 + 0.5 * Math.sin(a * 3 + s * 20)) * (0.6 + 0.4 * Math.sin(a * 5 + s * 9));
    pts.push([cx + Math.cos(a) * r * j, cz + Math.sin(a) * r * j]);
  }
  return pts;
}
export const inPoly = (pts, x, z) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
/** the nearest point of the outline to (x, z) and how far it is (0 inside) */
export function polyNear(pts, x, z) {
  let best = Infinity, np = pts[0];
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, az] = pts[j], [bx, bz] = pts[i], ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L)), px = ax + ex * u, pz = az + ez * u, d = Math.hypot(x - px, z - pz);
    if (d < best) (best = d), (np = [px, pz]);
  }
  return { d: inPoly(pts, x, z) ? 0 : best, p: np };
}
export const polyCentre = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);

/**
 * scene.fx -> { fx, throws }: grenades / molotovs stay (their flight is on `_g`) and add the explosion / fuel_sheet they make
 * (marked `_from`); `throws` = [{ actor, t0, yaw }] the throw clips to put on the throwers' tracks.
 * rootOf(actor, t) -> { x, z, yaw } | null
 */
/** A point of a vehicle in the world at t, from its box (fx-expand runs before / without the model geo too):
 *  "engine" = the bonnet, "middle" = the middle of the box. */
function vehPoint(spec, name, t) {
  const B = vehicleBox(spec), F = vehicleFrame(spec, t);
  const loc = name === "engine" ? new Vector3(0, B.H * 0.58, B.halfL * 0.6) : new Vector3(0, B.H * 0.45, 0);
  return loc.applyQuaternion(F.quat).add(F.pos);
}
/** (cluster 4, F6) a structure's charges (small explosions: blast reactions like any other) and the dust it throws up */
function collapseFx(e, i) {
  const plan = planCollapse(e), dk = e.dust ?? 1, out = [];
  // (over water nothing is left burning: the bodies go into it)
  for (const c of plan.charges) out.push({ kind: "explosion", type: "charge", at: c.at, t: c.t, size: c.size, debris: 4, linger: e.water ? 0 : 5, shake: e.shake ?? 0.5, scorch: !e.water, ...(e.water ? { zones: { burn: false } } : {}), _from: i });
  if (dk <= 0) return out;
  const col = [0.46, 0.44, 0.41], ims = plan.impacts;
  const area = ims.filter((m) => m.r), lines = ims.filter((m) => !m.r && !m.panel), panels = ims.filter((m) => m.panel);
  for (const m of area) out.push({ kind: "dust_wave", at: m.at, t: m.t, r: (m.r * 1.3 + 3) * dk, speed: 6.5, h: 1.3 * dk, hang: 5, color: col, _from: i });
  if (e.kind === "collapse" && e.mode === "span") for (const m of lines) out.push({ kind: "dust_wave", line: [m.a, m.b], t: m.t, r: 5 * dk, speed: 6, h: 1.2 * dk, hang: 5, color: col, _from: i });
  else if (lines.length && e.kind !== "stack_fall") {
    const t0 = Math.min(...lines.map((m) => m.t)), big = e.kind === "beam_fall" ? 0.5 : 1;
    out.push({ kind: "dust_wave", line: [lines[0].a, lines.at(-1).b], t: t0, r: (3 + 2 * big) * dk, speed: 5.5, h: (0.6 + 0.6 * big) * dk, hang: 4.5, color: col, _from: i });
  }
  if (panels.length) {
    const t0 = Math.min(...panels.map((m) => m.t)), xs = panels.map((m) => m.at);
    const far = xs.reduce((a, b) => (Math.hypot(b[0] - xs[0][0], b[1] - xs[0][1]) > Math.hypot(a[0] - xs[0][0], a[1] - xs[0][1]) ? b : a), xs[0]);
    out.push({ kind: "dust_wave", line: [xs[0], far], t: t0, r: 3.5 * dk, speed: 4.5, h: 0.9 * dk, hang: 4.5, color: col, _from: i });
  }
  return out;
}

export function expandFx(list, rootOf, vehicles = null, actors = null) {
  const fx = [], throws = [], waterMoves = [];
  // (cluster 3, F7: the car_* events — the vehicles read them first: states, flip, tip, turret/recoil; then they add their smoke / fire /
  //  blast here so the reactions of the cast see them like any other)
  if (vehicles && vehicles.length) attachVehicleFx(vehicles, list, rootOf);
  const srcList = [...(list || [])];
  for (const v of vehicles || []) {
    for (const f of (Array.isArray(v?.fire) ? v.fire : v?.fire ? [v.fire] : [])) {
      if (!f || f.t == null) continue;
      const dup = srcList.some((e) => e && e.vehicle === v.id && /^(tank_fire|cannon_fire|apc_fire|turret_fire)$/.test(e.kind) && Math.abs((e.t ?? 0) - f.t) < 0.05);
      if (!dup) {
        const m = modelOf(v);
        const kind = f.kind || (m?.id === "military" && m.params?.variant === "apc" ? "apc_fire" : "tank_fire");
        srcList.push({ ...f, kind, vehicle: v.id });
      }
    }
  }
  if (actors) {
    for (const [aid, act] of Object.entries(actors)) {
      const segs = act?.motion?.segs || [];
      for (let si = 0; si < segs.length; si++) {
        const s = segs[si];
        const nextT0 = si + 1 < segs.length ? segs[si + 1].t0 : null;
        if (s.spray) {
          const dup = srcList.some((e) => e && e.kind === "spray" && e.by === aid && Math.abs((e.t ?? 0) - s.t0) < 0.25);
          if (!dup) srcList.push({ kind: "spray", t: s.t0, until: s.t1 ?? nextT0 ?? s.t0 + 2.5, ...(typeof s.spray === "object" ? s.spray : {}), by: aid, _fromSeg: true });
        }
        if (s.hose) {
          const dup = srcList.some((e) => e && e.kind === "hose" && e.by === aid && Math.abs((e.t ?? 0) - s.t0) < 0.25);
          if (!dup) srcList.push({ kind: "hose", t: s.t0, until: s.t1 ?? nextT0 ?? s.t0 + 3.0, ...(typeof s.hose === "object" ? s.hose : {}), by: aid, _fromSeg: true });
        }
        if (s.douse) {
          const dup = srcList.some((e) => e && e.kind === "douse" && e.by === aid && Math.abs((e.t ?? 0) - s.t0) < 0.25);
          if (!dup) srcList.push({ kind: "douse", t: s.t0, ...(typeof s.douse === "object" ? s.douse : {}), by: aid, _fromSeg: true });
        }
      }
    }
  }
  const hasSegWater = (aid, kind, t) => {
    const segs = actors?.[aid]?.motion?.segs || [];
    return segs.some((s) => (s[kind] || (kind === "spray" && /^ext_spray/.test(s.clip || "")) || (kind === "hose" && s.clip === "hose_spray") || (kind === "douse" && /^(douse_|stomp_fire)/.test(s.clip || ""))) && Math.abs((s.t0 ?? 0) - t) < 0.25);
  };
  for (const e of srcList) {
    if (e && (e.kind === "spray" || e.kind === "hose" || e.kind === "douse") && e.by && !e._fromSeg && !hasSegWater(e.by, e.kind, e.t ?? 0)) {
      waterMoves.push({ actor: e.by, kind: e.kind, with: e.with, target: e.target || e.to || e.at, t: e.t ?? 0, until: e.until, low: !!e.low, high: !!e.high });
    }
  }
  const vOf = (id) => (vehicles || []).find((v) => v.id === id) || null;
  const raw = srcList;
  const nextT = (vid, t, kinds) => {
    const n = raw.filter((e) => e && e.vehicle === vid && kinds.includes(e.kind) && (e.t ?? 0) > t).map((e) => e.t ?? 0);
    return n.length ? Math.min(...n) : undefined;
  };
  list = raw.flatMap((e, i) => {
    if (e && COLLAPSE_KINDS.includes(e.kind)) return [e, ...collapseFx(e, i)];
    if (e && /^(tank_fire|cannon_fire|apc_fire|turret_fire)$/.test(e.kind)) {
      const v = vOf(e.vehicle);
      if (!v) return [e];
      const m = modelOf(v);
      const isHeavy = e.kind === "tank_fire" || e.kind === "cannon_fire" || (e.kind !== "apc_fire" && m?.id === "military" && m.params?.variant === "tank");
      const bursts = Math.max(1, e.bursts ?? 1);
      const rate = e.rate ?? (isHeavy ? 2.2 : 0.16);
      const speed = e.speed ?? (isHeavy ? 95 : 140);
      const out = [];
      for (let bi = 0; bi < bursts; bi++) {
        const ts = (e.t ?? 0) + bi * rate;
        const pose = vehiclePointPose(v, "muzzle", ts);
        const vp = vehPoint(v, "middle", ts);
        const muzzlePos = pose ? pose.pos.toArray() : [vp.x, vp.y + 1.0, vp.z];
        const muzzleDir = pose ? pose.dir.toArray() : [Math.sin(vehicleFrame(v, ts).at.yaw), 0, Math.cos(vehicleFrame(v, ts).at.yaw)];
        let tgt = null;
        if (Array.isArray(e.target) && Array.isArray(e.target[0])) {
          const ks = e.target;
          const kBest = ks.find((k) => k[0] >= ts) || ks.at(-1);
          const pt = kBest?.[1];
          if (Array.isArray(pt)) tgt = pt.length >= 3 ? [...pt] : [pt[0], 0.5, pt[1]];
        } else if (Array.isArray(e.target)) {
          tgt = e.target.length >= 3 ? [...e.target] : [e.target[0], 0.5, e.target[1]];
        } else if (e.target?.actor && rootOf) {
          const r = rootOf(e.target.actor, ts);
          if (r) tgt = [r.x + (e.target.dx ?? 0), (r.y ?? 0) + (e.target.dy ?? 0.9), r.z + (e.target.dz ?? 0)];
        }
        const range = e.range ?? (isHeavy ? 28 : 22);
        const hitPos = tgt || [muzzlePos[0] + muzzleDir[0] * range, Math.max(0.15, muzzlePos[1] + muzzleDir[1] * range), muzzlePos[2] + muzzleDir[2] * range];
        const dist = Math.hypot(hitPos[0] - muzzlePos[0], hitPos[1] - muzzlePos[1], hitPos[2] - muzzlePos[2]);
        const flightT = Math.min(0.65, Math.max(0.025, dist / Math.max(10, speed)));
        out.push({
          ...e,
          t: ts,
          isHeavy,
          muzzlePos,
          muzzleDir,
          hitPos,
          flightT,
          _shotIdx: bi,
          _from: i,
        });
        if (e.blast !== false && (tgt || e.impact === true)) {
          if (isHeavy) {
            out.push({
              kind: "explosion",
              type: e.blastType ?? "rocket",
              at: hitPos,
              t: ts + flightT,
              size: e.size ?? 1.25,
              debris: e.debris ?? 14,
              linger: e.linger ?? 7,
              wave: e.wave ?? true,
              shake: e.blastShake ?? 0.95,
              ...(typeof e.blast === "object" ? e.blast : {}),
              _from: i,
            });
          } else {
            out.push({
              kind: "explosion",
              type: e.blastType ?? "charge",
              at: hitPos,
              t: ts + flightT,
              size: e.size ?? 0.42,
              debris: e.debris ?? 4,
              linger: 1.5,
              scorch: false,
              burn: false,
              wave: false,
              shake: 0.18,
              flash: 0.28,
              zones: e.zones ?? { r: 1.25, r2: 2.2, r3: 3.4, sever: false, burn: false },
              _from: i,
            });
          }
        }
      }
      return out;
    }
    if (!e || !/^car_(crash|fire|blast)$/.test(e.kind)) return [e];
    const v = vOf(e.vehicle), t = e.t ?? 0;
    if (!v) return [e];
    const out = [e];
    if (e.kind === "car_crash" && e.smoke !== false) {
      const P = vehPoint(v, "engine", t + 0.3);
      out.push({ kind: "smoke", at: P.toArray(), t: t + 0.3, until: e.until ?? nextT(v.id, t, ["car_fire", "car_blast"]), w: 0.45, dark: 0.55, rate: 2.4, _from: i }); // (`dark` = how LIGHT the smoke is: steam off a broken radiator)
    }
    if (e.kind === "car_fire") {
      const S = e.size ?? 1, tf = t + (e.fire ?? 2.5), until = e.until ?? nextT(v.id, t, ["car_blast"]);
      const P = vehPoint(v, "engine", tf);
      out.push({ kind: "smoke", at: P.toArray(), t, until: tf + 0.3, w: 0.55 * S, dark: 0.32, rate: 3, _from: i });
      out.push({ kind: "fire", at: P.toArray(), ground: 0, t: tf, until, w: 0.95 * S, h: 1.05 * S, grow: 1.2, lightPower: 13, _from: i }); // (a softer light: it sits right against whatever the car hit)
      out.push({ kind: "smoke", at: [P.x, P.y + 0.5, P.z], t: tf - 0.5, until, w: 1.0 * S, dark: 0.05, rate: 5, alpha: 0.75, heat: 0.98, _from: i }); // (black: oil, rubber, plastic — no warm glow: it reads brown)
    }
    if (e.kind === "car_blast") {
      const S = e.size ?? 1.3, P = vehPoint(v, "middle", t - 0.01), o = vehicleFx(v);
      out.push({ kind: "explosion", type: e.blastType ?? "fuel", at: [P.x, 1.05, P.z], t, size: S, debris: e.debris ?? 8, linger: e.linger ?? 12, zones: e.zones, burn: e.burnBodies, shake: e.shake, flash: e.flash, warm: false, _from: i });
      if (e.wave) out.push({ kind: "dust_wave", at: [P.x, P.z], t: t + 0.06, r: 4.5 * Math.sqrt(S), speed: 6, h: 0.8 * Math.sqrt(S), alpha: 0.6, ...(typeof e.wave === "object" ? e.wave : {}), _from: i });
      if (e.fire !== false) {
        // the wreck burns where it comes down: from the landing on (in the air it trails the blast's own fire)
        const tl = o && o.flip ? t + o.flip.T : t + 0.1, R = vehPoint(v, "middle", tl + 2.5);
        out.push({ kind: "fire", at: [R.x, 0.15, R.z], ground: 0, t: tl, until: e.until, w: 1.7 * Math.sqrt(S), h: 1.5 * Math.sqrt(S), grow: 0.5, lightPower: 10, _from: i });
        out.push({ kind: "smoke", at: [R.x, 1.4, R.z], t: tl + 0.3, until: e.until, w: 1.5 * Math.sqrt(S), dark: 0.05, rate: 7, alpha: 0.75, heat: 0.98, _from: i });
      }
    }
    return out;
  });
  (list || []).forEach((e0, i) => {
    // (cluster 2: an explosion with `wave` sends a ring of dust rolling out along the ground)
    if (e0 && e0.kind === "explosion" && e0.wave && Array.isArray(e0.at)) {
      fx.push(e0);
      const w = e0.wave === true ? {} : e0.wave, s = e0.size ?? 1;
      return fx.push({ kind: "dust_wave", at: e0.at, t: (e0.t ?? 0) + 0.06, r: 6.5 * Math.sqrt(s), speed: 7, h: 0.9 * Math.sqrt(s), ...w, _from: i });
    }
    if (!e0 || !THROWN.includes(e0.kind)) return fx.push(e0);
    const e = { ...e0 }, t = e.t ?? 0, to = e.to;
    if (!Array.isArray(to)) return fx.push(e0);
    let p0 = Array.isArray(e.from) ? (e.from.length >= 3 ? e.from : [e.from[0], 1.6, e.from[1]]) : null;
    if (e.by) {
      const r = rootOf(e.by, t);
      if (r) {
        const yaw = Math.atan2(to[0] - r.x, to[1] - r.z);
        // the hand at the release of throw_lob: over the right shoulder, a little ahead
        const fx_ = 0.16, fz = 0.22;
        p0 = [r.x + Math.cos(yaw) * -fx_ + Math.sin(yaw) * fz, 1.72, r.z - Math.sin(yaw) * -fx_ + Math.cos(yaw) * fz];
        throws.push({ actor: e.by, t0: t - LOB_RELEASE * LOB_DUR, yaw, src: i });
      }
    }
    if (!p0) return fx.push(e0);
    const seed = hashStr(`${e.kind}${i}${t}`);
    if (e.kind === "grenade") {
      e._g = flight(p0, to, t, { roll: e.roll ?? 0.7, bounce: true, seed });
      e._boom = Math.max(e._g.tRest, t + (e.fuse ?? 2.2));
      fx.push(e);
      fx.push({ size: e.size ?? 0.8, debris: 10, linger: 6, type: "grenade", ...(e.blast || {}), kind: "explosion", at: [e._g.p2[0], 0.12, e._g.p2[2]], t: e._boom, _from: i });
    } else if (e.kind === "smoke_grenade" || e.kind === "tear_gas") {
      // (a canister: it lands, hops, skids a little; it pops `fuse` s after the throw and pours smoke for `dur` s)
      e._g = flight(p0, to, t, { roll: e.roll ?? 0.5, bounce: true, seed });
      e._pop = Math.max(e._g.tLand + 0.1, t + (e.fuse ?? 1.2));
      fx.push(e);
    } else {
      e._g = flight(p0, to, t, { bounce: false, seed });
      fx.push(e);
      const at = [e._g.p1[0], e._g.p1[2]];
      fx.push({ kind: "fuel_sheet", at, r: e.spread ?? 1.6, t: e._g.tLand, spread: 0.35, ignite: { t: e._g.tLand, from: at, speed: 6 }, dur: e.dur ?? 10, die: e.die ?? 2, h: e.h ?? 0.85, flee: e.flee, fleeR: e.fleeR, burnt: true, _from: i });
    }
  });
  return { fx, throws, waterMoves };
}

/** a room's smoke layer at (x, z, t): { bottom (m above the floor; = ceil where there is none yet), k (thickness 0..1) } */
export function roomSmokeAt(e, x, z, t, allFx = null) {
  const [x0, z0, x1, z1] = e.box, ceil = e.ceil ?? 2.8;
  if (x < Math.min(x0, x1) || x > Math.max(x0, x1) || z < Math.min(z0, z1) || z > Math.max(z0, z1)) return { bottom: ceil, k: 0 };
  // (`pre`: it has been coming in that long before t — the layer is already there when the shot opens)
  const from = e.from || [(x0 + x1) / 2, (z0 + z1) / 2], ta = (e.t ?? 0) - (e.pre ?? 0) + Math.hypot(x - from[0], z - from[1]) / (e.speed ?? 1.2);
  if (t < ta) return { bottom: ceil, k: 0 };
  const u = Math.min(1, (t - ta) / (e.fill ?? 12)), depth = (ceil - (e.low ?? 1.0)) * (1 - (1 - u) * (1 - u));
  const c = e.clear, kc = c ? 1 - Math.min(1, Math.max(0, (t - c.t) / Math.max(0.1, c.dur ?? 6))) : 1;
  const sf = allFx ? sprinklerSmokeFactor(allFx, e.box, x, z, t) : 1;
  const k = kc * sf;
  return { bottom: ceil - depth * (0.4 + 0.6 * k), k };
}
/** a smoke grenade's / tear gas cloud: { at: [x, z], R(t), H(t), k(t) } (radius, height, thickness 0..1) */
export function gasCloud(e) {
  const tear = e.kind === "tear_gas", tp = e._pop, t1 = tp + (e.dur ?? 16), spread = e.spread ?? (tear ? 5 : 4), h = e.h ?? (tear ? 2.0 : 2.6);
  const R = (t) => (t < tp ? 0 : spread * (1 - Math.exp(-(t - tp) / 2.6)) + 0.25);
  const H = (t) => (t < tp ? 0 : h * (0.55 + 0.45 * Math.min(1, (t - tp) / 2)));
  const k = (t) => (t < tp ? 0 : t < t1 ? Math.min(1, (t - tp) / 1.2) : Math.max(0, 1 - (t - t1) / 5));
  return { at: [e._g.p2[0], e._g.p2[2]], tp, t1, R, H, k, tear, spread, h };
}
/** where the smoke / gas is thick: [{ kind, tear, dens(x, y, z, t) -> 0..1 }] (the living react to it in motion-track.js) */
export function smokeAreas(fx) {
  const out = [];
  for (const e of fx || []) {
    if (e.kind === "room_smoke" && Array.isArray(e.box)) {
      out.push({ kind: "room", tear: false, dens: (x, y, z, t) => {
        const s = roomSmokeAt(e, x, z, t, fx);
        return s.k * Math.min(1, Math.max(0, (y - s.bottom + 0.15) / 0.3));
      } });
    } else if ((e.kind === "smoke_grenade" || e.kind === "tear_gas") && e._g) {
      const C = gasCloud(e);
      out.push({ kind: e.kind, tear: C.tear, dens: (x, y, z, t) => {
        const r = C.R(t), d = Math.hypot(x - C.at[0], z - C.at[1]);
        if (!r || d > r) return 0;
        return C.k(t) * Math.min(1, (r - d) / Math.max(0.3, r * 0.3)) * (y < C.H(t) ? 1 : 0);
      } });
    }
  }
  return out;
}

/** the areas that set the dead alight: { centre, inside(x, z), near(x, z) -> { d, p } (the edge), tAt(x, z) (when the fire is
 *  is there), t1, ignite, flee, fleeR (how far off the dead still turn away: `fleeR`, else 3 + 1.5 × the size, ≤ 8.5 m) } */
export function fireAreas(fx) {
  const out = [];
  for (const e of fx || []) {
    if (e.kind === "fire" && Array.isArray(e.at)) {
      const [cx, cz] = xz(e.at), R = 0.55 * (e.w ?? 0.8), t0 = e.t ?? 0;
      const near = (x, z) => {
        const d = Math.hypot(x - cx, z - cz) || 1e-6;
        return { d: Math.max(0, d - R), p: [cx + ((x - cx) / d) * R, cz + ((z - cz) / d) * R] };
      };
      out.push({ centre: [cx, cz], inside: (x, z) => Math.hypot(x - cx, z - cz) < R, near, tAt: () => t0 + 0.3, t1: e.until ?? Infinity, ignite: t0, flee: e.flee === true, fleeR: e.fleeR ?? Math.min(8.5, 3 + 1.5 * R), R });
    } else if (e.kind === "fuel_sheet" && e.ignite !== false) {
      const pts = sheetPoly(e), c = polyCentre(pts), ig = e.ignite || {}, from = ig.from || c, ti = ig.t ?? (e.t ?? 0) + (e.spread ?? 1.2), sp = ig.speed ?? 3;
      const R = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
      out.push({ centre: c, inside: (x, z) => inPoly(pts, x, z), near: (x, z) => polyNear(pts, x, z), fleeR: e.fleeR ?? Math.min(8.5, 3 + 1.5 * R), tAt: (x, z) => ti + Math.hypot(x - from[0], z - from[1]) / sp, t1: ti + (e.dur ?? 10), ignite: ti, flee: e.flee !== false, R });
    }
  }
  return out;
}
