import { offsetPoint, station, widthAt } from '../../../channel/h3/engine/street-section.js';
import { r2 } from '../blocks/geom.mjs';

export const shopSide = { front: 2, clear: 3, furniture: 2 };
export const officeSide = { front: 1, clear: 2.5, furniture: 1.5 };
export const lindenSide = { front: 1.5, clear: 3, furniture: 1.5 };

// The existing W5 tower stands in for the bank. Keep its back wall in place
// and use the six metres released inside the lot for a paved forecourt.
export function dressCorners(layout, langwick, linden) {
  const q = langwick.section;
  const bank = layout.place.find((p) => p.lot === 'BEL-FIN-0450' && p.p.seed === 84668 && p.m === 'office_tower');
  if (!bank || bank.p.d < 26) throw Error('Missing bank corner or insufficient podium depth');
  const centre = station(q, bank.at);
  bank.p.d -= 6;
  bank.at = bank.at.map((x, i) => r2(x + 3 * [-q.axis[1], q.axis[0]][i]));
  const edge = widthAt(langwick, 0, 1).edge;
  const start = layout.place.length;
  function put(road, along, offset, piece, seed, extra = {}, lot) {
    const section = road.section;
    const rot = r2((-Math.atan2(section.axis[1], section.axis[0]) * 180) / Math.PI + (offset > 0 ? 180 : 0));
    layout.place.push({
      m: 'street_kit',
      prop: true,
      at: offsetPoint(section, along, offset).map(r2),
      rot,
      p: { piece, seed, ...extra },
      ...(lot ? { lot } : {}),
    });
  }
  // Merge paving into the walking mesh, avoiding a step at the parcel line.
  const span = bank.p.w / 2 - 0.15;
  q.forecourts = [
    [
      [-span, -0.2],
      [span, -0.2],
      [span, 6],
      [-span, 6],
    ].map(([s, u]) => offsetPoint(q, centre + s, edge + u)),
  ];
  for (const dir of [-1, 1]) {
    put(langwick, centre + dir * 9, edge + 3.8, 'planter', 8710 + dir, {}, bank.lot);
    put(langwick, centre + dir * 6.5, edge + 3.8, 'bench', 8720 + dir, {}, bank.lot);
  }
  // This shop's entrance sits 7.5 m left of the facade centre. Leave the
  // entire corner bay open and place the terrace under the shop windows.
  const coffee = layout.place.find((p) => p.lot === 'BEL-FIN-0441' && p.name === 'MILL STREET COFFEE' && p.p.corner_l);
  if (!coffee) throw Error('Missing café frontage');
  const retail = station(q, coffee.at);
  const front = -widthAt(langwick, 0, -1).edge + shopSide.front / 2;
  for (const dir of [-1, 1]) {
    put(langwick, retail + (dir < 0 ? -3.2 : 4.5), front, 'cafe_set', 8730 + dir, { tables: 2 });
    put(langwick, retail + (dir < 0 ? 0.6 : 7.9), front, 'planter', 8740 + dir);
    put(langwick, 28 + dir * 9, edge - officeSide.front / 2, 'planter', 8750 + dir);
    put(langwick, -23 + dir * 6, front, 'planter', 8760 + dir);
  }
  // Short runs on Linden, beyond the ramps and before the first trees.
  for (const side of [-1, 1])
    for (const dir of [-1, 1]) {
      const s = dir * 24;
      const offset = side * (widthAt(linden, s).half + lindenSide.furniture / 2);
      const at = offsetPoint(linden.section, s, offset);
      if (layout.place.some((p) => p.prop && Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) < 3.8)) continue;
      put(linden, s, offset, 'bollards', 8800 + dir + 3 * side);
    }
  return { added: layout.place.length - start, forecourt: { lot: bank.lot, depth: 6, width: 2 * span } };
}
