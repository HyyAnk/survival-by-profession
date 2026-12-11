// Yard pieces for the block generator (W5, docs/world-blocks.md): fences (picket / panel / chain-link),
// garden shed, carport, patio, pool, dumpster, pallets, loading bay. One piece per call.
// Frame: metres, Y up, centred on [0, 0, 0], long dimension along X (`w`), depth along Z (`d`), front faces +Z.

export const meta = {
  id: 'yard_kit',
  kit: 1,
  group: 'prop',
  title: 'Yard pieces: fences, garden shed, carport, patio, pool, dumpster, pallets, loading bay',
  status: 'review',
  author: 'antigravity',
  serves: [],
  zones: ['residential', 'residential_dense', 'commercial', 'industrial', 'port'],
  pieces: ['fence_picket', 'fence_panel', 'fence_chain', 'fence', 'shed', 'carport', 'patio', 'pool', 'dumpster', 'pallets', 'loading_bay'],
  params: {
    piece: { any: 'pieces' },
    w: { min: 2, max: 18, step: 0.5 },
    d: { min: 1.2, max: 12, step: 0.5 },
    variant: { min: 0, max: 3, step: 1 },
  },
  defaults: { piece: 'shed', w: 4, d: 3, seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'garden shed 4 × 3', piece: 'shed', w: 4, d: 3, seed: 2 },
    { name: 'picket fence 8 m', piece: 'fence_picket', w: 8, d: 1.2, seed: 3 },
    { name: 'panel fence 8 m', piece: 'fence_panel', w: 8, d: 1.2, seed: 4 },
    { name: 'chain-link fence 10 m', piece: 'fence_chain', w: 10, d: 1.2, seed: 5 },
    { name: 'carport 6 × 3.5', piece: 'carport', w: 6, d: 3.5, seed: 6 },
    { name: 'paved patio 6 × 4', piece: 'patio', w: 6, d: 4, seed: 7 },
    { name: 'backyard pool 7 × 4', piece: 'pool', w: 7, d: 4, seed: 8 },
    { name: 'industrial dumpster 3 × 2', piece: 'dumpster', w: 3, d: 2, seed: 9 },
    { name: 'stacked pallets 4 × 2.5', piece: 'pallets', w: 4, d: 2.5, seed: 10 },
    { name: 'loading bay 8 × 5', piece: 'loading_bay', w: 8, d: 5, seed: 11 },
  ],
};

const O = { solid: false };

