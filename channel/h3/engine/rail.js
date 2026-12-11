// H3 Rail & Train Engine:
//   - 3D arc-length rail splines (`scene.rails[]` or implicit from train `path`) with smooth C1 curve fillets & grades
//   - Two-bogie chord pinning (`railFrame`): front & rear bogies ride dead-center on curved/sloped rails
//   - Multi-car consist expansion (`consist: { cars, gap, tailCab, variants }`) & `coupleTo` linking
//   - Seek-safe articulated inter-car gangway bellows & couplers (`createRailArticulation`)
//   - Procedural 3D track geometry (`createRailTracks`): ballast, instanced sleepers, steel rails, third-rail/catenary, platforms
//   - Timeline door control (`stops` / `doors` schedules) with speed safety interlock (`railDoorAt`, `railDoorEvents`)
import * as THREE from "../vendor/three.module.js";
import { vehicleGeo, vehicleScale, modelOf, IS_RAIL } from "./vehicle-geo.js";

const HZ = 120;
const DEG = 180 / Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

const pt3 = (p) => {
  if (Array.isArray(p)) return p.length >= 3 ? [p[0], p[1], p[2]] : [p[0], 0, p[1]];
  if (p && Array.isArray(p.pos)) return p.pos.length >= 3 ? [p.pos[0], p.pos[1], p.pos[2]] : [p.pos[0], p.y ?? p.alt ?? 0, p.pos[1]];
  return [p?.x ?? 0, p?.y ?? p?.alt ?? 0, p?.z ?? 0];
};

function monotone(ts, ss, m0Zero = true, mnZero = true, vKeys = []) {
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

/** Build a smooth 3D C1 arc-length rail spline from 3D control points. */
export function buildRailSpline(spec) {
  const rawPts = (spec.points || spec.path || []).map(pt3);
  const P = [];
  for (const p of rawPts) {
    const last = P.at(-1);
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) > 1e-3) P.push(p);
  }
  if (!P.length) P.push([0, 0, -40], [0, 0, 40]);
  if (P.length === 1) P.push([P[0][0], P[0][1], P[0][2] + 60]);

  const roundDef = spec.round ?? 22;
  const per = 48;
  const pts = [{ x: P[0][0], y: P[0][1], z: P[0][2] }];
  const keyS = new Array(P.length).fill(0);
  const len3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const along3 = (a, b, d) => {
    const l = len3(a, b) || 1;
    return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, a[2] + ((b[2] - a[2]) * d) / l];
  };
  const turnAngle = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - b[0], vy = c[1] - b[1], vz = c[2] - b[2];
    const lu = Math.hypot(ux, uy, uz) || 1, lv = Math.hypot(vx, vy, vz) || 1;
    return Math.acos(clamp((ux * vx + uy * vy + uz * vz) / (lu * lv), -1, 1));
  };
  const segLine = (a, b) => {
    const l = len3(a, b);
    const n = Math.max(1, Math.ceil(l / 0.5));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      pts.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u });
    }
  };

  const pass = P.map((_, i) => i > 0 && i < P.length - 1 && turnAngle(P[i - 1], P[i], P[i + 1]) < 0.015);
  const corners = P.map((_, i) => i).filter((i) => !pass[i]);
  let from = P[0];
  for (let c = 1; c < corners.length - 1; c++) {
    const i = corners[c], pi = P[corners[c - 1]], ni = P[corners[c + 1]];
    const r = Math.min(roundDef, 0.48 * len3(pi, P[i]), 0.48 * len3(P[i], ni));
    const A = along3(P[i], pi, r), B = along3(P[i], ni, r);
    segLine(from, A);
    const c1 = [A[0] + (P[i][0] - A[0]) * 0.72, A[1] + (P[i][1] - A[1]) * 0.72, A[2] + (P[i][2] - A[2]) * 0.72];
    const c2 = [B[0] + (P[i][0] - B[0]) * 0.72, B[1] + (P[i][1] - B[1]) * 0.72, B[2] + (P[i][2] - B[2]) * 0.72];
    for (let k = 1; k <= per; k++) {
      const u = k / per, w = 1 - u;
      pts.push({
        x: w * w * w * A[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * B[0],
        y: w * w * w * A[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * B[1],
        z: w * w * w * A[2] + 3 * w * w * u * c1[2] + 3 * w * u * u * c2[2] + u * u * u * B[2],
      });
      if (k === per / 2) keyS[i] = pts.length - 1;
    }
    from = B;
  }
  segLine(from, P.at(-1));
  keyS[P.length - 1] = pts.length - 1;

  // Cumulative arc length, tangents, yaw, pitch, horizontal curvature
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z);
    pts[i].s = s;
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const l = Math.hypot(dx, dy, dz) || 1;
    pts[i].tx = dx / l; pts[i].ty = dy / l; pts[i].tz = dz / l;
    pts[i].yaw = Math.atan2(dx, dz);
    pts[i].pitch = -Math.asin(clamp(dy / l, -1, 1));
  }
  for (let i = 1; i < pts.length; i++) {
    pts[i].yaw = pts[i - 1].yaw + Math.atan2(Math.sin(pts[i].yaw - pts[i - 1].yaw), Math.cos(pts[i].yaw - pts[i - 1].yaw));
  }
  for (let i = 0; i < pts.length; i++) {
    let a = i, b = i;
    while (a > 0 && pts[i].s - pts[a - 1].s < 1.2) a--;
    while (b < pts.length - 1 && pts[b + 1].s - pts[i].s < 1.2) b++;
    pts[i].k = b > a && pts[b].s > pts[a].s ? (pts[b].yaw - pts[a].yaw) / (pts[b].s - pts[a].s) : 0;
  }

  return {
    id: spec.id || "rail",
    spec,
    pts,
    length: s,
    keyS: keyS.map((idx) => pts[idx]?.s ?? 0),
    gauge: spec.gauge ?? 1.44,
    style: spec.style || "commuter",
  };
}

