// Mounted heavy machine gun family (kit v2, docs/item-models.md).
// Frame: ground weapon (held: false), y = 0 on the ground under the traverse pivot (tripod) or mount plate (pintle), +Z = firing direction, +Y = up.
// Gunner stands at -Z facing +Z: gunner's right = -X (grip_r, cocking handle, ejection), gunner's left = +X (grip_l, ammo box, belt_feed).
export const meta = {
  id: 'mounted_mg',
  kit: 2,
  group: 'weapon',
  title: 'Mounted machine gun',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['tripod', 'pintle'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'tripod', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'muzzle', 'eject', 'belt_feed', 'gunner'],
  samples: [
    { name: 'tripod · new', variant: 'tripod', state: 'new', seed: 1 },
    { name: 'tripod · worn', variant: 'tripod', state: 'worn', seed: 2 },
    { name: 'pintle · new', variant: 'pintle', state: 'new', seed: 3 },
    { name: 'pintle · worn', variant: 'pintle', state: 'worn', seed: 4 },
  ],
};

const SPECS = {
  tripod: {
    yYokeBot: 0.295,
    yElev: 0.405,
    yBore: 0.415,
    yRecBot: 0.355,
    yRecTop: 0.480,
    travRange: [-55, 55],
  },
  pintle: {
    yYokeBot: 0.415,
    yElev: 0.580,
    yBore: 0.590,
    yRecBot: 0.530,
    yRecTop: 0.655,
    travRange: [-120, 120],
  },
};

