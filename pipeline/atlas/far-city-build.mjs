#!/usr/bin/env node
// far-city-build.mjs — the FAR CITY file of a layout (owner 2026-12-10: "cảnh trên cao bị cụt bản đồ"): every atlas lot
// round the layout's area that the layout itself does not draw, out to the horizon, so a high camera sees whole cities
// (simple massing by the lot's use, channel/h3/engine/city-far.js) instead of a 1.6 km island of buildings on grey land.
//
//   node pipeline/atlas/far-city-build.mjs BEL_downtown_w5 [ALD_river_w5 …]   → channel/atlas/build/far/<layout>.{json,bin}
//   node pipeline/atlas/far-city-build.mjs --all [--stale]                       every layout (--stale: only missing / out of date)
//   … --reach 26   (km round the layout's centre; default 26 = the horizon's 24 km + a margin)
//
// Source: channel/atlas/build/lots.json (the frozen atlas lots, every city) + the atlas landmarks (names → tower heights).
// The file: <layout>.json = { version, layout, origin_km, box_m, reach_km, zones, kinds, cities, lots, n16 } and
// <layout>.bin = Int16 records, one per lot: [n, zone, kind, city, hint_h (m, 0 = by kind), seed16, x0, z0, … x(n-1), z(n-1)]
// with x / z in layout metres (x east, z = atlas y), the polygon simplified (≤ 1.5 m) and counter-clockwise in x / z.
// v2 (2026-12-11, night lights): the roads follow the lots in the same .bin (meta.n16 = the lots' length, meta.r16 = the
// roads'): [n, class, closed, x0, z0, …] — every city street (build/streets/<CITY>.json) + the atlas roads between the
// cities (left out where a city street already runs), cut at the layout box (the layout lights its own streets) and at
// the reach; class = meta.road_cls. city-far-lights.js puts street lamps along them and car lights running on them.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';
import { lotUse } from './lot-use.mjs';

export const FAR_VERSION = 2;
const LOTS = path.join(ROOT, 'channel/atlas/build/lots.json'), ATLAS = path.join(ROOT, 'channel/atlas/atlas.json');
const STREETS = path.join(ROOT, 'channel/atlas/build/streets');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
// A publisher can bake into its staging area before making the layout visible to live viewers.
const target = opt('--stage-dir', path.join(ROOT, 'channel/atlas/build'));
const LAYOUTS = path.join(target, 'layout'), OUT = path.join(target, 'far');
const all = args.includes('--all'), stale = args.includes('--stale'), REACH = Number(opt('--reach', 26));
let names = args.filter((a, i) => !a.startsWith('--') && !['--reach', '--stage-dir'].includes(args[i - 1]));
if (all) names = fs.readdirSync(LAYOUTS).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
if (!names.length) { console.log('usage: far-city-build.mjs <layout ...> | --all [--stale] [--reach km]'); process.exit(1); }

