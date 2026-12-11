// Handgun family (kit v2, docs/item-models.md): service, compact, suppressed, revolver.
// Frame: held weapon — origin = grip_r [0, 0, 0], +Z = muzzle, +Y = up, grip raked back 18 deg.
export const meta = {
  id: 'pistol',
  kit: 2,
  group: 'weapon',
  title: 'Handgun family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['service', 'compact', 'suppressed', 'revolver'] },
    state: { list: ['new', 'worn'] },
    holster: { bool: true },
  },
  defaults: { variant: 'service', state: 'new', holster: false, seed: 1 },
  anchors: ['grip_r', 'grip_l', 'muzzle', 'eject', 'sight'],
  samples: [
    { name: 'service, new', variant: 'service', state: 'new', holster: false, seed: 1 },
    { name: 'compact, worn', variant: 'compact', state: 'worn', holster: false, seed: 2 },
    { name: 'suppressed, tactical', variant: 'suppressed', state: 'new', holster: false, seed: 3 },
    { name: 'revolver, wood grip', variant: 'revolver', state: 'new', holster: false, seed: 4 },
    { name: 'service in holster', variant: 'service', state: 'new', holster: true, seed: 5 },
  ],
};

// 18 deg grip rake unit vectors: up-forward along grip axis, down-back for mag drop
const RAKE_Y = 0.951;
const RAKE_Z = 0.309;

export function build(k, p) {
  k.ground(-10); // held item: close all undersides below y = 0

  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded finish choices (always evaluated outside any k.lod branch)
  const slideChoice = k.pick(['gun_black', 'gun_metal', 'gun_black'], 'slide finish');
  const frameChoice = k.pick(['plastic_black', 'gun_black', 'tan', 'olive'], 'frame polymer');
  const revFrameChoice = k.pick(['gun_metal', 'blade', 'gun_black'], 'revolver finish');
  const revGripChoice = k.pick(['wood_stock', 'rubber'], 'revolver grip');
  const holsterMat = p.variant === 'revolver'
    ? (worn ? 'leather' : k.pick(['leather', 'rubber'], 'holster material'))
    : (worn ? 'metal_dark' : k.pick(['plastic_black', 'leather', 'tan'], 'holster material'));

  const slideMat = worn ? 'metal_dark' : slideChoice;
  const frameMat = worn && frameChoice !== 'plastic_black' ? 'metal_dark' : frameChoice;
  const gripPanelMat = worn ? 'metal_dark' : 'rubber';
  const barrelMat = worn ? 'metal' : 'blade';
  const accentMat = worn ? 'metal' : 'gun_metal';

  const ctx = {
    seg, worn, slideMat, frameMat, gripPanelMat, barrelMat, accentMat,
    revFrameMat: worn ? 'metal_dark' : revFrameChoice,
    revGripMat: worn && revGripChoice === 'wood_stock' ? 'wood_light' : revGripChoice,
    holsterMat,
  };

  if (p.variant === 'revolver') buildRevolver(k, p, ctx);
  else buildSemiAuto(k, p, ctx);
}

// Helper: convex 2D side profile extruded across X (pts in [z, y] relative to `at`)
function sideProfile(k, at, pts, widthX, mat, o = {}) {
  return k.profile(at, pts, widthX, mat, { ...o, rotY: -90 });
}

// Shared grip & support-hand grips for all handguns
function emitGrips(k, leftX = -0.015, leftZ = 0.012) {
  k.grip('grip_r', [0, 0, 0], [0, RAKE_Y, RAKE_Z], [0, RAKE_Z, -RAKE_Y]);
  k.grip('grip_l', [leftX, 0.002, leftZ], [0, 0.44, 0.898], [-1, 0, 0]);
  k.point('mount_belt', [0, 0.032, 0.06], [0, 0, 1], { up: [-1, 0, 0] });
}

