// Ground vehicle (kit v2, docs/item-models.md): Van family (panel, minivan, ambulance).
// Frame: ground vehicle — y = 0 at tyre bottoms, centred on X and Z, nose faces +Z, +X = right seen from front (-X = FL/driver, +X = FR).
export const meta = {
  id: 'van',
  kit: 2,
  group: 'vehicle',
  title: 'Van family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['panel', 'minivan', 'ambulance'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt', 'abandoned'] },
    catering: { bool: true },
    lights_on: { bool: true },
  },
  defaults: { variant: 'panel', state: 'clean', catering: false, lights_on: false, seed: 1 },
  anchors: [
    'seat_driver', 'seat_front', 'enter_fl', 'enter_fr', 'enter_side', 'enter_back',
    'cargo', 'light_head_l', 'light_head_r', 'light_tail_l', 'light_tail_r', 'exhaust',
  ],
  samples: [
    { name: 'panel van, clean', variant: 'panel', state: 'clean', lights_on: true, seed: 1 },
    { name: 'minivan, family', variant: 'minivan', state: 'clean', lights_on: true, seed: 2 },
    { name: 'ambulance, emergency', variant: 'ambulance', state: 'clean', lights_on: true, seed: 3 },
    { name: 'catering van, dirty', variant: 'panel', state: 'dirty', catering: true, seed: 4 },
    { name: 'panel van, wrecked', variant: 'panel', state: 'wrecked', seed: 5 },
  ],
};

const SPECS = {
  panel: {
    W: 2.00, W_cab: 1.98, H: 2.30, L: 5.30, rWheel: 0.36, tireW: 0.24,
    yFloor: 0.42, yCargoFloor: 0.46, yBelt: 1.18, yCabRoof: 2.24, yRoof: 2.28,
    zNose: 2.61, zCabF: 1.88, zWindTop: 1.30, zDoorF: 1.40, zDoorSplit: 0.48, zCabR: 0.46,
    zSideDoorF: 0.42, zSideDoorR: -0.76, zRear: -2.60,
    zAxleF: 1.84, zAxleR: -1.62,
    sideSlideMax: 1.05,
  },
  minivan: {
    W: 1.90, W_cab: 1.88, H: 1.75, L: 4.90, rWheel: 0.34, tireW: 0.22,
    yFloor: 0.34, yCargoFloor: 0.38, yBelt: 0.96, yCabRoof: 1.71, yRoof: 1.73,
    zNose: 2.41, zCabF: 1.54, zWindTop: 0.84, zDoorF: 1.12, zDoorSplit: 0.22, zCabR: 0.20,
    zSideDoorF: 0.18, zSideDoorR: -0.84, zRear: -2.40,
    zAxleF: 1.56, zAxleR: -1.56,
    sideSlideMax: 0.95,
  },
  ambulance: {
    W: 2.20, W_cab: 2.04, H: 2.70, L: 6.00, rWheel: 0.39, tireW: 0.26,
    yFloor: 0.46, yCargoFloor: 0.62, yBelt: 1.24, yCabRoof: 2.12, yRoof: 2.54,
    zNose: 2.96, zCabF: 2.12, zWindTop: 1.52, zDoorF: 1.66, zDoorSplit: 0.78, zCabR: 0.72,
    zSideDoorF: 0.62, zSideDoorR: -0.24, zRear: -2.96,
    zAxleF: 2.12, zAxleR: -1.80,
    sideSlideMax: 0.84,
  },
};

export function build(k, p) {
  const v = SPECS[p.variant] ? p.variant : 'panel';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const burnt = st === 'burnt', wrecked = st === 'wrecked', dirty = st === 'dirty', abandoned = st === 'abandoned';
  const seg = [14, 9, 5][k.lod];

  // Seeded paint & stripe choices outside LOD checks
  const panelPaint = k.pick(['plastic_white', 'car_3', 'car_7', 'car_2', 'car_10', 'car_4'], 'panel paint');
  const miniPaint = k.pick(['car_2', 'car_3', 'car_7', 'car_8', 'car_9', 'car_10', 'car_4'], 'minivan paint');
  const ambStripe = k.pick(['plastic_red', 'plastic_orange'], 'ambulance stripe');
  const cleanPaint = v === 'ambulance' ? 'plastic_white' : v === 'minivan' ? miniPaint : panelPaint;

  const paint = burnt ? 'soot' : cleanPaint;
  const trim = burnt ? 'soot' : 'metal_dark';
  const chassisMat = burnt ? 'soot' : 'gun_black';
  const glassMat = burnt ? null : dirty ? 'glass_dark' : 'glass_clear';
  const headMat = burnt ? 'soot' : (p.lights_on && !wrecked && !abandoned) ? 'lamp_glow' : 'lens';
  const tailMat = burnt ? 'soot' : (p.lights_on && !wrecked && !abandoned) ? 'tail' : 'plastic_red';
  const bumperMat = burnt ? 'soot' : v === 'minivan' ? paint : 'plastic_black';
  const seatMat = burnt ? 'soot' : v === 'minivan' ? 'fabric' : 'gun_black';

  const dropY = burnt ? -0.14 : 0;
  const flatFL = wrecked || abandoned;

  const ctx = {
    v, S, st, burnt, wrecked, dirty, abandoned, seg,
    paint, trim, chassisMat, glassMat, headMat, tailMat, bumperMat, seatMat,
    ambStripe: burnt ? 'soot' : ambStripe,
    dropY, flatFL,
    catering: !!p.catering && v === 'panel' && !burnt,
    lightsOn: !!p.lights_on && !burnt && !wrecked && !abandoned,
  };

  buildChassisAndFloor(k, ctx);
  buildFrontAndCab(k, ctx);
  buildBodyAndRoof(k, ctx);
  buildFrontDoors(k, ctx);
  buildSideDoor(k, ctx);
  buildRearDoors(k, ctx);
  buildInterior(k, ctx);
  buildWheels(k, ctx);
  if (v === 'ambulance') buildAmbulanceKit(k, ctx);
  buildStateDress(k, ctx);
  emitAnchors(k, ctx);
}

// Helper: hollow box wall with outer skin at LOD2 and remaining faces at LOD1 to avoid coplanar overlap
function wallBox(k, at, size, mat, lod2Faces, lod1Faces, name) {
  k.box(at, size, mat, { lod: 2, faces: lod2Faces, name });
  k.box(at, size, mat, { lod: 1, faces: lod1Faces });
}

