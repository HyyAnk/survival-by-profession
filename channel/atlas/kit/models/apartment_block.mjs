// Apartment block — residential_dense multi-storey housing (3–8 floors): balconies, stoops, wings, courtyard plans.
// Six architectural styles weighted per city (CITY_MIX), varied massing, roofs, facades and life.

export const meta = {
  id: 'apartment_block',
  kit: 1,
  group: 'building',
  title: 'Mid-rise apartment block with balconies and entrance lobby',
  status: 'review',
  author: 'antigravity',
  serves: ['apartment_block', 'apartment', 'residential_dense'],
  zones: ['residential_dense', 'downtown', 'commercial'],
  params: {
    w: { min: 14, max: 28, step: 2 },
    d: { min: 12, max: 18, step: 2 },
    floors: { min: 3, max: 8 },
    corner: { bool: true },
    corner_l: { bool: true },
    open_r: { bool: true },
    open_l: { bool: true },
  },
  defaults: { w: 20, d: 14, floors: 5, corner: false, corner_l: false, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'back_door'],
  signs: ['name'],
  samples: [
    { name: '5-floor apartment block, 20 m', w: 20, d: 14, floors: 5, seed: 3 },
    { name: 'corner brick block, 7 floors, 24 m', w: 24, d: 16, floors: 7, corner: true, seed: 11 },
    { name: 'compact 3-floor flats, 14 m', w: 14, d: 12, floors: 3, open_r: true, seed: 19 },
    { name: 'courtyard U-block, 6 floors, 28 m', w: 28, d: 18, floors: 6, open_l: true, seed: 27 },
    { name: 'tall 8-floor slab, 22 m', w: 22, d: 16, floors: 8, corner: true, seed: 41 },
  ],
};

const STYLES = ['brick', 'modern', 'courtyard', 'terrace', 'timber', 'classic'];
const CITY_MIX = {
  ALD: { timber: 4, classic: 2, brick: 2, terrace: 1 },
  IRV: { brick: 4, classic: 2, modern: 2, courtyard: 1 },
  SLT: { terrace: 4, modern: 2, courtyard: 2, classic: 1 },
  BEL: { brick: 3, modern: 3, classic: 2, courtyard: 2, terrace: 1 },
  KES: { modern: 4, terrace: 2, brick: 2, courtyard: 1 },
  THW: { timber: 4, brick: 2, terrace: 2, modern: 1 },
};

