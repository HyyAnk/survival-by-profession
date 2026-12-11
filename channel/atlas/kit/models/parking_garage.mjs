// Multi-storey parking garage (pri 1, building): open-deck, precast, brick-screened, louvered, and glass-core
// garages for downtown, commercial and industrial blocks. Drive-in lane, booth, barrier gate, stair tower, roof canopy.

export const meta = {
  id: 'parking_garage',
  kit: 1,
  group: 'building',
  title: 'Multi-storey parking garage with open decks and stair core',
  status: 'review',
  author: 'antigravity',
  serves: ['parking_garage', 'parking_deck', 'garage_multi'],
  zones: ['downtown', 'commercial', 'industrial', 'residential_dense'],
  params: {
    w: { min: 18, max: 32, step: 2 },
    d: { min: 16, max: 26, step: 2 },
    floors: { min: 2, max: 6 },
    corner: { bool: true },
    open_r: { bool: true },
    open_l: { bool: true },
  },
  defaults: { w: 22, d: 18, floors: 4, corner: false, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'driveway', 'back_door'],
  signs: ['name'],
  samples: [
    { name: '4-floor precast garage 22 × 18', w: 22, d: 18, floors: 4, seed: 3 },
    { name: 'tall 6-floor downtown deck 28 × 22', w: 28, d: 22, floors: 6, corner: true, seed: 9 },
    { name: 'compact 2-floor commercial deck 18 × 16', w: 18, d: 16, floors: 2, open_r: true, seed: 14 },
    { name: 'brick-screened corner garage 26 × 20', w: 26, d: 20, floors: 5, open_l: true, seed: 22 },
  ],
};

const STYLES = ['precast', 'open_deck', 'brick_screen', 'louvered', 'glass_tower'];
const CITY_MIX = {
  ALD: { brick_screen: 3, precast: 2, open_deck: 2, louvered: 1 },
  IRV: { brick_screen: 4, precast: 3, open_deck: 2, louvered: 1 },
  SLT: { precast: 3, louvered: 3, open_deck: 2, glass_tower: 2 },
  BEL: { precast: 3, glass_tower: 3, louvered: 2, brick_screen: 2 },
  KES: { glass_tower: 4, louvered: 3, precast: 2, open_deck: 1 },
  THW: { precast: 3, brick_screen: 3, open_deck: 2, louvered: 1 },
};

