import { lotUse } from '../lot-use.mjs';
import { segDist } from '../blocks/geom.mjs';

function spaceStations(l, locked) {
  const roads = l.roads.filter((r) => r.cls === 'arterial');
  const groups = new Map();
  for (const p of l.place)
    if (p.m === 'gas_station') {
      if (!groups.has(p.lot)) groups.set(p.lot, []);
      groups.get(p.lot).push(p);
    }
  const retained = [],
    candidates = [];
  for (const [lot, places] of groups) {
    if (locked.has(lot)) {
      retained.push(...places);
      continue;
    }
    for (const p of places) {
      const distance = Math.min(...roads.flatMap((r) => r.line.slice(1).map((b, i) => segDist(p.at, r.line[i], b))));
      candidates.push({ p, distance });
    }
  }
  for (const { p, distance } of candidates.sort((a, b) => a.distance - b.distance)) {
    if (
      distance > 110 ||
      retained.some((q) => q.lot === p.lot || Math.hypot(q.at[0] - p.at[0], q.at[1] - p.at[1]) < 420)
    )
      continue;
    retained.push(p);
  }
  for (const lot of l.lots) {
    const group = groups.get(lot.id);
    if (!group || locked.has(lot.id)) continue;
    const pump = group.find((p) => retained.includes(p));
    if (!pump) lot.what = 'shops_row';
    let i = 0;
    for (const p of group) {
      if (p === pump) continue;
      const { seed, w, d } = p.p;
      if (i++ % 3 === (pump ? 0 : 2)) {
        p.m = 'parking_lot';
        p.p = { seed, w: Math.min(w, 36), d: Math.min(d, 28) };
      } else {
        p.m = 'shopfront_walkup';
        p.p = {
          seed,
          w: 18,
          d: 16,
          floors: 2 + (seed % 3),
          tenant: ['bakery', 'cafe', 'restaurant', 'pharmacy'][seed % 4],
        };
      }
    }
  }
}
export function reconcile(l, source, locked) {
  for (const lot of l.lots) {
    if (typeof lot.what === 'string' || locked.has(lot.id)) continue;
    const use = lotUse(source.get(lot.id));
    if (!use) throw Error('Unresolved tenant ' + lot.id);
    lot.what = use;
  }
  if (l.city === 'BEL') spaceStations(l, locked);
  // Keep close facades at full detail and reduce the dense middle ring.
  if (l.city === 'SLT') l.lodDist = [145, 415];
}