// Semi-automatic family: service, compact, suppressed
function buildSemiAuto(k, p, c) {
  const isCompact = p.variant === 'compact';
  const isSupp = p.variant === 'suppressed';

  // Variant geometry dimensions
  const slideW = isCompact ? 0.025 : 0.028;
  const frameW = isCompact ? 0.024 : 0.027;
  const slideZ0 = isCompact ? -0.036 : -0.042;     // rear of slide
  const slideZ1 = isCompact ? 0.126 : 0.144;       // front of slide
  const dustZ1 = isCompact ? 0.118 : 0.136;        // front of frame dust cover
  const gripBotD = isCompact ? 0.042 : 0.056;      // distance down-back from grip_r to magwell bottom
  const gripTopD = 0.032;                          // distance up-forward to under slide rail
  const sightH = isSupp ? 0.009 : 0.0055;          // raised suppressor-height sights

  const botY = -gripBotD * RAKE_Y;
  const botZ = -gripBotD * RAKE_Z;
  const topY = gripTopD * RAKE_Y;
  const topZ = gripTopD * RAKE_Z;

  // Anchors (outside k.lod branches)
  emitGrips(k, -frameW * 0.55, 0.012);
  const muzzleZ = isSupp ? 0.320 : slideZ1 + 0.002;
  k.point('muzzle', [0, 0.057, muzzleZ], [0, 0, 1]);
  k.point('eject', [slideW * 0.5 + 0.002, 0.062, 0.046], [0.92, 0.39, 0]);
  k.point('sight', [0, 0.072 + sightH, slideZ0 + 0.012], [0, 0, 1]);
  k.point('mag_well', [0, botY, botZ], [0, -RAKE_Y, -RAKE_Z]);

  // --- FRAME + GRIP (LOD2 mass) ---
  // Raked 18° grip core (single clean convex profile for LOD2 silhouette)
  const fHalf = 0.017;
  const bHalf = 0.020;
  sideProfile(k, [0, 0, 0], [
    [botZ - bHalf, botY],
    [botZ + fHalf, botY],
    [topZ + fHalf, topY + 0.006],
    [-0.044, 0.036],      // beaver tail tang
    [topZ - bHalf - 0.005, topY - 0.004],
  ], frameW, c.frameMat, { lod: 2 });

  // Dust cover / frame rail block under slide
  sideProfile(k, [0, 0, 0], [
    [-0.015, 0.031],
    [dustZ1, 0.033],
    [dustZ1 - 0.006, 0.047],
    [-0.038, 0.047],
  ], frameW - 0.001, c.frameMat, { lod: 2 });

  // Textured grip side panels (slightly proud in X, shorter in Y/Z so no flush overlap)
  sideProfile(k, [0, 0, 0], [
    [botZ - bHalf + 0.006, botY + 0.008],
    [botZ + fHalf - 0.005, botY + 0.008],
    [topZ + fHalf - 0.006, topY - 0.004],
    [topZ - bHalf + 0.003, topY - 0.006],
  ], frameW + 0.004, c.gripPanelMat, { lod: 1 });

  // Trigger guard (curved loop under dust cover)
  const tgZ = 0.058;
  k.limb([0, 0.033, 0.014], [0, 0.011, 0.022], 0.0032, c.frameMat, { lod: 1, seg: Math.min(c.seg, 6) });
  k.limb([0, 0.011, 0.022], [0, 0.011, tgZ], 0.0032, c.frameMat, { lod: 1, seg: Math.min(c.seg, 6) });
  k.limb([0, 0.011, tgZ], [0, 0.034, tgZ + 0.004], 0.0032, c.frameMat, { lod: 1, seg: Math.min(c.seg, 6) });

  // Accessory rail ribs under dust cover (service & suppressed at LOD0)
  if (!isCompact) {
    for (let z = 0.080; z <= 0.124; z += 0.011) {
      k.box([0, 0.029, z], [frameW * 0.72, 0.004, 0.0055], c.accentMat, { lod: 0 });
    }
  }

  // Controls on left (-X) and right (+X) frame at LOD0: slide stop, mag release, takedown lever
  k.box([-frameW * 0.5 - 0.002, 0.038, 0.026], [0.003, 0.006, 0.020], c.accentMat, { lod: 0 });
  k.box([-frameW * 0.5 - 0.002, 0.020, 0.013], [0.003, 0.007, 0.007], c.accentMat, { lod: 0 });
  k.box([-frameW * 0.5 - 0.002, 0.039, 0.068], [0.003, 0.006, 0.009], c.accentMat, { lod: 0 });

  // --- STATIONARY BARREL & GUIDE ROD (remains fixed when slide locks back) ---
  const bEnd = isSupp ? 0.160 : slideZ1 + 0.001;
  k.limb([0, 0.057, 0.030], [0, 0.057, bEnd], 0.0066, c.barrelMat, { lod: isSupp ? 2 : 1, seg: c.seg });
  k.limb([0, 0.044, 0.052], [0, 0.044, slideZ1 - 0.004], 0.0036, c.accentMat, { lod: 0, seg: Math.min(c.seg, 8) });
  if (!isSupp) {
    k.limb([0, 0.057, bEnd - 0.002], [0, 0.057, bEnd + 0.001], 0.0042, 'soot', { lod: 0, seg: Math.min(c.seg, 8) });
  }

  // Suppressor (mounted on barrel, stays stationary when slide locks back)
  if (isSupp) {
    // Mounting piston collar
    k.limb([0, 0.057, 0.155], [0, 0.057, 0.178], 0.0135, c.accentMat, { lod: 1, seg: c.seg });
    // Main suppressor tube (LOD2 silhouette)
    k.limb([0, 0.057, 0.176], [0, 0.057, 0.316], 0.0165, c.slideMat, { lod: 2, seg: c.seg });
    // Front endcap & bore
    k.limb([0, 0.057, 0.316], [0, 0.057, 0.320], 0.0165, c.accentMat, { lod: 1, seg: c.seg, rEnd: 0.0135 });
    k.limb([0, 0.057, 0.318], [0, 0.057, 0.321], 0.0048, 'soot', { lod: 0, seg: Math.min(c.seg, 8) });
    // Baffle / grip rings on suppressor at LOD0
    for (const rz of [0.184, 0.194, 0.296, 0.306]) {
      k.limb([0, 0.057, rz], [0, 0.057, rz + 0.004], 0.0172, c.accentMat, { lod: 0, seg: c.seg });
    }
    if (c.worn) {
      k.limb([0, 0.057, 0.232], [0, 0.057, 0.258], 0.0168, 'metal', { lod: 0, seg: Math.min(c.seg, 8) });
    }
  }

  // --- TRIGGER JOINT ---
  k.joint('trigger', { pivot: [0, 0.032, 0.036], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 22, rest: 0 }, () => {
    k.limb([0, 0.032, 0.036], [0, 0.022, 0.043], 0.003, c.accentMat, { lod: 1, seg: Math.min(c.seg, 6) });
    k.limb([0, 0.022, 0.043], [0, 0.014, 0.039], 0.0028, c.accentMat, { lod: 1, seg: Math.min(c.seg, 6) });
  });

  // --- MAGAZINE JOINT (drops down-back out of grip along 18° rake) ---
  k.joint('mag', { pivot: [0, botY, botZ], axis: [0, -RAKE_Y, -RAKE_Z], kind: 'slide', min: 0, max: 0.11, rest: 0 }, () => {
    const mTopD = -0.018;
    const mBotD = gripBotD;
    const mTopY = -mTopD * RAKE_Y, mTopZ = -mTopD * RAKE_Z;
    const mBotY = -mBotD * RAKE_Y, mBotZ = -mBotD * RAKE_Z;
    // Magazine tube hidden inside grip at rest, revealed when dropped
    sideProfile(k, [0, 0, 0], [
      [mBotZ - 0.013, mBotY],
      [mBotZ + 0.012, mBotY],
      [mTopZ + 0.012, mTopY],
      [mTopZ - 0.013, mTopY],
    ], 0.018, 'gun_metal', { lod: 1 });
    // Basepad at bottom of grip (pinky spur on compact, extended on suppressed)
    const padH = isSupp ? 0.010 : 0.007;
    const spurZ = isCompact ? 0.021 : 0.016;
    const spurDrop = isCompact ? 0.004 : 0;
    sideProfile(k, [0, 0, 0], [
      [mBotZ - 0.018, mBotY - padH],
      [mBotZ + spurZ, mBotY - padH - spurDrop],
      [mBotZ + 0.015, mBotY],
      [mBotZ - 0.017, mBotY],
    ], frameW - 0.001, 'plastic_black', { lod: 1 });
    // Top cartridge & follower (visible when mag drops out)
    k.limb([0, mTopY + 0.002, mTopZ - 0.006], [0, mTopY + 0.004, mTopZ + 0.012], 0.0042, 'brass', { lod: 0, seg: Math.min(c.seg, 8) });
  });

  // --- SLIDE JOINT (locks back 3.5 cm) ---
  k.joint('slide', { pivot: [0, 0.058, 0.05], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.035, rest: 0 }, () => {
    // Main slide body (LOD2 mass)
    const noseCut = isCompact ? 0.007 : 0.004;
    sideProfile(k, [0, 0, 0], [
      [slideZ0, 0.047],
      [slideZ1, 0.047],
      [slideZ1 - noseCut, 0.068],
      [slideZ0 + 0.004, 0.068],
    ], slideW, c.slideMat, { lod: 2 });

    // Beveled upper slide crown (LOD1)
    sideProfile(k, [0, 0, 0], [
      [slideZ0 + 0.004, 0.066],
      [slideZ1 - noseCut, 0.066],
      [slideZ1 - noseCut - 0.004, 0.072],
      [slideZ0 + 0.007, 0.072],
    ], slideW - 0.007, c.slideMat, { lod: 1 });

    // Ejection port / chamber hood (contrasting steel visible on +X and top)
    k.box([0.003, 0.060, 0.046], [slideW - 0.003, 0.010, 0.028], c.barrelMat, { lod: 1 });

    // Rear & front iron sights on slide (LOD1)
    const rsZ = slideZ0 + 0.012;
    const fsZ = slideZ1 - 0.012;
    k.box([-0.0055, 0.071, rsZ], [0.0045, sightH, 0.010], c.accentMat, { lod: 1 });
    k.box([0.0055, 0.071, rsZ], [0.0045, sightH, 0.010], c.accentMat, { lod: 1 });
    k.box([0, 0.071, fsZ], [0.0035, sightH, 0.010], c.accentMat, { lod: 1 });
    // High-visibility white front sight dot (LOD0)
    k.box([0, 0.071 + sightH * 0.5, fsZ - 0.0045], [0.0026, 0.0026, 0.0026], 'plastic_white', { lod: 0 });

    // Rear & front cocking serrations (LOD0, raised 2 mm ribs on slide sides)
    for (let z = slideZ0 + 0.010; z <= slideZ0 + 0.032; z += 0.0055) {
      k.box([0, 0.050, z], [slideW + 0.0025, 0.014, 0.0028], c.accentMat, { lod: 0 });
    }
    if (!isCompact) {
      for (let z = slideZ1 - 0.030; z <= slideZ1 - 0.014; z += 0.0055) {
        k.box([0, 0.050, z], [slideW + 0.0025, 0.014, 0.0028], c.accentMat, { lod: 0 });
      }
    }

    // Worn state: holster edge wear on slide nose, top ridge, and rear corners
    if (c.worn) {
      k.box([0, 0.068, slideZ1 - 0.026], [slideW - 0.004, 0.005, 0.034], 'metal', { lod: 0 });
      k.box([0, 0.050, slideZ1 - 0.014], [slideW + 0.003, 0.011, 0.018], 'metal', { lod: 0 });
      k.box([0, 0.068, slideZ0 + 0.018], [slideW - 0.004, 0.003, 0.018], 'rust', { lod: 0 });
    }
  });

  // Optional belt holster around slide & trigger guard
  if (p.holster) {
    drawHolster(k, c, {
      halfW: slideW * 0.5 + 0.0025,
      z0: 0.018,
      z1: isCompact ? 0.120 : 0.138,
      yBot: 0.008,
      yTop: 0.064,
      openBottom: isSupp,
    });
  }
}

