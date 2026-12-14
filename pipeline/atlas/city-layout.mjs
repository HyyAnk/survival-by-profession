#!/usr/bin/env node
// city-layout.mjs — the STAND-IN layout for the H3 city loader (W7, docs/world-loader.md), until the block generator
// (W5) and the ground pass (W6) write the same format properly. It reads the frozen street plan of a city, cuts an area,
// and fills every lot along its street fronts with City Kit models (or plain massing where no model exists yet), and
// dresses the pavements with street_kit pieces.
//
//   node pipeline/atlas/city-layout.mjs BEL                       → the default area (BEL: round Bellhaven Tower)
//   node pipeline/atlas/city-layout.mjs BEL --box x0,y0,x1,y1     → an area in atlas km
//   node pipeline/atlas/city-layout.mjs BEL --at BEL-tower --size 1.6,1.1   → an area round an atlas landmark (km)
//   … --name downtown   (file name; default "area")  · --seed 7
// → channel/atlas/build/layout/<CITY>_<name>.json
import { checkLayoutOutput, currentAtlas } from './current/catalogue.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, urbanPolys } from './lib.mjs';
import { applySideExposure } from './side-expose.mjs';
import { lotUse } from './lot-use.mjs';
import { bellhavenTower } from './blocks/bellhaven-tower.mjs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const CID = (args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) || 'BEL').toUpperCase();
const NAME = opt('--name', 'area'), SEED = Number(opt('--seed', 1));
if (!process.env.SBP_LAYOUT_STAGE) checkLayoutOutput(CID + '_' + NAME);
const atlas = !process.env.SBP_LAYOUT_STAGE && fs.existsSync(path.join(ROOT, 'channel/atlas/build/current.json'))
  ? currentAtlas() : JSON.parse(fs.readFileSync(path.join(ROOT, 'channel/atlas/atlas.json'), 'utf8'));
const vdir = path.join(ROOT, 'channel/atlas/versions', `v${atlas.version}`, 'streets');
const sfile = fs.existsSync(path.join(vdir, `${CID}.json`)) ? path.join(vdir, `${CID}.json`) : path.join(ROOT, 'channel/atlas/build/streets', `${CID}.json`);
if (!fs.existsSync(sfile)) { console.error(`no street data for ${CID}`); process.exit(1); }
const S = JSON.parse(fs.readFileSync(sfile, 'utf8'));

// ---- the area (atlas km) ----
const DEFAULT_AT = { BEL: 'BEL-tower' };
let box;
if (opt('--box')) box = opt('--box').split(',').map(Number);
else {
  const at = opt('--at', DEFAULT_AT[CID]), lm = atlas.landmarks.find((l) => l.id === at);
  const c = lm ? lm.at : (() => { const l = S.lots[0].poly[0]; return l; })();
  const [sx, sy] = opt('--size', '1.6,1.1').split(',').map(Number);
  box = [c[0] - sx / 2, c[1] - sy / 2, c[0] + sx / 2, c[1] + sy / 2];
}
const O = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];                 // local origin (km)
const M = ([x, y]) => [+((x - O[0]) * 1000).toFixed(2), +((y - O[1]) * 1000).toFixed(2)];   // km → local metres (x east, z = atlas y)
const inBox = ([x, y], pad = 0) => x > box[0] - pad && x < box[2] + pad && y > box[1] - pad && y < box[3] + pad;