export function build(k, p) {
  const { w, d, floors, city } = p;
  const near = k.lod === 0, mid = k.lod <= 1;

  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const FH = k.pick([2.8, 3.0, 3.2], 'fh');
  const mainMat = style === 'brick_screen' ? 'wall_a' : style === 'louvered' ? 'metal' : style === 'glass_tower' ? 'concrete' : k.pick(['concrete', 'wall_c', 'wall_b'], 'wall');
  const trimMat = k.pick(['trim', 'metal_dark', 'concrete', 'accent'], 'trim');
  const towerMat = style === 'glass_tower' ? 'glass' : style === 'brick_screen' ? 'wall_a' : 'wall_c';
  const towerSide = k.pick([-1, 1], 'tower_side');
  const roofCrown = k.pick(['canopy', 'tall_core', 'penthouse', 'none'], 'crown');
  const rampSplit = k.chance(0.55, 'split');
  const boothShow = k.chance(0.8, 'booth');
  const signShow = k.chance(0.20, 'sign');

  const W = w - 0.8, D = d - 1.2;
  const totalH = Math.max(2, floors) * FH;
  const zf = D / 2, zb = -D / 2;

  // 1. Core structure at LOD2 (stair tower + main solid block for silhouette & collision)
  const tw = Math.min(4.6, W * 0.24), td = Math.min(4.8, D * 0.28);
  const deckW = W - tw * 0.35;
  const deckX = -towerSide * (tw * 0.18);
  const deckBox = k.box([deckX, 0, 0], [deckW, totalH, D], style === 'open_deck' ? 'concrete' : mainMat, { lod: 2, solid: true, skip: ['-y'], name: 'decks' });

  const towerH = totalH + (roofCrown === 'tall_core' ? 3.2 : roofCrown === 'penthouse' ? 2.4 : 1.4);
  const tx = towerSide * (W / 2 - tw / 2);
  const tz = zf - td / 2 + 0.22; // 22 cm proud of decks +Z face so tower & door never coplanar with decks
  const tower = k.box([tx, 0, tz], [tw, towerH, td], towerMat, { lod: 2, solid: true, skip: ['-y'], name: 'stair_tower' });
  k.box([tx, towerH, tz], [tw + 0.2, 0.22, td + 0.2], trimMat, { lod: 2, solid: false, skip: ['-y'] });

  if (roofCrown === 'canopy') {
    k.box([deckX, totalH + 2.4, 0], [deckW * 0.55, 0.14, D * 0.45], 'metal_dark', { lod: 2, solid: false });
    if (mid) for (const sx of [-1, 1]) k.box([deckX + sx * (deckW * 0.22), totalH, 0], [0.22, 2.4, 0.22], 'metal_dark', { lod: 1, solid: false, skip: ['-y', '+y'] });
  } else if (roofCrown === 'penthouse') {
    k.box([deckX - towerSide * 2, totalH, -D * 0.15], [deckW * 0.32, 2.3, D * 0.28], 'wall_c', { lod: 2, solid: false, skip: ['-y'] });
  }

  // 2. Anchors + sign
  const gateX = deckX - towerSide * (deckW * 0.18);
  k.anchor('entrance', [tx, 0, tz + td / 2 + 0.6], 0);
  k.anchor('driveway', [gateX, 0, zf + 0.8], 0);
  k.anchor('back_door', [deckX, 0, zb - 0.45], 180);
  if (signShow && mid) k.sign(tower, '+z', { x: 0, y: Math.min(3.5, towerH - 0.8), w: Math.min(3.0, tw - 0.5), h: 0.65 });

  // 3. Horizontal deck bands & dark open slots (mid/near)
  const parH = 1.05;
  const nFloors = Math.max(2, floors);
  if (mid) {
    // Ground floor entry portal + parking gate
    k.box([gateX, 0.04, zf + 0.04], [4.4, 2.6, 0.08], 'asphalt', { lod: 1, solid: false, skip: ['-z'] });
    k.box([gateX, 2.68, zf + 0.08], [4.8, 0.35, 0.22], trimMat, { lod: 1, solid: false });
    if (boothShow && near) {
      k.box([gateX + 2.6, 0, zf + 0.22], [1.1, 2.1, 0.9], 'wall_b', { lod: 0, solid: false, skip: ['-y'] });
      k.box([gateX - 1.2, 0.85, zf + 0.32], [2.6, 0.08, 0.08], 'accent', { lod: 0, solid: false });
    }
    // Horizontal parapet spandrel bands + recessed dark deck openings
    for (let f = 1; f <= nFloors; f++) {
      const yPar = f === nFloors ? totalH : f * FH - parH;
      const bandY = f === nFloors ? totalH : f * FH;
      if (f < nFloors) {
        const ySlot = f * FH + parH * 0.12;
        const slotH = FH - parH - 0.35;
        if (slotH > 0.4) {
          k.panel(deckBox, '+z', { x: 0, y: ySlot, w: deckW - 1.4, h: slotH }, 'glass_dark', { lod: 1, proud: 0.04, flat: true });
          k.panel(deckBox, '-z', { x: 0, y: ySlot, w: deckW - 1.4, h: slotH }, 'glass_dark', { lod: 1, proud: 0.04, flat: true });
          if (near) {
            k.panel(deckBox, '-x', { x: 0, y: ySlot, w: D - 1.4, h: slotH }, 'glass_dark', { lod: 0, proud: 0.04, flat: true });
            k.panel(deckBox, '+x', { x: 0, y: ySlot, w: D - 1.4, h: slotH }, 'glass_dark', { lod: 0, proud: 0.04, flat: true });
          }
        }
      }
      // Concrete spandrel ledge proud 0.12 m (never coplanar with deckBox or glass_dark)
      if (rampSplit && f === 1) continue;
      k.box([deckX, bandY - 0.22, 0], [deckW + 0.24, 0.36, D + 0.24], trimMat, { lod: 1, solid: false });
      void yPar;
    }
    // Roof top perimeter safety wall
    k.box([deckX, totalH, zf - 0.14], [deckW - 0.2, 0.85, 0.22], trimMat, { lod: 1, solid: false, skip: ['-y'] });
    k.box([deckX, totalH, zb + 0.14], [deckW - 0.2, 0.85, 0.22], trimMat, { lod: 1, solid: false, skip: ['-y'] });
  }

  // 4. Exterior structural fins / mullions & stair-tower slit windows (LOD0)
  if (near) {
    const nCols = Math.max(3, Math.floor((deckW - 2) / 4.2));
    for (let c = 0; c <= nCols; c++) {
      const cx = deckX - deckW / 2 + 0.6 + (c / nCols) * (deckW - 1.2);
      k.box([cx, 0, zb - 0.14], [0.28, totalH, 0.16], 'concrete', { lod: 0, solid: false, skip: ['-y'] });
      if (Math.abs(cx - tx) < tw / 2 + 0.35) continue;
      k.box([cx, 0, zf + 0.14], [0.28, totalH, 0.16], 'concrete', { lod: 0, solid: false, skip: ['-y'] });
    }
    if (style === 'louvered') {
      const nFin = Math.min(8, Math.floor(deckW / 2.6));
      for (let i = 0; i < nFin; i++) {
        const fx = deckX - deckW / 2 + 1.2 + (i / Math.max(1, nFin - 1)) * (deckW - 2.4);
        if (Math.abs(fx - tx) < tw / 2 + 0.35) continue;
        k.box([fx, FH, zf + 0.26], [0.12, totalH - FH - 0.14, 0.22], 'metal_dark', { lod: 0, solid: false, skip: ['-y'] });
      }
    }
    k.panel(tower, '+z', { x: 0, y: 3.1, w: Math.min(1.4, tw - 0.8), h: Math.max(1.8, towerH - 4.0) }, 'glass_shop', { lod: 0, proud: 0.05 });
    k.box([tx, 0.04, tz + td / 2 + 0.06], [1.2, 2.25, 0.08], 'door', { lod: 0, solid: false, skip: ['-z'] });
  }
}