/** Sample 3D rail spline at arc-length s (clamped smoothly at ends with tangent extrapolation). */
export function sampleRail(spline, s) {
  const S = spline.pts;
  if (!S.length) return { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 1, yaw: 0, pitch: 0, k: 0, s: 0 };
  if (s <= S[0].s) {
    const d = s - S[0].s, p = S[0];
    return { ...p, x: p.x + p.tx * d, y: p.y + p.ty * d, z: p.z + p.tz * d, s };
  }
  const last = S.at(-1);
  if (s >= last.s) {
    const d = s - last.s;
    return { ...last, x: last.x + last.tx * d, y: last.y + last.ty * d, z: last.z + last.tz * d, s };
  }
  let lo = 0, hi = S.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (S[m].s <= s) lo = m;
    else hi = m;
  }
  const A = S[lo], B = S[hi], u = (s - A.s) / Math.max(1e-9, B.s - A.s);
  return {
    x: A.x + (B.x - A.x) * u,
    y: A.y + (B.y - A.y) * u,
    z: A.z + (B.z - A.z) * u,
    tx: A.tx + (B.tx - A.tx) * u,
    ty: A.ty + (B.ty - A.ty) * u,
    tz: A.tz + (B.tz - A.tz) * u,
    yaw: A.yaw + (B.yaw - A.yaw) * u,
    pitch: A.pitch + (B.pitch - A.pitch) * u,
    k: A.k + (B.k - A.k) * u,
    s,
  };
}

/** Project a 3D/2D world point onto nearest arc-length s along a rail spline. */
export function projectOntoRail(spline, pt) {
  const [px, , pz] = pt3(pt);
  let bestS = 0, bestD = Infinity;
  for (const q of spline.pts) {
    const d = Math.hypot(q.x - px, q.z - pz);
    if (d < bestD) { bestD = d; bestS = q.s; }
  }
  return bestS;
}

const RAIL_SCENES = new WeakMap();
const RAIL_VEH = new WeakMap();
const RAIL_PLAN = new WeakMap();

/** Expand multi-car `consist` configs & bind rail splines across `sceneSpec`. Idempotent. */
export function prepareRailVehicles(sceneSpec) {
  if (!sceneSpec || RAIL_SCENES.has(sceneSpec)) return RAIL_SCENES.get(sceneSpec) || null;
  const vehicles = sceneSpec.vehicles || [];
  const rails = new Map();
  for (const r of sceneSpec.rails || []) {
    if (r?.id) rails.set(r.id, buildRailSpline(r));
  }

  // Expand `consist` on any lead train vehicle into individual coupled cars (id_car2, id_car3, ...)
  const expanded = [];
  for (const v of vehicles) {
    expanded.push(v);
    if (!IS_RAIL(v) || !v.consist) continue;
    const cCfg = typeof v.consist === "number" ? { cars: v.consist } : v.consist;
    const count = Math.max(1, cCfg.cars ?? (Array.isArray(cCfg.variants) ? cCfg.variants.length : 1));
    const gap = cCfg.gap ?? 0.35;
    const leadVar = modelOf(v)?.params?.variant || v.variant || "commuter";
    for (let i = 1; i < count; i++) {
      const cid = (cCfg.ids && cCfg.ids[i - 1]) || `${v.id}_car${i + 1}`;
      if (vehicles.some((x) => x.id === cid) || expanded.some((x) => x.id === cid)) continue;
      const isTail = i === count - 1;
      const tailCab = isTail && !!cCfg.tailCab;
      const carVar = (cCfg.variants && cCfg.variants[i]) || leadVar;
      const mBase = modelOf(v)?.params || {};
      expanded.push({
        id: cid,
        model: { id: "train", variant: carVar, state: mBase.state || "clean", cab: tailCab, seed: (mBase.seed ?? 1) + i },
        scale: v.scale,
        rail: v.rail,
        coupleTo: { vehicle: i === 1 ? v.id : ((cCfg.ids && cCfg.ids[i - 2]) || `${v.id}_car${i}`), gap },
        flip: tailCab && cCfg.flipTail !== false,
        doors: v.doors,
        stops: v.stops,
        forceDoors: v.forceDoors,
        lights: tailCab ? v.lights : false,
        _autoConsist: true,
      });
    }
  }
  if (expanded.length !== vehicles.length) {
    sceneSpec.vehicles.length = 0;
    sceneSpec.vehicles.push(...expanded);
  }

  const byId = new Map(vehicles.map((v) => [v.id, v]));
  const trains = vehicles.filter(IS_RAIL);

  // Build implicit splines for standalone rail vehicles that don't reference `scene.rails[]`
  for (const v of trains) {
    if (v.coupleTo || v.follow) continue;
    let sp = v.rail && rails.get(v.rail);
    if (!sp) {
      const pts = (v.path || []).map(pt3);
      if (pts.length >= 2) {
        sp = buildRailSpline({ id: v.rail || `__rail_${v.id}`, points: pts, round: v.round ?? 22, style: modelOf(v)?.params?.variant || "commuter" });
        rails.set(sp.id, sp);
      } else {
        const p0 = pts[0] || [0, 0, 0];
        const yaw = v.yaw ?? 0;
        const sx = Math.sin(yaw), cz = Math.cos(yaw);
        sp = buildRailSpline({
          id: v.rail || `__rail_${v.id}`,
          points: [[p0[0] - sx * 35, p0[1], p0[2] - cz * 35], p0, [p0[0] + sx * 35, p0[1], p0[2] + cz * 35]],
          round: 0,
          style: modelOf(v)?.params?.variant || "commuter",
        });
        rails.set(sp.id, sp);
      }
    }
    RAIL_VEH.set(v, { spline: sp, offset: 0, lead: v });
  }

  // Resolve coupled chain offsets along the shared spline
  const resolveLead = (v) => {
    if (RAIL_VEH.has(v)) return RAIL_VEH.get(v);
    const link = v.coupleTo || v.follow;
    if (!link) return null;
    const parent = typeof link === "string" ? byId.get(link) : byId.get(link.vehicle);
    if (!parent) return null;
    const pr = resolveLead(parent);
    if (!pr) return null;
    const gap = (typeof link === "object" ? link.gap : null) ?? 0.35;
    const lenP = carNominalLen(parent), lenV = carNominalLen(v);
    const offset = pr.offset - (lenP * 0.5 + gap + lenV * 0.5);
    const info = { spline: pr.spline, offset, lead: pr.lead, prev: parent, gap };
    RAIL_VEH.set(v, info);
    return info;
  };
  for (const v of trains) resolveLead(v);

  const info = { rails, trains };
  RAIL_SCENES.set(sceneSpec, info);
  return info;
}