export function build(k, p) {
  const { w, d, floors, corner, corner_l, open_r, open_l, city } = p;
  const near = k.lod === 0, mid = k.lod <= 1;

  // All seeded choices first (identical across all 3 LODs)
  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const mass = k.pick(w >= 20 ? ['u_court', 'l_wing', 'setback', 'twin_bay', 'stepped', 'block'] : ['l_wing', 'setback', 'twin_bay', 'stepped', 'block'], 'massing');
  const roof = k.pick(style === 'timber' ? ['gable', 'hip', 'parapet'] : style === 'classic' ? ['mansard', 'cornice', 'parapet'] : ['parapet', 'penthouse', 'cornice', 'slab'], 'roof');
  const FH = k.pick([2.95, 3.15, 3.35], 'floor_h');
  const baseH = k.pick([3.4, 3.8, 4.2], 'base_h');
  const winStyle = k.pick(['std', 'tall', 'wide'], 'windows');
  const balcKind = k.pick(['cantilever', 'recess', 'french', 'none'], 'balcony');
  const wallSlot = k.pick(['wall_a', 'wall_b', 'wall_a'], 'wall');
  const baseSlot = k.pick(['wall_c', 'concrete', 'stone', 'wall_b'], 'base');
  const trimSlot = k.pick(['trim', 'metal_dark', 'concrete'], 'trim');
  const railSlot = k.pick(['metal_dark', 'trim', 'wood'], 'rail');
  const doorSide = k.pick([-1, 0, 1], 'door_pos');
  const canopy = k.chance(0.75, 'canopy');
  const fireEsc = k.chance(0.35, 'fire_escape');
  const acUnits = k.chance(0.45, 'ac');
  const signShow = k.chance(0.18, 'sign');
  const roofClutter = k.pick(['bulkhead', 'tank', 'vents', 'none'], 'clutter');

  const H = baseH + Math.max(1, floors - 1) * FH;
  const W = w - (fireEsc && (open_r || open_l) ? 1.4 : 0.4);
  const D = d - 2.0; // leave 1.0 m margin front/back for stoops, canopies & balconies strictly inside w x d
  const zf = D / 2, zb = -D / 2;
  const mainD = mass === 'u_court' ? Math.max(6.4, D * 0.54) : mass === 'setback' ? D - 1.6 : D;
  const mainZ = mass === 'u_court' ? zf - mainD / 2 : 0;

  // 1. Primary volumes (lod: 2 -> identical across LODs, builds colliders)
  let mainBox, wingBox = null, lowerBox = null;
  if (mass === 'u_court') {
    const ww = Math.max(5.0, Math.round(W * 0.28));
    mainBox = k.box([0, 0, zf - mainD / 2], [W, H, mainD], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'front_bar' });
    const wingD = D - mainD;
    if (wingD >= 2.4) {
      k.box([-W / 2 + ww / 2, 0, zb + wingD / 2], [ww, H - FH * 0.4, wingD - 0.06], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'wing_l' });
      k.box([W / 2 - ww / 2, 0, zb + wingD / 2], [ww, H - FH * 0.4, wingD - 0.06], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'wing_r' });
    }
  } else if (mass === 'l_wing') {
    const ww = Math.round(W * 0.36), hWing = Math.max(baseH + FH, H - FH);
    mainBox = k.box([-ww / 2, 0, 0], [W - ww, H, D], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'main' });
    wingBox = k.box([W / 2 - ww / 2 + 0.04, 0, -0.4], [ww - 0.08, hWing, D - 0.8], 'wall_b', { lod: 2, solid: true, skip: ['-y'], name: 'wing' });
  } else if (mass === 'stepped' && floors >= 4) {
    const hLow = baseH + Math.floor((floors - 1) * 0.6) * FH;
    lowerBox = k.box([0, 0, 0], [W, hLow, D], baseSlot, { lod: 2, solid: true, skip: ['-y'], name: 'lower' });
    mainBox = k.box([0, hLow, -0.5], [W - 2.2, H - hLow, D - 2.0], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'upper' });
  } else if (mass === 'setback') {
    k.box([0, 0, 0], [W, baseH, D], baseSlot, { lod: 2, solid: true, skip: ['-y'], name: 'podium' });
    mainBox = k.box([0, baseH, -0.5], [W - 0.4, H - baseH, D - 1.4], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'shaft' });
  } else {
    mainBox = k.box([0, 0, 0], [W, H, D], wallSlot, { lod: 2, solid: true, skip: ['-y'], name: 'main' });
  }

  // Base plinth band (proud 0.06 m to avoid coplanar walls)
  if (mass !== 'setback' && mass !== 'stepped') {
    const bx = mass === 'l_wing' ? -(Math.round(W * 0.36)) / 2 : 0;
    const bw = mass === 'l_wing' ? W - Math.round(W * 0.36) : W;
    k.box([bx, 0, mainZ], [bw + 0.12, 0.72, mainD + 0.12], baseSlot, { lod: 1, solid: false, skip: ['-y'], name: 'plinth' });
  }

  // 2. Roof crown (lod: 2 for skyline variety)
  const rx = mainBox.at[0], rz = mainBox.at[2], rw = mainBox.size[0], rd = mainBox.size[2], ry = mainBox.at[1] + mainBox.size[1];
  if (roof === 'gable') {
    k.gable([rx, ry, rz], [rw + 0.4, 2.4, rd + 0.4], 'roof_pitch', { lod: 2, solid: false });
  } else if (roof === 'hip') {
    k.frustum([rx, ry, rz], [rw + 0.4, 2.1, rd + 0.4], [Math.max(2, rw * 0.45), Math.max(1.5, rd * 0.35)], 'roof_pitch', { lod: 2, solid: false });
  } else if (roof === 'mansard') {
    k.frustum([rx, ry, rz], [rw + 0.2, 2.2, rd + 0.2], [rw - 1.8, rd - 1.8], 'roof_pitch', { lod: 2, solid: false });
  } else if (roof === 'cornice') {
    k.box([rx, ry, rz], [rw + 0.5, 0.45, rd + 0.5], trimSlot, { lod: 2, solid: false, skip: ['-y'] });
  } else if (roof === 'penthouse') {
    k.box([rx, ry, rz], [rw * 0.52, 2.6, rd * 0.48], 'wall_c', { lod: 2, solid: false, skip: ['-y'] });
    k.box([rx, ry + 2.6, rz], [rw * 0.56, 0.18, rd * 0.52], trimSlot, { lod: 2, solid: false, skip: ['-y'] });
  } else {
    k.box([rx, ry, rz], [rw, 0.65, rd], trimSlot, { lod: 2, solid: false, skip: ['-y'] });
  }

  // Roof clutter (lod 1 / 0)
  if (mid && roof !== 'gable' && roof !== 'hip' && roof !== 'mansard' && roof !== 'penthouse') {
    const cy = ry + (roof === 'cornice' ? 0.45 : 0.65);
    if (roofClutter === 'bulkhead') k.box([rx - rw * 0.2, cy, rz - rd * 0.15], [2.6, 2.1, 2.6], 'concrete', { lod: 1, solid: false, skip: ['-y'] });
    else if (roofClutter === 'tank') {
      k.cyl([rx + rw * 0.2, cy + 0.9, rz], 0.95, 1.5, 'wood', { lod: 1, seg: near ? 10 : 6, solid: false });
      k.box([rx + rw * 0.2, cy, rz], [1.4, 0.9, 1.4], 'metal_dark', { lod: 1, solid: false, skip: ['-y'] });
    } else if (roofClutter === 'vents' && near) {
      for (const sx of [-1, 1]) k.box([rx + sx * 2.2, cy, rz], [1.1, 0.7, 0.9], 'metal', { lod: 0, solid: false, skip: ['-y'] });
    }
  }

  // 3. Entrance, canopy, back door & anchors (always outside LOD check)
  const frontZ = mainBox.at[2] + mainBox.size[2] / 2;
  const backZ = mainBox.at[2] - mainBox.size[2] / 2;
  const doorX = rx + doorSide * Math.max(0, rw * 0.22 - 0.8);
  k.anchor('entrance', [doorX, 0, frontZ + 0.55], 0);
  k.anchor('back_door', [rx, 0, backZ - 0.45], 180);
  if (mid) {
    k.box([doorX, 0.18, frontZ + 0.06], [2.1, 2.5, 0.10], 'door', { lod: 1, solid: false, skip: ['-z'] });
    k.box([doorX, 0, frontZ + 0.38], [2.6, 0.16, 0.68], 'stone', { lod: 1, solid: false, skip: ['-y'] });
    if (canopy) k.box([doorX, 2.75, frontZ + 0.45], [3.0, 0.14, 0.86], trimSlot, { lod: 1, solid: false });
  }
  if (signShow && mainBox.at[1] === 0 && mid) k.sign(mainBox, '+z', { x: doorX - rx, y: Math.min(3.1, mainBox.size[1] - 0.7), w: Math.min(2.4, rw * 0.35), h: 0.52 });

  // 4. Windows & balconies (budgeted for LOD0 <= 2500, LOD1 <= 700)
  const winW = winStyle === 'wide' ? 1.55 : winStyle === 'tall' ? 1.0 : 1.2;
  const winH = winStyle === 'tall' ? 1.7 : 1.35;
  const cols = Math.max(2, Math.min(4, Math.floor((rw - 2.0) / (winW + 1.1))));
  const rows = Math.max(1, floors - 1);
  const winY0 = mass === 'stepped' ? 0.9 : mass === 'setback' ? 0.85 : baseH + 0.85;
  const winRows = Math.max(1, Math.min(rows, Math.floor((mainBox.size[1] - winY0 - 0.5) / FH) + 1));
  const useFrame = floors <= 5 ? trimSlot : null;
  const drawWinOn = (box, face, cCount, rCount, yStart) => {
    if (!box || cCount < 1 || rCount < 1) return;
    const faceW = face[1] === 'z' ? box.size[0] : box.size[2];
    if (faceW < winW + 2.2) return;
    const cc = Math.min(cCount, Math.max(1, Math.floor((faceW - 1.8) / (winW + 0.5))));
    if (k.lod === 1) {
      for (let r = 0; r < rCount; r++) {
        k.panel(box, face, { x: 0, y: yStart + r * FH, w: faceW - 2.0, h: winH * 0.75 }, 'glass', { lod: 1, flat: true, proud: 0.05 });
      }
      return;
    }
    if (k.lod === 0) {
      k.windows(box, face, { cols: cc, rows: rCount, w: winW, h: winH, y0: yStart, dy: FH, margin: 0.9, mat: 'glass', frame: face === '+z' ? useFrame : null, lod: 0 });
    }
  };
  if (mid) {
    drawWinOn(mainBox, '+z', cols, winRows, winY0);
    if (open_r || corner) drawWinOn(mainBox, '+x', Math.min(3, Math.max(1, Math.floor((rd - 1.8) / 2.6))), winRows, winY0);
    if (open_l || corner_l) drawWinOn(mainBox, '-x', Math.min(3, Math.max(1, Math.floor((rd - 1.8) / 2.6))), winRows, winY0);
    drawWinOn(mainBox, '-z', Math.max(1, Math.min(3, cols - 1)), winRows, winY0);
    if (wingBox) drawWinOn(wingBox, '+z', 2, Math.max(1, winRows - 1), baseH + 0.85);
    if (lowerBox) drawWinOn(lowerBox, '+z', cols, Math.max(1, Math.floor((lowerBox.size[1] - baseH - 0.4) / FH)), baseH + 0.7);
  }

  // Balconies & fire escape (LOD0 near detail only so LOD1 stays crisp and light)
  if (near && balcKind !== 'none' && floors >= 2 && mass !== 'stepped') {
    const bCols = Math.min(3, Math.max(1, Math.floor(cols / 2)));
    for (let r = 0; r < Math.min(winRows, 4); r++) {
      const yB = winY0 - 0.5 + r * FH;
      for (let b = 0; b < bCols; b++) {
        const bx = rx - rw * 0.28 + (bCols > 1 ? (b / (bCols - 1)) * rw * 0.56 : rw * 0.28);
        if (balcKind === 'cantilever') {
          k.box([bx, yB, frontZ + 0.42], [2.4, 0.14, 0.84], 'concrete', { lod: 0, solid: false });
          k.box([bx, yB + 0.14, frontZ + 0.78], [2.4, 0.9, 0.06], railSlot, { lod: 0, solid: false, skip: ['-y'] });
        } else {
          k.box([bx, yB + 0.15, frontZ + 0.14], [1.5, 0.9, 0.08], railSlot, { lod: 0, solid: false });
        }
        if (acUnits && (r + b) % 2 === 0) k.box([bx + 0.8, yB + 0.2, frontZ + 0.18], [0.5, 0.36, 0.24], 'metal', { lod: 0, solid: false });
      }
    }
  }
  if (near && fireEsc && (open_r || open_l) && floors >= 3) {
    const sx = open_r ? 1 : -1;
    const fx = mainBox.at[0] + sx * (mainBox.size[0] / 2 + 0.34);
    for (let r = 0; r < Math.min(floors - 1, 5); r++) {
      k.box([fx, baseH + r * FH, mainBox.at[2]], [0.64, 0.1, 2.0], 'metal_dark', { lod: 0, solid: false });
      k.box([fx + sx * 0.28, baseH + r * FH + 0.1, mainBox.at[2]], [0.06, 0.85, 2.0], 'metal_dark', { lod: 0, solid: false });
    }
  }
}
