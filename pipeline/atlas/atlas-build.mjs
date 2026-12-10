#!/usr/bin/env node
// World Atlas build: channel/atlas/atlas.json → lots (filler + landmarks + reserves), checks,
// maps (SVG + PNG) and the script-agent bible. From v2 every city's lots come from its street plan
// (channel/atlas/streets/<CITY>.json → streets-city.mjs, cached in build/streets/ by an input hash). Usage: node pipeline/atlas/atlas-build.mjs [--no-png]
// Docs: docs/world-atlas.md
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import {
  ATLAS_DIR, BUILD_DIR, loadAtlas, loadUsage, loadVenues, pip, area, centroid, bbox, rectPoly, distLine,
  lengthAlong, lineLength, convexOverlap, hash32, mulberry32, weighted, sizeClass, isWater, terrainAt, coastDist, fmt,
} from './lib.mjs';

const args = process.argv.slice(2);
const NO_PNG = args.includes('--no-png');
const atlas = loadAtlas();
const usage = loadUsage();
const venues = loadVenues().venues;
const warn = [], errors = [];

// ---------- footprints ----------
const footprints = [
  ...atlas.landmarks.map((l) => ({ kind: 'landmark', ...l, poly: rectPoly(l.at, l.size, l.angle) })),
  ...atlas.reserves.map((r) => ({ kind: 'reserve', ...r, poly: rectPoly(r.at, r.size, r.angle) })),
];
for (const f of footprints) { f.bb = bbox(f.poly); f.km2 = area(f.poly); f.cls = sizeClass(atlas, f.km2); }

// ---------- checks ----------
const ids = new Set();
for (const x of [...footprints, ...atlas.pois, ...atlas.features, ...atlas.roads]) {
  if (ids.has(x.id)) errors.push(`duplicate id ${x.id}`);
  ids.add(x.id);
}
for (const f of footprints) {
  const wet = f.poly.filter((p) => isWater(atlas, p)).length + (isWater(atlas, f.at) ? 1 : 0);
  if (!f.water && wet >= 3) warn.push(`${f.id} "${f.name}" sits mostly in water`);
  if (f.water && !isWater(atlas, f.at) && !f.poly.some((p) => isWater(atlas, p))) warn.push(`${f.id} is marked water but is fully on land`);
}
for (let i = 0; i < footprints.length; i++) for (let j = i + 1; j < footprints.length; j++) {
  const a = footprints[i], b = footprints[j];
  if (a.bb.x1 < b.bb.x0 || b.bb.x1 < a.bb.x0 || a.bb.y1 < b.bb.y0 || b.bb.y1 < a.bb.y0) continue;
  if (convexOverlap(a.poly, b.poly)) warn.push(`overlap: ${a.id} × ${b.id}`);
}
const lineSets = [
  ...atlas.roads.map((r) => ({ id: r.id, line: r.line, buf: { freeway: 0.07, highway: 0.05, road: 0.035 }[r.class] ?? 0.04, road: true })),
  ...atlas.rail.map((r) => ({ id: r.id, line: r.line, buf: 0.08 })),
  ...atlas.terrain.rivers.map((r) => ({ id: r.name, line: r.line, buf: r.width / 2 + 0.04, river: true })),
];
for (const L of lineSets) L.bb = bbox(L.line);
for (const f of footprints) {
  for (const L of lineSets) {
    if (!L.river) continue;
    if (distLine(f.at, L.line) < L.buf) warn.push(`${f.id} centre lies on ${L.id}`);
  }
}
const allTargets = new Set([...footprints.map((f) => f.id), ...atlas.pois.map((p) => p.id), ...atlas.features.map((f) => f.id)]);
for (const [v, sites] of Object.entries(atlas.venue_sites || {})) for (const s of sites) if (!allTargets.has(s)) errors.push(`venue_sites ${v} → unknown site ${s}`);
const unmapped = venues.filter(([id]) => !(atlas.venue_sites || {})[id]).map(([id, name]) => `${id} ${name}`);

// ---------- core program (owner list of what every city has) ----------
const CP = atlas.core_program || { sites: [], services: { per_500k: {}, zones: {} }, names: { saint: ['St. Mary\'s'], fort: ['Hallam'] } };
const cityCentre = Object.fromEntries(atlas.cities.map((c) => [c.id, centroid(c.districts.flatMap((d) => d.poly))]));
const poolI = { saint: 0, fort: 0 };
function coreName(item, idx, city, districtName) {
  let s = item.name[Math.min(idx, item.name.length - 1)];
  for (const tok of ['saint', 'fort']) if (s.includes(`{${tok}}`)) s = s.replace(`{${tok}}`, CP.names[tok][poolI[tok]++ % CP.names[tok].length]);
  return s.replace('{city}', city.name).replace('{district}', districtName || city.name).replace('{n}', String(idx + 1));
}
const haveOf = (cid, item) => footprints.filter((f) => f.kind === 'landmark' && f.city === cid && item.types.includes(f.type)).length;
const coreLog = {}; // city → key → { need, have, auto, short }
const logCore = (cid, item, have, auto) => { ((coreLog[cid] ||= {})[item.key] = { label: item.label, need: item.count, have, auto, short: Math.max(0, item.count - have - auto) }); };
// edge sites: open land just outside the city (military bases, airport, cemetery, utilities, trailer park)
// v2: they also keep clear of the roads and rail the street plans add
const planLines = atlas.version >= 2 ? atlas.cities.flatMap((c) => {
  const f = path.join(ATLAS_DIR, 'streets', `${c.id}.json`);
  if (!fs.existsSync(f)) return [];
  const p = JSON.parse(fs.readFileSync(f, 'utf8'));
  return [...(p.roads || []).map((r) => ({ line: r.line, buf: r.class === 'freeway' ? 0.08 : 0.05 })), ...(p.rail || []).map((r) => ({ line: r.line, buf: 0.08 }))];
}) : [];
for (const city of atlas.cities) {
  const dpoly = city.districts.map((d) => d.poly), cb = bbox(dpoly.flat());
  for (const item of CP.sites.filter((s) => s.place === 'edge')) {
    const have = haveOf(city.id, item); let auto = 0;
    const [w, h] = item.size, [r0, r1] = item.ring, picked = [];
    for (let k = have; k < item.count; k++) {
      let best = null;
      for (const strict of [true, false]) { if (best) break;
      for (let y = cb.y0 - r1; y <= cb.y1 + r1; y += 0.4) for (let x = cb.x0 - r1; x <= cb.x1 + r1; x += 0.4) {
        const p = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
        if (dpoly.some((d) => pip(p, d))) continue;
        const dEdge = Math.min(...dpoly.map((d) => distLine(p, [...d, d[0]])));
        if (dEdge < r0 || dEdge > r1) continue;
        const seed = hash32(`${city.id}:${item.key}:${p}`), angle = ((seed % 5) - 2) * 10;
        const poly = rectPoly(p, [w, h], angle);
        if ([p, ...poly].some((q) => { const t = terrainAt(atlas, q); return t === 'water' || t === 'city' || t === 'mountains'; })) continue;
        if (poly.some((q) => atlas.cities.some((c2) => c2.districts.some((d) => distLine(q, [...d.poly, d.poly[0]]) < 0.3)))) continue;
        if (poly.some((q) => coastDist(atlas, q) < 0.2)) continue;
        if (strict && atlas.cities.some((c2) => c2.id !== city.id && c2.districts.some((d) => distLine(p, [...d.poly, d.poly[0]]) < dEdge))) continue;
        const bb = bbox(poly);
        if (near({ x0: bb.x0 - 0.2, y0: bb.y0 - 0.2, x1: bb.x1 + 0.2, y1: bb.y1 + 0.2 }, footprints).some((f) => convexOverlap(poly, f.poly))) continue;
        if (lineSets.some((L) => distLine(p, L.line) < Math.max(w, h) / 2 + L.buf)) continue;
        if (planLines.some((L) => distLine(p, L.line) < Math.max(w, h) / 2 + L.buf)) continue;
        const road = Math.min(...atlas.roads.map((r) => distLine(p, r.line)));
        if (road > 3) continue;
        if (picked.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < (item.count > 1 ? 5 : 0))) continue;
        const score = dEdge + road * 0.5 + (seed % 1000) / 1000;
        if (!best || score < best.score) best = { score, p, poly, angle };
      } }
      if (!best) break;
      picked.push(best.p);
      const f = { kind: 'landmark', id: `${city.id}-${item.key}${item.count > 1 ? k + 1 : ''}`, city: city.id, name: coreName(item, k, city), type: item.types[0],
        tier: item.tier || 'core', at: best.p, size: [w, h], angle: best.angle, poly: best.poly, auto: true, core: item.key };
      f.bb = bbox(f.poly); f.km2 = area(f.poly); f.cls = sizeClass(atlas, f.km2);
      footprints.push(f); auto++;
    }
    logCore(city.id, item, have, auto);
  }
}

