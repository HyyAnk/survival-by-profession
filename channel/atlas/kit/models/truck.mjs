// Ground vehicle (kit v2, docs/item-models.md): heavy truck family (box, flatbed, tow, army, bucket, semi).
// Frame: ground vehicle_large — y = 0 at tyre bottoms, centred on X and Z, nose faces +Z, +X = right seen from front (-X = FL/driver, +X = FR).
export const meta = {
  id: 'truck',
  kit: 2,
  group: 'vehicle_large',
  title: 'Truck family (cab + body)',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['box', 'flatbed', 'tow', 'army', 'bucket', 'semi'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt', 'abandoned'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'box', state: 'clean', lights_on: false, seed: 1 },
  anchors: [
    'seat_driver', 'seat_front', 'enter_fl', 'enter_fr',
    'cargo', 'enter_back',
    'light_head_l', 'light_head_r', 'light_tail_l', 'light_tail_r', 'exhaust',
  ],
  samples: [
    { name: 'box truck, clean', variant: 'box', state: 'clean', lights_on: true, seed: 1 },
    { name: 'flatbed ramp truck', variant: 'flatbed', state: 'clean', lights_on: true, seed: 2 },
    { name: 'tow recovery truck', variant: 'tow', state: 'clean', lights_on: true, seed: 3 },
    { name: 'army cargo truck', variant: 'army', state: 'clean', seed: 4 },
    { name: 'bucket line truck', variant: 'bucket', state: 'clean', lights_on: true, seed: 5 },
    { name: 'semi tractor-trailer', variant: 'semi', state: 'clean', lights_on: true, seed: 6 },
    { name: 'wrecked box truck', variant: 'box', state: 'wrecked', seed: 7 },
    { name: 'burnt army truck', variant: 'army', state: 'burnt', seed: 8 },
  ],
};

const SPECS = {
  box: {
    W: 2.50, W_cab: 2.34, H: 3.60, L: 8.00, rWheel: 0.50, tireW: 0.30, dualRear: true,
    yFloor: 0.90, yBedFloor: 1.08, yBelt: 1.76, yCabRoof: 2.76, yTop: 3.60,
    zNose: 3.96, zCabF: 2.82, zWindTop: 2.50, zDoorSplit: 1.68, zCabR: 1.48,
    zBodyF: 1.38, zBodyR: -3.96, zAxleF: 3.18, zAxleR: -2.15,
  },
  flatbed: {
    W: 2.50, W_cab: 2.34, H: 2.80, L: 8.50, rWheel: 0.50, tireW: 0.30, dualRear: true,
    yFloor: 0.90, yBedFloor: 1.08, yBelt: 1.76, yCabRoof: 2.76, yTop: 2.80,
    zNose: 4.20, zCabF: 3.06, zWindTop: 2.74, zDoorSplit: 1.92, zCabR: 1.72,
    zBodyF: 1.62, zBodyR: -4.20, zAxleF: 3.42, zAxleR: -2.25,
  },
  tow: {
    W: 2.48, W_cab: 2.34, H: 3.00, L: 7.00, rWheel: 0.50, tireW: 0.30, dualRear: true,
    yFloor: 0.90, yBedFloor: 1.08, yBelt: 1.76, yCabRoof: 2.76, yTop: 3.00,
    zNose: 3.46, zCabF: 2.32, zWindTop: 2.00, zDoorSplit: 1.18, zCabR: 0.98,
    zBodyF: 0.88, zBodyR: -3.44, zAxleF: 2.68, zAxleR: -1.85,
  },
  army: {
    W: 2.50, W_cab: 2.36, H: 3.20, L: 8.00, rWheel: 0.55, tireW: 0.34, dualRear: false,
    yFloor: 1.04, yBedFloor: 1.24, yBelt: 1.90, yCabRoof: 2.86, yTop: 3.20,
    zNose: 3.96, zCabF: 2.80, zWindTop: 2.48, zDoorSplit: 1.68, zCabR: 1.48,
    zBodyF: 1.38, zBodyR: -3.96, zAxleF: 3.15, zAxleR: -1.85, zAxleR2: -3.05,
  },
  bucket: {
    W: 2.48, W_cab: 2.34, H: 3.50, L: 8.50, rWheel: 0.50, tireW: 0.30, dualRear: true,
    yFloor: 0.90, yBedFloor: 1.08, yBelt: 1.76, yCabRoof: 2.76, yTop: 3.50,
    zNose: 4.20, zCabF: 3.06, zWindTop: 2.74, zDoorSplit: 1.92, zCabR: 1.72,
    zBodyF: 1.62, zBodyR: -4.16, zAxleF: 3.42, zAxleR: -2.15,
  },
  semi: {
    W: 2.55, W_cab: 2.42, H: 4.00, L: 16.50, rWheel: 0.52, tireW: 0.31, dualRear: true,
    yFloor: 0.96, yBedFloor: 1.34, yBelt: 1.84, yCabRoof: 2.92, yTop: 4.00,
    zNose: 8.20, zCabF: 6.96, zWindTop: 6.62, zDoorSplit: 5.90, zCabR: 4.78,
    zBodyF: 4.10, zBodyR: -8.22, zAxleF: 7.36, zAxleR: 3.60, zAxleR2: 2.40,
    zTrailerAxle1: -6.05, zTrailerAxle2: -7.25, sleeper: true,
  },
};

export function build(k, p) {
  const v = SPECS[p.variant] ? p.variant : 'box';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const burnt = st === 'burnt', wrecked = st === 'wrecked', dirty = st === 'dirty', abandoned = st === 'abandoned';
  const seg = [12, 8, 5][k.lod];

  // Seeded paint choices outside LOD checks
  const cabPick = {
    box: k.pick(['plastic_white', 'car_3', 'car_2', 'car_7', 'car_1'], 'cab paint'),
    flatbed: k.pick(['car_3', 'car_2', 'car_1', 'plastic_yellow', 'car_4'], 'cab paint'),
    tow: k.pick(['plastic_red', 'plastic_yellow', 'car_2', 'plastic_orange', 'plastic_white'], 'cab paint'),
    army: k.pick(['olive', 'tan'], 'cab paint'),
    bucket: k.pick(['plastic_white', 'plastic_yellow', 'plastic_orange', 'car_3'], 'cab paint'),
    semi: k.pick(['car_1', 'car_2', 'car_3', 'car_4', 'car_8', 'car_11'], 'cab paint'),
  }[v];
  const boxPick = k.pick(['plastic_white', 'car_3', 'car_10', 'car_7'], 'box paint');
  const tarpPick = cabPick === 'tan' ? 'tan' : 'olive';

  const paint = burnt ? 'soot' : cabPick;
  const bodyPaint = burnt ? 'soot' : v === 'army' ? cabPick : v === 'box' || v === 'semi' ? boxPick : cabPick;
  const tarpMat = burnt ? 'soot' : 'olive';
  const trim = burnt ? 'soot' : v === 'army' ? 'gun_black' : 'metal_dark';
  const chromeMat = burnt ? 'soot' : v === 'army' ? 'metal_dark' : 'chrome';
  const chassisMat = burnt ? 'soot' : 'gun_black';
  const glassMat = burnt ? null : dirty ? 'glass_dark' : 'glass_clear';
  const headMat = burnt ? 'soot' : (p.lights_on && !wrecked && !abandoned) ? 'lamp_glow' : 'lens';
  const tailMat = burnt ? 'soot' : (p.lights_on && !wrecked && !abandoned) ? 'tail' : 'plastic_red';
  const beaconMat = burnt ? 'soot' : (p.lights_on && !wrecked && !abandoned) ? 'light_amber' : 'plastic_orange';
  const bumperMat = burnt ? 'soot' : v === 'army' ? 'gun_black' : v === 'semi' ? 'chrome' : 'metal_dark';
  const seatMat = burnt ? 'soot' : v === 'army' ? 'olive' : 'gun_black';

  // Burnt: tyres burned off -> bare rims (0.62 * rWheel) sit at y = 0, chassis drops cleanly onto rims
  const rRim = S.rWheel * 0.62;
  const dropY = burnt ? -(S.rWheel - rRim) : 0;
  const flatFL = wrecked || abandoned;

  const ctx = {
    v, S, st, burnt, wrecked, dirty, abandoned, seg,
    paint, bodyPaint, tarpMat, trim, chromeMat, chassisMat, glassMat, headMat, tailMat, beaconMat, bumperMat, seatMat,
    dropY, flatFL,
    lightsOn: !!p.lights_on && !burnt && !wrecked && !abandoned,
  };

  buildChassis(k, ctx);
  buildCab(k, ctx);
  buildDoors(k, ctx);
  buildWheels(k, ctx);

  // Variant-specific swappable bodies & variant joints
  if (v === 'box') buildBoxBody(k, ctx);
  else if (v === 'flatbed') buildFlatbedBody(k, ctx);
  else if (v === 'tow') buildTowBody(k, ctx);
  else if (v === 'army') buildArmyBody(k, ctx);
  else if (v === 'bucket') buildBucketBody(k, ctx);
  else if (v === 'semi') buildSemiBody(k, ctx);

  buildStateDress(k, ctx);
  emitAnchors(k, ctx);
}

// Helper: draw box with explicit LOD2 outer faces and LOD1 remaining faces (prevents coplanar overlap)
function wallBox(k, at, size, mat, lod2Faces, lod1Faces, name) {
  k.box(at, size, mat, { lod: 2, faces: lod2Faces, name });
  k.box(at, size, mat, { lod: 1, faces: lod1Faces });
}

// 1. Heavy ladder chassis rails, axles, fuel tanks, exhaust stack, front bumper & mudflaps
function buildChassis(k, c) {
  const { v, S, burnt, chassisMat, chromeMat, bumperMat, dropY, seg } = c;
  const railTop = S.yFloor + 0.04 + dropY;
  const railH = 0.24;
  const railY = Math.max(0.24, railTop - railH);
  const chassisZ0 = v === 'semi' ? S.zAxleR2 - 0.55 : S.zBodyR + 0.10;
  const chassisZ1 = S.zNose - 0.12;
  const chassisW = S.W_cab - 0.88;

  // LOD2 chassis spine connecting cab & body
  k.box([0, railY + 0.04, (chassisZ1 + chassisZ0) / 2], [chassisW * 0.72, railH - 0.06, chassisZ1 - chassisZ0], chassisMat, {
    lod: 2,
    faces: ['+y', '+z', '-z'],
    name: 'chassis spine',
  });

  // Heavy twin C-channel frame rails (lod 1)
  for (const sx of [-1, 1]) {
    k.box([sx * (chassisW * 0.42), railY, (chassisZ1 + chassisZ0) / 2], [0.11, railH, chassisZ1 - chassisZ0], chassisMat, { lod: 1 });
  }

  // Front & rear axle assemblies + differential + driveshaft (lod 0)
  if (k.lod === 0) {
    const axleZs = [S.zAxleF, S.zAxleR];
    if (S.zAxleR2 !== undefined) axleZs.push(S.zAxleR2);
    if (S.zTrailerAxle1 !== undefined) axleZs.push(S.zTrailerAxle1, S.zTrailerAxle2);
    const yr = S.rWheel + dropY;
    for (const az of axleZs) {
      k.limb([-S.W_cab / 2 + 0.28, yr, az], [S.W_cab / 2 - 0.28, yr, az], 0.055, chassisMat, { lod: 0, seg: 6 });
      k.ball([0, yr, az], 0.12, chassisMat, { lod: 0, squash: [1.1, 1, 1.2] });
    }
    k.limb([0, yr, S.zAxleR], [0, yr + 0.06, S.zCabF - 0.2], 0.045, chassisMat, { lod: 0, seg: 6 });
  }

  // Twin cylindrical saddle fuel tanks & cab entry steps below doors (lod 1)
  const tankZ0 = S.zCabR + 0.08, tankZ1 = S.zCabF - 0.22;
  const tankY = Math.max(0.28, railY - 0.02);
  for (const sx of [-1, 1]) {
    const xT = sx * (S.W_cab / 2 - 0.22);
    k.limb([xT, tankY, tankZ0], [xT, tankY, tankZ1], 0.22, burnt ? 'soot' : v === 'army' ? 'olive' : 'metal', { lod: 1, seg: Math.min(seg, 10), name: 'fuel tank' });
    if (k.lod === 0) {
      for (const zs of [tankZ0 + 0.18, tankZ1 - 0.18]) {
        k.limb([xT, tankY, zs], [xT, tankY, zs + 0.04], 0.23, chassisMat, { lod: 0, seg: 8 });
      }
    }
    // Two-tier entry steps under cab door
    const stepX = sx * (S.W_cab / 2 - 0.05);
    const stepZ = (S.zCabF + S.zDoorSplit) / 2;
    k.box([stepX, Math.max(0.24, tankY - 0.10), stepZ], [0.18, 0.04, 0.66], burnt ? 'soot' : 'metal', { lod: 1 });
    k.box([stepX, S.yFloor - 0.14 + dropY, stepZ], [0.16, 0.04, 0.68], burnt ? 'soot' : 'metal', { lod: 1 });
  }

  // Vertical exhaust stack(s) behind cab (lod 1 / lod 0)
  const exSide = v === 'semi' ? [-1, 1] : [1];
  const exTopY = S.yCabRoof + (v === 'semi' ? 0.85 : 0.14) + dropY;
  const exZ = S.zCabR + 0.08;
  for (const sx of exSide) {
    const exX = sx * (S.W_cab / 2 - 0.08);
    k.limb([exX, railY + 0.15, exZ], [exX, exTopY, exZ], 0.055, chromeMat, { lod: 1, seg: Math.min(seg, 8), name: 'exhaust stack' });
    k.limb([exX, exTopY, exZ], [exX, exTopY + 0.10, exZ - 0.10], 0.052, chromeMat, { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.limb([exX, S.yBelt + dropY, exZ], [exX, exTopY - 0.12, exZ], 0.072, burnt ? 'soot' : 'metal', { lod: 0, seg: 8 });
    }
  }

  // Front heavy truck bumper (skewed if wrecked)
  const yBump = Math.max(0.28, railY - 0.10);
  const bumpSkew = c.wrecked ? 7 : 0;
  k.box([0, yBump, S.zNose + 0.02], [S.W_cab + 0.04, 0.28, 0.18], bumperMat, { lod: 1, rotY: bumpSkew, name: 'front bumper' });

  // Heavy military brush guard on 'army', or chrome bullbar detail on 'semi' (lod 1)
  if (v === 'army') {
    const gMat = burnt ? 'soot' : 'gun_black';
    for (const sx of [-1, 1]) {
      k.limb([sx * (S.W_cab / 2 - 0.24), yBump + 0.26, S.zNose + 0.08], [sx * (S.W_cab / 2 - 0.24), S.yBelt - 0.18 + dropY, S.zNose + 0.08], 0.024, gMat, { lod: 1, seg: 6 });
    }
    k.limb([-S.W_cab / 2 + 0.24, S.yBelt - 0.20 + dropY, S.zNose + 0.08], [S.W_cab / 2 - 0.24, S.yBelt - 0.20 + dropY, S.zNose + 0.08], 0.024, gMat, { lod: 1, seg: 6 });
    k.limb([-S.W_cab / 2 + 0.24, yBump + 0.44, S.zNose + 0.08], [S.W_cab / 2 - 0.24, yBump + 0.44, S.zNose + 0.08], 0.020, gMat, { lod: 1, seg: 6 });
  }
}

// 2. Shared heavy truck cab (hood profile, grille, headlights, fenders, windshield, cab roof, interior)
function buildCab(k, c) {
  const { v, S, paint, trim, chromeMat, chassisMat, glassMat, headMat, seatMat, beaconMat, burnt, wrecked, dropY, seg } = c;
  const cabW = S.W_cab - 0.12;
  const yFlr = S.yFloor + 0.04 + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yCabRoof + dropY;
  const yNoseTop = yBelt - 0.18;

  // Front engine nose core (lod 2)
  const noseLen = S.zNose - S.zCabF;
  const noseMidZ = (S.zNose + S.zCabF) / 2;
  k.box([0, yFlr + 0.02, noseMidZ], [cabW - 0.22, yNoseTop - yFlr - 0.06, noseLen], paint, {
    lod: 2,
    faces: ['+z', '+x', '-x'],
    name: 'engine nose',
  });

  // Sloped hood profile (lod 2; buckled slightly upward at front when wrecked)
  const hoodTilt = wrecked ? 0.14 : 0;
  k.profile([0, 0, 0], [
    [S.zCabF - 0.02, yNoseTop - 0.06],
    [S.zNose - 0.04, yNoseTop - 0.06 + hoodTilt],
    [S.zNose - 0.10, yNoseTop + 0.02 + hoodTilt],
    [S.zCabF - 0.02, yBelt + 0.02],
  ], cabW - 0.24, paint, { lod: 2, rotY: -90, name: 'hood' });

  // Sculpted hood crown bulge (lod 1)
  k.profile([0, 0, 0], [
    [S.zCabF - 0.04, yNoseTop],
    [S.zNose - 0.12, yNoseTop + hoodTilt],
    [S.zNose - 0.22, yNoseTop + 0.07 + hoodTilt],
    [S.zCabF - 0.06, yBelt + 0.07],
  ], cabW * 0.56, paint, { lod: 1, rotY: -90, name: 'hood crown' });

  // Front fenders + wheel-arch cutouts + smooth brow flares (lod 1)
  const rArch = S.rWheel + 0.14;
  const zArchF = S.zAxleF + rArch, zArchR = S.zAxleF - rArch;
  const yFendLow = yFlr - 0.10;
  const yHoodAt = (z) => yBelt + ((S.zCabF - z) / (S.zCabF - S.zNose)) * (yNoseTop - yBelt);
  for (const sx of [-1, 1]) {
    const xF = sx * (S.W_cab / 2 - 0.08);
    // Inner wheelhouse liner
    k.box([sx * (S.W_cab / 2 - 0.30), S.rWheel + 0.06 + dropY, S.zAxleF], [0.28, yBelt - S.rWheel - 0.16, rArch * 1.65], chassisMat, { lod: 1 });
    if (zArchR - S.zCabF > 0.06) {
      k.profile([xF, 0, 0], [
        [S.zCabF, yFendLow],
        [zArchR, yFendLow],
        [zArchR, yHoodAt(zArchR)],
        [S.zCabF, yHoodAt(S.zCabF)],
      ], 0.15, paint, { lod: 1, rotY: -90 });
    }
    if (S.zNose - zArchF > 0.06) {
      k.profile([xF, 0, 0], [
        [zArchF, yFendLow + 0.02],
        [S.zNose - 0.04, yFendLow + 0.04],
        [S.zNose - 0.04, yHoodAt(S.zNose - 0.04)],
        [zArchF, yHoodAt(zArchF)],
      ], 0.15, paint, { lod: 1, rotY: -90 });
    }
    // 4-segment smooth fender arch brow (body paint so fenders look unified, with subtle flare edge)
    const archY = S.rWheel + dropY;
    const angles = [Math.PI, 0.75 * Math.PI, 0.5 * Math.PI, 0.25 * Math.PI, 0];
    const topZ = [zArchR, S.zAxleF - rArch * 0.45, S.zAxleF, S.zAxleF + rArch * 0.45, zArchF];
    for (let i = 0; i < 4; i++) {
      const a0 = angles[i], a1 = angles[i + 1];
      k.profile([xF, 0, 0], [
        [S.zAxleF + Math.cos(a0) * rArch, archY + Math.sin(a0) * rArch],
        [S.zAxleF + Math.cos(a1) * rArch, archY + Math.sin(a1) * rArch],
        [topZ[i + 1], yHoodAt(topZ[i + 1])],
        [topZ[i], yHoodAt(topZ[i])],
      ], 0.16, paint, { lod: 1, rotY: -90 });
    }

    // Headlight pod on fender front
    const xHL = sx * (S.W_cab / 2 - 0.28);
    const yHL = yNoseTop - 0.34;
    k.box([xHL, yHL, S.zNose - 0.04], [0.32, 0.20, 0.05], chromeMat, { lod: 1 });
    k.box([xHL, yHL + 0.02, S.zNose - 0.005], [0.26, 0.14, 0.04], wrecked && sx === -1 ? 'gun_black' : headMat, { lod: 1, skip: ['-z'] });
    if (k.lod === 0 && !burnt) {
      k.box([sx * (S.W_cab / 2 - 0.10), yHL + 0.02, S.zNose - 0.03], [0.05, 0.14, 0.05], 'light_amber', { lod: 0 });
    }
  }

  // Front radiator grille (lod 1 / lod 0)
  const gW = cabW - 0.88, gH = yNoseTop - yFlr - 0.14, gY = yFlr + 0.06;
  k.box([0, gY, S.zNose - 0.010], [gW, gH, 0.04], chassisMat, { lod: 1, skip: ['-z'], name: 'grille backing' });
  if (k.lod === 0) {
    k.box([0, gY + gH - 0.02, S.zNose + 0.025], [gW + 0.06, 0.04, 0.026], chromeMat, { lod: 0, skip: ['-z'] });
    k.box([0, gY - 0.02, S.zNose + 0.025], [gW + 0.06, 0.04, 0.026], chromeMat, { lod: 0, skip: ['-z'] });
    for (let i = 0; i < 4; i++) {
      k.box([0, gY + 0.08 + i * (gH / 4.8), S.zNose + 0.025], [gW - 0.06, 0.026, 0.026], chromeMat, { lod: 0, skip: ['-z'] });
    }
  }

  // Sloped windshield (lod 2; shattered on wrecked; open A-pillar bridge on burnt)
  if (!burnt) {
    if (wrecked) {
      k.profile([-0.46, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zWindTop + 0.03, yTop - 0.05],
        [S.zWindTop - 0.01, yTop - 0.05],
      ], (cabW - 0.16) * 0.46, 'glass_dark', { lod: 2, rotY: -90, name: 'shattered windshield' });
      k.profile([0.52, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zCabF - 0.18, yBelt + 0.30],
      ], 0.38, 'glass_dark', { lod: 0, rotY: -90 });
    } else {
      k.profile([0, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zWindTop + 0.03, yTop - 0.05],
        [S.zWindTop - 0.01, yTop - 0.05],
      ], cabW - 0.16, glassMat, { lod: 2, rotY: -90, name: 'windshield' });
    }
  } else {
    k.limb([-cabW / 2 + 0.08, yBelt, S.zCabF], [-cabW / 2 + 0.08, yTop - 0.04, S.zWindTop], 0.04, paint, { lod: 2, seg: 4, caps: false });
  }

  // Cab roof (lod 2) + crowned cap (lod 1)
  const roofLen = S.zWindTop - S.zCabR;
  const roofZ = (S.zWindTop + S.zCabR) / 2;
  k.box([0, yTop - 0.08, roofZ], [cabW - 0.12, 0.08, roofLen], paint, { lod: 2, skip: ['-y'], name: 'cab roof' });
  k.profile([0, 0, 0], [
    [S.zCabR + 0.04, yTop - 0.02],
    [S.zWindTop - 0.04, yTop - 0.02],
    [S.zWindTop - 0.16, yTop + 0.04],
    [S.zCabR + 0.12, yTop + 0.04],
  ], cabW - 0.28, paint, { lod: 1, rotY: -90, name: 'cab roof crown' });

  // Semi roof aero wind deflector (lod 2 silhouette on semi)
  if (S.sleeper) {
    k.profile([0, 0, 0], [
      [S.zCabR + 0.06, yTop + 0.02],
      [S.zWindTop - 0.12, yTop + 0.02],
      [S.zCabR + 0.06, yTop + 0.96],
      [S.zCabR + 0.28, yTop + 0.96],
    ], cabW - 0.24, paint, { lod: 2, rotY: -90, name: 'aero fairing' });
  }

  // Roof amber marker lights + emergency lightbar (tow / bucket)
  if (v === 'tow') {
    k.box([0, yTop + 0.05, S.zWindTop - 0.36], [1.28, 0.05, 0.28], trim, { lod: 1 });
    k.box([0, yTop + 0.10, S.zWindTop - 0.36], [1.24, 0.13, 0.24], beaconMat, { lod: 1, name: 'tow lightbar' });
  } else if (v === 'bucket') {
    k.cyl([0, yTop + 0.05, S.zWindTop - 0.24], 0.11, 0.05, trim, { lod: 1, seg: 8 });
    k.cyl([0, yTop + 0.10, S.zWindTop - 0.24], 0.095, 0.14, beaconMat, { lod: 1, seg: 8, name: 'bucket beacon' });
  } else if (k.lod === 0 && !burnt) {
    for (const xm of [-0.62, -0.31, 0, 0.31, 0.62]) {
      k.box([xm, yTop + 0.042, S.zWindTop - 0.10], [0.09, 0.036, 0.06], 'light_amber', { lod: 0 });
    }
  }

  // Cab rear bulkhead + rear corner panels / sleeper cab sides (lod 2 / lod 1)
  const backWallT = 0.09;
  k.box([0, yFlr, S.zCabR + backWallT / 2], [cabW - 0.14, yBelt - yFlr, backWallT], paint, {
    lod: 2,
    faces: ['+z', '-z'],
    name: 'cab rear wall',
  });
  k.box([0, yBelt, S.zCabR + backWallT / 2], [cabW - 0.14, yTop - yBelt - 0.09, backWallT], paint, {
    lod: 1,
    faces: ['+z', '-z'],
  });
  // Rear corner / sleeper cab side walls behind door split
  const sideBackLen = S.zDoorSplit - S.zCabR;
  const sideBackZ = (S.zDoorSplit + S.zCabR) / 2;
  if (sideBackLen > 0.05) {
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W_cab / 2 - 0.06), yFlr, sideBackZ], [0.10, yTop - yFlr - 0.06, sideBackLen], paint, {
        lod: 2,
        faces: ['+x', '-x', '+y'],
        name: S.sleeper ? 'sleeper side' : 'cab corner',
      });
      if (S.sleeper && !burnt && glassMat) {
        k.box([sx * (S.W_cab / 2 - 0.01), yBelt + 0.10, sideBackZ - 0.10], [0.024, 0.42, 0.56], glassMat, { lod: 1 });
      }
    }
  }

  // Cab A-pillars, sun visor, wiper blades, firewall & cab floor (lod 1 / lod 0)
  for (const sx of [-1, 1]) {
    const xP = sx * (cabW / 2 - 0.05);
    k.limb([xP, yBelt, S.zCabF], [xP, yTop - 0.04, S.zWindTop], 0.046, paint, { lod: 1, seg: 6 });
  }
  k.box([0, yFlr - 0.04, (S.zCabF + S.zCabR) / 2], [cabW - 0.14, 0.06, S.zCabF - S.zCabR - 0.18], chassisMat, { lod: 1, skip: ['-y'] });
  k.box([0, yFlr, S.zCabF - 0.045], [cabW - 0.16, yBelt - yFlr - 0.04, 0.09], chassisMat, { lod: 1 });

  if (k.lod === 0 && !burnt) {
    // External cab sunvisor brow & wipers
    k.profile([0, 0, 0], [
      [S.zWindTop + 0.02, yTop - 0.12],
      [S.zWindTop + 0.22, yTop - 0.16],
      [S.zWindTop + 0.22, yTop - 0.08],
      [S.zWindTop + 0.02, yTop - 0.04],
    ], cabW - 0.14, v === 'semi' ? chromeMat : paint, { lod: 0, rotY: -90 });
    k.box([0, yBelt - 0.01, S.zCabF + 0.01], [cabW - 0.22, 0.03, 0.08], 'gun_black', { lod: 0 });
    k.limb([-0.68, yBelt + 0.02, S.zCabF + 0.03], [-0.08, yBelt + 0.12, S.zCabF - 0.01], 0.014, 'plastic_black', { lod: 0, seg: 4 });
    k.limb([0.08, yBelt + 0.02, S.zCabF + 0.03], [0.68, yBelt + 0.12, S.zCabF - 0.01], 0.014, 'plastic_black', { lod: 0, seg: 4 });
  }

  // Cab interior: seats, dash, tall steering wheel & gearshift (lod 1 / lod 0)
  const zSeat = S.zDoorSplit + 0.34;
  const ySeat = yFlr + 0.24;
  for (const sx of [-1, 1]) {
    const seatX = sx * 0.56;
    k.box([seatX, yFlr + 0.06, zSeat + 0.08], [0.54, 0.18, 0.50], seatMat, { lod: 1 });
    k.profile([seatX, 0, 0], [[zSeat - 0.15, ySeat], [zSeat - 0.04, ySeat], [zSeat - 0.13, ySeat + 0.68], [zSeat - 0.24, ySeat + 0.68]], 0.50, seatMat, { lod: 1, rotY: -90 });
    if (k.lod === 0 && !burnt) {
      k.box([seatX, ySeat + 0.70, zSeat - 0.19], [0.24, 0.16, 0.10], seatMat, { lod: 0 });
    }
  }
  const zDash = S.zCabF - 0.20;
  k.box([0, yBelt - 0.30, zDash], [cabW - 0.28, 0.28, 0.34], burnt ? 'soot' : 'plastic_black', { lod: 1, name: 'dashboard' });
  const swZ = zDash - 0.28, swY = yBelt - 0.04, swR = 0.21;
  k.limb([-0.56, yBelt - 0.24, zDash - 0.04], [-0.56, swY, swZ], 0.030, 'gun_black', { lod: 1, seg: 6 });
  const swSegs = k.lod === 0 ? 10 : 6;
  for (let i = 0; i < swSegs; i++) {
    const a0 = (i / swSegs) * Math.PI * 2, a1 = ((i + 1) / swSegs) * Math.PI * 2;
    k.limb(
      [-0.56 + Math.cos(a0) * swR, swY + Math.sin(a0) * swR * 0.75, swZ - Math.sin(a0) * swR * 0.66],
      [-0.56 + Math.cos(a1) * swR, swY + Math.sin(a1) * swR * 0.75, swZ - Math.sin(a1) * swR * 0.66],
      0.018, 'gun_black', { lod: 1, seg: 5 }
    );
  }
  if (k.lod === 0) {
    k.limb([-0.04, yFlr + 0.04, zSeat + 0.18], [-0.04, yFlr + 0.64, zSeat + 0.26], 0.016, 'metal_dark', { lod: 0, seg: 5 });
    k.ball([-0.04, yFlr + 0.66, zSeat + 0.26], 0.032, 'gun_black', { lod: 0 });
  }
}

