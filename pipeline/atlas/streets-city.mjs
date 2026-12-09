// World Atlas v2: grow one city's streets from channel/atlas/streets/<CITY>.json, cut blocks and lots, place the core program,
// draw 3 zoom sheets. atlas-build runs it for every city (cached by an input hash); by hand:
//   node pipeline/atlas/streets-city.mjs BEL [--no-png] [--edge=<edge_sites.json>]        → build/streets/<CITY>.json + build/maps/<CITY>_streets_*.png
//   node pipeline/atlas/streets-city.mjs BEL --plan=<file> --tag=_x                         → a trial of another plan in build/trial/ (atlas untouched)
// Docs: docs/world-atlas.md "Street plans (v2)".
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { loadAtlas, ATLAS_DIR, BUILD_DIR, distLine, isWater, pip, area, centroid, bbox, hash32, mulberry32, weighted, sizeClass } from './lib.mjs';
import { generateStreets, insetBlock, splitLots, metrics, CLASS, signedArea } from './streets.mjs';

const args = process.argv.slice(2);
const CID = (args.find((a) => !a.startsWith('--')) || 'BEL').toUpperCase();
const NO_PNG = args.includes('--no-png');
const atlas = loadAtlas();
const city = atlas.cities.find((c) => c.id === CID);
const planArg = args.find((x) => x.startsWith('--plan='));
const plan = JSON.parse(fs.readFileSync(planArg ? planArg.slice(7) : path.join(ATLAS_DIR, 'streets', `${CID}.json`), 'utf8'));
const TAG = args.find((x) => x.startsWith('--tag='))?.slice(6) || '';
const TRIAL = !!(planArg || TAG);
const OUT = path.join(BUILD_DIR, TRIAL ? 'trial' : 'streets');
const MAPS = TRIAL ? OUT : path.join(BUILD_DIR, 'maps');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(MAPS, { recursive: true });
const edgeArg = args.find((x) => x.startsWith('--edge='))?.slice(7);
const edgeSites = edgeArg ? JSON.parse(fs.readFileSync(edgeArg, 'utf8')).filter((f) => f.city === CID) : [];
const INPUTS = args.find((x) => x.startsWith('--inputs='))?.slice(9) || null;
const t0 = Date.now();
const log = (m) => console.log(`  ${m}`);

const G = generateStreets(atlas, city, plan, log, edgeSites);
const rand = mulberry32(hash32('lots:' + CID + plan.seed));
const r3 = (v) => Math.round(v * 1000) / 1000;