// ---------- v2: street plans → streets, blocks, lots (pipeline/atlas/streets-city.mjs) ----------
const HERE = path.dirname(fileURLToPath(import.meta.url));
const STREETS_DIR = path.join(BUILD_DIR, 'streets');
const streetCity = {};
if (atlas.version >= 2) {
  fs.mkdirSync(STREETS_DIR, { recursive: true });
  const edgeFile = path.join(STREETS_DIR, 'edge_sites.json');
  const edge = footprints.filter((f) => f.auto && !f.fromLot).map(({ bb, ...f }) => f);
  fs.writeFileSync(edgeFile, JSON.stringify(edge));
  const code = ['streets.mjs', 'streets-city.mjs', 'lib.mjs'].map((f) => fs.readFileSync(path.join(HERE, f), 'utf8')).join('\n');
  const atlasText = fs.readFileSync(path.join(ATLAS_DIR, 'atlas.json'), 'utf8');
  const run = promisify(execFile);
  await Promise.all(atlas.cities.map(async (city) => {
    const planFile = path.join(ATLAS_DIR, 'streets', `${city.id}.json`);
    if (!fs.existsSync(planFile)) { errors.push(`atlas v${atlas.version}: no street plan channel/atlas/streets/${city.id}.json`); return; }
    const inputs = createHash('sha1').update(code + atlasText + fs.readFileSync(planFile, 'utf8') + JSON.stringify(edge.filter((f) => f.city === city.id))).digest('hex').slice(0, 16);
    const out = path.join(STREETS_DIR, `${city.id}.json`);
    let data = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : null;
    if (!data || data.inputs !== inputs) {
      const t = Date.now();
      await run(process.execPath, [path.join(HERE, 'streets-city.mjs'), city.id, `--edge=${edgeFile}`, `--inputs=${inputs}`, ...(NO_PNG ? ['--no-png'] : [])], { maxBuffer: 1 << 26 });
      data = JSON.parse(fs.readFileSync(out, 'utf8'));
      console.log(`  streets ${city.id}: generated (${((Date.now() - t) / 1000).toFixed(0)} s)`);
    }
    streetCity[city.id] = data;
  }));
}

// ---------- lots ----------
const lots = [];
const venueEarly = {};
for (const [v, sites] of Object.entries(atlas.venue_sites || {})) for (const s of sites) (venueEarly[s] ||= []).push(v);
const claimed = new Set(); // footprints that took a street lot
function streetLots(city, data) {
  const fpById = new Map(footprints.map((f) => [f.id, f]));
  for (const l of data.lots) {
    const f = l.landmark ? fpById.get(l.landmark) : null;
    const lot = { id: f ? f.id : l.id, city: city.id, district: l.district, zone: l.zone, kind: f ? f.kind : l.kind, cls: l.cls, km2: l.km2 };
    if (f) {
      Object.assign(lot, { name: f.name, type: f.type || null, tier: f.tier || null, caps: f.caps, hosts: f.hosts, venues: venueEarly[f.id],
        filler: f.kind === 'reserve' ? { kind: f.filler, seed: hash32(f.id) } : undefined });
      claimed.add(f.id);
    } else if (l.kind === 'landmark') {
      Object.assign(lot, { name: l.name, type: l.type, tier: l.tier || 'core', auto: true, core: l.core, was: l.filler?.kind });
      const ff = { kind: 'landmark', id: l.id, city: city.id, name: l.name, type: l.type, tier: lot.tier, at: centroid(l.poly), poly: l.poly, auto: true, core: l.core, fromLot: true, street: true };
      ff.bb = bbox(ff.poly); ff.km2 = l.km2; ff.cls = l.cls; ff.size = [Math.sqrt(l.km2), Math.sqrt(l.km2)];
      footprints.push(ff);
    } else {
      lot.filler = l.filler;
      if (l.name) lot.name = l.name;
      if (l.park) lot.park = true;
      if (l.service) lot.service = true;
    }
    lot.poly = l.poly;
    lots.push(lot);
  }
}
function near(bb, list) { return list.filter((f) => !(f.bb.x1 < bb.x0 || bb.x1 < f.bb.x0 || f.bb.y1 < bb.y0 || bb.y1 < f.bb.y0)); }
const hash = new Map(); // 1 km buckets of accepted lots
const bucketKeys = (bb) => { const k = []; for (let x = Math.floor(bb.x0); x <= Math.floor(bb.x1); x++) for (let y = Math.floor(bb.y0); y <= Math.floor(bb.y1); y++) k.push(`${x},${y}`); return k; };
const r3 = (v) => Math.round(v * 1000) / 1000;

