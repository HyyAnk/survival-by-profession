// Ground vehicle (kit v2, docs/item-models.md): Bus family (city, coach, minibus, school).
// Frame: ground vehicle — y = 0 at tyre bottoms, centred on X and Z, nose faces +Z, +X = curb/right side (passenger doors), -X = driver side.
export const meta = {
  id: 'bus',
  kit: 2,
  group: 'vehicle_large',
  title: 'Bus family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['city', 'coach', 'minibus', 'school'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt', 'abandoned', 'overturned'] },
    seats: { bool: true },
    lights_on: { bool: true },
  },
  defaults: { variant: 'city', state: 'clean', seats: true, lights_on: false, seed: 1 },
  anchors: [
    'seat_driver', 'enter_front', 'enter_mid', 'aisle_front', 'aisle_back',
    'light_head_l', 'light_head_r', 'light_tail_l', 'light_tail_r',
  ],
  samples: [
    { name: 'city transit, clean', variant: 'city', state: 'clean', seats: true, lights_on: true, seed: 1 },
    { name: 'touring coach, clean', variant: 'coach', state: 'clean', seats: true, lights_on: true, seed: 2 },
    { name: 'shuttle minibus, clean', variant: 'minibus', state: 'clean', seats: true, lights_on: true, seed: 3 },
    { name: 'school bus, clean', variant: 'school', state: 'clean', seats: true, lights_on: true, seed: 4 },
    { name: 'city bus, overturned', variant: 'city', state: 'overturned', seats: true, seed: 1 },
  ],
};

const SPECS = {
  city: {
    W: 2.55, H: 3.10, L: 12.00,
    rWheel: 0.48, tireW: 0.27, dualRear: true,
    ySkirt: 0.26, yFloor: 0.36, yBelt: 1.08, yWinTop: 2.50, yRoof: 2.92,
    zNose: 5.96, zCabF: 5.92, zWindTop: 5.66, zRear: -5.96,
    zAxleF: 3.25, zAxleR: -2.95,
    zDoorF1: 5.60, zDoorF2: 4.48,
    zDoorM1: 0.70, zDoorM2: -0.46,
    noseHood: false, highFloor: false,
  },
  coach: {
    W: 2.55, H: 3.50, L: 12.50,
    rWheel: 0.50, tireW: 0.28, dualRear: true,
    ySkirt: 0.34, yFloor: 1.24, yBelt: 1.72, yWinTop: 3.04, yRoof: 3.34,
    zNose: 6.20, zCabF: 6.14, zWindTop: 5.54, zRear: -6.20,
    zAxleF: 3.45, zAxleR: -3.15,
    zDoorF1: 5.76, zDoorF2: 4.82,
    zDoorM1: -0.35, zDoorM2: -1.18,
    noseHood: false, highFloor: true,
  },
  minibus: {
    W: 2.00, H: 2.60, L: 6.50,
    rWheel: 0.38, tireW: 0.25, dualRear: false,
    ySkirt: 0.32, yFloor: 0.44, yBelt: 1.12, yWinTop: 2.18, yRoof: 2.44,
    zNose: 3.20, zCabF: 2.38, zWindTop: 1.92, zRear: -3.20,
    zAxleF: 2.25, zAxleR: -1.70,
    zDoorF1: 1.62, zDoorF2: 0.84,
    zDoorM1: -2.28, zDoorM2: -3.02,
    noseHood: true, highFloor: false,
  },
  school: {
    W: 2.45, H: 3.00, L: 11.00,
    rWheel: 0.46, tireW: 0.26, dualRear: true,
    ySkirt: 0.46, yFloor: 0.66, yBelt: 1.38, yWinTop: 2.42, yRoof: 2.94,
    zNose: 5.45, zCabF: 4.04, zWindTop: 3.84, zRear: -5.45,
    zAxleF: 4.62, zAxleR: -2.75,
    zDoorF1: 3.92, zDoorF2: 3.12,
    zDoorM1: -3.65, zDoorM2: -4.45,
    noseHood: true, highFloor: false,
  },
};

export function build(rawK, p) {
  const v = SPECS[p.variant] ? p.variant : 'city';
  const S = SPECS[v];
  const st = p.state || 'clean';
  const burnt = st === 'burnt';
  const wrecked = st === 'wrecked';
  const dirty = st === 'dirty';
  const abandoned = st === 'abandoned';
  const overturned = st === 'overturned';
  const seg = [12, 8, 5][rawK.lod];

  // Seeded paint choices before any LOD branch or overturned wrapper
  const cityPaint = rawK.pick(['car_2', 'car_1', 'car_6', 'car_3', 'car_9', 'car_10'], 'city paint');
  const cityAccent = rawK.pick(['car_3', 'accent', 'car_5', 'car_2'], 'city stripe');
  const coachPaint = rawK.pick(['plastic_white', 'car_3', 'car_11', 'car_2', 'car_8', 'car_10'], 'coach paint');
  const coachAccent = rawK.pick(['accent', 'car_1', 'car_2', 'car_5'], 'coach stripe');
  const miniPaint = rawK.pick(['plastic_white', 'car_3', 'car_7', 'car_2', 'car_5'], 'minibus paint');
  const miniAccent = rawK.pick(['car_2', 'car_1', 'plastic_orange', 'car_6'], 'minibus stripe');

  const cleanPaint = v === 'school' ? 'plastic_yellow' : v === 'coach' ? coachPaint : v === 'minibus' ? miniPaint : cityPaint;
  const cleanStripe = v === 'school' ? 'gun_black' : v === 'coach' ? coachAccent : v === 'minibus' ? miniAccent : cityAccent;

  const paint = burnt ? 'soot' : cleanPaint;
  const stripeMat = burnt ? 'soot' : cleanStripe;
  const trim = burnt ? 'soot' : 'metal_dark';
  const chassisMat = burnt ? 'soot' : 'gun_black';
  const glassMat = burnt ? null : (dirty || abandoned) ? 'glass_dark' : 'glass_clear';
  const lightsOn = !!p.lights_on && !burnt && !wrecked && !abandoned && !overturned;
  const headMat = burnt ? 'soot' : lightsOn ? 'lamp_glow' : 'lens';
  const tailMat = burnt ? 'soot' : lightsOn ? 'tail' : 'plastic_red';
  const bumperMat = burnt ? 'soot' : v === 'coach' ? paint : 'gun_black';
  const seatMat = burnt ? 'soot' : v === 'school' ? 'tan' : v === 'coach' ? 'car_2' : v === 'minibus' ? 'gun_black' : 'plastic_blue';

  const dropY = burnt ? -0.16 : 0;
  const flatFL = wrecked || abandoned;

  // Wrap kit in 90-degree Z roll adapter when overturned (bus rests cleanly on its -X side at y = 0)
  const k = overturned ? makeOverturnedKit(rawK, S.W, S.H) : rawK;

  const c = {
    v, S, st, burnt, wrecked, dirty, abandoned, overturned, seg,
    paint, stripeMat, trim, chassisMat, glassMat, headMat, tailMat, bumperMat, seatMat,
    dropY, flatFL, lightsOn,
    showSeats: p.seats !== false,
  };

  buildChassisAndFloor(k, c);
  buildBodyShell(k, c);
  buildFrontAndNose(k, c);
  buildRoofAndPods(k, c);
  buildFoldingDoors(k, c);
  buildInteriorAndSeats(k, c);
  buildWheelsAndSteer(k, c);
  buildStateDress(k, c);
  emitAnchors(k, c);
}

