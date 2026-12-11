// Road routes on the World Atlas street plan (owner 2026-12-11: "Ô tô đi xuyên qua các vật thể khác" — a compiled drive
// ran straight down the stage's +z or off the end of its road polyline, through houses and shop fronts).
// A moving vehicle's path is walked along the city's roads, in scene metres: from the road point nearest the stage, in
// the direction the scene faces (or the longer way), and at a road's end onto the road that carries on with the
// smallest turn. A route never leaves the carriageway; where the network ends the route ends (the drive stops there).
//   cityRoads(world)                    -> [{ id, name, w, line: [[x, z]…] (scene metres), closed }] | null
//   routeOnRoads(roads, start, { heading, length }) -> { line, widths, startDist, roadIds, deadEnd } | null
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "../../lib/common.mjs";

const LAYOUTS = path.join(ROOT, "channel", "atlas", "build", "layout");
const _cache = new Map();

/** The city's roads round a stage, in scene metres (world.city.origin / yaw, director.js cityToSceneXZ). */
export function cityRoads(world) {
  const C = world?.city;
  if (!C?.layout) return null;
  const key = C.layout;
  if (!_cache.has(key)) {
    const f = path.join(LAYOUTS, `${key}.json`);
    _cache.set(key, fs.existsSync(f) ? readJson(f).roads || [] : null);
  }
  const roads = _cache.get(key);
  if (!roads?.length) return null;
  const [ox, oz] = C.origin || [0, 0], y = C.yaw || 0, c = Math.cos(y), s = Math.sin(y);
  const toS = ([lx, lz]) => { const dx = lx - ox, dz = lz - oz; return [dx * c + dz * s, -dx * s + dz * c]; };
  return roads.filter((r) => r.line?.length >= 2 && (r.w ?? 0) >= 5 && r.cls !== "path" && r.cls !== "footpath").map((r) => {
    const line = r.line.map(toS);
    const closed = Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 0.5;
    return { id: r.id, name: r.name || null, cls: r.cls, w: r.w, walk: r.walk || 0, line, closed };
  });
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (v) => Math.hypot(v[0], v[1]);
const angleBetween = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / ((len(a) * len(b)) || 1))));

function nearestOn(road, p) {
  let best = null;
  for (let i = 0; i < road.line.length - 1; i++) {
    const a = road.line[i], b = road.line[i + 1], d = sub(b, a), L2 = d[0] * d[0] + d[1] * d[1] || 1;
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L2));
    const q = [a[0] + d[0] * u, a[1] + d[1] * u], dist = len(sub(p, q));
    if (!best || dist < best.dist) best = { seg: i, u, q, dist, dir: [d[0] / Math.sqrt(L2), d[1] / Math.sqrt(L2)] };
  }
  return best;
}

/** Walk a road from (seg, u) in direction sign (+1 = along its line), collecting points until `need` metres or its end. */
function walkRoad(road, seg, u, sign, need, out) {
  const L = road.line, n = L.length;
  let i = seg, got = 0;
  let cur = [L[i][0] + (L[i + 1][0] - L[i][0]) * u, L[i][1] + (L[i + 1][1] - L[i][1]) * u];
  out.push(cur);
  let next = sign > 0 ? i + 1 : i;
  for (let guard = 0; guard < 4 * n && got < need; guard++) {
    if (next < 0 || next >= n) {
      if (!road.closed) return { got, end: true, at: cur };
      next = sign > 0 ? 1 : n - 2; // (a loop: its last point is its first)
    }
    const p = L[next], d = len(sub(p, cur));
    if (got + d >= need) { const k = (need - got) / (d || 1); cur = [cur[0] + (p[0] - cur[0]) * k, cur[1] + (p[1] - cur[1]) * k]; out.push(cur); got = need; break; }
    got += d; cur = p; out.push(p); next += sign;
  }
  return { got, end: false, at: cur };
}

/**
 * A route of `length` metres on the roads, from the road point nearest `start` (scene metres).
 * heading: preferred initial direction (radians, scene yaw: forward = [sin, cos]) — the road direction closer to it wins;
 * none = the longer way. At a road's end the route turns onto the road that carries on with the smallest turn (≤ 110°).
 */
