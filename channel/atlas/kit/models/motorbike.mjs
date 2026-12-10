// Ground vehicle (kit v2, docs/item-models.md): Motorbike / scooter / bicycle family (cruiser, dirt, street, scooter, bicycle).
// Frame: ground vehicle — y = 0 at tyre bottoms, centred on X and Z, nose faces +Z.
// Looking from front (+Z toward -Z): +X = viewer's right (vehicle's left: kickstand, left grip/foot), -X = vehicle's right (throttle, exhaust).
export const meta = {
  id: 'motorbike',
  kit: 2,
  group: 'vehicle',
  title: 'Motorbike / scooter / bicycle family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['cruiser', 'dirt', 'street', 'scooter', 'bicycle'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'abandoned'] },
    lights_on: { bool: true },
    police: { bool: true },
  },
  defaults: { variant: 'cruiser', state: 'clean', lights_on: false, police: false, seed: 1 },
  anchors: ['seat_driver', 'grip_bar_l', 'grip_bar_r', 'foot_l', 'foot_r', 'light_head', 'light_tail'],
  samples: [
    { name: 'cruiser, clean', variant: 'cruiser', state: 'clean', lights_on: true, seed: 1 },
    { name: 'dirt bike, clean', variant: 'dirt', state: 'clean', lights_on: true, seed: 2 },
    { name: 'street bike, clean', variant: 'street', state: 'clean', lights_on: true, seed: 3 },
    { name: 'police bike', variant: 'street', state: 'clean', lights_on: true, police: true, seed: 4 },
    { name: 'scooter, clean', variant: 'scooter', state: 'clean', lights_on: true, seed: 5 },
    { name: 'bicycle, clean', variant: 'bicycle', state: 'clean', seed: 6 },
  ],
};

// Per-variant physical geometry specs (metres, Y up, +Z forward)
const SPECS = {
  cruiser: {
    rF: 0.33, wF: 0.13, rTubeF: 0.056, zAxleF: 0.84,
    rR: 0.31, wR: 0.17, rTubeR: 0.062, zAxleR: -0.80,
    rake: 31, steerPivot: [0, 0.84, 0.50], forkSpread: 0.11,
    barW: 0.42, barY: 1.05, barZ: 0.34, gripX: 0.37,
    standPivot: [0.16, 0.24, -0.10], standLen: 0.29,
  },
  dirt: {
    rF: 0.34, wF: 0.085, rTubeF: 0.046, zAxleF: 0.72,
    rR: 0.32, wR: 0.115, rTubeR: 0.054, zAxleR: -0.72,
    rake: 25, steerPivot: [0, 0.92, 0.44], forkSpread: 0.105,
    barW: 0.40, barY: 1.15, barZ: 0.35, gripX: 0.35,
    standPivot: [0.15, 0.32, -0.16], standLen: 0.38,
  },
  street: {
    rF: 0.30, wF: 0.12, rTubeF: 0.052, zAxleF: 0.72,
    rR: 0.30, wR: 0.16, rTubeR: 0.058, zAxleR: -0.70,
    rake: 23, steerPivot: [0, 0.84, 0.48], forkSpread: 0.105,
    barW: 0.37, barY: 0.96, barZ: 0.37, gripX: 0.32,
    standPivot: [0.15, 0.25, -0.12], standLen: 0.30,
  },
  scooter: {
    rF: 0.22, wF: 0.10, rTubeF: 0.048, zAxleF: 0.64,
    rR: 0.22, wR: 0.11, rTubeR: 0.050, zAxleR: -0.58,
    rake: 22, steerPivot: [0, 0.76, 0.48], forkSpread: 0.08,
    barW: 0.33, barY: 0.98, barZ: 0.38, gripX: 0.29,
    standPivot: [0.14, 0.21, -0.12], standLen: 0.25,
  },
  bicycle: {
    rF: 0.34, wF: 0.044, rTubeF: 0.022, zAxleF: 0.53,
    rR: 0.34, wR: 0.044, rTubeR: 0.022, zAxleR: -0.53,
    rake: 18, steerPivot: [0, 0.78, 0.36], forkSpread: 0.055,
    barW: 0.29, barY: 1.02, barZ: 0.30, gripX: 0.25,
    standPivot: [0.06, 0.32, -0.45], standLen: 0.36,
  },
};

const DEG = Math.PI / 180;