// ---------- lots ----------
const distOf = (p) => G.dists.find((d) => pip(p, d.poly));
// outer neighbourhood names (proposals; v2 would store them in the street plan)
const HN1 = ['Fern', 'Gull', 'Heron', 'Ivy', 'Lark', 'Mill', 'Pine', 'Reed', 'Shell', 'Tern', 'Willow', 'Cove', 'Bright', 'Harrow', 'Kelp', 'Marsh', 'Rook', 'Sand', 'Whin', 'Bay'];
const HN2 = [' Heights', ' Park', ' Point', ' Grove', ' Hill', ' Village', ' Gardens', ' Fields', 'wood', 'ton', ' Green', 'ford'];
const hr = mulberry32(hash32('hoodnames:' + CID));
const usedHN = new Set();
const customHN = (plan.outer.hood_names || []).slice();
for (const h of G.hoods) {
  if (customHN.length) { h.name = customHN.shift(); continue; }
  let a1, nm;
  do { a1 = HN1[Math.floor(hr() * HN1.length)]; nm = a1 + HN2[Math.floor(hr() * HN2.length)]; } while (usedHN.has(a1) && usedHN.size < HN1.length);
  usedHN.add(a1); h.name = nm;
}
const hoodOf = (p) => G.hoods.reduce((m, h) => (Math.hypot(p[0] - h.at[0], p[1] - h.at[1]) < Math.hypot(p[0] - m.at[0], p[1] - m.at[1]) ? h : m), G.hoods[0]);
const inObstacle = (p) => G.obstacles.find((o) => pip(p, o.rect(0.02)));
const lots = [], verges = [];
let blocksKept = 0;
const blockAreas = [];
const blk = [];
for (const b of G.blocks) {
  const c = centroid(b.poly);
  if (inObstacle(c) || G.mask.get(c) === 0 || G.mask.get(c) === 6 || distLine(c, G.coast) < plan.drive.inset + 0.02) continue; // nothing outside the shore drive
  const ins = insetBlock(b, G.nodes, G.inner);
  if (!ins) continue;
  const d = distOf(c);
  blk.push({ id: 'B' + blk.length, c, ins, zone: d ? d.zone : plan.outer.zone, code: d ? d.code : hoodOf(c).code, a: Math.abs(signedArea(ins.poly)) });
}
// neighbourhood parks: whole blocks, spread out (spreadPick is hoisted below)
const parkBlocks = new Set();
const parkCands = blk.filter((b) => ['residential', 'residential_dense', 'commercial'].includes(b.zone) && b.a > 0.012 && b.a < 0.09);
const parkN = Math.round(G.blocks.length ? (area(G.coast) / (plan.parks_every_km ** 2)) * 0.6 : 0);
const pickedParks = (() => {
  const out = [], pool = parkCands.map((b) => ({ b, h: hash32(b.id + CID), dmin: Infinity }));
  for (let k = 0; k < parkN; k++) {
    let best = null, bs = -Infinity;
    for (const q of pool) { if (q.used || q.dmin < plan.parks_every_km * 0.8) continue; const sc = (out.length ? q.dmin : 0) + (q.h % 1000) / 1e4; if (sc > bs) { bs = sc; best = q; } }
    if (!best) break; best.used = true; out.push(best.b);
    for (const q of pool) q.dmin = Math.min(q.dmin, Math.hypot(q.b.c[0] - best.b.c[0], q.b.c[1] - best.b.c[1]));
  }
  return out;
})();
for (const b of pickedParks) parkBlocks.add(b.id);
const PARKN = ['Juniper', 'Marlowe', 'Hawthorn', 'Bellweather', 'Cranston', 'Ashgrove', 'Linnet', 'Sorrel', 'Tamsin', 'Wrenfield', 'Oriel', 'Pembury', 'Quill', 'Rosamund', 'Selby', 'Thistle', 'Upland', 'Verity', 'Weald', 'Yarrow', 'Alcott', 'Briar', 'Calder', 'Dorrit', 'Elsworth', 'Fennimore', 'Glade', 'Holloway', 'Isling', 'Kittering', 'Lowen', 'Mossley', 'Nettle', 'Orwell', 'Primrose', 'Quayle', 'Ravel', 'Starling', 'Tilbury', 'Umber', 'Vauxley', 'Wicken', 'Yew', 'Zennor', 'Acre', 'Bramble', 'Clover', 'Dunlin', 'Egret', 'Foxglove'];
const PARKS = ['Park', 'Green', 'Gardens', 'Square', 'Commons', 'Fields'];
const parkPool = PARKN.flatMap((n, i) => PARKS.map((k, j) => [n, k, (hash32(n + k + CID) % 1000) + (j ? 1000 * j : 0)])).sort((a, b) => a[2] - b[2]);
const parkName = new Map(pickedParks.map((b, i) => [b.id, `${parkPool[i % parkPool.length][0]} ${parkPool[i % parkPool.length][1]}`]));
for (const b of blk) {
  const { ins, zone, code } = b;
  blocksKept++;
  blockAreas.push({ a: b.a, code });
  if (parkBlocks.has(b.id)) { lots.push({ district: code, zone, kind: 'filler', park: true, name: parkName.get(b.id), km2: b.a, cls: sizeClass(atlas, b.a), poly: ins.poly, c: centroid(ins.poly), blk: b.id }); continue; }
  for (const L of splitLots(ins, plan.lot_max_km2[zone] || 0.03, rand)) {
    const km2 = Math.abs(signedArea(L.poly));
    if (km2 < 0.0008) continue;
    let per = 0; for (let i = 0; i < L.poly.length; i++) { const a = L.poly[i], b2 = L.poly[(i + 1) % L.poly.length]; per += Math.hypot(b2[0] - a[0], b2[1] - a[1]); }
    if (km2 < 0.0025 && (4 * Math.PI * km2) / (per * per) < 0.35) { verges.push(L.poly); continue; } // thin scrap → green verge
    { const lc = centroid(L.poly); if (G.mask.get(lc) === 6 || G.rivers.some((r) => distLine(lc, r.line) < r.width / 2 + 0.004)) continue; }
    lots.push({ district: code, zone, kind: 'filler', km2, cls: sizeClass(atlas, km2), poly: L.poly, c: centroid(L.poly), blk: b.id });
  }
}
log(`lots ${lots.length} ${((Date.now() - t0) / 1000).toFixed(1)} s`);
lots.sort((a, b) => a.c[1] - b.c[1] || a.c[0] - b.c[0]);
const nByD = {};
for (const l of lots) { nByD[l.district] = (nByD[l.district] || 0) + 1; l.id = `${CID}-${l.district}-${String(nByD[l.district]).padStart(4, '0')}`; }
// fillers
for (const l of lots) {
  const table = atlas.fillers[l.zone]?.[l.cls] || atlas.fillers[l.zone]?.M;
  l.filler = { kind: l.park ? 'park' : weighted(mulberry32(hash32(l.id)), table), seed: hash32(l.id) };
}
// named landmarks: big ones are their own site (streets ran round them); small ones take the lot they stand on
const sites = [];
for (const f of G.foot) {
  if (G.obstacles.includes(f)) { sites.push({ id: f.id, name: f.name, type: f.type || f.filler, tier: f.tier || 'reserve', reserve: !!f.reserve, poly: f.poly, at: f.at, big: true, f }); continue; }
  const lot = lots.find((l) => l.kind === 'filler' && pip(f.at, l.poly)) || lots.filter((l) => l.kind === 'filler').sort((a, b) => Math.hypot(a.c[0] - f.at[0], a.c[1] - f.at[1]) - Math.hypot(b.c[0] - f.at[0], b.c[1] - f.at[1]))[0];
  Object.assign(lot, { kind: 'landmark', name: f.name, type: f.type || f.filler, tier: f.tier || 'reserve', landmark: f.id });
  sites.push({ id: f.id, name: f.name, type: f.type, tier: f.tier || 'reserve', poly: lot.poly, at: lot.c });
}
// core program (lot sites) + services, as atlas v1 does it
const CP = atlas.core_program;
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function spreadPick(cands, existing, n, { center = null, minGap = 0.6 } = {}) {
  const out = [], pool = cands.map((l) => ({ l, h: hash32(l.id), dmin: Infinity, used: false }));
  for (const p of existing) for (const q of pool) q.dmin = Math.min(q.dmin, dist2(p, q.l.c));
  for (let k = 0; k < n; k++) {
    let best = null, bs = -Infinity;
    const any = existing.length + out.length > 0;
    for (const q of pool) {
      if (q.used || (any && q.dmin < minGap)) continue;
      const s = center ? -dist2(center, q.l.c) + (q.h % 100) / 1e4 : (any ? q.dmin : 0) + (q.h % 1000) / 1e5;
      if (s > bs) { bs = s; best = q; }
    }
    if (!best) break;
    best.used = true; out.push(best.l);
    for (const q of pool) if (!q.used) q.dmin = Math.min(q.dmin, dist2(best.l.c, q.l.c));
  }
  return out;
}
const demand = lots.filter((l, i) => l.kind === 'filler' && i % 7 === 0).map((l) => l.c);
function settle(picked, fixedPts, cands) {
  let cur = picked.slice();
  for (let it = 0; it < 8; it++) {
    const centres = [...fixedPts, ...cur.map((l) => l.c)];
    const sum = cur.map(() => [0, 0, 0]);
    for (const q of demand) {
      let bi = 0, bd = Infinity;
      centres.forEach((c, i) => { const dd = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2; if (dd < bd) { bd = dd; bi = i; } });
      const k = bi - fixedPts.length;
      if (k >= 0) { sum[k][0] += q[0]; sum[k][1] += q[1]; sum[k][2]++; }
    }
    const taken = new Set();
    cur = cur.map((l, k) => {
      if (!sum[k][2]) return l;
      const m = [sum[k][0] / sum[k][2], sum[k][1] / sum[k][2]];
      let best = l, bd = Infinity;
      for (const c of cands) { if (taken.has(c.id) || c.kind !== 'filler') continue; const dd = (c.c[0] - m[0]) ** 2 + (c.c[1] - m[1]) ** 2; if (dd < bd) { bd = dd; best = c; } }
      taken.add(best.id); return best;
    });
  }
  return cur;
}
const distName = Object.fromEntries([...city.districts.map((d) => [d.code, d.name]), [plan.outer.code, plan.outer.name], ...G.hoods.map((h) => [h.code, h.name])]);
const coreAdded = [], coreLog = {};
for (const item of CP.sites.filter((s) => s.place === 'lot')) {
  const have = G.foot.filter((f) => item.types.includes(f.type)).length;
  const need = Math.max(0, item.count - have);
  coreLog[item.key] = { have, auto: 0 };
  if (!need) continue;
  const cands = lots.filter((l) => l.kind === 'filler' && !l.park && distLine(l.c, G.coast) > 0.6 && item.zones.includes(l.zone) && item.sizes.includes(l.cls));
  const existing = G.foot.filter((f) => item.types.includes(f.type)).map((f) => f.at);
  const zoneD = city.districts.filter((d) => d.zone === item.zones[0]);
  const center = item.prefer === 'center' ? centroid((zoneD.length ? zoneD : city.districts).flatMap((d) => d.poly)) : null;
  let picked = spreadPick(cands, existing, need, { center });
  if (!center && picked.length) picked = settle(picked, existing, cands);
  const others = [...coreAdded.map((l) => l.c), ...G.foot.filter((f) => f.tier === 'core' || f.core).map((f) => f.at)];
  const GAP = plan.core_gap_km ?? 1.4;
  picked = picked.map((l, k) => {
    const near = (c) => [...others, ...picked.slice(0, k).map((x) => x.c)].some((o) => dist2(o, c) < GAP);
    if (!near(l.c)) return l;
    let best = l, bd = Infinity;
    for (const c of cands) { if (c.kind !== 'filler' || near(c.c)) continue; const dd = dist2(c.c, l.c); if (dd < bd) { bd = dd; best = c; } }
    return best;
  });
  picked = [...new Set(picked)];
  if (picked.length < need) {
    // no lot is big enough: the site takes a whole block (malls, the EOC, a jail…)
    const busy = new Set(lots.filter((l) => l.kind !== 'filler' || l.park).map((l) => l.blk));
    const bc = blk.filter((b) => !busy.has(b.id) && !parkBlocks.has(b.id) && item.zones.includes(b.zone) && item.sizes.includes(sizeClass(atlas, b.a)) && distLine(b.c, G.coast) > 0.6)
      .map((b) => ({ id: b.id, c: b.c, b }));
    const more = spreadPick(bc, [...existing, ...picked.map((l) => l.c), ...coreAdded.map((l) => l.c)], need - picked.length, { center, minGap: center ? 0 : 1.0 });
    for (const { b } of more) {
      for (let i = lots.length - 1; i >= 0; i--) if (lots[i].blk === b.id) lots.splice(i, 1);
      const L = { id: `${CID}-${b.code}-${b.id}`, district: b.code, zone: b.zone, kind: 'filler', km2: b.a, cls: sizeClass(atlas, b.a), poly: b.ins.poly, c: b.c, blk: b.id, filler: { kind: 'plaza', seed: hash32(b.id) } };
      lots.push(L); picked.push(L);
    }
  }
  for (const [k, l] of picked.entries()) {
    const nm = item.name[Math.min(have + k, item.name.length - 1)].replace('{city}', city.name).replace('{district}', distName[l.district]).replace('{n}', String(have + k + 1))
      .replace('{saint}', CP.names.saint[(have + k) % CP.names.saint.length]).replace('{fort}', CP.names.fort[0]);
    Object.assign(l, { kind: 'landmark', tier: item.tier || 'core', type: item.types[0], name: nm, core: item.key, auto: true });
    coreAdded.push(l); coreLog[item.key].auto++;
  }
}
const services = {};
for (const [kind, base] of Object.entries(CP.services.per_500k)) {
  const q = Math.max(1, Math.round(base * (city.population / 500000)));
  const cands = lots.filter((l) => l.kind === 'filler' && !l.park && !l.service && (CP.services.zones[kind] || []).includes(l.zone) && (l.cls === 'S' || l.cls === 'M'));
  const got = spreadPick(cands, [], q, { minGap: 0 });
  for (const l of got) { l.filler.kind = kind; l.service = true; }
  services[kind] = [q, got.length];
}

