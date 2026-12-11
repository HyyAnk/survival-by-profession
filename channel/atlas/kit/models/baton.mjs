// Weapon family (kit v2, docs/item-models.md): baton / stick / staff family.
// Frame: held item — origin = grip_r at [0, 0, 0], shaft along +Z, +Y up.
export const meta = {
  id: 'baton',
  kit: 2,
  group: 'weapon',
  title: 'Baton / stick / staff family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['police', 'riot', 'walking_stick', 'staff', 'pipe_staff'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'police', state: 'new', seed: 1 },
  anchors: ['grip_r', 'tip', 'strike'],
  samples: [
    { name: 'police baton (new)', variant: 'police', state: 'new', seed: 1 },
    { name: 'riot baton (new)', variant: 'riot', state: 'new', seed: 2 },
    { name: 'walking stick (new)', variant: 'walking_stick', state: 'new', seed: 3 },
    { name: 'wood staff (worn)', variant: 'staff', state: 'worn', seed: 4 },
    { name: 'pipe staff (new)', variant: 'pipe_staff', state: 'new', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  // Keep seeded picks identical across new/worn for the same seed, then degrade materials when worn.
  const basePolice = k.pick(['gun_black', 'wood_stock', 'plastic_black'], 'police body');
  const policeBody = worn ? (basePolice === 'wood_stock' ? 'trunk_dk' : 'metal_dark') : basePolice;
  const policeScuff = basePolice === 'wood_stock' ? 'wood_light' : 'metal';
  const policeCollar = worn ? 'metal_dark' : k.pick(['gun_metal', 'brass', 'chrome'], 'police collar');
  const lanyardMat = k.pick(['leather', 'rope'], 'lanyard');

  const baseRiot = k.pick(['plastic_black', 'gun_black'], 'riot body');
  const riotBody = worn ? 'metal_dark' : baseRiot;
  const riotGuard = worn ? 'metal_dark' : 'gun_metal';

  const baseCane = k.pick(['wood_stock', 'wood_light', 'trunk'], 'cane wood');
  const caneWood = worn ? 'trunk_dk' : baseCane;
  const caneCollar = worn ? 'metal_dark' : 'brass';

  const baseStaff = k.pick(['wood_light', 'wood_stock', 'trunk'], 'staff wood');
  const staffWood = worn ? 'trunk_dk' : baseStaff;
  const staffWrap = k.pick(['leather', 'rope', 'canvas'], 'staff wrap');
  const staffCollar = worn ? 'metal_dark' : k.pick(['brass', 'gun_metal', 'leather'], 'staff collar');

  const basePipe = k.pick(['metal', 'gun_metal', 'metal_dark', 'chrome'], 'pipe body');
  const pipeBody = worn ? 'metal_dark' : basePipe;
  const pipeCoupler = worn ? 'rust' : 'gun_metal';
  const pipeWrap = k.pick(['rubber', 'plastic_black', 'plastic_red', 'canvas'], 'pipe wrap');

  const ctx = {
    seg,
    worn,
    policeBody,
    policeScuff,
    policeCollar,
    lanyardMat,
    riotBody,
    riotGuard,
    caneWood,
    caneCollar,
    staffWood,
    staffWrap,
    staffCollar,
    pipeBody,
    pipeCoupler,
    pipeWrap,
  };

  ({ police, riot, walking_stick, staff, pipe_staff })[p.variant]?.(k, p, ctx);
}

// 1. Police baton: 0.60 m straight truncheon with ribbed rubber grip, guard collar, wrist lanyard, tapered shaft
function police(k, p, { seg, worn, policeBody, policeScuff, policeCollar, lanyardMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0, 0.515], [0, 0, 1]);
  k.point('strike', [0, 0.0165, 0.38], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });

  // Primary silhouette (lod: 2): rubber grip, tapered shaft, rounded tip cone (-0.085 to +0.515 = 0.60 m)
  k.limb([0, 0, -0.085], [0, 0, 0.085], 0.0155, 'rubber', { lod: 2, seg });
  k.limb([0, 0, 0.085], [0, 0, 0.495], 0.014, policeBody, { lod: 2, seg, rEnd: 0.0165 });
  k.limb([0, 0, 0.495], [0, 0, 0.515], 0.0165, policeBody, { lod: 2, seg, rEnd: 0.0085 });

  // Guard collar and pommel ring (lod: 1)
  k.limb([0, 0, 0.082], [0, 0, 0.098], 0.0175, policeCollar, { lod: 1, seg });
  k.limb([0, 0, -0.085], [0, 0, -0.072], 0.0172, policeCollar, { lod: 1, seg, rEnd: 0.0158 });

  // Close-up detail (lod: 0): grip ribs, tip dome, pommel cap, short wrist lanyard loop
  if (k.lod === 0) {
    for (const z of [-0.056, -0.032, -0.008, 0.016, 0.04, 0.062]) {
      k.limb([0, 0, z], [0, 0, z + 0.010], 0.0168, 'rubber', { lod: 0, seg: 10 });
    }
    k.ball([0, 0, 0.508], 0.0088, policeBody, { lod: 0, squash: [1, 1, 0.8] });
    k.ball([0, 0, -0.084], 0.0135, 'rubber', { lod: 0, squash: [1, 1, 0.55] });

    // Swivel eyelet + compact lanyard loop hanging subtly below pommel
    k.limb([0, 0, -0.087], [0, 0, -0.095], 0.004, policeCollar, { lod: 0, seg: 6 });
    k.limb([0, 0, -0.094], [0, -0.016, -0.108], 0.0028, lanyardMat, { lod: 0, seg: 6, caps: false });
    k.limb([0, -0.016, -0.108], [0, -0.004, -0.094], 0.0028, lanyardMat, { lod: 0, seg: 6 });

    if (worn) {
      k.limb([0, 0.001, 0.24], [0, 0.001, 0.285], 0.0155, policeScuff, { lod: 0, seg: 8 });
      k.limb([0, -0.001, 0.40], [0, -0.001, 0.445], 0.0166, policeScuff, { lod: 0, seg: 8 });
    }
  }
}

