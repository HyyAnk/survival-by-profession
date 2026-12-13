#!/usr/bin/env node
// blocks.mjs — the W5 block generator (docs/world-blocks.md, phase W5 of docs/world-roadmap.md; owner opened it 2026-12-10).
// Pass 1 runs AFTER the stand-in layout writer (city-layout.mjs): it reads a layout, gives every lot a PROGRAM (plaza,
// park, houses, the inner fill of a deep built lot) and writes what stands on it, then saves a separate layout so the
// two can be compared in the viewer. Seeded by lot id: the same input always gives the same city.
//
//   node pipeline/atlas/blocks.mjs BEL_downtown                 → channel/atlas/build/layout/BEL_downtown_w5.json
//   node pipeline/atlas/blocks.mjs BEL_oldharbor --out x        → …/x.json
//   node pipeline/atlas/blocks.mjs BEL_downtown --lots BEL-FIN-0374,BEL-FIN-0380   (only these lots; the rest stays as it is)
//   node pipeline/atlas/blocks.mjs BEL_downtown_w5 --check      → bare lots, overlaps, things off their lot or on a street
import fs from 'node:fs';
import path from 'node:path';
import { TREES } from '../../channel/atlas/kit/models/street_kit.mjs';
import { pathToFileURL } from 'node:url';
import { ROOT } from './lib.mjs';
import { createTerrain } from '../../channel/atlas/ground/terrain.mjs';
import { area, centroid, inside, segDist, rayDepth, overlap, quad, rotOf, footprint, r2, hash32, rng, streetIndex, LotGrid, mainAxis, edgeDist } from './blocks/geom.mjs';
import { plaza, park } from './blocks/open.mjs';
import { houses } from './blocks/houses.mjs';
import { inner, dress } from './blocks/inner.mjs';
import { industrial } from './blocks/industrial.mjs';
import { dressOutside } from './blocks/outside.mjs';
import { applySideExposure } from './side-expose.mjs';

export const BLOCKS_V = 2;   // bump when a program changes what it writes
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const NAME = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!NAME) { console.error('usage: node pipeline/atlas/blocks.mjs <layout> [--out name] [--lots a,b] [--no-outside] [--check]'); process.exit(1); }
const LDIR = process.env.SBP_LAYOUT_STAGE || path.join(ROOT, 'channel/atlas/build/layout');
const layout = JSON.parse(fs.readFileSync(path.join(LDIR, `${NAME}.json`), 'utf8'));
const ST = streetIndex(layout);

// ---- the models that exist (the catalog + a file) ----
const KIT = path.join(ROOT, 'channel/atlas/kit');
const wanted = JSON.parse(fs.readFileSync(path.join(KIT, 'wanted.json'), 'utf8')).models;
const LIB = {};
for (const w of wanted) { const f = path.join(KIT, 'models', `${w.id}.mjs`); if (fs.existsSync(f)) try { LIB[w.id] = (await import(pathToFileURL(f))).meta; } catch { /* broken model: skipped */ } }
const has = (id) => !!LIB[id];
const sizeOf = (pl) => { const m = LIB[pl.m]; if (!m) return null; if (m.footprint) return m.footprint; return [pl.p?.w ?? m.defaults?.w ?? 10, pl.p?.d ?? m.defaults?.d ?? 10]; };

if (args.includes('--check')) { check(layout); process.exit(0); }

