// Ground vehicle (kit v2, docs/item-models.md): Train car family (commuter, metro).
// Frame: ground vehicle — y = 0 at rail top (flanged wheel bottoms), centred on X and Z, nose/cab faces +Z, -X = left, +X = right.
export const meta = {
  id: 'train',
  kit: 2,
  group: 'vehicle_large',
  title: 'Commuter / metro car',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['commuter', 'metro'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'abandoned'] },
    cab: { bool: true },
  },
  defaults: { variant: 'commuter', state: 'clean', cab: true, seed: 1 },
  anchors: [
    'enter_l1', 'enter_l2', 'enter_r1', 'enter_r2',
    'aisle_front', 'aisle_back', 'light_head_l', 'light_head_r',
  ],
  samples: [
    { name: 'commuter lead cab, clean', variant: 'commuter', state: 'clean', cab: true, seed: 1 },
    { name: 'metro lead cab, clean', variant: 'metro', state: 'clean', cab: true, seed: 2 },
    { name: 'commuter trailer (no cab)', variant: 'commuter', state: 'clean', cab: false, seed: 3 },
    { name: 'metro wrecked', variant: 'metro', state: 'wrecked', cab: true, seed: 4 },
    { name: 'commuter abandoned', variant: 'commuter', state: 'abandoned', cab: true, seed: 5 },
  ],
};

const SPECS = {
  commuter: {
    W: 2.90, H: 3.80, L: 20.00,
    rWheel: 0.42, rFlange: 0.44, wheelW: 0.13,
    xRail: 0.72,
    zBogieF: 6.35, zBogieR: -6.35, bogieAxle: 1.15,
    yUnder: 0.78, yFloor: 1.06, yBelt: 1.88, yWinTop: 2.84, yEave: 3.22, yRoof: 3.46,
    zCabFront: 9.86, zCabBulk: 8.40, zBodyEndF: 9.64, zBodyEndR: -9.64,
    zDoor1: 3.80, zDoor2: -3.80, doorW: 1.28, doorSlide: 1.16,
  },
  metro: {
    W: 2.80, H: 3.60, L: 18.00,
    rWheel: 0.39, rFlange: 0.41, wheelW: 0.12,
    xRail: 0.72,
    zBogieF: 5.75, zBogieR: -5.75, bogieAxle: 1.00,
    yUnder: 0.70, yFloor: 0.96, yBelt: 1.76, yWinTop: 2.74, yEave: 3.12, yRoof: 3.38,
    zCabFront: 8.86, zCabBulk: 7.60, zBodyEndF: 8.66, zBodyEndR: -8.66,
    zDoor1: 3.50, zDoor2: -3.50, doorW: 1.30, doorSlide: 1.18,
  },
};

export function build(k, p) {
  k.ground(-10);
  const v = SPECS[p.variant] ? p.variant : 'commuter';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const hasCab = p.cab !== false;
  const dirty = st === 'dirty';
  const wrecked = st === 'wrecked';
  const abandoned = st === 'abandoned';
  const seg = [12, 8, 5][k.lod];

  // Seeded livery choices outside any LOD branch
  const comBody = k.pick(['metal', 'car_3', 'car_10', 'plastic_white'], 'commuter body');
  const comStripe = k.pick(['car_2', 'car_1', 'car_6', 'car_11'], 'commuter stripe');
  const metBody = k.pick(['car_3', 'car_7', 'car_2', 'car_1', 'car_5', 'car_6'], 'metro body');
  const metStripe = k.pick(['car_2', 'car_1', 'plastic_orange', 'car_5', 'car_11'], 'metro stripe');

  const bodyMat = abandoned ? (v === 'commuter' ? 'metal_dark' : 'car_7')
    : wrecked ? (v === 'commuter' ? 'metal_dark' : metBody)
    : v === 'commuter' ? comBody : metBody;
  const stripeMat = abandoned ? 'rust' : v === 'commuter' ? comStripe : metStripe;
  const roofMat = abandoned ? 'metal_dark' : v === 'commuter' ? 'metal' : 'metal_dark';
  const chassisMat = abandoned ? 'rust' : 'gun_black';
  const trimMat = 'metal_dark';
  const glassMat = (dirty || abandoned) ? 'glass_dark' : 'glass_clear';
  const doorMat = abandoned ? 'metal_dark' : v === 'commuter' ? 'metal' : stripeMat;
  const seatMat = abandoned ? 'metal_dark' : v === 'commuter' ? 'car_2' : 'plastic_blue';
  const poleMat = v === 'metro' ? 'plastic_yellow' : 'chrome';
  const lightsOn = st === 'clean';
  const headMat = lightsOn ? 'lamp_glow' : 'lens';
  const tailMat = lightsOn ? 'tail' : 'plastic_red';

  const c = {
    v, S, st, hasCab, dirty, wrecked, abandoned, seg,
    bodyMat, stripeMat, roofMat, chassisMat, trimMat, glassMat, doorMat, seatMat, poleMat,
    headMat, tailMat, lightsOn,
  };

  buildUnderframeAndBogies(k, c);
  buildBodyShell(k, c);
  buildEndsAndCab(k, c);
  buildRoofEquipment(k, c);
  buildSlidingDoors(k, c);
  buildInterior(k, c);
  buildStateDress(k, c);
  emitAnchors(k, c);
}

// Helper: split unrotated box into LOD2 outer faces + LOD1 remaining faces to keep LOD2 <= 300 tris
function wallBox(k, at, size, mat, lod2Faces, lod1Faces, name) {
  k.box(at, size, mat, { lod: 2, faces: lod2Faces, name });
  k.box(at, size, mat, { lod: 1, faces: lod1Faces });
}