// 1. Chassis frame, floorpan, rear step/bumper & exhaust
function buildChassisAndFloor(k, c) {
  const { v, S, burnt, chassisMat, bumperMat, trim, dropY } = c;
  const y0 = Math.max(0.18, S.yFloor - 0.12 + dropY);
  const chassisW = S.W_cab - 0.40;

  // LOD2 floorpan silhouette (top sits 2 cm below cargo floor)
  const yPanTop = S.yFloor + 0.02 + dropY;
  k.box([0, y0, (S.zNose + S.zRear) / 2], [chassisW, yPanTop - y0, S.zNose - S.zRear - 0.14], chassisMat, {
    lod: 2,
    faces: ['+y', '+z', '-z'],
    name: 'chassis floorpan',
  });

  // Cargo bay / passenger floor (narrowed slightly inside rear wheel arches)
  const cargoLen = S.zCabR - S.zRear - 0.08;
  const cargoZ = (S.zCabR + S.zRear + 0.04) / 2;
  k.box([0, S.yCargoFloor - 0.04 + dropY, cargoZ], [S.W - 0.22, 0.04, cargoLen], burnt ? 'soot' : 'gun_black', {
    lod: 1,
    skip: ['-y'],
    name: 'cargo floor',
  });

  // Cab floor ahead of cargo bay
  const cabFloorLen = S.zCabF - S.zCabR - 0.04;
  k.box([0, S.yFloor + dropY, (S.zCabF + S.zCabR) / 2], [S.W_cab - 0.26, 0.04, cabFloorLen], burnt ? 'soot' : 'gun_black', {
    lod: 1,
    skip: ['-y'],
  });

  // Chassis rails & rocker sills (lod 1 / lod 0)
  for (const sx of [-1, 1]) {
    k.box([sx * (chassisW * 0.38), y0 - 0.04, 0], [0.08, 0.055, S.L - 0.55], chassisMat, { lod: 1 });
    // Rocker sill under front door & forward cargo span (ahead of rear wheel arch)
    const rArchR = S.rWheel + 0.09;
    const sillZ0 = S.zAxleR + rArchR + 0.02;
    const sillZ1 = S.zDoorF - 0.02;
    if (sillZ1 > sillZ0 + 0.2) {
      k.box([sx * (S.W_cab / 2 - 0.07), y0 - 0.01, (sillZ0 + sillZ1) / 2], [0.07, 0.05, sillZ1 - sillZ0], trim, { lod: 1 });
    }
  }

  if (k.lod === 0) {
    for (const az of [S.zAxleF, S.zAxleR]) {
      const yr = S.rWheel + dropY;
      k.limb([-S.W_cab / 2 + 0.22, yr, az], [S.W_cab / 2 - 0.22, yr, az], 0.04, chassisMat, { lod: 0, seg: 6 });
      k.ball([0, yr, az], 0.085, chassisMat, { lod: 0, squash: [1.1, 1, 1.15] });
    }
    k.limb([0, S.rWheel + dropY, S.zAxleR], [0, S.rWheel + 0.03 + dropY, S.zAxleF - 0.35], 0.032, chassisMat, { lod: 0, seg: 6 });
  }

  // Rear bumper / step
  const yBump = Math.max(0.22, S.yCargoFloor - 0.18 + dropY);
  const bumpD = v === 'ambulance' ? 0.16 : 0.11;
  k.box([0, yBump, S.zRear - bumpD * 0.35], [S.W - 0.06, 0.14, bumpD], v === 'ambulance' && !burnt ? 'metal' : bumperMat, {
    lod: 1,
    name: 'rear bumper',
  });

  // Exhaust pipe exiting rear left (-X) behind rear axle
  const exX = -S.W_cab / 2 + 0.32, exY = Math.max(0.14, y0 - 0.02), exZ = S.zRear + 0.04;
  k.limb([exX + 0.16, exY + 0.07, S.zAxleR - 0.24], [exX, exY, exZ], 0.03, burnt ? 'soot' : 'metal', {
    lod: 1,
    seg: c.seg,
    name: 'exhaust pipe',
  });
}

