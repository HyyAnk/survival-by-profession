// Ground vehicle (kit v2, docs/item-models.md): pickup truck family (crew_cab, single_cab, old, armored).
// Frame: ground vehicle — y = 0 at tyre bottoms, centred on X and Z, nose faces +Z, +X = right seen from front (-X = FL/driver, +X = FR).
export const meta = {
  id: 'pickup',
  kit: 2,
  group: 'vehicle',
  title: 'Pickup truck family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['crew_cab', 'single_cab', 'old', 'armored'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt', 'abandoned'] },
    technical: { bool: true },
    lights_on: { bool: true },
  },
  defaults: { variant: 'crew_cab', state: 'clean', technical: false, lights_on: false, seed: 1 },
  anchors: [
    'seat_driver', 'seat_front', 'enter_fl', 'enter_fr',
    'bed', 'bed_rail_l', 'bed_rail_r',
    'light_head_l', 'light_head_r', 'light_tail_l', 'light_tail_r', 'exhaust',
  ],
  samples: [
    { name: 'crew cab, clean', variant: 'crew_cab', state: 'clean', lights_on: true, seed: 1 },
    { name: 'single cab, utility', variant: 'single_cab', state: 'clean', seed: 2 },
    { name: 'old pickup, dirty', variant: 'old', state: 'dirty', seed: 3 },
    { name: 'armored E042 rig', variant: 'armored', state: 'clean', lights_on: true, seed: 4 },
    { name: 'technical bed rack', variant: 'single_cab', state: 'clean', technical: true, seed: 5 },
  ],
};

const SPECS = {
  crew_cab: {
    W: 1.94, H: 1.85, L: 5.40, rWheel: 0.40, tireW: 0.27,
    yFloor: 0.42, yBedFloor: 0.84, yBelt: 1.18, yBedTop: 1.24, yRoof: 1.85,
    zAxleF: 1.74, zAxleR: -1.60, zNose: 2.64, zCabF: 1.28, zCabR: -0.58, zBedF: -0.64, zBedR: -2.64,
    zWindTop: 0.78, zDoorSplit: 0.30, crew: true,
  },
  single_cab: {
    W: 1.90, H: 1.80, L: 5.00, rWheel: 0.38, tireW: 0.26,
    yFloor: 0.40, yBedFloor: 0.82, yBelt: 1.15, yBedTop: 1.22, yRoof: 1.80,
    zAxleF: 1.58, zAxleR: -1.52, zNose: 2.44, zCabF: 1.14, zCabR: 0.02, zBedF: -0.04, zBedR: -2.44,
    zWindTop: 0.70, zDoorSplit: 0.02, crew: false,
  },
  old: {
    W: 1.88, H: 1.75, L: 5.00, rWheel: 0.37, tireW: 0.24,
    yFloor: 0.38, yBedFloor: 0.80, yBelt: 1.10, yBedTop: 1.18, yRoof: 1.75,
    zAxleF: 1.56, zAxleR: -1.50, zNose: 2.44, zCabF: 1.10, zCabR: 0.02, zBedF: -0.04, zBedR: -2.44,
    zWindTop: 0.74, zDoorSplit: 0.02, crew: false, vintage: true,
  },
  armored: {
    W: 2.04, H: 1.94, L: 5.50, rWheel: 0.43, tireW: 0.30,
    yFloor: 0.48, yBedFloor: 0.90, yBelt: 1.24, yBedTop: 1.52, yRoof: 1.92,
    zAxleF: 1.72, zAxleR: -1.62, zNose: 2.62, zCabF: 1.26, zCabR: -0.56, zBedF: -0.62, zBedR: -2.66,
    zWindTop: 0.80, zDoorSplit: 0.30, crew: true, armored: true,
  },
};

export function build(k, p) {
  const v = SPECS[p.variant] ? p.variant : 'crew_cab';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const burnt = st === 'burnt', wrecked = st === 'wrecked', dirty = st === 'dirty', abandoned = st === 'abandoned';
  const seg = [14, 9, 5][k.lod];

  // Seeded paint choice outside LOD checks
  const cleanPaint = v === 'armored'
    ? k.pick(['olive', 'gun_metal', 'car_4', 'tan'], 'armor paint')
    : v === 'old'
      ? k.pick(['car_1', 'car_2', 'car_6', 'car_9', 'car_10', 'tan'], 'old paint')
      : k.pick(['car_1', 'car_2', 'car_3', 'car_4', 'car_6', 'car_7', 'car_8', 'car_11'], 'body paint');
  const paint = burnt ? 'soot' : cleanPaint;
  const trim = burnt ? 'soot' : v === 'old' ? 'chrome' : 'metal_dark';
  const chassisMat = burnt ? 'soot' : 'gun_black';
  const glassMat = burnt ? null : dirty ? 'glass_dark' : 'glass_clear';
  const headMat = burnt ? 'soot' : (p.lights_on && !wrecked && !abandoned) ? 'lamp_glow' : 'lens';
  const tailMat = burnt ? 'soot' : (p.lights_on && !wrecked && !abandoned) ? 'tail' : 'plastic_red';
  const bumperMat = burnt ? 'soot' : v === 'old' ? 'chrome' : 'metal_dark';
  const seatMat = burnt ? 'soot' : v === 'old' ? 'leather' : 'gun_black';

  // Wheel & suspension adjustments for burnt / wrecked
  const dropY = burnt ? -0.14 : 0;
  const flatFL = wrecked || abandoned;

  const ctx = {
    v, S, st, burnt, wrecked, dirty, abandoned, seg,
    paint, trim, chassisMat, glassMat, headMat, tailMat, bumperMat, seatMat,
    dropY, flatFL,
    technical: !!p.technical && !S.armored,
    lightsOn: !!p.lights_on && !burnt && !wrecked && !abandoned,
  };

  buildChassisAndFloor(k, ctx);
  buildCab(k, ctx);
  buildBed(k, ctx);
  buildFrontFendersAndGrille(k, ctx);
  buildDoors(k, ctx);
  buildHood(k, ctx);
  buildTailgate(k, ctx);
  buildWheels(k, ctx);
  if (v === 'armored') buildArmorKit(k, ctx);
  if (ctx.technical) buildTechnicalRack(k, ctx);
  buildStateDress(k, ctx);
  emitAnchors(k, ctx);
}

