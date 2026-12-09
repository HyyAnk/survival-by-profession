// A surface car park: the flat, open break in a row of buildings (swap-friendly filler). Four whole styles; the cars,
// lamps, trees and crates come from street_kit, each with its own seed, and the lot is never full the same way twice.

export const meta = {
  id: 'parking_lot',
  kit: 1,
  group: 'large',
  title: 'Surface car park',
  status: 'approved',
  author: 'claude',
  serves: ['parking', 'parking_lot', 'empty_lot'],
  zones: ['downtown', 'commercial', 'residential_dense', 'industrial', 'port'],
  params: { w: { min: 16, max: 40, step: 2 }, d: { min: 14, max: 30, step: 2 } },
  defaults: { w: 24, d: 18, seed: 1 },
  anchors: ['entrance', 'parking'],
  signs: [],
  samples: [
    { name: 'car park, 24 × 18 m', w: 24, d: 18, seed: 3 },
    { name: 'small lot, 16 × 14 m', w: 16, d: 14, seed: 8 },
    { name: 'big lot, 40 × 30 m', w: 40, d: 30, seed: 5 },
    { name: 'deep lot, 18 × 28 m', w: 18, d: 28, seed: 12 },
  ],
};

const O = { solid: false };

export function build(k, p) {
  const { w, d } = p;
  // ---- every seeded choice first ----
  const style = k.pick(['open', 'fenced', 'yard', 'municipal'], 'style');
  const fill = k.pick([0.25, 0.45, 0.65, 0.85], 'how full'), gate = k.pick(['left', 'right', 'centre'], 'entrance');
  const booth = style === 'fenced' || k.chance(0.35, 'booth'), hoarding = k.chance(0.3, 'hoarding'), nLamp = k.int(1, 4, 'lamps');
  const rs = Array.from({ length: 120 }, () => k.rng());
  const gx = gate === 'centre' ? 0 : (gate === 'left' ? -1 : 1) * (w / 2 - 3.5);

  // ---- ground ----
  k.box([0, 0, 0], [w, 0.1, d], style === 'yard' ? 'soil' : 'asphalt', { ...O, name: 'ground' });
  k.ground(0.1);

  // ---- bays: rows of cars nose to the back wall and nose to the street, an aisle between ----
  const bay = 2.7, deep = 5.2, rows = d >= 22 ? [-d / 2 + 0.6 + deep / 2, d / 2 - 2.4 - deep / 2] : [-d / 2 + 0.6 + deep / 2];
  if (d >= 28) rows.push(0);
  const nb = Math.floor((w - 1.2) / bay), x0 = -(nb * bay) / 2;
  let ri = 0;
  for (const [j, z] of rows.entries()) for (let i = 0; i < nb; i++) {
    const x = x0 + (i + 0.5) * bay, u = rs[ri++ % 120];
    if (Math.abs(x - gx) < 3.4 && z > 0) continue;        // keep the way in clear
    if (style !== 'yard' && k.lod === 0 && i > 0) k.box([x0 + i * bay, 0.1, z], [0.1, 0.02, deep], 'line', { lod: 0, ...O });
    if (style === 'municipal' && i % 6 === 3 && j === 0) {  // a tree island instead of a bay
      k.box([x, 0.1, z], [2.2, 0.18, deep - 0.4], 'grass', { lod: 1, ...O, name: 'tree island' }); k.place('street_kit', [x, 0.28, z], { piece: 'tree', city: p.city, scale: 0.75 });
      continue;
    }
    if (u < fill) k.place('street_kit', [x + (rs[ri++ % 120] - 0.5) * 0.3, 0.1, z + (rs[ri++ % 120] - 0.5) * 0.5], { piece: 'car', short: true }, style === 'yard' ? 90 + (rs[ri++ % 120] - 0.5) * 24 : 90);
  }
  if (style === 'yard') {                                 // a working yard: things lying about
    k.place('street_kit', [w / 2 - 2.4, 0.1, d / 2 - 3.2], { piece: 'crates' }); k.place('street_kit', [-w / 2 + 2.6, 0.1, 1.0], { piece: 'crates' }, 40);
    k.box([w / 2 - 3.2, 0.1, -1.5], [2.4, 2.5, 6.0], 'metal', { name: 'container', rotY: 0 });
    k.box([-w / 2 + 3.0, 0.1, -d / 2 + 2.2], [3.2, 2.6, 2.6], 'wall_c', { name: 'site cabin' });
  }

  // ---- booth and barrier at the way in ----
  if (booth) {
    const bx = gx + (gx > 0 ? -1 : 1) * 3.0, cab = k.box([bx, 0.1, d / 2 - 1.6], [1.7, 2.3, 1.7], 'wall_b', { name: 'booth' });
    k.box([bx, 2.4, d / 2 - 1.6], [2.2, 0.12, 2.2], 'metal_dark', { lod: 1, ...O });
    for (const f of ['+z', '+x', '-x']) k.panel(cab, f, { x: 0, y: 0.95, w: 1.2, h: 0.9 }, 'glass', { proud: 0.04, flat: k.lod >= 1 });
    k.box([gx, 0.95, d / 2 - 1.0], [3.4, 0.09, 0.09], 'car_5', { lod: 1, ...O, name: 'barrier arm' });
    if (k.lod === 0) k.box([gx + (gx > 0 ? -1 : 1) * 1.8, 0.1, d / 2 - 1.0], [0.25, 1.0, 0.25], 'metal_dark', { lod: 0, ...O });
  }

  // ---- lamps, a blank hoarding, the edge ----
  for (let i = 0; i < nLamp; i++) k.place('street_kit', [(i - (nLamp - 1) / 2) * (w / nLamp), 0.1, rows.length > 1 ? (rows[0] + rows[1]) / 2 : rows[0] + deep / 2 + 1.0], { piece: 'lamp' });
  if (hoarding) {
    const hw = Math.min(w * 0.4, 8), hx = (rs[100] - 0.5) * (w - hw - 2);
    k.box([hx, 2.4, -d / 2 + 0.5], [hw, 2.6, 0.16], 'accent', { ...O, name: 'hoarding' });
    for (const s of [-1, 1]) k.box([hx + s * (hw / 2 - 0.7), 0.1, -d / 2 + 0.5], [0.16, 2.3, 0.1], 'metal_dark', { lod: 1, ...O });
  }
  if (style === 'fenced' || style === 'yard') {
    const h = style === 'yard' ? 2.3 : 1.9, slot = style === 'yard' ? 'metal' : 'metal_dark', gap = 6.4;
    k.box([0, 0.1, -d / 2 + 0.08], [w - 0.1, h, 0.05], slot, { lod: 1, ...O, name: 'fence' });
    for (const s of [-1, 1]) k.box([s * (w / 2 - 0.08), 0.1, 0.03], [0.05, h, d - 0.3], slot, { lod: 1, ...O, name: 'fence' });
    const L = gx - gap / 2 + w / 2 - 0.2, Rr = w / 2 - 0.2 - (gx + gap / 2);
    if (L > 0.6) k.box([-w / 2 + 0.2 + L / 2, 0.1, d / 2 - 0.08], [L, h, 0.05], slot, { lod: 1, ...O, name: 'fence' });
    if (Rr > 0.6) k.box([w / 2 - 0.2 - Rr / 2, 0.1, d / 2 - 0.08], [Rr, h, 0.05], slot, { lod: 1, ...O, name: 'fence' });
  } else if (k.lod === 0) {
    k.box([0, 0.1, -d / 2 + 0.2], [w - 0.4, 0.16, 0.25], 'concrete', { lod: 0, ...O, name: 'kerb' });
    for (const s of [-1, 1]) k.box([s * (w / 2 - 0.2), 0.1, 0.1], [0.25, 0.16, d - 0.9], 'concrete', { lod: 0, ...O, name: 'kerb' });
  }
  k.anchor('entrance', [gx, 0.1, d / 2 - 0.4], 0);
  k.anchor('parking', [gx, 0.1, rows.length > 1 ? (rows[0] + rows[1]) / 2 : rows[0] + deep / 2 + 1.5], 180);
}
