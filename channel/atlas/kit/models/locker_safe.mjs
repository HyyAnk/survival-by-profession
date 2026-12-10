// Ground fixture (kit v2, docs/item-models.md): Metal lockers, gun locker, safe & glass display case.
// Frame: ground fixture — origin = [0, 0, 0] centre of footprint on y = 0, front faces +Z, +X = right seen from front.
// Anchors: front (+0.9 m), use (on latch/handle inside door joint), inside (interior shelf/rack space).
export const meta = {
  id: 'locker_safe',
  kit: 2,
  group: 'fixture',
  title: 'Metal lockers, safe & display case',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['metal_locker', 'gun_locker', 'safe', 'display_case'] },
    state: { list: ['closed', 'locked', 'broken'] },
  },
  defaults: { variant: 'metal_locker', state: 'closed', seed: 1 },
  anchors: ['front', 'use', 'inside'],
  samples: [
    { name: 'metal locker, closed', variant: 'metal_locker', state: 'closed', seed: 1 },
    { name: 'gun locker, closed', variant: 'gun_locker', state: 'closed', seed: 2 },
    { name: 'safe, locked', variant: 'safe', state: 'locked', seed: 3 },
    { name: 'display case, closed', variant: 'display_case', state: 'closed', seed: 4 },
    { name: 'gun locker, broken', variant: 'gun_locker', state: 'broken', seed: 5 },
    { name: 'display case, broken', variant: 'display_case', state: 'broken', seed: 6 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod];
  const variant = p.variant || 'metal_locker';
  const st = p.state || 'closed';

  // Seeded choices made identically across all LODs before variant dispatch
  const lockerMat = k.pick(['metal', 'car_6', 'car_2', 'gun_metal'], 'locker finish');
  const gunLockerMat = k.pick(['olive', 'gun_black', 'metal_dark'], 'gun locker finish');
  const gunRackMat = k.pick(['wood_stock', 'gun_black', 'olive'], 'gun rack finish');
  const safeMat = k.pick(['gun_metal', 'metal_dark', 'gun_black'], 'safe steel');
  const safeCarpetMat = k.pick(['tan', 'fabric', 'olive'], 'safe lining');
  const caseBaseMat = k.pick(['wood', 'wood_stock', 'metal_dark'], 'display plinth');
  const caseFrameMat = k.pick(['chrome', 'metal', 'gun_metal'], 'display frame');
  const hasHanger = k.chance(0.55, 'locker coat hanger');

  const ctx = {
    seg,
    st,
    isClosed: st === 'closed',
    isLocked: st === 'locked',
    isBroken: st === 'broken',
    lockerMat,
    gunLockerMat,
    gunRackMat,
    safeMat,
    safeCarpetMat,
    caseBaseMat,
    caseFrameMat,
    hasHanger,
  };

  k.point('front', [0, 0, 0.9], [0, 0, -1]);

  ({
    metal_locker: buildMetalLocker,
    gun_locker: buildGunLocker,
    safe: buildSafe,
    display_case: buildDisplayCase,
  })[variant]?.(k, ctx);
}

// -----------------------------------------------------------------------------
// Shared helpers
// -----------------------------------------------------------------------------

// Heavy brass padlock + steel hasp bar engaged across a front-facing latch
function drawPadlock(k, x, y, z, seg) {
  // Hasp bar & staple plate (LOD1+)
  k.box([x - 0.016, y + 0.010, z], [0.056, 0.024, 0.012], 'gun_metal', { lod: 1 });
  // Padlock brass body (LOD1+)
  k.box([x, y - 0.044, z + 0.010], [0.042, 0.046, 0.022], 'brass', { lod: 1 });
  // Curved steel shackle (LOD1+)
  const sSeg = Math.min(seg, 6);
  k.limb([x - 0.012, y, z + 0.010], [x - 0.012, y + 0.024, z + 0.010], 0.005, 'chrome', { lod: 1, seg: sSeg });
  k.limb([x + 0.012, y, z + 0.010], [x + 0.012, y + 0.024, z + 0.010], 0.005, 'chrome', { lod: 1, seg: sSeg });
  k.limb([x - 0.012, y + 0.024, z + 0.010], [x + 0.012, y + 0.024, z + 0.010], 0.005, 'chrome', { lod: 1, seg: sSeg });
  // Keyhole slot dot at bottom of padlock (LOD0)
  if (k.lod === 0) {
    k.box([x, y - 0.040, z + 0.022], [0.008, 0.016, 0.008], 'gun_black', { lod: 0, skip: ['-z'] });
  }
}

