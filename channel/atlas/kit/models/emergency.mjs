// Ground vehicle (kit v2, docs/item-models.md): Heavy emergency & tactical vehicle family (fire_engine, riot_van, water_cannon, swat).
// Frame: ground vehicle_large — y = 0 at tyre bottoms, centred on X and Z, nose faces +Z, +X = right seen from front (-X = FL/driver, +X = FR).
export const meta = {
  id: 'emergency',
  kit: 2,
  group: 'vehicle_large',
  title: 'Fire engine / riot van / water cannon',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['fire_engine', 'riot_van', 'water_cannon', 'swat'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'fire_engine', state: 'clean', lights_on: true, seed: 1 },
  anchors: ['seat_driver', 'enter_fl', 'enter_back', 'light_roof', 'light_head_l', 'light_head_r'],
  samples: [
    { name: 'fire engine, clean', variant: 'fire_engine', state: 'clean', lights_on: true, seed: 1 },
    { name: 'riot van, clean', variant: 'riot_van', state: 'clean', lights_on: true, seed: 2 },
    { name: 'water cannon, clean', variant: 'water_cannon', state: 'clean', lights_on: true, seed: 3 },
    { name: 'swat bearcat, clean', variant: 'swat', state: 'clean', lights_on: true, seed: 4 },
    { name: 'fire engine, wrecked', variant: 'fire_engine', state: 'wrecked', lights_on: false, seed: 5 },
    { name: 'swat bearcat, burnt', variant: 'swat', state: 'burnt', lights_on: false, seed: 6 },
  ],
};

const SPECS = {
  fire_engine: {
    W: 2.50, W_cab: 2.46, H: 3.30, L: 10.00,
    rWheel: 0.50, tireW: 0.30, dualRear: true,
    yFloor: 0.72, yBelt: 1.56, yCabRoof: 2.86, yBodyTop: 2.74,
    zNose: 4.96, zCabF: 4.90, zWindTop: 4.66, zDoorF: 4.60, zDoorSplit: 3.55, zCabR: 2.15,
    zBodyF: 2.02, zBodyR: -4.92,
    zAxleF: 3.45, zAxleR: -1.75, zAxleR2: -3.05,
    zRoofLight: 4.32,
  },
  riot_van: {
    W: 2.30, W_cab: 2.26, H: 2.80, L: 6.50,
    rWheel: 0.44, tireW: 0.28, dualRear: false,
    yFloor: 0.54, yBelt: 1.36, yCabRoof: 2.56, yBodyTop: 2.56,
    zNose: 3.22, zCabF: 2.66, zWindTop: 2.08, zDoorF: 2.22, zDoorSplit: 1.18, zCabR: 1.12,
    zBodyF: 1.10, zBodyR: -3.22,
    zAxleF: 2.06, zAxleR: -1.78,
    zRoofLight: 1.80,
  },
  water_cannon: {
    W: 2.55, W_cab: 2.48, H: 3.60, L: 9.00,
    rWheel: 0.52, tireW: 0.34, dualRear: true,
    yFloor: 0.86, yBelt: 1.72, yCabRoof: 3.04, yBodyTop: 3.00,
    zNose: 4.38, zCabF: 4.32, zWindTop: 3.92, zDoorF: 4.02, zDoorSplit: 2.94, zCabR: 1.85,
    zBodyF: 1.74, zBodyR: -4.44,
    zAxleF: 2.95, zAxleR: -1.65, zAxleR2: -2.90,
    zRoofLight: 3.56,
  },
  swat: {
    W: 2.50, W_cab: 2.44, H: 2.90, L: 6.50,
    rWheel: 0.50, tireW: 0.34, dualRear: false,
    yFloor: 0.72, yBelt: 1.54, yCabRoof: 2.58, yBodyTop: 2.58,
    zNose: 3.20, zCabF: 2.18, zWindTop: 1.62, zDoorF: 1.92, zDoorSplit: 0.90, zCabR: 0.86,
    zBodyF: 0.84, zBodyR: -3.22,
    zAxleF: 2.02, zAxleR: -1.80,
    zRoofLight: 1.38,
  },
};

export function build(k, p) {
  const v = SPECS[p.variant] ? p.variant : 'fire_engine';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const burnt = st === 'burnt';
  const wrecked = st === 'wrecked';
  const dirty = st === 'dirty';
  const seg = [12, 8, 5][k.lod];

  // Seeded paint choices outside any LOD branch
  const riotPaint = k.pick(['car_11', 'car_2', 'car_4'], 'riot van paint');
  const cannonPaint = k.pick(['car_11', 'car_2', 'gun_black', 'plastic_white'], 'water cannon paint');
  const swatPaint = k.pick(['gun_black', 'gun_metal', 'olive'], 'swat paint');

  const cleanPaint = v === 'fire_engine' ? 'plastic_red' : v === 'riot_van' ? riotPaint : v === 'water_cannon' ? cannonPaint : swatPaint;
  const cleanAccent = v === 'fire_engine' ? 'plastic_white' : v === 'riot_van' ? 'plastic_white' : v === 'water_cannon' ? 'gun_black' : 'gun_black';

  const paint = burnt ? 'soot' : cleanPaint;
  const accentMat = burnt ? 'soot' : cleanAccent;
  const trim = burnt ? 'soot' : 'metal_dark';
  const metalMat = burnt ? 'soot' : v === 'fire_engine' ? 'chrome' : 'metal';
  const chassisMat = burnt ? 'soot' : 'gun_black';
  const armorMat = burnt ? 'soot' : 'gun_black';
  const glassMat = burnt ? null : (dirty || v === 'swat') ? 'glass_dark' : 'glass_clear';
  const lightsOn = !!p.lights_on && !burnt && !wrecked;
  const headMat = burnt ? 'soot' : lightsOn ? 'lamp_glow' : 'lens';
  const tailMat = burnt ? 'soot' : lightsOn ? 'tail' : 'plastic_red';
  const beaconRed = burnt ? 'soot' : wrecked ? 'plastic_red' : lightsOn ? 'light_red' : 'plastic_red';
  const beaconBlue = burnt ? 'soot' : wrecked ? 'plastic_blue' : lightsOn ? 'light_blue' : 'plastic_blue';
  const beaconAmber = burnt ? 'soot' : wrecked ? 'plastic_orange' : lightsOn ? 'light_amber' : 'plastic_orange';
  const seatMat = burnt ? 'soot' : 'gun_black';

  // Burnt: tyres burned off -> bare metal rims (0.62 * rWheel) sit on y = 0
  const rRim = S.rWheel * 0.62;
  const dropY = burnt ? -(S.rWheel - rRim) : 0;
  const flatFL = wrecked;

  const ctx = {
    v, S, st, burnt, wrecked, dirty, seg, lightsOn,
    paint, accentMat, trim, metalMat, chassisMat, armorMat, glassMat,
    headMat, tailMat, beaconRed, beaconBlue, beaconAmber, seatMat,
    dropY, flatFL,
  };

  buildChassis(k, ctx);
  if (v === 'fire_engine') buildFireEngine(k, ctx);
  else if (v === 'riot_van') buildRiotVan(k, ctx);
  else if (v === 'water_cannon') buildWaterCannon(k, ctx);
  else buildSwat(k, ctx);

  buildCabDoors(k, ctx);
  buildWheels(k, ctx);
  buildStateDress(k, ctx);
  emitAnchors(k, ctx);
}

// Helper: draw box with explicit LOD2 outer faces and LOD1 remaining faces
function wallBox(k, at, size, mat, lod2Faces, lod1Faces, name) {
  k.box(at, size, mat, { lod: 2, faces: lod2Faces, name });
  k.box(at, size, mat, { lod: 1, faces: lod1Faces });
}