export function build(k, p) {
  const v = SPECS[p.variant] ? p.variant : 'cruiser';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const dirty = st === 'dirty', wrecked = st === 'wrecked', abandoned = st === 'abandoned';
  const seg = [12, 8, 4][k.lod];

  // Seeded choices always run outside LOD checks
  const cruiserPaint = k.pick(['car_1', 'car_8', 'car_2', 'car_6', 'car_11', 'car_4'], 'cruiser paint');
  const dirtPaint = k.pick(['plastic_red', 'plastic_blue', 'plastic_orange', 'plastic_green', 'plastic_yellow', 'plastic_white'], 'dirt paint');
  const streetPaint = k.pick(['car_1', 'car_2', 'plastic_orange', 'plastic_green', 'car_5', 'plastic_red'], 'street paint');
  const scooterPaint = k.pick(['car_3', 'car_2', 'car_1', 'car_6', 'plastic_yellow', 'car_10'], 'scooter paint');
  const bikePaint = k.pick(['car_1', 'car_2', 'car_6', 'plastic_orange', 'plastic_white', 'car_5'], 'bicycle paint');

  const isPolice = !!p.police && (v === 'street' || v === 'cruiser');
  const hasBags = v === 'cruiser' && k.chance(0.55, 'saddlebags');
  const hasScreen = v === 'cruiser' && k.chance(0.45, 'windscreen');
  const hasBasket = v === 'bicycle' && k.chance(0.35, 'basket');

  let paint = { cruiser: cruiserPaint, dirt: dirtPaint, street: streetPaint, scooter: scooterPaint, bicycle: bikePaint }[v];
  if (isPolice) paint = 'plastic_white';
  if (dirty) paint = v === 'bicycle' ? 'metal_dark' : 'tan';
  if (abandoned) paint = v === 'dirt' ? 'tan' : 'metal_dark';

  const frameMat = wrecked ? 'rust' : (v === 'cruiser' ? 'gun_black' : v === 'bicycle' ? paint : 'gun_metal');
  const chromeMat = (dirty || abandoned) ? 'metal' : wrecked ? 'rust' : (v === 'cruiser' || v === 'scooter' ? 'chrome' : 'metal');
  const metalMat = (dirty || abandoned || wrecked) ? 'metal_dark' : 'metal';
  const engineMat = wrecked ? 'rust' : (dirty || abandoned) ? 'metal_dark' : 'gun_metal';
  const seatMat = wrecked ? 'soot' : (dirty || abandoned) ? 'canvas' : (v === 'cruiser' && k.chance(0.35, 'brown leather') ? 'leather' : 'gun_black');
  const gripMat = 'rubber';
  const lightsOn = !!p.lights_on && !wrecked && !abandoned;
  const headMat = wrecked ? 'metal_dark' : lightsOn ? 'lamp_glow' : 'lens';
  const tailMat = wrecked ? 'metal_dark' : lightsOn ? 'tail' : 'plastic_red';

  const ctx = {
    v, S, st, dirty, wrecked, abandoned, seg,
    paint, frameMat, chromeMat, metalMat, engineMat, seatMat, gripMat,
    headMat, tailMat, lightsOn, isPolice, hasBags, hasScreen, hasBasket,
  };

  buildSteerAndFront(k, ctx);
  buildRearWheel(k, ctx);
  buildFrameAndBody(k, ctx);
  buildStand(k, ctx);
  buildStateDress(k, ctx);
  emitAnchors(k, ctx);
}

// Thin curved mudguard arch (sheet metal/plastic curve made from convex profile strips)
function drawCurvedFender(k, rCenter, yC, zC, width, mat, aStart, aEnd, steps, thick = 0.018) {
  for (let i = 0; i < steps; i++) {
    const a0 = aStart + (i / steps) * (aEnd - aStart);
    const a1 = aStart + ((i + 1) / steps) * (aEnd - aStart);
    const rOut = rCenter + thick;
    k.profile([0, 0, 0], [
      [zC + Math.cos(a0) * rCenter, yC + Math.sin(a0) * rCenter],
      [zC + Math.cos(a0) * rOut, yC + Math.sin(a0) * rOut],
      [zC + Math.cos(a1) * rOut, yC + Math.sin(a1) * rOut],
      [zC + Math.cos(a1) * rCenter, yC + Math.sin(a1) * rCenter],
    ], width, mat, { lod: 1, rotY: -90 });
  }
}

// Draw a wheel centered at [0, r, z] inside its spin joint (smooth torus tyre & rim at LOD0/1, 56-tri torus at LOD2)
function drawWheel(k, c, name, r, w, rTube, z, isFront) {
  const { v, wrecked, dirty, abandoned, chromeMat, metalMat, seg } = c;
  const tyreMat = (dirty || abandoned) ? 'gun_black' : 'tire';
  const rimMat = v === 'street' ? 'gun_metal' : chromeMat;
  const hubMat = wrecked ? 'rust' : metalMat;
  const rMid = r - rTube;

  k.joint(name, { pivot: [0, r, z], axis: [1, 0, 0], kind: 'spin' }, () => {
    // Smooth torus outer tyre across all LODs (LOD2: 7x4 = 56 tris/wheel -> 112 total; LOD1: 14x6 = 168; LOD0: 24x8 = 384)
    k.torus([0, r, z], rMid, rTube, tyreMat, {
      axis: 'x',
      seg: [24, 14, 7][k.lod],
      tubeSeg: [8, 6, 4][k.lod],
      lod: 2,
      name,
    });

    // Inner alloy / chrome rim band & central hub (LOD1 / LOD0)
    if (k.lod <= 1) {
      const rRim = rMid - rTube * 0.82;
      const rRimTube = v === 'bicycle' ? 0.012 : Math.max(0.014, rTube * 0.36);
      k.torus([0, r, z], rRim, rRimTube, rimMat, {
        axis: 'x',
        seg: k.lod === 0 ? 22 : 12,
        tubeSeg: k.lod === 0 ? 6 : 4,
        lod: 1,
        name: `${name}_rim`,
      });
      // Central hub
      const hubW = Math.max(w * 0.62, 0.045);
      const rHub = v === 'bicycle' ? 0.022 : v === 'scooter' ? 0.045 : 0.052;
      k.limb([-hubW, r, z], [hubW, r, z], rHub, hubMat, { lod: 1, seg: Math.min(seg, 10) });
    }

    // LOD0 wheel details: spokes, brake disc, sprocket/knobbies
    if (k.lod === 0) {
      const rRimInner = rMid - rTube * 0.85;
      if (v === 'street' || v === 'scooter') {
        const nSp = 5;
        const rSp = v === 'scooter' ? 0.012 : 0.014;
        for (let i = 0; i < nSp; i++) {
          const a = (i / nSp) * Math.PI * 2 + (isFront ? 0.2 : 0);
          k.limb([0, r, z], [0, r + Math.sin(a) * rRimInner, z + Math.cos(a) * rRimInner], rSp, rimMat, { lod: 0, seg: 6, caps: false });
        }
      } else {
        const nSp = v === 'bicycle' ? 12 : 10;
        const spR = v === 'bicycle' ? 0.004 : 0.0045;
        const flg = v === 'bicycle' ? 0.022 : 0.036;
        for (let i = 0; i < nSp; i++) {
          const a = (i / nSp) * Math.PI * 2;
          const sx = i % 2 === 0 ? flg : -flg;
          k.limb(
            [sx, r, z],
            [0, r + Math.sin(a) * rRimInner, z + Math.cos(a) * rRimInner],
            spR, chromeMat, { lod: 0, seg: 4, caps: false }
          );
        }
      }
      if (v !== 'bicycle') {
        const dx = isFront ? w * 0.36 : -w * 0.36;
        const rDisc = v === 'scooter' ? r * 0.48 : r * 0.44;
        k.limb([dx - 0.004, r, z], [dx + 0.004, r, z], rDisc, 'blade', { lod: 0, seg: 12 });
      }
      if (v === 'dirt') {
        const nKn = 14;
        for (let i = 0; i < nKn; i++) {
          const a = (i / nKn) * Math.PI * 2;
          const ky = r + Math.sin(a) * (r - 0.004);
          const kz = z + Math.cos(a) * (r - 0.004);
          k.limb([-w * 0.32, ky, kz], [w * 0.32, ky, kz], 0.011, tyreMat, { lod: 0, seg: 4 });
        }
      }
    }
  });
}

