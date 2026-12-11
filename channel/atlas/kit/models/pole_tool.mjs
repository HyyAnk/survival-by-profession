// Long-handled tool family (kit v2, docs/item-models.md):
// boat_hook, pitchfork, spade, knife_pole, catch_pole, broom.
// Frame: held item — origin = grip_r at [0, 0, 0], shaft along +Z, head at +Z, +Y up.
export const meta = {
  id: 'pole_tool',
  kit: 2,
  group: 'weapon',
  title: 'Long-handled tool family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['boat_hook', 'pitchfork', 'spade', 'knife_pole', 'catch_pole', 'broom'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'boat_hook', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'tip', 'strike'],
  samples: [
    { name: 'boat hook (new)', variant: 'boat_hook', state: 'new', seed: 1 },
    { name: 'pitchfork (new)', variant: 'pitchfork', state: 'new', seed: 2 },
    { name: 'spade (new)', variant: 'spade', state: 'new', seed: 3 },
    { name: 'knife pole (worn)', variant: 'knife_pole', state: 'worn', seed: 4 },
    { name: 'catch pole (new)', variant: 'catch_pole', state: 'new', seed: 5 },
    { name: 'broom (worn)', variant: 'broom', state: 'worn', seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  // Keep all seeded choices outside LOD branches so LOD0/1/2 stay consistent.
  const baseWood = k.pick(['wood_light', 'wood_stock', 'trunk'], 'wood shaft');
  const woodMat = worn ? (baseWood === 'wood_light' ? 'wood' : 'trunk_dk') : baseWood;
  const poleIsMetal = k.chance(0.45, 'boat hook metal pole');
  const boatShaftMat = poleIsMetal ? (worn ? 'metal_dark' : 'metal') : woodMat;
  const boatHeadMat = worn ? 'metal' : k.pick(['brass', 'chrome', 'gun_metal'], 'boat hook head');
  const steelMat = worn ? 'metal_dark' : 'gun_metal';
  const edgeMat = worn ? 'metal' : 'blade';
  const gripMat = k.pick(['rubber', 'plastic_black', 'canvas'], 'grip sleeve');
  const lashMat = worn ? 'trunk_dk' : k.pick(['rope', 'plastic_black', 'canvas', 'leather'], 'knife lashing');
  const knifeHandleMat = k.pick(['gun_black', 'rubber', 'wood_stock'], 'lashed knife handle');
  const catchTubeMat = worn ? 'metal_dark' : k.pick(['metal', 'chrome'], 'catch pole tube');
  const catchCollarMat = worn ? 'plastic_black' : k.pick(['plastic_red', 'plastic_yellow', 'plastic_blue', 'rubber'], 'catch pole funnel');
  const broomHeadMat = worn ? 'trunk_dk' : k.pick(['wood_stock', 'wood_light', 'plastic_red', 'plastic_blue'], 'broom head');
  const bristleMat = worn ? 'canvas' : k.pick(['tan', 'plastic_black', 'plastic_yellow'], 'broom bristles');

  const ctx = {
    seg,
    worn,
    woodMat,
    boatShaftMat,
    boatHeadMat,
    steelMat,
    edgeMat,
    gripMat,
    lashMat,
    knifeHandleMat,
    catchTubeMat,
    catchCollarMat,
    broomHeadMat,
    bristleMat,
  };

  ({ boat_hook, pitchfork, spade, knife_pole, catch_pole, broom })[p.variant]?.(k, p, ctx);
}

// Shared grip wrap rings & wear scuffs along straight shafts
function addShaftDress(k, gripZs, r, { seg, worn, gripMat, woodMat }) {
  if (k.lod <= 1) {
    for (const z of gripZs) {
      k.limb([0, 0, z - 0.055], [0, 0, z + 0.055], r + 0.0018, gripMat, { lod: 1, seg: Math.min(seg, 8) });
    }
  }
  if (k.lod === 0) {
    for (const z of gripZs) {
      for (const dz of [-0.042, -0.014, 0.014, 0.042]) {
        k.limb([0, 0, z + dz - 0.004], [0, 0, z + dz + 0.004], r + 0.0028, 'rubber', { lod: 0, seg: 8 });
      }
    }
    if (worn) {
      for (const z of gripZs) {
        k.limb([0, 0.001, z + 0.14], [0, 0.001, z + 0.21], r + 0.0008, woodMat === 'metal_dark' ? 'metal' : 'soot', { lod: 0, seg: 6 });
      }
    }
  }
}

// -----------------------------------------------------------------------------
// 1. BOAT HOOK: [0.04, 0.13, 2.2] — 2.2 m pole with forward push knob + J-hook
// -----------------------------------------------------------------------------
function boat_hook(k, p, ctx) {
  const { seg, worn, boatShaftMat, boatHeadMat, gripMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.58], [0, 0, 1], [-1, 0, 0]);

  // Main 2.08 m pole from butt (-0.12) to socket base (1.96)
  k.limb([0, 0, -0.12], [0, 0, 1.96], 0.0155, boatShaftMat, { lod: 2, seg });

  // Socketed metal ferrule at +Z (1.94 .. 2.025)
  k.limb([0, 0, 1.94], [0, 0, 2.025], 0.0185, boatHeadMat, { lod: 2, seg, rEnd: 0.015 });

  // Forward push prong + blunt ball tip reaching z = 2.08
  k.limb([0, 0, 2.02], [0, 0, 2.075], 0.009, boatHeadMat, { lod: 2, seg, rEnd: 0.007 });

  // Sweeping J-hook curving +Y up to y = +0.105 and curling back to z = 1.97 (same lod: 2 parts at every LOD)
  const hookPts = [
    [0, 0.006, 2.012],
    [0, 0.042, 2.056],
    [0, 0.086, 2.058],
    [0, 0.106, 2.020],
    [0, 0.082, 1.974],
  ];
  const hookSeg = k.lod === 2 ? 4 : Math.min(seg, 8);
  for (let i = 0; i < hookPts.length - 1; i++) {
    k.limb(hookPts[i], hookPts[i + 1], 0.0075 - i * 0.0004, boatHeadMat, {
      lod: 2,
      seg: hookSeg,
      rEnd: 0.0070 - i * 0.0004,
      caps: i === hookPts.length - 2,
    });
  }

  // Mid & near detail: rubber butt cap, grip wraps, ball-tipped ends, collar rivets
  if (k.lod <= 1) {
    k.limb([0, 0, -0.125], [0, 0, -0.105], 0.0175, 'rubber', { lod: 1, seg: Math.min(seg, 8) });
    k.limb([0, 0, 1.935], [0, 0, 1.950], 0.020, worn ? 'rust' : boatHeadMat, { lod: 1, seg: Math.min(seg, 8) });
  }
  addShaftDress(k, [0, 0.58], 0.0155, { ...ctx, woodMat: boatShaftMat });

  if (k.lod === 0) {
    // Rounded safety balls on both push tip and J-hook end
    k.ball([0, 0, 2.072], 0.011, boatHeadMat, { lod: 0, squash: [1, 1, 1.1] });
    k.ball([0, 0.080, 1.972], 0.0095, boatHeadMat, { lod: 0 });
    // Ferrule retention rivets
    for (const zz of [1.965, 1.995]) {
      k.limb([-0.0185, 0, zz], [0.0185, 0, zz], 0.0025, 'chrome', { lod: 0, seg: 6 });
    }
    if (worn) {
      k.limb([0, 0.055, 2.045], [0, 0.085, 2.055], 0.0078, 'rust', { lod: 0, seg: 6 });
    }
  }

  k.point('tip', [0, 0, 2.083], [0, 0, 1]);
  k.point('strike', [0, 0.112, 2.018], [0, 1, 0]);
  k.grip('grip_carry', [0, 0, 0.72], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.72], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.72], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 2. PITCHFORK: [0.22, 0.05, 1.5] — wood shaft, steel ferrule, 4 curved tines
// -----------------------------------------------------------------------------
function pitchfork(k, p, ctx) {
  const { seg, worn, woodMat, steelMat, edgeMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.50], [0, 0, 1], [-1, 0, 0]);

  // Wood handle (-0.14 .. 1.02)
  k.limb([0, 0, -0.14], [0, 0, 1.02], 0.0155, woodMat, { lod: 2, seg, caps: k.lod < 2 });

  // Steel socket ferrule + forged neck (0.97 .. 1.13)
  k.limb([0, 0, 0.97], [0, -0.008, 1.13], 0.018, steelMat, { lod: 2, seg, rEnd: 0.012, caps: k.lod < 2 });

  // Forged horizontal shoulder bar spanning X = -0.104 .. +0.104
  k.limb([-0.104, -0.009, 1.132], [0.104, -0.009, 1.132], 0.0075, steelMat, { lod: 2, seg: Math.min(seg, 6) });

  // 4 gently upswept tapered steel tines (z = 1.132 .. 1.36, identical lod: 2 topology across LODs)
  const tineXs = [-0.102, -0.034, 0.034, 0.102];
  for (const tx of tineXs) {
    k.limb([tx, -0.009, 1.132], [tx, 0.028, 1.36], 0.0056, edgeMat, {
      lod: 2,
      seg: Math.min(seg, 8),
      rEnd: 0.0025,
      caps: k.lod < 2,
    });
    if (k.lod <= 1) {
      // Forged root shoulder fillet where tine leaves crossbar
      k.limb([tx, -0.009, 1.130], [tx, -0.005, 1.168], 0.0068, steelMat, { lod: 1, seg: 6, rEnd: 0.0054 });
    }
  }

  // Mid & near details: ferrule ring, gusset ribs, butt dome, grip wraps, rust
  if (k.lod <= 1) {
    k.limb([0, 0, 0.968], [0, 0, 0.985], 0.0195, worn ? 'rust' : 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
    k.limb([-0.038, -0.002, 1.075], [-0.088, -0.009, 1.132], 0.0045, steelMat, { lod: 1, seg: 6 });
    k.limb([0.038, -0.002, 1.075], [0.088, -0.009, 1.132], 0.0045, steelMat, { lod: 1, seg: 6 });
  }
  addShaftDress(k, [0, 0.50], 0.0155, ctx);

  if (k.lod === 0) {
    k.ball([0, 0, -0.14], 0.016, woodMat, { lod: 0, squash: [1, 1, 0.65] });
    k.limb([-0.019, 0, 1.00], [0.019, 0, 1.00], 0.0025, 'chrome', { lod: 0, seg: 6 });
    if (worn) {
      for (const tx of [-0.102, 0.034]) {
        k.limb([tx, -0.011, 1.19], [tx, 0.008, 1.29], 0.0048, 'rust', { lod: 0, seg: 6 });
      }
    }
  }

  k.point('tip', [0, 0.028, 1.36], [0, 0.18, 0.98]);
  k.point('strike', [0, 0.022, 1.28], [0, 1, 0]);
  k.grip('grip_carry', [0, 0, 0.56], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.56], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.56], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 3. SPADE: [0.2, 0.05, 1.1] — D-handle at [0,0,0], wood shaft, pointed blade
// -----------------------------------------------------------------------------
function spade(k, p, ctx) {
  const { seg, worn, woodMat, steelMat, edgeMat, gripMat } = ctx;
  // Crossbar runs along X at [0,0,0]; palm pushes forward toward +Z
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 0, 1]);
  k.grip('grip_l', [0, 0, 0.44], [0, 0, 1], [-1, 0, 0]);

  const dArmMat = worn ? 'gun_black' : k.pick(['plastic_red', 'plastic_black', 'wood_stock'], 'spade D-handle');
  const dSeg = k.lod === 2 ? 4 : Math.min(seg, 8);

  // D-handle crossbar centered at [0, 0, 0]
  k.limb([-0.056, 0, 0], [0.056, 0, 0], 0.0145, woodMat, { lod: 2, seg: dSeg, caps: k.lod < 2 });

  // Left & right D-handle arms connecting crossbar to shaft yoke at z = 0.115
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.055, 0, -0.002], [sx * 0.054, 0, 0.068], 0.0085, dArmMat, { lod: 2, seg: dSeg, caps: false });
    k.limb([sx * 0.054, 0, 0.068], [sx * 0.016, 0, 0.115], 0.0085, dArmMat, { lod: 2, seg: dSeg, caps: false });
  }

  // Shaft yoke collar + wooden shaft (0.11 .. 0.78)
  k.limb([0, 0, 0.105], [0, 0, 0.145], 0.020, dArmMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.018 });
  k.limb([0, 0, 0.115], [0, 0, 0.78], 0.016, woodMat, { lod: 2, seg, caps: k.lod < 2 });

  // Tapered steel socket & spine frog (0.72 .. 0.87)
  k.limb([0, 0, 0.72], [0, 0.002, 0.87], 0.0185, steelMat, { lod: 2, seg, rEnd: 0.011, caps: k.lod < 2 });

  // Pointed digging spade blade (z = 0.835 .. 1.084, width 0.20 m): abutting body + sharpened nose
  k.poly(
    [
      [-0.100, 0.835],
      [0.100, 0.835],
      [0.094, 1.005],
      [-0.094, 1.005],
    ],
    -0.005,
    0.006,
    steelMat,
    { lod: 2 },
  );
  k.poly(
    [
      [-0.094, 1.005],
      [0.094, 1.005],
      [0, 1.084],
    ],
    -0.005,
    0.005,
    edgeMat,
    { lod: 2 },
  );

  // Mid & near detail: dished blade cheeks, turned boot steps, frog ridge, worn blade tip
  if (k.lod <= 1) {
    // Turned top foot-step treads along blade shoulders (+Y flange)
    for (const sx of [-1, 1]) {
      k.box([sx * 0.058, 0.001, 0.843], [0.076, 0.025, 0.016], steelMat, { lod: 1, skip: ['-y'] });
    }
    // Raised central spine frog + socket collar
    k.limb([0, 0.005, 0.835], [0, 0.002, 0.955], 0.013, steelMat, { lod: 1, seg: 6, rEnd: 0.004 });
    k.limb([0, 0, 0.718], [0, 0, 0.735], 0.020, 'gun_black', { lod: 1, seg: 8 });
  }

  addShaftDress(k, [0.44], 0.016, ctx);

  if (k.lod === 0) {
    // D-handle grip sleeve & end-cap rivets
    k.limb([-0.044, 0, 0], [0.044, 0, 0], 0.016, gripMat, { lod: 0, seg: 10 });
    k.limb([-0.064, 0, 0], [0.064, 0, 0], 0.0035, 'chrome', { lod: 0, seg: 6 });
    k.limb([-0.019, 0, 0.76], [0.019, 0, 0.76], 0.0025, 'chrome', { lod: 0, seg: 6 });
    // Shallow dished side bevel cheeks
    for (const sx of [-1, 1]) {
      k.box([sx * 0.092, 0.001, 0.915], [0.012, 0.005, 0.13], steelMat, { lod: 0 });
    }
    if (worn) {
      k.poly(
        [
          [-0.055, 0.875],
          [0.045, 0.875],
          [0.035, 0.965],
          [-0.045, 0.965],
        ],
        0.001,
        0.0025,
        'rust',
        { lod: 0 },
      );
    }
  }

  k.point('tip', [0, 0, 1.084], [0, 0, 1]);
  k.point('strike', [0, 0.015, 0.96], [0, 1, 0]);
  k.grip('grip_carry', [0, 0, 0.46], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.46], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.46], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 4. KNIFE POLE: [0.04, 0.05, 2.0] — lashed pole spear with fixed blade at +Z
