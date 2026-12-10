// Big boats (City Kit v2, docs/item-models.md): houseboat, trawler, patrol boat.
// Frame: waterline origin (y = 0 = water surface; keel/bilge extends below y = 0), centered on X & Z, bow pointing +Z (+X = port).
export const meta = {
  id: 'big_boat',
  kit: 2,
  group: 'vehicle_large',
  title: 'Houseboat / trawler / patrol boat',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['houseboat', 'trawler', 'patrol'] },
    state: { list: ['clean', 'dirty', 'wrecked'] },
    lights: { bool: true },
  },
  defaults: { variant: 'houseboat', state: 'clean', lights: true, seed: 1 },
  anchors: ['helm', 'deck', 'enter_side', 'bow', 'stern', 'waterline', 'light_mast'],
  samples: [
    { name: 'houseboat · clean', variant: 'houseboat', state: 'clean', lights: true, seed: 1 },
    { name: 'trawler · clean', variant: 'trawler', state: 'clean', lights: true, seed: 2 },
    { name: 'patrol · clean', variant: 'patrol', state: 'clean', lights: true, seed: 3 },
    { name: 'trawler · dirty', variant: 'trawler', state: 'dirty', lights: false, seed: 4 },
    { name: 'patrol · wrecked', variant: 'patrol', state: 'wrecked', lights: false, seed: 5 },
    { name: 'houseboat · wrecked', variant: 'houseboat', state: 'wrecked', lights: false, seed: 6 },
  ],
};

// Build convex boat plan polygon [[x, z], ...] from [z, halfW] pairs (stern to bow)
function hullPlan(pairs, minTip = 0.04) {
  const pts = [];
  for (let i = 0; i < pairs.length; i++) pts.push([Math.max(minTip, pairs[i][1]), pairs[i][0]]);
  for (let i = pairs.length - 1; i >= 0; i--) pts.push([-Math.max(minTip, pairs[i][1]), pairs[i][0]]);
  return pts;
}

// One curved hull side / bulwark wall segment between two stations on side sgn (+1 port, -1 stbd)
function drawWallSeg(k, sgn, z0, w0, z1, w1, thick, yBot, yTop, mat, lod = 2, name = 'hull side') {
  const x0o = sgn * w0, x1o = sgn * w1;
  const x0i = sgn * Math.max(0.02, w0 - thick), x1i = sgn * Math.max(0.02, w1 - thick);
  const pts = sgn > 0
    ? [[x0o, z0], [x1o, z1], [x1i, z1], [x0i, z0]]
    : [[x1o, z1], [x0o, z0], [x0i, z0], [x1i, z1]];
  k.poly(pts, yBot, yTop - yBot, mat, { lod, solid: false, name });
}

// Smooth sheer/rubbing rail along station curve [[z, halfW, y], ...]
function drawStationRails(k, stn, yOff, r, mat, seg, lod = 1, wreckedSide = 0, name = 'rub rail') {
  for (const sgn of [1, -1]) {
    for (let i = 0; i < stn.length - 1; i++) {
      const [z0, w0, y0] = stn[i], [z1, w1, y1] = stn[i + 1];
      const d0 = wreckedSide === sgn && i >= 1 && i <= 2 ? -0.14 : 0;
      const d1 = wreckedSide === sgn && i + 1 >= 1 && i + 1 <= 2 ? -0.14 : 0;
      k.limb([sgn * w0, y0 + yOff + d0, z0], [sgn * w1, y1 + yOff + d1, z1], r, mat, {
        lod, seg, caps: i === 0 || i === stn.length - 2, name,
      });
    }
  }
}

// Deck perimeter stanchions & top rail on one segment
function drawRailingRun(k, pts, yBase, h, rPost, rRail, mat, seg, lod = 1, wrecked = false) {
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const drop = wrecked && i === 1 ? 0.22 : 0;
    const tilt = wrecked && i === 1 ? 0.14 : 0;
    k.limb([x, yBase, z], [x + tilt, yBase + h - drop, z], rPost, mat, { lod, seg: Math.min(seg, 6), name: 'stanchion' });
    if (i < pts.length - 1) {
      const [nx, nz] = pts[i + 1];
      const nDrop = wrecked && i + 1 === 1 ? 0.22 : 0;
      const nTilt = wrecked && i + 1 === 1 ? 0.14 : 0;
      k.limb([x + tilt, yBase + h - drop, z], [nx + nTilt, yBase + h - nDrop, nz], rRail, mat, { lod, seg: Math.min(seg, 6), caps: false, name: 'top rail' });
      if (k.lod === 0 && h >= 0.45) {
        k.limb([x + tilt * 0.5, yBase + h * 0.5 - drop * 0.5, z], [nx + nTilt * 0.5, yBase + h * 0.5 - nDrop * 0.5, nz], rRail * 0.85, mat, { lod: 0, seg: 5, caps: false, name: 'mid rail' });
      }
    }
  }
}

// Waterline fouling / algae / rust band along hull stations
function drawWaterlineFouling(k, stn, yWater, r, mat, seg, lod = 0) {
  for (const sgn of [1, -1]) {
    for (let i = 0; i < stn.length - 1; i++) {
      const [z0, w0] = stn[i], [z1, w1] = stn[i + 1];
      k.limb([sgn * w0 * 0.96, yWater, z0], [sgn * w1 * 0.96, yWater, z1], r, mat, {
        lod, seg: Math.min(seg, 6), caps: false, name: 'waterline fouling',
      });
    }
  }
}

// Cylindrical rubber fender hung on hull side
function drawFender(k, x, yTop, z, len, r, mat, seg, lod = 0) {
  k.limb([x, yTop - 0.08, z], [x, yTop - 0.08 - len, z], r, mat, { lod, seg: Math.min(seg, 8), name: 'hull fender' });
  k.limb([x, yTop + 0.05, z], [x, yTop - 0.08, z], 0.015, 'rope', { lod, seg: 4, name: 'fender lanyard' });
}

// Life ring buoy mounted vertically against a wall face (+X or -X)
function drawLifebuoy(k, x, y, z, r, mat, seg, lod = 0) {
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const band = i % 2 === 0 ? mat : 'plastic_white';
    k.limb(
      [x, y + Math.sin(a0) * r, z + Math.cos(a0) * r],
      [x, y + Math.sin(a1) * r, z + Math.cos(a1) * r],
      0.042,
      band,
      { lod, seg: Math.min(seg, 6), caps: false, name: 'life ring' }
    );
  }
}