// Steering assembly: fork, front wheel (nested), front fender, headlight, handlebars, grips, mirrors/screen
function buildSteerAndFront(k, c) {
  const { v, S, wrecked, abandoned, paint, chromeMat, metalMat, gripMat, headMat, lightsOn, isPolice, hasScreen, hasBasket, seg } = c;
  const rk = S.rake * DEG;
  const axis = [0, Math.cos(rk), -Math.sin(rk)];
  const steerRest = wrecked ? 22 : abandoned ? -14 : 0;
  const [px, py, pz] = S.steerPivot;
  const dx = Math.sin(rk), dy = Math.cos(rk);

  k.joint('steer', { pivot: S.steerPivot, axis, kind: 'hinge', min: -35, max: 35, rest: steerRest }, () => {
    drawWheel(k, c, 'wheel_f', S.rF, S.wF, S.rTubeF, S.zAxleF, true);

    // LOD2 central fork/stem silhouette + handlebar (16 tris)
    const topFork = [0, py + 0.06, pz - 0.06 * (dx / dy)];
    k.limb([0, S.rF, S.zAxleF], topFork, v === 'bicycle' ? 0.018 : 0.028, v === 'dirt' ? 'brass' : chromeMat, { lod: 2, seg: 4, caps: false });
    const barL = wrecked ? [S.barW, S.barY - 0.05, S.barZ - 0.03] : [S.barW, S.barY, S.barZ];
    const barR = [-S.barW, S.barY, S.barZ];
    k.limb(barR, barL, v === 'bicycle' ? 0.012 : 0.015, v === 'scooter' ? paint : chromeMat, { lod: 2, seg: 4, caps: false });

    // LOD1 twin fork legs + sliders + triple clamps
    const fSp = S.forkSpread;
    const forkMat = v === 'dirt' ? 'brass' : v === 'street' ? 'gun_black' : v === 'bicycle' ? paint : chromeMat;
    const forkR = v === 'bicycle' ? 0.013 : v === 'scooter' ? 0.018 : 0.022;
    for (const sx of [-1, 1]) {
      const axBot = [sx * fSp, S.rF, S.zAxleF];
      const axTop = [sx * fSp, py + 0.03, pz - 0.02];
      k.limb(axBot, axTop, forkR, forkMat, { lod: 1, seg: Math.min(seg, 8) });
      if (v !== 'bicycle' && k.lod === 0) {
        const midY = S.rF + (py - S.rF) * 0.48;
        const midZ = S.zAxleF + (pz - S.zAxleF) * 0.48;
        k.limb(axBot, [sx * fSp, midY, midZ], forkR + 0.007, v === 'cruiser' ? chromeMat : 'gun_metal', { lod: 0, seg: 8 });
      }
    }
    if (v !== 'bicycle') {
      k.limb([-fSp - 0.01, py, pz], [fSp + 0.01, py, pz], 0.024, 'gun_black', { lod: 1, seg: 6 });
      k.limb([-fSp - 0.01, py - 0.16, pz + 0.16 * (dx / dy)], [fSp + 0.01, py - 0.16, pz + 0.16 * (dx / dy)], 0.024, 'gun_black', { lod: 1, seg: 6 });
    }

    // Thin curved front fender per variant
    if (v === 'dirt') {
      // High motocross beak fender under lower triple clamp
      k.profile([0, 0, 0], [
        [pz + 0.03, 0.77],
        [S.zAxleF + 0.25, 0.79],
        [S.zAxleF + 0.27, 0.815],
        [pz + 0.05, 0.82],
      ], 0.14, paint, { lod: 1, rotY: -90, name: 'dirt front beak' });
    } else if (v === 'cruiser') {
      drawCurvedFender(k, S.rF + 0.025, S.rF, S.zAxleF, S.wF + 0.025, paint, 0.35, 2.25, 4, 0.018);
    } else if (v === 'street') {
      drawCurvedFender(k, S.rF + 0.022, S.rF, S.zAxleF, S.wF + 0.025, paint, 0.55, 1.95, 3, 0.016);
    } else if (v === 'scooter') {
      drawCurvedFender(k, S.rF + 0.025, S.rF, S.zAxleF, S.wF + 0.035, paint, 0.35, 2.25, 4, 0.020);
    }

    // Headlight & cowling per variant
    if (v === 'cruiser') {
      const hlZ = pz + 0.18, hlY = py - 0.02;
      k.limb([0, hlY, hlZ - 0.09], [0, hlY, hlZ + 0.02], 0.085, chromeMat, { lod: 1, seg, rEnd: 0.095 });
      k.limb([0, hlY, hlZ + 0.02], [0, hlY, hlZ + 0.035], 0.082, headMat, { lod: 1, seg });
      if (hasScreen && !wrecked) {
        k.profile([0, 0, 0], [
          [hlZ - 0.02, hlY + 0.06],
          [hlZ + 0.01, hlY + 0.06],
          [pz - 0.06, 1.24],
          [pz - 0.09, 1.24],
        ], 0.44, 'glass_clear', { lod: 1, rotY: -90, name: 'cruiser windscreen' });
      }
    } else if (v === 'dirt') {
      // Angled enduro number-plate mask + inset rectangular lamp
      k.profile([0, 0, 0], [
        [pz + 0.14, py - 0.15],
        [pz + 0.18, py - 0.14],
        [pz + 0.10, py + 0.07],
        [pz + 0.06, py + 0.07],
      ], 0.19, paint, { lod: 1, rotY: -90, name: 'dirt headlight mask' });
      k.profile([0, 0, 0], [
        [pz + 0.16, py - 0.09],
        [pz + 0.185, py - 0.085],
        [pz + 0.155, py - 0.005],
        [pz + 0.13, py - 0.01],
      ], 0.12, headMat, { lod: 1, rotY: -90, name: 'dirt headlamp' });
    } else if (v === 'street') {
      const hlZ = pz + 0.16, hlY = py - 0.04;
      k.limb([0, hlY, hlZ - 0.08], [0, hlY, hlZ + 0.03], 0.078, 'gun_black', { lod: 1, seg, rEnd: 0.088 });
      k.limb([0, hlY, hlZ + 0.03], [0, hlY, hlZ + 0.042], 0.076, headMat, { lod: 1, seg });
      // Sport flyscreen
      k.profile([0, 0, 0], [
        [pz + 0.11, py + 0.04],
        [pz + 0.14, py + 0.04],
        [pz + 0.04, py + 0.19],
        [pz + 0.01, py + 0.19],
      ], 0.22, 'glass_dark', { lod: 1, rotY: -90 });
      if (isPolice && !wrecked) {
        k.profile([0, 0, 0], [
          [pz + 0.16, py - 0.06],
          [pz + 0.20, py - 0.06],
          [pz + 0.06, py + 0.22],
          [pz + 0.02, py + 0.22],
        ], 0.42, 'plastic_white', { lod: 1, rotY: -90 });
        k.profile([0, 0, 0], [
          [pz + 0.04, py + 0.20],
          [pz + 0.07, py + 0.20],
          [pz - 0.06, 1.22],
          [pz - 0.09, 1.22],
        ], 0.40, 'glass_clear', { lod: 1, rotY: -90 });
        k.box([0.16, py + 0.12, pz + 0.14], [0.06, 0.05, 0.05], lightsOn ? 'light_blue' : 'plastic_blue', { lod: 1 });
        k.box([-0.16, py + 0.12, pz + 0.14], [0.06, 0.05, 0.05], lightsOn ? 'light_red' : 'plastic_red', { lod: 1 });
      }
    } else if (v === 'scooter') {
      k.ball([0, S.barY, S.barZ + 0.05], 0.115, paint, { lod: 1, squash: [1.85, 0.70, 0.92] });
      k.limb([0, S.barY, S.barZ + 0.12], [0, S.barY, S.barZ + 0.16], 0.058, headMat, { lod: 1, seg });
      if (k.lod === 0) {
        k.limb([0, S.barY + 0.045, S.barZ + 0.01], [0, S.barY + 0.08, S.barZ - 0.02], 0.042, 'gun_black', { lod: 0, seg: 10 });
      }
    } else {
      k.limb([0, py + 0.04, pz - 0.01], [0, S.barY, S.barZ + 0.02], 0.014, chromeMat, { lod: 1, seg: 6 });
      k.limb([0, 0.80, pz + 0.06], [0, 0.80, pz + 0.10], 0.022, 'gun_black', { lod: 1, seg: 8 });
      k.limb([0, 0.80, pz + 0.10], [0, 0.80, pz + 0.108], 0.019, headMat, { lod: 1, seg: 8 });
      if (hasBasket && !wrecked) {
        k.box([0, 0.74, pz + 0.18], [0.28, 0.17, 0.20], 'metal_dark', { lod: 1 });
      }
    }

    // Handlebar risers, rubber grips, levers & mirrors
    if (v !== 'scooter') {
      k.limb([0, py + 0.02, pz], [0, S.barY - 0.01, S.barZ + 0.02], 0.016, chromeMat, { lod: 1, seg: 6 });
    }
    for (const sx of [-1, 1]) {
      const yOff = (wrecked && sx === 1) ? -0.04 : 0;
      const zOff = (wrecked && sx === 1) ? -0.025 : 0;
      k.limb([sx * (S.gripX - 0.06), S.barY + yOff * 0.5, S.barZ + zOff * 0.5], [sx * (S.barW - 0.01), S.barY + yOff, S.barZ + zOff], 0.020, gripMat, { lod: 1, seg: 8 });
      if (v !== 'bicycle' && v !== 'dirt' && !(wrecked && sx === 1)) {
        const mx = sx * (S.barW - 0.06);
        k.limb([mx, S.barY + 0.01, S.barZ], [mx + sx * 0.03, S.barY + 0.11, S.barZ - 0.02], 0.008, chromeMat, { lod: 1, seg: 5 });
        k.ball([mx + sx * 0.035, S.barY + 0.125, S.barZ - 0.02], 0.042, v === 'cruiser' ? chromeMat : 'gun_black', { lod: 1, squash: [1.3, 0.9, 0.45] });
      }
      if (k.lod === 0) {
        k.limb([sx * (S.gripX - 0.07), S.barY - 0.005 + yOff, S.barZ + 0.03 + zOff], [sx * (S.barW - 0.02), S.barY - 0.01 + yOff, S.barZ + 0.05 + zOff], 0.007, metalMat, { lod: 0, seg: 5 });
        if (v === 'dirt') {
          k.limb([sx * (S.gripX - 0.06), S.barY, S.barZ + 0.04], [sx * (S.barW + 0.02), S.barY, S.barZ + 0.02], 0.016, paint, { lod: 0, seg: 5 });
        }
      }
    }

    // Anchors inside steer
    k.grip('grip_bar_l', [S.gripX, S.barY, S.barZ], [-1, 0, 0], [0, 0.9, -0.44]);
    k.grip('grip_bar_r', [-S.gripX, S.barY, S.barZ], [1, 0, 0], [0, 0.9, -0.44]);
    const hlAnchorPos = v === 'cruiser' ? [0, py - 0.02, pz + 0.22]
      : v === 'dirt' ? [0, py - 0.04, pz + 0.18]
        : v === 'street' ? [0, py - 0.04, pz + 0.21]
          : v === 'scooter' ? [0, S.barY, S.barZ + 0.17]
            : [0, 0.80, pz + 0.115];
    k.point('light_head', hlAnchorPos, [0, -0.08, 1], { kind: 'light', cone: v === 'bicycle' ? 25 : 38 });
  });
}