function carNominalLen(spec) {
  const g = vehicleGeo(spec), sc = vehicleScale(spec);
  if (g?.rail?.carLen) return g.rail.carLen * sc;
  const v = modelOf(spec)?.params?.variant || spec?.variant || "commuter";
  return (v === "metro" ? 18.0 : 20.0) * sc;
}

function railPlanOf(lead) {
  let pl = RAIL_PLAN.get(lead);
  if (pl) return pl;
  const info = RAIL_VEH.get(lead);
  if (!info) return null;
  const sp = info.spline;
  const P = (lead.path || []).slice().sort((a, b) => a.t - b.t);
  const stops = (lead.stops || []).slice().sort((a, b) => a.tArrive - b.tArrive);

  // Build arc-length waypoints from path (or stops)
  let keys = [];
  if (P.length >= 2) {
    let prevS = null;
    for (const k of P) {
      let s = k.s;
      if (s == null) {
        s = projectOntoRail(sp, k);
        if (prevS != null && Math.abs(s - prevS) < 0.05 && k.pos == null && k.s == null) s = prevS;
      }
      prevS = s;
      keys.push({ t: k.t, s, v: k.v ?? null, stop: !!k.stop });
    }
  } else if (stops.length) {
    // Derive keyframes directly from stops if path omitted
    for (const st of stops) {
      const s = st.s ?? (st.pos ? projectOntoRail(sp, st.pos) : sp.length * 0.5);
      keys.push({ t: st.tArrive, s, v: 0, stop: true });
      if (st.tDepart > st.tArrive) keys.push({ t: st.tDepart, s, v: 0, stop: true });
    }
  } else {
    const s0 = lead.s ?? (P[0] ? projectOntoRail(sp, P[0]) : sp.length * 0.5);
    keys = [{ t: 0, s: s0, v: 0 }];
  }

  // Inject stop plateaus cleanly when stops specify tArrive/tDepart around a station s
  if (stops.length && P.length >= 2) {
    const merged = [...keys];
    for (const st of stops) {
      if (st.s == null && !st.pos) continue;
      const ss = st.s ?? projectOntoRail(sp, st.pos);
      if (!merged.some((k) => Math.abs(k.t - st.tArrive) < 0.05)) merged.push({ t: st.tArrive, s: ss, v: 0, stop: true });
      if (st.tDepart > st.tArrive && !merged.some((k) => Math.abs(k.t - st.tDepart) < 0.05)) merged.push({ t: st.tDepart, s: ss, v: 0, stop: true });
    }
    merged.sort((a, b) => a.t - b.t);
    keys = merged;
  }

  const T0 = keys[0].t, T1 = Math.max(T0 + 0.1, keys.at(-1).t);
  const N = Math.max(2, Math.ceil((T1 - T0 + 1.5) * HZ) + 2);
  const sArr = new Float64Array(N);
  const speedArr = new Float64Array(N);
  const accArr = new Float64Array(N);

  // Split at stationary plateaus / stops to guarantee exact zero creep while stopped at platforms
  const legs = [];
  let i0 = 0;
  for (let i = 1; i < keys.length; i++) {
    const sameS = Math.abs(keys[i].s - keys[i - 1].s) < 1e-4;
    if (sameS || keys[i].stop || i === keys.length - 1) {
      const slice = keys.slice(i0, i + 1);
      if (slice.length >= 2) {
        const zeroStart = i0 === 0 ? (lead.ease === "smooth" || lead.ease === "start" || Math.abs(slice[1].s - slice[0].s) < 1e-4) : true;
        const zeroEnd = i === keys.length - 1 ? (lead.ease === "smooth" || lead.ease === "brake" || Math.abs(slice.at(-1).s - slice.at(-2).s) < 1e-4) : true;
        legs.push({
          t0: slice[0].t,
          t1: slice.at(-1).t,
          fn: monotone(slice.map((k) => k.t), slice.map((k) => k.s), zeroStart, zeroEnd, slice.map((k) => k.v)),
        });
      }
      i0 = i;
    }
  }
  if (!legs.length) legs.push({ t0: T0, t1: T1, fn: { at: () => keys[0].s } });

  const sAtT = (t) => {
    if (t <= legs[0].t0) return legs[0].fn.at(legs[0].t0);
    for (const lg of legs) if (t >= lg.t0 && t <= lg.t1) return lg.fn.at(t);
    return legs.at(-1).fn.at(legs.at(-1).t1);
  };
  for (let j = 0; j < N; j++) sArr[j] = sAtT(T0 + j / HZ);
  for (let j = 0; j < N; j++) {
    const a = Math.max(0, j - 1), b = Math.min(N - 1, j + 1);
    speedArr[j] = b > a ? ((sArr[b] - sArr[a]) * HZ) / (b - a) : 0;
  }
  for (let j = 0; j < N; j++) {
    const a = Math.max(0, j - 12), b = Math.min(N - 1, j + 12);
    accArr[j] = b > a ? ((speedArr[b] - speedArr[a]) * HZ) / (b - a) : 0;
  }

  pl = { T0, T1, N, sArr, speedArr, accArr, s0: keys[0].s };
  RAIL_PLAN.set(lead, pl);
  return pl;
}

