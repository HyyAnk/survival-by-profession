// Ground heavy work machines (kit v2, docs/item-models.md): forklift, tractor, dozer, combine, mobile_crane, excavator.
// Frame: ground vehicle_large — y = 0 at tire/track bottoms, centred on X and Z, front faces +Z, +X = right seen from front (-X = left/driver side).
export const meta = {
  id: 'work_machine',
  kit: 2,
  group: 'vehicle_large',
  title: 'Forklift / tractor / dozer / combine / excavator / mobile crane',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['forklift', 'tractor', 'dozer', 'combine', 'mobile_crane', 'excavator'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'abandoned'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'forklift', state: 'clean', lights_on: false, seed: 1 },
  anchors: ['seat_driver', 'enter_l'],
  samples: [
    { name: 'forklift, clean', variant: 'forklift', state: 'clean', lights_on: true, seed: 1 },
    { name: 'tractor, clean', variant: 'tractor', state: 'clean', lights_on: true, seed: 2 },
    { name: 'dozer, clean', variant: 'dozer', state: 'clean', lights_on: true, seed: 3 },
    { name: 'combine, clean', variant: 'combine', state: 'clean', lights_on: true, seed: 4 },
    { name: 'mobile crane, clean', variant: 'mobile_crane', state: 'clean', lights_on: true, seed: 5 },
    { name: 'excavator, clean', variant: 'excavator', state: 'clean', lights_on: true, seed: 9 },
    { name: 'dozer, dirty', variant: 'dozer', state: 'dirty', lights_on: false, seed: 6 },
    { name: 'forklift, wrecked', variant: 'forklift', state: 'wrecked', lights_on: false, seed: 7 },
    { name: 'tractor, abandoned', variant: 'tractor', state: 'abandoned', lights_on: false, seed: 8 },
  ],
};