// 3. Cab doors (hinged at front edge zCabF, swinging outward 0..70 deg) + West-Coast wing mirrors
function buildDoors(k, c) {
  const { S, paint, trim, chromeMat, glassMat, burnt, abandoned, dropY } = c;
  const yFlr = S.yFloor + 0.04 + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yCabRoof + dropY;
  const doorLen = S.zCabF - S.zDoorSplit - 0.04;
  const doorZ = (S.zCabF + S.zDoorSplit) / 2;

  for (const [name, sx, axis] of [
    ['door_fl', -1, [0, 1, 0]],
    ['door_fr', 1, [0, -1, 0]],
  ]) {
    const xDoor = sx * (S.W_cab / 2 - 0.05);
    const pivot = [sx * (S.W_cab / 2 - 0.02), yFlr, S.zCabF - 0.03];
    const rest = name === 'door_fl' && abandoned ? 34 : name === 'door_fr' && abandoned ? 10 : name === 'door_fl' && c.wrecked ? 14 : 0;

    k.joint(name, { pivot, axis, kind: 'hinge', min: 0, max: 70, rest }, () => {
      // Lower door shell (lod 2)
      k.box([xDoor, yFlr, doorZ], [0.09, yBelt - yFlr, doorLen], paint, { lod: 2, faces: ['+x', '-x', '+y'], name });
      k.box([xDoor, yFlr, doorZ], [0.07, yBelt - yFlr - 0.02, doorLen], paint, { lod: 1, faces: ['+z', '-z'] });

      // Window frame A-post, B-post, top rail & sloped door glass (lod 1)
      k.limb([xDoor, yBelt, S.zCabF - 0.04], [xDoor, yTop - 0.05, S.zWindTop], 0.030, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yBelt, S.zDoorSplit + 0.04], [xDoor, yTop - 0.05, S.zDoorSplit + 0.04], 0.032, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yTop - 0.05, S.zDoorSplit + 0.04], [xDoor, yTop - 0.05, S.zWindTop], 0.028, paint, { lod: 1, seg: 5 });
      if (!burnt && glassMat) {
        k.profile([sx * (S.W_cab / 2 - 0.055), 0, 0], [
          [S.zDoorSplit + 0.05, yBelt + 0.01],
          [S.zCabF - 0.06, yBelt + 0.01],
          [S.zWindTop - 0.01, yTop - 0.07],
          [S.zDoorSplit + 0.05, yTop - 0.07],
        ], 0.024, glassMat, { lod: 1, rotY: -90, name: 'door glass' });
      }

      // West-Coast heavy truck mirror bracket & tall housing (lod 1)
      const xMir = sx * (S.W_cab / 2 + 0.09);
      k.limb([xDoor, yTop - 0.14, S.zCabF - 0.14], [xMir, yTop - 0.14, S.zCabF - 0.18], 0.016, chromeMat, { lod: 1, seg: 5 });
      k.limb([xDoor, yBelt + 0.02, S.zCabF - 0.14], [xMir, yBelt + 0.02, S.zCabF - 0.18], 0.016, chromeMat, { lod: 1, seg: 5 });
      k.box([xMir, yBelt + 0.12, S.zCabF - 0.21], [0.08, 0.36, 0.12], chromeMat, { lod: 1, name: 'truck mirror' });

      // Door handle & grab bar (lod 0)
      if (k.lod === 0) {
        k.box([sx * (S.W_cab / 2 + 0.008), yBelt - 0.18, S.zDoorSplit + 0.18], [0.03, 0.045, 0.18], trim, { lod: 0 });
        k.limb([sx * (S.W_cab / 2 + 0.02), yFlr + 0.20, S.zDoorSplit + 0.08], [sx * (S.W_cab / 2 + 0.02), yBelt - 0.08, S.zDoorSplit + 0.08], 0.015, chromeMat, { lod: 0, seg: 5 });
      }
    });
  }
}

