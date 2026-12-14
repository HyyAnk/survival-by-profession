#!/usr/bin/env node
// World Atlas — how far is it from A to B, and how long does it take?  (docs/script-h3-bridge.md Đ2, owner go-ahead 2026-12-10)
//   node pipeline/atlas/atlas-route.mjs <from> <to> [--via <id>] [--json]
// <from>/<to>/<via>: a landmark / reserve / lot id (BEL-police, ALD-R1, ALD-N09-0006), a city id or name (BEL, Ironvale),
// or "x,y" in atlas km. Shortest path over the regional roads (atlas.json) + every city street (build/streets/<CITY>.json),
// joined where they meet (10 m snap, loose ends tied to the nearest road within 60 m). Prints road km, car / bicycle /
// on-foot time (atlas.json speeds; on foot within a day = 4 km/h with packs) and the named roads it follows, in order.
// Library: route(from, to) for the script checks (pipeline/lib/atlas-sites.mjs).
// --mode car|rail|ferry|auto opts into the draft multimodal journey. Without it the existing JSON contract is unchanged.
import { currentAtlas } from './current/catalogue.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILD_DIR, centroid, fmt } from './lib.mjs';

const SNAP = 0.01, TIE = 0.06, FOOT_KMH = 4;
const graphs = new WeakMap();