// 1. Bogies (flanged rail wheels resting at y = 0), couplers, and slung underframe equipment
function buildUnderframeAndBogies(k, c) {
  const { v, S, wrecked, abandoned, dirty, chassisMat, trimMat, seg } = c;
  const zFront = c.hasCab ? (v === 'commuter' ? S.zCabFront - 0.36 : S.zCabFront - 0.12) : S.zBodyEndF - 0.012;
  const zRear = S.zBodyEndR + 0.012;
  const floorLen = zFront - zRear;
  const floorZ = (zFront + zRear) / 2;
  const floorW = S.W - 0.22;
  const yFloorBot = S.yUnder - 0.012;

  // Main chassis floorpan (top at yFloor, bottom 12 mm below yUnder to avoid coplanar overlap) — LOD2 top & bottom for silhouette
  k.box([0, yFloorBot, floorZ], [floorW, S.yFloor - yFloorBot, floorLen], chassisMat, {
    lod: 2,
    faces: ['+y', '-y'],
    name: 'underframe floorpan',
  });
  k.box([0, yFloorBot, floorZ], [floorW, S.yFloor - yFloorBot, floorLen], chassisMat, {
    lod: 1,
    faces: ['+x', '-x', '+z', '-z'],
  });

  // Underframe equipment boxes slung between bogies (HVAC inverter, brake tank, battery box)
  const equipY = S.yUnder - 0.34;
  k.box([0, equipY, 0.2], [S.W - 0.65, 0.34, 3.6], dirty || abandoned ? 'metal_dark' : 'gun_black', { lod: 1, skip: ['+y'], name: 'underframe equipment' });
  if (k.lod <= 1) {
    for (const sx of [-1, 1]) {
      k.limb([sx * (S.W * 0.28), equipY + 0.14, -2.1], [sx * (S.W * 0.28), equipY + 0.14, -0.9], 0.15, trimMat, { lod: 1, seg: 6 });
    }
  }
  if (k.lod === 0) {
    k.box([-0.68, equipY + 0.04, 2.3], [0.58, 0.28, 1.1], 'metal_dark', { lod: 0, skip: ['+y'] });
    k.box([0.68, equipY + 0.04, 2.3], [0.58, 0.28, 1.1], 'metal_dark', { lod: 0, skip: ['+y'] });
  }

  // Twin bogies (front + rear), each with 2 axles & 4 flanged steel wheels resting at y = 0
  const yWheelC = S.rFlange; // flange bottom sits cleanly at y = 0.00
  const wheelMat = abandoned || wrecked ? 'rust' : 'metal';
  const frameMat = abandoned ? 'rust' : 'gun_black';

  for (const [bIdx, zb] of [[0, S.zBogieF], [1, S.zBogieR]]) {
    const tiltYaw = wrecked && bIdx === 0 ? 5 : 0;
    // Bogie side frames & bolster beam (LOD1, omitted from LOD2 to save tris for wheels)
    for (const sx of [-1, 1]) {
      const fx = sx * (S.xRail + 0.22);
      k.box([fx, yWheelC - 0.08, zb], [0.16, 0.28, S.bogieAxle * 2 + 0.65], frameMat, { lod: 1, rotY: tiltYaw, name: 'bogie side frame' });
      if (k.lod === 0) {
        // Primary coil springs & axleboxes
        for (const az of [zb + S.bogieAxle, zb - S.bogieAxle]) {
          k.box([fx + sx * 0.05, yWheelC - 0.10, az], [0.14, 0.20, 0.26], trimMat, { lod: 0, rotY: tiltYaw });
          k.limb([fx, yWheelC + 0.06, az - 0.18], [fx, yWheelC + 0.24, az - 0.18], 0.045, 'metal_dark', { lod: 0, seg: 6 });
          k.limb([fx, yWheelC + 0.06, az + 0.18], [fx, yWheelC + 0.24, az + 0.18], 0.045, 'metal_dark', { lod: 0, seg: 6 });
        }
        // Metro third-rail collector shoe beam on outer bogie frame
        if (v === 'metro') {
          k.box([sx * (S.xRail + 0.36), yWheelC - 0.20, zb], [0.14, 0.07, 1.10], 'wood', { lod: 0 });
        }
      }
    }
    // Bogie central bolster connecting to underframe
    k.box([0, yWheelC + 0.10, zb], [S.xRail * 2 + 0.30, 0.24, 0.56], frameMat, { lod: 1, rotY: tiltYaw });

    // 4 flanged steel wheels per bogie (LOD2 so train silhouette clearly shows rail wheels)
    for (const az of [zb + S.bogieAxle, zb - S.bogieAxle]) {
      if (k.lod <= 1) {
        k.limb([-S.xRail, yWheelC, az], [S.xRail, yWheelC, az], 0.075, 'gun_black', { lod: 1, seg: 6 });
      }
      for (const sx of [-1, 1]) {
        const wx = sx * S.xRail;
        const wIn = wx - sx * (S.wheelW / 2);
        const wOut = wx + sx * (S.wheelW / 2);
        k.limb([wIn, yWheelC, az], [wOut, yWheelC, az], S.rWheel, wheelMat, { lod: 2, seg, name: 'rail wheel' });
        if (k.lod === 0) {
          // Inner wheel flange extending to y = 0.00 and wheel hub disc
          k.limb([wIn - sx * 0.015, yWheelC, az], [wIn + sx * 0.015, yWheelC, az], S.rFlange, 'chrome', { lod: 0, seg });
          k.limb([wOut, yWheelC, az], [wOut + sx * 0.025, yWheelC, az], S.rWheel * 0.42, 'metal_dark', { lod: 0, seg: 8 });
        }
      }
    }
  }

  // Front & rear couplers (extending to ±L/2 for exact catalog length)
  const couplerY = S.yUnder - 0.14;
  const zCouplerF = c.hasCab ? S.zCabFront : S.zBodyEndF;
  const fSkew = wrecked ? 8 : 0;
  k.limb([0, couplerY, zCouplerF - 0.30], [wrecked ? 0.08 : 0, couplerY, S.L / 2 - 0.04], 0.065, 'gun_black', { lod: 1, seg: 6, name: 'front coupler' });
  k.box([wrecked ? 0.08 : 0, couplerY - 0.09, S.L / 2 - 0.09], [0.26, 0.18, 0.18], 'metal_dark', { lod: 1, rotY: fSkew });
  k.limb([0, couplerY, S.zBodyEndR + 0.30], [0, couplerY, -S.L / 2 + 0.04], 0.065, 'gun_black', { lod: 1, seg: 6, name: 'rear coupler' });
  k.box([0, couplerY - 0.09, -S.L / 2 + 0.09], [0.26, 0.18, 0.18], 'metal_dark', { lod: 1 });
}