// 1. Central chassis frame, cab floorpan, bed floor & exhaust
function buildChassisAndFloor(k, c) {
  const { S, burnt, chassisMat, dropY, trim } = c;
  const y0 = Math.max(0.18, S.yFloor - 0.14 + dropY);
  const chassisW = S.W - 0.56;

  // LOD2 silhouette: chassis floorpan + narrow front engine/grille core
  k.box([0, y0, (S.zNose + S.zBedR) / 2], [chassisW, S.yFloor - y0 + 0.04, S.zNose - S.zBedR - 0.16], chassisMat, {
    lod: 2,
    faces: ['+y', '+z', '-z'],
    name: 'chassis floorpan',
  });
  k.box([0, Math.max(0.20, S.yFloor - 0.04 + dropY), (S.zNose + S.zCabF) / 2], [S.W - 0.72, S.yBelt - S.yFloor - 0.04, S.zNose - S.zCabF - 0.06], burnt ? 'soot' : 'gun_black', {
    lod: 2,
    faces: ['+y', '+z', '+x', '-x'],
    name: 'engine block',
  });

  // Raised bed floor slab (lod 1) so bed floor sits cleanly at S.yBedFloor
  const bedLen = S.zBedF - S.zBedR - 0.06;
  const bedFloorZ = (S.zBedF + S.zBedR) / 2;
  k.box([0, S.yBedFloor - 0.06 + dropY, bedFloorZ], [S.W - 0.22, 0.06, bedLen], burnt ? 'soot' : S.vintage ? 'wood' : 'gun_black', {
    lod: 1,
    skip: ['-y'],
    name: 'bed floor',
  });

  // Wooden bed slats for classic 'old' pickup (lod 0)
  if (S.vintage && !burnt && k.lod === 0) {
    for (let i = -2; i <= 2; i++) {
      k.box([i * 0.24, S.yBedFloor + 0.002, bedFloorZ], [0.16, 0.014, bedLen - 0.12], 'wood_light', { lod: 0, skip: ['-y'] });
    }
  }

  // Chassis side frame rails & axles (lod 1 / lod 0)
  for (const sx of [-1, 1]) {
    k.box([sx * (chassisW * 0.36), y0 - 0.05, 0], [0.09, 0.06, S.L - 0.5], chassisMat, { lod: 1 });
  }
  if (k.lod === 0) {
    // Front & rear axle tubes + driveshaft + differentials
    for (const az of [S.zAxleF, S.zAxleR]) {
      const yr = S.rWheel + dropY;
      k.limb([-S.W / 2 + 0.22, yr, az], [S.W / 2 - 0.22, yr, az], 0.045, chassisMat, { lod: 0, seg: 6 });
      k.ball([0, yr, az], 0.095, chassisMat, { lod: 0, squash: [1.1, 1, 1.2] });
    }
    k.limb([0, S.rWheel + dropY, S.zAxleR], [0, S.rWheel + 0.04 + dropY, S.zAxleF - 0.35], 0.036, chassisMat, { lod: 0, seg: 6 });
  }

  // Exhaust pipe exiting rear right behind rear wheel (lod 1)
  const exX = S.W / 2 - 0.28, exY = Math.max(0.14, y0 - 0.02), exZ = S.zBedR + 0.06;
  k.limb([exX - 0.18, exY + 0.08, S.zAxleR - 0.25], [exX, exY, exZ], 0.032, burnt ? 'soot' : trim === 'chrome' ? 'chrome' : 'metal', {
    lod: 1,
    seg: c.seg,
    name: 'exhaust pipe',
  });
}

