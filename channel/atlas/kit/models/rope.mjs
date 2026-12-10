// Rope / cable coils (kit v2, docs/item-models.md): coil, hank, cable_reel.
// Frame: held item — k.ground(-10), grip_r = [0, 0, 0], +Z = forward, +Y = up.
export const meta = {
  id: 'rope',
  kit: 2,
  group: 'item',
  title: 'Rope / cable coils',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['coil', 'hank', 'cable_reel'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'coil', state: 'new', seed: 1 },
  anchors: ['grip_r', 'end_a'],
  samples: [
    { name: 'rope coil, new', variant: 'coil', state: 'new', seed: 1 },
    { name: 'rope hank, new', variant: 'hank', state: 'new', seed: 2 },
    { name: 'cable reel, new', variant: 'cable_reel', state: 'new', seed: 3 },
    { name: 'cable reel, worn', variant: 'cable_reel', state: 'worn', seed: 4 },
    { name: 'rope coil, worn', variant: 'coil', state: 'worn', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [8, 6, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded palette picks outside any LOD branch so all LODs match deterministically.
  const ropePick = k.pick(['rope', 'tan', 'plastic_orange', 'gun_black'], 'rope material');
  const tiePick = k.pick(['leather', 'plastic_black', 'plastic_red', 'canvas'], 'tie material');
  const cablePick = k.pick(['plastic_orange', 'plastic_yellow', 'gun_black', 'plastic_red'], 'cable material');
  const flangePick = k.pick(['plastic_black', 'metal_dark', 'plastic_blue', 'plastic_red'], 'flange material');

  const wornRope = { rope: 'trunk_dk', tan: 'soil', plastic_orange: 'rust', gun_black: 'soot' };
  const wornCable = { plastic_orange: 'rust', plastic_yellow: 'tan', plastic_red: 'rust', gun_black: 'soot' };

  const ctx = {
    seg,
    worn,
    ropeMat: worn ? (wornRope[ropePick] || ropePick) : ropePick,
    tieMat: worn ? 'soil' : tiePick,
    cableMat: worn ? (wornCable[cablePick] || cablePick) : cablePick,
    flangeMat: worn ? 'metal_dark' : flangePick,
    frameMat: worn ? 'metal_dark' : 'metal',
  };

  ({ coil, hank, cable_reel: cableReel })[p.variant]?.(k, p, ctx);
}

// Helper: closed polygonal loop of smooth k.limb bars with slight miter overlap to close corner seams.
function ringLoop(k, pts, r, mat, o) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ext = Math.min(r * 0.32, len * 0.12) / len;
    const a = [p[0] - dx * ext, p[1] - dy * ext, p[2] - dz * ext];
    const b = [q[0] + dx * ext, q[1] + dy * ext, q[2] + dz * ext];
    k.limb(a, b, r, mat, o);
  }
}

// 1. Flat-lying stacked rope/cable coil (0.35 x 0.12 x 0.35 m), grip_r on the -Z bundle rim.
function coil(k, _p, { seg, worn, ropeMat, tieMat }) {
  const cz = 0.158; // coil centre in +Z so the -Z rim passes cleanly through grip_r = [0, 0, 0]
  const rRope = 0.0135;
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  const ellipsePts = (n, rx, rz, yBase, pitch = 0, phase = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = phase + (i / n) * Math.PI * 2;
      const y = yBase + Math.sin(a * 2) * 0.002 + pitch * Math.sin(a);
      return [rx * Math.sin(a), y, cz - rz * Math.cos(a)];
    });

  // LOD2 core ring (6 segments * 8 tris = 48 tris at LOD2)
  ringLoop(k, ellipsePts(6, 0.148, 0.148, 0.0, 0.002, 0), rRope, ropeMat, {
    lod: 2,
    seg,
    caps: false,
  });

  // LOD2 loose tail exiting smoothly from the +Z front-right rim to end_a (8 tris -> 56 tris total at LOD2)
  const tailStart = [0.074, 0.0, cz + 0.128];
  const tailEnd = [0.118, -0.016, cz + 0.194];
  k.limb(tailStart, tailEnd, 0.0125, ropeMat, { lod: 2, seg, caps: k.lod === 0 });
  k.point('end_a', tailEnd, [0.55, -0.22, 0.80]);

  // LOD1 stacked outer rings (bottom + top)
  ringLoop(k, ellipsePts(10, 0.158, 0.158, -0.041, -0.002, 0.18), rRope, ropeMat, {
    lod: 1,
    seg,
    caps: false,
  });
  ringLoop(k, ellipsePts(10, 0.155, 0.155, 0.041, 0.003, 0.36), rRope, ropeMat, {
    lod: 1,
    seg,
    caps: false,
  });

  // LOD0 dense stacked rings (middle layers + inner turns)
  ringLoop(k, ellipsePts(12, 0.162, 0.160, -0.018, 0.002, 0.08), rRope, ropeMat, {
    lod: 0,
    seg,
    caps: false,
  });
  ringLoop(k, ellipsePts(12, 0.160, 0.158, 0.020, -0.002, 0.25), rRope, ropeMat, {
    lod: 0,
    seg,
    caps: false,
  });
  ringLoop(k, ellipsePts(10, 0.129, 0.129, -0.022, 0.002, 0.1), 0.0125, ropeMat, {
    lod: 0,
    seg: 6,
    caps: false,
  });
  ringLoop(k, ellipsePts(10, 0.127, 0.127, 0.024, -0.002, 0.42), 0.0125, ropeMat, {
    lod: 0,
    seg: 6,
    caps: false,
  });

  // LOD0 smooth lead-in from top ring down to tailStart + whipped tip collar
  k.limb([0.022, 0.041, cz + 0.153], tailStart, 0.0128, ropeMat, { lod: 0, seg, caps: true });
  k.limb([0.106, -0.012, cz + 0.176], [0.115, -0.015, cz + 0.190], 0.0138, tieMat, { lod: 0, seg, caps: true });

  // LOD0 snug 8-point oval binding straps hugging the rope bundle cross-section at +/-120 deg
  for (const ang of [(Math.PI * 2) / 3, -(Math.PI * 2) / 3]) {
    const sx = Math.sin(ang), sz = -Math.cos(ang);
    const rMid = 0.145, rRad = 0.032, yRad = 0.055;
    const strapPts = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const rr = rMid + rRad * Math.cos(a);
      return [sx * rr, yRad * Math.sin(a), cz + sz * rr];
    });
    ringLoop(k, strapPts, 0.0045, tieMat, { lod: 0, seg: 6, caps: true });
  }

  // Worn patina: weathered fray/dirt bands on top & rim
  if (worn) {
    k.limb([-0.08, 0.043, cz - 0.132], [-0.02, 0.043, cz - 0.153], 0.0144, 'soil', { lod: 0, seg: 6 });
    k.limb([0.11, -0.040, cz + 0.112], [0.148, -0.040, cz + 0.055], 0.0144, 'soil', { lod: 0, seg: 6 });
    k.limb([-0.145, 0.018, cz + 0.06], [-0.152, 0.022, cz - 0.01], 0.0144, 'trunk_dk', { lod: 0, seg: 6 });
  }
}

