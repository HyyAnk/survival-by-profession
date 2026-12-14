import { crossingGaps, checkGrade } from '../w39/alignment.mjs';
import { network } from '../../../channel/h3/engine/junctions/network.js';
export function verifyRoutes(junction) {
  const gaps = [];
  for (const [i, r] of junction.decks.entries()) {
    checkGrade(r.line);
    for (const q of junction.decks.slice(i + 1)) gaps.push(...crossingGaps(r.line, q.line));
    if (r.from)
      for (let j = 1; j < r.line.length - 2; j++)
        gaps.push(...crossingGaps(r.line.slice(j - 1, j + 1), r.line.slice(j + 1)));
  }
  if (gaps.some((h) => h < 6.9)) throw Error(junction.site.id + ' insufficient deck clearance ' + Math.min(...gaps));
  const net = network(junction);
  for (const route of net.trips.values()) {
    checkGrade(route.line);
    if (!route.via) continue;
    for (let s = 0; s < route.length; s += 2) {
      const [x, y, z] = route.at(s);
      if (Math.abs(net.surfaceAt(x, z, y, junction.site.height) - y) > 0.12)
        throw Error(route.id + ' off deck at ' + s);
    }
  }
  return { minSeparation: gaps.length ? Math.min(...gaps) : null, trips: net.trips.size };
}
