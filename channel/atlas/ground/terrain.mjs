/**
 * World Atlas terrain (W6, docs/world-ground.md): the height of the region at any point, in METRES above sea level,
 * computed straight from the atlas terrain layers (sea, land over sea, mountains, peaks, hills, marsh, lakes, rivers) —
 * no height-map file: the same few kilobytes of polygons give the same ground in node (maps, layout writer, gates) and
 * in the browser (the H3 city loader).
 *
 * Method after Red Blob Games' mapgen4 (ideas only): land rises with the distance from the coast, the mountain range
 * rises with the distance inside its edge and peaks at the named summits, hills are a gentle dome, the sea floor falls
 * away from the shore; rivers carve a channel whose water level only falls downstream (to the sea or the river they
 * join); a lake is a flat sheet in a basin with dry banks round it. Simplex noise (vendored) adds the slopes' detail —
 * strong in the mountains, a few metres on the plains, almost none in the cities' flat cores.
 *
 *   const T = createTerrain(atlas.terrain, { seed })     atlas units: km, x east, y south (map down)
 *   T.heightAt(x, y)          metres (sea floor < 0)
 *   T.waterAt(x, y)           { kind: "sea" | "river" | "lake", level, name? } when water stands there, else null
 *   T.classAt(x, y)           "sea" | "river" | "lake" | "beach" | "urban" | "marsh" | "farm" | "forest" | "hills" | "rock" | "snow" | "land"
 *   T.rivers / T.lakes        [{ name, width, line, levels }] / [{ name, poly, level }]  (levels in metres, per line vertex)
 *
 * Pure (no three.js). Units in, metres out. Deterministic for a seed.
 */
import { createNoise2D } from "../vendor/simplex-noise.js";

import { earthworks } from './earthworks.mjs';
export const TERRAIN_VERSION = 1;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function inPoly(x, y, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
// distance from (x, y) to segment a-b, and the share along it
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-12;
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2));
  return [Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u), u];
}

/** Segments of a polygon's edge, leaving out edges that run along the region frame (they are not a real coast / edge). */
export function edgeSegs(P, W, H) {
  const out = [], onFrame = (p, q) => (p[0] <= 0 && q[0] <= 0) || (p[0] >= W && q[0] >= W) || (p[1] <= 0 && q[1] <= 0) || (p[1] >= H && q[1] >= H);
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (!onFrame(a, b)) out.push([a, b]); }
  return out;
}
/** Chaikin corner cutting of an open polyline — the same as pipeline/atlas/streets.mjs. */
export function chaikin(line, iters = 2) {
  let pts = line;
  for (let k = 0; k < iters; k++) {
    const out = [pts[0]], n = pts.length;
    for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1]; out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
    out.push(pts[n - 1]); pts = out;
  }
  return pts;
}
const bboxOf = (P, pad = 0) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0 - pad, y0 - pad, x1 + pad, y1 + pad]; };
const inBox = (x, y, b) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];

/** Distance (km) to the nearest of `segs`, through a coarse grid of buckets (fast for many queries). */
export function segIndex(segs, cell = 4) {
  const grid = new Map(), key = (i, j) => i * 100003 + j;
  segs.forEach((s, n) => {
    const [x0, y0, x1, y1] = bboxOf(s);
    for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(y0 / cell); j <= Math.floor(y1 / cell); j++) {
      const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(n);
    }
  });
  return function nearest(x, y, maxR = Infinity) {
    let best = Infinity, bestN = -1, bestU = 0;
    const ci = Math.floor(x / cell), cj = Math.floor(y / cell);
    for (let r = 0; r < 64; r++) {   // grow the ring until the best found is nearer than the ring's inner edge
      if (best < (r - 1) * cell || (r - 1) * cell > maxR) break;
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
        for (const n of grid.get(key(i, j)) || []) { const [d, u] = segDist(x, y, segs[n][0], segs[n][1]); if (d < best) { best = d; bestN = n; bestU = u; } }
      }
    }
    return { d: best, n: bestN, u: bestU };
  };
}

/** The erosion grid from its file (pipeline/atlas/terrain-erode.mjs → erosion.{json,bin}, or a part of a city shade file):
 *  meta { x0, y0, step, nx, ny, scale } + the Int16 bytes → createTerrain's `erosion`. */