// 2. Side walls with hollow doorway cutouts, glazed windows, pillars, and exterior livery stripes
function buildBodyShell(k, c) {
  const { v, S, hasCab, bodyMat, stripeMat, glassMat, trimMat, wrecked, abandoned } = c;
  const wallT = 0.09;
  const zFrontWall = hasCab ? S.zCabBulk + 0.25 : S.zBodyEndF;
  const zRearWall = S.zBodyEndR;

  const d1A = S.zDoor1 + S.doorW / 2;
  const d1B = S.zDoor1 - S.doorW / 2;
  const d2A = S.zDoor2 + S.doorW / 2;
  const d2B = S.zDoor2 - S.doorW / 2;

  const wallSpans = [
    [zFrontWall, d1A, 'front bay'],
    [d1B, d2A, 'mid bay'],
    [d2B, zRearWall, 'rear bay'],
  ];

  const winH = S.yWinTop - S.yBelt;
  const headerH = S.yEave - S.yWinTop;
  const lowerH = S.yBelt - S.yUnder;
  const fullLen = (hasCab ? S.zCabBulk + 0.25 : S.zBodyEndF) - zRearWall;
  const fullMidZ = ((hasCab ? S.zCabBulk + 0.25 : S.zBodyEndF) + zRearWall) / 2;

  for (const sx of [-1, 1]) {
    const xWall = sx * (S.W / 2 - wallT / 2);
    const xGlass = sx * (S.W / 2 - 0.045);
    const outF = sx < 0 ? '-x' : '+x';
    const inF = sx < 0 ? '+x' : '-x';

    // Continuous upper side header above windows & doors (LOD2 outer + top face)
    wallBox(k, [xWall, S.yWinTop, fullMidZ], [wallT, headerH, fullLen], bodyMat, [outF, '+y'], [inF, '-y', '+z', '-z'], 'side upper header');

    // Lower walls & windows in the 3 bays around the 2 doorways
    for (const [za, zb, bayLabel] of wallSpans) {
      const len = za - zb;
      const zMid = (za + zb) / 2;
      // Lower body wall (yUnder -> yBelt)
      wallBox(k, [xWall, S.yUnder, zMid], [wallT, lowerH, len], bodyMat, [outF, '+y'], [inF, '-y', '+z', '-z'], bayLabel);

      // Clear window glass band (LOD2 outer face so interior is always visible through glass!)
      const gInset = 0.08;
      if (len > gInset * 2 + 0.2) {
        const gMat = wrecked && bayLabel === 'mid bay' && sx < 0 ? 'glass_dark' : glassMat;
        wallBox(k, [xGlass, S.yBelt + 0.02, zMid], [0.022, winH - 0.04, len - gInset * 2], gMat, [outF], [inF, '+y', '-y', '+z', '-z'], 'side window');
      }

      // Livery stripe along lower wall (proud by 12 mm so zero z-fighting, stops short of doorways)
      k.box([sx * (S.W / 2 + 0.006), S.yBelt - 0.26, zMid], [0.012, 0.16, len - 0.10], stripeMat, {
        lod: 1,
        skip: [inF],
        name: 'livery stripe',
      });

      // Commuter fluted stainless corrugation ribs below stripe (LOD0)
      if (v === 'commuter' && k.lod === 0) {
        for (const ry of [S.yUnder + 0.16, S.yUnder + 0.34, S.yUnder + 0.52]) {
          k.box([sx * (S.W / 2 + 0.005), ry, zMid], [0.012, 0.032, len - 0.12], abandoned ? 'rust' : 'chrome', { lod: 0, skip: [inF] });
        }
      }

      // Window vertical mullions dividing each bay into commuter/metro windows (LOD1)
      const nPanes = bayLabel === 'mid bay' ? (v === 'commuter' ? 4 : 3) : (v === 'commuter' ? 3 : 2);
      for (let i = 0; i <= nPanes; i++) {
        const pz = zb + 0.04 + (i / nPanes) * (len - 0.08);
        k.box([xGlass, S.yBelt, pz], [0.070, winH, 0.08], i === 0 || i === nPanes ? bodyMat : trimMat, { lod: 1, name: 'window pillar' });
      }
      // Commuter upper window transom bar (LOD0)
      if (v === 'commuter' && k.lod === 0) {
        k.box([xGlass, S.yBelt + winH * 0.68, zMid], [0.040, 0.035, len - 0.12], trimMat, { lod: 0 });
      }
    }

    // Doorway jamb rubber gasket frames & exterior door track rail above doorways (LOD1 / LOD0)
    for (const zd of [S.zDoor1, S.zDoor2]) {
      const ja = zd + S.doorW / 2 - 0.025;
      const jb = zd - S.doorW / 2 + 0.025;
      for (const jz of [ja, jb]) {
        k.box([sx * (S.W / 2 - 0.045), S.yFloor, jz], [0.110, S.yWinTop - S.yFloor, 0.05], 'gun_black', { lod: 1 });
      }
      // Door sill threshold plate & commuter lower boarding step
      k.box([sx * (S.W / 2 - 0.03), S.yUnder, zd], [0.10, S.yFloor - S.yUnder, S.doorW], trimMat, { lod: 1 });
      if (v === 'commuter' && k.lod <= 1) {
        k.box([sx * (S.W / 2 + 0.03), S.yUnder - 0.16, zd], [0.14, 0.04, S.doorW - 0.06], 'metal_dark', { lod: 1 });
      }
      // Exterior overhead door slide track hood (covers doorway + slide zone)
      if (k.lod === 0) {
        k.box([sx * (S.W / 2 + 0.036), S.yWinTop + 0.05, zd + S.doorSlide / 2], [0.072, 0.06, S.doorW + S.doorSlide + 0.14], trimMat, { lod: 0 });
      }
    }
  }
}

