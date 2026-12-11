// Lumber planks, pallet boards & plywood sheets (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], length along +Z, height along +Y, thickness along X.
export const meta = {
  id: 'plank',
  kit: 2,
  group: 'item',
  title: 'Planks, pallet boards & plywood',
  status: 'review',
  author: 'SA2',
  params: {
    variant: { list: ['plank', 'pallet_board', 'plywood'] },
    state: { list: ['new', 'worn', 'broken'] },
  },
  defaults: { variant: 'plank', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'grip_carry', 'mount_back', 'nail_1', 'nail_2', 'nail_3', 'nail_4'],
  samples: [
    { name: 'plank (new)', variant: 'plank', state: 'new', seed: 1 },
    { name: 'pallet board (worn)', variant: 'pallet_board', state: 'worn', seed: 2 },
    { name: 'plywood sheet (new)', variant: 'plywood', state: 'new', seed: 3 },
    { name: 'plank (broken)', variant: 'plank', state: 'broken', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [10, 6, 4][k.lod];
  const worn = p.state === 'worn';
  const broken = p.state === 'broken';
  const freshWood = k.pick(['wood_light', 'wood', 'tan'], 'plank wood');
  const agedWood = k.pick(['wood', 'wood_stock', 'trunk_dk'], 'aged wood');
  const woodMat = worn || broken ? agedWood : freshWood;
  const trimMat = worn || broken ? 'trunk_dk' : 'wood_stock';
  const ctx = { seg, worn, broken, woodMat, trimMat };
  ({ plank, pallet_board, plywood })[p.variant]?.(k, p, ctx);
}

// Helper: wooden knot / grain dot on +X / -X faces (limb avoids coplanar box faces)
function addWoodKnots(k, xThick, knots, mat, seg) {
  for (const [ky, kz, kr] of knots) {
    k.limb([-xThick * 0.52, ky, kz], [xThick * 0.52, ky, kz], kr, mat, { lod: 0, seg: Math.min(seg, 8) });
  }
}

// -----------------------------------------------------------------------------
// 1. PLANK: [0.032, 0.15, 1.20]
// -----------------------------------------------------------------------------
function plank(k, p, { seg, worn, broken, woodMat, trimMat }) {
  const t = 0.032, h = 0.15, z0 = -0.25, z1 = 0.95, len = z1 - z0, zc = (z0 + z1) * 0.5;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.52], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, zc], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, zc], [0, 0, 1], { up: [1, 0, 0] });
  k.point('nail_1', [t * 0.5, 0.045, -0.18], [1, 0, 0]);
  k.point('nail_2', [t * 0.5, -0.045, -0.18], [1, 0, 0]);
  k.point('nail_3', [t * 0.5, 0.045, 0.88], [1, 0, 0]);
  k.point('nail_4', [t * 0.5, -0.045, 0.88], [1, 0, 0]);

  if (broken) {
    // Snapped board in two angled halves with separated splinters in the break gap
    k.box([0, -h * 0.5, 0.01], [t, h, 0.52], woodMat, { lod: 2 });
    k.box([0.008, -h * 0.5 - 0.015, 0.72], [t, h, 0.48], woodMat, { lod: 2, rotY: 5 });
    // Jagged wooden splinters protruding from both broken ends (separated in Z, angled to match)
    k.profile([0, -0.04, 0.27], [[-0.01, 0], [0.06, 0.02], [0.01, 0.055]], t * 0.72, trimMat, { lod: 1, rotY: -90 });
    k.profile([0.004, 0.015, 0.27], [[-0.01, 0], [0.05, 0.025], [0.0, 0.05]], t * 0.65, woodMat, { lod: 0, rotY: -90 });
    k.profile([0.008, -0.055, 0.48], [[0.01, 0], [-0.06, 0.03], [0.01, 0.06]], t * 0.7, trimMat, { lod: 1, rotY: -85 });
  } else {
    // Main milled timber plank + butted end-grain caps (0 coplanar overlap, 32 tris at LOD2)
    k.box([0, -h * 0.5, zc], [t, h, len - 0.06], woodMat, { lod: 2 });
    k.box([0, -h * 0.5, z0 + 0.015], [t, h, 0.03], trimMat, { lod: 2, skip: ['+z'] });
    k.box([0, -h * 0.5, z1 - 0.015], [t, h, 0.03], trimMat, { lod: 2, skip: ['-z'] });
    if (k.lod === 0) {
      addWoodKnots(k, t, [[-0.02, 0.14, 0.014], [0.025, 0.62, 0.011]], trimMat, seg);
      if (worn) {
        // Dark weather streaks / nail holes from prior use
        for (const [ny, nz] of [[0.045, -0.18], [-0.045, -0.18], [0.045, 0.88], [-0.045, 0.88]]) {
          k.limb([-t * 0.52, ny, nz], [t * 0.52, ny, nz], 0.0035, 'soot', { lod: 0, seg: 6 });
        }
      }
    }
  }
}