for (const city of atlas.cities) {
  if (streetCity[city.id]) { streetLots(city, streetCity[city.id]); continue; }
  for (const d of city.districts) {
    const s = d.grid.size, gap = Math.max(0.025, s * 0.12), a = (d.grid.angle * Math.PI) / 180;
    const c0 = centroid(d.poly), cos = Math.cos(a), sin = Math.sin(a);
    const toW = ([u, v]) => [c0[0] + u * cos - v * sin, c0[1] + u * sin + v * cos];
    const toL = ([x, y]) => { const dx = x - c0[0], dy = y - c0[1]; return [dx * cos + dy * sin, -dx * sin + dy * cos]; };
    const lb = bbox(d.poly.map(toL));
    const dbb = bbox(d.poly);
    const fpNear = near({ x0: dbb.x0 - 1, y0: dbb.y0 - 1, x1: dbb.x1 + 1, y1: dbb.y1 + 1 }, footprints);
    const lnNear = near({ x0: dbb.x0 - 1, y0: dbb.y0 - 1, x1: dbb.x1 + 1, y1: dbb.y1 + 1 }, lineSets);
    let n = 0;
    for (let v = Math.floor(lb.y0 / s) * s; v < lb.y1; v += s) {
      for (let u = Math.floor(lb.x0 / s) * s; u < lb.x1; u += s) {
        const h = (s - gap) / 2, cu = u + s / 2, cv = v + s / 2;
        const poly = [[cu - h, cv - h], [cu + h, cv - h], [cu + h, cv + h], [cu - h, cv + h]].map(toW);
        const ctr = toW([cu, cv]);
        if (!pip(ctr, d.poly) || !poly.every((p) => pip(p, d.poly))) continue;
        if (poly.some((p) => isWater(atlas, p)) || isWater(atlas, ctr)) continue;
        if (lnNear.some((L) => distLine(ctr, L.line) < s * 0.72 + L.buf)) continue;
        const bb = bbox(poly);
        if (near(bb, fpNear).some((f) => convexOverlap(poly, f.poly))) continue;
        const keys = bucketKeys(bb);
        const others = new Set(keys.flatMap((k) => hash.get(k) || []));
        if ([...others].some((o) => convexOverlap(poly, o.poly))) continue;
        n++;
        const id = `${city.id}-${d.code}-${String(n).padStart(3, '0')}`;
        const km2 = area(poly), cls = sizeClass(atlas, km2);
        const table = atlas.fillers[d.zone]?.[cls] || atlas.fillers[d.zone]?.M;
        const seed = hash32(id);
        const lot = { id, city: city.id, district: d.code, zone: d.zone, kind: 'filler', cls, km2: r3(km2),
          filler: { kind: weighted(mulberry32(seed), table), seed }, poly: poly.map(([x, y]) => [r3(x), r3(y)]) };
        lots.push(lot);
        for (const k of keys) { if (!hash.has(k)) hash.set(k, []); hash.get(k).push(lot); }
      }
    }
  }
}
// core program: lot sites (convert filler lots into named core landmarks)
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function spreadPick(cands, existing, n, { center = null, minGap = 0.6 } = {}) {
  const out = [];
  const pool = cands.map((l) => ({ l, c: centroid(l.poly), h: hash32(l.id), dmin: Infinity, used: false }));
  const any = () => existing.length + out.length > 0;
  for (const p of existing) for (const q of pool) q.dmin = Math.min(q.dmin, dist2(p, q.c));
  for (let k = 0; k < n; k++) {
    let best = null, bs = -Infinity;
    for (const q of pool) {
      if (q.used || (any() && q.dmin < minGap)) continue;
      const s = center ? -dist2(center, q.c) + (q.h % 100) / 1e4 : (any() ? q.dmin : 0) + (q.h % 1000) / 1e5;
      if (s > bs) { bs = s; best = q; }
    }
    if (!best) break;
    best.used = true; out.push(best.l);
    for (const q of pool) if (!q.used) q.dmin = Math.min(q.dmin, dist2(best.c, q.c));
  }
  return out;
}
for (const city of atlas.cities) {
  if (streetCity[city.id]) {
    for (const item of CP.sites.filter((s) => s.place === 'lot')) {
      const auto = footprints.filter((f) => f.street && f.city === city.id && f.core === item.key).length;
      logCore(city.id, item, haveOf(city.id, item) - auto, auto);
    }
    continue;
  }
  const distName = Object.fromEntries(city.districts.map((d) => [d.code, d.name]));
  for (const item of CP.sites.filter((s) => s.place === 'lot')) {
    const have = haveOf(city.id, item);
    const need = Math.max(0, item.count - have);
    let auto = 0;
    if (need) {
      const cands = lots.filter((l) => l.kind === 'filler' && l.city === city.id && item.zones.includes(l.zone) && item.sizes.includes(l.cls));
      const existing = footprints.filter((f) => f.city === city.id && item.types.includes(f.type)).map((f) => f.at);
      const zoneD = city.districts.filter((d) => d.zone === item.zones[0]);
      const center = item.prefer === 'center' ? centroid((zoneD.length ? zoneD : city.districts).flatMap((d) => d.poly)) : null;
      for (const l of spreadPick(cands, existing, need, { center })) {
        const idx = have + auto;
        Object.assign(l, { kind: 'landmark', tier: item.tier || 'core', type: item.types[0], name: coreName(item, idx, city, distName[l.district]),
          auto: true, core: item.key, was: l.filler.kind });
        delete l.filler;
        const f = { kind: 'landmark', id: l.id, city: city.id, name: l.name, type: l.type, tier: l.tier, at: centroid(l.poly), poly: l.poly, auto: true, core: item.key, fromLot: true };
        f.bb = bbox(f.poly); f.km2 = l.km2; f.cls = l.cls; f.size = [Math.sqrt(l.km2), Math.sqrt(l.km2)];
        footprints.push(f); auto++;
      }
    }
    logCore(city.id, item, have, auto);
  }
}
// services: many small/medium businesses per city (quota per 500k people)
const serviceCount = {};
for (const city of atlas.cities) {
  if (streetCity[city.id]) {
    for (const [k, [want, got]] of Object.entries(streetCity[city.id].services || {})) (serviceCount[city.id] ||= {})[k] = { want, got };
    continue;
  }
  const scale = city.population / 500000;
  for (const [kind, base] of Object.entries(CP.services?.per_500k || {})) {
    const q = Math.max(1, Math.round(base * scale));
    const cands = lots.filter((l) => l.kind === 'filler' && !l.service && l.city === city.id && (CP.services.zones[kind] || []).includes(l.zone) && (l.cls === 'S' || l.cls === 'M'));
    const got = spreadPick(cands, [], q, { minGap: 0 });
    for (const l of got) { l.filler.kind = kind; l.service = true; }
    (serviceCount[city.id] ||= {})[kind] = { want: q, got: got.length };
  }
}

const venueOf = {};
for (const [v, sites] of Object.entries(atlas.venue_sites || {})) for (const s of sites) (venueOf[s] ||= []).push(v);
for (const f of footprints) {
  if (f.fromLot || claimed.has(f.id)) continue;
  lots.push({ id: f.id, city: f.city ?? null, district: null, zone: null, kind: f.kind, cls: f.cls, km2: r3(f.km2), name: f.name,
    type: f.type || null, tier: f.tier || null, caps: f.caps, hosts: f.hosts, venues: venueOf[f.id], auto: f.auto, core: f.core,
    filler: f.kind === 'reserve' ? { kind: f.filler, seed: hash32(f.id) } : undefined,
    poly: f.poly.map(([x, y]) => [r3(x), r3(y)]) });
}

// ---------- exposure from usage ----------
const RANK = { none: 0, background: 1, featured: 2 };
const exposure = {};
for (const [ep, e] of Object.entries(usage.episodes || {})) {
  for (const [lot, lvl] of Object.entries(e.lots || {})) {
    if (!(lvl in RANK)) errors.push(`usage ${ep}: bad exposure "${lvl}" for ${lot}`);
    if ((RANK[lvl] ?? 0) > (RANK[exposure[lot]] ?? 0)) exposure[lot] = lvl;
  }
}
const byId = new Map(lots.map((l) => [l.id, l]));
for (const [lot, lvl] of Object.entries(exposure)) {
  if (!byId.has(lot)) errors.push(`usage names lot ${lot} (${lvl}) but this build no longer has it — a district edit renumbered or removed a used lot`);
  else byId.get(lot).exposure = lvl;
}

// ---------- trips ----------
const S = atlas.speeds;
const trips = atlas.trips.map((t) => {
  let km = 0;
  for (const [rid, a, b] of t.legs) km += lengthAlong(atlas.roads.find((r) => r.id === rid).line, a, b);
  return { name: t.name, km, car_h: km / S.car_kmh, foot_d: km / S.foot_km_day, bike_d: km / S.bike_km_day };
});