log(`core+services ${((Date.now() - t0) / 1000).toFixed(1)} s`);
// ---------- street names (arterials) ----------
const NAMES = ['Alder', 'Beacon', 'Cedar', 'Dover', 'Elm', 'Fulton', 'Granite', 'Hollis', 'Iris', 'Juniper', 'Kingsley', 'Linden', 'Mercer', 'Newbury', 'Orchard', 'Pearl',
  'Quarry', 'Rowan', 'Summit', 'Tolland', 'Union', 'Vesey', 'Walker', 'York', 'Ashby', 'Carver', 'Dunmore', 'Fenwick', 'Garnet', 'Halsey', 'Larch', 'Marlow', 'Monroe',
  'Prescott', 'Sexton', 'Upton', 'Whitcomb', 'Brandt', 'Calloway', 'Easton', 'Foley', 'Gilman', 'Hartwell', 'Ingram', 'Lowell', 'Merritt', 'Norwood', 'Oakes', 'Palmer',
  'Radley', 'Sutton', 'Thorne', 'Vance', 'Wexford', 'Ainsley', 'Bramley', 'Corbin', 'Delancey', 'Ellery', 'Fairmont', 'Glover', 'Harlan', 'Kendall', 'Lismore', 'Mayfair'];
const A1 = ['Ash', 'Bel', 'Cal', 'Dun', 'Fair', 'Glen', 'Hart', 'Kings', 'Lang', 'Mar', 'Nor', 'Oak', 'Pem', 'Ral', 'Stan', 'Thorn', 'Wal', 'Wood', 'Brook', 'Car', 'Elling', 'Hal', 'Lyn', 'Red'];
const A2 = ['ford', 'ton', 'ley', 'field', 'more', 'dale', 'ridge', 'wick', 'gate', 'well', 'bury', 'stead'];
const art = G.lines.filter((l) => l.cls === 'arterial' && !l.seam && !(l.fixed && l.name));
const nameRand = mulberry32(hash32('names:' + CID));
const pool = [...new Set([...NAMES, ...A1.flatMap((a) => A2.map((b) => a + b))])].sort(() => nameRand() - 0.5);
art.forEach((l, i) => {
  const len = l.pts.reduce((s, p, k) => s + (k ? Math.hypot(p[0] - l.pts[k - 1][0], p[1] - l.pts[k - 1][1]) : 0), 0);
  const suf = l.seam ? 'Avenue' : len > 6 ? (i % 2 ? 'Boulevard' : 'Avenue') : len > 2.5 ? (i % 3 ? 'Avenue' : 'Road') : 'Street';
  l.name = `${pool[i % pool.length]} ${suf}`;
});
G.lines.filter((l) => l.seam).forEach((l, i) => { l.name = `${pool[(art.length + i) % pool.length]} Avenue`; });