// ---- roads → which lot edges face a street ----
const CELL = 40, rgrid = new Map();
for (const r of layout.roads) for (let i = 0; i < r.line.length - 1; i++) {
  const s = { a: r.line[i], b: r.line[i + 1], r };
  for (let x = Math.floor(Math.min(s.a[0], s.b[0]) / CELL); x <= Math.floor(Math.max(s.a[0], s.b[0]) / CELL); x++)
    for (let z = Math.floor(Math.min(s.a[1], s.b[1]) / CELL); z <= Math.floor(Math.max(s.a[1], s.b[1]) / CELL); z++) { const k = x + ',' + z; if (!rgrid.has(k)) rgrid.set(k, []); rgrid.get(k).push(s); }
}
const nearSegs = (p, rad) => { const out = new Set(), r = Math.ceil(rad / CELL), cx = Math.floor(p[0] / CELL), cz = Math.floor(p[1] / CELL); for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) for (const s of rgrid.get(x + ',' + z) || []) out.add(s); return [...out]; };
function frontsOf(P) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 6) continue;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    let best = null;
    for (const s of nearSegs(mid, 30)) {
      const d = segDist(mid, s.a, s.b), sl = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, par = Math.abs(((s.b[0] - s.a[0]) * ax[0] + (s.b[1] - s.a[1]) * ax[1]) / sl);
      if (par > 0.8 && d <= s.r.w / 2 + 5 && (!best || s.r.w > best.r.w)) best = { r: s.r, d };
    }
    if (best) out.push({ a, b, len, ax, nIn: [-ax[1], ax[0]], road: best.r, i });
  }
  return out.sort((x, y) => y.road.w - x.road.w || y.len - x.len);
}

/** the loader's rule (city.js): a footprint with ≥ 3 one-metre samples or > 3 % on a carriageway is left out */
function onCarriageway(P) {
  let n = 0, hit = 0; const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x += 1) for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z += 1) if (inside([x, z], P)) { n++; if (ST.inRoad(x, z)) hit++; }
  return hit >= 3 || (n > 0 && hit / n > 0.03);
}

// ---- which program a lot gets ----
const BUILT = ['office_tower', 'mixed_midrise', 'parking_garage', 'shops_row', 'diner', 'apartment_block', 'hotel', 'motel', 'rowhouses', 'gas_station', 'garage', 'supermarket', 'car_dealer', 'corner_shop'];
function programOf(lot) {
  if (lot.kind === 'landmark') return 'dress';   // a core site: its buildings stay as they are, only the free ground is dressed
  if (lot.what === 'plaza') return 'plaza';
  if (lot.ground === 'park' || ['park', 'pocket_park'].includes(lot.what)) return 'park';
  if (['industrial', 'port'].includes(lot.zone) || ['warehouse', 'factory_shed', 'truck_yard', 'workshop', 'container_yard', 'vacant_lot'].includes(lot.what)) return 'industrial';
  if (lot.what === 'houses' || (lot.zone === 'residential' && lot.ground === 'yard' && !BUILT.includes(lot.what))) return 'houses';
  if (BUILT.includes(lot.what) || ['downtown', 'commercial', 'residential_dense'].includes(lot.zone) || lot.ground === 'paved') return 'inner';
  return null;
}
const REPLACE = { plaza: true, park: true, houses: true, inner: false, dress: false, industrial: false };   // inner & industrial keep street fronts and fill behind

// ---- run ----
const only = opt('--lots') ? new Set(opt('--lots').split(',')) : null;
const byLot = new Map();
layout.place.forEach((pl, i) => { if (pl.lot) { if (!byLot.has(pl.lot)) byLot.set(pl.lot, { place: [], mass: [] }); byLot.get(pl.lot).place.push(i); } });
layout.mass.forEach((ms, i) => { if (ms.lot) { if (!byLot.has(ms.lot)) byLot.set(ms.lot, { place: [], mass: [] }); byLot.get(ms.lot).mass.push(i); } });
const dropPlace = new Set(), dropMass = new Set(), addPlace = [], addMass = [];
const stats = { lots: {}, models: {}, props: {}, massing: {}, compositions: {} };
const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const compOf = new Map();   // lot id → composition, for the neighbour rule
const lotC = new Map(layout.lots.map((l) => [l.id, centroid(l.poly)]));
const neighbours = (lot) => layout.lots.filter((o) => o.id !== lot.id && Math.hypot(lotC.get(o.id)[0] - lotC.get(lot.id)[0], lotC.get(o.id)[1] - lotC.get(lot.id)[1]) < 260 && o.poly.some((p) => edgeDist(p, lot.poly) < 40));