// 1. Shared heavy chassis rails, axles, undercarriage & rear bumper
function buildChassis(k, c) {
  const { v, S, burnt, wrecked, chassisMat, armorMat, metalMat, trim, dropY, seg } = c;
  const yRailTop = S.yFloor + 0.02 + dropY;
  const railH = 0.18;
  const railY = Math.max(0.18, yRailTop - railH);
  const z0 = S.zBodyR + 0.10;
  const z1 = S.zNose - 0.10;
  const cW = S.W_cab - 0.80;

  // LOD2 chassis spine connecting front and rear
  k.box([0, railY + 0.02, (z0 + z1) / 2], [cW * 0.72, railH - 0.04, z1 - z0], chassisMat, {
    lod: 2,
    faces: ['+y', '+z', '-z'],
    name: 'chassis spine',
  });

  // Heavy twin frame rails (lod 1)
  for (const sx of [-1, 1]) {
    k.box([sx * (cW * 0.42), railY, (z0 + z1) / 2], [0.10, railH, z1 - z0], chassisMat, { lod: 1 });
  }

  // Axles, differentials & driveshaft (lod 0)
  if (k.lod === 0) {
    const axles = [S.zAxleF, S.zAxleR];
    if (S.zAxleR2 !== undefined) axles.push(S.zAxleR2);
    const yr = S.rWheel + dropY;
    for (const az of axles) {
      k.limb([-S.W / 2 + 0.30, yr, az], [S.W / 2 - 0.30, yr, az], 0.055, chassisMat, { lod: 0, seg: 6 });
      k.ball([0, yr, az], 0.12, chassisMat, { lod: 0, squash: [1.1, 1, 1.2] });
    }
    k.limb([0, yr, S.zAxleR], [0, yr + 0.05, S.zCabR], 0.045, chassisMat, { lod: 0, seg: 6 });
  }

  // Rear heavy bumper / step tailboard
  const bumpY = Math.max(0.28, railY - 0.06);
  const bumpMat = v === 'fire_engine' ? metalMat : armorMat;
  k.box([0, bumpY, S.zBodyR - 0.06], [S.W - 0.06, 0.18, 0.16], bumpMat, { lod: 1, name: 'rear bumper' });

  // Under-cab entry steps
  for (const sx of [-1, 1]) {
    const stepX = sx * (S.W_cab / 2 - 0.04);
    const stepZ = (S.zDoorF + S.zDoorSplit) / 2;
    k.box([stepX, Math.max(0.24, S.yFloor - 0.22 + dropY), stepZ], [0.16, 0.04, 0.72], metalMat, { lod: 1 });
  }

  // Exhaust pipe under/behind chassis (lod 0)
  if (k.lod === 0 && !burnt) {
    k.limb([S.W / 2 - 0.32, railY + 0.06, S.zCabR - 0.1], [S.W / 2 - 0.32, railY + 0.04, S.zBodyR + 0.04], 0.042, trim, { lod: 0, seg: Math.min(seg, 6) });
  }

  // Front bumper (skewed on wrecked)
  const frontBumpSkew = wrecked ? 7 : 0;
  const fBumpZ = S.zNose + 0.03;
  if (v === 'fire_engine') {
    k.box([0, bumpY, fBumpZ + 0.04], [S.W_cab + 0.04, 0.26, 0.24], metalMat, { lod: 1, rotY: frontBumpSkew, name: 'chrome front bumper' });
  } else {
    k.box([0, bumpY, fBumpZ], [S.W_cab + 0.04, 0.26, 0.18], armorMat, { lod: 1, rotY: frontBumpSkew, name: 'front bumper' });
  }
}

// Helper: shared cab interior (seats, dash, steering wheel)
function drawCabInterior(k, c, { seatX = 0.56, zSeat, zDash, twoRows = false }) {
  const { S, burnt, seatMat, dropY } = c;
  const yFlr = S.yFloor + 0.02 + dropY;
  const ySeat = yFlr + 0.26;
  const yBelt = S.yBelt + dropY;
  const cabW = S.W_cab - 0.24;

  // Cab floor & dash
  k.box([0, yFlr - 0.02, (S.zCabF + S.zCabR) / 2], [cabW, 0.04, S.zCabF - S.zCabR - 0.12], burnt ? 'soot' : 'gun_black', { lod: 1, skip: ['-y'] });
  k.box([0, yBelt - 0.28, zDash], [cabW - 0.12, 0.26, 0.32], burnt ? 'soot' : 'plastic_black', { lod: 1, name: 'dashboard' });

  // Front driver & officer seats
  const rows = twoRows ? [zSeat, zSeat - 0.92] : [zSeat];
  for (const rz of rows) {
    for (const sx of [-1, 1]) {
      const sxPos = sx * seatX;
      k.box([sxPos, yFlr + 0.06, rz + 0.06], [0.50, 0.16, 0.48], seatMat, { lod: 1 });
      k.profile([sxPos, 0, 0], [
        [rz - 0.14, ySeat - 0.04],
        [rz - 0.03, ySeat - 0.04],
        [rz - 0.12, ySeat + 0.64],
        [rz - 0.23, ySeat + 0.64],
      ], 0.46, seatMat, { lod: 1, rotY: -90 });
      if (k.lod === 0 && !burnt) {
        k.box([sxPos, ySeat + 0.66, rz - 0.18], [0.22, 0.14, 0.09], seatMat, { lod: 0 });
      }
    }
  }

  // Steering column & wheel
  const swZ = zDash - 0.26;
  const swY = yBelt - 0.04;
  const swR = 0.20;
  k.limb([-seatX, yBelt - 0.22, zDash - 0.04], [-seatX, swY, swZ], 0.028, 'gun_black', { lod: 1, seg: 6 });
  const swSegs = k.lod === 0 ? 10 : 6;
  for (let i = 0; i < swSegs; i++) {
    const a0 = (i / swSegs) * Math.PI * 2;
    const a1 = ((i + 1) / swSegs) * Math.PI * 2;
    k.limb(
      [-seatX + Math.cos(a0) * swR, swY + Math.sin(a0) * swR * 0.72, swZ - Math.sin(a0) * swR * 0.68],
      [-seatX + Math.cos(a1) * swR, swY + Math.sin(a1) * swR * 0.72, swZ - Math.sin(a1) * swR * 0.68],
      0.016, 'gun_black', { lod: 1, seg: 5 }
    );
  }
}

// Helper: shared twin emergency roof lightbar
function drawLightbar(k, c, { yRoof, zBar, wBar = 1.48, leftMat, midMat, rightMat }) {
  const { trim, burnt } = c;
  k.box([0, yRoof + 0.02, zBar], [wBar + 0.06, 0.04, 0.30], trim, { lod: 1, skip: ['-y'] });
  const podW = wBar / 3;
  k.box([-podW, yRoof + 0.06, zBar], [podW - 0.02, 0.12, 0.26], burnt ? 'soot' : leftMat, { lod: 2, name: 'beacon left' });
  k.box([0, yRoof + 0.06, zBar], [podW - 0.02, 0.12, 0.26], burnt ? 'soot' : midMat, { lod: 2, name: 'beacon center' });
  k.box([podW, yRoof + 0.06, zBar], [podW - 0.02, 0.12, 0.26], burnt ? 'soot' : rightMat, { lod: 2, name: 'beacon right' });
}

// Helper: shared windshield (intact, shattered in wrecked, open frame in burnt)
function drawWindshield(k, c, { w, yBot, yTop, zBot, zTop }) {
  const { burnt, wrecked, glassMat, paint } = c;
  if (burnt) {
    k.limb([-w / 2 + 0.06, yBot, zBot], [-w / 2 + 0.06, yTop, zTop], 0.04, paint, { lod: 2, seg: 4, caps: false });
    k.limb([w / 2 - 0.06, yBot, zBot], [w / 2 - 0.06, yTop, zTop], 0.04, paint, { lod: 2, seg: 4, caps: false });
    return;
  }
  if (wrecked) {
    k.profile([-w * 0.24, 0, 0], [
      [zBot - 0.02, yBot],
      [zBot + 0.02, yBot],
      [zTop + 0.02, yTop],
      [zTop - 0.02, yTop],
    ], w * 0.44, 'glass_dark', { lod: 2, rotY: -90, name: 'shattered windshield' });
    k.profile([w * 0.26, 0, 0], [
      [zBot - 0.02, yBot],
      [zBot + 0.02, yBot],
      [zBot - 0.18, yBot + 0.34],
    ], w * 0.36, 'glass_dark', { lod: 0, rotY: -90 });
  } else {
    k.profile([0, 0, 0], [
      [zBot - 0.02, yBot],
      [zBot + 0.02, yBot],
      [zTop + 0.02, yTop],
      [zTop - 0.02, yTop],
    ], w, glassMat, { lod: 2, rotY: -90, name: 'windshield' });
  }
}

