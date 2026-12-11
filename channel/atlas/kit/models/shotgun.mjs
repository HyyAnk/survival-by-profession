// Shotgun family (kit v2, docs/item-models.md): pump-action, side-by-side double barrel, and sawn-off coach gun.
// Frame: held item — origin = grip_r (firing hand on the stock wrist / pistol grip), +Z = muzzle forward, +Y = up.
export const meta = {
  id: 'shotgun',
  kit: 2,
  group: 'weapon',
  title: 'Shotgun family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['pump', 'double_barrel', 'sawn_off'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'pump', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'muzzle', 'eject', 'shoulder', 'sight', 'sling_front', 'sling_back'],
  samples: [
    { name: 'pump, new', variant: 'pump', state: 'new', seed: 1 },
    { name: 'pump, worn', variant: 'pump', state: 'worn', seed: 2 },
    { name: 'double barrel', variant: 'double_barrel', state: 'new', seed: 1 },
    { name: 'sawn-off', variant: 'sawn_off', state: 'new', seed: 3 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: keep all undersides closed

  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  const pumpStock = k.pick(['wood_stock', 'plastic_black', 'olive'], 'pump stock');
  const woodTone = k.pick(['wood_stock', 'wood', 'wood_light'], 'walnut tone');
  const receiverChoice = k.pick(['gun_black', 'gun_metal'], 'receiver finish');
  const classicAction = k.pick(['gun_metal', 'blade', 'gun_black'], 'break action finish');

  const metal = worn ? 'metal_dark' : receiverChoice;
  const barrelMat = worn ? 'metal_dark' : 'gun_black';
  const stockMat = worn ? (p.variant === 'pump' && pumpStock !== 'wood_stock' ? 'metal_dark' : 'wood') : (p.variant === 'pump' ? pumpStock : woodTone);
  const actionMat = worn ? 'metal_dark' : classicAction;
  const trimMat = worn ? 'metal' : 'blade';

  const ctx = { seg, worn, metal, barrelMat, stockMat, actionMat, trimMat };
  ({ pump, double_barrel: doubleBarrel, sawn_off: sawnOff })[p.variant]?.(k, p, ctx);
}

// Helper: convex 2D side-view [z, y] extruded across X by `width`, centred at X = x
function sideProfile(k, x, pts, width, mat, o = {}) {
  return k.profile([x, 0, 0], pts, width, mat, { rotY: 270, ...o });
}

// Shared trigger + guard under the receiver behind the action hinge / front receiver
function triggerAssembly(k, { seg, metal, trimMat }, zPin = 0.068, yTop = 0.014) {
  k.joint('trigger', { pivot: [0, yTop, zPin], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 18, rest: 0 }, () => {
    k.limb([0, yTop, zPin], [0, yTop - 0.022, zPin - 0.008], 0.0024, trimMat, { lod: 0, seg: Math.min(seg, 6), caps: true });
  });
  // Trigger guard bow (LOD 0)
  if (k.lod === 0) {
    const gSeg = 6;
    k.limb([0, yTop, zPin - 0.026], [0, yTop - 0.032, zPin - 0.016], 0.0026, metal, { lod: 0, seg: gSeg });
    k.limb([0, yTop - 0.032, zPin - 0.016], [0, yTop - 0.032, zPin + 0.018], 0.0026, metal, { lod: 0, seg: gSeg });
    k.limb([0, yTop - 0.032, zPin + 0.018], [0, yTop, zPin + 0.028], 0.0026, metal, { lod: 0, seg: gSeg });
  }
}

// Shared full-length buttstock + pistol-grip wrist + rubber buttpad (pump & double_barrel)
function fullButtstock(k, { seg, worn, stockMat, trimMat }, { rearZ = -0.325, frontZ = 0.048, topY = 0.054, botY = 0.014, heelY = 0.032, toeY = -0.092 }) {
  // Main buttstock silhouette (LOD 2)
  sideProfile(k, 0, [
    [frontZ, topY],
    [rearZ, heelY],
    [rearZ - 0.014, toeY],
    [-0.018, -0.018],
    [frontZ, botY],
  ], 0.036, stockMat, { lod: 2 });

  // Rounded wrist grip swell around origin [0, 0, 0] for natural hand feel (LOD 1)
  k.limb([0, 0.026, frontZ - 0.004], [0, -0.018, -0.024], 0.0185, stockMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.020 });
  // Pistol-grip lower knob + cap (LOD 0)
  k.limb([0, -0.018, -0.024], [0, -0.036, -0.038], 0.0185, stockMat, { lod: 0, seg: Math.min(seg, 8), rEnd: 0.017 });
  k.limb([0, -0.036, -0.038], [0, -0.040, -0.041], 0.0172, 'rubber', { lod: 0, seg: Math.min(seg, 8) });

  // Rubber recoil buttpad cleanly butted behind rearZ (LOD 1)
  sideProfile(k, 0, [
    [rearZ, heelY],
    [rearZ - 0.018, heelY - 0.002],
    [rearZ - 0.032, toeY - 0.002],
    [rearZ - 0.014, toeY],
  ], 0.038, worn ? 'soot' : 'rubber', { lod: 1 });

  // Rear sling swivel under toe (LOD 0) + anchor
  const swZ = rearZ + 0.045;
  const swY = toeY + 0.012;
  k.limb([0, swY, swZ], [0, swY - 0.012, swZ], 0.0028, trimMat, { lod: 0, seg: 6 });
  k.point('sling_back', [0, swY - 0.013, swZ], [0, -1, 0]);
  k.point('shoulder', [0, (heelY + toeY) * 0.5, rearZ - 0.025], [0, 0, -1]);
}

// Helper: worn scuffs and soot along round parts (never coplanar box faces)
function wornBands(k, seg, specs) {
  for (const [z0, z1, y, x, r, mat] of specs) {
    k.limb([x, y, z0], [x, y, z1], r, mat, { lod: 0, seg: Math.min(seg, 8), caps: true });
  }
}

// ---------------------------------------------------------------------------
// 1. PUMP SHOTGUN (~1.06 m, 18.5" barrel, full tube magazine, ribbed fore-end)
// ---------------------------------------------------------------------------
function pump(k, p, ctx) {
  const { seg, worn, metal, barrelMat, stockMat, trimMat } = ctx;
  const boreY = 0.056;
  const magY = 0.028;

  k.grip('grip_r', [0, 0, 0], [0, 0.85, 0.53], [0, 0.53, -0.85]);
  fullButtstock(k, ctx, { rearZ: -0.325, frontZ: 0.048, topY: 0.054, botY: 0.014, heelY: 0.032, toeY: -0.092 });

  // Receiver core (LOD 2) — narrower than outer cheeks so shell ports sit cleanly recessed > 8 mm
  k.box([0, 0.018, 0.145], [0.022, 0.044, 0.200], metal, { lod: 2 });

  // Receiver outer walls (LOD 1): left side solid, right side (-X) split around open ejection port, bottom split for loading port
  k.box([0.016, 0.012, 0.145], [0.010, 0.050, 0.194], metal, { lod: 1 }); // left wall (+X)
  k.box([0, 0.062, 0.145], [0.038, 0.011, 0.196], metal, { lod: 1 });     // chamfered top bridge (11 mm proud of core)
  k.box([-0.016, 0.012, 0.082], [0.010, 0.050, 0.068], metal, { lod: 1 }); // right rear wall (-X)
  k.box([-0.016, 0.012, 0.214], [0.010, 0.050, 0.058], metal, { lod: 1 }); // right front wall (-X)
  k.box([-0.016, 0.012, 0.150], [0.010, 0.016, 0.068], metal, { lod: 1 }); // right lower sill under port (-X)

  // Steel bolt carrier inside the ejection port (10 mm recessed from -0.021 outer wall) + charging handle (-X)
  k.box([-0.0115, 0.036, 0.150], [0.003, 0.018, 0.064], trimMat, { lod: 1 }); // height 0.018 < 0.02 (safe)
  k.limb([-0.012, 0.043, 0.140], [-0.034, 0.043, 0.136], 0.0042, trimMat, { lod: 0, seg: 6, rEnd: 0.0052 });

  // Bottom loading port: steel shell lifter + red/brass 12ga shell visible inside port at LOD 0
  if (k.lod === 0) {
    k.box([0, 0.014, 0.148], [0.016, 0.004, 0.056], trimMat, { lod: 0 });
    k.limb([0, 0.022, 0.125], [0, 0.022, 0.168], 0.0075, 'plastic_red', { lod: 0, seg: 8 });
    k.limb([0, 0.022, 0.118], [0, 0.022, 0.126], 0.0078, 'brass', { lod: 0, seg: 8 });
    // Receiver cross-pins (+X/-X sides)
    k.limb([-0.022, 0.028, 0.095], [0.022, 0.028, 0.095], 0.0028, trimMat, { lod: 0, seg: 6 });
    k.limb([-0.022, 0.032, 0.195], [0.022, 0.032, 0.195], 0.0028, trimMat, { lod: 0, seg: 6 });
    // Top tang safety slide
    k.box([0, 0.072, 0.055], [0.010, 0.005, 0.016], trimMat, { lod: 0 });
  }

  triggerAssembly(k, ctx, 0.068, 0.014);

  // Barrel (LOD 2) + muzzle crown & front bead sight
  k.limb([0, boreY, 0.242], [0, boreY, 0.715], 0.0118, barrelMat, { lod: 2, seg, rEnd: 0.0105, caps: k.lod < 2 });
  // Chamber reinforcement taper at breech (LOD 1)
  k.limb([0, boreY, 0.242], [0, boreY, 0.300], 0.0138, barrelMat, { lod: 1, seg, rEnd: 0.012 });
  // Front brass bead sight on small pedestal (LOD 0)
  k.box([0, boreY + 0.010, 0.702], [0.005, 0.005, 0.012], barrelMat, { lod: 0 });
  k.ball([0, boreY + 0.016, 0.703], 0.0024, 'brass', { lod: 0 });

  // Under-barrel magazine tube (LOD 2) + knurled mag cap + barrel clamp (LOD 1/0)
  k.limb([0, magY, 0.242], [0, magY, 0.650], 0.0105, barrelMat, { lod: 2, seg, caps: k.lod < 2 });
  k.limb([0, magY, 0.642], [0, magY, 0.664], 0.0122, metal, { lod: 1, seg }); // mag end cap
  k.box([0, magY + 0.004, 0.620], [0.025, 0.036, 0.014], metal, { lod: 0 }); // barrel-to-mag clamp
  k.limb([0, magY - 0.011, 0.654], [0, magY - 0.022, 0.654], 0.0028, trimMat, { lod: 0, seg: 6 }); // front sling stud

  // Sliding ribbed pump fore-end (LOD 2) + twin action bars + grip_l
  k.joint('fore_end', { pivot: [0, magY, 0.385], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.09, rest: 0 }, () => {
    const feMat = stockMat === 'wood_stock' || stockMat === 'wood' ? stockMat : 'rubber';
    k.limb([0, magY, 0.312], [0, magY, 0.458], 0.024, feMat, { lod: 2, seg, caps: k.lod < 2 });
    // Front & rear fore-end collars (LOD 1)
    k.limb([0, magY, 0.304], [0, magY, 0.314], 0.021, metal, { lod: 1, seg });
    k.limb([0, magY, 0.456], [0, magY, 0.466], 0.021, metal, { lod: 1, seg });
    // Ribbed grip grooves along fore-end (LOD 0)
    if (k.lod === 0) {
      for (let i = 0; i < 7; i++) {
        const rz = 0.324 + i * 0.019;
        k.limb([0, magY, rz], [0, magY, rz + 0.008], 0.0258, feMat, { lod: 0, seg: Math.min(seg, 10) });
      }
      // Twin steel action bars extending from fore-end back into the receiver
      k.limb([-0.018, magY + 0.004, 0.236], [-0.018, magY + 0.004, 0.314], 0.0026, trimMat, { lod: 0, seg: 6 });
      k.limb([0.018, magY + 0.004, 0.236], [0.018, magY + 0.004, 0.314], 0.0026, trimMat, { lod: 0, seg: 6 });
    }
    k.grip('grip_l', [0, magY - 0.014, 0.385], [0, 0, 1], [0, -1, 0]);
  });

  if (worn) {
    wornBands(k, seg, [
      [0.44, 0.56, boreY, 0, 0.0117, 'metal'],
      [0.25, 0.32, magY, 0, 0.0109, 'metal'],   // pump slide wear on mag tube
      [0.55, 0.61, magY, 0, 0.0109, 'rust'],
      [0.642, 0.664, magY, 0, 0.0124, 'rust'], // rusted mag end cap
      [0.690, 0.716, boreY, 0, 0.0109, 'soot'], // muzzle soot
    ]);
    k.box([0.016, 0.030, 0.145], [0.011, 0.016, 0.055], 'rust', { lod: 0 });
    k.box([-0.016, 0.045, 0.082], [0.011, 0.014, 0.042], 'metal', { lod: 0 }); // receiver edge wear
  }

  k.point('muzzle', [0, boreY, 0.716], [0, 0, 1]);
  k.point('eject', [-0.022, 0.044, 0.150], [-1, 0.28, 0.12]);
  k.point('sight', [0, boreY + 0.018, 0.060], [0, 0, 1]);
  k.point('sling_front', [0, magY - 0.024, 0.654], [0, -1, 0]);
  k.point('mount_back', [0, 0.035, 0.18], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_chest', [0, 0.035, 0.18], [0, 0, 1], { up: [1, 0, 0] });
}

// ---------------------------------------------------------------------------
// 2. SIDE-BY-SIDE DOUBLE BARREL (~1.10 m, hinge in front of trigger guard)
// ---------------------------------------------------------------------------
function doubleBarrel(k, p, ctx) {
  const { seg, worn, stockMat, actionMat, trimMat } = ctx;
  const hingeZ = 0.168;
  const hingeY = 0.026;
  const boreY = 0.054;
  const sepX = 0.013;

  k.grip('grip_r', [0, 0, 0], [0, 0.85, 0.53], [0, 0.53, -0.85]);
  fullButtstock(k, ctx, { rearZ: -0.337, frontZ: 0.048, topY: 0.054, botY: 0.014, heelY: 0.032, toeY: -0.092 });

  // Break-action standing breech & water-table (LOD 2)
  k.box([0, 0.016, 0.088], [0.048, 0.050, 0.088], actionMat, { lod: 2 }); // standing breech body
  k.box([0, 0.016, 0.152], [0.044, 0.022, 0.048], actionMat, { lod: 1 }); // lower action bar out to hinge

  // Hinge pin bosses (gives clean 0.060 m X width + clearly marks pivot in front of trigger guard)
  k.limb([-0.030, hingeY, hingeZ], [0.030, hingeY, hingeZ], 0.0068, trimMat, { lod: 1, seg: Math.min(seg, 8), caps: true });

  // Top break-lever & external twin hammers (LOD 0)
  if (k.lod === 0) {
    k.limb([0, 0.068, 0.095], [0, 0.072, 0.052], 0.0042, trimMat, { lod: 0, seg: 6, rEnd: 0.0055 });
    for (const sx of [-0.022, 0.022]) {
      k.limb([sx, 0.052, 0.092], [sx * 1.15, 0.076, 0.074], 0.004, trimMat, { lod: 0, seg: 6 });
      k.limb([sx * 1.15, 0.076, 0.074], [sx * 1.15, 0.079, 0.082], 0.0048, trimMat, { lod: 0, seg: 6 });
    }
    // Engraved sideplate accent bands (non-coplanar, width step >= 8 mm or small < 2 cm height)
    k.box([0, 0.030, 0.092], [0.050, 0.016, 0.052], trimMat, { lod: 0 });
  }

  triggerAssembly(k, ctx, 0.068, 0.014);

  // Break-action barrel + splinter fore-end assembly (pivots 0 -> 38 deg downward at muzzle)
  k.joint('break', { pivot: [0, hingeY, hingeZ], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 38, rest: 0 }, () => {
    doubleBarrelAssembly(k, ctx, {
      breechZ: 0.133,
      muzzleZ: 0.745,
      foreEndZ0: 0.172,
      foreEndZ1: 0.348,
      boreY,
      sepX,
      slingZ: 0.560,
      hasBead: true,
    });
  });

  k.point('sight', [0, boreY + 0.016, 0.105], [0, 0, 1]);
  k.point('mount_back', [0, 0.035, 0.20], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_chest', [0, 0.035, 0.20], [0, 0, 1], { up: [1, 0, 0] });
}

// ---------------------------------------------------------------------------
// 3. SAWN-OFF COACH GUN (~0.58 m, short barrels + pistol-grip cut stock)
// ---------------------------------------------------------------------------
function sawnOff(k, p, ctx) {
  const { seg, worn, stockMat, actionMat, trimMat } = ctx;
  const hingeZ = 0.168;
  const hingeY = 0.026;
  const boreY = 0.054;
  const sepX = 0.013;

  k.grip('grip_r', [0, 0, 0], [0, 0.78, 0.62], [0, 0.62, -0.78]);

  // Cut-down sawn-off pistol-grip stock (LOD 2) — smooth curved club grip behind grip_r
  sideProfile(k, 0, [
    [0.048, 0.052],
    [0.008, 0.022],
    [-0.082, -0.056],
    [-0.056, -0.092],
    [0.048, 0.014],
  ], 0.034, stockMat, { lod: 2 });

  // Rounded grip swell + sawn-off butt cap (LOD 1 / 0)
  k.limb([0, 0.026, 0.044], [0, -0.004, -0.006], 0.0185, stockMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.0195 });
  k.limb([0, -0.004, -0.006], [0, -0.072, -0.070], 0.0195, stockMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.0215 });
  k.limb([0, -0.072, -0.070], [0, -0.080, -0.078], 0.0218, worn ? 'soot' : 'brass', { lod: 0, seg: Math.min(seg, 8), caps: true });

  // Rear sling swivel under sawn-off grip base
  k.limb([0, -0.086, -0.068], [0, -0.098, -0.072], 0.0028, trimMat, { lod: 0, seg: 6 });
  k.point('sling_back', [0, -0.100, -0.072], [0, -1, 0]);
  k.point('shoulder', [0, -0.078, -0.084], [0, -0.45, -0.89]);

  // Break-action standing breech & water-table (LOD 2)
  k.box([0, 0.016, 0.088], [0.048, 0.050, 0.088], actionMat, { lod: 2 });
  k.box([0, 0.016, 0.152], [0.044, 0.022, 0.048], actionMat, { lod: 1 });
  k.limb([-0.030, hingeY, hingeZ], [0.030, hingeY, hingeZ], 0.0068, trimMat, { lod: 1, seg: Math.min(seg, 8), caps: true });

  if (k.lod === 0) {
    k.limb([0, 0.068, 0.095], [0, 0.072, 0.052], 0.0042, trimMat, { lod: 0, seg: 6, rEnd: 0.0055 });
    for (const sx of [-0.022, 0.022]) {
      k.limb([sx, 0.052, 0.092], [sx * 1.15, 0.076, 0.074], 0.004, trimMat, { lod: 0, seg: 6 });
      k.limb([sx * 1.15, 0.076, 0.074], [sx * 1.15, 0.079, 0.082], 0.0048, trimMat, { lod: 0, seg: 6 });
    }
  }

  triggerAssembly(k, ctx, 0.068, 0.014);

  k.joint('break', { pivot: [0, hingeY, hingeZ], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 38, rest: 0 }, () => {
    doubleBarrelAssembly(k, ctx, {
      breechZ: 0.133,
      muzzleZ: 0.475,
      foreEndZ0: 0.172,
      foreEndZ1: 0.290,
      boreY,
      sepX,
      slingZ: 0.365,
      hasBead: false,
    });
  });

  k.point('sight', [0, boreY + 0.016, 0.105], [0, 0, 1]);
  k.point('mount_back', [0, 0.035, 0.14], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_chest', [0, 0.035, 0.14], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_belt', [0, 0.035, 0.14], [0, 0, 1], { up: [1, 0, 0] });
}

// Shared twin side-by-side barrel + splinter fore-end + twin shell chambers (inside `break` joint)
function doubleBarrelAssembly(k, { seg, worn, barrelMat, stockMat, actionMat, trimMat }, { breechZ, muzzleZ, foreEndZ0, foreEndZ1, boreY, sepX, slingZ, hasBead }) {
  const len = muzzleZ - breechZ;
  const midZ = (breechZ + muzzleZ) * 0.5;
  const barrelStopZ = muzzleZ - 0.005;

  for (const sx of [-sepX, sepX]) {
    // Main barrel tube (LOD 2)
    k.limb([sx, boreY, breechZ], [sx, boreY, barrelStopZ], 0.0118, barrelMat, { lod: 2, seg, rEnd: 0.0106, caps: k.lod < 2 });
    // Muzzle crown ring (LOD 1) — clean end without coplanar overlap
    k.limb([sx, boreY, barrelStopZ], [sx, boreY, muzzleZ], 0.0104, worn ? 'soot' : 'gun_black', { lod: 1, seg, caps: true });
    // Exposed brass 12ga shell rims & red hulls in the twin breech chambers (LOD 0)
    if (k.lod === 0) {
      k.limb([sx, boreY, breechZ - 0.005], [sx, boreY, breechZ], 0.0098, 'brass', { lod: 0, seg: Math.min(seg, 8), caps: true });
      k.limb([sx, boreY, breechZ - 0.007], [sx, boreY, breechZ - 0.005], 0.0092, 'plastic_red', { lod: 0, seg: Math.min(seg, 8), caps: true });
    }
  }

  // Barrel lump / locking lug under breech (LOD 1)
  k.box([0, boreY - 0.022, breechZ + 0.022], [0.018, 0.014, 0.036], actionMat, { lod: 1 });

  // Central top rib between twin barrels (LOD 1) & front bead
  k.box([0, boreY + 0.006, midZ], [0.008, 0.007, len - 0.008], barrelMat, { lod: 1 });
  if (hasBead && k.lod === 0) {
    k.ball([0, boreY + 0.015, muzzleZ - 0.012], 0.0022, 'brass', { lod: 0 });
  }

  // Splinter fore-end under the barrels (LOD 2) — rounded cleanly around the hinge knuckle
  const feMid = (foreEndZ0 + foreEndZ1) * 0.5;
  k.limb([0, boreY - 0.018, foreEndZ0 - 0.004], [0, boreY - 0.018, foreEndZ1], 0.0235, stockMat, { lod: 2, seg: Math.min(seg, 10), rEnd: 0.0195, caps: k.lod < 2 });
  if (k.lod === 0) {
    k.box([0, boreY - 0.038, foreEndZ0 + 0.022], [0.014, 0.005, 0.024], trimMat, { lod: 0 }); // fore-end latch escutcheon
  }

  // Front sling swivel stud under barrels
  k.limb([0, boreY - 0.012, slingZ], [0, boreY - 0.024, slingZ], 0.0026, trimMat, { lod: 0, seg: 6 });

  if (worn) {
    wornBands(k, seg, [
      [muzzleZ - 0.09, muzzleZ - 0.04, boreY, -sepX, 0.0110, 'metal'],
      [breechZ + 0.06, breechZ + 0.11, boreY, sepX, 0.0116, 'rust'],
      [muzzleZ - 0.02, muzzleZ + 0.001, boreY, -sepX, 0.0108, 'soot'],
      [muzzleZ - 0.02, muzzleZ + 0.001, boreY, sepX, 0.0108, 'soot'],
    ]);
  }

  k.grip('grip_l', [0, boreY - 0.036, feMid], [0, 0, 1], [0, -1, 0]);
  k.point('muzzle', [0, boreY, muzzleZ + 0.001], [0, 0, 1]);
  k.point('eject', [0, boreY, breechZ - 0.004], [0, 0.42, -0.91]);
  k.point('sling_front', [0, boreY - 0.026, slingZ], [0, -1, 0]);
}
