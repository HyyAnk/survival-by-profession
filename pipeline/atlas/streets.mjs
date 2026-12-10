// World Atlas v2 (trial) — street network generator.
// Roads first: a tensor field per city (district patterns + coast + fixed roads + noise), streamlines traced
// for arterials then local streets, dead ends joined; then the planar graph, blocks (its faces) and lots.
// Coordinates in world km (x east, y south). Pure Node, deterministic from the street plan's seed.
import { pip, area, centroid, bbox, distLine, distPolyEdge, mulberry32, hash32 } from './lib.mjs';

export const CLASS = {
  freeway: { w: 0.034, rank: 5 },
  arterial: { w: 0.022, rank: 4 },
  drive: { w: 0.018, rank: 3 },
  local: { w: 0.013, rank: 2 },
  lane: { w: 0.009, rank: 1 },
  rail: { w: 0.016, rank: 0 },
};
const D2R = Math.PI / 180;
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];

// ---------- small geometry helpers ----------
export function signedArea(poly) {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += (poly[j][0] - poly[i][0]) * (poly[j][1] + poly[i][1]);
  return s / 2;
}
export function chaikin(line, iters = 2, closed = false) {
  let pts = line;
  for (let k = 0; k < iters; k++) {
    const out = [];
    const n = pts.length;
    if (!closed) out.push(pts[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) out.push(pts[n - 1]);
    pts = out;
  }
  return pts;
}
export function resample(line, step, closed = false) {
  const pts = closed ? [...line, line[0]] : line;
  const out = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = hyp(b[0] - a[0], b[1] - a[1]);
    let t = step - carry;
    while (t <= L) { out.push([a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]); t += step; }
    carry = L - (t - step);
  }
  if (!closed) out.push(pts[pts.length - 1]);
  else out.pop();
  return out;
}
/** Inset a closed polygon by d (positive = inward), per-vertex normals; good enough for smooth coasts. */
function insetSmooth(poly, d) {
  const n = poly.length, sa = signedArea(poly) > 0 ? 1 : -1;
  return poly.map((p, i) => {
    const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const L = hyp(tx, ty) || 1; tx /= L; ty /= L;
    // inward normal: for signedArea>0 (our formula) the interior lies to the left of travel in screen coords
    const nx = -ty * sa, ny = tx * sa;
    return [p[0] + nx * d, p[1] + ny * d];
  });
}
function rdp(line, eps) {
  if (line.length < 3) return line;
  const keep = new Uint8Array(line.length); keep[0] = keep[line.length - 1] = 1;
  const stack = [[0, line.length - 1]];
  while (stack.length) {
    const [i0, i1] = stack.pop();
    const a = line[i0], b = line[i1];
    let dm = -1, im = -1;
    for (let i = i0 + 1; i < i1; i++) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
      let t = L ? ((line[i][0] - a[0]) * dx + (line[i][1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
      const d = hyp(line[i][0] - a[0] - t * dx, line[i][1] - a[1] - t * dy);
      if (d > dm) { dm = d; im = i; }
    }
    if (dm > eps) { keep[im] = 1; stack.push([i0, im], [im, i1]); }
  }
  return line.filter((_, i) => keep[i]);
}
function segInter(p, p2, q, q2) {
  const rx = p2[0] - p[0], ry = p2[1] - p[1], sx = q2[0] - q[0], sy = q2[1] - q[1];
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const qpx = q[0] - p[0], qpy = q[1] - p[1];
  const t = (qpx * sy - qpy * sx) / den, u = (qpx * ry - qpy * rx) / den;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return { t, u, p: [p[0] + t * rx, p[1] + t * ry] };
}
function lineLen(l) { let s = 0; for (let i = 1; i < l.length; i++) s += hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; }

// ---------- raster mask (scanline fill) ----------
class Mask {
  constructor(bb, res) {
    this.x0 = bb.x0; this.y0 = bb.y0; this.res = res;
    this.nx = Math.ceil((bb.x1 - bb.x0) / res) + 1; this.ny = Math.ceil((bb.y1 - bb.y0) / res) + 1;
    this.a = new Uint8Array(this.nx * this.ny);
  }
  replace(a, b) { for (let k = 0; k < this.a.length; k++) if (this.a[k] === a) this.a[k] = b; }
  fillPoly(poly, v, onlyIf) {
    const { x0, y0, res, nx, ny } = this;
    const yb = bbox(poly);
    for (let j = Math.max(0, Math.floor((yb.y0 - y0) / res)); j <= Math.min(ny - 1, Math.ceil((yb.y1 - y0) / res)); j++) {
      const y = y0 + (j + 0.5) * res, xs = [];
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
        const [xi, yi] = poly[i], [xk, yk] = poly[k];
        if ((yi > y) !== (yk > y)) xs.push(xi + ((y - yi) * (xk - xi)) / (yk - yi));
      }
      xs.sort((a, b) => a - b);
      for (let m = 0; m + 1 < xs.length; m += 2) {
        const i0 = Math.max(0, Math.ceil((xs[m] - x0) / res - 0.5)), i1 = Math.min(nx - 1, Math.floor((xs[m + 1] - x0) / res - 0.5));
        for (let i = i0; i <= i1; i++) if (onlyIf === undefined || this.a[j * nx + i] === onlyIf) this.a[j * nx + i] = v;
      }
    }
  }
  fillLine(line, w, v, onlyIf) {
    const { x0, y0, res, nx, ny } = this;
    for (let s = 1; s < line.length; s++) {
      const a = line[s - 1], b = line[s];
      const bb = bbox([a, b]);
      for (let j = Math.max(0, Math.floor((bb.y0 - w - y0) / res)); j <= Math.min(ny - 1, Math.ceil((bb.y1 + w - y0) / res)); j++)
        for (let i = Math.max(0, Math.floor((bb.x0 - w - x0) / res)); i <= Math.min(nx - 1, Math.ceil((bb.x1 + w - x0) / res)); i++) {
          const p = [x0 + (i + 0.5) * res, y0 + (j + 0.5) * res];
          if ((onlyIf === undefined || this.a[j * nx + i] === onlyIf) && distLine(p, [a, b]) <= w) this.a[j * nx + i] = v;
        }
    }
  }
  get(p) {
    const i = Math.floor((p[0] - this.x0) / this.res), j = Math.floor((p[1] - this.y0) / this.res);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) return 0;
    return this.a[j * this.nx + i];
  }
}

