import { cut } from '../draft/cut.mjs';
import { localStreets } from '../w21/streets.mjs';
import { detailStreets } from '../w16/street-details.mjs';

const areas = [
  ['IRV_company', [75.78, 61.55, 77.22, 62.45], { tree: 'tall', lamp: 1, brickShops: true }],
  ['THW_oldpines', [143.9, 86.32, 145.25, 87.22], { tree: 'conifer', lamp: 3, stone: 'slate' }],
];
function housing(area, box, style, locked) {
  const l = cut(area, box);
  const factory = l.city === 'IRV';
  l.draft = { wave: 22, skyline: { lowered: 0 } };
  const homeLots = new Set(
    l.lots.filter((p) => p.zone === 'residential_dense' && p.kind === 'filler' && !locked.has(p.id)).map((p) => p.id),
  );
  for (const p of l.place) {
    if (p.prop || !homeLots.has(p.lot)) continue;
    if (p.m === 'apartment_block') p.p.floors = (factory ? 5 : 3) + (p.p.seed % 3);
    if (p.m === 'rowhouse') p.p.floors = factory ? 3 : 2;
    if (p.m === 'residential_tower' && (!factory || p.p.seed % 4)) {
      p.m = 'apartment_block';
      p.p = { ...p.p, w: Math.min(28, p.p.w), d: Math.min(18, p.p.d), floors: factory ? 6 : 4 };
    }
  }
  for (const r of l.roads) if (r.cls === 'arterial') r.role = 'district';
  localStreets(l);
  l.lodDist = [135, 390];
  l.trial = { phase: 'W22', ...detailStreets(l, locked, style) };
  // Brookton overpass occupies the front four metres. Keep the rear wall in place.
  const cafe = l.place.find((p) => p.lot === 'IRV-CTW-1524' && p.p.seed === 37703);
  if (cafe && !locked.has(cafe.lot)) {
    cafe.p.d = 8;
    cafe.at = [-716.48, -395.65];
  }
  return { layout: l, name: area + '_w22' };
}
export function housingAreas(locked) {
  return areas.map(([area, box, style]) => housing(area, box, style, locked));
}