// Interior helm station (console + steering wheel + throttle + plotter + seat)
function drawHelmInterior(k, x, yFloor, z, dirSign, consoleMat, seatMat, lit, seg) {
  k.box([x, yFloor, z + dirSign * 0.34], [0.76, 0.84, 0.44], consoleMat, { lod: 1, skip: ['-y'], name: 'helm console' });
  k.wedge([x, yFloor + 0.84, z + dirSign * 0.34], [0.74, 0.16, 0.42], 'metal_dark', { high: dirSign > 0 ? '+z' : '-z', lod: 1, name: 'helm binnacle' });
  k.cyl([x, yFloor, z - dirSign * 0.34], 0.06, 0.56, 'metal_dark', { lod: 1, seg: Math.min(seg, 8), name: 'helm pedestal' });
  k.box([x, yFloor + 0.56, z - dirSign * 0.34], [0.46, 0.10, 0.44], seatMat, { lod: 1, name: 'helm seat' });
  k.box([x, yFloor + 0.66, z - dirSign * 0.52], [0.44, 0.38, 0.08], seatMat, { lod: 1, name: 'helm backrest' });
  if (k.lod === 0) {
    const wy = yFloor + 0.88, wz = z + dirSign * 0.08;
    k.limb([x, wy, wz], [x, wy + 0.05, wz + dirSign * 0.12], 0.025, 'chrome', { lod: 0, seg: 6, name: 'helm column' });
    const wr = 0.18, N = 8;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      k.limb(
        [x + Math.cos(a0) * wr, wy + Math.sin(a0) * wr, wz],
        [x + Math.cos(a1) * wr, wy + Math.sin(a1) * wr, wz],
        0.018,
        'gun_black',
        { lod: 0, seg: 5, caps: false, name: 'helm wheel rim' }
      );
      if (i % 2 === 0) k.limb([x, wy, wz], [x + Math.cos(a0) * wr, wy + Math.sin(a0) * wr, wz], 0.012, 'chrome', { lod: 0, seg: 4, name: 'helm spoke' });
    }
    k.box([x + 0.24, yFloor + 0.92, z + dirSign * 0.28], [0.22, 0.14, 0.05], lit ? 'screen_on' : 'screen_off', { lod: 0, name: 'nav plotter' });
    k.box([x - 0.24, yFloor + 0.92, z + dirSign * 0.24], [0.07, 0.08, 0.12], 'gun_metal', { lod: 0, name: 'throttle box' });
    k.limb([x - 0.24, yFloor + 1.00, z + dirSign * 0.24], [x - 0.24, yFloor + 1.11, z + dirSign * 0.27], 0.014, 'chrome', { lod: 0, seg: 5, name: 'throttle lever' });
  }
}

// Rotating marine radar scanner (`k.joint('radar', ...)` for trawler and patrol)
function drawRadarJoint(k, pivot, barWidth, housingMat, seg, wrecked = false) {
  const [rx, ry, rz] = pivot;
  k.joint('radar', { pivot, axis: [0, 1, 0], kind: 'spin', rest: wrecked ? 35 : 0 }, () => {
    k.cyl([rx, ry, rz], 0.11, 0.14, housingMat, { lod: 1, seg: Math.min(seg, 8), rTop: 0.09, name: 'radar pedestal' });
    const tilt = wrecked ? 8 : 0;
    k.box([rx, ry + 0.14, rz], [barWidth, 0.08, 0.16], housingMat, { lod: 2, rotY: tilt, name: 'radar array' });
    if (k.lod === 0) {
      k.box([rx, ry + 0.22, rz], [barWidth * 0.85, 0.022, 0.10], 'accent', { lod: 0, rotY: tilt, name: 'radar cap' });
    }
  });
}

// Hinged wheelhouse door (`k.joint('wheelhouse_door', ...)` on ALL 3 variants)
// Hinged on the outer +X forward jamb with axis [0, -1, 0] so opening swings OUTWARD (+X) and reveals the helm!
function drawWheelhouseDoor(k, { wallX, wallT, zPivot, zCenter, yBot, w, h, doorMat, frameMat, glassMat, wrecked }) {
  const restAng = wrecked ? 42 : 0;
  // Lintel & sill stand >= 20 mm proud on both +X/-X and offset >= 15 mm from header/jambs -> zero coplanar z-fighting!
  k.box([wallX, yBot + h - 0.02, zCenter], [wallT + 0.04, 0.07, w + 0.12], frameMat, { lod: 1, name: 'door lintel' });
  k.box([wallX, yBot - 0.01, zCenter], [wallT + 0.04, 0.06, w - 0.02], frameMat, { lod: 1, name: 'door sill' });

  k.joint('wheelhouse_door', {
    pivot: [wallX + 0.03, yBot, zPivot],
    axis: [0, -1, 0],
    kind: 'hinge',
    min: 0,
    max: 95,
    rest: restAng,
  }, () => {
    k.box([wallX, yBot + 0.05, zCenter], [0.06, h - 0.07, w], doorMat, { lod: 2, name: 'wheelhouse door' });
    if (glassMat) {
      k.box([wallX, yBot + h * 0.54, zCenter], [0.09, h * 0.34, w * 0.62], glassMat, { lod: 1, name: 'door glass' });
    }
    if (k.lod === 0) {
      k.box([wallX + 0.045, yBot + h * 0.44, zCenter - 0.24], [0.03, 0.14, 0.04], 'chrome', { lod: 0, name: 'door handle' });
    }
  });
}

export function build(k, p) {
  // Waterline origin: y = 0 is water surface, keep submerged hull & keel undersides closed!
  k.ground(-10);

  const st = p.state || 'clean';
  const dirty = st === 'dirty';
  const wrecked = st === 'wrecked';
  const lit = !!p.lights && !wrecked;
  const seg = [10, 6, 4][k.lod];

  k.point('waterline', [0, 0, 0], [0, 1, 0]);

  const dispatch = { houseboat, trawler, patrol };
  (dispatch[p.variant] || houseboat)(k, p, { st, dirty, wrecked, lit, seg });
}