// ---------- point hash ----------
class PHash {
  constructor(cell) { this.cell = cell; this.m = new Map(); }
  key(x, y) { return Math.floor(x / this.cell) * 100003 + Math.floor(y / this.cell); }
  add(p, tag) { const k = this.key(p[0], p[1]); let b = this.m.get(k); if (!b) this.m.set(k, (b = [])); b.push([p[0], p[1], tag]); }
  near(p, r, skip) {
    const c = this.cell, i0 = Math.floor((p[0] - r) / c), i1 = Math.floor((p[0] + r) / c), j0 = Math.floor((p[1] - r) / c), j1 = Math.floor((p[1] + r) / c);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const b = this.m.get(i * 100003 + j); if (!b) continue;
      for (const q of b) if (q[2] !== skip && hyp(q[0] - p[0], q[1] - p[1]) < r) return q;
    }
    return null;
  }
  nearest(p, r, accept) {
    const c = this.cell, i0 = Math.floor((p[0] - r) / c), i1 = Math.floor((p[0] + r) / c), j0 = Math.floor((p[1] - r) / c), j1 = Math.floor((p[1] + r) / c);
    let best = null, bd = r;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const b = this.m.get(i * 100003 + j); if (!b) continue;
      for (const q of b) { const d = hyp(q[0] - p[0], q[1] - p[1]); if (d < bd && accept(q)) { bd = d; best = q; } }
    }
    return best;
  }
}

// ---------- value noise ----------
function ihash(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296 * 2 - 1;
}
function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = ihash(i, j, s), b = ihash(i + 1, j, s), c = ihash(i, j + 1, s), d = ihash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const noise2 = (x, y, s) => vnoise(x / 1.6, y / 1.6, s) * 0.7 + vnoise(x / 0.55, y / 0.55, s + 9) * 0.3;

