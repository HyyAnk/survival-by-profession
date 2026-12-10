// H3: what two-wheeler stunts leave in the world (wave 6c-2 pass 2) — read from the vehicles' `stunts` (motion-bike.js):
//   - a jump's kicker ramp (`ramp`): a plywood wedge whose lip is where the rear tyre leaves;
//   - tyre marks: the rear tyre's black streak through a skid, a short one at a jump's landing and under a stoppie's front;
//   - scrape marks: the two grey scratches (bar end, peg) a crashed bike draws as it slides on its side;
//   - stuntDust(): the dust kicked up (skid, landing, crash) and the sparks of the slide, for fx-scene.js's particle pools.
// The marks grow with t (a ribbon whose draw range follows the clock): pure functions of t, seekable.
import * as THREE from "../vendor/three.module.js";
import { vehicleAt, vehicleScale, vehiclePlainAt } from "./motion-vehicle.js";
import { vehicleGeo } from "./vehicle-geo.js";
import { crashOf, rampOf } from "./motion-bike.js";

const MARK_Y = 0.012; // (above the ground plane: never coplanar)
const list = (v) => (Array.isArray(v && v.stunts) ? v.stunts : []);

function wheelZ(spec) {
  const g = vehicleGeo(spec), J = (g && g.joints) || {}, sc = vehicleScale(spec);
  return { zf: (J.wheel_f ? J.wheel_f.pivot[2] : 0.7) * sc, zr: (J.wheel_r ? J.wheel_r.pivot[2] : -0.7) * sc, sc };
}
// a world point of the vehicle at t from a local (x, z) on the ground plane
function groundPoint(spec, t, lx, lz) {
  const p = vehicleAt(spec, t), c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return [p.x + lx * c + lz * s, p.z - lx * s + lz * c];
}

/** The marks as tracks: [{ kind: "tyre" | "scrape", w, pts: [[t, x, z], …] }]. */
export function stuntMarks(spec) {
  const out = [];
  if (!list(spec).length) return out;
  const { zf, zr } = wheelZ(spec);
  const trace = (t0, t1, lx, lz, kind, w) => {
    const pts = [];
    for (let t = t0; t <= t1 + 1e-6; t += 1 / 60) pts.push([t, ...groundPoint(spec, t, lx, lz)]);
    if (pts.length > 1) out.push({ kind, w, pts });
  };
  for (const s of list(spec)) {
    if (s.kind === "skid") trace(s.t0 + 0.05, s.t1, 0, zr, "tyre", 0.1);
    else if (s.kind === "stoppie") trace(s.t0, Math.min(s.t1, s.t0 + 0.45), 0, zf, "tyre", 0.09);
    else if (s.kind === "jump") trace(s.t1, s.t1 + 0.3, 0, zr, "tyre", 0.1);
    else if (s.kind === "crash") {
      // (on its side from about 0.4 s: the bar end and the peg on the side it lies on scratch the ground until it stops)
      const side = s.side === "right" ? -1 : 1, p0 = vehicleAt(spec, s.t), mu = s.mu ?? 0.9;
      const stop = s.t + Math.max(0.5, p0.speed) / (mu * 9.81);
      trace(s.t + 0.4, stop, side * 0.36, zf * 0.78, "scrape", 0.05);
      trace(s.t + 0.45, stop, side * 0.3, -0.05, "scrape", 0.05);
    }
  }
  return out;
}

/** The dust and sparks: [{ kind: "dust" | "spark", t, x, z, dir: [dx, dz], speed, power }]. */
export function stuntDust(vehicles) {
  const out = [];
  for (const spec of vehicles || []) {
    if (!list(spec).length) continue;
    let zz;
    try { zz = wheelZ(spec); } catch { continue; }
    const { zf, zr } = zz;
    const at = (t, lx, lz) => groundPoint(spec, t, lx, lz);
    const fwd = (t) => { const p = vehicleAt(spec, t); return [Math.sin(p.yaw), Math.cos(p.yaw), p.speed]; };
    for (const s of list(spec)) {
      if (s.kind === "skid") {
        for (let t = s.t0 + 0.05; t < s.t1; t += 0.05) {
          const [x, z] = at(t, 0, zr), [dx, dz, v] = fwd(t);
          out.push({ kind: "dust", t, x, z, dir: [dx, dz], speed: v, power: 0.6 + 0.4 * Math.min(1, v / 6) });
        }
      } else if (s.kind === "jump") {
        for (const lz of [zr, zf]) { const [x, z] = at(s.t1, 0, lz), [dx, dz, v] = fwd(s.t1); out.push({ kind: "dust", t: s.t1, x, z, dir: [dx, dz], speed: v, power: 1.2, n: 10 }); }
        if (s.ramp) { const [x, z] = at(s.t0, 0, zr), [dx, dz, v] = fwd(s.t0); out.push({ kind: "dust", t: s.t0, x, z, dir: [dx, dz], speed: v, power: 0.6, n: 4 }); }
      } else if (s.kind === "stoppie") {
        const [x, z] = at(s.t0 + 0.1, 0, zf), [dx, dz, v] = fwd(s.t0); out.push({ kind: "dust", t: s.t0 + 0.1, x, z, dir: [dx, dz], speed: v, power: 0.6, n: 5 });
      } else if (s.kind === "crash") {
        const side = s.side === "right" ? -1 : 1, p0 = vehicleAt(spec, s.t), stop = s.t + Math.max(0.5, p0.speed) / ((s.mu ?? 0.9) * 9.81);
        { const [x, z] = at(s.t + 0.4, side * 0.3, 0); out.push({ kind: "dust", t: s.t + 0.4, x, z, dir: [0, 0], speed: 0, power: 1.6, n: 14 }); }
        for (let t = s.t + 0.42; t < stop; t += 0.04) {
          const [x, z] = at(t, side * 0.36, zf * 0.78), [dx, dz, v] = fwd(t);
          out.push({ kind: "spark", t, x, z, dir: [dx, dz], speed: v, power: Math.max(0.5, Math.min(1, v / 4)), n: 6 });
          if ((Math.round((t - s.t) / 0.04) & 1) === 0) out.push({ kind: "dust", t, x, z, dir: [dx, dz], speed: v, power: 0.7, n: 2 });
        }
      }
    }
  }
  return out;
}

