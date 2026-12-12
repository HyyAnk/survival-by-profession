// Spoon, fork & manual crank can opener (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = bowl / tines / head, +Y = up.
export const meta = {
  id: 'cutlery',
  kit: 2,
  group: 'item',
  title: 'Spoon, fork & manual can opener',
  status: 'review',
  author: 'SA2',
  params: {
    variant: { list: ['spoon', 'fork', 'can_opener'] },
    state: { list: ['new', 'worn', 'rusty'] },
  },
  defaults: { variant: 'spoon', state: 'new', seed: 1 },
  anchors: ['grip_r', 'tip'],
  samples: [
    { name: 'spoon (new)', variant: 'spoon', state: 'new', seed: 1 },
    { name: 'fork (new)', variant: 'fork', state: 'new', seed: 2 },
    { name: 'can opener (new)', variant: 'can_opener', state: 'new', seed: 3 },
    { name: 'can opener (rusty)', variant: 'can_opener', state: 'rusty', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';
  const rusty = p.state === 'rusty';
  const metalMat = rusty ? 'rust' : worn ? 'metal' : k.pick(['chrome', 'blade', 'metal'], 'cutlery metal');
  const darkMat = rusty ? 'metal_dark' : 'gun_metal';
  const gripMat = rusty ? 'soot' : k.pick(['plastic_red', 'plastic_black', 'plastic_blue', 'wood_stock'], 'handle grip');
  const hasSleeve = k.chance(0.45, 'cutlery handle sleeve');
  const ctx = { seg, worn, rusty, metalMat, darkMat, gripMat, hasSleeve };
  ({ spoon, fork, can_opener })[p.variant]?.(k, p, ctx);
}

// Contoured flat cutlery handle: z = -0.055 .. +0.068 (12 tris at LOD2)
function drawHandle(k, { metalMat, gripMat, hasSleeve, worn, rusty }) {
  // Flat tapered handle stem (height 3.5 mm >= MIN_PART, width 14 mm at butt -> 7 mm at neck)
  k.poly([
    [-0.007, -0.055],
    [0.007, -0.055],
    [0.004, 0.068],
    [-0.004, 0.068],
  ], -0.0018, 0.0036, metalMat, { lod: 2, solid: false });

  // Optional plastic/wood handle grip scales on rear half (LOD0/1)
  if (hasSleeve) {
    k.box([0, -0.004, -0.015], [0.016, 0.008, 0.080], gripMat, { lod: 1 });
  } else if (k.lod === 0) {
    // Raised stainless handle ridge + rounded pommel bead
    k.limb([0, 0.001, -0.048], [0, 0.001, 0.042], 0.0022, worn || rusty ? 'metal_dark' : 'chrome', { lod: 0, seg: 6 });
    k.ball([0, 0, -0.054], 0.0072, metalMat, { lod: 0, squash: [1.0, 0.45, 0.8] });
  }
}

// -----------------------------------------------------------------------------
// 1. SPOON: [0.04, 0.022, 0.19]
// -----------------------------------------------------------------------------
function spoon(k, p, ctx) {
  const { seg, metalMat, darkMat, worn, rusty } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0.003, 0.135], [0, 0, 1]);

  drawHandle(k, ctx);

  // Curved neck bridge (z = +0.066 .. +0.078)
  k.limb([0, 0, 0.066], [0, -0.001, 0.078], 0.0034, metalMat, { lod: 1, seg: 6 });

  // Oval spoon bowl (z = +0.068 .. +0.135, width 0.038 m -> 20 tris at LOD2)
  k.ball([0, -0.002, 0.101], 0.019, metalMat, {
    lod: 2,
    squash: [1.0, 0.34, 1.80],
    detail: k.lod === 0 ? 1 : 0,
  });

  // Crisp oval spoon rim lip at LOD0 (no intersecting inner polygon)
  if (k.lod === 0) {
    const N = 12;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2;
      const a1 = ((i + 1) / N) * Math.PI * 2;
      k.limb(
        [0.0175 * Math.sin(a0), 0.0024, 0.101 + 0.032 * Math.cos(a0)],
        [0.0175 * Math.sin(a1), 0.0024, 0.101 + 0.032 * Math.cos(a1)],
        0.0018,
        worn || rusty ? darkMat : 'chrome',
        { lod: 0, seg: 6, caps: false }
      );
    }
  }
}

