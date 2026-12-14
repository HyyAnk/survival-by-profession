import { bakeStreets } from '../../../channel/h3/engine/city-streets.js';
import { terrainOf, samples } from './survey.mjs';

function inland(l, source) {
  const { water } = terrainOf(l);
  for (const r of l.roads)
    for (const side of [0, 1]) {
      const points = side ? r.line.slice().reverse() : r.line.slice();
      if (!water(...points[0])) continue;
      const atlas = source.roads
        .find((o) => o.id === r.id)
        .line.map((p) => p.map((v, i) => Math.round(1000 * (v - l.frame.origin_km[i]))));
      const idx = atlas.findIndex((p) => p.every((v, i) => Math.abs(v - points[0][i]) < 1));
      if (idx < 0) throw Error('Unknown road end ' + r.id);
      const direction = side ? 1 : -1;
      for (let j = idx + direction; atlas[j] && water(...points[0]); j += direction) points.unshift(atlas[j]);
      if (water(...points[0])) {
        // A local street starts in the river even in the source. Retreat to a dry verge.
        const grid = [...samples(points)];
        const first = grid.findIndex(([x, z]) =>
          [
            [0, 0],
            [10, 0],
            [-10, 0],
            [0, 10],
            [0, -10],
          ].every(([a, b]) => !water(x + a, z + b)),
        );
        if (first < 0) throw Error('No dry terminus ' + r.id);
        let length = 0;
        while (points.length > 1) {
          length += Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]);
          points.shift();
          if (length > first) break;
        }
        points.unshift(grid[first]);
      }
      r.line = side ? points.reverse() : points;
    }
}
export function repairRoads(l, source) {
  if (l.city === 'KES') {
    const road = (id) => l.roads.find((r) => r.id === 'KES-S' + id);
    const [a, b] = road(1829).line.slice(1, 3);
    const x = 37;
    road(1807).line.splice(-2, 2, [x, a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0])]);
    road(662).line.splice(-1, 1, road(60).line.at(-1).slice());
    // Blend the abrupt 120 m quay boundary across the whole carriageway.
    l.waterfront.grade = { from: [-292, 266], to: [-152, 322], half: 28 };
  } else if (l.city === 'ALD') {
    const r = l.roads.find((r) => r.id === 'ALD-S3');
    // Surveyed straight truss axis, continuing past the two ramp feet.
    const axis = (x) => [x, 474.525 - ((x + 210.838) * 0.1877325263) / 0.9822201884];
    r.line = [r.line[0], [-690, 553.594], axis(-562), axis(94), [225, 376.04], r.line.at(-1)];
    r.useKitProfile = true;
    for (const p of l.place)
      if (p.prop && p.streetZone === r.id && p.at[0] > -570 && p.at[0] < 100) p.obsoleteFrontage = true;
  } else if (l.city === 'IRV') inland(l, source);
  l.streets = bakeStreets(l);
}