// 2. Front nose, fenders, wheel-arch cutouts, hood, grille, headlights, windshield & cab shell
function buildFrontAndCab(k, c) {
  const { v, S, paint, trim, bumperMat, headMat, glassMat, burnt, wrecked, dropY } = c;
  const cabW = S.W_cab - 0.14;
  const yFlr = S.yFloor + dropY + 0.04;
  const yBelt = S.yBelt + dropY;
  const yCabTop = S.yCabRoof + dropY;
  const yHoodF = yBelt - (v === 'minivan' ? 0.18 : 0.14);
  const rArchF = S.rWheel + 0.09;
  const zArchFF = S.zAxleF + rArchF;
  const zArchFR = S.zAxleF - rArchF;
  const yArchTopF = S.rWheel * 2 + 0.06 + dropY;
  const bumperSkew = wrecked ? 6 : 0;

  // Front fascia ahead of front wheel arch (lod 2 front & side faces)
  const noseFrontLen = Math.max(0.18, S.zNose - zArchFF);
  const noseFrontZ = (S.zNose + zArchFF) / 2;
  k.box([0, yFlr - 0.02, noseFrontZ], [S.W_cab - 0.02, yHoodF - yFlr, noseFrontLen], paint, {
    lod: 2,
    faces: ['+z', '+x', '-x'],
    name: 'front fascia',
  });

  // Sloped hood profile (lod 2, ends cleanly at windshield base zCabF)
  k.profile([0, 0, 0], [
    [S.zCabF - 0.02, yHoodF - 0.04],
    [S.zNose - 0.02, yHoodF - 0.04],
    [S.zNose - 0.08, yHoodF + 0.01],
    [S.zCabF - 0.02, yBelt],
  ], S.W_cab - 0.12, paint, { lod: 2, rotY: -90, name: 'hood' });

  // Engine bay core & front wheel-well inner liners (lod 1)
  k.box([0, yFlr + 0.02, (S.zNose + S.zDoorF) / 2], [S.W_cab - 0.54, yHoodF - yFlr - 0.06, S.zNose - S.zDoorF - 0.06], burnt ? 'soot' : 'gun_black', {
    lod: 1,
    name: 'engine block',
  });

  // Left & Right front fenders above wheel arch + quarter-window belt between zDoorF and zCabF (outer skin at lod 2)
  const yFenderTop = Math.max(yArchTopF + 0.04, yHoodF);
  for (const sx of [-1, 1]) {
    const xF = sx * (S.W_cab / 2 - 0.05);
    const outF = sx < 0 ? '-x' : '+x';
    const inF = sx < 0 ? '+x' : '-x';
    // Fender arch brow panel above front tire (zDoorF .. zArchFF)
    wallBox(k, [xF, yArchTopF, (zArchFF + S.zDoorF) / 2], [0.09, yFenderTop - yArchTopF, zArchFF - S.zDoorF], paint, [outF], [inF, '+y', '-y', '+z', '-z'], 'front fender');
    // Side cowl wing above fender brow from zDoorF to zCabF up to beltline
    wallBox(k, [xF, yFenderTop, (S.zCabF + S.zDoorF) / 2], [0.09, yBelt - yFenderTop, S.zCabF - S.zDoorF], paint, [outF], [inF, '+y', '+z', '-z'], 'cowl wing');
    // Front A-pillar quarter glass between door front (zDoorF) and windshield base (zCabF)
    if (!burnt && glassMat) {
      k.profile([xF, 0, 0], [
        [S.zDoorF + 0.02, yBelt],
        [S.zCabF - 0.02, yBelt],
        [S.zWindTop + 0.02, yCabTop - 0.07],
        [S.zDoorF + 0.02, yCabTop - 0.07],
      ], 0.024, glassMat, { lod: 1, rotY: -90, name: 'quarter glass' });
    }
  }

  // Windshield (lod 2 sloped glass_clear; shattered if wrecked; open pillar if burnt)
  if (!burnt) {
    if (wrecked) {
      k.profile([-0.36, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zWindTop + 0.03, yCabTop - 0.06],
        [S.zWindTop - 0.01, yCabTop - 0.06],
      ], (cabW - 0.12) * 0.48, 'glass_dark', { lod: 2, rotY: -90, name: 'shattered windshield' });
      k.profile([0.42, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zCabF - 0.16, yBelt + 0.24],
      ], 0.30, 'glass_dark', { lod: 0, rotY: -90, name: 'glass shard' });
    } else {
      k.profile([0, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zWindTop + 0.03, yCabTop - 0.06],
        [S.zWindTop - 0.01, yCabTop - 0.06],
      ], cabW - 0.12, glassMat, { lod: 2, rotY: -90, name: 'windshield' });
    }
  } else {
    k.limb([-cabW / 2 + 0.08, yBelt, S.zCabF], [-cabW / 2 + 0.10, yCabTop - 0.05, S.zWindTop], 0.035, paint, { lod: 2, seg: 4, caps: false });
  }

  // Cab roof (ambulance cutaway cab roof; panel/minivan share full roof)
  if (v === 'ambulance') {
    k.box([0, yCabTop - 0.06, (S.zWindTop + S.zCabR) / 2], [cabW, 0.06, S.zWindTop - S.zCabR + 0.04], paint, {
      lod: 2,
      faces: ['+y', '+z'],
      name: 'cab roof',
    });
    k.box([0, yCabTop - 0.06, (S.zWindTop + S.zCabR) / 2], [cabW, 0.06, S.zWindTop - S.zCabR + 0.04], paint, {
      lod: 1,
      faces: ['+x', '-x', '-y'],
    });
  }

  // A-pillars & B-pillars (lod 1)
  for (const sx of [-1, 1]) {
    const xP = sx * (S.W_cab / 2 - 0.06);
    k.limb([xP, yBelt, S.zCabF - 0.01], [xP, yCabTop - 0.05, S.zWindTop], 0.04, paint, { lod: 1, seg: 6 });
    k.limb([xP, yFlr, S.zCabR + 0.02], [xP, yCabTop - 0.04, S.zCabR + 0.02], 0.045, paint, { lod: 1, seg: 6 });
  }

  // Headlights, front grille & front bumper (lod 1 / lod 0)
  const xHL = S.W_cab / 2 - 0.24, yHL = yHoodF - 0.16;
  for (const sx of [-1, 1]) {
    const hMat = wrecked && sx === -1 ? 'gun_black' : headMat;
    const hlDrop = wrecked && sx === -1 ? -0.04 : 0;
    k.box([sx * xHL, yHL - 0.04 + hlDrop, S.zNose - 0.02], [0.24, 0.14, 0.07], hMat, { lod: 1, rotY: wrecked && sx === -1 ? -8 : 0, name: 'headlight' });
    if (k.lod === 0 && !burnt) {
      k.box([sx * (S.W_cab / 2 - 0.09), yHL - 0.03, S.zNose - 0.035], [0.05, 0.11, 0.05], 'light_amber', { lod: 0 });
    }
  }

  const gW = S.W_cab - 0.78, gH = 0.24, gY = yHoodF - 0.26;
  k.box([0, gY, S.zNose - 0.01], [gW, gH, 0.05], burnt ? 'soot' : 'gun_black', { lod: 1, rotY: wrecked ? -4 : 0, name: 'grille backing' });
  if (k.lod === 0) {
    for (let i = 0; i < 3; i++) {
      k.box([0, gY + 0.035 + i * 0.07, S.zNose + 0.02], [gW - 0.04, 0.022, 0.022], v === 'ambulance' && !burnt ? 'chrome' : trim, { lod: 0 });
    }
    for (const wx of [-0.42, 0.22]) {
      k.limb([wx, yBelt + 0.01, S.zCabF - 0.02], [wx + 0.42, yBelt + 0.09, S.zCabF - 0.08], 0.014, 'gun_black', { lod: 0, seg: 4 });
    }
  }

  // Front bumper
  const yFBump = Math.max(0.22, yFlr - 0.08);
  k.box([0, yFBump, S.zNose + 0.01], [S.W_cab - 0.04, 0.16, 0.13], bumperMat, {
    lod: 1,
    rotY: bumperSkew,
    name: 'front bumper',
  });
}

