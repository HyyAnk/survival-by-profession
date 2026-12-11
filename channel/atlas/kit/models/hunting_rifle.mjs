// Bolt-action / scoped / precision marksman rifle family (kit v2, docs/item-models.md).
// Frame: held weapon — origin = grip_r [0, 0, 0] (firing hand on stock wrist / pistol grip), +Z = muzzle, +Y = up, -X = shooter's right.
// Variants: bolt (1.12 m wooden sporter, iron sights), scoped (1.12 m Monte Carlo + scope), marksman (1.08 m tactical chassis + target scope + bipod).
export const meta = {
  id: 'hunting_rifle',
  kit: 2,
  group: 'weapon',
  title: 'Bolt-action / scoped rifle family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['bolt', 'scoped', 'marksman'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'bolt', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'muzzle', 'eject', 'shoulder', 'sight', 'sling_front', 'sling_back'],
  samples: [
    { name: 'bolt sporter (wood)', variant: 'bolt', state: 'new', seed: 1 },
    { name: 'scoped hunting rifle', variant: 'scoped', state: 'new', seed: 2 },
    { name: 'marksman chassis + bipod', variant: 'marksman', state: 'new', seed: 3 },
    { name: 'bolt sporter, worn', variant: 'bolt', state: 'worn', seed: 4 },
    { name: 'marksman, worn', variant: 'marksman', state: 'worn', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held weapon: keep all undersides closed

  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded finishes chosen outside any k.lod branch so LODs match
  const woodPick = k.pick(['wood_stock', 'wood'], 'wood stock');
  const scopedPick = k.pick(['wood_stock', 'olive', 'plastic_black', 'wood'], 'scoped stock');
  const chassisPick = k.pick(['tan', 'olive', 'gun_black', 'gun_metal'], 'chassis finish');
  const actionPick = k.pick(['gun_black', 'gun_metal'], 'action finish');

  const ctx = {
    seg,
    worn,
    woodMat: worn ? 'wood_light' : woodPick,
    scopedStockMat: worn
      ? (scopedPick === 'wood_stock' || scopedPick === 'wood' ? 'wood_light' : 'metal_dark')
      : scopedPick,
    chassisMat: worn
      ? (chassisPick === 'tan' ? 'canvas' : chassisPick === 'olive' ? 'olive' : 'metal_dark')
      : chassisPick,
    actionMat: worn ? 'metal_dark' : actionPick,
    barrelMat: worn ? 'metal_dark' : 'gun_black',
    boltMat: worn ? 'metal' : 'blade',
    trimMat: worn ? 'metal' : 'brass',
  };

  ({ bolt, scoped, marksman })[p.variant]?.(k, p, ctx);
}

// Helper: convex 2D side profile [z, y] extruded across X by `width`, centered at X = x
function sideProfile(k, x, pts, width, mat, o = {}) {
  return k.profile([x, 0, 0], pts, width, mat, { rotY: 270, ...o });
}

// Shared trigger joint + trigger guard bow under the action
function triggerAssembly(k, { seg, actionMat, boltMat }, zPin = 0.056, yTop = 0.022) {
  k.joint('trigger', { pivot: [0, yTop, zPin], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 16, rest: 0 }, () => {
    k.limb([0, yTop, zPin], [0, yTop - 0.021, zPin - 0.007], 0.0025, boltMat, { lod: 0, seg: Math.min(seg, 6), caps: true });
  });
  if (k.lod === 0) {
    const gSeg = 6;
    k.limb([0, yTop, zPin - 0.024], [0, yTop - 0.029, zPin - 0.014], 0.0026, actionMat, { lod: 0, seg: gSeg });
    k.limb([0, yTop - 0.029, zPin - 0.014], [0, yTop - 0.029, zPin + 0.018], 0.0026, actionMat, { lod: 0, seg: gSeg });
    k.limb([0, yTop - 0.029, zPin + 0.018], [0, yTop, zPin + 0.026], 0.0026, actionMat, { lod: 0, seg: gSeg });
  }
}

// Shared cylindrical bolt-action receiver with open right-side (-X) ejection port + nested bolt_lift -> bolt_pull
function boltActionReceiver(k, { seg, worn, actionMat, boltMat }, {
  recBackZ = 0.048,
  recFrontZ = 0.246,
  boreY = 0.056,
  boltKnobMat = boltMat,
  knobRadius = 0.0085,
  tacticalKnob = false,
  lodReceiver = 2,
}) {
  const portZ0 = 0.110;
  const portZ1 = 0.186;
  const rOuter = 0.0175;
  const boltPivotZ = 0.095;
  const seg1 = [10, 6, 4][k.lod];

  // Continuous left-lower spine (lodReceiver = 2 on bolt/scoped, 1 on marksman) — stays identical across LODs
  // Offset to +X/+0.004 so the -X (shooter's right) ejection port stays visibly open at LOD0/1
  k.limb([0.004, boreY - 0.004, recBackZ], [0.004, boreY - 0.004, recFrontZ], 0.013, actionMat, { lod: lodReceiver, seg, caps: false });

  // Rear receiver bridge + front receiver ring (LOD1/0)
  k.limb([0, boreY, recBackZ], [0, boreY, portZ0], rOuter, actionMat, { lod: 1, seg: seg1, caps: k.lod === 0 });
  k.limb([0, boreY, portZ1], [0, boreY, recFrontZ], rOuter + 0.0005, actionMat, { lod: 1, seg: seg1, caps: k.lod === 0 });
  // Left wall (+X) & upper bridge spanning ejection port (non-coplanar, leaving -X side open)
  k.box([0.011, boreY - 0.014, (portZ0 + portZ1) / 2], [0.012, 0.028, portZ1 - portZ0 + 0.002], actionMat, { lod: 1 });
  k.box([0, boreY + 0.010, (portZ0 + portZ1) / 2], [0.022, 0.008, portZ1 - portZ0 + 0.002], actionMat, { lod: 1 });

  // Tang safety + internal brass round peek at LOD0
  if (k.lod === 0) {
    k.box([-0.017, boreY + 0.006, 0.068], [0.006, 0.008, 0.014], boltMat, { lod: 0 });
    k.limb([0, boreY - 0.008, 0.120], [0, boreY - 0.008, 0.178], 0.0055, 'brass', { lod: 0, seg: 6 });
  }

  // Nested bolt joints:
  // 1) bolt_lift lifts right-side (-X) handle 60 deg UP around [0, 0, -1]
  // 2) bolt_pull rides inside bolt_lift, pulling bolt body + handle 9 cm straight BACK along [0, 0, -1]
  k.joint('bolt_lift', { pivot: [0, boreY, boltPivotZ], axis: [0, 0, -1], kind: 'hinge', min: 0, max: 60, rest: 0 }, () => {
    k.joint('bolt_pull', { pivot: [0, boreY, boltPivotZ], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.09, rest: 0 }, () => {
      // Bolt body visible inside ejection port
      k.limb([0, boreY, 0.056], [0, boreY, 0.188], 0.0105, boltMat, { lod: 1, seg: seg1, caps: k.lod === 0 });
      // Bolt shroud & cocking piece at rear of receiver
      k.limb([0, boreY, 0.036], [0, boreY, 0.060], 0.0135, actionMat, { lod: 1, seg: seg1, caps: true });
      k.limb([0, boreY - 0.003, 0.028], [0, boreY - 0.003, 0.038], 0.0055, boltMat, { lod: 0, seg: 6 });
      // Swept bolt handle stem extending to -X (shooter's right), nearly horizontal at rest so 60 deg lift clears above receiver
      k.limb([-0.008, boreY, 0.088], [-0.034, boreY - 0.002, 0.074], 0.0044, boltKnobMat, { lod: 1, seg: 6 });
      if (tacticalKnob) {
        k.limb([-0.032, boreY - 0.001, 0.075], [-0.039, boreY - 0.004, 0.070], knobRadius, boltKnobMat, { lod: 1, seg: seg1, rEnd: knobRadius * 0.85, caps: true });
      } else {
        k.ball([-0.036, boreY - 0.002, 0.072], knobRadius, boltKnobMat, { lod: 1, detail: k.lod === 0 ? 1 : 0 });
      }
    });
  });

  if (worn) {
    k.limb([0, boreY, recBackZ + 0.004], [0, boreY, recBackZ + 0.020], rOuter + 0.0007, 'metal', { lod: 1, seg: seg1 });
    k.limb([0, boreY, recFrontZ - 0.024], [0, boreY, recFrontZ - 0.006], rOuter + 0.0009, 'metal', { lod: 1, seg: seg1 });
  }

  k.point('eject', [-0.022, boreY + 0.005, (portZ0 + portZ1) / 2], [-0.92, 0.39, 0]);
}

// Shared hunting scope builder (used by `scoped` and `marksman`) with twin lens ends (`lens` slot)
function rifleScope(k, { seg, worn }, {
  yScope,
  zOc,
  zTube0,
  zTube1,
  zObj,
  rOc,
  rTube,
  rObj,
  tactical = false,
  ocularLod = 2,
}) {
  const scopeMat = worn ? 'metal_dark' : 'gun_black';
  const turretMat = worn ? 'metal' : 'gun_metal';
  const seg1 = [10, 6, 4][k.lod];

  if (ocularLod === 2) {
    // Three-piece LOD2 silhouette (bolt/scoped well under 80 tris)
    k.limb([0, yScope, zOc], [0, yScope, zTube0], rOc, scopeMat, { lod: 2, seg, rEnd: rTube, caps: k.lod === 0 });
    k.limb([0, yScope, zTube0], [0, yScope, zTube1], rTube, scopeMat, { lod: 2, seg, caps: false });
    k.limb([0, yScope, zTube1], [0, yScope, zObj], rTube, scopeMat, { lod: 2, seg, rEnd: rObj, caps: k.lod === 0 });
  } else {
    // Two-piece LOD2 silhouette (tube+obj at lod 2 = 16 tris) + flared ocular bell at lod 1
    k.limb([0, yScope, zOc], [0, yScope, zTube1], rTube - 0.001, scopeMat, { lod: 2, seg, caps: false });
    k.limb([0, yScope, zTube1], [0, yScope, zObj], rTube - 0.001, scopeMat, { lod: 2, seg, rEnd: rObj, caps: k.lod === 0 });
    k.limb([0, yScope, zOc], [0, yScope, zTube0], rOc, scopeMat, { lod: 1, seg: seg1, rEnd: rTube, caps: k.lod === 0 });
  }

  // Both lens ends (`lens` slot) — clearly exposed at ocular & objective faces (LOD1)
  k.limb([0, yScope, zOc - 0.003], [0, yScope, zOc + 0.001], rOc * 0.88, 'lens', { lod: 1, seg: seg1, caps: true });
  k.limb([0, yScope, zObj - 0.001], [0, yScope, zObj + 0.003], rObj * 0.90, 'lens', { lod: 1, seg: seg1, caps: true });

  // Elevation, windage & parallax turrets + zoom ring
  const tZ = (zTube0 + zTube1) * 0.5;
  const turH = tactical ? 0.020 : 0.013;
  const turR = tactical ? 0.012 : 0.008;
  k.limb([0, yScope + rTube * 0.7, tZ], [0, yScope + rTube + turH, tZ], turR, turretMat, { lod: 1, seg: seg1, caps: true });
  if (k.lod === 0) {
    // Windage turret (-X right) & parallax turret (+X left)
    k.limb([-rTube * 0.7, yScope, tZ], [-rTube - turH * 0.85, yScope, tZ], turR * 0.9, turretMat, { lod: 0, seg: 8, caps: true });
    if (tactical) {
      k.limb([rTube * 0.7, yScope, tZ], [rTube + turH * 0.85, yScope, tZ], turR * 0.95, turretMat, { lod: 0, seg: 8, caps: true });
      k.limb([0, yScope, zTube0 - 0.010], [-rOc * 1.15, yScope + rOc * 0.7, zTube0 - 0.010], 0.0028, turretMat, { lod: 0, seg: 6 });
    }
    k.limb([0, yScope, zTube0 - 0.018], [0, yScope, zTube0 + 0.004], rTube + 0.003, turretMat, { lod: 0, seg: 10 });
    k.limb([0, yScope, zObj - 0.010], [0, yScope, zObj], rObj + 0.0012, turretMat, { lod: 0, seg: 10 });
    if (worn) {
      k.limb([0, yScope, zObj - 0.022], [0, yScope, zObj - 0.012], rObj + 0.0006, 'metal', { lod: 0, seg: 8 });
    }
  }

  k.point('sight', [0, yScope, zOc - 0.006], [0, 0, 1]);
}

// Shared classic wooden/composite buttstock + semi-pistol wrist for `bolt` & `scoped`
function classicStockBody(k, ctx, {
  stockMat,
  monteCarlo = false,
  buttZ = -0.342,
  padThick = 0.012,
  foreEndZ = 0.390,
}) {
  const { seg, worn, actionMat, trimMat } = ctx;
  const combY = monteCarlo ? 0.054 : 0.038;
  const heelY = monteCarlo ? 0.044 : 0.024;
  const toeY = monteCarlo ? -0.112 : -0.104;
  const frontZ = 0.048;

  // Main buttstock silhouette (LOD2, 16 tris)
  sideProfile(k, 0, [
    [frontZ, combY - 0.004],
    [buttZ + padThick, heelY],
    [buttZ + padThick - 0.014, toeY],
    [-0.022, -0.022],
    [frontZ, 0.016],
  ], 0.038, stockMat, { lod: 2 });

  // Rounded semi-pistol wrist grip passing cleanly through origin [0, 0, 0]
  k.limb([0, 0.026, 0.044], [0, -0.004, -0.005], 0.0185, stockMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.0195 });
  k.limb([0, -0.004, -0.005], [0, -0.036, -0.030], 0.0195, stockMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.0185 });
  k.limb([0, -0.036, -0.030], [0, -0.044, -0.036], 0.0188, worn ? 'soot' : 'gun_black', { lod: 0, seg: Math.min(seg, 8) });

  // Monte Carlo raised cheekpiece on shooter's left (+X) side
  if (monteCarlo) {
    sideProfile(k, 0.012, [
      [-0.085, 0.036],
      [-0.275, 0.032],
      [-0.285, -0.018],
      [-0.105, -0.012],
    ], 0.022, stockMat, { lod: 1 });
  }

  // Rubber recoil buttpad cleanly behind stock rear face (LOD1)
  sideProfile(k, 0, [
    [buttZ + padThick, heelY],
    [buttZ, heelY - 0.002],
    [buttZ - 0.014, toeY - 0.002],
    [buttZ + padThick - 0.014, toeY],
  ], 0.040, worn ? 'soot' : 'rubber', { lod: 1 });

  // Stock action cradle + tapered fore-end (LOD2, 8 tris)
  k.limb([0, 0.036, 0.044], [0, 0.038, foreEndZ], 0.0225, stockMat, { lod: 2, seg, rEnd: 0.0155, caps: k.lod < 2 });
  // Fore-end tip cap (Schnabel ebony/rubber tip at LOD1/0)
  k.ball([0, 0.038, foreEndZ], 0.0155, monteCarlo ? 'rubber' : 'gun_black', { lod: 1, squash: [0.95, 0.9, 1.3], detail: k.lod === 0 ? 1 : 0 });

  // Hinged internal magazine floorplate under receiver (LOD0)
  if (k.lod === 0) {
    k.box([0, 0.014, 0.145], [0.024, 0.005, 0.095], actionMat, { lod: 0 });
  }

  // Sling swivel studs & anchors
  const rearSwZ = buttZ + 0.055;
  const rearSwY = toeY + 0.012;
  const frontSwZ = foreEndZ - 0.028;
  const frontSwY = 0.023;
  k.limb([0, rearSwY, rearSwZ], [0, rearSwY - 0.011, rearSwZ], 0.0026, trimMat, { lod: 0, seg: 6 });
  k.limb([0, frontSwY, frontSwZ], [0, frontSwY - 0.011, frontSwZ], 0.0026, trimMat, { lod: 0, seg: 6 });

  k.point('shoulder', [0, (heelY + toeY) * 0.5, buttZ - 0.008], [0, 0, -1]);
  k.point('sling_back', [0, rearSwY - 0.013, rearSwZ], [0, -1, 0]);
  k.point('sling_front', [0, frontSwY - 0.013, frontSwZ], [0, -1, 0]);
}