// ---- RNG ----
let rs = (SEED * 2654435761) >>> 0;
const rnd = () => { rs |= 0; rs = (rs + 0x6d2b79f5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---- roads: right-of-way width (m) from the generator's classes; pavement width per class ----
const ROW = { freeway: 34, arterial: 22, drive: 18, local: 13, lane: 9 };
const WALK = { freeway: 0, arterial: 4.5, drive: 3, local: 3, lane: 1.5 };
const roads = [], ROAD_PAD = 0.15;   // km of road kept round the area (lots on the edge reach out ~ half a block)
for (const r of S.roads) {
  if (!ROW[r.cls] || !r.line.some((p) => inBox(p, ROAD_PAD))) continue;
  // every contiguous run inside the area + ROAD_PAD (one vertex beyond on each side, so ribbons reach the edge) —
  // never join two vertices that are not neighbours on the line (that cut chords across blocks)
  let run = [], part = 0;
  const flush = () => { if (run.length >= 2) roads.push({ id: part ? `${r.id}~${part}` : r.id, cls: r.cls, name: r.name || null, w: ROW[r.cls], walk: WALK[r.cls], line: run.map(M) }); if (run.length) part++; run = []; };
  r.line.forEach((p, i, a) => { if (inBox(p, ROAD_PAD) || inBox(a[i - 1] || p, ROAD_PAD) || inBox(a[i + 1] || p, ROAD_PAD)) run.push(p); else flush(); });
  flush();
}
// segment grid for distance queries
const CELL = 40, grid = new Map();
const segs = [];
for (const r of roads) for (let i = 0; i < r.line.length - 1; i++) {
  const s = { a: r.line[i], b: r.line[i + 1], r }; segs.push(s);
  const x0 = Math.floor(Math.min(s.a[0], s.b[0]) / CELL), x1 = Math.floor(Math.max(s.a[0], s.b[0]) / CELL);
  const z0 = Math.floor(Math.min(s.a[1], s.b[1]) / CELL), z1 = Math.floor(Math.max(s.a[1], s.b[1]) / CELL);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x + ',' + z; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
}
const segDist = (p, s) => {
  const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dz) / L2));
  return Math.hypot(p[0] - s.a[0] - dx * t, p[1] - s.a[1] - dz * t);
};
function near(p, rad) { // road segments within rad of p
  const out = new Set(), r = Math.ceil(rad / CELL);
  const cx = Math.floor(p[0] / CELL), cz = Math.floor(p[1] / CELL);
  for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) for (const s of grid.get(x + ',' + z) || []) out.add(s);
  return [...out];
}

// ---- small geometry ----
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function inside(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function simplify(P, tol) { // Douglas–Peucker on a closed ring
  if (P.length < 5) return P;
  const rec = (a, b, out) => { let mi = -1, md = tol; for (let i = a + 1; i < b; i++) { const d = segDist(P[i], { a: P[a], b: P[b] }); if (d > md) { md = d; mi = i; } } if (mi < 0) { out.push(P[a]); return; } rec(a, mi, out); rec(mi, b, out); };
  const out = []; const h = Math.floor(P.length / 2); rec(0, h, out); rec(h, P.length - 1, out); out.push(P[P.length - 1]);
  return out.length >= 3 ? out : P;
}
function rayDepth(p, dir, P) { // distance from p along dir to the polygon boundary
  let best = Infinity;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1];
    const den = dir[0] * ez - dir[1] * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den, u = ((a[0] - p[0]) * dir[1] - (a[1] - p[1]) * dir[0]) / den;
    if (t > 0.05 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}
const quad = (c, ax, w, d) => { const nx = [-ax[1], ax[0]]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [c[0] + ax[0] * (s * w) / 2 + nx[0] * (t * d) / 2, c[1] + ax[1] * (s * w) / 2 + nx[1] * (t * d) / 2]); };
function overlap(A, B) { // SAT for convex polygons, 0.3 m tolerance
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], n = [-(b[1] - a[1]), b[0] - a[0]], L = Math.hypot(...n) || 1;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of A) { const v = (p[0] * n[0] + p[1] * n[1]) / L; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const p of B) { const v = (p[0] * n[0] + p[1] * n[1]) / L; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 <= b0 + 0.3 || b1 <= a0 + 0.3) return false;
  }
  return true;
}

// ---- the models that exist ----
const KIT = path.join(ROOT, 'channel/atlas/kit');
const wanted = JSON.parse(fs.readFileSync(path.join(KIT, 'wanted.json'), 'utf8')).models;
const LIB = {};
for (const w of wanted) { const f = path.join(KIT, 'models', `${w.id}.mjs`); if (fs.existsSync(f)) try { LIB[w.id] = (await import(pathToFileURL(f))).meta; } catch { /* broken model: skipped */ } }
const has = (id) => !!LIB[id];