const lookup = (arr, f) => {
  const i = Math.min(arr.length - 2, Math.max(0, Math.floor(f)));
  const k = clamp(f - i, 0, 1);
  return arr[i] + (arr[i + 1] - arr[i]) * k;
};

/** Arc-length, speed, acc, and spline pose of a rail car at t (two-bogie chord pinned). */
export function railAt(spec, t) {
  const info = RAIL_VEH.get(spec);
  if (!info) return null;
  const pl = railPlanOf(info.lead);
  const f = clamp((t - pl.T0) * HZ, 0, pl.N - 1);
  const sLead = lookup(pl.sArr, f);
  const vel = lookup(pl.speedArr, f);
  const acc = lookup(pl.accArr, f);
  const sCar = sLead + info.offset;
  const dist = sLead - pl.s0;

  const g = vehicleGeo(spec), sc = vehicleScale(spec);
  const zBF = (g?.rail?.bogieF ?? 6.35) * sc * (spec.flip ? -1 : 1);
  const zBR = (g?.rail?.bogieR ?? -6.35) * sc * (spec.flip ? -1 : 1);

  const pF = sampleRail(info.spline, sCar + zBF);
  const pR = sampleRail(info.spline, sCar + zBR);
  const pC = sampleRail(info.spline, sCar);

  const dx = pF.x - pR.x, dy = pF.y - pR.y, dz = pF.z - pR.z;
  const span = Math.hypot(dx, dy, dz) || 1;
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.asin(clamp(dy / span, -1, 1));
  const roll = spec.roll === false ? 0 : clamp(-vel * vel * pC.k * 0.018, -0.055, 0.055);

  return {
    x: (pF.x + pR.x) * 0.5,
    y: (pF.y + pR.y) * 0.5,
    z: (pF.z + pR.z) * 0.5,
    yaw,
    pitch,
    roll,
    speed: Math.abs(vel),
    vel,
    acc,
    dist,
    steer: 0,
    kappa: pC.k,
    s: sCar,
    spline: info.spline,
  };
}

export function railFrame(spec, t) {
  const p = railAt(spec, t);
  if (!p) return null;
  const q = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, p.yaw);
  q.multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, p.pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(Z_AXIS, p.roll));
  return { pos: new THREE.Vector3(p.x, p.y, p.z), quat: q, scale: vehicleScale(spec), at: p };
}