// 2. Riot baton: 0.70 m heavy polycarbonate/rubber-sleeved baton with flared hand-guard flange & blunt cap
function riot(k, p, { seg, worn, riotBody, riotGuard }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0, 0.605], [0, 0, 1]);
  k.point('strike', [0, 0.019, 0.44], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });

  // Primary silhouette (lod: 2): heavy pommel, grip sleeve, wide flared guard flange, thick shaft, blunt rubber tip
  k.limb([0, 0, -0.095], [0, 0, -0.068], 0.0205, riotGuard, { lod: 2, seg, rEnd: 0.0175 });
  k.limb([0, 0, -0.068], [0, 0, 0.090], 0.0175, 'rubber', { lod: 2, seg, rEnd: 0.0185 });
  k.limb([0, 0, 0.090], [0, 0, 0.122], 0.0245, riotGuard, { lod: 2, seg, rEnd: 0.0215 });
  k.limb([0, 0, 0.122], [0, 0, 0.560], 0.0185, riotBody, { lod: 2, seg });
  k.limb([0, 0, 0.560], [0, 0, 0.605], 0.0195, 'rubber', { lod: 2, seg, rEnd: 0.015 });

  // Heavy shock-sleeve bands along shaft (lod: 1)
  k.limb([0, 0, 0.175], [0, 0, 0.215], 0.0196, 'rubber', { lod: 1, seg });
  k.limb([0, 0, 0.505], [0, 0, 0.545], 0.0196, 'rubber', { lod: 1, seg });

  if (k.lod === 0) {
    // Knurled rubber grip ribs
    for (const z of [-0.052, -0.028, -0.004, 0.020, 0.044, 0.068]) {
      k.limb([0, 0, z], [0, 0, z + 0.011], 0.0193, 'rubber', { lod: 0, seg: 10 });
    }
    // Chamfered guard collar shoulders & pommel/tip domes
    k.box([0, -0.023, 0.106], [0.046, 0.046, 0.014], riotGuard, { lod: 0, solid: false });
    k.ball([0, 0, -0.094], 0.015, 'rubber', { lod: 0, squash: [1, 1, 0.55] });
    k.ball([0, 0, 0.598], 0.0152, 'rubber', { lod: 0, squash: [1, 1, 0.65] });

    if (worn) {
      k.limb([0, 0.001, 0.27], [0, 0.001, 0.32], 0.0189, 'metal', { lod: 0, seg: 8 });
      k.limb([0, -0.001, 0.42], [0, -0.001, 0.47], 0.0189, 'gun_metal', { lod: 0, seg: 8 });
    }
  }
}