// ---------- the city ----------
export function generateStreets(atlas, city, plan, log = () => {}, extraFoot = []) {
  const t0 = Date.now();
  const rand = mulberry32(hash32('streets:' + city.id + ':' + plan.seed));
  const T = atlas.terrain;
  const mainland = typeof plan.domain !== 'string';
  const land = mainland ? plan.domain.poly : T.land_over_sea.find((l) => l.name === plan.domain).poly;
  // smooth the coast so it reads as a coast, then the drive runs just inside it
  let coast = chaikin(resample(land, 0.35, true), 3, true);
  if (signedArea(coast) < 0) coast = coast.slice().reverse();
  // an inset polygon can fold over itself at sharp capes: cut those little loops out
  const unloop = (poly) => {
    let P = poly.slice();
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 2; j < Math.min(P.length - 1, i + 60); j++) {
        const r = segInter(P[i], P[i + 1], P[j], P[j + 1]);
        if (r) { P = [...P.slice(0, i + 1), r.p, ...P.slice(j + 1)]; break; }
      }
    }
    return P;
  };
  const driveLine = unloop(insetSmooth(coast, plan.drive.inset));
  const streetArea = unloop(insetSmooth(coast, plan.drive.inset + 0.004));
  const bb0 = bbox(coast), bb = { x0: bb0.x0 - 0.3, y0: bb0.y0 - 0.3, x1: bb0.x1 + 0.3, y1: bb0.y1 + 0.3 };

  // districts + params
  const outer = plan.outer;
  const soft = (poly, code) => {
    const r = resample(poly, 0.25, true).map(([x, y]) => {
      const k = hash32('soft:' + city.id) % 997;
      return [x + vnoise(x / 0.9, y / 0.9, k) * 0.34, y + vnoise(x / 0.9, y / 0.9, k + 5) * 0.34];
    });
    return chaikin(r, 2, true);
  };
  const dists = city.districts.map((d) => ({ ...d, rawPoly: d.poly, poly: soft(d.poly, d.code), P: { ...outer, wiggle: 0, ...(plan.districts[d.code] || {}) } }));
  const fixed = plan.roads.map((r) => ({ ...r, line: r.class === 'freeway' ? chaikin(r.line, 3) : r.line }));
  const rail = (plan.rail || []).map((r) => ({ ...r, line: chaikin(r.line, 3) }));

  // obstacles: big named sites — streets stop at them; a ring lane runs round each
  const foot = [
    ...atlas.landmarks.filter((l) => l.city === city.id),
    ...atlas.reserves.filter((r) => r.city === city.id).map((r) => ({ ...r, reserve: true })),
    ...extraFoot.filter((f) => f.city === city.id && !atlas.landmarks.some((l) => l.id === f.id)),
  ].map((f) => {
    const a = (f.angle || 0) * D2R, c = Math.cos(a), s = Math.sin(a);
    const rect = (pad) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
      const x = u * (f.size[0] / 2 + pad), y = v * (f.size[1] / 2 + pad);
      return [f.at[0] + x * c - y * s, f.at[1] + x * s + y * c];
    });
    return { ...f, poly: rect(0), rect };
  }).filter((f) => pip(f.at, coast) || f.poly.some((p) => pip(p, coast)));
  const obstacles = foot.filter((f) => Math.max(...f.size) >= plan.obstacle_min_km && !f.water);

  // ---- masks: 1 street area, 2 obstacle, 3 rail, 4 freeway (locals stop at 2/3/4; arterials at 2)
  const mask = new Mask(bb, 0.006);
  mask.fillPoly(streetArea, 1);
  if (mainland) {
    mask.fillPoly(T.sea, 9, 1);
    for (const l of T.land_over_sea) mask.fillPoly(l.poly, 1, 9);
    mask.replace(9, 0);
    for (const l of T.lakes) mask.fillPoly(l.poly, 0, 1);
  }
  const rivers = T.rivers.filter((r) => r.line.some((p) => p[0] > bb.x0 && p[0] < bb.x1 && p[1] > bb.y0 && p[1] < bb.y1)).map((r) => ({ ...r, line: chaikin(r.line, 2) }));
  for (const r of rivers) mask.fillLine(r.line, r.width / 2, 6, 1);
  for (const r of rail) mask.fillLine(r.line, 0.012, 3);
  for (const r of fixed) if (r.class === 'freeway') mask.fillLine(r.line, 0.022, 4);
  for (const o of obstacles) mask.fillPoly(o.rect(0.016), 2);
  const seams = [];
  for (const d of dists) {
    const ring = resample(d.poly, 0.05, true);
    let cur = [];
    const flush = () => { if (cur.length > 6) seams.push({ id: 'seam-' + d.code, name: null, class: 'arterial', line: rdp(cur, 0.003), seam: d.code }); cur = []; };
    for (const p of [...ring, ring[0]]) {
      const inLand = mask.get(p) === 1 || mask.get(p) >= 3;
      const nearCoast = distLine(p, coast) < 0.35;
      const covered = seams.some((sm) => distLine(p, sm.line) < 0.12);
      if (inLand && !nearCoast && !covered) cur.push(p); else flush();
    }
    flush();
  }
  for (const sm of seams) mask.fillLine(sm.line, 0.008, 5);

  // ---- outer neighbourhoods: land outside the planned districts is split into named neighbourhoods,
  // each with its own street character (angle, curviness, loops), so the suburbs are not one mesh
  const hrand = mulberry32(hash32('hoods:' + city.id + ':' + plan.seed));
  const free = [];
  for (let y = bb.y0; y < bb.y1; y += 0.3) for (let x = bb.x0; x < bb.x1; x += 0.3) {
    const p = [x, y];
    if (mask.get(p) === 1 && !dists.some((d) => pip(p, d.poly) || distPolyEdge(p, d.poly) < 0.6) && distLine(p, coast) > 0.5) free.push(p);
  }
  const hoods = [];
  const spacing = outer.hood_km || 3.2;
  if (free.length) {
    // farthest-point sampling from the districts outwards
    const dmin = free.map((p) => Math.min(...dists.map((d) => distPolyEdge(p, d.poly) + 0.4)));
    while (true) {
      let bi = -1, bd = spacing * 0.75;
      for (let i = 0; i < free.length; i++) if (dmin[i] > bd) { bd = dmin[i]; bi = i; }
      if (bi < 0) break;
      const at = free[bi];
      const kind = hrand();
      const P = {
        ...outer,
        pattern: kind < (outer.rings_share ?? 0.15) ? 'rings' : 'grid',
        centre: at, min_radius: 0.6, radius: 1.2, mix: 0.3,
        angle: Math.round(hrand() * 180),
        noise: Math.round(12 + hrand() * 24), wiggle: Math.round(8 + hrand() * 26),
        along: +(outer.along * (0.85 + hrand() * 0.35)).toFixed(3), across: +(outer.across * (0.85 + hrand() * 0.3)).toFixed(3),
        deadends: +(0.25 + hrand() * 0.35).toFixed(2), run: +(0.4 + hrand() * 0.6).toFixed(2),
      };
      hoods.push({ code: 'N' + String(hoods.length + 1).padStart(2, '0'), at, P });
      for (let i = 0; i < free.length; i++) dmin[i] = Math.min(dmin[i], hyp(free[i][0] - at[0], free[i][1] - at[1]));
    }
  }
  if (!hoods.length) hoods.push({ code: outer.code, at: centroid(coast), P: outer });
  const hoodW = (p) => {
    const ds = hoods.map((h) => hyp(p[0] - h.at[0], p[1] - h.at[1])), m = Math.min(...ds);
    return hoods.map((h, i) => [h, Math.exp(-(((ds[i] - m) / 0.35) ** 2))]).filter(([, w]) => w > 0.01);
  };
  log(`${hoods.length} outer neighbourhoods`);

  // ---- tensor field raster
  const R = 0.04, nx = Math.ceil((bb.x1 - bb.x0) / R) + 1, ny = Math.ceil((bb.y1 - bb.y0) / R) + 1;
  const FA = new Float32Array(nx * ny), FB = new Float32Array(nx * ny);
  const PM = new Float32Array(nx * ny), Pm = new Float32Array(nx * ny), PA = new Float32Array(nx * ny), PD = new Float32Array(nx * ny), PR = new Float32Array(nx * ny);
  const coastSegs = [];
  if (!mainland) for (let i = 0; i < coast.length; i++) coastSegs.push([coast[i], coast[(i + 1) % coast.length]]);
  else {
    const inBB = (q) => q[0] > bb.x0 - 1 && q[0] < bb.x1 + 1 && q[1] > bb.y0 - 1 && q[1] < bb.y1 + 1;
    const ring = (P, closed) => { for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; if (inBB(a) || inBB(b)) coastSegs.push([a, b]); } };
    ring(T.sea, true); for (const l of T.land_over_sea) ring(l.poly, true); for (const l of T.lakes) ring(l.poly, true); for (const r of rivers) ring(r.line, false);
  }
  const fixedSegs = [];
  for (const r of fixed) for (let i = 1; i < r.line.length; i++) fixedSegs.push([r.line[i - 1], r.line[i], r.class === 'freeway' ? 1.6 : 0.9]);
  // a pattern = list of [angle, share]; radial / rings fade into the district's grid beyond `radius`
  const pattern = (P, p) => {
    const g = (P.angle || 0) * D2R;
    if (P.pattern !== 'radial' && P.pattern !== 'rings') return [[g, 1]];
    const r = hyp(p[0] - P.centre[0], p[1] - P.centre[1]);
    const a = Math.atan2(p[1] - P.centre[1], p[0] - P.centre[0]) + (P.pattern === 'rings' ? Math.PI / 2 : 0);
    const t = P.radius ? Math.max(0, Math.min(1, (r - P.radius) / 0.9)) : 0;
    const core = Math.max(0, Math.min(1, (r - (P.min_radius || 0)) / 0.3)); // no tiny circles round the hub
    const mix = P.mix || 0, rad = (1 - t) * (1 - mix) * core;
    return [[a, rad], [g, 1 - rad]];
  };
  const near = (p, segs, rmax) => {
    let best = null, bd = rmax;
    for (const s of segs) {
      const [a, b] = s;
      if (Math.min(a[0], b[0]) - bd > p[0] || Math.max(a[0], b[0]) + bd < p[0] || Math.min(a[1], b[1]) - bd > p[1] || Math.max(a[1], b[1]) + bd < p[1]) continue;
      const d = distLine(p, [a, b]);
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { d: bd, s: best } : null;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = [bb.x0 + i * R, bb.y0 + j * R];
    let A = 0, B = 0, wsum = 0, pm = 0, pmi = 0, pa = 0, pd = 0, amp = 0, pr = 0, wig = 0;
    const add = (ang, w) => { A += Math.cos(2 * ang) * w; B += Math.sin(2 * ang) * w; };
    const blend = (P, w) => { wsum += w; pm += P.across * w; pmi += P.along * w; pa += P.art * w; pd += (P.deadends || 0) * w; amp += (P.noise || 0) * w; pr += (P.run || 2) * w; wig += (P.wiggle || 0) * w; };
    const dw = [];
    for (const d of dists) {
      const inside = pip(p, d.poly);
      const dd = inside ? 0 : distPolyEdge(p, d.poly);
      if (dd > 1.2) continue;
      dw.push([d, Math.exp(-((dd / 0.3) ** 2))]);
    }
    const wmax = dw.reduce((m, [, w]) => Math.max(m, w), 0);
    const wo = 0.12 * (1 - wmax) + 0.002;
    const hw = hoodW(p), hs = hw.reduce((t, [, w]) => t + w, 0);
    for (const [h, w0] of hw) { const w = (wo * w0) / hs; for (const [ang, sh] of pattern(h.P, p)) add(ang, w * sh); blend(h.P, w); }
    for (const [d, w] of dw) { for (const [ang, sh] of pattern(d.P, p)) add(ang, w * sh); blend(d.P, w); }
    const c = near(p, coastSegs, 1.2);
    let wc = 0;
    if (c) {
      wc = 2.2 * Math.exp(-((c.d / 0.35) ** 2));
      add(Math.atan2(c.s[1][1] - c.s[0][1], c.s[1][0] - c.s[0][0]), wc);
    }
    const f = near(p, fixedSegs, 0.9);
    let wf = 0;
    if (f) {
      wf = f.s[2] * Math.exp(-((f.d / 0.28) ** 2)) * (1 - 0.85 * wmax);
      add(Math.atan2(f.s[1][1] - f.s[0][1], f.s[1][0] - f.s[0][0]), wf);
    }
    const k = j * nx + i;
    let th = Math.atan2(B, A) / 2;
    const quiet = Math.max(0, 1 - wc - wf);
    th += ((amp / wsum) * noise2(p[0], p[1], plan.seed) + (wig / wsum) * vnoise(p[0] / 0.22, p[1] / 0.22, plan.seed + 31)) * D2R * quiet;
    FA[k] = Math.cos(2 * th); FB[k] = Math.sin(2 * th);
    PM[k] = pm / wsum; Pm[k] = pmi / wsum; PA[k] = pa / wsum; PD[k] = pd / wsum; PR[k] = pr / wsum;
  }
  const cellOf = (p) => {
    const fx = (p[0] - bb.x0) / R, fy = (p[1] - bb.y0) / R;
    const i = Math.max(0, Math.min(nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(ny - 2, Math.floor(fy)));
    return { i, j, u: fx - i, v: fy - j };
  };
  const theta = (p) => {
    const { i, j, u, v } = cellOf(p), k = j * nx + i;
    const a = FA[k] * (1 - u) * (1 - v) + FA[k + 1] * u * (1 - v) + FA[k + nx] * (1 - u) * v + FA[k + nx + 1] * u * v;
    const b = FB[k] * (1 - u) * (1 - v) + FB[k + 1] * u * (1 - v) + FB[k + nx] * (1 - u) * v + FB[k + nx + 1] * u * v;
    return Math.atan2(b, a) / 2;
  };
  const param = (p, arr) => { const { i, j } = cellOf(p); return arr[j * nx + i]; };
  log(`field ${nx}×${ny} in ${Date.now() - t0} ms`);

  // ---- streamlines
  const fam = [new PHash(0.05), new PHash(0.05)]; // all accepted points per family (arterial + local)
  const famArt = [new PHash(0.1), new PHash(0.1)];
  const all = new PHash(0.05); // every road point (for joining ends)
  const lines = []; // { id, cls, family, pts, ends: [reason, reason] }
  const addLine = (L) => {
    L.id = lines.length; lines.push(L);
    for (const p of resample(L.pts, 0.01)) { all.add(p, L.id); if (L.family >= 0) { fam[L.family].add(p, L.id); if (L.cls !== 'local') famArt[L.family].add(p, L.id); } }
  };
  // fixed roads, drive and obstacle rings go in first
  for (const r of fixed) {
    // a fixed road counts for the family its direction matches at its middle
    const m = r.line[Math.floor(r.line.length / 2)], a = r.line[Math.max(0, Math.floor(r.line.length / 2) - 1)];
    const dirA = Math.atan2(m[1] - a[1], m[0] - a[0]), th = theta(m);
    const family = Math.abs(Math.cos(dirA - th)) >= Math.abs(Math.sin(dirA - th)) ? 0 : 1;
    addLine({ cls: r.class, family: r.class === 'freeway' ? -1 : family, pts: r.line, name: r.name, fixed: r.id });
  }
  if (!mainland) addLine({ cls: 'drive', family: -1, pts: [...driveLine, driveLine[0]], name: plan.drive.name, closed: true });
  else {
    let run = [];
    const flushRun = () => { if (run.length > 1 && lineLen(run) > 0.3) addLine({ cls: 'drive', family: -1, pts: run, name: plan.drive.name }); run = []; };
    for (const p of [...driveLine, driveLine[0]]) { if (mask.get(p) === 1 || mask.get(p) >= 3 && mask.get(p) !== 6) run.push(p); else flushRun(); }
    flushRun();
  }
  for (const r of rivers) for (const side of [1, -1]) {
    const L = resample(r.line, 0.02), off = r.width / 2 + 0.014;
    let run = [];
    const flushBank = () => { if (run.length > 1 && lineLen(run) > 0.3) addLine({ cls: 'drive', family: -1, pts: run, name: `${r.name.replace(/ (River|Creek)$/, '')} Embankment`, bank: r.name }); run = []; };
    for (let i = 0; i < L.length; i++) {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], tl = hyp(b[0] - a[0], b[1] - a[1]) || 1;
      const q = [L[i][0] - (b[1] - a[1]) / tl * off * side, L[i][1] + (b[0] - a[0]) / tl * off * side];
      const m = mask.get(q);
      if (m === 1 || m === 3 || m === 5) run.push(q); else flushBank();
    }
    flushBank();
  }
  for (const sm of seams) addLine({ cls: 'arterial', family: -1, pts: sm.line, seam: sm.seam });
  for (const o of obstacles) { const ring = o.rect(0.008); addLine({ cls: 'lane', family: -1, pts: [...ring, ring[0]], ring: o.id }); }

  const okArt = (p) => { const m = mask.get(p); return m === 1 || m === 3 || m === 4 || m === 5 || m === 6; };
  const okLoc = (p) => mask.get(p) === 1;
  const okArt0 = (p) => { const m = mask.get(p); return m === 1 || m === 3 || m === 4 || m === 5; };
  function trace(seed, family, art) {
    const h = art ? 0.03 : 0.012, maxN = art ? 900 : 650;
    const ok = art ? okArt : okLoc;
    const sepOf = (p) => (art ? param(p, PA) : param(p, family === 0 ? PM : Pm));
    const own = new PHash(0.05);
    const halves = [];
    for (const sgn of [1, -1]) {
      let p = seed, th = theta(p) + (family ? Math.PI / 2 : 0);
      let d = [Math.cos(th) * sgn, Math.sin(th) * sgn];
      const pts = []; let reason = 'len', run = 0;
      const runMax = art ? Infinity : param(seed, PR) * (0.55 + rand() * 0.9);
      for (let n = 0; n < maxN; n++) {
        const dirAt = (q, prev) => {
          const t = theta(q) + (family ? Math.PI / 2 : 0); let v = [Math.cos(t), Math.sin(t)];
          if (v[0] * prev[0] + v[1] * prev[1] < 0) v = [-v[0], -v[1]];
          return v;
        };
        const d1 = dirAt(p, d), mid = [p[0] + d1[0] * h / 2, p[1] + d1[1] * h / 2], d2 = dirAt(mid, d1);
        const q = [p[0] + d2[0] * h, p[1] + d2[1] * h];
        if (!ok(q)) { reason = 'edge'; break; }
        const sep = sepOf(q);
        if ((art ? famArt : fam)[family].near(q, sep * 0.5, -1)) { reason = 'meet'; break; }
        if (!art && famArt[family].near(q, sep * 0.5, -1)) { reason = 'meet'; break; }
        const half = sgn < 0 ? 1 : 0;
        if (n > 25 && own.nearest(q, h * 0.8, (t) => Math.floor(t[2] / 1e6) !== half || t[2] % 1e6 < n - 25)) { reason = 'loop'; break; }
        own.add(q, half * 1e6 + n);
        run += h;
        // a street of this district has run its typical length: end it at the next road it meets (a T-junction)
        if (run > runMax && all.near(q, 0.01, -1)) { pts.push(q); reason = 'cross'; break; }
        pts.push(q); p = q; d = d2;
      }
      halves.push({ pts, reason, dir: d });
    }
    const pts = [...halves[1].pts.reverse(), seed, ...halves[0].pts];
    return { pts, ends: [halves[1].reason, halves[0].reason], endDir: [halves[1].dir, halves[0].dir] };
  }
  function grow(art) {
    const queue = [];
    const sepOf = (p, family) => (art ? param(p, PA) : param(p, family === 0 ? PM : Pm));
    const H = art ? famArt : fam;
    const okSeed = (p, family) => (art ? okArt(p) : okLoc(p)) && !H[family].near(p, sepOf(p, family) * 0.85, -1) && (art || !famArt[family].near(p, sepOf(p, family) * 0.85, -1));
    const accept = (family, seed) => {
      if (!okSeed(seed, family)) return false;
      const t = trace(seed, family, art);
      const minLen = art ? 0.5 : 0.05;
      if (lineLen(t.pts) < minLen) return false;
      addLine({ cls: art ? 'arterial' : 'local', family, pts: t.pts, ends: t.ends, endDir: t.endDir });
      // new seeds: beside this line (same family) and on it (other family)
      const sp = resample(t.pts, art ? 0.3 : 0.05);
      for (let i = 0; i < sp.length; i++) {
        const p = sp[i], q = sp[Math.min(sp.length - 1, i + 1)], r = sp[Math.max(0, i - 1)];
        const tx = q[0] - r[0], ty = q[1] - r[1], L = hyp(tx, ty) || 1;
        const s = sepOf(p, family) * 1.02;
        queue.push([family, [p[0] - (ty / L) * s, p[1] + (tx / L) * s]], [family, [p[0] + (ty / L) * s, p[1] - (tx / L) * s]]);
        if (i % 2 === 0) queue.push([1 - family, p]);
      }
      return true;
    };
    const initial = [];
    if (art) {
      for (const r of fixed) for (const p of resample(r.line, 0.6)) initial.push(p);
      for (const d of dists) initial.push(d.P.centre || centroid(d.poly));
      for (const h of hoods) initial.push(h.at);
    } else {
      for (const L of lines) if (L.cls !== 'local') for (const p of resample(L.pts, 0.15)) initial.push(p);
    }
    for (const p of initial) queue.push([0, p], [1, p]);
    let tries = 0, head = 0;
    while (true) {
      while (head < queue.length) { const [f, p] = queue[head++]; accept(f, p); }
      // fill gaps with random seeds
      let added = false;
      for (let k = 0; k < (art ? 600 : 5000) && !added; k++) {
        const p = [bb.x0 + rand() * (bb.x1 - bb.x0), bb.y0 + rand() * (bb.y1 - bb.y0)];
        const f = rand() < 0.5 ? 0 : 1;
        if (accept(f, p)) added = true;
      }
      if (!added || ++tries > 4000) break;
    }
  }
  grow(true);
  log(`arterials ${lines.filter((l) => l.cls === 'arterial').length} in ${Date.now() - t0} ms`);
  grow(false);
  log(`locals ${lines.filter((l) => l.cls === 'local').length} in ${Date.now() - t0} ms`);

  // ---- join dangling ends (T-junctions), keep some cul-de-sacs where the plan wants them
  for (const L of lines) {
    if (!L.ends) continue;
    for (const e of [0, 1]) {
      const reason = L.ends[e];
      const end = e === 0 ? L.pts[0] : L.pts[L.pts.length - 1];
      const dir = L.endDir[e];
      const sep = L.cls === 'arterial' ? param(end, PA) : Math.max(param(end, PM), param(end, Pm));
      if (reason === 'meet' && L.cls === 'local' && rand() < param(end, PD)) { L.culdesac = (L.culdesac || 0) + 1; continue; }
      if (reason === 'cross' && L.cls === 'local' && rand() < param(end, PD) * 0.7 && L.pts.length > 8) {
        // stop short of the road: a cul-de-sac
        if (e === 0) L.pts.splice(0, 4); else L.pts.splice(L.pts.length - 4, 4);
        L.culdesac = (L.culdesac || 0) + 1; continue;
      }
      if (reason === 'cross') {
        const hit = all.nearest(end, 0.025, (q) => q[2] !== L.id);
        if (hit) { if (e === 0) L.pts.unshift([hit[0], hit[1]]); else L.pts.push([hit[0], hit[1]]); }
        continue;
      }
      const reach = reason === 'edge' ? 0.06 : sep * 1.1;
      const hit = all.nearest(end, reach, (q) => {
        if (q[2] === L.id) return false;
        const vx = q[0] - end[0], vy = q[1] - end[1], d = hyp(vx, vy) || 1;
        return (vx * dir[0] + vy * dir[1]) / d > 0.35;
      });
      if (!hit) continue;
      const tgt = [hit[0], hit[1]];
      if (e === 0) L.pts.unshift(tgt); else L.pts.push(tgt);
    }
  }
  for (const L of lines) if (L.cls === 'local' || L.cls === 'arterial') L.pts = rdp(L.pts, 0.0025);
  log(`joined in ${Date.now() - t0} ms`);

  // ---- planar graph
  const roadsAll = [...lines, ...rail.map((r) => ({ cls: 'rail', family: -1, pts: r.line, id: 'rail', rail: r.id }))];
  const segs = [];
  roadsAll.forEach((L, li) => { for (let i = 1; i < L.pts.length; i++) segs.push({ a: L.pts[i - 1], b: L.pts[i], li, cls: L.cls, cuts: [0, 1] }); });
  const sh = new Map(), C = 0.08;
  segs.forEach((s, si) => {
    const b = bbox([s.a, s.b]);
    for (let i = Math.floor(b.x0 / C); i <= Math.floor(b.x1 / C); i++) for (let j = Math.floor(b.y0 / C); j <= Math.floor(b.y1 / C); j++) {
      const k = i * 100003 + j; let arr = sh.get(k); if (!arr) sh.set(k, (arr = [])); arr.push(si);
    }
  });
  const seen = new Set();
  for (const arr of sh.values()) for (let x = 0; x < arr.length; x++) for (let y = x + 1; y < arr.length; y++) {
    const i = arr[x], j = arr[y]; const key = i < j ? i * 1e7 + j : j * 1e7 + i;
    if (seen.has(key)) continue; seen.add(key);
    const s = segs[i], t = segs[j];
    if (s.li === t.li && Math.abs(i - j) <= 1) continue;
    const r = segInter(s.a, s.b, t.a, t.b);
    if (!r) continue;
    s.cuts.push(r.t); t.cuts.push(r.u);
  }
  const nodes = [], nh = new PHash(0.02), TOL = 0.006;
  const nodeAt = (p) => {
    const q = nh.nearest(p, TOL, () => true);
    if (q) return q[2];
    const id = nodes.length; nodes.push({ p: [p[0], p[1]], adj: new Map() }); nh.add(p, id); return id;
  };
  const edges = new Map(); // "u-v" → { u, v, cls, li }
  for (const s of segs) {
    const cuts = [...new Set(s.cuts.map((t) => Math.round(t * 1e6) / 1e6))].sort((a, b) => a - b);
    let prev = null;
    for (const t of cuts) {
      const p = [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
      const id = nodeAt(p);
      if (prev !== null && prev !== id) {
        const k = prev < id ? `${prev}-${id}` : `${id}-${prev}`;
        const old = edges.get(k);
        if (!old || CLASS[s.cls].rank > CLASS[old.cls].rank) edges.set(k, { u: Math.min(prev, id), v: Math.max(prev, id), cls: s.cls, li: s.li });
      }
      prev = id;
    }
  }
  for (const e of edges.values()) { nodes[e.u].adj.set(e.v, e); nodes[e.v].adj.set(e.u, e); }
  // prune stubs: dangling chains shorter than the plan allows (a cul-de-sac street keeps its tail)
  const delEdge = (e) => { edges.delete(`${e.u}-${e.v}`); nodes[e.u].adj.delete(e.v); nodes[e.v].adj.delete(e.u); };
  const roadDeg = (n) => [...n.adj.values()].filter((e) => e.cls !== 'rail').length;
  let pruned = 0;
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < nodes.length; i++) {
    if (roadDeg(nodes[i]) !== 1) continue;
    const chain = []; let prev = -1, cur = i, len = 0;
    while (true) {
      const nx2 = [...nodes[cur].adj.entries()].filter(([m, e]) => m !== prev && e.cls !== 'rail');
      if (nx2.length !== 1 || (cur !== i && roadDeg(nodes[cur]) !== 2)) break;
      const [m, e] = nx2[0]; chain.push(e); len += hyp(nodes[m].p[0] - nodes[cur].p[0], nodes[m].p[1] - nodes[cur].p[1]);
      prev = cur; cur = m;
      if (len > 0.5) break;
    }
    if (!chain.length) continue;
    const L = roadsAll[chain[0].li];
    const keep = L && L.culdesac && len >= 0.06 && len <= 0.35 && L.cls === 'local';
    if (len < 0.16 && !keep || (L && L.cls === 'arterial' && len < 0.6)) { chain.forEach(delEdge); pruned++; }
  }
  // drop small road pieces that connect to nothing
  const comp = new Int32Array(nodes.length).fill(-1); let dropped = 0;
  for (let i = 0; i < nodes.length; i++) {
    if (comp[i] >= 0 || !nodes[i].adj.size) continue;
    const st = [i], mem = [i]; comp[i] = i; let len = 0;
    while (st.length) { const u = st.pop(); for (const [v, e] of nodes[u].adj) { if (e.cls === 'rail') continue; len += hyp(nodes[v].p[0] - nodes[u].p[0], nodes[v].p[1] - nodes[u].p[1]) / 2; if (comp[v] < 0) { comp[v] = i; st.push(v); mem.push(v); } } }
    if (len < 1.0) { for (const u of mem) for (const [v, e] of [...nodes[u].adj]) if (e.cls !== 'rail') delEdge(e); dropped++; }
  }
  log(`pruned ${pruned} stubs, dropped ${dropped} floating pieces`);
  log(`graph ${nodes.length} nodes ${edges.size} edges in ${Date.now() - t0} ms`);

  // ---- faces (blocks)
  for (const n of nodes) n.order = [...n.adj.keys()].sort((a, b) => Math.atan2(nodes[a].p[1] - n.p[1], nodes[a].p[0] - n.p[0]) - Math.atan2(nodes[b].p[1] - n.p[1], nodes[b].p[0] - n.p[0]));
  const used = new Set();
  const faces = [];
  for (const e of edges.values()) for (const [u0, v0] of [[e.u, e.v], [e.v, e.u]]) {
    if (used.has(u0 * 1e7 + v0)) continue;
    const cyc = []; let u = u0, v = v0, guard = 0;
    while (!used.has(u * 1e7 + v) && guard++ < 20000) {
      used.add(u * 1e7 + v); cyc.push(u);
      const ord = nodes[v].order, idx = ord.indexOf(u);
      const w = ord[(idx - 1 + ord.length) % ord.length];
      u = v; v = w;
    }
    // remove spikes (dead-end streets inside the face)
    const st = [];
    for (const n of cyc) { if (st.length >= 2 && st[st.length - 2] === n) st.pop(); else st.push(n); }
    for (let changed = true; changed && st.length > 2;) {
      changed = true;
      if (st[0] === st[st.length - 1]) st.pop();
      else if (st[1] === st[st.length - 1]) st.shift();
      else if (st[0] === st[st.length - 2]) st.pop();
      else changed = false;
    }
    if (st.length < 3) continue;
    const poly = st.map((n) => nodes[n].p);
    faces.push({ nodes: st, poly, sa: signedArea(poly) });
  }
  const big = faces.reduce((m, f) => (Math.abs(f.sa) > Math.abs(m.sa) ? f : m), faces[0]);
  const inner = Math.sign(big.sa) * -1;
  const blocks = faces.filter((f) => Math.sign(f.sa) === inner && Math.abs(f.sa) > 0.0004);
  log(`blocks ${blocks.length} in ${Date.now() - t0} ms`);

  return { mainland, rivers, hoods, coast, driveLine, lines, rail, fixed, obstacles, foot, nodes, edges, blocks, dists, inner, param: { PM, Pm, PD }, mask };
}