export function erosionGrid(meta, bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const data = new Int16Array(u8.byteOffset % 2 ? u8.slice().buffer : u8.buffer, u8.byteOffset % 2 ? 0 : u8.byteOffset, meta.nx * meta.ny);
  return { x0: meta.x0, y0: meta.y0, step: meta.step, nx: meta.nx, ny: meta.ny, scale: meta.scale, id: meta.id ?? null, data };
}
/** The part of an erosion grid inside box [x0, y0, x1, y1] (km), trimmed to where it changes anything; null = nothing there. */
export function erosionCrop(E, box) {
  if (!E) return null;
  let i0 = Math.max(0, Math.floor((box[0] - E.x0) / E.step)), j0 = Math.max(0, Math.floor((box[1] - E.y0) / E.step));
  let i1 = Math.min(E.nx - 1, Math.ceil((box[2] - E.x0) / E.step)), j1 = Math.min(E.ny - 1, Math.ceil((box[3] - E.y0) / E.step));
  let a = Infinity, b = Infinity, c = -1, d = -1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (E.data[j * E.nx + i]) { a = Math.min(a, i); b = Math.min(b, j); c = Math.max(c, i); d = Math.max(d, j); }
  if (c < 0) return null;
  i0 = Math.max(0, a - 1); j0 = Math.max(0, b - 1); i1 = Math.min(E.nx - 1, c + 1); j1 = Math.min(E.ny - 1, d + 1);
  const nx = i1 - i0 + 1, ny = j1 - j0 + 1, data = new Int16Array(nx * ny);
  for (let j = 0; j < ny; j++) data.set(E.data.subarray((j0 + j) * E.nx + i0, (j0 + j) * E.nx + i0 + nx), j * nx);
  return { x0: E.x0 + i0 * E.step, y0: E.y0 + j0 * E.step, step: E.step, nx, ny, scale: E.scale, id: E.id, data };
}

/**
 * @param {object} terr   atlas.terrain (sea, land_over_sea, mountains, peaks, forest, hills, farmland, marsh, lakes, rivers)
 * @param {object} [o]    { seed = 7, W = 160, H = 120 (the region frame, km) }
 */
