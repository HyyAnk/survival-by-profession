// Nails, hardware nail box & wood screws (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = point/front, +Y = up.
export const meta = {
  id: 'fixings',
  kit: 2,
  group: 'item',
  title: 'Nails, nail box & screws',
  status: 'review',
  author: 'SA2',
  params: {
    variant: { list: ['nail', 'nail_box', 'screw'] },
    state: { list: ['new', 'open', 'rusty'] },
  },
  defaults: { variant: 'nail', state: 'new', seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'nail (new)', variant: 'nail', state: 'new', seed: 1 },
    { name: 'nail box (open)', variant: 'nail_box', state: 'open', seed: 2 },
    { name: 'screw (new)', variant: 'screw', state: 'new', seed: 3 },
    { name: 'nail box (closed, rusty)', variant: 'nail_box', state: 'rusty', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const rusty = p.state === 'rusty';
  const open = p.state === 'open';
  const nailMetal = rusty ? 'rust' : k.pick(['metal', 'blade', 'gun_metal'], 'nail steel');
  const screwMetal = rusty ? 'rust' : k.pick(['brass', 'blade', 'gun_black'], 'screw finish');
  const boxLabel = rusty ? 'paper' : k.pick(['plastic_red', 'plastic_yellow', 'plastic_blue', 'accent'], 'box label');
  const boxCard = rusty ? 'trunk_dk' : 'cardboard';
  const ctx = { seg, rusty, open, nailMetal, screwMetal, boxLabel, boxCard };
  ({ nail, nail_box, screw })[p.variant]?.(k, p, ctx);
}

// -----------------------------------------------------------------------------
// 1. NAIL: [0.014, 0.014, 0.10]
//    Carpentry framing nail: flat head at -Z, round shank, tapered diamond tip at +Z
// -----------------------------------------------------------------------------
function nail(k, p, { seg, rusty, nailMetal }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0, 0.060], [0, 0, 1]);

  // Flat circular nail head (-0.040 .. -0.0365) + flared collar (-0.0365 .. -0.031)
  k.limb([0, 0, -0.040], [0, 0, -0.0365], 0.0068, nailMetal, { lod: 2, seg, caps: true });
  k.limb([0, 0, -0.0365], [0, 0, -0.030], 0.0052, nailMetal, { lod: 1, seg, rEnd: 0.0026, caps: false });

  // Smooth round shank (-0.0365 .. +0.048)
  k.limb([0, 0, -0.0365], [0, 0, 0.048], 0.0026, nailMetal, { lod: 2, seg, caps: false });

  // Tapered sharp nail point (+0.048 .. +0.060)
  k.limb([0, 0, 0.048], [0, 0, 0.060], 0.0026, rusty ? 'rust' : 'blade', { lod: 2, seg: Math.min(seg, 6), rEnd: 0.0005, caps: true });

  // Grip ring serrations near head at LOD0
  if (k.lod === 0) {
    for (const zz of [-0.024, -0.018, -0.012]) {
      k.limb([0, 0, zz], [0, 0, zz + 0.0025], 0.0031, rusty ? 'metal_dark' : 'gun_metal', { lod: 0, seg: 8, caps: false });
    }
  }
}

