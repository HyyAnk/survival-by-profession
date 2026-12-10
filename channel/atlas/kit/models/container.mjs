// Item model (kit v2, docs/item-models.md): Bucket / pot / drum family.
// Frame: held item — origin = grip_r [0, 0, 0], +Y = upright top, +Z = pour / front direction.
export const meta = {
  id: 'container',
  kit: 2,
  group: 'item',
  title: 'Bucket / pot / drum family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['bucket', 'cook_pot', 'jug', 'drum', 'tub'] },
    state: { list: ['empty', 'full', 'dented'] },
    fill: { min: 0, max: 1, step: 0.25 },
  },
  defaults: { variant: 'bucket', state: 'empty', fill: 0.8, seed: 1 },
  anchors: ['grip_r', 'spout', 'top'],
  samples: [
    { name: 'bucket, empty', variant: 'bucket', state: 'empty', seed: 1 },
    { name: 'cook pot, full', variant: 'cook_pot', state: 'full', fill: 0.8, seed: 2 },
    { name: 'jug', variant: 'jug', state: 'empty', seed: 3 },
    { name: 'drum (200L)', variant: 'drum', state: 'full', fill: 0.75, seed: 4 },
    { name: 'feed tub', variant: 'tub', state: 'empty', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [18, 12, 6][k.lod];
  const segFloor = [16, 10, 6][k.lod];
  const dented = p.state === 'dented';
  const fillLvl = p.state === 'full' ? Math.max(0.15, p.fill ?? 0.8) : 0;

  // Pick materials deterministically outside any k.lod branch
  const bucketMat = k.pick(['metal', 'plastic_red', 'plastic_blue', 'olive', 'plastic_yellow'], 'bucket mat');
  const bucketGripMat = k.pick(['wood_light', 'plastic_black'], 'bucket grip');
  const potMat = k.pick(['chrome', 'metal', 'plastic_red', 'gun_black'], 'pot mat');
  const jugMat = k.pick(['plastic_white', 'plastic_blue', 'tan'], 'jug mat');
  const jugCapMat = jugMat === 'tan' ? 'wood_stock' : jugMat === 'plastic_blue' ? 'plastic_white' : 'plastic_red';
  const tubMat = k.pick(['metal', 'rubber', 'plastic_green', 'plastic_black'], 'tub mat');

  const ctx = {
    seg,
    segFloor,
    dented,
    fillLvl,
    bucketMat,
    bucketGripMat,
    potMat,
    jugMat,
    jugCapMat,
    tubMat,
  };

  ({ bucket, cook_pot: cookPot, jug, drum, tub })[p.variant]?.(k, p, ctx);
}

// Ring of k.limb segments around [cx, y, cz] at radius r
function ring(k, cx, y, cz, r, tubeR, n, mat, { lod = 0, seg = 6, dentShift = null } = {}) {
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const d0 = dentShift ? dentShift(i) : [0, 0, 0];
    const d1 = dentShift ? dentShift((i + 1) % n) : [0, 0, 0];
    const p0 = [cx + r * Math.sin(a0) + d0[0], y + d0[1], cz + r * Math.cos(a0) + d0[2]];
    const p1 = [cx + r * Math.sin(a1) + d1[0], y + d1[1], cz + r * Math.cos(a1) + d1[2]];
    k.limb(p0, p1, tubeR, mat, { lod, seg, caps: false });
  }
}

// Ring wrapping cleanly outside a cylinder wall of radius rWall (chords never dip inside rWall)
function outerRing(k, cx, y, cz, rWall, tubeR, n, mat, opts = {}) {
  const rSafe = (rWall + tubeR * 0.25) / Math.cos(Math.PI / n);
  ring(k, cx, y, cz, rSafe, tubeR, n, mat, opts);
}