// Roll adapter: rotates upright bus 90 deg onto its -X driver side (-X -> y = 0, +X curb doors -> +Y top, +Y roof -> -X)
function makeOverturnedKit(k, W, H) {
  const Hmid = H / 2;
  const Wmid = W / 2 + 0.035;
  const pt = ([x, y, z]) => [Hmid - y, x + Wmid, z];
  const vec = ([x, y, z]) => [-y, x, z];
  const FACE_MAP = { '+x': '+y', '-x': '-y', '+y': '-x', '-y': '+x', '+z': '+z', '-z': '-z' };
  const mapFaces = (arr) => (arr ? arr.map((f) => FACE_MAP[f] || f) : arr);

  return {
    lod: k.lod,
    seed: k.seed,
    rng: k.rng,
    int: k.int,
    pick: k.pick,
    chance: k.chance,
    ground: k.ground,
    box(at, size, mat, o = {}) {
      const [cx, by, cz] = at;
      const [w, h, d] = size;
      const nx = Hmid - (by + h / 2);
      const ny = cx - w / 2 + Wmid;
      const nz = cz;
      const opts = { ...o, rotY: 0 };
      if (o.skip) opts.skip = mapFaces(o.skip);
      if (o.faces) opts.faces = mapFaces(o.faces);
      return k.box([nx, ny, nz], [h, w, d], mat, opts);
    },
    profile(at, pts, width, mat, o = {}) {
      // All bus profiles use rotY: -90 where pts are [z, y] extruded along X centered at at[0]
      const yBottom = at[0] - width / 2 + Wmid;
      const polyPts = pts.map(([pz, py]) => [Hmid - py, pz]);
      const opts = { ...o, rotY: 0 };
      delete opts.faces;
      return k.poly(polyPts, yBottom, width, mat, opts);
    },
    poly(pts, y, h, mat, o = {}) {
      // Fallback for any upright plan poly
      const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      return this.box([(x0 + x1) / 2, y, (z0 + z1) / 2], [x1 - x0, h, z1 - z0], mat, o);
    },
    limb(a, b, r, mat, o = {}) {
      return k.limb(pt(a), pt(b), r, mat, o);
    },
    ball(c, r, mat, o = {}) {
      const sq = o.squash || [1, 1, 1];
      return k.ball(pt(c), r, mat, { ...o, squash: [sq[1], sq[0], sq[2]] });
    },
    cyl(at, r, h, mat, o = {}) {
      return k.limb(pt(at), pt([at[0], at[1] + h, at[2]]), r, mat, { ...o, rEnd: o.rTop ?? r });
    },
    joint(name, spec, fn) {
      const s = { ...spec };
      if (s.pivot) s.pivot = pt(s.pivot);
      if (s.axis) s.axis = vec(s.axis);
      return k.joint(name, s, fn);
    },
    point(name, pos, dir = [0, 0, 1], extra = {}) {
      const ex = { ...extra };
      if (ex.up) ex.up = vec(ex.up);
      return k.point(name, pt(pos), vec(dir), ex);
    },
    grip(name, pos, axis, palm, extra = {}) {
      return k.grip(name, pt(pos), vec(axis), vec(palm), extra);
    },
    anchor(name, pos, facing = 0, extra = {}) {
      return k.anchor(name, pt(pos), facing, extra);
    },
  };
}

// Helper: split box into outer LOD2 faces + remaining LOD1 faces (keeps LOD2 silhouette complete under 300 tris)
function wallBox(k, at, size, mat, lod2Faces, lod1Faces, name) {
  k.box(at, size, mat, { lod: 2, faces: lod2Faces, name });
  k.box(at, size, mat, { lod: 1, faces: lod1Faces });
}

// 1. Chassis rails, cabin floorpan, undercarriage axles, exhaust & bumpers
function buildChassisAndFloor(k, c) {
  const { v, S, burnt, chassisMat, bumperMat, dropY } = c;
  const yFloor = S.yFloor + dropY;
  const yPanBot = Math.max(0.18, S.ySkirt + dropY);
  const floorLen = (S.noseHood ? S.zCabF : S.zNose) - S.zRear - 0.16;
  const floorZ = ((S.noseHood ? S.zCabF : S.zNose) + S.zRear) / 2;
  const floorW = S.W - 0.24;

  // LOD2 floorpan silhouette (also forms cabin floor; top at yFloor)
  k.box([0, yPanBot, floorZ], [floorW, yFloor - yPanBot, floorLen], chassisMat, {
    lod: 2,
    faces: ['+y', '-y'],
    name: 'chassis floorpan',
  });

  // Undercarriage frame rails & inner wheelhouse tubs (lod 1)
  for (const sx of [-1, 1]) {
    k.box([sx * (floorW * 0.30), Math.max(0.16, yPanBot - 0.06), floorZ], [0.12, 0.08, floorLen - 0.4], chassisMat, { lod: 1 });
    // Front & rear dark inner wheelhouse liners so arches never look hollow
    for (const [az, rA] of [[S.zAxleF, S.rWheel + 0.10], [S.zAxleR, S.rWheel + 0.12]]) {
      const whTop = Math.max(yFloor + 0.02, S.rWheel * 2 + 0.12 + dropY);
      const whBot = Math.max(0.24, yPanBot) + 0.02;
      k.box([sx * (S.W / 2 - 0.24), whBot, az], [0.28, whTop - whBot, rA * 1.9], chassisMat, { lod: 1, skip: ['-y'] });
    }
  }

  // Close-up undercarriage axles, differentials, driveshaft & fuel tank (lod 0)
  if (k.lod === 0) {
    for (const az of [S.zAxleF, S.zAxleR]) {
      const yr = S.rWheel + dropY;
      k.limb([-S.W / 2 + 0.28, yr, az], [S.W / 2 - 0.28, yr, az], 0.06, chassisMat, { lod: 0, seg: 6 });
      k.ball([0, yr, az], 0.12, chassisMat, { lod: 0, squash: [1.1, 1, 1.2] });
    }
    k.limb([0, S.rWheel + dropY, S.zAxleR], [0, S.rWheel + 0.04 + dropY, S.zAxleF - 0.5], 0.045, chassisMat, { lod: 0, seg: 6 });
    // Underbody diesel fuel tank (visible on -X or in overturned state!)
    k.box([-floorW * 0.38, Math.max(0.19, yPanBot - 0.03), (S.zAxleF + S.zAxleR) / 2], [0.32, 0.20, 1.10], burnt ? 'soot' : 'metal_dark', { lod: 0 });
  }

  // Exhaust tailpipe exiting rear left (-X)
  const exX = -S.W / 2 + 0.38, exY = Math.max(0.16, yPanBot - 0.02), exZ = S.zRear + 0.02;
  k.limb([exX + 0.18, exY + 0.08, S.zAxleR - 0.35], [exX, exY, exZ], 0.042, burnt ? 'soot' : 'metal', { lod: 1, seg: c.seg, name: 'exhaust' });

  // Front bumper: skewed in wrecked state; rear bumper at zRear
  const bumpY = Math.max(0.20, S.ySkirt - 0.02 + dropY);
  const bumpH = v === 'school' ? 0.24 : 0.20;
  k.box([0, bumpY, S.zNose + 0.01], [S.W - 0.08, bumpH, 0.14], bumperMat, { lod: 1, rotY: c.wrecked ? 6 : 0, name: 'front bumper' });
  k.box([0, bumpY, S.zRear - 0.01], [S.W - 0.08, bumpH, 0.14], bumperMat, { lod: 1, name: 'rear bumper' });
}