for (const lot of layout.lots) {
  if (only && !only.has(lot.id)) continue;
  const prog = programOf(lot); if (!prog) continue;
  let P = lot.poly; if (area(P) < 0) P = P.slice().reverse();
  const R = rng(hash32(`${layout.city}:${lot.id}:w5`));
  const own = byLot.get(lot.id) || { place: [], mass: [] };
  if (REPLACE[prog]) { own.place.forEach((i) => dropPlace.add(i)); own.mass.forEach((i) => dropMass.add(i)); }
  const fronts = frontsOf(P);
  const ax = fronts[0]?.ax || mainAxis(P);
  // usable = inside the lot, not on a carriageway or pavement (some plan roads run through lots: never build on them)
  const usable = (x, z) => inside([x, z], P) && !ST.onStreet(x, z, 1.2) && edgeDist([x, z], P) > 0.6;
  const occ = new LotGrid(P, ax, 2, usable);
  if (prog === 'inner') for (const i of own.mass) { const ms = layout.mass[i]; if (ms.kind === '@tower' && R.chance(0.55)) ms.slot = R.pick(['glass', 'wall_c', 'wall_b', 'concrete', 'stone', 'wall_a', 'glass_dark']); }   // towers of one block differ
  if (!REPLACE[prog]) {   // what already stands (the street fronts) is taken — except what a plan road runs through (dropped)
    for (const i of own.mass) { const Q = layout.mass[i].poly; if (prog !== 'dress' && onCarriageway(Q)) { dropMass.add(i); bump(stats, 'offStreetDropped'); continue; } occ.takePoly(Q, 1.5); }
    for (const i of own.place) {
      const pl = layout.place[i]; if (pl.prop) { occ.takeDisc(pl.at, 1.5); continue; } const s = sizeOf(pl); if (!s) continue;
      const Q = footprint(pl.at, pl.rot, s[0], s[1]);
      if (prog !== 'dress' && onCarriageway(Q)) { dropPlace.add(i); bump(stats, 'offStreetDropped'); continue; }
      occ.takePoly(Q, 1.5);
    }
  }
  const avoid = new Set(neighbours(lot).map((o) => compOf.get(o.id)).filter(Boolean));
  const ctx = makeCtx({ lot, P, R, fronts, ax, occ, usable, avoid });
  const fn = { plaza, park, houses, inner, dress, industrial }[prog];
  const comp = fn(ctx) || prog;
  compOf.set(lot.id, comp); bump(stats.compositions, `${prog}:${comp}`); bump(stats.lots, prog);
}