// 2. Cab shell (rear bulkhead, sloped windshield, roof, pillars, interior seats/dash/wheel)
function buildCab(k, c) {
  const { S, paint, trim, chassisMat, glassMat, seatMat, burnt, wrecked, dropY } = c;
  const wallT = 0.07;
  const cabW = S.W - 0.16;
  const yTop = S.yRoof + dropY;
  const yBelt = S.yBelt + dropY;
  const yFlr = S.yFloor + dropY + 0.04;

  // Rear cab lower bulkhead (lod 2)
  k.box([0, yFlr, S.zCabR + wallT / 2], [cabW - 0.14, yBelt - yFlr, wallT], paint, {
    lod: 2,
    faces: ['+z', '-z'],
    name: 'cab rear bulkhead',
  });

  // Cab roof (lod 2)
  const roofLen = S.zWindTop - S.zCabR;
  const roofZ = (S.zWindTop + S.zCabR) / 2;
  k.box([0, yTop - 0.065, roofZ], [cabW - 0.10, 0.065, roofLen], paint, {
    lod: 2,
    skip: ['-y'],
    name: 'cab roof',
  });
  // Smooth crowned roof cap (lod 1)
  k.profile([0, 0, 0], [
    [S.zCabR + 0.04, yTop - 0.02],
    [S.zWindTop - 0.04, yTop - 0.02],
    [S.zWindTop - 0.14, yTop + 0.02],
    [S.zCabR + 0.10, yTop + 0.02],
  ], cabW - 0.24, paint, { lod: 1, rotY: -90, name: 'roof crown' });

  // Windshield (lod 2 sloped profile in glass_clear; shattered shards if wrecked; open if burnt)
  if (!burnt) {
    if (wrecked) {
      // Half-shattered windshield left + jagged glass_dark shards on right
      k.profile([-0.38, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zWindTop + 0.03, yTop - 0.05],
        [S.zWindTop - 0.01, yTop - 0.05],
      ], (cabW - 0.14) * 0.48, 'glass_dark', { lod: 2, rotY: -90, name: 'shattered windshield' });
      k.profile([0.46, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zCabF - 0.18, yBelt + 0.26],
      ], 0.34, 'glass_dark', { lod: 0, rotY: -90, name: 'glass shard' });
    } else {
      k.profile([0, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.01],
        [S.zCabF + 0.02, yBelt - 0.01],
        [S.zWindTop + 0.03, yTop - 0.05],
        [S.zWindTop - 0.01, yTop - 0.05],
      ], cabW - 0.14, glassMat, { lod: 2, rotY: -90, name: 'windshield' });
    }
  } else {
    // Burnt: slim A-pillar structural bridge at lod 2 so roof stays visually supported
    k.limb([-cabW / 2 + 0.06, yBelt, S.zCabF], [-cabW / 2 + 0.08, yTop - 0.04, S.zWindTop], 0.035, paint, { lod: 2, seg: 4, caps: false });
  }

  // Crew cab rear doors / extended cab side panels (lod 2 for silhouette, glass_clear upper at lod 1)
  if (S.crew) {
    const rearDoorLen = S.zDoorSplit - S.zCabR - 0.04;
    const rearDoorZ = (S.zDoorSplit + S.zCabR) / 2;
    for (const sx of [-1, 1]) {
      const xSide = sx * (S.W / 2 - 0.05);
      k.box([xSide, yFlr, rearDoorZ], [0.08, yBelt - yFlr, rearDoorLen], paint, {
        lod: 2,
        faces: ['-x', '+x', '+y'],
        name: 'crew rear door',
      });
      // Rear door edge caps + handle + upper window frame (lod 1 / lod 0)
      k.box([xSide, yFlr, rearDoorZ], [0.06, yBelt - yFlr - 0.02, rearDoorLen], paint, { lod: 1, faces: ['+z', '-z'] });
      k.limb([xSide, yBelt, S.zDoorSplit - 0.03], [xSide, yTop - 0.04, S.zDoorSplit - 0.04], 0.032, paint, { lod: 1, seg: 5 });
      if (!burnt && glassMat) {
        k.box([sx * (S.W / 2 - 0.06), yBelt + 0.01, rearDoorZ + 0.02], [0.02, yTop - yBelt - 0.09, rearDoorLen - 0.10], glassMat, { lod: 1 });
      }
      if (k.lod === 0) {
        k.box([sx * (S.W / 2 + 0.005), yBelt - 0.14, S.zCabR + 0.18], [0.03, 0.035, 0.14], trim, { lod: 0 });
      }
    }
  }

  // Cab A-pillars, C-pillars, rear cab window & cowl wipers (lod 1 / lod 0)
  for (const sx of [-1, 1]) {
    const xP = sx * (cabW / 2 - 0.04);
    k.limb([xP, yBelt, S.zCabF], [xP, yTop - 0.04, S.zWindTop], 0.040, paint, { lod: 1, seg: 6 });
    k.limb([xP, yBelt, S.zCabR + 0.05], [xP, yTop - 0.04, S.zCabR + 0.08], 0.052, paint, { lod: 1, seg: 6 });
  }
  if (k.lod === 0 && !burnt) {
    // Wiper cowl & two wiper blades at windshield base
    k.box([0, yBelt - 0.02, S.zCabF + 0.01], [cabW - 0.18, 0.03, 0.07], 'gun_black', { lod: 0 });
    k.limb([-0.52, yBelt + 0.01, S.zCabF + 0.03], [-0.04, yBelt + 0.09, S.zCabF - 0.01], 0.010, 'plastic_black', { lod: 0, seg: 4 });
    k.limb([0.08, yBelt + 0.01, S.zCabF + 0.03], [0.56, yBelt + 0.09, S.zCabF - 0.01], 0.010, 'plastic_black', { lod: 0, seg: 4 });
  }
  // Rear cab window frame & glass (lod 1)
  if (!burnt && glassMat) {
    k.box([0, yBelt + 0.02, S.zCabR + 0.04], [cabW - 0.34, yTop - yBelt - 0.12, 0.024], glassMat, { lod: 1, name: 'rear window' });
  }
  // Firewall & front lower cab footwell walls (lod 1)
  k.box([0, yFlr, S.zCabF - 0.04], [cabW - 0.16, yBelt - yFlr - 0.04, 0.08], chassisMat, { lod: 1 });

  // Side step / rocker sill below doors (lod 1)
  for (const sx of [-1, 1]) {
    k.box([sx * (S.W / 2 - 0.06), yFlr - 0.05, (S.zCabF + S.zCabR) / 2], [0.12, 0.06, S.zCabF - S.zCabR - 0.04], trim, { lod: 1 });
  }

  // Interior: seats, dashboard, steering column & wheel (lod 1 / lod 0, visible through glass_clear)
  const zSeatF = S.crew ? S.zDoorSplit + 0.28 : S.zCabR + 0.36;
  const ySeat = yFlr + 0.16;
  for (const sx of [-1, 1]) {
    const seatX = sx * 0.42;
    if (S.vintage) {
      // Classic bench seat across cab
      if (sx === -1) {
        k.box([0, yFlr + 0.06, zSeatF + 0.08], [cabW - 0.36, 0.14, 0.48], seatMat, { lod: 1 });
        k.profile([0, 0, 0], [[zSeatF - 0.16, ySeat], [zSeatF - 0.06, ySeat], [zSeatF - 0.14, ySeat + 0.50], [zSeatF - 0.24, ySeat + 0.50]], cabW - 0.38, seatMat, { lod: 1, rotY: -90 });
      }
    } else {
      // Bucket seats with backrest & headrest
      k.box([seatX, yFlr + 0.05, zSeatF + 0.08], [0.48, 0.14, 0.46], seatMat, { lod: 1 });
      k.profile([seatX, 0, 0], [[zSeatF - 0.14, ySeat], [zSeatF - 0.04, ySeat], [zSeatF - 0.14, ySeat + 0.56], [zSeatF - 0.24, ySeat + 0.56]], 0.46, seatMat, { lod: 1, rotY: -90 });
      if (!burnt && k.lod === 0) {
        k.box([seatX, ySeat + 0.58, zSeatF - 0.19], [0.22, 0.16, 0.10], seatMat, { lod: 0 });
      }
    }
  }
  if (S.crew) {
    // Rear bench seat for crew cab (lod 0)
    const zSeatR = S.zCabR + 0.34;
    k.box([0, yFlr + 0.06, zSeatR + 0.08], [cabW - 0.32, 0.13, 0.44], seatMat, { lod: 0 });
    k.profile([0, 0, 0], [[zSeatR - 0.16, ySeat], [zSeatR - 0.07, ySeat], [zSeatR - 0.14, ySeat + 0.52], [zSeatR - 0.22, ySeat + 0.52]], cabW - 0.34, seatMat, { lod: 0, rotY: -90 });
  }

  // Dashboard + center console + steering wheel
  const zDash = S.zCabF - 0.18;
  k.box([0, yBelt - 0.26, zDash], [cabW - 0.26, 0.24, 0.30], burnt ? 'soot' : 'plastic_black', { lod: 1, name: 'dashboard' });
  if (k.lod === 0) {
    // Instrument cluster hood + center console + gear lever
    k.box([-0.42, yBelt - 0.01, zDash + 0.04], [0.34, 0.09, 0.18], burnt ? 'soot' : 'gun_black', { lod: 0 });
    k.box([0, yFlr + 0.02, zDash - 0.26], [0.24, 0.30, 0.54], burnt ? 'soot' : 'plastic_black', { lod: 0 });
    k.limb([0, yFlr + 0.32, zDash - 0.20], [0, yFlr + 0.52, zDash - 0.16], 0.014, 'metal_dark', { lod: 0, seg: 6 });
    k.ball([0, yFlr + 0.53, zDash - 0.16], 0.028, 'gun_black', { lod: 0 });
    if (S.vintage && !burnt) {
      k.box([0, yBelt - 0.14, zDash - 0.155], [cabW - 0.32, 0.05, 0.018], 'wood_stock', { lod: 0 });
    }
  }
  // Steering column & steering wheel ring in front of driver (-X)
  const swZ = zDash - 0.26, swY = yBelt - 0.06, swR = 0.17;
  k.limb([-0.42, yBelt - 0.16, zDash - 0.06], [-0.42, swY, swZ], 0.024, 'gun_black', { lod: 1, seg: 6 });
  const swSegs = k.lod === 0 ? 10 : 6;
  for (let i = 0; i < swSegs; i++) {
    const a0 = (i / swSegs) * Math.PI * 2, a1 = ((i + 1) / swSegs) * Math.PI * 2;
    k.limb(
      [-0.42 + Math.cos(a0) * swR, swY + Math.sin(a0) * swR * 0.85, swZ - Math.sin(a0) * swR * 0.45],
      [-0.42 + Math.cos(a1) * swR, swY + Math.sin(a1) * swR * 0.85, swZ - Math.sin(a1) * swR * 0.45],
      0.016, 'gun_black', { lod: 1, seg: 5 }
    );
  }
  if (k.lod === 0) {
    k.limb([-0.42 - swR, swY, swZ], [-0.42 + swR, swY, swZ], 0.014, 'gun_black', { lod: 0, seg: 5 });
    k.limb([-0.42, swY, swZ], [-0.42, swY - swR * 0.85, swZ + swR * 0.45], 0.014, 'gun_black', { lod: 0, seg: 5 });
  }
}