// =============================================================================
// 1. HOUSEBOAT (4.5 x 3.5 x 14.0 m)
// =============================================================================
function houseboat(k, p, { dirty, wrecked, lit, seg }) {
  const cabinPick = k.pick(['plastic_white', 'wall_a', 'car_3', 'car_10'], 'houseboat cabin');
  const stripePick = k.pick(['car_2', 'car_6', 'car_8', 'car_9', 'accent'], 'houseboat stripe');
  const hullMat = wrecked ? 'metal_dark' : (dirty ? 'wall_c' : 'metal');
  const deckMat = wrecked ? 'soot' : (dirty ? 'wood' : 'wood_light');
  const cabinMat = wrecked ? 'wall_c' : (dirty ? 'wall_b' : cabinPick);
  const trimMat = wrecked ? 'rust' : (dirty ? 'metal_dark' : stripePick);
  const railMat = wrecked ? 'rust' : 'chrome';
  const glassMat = wrecked ? null : 'glass_clear';
  const glassDark = wrecked ? 'soot' : 'glass_dark';

  // Twin catamaran pontoons (rotY: -90 -> +X profile coordinate maps to +Z bow!)
  // Nose cones taper forward from z = 5.45 to 6.95, neatly aligned under the deck bow
  for (const sgn of [1, -1]) {
    k.profile([sgn * 1.56, 0, 0], [
      [-6.95, -0.38],
      [5.45, -0.38],
      [6.95, 0.32],
      [6.60, 0.38],
      [-6.95, 0.38],
    ], 0.80, hullMat, { lod: 2, rotY: -90, name: 'pontoon hull' });
  }

  // Main walkable hull deck slab (y = 0.25 to 0.70, h = 0.45 >= 0.4 -> solid walkable collider!)
  k.poly(hullPlan([
    [-6.95, 2.22],
    [5.40, 2.22],
    [6.95, 1.98],
  ], 0.1), 0.25, 0.45, deckMat, { lod: 2, solid: true, name: 'main deck' });

  // Cabin enclosure (z = -4.30 to +3.80, x = -1.60 to +1.60, y = 0.70 to 2.76)
  // Built with cleanly butted walls so +X port wheelhouse doorway (z = 2.00..2.92) opens into the helm!
  const yFloor = 0.70, yCeil = 2.76, cabH = yCeil - yFloor;
  const cabW = 3.20, wallT = 0.14;
  k.box([0, yFloor, 3.73], [cabW, 0.86, wallT], cabinMat, { lod: 2, skip: ['-y'], name: 'cabin front lower' });
  k.box([0, yFloor + 1.66, 3.73], [cabW, 0.40, wallT], cabinMat, { lod: 2, name: 'cabin front header' });
  k.box([-1.46, yFloor + 0.86, 3.73], [0.28, 0.80, wallT], cabinMat, { lod: 2, name: 'front corner stbd' });
  k.box([1.46, yFloor + 0.86, 3.73], [0.28, 0.80, wallT], cabinMat, { lod: 2, name: 'front corner port' });

  k.box([-1.53, yFloor, -0.25], [wallT, cabH, 7.82], cabinMat, { lod: 2, skip: ['-y'], name: 'cabin stbd wall' });
  k.box([0, yFloor, -4.23], [cabW, cabH, wallT], cabinMat, { lod: 2, skip: ['-y'], name: 'cabin rear wall' });
  k.box([1.53, yFloor, -1.08], [wallT, cabH, 6.16], cabinMat, { lod: 2, skip: ['-y'], name: 'cabin port aft wall' });
  k.box([1.53, yFloor, 3.29], [wallT, cabH, 0.74], cabinMat, { lod: 2, skip: ['-y'], name: 'cabin port fwd pier' });
  k.box([1.53, yFloor + 1.84, 2.46], [wallT, 0.22, 0.92], cabinMat, { lod: 2, name: 'cabin door header' });

  // Overhanging upper sun-deck roof (LOD2, y = 2.76..2.92)
  k.box([0, yCeil, -0.25], [3.54, 0.16, 8.44], cabinMat, { lod: 2, name: 'cabin roof' });
  // Roof AC shroud mass (LOD2, y = 2.92..3.10)
  k.box([0, 2.92, 1.35], [1.10, 0.18, 1.25], trimMat, { lod: 2, skip: ['-y'], name: 'roof ac unit' });

  // Wheelhouse hinged door (`wheelhouse_door` at port doorway z = 2.00..2.92, pivoted at outward fwd jamb)
  drawWheelhouseDoor(k, {
    wallX: 1.53,
    wallT,
    zPivot: 2.92,
    zCenter: 2.46,
    yBot: yFloor,
    w: 0.90,
    h: 1.84,
    doorMat: trimMat,
    frameMat: 'metal_dark',
    glassMat,
    wrecked,
  });

  // Interior helm station visible through front windshield & open wheelhouse door
  drawHelmInterior(k, 0.52, yFloor, 2.78, 1, 'wood_stock', trimMat, lit, seg);

  // Front windshield glass + taller mullions (offset 20 mm on Y -> zero z-fighting)
  if (glassMat) {
    k.box([0, yFloor + 0.86, 3.73], [2.64, 0.80, 0.04], glassMat, { lod: 1, name: 'front windshield' });
  }
  k.box([0, yFloor + 0.84, 3.73], [0.10, 0.84, 0.12], 'metal_dark', { lod: 1, name: 'center mullion' });

  // Mid-LOD details: hull stripe, cabin windows, deck railings, upper deck railings, roof ladder, outboards
  if (k.lod <= 1) {
    for (const sgn of [1, -1]) {
      k.box([sgn * 1.56, 0.34, 0.0], [0.84, 0.10, 12.20], trimMat, { lod: 1, name: 'hull accent band' });
    }
    for (const wz of [-2.40, -0.40, 1.80]) {
      k.box([-1.56, yFloor + 0.94, wz], [0.12, 0.72, 1.50], glassDark, { lod: 1, name: 'cabin window stbd' });
    }
    for (const wz of [-2.40, -0.40]) {
      k.box([1.56, yFloor + 0.94, wz], [0.12, 0.72, 1.50], glassDark, { lod: 1, name: 'cabin window port' });
    }
    k.box([-0.45, yFloor + 0.08, -4.26], [1.20, 1.68, 0.12], glassDark, { lod: 1, name: 'aft patio glass' });
    k.box([0.80, yFloor + 0.94, -4.26], [0.90, 0.72, 0.12], glassDark, { lod: 1, name: 'aft window' });

    drawRailingRun(k, [
      [-2.14, 3.95], [-2.14, 5.40], [-1.90, 6.85], [1.90, 6.85], [2.14, 5.40], [2.14, 3.95],
    ], 0.70, 0.78, 0.025, 0.028, railMat, seg, 1, wrecked);
    drawRailingRun(k, [
      [-2.14, -4.40], [-2.14, -6.85], [2.14, -6.85], [2.14, -4.40],
    ], 0.70, 0.78, 0.025, 0.028, railMat, seg, 1, wrecked);
    // Proper 0.56 m safety railing on upper sun-deck (top at y = 3.48 -> total H = 3.86 m)
    drawRailingRun(k, [
      [-1.66, 3.80], [-1.66, -4.30], [1.66, -4.30], [1.66, 3.80],
    ], 2.92, 0.56, 0.022, 0.024, railMat, seg, 1, wrecked);

    for (const lx of [-1.25, -0.82]) {
      k.limb([lx, 0.70, -4.45], [lx, 3.48, -4.45], 0.02, railMat, { lod: 1, seg: 6, name: 'roof ladder rail' });
    }
    for (const sx of [-0.90, 0.90]) {
      k.box([sx, 0.35, -6.85], [0.36, 0.42, 0.44], wrecked ? 'soot' : 'gun_black', { lod: 1, name: 'stern outboard' });
      k.limb([sx, 0.35, -6.88], [sx, -0.28, -6.88], 0.055, 'metal_dark', { lod: 1, seg: 6, rEnd: 0.04, name: 'outboard leg' });
    }
  }

  // Masthead pole (reaches y = 3.55 -> 3.55 - (-0.38) = 3.93 m total height, within 3.5 ± 25%)
  k.limb([0, 2.92, 3.15], [0, 3.54, 3.15], 0.024, railMat, { lod: 2, seg: Math.min(seg, 6), caps: false, name: 'light mast' });
  k.cyl([0, 3.50, 3.15], 0.045, 0.055, lit ? 'lamp_glow' : 'lens', { lod: 1, seg: 6, name: 'masthead lamp' });

  // Close-up LOD0 details
  if (k.lod === 0) {
    for (let r = 0; r < 7; r++) {
      k.limb([-1.25, 1.00 + r * 0.34, -4.45], [-0.82, 1.00 + r * 0.34, -4.45], 0.014, railMat, { lod: 0, seg: 5, name: 'ladder rung' });
    }
    for (const sz of [-2.2, -0.5]) {
      k.box([0, 2.92, sz], [1.65, 0.04, 1.15], wrecked ? 'soot' : 'glass_dark', { lod: 0, name: 'solar panel' });
    }
    for (const fz of [-4.8, -1.6, 1.4, 4.4]) {
      for (const sgn of [1, -1]) drawFender(k, sgn * 2.25, 0.62, fz, 0.45, 0.09, 'tire', seg, 0);
    }
    for (const cx of [-1.25, 1.25]) {
      k.box([cx, 0.70, 6.45], [0.08, 0.07, 0.22], 'chrome', { lod: 0, skip: ['-y'], name: 'bow cleat' });
    }
    k.box([0.90, 0.70, -5.85], [0.85, 0.66, 0.65], trimMat, { lod: 0, skip: ['-y'], name: 'patio table' });
    k.box([-0.90, 0.70, -5.85], [0.80, 0.42, 0.46], 'wood_stock', { lod: 0, skip: ['-y'], name: 'patio bench' });
    drawLifebuoy(k, 1.64, 1.65, -2.55, 0.28, 'plastic_orange', seg, 0);
    k.box([1.68, 2.68, 3.45], [0.06, 0.09, 0.14], lit ? 'light_red' : 'lens', { lod: 0, name: 'port nav light' });
    k.box([-1.68, 2.68, 3.45], [0.06, 0.09, 0.14], lit ? 'plastic_green' : 'lens', { lod: 0, name: 'stbd nav light' });
    k.box([-0.95, yFloor, -1.60], [0.85, 0.82, 2.60], 'wood_stock', { lod: 0, skip: ['-y'], name: 'galley counter' });

    if (dirty || wrecked) {
      drawWaterlineFouling(k, [[-6.95, 1.92], [5.40, 1.92], [6.95, 1.92]], 0.02, 0.065, wrecked ? 'soot' : 'leaf_dark', seg, 0);
      k.box([-0.70, 0.70, -5.20], [1.10, 0.018, 1.40], 'soil', { lod: 0, skip: ['-y'], name: 'deck grime' });
      k.box([0.55, 0.70, 5.05], [0.95, 0.018, 1.25], 'soil', { lod: 0, skip: ['-y'], name: 'bow grime' });
      k.box([-1.62, yFloor + 0.12, -1.0], [0.05, 0.35, 3.2], wrecked ? 'soot' : 'rust', { lod: 0, name: 'hull stain stbd' });
    }
    if (wrecked) {
      k.box([0.22, 0.70, 5.45], [1.45, 0.04, 0.35], 'soot', { lod: 0, rotY: 22, skip: ['-y'], name: 'wrecked debris' });
      k.box([-0.45, 2.78, 3.74], [0.95, 0.32, 0.08], 'soot', { lod: 0, rotY: 14, name: 'broken frame' });
      k.limb([2.14, 0.72, 4.10], [2.42, 1.25, 4.55], 0.025, 'rust', { lod: 0, seg: 5, name: 'bent rail' });
    }
  }

  k.point('helm', [0.52, yFloor + 1.0, 2.70], [0, 0, 1]);
  k.point('deck', [0, 0.71, -5.45], [0, 0, 1]);
  k.point('enter_side', [2.22, 0.71, 2.46], [1, 0, 0]);
  k.point('bow', [0, 0.72, 6.95], [0, 0, 1]);
  k.point('stern', [0, 0.72, -6.95], [0, 0, -1]);
  k.point('light_mast', [0, 3.55, 3.15], [0, 0, 1], { kind: 'light', cone: 90 });
}