function buildRearWheel(k, c) {
  const { S } = c;
  drawWheel(k, c, 'wheel_r', S.rR, S.wR, S.rTubeR, S.zAxleR, false);
}

function buildFrameAndBody(k, c) {
  const { v } = c;
  if (v === 'cruiser') buildCruiserBody(k, c);
  else if (v === 'dirt') buildDirtBody(k, c);
  else if (v === 'street') buildStreetBody(k, c);
  else if (v === 'scooter') buildScooterBody(k, c);
  else buildBicycleBody(k, c);
}

function buildCruiserBody(k, c) {
  const { S, paint, frameMat, chromeMat, engineMat, seatMat, tailMat, hasBags, isPolice, wrecked, seg } = c;
  // LOD2 silhouette (32 tris): separate fuel tank (12) + engine crankcase (10) + seat/spine (8) -> leaves frame/V-twin air open!
  k.profile([0, 0, 0], [
    [-0.08, 0.72],
    [0.44, 0.72],
    [0.46, 0.88],
    [0.14, 0.94],
  ], 0.24, paint, { lod: 2, rotY: -90, name: 'cruiser fuel tank' });
  k.box([0, 0.26, 0.06], [0.20, 0.30, 0.34], engineMat, { lod: 2, skip: ['-y'], name: 'cruiser crankcase' });
  k.limb([0, 0.62, -0.06], [0, 0.68, -0.78], 0.095, seatMat, { lod: 2, seg: 4, caps: false, name: 'cruiser seat spine' });

  // Double cradle frame + rear swingarm
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.07, 0.82, 0.48], [sx * 0.11, 0.26, 0.38], 0.020, frameMat, { lod: 1, seg: 6 });
    k.limb([sx * 0.11, 0.26, 0.38], [sx * 0.11, 0.26, -0.18], 0.020, frameMat, { lod: 1, seg: 6 });
    k.limb([sx * 0.11, 0.31, -0.18], [sx * 0.12, S.rR, S.zAxleR], 0.022, frameMat, { lod: 1, seg: 6 });
    k.limb([sx * 0.13, S.rR + 0.03, S.zAxleR + 0.04], [sx * 0.13, 0.64, -0.52], 0.022, chromeMat, { lod: 1, seg: 6 });
  }

  // Signature V-Twin engine: twin angled cylinders + chrome heads + air cleaner + primary
  for (const dz of [-0.09, 0.11]) {
    k.limb([0, 0.42, 0.06], [0, 0.65, 0.06 + dz * 1.4], 0.072, engineMat, { lod: 1, seg: Math.min(seg, 10) });
    k.limb([0, 0.63, 0.06 + dz * 1.35], [0, 0.68, 0.06 + dz * 1.55], 0.078, chromeMat, { lod: 1, seg: Math.min(seg, 10) });
  }
  if (k.lod === 0) {
    k.limb([-0.12, 0.54, 0.08], [-0.18, 0.54, 0.08], 0.072, chromeMat, { lod: 0, seg: 10 });
    k.limb([0.11, 0.36, -0.02], [0.16, 0.36, -0.02], 0.090, chromeMat, { lod: 0, seg: 10 });
  }

  // Sculpted teardrop fuel tank
  k.ball([0, 0.80, 0.22], 0.155, paint, { lod: 1, squash: [1.05, 0.78, 1.75] });
  if (k.lod === 0) {
    k.limb([0, 0.90, 0.26], [0, 0.93, 0.26], 0.028, chromeMat, { lod: 0, seg: 8 });
  }

  // Dual staggered chrome exhaust pipes along right side (-X)
  for (const [ey, ez] of [[0.24, -0.96], [0.33, -0.84]]) {
    k.limb([-0.08, 0.56, 0.18], [-0.19, ey, -0.08], 0.024, chromeMat, { lod: 1, seg: 6 });
    k.limb([-0.19, ey, -0.08], [-0.20, ey, ez], 0.036, chromeMat, { lod: 1, seg: 8 });
  }

  // Low driver saddle + pillion seat + sissy bar / rack + thin curved rear fender
  k.ball([0, 0.62, -0.22], 0.15, seatMat, { lod: 1, squash: [1.15, 0.45, 1.35] });
  k.ball([0, 0.72, -0.56], 0.12, seatMat, { lod: 1, squash: [1.0, 0.45, 1.35] });
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.11, 0.64, -0.68], [sx * 0.10, 0.96, -0.78], 0.012, chromeMat, { lod: 1, seg: 5 });
  }
  k.limb([-0.10, 0.96, -0.78], [0.10, 0.96, -0.78], 0.012, chromeMat, { lod: 1, seg: 5 });
  k.box([0, 0.79, -0.86], [0.22, 0.02, 0.18], chromeMat, { lod: 1 });
  drawCurvedFender(k, S.rR + 0.032, S.rR, S.zAxleR, S.wR + 0.03, paint, 1.15, 2.95, 4, 0.020);
  k.box([0, 0.63, -1.07], [0.10, 0.06, 0.05], tailMat, { lod: 1 });

  // Forward foot pegs
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.11, 0.28, 0.24], [sx * 0.26, 0.28, 0.24], 0.016, 'rubber', { lod: 1, seg: 6 });
  }

  if ((hasBags || isPolice) && !wrecked) {
    const bagMat = isPolice ? 'plastic_white' : 'leather';
    for (const sx of [-1, 1]) {
      k.box([sx * 0.26, 0.42, -0.72], [0.16, 0.24, 0.40], bagMat, { lod: 1 });
    }
    if (isPolice) {
      k.limb([0.16, 0.78, -0.90], [0.16, 1.18, -0.92], 0.012, chromeMat, { lod: 1, seg: 5 });
      k.cyl([0.16, 1.18, -0.92], 0.036, 0.065, c.lightsOn ? 'light_red' : 'plastic_red', { lod: 1, seg: 8 });
    }
  }
}