// 3. Body walls with rear wheel-arch cutouts, roof, arch flares, rear pillars & taillights
function buildBodyAndRoof(k, c) {
  const { v, S, paint, trim, glassMat, tailMat, catering, burnt, dropY } = c;
  const yFlr = S.yCargoFloor + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yRoof + dropY;
  const roofT = v === 'ambulance' ? 0.08 : 0.07;
  const yWallTop = yTop - roofT;
  const bodyW = S.W;
  const wallT = 0.08;
  const zPillarF = S.zRear + 0.08;
  const rArchR = S.rWheel + 0.09;
  const zArchRF = S.zAxleR + rArchR;
  const zArchRR = S.zAxleR - rArchR;
  const yArchTopR = Math.max(yFlr + 0.06, S.rWheel * 2 + 0.06 + dropY);

  // --- Full roof ---
  if (v === 'ambulance') {
    const boxLen = S.zCabR - S.zRear + 0.02;
    const boxZ = (S.zCabR + 0.02 + S.zRear) / 2;
    k.box([0, yWallTop, boxZ], [bodyW, roofT, boxLen], paint, {
      lod: 2,
      faces: ['+y', '+z', '-z'],
      name: 'box roof',
    });
    k.box([0, yWallTop, boxZ], [bodyW, roofT, boxLen], paint, {
      lod: 1,
      faces: ['+x', '-x', '-y'],
    });
    k.profile([0, 0, 0], [
      [S.zCabR - 0.02, S.yCabRoof + dropY - 0.02],
      [S.zCabR + 0.44, S.yCabRoof + dropY - 0.02],
      [S.zCabR + 0.22, yTop],
      [S.zCabR - 0.02, yTop],
    ], bodyW - 0.14, paint, { lod: 1, rotY: -90, name: 'cab-over fairing' });
    k.box([0, S.yCabRoof + dropY - 0.02, S.zCabR - 0.04], [bodyW - 0.32, yWallTop - (S.yCabRoof + dropY - 0.02), 0.08], paint, {
      lod: 1,
      skip: ['-y', '+y'],
    });
  } else {
    const roofLen = S.zWindTop - S.zRear;
    const roofZ = (S.zWindTop + S.zRear) / 2;
    k.box([0, yWallTop, roofZ], [bodyW - 0.14, roofT, roofLen], paint, {
      lod: 2,
      faces: ['+y', '+z', '-z'],
      name: 'van roof',
    });
    k.box([0, yWallTop, roofZ], [bodyW - 0.14, roofT, roofLen], paint, {
      lod: 1,
      faces: ['+x', '-x', '-y'],
    });
    k.profile([0, 0, 0], [
      [S.zRear + 0.06, yTop - 0.03],
      [S.zWindTop - 0.04, yTop - 0.03],
      [S.zWindTop - 0.18, yTop + 0.02],
      [S.zRear + 0.14, yTop + 0.02],
    ], bodyW - 0.28, paint, { lod: 1, rotY: -90, name: 'roof crown' });

    if (v === 'minivan') {
      for (const sx of [-1, 1]) {
        k.limb([sx * (bodyW / 2 - 0.20), yTop + 0.02, S.zWindTop - 0.26], [sx * (bodyW / 2 - 0.20), yTop + 0.02, S.zRear + 0.24], 0.022, trim, { lod: 1, seg: 5 });
      }
    }
    if (catering) {
      k.cyl([0, yTop + 0.01, -0.85], 0.22, 0.07, 'metal', { lod: 1, seg: 8, name: 'roof vent' });
    }
  }

  // --- Side walls with clean rear wheel-arch cutouts ---
  const xL = -(bodyW / 2 - wallT / 2);
  const xR = bodyW / 2 - wallT / 2;

  // Helper to draw a side wall panel split horizontally at yArchTopR so the rear wheel well is cut out cleanly
  const drawWallWithArch = (xSide, zStart, zEnd, outerFace, innerFace, topY, name) => {
    const fullLen = zStart - zEnd;
    const fullZ = (zStart + zEnd) / 2;
    // Upper band above wheel arch (yArchTopR .. topY) at LOD2
    wallBox(k, [xSide, yArchTopR, fullZ], [wallT, topY - yArchTopR, fullLen], paint, [outerFace, '+y'], [innerFace, '+z', '-z'], name);
    // Lower skirt ahead of rear wheel arch (zArchRF .. zStart)
    if (zStart > zArchRF + 0.04) {
      k.box([xSide, yFlr, (zStart + zArchRF) / 2], [wallT, yArchTopR - yFlr, zStart - zArchRF], paint, { lod: 1, skip: ['+y'] });
    }
    // Lower skirt behind rear wheel arch (zEnd .. zArchRR)
    if (zArchRR > zEnd + 0.04) {
      k.box([xSide, yFlr, (zArchRR + zEnd) / 2], [wallT, yArchTopR - yFlr, zArchRR - zEnd], paint, { lod: 1, skip: ['+y'] });
    }
  };

  if (v === 'minivan') {
    const midLen = S.zCabR - zPillarF;
    const midZ = (S.zCabR + zPillarF) / 2;
    drawWallWithArch(xL, S.zCabR, zPillarF, '-x', '+x', yBelt, 'left lower body');
    drawWallWithArch(xR, S.zSideDoorR, zPillarF, '+x', '-x', yBelt, 'right rear lower');

    // Upper pillars & greenhouse windows (lod 1)
    for (const sx of [-1, 1]) {
      const xW = sx * (bodyW / 2 - 0.04);
      k.limb([xW, yBelt, S.zSideDoorR], [xW, yWallTop, S.zSideDoorR + 0.04], 0.045, 'gun_black', { lod: 1, seg: 6 });
      k.limb([xW, yBelt, zPillarF], [xW, yWallTop, zPillarF + 0.14], 0.055, paint, { lod: 1, seg: 6 });
      k.box([xW, yWallTop - 0.05, midZ], [0.06, 0.05, midLen - 0.12], paint, { lod: 1, skip: ['+y'] });
      if (!burnt && glassMat) {
        const qLen = S.zSideDoorR - zPillarF - 0.18;
        const qZ = (S.zSideDoorR + zPillarF) / 2 + 0.02;
        k.box([sx * (bodyW / 2 - 0.045), yBelt + 0.01, qZ], [0.022, yWallTop - yBelt - 0.07, qLen], glassMat, { lod: 1 });
      }
    }
    if (!burnt && glassMat) {
      k.box([xL, yBelt + 0.01, (S.zSideDoorF + S.zSideDoorR) / 2], [0.022, yWallTop - yBelt - 0.07, S.zSideDoorF - S.zSideDoorR - 0.08], glassMat, { lod: 1 });
    }
  } else {
    const zSideStart = v === 'ambulance' ? S.zCabR - 0.08 : S.zCabR;
    drawWallWithArch(xL, zSideStart, zPillarF, '-x', '+x', yWallTop, 'left body wall');
    drawWallWithArch(xR, S.zSideDoorR, zPillarF, '+x', '-x', yWallTop, 'right rear wall');

    const doorLen = S.zSideDoorF - S.zSideDoorR;
    const doorZ = (S.zSideDoorF + S.zSideDoorR) / 2;
    k.box([xR, yWallTop - 0.12, doorZ], [wallT, 0.12, doorLen], paint, { lod: 1, skip: ['+y'] });

    if (v === 'ambulance') {
      const fLen = zSideStart - S.zSideDoorF;
      if (fLen > 0.05) {
        k.box([xR, yFlr, (zSideStart + S.zSideDoorF) / 2], [wallT, yWallTop - yFlr, fLen], paint, { lod: 1, skip: ['+y'] });
      }
      for (const sx of [-1, 1]) {
        k.box([sx * (bodyW / 2 - 0.08), yFlr, S.zCabR - 0.04], [0.16, yWallTop - yFlr, 0.08], paint, { lod: 1, skip: ['+y'] });
      }
    }
  }

  // --- Rear inner wheel-well housings (visible around rear tire & inside cargo bay) ---
  for (const sx of [-1, 1]) {
    k.box([sx * (bodyW / 2 - 0.22), yFlr + 0.005, S.zAxleR], [0.24, yArchTopR - yFlr, rArchR * 1.9], burnt ? 'soot' : 'gun_black', { lod: 1, skip: ['-y'] });
  }

  // --- Rear corner pillars & taillights ---
  const wallH = yWallTop - yFlr;
  const pillarW = v === 'minivan' ? 0.12 : 0.16;
  for (const sx of [-1, 1]) {
    const xP = sx * (bodyW / 2 - pillarW / 2);
    k.box([xP, yFlr, S.zRear + 0.04], [pillarW, wallH, 0.08], paint, { lod: 1, skip: ['-y', '+y'] });
    const yTL = yFlr + 0.22;
    const tlH = v === 'minivan' ? 0.28 : 0.42;
    k.box([sx * (bodyW / 2 - 0.09), yTL, S.zRear - 0.02], [0.12, tlH, 0.04], tailMat, { lod: 1, name: 'taillight' });
    if (k.lod === 0 && !burnt) {
      k.box([sx * (bodyW / 2 - 0.09), yTL + tlH - 0.10, S.zRear - 0.045], [0.09, 0.07, 0.014], 'light_amber', { lod: 0 });
      k.box([sx * (bodyW / 2 - 0.09), yTL + 0.03, S.zRear - 0.045], [0.09, 0.06, 0.014], 'glass_clear', { lod: 0 });
    }
  }
  k.box([0, yWallTop - 0.11, S.zRear + 0.04], [bodyW - pillarW * 2, 0.11, 0.08], paint, { lod: 1, skip: ['+y'] });

  // --- Wheel arch flares over rear axle & front axle ---
  for (const sx of [-1, 1]) {
    const xArch = sx * (bodyW / 2 - 0.02);
    const archMat = burnt ? 'soot' : v === 'minivan' ? paint : 'plastic_black';
    for (const [az, xF] of [[S.zAxleR, xArch], [S.zAxleF, sx * (S.W_cab / 2 - 0.02)]]) {
      const rA = S.rWheel + 0.08;
      k.profile([xF, 0, 0], [
        [az - rA, S.rWheel + 0.04 + dropY],
        [az - rA * 0.55, S.rWheel * 2 + 0.06 + dropY],
        [az + rA * 0.55, S.rWheel * 2 + 0.06 + dropY],
        [az + rA, S.rWheel + 0.04 + dropY],
        [az + rA * 0.45, S.rWheel * 2 + 0.14 + dropY],
        [az - rA * 0.45, S.rWheel * 2 + 0.14 + dropY],
      ], 0.08, archMat, { lod: 1, rotY: -90, name: 'wheel arch flare' });
    }
    if (v !== 'ambulance' && !burnt && k.lod === 0) {
      k.box([sx * (bodyW / 2 + 0.008), yArchTopR + 0.04, (S.zSideDoorR + zPillarF) / 2], [0.02, 0.07, S.zSideDoorR - zPillarF - 0.16], 'plastic_black', { lod: 0 });
    }
  }
}