// what stands on a lot, by the atlas filler kind / service (model id, weight); '@x' = massing stand-in
const SHOP = ['shops_row', 'diner', 'corner_shop', 'restaurant', 'cafe', 'bar', 'bank', 'pharmacy', 'bakery', 'barbershop', 'clinic', 'hardware_store', 'gun_store', 'supermarket', 'car_dealer'];
function mixFor(lot) {
  const k = lotUse(lot) || '', z = lot.zone;
  if (lot.park || k === 'pocket_park' || k === 'park') return { open: 'park' };
  if (k === 'plaza') return { open: 'plaza' };
  if (k === 'truck_yard' || k === 'container_yard' || k === 'vacant_lot') return { open: k };
  if (k === 'gas_station') return { m: [['gas_station', 1]] };
  if (k === 'parish_church') return { m: [['parish_church', 1]] };
  if (k === 'parking_garage') return { m: [['parking_lot', 2], [has('parking_garage') ? 'parking_garage' : '@garage', 4]] };
  if (k === 'metro_station' && has('metro_station_entrance')) return { m: [['metro_station_entrance', 3], ['shopfront_walkup', 2]] };
  if (k === 'office_tower') return { m: [['office_midrise', 3], [has('office_tower') ? 'office_tower' : '@tower', 5], ['shopfront_walkup', 1]], core: has('office_tower') ? 'office_tower' : '@tower' };
  if (k === 'mixed_midrise') return { m: [['shopfront_walkup', 5], ['office_midrise', 3], ...(has('apartment_block') ? [['apartment_block', 2]] : []), ['@block', 1]], core: '@block' };
  if (k === 'hotel' || k === 'motel') return { m: [['office_midrise', 2], ['shopfront_walkup', 1]] };
  if (k === 'rowhouses') return { m: [['rowhouse', 6], ['shopfront_walkup', 1]] };
  if (k === 'apartment_block') return { m: [...(has('apartment_block') ? [['apartment_block', 5]] : []), [has('residential_tower') ? 'residential_tower' : '@block', 3], ['@block', 1], ['shopfront_walkup', 1]] };
  if (k === 'warehouse' || k === 'factory_shed' || k === 'workshop') return { m: [...(has('warehouse_shed') ? [['warehouse_shed', 6]] : [['@shed', 4]]), ['parking_lot', 1.5], ['office_midrise', 0.5]] };
  if (k === 'houses') return { m: [['@house', 1]] };
  if (k === 'garage') return { m: [['@shed', 1]] };
  if (SHOP.includes(k) || z === 'commercial') return { m: [['shopfront_walkup', 6], ['office_midrise', 1], ['parking_lot', 0.4]], tenant: k };
  if (z === 'downtown') return { m: [['office_midrise', 3], ['shopfront_walkup', 3], ...(has('parking_garage') ? [['parking_garage', 0.8]] : []), [has('office_tower') ? 'office_tower' : '@tower', 2]], core: has('office_tower') ? 'office_tower' : '@tower' };
  if (z === 'residential_dense') return { m: [...(has('apartment_block') ? [['apartment_block', 4]] : []), ['rowhouse', 3], ['@block', 2], ...(has('residential_tower') ? [['residential_tower', 1]] : []), ['shopfront_walkup', 1]] };
  if (z === 'industrial') return { m: [...(has('warehouse_shed') ? [['warehouse_shed', 5]] : [['@shed', 4]]), ['parking_lot', 2], ...(has('parking_garage') ? [['parking_garage', 0.4]] : [])] };
  if (z === 'port') return { m: [...(has('warehouse_shed') ? [['warehouse_shed', 5]] : [['@shed', 3]]), ['parking_lot', 2], ['shopfront_walkup', 0.8]] };
  return { m: [['@house', 1]] };
}
// massing stand-ins: frontage width range, depth range, height range (m), roof
const MASS = {
  '@tower': { w: [24, 44], d: [22, 40], h: [40, 140], roof: 'flat', slot: 'glass_dark' },
  '@block': { w: [18, 34], d: [14, 20], h: [12, 24], roof: 'flat', slot: 'wall_b' },
  '@garage': { w: [26, 44], d: [26, 36], h: [10, 16], roof: 'flat', slot: 'concrete' },
  '@house': { w: [8, 12], d: [8, 11], h: [5.5, 7.5], roof: 'gable', slot: 'wall_a' },
  '@shed': { w: [10, 16], d: [10, 16], h: [4.5, 6], roof: 'flat', slot: 'metal' },
};
const SETBACK = { downtown: [0, 0.5], commercial: [0, 2], residential_dense: [1, 3], residential: [5, 7], industrial: [2, 6], port: [2, 6] };

function wantParams(id, room, depth) { // random parameters inside the model's ranges, w ≤ room, d ≤ depth; null = cannot fit
  const meta = LIB[id], P = meta.params || {}, s = { seed: 1 + Math.floor(rnd() * 100000) };
  for (const [key, v] of Object.entries(P)) {
    if (v.min == null) continue;
    const st = v.step || 1, hi = key === 'w' ? Math.min(v.max, room) : key === 'd' ? Math.min(v.max, depth) : v.max;
    if (hi < v.min) return null;
    s[key] = v.min + Math.floor(rnd() * ((hi - v.min) / st + 1)) * st;
  }
  if (P.floors) { const u = rnd(); s.floors = Math.round(P.floors.min + (u * u * 0.75 + rnd() * 0.25) * (P.floors.max - P.floors.min)); }
  return s;
}