// ---------- write data ----------
fs.mkdirSync(path.join(BUILD_DIR, 'maps'), { recursive: true });
const lotsOut = { version: atlas.version, status: atlas.status, generated: new Date().toISOString().slice(0, 10), count: lots.length };
fs.writeFileSync(path.join(BUILD_DIR, 'lots.json'),
  JSON.stringify(lotsOut).slice(0, -1) + ',"lots":[\n' + lots.map((l) => JSON.stringify(l)).join(',\n') + '\n]}\n');
let freezeMaps = null;
if (!/^draft/i.test(atlas.status || '')) {
  const vdir = path.join(ATLAS_DIR, 'versions', `v${atlas.version}`);
  if (!fs.existsSync(vdir)) {
    fs.mkdirSync(vdir, { recursive: true });
    fs.copyFileSync(path.join(ATLAS_DIR, 'atlas.json'), path.join(vdir, 'atlas.json'));
    fs.copyFileSync(path.join(BUILD_DIR, 'lots.json'), path.join(vdir, 'lots.json'));
    if (Object.keys(streetCity).length) {
      fs.mkdirSync(path.join(vdir, 'streets', 'plans'), { recursive: true });
      for (const cid of Object.keys(streetCity)) {
        fs.copyFileSync(path.join(ATLAS_DIR, 'streets', `${cid}.json`), path.join(vdir, 'streets', 'plans', `${cid}.json`));
        fs.copyFileSync(path.join(STREETS_DIR, `${cid}.json`), path.join(vdir, 'streets', `${cid}.json`));
      }
    }
    freezeMaps = vdir;
  } else if (fs.readFileSync(path.join(vdir, 'atlas.json'), 'utf8') !== fs.readFileSync(path.join(ATLAS_DIR, 'atlas.json'), 'utf8')) {
    errors.push(`atlas v${atlas.version} is frozen in versions/ and atlas.json changed — bump "version" and add a changelog line`);
  } else if (Object.keys(streetCity).some((cid) => !fs.existsSync(path.join(vdir, 'streets', 'plans', `${cid}.json`))
      || fs.readFileSync(path.join(vdir, 'streets', 'plans', `${cid}.json`), 'utf8') !== fs.readFileSync(path.join(ATLAS_DIR, 'streets', `${cid}.json`), 'utf8'))) {
    errors.push(`atlas v${atlas.version} is frozen in versions/ and a street plan in channel/atlas/streets/ changed — bump "version" and add a changelog line`);
  } else {
    // same atlas.json, but a code change may still move generated lots: the frozen lots must come out identical
    const sig = (l) => [l.kind, l.name || '', l.filler?.kind || '', l.type || '', JSON.stringify(l.poly)].join('|');
    const frozen = new Map(JSON.parse(fs.readFileSync(path.join(vdir, 'lots.json'), 'utf8')).lots.map((l) => [l.id, sig(l)]));
    const now = new Map(lots.map((l) => [l.id, sig(l)]));
    const diff = [...new Set([...frozen.keys(), ...now.keys()])].filter((id) => frozen.get(id) !== now.get(id));
    if (diff.length) errors.push(`atlas v${atlas.version}: ${diff.length} lots differ from the frozen versions/v${atlas.version}/lots.json (e.g. ${diff.slice(0, 5).join(', ')}) — the build code changed the city; bump "version" + changelog, or revert the code change`);
  }
}

