// Car family (City Kit v2, docs/item-models.md): sedan, hatchback, estate, coupe, suv, police.
// Frame: ground vehicle, resting on y = 0 at tyre bottoms, centered on X & Z, nose facing +Z (+X = car left / driver side).
export const meta = {
  id: 'car',
  kit: 2,
  group: 'vehicle',
  title: 'Car family (sedan, hatchback, estate, coupe, suv, police)',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['sedan', 'hatchback', 'estate', 'coupe', 'suv', 'police'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt', 'abandoned'] },
  },
  defaults: { variant: 'sedan', state: 'clean', seed: 3 },
  anchors: [
    'seat_driver', 'seat_front', 'seat_rear_l', 'seat_rear_r',
    'enter_fl', 'enter_fr', 'enter_rl', 'enter_rr',
    'light_head_l', 'light_head_r', 'light_tail_l', 'light_tail_r',
    'exhaust', 'trunk',
  ],
  samples: [
    { name: 'sedan · clean', variant: 'sedan', state: 'clean', seed: 3 },
    { name: 'hatchback · clean', variant: 'hatchback', state: 'clean', seed: 2 },
    { name: 'estate · clean', variant: 'estate', state: 'clean', seed: 5 },
    { name: 'coupe · clean', variant: 'coupe', state: 'clean', seed: 4 },
    { name: 'suv · clean', variant: 'suv', state: 'clean', seed: 7 },
    { name: 'police · clean', variant: 'police', state: 'clean', seed: 6 },
  ],
};

// Variant geometry specification (all dimensions in metres, nose = +Z, tail = -Z)
const SPECS = {
  sedan: {
    W: 1.78, L: 4.58, H: 1.45, g: 0.20, belt: 0.86, noseDrop: 0.14, tailDrop: 0.06, r: 0.32, tw: 0.23,
    zf: 1.36, zr: -1.34,
    hoodZ: [0.80, 2.22], cabinZ: [-1.36, 0.80], roofZ: [-0.76, 0.32], trunkZ: [-2.22, -1.36],
    doorF: [-0.02, 0.80], doorR: [-0.92, -0.04], twoDoor: false, hatch: false, wagon: false, suv: false, police: false,
  },
  hatchback: {
    W: 1.74, L: 4.02, H: 1.50, g: 0.20, belt: 0.87, noseDrop: 0.13, tailDrop: 0.02, r: 0.30, tw: 0.21,
    zf: 1.22, zr: -1.24,
    hoodZ: [0.74, 1.96], cabinZ: [-1.94, 0.74], roofZ: [-1.22, 0.26], trunkZ: [-1.96, -1.22],
    doorF: [-0.06, 0.74], doorR: [-0.94, -0.08], twoDoor: false, hatch: true, wagon: false, suv: false, police: false,
  },
  estate: {
    W: 1.78, L: 4.70, H: 1.50, g: 0.21, belt: 0.87, noseDrop: 0.13, tailDrop: 0.02, r: 0.32, tw: 0.23,
    zf: 1.40, zr: -1.36,
    hoodZ: [0.80, 2.28], cabinZ: [-2.26, 0.80], roofZ: [-1.74, 0.32], trunkZ: [-2.28, -1.74],
    doorF: [-0.04, 0.80], doorR: [-0.96, -0.06], twoDoor: false, hatch: true, wagon: true, suv: false, police: false,
  },
  coupe: {
    W: 1.80, L: 4.42, H: 1.30, g: 0.17, belt: 0.80, noseDrop: 0.14, tailDrop: 0.05, r: 0.31, tw: 0.24,
    zf: 1.34, zr: -1.32,
    hoodZ: [0.60, 2.16], cabinZ: [-1.48, 0.60], roofZ: [-0.66, 0.02], trunkZ: [-2.16, -1.48],
    doorF: [-0.56, 0.60], doorR: [-1.18, -0.58], twoDoor: true, hatch: false, wagon: false, suv: false, police: false,
  },
  suv: {
    W: 1.88, L: 4.78, H: 1.75, g: 0.30, belt: 1.05, noseDrop: 0.10, tailDrop: 0.02, r: 0.39, tw: 0.26,
    zf: 1.44, zr: -1.40,
    hoodZ: [0.82, 2.32], cabinZ: [-2.30, 0.82], roofZ: [-1.84, 0.36], trunkZ: [-2.32, -1.84],
    doorF: [-0.04, 0.82], doorR: [-1.00, -0.06], twoDoor: false, hatch: true, wagon: true, suv: true, police: false,
  },
  police: {
    W: 1.82, L: 4.86, H: 1.46, g: 0.21, belt: 0.88, noseDrop: 0.13, tailDrop: 0.05, r: 0.33, tw: 0.24,
    zf: 1.44, zr: -1.42,
    hoodZ: [0.84, 2.36], cabinZ: [-1.42, 0.84], roofZ: [-0.80, 0.34], trunkZ: [-2.36, -1.42],
    doorF: [-0.02, 0.84], doorR: [-0.96, -0.04], twoDoor: false, hatch: false, wagon: false, suv: false, police: true,
  },
};

const CAR_PAINTS = ['car_1', 'car_2', 'car_3', 'car_4', 'car_5', 'car_6', 'car_7', 'car_8', 'car_9', 'car_10', 'car_11'];
const TRIM_INTS = ['gun_black', 'leather', 'tan'];