// ---------- blocks → lots ----------
/** Inset a block by each edge's half road width. Edges carry classes; result null when nothing is left. */
export function insetBlock(blk, nodes, inner) {
  const n = blk.nodes.length, P = blk.poly;
  const w = [];
  for (let i = 0; i < n; i++) {
    const a = blk.nodes[i], b = blk.nodes[(i + 1) % n];
    const e = nodes[a].adj.get(b);
    w.push(e ? CLASS[e.cls].w / 2 : 0.006);
  }
  const s = inner; // sign of the interior orientation
  const off = (i) => {
    const a = P[i], b = P[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = hyp(dx, dy) || 1;
    const nxv = (-dy / L) * s, nyv = (dx / L) * s; // inward normal
    return { a: [a[0] + nxv * w[i], a[1] + nyv * w[i]], d: [dx / L, dy / L] };
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    const L1 = off((i - 1 + n) % n), L2 = off(i);
    const den = L1.d[0] * L2.d[1] - L1.d[1] * L2.d[0];
    let p;
    if (Math.abs(den) < 1e-6) p = L2.a;
    else {
      const t = ((L2.a[0] - L1.a[0]) * L2.d[1] - (L2.a[1] - L1.a[1]) * L2.d[0]) / den;
      p = [L1.a[0] + L1.d[0] * t, L1.a[1] + L1.d[1] * t];
      if (hyp(p[0] - P[i][0], p[1] - P[i][1]) > 0.06) p = L2.a;
    }
    out.push(p);
  }
  // flag which edges face a street (not rail)
  const street = [];
  for (let i = 0; i < n; i++) { const e = nodes[blk.nodes[i]].adj.get(blk.nodes[(i + 1) % n]); street.push(!!e && e.cls !== 'rail'); }
  const sa = signedArea(out);
  if (Math.sign(sa) !== inner || Math.abs(sa) < 0.0008) return null;
  return { poly: out, street };
}

function clipHalf(poly, flags, o, nrm, keepPos) {
  // keep the side where dot(p - o, nrm) >= 0 (keepPos) or <= 0; the cut edge gets flag false
  const side = (p) => ((p[0] - o[0]) * nrm[0] + (p[1] - o[1]) * nrm[1]) * (keepPos ? 1 : -1);
  const out = [], fl = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa >= 0) { out.push(a); fl.push(flags[i]); }
    if ((sa >= 0) !== (sb >= 0)) {
      const t = sa / (sa - sb), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      out.push(p); fl.push(sa >= 0 ? false : flags[i]);
    }
  }
  return out.length >= 3 ? { poly: out, flags: fl } : null;
}
function frontage(poly, flags) { let s = 0; for (let i = 0; i < poly.length; i++) if (flags[i]) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += hyp(b[0] - a[0], b[1] - a[1]); } return s; }
function obb(poly) {
  let best = null;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const L = hyp(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of poly) { const u = p[0] * ux + p[1] * uy, v = -p[0] * uy + p[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) best = { A, ux, uy, u0, u1, v0, v1 };
  }
  return best;
}
/** Split a block into lots: recursive cuts across the long side, each child keeps street frontage. */
export function splitLots(block, maxA, rand) {
  const out = [];
  const rec = (poly, flags, depth) => {
    const A = Math.abs(signedArea(poly));
    if (A <= maxA || depth > 7) { out.push({ poly, flags }); return; }
    const b = obb(poly);
    const long = b.u1 - b.u0 >= b.v1 - b.v0;
    const nrm = long ? [b.ux, b.uy] : [-b.uy, b.ux];
    const lo = long ? b.u0 : b.v0, hi = long ? b.u1 : b.v1;
    for (const f of [0.5, 0.42, 0.58]) {
      const t = lo + (hi - lo) * (f + (rand() - 0.5) * 0.12);
      const o = [nrm[0] * t, nrm[1] * t];
      const L = clipHalf(poly, flags, o, nrm, false), Rr = clipHalf(poly, flags, o, nrm, true);
      if (!L || !Rr) continue;
      if (frontage(L.poly, L.flags) < 0.012 || frontage(Rr.poly, Rr.flags) < 0.012) continue;
      if (Math.abs(signedArea(L.poly)) < 0.0012 || Math.abs(signedArea(Rr.poly)) < 0.0012) continue;
      rec(L.poly, L.flags, depth + 1); rec(Rr.poly, Rr.flags, depth + 1); return;
    }
    out.push({ poly, flags });
  };
  rec(block.poly, block.street, 0);
  return out;
}