// 3. Front cab (+Z when cab: true) / gangway vestibule ends (-Z always, +Z when cab: false)
function buildEndsAndCab(k, c) {
  const { v, S, hasCab, bodyMat, stripeMat, trimMat, glassMat, headMat, tailMat, wrecked, abandoned } = c;
  const endW = S.W - 0.18;

  // --- REAR (-Z) END WALL & GANGWAY VESTIBULE BELLOWS (always) ---
  drawGangwayEnd(k, c, S.zBodyEndR, -1);

  // --- FRONT (+Z) END ---
  if (!hasCab) {
    // Intermediate trailer car: matching gangway vestibule at +Z + marker lights
    drawGangwayEnd(k, c, S.zBodyEndF, 1);
    return;
  }

  // Driver's cab (+Z)
  if (v === 'commuter') {
    // Aerodynamic sloped commuter nose profile (LOD2 silhouette)
    const zBulk = S.zCabBulk + 0.25;
    const zNose = S.zCabFront;
    const zDashF = zNose - 0.18;
    const zWindTop = zBulk + 0.56;

    // Lower nose body wedge from underframe up to windshield beltline (LOD2)
    k.profile([0, 0, 0], [
      [zBulk, S.yUnder],
      [zNose - 0.06, S.yUnder + 0.12],
      [zNose, S.yUnder + 0.34],
      [zDashF, S.yBelt + 0.06],
      [zBulk, S.yBelt + 0.06],
    ], S.W - 0.06, bodyMat, { lod: 2, rotY: -90, name: 'commuter cab nose' });

    // Front pilot / cowcatcher skirt under nose (LOD1)
    k.box([0, S.yUnder - 0.32, zNose - 0.24], [S.W - 0.26, 0.36, 0.34], wrecked ? 'metal_dark' : 'gun_black', { lod: 1, rotY: wrecked ? 6 : 0, name: 'front pilot skirt' });

    // Raked panoramic cab windshield (LOD2)
    k.profile([0, 0, 0], [
      [zDashF - 0.02, S.yBelt + 0.04],
      [zDashF + 0.03, S.yBelt + 0.04],
      [zWindTop + 0.04, S.yWinTop + 0.08],
      [zWindTop - 0.02, S.yWinTop + 0.08],
    ], S.W - 0.32, glassMat, { lod: 2, rotY: -90, name: 'cab windshield' });

    // Cab side A-pillars, sloped trapezoidal side window glass & roof brow header (LOD2)
    for (const sx of [-1, 1]) {
      k.limb([sx * (S.W / 2 - 0.10), S.yBelt + 0.06, zDashF], [sx * (S.W / 2 - 0.10), S.yEave, zWindTop], 0.08, bodyMat, { lod: 1, seg: 6 });
      // Cab side window glass matching A-pillar rake (never pokes past sloped windshield)
      k.profile([sx * (S.W / 2 - 0.05), 0, 0], [
        [zBulk + 0.06, S.yBelt + 0.06],
        [zDashF - 0.12, S.yBelt + 0.06],
        [zWindTop - 0.06, S.yWinTop - 0.02],
        [zBulk + 0.06, S.yWinTop - 0.02],
      ], 0.024, glassMat, { lod: 1, rotY: -90 });
    }
    k.profile([0, 0, 0], [
      [zBulk, S.yWinTop + 0.08],
      [zWindTop + 0.04, S.yWinTop + 0.08],
      [zWindTop - 0.12, S.yRoof - 0.04],
      [zBulk, S.yRoof - 0.04],
    ], S.W - 0.06, bodyMat, { lod: 2, rotY: -90, name: 'cab roof brow' });

    // Blank head-sign LED box above windshield (STRICTLY BLANK — E044 rule!)
    k.box([0, S.yWinTop + 0.16, zWindTop + 0.01], [1.18, 0.24, 0.05], 'gun_black', { lod: 1, name: 'headsign housing' });
    k.box([0, S.yWinTop + 0.18, zWindTop + 0.042], [1.06, 0.18, 0.02], 'screen_off', { lod: 1, name: 'blank headsign' });

    // Front livery band & dual headlights
    k.box([0, S.yBelt - 0.18, zNose - 0.04], [S.W - 0.20, 0.16, 0.06], stripeMat, { lod: 1 });
    for (const sx of [-1, 1]) {
      const hMat = wrecked && sx < 0 ? 'gun_black' : headMat;
      k.box([sx * (S.W / 2 - 0.42), S.yUnder + 0.56, zNose - 0.02], [0.30, 0.16, 0.06], hMat, { lod: 1, name: 'headlight' });
      if (k.lod === 0) {
        k.box([sx * (S.W / 2 - 0.42), S.yUnder + 0.78, zNose - 0.04], [0.16, 0.08, 0.04], wrecked ? 'gun_black' : tailMat, { lod: 0 });
      }
    }
    if (k.lod === 0) {
      for (const wx of [-0.45, 0.45]) {
        k.limb([wx, S.yBelt + 0.08, zDashF + 0.04], [wx + 0.35, S.yBelt + 0.48, zDashF - 0.18], 0.014, 'gun_black', { lod: 0, seg: 4 });
      }
    }
  } else {
    // Urban Metro Cab (+Z): chamfered vertical subway front with recessed windshield & blank head-sign
    const zFront = S.zCabFront;
    const zBulk = S.zCabBulk + 0.25;
    const zWindTop = zFront - 0.18;

    // Lower front mask + anti-climber bumper beam (LOD2)
    wallBox(k, [0, S.yUnder, zFront - 0.12], [endW, S.yBelt - S.yUnder, 0.24], bodyMat, ['+z', '+y'], ['-z', '+x', '-x', '-y'], 'metro front mask');
    k.box([0, S.yUnder - 0.02, zFront + 0.02], [S.W - 0.16, 0.16, 0.10], wrecked ? 'rust' : 'gun_black', { lod: 1, rotY: wrecked ? 5 : 0, name: 'anti-climber bumper' });

    // Front cab glass & corner pillars (LOD2)
    k.box([0, S.yBelt, zFront - 0.14], [endW - 0.34, S.yWinTop - S.yBelt, 0.03], glassMat, { lod: 2, name: 'metro cab windshield' });
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 - 0.14), S.yBelt, zFront - 0.12], [0.22, S.yWinTop - S.yBelt, 0.24], bodyMat, { lod: 1 });
      // Cab side windows
      k.box([sx * (S.W / 2 - 0.05), S.yBelt + 0.02, (zBulk + zFront - 0.22) / 2], [0.024, S.yWinTop - S.yBelt - 0.04, zFront - zBulk - 0.38], glassMat, { lod: 1 });
    }
    // Center cab emergency door divider mullion
    k.box([0, S.yBelt, zFront - 0.10], [0.08, S.yWinTop - S.yBelt, 0.08], trimMat, { lod: 1 });

    // Front upper brow & blank head-sign box (STRICTLY BLANK — E044 rule!)
    wallBox(k, [0, S.yWinTop, zFront - 0.14], [endW, S.yEave - S.yWinTop, 0.24], bodyMat, ['+z', '+y'], ['-z', '+x', '-x', '-y'], 'metro cab brow');
    k.box([0, S.yWinTop + 0.06, zFront - 0.01], [1.26, 0.26, 0.04], 'gun_black', { lod: 1, name: 'headsign housing' });
    k.box([0, S.yWinTop + 0.09, zFront + 0.015], [1.14, 0.20, 0.02], 'screen_off', { lod: 1, name: 'blank headsign' });

    // Metro front livery stripe + dual headlight housings
    k.box([0, S.yBelt - 0.24, zFront + 0.008], [endW - 0.12, 0.16, 0.024], stripeMat, { lod: 1 });
    for (const sx of [-1, 1]) {
      const hMat = wrecked && sx < 0 ? 'gun_black' : headMat;
      k.box([sx * (S.W / 2 - 0.42), S.yUnder + 0.36, zFront + 0.012], [0.28, 0.15, 0.04], hMat, { lod: 1, name: 'headlight' });
      if (k.lod === 0) {
        k.box([sx * (S.W / 2 - 0.22), S.yWinTop + 0.14, zFront + 0.01], [0.12, 0.10, 0.03], tailMat, { lod: 0 });
      }
    }
    if (k.lod === 0) {
      k.limb([-0.42, S.yBelt + 0.04, zFront - 0.09], [-0.08, S.yBelt + 0.48, zFront - 0.09], 0.014, 'gun_black', { lod: 0, seg: 4 });
      k.limb([0.28, S.yBelt + 0.04, zFront - 0.09], [0.62, S.yBelt + 0.48, zFront - 0.09], 0.014, 'gun_black', { lod: 0, seg: 4 });
    }
  }

  // Interior driver cab bulkhead & control desk (when cab: true)
  const zBulk = S.zCabBulk + 0.25;
  k.box([0, S.yFloor, zBulk], [S.W - 0.22, S.yEave - S.yFloor, 0.08], abandoned ? 'metal_dark' : 'plastic_white', { lod: 2, skip: ['-y'], name: 'cab bulkhead' });
  k.box([0, S.yFloor + 0.02, zBulk + 0.05], [0.76, 1.88, 0.04], trimMat, { lod: 0 });
  // Driver console desk & seat
  const zDesk = S.zCabFront - 0.56;
  k.box([-0.38, S.yFloor, zDesk], [0.95, 0.82, 0.44], 'gun_black', { lod: 1, name: 'cab control desk' });
  k.box([-0.45, S.yFloor + 0.38, zDesk - 0.52], [0.46, 0.12, 0.44], c.seatMat, { lod: 1, name: 'driver seat' });
  k.box([-0.45, S.yFloor + 0.50, zDesk - 0.70], [0.44, 0.58, 0.10], c.seatMat, { lod: 1 });
  if (k.lod === 0) {
    // Master controller throttle handle & cab brake lever
    k.limb([-0.28, S.yFloor + 0.82, zDesk], [-0.28, S.yFloor + 0.96, zDesk - 0.08], 0.018, 'plastic_red', { lod: 0, seg: 5 });
    k.limb([-0.62, S.yFloor + 0.82, zDesk], [-0.62, S.yFloor + 0.94, zDesk + 0.05], 0.016, 'chrome', { lod: 0, seg: 5 });
  }
}

