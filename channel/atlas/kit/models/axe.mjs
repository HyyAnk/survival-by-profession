// Weapon family (kit v2, docs/item-models.md): five distinct axes.
// Frame: held item — origin = grip_r at [0, 0, 0], handle along +Z, cutting edge faces +Y, poll/pick faces -Y.
export const meta = {
  id: 'axe',
  kit: 2,
  group: 'weapon',
  title: 'Axe family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['fire_axe', 'felling_axe', 'splitting_axe', 'hatchet', 'crash_axe'] },
    state: { list: ['new', 'worn', 'chipped'] },
  },
  defaults: { variant: 'fire_axe', state: 'new', seed: 1 },
  anchors: ['grip_r', 'strike', 'tip', 'back'],
  samples: [
    { name: 'fire axe (new)', variant: 'fire_axe', state: 'new', seed: 1 },
    { name: 'felling axe (chipped)', variant: 'felling_axe', state: 'chipped', seed: 2 },
    { name: 'splitting axe (worn)', variant: 'splitting_axe', state: 'worn', seed: 3 },
    { name: 'hatchet (new)', variant: 'hatchet', state: 'new', seed: 4 },
    { name: 'crash axe (chipped)', variant: 'crash_axe', state: 'chipped', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn' || p.state === 'chipped';
  const chipped = p.state === 'chipped';
  const wood = worn
    ? k.pick(['wood_stock', 'trunk_dk'], 'worn wood')
    : k.pick(['wood_light', 'wood_stock'], 'wood');
  const steel = worn ? 'metal_dark' : k.pick(['gun_metal', 'gun_black'], 'steel');
  const edgeMat = worn ? 'metal' : 'blade';
  const guard = k.pick(['rubber', 'leather', 'plastic_black'], 'guard');
  const wrap = k.pick(['leather', 'rubber', 'canvas'], 'wrap');
  const hasWrap = k.chance(0.55, 'handle wrap');
  const hasGuard = k.chance(0.75, 'overstrike guard');

  const ctx = { seg, worn, chipped, wood, steel, edgeMat, guard, wrap, hasWrap, hasGuard };
  ({ fire_axe, felling_axe, splitting_axe, hatchet, crash_axe })[p.variant]?.(k, p, ctx);
}

// Smooth multi-segment curved wooden handle with optional grip wrap and overstrike guard below head.
function buildWoodHandle(k, pts, radii, mat, ctx, { gripL = null, guardT0 = 0.56, guardT1 = 0.78 } = {}) {
  const { seg, worn, wrap, guard, hasWrap, hasGuard } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  if (gripL) k.grip('grip_l', gripL, [0, 0, 1], [-1, 0, 0]);

  for (let i = 0; i < pts.length - 1; i++) {
    const caps = i === 0 || k.lod < 2;
    k.limb(pts[i], pts[i + 1], radii[i], mat, { lod: 2, seg, rEnd: radii[i + 1], caps });
  }

  // Fawn's-foot knob flare and oval spine at LOD0
  if (k.lod === 0) {
    const p0 = pts[0], p1 = pts[1], pLast = pts[pts.length - 1];
    k.ball([p0[0], p0[1] - 0.003, p0[2] - 0.004], radii[0] * 0.96, mat, { lod: 0, squash: [0.85, 1.2, 0.95] });
    k.limb(
      [p1[0], p1[1] + 0.0035, p1[2] + 0.03],
      [pLast[0], pLast[1] + 0.0035, pLast[2] - 0.06],
      radii[1] * 0.72,
      mat,
      { lod: 0, seg: 6, rEnd: radii[radii.length - 1] * 0.72 },
    );
  }

  // Handle wrap rings near grip_r
  if (hasWrap) {
    const nRings = k.lod === 0 ? 4 : 2;
    for (let i = 0; i < nRings; i++) {
      const z0 = 0.014 + i * 0.017;
      k.limb([0, 0, z0], [0, 0, z0 + 0.010], radii[1] + 0.0018, wrap, { lod: 0, seg: 8 });
    }
  }

  // Overstrike collar directly below the head eye on the last segment
  if (hasGuard) {
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    const rA = radii[radii.length - 2], rB = radii[radii.length - 1];
    const lerp = (t) => [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t);
    const r0 = rA + (rB - rA) * guardT0 + 0.0025;
    const r1 = rA + (rB - rA) * guardT1 + 0.0025;
    k.limb(lerp(guardT0), lerp(guardT1), r0, guard, { lod: 1, seg: Math.min(seg, 8), rEnd: r1 });
  }

  // Worn wear marks along grip zones
  if (worn) {
    const p1 = pts[1], p2 = pts[2];
    k.limb([p1[0], p1[1] - 0.0015, p1[2] + 0.02], [p1[0], p1[1] - 0.0015, p1[2] + 0.065], radii[1] + 0.001, 'soot', { lod: 0, seg: 6 });
    if (gripL) {
      k.limb([p2[0], p2[1] - 0.0015, p2[2] - 0.03], [p2[0], p2[1] - 0.0015, p2[2] + 0.03], radii[2] + 0.001, 'soot', { lod: 0, seg: 6 });
    }
  }
}

// Helper: convex 2D side profile in (Z, Y) plane centered at X = 0 (rotY = -90 maps px -> +Z, py -> +Y)
function sideProfile(k, zCenter, yBase, ptsZY, widthX, mat, lod = 2) {
  k.profile([0, yBase, zCenter], ptsZY.map(([z, y]) => [z - zCenter, y - yBase]), widthX, mat, { lod, rotY: -90 });
}

// Helper: cutting edge bit along +Y, either smooth arc or deeply notched when chipped
function buildCuttingEdge(k, zCenter, yJoin, yPeak, zBack, zFront, widthX, ctx, { curve = 0.015, notchPos = 0.56 } = {}) {
  const { chipped, edgeMat, worn } = ctx;
  const zSpan = zFront - zBack;

  if (!chipped) {
    // 5-point smooth convex cutting edge (16 tris at LOD2)
    sideProfile(k, zCenter, yJoin, [
      [zBack, yJoin],
      [zFront, yJoin],
      [zFront + 0.002, yPeak - curve],
      [zCenter, yPeak],
      [zBack - 0.002, yPeak - curve],
    ], widthX, edgeMat, 2);

    // Extra bevel highlight ridge at LOD0
    if (k.lod === 0) {
      sideProfile(k, zCenter, yJoin - 0.006, [
        [zBack + 0.003, yJoin - 0.006],
        [zFront - 0.003, yJoin - 0.006],
        [zFront, yJoin + 0.003],
        [zBack, yJoin + 0.003],
      ], widthX + 0.003, edgeMat, 0);
      if (worn) {
        sideProfile(k, zCenter, yJoin, [
          [zBack + zSpan * 0.25, yJoin],
          [zBack + zSpan * 0.42, yJoin],
          [zBack + zSpan * 0.40, yPeak - curve * 0.45],
          [zBack + zSpan * 0.27, yPeak - curve * 0.45],
        ], widthX + 0.001, 'metal_dark', 0);
      }
    }
    return;
  }

  // Chipped edge: bold V-notch gap clearly reading as a damaged/notched blade
  const nCenter = zBack + zSpan * notchPos;
  const gap = Math.max(0.018, zSpan * 0.20);
  const nL = nCenter - gap * 0.5, nR = nCenter + gap * 0.5;
  const yNotch = yJoin + (yPeak - yJoin) * 0.28;

  // Rear tooth (4-pt convex at LOD2 = 12 tris)
  sideProfile(k, zCenter, yJoin, [
    [zBack, yJoin],
    [nL + 0.002, yJoin],
    [nL - 0.002, yNotch + 0.005],
    [zBack - 0.002, yPeak - curve],
  ], widthX, edgeMat, 2);

  // Front tooth (4-pt convex at LOD2 = 12 tris)
  sideProfile(k, zCenter, yJoin, [
    [nR - 0.002, yJoin],
    [zFront, yJoin],
    [zFront + 0.002, yPeak - curve],
    [nR + 0.002, yNotch + 0.004],
  ], widthX, edgeMat, 2);

  // Crown curve tips + dark notched root pocket at LOD0
  if (k.lod === 0) {
    sideProfile(k, zCenter, yNotch, [
      [zBack, yPeak - curve],
      [nL - 0.002, yNotch + 0.005],
      [(zBack + nL) * 0.5, yPeak - curve * 0.15],
    ], widthX, edgeMat, 0);
    sideProfile(k, zCenter, yNotch, [
      [nR + 0.002, yNotch + 0.004],
      [zFront, yPeak - curve],
      [(nR + zFront) * 0.5, yPeak - curve * 0.15],
    ], widthX, edgeMat, 0);
    sideProfile(k, zCenter, yJoin, [
      [nL, yJoin],
      [nR, yJoin],
      [nR - 0.003, yNotch],
      [nL + 0.003, yNotch],
    ], Math.max(0.003, widthX - 0.002), 'gun_black', 0);
  }
}

// -----------------------------------------------------------------------------
// 1. FIRE AXE: [0.04, 0.36, 0.9] — long wood handle, red flared head + rear pick
// -----------------------------------------------------------------------------
function fire_axe(k, p, ctx) {
  const { worn, wood, edgeMat } = ctx;
  const headMat = 'plastic_red';
  const pts = [[0, -0.014, -0.06], [0, 0, 0], [0, -0.005, 0.42], [0, 0.004, 0.835]];
  const rad = [0.0185, 0.0145, 0.014, 0.016];
  buildWoodHandle(k, pts, rad, wood, ctx, { gripL: [0, -0.005, 0.40], guardT0: 0.54, guardT1: 0.74 });

  const zC = 0.77;
  // Thin flared blade web (lod 2, 12 mm thick so tapered cheeks meet cleanly without stepping)
  sideProfile(k, zC, -0.024, [
    [0.725, -0.024],
    [0.815, -0.024],
    [0.835, 0.135],
    [0.70, 0.135],
    [0.715, 0.02],
  ], 0.012, headMat, 2);

  // Heavy eye cheek swell around shaft (lod 1)
  sideProfile(k, zC, -0.022, [
    [0.735, -0.022],
    [0.805, -0.022],
    [0.810, 0.026],
    [0.730, 0.026],
  ], 0.040, headMat, 1);

  // Smooth wedge cheek taper from 0.039 m eye up to 0.011 m edge join at y = 0.135
  if (k.lod === 0) {
    k.frustum([0, 0.025, zC], [0.039, 0.110, 0.080], [0.011, 0.132], headMat, { lod: 0 });
    // Exposed wooden handle tongue & steel eye wedge
    k.box([0, 0.026, zC], [0.020, 0.009, 0.052], wood, { lod: 0 });
    k.box([0, 0.035, zC], [0.006, 0.004, 0.044], 'gun_metal', { lod: 0 });
    if (worn) {
      sideProfile(k, zC, 0.035, [[0.73, 0.035], [0.80, 0.035], [0.79, 0.085], [0.74, 0.085]], 0.028, 'rust', 0);
    }
  }

  // Cutting edge along +Y (y = 0.135 -> 0.175)
  buildCuttingEdge(k, zC, 0.135, 0.175, 0.70, 0.835, 0.007, ctx, { curve: 0.016, notchPos: 0.56 });

  // Curved rear breaching pick along -Y (y = -0.024 down to -0.185)
  sideProfile(k, zC - 0.015, -0.185, [
    [0.734, -0.024],
    [0.795, -0.024],
    [0.715, -0.185],
  ], 0.016, headMat, 2);

  // Steel tip bevel on the pick point (lod 1)
  sideProfile(k, 0.726, -0.185, [
    [0.715, -0.185],
    [0.748, -0.115],
    [0.725, -0.115],
  ], 0.011, edgeMat, 1);

  k.point('strike', [0, 0.175, zC], [0, 1, 0]);
  k.point('back', [0, -0.185, 0.715], [0, -1, 0]);
  k.point('tip', [0, 0.004, 0.84], [0, 0, 1]);
  k.grip('grip_carry', [0, -0.005, 0.42], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, -0.005, 0.42], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, -0.005, 0.42], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 2. FELLING AXE: [0.04, 0.24, 0.9] — curved wood handle, classic bit + flat poll
// -----------------------------------------------------------------------------
function felling_axe(k, p, ctx) {
  const { worn, wood, steel } = ctx;
  const pts = [[0, -0.014, -0.06], [0, 0, 0], [0, -0.006, 0.42], [0, 0.004, 0.835]];
  const rad = [0.0185, 0.0145, 0.014, 0.016];
  buildWoodHandle(k, pts, rad, wood, ctx, { gripL: [0, -0.006, 0.40], guardT0: 0.54, guardT1: 0.74 });

  const zC = 0.77;
  // Classic Dayton / Michigan head web + flat poll on -Y (y = -0.065 to +0.135)
  sideProfile(k, zC, -0.065, [
    [0.725, -0.065],
    [0.805, -0.065],
    [0.835, 0.135],
    [0.70, 0.135],
    [0.72, 0.01],
  ], 0.012, steel, 2);

  // Cheek swell around the eye + poll (lod 1)
  sideProfile(k, zC, -0.058, [
    [0.728, -0.058],
    [0.802, -0.058],
    [0.808, 0.028],
    [0.724, 0.028],
  ], 0.040, steel, 1);

  if (k.lod === 0) {
    k.frustum([0, 0.026, zC], [0.039, 0.109, 0.082], [0.011, 0.132], steel, { lod: 0 });
    k.box([0, -0.067, 0.765], [0.032, 0.006, 0.072], 'metal_dark', { lod: 0 });
    k.box([0, 0.028, zC], [0.020, 0.009, 0.052], wood, { lod: 0 });
    k.box([0, 0.037, zC], [0.006, 0.004, 0.044], 'brass', { lod: 0 });
    if (worn) {
      sideProfile(k, zC, 0.035, [[0.735, 0.035], [0.795, 0.035], [0.788, 0.09], [0.74, 0.09]], 0.028, 'rust', 0);
    }
  }

  buildCuttingEdge(k, zC, 0.135, 0.175, 0.70, 0.835, 0.007, ctx, { curve: 0.016, notchPos: 0.44 });

  k.point('strike', [0, 0.175, zC], [0, 1, 0]);
  k.point('back', [0, -0.067, 0.765], [0, -1, 0]);
  k.point('tip', [0, 0.004, 0.84], [0, 0, 1]);
  k.grip('grip_carry', [0, -0.006, 0.42], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, -0.006, 0.42], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, -0.006, 0.42], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 3. SPLITTING AXE: [0.06, 0.22, 0.86] — stout straight handle, FAT wedge head
// -----------------------------------------------------------------------------
function splitting_axe(k, p, ctx) {
  const { worn, wood, steel } = ctx;
  const pts = [[0, -0.008, -0.06], [0, 0, 0], [0, -0.002, 0.40], [0, 0.002, 0.795]];
  const rad = [0.019, 0.016, 0.0165, 0.018];
  buildWoodHandle(k, pts, rad, wood, { ...ctx, hasGuard: true }, { gripL: [0, -0.002, 0.38], guardT0: 0.56, guardT1: 0.78 });

  const zC = 0.74;
  const lugMat = worn ? 'plastic_orange' : k.pick(['plastic_orange', 'plastic_red', steel], 'maul accent');

  // Heavy sledge poll + fat wedge core (lod 2, 0.062 m wide!)
  k.frustum([0, -0.065, zC], [0.056, 0.095, 0.072], [0.062, 0.078], steel, { lod: 2 });
  k.frustum([0, 0.030, zC], [0.062, 0.095, 0.078], [0.014, 0.096], steel, { lod: 2 });

  // Raised splitting cheek wings / ribs along the sides (lod 1)
  if (k.lod <= 1) {
    k.frustum([0, 0.015, zC], [0.065, 0.075, 0.042], [0.022, 0.052], lugMat, { lod: 1 });
  }

  if (k.lod === 0) {
    k.box([0, -0.069, zC], [0.048, 0.008, 0.064], 'metal_dark', { lod: 0 });
    k.box([0, 0.028, zC], [0.022, 0.008, 0.048], wood, { lod: 0 });
    if (worn) {
      k.box([0, 0.045, zC], [0.054, 0.025, 0.045], 'rust', { lod: 0 });
    }
  }

  // Stout splitting cutting edge (y = 0.125 -> 0.155)
  buildCuttingEdge(k, zC, 0.125, 0.155, 0.692, 0.788, 0.010, ctx, { curve: 0.009, notchPos: 0.5 });

  k.point('strike', [0, 0.155, zC], [0, 1, 0]);
  k.point('back', [0, -0.069, zC], [0, -1, 0]);
  k.point('tip', [0, 0.002, 0.80], [0, 0, 1]);
  k.grip('grip_carry', [0, -0.002, 0.40], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, -0.002, 0.40], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, -0.002, 0.40], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 4. HATCHET: [0.03, 0.17, 0.38] — compact 1-hand curved camp hatchet
// -----------------------------------------------------------------------------
function hatchet(k, p, ctx) {
  const { worn, wood, steel } = ctx;
  const pts = [[0, -0.009, -0.045], [0, 0, 0], [0, -0.003, 0.18], [0, 0.002, 0.33]];
  const rad = [0.015, 0.012, 0.012, 0.0135];
  buildWoodHandle(k, pts, rad, wood, ctx, { gripL: null, guardT0: 0.34, guardT1: 0.56 });

  const zC = 0.285;
  // Compact bearded camp hatchet web (10 mm thick)
  sideProfile(k, zC, -0.042, [
    [0.252, -0.042],
    [0.315, -0.042],
    [0.335, 0.095],
    [0.238, 0.095],
    [0.252, 0.012],
  ], 0.010, steel, 2);

  // Eye cheeks (lod 1)
  sideProfile(k, zC, -0.038, [
    [0.256, -0.038],
    [0.312, -0.038],
    [0.316, 0.022],
    [0.253, 0.022],
  ], 0.030, steel, 1);

  if (k.lod === 0) {
    k.frustum([0, 0.022, zC], [0.029, 0.073, 0.062], [0.009, 0.094], steel, { lod: 0 });
    k.box([0, -0.044, zC], [0.024, 0.005, 0.055], 'metal_dark', { lod: 0 });
    k.box([0, 0.022, zC], [0.015, 0.007, 0.038], wood, { lod: 0 });
    if (worn) {
      sideProfile(k, zC, 0.028, [[0.26, 0.028], [0.305, 0.028], [0.30, 0.068], [0.262, 0.068]], 0.021, 'rust', 0);
    }
  }

  buildCuttingEdge(k, zC, 0.095, 0.128, 0.238, 0.335, 0.005, ctx, { curve: 0.012, notchPos: 0.55 });

  k.point('strike', [0, 0.128, zC], [0, 1, 0]);
  k.point('back', [0, -0.044, zC], [0, -1, 0]);
  k.point('tip', [0, 0.002, 0.335], [0, 0, 1]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 5. CRASH AXE: [0.03, 0.2, 0.38] — full-tang tactical axe, insulated grip, spike back
// -----------------------------------------------------------------------------
function crash_axe(k, p, ctx) {
  const { seg, worn, edgeMat } = ctx;
  const tangMat = worn ? 'metal_dark' : 'gun_metal';
  const gripMat = k.pick(['rubber', 'olive', 'plastic_black'], 'crash grip');

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Flat forged steel full-tang shaft (lod 2)
  k.box([0, -0.013, 0.145], [0.010, 0.026, 0.375], tangMat, { lod: 2 });

  // Chunky insulated molded grip sleeve around grip_r (lod 2)
  k.limb([0, 0, -0.042], [0, 0, 0.155], 0.015, gripMat, { lod: 2, seg: Math.min(seg, 8), rEnd: 0.014 });

  // Ergonomic grip ribs + insulated guard collar + pommel pry tip at LOD0
  if (k.lod === 0) {
    for (let i = 0; i < 4; i++) {
      const zz = -0.022 + i * 0.036;
      k.limb([0, 0, zz], [0, 0, zz + 0.012], 0.016, 'gun_black', { lod: 0, seg: 8 });
    }
    k.limb([0, 0, 0.142], [0, 0, 0.160], 0.0155, 'plastic_yellow', { lod: 0, seg: 8 });
    sideProfile(k, -0.045, -0.014, [
      [-0.042, -0.014],
      [-0.042, 0.014],
      [-0.056, 0.006],
      [-0.056, -0.006],
    ], 0.009, edgeMat, 0);
  }

  const zC = 0.28;
  // Tactical axe head web (lod 2, 11 mm thick)
  sideProfile(k, zC, -0.016, [
    [0.23, -0.016],
    [0.325, -0.016],
    [0.335, 0.088],
    [0.225, 0.088],
  ], 0.011, tangMat, 2);

  // Cheek bolsters + tapered cheek at LOD1/0
  if (k.lod <= 1) {
    sideProfile(k, zC, -0.014, [
      [0.245, -0.014],
      [0.305, -0.014],
      [0.310, 0.028],
      [0.242, 0.028],
    ], 0.028, tangMat, 1);
  }
  if (k.lod === 0) {
    k.frustum([0, 0.026, zC], [0.027, 0.062, 0.065], [0.009, 0.102], tangMat, { lod: 0 });
    for (const zz of [0.255, 0.295]) {
      k.limb([-0.015, 0.005, zz], [0.015, 0.005, zz], 0.0035, 'chrome', { lod: 0, seg: 6 });
    }
    for (let i = 0; i < 3; i++) {
      const yy = 0.032 + i * 0.018;
      sideProfile(k, 0.224, yy, [
        [0.226, yy],
        [0.226, yy + 0.012],
        [0.214, yy + 0.006],
      ], 0.006, edgeMat, 0);
    }
    if (worn) {
      sideProfile(k, zC, 0.03, [[0.25, 0.03], [0.30, 0.03], [0.298, 0.065], [0.252, 0.065]], 0.020, 'rust', 0);
    }
  }

  // Forward cutting edge (+Y)
  buildCuttingEdge(k, zC, 0.088, 0.115, 0.225, 0.335, 0.006, ctx, { curve: 0.008, notchPos: 0.48 });

  // Sharp breaching spike on the back (-Y down to -0.085)
  sideProfile(k, 0.27, -0.085, [
    [0.242, -0.014],
    [0.302, -0.014],
    [0.268, -0.085],
  ], 0.014, tangMat, 2);

  sideProfile(k, 0.27, -0.085, [
    [0.268, -0.085],
    [0.288, -0.045],
    [0.258, -0.045],
  ], 0.008, edgeMat, 1);

  k.point('strike', [0, 0.115, zC], [0, 1, 0]);
  k.point('back', [0, -0.085, 0.268], [0, -1, 0]);
  k.point('tip', [0, 0.0, 0.335], [0, 0, 1]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });
}