// Open-top vessel body: smooth outer wall (lod 2), solid floor (lod 2), tapered inner liner (lod 1),
// rolled top rim (lod 1/0), optional water cylinder inside (lod 1), and dented buckle/creases.
function vesselBody(k, {
  cx, yBot, cz, h, rBot, rTop, wallT = 0.008, rimR = 0.006,
  mat, innerMat, rimMat, dentMat = 'metal_dark',
  seg, segFloor, dented, fillLvl, hasLiner = true, rimLod = 1, linerSegMid = 10,
}) {
  const floorH = Math.min(0.016, h * 0.08);
  const yTop = yBot + h;
  const rTopUse = dented ? rTop * 0.985 : rTop;

  // LOD2 silhouette: outer/inner tapered wall (k.cyl with inner: true at LOD2 so open tops read from above) + floor
  k.cyl([cx, yBot, cz], rBot, h, mat, {
    lod: 2,
    seg,
    rTop: rTopUse,
    caps: false,
    inner: k.lod === 2 || !hasLiner,
  });
  k.cyl([cx, yBot, cz], rBot, floorH, mat, {
    lod: 2,
    seg: segFloor,
    ...(k.lod === 2 ? { rTop: 0, caps: false, inner: true } : {}),
  });

  // Inner tapered wall (LOD0 & LOD1) tucked safely inside outer wall so corners never poke through
  if (hasLiner && k.lod <= 1) {
    const nLiner = k.lod === 0 ? 16 : linerSegMid;
    const ha = Math.PI / nLiner;
    const rOutTop = (rTopUse - 0.004) * Math.cos(ha);
    const halfW = rOutTop * Math.tan(ha) + 0.0005;
    const rOutBotMax = Math.sqrt(Math.max(0.0004, (rBot - 0.004) * (rBot - 0.004) - halfW * halfW));
    const rOutBot = Math.min((rBot - 0.004) * Math.cos(ha), rOutBotMax);
    const rInTop = Math.max(0.01, rOutTop - wallT);
    const rInBot = Math.max(0.008, rOutBot - wallT);
    const linerH = h - floorH;
    const pts = [[rInBot, 0], [rOutBot, 0], [rOutTop, linerH], [rInTop, linerH]];
    for (let i = 0; i < nLiner; i++) {
      k.profile([cx, yBot + floorH, cz], pts, halfW * 2, innerMat, { lod: 1, rotY: (i * 360) / nLiner });
    }
  }

  // Rolled top rim collar (LOD1 cheaper seg, LOD0 smoother)
  if (k.lod <= rimLod) {
    const rimSeg = k.lod === 0 ? 16 : 10;
    const dentRim = dented ? (i) => (i === 1 || i === 2 ? [-0.014, -0.016, -0.016] : [0, 0, 0]) : null;
    ring(k, cx, yTop - rimR * 0.2, cz, (rTopUse - wallT * 0.25) / Math.cos(Math.PI / rimSeg), rimR, rimSeg, rimMat, {
      lod: rimLod,
      seg: k.lod === 0 ? 6 : 4,
      dentShift: dentRim,
    });
  }

  // Water inside when full
  if (fillLvl > 0.02) {
    const waterH = Math.max(0.015, (h - floorH - 0.014) * fillLvl);
    const tFrac = (floorH + waterH) / h;
    const rWaterBot = rBot - wallT - 0.008;
    const rWaterTop = rBot + (rTopUse - rBot) * tFrac - wallT - 0.008;
    k.cyl([cx, yBot + floorH + 0.002, cz], Math.max(0.02, rWaterBot), waterH, 'liquid_water', {
      lod: 1,
      seg: segFloor,
      rTop: Math.max(0.02, rWaterTop),
    });
  }

  // Dented visual: buckled front-right (+X, +Z) crease & dented lip visible from hero angle
  if (dented) {
    const rMid = (rBot + rTopUse) * 0.5;
    k.limb(
      [cx + rBot * 0.52, yBot + h * 0.22, cz + rBot * 0.78],
      [cx + rMid * 0.62, yBot + h * 0.78, cz + rMid * 0.68],
      Math.max(0.01, rTopUse * 0.1),
      dentMat,
      { lod: 1, seg: 6, rEnd: Math.max(0.008, rTopUse * 0.07) },
    );
    k.limb(
      [cx + rTopUse * 0.38, yTop - 0.018, cz + rTopUse * 0.78],
      [cx + rTopUse * 0.78, yTop - 0.022, cz + rTopUse * 0.42],
      rimR * 1.25,
      dentMat,
      { lod: 0, seg: 6 },
    );
    k.limb(
      [cx + rMid * 0.75, yBot + h * 0.42, cz + rMid * 0.56],
      [cx + rMid * 0.48, yBot + h * 0.56, cz + rMid * 0.80],
      Math.max(0.008, rTopUse * 0.065),
      dentMat,
      { lod: 0, seg: 6 },
    );
  }
}