// ============================================================================
// VARIANT 1: FIRE ENGINE (2.50 x 3.30 x 10.00 m) — cab-forward pumper + aerial ladder
// ============================================================================
function buildFireEngine(k, c) {
  const { S, paint, accentMat, trim, metalMat, chassisMat, armorMat, glassMat, headMat, tailMat, beaconRed, beaconBlue, beaconAmber, burnt, wrecked, dropY, seg } = c;
  const yFlr = S.yFloor + 0.02 + dropY;
  const yBelt = S.yBelt + dropY;
  const yCabTop = S.yCabRoof + dropY;
  const yBodyTop = S.yBodyTop + dropY;
  const cabW = S.W_cab;

  // --- Forward cab lower nose & crew cab shell (leaves door bay open so door_fl/fr swing cleanly & show interior) ---
  const noseMidZ = (S.zNose + S.zDoorF) / 2;
  const noseLen = S.zNose - S.zDoorF;
  k.box([0, yFlr, noseMidZ], [cabW - 0.04, yBelt - yFlr, noseLen], paint, { lod: 2, faces: ['+z', '+x', '-x', '+y'], name: 'fire cab nose' });
  const crewLen = S.zDoorSplit - S.zCabR;
  const crewZ = (S.zDoorSplit + S.zCabR) / 2;
  k.box([0, yFlr, crewZ], [cabW - 0.04, yBelt - yFlr, crewLen], paint, { lod: 2, faces: ['+x', '-x', '+y'], name: 'crew cab lower' });
  k.box([0, yBelt, S.zCabR + 0.06], [cabW - 0.08, yCabTop - yBelt - 0.14, 0.08], paint, { lod: 2, faces: ['+z', '-z'] });
  for (const sx of [-1, 1]) {
    k.box([sx * (cabW / 2 - 0.06), yBelt, crewZ], [0.10, yCabTop - yBelt - 0.12, crewLen], paint, { lod: 2, faces: ['+x', '-x'] });
    if (!burnt && glassMat) {
      k.box([sx * (cabW / 2 + 0.002), yBelt + 0.12, crewZ], [0.022, 0.70, crewLen - 0.34], glassMat, { lod: 1, name: 'crew cab window' });
    }
  }
  // Cab roof (white cap — traditional fire engine two-tone cab roof, no stripes!)
  k.box([0, yCabTop - 0.10, (S.zWindTop + S.zCabR) / 2], [cabW - 0.06, 0.12, S.zWindTop - S.zCabR], accentMat, { lod: 2, name: 'cab roof cap' });

  // Windshield & A-pillars
  drawWindshield(k, c, { w: cabW - 0.16, yBot: yBelt - 0.01, yTop: yCabTop - 0.10, zBot: S.zCabF - 0.01, zTop: S.zWindTop });
  for (const sx of [-1, 0, 1]) {
    const xp = sx * (cabW / 2 - 0.05);
    k.limb([xp, yBelt, S.zCabF], [xp, yCabTop - 0.08, S.zWindTop], sx === 0 ? 0.036 : 0.048, paint, { lod: 1, seg: 6 });
  }

  // Front grille, twin quad headlights & emergency flashers
  k.box([0, yFlr + 0.14, S.zNose + 0.005], [1.14, 0.56, 0.04], chassisMat, { lod: 1, skip: ['-z'] });
  k.box([0, yFlr + 0.12, S.zNose + 0.025], [1.18, 0.60, 0.028], metalMat, { lod: 1, skip: ['-z'] });
  if (k.lod === 0) {
    for (let i = 0; i < 4; i++) {
      k.box([0, yFlr + 0.20 + i * 0.12, S.zNose + 0.055], [1.08, 0.03, 0.024], metalMat, { lod: 0, skip: ['-z'] });
    }
  }
  for (const sx of [-1, 1]) {
    const hx = sx * (cabW / 2 - 0.30);
    k.box([hx, yFlr + 0.34, S.zNose + 0.015], [0.38, 0.20, 0.04], metalMat, { lod: 1, skip: ['-z'] });
    k.box([hx, yFlr + 0.36, S.zNose + 0.042], [0.32, 0.14, 0.03], wrecked && sx === -1 ? 'gun_black' : headMat, { lod: 1, skip: ['-z'] });
    k.box([hx, yFlr + 0.58, S.zNose + 0.020], [0.22, 0.11, 0.03], sx < 0 ? beaconRed : beaconBlue, { lod: 1, skip: ['-z'] });
  }

  // Roof emergency lightbar + front ladder cradle support
  drawLightbar(k, c, { yRoof: yCabTop + 0.02, zBar: S.zRoofLight, wBar: 1.72, leftMat: beaconRed, midMat: accentMat, rightMat: beaconBlue });
  k.box([0, yCabTop + 0.02, 3.35], [0.74, 0.16, 0.18], trim, { lod: 1, name: 'ladder cradle' });

  // Cab interior (two rows for crew)
  drawCabInterior(k, c, { seatX: 0.58, zSeat: S.zDoorSplit + 0.36, zDash: S.zCabF - 0.24, twoRows: true });

  // --- Rear Pumper Body & Roller Lockers ---
  const bodyLen = S.zBodyF - S.zBodyR;
  const bodyMidZ = (S.zBodyF + S.zBodyR) / 2;
  const bodyH = yBodyTop - yFlr;

  // Main body hull (lod 2 outer walls; leaves open rear bay for back_doors!)
  const wallT = 0.22;
  const sideMidZ = (S.zBodyF + S.zBodyR + 0.18) / 2;
  const sideLen = bodyLen - 0.18;
  for (const sx of [-1, 1]) {
    wallBox(k, [sx * (S.W / 2 - wallT / 2), yFlr, sideMidZ], [wallT, bodyH, sideLen], paint, [sx > 0 ? '+x' : '-x', '+y'], [sx > 0 ? '-x' : '+x', '+z', '-z'], 'pumper side body');
  }
  wallBox(k, [0, yFlr, S.zBodyF - 0.12], [S.W - 0.44, bodyH, 0.24], paint, ['+z'], ['-z'], 'pumper front bulkhead');
  // Top deck bed over hose/pump compartments
  k.box([0, yBodyTop - 0.14, bodyMidZ], [S.W - 0.44, 0.14, bodyLen], metalMat, { lod: 2, faces: ['+y'], name: 'hose deck' });
  // Internal floor & stowed red hose coils visible when back_doors opens
  k.box([0, yFlr + 0.04, bodyMidZ], [S.W - 0.48, 0.08, bodyLen - 0.24], trim, { lod: 1 });
  if (!burnt) {
    for (const hx of [-0.45, 0, 0.45]) {
      k.limb([hx, yFlr + 0.34, S.zBodyR + 0.55], [hx, yFlr + 0.34, S.zBodyR + 1.85], 0.16, 'plastic_red', { lod: 1, seg: Math.min(seg, 8) });
    }
  }

  // Side roller-shutter equipment bays & midship pump control panel (lod 1 / lod 0)
  const bayZs = [1.05, -0.35, -3.95];
  for (const sx of [-1, 1]) {
    const xBay = sx * (S.W / 2 + 0.015);
    // Midship pump panel at z = 1.05
    k.box([xBay, yFlr + 0.28, 1.05], [0.03, 1.15, 1.12], metalMat, { lod: 1, skip: [sx > 0 ? '-x' : '+x'], name: 'pump panel' });
    // Rear locker roller doors
    for (const bz of [-0.35, -3.95]) {
      k.box([xBay, yFlr + 0.22, bz], [0.03, 1.38, 1.24], metalMat, { lod: 1, skip: [sx > 0 ? '-x' : '+x'], name: 'equipment locker' });
      if (k.lod === 0) {
        for (let r = 0; r < 5; r++) {
          k.box([sx * (S.W / 2 + 0.038), yFlr + 0.34 + r * 0.26, bz], [0.016, 0.03, 1.14], trim, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
        }
      }
    }
    // Side wheel arch flare over dual rear axles
    k.box([sx * (S.W / 2 + 0.028), yFlr + 0.34, (S.zAxleR + S.zAxleR2) / 2], [0.056, 0.14, 2.35], armorMat, { lod: 1, skip: [sx > 0 ? '-x' : '+x'] });
    // Grab rails along rear tailboard & side pump
    if (k.lod <= 1) {
      k.limb([sx * (S.W / 2 + 0.06), yFlr + 0.45, S.zBodyR - 0.02], [sx * (S.W / 2 + 0.06), yBodyTop - 0.16, S.zBodyR - 0.02], 0.022, metalMat, { lod: 1, seg: 6 });
    }
    // Rear taillights & rear upper corner beacons
    k.box([sx * (S.W / 2 - 0.16), yFlr + 0.24, S.zBodyR - 0.02], [0.16, 0.38, 0.04], tailMat, { lod: 1 });
    k.box([sx * (S.W / 2 - 0.14), yBodyTop - 0.02, S.zBodyR + 0.12], [0.18, 0.16, 0.18], sx < 0 ? beaconRed : beaconAmber, { lod: 1 });
  }

  // Side coiled fire hose reel on driver (-X) pump bay (`hose` anchor sits right here!)
  const hoseX = -S.W / 2 - 0.08;
  const hoseY = yFlr + 0.72;
  const hoseZ = 1.05;
  const hoseMat = burnt ? 'soot' : 'plastic_yellow';
  const ringSegs = k.lod === 0 ? 10 : 6;
  for (let i = 0; i < ringSegs; i++) {
    const a0 = (i / ringSegs) * Math.PI * 2;
    const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
    k.limb(
      [hoseX, hoseY + Math.sin(a0) * 0.22, hoseZ + Math.cos(a0) * 0.22],
      [hoseX, hoseY + Math.sin(a1) * 0.22, hoseZ + Math.cos(a1) * 0.22],
      0.048, hoseMat, { lod: 1, seg: 5, name: 'coiled fire hose' }
    );
  }
  k.limb([hoseX + 0.06, hoseY, hoseZ], [hoseX - 0.03, hoseY, hoseZ], 0.14, trim, { lod: 1, seg: 8 });
  k.limb([hoseX - 0.03, hoseY, hoseZ], [hoseX - 0.10, hoseY, hoseZ], 0.055, burnt ? 'soot' : 'brass', { lod: 0, seg: 8, name: 'hose brass coupling' });
  if (k.lod === 0 && !burnt) {
    // Pump gauges & valve handles on driver pump panel + hydrant intake on right side
    for (let g = 0; g < 3; g++) {
      k.limb([-S.W / 2 - 0.03, yFlr + 1.24, 0.72 + g * 0.26], [-S.W / 2 - 0.05, yFlr + 1.24, 0.72 + g * 0.26], 0.055, 'plastic_white', { lod: 0, seg: 8 });
    }
    k.limb([S.W / 2 + 0.02, yFlr + 0.65, 1.05], [S.W / 2 + 0.09, yFlr + 0.65, 1.05], 0.09, 'brass', { lod: 0, seg: 8, name: 'hydrant intake' });
  }

  // --- Rear Compartment Lift Hatch (`back_doors`, top-hinged 0..95 deg) ---
  const hatchW = S.W - wallT * 2 - 0.04;
  const hatchH = bodyH - 0.24;
  const hatchPivotY = yBodyTop - 0.16;
  k.joint('back_doors', { pivot: [0, hatchPivotY, S.zBodyR + 0.04], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 95, rest: 0 }, () => {
    wallBox(k, [0, yFlr + 0.06, S.zBodyR + 0.06], [hatchW, hatchH, 0.08], metalMat, ['-z'], ['+z', '+x', '-x', '+y', '-y'], 'rear hose bay shutter');
    if (k.lod === 0) {
      for (let r = 0; r < 5; r++) {
        k.box([0, yFlr + 0.24 + r * 0.28, S.zBodyR + 0.01], [hatchW - 0.14, 0.035, 0.024], trim, { lod: 0, skip: ['+z'] });
      }
      k.box([0, yFlr + 0.12, S.zBodyR + 0.01], [0.36, 0.05, 0.03], trim, { lod: 0, skip: ['+z'] });
    }
  });

  // --- Roof Turntable & Aerial Ladder (`ladder` joint, 0..65 deg upward) ---
  const pedZ = -2.75;
  const pedY = yBodyTop;
  const pedH = 0.26;
  k.cyl([0, pedY, pedZ], 0.62, pedH, trim, { lod: 2, seg: Math.min(seg, 8), name: 'ladder turntable' });
  k.joint('ladder', { pivot: [0, pedY + pedH + 0.04, pedZ], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 65, rest: 0 }, () => {
    const lY = pedY + pedH + 0.08;
    const zBack = -3.45;
    const zTip = 4.10;
    const halfW = 0.36;
    // Main left/right lattice rails (lod 2 silhouette with crisp contrast!)
    const railMat = burnt ? 'soot' : 'metal';
    for (const sx of [-1, 1]) {
      k.limb([sx * halfW, lY, zBack], [sx * halfW, lY, zTip], 0.056, railMat, { lod: 2, seg: Math.min(seg, 5), name: 'aerial ladder rail' });
      // Upper truss chord & diagonal web struts (lod 1 / lod 0)
      k.limb([sx * halfW, lY + 0.24, zBack + 0.25], [sx * halfW, lY + 0.20, zTip - 0.15], 0.034, railMat, { lod: 1, seg: 5 });
      if (k.lod === 0) {
        for (let z = zBack + 0.4; z < zTip - 0.4; z += 0.65) {
          k.limb([sx * halfW, lY, z], [sx * halfW, lY + 0.21, z + 0.32], 0.020, railMat, { lod: 0, seg: 4 });
        }
      }
    }
    // Primary cross rungs (2 at lod 2 so ladder reads unmistakably far away, full set at lod 0)
    for (const rz of [-2.4, 1.2, 3.85]) {
      k.limb([-halfW, lY, rz], [halfW, lY, rz], 0.032, railMat, { lod: 2, seg: 4 });
    }
    const step = k.lod === 0 ? 0.38 : 0.95;
    for (let z = zBack + 0.35; z <= zTip - 0.10; z += step) {
      k.limb([-halfW, lY, z], [halfW, lY, z], 0.022, railMat, { lod: 1, seg: 4 });
    }
    // Hydraulic lift cylinders at turntable base (lod 1)
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.22, pedY + 0.12, pedZ - 0.25], [sx * 0.22, lY + 0.06, pedZ + 1.05], 0.055, burnt ? 'soot' : 'metal_dark', { lod: 1, seg: 6 });
    }
    // Tip basket / nozzle platform & `ladder_top` anchor (moves with ladder!)
    k.box([0, lY - 0.02, zTip - 0.08], [0.78, 0.06, 0.42], metalMat, { lod: 1 });
    k.point('ladder_top', [0, lY + 0.08, zTip], [0, 0, 1]);
  });
}

