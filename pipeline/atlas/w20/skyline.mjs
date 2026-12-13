import { skyline } from '../../../channel/h3/engine/city-skyline.js';
import { corners } from '../w11/pilot.mjs';
import { towerLot } from '../w12/square.mjs';
import { portal, entranceObstacles } from '../w13/frontages.mjs';
import { streetIndex } from '../blocks/geom.mjs';

export function shapeSkyline(l, locked) {
  const keep = new Set([
    ...locked,
    ...corners,
    towerLot,
    ...l.lots.filter((p) => p.kind === 'landmark').map((p) => p.id),
  ]);
  const index = streetIndex(l),
    obs = entranceObstacles(l);
  let lowered = 0;
  for (const p of l.place) {
    if (p.prop || p.name || keep.has(p.lot) || !['office_tower', 'office_midrise'].includes(p.m)) continue;
    // Existing bridge rails constrain the usable bay. Retain the surveyed entrances.
    if (
      (p.lot === 'IRV-DTN-0897' && [73018, 45921].includes(p.p.seed)) ||
      (p.lot === 'ALD-OLD-0712' && [92439, 97360].includes(p.p.seed))
    )
      continue;
    const style = skyline(l.city, l.frame.origin_km, p.at, p.p.seed);
    if (p.m === 'office_tower' && style.tower) {
      p.p.floors = style.floors;
      continue;
    }
    if (p.m === 'office_midrise') {
      p.p.floors = Math.min(p.p.floors, style.base);
      continue;
    }
    const next = {
      ...p,
      m: 'office_midrise',
      p: { ...p.p, w: Math.min(30, p.p.w), d: Math.min(24, p.p.d), floors: Math.max(5, style.base - (p.p.seed % 3)) },
    };
    if (p.frontage) {
      next.frontage = portal(next, index, obs, l.city);
      if (!next.frontage) continue;
    }
    Object.assign(p, next);
    lowered++;
  }
  l.draft.skyline = { lowered };
}