export function build(k, p) {
  let piece = p.piece || 'shed';
  if (piece === 'fence') piece = p.variant === 2 ? 'fence_chain' : p.variant === 1 ? 'fence_panel' : 'fence_picket';
  const w = p.w || p.size || 4, d = p.d || 3, near = k.lod === 0, mid = k.lod <= 1;
  // Seeded picks first (shared across every LOD)
  const wood = k.pick(['wood', 'wood_light', 'wall_a', 'trim'], 'wood');
  const wall = k.pick(['wood', 'wall_a', 'wall_b', 'metal'], 'wall');
  const roof = k.pick(['roof_pitch', 'metal_dark', 'trim'], 'roof');
  const pave = k.pick(['sidewalk', 'stone', 'concrete'], 'pave');
  const dumpCol = k.pick(['plastic_green', 'plastic_blue', 'rust', 'metal_dark'], 'dumpster');
  const shedStyle = k.pick(['gable', 'pent', 'barn'], 'shed');
  const hasDoor = k.chance(0.8, 'door');
  const rs = Array.from({ length: 16 }, () => k.rng());
  k.ground(0);

  if (piece === 'fence_picket' || piece === 'fence_panel' || piece === 'fence_chain') {
    const h = piece === 'fence_chain' ? 1.85 : piece === 'fence_panel' ? 1.65 : 1.05;
    const postMat = piece === 'fence_chain' ? 'metal' : wood;
    const panelMat = piece === 'fence_chain' ? 'metal_dark' : piece === 'fence_panel' ? wood : 'plastic_white';
    // Core top beam at lod: 2 (drawn at every LOD so LOD0..LOD2 match; <= 10 tris at LOD2)
    k.box([0, h - 0.14, 0], [w - 0.08, 0.06, 0.04], panelMat, { lod: 2, ...O, skip: ['-y'] });
    const nSpan = Math.max(1, Math.round(w / 2.4));
    const step = w / nSpan;
    if (mid) {
      for (let i = 0; i <= nSpan; i++) {
        const x = -w / 2 + 0.06 + (i / nSpan) * (w - 0.12);
        k.box([x, 0, 0], [0.08, h + 0.04, 0.06], postMat, { lod: 1, ...O, skip: ['-y'] });
      }
      if (piece === 'fence_panel') {
        k.box([0, 0.06, 0], [w - 0.14, h - 0.22, 0.03], panelMat, { lod: 1, ...O });
        if (near) for (let i = 1; i < nSpan; i++) {
          const x = -w / 2 + i * step;
          k.box([x, 0.06, 0.052], [0.06, h - 0.22, 0.02], 'trim', { lod: 0, ...O });
        }
      } else if (piece === 'fence_picket') {
        k.box([0, 0.24, 0], [w - 0.12, 0.06, 0.04], panelMat, { lod: 1, ...O });
        if (near) {
          const np = Math.min(36, Math.max(4, Math.floor(w / 0.34)));
          for (let i = 0; i < np; i++) {
            const x = -w / 2 + 0.15 + ((i + 0.5) / np) * (w - 0.3);
            k.box([x, 0.04, 0.052], [0.10, h - 0.04, 0.02], panelMat, { lod: 0, ...O });
          }
        }
      } else {
        k.box([0, 0.08, 0], [w - 0.12, 0.06, 0.036], 'metal', { lod: 1, ...O });
        const nw = near ? 4 : 2;
        for (let j = 1; j <= nw; j++) {
          k.box([0, ((h - 0.16) * j) / (nw + 1), 0], [w - 0.16, 0.022, 0.022], 'metal_dark', { lod: near ? 0 : 1, ...O });
        }
      }
    }
    return;
  }

  if (piece === 'shed') {
    const sw = Math.min(w - 0.2, 4.4), sd = Math.min(d - 0.2, 3.6), sh = 2.25;
    k.box([0, 0, 0], [sw, sh, sd], wall, { lod: 2, solid: true, skip: ['-y'] });
    if (shedStyle === 'gable') k.gable([0, sh, 0], [sw + 0.25, 0.75, sd + 0.25], roof, { lod: 2, ...O });
    else if (shedStyle === 'pent') k.wedge([0, sh, 0], [sw + 0.2, 0.55, sd + 0.2], roof, { high: '-z', lod: 2, ...O });
    else k.gable([0, sh, 0], [sw + 0.2, 0.9, sd + 0.2], roof, { ridge: 'z', lod: 2, ...O });
    if (mid && hasDoor) {
      k.box([0, 0.02, sd / 2 + 0.02], [0.95, 1.9, 0.04], 'door', { lod: 1, ...O, skip: ['-z'] });
      if (near) k.box([sw / 2 + 0.02, 1.0, 0], [0.04, 0.65, 0.7], 'glass', { lod: 0, ...O, skip: ['-x'] });
    }
    return;
  }

  if (piece === 'carport') {
    const cw = Math.min(w - 0.2, 6.5), cd = Math.min(d - 0.2, 5.5), h = 2.4;
    k.box([0, h, 0], [cw, 0.14, cd], roof, { lod: 2, ...O });
    const px = cw / 2 - 0.2, pz = cd / 2 - 0.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.box([sx * px, 0, sz * pz], [0.14, h, 0.14], 'metal_dark', { lod: 1, ...O, skip: ['-y', '+y'] });
    }
    if (near) {
      k.box([0, 0, 0], [cw - 0.1, 0.04, cd - 0.1], pave, { lod: 0, ...O, skip: ['-y'] });
      k.box([0, h + 0.14, 0], [cw - 0.3, 0.08, cd - 0.3], 'metal', { lod: 0, ...O, skip: ['-y'] });
    }
    return;
  }

  if (piece === 'patio') {
    const pw = w - 0.1, pd = d - 0.1;
    k.box([0, 0, 0], [pw, 0.08, pd], pave, { lod: 2, ...O, skip: ['-y'] });
    const umbR = Math.min(1.05, pw * 0.35, pd * 0.35);
    const tblS = Math.min(1.1, pw * 0.4, pd * 0.4);
    if (mid && tblS >= 0.45) {
      k.box([0, 0.08, 0], [tblS, 0.72, tblS], 'wood_light', { lod: 1, ...O, skip: ['-y'] });
      if (pw >= 2.3) for (const sx of [-1, 1]) k.box([sx * (tblS * 0.72), 0.08, 0], [0.42, 0.45, 0.42], 'trim', { lod: 1, ...O, skip: ['-y'] });
      if (near && umbR >= 0.48) {
        k.cyl([0, 0.8, 0], 0.04, 1.45, 'metal_dark', { lod: 0, seg: 6, ...O });
        k.cyl([0, 2.25, 0], umbR, 0.35, 'awning', { lod: 0, seg: 8, rTop: 0.1, ...O });
      }
    }
    return;
  }

  if (piece === 'pool') {
    const pw = w - 0.2, pd = d - 0.2, rimX = 0.42, rimZ = pd >= 3.2 ? 0.85 : 0.38;
    const wzOff = pd >= 3.2 ? 0.22 : 0;
    const wd = Math.max(0.5, pd - rimZ * 2);
    k.box([0, 0, 0], [pw, 0.14, pd], 'concrete', { lod: 2, ...O, skip: ['-y'] });
    k.box([0, 0.14, wzOff], [pw - rimX * 2, 0.04, wd], 'water', { lod: 1, ...O, skip: ['-y'] });
    if (near) {
      k.box([pw / 2 - rimX - 0.4, 0.18, wzOff + wd / 2 - 0.16], [0.48, 0.45, 0.08], 'chrome', { lod: 0, ...O });
      if (pw >= 4.0 && pd >= 3.2) {
        k.box([-pw / 2 + 1.1, 0.145, -pd / 2 + 0.46], [1.4, 0.24, 0.56], 'plastic_white', { lod: 0, ...O, skip: ['-y'] });
      }
    }
    return;
  }

  if (piece === 'dumpster') {
    const dw = Math.min(w - 0.1, 2.8), dd = Math.min(d - 0.1, 1.8);
    k.box([0, 0.08, 0], [dw, 1.25, dd], dumpCol, { lod: 2, solid: true });
    if (mid) {
      k.box([0, 1.33, -0.02], [dw - 0.08, 0.08, dd - 0.08], 'plastic_black', { lod: 1, ...O, skip: ['-y'] });
      for (const sx of [-1, 1]) k.box([sx * (dw / 2 - 0.25), 0, 0], [0.16, 0.08, dd * 0.7], 'metal_dark', { lod: 1, ...O, skip: ['-y', '+y'] });
      if (near) for (const s of [-1, 1]) k.box([0, 0.55, s * (dd / 2 + 0.03)], [dw - 0.3, 0.12, 0.05], 'metal_dark', { lod: 0, ...O });
    }
    return;
  }

  if (piece === 'pallets') {
    const pw = Math.min(w - 0.1, 3.6), pd = Math.min(d - 0.1, 2.4);
    const stacks = Math.max(1, Math.min(3, Math.floor(pw / 1.2)));
    for (let i = 0; i < stacks; i++) {
      const cx = -pw / 2 + (i + 0.5) * (pw / stacks);
      const h = 0.55 + rs[i] * 0.85;
      k.box([cx, 0, 0], [1.1, 0.14, 1.1], 'wood', { lod: i === 0 ? 2 : 1, ...O, skip: ['-y'] });
      k.box([cx, 0.14, 0], [0.98, h, 0.98], i % 2 ? 'cardboard' : 'wood_light', { lod: i === 0 ? 2 : 1, ...O, skip: ['-y'] });
      if (near && i === 0) k.box([cx, 0.14 + h, 0], [0.82, 0.35, 0.82], 'plastic_blue', { lod: 0, ...O, skip: ['-y'] });
    }
    return;
  }

  if (piece === 'loading_bay') {
    const bw = Math.min(w - 0.1, 12), bd = Math.min(d - 0.1, 6), dockH = 1.15;
    k.box([0, 0, -bd * 0.22], [bw, dockH, bd * 0.50], 'concrete', { lod: 2, solid: true, skip: ['-y'] });
    if (mid) {
      k.box([0, 0, bd * 0.28], [bw - 0.08, 0.04, bd * 0.38], 'asphalt', { lod: 1, ...O, skip: ['-y'] });
      k.box([0, dockH + 1.8, -bd * 0.12], [bw * 0.9, 0.14, 1.6], 'metal_dark', { lod: 1, ...O });
      if (near) {
        const nd = Math.max(1, Math.floor(bw / 3.6));
        for (let i = 0; i < nd; i++) {
          const dx = -bw / 2 + (i + 0.5) * (bw / nd);
          k.box([dx, dockH, -bd * 0.40], [2.4, 2.4, 0.10], 'metal', { lod: 0, ...O, skip: ['-y'] });
          for (const s of [-1, 1]) k.box([dx + s * 1.1, dockH - 0.42, bd * 0.03 + 0.09], [0.22, 0.45, 0.14], 'rubber', { lod: 0, ...O });
        }
      }
    }
  }
}