export function build(k, p) {
  k.ground(-10); // keep bottom faces of feet and mount plates closed

  const variant = SPECS[p.variant] ? p.variant : 'tripod';
  const S = SPECS[variant];
  const seg = [10, 6, 4][k.lod];
  const segFine = [6, 4, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded finish choices (always outside LOD checks)
  const recChoice = k.pick(['gun_black', 'gun_metal'], 'receiver finish');
  const mountChoice = k.pick(['olive', 'gun_metal', 'metal_dark'], 'mount finish');
  const boxChoice = k.pick(['olive', 'tan', 'metal_dark'], 'ammo box finish');

  const ctx = {
    variant,
    S,
    seg,
    segFine,
    worn,
    recMat: worn ? 'metal_dark' : recChoice,
    barrelMat: worn ? 'metal_dark' : 'gun_black',
    jacketMat: worn ? 'gun_metal' : 'gun_black',
    mountMat: worn ? 'metal_dark' : mountChoice,
    boxMat: worn ? (boxChoice === 'tan' ? 'canvas' : 'metal_dark') : boxChoice,
    trimMat: worn ? 'metal' : 'gun_metal',
    gripMat: worn ? 'leather' : 'rubber',
    handleMat: worn ? 'wood' : 'wood_stock',
    brassMat: 'brass',
  };

  if (variant === 'tripod') buildTripodBase(k, ctx);
  else buildPintleBase(k, ctx);

  buildTraverseAndGun(k, ctx);

  // Gunner standing position behind the spade grips on the ground
  k.point('gunner', [0, 0, -1.02], [0, 0, 1]);
}

function buildTripodBase(k, ctx) {
  const { seg, segFine, worn, mountMat, trimMat } = ctx;

  // Central tripod pintle head & socket
  k.limb([0, 0.210, 0], [0, 0.295, 0], 0.044, mountMat, { lod: 1, seg, caps: true });
  k.limb([0, 0.275, 0], [0, 0.298, 0], 0.050, trimMat, { lod: 0, seg, caps: true });

  // Three splayed legs (LOD2 silhouette: 3 x 8 = 24 tris)
  const legs = [
    { top: [0, 0.245, 0.036], foot: [0, 0.018, 0.460], fwd: true },
    { top: [-0.032, 0.245, -0.028], foot: [-0.430, 0.018, -0.450], fwd: false },
    { top: [0.032, 0.245, -0.028], foot: [0.430, 0.018, -0.450], fwd: false },
  ];

  for (const leg of legs) {
    k.limb(leg.top, leg.foot, 0.016, mountMat, { lod: 2, seg: segFine, rEnd: 0.013, caps: false });

    // Upper telescoping outer sleeve & locking clamp collar
    const mid = [0, 1, 2].map((i) => leg.top[i] + (leg.foot[i] - leg.top[i]) * 0.56);
    const clampA = [0, 1, 2].map((i) => leg.top[i] + (leg.foot[i] - leg.top[i]) * 0.53);
    const clampB = [0, 1, 2].map((i) => leg.top[i] + (leg.foot[i] - leg.top[i]) * 0.59);
    k.limb(leg.top, mid, 0.020, worn ? 'metal_dark' : mountMat, { lod: 0, seg: segFine, caps: false });
    k.limb(clampA, clampB, 0.024, trimMat, { lod: 0, seg: 6, caps: true });

    // Leg head hinge clevis
    k.limb([0, 0.245, 0], leg.top, 0.022, trimMat, { lod: 0, seg: 6, caps: false });

    // Ground spade foot resting squarely at y = 0
    const fx = leg.foot[0], fz = leg.foot[2];
    const dirX = fx === 0 ? 0 : fx / Math.hypot(fx, fz);
    const dirZ = fx === 0 ? 1 : fz / Math.hypot(fx, fz);
    const rotDeg = (Math.atan2(dirX, dirZ) * 180) / Math.PI;
    k.box([fx, 0, fz], [0.068, 0.022, 0.090], trimMat, { lod: 1, rotY: rotDeg });
    k.box([fx + dirX * 0.024, 0, fz + dirZ * 0.024], [0.064, 0.046, 0.016], worn ? 'rust' : trimMat, { lod: 0, rotY: rotDeg });
  }

  // Rear traversing arc bar & T&E elevating screw mechanism reaching up to receiver underside
  k.limb([-0.295, 0.140, -0.305], [0, 0.140, -0.345], 0.011, trimMat, { lod: 1, seg: segFine, caps: false });
  k.limb([0, 0.140, -0.345], [0.295, 0.140, -0.305], 0.011, trimMat, { lod: 1, seg: segFine, caps: false });
  k.box([0, 0.122, -0.345], [0.048, 0.036, 0.048], mountMat, { lod: 1 });
  k.limb([0, 0.140, -0.345], [0, 0.350, -0.345], 0.009, worn ? 'metal' : 'blade', { lod: 1, seg: segFine, caps: false });
  k.box([0, 0.326, -0.345], [0.028, 0.026, 0.028], trimMat, { lod: 0 });
  k.limb([0, 0.220, -0.345], [0, 0.238, -0.345], 0.026, 'rubber', { lod: 0, seg: 8, caps: true });

  if (worn) {
    // Scuffs and rust wear along tripod legs and socket
    k.limb([0, 0.220, 0], [0, 0.248, 0], 0.046, 'rust', { lod: 0, seg: 8, caps: false });
    k.limb([-0.18, 0.155, -0.19], [-0.26, 0.110, -0.27], 0.021, 'metal', { lod: 0, seg: 6, caps: false });
    k.limb([0, 0.145, 0.21], [0, 0.105, 0.29], 0.021, 'metal', { lod: 0, seg: 6, caps: false });
  }
}

function buildPintleBase(k, ctx) {
  const { seg, segFine, worn, mountMat, trimMat } = ctx;

  // Heavy circular bolted mounting flange on ground y = 0 (LOD2)
  k.limb([0, 0, 0], [0, 0.024, 0], 0.185, mountMat, { lod: 2, seg: Math.max(6, seg), caps: k.lod < 2 });
  k.limb([0, 0.024, 0], [0, 0.046, 0], 0.095, trimMat, { lod: 1, seg, caps: true });

  // Perimeter anchor bolts (LOD0)
  if (k.lod === 0) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bx = Math.cos(a) * 0.152, bz = Math.sin(a) * 0.152;
      k.limb([bx, 0.024, bz], [bx, 0.036, bz], 0.010, worn ? 'rust' : 'metal', { lod: 0, seg: 6, caps: true });
    }
  }

  // Pedestal column (LOD2)
  k.limb([0, 0.024, 0], [0, 0.415, 0], 0.056, mountMat, { lod: 2, seg: segFine, rEnd: 0.046, caps: false });

  // Four welded base gusset ribs (LOD1)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const gx = Math.sin(a) * 0.095, gz = Math.cos(a) * 0.095;
    k.wedge([gx, 0.024, gz], [0.016, 0.145, 0.085], mountMat, { lod: 1, high: '-z', rotY: i * 90 });
  }

  // Top swivel collar + traverse lock T-handle sticking out to -X so yaw shows clearly
  k.limb([0, 0.375, 0], [0, 0.418, 0], 0.055, trimMat, { lod: 1, seg, caps: k.lod === 0 });
  k.limb([-0.052, 0.395, 0], [-0.118, 0.395, 0], 0.009, trimMat, { lod: 1, seg: segFine, caps: k.lod === 0 });
  k.limb([-0.118, 0.370, 0], [-0.118, 0.420, 0], 0.008, 'rubber', { lod: 0, seg: 6, caps: true });

  if (worn) {
    k.limb([0, 0.09, 0], [0, 0.15, 0], 0.055, 'rust', { lod: 0, seg: 8, caps: false });
    k.limb([0, 0.28, 0], [0, 0.33, 0], 0.051, 'metal', { lod: 0, seg: 8, caps: false });
  }
}

