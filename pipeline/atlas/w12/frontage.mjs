import { centroid, r2, rotOf, hash32 } from '../blocks/geom.mjs';
import { lotUse } from '../lot-use.mjs';
import { corners } from '../w11/pilot.mjs';

// Retain B2's frontage parcels and step the skyline away from the crossing.
// Keys identify placements in the pinned W5 layout, not random new selections.
const floors = new Map([
  [76689, 5],
  [88736, 4],
  [63123, 7],
  [70326, 4],
  [84258, 5],
  [88788, 9],
  [8527, 4],
  [9326, 5],
  [98176, 8],
  [31014, 4],
  [79662, 4],
  [31476, 3],
  [82832, 22],
  [39991, 26],
  [25947, 32],
  [9913, 23],
  [13624, 36],
  [10781, 24],
  [26066, 9],
  [52637, 27],
  [72052, 37],
  [17814, 25],
  [71352, 31],
  [68176, 27],
  [71570, 35],
  [67542, 32],
  [61445, 23],
  [73506, 4],
]);
export const shopUses = new Map([
  ['MILL STREET COFFEE', 'cafe'],
  ['NORTHSIDE MEDICAL', 'clinic'],
  ['WELLS CHEMIST', 'pharmacy'],
  ['THE ANCHOR', 'bar'],
  ['LANTERN GRILL', 'restaurant'],
  ['RED DOOR', 'restaurant'],
  ['RISE & CRUMB', 'bakery'],
  ['CLIP JOINT', 'barbershop'],
  ['IRON GYM', 'gym'],
  ['CORNER CUP', 'cafe'],
  ['OSTERIA NINA', 'restaurant'],
  ['MERCHANTS TRUST', 'bank'],
  ['GREYWATER BANK', 'bank'],
  ['HARBOR CAFE', 'cafe'],
]);

function setService(layout, source, id, seed, name) {
  const lot = layout.lots.find((l) => l.id === id);
  if (!lot || !source.has(id)) throw Error(id + ' · missing service site');
  const use = lotUse(source.get(id));
  const shop = layout.place.find((p) => p.lot === id && p.m === 'shopfront_walkup' && p.p.seed === seed);
  if (!shop || shopUses.get(name) !== use) throw Error(id + ' · service and shop disagree');
  lot.what = use;
  shop.p.tenant = use;
  shop.name = name;
}

function bankCorner(layout) {
  const bank = layout.place.find((p) => p.lot === 'BEL-FIN-0450' && p.p.seed === 84668 && p.m === 'office_tower');
  if (!bank || bank.p.d !== 28) throw Error('BEL-FIN-0450 · expected B2 forecourt');
  // Split the old tower footprint into the bank, an east passage and a rear wing.
  const th = (bank.rot * Math.PI) / 180;
  const at = (x, z) =>
    [bank.at[0] + x * Math.cos(th) + z * Math.sin(th), bank.at[1] - x * Math.sin(th) + z * Math.cos(th)].map(r2);
  const front = at(0, 6);
  layout.place.push({
    m: 'shopfront_walkup',
    lot: bank.lot,
    at: at(-4.7, -8),
    rot: bank.rot - 90,
    name: 'CORNER CUP',
    p: { seed: 12045, w: 10, d: 16, floors: 4, tenant: 'cafe' },
  });
  for (const side of [-1, 1]) {
    layout.place.push({
      m: 'ground_kit',
      prop: true,
      lot: bank.lot,
      at: at(side * 11, 6),
      rot: bank.rot,
      p: { seed: 12050 + side, piece: 'paving', w: 3.5, d: 15.5, pattern: 'border' },
    });
    for (const z of [2, 10])
      layout.place.push({
        m: 'street_kit',
        prop: true,
        lot: bank.lot,
        at: at(side * 11.7, z),
        rot: bank.rot,
        p: { piece: 'tree', scale: 0.77, kind: 'plane', form: 4, seed: 11200 + side + z },
      });
  }
  Object.assign(bank, { m: 'shopfront_walkup', at: front, p: { seed: 60, w: 18, d: 16, floors: 5, corner_l: true } });
}

function replaceBlock(layout, m) {
  const [a, b, , d] = m.poly;
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]),
    depth = Math.hypot(d[0] - a[0], d[1] - a[1]);
  const at = centroid(m.poly).map(r2),
    rot = r2(rotOf(m.front ?? [a[1] - b[1], b[0] - a[0]]));
  const seed = (hash32(m.lot + ':' + at.join()) % 90000) + 10000;
  const add = (model, p, prop = false) =>
    layout.place.push({ m: model, lot: m.lot, at, rot, p: { ...p, seed }, ...(prop ? { prop } : {}) });
  if (depth < 11.9) {
    // One inner strip is just 7.9 m deep. Keep a courtyard rather than
    // extending apartments through the buildings on the opposite frontage.
    if (m.h > 12) throw Error(m.lot + ' · unexpected shallow block');
    add('ground_kit', { piece: 'paving', w: 29, d: 7, pattern: 'bands' }, true);
    add('plaza_kit', { piece: 'pergola', size: 10 }, true);
    return;
  }
  const w = Math.min(28, 2 * Math.floor((width - 0.1) / 2));
  add('apartment_block', { w, d: 12, floors: Math.max(4, Math.min(7, Math.round(m.h / 3.3))) });
}

export function arrangeFrontages(layout, source) {
  for (const p of layout.place.filter((p) => corners.includes(p.lot) && !p.prop)) {
    if (floors.has(p.p.seed)) p.p.floors = floors.get(p.p.seed);
    // Break up the back row and leave daylight between the two eastern peaks.
    if (p.m === 'office_tower' && [45756, 77711].includes(p.p.seed)) {
      p.m = 'office_midrise';
      p.p.d = Math.min(24, p.p.d);
      p.p.floors = p.p.seed === 45756 ? 11 : 8;
    }
    if (p.m === 'shopfront_walkup' && shopUses.has(p.name)) p.p.tenant = shopUses.get(p.name);
  }
  bankCorner(layout);
  setService(layout, source, 'BEL-FIN-0450', 60, 'GREYWATER BANK');
  setService(layout, source, 'BEL-FIN-0650', 86286, 'THE ANCHOR');
  setService(layout, source, 'BEL-FIN-0694', 56646, 'LANTERN GRILL');
  const blocks = layout.mass.filter((m) => corners.includes(m.lot));
  for (const m of blocks) replaceBlock(layout, m);
  layout.mass = layout.mass.filter((m) => !corners.includes(m.lot));
}