// 2. Side walls (segmented around wheel wells & curb doors), window glass & pillars, rear wall
function buildBodyShell(k, c) {
  const { v, S, paint, stripeMat, trim, chassisMat, glassMat, tailMat, burnt, overturned, dropY } = c;
  const wallT = 0.09;
  const yBot = Math.max(0.24, S.ySkirt + dropY);
  const yFloor = S.yFloor + dropY;
  const yBelt = S.yBelt + dropY;
  const yWinTop = S.yWinTop + dropY;
  const yWallTop = S.yRoof + dropY - 0.08; // roof slab starts at yWallTop (zero overlap)
  const rArchF = S.rWheel + 0.11;
  const rArchR = S.rWheel + 0.13;
  const zBodyStart = S.noseHood ? S.zCabF : S.zCabF - 0.02;
  const xL = -(S.W / 2 - wallT / 2);
  const xR = S.W / 2 - wallT / 2;

  // Helper: draw a lower skirt segment (below beltline) spanning zA..zB using wallBox so LOD2 stays solid and under 300 tris
  const lowerSeg = (sx, zA, zB, lodLevel, name) => {
    const len = zA - zB;
    if (len < 0.06) return;
    const zMid = (zA + zB) / 2;
    const xPos = sx * (S.W / 2 - wallT / 2);
    const outF = sx < 0 ? '-x' : '+x';
    const inF = sx < 0 ? '+x' : '-x';
    if (lodLevel === 2) {
      wallBox(k, [xPos, yBot, zMid], [wallT, yBelt - yBot, len], paint, [outF, '+y'], [inF, '+z', '-z'], name);
    } else {
      k.box([xPos, yBot, zMid], [wallT, yBelt - yBot, len], paint, { lod: lodLevel, name });
    }
  };

  // Helper: wheel arch brow & upper spandrel from arch top up to beltline
  const wheelArch = (sx, az, rArch) => {
    const xF = sx * (S.W / 2 - wallT / 2);
    const yAx = S.rWheel + dropY;
    const yArchTop = yAx + rArch;
    const outF = sx < 0 ? '-x' : '+x';
    const inF = sx < 0 ? '+x' : '-x';
    // Spandrel above wheel arch to beltline (lod 2 outer face so LOD2 has zero gap over wheels!)
    if (yBelt - yArchTop > 0.04) {
      wallBox(k, [xF, yArchTop, az], [wallT, yBelt - yArchTop, rArch * 1.98], paint, [outF], [inF, '+y', '-y', '+z', '-z'], 'arch spandrel');
    }
    // Smooth curved rubber/body arch trim (lod 1)
    const archMat = burnt ? 'soot' : v === 'coach' ? paint : 'gun_black';
    const aPts = [];
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI - (i / 6) * Math.PI;
      aPts.push([az + Math.cos(a) * rArch, yAx + Math.sin(a) * rArch]);
    }
    aPts.push([az + rArch + 0.02, Math.min(yBelt - 0.02, yArchTop + 0.08)]);
    aPts.push([az - rArch - 0.02, Math.min(yBelt - 0.02, yArchTop + 0.08)]);
    k.profile([sx * (S.W / 2 - 0.03), 0, 0], aPts, 0.06, archMat, { lod: 1, rotY: -90, name: 'wheel arch brow' });
  };

  // --- LEFT (-X) DRIVER SIDE LOWER BODY ---
  // Continuous lower side skirt split around rear wheel (and front wheel unless school/minibus where front wheel is under hood)
  const zArchF_F = S.zAxleF + rArchF, zArchF_R = S.zAxleF - rArchF;
  const zArchR_F = S.zAxleR + rArchR, zArchR_R = S.zAxleR - rArchR;

  if (S.noseHood) {
    // Minibus has front wheel under cab hood (zArchF_R = 1.76); School has front wheel well under front fenders ahead of zCabF
    const zStartSide = v === 'minibus' ? zArchF_R : zBodyStart;
    lowerSeg(-1, zStartSide, zArchR_F, 2, 'left lower body');
    lowerSeg(-1, zArchR_R, S.zRear + 0.08, 2, 'left rear lower');
    wheelArch(-1, S.zAxleR, rArchR);
  } else {
    // City / Coach: cab-over body covers front wheel well too
    lowerSeg(-1, zBodyStart, zArchF_F, 2, 'left front corner');
    lowerSeg(-1, zArchF_R, zArchR_F, 2, 'left mid lower');
    lowerSeg(-1, zArchR_R, S.zRear + 0.08, 2, 'left rear lower');
    wheelArch(-1, S.zAxleF, rArchF);
    wheelArch(-1, S.zAxleR, rArchR);
  }

  // --- RIGHT (+X) CURB SIDE LOWER BODY (leaves real gaps for door_front & door_mid!) ---
  // Zone ahead of door_front (city/coach only)
  if (!S.noseHood && zBodyStart - S.zDoorF1 > 0.08) {
    lowerSeg(1, zBodyStart, S.zDoorF1, 2, 'right front corner');
  }
  // Between door_front and front axle (city/coach) OR behind door_front to rear axle
  if (S.noseHood) {
    const zStartRight = v === 'minibus' ? zArchF_R : zBodyStart;
    if (zStartRight - S.zDoorF1 > 0.06) lowerSeg(1, zStartRight, S.zDoorF1, 2, 'right post');
    lowerSeg(1, S.zDoorF2, zArchR_F, 2, 'right mid lower');
    // Behind rear wheel to door_mid, and behind door_mid
    if (zArchR_R - S.zDoorM1 > 0.06) lowerSeg(1, zArchR_R, S.zDoorM1, 2, 'right rear pre-door');
    if (S.zDoorM2 - (S.zRear + 0.08) > 0.06) lowerSeg(1, S.zDoorM2, S.zRear + 0.08, 2, 'right rear corner');
  } else {
    // City / Coach: door_front is ahead of front axle; door_mid is between axles
    if (S.zDoorF2 - zArchF_F > 0.06) lowerSeg(1, S.zDoorF2, zArchF_F, 2, 'right pre-axle');
    lowerSeg(1, zArchF_R, S.zDoorM1, 2, 'right mid-front lower');
    lowerSeg(1, S.zDoorM2, zArchR_F, 2, 'right mid-rear lower');
    lowerSeg(1, zArchR_R, S.zRear + 0.08, 2, 'right rear lower');
    wheelArch(1, S.zAxleF, rArchF);
  }
  wheelArch(1, S.zAxleR, rArchR);
  if (v === 'minibus') {
    wheelArch(-1, S.zAxleF, rArchF);
    wheelArch(1, S.zAxleF, rArchF);
  }

  // Entry stepwells inside door_front and door_mid (lod 1) so open doors show real steps
  for (const [dz1, dz2] of [[S.zDoorF1, S.zDoorF2], [S.zDoorM1, S.zDoorM2]]) {
    const dLen = dz1 - dz2;
    const dZ = (dz1 + dz2) / 2;
    if (S.highFloor) {
      // Coach deep stair steps
      for (let st = 0; st < 3; st++) {
        const sy = yBot + 0.04 + st * 0.28;
        k.box([S.W / 2 - 0.28 - st * 0.12, sy, dZ], [0.28, 0.04, dLen - 0.06], chassisMat, { lod: 1 });
      }
    } else {
      k.box([S.W / 2 - 0.22, Math.max(0.22, yFloor - 0.055), dZ], [0.36, 0.04, dLen - 0.04], chassisMat, { lod: 1, skip: ['-y'] });
    }
  }

  // --- SIDE GLASS BANDS (lod 2, clear glass_clear so interior seats are visible!) & UPPER HEADERS ---
  const winH = yWinTop - yBelt;
  const headerH = yWallTop - yWinTop;
  const xGlassL = -(S.W / 2 - 0.045);
  const xGlassR = S.W / 2 - 0.045;

  // Left (-X) continuous upper header + clear side window glass (lod 2 outer face)
  const leftWinLen = zBodyStart - (S.zRear + 0.14);
  const leftWinZ = (zBodyStart + S.zRear + 0.14) / 2;
  const leftGlassStart = v === 'minibus' ? S.zDoorF1 - 0.04 : zBodyStart - 0.04;
  const leftGlassEnd = S.zRear + 0.14;
  wallBox(k, [xL, yWinTop, leftWinZ], [wallT, headerH, leftWinLen], paint, ['-x', '+y'], ['+x', '-y', '+z', '-z'], 'left window header');
  if (!burnt && glassMat) {
    wallBox(k, [xGlassL, yBelt + 0.01, (leftGlassStart + leftGlassEnd) / 2], [0.024, winH - 0.02, leftGlassStart - leftGlassEnd], glassMat, ['-x'], ['+x', '+y', '-y', '+z', '-z'], 'left side glass');
  }

  // Right (+X) upper header + side window glass segments between doors (lod 2 outer face)
  wallBox(k, [xR, yWinTop, leftWinZ], [wallT, headerH, leftWinLen], paint, ['+x', '+y'], ['-x', '-y', '+z', '-z'], 'right window header');
  const rGlassSpans = [
    [S.zDoorF2 - 0.03, S.zDoorM1 + 0.03],
    [S.zDoorM2 - 0.03, S.zRear + 0.14],
  ];
  if (!burnt && glassMat) {
    for (const [za, zb] of rGlassSpans) {
      if (za - zb > 0.12) {
        wallBox(k, [xGlassR, yBelt + 0.01, (za + zb) / 2], [0.024, winH - 0.02, za - zb], glassMat, ['+x'], ['-x', '+y', '-y', '+z', '-z'], 'right side glass');
      }
    }
  }

  // Side window pillars & frame dividers (lod 1 — proud of glass by >16 mm so zero z-fighting!)
  const pillarMat = burnt ? 'soot' : v === 'school' ? paint : 'gun_black';
  const nBays = v === 'minibus' ? 4 : v === 'school' ? 9 : 8;
  const zPStart = S.zDoorF2 - 0.04;
  const zPEnd = S.zRear + 0.16;
  for (let i = 0; i <= nBays; i++) {
    const zp = zPStart - (i / nBays) * (zPStart - zPEnd);
    // Left (-X) pillar every bay
    k.box([xL, yBelt, zp], [0.075, winH, 0.07], pillarMat, { lod: 1 });
    // Right (+X) pillar except near door_front / door_mid jambs
    const nearDoorF = Math.abs(zp - S.zDoorF2) < 0.12;
    const nearDoorM = zp < S.zDoorM1 + 0.12 && zp > S.zDoorM2 - 0.12;
    if (!nearDoorF && !nearDoorM) {
      k.box([xR, yBelt, zp], [0.075, winH, 0.07], pillarMat, { lod: 1 });
    }
  }
  // Extra corner A-pillars / front post ahead of door_front
  k.box([xL, yBelt, zBodyStart - 0.04], [0.08, winH, 0.09], paint, { lod: 1 });
  if (zBodyStart - S.zDoorF1 > 0.14) {
    k.box([xR, yBelt, zBodyStart - 0.04], [0.08, winH, 0.09], paint, { lod: 1 });
  }
  // Door jamb pillars framing door_front & door_mid on +X
  for (const zp of [S.zDoorF1 + 0.03, S.zDoorF2 - 0.03, S.zDoorM1 + 0.03, S.zDoorM2 - 0.03]) {
    k.box([xR, yBelt, zp], [0.085, winH, 0.06], pillarMat, { lod: 1 });
  }

  // Horizontal window mid-bars / rub rails / coach luggage bays / school stop-arm (lod 1 / lod 0)
  for (const sx of [-1, 1]) {
    const xOut = sx * (S.W / 2 + 0.004);
    if (v === 'school') {
      // Iconic 3 black rub rails along school bus sides (proud by 16 mm, zero overlap with doors)
      for (const ry of [yBot + 0.12, yBot + 0.46, yBelt - 0.06]) {
        if (sx < 0) {
          k.box([xOut, ry, (zBodyStart + S.zRear + 0.12) / 2], [0.024, 0.055, zBodyStart - S.zRear - 0.20], stripeMat, { lod: 1, name: 'rub rail' });
        } else {
          k.box([xOut, ry, (S.zDoorF2 - 0.04 + S.zDoorM1 + 0.04) / 2], [0.024, 0.055, S.zDoorF2 - S.zDoorM1 - 0.08], stripeMat, { lod: 1 });
        }
      }
      // Horizontal window transom bar across school bus windows (lod 0, recessed 14 mm inside outer pillar face)
      if (k.lod === 0) {
        if (sx < 0) k.box([sx * (S.W / 2 - 0.032), yBelt + winH * 0.56, leftWinZ], [0.022, 0.035, leftWinLen - 0.16], 'metal_dark', { lod: 0 });
        else k.box([sx * (S.W / 2 - 0.032), yBelt + winH * 0.56, (S.zDoorF2 + S.zDoorM1) / 2], [0.022, 0.035, S.zDoorF2 - S.zDoorM1 - 0.16], 'metal_dark', { lod: 0 });
      }
    } else {
      // Single solid-colour livery accent stripe below beltline (NO text/numbers!)
      if (sx < 0) {
        k.box([xOut, yBelt - 0.18, (zBodyStart + S.zRear + 0.12) / 2], [0.018, 0.12, zBodyStart - S.zRear - 0.24], stripeMat, { lod: 1, name: 'side stripe' });
      } else {
        k.box([xOut, yBelt - 0.18, (S.zDoorF2 - 0.06 + S.zDoorM1 + 0.06) / 2], [0.018, 0.12, S.zDoorF2 - S.zDoorM1 - 0.12], stripeMat, { lod: 1 });
      }
    }

    // Coach underfloor luggage bay doors & handles between axles (lod 1 / lod 0)
    if (v === 'coach') {
      const bayZ0 = zArchF_R - 0.12;
      const bayZ1 = zArchR_F + 0.12;
      const nBaysLug = 3;
      const baySpan = (bayZ0 - bayZ1) / nBaysLug;
      for (let b = 0; b < nBaysLug; b++) {
        const bzA = bayZ0 - b * baySpan - 0.04;
        const bzB = bayZ0 - (b + 1) * baySpan + 0.04;
        if (sx > 0 && bzB < S.zDoorM1 && bzA > S.zDoorM2) continue; // skip under mid door
        k.box([sx * (S.W / 2 + 0.008), yBot + 0.06, (bzA + bzB) / 2], [0.024, yFloor - yBot - 0.12, bzA - bzB], paint, { lod: 1, name: 'luggage bay door' });
        if (k.lod === 0) {
          k.box([sx * (S.W / 2 + 0.022), yBot + 0.16, (bzA + bzB) / 2], [0.016, 0.032, 0.16], trim, { lod: 0 });
        }
      }
    }
  }

  // School bus octagonal stop-arm sign folded on left (-X) side (omitted if overturned so ground side stays flat at y=0)
  if (v === 'school' && !overturned && k.lod <= 1) {
    const xArm = -S.W / 2 - 0.016;
    k.limb([xArm, yBelt + 0.08, zBodyStart - 0.46], [xArm - 0.028, yBelt + 0.08, zBodyStart - 0.46], 0.19, burnt ? 'soot' : 'plastic_red', { lod: 1, seg: 8, name: 'stop arm' });
    if (k.lod === 0) {
      k.box([xArm - 0.008, yBelt + 0.02, zBodyStart - 0.24], [0.024, 0.12, 0.06], trim, { lod: 0 });
    }
  }

  // --- REAR (-Z) WALL, ENGINE LOUVERS, REAR WINDOW & TAILLIGHTS ---
  const rearW = S.W - 0.18;
  if (v === 'school') {
    const doorGapW = 0.96, xDoorEdge = doorGapW / 2;
    const flankW = (rearW - doorGapW) / 2;
    // Left & right rear lower walls framing the center emergency doorway (keeps LOD2 solid around door_rear)
    for (const sx of [-1, 1]) {
      const fx = sx * (xDoorEdge + flankW / 2);
      wallBox(k, [fx, yBot, S.zRear + 0.04], [flankW, yBelt - yBot, 0.08], paint, ['-z'], ['+z', '+x', '-x', '+y', '-y'], 'rear lower flank');
      // Corner post + inner door jamb framing flanking rear window
      k.box([sx * (xDoorEdge + 0.03), yBelt, S.zRear + 0.04], [0.06, yWallTop - 0.18 - yBelt, 0.08], paint, { lod: 1 });
      k.box([sx * (S.W / 2 - 0.21), yBelt, S.zRear + 0.04], [0.24, yWallTop - 0.18 - yBelt, 0.08], paint, { lod: 1 });
      if (!burnt && glassMat) {
        k.box([sx * (xDoorEdge + 0.235), yBelt + 0.08, S.zRear + 0.04], [0.34, winH - 0.24, 0.03], glassMat, { lod: 1, name: 'rear corner window' });
      }
    }
    // Threshold sill under door_rear
    if (yFloor - yBot > 0.02) {
      wallBox(k, [0, yBot, S.zRear + 0.04], [doorGapW, yFloor - yBot, 0.08], paint, ['-z', '+y'], ['+z', '+x', '-x', '-y'], 'rear door sill');
    }
    wallBox(k, [0, yWallTop - 0.18, S.zRear + 0.04], [rearW, 0.18, 0.08], paint, ['-z', '+y'], ['+z', '+x', '-x', '-y'], 'rear header');
    for (const [fx, fMat] of [[-0.86, 'light_red'], [-0.62, 'light_amber'], [0.62, 'light_amber'], [0.86, 'light_red']]) {
      k.limb([fx, yWallTop - 0.08, S.zRear + 0.01], [fx, yWallTop - 0.08, S.zRear - 0.025], 0.075, burnt ? 'soot' : fMat, { lod: 1, seg: c.seg });
    }
  } else {
    wallBox(k, [0, yBot, S.zRear + 0.04], [rearW, yBelt - yBot, 0.08], paint, ['-z'], ['+z', '+x', '-x', '+y', '-y'], 'rear lower wall');
    // Rear corner pillars & top header (stop pillars cleanly under rear header)
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 - 0.13), yBelt, S.zRear + 0.04], [0.22, yWallTop - 0.18 - yBelt, 0.08], paint, { lod: 1 });
    }
    wallBox(k, [0, yWallTop - 0.18, S.zRear + 0.04], [rearW, 0.18, 0.08], paint, ['-z', '+y'], ['+z', '+x', '-x', '-y'], 'rear header');

    // Rear window glass (clear on minibus/city, smaller/dark on coach)
    if (!burnt && glassMat) {
      const rwW = v === 'coach' ? rearW * 0.56 : rearW - 0.36;
      const rwH = v === 'coach' ? 0.55 : winH - 0.24;
      k.box([0, yBelt + 0.08, S.zRear + 0.04], [rwW, rwH, 0.03], glassMat, { lod: 1, name: 'rear window' });
    }
  }
  // City/coach rear engine grille louvers (lod 0)
  if ((v === 'city' || v === 'coach') && k.lod === 0) {
    for (let i = 0; i < 4; i++) {
      k.box([0, yBot + 0.14 + i * 0.14, S.zRear - 0.006], [rearW - 0.56, 0.04, 0.02], burnt ? 'soot' : 'gun_black', { lod: 0 });
    }
  }
  // Taillights (lod 1)
  for (const sx of [-1, 1]) {
    const xTL = sx * (S.W / 2 - 0.20);
    const yTL = yBot + 0.24;
    k.box([xTL, yTL, S.zRear - 0.015], [0.22, 0.32, 0.04], tailMat, { lod: 1, name: 'taillight' });
    if (k.lod === 0 && !burnt) {
      k.box([xTL, yTL + 0.22, S.zRear - 0.036], [0.16, 0.08, 0.016], 'light_amber', { lod: 0 });
    }
  }
}