// 4. Wheels & steering (steer_fl / steer_fr wrap wheel_fl / wheel_fr; wheel_rl / wheel_rr on primary rear axle)
function buildWheels(k, c) {
  const { v, S, burnt, flatFL, seg, chromeMat } = c;
  const tireW = S.tireW;

  const drawSingleWheel = (name, x, z, isFlat, isDual, isRear, lodLevel) => {
    const rOuter = burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.10 : S.rWheel;
    const yC = rOuter;
    const totalW = isDual && !burnt ? tireW * 1.95 : burnt ? tireW * 0.72 : tireW;
    const xIn = x > 0 ? x - totalW * 0.65 : x + totalW * 0.65;
    const xOut = x > 0 ? x + totalW * 0.35 : x - totalW * 0.35;
    const hubMat = burnt ? 'soot' : v === 'army' ? 'olive' : chromeMat;

    const emitGeo = () => {
      k.limb([xIn, yC, z], [xOut, yC, z], rOuter, burnt ? 'soot' : 'tire', { lod: lodLevel, seg, name });
      if (!burnt) {
        const xRim = x > 0 ? xOut + 0.014 : xOut - 0.014;
        k.limb([xIn, yC, z], [xRim, yC, z], rOuter * 0.52, hubMat, { lod: 1, seg: Math.min(seg, 10) });
      }
      if (k.lod === 0) {
        const xCap = x > 0 ? xOut + 0.036 : xOut - 0.036;
        k.limb([xOut, yC, z], [xCap, yC, z], rOuter * 0.24, burnt ? 'rust' : 'metal_dark', { lod: 0, seg: 8 });
        if (!burnt && (v === 'army' || !isRear)) {
          const nLugs = v === 'army' ? 12 : 10;
          for (let i = 0; i < nLugs; i++) {
            const a = (i / nLugs) * Math.PI * 2;
            const ly = yC + Math.sin(a) * (rOuter - 0.012);
            const lz = z + Math.cos(a) * (rOuter - 0.012);
            k.limb([xIn + (x > 0 ? 0.03 : -0.03), ly, lz], [xOut - (x > 0 ? 0.03 : -0.03), ly, lz], 0.020, 'tire', { lod: 0, seg: 4 });
          }
        }
      }
    };

    if (name) {
      k.joint(name, { pivot: [x, yC, z], axis: [1, 0, 0], kind: 'spin' }, emitGeo);
    } else {
      emitGeo();
    }
  };

  const xFront = S.W_cab / 2 - tireW / 2 - 0.04;
  for (const [steerName, wheelName, sx, isFlat] of [
    ['steer_fl', 'wheel_fl', -1, flatFL],
    ['steer_fr', 'wheel_fr', 1, false],
  ]) {
    const x = sx * xFront;
    const rPivot = burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.10 : S.rWheel;
    k.joint(steerName, { pivot: [x, rPivot, S.zAxleF], axis: [0, 1, 0], kind: 'hinge', min: -35, max: 35, rest: 0 }, () => {
      drawSingleWheel(wheelName, x, S.zAxleF, isFlat, false, false, 2);
    });
  }

  // Rear drive axle (wrapped in wheel_rl / wheel_rr)
  const xRear = S.W / 2 - (S.dualRear ? tireW * 0.72 : tireW * 0.52) - 0.04;
  drawSingleWheel('wheel_rl', -xRear, S.zAxleR, false, S.dualRear, true, 2);
  drawSingleWheel('wheel_rr', xRear, S.zAxleR, false, S.dualRear, true, 2);

  // Additional tandem axles on army (6x6) and semi (tractor tandem + trailer tandem)
  if (S.zAxleR2 !== undefined) {
    drawSingleWheel(null, -xRear, S.zAxleR2, false, S.dualRear, true, 1);
    drawSingleWheel(null, xRear, S.zAxleR2, false, S.dualRear, true, 1);
  }
  if (S.zTrailerAxle1 !== undefined) {
    for (const tz of [S.zTrailerAxle1, S.zTrailerAxle2]) {
      drawSingleWheel(null, -xRear, tz, false, true, true, 2);
      drawSingleWheel(null, xRear, tz, false, true, true, 2);
    }
  }
}

