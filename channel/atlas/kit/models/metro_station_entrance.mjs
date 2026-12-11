// Metro / subway station street entrance (pri 3, building): glass-arch canopy, brick/stone headhouse,
// classic Art-Nouveau portal, modern cantilever pavilion, clock-pylon kiosk, stairwell pit & railings.

export const meta = {
  id: 'metro_station_entrance',
  kit: 1,
  group: 'building',
  title: 'Metro and subway station street-level entrance pavilion',
  status: 'review',
  author: 'antigravity',
  serves: ['metro_station', 'subway_station', 'station'],
  zones: ['downtown', 'commercial', 'residential_dense'],
  params: {
    w: { min: 6, max: 14, step: 1 },
    d: { min: 8, max: 16, step: 1 },
    open_r: { bool: true },
    open_l: { bool: true },
  },
  defaults: { w: 8, d: 12, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'stairs_down'],
  signs: ['name'],
  samples: [
    { name: 'glass vault metro kiosk 8 × 12', w: 8, d: 12, seed: 3 },
    { name: 'brick headhouse station 12 × 14', w: 12, d: 14, seed: 9 },
    { name: 'compact modern stair canopy 6 × 8', w: 6, d: 8, open_r: true, seed: 17 },
    { name: 'tall clock-tower portal 10 × 14', w: 10, d: 14, open_l: true, seed: 25 },
  ],
};

const STYLES = ['glass_arch', 'modern_cantilever', 'brick_headhouse', 'classic_portal', 'clock_pavilion'];
const CITY_MIX = {
  ALD: { classic_portal: 3, brick_headhouse: 3, glass_arch: 2, modern_cantilever: 1 },
  IRV: { brick_headhouse: 4, clock_pavilion: 3, modern_cantilever: 2, glass_arch: 1 },
  SLT: { modern_cantilever: 4, glass_arch: 3, classic_portal: 2, clock_pavilion: 1 },
  BEL: { glass_arch: 3, clock_pavilion: 3, classic_portal: 2, brick_headhouse: 2 },
  KES: { modern_cantilever: 4, glass_arch: 3, clock_pavilion: 2, classic_portal: 1 },
  THW: { brick_headhouse: 3, classic_portal: 3, modern_cantilever: 2, glass_arch: 1 },
};