// 3. Front mask, engine hood (for minibus & school), windshield, headlights, grille & wing mirrors
function buildFrontAndNose(k, c) {
  const { v, S, paint, trim, glassMat, headMat, burnt, wrecked, overturned, dropY } = c;
  const yBot = Math.max(0.24, S.ySkirt + dropY);
  const yBelt = S.yBelt + dropY;
  const yWinTop = S.yWinTop + dropY;
  const yWallTop = S.yRoof + dropY - 0.08;
  const maskW = S.W - 0.18;

  if (S.noseHood) {
    // --- CONVENTIONAL HOOD BUSES: school & minibus ---
    const hoodW = v === 'school' ? 1.50 : S.W - 0.24;
    const yHoodF = yBelt - (v === 'school' ? 0.14 : 0.24);
    const yHoodB = yBelt - (v === 'school' ? 0.02 : 0.08);
    // Hood core & sloped top (lod 2)
    k.profile([0, 0, 0], [
      [S.zCabF - 0.02, yBot],
      [S.zNose - 0.04, yBot + 0.04],
      [S.zNose - 0.06, yHoodF],
      [S.zCabF - 0.02, yHoodB],
    ], hoodW, paint, { lod: 2, rotY: -90, name: 'engine hood' });

    // Front fenders flanking engine hood over front wheels (lod 1)
    if (v === 'school') {
      const fW = (S.W - hoodW) / 2 - 0.04;
      for (const sx of [-1, 1]) {
        const fx = sx * (hoodW / 2 + fW / 2 + 0.01);
        k.profile([fx, 0, 0], [
          [S.zCabF - 0.02, S.rWheel + 0.12 + dropY],
          [S.zNose - 0.12, S.rWheel + 0.10 + dropY],
          [S.zNose - 0.18, yHoodF - 0.08],
          [S.zCabF - 0.02, yHoodB - 0.10],
        ], fW, paint, { lod: 1, rotY: -90, name: 'school front fender' });
      }
    } else {
      // Minibus cab doors (-X driver door, +X lower cab step fender) & front wheel arches
      for (const sx of [-1, 1]) {
        const xF = sx * (S.W / 2 - 0.05);
        k.box([xF, yBot, S.zAxleF + 0.68], [0.075, yHoodF - yBot, 0.36], paint, { lod: 1 });
        // Minibus cab A-pillar
        k.limb([xF, yBelt, S.zCabF], [xF, yWallTop, S.zWindTop], 0.04, paint, { lod: 1, seg: 6 });
        if (sx < 0 && !burnt && glassMat) {
          // Driver cab window glass (-X)
          k.box([xF, yBelt - 0.04, (S.zCabF + S.zDoorF1) / 2], [0.024, yWinTop - yBelt, S.zCabF - S.zDoorF1 - 0.08], glassMat, { lod: 1, name: 'minibus driver window' });
        }
      }
    }

    // Front grille & headlights on nose (lod 1 / lod 0)
    const gW = hoodW - 0.32, gH = (yHoodF - yBot) * 0.54;
    k.box([0, yBot + 0.22, S.zNose - 0.04], [gW, gH, 0.05], burnt ? 'soot' : 'gun_black', { lod: 1, name: 'grille' });
    if (k.lod === 0) {
      for (let i = 0; i < 4; i++) {
        k.box([0, yBot + 0.25 + i * (gH / 4.2), S.zNose - 0.008], [gW - 0.08, 0.024, 0.022], burnt ? 'soot' : 'chrome', { lod: 0 });
      }
    }
    for (const sx of [-1, 1]) {
      const xHL = sx * (v === 'school' ? S.W / 2 - 0.28 : S.W / 2 - 0.26);
      const yHL = yBot + (v === 'school' ? 0.38 : 0.28);
      const hMat = wrecked && sx === -1 ? 'gun_black' : headMat;
      if (v === 'school') {
        k.limb([xHL, yHL, S.zNose - 0.16], [xHL, yHL, S.zNose - 0.08], 0.105, burnt ? 'soot' : 'gun_black', { lod: 1, seg: c.seg });
        k.limb([xHL, yHL, S.zNose - 0.08], [xHL, yHL, S.zNose - 0.06], 0.082, hMat, { lod: 1, seg: c.seg });
      } else {
        k.box([xHL, yHL, S.zNose - 0.03], [0.24, 0.16, 0.05], hMat, { lod: 1, name: 'headlight' });
      }
    }
  } else {
    // --- CAB-FORWARD FLAT FRONT: city & coach ---
    wallBox(k, [0, yBot, S.zNose - 0.04], [maskW, yBelt - yBot, 0.08], paint, ['+z'], ['-z', '+x', '-x', '+y', '-y'], 'front lower mask');
    const gW = maskW * 0.48;
    k.box([0, yBot + 0.18, S.zNose + 0.008], [gW, 0.22, 0.028], burnt ? 'soot' : 'gun_black', { lod: 1 });
    for (const sx of [-1, 1]) {
      const xHL = sx * (S.W / 2 - 0.30);
      const yHL = yBot + 0.22;
      const hMat = wrecked && sx === -1 ? 'gun_black' : headMat;
      k.box([xHL, yHL, S.zNose + 0.006], [0.30, 0.15, 0.035], hMat, { lod: 1, name: 'headlight' });
      if (k.lod === 0 && !burnt) {
        k.box([sx * (S.W / 2 - 0.12), yHL + 0.02, S.zNose + 0.005], [0.06, 0.12, 0.025], 'light_amber', { lod: 0 });
      }
    }
  }

  // --- WINDSHIELD, DESTINATION HEADER & A-PILLARS (all variants) ---
  // Front windshield glass (lod 2, clear glass_clear)
  if (!burnt) {
    const wsW = maskW - 0.08;
    if (wrecked) {
      k.profile([-wsW * 0.24, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.02],
        [S.zCabF + 0.02, yBelt - 0.02],
        [S.zWindTop + 0.02, yWinTop - 0.02],
        [S.zWindTop - 0.02, yWinTop - 0.02],
      ], wsW * 0.46, 'glass_dark', { lod: 2, rotY: -90, name: 'shattered windshield' });
    } else {
      k.profile([0, 0, 0], [
        [S.zCabF - 0.02, yBelt - 0.02],
        [S.zCabF + 0.02, yBelt - 0.02],
        [S.zWindTop + 0.02, yWinTop - 0.02],
        [S.zWindTop - 0.02, yWinTop - 0.02],
      ], wsW, glassMat, { lod: 2, rotY: -90, name: 'windshield' });
    }
  } else {
    k.limb([-maskW / 2 + 0.08, yBelt, S.zCabF], [-maskW / 2 + 0.08, yWinTop, S.zWindTop], 0.04, paint, { lod: 2, seg: 4 });
  }

  // Front A-pillars & center windshield mullion (lod 1)
  for (const sx of [-1, 1]) {
    k.limb([sx * (S.W / 2 - 0.06), yBelt, S.zCabF], [sx * (S.W / 2 - 0.06), yWallTop, S.zWindTop], 0.055, paint, { lod: 1, seg: 6 });
  }
  if (v === 'school' || v === 'city') {
    k.limb([0, yBelt, S.zCabF + 0.01], [0, yWinTop, S.zWindTop + 0.01], 0.026, 'gun_black', { lod: 1, seg: 5 });
  }

  // Front destination header band above windshield (NO text — solid dark/glow panel!)
  const headH = yWallTop - yWinTop;
  if (headH > 0.08) {
    wallBox(k, [0, yWinTop, S.zWindTop - 0.02], [maskW, headH, 0.08], paint, ['+z', '+y'], ['-z', '+x', '-x', '-y'], 'front header');
    if (v === 'city' || v === 'coach') {
      k.box([0, yWinTop + 0.05, S.zWindTop + 0.024], [maskW * 0.64, Math.max(0.14, headH - 0.12), 0.02], burnt ? 'soot' : c.lightsOn ? 'lamp_glow' : 'gun_black', { lod: 1 });
    } else if (v === 'school') {
      k.box([0, yWinTop + 0.08, S.zWindTop + 0.024], [maskW * 0.50, Math.max(0.14, headH - 0.16), 0.02], burnt ? 'soot' : 'gun_black', { lod: 1 });
      for (const [fx, fMat] of [[-0.86, 'light_red'], [-0.62, 'light_amber'], [0.62, 'light_amber'], [0.86, 'light_red']]) {
        k.limb([fx, yWinTop + headH * 0.52, S.zWindTop + 0.01], [fx, yWinTop + headH * 0.52, S.zWindTop + 0.045], 0.072, burnt ? 'soot' : fMat, { lod: 1, seg: c.seg });
      }
    }
  }

  // Large coach/transit wing mirrors on front corners (lod 1; omit -X mirror if overturned so ground contact is clean)
  for (const sx of [-1, 1]) {
    if (overturned && sx < 0) continue;
    const zMir = S.noseHood ? S.zCabF - 0.08 : S.zCabF + 0.10;
    const xArm0 = sx * (S.W / 2 - 0.02);
    const xMir = sx * (S.W / 2 + 0.14);
    const yMir = v === 'coach' ? yBelt + 0.25 : yWinTop - 0.25;
    k.limb([xArm0, yMir + 0.14, zMir - 0.06], [xMir, yMir + 0.12, zMir + 0.08], 0.02, trim, { lod: 1, seg: 5 });
    k.limb([xArm0, yMir - 0.14, zMir - 0.06], [xMir, yMir - 0.12, zMir + 0.08], 0.02, trim, { lod: 1, seg: 5 });
    k.box([xMir, yMir - 0.14, zMir + 0.08], [0.07, 0.28, 0.14], burnt ? 'soot' : 'gun_black', { lod: 1, name: 'wing mirror' });
  }

  // Windshield wipers (lod 0)
  if (k.lod === 0 && !burnt) {
    for (const wx of [-0.55, 0.22]) {
      k.limb([wx, yBelt + 0.02, S.zCabF + 0.02], [wx + 0.50, yBelt + 0.28, S.zCabF - 0.04], 0.015, 'gun_black', { lod: 0, seg: 4 });
    }
  }
}