// 2. Upright coiled & cinched rope hank (0.25 x 0.40 x 0.08 m), grip_r at central wrapped waist.
function hank(k, _p, { seg, worn, ropeMat, tieMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  // Smooth cinched oval loop builder: gentle waist at y = 0, full rounded top/bottom lobes.
  const hankLoop = (rx, yTop, yBot, zMid, xWaist) => [
    [0, yTop, zMid],
    [rx * 0.72, yTop * 0.82, zMid],
    [rx, yTop * 0.42, zMid * 0.75],
    [xWaist, 0.032, zMid * 0.45],
    [xWaist, -0.032, zMid * 0.45],
    [rx, yBot * 0.42, zMid * 0.75],
    [rx * 0.72, yBot * 0.82, zMid],
    [0, yBot, zMid],
    [-rx * 0.72, yBot * 0.82, zMid],
    [-rx, yBot * 0.42, zMid * 0.75],
    [-xWaist, -0.032, zMid * 0.45],
    [-xWaist, 0.032, zMid * 0.45],
    [-rx, yTop * 0.42, zMid * 0.75],
    [-rx * 0.72, yTop * 0.82, zMid],
  ];

  // LOD2 core loop (6 segments * 8 tris = 48 tris at LOD2)
  const corePts = [
    [0, 0.188, 0],
    [0.086, 0.095, 0.008],
    [0.086, -0.095, -0.008],
    [0, -0.195, 0],
    [-0.086, -0.095, -0.008],
    [-0.086, 0.095, 0.008],
  ];
  ringLoop(k, corePts, 0.012, ropeMat, { lod: 2, seg, caps: false });

  // LOD2 trailing loose tail from waist down to end_a (8 tris -> 56 tris total at LOD2)
  const tailA = [0.024, -0.036, 0.016];
  const tailB = [0.068, -0.196, 0.032];
  k.limb(tailA, tailB, 0.0105, ropeMat, { lod: 2, seg, caps: k.lod === 0 });
  k.point('end_a', tailB, [0.24, -0.95, 0.18]);

  // LOD1 cinched waist core + outer front & back loops (keeps LOD1 ~352 <= 400 tris)
  // Waist bundle: slender inner rope core + two horizontal tie bands
  k.limb([0, -0.044, 0], [0, 0.044, 0], 0.018, ropeMat, { lod: 1, seg, caps: false });
  k.limb([0, -0.032, 0], [0, -0.012, 0], 0.026, tieMat, { lod: 1, seg, caps: false });
  k.limb([0, 0.012, 0], [0, 0.032, 0], 0.026, tieMat, { lod: 1, seg, caps: false });

  // 8-pt symmetric cinched oval loops for LOD1 (2 * 8 * 12 = 192 tris + 84 LOD2 + 36 waist = 312 <= 400)
  const symLoop8 = (rx, yTop, yBot, zMid, xWaist) => [
    [0, yTop, zMid],
    [rx * 0.90, yTop * 0.56, zMid],
    [xWaist, 0, zMid * 0.45],
    [rx * 0.90, yBot * 0.56, zMid],
    [0, yBot, zMid],
    [-rx * 0.90, yBot * 0.56, zMid],
    [-xWaist, 0, zMid * 0.45],
    [-rx * 0.90, yTop * 0.56, zMid],
  ];
  ringLoop(k, symLoop8(0.098, 0.190, -0.198, 0.024, 0.025), 0.0115, ropeMat, { lod: 1, seg, caps: false });
  ringLoop(k, symLoop8(0.094, 0.186, -0.194, -0.024, 0.025), 0.0115, ropeMat, { lod: 1, seg, caps: false });

  // LOD0 rich 14-point inner & mid rope coils filling out the lobes smoothly
  ringLoop(k, hankLoop(0.095, 0.186, -0.194, 0.014, 0.024), 0.0112, ropeMat, { lod: 0, seg: 6, caps: false });
  ringLoop(k, hankLoop(0.093, 0.184, -0.192, -0.014, 0.024), 0.0112, ropeMat, { lod: 0, seg: 6, caps: false });
  ringLoop(k, hankLoop(0.068, 0.160, -0.168, 0.003, 0.016), 0.0105, ropeMat, { lod: 0, seg: 6, caps: false });

  // Horizontal spiral whipping turns around the central waist
  for (let i = 0; i < 6; i++) {
    const yy = -0.036 + i * 0.0144;
    const pts = Array.from({ length: 8 }, (_, j) => {
      const a = (j / 8) * Math.PI * 2;
      return [0.030 * Math.cos(a), yy + (j / 8) * 0.0035, 0.026 * Math.sin(a)];
    });
    ringLoop(k, pts, 0.0048, tieMat, { lod: 0, seg: 6, caps: false });
  }

  // Whipped end sleeve + optional wear
  k.limb([0.062, -0.178, 0.030], [0.067, -0.192, 0.032], 0.0118, tieMat, { lod: 0, seg, caps: true });
  if (worn) {
    k.limb([-0.072, 0.135, 0.022], [-0.025, 0.178, 0.024], 0.0122, 'soil', { lod: 0, seg: 6 });
    k.limb([0.065, -0.145, -0.022], [0.02, -0.186, -0.024], 0.0122, 'soil', { lod: 0, seg: 6 });
  }
}

// 3. Industrial A-frame portable cable reel (0.40 x 0.40 x 0.30 m), drum spins about X.
function cableReel(k, _p, { seg, worn, cableMat, flangeMat, frameMat }) {
  const cy = -0.225; // drum axle height relative to grip_r = [0, 0, 0]
  const rFlange = 0.146;
  const rCable = 0.122;
  const halfSpan = 0.118; // slightly wider spool so full X span with crank sits ~0.38 m (catalog 0.40 m)

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Fixed A-frame carry structure: top handle bar (lod 2) + upright frame legs (lod 2)
  k.limb([-0.095, 0, 0], [0.095, 0, 0], 0.014, 'rubber', {
    lod: 2,
    seg: [10, 6, 4][k.lod],
    caps: k.lod === 0,
  });
  k.limb([-0.162, -0.37, 0], [-0.092, 0, 0], 0.0095, frameMat, { lod: 2, seg: [8, 6, 4][k.lod], caps: false });
  k.limb([0.162, -0.37, 0], [0.092, 0, 0], 0.0095, frameMat, { lod: 2, seg: [8, 6, 4][k.lod], caps: false });

  // LOD1 tubular A-frame diagonal legs, front/rear skids, and rear crossbar
  for (const sx of [-1, 1]) {
    const xLeg = sx * 0.162;
    k.limb([xLeg, -0.375, -0.13], [xLeg, -0.375, 0.13], 0.010, frameMat, { lod: 1, seg: [8, 6, 4][k.lod], caps: k.lod === 0 });
    k.limb([xLeg, -0.375, -0.115], [xLeg * 0.92, cy, 0], 0.009, frameMat, { lod: 1, seg: [8, 5, 4][k.lod], caps: false });
    k.limb([xLeg, -0.375, 0.115], [xLeg * 0.92, cy, 0], 0.009, frameMat, { lod: 1, seg: [8, 5, 4][k.lod], caps: false });
    // Rubber foot pads at all 4 base corners
    for (const sz of [-1, 1]) {
      k.limb([xLeg, -0.388, sz * 0.125], [xLeg, -0.375, sz * 0.125], 0.013, 'rubber', { lod: 0, seg: 6 });
    }
  }
  // Rear & front lower crossbars + top handle steel shoulders
  k.limb([-0.162, -0.375, -0.12], [0.162, -0.375, -0.12], 0.009, frameMat, { lod: 1, seg: 5, caps: false });
  k.limb([-0.162, -0.375, 0.12], [0.162, -0.375, 0.12], 0.009, frameMat, { lod: 0, seg: 6, caps: false });
  k.limb([-0.098, 0, 0], [-0.080, 0, 0], 0.012, frameMat, { lod: 0, seg: 8 });
  k.limb([0.080, 0, 0], [0.098, 0, 0], 0.012, frameMat, { lod: 0, seg: 8 });
  // Ribbed grip sleeves
  for (const gx of [-0.052, -0.018, 0.018, 0.052]) {
    k.limb([gx - 0.006, 0, 0], [gx + 0.006, 0, 0], 0.016, 'plastic_black', { lod: 0, seg: 8 });
  }

  // Spinning flanged drum (joint 'drum' about X through [0, cy, 0])
  k.joint('drum', { pivot: [0, cy, 0], axis: [1, 0, 0], kind: 'spin' }, () => {
    const drumSeg = [16, 8, 4][k.lod];
    // Wound cable bulk cylinder (hidden ends inside flanges -> caps: false)
    k.limb([-halfSpan, cy, 0], [halfSpan, cy, 0], rCable, cableMat, {
      lod: 2,
      seg: [14, 8, 4][k.lod],
      caps: false,
    });
    // Left & right circular flanges
    k.limb([-halfSpan - 0.014, cy, 0], [-halfSpan, cy, 0], rFlange, flangeMat, { lod: 2, seg: drumSeg });
    k.limb([halfSpan, cy, 0], [halfSpan + 0.014, cy, 0], rFlange, flangeMat, { lod: 2, seg: drumSeg });

    // LOD1 / LOD0 coiled cable turns, center hub bosses, and radial crank handle on +X
    if (k.lod <= 1) {
      const turns = k.lod === 0 ? 9 : 3;
      for (let i = 0; i < turns; i++) {
        const tx = -halfSpan + 0.014 + (i / (turns - 1)) * (halfSpan * 2 - 0.028);
        k.limb([tx - 0.008, cy, 0], [tx + 0.008, cy, 0], rCable + 0.0045, cableMat, {
          lod: 1,
          seg: k.lod === 0 ? 12 : 6,
          caps: k.lod === 0,
        });
      }
      // Radial crank arm from hub out to eccentric grip knob on +X flange
      k.limb([halfSpan + 0.022, cy, 0], [halfSpan + 0.022, cy + 0.095, 0], 0.008, frameMat, { lod: 1, seg: 6, caps: k.lod === 0 });
      k.limb([halfSpan + 0.022, cy + 0.095, 0], [halfSpan + 0.072, cy + 0.095, 0], 0.011, 'rubber', { lod: 1, seg: 6 });
      // Center hub bosses on both sides
      k.limb([-halfSpan - 0.032, cy, 0], [-halfSpan - 0.014, cy, 0], 0.056, 'plastic_black', { lod: 1, seg: 6 });
      k.limb([halfSpan + 0.014, cy, 0], [halfSpan + 0.026, cy, 0], 0.030, frameMat, { lod: 1, seg: 6 });
    }

    // LOD0 duplex outlet face on -X hub + raised sockets & red breaker button (>= 10 mm proud of neighbours)
    k.box([-halfSpan - 0.036, cy - 0.032, 0], [0.012, 0.064, 0.052], 'plastic_white', { lod: 0, skip: ['+x'] });
    k.box([-halfSpan - 0.047, cy - 0.022, -0.014], [0.010, 0.018, 0.018], 'plastic_black', { lod: 0, skip: ['+x'] });
    k.box([-halfSpan - 0.047, cy + 0.004, 0.014], [0.010, 0.018, 0.018], 'plastic_black', { lod: 0, skip: ['+x'] });
    k.box([-halfSpan - 0.047, cy - 0.022, 0.014], [0.010, 0.012, 0.012], 'plastic_red', { lod: 0, skip: ['+x'] });
    // Flange stiffening spoke ribs
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      k.limb([halfSpan + 0.013, cy, 0], [halfSpan + 0.013, cy + 0.125 * Math.cos(a), 0.125 * Math.sin(a)], 0.006, flangeMat, { lod: 0, seg: 4 });
    }
  });

  // Plug lead tail clipped at front crossbar (+Z) ending at end_a
  const plugBase = [0.055, -0.365, 0.115];
  const plugEnd = [0.055, -0.352, 0.148];
  k.limb([0.055, -0.32, 0.075], plugBase, 0.008, cableMat, { lod: 0, seg: 6 });
  k.limb(plugBase, plugEnd, 0.014, 'plastic_black', { lod: 1, seg: 6 });
  k.limb(plugEnd, [0.055, -0.352, 0.156], 0.004, 'brass', { lod: 0, seg: 4 });
  k.point('end_a', [0.055, -0.352, 0.156], [0, 0, 1]);

  // Worn patina on frame & flanges
  if (worn) {
    k.limb([-0.162, -0.375, -0.05], [-0.162, -0.375, 0.03], 0.0112, 'rust', { lod: 0, seg: 6 });
    k.limb([0.162, -0.375, 0.02], [0.162, -0.375, 0.09], 0.0112, 'rust', { lod: 0, seg: 6 });
    k.limb([-halfSpan - 0.018, cy + 0.04, 0.03], [-halfSpan - 0.004, cy + 0.04, 0.03], 0.04, 'soot', { lod: 0, seg: 6 });
  }
}