export function build(k, p) {
  const { w, d, city } = p;
  const near = k.lod === 0, mid = k.lod <= 1;

  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const frameMat = k.pick(['metal_dark', 'trim', 'concrete', 'wood'], 'frame');
  const wallMat = style === 'brick_headhouse' ? 'wall_a' : style === 'classic_portal' ? 'stone' : k.pick(['concrete', 'wall_c', 'metal'], 'wall');
  const accentMat = k.pick(['accent', 'metal', 'awning', 'trim'], 'accent');
  const signShow = k.chance(0.20, 'sign');
  const hasKiosk = k.chance(0.55, 'kiosk');
  const canopyH = style === 'clock_pavilion' ? 5.6 : style === 'brick_headhouse' ? 4.8 : style === 'modern_cantilever' ? 3.5 : 3.2;

  const W = Math.max(4.4, w - 0.6), D = Math.max(6.2, d - 0.8);
  const plW = W, plD = D;
  // Base deck pad + stair descent dark pit
  k.box([0, 0, 0], [plW, 0.12, plD], 'sidewalk', { lod: 2, solid: true, skip: ['-y'], name: 'apron' });

  const hallW = Math.min(W - 0.4, 5.4), hallD = D - 1.8;
  const backZ = -plD / 2 + 0.5;

  let headBox;
  if (style === 'brick_headhouse' || style === 'clock_pavilion') {
    const hw = Math.min(W - 0.4, 6.2), hd = Math.min(D * 0.55, 6.4);
    const hz = -D * 0.15;
    headBox = k.box([0, 0.12, hz], [hw, canopyH - 0.6, hd], wallMat, { lod: 2, solid: true, skip: ['-y'], name: 'headhouse' });
    if (style === 'clock_pavilion') {
      k.box([0, canopyH - 0.48, hz - hd * 0.2], [2.0, 1.4, 2.0], accentMat, { lod: 2, solid: false, skip: ['-y'] });
      k.gable([0, canopyH + 0.92, hz - hd * 0.2], [2.2, 0.9, 2.2], 'roof_pitch', { lod: 2, solid: false });
    } else {
      k.gable([0, canopyH - 0.48, hz], [hw + 0.35, 1.1, hd + 0.35], 'roof_pitch', { lod: 2, solid: false });
    }
    if (mid) {
      k.box([0, 0.12, hz + hd / 2 + 0.04], [Math.min(3.2, hw - 1.2), 2.5, 0.08], 'glass_dark', { lod: 1, solid: false });
    }
  } else if (style === 'classic_portal') {
    const pw = Math.min(W - 0.4, 5.6), pd = 1.6;
    headBox = k.box([0, 0.12, D * 0.22], [pw, canopyH, pd], wallMat, { lod: 2, solid: true, skip: ['-y'], name: 'portal' });
    k.gable([0, canopyH + 0.12, D * 0.22], [pw + 0.3, 0.9, pd + 0.3], accentMat, { lod: 2, solid: false });
    if (mid) k.box([0, 0.12, D * 0.22 + pd / 2 + 0.04], [pw - 1.6, 2.4, 0.06], 'glass_dark', { lod: 1, solid: false });
  } else {
    // Glass arch or cantilevered metal canopy over stair pit
    headBox = k.box([0, canopyH - 0.2, 0], [hallW, 0.22, hallD], style === 'glass_arch' ? 'glass' : accentMat, { lod: 2, solid: false, name: 'canopy' });
    if (style === 'glass_arch') {
      k.gable([0, canopyH + 0.02, 0], [hallW + 0.1, 0.85, hallD + 0.1], 'glass', { lod: 2, solid: false });
    }
    k.box([-hallW / 2 + 0.22, 0.12, -hallD / 2 + 0.4], [0.28, canopyH - 0.32, 0.28], frameMat, { lod: 2, solid: true, skip: ['-y', '+y'] });
    k.box([hallW / 2 - 0.22, 0.12, -hallD / 2 + 0.4], [0.28, canopyH - 0.32, 0.28], frameMat, { lod: 2, solid: true, skip: ['-y', '+y'] });
  }

  // Totem sign pylon near front
  const totemX = W / 2 - 0.55;
  const totemH = style === 'clock_pavilion' ? 4.4 : 3.5;
  const totem = k.box([totemX, 0.12, plD / 2 - 0.55], [0.55, totemH, 0.35], frameMat, { lod: 2, solid: true, skip: ['-y'], name: 'pylon' });
  k.box([totemX, totemH - 0.45, plD / 2 - 0.55], [0.78, 0.72, 0.42], 'accent', { lod: 2, solid: false });
  if (signShow && mid) k.sign(totem, '+z', { x: 0, y: totemH * 0.55, w: 0.48, h: 0.9 });

  // Anchors
  k.anchor('entrance', [0, 0.12, plD / 2 - 0.3], 0);
  k.anchor('stairs_down', [0, 0.12, 0], 180);

  // Stairwell pit & perimeter railings + descending steps (mid/near)
  if (mid) {
    const pitW = Math.min(hallW - 0.8, 3.8), pitD = Math.max(3.6, D * 0.52);
    k.box([0, 0.12, 0.2], [pitW, 0.04, pitD], 'glass_dark', { lod: 1, solid: false, skip: ['-y'] });
    k.box([0, 0.12, -pitD / 2 + 0.12], [pitW + 0.2, 1.05, 0.14], frameMat, { lod: 1, solid: false, skip: ['-y'] });
    for (const sx of [-1, 1]) {
      k.box([sx * (pitW / 2 + 0.08), 0.12, 0.2], [0.12, 1.05, pitD], frameMat, { lod: 1, solid: false, skip: ['-y'] });
    }
    if (near) {
      const nSteps = 5;
      for (let s = 0; s < nSteps; s++) {
        k.box([0, 0.16, -pitD * 0.32 + s * (pitD * 0.12)], [pitW - 0.3, 0.12, 0.26], 'concrete', { lod: 0, solid: false, skip: ['-y'] });
      }
      if (hasKiosk && style !== 'brick_headhouse') {
        k.box([-W / 2 + 0.65, 0.12, backZ + 0.9], [0.95, 1.85, 0.95], 'metal', { lod: 0, solid: false, skip: ['-y'] });
      }
      void headBox;
    }
  }
}