// 4. Roof deck, crowned roof profile & HVAC AC pods / emergency hatches
function buildRoofAndPods(k, c) {
  const { v, S, paint, burnt, dropY } = c;
  const yWallTop = S.yRoof + dropY - 0.08;
  const yRoof = S.yRoof + dropY;
  const roofW = S.W - 0.10;
  const zRoofF = S.zWindTop;
  const zRoofR = S.zRear;
  const roofLen = zRoofF - zRoofR;
  const roofZ = (zRoofF + zRoofR) / 2;

  // Main structural roof slab (lod 2 top face)
  wallBox(k, [0, yWallTop, roofZ], [roofW, 0.08, roofLen], paint, ['+y'], ['+x', '-x', '+z', '-z'], 'bus roof');

  // Crowned rounded roof cap (lod 1)
  k.profile([0, 0, 0], [
    [zRoofR + 0.08, yRoof - 0.01],
    [zRoofF - 0.08, yRoof - 0.01],
    [zRoofF - 0.30, yRoof + (v === 'school' ? 0.06 : 0.04)],
    [zRoofR + 0.24, yRoof + (v === 'school' ? 0.06 : 0.04)],
  ], roofW - 0.22, paint, { lod: 1, rotY: -90, name: 'roof crown' });

  // Variant roof equipment (lod 2 for height silhouette)
  const podMat = burnt ? 'soot' : 'plastic_white';
  if (v === 'city') {
    k.box([0, yRoof, 0.40], [1.76, 0.18, 3.60], podMat, { lod: 2, skip: ['-y'], name: 'city roof AC pod' });
    if (k.lod === 0) {
      k.box([0, yRoof + 0.02, 0.40], [1.80, 0.10, 3.20], burnt ? 'soot' : 'metal_dark', { lod: 0 });
    }
  } else if (v === 'coach') {
    k.box([0, yRoof, 1.55], [1.84, 0.16, 2.70], podMat, { lod: 2, skip: ['-y'], name: 'coach front AC pod' });
    k.box([0, yRoof, -2.10], [1.84, 0.16, 2.50], podMat, { lod: 1, skip: ['-y'], name: 'coach rear AC pod' });
  } else if (v === 'minibus') {
    k.box([0, yRoof, -0.35], [1.26, 0.16, 1.45], podMat, { lod: 2, skip: ['-y'], name: 'minibus roof AC' });
  } else if (v === 'school') {
    for (const hz of [1.80, -1.90]) {
      k.box([0, yRoof + 0.02, hz], [0.68, 0.04, 0.68], podMat, { lod: 1, name: 'roof escape hatch' });
    }
  }
}

