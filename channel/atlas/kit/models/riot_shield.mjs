// Riot shield family (kit v2, docs/item-models.md): clear curved polycarbonate shield & round tactical shield.
// Frame: held item — origin = grip_l (left hand vertical grab handle at [0, 0, 0]), +Z = front, +Y = up.
// Left forearm extends toward arm_l cuff (+X behind the shield).
export const meta = {
  id: 'riot_shield',
  kit: 2,
  group: 'weapon',
  title: 'Riot shield',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['clear', 'round'] },
    state: { list: ['new', 'cracked', 'scorched'] },
  },
  defaults: { variant: 'clear', state: 'new', seed: 1 },
  anchors: ['grip_l', 'arm_l', 'front'],
  samples: [
    { name: 'clear, new', variant: 'clear', state: 'new', seed: 1 },
    { name: 'round, new', variant: 'round', state: 'new', seed: 2 },
    { name: 'clear, cracked', variant: 'clear', state: 'cracked', seed: 3 },
    { name: 'clear, scorched', variant: 'clear', state: 'scorched', seed: 4 },
    { name: 'round, cracked', variant: 'round', state: 'cracked', seed: 5 },
    { name: 'round, scorched', variant: 'round', state: 'scorched', seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: keep undersides closed below y = 0
  const seg = [10, 4, 4][k.lod];
  const rim = k.pick(['gun_black', 'metal_dark'], 'rim tone');
  const strap = k.pick(['canvas', 'olive', 'gun_black', 'leather'], 'strap colour');
  const bracket = k.pick(['gun_metal', 'metal_dark'], 'bracket metal');
  const scorched = p.state === 'scorched';
  const ctx = {
    seg,
    rim: scorched ? 'soot' : rim,
    rimTrim: scorched ? 'soot' : rim,
    strap,
    bracket: scorched ? 'soot' : bracket,
    cracked: p.state === 'cracked',
    scorched,
  };
  ({ clear: buildClear, round: buildRound })[p.variant]?.(k, p, ctx);
}

// Shared left-hand vertical grip + rear forearm pad and strap cuff
function drawRearHarness(k, { seg, rimTrim, strap, bracket }, cx, zAt) {
  k.grip('grip_l', [0, 0, 0], [0, 1, 0], [-1, 0, 0]);
  k.grip('grip_carry', [0.22, 0.02, 0.01], [0, 1, 0], [0, 0, -1]);
  k.point('arm_l', [0.18, 0, 0.012], [-1, 0, 0]);
  k.point('mount_back', [cx, 0.02, 0.01], [0, 1, 0], { up: [0, 0, 1] });

  // Vertical grab handle bar at origin (lod 2 so silhouette includes rear grip)
  k.limb([0, -0.078, 0], [0, 0.078, 0], 0.013, 'rubber', { lod: 2, seg, caps: k.lod === 0 });
  if (k.lod === 0) {
    for (const yy of [-0.048, -0.024, 0, 0.024, 0.048]) {
      k.limb([0, yy - 0.004, 0], [0, yy + 0.004, 0], 0.0145, 'plastic_black', { lod: 0, seg: 8 });
    }
    k.ball([0, 0.082, 0], 0.014, rimTrim, { lod: 0 });
    k.ball([0, -0.082, 0], 0.014, rimTrim, { lod: 0 });
  }

  // Top & bottom standoff brackets connecting grab handle to shield inner face
  const zBackHandle = zAt(0) - 0.008;
  k.box([0, 0.068, zBackHandle / 2], [0.022, 0.018, zBackHandle], bracket, { lod: 1 });
  k.box([0, -0.086, zBackHandle / 2], [0.022, 0.018, zBackHandle], bracket, { lod: 1 });
  if (k.lod === 0) {
    k.box([0, 0.052, zBackHandle - 0.005], [0.04, 0.05, 0.01], bracket, { lod: 0 });
    k.box([0, -0.102, zBackHandle - 0.005], [0.04, 0.05, 0.01], bracket, { lod: 0 });
  }

  // Forearm cushion pad seated flush against curved shield back + nylon/leather strap loop around arm_l
  const zPadSeat = zAt(0.22) - 0.004;
  k.box([0.18, -0.05, zPadSeat - 0.009], [0.105, 0.1, 0.018], 'rubber', { lod: 1 });
  const zLoopFront = zPadSeat - 0.012;
  const zLoopBack = -0.004;
  const strapSeg = k.lod === 0 ? 8 : 4;
  // Curved forearm strap cuff (top + back + bottom arcs around arm_l)
  k.limb([0.155, 0.042, zLoopFront], [0.155, 0.036, zLoopBack], 0.007, strap, { lod: 1, seg: strapSeg });
  k.limb([0.155, 0.036, zLoopBack], [0.155, -0.036, zLoopBack], 0.007, strap, { lod: 1, seg: strapSeg });
  k.limb([0.155, -0.036, zLoopBack], [0.155, -0.042, zLoopFront], 0.007, strap, { lod: 1, seg: strapSeg });
  k.limb([0.205, 0.042, zLoopFront], [0.205, 0.036, zLoopBack], 0.007, strap, { lod: 1, seg: strapSeg });
  k.limb([0.205, 0.036, zLoopBack], [0.205, -0.036, zLoopBack], 0.007, strap, { lod: 1, seg: strapSeg });
  k.limb([0.205, -0.036, zLoopBack], [0.205, -0.042, zLoopFront], 0.007, strap, { lod: 1, seg: strapSeg });
  // Strap cross-webbing & buckle at LOD0
  k.limb([0.155, 0.016, zLoopBack], [0.205, 0.016, zLoopBack], 0.008, strap, { lod: 1, seg: strapSeg });
  k.limb([0.155, -0.016, zLoopBack], [0.205, -0.016, zLoopBack], 0.008, strap, { lod: 1, seg: strapSeg });
  if (k.lod === 0) {
    k.box([0.18, -0.012, zLoopBack - 0.003], [0.024, 0.024, 0.007], bracket, { lod: 0 });
  }
}

// Star-shaped radial impact cracks proud of the front (+Z) face
function drawCracks(k, cx, cy, zAt, stars) {
  for (const s of stars) {
    const ox = cx + s.dx, oy = cy + s.dy, oz = zAt(ox) + 0.0035;
    k.ball([ox, oy, oz], 0.007, 'plastic_white', { lod: 1, squash: [1, 1, 0.4] });
    for (let i = 0; i < s.rays.length; i++) {
      const [ang, len] = s.rays[i];
      const lod = i < 5 ? 1 : 0;
      const ex = ox + Math.cos(ang) * len;
      const ey = oy + Math.sin(ang) * len;
      const ez = zAt(ex) + 0.0028;
      if (k.lod === 0) {
        const mx = (ox + ex) * 0.5 + Math.cos(ang + 1.3) * len * 0.07;
        const my = (oy + ey) * 0.5 + Math.sin(ang + 1.3) * len * 0.07;
        const mz = zAt(mx) + 0.0032;
        k.limb([ox, oy, oz], [mx, my, mz], 0.003, 'plastic_white', { lod: 0, seg: 4, caps: false });
        k.limb([mx, my, mz], [ex, ey, ez], 0.0024, 'blade', { lod: 0, seg: 4, caps: false });
        if (i % 2 === 0 && len > 0.09) {
          const fx = mx + Math.cos(ang + 0.45) * len * 0.44;
          const fy = my + Math.sin(ang + 0.45) * len * 0.44;
          k.limb([mx, my, mz], [fx, fy, zAt(fx) + 0.0026], 0.0022, 'plastic_white', { lod: 0, seg: 4, caps: false });
        }
      } else {
        k.limb([ox, oy, oz], [ex, ey, ez], 0.0028, 'plastic_white', { lod, seg: 4, caps: false });
      }
    }
    // Concentric inner fracture web at LOD0
    if (k.lod === 0 && s.ringR > 0) {
      const N = 7;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2 + 0.2, a1 = ((i + 1) / N) * Math.PI * 2 + 0.2;
        const px0 = ox + Math.cos(a0) * s.ringR, py0 = oy + Math.sin(a0) * s.ringR;
        const px1 = ox + Math.cos(a1) * s.ringR, py1 = oy + Math.sin(a1) * s.ringR;
        k.limb([px0, py0, zAt(px0) + 0.0028], [px1, py1, zAt(px1) + 0.0028], 0.0022, 'blade', { lod: 0, seg: 4, caps: false });
      }
    }
  }
}