// ---- lots ----
const lotsOut = [], place = [], mass = [], stats = { lots: 0, models: {}, massing: {}, props: {}, skipped: 0 };
const NAMES = ['HARBOR CAFE', 'MILL STREET COFFEE', 'LANTERN GRILL', 'WELLS CHEMIST', 'THE ANCHOR', 'GREYWATER BANK', 'RED DOOR', 'CORNER CUP', 'OSTERIA NINA', 'RISE & CRUMB', 'CLIP JOINT', 'NORTHSIDE MEDICAL', 'MERCHANTS TRUST', 'IRON GYM'];
const lmById = Object.fromEntries(atlas.landmarks.map((l) => [l.id, l]));
for (const L of S.lots) {
  if (!inBox(L.poly.reduce((s, p) => [s[0] + p[0] / L.poly.length, s[1] + p[1] / L.poly.length], [0, 0]), 0.08)) continue;   // centroid in the area (+ 80 m: the edge blocks are whole)
  let P = simplify(L.poly.map(M), 1.2);
  if (area(P) < 0) P = P.slice().reverse();                // counter-clockwise (in x/z): inward normal = left of each edge
  stats.lots++;
  const lot = { id: L.id, zone: L.zone, kind: L.kind, what: lotUse(L), name: L.name || null, poly: P };
  if (L.park || ['pocket_park', 'park'].includes(lot.what)) lot.ground = 'park'; else if (lot.what === 'plaza') lot.ground = 'plaza';
  else lot.ground = L.zone === 'residential' ? 'yard' : 'paved';
  lotsOut.push(lot);

  // a landmark without its own model: one massing of the lot (inset), height from its name ("40 floors") or its type
  if (L.kind === 'landmark') {
    const lm = lmById[L.landmark] || {}, nm = L.name || lm.name || '';
    const fl = Number((nm.match(/(\d+)\s*floors/) || [])[1]) || 0;
    const h = fl ? fl * 3.4 : /tower|skyscraper/i.test(nm) ? 160 + rnd() * 80 : 22 + rnd() * 10;
    if (L.landmark === 'BEL-tower') {
      const tower = bellhavenTower(lot, (x, z) => near([x, z], 35).some((s) => segDist([x, z], s) <= s.r.w / 2));
      place.push(tower);
      bump(stats.models, tower.m);
      continue;
    }
    const podium = inset(P, 6) || P, tall = /tower|skyscraper/i.test(nm) || h > 60;
    if (tall) {   // a tower stands on a podium: footprint ≤ 52 m square in the middle of the lot, the podium fills the lot
      const cx = podium.reduce((s, p) => s + p[0], 0) / podium.length, cz = podium.reduce((s, p) => s + p[1], 0) / podium.length;
      let ax = [1, 0], bl = 0; for (let i = 0; i < podium.length; i++) { const a = podium[i], b = podium[(i + 1) % podium.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bl) { bl = l; ax = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; } }
      let T = null; for (const side of [52, 44, 36, 28]) { const Q = quad([cx, cz], ax, side, side); if (Q.every((q) => inside(q, podium))) { T = Q; break; } }
      mass.push({ kind: '@podium', lot: L.id, name: nm, h: 14, roof: 'flat', slot: 'wall_c', poly: podium });
      if (T) mass.push({ kind: '@landmark', lot: L.id, name: nm, h: +h.toFixed(1), roof: 'flat', slot: 'glass_dark', poly: T.map((q) => q.map((v) => +v.toFixed(2))), tiers: 3 });
    } else mass.push({ kind: '@landmark', lot: L.id, name: nm, h: +h.toFixed(1), roof: 'flat', slot: 'wall_c', poly: podium });
    stats.massing['@landmark'] = (stats.massing['@landmark'] || 0) + 1;
    continue;
  }
  const mix = mixFor(L);
  // frontage: edges that run along a road at its right-of-way edge
  const fronts = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 6) continue;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    let best = null;
    for (const s of near(mid, 30)) {
      const d = segDist(mid, s), sl = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, par = Math.abs(((s.b[0] - s.a[0]) * ax[0] + (s.b[1] - s.a[1]) * ax[1]) / sl);
      if (par > 0.8 && d <= s.r.w / 2 + 5 && (!best || s.r.w > best.r.w)) best = { r: s.r, d };
    }
    if (best) fronts.push({ a, b, len, ax, nIn: [-ax[1], ax[0]], road: best.r });
  }
  fronts.sort((x, y) => y.road.w - x.road.w || y.len - x.len);
  if (mix.open) {                                          // park / plaza: one pocket park on the main front, trees on the rest
    lot.ground = mix.open;
    const f = fronts[0];
    if (f && mix.open === 'park' && has('pocket_park') && f.len > 14) {
      const depth = rayDepth([(f.a[0] + f.b[0]) / 2 + f.nIn[0] * 0.1, (f.a[1] + f.b[1]) / 2 + f.nIn[1] * 0.1], f.nIn, P);
      const s = wantParams('pocket_park', Math.min(30, f.len - 4), Math.min(24, depth - 2));
      if (s) { const c = [(f.a[0] + f.b[0]) / 2 + f.nIn[0] * (s.d / 2 + 0.5), (f.a[1] + f.b[1]) / 2 + f.nIn[1] * (s.d / 2 + 0.5)]; place.push({ m: 'pocket_park', p: s, at: c.map((v) => +v.toFixed(2)), rot: +rotOf(f.nIn).toFixed(1), lot: L.id }); bump(stats.models, 'pocket_park'); }
    }
    // a square / park: trees round the edge, an inner grid of trees, planters, benches and lamps
    const ring = inset(P, 5);
    if (ring) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        for (let t = 4; t < len - 3; t += 10 + rnd() * 3) dressAt([a[0] + ax[0] * t, a[1] + ax[1] * t], 'tree', rotOf(ax), L.id);
      }
      const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), inner = inset(P, 16);
      if (inner) for (let x = Math.min(...xs) + 8; x < Math.max(...xs); x += 20) for (let z = Math.min(...zs) + 8; z < Math.max(...zs); z += 20) {
        const q = [x + (rnd() - 0.5) * 6, z + (rnd() - 0.5) * 6]; if (!inside(q, inner)) continue;
        const u = rnd(); dressAt(q, mix.open === 'park' ? (u < 0.75 ? 'tree' : 'bench') : u < 0.45 ? 'tree' : u < 0.65 ? 'planter' : u < 0.85 ? 'bench' : 'lamp', rnd() * 360, L.id);
      }
    }
    continue;
  }
  const taken = [];
  const [sb0, sb1] = SETBACK[L.zone] || [1, 3];
  for (const f of fronts) {
    let t = 1.5 + rnd() * 2;
    const out = [-f.nIn[0], -f.nIn[1]];
    while (t < f.len - 4) {
      const room = f.len - t - 1;
      let id = choose(mix.m), meta = id[0] === '@' ? MASS[id] : LIB[id];
      if (!meta) { id = '@block'; meta = MASS[id]; }
      const setback = sb0 + rnd() * (sb1 - sb0);
      const probe = [f.a[0] + f.ax[0] * (t + 4) + f.nIn[0] * (setback + 0.2), f.a[1] + f.ax[1] * (t + 4) + f.nIn[1] * (setback + 0.2)];
      const depth = Math.min(rayDepth(probe, f.nIn, P), id === '@tower' ? 60 : 45) - 1;
      let w, d, p = null;
      if (id[0] === '@') {
        const m = MASS[id]; w = Math.min(m.w[1], room, m.w[0] + rnd() * (m.w[1] - m.w[0])); d = Math.min(m.d[1], depth, m.d[0] + rnd() * (m.d[1] - m.d[0]));
        if (w < m.w[0] * 0.75 || d < m.d[0] * 0.75) { t += 3; continue; }
      } else {
        p = wantParams(id, room, depth); if (!p) { t += 3; continue; }
        w = p.w ?? 10; d = p.d ?? 10;
        if (mix.tenant && meta.params?.tenant && (LIB[id].serves || []).includes(mix.tenant)) p.tenant = mix.tenant;
      }
      const c = [f.a[0] + f.ax[0] * (t + w / 2) + f.nIn[0] * (setback + d / 2), f.a[1] + f.ax[1] * (t + w / 2) + f.nIn[1] * (setback + d / 2)];
      const Q = quad(c, f.ax, w, d);
      if (!Q.every((q) => inside(q, P)) || taken.some((T) => overlap(T, Q))) { t += 2.5; stats.skipped++; continue; }
      taken.push(Q);
      if (id[0] === '@') {
        const m = MASS[id], h = m.h[0] + Math.pow(rnd(), 1.6) * (m.h[1] - m.h[0]);
        mass.push({ kind: id, lot: L.id, h: +h.toFixed(1), roof: m.roof, slot: m.slot, poly: Q.map((q) => q.map((v) => +v.toFixed(2))), front: f.nIn.map((v) => +(-v).toFixed(4)) });
        bump(stats.massing, id);
      } else {
        place.push({ m: id, p, at: c.map((v) => +v.toFixed(2)), rot: +rotOf(out).toFixed(1), lot: L.id, ...(id === 'shopfront_walkup' ? { name: NAMES[p.seed % NAMES.length] } : {}) });
        bump(stats.models, id);
      }
      t += w + (rnd() < 0.14 ? 1.6 + rnd() * 1.8 : 0);       // an alley now and then
    }
  }
  // a downtown block keeps its middle full: a tower (or block) in the room left behind the fronts
  if ((mix.core && Math.abs(area(P)) > 2500) || (!taken.length && (mix.core = mix.core || '@block'))) {
    const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
    const ax = fronts[0]?.ax || [1, 0];
    if (mix.core[0] !== '@' && has(mix.core)) {
      const pm = LIB[mix.core]?.params || {}, maxW = pm.w?.max || 42, maxD = pm.d?.max || 38;
      for (const sc of [1, 0.8, 0.65]) {
        const p = wantParams(mix.core, maxW * sc, maxD * sc);
        if (!p) continue;
        const Q = quad([cx, cz], ax, p.w, p.d);
        if (Q.every((q) => inside(q, P)) && !taken.some((T) => overlap(T, Q))) {
          const outDir = fronts[0] ? [-fronts[0].nIn[0], -fronts[0].nIn[1]] : [-ax[1], ax[0]];
          place.push({ m: mix.core, p, at: [+cx.toFixed(2), +cz.toFixed(2)], rot: +rotOf(outDir).toFixed(1), lot: L.id });
          bump(stats.models, mix.core);
          break;
        }
      }
    } else {
      const m = MASS[mix.core] || MASS['@block'];
      for (const sc of [1, 0.8, 0.6]) {
        const w = m.w[1] * sc, d = m.d[1] * sc, Q = quad([cx, cz], ax, w, d);
        if (Q.every((q) => inside(q, P)) && !taken.some((T) => overlap(T, Q))) {
          const h = m.h[0] + Math.pow(rnd(), 1.3) * (m.h[1] - m.h[0]);
          mass.push({ kind: mix.core, lot: L.id, h: +h.toFixed(1), roof: m.roof, slot: m.slot, poly: Q.map((q) => q.map((v) => +v.toFixed(2))) }); bump(stats.massing, mix.core); break;
        }
      }
    }
  }
}
function dressAt(q, piece, rot, lot) { place.push({ m: 'street_kit', p: { piece, seed: Math.floor(rnd() * 1e5) }, at: q.map((v) => +v.toFixed(2)), rot: +rot.toFixed(1), lot, prop: true }); bump(stats.props, piece); }
function rotOf(n) { return (Math.atan2(n[0], n[1]) * 180) / Math.PI; }     // model +Z (its street front) turned to n
function bump(o, k) { o[k] = (o[k] || 0) + 1; }
function choose(m) { const tot = m.reduce((s, [id, w]) => s + ((id[0] === '@' || has(id)) ? w : 0), 0); let u = rnd() * tot; for (const [id, w] of m) { if (!(id[0] === '@' || has(id))) continue; u -= w; if (u <= 0) return id; } return m[0][0]; }
function inset(P, d) { // convex-ish inset by d: each vertex moved along its bisector
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1 = [-e1[1] / l1, e1[0] / l1], n2 = [-e2[1] / l2, e2[0] / l2], bis = [n1[0] + n2[0], n1[1] + n2[1]], bl = Math.hypot(...bis) || 1, cos = (n1[0] * bis[0] + n1[1] * bis[1]) / bl;
    const k = d / Math.max(0.35, cos); out.push([+(b[0] + (bis[0] / bl) * k).toFixed(2), +(b[1] + (bis[1] / bl) * k).toFixed(2)]);
  }
  return area(out) > 50 ? out : null;
}