// 5. Curb-side (+X) folding doors: door_front & door_mid
function buildFoldingDoors(k, c) {
  const { v, S, paint, trim, glassMat, burnt, abandoned, wrecked, overturned, dropY } = c;
  const yBot = Math.max(0.24, S.ySkirt + dropY) + (S.highFloor ? 0.04 : 0.02);
  const yTop = S.yWinTop + dropY;
  const yBelt = S.yBelt + dropY;
  const xDoor = S.W / 2 - 0.045;

  const drawDoor = (name, z1, z2, restAngle) => {
    const dLen = z1 - z2 - 0.02;
    const dZ = (z1 + z2) / 2;
    const pivot = [S.W / 2 - 0.02, yBot, z1 - 0.02];

    k.joint(name, { pivot, axis: [0, -1, 0], kind: 'hinge', min: 0, max: 82, rest: restAngle }, () => {
      const doorMat = v === 'city' && !burnt ? trim : paint;
      const leafLen = dLen / 2 - 0.03;
      const hasLowerGlass = (v === 'city' || v === 'school') && !burnt && glassMat;

      if (hasLowerGlass) {
        // Glazed folding bus door: solid sill rail + vertical stiles + upper & lower clear glass panels
        wallBox(k, [xDoor, yBot, dZ], [0.065, 0.24, dLen], doorMat, ['+x', '+y'], ['-x', '+z', '-z', '-y'], name);
        k.box([xDoor, yBelt - 0.08, dZ], [0.06, 0.14, dLen], doorMat, { lod: 1 });
        for (const lz of [dZ + dLen * 0.25, dZ - dLen * 0.25]) {
          k.limb([xDoor, yBot + 0.22, lz + leafLen / 2], [xDoor, yTop - 0.02, lz + leafLen / 2], 0.024, doorMat, { lod: 1, seg: 5 });
          k.limb([xDoor, yBot + 0.22, lz - leafLen / 2], [xDoor, yTop - 0.02, lz - leafLen / 2], 0.024, doorMat, { lod: 1, seg: 5 });
          k.box([xDoor, yBot + 0.24, lz], [0.022, yBelt - yBot - 0.32, leafLen - 0.04], glassMat, { lod: 1 });
          k.box([xDoor, yBelt + 0.06, lz], [0.022, yTop - yBelt - 0.11, leafLen - 0.04], glassMat, { lod: 1 });
        }
      } else {
        // Coach / minibus / burnt solid lower panel + upper glass leaves
        wallBox(k, [xDoor, yBot, dZ], [0.065, yBelt - yBot, dLen], doorMat, ['+x', '+y'], ['-x', '+z', '-z', '-y'], name);
        for (const lz of [dZ + dLen * 0.25, dZ - dLen * 0.25]) {
          k.limb([xDoor, yBelt, lz + leafLen / 2], [xDoor, yTop - 0.02, lz + leafLen / 2], 0.024, trim, { lod: 1, seg: 5 });
          k.limb([xDoor, yBelt, lz - leafLen / 2], [xDoor, yTop - 0.02, lz - leafLen / 2], 0.024, trim, { lod: 1, seg: 5 });
          if (!burnt && glassMat) {
            k.box([xDoor, yBelt + 0.01, lz], [0.022, yTop - yBelt - 0.06, leafLen - 0.04], glassMat, { lod: 1 });
          }
        }
      }
      // Top door rail & central folding rubber seal (lod 1 / lod 0)
      k.box([xDoor, yTop - 0.05, dZ], [0.06, 0.05, dLen], trim, { lod: 1 });
      if (k.lod === 0) {
        k.box([xDoor + 0.032, yBot + 0.04, dZ], [0.032, yTop - yBot - 0.10, 0.04], 'gun_black', { lod: 0 });
        k.limb([xDoor - 0.05, yBelt - 0.10, dZ - dLen * 0.2], [xDoor - 0.05, yBelt + 0.35, dZ - dLen * 0.2], 0.016, 'chrome', { lod: 0, seg: 5 });
      }
    });
  };

  const restFront = abandoned || overturned ? 36 : wrecked ? 18 : 0;
  const restMid = abandoned ? 16 : 0;
  drawDoor('door_front', S.zDoorF1, S.zDoorF2, restFront);
  drawDoor('door_mid', S.zDoorM1, S.zDoorM2, restMid);

  // School bus hinged rear emergency exit door (-Z center, swings outward toward -Z)
  if (v === 'school') {
    const yDoorBot = S.yFloor + dropY;
    const yWallTopR = S.yRoof + dropY - 0.08;
    const doorH = yWallTopR - 0.19 - yDoorBot;
    const doorW = 0.94;
    const xPivot = -0.47;
    const restRear = abandoned || overturned ? 32 : wrecked ? 52 : 0;
    const glassH = yDoorBot + doorH - yBelt - 0.08;

    k.joint('door_rear', { pivot: [xPivot, yDoorBot, S.zRear], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 110, rest: restRear }, () => {
      wallBox(k, [0, yDoorBot, S.zRear + 0.035], [doorW, yBelt - yDoorBot, 0.07], paint, ['-z', '+y'], ['+z', '+x', '-x', '-y'], 'rear emergency door');
      for (const sx of [-1, 1]) {
        k.box([sx * (doorW / 2 - 0.045), yBelt, S.zRear + 0.035], [0.09, yDoorBot + doorH - yBelt - 0.06, 0.07], paint, { lod: 1 });
      }
      wallBox(k, [0, yDoorBot + doorH - 0.06, S.zRear + 0.035], [doorW, 0.06, 0.07], paint, ['-z', '+y'], ['+z', '+x', '-x', '-y'], 'rear door top rail');
      if (!burnt && glassMat && glassH > 0.08) {
        k.box([0, yBelt + 0.01, S.zRear + 0.035], [doorW - 0.19, glassH, 0.024], glassMat, { lod: 1, name: 'rear door glass' });
      }
      k.box([0, yBelt - 0.07, S.zRear - 0.008], [doorW - 0.06, 0.055, 0.02], c.stripeMat, { lod: 1, name: 'rear door rub rail' });
      if (k.lod === 0) {
        k.box([0.36, yBelt - 0.23, S.zRear - 0.014], [0.055, 0.15, 0.028], trim, { lod: 0, name: 'rear door handle' });
        k.box([0.14, yBelt - 0.10, S.zRear + 0.082], [0.56, 0.045, 0.025], burnt ? 'soot' : 'plastic_red', { lod: 0, name: 'rear crash bar' });
        for (const hy of [yDoorBot + 0.16, yBelt + 0.18]) {
          k.limb([xPivot, hy, S.zRear - 0.004], [xPivot, hy + 0.08, S.zRear - 0.004], 0.014, trim, { lod: 0, seg: 5 });
        }
      }
    });
  }
}