// 4. Front cab doors (door_fl, door_fr — hinged behind front wheel arch at zDoorF, opening 0..68 deg)
function buildFrontDoors(k, c) {
  const { v, S, paint, trim, glassMat, burnt, abandoned, dropY } = c;
  const yFlr = S.yFloor + dropY + 0.04;
  const yBelt = S.yBelt + dropY;
  const yCabTop = S.yCabRoof + dropY;
  const doorLen = S.zDoorF - S.zDoorSplit - 0.02;
  const doorZ = (S.zDoorF + S.zDoorSplit) / 2;

  for (const [name, sx, axis] of [
    ['door_fl', -1, [0, 1, 0]],
    ['door_fr', 1, [0, -1, 0]],
  ]) {
    const xDoor = sx * (S.W_cab / 2 - 0.05);
    const pivot = [sx * (S.W_cab / 2 - 0.02), yFlr, S.zDoorF - 0.02];
    const rest = name === 'door_fl' && abandoned ? 32 : 0;

    k.joint(name, { pivot, axis, kind: 'hinge', min: 0, max: 68, rest }, () => {
      wallBox(k, [xDoor, yFlr, doorZ], [0.075, yBelt - yFlr, doorLen], paint, [sx < 0 ? '-x' : '+x', '+y'], [sx < 0 ? '+x' : '-x', '+z', '-z'], name);

      // Door window frame & glass (lod 1)
      k.limb([xDoor, yBelt, S.zDoorF - 0.03], [xDoor, yCabTop - 0.06, S.zDoorF - 0.08], 0.024, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yBelt, S.zDoorSplit + 0.03], [xDoor, yCabTop - 0.06, S.zDoorSplit + 0.03], 0.026, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yCabTop - 0.06, S.zDoorSplit + 0.03], [xDoor, yCabTop - 0.06, S.zDoorF - 0.08], 0.022, paint, { lod: 1, seg: 5 });

      if (!burnt && glassMat) {
        const gLen = doorLen - 0.12;
        k.box([sx * (S.W_cab / 2 - 0.052), yBelt + 0.01, doorZ - 0.02], [0.02, yCabTop - yBelt - 0.09, gLen], glassMat, { lod: 1 });
      }

      // Wing mirrors
      const mirOut = v === 'ambulance' ? 0.14 : 0.08;
      const xMir = sx * (S.W_cab / 2 + mirOut);
      k.limb([xDoor, yBelt + 0.04, S.zDoorF - 0.12], [xMir, yBelt + 0.08, S.zDoorF - 0.16], 0.018, trim, { lod: 1, seg: 5 });
      k.box([xMir, yBelt + 0.01, S.zDoorF - 0.19], [0.08, 0.15, 0.06], paint, { lod: 1 });

      // Door handle & interior card (lod 0)
      if (k.lod === 0) {
        k.box([sx * (S.W_cab / 2 + 0.004), yBelt - 0.14, S.zDoorSplit + 0.14], [0.03, 0.035, 0.13], trim, { lod: 0 });
        k.box([sx * (S.W_cab / 2 - 0.10), yFlr + 0.10, doorZ], [0.03, yBelt - yFlr - 0.16, doorLen - 0.12], burnt ? 'soot' : 'plastic_black', { lod: 0 });
      }
    });
  }
}