// ---- pavements: trees, lamps, benches…; parked cars on the local streets ----
const junction = (p, self) => near(p, 30).some((s) => s.r !== self && segDist(p, s) < s.r.w / 2 + 7);
for (const r of roads) {
  if (!r.walk) continue;
  const curb = r.w / 2 - r.walk;                            // carriageway half width
  for (const side of [1, -1]) {
    let acc = 3 + rnd() * 5, k = 0, carAcc = 2 + rnd() * 4;
    for (let i = 0; i < r.line.length - 1; i++) {
      const a = r.line[i], b = r.line[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.5) continue;
      const ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], nrm = [-ax[1] * side, ax[0] * side];   // nrm = out from the road centre to this side
      for (let t = acc; t < len; t += 0) {
        const p = [a[0] + ax[0] * t, a[1] + ax[1] * t], u = rnd();
        const piece = k % 2 === 0 && r.walk >= 4 ? 'tree' : k % 2 === 0 ? (u < 0.6 ? 'lamp' : 'planter') : u < 0.45 ? 'lamp' : u < 0.58 ? 'bench' : u < 0.68 ? 'bin' : u < 0.75 ? 'hydrant' : u < 0.82 ? 'planter' : u < 0.87 ? 'mailbox' : u < 0.92 ? 'bike_rack' : u < 0.96 ? 'bus_stop' : 'newsstand';
        const big = piece === 'bus_stop' || piece === 'newsstand', off = curb + (big ? 1.3 : 0.8);
        const q = [p[0] + nrm[0] * off, p[1] + nrm[1] * off];
        if (inBox([q[0] / 1000 + O[0], q[1] / 1000 + O[1]]) && !junction(q, r) && r.walk >= 2.5) {
          const faceRoad = rotOf([-nrm[0], -nrm[1]]);
          place.push({ m: 'street_kit', p: { piece, seed: Math.floor(rnd() * 1e5) }, at: q.map((v) => +v.toFixed(2)), rot: +(['bus_stop', 'bench', 'newsstand'].includes(piece) ? faceRoad : rotOf(ax)).toFixed(1), prop: true });
          bump(stats.props, piece); k++;
        }
        t += (big ? 6 : 4) + rnd() * 5;
        acc = t - len;
      }
      if (r.cls === 'local' || r.cls === 'drive') for (let t = carAcc; t < len; t += 0) {
        const p = [a[0] + ax[0] * t + nrm[0] * (curb - 1.15), a[1] + ax[1] * t + nrm[1] * (curb - 1.15)];
        if (rnd() < 0.42 && inBox([p[0] / 1000 + O[0], p[1] / 1000 + O[1]]) && !junction(p, r)) {
          place.push({ m: 'street_kit', p: { piece: 'car', seed: Math.floor(rnd() * 1e5) }, at: p.map((v) => +v.toFixed(2)), rot: +(rotOf(side > 0 ? ax : [-ax[0], -ax[1]]) - 90).toFixed(1), prop: true });   // street_kit cars lie along their X
          bump(stats.props, 'car');
        }
        t += 5.9 + (rnd() < 0.2 ? 6 : 0); carAcc = t - len;
      }
    }
  }
}

