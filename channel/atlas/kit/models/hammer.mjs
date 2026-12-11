// Weapon family (kit v2, docs/item-models.md): claw hammer, sledgehammer, pickaxe, mallet.
// Frame: held item — origin = grip_r at [0, 0, 0], shaft along +Z, striking face/point looks +Y.
export const meta = {
  id: 'hammer',
  kit: 2,
  group: 'weapon',
  title: 'Hammer / sledgehammer / pickaxe family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['claw', 'sledge', 'pickaxe', 'mallet'] },
    state: { list: ['new', 'worn'] },
    wrapped: { bool: true },
  },
  defaults: { variant: 'claw', state: 'new', wrapped: false, seed: 1 },
  anchors: ['grip_r', 'strike', 'tip'],
  samples: [
    { name: 'claw hammer (new)', variant: 'claw', state: 'new', wrapped: false, seed: 1 },
    { name: 'claw hammer (wrapped, worn)', variant: 'claw', state: 'worn', wrapped: true, seed: 2 },
    { name: 'sledgehammer (new)', variant: 'sledge', state: 'new', wrapped: false, seed: 3 },
    { name: 'pickaxe (worn)', variant: 'pickaxe', state: 'worn', wrapped: false, seed: 4 },
    { name: 'mallet (new)', variant: 'mallet', state: 'new', wrapped: false, seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';
  const wrapped = !!p.wrapped;

  const woodNew = k.pick(['wood_light', 'wood_stock'], 'wood');
  const woodWorn = k.pick(['wood_stock', 'trunk_dk'], 'worn wood');
  const wood = worn ? woodWorn : woodNew;
  const fiberglasNew = k.pick(['plastic_yellow', 'plastic_orange', 'plastic_blue'], 'shaft colour');
  const fiberglasWorn = k.pick(['tan', 'plastic_orange'], 'worn shaft');
  const fiberglas = worn ? fiberglasWorn : fiberglasNew;
  const steelBase = k.pick(['gun_metal', 'gun_black'], 'steel');
  const steel = worn ? 'metal_dark' : steelBase;
  const faceMat = worn ? 'metal' : 'blade';
  const gripMat = k.pick(['rubber', 'plastic_black'], 'grip mat');
  const wrapMat = k.pick(['canvas', 'leather', 'fabric'], 'wrap mat');
  const collarMat = k.pick(['rubber', 'plastic_black'], 'overstrike collar');

  const ctx = { seg, worn, wrapped, wood, fiberglas, steel, faceMat, gripMat, wrapMat, collarMat };
  ({ claw, sledge, pickaxe, mallet })[p.variant]?.(k, p, ctx);
}

// Helper: 2D side profile in ZY plane centered at X = 0 (rotY: -90 maps px -> +Z, py -> +Y)
function sideProfile(k, zCenter, yBase, ptsZY, widthX, mat, lod = 2) {
  k.profile([0, yBase, zCenter], ptsZY.map(([z, y]) => [z - zCenter, y - yBase]), widthX, mat, { lod, rotY: -90 });
}

// Helper: cloth/leather grip wrap bands when wrapped = true
function addWrap(k, z0, z1, r, mat, seg) {
  const count = k.lod === 0 ? 6 : 3;
  const step = (z1 - z0) / count;
  for (let i = 0; i < count; i++) {
    const a = z0 + i * step;
    k.limb([0, 0, a], [0, 0, a + step * 0.68], r + 0.0022, mat, { lod: 1, seg: Math.min(seg, 8) });
  }
}

// -----------------------------------------------------------------------------
// 1. CLAW HAMMER: [0.03, 0.13, 0.33]
//    Contoured grip + slim neck + round bell face (+Y) + split curved nail claw (-Y)
// -----------------------------------------------------------------------------
function claw(k, p, ctx) {
  const { seg, worn, wrapped, wood, fiberglas, steel, faceMat, gripMat, wrapMat } = ctx;
  const useWood = k.chance(0.55, 'claw wood handle');
  const shaftMat = useWood ? wood : fiberglas;

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Ergonomic grip (-0.055 to +0.075) + slimmed shaft (+0.073 to +0.264) (lod 2: 20 tris)
  k.limb([0, 0, -0.055], [0, 0, 0.075], 0.0155, useWood ? shaftMat : gripMat, {
    lod: 2,
    seg,
    rEnd: 0.0135,
  });
  k.limb([0, 0, 0.073], [0, 0, 0.264], 0.0115, shaftMat, {
    lod: 2,
    seg,
    rEnd: 0.014,
    caps: k.lod === 0,
  });

  if (k.lod === 0) {
    // Flared butt cap & grip collar ribs
    k.limb([0, 0, -0.058], [0, 0, -0.048], 0.0168, gripMat, { lod: 0, seg: 10, rEnd: 0.0155 });
    k.limb([0, 0, 0.070], [0, 0, 0.082], 0.0142, gripMat, { lod: 0, seg: 10, rEnd: 0.012 });
    if (!useWood) {
      for (const zz of [-0.028, -0.006, 0.016, 0.038]) {
        k.limb([0, 0, zz], [0, 0, zz + 0.009], 0.0154, 'gun_black', { lod: 0, seg: 10 });
      }
    }
    if (worn) {
      k.limb([0, 0, -0.005], [0, 0, 0.013], 0.0152, 'soot', { lod: 0, seg: 8 });
      k.limb([0, 0, 0.19], [0, 0, 0.21], 0.014, 'soot', { lod: 0, seg: 8 });
    }
  }

  if (wrapped) {
    addWrap(k, -0.04, 0.06, 0.0145, wrapMat, seg);
    if (k.lod === 0) addWrap(k, 0.195, 0.228, 0.0138, wrapMat, seg);
  }

  const zC = 0.250;
  // Sculpted forged eye head cheek (profile in ZY, 12 tris at LOD2, centered nicely around shaft)
  sideProfile(k, zC, -0.022, [
    [0.232, -0.020],
    [0.268, -0.014],
    [0.270, 0.014],
    [0.232, 0.018],
  ], 0.028, steel, 2);

  // Pinched neck + flared round bell striking face (+Y up to +0.078 m)
  k.limb([0, 0.015, zC], [0, 0.076, zC], 0.0115, steel, {
    lod: 2,
    seg: k.lod === 2 ? 4 : seg,
    rEnd: 0.015,
    caps: true,
  });

  if (k.lod <= 1) {
    // Waisted neck + chamfered striking face in bright steel
    k.limb([0, 0.016, zC], [0, 0.044, zC], 0.0132, steel, { lod: 1, seg, rEnd: 0.010, caps: false });
    k.limb([0, 0.044, zC], [0, 0.068, zC], 0.010, steel, { lod: 1, seg, rEnd: 0.0155, caps: false });
    k.limb([0, 0.068, zC], [0, 0.078, zC], 0.0155, faceMat, { lod: 1, seg, rEnd: 0.014, caps: true });
    // Forged adze-eye swell around the shaft collar
    k.limb([0, 0, 0.228], [0, 0, 0.271], 0.0155, steel, { lod: 1, seg: 8 });
  }

  // Split curved nail claw (-Y down to -0.052 m, curving toward -Z)
  // Two distinct tines at all LODs (16 tris at LOD2)
  for (const sx of [-1, 1]) {
    k.profile([sx * 0.0082, -0.052, 0], [
      [0.234, 0.036],
      [0.264, 0.034],
      [0.194, 0.0],
    ], 0.0095, steel, { lod: 2, rotY: -90 });
  }

  // Curved claw arch & chiselled tine bevel tips at LOD1/0
  if (k.lod <= 1) {
    sideProfile(k, 0.244, -0.028, [
      [0.230, -0.028],
      [0.264, -0.024],
      [0.266, -0.010],
      [0.230, -0.014],
    ], 0.027, steel, 1);
    for (const sx of [-1, 1]) {
      k.profile([sx * 0.0082, -0.054, 0], [
        [0.238, 0.036],
        [0.258, 0.026],
        [0.220, 0.006],
        [0.190, 0.0],
        [0.214, 0.018],
      ], 0.009, faceMat, { lod: 0, rotY: -90 });
    }
  }

  if (k.lod === 0) {
    // Exposed wood/shaft tongue + brass eye wedge on +Z nose
    k.box([0, -0.007, 0.271], [0.014, 0.018, 0.003], shaftMat, { lod: 0 });
    k.box([0, -0.001, 0.273], [0.010, 0.004, 0.003], 'brass', { lod: 0 });
    if (worn) {
      k.limb([0, 0.022, zC], [0, 0.048, zC], 0.0138, 'rust', { lod: 0, seg: 8, rEnd: 0.011, caps: false });
    }
  }

  k.point('strike', [0, 0.078, zC], [0, 1, 0]);
  k.point('tip', [0, 0, 0.273], [0, 0, 1]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 2. SLEDGEHAMMER: [0.07, 0.17, 0.9]
//    Two-handed long shaft + overstrike collar + heavy symmetrical octagonal head
// -----------------------------------------------------------------------------
function sledge(k, p, ctx) {
  const { seg, worn, wrapped, wood, fiberglas, steel, faceMat, gripMat, wrapMat, collarMat } = ctx;
  const useFiberglas = k.chance(0.55, 'sledge fiberglass');
  const shaftMat = useFiberglas ? fiberglas : wood;

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.44], [0, 0, 1], [-1, 0, 0]);

  // Long 0.9 m shaft (2 segments at LOD2 -> 20 tris)
  k.limb([0, 0, -0.075], [0, 0, 0.18], 0.018, useFiberglas ? gripMat : shaftMat, {
    lod: 2,
    seg: Math.min(seg, 10),
    rEnd: 0.016,
  });
  k.limb([0, 0, 0.175], [0, 0, 0.822], 0.016, shaftMat, {
    lod: 2,
    seg: Math.min(seg, 10),
    rEnd: 0.018,
    caps: k.lod === 0,
  });

  // Protective rubber overstrike collar below the head (lod 1)
  k.limb([0, 0, 0.65], [0, 0, 0.742], 0.020, collarMat, { lod: 1, seg: Math.min(seg, 10), rEnd: 0.023 });

  if (k.lod === 0) {
    // Butt pommel ring & grip ribs
    k.limb([0, 0, -0.078], [0, 0, -0.065], 0.020, gripMat, { lod: 0, seg: 10 });
    for (const zz of [-0.04, -0.015, 0.01, 0.035]) {
      k.limb([0, 0, zz], [0, 0, zz + 0.009], 0.0185, 'gun_black', { lod: 0, seg: 10 });
    }
    if (worn) {
      k.limb([0, 0, 0.42], [0, 0, 0.46], 0.0166, 'soot', { lod: 0, seg: 8 });
    }
  }

  if (wrapped) {
    addWrap(k, -0.045, 0.065, 0.0175, wrapMat, seg);
    addWrap(k, 0.39, 0.49, 0.0165, wrapMat, seg);
  }

  const zC = 0.780;
  const bodySeg = k.lod === 2 ? 6 : 8;
  // Symmetrical octagonal sledge head spanning -0.085 to +0.085 in Y (0.17 m total)
  k.limb([0, -0.064, zC], [0, 0.064, zC], 0.035, steel, {
    lod: 2,
    seg: bodySeg,
    caps: false,
  });
  // Chamfered striking polls at +Y and -Y
  k.limb([0, 0.063, zC], [0, 0.085, zC], 0.035, faceMat, {
    lod: 2,
    seg: bodySeg,
    rEnd: 0.027,
    caps: true,
  });
  k.limb([0, -0.063, zC], [0, -0.085, zC], 0.035, faceMat, {
    lod: 2,
    seg: bodySeg,
    rEnd: 0.027,
    caps: true,
  });

  if (k.lod <= 1) {
    // Central eye cheek bolster & sculpted cheek bands
    k.limb([0, 0, 0.736], [0, 0, 0.824], 0.025, steel, { lod: 1, seg: 8 });
    k.limb([0, -0.026, zC], [0, 0.026, zC], 0.037, steel, { lod: 1, seg: 8, caps: false });
  }
  if (k.lod === 0) {
    // Exposed shaft end + brass eye wedge on +Z nose
    k.limb([0, 0, 0.822], [0, 0, 0.826], 0.017, shaftMat, { lod: 0, seg: 8 });
    k.box([0, -0.002, 0.827], [0.018, 0.004, 0.003], 'brass', { lod: 0 });
    if (worn) {
      k.limb([0, -0.050, zC], [0, -0.028, zC], 0.0358, 'rust', { lod: 0, seg: 8, caps: false });
      k.limb([0, 0.028, zC], [0, 0.050, zC], 0.0358, 'rust', { lod: 0, seg: 8, caps: false });
    }
  }

  k.point('strike', [0, 0.085, zC], [0, 1, 0]);
  k.point('tip', [0, 0, 0.826], [0, 0, 1]);
  k.grip('grip_carry', [0, 0, 0.42], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.42], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.42], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 3. PICKAXE: [0.04, 0.7, 0.9]
//    Long wood handle + central forged eye + curved pick (+0.35 m) & chisel (-0.35 m)
// -----------------------------------------------------------------------------
function pickaxe(k, p, ctx) {
  const { seg, worn, wrapped, wood, steel, faceMat, wrapMat, collarMat } = ctx;

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.44], [0, 0, 1], [-1, 0, 0]);

  // Slip-fit hickory handle: swells toward the head at +Z (lod 2: 20 tris)
  k.limb([0, 0, -0.070], [0, 0, 0.35], 0.0165, wood, {
    lod: 2,
    seg: Math.min(seg, 10),
    rEnd: 0.0175,
  });
  k.limb([0, 0, 0.345], [0, 0, 0.828], 0.0175, wood, {
    lod: 2,
    seg: Math.min(seg, 10),
    rEnd: 0.021,
    caps: true,
  });

  if (k.lod === 0) {
    // Handle butt flare & overstrike band
    k.limb([0, 0, -0.074], [0, 0, -0.055], 0.0185, wood, { lod: 0, seg: 10, rEnd: 0.0165 });
    k.limb([0, 0, 0.67], [0, 0, 0.735], 0.0215, collarMat, { lod: 0, seg: 8, rEnd: 0.0225 });
    if (worn) {
      k.limb([0, 0, -0.008], [0, 0, 0.028], 0.0172, 'soot', { lod: 0, seg: 8 });
      k.limb([0, 0, 0.42], [0, 0, 0.46], 0.0182, 'soot', { lod: 0, seg: 8 });
    }
  }

  if (wrapped) {
    addWrap(k, -0.045, 0.055, 0.017, wrapMat, seg);
    addWrap(k, 0.39, 0.49, 0.018, wrapMat, seg);
  }

  const zC = 0.782;
  // Sculpted forged central eye socket (lod 2, 12 tris, width 0.039 m along X)
  sideProfile(k, zC, -0.046, [
    [0.742, -0.042],
    [0.822, -0.034],
    [0.822, 0.034],
    [0.742, 0.042],
  ], 0.039, steel, 2);

  // Pick arm (+Y): curved tapered diamond-section spike up to +0.350 m (lod 2: 20 tris)
  k.limb([0, 0.036, zC], [0, 0.210, 0.762], 0.017, steel, {
    lod: 2,
    seg: 4,
    rEnd: 0.010,
    caps: false,
  });
  k.limb([0, 0.205, 0.763], [0, 0.350, 0.715], 0.010, faceMat, {
    lod: 2,
    seg: 4,
    rEnd: 0.0022,
    caps: true,
  });

  // Chisel / mattock arm (-Y): curved shaft + flared chisel blade down to -0.350 m (lod 2: 20 tris)
  k.limb([0, -0.036, zC], [0, -0.220, 0.760], 0.017, steel, {
    lod: 2,
    seg: 4,
    rEnd: 0.012,
    caps: false,
  });
  sideProfile(k, 0.735, -0.350, [
    [0.748, -0.215],
    [0.772, -0.215],
    [0.724, -0.350],
    [0.712, -0.350],
  ], 0.039, faceMat, 2);

  // Smooth transition cheeks & eye collar at LOD1/0
  if (k.lod <= 1) {
    k.limb([0, 0, 0.736], [0, 0, 0.825], 0.0235, steel, { lod: 1, seg: 8 });
    sideProfile(k, 0.772, 0.035, [
      [0.746, 0.035],
      [0.814, 0.035],
      [0.790, 0.125],
      [0.760, 0.125],
    ], 0.026, steel, 1);
    sideProfile(k, 0.772, -0.125, [
      [0.760, -0.125],
      [0.790, -0.125],
      [0.814, -0.035],
      [0.746, -0.035],
    ], 0.026, steel, 1);
  }
  if (k.lod === 0 && worn) {
    k.limb([0, 0.045, zC], [0, 0.115, 0.774], 0.0174, 'rust', { lod: 0, seg: 4, rEnd: 0.0148, caps: false });
    k.limb([0, -0.045, zC], [0, -0.115, 0.774], 0.0174, 'rust', { lod: 0, seg: 4, rEnd: 0.0155, caps: false });
  }

  k.point('strike', [0, 0.350, 0.715], [0, 1, 0]);
  k.point('tip', [0, 0.350, 0.715], [0, 0.96, -0.28]);
  k.grip('grip_carry', [0, 0, 0.42], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.42], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.42], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 4. MALLET: [0.07, 0.12, 0.3]
