// A small park or square: the green (or paved) GAP in a row of buildings — it breaks the wall of facades and lets
// the buildings behind show. Swap-friendly filler. Five whole styles, and the trees, benches, lamps and the piece in
// the middle are placed from street_kit, each with its own seed.

export const meta = {
  id: 'pocket_park',
  kit: 1,
  group: 'large',
  title: 'Pocket park / small square',
  status: 'approved',
  author: 'claude',
  serves: ['park', 'pocket_park', 'plaza'],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential'],
  params: { w: { min: 12, max: 30, step: 2 }, d: { min: 12, max: 24, step: 2 } },
  defaults: { w: 20, d: 16, seed: 1 },
  anchors: ['entrance'],
  signs: [],
  samples: [
    { name: 'park, 20 × 16 m', w: 20, d: 16, seed: 2 },
    { name: 'small square, 12 × 12 m', w: 12, d: 12, seed: 7 },
    { name: 'long park, 30 × 14 m', w: 30, d: 14, seed: 4 },
    { name: 'deep garden, 16 × 24 m', w: 16, d: 24, seed: 11 },
  ],
};

const O = { solid: false };

export function build(k, p) {
  const { w, d } = p;
  // ---- every seeded choice first ----
  const style = k.pick(['green', 'plaza', 'memorial', 'garden', 'court'], 'style');
  const edge = k.pick(['open', 'low wall', 'hedge', 'railing'], 'edge');
  const feature = style === 'memorial' ? 'obelisk' : style === 'court' ? 'court' : k.pick(['fountain', 'statue', 'bandstand', 'kiosk', 'none'], 'feature');
  const layout = k.pick(['ring', 'rows', 'scatter'], 'tree layout'), nTrees = k.int(3, 8, 'trees'), nBench = k.int(2, 5), nLamp = k.int(1, 3);
  const path = k.pick(['cross', 'diagonal', 'loop', 'none'], 'paths'), rs = Array.from({ length: 40 }, () => k.rng());
  const paved = style === 'plaza' || style === 'court';

  // ---- ground ----
  k.box([0, 0, 0], [w, 0.1, d], paved ? 'sidewalk' : 'grass', { ...O, name: 'ground' });
  k.ground(0.1);
  if (!paved) {
    if (path === 'cross') { k.box([0, 0.1, 0], [1.8, 0.04, d - 0.6], 'sidewalk', { lod: 1, ...O }); k.box([0, 0.1, 0], [w - 0.6, 0.05, 1.8], 'sidewalk', { lod: 1, ...O }); }
    if (path === 'diagonal') k.box([0, 0.1, 0], [1.8, 0.04, Math.hypot(w, d) * 0.72], 'sidewalk', { lod: 1, ...O, rotY: (Math.atan2(w, d) * 180) / Math.PI * (rs[0] > 0.5 ? 1 : -1) });
    if (path === 'loop') for (const s of [-1, 1]) { k.box([0, 0.1, s * (d / 2 - 2.2)], [w - 4.4, 0.04, 1.5], 'sidewalk', { lod: 1, ...O }); k.box([s * (w / 2 - 2.2), 0.1, 0], [1.5, 0.05, d - 3.6], 'sidewalk', { lod: 1, ...O }); }
  } else if (style === 'plaza') {
    k.box([0, 0.1, 0], [w - 3, 0.03, d - 3], 'concrete', { lod: 1, ...O, name: 'paving field', faces: ['+y'] });
  }

  // ---- the piece in the middle ----
  const clear = feature === 'none' ? 0 : feature === 'court' ? 0 : 3.6;
  if (feature === 'fountain') {
    k.cyl([0, 0.1, 0], 2.3, 0.5, 'concrete', { lod: 1, seg: 10, name: 'basin' });
    k.cyl([0, 0.6, 0], 2.0, 0.03, 'water', { lod: 1, seg: 10 });
    k.cyl([0, 0.6, 0], 0.25, 1.3, 'concrete', { lod: 1, seg: 6 }); k.cyl([0, 1.9, 0], 0.3, 0.2, 'concrete', { lod: 0, seg: 8, rTop: 0.8 });
  } else if (feature === 'statue') {
    k.box([0, 0.1, 0], [1.5, 1.7, 1.5], 'concrete', { name: 'plinth' });
    k.frustum([0, 1.8, 0], [0.9, 2.2, 0.7], [0.4, 0.3], 'metal_dark', { name: 'figure' }); k.cyl([0, 4.0, 0], 0.28, 0.5, 'metal_dark', { lod: 1, seg: 6, rTop: 0.2 });
  } else if (feature === 'bandstand') {
    k.cyl([0, 0.1, 0], 2.7, 0.45, 'concrete', { lod: 1, seg: 8, name: 'bandstand floor' });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.cyl([Math.sin(a) * 2.4, 0.55, Math.cos(a) * 2.4], 0.09, 2.4, 'trim', { lod: 1, seg: 6 }); }
    k.cyl([0, 2.95, 0], 3.1, 1.3, 'roof_pitch', { seg: 8, rTop: 0.15, name: 'bandstand roof' });
  } else if (feature === 'kiosk') {
    k.place('street_kit', [0, 0.1, 0], { piece: 'newsstand' });
  } else if (feature === 'obelisk') {
    k.box([0, 0.1, 0], [4.4, 0.25, 4.4], 'concrete', { lod: 1, ...O }); k.box([0, 0.35, 0], [3.0, 0.25, 3.0], 'concrete', { lod: 1, ...O });
    k.box([0, 0.6, 0], [1.5, 1.3, 1.5], 'concrete', { name: 'plinth' });
    k.frustum([0, 1.9, 0], [1.0, 4.2 + rs[1] * 2.5, 1.0], [0.3, 0.3], 'concrete', { name: 'obelisk' });
  } else if (feature === 'court') {                       // a hard court with a tall fence behind
    const cw = Math.min(w - 4, 15), cd = Math.min(d - 4, 10);
    k.box([0, 0.1, 0], [cw, 0.03, cd], 'asphalt', { lod: 1, ...O, name: 'court', faces: ['+y'] });
    if (k.lod === 0) { for (const s of [-1, 1]) { k.box([s * (cw / 2 - 0.15), 0.13, 0], [0.1, 0.02, cd - 0.2], 'line', { lod: 0, ...O }); k.box([0, 0.13, s * (cd / 2 - 0.15)], [cw - 0.5, 0.02, 0.1], 'line', { lod: 0, ...O }); } k.box([0, 0.13, 0], [0.1, 0.02, cd - 0.5], 'line', { lod: 0, ...O }); }
    k.box([0, 0.1, -d / 2 + 0.6], [w - 2, 3.2, 0.05], 'metal', { lod: 1, ...O, name: 'ball fence' });
  }
  if (style === 'garden') {                              // clipped hedges and flower beds
    const n = Math.max(2, Math.round(w / 7));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n);
      k.box([x, 0.1, -d / 2 + 1.6], [w / n - 1.6, 0.9, 0.7], 'leaf_dark', { lod: 1, ...O, name: 'hedge' });
      k.box([x, 0.1, d / 2 - 2.6], [w / n - 2.2, 0.22, 1.2], 'soil', { lod: 1, ...O }); k.box([x, 0.32, d / 2 - 2.6], [w / n - 2.5, 0.16, 0.9], i % 2 ? 'accent' : 'leaf_c', { lod: 1, ...O, name: 'flower bed' });
    }
  }
  if (style === 'plaza') for (const s of [-1, 1]) k.place('street_kit', [s * (w / 2 - 2.2), 0.1, d / 2 - 2.0], { piece: 'planter' });

  // ---- trees, benches, lamps ----
  const spots = [], far = (x, z) => Math.hypot(x, z) > clear + 1.2 && spots.every((q) => Math.hypot(q[0] - x, q[1] - z) > 2.6);
  const n = feature === 'court' ? Math.min(nTrees, 3) : Math.min(nTrees, Math.round((w * d) / 40));
  for (let i = 0, t = 0; i < n && t < 60; t++) {
    let x, z;
    if (layout === 'ring') { const a = ((i + rs[2]) / n) * Math.PI * 2; x = Math.sin(a) * (w / 2 - 3.3); z = Math.cos(a) * (d / 2 - 3.3); }
    else if (layout === 'rows') { x = -w / 2 + 3.3 + (Math.floor(i / 2) + 0.5) * ((w - 6.6) / Math.ceil(n / 2)); z = (i % 2 ? 1 : -1) * (d / 2 - 3.3); }
    else { x = (rs[(3 + t * 2) % 40] - 0.5) * (w - 6.6); z = (rs[(4 + t * 2) % 40] - 0.5) * (d - 6.6); }
    if (feature === 'court') { x = -w / 2 + 3.2 + i * 3.4; z = d / 2 - 3.2; }
    if (!far(x, z) && layout === 'scatter') continue;
    spots.push([x, z]); i++;
    k.place('street_kit', [x, 0.1, z], { piece: 'tree', city: p.city, scale: 0.8 });
  }
  for (let i = 0; i < nBench; i++) {
    const side = i % 2 ? 1 : -1, along = (Math.floor(i / 2) + 0.5) / Math.ceil(nBench / 2) - 0.5;
    if (paved || path === 'cross' || path === 'none') k.place('street_kit', [along * (w - 6), 0.1, side * Math.min(d / 2 - 1.4, clear + 2.4)], { piece: 'bench' }, side > 0 ? 180 : 0);
    else k.place('street_kit', [side * Math.min(w / 2 - 1.4, clear + 3.2), 0.1, along * (d - 6)], { piece: 'bench' }, side > 0 ? -90 : 90);
  }
  for (let i = 0; i < nLamp; i++) k.place('street_kit', [(i - (nLamp - 1) / 2) * (w / nLamp), 0.1, (i % 2 ? -1 : 1) * (d / 2 - 1.2) * 0.86], { piece: 'lamp' });
  if (k.lod === 0) k.place('street_kit', [w / 2 - 1.3, 0.1, d / 2 - 1.0], { piece: 'bin' });

  // ---- the edge: three closed sides, the street side open in the middle ----
  if (edge !== 'open') {
    const [slot, h, t] = { 'low wall': ['concrete', 0.5, 0.3], hedge: ['leaf_dark', 0.95, 0.7], railing: ['metal_dark', 1.0, 0.05] }[edge], y = 0.1, gap = 3.2;
    k.box([0, y, -d / 2 + t / 2 + 0.05], [w - 0.1, h, t], slot, { lod: 1, ...O, name: 'edge' });
    for (const s of [-1, 1]) {
      k.box([s * (w / 2 - t / 2 - 0.05), y, 0.06], [t, h, d - 0.25 - 2 * t], slot, { lod: 1, ...O, name: 'edge' });
      k.box([s * (w / 4 + gap / 4), y, d / 2 - t / 2 - 0.05], [w / 2 - gap / 2 - 0.1, h, t], slot, { lod: 1, ...O, name: 'edge' });
      if (edge === 'railing' || k.lod === 0) k.box([s * (gap / 2 + 0.16), y, d / 2 - 0.2], [0.32, h + 0.35, 0.32], edge === 'hedge' ? 'wood' : 'concrete', { lod: 1, ...O, name: 'gate post' });
    }
  }
  k.anchor('entrance', [0, 0.1, d / 2 - 0.5], 0);
}