// Organic clustered soot burn/smoke patches proud of the front (+Z) face
function drawScorch(k, cx, cy, zAt, blobs) {
  const detail = k.lod === 0 ? 1 : 0;
  for (const b of blobs) {
    const bx = cx + b.dx, by = cy + b.dy, bz = zAt(bx) + 0.003;
    k.ball([bx, by, bz], b.r, 'soot', { lod: b.lod ?? 1, detail, squash: [b.sx, b.sy, b.sz] });
  }
}

// Variant 1: curved rectangular clear polycarbonate riot shield (0.60 × 1.00 × 0.08 m)
function buildClear(k, p, ctx) {
  const { seg, rim, rimTrim, bracket, cracked, scorched } = ctx;
  const cx = 0.09, W = 0.584, y0 = -0.445, H = 0.99, y1 = y0 + H;
  const zCenter = 0.056, curve = 0.03, thick = 0.01;
  const zAt = (x) => zCenter - curve * Math.pow((x - cx) / (W / 2), 2);

  k.point('front', [cx, 0.05, zCenter + 0.004], [0, 0, 1]);
  drawRearHarness(k, ctx, cx, zAt);

  // 5-strip curved clear polycarbonate body (lod 2 = 40 tris)
  const N = 5;
  const xs = Array.from({ length: N + 1 }, (_, i) => cx - W / 2 + (i / N) * W);
  for (let i = 0; i < N; i++) {
    const xa = xs[i], xb = xs[i + 1];
    const za = zAt(xa), zb = zAt(xb);
    k.poly(
      [[xa, za], [xb, zb], [xb, zb - thick], [xa, za - thick]],
      y0,
      H,
      'glass_clear',
      { lod: 2, skip: ['+y', '-y'] },
    );
  }

  // Left and right dark rubber edge rims (lod 2: seg 4, caps false = 8 tris each)
  const zEdge = zAt(xs[0]) - thick / 2;
  k.limb([xs[0], y0, zEdge], [xs[0], y1, zEdge], 0.011, rim, { lod: 2, seg, caps: false });
  k.limb([xs[N], y0, zEdge], [xs[N], y1, zEdge], 0.011, rim, { lod: 2, seg, caps: false });

  // Central upper viewport band bar (lod 2: 8 tris -> total LOD2 = 72 tris <= 80)
  const vyTop = 0.37, vyBot = 0.21;
  const mid = Math.floor(N / 2);
  k.limb([xs[mid], vyTop, zAt(xs[mid]) + 0.002], [xs[mid + 1], vyTop, zAt(xs[mid + 1]) + 0.002], 0.013, rim, { lod: 2, seg, caps: false });

  // Top & bottom curved dark perimeter rims + outer viewport frame bars (lod 1 & 0)
  for (let i = 0; i < N; i++) {
    const xa = xs[i], xb = xs[i + 1];
    const zaMid = zAt(xa) - thick / 2, zbMid = zAt(xb) - thick / 2;
    k.limb([xa, y1, zaMid], [xb, y1, zbMid], 0.012, rim, { lod: 1, seg, caps: k.lod === 0 });
    k.limb([xa, y0, zaMid], [xb, y0, zbMid], 0.012, rim, { lod: 1, seg, caps: k.lod === 0 });

    // Viewport top & bottom dark band across the face
    const zva = zAt(xa) + 0.002, zvb = zAt(xb) + 0.002;
    if (i !== mid) k.limb([xa, vyTop, zva], [xb, vyTop, zvb], 0.013, rim, { lod: 1, seg, caps: k.lod === 0 });
    k.limb([xa, vyBot, zva], [xb, vyBot, zvb], 0.013, rim, { lod: 1, seg, caps: k.lod === 0 });
  }

  // Vertical struts framing the central eye window
  for (const sx of [xs[1], xs[4]]) {
    const sz = zAt(sx) + 0.002;
    k.limb([sx, vyBot, sz], [sx, vyTop, sz], 0.011, rimTrim, { lod: 1, seg: Math.min(seg, 6), caps: false });
  }
  if (k.lod === 0) {
    // Seamless corner & rim bend spheres
    for (const yy of [y0, y1]) {
      for (const xx of xs) k.ball([xx, yy, zAt(xx) - thick / 2], 0.012, rim, { lod: 0 });
    }
    // Rivet heads along viewport & rim
    for (const yy of [vyTop, vyBot]) {
      for (let i = 0; i <= N; i++) {
        const rx = xs[i];
        k.ball([rx, yy, zAt(rx) + 0.014], 0.0045, bracket, { lod: 0, squash: [1, 1, 0.5] });
      }
    }
    // Subtle lower transverse stiffening rib
    for (let i = 1; i < N - 1; i++) {
      const xa = xs[i], xb = xs[i + 1];
      k.limb([xa, -0.22, zAt(xa) + 0.001], [xb, -0.22, zAt(xb) + 0.001], 0.0055, rimTrim, { lod: 0, seg: 6, caps: true });
    }
  }

  if (cracked) {
    drawCracks(k, cx, 0.05, zAt, [
      {
        dx: 0.03, dy: 0.24, ringR: 0.042,
        rays: [
          [0.2, 0.17], [0.95, 0.13], [1.75, 0.12], [2.45, 0.2],
          [3.15, 0.16], [3.95, 0.24], [4.85, 0.18], [5.6, 0.15],
        ],
      },
      {
        dx: -0.07, dy: -0.14, ringR: 0.028,
        rays: [[0.35, 0.13], [1.55, 0.14], [2.75, 0.11], [4.05, 0.15], [5.25, 0.12]],
      },
    ]);
  }
  if (scorched) {
    drawScorch(k, cx, 0.05, zAt, [
      { dx: -0.09, dy: -0.1, r: 0.12, sx: 0.95, sy: 1.5, sz: 0.038, lod: 1 },
      { dx: -0.01, dy: 0.08, r: 0.11, sx: 1.35, sy: 1.05, sz: 0.04, lod: 1 },
      { dx: 0.07, dy: 0.22, r: 0.09, sx: 1.45, sy: 0.85, sz: 0.045, lod: 1 },
      { dx: -0.14, dy: -0.26, r: 0.08, sx: 1.1, sy: 1.25, sz: 0.045, lod: 0 },
      { dx: 0.12, dy: 0.02, r: 0.065, sx: 1.2, sy: 0.8, sz: 0.05, lod: 0 },
    ]);
  }
}