// 1. BUCKET (0.30 × 0.30 × 0.30 m): tapered pail with swinging wire bail handle (grip_r = origin)
function bucket(k, p, { seg, segFloor, dented, fillLvl, bucketMat, bucketGripMat }) {
  const yBot = -0.30;
  const h = 0.235;
  const yTop = yBot + h; // -0.065
  const rBot = 0.112;
  const rTop = 0.145;
  const innerMat = bucketMat === 'metal' ? 'metal_dark' : bucketMat;
  const rimMat = bucketMat === 'metal' ? 'chrome' : bucketMat;
  const dentMat = bucketMat === 'metal' ? 'rust' : 'soot';

  vesselBody(k, {
    cx: 0, yBot, cz: 0, h, rBot, rTop, wallT: 0.007, rimR: 0.006,
    mat: bucketMat, innerMat, rimMat, dentMat,
    seg, segFloor, dented, fillLvl,
  });

  // Base chime ring & strengthening ribs (LOD0)
  outerRing(k, 0, yBot + 0.008, 0, rBot, 0.0045, 14, rimMat, { lod: 0, seg: 4 });
  if (bucketMat === 'metal') {
    outerRing(k, 0, yBot + h * 0.68, 0, rBot + (rTop - rBot) * 0.68, 0.0032, 14, 'chrome', { lod: 0, seg: 4 });
    outerRing(k, 0, yBot + h * 0.84, 0, rBot + (rTop - rBot) * 0.84, 0.0032, 14, 'chrome', { lod: 0, seg: 4 });
  }

  // Bail mounting ears at -X and +X on rim
  const earY = yTop - 0.005;
  const earX = rTop + 0.003;
  for (const sx of [-1, 1]) {
    k.box([sx * earX, earY - 0.012, 0], [0.008, 0.022, 0.022], 'metal_dark', { lod: 0 });
    k.limb([sx * (earX - 0.004), earY, 0], [sx * (earX + 0.008), earY, 0], 0.005, 'chrome', { lod: 0, seg: 6 });
  }

  // Swinging wire bail handle: 3-segment arch at all LODs + comfort roller grip at LOD0
  const bailSkew = dented ? 0.015 : 0;
  k.joint('handle', { pivot: [0, earY, 0], axis: [1, 0, 0], kind: 'hinge', min: -80, max: 80, rest: 0 }, () => {
    const s = [10, 6, 4][k.lod];
    k.limb([-earX - 0.004, earY, 0], [-0.075, -0.002 + bailSkew, 0], 0.0035, 'chrome', { lod: 2, seg: s, caps: false });
    k.limb([-0.075, -0.002 + bailSkew, 0], [0.075, -0.002 - bailSkew * 0.5, 0], 0.0035, 'chrome', { lod: 2, seg: s, caps: false });
    k.limb([0.075, -0.002 - bailSkew * 0.5, 0], [earX + 0.004, earY, 0], 0.0035, 'chrome', { lod: 2, seg: s, caps: false });
    k.limb([-0.048, 0, 0], [0.048, 0, 0], 0.0095, bucketGripMat, { lod: 0, seg: 8 });
  });

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('spout', [0, yTop, rTop], [0, 0.35, 1]);
  k.point('top', [0, 0.006, 0], [0, 1, 0]);
}