// 5. Sliding side door on right (+X) side (slides along -Z)
function buildSideDoor(k, c) {
  const { v, S, paint, trim, glassMat, catering, burnt, dropY } = c;
  const yFlr = S.yCargoFloor + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yRoof + dropY;
  const doorLen = S.zSideDoorF - S.zSideDoorR - 0.02;
  const doorZ = (S.zSideDoorF + S.zSideDoorR) / 2;
  const xDoor = S.W / 2 - 0.04;
  const topY = v === 'minivan' ? yBelt : v === 'ambulance' ? yTop - 0.28 : yTop - 0.18;
  const rest = burnt ? 0.28 : 0;

  if (k.lod === 0) {
    k.box([S.W / 2 + 0.004, yBelt - 0.04, S.zSideDoorR - S.sideSlideMax * 0.48], [0.02, 0.028, S.sideSlideMax], trim, { lod: 0 });
  }

  k.joint('side_door', { pivot: [xDoor, yFlr, doorZ], axis: [0, 0, -1], kind: 'slide', min: 0, max: S.sideSlideMax, rest }, () => {
    wallBox(k, [xDoor, yFlr, doorZ], [0.07, topY - yFlr, doorLen], paint, ['+x', '+y'], ['-x', '+z', '-z'], 'side_door');

    if (v === 'minivan') {
      k.limb([xDoor, yBelt, S.zSideDoorF - 0.03], [xDoor, yTop - 0.08, S.zSideDoorF - 0.03], 0.025, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yBelt, S.zSideDoorR + 0.03], [xDoor, yTop - 0.08, S.zSideDoorR + 0.03], 0.025, 'gun_black', { lod: 1, seg: 5 });
      k.limb([xDoor, yTop - 0.08, S.zSideDoorR + 0.03], [xDoor, yTop - 0.08, S.zSideDoorF - 0.03], 0.024, paint, { lod: 1, seg: 5 });
      if (!burnt && glassMat) {
        k.box([xDoor, yBelt + 0.01, doorZ], [0.022, yTop - yBelt - 0.11, doorLen - 0.10], glassMat, { lod: 1 });
      }
    } else if ((v === 'ambulance' || catering) && !burnt && glassMat) {
      k.box([xDoor, yBelt + 0.16, doorZ], [0.09, 0.44, doorLen * 0.56], glassMat, { lod: 1 });
    }

    if (k.lod === 0) {
      k.box([S.W / 2 + 0.01, yBelt - 0.14, S.zSideDoorF - 0.16], [0.03, 0.04, 0.14], trim, { lod: 0 });
      if (v === 'ambulance') {
        k.box([S.W / 2 + 0.008, yBelt, doorZ], [0.018, 0.18, doorLen - 0.04], c.ambStripe, { lod: 0 });
      }
      if (catering) {
        k.box([xDoor - 0.08, yBelt - 0.02, doorZ], [0.16, 0.035, doorLen - 0.12], 'metal', { lod: 0 });
      }
    }
  });
}

// 6. Twin rear doors (back_l, back_r — hinged at outer rear corners, opening 0..180 deg)
function buildRearDoors(k, c) {
  const { v, S, paint, trim, glassMat, burnt, abandoned, wrecked, dropY } = c;
  const yFlr = S.yCargoFloor + dropY + 0.02;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yRoof + dropY;
  const pillarW = v === 'minivan' ? 0.12 : 0.16;
  const halfSpan = S.W / 2 - pillarW - 0.01;
  const lowerH = v === 'minivan' ? yBelt - yFlr : yTop - yFlr - 0.20;
  const zDoor = S.zRear + 0.04;

  for (const [name, sx, axis] of [
    ['back_l', -1, [0, 1, 0]],
    ['back_r', 1, [0, -1, 0]],
  ]) {
    const pivot = [sx * (S.W / 2 - pillarW), yFlr, S.zRear + 0.01];
    const cx = sx * (halfSpan / 2);
    const rest = name === 'back_r' && abandoned ? 24 : name === 'back_l' && wrecked ? 18 : 0;

    k.joint(name, { pivot, axis, kind: 'hinge', min: 0, max: 180, rest }, () => {
      wallBox(k, [cx, yFlr, zDoor], [halfSpan, lowerH, 0.07], paint, ['-z', '+y'], ['+z', '+x', '-x'], name);

      if (v === 'minivan') {
        const xIn = sx * 0.03, xOut = sx * (halfSpan - 0.03);
        k.limb([xIn, yBelt, zDoor], [xIn, yTop - 0.16, zDoor], 0.025, paint, { lod: 1, seg: 5 });
        k.limb([xOut, yBelt, zDoor], [xOut, yTop - 0.16, zDoor], 0.025, paint, { lod: 1, seg: 5 });
        k.limb([xIn, yTop - 0.16, zDoor], [xOut, yTop - 0.16, zDoor], 0.024, paint, { lod: 1, seg: 5 });
        if (!burnt && glassMat) {
          k.box([cx, yBelt + 0.01, zDoor], [halfSpan - 0.10, yTop - yBelt - 0.19, 0.022], glassMat, { lod: 1 });
        }
      } else if (!burnt && glassMat) {
        k.box([cx, yBelt + 0.18, zDoor], [halfSpan * 0.68, 0.44, 0.09], glassMat, { lod: 1 });
      }

      if (k.lod === 0) {
        k.box([sx * 0.09, yBelt - 0.14, S.zRear - 0.005], [0.04, 0.13, 0.028], trim, { lod: 0 });
        for (const hy of [yFlr + 0.24, yFlr + lowerH - 0.24]) {
          k.box([sx * (halfSpan - 0.01), hy, S.zRear + 0.002], [0.045, 0.055, 0.035], trim, { lod: 0 });
        }
        if (v === 'ambulance') {
          k.box([cx, yBelt, S.zRear - 0.006], [halfSpan - 0.02, 0.18, 0.018], c.ambStripe, { lod: 0 });
        }
      }
    });
  }
}