export function build(k, p) {
  k.ground(-10); // keep undersides closed on lifted forks, blades, headers, and tilted/flat parts

  const v = ['forklift', 'tractor', 'dozer', 'combine', 'mobile_crane', 'excavator'].includes(p.variant) ? p.variant : 'forklift';
  const st = p.state || 'clean';
  const dirty = st === 'dirty';
  const wrecked = st === 'wrecked';
  const abandoned = st === 'abandoned';
  const seg = [12, 8, 5][k.lod];
  const rSeg = [6, 5, 4][k.lod]; // ROPS & structural bars stay under 300 tris at LOD2

  // Seeded choices made outside any LOD branch so LOD0..2 match
  const tractorPick = k.pick(['plastic_green', 'plastic_red', 'plastic_yellow'], 'tractor paint');
  const combinePick = k.pick(['plastic_yellow', 'plastic_yellow', 'plastic_red', 'plastic_green'], 'combine paint');

  let basePaint = 'plastic_yellow';
  if (v === 'tractor') basePaint = tractorPick;
  else if (v === 'combine') basePaint = combinePick;

  // State palette shifts (never text, numbers, logos, or hazard stripes)
  const fadedPaint = basePaint === 'plastic_yellow' ? 'car_5' : basePaint === 'plastic_green' ? 'olive' : 'car_1';
  const paint = abandoned ? 'car_5' : (dirty || wrecked) ? fadedPaint : basePaint;
  const trim = abandoned ? 'rust' : 'gun_black';
  const darkMetal = abandoned ? 'rust' : 'metal_dark';
  const steelMat = (abandoned || wrecked) ? 'metal_dark' : 'blade';
  const rimMat = abandoned ? 'rust' : dirty ? 'metal_dark' : (v === 'tractor' && basePaint === 'plastic_green') ? 'plastic_yellow' : 'metal';
  const tireMat = abandoned ? 'soot' : 'tire';
  const glassMat = abandoned ? 'screen_off' : (dirty || wrecked) ? 'glass_dark' : 'glass_clear';
  const lightsOn = !!p.lights_on && !wrecked && !abandoned;
  const headMat = abandoned ? 'gun_black' : lightsOn ? 'lamp_glow' : 'lens';
  const tailMat = abandoned ? 'gun_black' : lightsOn ? 'tail' : 'plastic_red';
  const beaconMat = abandoned ? 'gun_black' : lightsOn ? 'light_amber' : 'plastic_orange';
  const seatMat = abandoned ? 'soil' : 'leather';

  const ctx = {
    v, st, dirty, wrecked, abandoned, seg, rSeg,
    basePaint, paint, trim, darkMetal, steelMat, rimMat, tireMat, glassMat,
    headMat, tailMat, beaconMat, seatMat, lightsOn,
  };

  ({
    forklift: buildForklift,
    tractor: buildTractor,
    dozer: buildDozer,
    combine: buildCombine,
    mobile_crane: buildMobileCrane,
    excavator: buildExcavator,
  })[v](k, ctx);
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

// Cylindrical wheel along X-axis, bottom resting on y = 0 (or slightly squashed if flat)
function drawWheel(k, ctx, x, z, r, w, { flat = false, tread = false, rimScale = 0.56 } = {}) {
  const { seg, tireMat, rimMat, dirty, abandoned } = ctx;
  const squashY = flat ? 0.86 : 1.0;
  const effR = r * squashY;
  const yC = effR;
  const sgn = x < 0 ? -1 : 1;
  const xIn = x - sgn * (w * 0.5);
  const xOut = x + sgn * (w * 0.5);

  k.limb([xIn, yC, z], [xOut, yC, z], effR, tireMat, { lod: 2, seg, name: 'tire' });

  // Outer rim & hubcap at LOD0/1
  if (k.lod <= 1) {
    k.limb([xIn - sgn * 0.015, yC, z], [xOut + sgn * 0.015, yC, z], effR * rimScale, rimMat, { lod: 1, seg: Math.max(6, seg - 2), name: 'rim' });
  }
  if (k.lod === 0) {
    k.limb([xOut + sgn * 0.015, yC, z], [xOut + sgn * 0.045, yC, z], effR * 0.24, ctx.darkMetal, { lod: 0, seg: 8, name: 'hub' });
    // Deep lug tread blocks on big tractor/combine/crane tires
    if (tread) {
      const nTread = 10;
      for (let i = 0; i < nTread; i++) {
        const a = (i / nTread) * Math.PI * 2;
        const ty = yC + Math.sin(a) * (effR - 0.005);
        const tz = z + Math.cos(a) * (effR - 0.005);
        if (ty < 0.025) continue;
        k.limb([x - w * 0.46, ty, tz], [x + w * 0.46, ty, tz], 0.026, tireMat, { lod: 0, seg: 4 });
      }
    }
    // Mud/soil ring on dirty or abandoned lower wheel
    if (dirty || abandoned) {
      k.limb([xOut + sgn * 0.005, yC * 0.55, z], [xOut + sgn * 0.022, yC * 0.55, z], effR * 0.28, 'soil', { lod: 0, seg: 6 });
    }
  }
  // Flat tire bulge at bottom (still y >= 0)
  if (flat) {
    k.box([x, 0.0, z], [w + 0.08, Math.max(0.05, effR * 0.22), effR * 1.45], tireMat, { lod: 1, solid: false });
  }
}

// Convex side-view profile pushed across X (rotY: -90 maps profile [z, y] -> world [0, y, +z])
function sideProfile(k, x, y0, pts, widthX, mat, o = {}) {
  return k.profile([x, y0, 0], pts, widthX, mat, { rotY: -90, ...o });
}

// Amber rotating beacon on roof (reduced/damaged when wrecked)
function drawBeacon(k, ctx, x, y, z) {
  k.cyl([x, y, z], 0.065, 0.03, ctx.trim, { lod: 0, seg: 8 });
  if (!ctx.wrecked) {
    k.cyl([x, y + 0.03, z], 0.055, 0.08, ctx.beaconMat, { lod: 0, seg: 8, rTop: 0.042 });
  }
}

// Mud/dirt patches visible at mid & near distance for dirty state
function addDirtySplatter(k, spots) {
  for (let i = 0; i < spots.length; i++) {
    const [x, y, z, w, h, d] = spots[i];
    k.box([x, y, z], [w, h, d], 'soil', { lod: i < 2 ? 1 : 0, solid: false });
  }
}

// Wrecked scorch & scraped metal damage visible at mid & near distance
function addWreckDamage(k, spots) {
  for (let i = 0; i < spots.length; i++) {
    const [x, y, z, w, h, d, mat] = spots[i];
    k.box([x, y, z], [w, h, d], mat || 'soot', { lod: i < 2 ? 1 : 0, solid: false });
  }
}

// Overgrowth moss/dirt tufts for abandoned state (all y >= 0)
function addAbandonedDress(k, spots) {
  for (let i = 0; i < spots.length; i++) {
    const [x, y, z, r, sq] = spots[i];
    const mat = i % 2 === 0 ? 'leaf_dark' : 'soil';
    k.ball([x, Math.max(r * (sq?.[1] || 0.6), y), z], r, mat, { lod: i < 3 ? 1 : 0, detail: 0, squash: sq || [1.3, 0.55, 1.2] });
  }
}

// ---------------------------------------------------------------------------
// 1. FORKLIFT [1.2, 2.2, 3.2]
// ---------------------------------------------------------------------------
function buildForklift(k, ctx) {
  const { paint, trim, darkMetal, steelMat, headMat, tailMat, seatMat, wrecked, abandoned, dirty } = ctx;
  const flatFL = wrecked || abandoned;

  // 4 solid industrial rubber wheels (larger front drive, smaller rear steer)
  drawWheel(k, ctx, -0.50, 0.58, 0.27, 0.18, { flat: flatFL, rimScale: 0.52 });
  drawWheel(k, ctx, 0.50, 0.58, 0.27, 0.18, { flat: false, rimScale: 0.52 });
  drawWheel(k, ctx, -0.45, -0.98, 0.21, 0.15, { flat: abandoned, rimScale: 0.50 });
  drawWheel(k, ctx, 0.45, -0.98, 0.21, 0.15, { flat: false, rimScale: 0.50 });

  // Lower chassis belly + drive axle housing
  k.box([0, 0.14, -0.26], [0.88, 0.24, 1.98], trim, { lod: 2, name: 'chassis' });

  // Rounded counterweight rear + flared engine cowl (convex profiles)
  sideProfile(k, 0, 0.24, [
    [-1.56, 0.10], [-1.36, 0.0], [-0.42, 0.0], [-0.42, 0.40], [-1.56, 0.40],
  ], 1.06, trim, { lod: 2, name: 'counterweight_base' });

  sideProfile(k, 0, 0.64, [
    [-1.56, 0.0], [-0.36, 0.0], [-0.36, 0.30], [-1.22, 0.42], [-1.48, 0.34],
  ], 1.04, paint, { lod: 2, name: 'counterweight_hood' });

  // Front drive fenders & dash cowl
  for (const s of [-1, 1]) {
    k.box([s * 0.48, 0.38, 0.52], [0.22, 0.24, 0.52], trim, { lod: 1 });
  }
  sideProfile(k, 0, 0.38, [
    [0.24, 0.0], [0.64, 0.0], [0.64, 0.60], [0.46, 0.70], [0.24, 0.54],
  ], 0.90, paint, { lod: 2, name: 'front_cowl' });

  // Operator deck, seat, steering wheel & control levers
  k.box([0, 0.38, -0.06], [0.84, 0.06, 0.64], darkMetal, { lod: 1 });
  k.box([0, 0.44, -0.10], [0.36, 0.26, 0.38], darkMetal, { lod: 1 });
  k.box([0, 0.70, -0.10], [0.44, 0.09, 0.42], seatMat, { lod: 1, name: 'seat_cushion' });
  k.box([0, 0.78, -0.28], [0.42, 0.42, 0.10], seatMat, { lod: 1, name: 'seat_back' });

  if (k.lod <= 1) {
    k.limb([0, 0.76, 0.44], [0, 1.14, 0.22], 0.025, trim, { lod: 1, seg: 6 }); // steering column
  }
  if (k.lod === 0) {
    // Round steering wheel rim
    const wc = [0, 1.15, 0.21], wr = 0.14;
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
      k.limb(
        [wc[0] + Math.cos(a0) * wr, wc[1] + Math.sin(a0) * wr * 0.55, wc[2] + Math.sin(a0) * wr * 0.82],
        [wc[0] + Math.cos(a1) * wr, wc[1] + Math.sin(a1) * wr * 0.55, wc[2] + Math.sin(a1) * wr * 0.82],
        0.015, trim, { lod: 0, seg: 5 }
      );
    }
    // 3 hydraulic control levers
    for (let i = 0; i < 3; i++) {
      const lx = 0.16 + i * 0.055;
      k.limb([lx, 0.90, 0.34], [lx, 1.12, 0.28], 0.012, darkMetal, { lod: 0, seg: 5 });
      k.ball([lx, 1.13, 0.28], 0.022, i === 0 ? 'plastic_red' : trim, { lod: 0, detail: 0 });
    }
    // Rear grille louvers & tow pin
    for (let i = 0; i < 3; i++) {
      k.box([0, 0.72 + i * 0.08, -1.56], [0.56, 0.03, 0.03], trim, { lod: 0 });
    }
    k.cyl([0, 0.36, -1.56], 0.025, 0.14, darkMetal, { lod: 0, seg: 6 });
  }

  // Open ROPS overhead guard cage (4 corner posts + roof grate slats, NO fake glass)
  const postR = 0.028;
  const rSeg = ctx.rSeg;
  const noCaps = k.lod === 2 ? false : true;
  for (const s of [-1, 1]) {
    k.limb([s * 0.42, 0.94, -0.34], [s * 0.40, 2.08, -0.26], postR, trim, { lod: 2, seg: rSeg });
    k.limb([s * 0.42, 0.94, 0.48], [s * 0.40, 2.08, 0.36], postR, trim, { lod: 2, seg: rSeg });
    k.limb([s * 0.40, 2.08, -0.28], [s * 0.40, 2.08, 0.38], postR, trim, { lod: 2, seg: rSeg, caps: noCaps });
  }
  k.limb([-0.41, 2.08, -0.26], [0.41, 2.08, -0.26], postR, trim, { lod: 2, seg: rSeg, caps: noCaps });
  k.limb([-0.41, 2.08, 0.36], [0.41, 2.08, 0.36], postR, trim, { lod: 2, seg: rSeg, caps: noCaps });
  if (k.lod <= 1) {
    for (let i = -2; i <= 2; i++) {
      k.limb([i * 0.13, 2.08, -0.26], [i * 0.13, 2.08, 0.36], 0.014, trim, { lod: 1, seg: 4 });
    }
  }

  // Lights & beacon
  if (k.lod === 0) {
    for (const s of [-1, 1]) {
      k.box([s * 0.36, 1.98, 0.39], [0.09, 0.07, 0.06], (wrecked && s < 0) ? 'gun_black' : headMat, { lod: 0 });
      k.box([s * 0.40, 0.88, -1.52], [0.10, 0.06, 0.04], tailMat, { lod: 0 });
    }
    drawBeacon(k, ctx, 0, 2.11, -0.22);
    k.limb([0.24, 0.56, -1.56], [0.24, 0.46, -1.62], 0.028, darkMetal, { lod: 0, seg: 6 });
  }

  // Twin vertical outer mast channels + lift cylinder (staggered vertically from chassis & crossbars to avoid coplanar faces)
  const zMast = 0.74;
  for (const s of [-1, 1]) {
    k.box([s * 0.31, 0.12, zMast], [0.09, 2.06, 0.12], trim, { lod: 2, name: 'mast_rail' });
    if (k.lod === 0) {
      k.limb([s * 0.31, 0.72, 0.52], [s * 0.31, 0.72, zMast - 0.02], 0.032, darkMetal, { lod: 0, seg: 6 });
    }
  }
  k.box([0, 0.25, zMast], [0.64, 0.10, 0.08], trim, { lod: 1 });
  k.box([0, 2.05, zMast], [0.64, 0.10, 0.08], trim, { lod: 1 });
  k.limb([0, 0.26, zMast], [0, 1.98, zMast], 0.042, 'metal', { lod: 1, seg: 8 });

  // Sliding mast carriage + telescopic inner stage + backrest + tapered L-shaped steel tines + fork anchor
  k.joint('mast', { pivot: [0, 0.10, zMast + 0.10], axis: [0, 1, 0], kind: 'slide', min: 0, max: 1.5, rest: 0 }, () => {
    const zCar = zMast + 0.09;
    // Inner telescopic mast rails that slide up inside outer channels
    for (const s of [-1, 1]) {
      k.box([s * 0.24, 0.16, zMast + 0.02], [0.06, 1.84, 0.08], darkMetal, { lod: 1, name: 'inner_mast' });
    }
    k.box([0, 1.90, zMast + 0.02], [0.50, 0.07, 0.056], darkMetal, { lod: 1 });

    // Inner sliding carriage frame & backrest (clean butt joints, no coplanar overlap)
    k.box([0, 0.12, zCar], [0.84, 0.38, 0.06], darkMetal, { lod: 2, name: 'fork_carriage' });
    k.box([0, 0.50, zCar], [0.84, 0.05, 0.05], trim, { lod: 1 });
    k.box([0, 0.94, zCar], [0.84, 0.05, 0.05], trim, { lod: 1 });
    for (const s of [-1, 1]) {
      k.box([s * 0.40, 0.55, zCar], [0.04, 0.39, 0.05], trim, { lod: 1 });
    }
    if (k.lod === 0) {
      for (const lx of [-0.20, 0, 0.20]) {
        k.box([lx, 0.55, zCar], [0.03, 0.39, 0.03], trim, { lod: 0 });
      }
    }
    // Two L-shaped steel fork tines with tapered tips
    const forkOffset = wrecked ? 0.06 : 0;
    for (const s of [-1, 1]) {
      const fx = s * 0.23 + (wrecked && s < 0 ? 0.03 : 0);
      const fy = 0.04 + (s < 0 ? forkOffset : 0);
      k.box([fx, fy + 0.04, zCar + 0.05], [0.10, 0.44, 0.04], steelMat, { lod: 2, name: 'fork_shank' });
      k.box([fx, fy, zCar + 0.40], [0.10, 0.045, 0.70], steelMat, { lod: 2, name: 'fork_tine' });
      k.wedge([fx, fy, zCar + 0.81], [0.10, 0.045, 0.12], steelMat, { high: '-z', lod: 1 });
      if (dirty && k.lod === 0) {
        k.box([fx, fy + 0.045, zCar + 0.62], [0.08, 0.016, 0.24], 'soil', { lod: 0 });
      }
    }
    k.point('fork', [0, 0.06, zCar + 0.46], [0, 0, 1]);
  });

  // State damage / dirt / wear details
  if (dirty) {
    addDirtySplatter(k, [
      [-0.53, 0.30, -0.88, 0.03, 0.24, 0.72],
      [0.53, 0.30, -0.88, 0.03, 0.24, 0.72],
      [0, 0.24, -1.57, 0.78, 0.22, 0.03],
    ]);
  }
  if (wrecked) {
    addWreckDamage(k, [
      [0.10, 1.07, -0.82, 0.42, 0.025, 0.56, 'soot'],
      [-0.46, 0.68, -0.92, 0.14, 0.22, 0.52, 'metal_dark'],
      [0.32, 0.66, 0.46, 0.22, 0.28, 0.18, 'soot'],
    ]);
  }
  if (abandoned && k.lod === 0) {
    k.box([0.12, 1.07, -0.82], [0.34, 0.02, 0.48], 'rust', { lod: 0 });
  }
  if (abandoned) {
    addAbandonedDress(k, [
      [-0.46, 0.05, 0.58, 0.14],
      [0.44, 0.05, -0.96, 0.12],
      [0.0, 2.10, -0.10, 0.16, [1.6, 0.35, 1.4]],
      [-0.22, 0.05, 1.25, 0.11],
    ]);
  }

  // Required anchors (outside LOD checks)
  k.point('seat_driver', [0, 0.80, -0.06], [0, 0, 1]);
  k.point('enter_l', [-0.82, 0, -0.05], [1, 0, 0]);
  k.point('light_head_l', [-0.36, 2.01, 0.43], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_head_r', [0.36, 2.01, 0.43], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_tail_l', [-0.40, 0.91, -1.55], [0, 0, -1]);
  k.point('light_tail_r', [0.40, 0.91, -1.55], [0, 0, -1]);
  k.point('exhaust', [0.24, 0.46, -1.62], [0, 0, -1]);
}

