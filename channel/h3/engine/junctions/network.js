import { frames } from './sections.js';

function track(r) {
  const samples = frames(r.line),
    length = samples.at(-1).s;
  function at(s, offset = 0) {
    s = Math.max(0, Math.min(s, length));
    let a = 0,
      b = samples.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (samples[m].s < s) a = m;
      else b = m;
    }
    const f = samples[a],
      g = samples[b],
      u = (s - f.s) / (g.s - f.s),
      q = g.point(offset, 0);
    return f.point(offset, 0).map((x, i) => x + (q[i] - x) * u);
  }
  return { ...r, samples, length, at };
}
function transfer(r, tracks) {
  // Right-hand traffic enters from the cross avenue and leaves along the main road.
  const start = tracks.get(r.to.road),
    end = tracks.get(r.from.road);
  const dir = r.to.s < start.length / 2 ? 1 : -1;
  const line = [];
  function approach(road, join, inbound) {
    const travel = inbound ? dir : -dir;
    const outer = travel * (road.width / 2 - 2.2);
    const first = inbound ? (travel > 0 ? 0 : road.length) : join + travel * 44;
    const last = inbound ? join - travel * 44 : travel > 0 ? road.length : 0;
    const n = Math.ceil(Math.abs(first - last) / 4);
    for (let i = 0; i <= n; i++) line.push(road.at(first + ((last - first) * i) / n, outer));
  }
  approach(start, r.to.s, true);
  for (const f of [...r.samples].reverse()) {
    const d = Math.min(f.s, r.length - f.s);
    if (d < 6) continue;
    const t = Math.min(1, (d - 6) / 80),
      offset = 6.2 * (1 - t * t * (3 - 2 * t));
    line.push(f.point(offset, 0));
  }
  approach(end, r.from.s, false);
  return track({ id: r.id, line, via: [start.id, r.id, end.id] });
}
export function network(junction, closed = []) {
  const routes = [...junction.decks, ...(junction.tunnel ? [junction.tunnel] : [])];
  const tracks = new Map(routes.map((r) => [r.id, track(r)]));
  const active = (id) => tracks.has(id) && !closed.includes(id);
  const trips = new Map();
  for (const r of tracks.values()) {
    if (!active(r.id)) continue;
    if (!r.from) trips.set(r.id, r);
    else if (active(r.from.road) && active(r.to.road)) trips.set(r.id, transfer(r, tracks));
  }
  function surfaceAt(x, z, hint, base) {
    let best = base;
    for (const r of tracks.values()) {
      if (r.kind === 'tunnel' && hint == null) continue;
      const h = r.width / 2;
      for (let i = 1; i < r.line.length; i++) {
        const [a, y, b] = r.line[i - 1],
          [c, Y, d] = r.line[i];
        if (x < Math.min(a, c) - h || x > Math.max(a, c) + h || z < Math.min(b, d) - h || z > Math.max(b, d) + h)
          continue;
        const u = c - a,
          v = d - b,
          t = ((x - a) * u + (z - b) * v) / (u * u + v * v);
        if (t < -1e-6 || t > 1.000001 || Math.hypot(x - a - u * t, z - b - v * t) > h) continue;
        const value = y + (Y - y) * t;
        if (hint == null ? value > best : Math.abs(value - hint) < Math.abs(best - hint)) best = value;
      }
    }
    return best;
  }
  return {
    trips,
    surfaceAt,
    route: (from, to = from) =>
      [...trips.values()].find((t) => (t.via ? t.via[0] === from && t.via[2] === to : t.id === from && from === to)) ??
      null,
  };
}
