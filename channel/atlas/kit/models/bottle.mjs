// Held container family (kit v2, docs/item-models.md): bottles — PET water, 5L camp jug, glass bottle, steel canteen, oil jug.
// Frame: held item — origin = grip_r, +Y = up / bottle mouth, spout looks [0, 1, 0].
export const meta = {
  id: 'bottle',
  kit: 2,
  group: 'item',
  title: 'Bottles',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['water', 'big_water', 'glass', 'steel', 'oil'] },
    state: { list: ['closed', 'open', 'empty'] },
    level: { min: 0, max: 1, step: 0.25 },
  },
  defaults: { variant: 'water', state: 'closed', level: 0.75, seed: 1 },
  anchors: ['grip_r', 'spout'],
  samples: [
    { name: 'water, closed', variant: 'water', state: 'closed', level: 0.75, seed: 1 },
    { name: 'big water jug', variant: 'big_water', state: 'closed', level: 0.75, seed: 2 },
    { name: 'glass wine bottle', variant: 'glass', state: 'closed', level: 0.75, seed: 3 },
    { name: 'steel canteen', variant: 'steel', state: 'closed', level: 0.75, seed: 4 },
    { name: 'oil bottle, open', variant: 'oil', state: 'open', level: 0.5, seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: parts extend below y = 0, keep every bottom face closed

  const seg = [14, 8, 4][k.lod];
  const open = p.state === 'open';
  const empty = p.state === 'empty' || p.level <= 0.02;
  const level = empty ? 0 : Math.max(0, Math.min(1, p.level ?? 0.75));
  const capRest = open ? 0.045 : 0;

  // Seeded dress picks (always executed outside LOD branches)
  const petCap = k.pick(['plastic_blue', 'plastic_white'], 'pet_cap');
  const petLabel = k.pick(['plastic_blue', 'plastic_green', 'plastic_red', 'plastic_white'], 'pet_label');
  const jugCap = k.pick(['plastic_blue', 'plastic_red'], 'jug_cap');
  const glassTint = k.pick(['glass_bottle', 'glass_clear'], 'glass_tint');
  const wineLabel = k.pick(['paper', 'tan', 'plastic_white'], 'wine_label');
  const wineFoil = k.pick(['car_8', 'brass', 'plastic_black'], 'wine_foil');
  const steelCol = k.pick(['metal', 'olive', 'gun_metal', 'plastic_blue', 'car_4'], 'steel_body');
  const oilBody = k.pick(['plastic_yellow', 'plastic_black', 'plastic_blue', 'plastic_red'], 'oil_body');
  const oilCap = k.pick(['plastic_red', 'plastic_yellow', 'plastic_black'], 'oil_cap');

  const ctx = {
    seg, open, empty, level, capRest,
    petCap, petLabel, jugCap, glassTint, wineLabel, wineFoil, steelCol, oilBody, oilCap,
  };
  ({ water, big_water: bigWater, glass, steel, oil })[p.variant]?.(k, p, ctx);
}

// Helper: draw liquid column + crisp meniscus ring inside a round bottle
function drawRoundLiquid(k, seg, cx, cz, lBot, ySh0, ySh1, lTopMax, rBody, rNeck, level, mat) {
  const lTop = lBot + level * (lTopMax - lBot);
  const bodyTop = Math.min(lTop, ySh0);
  if (bodyTop > lBot + 0.003) {
    k.limb([cx, lBot, cz], [cx, bodyTop, cz], rBody, mat, { lod: 1, seg });
  }
  let rTop = rBody;
  if (lTop > ySh0 + 0.003) {
    const t = Math.min(1, (lTop - ySh0) / (ySh1 - ySh0));
    rTop = rBody + t * (rNeck - rBody);
    k.limb([cx, ySh0, cz], [cx, lTop, cz], rBody, mat, { lod: 1, seg, rEnd: rTop });
  }
  // Meniscus rim helps the liquid surface read clearly through clear glass/plastic
  if (lTop > lBot + 0.008) {
    k.limb([cx, lTop - 0.004, cz], [cx, lTop, cz], rTop, mat, { lod: 1, seg });
  }
}

// Clear PET water bottle: 0.07 x 0.24 x 0.07, ribbed waist, solid colour label band, screw cap
function water(k, p, c) {
  const { seg, empty, level, capRest, petCap, petLabel } = c;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const yBot = -0.105, yWaist = 0.055, yNeck0 = 0.098, yMouth = 0.118;
  // Main silhouette (LOD2 = 40 tris)
  k.limb([0, yBot, 0], [0, yWaist, 0], 0.035, 'glass_clear', { lod: 2, seg });
  k.limb([0, yWaist, 0], [0, yNeck0, 0], 0.035, 'glass_clear', { lod: 2, seg, rEnd: 0.014, caps: false });
  k.limb([0, yNeck0, 0], [0, yMouth, 0], 0.014, 'glass_clear', { lod: 2, seg, caps: false });

  // Solid colour label band positioned low enough that 75% water level shows clearly above it
  k.limb([0, -0.036, 0], [0, 0.008, 0], 0.0372, petLabel, { lod: 1, seg, caps: false });

  // Molded structural ribs, heel & neck collar (near only)
  for (const yr of [-0.088, -0.068, 0.022, 0.044]) {
    k.limb([0, yr, 0], [0, yr + 0.005, 0], 0.0365, 'glass_clear', { lod: 0, seg, caps: false });
  }
  k.limb([0, 0.104, 0], [0, 0.109, 0], 0.0175, petCap, { lod: 0, seg }); // tamper ring

  if (!empty) {
    drawRoundLiquid(k, seg, 0, 0, yBot + 0.006, yWaist, yNeck0, 0.088, 0.031, 0.012, level, 'liquid_water');
  }

  k.point('spout', [0, yMouth + 0.001, 0], [0, 1, 0]);
  k.joint('cap', { pivot: [0, yMouth, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.06, rest: capRest }, () => {
    k.limb([0, yMouth - 0.002, 0], [0, yMouth + 0.017, 0], 0.0165, petCap, { lod: 2, seg });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, rx = 0.017 * Math.sin(a), rz = 0.017 * Math.cos(a);
      k.limb([rx, yMouth, rz], [rx, yMouth + 0.015, rz], 0.0025, petCap, { lod: 0, seg: 4 });
    }
  });
}

// Large 5L dispenser/camp water jug: 0.16 x 0.34 x 0.16, molded rear carry handle
function bigWater(k, p, c) {
  const { seg, empty, level, capRest, jugCap } = c;
  // Grip on the rear molded carry handle; jug body sits forward (+Z) so pouring tips toward +Z
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);

  const cz = 0.072, r = 0.078;
  const yBot = -0.155, yWaist = 0.045, yNeck0 = 0.125, yMouth = 0.158;
  // Main jug body (LOD2: body 12 + shoulder 8 + neck 8 + handle 16 + cap 12 = 56 tris)
  k.limb([0, yBot, cz], [0, yWaist, cz], r, 'glass_clear', { lod: 2, seg });
  k.limb([0, yWaist, cz], [0, yNeck0, cz], r, 'glass_clear', { lod: 2, seg, rEnd: 0.025, caps: false });
  k.limb([0, yNeck0, cz], [0, yMouth, cz], 0.025, 'glass_clear', { lod: 2, seg, caps: false });

  // Molded carry handle bridging from shoulder (-Z) down to waist (-Z) with clear hand gap
  k.limb([0, 0.080, cz - 0.042], [0, 0.045, -0.002], 0.012, 'glass_clear', { lod: 2, seg: Math.min(seg, 8), caps: false });
  k.limb([0, 0.045, -0.002], [0, -0.045, -0.002], 0.013, 'glass_clear', { lod: 2, seg: Math.min(seg, 8), caps: true });
  k.limb([0, -0.045, -0.002], [0, -0.072, cz - 0.068], 0.012, 'glass_clear', { lod: 1, seg: Math.min(seg, 8), caps: false });

  // Solid label band + structural belly ribs
  k.limb([0, -0.090, cz], [0, -0.036, cz], r + 0.002, 'plastic_blue', { lod: 1, seg, caps: false });
  for (const yr of [-0.132, -0.112, 0.005, 0.032]) {
    k.limb([0, yr, cz], [0, yr + 0.007, cz], r + 0.0025, 'glass_clear', { lod: 0, seg, caps: false });
  }
  k.limb([0, 0.134, cz], [0, 0.141, cz], 0.030, jugCap, { lod: 0, seg }); // neck collar flange

  if (!empty) {
    drawRoundLiquid(k, seg, 0, cz, yBot + 0.010, yWaist, yNeck0, 0.105, r - 0.006, 0.021, level, 'liquid_water');
  }

  k.point('spout', [0, yMouth + 0.002, cz], [0, 1, 0]);
  k.joint('cap', { pivot: [0, yMouth, cz], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.06, rest: capRest }, () => {
    k.limb([0, yMouth - 0.002, cz], [0, yMouth + 0.027, cz], 0.028, jugCap, { lod: 2, seg });
    k.limb([-0.018, yMouth + 0.027, cz], [0.018, yMouth + 0.027, cz], 0.005, jugCap, { lod: 0, seg: 6 });
  });
}

