import { distLine } from '../lib.mjs';
import { frames } from '../../../channel/h3/engine/junctions/sections.js';
export function verges(l, { decks, bore }) {
  const trees = [],
    corridors = decks.map((d) => ({ w: d.width, line: d.line.map(([x, , z]) => [x, z]) }));
  if (bore) corridors.push({ w: 25, line: bore.route.line.map(([x, , z]) => [x, z]) });
  const occupied = l.place.filter((o) => !o.prop).map((o) => [...o.at, Math.hypot(o.p.w || 16, o.p.d || 15) / 2 + 4]);
  const free = (at) =>
    ![...l.roads, ...corridors].some((r) => distLine(at, r.line) < r.w / 2 + 3.7) &&
    !occupied.some(([x, z, r]) => Math.hypot(x - at[0], z - at[1]) < r) &&
    !trees.some(([x, z]) => Math.hypot(x - at[0], z - at[1]) < 7);
  l.landStrips = [];
  for (const [i, r] of decks.entries()) {
    const fs = frames(r.line);
    l.landStrips.push({
      line: corridors[i].line,
      width: r.width + 21,
      lift: -0.058 + i * 0.011,
      color: ['#91a16b', '#839961', '#99aa76', '#899865'][i % 4],
    });
    for (let k = 4; k < fs.length - 4; k += 3) {
      const f = fs[k];
      for (const sign of [-1, 1]) {
        const [x, , z] = f.point(sign * (r.width / 2 + 6 + Math.sin(k * 8)), 0);
        if (!free([x, z])) continue;
        trees.push([x, z]);
        l.place.push({
          at: [x, z],
          m: 'street_kit',
          prop: true,
          rot: (k * 71) % 360,
          p: { piece: 'tree', kind: k % 4 ? 'round' : 'birch', seed: 725 + k * 19 + i },
        });
      }
    }
  }
}