// Revolver family: curved grip, top strap, fluted cylinder swinging out left (-X), spur hammer, heavy ribbed barrel
function buildRevolver(k, p, c) {
  const seg = c.seg;

  // Anchors (outside k.lod branches)
  emitGrips(k, -0.015, 0.010);
  k.point('muzzle', [0, 0.066, 0.213], [0, 0, 1]);
  k.point('eject', [-0.035, 0.050, 0.020], [0, 0, -1]);
  k.point('sight', [0, 0.085, 0.006], [0, 0, 1]);

  // --- GRIP & FRAME (LOD2 mass <= 80 tris: 12 + 12 + 12 + 12 + 20 = 68 tris) ---
  // Curved revolver grip (backstrap + wood/rubber stocks)
  sideProfile(k, [0, 0, 0], [
    [-0.044, -0.058],
    [-0.012, -0.054],
    [0.016, 0.026],
    [-0.022, 0.028],
  ], 0.028, c.revGripMat, { lod: 2 });

  // Metal grip frame spine & recoil shield behind cylinder
  sideProfile(k, [0, 0, 0], [
    [-0.022, 0.024],
    [0.020, 0.024],
    [0.020, 0.076],
    [-0.014, 0.068],
  ], 0.022, c.revFrameMat, { lod: 2 });

  // Frame bridge below cylinder + front barrel lug (LOD1; keeps LOD2 <= 80 tris)
  k.box([0, 0.024, 0.056], [0.020, 0.011, 0.076], c.revFrameMat, { lod: 1 });
  k.box([0, 0.035, 0.094], [0.021, 0.042, 0.022], c.revFrameMat, { lod: 1 });

  // Top strap over the cylinder
  k.box([0, 0.076, 0.052], [0.018, 0.007, 0.086], c.revFrameMat, { lod: 2 });

  // Rear sight on top strap (LOD1)
  k.box([-0.005, 0.082, 0.006], [0.004, 0.005, 0.012], c.accentMat, { lod: 1 });
  k.box([0.005, 0.082, 0.006], [0.004, 0.005, 0.012], c.accentMat, { lod: 1 });

  // Heavy barrel + ventilated top rib + full underlug shroud
  k.limb([0, 0.066, 0.086], [0, 0.066, 0.212], 0.0095, c.revFrameMat, { lod: 2, seg });
  k.box([0, 0.073, 0.148], [0.010, 0.007, 0.122], c.revFrameMat, { lod: 1 });
  k.limb([0, 0.050, 0.092], [0, 0.050, 0.198], 0.0072, c.revFrameMat, { lod: 1, seg: Math.min(seg, 8) });
  // Front ramp sight & muzzle bore (LOD1 / LOD0)
  sideProfile(k, [0, 0, 0], [
    [0.192, 0.079],
    [0.208, 0.079],
    [0.208, 0.087],
  ], 0.0035, c.accentMat, { lod: 1 });
  k.limb([0, 0.066, 0.210], [0, 0.066, 0.213], 0.0046, 'soot', { lod: 0, seg: Math.min(seg, 8) });

  // Trigger guard loop
  k.limb([0, 0.025, 0.016], [0, 0.008, 0.025], 0.0032, c.revFrameMat, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, 0.008, 0.025], [0, 0.008, 0.048], 0.0032, c.revFrameMat, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, 0.008, 0.048], [0, 0.025, 0.056], 0.0032, c.revFrameMat, { lod: 1, seg: Math.min(seg, 6) });

  // Grip medallion / screw & worn state scuffs (LOD0)
  k.box([0, -0.016, -0.018], [0.030, 0.007, 0.007], 'brass', { lod: 0 });
  if (c.worn) {
    k.box([0, 0.074, 0.170], [0.011, 0.003, 0.035], 'metal', { lod: 0 });
    k.box([0, 0.077, 0.060], [0.019, 0.003, 0.030], 'rust', { lod: 0 });
  }

  // --- TRIGGER JOINT ---
  k.joint('trigger', { pivot: [0, 0.026, 0.032], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 22, rest: 0 }, () => {
    k.limb([0, 0.026, 0.032], [0, 0.017, 0.039], 0.0028, c.barrelMat, { lod: 1, seg: Math.min(seg, 6) });
    k.limb([0, 0.017, 0.039], [0, 0.010, 0.036], 0.0026, c.barrelMat, { lod: 1, seg: Math.min(seg, 6) });
  });

  // --- HAMMER JOINT (cocks backward -Z) ---
  k.joint('hammer', { pivot: [0, 0.048, -0.006], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 45, rest: 0 }, () => {
    k.box([0, 0.048, -0.010], [0.006, 0.022, 0.010], c.barrelMat, { lod: 1 });
    k.limb([0, 0.068, -0.008], [0, 0.076, -0.022], 0.0035, c.barrelMat, { lod: 1, seg: Math.min(seg, 6) });
  });

  // --- CYLINDER JOINT (crane/yoke below-left, swings 90° out to the left -X) ---
  k.joint('cylinder', { pivot: [-0.012, 0.024, 0.052], axis: [0, 0, 1], kind: 'hinge', min: 0, max: 90, rest: 0 }, () => {
    // Crane / yoke arm from pivot up to cylinder axis
    k.limb([-0.012, 0.024, 0.078], [0, 0.055, 0.082], 0.0042, c.revFrameMat, { lod: 1, seg: Math.min(seg, 6) });
    k.limb([-0.012, 0.024, 0.050], [-0.012, 0.024, 0.084], 0.0042, c.revFrameMat, { lod: 1, seg: Math.min(seg, 6) });

    // Main 6-shot cylinder drum (LOD2 mass)
    k.limb([0, 0.055, 0.024], [0, 0.055, 0.079], 0.019, c.revFrameMat, { lod: 2, seg: [12, 8, 6][k.lod] });

    // Ejector rod extending forward along cylinder center
    k.limb([0, 0.055, 0.020], [0, 0.055, 0.130], 0.0032, c.barrelMat, { lod: 1, seg: Math.min(seg, 6) });

    // 6 flutes + 6 brass cartridge bases on the rear face (LOD0)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fx = Math.sin(a) * 0.0185;
      const fy = 0.055 + Math.cos(a) * 0.0185;
      k.limb([fx, fy, 0.032], [fx, fy, 0.074], 0.003, c.accentMat, { lod: 0, seg: 6 });

      const cx = Math.sin(a) * 0.011;
      const cy = 0.055 + Math.cos(a) * 0.011;
      k.limb([cx, cy, 0.021], [cx, cy, 0.0245], 0.0044, 'brass', { lod: 0, seg: 6 });
    }
    if (c.worn) {
      k.limb([0, 0.055, 0.038], [0, 0.055, 0.044], 0.0194, 'metal', { lod: 0, seg: Math.min(seg, 8) });
    }
  });

  if (p.holster) {
    drawHolster(k, c, {
      halfW: 0.0215,
      z0: 0.018,
      z1: 0.180,
      yBot: 0.012,
      yTop: 0.076,
      openBottom: false,
    });
  }
}