// 5A. Variant: BOX TRUCK (insulated ribbed cargo box + sliding roller rear_door + rear step bumper)
function buildBoxBody(k, c) {
  const { S, bodyPaint, trim, tailMat, burnt, dropY } = c;
  const yFlr = S.yBedFloor + dropY;
  const yRoof = S.yTop + dropY;
  const boxH = yRoof - yFlr;
  const boxL = S.zBodyF - S.zBodyR;
  const boxZ = (S.zBodyF + S.zBodyR) / 2;
  const wallT = 0.09;

  // Floor slab (lod 2) & roof slab (lod 2)
  k.box([0, yFlr - 0.06, boxZ], [S.W, 0.08, boxL], burnt ? 'soot' : 'wood', { lod: 2, skip: ['-y'], name: 'cargo floor' });
  k.box([0, yRoof - 0.08, boxZ], [S.W, 0.08, boxL], bodyPaint, { lod: 2, skip: ['-y'], name: 'box roof' });
  // Front wall behind cab (lod 2, fits cleanly between side walls)
  wallBox(k, [0, yFlr + 0.02, S.zBodyF - wallT / 2], [S.W - wallT * 2 - 0.02, boxH - 0.10, wallT], bodyPaint, ['+z', '-z'], ['+x', '-x'], 'box front wall');
  // Left & right insulated side walls (lod 2, butt cleanly against rear corner pillars)
  const sideLen = boxL - 0.10;
  const sideZ = (S.zBodyF + S.zBodyR + 0.10) / 2;
  for (const sx of [-1, 1]) {
    wallBox(k, [sx * (S.W / 2 - wallT / 2), yFlr + 0.02, sideZ], [wallT, boxH - 0.10, sideLen], bodyPaint, ['+x', '-x'], ['+z', '-z'], 'box side wall');
    // Vertical aluminum/steel exterior stiffener ribs (lod 1 / lod 0)
    if (k.lod <= 1) {
      const nRibs = k.lod === 0 ? 7 : 4;
      for (let i = 0; i < nRibs; i++) {
        const rz = S.zBodyR + 0.40 + (i / (nRibs - 1)) * (boxL - 0.80);
        k.box([sx * (S.W / 2 + 0.012), yFlr + 0.08, rz], [0.022, boxH - 0.22, 0.06], trim, { lod: 1, skip: [sx > 0 ? '-x' : '+x'] });
      }
      // Side lower rub rail & amber marker light
      k.box([sx * (S.W / 2 + 0.016), yFlr - 0.04, boxZ], [0.032, 0.09, boxL - 0.12], trim, { lod: 1, skip: [sx > 0 ? '-x' : '+x'] });
      if (!burnt) {
        k.box([sx * (S.W / 2 + 0.022), yRoof - 0.16, S.zBodyR + 0.20], [0.02, 0.05, 0.10], 'light_amber', { lod: 0 });
      }
    }
    // Rear door corner pillars (lod 2) & taillights
    k.box([sx * (S.W / 2 - 0.10), yFlr + 0.02, S.zBodyR + 0.05], [0.18, boxH - 0.10, 0.10], trim, { lod: 2, faces: ['-z', '+x', '-x'] });
    k.box([sx * (S.W / 2 - 0.16), yFlr - 0.22, S.zBodyR - 0.015], [0.22, 0.12, 0.05], tailMat, { lod: 1, skip: ['+z'], name: 'taillight' });
    // Mudflap behind rear wheel (lod 1)
    k.box([sx * (S.W / 2 - 0.36), 0.22, S.zAxleR - S.rWheel - 0.16], [0.56, 0.56, 0.025], burnt ? 'soot' : 'rubber', { lod: 1 });
  }
  // Rear top header beam above roller door (lod 1)
  k.box([0, yRoof - 0.26, S.zBodyR + 0.05], [S.W - 0.36, 0.18, 0.10], trim, { lod: 1 });

  // Sliding roller rear door (slides straight up +Y, 0..1.52 m)
  const doorW = S.W - 0.40;
  const doorH = boxH - 0.32;
  const doorMat = burnt ? 'soot' : 'car_3';
  k.joint('rear_door', { pivot: [0, yFlr + 0.04, S.zBodyR + 0.06], axis: [0, 1, 0], kind: 'slide', min: 0, max: 1.52, rest: 0 }, () => {
    k.box([0, yFlr + 0.04, S.zBodyR + 0.05], [doorW, doorH, 0.05], doorMat, { lod: 2, name: 'roller rear door' });
    if (k.lod === 0) {
      // Horizontal roller slats + bottom grab strap
      for (let i = 1; i <= 7; i++) {
        k.box([0, yFlr + 0.08 + i * (doorH / 8.5), S.zBodyR + 0.015], [doorW - 0.06, 0.032, 0.024], trim, { lod: 0, skip: ['+z'] });
      }
      k.box([0, yFlr + 0.14, S.zBodyR + 0.005], [0.28, 0.05, 0.03], trim, { lod: 0 });
    }
  });

  // Heavy rear step bumper (lod 1)
  k.box([0, Math.max(0.38, yFlr - 0.36), S.zBodyR - 0.06], [S.W - 0.04, 0.16, 0.18], trim, { lod: 1, name: 'rear step bumper' });
}