// Helper: flat car-end wall with recessed pass-through gangway door + rubber accordion bellows
function drawGangwayEnd(k, c, zEnd, dirZ) {
  const { S, bodyMat, glassMat, headMat, tailMat } = c;
  const endW = S.W - 0.18;
  const outF = dirZ > 0 ? '+z' : '-z';
  const inF = dirZ > 0 ? '-z' : '+z';
  const zWall = zEnd - dirZ * 0.05;

  // Left & right end cheeks flanking pass-through gangway door (0.96 m wide)
  for (const sx of [-1, 1]) {
    const cx = sx * ((endW / 2 + 0.48) / 2);
    const cw = endW / 2 - 0.48;
    wallBox(k, [cx, S.yUnder, zWall], [cw, S.yEave - S.yUnder, 0.10], bodyMat, [outF], [inF, '+x', '-x', '+y', '-y'], 'end cheek');
  }
  // Header above pass-through door
  const doorTop = S.yFloor + 1.92;
  wallBox(k, [0, doorTop, zWall], [0.96, S.yEave - doorTop, 0.10], bodyMat, [outF, '+y'], [inF, '+x', '-x', '-y'], 'end header');
  // Recessed pass-through bulkhead door & window (glass 10 mm proud on both faces)
  k.box([0, S.yFloor, zWall - dirZ * 0.02], [0.92, 1.90, 0.05], 'metal_dark', { lod: 1 });
  k.box([0, S.yFloor + 0.96, zWall - dirZ * 0.02], [0.46, 0.68, 0.072], glassMat, { lod: 1 });

  // Accordion rubber gangway vestibule bellows extending to ±(L/2 - 0.04)
  const belLen = 0.28;
  const zBel = zEnd + dirZ * (belLen / 2);
  k.box([0, S.yFloor - 0.04, zBel], [1.14, 2.02, belLen], 'gun_black', { lod: 2, faces: [outF, '+y'], name: 'gangway bellows' });
  k.box([0, S.yFloor - 0.04, zBel], [1.14, 2.02, belLen], 'gun_black', { lod: 1, faces: [inF, '+x', '-x', '-y'] });
  if (k.lod === 0) {
    for (let i = 0; i < 3; i++) {
      const fz = zEnd + dirZ * (0.06 + i * 0.09);
      k.box([0, S.yFloor - 0.02, fz], [1.18, 2.04, 0.032], 'rubber', { lod: 0 });
    }
  }

  // End marker lights (used as headlights if intermediate car +Z, taillights at -Z)
  for (const sx of [-1, 1]) {
    k.box([sx * (S.W / 2 - 0.34), S.yUnder + 0.44, zEnd + dirZ * 0.015], [0.20, 0.14, 0.04], dirZ > 0 ? headMat : tailMat, { lod: 1 });
  }
}