// ---------------------------------------------------------------------------
// 1. BOLT — Classic wooden sporter bolt-action rifle + iron sights (1.12 m)
// ---------------------------------------------------------------------------
function bolt(k, p, ctx) {
  const { seg, worn, woodMat, actionMat, barrelMat, boltMat, trimMat } = ctx;
  const boreY = 0.056;
  const muzzleZ = 0.770;

  k.grip('grip_r', [0, 0, 0], [0, 0.82, 0.57], [0, 0.57, -0.82]);
  classicStockBody(k, ctx, { stockMat: woodMat, monteCarlo: false, buttZ: -0.342, padThick: 0.010, foreEndZ: 0.390 });
  triggerAssembly(k, ctx, 0.056, 0.022);
  boltActionReceiver(k, ctx, { recBackZ: 0.048, recFrontZ: 0.246, boreY, boltKnobMat: boltMat, knobRadius: 0.0085 });

  // Tapered sporter barrel (LOD2, 8 tris) + crowned muzzle tip (LOD1)
  k.limb([0, boreY, 0.244], [0, boreY, muzzleZ - 0.005], 0.0128, barrelMat, { lod: 2, seg, rEnd: 0.0082, caps: k.lod < 2 });
  k.limb([0, boreY, muzzleZ - 0.005], [0, boreY, muzzleZ], 0.0080, worn ? 'soot' : 'gun_black', { lod: 1, seg, caps: true });

  // Open iron sights: rear notched leaf + front hooded post & brass bead
  k.box([0, boreY + 0.009, 0.285], [0.016, 0.015, 0.032], actionMat, { lod: 1 });
  k.box([0, boreY + 0.024, 0.282], [0.018, 0.006, 0.008], actionMat, { lod: 0, skip: ['-y'] });
  k.box([0, boreY + 0.005, 0.742], [0.008, 0.020, 0.026], actionMat, { lod: 1 });
  k.limb([0, boreY + 0.019, 0.733], [0, boreY + 0.019, 0.751], 0.0080, actionMat, { lod: 0, seg: 8, caps: false });
  k.ball([0, boreY + 0.025, 0.744], 0.0025, trimMat, { lod: 0 });

  if (worn) {
    k.limb([0, boreY, 0.440], [0, boreY, 0.525], 0.0110, 'metal', { lod: 1, seg: 6 });
    k.limb([0, boreY, 0.610], [0, boreY, 0.660], 0.0098, 'rust', { lod: 1, seg: 6 });
    k.limb([0, boreY, muzzleZ - 0.020], [0, boreY, muzzleZ + 0.001], 0.0088, 'soot', { lod: 1, seg: 6 });
  }

  k.grip('grip_l', [0, 0.024, 0.295], [0, 0, 1], [0, -1, 0]);
  k.point('muzzle', [0, boreY, muzzleZ + 0.001], [0, 0, 1]);
  k.point('sight', [0, boreY + 0.024, 0.278], [0, 0, 1]);
  k.point('mount_back', [0, 0.04, 0.20], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_chest', [0, 0.04, 0.20], [0, 0, 1], { up: [1, 0, 0] });
}

// ---------------------------------------------------------------------------
// 2. SCOPED — Monte Carlo hunting rifle + twin-ring hunting scope (1.12 m)
// ---------------------------------------------------------------------------
function scoped(k, p, ctx) {
  const { seg, worn, scopedStockMat, actionMat, barrelMat, boltMat } = ctx;
  const boreY = 0.056;
  const muzzleZ = 0.770;
  const yScope = 0.120;

  k.grip('grip_r', [0, 0, 0], [0, 0.82, 0.57], [0, 0.57, -0.82]);
  classicStockBody(k, ctx, { stockMat: scopedStockMat, monteCarlo: true, buttZ: -0.342, padThick: 0.016, foreEndZ: 0.395 });
  triggerAssembly(k, ctx, 0.056, 0.022);
  boltActionReceiver(k, ctx, { recBackZ: 0.048, recFrontZ: 0.246, boreY, boltKnobMat: boltMat, knobRadius: 0.0085 });

  // Medium-heavy clean hunting barrel (LOD2, 8 tris)
  k.limb([0, boreY, 0.244], [0, boreY, muzzleZ - 0.005], 0.0138, barrelMat, { lod: 2, seg, rEnd: 0.0095, caps: k.lod < 2 });
  k.limb([0, boreY, muzzleZ - 0.005], [0, boreY, muzzleZ], 0.0092, worn ? 'soot' : 'gun_black', { lod: 1, seg, caps: true });

  // Twin-ring scope mount bases + scope rings (LOD1)
  for (const rz of [0.078, 0.206]) {
    k.box([0, boreY + 0.015, rz], [0.020, 0.012, 0.022], actionMat, { lod: 1 });
    k.limb([0, yScope, rz - 0.009], [0, yScope, rz + 0.009], 0.0175, actionMat, { lod: 1, seg: Math.min(seg, 6) });
    k.box([0, boreY + 0.027, rz], [0.014, 0.027, 0.016], actionMat, { lod: 1, skip: ['-y'] });
  }

  // Hunting scope with objective & ocular lenses
  rifleScope(k, ctx, {
    yScope,
    zOc: -0.052,
    zTube0: 0.028,
    zTube1: 0.215,
    zObj: 0.305,
    rOc: 0.020,
    rTube: 0.0135,
    rObj: 0.025,
    tactical: false,
  });

  if (worn) {
    k.limb([0, boreY, 0.420], [0, boreY, 0.495], 0.0124, 'metal', { lod: 1, seg: 6 });
    k.limb([0, boreY, 0.600], [0, boreY, 0.640], 0.0110, 'rust', { lod: 1, seg: 6 });
    k.limb([0, boreY, muzzleZ - 0.020], [0, boreY, muzzleZ + 0.001], 0.0100, 'soot', { lod: 1, seg: 6 });
  }

  k.grip('grip_l', [0, 0.024, 0.300], [0, 0, 1], [0, -1, 0]);
  k.point('muzzle', [0, boreY, muzzleZ + 0.001], [0, 0, 1]);
  k.point('mount_back', [0, 0.04, 0.20], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_chest', [0, 0.04, 0.20], [0, 0, 1], { up: [1, 0, 0] });
}

// ---------------------------------------------------------------------------
// 3. MARKSMAN — Precision chassis rifle, box mag, target scope & bipod (1.08 m)
// ---------------------------------------------------------------------------
function marksman(k, p, ctx) {
  const { seg, worn, chassisMat, actionMat } = ctx;
  const seg1 = [10, 6, 4][k.lod];
  const boreY = 0.058;
  const muzzleZ = 0.745;
  const railTopY = 0.087;
  const yScope = 0.126;

  // Vertical tactical pistol grip centered on [0, 0, 0] (~14 deg rake)
  k.grip('grip_r', [0, 0, 0], [0, 0.97, 0.24], [0, 0.24, -0.97]);
  k.limb([0, -0.068, -0.017], [0, 0.032, 0.008], 0.0165, 'rubber', { lod: 2, seg: [10, 6, 4][k.lod], rEnd: 0.0175, caps: k.lod < 2 });
  if (k.lod === 0) {
    k.limb([0, -0.072, -0.018], [0, -0.065, -0.016], 0.0185, 'gun_black', { lod: 0, seg: 8 });
  }

  // Skeletonized adjustable precision buttstock (LOD2 = 16 tris via upper beam + buttpad; lower strut & riser at LOD1)
  k.limb([0, 0.054, -0.312], [0, 0.054, 0.025], 0.013, chassisMat, { lod: 2, seg, caps: k.lod === 0 });
  k.limb([0, -0.076, -0.320], [0, 0.066, -0.320], 0.017, worn ? 'soot' : 'rubber', { lod: 2, seg, caps: k.lod === 0 });
  k.limb([0, -0.064, -0.308], [0, 0.008, -0.002], 0.011, chassisMat, { lod: 1, seg: seg1, caps: k.lod === 0 });
  // Adjustable cheek riser + vertical thumbwheel struts (LOD1 / LOD0)
  k.box([0, 0.068, -0.175], [0.036, 0.016, 0.155], 'rubber', { lod: 1 });
  if (k.lod === 0) {
    for (const cz of [-0.225, -0.125]) {
      k.limb([0, 0.048, cz], [0, 0.070, cz], 0.004, 'gun_metal', { lod: 0, seg: 6 });
    }
    k.limb([0, -0.045, -0.255], [0, -0.045, -0.306], 0.006, 'gun_metal', { lod: 0, seg: 6 });
  }

  // Lower chassis V-bed block (y = 0.018..0.046) + free-float chassis handguard + continuous top Picatinny rail
  k.box([0, 0.018, 0.140], [0.040, 0.028, 0.220], chassisMat, { lod: 2, skip: ['+z'] });
  k.limb([0, 0.054, 0.245], [0, 0.054, 0.485], 0.022, chassisMat, { lod: 2, seg, caps: k.lod === 0 });
  // Top Picatinny rail (y = 0.076..0.087, >= 11 mm above receiver top, skip -y so zero coplanar)
  k.box([0, 0.076, 0.258], [0.022, 0.011, 0.435], actionMat, { lod: 1, skip: ['-y'] });
  if (k.lod === 0) {
    for (let z = 0.055; z < 0.465; z += 0.018) {
      k.box([0, railTopY, z], [0.022, 0.003, 0.007], actionMat, { lod: 0, skip: ['-y'] });
    }
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.023, 0.054, 0.285], [sx * 0.023, 0.054, 0.455], 0.004, 'gun_black', { lod: 0, seg: 6 });
    }
  }

  triggerAssembly(k, ctx, 0.056, 0.020);
  boltActionReceiver(k, ctx, {
    recBackZ: 0.045,
    recFrontZ: 0.248,
    boreY,
    boltKnobMat: worn ? 'metal' : 'gun_black',
    knobRadius: 0.010,
    tacticalKnob: true,
    lodReceiver: 1, // chassis box + handguard carry LOD2 mass
  });

  // Detachable 10-round AICS box magazine (LOD2 silhouette) + floorplate bumper (LOD1)
  k.box([0, -0.098, 0.155], [0.026, 0.118, 0.078], worn ? 'metal_dark' : 'gun_black', { lod: 2, skip: ['+y', '-y'] });
  k.box([0, -0.108, 0.155], [0.030, 0.010, 0.084], 'rubber', { lod: 1, skip: ['+y'] });

  // Heavy bull barrel (LOD2, 8 tris) + baffled tactical muzzle brake (LOD1/0)
  k.limb([0, boreY, 0.246], [0, boreY, 0.692], 0.0145, 'gun_metal', { lod: 2, seg, rEnd: 0.0128, caps: k.lod === 0 });
  k.box([0, boreY - 0.012, 0.718], [0.028, 0.024, 0.052], worn ? 'soot' : 'gun_black', { lod: 1 });
  if (k.lod === 0) {
    for (const bz of [0.705, 0.718, 0.731]) {
      k.box([0, boreY - 0.014, bz], [0.032, 0.028, 0.006], 'gun_metal', { lod: 0 });
    }
    for (const a of [0, 90, 180, 270]) {
      const rad = (a * Math.PI) / 180;
      k.limb([Math.cos(rad) * 0.0132, boreY + Math.sin(rad) * 0.0132, 0.495], [Math.cos(rad) * 0.0124, boreY + Math.sin(rad) * 0.0124, 0.680], 0.0022, 'gun_black', { lod: 0, seg: 4 });
    }
  }

  // Cantilever one-piece tactical scope mount (LOD1) + large target scope with sunshade
  k.box([0, railTopY, 0.145], [0.026, 0.014, 0.145], actionMat, { lod: 1, skip: ['-y'] });
  for (const rz of [0.088, 0.202]) {
    k.box([0, railTopY + 0.014, rz], [0.024, 0.024, 0.022], actionMat, { lod: 1, skip: ['-y'] });
    k.limb([0, yScope, rz - 0.011], [0, yScope, rz + 0.011], 0.0205, actionMat, { lod: 1, seg: seg1, caps: false });
  }
  rifleScope(k, ctx, {
    yScope,
    zOc: -0.045,
    zTube0: 0.035,
    zTube1: 0.230,
    zObj: 0.375,
    rOc: 0.021,
    rTube: 0.016,
    rObj: 0.0285,
    tactical: true,
    ocularLod: 1,
  });

  // Folding front bipod (`bipod` hinge 0 -> 90 deg swinging down around +X from [0, 0.022, 0.445])
  k.box([0, 0.022, 0.445], [0.026, 0.016, 0.032], 'gun_black', { lod: 1 });
  k.joint('bipod', { pivot: [0, 0.022, 0.445], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 90, rest: 0 }, () => {
    k.box([0, 0.012, 0.445], [0.044, 0.014, 0.024], 'gun_black', { lod: 1 });
    for (const sx of [-0.024, 0.024]) {
      k.limb([sx, 0.018, 0.448], [sx, 0.018, 0.608], 0.0062, 'gun_metal', { lod: 1, seg: seg1, caps: k.lod === 0 });
      k.limb([sx, 0.018, 0.606], [sx, 0.018, 0.626], 0.0092, 'rubber', { lod: 1, seg: seg1, caps: true });
      if (k.lod === 0) {
        k.limb([sx * 0.6, 0.010, 0.445], [sx * 0.85, 0.015, 0.515], 0.0025, 'blade', { lod: 0, seg: 4 });
        for (const nz of [0.540, 0.562, 0.584]) {
          k.limb([sx, 0.018, nz], [sx, 0.018, nz + 0.005], 0.0072, 'gun_black', { lod: 0, seg: 6 });
        }
      }
    }
  });

  if (worn) {
    k.limb([0, boreY, 0.505], [0, boreY, 0.575], 0.0140, 'metal', { lod: 1, seg: 6 });
    k.limb([0, boreY, muzzleZ - 0.022], [0, boreY, muzzleZ + 0.002], 0.0155, 'soot', { lod: 1, seg: 6 });
    k.limb([-0.014, -0.042, 0.118], [-0.014, -0.042, 0.192], 0.003, 'metal', { lod: 1, seg: 4 });
  }

  // QD sling sockets & anchors
  k.grip('grip_l', [0, 0.032, 0.340], [0, 0, 1], [0, -1, 0]);
  k.point('muzzle', [0, boreY, muzzleZ + 0.001], [0, 0, 1]);
  k.point('shoulder', [0, -0.005, -0.338], [0, 0, -1]);
  k.point('sling_front', [0.024, 0.052, 0.295], [1, 0, 0]);
  k.point('sling_back', [0.016, 0.052, -0.255], [1, 0, 0]);
  k.point('mount_back', [0, 0.04, 0.20], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_chest', [0, 0.04, 0.20], [0, 0, 1], { up: [1, 0, 0] });
}