// 5B. Variant: FLATBED (headache rack + wood/steel deck + beaver-tail + rear hinged tilting ramp)
function buildFlatbedBody(k, c) {
  const { S, paint, trim, tailMat, burnt, dropY } = c;
  const yDeck = S.yBedFloor + dropY;
  const deckW = S.W;
  const zBeaver = S.zBodyR + 1.05;
  const flatLen = S.zBodyF - zBeaver;
  const flatZ = (S.zBodyF + zBeaver) / 2;

  // Main flatbed steel frame & wood deck planks (lod 2)
  k.box([0, yDeck - 0.14, flatZ], [deckW, 0.14, flatLen], trim, { lod: 2, skip: ['-y'], name: 'flatbed deck frame' });
  k.box([0, yDeck - 0.01, flatZ], [deckW - 0.18, 0.04, flatLen - 0.08], burnt ? 'soot' : 'wood', { lod: 1, skip: ['-y'], name: 'wood deck' });

  // Sloped rear beaver-tail (lod 2)
  const yTail = yDeck - 0.20;
  k.profile([0, 0, 0], [
    [S.zBodyR + 0.04, yTail - 0.14],
    [zBeaver + 0.02, yDeck - 0.14],
    [zBeaver + 0.02, yDeck],
    [S.zBodyR + 0.04, yTail],
  ], deckW, trim, { lod: 2, rotY: -90, name: 'beaver tail' });

  // Headache rack behind cab (lod 2 silhouette up to 2.80 m)
  const hrH = S.yTop - yDeck;
  for (const sx of [-1, 1]) {
    k.box([sx * (deckW / 2 - 0.12), yDeck, S.zBodyF - 0.08], [0.10, hrH - 0.12, 0.10], trim, { lod: 2, skip: ['+y'], name: 'headache rack post' });
  }
  k.box([0, S.yTop - 0.12, S.zBodyF - 0.08], [deckW - 0.12, 0.12, 0.10], trim, { lod: 2, name: 'headache rack top' });
  if (k.lod <= 1) {
    // Inner vertical protection bars & low stake side rails
    for (const bx of [-0.66, -0.22, 0.22, 0.66]) {
      k.box([bx, yDeck, S.zBodyF - 0.08], [0.05, hrH - 0.12, 0.05], trim, { lod: 1 });
    }
    for (const sx of [-1, 1]) {
      const rx = sx * (deckW / 2 - 0.05);
      for (let i = 0; i < 4; i++) {
        const pz = zBeaver + 0.30 + i * ((flatLen - 0.60) / 3);
        k.box([rx, yDeck, pz], [0.064, 0.36, 0.06], paint, { lod: 1 });
      }
      k.box([rx, yDeck + 0.24, flatZ], [0.036, 0.10, flatLen - 0.20], paint, { lod: 1 });
      k.box([sx * (deckW / 2 - 0.22), yTail - 0.14, S.zBodyR + 0.03], [0.24, 0.10, 0.05], tailMat, { lod: 1 });
      k.box([sx * (S.W / 2 - 0.36), 0.22, S.zAxleR - S.rWheel - 0.18], [0.56, 0.54, 0.025], burnt ? 'soot' : 'rubber', { lod: 1 });
    }
  }

  // Rear hinged loading ramp (0 = folded upright at rear edge, 122 deg = folded backward to road y = 0)
  const rampPivot = [0, yTail + 0.02, S.zBodyR + 0.04];
  const rampH = 1.44;
  k.joint('ramp', { pivot: rampPivot, axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 122, rest: 0 }, () => {
    for (const sx of [-1, 1]) {
      // Twin wide steel loading ramp tracks + traction cleats
      const rx = sx * 0.72;
      k.box([rx, yTail + 0.02, S.zBodyR + 0.04], [0.68, rampH, 0.08], trim, { lod: 2, name: 'loading ramp' });
      if (k.lod === 0) {
        for (let i = 0; i < 5; i++) {
          k.box([rx, yTail + 0.16 + i * 0.26, S.zBodyR - 0.015], [0.60, 0.035, 0.03], burnt ? 'soot' : 'metal', { lod: 0 });
        }
      }
    }
    // Crossbar connecting both ramp tracks (sits cleanly between inner edges ±0.38)
    k.box([0, yTail + rampH - 0.14, S.zBodyR + 0.04], [0.76, 0.09, 0.07], trim, { lod: 1 });
  });
}

