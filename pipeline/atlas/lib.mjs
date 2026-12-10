// World Atlas — shared geometry + data helpers (pure Node, no deps).
// Coordinates: world km, x = east, y = south. See docs/world-atlas.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ATLAS_DIR = path.join(ROOT, 'channel', 'atlas');
export const BUILD_DIR = path.join(ATLAS_DIR, 'build');

export function readJson(p, fallback) {
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
export const loadAtlas = () => readJson(path.join(ATLAS_DIR, 'atlas.json'));
export const loadUsage = () => readJson(path.join(ATLAS_DIR, 'usage.json'), { episodes: {} });
export const loadVenues = () => readJson(path.join(ATLAS_DIR, 'venues.json'), { venues: [] });
export const loadLots = () => readJson(path.join(BUILD_DIR, 'lots.json'));

// ---------- geometry ----------
export function pip([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function area(poly) {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]);
  return Math.abs(s / 2);
}
export function centroid(poly) {
  let x = 0, y = 0;
  for (const p of poly) { x += p[0]; y += p[1]; }
  return [x / poly.length, y / poly.length];
}
export function bbox(points) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
}
/** Rectangle footprint: centre, [w, h] km, angle in degrees (clockwise on the map). */
export function rectPoly([cx, cy], [w, h], angle = 0) {
  const a = (angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}
export function distSeg([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
export function distLine(p, line) {
  let d = Infinity;
  for (let i = 1; i < line.length; i++) d = Math.min(d, distSeg(p, line[i - 1], line[i]));
  return d;
}
export const distPolyEdge = (p, poly) => distLine(p, [...poly, poly[0]]);
export function lineLength(line) {
  let s = 0;
  for (let i = 1; i < line.length; i++) s += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return s;
}
/** Distance along a polyline between the projections of points a and b. */
export function lengthAlong(line, a, b) {
  const proj = (p) => {
    let best = { d: Infinity, s: 0 }, acc = 0;
    for (let i = 1; i < line.length; i++) {
      const A = line[i - 1], B = line[i], seg = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const dx = B[0] - A[0], dy = B[1] - A[1];
      let t = seg ? ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / (seg * seg) : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(p[0] - (A[0] + t * dx), p[1] - (A[1] + t * dy));
      if (d < best.d) best = { d, s: acc + t * seg };
      acc += seg;
    }
    return best.s;
  };
  return Math.abs(proj(b) - proj(a));
}
/** Separating-axis overlap test for two convex polygons. */
export function convexOverlap(A, B) {
  for (const P of [A, B]) {
    for (let i = 0; i < P.length; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length];
      const nx = y2 - y1, ny = x1 - x2;
      let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
      for (const [x, y] of A) { const v = x * nx + y * ny; aMin = Math.min(aMin, v); aMax = Math.max(aMax, v); }
      for (const [x, y] of B) { const v = x * nx + y * ny; bMin = Math.min(bMin, v); bMax = Math.max(bMax, v); }
      if (aMax <= bMin + 1e-9 || bMax <= aMin + 1e-9) return false;
    }
  }
  return true;
}

// ---------- deterministic randomness ----------
export function hash32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function weighted(rand, list) {
  const total = list.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [k, w] of list) { if ((r -= w) < 0) return k; }
  return list[list.length - 1][0];
}

// ---------- world queries ----------
export function sizeClass(atlas, km2) {
  const t = atlas.size_classes_km2;
  return km2 <= t.S ? 'S' : km2 <= t.M ? 'M' : km2 <= t.L ? 'L' : 'XL';
}
export function isWater(atlas, p) {
  const T = atlas.terrain;
  if (T.lakes.some((l) => pip(p, l.poly))) return true;
  if (!pip(p, T.sea)) return false;
  return !T.land_over_sea.some((l) => pip(p, l.poly));
}
/** Distance (km) from a land point to the nearest coastline. */
export function coastDist(atlas, p) {
  const T = atlas.terrain;
  let d = distPolyEdge(p, T.sea);
  for (const l of T.land_over_sea) d = Math.min(d, distPolyEdge(p, l.poly));
  return d;
}
export function cityAt(atlas, p, margin = 0) {
  for (const c of atlas.cities) {
    for (const d of c.districts) if (pip(p, d.poly) || (margin && distPolyEdge(p, d.poly) < margin)) return c.id;
  }
  return null;
}
/** Main terrain class of a point: water | city | mountains | hills | forest | marsh | farmland | land. */
export function terrainAt(atlas, p) {
  const T = atlas.terrain;
  if (isWater(atlas, p)) return 'water';
  if (cityAt(atlas, p)) return 'city';
  if (pip(p, T.mountains)) return 'mountains';
  if (T.hills.some((h) => pip(p, h.poly))) return 'hills';
  if (T.marsh.some((h) => pip(p, h.poly))) return 'marsh';
  if (T.forest.some((h) => pip(p, h.poly))) return 'forest';
  if (T.farmland.some((h) => pip(p, h.poly))) return 'farmland';
  return 'land';
}
export function allLines(atlas) {
  return [
    ...atlas.roads.map((r) => ({ id: r.id, kind: r.class, line: r.line })),
    ...atlas.rail.map((r) => ({ id: r.id, kind: 'rail', line: r.line })),
  ];
}
export function nearestRoad(atlas, p) {
  let best = { id: null, d: Infinity };
  for (const r of atlas.roads) { const d = distLine(p, r.line); if (d < best.d) best = { id: r.id, d }; }
  return best;
}
export const fmt = (n, d = 1) => Number(n).toFixed(d);

/** The region's baked erosion (pipeline/atlas/terrain-erode.mjs → channel/atlas/build/terrain/erosion.{json,bin}) as
 *  createTerrain's `erosion` grid, or null when it is not baked (the land is then the plain atlas relief). */
export async function loadErosion() {
  const dir = path.join(ATLAS_DIR, 'build', 'terrain'), j = path.join(dir, 'erosion.json'), b = path.join(dir, 'erosion.bin');
  if (!fs.existsSync(j) || !fs.existsSync(b)) return null;
  const { erosionGrid } = await import(pathToFileURL(path.join(ATLAS_DIR, 'ground', 'terrain.mjs')).href);
  return erosionGrid(JSON.parse(fs.readFileSync(j, 'utf8')), new Uint8Array(fs.readFileSync(b)));
}

/** The built-up land of every city (W6 ground: where water edges are quays and the land is coloured as city): the land
 *  its street plan fills (channel/atlas/streets/<CITY>.json → domain: a land_over_sea name or { poly }), else its districts. */
export function urbanPolys(atlas) {
  return atlas.cities.flatMap((c) => {
    const f = path.join(ATLAS_DIR, 'streets', `${c.id}.json`);
    const dom = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).domain : null;
    if (typeof dom === 'string') { const l = atlas.terrain.land_over_sea.find((x) => x.name === dom); if (l) return [l.poly]; }
    else if (dom?.poly) return [dom.poly];
    return (c.districts || []).map((d) => d.poly);
  });
}