// ---------- metrics (as in street-network studies of real cities) ----------
export function metrics(nodes, edges, regionTest, km2) {
  const road = (e) => e.cls !== 'rail' && e.cls !== 'freeway';
  const deg = (n) => [...n.adj.values()].filter(road).length;
  const inR = nodes.map((n) => regionTest(n.p));
  let n1 = 0, n3 = 0, n4 = 0, nI = 0;
  nodes.forEach((n, i) => {
    if (!inR[i]) return;
    const d = deg(n);
    if (d === 1) n1++; else if (d === 3) { n3++; nI++; } else if (d >= 4) { n4++; nI++; }
  });
  // street segments between non-degree-2 nodes
  const visited = new Set(); let segN = 0, segL = 0;
  const bins = new Float64Array(36);
  for (const e of edges.values()) {
    if (e.cls === 'rail' || e.cls === 'freeway') continue;
    const a = nodes[e.u].p, b = nodes[e.v].p;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!regionTest(mid)) continue;
    const L = hyp(b[0] - a[0], b[1] - a[1]);
    let ang = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI; // compass-like
    for (const g of [ang, ang + 180]) bins[Math.floor((((g % 360) + 360) % 360 + 5) / 10) % 36] += L;
  }
  for (const e of edges.values()) {
    if (e.cls === 'rail' || e.cls === 'freeway') continue;
    const k = `${e.u}-${e.v}`; if (visited.has(k)) continue;
    // walk the chain through degree-2 nodes
    let len = 0; const chain = [[e.u, e.v]];
    const walk = (from, to) => {
      let prev = from, cur = to;
      while (deg(nodes[cur]) === 2) {
        const nxt = [...nodes[cur].adj.entries()].find(([m, ed]) => m !== prev && road(ed));
        if (!nxt) break;
        const kk = cur < nxt[0] ? `${cur}-${nxt[0]}` : `${nxt[0]}-${cur}`;
        if (visited.has(kk)) break;
        chain.push([cur, nxt[0]]); prev = cur; cur = nxt[0];
      }
    };
    walk(e.u, e.v); walk(e.v, e.u);
    let mid = null;
    for (const [u, v] of chain) {
      const kk = u < v ? `${u}-${v}` : `${v}-${u}`; visited.add(kk);
      len += hyp(nodes[v].p[0] - nodes[u].p[0], nodes[v].p[1] - nodes[u].p[1]);
      mid = mid || nodes[u].p;
    }
    if (!regionTest(mid)) continue;
    segN++; segL += len;
  }
  const tot = bins.reduce((s, v) => s + v, 0);
  let H = 0; for (const v of bins) if (v > 0) { const p = v / tot; H -= p * Math.log(p); }
  const Hmax = Math.log(36), Hg = Math.log(4);
  const phi = 1 - ((H - Hg) / (Hmax - Hg)) ** 2;
  const ends = n1 + n3 + n4;
  return {
    intersections_per_km2: +(nI / km2).toFixed(0),
    segment_m: +((segL / Math.max(1, segN)) * 1000).toFixed(0),
    dead_end_share: +(n1 / Math.max(1, ends)).toFixed(2),
    three_way_share: +(n3 / Math.max(1, ends)).toFixed(2),
    four_way_share: +(n4 / Math.max(1, ends)).toFixed(2),
    orientation_entropy: +H.toFixed(2),
    order_phi: +phi.toFixed(2),
  };
}