export function graph(atlas = currentAtlas()) {
  if (graphs.has(atlas)) return graphs.get(atlas);
  const ids = new Map(), xy = [], adj = [], names = [];
  const key = ([x, y]) => `${Math.round(x / SNAP)},${Math.round(y / SNAP)}`;
  const node = (p) => { const k = key(p); let i = ids.get(k); if (i == null) { i = xy.length; ids.set(k, i); xy.push(p); adj.push([]); } return i; };
  const link = (a, b, name) => {
    if (a === b) return;
    const d = Math.hypot(xy[a][0] - xy[b][0], xy[a][1] - xy[b][1]);
    adj[a].push([b, d, name]); adj[b].push([a, d, name]);
  };
  const ends = [], regional = [];
  // regional roads have a vertex every few km: densify them (50 m) so city streets can join them anywhere along the way
  const dense = (line) => {
    const out = [line[0]];
    for (let k = 1; k < line.length; k++) {
      const [ax, ay] = line[k - 1], [bx, by] = line[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.05);
      for (let s = 1; s <= n; s++) out.push([ax + ((bx - ax) * s) / n, ay + ((by - ay) * s) / n]);
    }
    return out;
  };
  const segs = []; // [a, b, line no, name] for the crossing pass
  let lineNo = 0;
  const addLine = (line, name, mark) => {
    const L = lineNo++;
    let prev = node(line[0]);
    ends.push(prev); if (mark) mark.push(prev);
    for (let k = 1; k < line.length; k++) { const n = node(line[k]); link(prev, n, name); if (prev !== n) segs.push([prev, n, L, name]); prev = n; if (mark) mark.push(n); }
    ends.push(prev);
  };
  for (const r of atlas.roads) addLine(dense(r.line), r.name, regional);
  for (const f of atlas.features || []) if ((f.carries || []).includes('road')) addLine(dense(f.line), f.name, regional);
  for (const c of atlas.cities) {
    const p = path.join(BUILD_DIR, 'streets', `${c.id}.json`);
    if (!fs.existsSync(p)) continue;
    for (const r of JSON.parse(fs.readFileSync(p, 'utf8')).roads || []) if (!r.closed && r.line?.length > 1) addLine(r.line, ['freeway', 'arterial'].includes(r.cls) ? r.name || null : null) // the 'via' list names main roads only;
  }
  // streets that cross between vertices meet there: a junction node linked to the four segment ends
  {
    const C = 0.1, cells = new Map();
    segs.forEach((s, i) => {
      const [ax, ay] = xy[s[0]], [bx, by] = xy[s[1]];
      for (let x = Math.floor(Math.min(ax, bx) / C); x <= Math.floor(Math.max(ax, bx) / C); x++)
        for (let y = Math.floor(Math.min(ay, by) / C); y <= Math.floor(Math.max(ay, by) / C); y++) { const k = x * 100000 + y; (cells.get(k) || cells.set(k, []).get(k)).push(i); }
    });
    const done = new Set();
    for (const list of cells.values()) for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
      const i = list[p], j = list[q], S = segs[i], T = segs[j];
      if (S[2] === T[2] || S[0] === T[0] || S[0] === T[1] || S[1] === T[0] || S[1] === T[1]) continue;
      const pk = i < j ? i * 1e6 + j : j * 1e6 + i;
      if (done.has(pk)) continue; done.add(pk);
      const [x1, y1] = xy[S[0]], [x2, y2] = xy[S[1]], [x3, y3] = xy[T[0]], [x4, y4] = xy[T[1]];
      const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      if (Math.abs(den) < 1e-12) continue;
      const u = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den, v = ((x1 - x3) * (y1 - y2) - (y1 - y3) * (x1 - x2)) / den;
      if (u <= 0 || u >= 1 || v <= 0 || v >= 1) continue;
      const X = node([x1 + u * (x2 - x1), y1 + u * (y2 - y1)]);
      link(X, S[0], S[3]); link(X, S[1], S[3]); link(X, T[0], T[3]); link(X, T[1], T[3]);
    }
  }
  // grid for nearest-node lookups + tie loose ends (a street that stops just short of a road)
  const CELL = 0.25, grid = new Map();
  const gk = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  xy.forEach(([x, y], i) => { const k = gk(x, y); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
  const near = ([x, y], r, skip = -1, only = null) => {
    let best = -1, bd = r;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), span = Math.ceil(r / CELL);
    for (let i = cx - span; i <= cx + span; i++) for (let j = cy - span; j <= cy + span; j++) {
      for (const n of grid.get(`${i},${j}`) || []) {
        if (n === skip || (only && !only(n))) continue;
        const d = Math.hypot(xy[n][0] - x, xy[n][1] - y);
        if (d < bd) { bd = d; best = n; }
      }
    }
    return best;
  };
  const tied = new Set();
  for (const e of regional) { const n = near(xy[e], TIE, e); if (n >= 0 && !regional.includes(n) && !tied.has(n)) { link(e, n, null); tied.add(n); } }
  for (const e of ends) if (adj[e].length <= 1) { const n = near(xy[e], TIE, e); if (n >= 0 && !adj[e].some(([m]) => m === n)) link(e, n, null); }
  // the connected road network: a place joins it at its nearest node (2 600 small pieces — driveways, yard lanes — are skipped)
  const comp = new Int32Array(adj.length).fill(-1), sizes = [];
  for (let s = 0; s < adj.length; s++) {
    if (comp[s] >= 0) continue;
    const id = sizes.length, st = [s]; let n = 0; comp[s] = id;
    while (st.length) { const u = st.pop(); n++; for (const [v] of adj[u]) if (comp[v] < 0) { comp[v] = id; st.push(v); } }
    sizes.push(n);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  const onNet = (p, r) => near(p, r, -1, (n) => comp[n] === main);
  const G = { xy, adj, near, onNet };
  graphs.set(atlas, G);
  return G;
}

/** "BEL-police" / "BEL" / "Ironvale" / "12.5,40" → { label, at:[x,y] } or null */
export function place(s, a = currentAtlas()) {
  const t = String(s || '').trim();
  const xy = t.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (xy) return { label: t, at: [+xy[1], +xy[2]] };
  const c = a.cities.find((x) => x.id.toLowerCase() === t.toLowerCase() || x.name.toLowerCase() === t.toLowerCase());
  if (c) {
    let core = a.landmarks.find((l) => l.city === c.id && l.type === 'city_hall');
    if (!core) {
      const file = path.join(BUILD_DIR, 'streets', c.id + '.json');
      if (fs.existsSync(file)) {
        const hall = JSON.parse(fs.readFileSync(file, 'utf8')).lots.find((l) => l.core === 'city_hall');
        if (hall) core = { at: centroid(hall.poly) };
      }
    }
    const downtown = c.districts.find((d) => d.zone === 'downtown');
    return { label: `${c.name} (centre)`, at: core?.at ?? (downtown ? centroid(downtown.poly) : c.label_at) };
  }
  const lm = a.landmarks.find((x) => x.id === t);
  if (lm) return { label: `${lm.name} (${t})`, at: lm.at };
  const rs = (a.reserves || []).find((x) => x.id === t);
  if (rs) return { label: `${rs.name} (${t})`, at: rs.at };
  if (/^[A-Z]{3}-[A-Z0-9]+-\d+$/.test(t)) {
    const p = path.join(BUILD_DIR, 'lots.json');
    if (fs.existsSync(p)) {
      const line = fs.readFileSync(p, 'utf8').split('\n').find((l) => l.startsWith(`{"id":"${t}"`));
      if (line) { const l = JSON.parse(line.replace(/,$/, '')); return { label: `${l.name || l.filler?.kind || 'lot'} (${t})`, at: centroid(l.poly) }; }
    }
  }
  return null;
}

function dijkstra(a, b, withPath, {adj, xy}) {
  const dist = new Float64Array(adj.length).fill(Infinity), prev = new Int32Array(adj.length).fill(-1), via = new Array(adj.length);
  const heap = [[0, a]];
  dist[a] = 0;
  const push = (it) => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [d, u] = pop();
    if (d > dist[u]) continue;
    if (u === b) break;
    for (const [v, w, name] of adj[u]) if (d + w < dist[v]) { dist[v] = d + w; prev[v] = u; via[v] = name; push([d + w, v]); }
  }
  if (!isFinite(dist[b])) return null;
  const roads = [];
  for (let v = b; prev[v] >= 0; v = prev[v]) if (via[v] && roads[0] !== via[v]) roads.unshift(via[v]);
  const base = (s) => String(s).split(' · ').pop();
  const seen = new Set(); // a road the path leaves and joins again (regional road and city street on one line) is named once
  const path = [], segments = [];
  if (withPath) {
    for (let v = b; v >= 0; v = prev[v]) path.push([...xy[v]]);
    path.reverse();
    for (let v = b; prev[v] >= 0; v = prev[v]) segments.push({ name: via[v], km: dist[v] - dist[prev[v]] });
    segments.reverse();
  }
  return { km: dist[b], path, segments, roads: roads.filter((r) => !seen.has(base(r)) && seen.add(base(r))) };
}

