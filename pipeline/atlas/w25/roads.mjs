import { settlements } from '../w32/settlements.mjs';
import { place, route } from '../atlas-route.mjs';
import fs from 'node:fs';
import { current, currentAtlas, layoutFile } from '../current/catalogue.mjs';
import { leg, distance } from './transit.mjs';
const gates = {
  P01: ['ALD_corrin', 'P01-approach'],
  P15: ['BEL_westvale', 'P15-lane'],
  'ALD-dam': ['ALD_wren', 'R31-spur'],
};
function access(id, release, atlas, centres) {
  if (gates[id]) {
    const [layout, road] = gates[id],
      l = JSON.parse(fs.readFileSync(layoutFile(layout, release), 'utf8'));
    const line = l.roads
      .find((r) => r.id === road)
      .line.map((p) => p.map((v, i) => +(l.frame.origin_km[i] + v / 1000).toFixed(6)));
    if (id === 'P01') line.pop();
    if (id === 'ALD-dam') {
      line.splice(-2, 2, [47, 19.6]);
      line.unshift(atlas.roads.find((r) => r.id === 'R31').line.at(-1));
    }
    return { at: line[0], line, road };
  }
  const at = centres.get(id) ?? place(id, atlas)?.at ?? atlas.pois.find((p) => p.id === id)?.at;
  return at && { at, line: [at] };
}
function profile(name, p, roads) {
  if (p[0] < 39 && p[1] < 13.1) return ['pass', 35];
  if (roads.get(name) === 'freeway') return ['freeway', 90];
  if (roads.has(name)) return ['regional', 65];
  return name ? ['arterial', 40] : ['local', 25];
}
export function drive(from, to) {
  const release = current(),
    atlas = currentAtlas(release);
  const centres = new Map((atlas.settlements ?? settlements(atlas)).map((p) => [p.id, p.at]));
  const roads = new Map(atlas.roads.map((r) => [r.name, r.class]));
  const a = access(from, release, atlas, centres),
    b = access(to, release, atlas, centres);
  if (!a || !b) throw Error('Unknown place ' + (!a ? from : to));
  if (distance(a.at, b.at) < 1e-6 && (a.road || b.road))
    return [
      ...(a.road ? [leg('car', a.road, [...a.line].reverse(), 25)] : []),
      ...(b.road ? [leg('car', b.road, b.line, 25)] : []),
    ];
  const r = route(a.at.join(','), b.at.join(','), { withPath: true, withSegments: true, atlas });
  if (!r.path?.length || r.note) throw Error('No confirmed road access ' + from + ' / ' + to);
  const legs = [];
  function connector(site, p, out) {
    const d = distance(p, site.at);
    if (d > 0.25) throw Error('Unsurveyed approach ' + (out ? from : to));
    const branch = site.road && leg('car', site.road, out ? [...site.line].reverse() : site.line, 25);
    const walk =
      d > 0.000001 &&
      leg(
        site.road ? 'car' : 'walk',
        site.road ? 'Junction' : 'Last approach',
        out ? [site.at, p] : [p, site.at],
        site.road ? 20 : 4,
      );
    for (const s of out ? [branch, walk] : [walk, branch]) if (s) legs.push(s);
  }
  connector(a, r.path[0], true);
  for (let i = 0; i < r.segments.length;) {
    const [name, speed] = profile(r.segments[i].name, r.path[i], roads);
    let j = i + 1;
    while (j < r.segments.length && profile(r.segments[j].name, r.path[j], roads)[0] === name) j++;
    legs.push(leg('car', name, r.path.slice(i, j + 1), speed));
    i = j;
  }
  connector(b, r.path.at(-1), false);
  return legs;
}
