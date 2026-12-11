// Carbine / assault rifle / SMG family (kit v2, docs/item-models.md).
// Held item: origin = grip_r [0, 0, 0], +Z = muzzle, +Y = up.
// Variants: carbine (0.84 m), rifle (0.96 m), smg (0.60 m).
export const meta = {
  id: 'carbine',
  kit: 2,
  group: 'weapon',
  title: 'Carbine / assault rifle / SMG family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['carbine', 'rifle', 'smg'] },
    state: { list: ['new', 'worn'] },
    optic: { list: ['none', 'red_dot', 'scope'] },
    light: { bool: true },
    foregrip: { bool: true },
  },
  defaults: { variant: 'carbine', state: 'new', optic: 'none', light: false, foregrip: false, seed: 1 },
  anchors: ['grip_r', 'grip_l', 'muzzle', 'eject', 'shoulder', 'sight', 'sling_front', 'sling_back', 'light'],
  samples: [
    { name: 'carbine (red dot + light + foregrip)', variant: 'carbine', state: 'new', optic: 'red_dot', light: true, foregrip: true, seed: 1 },
    { name: 'rifle (scope + worn)', variant: 'rifle', state: 'worn', optic: 'scope', light: false, foregrip: true, seed: 2 },
    { name: 'smg (iron sights + light)', variant: 'smg', state: 'new', optic: 'none', light: true, foregrip: false, seed: 3 },
    { name: 'carbine (stock, tan)', variant: 'carbine', state: 'new', optic: 'none', light: false, foregrip: false, seed: 4 },
  ],
};

// Variant dimensions in metres relative to grip_r = [0, 0, 0]
const SPECS = {
  carbine: {
    buttZ: -0.265, stockFrontZ: -0.110, tubeEndZ: -0.245,
    recBackZ: -0.085, recFrontZ: 0.135, recW: 0.036,
    hgEndZ: 0.365, hgW: 0.044,
    barrelEndZ: 0.535, muzzleZ: 0.575,
    magZ0: 0.082, magZ1: 0.136, magBotY: -0.145, magBendY: -0.042, magCurveZ: 0.032,
    foregripZ: 0.245, lightZ: 0.320, gripLZ: 0.265,
    chargeZ: -0.088, chargeSide: false,
    ironFrontZ: 0.390,
  },
  rifle: {
    buttZ: -0.285, stockFrontZ: -0.095, tubeEndZ: -0.260,
    recBackZ: -0.088, recFrontZ: 0.142, recW: 0.038,
    hgEndZ: 0.455, hgW: 0.044,
    barrelEndZ: 0.625, muzzleZ: 0.675,
    magZ0: 0.084, magZ1: 0.142, magBotY: -0.148, magBendY: -0.045, magCurveZ: 0.034,
    foregripZ: 0.300, lightZ: 0.405, gripLZ: 0.320,
    chargeZ: -0.091, chargeSide: false,
    ironFrontZ: 0.480,
  },
  smg: {
    buttZ: -0.205, stockFrontZ: -0.140, tubeEndZ: -0.175,
    recBackZ: -0.070, recFrontZ: 0.155, recW: 0.032,
    hgEndZ: 0.295, hgW: 0.038,
    barrelEndZ: 0.365, muzzleZ: 0.395,
    magZ0: 0.096, magZ1: 0.134, magBotY: -0.132, magBendY: -0.035, magCurveZ: 0.026,
    foregripZ: 0.215, lightZ: 0.260, gripLZ: 0.230,
    chargeZ: 0.215, chargeSide: true,
    ironFrontZ: 0.285,
  },
};