// 6. Interior: driver cockpit, steering wheel, rows of seats (p.seats at LOD0), grab poles
function buildInteriorAndSeats(k, c) {
  const { v, S, seatMat, burnt, dropY, showSeats } = c;
  const yFloor = S.yFloor + dropY;
  const yBelt = S.yBelt + dropY;
  const zDriver = (S.noseHood ? S.zCabF : S.zCabF - 0.25) - 0.65;
  const xDriver = -(S.W / 2 - 0.56);

  // Driver dashboard & seat (lod 1 so cockpit reads even at mid distance)
  const zDash = (S.noseHood ? S.zCabF : S.zCabF - 0.16) - 0.20;
  k.box([xDriver + 0.12, yFloor, zDash], [0.85, Math.max(0.45, yBelt - yFloor - 0.08), 0.38], burnt ? 'soot' : 'plastic_black', { lod: 1, name: 'driver dash' });
  // Driver seat
  k.box([xDriver, yFloor + 0.24, zDriver], [0.48, 0.12, 0.46], seatMat, { lod: 1, name: 'driver seat' });
  k.box([xDriver, yFloor + 0.36, zDriver - 0.18], [0.46, 0.62, 0.10], seatMat, { lod: 1 });

  // Bus steering column & flat-angled large steering wheel (lod 1 / lod 0)
  const swY = yBelt - 0.04;
  const swZ = zDash - 0.24;
  const swR = v === 'minibus' ? 0.19 : 0.23;
  k.limb([xDriver, yFloor + 0.20, zDash - 0.04], [xDriver, swY, swZ], 0.028, 'gun_black', { lod: 1, seg: 6 });
  const swSegs = k.lod === 0 ? 10 : 6;
  for (let i = 0; i < swSegs; i++) {
    const a0 = (i / swSegs) * Math.PI * 2;
    const a1 = ((i + 1) / swSegs) * Math.PI * 2;
    k.limb(
      [xDriver + Math.cos(a0) * swR, swY + Math.sin(a0) * swR * 0.55, swZ - Math.sin(a0) * swR * 0.80],
      [xDriver + Math.cos(a1) * swR, swY + Math.sin(a1) * swR * 0.55, swZ - Math.sin(a1) * swR * 0.80],
      0.018, 'gun_black', { lod: 1, seg: 5 }
    );
  }

  // Passenger seat rows & handrails (LOD0 when p.seats === true)
  if (k.lod !== 0 || !showSeats) return;

  const aisleHalfW = v === 'minibus' ? 0.24 : 0.30;
  const benchW = (S.W - 0.24 - aisleHalfW * 2) / 2;
  const xBenchL = -(aisleHalfW + benchW / 2);
  const xBenchR = aisleHalfW + benchW / 2;
  const seatH = 0.36;
  const backH = v === 'coach' ? 0.72 : v === 'school' ? 0.64 : 0.52;

  const zStart = zDriver - 0.85;
  const zEnd = S.zRear + 0.85;
  const rowCount = v === 'minibus' ? 4 : v === 'school' ? 9 : 10;
  const rowStep = (zStart - zEnd) / Math.max(1, rowCount - 1);

  for (let r = 0; r < rowCount; r++) {
    const zr = zStart - r * rowStep;
    for (const [sx, bx] of [[-1, xBenchL], [1, xBenchR]]) {
      // Skip right (+X) seats that fall inside door_front or door_mid stair openings
      if (sx > 0 && ((zr < S.zDoorF1 + 0.15 && zr > S.zDoorF2 - 0.15) || (zr < S.zDoorM1 + 0.15 && zr > S.zDoorM2 - 0.15))) {
        continue;
      }
      // Seat cushion + pedestal + tall seat back
      k.box([bx, yFloor + seatH, zr], [benchW, 0.10, 0.42], seatMat, { lod: 0, skip: ['-y'] });
      k.box([bx, yFloor + seatH + 0.10, zr - 0.16], [benchW, backH, 0.09], seatMat, { lod: 0, skip: ['-y'] });
      k.box([bx, yFloor, zr], [0.12, seatH, 0.12], 'gun_black', { lod: 0, skip: ['-y'] });
      // Top grab rail bar on city / school seat backs
      if (!burnt && (v === 'city' || v === 'school')) {
        k.limb([bx - benchW * 0.38, yFloor + seatH + backH + 0.12, zr - 0.16], [bx + benchW * 0.38, yFloor + seatH + backH + 0.12, zr - 0.16], 0.015, 'chrome', { lod: 0, seg: 5 });
      }
    }
  }

  // Rear seat across back wall (split left/right around rear emergency doorway on school bus)
  if (v === 'school') {
    const wingW = (S.W - 0.30 - 0.96) / 2;
    for (const sx of [-1, 1]) {
      const bx = sx * (0.48 + wingW / 2);
      k.box([bx, yFloor + seatH, S.zRear + 0.42], [wingW, 0.10, 0.42], seatMat, { lod: 0, skip: ['-y'] });
      k.box([bx, yFloor + seatH + 0.10, S.zRear + 0.26], [wingW, backH, 0.09], seatMat, { lod: 0, skip: ['-y'] });
    }
  } else {
    k.box([0, yFloor + seatH, S.zRear + 0.42], [S.W - 0.30, 0.10, 0.42], seatMat, { lod: 0, skip: ['-y'] });
    k.box([0, yFloor + seatH + 0.10, S.zRear + 0.26], [S.W - 0.30, backH, 0.09], seatMat, { lod: 0, skip: ['-y'] });
  }

  // Vertical yellow/chrome stanchion grab poles on city bus (visible through windows!)
  if (v === 'city' && !burnt) {
    for (const pz of [S.zDoorF2 - 0.15, S.zDoorM1 + 0.15, S.zDoorM2 - 0.15, -2.5]) {
      k.limb([-aisleHalfW - 0.04, yFloor, pz], [-aisleHalfW - 0.04, S.yRoof - 0.10 + dropY, pz], 0.018, 'plastic_yellow', { lod: 0, seg: 5 });
      k.limb([aisleHalfW + 0.04, yFloor, pz], [aisleHalfW + 0.04, S.yRoof - 0.10 + dropY, pz], 0.018, 'plastic_yellow', { lod: 0, seg: 5 });
    }
  }
}