// 5C. Variant: TOW TRUCK (utility lockers + rear wheel-lift stinger + hinged recovery boom + winch hook)
function buildTowBody(k, c) {
  const { S, paint, trim, chromeMat, tailMat, burnt, dropY, seg } = c;
  const yFlr = S.yBedFloor + dropY;
  const deckW = S.W;
  const bodyLen = S.zBodyF - S.zBodyR;
  const bodyZ = (S.zBodyF + S.zBodyR) / 2;

  // Rear recovery bed platform (lod 2)
  k.box([0, yFlr - 0.12, bodyZ], [deckW - 0.24, 0.14, bodyLen], trim, { lod: 2, skip: ['-y'], name: 'tow deck' });

  // Side utility tool lockers flanking the deck (lod 2)
  for (const sx of [-1, 1]) {
    const xL = sx * (deckW / 2 - 0.22);
    k.box([xL, yFlr - 0.08, bodyZ + 0.24], [0.42, 0.72, bodyLen - 0.56], paint, { lod: 2, name: 'tow tool locker' });
    if (k.lod <= 1) {
      // Recessed locker doors + chrome handles + rear wheel arch fender
      for (const dz of [-0.90, 0.40]) {
        k.box([sx * (deckW / 2 + 0.008), yFlr - 0.02, bodyZ + dz], [0.022, 0.54, 0.92], burnt ? 'soot' : 'metal', { lod: 1, skip: [sx > 0 ? '-x' : '+x'] });
        if (k.lod === 0) {
          k.box([sx * (deckW / 2 + 0.024), yFlr + 0.22, bodyZ + dz + 0.28], [0.024, 0.04, 0.12], chromeMat, { lod: 0 });
        }
      }
      // Taillight & rear mudflap
      k.box([sx * (deckW / 2 - 0.22), yFlr - 0.06, S.zBodyR - 0.02], [0.22, 0.14, 0.05], tailMat, { lod: 1, skip: ['+z'] });
      k.box([sx * (S.W / 2 - 0.36), 0.22, S.zAxleR - S.rWheel - 0.16], [0.56, 0.52, 0.025], burnt ? 'soot' : 'rubber', { lod: 1 });
    }
  }

  // Heavy headache / winch pylon behind cab (lod 1) + underlift tow stinger at rear
  k.box([0, yFlr, S.zBodyF - 0.24], [deckW - 0.44, 0.98, 0.36], trim, { lod: 1, name: 'winch pylon' });
  k.box([0, 0.42 + dropY, S.zBodyR - 0.12], [0.36, 0.16, 0.85], trim, { lod: 1, name: 'underlift stinger' });
  k.box([0, 0.40 + dropY, S.zBodyR - 0.52], [1.74, 0.12, 0.16], trim, { lod: 1, name: 'underlift crossbar' });

  // Hinged recovery A-frame boom + hydraulic cylinders + pulley + cable & tow hook (0..35 deg)
  const boomPivot = [0, yFlr + 0.22, S.zBodyR + 1.50];
  const boomTip = [0, yFlr + 1.48, S.zBodyR + 0.08];
  k.joint('boom', { pivot: boomPivot, axis: [1, 0, 0], kind: 'hinge', min: -16, max: 35, rest: 0 }, () => {
    // Twin angled A-frame recovery boom arms (lod 2)
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.42, boomPivot[1], boomPivot[2]], [sx * 0.10, boomTip[1], boomTip[2]], 0.085, trim, { lod: 2, seg: Math.min(seg, 6), name: 'tow boom arm' });
      // Hydraulic lift cylinder (lod 1)
      k.limb([sx * 0.36, boomPivot[1] - 0.10, boomPivot[2] - 0.42], [sx * 0.18, (boomPivot[1] + boomTip[1]) * 0.52, (boomPivot[2] + boomTip[2]) * 0.52], 0.055, chromeMat, { lod: 1, seg: Math.min(seg, 6) });
    }
    // Boom tip head + pulley sheave + steel cable + red tow hook (lod 1 / lod 0)
    k.box([0, boomTip[1] - 0.08, boomTip[2]], [0.28, 0.18, 0.26], burnt ? 'soot' : 'plastic_yellow', { lod: 2, name: 'boom head' });
    k.limb([0, boomTip[1] - 0.06, boomTip[2] - 0.04], [0, boomTip[1] - 0.92, boomTip[2] - 0.04], 0.016, chromeMat, { lod: 1, seg: 5, name: 'winch cable' });
    k.box([0, boomTip[1] - 1.04, boomTip[2] - 0.04], [0.10, 0.14, 0.08], burnt ? 'soot' : 'plastic_red', { lod: 1, name: 'tow hook' });
  });
}

