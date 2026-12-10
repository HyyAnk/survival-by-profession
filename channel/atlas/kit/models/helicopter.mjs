// Ground vehicle (kit v2, docs/item-models.md): Helicopter family (utility, transport).
// Frame: ground vehicle_large — y = 0 at landing skid bottoms, centred on X and Z, nose faces +Z, -X = left, +X = right.
export const meta = {
  id: 'helicopter',
  kit: 2,
  group: 'vehicle_large',
  title: 'Helicopter (utility / transport)',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['utility', 'transport'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'utility', state: 'clean', lights_on: true, seed: 1 },
  anchors: ['seat_driver', 'seat_front', 'enter_l', 'enter_r', 'winch', 'light_head'],
  samples: [
    { name: 'utility heli, clean', variant: 'utility', state: 'clean', lights_on: true, seed: 1 },
    { name: 'transport heli, clean', variant: 'transport', state: 'clean', lights_on: true, seed: 2 },
    { name: 'utility heli, dirty', variant: 'utility', state: 'dirty', lights_on: true, seed: 3 },
    { name: 'transport heli, wrecked', variant: 'transport', state: 'wrecked', lights_on: false, seed: 4 },
    { name: 'utility heli, burnt', variant: 'utility', state: 'burnt', lights_on: false, seed: 5 },
    { name: 'transport heli, rescue livery', variant: 'transport', state: 'clean', lights_on: true, seed: 6 },
  ],
};

const SPECS = {
  utility: {
    W_cab: 1.84,
    W_nose: 1.54,
    xSkid: 1.06,
    rSkid: 0.044,
    zSkidF: 3.55,
    zSkidTip: 4.10,
    zSkidR: -0.25,
    zStrutF: 2.85,
    zStrutR: 0.30,
    yBelly: 0.46,
    yFloor: 0.58,
    yBelt: 1.24,
    yCabRoof: 2.26,
    yDogTop: 2.86,
    yMastTop: 3.40,
    zNose: 5.36,
    zWindBot: 4.65,
    zWindTop: 3.25,
    zCabFront: 4.65,
    zCabRear: -0.45,
    zDoorF: 2.38,
    zDoorR: 0.98,
    doorSlide: 1.22,
    zBoomStart: -1.10,
    zBoomEnd: -5.65,
    yBoomStart: 1.72,
    yBoomEnd: 1.82,
    zMast: 1.12,
    rotorR: 5.05,
    bladeChord: 0.34,
    zTailRotor: -6.08,
    yTailRotor: 2.48,
    xTailRotor: -0.22,
    tailRotorR: 0.82,
    highTailStab: false,
    hasSponsons: false,
    winchDrop: 1.45,
  },
  transport: {
    W_cab: 2.38,
    W_nose: 1.98,
    xSkid: 1.32,
    rSkid: 0.052,
    zSkidF: 4.70,
    zSkidTip: 5.35,
    zSkidR: -0.75,
    zStrutF: 3.80,
    zStrutR: 0.15,
    yBelly: 0.56,
    yFloor: 0.70,
    yBelt: 1.50,
    yCabRoof: 2.88,
    yDogTop: 3.68,
    yMastTop: 4.78,
    zNose: 7.08,
    zWindBot: 6.12,
    zWindTop: 4.25,
    zCabFront: 6.12,
    zCabRear: -1.40,
    zDoorF: 3.05,
    zDoorR: 1.05,
    doorSlide: 1.72,
    zBoomStart: -2.35,
    zBoomEnd: -6.75,
    yBoomStart: 2.28,
    yBoomEnd: 2.48,
    zMast: 1.45,
    rotorR: 6.40,
    bladeChord: 0.44,
    zTailRotor: -7.28,
    yTailRotor: 3.62,
    xTailRotor: -0.26,
    tailRotorR: 1.08,
    highTailStab: true,
    hasSponsons: true,
    winchDrop: 1.85,
  },
};

export function build(k, p) {
  const v = SPECS[p.variant] ? p.variant : 'utility';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const burnt = st === 'burnt';
  const wrecked = st === 'wrecked';
  const dirty = st === 'dirty';
  const seg = [12, 8, 4][k.lod];

  // Seeded livery palettes (solid colours only — no text, badges, or warning stripes)
  const utilPaint = k.pick(['plastic_white', 'car_2', 'car_1', 'olive', 'car_4', 'plastic_yellow'], 'utility paint');
  const utilAccent = utilPaint === 'plastic_white' ? 'plastic_red'
    : utilPaint === 'plastic_yellow' ? 'car_11'
    : utilPaint === 'olive' ? 'tan'
    : 'plastic_white';
  const transPaint = k.pick(['olive', 'car_7', 'plastic_orange', 'car_11', 'tan'], 'transport paint');
  const transAccent = transPaint === 'plastic_orange' ? 'plastic_white'
    : transPaint === 'car_7' ? 'plastic_red'
    : 'gun_black';

  const cleanPaint = v === 'utility' ? utilPaint : transPaint;
  const cleanAccent = v === 'utility' ? utilAccent : transAccent;

  const paint = burnt ? 'soot' : cleanPaint;
  const accentMat = burnt ? 'soot' : cleanAccent;
  const trimMat = burnt ? 'soot' : 'gun_black';
  const skidMat = burnt ? 'soot' : wrecked ? 'rust' : 'metal_dark';
  const metalMat = burnt ? 'soot' : 'metal';
  const bladeMat = burnt ? 'soot' : 'gun_black';
  const bladeTipMat = burnt ? 'soot' : 'plastic_yellow';
  const glassMat = burnt ? null : dirty ? 'glass_dark' : 'glass_clear';
  const lightsOn = !!p.lights_on && !burnt && !wrecked;
  const headMat = burnt ? 'soot' : lightsOn ? 'lamp_glow' : 'lens';
  const beaconMat = burnt ? 'soot' : lightsOn ? 'light_red' : 'plastic_red';
  const navGreenMat = burnt ? 'soot' : lightsOn ? 'plastic_green' : 'metal_dark';
  const seatMat = burnt ? 'soot' : 'gun_black';

  const c = {
    v, S, st, burnt, wrecked, dirty, seg, lightsOn,
    paint, accentMat, trimMat, skidMat, metalMat, bladeMat, bladeTipMat,
    glassMat, headMat, beaconMat, navGreenMat, seatMat,
  };

  buildSkids(k, c);
  buildFuselage(k, c);
  buildCockpitAndInterior(k, c);
  buildTailAndStabilizers(k, c);
  buildDoorsAndWinch(k, c);
  buildRotors(k, c);
  buildStateDress(k, c);
  emitAnchors(k, c);
}