function buildDirtBody(k, c) {
  const { S, paint, frameMat, chromeMat, engineMat, seatMat, tailMat, seg } = c;
  // LOD2 silhouette (30 tris): slim MX tank (12) + high engine (10) + high bench seat/fender (8)
  k.profile([0, 0, 0], [
    [0.08, 0.74],
    [0.38, 0.72],
    [0.44, 0.90],
    [0.14, 0.95],
  ], 0.19, paint, { lod: 2, rotY: -90, name: 'dirt tank' });
  k.box([0, 0.36, 0.04], [0.18, 0.36, 0.24], engineMat, { lod: 2, skip: ['-y'], name: 'dirt engine core' });
  k.limb([0, 0.89, 0.12], [0, 0.89, -0.98], 0.068, seatMat, { lod: 2, seg: 4, caps: false, name: 'dirt bench seat' });

  // Perimeter frame + high swingarm + skid plate
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.07, 0.86, 0.44], [sx * 0.09, 0.36, 0.18], 0.018, frameMat, { lod: 1, seg: 5 });
    k.limb([sx * 0.09, 0.36, -0.18], [sx * 0.10, S.rR, S.zAxleR], 0.022, 'metal', { lod: 1, seg: 5 });
  }
  k.box([0, 0.33, 0.06], [0.18, 0.03, 0.34], 'metal', { lod: 1 });
  k.limb([0, 0.42, -0.26], [0, 0.76, -0.14], 0.032, 'plastic_red', { lod: 1, seg: 6 });

  // Radiator shrouds & number plates (solid colour only)
  for (const sx of [-1, 1]) {
    k.profile([sx * 0.12, 0, 0], [
      [0.06, 0.62],
      [0.32, 0.66],
      [0.36, 0.88],
      [0.08, 0.86],
    ], 0.028, paint, { lod: 1, rotY: -90 });
    k.profile([sx * 0.10, 0, 0], [
      [-0.78, 0.68],
      [-0.36, 0.68],
      [-0.34, 0.84],
      [-0.80, 0.82],
    ], 0.024, 'plastic_white', { lod: 1, rotY: -90 });
  }

  // Narrow MX bench seat + high rear fender
  k.profile([0, 0, 0], [
    [-0.64, 0.84],
    [0.14, 0.86],
    [0.24, 0.94],
    [-0.62, 0.93],
  ], 0.17, seatMat, { lod: 1, rotY: -90 });
  k.profile([0, 0, 0], [
    [-1.02, 0.86],
    [-0.62, 0.84],
    [-0.62, 0.89],
    [-1.04, 0.91],
  ], 0.15, paint, { lod: 1, rotY: -90 });
  k.box([0, 0.87, -1.03], [0.08, 0.04, 0.04], tailMat, { lod: 1 });

  // High swept right-side exhaust pipe + canister (-X)
  k.limb([-0.08, 0.52, 0.20], [-0.14, 0.60, -0.16], 0.020, chromeMat, { lod: 1, seg: 6 });
  k.limb([-0.14, 0.60, -0.16], [-0.14, 0.74, -0.82], 0.038, 'gun_metal', { lod: 1, seg: Math.min(seg, 8) });

  for (const sx of [-1, 1]) {
    k.limb([sx * 0.09, 0.37, -0.06], [sx * 0.22, 0.37, -0.06], 0.014, 'metal', { lod: 1, seg: 5 });
  }
}

