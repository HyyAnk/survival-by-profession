import { verges } from './verges.mjs';
import { cut } from '../draft/cut.mjs';
import { bakeStreets } from '../../../channel/h3/engine/city-streets.js';
import { distance } from '../../../channel/h3/engine/junctions/sections.js';
import { axes } from '../w39/alignment.mjs';
import { distLine } from '../lib.mjs';
const xz = ([x, , z]) => [x, z];
const street = (id, name, line, w = 15) => ({ id, name, line, w, walk: 2, cls: 'arterial' });
function samples(line, step = 10) {
  const pts = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 1; k <= n; k++) pts.push(a.map((v, j) => v + ((b[j] - v) * k) / n));
  }
  return pts;
}
function surface(site, { decks, bore }) {
  const p = axes(site),
    extra = [],
    cuts = [];
  if (bore) {
    for (const [i, line] of bore.tails.entries()) extra.push(street(bore.spec.id + '-' + i, site.names[0], line, 16));
    cuts.push(bore.route.line.map(xz));
  }
  for (let i = 0; i < 2; i++) {
    if (!decks.some((d) => d.id === site.roads[i]) && !(i === 0 && bore)) {
      extra.push(
        street(
          site.roads[i],
          site.names[i],
          [-1000, 1000].map((t) => xz(i ? p(0, t) : p(t, 0))),
          21,
        ),
      );
    }
  }
  if (site.kind === 'stack') {
    extra.push(
      street(
        'harbor-local',
        'Harbor Frontage',
        [-930, 930].map((x) => xz(p(x, -42))),
      ),
    );
    extra.push(
      street(
        'marmore-local',
        'Marmore Link',
        [-930, 930].map((z) => xz(p(-50, z))),
      ),
    );
  }
  return { extra, cuts };
}
function clearCorridor(l, site, plan, locked) {
  const { extra, cuts } = surface(site, plan);
  const paths = [
    ...plan.decks.map((r) => ({
      w: r.width,
      line: r.line.map(xz).filter((_, i) => i % 4 === 0 || i === r.line.length - 1),
    })),
    ...extra,
    ...cuts.map((line) => ({ line, w: 24 })),
  ];
  const near = (p, margin) => paths.some((r) => distLine(p, r.line) < r.w / 2 + margin);
  const lots = new Set(
    l.lots
      .filter((o) => !locked.has(o.id) && samples([...o.poly, o.poly[0]], 18).some((p) => near(p, 3)))
      .map((o) => o.id),
  );
  l.lots = l.lots.filter((o) => !lots.has(o.id));
  l.mass = l.mass.filter((o) => !lots.has(o.lot));
  l.place = l.place.filter(
    (o) => (!o.prop || !lots.has(o.lot)) && !near(o.at, o.prop ? 4 : Math.hypot(o.p.w || 16, o.p.d || 14) / 2 + 2),
  );
  // Retain a building outside the works even when its old paving polygon crossed the cutting.
  for (const o of l.place)
    if (lots.has(o.lot)) {
      o.sourceLot = o.lot;
      delete o.lot;
    }
  l.roads = l.roads.filter((r) => {
    if (site.roads.includes(r.id.split('~')[0])) return false;
    return !samples(r.line).some(
      (p) =>
        cuts.some((line) => distLine(p, line) < r.w / 2 + 12) ||
        plan.decks.some(
          (d) =>
            !d.from && distance(...p, [d.line[0], d.line.at(-1)]) < d.width / 2 + r.w / 2 && Math.hypot(...p) > 610,
        ),
    );
  });
  l.place = l.place.filter((o) => !o.prop || o.lot || l.roads.some((r) => distLine(o.at, r.line) < r.w / 2 + 2));
  l.roads.push(...extra);
  verges(l, plan);
}
export function junctionLayout(site, plan, locked, wave) {
  const [x, z] = site.at,
    half = 0.9;
  const l = cut(site.id, [x - half, z - half, x + half, z + half], { blocks: false });
  clearCorridor(l, site, plan, locked);
  const { decks, bore } = plan;
  const lines = decks
    .filter((d) => !d.from)
    .map((d) => ({
      line: [d.line[0], d.line.at(-1)].map(([x, , z]) => [x, z, site.height]),
      r: d.width / 2 + 5,
      blend: 32,
    }));
  if (bore) {
    l.tunnels = [bore.spec];
    lines.push(bore.earthwork);
  }
  l.terrain.layers.earthworks = { origin: l.frame.origin_km, lines };
  l.junction = { site, decks, tunnel: bore?.route };
  l.draft = { wave };
  l.trial = { phase: 'W' + wave, frontages: 0 };
  l.streets = bakeStreets(l);
  l.stats.lots = l.lots.length;
  for (const [key, prop] of [
    ['props', true],
    ['models', false],
  ]) {
    l.stats[key] = {};
    for (const o of l.place) if (!!o.prop === prop) l.stats[key][o.m] = (l.stats[key][o.m] ?? 0) + 1;
  }
  return { layout: l, name: site.id + '_w' + wave };
}