/** Resolve timeline door slide (metres) for `doors_l1`..`doors_r2` with speed safety interlock. */
export function railDoorAt(spec, name, t, at = null) {
  if (!/^doors_[lr][12]$/.test(name)) return null;
  const g = vehicleGeo(spec);
  const j = g?.joints?.[name];
  if (!j) return 0;
  const maxSlide = j.max ?? 1.16;
  const p = at || railAt(spec, t);
  const moving = p ? Math.abs(p.vel) > 0.25 : false;
  if (moving && !spec.forceDoors) return 0;

  const sideTag = name.includes("_l") ? "l" : "r";
  const doorTag = name.slice(-2); // l1 | l2 | r1 | r2
  const matches = (w) => {
    if (!w) return false;
    if (w.side === "both" || w.doors === "all") return true;
    if (w.side === sideTag) return !Array.isArray(w.doors) || w.doors.includes(doorTag) || w.doors.includes(name);
    if (Array.isArray(w.doors)) return w.doors.includes(doorTag) || w.doors.includes(name);
    return w.door === doorTag || w.door === name;
  };

  let openU = 0;
  const windows = [];
  for (const st of spec.stops || []) {
    if (!matches(st)) continue;
    const od = st.openDur ?? 0.85, cd = st.closeDur ?? 0.85;
    const t0 = (st.tArrive ?? 0) + (st.openDelay ?? 0.35);
    const t1 = (st.tDepart ?? st.tArrive + 5) - (st.closeBefore ?? 0.45);
    if (t1 > t0 + 0.1) windows.push({ t0, t1, od, cd });
  }
  for (const dw of spec.doors || []) {
    if (!matches(dw)) continue;
    windows.push({ t0: dw.t0, t1: dw.t1, od: dw.openDur ?? 0.8, cd: dw.closeDur ?? 0.8 });
  }
  for (const w of windows) {
    if (t < w.t0 || t > w.t1) continue;
    let u = 1;
    if (t < w.t0 + w.od) u = smooth((t - w.t0) / Math.max(0.05, w.od));
    else if (t > w.t1 - w.cd) u = smooth((w.t1 - t) / Math.max(0.05, w.cd));
    openU = Math.max(openU, clamp(u, 0, 1));
  }
  return openU * maxSlide;
}

/** Collect deterministic train door open/close events for `fx-foley.mjs`. */
export function railDoorEvents(vehicles) {
  const evs = [];
  for (const spec of vehicles || []) {
    if (!IS_RAIL(spec)) continue;
    for (const st of spec.stops || []) {
      const tOpen = (st.tArrive ?? 0) + (st.openDelay ?? 0.35);
      const tClose = (st.tDepart ?? st.tArrive + 5) - (st.closeBefore ?? 0.45);
      if (tClose > tOpen + 0.1) {
        evs.push({ t: tOpen, kind: "train_door_open", vehicle: spec.id, side: st.side || "l" });
        evs.push({ t: tClose - (st.closeDur ?? 0.85), kind: "train_door_close", vehicle: spec.id, side: st.side || "l" });
      }
    }
    for (const dw of spec.doors || []) {
      evs.push({ t: dw.t0, kind: "train_door_open", vehicle: spec.id, side: dw.side || "both" });
      evs.push({ t: dw.t1 - (dw.closeDur ?? 0.8), kind: "train_door_close", vehicle: spec.id, side: dw.side || "both" });
    }
  }
  return evs.sort((a, b) => a.t - b.t);
}

