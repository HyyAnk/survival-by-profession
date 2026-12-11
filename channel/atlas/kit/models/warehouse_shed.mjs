// Warehouse & industrial shed (pri 1, large): portal-frame warehouse, sawtooth factory hall, brick mill,
// logistics distribution hub, cold-store facility. Varied bays, dock doors, office annex, roof monitors, yard gear.

export const meta = {
  id: 'warehouse_shed',
  kit: 1,
  group: 'large',
  title: 'Industrial warehouse and logistics shed with dock doors',
  status: 'review',
  author: 'antigravity',
  serves: ['warehouse', 'factory_shed', 'truck_yard', 'workshop', 'container_yard'],
  zones: ['industrial', 'port', 'commercial'],
  params: {
    w: { min: 16, max: 42, step: 2 },
    d: { min: 14, max: 32, step: 2 },
    bays: { min: 2, max: 5, step: 1 },
  },
  defaults: { w: 28, d: 20, bays: 3, seed: 1 },
  anchors: ['entrance', 'loading', 'back_door'],
  signs: ['name'],
  samples: [
    { name: 'portal-frame warehouse 28 × 20', w: 28, d: 20, bays: 3, seed: 2 },
    { name: 'sawtooth factory hall 36 × 24', w: 36, d: 24, bays: 4, seed: 7 },
    { name: 'small industrial workshop 16 × 14', w: 16, d: 14, bays: 2, seed: 13 },
    { name: 'large logistics hub 42 × 32', w: 42, d: 32, bays: 5, seed: 21 },
  ],
};

const STYLES = ['portal', 'sawtooth', 'brick_mill', 'logistics', 'cold_store'];
const CITY_MIX = {
  ALD: { portal: 3, brick_mill: 2, logistics: 2, sawtooth: 1 },
  IRV: { brick_mill: 4, sawtooth: 4, portal: 2, logistics: 1 },
  SLT: { logistics: 3, portal: 3, cold_store: 2, brick_mill: 1 },
  BEL: { logistics: 3, portal: 2, cold_store: 2, brick_mill: 2 },
  KES: { logistics: 4, cold_store: 3, portal: 3, sawtooth: 1 },
  THW: { portal: 4, brick_mill: 2, sawtooth: 2, logistics: 1 },
};