// ============================================================================
// VARIANT 2: RIOT VAN (2.30 x 2.80 x 6.50 m) — armored police van + folding windshield cage
// ============================================================================
function buildRiotVan(k, c) {
  const { S, paint, accentMat, trim, armorMat, metalMat, chassisMat, glassMat, headMat, tailMat, beaconRed, beaconBlue, burnt, wrecked, dropY, seg } = c;
  const yFlr = S.yFloor + 0.02 + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yBodyTop + dropY;
  const W = S.W;

  // --- Sculpted Van Nose & Armored Troop Body (leaves door bay open for door_fl/fr!) ---
  k.profile([0, 0, 0], [
    [S.zDoorF, yFlr],
    [S.zNose - 0.06, yFlr],
    [S.zNose - 0.02, yFlr + 0.34],
    [S.zNose - 0.16, yBelt - 0.08],
    [S.zCabF, yBelt],
    [S.zDoorF, yBelt],
  ], W - 0.04, paint, { lod: 2, rotY: -90, name: 'riot van nose' });
  k.box([0, yFlr, (S.zDoorSplit + S.zBodyR + 0.12) / 2], [W - 0.04, yBelt - yFlr, S.zDoorSplit - S.zBodyR - 0.12], paint, { lod: 2, faces: ['+x', '-x', '+y'], name: 'riot van lower hull' });

  // Upper armored box/cab walls behind front doors (leaving front door bay & rear door opening clear)
  const wallT = 0.16;
  const sideLen = S.zDoorSplit - S.zBodyR - 0.12;
  const sideMidZ = (S.zDoorSplit + S.zBodyR + 0.12) / 2;
  for (const sx of [-1, 1]) {
    wallBox(k, [sx * (W / 2 - wallT / 2), yBelt, sideMidZ], [wallT, yTop - yBelt - 0.12, sideLen], paint, [sx > 0 ? '+x' : '-x', '+y'], [sx > 0 ? '-x' : '+x', '+z', '-z'], 'riot van upper wall');
    // Sloped A-pillar wing & side armored cab windows with mesh guard bars
    k.limb([sx * (W / 2 - 0.06), yBelt, S.zCabF], [sx * (W / 2 - 0.06), yTop - 0.06, S.zWindTop], 0.052, paint, { lod: 1, seg: 6 });
    if (!burnt && glassMat) {
      // Three armored troop side windows
      for (const wz of [0.50, -0.75, -2.00]) {
        k.box([sx * (W / 2 + 0.002), yBelt + 0.24, wz], [0.022, 0.42, 0.82], glassMat, { lod: 1 });
        if (k.lod <= 1) {
          for (const bz of [-0.26, 0, 0.26]) {
            k.limb([sx * (W / 2 + 0.024), yBelt + 0.22, wz + bz], [sx * (W / 2 + 0.024), yBelt + 0.68, wz + bz], 0.016, armorMat, { lod: 1, seg: 4 });
          }
        }
      }
    }
  }

  // Armored roof (solid white or contrasting roof cap + lightbar)
  k.box([0, yTop - 0.10, (S.zWindTop + S.zBodyR) / 2], [W - 0.06, 0.12, S.zWindTop - S.zBodyR], accentMat, { lod: 2, name: 'riot van roof' });
  drawLightbar(k, c, { yRoof: yTop + 0.02, zBar: S.zRoofLight, wBar: 1.46, leftMat: beaconBlue, midMat: accentMat, rightMat: beaconRed });
  if (k.lod === 0) {
    k.box([0, yTop + 0.02, -0.65], [0.72, 0.09, 0.72], armorMat, { lod: 0, name: 'roof escape hatch' });
    k.limb([W / 2 - 0.24, yTop + 0.02, -2.55], [W / 2 - 0.24, yTop + 0.56, -2.65], 0.016, armorMat, { lod: 0, seg: 4 });
  }

  // Windshield
  drawWindshield(k, c, { w: W - 0.20, yBot: yBelt - 0.01, yTop: yTop - 0.08, zBot: S.zCabF - 0.02, zTop: S.zWindTop });

  // --- Folding Windshield Protection Cage (`cage` joint, folds down forward 0..95 deg) ---
  const cagePivotY = yBelt + 0.02;
  const cagePivotZ = S.zCabF + 0.08;
  const cageTopZ = S.zWindTop + 0.12;
  const cageTopY = yTop - 0.10;
  const cageHalfW = W / 2 - 0.12;
  k.joint('cage', { pivot: [0, cagePivotY, cagePivotZ], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 95, rest: 0 }, () => {
    // Perimeter steel frame (lod 2 so cage movement reads at all LODs!)
    k.limb([-cageHalfW, cagePivotY, cagePivotZ], [-cageHalfW, cageTopY, cageTopZ], 0.026, armorMat, { lod: 2, seg: 5, name: 'windshield cage frame' });
    k.limb([cageHalfW, cagePivotY, cagePivotZ], [cageHalfW, cageTopY, cageTopZ], 0.026, armorMat, { lod: 2, seg: 5 });
    k.limb([-cageHalfW, cagePivotY, cagePivotZ], [cageHalfW, cagePivotY, cagePivotZ], 0.026, armorMat, { lod: 2, seg: 5 });
    k.limb([-cageHalfW, cageTopY, cageTopZ], [cageHalfW, cageTopY, cageTopZ], 0.026, armorMat, { lod: 2, seg: 5 });
    // Vertical & horizontal steel mesh bars (lod 1 / lod 0)
    for (let i = -3; i <= 3; i++) {
      const bx = i * (cageHalfW / 4);
      k.limb([bx, cagePivotY, cagePivotZ], [bx, cageTopY, cageTopZ], 0.016, armorMat, { lod: 1, seg: 4 });
    }
    if (k.lod <= 1) {
      for (const t of [0.33, 0.67]) {
        const my = cagePivotY + (cageTopY - cagePivotY) * t;
        const mz = cagePivotZ + (cageTopZ - cagePivotZ) * t;
        k.limb([-cageHalfW, my, mz], [cageHalfW, my, mz], 0.015, armorMat, { lod: 1, seg: 4 });
      }
    }
  });

  // Heavy front bullbar, grille & headlights
  const skew = wrecked ? 7 : 0;
  k.box([0, yFlr + 0.18, S.zNose + 0.01], [1.10, 0.42, 0.04], armorMat, { lod: 1, skip: ['-z'] });
  for (const sx of [-1, 1]) {
    const hx = sx * (W / 2 - 0.30);
    k.box([hx, yFlr + 0.34, S.zNose + 0.01], [0.30, 0.18, 0.04], wrecked && sx === -1 ? 'gun_black' : headMat, { lod: 1, skip: ['-z'] });
    k.limb([sx * 0.64, yFlr - 0.12, S.zNose + 0.16], [sx * 0.64, yBelt - 0.08, S.zNose + 0.16], 0.028, armorMat, { lod: 2, seg: 5, name: 'bullbar upright' });
    k.box([sx * (W / 2 - 0.14), yFlr + 0.24, S.zBodyR - 0.02], [0.14, 0.36, 0.04], tailMat, { lod: 1 });
  }
  k.limb([-0.68, yBelt - 0.08, S.zNose + 0.16], [0.68, yBelt - 0.08, S.zNose + 0.16], 0.026, armorMat, { lod: 2, seg: 5 });
  k.limb([-0.96, yFlr + 0.22, S.zNose + 0.16], [0.96, yFlr + 0.22, S.zNose + 0.16], 0.024, armorMat, { lod: 1, seg: 5 });
  if (k.lod === 0 && !wrecked) {
    // Bullbar wrap wings
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.68, yBelt - 0.08, S.zNose + 0.16], [sx * (W / 2 - 0.08), yBelt - 0.14, S.zNose - 0.06], 0.022, armorMat, { lod: 0, seg: 4 });
    }
  }
  void skew;

  // Interior: cab seats + facing troop benches in rear
  drawCabInterior(k, c, { seatX: 0.52, zSeat: S.zDoorSplit + 0.34, zDash: S.zCabF - 0.22, twoRows: false });
  k.box([0, yFlr + 0.02, (S.zCabR + S.zBodyR) / 2], [W - 0.32, 0.04, S.zCabR - S.zBodyR - 0.10], chassisMat, { lod: 1, skip: ['-y'] });
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.38), yFlr + 0.36, -1.05], [0.42, 0.08, 3.60], armorMat, { lod: 1 });
  }

  // --- Rear Double Armored Doors (`back_doors` left leaf 0..120 deg + `back_door_r` right leaf 0..120 deg) ---
  const doorHalfW = (W - wallT * 2 - 0.04) / 2;
  const doorH = yTop - yFlr - 0.12;
  const zDoor = S.zBodyR + 0.08;
  for (const [jName, sx, axis] of [
    ['back_doors', -1, [0, 1, 0]],
    ['back_door_r', 1, [0, -1, 0]],
  ]) {
    const pivot = [sx * (W / 2 - wallT), yFlr, zDoor];
    const cx = sx * (doorHalfW / 2);
    k.joint(jName, { pivot, axis, kind: 'hinge', min: 0, max: 120, rest: 0 }, () => {
      wallBox(k, [cx, yFlr, zDoor], [doorHalfW, doorH, 0.08], paint, ['-z', '+y'], ['+z', '+x', '-x'], jName);
      if (!burnt && glassMat) {
        k.box([cx, yBelt + 0.24, zDoor - 0.042], [doorHalfW * 0.62, 0.40, 0.025], glassMat, { lod: 1, skip: ['+z'] });
      }
      if (k.lod === 0) {
        k.box([sx * 0.10, yBelt - 0.14, zDoor - 0.055], [0.05, 0.14, 0.03], trim, { lod: 0, skip: ['+z'] });
        k.limb([cx - 0.12, yBelt + 0.22, zDoor - 0.06], [cx - 0.12, yBelt + 0.66, zDoor - 0.06], 0.015, armorMat, { lod: 0, seg: 4 });
        k.limb([cx + 0.12, yBelt + 0.22, zDoor - 0.06], [cx + 0.12, yBelt + 0.66, zDoor - 0.06], 0.015, armorMat, { lod: 0, seg: 4 });
      }
    });
  }
}

