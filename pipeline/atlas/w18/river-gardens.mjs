import { offsetPoint } from '../../../channel/h3/engine/street-section.js';
import { avenueTree, footprints } from '../w14/furniture.mjs';
import { r2 } from '../blocks/geom.mjs';

// The strip between Margate and the river belongs to the public bank. Short
// beds follow the slope. The gaps align with the crossing and the side street.
export function riverGardens(layout) {
  const road = layout.roads.find((r) => r.id === 'ALD-S219'),
    q = road.section;
  const rot = r2((-Math.atan2(q.axis[1], q.axis[0]) * 180) / Math.PI);
  let seed = 182190;
  function add(m, p, s, u, turn = 0) {
    const item = { m, p, at: offsetPoint(q, s, u).map(r2), rot: rot + turn, prop: true, outside: true };
    if (m === 'street_kit') {
      item.streetZone = road.id;
      item.walkBoxes = footprints(p, layout.city);
      item.lightSite = 0;
    }
    layout.place.push(item);
  }
  // Keep the existing grove in the western beds. The outer row frames a 3 m path.
  for (const s of [-125, -108, -40, -23, -9, 10, 24, 41, 55]) {
    add('ground_kit', { piece: 'lawn', w: 12, d: 7, seed: seed++ }, s, -18);
    add('ground_kit', { piece: 'lawn', w: 12, d: 9, seed: seed++ }, s, -29);
    if (s < -30) continue;
    add('street_kit', avenueTree(seed++, 'birch', layout.city), s + 2, -18);
    add('street_kit', avenueTree(seed++, 'conifer', layout.city), s - 2, -29);
    add('ground_kit', { piece: 'bed', w: 4, d: 1.5, seed: seed++ }, s - 3, -15.5);
    if (s === -23 || s === 10 || s === 41) add('street_kit', { piece: 'bench', seed: seed++ }, s + 4, -13.6);
  }
}
