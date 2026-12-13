import { corners, origin } from '../w11/pilot.mjs';
import { arrangeFrontages } from './frontage.mjs';
import { makeSquare, towerLot } from './square.mjs';
import { applySideExposure } from '../side-expose.mjs';
import { streetIndex, footprint, overlap, inside, r2, area } from '../blocks/geom.mjs';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { meta as shop } from '../../../channel/atlas/kit/models/shopfront_walkup.mjs';
import { meta as flats } from '../../../channel/atlas/kit/models/apartment_block.mjs';
import { meta as office } from '../../../channel/atlas/kit/models/office_midrise.mjs';
import { meta as tower } from '../../../channel/atlas/kit/models/office_tower.mjs';
import { meta as parking } from '../../../channel/atlas/kit/models/parking_lot.mjs';

export const baseName = 'BEL_W11_B2',
  name = 'BEL_downtown_w12';
export const sites = [...corners, towerLot, 'BEL-FIN-0650', 'BEL-FIN-0694'];
const models = Object.fromEntries([shop, flats, office, tower, parking].map((m) => [m.id, m]));
const lotsOf = (d, id) => d.place.filter((p) => p.lot === id && !p.prop);
const counts = (ps) =>
  Object.fromEntries(Object.entries(Object.groupBy(ps, (p) => p.m)).map(([k, v]) => [k, v.length]));

function checkLot(layout, lot, streets) {
  const buildings = lotsOf(layout, lot.id),
    rings = [];
  if (!buildings.length || layout.mass.some((m) => m.lot === lot.id)) throw Error(lot.id + ' · unfinished blocks');
  for (const b of buildings) {
    const spec = models[b.m]?.params;
    if (!spec) throw Error(lot.id + ' · unsupported building ' + b.m);
    for (const k of ['w', 'd', 'floors']) {
      const rule = spec[k];
      if (
        rule &&
        (!Number.isFinite(b.p[k]) || b.p[k] < rule.min || b.p[k] > rule.max || (b.p[k] - rule.min) % (rule.step || 1))
      )
        throw Error(lot.id + ' · invalid ' + k + ' on ' + b.p.seed);
    }
    const ring = footprint(b.at, b.rot, b.p.w, b.p.d);
    if (rings.some((q) => overlap(q, ring, 0.02))) throw Error(lot.id + ' · overlap at ' + b.at);
    for (const [i, a] of ring.entries()) {
      const end = ring[(i + 1) % 4],
        steps = Math.ceil(Math.hypot(a[0] - end[0], a[1] - end[1]) * 4);
      for (let j = 0; j < steps; j++) {
        const p = a.map((v, k) => v + ((end[k] - v) * j) / steps);
        if (!inside(p, lot.poly) || streets.inRoad(...p)) throw Error(lot.id + ' · boundary or road at ' + p);
      }
    }
    rings.push(ring);
  }
  return counts(buildings);
}

export function develop(base, source, usage) {
  if (base.trial?.variant !== 'B2' || base.streets.key !== streetsKey(base) || base.atlas_version !== 2)
    throw Error('Expected approved B2 layout and matching street bake');
  for (const episode of Object.values(usage.episodes))
    for (const id of [...sites, 'BEL-tower']) if (episode.lots[id] === 'featured') throw Error('Protected site ' + id);
  const layout = structuredClone(base),
    streets = streetIndex(layout);
  arrangeFrontages(layout, source);
  const landmark = makeSquare(layout, streets);
  const scope = layout.place.filter((p) => corners.includes(p.lot) || p.lot === towerLot);
  applySideExposure({ place: scope, mass: [], LIB: models, onStreet: (x, z) => streets.onStreet(x, z, 0.5) });
  const lots = sites.map((id) => {
    const lot = layout.lots.find((l) => l.id === id);
    const models = checkLot(layout, lot, streets);
    return {
      from: id,
      to: id,
      what: lot.what,
      area: r2(Math.abs(area(lot.poly))),
      before: lotsOf(base, id).length,
      after: lotsOf(layout, id).length,
      models,
      removedMass: base.mass.filter((m) => m.lot === id).length,
    };
  });
  layout.source += ' + W12 Bellhaven';
  layout.trial = {
    phase: 'W12',
    base: baseName,
    origin,
    lots,
    landmark,
    buildings: layout.place.filter((p) => !p.prop).length,
  };
  return layout;
}