// 7. Interior: cab seats, dashboard, steering wheel, passenger rows / cargo / catering / ambulance
function buildInterior(k, c) {
  const { v, S, seatMat, catering, burnt, dropY } = c;
  const cabW = S.W_cab - 0.18;
  const yFlr = S.yFloor + dropY + 0.04;
  const yBelt = S.yBelt + dropY;
  const zSeatF = S.zDoorSplit + 0.34;
  const ySeat = yFlr + 0.18;

  for (const sx of [-1, 1]) {
    const seatX = sx * 0.44;
    k.box([seatX, yFlr + 0.06, zSeatF + 0.08], [0.46, 0.13, 0.46], seatMat, { lod: 1 });
    k.profile([seatX, 0, 0], [
      [zSeatF - 0.14, ySeat],
      [zSeatF - 0.04, ySeat],
      [zSeatF - 0.14, ySeat + 0.56],
      [zSeatF - 0.24, ySeat + 0.56],
    ], 0.44, seatMat, { lod: 1, rotY: -90 });
    if (!burnt && k.lod === 0) {
      k.box([seatX, ySeat + 0.58, zSeatF - 0.19], [0.22, 0.16, 0.09], seatMat, { lod: 0 });
    }
  }

  // Dashboard & steering wheel
  const zDash = S.zDoorF - 0.06;
  k.box([0, yBelt - 0.24, zDash], [cabW - 0.22, 0.22, 0.30], burnt ? 'soot' : 'plastic_black', { lod: 1, name: 'dashboard' });
  const swZ = zDash - 0.24, swY = yBelt - 0.05, swR = 0.17;
  k.limb([-0.44, yBelt - 0.15, zDash - 0.06], [-0.44, swY, swZ], 0.024, 'gun_black', { lod: 1, seg: 6 });
  const swSegs = k.lod === 0 ? 10 : 6;
  for (let i = 0; i < swSegs; i++) {
    const a0 = (i / swSegs) * Math.PI * 2, a1 = ((i + 1) / swSegs) * Math.PI * 2;
    k.limb(
      [-0.44 + Math.cos(a0) * swR, swY + Math.sin(a0) * swR * 0.82, swZ - Math.sin(a0) * swR * 0.48],
      [-0.44 + Math.cos(a1) * swR, swY + Math.sin(a1) * swR * 0.82, swZ - Math.sin(a1) * swR * 0.48],
      0.015, 'gun_black', { lod: 1, seg: 5 }
    );
  }

  if (v === 'panel') {
    const bhW = cabW * 0.34;
    const bhX = cabW / 2 - bhW / 2;
    k.box([-bhX, yFlr, S.zCabR], [bhW, yBelt - yFlr + 0.35, 0.05], 'gun_black', { lod: 1 });
    k.box([bhX, yFlr, S.zCabR], [bhW, yBelt - yFlr + 0.35, 0.05], 'gun_black', { lod: 1 });
  }

  if (v === 'minivan') {
    const yRFlr = S.yCargoFloor + dropY + 0.02;
    for (const rz of [-0.36, -1.40]) {
      k.box([0, yRFlr + 0.06, rz + 0.06], [S.W - 0.46, 0.13, 0.44], seatMat, { lod: 1 });
      k.profile([0, 0, 0], [
        [rz - 0.14, yRFlr + 0.18],
        [rz - 0.05, yRFlr + 0.18],
        [rz - 0.13, yRFlr + 0.68],
        [rz - 0.22, yRFlr + 0.68],
      ], S.W - 0.48, seatMat, { lod: 1, rotY: -90 });
    }
  }

  if (v === 'panel' && k.lod === 0) {
    const yCFlr = S.yCargoFloor + dropY;
    if (catering) {
      k.box([-S.W / 2 + 0.34, yCFlr, -1.10], [0.50, 0.86, 2.20], 'metal', { lod: 0, skip: ['-y'] });
      k.box([-S.W / 2 + 0.34, yCFlr + 0.86, -1.10], [0.54, 0.04, 2.24], 'chrome', { lod: 0, skip: ['-y'] });
    } else {
      k.box([-S.W / 2 + 0.26, yCFlr + 0.34, -1.05], [0.34, 0.72, 1.76], 'metal_dark', { lod: 0 });
    }
  }
}

// 8. Wheels & front steering (steer_fl / steer_fr wrap wheel_fl / wheel_fr; wheel_rl / wheel_rr at rear)
function buildWheels(k, c) {
  const { S, burnt, flatFL, seg } = c;
  const xW = S.W_cab / 2 - S.tireW / 2 - 0.02;

  const drawWheel = (name, x, z, isFlat) => {
    const rOuter = burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.09 : S.rWheel;
    const yC = rOuter;
    const xIn = x > 0 ? x - S.tireW / 2 : x + S.tireW / 2;
    const xOut = x > 0 ? x + S.tireW / 2 : x - S.tireW / 2;
    const hubMat = burnt ? 'soot' : 'metal';

    k.joint(name, { pivot: [x, yC, z], axis: [1, 0, 0], kind: 'spin' }, () => {
      k.limb([xIn, yC, z], [xOut, yC, z], rOuter, burnt ? 'soot' : 'tire', { lod: 2, seg, name });
      if (!burnt) {
        const xRim = x > 0 ? xOut + 0.008 : xOut - 0.008;
        k.limb([xIn, yC, z], [xRim, yC, z], rOuter * 0.56, hubMat, { lod: 1, seg: Math.min(seg, 10) });
      }
      if (k.lod === 0) {
        const xCap = x > 0 ? xOut + 0.022 : xOut - 0.022;
        k.limb([xOut, yC, z], [xCap, yC, z], rOuter * 0.22, burnt ? 'rust' : 'metal_dark', { lod: 0, seg: 8 });
        if (!burnt) {
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            const ly = yC + Math.sin(a) * (rOuter - 0.01);
            const lz = z + Math.cos(a) * (rOuter - 0.01);
            k.limb([xIn + (x > 0 ? 0.02 : -0.02), ly, lz], [xOut - (x > 0 ? 0.02 : -0.02), ly, lz], 0.016, 'tire', { lod: 0, seg: 4 });
          }
        }
      }
    });
  };

  for (const [steerName, wheelName, sx, isFlat] of [
    ['steer_fl', 'wheel_fl', -1, flatFL],
    ['steer_fr', 'wheel_fr', 1, false],
  ]) {
    const x = sx * xW;
    const rPivot = burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.09 : S.rWheel;
    k.joint(steerName, { pivot: [x, rPivot, S.zAxleF], axis: [0, 1, 0], kind: 'hinge', min: -35, max: 35, rest: 0 }, () => {
      drawWheel(wheelName, x, S.zAxleF, isFlat);
    });
  }

  drawWheel('wheel_rl', -xW, S.zAxleR, false);
  drawWheel('wheel_rr', xW, S.zAxleR, false);
}