// ---------- SVG ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const FILL = {
  office_tower: '#8e9aaf', mixed_midrise: '#a9b3c6', plaza: '#e9dfc4', parking_garage: '#b3b3b3', parking_lot: '#d2d2d2',
  construction_site: '#e5c58c', shops_row: '#e8ab78', diner: '#e8ab78', gas_station: '#e09a68', strip_mall: '#ebb58b',
  big_box_store: '#de9f6c', apartment_block: '#d6a49c', rowhouses: '#e3bdb2', corner_shop: '#e8ab78', pocket_park: '#acd391',
  houses: '#f1d4ae', church: '#d6c1e0', park: '#9ccc82', sports_fields: '#b9de90', sports_court: '#b9de90', field: '#e1e9a8',
  workshop: '#aaa59b', warehouse: '#9e988c', factory_shed: '#8f887d', truck_yard: '#bfb9ac', vacant_lot: '#dbd3c1', yard: '#c6bfb0',
  container_yard: '#84a9b9',
  // named small / medium businesses (services quota)
  restaurant: '#f39c12', cafe: '#b9770e', bar: '#8e44ad', bank: '#1f618d', hotel: '#c0392b', motel: '#e74c3c', garage: '#5d6d7e',
  car_dealer: '#2e86c1', supermarket: '#27ae60', hardware_store: '#a04000', gun_store: '#17202a', pharmacy: '#16a085', clinic: '#48c9b0',
  dental_clinic: '#76d7c4', vet_clinic: '#a3e4d7', gym: '#d35400', parish_church: '#9b59b6', barbershop: '#f1948a', bakery: '#f5cba7', water_tower: '#5dade2',
};
const ZONE = { downtown: '#c9b8ae', commercial: '#ecc7a3', residential_dense: '#ead0c6', residential: '#f4e3cd', industrial: '#c9c4b8', port: '#bccfd8' };
const TIER = { mega: '#c0392b', core: '#2c3e50', special: '#7d3c98' };
function smooth(poly, T, closed = true) {
  const p = poly.map(T), n = p.length;
  if (n < 3) return 'M' + p.map((q) => q.join(',')).join('L');
  let d = `M${fmt(p[0][0])},${fmt(p[0][1])}`;
  const get = (i) => p[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${fmt(c1[0])},${fmt(c1[1])} ${fmt(c2[0])},${fmt(c2[1])} ${fmt(p2[0])},${fmt(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const straight = (poly, T, closed = true) => 'M' + poly.map(T).map(([x, y]) => `${fmt(x)},${fmt(y)}`).join('L') + (closed ? 'Z' : '');
const label = (x, y, text, { size = 12, weight = 600, fill = '#222', anchor = 'middle', halo = '#fff', italic = false } = {}) =>
  `<text x="${fmt(x)}" y="${fmt(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''} stroke="${halo}" stroke-width="${Math.max(2, size / 4)}" paint-order="stroke" stroke-linejoin="round">${esc(text)}</text>`;
const DEFS = `<defs>
<pattern id="hatchM" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="8" fill="#cbbca6"/><line x1="0" y1="0" x2="0" y2="8" stroke="#b5a48a" stroke-width="2"/></pattern>
<pattern id="farm" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="10" height="10" fill="#f3e8b8"/><line x1="0" y1="0" x2="0" y2="10" stroke="#e6d792" stroke-width="3"/></pattern>
<pattern id="marsh" width="12" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#d3e5cd"/><path d="M2,7 h5 M6,3 h4" stroke="#8fb58b" stroke-width="1.2"/></pattern>
<pattern id="reserve" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fff6c9"/><line x1="0" y1="0" x2="0" y2="10" stroke="#2e8b57" stroke-width="2.5"/></pattern>
</defs>`;

function terrainLayer(T, k) {
  const t = atlas.terrain, out = [];
  out.push(`<path d="${smooth(t.sea, T)}" fill="#8fbcd4"/>`);
  for (const l of t.land_over_sea) out.push(`<path d="${smooth(l.poly, T)}" fill="#efe8d4" stroke="#7aa9c2" stroke-width="1.2"/>`);
  for (const f of t.farmland) out.push(`<path d="${smooth(f.poly, T)}" fill="url(#farm)" opacity="0.9"/>`);
  for (const f of t.marsh) out.push(`<path d="${smooth(f.poly, T)}" fill="url(#marsh)"/>`);
  for (const f of t.forest) out.push(`<path d="${smooth(f.poly, T)}" fill="#a3c993"/>`);
  for (const f of t.hills) out.push(`<path d="${smooth(f.poly, T)}" fill="#dfcda5" stroke="#c4ad7e" stroke-width="1" stroke-dasharray="3 3"/>`);
  out.push(`<path d="${smooth(t.mountains, T)}" fill="url(#hatchM)"/>`);
  out.push(`<path d="${smooth(t.sea, T)}" fill="none" stroke="#6f9fbb" stroke-width="1.4"/>`);
  for (const l of t.lakes) out.push(`<path d="${smooth(l.poly, T)}" fill="#8fbcd4" stroke="#6f9fbb"/>`);
  return out.join('\n');
}
// rivers are drawn straight (the same line the lots are cut against) and on top of the district fills
const riversLayer = (T, k) => atlas.terrain.rivers.map((r) => `<path d="${straight(r.line, T, false)}" fill="none" stroke="#7fb3d1" stroke-width="${Math.max(1.5, r.width * k)}" stroke-linecap="round" stroke-linejoin="round"/>`).join('\n');
function networkLayer(T, k, { metro = false } = {}) {
  const out = [], W = (km, min) => Math.max(min, km * k);
  for (const r of atlas.roads) {
    const w = { freeway: W(0.06, 3), highway: W(0.045, 2.2), road: W(0.03, 1.3) }[r.class];
    out.push(`<path d="${straight(r.line, T, false)}" fill="none" stroke="#fff" stroke-width="${w + 2}" stroke-linejoin="round"/>`);
    out.push(`<path d="${straight(r.line, T, false)}" fill="none" stroke="${{ freeway: '#d35400', highway: '#e67e22', road: '#b9770e' }[r.class]}" stroke-width="${w}" stroke-linejoin="round"/>`);
  }
  for (const r of atlas.rail) out.push(`<path d="${straight(r.line, T, false)}" fill="none" stroke="#2d2d2d" stroke-width="${W(0.025, 1.6)}" stroke-dasharray="7 4"/>`);
  for (const f of atlas.features) {
    const d = straight(f.line, T, false);
    if (f.type === 'bridge' || f.type === 'causeway') out.push(`<path d="${d}" fill="none" stroke="#4a4a4a" stroke-width="${W(0.09, 5)}" stroke-linecap="butt"/><path d="${d}" fill="none" stroke="#f5f5f5" stroke-width="${W(0.04, 2)}"/>`);
    else if (f.type === 'tunnel') out.push(`<path d="${d}" fill="none" stroke="#222" stroke-width="${W(0.05, 3)}" stroke-dasharray="3 3"/>`);
    else if (f.type === 'pass') out.push(`<path d="${d}" fill="none" stroke="#8e44ad" stroke-width="${W(0.03, 2)}" stroke-dasharray="1 4" stroke-linecap="round"/>`);
  }
  if (metro) for (const c of atlas.cities) for (const m of c.metro || []) {
    out.push(`<path d="${straight(m.line, T, false)}" fill="none" stroke="#fff" stroke-width="${W(0.035, 2.5) + 2}" opacity="0.7"/>`);
    out.push(`<path d="${straight(m.line, T, false)}" fill="none" stroke="${m.color}" stroke-width="${W(0.035, 2.5)}" stroke-dasharray="${/cable/.test(m.kind) ? '2 4' : '14 7'}" opacity="0.95"/>`);
    for (const [name, x, y] of m.stations) { const [px, py] = T([x, y]); out.push(`<circle cx="${fmt(px)}" cy="${fmt(py)}" r="4" fill="#fff" stroke="${m.color}" stroke-width="2"/>`); }
  }
  return out.join('\n');
}

// --- world map ---
function worldSvg() {
  const k = 10, MW = atlas.world.w * k, MH = atlas.world.h * k, PW = 560, T = ([x, y]) => [x * k, y * k];
  const o = [`<svg xmlns="http://www.w3.org/2000/svg" width="${MW + PW}" height="${MH}" viewBox="0 0 ${MW + PW} ${MH}" font-family="Segoe UI, Arial, sans-serif">`, DEFS,
    `<rect width="${MW}" height="${MH}" fill="#efe8d4"/>`, terrainLayer(T, k)];
  for (const c of atlas.cities) for (const d of c.districts) o.push(`<path d="${straight(d.poly, T)}" fill="${ZONE[d.zone]}" stroke="#8b7d6b" stroke-width="0.8"/>`);
  o.push(riversLayer(T, k));
  for (const f of footprints) if (f.kind === 'reserve') o.push(`<path d="${straight(f.poly, T)}" fill="url(#reserve)" stroke="#2e8b57" stroke-width="0.8"/>`);
  o.push(networkLayer(T, k));
  for (const f of footprints) {
    if (f.kind !== 'landmark') continue;
    const [x, y] = T(f.at), rural = !f.city;
    if (f.tier === 'mega' || rural) {
      o.push(`<path d="${straight(f.poly, T)}" fill="${TIER[f.tier]}" stroke="#fff" stroke-width="0.6"/>`);
      o.push(`<rect x="${fmt(x - 3)}" y="${fmt(y - 3)}" width="6" height="6" fill="${TIER[f.tier]}" stroke="#fff" stroke-width="1"/>`);
    }
    const right = x > MW - 190;
    if (!f.auto && (rural || (f.tier === 'mega' && Math.max(...f.size) >= 0.8))) o.push(label(right ? x - 6 : x + 6, y - 5, f.name.replace(/ \(.*\)$/, ''), { size: 10, weight: 500, anchor: right ? 'end' : 'start', fill: '#5a1f16' }));
  }
  for (const p of atlas.pois) { const [x, y] = T(p.at), right = x > MW - 190; o.push(`<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#444" stroke-width="1.2"/>`, label(right ? x - 5 : x + 5, y + 4, p.name, { size: 9, weight: 400, anchor: right ? 'end' : 'start', fill: '#333' })); }
  for (const pk of atlas.terrain.peaks) { const [x, y] = T(pk.at); o.push(`<path d="M${x - 7},${y + 6}L${x},${y - 7}L${x + 7},${y + 6}Z" fill="#6d5c48"/>`, label(x, y + 18, `${pk.name} ${pk.m} m`, { size: 10, fill: '#4a3b2b' })); }
  for (const t of [...atlas.terrain.forest, ...atlas.terrain.hills, ...atlas.terrain.farmland, ...atlas.terrain.marsh]) { const [x, y] = T(centroid(t.poly)); o.push(label(x, y, t.name, { size: 12, weight: 400, italic: true, fill: '#4c5a3c', halo: 'rgba(255,255,255,0.6)' })); }
  for (const r of atlas.terrain.rivers) { const m = r.line[Math.floor(r.line.length * 0.55)]; const [x, y] = T(m); o.push(label(x + 8, y, r.name, { size: 10, italic: true, fill: '#2f6f99', anchor: 'start' })); }
  for (const f of atlas.features) if (['bridge', 'causeway', 'pass'].includes(f.type) && lineLength(f.line) > 2) { const [x, y] = T(centroid(f.line)); o.push(label(x + 8, y + 3, f.name.replace(/ \(.*\)$/, ''), { size: 9, anchor: 'start', fill: '#333' })); }
  for (const c of atlas.cities) { const [x, y] = T(c.label_at); o.push(label(x, y, c.name.toUpperCase(), { size: 26, weight: 800, fill: '#1f1f1f' }), label(x, y + 17, `pop. ${(c.population / 1e6).toFixed(2)} M · ${c.theme.split(' — ')[0]}`, { size: 11, weight: 500, fill: '#444' })); }
  for (const e of atlas.exits) {
    const [x, y] = T(e.at), anchor = x > MW - 100 ? 'end' : x < 100 ? 'start' : 'middle';
    o.push(label(anchor === 'end' ? MW - 8 : anchor === 'start' ? 8 : x, Math.min(Math.max(y + (y < 5 ? 16 : -6), 14), MH - 8), '⇢ ' + e.name, { size: 10, fill: '#7b241c', anchor }));
  }
  o.push(label(...T([104, 104]), 'Bellhaven Bay', { size: 15, weight: 500, italic: true, fill: '#2f6f99', halo: 'none' }));
  o.push(label(...T([40, 116]), 'The Grey Sea', { size: 17, weight: 500, italic: true, fill: '#2f6f99', halo: 'none' }));
  o.push(label(...T([112.6, 83.2]), 'The Narrows', { size: 10, italic: true, fill: '#2f6f99', anchor: 'end' }));
  // scale + north
  o.push(`<g transform="translate(30,${MH - 30})"><rect width="${10 * k}" height="6" fill="#222"/><rect x="${5 * k}" width="${5 * k}" height="6" fill="#fff" stroke="#222"/>${label(0, -6, '0', { size: 10, anchor: 'start' })}${label(10 * k, -6, '10 km', { size: 10 })}</g>`);
  o.push(`<g transform="translate(${MW - 40},40)"><path d="M0,-22L8,10L0,4L-8,10Z" fill="#222"/>${label(0, 26, 'N', { size: 13 })}</g>`);
  // panel
  let y = 40; const X = MW + 24;
  o.push(`<rect x="${MW}" y="0" width="${PW}" height="${MH}" fill="#fbfaf6" stroke="#ccc"/>`);
  o.push(label(X, y, `${atlas.region} — World Atlas v${atlas.version}`, { size: 22, weight: 800, anchor: 'start' })); y += 22;
  o.push(label(X, y, atlas.status, { size: 11, weight: 400, anchor: 'start', fill: '#a04000' })); y += 30;
  const leg = [['#d35400', 'Freeway'], ['#e67e22', 'Highway'], ['#b9770e', 'Road'], ['#2d2d2d', 'Railway (dashed)'], ['#4a4a4a', 'Bridge / causeway'], ['#c0392b', 'Mega landmark'], ['#7d3c98', 'Special landmark'], ['#2e8b57', 'Reserve land (hatched)']];
  for (const [c, t] of leg) { o.push(`<rect x="${X}" y="${y - 10}" width="22" height="10" fill="${c}"/>`, label(X + 30, y, t, { size: 12, weight: 400, anchor: 'start' })); y += 18; }
  y += 14; o.push(label(X, y, 'Trips (road distance · car · on foot · bicycle)', { size: 14, weight: 700, anchor: 'start' })); y += 20;
  for (const t of trips) { o.push(label(X, y, t.name, { size: 11, weight: 600, anchor: 'start' })); y += 15; o.push(label(X + 12, y, `${fmt(t.km, 0)} km · ${fmt(t.car_h, 1)} h by car · ${fmt(t.foot_d, 1)} days on foot · ${fmt(t.bike_d, 1)} days by bike`, { size: 11, weight: 400, anchor: 'start', fill: '#444' })); y += 19; }
  y += 10; o.push(label(X, y, 'Cities', { size: 14, weight: 700, anchor: 'start' })); y += 20;
  for (const c of atlas.cities) { o.push(label(X, y, `${c.name} — ${c.theme}`, { size: 11, weight: 500, anchor: 'start' })); y += 17; }
  y += 10; o.push(label(X, y, `Lots: ${lots.filter((l) => l.kind === 'filler').length} filler · ${atlas.landmarks.length} landmarks · ${atlas.reserves.length} reserves`, { size: 11, weight: 400, anchor: 'start' })); y += 16;
  o.push(label(X, y, `Venues mapped: ${Object.keys(atlas.venue_sites).length}/${venues.length} (Content Tracker → Venues)`, { size: 11, weight: 400, anchor: 'start' }));
  o.push('</svg>');
  return o.join('\n');
}

// --- city sheet ---
function citySheet(city) {
  const k = 80, pad = 0.8;
  const own = footprints.filter((f) => f.city === city.id);
  const dpts = city.districts.flatMap((d) => d.poly);
  const dbb = bbox(dpts);
  const inView = own.filter((f) => f.kind === 'landmark' || (f.at[0] > dbb.x0 - 3 && f.at[0] < dbb.x1 + 3 && f.at[1] > dbb.y0 - 3 && f.at[1] < dbb.y1 + 3));
  const bb = bbox([...dpts, ...inView.flatMap((f) => f.poly)]);
  const x0 = bb.x0 - pad, y0 = bb.y0 - pad, MW = (bb.x1 - bb.x0 + 2 * pad) * k, MH = (bb.y1 - bb.y0 + 2 * pad) * k, PW = 760;
  const T = ([x, y]) => [(x - x0) * k, (y - y0) * k];
  const H = '__H__';
  const o = [`<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(MW + PW, 0)}" height="${H}" viewBox="0 0 ${fmt(MW + PW, 0)} ${H}" font-family="Segoe UI, Arial, sans-serif">`, DEFS, `<rect width="100%" height="100%" fill="#fbfaf6"/>`,
    `<clipPath id="map"><rect width="${fmt(MW)}" height="${fmt(MH)}"/></clipPath><g clip-path="url(#map)">`, `<rect width="${fmt(MW)}" height="${fmt(MH)}" fill="#efe8d4"/>`, terrainLayer(T, k)];
  for (const d of city.districts) o.push(`<path d="${straight(d.poly, T)}" fill="${ZONE[d.zone]}" opacity="0.55" stroke="#7d6f5c" stroke-width="2" stroke-dasharray="8 5"/>`);
  o.push(riversLayer(T, k));
  for (const l of lots) if (l.kind === 'filler' && l.city === city.id) o.push(`<path d="${straight(l.poly, T)}" fill="${FILL[l.filler.kind] || '#ccc'}"${l.exposure === 'featured' ? ' stroke="#000" stroke-width="2"' : ''}/>`);
  o.push(networkLayer(T, k, { metro: true }));
  const numbered = inView.filter((f) => f.kind === 'landmark');
  numbered.forEach((f, i) => { f.no = i + 1; });
  for (const f of inView) {
    if (f.kind === 'reserve') o.push(`<path d="${straight(f.poly, T)}" fill="url(#reserve)" stroke="#2e8b57" stroke-width="2.5" stroke-dasharray="6 4"/>`);
    else o.push(`<path d="${straight(f.poly, T)}" fill="${TIER[f.tier]}" fill-opacity="0.82" stroke="#111" stroke-width="1.5"/>`);
  }
  for (const c of atlas.cities) for (const m of c.metro || []) for (const [name, x, y] of m.stations) { const [px, py] = T([x, y]); o.push(label(px + 7, py - 6, name, { size: 11, weight: 500, anchor: 'start', fill: m.color })); }
  for (const f of inView) {
    const [x, y] = T(f.at);
    if (f.kind === 'reserve') o.push(label(x, y + 5, f.id.split('-')[1], { size: 15, weight: 800, fill: '#1e6b3f' }));
    else o.push(`<circle cx="${fmt(x)}" cy="${fmt(y)}" r="11" fill="#fff" stroke="${TIER[f.tier]}" stroke-width="2.5"/>`, `<text x="${fmt(x)}" y="${fmt(y + 4.5)}" font-size="12" font-weight="800" text-anchor="middle" fill="#111">${f.no}</text>`);
  }
  for (const d of city.districts) { const [x, y] = T(centroid(d.poly)); o.push(label(x, y, d.name.toUpperCase(), { size: 26, weight: 800, fill: 'rgba(40,32,24,0.8)', halo: 'rgba(255,255,255,0.85)' })); }
  o.push(`<g transform="translate(24,${fmt(MH - 24)})"><rect width="${k}" height="7" fill="#222"/>${label(0, -6, '0', { size: 11, anchor: 'start' })}${label(k, -6, '1 km', { size: 11 })}</g>`);
  o.push('</g>');
  // panel
  const X = MW + 24; let y = 44;
  o.push(`<rect x="${fmt(MW)}" y="0" width="${PW}" height="${H}" fill="#fbfaf6" stroke="#ccc"/>`);
  o.push(label(X, y, `${city.name.toUpperCase()}  ·  ${city.id}`, { size: 30, weight: 800, anchor: 'start' })); y += 24;
  o.push(label(X, y, `${city.theme} · pop. ${(city.population / 1e6).toFixed(2)} M`, { size: 13, weight: 500, anchor: 'start', fill: '#555' })); y += 24;
  const words = city.summary.split(' '); let line = '';
  for (const w of words) { if ((line + ' ' + w).length > 100) { o.push(label(X, y, line.trim(), { size: 12, weight: 400, anchor: 'start', fill: '#333' })); y += 16; line = ''; } line += ' ' + w; }
  o.push(label(X, y, line.trim(), { size: 12, weight: 400, anchor: 'start', fill: '#333' })); y += 26;
  o.push(label(X, y, 'Landmarks (number on map · type · venue ids)', { size: 15, weight: 700, anchor: 'start' })); y += 18;
  for (const f of numbered) {
    const v = venueOf[f.id] ? '  [' + venueOf[f.id].join(' ') + ']' : '';
    o.push(`<circle cx="${X + 9}" cy="${y - 4}" r="8" fill="#fff" stroke="${TIER[f.tier]}" stroke-width="2"/>`, `<text x="${X + 9}" y="${y}" font-size="9" font-weight="800" text-anchor="middle">${f.no}</text>`);
    o.push(label(X + 24, y, `${f.name} · ${f.type}${v}`, { size: 11, weight: 500, anchor: 'start', halo: 'none' })); y += 17;
  }
  if (inView.some((q) => q.kind === 'reserve')) { y += 10; o.push(label(X, y, 'Reserve land (hatched): kept empty for future buildings', { size: 15, weight: 700, anchor: 'start' })); y += 18; }
  for (const f of inView.filter((q) => q.kind === 'reserve')) { o.push(label(X, y, `${f.id.split('-')[1]} · ${f.name} · ${f.cls} ${fmt(f.km2, 2)} km² · fits: ${f.caps.join(', ')} · now: ${f.filler}`, { size: 11, weight: 400, anchor: 'start', halo: 'none' })); y += 16; }
  y += 12; o.push(label(X, y, 'Filler lots (generated, swappable until featured)', { size: 15, weight: 700, anchor: 'start' })); y += 18;
  const cnt = {}; for (const l of lots) if (l.kind === 'filler' && l.city === city.id) cnt[l.filler.kind] = (cnt[l.filler.kind] || 0) + 1;
  const kinds = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
  kinds.forEach(([kd, n], i) => { const cx = X + (i % 3) * 245, cy = y + Math.floor(i / 3) * 17; o.push(`<rect x="${cx}" y="${cy - 10}" width="16" height="11" fill="${FILL[kd]}" stroke="#888" stroke-width="0.5"/>`, label(cx + 22, cy, `${kd.replace(/_/g, ' ')} (${n})`, { size: 11, weight: 400, anchor: 'start', halo: 'none' })); });
  y += Math.ceil(kinds.length / 3) * 17 + 14;
  o.push(label(X, y, 'Districts', { size: 15, weight: 700, anchor: 'start' })); y += 18;
  for (const d of city.districts) { o.push(label(X, y, `${d.name} — ${d.zone.replace('_', ' ')}`, { size: 11, weight: 400, anchor: 'start', halo: 'none' })); y += 15; }
  o.push('</svg>');
  const Hf = Math.round(Math.max(MH, y + 30));
  return { svg: o.join('\n').replaceAll('__H__', String(Hf)), w: Math.round(MW + PW), h: Hf };
}

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
function toPng(svgPath, w, h) {
  if (NO_PNG || !CHROME) return null;
  const png = svgPath.replace(/\.svg$/, '.png');
  try {
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(svgPath).href], { stdio: 'ignore', timeout: 90000 });
    return png;
  } catch (e) { warn.push(`PNG failed for ${path.basename(svgPath)}: ${e.message.split('\n')[0]}`); return null; }
}
const outputs = [];
{
  const p = path.join(BUILD_DIR, 'maps', 'world.svg'); fs.writeFileSync(p, worldSvg());
  outputs.push(toPng(p, atlas.world.w * 10 + 560, atlas.world.h * 10) || p);
}
for (const c of atlas.cities) {
  const s = citySheet(c), p = path.join(BUILD_DIR, 'maps', `${c.id}_${c.name.toLowerCase()}.svg`);
  fs.writeFileSync(p, s.svg); outputs.push(toPng(p, s.w, s.h) || p);
}

if (freezeMaps && !NO_PNG) fs.cpSync(path.join(BUILD_DIR, 'maps'), path.join(freezeMaps, 'maps'), { recursive: true, filter: (f) => !f.endsWith('.svg') });

// ---------- bible for script agents ----------
{
  const L = [`# ${atlas.region} — World Atlas v${atlas.version} (script bible, generated)`, '',
    `> Generated by \`node pipeline/atlas/atlas-build.mjs\` from \`channel/atlas/atlas.json\` — do not edit by hand. Rules: \`docs/world-atlas.md\`.`,
    `> Status: ${atlas.status}`, '',
    'Fictional region: six linked cities around Bellhaven Bay and the Greywater river: a mountain city, an industrial valley, a port at the river mouth, a peninsula metropolis bridged to three of them, an energy & logistics city on the north shore and a forest & sea-cliff city on the east shore. Geography is fixed for every world (W01 zombies, W04 ice…); only the disaster changes.', ''];
  L.push('## Travel', '', '| Trip | Road km | Car | On foot | Bicycle |', '|---|---|---|---|---|');
  for (const t of trips) L.push(`| ${t.name} | ${fmt(t.km, 0)} | ${fmt(t.car_h, 1)} h | ${fmt(t.foot_d, 1)} days | ${fmt(t.bike_d, 1)} days |`);
  L.push('', `Speeds: car ${S.car_kmh} km/h, on foot ${S.foot_km_day} km/day with packs, bicycle ${S.bike_km_day} km/day.`, '');
  L.push('## Roads, bridges, tunnels', '');
  for (const r of atlas.roads) L.push(`- **${r.name}** (${r.class}, ${fmt(lineLength(r.line), 0)} km)`);
  for (const r of atlas.rail) L.push(`- **${r.name}** (rail, ${fmt(lineLength(r.line), 0)} km)`);
  for (const f of atlas.features) L.push(`- ${f.name} — ${f.type}, ${fmt(lineLength(f.line), 1)} km, carries ${f.carries.join(' + ')}`);
  L.push('', '## Exits out of the region', '', ...atlas.exits.map((e) => `- ${e.name}`), '');
  for (const c of atlas.cities) {
    L.push(`## ${c.name} (${c.id}) — ${c.theme}`, '', `Population ${c.population.toLocaleString('en-US')}. ${c.summary}`, '');
    L.push('Districts: ' + c.districts.map((d) => `${d.name} (${d.zone.replace('_', ' ')})`).join(' · '), '');
    const sc = streetCity[c.id];
    if (sc) {
      L.push('Neighbourhoods (outside the districts): ' + sc.hoods.map((h) => h.name).join(' · '), '');
      const named = [...new Set(sc.roads.filter((r) => r.name && r.cls !== 'local').map((r) => `${r.name}${r.cls === 'freeway' ? ' (freeway)' : ''}`))];
      L.push(`Main streets (${named.length}): ` + named.join(' · '), '');
      L.push(`Street maps: \`channel/atlas/build/maps/${c.id}_streets_{city,core,street}.png\` · streets + lots: \`channel/atlas/build/streets/${c.id}.json\``, '');
    }
    for (const m of c.metro || []) L.push(`Transit — **${m.name}** (${m.kind}): ${m.stations.map((s) => s[0]).join(' → ')}`);
    L.push('', '| Id | Landmark | Type | Tier | Venue | Jobs it serves |', '|---|---|---|---|---|---|');
    for (const f of footprints.filter((q) => q.city === c.id && q.kind === 'landmark')) L.push(`| ${f.id} | ${f.name} | ${f.type} | ${f.tier} | ${(venueOf[f.id] || []).join(' ')} | ${(f.jobs || []).join(', ')} |`);
    L.push('', 'Reserve land: ' + footprints.filter((q) => q.city === c.id && q.kind === 'reserve').map((f) => `${f.id} ${f.name} (${f.cls}, fits ${f.caps.join('/')})`).join(' · '), '');
  }
  L.push('## Core program — what every city has (owner list 2026-12-09)', '', '| Item | ' + atlas.cities.map((c) => c.name).join(' | ') + ' |', '|---|' + atlas.cities.map(() => '---|').join(''));
  for (const it of CP.sites) L.push(`| ${it.label} (${it.count}) | ` + atlas.cities.map((c) => { const g = coreLog[c.id]?.[it.key]; return g ? `${g.have + g.auto}${g.auto ? ` (${g.auto} auto)` : ''}${g.short ? ` **−${g.short}**` : ''}` : '—'; }).join(' | ') + ' |');
  L.push('', '"auto" = placed by atlas-build (named, swappable until an episode features it). Small and medium businesses per city (named filler lots):', '');
  L.push('| Business | ' + atlas.cities.map((c) => c.name).join(' | ') + ' |', '|---|' + atlas.cities.map(() => '---|').join(''));
  for (const k of Object.keys(CP.services?.per_500k || {})) L.push(`| ${k.replace(/_/g, ' ')} | ` + atlas.cities.map((c) => serviceCount[c.id]?.[k]?.got ?? 0).join(' | ') + ' |');
  L.push('');
  L.push('## Countryside, islands, sea', '', '| Id | Place | Type | Venue | Jobs it serves |', '|---|---|---|---|---|');
  for (const f of footprints.filter((q) => !q.city && q.kind === 'landmark')) L.push(`| ${f.id} | ${f.name} | ${f.type} | ${(venueOf[f.id] || []).join(' ')} | ${(f.jobs || []).join(', ')} |`);
  L.push('', 'Roadside places: ' + atlas.pois.map((p) => `${p.name} (${p.type.replace('_', ' ')})`).join(' · '), '');
  L.push('## Content Tracker venues → atlas sites', '', 'Every venue is Free again for H3 (owner 2026-12-10): the last column is H2 history only. A new venue (V110…) is placed on the atlas before it goes on the tracker: `atlas-fit.mjs`, then `atlas.json → venue_sites` (owner 2026-12-10).', '', '| Venue | Site(s) | Used in H2 (history; Free again for H3) |', '|---|---|---|');
  for (const [id, name, , used] of venues) L.push(`| ${id} ${name} | ${(atlas.venue_sites[id] || ['— not placed']).join(', ')} | ${used || ''} |`);
  fs.writeFileSync(path.join(ATLAS_DIR, 'ATLAS_BIBLE.md'), L.join('\n') + '\n');
}

// ---------- report ----------
const fillers = lots.filter((l) => l.kind === 'filler');
console.log(`World Atlas v${atlas.version} (${atlas.status})`);
for (const c of atlas.cities) {
  const f = fillers.filter((l) => l.city === c.id), swap = f.filter((l) => atlas.swap_friendly.includes(l.filler.kind));
  const cls = ['S', 'M', 'L', 'XL'].map((k) => `${k} ${f.filter((l) => l.cls === k).length}`).join(' · ');
  console.log(`  ${c.name.padEnd(10)} filler lots ${String(f.length).padStart(4)} (${cls}) · swap-friendly ${Math.round((100 * swap.length) / Math.max(1, f.length))}% · landmarks ${footprints.filter((q) => q.city === c.id && q.kind === 'landmark').length} · reserves ${footprints.filter((q) => q.city === c.id && q.kind === 'reserve').length}`);
}
for (const c of atlas.cities) {
  const short = Object.values(coreLog[c.id] || {}).filter((g) => g.short).map((g) => `${g.label} −${g.short}`);
  const svc = Object.entries(serviceCount[c.id] || {}).filter(([, v]) => v.got < v.want).map(([k, v]) => `${k} ${v.got}/${v.want}`);
  const nSvc = Object.values(serviceCount[c.id] || {}).reduce((a, v) => a + v.got, 0);
  console.log(`  ${c.name.padEnd(10)} core: ${short.length ? 'SHORT ' + short.join(', ') : 'complete'} · businesses ${nSvc}${svc.length ? ' (short: ' + svc.join(', ') + ')' : ''}`);
}
console.log(`  Countryside landmarks ${footprints.filter((q) => !q.city).length} · POIs ${atlas.pois.length} · venues mapped ${Object.keys(atlas.venue_sites).length}/${venues.length}`);
for (const t of trips) console.log(`  trip ${t.name}: ${fmt(t.km, 0)} km · ${fmt(t.foot_d, 1)} days on foot`);
if (unmapped.length) console.log('  UNMAPPED venues: ' + unmapped.join('; '));
for (const w of warn) console.log('  WARN ' + w);
for (const e of errors) console.log('  ERROR ' + e);
console.log('  outputs:\n' + [path.join(BUILD_DIR, 'lots.json'), path.join(ATLAS_DIR, 'ATLAS_BIBLE.md'), ...outputs].map((p) => '    ' + p).join('\n'));
if (errors.length) process.exit(1);