// 2. COOK POT (0.30 × 0.18 × 0.30 m): stockpot with folding -Z handle (grip_r), side ears, and hinged lid
function cookPot(k, p, { segFloor, dented, fillLvl, potMat }) {
  const cz = 0.165;
  const yBot = -0.11;
  const h = 0.13;
  const yTop = yBot + h; // +0.02
  const rBot = 0.116;
  const rTop = 0.125;
  const accentMat = potMat === 'chrome' || potMat === 'metal' ? 'plastic_black' : 'chrome';

  vesselBody(k, {
    cx: 0, yBot, cz, h, rBot, rTop, wallT: 0.007, rimR: 0.005,
    mat: potMat, innerMat: 'metal_dark', rimMat: 'chrome', dentMat: 'metal_dark',
    seg: [18, 10, 6][k.lod], segFloor, dented, fillLvl, rimLod: 0, linerSegMid: 8,
  });

  // Heavy clad base ring (LOD0)
  k.cyl([0, yBot - 0.004, cz], rBot - 0.004, 0.006, 'metal_dark', { lod: 0, seg: segFloor });

  // Side helper loop handles at -X and +X (make width ~0.30 m)
  for (const sx of [-1, 1]) {
    const hx = sx * (rTop + 0.022);
    const hy = yTop - 0.028;
    const s = [6, 4, 4][k.lod];
    k.limb([sx * (rTop - 0.002), hy, cz - 0.028], [hx, hy, cz - 0.022], 0.005, 'chrome', { lod: 1, seg: s, caps: false });
    k.limb([hx, hy, cz - 0.022], [hx, hy, cz + 0.022], 0.0055, 'chrome', { lod: 1, seg: s, caps: false });
    k.limb([hx, hy, cz + 0.022], [sx * (rTop - 0.002), hy, cz + 0.028], 0.005, 'chrome', { lod: 1, seg: s, caps: false });
  }

  // Pouring lip subtle flare at +Z rim (LOD0)
  k.limb([0, yTop - 0.004, cz + rTop - 0.004], [0, yTop + 0.004, cz + rTop + 0.01], 0.012, 'chrome', { lod: 0, seg: 6, rEnd: 0.006 });

  // Folding handle extending toward -Z from pot wall (grip_r at [0, 0, 0])
  const hPivotZ = cz - rTop; // +0.04
  const hPivotY = yTop - 0.02; // 0.00
  k.box([0, hPivotY - 0.01, hPivotZ - 0.004], [0.032, 0.02, 0.01], 'metal_dark', { lod: 0 });
  k.joint('handle', { pivot: [0, hPivotY, hPivotZ], axis: [1, 0, 0], kind: 'hinge', min: -25, max: 130, rest: 0 }, () => {
    const hs = [8, 6, 4][k.lod];
    k.limb([0, 0, -0.038], [0, 0, 0.02], 0.011, accentMat, { lod: 2, seg: hs, caps: false });
    k.limb([-0.014, hPivotY, hPivotZ], [-0.012, 0, -0.04], 0.0045, 'chrome', { lod: 1, seg: hs, caps: false });
    k.limb([0.014, hPivotY, hPivotZ], [0.012, 0, -0.04], 0.0045, 'chrome', { lod: 1, seg: hs, caps: false });
    k.limb([-0.012, 0, -0.04], [0.012, 0, -0.04], 0.005, 'chrome', { lod: 0, seg: hs });
  });

  // Hinged lid at -X rim (clears the -Z folding handle cleanly when swung open 105°)
  const lidPivotX = -rTop;
  k.box([lidPivotX - 0.005, yTop - 0.006, cz], [0.012, 0.014, 0.026], 'metal_dark', { lod: 0 });
  k.joint('lid', { pivot: [lidPivotX, yTop + 0.002, cz], axis: [0, 0, 1], kind: 'hinge', min: 0, max: 105, rest: 0 }, () => {
    const lidTilt = dented ? 0.01 : 0;
    k.cyl([0, yTop + 0.001 + lidTilt, cz], rTop + 0.004, 0.014, potMat, {
      lod: 2,
      seg: segFloor,
      ...(k.lod === 2 ? { rTop: 0, caps: false, inner: true } : { rTop: rTop * 0.85 }),
    });
    k.cyl([0, yTop + 0.015 + lidTilt, cz], rTop * 0.85, 0.02, 'chrome', { lod: 0, seg: segFloor, rTop: 0.03 });
    k.cyl([0, yTop + 0.033 + lidTilt, cz], 0.012, 0.016, accentMat, { lod: 1, seg: [8, 6, 6][k.lod], rTop: 0.018 });
  });

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, 1, 0]);
  k.point('spout', [0, yTop + 0.004, cz + rTop + 0.008], [0, 0.35, 1]);
  k.point('top', [0, yTop + 0.052, cz], [0, 1, 0]);
}