// 9. Ambulance stripe, beacons, medical cabinets, squad bench & wheeled stretcher
function buildAmbulanceKit(k, c) {
  const { S, ambStripe, seatMat, burnt, dropY } = c;
  const yBoxFlr = S.yCargoFloor + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yRoof + dropY;
  const redBeacon = burnt ? 'soot' : 'light_red';
  const blueBeacon = burnt ? 'soot' : 'light_blue';
  const amberBeacon = burnt ? 'soot' : 'light_amber';

  k.box([0, yTop, 1.02], [1.62, 0.16, 0.24], burnt ? 'soot' : 'plastic_white', {
    lod: 2,
    faces: ['+y', '+z', '+x', '-x'],
    name: 'roof lightbar',
  });
  k.box([-0.54, yTop + 0.01, 1.02], [0.46, 0.14, 0.26], redBeacon, { lod: 1 });
  k.box([0.54, yTop + 0.01, 1.02], [0.46, 0.14, 0.26], blueBeacon, { lod: 1 });

  for (const sx of [-1, 1]) {
    k.box([sx * (S.W / 2 + 0.008), yTop - 0.20, S.zRear + 0.24], [0.025, 0.12, 0.22], redBeacon, { lod: 1 });
    k.box([sx * (S.W / 2 + 0.008), yTop - 0.20, S.zCabR - 0.22], [0.025, 0.12, 0.22], blueBeacon, { lod: 1 });
    k.box([sx * 0.72, yTop - 0.18, S.zRear - 0.008], [0.22, 0.11, 0.025], redBeacon, { lod: 1 });
  }
  k.box([0, yTop - 0.18, S.zRear - 0.008], [0.24, 0.11, 0.025], amberBeacon, { lod: 1 });

  k.box([-S.W / 2 - 0.006, yBelt, (S.zCabR + S.zRear) / 2], [0.018, 0.18, S.zCabR - S.zRear - 0.08], ambStripe, { lod: 1 });
  k.box([S.W / 2 + 0.006, yBelt, (S.zSideDoorR + S.zRear) / 2], [0.018, 0.18, S.zSideDoorR - S.zRear - 0.08], ambStripe, { lod: 1 });
  k.box([S.W / 2 + 0.006, yBelt, (S.zCabR + S.zSideDoorF) / 2], [0.018, 0.18, Math.max(0.06, S.zCabR - S.zSideDoorF - 0.02)], ambStripe, { lod: 1 });

  k.box([-S.W / 2 + 0.28, yBoxFlr, -1.25], [0.38, 1.55, 2.70], burnt ? 'soot' : 'plastic_white', { lod: 1, skip: ['-y'] });
  k.box([-S.W / 2 + 0.48, yBoxFlr + 0.84, -1.25], [0.02, 0.04, 2.66], burnt ? 'soot' : 'plastic_blue', { lod: 0 });
  k.box([S.W / 2 - 0.30, yBoxFlr, -1.55], [0.42, 0.42, 2.10], seatMat, { lod: 1, skip: ['-y'] });

  const stX = -0.10, stZ = -1.48;
  k.box([stX, yBoxFlr + 0.32, stZ], [0.58, 0.07, 1.88], burnt ? 'soot' : 'metal', { lod: 1 });
  k.box([stX, yBoxFlr + 0.39, stZ], [0.54, 0.11, 1.82], burnt ? 'soot' : 'plastic_orange', { lod: 1, skip: ['-y'], name: 'stretcher pad' });
  if (k.lod === 0) {
    for (const lz of [stZ - 0.65, stZ + 0.65]) {
      for (const lx of [stX - 0.22, stX + 0.22]) {
        k.limb([lx, yBoxFlr, lz], [lx, yBoxFlr + 0.32, lz], 0.018, 'metal', { lod: 0, seg: 6 });
      }
    }
    for (const rx of [stX - 0.29, stX + 0.29]) {
      k.limb([rx, yBoxFlr + 0.56, stZ - 0.55], [rx, yBoxFlr + 0.56, stZ + 0.55], 0.016, 'chrome', { lod: 0, seg: 6 });
    }
  }
}

// 10. State dressing (dirty / wrecked / burnt / abandoned)
function buildStateDress(k, c) {
  const { S, dirty, wrecked, burnt, abandoned, dropY } = c;
  if (k.lod !== 0) return;

  if (dirty || abandoned) {
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 + 0.012), S.yFloor + 0.04 + dropY, (S.zSideDoorR + S.zRear) / 2], [0.02, 0.16, 1.1], 'soil', { lod: 0, skip: [sx < 0 ? '+x' : '-x'] });
    }
    if (abandoned) {
      k.box([0, S.yRoof + 0.026 + dropY, -0.5], [S.W - 0.54, 0.014, 1.6], 'tan', { lod: 0, skip: ['-y'] });
    }
  }
  if (wrecked) {
    k.box([-S.W_cab / 2 + 0.04, S.yBelt - 0.22, S.zNose - 0.32], [0.07, 0.18, 0.48], 'rust', { lod: 0, rotY: 5 });
  }
  if (burnt) {
    k.box([0.14, S.yRoof + 0.01 + dropY, -0.3], [0.75, 0.014, 1.1], 'rust', { lod: 0, skip: ['-y'] });
  }
}

// 11. Named anchors (identical across all 3 LODs)
function emitAnchors(k, c) {
  const { v, S, dropY } = c;
  const yFlr = S.yFloor + dropY + 0.04;
  const ySeat = yFlr + 0.22;
  const zSeatF = S.zDoorSplit + 0.34;
  const zDoorMid = (S.zDoorF + S.zDoorSplit) / 2;
  const zSideMid = (S.zSideDoorF + S.zSideDoorR) / 2;
  const yCFlr = S.yCargoFloor + dropY;
  const xHL = S.W_cab / 2 - 0.24;
  const yHL = S.yBelt + dropY - 0.18;
  const xTL = S.W / 2 - 0.09;
  const yTL = yCFlr + 0.36;

  k.point('seat_driver', [-0.44, ySeat, zSeatF], [0, 0, 1]);
  k.point('seat_front', [0.44, ySeat, zSeatF], [0, 0, 1]);
  k.point('enter_fl', [-S.W_cab / 2 - 0.55, 0, zDoorMid], [1, 0, 0]);
  k.point('enter_fr', [S.W_cab / 2 + 0.55, 0, zDoorMid], [-1, 0, 0]);
  k.point('enter_side', [S.W / 2 + 0.58, 0, zSideMid], [-1, 0, 0]);
  k.point('enter_back', [0, 0, S.zRear - 0.65], [0, 0, 1]);
  k.point('cargo', [0, yCFlr, (S.zCabR + S.zRear) / 2], [0, 0, 1]);
  k.point('light_head_l', [-xHL, yHL, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_head_r', [xHL, yHL, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_tail_l', [-xTL, yTL, S.zRear - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('light_tail_r', [xTL, yTL, S.zRear - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('exhaust', [-S.W_cab / 2 + 0.32, Math.max(0.14, S.yFloor - 0.14 + dropY), S.zRear + 0.02], [0, -0.1, -1]);

  if (v === 'ambulance') {
    k.point('light_roof', [0, S.yRoof + 0.16 + dropY, 1.02], [0, 0, 1], { kind: 'light', cone: 120 });
    k.point('stretcher', [-0.10, yCFlr + 0.50, -1.48], [0, 0, 1]);
  }
}
