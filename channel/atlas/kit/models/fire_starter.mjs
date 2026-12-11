// Matchbox, wooden match & windproof hinged lighter (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = front/point, +Y = up.
export const meta = {
  id: 'fire_starter',
  kit: 2,
  group: 'item',
  title: 'Matchbox, match & windproof lighter',
  status: 'review',
  author: 'SA2',
  params: {
    variant: { list: ['matchbox', 'match', 'lighter'] },
    state: { list: ['off', 'on', 'worn'] },
  },
  defaults: { variant: 'matchbox', state: 'off', seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'matchbox (off)', variant: 'matchbox', state: 'off', seed: 1 },
    { name: 'matchbox (tray out)', variant: 'matchbox', state: 'on', seed: 2 },
    { name: 'match (lit)', variant: 'match', state: 'on', seed: 3 },
    { name: 'lighter (lit)', variant: 'lighter', state: 'on', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const on = p.state === 'on';
  const worn = p.state === 'worn';
  const sleeveMat = worn ? 'tan' : k.pick(['plastic_red', 'plastic_yellow', 'plastic_blue', 'olive'], 'matchbox colour');
  const lighterMat = worn ? 'metal_dark' : k.pick(['chrome', 'brass', 'gun_black', 'plastic_red'], 'lighter case');
  const ctx = { seg, on, worn, sleeveMat, lighterMat };
  ({ matchbox, match, lighter })[p.variant]?.(k, p, ctx);
}

// -----------------------------------------------------------------------------
// 1. MATCHBOX: [0.036, 0.016, 0.055]
//    Hollow cardboard outer sleeve (soot striker edge) + sliding match tray (`tray` joint)
// -----------------------------------------------------------------------------
function matchbox(k, p, { on, worn, sleeveMat }) {
  const w = 0.036, h = 0.016, d = 0.055, wt = 0.0025;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Hollow outer sleeve (4 walls, open at +Z/-Z -> 38 tris at LOD2; skip +y on inner floor to avoid tray coplanar face)
  k.box([0, h * 0.5 - wt, 0], [w, wt, d], sleeveMat, { lod: 2 });
  k.box([0, -h * 0.5, 0], [w, wt, d], sleeveMat, { lod: 2, skip: ['+y'] });
  k.box([-w * 0.5 + wt * 0.5, -h * 0.5 + wt, 0], [wt, h - wt * 2, d], sleeveMat, { lod: 2, skip: ['+y', '-y'] });
  // +X side wall is the dark abrasive phosphorus striker strip
  k.box([w * 0.5 - wt * 0.5, -h * 0.5 + wt, 0], [wt, h - wt * 2, d], worn ? 'rust' : 'soot', { lod: 2, skip: ['+y', '-y'] });

  // Inner sliding match tray
  k.joint('tray', {
    pivot: [0, 0, 0],
    axis: [0, 0, 1],
    kind: 'slide',
    min: 0,
    max: 0.034,
    rest: on ? 0.026 : 0,
  }, () => {
    const tw = w - wt * 2 - 0.001, td = d - 0.003;
    k.box([0, -h * 0.5 + wt + 0.0005, 0], [tw, 0.0025, td], 'cardboard', { lod: 2, skip: ['-y'] });
    k.box([0, -h * 0.5 + wt + 0.003, td * 0.5 - 0.0015], [tw, 0.0075, 0.0025], 'cardboard', { lod: 1, skip: ['-y'] });
    k.box([0, -h * 0.5 + wt + 0.003, -td * 0.5 + 0.0015], [tw, 0.0075, 0.0025], 'cardboard', { lod: 1, skip: ['-y'] });

    // Row of wooden matchsticks nestled in the tray (LOD0/1)
    const count = k.lod === 0 ? 7 : 3;
    for (let i = 0; i < count; i++) {
      const mx = -0.011 + (i / Math.max(1, count - 1)) * 0.022;
      k.box([mx, -0.0025, -0.002], [0.0024, 0.0024, 0.040], 'wood_light', { lod: 1 });
      k.ball([mx, -0.0012, 0.019], 0.0022, 'plastic_red', { lod: 0, squash: [0.9, 0.9, 1.3] });
    }
  });
}

// -----------------------------------------------------------------------------
// 2. MATCH: [0.008, 0.008, 0.055]
//    Wooden matchstick + phosphorus head + flame anchor
// -----------------------------------------------------------------------------
function match(k, p, { on, worn }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('flame', [0, 0.004, 0.041], [0, 1, 0]);

  // Square wooden matchstick (3 mm × 3 mm >= MIN_PART, z = -0.012 .. +0.038)
  k.box([0, -0.0015, 0.013], [0.003, 0.003, 0.050], worn ? 'trunk_dk' : 'wood_light', { lod: 2 });
  // Rounded phosphorus head at +Z tip (20 tris at LOD2)
  k.ball([0, 0, 0.040], 0.0035, on ? 'soot' : 'plastic_red', { lod: 2, squash: [0.9, 0.9, 1.35] });

  if (on) {
    // Charred neck + glowing emissive flame teardrop
    k.box([0, -0.0016, 0.034], [0.0032, 0.0032, 0.007], 'soot', { lod: 0 });
    k.ball([0, 0.008, 0.041], 0.0048, 'flame', { lod: 1, squash: [0.75, 1.65, 0.75] });
    k.ball([0, 0.006, 0.041], 0.0028, 'lamp_glow', { lod: 0, squash: [0.7, 1.4, 0.7] });
  }
}

// -----------------------------------------------------------------------------
// 3. LIGHTER: [0.038, 0.056, 0.014]
//    Hinged metal windproof lighter (+Y up), chimney, flint wheel, `lid` joint & `flame`
// -----------------------------------------------------------------------------
function lighter(k, p, { seg, on, worn, lighterMat }) {
  const w = 0.038, d = 0.014;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('flame', [0, 0.030, 0], [0, 1, 0]);

  // Lower metal body case (y = -0.022 .. +0.014, 12 tris at LOD2; 1.5 mm gap to lid shows seam when closed)
  k.box([0, -0.022, 0], [w, 0.036, d], lighterMat, { lod: 2 });

  // Inner brass/steel insert rim + windproof chimney + flint spark wheel (LOD0/1)
  k.box([0, 0.014, -0.001], [0.015, 0.013, 0.010], worn ? 'metal_dark' : 'chrome', { lod: 1, skip: ['-y'] });
  k.limb([-0.010, 0.021, -0.002], [-0.010, 0.021, 0.002], 0.0042, 'brass', { lod: 0, seg: 8 }); // flint wheel
  k.limb([0, 0.024, 0], [0, 0.029, 0], 0.0016, 'rope', { lod: 0, seg: 6 }); // braided wick
  // External side hinge barrel visible even when closed
  k.limb([-w * 0.5 - 0.001, 0.011, -0.003], [-w * 0.5 - 0.001, 0.018, -0.003], 0.0024, 'chrome', { lod: 1, seg: 6 });

  if (worn) {
    k.limb([-0.012, -0.018, 0.006], [0.012, -0.018, 0.006], 0.0025, 'soot', { lod: 0, seg: 6 });
  }

  // Hinged flip cap on the -X narrow spine (opens 0 -> 115 deg)
  k.joint('lid', {
    pivot: [-w * 0.5, 0.0155, 0],
    axis: [0, 0, 1],
    kind: 'hinge',
    min: 0,
    max: 115,
    rest: on ? 108 : 0,
  }, () => {
    k.box([0, 0.0155, 0], [w, 0.0185, d], lighterMat, { lod: 2 });
  });

  if (on) {
    k.ball([0, 0.036, 0], 0.0055, 'flame', { lod: 1, squash: [0.75, 1.7, 0.75] });
    k.ball([0, 0.033, 0], 0.0032, 'lamp_glow', { lod: 0, squash: [0.7, 1.4, 0.7] });
  }
}