// ============================================================================
// VARIANT 3: WATER CANNON (2.55 x 3.60 x 9.00 m) — plow ram + tank + rotating turret
// ============================================================================
function buildWaterCannon(k, c) {
  const { S, paint, armorMat, trim, metalMat, chassisMat, glassMat, headMat, tailMat, beaconBlue, beaconAmber, burnt, wrecked, dropY, seg } = c;
  const yFlr = S.yFloor + 0.02 + dropY;
  const yBelt = S.yBelt + dropY;
  const yCabTop = S.yCabRoof + dropY;
  const W = S.W;

  // --- Sloped Armored Forward Cab (lod 2) ---
  k.profile([0, 0, 0], [
    [S.zCabR, yFlr],
    [S.zNose - 0.04, yFlr],
    [S.zNose, yFlr + 0.45],
    [S.zCabF, yBelt],
    [S.zCabR, yBelt],
  ], S.W_cab - 0.04, paint, { lod: 2, rotY: -90, name: 'water cannon cab lower' });

  // Upper cab walls & armored rear bulkhead
  const cabWallT = 0.16;
  const crewLen = S.zDoorSplit - S.zCabR;
  const crewZ = (S.zDoorSplit + S.zCabR) / 2;
  k.box([0, yBelt, S.zCabR + 0.08], [S.W_cab - 0.08, yCabTop - yBelt - 0.14, 0.10], paint, { lod: 2, faces: ['+z', '-z'] });
  for (const sx of [-1, 1]) {
    k.box([sx * (S.W_cab / 2 - cabWallT / 2), yBelt, crewZ], [cabWallT, yCabTop - yBelt - 0.12, crewLen], paint, { lod: 2, faces: ['+x', '-x'] });
    k.limb([sx * (S.W_cab / 2 - 0.06), yBelt, S.zCabF], [sx * (S.W_cab / 2 - 0.06), yCabTop - 0.08, S.zWindTop], 0.056, paint, { lod: 1, seg: 6 });
    if (!burnt && glassMat) {
      k.box([sx * (S.W_cab / 2 + 0.002), yBelt + 0.18, crewZ], [0.022, 0.54, crewLen - 0.30], glassMat, { lod: 1 });
    }
  }
  k.box([0, yCabTop - 0.10, (S.zWindTop + S.zCabR) / 2], [S.W_cab - 0.06, 0.12, S.zWindTop - S.zCabR], paint, { lod: 2, name: 'cab roof' });

  // Windshield + fixed armored visor bars
  drawWindshield(k, c, { w: S.W_cab - 0.20, yBot: yBelt - 0.01, yTop: yCabTop - 0.10, zBot: S.zCabF - 0.02, zTop: S.zWindTop });
  if (k.lod <= 1 && !burnt) {
    for (let i = -3; i <= 3; i++) {
      const bx = i * 0.28;
      k.limb([bx, yBelt + 0.02, S.zCabF + 0.06], [bx, yCabTop - 0.10, S.zWindTop + 0.06], 0.018, armorMat, { lod: 1, seg: 4 });
    }
  }

  // Headlights & twin roof blue/amber beacons
  for (const sx of [-1, 1]) {
    const hx = sx * (S.W_cab / 2 - 0.34);
    k.box([hx, yFlr + 0.34, S.zNose + 0.015], [0.34, 0.18, 0.04], wrecked && sx === -1 ? 'gun_black' : headMat, { lod: 1, skip: ['-z'] });
    // Twin roof beacon pods flanking the turret
    k.box([sx * 0.78, yCabTop + 0.04, S.zRoofLight], [0.36, 0.15, 0.32], sx < 0 ? beaconBlue : beaconAmber, { lod: 2, name: 'beacon pod' });
  }

  // --- Front Hydraulic Ram / Barrier Plow Blade (E046 signature!) ---
  const plowZ = S.zNose + 0.42;
  const plowSkew = wrecked ? 8 : 0;
  k.profile([0, 0, 0], [
    [plowZ - 0.14, 0.32 + dropY],
    [plowZ + 0.12, 0.32 + dropY],
    [plowZ + 0.04, 1.06 + dropY],
    [plowZ - 0.16, 1.06 + dropY],
  ], W - 0.04, armorMat, { lod: 2, rotY: -90 + plowSkew, name: 'hydraulic barrier plow' });
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.62, yFlr - 0.14, S.zNose - 0.08], [sx * 0.62, 0.64 + dropY, plowZ - 0.08], 0.065, metalMat, { lod: 1, seg: 6, name: 'plow hydraulic ram' });
  }

  // Interior
  drawCabInterior(k, c, { seatX: 0.56, zSeat: S.zDoorSplit + 0.36, zDash: S.zCabF - 0.22, twoRows: false });

  // --- Massive Armored Mid Water Tank & Rear Pump Bay ---
  const tankF = S.zBodyF;
  const tankR = -2.85;
  const tankMid = (tankF + tankR) / 2;
  const tankLen = tankF - tankR;
  // Lower armored side skirts over chassis & rear wheels
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.12), yFlr, (S.zBodyF + S.zBodyR) / 2], [0.24, 1.02, S.zBodyF - S.zBodyR], armorMat, { lod: 1, name: 'armored skirt' });
    k.box([sx * (W / 2 - 0.18), yFlr + 0.24, S.zBodyR - 0.02], [0.16, 0.36, 0.04], tailMat, { lod: 1 });
  }
  // Cylindrical/chamfered massive pressurized water tank (lod 2 silhouette!)
  k.limb([0, 2.08 + dropY, tankR], [0, 2.08 + dropY, tankF], 0.96, paint, { lod: 2, seg: Math.min(seg, 10), name: 'water tank' });
  // Armored tank side ribs / straps + manifold valve pipes (lod 1 / lod 0)
  if (k.lod <= 1) {
    for (const tz of [1.1, -0.35, -1.8, -2.65]) {
      k.limb([0, 2.08 + dropY, tz], [0, 2.08 + dropY, tz + 0.08], 0.985, armorMat, { lod: 1, seg: Math.min(seg, 10) });
    }
    if (k.lod === 0 && !burnt) {
      for (const sx of [-1, 1]) {
        k.limb([sx * (W / 2 - 0.04), yFlr + 0.65, -2.6], [sx * (W / 2 - 0.04), yFlr + 0.65, 1.3], 0.045, metalMat, { lod: 0, seg: 6, name: 'tank manifold pipe' });
      }
    }
  }

  // Rear pump house (behind tank, z = -4.44 .. -2.85) with `back_doors` hinged rear access door
  const pumpF = -2.85;
  const pumpR = S.zBodyR;
  const pumpTop = S.yBodyTop - 0.24 + dropY;
  for (const sx of [-1, 1]) {
    wallBox(k, [sx * (W / 2 - 0.20), yFlr + 1.04, (pumpF + pumpR + 0.14) / 2], [0.34, pumpTop - (yFlr + 1.04), pumpF - pumpR - 0.14], paint, [sx > 0 ? '+x' : '-x', '+y'], [sx > 0 ? '-x' : '+x', '+z', '-z'], 'rear pump house');
  }
  k.box([0, pumpTop - 0.12, (pumpF + pumpR) / 2], [W - 0.72, 0.12, pumpF - pumpR], paint, { lod: 2, faces: ['+y'] });
  // Internal diesel pump block visible when back_doors opens
  k.box([0, yFlr + 0.12, (pumpF + pumpR) / 2], [1.10, 0.85, 1.00], metalMat, { lod: 1 });

  const rearDoorW = W - 0.76;
  const rearDoorH = pumpTop - yFlr - 0.24;
  k.joint('back_doors', { pivot: [-rearDoorW / 2, yFlr + 0.06, pumpR + 0.06], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 110, rest: 0 }, () => {
    wallBox(k, [0, yFlr + 0.06, pumpR + 0.06], [rearDoorW, rearDoorH, 0.08], paint, ['-z'], ['+z', '+x', '-x', '+y', '-y'], 'rear pump door');
    if (k.lod === 0) {
      k.box([rearDoorW / 2 - 0.14, yFlr + 0.56, pumpR + 0.005], [0.05, 0.16, 0.03], trim, { lod: 0, skip: ['+z'] });
    }
  });

  // --- Roof Water Cannon `turret` (`hinge` about Y, -90..90 deg) ---
  const turretZ = 2.65;
  const turretBaseY = yCabTop + 0.02;
  k.cyl([0, turretBaseY, turretZ], 0.44, 0.12, armorMat, { lod: 2, seg: Math.min(seg, 8), name: 'turret ring' });
  k.joint('turret', { pivot: [0, turretBaseY + 0.12, turretZ], axis: [0, 1, 0], kind: 'hinge', min: -90, max: 90, rest: 0 }, () => {
    const tY = turretBaseY + 0.12;
    // Armored turret swivel cradle
    k.box([0, tY, turretZ], [0.58, 0.30, 0.56], armorMat, { lod: 2, name: 'turret housing' });
    // Twin elevated high-pressure water cannon barrels (lod 2 silhouette!)
    const bY0 = tY + 0.24;
    const bY1 = tY + 0.40;
    const bZ1 = turretZ + 1.15;
    for (const sx of [-0.14, 0.14]) {
      k.limb([sx, bY0, turretZ - 0.10], [sx, bY1, bZ1], 0.065, metalMat, { lod: 2, seg: Math.min(seg, 8), rEnd: 0.048, name: 'cannon barrel' });
      k.limb([sx, bY1, bZ1], [sx, bY1 + 0.01, bZ1 + 0.14], 0.056, burnt ? 'soot' : 'brass', { lod: 1, seg: 6, rEnd: 0.040 });
    }
    // Central monitor spotlamp on turret (lod 1)
    k.box([0, bY0 + 0.14, turretZ + 0.24], [0.14, 0.12, 0.16], armorMat, { lod: 1 });
    k.box([0, bY0 + 0.16, turretZ + 0.325], [0.10, 0.08, 0.02], headMat, { lod: 1, skip: ['-z'] });
    // `nozzle` point anchor at muzzle (moves with turret!)
    k.point('nozzle', [0, bY1 + 0.01, bZ1 + 0.15], [0, 0, 1]);
  });
}