function makeCtx({ lot, P, R, fronts, ax, occ, usable, avoid }) {
  const city = layout.city, L = lot.id;
  const ctx = {
    lot, P, R, fronts, ax, occ, usable, avoid, city, has, LIB, street: ST, area: Math.abs(area(P)),
    grid: (cell = 2, a = ax) => new LotGrid(P, a, cell, usable),
    /** pick a composition by weight, never one a neighbour of the same kind already has (when there is a choice) */
    compose(pairs) { const ok = pairs.filter(([c]) => !avoid.has(c)); return R.weighted(ok.length ? ok : pairs); },
    /** a ground_kit piece; big areas are laid as tiles ≤ 30 m with one seed so the pattern runs on */
    patch(piece, c, a, w, d, o = {}) {
      if (w < 1 || d < 1) return;
      const seed = o.seed ?? R.seed(), nx = Math.ceil(w / 30), nz = Math.ceil(d / 30), tw = w / nx, td = d / nz, nv = [-a[1], a[0]];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const cu = -w / 2 + (i + 0.5) * tw, cv = -d / 2 + (j + 0.5) * td;
        const at = [c[0] + a[0] * cu + nv[0] * cv, c[1] + a[1] * cu + nv[1] * cv];
        addPlace.push({ m: 'ground_kit', p: { piece, w: r2(Math.min(40, tw)), d: r2(Math.min(40, td)), shape: o.shape || 'rect', pattern: o.pattern || 'auto', seed, ...(o.lift ? { lift: o.lift } : {}), ...((piece === 'lawn' || piece === 'gravel') && (nx > 1 || nz > 1) ? { open: (j > 0 ? 1 : 0) | (j < nz - 1 ? 2 : 0) | (i > 0 ? 4 : 0) | (i < nx - 1 ? 8 : 0) } : {}) }, at: at.map(r2), rot: r2(rotOf(nv)), lot: L, prop: true });
        bump(stats.props, `ground:${piece}`);
      }
    },
    /** a street_kit piece (tree, bench, lamp…) */
    prop(piece, at, rot = 0, p = {}) {
      let q = p;   // a tree: always its own seed = its own form / size / lean (owner 2026-12-10: no copied trees); the lot's species set keeps it from confetti
      if (piece === 'tree') { const { seed: _s, ...rest } = p; q = { ...(this.treeKinds && !rest.kind ? { kind: R.pick(this.treeKinds) } : {}), ...rest }; }
      addPlace.push({ m: 'street_kit', p: { piece, seed: R.seed(), ...q }, at: at.map(r2), rot: r2(rot), lot: L, prop: true }); bump(stats.props, piece);
    },
    /** n different tree species of this city (street_kit TREES), for one lot */
    kinds(n) { const pool = [...new Set(TREES[city] || TREES.any)], out = []; while (out.length < Math.min(n, pool.length)) { const k = R.pick(pool); if (!out.includes(k)) out.push(k); } return out; },
    /** a kit piece of another model, as a prop (plaza_kit, park_kit, yard_kit) */
    piece(m, piece, at, rot = 0, p = {}) { if (!has(m)) return false; addPlace.push({ m, p: { piece, seed: R.seed(), ...p }, at: at.map(r2), rot: r2(rot), lot: L, prop: true }); bump(stats.props, `${m}:${piece}`); return true; },
    /** a building / large model standing with its front toward n, centre c */
    model(m, p, c, n, extra = {}) { addPlace.push({ m, p: { seed: R.seed(), ...p }, at: c.map(r2), rot: r2(rotOf(n)), lot: L, ...extra }); bump(stats.models, m); },
    /** a massing stand-in */
    mass(kind, Q, h, roof, slot, front) { addMass.push({ kind, lot: L, h: r2(h), roof, slot, poly: Q.map((q) => q.map(r2)), ...(front ? { front: front.map((v) => +v.toFixed(4)) } : {}) }); bump(stats.massing, kind); },
    /** random parameters of a model inside its ranges, w ≤ wmax, d ≤ dmax (null = it cannot fit) */
    fit(id, wmax, dmax, fix = {}) {
      const meta = LIB[id]; if (!meta) return null; const Pm = meta.params || {}, s = {};
      for (const [key, v] of Object.entries(Pm)) {
        if (fix[key] != null) { s[key] = fix[key]; continue; }
        if (v.min == null) continue;
        const st = v.step || 1, hi = key === 'w' ? Math.min(v.max, wmax) : key === 'd' ? Math.min(v.max, dmax) : v.max;
        if (hi < v.min) return null;
        s[key] = v.min + Math.floor(R() * ((hi - v.min) / st + 1)) * st;
      }
      return { ...s, ...fix };
    },
    rayDepth: (p, dir) => rayDepth(p, dir, P),
    quad, rotOf, inside: (p) => inside(p, P), edgeDist: (p) => edgeDist(p, P),
  };
  return ctx;
}