export function build(k, p) {
  const { w, d, bays, city } = p;
  const near = k.lod === 0, mid = k.lod <= 1;

  // All seeded choices first
  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const wallH = k.pick([6.2, 7.5, 9.0], 'height');
  const wallSlot = style === 'brick_mill' ? 'wall_a' : style === 'cold_store' ? 'plastic_white' : k.pick(['metal', 'concrete', 'wall_b', 'wall_c'], 'wall');
  const roofSlot = style === 'brick_mill' ? 'roof_pitch' : k.pick(['metal_dark', 'roof_flat', 'trim'], 'roof');
  const accSlot = k.pick(['accent', 'rust', 'trim', 'metal_dark'], 'accent');
  const annex = k.chance(0.7, 'annex');
  const annexSide = k.chance(0.5, 'annex_side') ? 1 : -1;
  const roofGear = k.pick(['vents', 'monitor', 'silo', 'none'], 'roof_gear');
  const signShow = k.chance(0.22, 'sign');

  // Footprint layout: leave apron in front (+Z) and 0.9 m side clearances strictly inside w × d
  const apron = d >= 20 ? 3.4 : 2.6;
  const hallW = w - 1.8, hallD = d - apron - 0.4;
  const hallX = annex ? -annexSide * 0.35 : 0, hallZ = -apron / 2;

  // 1. Main hall (lod 2)
  const hall = k.box([hallX, 0, hallZ], [hallW, wallH, hallD], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'hall' });
  const roofBaseY = wallH;

  if (style === 'sawtooth') {
    const nSaw = Math.max(2, Math.min(5, bays));
    const sw = hallW / nSaw;
    for (let i = 0; i < nSaw; i++) {
      const sx = hallX - hallW / 2 + (i + 0.5) * sw;
      k.wedge([sx, roofBaseY, hallZ], [sw - 0.16, 1.8, hallD], roofSlot, { high: '+x', lod: 2, solid: false, name: 'sawtooth' });
      if (mid) k.box([sx + sw / 2 - 0.04, roofBaseY + 0.15, hallZ], [0.04, 1.5, hallD - 0.4], 'glass', { lod: 1, solid: false });
    }
  } else if (style === 'portal' || style === 'brick_mill') {
    k.gable([hallX, roofBaseY, hallZ], [hallW + 0.3, 1.9, hallD + 0.3], roofSlot, { lod: 2, solid: false });
  } else {
    k.box([hallX, roofBaseY, hallZ], [hallW + 0.2, 0.55, hallD + 0.2], roofSlot, { lod: 2, solid: false, skip: ['-y'] });
  }

  // Office annex tucked inside the front apron on one side
  const frontZ = hallZ + hallD / 2;
  let doorX = hallX - hallW * 0.3;
  let annexW = 0;
  if (annex) {
    const aw = Math.min(6.4, hallW * 0.32), ad = Math.min(apron * 0.85, 3.2);
    annexW = aw + 0.5;
    const ax = hallX + annexSide * (hallW / 2 - aw / 2 - 0.25);
    const az = frontZ + ad / 2 - 0.25;
    const abox = k.box([ax, 0, az], [aw, 3.6, ad], 'wall_c', { lod: 2, solid: true, skip: ['-y'], name: 'annex' });
    k.box([ax, 3.6, az], [aw + 0.18, 0.22, ad + 0.18], accSlot, { lod: 2, solid: false, skip: ['-y'] });
    doorX = ax;
    if (mid) {
      k.box([ax, 0.04, az + ad / 2 + 0.04], [1.3, 2.25, 0.06], 'door', { lod: 1, solid: false });
      k.windows(abox, '+z', { cols: 2, rows: 1, w: 0.95, h: 1.1, y0: 1.4, margin: 0.5, mat: 'glass_shop', frame: 'trim', lod: 1 });
    }
  }

  // Anchors (outside LOD checks)
  k.anchor('entrance', [doorX, 0, frontZ + 1.2], 0);
  k.anchor('loading', [hallX, 0, frontZ + 1.2], 0);
  k.anchor('back_door', [hallX, 0, hallZ - hallD / 2 - 0.35], 180);
  if (signShow && mid) k.sign(hall, '+z', { x: 0, y: wallH - 1.3, w: Math.min(7.5, hallW * 0.38), h: 0.9 });

  // 2. Loading dock doors & canopy along front (+Z) strictly clear of any annex
  const freeDockW = hallW - annexW - 2.6;
  const maxDocksByW = Math.max(1, Math.floor(freeDockW / 3.4));
  const nDocks = Math.min(bays, maxDocksByW);
  const dockZoneW = Math.max(3.0, freeDockW);
  const dockCenter = annex ? hallX - annexSide * (annexW / 2 + 0.35) : hallX;
  const dockSpan = Math.max(0, (nDocks - 1) * 3.4);
  const dockStart = dockCenter - dockSpan / 2;
  if (mid) {
    k.box([dockCenter, 0, frontZ + apron * 0.5], [dockZoneW, 0.05, apron * 0.82], 'asphalt', { lod: 1, solid: false, skip: ['-y'] });
    k.box([dockCenter, 4.1, frontZ + 0.85], [Math.max(3.6, dockSpan + 3.2), 0.16, 1.6], accSlot, { lod: 1, solid: false });
    for (let i = 0; i < nDocks; i++) {
      const dx = nDocks === 1 ? dockCenter : dockStart + (i / (nDocks - 1)) * dockSpan;
      k.box([dx, 0.04, frontZ + 0.04], [2.4, 3.6, 0.08], 'metal_dark', { lod: 1, solid: false, skip: ['-z'] });
      if (near) {
        for (const s of [-1, 1]) k.box([dx + s * 1.25, 0.4, frontZ + 0.16], [0.16, 0.8, 0.22], 'rubber', { lod: 0, solid: false, skip: ['-y'] });
        for (let sl = 1; sl <= 4; sl++) k.box([dx, 0.65 * sl, frontZ + 0.09], [2.2, 0.04, 0.03], 'trim', { lod: 0, solid: false });
      }
    }
  }

  // 3. Clerestory windows, structural pilasters & roof gear
  if (mid && hallW >= 18) {
    k.panel(hall, '+z', { x: 0, y: wallH - 1.5, w: hallW - 3, h: 0.9 }, 'glass', { lod: 1, flat: true, proud: 0.04 });
    k.panel(hall, '-z', { x: 0, y: wallH - 1.5, w: hallW - 3, h: 0.9 }, 'glass', { lod: 1, flat: true, proud: 0.04 });
  }
  if (near) {
    const nPil = Math.max(2, Math.floor(hallD / 6));
    for (let i = 0; i <= nPil; i++) {
      const pz = hallZ - hallD / 2 + 0.5 + (i / nPil) * (hallD - 1);
      for (const sx of [-1, 1]) k.box([hallX + sx * (hallW / 2 + 0.12), 0, pz], [0.24, wallH, 0.35], accSlot, { lod: 0, solid: false, skip: ['-y'] });
    }
    if (roofGear === 'vents') {
      for (let i = -1; i <= 1; i++) k.cyl([hallX + i * 4.5, roofBaseY + 0.6, hallZ], 0.5, 0.9, 'metal', { lod: 0, seg: 8, solid: false });
    } else if (roofGear === 'monitor' && style !== 'sawtooth') {
      k.box([hallX, roofBaseY + 1.0, hallZ], [hallW * 0.45, 0.9, 2.2], 'metal_dark', { lod: 0, solid: false, skip: ['-y'] });
    } else if (roofGear === 'silo') {
      k.cyl([hallX - hallW * 0.35, 0, hallZ - hallD / 2 + 2], 1.3, wallH + 2.5, 'metal', { lod: 0, seg: 10, solid: false });
    }
  }
}