function buildStreetBody(k, c) {
  const { S, paint, frameMat, chromeMat, engineMat, seatMat, tailMat, isPolice, wrecked, seg } = c;
  // LOD2 silhouette (30 tris): sport tank (12) + compact engine core (10) + upswept tail (8)
  k.profile([0, 0, 0], [
    [-0.08, 0.72],
    [0.44, 0.72],
    [0.48, 0.86],
    [0.16, 0.98],
  ], 0.26, paint, { lod: 2, rotY: -90, name: 'street sport tank' });
  k.box([0, 0.30, 0.10], [0.24, 0.38, 0.28], engineMat, { lod: 2, skip: ['-y'], name: 'street engine core' });
  k.limb([0, 0.74, -0.12], [0, 0.88, -0.94], 0.078, seatMat, { lod: 2, seg: 4, caps: false, name: 'street tail' });

  // Trellis frame + aluminum swingarm + radiator
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.11, 0.80, 0.44], [sx * 0.12, 0.42, -0.16], 0.022, frameMat, { lod: 1, seg: 6 });
    k.limb([sx * 0.11, 0.68, 0.10], [sx * 0.12, 0.44, 0.22], 0.014, frameMat, { lod: 1, seg: 5 });
    k.limb([sx * 0.11, 0.36, -0.18], [sx * 0.11, S.rR, S.zAxleR], 0.024, 'metal', { lod: 1, seg: 6 });
  }
  k.box([0, 0.40, 0.36], [0.26, 0.22, 0.05], 'gun_black', { lod: 1 });
  // Lower sport belly pan
  k.profile([0, 0, 0], [
    [-0.14, 0.22],
    [0.24, 0.22],
    [0.30, 0.32],
    [-0.10, 0.34],
  ], 0.24, paint, { lod: 1, rotY: -90 });

  // Sculpted sport tank + seat + sleek tapered tail cowl
  k.ball([0, 0.82, 0.18], 0.165, paint, { lod: 1, squash: [1.05, 0.72, 1.65] });
  if (k.lod === 0) {
    k.limb([0, 0.94, 0.22], [0, 0.96, 0.22], 0.030, 'metal', { lod: 0, seg: 8 });
  }
  k.ball([0, 0.75, -0.22], 0.135, seatMat, { lod: 1, squash: [1.05, 0.40, 1.35] });
  k.profile([0, 0, 0], [
    [-0.95, 0.82],
    [-0.44, 0.74],
    [-0.42, 0.83],
    [-0.98, 0.89],
  ], 0.18, paint, { lod: 1, rotY: -90 });
  k.box([0, 0.83, -0.97], [0.12, 0.05, 0.05], tailMat, { lod: 1 });

  // Upswept sport exhaust (-X)
  k.limb([-0.10, 0.28, 0.20], [-0.17, 0.24, -0.22], 0.022, chromeMat, { lod: 1, seg: 6 });
  k.limb([-0.17, 0.24, -0.22], [-0.20, 0.42, -0.78], 0.044, 'gun_metal', { lod: 1, seg: Math.min(seg, 8), rEnd: 0.050 });

  for (const sx of [-1, 1]) {
    k.limb([sx * 0.11, 0.35, -0.18], [sx * 0.22, 0.35, -0.18], 0.015, 'metal', { lod: 1, seg: 5 });
  }

  if (isPolice && !wrecked) {
    for (const sx of [-1, 1]) {
      k.box([sx * 0.24, 0.48, -0.66], [0.14, 0.24, 0.36], 'plastic_white', { lod: 1 });
    }
    k.box([0, 0.88, -0.76], [0.22, 0.16, 0.22], 'gun_black', { lod: 1 });
    k.limb([0.08, 0.96, -0.82], [0.08, 1.24, -0.84], 0.012, 'metal', { lod: 1, seg: 5 });
    k.cyl([0.08, 1.24, -0.84], 0.036, 0.06, c.lightsOn ? 'light_blue' : 'plastic_blue', { lod: 1, seg: 8 });
  }
}