export function build(k, p) {
  const S = SPECS[p.variant] || SPECS.sedan;
  const st = p.state || 'clean';
  const near = k.lod === 0, mid = k.lod <= 1;
  const wSeg = [16, 10, 6][k.lod];

  const basePaint = k.pick(CAR_PAINTS, 'body paint');
  const intMat = k.pick(TRIM_INTS, 'interior trim');
  const burnt = st === 'burnt', wrecked = st === 'wrecked', dirty = st === 'dirty', abandoned = st === 'abandoned';

  // State-driven material resolution
  const paint = burnt ? 'soot' : (S.police ? 'gun_black' : basePaint);
  const doorPaint = burnt ? 'soot' : (S.police ? 'plastic_white' : paint);
  const roofPaint = burnt ? 'soot' : (S.police ? 'plastic_white' : paint);
  const trimMat = burnt ? 'soot' : 'plastic_black';
  const metalTrim = burnt ? 'rust' : (S.suv ? 'metal_dark' : 'chrome');
  const glassMat = burnt ? null : (wrecked ? 'glass_dark' : 'glass_clear');
  const headMat = (burnt || wrecked) ? 'metal_dark' : 'lamp_glow';
  const tailMat = burnt ? 'soot' : 'tail';
  const seatMat = burnt ? 'soot' : intMat;
  const dashMat = burnt ? 'soot' : 'plastic_black';
  const dustMat = dirty ? 'soil' : 'tan';

  const { W, L, H, g, belt, noseDrop, tailDrop, r, tw, zf, zr, hoodZ, roofZ, trunkZ, doorF, doorR } = S;
  const xHalf = W / 2, xDoor = xHalf - 0.03, xFender = xHalf - 0.04, xWheel = xHalf - tw / 2 - 0.04;
  const doorThick = 0.06, fenderThick = 0.08, floorTop = g + 0.07;
  const sideY0 = g + 0.02, doorH = belt - sideY0;
  const roofThick = 0.065, roofY0 = H - roofThick;
  const hoodThick = 0.055;
  const hoodFrontY = belt - noseDrop;
  const trunkRearY = S.hatch ? belt + 0.02 : belt - tailDrop;
  const trunkFrontY = S.hatch ? belt + 0.02 : belt - 0.01;
  const trunkThick = 0.055;

  // Derived clearances when wheels are missing (burnt)
  const rimR = r * 0.56;
  const hubY = burnt ? rimR : r;
  const bodyDrop = burnt ? -(r - rimR) * 0.45 : 0;
  const Y = (v) => Math.max(0.01, v + bodyDrop);

  // ---- 1. CHASSIS FLOOR PAN & SLOPED NOSE / TAIL BULKHEADS ----
  const fNoseZ0 = hoodZ[1] - 0.16, fNoseZ1 = L / 2 - 0.02, fNoseLen = fNoseZ1 - fNoseZ0;
  const fNoseZc = (fNoseZ0 + fNoseZ1) / 2;
  const rTailZ0 = -L / 2 + 0.02, rTailZ1 = trunkZ[0] + 0.16, rTailLen = rTailZ1 - rTailZ0;
  const rTailZc = (rTailZ0 + rTailZ1) / 2;
  const chassisZ0 = rTailZ1, chassisZ1 = fNoseZ0, chassisLen = chassisZ1 - chassisZ0;
  const chassisZc = (chassisZ0 + chassisZ1) / 2;

  // Underbody / cabin floor slab (lod: 2 top floor only = 2 tris; lod: 1 sides + bottom)
  k.box([0, Y(g), chassisZc], [W - 0.26, 0.07, chassisLen], burnt ? 'soot' : 'metal_dark', { lod: 2, faces: ['+y'] });
  k.box([0, Y(g), chassisZc], [W - 0.26, 0.07, chassisLen], burnt ? 'soot' : 'metal_dark', { lod: 1, faces: ['-y', '+x', '-x'] });

  // Fixed front nose fascia (lowered cleanly under sloped hood tip, flush with body width)
  const noseH = Y(hoodFrontY - hoodThick) - Y(g);
  k.box([0, Y(g), fNoseZc], [W - 0.02, noseH, fNoseLen], paint, { lod: 2, faces: ['+z', '+x', '-x'], rotY: wrecked ? 3 : 0 });
  k.box([0, Y(g), fNoseZc], [W - 0.02, noseH, fNoseLen], paint, { lod: 1, faces: ['-z', '+y', '-y'], rotY: wrecked ? 3 : 0 });

  // Fixed rear tail fascia (behind trunk bay, flush with body width)
  const tailH = Y(trunkRearY - trunkThick) - Y(g);
  k.box([0, Y(g), rTailZc], [W - 0.02, tailH, rTailLen], paint, { lod: 2, faces: ['-z', '+x', '-x'] });
  k.box([0, Y(g), rTailZc], [W - 0.02, tailH, rTailLen], paint, { lod: 1, faces: ['+z', '+y', '-y'] });

  // Fixed upper fender/quarter outer rails (flush with doors outside & hood/trunk inside)
  const fFenderZ0 = hoodZ[0] + 0.015, fFenderZ1 = fNoseZ0 - 0.015;
  const rQuarterZ0 = rTailZ1 + 0.015, rQuarterZ1 = doorR[0] - 0.015;
  const fFenderZc = (fFenderZ0 + fFenderZ1) / 2, fFenderLen = fFenderZ1 - fFenderZ0;
  const rQuarterZc = (rQuarterZ0 + rQuarterZ1) / 2, rQuarterLen = rQuarterZ1 - rQuarterZ0;
  const archClear = r + 0.075;
  const fy = Math.max(Y(g + 0.08), Y(archClear));
  const fh = Math.max(0.06, Y(belt - noseDrop * 0.45) - fy);
  const ry = Math.max(Y(g + 0.08), Y(archClear));
  const rh = Math.max(0.06, Y(trunkRearY) - ry);

  for (const sx of [1, -1]) {
    const fOut = sx > 0 ? '+x' : '-x', fIn = sx > 0 ? '-x' : '+x';
    if (fFenderLen > 0.08) {
      k.box([sx * xFender, fy, fFenderZc], [fenderThick, fh, fFenderLen], paint, { lod: 2, faces: [fOut, '+y'] });
      k.box([sx * xFender, fy, fFenderZc], [fenderThick, fh, fFenderLen], paint, { lod: 1, faces: [fIn, '-y', '+z', '-z'] });
    }
    if (rQuarterLen > 0.08) {
      if (S.police) {
        k.box([sx * xFender, ry, rQuarterZc], [fenderThick, rh, rQuarterLen], paint, { lod: 2, faces: [fOut] });
        k.box([sx * xFender, ry, rQuarterZc], [fenderThick, rh, rQuarterLen], paint, { lod: 1, faces: [fIn, '+y', '-y', '+z', '-z'] });
      } else {
        k.box([sx * xFender, ry, rQuarterZc], [fenderThick, rh, rQuarterLen], paint, { lod: 2, faces: [fOut, '+y'] });
        k.box([sx * xFender, ry, rQuarterZc], [fenderThick, rh, rQuarterLen], paint, { lod: 1, faces: [fIn, '-y', '+z', '-z'] });
      }
    }
  }

  // Wheel-arch corner pillars & rocker sills (LOD1+)
  if (mid) {
    for (const sx of [1, -1]) {
      // Front fender pillar behind front wheel + sloped chamfer lip in front of front wheel
      if (fFenderZ0 < zf - r - 0.08) {
        const fl = (zf - r - 0.06) - fFenderZ0;
        if (fl > 0.04) k.box([sx * xFender, Y(sideY0), fFenderZ0 + fl / 2], [fenderThick, fy - Y(sideY0), fl], paint, { lod: 1 });
      }
      if (fFenderZ1 > zf + r + 0.06) {
        const fl2 = fFenderZ1 - (zf + r + 0.05);
        if (fl2 > 0.04) k.box([sx * xFender, Y(sideY0), fFenderZ1 - fl2 / 2], [fenderThick, fy - Y(sideY0), fl2], paint, { lod: 1 });
      }
      // Rear quarter pillars in front of & behind rear wheel
      if (rQuarterZ1 > zr + r + 0.08) {
        const rl = rQuarterZ1 - (zr + r + 0.06);
        if (rl > 0.04) k.box([sx * xFender, Y(sideY0), rQuarterZ1 - rl / 2], [fenderThick, ry - Y(sideY0), rl], paint, { lod: 1 });
      }
      if (rQuarterZ0 < zr - r - 0.06) {
        const rl2 = (zr - r - 0.05) - rQuarterZ0;
        if (rl2 > 0.04) k.box([sx * xFender, Y(sideY0), rQuarterZ0 + rl2 / 2], [fenderThick, ry - Y(sideY0), rl2], paint, { lod: 1 });
      }
      // Rocker sill bar beneath doors
      const sillZ0 = (S.twoDoor ? doorF[0] : doorR[0]) + 0.015, sillZ1 = doorF[1] - 0.015;
      k.box([sx * (xHalf - 0.07), Y(g - 0.005), (sillZ0 + sillZ1) / 2], [0.10, 0.06, sillZ1 - sillZ0], S.suv ? trimMat : paint, { lod: 1 });
      if (S.suv) {
        k.box([sx * (xHalf + 0.03), Y(g - 0.01), (sillZ0 + sillZ1) / 2], [0.08, 0.035, sillZ1 - sillZ0 - 0.16], trimMat, { lod: 0 });
        for (const az of [zf, zr]) {
          k.box([sx * (xHalf + 0.01), Y(archClear - 0.02), az], [0.06, 0.05, r * 1.55], trimMat, { lod: 1 });
        }
      }
    }
  }

  // ---- 2. ROOF & GREENHOUSE (WINDSCREEN, REAR WINDOW, PILLARS) ----
  const roofLen = roofZ[1] - roofZ[0], roofZc = (roofZ[0] + roofZ[1]) / 2;
  const roofW = W - 0.24;
  k.box([0, Y(roofY0), roofZc], [roofW, roofThick, roofLen], roofPaint, { lod: 2, faces: ['+y', '+x', '-x'] });
  k.box([0, Y(roofY0), roofZc], [roofW, roofThick, roofLen], roofPaint, { lod: 1, faces: ['-y', '+z', '-z'] });

  // Subtle roof crown bevel (LOD1)
  if (mid) {
    k.box([0, Y(H), roofZc], [roofW - 0.14, 0.018, roofLen - 0.12], roofPaint, { lod: 1 });
  }

  // Estate & SUV roof rack rails
  if (S.wagon) {
    for (const sx of [1, -1]) {
      k.limb([sx * (roofW / 2 - 0.08), Y(H + 0.045), roofZ[0] + 0.14], [sx * (roofW / 2 - 0.08), Y(H + 0.045), roofZ[1] - 0.14], 0.018, trimMat, { lod: 1, seg: 6 });
      if (near) {
        for (const rz of [roofZ[0] + 0.18, roofZ[1] - 0.18]) {
          k.limb([sx * (roofW / 2 - 0.08), Y(H), rz], [sx * (roofW / 2 - 0.08), Y(H + 0.045), rz], 0.015, trimMat, { lod: 0, seg: 5 });
        }
      }
    }
    if (near) {
      for (const rz of [roofZ[0] + 0.35, roofZ[1] - 0.45]) {
        k.limb([-(roofW / 2 - 0.08), Y(H + 0.045), rz], [roofW / 2 - 0.08, Y(H + 0.045), rz], 0.015, trimMat, { lod: 0, seg: 5 });
      }
    }
  }

  // Police roof lightbar + A-pillar spotlight
  if (S.police) {
    const lbZ = (roofZ[0] + roofZ[1]) / 2 + 0.08;
    const lbY = Y(H + 0.03), lbH = 0.095, lbD = 0.24;
    const lbLeftMat = burnt ? 'soot' : 'light_red', lbRightMat = burnt ? 'soot' : 'light_blue';
    k.box([0.30, lbY, lbZ], [0.46, lbH, lbD], lbLeftMat, { lod: 2, faces: ['+y', '+z'] });
    k.box([0.30, lbY, lbZ], [0.46, lbH, lbD], lbLeftMat, { lod: 1, faces: ['-y', '-z', '+x', '-x'] });
    k.box([-0.30, lbY, lbZ], [0.46, lbH, lbD], lbRightMat, { lod: 2, faces: ['+y', '+z'] });
    k.box([-0.30, lbY, lbZ], [0.46, lbH, lbD], lbRightMat, { lod: 1, faces: ['-y', '-z', '+x', '-x'] });
    k.box([0, lbY, lbZ], [0.14, lbH + 0.01, lbD + 0.01], burnt ? 'soot' : 'plastic_white', { lod: 1 });
    for (const sx of [1, -1]) k.box([sx * 0.42, Y(H + 0.018), lbZ], [0.06, 0.016, 0.14], trimMat, { lod: 0 });
    if (near) {
      k.limb([xHalf - 0.08, Y(belt + 0.14), hoodZ[0] - 0.08], [xHalf + 0.03, Y(belt + 0.18), hoodZ[0] - 0.04], 0.025, trimMat, { lod: 0, seg: 6 });
      k.limb([xHalf + 0.03, Y(belt + 0.18), hoodZ[0] - 0.02], [xHalf + 0.03, Y(belt + 0.18), hoodZ[0] + 0.05], 0.048, trimMat, { lod: 0, seg: 8 });
      k.limb([xHalf + 0.03, Y(belt + 0.18), hoodZ[0] + 0.05], [xHalf + 0.03, Y(belt + 0.18), hoodZ[0] + 0.06], 0.042, headMat, { lod: 0, seg: 8 });
    }
  }

  // Front windscreen & rear window (3-pt wedge tucked in cowl & roof; caps omitted at LOD2)
  const wsZ0 = hoodZ[0] + 0.02, wsZ1 = roofZ[1];
  const rwZ0 = roofZ[0], rwZ1 = S.hatch ? trunkZ[0] + 0.04 : trunkZ[1] - 0.02;
  const glassSkip = k.lod === 2 ? ['caps'] : [];
  if (glassMat && !wrecked) {
    k.profile([0, Y(0), 0], [
      [wsZ0, belt - 0.02], [wsZ1 - 0.03, roofY0 + 0.02], [wsZ1 + 0.01, roofY0 + 0.02],
    ], roofW - 0.02, glassMat, { lod: 2, rotY: -90, skip: glassSkip });
    if (!S.hatch) {
      k.profile([0, Y(0), 0], [
        [rwZ1, trunkFrontY - 0.02], [rwZ0 + 0.03, roofY0 + 0.02], [rwZ0 - 0.01, roofY0 + 0.02],
      ], roofW - 0.02, glassMat, { lod: 2, rotY: -90, skip: glassSkip });
    }
  } else if (wrecked) {
    for (const sx of [1, -1]) {
      const sLod = sx > 0 ? 2 : 1;
      k.profile([sx * (roofW * 0.34), Y(0), 0], [
        [wsZ0, belt - 0.02], [wsZ0 - 0.03, belt - 0.02], [wsZ0 - 0.14, belt + 0.14],
      ], 0.18, 'glass_dark', { lod: sLod, rotY: -90, skip: glassSkip });
      if (!S.hatch) {
        k.profile([sx * (roofW * 0.34), Y(0), 0], [
          [rwZ1, trunkFrontY - 0.02], [rwZ1 + 0.03, trunkFrontY - 0.02], [rwZ1 + 0.12, trunkFrontY + 0.12],
        ], 0.16, 'glass_dark', { lod: sLod, rotY: -90, skip: glassSkip });
      }
    }
  }

  // Cabin structural pillars + wagon/coupe rear side glass
  if (mid) {
    const px = roofW / 2 - 0.01;
    for (const sx of [1, -1]) {
      k.limb([sx * (xFender - 0.03), Y(belt - 0.01), wsZ0], [sx * px, Y(roofY0 + 0.02), wsZ1], 0.035, paint, { lod: 1, seg: 5 });
      const bz = S.twoDoor ? doorF[0] - 0.01 : (doorF[0] + doorR[1]) / 2;
      k.limb([sx * (xDoor - 0.02), Y(belt - 0.01), bz], [sx * px, Y(roofY0 + 0.02), bz - 0.04], 0.038, trimMat, { lod: 1, seg: 5 });
      const czBot = S.wagon ? doorR[0] : rwZ1;
      const czTop = S.wagon ? doorR[0] - 0.08 : rwZ0;
      k.limb([sx * (xFender - 0.03), Y(belt - 0.01), czBot], [sx * px, Y(roofY0 + 0.02), czTop], 0.044, paint, { lod: 1, seg: 5 });
      if (S.wagon) {
        k.limb([sx * (xFender - 0.03), Y(belt - 0.01), trunkZ[1] + 0.04], [sx * px, Y(roofY0 + 0.02), roofZ[0] + 0.02], 0.046, paint, { lod: 1, seg: 5 });
        if (glassMat && !wrecked) {
          const qz0 = trunkZ[1] + 0.08, qz1 = doorR[0] - 0.10;
          if (qz1 > qz0 + 0.1) {
            k.profile([sx * (xDoor - 0.02), Y(0), 0], [
              [qz0, belt + 0.02], [qz1, belt + 0.02], [qz1 - 0.06, roofY0 - 0.01], [qz0 - 0.04, roofY0 - 0.01],
            ], 0.016, glassMat, { lod: 1, rotY: -90, skip: ['caps'] });
          }
        }
      }
      if (S.twoDoor && glassMat && !wrecked) {
        const qz0 = rwZ1 + 0.10, qz1 = doorF[0] - 0.08;
        if (qz1 > qz0 + 0.1) {
          k.profile([sx * (xDoor - 0.04), Y(0), 0], [
            [qz0, belt + 0.02], [qz1, belt + 0.02], [qz1 - 0.05, roofY0 - 0.03], [qz0 + 0.08, roofY0 - 0.05],
          ], 0.016, glassMat, { lod: 1, rotY: -90, skip: ['caps'] });
        }
      }
    }
  }

  // ---- 3. OPENING DOORS (door_fl, door_fr, door_rl, door_rr) ----
  const drawDoor = (name, sx, z0, z1, front) => {
    const len = z1 - z0, zc = (z0 + z1) / 2;
    const pivot = [sx * xHalf, Y(sideY0), z1];
    const axis = [0, sx > 0 ? -1 : 1, 0];
    const rest = (abandoned && name === 'door_fl') ? 44 : 0;

    k.joint(name, { pivot, axis, kind: 'hinge', min: 0, max: 70, rest }, () => {
      const faceOut = sx > 0 ? '+x' : '-x', faceIn = sx > 0 ? '-x' : '+x';
      k.box([sx * xDoor, Y(sideY0), zc], [doorThick, doorH, len], doorPaint, { lod: 2, faces: [faceOut] });
      k.box([sx * xDoor, Y(sideY0), zc], [doorThick, doorH, len], doorPaint, { lod: 1, faces: [faceIn, '+y', '-y', '+z', '-z'] });

      // Window frame & trapezoidal glass matching A/C-pillar angles!
      const topZ0 = z0 + (front ? 0.04 : 0.18), topZ1 = z1 - (front ? 0.28 : 0.04);
      if (mid) {
        k.limb([sx * (xDoor - 0.01), Y(belt), z0 + 0.03], [sx * (roofW / 2 - 0.01), Y(roofY0 + 0.01), topZ0], 0.022, trimMat, { lod: 1, seg: 5 });
        k.limb([sx * (xDoor - 0.01), Y(belt), z1 - 0.03], [sx * (roofW / 2 - 0.01), Y(roofY0 + 0.01), topZ1], 0.022, trimMat, { lod: 1, seg: 5 });
        k.limb([sx * (roofW / 2 - 0.01), Y(roofY0 + 0.01), topZ0], [sx * (roofW / 2 - 0.01), Y(roofY0 + 0.01), topZ1], 0.022, trimMat, { lod: 1, seg: 5 });
        if (glassMat && !wrecked && topZ1 > topZ0 + 0.08) {
          k.profile([sx * (xDoor - 0.01), Y(0), 0], [
            [z0 + 0.04, belt + 0.01], [z1 - 0.04, belt + 0.01], [topZ1 - 0.01, roofY0], [topZ0 + 0.01, roofY0],
          ], 0.014, glassMat, { lod: 1, rotY: -90, skip: ['caps'] });
        }
      }
      if (near) {
        k.box([sx * (xHalf + 0.01), Y(belt - 0.10), z0 + 0.16], [0.026, 0.032, 0.14], trimMat, { lod: 0 });
        k.box([sx * (xDoor - 0.042), Y(sideY0 + 0.10), zc], [0.024, doorH - 0.16, len - 0.08], dashMat, { lod: 0 });
        k.box([sx * (xDoor - 0.068), Y(belt - 0.24), zc - 0.04], [0.042, 0.05, len * 0.45], seatMat, { lod: 0 });
        if (front) {
          k.limb([sx * xHalf, Y(belt + 0.02), z1 - 0.12], [sx * (xHalf + 0.065), Y(belt + 0.04), z1 - 0.14], 0.016, trimMat, { lod: 0, seg: 5 });
          k.box([sx * (xHalf + 0.075), Y(belt + 0.01), z1 - 0.17], [0.09, 0.075, 0.06], S.police ? trimMat : doorPaint, { lod: 0 });
        }
      }
    });
  };

  drawDoor('door_fl', 1, doorF[0], doorF[1], true);
  drawDoor('door_fr', -1, doorF[0], doorF[1], true);
  if (S.twoDoor) {
    k.joint('door_rl', { pivot: [xHalf, Y(sideY0), doorR[1]], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 70, empty: true });
    k.joint('door_rr', { pivot: [-xHalf, Y(sideY0), doorR[1]], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 70, empty: true });
    for (const sx of [1, -1]) {
      const fOut = sx > 0 ? '+x' : '-x', fIn = sx > 0 ? '-x' : '+x';
      const rLen = doorR[1] - doorR[0], rZc = (doorR[0] + doorR[1]) / 2;
      k.box([sx * xDoor, Y(sideY0), rZc], [doorThick, doorH, rLen], paint, { lod: 2, faces: [fOut] });
      k.box([sx * xDoor, Y(sideY0), rZc], [doorThick, doorH, rLen], paint, { lod: 1, faces: [fIn, '+y', '-y', '+z', '-z'] });
    }
  } else {
    drawDoor('door_rl', 1, doorR[0], doorR[1], false);
    drawDoor('door_rr', -1, doorR[0], doorR[1], false);
  }

  // ---- 4. SLOPED OPENING HOOD & ENGINE BAY ----
  const hoodLen = hoodZ[1] - hoodZ[0], hoodZc = (hoodZ[0] + hoodZ[1]) / 2;
  const hoodW = W - 0.16;
  k.joint('hood', {
    pivot: [0, Y(belt), hoodZ[0]],
    axis: [-1, 0, 0],
    kind: 'hinge',
    min: 0,
    max: 58,
    rest: wrecked ? 18 : 0,
  }, () => {
    const hRot = -90 + (wrecked ? 3 : 0);
    // Sloped aerodynamic hood (flush inside fenders when closed; skip caps at LOD2 when closed)
    k.profile([0, Y(0), 0], [
      [hoodZ[0], belt - hoodThick], [hoodZ[1], hoodFrontY - hoodThick], [hoodZ[1] - 0.04, hoodFrontY], [hoodZ[0], belt],
    ], hoodW, paint, { lod: 2, rotY: hRot, skip: (k.lod === 2 && !wrecked) ? ['caps'] : [] });
    if (near) {
      // Subtle center hood rib
      k.profile([0, Y(0), 0], [
        [hoodZ[0] + 0.14, belt], [hoodZ[1] - 0.20, hoodFrontY + 0.015], [hoodZ[1] - 0.24, hoodFrontY + 0.025], [hoodZ[0] + 0.14, belt + 0.015],
      ], hoodW * 0.32, paint, { lod: 0, rotY: hRot });
    }
  });

  if (near) {
    const engZc = (hoodZ[0] + fNoseZ0) / 2;
    k.box([0, Y(g + 0.08), engZc], [W * 0.56, 0.05, hoodLen * 0.72], 'metal_dark', { lod: 0 });
    k.box([0, Y(g + 0.14), engZc + 0.04], [0.46, 0.32, 0.48], burnt ? 'soot' : 'gun_metal', { lod: 0 });
    k.box([0, Y(g + 0.47), engZc + 0.04], [0.34, 0.08, 0.42], burnt ? 'soot' : 'metal', { lod: 0 });
    k.box([0.36, Y(g + 0.15), engZc - 0.06], [0.18, 0.18, 0.24], burnt ? 'soot' : 'plastic_black', { lod: 0 });
    k.box([-0.34, Y(g + 0.16), engZc + 0.08], [0.20, 0.16, 0.26], burnt ? 'soot' : 'plastic_black', { lod: 0 });
    k.box([0, Y(g + 0.14), fNoseZ0 - 0.05], [W * 0.58, 0.32, 0.05], 'metal_dark', { lod: 0 });
  }

  // ---- 5. SLOPED OPENING TRUNK / HATCH TAILGATE & TRUNK BAY ----
  const trunkLen = trunkZ[1] - trunkZ[0], trunkZc = (trunkZ[0] + trunkZ[1]) / 2;
  const trunkW = W - 0.16;
  if (S.hatch) {
    const hingeZ = roofZ[0], hingeY = Y(roofY0 + 0.02);
    k.joint('trunk', {
      pivot: [0, hingeY, hingeZ],
      axis: [1, 0, 0],
      kind: 'hinge',
      min: 0,
      max: 78,
      rest: 0,
    }, () => {
      k.box([0, Y(trunkRearY - 0.32), trunkZc], [trunkW, 0.34, Math.max(0.18, trunkLen)], paint, { lod: 2, faces: ['-z', '+x', '-x'] });
      k.box([0, Y(trunkRearY - 0.32), trunkZc], [trunkW, 0.34, Math.max(0.18, trunkLen)], paint, { lod: 1, faces: ['+z', '+y', '-y'] });
      if (glassMat && !wrecked) {
        k.profile([0, Y(0), 0], [
          [trunkZ[0] + 0.02, trunkRearY], [hingeZ + 0.04, roofY0 + 0.02], [hingeZ, roofY0 + 0.02],
        ], roofW - 0.02, glassMat, { lod: 2, rotY: -90, skip: glassSkip });
      } else if (wrecked) {
        for (const sx of [1, -1]) {
          const sLod = sx > 0 ? 2 : 1;
          k.profile([sx * (roofW * 0.32), Y(0), 0], [
            [trunkZ[0] + 0.02, trunkRearY], [trunkZ[0] + 0.06, trunkRearY], [trunkZ[0] + 0.14, trunkRearY + 0.14],
          ], 0.18, 'glass_dark', { lod: sLod, rotY: -90, skip: glassSkip });
        }
      }
      if (mid) {
        for (const sx of [1, -1]) {
          k.limb([sx * (roofW / 2 - 0.02), Y(trunkRearY), trunkZ[0] + 0.04], [sx * (roofW / 2 - 0.02), Y(roofY0 + 0.02), hingeZ + 0.02], 0.032, paint, { lod: 1, seg: 5 });
        }
        k.box([0, Y(H - 0.05), hingeZ - 0.04], [roofW * 0.94, 0.04, 0.14], paint, { lod: 1 });
      }
    });
  } else {
    k.joint('trunk', {
      pivot: [0, Y(trunkFrontY), trunkZ[1]],
      axis: [1, 0, 0],
      kind: 'hinge',
      min: 0,
      max: 75,
      rest: abandoned ? 10 : 0,
    }, () => {
      // Sloped rear deck lid (flush inside rear quarters when closed; skip caps at LOD2 when closed)
      k.profile([0, Y(0), 0], [
        [trunkZ[0], trunkRearY - trunkThick], [trunkZ[1], trunkFrontY - trunkThick], [trunkZ[1], trunkFrontY], [trunkZ[0] + 0.04, trunkRearY],
      ], trunkW, paint, { lod: 2, rotY: -90, skip: (k.lod === 2 && !abandoned) ? ['caps'] : [] });
      if (S.twoDoor && mid) {
        k.box([0, Y(trunkRearY + 0.005), trunkZ[0] + 0.06], [trunkW * 0.92, 0.04, 0.08], paint, { lod: 1 });
      }
    });
  }

  if (near) {
    k.box([0, Y(g + 0.09), (rTailZ1 + trunkZ[1]) / 2], [W * 0.66, 0.04, Math.max(0.35, trunkLen * 0.72)], 'rubber', { lod: 0 });
  }

  // ---- 6. FRONT & REAR BUMPERS, GRILLE, LIGHTS, EXHAUST ----
  if (mid) {
    const fBmpZ = L / 2 + 0.015, rBmpZ = -L / 2 - 0.015;
    const bmpMat = (S.suv || S.police) ? trimMat : paint;
    k.box([0, Y(g - 0.01), fBmpZ], [W - 0.06, 0.15, 0.10], bmpMat, { lod: 1, rotY: wrecked ? 6 : 0 });
    k.box([0, Y(g - 0.01), rBmpZ], [W - 0.06, 0.15, 0.10], bmpMat, { lod: 1 });

    // Front grille (sized cleanly within lowered nose height)
    const grilleY = Y(g + 0.16), grilleH = Math.max(0.11, noseH - 0.18);
    k.box([0, grilleY, fNoseZ1 + 0.016], [W * 0.44, grilleH, 0.032], 'metal_dark', { lod: 1, rotY: wrecked ? 4 : 0 });

    if (S.police) {
      const pbZ = fBmpZ + 0.07;
      for (const sx of [1, -1]) {
        k.box([sx * 0.34, Y(g + 0.04), pbZ], [0.065, noseH + 0.04, 0.08], 'gun_black', { lod: 1 });
      }
      for (const py of [Y(g + 0.16), Y(g + 0.32)]) {
        k.box([0, py, pbZ + 0.035], [0.84, 0.045, 0.045], 'gun_black', { lod: 1 });
      }
    }

    const hx = W * 0.34, hy = Y(hoodFrontY - 0.18);
    const tx = W * 0.34, ty = Y(trunkRearY - 0.20);
    for (const sx of [1, -1]) {
      const brokenHead = wrecked && sx < 0;
      k.box([sx * hx, hy, fNoseZ1 + 0.014], [0.28, 0.11, 0.028], brokenHead ? 'soot' : headMat, { lod: 1 });
      k.box([sx * tx, ty, rTailZ0 - 0.014], [0.28, 0.11, 0.028], tailMat, { lod: 1 });
    }
  }

  if (near) {
    for (const gx of [-0.24, 0, 0.24]) {
      k.box([gx, Y(g + 0.18), fNoseZ1 + 0.036], [0.018, Math.max(0.08, noseH - 0.22), 0.014], metalTrim, { lod: 0 });
    }
    if (S.suv) {
      k.box([0, Y(g - 0.02), L / 2 - 0.02], [0.82, 0.06, 0.14], 'metal', { lod: 0 });
      k.box([0, Y(g - 0.02), -L / 2 + 0.02], [0.82, 0.06, 0.14], 'metal', { lod: 0 });
    }
    k.box([0, Y(g + 0.04), L / 2 + 0.074], [0.40, 0.10, 0.016], burnt ? 'soot' : 'paper', { lod: 0 });
    k.box([0, Y(g + 0.18), rTailZ0 - 0.015], [0.40, 0.10, 0.016], burnt ? 'soot' : 'paper', { lod: 0 });

    const exList = S.twoDoor ? [-0.46, 0.46] : [-0.46];
    for (const ex of exList) {
      k.limb([ex, Y(g + 0.03), -L / 2 + 0.14], [ex, Y(g + 0.03), -L / 2 - 0.05], 0.032, burnt ? 'soot' : 'metal', { lod: 0, seg: 8 });
    }
    for (const wx of [-0.32, 0.24]) {
      k.limb([wx, Y(belt + 0.01), wsZ0 + 0.02], [wx - 0.36, Y(belt + 0.02), wsZ0 - 0.04], 0.008, 'rubber', { lod: 0, seg: 4 });
    }
  }

  // ---- 7. INTERIOR (LOD0, VISIBLE THROUGH glass_clear) ----
  const zFrontSeat = hoodZ[0] - 0.56;
  const zRearSeat = zFrontSeat - 0.78;
  const xSeat = 0.38;
  const yCushion = Y(floorTop + 0.12);
  const zDash = hoodZ[0] - 0.12;
  const yDash = Y(floorTop + 0.28);

  if (near) {
    k.box([0, yDash, zDash], [W - 0.34, 0.26, 0.30], dashMat, { lod: 0 });
    k.box([xSeat, yDash + 0.26, zDash + 0.02], [0.36, 0.07, 0.20], dashMat, { lod: 0 });
    k.box([xSeat, yDash + 0.14, zDash - 0.16], [0.28, 0.12, 0.02], burnt ? 'soot' : 'screen_off', { lod: 0 });
    k.box([0, Y(floorTop), zFrontSeat + 0.16], [0.20, 0.24, 0.72], dashMat, { lod: 0 });
    k.limb([0, Y(floorTop + 0.24), zFrontSeat + 0.24], [0, Y(floorTop + 0.38), zFrontSeat + 0.21], 0.012, 'metal', { lod: 0, seg: 6 });
    k.ball([0, Y(floorTop + 0.39), zFrontSeat + 0.21], 0.024, 'rubber', { lod: 0 });

    for (const sx of [1, -1]) {
      const cx = sx * xSeat;
      k.box([cx, Y(floorTop), zFrontSeat], [0.36, 0.12, 0.38], 'metal_dark', { lod: 0 });
      k.box([cx, yCushion, zFrontSeat], [0.46, 0.10, 0.46], seatMat, { lod: 0 });
      k.profile([cx, yCushion + 0.08, 0], [
        [zFrontSeat - 0.14, 0], [zFrontSeat - 0.24, 0], [zFrontSeat - 0.36, 0.46], [zFrontSeat - 0.26, 0.46],
      ], 0.44, seatMat, { lod: 0, rotY: -90 });
      k.box([cx, yCushion + 0.56, zFrontSeat - 0.32], [0.22, 0.15, 0.09], seatMat, { lod: 0 });
    }

    k.box([0, Y(floorTop), zRearSeat], [W - 0.44, 0.12, 0.42], 'metal_dark', { lod: 0 });
    k.box([0, yCushion, zRearSeat], [W - 0.40, 0.10, 0.46], seatMat, { lod: 0 });
    k.profile([0, yCushion + 0.08, 0], [
      [zRearSeat - 0.14, 0], [zRearSeat - 0.24, 0], [zRearSeat - 0.34, 0.42], [zRearSeat - 0.24, 0.42],
    ], W - 0.42, seatMat, { lod: 0, rotY: -90 });
    for (const sx of [1, -1]) {
      k.box([sx * xSeat, yCushion + 0.52, zRearSeat - 0.30], [0.20, 0.13, 0.08], seatMat, { lod: 0 });
    }
  }

  // Steering wheel joint
  const swPos = [xSeat, yDash + 0.20, zDash - 0.24];
  const swAxis = [0, -0.36, 0.93];
  k.joint('steering_wheel', { pivot: swPos, axis: swAxis, kind: 'hinge', min: -450, max: 450, rest: 0 }, () => {
    k.limb([xSeat, yDash + 0.13, zDash - 0.06], swPos, 0.022, 'metal_dark', { lod: 0, seg: 6 });
    k.limb([xSeat, swPos[1] + 0.012, swPos[2] - 0.03], swPos, 0.048, trimMat, { lod: 0, seg: 8 });
    const rw = 0.165, N = 10;
    const u = [1, 0, 0], v = [0, 0.93, 0.36];
    const rimPt = (i) => {
      const a = (i / N) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      return [swPos[0] + rw * ca * u[0] + rw * sa * v[0], swPos[1] + rw * ca * u[1] + rw * sa * v[1], swPos[2] + rw * ca * u[2] + rw * sa * v[2]];
    };
    for (let i = 0; i < N; i++) {
      const matSeg = (i === 2 && !burnt) ? 'plastic_red' : trimMat;
      k.limb(rimPt(i), rimPt(i + 1), 0.015, matSeg, { lod: 0, seg: 6, caps: false });
    }
    for (const idx of [0, 5, 7.5]) {
      const a = (idx / N) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const end = [swPos[0] + rw * ca * u[0] + rw * sa * v[0], swPos[1] + rw * ca * u[1] + rw * sa * v[1], swPos[2] + rw * ca * u[2] + rw * sa * v[2]];
      k.limb(swPos, end, 0.012, metalTrim, { lod: 0, seg: 5 });
    }
  });

  // ---- 8. WHEELS & STEERING ----
  const drawWheel = (wName, sx, az, flat = false) => {
    const wr = flat ? r * 0.76 : r;
    const wy = flat ? wr : hubY;
    const wPivot = [sx * xWheel, wy, az];
    k.joint(wName, { pivot: wPivot, axis: [1, 0, 0], kind: 'spin' }, () => {
      const xIn = sx * (xWheel - tw / 2), xOut = sx * (xWheel + tw / 2);
      if (!burnt) {
        if (flat) {
          // Flat tyre: sunken hub with squashed rubber tread pad resting on y = 0
          k.limb([xIn, wy, az], [xOut, wy, az], wr, 'tire', { lod: 2, seg: wSeg, caps: true });
          k.box([sx * xWheel, 0, az], [tw * 1.15, 0.065, r * 1.45], 'tire', { lod: 1 });
        } else {
          k.limb([xIn, wy, az], [xOut, wy, az], wr, 'tire', { lod: 2, seg: wSeg, caps: true });
        }
      } else {
        k.limb([xIn, wy, az], [xOut, wy, az], rimR, 'rust', { lod: 2, seg: wSeg, caps: true });
      }
      if (mid && !burnt) {
        // Recessed dark inner wheel barrel + bright alloy outer lip
        k.limb([xOut, wy, az], [sx * (xWheel + tw / 2 + 0.008), wy, az], rimR * 0.96, 'gun_metal', { lod: 1, seg: Math.min(wSeg, 12), caps: true });
      }
      if (near) {
        const faceX = sx * (xWheel + tw / 2 + 0.009);
        const rimMat = burnt ? 'soot' : (S.police ? 'gun_black' : 'chrome');
        // Smooth alloy rim lip ring (k.torus at LOD0)
        k.torus([faceX - sx * 0.002, wy, az], rimR * 0.88, 0.015, rimMat, { axis: 'x', lod: 0, seg: 14, tubeSeg: 4 });
        // Center hub cap + 5 alloy spokes
        k.limb([faceX, wy, az], [sx * (xWheel + tw / 2 + 0.022), wy, az], rimR * 0.28, burnt ? 'soot' : 'metal_dark', { lod: 0, seg: 8, caps: true });
        const spokeMat = burnt ? 'soot' : (S.police ? 'chrome' : 'chrome');
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2, sr = rimR * 0.85;
          k.limb([faceX + sx * 0.004, wy, az], [faceX + sx * 0.004, wy + Math.sin(a) * sr, az + Math.cos(a) * sr], 0.020, spokeMat, { lod: 0, seg: 5 });
        }
      }
    });
  };

  k.joint('steer_fl', { pivot: [xWheel, hubY, zf], axis: [0, 1, 0], kind: 'hinge', min: -35, max: 35, rest: wrecked ? 18 : 0 }, () => {
    drawWheel('wheel_fl', 1, zf, false);
  });
  k.joint('steer_fr', { pivot: [-xWheel, hubY, zf], axis: [0, 1, 0], kind: 'hinge', min: -35, max: 35, rest: wrecked ? 10 : 0 }, () => {
    drawWheel('wheel_fr', -1, zf, wrecked);
  });
  drawWheel('wheel_rl', 1, zr, false);
  drawWheel('wheel_rr', -1, zr, false);

  // ---- 9. STATE DETAILS (dirty / wrecked / abandoned dust & damage) ----
  if (dirty || abandoned) {
    if (mid) {
      for (const sx of [1, -1]) {
        k.box([sx * (xHalf + 0.016), Y(g + 0.035), (zr + zf) / 2], [0.04, 0.095, (zf - zr) * 0.62], dustMat, { lod: 1 });
      }
      if (abandoned) {
        for (const sx of [1, -1]) {
          k.profile([sx * (hoodW * 0.32), Y(0), 0], [
            [hoodZ[0] + 0.20, belt + 0.006],
            [hoodZ[1] - 0.16, hoodFrontY + 0.016],
            [hoodZ[1] - 0.16, hoodFrontY + 0.026],
            [hoodZ[0] + 0.20, belt + 0.016],
          ], hoodW * 0.22, dustMat, { lod: 1, rotY: -90 });
        }
        if (!S.police) {
          k.box([0, Y(H + 0.028), roofZc], [roofW * 0.62, 0.010, roofLen * 0.56], dustMat, { lod: 1 });
        }
      }
    }
    if (near && dirty) {
      k.box([0, Y(g - 0.005), L / 2 + 0.078], [W * 0.72, 0.042, 0.024], dustMat, { lod: 0 });
    }
  }
  if (wrecked && mid) {
    k.box([xHalf + 0.016, Y(belt - 0.24), fNoseZc - 0.18], [0.04, 0.14, 0.48], 'rust', { lod: 1 });
    k.box([-(xHalf + 0.016), Y(belt - 0.28), fNoseZc - 0.05], [0.04, 0.16, 0.52], 'metal_dark', { lod: 1 });
  }

  // ---- 10. ANCHORS (EMITTED IDENTICALLY AT EVERY LOD!) ----
  k.point('seat_driver', [xSeat, yCushion + 0.10, zFrontSeat], [0, 0, 1]);
  k.point('seat_front', [-xSeat, yCushion + 0.10, zFrontSeat], [0, 0, 1]);
  k.point('seat_rear_l', [xSeat, yCushion + 0.10, zRearSeat], [0, 0, 1]);
  k.point('seat_rear_r', [-xSeat, yCushion + 0.10, zRearSeat], [0, 0, 1]);

  const enterFLz = (doorF[0] + doorF[1]) / 2;
  const enterRLz = (doorR[0] + doorR[1]) / 2;
  k.point('enter_fl', [xHalf + 0.55, 0, enterFLz], [-1, 0, 0]);
  k.point('enter_fr', [-(xHalf + 0.55), 0, enterFLz], [1, 0, 0]);
  k.point('enter_rl', [xHalf + 0.55, 0, enterRLz], [-1, 0, 0]);
  k.point('enter_rr', [-(xHalf + 0.55), 0, enterRLz], [1, 0, 0]);

  const hx = W * 0.34, hy = Y(hoodFrontY - 0.13);
  const tx = W * 0.34, ty = Y(trunkRearY - 0.15);
  k.point('light_head_l', [hx, hy, L / 2 + 0.02], [0, 0, 1], { kind: 'light', cone: 34 });
  k.point('light_head_r', [-hx, hy, L / 2 + 0.02], [0, 0, 1], { kind: 'light', cone: 34 });
  k.point('light_tail_l', [tx, ty, -L / 2 - 0.02], [0, 0, -1], { kind: 'light', cone: 60 });
  k.point('light_tail_r', [-tx, ty, -L / 2 - 0.02], [0, 0, -1], { kind: 'light', cone: 60 });

  k.point('exhaust', [-0.46, Y(g + 0.03), -L / 2 - 0.06], [0, 0, -1]);
  k.point('trunk', [0, Y(g + 0.15), (rTailZ1 + trunkZ[1]) / 2], [0, 1, 0]);

  if (S.police) {
    const lbZ = (roofZ[0] + roofZ[1]) / 2 + 0.08;
    k.point('light_roof', [0, Y(H + 0.13), lbZ], [0, 1, 0], { kind: 'light', cone: 180 });
  }
}