// Variant 2: round curved polycarbonate tactical/riot shield (0.60 × 0.60 × 0.08 m)
function buildRound(k, p, ctx) {
  const { seg, rim, rimTrim, bracket, cracked, scorched } = ctx;
  const cx = 0.09, cy = 0.0, R = 0.288;
  const zBack = 0.044, zFront = 0.056;
  const zAt = (x) => zFront - 0.005 * Math.pow((x - cx) / R, 2);

  k.point('front', [cx, cy, zFront + 0.004], [0, 0, 1]);
  drawRearHarness(k, ctx, cx, zAt);

  // Circular polycarbonate body (seg: 16 near, 12 mid, 8 far -> 28 tris at LOD2)
  const discSeg = [16, 12, 8][k.lod];
  k.limb([cx, cy, zBack], [cx, cy, zFront], R, 'glass_clear', { lod: 2, seg: discSeg, rEnd: R - 0.008 });

  // Horizontal dark viewport band bars (lod 2: 2 × 8 = 16 tris -> total LOD2 = 52 tris <= 80)
  const vyTop = 0.155, vyBot = 0.035;
  const xSpanTop = Math.sqrt(Math.max(0.01, R * R - vyTop * vyTop)) - 0.004;
  const xSpanBot = Math.sqrt(Math.max(0.01, R * R - vyBot * vyBot)) - 0.004;
  k.limb([cx - xSpanTop, vyTop, zFront + 0.001], [cx + xSpanTop, vyTop, zFront + 0.001], 0.013, rim, { lod: 2, seg, caps: false });
  k.limb([cx - xSpanBot, vyBot, zFront + 0.001], [cx + xSpanBot, vyBot, zFront + 0.001], 0.013, rim, { lod: 2, seg, caps: false });

  // Seamless circular dark perimeter bumper ring (lod 1: matches discSeg at LOD0=16, LOD1=12)
  const rimSeg = k.lod === 0 ? 16 : 12;
  const zRim = (zBack + zFront) * 0.5;
  for (let i = 0; i < rimSeg; i++) {
    const a0 = (i / rimSeg) * Math.PI * 2 - 0.025;
    const a1 = ((i + 1) / rimSeg) * Math.PI * 2 + 0.025;
    k.limb(
      [cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, zRim],
      [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, zRim],
      0.015,
      rim,
      { lod: 1, seg: Math.min(seg, 8), caps: false },
    );
  }

  // Viewport vertical struts framing the eye slit
  for (const sx of [cx - 0.145, cx + 0.145]) {
    k.limb([sx, vyBot, zFront + 0.001], [sx, vyTop, zFront + 0.001], 0.011, rimTrim, { lod: 1, seg: Math.min(seg, 6), caps: false });
  }

  if (k.lod === 0) {
    // Perimeter bolt studs & viewport rivets
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      k.ball([cx + Math.cos(a) * (R - 0.022), cy + Math.sin(a) * (R - 0.022), zFront + 0.001], 0.005, bracket, { lod: 0, squash: [1, 1, 0.5] });
    }
    for (const sx of [cx - 0.19, cx - 0.145, cx + 0.145, cx + 0.19]) {
      k.ball([sx, vyTop, zFront + 0.012], 0.0045, bracket, { lod: 0, squash: [1, 1, 0.5] });
      k.ball([sx, vyBot, zFront + 0.012], 0.0045, bracket, { lod: 0, squash: [1, 1, 0.5] });
    }
  }

  if (cracked) {
    drawCracks(k, cx, cy, zAt, [
      {
        dx: 0.03, dy: 0.09, ringR: 0.035,
        rays: [
          [0.15, 0.15], [0.95, 0.13], [1.8, 0.11], [2.55, 0.17],
          [3.3, 0.14], [4.15, 0.19], [5.05, 0.16], [5.75, 0.12],
        ],
      },
      {
        dx: -0.08, dy: -0.11, ringR: 0.022,
        rays: [[0.5, 0.09], [1.9, 0.08], [3.2, 0.1], [4.6, 0.09]],
      },
    ]);
  }
  if (scorched) {
    drawScorch(k, cx, cy, zAt, [
      { dx: -0.06, dy: -0.05, r: 0.1, sx: 1.0, sy: 1.35, sz: 0.04, lod: 1 },
      { dx: 0.04, dy: 0.08, r: 0.095, sx: 1.3, sy: 0.9, sz: 0.042, lod: 1 },
      { dx: 0.09, dy: 0.17, r: 0.07, sx: 1.25, sy: 0.75, sz: 0.05, lod: 1 },
      { dx: -0.1, dy: -0.14, r: 0.065, sx: 1.1, sy: 1.0, sz: 0.055, lod: 0 },
    ]);
  }
}