//    Rubber or hardwood cylindrical drum head + turned wood handle + brass ferrule
// -----------------------------------------------------------------------------
function mallet(k, p, ctx) {
  const { seg, worn, wrapped, wood, wrapMat, gripMat } = ctx;
  const isWoodMallet = k.chance(0.25, 'wood gavel mallet');
  const drumMat = isWoodMallet
    ? (worn ? 'trunk_dk' : 'wood_stock')
    : (worn ? 'metal_dark' : 'rubber');
  const malletFaceNew = k.pick(['plastic_white', 'tan', 'plastic_black'], 'mallet face');
  const faceColor = isWoodMallet
    ? wood
    : (worn ? 'metal_dark' : malletFaceNew);

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Turned wood handle (lod 2: 20 tris)
  k.limb([0, 0, -0.055], [0, 0, 0.070], 0.0155, wood, {
    lod: 2,
    seg,
    rEnd: 0.012,
  });
  k.limb([0, 0, 0.068], [0, 0, 0.242], 0.012, wood, {
    lod: 2,
    seg,
    rEnd: 0.0155,
    caps: k.lod === 0,
  });

  if (k.lod === 0) {
    // Turned pommel swell & brass ferrule collar below the drum head
    k.ball([0, 0, -0.055], 0.0165, wood, { lod: 0, squash: [0.9, 0.9, 0.7] });
    k.limb([0, 0, 0.156], [0, 0, 0.175], 0.016, 'brass', { lod: 0, seg: 10 });
    if (worn) {
      k.limb([0, 0, -0.008], [0, 0, 0.016], 0.0148, 'soot', { lod: 0, seg: 8 });
    }
  }

  if (wrapped) {
    addWrap(k, -0.042, 0.052, 0.0145, wrapMat, seg);
  }

  const zC = 0.210;
  const drumSeg = k.lod === 2 ? 6 : seg;
  // Heavy cylindrical barrel drum (y = -0.050 to +0.050, diameter 0.068 m)
  k.limb([0, -0.050, zC], [0, 0.050, zC], 0.034, drumMat, {
    lod: 2,
    seg: drumSeg,
    caps: false,
  });
  // Chamfered striking caps (+Y to +0.060, -Y to -0.060 -> 0.120 m total)
  k.limb([0, 0.049, zC], [0, 0.060, zC], 0.034, faceColor, {
    lod: 2,
    seg: drumSeg,
    rEnd: 0.029,
    caps: true,
  });
  k.limb([0, -0.049, zC], [0, -0.060, zC], 0.034, faceColor, {
    lod: 2,
    seg: drumSeg,
    rEnd: 0.029,
    caps: true,
  });

  if (k.lod <= 1) {
    // Raised center band / socket collar around the shaft pass-through
    k.limb([0, -0.022, zC], [0, 0.022, zC], 0.0355, isWoodMallet ? 'brass' : gripMat, {
      lod: 1,
      seg: drumSeg,
      caps: false,
    });
  }
  if (k.lod === 0) {
    // Exposed wooden tenon end on +Z side of head
    k.limb([0, 0, 0.242], [0, 0, 0.245], 0.0145, wood, { lod: 0, seg: 8 });
    if (worn) {
      k.limb([0, 0.058, zC], [0, 0.061, zC], 0.021, 'soot', { lod: 0, seg: 8 });
    }
  }

  k.point('strike', [0, 0.061, zC], [0, 1, 0]);
  k.point('tip', [0, 0, 0.245], [0, 0, 1]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });
}