function buildScooterBody(k, c) {
  const { paint, chromeMat, engineMat, seatMat, tailMat, seg } = c;
  // LOD2 silhouette (32 tris, total 160): curved leg shield (12) + step-through floorboard (8) + tapered scooter spine (12)
  k.profile([0, 0, 0], [
    [0.34, 0.20],
    [0.44, 0.20],
    [0.54, 0.80],
    [0.44, 0.82],
  ], 0.32, paint, { lod: 2, rotY: -90, name: 'scooter leg shield' });
  k.box([0, 0.18, 0.14], [0.34, 0.055, 0.48], paint, { lod: 2, faces: ['+y', '+x', '-x', '+z'], name: 'scooter floorboard' });
  k.profile([0, 0, 0], [
    [-0.74, 0.46],
    [-0.12, 0.24],
    [-0.10, 0.66],
    [-0.72, 0.68],
  ], 0.20, paint, { lod: 2, rotY: -90, name: 'scooter rear core' });

  // Rounded Vespa-style front apron bulge & smooth curved rear side cowls (LOD1 / LOD0)
  k.ball([0, 0.50, 0.48], 0.18, paint, { lod: 1, squash: [1.0, 1.45, 0.55] });
  for (const sx of [-1, 1]) {
    k.ball([sx * 0.095, 0.49, -0.42], 0.175, paint, { lod: 1, squash: [0.68, 1.05, 1.95] });
  }
  k.ball([0, 0.55, -0.66], 0.145, paint, { lod: 1, squash: [1.15, 0.90, 0.95] });
  if (k.lod === 0) {
    for (const sx of [-0.11, 0, 0.11]) {
      k.box([sx, 0.236, 0.14], [0.04, 0.012, 0.40], 'rubber', { lod: 0, skip: ['-y'] });
    }
  }

  // Wide cushioned scooter saddle
  k.ball([0, 0.72, -0.34], 0.17, seatMat, { lod: 1, squash: [0.95, 0.36, 1.85] });

  // Chrome rear grab rail + taillight
  k.limb([-0.15, 0.70, -0.66], [-0.13, 0.72, -0.83], 0.012, chromeMat, { lod: 1, seg: 5 });
  k.limb([0.15, 0.70, -0.66], [0.13, 0.72, -0.83], 0.012, chromeMat, { lod: 1, seg: 5 });
  k.limb([-0.13, 0.72, -0.83], [0.13, 0.72, -0.83], 0.012, chromeMat, { lod: 1, seg: 5 });
  k.box([0, 0.56, -0.80], [0.12, 0.08, 0.05], tailMat, { lod: 1 });

  // CVT engine case + low right-side exhaust
  k.box([0.10, 0.18, -0.46], [0.12, 0.14, 0.36], engineMat, { lod: 1 });
  k.limb([-0.14, 0.24, -0.36], [-0.20, 0.24, -0.72], 0.036, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
}

function buildBicycleBody(k, c) {
  const { S, paint, chromeMat, seatMat, tailMat, seg } = c;
  // Open diamond tubular frame at LOD2 (24 tris) + saddle limb (8 tris) = 32 tris (+ 112 wheels + 16 fork/bar = 160!)
  const headBot = [0, 0.72, 0.38], headTop = [0, 0.84, 0.34];
  const seatCluster = [0, 0.78, -0.18], bb = [0, 0.30, -0.06];
  k.limb(headTop, seatCluster, 0.018, paint, { lod: 2, seg: 4, caps: false });
  k.limb(headBot, bb, 0.020, paint, { lod: 2, seg: 4, caps: false });
  k.limb(bb, [0, 0.85, -0.20], 0.018, paint, { lod: 2, seg: 4, caps: false });
  k.limb([0, 0.95, -0.30], [0, 0.95, -0.12], 0.034, seatMat, { lod: 2, seg: 4, caps: false });

  k.limb(headBot, [0, 0.86, 0.33], 0.021, paint, { lod: 1, seg: 8 });
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.025, 0.30, -0.06], [sx * 0.055, S.rR, S.zAxleR], 0.011, paint, { lod: 1, seg: 6 });
    k.limb([sx * 0.018, 0.76, -0.18], [sx * 0.055, S.rR, S.zAxleR], 0.010, paint, { lod: 1, seg: 6 });
  }
  k.limb([0, 0.84, -0.20], [0, 0.94, -0.22], 0.014, chromeMat, { lod: 1, seg: 6 });
  k.ball([0, 0.95, -0.22], 0.088, seatMat, { lod: 1, squash: [0.80, 0.32, 1.45] });
  k.box([0, 0.86, -0.26], [0.04, 0.03, 0.03], tailMat, { lod: 1 });

  // the chainring, crank arms and pedals turn together about the bottom bracket (`crank` joint, H3 wave 6c: the engine
  // spins it with the distance ridden and puts the rider's feet on the pedals — the foot_l / foot_r points, turned with it)
  k.joint('crank', { pivot: bb, axis: [1, 0, 0], kind: 'spin' }, () => {
    k.limb([-0.045, 0.30, -0.06], [-0.035, 0.30, -0.06], 0.088, 'metal', { lod: 1, seg: Math.min(seg, 12) });
    k.limb([-0.055, 0.30, -0.06], [-0.065, 0.37, 0.04], 0.011, chromeMat, { lod: 1, seg: 5 });
    k.limb([0.055, 0.30, -0.06], [0.065, 0.23, -0.16], 0.011, chromeMat, { lod: 1, seg: 5 });
    k.box([-0.105, 0.36, 0.04], [0.075, 0.022, 0.07], 'gun_black', { lod: 1 });
    k.box([0.105, 0.22, -0.16], [0.075, 0.022, 0.07], 'gun_black', { lod: 1 });
  });

  if (k.lod === 0) {
    k.limb([-0.04, 0.385, -0.06], [-0.04, 0.37, S.zAxleR], 0.005, 'gun_metal', { lod: 0, seg: 4 });
    k.limb([-0.04, 0.215, -0.06], [-0.04, 0.31, S.zAxleR], 0.005, 'gun_metal', { lod: 0, seg: 4 });
    k.limb([-0.05, S.rR, S.zAxleR], [-0.03, S.rR, S.zAxleR], 0.038, 'metal_dark', { lod: 0, seg: 10 });
  }
}