// 3. Walking stick: 0.92 m wooden cane with smooth curved crook handle around grip_r, brass collar, rubber ferrule tip
function walking_stick(k, p, { seg, worn, caneWood, caneCollar }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_carry', [0, 0.098, -0.015], [0, 0, 1], [0, -1, 0]);
  k.point('tip', [0, 0, 0.842], [0, 0, 1]);
  k.point('strike', [0, 0.012, 0.65], [0, 1, 0]);
  k.point('mount_belt', [0, 0.06, 0.06], [0, 0, 1], { up: [1, 0, 0] });

  // Smooth 6-segment semicircular J-crook rising in +Y and curving back in -Z from z = -0.024
  const crookPts = [
    [0, 0.0, -0.024],
    [0, 0.016, -0.060],
    [0, 0.042, -0.076],
    [0, 0.072, -0.070],
    [0, 0.096, -0.044],
    [0, 0.104, -0.010],
    [0, 0.092, 0.022],
  ];
  const crookR = [0.013, 0.013, 0.013, 0.013, 0.0128, 0.0124, 0.0114];

  // Crook segments (lod: 2, caps: false so LOD2 stays <= 80 tris; ball joints seal bends at LOD0/1)
  for (let i = 0; i < crookPts.length - 1; i++) {
    k.limb(crookPts[i], crookPts[i + 1], crookR[i], caneWood, {
      lod: 2,
      seg,
      rEnd: crookR[i + 1],
      caps: false,
    });
  }

  // Straight handle neck & tapered wooden shaft (lod: 2)
  k.limb([0, 0, -0.024], [0, 0, 0.060], 0.013, caneWood, { lod: 2, seg, caps: false });
  k.limb([0, 0, 0.060], [0, 0, 0.805], 0.013, caneWood, { lod: 2, seg, rEnd: 0.010, caps: false });

  // Rubber ferrule at +Z tip (lod: 2)
  k.limb([0, 0, 0.805], [0, 0, 0.842], 0.0115, 'rubber', { lod: 2, seg, rEnd: 0.013, caps: true });

  // Brass collar below grip + smooth crook joint spheres (lod: 1)
  k.limb([0, 0, 0.056], [0, 0, 0.082], 0.0148, caneCollar, { lod: 1, seg });
  const ballDetail = k.lod === 0 ? 1 : 0;
  for (let i = 0; i < crookPts.length; i++) {
    k.ball(crookPts[i], crookR[i], caneWood, { lod: 1, detail: ballDetail });
  }

  if (k.lod === 0) {
    // Brass collar trim rings & ferrule tread rings
    k.limb([0, 0, 0.054], [0, 0, 0.060], 0.0154, caneCollar, { lod: 0, seg: 12 });
    k.limb([0, 0, 0.078], [0, 0, 0.084], 0.0152, caneCollar, { lod: 0, seg: 12 });
    k.limb([0, 0, 0.812], [0, 0, 0.818], 0.0124, 'rubber', { lod: 0, seg: 10 });
    k.limb([0, 0, 0.834], [0, 0, 0.842], 0.0136, 'rubber', { lod: 0, seg: 10 });

    if (worn) {
      k.limb([0, 0, 0.35], [0, 0, 0.39], 0.0124, 'wood_light', { lod: 0, seg: 8 });
      k.limb([0, 0, 0.72], [0, 0, 0.76], 0.0112, 'wood_light', { lod: 0, seg: 8 });
    }
  }
}