// Snug belt holster wrapping the slide/barrel and trigger guard, leaving grip_r clear
function drawHolster(k, c, { halfW, z0, z1, yBot, yTop, openBottom }) {
  const shellT = 0.0035;
  const pts = [
    [z0, yBot],
    [z1 - 0.012, yBot + 0.010],
    [z1, yBot + 0.020],
    [z1, yTop],
    [z0 + 0.010, yTop],
    [z0 - 0.004, yBot + 0.025],
  ];
  // Outer (+X) and inner (-X) molded shells
  sideProfile(k, [halfW + shellT * 0.5, 0, 0], pts, shellT, c.holsterMat, { lod: 1 });
  sideProfile(k, [-halfW - shellT * 0.5, 0, 0], pts, shellT, c.holsterMat, { lod: 1 });

  // Bottom spine joining shells around trigger guard & dust cover
  k.limb([0, yBot + 0.002, z0 + 0.004], [0, yBot + 0.018, z1 - 0.004], halfW * 0.65, c.holsterMat, { lod: 1, seg: 6 });

  // Front cap unless open-bottom tactical holster (suppressed)
  if (!openBottom) {
    k.box([0, (yBot + 0.020 + yTop) * 0.5 - 0.022, z1 + 0.001], [halfW * 2 + shellT * 2, yTop - yBot - 0.022, 0.004], c.holsterMat, { lod: 1 });
  }

  // Molded belt clip / loop on the inner (-X) body side
  const clipX = -halfW - shellT - 0.0025;
  k.box([clipX, (yBot + yTop) * 0.5 - 0.016, (z0 + z1) * 0.45], [0.004, 0.036, 0.032], 'plastic_black', { lod: 1 });

  // Molded retention rivets / thumb-break snap (LOD0)
  for (const rz of [z0 + 0.020, z1 - 0.020]) {
    k.box([halfW + shellT + 0.001, yBot + 0.024, rz], [0.0025, 0.006, 0.006], 'brass', { lod: 0 });
  }
}