// ============================================================================
// VARIANT 4: SWAT BEARCAT (2.50 x 2.90 x 6.50 m) — angled ballistic armor + roof cupola
// ============================================================================
function buildSwat(k, c) {
  const { S, paint, armorMat, trim, metalMat, chassisMat, glassMat, headMat, tailMat, beaconRed, beaconBlue, burnt, wrecked, dropY, seg } = c;
  const yFlr = S.yFloor + 0.02 + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yBodyTop + dropY;
  const W = S.W;

  // --- Sloped Armored Glacis Hood & Tactical Nose (k.profile, lod 2) ---
  k.profile([0, 0, 0], [
    [S.zCabF - 0.05, yFlr + 0.06],
    [S.zNose - 0.04, yFlr + 0.06],
    [S.zNose - 0.08, yFlr + 0.56],
    [S.zCabF, yBelt + 0.02],
  ], S.W_cab - 0.26, paint, { lod: 2, rotY: -90, name: 'armored glacis hood' });

  // Heavy front tactical fenders (lod 1)
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.18), yFlr + 0.28, (S.zNose + S.zCabF) / 2], [0.28, 0.54, S.zNose - S.zCabF - 0.08], armorMat, { lod: 1, name: 'armored front fender' });
    const hx = sx * (W / 2 - 0.36);
    k.box([hx, yFlr + 0.34, S.zNose - 0.02], [0.28, 0.16, 0.04], wrecked && sx === -1 ? 'gun_black' : headMat, { lod: 1, skip: ['-z'] });
  }
  // Armored louver grille & winch bumper detail
  k.box([0, yFlr + 0.32, S.zNose - 0.03], [0.96, 0.36, 0.04], armorMat, { lod: 1, skip: ['-z'] });
  if (k.lod === 0) {
    k.cyl([0, yFlr - 0.04, S.zNose + 0.04], 0.10, 0.14, metalMat, { lod: 0, seg: 8, name: 'front winch' });
  }

  // --- Lower & Angled Upper Troop Hull (stop behind door bay so door_fl/fr sit cleanly!) ---
  const lowerLen = S.zDoorSplit - S.zBodyR - 0.10;
  const lowerMidZ = (S.zDoorSplit + S.zBodyR + 0.10) / 2;
  k.box([0, yFlr, lowerMidZ], [W - 0.06, yBelt - yFlr, lowerLen], paint, { lod: 2, faces: ['+x', '-x', '+y'], name: 'swat lower hull' });
  // Narrow firewall bulkhead ahead of doors
  k.box([0, yFlr, S.zCabF - 0.06], [W - 0.26, yBelt - yFlr - 0.04, 0.12], paint, { lod: 1, name: 'swat firewall' });

  // Upper ballistic cabin behind front doors
  const sideLen = S.zDoorSplit - S.zBodyR - 0.10;
  const sideMidZ = (S.zDoorSplit + S.zBodyR + 0.10) / 2;
  const wallT = 0.16;
  for (const sx of [-1, 1]) {
    wallBox(k, [sx * (W / 2 - wallT / 2 - 0.04), yBelt, sideMidZ], [wallT, yTop - yBelt - 0.12, sideLen], paint, [sx > 0 ? '+x' : '-x', '+y'], [sx > 0 ? '-x' : '+x', '+z', '-z'], 'swat armored wall');
    k.limb([sx * (W / 2 - 0.10), yBelt, S.zCabF], [sx * (W / 2 - 0.10), yTop - 0.06, S.zWindTop], 0.056, paint, { lod: 1, seg: 6 });

    // Ballistic narrow gun-port vision slits + armor bezels + round firing ports along sides
    if (!burnt && glassMat) {
      for (const wz of [0.22, -0.95, -2.10]) {
        if (k.lod === 0) {
          k.box([sx * (W / 2 - 0.042), yBelt + 0.33, wz], [0.020, 0.26, 0.70], armorMat, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
          k.limb([sx * (W / 2 - 0.03), yBelt + 0.20, wz], [sx * (W / 2 - 0.005), yBelt + 0.20, wz], 0.045, armorMat, { lod: 0, seg: 6, name: 'gun port' });
        }
        k.box([sx * (W / 2 - 0.018), yBelt + 0.36, wz], [0.024, 0.20, 0.62], glassMat, { lod: 1, name: 'ballistic slit' });
      }
    }
    // Full-length steel side running board & roof tactical grab rail
    k.box([sx * (W / 2 + 0.04), yFlr - 0.10, (S.zCabF + S.zBodyR) / 2], [0.16, 0.05, 3.85], armorMat, { lod: 1, name: 'running board' });
    if (k.lod === 0) {
      k.limb([sx * (W / 2 - 0.10), yTop + 0.04, S.zWindTop - 0.2], [sx * (W / 2 - 0.10), yTop + 0.04, S.zBodyR + 0.2], 0.022, armorMat, { lod: 0, seg: 5 });
    }
    // Rear taillights
    k.box([sx * (W / 2 - 0.16), yFlr + 0.24, S.zBodyR - 0.02], [0.14, 0.34, 0.04], tailMat, { lod: 1 });
  }

  // Windshield (split armored panes with thick center mullion)
  drawWindshield(k, c, { w: W - 0.26, yBot: yBelt - 0.01, yTop: yTop - 0.08, zBot: S.zCabF - 0.02, zTop: S.zWindTop });
  k.limb([0, yBelt, S.zCabF], [0, yTop - 0.08, S.zWindTop], 0.055, paint, { lod: 1, seg: 6, name: 'armor windshield divider' });

  // Armored roof, strobe lightbar & raised tactical cupola hatch (lod 2 silhouette!)
  k.box([0, yTop - 0.10, (S.zWindTop + S.zBodyR) / 2], [W - 0.14, 0.12, S.zWindTop - S.zBodyR], paint, { lod: 2, name: 'swat roof' });
  drawLightbar(k, c, { yRoof: yTop + 0.02, zBar: S.zRoofLight, wBar: 1.38, leftMat: beaconBlue, midMat: armorMat, rightMat: beaconRed });
  // Raised octagonal gunner turret ring/cupola
  k.cyl([0, yTop + 0.02, -0.55], 0.56, 0.24, armorMat, { lod: 2, seg: Math.min(seg, 8), name: 'roof cupola' });
  if (k.lod <= 1) {
    k.cyl([0, yTop + 0.26, -0.55], 0.48, 0.06, paint, { lod: 1, seg: Math.min(seg, 8) });
  }

  // Interior: driver/commander seats + facing troop benches
  drawCabInterior(k, c, { seatX: 0.54, zSeat: S.zDoorSplit + 0.34, zDash: S.zCabF - 0.22, twoRows: false });
  k.box([0, yFlr + 0.02, (S.zCabR + S.zBodyR) / 2], [W - 0.34, 0.04, S.zCabR - S.zBodyR - 0.10], chassisMat, { lod: 1, skip: ['-y'] });
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.40), yFlr + 0.36, -1.10], [0.42, 0.08, 3.50], armorMat, { lod: 1 });
  }

  // --- Heavy Rear Armored Doors (`back_doors` left leaf 0..120 deg + `back_door_r` right leaf 0..120 deg) ---
  const doorHalfW = (W - wallT * 2 - 0.12) / 2;
  const doorH = yTop - yFlr - 0.12;
  const zDoor = S.zBodyR + 0.08;
  for (const [jName, sx, axis] of [
    ['back_doors', -1, [0, 1, 0]],
    ['back_door_r', 1, [0, -1, 0]],
  ]) {
    const pivot = [sx * (W / 2 - wallT - 0.04), yFlr, zDoor];
    const cx = sx * (doorHalfW / 2);
    k.joint(jName, { pivot, axis, kind: 'hinge', min: 0, max: 120, rest: 0 }, () => {
      wallBox(k, [cx, yFlr, zDoor], [doorHalfW, doorH, 0.10], paint, ['-z', '+y'], ['+z', '+x', '-x'], jName);
      if (!burnt && glassMat) {
        k.box([cx, yBelt + 0.34, zDoor - 0.052], [doorHalfW * 0.52, 0.22, 0.025], glassMat, { lod: 1, skip: ['+z'] });
      }
      if (k.lod === 0) {
        k.box([sx * 0.10, yBelt - 0.10, zDoor - 0.065], [0.05, 0.16, 0.03], trim, { lod: 0, skip: ['+z'] });
      }
    });
  }
}