// 4. Crowned / chamfered roof, HVAC pods & commuter folded pantograph
function buildRoofEquipment(k, c) {
  const { v, S, hasCab, roofMat, wrecked, abandoned } = c;
  const zFront = hasCab ? S.zCabBulk + 0.80 : S.zBodyEndF;
  const zRear = S.zBodyEndR;
  const roofLen = zFront - zRear;
  const roofZ = (zFront + zRear) / 2;

  // Main structural roof deck (LOD2 top face)
  wallBox(k, [0, S.yEave, roofZ], [S.W - 0.06, 0.08, roofLen], roofMat, ['+y'], ['-y', '+x', '-x', '+z', '-z'], 'roof deck');

  // Crowned / chamfered upper roof shell (LOD2 so roof profile reads cleanly at far distance)
  const crownW = v === 'commuter' ? S.W - 0.44 : S.W - 0.36;
  const zCrownF = hasCab ? zFront - 0.25 : zFront - 0.10;
  k.profile([0, 0, 0], [
    [zRear + 0.08, S.yEave + 0.08],
    [zCrownF, S.yEave + 0.08],
    [zCrownF - 0.24, S.yRoof],
    [zRear + 0.24, S.yRoof],
  ], crownW, roofMat, { lod: 2, rotY: -90, name: 'roof crown' });

  // Streamlined roof HVAC AC pods (2 per car; tilted on wrecked)
  const podMat = abandoned ? 'rust' : 'plastic_white';
  const podH = v === 'commuter' ? 0.22 : 0.18;
  for (const [idx, pz] of [[0, v === 'commuter' ? 2.1 : 1.8], [1, v === 'commuter' ? -4.2 : -3.4]]) {
    const rot = wrecked && idx === 0 ? 7 : 0;
    k.box([0, S.yRoof, pz], [1.72, podH, 2.85], podMat, { lod: 2, rotY: rot, skip: ['-y'], name: 'roof HVAC pod' });
    if (k.lod === 0) {
      k.box([0, S.yRoof + 0.03, pz], [1.76, 0.12, 2.30], 'metal_dark', { lod: 0, rotY: rot });
    }
  }

  // Commuter folded pantograph & insulators on rear roof (watch total height <= 4.7 m!)
  if (v === 'commuter' && k.lod <= 1) {
    const pZ = -0.95;
    const pY = S.yRoof;
    k.box([0, pY, pZ], [1.10, 0.08, 1.35], 'metal_dark', { lod: 1, skip: ['-y'], name: 'pantograph frame' });
    // Folded lower & upper pantograph arms + collector head bow (kept compact <= 3.84 m)
    k.limb([-0.32, pY + 0.10, pZ + 0.50], [-0.32, pY + 0.24, pZ - 0.45], 0.024, 'plastic_red', { lod: 1, seg: 5 });
    k.limb([0.32, pY + 0.10, pZ + 0.50], [0.32, pY + 0.24, pZ - 0.45], 0.024, 'plastic_red', { lod: 1, seg: 5 });
    k.limb([-0.32, pY + 0.24, pZ - 0.45], [-0.32, pY + 0.34, pZ + 0.45], 0.020, 'chrome', { lod: 1, seg: 5 });
    k.limb([0.32, pY + 0.24, pZ - 0.45], [0.32, pY + 0.34, pZ + 0.45], 0.020, 'chrome', { lod: 1, seg: 5 });
    k.limb([-0.68, pY + 0.34, pZ + 0.45], [0.68, pY + 0.34, pZ + 0.45], 0.026, 'metal_dark', { lod: 1, seg: 6 });
    if (k.lod === 0) {
      for (const ix of [-0.46, 0.46]) for (const iz of [pZ - 0.52, pZ + 0.52]) {
        k.cyl([ix, pY, iz], 0.05, 0.12, 'plastic_white', { lod: 0, seg: 6 });
      }
    }
  }
}