// 4. Wood staff: 1.70 m straight quarterstaff held with two hands, chamfered ends, leather/cord grip wraps
function staff(k, p, { seg, worn, staffWood, staffWrap, staffCollar }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.44], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, 0.46], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0, 1.35], [0, 0, 1]);
  k.point('strike', [0, 0.016, 1.05], [0, 1, 0]);
  k.point('mount_back', [0, 0, 0.46], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.46], [0, 0, 1], { up: [-1, 0, 0] });

  // Primary silhouette (lod: 2): gently swelled pole + chamfered ends (-0.35 to +1.35 = 1.70 m)
  k.limb([0, 0, -0.350], [0, 0, -0.322], 0.010, staffWood, { lod: 2, seg, rEnd: 0.015 });
  k.limb([0, 0, -0.322], [0, 0, 0.500], 0.015, staffWood, { lod: 2, seg, rEnd: 0.0165 });
  k.limb([0, 0, 0.500], [0, 0, 1.322], 0.0165, staffWood, { lod: 2, seg, rEnd: 0.0145 });
  k.limb([0, 0, 1.322], [0, 0, 1.350], 0.0145, staffWood, { lod: 2, seg, rEnd: 0.010 });

  // Two-hand grip wrap sleeves (lod: 1)
  k.limb([0, 0, -0.075], [0, 0, 0.075], 0.0164, staffWrap, { lod: 1, seg });
  k.limb([0, 0, 0.365], [0, 0, 0.515], 0.0172, staffWrap, { lod: 1, seg });

  if (k.lod === 0) {
    // Cord/leather binding ribs on both grips
    for (let i = 0; i < 6; i++) {
      const zR = -0.065 + i * 0.024;
      k.limb([0, 0, zR], [0, 0, zR + 0.011], 0.0173, staffWrap, { lod: 0, seg: 10 });
      const zL = 0.375 + i * 0.024;
      k.limb([0, 0, zL], [0, 0, zL + 0.011], 0.0180, staffWrap, { lod: 0, seg: 10 });
    }
    // Wood grain / binding collars & rounded chamfer caps
    for (const z of [-0.26, -0.09, 0.085, 0.35, 0.525, 1.24]) {
      k.limb([0, 0, z], [0, 0, z + 0.014], 0.0168, staffCollar, { lod: 0, seg: 10 });
    }
    k.ball([0, 0, -0.346], 0.0102, staffWood, { lod: 0, squash: [1, 1, 0.7] });
    k.ball([0, 0, 1.346], 0.0102, staffWood, { lod: 0, squash: [1, 1, 0.7] });

    if (worn) {
      k.limb([0, 0.001, 0.78], [0, 0.001, 0.84], 0.0162, 'wood_light', { lod: 0, seg: 8 });
      k.limb([0, -0.001, 1.10], [0, -0.001, 1.16], 0.0154, 'metal_dark', { lod: 0, seg: 8 });
    }
  }
}

// 5. Pipe staff: 1.60 m metal conduit pole with flanged end caps, central pipe coupler, wrapped tape grip zones
function pipe_staff(k, p, { seg, worn, pipeBody, pipeCoupler, pipeWrap }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.42], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, 0.44], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0, 1.28], [0, 0, 1]);
  k.point('strike', [0, 0.015, 0.98], [0, 1, 0]);
  k.point('mount_back', [0, 0, 0.44], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.44], [0, 0, 1], { up: [-1, 0, 0] });

  // Primary silhouette (lod: 2): straight conduit tube + flanged pipe end caps (-0.32 to +1.28 = 1.60 m)
  k.limb([0, 0, -0.320], [0, 0, -0.285], 0.015, pipeCoupler, { lod: 2, seg });
  k.limb([0, 0, -0.285], [0, 0, 1.245], 0.0125, pipeBody, { lod: 2, seg });
  k.limb([0, 0, 1.245], [0, 0, 1.280], 0.015, pipeCoupler, { lod: 2, seg });

  // Central conduit coupler + wrapped grip sleeves (lod: 1)
  k.limb([0, 0, 0.590], [0, 0, 0.650], 0.015, pipeCoupler, { lod: 1, seg });
  k.limb([0, 0, -0.070], [0, 0, 0.070], 0.0138, pipeWrap, { lod: 1, seg });
  k.limb([0, 0, 0.350], [0, 0, 0.490], 0.0138, pipeWrap, { lod: 1, seg });

  if (k.lod === 0) {
    // Hex locknuts at coupler & end flanges
    k.limb([0, 0, 0.582], [0, 0, 0.594], 0.0154, pipeCoupler, { lod: 0, seg: 6 });
    k.limb([0, 0, 0.646], [0, 0, 0.658], 0.0154, pipeCoupler, { lod: 0, seg: 6 });
    k.limb([0, 0, -0.322], [0, 0, -0.315], 0.0115, 'metal_dark', { lod: 0, seg: 8 });
    k.limb([0, 0, 1.275], [0, 0, 1.282], 0.0115, 'metal_dark', { lod: 0, seg: 8 });

    // Wrapped tape ridges at both grips
    for (let i = 0; i < 5; i++) {
      const zR = -0.056 + i * 0.025;
      k.limb([0, 0, zR], [0, 0, zR + 0.012], 0.0145, pipeWrap, { lod: 0, seg: 10 });
      const zL = 0.364 + i * 0.025;
      k.limb([0, 0, zL], [0, 0, zL + 0.012], 0.0145, pipeWrap, { lod: 0, seg: 10 });
    }

    if (worn) {
      k.limb([0, 0, 0.18], [0, 0, 0.24], 0.0128, 'metal_dark', { lod: 0, seg: 8 });
      k.limb([0, 0, 0.88], [0, 0, 0.95], 0.0128, 'rust', { lod: 0, seg: 8 });
      k.limb([0, 0, 1.12], [0, 0, 1.16], 0.0128, 'metal', { lod: 0, seg: 8 });
    }
  }
}