// 3. Pickup bed: walls, rear wheel arches, inner wheel wells, rails, taillights, rear bumper
function buildBed(k, c) {
  const { S, paint, bumperMat, tailMat, burnt, dirty, dropY } = c;
  const bedLen = S.zBedF - S.zBedR;
  const bedZ = (S.zBedF + S.zBedR) / 2;
  const yBFlr = S.yBedFloor + dropY;
  const yBTop = S.yBedTop + dropY;
  const wallH = yBTop - yBFlr;

  // Bed side walls (lod 2 silhouette, raised above rear wheel arch)
  for (const sx of [-1, 1]) {
    const xW = sx * (S.W / 2 - 0.06);
    k.box([xW, yBFlr + 0.04, bedZ], [0.10, wallH - 0.04, bedLen], paint, {
      lod: 2,
      faces: ['+x', '-x', '+y'],
      name: 'bed wall',
    });
    k.box([xW, yBFlr + 0.04, bedZ], [0.09, wallH - 0.04, bedLen], paint, {
      lod: 1,
      faces: ['+z', '-z'],
    });

    // Lower fender panels ahead & behind rear wheel well (lod 1) so rear wheel arch is cleanly cut out
    const rArch = S.rWheel + 0.11;
    const zArchF = S.zAxleR + rArch, zArchR = S.zAxleR - rArch;
    const yLow = S.yFloor - 0.06 + dropY;
    if (S.zBedF - zArchF > 0.08) {
      k.box([xW, yLow, (S.zBedF + zArchF) / 2], [0.10, yBFlr - yLow + 0.04, S.zBedF - zArchF], paint, { lod: 1 });
    }
    if (zArchR - S.zBedR > 0.08) {
      k.box([xW, yLow, (zArchR + S.zBedR) / 2], [0.10, yBFlr - yLow + 0.04, zArchR - S.zBedR], paint, { lod: 1 });
    }
    // Smooth 4-segment convex rear wheel arch brow hugging rear tire (lod 1)
    const archY = S.rWheel + dropY;
    const archTopY = yBFlr + 0.18;
    const angles = [Math.PI, 0.75 * Math.PI, 0.5 * Math.PI, 0.25 * Math.PI, 0];
    const topZ = [zArchR, S.zAxleR - rArch * 0.45, S.zAxleR, S.zAxleR + rArch * 0.45, zArchF];
    for (let i = 0; i < 4; i++) {
      const a0 = angles[i], a1 = angles[i + 1];
      k.profile([xW, 0, 0], [
        [S.zAxleR + Math.cos(a0) * rArch, archY + Math.sin(a0) * rArch],
        [S.zAxleR + Math.cos(a1) * rArch, archY + Math.sin(a1) * rArch],
        [topZ[i + 1], archTopY],
        [topZ[i], archTopY],
      ], 0.13, S.armored ? 'metal_dark' : paint, { lod: 1, rotY: -90, name: 'rear fender flare' });
    }

    // Inner bed wheel-well tub over rear tire (lod 1)
    k.box([sx * (S.W / 2 - 0.22), yBFlr + 0.005, S.zAxleR], [0.22, 0.24, rArch * 1.6], burnt ? 'soot' : 'gun_black', { lod: 1, skip: ['-y'] });

    // Taillight housing at rear corners (lod 1)
    k.box([sx * (S.W / 2 - 0.09), yBFlr + 0.10, S.zBedR - 0.015], [0.14, 0.26, 0.04], tailMat, { lod: 1, name: 'taillight' });
    if (k.lod === 0 && !burnt) {
      k.box([sx * (S.W / 2 - 0.09), yBFlr + 0.12, S.zBedR - 0.044], [0.10, 0.07, 0.016], 'glass_clear', { lod: 0, skip: ['+z'] });
      k.box([sx * (S.W / 2 - 0.09), yBFlr + 0.28, S.zBedR - 0.044], [0.10, 0.06, 0.016], 'light_amber', { lod: 0, skip: ['+z'] });
    }
  }

  // Front bulkhead of the bed (behind cab, lod 1)
  k.box([0, yBFlr + 0.005, S.zBedF - 0.04], [S.W - 0.22, wallH - 0.02, 0.08], paint, { lod: 1, skip: ['-y'] });

  // Bed rail caps & classic wooden stake rails for 'old' variant (lod 1 / lod 0)
  for (const sx of [-1, 1]) {
    const xR = sx * (S.W / 2 - 0.06);
    if (S.vintage) {
      for (const zp of [S.zBedF - 0.14, bedZ, S.zBedR + 0.14]) {
        k.box([xR, yBTop + 0.005, zp], [0.054, 0.26, 0.054], burnt ? 'soot' : 'wood', { lod: 1 });
      }
      k.box([xR, yBTop + 0.10, bedZ], [0.024, 0.08, bedLen - 0.16], burnt ? 'soot' : 'wood_light', { lod: 1 });
      k.box([xR, yBTop + 0.21, bedZ], [0.024, 0.07, bedLen - 0.16], burnt ? 'soot' : 'wood_light', { lod: 1 });
    } else if (!S.armored && k.lod === 0) {
      k.box([xR, yBTop + 0.004, bedZ], [0.105, 0.022, bedLen - 0.04], burnt ? 'soot' : 'plastic_black', { lod: 0, skip: ['-y'] });
    }
  }

  // Rear bumper (lod 1)
  const yBump = Math.max(0.24, yBFlr - 0.26);
  k.box([0, yBump, S.zBedR - 0.04], [S.W - 0.06, 0.16, 0.12], bumperMat, { lod: 1, name: 'rear bumper' });
  if (k.lod === 0) {
    // Tow hitch receiver under rear bumper
    k.box([0, yBump - 0.07, S.zBedR - 0.06], [0.08, 0.07, 0.12], 'gun_black', { lod: 0 });
  }
  if (dirty && k.lod === 0) {
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 + 0.004), yBFlr - 0.05, S.zBedR + 0.26], [0.028, 0.14, 0.45], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
    }
  }
}