// 5. Four sliding side doors (doors_l1, doors_l2, doors_r1, doors_r2)
function buildSlidingDoors(k, c) {
  const { S, doorMat, trimMat, glassMat, wrecked } = c;
  const doorH = S.yWinTop + 0.04 - S.yFloor;
  const leafThick = 0.040;
  const beltH = S.yBelt - S.yFloor;
  const winH = doorH - beltH - 0.14;

  const drawDoor = (name, sx, zCenter, restSlide) => {
    // Placed 22 mm proud of outer wall W/2 so sliding +Z over wall/stripe has >= 10 mm clearance (zero z-fighting!)
    const xLeaf = sx * (S.W / 2 + 0.022 + leafThick / 2);
    const outF = sx < 0 ? '-x' : '+x';
    const inF = sx < 0 ? '+x' : '-x';
    const pivot = [sx * (S.W / 2 + 0.022), S.yFloor, zCenter];

    k.joint(name, { pivot, axis: [0, 0, 1], kind: 'slide', min: 0, max: S.doorSlide, rest: restSlide }, () => {
      // Lower solid door panel (LOD2 outer face)
      wallBox(k, [xLeaf, S.yFloor, zCenter], [leafThick, beltH, S.doorW], doorMat, [outF], [inF, '+y', '-y', '+z', '-z'], name);
      // Side stiles & top rail framing twin door windows (stiles & mullion butt cleanly below top header rail)
      const stileH = S.yWinTop - 0.10 - S.yBelt;
      for (const sz of [-1, 1]) {
        k.box([xLeaf, S.yBelt, zCenter + sz * (S.doorW / 2 - 0.07)], [leafThick, stileH, 0.14], doorMat, { lod: 1 });
      }
      // Center vertical mullion / twin-leaf meeting seal (LOD1)
      k.box([xLeaf, S.yBelt, zCenter], [leafThick + 0.008, stileH, 0.08], 'gun_black', { lod: 1 });
      // Top door header rail
      k.box([xLeaf, S.yWinTop - 0.10, zCenter], [leafThick, 0.14, S.doorW], doorMat, { lod: 1 });
      // Door window glazing (twin panes)
      const isBroken = wrecked && (name === 'doors_l1' || name === 'doors_r2');
      for (const sz of [-1, 1]) {
        if (isBroken && sz > 0) continue; // missing shattered pane when wrecked
        k.box([xLeaf, S.yBelt + 0.04, zCenter + sz * (S.doorW * 0.24)], [0.020, winH, S.doorW * 0.34], glassMat, { lod: 1 });
      }
      if (k.lod === 0) {
        // Exterior & interior door grab handles / emergency release recess
        k.box([xLeaf + sx * (leafThick / 2 + 0.008), S.yFloor + 0.92, zCenter], [0.016, 0.24, 0.036], trimMat, { lod: 0 });
      }
    });
  };

  drawDoor('doors_l1', -1, S.zDoor1, wrecked ? 0.55 : 0);
  drawDoor('doors_l2', -1, S.zDoor2, 0);
  drawDoor('doors_r1', 1, S.zDoor1, 0);
  drawDoor('doors_r2', 1, S.zDoor2, wrecked ? 0.42 : 0);
}

// 6. Hollow walkable interior: seats (2+2 commuter / longitudinal metro), stanchion poles, luggage racks & grab loops
function buildInterior(k, c) {
  const { v, S, hasCab, seatMat, poleMat, abandoned } = c;
  const zFront = hasCab ? S.zCabBulk - 0.10 : S.zBodyEndF - 0.35;
  const zRear = S.zBodyEndR + 0.35;
  const d1A = S.zDoor1 + S.doorW / 2 + 0.15;
  const d1B = S.zDoor1 - S.doorW / 2 - 0.15;
  const d2A = S.zDoor2 + S.doorW / 2 + 0.15;
  const d2B = S.zDoor2 - S.doorW / 2 - 0.15;

  // Vertical stanchion poles near doorways & aisle (LOD1 so poles read clearly at mid distance!)
  const poleTop = S.yEave - 0.02;
  const xPole = v === 'commuter' ? 0.46 : 0.34;
  for (const pz of [d1A, d1B, d2A, d2B]) {
    for (const sx of [-1, 1]) {
      k.limb([sx * xPole, S.yFloor, pz], [sx * xPole, poleTop, pz], 0.020, poleMat, { lod: 1, seg: 6, name: 'stanchion pole' });
    }
  }
  if (v === 'metro') {
    // Metro central aisle stanchion poles & continuous overhead grab rails (LOD1)
    for (const pz of [6.0, 0.0, -6.0]) {
      k.limb([0, S.yFloor, pz], [0, poleTop, pz], 0.022, poleMat, { lod: 1, seg: 6, name: 'center pole' });
    }
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.52, S.yFloor + 1.92, zRear + 0.4], [sx * 0.52, S.yFloor + 1.92, zFront - 0.4], 0.016, 'chrome', { lod: 1, seg: 5 });
    }
  } else {
    // Commuter overhead luggage racks along both side walls (LOD1)
    for (const sx of [-1, 1]) {
      const rx = sx * (S.W / 2 - 0.36);
      k.box([rx, S.yWinTop - 0.12, (zFront + zRear) / 2], [0.44, 0.03, zFront - zRear - 0.6], 'metal_dark', { lod: 1, name: 'luggage rack' });
    }
  }

  // Detailed passenger seats & hanging strap loops (LOD0)
  if (k.lod !== 0) return;

  if (v === 'commuter') {
    // Transverse 2+2 commuter seat rows in the 3 seating zones (clear of doorways!)
    const seatW = 0.84;
    const xSeat = 0.44 + seatW / 2;
    const zones = [
      [zFront - 0.55, d1A + 0.35, 3],
      [d1B - 0.45, d2A + 0.45, 5],
      [d2B - 0.35, zRear + 0.55, 3],
    ];
    for (const [za, zb, count] of zones) {
      for (let i = 0; i < count; i++) {
        const zr = za - (i / Math.max(1, count - 1)) * (za - zb);
        for (const sx of [-1, 1]) {
          k.box([sx * xSeat, S.yFloor + 0.38, zr], [seatW, 0.10, 0.44], seatMat, { lod: 0, skip: ['-y'], name: 'commuter seat' });
          k.box([sx * xSeat, S.yFloor + 0.48, zr - 0.17], [seatW, 0.62, 0.09], seatMat, { lod: 0, skip: ['-y'] });
          k.box([sx * xSeat, S.yFloor, zr], [0.18, 0.38, 0.18], 'gun_black', { lod: 0, skip: ['-y'] });
          // Top grab rail on seat back
          k.limb([sx * xSeat - seatW * 0.40, S.yFloor + 1.13, zr - 0.17], [sx * xSeat + seatW * 0.40, S.yFloor + 1.13, zr - 0.17], 0.014, 'chrome', { lod: 0, seg: 5 });
        }
      }
    }
  } else {
    // Longitudinal subway bench seats along left & right walls in the 3 seating zones
    const benchD = 0.48;
    const xBench = S.W / 2 - 0.11 - benchD / 2;
    const zones = [
      [zFront - 0.30, d1A + 0.12],
      [d1B - 0.12, d2A + 0.12],
      [d2B - 0.12, zRear + 0.30],
    ];
    for (const [za, zb] of zones) {
      const bLen = za - zb;
      const bz = (za + zb) / 2;
      for (const sx of [-1, 1]) {
        k.box([sx * xBench, S.yFloor + 0.36, bz], [benchD, 0.08, bLen], seatMat, { lod: 0, skip: ['-y'], name: 'metro bench' });
        k.box([sx * (S.W / 2 - 0.15), S.yFloor + 0.44, bz], [0.08, 0.46, bLen], seatMat, { lod: 0, skip: ['-y'] });
        k.box([sx * xBench, S.yFloor, bz], [0.34, 0.36, bLen - 0.16], 'metal_dark', { lod: 0, skip: ['-y'] });
      }
    }
    // Windscreen divider panels flanking all 4 doorway edges
    for (const wz of [S.zDoor1 + S.doorW / 2 + 0.08, S.zDoor1 - S.doorW / 2 - 0.08, S.zDoor2 + S.doorW / 2 + 0.08, S.zDoor2 - S.doorW / 2 - 0.08]) {
      for (const sx of [-1, 1]) {
        k.box([sx * (S.W / 2 - 0.36), S.yFloor + 0.44, wz], [0.48, 0.92, 0.03], abandoned ? 'metal_dark' : 'glass_dark', { lod: 0 });
      }
    }
    // Hanging grab strap handles along overhead rails
    for (let sz = zRear + 1.2; sz <= zFront - 1.2; sz += 1.45) {
      for (const sx of [-1, 1]) {
        k.limb([sx * 0.52, S.yFloor + 1.92, sz], [sx * 0.52, S.yFloor + 1.74, sz], 0.012, 'rubber', { lod: 0, seg: 4 });
        k.box([sx * 0.52, S.yFloor + 1.66, sz], [0.024, 0.09, 0.09], 'plastic_white', { lod: 0 });
      }
    }
  }
}