export function createTerrain(terr, { seed = 7, W = 160, H = 120, urban = [], erosion = null } = {}) {   // urban: city district polygons (km) — classAt says "urban" there
  // erosion (optional, pipeline/atlas/terrain-erode.mjs, docs/world-ground.md "Erosion"): a baked height change on a 50 m grid
  // { x0, y0, step (km), nx, ny, scale (m per unit), data: Int16Array }, already zero in towns, near water and at the summits
  const erodeAt = erosion ? (x, y) => {
    const E = erosion, fx = (x - E.x0) / E.step, fy = (y - E.y0) / E.step;
    if (!(fx >= 0 && fy >= 0 && fx < E.nx - 1 && fy < E.ny - 1)) return 0;
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * E.nx + i, d = E.data;
    return ((d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + E.nx] * (1 - u) + d[k + E.nx + 1] * u) * v) * E.scale;
  } : null;
  const rnd = mulberry(seed * 9973 + 11);
  const nLow = createNoise2D(rnd), nMid = createNoise2D(rnd), nHi = createNoise2D(rnd), nRidge = createNoise2D(rnd), nFine = createNoise2D(rnd);
  const fbm = (n, x, y, oct, f0) => { let s = 0, a = 1, f = f0, t = 0; for (let o = 0; o < oct; o++) { s += a * n(x * f, y * f); t += a; a *= 0.5; f *= 2.03; } return s / t; };

  const sea = terr.sea || [], los = terr.land_over_sea || [];
  const isSea = (x, y) => sea.length > 2 && inPoly(x, y, sea) && !los.some((l) => inPoly(x, y, l.poly));
  const coast = segIndex([...edgeSegs(sea, W, H), ...los.flatMap((l) => edgeSegs(l.poly, W, H))], 10);
  const mountains = terr.mountains?.length > 2 ? terr.mountains : null;
  const mEdge = mountains ? segIndex(edgeSegs(mountains, W, H), 8) : null;
  const hills = (terr.hills || []).map((h) => ({ ...h, edge: segIndex(edgeSegs(h.poly, W, H), 2), box: bboxOf(h.poly) }));
  const marsh = (terr.marsh || []).map((m) => ({ ...m, edge: segIndex(edgeSegs(m.poly, W, H), 2), box: bboxOf(m.poly, 0.9) }));
  const farms = (terr.farmland || []).map((f) => ({ ...f, box: bboxOf(f.poly), edge: segIndex(edgeSegs(f.poly, W, H), 4) }));
  const forests = (terr.forest || []).map((f) => ({ ...f, box: bboxOf(f.poly) }));
  const peaks = terr.peaks || [];
  const urbanP = (urban || []).map((poly) => ({ poly, box: bboxOf(poly) }));

  // ---------- the land before rivers and lakes ----------
  function coastDist(x, y) { const s = isSea(x, y); const d = Math.min(80, coast(x, y, 80).d); return s ? -d : d; }   // km, + on land (capped at 80)
  function baseHeight(x, y) {
    const D = coastDist(x, y);
    if (D < 0) {   // the sea floor: a short steep step off the shore, then a slow fall to ~35 m
      const s = -D;
      return 1.2 - 4 * smooth(0, 0.06, s) - 30 * (1 - Math.exp(-s / 3)) + 2.5 * fbm(nMid, x, y, 2, 0.35) * smooth(0.1, 1, s);
    }
    const inland = smooth(0, 1.5, D);
    let h = 1.2 + 18 * (1 - Math.exp(-D / 8)) + 0.8 * D + 9 * nLow(x / 7, y / 7) * inland + 2.5 * fbm(nMid, x, y, 2, 0.9) * inland;
    if (mountains && !inPoly(x, y, mountains)) {   // foothills: the land climbs toward the range
      const dOut = mEdge(x, y, 25).d;
      h += 160 * (1 - smooth(0, 22, dOut)) ** 1.6 * (0.8 + 0.2 * nMid(x / 5, y / 5));
    }
    // rolling land: the higher the ground, the more it rolls (a foothill town has streets that climb; the coast stays flat)
    h += 28 * smooth(45, 220, h) * fbm(nLow, x + 31.7, y - 12.3, 3, 0.55);
    for (const hl of hills) {
      if (!inBox(x, y, hl.box) || !inPoly(x, y, hl.poly)) continue;
      const d = hl.edge(x, y, 8).d;
      h += (150 + 60 * nMid(x / 3, y / 3)) * smooth(0, 4, d) + 25 * fbm(nHi, x, y, 3, 0.8) * smooth(0, 1.5, d);
    }
    if (mountains && inPoly(x, y, mountains)) {
      const d = mEdge(x, y, 20).d;
      const ridge = 1 - Math.abs(fbm(nRidge, x, y, 4, 0.22));   // 0..1, sharp crests
      h += 220 * smooth(0, 2.5, d) + 1350 * smooth(1, 14, d) * (0.45 + 0.55 * ridge) + 120 * fbm(nHi, x, y, 4, 0.9) * smooth(0, 3, d);
    }
    for (const p of peaks) {
      const d = Math.hypot(x - p.at[0], y - p.at[1]);
      if (d < 10) { const k = Math.exp(-(d * d) / 9); h = mix(h, Math.max(h, p.m - 40 * (1 - k)), k); }   // a bell into the range: the summit reaches its height
    }
    for (const m of marsh) if (inBox(x, y, m.box)) {
      const inside = inPoly(x, y, m.poly), d = m.edge(x, y, 2).d;
      const k = inside ? 1 : 1 - smooth(0, 0.8, d);   // the flats, and a soft rise out of them
      if (k > 0) h = mix(h, 1.1 + 0.5 * nFine(x * 3, y * 3), k);
    }
    for (const f of farms) if (inBox(x, y, f.box) && inPoly(x, y, f.poly)) { h = mix(h, h * 0.92 + 1, 0.5 * smooth(0, 1, f.edge(x, y, 1).d)); break; }   // flatter fields, eased in from the edge
    return Math.max(h, 0.4 + 0.8 * smooth(0, 0.08, D));   // land stays above the sea at its edge
  }

  // ---------- rivers: a level that only falls downstream ----------
  // the course is smoothed exactly as the street planner smooths it (pipeline/atlas/streets.mjs chaikin × 2), so the water
  // meets the lots and embankment roads it planned
  const rivers = (terr.rivers || []).map((r) => ({ name: r.name, width: r.width, outlet_m: r.outlet_m, line: chaikin(r.line, 2) }));
  // a river that ends on another river's course is its tributary: do the main river first
  const endsOn = (r) => rivers.find((o) => o !== r && o.line.some((p) => Math.hypot(p[0] - r.line.at(-1)[0], p[1] - r.line.at(-1)[1]) < 0.6));
  const order = [...rivers].sort((a, b) => (endsOn(a) ? 1 : 0) - (endsOn(b) ? 1 : 0));
  for (const r of order) {
    const L = r.line, lv = [];
    const main = endsOn(r);
    for (let i = 0; i < L.length; i++) {
      const [x, y] = L[i];
      // the banks along the course (a few samples across the bed) set how high the water may stand
      let bank = Infinity;
      for (const [ox, oy] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) bank = Math.min(bank, baseHeight(x + ox, y + oy));
      const want = isSea(x, y) ? 0 : Math.max(0.3, bank - 2.5);
      const step = i ? Math.hypot(x - L[i - 1][0], y - L[i - 1][1]) : 0;
      lv.push(i ? Math.min(want, lv[i - 1] - 0.15 * step) : Math.min(want, r.outlet_m ?? Infinity));
    }
    if (main) {   // the mouth stands at the main river's level there
      const m = riverNear(main, ...L.at(-1));
      const end = m ? m.level : 0.3;
      for (let i = 0; i < lv.length; i++) lv[i] = Math.max(lv[i], end);
      lv[lv.length - 1] = end;
    } else if (isSea(...L.at(-1)) || coastDist(...L.at(-1)) < 0.5) lv[lv.length - 1] = 0;
    for (let i = lv.length - 2; i >= 0; i--) lv[i] = Math.max(lv[i], lv[i + 1]);   // never rises downstream
    r.levels = lv.map((v) => +v.toFixed(2));
    r.segs = L.slice(0, -1).map((a, i) => [a, L[i + 1]]);
    r.find = segIndex(r.segs, 2);
    r.depth = Math.min(4, 1 + r.width * 10);   // a 300 m river ~ 4 m deep, a creek ~ 2 m
    r.valley = Math.max(0.35, r.width * 2.5);  // km each side over which the land eases down to the banks
  }
  function riverNear(r, x, y) {
    if (!r.find) return null;
    const maxR = r.width / 2 + r.valley + 0.1;
    const { d, n, u } = r.find(x, y, maxR);
    if (n < 0 || d > maxR) return null;   // the index may hand back a farther segment: out of the valley = no river
    return { d, level: mix(r.levels[n], r.levels[n + 1], u), r };
  }

  // ---------- lakes: a flat sheet with dry banks ----------
  const lakes = (terr.lakes || []).map((l) => {
    const edge = segIndex(edgeSegs(l.poly, W, H), 2);
    const level = l.pool_m ?? Math.max(0.5, Math.min(...l.poly.map(([x, y]) => baseHeight(x, y))) - 1.5);
    return { name: l.name, poly: l.poly, pool_m: l.pool_m, level: +level.toFixed(2), edge, box: bboxOf(l.poly, 0.6) };
  });

  const STEP = 0.05, cache = new Map();
  const node = (i, j) => { const k = i * 1048576 + j; let v = cache.get(k); if (v === undefined) { v = baseHeight(i * STEP, j * STEP); cache.set(k, v); } return v; };
  function baseAt(x, y) {
    const fx = x / STEP, fy = y / STEP, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    if (u < 1e-9 && v < 1e-9) return node(i, j);
    return mix(mix(node(i, j), node(i + 1, j), u), mix(node(i, j + 1), node(i + 1, j + 1), u), v);
  }

  // urban water edges are quays (owner 2026-12-09 "kè, bến, cầu thật"): inside a city district the land stops at a
  // vertical wall QUAY m over the water and the bed drops at once; elsewhere the shore is a natural slope / beach
  const QUAY = 1.8;
  const isUrban = (x, y) => urbanP.some((u) => inBox(x, y, u.box) && inPoly(x, y, u.poly));
  // a street plan's land stops short of its rivers / coast (Aldercrest: ~150 m back from the Greywater), so a water edge is
  // a city quay when city land lies within 200 m of it
  const RING = [...Array(8)].map((_, i) => [0.2 * Math.cos((i * Math.PI) / 4), 0.2 * Math.sin((i * Math.PI) / 4)]);
  const urbanNear = (x, y) => isUrban(x, y) || RING.some(([dx, dy]) => isUrban(x + dx, y + dy));

  const grade = terr.earthworks && earthworks(terr.earthworks);
  function heightAt(x, y) {
    let h = baseAt(x, y);
    // the last few metres of detail first (strong on slopes, a whisper on the flat), so the shapes below stay exact
    h += (0.35 + 6 * Math.min(1, Math.max(0, (h - 40) / 400))) * nFine(x * 2.2, y * 2.2);
    if (erodeAt) h += erodeAt(x, y);   // gullies and fans (zero near water and towns: the carving below stays exact)
    let urb = null, wet = false, rim = -Infinity; const urban = () => (urb ??= urbanNear(x, y));
    for (const lk of lakes) if ((!grade || !wet) && inBox(x, y, lk.box)) {
      const inside = inPoly(x, y, lk.poly), d = lk.edge(x, y, 0.6).d;
      if (inside) { h = lk.level - 1.5 - 16 * smooth(0, 0.5, d); wet = true; }
      else {
        const bank = mix(Math.max(lk.level + 0.6, Math.min(h, lk.level + 2)), Math.max(h, lk.level + 0.6), smooth(0.03, 0.5, d));
        if (lk.pool_m != null && d < 0.16) rim = lk.level + 0.6 - 9 * smooth(0.10, 0.16, d);
        h = lk.pool_m == null ? bank : mix(bank, h, smooth(0.15, 0.59, d));
      }
    }
    for (const r of rivers) {
      if (r.outlet_m != null && wet) continue;
      const q = riverNear(r, x, y);
      if (!q) continue;
      const hw = r.width / 2, d = q.d;
      if (d < hw) {   // the bed: the water's edge is exactly the river's width (a quay drops at once)
        const deep = r.depth * (1 - (d / hw) ** 2);
        h = Math.min(h, q.level - (urban() ? Math.max(2.5, deep) : deep) - 0.05); wet = true;
      } else if (urban()) {
        const top = q.level + QUAY;
        h = mix(top, Math.max(h, top), smooth(hw + 0.03, hw + r.valley, d));
      } else {
        const bank = q.level + 1.2 * smooth(hw, hw + 0.025, d);
        h = Math.max(rim, mix(bank, Math.max(h, bank), smooth(hw + 0.025, hw + r.valley, d)));
      }
    }
    // the coast, exactly on the atlas polygon (the 50 m lattice alone would smear it): land ≥ 0.5 m at its edge (a quay:
    // QUAY m), the sea floor under the water from the first metre (a quay: 4 m deep at once)
    const c = coast(x, y, 0.12);
    if (c.d < 0.12) {
      if (!isSea(x, y)) {
        const top = urban() ? QUAY : 0.5 + 0.7 * smooth(0, 0.06, c.d);
        h = urban() ? mix(top, Math.max(h, top), smooth(0.03, 0.12, c.d)) : Math.max(h, top);
      } else {   // under water: a quay's foot if city land is within 130 m (the water itself is never "urban")
        h = Math.min(h, urban() ? -4 : -0.4 - 3 * smooth(0, 0.05, c.d));
      }
    }
    if (h < 0.4 && !wet && !isSea(x, y)) h = 0.4;   // inland low ground (the marshes) stays dry land
    return grade && !wet ? grade(x, y, h) : h;
  }

  /** The water's edges near (x, y) within r km: [{ kind, level, line: [[x, y]…], quay }] — coast and lake edges as
   *  polygon pieces, river banks as the course offset by half its width (km). For walls and shore detail. */
  function shoreLines(x0, y0, x1, y1) {
    const out = [], inB = (p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
    const runs = (pts, closed, meta) => {
      const P = closed ? [...pts, pts[0]] : pts;
      let cur = [];
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1];
        if (inB(a) || inB(b) || segDist((x0 + x1) / 2, (y0 + y1) / 2, a, b)[0] < Math.hypot(x1 - x0, y1 - y0) / 2) { if (!cur.length) cur.push(a); cur.push(b); }
        else if (cur.length) { out.push({ ...meta, line: cur }); cur = []; }
      }
      if (cur.length) out.push({ ...meta, line: cur });
    };
    for (const pg of [sea, ...los.map((l) => l.poly)]) {
      if (pg.length < 3) continue;
      const segs = edgeSegs(pg, W, H);   // frame edges are not a coast
      for (const [a, b] of segs) runs([a, b], false, { kind: "sea", level: 0 });
    }
    for (const lk of lakes) runs(lk.poly, true, { kind: "lake", level: lk.level });
    for (const r of rivers) for (const side of [1, -1]) {
      // the bank = the course offset by half the width, on a course split every 20 m and mitred at each bend (an
      // averaged normal alone puts the bank inside the water on the outside of a bend: metres on a 300 m river)
      const L = [], lv = [], hw = r.width / 2, pts = [];
      for (let i = 0; i < r.line.length - 1; i++) {
        const a = r.line[i], b = r.line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02));
        for (let k = 0; k < n; k++) { L.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); lv.push(r.levels[i] + ((r.levels[i + 1] - r.levels[i]) * k) / n); }
      }
      L.push(r.line[r.line.length - 1]); lv.push(r.levels[r.levels.length - 1]);
      for (let i = 0; i < L.length; i++) {
        const a = L[Math.max(0, i - 1)], c = L[i], b = L[Math.min(L.length - 1, i + 1)];
        const ux = c[0] - a[0], uy = c[1] - a[1], ul = Math.hypot(ux, uy) || 1, vx = b[0] - c[0], vy = b[1] - c[1], vl = Math.hypot(vx, vy) || 1;
        let dx = ux / ul + vx / vl, dy = uy / ul + vy / vl; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const cosH = i > 0 && i < L.length - 1 ? Math.max(0.5, (ux * dx + uy * dy) / ul) : 1;   // cos of half the bend
        const k = (hw / cosH) * side;
        pts.push([c[0] - dy * k, c[1] + dx * k]);
      }
      runs(pts, false, { kind: "river", level: null, name: r.name, levels: lv });
    }
    return out;
  }

  function waterAt(x, y) {
    for (const r of rivers) { const q = riverNear(r, x, y); if (q && q.d < r.width / 2) return { kind: "river", level: q.level, name: r.name }; }
    for (const lk of lakes) if (inBox(x, y, lk.box) && inPoly(x, y, lk.poly)) return { kind: "lake", level: lk.level, name: lk.name };
    if (isSea(x, y)) return { kind: "sea", level: 0 };
    return heightAt(x, y) < 0 ? { kind: "sea", level: 0 } : null;
  }

  function classAt(x, y, h = heightAt(x, y)) {
    const w = waterAt(x, y);
    if (w && h < w.level) return w.kind;
    if (h > 1900 + 150 * nLow(x / 4, y / 4)) return "snow";
    if (h > 950 + 120 * nLow(x / 3, y / 3)) return "rock";
    if (isUrban(x, y)) return "urban";
    if (h < 2.2 && coast(x, y, 0.2).d < 0.12) return "beach";
    if (marsh.some((m) => inBox(x, y, m.box) && inPoly(x, y, m.poly))) return "marsh";
    if (forests.some((f) => inBox(x, y, f.box) && inPoly(x, y, f.poly))) return "forest";
    if (farms.some((f) => inBox(x, y, f.box) && inPoly(x, y, f.poly))) return "farm";
    if (hills.some((hl) => inBox(x, y, hl.box) && inPoly(x, y, hl.poly))) return "hills";
    return "land";
  }

  return {
    version: TERRAIN_VERSION, seed, eroded: !!erosion,
    heightAt, waterAt, classAt, coastDist, isSea, isUrban, urbanNear, shoreLines, QUAY,
    rivers: rivers.map(({ name, width, line, levels }) => ({ name, width, line, levels })),
    lakes: lakes.map(({ name, poly, level, pool_m }) => ({ name, poly, level, ...(pool_m == null ? {} : { pool_m }) })),
  };
}