// =============================================================================
// 2. TRAWLER (6.0 x 8.0 x 20.0 m)
// =============================================================================
function trawler(k, p, { dirty, wrecked, lit, seg }) {
  const hullPick = k.pick(['car_2', 'car_8', 'car_4', 'car_9', 'car_6'], 'trawler hull');
  const cabPick = k.pick(['plastic_white', 'wall_a', 'car_3'], 'trawler wheelhouse');
  const hullMat = wrecked ? 'metal_dark' : (dirty ? 'wall_c' : hullPick);
  const cabMat = wrecked ? 'wall_b' : (dirty ? 'wall_a' : cabPick);
  const deckMat = wrecked ? 'soot' : (dirty ? 'concrete' : 'wood');
  const trimMat = wrecked ? 'rust' : k.pick(['car_5', 'plastic_orange', 'car_1', 'accent'], 'trawler trim');
  const mastMat = wrecked ? 'rust' : (dirty ? 'metal_dark' : 'metal');
  const glassMat = wrecked ? null : 'glass_clear';
  const glassDark = wrecked ? 'soot' : 'glass_dark';

  // Hull stations [z, halfBeam, sheerY] from stern (-9.9) to flared bow (+10.0)
  const stn = [
    [-9.90, 2.25, 1.85],
    [-6.00, 2.86, 1.82],
    [-1.00, 2.98, 1.88],
    [3.80, 2.82, 2.28],
    [7.40, 1.82, 2.55],
    [10.00, 0.08, 2.82],
  ];

  // Deep keel & stem spine (rotY: -90 -> +10.00 maps to +Z BOW!)
  k.profile([0, 0, 0], [
    [-9.85, -0.78],
    [-3.50, -0.90],
    [5.60, -0.68],
    [10.00, 2.82],
    [9.45, 2.82],
    [-9.85, 0.10],
  ], 0.24, hullMat, { lod: 2, rotY: -90, name: 'trawler keel stem' });

  // Lower submerged bilge hull (skip '+y' buried inside main deck -> saves tris)
  k.poly(hullPlan([
    [-9.75, 2.05],
    [-1.00, 2.65],
    [5.20, 2.15],
    [9.20, 0.08],
  ]), -0.72, 0.82, hullMat, { lod: 2, solid: false, skip: ['+y'], name: 'trawler bilge' });

  // Main watertight hull & walkable working deck (y = 0.10 to 1.25, h = 1.15 >= 0.4 -> solid walkable deck collider!)
  k.poly(hullPlan([
    [-9.85, 2.35],
    [-4.50, 2.92],
    [3.80, 2.85],
    [9.85, 0.12],
  ]), 0.10, 1.15, deckMat, { lod: 2, solid: true, name: 'trawler main deck' });

  // Raised forecastle bow whaleback (z = 3.80..9.90, y = 1.25..2.30)
  k.poly(hullPlan([
    [3.80, 2.82],
    [7.30, 1.85],
    [9.90, 0.10],
  ]), 1.25, 1.05, hullMat, { lod: 2, solid: true, name: 'forecastle hull' });

  // Forward multi-deck superstructure:
  // Deck 1 (Galley/Companionway): z = 1.50..5.20, x = -1.95..+1.95, y = 1.25..3.25
  k.box([0, 1.25, 3.35], [3.90, 2.00, 3.70], cabMat, { lod: 2, skip: ['-y'], name: 'lower deckhouse' });

  // Deck 2 (Wheelhouse / Bridge): z = 2.00..4.95, x = -1.80..+1.80, y = 3.25..5.23 (whH = 1.98)
  // Real front windshield cutout + +X port bridge doorway (z = 2.35..3.20) so helm is visible from front & side!
  const whY = 3.25, whH = 1.98, wt = 0.14;
  k.box([0, whY, 4.88], [3.60, 0.88, wt], cabMat, { lod: 2, skip: ['-y'], name: 'bridge front lower' });
  k.box([0, whY + 1.68, 4.88], [3.60, 0.30, wt], cabMat, { lod: 2, name: 'bridge front header' });
  k.box([-1.66, whY + 0.88, 4.88], [0.28, 0.80, wt], cabMat, { lod: 2, name: 'bridge corner stbd' });
  k.box([1.66, whY + 0.88, 4.88], [0.28, 0.80, wt], cabMat, { lod: 2, name: 'bridge corner port' });

  k.box([0, whY, 2.07], [3.60, whH, wt], cabMat, { lod: 2, skip: ['-y'], name: 'bridge rear' });
  k.box([-1.73, whY, 3.475], [wt, whH, 2.67], cabMat, { lod: 2, skip: ['-y'], name: 'bridge stbd' });
  // Port side (+X) split around doorway z = 2.35..3.20
  k.box([1.73, whY, 4.005], [wt, whH, 1.61], cabMat, { lod: 2, skip: ['-y'], name: 'bridge port fwd' });
  k.box([1.73, whY, 2.245], [wt, whH, 0.21], cabMat, { lod: 2, skip: ['-y'], name: 'bridge port aft' });
  k.box([1.73, whY + 1.74, 2.775], [wt, 0.24, 0.85], cabMat, { lod: 2, name: 'bridge door header' });

  // Bridge visor & overhanging roof (y = 5.23..5.39)
  k.box([0, 5.23, 3.55], [4.06, 0.16, 3.35], cabMat, { lod: 2, name: 'bridge roof' });

  // Hinged wheelhouse_door on +X bridge wing
  drawWheelhouseDoor(k, {
    wallX: 1.73,
    wallT: wt,
    zPivot: 3.20,
    zCenter: 2.775,
    yBot: whY,
    w: 0.83,
    h: 1.74,
    doorMat: trimMat,
    frameMat: 'metal_dark',
    glassMat,
    wrecked,
  });

  // Interior helm station inside bridge (visible through open windshield & open wheelhouse door)
  drawHelmInterior(k, 0.35, whY, 3.85, 1, 'wood_stock', trimMat, lit, seg);

  // Exhaust funnel behind bridge (z = 1.10..1.90, y = 3.25..5.65)
  k.box([-0.65, 3.25, 1.45], [0.76, 2.40, 0.76], trimMat, { lod: 2, skip: ['-y'], name: 'funnel casing' });
  k.cyl([-0.65, 5.65, 1.45], 0.20, 0.38, 'soot', { lod: 1, seg: Math.min(seg, 8), name: 'exhaust pipe' });

  // Tall A-frame derrick mast rising to y = 7.10 m (total H = 7.10 - (-0.90) = 8.00 m!)
  const mTilt = wrecked ? 0.45 : 0;
  k.limb([-1.15, 2.30, 5.55], [mTilt, 7.10, 4.35], 0.11, mastMat, { lod: 2, seg: Math.min(seg, 6), rEnd: 0.06, caps: false, name: 'mast leg stbd' });
  k.limb([1.15, 2.30, 5.55], [mTilt, 7.10, 4.35], 0.11, mastMat, { lod: 2, seg: Math.min(seg, 6), rEnd: 0.06, caps: false, name: 'mast leg port' });
  k.limb([-1.65, 5.95, 4.55], [1.65 + mTilt, 5.95, 4.55], 0.065, mastMat, { lod: 2, seg: Math.min(seg, 6), caps: false, name: 'mast yardarm' });
  // Aft cargo/trawl boom
  k.limb([0, 3.30, 5.35], [mTilt * 0.6, 5.20, -2.80], 0.09, mastMat, { lod: 2, seg: Math.min(seg, 6), rEnd: 0.06, caps: false, name: 'trawl boom' });

  // Rotating radar (`radar` spin joint on bridge roof)
  drawRadarJoint(k, [0.55, 5.39, 3.55], 1.40, 'plastic_white', seg, wrecked);

  // Masthead light point
  k.point('light_mast', [mTilt, 7.10, 4.35], [0, 0, 1], { kind: 'light', cone: 100 });
  k.cyl([mTilt, 7.02, 4.35], 0.06, 0.08, lit ? 'lamp_glow' : 'lens', { lod: 1, seg: 6, name: 'masthead beacon' });

  // Mid-LOD (LOD1): aft bulwarks, clear windshield + mullions, aft trawl gantry, winches, net drum, fish hatch, rails
  if (k.lod <= 1) {
    // Aft bulwarks along working deck (y = 1.25..1.92), leaving boarding gate opening on +X at z = 1.10..2.30
    for (const sgn of [1, -1]) {
      const aftDrop = wrecked && sgn === 1 ? 1.56 : 1.92;
      if (sgn === -1) {
        drawWallSeg(k, sgn, -9.85, 2.35, -4.50, 2.92, 0.18, 1.25, 1.92, hullMat, 1, 'bulwark stbd aft');
        drawWallSeg(k, sgn, -4.50, 2.92, 3.80, 2.85, 0.18, 1.25, 1.92, hullMat, 1, 'bulwark stbd mid');
      } else {
        drawWallSeg(k, sgn, -9.85, 2.35, -4.50, 2.92, 0.18, 1.25, aftDrop, hullMat, 1, 'bulwark port aft');
        drawWallSeg(k, sgn, -4.50, 2.92, 1.10, 2.88, 0.18, 1.25, 1.92, hullMat, 1, 'bulwark port mid');
        drawWallSeg(k, sgn, 2.30, 2.86, 3.80, 2.85, 0.18, 1.25, 1.92, hullMat, 1, 'bulwark port fwd');
      }
    }
    k.box([0, 1.25, -9.76], [4.36, 0.67, 0.18], hullMat, { lod: 1, skip: ['-y'], name: 'stern bulwark' });

    // Clear bridge front windshield + mullions (20 mm taller than glass so zero Y z-fighting!)
    if (glassMat) {
      k.box([0, whY + 0.88, 4.88], [3.04, 0.80, 0.04], glassMat, { lod: 1, name: 'bridge windshield' });
    }
    for (const mx of [-0.95, 0, 0.95]) {
      k.box([mx, whY + 0.86, 4.88], [0.09, 0.84, 0.12], 'metal_dark', { lod: 1, name: 'bridge mullion' });
    }
    k.box([-1.76, whY + 0.98, 3.50], [0.10, 0.72, 2.10], glassDark, { lod: 1, name: 'bridge window stbd' });
    k.box([1.76, whY + 0.98, 4.00], [0.10, 0.72, 1.10], glassDark, { lod: 1, name: 'bridge window port' });

    // Lower deckhouse windows & side sheer band
    for (const wx of [-1.0, 1.0]) k.box([wx, 2.20, 5.22], [0.85, 0.55, 0.08], glassDark, { lod: 1, name: 'galley window' });
    drawStationRails(k, stn, -0.25, 0.06, trimMat, Math.min(seg, 6), 1, wrecked ? 1 : 0, 'hull sheer band');

    // Aft stern trawl gantry arch
    for (const sgn of [1, -1]) {
      k.limb([sgn * 2.15, 1.90, -9.20], [sgn * 1.95, 4.65, -9.55], 0.10, mastMat, { lod: 1, seg: 6, name: 'stern gantry leg' });
    }
    k.limb([-1.95, 4.65, -9.55], [1.95, 4.65, -9.55], 0.10, mastMat, { lod: 1, seg: 6, name: 'stern gantry beam' });

    // Working aft deck equipment: twin trawl winch + net drum + fish hold hatch
    k.box([0, 1.25, -0.55], [2.40, 0.72, 1.10], 'metal_dark', { lod: 1, skip: ['-y'], name: 'trawl winch base' });
    k.limb([-1.05, 1.75, -0.55], [1.05, 1.75, -0.55], 0.34, 'rope', { lod: 1, seg: 8, name: 'winch cable drum' });
    k.box([0, 1.25, -3.40], [2.50, 0.28, 2.40], hullMat, { lod: 1, skip: ['-y'], name: 'fish hold coaming' });
    k.box([0, 1.53, -3.40], [2.62, 0.08, 2.52], trimMat, { lod: 1, name: 'fish hold hatch' });
    k.limb([-1.60, 1.85, -7.20], [1.60, 1.85, -7.20], 0.52, wrecked ? 'soot' : 'olive', { lod: 1, seg: 8, name: 'net reel' });
    for (const sx of [-1.72, 1.72]) k.box([sx, 1.25, -7.20], [0.22, 0.95, 0.75], mastMat, { lod: 1, skip: ['-y'], name: 'net reel stanchion' });

    // Side ladder from working deck to bridge wing (+X)
    for (const lz of [2.45, 2.95]) {
      k.limb([2.06, 1.25, lz], [1.86, 3.25, lz], 0.025, mastMat, { lod: 1, seg: 6, name: 'bridge wing rail' });
    }

    // Forecastle bow rails
    drawRailingRun(k, [
      [-2.75, 3.85], [-1.75, 7.40], [0, 9.85], [1.75, 7.40], [2.75, 3.85],
    ], 2.30, 0.85, 0.03, 0.032, mastMat, seg, 1, wrecked);
  }

  // Close-up LOD0 details
  if (k.lod === 0) {
    for (let r = 0; r < 6; r++) {
      const t = (r + 1) / 7;
      k.limb([2.06 - t * 0.20, 1.25 + t * 2.0, 2.45], [2.06 - t * 0.20, 1.25 + t * 2.0, 2.95], 0.018, mastMat, { lod: 0, seg: 5, name: 'bridge ladder rung' });
    }
    for (const fz of [-7.8, -5.2, -2.5, 0.2, 2.9]) {
      for (const sgn of [1, -1]) {
        k.cyl([sgn * 2.94, 1.05, fz], 0.24, 0.22, 'tire', { lod: 0, seg: 8, name: 'tire fender' });
      }
    }
    k.limb([mTilt, 7.05, 4.35], [0, 2.55, 9.45], 0.016, 'metal_dark', { lod: 0, seg: 4, name: 'forestay' });
    k.limb([mTilt, 7.05, 4.35], [-1.95, 4.65, -9.55], 0.016, 'metal_dark', { lod: 0, seg: 4, name: 'backstay stbd' });
    k.limb([mTilt, 7.05, 4.35], [1.95, 4.65, -9.55], 0.016, 'metal_dark', { lod: 0, seg: 4, name: 'backstay port' });
    k.box([-0.90, 5.90, 4.45], [0.24, 0.16, 0.14], lit ? 'lamp_glow' : 'lens', { lod: 0, name: 'deck floodlight' });
    k.box([0.90, 5.90, 4.45], [0.24, 0.16, 0.14], lit ? 'lamp_glow' : 'lens', { lod: 0, name: 'deck floodlight' });
    k.box([1.95, 5.10, 3.80], [0.10, 0.14, 0.18], lit ? 'light_red' : 'lens', { lod: 0, name: 'port bridge light' });
    k.box([-1.95, 5.10, 3.80], [0.10, 0.14, 0.18], lit ? 'plastic_green' : 'lens', { lod: 0, name: 'stbd bridge light' });
    for (const bz of [-8.8, -5.0, 5.8]) for (const sgn of [1, -1]) k.cyl([sgn * 2.55, 1.25, bz], 0.09, 0.26, 'metal_dark', { lod: 0, seg: 6, name: 'deck bollard' });
    drawLifebuoy(k, 1.98, 2.45, 2.60, 0.32, 'plastic_orange', seg, 0);
    drawLifebuoy(k, -1.98, 2.45, 2.60, 0.32, 'plastic_orange', seg, 0);

    if (dirty || wrecked) {
      drawWaterlineFouling(k, stn, 0.02, 0.11, wrecked ? 'soot' : 'leaf_dark', seg, 0);
      k.box([0.85, 1.25, -5.40], [1.80, 0.02, 2.20], 'soil', { lod: 0, skip: ['-y'], name: 'deck bilge grime' });
      k.box([-1.10, 1.25, -2.00], [1.20, 0.02, 1.90], 'rust', { lod: 0, skip: ['-y'], name: 'rust stain' });
    }
    if (wrecked) {
      k.box([0.45, 1.25, -6.10], [2.10, 0.08, 0.45], 'soot', { lod: 0, rotY: 28, skip: ['-y'], name: 'wrecked spar' });
      k.limb([2.75, 1.25, -6.20], [3.15, 2.05, -5.80], 0.04, 'rust', { lod: 0, seg: 5, name: 'twisted plate' });
    }
  }

  k.point('helm', [0.35, whY + 1.0, 3.75], [0, 0, 1]);
  k.point('deck', [0, 1.26, -5.60], [0, 0, 1]);
  k.point('enter_side', [2.88, 1.26, 1.70], [1, 0, 0]);
  k.point('bow', [0, 2.35, 10.00], [0, 0, 1]);
  k.point('stern', [0, 1.26, -9.88], [0, 0, -1]);
}