const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
const SELF = Math.max(mtime(new URL(import.meta.url)), mtime(new URL('./lot-use.mjs', import.meta.url)));
let LOT = null, LM = null, ROADS = null;   // loaded once, only when something is (re)baked
const STREET_FILES = () => fs.existsSync(STREETS) ? fs.readdirSync(STREETS).filter((f) => /^[A-Z]{3}\.json$/.test(f)).map((f) => path.join(STREETS, f)) : [];
const newestStreets = () => Math.max(0, ...STREET_FILES().map(mtime));
// road classes: the runtime reads the names from the .json (city-far-lights.js: lamps / traffic per class)
const ROAD_CLS = ['freeway', 'arterial', 'local', 'lane', 'drive', 'highway', 'road'];
const load = () => {
  if (LOT) return;
  LOT = JSON.parse(fs.readFileSync(LOTS, 'utf8')).lots;
  const A = JSON.parse(fs.readFileSync(ATLAS, 'utf8'));
  LM = Object.fromEntries(A.landmarks.map((l) => [l.id, l]));
  // every city street, then the atlas roads between the cities where no city street runs (40 m cells)
  ROADS = [];
  const taken = new Set(), cell = (x, y) => `${Math.floor(x / 0.08)},${Math.floor(y / 0.08)}`;
  for (const f of STREET_FILES()) for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).roads || []) {
    if (!r.line || r.line.length < 2) continue;
    ROADS.push({ cls: ROAD_CLS.includes(r.cls) ? r.cls : 'local', closed: !!r.closed, line: r.line });
    for (const [x, y] of densify(r.line, 0.04)) taken.add(cell(x, y));
  }
  for (const r of A.roads || []) {
    const pts = densify(r.line, 0.04), keep = pts.map(([x, y]) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (taken.has(cell(x + i * 0.08, y + j * 0.08))) return false; return true; });
    let run = [];
    pts.forEach((p, i) => { if (keep[i]) run.push(p); else { if (run.length > 1) ROADS.push({ cls: ROAD_CLS.includes(r.class) ? r.class : 'road', closed: false, line: run }); run = []; } });
    if (run.length > 1) ROADS.push({ cls: ROAD_CLS.includes(r.class) ? r.class : 'road', closed: false, line: run });
  }
};
function densify(line, step) { // points no further apart than step (same units as the line)
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}
function simplifyOpen(P, tol) { // Douglas–Peucker on an open line
  if (P.length < 3) return P;
  const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
  const st = [[0, P.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let mi = -1, md = tol; for (let i = a + 1; i < b; i++) { const d = segDist(P[i], P[a], P[b]); if (d > md) { md = d; mi = i; } } if (mi >= 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return P.filter((_, i) => keep[i]);
}

// the codes (the runtime reads the tables from the .json, so adding a kind never breaks an old file)
const ZONES = ['residential', 'residential_dense', 'downtown', 'commercial', 'industrial', 'port', 'other'];

const segDist = (p, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
};
function simplify(P, tol) { // Douglas–Peucker on a closed ring
  if (P.length < 5) return P;
  const rec = (a, b, out) => { let mi = -1, md = tol; for (let i = a + 1; i < b; i++) { const d = segDist(P[i], P[a], P[b]); if (d > md) { md = d; mi = i; } } if (mi < 0) { out.push(P[a]); return; } rec(a, mi, out); rec(mi, b, out); };
  const out = [], h = Math.floor(P.length / 2); rec(0, h, out); rec(h, P.length - 1, out); out.push(P[P.length - 1]);
  return out.length >= 3 ? out : P;
}
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const hash16 = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return ((h >>> 0) & 0x7fff); };

for (const name of names) {
  const src = path.join(LAYOUTS, `${name}.json`);
  if (!fs.existsSync(src)) { console.error(`${name}: no layout`); process.exitCode = 1; continue; }
  const meta = path.join(OUT, `${name}.json`), bin = path.join(OUT, `${name}.bin`);
  if (stale && fs.existsSync(meta) && fs.existsSync(bin)) {
    const m = JSON.parse(fs.readFileSync(meta, 'utf8'));
    if (m.version === FAR_VERSION && m.reach_km === REACH && mtime(meta) > Math.max(mtime(src), mtime(LOTS), mtime(ATLAS), newestStreets(), SELF)) { console.log(`${name}: up to date`); continue; }
  }
  load();
  const L = JSON.parse(fs.readFileSync(src, 'utf8'));
  const O = L.frame?.origin_km, B = L.frame?.box_km;
  if (!O || !B) { console.error(`${name}: the layout has no frame`); process.exitCode = 1; continue; }
  const own = new Set((L.lots || []).map((l) => l.id));
  if (L.draft?.landmark) own.add(L.draft.landmark);
  const kinds = [], cities = [], code = (arr, v) => { let i = arr.indexOf(v); if (i < 0) { arr.push(v); i = arr.length - 1; } return i; };
  const rec = []; let n = 0, skipped = { own: 0, far: 0 };
  for (const lot of LOT) {
    if (own.has(lot.id)) { skipped.own++; continue; }
    let cx = 0, cy = 0; for (const p of lot.poly) { cx += p[0]; cy += p[1]; } cx /= lot.poly.length; cy /= lot.poly.length;
    if (Math.hypot(cx - O[0], cy - O[1]) > REACH) { skipped.far++; continue; }
    let P = simplify(lot.poly.map(([x, y]) => [Math.round((x - O[0]) * 1000), Math.round((y - O[1]) * 1000)]), 0.0015 * 1000);
    P = P.filter((p, i) => { const q = P[(i + 1) % P.length]; return p[0] !== q[0] || p[1] !== q[1]; });
    if (P.length < 3 || Math.abs(area(P)) < 40) continue;
    if (area(P) < 0) P = P.reverse();                       // counter-clockwise in x / z
    if (P.length > 40) P = P.filter((_, i) => i % Math.ceil(P.length / 40) === 0);
    const lm = lot.kind === 'landmark' ? (LM[lot.landmark] || {}) : null;
    const what = lotUse(lot) || lm?.type || (lot.park ? 'park' : '') || 'houses';
    const kind = lot.park ? 'park' : lot.kind === 'landmark' ? `@${what}` : what;
    const nm = lot.name || lm?.name || '';
    const fl = Number((nm.match(/(\d+)\s*floors/) || [])[1]) || 0;
    const hint = fl ? Math.round(fl * 3.4) : lot.kind === 'landmark' && /tower|skyscraper/i.test(nm) ? 2 : 0;   // 2 = "a tower, height by seed"
    const seed = lot.filler?.seed != null ? (lot.filler.seed & 0x7fff) : hash16(lot.id);
    rec.push(P.length, Math.max(0, ZONES.indexOf(lot.zone || 'other')), code(kinds, kind), code(cities, lot.city || ''), hint, seed);
    for (const [x, z] of P) rec.push(x, z);
    n++;
  }
  const n16 = rec.length;
  // the roads: cut where they enter the layout box (it lights its own streets) or leave the reach
  const bx = [(B[0] - O[0]) * 1000, (B[1] - O[1]) * 1000, (B[2] - O[0]) * 1000, (B[3] - O[1]) * 1000];
  const outBox = ([x, z]) => x < bx[0] || x > bx[2] || z < bx[1] || z > bx[3];
  let nRoads = 0, roadKm = 0;
  for (const r of ROADS) {
    let near = false; for (const [x, y] of r.line) if (Math.hypot(x - O[0], y - O[1]) < REACH + 0.5) { near = true; break; }
    if (!near) continue;
    const line = r.closed ? [...r.line, r.line[0]] : r.line;
    const pts = densify(line.map(([x, y]) => [(x - O[0]) * 1000, (y - O[1]) * 1000]), 40);
    const ok = pts.map((p) => outBox(p) && Math.hypot(p[0], p[1]) < REACH * 1000);
    const whole = ok.every(Boolean) && r.closed;
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        const S = simplifyOpen(run, 3).map(([x, z]) => [Math.round(x), Math.round(z)]);
        rec.push(S.length, ROAD_CLS.indexOf(r.cls), whole ? 1 : 0); for (const [x, z] of S) rec.push(x, z);
        nRoads++; for (let i = 1; i < S.length; i++) roadKm += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]) / 1000;
      }
      run = [];
    };
    pts.forEach((p, i) => { if (ok[i]) run.push(p); else flush(); });
    flush();
  }
  const arr = Int16Array.from(rec);
  if (rec.some((v) => v > 32767 || v < -32768)) { console.error(`${name}: a coordinate past ±32.7 km — lower --reach`); process.exitCode = 1; continue; }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(bin, Buffer.from(arr.buffer));
  const box_m = [(B[0] - O[0]) * 1000, (B[1] - O[1]) * 1000, (B[2] - O[0]) * 1000, (B[3] - O[1]) * 1000].map((v) => Math.round(v));
  fs.writeFileSync(meta, JSON.stringify({ version: FAR_VERSION, layout: name, origin_km: O, box_m, size_m: L.size_m, reach_km: REACH, zones: ZONES, kinds, cities, lots: n, n16, roads: nRoads, r16: arr.length - n16, road_cls: ROAD_CLS }));
  console.log(`${path.relative(ROOT, bin)}  ${n} lots (${cities.join(' ')}) · ${(arr.byteLength / 1e6).toFixed(2)} MB · ${nRoads} roads (${Math.round(roadKm)} km) · left out: ${skipped.own} drawn by the layout, ${skipped.far} past ${REACH} km`);
}