// 7. State dressing: grime, wrecked scorch & debris, abandoned rust/moss streaks (NO text/graffiti!)
function buildStateDress(k, c) {
  const { S, dirty, wrecked, abandoned } = c;
  if (k.lod !== 0) return;

  if (dirty || abandoned) {
    // Underframe grime & weathered lower skirt bands (>= 10 mm proud of corrugation ribs)
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 + 0.011), S.yUnder + 0.06, 0], [0.022, 0.24, 4.4], 'soil', { lod: 0, skip: [sx < 0 ? '+x' : '-x'] });
    }
  }
  if (wrecked) {
    // Scorch marks & crumpled front fender plate
    k.box([-S.W / 2 - 0.012, S.yBelt - 0.30, S.zDoor1 + 1.1], [0.024, 0.42, 1.40], 'soot', { lod: 0, skip: ['+x'] });
    k.box([0.32, S.yFloor + 0.01, S.zDoor2], [0.75, 0.03, 0.90], 'metal_dark', { lod: 0, rotY: 18 });
    k.box([-0.20, S.yRoof + 0.02, 2.2], [1.4, 0.04, 1.9], 'soot', { lod: 0 });
  }
  if (abandoned) {
    // Roof & floor rust/moss debris patches (plain solid colour patches, no text!)
    k.box([0.25, S.yRoof + 0.01, -1.8], [1.3, 0.02, 3.2], 'leaf_dark', { lod: 0, skip: ['-y'] });
    k.box([-0.22, S.yFloor + 0.01, 0.8], [0.85, 0.02, 2.6], 'soil', { lod: 0, skip: ['-y'] });
  }
}

// 8. Required anchors (identical across all 3 LODs)
function emitAnchors(k, c) {
  const { S, hasCab } = c;
  const xOut = S.W / 2 + 0.60;
  const zHead = hasCab ? S.zCabFront + 0.02 : S.zBodyEndF + 0.04;
  const yHead = hasCab ? S.yUnder + (c.v === 'commuter' ? 0.64 : 0.44) : S.yUnder + 0.50;
  const xHead = hasCab ? S.W / 2 - 0.42 : S.W / 2 - 0.34;

  k.point('enter_l1', [-xOut, 0, S.zDoor1], [1, 0, 0]);
  k.point('enter_l2', [-xOut, 0, S.zDoor2], [1, 0, 0]);
  k.point('enter_r1', [xOut, 0, S.zDoor1], [-1, 0, 0]);
  k.point('enter_r2', [xOut, 0, S.zDoor2], [-1, 0, 0]);
  k.point('aisle_front', [0, S.yFloor, S.zDoor1 - 0.6], [0, 0, -1]);
  k.point('aisle_back', [0, S.yFloor, S.zDoor2 + 0.6], [0, 0, 1]);
  k.point('light_head_l', [-xHead, yHead, zHead], [0, 0, 1], { kind: 'light', cone: 32 });
  k.point('light_head_r', [xHead, yHead, zHead], [0, 0, 1], { kind: 'light', cone: 32 });
}