// ---------------------------------------------------------------------------
// 2. TRACTOR [2.3, 2.9, 4.5]
// ---------------------------------------------------------------------------
function buildTractor(k, ctx) {
  const { paint, trim, darkMetal, rimMat, glassMat, headMat, tailMat, seatMat, wrecked, abandoned, dirty } = ctx;
  const flatFL = wrecked || abandoned;

  // Huge deeply-treaded rear tires + smaller front steered tires
  drawWheel(k, ctx, -0.88, -1.12, 0.84, 0.52, { flat: abandoned, tread: true, rimScale: 0.54 });
  drawWheel(k, ctx, 0.88, -1.12, 0.84, 0.52, { flat: false, tread: true, rimScale: 0.54 });
  drawWheel(k, ctx, -0.78, 1.38, 0.50, 0.32, { flat: flatFL, tread: true, rimScale: 0.52 });
  drawWheel(k, ctx, 0.78, 1.38, 0.50, 0.32, { flat: false, tread: true, rimScale: 0.52 });

  // Lower chassis spine, axles & front weight block
  k.box([0, 0.62, 0.14], [0.76, 0.44, 3.25], trim, { lod: 2, name: 'chassis' });
  k.limb([-0.74, 0.48, 1.38], [0.74, 0.48, 1.38], 0.09, trim, { lod: 1, seg: 6 }); // front axle
  k.limb([-0.82, 0.80, -1.12], [0.82, 0.80, -1.12], 0.14, trim, { lod: 1, seg: 6 }); // rear diff housing

  // Cast-iron front weight rack (individual plates taller/deeper to avoid coplanar faces)
  k.box([0, 0.66, 2.02], [0.84, 0.44, 0.42], darkMetal, { lod: 2, name: 'front_weights' });
  if (k.lod === 0) {
    for (let i = -3; i <= 3; i++) {
      k.box([i * 0.105, 0.64, 2.08], [0.065, 0.48, 0.36], trim, { lod: 0 });
    }
  }

  // Sculpted long engine hood (convex tapered profile) + grille + vertical exhaust stack
  sideProfile(k, 0, 1.06, [
    [0.14, 0.0], [1.96, 0.0], [2.02, 0.54], [1.84, 0.66], [0.14, 0.80],
  ], 0.92, paint, { lod: 2, name: 'engine_hood' });
  k.box([0, 1.12, 1.98], [0.72, 0.50, 0.10], trim, { lod: 1, name: 'radiator_grille' });
  if (k.lod === 0) {
    for (let i = 0; i < 4; i++) {
      k.box([0, 1.18 + i * 0.105, 2.04], [0.50, 0.03, 0.03], darkMetal, { lod: 0 });
    }
    for (const s of [-1, 1]) {
      k.box([s * 0.35, 1.42, 2.02], [0.14, 0.10, 0.06], headMat, { lod: 0 });
    }
    // Side engine vents
    for (const s of [-1, 1]) {
      k.box([s * 0.47, 1.28, 1.12], [0.025, 0.26, 0.72], trim, { lod: 0 });
    }
  }

  // Vertical exhaust stack on right (+X) side
  k.cyl([0.52, 1.24, 0.55], 0.065, 0.90, trim, { lod: 1, seg: 8 });
  k.cyl([0.52, 2.14, 0.55], 0.040, 0.68, darkMetal, { lod: 1, seg: 6 });
  if (k.lod === 0) {
    k.limb([0.52, 2.80, 0.55], [0.58, 2.90, 0.48], 0.038, (dirty || wrecked) ? 'soot' : darkMetal, { lod: 0, seg: 6 });
  }

  // Rear fender arches over huge rear wheels
  for (const s of [-1, 1]) {
    sideProfile(k, s * 0.88, 1.24, [
      [-1.78, 0.0], [-1.52, 0.46], [-0.72, 0.58], [-0.36, 0.26], [-0.36, 0.0],
    ], 0.56, paint, { lod: 2, name: 'rear_fender' });
  }

  // Enclosed glazed cab with sloped windshield + overhanging roof cap
  k.box([0, 1.06, -0.78], [1.22, 0.24, 1.56], trim, { lod: 2, name: 'cab_base' });
  // Cab interior visible through glass
  k.box([0, 1.32, -0.88], [0.46, 0.10, 0.44], seatMat, { lod: 1, name: 'seat_cushion' });
  k.box([0, 1.42, -1.06], [0.44, 0.44, 0.10], seatMat, { lod: 1, name: 'seat_back' });
  if (k.lod <= 1) {
    k.limb([0, 1.32, -0.26], [0, 1.78, -0.48], 0.025, trim, { lod: 1, seg: 6 });
  }

  // Glazed cabin envelope
  sideProfile(k, 0, 1.30, [
    [-1.46, 0.0], [0.14, 0.0], [-0.14, 1.40], [-1.36, 1.40],
  ], 1.14, glassMat, { lod: 2, name: 'cab_glass' });

  // Cab roof cap (contrasting off-white or body paint)
  const cabRoofMat = abandoned ? 'car_5' : wrecked ? paint : 'plastic_white';
  sideProfile(k, 0, 2.70, [
    [-1.48, 0.0], [-0.04, 0.0], [-0.12, 0.18], [-1.42, 0.18],
  ], 1.30, cabRoofMat, { lod: 2, name: 'cab_roof' });

  // Cab pillars, entry steps, mirrors & roof lights (LOD0/1)
  if (k.lod <= 1) {
    for (const s of [-1, 1]) {
      k.limb([s * 0.57, 1.30, 0.12], [s * 0.57, 2.70, -0.14], 0.038, trim, { lod: 1, seg: 5 });
      k.limb([s * 0.57, 1.30, -1.44], [s * 0.57, 2.70, -1.36], 0.042, trim, { lod: 1, seg: 5 });
      k.limb([s * 0.57, 1.30, -0.52], [s * 0.57, 2.70, -0.52], 0.032, trim, { lod: 0, seg: 5 });
    }
    // Left-side cab entry steps
    k.box([-0.68, 0.54, -0.14], [0.24, 0.04, 0.36], darkMetal, { lod: 1 });
    k.box([-0.64, 0.80, -0.14], [0.20, 0.04, 0.36], darkMetal, { lod: 0 });
  }
  if (k.lod === 0) {
    for (const s of [-1, 1]) {
      k.limb([s * 0.58, 2.26, -0.04], [s * 0.86, 2.26, 0.14], 0.015, trim, { lod: 0, seg: 4 });
      k.box([s * 0.88, 2.16, 0.14], [0.06, 0.22, 0.12], trim, { lod: 0 });
      // Cab roof work lights & rear fender taillights
      k.box([s * 0.44, 2.72, -0.06], [0.12, 0.08, 0.08], headMat, { lod: 0 });
      k.box([s * 0.88, 1.56, -1.72], [0.14, 0.08, 0.05], tailMat, { lod: 0 });
    }
    drawBeacon(k, ctx, 0, 2.88, -0.62);
  }

  // Rear 3-point hitch linkage, PTO & drawbar
  k.box([0, 0.54, -1.56], [0.56, 0.48, 0.28], trim, { lod: 2, name: 'hitch_housing' });
  for (const s of [-1, 1]) {
    k.limb([s * 0.36, 0.58, -1.58], [s * 0.42, 0.52, -2.22], 0.034, darkMetal, { lod: 2, seg: 6 });
    if (k.lod === 0) {
      k.limb([s * 0.32, 1.06, -1.62], [s * 0.39, 0.54, -1.94], 0.022, darkMetal, { lod: 0, seg: 5 });
    }
  }
  k.limb([0, 1.12, -1.56], [0, 0.94, -2.18], 0.026, rimMat, { lod: 1, seg: 6 }); // top link
  k.box([0, 0.46, -1.90], [0.14, 0.05, 0.62], trim, { lod: 1, name: 'drawbar' }); // drawbar
  if (k.lod === 0) {
    k.limb([0, 0.68, -1.64], [0, 0.68, -1.78], 0.038, 'metal', { lod: 0, seg: 8 }); // PTO stub
  }

  // Wrecked / dirty / abandoned dress
  if (dirty) {
    addDirtySplatter(k, [
      [-0.88, 1.24, -1.78, 0.54, 0.20, 0.08],
      [0.88, 1.24, -1.78, 0.54, 0.20, 0.08],
      [0, 1.06, 1.25, 0.94, 0.22, 1.20],
    ]);
  }
  if (wrecked) {
    addWreckDamage(k, [
      [0.10, 1.84, 1.15, 0.52, 0.03, 0.72, 'soot'],
      [-0.34, 1.12, 0.96, 0.03, 0.32, 0.68, 'metal_dark'],
      [0.24, 2.74, -0.32, 0.58, 0.16, 0.62, 'soot'],
    ]);
  }
  if (abandoned && k.lod === 0) {
    k.box([0.10, 1.84, 1.15], [0.46, 0.025, 0.68], 'rust', { lod: 0 });
    k.box([-0.34, 1.12, 0.96], [0.025, 0.28, 0.62], 'rust', { lod: 0 });
  }
  if (abandoned) {
    addAbandonedDress(k, [
      [-0.86, 0.08, -1.12, 0.24],
      [0.78, 0.06, 1.38, 0.18],
      [-0.25, 2.88, -0.82, 0.22, [1.8, 0.35, 1.5]],
      [0.22, 1.74, 1.56, 0.16, [1.4, 0.3, 1.6]],
    ]);
  }

  k.point('seat_driver', [0, 1.42, -0.88], [0, 0, 1]);
  k.point('enter_l', [-1.22, 0, -0.14], [1, 0, 0]);
  k.point('light_head_l', [-0.35, 1.47, 2.06], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_head_r', [0.35, 1.47, 2.06], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_tail_l', [-0.88, 1.60, -1.76], [0, 0, -1]);
  k.point('light_tail_r', [0.88, 1.60, -1.76], [0, 0, -1]);
  k.point('exhaust', [0.58, 2.90, 0.48], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 3. DOZER [3.4, 3.2, 6.0]
// ---------------------------------------------------------------------------
function buildDozer(k, ctx) {
  const { paint, trim, darkMetal, steelMat, tireMat, glassMat, headMat, tailMat, seatMat, wrecked, abandoned, dirty } = ctx;

  // Wide continuous tracked undercarriage (left & right crawler track frames)
  for (const s of [-1, 1]) {
    const tx = s * 1.06;
    // Continuous track loop
    sideProfile(k, tx, 0.0, [
      [-1.78, 0.0], [1.14, 0.0], [1.54, 0.36], [1.54, 0.66],
      [1.22, 0.94], [-1.72, 0.94], [-2.08, 0.64], [-2.08, 0.34],
    ], 0.58, tireMat, { lod: 2, name: 'track_belt' });

    // Heavy track roller frame beam
    k.box([tx, 0.24, -0.26], [0.64, 0.34, 2.74], paint, { lod: 1, name: 'roller_frame' });

    if (k.lod === 0) {
      // Front idler, rear drive sprocket & 6 bottom road rollers
      k.limb([tx - 0.31, 0.48, 1.24], [tx + 0.31, 0.48, 1.24], 0.34, darkMetal, { lod: 0, seg: 10 });
      k.limb([tx - 0.31, 0.50, -1.76], [tx + 0.31, 0.50, -1.76], 0.36, darkMetal, { lod: 0, seg: 10 });
      for (let i = 0; i < 6; i++) {
        const rz = -1.26 + i * 0.42;
        k.limb([tx - 0.30, 0.22, rz], [tx + 0.30, 0.22, rz], 0.16, darkMetal, { lod: 0, seg: 8 });
      }
      // Track grouser cleat bars along top and sloped ends
      for (let i = 0; i < 11; i++) {
        const gz = -1.68 + i * 0.29;
        k.box([tx, 0.94, gz], [0.58, 0.03, 0.06], darkMetal, { lod: 0 });
      }
      if (abandoned) {
        k.box([tx, 0.58, -0.26], [0.66, 0.10, 2.10], 'soil', { lod: 0 });
      }
    }
  }

  // Lower belly pan & final drive cross-housing
  k.box([0, 0.48, -0.28], [1.46, 0.54, 3.45], trim, { lod: 2, name: 'hull_belly' });

  // Main tractor hood & radiator nose
  sideProfile(k, 0, 1.00, [
    [-0.18, 0.0], [1.44, 0.0], [1.44, 0.72], [1.18, 0.84], [-0.18, 0.94],
  ], 1.26, paint, { lod: 2, name: 'engine_hood' });

  // Front radiator grille + protection louvers
  k.box([0, 1.06, 1.44], [1.04, 0.60, 0.08], trim, { lod: 1 });
  if (k.lod === 0) {
    for (let i = 0; i < 5; i++) {
      k.box([0, 1.12 + i * 0.11, 1.49], [0.94, 0.035, 0.035], darkMetal, { lod: 0 });
    }
    // Engine side access doors & vents
    for (const s of [-1, 1]) {
      k.box([s * 0.64, 1.14, 0.62], [0.03, 0.54, 1.24], darkMetal, { lod: 0 });
    }
  }

  // Exhaust stack & air pre-cleaner on hood
  k.cyl([0.38, 1.88, 0.56], 0.07, 0.92, trim, { lod: 1, seg: 8 });
  k.cyl([0.38, 2.80, 0.56], 0.05, 0.18, (dirty || wrecked) ? 'soot' : darkMetal, { lod: 0, seg: 6 });
  if (k.lod <= 1) {
    k.cyl([-0.34, 1.88, 0.72], 0.11, 0.36, trim, { lod: 1, seg: 8 }); // air intake pre-cleaner
  }

  // Rear hydraulic/fuel tank & heavy ripper mount
  k.box([0, 0.96, -1.78], [1.60, 0.82, 0.84], paint, { lod: 2, name: 'rear_tank' });
  k.box([0, 0.64, -2.32], [1.08, 0.44, 0.40], trim, { lod: 2, name: 'ripper_frame' });
  // Single heavy ripper shank & tooth at rear
  sideProfile(k, 0, 0.32, [
    [-2.82, 0.0], [-2.62, 0.0], [-2.38, 0.68], [-2.52, 0.98], [-2.68, 0.98], [-2.60, 0.46],
  ], 0.14, darkMetal, { lod: 1, name: 'ripper_shank' });
  if (k.lod === 0) {
    k.box([0, 0.30, -2.74], [0.16, 0.12, 0.24], steelMat, { lod: 0 });
    for (const s of [-1, 1]) {
      k.box([s * 0.62, 1.56, -2.21], [0.14, 0.08, 0.05], tailMat, { lod: 0 });
    }
  }

  // ROPS / armored operator cab
  k.box([0, 1.02, -0.78], [1.56, 0.26, 1.24], paint, { lod: 2, name: 'cab_deck' });
  k.box([0, 1.38, -0.84], [0.48, 0.10, 0.44], seatMat, { lod: 1 });
  k.box([0, 1.48, -1.02], [0.46, 0.48, 0.10], seatMat, { lod: 1 });

  // Glazed cab + thick external ROPS canopy
  sideProfile(k, 0, 1.28, [
    [-1.34, 0.0], [-0.14, 0.0], [-0.04, 1.66], [-1.24, 1.66],
  ], 1.40, glassMat, { lod: 2, name: 'cab_glass' });
  k.box([0, 2.94, -0.68], [1.66, 0.22, 1.44], paint, { lod: 2, name: 'rops_roof' });

  // Heavy ROPS external posts (4-sided at LOD2 to stay well under 300-tri budget)
  for (const s of [-1, 1]) {
    k.limb([s * 0.76, 1.24, -1.34], [s * 0.76, 2.98, -1.26], 0.055, trim, { lod: 2, seg: ctx.rSeg });
    k.limb([s * 0.76, 1.24, -0.14], [s * 0.76, 2.98, -0.06], 0.055, trim, { lod: 2, seg: ctx.rSeg });
  }
  if (k.lod === 0) {
    for (const s of [-1, 1]) {
      k.box([s * 0.56, 2.98, 0.06], [0.14, 0.10, 0.08], (wrecked && s < 0) ? 'gun_black' : headMat, { lod: 0 });
      k.box([s * 0.54, 1.72, 1.38], [0.12, 0.10, 0.08], headMat, { lod: 0 });
    }
    drawBeacon(k, ctx, 0, 3.16, -0.68);
  }

  // Fixed blade lift cylinders mounted on radiator nose (piston rods stay inside `blade` below)
  if (k.lod <= 1) {
    for (const s of [-1, 1]) {
      k.limb([s * 0.56, 1.66, 1.42], [s * 0.60, 1.24, 1.96], 0.058, trim, { lod: 1, seg: 6 });
    }
  }

  // Push arms + curved wide front blade (`blade` hinge joint, 3.40 m wide!)
  k.joint('blade', { pivot: [0, 0.56, -0.45], axis: [-1, 0, 0], kind: 'hinge', min: -8, max: 28, rest: 0 }, () => {
    for (const s of [-1, 1]) {
      // Heavy box-section push arms flanking the tracks
      k.limb([s * 1.44, 0.56, -0.45], [s * 1.44, 0.54, 2.24], 0.11, paint, { lod: 2, seg: 4, name: 'push_arm' });
      k.ball([s * 1.44, 0.56, -0.45], 0.13, trim, { lod: 0, detail: 0 });
      // Diagonal brace arm to blade back
      if (k.lod <= 1) {
        k.limb([s * 1.42, 0.54, 1.72], [s * 0.92, 0.74, 2.26], 0.065, trim, { lod: 1, seg: 5 });
        // Blade lift clevis piston stub attached to moldboard back
        k.limb([s * 0.60, 1.26, 1.94], [s * 0.64, 0.94, 2.38], 0.044, 'metal', { lod: 1, seg: 6 });
      }
    }

    // Wide curved moldboard blade (3.40 m wide!)
    const bladeW = 3.40;
    const bladeMat = wrecked ? 'metal_dark' : paint;
    sideProfile(k, 0, 0.04, [
      [2.20, 0.12], [2.72, 0.0], [2.86, 0.08], [2.56, 0.56],
      [2.56, 0.88], [2.78, 1.24], [2.46, 1.30], [2.20, 0.92],
    ], bladeW, bladeMat, { lod: 2, name: 'dozer_blade' });

    // Bottom cutting edge (steel, slightly inset in X vs end bits) & top rock guard
    k.box([0, 0.02, 2.74], [3.36, 0.14, 0.24], steelMat, { lod: 2, name: 'cutting_edge' });
    k.box([0, 1.24, 2.48], [bladeW - 0.16, 0.20, 0.10], trim, { lod: 1, name: 'rock_guard' });

    if (k.lod === 0) {
      for (const s of [-1, 1]) {
        k.box([s * 1.66, 0.06, 2.66], [0.12, 1.18, 0.44], darkMetal, { lod: 0 }); // end bits proud on outer edges
      }
      if (dirty || abandoned) {
        k.box([0, 0.18, 2.72], [2.85, 0.28, 0.18], 'soil', { lod: 0 });
      }
    }
  });

  if (dirty) {
    addDirtySplatter(k, [
      [-1.06, 0.58, -0.26, 0.66, 0.14, 2.10],
      [1.06, 0.58, -0.26, 0.66, 0.14, 2.10],
    ]);
  }
  if (wrecked) {
    addWreckDamage(k, [
      [-0.22, 1.90, 0.55, 0.62, 0.03, 0.90, 'soot'],
      [0.35, 1.00, 2.52, 0.88, 0.46, 0.34, 'soot'],
      [-0.52, 3.00, -0.58, 0.64, 0.18, 0.58, 'metal_dark'],
    ]);
  }
  if (abandoned && k.lod === 0) {
    k.box([-0.22, 1.90, 0.55], [0.58, 0.03, 0.86], 'rust', { lod: 0 });
  }
  if (abandoned) {
    addAbandonedDress(k, [
      [-1.06, 0.06, 1.10, 0.22],
      [1.06, 0.06, -1.65, 0.24],
      [-0.35, 3.16, -0.68, 0.20, [1.8, 0.35, 1.4]],
      [0.45, 0.12, 2.55, 0.22, [2.2, 0.4, 1.2]],
    ]);
  }

  k.point('seat_driver', [0, 1.48, -0.82], [0, 0, 1]);
  k.point('enter_l', [-1.58, 0, -0.72], [1, 0, 0]);
  k.point('light_head_l', [-0.56, 3.02, 0.10], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_head_r', [0.56, 3.02, 0.10], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_tail_l', [-0.62, 1.60, -2.24], [0, 0, -1]);
  k.point('light_tail_r', [0.62, 1.60, -2.24], [0, 0, -1]);
  k.point('exhaust', [0.38, 2.98, 0.56], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 4. COMBINE HARVESTER [5.5, 3.9, 9.0]
// ---------------------------------------------------------------------------
function buildCombine(k, ctx) {
  const { paint, trim, darkMetal, steelMat, glassMat, headMat, tailMat, seatMat, wrecked, abandoned, dirty } = ctx;

  // Massive front drive tires + smaller rear steered tires
  drawWheel(k, ctx, -1.38, 1.15, 0.92, 0.62, { flat: wrecked || abandoned, tread: true, rimScale: 0.52 });
  drawWheel(k, ctx, 1.38, 1.15, 0.92, 0.62, { flat: false, tread: true, rimScale: 0.52 });
  drawWheel(k, ctx, -1.16, -2.45, 0.56, 0.38, { flat: abandoned, tread: true, rimScale: 0.52 });
  drawWheel(k, ctx, 1.16, -2.45, 0.56, 0.38, { flat: false, tread: true, rimScale: 0.52 });

  // Lower chassis spine & axles
  k.box([0, 0.66, -0.75], [1.96, 0.62, 4.95], trim, { lod: 2, name: 'chassis' });

  // Massive combine body & threshing drum housing
  sideProfile(k, 0, 1.24, [
    [-3.88, 0.25], [-3.52, 0.0], [1.72, 0.0], [1.72, 1.98],
    [-2.42, 1.98], [-3.88, 1.56],
  ], 2.46, paint, { lod: 2, name: 'harvester_body' });

  // Rear straw chopper / spreader tail
  k.box([0, 0.96, -4.02], [1.86, 0.68, 0.52], trim, { lod: 1, name: 'straw_hood' });

  // Top grain tank hopper
  k.frustum([0, 3.22, -0.25], [2.24, 0.66, 2.75], [2.44, 2.90], darkMetal, { lod: 2, name: 'grain_hopper' });
  if (k.lod === 0) {
    k.box([0, 3.88, -0.25], [2.20, 0.04, 2.65], paint, { lod: 0 });
  }

  // Folded unloading auger arm along left (-X) side
  k.limb([-1.18, 3.05, 0.95], [-1.36, 2.94, -3.45], 0.16, paint, { lod: 1, seg: 8, name: 'unloading_auger' });
  if (k.lod === 0) {
    k.limb([-1.36, 2.94, -3.45], [-1.36, 2.48, -3.72], 0.14, darkMetal, { lod: 0, seg: 6 });
    // Rear engine radiator intake screen & side cooling louvers
    k.box([1.24, 1.98, -2.45], [0.05, 0.96, 1.75], trim, { lod: 0 });
    k.cyl([0.75, 3.22, -2.95], 0.08, 0.72, trim, { lod: 0, seg: 8 });
  }

  // Forward panoramic cab overlooking the front header
  k.box([0, 1.78, 2.15], [1.68, 0.36, 1.38], trim, { lod: 2, name: 'cab_deck' });
  k.box([0, 2.16, 2.20], [0.46, 0.10, 0.44], seatMat, { lod: 1 });
  k.box([0, 2.26, 2.02], [0.44, 0.46, 0.10], seatMat, { lod: 1 });

  sideProfile(k, 0, 2.14, [
    [1.48, 0.0], [2.92, 0.0], [2.72, 1.54], [1.56, 1.54],
  ], 1.58, glassMat, { lod: 2, name: 'cab_glass' });
  k.box([0, 3.68, 2.14], [1.74, 0.22, 1.38], paint, { lod: 2, name: 'cab_roof' });

  // Cab access ladder on -X side & mirrors / roof lights
  if (k.lod <= 1) {
    for (const s of [-1, 1]) {
      k.limb([s * 0.78, 2.14, 2.90], [s * 0.78, 3.68, 2.70], 0.036, trim, { lod: 1, seg: 5 });
      k.limb([s * 0.78, 2.14, 1.50], [s * 0.78, 3.68, 1.56], 0.038, trim, { lod: 1, seg: 5 });
    }
    // Side boarding ladder on -X
    k.limb([-1.28, 0.42, 2.02], [-1.02, 1.88, 2.02], 0.024, trim, { lod: 1, seg: 4 });
    k.limb([-1.28, 0.42, 2.38], [-1.02, 1.88, 2.38], 0.024, trim, { lod: 1, seg: 4 });
  }
  if (k.lod === 0) {
    for (let i = 0; i < 5; i++) {
      const ly = 0.56 + i * 0.28;
      const lx = -1.25 + i * 0.05;
      k.limb([lx, ly, 2.02], [lx, ly, 2.38], 0.016, darkMetal, { lod: 0, seg: 4 });
    }
    for (const s of [-1, 1]) {
      k.limb([s * 0.80, 3.12, 2.74], [s * 1.18, 3.12, 2.96], 0.016, trim, { lod: 0, seg: 4 });
      k.box([s * 1.20, 3.00, 2.96], [0.06, 0.24, 0.14], trim, { lod: 0 });
      k.box([s * 0.52, 3.72, 2.84], [0.14, 0.09, 0.08], headMat, { lod: 0 });
      k.box([s * 0.88, 1.62, -3.90], [0.16, 0.09, 0.05], tailMat, { lod: 0 });
    }
    drawBeacon(k, ctx, 0, 3.90, 2.14);
  }

  // Feederhouse throat + wide 5.50 m front harvesting `header` (`hinge`)
  k.joint('header', { pivot: [0, 1.38, 1.68], axis: [-1, 0, 0], kind: 'hinge', min: -5, max: 25, rest: 0 }, () => {
    // Feederhouse conveyor duct
    sideProfile(k, 0, 0.24, [
      [1.64, 0.86], [3.08, 0.0], [3.08, 0.56], [1.64, 1.44],
    ], 1.16, trim, { lod: 2, name: 'feederhouse' });

    // Wide 5.50 m header trough & backplate (staggered in X/Y to prevent coplanar faces)
    const hdrW = 5.40;
    k.box([0, 0.12, 3.24], [hdrW, 0.82, 0.44], paint, { lod: 2, name: 'header_trough' });
    k.box([0, 0.10, 3.78], [hdrW - 0.04, 0.10, 0.72], darkMetal, { lod: 2, name: 'cutter_bed' });

    // Spiral header auger drum inside trough
    k.limb([-2.68, 0.46, 3.56], [2.68, 0.46, 3.56], 0.18, darkMetal, { lod: 1, seg: 8 });

    // Spinning pickup reel (5.4 m wide!)
    const reelY = 0.82, reelZ = 3.96, reelR = 0.36;
    const reelMat = abandoned ? 'rust' : (ctx.basePaint === 'plastic_red' ? 'plastic_yellow' : 'plastic_red');
    k.limb([-2.62, reelY, reelZ], [2.62, reelY, reelZ], 0.06, reelMat, { lod: 2, seg: 6, name: 'reel_axle' });
    if (k.lod <= 1) {
      for (let i = 0; i < 5; i++) {
        if (wrecked && i === 2) continue;
        const a = (i / 5) * Math.PI * 2;
        const by = reelY + Math.sin(a) * reelR;
        const bz = reelZ + Math.cos(a) * reelR;
        k.limb([-2.60, by, bz], [2.60, by, bz], 0.025, reelMat, { lod: 1, seg: 4 });
      }
    }
    if (k.lod === 0) {
      for (const sx of [-2.56, -1.28, 0, 1.28, 2.56]) {
        k.limb([sx - 0.02, reelY, reelZ], [sx + 0.02, reelY, reelZ], reelR, reelMat, { lod: 0, seg: 6 });
      }
      // Cutter bar sickle teeth along front edge
      for (let i = -12; i <= 12; i++) {
        k.box([i * 0.21, 0.10, 4.18], [0.06, 0.03, 0.12], steelMat, { lod: 0 });
      }
    }

    // Pointed side crop dividers (span X = ±2.80 => 5.60 m wide, Z = +4.60!)
    for (const s of [-1, 1]) {
      k.box([s * 2.74, 0.09, 3.56], [0.12, 0.80, 0.96], paint, { lod: 2, name: 'header_end' });
      k.limb([s * 2.74, 0.22, 3.98], [s * 2.74, 0.18, 4.60], 0.12, paint, { rEnd: 0.02, lod: 2, seg: 6, name: 'crop_divider' });
    }
  });

  if (dirty) {
    addDirtySplatter(k, [
      [0, 0.20, 3.44, 3.60, 0.24, 0.42],
      [-1.25, 1.32, -0.95, 0.04, 0.46, 2.40],
      [1.25, 1.32, -0.95, 0.04, 0.46, 2.40],
    ]);
  }
  if (wrecked) {
    addWreckDamage(k, [
      [0.16, 3.24, -2.55, 0.92, 0.035, 1.25, 'soot'],
      [-1.25, 1.75, 0.35, 0.04, 0.64, 1.35, 'soot'],
      [0.85, 3.69, 2.10, 0.56, 0.23, 0.82, 'metal_dark'],
    ]);
  }
  if (abandoned && k.lod === 0) {
    k.box([0.16, 3.24, -2.55], [0.85, 0.03, 1.15], 'rust', { lod: 0 });
  }
  if (abandoned) {
    addAbandonedDress(k, [
      [-1.38, 0.08, 1.15, 0.28],
      [1.16, 0.06, -2.45, 0.20],
      [-1.85, 0.22, 3.85, 0.26, [2.0, 0.4, 1.2]],
      [1.45, 0.22, 3.92, 0.24, [1.8, 0.4, 1.2]],
    ]);
  }

  k.point('seat_driver', [0, 2.26, 2.20], [0, 0, 1]);
  k.point('enter_l', [-1.68, 0, 2.15], [1, 0, 0]);
  k.point('light_head_l', [-0.52, 3.76, 2.88], [0, 0, 1], { kind: 'light', cone: 26 });
  k.point('light_head_r', [0.52, 3.76, 2.88], [0, 0, 1], { kind: 'light', cone: 26 });
  k.point('light_tail_l', [-0.88, 1.66, -3.93], [0, 0, -1]);
  k.point('light_tail_r', [0.88, 1.66, -3.93], [0, 0, -1]);
  k.point('exhaust', [0.75, 3.96, -2.95], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 5. MOBILE CRANE [2.75, 3.9, 13.0]
// ---------------------------------------------------------------------------
function buildMobileCrane(k, ctx) {
  const { paint, trim, darkMetal, steelMat, tireMat, glassMat, headMat, tailMat, seatMat, wrecked, abandoned, dirty } = ctx;

  // 4-axle / 8-wheel all-terrain carrier (seg=5 at LOD2 keeps 8*16 = 128 tris)
  const axles = [4.15, 2.35, -2.45, -4.25];
  for (let i = 0; i < axles.length; i++) {
    const az = axles[i];
    drawWheel(k, ctx, -1.04, az, 0.56, 0.42, { flat: (wrecked || abandoned) && i === 0, tread: true, rimScale: 0.52 });
    drawWheel(k, ctx, 1.04, az, 0.56, 0.42, { flat: abandoned && i === 3, tread: true, rimScale: 0.52 });
  }

  // Heavy carrier chassis deck (12.2 m long)
  k.box([0, 0.76, -0.05], [2.42, 0.62, 12.10], trim, { lod: 2, name: 'carrier_chassis' });

  // Outrigger stabilizer boxes & jacks (2.75 m outer width)
  for (const oz of [1.18, -5.38]) {
    k.box([0, 0.66, oz], [2.74, 0.44, 0.54], paint, { lod: 1, name: 'outrigger_box' });
    if (k.lod === 0) {
      for (const s of [-1, 1]) {
        k.cyl([s * 1.24, 0.36, oz], 0.08, 0.34, darkMetal, { lod: 0, seg: 6 });
        k.box([s * 1.24, 0.30, oz], [0.34, 0.06, 0.34], trim, { lod: 0 });
      }
    }
  }

  // Rear carrier engine deck behind front cab
  k.box([0, 1.38, 3.25], [2.34, 0.40, 3.05], paint, { lod: 1, name: 'carrier_deck' });

  // Low-offset front carrier driver cab (under folded boom clearance)
  sideProfile(k, 0, 0.88, [
    [4.88, 0.0], [6.28, 0.0], [6.28, 0.78], [4.88, 0.78],
  ], 2.40, paint, { lod: 2, name: 'carrier_cab_base' });

  sideProfile(k, 0, 1.66, [
    [4.92, 0.0], [6.22, 0.0], [6.08, 0.76], [4.92, 0.76],
  ], 2.30, glassMat, { lod: 2, name: 'carrier_cab_glass' });

  k.box([0, 2.38, 5.50], [2.36, 0.10, 1.20], paint, { lod: 1, name: 'carrier_cab_roof' });

  if (k.lod === 0) {
    for (const s of [-1, 1]) {
      // Cab pillars & mirrors
      k.limb([s * 1.15, 1.66, 6.20], [s * 1.15, 2.42, 6.06], 0.038, trim, { lod: 0, seg: 5 });
      k.limb([s * 1.15, 1.66, 4.94], [s * 1.15, 2.42, 4.94], 0.040, trim, { lod: 0, seg: 5 });
      k.box([s * 1.26, 1.98, 6.04], [0.06, 0.28, 0.12], trim, { lod: 0 });
      // Front bumper headlights & rear taillights
      k.box([s * 0.84, 1.06, 6.30], [0.24, 0.14, 0.06], headMat, { lod: 0 });
      k.box([s * 0.88, 1.02, -6.12], [0.22, 0.12, 0.05], tailMat, { lod: 0 });
    }
    k.box([0, 1.08, 6.30], [1.10, 0.34, 0.06], trim, { lod: 0 });
    // Driver & passenger seats inside glazed cab (y = 1.68..2.24, clear of chassis & base)
    k.box([-0.62, 1.68, 5.55], [0.46, 0.10, 0.44], seatMat, { lod: 0 });
    k.box([-0.62, 1.78, 5.36], [0.44, 0.46, 0.10], seatMat, { lod: 0 });
    k.box([0.62, 1.68, 5.55], [0.46, 0.10, 0.44], seatMat, { lod: 0 });
    k.box([0.62, 1.78, 5.36], [0.44, 0.46, 0.10], seatMat, { lod: 0 });
    // Exhaust behind front cab
    k.cyl([0.92, 1.78, 4.45], 0.07, 0.56, (dirty || wrecked) ? 'soot' : darkMetal, { lod: 0, seg: 6 });
  }

  // Boom cradle rest behind front cab
  k.box([0, 1.78, 3.70], [0.88, 0.36, 0.22], trim, { lod: 1 });

  // Slew ring pedestal on rear carrier
  k.cyl([0, 1.38, -2.20], 0.92, 0.22, darkMetal, { lod: 1, seg: 10 });

  // Turntable superstructure (`slew` hinge joint) + nested `boom` hinge joint
  k.joint('slew', { pivot: [0, 1.60, -2.20], axis: [0, 1, 0], kind: 'hinge', min: -120, max: 120, rest: 0 }, () => {
    // Rotating machinery house
    k.box([0, 1.60, -2.85], [2.40, 0.86, 3.60], paint, { lod: 2, name: 'slew_house' });
    // Heavy rear counterweight slab
    k.box([0, 1.72, -5.18], [2.46, 1.32, 1.08], trim, { lod: 2, name: 'counterweight' });

    // Crane operator cab on left (-X) side of turntable
    k.box([-0.82, 1.70, -0.75], [0.84, 0.62, 1.70], paint, { lod: 2, name: 'crane_cab_base' });
    sideProfile(k, -0.82, 2.32, [
      [-1.58, 0.0], [0.06, 0.0], [-0.08, 1.08], [-1.52, 1.08],
    ], 0.78, glassMat, { lod: 2, name: 'crane_cab_glass' });
    k.box([-0.82, 3.40, -0.78], [0.88, 0.12, 1.54], paint, { lod: 1, name: 'crane_cab_roof' });

    if (k.lod <= 1) {
      // Main boom lift cylinder supporting boom from slew deck
      k.limb([0.10, 2.02, -1.55], [0.10, 2.94, 0.20], 0.11, darkMetal, { lod: 1, seg: 6 });
    }
    if (k.lod === 0) {
      k.box([-0.82, 2.26, -0.82], [0.42, 0.10, 0.40], seatMat, { lod: 0 });
      k.box([-0.82, 2.36, -0.98], [0.40, 0.42, 0.08], seatMat, { lod: 0 });
      drawBeacon(k, ctx, 0, 3.04, -5.18);
      // Engine cooling louvers on slew side
      k.box([1.22, 1.88, -3.25], [0.04, 0.48, 1.65], darkMetal, { lod: 0 });
    }

    // Nested `boom` hinge joint riding on `slew`
    k.joint('boom', { pivot: [0, 2.86, -3.55], axis: [-1, 0, 0], kind: 'hinge', min: -2, max: 65, rest: 0 }, () => {
      // Telescoping multi-section crane boom (2 primary sections at LOD2 + collar + head)
      sideProfile(k, 0, 2.74, [
        [-3.75, 0.0], [2.45, 0.36], [2.45, 0.94], [-3.75, 0.76],
      ], 0.66, paint, { lod: 2, name: 'boom_outer' });

      sideProfile(k, 0, 3.06, [
        [2.45, 0.10], [6.15, 0.26], [6.15, 0.68], [2.45, 0.56],
      ], 0.50, darkMetal, { lod: 2, name: 'boom_inner' });

      if (k.lod <= 1) {
        // Middle telescoping collar stage
        sideProfile(k, 0, 2.96, [
          [2.15, 0.14], [4.35, 0.24], [4.35, 0.72], [2.15, 0.66],
        ], 0.58, paint, { lod: 1, name: 'boom_mid' });
      }

      // Boom head / sheave nose
      k.box([0, 3.22, 6.32], [0.54, 0.58, 0.56], trim, { lod: 1, name: 'boom_head' });
      if (k.lod === 0) {
        k.limb([-0.24, 3.32, 6.48], [0.24, 3.32, 6.48], 0.22, steelMat, { lod: 0, seg: 10 });
        // Side-stowed lattice jib frame on +X side of boom
        k.limb([0.42, 3.24, -1.80], [0.42, 3.44, 4.40], 0.032, trim, { lod: 0, seg: 4 });
        k.limb([0.42, 2.94, -1.80], [0.42, 3.14, 4.40], 0.032, trim, { lod: 0, seg: 4 });
      }

      // Stowed hoist cable & heavy sheave hook block tucked cleanly in front of cab
      k.limb([0, 3.24, 6.50], [0, 2.74, 6.50], 0.018, steelMat, { lod: 1, seg: 6, name: 'hoist_cable' });
      k.box([0, 2.40, 6.50], [0.24, 0.36, 0.30], paint, { lod: 2, name: 'hook_block' });
      if (k.lod <= 1) {
        // Curved steel crane hook
        k.limb([0, 2.40, 6.50], [0, 2.22, 6.50], 0.036, darkMetal, { lod: 1, seg: 6 });
        k.limb([0, 2.22, 6.50], [0, 2.10, 6.60], 0.034, darkMetal, { lod: 1, seg: 6 });
        k.limb([0, 2.10, 6.60], [0, 2.18, 6.72], 0.028, darkMetal, { lod: 1, seg: 6 });
      }

      k.point('hook', [0, 2.16, 6.56], [0, -1, 0]);
    });
  });

  if (dirty) {
    addDirtySplatter(k, [
      [-1.22, 0.72, 0.0, 0.04, 0.32, 8.60],
      [1.22, 0.72, 0.0, 0.04, 0.32, 8.60],
    ]);
  }
  if (wrecked) {
    addWreckDamage(k, [
      [0.14, 2.46, -2.90, 0.84, 0.035, 1.45, 'soot'],
      [-0.65, 1.66, 5.55, 0.96, 0.14, 1.15, 'soot'],
      [0.85, 1.78, 3.25, 0.62, 0.18, 1.45, 'metal_dark'],
    ]);
  }
  if (abandoned && k.lod === 0) {
    k.box([0.14, 2.46, -2.90], [0.76, 0.03, 1.25], 'rust', { lod: 0 });
  }
  if (abandoned) {
    addAbandonedDress(k, [
      [-1.04, 0.08, 4.15, 0.22],
      [1.04, 0.08, -4.25, 0.22],
      [-0.25, 2.48, 5.50, 0.18, [1.8, 0.35, 1.2]],
      [0.10, 3.04, -5.18, 0.24, [1.8, 0.35, 1.4]],
    ]);
  }

  k.point('seat_driver', [-0.62, 1.78, 5.55], [0, 0, 1]);
  k.point('enter_l', [-1.56, 0, 5.50], [1, 0, 0]);
  k.point('light_head_l', [-0.84, 1.12, 6.34], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_head_r', [0.84, 1.12, 6.34], [0, 0, 1], { kind: 'light', cone: 24 });
  k.point('light_tail_l', [-0.88, 1.08, -6.16], [0, 0, -1]);
  k.point('light_tail_r', [0.88, 1.08, -6.16], [0, 0, -1]);
  k.point('exhaust', [0.92, 2.34, 4.45], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 6. EXCAVATOR [3.0, 3.2, 7.2]
// ---------------------------------------------------------------------------
function buildExcavator(k, ctx) {
  const { paint, trim, darkMetal, steelMat, tireMat, glassMat, headMat, tailMat, seatMat, wrecked, abandoned, dirty } = ctx;
  const zSlew = -0.85;

  // 1. Heavy H-frame tracked undercarriage resting flush at y = 0
  for (const s of [-1, 1]) {
    const tx = s * 1.18;
    // Continuous grouser track loop (6-pt convex profile stays crisp and lean at LOD2)
    sideProfile(k, tx, 0.0, [
      [-2.62, 0.0], [0.92, 0.0], [1.25, 0.42],
      [0.94, 0.84], [-2.64, 0.84], [-2.94, 0.42],
    ], 0.58, tireMat, { lod: 2, name: 'track_belt' });

    // Track roller frame beam (wider than track belt so zero coplanar faces)
    k.box([tx, 0.22, zSlew], [0.62, 0.32, 2.95], paint, { lod: 1, name: 'roller_frame' });

    if (k.lod === 0) {
      // Front idler, rear drive sprocket, 7 bottom rollers & 2 top carrier rollers
      k.limb([tx - 0.30, 0.42, 0.92], [tx + 0.30, 0.42, 0.92], 0.31, darkMetal, { lod: 0, seg: 10 });
      k.limb([tx - 0.30, 0.42, -2.62], [tx + 0.30, 0.42, -2.62], 0.33, darkMetal, { lod: 0, seg: 10 });
      for (let i = 0; i < 7; i++) {
        const rz = -2.14 + i * 0.43;
        k.limb([tx - 0.29, 0.20, rz], [tx + 0.29, 0.20, rz], 0.14, darkMetal, { lod: 0, seg: 8 });
      }
      for (const cz of [-1.65, -0.05]) {
        k.limb([tx - 0.28, 0.74, cz], [tx + 0.28, 0.74, cz], 0.10, darkMetal, { lod: 0, seg: 8 });
      }
      // Steel grouser cleats along top & ends of track
      for (let i = 0; i < 12; i++) {
        const gz = -2.52 + i * 0.30;
        k.box([tx, 0.84, gz], [0.58, 0.03, 0.06], darkMetal, { lod: 0 });
      }
      if (abandoned) {
        k.box([tx, 0.56, zSlew], [0.64, 0.10, 2.20], 'soil', { lod: 0 });
      }
    }
  }

  // Transverse H-frame crossbeam & central carbody hub (staggered heights, zero coplanar faces)
  k.box([0, 0.30, zSlew], [2.10, 0.30, 1.80], trim, { lod: 2, name: 'h_frame_beam' });
  k.box([0, 0.42, zSlew], [1.44, 0.44, 1.48], trim, { lod: 2, name: 'carbody_hub' });

  // Center turntable slew ring pedestal
  k.cyl([0, 0.86, zSlew], 0.74, 0.16, darkMetal, { lod: 1, seg: 12, name: 'slew_ring' });

  // 2. Rotating upper superstructure (`slew` hinge joint) + nested `boom` & `bucket`
  k.joint('slew', { pivot: [0, 1.02, zSlew], axis: [0, 1, 0], kind: 'hinge', min: -180, max: 180, rest: 0 }, () => {
    // Revolving main deck floor
    k.box([0, 1.02, -1.32], [2.66, 0.26, 3.36], trim, { lod: 2, name: 'slew_deck' });

    // Rounded heavy rear counterweight (5-pt sloped convex profile)
    sideProfile(k, 0, 1.08, [
      [-3.12, 0.0], [-2.20, 0.0], [-2.20, 1.16], [-3.12, 1.16], [-3.30, 0.62],
    ], 2.68, wrecked ? 'metal_dark' : paint, { lod: 2, name: 'counterweight' });
    if (k.lod <= 1) {
      k.box([0, 1.16, -3.26], [2.46, 0.22, 0.14], trim, { lod: 1, name: 'counterweight_bumper' });
    }
    if (k.lod === 0) {
      // Rear radiator vents on counterweight face
      for (let i = 0; i < 3; i++) {
        k.box([0, 1.88 + i * 0.11, -3.14], [1.18, 0.04, 0.03], trim, { lod: 0 });
      }
    }

    // Rear engine hood & raised radiator intake hump
    k.box([0, 1.28, -1.67], [2.60, 0.86, 1.14], paint, { lod: 2, name: 'engine_hood' });
    k.box([0.14, 2.14, -1.80], [1.14, 0.16, 0.92], darkMetal, { lod: 1, name: 'engine_cowl' });

    // Exhaust stack (bent/sooty when wrecked)
    k.cyl([0.36, 2.30, -1.92], 0.065, 0.54, darkMetal, { lod: 1, seg: 8, name: 'exhaust_stack' });
    if (k.lod === 0) {
      const tipEnd = wrecked ? [0.58, 2.74, -2.06] : [0.42, 2.94, -2.04];
      k.limb([0.36, 2.84, -1.92], tipEnd, 0.045, (dirty || wrecked) ? 'soot' : darkMetal, { lod: 0, seg: 6 });
    }

    // Right-side (+X) hydraulic pump & cooler cowling (lower than cab for right visibility)
    sideProfile(k, 0.95, 1.28, [
      [-1.12, 0.0], [0.34, 0.0], [0.24, 0.58], [-1.12, 0.62],
    ], 0.74, paint, { lod: 2, name: 'hydraulic_cowl' });
    if (k.lod === 0) {
      k.box([1.32, 1.44, -0.44], [0.03, 0.34, 1.12], darkMetal, { lod: 0 });
      k.limb([0.66, 1.96, -1.04], [0.66, 1.96, 0.20], 0.020, trim, { lod: 0, seg: 5 });
      k.limb([0.66, 1.88, -1.04], [0.66, 1.96, -1.04], 0.020, trim, { lod: 0, seg: 5 });
      k.limb([0.66, 1.88, 0.20], [0.66, 1.96, 0.20], 0.020, trim, { lod: 0, seg: 5 });
    }

    // Left-offset (-X) glazed operator cab
    k.box([-0.84, 1.28, -0.36], [0.94, 0.42, 1.48], paint, { lod: 2, name: 'cab_base' });
    sideProfile(k, -0.84, 1.70, [
      [-1.08, 0.0], [0.34, 0.0], [0.16, 1.28], [-1.02, 1.28],
    ], 0.88, glassMat, { lod: 2, name: 'cab_glass' });

    // Cab roof cap (ajar/tilted look when wrecked)
    const roofOffX = wrecked ? -0.05 : 0;
    const roofOffY = wrecked ? 2.95 : 2.98;
    k.box([-0.84 + roofOffX, roofOffY, -0.42], [0.94, 0.14, 1.32], paint, { lod: 2, name: 'cab_roof' });

    // Cab interior seat, joysticks, pillars, catwalk step & roof light pod
    k.box([-0.84, 1.72, -0.48], [0.44, 0.10, 0.42], seatMat, { lod: 1, name: 'seat_cushion' });
    k.box([-0.84, 1.82, -0.66], [0.42, 0.48, 0.10], seatMat, { lod: 1, name: 'seat_back' });

    if (k.lod <= 1) {
      for (const s of [-1, 1]) {
        const px = -0.84 + s * 0.44;
        k.limb([px, 1.70, 0.32], [px, 2.98, 0.14], 0.036, trim, { lod: 1, seg: 5 });
        k.limb([px, 1.70, -1.06], [px, 2.98, -1.00], 0.040, trim, { lod: 1, seg: 5 });
      }
      // Roof forward work-light pod
      k.box([-0.84, roofOffY + 0.12, 0.22], [0.64, 0.09, 0.12], trim, { lod: 1 });
    }

    if (k.lod === 0) {
      // Twin control consoles & pilot joysticks (clear of seat cushion in X and Y)
      for (const s of [-1, 1]) {
        const jx = -0.84 + s * 0.30;
        k.box([jx, 1.70, -0.34], [0.12, 0.22, 0.44], trim, { lod: 0 });
        k.limb([jx, 1.92, -0.22], [jx, 2.12, -0.16], 0.015, darkMetal, { lod: 0, seg: 5 });
        k.ball([jx, 2.13, -0.16], 0.025, trim, { lod: 0, detail: 0 });
      }
      // Cab left door frame, latch, side catwalk step & grab rail
      k.limb([-1.29, 1.70, -0.26], [-1.29, 2.98, -0.26], 0.030, trim, { lod: 0, seg: 5 });
      k.box([-1.36, 1.04, -0.36], [0.16, 0.05, 1.24], darkMetal, { lod: 0 });
      k.limb([-1.30, 1.76, -0.22], [-1.36, 2.46, -0.22], 0.018, trim, { lod: 0, seg: 5 });
      // Cab roof headlights, rear taillights & beacon
      for (const lx of [-1.06, -0.62]) {
        k.box([lx, roofOffY + 0.14, 0.28], [0.12, 0.08, 0.05], (wrecked && lx < -0.9) ? 'gun_black' : headMat, { lod: 0 });
      }
      for (const s of [-1, 1]) {
        k.box([s * 0.96, 1.62, -3.14], [0.18, 0.09, 0.05], tailMat, { lod: 0 });
      }
      drawBeacon(k, ctx, -0.84 + roofOffX, roofOffY + 0.14, -0.84);
      // Wrecked shattered windshield frame bar
      if (wrecked) {
        k.limb([-1.24, 1.92, 0.28], [-0.46, 2.74, 0.18], 0.025, trim, { lod: 0, seg: 4 });
      }
    }

    // Center-right boom pedestal yoke & twin hydraulic lift cylinder barrels
    k.box([0.18, 1.28, -0.28], [0.46, 0.36, 0.72], trim, { lod: 1, name: 'boom_yoke' });
    if (k.lod <= 1) {
      for (const bx of [0.00, 0.36]) {
        k.limb([bx, 1.28, 0.24], [bx, 1.86, 0.86], 0.068, darkMetal, { lod: 1, seg: 6 });
      }
    }
    if (k.lod === 0) {
      k.limb([-0.08, 1.48, -0.18], [0.44, 1.48, -0.18], 0.055, steelMat, { lod: 0, seg: 8 });
    }

    // 3. Nested `boom` hinge joint (gooseneck boom + lift piston rods + stick arm)
    k.joint('boom', { pivot: [0.18, 1.48, -0.18], axis: [1, 0, 0], kind: 'hinge', min: -48, max: 12, rest: 0 }, () => {
      // Lower gooseneck boom segment (convex 5-pt profile)
      sideProfile(k, 0.18, 0.0, [
        [-0.26, 1.40], [-0.04, 1.38], [1.34, 2.66], [1.12, 3.10], [-0.26, 1.62],
      ], 0.36, paint, { lod: 2, name: 'boom_lower' });

      // Upper gooseneck boom segment (convex 4-pt profile, narrower 0.34 m to avoid coplanar sides)
      sideProfile(k, 0.18, 0.0, [
        [1.06, 2.70], [2.72, 2.58], [2.66, 2.90], [1.12, 3.10],
      ], 0.34, paint, { lod: 2, name: 'boom_upper' });

      // Forward-downward bent stick / dipper arm (convex 4-pt profile, width 0.28 m)
      sideProfile(k, 0.18, 0.0, [
        [2.56, 3.16], [2.46, 2.84], [3.22, 0.86], [3.42, 0.88], [2.76, 3.16],
      ], 0.28, paint, { lod: 2, name: 'stick_arm' });

      if (k.lod <= 1) {
        // Boom lift cylinder chrome piston rods + stick hydraulic cylinder
        for (const bx of [0.00, 0.36]) {
          k.limb([bx, 1.86, 0.86], [bx, 2.24, 1.24], 0.044, steelMat, { lod: 1, seg: 6 });
        }
        k.limb([0.18, 2.76, 0.72], [0.18, 3.10, 1.62], 0.068, darkMetal, { lod: 1, seg: 6 });
        k.limb([0.18, 3.10, 1.62], [0.18, 3.12, 2.66], 0.044, steelMat, { lod: 1, seg: 6 });
        // Bucket curl cylinder mounted along stick front
        k.limb([0.18, 2.58, 2.86], [0.18, 1.72, 3.18], 0.056, darkMetal, { lod: 1, seg: 6 });
        k.limb([0.18, 1.72, 3.18], [0.18, 1.10, 3.38], 0.036, steelMat, { lod: 1, seg: 6 });
      }

      if (k.lod === 0) {
        // Boom-to-stick pivot pin & bucket linkage dog-bone
        k.limb([-0.04, 2.74, 2.64], [0.40, 2.74, 2.64], 0.052, steelMat, { lod: 0, seg: 8 });
        k.limb([0.18, 1.22, 3.18], [0.18, 1.06, 3.42], 0.036, darkMetal, { lod: 0, seg: 5 });
        k.limb([0.18, 1.06, 3.42], [0.18, 0.90, 3.36], 0.032, darkMetal, { lod: 0, seg: 5 });
        // Twin hydraulic hoses along boom & boom floodlight
        for (const hx of [0.04, 0.32]) {
          k.limb([hx, 1.76, 0.14], [hx, 2.98, 1.18], 0.022, 'rubber', { lod: 0, seg: 4 });
        }
        k.box([-0.03, 2.48, 0.78], [0.08, 0.09, 0.12], headMat, { lod: 0 });
      }

      // 4. Nested `bucket` hinge joint at stick tip (curves open toward -Z, curls up at +90 deg)
      k.joint('bucket', { pivot: [0.18, 0.88, 3.32], axis: [1, 0, 0], kind: 'hinge', min: -45, max: 90, rest: 0 }, () => {
        const bucketMat = wrecked ? 'soot' : darkMetal;
        // Left & right bucket cheek plates (convex 4-pt side profile)
        for (const s of [-1, 1]) {
          sideProfile(k, 0.18 + s * 0.40, 0.0, [
            [3.16, 0.16], [3.64, 0.22], [3.68, 0.64], [3.20, 0.78],
          ], 0.06, bucketMat, { lod: 2, name: 'bucket_cheek' });
        }
        // Bucket curved back spine & bottom cutting lip (inset X = 0.74 between cheeks)
        k.box([0.18, 0.16, 3.40], [0.74, 0.06, 0.48], steelMat, { lod: 2, name: 'bucket_lip' });
        k.box([0.18, 0.22, 3.63], [0.74, 0.44, 0.08], bucketMat, { lod: 1, name: 'bucket_back' });
        k.box([0.18, 0.66, 3.44], [0.74, 0.08, 0.44], bucketMat, { lod: 1, name: 'bucket_top' });

        // Bucket top hanger ears & pivot pin
        if (k.lod <= 1) {
          for (const s of [-1, 1]) {
            k.box([0.18 + s * 0.16, 0.74, 3.32], [0.06, 0.28, 0.26], darkMetal, { lod: 1 });
          }
          // 3 primary forged teeth at LOD1 (+2 intermediate teeth at LOD0 = 5 teeth total)
          for (const tx of [-0.14, 0.18, 0.50]) {
            if (wrecked && tx === 0.18) continue;
            k.limb([tx, 0.18, 3.16], [tx, 0.12, 2.92], 0.036, steelMat, { rEnd: 0.015, lod: 1, seg: 5 });
          }
        }
        if (k.lod === 0) {
          for (const tx of [0.02, 0.34]) {
            k.limb([tx, 0.18, 3.16], [tx, 0.12, 2.92], 0.036, steelMat, { rEnd: 0.015, lod: 0, seg: 5 });
          }
          if (wrecked) {
            k.limb([0.18, 0.18, 3.16], [0.24, 0.22, 2.98], 0.034, 'metal_dark', { rEnd: 0.018, lod: 0, seg: 5 });
          }
          // 3 external wear ribs wrapping bucket back
          for (const rx of [-0.08, 0.18, 0.44]) {
            k.box([rx, 0.24, 3.68], [0.06, 0.38, 0.035], paint, { lod: 0 });
          }
          if (dirty || abandoned) {
            k.box([0.18, 0.22, 3.12], [0.68, 0.025, 0.16], 'soil', { lod: 0 });
          }
        }

        // State contents inside bucket scoop
        if (dirty) {
          k.ball([0.18, 0.36, 3.40], 0.22, 'soil', { lod: 1, detail: 0, squash: [1.3, 0.65, 0.9] });
        }
        if (abandoned) {
          k.ball([0.18, 0.30, 3.40], 0.18, 'leaf_dark', { lod: 0, detail: 0, squash: [1.4, 0.55, 1.0] });
        }

        k.point('bucket', [0.18, 0.38, 3.32], [0, -1, 0]);
      });
    });

    // Anchors inside slew (seat, cab entry, lights, exhaust)
    k.point('seat_driver', [-0.84, 1.82, -0.48], [0, 0, 1]);
    k.point('enter_l', [-1.72, 0, -0.36], [1, 0, 0]);
    k.point('light_head_l', [-1.06, roofOffY + 0.18, 0.31], [0, 0, 1], { kind: 'light', cone: 24 });
    k.point('light_head_r', [-0.62, roofOffY + 0.18, 0.31], [0, 0, 1], { kind: 'light', cone: 24 });
    k.point('light_tail_l', [-0.96, 1.66, -3.17], [0, 0, -1]);
    k.point('light_tail_r', [0.96, 1.66, -3.17], [0, 0, -1]);
    k.point('exhaust', [0.42, 2.94, -2.04], [0, 1, 0]);
  });

  // 3. State dress on undercarriage & upper house (rests in model space)
  if (dirty) {
    addDirtySplatter(k, [
      [-1.18, 0.42, zSlew, 0.66, 0.16, 2.20],
      [1.18, 0.42, zSlew, 0.66, 0.16, 2.20],
    ]);
  }
  if (wrecked) {
    addWreckDamage(k, [
      [0.24, 2.30, -1.78, 0.86, 0.05, 0.88, 'soot'],
      [1.15, 1.46, -0.38, 0.44, 0.36, 1.06, 'soot'],
      [-0.84, 3.09, -0.32, 0.62, 0.06, 0.74, 'soot'],
      [-0.22, 1.72, -3.26, 0.96, 0.44, 0.16, 'soot'],
    ]);
  }
  if (abandoned && k.lod === 0) {
    k.box([0.24, 2.30, -1.78], [0.66, 0.03, 0.68], 'rust', { lod: 0 });
  }
  if (abandoned) {
    addAbandonedDress(k, [
      [-1.18, 0.06, 0.82, 0.22],
      [1.18, 0.06, -2.42, 0.24],
      [-0.84, 3.12, -0.45, 0.18, [1.5, 0.35, 1.4]],
      [0.10, 2.24, -2.75, 0.24, [1.8, 0.35, 1.3]],
    ]);
  }
}