// 1. Tubular landing skids resting flush on y = 0 + boarding steps + transport sponsons
function buildSkids(k, c) {
  const { S, wrecked, burnt, skidMat, paint, trimMat, accentMat, seg } = c;
  const yC = S.rSkid;
  const cap = k.lod < 2;

  for (const sx of [-1, 1]) {
    const xS = sx * S.xSkid;
    const wreckedDrop = wrecked && sx < 0 ? 0.14 : 0;
    const xFus = sx * (S.W_cab * 0.36);

    k.limb([xS, yC, S.zSkidR], [xS, yC, S.zSkidF], S.rSkid, skidMat, { lod: 2, seg, caps: cap, name: 'skid tube' });
    k.limb([xS, yC, S.zSkidF], [xS, yC + 0.18, S.zSkidTip], S.rSkid * 0.92, skidMat, { lod: 2, seg, caps: cap, rEnd: S.rSkid * 0.72 });
    if (k.lod <= 1) {
      k.limb([xS, yC, S.zSkidR], [xS, yC + 0.03, S.zSkidR - 0.16], S.rSkid * 0.92, trimMat, { lod: 1, seg });
    }

    const yTopF = S.yBelly + 0.08 - wreckedDrop;
    const yTopR = S.yBelly + 0.06 - wreckedDrop;
    k.limb([xS, yC, S.zStrutF], [xFus, yTopF, S.zStrutF + 0.12], S.rSkid * 0.82, skidMat, { lod: 2, seg, caps: cap });
    k.limb([xS, yC, S.zStrutR], [xFus, yTopR, S.zStrutR - 0.12], S.rSkid * 0.82, skidMat, { lod: 2, seg, caps: cap });

    if (k.lod <= 1) {
      const xStep = sx * (S.xSkid + 0.09);
      const yStep = yC + 0.12;
      k.limb([xStep, yStep, S.zDoorR + 0.08], [xStep, yStep, S.zDoorF - 0.08], 0.018, trimMat, { lod: 1, seg: Math.min(seg, 6) });
      for (const bz of [S.zDoorR + 0.12, S.zDoorF - 0.12]) {
        k.limb([xS, yC, bz], [xStep, yStep, bz], 0.014, skidMat, { lod: 0, seg: 5 });
      }
      k.limb([xS, yC, S.zStrutF - 0.07], [xS, yC, S.zStrutF + 0.07], S.rSkid * 1.18, trimMat, { lod: 0, seg: 6 });
      k.limb([xS, yC, S.zStrutR - 0.07], [xS, yC, S.zStrutR + 0.07], S.rSkid * 1.18, trimMat, { lod: 0, seg: 6 });
    }
  }

  // Heavy transport variant: bulky streamlined side fuel sponsons with rounded noses
  if (S.hasSponsons) {
    const zSpF = S.zDoorR - 0.08;
    const zSpR = S.zCabRear - 0.65;
    for (const sx of [-1, 1]) {
      const xSp = sx * (S.W_cab / 2 + 0.18);
      k.profile([xSp, 0, 0], [
        [zSpR, S.yBelly + 0.08],
        [zSpF, S.yBelly + 0.06],
        [zSpF + 0.30, S.yBelly + 0.36],
        [zSpF - 0.08, S.yBelly + 0.66],
        [zSpR + 0.15, S.yBelly + 0.66],
        [zSpR - 0.18, S.yBelly + 0.34],
      ], 0.36, paint, { lod: 1, rotY: -90, name: 'side sponson' });
      // Rounded fairing nose cap on sponson
      k.ball([xSp, S.yBelly + 0.34, zSpF + 0.12], 0.18, accentMat, { lod: 0, detail: 0, squash: [0.95, 1.35, 1.4] });
      k.box([sx * (S.W_cab / 2 + 0.37), S.yBelly + 0.28, (zSpF + zSpR) / 2], [0.024, 0.09, zSpF - zSpR - 0.32], burnt ? 'soot' : 'rubber', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
    }
  }
}

// 2. Streamlined teardrop fuselage (strictly convex profile modules + turbine doghouse + nose radome)
function buildFuselage(k, c) {
  const { v, S, wrecked, burnt, paint, accentMat, trimMat, metalMat, seg } = c;
  const zMid = (S.zWindBot + S.zCabRear) / 2;

  // A. Lower belly & floor tub (strictly convex 4-pt side profile)
  k.profile([0, 0, 0], [
    [S.zCabRear + 0.25, S.yBelly],
    [S.zWindBot - 0.25, S.yBelly],
    [S.zWindBot, S.yFloor],
    [S.zCabRear, S.yFloor],
  ], S.W_cab, paint, { lod: 2, rotY: -90, name: 'cabin belly hull' });

  // B. Rounded nose chin & radome cone seamlessly meeting windshield base (yBelt - 0.02 at zWindBot)
  k.profile([0, 0, 0], [
    [S.zWindBot, S.yBelly + 0.06],
    [S.zNose - 0.04, S.yBelly + 0.42],
    [S.zNose - 0.22, S.yBelt - 0.12],
    [S.zWindBot, S.yBelt - 0.02],
  ], S.W_nose, paint, { lod: 2, rotY: -90, name: 'nose chin' });

  if (!wrecked) {
    // Streamlined recessed nose radome cap aligned cleanly with nose tip
    k.ball([0, S.yBelly + 0.48, S.zNose - 0.32], S.W_nose * 0.34, accentMat, {
      lod: 1,
      detail: 0,
      squash: [1.0, 0.50, 0.95],
      name: 'nose radome',
    });
  } else {
    k.box([0.08, S.yBelly + 0.22, S.zNose - 0.22], [S.W_nose * 0.62, 0.34, 0.40], trimMat, { lod: 1, rotY: 16 });
  }

  // C. Cabin side walls forward & aft of sliding door openings (hollow cabin doorway!)
  const wallThick = 0.12;
  const xWall = S.W_cab / 2 - wallThick / 2;
  const fWallLen = (S.zWindTop + 0.45) - S.zDoorF;
  const fWallZc = (S.zDoorF + S.zWindTop + 0.45) / 2;
  const rWallLen = S.zDoorR - S.zCabRear;
  const rWallZc = (S.zCabRear + S.zDoorR) / 2;

  for (const sx of [-1, 1]) {
    const outF = sx > 0 ? '+x' : '-x';
    const inF = sx > 0 ? '-x' : '+x';

    k.box([sx * xWall, S.yFloor, (S.zDoorF + S.zWindBot) / 2], [wallThick, S.yBelt - S.yFloor, S.zWindBot - S.zDoorF], paint, { lod: 1, skip: ['-y'] });
    if (fWallLen > 0.06) {
      k.box([sx * xWall, S.yBelt, fWallZc], [wallThick, S.yCabRoof - S.yBelt, fWallLen], paint, { lod: 1 });
    }
    if (rWallLen > 0.06) {
      // Keep outer face of lower aft cabin wall at LOD2 so far silhouette stays solid behind doors (only 4 tris total!)
      k.box([sx * xWall, S.yFloor, rWallZc], [wallThick, S.yBelt - S.yFloor + 0.12, rWallLen], paint, { lod: 2, faces: [outF] });
      k.box([sx * xWall, S.yFloor, rWallZc], [wallThick, S.yBelt - S.yFloor + 0.12, rWallLen], paint, { lod: 1, faces: [inF, '+y', '+z'] });
      k.box([sx * xWall, S.yCabRoof - 0.26, rWallZc], [wallThick, 0.26, rWallLen], paint, { lod: 1, skip: ['-z'] });
      k.box([sx * xWall, S.yBelt + 0.12, S.zCabRear + 0.18], [wallThick, S.yCabRoof - 0.26 - (S.yBelt + 0.12), 0.36], paint, { lod: 1, skip: ['-z'] });
      const zWin = (S.zDoorR + S.zCabRear + 0.36) / 2;
      const wWin = Math.max(0.28, rWallLen - 0.42);
      if (c.glassMat) {
        if (v === 'transport') {
          // Twin porthole cabin windows separated by a structural mullion
          const pw = (wWin - 0.18) / 2;
          for (const sz of [-1, 1]) {
            k.box([sx * xWall, S.yBelt + 0.14, zWin + sz * (pw / 2 + 0.09)], [0.024, S.yCabRoof - 0.30 - (S.yBelt + 0.14), pw], c.glassMat, { lod: 1 });
          }
          k.box([sx * xWall, S.yBelt + 0.12, zWin], [wallThick, S.yCabRoof - 0.26 - (S.yBelt + 0.12), 0.16], paint, { lod: 1 });
        } else {
          k.box([sx * xWall, S.yBelt + 0.12, zWin], [0.024, S.yCabRoof - 0.26 - (S.yBelt + 0.12), wWin], c.glassMat, { lod: 1 });
        }
      }
    }
    // Lower hull belly accent stripe (below yFloor so completely clear of sliding doors!)
    k.box([sx * (S.W_cab / 2 + 0.010), S.yBelly + 0.03, zMid], [0.024, 0.08, S.zWindBot - S.zCabRear - 0.65], accentMat, { lod: 0, skip: [inF] });
  }

  // D. Aft fuselage tapering transition into tail boom (plus rear cargo ramp clamshell on transport!)
  k.profile([0, 0, 0], [
    [S.zBoomStart, S.yBoomStart - 0.32],
    [S.zCabRear, S.yBelly + 0.08],
    [S.zCabRear, S.yCabRoof],
    [S.zBoomStart, S.yBoomStart + 0.38],
  ], S.W_cab * 0.72, paint, { lod: 2, rotY: -90, name: 'aft fuselage taper' });

  if (v === 'transport' && k.lod <= 1) {
    // Underslung rear cargo ramp door outline & bevel under tail boom transition
    k.profile([0, 0, 0], [
      [S.zBoomStart - 0.20, S.yBoomStart - 0.32],
      [S.zCabRear + 0.04, S.yBelly + 0.04],
      [S.zCabRear + 0.04, S.yBelly + 0.42],
      [S.zBoomStart - 0.20, S.yBoomStart - 0.10],
    ], S.W_cab * 0.56, trimMat, { lod: 1, rotY: -90, name: 'rear cargo ramp' });
  }

  // E. Cabin roof deck (LOD2 +y top face keeps cabin ceiling solid at far distance!) & rear bulkhead
  k.box([0, S.yCabRoof - 0.10, (S.zCabRear + S.zWindTop) / 2], [S.W_cab - 0.08, 0.12, S.zWindTop - S.zCabRear], paint, { lod: 2, faces: ['+y'], name: 'cabin roof' });
  k.box([0, S.yCabRoof - 0.10, (S.zCabRear + S.zWindTop) / 2], [S.W_cab - 0.08, 0.12, S.zWindTop - S.zCabRear], paint, { lod: 1, faces: ['-y', '+x', '-x', '+z'] });
  k.box([0, S.yFloor, S.zCabRear + 0.08], [S.W_cab - 0.20, S.yCabRoof - S.yFloor - 0.10, 0.08], burnt ? 'soot' : 'metal_dark', { lod: 1, skip: ['-y', '-z'], name: 'rear bulkhead' });

  // F. Upper turbine engine & transmission cowling ("doghouse")
  const zDogF = S.zWindTop - 0.25;
  const zDogR = S.zCabRear - 0.35;
  k.profile([0, 0, 0], [
    [zDogR, S.yCabRoof - 0.02],
    [zDogF, S.yCabRoof - 0.02],
    [zDogF - 0.65, S.yDogTop],
    [zDogR + 0.55, S.yDogTop],
  ], S.W_cab * 0.68, paint, { lod: 2, rotY: -90, name: 'engine cowling' });

  // Twin turbine intake pods & exhaust pipes on upper doghouse (LOD1/0)
  const xPod = S.W_cab * 0.26;
  const yPod = (S.yCabRoof + S.yDogTop) / 2 + 0.04;
  const zInlet = zDogF - 0.55;
  const zExh = zDogR + 0.20;
  for (const sx of [-1, 1]) {
    k.limb([sx * xPod, yPod, zExh], [sx * xPod, yPod, zInlet], v === 'utility' ? 0.17 : 0.25, paint, { lod: 1, seg: Math.min(seg, 8), name: 'turbine nacelle' });
    k.limb([sx * xPod, yPod, zInlet], [sx * xPod, yPod, zInlet + 0.10], v === 'utility' ? 0.14 : 0.21, trimMat, { lod: 0, seg: 8 });
    k.limb([sx * xPod, yPod, zExh], [sx * (xPod + 0.14), yPod - 0.04, zExh - 0.42], v === 'utility' ? 0.12 : 0.17, metalMat, { lod: 1, seg: Math.min(seg, 8), rEnd: v === 'utility' ? 0.10 : 0.14 });
    k.limb([sx * (xPod + 0.13), yPod - 0.04, zExh - 0.38], [sx * (xPod + 0.15), yPod - 0.04, zExh - 0.45], v === 'utility' ? 0.08 : 0.11, 'soot', { lod: 0, seg: 6 });
  }

  // Wire-strike cutters & antennas (LOD0)
  if (k.lod === 0) {
    k.wedge([0, S.yDogTop, S.zWindTop - 0.08], [0.025, 0.26, 0.16], trimMat, { high: '-z', lod: 0, name: 'upper wire cutter' });
    k.wedge([0, S.yBelly - 0.22, S.zCabRear + 0.65], [0.02, 0.22, 0.14], trimMat, { high: '+z', lod: 0, name: 'belly antenna' });
  }
}

// 3. Cockpit glass canopy, chin windows, structural pillars, seats, cyclic & avionics
function buildCockpitAndInterior(k, c) {
  const { v, S, wrecked, burnt, glassMat, paint, trimMat, seatMat, seg } = c;

  const xBrow = S.W_cab * 0.36;
  const xChin = S.W_nose * 0.40;
  k.limb([0, S.yBelt - 0.02, S.zWindBot], [0, S.yCabRoof - 0.02, S.zWindTop], 0.036, paint, { lod: 1, seg: 5, name: 'center windshield pillar' });
  for (const sx of [-1, 1]) {
    k.limb([sx * xChin, S.yBelt - 0.02, S.zWindBot - 0.08], [sx * xBrow, S.yCabRoof - 0.02, S.zWindTop], 0.042, paint, { lod: 1, seg: 5, name: 'A-pillar' });
    k.limb([sx * (S.W_cab / 2 - 0.06), S.yBelt, S.zDoorF + 0.18], [sx * xBrow, S.yCabRoof - 0.02, S.zWindTop], 0.038, paint, { lod: 1, seg: 5, name: 'B-pillar' });
  }

  if (glassMat && !wrecked) {
    k.profile([0, 0, 0], [
      [S.zWindBot, S.yBelt - 0.04],
      [S.zWindBot - 0.06, S.yBelt - 0.04],
      [S.zWindTop - 0.06, S.yCabRoof - 0.04],
      [S.zWindTop + 0.02, S.yCabRoof - 0.04],
    ], S.W_nose * 0.90, glassMat, { lod: 2, rotY: -90, name: 'cockpit windshield' });
    for (const sx of [-1, 1]) {
      k.profile([sx * (S.W_cab / 2 - 0.08), 0, 0], [
        [S.zDoorF + 0.20, S.yBelt],
        [S.zWindBot - 0.12, S.yBelt],
        [S.zWindTop, S.yCabRoof - 0.05],
        [S.zDoorF + 0.22, S.yCabRoof - 0.05],
      ], 0.020, glassMat, { lod: 1, rotY: -90 });
      // Lower chin window panes flanking nose radome (LOD0)
      k.profile([sx * (S.W_nose * 0.30), 0, 0], [
        [S.zNose - 0.24, S.yBelly + 0.42],
        [S.zWindBot - 0.04, S.yBelly + 0.22],
        [S.zWindBot - 0.04, S.yBelt - 0.06],
        [S.zNose - 0.24, S.yBelt - 0.14],
      ], 0.24, glassMat, { lod: 0, rotY: -90 });
    }
  } else if (wrecked) {
    for (const sx of [-1, 1]) {
      k.profile([sx * (S.W_nose * 0.28), 0, 0], [
        [S.zWindBot, S.yBelt - 0.04],
        [S.zWindBot - 0.05, S.yBelt - 0.04],
        [S.zWindBot - 0.26, S.yBelt + 0.22],
        [S.zWindBot - 0.18, S.yBelt + 0.24],
      ], 0.28, 'glass_dark', { lod: sx > 0 ? 2 : 1, rotY: -90 });
    }
  }

  const zDash = S.zWindBot - 0.36;
  const zSeat = zDash - 0.72;
  const xSeat = S.W_cab * 0.24;

  k.box([0, S.yFloor, zDash], [S.W_nose * 0.76, S.yBelt - S.yFloor - 0.04, 0.36], trimMat, { lod: 1, skip: ['-y'], name: 'instrument console' });
  k.box([0, S.yFloor + 0.36, zDash - 0.16], [0.28, 0.36, 0.34], trimMat, { lod: 0, name: 'center pedestal' });
  k.box([0, S.yBelt - 0.18, zDash - 0.18], [0.46, 0.16, 0.03], burnt || wrecked ? 'screen_off' : 'screen_on', { lod: 0, name: 'avionics MFD' });

  for (const sx of [-1, 1]) {
    const px = sx * xSeat;
    k.box([px, S.yFloor, zSeat], [0.32, 0.24, 0.32], trimMat, { lod: 1, skip: ['-y'] });
    k.box([px, S.yFloor + 0.24, zSeat], [0.44, 0.09, 0.44], seatMat, { lod: 1, skip: ['-y'], name: 'cockpit seat' });
    k.box([px, S.yFloor + 0.33, zSeat - 0.17], [0.42, 0.64, 0.10], seatMat, { lod: 1, skip: ['-y'] });
    if (k.lod === 0) {
      k.box([px, S.yFloor + 0.97, zSeat - 0.16], [0.22, 0.16, 0.09], seatMat, { lod: 0, skip: ['-y'] });
      k.limb([px, S.yFloor, zSeat + 0.32], [px, S.yFloor + 0.56, zSeat + 0.20], 0.016, trimMat, { lod: 0, seg: 5, name: 'cyclic stick' });
      k.limb([px - 0.24, S.yFloor + 0.08, zSeat - 0.12], [px - 0.24, S.yFloor + 0.34, zSeat + 0.24], 0.014, trimMat, { lod: 0, seg: 5, name: 'collective lever' });
    }
  }

  const zBench = (S.zDoorR + S.zCabRear + 0.28) / 2;
  const benchW = S.W_cab - 0.44;
  k.box([0, S.yFloor, zBench], [benchW, 0.32, 0.36], trimMat, { lod: 1, skip: ['-y'] });
  k.box([0, S.yFloor + 0.32, zBench], [benchW, 0.09, 0.44], seatMat, { lod: 1, skip: ['-y'], name: 'cabin bench' });
  k.box([0, S.yFloor + 0.41, zBench - 0.16], [benchW, 0.52, 0.09], seatMat, { lod: 1, skip: ['-y'] });

  if (k.lod === 0 && v === 'transport') {
    const zRow2 = S.zDoorF - 0.35;
    k.box([0, S.yFloor + 0.32, zRow2], [benchW * 0.72, 0.09, 0.42], seatMat, { lod: 0 });
    k.box([0, S.yFloor + 0.41, zRow2 - 0.16], [benchW * 0.72, 0.48, 0.09], seatMat, { lod: 0 });
  }

  k.limb([0, S.yBelly + 0.08, S.zNose - 0.42], [0, S.yBelly + 0.02, S.zNose - 0.22], 0.11, trimMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.12 });
  k.limb([0, S.yBelly + 0.02, S.zNose - 0.22], [0, S.yBelly + 0.00, S.zNose - 0.18], 0.10, c.headMat, { lod: 1, seg: Math.min(seg, 8), name: 'searchlight' });
}