// Tall glass wine/champagne bottle: 0.075 x 0.30 x 0.075, tapered neck + cork
function glass(k, p, c) {
  const { seg, empty, level, capRest, glassTint, wineLabel, wineFoil } = c;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const r = 0.0375, yBot = -0.105, ySh0 = 0.055, ySh1 = 0.112, yMouth = 0.182;
  // Silhouette (LOD2 = 40 tris)
  k.limb([0, yBot, 0], [0, ySh0, 0], r, glassTint, { lod: 2, seg });
  k.limb([0, ySh0, 0], [0, ySh1, 0], r, glassTint, { lod: 2, seg, rEnd: 0.0145, caps: false });
  k.limb([0, ySh1, 0], [0, yMouth, 0], 0.0145, glassTint, { lod: 2, seg, rEnd: 0.0135, caps: false });

  // Thick glass heel + smooth shoulder curve + lip ring + label band + neck foil
  k.limb([0, yBot, 0], [0, yBot + 0.014, 0], r - 0.002, glassTint, { lod: 0, seg });
  k.limb([0, ySh0, 0], [0, ySh0 + 0.028, 0], r + 0.0005, glassTint, { lod: 0, seg, rEnd: 0.031, caps: false });
  k.limb([0, yMouth - 0.010, 0], [0, yMouth, 0], 0.0165, glassTint, { lod: 1, seg }); // glass lip bead
  k.limb([0, -0.058, 0], [0, 0.022, 0], r + 0.002, wineLabel, { lod: 1, seg, caps: false }); // plain label band
  k.limb([0, 0.145, 0], [0, 0.180, 0], 0.0155, wineFoil, { lod: 0, seg, caps: false }); // neck foil sleeve

  if (!empty) {
    const liqMat = glassTint === 'glass_bottle' ? 'liquid_dark' : 'liquid_water';
    drawRoundLiquid(k, seg, 0, 0, yBot + 0.012, ySh0, ySh1, 0.095, r - 0.005, 0.012, level, liqMat);
  }

  k.point('spout', [0, yMouth + 0.002, 0], [0, 1, 0]);
  k.joint('cap', { pivot: [0, yMouth, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.06, rest: capRest }, () => {
    k.limb([0, yMouth - 0.018, 0], [0, yMouth + 0.013, 0], 0.0115, 'wood_light', { lod: 2, seg }); // wine cork
    k.limb([0, yMouth + 0.002, 0], [0, yMouth + 0.014, 0], 0.0155, wineFoil, { lod: 0, seg }); // foil top crown
  });
}

// Insulated stainless-steel canteen/flask: 0.075 x 0.26 x 0.075, carabiner loop cap
function steel(k, p, c) {
  const { seg, capRest, steelCol } = c;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const r = 0.0375, yBot = -0.105, ySh0 = 0.070, ySh1 = 0.112, yMouth = 0.128;
  // Opaque steel body silhouette (LOD2 = 40 tris)
  k.limb([0, yBot, 0], [0, ySh0, 0], r, steelCol, { lod: 2, seg });
  k.limb([0, ySh0, 0], [0, ySh1, 0], r, steelCol, { lod: 2, seg, rEnd: 0.022, caps: false });
  k.limb([0, ySh1, 0], [0, yMouth, 0], 0.022, 'chrome', { lod: 2, seg, caps: false });

  // Rubber foot bumper & brushed chrome grip collar
  k.limb([0, yBot, 0], [0, yBot + 0.018, 0], r + 0.002, 'rubber', { lod: 1, seg });
  k.limb([0, -0.028, 0], [0, 0.032, 0], r + 0.002, 'chrome', { lod: 1, seg, caps: false });
  k.limb([0, ySh1 - 0.004, 0], [0, ySh1 + 0.004, 0], 0.024, 'chrome', { lod: 0, seg });

  k.point('spout', [0, yMouth + 0.002, 0], [0, 1, 0]);
  k.joint('cap', { pivot: [0, yMouth, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.06, rest: capRest }, () => {
    k.limb([0, yMouth - 0.002, 0], [0, yMouth + 0.016, 0], 0.0245, 'plastic_black', { lod: 2, seg });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rx = 0.0248 * Math.sin(a), rz = 0.0248 * Math.cos(a);
      k.limb([rx, yMouth, rz], [rx, yMouth + 0.014, rz], 0.0025, 'plastic_black', { lod: 0, seg: 4 });
    }
    // Rounded carabiner carry loop on top of cap
    k.limb([-0.013, yMouth + 0.013, 0], [-0.009, yMouth + 0.028, 0], 0.0038, 'plastic_black', { lod: 1, seg: 6 });
    k.limb([-0.009, yMouth + 0.028, 0], [0.009, yMouth + 0.028, 0], 0.0038, 'plastic_black', { lod: 1, seg: 6 });
    k.limb([0.009, yMouth + 0.028, 0], [0.013, yMouth + 0.013, 0], 0.0038, 'plastic_black', { lod: 1, seg: 6 });
  });
}

// Flattened oil bottle: 0.09 x 0.28 x 0.07, offset neck + open side D-handle + liquid_fuel level strip
function oil(k, p, c) {
  const { seg, empty, level, capRest, oilBody, oilCap } = c;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const yBot = -0.115, ySh = 0.055, yTop = 0.125, yMouth = 0.145, nx = 0.024;
  // Asymmetric flattened jug body shifted slightly +X so the -X D-handle has a real open finger gap
  // LOD2 = 20 profile + 8 neck + 16 handle + 12 cap = 56 tris
  k.profile([0, yBot, 0], [
    [-0.020, 0],
    [0.044, 0],
    [0.044, ySh - yBot],
    [nx + 0.014, yTop - yBot],
    [nx - 0.014, yTop - yBot],
    [-0.020, 0.205],
  ], 0.054, oilBody, { lod: 2 });

  // Offset neck
  k.limb([nx, yTop, 0], [nx, yMouth, 0], 0.014, oilBody, { lod: 2, seg, caps: false });

  // Molded side D-handle (-X side) with visible open finger gap
  k.limb([-0.016, 0.092, 0], [-0.035, 0.070, 0], 0.0085, oilBody, { lod: 2, seg: Math.min(seg, 8), caps: false });
  k.limb([-0.035, 0.070, 0], [-0.035, -0.028, 0], 0.0085, oilBody, { lod: 2, seg: Math.min(seg, 8), caps: true });
  k.limb([-0.035, -0.028, 0], [-0.016, -0.052, 0], 0.0085, oilBody, { lod: 1, seg: Math.min(seg, 8), caps: false });

  // Rounded oval sides + front/back thickness (mid + near -> smooth oval-pill cross-section)
  k.limb([0.004, yBot, 0], [0.004, ySh, 0], 0.034, oilBody, { lod: 1, seg });
  k.limb([0.014, yBot, 0], [0.014, ySh, 0], 0.034, oilBody, { lod: 1, seg });

  // Sleek solid label panels on front & back (proud of oval sides)
  const labelSlot = oilBody === 'plastic_yellow' ? 'plastic_red' : 'plastic_yellow';
  k.box([0.012, -0.062, 0.034], [0.044, 0.078, 0.004], labelSlot, { lod: 1, skip: ['-z'] });
  k.box([0.012, -0.062, -0.034], [0.044, 0.078, 0.004], labelSlot, { lod: 1, skip: ['+z'] });

  // Clear sight-level strip on +X edge showing liquid_fuel level
  k.limb([0.045, yBot + 0.014, 0], [0.045, ySh - 0.005, 0], 0.006, 'glass_clear', { lod: 0, seg: 6 });
  if (!empty) {
    const lBot = yBot + 0.016, lMax = ySh - 0.008, lTop = lBot + level * (lMax - lBot);
    if (lTop > lBot + 0.003) {
      k.limb([0.046, lBot, 0], [0.046, lTop, 0], 0.0045, 'liquid_fuel', { lod: 0, seg: 6 });
    }
  }

  k.point('spout', [nx, yMouth + 0.002, 0], [0, 1, 0]);
  k.joint('cap', { pivot: [nx, yMouth, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.06, rest: capRest }, () => {
    k.limb([nx, yMouth - 0.002, 0], [nx, yMouth + 0.020, 0], 0.0165, oilCap, { lod: 2, seg });
  });
}
