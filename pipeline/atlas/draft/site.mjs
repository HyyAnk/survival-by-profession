import { createHash } from 'node:crypto';
import { roadsides } from '../countryside/roadsides.mjs';
import { cut } from './cut.mjs';
import { bakeStreets } from '../../../channel/h3/engine/city-streets.js';
export function site(world, area, box, wave) {
  const l = cut(area, box, { blocks: false });
  if (l.roads.length || l.lots.length || l.place.length || l.mass.length) throw Error('Existing city in ' + area);
  l.source = 'Greywater regional survey · ' + area;
  l.countryside = true;
  l.draft = { wave };
  l.trial = { phase: 'W' + wave, frontages: 0 };
  const origin = l.frame.origin_km,
    lines = [];
  l.terrain.layers = { ...structuredClone(world.terrain), earthworks: { origin, lines } };
  const km = ([x, z]) => [origin[0] + x / 1000, origin[1] + z / 1000];
  const grade = (line, r, blend = 15) => lines.push({ line, r, blend });
  function road(id, name, line, w = 8, walk = 1, cls = 'local') {
    if (line[0].length === 3) grade(line, w / 2 + 2, Math.max(13, w * 1.5));
    l.roads.push({ id, name, line: line.map(([x, z]) => [x, z]), cls, w, walk });
  }
  function prop(piece, at, rot = 0, p = {}, m = 'street_kit') {
    l.place.push({ m, at, rot, p: { piece, seed: l.place.length + 17, ...p }, prop: true });
  }
  function building(m, at, rot, p, level, name) {
    if (level != null)
      grade(
        [
          [...at, level],
          [...at, level],
        ],
        Math.hypot(p.w, p.d) / 2 + 1,
        6,
      );
    l.place.push({ m, at, rot, p: { seed: l.place.length + 23, ...p }, ...(name ? { name } : {}) });
  }
  function finish() {
    roadsides(l, prop);
    l.terrain.layers.coverKey = createHash('sha256')
      .update(JSON.stringify([31, ...(l.draft.windbreaks ?? []), l.roadEnds, l.roads, l.place, l.fields, l.landStrips]))
      .digest('hex');
    l.streets = bakeStreets(l);
    for (const p of l.place) {
      const counts = p.prop ? l.stats.props : l.stats.models;
      counts[p.m] = (counts[p.m] ?? 0) + 1;
    }
    return { name: area + '_w' + wave, layout: l };
  }
  return { l, km, grade, road, prop, building, finish };
}
