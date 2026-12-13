import { bellhavenTower, towerEnvelope } from '../blocks/bellhaven-tower.mjs';
import { footprint, inside, r2 } from '../blocks/geom.mjs';

export const towerLot = 'BEL-FIN-0605';

// The forecourt stays clear on the lobby axis. Limit the two garden wings
// to rectangles that fit the actual parcel, including its diagonal east edge.
export function makeSquare(layout, streets) {
  const lot = layout.lots.find((l) => l.id === towerLot);
  if (lot?.kind !== 'landmark' || layout.place.some((p) => p.lot === towerLot && !p.prop))
    throw Error(towerLot + ' · changed site');
  const tower = bellhavenTower(lot, streets.onStreet);
  layout.mass = layout.mass.filter((m) => m.lot !== towerLot);
  layout.place.push(tower);
  const put = (dx, dz, m, p, rot = 0) => {
    const at = [r2(tower.at[0] + dx), r2(tower.at[1] + dz)];
    const size = p.size || 2;
    if (!footprint(at, rot, p.w || size, p.d || size).every((q) => inside(q, lot.poly) && !streets.onStreet(...q)))
      throw Error(towerLot + ' · plaza outside parcel at ' + at);
    layout.place.push({ m, at, rot, lot: towerLot, prop: true, p: { seed: 95000 + layout.place.length, ...p } });
  };
  const cover = (x, z, w, d, pattern) =>
    put(x, z, 'ground_kit', { piece: 'paving', w, d, pattern, seed: pattern === 'grid' ? 4 : 10 });
  cover(0, 31, 38, 19, 'border');
  for (const sign of [-1, 1]) {
    const at = (x, z, m, p, rot) => put(sign * x, z, m, p, rot);
    cover(sign * 35, 31, 32, 19, 'grid');
    cover(sign * 45, 0, 40, 38, 'border');
    cover(sign * 80, 0, 28, 38, 'bands');
    cover(sign * 73, 31, 40, 19, 'grid');
    at(45, 0, 'plaza_kit', { piece: sign < 0 ? 'fountain' : 'monument', size: sign < 0 ? 12 : 7, variant: 0 });
    at(45, 12, 'plaza_kit', { piece: 'seat_steps', size: 10 });
    at(17, 30, 'plaza_kit', { piece: 'flagpoles', size: 6 });
    for (const z of [-12, 0, 12]) {
      at(78, z, 'ground_kit', { piece: 'lawn', w: 18, d: 10, lift: 0.05 });
      for (const x of [73, 83]) at(x, z, 'street_kit', { piece: 'tree', kind: 'plane', scale: 1.08 });
    }
    for (const x of [29, 41, 53, 65, 77, 89]) {
      at(x, 34, 'plaza_kit', { piece: 'planter_ring', size: 3 });
      at(x, 34, 'street_kit', { piece: 'tree', kind: 'plane', scale: 0.85 });
      at(x, 31, 'street_kit', { piece: 'bench' }, 180);
    }
    for (const x of [32, 58]) for (const z of [-13, 11]) at(x, z, 'street_kit', { piece: 'lamp' });
  }
  return { id: towerLot, at: tower.at, floors: tower.p.floors, ...towerEnvelope(tower) };
}