// 4. Front fenders, wheel-arch cutouts, grille, headlights, front bumper
function buildFrontFendersAndGrille(k, c) {
  const { S, paint, bumperMat, headMat, trim, burnt, wrecked, dropY } = c;
  const yCowl = S.yBelt - 0.02 + dropY;
  const yNoseTop = S.yBelt - (S.vintage ? 0.16 : 0.11) + dropY;
  const yFendLow = S.yFloor - 0.06 + dropY;
  const rArch = S.rWheel + 0.11;
  const zArchF = S.zAxleF + rArch, zArchR = S.zAxleF - rArch;
  const bumperSkew = wrecked ? 7 : 0;

  // Left & Right front fenders + inner wheelhouse liners + smooth wheel arch brows (lod 1)
  for (const sx of [-1, 1]) {
    const xF = sx * (S.W / 2 - 0.055);
    const yAt = (z) => yCowl + ((S.zCabF - z) / (S.zCabF - S.zNose)) * (yNoseTop - yCowl);

    // Inner front wheelhouse liner so wheel well never reads hollow (lod 1)
    k.box([sx * (S.W / 2 - 0.24), S.rWheel + 0.04 + dropY, S.zAxleF], [0.24, yCowl - S.rWheel - 0.10, rArch * 1.65], burnt ? 'soot' : 'gun_black', { lod: 1 });

    // Fender leg behind front wheel
    if (zArchR - S.zCabF > 0.05) {
      k.profile([xF, 0, 0], [
        [S.zCabF, yFendLow],
        [zArchR, yFendLow],
        [zArchR, yAt(zArchR)],
        [S.zCabF, yAt(S.zCabF)],
      ], 0.11, paint, { lod: 1, rotY: -90, name: 'front fender rear' });
    }
    // Fender leg ahead of front wheel
    if (S.zNose - zArchF > 0.05) {
      k.profile([xF, 0, 0], [
        [zArchF, yFendLow + 0.02],
        [S.zNose - 0.03, yFendLow + 0.04],
        [S.zNose - 0.03, yAt(S.zNose - 0.03)],
        [zArchF - 0.02, yAt(zArchF - 0.02)],
      ], 0.11, paint, { lod: 1, rotY: -90, name: 'front fender nose' });
    }
    // Smooth 4-segment convex arch brow above front tire
    const archY = S.rWheel + dropY;
    const angles = [Math.PI, 0.75 * Math.PI, 0.5 * Math.PI, 0.25 * Math.PI, 0];
    const topZ = [zArchR, S.zAxleF - rArch * 0.45, S.zAxleF, S.zAxleF + rArch * 0.45, zArchF];
    for (let i = 0; i < 4; i++) {
      const a0 = angles[i], a1 = angles[i + 1];
      k.profile([xF, 0, 0], [
        [S.zAxleF + Math.cos(a0) * rArch, archY + Math.sin(a0) * rArch],
        [S.zAxleF + Math.cos(a1) * rArch, archY + Math.sin(a1) * rArch],
        [topZ[i + 1], yAt(topZ[i + 1])],
        [topZ[i], yAt(topZ[i])],
      ], 0.13, S.armored ? 'metal_dark' : paint, { lod: 1, rotY: -90, name: 'front arch flare' });
    }

    // Headlights (round classic chrome-bezel for 'old', crisp rectangular with chrome reflector for modern)
    const xHL = sx * (S.W / 2 - 0.23);
    const yHL = yNoseTop - 0.14;
    if (S.vintage) {
      k.limb([xHL, yHL, S.zNose - 0.06], [xHL, yHL, S.zNose - 0.005], 0.095, burnt ? 'soot' : 'chrome', { lod: 1, seg: c.seg });
      k.limb([xHL, yHL, S.zNose - 0.005], [xHL, yHL, S.zNose + 0.012], 0.078, wrecked && sx === -1 ? 'gun_black' : headMat, { lod: 1, seg: c.seg });
    } else {
      const hMat = wrecked && sx === -1 ? 'gun_black' : headMat;
      k.box([xHL, yHL - 0.09, S.zNose - 0.04], [0.28, 0.16, 0.05], burnt ? 'soot' : 'chrome', { lod: 1, name: 'headlight bezel' });
      k.box([xHL, yHL - 0.07, S.zNose - 0.005], [0.24, 0.12, 0.04], hMat, { lod: 1, skip: ['-z'], name: 'headlight' });
      if (k.lod === 0 && !burnt) {
        k.box([sx * (S.W / 2 - 0.095), yHL - 0.07, S.zNose - 0.03], [0.045, 0.12, 0.05], 'light_amber', { lod: 0 });
      }
    }
  }

  // Front grille + lower valence (lod 1 / lod 0)
  const gW = S.W - 0.74, gH = 0.28, gY = yNoseTop - 0.30;
  k.box([0, gY, S.zNose - 0.03], [gW, gH, 0.05], burnt ? 'soot' : 'gun_black', { lod: 1, name: 'grille backing' });
  if (k.lod === 0) {
    k.box([0, gY + gH - 0.015, S.zNose + 0.005], [gW + 0.04, 0.032, 0.032], trim, { lod: 0 });
    k.box([0, gY - 0.015, S.zNose + 0.005], [gW + 0.04, 0.032, 0.032], trim, { lod: 0 });
    for (let i = 0; i < 3; i++) {
      k.box([0, gY + 0.045 + i * 0.075, S.zNose + 0.006], [gW - 0.04, 0.022, 0.024], trim, { lod: 0 });
    }
  }

  // Front bumper (crumpled/skewed if wrecked)
  const yBump = Math.max(0.24, yFendLow - 0.08);
  k.box([0, yBump, S.zNose + 0.02], [S.W - 0.06, 0.17, 0.14], bumperMat, {
    lod: 1,
    rotY: bumperSkew,
    name: 'front bumper',
  });
}