/** Derived local points on a train car (threshold spots, platform spots, interior grab poles). */
export function railLocalPoint(spec, name, t, at = null) {
  const g = vehicleGeo(spec);
  if (!g?.rail) return null;
  const R = g.rail;
  const dm = /^(door_spot|platform)_([lr][12])$/.exec(name);
  if (dm) {
    const dn = "doors_" + dm[2];
    const D = R.doors[dn];
    if (!D) return null;
    if (dm[1] === "door_spot") return new THREE.Vector3(D.side * (g.halfW - 0.55), R.floorY, D.z);
    return new THREE.Vector3(D.side * (g.halfW + 0.62), R.floorY - 0.04, D.z);
  }
  const pm = /^pole_(\d+)$/.exec(name);
  if (pm) {
    const p = R.poles[Number(pm[1])];
    return p ? new THREE.Vector3(p.x, R.floorY + 1.15, p.z) : null;
  }
  if (name === "nearest_pole") {
    const p = R.poles[0];
    return p ? new THREE.Vector3(p.x, R.floorY + 1.15, p.z) : null;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// Procedural 3D Track, Sleepers, Third Rail / Catenary, and Station Platforms
// ---------------------------------------------------------------------------------------------------------------------
function buildRibbonMesh(pts, width, yOff, halfX, mat, castShadow = false) {
  const n = pts.length;
  const pos = new Float32Array(n * 2 * 3);
  const idx = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const rx = p.tz, rz = -p.tx; // right-hand horizontal normal
    const rl = Math.hypot(rx, rz) || 1;
    const nx = rx / rl, nz = rz / rl;
    const cx = p.x + nx * halfX, cz = p.z + nz * halfX, cy = p.y + yOff;
    pos[i * 6] = cx - nx * width * 0.5;
    pos[i * 6 + 1] = cy;
    pos[i * 6 + 2] = cz - nz * width * 0.5;
    pos[i * 6 + 3] = cx + nx * width * 0.5;
    pos[i * 6 + 4] = cy;
    pos[i * 6 + 5] = cz + nz * width * 0.5;
    if (i > 0) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function buildRailBarMesh(pts, halfX, mat) {
  // Raised steel rail profile (head top cleanly at y = 0.004 m, base at y = -0.09 m so flange sits inside gauge)
  const n = pts.length;
  const W = 0.068, Htop = 0.002, Hbot = -0.088;
  const pos = new Float32Array(n * 4 * 3);
  const idx = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const rx = p.tz, rz = -p.tx;
    const rl = Math.hypot(rx, rz) || 1;
    const nx = rx / rl, nz = rz / rl;
    const cx = p.x + nx * halfX, cz = p.z + nz * halfX;
    const v0 = i * 12;
    // 4 verts per slice: top-L, top-R, bot-R, bot-L
    pos[v0] = cx - nx * W * 0.5; pos[v0 + 1] = p.y + Htop; pos[v0 + 2] = cz - nz * W * 0.5;
    pos[v0 + 3] = cx + nx * W * 0.5; pos[v0 + 4] = p.y + Htop; pos[v0 + 5] = cz + nz * W * 0.5;
    pos[v0 + 6] = cx + nx * W * 0.5; pos[v0 + 7] = p.y + Hbot; pos[v0 + 8] = cz + nz * W * 0.5;
    pos[v0 + 9] = cx - nx * W * 0.5; pos[v0 + 10] = p.y + Hbot; pos[v0 + 11] = cz - nz * W * 0.5;
    if (i > 0) {
      const a = (i - 1) * 4, b = i * 4;
      // Top, outer (+), inner (-) faces
      idx.push(a, a + 1, b, a + 1, b + 1, b);
      idx.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
      idx.push(a + 3, a, b + 3, a, b, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Build 3D rail tracks, sleepers, ballast, third-rail/catenary, and station platforms for the scene. */
export function createRailTracks(sceneSpec, toonGrad = null) {
  const info = prepareRailVehicles(sceneSpec);
  if (!info || !info.rails.size) return null;
  const anyVisible = info.trains.some((v) => v.showTrack !== false) || (sceneSpec.rails || []).length > 0;
  if (!anyVisible) return null;

  const group = new THREE.Group();
  group.name = "rail-tracks";
  const makeMat = (hex, rough = 0.8) => (toonGrad
    ? new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0.25 }));

  const ballastMat = makeMat(0x4a4d52, 0.95);
  const sleeperMat = makeMat(0x3a322c, 0.9);
  const steelMat = makeMat(0xbec6ce, 0.35);
  const thirdMat = makeMat(0xd6a428, 0.6);
  const platMat = makeMat(0x7c828a, 0.85);
  const yellowMat = makeMat(0xe2b62d, 0.7);
  const poleMat = makeMat(0x32373e, 0.65);

  for (const sp of info.rails.values()) {
    if (sp.spec.visible === false) continue;
    // Uniform 1.0 m sampling along the spline for smooth geometry
    const pts = [];
    const step = 1.0;
    for (let s = 0; s <= sp.length; s += step) pts.push(sampleRail(sp, s));
    if (pts.at(-1).s < sp.length - 0.1) pts.push(sampleRail(sp, sp.length));

    // Ballast strip
    if (sp.spec.ballast !== false) {
      group.add(buildRibbonMesh(pts, 3.6, -0.17, 0, ballastMat, false));
    }

    // Instanced sleepers every 0.68 m
    if (sp.spec.sleepers !== false) {
      const sleeperStep = 0.68;
      const nSleepers = Math.max(2, Math.floor(sp.length / sleeperStep));
      const slGeo = new THREE.BoxGeometry(2.5, 0.08, 0.24);
      const inst = new THREE.InstancedMesh(slGeo, sleeperMat, nSleepers);
      inst.receiveShadow = true;
      inst.castShadow = false;
      const dummy = new THREE.Object3D();
      for (let i = 0; i < nSleepers; i++) {
        const p = sampleRail(sp, (i + 0.5) * sleeperStep);
        dummy.position.set(p.x, p.y - 0.125, p.z);
        dummy.rotation.set(p.pitch, p.yaw, 0, "YXZ");
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }

    // Twin steel rails
    const halfG = sp.gauge * 0.5;
    group.add(buildRailBarMesh(pts, -halfG, steelMat));
    group.add(buildRailBarMesh(pts, halfG, steelMat));

    // Metro third rail or commuter catenary poles
    if (sp.style === "metro" && sp.spec.thirdRail !== false) {
      group.add(buildRibbonMesh(pts, 0.16, 0.05, halfG + 0.36, thirdMat, false));
    } else if (sp.spec.catenary) {
      const poleStep = 24;
      for (let s = 4; s < sp.length; s += poleStep) {
        const p = sampleRail(sp, s);
        const rx = p.tz, rz = -p.tx, rl = Math.hypot(rx, rz) || 1;
        const px = p.x + (rx / rl) * 2.15, pz = p.z + (rz / rl) * 2.15;
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.4, 0.18), poleMat);
        mast.position.set(px, p.y + 2.7, pz);
        mast.rotation.y = p.yaw;
        mast.castShadow = true;
        group.add(mast);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.1), poleMat);
        arm.position.set(p.x + (rx / rl) * 1.05, p.y + 4.95, p.z + (rz / rl) * 1.05);
        arm.rotation.y = p.yaw;
        group.add(arm);
      }
    }

    // Station platforms along the spline (side "l" = -X left doors, "r" = +X right doors)
    for (const pl of sp.spec.platforms || []) {
      const s0 = pl.s0 ?? 0, s1 = pl.s1 ?? sp.length;
      const side = pl.side === "l" || pl.side === "left" ? -1 : 1;
      const wid = pl.width ?? 3.8;
      const h = pl.height ?? 1.02;
      const edgeGap = 1.56; // clears 2.9 m train body (halfW = 1.45) by 11 cm
      const pPts = [];
      for (let s = s0; s <= s1; s += 1.0) pPts.push(sampleRail(sp, s));
      if (pPts.length < 2) continue;
      // Platform top deck + vertical apron facing track
      const cxOff = side * (edgeGap + wid * 0.5);
      const deck = buildRibbonMesh(pPts, wid, h, cxOff, platMat, true);
      group.add(deck);
      const yellowEdge = buildRibbonMesh(pPts, 0.22, h + 0.008, side * (edgeGap + 0.16), yellowMat, false);
      group.add(yellowEdge);
      // Apron wall under platform edge
      const apronPts = pPts.map((p) => ({ ...p, y: p.y + h * 0.5 }));
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, Math.max(1, s1 - s0)), platMat);
      const pMid = sampleRail(sp, (s0 + s1) * 0.5);
      const rx = pMid.tz, rz = -pMid.tx, rl = Math.hypot(rx, rz) || 1;
      apron.position.set(pMid.x + (rx / rl) * side * (edgeGap + 0.09), pMid.y + h * 0.5, pMid.z + (rz / rl) * side * (edgeGap + 0.09));
      apron.rotation.set(pMid.pitch, pMid.yaw, 0, "YXZ");
      apron.castShadow = true;
      apron.receiveShadow = true;
      group.add(apron);
      void apronPts;
    }

    // Tunnel bores, portals, catwalks & lights along the rail spline (`rails[].tunnels`)
    for (const tn of sp.spec.tunnels || []) {
      const s0 = Math.max(0, tn.s0 ?? 0), s1 = Math.min(sp.length, tn.s1 ?? sp.length);
      if (s1 - s0 < 6) continue;
      const hw = tn.halfW ?? (sp.style === "metro" ? 2.9 : 3.2), clearH = tn.height ?? 5.6;
      const wallT = 0.65, roofT = 0.75, shY = clearH * 0.72, archX = hw * 0.65;
      const tPts = [];
      for (let s = s0; s < s1; s += 1.5) tPts.push(sampleRail(sp, s));
      tPts.push(sampleRail(sp, s1));
      const pos = [], glowPos = [];
      const addQ = (arr, A, B, C, D) => { arr.push(...A, ...B, ...C, ...A, ...C, ...D); };
      const ptOff = (p, lat, dy) => {
        const rx = p.tz, rz = -p.tx, rl = Math.hypot(rx, rz) || 1;
        return [p.x + (rx / rl) * lat, p.y + dy, p.z + (rz / rl) * lat];
      };
      for (let i = 0; i < tPts.length - 1; i++) {
        const A = tPts[i], B = tPts[i + 1];
        for (const s of [-1, 1]) {
          addQ(pos, ptOff(A, s * hw, -0.2), ptOff(A, s * hw, shY), ptOff(B, s * hw, shY), ptOff(B, s * hw, -0.2));
          addQ(pos, ptOff(A, s * (hw + wallT), -0.2), ptOff(B, s * (hw + wallT), -0.2), ptOff(B, s * (hw + wallT), shY + 0.35), ptOff(A, s * (hw + wallT), shY + 0.35));
          addQ(pos, ptOff(A, s * hw, shY), ptOff(A, s * archX, clearH), ptOff(B, s * archX, clearH), ptOff(B, s * hw, shY));
          addQ(pos, ptOff(A, s * (hw + wallT), shY + 0.35), ptOff(B, s * (hw + wallT), shY + 0.35), ptOff(B, s * (archX + 0.35), clearH + roofT), ptOff(A, s * (archX + 0.35), clearH + roofT));
        }
        addQ(pos, ptOff(A, -archX, clearH), ptOff(A, archX, clearH), ptOff(B, archX, clearH), ptOff(B, -archX, clearH));
        addQ(pos, ptOff(A, -archX - 0.35, clearH + roofT), ptOff(B, -archX - 0.35, clearH + roofT), ptOff(B, archX + 0.35, clearH + roofT), ptOff(A, archX + 0.35, clearH + roofT));
        if (tn.catwalk !== false) {
          addQ(pos, ptOff(A, -hw, 0.85), ptOff(A, -hw + 0.9, 0.85), ptOff(B, -hw + 0.9, 0.85), ptOff(B, -hw, 0.85));
          addQ(pos, ptOff(A, -hw + 0.9, 0), ptOff(A, -hw + 0.9, 0.85), ptOff(B, -hw + 0.9, 0.85), ptOff(B, -hw + 0.9, 0));
        }
        if (tn.lights !== false && i % 6 === 2) {
          addQ(glowPos, ptOff(A, -0.9, clearH - 0.14), ptOff(A, 0.9, clearH - 0.14), ptOff(B, 0.9, clearH - 0.14), ptOff(B, -0.9, clearH - 0.14));
        }
      }
      const tunGeo = new THREE.BufferGeometry();
      tunGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      tunGeo.computeVertexNormals();
      const tunMat = makeMat(0x6e7378, 0.9);
      tunMat.side = THREE.DoubleSide;
      const tunMesh = new THREE.Mesh(tunGeo, tunMat);
      tunMesh.castShadow = true; tunMesh.receiveShadow = true;
      group.add(tunMesh);
      if (glowPos.length) {
        const gGeo = new THREE.BufferGeometry();
        gGeo.setAttribute("position", new THREE.Float32BufferAttribute(glowPos, 3));
        gGeo.computeVertexNormals();
        const gMat = new THREE.MeshBasicMaterial({ color: 0xf6e8b0, side: THREE.DoubleSide });
        group.add(new THREE.Mesh(gGeo, gMat));
      }
      for (const [isA, sP] of [[tn.portalA !== false, s0], [tn.portalB !== false, s1]]) {
        if (!isA) continue;
        const p = sampleRail(sp, sP);
        const rx = p.tz, rz = -p.tx, rl = Math.hypot(rx, rz) || 1;
        const nx = rx / rl, nz = rz / rl;
        for (const side of [-1, 1]) {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(2.4, clearH + 2.2, 1.8), platMat);
          pil.position.set(p.x + nx * side * (hw + 1.2), p.y + (clearH + 2.2) / 2 - 0.2, p.z + nz * side * (hw + 1.2));
          pil.rotation.set(0, p.yaw, 0);
          pil.castShadow = true; pil.receiveShadow = true;
          group.add(pil);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry((hw + 2.4) * 2, 2.0, 1.8), platMat);
        lintel.position.set(p.x, p.y + clearH + 1.0, p.z);
        lintel.rotation.set(0, p.yaw, 0);
        lintel.castShadow = true; lintel.receiveShadow = true;
        group.add(lintel);
      }
    }
  }
  return group;
}