// Exterior barrel hinge knuckles along a vertical hinge line
function drawHingeKnuckles(k, hx, hz, ys, r, h, mat, seg, broken = false) {
  if (k.lod !== 0) return;
  for (let i = 0; i < ys.length; i++) {
    if (broken && i === ys.length - 1) continue;
    k.limb([hx, ys[i] - h / 2, hz], [hx, ys[i] + h / 2, hz], r, mat, { lod: 0, seg: Math.min(seg, 6) });
  }
}

// -----------------------------------------------------------------------------
// 1. METAL LOCKER — tall steel locker [0.45, 1.85, 0.50]
// -----------------------------------------------------------------------------
function buildMetalLocker(k, c) {
  const { seg, isLocked, isBroken, lockerMat, hasHanger } = c;
  const body = lockerMat;
  const trim = isBroken ? 'rust' : 'gun_metal';
  const W = 0.45, H = 1.85, D = 0.50;
  const t = 0.020, doorT = 0.022, baseH = 0.085;
  const sideD = D - t - doorT; // 0.458
  const sideZ = (-D / 2 + t + (D / 2 - doorT)) / 2; // -0.001

  // 5-wall hollow steel cabinet at LOD2 (40 tris)
  // Back wall full height
  k.box([0, 0, -D / 2 + t / 2], [W, H, t], body, { lod: 2, skip: ['-y'] });
  // Recessed base plinth (toe-kick recessed 4 cm back from door front)
  k.box([0, 0, -0.015], [W, baseH, 0.430], trim, { lod: 2, skip: ['-y', '-z'] });
  // Top roof slab
  k.box([0, H - t, sideZ], [W, t, sideD], body, { lod: 2, skip: ['-z'] });
  // Left & right side walls between base and top
  k.box([-W / 2 + t / 2, baseH, sideZ], [t, H - baseH - t, sideD], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  k.box([W / 2 - t / 2, baseH, sideZ], [t, H - baseH - t, sideD], body, { lod: 2, skip: ['-y', '+y', '-z'] });

  // Interior floor sill & shelves (LOD1 / LOD0 — visible when door opens)
  k.box([0, baseH - 0.018, 0.214], [W - t * 2 - 0.004, 0.018, 0.028], body, { lod: 1, skip: ['-z', '+x', '-x'] });
  // Top hat shelf at y = 1.50
  k.box([0, 1.50, sideZ], [W - t * 2 - 0.002, 0.018, sideD - 0.016], body, { lod: 1, skip: ['+x', '-x', '-z'] });
  // Lower shoe shelf at y = 0.30
  k.box([0, 0.30, sideZ], [W - t * 2 - 0.002, 0.016, sideD - 0.016], body, { lod: 1, skip: ['+x', '-x', '-z'] });

  if (k.lod === 0) {
    // Interior chrome coat rod + hooks
    k.limb([-0.195, 1.44, 0.0], [0.195, 1.44, 0.0], 0.007, 'chrome', { lod: 0, seg: 6 });
    for (const hx of [-0.10, 0.10]) {
      k.limb([hx, 1.38, -0.228], [hx, 1.38, -0.195], 0.005, 'chrome', { lod: 0, seg: 6 });
      k.limb([hx, 1.38, -0.195], [hx, 1.405, -0.190], 0.005, 'chrome', { lod: 0, seg: 6 });
    }
    if (hasHanger) {
      k.limb([0, 1.44, 0.0], [0, 1.38, 0.0], 0.004, 'metal', { lod: 0, seg: 4 });
      k.limb([0, 1.38, 0.0], [-0.13, 1.30, 0.0], 0.004, 'metal', { lod: 0, seg: 4 });
      k.limb([0, 1.38, 0.0], [0.13, 1.30, 0.0], 0.004, 'metal', { lod: 0, seg: 4 });
      k.limb([-0.13, 1.30, 0.0], [0.13, 1.30, 0.0], 0.004, 'metal', { lod: 0, seg: 4 });
    }
    // Interior door-stop jamb flange on right inner edge
    k.box([W / 2 - t - 0.008, baseH, 0.216], [0.016, H - baseH - t, 0.014], 'metal_dark', { lod: 0, skip: ['+y', '-y', '+x'] });
  }

  // Broken pry scars on right cabinet jamb
  if (isBroken) {
    k.box([0.214, 0.86, 0.222], [0.022, 0.18, 0.020], 'rust', { lod: 1, rotY: 12 });
    k.box([0.210, 0.90, 0.226], [0.018, 0.12, 0.018], 'soot', { lod: 0 });
  }

  k.point('inside', [0, 0.96, 0.0], [0, 0, 1]);

  // Hinged steel front door (pivots outward from left edge toward +Z, 0..110°)
  k.joint('door', { pivot: [-0.222, 0.955, 0.244], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 110, rest: isBroken ? 35 : 0 }, () => {
    const doorBox = k.box([0, 0.088, D / 2 - doorT / 2], [0.444, 1.738, doorT], body, { lod: 2 });

    // Upper & lower louver ventilation ribs (proud >= 9 mm of door +Z = 0.250)
    const nLouvers = k.lod === 0 ? 5 : 2;
    const stepL = k.lod === 0 ? 0.028 : 0.075;
    for (let i = 0; i < nLouvers; i++) {
      const lyTop = 1.56 + i * stepL;
      const lyBot = 0.20 + i * stepL;
      k.box([0, lyTop, 0.2545], [0.28, 0.010, 0.009], 'gun_metal', { lod: 1, skip: ['-z'], rotX: isBroken && i === 0 ? -16 : 0 });
      k.box([0, lyBot, 0.2545], [0.28, 0.010, 0.009], 'gun_metal', { lod: 1, skip: ['-z'] });
    }

    // Blank solid-colour ID plate band (no text/numbers)
    k.panel(doorBox, '+z', { x: 0, y: 1.38, w: 0.076, h: 0.028 }, 'metal', { lod: 0, proud: 0.009 });

    // Recessed handle pocket + chrome pull handle on right edge
    k.box([0.155, 0.87, 0.2545], [0.052, 0.145, 0.009], 'gun_black', { lod: 1, skip: ['-z'] });
    if (!isBroken) {
      k.limb([0.155, 0.905, 0.259], [0.155, 0.905, 0.280], 0.007, 'chrome', { lod: 1, seg: Math.min(seg, 6) });
      k.limb([0.155, 0.975, 0.259], [0.155, 0.975, 0.280], 0.007, 'chrome', { lod: 1, seg: Math.min(seg, 6) });
      k.limb([0.155, 0.905, 0.280], [0.155, 0.975, 0.280], 0.007, 'chrome', { lod: 1, seg: Math.min(seg, 6) });
    } else {
      // Twisted/bent broken pull handle + pry-scarred door edge
      k.limb([0.155, 0.975, 0.259], [0.125, 0.895, 0.282], 0.007, 'rust', { lod: 1, seg: Math.min(seg, 6) });
      k.panel(doorBox, '+z', { x: 0.04, y: 0.84, w: 0.14, h: 0.20 }, 'soot', { lod: 1, proud: 0.010 });
      k.panel(doorBox, '+z', { x: 0.14, y: 0.54, w: 0.11, h: 0.18 }, 'rust', { lod: 0, proud: 0.010 });
    }

    // Padlock staple + padlock in locked state
    k.box([0.192, 0.930, 0.259], [0.014, 0.026, 0.016], 'chrome', { lod: 0, skip: ['-z'] });
    if (isLocked) {
      drawPadlock(k, 0.192, 0.945, 0.268, seg);
    }

    drawHingeKnuckles(k, -0.222, 0.250, [0.24, 0.95, 1.66], 0.007, 0.055, 'gun_metal', seg, isBroken);
    k.point('use', [0.160, 0.940, 0.282], [0, 0, -1]);
  });
}

// -----------------------------------------------------------------------------
// 2. GUN LOCKER — heavy tactical arms cabinet [0.75, 1.65, 0.50]
// -----------------------------------------------------------------------------
function buildGunLocker(k, c) {
  const { seg, isLocked, isBroken, gunLockerMat, gunRackMat } = c;
  const body = gunLockerMat;
  const trim = isBroken ? 'rust' : 'gun_metal';
  const W = 0.75, H = 1.65, D = 0.50;
  const t = 0.032, doorT = 0.036, baseH = 0.060;
  const sideD = D - t - doorT; // 0.432
  const sideZ = (-D / 2 + t + (D / 2 - doorT)) / 2; // -0.002

  // 5-wall heavy steel shell at LOD2 (40 tris)
  k.box([0, 0, -D / 2 + t / 2], [W, H, t], body, { lod: 2, skip: ['-y'] });
  k.box([0, 0, sideZ], [W, baseH, sideD], trim, { lod: 2, skip: ['-y', '-z'] });
  k.box([0, H - t, sideZ], [W, t, sideD], body, { lod: 2, skip: ['-z'] });
  k.box([-W / 2 + t / 2, baseH, sideZ], [t, H - baseH - t, sideD], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  k.box([W / 2 - t / 2, baseH, sideZ], [t, H - baseH - t, sideD], body, { lod: 2, skip: ['-y', '+y', '-z'] });

  // Interior top ammo shelf + scalloped gun rack (LOD1 / LOD0)
  k.box([0, 1.28, sideZ - 0.012], [W - t * 2 - 0.002, 0.024, sideD - 0.024], 'metal_dark', { lod: 1, skip: ['+x', '-x', '-z'] });
  // Scalloped wood/foam barrel rest bar along back interior wall
  k.box([0, 0.88, -0.172], [W - t * 2 - 0.002, 0.044, 0.088], gunRackMat, { lod: 1, skip: ['-z', '+x', '-x'] });
  // Interior rubber butt-stock pad on floor
  k.box([0, baseH, -0.055], [W - t * 2 - 0.004, 0.018, 0.300], 'rubber', { lod: 1, skip: ['-y', '+x', '-x', '-z'] });

  if (k.lod === 0) {
    // 6 forward-projecting scalloped rest teeth forming 5 rifle barrel bays
    for (let i = 0; i < 6; i++) {
      const rx = -0.28 + i * 0.112;
      k.box([rx, 0.88, -0.105], [0.026, 0.044, 0.046], gunRackMat, { lod: 0, skip: ['-z'] });
      k.box([rx, baseH + 0.018, -0.055], [0.020, 0.026, 0.280], gunRackMat, { lod: 0, skip: ['-y'] });
    }
    // Top shelf lip + two plain solid-colour ammo cans inside
    k.box([0, 1.304, 0.186], [W - t * 2 - 0.004, 0.026, 0.014], 'gun_metal', { lod: 0, skip: ['+x', '-x'] });
    k.box([-0.18, 1.304, -0.02], [0.22, 0.14, 0.15], 'olive', { lod: 0, skip: ['-y'] });
    k.box([0.16, 1.304, 0.01], [0.16, 0.11, 0.12], 'tan', { lod: 0, skip: ['-y'], rotY: 8 });
  }

  if (isBroken) {
    k.box([0.340, 0.72, 0.202], [0.030, 0.24, 0.026], 'rust', { lod: 1, rotY: 14 });
    k.box([0.335, 0.84, 0.208], [0.024, 0.16, 0.020], 'soot', { lod: 0 });
  }

  k.point('inside', [0, 0.85, 0.0], [0, 0, 1]);

  // Heavy flanged steel door (pivots outward from left edge, 0..115°)
  k.joint('door', { pivot: [-0.365, 0.835, 0.232], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 115, rest: isBroken ? 35 : 0 }, () => {
    const doorBox = k.box([0, 0.062, D / 2 - doorT / 2], [0.742, 1.552, doorT], body, { lod: 2 });

    // Raised heavy outer perimeter flange bars on door +Z face (proud 12 mm of z = 0.250)
    k.box([0, 1.554, 0.256], [0.736, 0.056, 0.012], trim, { lod: 1, skip: ['-z'] });
    k.box([0, 0.064, 0.256], [0.736, 0.056, 0.012], trim, { lod: 1, skip: ['-z'] });
    k.box([-0.340, 0.120, 0.256], [0.056, 1.434, 0.012], trim, { lod: 1, skip: ['-z', '+y', '-y'] });
    k.box([0.340, 0.120, 0.256], [0.056, 1.434, 0.012], trim, { lod: 1, skip: ['-z', '+y', '-y'] });

    // Interior locking bolts along right door edge + rear bolt-linkage bar
    const boltThrow = isLocked ? 0.024 : 0.012;
    for (const by of [0.34, 0.83, 1.32]) {
      k.limb([0.360, by, 0.228], [0.371 + boltThrow, by, 0.228], 0.013, 'chrome', { lod: 1, seg: Math.min(seg, 8) });
    }
    if (k.lod === 0) {
      k.box([0.315, 0.28, 0.205], [0.022, 1.12, 0.010], 'metal', { lod: 0, skip: ['+z'] });
    }

    // Cam lock cylinder above handle
    k.box([0.22, 0.94, 0.256], [0.052, 0.052, 0.012], 'gun_metal', { lod: 1, skip: ['-z'] });
    k.limb([0.22, 0.966, 0.262], [0.22, 0.966, 0.274], 0.016, 'brass', { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.box([0.22, 0.958, 0.276], [0.008, 0.016, 0.008], 'gun_black', { lod: 0, skip: ['-z'] });
    }

    // Nested 3-spoke lever handle on door face
    k.joint('handle', { pivot: [0.22, 0.80, 0.276], axis: [0, 0, -1], kind: 'hinge', min: 0, max: 90, rest: isBroken ? 28 : 0 }, () => {
      k.limb([0.22, 0.80, 0.250], [0.22, 0.80, 0.284], 0.024, 'gun_metal', { lod: 1, seg: Math.min(seg, 8) });
      const angles = isBroken ? [0, 130] : [0, 120, 240];
      for (const deg of angles) {
        const rad = (deg * Math.PI) / 180;
        const sx = 0.22 + 0.088 * Math.cos(rad);
        const sy = 0.80 + 0.088 * Math.sin(rad);
        k.limb([0.22, 0.80, 0.278], [sx, sy, 0.278], 0.009, isBroken ? 'rust' : 'chrome', { lod: 1, seg: Math.min(seg, 6) });
        if (k.lod === 0) {
          k.ball([sx, sy, 0.278], 0.014, isBroken ? 'rust' : 'chrome', { lod: 0 });
        }
      }
    });

    if (isLocked) {
      drawPadlock(k, 0.295, 0.85, 0.270, seg);
    }

    if (isBroken) {
      k.panel(doorBox, '+z', { x: 0.22, y: 0.46, w: 0.14, h: 0.24 }, 'soot', { lod: 1, proud: 0.011 });
      k.panel(doorBox, '+z', { x: -0.10, y: 0.36, w: 0.22, h: 0.16 }, 'rust', { lod: 0, proud: 0.011 });
    }

    drawHingeKnuckles(k, -0.365, 0.252, [0.24, 0.83, 1.42], 0.010, 0.075, 'gun_metal', seg, isBroken);
    k.point('use', [0.22, 0.80, 0.288], [0, 0, -1]);
  });
}

// -----------------------------------------------------------------------------
// 3. SAFE — thick-walled floor safe on corner feet [0.55, 0.72, 0.52]
// -----------------------------------------------------------------------------
function buildSafe(k, c) {
  const { seg, isLocked, isBroken, safeMat, safeCarpetMat } = c;
  const body = safeMat;
  const W = 0.55, H = 0.72, D = 0.52;
  const footH = 0.032, t = 0.055, doorT = 0.058;
  const bodyH = H - footH; // 0.688
  const collarD = D - t; // 0.465
  const collarZ = t / 2; // 0.0275

  // 4 heavy steel corner feet resting on y = 0 (LOD1)
  for (const fx of [-0.220, 0.220]) {
    for (const fz of [-0.200, 0.200]) {
      k.box([fx, 0, fz], [0.080, footH, 0.080], 'gun_black', { lod: 1, skip: ['-y', '+y'] });
    }
  }

  // Thick-walled 5-wall vault shell at LOD2 (44 tris)
  // Back slab
  k.box([0, footH, -D / 2 + t / 2], [W, bodyH, t], body, { lod: 2 });
  // Bottom & top thick steel slabs extending forward to +D/2
  k.box([0, footH, collarZ], [W, t, collarD], body, { lod: 2, skip: ['-z'] });
  k.box([0, H - t, collarZ], [W, t, collarD], body, { lod: 2, skip: ['-z'] });
  // Left & right thick walls between bottom and top
  k.box([-W / 2 + t / 2, footH + t, collarZ], [t, bodyH - t * 2, collarD], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  k.box([W / 2 - t / 2, footH + t, collarZ], [t, bodyH - t * 2, collarD], body, { lod: 2, skip: ['-y', '+y', '-z'] });

  // Interior carpet-lined floor, shelf & back wall (LOD1 / LOD0)
  const inW = W - t * 2 - 0.004; // 0.436
  const inZ = -0.008;
  const inD = collarD - doorT - 0.020; // 0.387
  k.box([0, footH + t, inZ], [inW, 0.012, inD], safeCarpetMat, { lod: 1, skip: ['-y', '+x', '-x', '-z'] });
  // Carpet-lined interior divider shelf at y = 0.36
  k.box([0, 0.355, inZ - 0.006], [inW, 0.016, inD - 0.012], 'metal_dark', { lod: 1, skip: ['+x', '-x', '-z'] });
  k.box([0, 0.371, inZ - 0.006], [inW, 0.010, inD - 0.012], safeCarpetMat, { lod: 1, skip: ['-y', '+x', '-x', '-z'] });

  if (k.lod === 0) {
    k.box([0, footH + t + 0.012, -D / 2 + t + 0.006], [inW, bodyH - t * 2 - 0.012, 0.012], safeCarpetMat, { lod: 0, skip: ['-z', '+x', '-x'] });
    // Bolt receiver strike bar inside right jamb
    k.box([W / 2 - t - 0.006, footH + t + 0.04, 0.215], [0.012, bodyH - t * 2 - 0.08, 0.024], 'gun_black', { lod: 0, skip: ['+x'] });
  }

  if (isBroken) {
    k.box([0.236, 0.24, 0.235], [0.026, 0.20, 0.026], 'rust', { lod: 1, rotY: 10 });
    k.box([0.232, 0.32, 0.254], [0.020, 0.14, 0.020], 'soot', { lod: 0, rotY: -14 });
  }

  k.point('inside', [0, 0.44, -0.02], [0, 0, 1]);

  // Inset thick slab safe door (pivots outward from left edge, 0..110°)
  k.joint('door', { pivot: [-0.218, 0.376, 0.254], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 110, rest: isBroken ? 35 : 0 }, () => {
    const doorBox = k.box([0, footH + t + 0.002, 0.225], [0.436, 0.574, doorT], body, { lod: 2 });

    // Chrome locking bolts along right door edge (visibly thrown in locked state)
    const boltThrow = isLocked ? 0.026 : 0.014;
    for (const by of [0.20, 0.376, 0.55]) {
      k.limb([0.204, by, 0.220], [0.218 + boltThrow, by, 0.220], 0.015, 'chrome', { lod: 1, seg: Math.min(seg, 8) });
    }
    if (k.lod === 0) {
      // Top vertical locking bolt + inner door bolt mechanism cover plate
      k.limb([0.14, 0.648, 0.220], [0.14, 0.663 + boltThrow * 0.6, 0.220], 0.013, 'chrome', { lod: 0, seg: 6 });
      k.box([0, 0.14, 0.191], [0.36, 0.48, 0.010], 'gun_black', { lod: 0, skip: ['+z'] });
    }

    // Combination dial assembly on upper door face (z = 0.254 front)
    k.box([0, 0.445, 0.259], [0.094, 0.094, 0.010], 'brass', { lod: 1, skip: ['-z'] });
    k.limb([0, 0.492, 0.264], [0, 0.492, 0.288], 0.032, isBroken ? 'soot' : 'gun_black', { lod: 1, seg: Math.min(seg, 10) });
    if (k.lod === 0) {
      k.limb([0, 0.492, 0.286], [0, 0.492, 0.296], 0.018, 'chrome', { lod: 0, seg: 8 });
      k.box([0, 0.530, 0.268], [0.008, 0.014, 0.008], 'plastic_red', { lod: 0, skip: ['-z'] });
    }

    // Nested 3-spoke vault handle
    k.joint('handle', { pivot: [0.085, 0.265, 0.284], axis: [0, 0, -1], kind: 'hinge', min: 0, max: 90, rest: isBroken ? 32 : 0 }, () => {
      k.limb([0.085, 0.265, 0.254], [0.085, 0.265, 0.294], 0.026, 'chrome', { lod: 1, seg: Math.min(seg, 8) });
      const spokeAngles = isBroken ? [30, 150] : [30, 150, 270];
      for (const deg of spokeAngles) {
        const rad = (deg * Math.PI) / 180;
        const sx = 0.085 + 0.092 * Math.cos(rad);
        const sy = 0.265 + 0.092 * Math.sin(rad);
        k.limb([0.085, 0.265, 0.286], [sx, sy, 0.286], 0.009, isBroken ? 'rust' : 'chrome', { lod: 1, seg: Math.min(seg, 6) });
        if (k.lod === 0) {
          k.ball([sx, sy, 0.286], 0.015, isBroken ? 'rust' : 'chrome', { lod: 0 });
        }
      }
    });

    if (isLocked) {
      drawPadlock(k, 0.165, 0.39, 0.268, seg);
    }

    if (isBroken) {
      k.panel(doorBox, '+z', { x: 0.12, y: 0.24, w: 0.16, h: 0.26 }, 'soot', { lod: 1, proud: 0.011 });
      k.panel(doorBox, '+z', { x: -0.06, y: 0.08, w: 0.18, h: 0.12 }, 'rust', { lod: 0, proud: 0.011 });
    }

    // Heavy external vault hinges on left collar edge
    drawHingeKnuckles(k, -0.222, 0.260, [0.19, 0.56], 0.014, 0.068, 'gun_metal', seg, isBroken);
    k.point('use', [0.085, 0.265, 0.298], [0, 0, -1]);
  });
}

// -----------------------------------------------------------------------------
// 4. DISPLAY CASE — museum/shopfront glass counter case [1.20, 1.05, 0.55]
// -----------------------------------------------------------------------------
function buildDisplayCase(k, c) {
  const { seg, isLocked, isBroken, caseBaseMat, caseFrameMat } = c;
  const plinthMat = caseBaseMat;
  const frameMat = isBroken ? 'rust' : caseFrameMat;
  const glassMat = isBroken ? 'glass_dark' : 'glass_clear';
  const W = 1.20, H = 1.05, D = 0.55;
  const baseH = 0.36;

  // Lower solid plinth/cabinet resting on y = 0 (LOD2 = 10 tris)
  k.box([0, 0, 0], [W, baseH, D], plinthMat, { lod: 2, skip: ['-y'] });

  // See-through glass vitrine shell at LOD2 (inset 12 mm inside corner chrome struts -> zero z-fighting)
  // Top glass cap (12 tris)
  k.box([0, 1.028, 0], [1.176, 0.016, 0.526], glassMat, { lod: 2 });
  // Left & right glass sides (6 tris each = 12 tris)
  k.box([-0.582, baseH, -0.008], [0.014, 0.668, 0.512], glassMat, { lod: 2, skip: ['+y', '-y', '-z'] });
  k.box([0.582, baseH, -0.008], [0.014, 0.668, 0.512], glassMat, { lod: 2, skip: ['+y', '-y', '-z'] });
  // Back glass wall (8 tris)
  k.box([0, baseH, -0.262], [1.176, 0.668, 0.014], glassMat, { lod: 2, skip: ['+y', '-y'] });
  // Total fixed LOD2 = 42 tris (+ 12 door glass = 54 <= 60)

  // Chrome/aluminum outer frame struts & top rails (LOD1 & LOD0, clear of glass by >= 9 mm)
  for (const fx of [-0.585, 0.585]) {
    for (const fz of [-0.260, 0.260]) {
      k.box([fx, baseH, fz], [0.030, 0.690, 0.030], frameMat, { lod: 1, skip: ['-y'] });
    }
  }
  // Top perimeter frame rails around top glass cap
  k.box([0, 1.026, 0.260], [1.140, 0.024, 0.030], frameMat, { lod: 1, skip: ['+x', '-x'] });
  k.box([0, 1.026, -0.260], [1.140, 0.024, 0.030], frameMat, { lod: 1, skip: ['+x', '-x'] });
  k.box([-0.585, 1.026, 0], [0.030, 0.024, 0.490], frameMat, { lod: 1, skip: ['+z', '-z'] });
  k.box([0.585, 1.026, 0], [0.030, 0.024, 0.490], frameMat, { lod: 1, skip: ['+z', '-z'] });

  // Two interior glass shelves + display plinth cushions (LOD1 / LOD0)
  for (const sy of [0.58, 0.80]) {
    k.box([0, sy, -0.006], [1.12, 0.014, 0.45], 'glass_clear', { lod: 1 });
    if (k.lod === 0) {
      for (const bx of [-0.54, 0.54]) {
        for (const bz of [-0.18, 0.16]) {
          k.box([bx, sy - 0.014, bz], [0.028, 0.014, 0.024], frameMat, { lod: 0 });
        }
      }
    }
  }

  if (k.lod === 0) {
    // Lower plinth trim collar & recessed dark toe-kick band
    k.box([0, 0.332, 0], [1.218, 0.018, 0.568], frameMat, { lod: 0 });
    k.box([0, 0, 0.278], [1.16, 0.055, 0.012], 'gun_black', { lod: 0, skip: ['-y', '-z'] });
    // Two museum velvet display risers on interior deck & lower shelf
    k.box([-0.26, 0.360, 0.0], [0.22, 0.036, 0.18], 'fabric', { lod: 0, skip: ['-y'] });
    k.box([0.24, 0.594, -0.02], [0.18, 0.032, 0.16], 'fabric', { lod: 0, skip: ['-y'] });
  }

  // Shattered glass shards & pry scars in broken state
  if (isBroken) {
    k.box([0.28, 0.86, 0.22], [0.22, 0.14, 0.014], 'glass_dark', { lod: 1, rotY: 22, rotZ: -18 });
    k.box([0.42, 0.62, 0.24], [0.16, 0.18, 0.014], 'glass_dark', { lod: 1, rotY: -18, rotX: 16 });
    k.box([0.36, 0.37, 0.16], [0.18, 0.014, 0.14], 'glass_dark', { lod: 0, rotY: 32 });
    k.box([0.56, 0.42, 0.274], [0.044, 0.14, 0.020], 'soot', { lod: 1, rotY: 12 });
    k.box([0.48, 0.335, 0.278], [0.14, 0.040, 0.018], 'rust', { lod: 0, rotY: -8 });
  }

  k.point('inside', [0, 0.68, 0.0], [0, 0, 1]);

  // Hinged front glass access door (pivots outward from left chrome strut, 0..100°)
  k.joint('door', { pivot: [-0.568, 0.695, 0.262], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 100, rest: isBroken ? 35 : 0 }, () => {
    // Glass door pane (LOD2 = 12 tris)
    k.box([0, 0.376, 0.258], [1.132, 0.638, 0.014], glassMat, { lod: 2 });

    // Chrome vertical door stiles (left & right, wrap around glass thickness 14 mm -> 30 mm)
    k.box([-0.556, 0.376, 0.258], [0.024, 0.638, 0.030], frameMat, { lod: 1 });
    k.box([0.556, 0.376, 0.258], [0.024, 0.638, 0.030], frameMat, { lod: 1, rotY: isBroken ? 10 : 0 });

    // Chrome pull handle / cam lock on right stile
    k.limb([0.548, 0.695, 0.272], [0.548, 0.695, 0.292], 0.008, 'chrome', { lod: 1, seg: Math.min(seg, 6) });
    k.limb([0.548, 0.655, 0.292], [0.548, 0.735, 0.292], 0.008, 'chrome', { lod: 1, seg: Math.min(seg, 6) });
    k.box([0.556, 0.59, 0.276], [0.022, 0.026, 0.012], 'brass', { lod: 0, skip: ['-z'] });

    if (isLocked) {
      drawPadlock(k, 0.566, 0.60, 0.282, seg);
    }

    if (isBroken) {
      k.box([0.24, 0.54, 0.262], [0.24, 0.16, 0.014], 'glass_dark', { lod: 0, rotZ: 24 });
    }

    drawHingeKnuckles(k, -0.568, 0.272, [0.46, 0.92], 0.008, 0.044, 'chrome', seg, isBroken);
    k.point('use', [0.548, 0.695, 0.294], [0, 0, -1]);
  });
}