layout.place = layout.place.filter((_, i) => !dropPlace.has(i)).concat(addPlace);
layout.mass = layout.mass.filter((_, i) => !dropMass.has(i)).concat(addMass);
if (!only && !args.includes('--no-outside')) {
  const terr = layout.terrain;
  const TER = terr ? createTerrain(terr.layers, { seed: terr.seed, W: terr.region_km?.[0], H: terr.region_km?.[1], urban: terr.urban }) : null;
  const outAdd = [];
  dressOutside({ layout, ST, TER, has, addPlace: outAdd, stats, bump });
  layout.place = layout.place.concat(outAdd);
}
stats.sides = applySideExposure({ place: layout.place, mass: layout.mass, LIB, onStreet: (x, z) => ST.onStreet(x, z, 0.5) });
layout.source = `${layout.source} + W5 block generator v${BLOCKS_V} (blocks.mjs)`;
layout.blocks = { version: BLOCKS_V, from: NAME, stats };
const OUT = opt('--out', `${NAME}_w5`);
fs.writeFileSync(path.join(LDIR, `${OUT}.json`), JSON.stringify(layout));
const n = (o) => Object.values(o).reduce((a, b) => a + b, 0);
console.log(`channel/atlas/build/layout/${OUT}.json · lots ${JSON.stringify(stats.lots)} · dropped ${dropPlace.size} place + ${dropMass.size} mass · added ${n(stats.models)} models, ${n(stats.massing)} massing, ${n(stats.props)} props`);
console.log('compositions', JSON.stringify(stats.compositions));
if (stats.outside) console.log('outside', JSON.stringify(stats.outside));
check(layout);

// ---- the check: bare lots, overlaps, off the lot, on a street ----
function check(L) {
  const lots = new Map(L.lots.map((l) => [l.id, { lot: l, feet: [], cover: 0 }]));
  const A = (Q) => Math.abs(area(Q));
  for (const ms of L.mass) { const e = lots.get(ms.lot); if (e) { e.feet.push({ id: ms.kind, Q: ms.poly }); e.cover += A(ms.poly); } }
  for (const pl of L.place) {
    const e = lots.get(pl.lot); if (!e) continue;
    if (pl.m === 'ground_kit') { e.cover += pl.p.shape === 'round' ? Math.PI * (Math.min(pl.p.w, pl.p.d) / 2) ** 2 : pl.p.w * pl.p.d * (['hedge', 'wall', 'path'].includes(pl.p.piece) ? 1.6 : 1); continue; }
    if (pl.m === 'yard_kit') {
      const pw = pl.p?.w ?? pl.p?.size ?? 3, pd = pl.p?.d ?? (pl.p?.piece === 'fence' ? 0.5 : pw * 0.8);
      e.cover += pl.p?.piece === 'fence' ? pw * 1.4 : pw * pd; continue;
    }
    if (pl.prop) { e.cover += pl.p?.piece === 'tree' ? 28 : 3; continue; }
    const s = sizeOf(pl); if (!s) continue;
    const Q = footprint(pl.at, pl.rot, s[0], s[1]); e.feet.push({ id: pl.m, Q }); e.cover += A(Q);
  }
  const bare = [], ov = [], off = [], onSt = [];
  for (const { lot, feet, cover } of lots.values()) {
    const a = Math.abs(area(lot.poly)), f = cover / a;
    if (lot.kind !== 'landmark' && f < 0.35) bare.push(`${lot.id} ${lot.what} ${(a / 1e4).toFixed(2)} ha ${(f * 100).toFixed(0)} %`);
    for (let i = 0; i < feet.length; i++) {
      for (let j = i + 1; j < feet.length; j++) if (overlap(feet[i].Q, feet[j].Q, 0.4)) ov.push(`${lot.id}: ${feet[i].id} × ${feet[j].id}`);
      if (feet[i].Q.some((q) => !inside(q, lot.poly) && edgeDist(q, lot.poly) > 0.8)) off.push(`${lot.id}: ${feet[i].id}`);
      if (onCarriageway(feet[i].Q)) onSt.push(`${lot.id}: ${feet[i].id}`);
    }
  }
  const show = (t, a) => { console.log(`${t}: ${a.length}`); for (const s of a.slice(0, 12)) console.log('  ' + s); if (a.length > 12) console.log(`  … ${a.length - 12} more`); };
  show('lots under 35 % covered', bare); show('overlapping footprints', ov); show('footprints off their lot', off); show('footprints on a carriageway', onSt);
}