// 4. Tapered tail boom, horizontal stabilizers, vertical swept fin, tail skid & beacons
function buildTailAndStabilizers(k, c) {
  const { S, paint, accentMat, trimMat, skidMat, beaconMat, navGreenMat, seg } = c;
  const cap = k.lod < 2;

  k.limb(
    [0, S.yBoomStart, S.zBoomStart + 0.25],
    [0, S.yBoomEnd, S.zBoomEnd],
    S.highTailStab ? 0.38 : 0.28,
    paint,
    { lod: 2, seg, rEnd: S.highTailStab ? 0.20 : 0.14, caps: cap, name: 'tail boom' }
  );

  const zFinBotF = S.zBoomEnd + 0.55;
  const zFinBotR = S.zBoomEnd - 0.15;
  const zFinTopF = S.zTailRotor + 0.38;
  const zFinTopR = S.zTailRotor - 0.34;
  const yFinTop = S.yTailRotor + (S.highTailStab ? 0.22 : 0.24);

  k.profile([0, 0, 0], [
    [zFinBotR, S.yBoomEnd - 0.14],
    [zFinBotF, S.yBoomEnd - 0.14],
    [zFinTopF, yFinTop],
    [zFinTopR, yFinTop],
  ], S.highTailStab ? 0.22 : 0.16, paint, { lod: 2, rotY: -90, name: 'vertical tail fin' });

  k.box([0, yFinTop - 0.04, (zFinTopF + zFinTopR) / 2], [S.highTailStab ? 0.24 : 0.18, 0.12, (zFinTopF - zFinTopR) * 0.92], accentMat, { lod: 1, skip: ['-y'] });
  k.limb([0, yFinTop + 0.08, zFinTopR + 0.18], [0, yFinTop + 0.18, zFinTopR + 0.18], 0.052, beaconMat, { lod: 1, seg: 6, name: 'tail beacon' });

  if (S.highTailStab) {
    // Asymmetric starboard (+X) high-mounted tailplane (S-92 / AW101 style, clear of -X tail rotor disc)
    const zStab = (zFinTopF + zFinTopR) / 2 - 0.06;
    const yStab = yFinTop - 0.14;
    k.box([0.92, yStab, zStab], [1.68, 0.10, 0.62], paint, { lod: 2, name: 'T-tail stabilizer' });
    k.box([1.76, yStab - 0.12, zStab], [0.05, 0.34, 0.56], accentMat, { lod: 1 });
  } else {
    const zStab = S.zBoomEnd + 1.10;
    k.box([0, S.yBoomEnd - 0.04, zStab], [2.15, 0.08, 0.48], paint, { lod: 2, name: 'horizontal stabilizer' });
    for (const sx of [-1, 1]) {
      k.box([sx * 1.08, S.yBoomEnd - 0.16, zStab], [0.04, 0.36, 0.44], accentMat, { lod: 1 });
      k.limb([sx * 1.11, S.yBoomEnd, zStab + 0.10], [sx * 1.14, S.yBoomEnd, zStab + 0.10], 0.032, sx > 0 ? beaconMat : navGreenMat, { lod: 0, seg: 5 });
    }
  }

  k.limb([0, S.yBoomEnd - 0.12, S.zBoomEnd + 0.35], [0, S.yBoomEnd - 0.54, S.zBoomEnd - 0.25], 0.024, skidMat, { lod: 1, seg: 5, name: 'tail skid' });
}

