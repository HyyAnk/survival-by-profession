#!/usr/bin/env node
// World Atlas — where can a new building go?  (docs/world-atlas.md "Growing the world")
//   node pipeline/atlas/atlas-fit.mjs <type> [--city BEL] [--near <landmark id | city id | x,y>] [--top 6]
// Order of preference: 1 attach to an existing landmark · 2 reserve land · 3 a filler lot that was never
// featured (swap-friendly kinds first) · 4 open countryside. Featured lots are canon and never offered.
import {
  loadAtlas, loadLots, pip, centroid, rectPoly, bbox, distLine, distPolyEdge, convexOverlap, isWater,
  terrainAt, coastDist, cityAt, nearestRoad, fmt,
} from './lib.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const type = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const atlas = loadAtlas();
const lotsFile = loadLots();
if (!lotsFile) { console.log('No build yet: run node pipeline/atlas/atlas-build.mjs first.'); process.exit(1); }
const def = atlas.types[type];
if (!def) { console.log(`Unknown type "${type}". Known: ${Object.keys(atlas.types).join(', ')}`); process.exit(1); }
const city = opt('--city'), top = Number(opt('--top', 6));
const nearArg = opt('--near');
const lots = lotsFile.lots, byId = new Map(lots.map((l) => [l.id, l]));
let near = null;
if (nearArg) {
  if (/^-?[\d.]+,-?[\d.]+$/.test(nearArg)) near = nearArg.split(',').map(Number);
  else if (byId.has(nearArg)) near = centroid(byId.get(nearArg).poly);
  else { const c = atlas.cities.find((q) => q.id === nearArg); if (c) near = centroid(c.districts.flatMap((d) => d.poly)); }
  if (!near) { console.log(`--near ${nearArg}: not a lot/landmark id, city id or x,y`); process.exit(1); }
}
const dist = (p) => (near ? Math.hypot(p[0] - near[0], p[1] - near[1]) : 0);
const inCity = (l) => !city || l.city === city;
const RANK = { S: 0, M: 1, L: 2, XL: 3 };
const minCls = def.sizes ? Math.min(...def.sizes.map((s) => RANK[s])) : 0;
const where = (l) => `${l.city || 'countryside'}${near ? ` · ${fmt(dist(centroid(l.poly)))} km away` : ''}`;
console.log(`atlas-fit "${type}" (atlas v${lotsFile.version})${city ? ' in ' + city : ''}${near ? ' near ' + nearArg : ''}${def.note ? '\n  note: ' + def.note : ''}`);

// 1. attach to an existing landmark that can host it
const attach = lots.filter((l) => l.kind === 'landmark' && inCity(l) && (def.attach || []).includes(l.type))
  .sort((a, b) => dist(centroid(a.poly)) - dist(centroid(b.poly))).slice(0, top);
console.log(`\n1. ATTACH to an existing site (cheapest: reuses its built set) — ${attach.length ? '' : 'none'}`);
for (const l of attach) console.log(`   ${l.id.padEnd(18)} ${l.name} (${l.type})${(l.hosts || []).includes(type) ? '' : '  [not in its hosts list: check it fits]'} · ${where(l)}`);

// 2. reserve land (big enough on both sides when the type has a footprint)
const sides = (poly) => { const e = poly.map((p, i) => Math.hypot(poly[(i + 1) % poly.length][0] - p[0], poly[(i + 1) % poly.length][1] - p[1])); return [Math.max(...e), Math.min(...e)]; };
const fits = (l) => { if (!def.wild) return true; const [a, b] = sides(l.poly); return a >= Math.max(def.wild.w, def.wild.h) && b >= Math.min(def.wild.w, def.wild.h); };
const res = lots.filter((l) => l.kind === 'reserve' && inCity(l) && l.exposure !== 'featured'
  && (l.caps || []).some((c) => (def.reserve_caps || []).includes(c)) && RANK[l.cls] >= minCls && fits(l))
  .sort((a, b) => dist(centroid(a.poly)) - dist(centroid(b.poly))).slice(0, top);
