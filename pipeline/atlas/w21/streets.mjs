import { bakeStreets } from '../../../channel/h3/engine/city-streets.js';
import { centroid, r2, segDist } from '../blocks/geom.mjs';

// Width includes both walks. Keep distributed traffic on longer through streets.
const profiles = {
  lane: [9, 2],
  old: [10.5, 2.5],
  neighbourhood: [11.5, 2.75],
  market: [13, 3.5],
  service: [12, 3],
  collector: [13, 3],
};
function classify(l, r, sites) {
  const parts = r.line.slice(1).map((b, i) => [r.line[i], b]);
  const length = parts.reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0);
  if (length > 1450) return 'collector';
  const near = sites
    .map((s) => ({ ...s, d: Math.min(...parts.map(([a, b]) => segDist(s.at, a, b))) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 4);
  const zone = near[0]?.zone;
  if (length < 125 && zone !== 'industrial' && zone !== 'port') return 'lane';
  if (zone === 'industrial' || zone === 'port') return 'service';
  if (zone === 'residential' || zone === 'residential_dense') return 'neighbourhood';
  if (l.city === 'ALD' || near.some((p) => p.id.includes('-OHB-'))) return 'old';
  return 'market';
}
function align(placements, road) {
  const curb = road.w / 2 - road.walk;
  for (let i = 1; i < road.line.length; i++) {
    const a = road.line[i - 1],
      b = road.line[i],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz);
    if (!len) continue;
    for (const p of placements) {
      if (p.localKerb || p.noParking) continue;
      const x = p.at[0] - a[0],
        z = p.at[1] - a[1],
        s = (x * dx + z * dz) / len,
        u = (z * dx - x * dz) / len;
      if (s < 0 || s > len) continue;
      if (p.p.piece === 'car') {
        if (Math.abs(Math.abs(u) - 2.35) < 0.09) p.noParking = road.id;
        continue;
      }
      if (Math.min(Math.abs(Math.abs(u) - 4.3), Math.abs(Math.abs(u) - 4.8)) > 0.1) continue;
      const shift = Math.sign(u) * (curb - 3.5);
      p.at = [r2(p.at[0] - (dz / len) * shift), r2(p.at[1] + (dx / len) * shift)];
      p.localKerb = road.id;
    }
  }
}
export function localStreets(l) {
  profileStreets(l);
  l.streets = bakeStreets(l);
}
export function profileStreets(l) {
  const sites = l.lots.map((p) => ({ id: p.id, zone: p.zone, at: centroid(p.poly) }));
  const fixtures = l.place.filter((p) => p.m === 'street_kit' && !p.lot && !p.streetZone && !p.outside);
  const counts = {};
  for (const r of l.roads) {
    if (r.cls !== 'local' || r.section || r.id === l.streetscape?.local?.id || r.id === 'BEL-S3060') continue;
    const use = classify(l, r, sites);
    r.streetUse = use;
    counts[use] = (counts[use] ?? 0) + 1;
    [r.w, r.walk] = profiles[use];
    if (use !== 'collector') align(fixtures, r);
  }
  l.draft.streetTypes = counts;
}