// ============================================================================
// SHARED CAB DOORS (`door_fl` required on all variants; `door_fr` added too)
// ============================================================================
function buildCabDoors(k, c) {
  const { v, S, paint, trim, glassMat, metalMat, armorMat, burnt, wrecked, dropY } = c;
  const yFlr = S.yFloor + 0.02 + dropY;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yCabRoof + dropY - (v === 'fire_engine' ? 0.08 : 0.06);
  const doorLen = S.zDoorF - S.zDoorSplit - 0.04;
  const doorZ = (S.zDoorF + S.zDoorSplit) / 2;
  const cabW = S.W_cab;

  for (const [name, sx, axis] of [
    ['door_fl', -1, [0, 1, 0]],
    ['door_fr', 1, [0, -1, 0]],
  ]) {
    const xDoor = sx * (cabW / 2 - 0.05);
    const pivot = [sx * (cabW / 2 - 0.02), yFlr, S.zDoorF - 0.02];
    const rest = name === 'door_fl' && wrecked ? 14 : 0;

    k.joint(name, { pivot, axis, kind: 'hinge', min: 0, max: 70, rest }, () => {
      k.box([xDoor, yFlr, doorZ], [0.09, yBelt - yFlr, doorLen], paint, { lod: 2, faces: ['+x', '-x', '+y'], name });
      k.box([xDoor, yFlr, doorZ], [0.07, yBelt - yFlr - 0.02, doorLen], paint, { lod: 1, faces: ['+z', '-z'] });

      // Window frame & door glass (lod 1)
      k.limb([xDoor, yBelt, S.zDoorF - 0.04], [xDoor, yTop - 0.04, S.zWindTop], 0.032, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yBelt, S.zDoorSplit + 0.04], [xDoor, yTop - 0.04, S.zDoorSplit + 0.04], 0.034, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yTop - 0.04, S.zDoorSplit + 0.04], [xDoor, yTop - 0.04, S.zWindTop], 0.028, paint, { lod: 1, seg: 5 });
      if (!burnt && glassMat) {
        const winH = v === 'swat' ? (yTop - yBelt) * 0.48 : yTop - yBelt - 0.08;
        const winY = v === 'swat' ? yBelt + 0.24 : yBelt + 0.02;
        k.box([sx * (cabW / 2 - 0.055), winY, doorZ - 0.04], [0.024, winH, doorLen - 0.18], glassMat, { lod: 1, name: 'door glass' });
      }

      // Wing mirror & door handle (lod 1 / lod 0)
      const xMir = sx * (cabW / 2 + 0.10);
      const mirMat = v === 'fire_engine' ? metalMat : armorMat;
      k.limb([xDoor, yTop - 0.14, S.zDoorF - 0.10], [xMir, yTop - 0.14, S.zDoorF - 0.14], 0.016, mirMat, { lod: 1, seg: 5 });
      k.limb([xDoor, yBelt + 0.04, S.zDoorF - 0.10], [xMir, yBelt + 0.04, S.zDoorF - 0.14], 0.016, mirMat, { lod: 1, seg: 5 });
      k.box([xMir, yBelt + 0.12, S.zDoorF - 0.16], [0.08, 0.34, 0.11], mirMat, { lod: 1, name: 'cab mirror' });

      if (k.lod === 0) {
        k.box([sx * (cabW / 2 + 0.008), yBelt - 0.16, S.zDoorSplit + 0.16], [0.03, 0.045, 0.16], trim, { lod: 0 });
      }
    });
  }
}