// =============================================================================
// 3. PATROL BOAT (3.6 x 3.6 x 12.0 m)
// =============================================================================
function patrol(k, p, { dirty, wrecked, lit, seg }) {
  const hullPick = k.pick(['car_4', 'car_2', 'car_11', 'plastic_white', 'metal'], 'patrol hull');
  const hullMat = wrecked ? 'metal_dark' : (dirty ? 'wall_c' : hullPick);
  const cabMat = wrecked ? 'wall_c' : (dirty ? 'wall_b' : 'plastic_white');
  const deckMat = wrecked ? 'soot' : (dirty ? 'concrete' : 'metal_dark');
  const fenderMat = wrecked ? 'soot' : 'rubber';
  const trimMat = wrecked ? 'rust' : k.pick(['plastic_orange', 'plastic_red', 'car_5', 'plastic_blue'], 'patrol stripe');
  const railMat = wrecked ? 'rust' : 'chrome';
  const glassMat = wrecked ? null : 'glass_clear';
  const glassDark = wrecked ? 'soot' : 'glass_dark';

  // Hull stations [z, halfBeam, sheerY] from stern (-5.95) to sharp bow (+6.05) -> W = 3.60 m, L = 12.0 m
  const stn = [
    [-5.95, 1.48, 0.96],
    [-3.20, 1.72, 0.96],
    [0.50, 1.76, 1.02],
    [3.60, 1.28, 1.14],
    [6.05, 0.06, 1.32],
  ];

  // Deep-V planing keel (rotY: -90 -> +6.05 maps to +Z BOW!)
  k.profile([0, 0, 0], [
    [-5.90, -0.46],
    [-2.40, -0.50],
    [2.60, -0.34],
    [6.05, 1.32],
    [5.70, 1.32],
    [-5.90, 0.08],
  ], 0.16, hullMat, { lod: 2, rotY: -90, name: 'patrol deep-v keel' });

  // Submerged V-bilge (skip '+y' buried inside hull deck)
  k.poly(hullPlan([
    [-5.85, 1.32],
    [-1.20, 1.56],
    [3.00, 1.12],
    [5.75, 0.05],
  ]), -0.34, 0.42, hullMat, { lod: 2, solid: false, skip: ['+y'], name: 'patrol bilge' });

  // Main walkable hull & deck core (y = 0.08 to 0.90, h = 0.82 >= 0.4 -> solid walkable deck collider!)
  k.poly(hullPlan([
    [-5.90, 1.48],
    [-1.60, 1.74],
    [3.20, 1.35],
    [5.98, 0.06],
  ]), 0.08, 0.82, deckMat, { lod: 2, solid: true, name: 'patrol hull deck' });

  // Raked patrol wheelhouse cabin (z = -2.10 to +2.35, x = -1.24 to +1.24, y = 0.90 to 2.74, whH = 1.84)
  // Real raked windshield cutout + +X port doorway (z = -1.75 to -0.95) so opening reveals the helm inside!
  const whY = 0.90, whH = 1.84, wt = 0.12;
  k.box([0, whY, 2.29], [2.48, 0.72, wt], cabMat, { lod: 2, skip: ['-y'], name: 'cabin front lower' });
  k.wedge([-1.12, whY + 0.72, 2.14], [0.24, 1.12, 0.42], cabMat, { high: '-z', lod: 2, name: 'raked pillar stbd' });
  k.wedge([1.12, whY + 0.72, 2.14], [0.24, 1.12, 0.42], cabMat, { high: '-z', lod: 2, name: 'raked pillar port' });
  k.box([0, whY + 1.66, 2.00], [2.00, 0.18, 0.14], cabMat, { lod: 2, name: 'cabin front header' });

  k.box([0, whY, -2.04], [2.48, whH, wt], cabMat, { lod: 2, skip: ['-y'], name: 'cabin rear' });
  k.box([-1.18, whY, 0.125], [wt, whH, 4.21], cabMat, { lod: 2, skip: ['-y'], name: 'cabin stbd' });
  // Port side (+X) split around doorway z = -1.75..-0.95
  k.box([1.18, whY, 0.64], [wt, whH, 3.18], cabMat, { lod: 2, skip: ['-y'], name: 'cabin port fwd' });
  k.box([1.18, whY, -1.865], [wt, whH, 0.23], cabMat, { lod: 2, skip: ['-y'], name: 'cabin port aft' });
  k.box([1.18, whY + 1.64, -1.35], [wt, 0.20, 0.80], cabMat, { lod: 2, name: 'cabin door header' });

  // Cabin roof (y = 2.74..2.86)
  k.box([0, 2.74, -0.04], [2.66, 0.12, 4.30], cabMat, { lod: 2, name: 'cabin roof' });

  // Hinged wheelhouse_door on +X port side (h = 1.64 m)
  drawWheelhouseDoor(k, {
    wallX: 1.18,
    wallT: wt,
    zPivot: -0.95,
    zCenter: -1.35,
    yBot: whY,
    w: 0.78,
    h: 1.64,
    doorMat: trimMat,
    frameMat: 'metal_dark',
    glassMat,
    wrecked,
  });

  // Interior helm station inside patrol cabin
  drawHelmInterior(k, 0.30, whY, 0.75, 1, 'gun_metal', trimMat, lit, seg);

  // Swept-back patrol radar arch + masthead pole (y = 2.86..3.52 -> total H = 3.52 - (-0.50) = 4.02 m, within 3.6 ± 25%)
  const archX = 1.05, archTopY = wrecked ? 3.12 : 3.26;
  for (const sgn of [1, -1]) {
    k.limb([sgn * archX, 2.86, -1.35], [sgn * 0.85, archTopY, -1.75], 0.065, cabMat, { lod: 2, seg: Math.min(seg, 6), caps: false, name: 'radar arch leg' });
  }
  k.limb([-0.85, archTopY, -1.75], [0.85, archTopY, -1.75], 0.07, cabMat, { lod: 2, seg: Math.min(seg, 6), caps: false, name: 'radar arch bar' });
  k.limb([0, archTopY, -1.75], [wrecked ? 0.16 : 0, 3.50, -1.75], 0.025, railMat, { lod: 2, seg: Math.min(seg, 6), caps: false, name: 'light mast' });

  // Rotating radar (`radar` spin joint on roof ahead of arch)
  drawRadarJoint(k, [0, 2.86, -0.55], 1.10, 'plastic_white', seg, wrecked);

  k.point('light_mast', [wrecked ? 0.16 : 0, 3.52, -1.75], [0, 0, 1], { kind: 'light', cone: 100 });
  k.cyl([wrecked ? 0.16 : 0, 3.44, -1.75], 0.045, 0.06, lit ? 'lamp_glow' : 'lens', { lod: 1, seg: 6, name: 'masthead light' });

  // Mid-LOD (LOD1): gunwale coaming, waterjets, heavy rubber fender strake, clear raked windshield, lightbar, bow rails
  if (k.lod <= 1) {
    for (const sgn of [1, -1]) {
      drawWallSeg(k, sgn, -5.90, 1.48, -3.50, 1.69, 0.14, 0.90, 1.14, hullMat, 1, 'cockpit coaming');
      drawWallSeg(k, sgn, -2.50, 1.72, 2.40, 1.50, 0.14, 0.90, 1.08, hullMat, 1, 'side gunwale');
    }
    k.box([0, 0.90, -5.82], [2.70, 0.24, 0.14], hullMat, { lod: 1, skip: ['-y'], name: 'stern coaming' });
    k.box([-0.68, 0.02, -5.96], [0.46, 0.36, 0.34], 'metal_dark', { lod: 1, name: 'waterjet stbd' });
    k.box([0.68, 0.02, -5.96], [0.46, 0.36, 0.34], 'metal_dark', { lod: 1, name: 'waterjet port' });

    drawStationRails(k, stn, -0.02, 0.085, fenderMat, Math.min(seg, 8), 1, wrecked ? -1 : 0, 'rubber fender strake');
    for (const sgn of [1, -1]) {
      k.box([sgn * 1.74, 0.58, -1.40], [0.05, 0.14, 5.20], trimMat, { lod: 1, name: 'patrol hull stripe' });
    }
    // Clear raked windshield pane + center mullion
    if (glassMat) {
      k.profile([0, 0, 0], [
        [2.00, whY + 1.66],
        [2.31, whY + 0.72],
        [2.27, whY + 0.72],
        [1.96, whY + 1.66],
      ], 1.98, glassMat, { lod: 1, rotY: -90, name: 'patrol windshield' });
    }
    k.limb([0, whY + 0.71, 2.30], [0, whY + 1.68, 1.98], 0.035, 'metal_dark', { lod: 1, seg: 6, name: 'windshield mullion' });
    k.box([-1.22, whY + 0.94, 0.35], [0.10, 0.68, 2.90], glassDark, { lod: 1, name: 'cabin glass stbd' });
    k.box([1.22, whY + 0.94, 0.72], [0.10, 0.68, 2.15], glassDark, { lod: 1, name: 'cabin glass port' });

    k.box([-0.42, archTopY + 0.06, -1.75], [0.34, 0.09, 0.18], lit ? 'light_blue' : 'lens', { lod: 1, name: 'beacon blue' });
    k.box([0.42, archTopY + 0.06, -1.75], [0.34, 0.09, 0.18], lit ? 'light_red' : 'lens', { lod: 1, name: 'beacon red' });

    drawRailingRun(k, [
      [-1.38, 2.55], [-1.10, 3.60], [0, 5.88], [1.10, 3.60], [1.38, 2.55],
    ], 0.98, 0.58, 0.022, 0.024, railMat, seg, 1, wrecked);
    k.box([0, 0.90, -4.95], [1.90, 0.42, 0.52], cabMat, { lod: 1, skip: ['-y'], name: 'aft cockpit bench' });
  }

  // Close-up LOD0 details
  if (k.lod === 0) {
    k.box([0, 2.86, 1.65], [0.20, 0.16, 0.22], lit ? 'lamp_glow' : 'lens', { lod: 0, name: 'bow searchlight' });
    k.box([-0.68, archTopY - 0.14, -1.70], [0.18, 0.12, 0.14], lit ? 'lamp_glow' : 'lens', { lod: 0, name: 'cockpit floodlight' });
    k.box([0.68, archTopY - 0.14, -1.70], [0.18, 0.12, 0.14], lit ? 'lamp_glow' : 'lens', { lod: 0, name: 'cockpit floodlight' });
    for (const sgn of [1, -1]) {
      k.limb([sgn * 1.15, 2.86, 1.25], [sgn * 1.15, 2.94, -1.05], 0.018, railMat, { lod: 0, seg: 5, name: 'roof grab rail' });
      k.box([sgn * 1.42, 0.90, 2.85], [0.06, 0.06, 0.18], railMat, { lod: 0, skip: ['-y'], name: 'fwd cleat' });
      k.box([sgn * 1.42, 1.14, -5.45], [0.06, 0.06, 0.18], railMat, { lod: 0, skip: ['-y'], name: 'aft cleat' });
    }
    k.box([1.30, 2.62, 1.55], [0.06, 0.08, 0.12], lit ? 'light_red' : 'lens', { lod: 0, name: 'port nav light' });
    k.box([-1.30, 2.62, 1.55], [0.06, 0.08, 0.12], lit ? 'plastic_green' : 'lens', { lod: 0, name: 'stbd nav light' });
    drawLifebuoy(k, -1.26, 1.92, -1.35, 0.26, 'plastic_orange', seg, 0);

    if (dirty || wrecked) {
      drawWaterlineFouling(k, stn, 0.02, 0.075, wrecked ? 'soot' : 'leaf_dark', seg, 0);
      k.box([0.10, 0.90, -3.50], [1.40, 0.018, 1.80], 'soil', { lod: 0, skip: ['-y'], name: 'cockpit grime' });
    }
    if (wrecked) {
      k.box([-0.25, 0.90, 4.10], [1.05, 0.05, 0.32], 'soot', { lod: 0, rotY: -18, skip: ['-y'], name: 'wrecked bow debris' });
      k.limb([-1.10, 1.00, 3.60], [-1.35, 1.48, 4.10], 0.022, 'rust', { lod: 0, seg: 5, name: 'bent pulpit' });
    }
  }

  k.point('helm', [0.30, whY + 0.95, 0.65], [0, 0, 1]);
  k.point('deck', [0, 0.91, -3.50], [0, 0, 1]);
  k.point('enter_side', [1.72, 0.91, -2.95], [1, 0, 0]);
  k.point('bow', [0, 1.32, 6.05], [0, 0, 1]);
  k.point('stern', [0, 0.91, -5.95], [0, 0, -1]);
}