export function build(k, p) {
  k.ground(-10); // held weapon: keep all undersides closed
  const spec = SPECS[p.variant] || SPECS.carbine;
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded finish & furniture palette (always called outside LOD checks)
  const scheme = k.pick(['black', 'tan', 'olive', 'slate'], 'finish');
  const receiverMat = worn ? 'gun_metal' : (scheme === 'slate' ? 'gun_metal' : 'gun_black');
  const furnMat = worn
    ? (scheme === 'tan' ? 'canvas' : scheme === 'olive' ? 'olive' : 'metal_dark')
    : (scheme === 'tan' ? 'tan' : scheme === 'olive' ? 'olive' : scheme === 'slate' ? 'plastic_black' : 'gun_black');
  const barrelMat = worn ? 'metal_dark' : 'gun_metal';
  const railMat = worn ? 'metal_dark' : 'gun_black';
  const gripMat = worn
    ? (scheme === 'tan' ? 'canvas' : 'metal_dark')
    : (scheme === 'tan' ? 'tan' : 'rubber');
  const magMat = worn
    ? (scheme === 'tan' ? 'canvas' : 'metal_dark')
    : (scheme === 'tan' ? 'tan' : 'gun_metal');

  // --- Origin grip (grip_r at [0, 0, 0]) ---
  k.grip('grip_r', [0, 0, 0], [0, 0.94, 0.34], [0, 0.34, -0.94]);

  // Pistol grip (rakes back ~20 deg through [0, 0, 0])
  k.limb([0, -0.056, -0.021], [0, 0.038, 0.013], 0.0155, gripMat, { lod: 2, seg: [10, 6, 4][k.lod], rEnd: 0.017, caps: k.lod < 2 });
  k.limb([0, -0.060, -0.023], [0, -0.054, -0.020], 0.0175, 'rubber', { lod: 0, seg: 8 });
  if (k.lod === 0) {
    // Subtle stipple/finger-groove ribs matching grip tone
    for (const t of [-0.032, -0.014, 0.004]) {
      k.limb([0, t, t * 0.36], [0, t + 0.004, (t + 0.004) * 0.36], 0.0165, gripMat, { lod: 0, seg: 8 });
    }
  }

  // Trigger guard & trigger joint (0..18 deg hinge)
  k.box([0, 0.006, 0.035], [0.008, 0.004, 0.048], receiverMat, { lod: 0 });
  k.box([0, 0.006, 0.057], [0.008, 0.026, 0.004], receiverMat, { lod: 0, skip: ['-y'] });
  k.joint('trigger', { pivot: [0, 0.032, 0.034], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 18, rest: 0 }, () => {
    k.limb([0, 0.031, 0.034], [0, 0.015, 0.031], 0.003, worn ? 'metal' : 'gun_metal', { lod: 0, seg: 6 });
  });

  // --- Receiver + Top Rail ---
  const recLen = spec.recFrontZ - spec.recBackZ;
  const recMidZ = (spec.recFrontZ + spec.recBackZ) / 2;
  const recH = p.variant === 'smg' ? 0.056 : 0.062;
  const recBotY = 0.032;
  const recTopY = recBotY + recH;

  // Main receiver block (LOD2 silhouette)
  k.box([0, recBotY, recMidZ], [spec.recW, recH, recLen], receiverMat, { lod: 2, skip: ['+z'] });

  // Lower magwell flare & ejection port detail (LOD1 / LOD0)
  const mwMidZ = (spec.magZ0 + spec.magZ1) / 2;
  const mwLen = spec.magZ1 - spec.magZ0 + 0.012;
  k.box([0, 0.016, mwMidZ], [spec.recW - 0.002, 0.016, mwLen], receiverMat, { lod: 1, skip: ['+y'] });
  // Brass deflector, ejection port & controls (LOD0)
  k.box([spec.recW / 2 + 0.002, recBotY + 0.032, 0.042], [0.004, 0.018, 0.056], barrelMat, { lod: 0, skip: ['-x'] });
  k.box([spec.recW / 2 + 0.005, recBotY + 0.034, 0.002], [0.008, 0.016, 0.012], receiverMat, { lod: 0 });
  k.box([spec.recW / 2 + 0.002, recBotY + 0.012, 0.062], [0.004, 0.009, 0.012], 'gun_metal', { lod: 0, skip: ['-x'] }); // mag release
  k.box([-spec.recW / 2 - 0.002, recBotY + 0.018, 0.058], [0.004, 0.014, 0.008], 'gun_metal', { lod: 0, skip: ['+x'] }); // bolt catch
  k.box([-spec.recW / 2 - 0.0025, recBotY + 0.016, -0.032], [0.005, 0.006, 0.020], 'gun_metal', { lod: 0 }); // fire selector
  if (p.variant !== 'smg') {
    k.limb([spec.recW / 2 + 0.004, recBotY + 0.036, -0.042], [spec.recW / 2 + 0.008, recBotY + 0.036, -0.056], 0.0055, barrelMat, { lod: 0, seg: 6 }); // forward assist
  }

  k.point('eject', [spec.recW / 2 + 0.006, recBotY + 0.042, 0.044], [1, 0.25, 0]);

  // Continuous top Picatinny rail (LOD2 silhouette)
  const railStartZ = spec.recBackZ + 0.008;
  const railEndZ = spec.hgEndZ - 0.012;
  const railLen = railEndZ - railStartZ;
  const railMidZ = (railStartZ + railEndZ) / 2;
  const railH = 0.009;
  const railTopY = recTopY + railH;
  k.box([0, recTopY, railMidZ], [0.022, railH, railLen], railMat, { lod: 2, skip: ['-y'] });
  if (k.lod === 0) {
    for (let z = railStartZ + 0.010; z < railEndZ - 0.008; z += 0.016) {
      k.box([0, railTopY, z], [0.022, 0.003, 0.006], railMat, { lod: 0, skip: ['-y'] });
    }
  }

  // --- Handguard ---
  const hgLen = spec.hgEndZ - spec.recFrontZ;
  const hgMidZ = (spec.hgEndZ + spec.recFrontZ) / 2;
  const hgBotY = p.variant === 'smg' ? 0.042 : 0.046;
  const hgH = recTopY - hgBotY;
  const hgMat = p.variant === 'smg' ? gripMat : furnMat;

  if (p.variant !== 'smg') {
    k.box([0, hgBotY, hgMidZ], [spec.hgW, hgH, hgLen], hgMat, { lod: 2, skip: ['-z'] });
    for (const s of [-1, 1]) {
      k.box([s * (spec.hgW / 2 + 0.003), hgBotY + hgH * 0.35, hgMidZ], [0.006, 0.010, hgLen * 0.78], railMat, { lod: 1 });
    }
    if (k.lod === 0) {
      for (let z = spec.recFrontZ + 0.025; z < spec.hgEndZ - 0.020; z += 0.028) {
        k.box([0, hgBotY + hgH * 0.65, z], [spec.hgW + 0.003, 0.008, 0.014], 'gun_black', { lod: 0 });
      }
      if (p.variant === 'rifle') {
        // Bottom full-length accessory rail on rifle handguard
        k.box([0, hgBotY - 0.004, hgMidZ], [0.020, 0.004, hgLen * 0.82], railMat, { lod: 0, skip: ['+y'] });
      }
    }
  } else {
    // SMG rounded tropical/ribbed handguard (LOD2 silhouette, 8 tris at LOD2)
    k.limb([0, hgBotY + 0.019, spec.recFrontZ - 0.005], [0, hgBotY + 0.019, spec.hgEndZ], spec.hgW * 0.54, gripMat, { lod: 2, seg: [10, 8, 4][k.lod], caps: k.lod < 2 });
  }

  // --- Barrel, Gas Block & Muzzle Device ---
  const boreY = hgBotY + hgH * 0.52;
  const barStartZ = spec.hgEndZ - 0.010;
  const barR = p.variant === 'smg' ? 0.0095 : p.variant === 'rifle' ? 0.011 : 0.010;
  k.limb([0, boreY, barStartZ], [0, boreY, spec.barrelEndZ], barR, barrelMat, { lod: 2, seg: [10, 6, 4][k.lod], caps: k.lod < 2 });
  // Flash hider / rifle compensator / SMG tri-lug
  const muzR = p.variant === 'smg' ? 0.0115 : p.variant === 'rifle' ? 0.0135 : 0.0125;
  k.limb([0, boreY, spec.barrelEndZ], [0, boreY, spec.muzzleZ], muzR, worn ? 'soot' : 'gun_black', { lod: 1, seg: [10, 6, 4][k.lod] });
  if (p.variant === 'rifle' && k.lod === 0) {
    // Muzzle brake baffle rings
    for (const bz of [spec.barrelEndZ + 0.012, spec.barrelEndZ + 0.028]) {
      k.limb([0, boreY, bz], [0, boreY, bz + 0.006], muzR + 0.002, 'gun_metal', { lod: 0, seg: 8 });
    }
  }
  if (p.variant !== 'smg' && k.lod === 0) {
    // Gas block + gas tube
    k.box([0, boreY - 0.008, spec.ironFrontZ], [0.020, 0.028, 0.026], barrelMat, { lod: 0 });
    k.limb([0, boreY + 0.014, spec.recFrontZ], [0, boreY + 0.014, spec.ironFrontZ], 0.003, 'metal', { lod: 0, seg: 6 });
  }
  k.point('muzzle', [0, boreY, spec.muzzleZ + 0.003], [0, 0, 1]);
  k.point('sling_front', [-spec.hgW / 2, hgBotY + 0.010, spec.hgEndZ - 0.025], [-1, 0, 0]);
  k.point('mount_back', [0, boreY - 0.01, recMidZ + 0.04], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_chest', [0, boreY - 0.01, recMidZ + 0.04], [0, 0, 1], { up: [1, 0, 0] });

  // --- Charging Handle Joint (slide 8 cm back) ---
  if (spec.chargeSide) {
    k.joint('charging', { pivot: [-spec.hgW / 2, railTopY - 0.010, spec.chargeZ], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.08, rest: 0 }, () => {
      k.limb([-spec.hgW / 2 + 0.003, railTopY - 0.010, spec.chargeZ], [-spec.hgW / 2 - 0.014, railTopY - 0.008, spec.chargeZ - 0.006], 0.0045, 'rubber', { lod: 0, seg: 6 });
    });
  } else {
    k.joint('charging', { pivot: [0, recTopY - 0.008, spec.chargeZ], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.08, rest: 0 }, () => {
      k.box([0, recTopY - 0.012, spec.chargeZ + 0.025], [0.014, 0.008, 0.060], barrelMat, { lod: 0 });
      k.box([0, recTopY - 0.013, spec.chargeZ - 0.004], [0.046, 0.010, 0.012], receiverMat, { lod: 0 });
    });
  }

  // --- Curved Magazine Joint (slide down-forward 15 cm out of magwell) ---
  const magAxis = [0, -0.96, 0.28];
  const magTopY = recBotY + 0.006;
  const magW = p.variant === 'smg' ? 0.019 : 0.024;
  const magPts = [
    [spec.magZ0, magTopY],
    [spec.magZ0, spec.magBendY],
    [spec.magZ0 + spec.magCurveZ, spec.magBotY],
    [spec.magZ1 + spec.magCurveZ, spec.magBotY],
    [spec.magZ1, magTopY],
  ];
  k.joint('mag', { pivot: [0, 0.020, (spec.magZ0 + spec.magZ1) / 2], axis: magAxis, kind: 'slide', min: 0, max: 0.15, rest: 0 }, () => {
    // Convex 5-gon curved magazine (LOD2 silhouette)
    k.profile([0, 0, 0], magPts, magW, magMat, { lod: 2, rotY: -90 });
    // Floorplate bumper & base pull loop (LOD1 / LOD0)
    k.profile([0, 0, 0], [
      [spec.magZ0 + spec.magCurveZ - 0.002, spec.magBotY - 0.007],
      [spec.magZ1 + spec.magCurveZ + 0.003, spec.magBotY - 0.007],
      [spec.magZ1 + spec.magCurveZ + 0.002, spec.magBotY],
      [spec.magZ0 + spec.magCurveZ, spec.magBotY],
    ], magW + 0.004, 'rubber', { lod: 1, rotY: -90 });
    if (k.lod === 0) {
      // Narrow vertical grip ridge on front edge of curved mag (stays inside mag width)
      k.limb([0, spec.magBendY, spec.magZ1 + 0.002], [0, spec.magBotY + 0.006, spec.magZ1 + spec.magCurveZ], 0.004, 'rubber', { lod: 0, seg: 6 });
    }
  });

  // --- Buffer Tube / Stock Rails (fixed) + Collapsible Stock Joint (10 cm) ---
  const tubeY = recTopY - 0.022;
  if (p.variant !== 'smg') {
    k.limb([0, tubeY, spec.recBackZ], [0, tubeY, spec.tubeEndZ], 0.015, barrelMat, { lod: 1, seg });
  }
  k.joint('stock', { pivot: [0, tubeY, spec.stockFrontZ], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.1, rest: 0 }, () => {
    if (p.variant === 'smg') {
      // PDW retractable stock: rubber buttpad + dual wire struts (LOD2 <= 80 tris)
      k.limb([0, tubeY - 0.056, spec.buttZ + 0.012], [0, tubeY + 0.008, spec.buttZ + 0.012], 0.014, 'rubber', { lod: 2, seg: [8, 6, 4][k.lod], caps: k.lod < 2 });
      k.limb([0, tubeY, spec.buttZ + 0.014], [0, tubeY, spec.recBackZ + 0.045], 0.0045, barrelMat, { lod: 2, seg: [8, 6, 4][k.lod], caps: k.lod < 2 });
      k.limb([-0.015, tubeY - 0.006, spec.buttZ + 0.016], [-0.015, tubeY - 0.006, spec.recBackZ + 0.045], 0.0038, barrelMat, { lod: 1, seg: 6 });
      k.limb([0.015, tubeY - 0.006, spec.buttZ + 0.016], [0.015, tubeY - 0.006, spec.recBackZ + 0.045], 0.0038, barrelMat, { lod: 1, seg: 6 });
    } else if (p.variant === 'rifle') {
      // Tactical DMR/precision rifle stock: full lower bridge + raised cheek riser + thick rubber recoil pad
      const stPts = [
        [spec.buttZ + 0.014, -0.032],
        [spec.buttZ + 0.095, -0.026],
        [spec.stockFrontZ, 0.016],
        [spec.stockFrontZ, recTopY - 0.004],
        [spec.buttZ + 0.014, recTopY - 0.002],
      ];
      k.profile([0, 0, 0], stPts, 0.034, furnMat, { lod: 2, rotY: -90 });
      k.box([0, -0.032, spec.buttZ + 0.007], [0.036, 0.124, 0.014], 'rubber', { lod: 1 });
      if (k.lod === 0) {
        k.box([0, recTopY - 0.002, (spec.buttZ + spec.stockFrontZ) / 2], [0.038, 0.011, 0.105], 'rubber', { lod: 0, skip: ['-y'] });
        k.limb([-0.017, -0.012, spec.buttZ + 0.028], [-0.017, -0.012, spec.stockFrontZ - 0.012], 0.005, 'gun_metal', { lod: 0, seg: 6 });
      }
    } else {
      // M4 Crane-style collapsible carbine stock
      const stPts = [
        [spec.buttZ + 0.010, -0.022],
        [spec.buttZ + 0.034, -0.022],
        [spec.stockFrontZ, 0.044],
        [spec.stockFrontZ, recTopY - 0.006],
        [spec.buttZ + 0.010, recTopY - 0.006],
      ];
      k.profile([0, 0, 0], stPts, 0.034, furnMat, { lod: 2, rotY: -90 });
      k.box([0, -0.022, spec.buttZ + 0.005], [0.036, 0.110, 0.010], 'rubber', { lod: 1 });
      if (k.lod === 0) {
        for (const s of [-1, 1]) k.limb([s * 0.016, tubeY - 0.006, spec.buttZ + 0.020], [s * 0.016, tubeY - 0.006, spec.stockFrontZ - 0.010], 0.008, furnMat, { lod: 0, seg: 6 });
      }
    }
    k.point('shoulder', [0, tubeY - 0.022, spec.buttZ], [0, 0, -1]);
    k.point('sling_back', [-0.018, tubeY - 0.030, spec.buttZ + 0.035], [-1, 0, 0]);
  });

  // --- Optics & Iron Sights ---
  if (p.optic === 'red_dot') {
    const rdZ = 0.025;
    k.box([0, railTopY, rdZ], [0.024, 0.011, 0.040], railMat, { lod: 1, skip: ['-y'] });
    k.limb([0, railTopY + 0.022, rdZ - 0.026], [0, railTopY + 0.022, rdZ + 0.026], 0.016, 'gun_black', { lod: 1, seg });
    k.limb([0, railTopY + 0.022, rdZ - 0.027], [0, railTopY + 0.022, rdZ + 0.027], 0.013, 'lens', { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.limb([0.015, railTopY + 0.022, rdZ], [0.020, railTopY + 0.022, rdZ], 0.004, 'gun_metal', { lod: 0, seg: 6 });
    }
    k.point('sight', [0, railTopY + 0.022, rdZ - 0.030], [0, 0, 1]);
  } else if (p.optic === 'scope') {
    const scZ = 0.010;
    for (const rz of [scZ - 0.042, scZ + 0.038]) {
      k.box([0, railTopY, rz], [0.024, 0.014, 0.016], railMat, { lod: 1, skip: ['-y'] });
    }
    k.limb([0, railTopY + 0.024, scZ - 0.060], [0, railTopY + 0.024, scZ + 0.060], 0.013, 'gun_black', { lod: 1, seg });
    k.limb([0, railTopY + 0.024, scZ - 0.105], [0, railTopY + 0.024, scZ - 0.055], 0.019, 'gun_black', { lod: 1, seg, rEnd: 0.014 });
    k.limb([0, railTopY + 0.024, scZ + 0.055], [0, railTopY + 0.024, scZ + 0.105], 0.014, 'gun_black', { lod: 1, seg, rEnd: 0.021 });
    k.limb([0, railTopY + 0.024, scZ - 0.106], [0, railTopY + 0.024, scZ - 0.102], 0.017, 'lens', { lod: 1, seg: Math.min(seg, 8) });
    k.limb([0, railTopY + 0.024, scZ + 0.102], [0, railTopY + 0.024, scZ + 0.106], 0.019, 'lens', { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.limb([0, railTopY + 0.034, scZ], [0, railTopY + 0.043, scZ], 0.006, 'gun_metal', { lod: 0, seg: 6 });
      k.limb([0.011, railTopY + 0.024, scZ], [0.020, railTopY + 0.024, scZ], 0.006, 'gun_metal', { lod: 0, seg: 6 });
    }
    k.point('sight', [0, railTopY + 0.024, scZ - 0.107], [0, 0, 1]);
  } else {
    const rearZ = spec.recBackZ + 0.024;
    k.box([0, railTopY, rearZ], [0.022, 0.016, 0.022], barrelMat, { lod: 1, skip: ['-y'] });
    if (p.variant === 'smg') {
      k.box([0, railTopY, spec.ironFrontZ], [0.016, 0.018, 0.018], barrelMat, { lod: 1, skip: ['-y'] });
    } else {
      k.profile([0, 0, 0], [
        [spec.ironFrontZ - 0.014, boreY],
        [spec.ironFrontZ + 0.014, boreY],
        [spec.ironFrontZ + 0.008, railTopY + 0.019],
        [spec.ironFrontZ - 0.008, railTopY + 0.019],
      ], 0.014, barrelMat, { lod: 1, rotY: -90 });
    }
    k.point('sight', [0, railTopY + 0.013, rearZ - 0.012], [0, 0, 1]);
  }

  // --- Foregrip (bool) & Support Grip (grip_l) ---
  if (p.foregrip) {
    k.box([0, hgBotY - 0.009, spec.foregripZ], [0.024, 0.009, 0.034], railMat, { lod: 1, skip: ['+y'] });
    k.limb([0, hgBotY - 0.072, spec.foregripZ], [0, hgBotY - 0.006, spec.foregripZ], 0.014, gripMat, { lod: 1, seg: [10, 6, 4][k.lod], rEnd: 0.015 });
    k.grip('grip_l', [0, hgBotY - 0.042, spec.foregripZ], [0, 1, 0], [-0.8, 0, -0.6]);
  } else {
    k.grip('grip_l', [0, hgBotY + 0.004, spec.gripLZ], [0, 0, 1], [0, 1, 0]);
  }

  // --- Weapon Light under the fore-end (bool) + light anchor ---
  const ltY = hgBotY - 0.016;
  const ltTipZ = spec.lightZ + 0.044;
  if (p.light) {
    k.box([0, hgBotY - 0.009, spec.lightZ], [0.022, 0.009, 0.030], railMat, { lod: 1, skip: ['+y'] });
    k.limb([0, ltY, spec.lightZ - 0.032], [0, ltY, spec.lightZ + 0.024], 0.012, 'gun_black', { lod: 1, seg: [10, 6, 4][k.lod] });
    k.limb([0, ltY, spec.lightZ + 0.024], [0, ltY, ltTipZ], 0.0125, 'gun_metal', { lod: 1, seg: [10, 6, 4][k.lod], rEnd: 0.0145 });
    k.limb([0, ltY, ltTipZ], [0, ltY, ltTipZ + 0.003], 0.013, 'lamp_glow', { lod: 1, seg: [8, 6, 4][k.lod] });
  }
  k.point('light', [0, ltY, p.light ? ltTipZ + 0.004 : spec.lightZ], [0, 0, 1], { kind: 'light', cone: 20 });

  // --- Worn State Wear Marks (LOD0 & LOD1) ---
  if (worn) {
    // Bare-metal edge scuffs along receiver, magwell & handguard + barrel wear
    k.limb([-spec.recW / 2, recTopY, spec.recBackZ + 0.015], [-spec.recW / 2, recTopY, spec.recFrontZ - 0.015], 0.003, 'metal', { lod: 1, seg: 4 });
    k.limb([spec.recW / 2, recTopY, spec.recBackZ + 0.015], [spec.recW / 2, recTopY, spec.recFrontZ - 0.015], 0.003, 'metal', { lod: 1, seg: 4 });
    k.limb([-spec.recW / 2, 0.016, spec.magZ0], [spec.recW / 2, 0.016, spec.magZ0], 0.003, 'metal', { lod: 0, seg: 4 });
    k.limb([0, boreY, spec.barrelEndZ - 0.030], [0, boreY, spec.barrelEndZ - 0.006], barR + 0.0015, 'metal', { lod: 0, seg: 6 });
    k.limb([0, boreY, spec.muzzleZ - 0.012], [0, boreY, spec.muzzleZ + 0.001], muzR + 0.0005, 'soot', { lod: 0, seg: 6 });
  }
}