// Kickstand (hinge joint on bike's left side +X; deployed at rest in 'abandoned' state)
function buildStand(k, c) {
  const { S, abandoned, chromeMat } = c;
  const [px, py, pz] = S.standPivot;
  const rest = abandoned ? 44 : 0;
  k.joint('stand', { pivot: [px, py, pz], axis: [-1, -0.35, 0], kind: 'hinge', min: 0, max: 52, rest }, () => {
    k.limb([px, py, pz], [px + 0.015, py - 0.015, pz - S.standLen], 0.011, chromeMat, { lod: 1, seg: 6, name: 'kickstand leg' });
    k.box([px + 0.02, py - 0.02, pz - S.standLen], [0.04, 0.014, 0.045], 'gun_black', { lod: 0 });
  });
}

// Dirt / rust / crash wear dressing
function buildStateDress(k, c) {
  const { v, S, dirty, wrecked, abandoned } = c;
  if (k.lod !== 0) return;

  if (dirty || abandoned) {
    const wMud = v === 'bicycle' ? 0.04 : 0.14;
    k.ball([0, 0.27, 0.04], wMud, 'soil', { lod: 0, squash: [1.1, 0.35, 1.5] });
    k.limb([0.08, S.rR - 0.04, S.zAxleR + 0.08], [0.08, S.rR + 0.04, S.zAxleR + 0.32], 0.022, 'soil', { lod: 0, seg: 5 });
    if (abandoned) {
      k.ball([0, 0.30, -0.22], v === 'bicycle' ? 0.035 : 0.09, 'rust', { lod: 0, squash: [0.9, 0.4, 1.4] });
    }
  }
  if (wrecked) {
    k.box([-0.08, 0.42, 0.18], [0.10, 0.08, 0.24], 'rust', { lod: 0, rotY: 14 });
    k.limb([-0.14, 0.28, -0.42], [-0.24, 0.22, -0.78], 0.022, 'rust', { lod: 0, seg: 5 });
  }
}

// Named anchors (identical across all 3 LODs)
function emitAnchors(k, c) {
  const { v } = c;
  const seat = {
    cruiser: [0, 0.67, -0.24],
    dirt: [0, 0.93, -0.14],
    street: [0, 0.79, -0.22],
    scooter: [0, 0.77, -0.30],
    bicycle: [0, 0.96, -0.22],
  }[v];
  const footL = {
    cruiser: [0.24, 0.30, 0.22],
    dirt: [0.20, 0.38, -0.06],
    street: [0.20, 0.36, -0.18],
    scooter: [0.14, 0.28, 0.14],
    bicycle: [0.11, 0.24, -0.16],
  }[v];
  const footR = {
    cruiser: [-0.24, 0.30, 0.22],
    dirt: [-0.20, 0.38, -0.06],
    street: [-0.20, 0.36, -0.18],
    scooter: [-0.14, 0.28, 0.14],
    bicycle: [-0.11, 0.38, 0.04],
  }[v];
  const tail = {
    cruiser: [0, 0.65, -1.10],
    dirt: [0, 0.89, -1.06],
    street: [0, 0.85, -1.00],
    scooter: [0, 0.58, -0.83],
    bicycle: [0, 0.87, -0.29],
  }[v];

  k.point('seat_driver', seat, [0, 0, 1]);
  k.point('foot_l', footL, [0, 0, 1]);
  k.point('foot_r', footR, [0, 0, 1]);
  k.point('light_tail', tail, [0, 0, -1], { kind: 'light', cone: 55 });

  if (v === 'cruiser') {
    k.point('seat_pillion', [0, 0.76, -0.56], [0, 0, 1]);
    k.point('rack', [0, 0.82, -0.86], [0, 1, 0]);
    k.point('exhaust', [-0.20, 0.28, -0.98], [0, 0, -1]);
  } else if (v === 'dirt') {
    k.point('exhaust', [-0.14, 0.74, -0.84], [0, 0, -1]);
  } else if (v === 'street') {
    k.point('exhaust', [-0.20, 0.42, -0.80], [0, 0.1, -1]);
  } else if (v === 'scooter') {
    k.point('exhaust', [-0.20, 0.24, -0.74], [0, 0, -1]);
  }
}