// -----------------------------------------------------------------------------
// 2. FORK: [0.028, 0.018, 0.19]
// -----------------------------------------------------------------------------
function fork(k, p, ctx) {
  const { metalMat, rusty } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0.003, 0.135], [0, 0, 1]);

  drawHandle(k, ctx);

  // Tine shoulder flaring from narrow neck (8 mm) to 25 mm tine bridge (12 tris)
  k.poly([
    [-0.004, 0.068],
    [0.004, 0.068],
    [0.0125, 0.090],
    [-0.0125, 0.090],
  ], -0.0016, 0.0032, metalMat, { lod: 2, solid: false });

  // Four distinct tapered tines (z = 0.088 .. 0.135 -> 32 tris at LOD2)
  const tineMat = rusty ? 'rust' : 'blade';
  for (const tx of [-0.0105, -0.0035, 0.0035, 0.0105]) {
    k.limb([tx, 0.0, 0.088], [tx, 0.0025, 0.135], 0.0018, tineMat, {
      lod: 2,
      seg: 4,
      rEnd: 0.0007,
      caps: false,
    });
  }
}

// -----------------------------------------------------------------------------
// 3. CAN_OPENER: [0.06, 0.03, 0.17]
//    Twin stamped lever handles, cutter/traction wheels & spinning butterfly crank
// -----------------------------------------------------------------------------
function can_opener(k, p, { seg, worn, rusty, metalMat, darkMat, gripMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0, 0.115], [0, 0, 1]);

  const sleeveMat = rusty ? 'soot' : gripMat;
  // Twin lever handles (x = -0.011 and x = +0.011, z = -0.055 .. +0.082 -> 24 tris at LOD2)
  k.box([-0.011, -0.0035, 0.012], [0.010, 0.007, 0.135], worn || rusty ? darkMat : metalMat, { lod: 2, rotY: -4 });
  k.box([0.011, -0.0035, 0.012], [0.010, 0.007, 0.135], worn || rusty ? darkMat : metalMat, { lod: 2, rotY: 4 });

  // Comfort dipped rubber/plastic sleeves on handle ends (round limbs avoid coplanar Z-fighting)
  k.limb([-0.016, 0, -0.056], [-0.012, 0, 0.028], 0.0068, sleeveMat, { lod: 1, seg: Math.min(seg, 8) });
  k.limb([0.016, 0, -0.056], [0.012, 0, 0.028], 0.0068, sleeveMat, { lod: 1, seg: Math.min(seg, 8) });

  // Riveted opener head housing at +Z (z = +0.072 .. +0.114 -> 12 tris at LOD2)
  k.box([0, -0.006, 0.092], [0.028, 0.012, 0.040], metalMat, { lod: 2 });

  // Traction gear wheel + rotary cutting blade disc + pivot rivet (LOD0/1)
  k.cyl([0, -0.010, 0.098], 0.009, 0.004, darkMat, { lod: 1, seg: Math.min(seg, 10) });
  k.cyl([-0.006, 0.006, 0.104], 0.0075, 0.003, rusty ? 'rust' : 'blade', { lod: 0, seg: 10 });
  k.cyl([0, -0.008, 0.082], 0.0045, 0.016, 'chrome', { lod: 0, seg: 8 });

  // Spinning butterfly turning crank on +X side of opener head
  k.joint('crank', { pivot: [0.016, 0, 0.092], axis: [1, 0, 0], kind: 'spin' }, () => {
    k.limb([0.012, 0, 0.092], [0.025, 0, 0.092], 0.0035, darkMat, { lod: 1, seg: 6 });
    k.box([0.028, -0.006, 0.092], [0.006, 0.012, 0.042], sleeveMat, { lod: 2 });
  });
}
