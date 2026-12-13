// W5 block generator — geometry: polygons, a seeded RNG, the street index, and the lot grid (a raster of a lot in its own
// frame, used to find free rectangles and to mark what is taken). Layout metres: x east, z = atlas y; y up.

export const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const centroid = (P) => { const a = area(P); if (Math.abs(a) < 1e-6) return P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); let cx = 0, cz = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], f = p[0] * q[1] - q[0] * p[1]; cx += (p[0] + q[0]) * f; cz += (p[1] + q[1]) * f; } return [cx / (6 * a), cz / (6 * a)]; };
export function inside(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
export const edgeDist = (p, P) => { let d = Infinity; for (let i = 0; i < P.length; i++) d = Math.min(d, segDist(p, P[i], P[(i + 1) % P.length])); return d; };
export function rayDepth(p, dir, P) { let best = Infinity; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], den = dir[0] * ez - dir[1] * ex; if (Math.abs(den) < 1e-9) continue; const t = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den, u = ((a[0] - p[0]) * dir[1] - (a[1] - p[1]) * dir[0]) / den; if (t > 0.05 && u >= 0 && u <= 1) best = Math.min(best, t); } return best; }
export function overlap(A, B, tol = 0.3) { // SAT for convex polygons
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], n = [-(b[1] - a[1]), b[0] - a[0]], L = Math.hypot(...n) || 1;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of A) { const v = (p[0] * n[0] + p[1] * n[1]) / L; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const p of B) { const v = (p[0] * n[0] + p[1] * n[1]) / L; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 <= b0 + tol || b1 <= a0 + tol) return false;
  }
  return true;
}
/** the four corners of a w (along ax) × d (along the left normal of ax) rectangle centred on c */
export const quad = (c, ax, w, d) => { const nx = [-ax[1], ax[0]]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [c[0] + (ax[0] * s * w) / 2 + (nx[0] * t * d) / 2, c[1] + (ax[1] * s * w) / 2 + (nx[1] * t * d) / 2]); };
/** model rotation (deg about +Y) that turns its +Z (street front) to the direction n */
export const rotOf = (n) => (Math.atan2(n[0], n[1]) * 180) / Math.PI;
/** a model's footprint corners from its placement (w along its X, d along its Z) */
export function footprint(at, rot, w, d) {
  const th = (rot * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [at[0] + x * c + z * s, at[1] - x * s + z * c]);
}
export const r2 = (v) => Math.round(v * 100) / 100;

// ---- seeded RNG ----
export function hash32(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = (a) => a[Math.floor(r() * a.length)];
  r.chance = (p) => r() < p;
  r.seed = () => 1 + Math.floor(r() * 99999);
  r.weighted = (pairs) => { const t = pairs.reduce((s, [, w]) => s + w, 0); let u = r() * t; for (const [v, w] of pairs) { u -= w; if (u <= 0) return v; } return pairs[pairs.length - 1][0]; };
  return r;
}

// ---- the baked street polygons (layout.streets: C = carriageway, P = pavement, [tileX, tileZ, flat ring]) ----
export function streetIndex(layout) {
  const S = layout.streets; if (!S) return { inRoad: () => false, onWalk: () => false, onStreet: () => false };
  const tile = S.tile || 80;
  const mk = (list) => {
    const m = new Map();
    for (const [tx, tz, flat, ...holes] of list) {
      const ring = []; for (let i = 0; i < flat.length; i += 2) ring.push([flat[i], flat[i + 1]]);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const cutouts = holes.map(h => Array.from({length: h.length / 2}, (_, i) => [h[2*i], h[2*i+1]]));
      const e = { ring, cutouts, bb: [x0, z0, x1, z1] };
      for (let gx = Math.floor(x0 / tile); gx <= Math.floor(x1 / tile); gx++) for (let gz = Math.floor(z0 / tile); gz <= Math.floor(z1 / tile); gz++) { const k = gx + ',' + gz; if (!m.has(k)) m.set(k, []); m.get(k).push(e); }
      void tx; void tz;
    }
    return (x, z) => { for (const e of m.get(Math.floor(x / tile) + ',' + Math.floor(z / tile)) || []) if (x >= e.bb[0] && x <= e.bb[2] && z >= e.bb[1] && z <= e.bb[3] && inside([x, z], e.ring) && !e.cutouts.some(h => inside([x, z], h))) return true; return false; };
  };
  const inRoad = mk(S.C || []), onWalk = mk(S.P || []);
  const onStreet = (x, z, pad = 0) => {
    if (inRoad(x, z) || onWalk(x, z)) return true;
    if (!pad) return false;
    for (const [dx, dz] of [[pad, 0], [-pad, 0], [0, pad], [0, -pad]]) if (inRoad(x + dx, z + dz) || onWalk(x + dx, z + dz)) return true;
    return false;
  };
  return { inRoad, onWalk, onStreet };
}