// ============================================================================
// SHARED WHEELS & STEERING (`wheel_fl`, `wheel_fr` inside `steer_*`; `wheel_rl`, `wheel_rr`)
// ============================================================================
function buildWheels(k, c) {
  const { v, S, burnt, flatFL, seg, metalMat } = c;
  const tireW = S.tireW;

  const drawSingleWheel = (name, x, z, isFlat, isDual, lodLevel) => {
    const rOuter = burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.11 : S.rWheel;
    const yC = rOuter;
    const totalW = isDual && !burnt ? tireW * 1.90 : burnt ? tireW * 0.72 : tireW;
    const xIn = x > 0 ? x - totalW * 0.65 : x + totalW * 0.65;
    const xOut = x > 0 ? x + totalW * 0.35 : x - totalW * 0.35;
    const hubMat = burnt ? 'soot' : v === 'fire_engine' ? metalMat : 'gun_metal';

    const emitGeo = () => {
      k.limb([xIn, yC, z], [xOut, yC, z], rOuter, burnt ? 'soot' : 'tire', { lod: lodLevel, seg, name });
      if (!burnt) {
        const xRim = x > 0 ? xOut + 0.014 : xOut - 0.014;
        k.limb([xIn, yC, z], [xRim, yC, z], rOuter * 0.54, hubMat, { lod: 1, seg: Math.min(seg, 10) });
      }
      if (k.lod === 0) {
        const xCap = x > 0 ? xOut + 0.034 : xOut - 0.034;
        k.limb([xOut, yC, z], [xCap, yC, z], rOuter * 0.24, burnt ? 'rust' : 'metal_dark', { lod: 0, seg: 8 });
      }
    };

    if (name) {
      k.joint(name, { pivot: [x, yC, z], axis: [1, 0, 0], kind: 'spin' }, emitGeo);
    } else {
      emitGeo();
    }
  };

  // Front steerable wheels
  const xFront = S.W_cab / 2 - tireW / 2 - 0.04;
  for (const [steerName, wheelName, sx, isFlat] of [
    ['steer_fl', 'wheel_fl', -1, flatFL],
    ['steer_fr', 'wheel_fr', 1, false],
  ]) {
    const x = sx * xFront;
    const rPivot = burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.11 : S.rWheel;
    k.joint(steerName, { pivot: [x, rPivot, S.zAxleF], axis: [0, 1, 0], kind: 'hinge', min: -35, max: 35, rest: 0 }, () => {
      drawSingleWheel(wheelName, x, S.zAxleF, isFlat, false, 2);
    });
  }

  // Primary rear axle wheels (`wheel_rl`, `wheel_rr`)
  const xRear = S.W / 2 - (S.dualRear ? tireW * 0.72 : tireW * 0.52) - 0.04;
  drawSingleWheel('wheel_rl', -xRear, S.zAxleR, false, S.dualRear, 2);
  drawSingleWheel('wheel_rr', xRear, S.zAxleR, false, S.dualRear, 2);

  // Tandem second rear axle (6x4 on fire_engine & water_cannon)
  if (S.zAxleR2 !== undefined) {
    drawSingleWheel(null, -xRear, S.zAxleR2, false, S.dualRear, 1);
    drawSingleWheel(null, xRear, S.zAxleR2, false, S.dualRear, 1);
  }
}

// ============================================================================
// STATE DRESSING (dirty mud, wrecked scuffs/rust, burnt char)
// ============================================================================
function buildStateDress(k, c) {
  const { v, S, dirty, wrecked, burnt, dropY } = c;
  if (k.lod !== 0) return;

  if (dirty) {
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 + 0.042), S.yFloor + 0.04 + dropY, S.zAxleR], [0.024, 0.30, 1.35], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      k.box([sx * (S.W_cab / 2 + 0.032), S.yFloor + 0.04 + dropY, S.zAxleF], [0.024, 0.24, 1.05], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
    }
    const fMudZ = v === 'fire_engine' ? S.zNose + 0.205 : S.zNose + 0.135;
    k.box([0, Math.max(0.26, S.yFloor - 0.14 + dropY), fMudZ], [1.45, 0.16, 0.025], 'soil', { lod: 0, skip: ['-z'] });
    k.box([0.14, S.yCabRoof + 0.022 + dropY, S.zCabR + 0.45], [0.95, 0.020, 0.65], 'soil', { lod: 0, skip: ['-y'] });
  }
  if (wrecked) {
    k.box([-S.W_cab / 2 + 0.08, S.yBelt - 0.24, S.zNose - 0.30], [0.14, 0.26, 0.66], 'rust', { lod: 0, rotY: 8 });
    k.box([-0.26, S.yFloor + 0.20, S.zNose + 0.05], [0.64, 0.06, 0.05], 'metal_dark', { lod: 0, rotY: -11 });
    k.box([-S.W / 2 + 0.06, S.yFloor + 0.40, S.zBodyR + 0.45], [0.12, 0.42, 0.65], 'rust', { lod: 0, rotY: -6 });
    k.box([-0.38, S.yCabRoof + 0.04, S.zRoofLight], [0.46, 0.15, 0.28], 'metal_dark', { lod: 0, rotY: 14 });
  }
  if (burnt) {
    k.box([0.16, S.yCabRoof + 0.022 + dropY, S.zCabR + 0.45], [0.85, 0.022, 0.72], 'rust', { lod: 0, skip: ['-y'] });
    k.box([-0.18, S.yBodyTop + 0.015 + dropY, (S.zBodyF + S.zBodyR) / 2], [0.92, 0.022, 1.10], 'rust', { lod: 0, skip: ['-y'] });
  }
}

// ============================================================================
// NAMED ANCHORS (identical across all 3 LODs)
// ============================================================================
function emitAnchors(k, c) {
  const { v, S, dropY } = c;
  const yFlr = S.yFloor + 0.02 + dropY;
  const ySeat = yFlr + 0.28;
  const zSeat = S.zDoorSplit + 0.36;
  const zDoorMid = (S.zDoorF + S.zDoorSplit) / 2;
  const xHL = S.W_cab / 2 - 0.32;
  const yHL = yFlr + 0.38;
  const xTL = S.W / 2 - 0.16;
  const yTL = yFlr + 0.36;

  k.point('seat_driver', [-0.56, ySeat, zSeat], [0, 0, 1]);
  k.point('seat_front', [0.56, ySeat, zSeat], [0, 0, 1]);
  k.point('enter_fl', [-S.W_cab / 2 - 0.65, 0, zDoorMid], [1, 0, 0]);
  k.point('enter_fr', [S.W_cab / 2 + 0.65, 0, zDoorMid], [-1, 0, 0]);
  k.point('enter_back', [0, 0, S.zBodyR - 0.75], [0, 0, 1]);
  k.point('light_roof', [0, S.yCabRoof + 0.18 + dropY, S.zRoofLight], [0, 0, 1], { kind: 'light', cone: 180 });
  k.point('light_head_l', [-xHL, yHL, S.zNose + 0.05], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_head_r', [xHL, yHL, S.zNose + 0.05], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_tail_l', [-xTL, yTL, S.zBodyR - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('light_tail_r', [xTL, yTL, S.zBodyR - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });

  if (v === 'fire_engine') {
    k.point('hose', [-S.W / 2 - 0.12, yFlr + 0.72, 1.05], [-1, 0, 0]);
  }
}