// 5. Sliding left/right cabin doors (door_l, door_r) & rescue hoist boom + sliding winch hook
function buildDoorsAndWinch(k, c) {
  const { S, wrecked, burnt, paint, accentMat, trimMat, metalMat, glassMat, seg } = c;
  const doorLen = S.zDoorF - S.zDoorR;
  const zDoorMid = (S.zDoorF + S.zDoorR) / 2;
  const doorH = S.yCabRoof - S.yFloor - 0.14;
  const yDoorBot = S.yFloor + 0.04;
  const xDoor = S.W_cab / 2 + 0.032;

  const drawDoor = (name, sx, restSlide) => {
    const outFace = sx > 0 ? '+x' : '-x';
    const inFace = sx > 0 ? '-x' : '+x';

    if (k.lod <= 1) {
      k.limb(
        [sx * (S.W_cab / 2 + 0.012), S.yCabRoof - 0.08, S.zDoorF + 0.08],
        [sx * (S.W_cab / 2 + 0.012), S.yCabRoof - 0.08, S.zDoorR - S.doorSlide - 0.06],
        0.018, trimMat, { lod: 1, seg: 5, name: 'door rail' }
      );
      k.limb(
        [sx * (S.W_cab / 2 + 0.012), S.yFloor + 0.03, S.zDoorF + 0.08],
        [sx * (S.W_cab / 2 + 0.012), S.yFloor + 0.03, S.zDoorR - S.doorSlide - 0.06],
        0.016, trimMat, { lod: 0, seg: 5 }
      );
    }

    k.joint(name, { pivot: [sx * xDoor, yDoorBot + doorH / 2, zDoorMid], axis: [0, 0, -1], kind: 'slide', min: 0, max: S.doorSlide, rest: restSlide }, () => {
      const lowerH = S.yBelt - yDoorBot + 0.08;
      k.box([sx * xDoor, yDoorBot, zDoorMid], [0.064, lowerH, doorLen], paint, { lod: 2, faces: [outFace], name: `${name} panel` });
      k.box([sx * xDoor, yDoorBot, zDoorMid], [0.064, lowerH, doorLen], paint, { lod: 1, faces: [inFace, '+y', '-y', '+z', '-z'] });

      const winBot = yDoorBot + lowerH;
      const winTop = yDoorBot + doorH - 0.14;
      const winH = winTop - winBot;
      k.box([sx * xDoor, winTop, zDoorMid], [0.064, 0.14, doorLen], paint, { lod: 1 });
      for (const sz of [-1, 1]) {
        k.box([sx * xDoor, winBot, zDoorMid + sz * (doorLen / 2 - 0.07)], [0.064, winH, 0.14], paint, { lod: 1 });
      }
      if (glassMat && !(wrecked && sx < 0)) {
        k.box([sx * xDoor, winBot, zDoorMid], [0.024, winH, doorLen - 0.28], glassMat, { lod: 1, name: `${name} window` });
      }
      if (k.lod === 0) {
        k.box([sx * (xDoor + 0.044), S.yBelt - 0.02, zDoorMid + doorLen * 0.32], [0.024, 0.04, 0.20], trimMat, { lod: 0 });
        k.box([sx * (xDoor + 0.042), yDoorBot + 0.08, zDoorMid], [0.018, 0.10, doorLen - 0.08], accentMat, { lod: 0, skip: [inFace] });
      }
    });
  };

  drawDoor('door_l', -1, wrecked ? 0.55 : 0);
  drawDoor('door_r', 1, 0);

  // Rescue hoist boom on right (+X) side above door_r + sliding winch hook
  const zWinch = S.zDoorF - 0.30;
  const xWall = S.W_cab / 2;
  const xBoom = xWall + 0.38;
  const yBoom = S.yCabRoof - 0.04;
  k.limb([xWall + 0.08, yBoom, zWinch - 0.20], [xWall + 0.08, yBoom, zWinch + 0.20], 0.11, trimMat, { lod: 1, seg: Math.min(seg, 8), name: 'hoist drum' });
  k.limb([xWall + 0.06, yBoom, zWinch], [xBoom, yBoom, zWinch], 0.036, metalMat, { lod: 1, seg: 6, name: 'hoist boom' });
  k.limb([xWall - 0.02, yBoom - 0.32, zWinch], [xBoom - 0.06, yBoom - 0.02, zWinch], 0.026, metalMat, { lod: 1, seg: 5 });

  const winchRest = wrecked ? 0.45 : 0;
  const yHookTop = yBoom - 0.44;
  const yHookBot = yHookTop - 0.22;
  k.joint('winch', { pivot: [xBoom, yBoom, zWinch], axis: [0, -1, 0], kind: 'slide', min: 0, max: S.winchDrop, rest: winchRest }, () => {
    k.limb([xBoom, yBoom - 0.02, zWinch], [xBoom, yHookTop, zWinch], 0.014, metalMat, { lod: 1, seg: 5, name: 'winch cable' });
    k.ball([xBoom, yHookTop - 0.04, zWinch], 0.055, burnt ? 'soot' : 'plastic_yellow', { lod: 1, detail: 0, name: 'winch bumper' });
    k.box([xBoom, yHookBot, zWinch], [0.075, 0.14, 0.075], trimMat, { lod: 2, name: 'winch hook' });
    k.point('winch', [xBoom, yHookBot, zWinch], [0, -1, 0]);
  });
}