// ---- the lot grid ----
// cells of `cell` m in the lot's frame (u along ax, v along the left normal); 0 = free, 1 = not usable, 2 = taken
export class LotGrid {
  constructor(P, ax, cell, usable) {
    this.P = P; this.ax = ax; this.nv = [-ax[1], ax[0]]; this.cell = cell;
    const us = P.map((p) => p[0] * ax[0] + p[1] * ax[1]), vs = P.map((p) => p[0] * this.nv[0] + p[1] * this.nv[1]);
    this.u0 = Math.min(...us); this.v0 = Math.min(...vs);
    this.nu = Math.max(1, Math.ceil((Math.max(...us) - this.u0) / cell)); this.nvv = Math.max(1, Math.ceil((Math.max(...vs) - this.v0) / cell));
    this.g = new Uint8Array(this.nu * this.nvv);
    for (let j = 0; j < this.nvv; j++) for (let i = 0; i < this.nu; i++) { const w = this.center(i, j); this.g[j * this.nu + i] = usable(w[0], w[1]) ? 0 : 1; }
    this.free0 = this.countFree();
  }
  clone() { const o = Object.create(LotGrid.prototype); Object.assign(o, this); o.g = new Uint8Array(this.g); return o; }
  world(u, v) { return [this.ax[0] * u + this.nv[0] * v, this.ax[1] * u + this.nv[1] * v]; }
  center(i, j) { return this.world(this.u0 + (i + 0.5) * this.cell, this.v0 + (j + 0.5) * this.cell); }
  uv(x, z) { return [x * this.ax[0] + z * this.ax[1], x * this.nv[0] + z * this.nv[1]]; }
  at(i, j) { return i < 0 || j < 0 || i >= this.nu || j >= this.nvv ? 1 : this.g[j * this.nu + i]; }
  set(i, j, v) { if (i >= 0 && j >= 0 && i < this.nu && j < this.nvv && this.g[j * this.nu + i] === 0) this.g[j * this.nu + i] = v; }
  countFree() { let n = 0; for (const c of this.g) if (c === 0) n++; return n; }
  /** largest free rectangle (cells): { i0, j0, i1, j1 } inclusive, or null; maxI / maxJ cap its size in cells */
  maxRect({ minI = 1, minJ = 1 } = {}) {
    const H = new Int32Array(this.nu); let best = null, bestA = 0;
    for (let j = 0; j < this.nvv; j++) {
      for (let i = 0; i < this.nu; i++) H[i] = this.g[j * this.nu + i] === 0 ? H[i] + 1 : 0;
      const st = [];
      for (let i = 0; i <= this.nu; i++) {
        const h = i < this.nu ? H[i] : 0; let start = i;
        while (st.length && st[st.length - 1][1] >= h) {
          const [si, sh] = st.pop(), wi = i - si;
          if (sh >= minJ && wi >= minI && sh * wi > bestA) { bestA = sh * wi; best = { i0: si, i1: i - 1, j0: j - sh + 1, j1: j }; }
          start = si;
        }
        st.push([start, h]);
      }
    }
    return best;
  }
  /** a rectangle (cells) → world: centre, w (along ax), d (along nv), corners */
  rect(r) {
    const u0 = this.u0 + r.i0 * this.cell, u1 = this.u0 + (r.i1 + 1) * this.cell, v0 = this.v0 + r.j0 * this.cell, v1 = this.v0 + (r.j1 + 1) * this.cell;
    const c = this.world((u0 + u1) / 2, (v0 + v1) / 2), w = u1 - u0, d = v1 - v0;
    return { c, w, d, u0, u1, v0, v1, q: quad(c, this.ax, w, d) };
  }
  /** sub-rectangle in metres of the frame: u0..u1, v0..v1 → world */
  rectUV(u0, u1, v0, v1) { const c = this.world((u0 + u1) / 2, (v0 + v1) / 2), w = u1 - u0, d = v1 - v0; return { c, w, d, u0, u1, v0, v1, q: quad(c, this.ax, w, d) }; }
  takeRect(r, pad = 0, v = 2) { // r in metres of the frame (u0..u1, v0..v1)
    const i0 = Math.floor((r.u0 - pad - this.u0) / this.cell), i1 = Math.ceil((r.u1 + pad - this.u0) / this.cell) - 1;
    const j0 = Math.floor((r.v0 - pad - this.v0) / this.cell), j1 = Math.ceil((r.v1 + pad - this.v0) / this.cell) - 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.set(i, j, v);
  }
  takeCells(r, v = 2) { for (let j = r.j0; j <= r.j1; j++) for (let i = r.i0; i <= r.i1; i++) this.set(i, j, v); }
  /** mark every cell whose centre lies in the polygon grown by pad */
  takePoly(Q, pad = 0, v = 2) {
    const uv = Q.map((p) => this.uv(p[0], p[1]));
    const i0 = Math.floor((Math.min(...uv.map((p) => p[0])) - pad - this.u0) / this.cell), i1 = Math.ceil((Math.max(...uv.map((p) => p[0])) + pad - this.u0) / this.cell);
    const j0 = Math.floor((Math.min(...uv.map((p) => p[1])) - pad - this.v0) / this.cell), j1 = Math.ceil((Math.max(...uv.map((p) => p[1])) + pad - this.v0) / this.cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (this.at(i, j) !== 0) continue;
      const c = this.center(i, j);
      if (inside(c, Q) || (pad > 0 && edgeDist(c, Q) <= pad)) this.set(i, j, v);
    }
  }
  takeDisc(c, r, v = 2) {
    const [cu, cv] = this.uv(c[0], c[1]);
    for (let j = Math.floor((cv - r - this.v0) / this.cell); j <= Math.ceil((cv + r - this.v0) / this.cell); j++)
      for (let i = Math.floor((cu - r - this.u0) / this.cell); i <= Math.ceil((cu + r - this.u0) / this.cell); i++) {
        const u = this.u0 + (i + 0.5) * this.cell, vv = this.v0 + (j + 0.5) * this.cell;
        if (Math.hypot(u - cu, vv - cv) <= r) this.set(i, j, v);
      }
  }
  cellOf(x, z) { const [u, v] = this.uv(x, z); return [Math.floor((u - this.u0) / this.cell), Math.floor((v - this.v0) / this.cell)]; }
  freeAt(x, z) { const [u, v] = this.uv(x, z); return this.at(Math.floor((u - this.u0) / this.cell), Math.floor((v - this.v0) / this.cell)) === 0; }
  /** is a world polygon entirely on free cells (sampled every cell)? */
  polyFree(Q) {
    const uv = Q.map((p) => this.uv(p[0], p[1]));
    const i0 = Math.floor((Math.min(...uv.map((p) => p[0])) - this.u0) / this.cell), i1 = Math.ceil((Math.max(...uv.map((p) => p[0])) - this.u0) / this.cell);
    const j0 = Math.floor((Math.min(...uv.map((p) => p[1])) - this.v0) / this.cell), j1 = Math.ceil((Math.max(...uv.map((p) => p[1])) - this.v0) / this.cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = this.center(i, j); if (inside(c, Q) && this.at(i, j) !== 0) return false; }
    return true;
  }
  /** no TAKEN cell under the polygon (cells outside the lot or on a street are allowed) */
  polyNoTaken(Q) {
    const uv = Q.map((p) => this.uv(p[0], p[1]));
    const i0 = Math.floor((Math.min(...uv.map((p) => p[0])) - this.u0) / this.cell), i1 = Math.ceil((Math.max(...uv.map((p) => p[0])) - this.u0) / this.cell);
    const j0 = Math.floor((Math.min(...uv.map((p) => p[1])) - this.v0) / this.cell), j1 = Math.ceil((Math.max(...uv.map((p) => p[1])) - this.v0) / this.cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (this.at(i, j) < 2) continue; if (inside(this.center(i, j), Q)) return false; }
    return true;
  }
  freeCells() { const out = []; for (let j = 0; j < this.nvv; j++) for (let i = 0; i < this.nu; i++) if (this.g[j * this.nu + i] === 0) out.push([i, j]); return out; }
}

/** the main axis of a polygon: its longest edge (unit vector) */
export function mainAxis(P) { let ax = [1, 0], bl = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bl) { bl = l; ax = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; } } return ax; }

/** Chaikin smoothing of an open polyline */
export function chaikin(L, n = 2) { let P = L; for (let k = 0; k < n; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; } return P; }