// 3. JUG (0.16 × 0.25 × 0.20 m): molded water/utility pitcher jug with D-handle (grip_r = origin) and spout
function jug(k, p, { seg, segFloor, dented, fillLvl, jugMat, jugCapMat }) {
  const cz = 0.11;
  const yBot = -0.12;
  const bodyH = 0.165;
  const yShoulder = yBot + bodyH; // +0.045
  const rBody = dented ? 0.074 : 0.078;

  // Main cylindrical body + tapered shoulder (LOD2 mass)
  k.cyl([0, yBot, cz], rBody * 0.94, bodyH, jugMat, { lod: 2, seg: segFloor, rTop: rBody });
  k.limb([0, yShoulder, cz], [0, yShoulder + 0.055, cz], rBody, jugMat, {
    lod: 2,
    seg: segFloor,
    rEnd: 0.032,
    caps: false,
  });

  // Neck + pour spout lip facing +Z
  k.cyl([0, yShoulder + 0.055, cz], 0.025, 0.022, jugMat, { lod: 1, seg: segFloor, rTop: 0.028 });
  // Angled pouring spout / lip at +Z
  k.limb([0, yShoulder + 0.056, cz + 0.018], [0, yShoulder + 0.075, cz + 0.048], 0.017, jugMat, {
    lod: 2,
    seg: [8, 6, 4][k.lod],
    rEnd: 0.01,
    caps: false,
  });

  // Cap / cork (shown closed when empty/dented; water visible inside spout if full)
  if (fillLvl > 0) {
    k.limb([0, yShoulder + 0.058, cz + 0.02], [0, yShoulder + 0.074, cz + 0.046], 0.011, 'liquid_water', {
      lod: 0,
      seg: 6,
      rEnd: 0.007,
    });
  } else {
    k.cyl([0, yShoulder + 0.076, cz], 0.027, 0.014, jugCapMat, { lod: 1, seg: 10, rTop: 0.025 });
  }

  // Moulded ribs on body (LOD0)
  outerRing(k, 0, yBot + 0.04, cz, rBody * 0.96, 0.0035, 14, jugMat, { lod: 0, seg: 4 });
  outerRing(k, 0, yBot + 0.125, cz, rBody * 0.99, 0.0035, 14, jugMat, { lod: 0, seg: 4 });

  // Vertical D-handle at -Z (grip_r at [0, 0, 0])
  const hs = [10, 8, 4][k.lod];
  k.limb([0, 0.055, cz - rBody * 0.72], [0, 0.055, 0.004], 0.011, jugMat, { lod: 2, seg: hs, caps: false });
  k.limb([0, 0.055, 0.004], [0, -0.055, 0.004], 0.011, jugMat, { lod: 2, seg: hs, caps: false });
  k.limb([0, -0.055, 0.004], [0, -0.055, cz - rBody * 0.85], 0.011, jugMat, { lod: 1, seg: hs, caps: false });

  if (dented) {
    k.limb([rBody * 0.62, yBot + 0.04, cz + rBody * 0.65], [rBody * 0.58, yBot + 0.13, cz + rBody * 0.68], 0.016, 'soot', { lod: 1, seg: 6 });
  }

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, 1]);
  k.point('spout', [0, yShoulder + 0.078, cz + 0.052], [0, 0.55, 1]);
  k.point('top', [0, yShoulder + 0.09, cz], [0, 1, 0]);
}

