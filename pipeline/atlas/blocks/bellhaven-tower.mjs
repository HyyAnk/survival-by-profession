import { LotGrid, inside, edgeDist, footprint, r2 } from './geom.mjs';
import { buildModel } from '../../../channel/atlas/kit/kit.mjs';
import * as office from '../../../channel/atlas/kit/models/office_tower.mjs';

// Include the actual search grid in CLI failures, even when no layout was saved.
function siteError(lot, grid, reason) {
  const step = Math.max(1, Math.ceil(grid.nu / 64), Math.ceil(grid.nvv / 24));
  const lines = [
    lot.id + ' · ' + reason,
    'NW ' + [grid.u0, grid.v0].map(r2) + ' · ' + step + ' m/sample · . free, # blocked',
  ];
  for (let j = 0; j < grid.nvv; j += step) {
    let row = '';
    for (let i = 0; i < grid.nu; i += step)
      row += !inside(grid.center(i, j), lot.poly) ? ' ' : grid.at(i, j) ? '#' : '.';
    lines.push('|' + row + '|');
  }
  return Error(lines.join('\n'));
}

// The parcel tapers to a narrow spur. Size from the usable orthogonal core,
// never from the average of its vertices. Keep the south entrance on the plaza.
export function bellhavenTower(lot, onStreet) {
  const free = (x, z) => inside([x, z], lot.poly) && edgeDist([x, z], lot.poly) >= 5 && !onStreet(x, z);
  const grid = new LotGrid(lot.poly, [1, 0], 1, free);
  const room = grid.maxRect({ minI: 50, minJ: 46 });
  if (!room) throw siteError(lot, grid, 'no 50 × 46 m core for Bellhaven Tower');
  const rect = grid.rect(room);
  const at = [rect.c[0], rect.v0 + 23].map(r2);
  const tower = {
    m: office.meta.id,
    lot: lot.id,
    name: lot.name,
    landmark: 'BEL-tower',
    at,
    rot: 0,
    p: { seed: 341, w: 46, d: 42, floors: 45, open_l: true, open_r: true },
  };
  const envelope = towerEnvelope(tower);
  for (const p of envelope.podium) if (!free(...p)) throw siteError(lot, grid, 'unsafe podium at ' + p);
  return tower;
}

export function towerEnvelope(tower) {
  const model = buildModel(office, { ...tower.p, city: 'BEL' }, 2);
  const part = (name) => model.parts.find((p) => p.name === name);
  const shaft = part('tower shaft'),
    base = part('podium');
  if (!shaft || !base || shaft.at[1] !== base.size[1] || !part('upper shaft') || model.errors.length)
    throw Error(tower.lot + ' · incomplete tower or detached shaft');
  const podium = footprint(tower.at, tower.rot, tower.p.w, tower.p.d);
  const shaftRing = footprint(
    [tower.at[0] + shaft.at[0], tower.at[1] + shaft.at[2]],
    tower.rot,
    shaft.size[0],
    shaft.size[2],
  );
  if (!shaftRing.every((p) => inside(p, podium))) throw Error(tower.lot + ' · shaft outside podium');
  return { podium, shaft: shaftRing, baseHeight: r2(base.size[1]), height: r2(model.bbox.max[1]) };
}