/**
 * Create seek-safe inter-car articulated gangway bellows & couplers (`apply(t)`).
 * Dynamically flexes ribbed accordion rings between car[i] rear end and car[i+1] front end on curves.
 */
export function createRailArticulation(vehicles, toonGrad = null) {
  const pairs = [];
  for (const v of vehicles || []) {
    const info = RAIL_VEH.get(v);
    if (!info || !info.prev) continue;
    pairs.push({ front: info.prev, rear: v });
  }
  if (!pairs.length) return null;

  const group = new THREE.Group();
  group.name = "rail-articulation";
  const bellowsMat = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0x26292e, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.88 });
  const couplerMat = toonGrad
    ? new THREE.MeshToonMaterial({ color: 0x16181c, gradientMap: toonGrad })
    : new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.65 });

  const items = [];
  const N_RINGS = 6;
  for (const { front, rear } of pairs) {
    const gf = vehicleGeo(front), gr = vehicleGeo(rear);
    const sf = vehicleScale(front), sr = vehicleScale(rear);
    const zEndA = (front.flip ? (gf?.rail?.bodyEndF ?? 9.64) : (gf?.rail?.bodyEndR ?? -9.64)) * sf;
    const zEndB = (rear.flip ? (gr?.rail?.bodyEndR ?? -9.64) : (gr?.rail?.bodyEndF ?? 9.64)) * sr;
    const yMid = ((gf?.rail?.floorY ?? 1.06) + 1.08) * sf;
    const yCoup = ((gf?.rail?.floorY ?? 1.06) - 0.36) * sf;

    const rings = [];
    for (let k = 0; k < N_RINGS; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.36 * sf, 2.08 * sf, 0.11 * sf), bellowsMat);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      rings.push(m);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14 * sf, 0.12 * sf, 1.0), couplerMat);
    bar.castShadow = true;
    group.add(bar);
    items.push({ front, rear, zEndA, zEndB, yMid, yCoup, rings, bar });
  }

  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), cA = new THREE.Vector3(), cB = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qM = new THREE.Quaternion();

  const apply = (t) => {
    for (const it of items) {
      const FA = railFrame(it.front, t), FB = railFrame(it.rear, t);
      if (!FA || !FB) continue;
      pA.set(0, it.yMid, it.zEndA).applyQuaternion(FA.quat).add(FA.pos);
      pB.set(0, it.yMid, it.zEndB).applyQuaternion(FB.quat).add(FB.pos);
      qA.copy(FA.quat);
      qB.copy(FB.quat);
      if (it.front.flip) qA.multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, Math.PI));
      if (it.rear.flip) qB.multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, Math.PI));
      for (let k = 0; k < it.rings.length; k++) {
        const u = (k + 0.5) / it.rings.length;
        mid.lerpVectors(pA, pB, u);
        qM.copy(qA).slerp(qB, u);
        it.rings[k].position.copy(mid);
        it.rings[k].quaternion.copy(qM);
      }
      cA.set(0, it.yCoup, it.zEndA).applyQuaternion(FA.quat).add(FA.pos);
      cB.set(0, it.yCoup, it.zEndB).applyQuaternion(FB.quat).add(FB.pos);
      const len = Math.max(0.2, cA.distanceTo(cB));
      it.bar.position.lerpVectors(cA, cB, 0.5);
      it.bar.scale.set(1, 1, len);
      it.bar.lookAt(cB);
    }
  };

  return { group, apply, count: items.length };
}