// 6. Main rotor mast + 4-blade rotor_main + multi-blade rotor_tail
function buildRotors(k, c) {
  const { v, S, wrecked, burnt, bladeMat, bladeTipMat, trimMat, metalMat, seg } = c;

  k.limb([0, S.yDogTop - 0.08, S.zMast], [0, S.yMastTop, S.zMast], v === 'transport' ? 0.16 : 0.12, metalMat, { lod: 2, seg, caps: k.lod < 2, name: 'main mast' });
  if (k.lod <= 1) {
    k.limb([0, S.yDogTop + 0.16, S.zMast], [0, S.yDogTop + 0.24, S.zMast], v === 'transport' ? 0.28 : 0.22, trimMat, { lod: 1, seg: Math.min(seg, 8) });
  }

  const yBlade = S.yMastTop + 0.02;
  k.joint('rotor_main', { pivot: [0, yBlade, S.zMast], axis: [0, 1, 0], kind: 'spin' }, () => {
    k.limb([0, yBlade - 0.04, S.zMast], [0, yBlade + (v === 'transport' ? 0.16 : 0.10), S.zMast], S.bladeChord * 0.80, trimMat, {
      lod: 2,
      seg,
      rEnd: S.bladeChord * 0.38,
      name: 'main rotor hub',
    });

    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    for (let i = 0; i < 4; i++) {
      const [dx, dz] = dirs[i];
      const alongZ = dx === 0;
      const tipLen = 0.34;
      const snapped = wrecked && i === 0;
      const drooped = wrecked && (i === 1 || i === 3);
      const droopDrop = i === 1 ? 0.92 : 0.56;
      const fullR = snapped ? S.rotorR * 0.45 : S.rotorR;
      const mainLen = fullR - 0.32 - (snapped ? 0 : tipLen);

      if (drooped) {
        k.limb(
          [dx * 0.28, yBlade, S.zMast + dz * 0.28],
          [dx * (fullR * 0.90), yBlade - droopDrop, S.zMast + dz * (fullR * 0.90)],
          S.bladeChord * 0.24, bladeMat, { lod: 2, seg: 4, name: 'drooped main blade' }
        );
      } else {
        const cOff = 0.30 + mainLen / 2;
        const size = alongZ ? [S.bladeChord, 0.044, mainLen] : [mainLen, 0.044, S.bladeChord];
        k.box([dx * cOff, yBlade - 0.02, S.zMast + dz * cOff], size, bladeMat, { lod: 2, name: `main blade ${i}` });

        if (!snapped && k.lod <= 1) {
          const tOff = 0.30 + mainLen + tipLen / 2 + 0.009;
          const tSize = alongZ ? [S.bladeChord, 0.044, tipLen] : [tipLen, 0.044, S.bladeChord];
          k.box([dx * tOff, yBlade - 0.02, S.zMast + dz * tOff], tSize, bladeTipMat, { lod: 1 });
        }
      }

      if (k.lod <= 1) {
        k.limb(
          [dx * 0.14, yBlade, S.zMast + dz * 0.14],
          [dx * 0.36, yBlade, S.zMast + dz * 0.36],
          0.055, metalMat, { lod: 1, seg: 6 }
        );
      }
    }
  });

  // Tail rotor (4-blade X-rotor on -X side of vertical fin)
  const tx = S.xTailRotor;
  const ty = S.yTailRotor;
  const tz = S.zTailRotor;
  k.limb([0, ty, tz], [tx + 0.04, ty, tz], 0.085, trimMat, { lod: 1, seg: 6, name: 'tail gearbox' });

  k.joint('rotor_tail', { pivot: [tx, ty, tz], axis: [1, 0, 0], kind: 'spin' }, () => {
    k.limb([tx + 0.05, ty, tz], [tx - 0.08, ty, tz], 0.075, trimMat, { lod: 2, seg: 4, caps: k.lod < 2, name: 'tail rotor hub' });
    const tDirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (let i = 0; i < 4; i++) {
      const [dy, dz] = tDirs[i];
      const bLen = wrecked && i === 0 ? S.tailRotorR * 0.45 : S.tailRotorR;
      const bLod = i < 2 ? 2 : 1;
      const bChord = 0.13;
      const cy = ty + dy * (0.06 + bLen / 2);
      const cz = tz + dz * (0.06 + bLen / 2);
      const size = dy !== 0 ? [0.026, bLen, bChord] : [0.026, bChord, bLen];
      k.box([tx - 0.03, cy - (dy !== 0 ? bLen / 2 : bChord / 2), cz], size, burnt ? 'soot' : bladeMat, { lod: bLod, name: 'tail blade' });
      if (!wrecked && k.lod === 0) {
        const tyTip = ty + dy * (0.06 + bLen + 0.079);
        const tzTip = tz + dz * (0.06 + bLen + 0.079);
        const tSize = dy !== 0 ? [0.028, 0.14, bChord] : [0.028, bChord, 0.14];
        k.box([tx - 0.03, tyTip - (dy !== 0 ? 0.07 : bChord / 2), tzTip], tSize, bladeTipMat, { lod: 0 });
      }
    }
  });
}