// W6 ground: the terrain the loader drapes everything on (docs/world-ground.md) — the atlas terrain layers travel with the
// layout (a few kB), so a layout is all the loader needs; street pieces never stand in water (a bridge keeps its cars)
const { createTerrain, TERRAIN_VERSION } = await import(pathToFileURL(path.join(ROOT, 'channel/atlas/ground/terrain.mjs')).href);
const TSEED = atlas.terrain_seed ?? 7;
const TER = createTerrain(atlas.terrain, { seed: TSEED, W: atlas.world.w, H: atlas.world.h, urban: urbanPolys(atlas) });
const wetProp = (pl) => pl.prop && pl.p?.piece !== 'car' && !!TER.waterAt(O[0] + pl.at[0] / 1000, O[1] + pl.at[1] / 1000);
const dry = place.filter((pl) => !wetProp(pl));
stats.wet_props = place.length - dry.length;
place.length = 0; place.push(...dry);

// W6 piers (bến): the street plan's pier spec (channel/atlas/streets/<CITY>.json → piers: [{ district, every, length,
// width }]), laid out the way streets-city.mjs draws them on the plan maps: along the planner's smoothed coast, square to
// it, every `every` km inside / near the harbour district, only where both the middle and the end stand in water.
// (The plan maps also skip piers that would cross a landmark footprint; the layout keeps them off every lot instead.)
const piersOut = [];
{
  const planFile = path.join(ROOT, 'channel/atlas/streets', `${CID}.json`);
  const plan = fs.existsSync(planFile) ? JSON.parse(fs.readFileSync(planFile, 'utf8')) : {};
  if (plan.piers?.length) {
    const { chaikin, resample, signedArea } = await import(pathToFileURL(path.join(ROOT, 'pipeline/atlas/streets.mjs')).href);
    const { isWater, pip, distLine, hash32 } = await import(pathToFileURL(path.join(ROOT, 'pipeline/atlas/lib.mjs')).href);
    const mainland = typeof plan.domain !== 'string';
    const land = mainland ? plan.domain.poly : atlas.terrain.land_over_sea.find((l) => l.name === plan.domain).poly;
    let cs = chaikin(resample(land, 0.35, true), 3, true); if (signedArea(cs) < 0) cs = cs.slice().reverse();
    const dists = atlas.cities.find((c) => c.id === CID).districts;
    const near = (p) => p[0] > box[0] - 0.6 && p[0] < box[2] + 0.6 && p[1] > box[1] - 0.6 && p[1] < box[3] + 0.6;
    for (const spec of plan.piers) {
      const d = dists.find((x) => x.code === spec.district); if (!d) continue;
      let last = null;
      for (let i = 0; i < cs.length; i++) {
        const p = cs[i];
        if (!(pip(p, d.poly) || distLine(p, [...d.poly, d.poly[0]]) < (spec.reach ?? (mainland ? 1.5 : 0.6)))) continue;   // 0.6 (plan maps: 0.4) — OHB sits 0.46 km off the smoothed coast
        if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < spec.every) continue;
        const a = cs[(i - 1 + cs.length) % cs.length], b = cs[(i + 1) % cs.length];
        let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
        let nx2 = ty, ny2 = -tx;
        if (!isWater(atlas, [p[0] + nx2 * 0.12, p[1] + ny2 * 0.12])) { nx2 = -nx2; ny2 = -ny2; }
        if (!isWater(atlas, [p[0] + nx2 * 0.12, p[1] + ny2 * 0.12])) continue;
        const len = spec.length * (0.75 + (hash32('pier' + i) % 100) / 200), w = spec.width / 2;
        const end = [p[0] + nx2 * len, p[1] + ny2 * len], mid = [p[0] + nx2 * len * 0.5, p[1] + ny2 * len * 0.5];
        if (!isWater(atlas, end) || !isWater(atlas, mid)) continue;
        last = p;
        if (!near(p) && !near(end)) continue;
        const poly = [[p[0] - tx * w - nx2 * 0.03, p[1] - ty * w - ny2 * 0.03], [p[0] + tx * w - nx2 * 0.03, p[1] + ty * w - ny2 * 0.03], [end[0] + tx * w, end[1] + ty * w], [end[0] - tx * w, end[1] - ty * w]];
        piersOut.push({ id: `pier:${spec.district}:${i}`, district: spec.district, root: M(p), dir: [+nx2.toFixed(4), +ny2.toFixed(4)], poly: poly.map(M) });
      }
    }
  }
}