function ribbon(track, mat) {
  const n = track.pts.length, pos = new Float32Array(n * 2 * 3), idx = [];
  for (let i = 0; i < n; i++) {
    const a = track.pts[Math.max(0, i - 1)], b = track.pts[Math.min(n - 1, i + 1)];
    let dx = b[1] - a[1], dz = b[2] - a[2];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    // (tapered at both ends, a little uneven along: a mark, not a rod)
    const [, x, z] = track.pts[i], hw = (track.w / 2) * Math.min(1, (i + 1) / 8, (n - i) / 8) * (0.8 + 0.2 * Math.sin(i * 1.7) * Math.sin(i * 0.53));
    pos.set([x - dz * hw, MARK_Y, z + dx * hw, x + dz * hw, MARK_Y, z - dx * hw], i * 6);
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 1;
  m.frustumCulled = false;
  return m;
}

function rampMesh(R, mat, matSide) {
  const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw), rx = Math.cos(R.yaw), rz = -Math.sin(R.yaw), hw = R.w / 2;
  const foot = [R.lipX - fx * R.len, R.lipZ - fz * R.len];
  const P = (b, side, y) => new THREE.Vector3(b[0] + rx * hw * side, y, b[1] + rz * hw * side);
  const fl = P(foot, 1, 0), fr = P(foot, -1, 0), ll = P([R.lipX, R.lipZ], 1, R.h), lr = P([R.lipX, R.lipZ], -1, R.h);
  const bl = P([R.lipX, R.lipZ], 1, 0), br = P([R.lipX, R.lipZ], -1, 0);
  const tri = (...v) => v.flatMap((p) => [p.x, p.y, p.z]);
  const top = new THREE.BufferGeometry();
  top.setAttribute("position", new THREE.Float32BufferAttribute(tri(fl, ll, lr, fl, lr, fr), 3));
  const sides = new THREE.BufferGeometry();
  sides.setAttribute("position", new THREE.Float32BufferAttribute(tri(fl, bl, ll, fr, lr, br, bl, br, lr, bl, lr, ll), 3));
  for (const g of [top, sides]) g.computeVertexNormals();
  const grp = new THREE.Group();
  for (const [g, m] of [[top, mat], [sides, matSide]]) {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
  }
  return grp;
}

/** The scene part: { group, apply(t) } — or null when no vehicle has stunts. */
export function createBikeDecor(vehicles, noInk = null) {
  const specs = (vehicles || []).filter((v) => list(v).length);
  if (!specs.length) return null;
  const group = new THREE.Group();
  group.name = "bike-decor";
  const tyre = new THREE.MeshBasicMaterial({ color: 0x0d0d0f, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide });
  const scrape = new THREE.MeshBasicMaterial({ color: 0x8f8b84, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const ply = new THREE.MeshStandardMaterial({ color: 0x9a774c, roughness: 0.85, side: THREE.DoubleSide });
  const plySide = new THREE.MeshStandardMaterial({ color: 0x6e5235, roughness: 0.9, side: THREE.DoubleSide });
  const marks = [];
  for (const spec of specs) {
    for (const tr of stuntMarks(spec)) {
      const m = ribbon(tr, tr.kind === "scrape" ? scrape : tyre);
      group.add(m);
      if (noInk) noInk.push(m);
      marks.push({ m, ts: tr.pts.map((p) => p[0]) });
    }
    for (const s of list(spec)) {
      if (s.kind !== "jump" || !s.ramp) continue;
      const R = rampOf(spec, s, (tt) => vehiclePlainAt(spec, tt), vehicleScale(spec));
      group.add(rampMesh(R, ply, plySide));
    }
  }
  return {
    group,
    apply(t) {
      for (const { m, ts } of marks) {
        let k = 0;
        while (k < ts.length && ts[k] <= t) k++;
        m.visible = k > 1;
        m.geometry.setDrawRange(0, Math.max(0, k - 1) * 6);
      }
    },
  };
}