// 5D. Variant: ARMY TRUCK (6x6 military bed + steel hoops + olive/tan canvas tilt + hinged rear tarp flap)
function buildArmyBody(k, c) {
  const { S, paint, tarpMat, trim, tailMat, burnt, dropY, seg } = c;
  const yFlr = S.yBedFloor + dropY;
  const ySideTop = yFlr + 0.62;
  const yTop = S.yTop + dropY;
  const boxL = S.zBodyF - S.zBodyR;
  const boxZ = (S.zBodyF + S.zBodyR) / 2;

  // Bed floor & dropside walls (lod 2)
  k.box([0, yFlr - 0.10, boxZ], [S.W - 0.08, 0.12, boxL], burnt ? 'soot' : 'wood', { lod: 2, skip: ['-y'], name: 'army bed floor' });
  for (const sx of [-1, 1]) {
    k.box([sx * (S.W / 2 - 0.06), yFlr + 0.02, boxZ], [0.10, 0.60, boxL], paint, { lod: 2, name: 'army bed side' });
    // Military troop bench inside canopy (lod 0, visible when tarp opens!)
    if (k.lod === 0) {
      k.box([sx * (S.W / 2 - 0.34), yFlr + 0.42, boxZ], [0.36, 0.05, boxL - 0.32], burnt ? 'soot' : 'wood', { lod: 0 });
    }
    k.box([sx * (S.W / 2 - 0.22), yFlr - 0.18, S.zBodyR - 0.02], [0.22, 0.10, 0.05], tailMat, { lod: 1, skip: ['+z'] });
    k.box([sx * (S.W / 2 - 0.30), 0.24, S.zAxleR2 - S.rWheel - 0.14], [0.46, 0.56, 0.025], burnt ? 'soot' : 'rubber', { lod: 1 });
  }
  // Rear tailgate & front bed bulkhead (lod 1)
  k.box([0, yFlr + 0.02, S.zBodyR + 0.05], [S.W - 0.22, 0.56, 0.08], paint, { lod: 1, name: 'army tailgate' });
  k.box([0, yFlr + 0.02, S.zBodyF - 0.05], [S.W - 0.22, 0.56, 0.08], paint, { lod: 1 });

  // Arched canvas tilt canopy (profile along Z so top is curved/crowned, open at rear for tarp flap!)
  const yArcBase = ySideTop - 0.02;
  const yArcShld = yTop - 0.28;
  // Side canvas walls (lod 2)
  for (const sx of [-1, 1]) {
    k.box([sx * (S.W / 2 - 0.07), yArcBase, boxZ], [0.07, yArcShld - yArcBase, boxL - 0.04], tarpMat, { lod: 2, name: 'canvas side wall' });
  }
  // Front canvas bulkhead (lod 1, fits inside side canvas walls)
  k.box([0, yArcBase + 0.02, S.zBodyF - 0.05], [S.W - 0.24, yArcShld - yArcBase - 0.04, 0.06], tarpMat, { lod: 1 });
  // Crowned canvas roof canopy (extruded across Z via k.profile with no rotY! Wait: k.profile without rotY extrudes across Z!)
  // Let's verify: k.profile(at, pts [[x, y], ...], lengthZ, mat) extrudes along Z!
  // So a cross-section arch in [X, Y] extruded by `boxL` along Z gives a real arched canvas roof!
  const hw = S.W / 2 - 0.035;
  k.profile([0, 0, boxZ], [
    [-hw, yArcShld - 0.04],
    [hw, yArcShld - 0.04],
    [hw - 0.26, yTop],
    [-hw + 0.26, yTop],
  ], boxL - 0.04, tarpMat, { lod: 2, name: 'canvas tilt roof' });

  // Canvas hoop ribs & tie-down straps (lod 0)
  if (k.lod === 0) {
    for (let i = 0; i < 6; i++) {
      const hz = S.zBodyR + 0.30 + (i / 5) * (boxL - 0.60);
      for (const sx of [-1, 1]) {
        k.box([sx * (S.W / 2 - 0.02), yArcBase + 0.04, hz], [0.028, yArcShld - yArcBase - 0.08, 0.05], trim, { lod: 0 });
      }
      // Spare jerrycan & spare wheel mounted at front of bed
      if (i === 0) {
        k.box([-S.W / 2 + 0.04, yFlr - 0.16, S.zBodyF - 0.45], [0.16, 0.42, 0.32], burnt ? 'soot' : 'olive', { lod: 0 });
      }
    }
  }

  // Rear canvas flap (`tarp` hinge joint at top rear ridge, lifting backward/upward 0..108 deg)
  const tarpPivot = [0, yTop - 0.10, S.zBodyR + 0.04];
  k.joint('tarp', { pivot: tarpPivot, axis: [1, 0, 0], kind: 'hinge', min: 0, max: 108, rest: 0 }, () => {
    k.box([0, yArcBase + 0.02, S.zBodyR + 0.035], [S.W - 0.22, yTop - yArcBase - 0.12, 0.05], tarpMat, { lod: 2, name: 'rear canvas flap' });
    if (k.lod === 0 && !burnt) {
      for (const sx of [-0.55, 0.55]) {
        k.box([sx, yArcBase + 0.16, S.zBodyR + 0.005], [0.05, 0.32, 0.025], 'leather', { lod: 0 });
      }
    }
  });
}

// 5E. Variant: BUCKET TRUCK (utility service compartments + outriggers + turret + articulated boom + white fiberglass basket)
function buildBucketBody(k, c) {
  const { S, paint, trim, chromeMat, tailMat, burnt, dropY, seg } = c;
  const yFlr = S.yBedFloor + dropY;
  const bodyLen = S.zBodyF - S.zBodyR;
  const bodyZ = (S.zBodyF + S.zBodyR) / 2;

  // Utility deck & side service compartment boxes (lod 2)
  k.box([0, yFlr - 0.10, bodyZ], [S.W - 0.90, 0.12, bodyLen], trim, { lod: 2, skip: ['-y'], name: 'utility deck' });
  for (const sx of [-1, 1]) {
    const xL = sx * (S.W / 2 - 0.23);
    k.box([xL, yFlr - 0.06, bodyZ], [0.44, 0.92, bodyLen], paint, { lod: 2, name: 'utility compartment' });
    if (k.lod <= 1) {
      // Three side utility locker doors + handles + rear outrigger leg
      for (let i = 0; i < 3; i++) {
        const dz = S.zBodyR + 0.90 + i * 1.75;
        k.box([sx * (S.W / 2 + 0.008), yFlr + 0.04, dz], [0.022, 0.72, 1.35], burnt ? 'soot' : 'metal', { lod: 1, skip: [sx > 0 ? '-x' : '+x'] });
        if (k.lod === 0) {
          k.box([sx * (S.W / 2 + 0.024), yFlr + 0.36, dz], [0.024, 0.045, 0.14], chromeMat, { lod: 0 });
        }
      }
      // Rear outrigger stabilizer housing
      k.box([sx * (S.W / 2 - 0.16), 0.34 + dropY, S.zBodyR + 0.22], [0.22, 0.72, 0.22], burnt ? 'soot' : 'plastic_yellow', { lod: 1 });
      k.box([sx * (S.W / 2 - 0.16), 0.22 + dropY, S.zBodyR + 0.22], [0.30, 0.05, 0.30], trim, { lod: 0 });
      k.box([sx * (S.W / 2 - 0.22), yFlr - 0.04, S.zBodyR - 0.02], [0.22, 0.14, 0.05], tailMat, { lod: 1, skip: ['+z'] });
      k.box([sx * (S.W / 2 - 0.36), 0.22, S.zAxleR - S.rWheel - 0.16], [0.56, 0.52, 0.025], burnt ? 'soot' : 'rubber', { lod: 1 });
    }
  }

  // Pedestal turret behind cab + rear boom rest cradle (lod 2 / lod 1)
  const turretZ = S.zBodyF - 0.95;
  const pivotY = yFlr + 1.24;
  k.cyl([0, yFlr + 0.02, turretZ], 0.32, 1.22, trim, { lod: 2, seg: Math.min(seg, 10), name: 'boom pedestal' });
  k.box([0, yFlr + 0.84, S.zBodyR + 1.55], [0.42, 0.95, 0.22], trim, { lod: 1, name: 'boom cradle' });

  // Articulated aerial boom + white fiberglass basket (hinges up 0..52 deg)
  const boomPivot = [0, pivotY, turretZ];
  const boomElbow = [0, yFlr + 2.38, turretZ - 2.30];
  const boomTip = [0, yFlr + 1.98, S.zBodyR + 0.74];
  const boomMat = burnt ? 'soot' : 'plastic_white';
  const armMat = burnt ? 'soot' : 'plastic_yellow';
  k.joint('boom', { pivot: boomPivot, axis: [1, 0, 0], kind: 'hinge', min: 0, max: 52, rest: 0 }, () => {
    // Lower main boom + upper insulated fiberglass section (lod 2)
    k.limb(boomPivot, boomElbow, 0.13, armMat, { lod: 2, seg: Math.min(seg, 6), name: 'lower boom' });
    k.limb(boomElbow, boomTip, 0.11, boomMat, { lod: 2, seg: Math.min(seg, 6), name: 'upper boom' });
    // Hydraulic cylinder under lower boom (lod 1)
    k.limb([0, yFlr + 0.56, turretZ - 0.15], [0, (pivotY + boomElbow[1]) * 0.50, (turretZ + boomElbow[2]) * 0.50], 0.06, chromeMat, { lod: 1, seg: 6 });

    // White fiberglass aerial basket at boom tip (lod 2 outer walls + lod 1 hollow rim)
    const bZ = boomTip[2] - 0.36;
    const bY = boomTip[1] - 0.62;
    const bW = 0.88, bH = 1.02, bD = 0.82;
    // Outer basket walls (lod 2)
    k.box([0, bY, bZ], [bW, 0.10, bD], boomMat, { lod: 2, skip: ['-y'], name: 'bucket floor' });
    for (const sx of [-1, 1]) {
      k.box([sx * (bW / 2 - 0.03), bY + 0.10, bZ], [0.06, bH - 0.10, bD], boomMat, { lod: 2, faces: ['+x', '-x', '+y'] });
    }
    for (const sz of [-1, 1]) {
      k.box([0, bY + 0.10, bZ + sz * (bD / 2 - 0.03)], [bW - 0.12, bH - 0.10, 0.06], boomMat, { lod: 2, faces: ['+z', '-z', '+y'] });
    }
    // Basket inner walls & rubber lip + control box (lod 1 / lod 0)
    k.box([0, bY + 0.10, bZ], [bW - 0.12, bH - 0.12, bD - 0.12], burnt ? 'soot' : 'gun_black', { lod: 1, faces: ['+x', '-x', '+z', '-z'] });
    if (k.lod === 0) {
      k.box([0, bY + bH + 0.005, bZ], [bW + 0.04, 0.05, bD + 0.04], burnt ? 'soot' : 'plastic_black', { lod: 0 });
      k.box([0, bY + bH - 0.14, bZ + bD / 2 - 0.10], [0.24, 0.16, 0.12], trim, { lod: 0 });
    }
  });
}