// 7. State dressing: dirty grime, wrecked rust/damage patches, burnt char patches
function buildStateDress(k, c) {
  const { S, dirty, wrecked, burnt } = c;
  if (k.lod !== 0) return;

  if (dirty) {
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W_cab / 2 + 0.016), S.yBelly + 0.24, S.zDoorR - 0.2], [0.020, 0.22, 1.8], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      k.box([sx * (S.W_cab * 0.36), S.yDogTop - 0.14, S.zCabRear - 0.45], [0.16, 0.20, 0.95], 'soot', { lod: 0 });
    }
    k.box([0, S.yBoomEnd - 0.02, S.zBoomStart - 1.4], [0.34, 0.18, 2.2], 'soot', { lod: 0 });
  }
  if (wrecked) {
    k.box([-S.W_cab * 0.28, S.yDogTop + 0.01, S.zMast - 0.6], [0.46, 0.06, 0.90], 'soot', { lod: 0, rotY: 12 });
    k.box([S.W_cab * 0.24, S.yBelly + 0.12, S.zWindBot - 0.8], [0.32, 0.24, 0.85], 'rust', { lod: 0, rotY: -9 });
    k.box([0.14, S.yFloor + 0.02, S.zDoorF - 0.5], [0.45, 0.03, 0.55], 'metal_dark', { lod: 0, rotY: 22 });
  }
  if (burnt) {
    k.box([0.18, S.yDogTop + 0.01, S.zMast - 0.4], [0.68, 0.04, 1.35], 'rust', { lod: 0, skip: ['-y'] });
    k.box([-0.14, S.yFloor + 0.01, S.zDoorF - 0.6], [0.85, 0.03, 1.25], 'rust', { lod: 0, skip: ['-y'] });
  }
}

// 8. Required anchors (identical across all 3 LODs)
function emitAnchors(k, c) {
  const { S } = c;
  const ySeat = S.yFloor + 0.26;
  const zSeat = S.zWindBot - 1.08;
  const xSeat = S.W_cab * 0.24;
  const zDoorMid = (S.zDoorF + S.zDoorR) / 2;
  const xEnter = (S.hasSponsons ? S.W_cab / 2 + 0.44 : S.xSkid) + 0.52;

  k.point('seat_driver', [-xSeat, ySeat, zSeat], [0, 0, 1]);
  k.point('seat_front', [xSeat, ySeat, zSeat], [0, 0, 1]);
  k.point('enter_l', [-xEnter, 0, zDoorMid], [1, 0, 0]);
  k.point('enter_r', [xEnter, 0, zDoorMid], [-1, 0, 0]);
  k.point('light_head', [0, S.yBelly + 0.01, S.zNose - 0.16], [0, -0.26, 0.97], { kind: 'light', cone: 24 });
}