// 5. Front doors (hinged at front edge zCabF, swinging outward 0..68 deg)
function buildDoors(k, c) {
  const { S, paint, trim, glassMat, burnt, abandoned, dropY } = c;
  const yFlr = S.yFloor + dropY + 0.04;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yRoof + dropY;
  const doorLen = S.zCabF - S.zDoorSplit - 0.04;
  const doorZ = (S.zCabF + S.zDoorSplit) / 2;

  for (const [name, sx, axis] of [
    ['door_fl', -1, [0, 1, 0]],
    ['door_fr', 1, [0, -1, 0]],
  ]) {
    const xDoor = sx * (S.W / 2 - 0.05);
    const pivot = [sx * (S.W / 2 - 0.02), yFlr, S.zCabF - 0.03];
    const rest = name === 'door_fl' && abandoned ? 28 : 0;

    k.joint(name, { pivot, axis, kind: 'hinge', min: 0, max: 68, rest }, () => {
      // Main lower door body (lod 2)
      k.box([xDoor, yFlr, doorZ], [0.08, yBelt - yFlr, doorLen], paint, {
        lod: 2,
        faces: ['-x', '+x', '+y'],
        name,
      });
      // Door front/rear vertical edges & upper window frame (lod 1)
      k.box([xDoor, yFlr, doorZ], [0.06, yBelt - yFlr - 0.02, doorLen], paint, { lod: 1, faces: ['+z', '-z'] });
      // Window frame A-post (sloped) + B-post + top rail (lod 1)
      k.limb([xDoor, yBelt, S.zCabF - 0.04], [xDoor, yTop - 0.05, S.zWindTop], 0.026, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yBelt, S.zDoorSplit + 0.04], [xDoor, yTop - 0.05, S.zDoorSplit + 0.04], 0.028, paint, { lod: 1, seg: 5 });
      k.limb([xDoor, yTop - 0.05, S.zDoorSplit + 0.04], [xDoor, yTop - 0.05, S.zWindTop], 0.024, paint, { lod: 1, seg: 5 });
      // Trapezoidal door window glass matching sloped A-post (lod 1)
      if (!burnt && glassMat) {
        k.profile([sx * (S.W / 2 - 0.055), 0, 0], [
          [S.zDoorSplit + 0.05, yBelt + 0.01],
          [S.zCabF - 0.06, yBelt + 0.01],
          [S.zWindTop - 0.01, yTop - 0.07],
          [S.zDoorSplit + 0.05, yTop - 0.07],
        ], 0.02, glassMat, { lod: 1, rotY: -90, name: 'door glass' });
      }
      // Welded front door armor shutter plates with horizontal vision slit (armored variant, moves with door!)
      if (S.armored) {
        const plateMat = burnt ? 'soot' : 'gun_metal';
        const xArm = sx * (S.W / 2 - 0.015);
        k.profile([xArm, 0, 0], [
          [S.zDoorSplit + 0.06, yBelt + 0.02],
          [S.zCabF - 0.06, yBelt + 0.02],
          [S.zCabF - 0.17, yBelt + 0.22],
          [S.zDoorSplit + 0.06, yBelt + 0.22],
        ], 0.04, plateMat, { lod: 1, rotY: -90, name: 'door armor lower' });
        k.profile([xArm, 0, 0], [
          [S.zDoorSplit + 0.06, yTop - 0.24],
          [S.zCabF - 0.26, yTop - 0.24],
          [S.zWindTop - 0.02, yTop - 0.07],
          [S.zDoorSplit + 0.06, yTop - 0.07],
        ], 0.04, plateMat, { lod: 1, rotY: -90, name: 'door armor upper' });
      }
      // Wing mirror mounted on door (lod 1)
      const xMir = sx * (S.W / 2 + 0.075);
      k.limb([xDoor, yBelt + 0.04, S.zCabF - 0.14], [xMir, yBelt + 0.08, S.zCabF - 0.18], 0.018, trim, { lod: 1, seg: 5 });
      k.box([xMir, yBelt + 0.03, S.zCabF - 0.21], [0.09, 0.13, 0.06], S.vintage ? 'chrome' : paint, { lod: 1 });

      // Close-up door handle, inner door card & armrest (lod 0)
      if (k.lod === 0) {
        k.box([sx * (S.W / 2 + 0.005), yBelt - 0.14, S.zDoorSplit + 0.16], [0.03, 0.035, 0.14], trim, { lod: 0 });
        k.box([sx * (S.W / 2 - 0.10), yFlr + 0.10, doorZ], [0.03, yBelt - yFlr - 0.16, doorLen - 0.14], burnt ? 'soot' : 'plastic_black', { lod: 0 });
        k.box([sx * (S.W / 2 - 0.13), yFlr + 0.34, doorZ - 0.06], [0.05, 0.045, 0.34], burnt ? 'soot' : 'gun_black', { lod: 0 });
      }
    });
  }
}

// 6. Hood (hinged at rear cowl edge S.zCabF, opening upward 0..58 deg)
function buildHood(k, c) {
  const { S, paint, burnt, wrecked, dropY } = c;
  const yRear = S.yBelt + dropY;
  const yFront = yRear - (S.vintage ? 0.14 : 0.10);
  const hoodW = S.W - 0.26;
  const pivot = [0, yRear, S.zCabF - 0.02];
  const rest = burnt ? 18 : wrecked ? 10 : 0;

  k.joint('hood', { pivot, axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 58, rest }, () => {
    // Sloped hood lid (lod 2, 12 tris)
    k.profile([0, 0, 0], [
      [S.zCabF - 0.02, yRear - 0.06],
      [S.zNose - 0.04, yFront - 0.06],
      [S.zNose - 0.04, yFront],
      [S.zCabF - 0.02, yRear],
    ], hoodW, paint, { lod: 2, rotY: -90, name: 'hood' });

    // Sculpted center power dome / classic 'old' raised hood ridge (lod 1)
    if (S.vintage) {
      k.profile([0, 0, 0], [
        [S.zCabF - 0.04, yRear - 0.01],
        [S.zNose - 0.08, yFront - 0.01],
        [S.zNose - 0.14, yFront + 0.05],
        [S.zCabF - 0.06, yRear + 0.06],
      ], hoodW * 0.48, paint, { lod: 1, rotY: -90 });
    } else if (k.lod === 0) {
      k.profile([0, 0, 0], [
        [S.zCabF - 0.08, yRear - 0.005],
        [S.zNose - 0.14, yFront - 0.005],
        [S.zNose - 0.22, yFront + 0.025],
        [S.zCabF - 0.10, yRear + 0.03],
      ], hoodW * 0.56, paint, { lod: 0, rotY: -90 });
    }
  });
}

// 7. Tailgate (hinged at rear bed floor edge, dropping 90 deg backward)
function buildTailgate(k, c) {
  const { S, paint, trim, burnt, dropY } = c;
  const yBFlr = S.yBedFloor + dropY;
  const yBTop = S.yBedTop + dropY;
  const tgH = (S.armored ? 1.26 + dropY : yBTop) - yBFlr;
  const tgW = S.W - 0.24;
  const pivot = [0, yBFlr + 0.02, S.zBedR + 0.04];

  k.joint('tailgate', { pivot, axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 90, rest: 0 }, () => {
    k.box([0, yBFlr + 0.01, S.zBedR + 0.04], [tgW, tgH, 0.07], paint, {
      lod: 2,
      faces: ['+z', '-z', '+y'],
      name: 'tailgate',
    });
    // Side edge caps + latch handle (lod 1 / lod 0)
    k.box([0, yBFlr + 0.02, S.zBedR + 0.04], [tgW - 0.02, tgH - 0.02, 0.055], paint, { lod: 1, faces: ['+x', '-x'] });
    if (k.lod === 0) {
      k.box([0, yBFlr + tgH - 0.14, S.zBedR - 0.002], [0.18, 0.05, 0.024], burnt ? 'soot' : trim, { lod: 0 });
      k.box([0, yBFlr + 0.18, S.zBedR - 0.001], [tgW - 0.28, 0.04, 0.016], burnt ? 'soot' : trim, { lod: 0 });
    }
  });
}