// -----------------------------------------------------------------------------
function knife_pole(k, p, ctx) {
  const { seg, worn, woodMat, steelMat, edgeMat, lashMat, knifeHandleMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.56], [0, 0, 1], [-1, 0, 0]);

  // Long 1.82 m broomstick/pole (-0.18 .. 1.64)
  k.limb([0, 0, -0.18], [0, 0, 1.64], 0.0145, woodMat, { lod: 2, seg });

  // Heavy cord / tape lashing binding the knife handle onto the pole tip (1.49 .. 1.645)
  k.limb([0, 0.004, 1.49], [0, 0.004, 1.645], 0.020, lashMat, { lod: 2, seg: Math.min(seg, 8) });

  // Knife hilt bolster/guard seated on top of pole end (z = 1.645 .. 1.66)
  k.box([0, -0.004, 1.652], [0.024, 0.032, 0.012], steelMat, { lod: 2 });

  // Fixed spear-point knife blade along +Z (z = 1.656 .. 1.820) with cutting edge at +Y
  k.profile(
    [0, 0, 0],
    [
      [1.656, -0.005],
      [1.775, -0.005],
      [1.820, 0.008],
      [1.765, 0.022],
      [1.656, 0.022],
    ],
    0.0045,
    edgeMat,
    { lod: 2, rotY: -90 },
  );

  // Mid & near detail: tucked knife handle butt peeking behind lashing, individual cord coils, tape collar
  if (k.lod <= 1) {
    k.limb([0, 0.014, 1.475], [0, 0.014, 1.648], 0.010, knifeHandleMat, { lod: 1, seg: 8 });
    k.limb([0, 0, -0.185], [0, 0, -0.165], 0.016, 'rubber', { lod: 1, seg: Math.min(seg, 8) });
  }
  addShaftDress(k, [0, 0.56], 0.0145, ctx);

  if (k.lod === 0) {
    // Individual criss-cross lashing wraps along the splice (contrasting cord ribs)
    const ribMat = lashMat === 'rope' ? 'canvas' : 'rubber';
    for (let i = 0; i < 8; i++) {
      const zz = 1.498 + i * 0.0185;
      k.limb([0, 0.004, zz], [0, 0.004, zz + 0.010], 0.0218, i % 2 === 0 ? lashMat : ribMat, { lod: 0, seg: 8 });
    }
    // Honed upper cutting-edge bevel & spine fuller
    k.profile(
      [0, 0, 0],
      [
        [1.662, 0.016],
        [1.765, 0.016],
        [1.819, 0.008],
        [1.765, 0.022],
        [1.662, 0.022],
      ],
      0.003,
      'blade',
      { lod: 0, rotY: -90 },
    );
    if (worn) {
      k.profile(
        [0, 0, 0],
        [
          [1.685, -0.002],
          [1.745, -0.002],
          [1.740, 0.009],
          [1.688, 0.009],
        ],
        0.0052,
        'rust',
        { lod: 0, rotY: -90 },
      );
    }
  }

  k.point('tip', [0, 0.008, 1.820], [0, 0, 1]);
  k.point('strike', [0, 0.022, 1.735], [0, 1, 0]);
  k.grip('grip_carry', [0, 0, 0.64], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.64], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.64], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 5. CATCH POLE: [0.16, 0.16, 1.6] — aluminum snare pole + sliding cable loop