/** Road route between two places (see place()). Returns { from, to, km, straight_km, car_h, bike_d, foot_h, foot_d, roads, note } or { error }. */
// Optional path contains only real network vertices, excluding the two off-network approaches.
export function route(fromId, toId, { withPath = false, withSegments = false, atlas = currentAtlas() } = {}) {
  const A = place(fromId, atlas), B = place(toId, atlas);
  if (!A || !B) return { error: `unknown place ${!A ? fromId : toId} (landmark / reserve / lot id, city id or name, or x,y)` };
  const network = graph(atlas), { onNet, xy } = network;
  const a = onNet(A.at, 3), b = onNet(B.at, 3);
  const straight = Math.hypot(A.at[0] - B.at[0], A.at[1] - B.at[1]);
  let km, roads = [], note = null;
  const r = a >= 0 && b >= 0 ? dijkstra(a, b, withPath || withSegments, network) : null;
  if (r) {
    km = r.km + Math.hypot(A.at[0] - xy[a][0], A.at[1] - xy[a][1]) + Math.hypot(B.at[0] - xy[b][0], B.at[1] - xy[b][1]);
    roads = r.roads;
  } else { km = straight * 1.4; note = 'no road link found — straight line × 1.4'; }
  const S = atlas.speeds;
  return { from: A.label, to: B.label, km, straight_km: straight, car_h: km / S.car_kmh, bike_d: km / S.bike_km_day, foot_h: km / FOOT_KMH, foot_d: km / S.foot_km_day, roads, note, ...(withPath ? { path: r?.path ?? [] } : {}), ...(withSegments ? { segments: r?.segments ?? [] } : {}) };
}

export function describe(r) {
  if (r.error) return r.error;
  const foot = r.foot_h <= 10 ? `${fmt(r.foot_h, 1)} h on foot` : `${fmt(r.foot_d, 1)} days on foot`;
  const car = r.car_h < 1 ? `${Math.max(1, Math.round(r.car_h * 60))} min by car` : `${fmt(r.car_h, 1)} h by car`;
  const bike = r.bike_d < 0.4 ? `${fmt(r.bike_d * 10, 1)} h by bicycle` : `${fmt(r.bike_d, 1)} days by bicycle`;
  return `${r.from} → ${r.to}: ${fmt(r.km, 1)} km by road (${fmt(r.straight_km, 1)} km straight) · ${car} · ${bike} · ${foot}${r.note ? ` · ${r.note}` : ''}`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const argv = process.argv.slice(2);
  const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : null; };
  const json = argv.includes('--json'); if (json) argv.splice(argv.indexOf('--json'), 1);
  const via = opt('--via');
  const mode = opt('--mode');
  if (mode) {
    import('./w25/journey.mjs').then(({ runJourney }) => {
      process.exitCode = runJourney(argv, { mode, via, json });
    });
  } else {
    if (argv.length < 2) { console.error('usage: node pipeline/atlas/atlas-route.mjs <from> <to> [--via <id>] [--mode car|rail|ferry|auto] [--json]'); process.exit(1); }
    const stops = via ? [argv[0], via, argv[1]] : argv.slice(0, 2);
    const legs = stops.slice(1).map((s, i) => route(stops[i], s));
    if (json) { console.log(JSON.stringify(legs, null, 1)); process.exit(legs.some((l) => l.error) ? 1 : 0); }
    for (const l of legs) {
      console.log(describe(l));
      if (l.roads?.length) console.log(`  via ${l.roads.filter(Boolean).slice(0, 14).join(' → ')}${l.roads.length > 14 ? ' → …' : ''}`);
    }
    if (legs.length > 1 && !legs.some((l) => l.error)) console.log(`total ${fmt(legs.reduce((s, l) => s + l.km, 0), 1)} km`);
    process.exit(legs.some((l) => l.error) ? 1 : 0);
  }
}