// ---------- metrics ----------
const landTest = (p) => G.mask.get(p) !== 0 || pip(p, G.coast);
const rows = [];
const landKm2 = area(G.coast);
rows.push({ where: `${city.name} (whole)`, km2: landKm2, ...metrics(G.nodes, G.edges, landTest, landKm2) });
for (const d of G.dists) rows.push({ where: `${d.name} (${d.P.pattern})`, km2: area(d.poly), ...metrics(G.nodes, G.edges, (p) => pip(p, d.poly), area(d.poly)) });
const outKm2 = landKm2 - G.dists.reduce((s, d) => s + area(d.poly), 0);
rows.push({ where: `${plan.outer.name}`, km2: outKm2, ...metrics(G.nodes, G.edges, (p) => landTest(p) && !distOf(p), outKm2) });
const med = (arr) => { const s = arr.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)] || 0; };
for (const r of rows) {
  const code = r.where.startsWith(plan.outer.name) ? plan.outer.code : G.dists.find((d) => r.where.startsWith(d.name))?.code;
  const bl = code === plan.outer.code ? blockAreas.filter((b) => /^N\d/.test(b.code)) : code ? blockAreas.filter((b) => b.code === code) : blockAreas;
  r.median_block_m2 = Math.round(med(bl.map((b) => b.a)) * 1e6);
}