function buildTraverseAndGun(k, ctx) {
  const { variant, S, seg, segFine, worn, recMat, barrelMat, jacketMat, mountMat, boxMat, trimMat, gripMat, handleMat, brassMat } = ctx;
  const { yYokeBot, yElev, yBore, yRecBot, yRecTop, travRange } = S;

  k.joint('traverse', { pivot: [0, yYokeBot, 0], axis: [0, 1, 0], kind: 'hinge', min: travRange[0], max: travRange[1], rest: 0 }, () => {
    // Pintle stem seated in base socket
    k.limb([0, yYokeBot - 0.045, 0], [0, yYokeBot + 0.010, 0], 0.028, trimMat, { lod: 1, seg: segFine, caps: true });

    // U-shaped cradle yoke & trunnion fork arms
    const yokeArmH = yElev - yYokeBot + 0.012;
    k.box([0, yYokeBot, 0.018], [0.160, 0.032, 0.072], mountMat, { lod: 1 });
    for (const sx of [-1, 1]) {
      k.box([sx * 0.068, yYokeBot + 0.032, 0.018], [0.022, yokeArmH - 0.022, 0.064], mountMat, { lod: 1, skip: ['-y'] });
      k.limb([sx * 0.055, yElev, 0.018], [sx * 0.088, yElev, 0.018], 0.018, trimMat, { lod: 0, seg: 8, caps: true });
    }

    // Left-side (+X) ammo tray bracket & steel ammo box (moves with traverse)
    const boxX = 0.186, boxZ = -0.105;
    const boxBotY = yBore - 0.150;
    const boxH = 0.155;
    const trayBotY = boxBotY - 0.016;

    // Bracket arm & support tray
    k.limb([0.076, yYokeBot + 0.022, -0.005], [boxX - 0.04, trayBotY + 0.008, boxZ + 0.02], 0.012, trimMat, { lod: 1, seg: segFine, caps: k.lod === 0 });
    k.limb([0.076, yYokeBot + 0.022, 0.025], [boxX - 0.04, trayBotY + 0.008, boxZ + 0.08], 0.011, trimMat, { lod: 0, seg: 6, caps: true });
    k.box([boxX, trayBotY, boxZ], [0.156, 0.016, 0.284], trimMat, { lod: 1 });
    // Outer retaining lip on tray (>= 9 mm proud of ammo box +X face at 0.256)
    k.box([boxX + 0.074, trayBotY + 0.016, boxZ], [0.012, 0.028, 0.284], trimMat, { lod: 0, skip: ['-y'] });

    // Ammo box main body (LOD2 silhouette)
    k.box([boxX, boxBotY, boxZ], [0.140, boxH, 0.270], boxMat, { lod: 2 });
    // Flipped-open lid hanging along the outer +X wall of the ammo box (gap >= 9 mm from box +X face)
    k.box([boxX + 0.082, boxBotY + 0.022, boxZ], [0.016, 0.138, 0.276], boxMat, { lod: 1 });
    // Inner feed guide lip & latch/handle on ammo box (LOD0)
    k.limb([boxX - 0.070, boxBotY + boxH + 0.004, boxZ - 0.06], [boxX - 0.070, boxBotY + boxH + 0.004, boxZ + 0.02], 0.006, trimMat, { lod: 0, seg: 6, caps: true });
    k.box([boxX, boxBotY + boxH * 0.55, boxZ + 0.140], [0.036, 0.048, 0.010], trimMat, { lod: 0, skip: ['-z'] });
    k.limb([boxX + 0.076, boxBotY + 0.148, boxZ - 0.11], [boxX + 0.076, boxBotY + 0.148, boxZ + 0.11], 0.006, trimMat, { lod: 0, seg: 6, caps: false });
    // Stacked brass rounds peeking at top of open ammo box (LOD0)
    k.box([boxX, boxBotY + boxH, boxZ], [0.116, 0.014, 0.240], 'gun_black', { lod: 0, skip: ['-y'] });
    if (k.lod === 0) {
      for (const rz of [-0.155, -0.105, -0.055]) {
        k.limb([boxX - 0.042, boxBotY + boxH + 0.014, rz], [boxX + 0.042, boxBotY + boxH + 0.014, rz], 0.0065, brassMat, { lod: 0, seg: 5, caps: false });
      }
    }
    if (worn) {
      // Rust/bare-metal wear on ammo box front & lid (>= 9 mm proud)
      k.box([boxX, boxBotY + 0.020, boxZ - 0.140], [0.090, 0.034, 0.010], 'rust', { lod: 0, skip: ['+z'] });
      k.box([boxX + 0.095, boxBotY + 0.045, boxZ + 0.03], [0.010, 0.040, 0.120], 'rust', { lod: 0, skip: ['-x'] });
    }

    // --- ELEVATE JOINT (nested inside traverse; axis [-1, 0, 0] lifts +Z muzzle UP at max) ---
    k.joint('elevate', { pivot: [0, yElev, 0.018], axis: [-1, 0, 0], kind: 'hinge', min: -20, max: 35, rest: 0 }, () => {
      // Main receiver body (LOD2 silhouette: z = -0.50 to +0.14, stepped below feed cover channel)
      const recLen = 0.640;
      const recMidZ = -0.180;
      const recMainH = (yRecTop - 0.013) - yRecBot;
      k.box([0, yRecBot, recMidZ], [0.102, recMainH, recLen], recMat, { lod: 2 });

      // Upper left (+X) & right (-X) receiver side rails framing the top feed tray channel (LOD1)
      // Left rail leaves a clean feed throat gap at z = -0.195..-0.075 for the ammo belt
      k.box([0.041, yRecTop - 0.013, -0.348], [0.020, 0.013, 0.305], recMat, { lod: 1, skip: ['-y'] });
      k.box([0.041, yRecTop - 0.013, 0.032], [0.020, 0.013, 0.215], recMat, { lod: 1, skip: ['-y'] });
      k.box([-0.041, yRecTop - 0.013, recMidZ], [0.020, 0.013, recLen], recMat, { lod: 1, skip: ['-y'] });

      // Internal feed tray & chambered rounds (LOD0, revealed when feed_cover lifts; >= 9 mm proud of receiver deck)
      if (k.lod === 0) {
        k.box([0, yRecTop - 0.013, -0.135], [0.058, 0.009, 0.140], 'gun_metal', { lod: 0, skip: ['-y'] });
        k.limb([-0.014, yRecTop - 0.001, -0.175], [-0.014, yRecTop - 0.001, -0.095], 0.006, brassMat, { lod: 0, seg: 6, caps: true });
        k.limb([0.012, yRecTop - 0.001, -0.175], [0.012, yRecTop - 0.001, -0.095], 0.006, brassMat, { lod: 0, seg: 6, caps: true });
      }

      // Front receiver trunnion block & reinforced barrel collar (LOD1)
      k.box([0, yRecBot + 0.006, 0.158], [0.108, 0.106, 0.044], trimMat, { lod: 1 });
      k.limb([0, yBore, 0.140], [0, yBore, 0.198], 0.038, trimMat, { lod: 0, seg, caps: true });

      // Receiver side rivets & wear scuffs (LOD0; scuffs >= 9 mm proud of receiver walls)
      if (k.lod === 0) {
        for (const rz of [-0.44, -0.32, -0.04, 0.08]) {
          for (const sx of [-1, 1]) {
            k.limb([sx * 0.050, yRecBot + 0.028, rz], [sx * 0.054, yRecBot + 0.028, rz], 0.004, worn ? 'metal' : trimMat, { lod: 0, seg: 4, caps: true });
          }
        }
        if (worn) {
          k.box([-0.056, yRecBot + 0.055, -0.26], [0.010, 0.026, 0.180], 'metal', { lod: 0, skip: ['+x'] });
          k.box([0.056, yRecBot + 0.055, -0.34], [0.010, 0.022, 0.140], 'metal', { lod: 0, skip: ['-x'] });
        }
      }

      // Right-side (-X) cocking / charging handle & track (LOD1/0)
      k.box([-0.054, yBore - 0.008, -0.210], [0.008, 0.016, 0.220], trimMat, { lod: 0, skip: ['+x'] });
      k.limb([-0.052, yBore, -0.220], [-0.096, yBore, -0.240], 0.007, trimMat, { lod: 1, seg: segFine, caps: k.lod === 0 });
      k.limb([-0.096, yBore - 0.022, -0.240], [-0.096, yBore + 0.022, -0.240], 0.011, gripMat, { lod: 1, seg: segFine, caps: k.lod === 0 });

      // Right-side (-X) ejection port lip & anchor (>= 9 mm proud of -0.051 receiver face)
      k.box([-0.056, yRecBot + 0.014, -0.140], [0.010, 0.028, 0.086], 'gun_black', { lod: 0, skip: ['+x'] });
      k.point('eject', [-0.066, yRecBot + 0.022, -0.140], [-0.85, -0.52, 0]);

      // Left-side (+X) belt feed throat & curved brass ammunition belt into the ammo box
      k.box([0.054, yBore - 0.004, -0.135], [0.012, 0.032, 0.115], trimMat, { lod: 0, skip: ['-x'] });
      k.point('belt_feed', [0.062, yBore + 0.016, -0.135], [1, 0, 0]);

      if (k.lod === 0) {
        // 7 individual .50-cal brass cartridges with copper tips and steel belt links
        const nRounds = 7;
        for (let i = 0; i < nRounds; i++) {
          const t = i / (nRounds - 1);
          const rx = 0.026 + t * 0.145;
          const ry = (yRecTop - 0.005) + Math.sin(t * Math.PI) * 0.022 - t * 0.012;
          k.limb([rx, ry, -0.175], [rx, ry, -0.118], 0.0062, brassMat, { lod: 0, seg: 5, caps: false });
          k.limb([rx, ry, -0.118], [rx, ry, -0.092], 0.0058, worn ? 'metal_dark' : 'rust', { lod: 0, seg: 5, rEnd: 0.0025, caps: true });
        }
        // Linking belt strips
        k.limb([0.026, yRecTop - 0.003, -0.155], [0.105, yRecTop + 0.010, -0.155], 0.0035, 'gun_black', { lod: 0, seg: 4, caps: false });
        k.limb([0.105, yRecTop + 0.010, -0.155], [0.171, yRecTop - 0.014, -0.155], 0.0035, 'gun_black', { lod: 0, seg: 4, caps: false });
      } else if (k.lod === 1) {
        // Clean mid-LOD brass belt bridge from feed throat to ammo box
        k.limb([0.035, yBore + 0.018, -0.135], [0.112, yBore + 0.044, -0.135], 0.011, brassMat, { lod: 1, seg: 4, caps: false });
        k.limb([0.112, yBore + 0.044, -0.135], [0.178, yBore + 0.018, -0.135], 0.011, brassMat, { lod: 1, seg: 4, caps: false });
      }

      // Barrel cooling jacket (LOD2) + perforated/ribbed cooling collars (LOD0)
      k.limb([0, yBore, 0.140], [0, yBore, 0.455], 0.029, jacketMat, { lod: 2, seg, caps: false });
      k.limb([0, yBore, 0.445], [0, yBore, 0.465], 0.032, trimMat, { lod: 1, seg, caps: k.lod === 0 });
      if (k.lod === 0) {
        for (const jz of [0.195, 0.245, 0.295, 0.345, 0.395]) {
          k.limb([0, yBore, jz], [0, yBore, jz + 0.016], 0.0315, worn ? 'metal' : trimMat, { lod: 0, seg: 8, caps: false });
        }
      }

      // Barrel carry handle on top-left of cooling jacket (LOD0 stanchions, LOD1 grip bar)
      k.limb([0.020, yBore + 0.022, 0.240], [0.036, yRecTop + 0.045, 0.250], 0.005, trimMat, { lod: 0, seg: 6, caps: true });
      k.limb([0.020, yBore + 0.022, 0.370], [0.036, yRecTop + 0.045, 0.360], 0.005, trimMat, { lod: 0, seg: 6, caps: true });
      k.limb([0.036, yRecTop + 0.045, 0.248], [0.036, yRecTop + 0.045, 0.362], 0.011, handleMat, { lod: 1, seg: segFine, caps: k.lod === 0 });

      // Heavy tapered barrel (LOD2) + chamber step collar (LOD1) + conical flash hider (LOD2)
      k.limb([0, yBore, 0.455], [0, yBore, 0.835], 0.0175, barrelMat, { lod: 2, seg, rEnd: 0.0135, caps: false });
      k.limb([0, yBore, 0.455], [0, yBore, 0.525], 0.0215, barrelMat, { lod: 1, seg, caps: k.lod === 0 });
      k.limb([0, yBore, 0.835], [0, yBore, 0.900], 0.0155, worn ? 'soot' : barrelMat, { lod: 2, seg, rEnd: 0.0215, caps: k.lod < 2 });
      if (k.lod === 0) {
        // Flash hider slot ribs & muzzle bore face
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const px = Math.cos(a) * 0.019, py = yBore + Math.sin(a) * 0.019;
          k.limb([px, py, 0.855], [px, py, 0.898], 0.0032, worn ? 'metal' : trimMat, { lod: 0, seg: 4, caps: true });
        }
        k.limb([0, yBore, 0.896], [0, yBore, 0.901], 0.008, 'soot', { lod: 0, seg: 8, caps: true });
        if (worn) {
          // Heat-tinted / worn metal rings along barrel
          k.limb([0, yBore, 0.560], [0, yBore, 0.610], 0.0170, 'metal', { lod: 0, seg: 8, caps: false });
          k.limb([0, yBore, 0.790], [0, yBore, 0.835], 0.0145, 'soot', { lod: 0, seg: 8, caps: false });
        }
      }
      k.point('muzzle', [0, yBore, 0.902], [0, 0, 1]);

      // Front sight post with protective ears on front jacket collar (z = 0.452)
      k.box([0, yBore + 0.028, 0.452], [0.026, 0.016, 0.022], trimMat, { lod: 1 });
      for (const sx of [-1, 1]) {
        k.box([sx * 0.010, yBore + 0.044, 0.452], [0.004, 0.020, 0.014], trimMat, { lod: 0, skip: ['-y'] });
      }
      k.box([0, yBore + 0.044, 0.452], [0.0035, 0.018, 0.006], 'gun_black', { lod: 0, skip: ['-y'] });

      // Rear folding leaf sight frame at back of receiver (z = -0.445, keeps top height ~0.55 / 0.745 m)
      k.box([0, yRecTop, -0.445], [0.036, 0.018, 0.034], trimMat, { lod: 1 });
      k.box([0, yRecTop + 0.018, -0.445], [0.024, 0.050, 0.008], trimMat, { lod: 1, skip: ['-y'] });
      k.box([0, yRecTop + 0.056, -0.445], [0.030, 0.010, 0.012], 'gun_black', { lod: 0 });

      // Rear backplate, hydraulic buffer & twin vertical spade grips (z = -0.50 to -0.62)
      k.box([0, yRecBot + 0.012, -0.514], [0.118, 0.092, 0.028], recMat, { lod: 1 });
      k.limb([0, yBore - 0.015, -0.525], [0, yBore - 0.015, -0.578], 0.018, trimMat, { lod: 1, seg: segFine, caps: k.lod === 0 });

      // Crossbars (LOD0) & vertical spade grip handles (LOD1)
      const gX = 0.072, gZ = -0.575;
      k.limb([-gX, yBore + 0.040, -0.522], [-gX, yBore + 0.040, gZ], 0.007, trimMat, { lod: 0, seg: 6, caps: true });
      k.limb([gX, yBore + 0.040, -0.522], [gX, yBore + 0.040, gZ], 0.007, trimMat, { lod: 0, seg: 6, caps: true });
      k.limb([-gX, yBore - 0.062, -0.522], [-gX, yBore - 0.062, gZ], 0.007, trimMat, { lod: 0, seg: 6, caps: true });
      k.limb([gX, yBore - 0.062, -0.522], [gX, yBore - 0.062, gZ], 0.007, trimMat, { lod: 0, seg: 6, caps: true });

      for (const sx of [-1, 1]) {
        k.limb([sx * gX, yBore - 0.068, gZ], [sx * gX, yBore + 0.046, gZ], 0.014, gripMat, { lod: 1, seg: segFine, caps: k.lod === 0 });
        if (k.lod === 0) {
          for (const gy of [-0.040, -0.015, 0.010]) {
            k.limb([sx * gX, yBore + gy, gZ], [sx * gX, yBore + gy + 0.006, gZ], 0.0152, 'gun_black', { lod: 0, seg: 6, caps: false });
          }
        }
      }

      // Butterfly thumb trigger centered between top of spade grips
      k.box([0, yBore + 0.022, -0.536], [0.056, 0.014, 0.018], worn ? 'metal' : 'blade', { lod: 1 });
      k.box([0, yBore + 0.036, -0.536], [0.018, 0.012, 0.012], trimMat, { lod: 0, skip: ['-y'] });

      k.grip('grip_r', [-gX, yBore - 0.012, gZ], [0, 1, 0], [-0.25, 0, -0.97]);
      k.grip('grip_l', [gX, yBore - 0.012, gZ], [0, 1, 0], [0.25, 0, -0.97]);

      // --- FEED COVER JOINT (nested inside elevate; hinged at front of top cover, axis [1, 0, 0] lifts rear UP) ---
      k.joint('feed_cover', { pivot: [0, yRecTop + 0.002, 0.065], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 80, rest: 0 }, () => {
        k.limb([-0.042, yRecTop + 0.004, 0.065], [0.042, yRecTop + 0.004, 0.065], 0.008, trimMat, { lod: 1, seg: segFine, caps: k.lod === 0 });
        k.box([0, yRecTop, -0.140], [0.082, 0.016, 0.410], recMat, { lod: 1 });
        // Stiffening top rib (>= 9 mm proud of cover top) & rear release latch (LOD0)
        k.box([0, yRecTop + 0.016, -0.140], [0.056, 0.009, 0.340], trimMat, { lod: 0, skip: ['-y'] });
        k.box([0, yRecTop + 0.006, -0.354], [0.032, 0.014, 0.020], worn ? 'metal' : 'blade', { lod: 0 });
      });
    });
  });
}