// -----------------------------------------------------------------------------
// 2. NAIL_BOX: [0.12, 0.08, 0.16]
//    Hollow cardboard hardware box with hinged lid (`lid` joint) & nails inside
// -----------------------------------------------------------------------------
function nail_box(k, p, { seg, rusty, open, nailMetal, boxLabel, boxCard }) {
  const w = 0.12, h = 0.08, d = 0.16;
  const cx = -w * 0.5; // grip_r at [0, 0, 0] sits on the +X side rim
  const y0 = -h * 0.5;
  const wallT = 0.004;
  const boxH = 0.068;

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Hollow box shell (56 tris at LOD2 incl. lid)
  k.box([cx, y0, 0], [w, 0.006, d], boxCard, { lod: 2 });
  const frontWall = k.box([cx, y0 + 0.006, d * 0.5 - wallT * 0.5], [w, boxH - 0.006, wallT], boxCard, { lod: 2, skip: ['-y'] });
  k.box([cx, y0 + 0.006, -d * 0.5 + wallT * 0.5], [w, boxH - 0.006, wallT], boxCard, { lod: 2, skip: ['-y'] });
  k.box([cx - w * 0.5 + wallT * 0.5, y0 + 0.006, 0], [wallT, boxH - 0.006, d - wallT * 2], boxCard, { lod: 2, skip: ['+z', '-z', '-y'] });
  k.box([cx + w * 0.5 - wallT * 0.5, y0 + 0.006, 0], [wallT, boxH - 0.006, d - wallT * 2], boxCard, { lod: 2, skip: ['+z', '-z', '-y'] });

  // Plain solid-colour label band on front face (proud 9 mm >= MIN_SEP, zero text)
  k.panel(frontWall, '+z', { y: 0.012, w: w * 0.74, h: 0.036 }, boxLabel, { proud: 0.009, lod: 1 });

  // Cluster of nails resting inside the box (visible when lid opens)
  const nailRows = k.lod === 0 ? 5 : 3;
  const nailCols = k.lod === 0 ? 4 : 2;
  for (let r = 0; r < nailRows; r++) {
    const ny = y0 + 0.014 + r * 0.009;
    for (let c = 0; c < nailCols; c++) {
      const nx = cx - 0.036 + (c / Math.max(1, nailCols - 1)) * 0.072;
      k.limb([nx, ny, -0.056], [nx, ny, 0.052], 0.0028, nailMetal, { lod: 1, seg: 4, caps: true });
      k.limb([nx, ny, -0.058], [nx, ny, -0.053], 0.0052, nailMetal, { lod: 0, seg: 6, caps: true });
    }
  }

  // Hinged cardboard lid on -Z back edge
  k.joint('lid', {
    pivot: [cx, y0 + boxH, -d * 0.5],
    axis: [-1, 0, 0],
    kind: 'hinge',
    min: 0,
    max: 115,
    rest: open ? 105 : 0,
  }, () => {
    k.box([cx, y0 + boxH, 0], [w + 0.004, 0.012, d + 0.004], boxLabel, { lod: 2 });
    k.box([cx, y0 + boxH - 0.006, d * 0.5 + 0.001], [0.026, 0.008, 0.004], boxCard, { lod: 0 });
  });
}

// -----------------------------------------------------------------------------
// 3. SCREW: [0.014, 0.014, 0.09]
//    Countersunk wood screw with coarse spiral/ribbed threads & cross-slot head
// -----------------------------------------------------------------------------
function screw(k, p, { seg, rusty, screwMetal }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('tip', [0, 0, 0.055], [0, 0, 1]);

  // Flat countersunk top face + conical bugle head tapering into shank (-0.035 .. -0.025)
  k.limb([0, 0, -0.035], [0, 0, -0.025], 0.0070, screwMetal, { lod: 2, seg, rEnd: 0.0026, caps: true });

  // Shank (-0.025 .. +0.044) & sharp threaded point (+0.044 .. +0.055)
  k.limb([0, 0, -0.025], [0, 0, 0.044], 0.0025, screwMetal, { lod: 2, seg, caps: false });
  k.limb([0, 0, 0.044], [0, 0, 0.055], 0.0025, screwMetal, { lod: 2, seg: Math.min(seg, 6), rEnd: 0.0005, caps: true });

  // Coarse screw thread ridges along the lower two-thirds of the shank
  const nThreads = k.lod === 0 ? 11 : 6;
  for (let i = 0; i < nThreads; i++) {
    const zt = -0.002 + i * (0.044 / nThreads);
    const tilt = 0.0010;
    const rad = i > nThreads - 3 ? 0.0034 : 0.0043;
    k.limb([0, -0.0004, zt], [0, 0.0004, zt + tilt], rad, rusty ? 'metal_dark' : screwMetal, {
      lod: 1,
      seg: Math.min(seg, 8),
      caps: true,
    });
  }

  // Dark Phillips cross-drive recess on rear head face at LOD0
  if (k.lod === 0) {
    k.box([0, -0.0012, -0.0365], [0.0085, 0.0024, 0.0025], 'gun_black', { lod: 0 });
    k.box([0, -0.0042, -0.0365], [0.0024, 0.0085, 0.0025], 'gun_black', { lod: 0 });
  }
}