const out = {
  format: 'sbp-city-layout', version: 1, source: 'stand-in (city-layout.mjs) — replaced by the block generator (W5) + ground (W6)',
  city: CID, atlas_version: atlas.version, street_file: path.relative(ROOT, sfile).replace(/\\/g, '/'), seed: SEED,
  frame: { origin_km: O, box_km: box, units: 'm', axes: 'x = atlas east, z = atlas y (map down), y up; a model at `at` turned `rot`° about +Y (0 = its street front faces +Z)' },
  size_m: [+((box[2] - box[0]) * 1000).toFixed(1), +((box[3] - box[1]) * 1000).toFixed(1)],
  terrain: { version: TERRAIN_VERSION, seed: TSEED, region_km: [atlas.world.w, atlas.world.h], layers: atlas.terrain, urban: urbanPolys(atlas), bridges: (atlas.features || []).filter((f) => f.type === 'bridge' || f.type === 'causeway').map(({ id, name, type, carries, line }) => ({ id, name, type, carries, line })), tunnels: (atlas.features || []).filter((f) => f.type === 'tunnel').map(({ id, name, type, carries, line }) => ({ id, name, type, carries, line })) },
  roads, lots: lotsOut, place, mass, piers: piersOut, stats,
};
const dir = process.env.SBP_LAYOUT_STAGE || path.join(ROOT, 'channel/atlas/build/layout'); fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${CID}_${NAME}.json`);
// W6 streets: the carriageway / pavement polygons baked in (the loader skips that pass; docs/world-ground.md "Streets")
{ const { bakeStreets } = await import(pathToFileURL(path.join(ROOT, 'channel/h3/engine/city-streets.js')).href); out.streets = bakeStreets(out); }
stats.sides = applySideExposure({ place, mass, LIB, onStreet: (x, z) => near([x, z], 35).some((s) => segDist([x, z], s) <= s.r.w / 2 + 1.2) });
fs.writeFileSync(file, JSON.stringify(out));
const n = (o) => Object.values(o).reduce((a, b) => a + b, 0);
console.log(`${path.relative(ROOT, file)}  ${(fs.statSync(file).size / 1e6).toFixed(1)} MB · ${out.size_m.join(' × ')} m · ${roads.length} roads · ${stats.lots} lots · ${n(stats.models)} models ${JSON.stringify(stats.models)} · ${n(stats.massing)} massing ${JSON.stringify(stats.massing)} · ${n(stats.props)} props`);