// -----------------------------------------------------------------------------
function catch_pole(k, p, ctx) {
  const { seg, worn, catchTubeMat, catchCollarMat, gripMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.52], [0, 0, 1], [-1, 0, 0]);

  // Main anodized aluminum tube (-0.11 .. 1.29)
  k.limb([0, 0, -0.11], [0, 0, 1.29], 0.0155, catchTubeMat, { lod: 2, seg, caps: k.lod < 2 });

  // Front protective bite-guard funnel collar (1.26 .. 1.325)
  k.limb([0, 0, 1.26], [0, 0, 1.325], 0.018, catchCollarMat, { lod: 2, seg: Math.min(seg, 10), rEnd: 0.026, caps: k.lod < 2 });

  // Sliding snare loop + rear T-pull release handle (teardrop loop cinches into funnel; rod stays seated inside pole)
  k.joint('loop', { pivot: [0, 0, 1.325], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.075, rest: 0 }, () => {
    const loopSeg = k.lod === 2 ? 4 : 6;
    const pts = [
      [0, -0.008, 1.318],
      [0.068, -0.076, 1.365],
      [0.080, 0.005, 1.425],
      [0.042, 0.078, 1.460],
      [-0.042, 0.078, 1.460],
      [-0.080, 0.005, 1.425],
      [-0.068, -0.076, 1.365],
    ];
    for (let i = 0; i < pts.length; i++) {
      k.limb(pts[i], pts[(i + 1) % pts.length], 0.0032, worn ? 'metal_dark' : 'chrome', {
        lod: 2,
        seg: loopSeg,
        caps: false,
      });
    }
    // Rear T-pull handle & long control rod (-0.140 .. -0.010) so it remains inside the tube at max extension
    k.limb([0, 0, -0.140], [0, 0, -0.010], 0.005, 'metal', { lod: 1, seg: 6 });
    k.limb([-0.044, 0, -0.140], [0.044, 0, -0.140], 0.010, catchCollarMat, { lod: 1, seg: Math.min(seg, 8) });
  });

  // Mid & near details: foam grip sleeves, lock release collar, rubber funnel bumper, cable ferrule
  addShaftDress(k, [0, 0.52], 0.0155, { ...ctx, woodMat: catchTubeMat });
  if (k.lod <= 1) {
    k.limb([0, 0, -0.115], [0, 0, -0.095], 0.0185, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
    k.limb([0, 0, 0.08], [0, 0, 0.115], 0.019, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
  }
  if (k.lod === 0) {
    // Spring lock release thumb button + protective vinyl sleeve on upper half of snare loop
    k.box([0, 0.017, 0.098], [0.010, 0.009, 0.016], 'chrome', { lod: 0 });
    k.limb([0, 0, 1.320], [0, 0, 1.326], 0.016, 'gun_black', { lod: 0, seg: 10 });
    k.limb([0, 0.075, 1.448], [0, 0.075, 1.462], 0.0046, 'plastic_black', { lod: 0, seg: 6 });
    if (worn) {
      k.limb([0, -0.002, 0.88], [0, -0.002, 0.96], 0.0162, 'soot', { lod: 0, seg: 8 });
    }
  }

  k.point('tip', [0, 0, 1.460], [0, 0, 1]);
  k.point('strike', [0, 0.026, 1.320], [0, 1, 0]);
  k.grip('grip_carry', [0, 0, 0.56], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.56], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.56], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 6. BROOM: [0.32, 0.12, 1.4] — 1.4 m push-broom with angled wide head & bristles
// -----------------------------------------------------------------------------
function broom(k, p, ctx) {
  const { seg, worn, woodMat, broomHeadMat, bristleMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.48], [0, 0, 1], [-1, 0, 0]);

  // Wooden handle (-0.10 .. 1.24)
  k.limb([0, 0, -0.10], [0, 0, 1.24], 0.014, woodMat, { lod: 2, seg });

  // Angled socket mount on top of the wide wooden broom head block
  k.limb([0, 0, 1.20], [0, 0.024, 1.255], 0.018, worn ? 'metal_dark' : 'plastic_black', { lod: 2, seg: Math.min(seg, 8) });

  // Wide hardwood push-broom block (0.30 m across X, sits y = +0.004 .. +0.032)
  k.box([0, 0.004, 1.255], [0.296, 0.028, 0.064], broomHeadMat, { lod: 2 });

  // Splayed bristle block underneath (y = -0.086 .. +0.004, splayed to 0.32 m across X)
  k.frustum([0, -0.086, 1.260], [0.320, 0.090, 0.084], [0.292, 0.062], bristleMat, { lod: 2 });

  // Mid & near details: handle brace, grip cap, bristle tuft rows & worn splayed tufts
  if (k.lod <= 1) {
    k.limb([0, 0, -0.105], [0, 0, -0.085], 0.0165, 'plastic_black', { lod: 1, seg: Math.min(seg, 8) });
    // Metal angled support brace from pole to broom shoulders
    for (const sx of [-1, 1]) {
      k.limb([0, 0, 1.09], [sx * 0.095, 0.030, 1.255], 0.004, 'metal', { lod: 1, seg: 6 });
    }
  }
  addShaftDress(k, [0, 0.48], 0.014, ctx);

  if (k.lod === 0) {
    // Raised bristle tuft bands along bottom & front edge (non-coplanar, distinct tufts)
    for (let i = 0; i < 7; i++) {
      const tx = -0.126 + i * 0.042;
      const h = worn ? 0.072 + ((i * 3) % 3) * 0.007 : 0.086;
      const slant = worn ? ((i % 2 ? 1 : -1) * 0.008) : 0;
      k.limb([tx, -0.002, 1.288], [tx + slant, -h, 1.300], 0.0095, bristleMat, { lod: 0, seg: 6 });
      k.limb([tx, -0.002, 1.230], [tx - slant * 0.5, -h, 1.220], 0.0095, bristleMat, { lod: 0, seg: 6 });
    }
    // Soft rubber bumper strip along the back/top of the broom block (>= 9 mm proud, no z-fighting)
    k.box([0, 0.032, 1.255], [0.24, 0.010, 0.044], 'rubber', { lod: 0, skip: ['-y'] });
    if (worn) {
      k.box([0.04, -0.088, 1.260], [0.10, 0.008, 0.052], 'soot', { lod: 0, skip: ['+y'] });
    }
  }

  k.point('tip', [0, -0.04, 1.302], [0, 0, 1]);
  k.point('strike', [0, 0.039, 1.255], [0, 1, 0]);
  k.grip('grip_carry', [0, 0, 0.52], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.52], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.52], [0, 0, 1], { up: [-1, 0, 0] });
}