export function routeOnRoads(roads, start, { heading = null, length = 200 } = {}) {
  if (!roads?.length) return null;
  let best = null;
  for (const r of roads) { const q = nearestOn(r, start); if (q && (!best || q.dist < best.q.dist)) best = { r, q }; }
  if (!best || best.q.dist > Math.max(60, best.r.w * 4)) return null;
  const want = heading != null ? [Math.sin(heading), Math.cos(heading)] : null;
  const remain = (sign) => { const tmp = []; return walkRoad(best.r, best.q.seg, best.q.u, sign, 1e6, tmp).got; };
  let sign;
  if (want) sign = (best.q.dir[0] * want[0] + best.q.dir[1] * want[1]) >= 0 ? 1 : -1;
  else sign = remain(1) >= remain(-1) ? 1 : -1;
  if (!best.r.closed && remain(sign) < 25 && remain(-sign) > remain(sign)) sign = -sign; // (not straight into a dead end)
  const line = [], widths = [], roadIds = [best.r.id];
  let road = best.r, seg = best.q.seg, u = best.q.u, need = length, deadEnd = false;
  for (let hop = 0; hop < 12 && need > 0.5; hop++) {
    const pts = [];
    const w = walkRoad(road, seg, u, sign, need, pts);
    for (const p of pts) if (!line.length || len(sub(p, line.at(-1))) > 0.05) { line.push(p); widths.push(road.w); }
    need -= w.got;
    if (!w.end || need <= 0.5) break;
    // the road ends: carry on along the road that meets it here with the smallest turn
    const head = line.length >= 2 ? sub(line.at(-1), line.at(-2)) : [Math.sin(heading ?? 0), Math.cos(heading ?? 0)];
    let nx = null;
    for (const r of roads) {
      if (r === road) continue;
      const q = nearestOn(r, w.at);
      if (!q || q.dist > Math.max(road.w, r.w) * 0.6 + 2) continue;
      for (const sg of [1, -1]) {
        const tmp = [];
        const ahead = walkRoad(r, q.seg, q.u, sg, 12, tmp);
        if (ahead.got < 6) continue;
        const dirv = sub(tmp.at(-1), tmp[0]), turn = angleBetween(head, dirv);
        if (turn > (110 * Math.PI) / 180) continue;
        if (!nx || turn < nx.turn) nx = { r, q, sg, turn };
      }
    }
    if (!nx) { deadEnd = true; break; }
    road = nx.r; seg = nx.q.seg; u = nx.q.u; sign = nx.sg; roadIds.push(road.id);
  }
  return { line, widths, startDist: best.q.dist, roadIds, deadEnd, length: length - Math.max(0, need) };
}

/**
 * A stage far from any road (a park, a yard, open land): straight ahead along `heading` until the line meets a road,
 * then on along that road (the smallest turn). null when no road is met within `length`.
 */
export function routeViaNearestRoad(roads, start, { heading = 0, length = 200 } = {}) {
  if (!roads?.length) return null;
  const f = [Math.sin(heading), Math.cos(heading)];
  let hit = null;
  for (const r of roads) {
    for (let i = 0; i < r.line.length - 1; i++) {
      const a = r.line[i], b = r.line[i + 1], e = sub(b, a);
      const den = f[0] * e[1] - f[1] * e[0];
      if (Math.abs(den) < 1e-9) continue;
      const w = sub(a, start);
      const tt = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * f[1] - w[1] * f[0]) / den;
      if (tt > 2 && tt < length - 20 && u >= 0 && u <= 1 && (!hit || tt < hit.tt)) hit = { tt, r, p: [start[0] + f[0] * tt, start[1] + f[1] * tt] };
    }
  }
  if (!hit) return null;
  const rest = routeOnRoads([hit.r, ...roads.filter((r) => r !== hit.r)], hit.p, { heading, length: length - hit.tt });
  if (!rest) return null;
  const line = [start, ...rest.line], widths = [rest.widths[0], ...rest.widths];
  return { ...rest, line, widths, startDist: 0, approach: hit.tt, length: hit.tt + rest.length };
}