// 4. DRUM (0.58 × 0.90 × 0.58 m): 200L blue plastic barrel (plastic_blue), grip_r on -Z rim, hinged lid
function drum(k, p, { seg, segFloor, dented, fillLvl }) {
  const cz = 0.285;
  const yBot = -0.895;
  const h = 0.885;
  const yTop = yBot + h; // -0.01
  const rBody = 0.282;

  vesselBody(k, {
    cx: 0, yBot, cz, h, rBot: rBody * 0.97, rTop: rBody, wallT: 0.012, rimR: 0.008,
    mat: 'plastic_blue', innerMat: 'plastic_blue', rimMat: 'plastic_blue', dentMat: 'plastic_white',
    seg, segFloor, dented, fillLvl, rimLod: 1, linerSegMid: 8,
  });

  // Characteristic 200L barrel rolling hoops / ribs (LOD0 smooth ring, LOD1 single cylinder band)
  for (const frac of [0.33, 0.67]) {
    if (k.lod === 0) {
      outerRing(k, 0, yBot + h * frac, cz, rBody * (0.97 + 0.03 * frac), 0.009, 18, 'plastic_blue', { lod: 0, seg: 6 });
    } else {
      k.cyl([0, yBot + h * frac - 0.011, cz], rBody + 0.008, 0.022, 'plastic_blue', { lod: 1, seg: 10 });
    }
  }
  // Black clamping collar band & chrome latch on the rim (LOD0)
  outerRing(k, 0, yTop - 0.014, cz, rBody + 0.001, 0.0065, 16, 'plastic_black', { lod: 0, seg: 4 });
  k.box([rBody + 0.01, yTop - 0.022, cz], [0.014, 0.02, 0.045], 'chrome', { lod: 0 });

  // Hinged barrel lid at -Z rim
  const hingeZ = cz - rBody; // +0.003
  k.box([0, yTop - 0.012, hingeZ - 0.004], [0.05, 0.022, 0.014], 'plastic_black', { lod: 0 });
  k.joint('lid', { pivot: [0, yTop + 0.002, hingeZ], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: 0 }, () => {
    const lidTilt = dented ? 0.015 : 0;
    k.cyl([0, yTop + lidTilt, cz], rBody + 0.004, 0.02, 'plastic_blue', { lod: 2, seg: segFloor });
    // Two raised bung plugs on the barrel head (LOD0)
    k.cyl([-0.1, yTop + 0.02 + lidTilt, cz + 0.12], 0.028, 0.016, 'plastic_black', { lod: 0, seg: 8 });
    k.cyl([0.1, yTop + 0.02 + lidTilt, cz + 0.12], 0.022, 0.016, 'plastic_white', { lod: 0, seg: 8 });
    outerRing(k, 0, yTop + 0.018 + lidTilt, cz, rBody - 0.016, 0.006, 14, 'plastic_black', { lod: 0, seg: 4 });
  });

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.grip('grip_l', [0, 0, cz + rBody], [1, 0, 0], [0, 1, 0]);
  k.point('spout', [0, yTop + 0.005, cz + rBody], [0, 0.3, 1]);
  k.point('top', [0, yTop + 0.025, cz], [0, 1, 0]);
}

// 5. TUB (0.50 × 0.25 × 0.50 m): wide shallow feed/wash tub with ear handles (grip_r on -Z ear)
function tub(k, p, { seg, segFloor, dented, fillLvl, tubMat }) {
  const cz = 0.265;
  const yBot = -0.21;
  const h = 0.245;
  const yTop = yBot + h; // +0.035
  const rBot = 0.205;
  const rTop = 0.245;
  const innerMat = tubMat === 'metal' ? 'metal_dark' : tubMat;
  const rimMat = tubMat === 'metal' ? 'chrome' : tubMat;
  const dentMat = tubMat === 'metal' ? 'rust' : 'soot';

  vesselBody(k, {
    cx: 0, yBot, cz, h, rBot, rTop, wallT: 0.01, rimR: 0.008,
    mat: tubMat, innerMat, rimMat, dentMat,
    seg, segFloor, dented, fillLvl,
  });

  // Corrugated horizontal ribs (LOD0)
  outerRing(k, 0, yBot + h * 0.45, cz, rBot + (rTop - rBot) * 0.45, 0.0045, 16, rimMat, { lod: 0, seg: 4 });
  outerRing(k, 0, yBot + h * 0.72, cz, rBot + (rTop - rBot) * 0.72, 0.0045, 16, rimMat, { lod: 0, seg: 4 });

  // Two ear grab handles at -Z (z = 0, grip_r) and +Z (z = 0.53, grip_l)
  const earMat = tubMat === 'metal' ? 'chrome' : tubMat;
  for (const sz of [-1, 1]) {
    const zBase = cz + sz * (rTop - 0.008);
    const zGrip = cz + sz * (rTop + 0.02);
    const s = [8, 6, 4][k.lod];
    k.limb([-0.045, 0, zGrip], [0.045, 0, zGrip], 0.007, earMat, { lod: 2, seg: s, caps: false });
    k.limb([-0.055, -0.005, zBase], [-0.045, 0, zGrip], 0.006, earMat, { lod: 1, seg: s });
    k.limb([0.055, -0.005, zBase], [0.045, 0, zGrip], 0.006, earMat, { lod: 1, seg: s });
    k.box([0, -0.012, zBase], [0.125, 0.022, 0.01], 'metal_dark', { lod: 0 });
  }

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.grip('grip_l', [0, 0, cz + rTop + 0.02], [1, 0, 0], [0, 1, 0]);
  k.point('spout', [0, yTop, cz + rTop], [0, 0.35, 1]);
  k.point('top', [0, yTop + 0.005, cz], [0, 1, 0]);
}