// 5F. Variant: SEMI TRACTOR-TRAILER (fifth wheel + 12.4 m box trailer + landing gear + underride rails)
function buildSemiBody(k, c) {
  const { S, bodyPaint, trim, chromeMat, tailMat, burnt, dropY } = c;
  const yFlr = S.yBedFloor + dropY;
  const yRoof = S.yTop + dropY;
  const trF = S.zBodyF, trR = S.zBodyR;
  const trL = trF - trR;
  const trZ = (trF + trR) / 2;
  const trH = yRoof - yFlr;

  // Fifth-wheel turntable coupling under trailer nose (lod 1)
  k.cyl([0, yFlr - 0.22, (S.zAxleR + S.zAxleR2) / 2], 0.44, 0.16, trim, { lod: 1, seg: 8, name: 'fifth wheel' });

  // 12.4 m insulated semi-trailer box (lod 2 main shell, clean single box so LOD2 stays well under 300 tris!)
  k.box([0, yFlr, trZ], [S.W, trH, trL], bodyPaint, { lod: 2, name: 'semi trailer' });

  if (k.lod <= 1) {
    // Nose refrigeration unit on front of trailer
    k.box([0, yRoof - 0.92, trF + 0.18], [1.46, 0.82, 0.36], burnt ? 'soot' : 'car_3', { lod: 1, name: 'reefer unit' });
    // Trailer steel landing gear legs
    for (const sx of [-1, 1]) {
      k.box([sx * 0.72, 0.36 + dropY, trF - 2.05], [0.14, yFlr - 0.36 - dropY, 0.14], trim, { lod: 1 });
      k.box([sx * 0.72, 0.34 + dropY, trF - 2.05], [0.28, 0.05, 0.24], trim, { lod: 0 });
      // Side underride safety rail & lower rub rail
      k.box([sx * (S.W / 2 - 0.04), 0.56 + dropY, -1.60], [0.05, 0.14, 6.20], burnt ? 'soot' : 'metal', { lod: 1 });
      k.box([sx * (S.W / 2 + 0.015), yFlr + 0.02, trZ], [0.028, 0.12, trL - 0.16], trim, { lod: 1, skip: [sx > 0 ? '-x' : '+x'] });
      // Rear swing door locking bars + taillights + mudflaps
      k.limb([sx * 0.38, yFlr + 0.12, trR - 0.025], [sx * 0.38, yRoof - 0.12, trR - 0.025], 0.022, chromeMat, { lod: 1, seg: 5 });
      k.box([sx * (S.W / 2 - 0.26), yFlr - 0.22, trR - 0.02], [0.34, 0.12, 0.05], tailMat, { lod: 1 });
      k.box([sx * (S.W / 2 - 0.36), 0.24, S.zTrailerAxle2 - S.rWheel - 0.22], [0.58, 0.62, 0.025], burnt ? 'soot' : 'rubber', { lod: 1 });
    }
    // Trailer tandem axle subframe & ICC rear underride guard
    k.box([0, yFlr - 0.36, (S.zTrailerAxle1 + S.zTrailerAxle2) / 2], [S.W - 0.84, 0.36, 2.40], trim, { lod: 1 });
    k.box([0, 0.44 + dropY, trR + 0.06], [S.W - 0.14, 0.12, 0.12], trim, { lod: 1, name: 'rear underride bar' });
  }

  if (k.lod === 0) {
    // Exterior side vertical stiffener ribs along trailer
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        const rz = trR + 0.50 + (i / 10) * (trL - 1.00);
        k.box([sx * (S.W / 2 + 0.014), yFlr + 0.18, rz], [0.024, trH - 0.34, 0.05], trim, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      }
    }
  }
}

// 6. State dressing (dirty mud strips, wrecked rust/crumple, burnt char patches, abandoned dust)
function buildStateDress(k, c) {
  const { S, dirty, wrecked, burnt, abandoned, dropY } = c;
  if (k.lod !== 0) return;

  if (dirty || abandoned) {
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W_cab / 2 + 0.015), S.yFloor + 0.04 + dropY, (S.zCabF + S.zCabR) / 2], [0.025, 0.24, 1.25], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      k.box([sx * (S.W / 2 + 0.018), Math.max(0.28, S.yBedFloor - 0.28 + dropY), S.zAxleR], [0.026, 0.22, 1.50], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
    }
    k.box([0.18, S.yCabRoof + 0.045 + dropY, S.zCabR + 0.55], [1.15, 0.018, 0.75], 'soil', { lod: 0, skip: ['-y'] });
    if (abandoned) {
      k.box([-0.24, S.yBelt - 0.06 + dropY, S.zCabF + 0.45], [0.95, 0.022, 0.55], 'rust', { lod: 0, skip: ['-y'] });
    }
  }
  if (wrecked) {
    k.box([-S.W_cab / 2 + 0.08, S.yBelt - 0.34, S.zNose - 0.44], [0.14, 0.28, 0.76], 'rust', { lod: 0, rotY: 8 });
    k.box([-0.32, S.yBelt - 0.42, S.zNose + 0.03], [0.68, 0.06, 0.05], 'metal_dark', { lod: 0, rotY: -12 });
    k.box([-S.W / 2 + 0.06, S.yBedFloor + 0.20, S.zBodyR + 0.40], [0.12, 0.45, 0.65], 'rust', { lod: 0, rotY: -6 });
  }
  if (burnt) {
    k.box([0.16, S.yBedFloor + 0.045 + dropY, (S.zBodyF + S.zBodyR) / 2], [0.95, 0.02, 1.15], 'rust', { lod: 0, skip: ['-y'] });
  }
}

// 7. Named anchors (identical across all 3 LODs)
function emitAnchors(k, c) {
  const { v, S, dropY } = c;
  const yFlr = S.yFloor + 0.04 + dropY;
  const ySeat = yFlr + 0.26;
  const zSeat = S.zDoorSplit + 0.34;
  const zDoorMid = (S.zCabF + S.zDoorSplit) / 2;
  const zCargo = (S.zBodyF + S.zBodyR) / 2;
  const yCargo = S.yBedFloor + dropY;
  const xHL = S.W_cab / 2 - 0.28;
  const yHL = S.yBelt - 0.48 + dropY;
  const xTL = S.W / 2 - 0.22;
  const yTL = yCargo - 0.14;
  const exTopY = S.yCabRoof + (v === 'semi' ? 0.96 : 0.24) + dropY;
  const exX = S.W_cab / 2 - 0.08;

  k.point('seat_driver', [-0.56, ySeat, zSeat], [0, 0, 1]);
  k.point('seat_front', [0.56, ySeat, zSeat], [0, 0, 1]);
  k.point('enter_fl', [-S.W_cab / 2 - 0.65, 0, zDoorMid], [1, 0, 0]);
  k.point('enter_fr', [S.W_cab / 2 + 0.65, 0, zDoorMid], [-1, 0, 0]);
  k.point('cargo', [0, yCargo, zCargo], [0, 0, 1]);
  k.point('enter_back', [0, 0, S.zBodyR - 0.75], [0, 0, 1]);
  k.point('light_head_l', [-xHL, yHL, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_head_r', [xHL, yHL, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_tail_l', [-xTL, yTL, S.zBodyR - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('light_tail_r', [xTL, yTL, S.zBodyR - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('exhaust', [exX, exTopY, S.zCabR - 0.02], [0, 1, -0.3]);
}