// 8. Wheels & front steering (steer_fl / steer_fr wrap wheel_fl / wheel_fr; wheel_rl / wheel_rr at rear)
function buildWheels(k, c) {
  const { S, burnt, flatFL, dropY, seg } = c;
  const xW = S.W / 2 - S.tireW / 2 - 0.02;

  const drawWheel = (name, x, z, isFlat) => {
    const rOuter = burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.09 : S.rWheel;
    const yC = rOuter;
    const xIn = x > 0 ? x - S.tireW / 2 : x + S.tireW / 2;
    const xOut = x > 0 ? x + S.tireW / 2 : x - S.tireW / 2;
    const hubMat = burnt ? 'soot' : S.vintage ? 'chrome' : 'metal';

    k.joint(name, { pivot: [x, yC, z], axis: [1, 0, 0], kind: 'spin' }, () => {
      // Main tire / burnt rim cylinder (lod 2)
      k.limb([xIn, yC, z], [xOut, yC, z], rOuter, burnt ? 'soot' : 'tire', { lod: 2, seg, name });
      // Alloy / chrome rim face (lod 1)
      if (!burnt) {
        const xRim = x > 0 ? xOut + 0.008 : xOut - 0.008;
        k.limb([xIn, yC, z], [xRim, yC, z], rOuter * 0.56, hubMat, { lod: 1, seg: Math.min(seg, 10) });
      }
      // Hubcap & tire tread lugs for close-up spin readability (lod 0)
      if (k.lod === 0) {
        const xCap = x > 0 ? xOut + 0.024 : xOut - 0.024;
        k.limb([xOut, yC, z], [xCap, yC, z], rOuter * 0.24, burnt ? 'rust' : 'metal_dark', { lod: 0, seg: 8 });
        if (!burnt) {
          const nLugs = 10;
          for (let i = 0; i < nLugs; i++) {
            const a = (i / nLugs) * Math.PI * 2;
            const ly = yC + Math.sin(a) * (rOuter - 0.01);
            const lz = z + Math.cos(a) * (rOuter - 0.01);
            k.limb([xIn + (x > 0 ? 0.02 : -0.02), ly, lz], [xOut - (x > 0 ? 0.02 : -0.02), ly, lz], 0.018, 'tire', { lod: 0, seg: 4 });
          }
        }
      }
    });
  };

  // Front wheels nested inside steer_fl / steer_fr
  for (const [steerName, wheelName, sx, isFlat] of [
    ['steer_fl', 'wheel_fl', -1, flatFL],
    ['steer_fr', 'wheel_fr', 1, false],
  ]) {
    const x = sx * xW;
    const rPivot = (burnt ? S.rWheel * 0.62 : isFlat ? S.rWheel - 0.09 : S.rWheel) + dropY * 0;
    k.joint(steerName, { pivot: [x, rPivot, S.zAxleF], axis: [0, 1, 0], kind: 'hinge', min: -35, max: 35, rest: 0 }, () => {
      drawWheel(wheelName, x, S.zAxleF, isFlat);
    });
  }

  // Rear wheels
  drawWheel('wheel_rl', -xW, S.zAxleR, false);
  drawWheel('wheel_rr', xW, S.zAxleR, false);
}

// 9. Armored E042 survival kit (V-plow bullbar, window armor plates with slits, raised bed armor, roof hatch)
function buildArmorKit(k, c) {
  const { S, burnt, dropY } = c;
  const armor = burnt ? 'soot' : 'metal_dark';
  const plate = burnt ? 'soot' : 'gun_metal';
  const yFlr = S.yFloor + dropY + 0.04;
  const yBelt = S.yBelt + dropY;
  const yTop = S.yRoof + dropY;

  // Heavy front angled ram / V-plow bullbar (lod 1 / lod 0)
  k.profile([0, 0, 0], [
    [S.zNose + 0.02, 0.24],
    [S.zNose + 0.14, 0.22],
    [S.zNose + 0.08, 0.62],
    [S.zNose - 0.02, 0.72],
  ], S.W - 0.06, armor, { lod: 1, rotY: -90, name: 'armor plow' });
  // Bullbar upper grille cage (lod 1)
  k.limb([-S.W / 2 + 0.18, 0.68, S.zNose + 0.08], [-S.W / 2 + 0.22, yBelt - 0.08, S.zNose + 0.06], 0.032, armor, { lod: 1, seg: 6 });
  k.limb([S.W / 2 - 0.18, 0.68, S.zNose + 0.08], [S.W / 2 - 0.22, yBelt - 0.08, S.zNose + 0.06], 0.032, armor, { lod: 1, seg: 6 });
  k.limb([-S.W / 2 + 0.22, yBelt - 0.08, S.zNose + 0.06], [S.W / 2 - 0.22, yBelt - 0.08, S.zNose + 0.06], 0.028, armor, { lod: 1, seg: 6 });

  // Welded armor skirts over rocker panels & windshield/window armor plates with vision slits (lod 1)
  const cabW = S.W - 0.16;
  if (!burnt) {
    // Full-width welded windshield armor shutter plates leaving horizontal vision slit
    k.profile([0, 0, 0], [
      [S.zCabF + 0.025, yBelt + 0.02],
      [S.zCabF + 0.055, yBelt + 0.02],
      [S.zCabF - 0.11, yBelt + 0.27],
      [S.zCabF - 0.14, yBelt + 0.27],
    ], cabW - 0.14, plate, { lod: 1, rotY: -90, name: 'windshield armor lower' });
    k.profile([0, 0, 0], [
      [S.zCabF - 0.19, yBelt + 0.39],
      [S.zCabF - 0.22, yBelt + 0.39],
      [S.zWindTop + 0.06, yTop - 0.04],
      [S.zWindTop + 0.03, yTop - 0.04],
    ], cabW - 0.14, plate, { lod: 1, rotY: -90, name: 'windshield armor upper' });
    if (k.lod === 0) {
      // Welded vertical reinforcement straps across windshield vision slit
      for (const sx of [-0.46, 0, 0.46]) {
        k.profile([sx, 0, 0], [
          [S.zCabF - 0.10, yBelt + 0.26],
          [S.zCabF - 0.13, yBelt + 0.26],
          [S.zCabF - 0.22, yBelt + 0.40],
          [S.zCabF - 0.19, yBelt + 0.40],
        ], 0.04, armor, { lod: 0, rotY: -90 });
      }
    }
  }
  for (const sx of [-1, 1]) {
    k.box([sx * (S.W / 2 - 0.015), yFlr - 0.04, (S.zCabF + S.zCabR) / 2], [0.06, 0.24, S.zCabF - S.zCabR - 0.08], plate, { lod: 1 });
    // Side window armor plates with narrow vision slits (rear crew windows)
    k.box([sx * (S.W / 2 - 0.015), yBelt + 0.02, (S.zDoorSplit + S.zCabR) / 2], [0.04, 0.22, S.zDoorSplit - S.zCabR - 0.12], plate, { lod: 1 });
    k.box([sx * (S.W / 2 - 0.015), yTop - 0.26, (S.zDoorSplit + S.zCabR) / 2], [0.04, 0.18, S.zDoorSplit - S.zCabR - 0.12], plate, { lod: 1 });
  }

  // Hinged armored roof hatch (armored variant only, 0..100 deg)
  const hZ = (S.zWindTop + S.zCabR) / 2 + 0.08;
  const hR = 0.34;
  // Cupola collar ring on roof (lod 1)
  k.cyl([0, yTop + 0.005, hZ], hR, 0.045, armor, { lod: 1, seg: 8, name: 'hatch ring' });
  const hatchPivot = [0, yTop + 0.05, hZ + hR - 0.04];
  k.joint('hatch', { pivot: hatchPivot, axis: [1, 0, 0], kind: 'hinge', min: 0, max: 100, rest: 0 }, () => {
    k.cyl([0, yTop + 0.045, hZ], hR + 0.02, 0.035, plate, { lod: 1, seg: 8, name: 'roof hatch lid' });
    if (k.lod === 0) {
      k.box([0, yTop + 0.082, hZ - 0.14], [0.16, 0.025, 0.04], 'gun_black', { lod: 0 });
    }
  });
}