log(`metrics ${((Date.now() - t0) / 1000).toFixed(1)} s`);
// ---------- drawing ----------
// piers: perpendicular to the shore where a harbour district meets the water
const piers = [];
for (const spec of plan.piers || []) {
  const d = G.dists.find((x) => x.code === spec.district);
  if (!d) continue;
  const cs = G.coast;
  let last = null;
  for (let i = 0; i < cs.length; i += 1) {
    const p = cs[i];
    if (!(pip(p, d.poly) || distLine(p, [...d.poly, d.poly[0]]) < (spec.reach ?? (G.mainland ? 1.5 : 0.4)))) continue;
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < spec.every) continue;
    const a = cs[(i - 1 + cs.length) % cs.length], b = cs[(i + 1) % cs.length];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
    let nx2 = ty, ny2 = -tx;
    if (!isWater(atlas, [p[0] + nx2 * 0.12, p[1] + ny2 * 0.12])) { nx2 = -nx2; ny2 = -ny2; }
    if (!isWater(atlas, [p[0] + nx2 * 0.12, p[1] + ny2 * 0.12])) continue;
    const len = spec.length * (0.75 + (hash32('pier' + i) % 100) / 200), w = spec.width / 2;
    const end = [p[0] + nx2 * len, p[1] + ny2 * len], mid = [p[0] + nx2 * len * 0.5, p[1] + ny2 * len * 0.5];
    if (!isWater(atlas, end) || G.foot.some((f) => pip(end, f.poly) || pip(mid, f.poly))) continue;
    piers.push([[p[0] - tx * w - nx2 * 0.03, p[1] - ty * w - ny2 * 0.03], [p[0] + tx * w - nx2 * 0.03, p[1] + ty * w - ny2 * 0.03], [end[0] + tx * w, end[1] + ty * w], [end[0] - tx * w, end[1] - ty * w]]);
    last = p;
  }
}
const ZONE = { downtown: '#c9bdb4', commercial: '#efcfae', residential_dense: '#ecd3c9', residential: '#f3e5cf', industrial: '#cfcabe', port: '#c3d3da' };
const FILL = {
  office_tower: '#9fb0c4', mixed_midrise: '#b7c0cc', plaza: '#e6e0d4', parking_garage: '#b9b4ad', parking_lot: '#d9d5ce', construction_site: '#e2c98f',
  shops_row: '#eab486', diner: '#e8925e', gas_station: '#d9894f', strip_mall: '#e6a774', big_box_store: '#de9f6c', apartment_block: '#d6a49c', rowhouses: '#e3bdb2',
  corner_shop: '#e8ab78', pocket_park: '#c8e2b4', houses: '#efd9b9', park: '#9fcf86', field: '#cfe0a8', yard: '#c8c3b5', church: '#d8c6e0',
  restaurant: '#e7963f', cafe: '#c98a3c', bar: '#8e44ad', bank: '#2d6a9f', hotel: '#c0392b', motel: '#e17055', garage: '#56677a', car_dealer: '#4f7fb0',
  supermarket: '#27ae60', hardware_store: '#a0522d', gun_store: '#2c3e50', pharmacy: '#16a085', clinic: '#48c9b0', dental_clinic: '#76d7c4', vet_clinic: '#a3e4d7',
  gym: '#d35400', parish_church: '#9b59b6', barbershop: '#ec7063', bakery: '#f0b27a', water_tower: '#5dade2',
};
const TIER = { mega: '#c0392b', core: '#2c3e50', special: '#7d3c98', reserve: '#7fae6a' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function sheet(view, scale, mode, title, sub) {
  const W = Math.round((view.x1 - view.x0) * scale), H = Math.round((view.y1 - view.y0) * scale);
  const T = (p) => [(p[0] - view.x0) * scale, (p[1] - view.y0) * scale];
  const vis = (pts) => { const b = bbox(pts); return !(b.x1 < view.x0 - 0.2 || b.x0 > view.x1 + 0.2 || b.y1 < view.y0 - 0.2 || b.y0 > view.y1 + 0.2); };
  const d = (pts, closed) => 'M' + pts.map((p) => T(p).map((v) => v.toFixed(1)).join(',')).join('L') + (closed ? 'Z' : '');
  const o = [], boxes = [];
  const free = (x, y, w, h) => { const b = [x - w / 2, y - h, x + w / 2, y + 4]; if (boxes.some((q) => !(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3]))) return false; boxes.push(b); return true; };
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial">`);
  const TT = atlas.terrain;
  o.push(`<rect width="${W}" height="${H}" fill="#e6e2cf"/>`);
  o.push(`<path d="${d(G.coast, true)}" fill="#efe7d6" stroke="${G.mainland ? '#cfc6ad' : '#8fb3c9'}" stroke-width="2"/>`);
  o.push(`<path d="${d(TT.sea, true)}${TT.land_over_sea.map((l) => d(l.poly, true)).join('')}" fill="#a9cbe0" fill-rule="evenodd"/>`);
  if (!G.mainland) o.push(`<path d="${d(G.coast, true)}" fill="#efe7d6" stroke="#8fb3c9" stroke-width="2"/>`);
  for (const l of TT.lakes) if (vis(l.poly)) o.push(`<path d="${d(l.poly, true)}" fill="#a9cbe0"/>`);
  for (const r of G.rivers) o.push(`<path d="${d(r.line)}" fill="none" stroke="#a9cbe0" stroke-width="${Math.max(2, r.width * scale).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  // lots
  for (const l of lots) {
    if (!vis(l.poly)) continue;
    const HOODTINT = ['#f3e5cf', '#efe3d3', '#f1e8cb', '#ece5d6', '#f4e0cc', '#eee8d0'];
    let f = l.park ? '#8cc777' : mode === 'city' ? (/^N\d/.test(l.district) ? HOODTINT[parseInt(l.district.slice(1), 10) % HOODTINT.length] : ZONE[l.zone]) : FILL[l.filler?.kind] || ZONE[l.zone];
    if (l.kind === 'landmark') f = TIER[l.tier] || '#555';
    const stroke = mode === 'city' ? '' : ` stroke="#fffaf0" stroke-width="${mode === 'street' ? 2 : 0.8}"`;
    o.push(`<path d="${d(l.poly, true)}" fill="${f}"${stroke}/>`);
  }
  // piers along the harbour districts' shore
  for (const r of G.rivers) o.push(`<path d="${d(r.line)}" fill="none" stroke="#a9cbe0" stroke-width="${Math.max(2, r.width * scale).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  for (const pr of piers) if (vis(pr)) o.push(`<path d="${d(pr, true)}" fill="#ddd5c4" stroke="#8fb3c9" stroke-width="${mode === 'city' ? 0.8 : 2}"/>`);
  for (const s of sites) {
    if (!s.big || !vis(s.poly)) continue;
    const fill = s.reserve ? '#cfe3b4' : s.type === 'park' ? '#9fcf86' : s.type === 'airport' ? '#d8d6d0' : '#e8c9c4';
    o.push(`<path d="${d(s.poly, true)}" fill="${fill}" stroke="${TIER[s.tier] || '#7fae6a'}" stroke-width="${mode === 'city' ? 1.5 : 3}"/>`);
    if (s.type === 'airport' && s.f) {
      // two parallel runways along the long side, a taxiway and a terminal
      const f = s.f, a = ((f.angle || 0) * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
      const R = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [f.at[0] + u * c - v * sn, f.at[1] + u * sn + v * c]);
      const L = f.size[0] / 2, Hh = f.size[1] / 2;
      for (const [v, len] of [[-Hh * 0.55, 0.92], [Hh * 0.35, 0.78]]) {
        o.push(`<path d="${d(R(-L * 0.55, v - 0.03, L * len, v + 0.03), true)}" fill="#6f6f6f"/>`);
        o.push(`<path d="${d(R(-L * 0.55 + 0.05, v - 0.002, L * len - 0.05, v + 0.002), true)}" fill="#fff"/>`);
      }
      o.push(`<path d="${d(R(-L * 0.8, -Hh * 0.12 - 0.012, L * 0.8, -Hh * 0.12 + 0.012), true)}" fill="#9a9a9a"/>`);
      o.push(`<path d="${d(R(-L * 0.97, -Hh * 0.45, -L * 0.72, Hh * 0.45), true)}" fill="#c9c6be"/>`);
      o.push(`<path d="${d(R(-L * 0.95, -Hh * 0.3, -L * 0.86, Hh * 0.3), true)}" fill="#b8c4cf" stroke="#7d8a96" stroke-width="1.5"/>`);
    }
  }
  // roads, casing then fill, minor to major
  const px = (cls) => Math.max({ local: 1.2, lane: 0.9, drive: 2.2, arterial: 2.8, freeway: 4.5, rail: 2 }[cls], CLASS[cls].w * scale);
  const order = ['lane', 'local', 'drive', 'arterial', 'freeway'];
  const col = { lane: ['#d8cfbf', '#ffffff'], local: ['#cbbfab', '#ffffff'], drive: ['#b9a98a', '#fff4d6'], arterial: ['#c39a3c', '#ffd97a'], freeway: ['#a8592a', '#f39a4c'] };
  for (const v of verges) if (vis(v)) o.push(`<path d="${d(v, true)}" fill="#cfe0b4"/>`);
  const byCls = {};
  for (const e of G.edges.values()) { const a = G.nodes[e.u].p, b = G.nodes[e.v].p; if (vis([a, b])) (byCls[e.cls] ||= []).push({ pts: [a, b] }); }
  for (const cls of order) {
    const ls = byCls[cls] || [];
    if (!ls.length) continue;
    const w = px(cls), cw = mode === 'city' ? w + (cls === 'local' ? 0 : 1.4) : w + Math.max(1.5, w * 0.18);
    if (mode !== 'city' || cls !== 'local') o.push(`<g fill="none" stroke="${col[cls][0]}" stroke-width="${cw.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"><path d="${ls.map((l) => d(l.pts)).join('')}"/></g>`);
    o.push(`<g fill="none" stroke="${col[cls][1]}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"><path d="${ls.map((l) => d(l.pts)).join('')}"/></g>`);
  }
  for (const r of G.rail) {
    const w = px('rail');
    o.push(`<path d="${d(r.line)}" fill="none" stroke="#4a4a4a" stroke-width="${(w + 1.5).toFixed(1)}"/><path d="${d(r.line)}" fill="none" stroke="#fff" stroke-width="${(w * 0.45).toFixed(1)}" stroke-dasharray="${mode === 'city' ? '7,7' : '18,18'}"/>`);
  }
  for (const f of atlas.features.filter((x) => (x.type === 'bridge' || x.type === 'causeway') && x.line && vis(x.line))) {
    const w = Math.max(4, 0.03 * scale);
    o.push(`<path d="${d(f.line)}" fill="none" stroke="#7d6a55" stroke-width="${(w + 3).toFixed(1)}" stroke-linecap="butt"/><path d="${d(f.line)}" fill="none" stroke="${f.type === 'causeway' ? '#fff4d6' : '#f39a4c'}" stroke-width="${w.toFixed(1)}" stroke-linecap="butt"/>`);
  }
  // interchanges: where a freeway meets an arterial or the drive (other crossings are bridges over / under)
  {
    const seenX = new Set();
    for (const [i, n] of G.nodes.entries()) {
      const cl = new Set([...n.adj.values()].map((e) => e.cls));
      if (!cl.has('freeway') || !(cl.has('arterial') || cl.has('drive'))) continue;
      if ([...seenX].some((q) => Math.hypot(q[0] - n.p[0], q[1] - n.p[1]) < 1.7)) continue; seenX.add(n.p); // an interchange every ~2 km, the rest are over/underpasses
      if (n.p[0] < view.x0 || n.p[0] > view.x1 || n.p[1] < view.y0 || n.p[1] > view.y1) continue;
      const [sx, sy] = T(n.p), r = mode === 'city' ? 6 : mode === 'street' ? 30 : 11;
      o.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${r}" fill="none" stroke="#a8592a" stroke-width="${mode === 'city' ? 2 : 4}"/>`);
    }
  }
  // metro stations
  for (const m of city.metro || []) for (const [nm, x, y] of m.stations) {
    if (x < view.x0 || x > view.x1 || y < view.y0 || y > view.y1) continue;
    const [sx, sy] = T([x, y]), r = mode === 'city' ? 5 : 9;
    o.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${r}" fill="#fff" stroke="${m.color}" stroke-width="3"/>`);
    if (mode !== 'city') o.push(`<text x="${(sx + r + 3).toFixed(1)}" y="${(sy + 4).toFixed(1)}" font-size="${mode === 'street' ? 20 : 13}" fill="${m.color}" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(nm)}</text>`);
  }
  // street names
  if (mode !== 'city') {
    const named = G.lines.filter((l) => l.name && (l.cls === 'arterial' || l.cls === 'freeway' || (l.cls === 'drive')) && vis(l.pts));
    named.forEach((l, i) => {
      // label a piece of the line inside the view
      const mx = (view.x1 - view.x0) * 0.08, my = (view.y1 - view.y0) * 0.08;
      const inside = l.pts.filter((p) => p[0] > view.x0 + mx && p[0] < view.x1 - mx && p[1] > view.y0 + my && p[1] < view.y1 - my);
      if (inside.length < 4) return;
      let seg = inside.slice(Math.floor(inside.length * 0.3), Math.floor(inside.length * 0.3) + Math.max(4, Math.floor(inside.length * 0.4)));
      if (seg[seg.length - 1][0] < seg[0][0]) seg = seg.reverse();
      const id = `n${i}`, fs_ = mode === 'street' ? 22 : 14;
      o.push(`<path id="${id}" d="${d(seg)}" fill="none"/><text font-size="${fs_}" font-weight="600" fill="#5a4320" paint-order="stroke" stroke="#fff" stroke-width="4"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(l.name)}</textPath></text>`);
    });
  }
  if (mode !== 'street') for (const dd of G.dists) {
    const [sx, sy] = T(centroid(dd.poly));
    if (sx < 0 || sy < 0 || sx > W || sy > H) continue;
    if (!free(sx, sy, dd.name.length * (mode === 'city' ? 22 : 30), mode === 'city' ? 30 : 40)) continue;
    o.push(`<text x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" font-size="${mode === 'city' ? 30 : 40}" text-anchor="middle" font-weight="800" fill="#3d3027" opacity="0.75" paint-order="stroke" stroke="#fff" stroke-width="5" letter-spacing="2">${esc(dd.name.toUpperCase())}</text>`);
  }
  if (mode !== 'street') for (const h of G.hoods) {
    const [sx, sy] = T(h.at), fz = mode === 'city' ? 19 : 24;
    if (sx < 0 || sy < 0 || sx > W || sy > H || !h.name) continue;
    if (sites.some((st) => st.big && (pip(h.at, st.poly) || distLine(h.at, [...st.poly, st.poly[0]]) < 0.5))) continue;
    if (!free(sx, sy, h.name.length * fz * 0.62, fz)) continue;
    o.push(`<text x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" font-size="${fz}" text-anchor="middle" font-weight="700" font-style="italic" fill="#6b5a45" opacity="0.85" paint-order="stroke" stroke="#fff" stroke-width="4" letter-spacing="1">${esc(h.name)}</text>`);
  }
  // landmark labels
  const lab = [];
  for (const s of sites) if (s.at[0] > view.x0 && s.at[0] < view.x1 && s.at[1] > view.y0 && s.at[1] < view.y1) lab.push([s.at, s.name, s.tier === 'mega' || s.big]);
  if (mode !== 'city') for (const l of lots) if (l.park && l.c[0] > view.x0 && l.c[0] < view.x1 && l.c[1] > view.y0 && l.c[1] < view.y1) lab.push([l.c, l.name, false]);
  for (const l of coreAdded) if (l.c[0] > view.x0 && l.c[0] < view.x1 && l.c[1] > view.y0 && l.c[1] < view.y1) lab.push([l.c, l.name, false]);
  for (const [p, nm, big] of lab) {
    if (mode === 'city' && !big) continue;
    const [sx, sy] = T(p), fz = mode === 'city' ? 12 : mode === 'street' ? 20 : 13;
    if (!free(sx, sy, nm.replace(/\s*\(.*\)/, '').length * fz * 0.55, fz + 2)) continue;
    o.push(`<text x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" font-size="${fz}" text-anchor="middle" fill="#2b1d1d" font-weight="600" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(nm.replace(/\s*\(.*\)/, ''))}</text>`);
  }
  if (mode === 'city') {
    const items = [['freeway', '#f39a4c', 5], ['arterial / boundary avenue', '#ffd97a', 3.5], ['local street', '#ffffff', 2], ['rail (dashed)', '#555', 2],
      ['metro station', 'circle', 0], ['park / reserve', '#9fcf86', 0], ['named landmark site', '#e8c9c4', 0], ['core service (police, fire…)', '#2c3e50', 0]];
    // the legend goes in the corner that hides the least city
    const bh = items.length * 26 + 46, cornersL = [[W - 330, H - 40 - items.length * 26], [30, H - 40 - items.length * 26], [W - 330, 130], [30, 130]];
    const landIn = ([cx, cy]) => { let n = 0; for (let u = cx - 16; u < cx + 314; u += 20) for (let v = cy - 34; v < cy - 34 + bh; v += 20) if (G.mask.get([view.x0 + u / scale, view.y0 + v / scale])) n++; return n; };
    const [lx, ly] = cornersL.map((c) => [c, landIn(c)]).sort((a, b) => a[1] - b[1])[0][0];
    o.push(`<rect x="${lx - 16}" y="${ly - 34}" width="330" height="${items.length * 26 + 46}" rx="6" fill="#fffdf7" opacity="0.93"/><text x="${lx}" y="${ly - 10}" font-size="17" font-weight="700">Legend</text>`);
    items.forEach(([t, c, w], i) => {
      const y = ly + 14 + i * 26;
      if (c === 'circle') o.push(`<circle cx="${lx + 18}" cy="${y - 5}" r="6" fill="#fff" stroke="#0984e3" stroke-width="3"/>`);
      else if (w) o.push(`<line x1="${lx}" y1="${y - 5}" x2="${lx + 36}" y2="${y - 5}" stroke="${c === '#ffffff' ? '#cbbfab' : '#00000033'}" stroke-width="${w + 2}"/><line x1="${lx}" y1="${y - 5}" x2="${lx + 36}" y2="${y - 5}" stroke="${c}" stroke-width="${w}"${t.startsWith('rail') ? ' stroke-dasharray="6,4"' : ''}/>`);
      else o.push(`<rect x="${lx + 4}" y="${y - 13}" width="28" height="16" fill="${c}"/>`);
      o.push(`<text x="${lx + 48}" y="${y}" font-size="15" fill="#333">${esc(t)}</text>`);
    });
  }
  // title + scale bar
  o.push(`<rect x="16" y="16" width="${Math.min(W - 32, 760)}" height="74" rx="6" fill="#fffdf7" opacity="0.93"/>`);
  o.push(`<text x="30" y="48" font-size="26" font-weight="800" fill="#222">${esc(title)}</text><text x="30" y="76" font-size="15" fill="#555">${esc(sub)}</text>`);
  const kmPx = scale * (mode === 'street' ? 0.2 : 1), lbl = mode === 'street' ? '200 m' : '1 km';
  o.push(`<rect x="30" y="${H - 44}" width="${kmPx.toFixed(1)}" height="8" fill="#222"/><text x="30" y="${H - 52}" font-size="16" fill="#222">${lbl}</text>`);
  o.push('</svg>');
  return { svg: o.join('\n'), W, H };
}
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
async function png(name, sh) {
  const svgPath = path.join(MAPS, `${name}.svg`);
  fs.writeFileSync(svgPath, sh.svg);
  if (NO_PNG || !CHROME) return svgPath;
  const out = svgPath.replace(/\.svg$/, '.png');
  await promisify(execFile)(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${sh.W},${sh.H}`, `--screenshot=${out}`, pathToFileURL(svgPath).href], { timeout: 180000 });
  return out;
}
const cb = bbox(G.coast);
const down = G.dists.find((x) => x.zone === 'downtown') || G.dists[0];
const dc = centroid(down.poly);
const SV = plan.sheets || {};
const cityW = cb.x1 - cb.x0 + 0.8, cityScale = Math.min(118, 3400 / cityW, 2900 / (cb.y1 - cb.y0 + 0.8));
const coreV = SV.core ? { x0: SV.core[0], y0: SV.core[1], x1: SV.core[2], y1: SV.core[3] } : { x0: dc[0] - 7.3, y0: dc[1] - 3.9, x1: dc[0] + 7.3, y1: dc[1] + 3.9 };
const streetV = SV.street ? { x0: SV.street[0], y0: SV.street[1], x1: SV.street[2], y1: SV.street[3] } : { x0: dc[0] - 1.8, y0: dc[1] - 1.2, x1: dc[0] + 1.8, y1: dc[1] + 1.2 };
const coreScale = Math.min(250, 3430 / (coreV.x1 - coreV.x0)), streetScale = Math.min(1000, 3430 / (streetV.x1 - streetV.x0));
const nArt = art.length, nLoc = G.lines.filter((l) => l.cls === 'local').length;
const sheets = [
  ['city', { x0: cb.x0 - 0.4, y0: cb.y0 - 0.4, x1: cb.x1 + 0.4, y1: cb.y1 + 0.4 }, cityScale, `${city.name} — street plan v${TRIAL ? atlas.version + ' (trial)' : atlas.version}`, `whole city · ${nArt} arterials · ${nLoc} local streets · ${blocksKept} blocks · ${lots.length} lots · zones coloured`],
  ['core', coreV, coreScale, `${city.name} — ${SV.core_title || 'district zoom'}`, 'district zoom · lots coloured by filler · arterial names'],
  ['street', streetV, streetScale, `${city.name} — ${SV.street_title || 'street zoom'}`, 'street zoom · every lot · road widths to scale'],
];
const outs = [];
for (const [name, view, scale, title, sub] of sheets) outs.push(await png(TRIAL ? `${CID}${TAG}_${name}` : `${CID}_streets_${name}`, sheet(view, scale, name, title, sub)));

// ---------- save ----------
const data = {
  city: CID, version: atlas.version, inputs: INPUTS, plan: planArg || `channel/atlas/streets/${CID}.json`, generated: new Date().toISOString().slice(0, 10),
  hoods: G.hoods.map((h) => ({ code: h.code, name: h.name, at: h.at.map(r3) })),
  core: coreLog, services,
  roads: G.lines.map((l) => ({ id: `${CID}-S${l.id}`, cls: l.cls, name: l.name || null, closed: !!l.closed, line: l.pts.map(([x, y]) => [r3(x), r3(y)]) })),
  lots: lots.map((l) => ({ id: l.id, district: l.district, zone: l.zone, kind: l.kind, cls: l.cls, km2: r3(l.km2), filler: l.filler, name: l.name, type: l.type, tier: l.tier, core: l.core, landmark: l.landmark, park: l.park || undefined, service: l.service || undefined,
    poly: l.poly.map(([x, y]) => [r3(x), r3(y)]) })),
  metrics: rows,
};
fs.writeFileSync(path.join(OUT, TRIAL ? `${CID}${TAG}_streets.json` : `${CID}.json`), JSON.stringify(data));
console.log(`\n${city.name}: ${nArt} arterials, ${nLoc} locals, ${G.nodes.length} nodes, ${blocksKept} blocks, ${lots.length} lots, core auto ${coreAdded.length} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
const short = Object.entries(services).filter(([, [w, g]]) => g < w).map(([k, [w, g]]) => `${k} ${g}/${w}`);
if (short.length) console.log('services short: ' + short.join(', '));
console.log('\nwhere | km² | int/km² | seg m | dead | 3-way | 4-way | H | φ | median block m²');
for (const r of rows) console.log(`${r.where} | ${r.km2.toFixed(0)} | ${r.intersections_per_km2} | ${r.segment_m} | ${r.dead_end_share} | ${r.three_way_share} | ${r.four_way_share} | ${r.orientation_entropy} | ${r.order_phi} | ${r.median_block_m2}`);
console.log('\n' + outs.join('\n'));