// 7. Wheels, dual rear tyres & front steering joints
function buildWheelsAndSteer(k, c) {
  const { S, burnt, flatFL, seg } = c;
  const xOuter = S.W / 2 - S.tireW / 2 - 0.02;

  const drawWheel = (name, x, z, isFront, isFlat) => {
    const rOuter = burnt ? S.rWheel * 0.64 : isFlat ? S.rWheel - 0.10 : S.rWheel;
    const yC = rOuter;
    const sx = x > 0 ? 1 : -1;
    const xIn = x - sx * (S.tireW / 2);
    const xOut = x + sx * (S.tireW / 2);
    const rimMat = burnt ? 'soot' : S.v === 'coach' ? 'chrome' : 'metal';

    k.joint(name, { pivot: [x, yC, z], axis: [1, 0, 0], kind: 'spin' }, () => {
      // Main outer tyre cylinder (lod 2)
      k.limb([xIn, yC, z], [xOut, yC, z], rOuter, burnt ? 'soot' : 'tire', { lod: 2, seg, name });
      // Inner dual rear tyre (lod 1, on city/coach/school)
      if (!isFront && S.dualRear) {
        const xDualIn = xIn - sx * (S.tireW + 0.03);
        const xDualOut = xIn - sx * 0.03;
        k.limb([xDualIn, yC, z], [xDualOut, yC, z], rOuter, burnt ? 'soot' : 'tire', { lod: 1, seg });
      }
      // Alloy / steel rim face (lod 1)
      if (!burnt) {
        const xRim = xOut + sx * 0.012;
        k.limb([xIn, yC, z], [xRim, yC, z], rOuter * 0.56, rimMat, { lod: 1, seg: Math.min(seg, 10) });
      }
      // Heavy-duty axle hub & lug nut ring (lod 0)
      if (k.lod === 0) {
        const xCap = xOut + sx * 0.036;
        k.limb([xOut, yC, z], [xCap, yC, z], rOuter * 0.24, burnt ? 'rust' : 'metal_dark', { lod: 0, seg: 8 });
        if (!burnt) {
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const ly = yC + Math.sin(a) * (rOuter * 0.42);
            const lz = z + Math.cos(a) * (rOuter * 0.42);
            k.limb([xOut, ly, lz], [xOut + sx * 0.022, ly, lz], 0.016, 'chrome', { lod: 0, seg: 4 });
          }
        }
      }
    });
  };

  for (const [steerName, wheelName, sx, isFlat] of [
    ['steer_fl', 'wheel_fl', -1, flatFL],
    ['steer_fr', 'wheel_fr', 1, false],
  ]) {
    const x = sx * xOuter;
    const rPivot = burnt ? S.rWheel * 0.64 : isFlat ? S.rWheel - 0.10 : S.rWheel;
    k.joint(steerName, { pivot: [x, rPivot, S.zAxleF], axis: [0, 1, 0], kind: 'hinge', min: -34, max: 34, rest: 0 }, () => {
      drawWheel(wheelName, x, S.zAxleF, true, isFlat);
    });
  }

  drawWheel('wheel_rl', -xOuter, S.zAxleR, false, false);
  drawWheel('wheel_rr', xOuter, S.zAxleR, false, false);
}

// 8. State dressing (dirty / wrecked / burnt / abandoned / overturned)
function buildStateDress(k, c) {
  const { S, dirty, wrecked, burnt, abandoned, overturned, dropY } = c;
  if (k.lod !== 0) return;

  if (dirty || abandoned) {
    for (const sx of [-1, 1]) {
      k.box([sx * (S.W / 2 + 0.032), S.ySkirt + 0.06 + dropY, (S.zAxleF + S.zAxleR) / 2], [0.02, 0.24, 1.8], 'soil', { lod: 0 });
    }
    if (abandoned) {
      k.box([0, S.yRoof + 0.05 + dropY, 0], [S.W - 0.6, 0.016, 1.8], 'tan', { lod: 0, skip: ['-y'] });
    }
  }
  if (wrecked) {
    k.box([-S.W / 2 - 0.01, S.yBelt - 0.28, S.zNose - 0.35], [0.06, 0.22, 0.70], 'rust', { lod: 0 });
    k.box([-0.35, S.ySkirt + 0.24, S.zNose + 0.03], [0.65, 0.06, 0.05], 'metal_dark', { lod: 0 });
  }
  if (burnt) {
    k.box([0.16, S.yRoof + 0.02 + dropY, -0.4], [1.1, 0.016, 2.4], 'rust', { lod: 0, skip: ['-y'] });
  }
  if (overturned) {
    // Mud/rust scrape streaks along exposed roof rear & upper right flank
    k.box([0, S.yRoof + 0.02, -3.2], [S.W - 0.5, 0.02, 1.4], 'soil', { lod: 0 });
    k.box([S.W / 2 + 0.032, S.yBelt - 0.15, S.zAxleF - 0.8], [0.028, 0.22, 1.4], 'rust', { lod: 0 });
  }
}

// 9. Named anchors (identical across all 3 LODs)
function emitAnchors(k, c) {
  const { S, dropY } = c;
  const yFloor = S.yFloor + dropY;
  const ySeat = yFloor + 0.34;
  const zDriver = (S.noseHood ? S.zCabF : S.zCabF - 0.25) - 0.65;
  const xDriver = -(S.W / 2 - 0.56);
  const zDoorFMid = (S.zDoorF1 + S.zDoorF2) / 2;
  const zDoorMMid = (S.zDoorM1 + S.zDoorM2) / 2;
  const yHead = Math.max(0.24, S.ySkirt + dropY) + 0.32;
  const xHead = S.W / 2 - 0.28;
  const yTail = Math.max(0.24, S.ySkirt + dropY) + 0.34;
  const xTail = S.W / 2 - 0.20;

  k.point('seat_driver', [xDriver, ySeat, zDriver], [0, 0, 1]);
  k.point('enter_front', [S.W / 2 + 0.60, 0, zDoorFMid], [-1, 0, 0]);
  k.point('enter_mid', [S.W / 2 + 0.60, 0, zDoorMMid], [-1, 0, 0]);
  k.point('aisle_front', [0, yFloor, zDoorFMid - 0.4], [0, 0, -1]);
  k.point('aisle_back', [0, yFloor, S.zRear + 1.1], [0, 0, 1]);
  if (c.v === 'school') k.point('enter_rear', [0, 0, S.zRear - 0.65], [0, 0, 1]);
  k.point('light_head_l', [-xHead, yHead, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_head_r', [xHead, yHead, S.zNose + 0.02], [0, 0, 1], { kind: 'light', cone: 35 });
  k.point('light_tail_l', [-xTail, yTail, S.zRear - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
  k.point('light_tail_r', [xTail, yTail, S.zRear - 0.03], [0, 0, -1], { kind: 'light', cone: 55 });
}