// 10. Technical bed rollbar + gun mount frame (when p.technical === true)
function buildTechnicalRack(k, c) {
  const { S, burnt, dropY } = c;
  const barMat = burnt ? 'soot' : 'gun_metal';
  const yBTop = S.yBedTop + dropY;
  const yTop = S.yRoof + dropY - 0.03;
  const zBar = S.zBedF - 0.16;
  const xOut = S.W / 2 - 0.12;

  k.limb([-xOut, yBTop, zBar], [-xOut + 0.12, yTop, zBar], 0.035, barMat, { lod: 1, seg: 6 });
  k.limb([xOut, yBTop, zBar], [xOut - 0.12, yTop, zBar], 0.035, barMat, { lod: 1, seg: 6 });
  k.limb([-xOut + 0.12, yTop, zBar], [xOut - 0.12, yTop, zBar], 0.035, barMat, { lod: 1, seg: 6 });
  // Diagonal rear struts + central pintle mount pedestal in bed
  k.limb([-xOut + 0.12, yTop, zBar], [-xOut, yBTop, S.zAxleR], 0.028, barMat, { lod: 1, seg: 5 });
  k.limb([xOut - 0.12, yTop, zBar], [xOut, yBTop, S.zAxleR], 0.028, barMat, { lod: 1, seg: 5 });
  k.cyl([0, S.yBedFloor + dropY, (S.zBedF + S.zBedR) / 2 + 0.15], 0.06, 0.92, barMat, { lod: 1, seg: 8, name: 'bed mount post' });
  k.cyl([0, S.yBedFloor + 0.92 + dropY, (S.zBedF + S.zBedR) / 2 + 0.15], 0.14, 0.03, 'gun_black', { lod: 0, seg: 8 });
}

// 11. State dressing (rust/dirt/dust patches for dirty, wrecked, burnt, abandoned)
function buildStateDress(k, c) {
  const { S, dirty, wrecked, burnt, abandoned, dropY } = c;
  if (k.lod !== 0) return;

  if (dirty || abandoned) {
    // Mud/dust strips along lower rockers & muddy bed floor patches
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 + 0.014), S.yFloor + 0.02 + dropY, (S.zCabF + S.zCabR) / 2], [0.024, 0.14, 0.9], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      k.box([sx * (S.W / 2 + 0.014), S.yFloor + 0.03 + dropY, S.zCabF + 0.12], [0.024, 0.14, 0.22], 'soil', { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
    }
    k.box([0.24, S.yBedFloor + 0.014 + dropY, (S.zBedF + S.zBedR) / 2 - 0.10], [0.46, 0.016, 0.85], 'soil', { lod: 0, skip: ['-y'] });
    if (abandoned) {
      k.box([-0.32, S.yBedFloor + 0.014 + dropY, S.zBedR + 0.45], [0.40, 0.018, 0.55], 'rust', { lod: 0, skip: ['-y'] });
    }
  }
  if (wrecked) {
    // Rust scrape on crumpled front-left fender + skewed grille bar debris
    k.box([-S.W / 2 + 0.04, S.yBelt - 0.22, S.zNose - 0.32], [0.09, 0.18, 0.48], 'rust', { lod: 0, rotY: 8 });
    k.box([-0.25, S.yBelt - 0.30, S.zNose + 0.02], [0.46, 0.04, 0.04], 'metal_dark', { lod: 0, rotY: -12 });
  }
  if (burnt) {
    // Subtle dark rust char patches on bed floor (no bright orange slab on roof)
    k.box([0.12, S.yBedFloor + 0.004 + dropY, (S.zBedF + S.zBedR) / 2], [0.70, 0.014, 0.80], 'rust', { lod: 0, skip: ['-y'] });
  }
}

// 12. Named anchors (identical across all 3 LODs)
function emitAnchors(k, c) {
  const { S, dropY } = c;
  const yFlr = S.yFloor + dropY + 0.04;
  const ySeat = yFlr + 0.20;
  const zSeatF = S.crew ? S.zDoorSplit + 0.28 : S.zCabR + 0.36;
  const zDoorMid = (S.zCabF + S.zDoorSplit) / 2;
  const zBedMid = (S.zBedF + S.zBedR) / 2;
  const yBFlr = S.yBedFloor + dropY;
  const yBTop = S.yBedTop + dropY;
  const xHL = S.W / 2 - 0.24;
  const yHL = S.yBelt - 0.20 + dropY;
  const xTL = S.W / 2 - 0.09;
  const yTL = yBFlr + 0.22;

  k.point('seat_driver', [-0.42, ySeat, zSeatF], [0, 0, 1]);
  k.point('seat_front', [0.42, ySeat, zSeatF], [0, 0, 1]);
  k.point('enter_fl', [-S.W / 2 - 0.55, 0, zDoorMid], [1, 0, 0]);
  k.point('enter_fr', [S.W / 2 + 0.55, 0, zDoorMid], [-1, 0, 0]);
  k.point('bed', [0, yBFlr, zBedMid], [0, 0, 1]);
  k.point('bed_rail_l', [-S.W / 2 + 0.06, yBTop, zBedMid], [0, 1, 0]);
  k.point('bed_rail_r', [S.W / 2 - 0.06, yBTop, zBedMid], [0, 1, 0]);
  k.point('light_head_l', [-xHL, yHL, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_head_r', [xHL, yHL, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_tail_l', [-xTL, yTL, S.zBedR - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('light_tail_r', [xTL, yTL, S.zBedR - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('exhaust', [S.W / 2 - 0.28, Math.max(0.14, S.yFloor - 0.16 + dropY), S.zBedR + 0.04], [0, -0.1, -1]);
}