// -----------------------------------------------------------------------------
// 2. PALLET_BOARD: [0.065, 0.28, 0.96]
//    Three spaced deck slats (+X) nailed across two transverse stringers (-X)
// -----------------------------------------------------------------------------
function pallet_board(k, p, { seg, worn, broken, woodMat, trimMat }) {
  const z0 = -0.20, z1 = 0.76, len = z1 - z0, zc = (z0 + z1) * 0.5;
  const slatT = 0.022, slatH = 0.078, runnerT = 0.043, runnerD = 0.075;
  const slatYs = [-0.101, 0, 0.101];
  const stringerZs = [-0.11, 0.67];

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.48], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, zc], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, zc], [0, 0, 1], { up: [1, 0, 0] });
  k.point('nail_1', [slatT * 0.5, 0.101, -0.11], [1, 0, 0]);
  k.point('nail_2', [slatT * 0.5, -0.101, -0.11], [1, 0, 0]);
  k.point('nail_3', [slatT * 0.5, 0.101, 0.67], [1, 0, 0]);
  k.point('nail_4', [slatT * 0.5, -0.101, 0.67], [1, 0, 0]);

  // Two transverse stringer blocks behind slats (x: -0.054 .. -0.011, skipping +x hidden against slats -> 10 tris each)
  for (const sz of stringerZs) {
    k.box([-slatT * 0.5 - runnerT * 0.5, -0.14, sz], [runnerT, 0.28, runnerD], trimMat, { lod: 2, skip: ['+x'] });
  }

  // Three spaced deck slats (x: -0.011 .. +0.011; broken bottom slat snapped short at LOD2, angled tip at LOD1)
  for (let i = 0; i < slatYs.length; i++) {
    const sy = slatYs[i];
    if (broken && i === 0) {
      k.box([0, sy - slatH * 0.5, -0.01], [slatT, slatH, 0.38], woodMat, { lod: 2 });
      k.box([0.004, sy - slatH * 0.5, 0.58], [slatT, slatH, 0.32], woodMat, { lod: 1, rotY: -6 });
      k.profile([0, sy - 0.02, 0.18], [[0, 0], [0.06, 0.015], [0, 0.04]], slatT * 0.7, trimMat, { lod: 1, rotY: -90 });
    } else {
      k.box([0, sy - slatH * 0.5, zc], [slatT, slatH, len], woodMat, { lod: 2 });
    }
  }

  // Detail at LOD0/1: steel nail heads + mid cross brace + knot rings
  if (k.lod <= 1) {
    k.box([-slatT * 0.5 - runnerT * 0.5, -0.14, zc], [runnerT, 0.28, 0.065], trimMat, { lod: 1, skip: ['+x'] });
    for (const sz of stringerZs) {
      for (const sy of slatYs) {
        for (const dy of [-0.018, 0.018]) {
          k.limb([slatT * 0.45, sy + dy, sz], [slatT * 0.58, sy + dy, sz], 0.0038, worn ? 'rust' : 'gun_black', { lod: 0, seg: 6 });
        }
      }
    }
  }
  if (k.lod === 0) {
    addWoodKnots(k, slatT, [[0.101, 0.26, 0.012], [0.0, 0.42, 0.010]], trimMat, seg);
  }
}

// -----------------------------------------------------------------------------
// 3. PLYWOOD: [0.022, 0.60, 0.90]
//    Wide laminated construction sheet
// -----------------------------------------------------------------------------
function plywood(k, p, { seg, worn, broken, woodMat, trimMat }) {
  const t = 0.022, h = 0.60, z0 = -0.18, z1 = 0.72, len = z1 - z0, zc = (z0 + z1) * 0.5;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.54], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, zc], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, zc], [0, 0, 1], { up: [1, 0, 0] });
  k.point('nail_1', [t * 0.5, 0.24, -0.12], [1, 0, 0]);
  k.point('nail_2', [t * 0.5, -0.24, -0.12], [1, 0, 0]);
  k.point('nail_3', [t * 0.5, 0.24, 0.66], [1, 0, 0]);
  k.point('nail_4', [t * 0.5, -0.24, 0.66], [1, 0, 0]);

  if (broken) {
    // Corner sheared off + diagonal crack split
    k.box([0, -0.30, 0.14], [t, 0.60, 0.64], woodMat, { lod: 2 });
    k.box([0.004, -0.30, 0.59], [t, 0.42, 0.26], woodMat, { lod: 2, rotY: 4 });
    k.profile([0, 0.12, 0.46], [[0, 0], [0.10, 0.04], [0.02, 0.12]], t * 0.8, trimMat, { lod: 1, rotY: -90 });
  } else {
    // Core sheet + butted top/bottom laminated ply edge bands (zero coplanar overlap, 32 tris at LOD2)
    k.box([0, -0.275, zc], [t, 0.55, len], woodMat, { lod: 2 });
    k.box([0, 0.275, zc], [t, 0.025, len], trimMat, { lod: 2, skip: ['-y'] });
    k.box([0, -0.300, zc], [t, 0.025, len], trimMat, { lod: 2, skip: ['+y'] });
  }

  // Corner batten braces & grain knots at LOD0 (stood proud >= 10 mm so never coplanar)
  if (k.lod === 0) {
    addWoodKnots(k, t, [[-0.12, 0.10, 0.020], [0.14, 0.48, 0.016], [-0.04, 0.34, 0.013]], trimMat, seg);
    if (worn) {
      k.limb([-t * 0.52, 0.06, 0.26], [t * 0.52, 0.06, 0.26], 0.028, 'soot', { lod: 0, seg: 8 });
    }
  }
}
