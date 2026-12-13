import { corners, origin } from '../w11/pilot.mjs';
import { towerLot } from '../w12/square.mjs';
import { buildModel } from '../../../channel/atlas/kit/kit.mjs';
import * as shop from '../../../channel/atlas/kit/models/shopfront_walkup.mjs';
import * as office from '../../../channel/atlas/kit/models/office_midrise.mjs';
import * as tower from '../../../channel/atlas/kit/models/office_tower.mjs';
import { streetIndex } from '../blocks/geom.mjs';

export const name = 'BEL_downtown_w13';
const modules = { shopfront_walkup: shop, office_midrise: office, office_tower: tower };
const named = new Map([
  [88736, 'THE WHARF'],
  [70326, 'COPPER FINCH'],
  [31476, 'LINDEN SOCIAL'],
  [31014, 'THE OLD PIER'],
  [9326, 'BAYLEAF GRILL'],
  [79662, 'SALT & SAGE'],
  [73506, 'VIA LINDEN'],
  [3071, 'UNION TRUST'],
  [26066, 'LINDEN HOUSE'],
  [52637, 'LANGWICK CENTRE'],
  [98176, 'EASTGATE'],
  [63123, 'WESTGATE'],
]);
const service = new Map([
  ['BEL-FIN-0650', 86286],
  ['BEL-FIN-0694', 56646],
]);
function selected(p) {
  if (p.prop || !Object.hasOwn(modules, p.m)) return false;
  if (p.lot === towerLot || (service.has(p.lot) && service.get(p.lot) === p.p.seed)) return true;
  if (!corners.includes(p.lot)) return false;
  const dx = Math.abs(p.at[0] - origin[0]),
    dz = Math.abs(p.at[1] - origin[1]);
  return p.m === 'office_tower' || (dx <= 156 && dz < 32) || (dx < 32 && dz < 68);
}

export function portal(p, streets, obstacles, city = 'BEL') {
  const { w, d, seed, tenant } = p.p;
  const source = buildModel(modules[p.m], { ...p.p, city }, 2);
  const original = source.anchors.find((a) => a.name === 'entrance');
  const use = p.lot === towerLot ? 'landmark' : p.m === 'shopfront_walkup' ? tenant : 'office';
  if (!use || !original || source.errors.length) throw Error(p.lot + ' · invalid frontage ' + seed);
  // A central door for the bank and clinic, and a wider office bay at Linden House.
  const count = use === 'bank' || use === 'clinic' || seed === 26066 ? Math.ceil(w / 6) : Math.round(w / 5);
  const pitch = w / count;
  const recess = { landmark: 2.5, office: 1.85, bank: 1.45 }[use] ?? 0.7;
  const side = p.p.corner ? 1 : p.p.corner_l ? -1 : 0;
  const t = (p.rot * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t);
  const clear = (x) => {
    for (let z = d / 2 - recess + 0.9; z <= d / 2 + 3.2; z += 0.2) {
      const X = p.at[0] + x * c + z * s,
        Z = p.at[1] - x * s + z * c;
      if (streets.inRoad(X, Z) || obstacles.some((o) => Math.hypot(o.at[0] - X, o.at[1] - Z) < o.radius)) return false;
    }
    return true;
  };
  const bays = Array.from({ length: count }, (_, i) => (i + 0.5) * pitch - w / 2);
  bays.sort((a, b) => Math.abs(a - original.pos[0]) - Math.abs(b - original.pos[0]));
  const entry = bays.find(clear);
  if (entry == null || pitch < 4 || pitch > 6) return null;
  return { use, count, entry, recess, side };
}

export function entranceObstacles(layout) {
  return layout.place
    .filter((p) => p.prop && ['street_kit', 'plaza_kit'].includes(p.m))
    .map((p) => ({
      at: p.at,
      radius: p.walkBoxes
        ? Math.max(
            ...p.walkBoxes.map(([x, z, X, Z]) =>
              Math.hypot(Math.max(Math.abs(x), Math.abs(X)), Math.max(Math.abs(z), Math.abs(Z))),
            ),
          ) + 0.72
        : ({ tree: 1.25, planter: 1.2, bench: 1.65, cafe_set: 2.0, bus_stop: 2.5, car: 2.8, bike_rack: 1.6 }[
            p.p.piece
          ] ?? 0.95),
    }));
}

export function architecture(base) {
  if (base.trial?.phase !== 'W12') throw Error('W13 requires the approved downtown W12');
  const layout = structuredClone(base),
    streets = streetIndex(layout);
  const obstacles = entranceObstacles(layout);
  const fronts = layout.place.filter(selected);
  for (const p of fronts) {
    const local = obstacles.filter(
      (o) => Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]) < Math.hypot(p.p.w, p.p.d) / 2 + 7,
    );
    p.frontage = portal(p, streets, local);
    if (!p.frontage) throw Error(p.lot + ' · no clear entrance ' + p.p.seed);
    if (named.has(p.p.seed)) p.name = named.get(p.p.seed);
  }
  layout.source += ' + W13 street architecture';
  layout.trial = { ...base.trial, phase: 'W13', base: 'BEL_downtown_w12', frontages: fronts.length };
  return layout;
}