console.log(`\n2. RESERVE land — ${res.length ? '' : 'none'}`);
for (const l of res) console.log(`   ${l.id.padEnd(18)} ${l.name} · ${l.cls} ${fmt(l.km2, 2)} km² · fits ${l.caps.join('/')} · now ${l.filler.kind}${l.exposure ? ' · seen as ' + l.exposure : ''} · ${where(l)}`);

// 3. filler lots that were never featured
const swap = new Set(atlas.swap_friendly);
const fill = lots.filter((l) => l.kind === 'filler' && inCity(l) && l.exposure !== 'featured'
  && (def.zones || []).includes(l.zone) && (def.sizes || []).includes(l.cls))
  .map((l) => ({ l, score: (swap.has(l.filler.kind) ? 0 : 10) + (l.exposure === 'background' ? 5 : 0) + dist(centroid(l.poly)) }))
  .sort((a, b) => a.score - b.score).slice(0, top);
console.log(`\n3. SWAP a filler lot (never featured; swap-friendly kinds first) — ${fill.length ? '' : 'none'}`);
for (const { l } of fill) console.log(`   ${l.id.padEnd(18)} ${l.zone} · ${l.cls} ${fmt(l.km2, 3)} km² · now ${l.filler.kind}${swap.has(l.filler.kind) ? ' (swap-friendly)' : ''}${l.exposure ? ' · seen as ' + l.exposure : ''} · ${where(l)}`);

// 4. open countryside
const W = def.wild;
console.log(`\n4. COUNTRYSIDE — ${W ? '' : 'not allowed for this type'}`);
if (W && !city) {
  const fps = lots.filter((l) => l.kind !== 'filler').map((l) => ({ poly: l.poly, bb: bbox(l.poly) }));
  const out = [];
  for (let y = 1; y < atlas.world.h; y += 1) for (let x = 1; x < atlas.world.w; x += 1) {
    const p = [x, y], t = terrainAt(atlas, p);
    const terr = t === 'land' || t === 'water' || t === 'city' ? (t !== 'water' && coastDist(atlas, p) < 1 ? 'coast' : t) : t;
    const ok = W.terrains.includes(terr) || (W.terrains.includes('coast') && t !== 'water' && t !== 'city' && coastDist(atlas, p) < 1);
    if (!ok) continue;
    const poly = rectPoly(p, [W.w, W.h], 0);
    if (poly.some((q) => isWater(atlas, q) || cityAt(atlas, q, 0.5))) continue;
    const bb = bbox(poly);
    if (fps.some((f) => !(f.bb.x1 < bb.x0 || bb.x1 < f.bb.x0 || f.bb.y1 < bb.y0 || bb.y1 < f.bb.y0) && convexOverlap(poly, f.poly))) continue;
    const road = nearestRoad(atlas, p);
    if (road.d > W.road_km) continue;
    if (atlas.roads.some((r) => distLine(p, r.line) < Math.max(W.w, W.h) / 2)) continue;
    let clear = true;
    for (const c of W.clear_of || []) {
      if (c === 'mountains') clear &&= !pip(p, atlas.terrain.mountains) && distPolyEdge(p, atlas.terrain.mountains) >= W.clear_km;
      if (c === 'hills') clear &&= atlas.terrain.hills.every((h) => !pip(p, h.poly) && distPolyEdge(p, h.poly) >= W.clear_km);
      if (c === 'city') clear &&= !cityAt(atlas, p, W.clear_km);
    }
    if (!clear) continue;
    out.push({ p, terr, road, d: dist(p) });
  }
  out.sort((a, b) => a.d - b.d || a.road.d - b.road.d);
  const picked = [];
  for (const c of out) { if (picked.every((q) => Math.hypot(q.p[0] - c.p[0], q.p[1] - c.p[1]) > 4)) picked.push(c); if (picked.length >= top) break; }
  for (const c of picked) console.log(`   at [${c.p}] · ${c.terr} · ${fmt(c.road.d)} km from ${c.road.id}${near ? ` · ${fmt(c.d)} km away` : ''} · footprint ${W.w}×${W.h} km`);
  if (!picked.length) console.log('   no free spot matches — relax the terrain list or add reserve land');
} else if (W && city) console.log('   (skipped: --city limits the search to the city)');
console.log('\nPicking one: add it to atlas.json (landmarks, or venue_sites), bump "version", add a changelog line, re-run atlas-build.');
