// Post-apocalypse infrastructure & checkpoint ruins (D3, docs/world-disaster.md):
// 5 pieces × 4 distinct variants ('a'..'d', or 'auto' picked deterministically by seed):
//   checkpoint_ruin, fallen_pole, burnt_tree, broken_hydrant, looted_shelf

export const meta = {
  id: 'apocalypse_infra',
  kit: 1,
  group: 'prop',
  title: 'Post-apocalypse street infrastructure and checkpoint ruins',
  status: 'approved',
  author: 'antigravity',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['fallen_pole', 'broken_hydrant', 'burnt_tree', 'looted_shelf', 'checkpoint_ruin'],
  footprint: [7.2, 7.2],
  params: {
    piece: { any: 'pieces' },
    variant: { list: ['auto', 'a', 'b', 'c', 'd'] },
  },
  defaults: { piece: 'checkpoint_ruin', variant: 'auto', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'checkpoint ruin', piece: 'checkpoint_ruin', variant: 'auto', seed: 4 },
    { name: 'checkpoint barriers (a)', piece: 'checkpoint_ruin', variant: 'a', seed: 1 },
    { name: 'checkpoint canopy tent (b)', piece: 'checkpoint_ruin', variant: 'b', seed: 2 },
    { name: 'checkpoint riot blockade (c)', piece: 'checkpoint_ruin', variant: 'c', seed: 3 },
    { name: 'checkpoint trailer roadblock (d)', piece: 'checkpoint_ruin', variant: 'd', seed: 5 },
    { name: 'fallen streetlamp (a)', piece: 'fallen_pole', variant: 'a', seed: 2 },
    { name: 'fallen signal mast (b)', piece: 'fallen_pole', variant: 'b', seed: 6 },
    { name: 'fallen wood pole (c)', piece: 'fallen_pole', variant: 'c', seed: 8 },
    { name: 'uprooted gantry pole (d)', piece: 'fallen_pole', variant: 'd', seed: 9 },
    { name: 'burnt boulevard tree (a)', piece: 'burnt_tree', variant: 'a', seed: 7 },
    { name: 'burnt snapped tree (b)', piece: 'burnt_tree', variant: 'b', seed: 11 },
    { name: 'burnt gnarled tree (c)', piece: 'burnt_tree', variant: 'c', seed: 13 },
    { name: 'broken hydrant (a)', piece: 'broken_hydrant', variant: 'a', seed: 5 },
    { name: 'sheared hydrant & curb (b)', piece: 'broken_hydrant', variant: 'b', seed: 12 },
    { name: 'looted gondola shelf (a)', piece: 'looted_shelf', variant: 'a', seed: 3 },
    { name: 'overturned cafe set (b)', piece: 'looted_shelf', variant: 'b', seed: 14 },
    { name: 'toppled beverage cooler (c)', piece: 'looted_shelf', variant: 'c', seed: 15 },
    { name: 'smashed market stall (d)', piece: 'looted_shelf', variant: 'd', seed: 16 },
  ],
};

const O = { solid: false };

// Local 2D tilt (around Z in X-Y plane) + 3D yaw (around Y matching kit.mjs)
function rot2(x, y, deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}
function toWorld(ox, oy, oz, yawDeg, tiltDeg, x, y, z) {
  const [tx, ty] = rot2(x, y, tiltDeg);
  const a = (yawDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [ox + tx * c + z * s, oy + ty, oz - tx * s + z * c];
}
function tiltedRect(x0, x1, y0, y1, tiltDeg) {
  return [
    rot2(x0, y0, tiltDeg),
    rot2(x1, y0, tiltDeg),
    rot2(x1, y1, tiltDeg),
    rot2(x0, y1, tiltDeg),
  ];
}
// Place a tilted box using k.profile (extruded along local Z, rotated by tiltDeg around Z, then yawDeg around Y)
function tiltedSlab(k, ox, oy, oz, yawDeg, tiltDeg, x0, x1, y0, y1, z0, z1, mat, o = {}) {
  const zc = (z0 + z1) / 2, d = Math.max(0.022, z1 - z0);
  const a = (yawDeg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
  return k.profile([ox + zc * s, oy, oz + zc * c], tiltedRect(x0, x1, y0, y1, tiltDeg), d, mat, { rotY: yawDeg, ...O, ...o });
}

export function build(k, p) {
  const piece = p.piece || 'checkpoint_ruin';
  const near = k.lod === 0;
  const variant = ['a', 'b', 'c', 'd'].includes(p.variant)
    ? p.variant
    : k.pick(['a', 'b', 'c', 'd'], 'variant');
  const rr = Array.from({ length: 48 }, () => k.rng());
  const pickR = (arr, i) => arr[Math.floor(rr[i % rr.length] * arr.length) % arr.length];

  // =========================================================================
  // 1. CHECKPOINT_RUIN
  // =========================================================================
  if (piece === 'checkpoint_ruin') {
    const sg = near ? 8 : 5;
    const mir = rr[3] < 0.5 ? 1 : -1;
    const jersey = (at, rotY, len = 2.05, chipped = false, haz = true, lod = 1) => {
      const h = 0.82;
      const pts = [[-0.30, 0], [0.30, 0], [0.18, 0.24], [0.10, h], [-0.10, h], [-0.18, 0.24]];
      k.profile(at, pts, len, 'concrete', { lod, rotY: rotY + 90, ...O });
      if (near && haz) {
        // Yellow/orange reflective hazard cap proud above top (y = 0.78..0.85, clear of 0.82 top face)
        k.box([at[0], at[1] + 0.79, at[2]], [len * 0.65, 0.06, 0.16], chipped ? 'plastic_orange' : 'plastic_yellow', { lod: 0, rotY, ...O });
      }
      if (near && chipped) {
        const a = (rotY * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
        const ex = at[0] + ca * (len * 0.48), ez = at[2] - sa * (len * 0.48);
        for (let i = 0; i < 3; i++) {
          const ry = 0.26 + i * 0.20;
          k.limb([ex, at[1] + ry, ez], [ex + ca * (0.24 + rr[i] * 0.14), at[1] + ry + (rr[i + 3] - 0.4) * 0.14, ez - sa * (0.24 + rr[i] * 0.14)], 0.015, i % 2 ? 'rust' : 'metal_dark', { lod: 0, seg: 4, caps: false });
        }
      }
    };

    const sandbag = (at, rotY, mat, lod, tiltZ = 0) => {
      k.ball(at, 0.22, mat, { lod, detail: 0, squash: [1.45, 0.54, 0.92], rotY, rotZ: tiltZ, ...O });
    };

    const ammoCrate = (at, rotY, open) => {
      const h = open ? 0.30 : 0.25;
      k.box(at, [0.74, h, 0.38], 'olive', { lod: 1, rotY, ...O });
      if (open) {
        // Propped-open lid resting on rear edge, clear of ground and body
        tiltedSlab(k, at[0], at[1] + 0.315, at[2], rotY, 0, -0.37, 0.37, 0.0, 0.045, -0.34, 0.02, 'olive', { lod: 0 });
        if (near) {
          for (let i = 0; i < 3; i++) {
            const dx = (i - 1) * 0.18;
            const p0 = toWorld(at[0], at[1] + 0.30, at[2], rotY, 0, dx, 0, 0.06);
            k.cyl(p0, 0.042, 0.14, i % 2 ? 'brass' : 'steel_green', { lod: 0, seg: 6, ...O });
          }
        }
      } else if (near) {
        k.box([at[0], at[1] + h + 0.012, at[2]], [0.78, 0.05, 0.42], 'steel_green', { lod: 0, rotY, ...O });
        k.box([at[0], at[1] + 0.12, at[2]], [0.77, 0.04, 0.41], 'metal_dark', { lod: 0, rotY, ...O });
      }
    };

    const jerrycan = (at, rotY, mat, tipped = false) => {
      if (!tipped) {
        k.box(at, [0.18, 0.42, 0.32], mat, { lod: 1, rotY, ...O });
        if (near) {
          k.cyl([at[0], at[1] + 0.425, at[2]], 0.032, 0.05, 'metal_dark', { lod: 0, seg: 6, ...O });
          const p0 = toWorld(at[0], at[1] + 0.42, at[2], rotY, 0, 0, 0.03, -0.08);
          const p1 = toWorld(at[0], at[1] + 0.42, at[2], rotY, 0, 0, 0.03, 0.04);
          k.limb(p0, p1, 0.018, mat, { lod: 0, seg: 4 });
        }
      } else {
        tiltedSlab(k, at[0], at[1] + 0.11, at[2], rotY, 82, -0.21, 0.21, -0.09, 0.09, -0.16, 0.16, mat, { lod: 0 });
      }
    };

    const drum = (at, mat, tipped = false, yaw = 0) => {
      if (!tipped) {
        k.cyl(at, 0.29, 0.86, mat, { lod: 1, seg: sg, ...O });
        if (near) {
          k.cyl([at[0], at[1] + 0.27, at[2]], 0.308, 0.045, 'metal_dark', { lod: 0, seg: sg, ...O });
          k.cyl([at[0], at[1] + 0.57, at[2]], 0.308, 0.045, 'metal_dark', { lod: 0, seg: sg, ...O });
          k.cyl([at[0], at[1] + 0.865, at[2]], 0.04, 0.03, 'brass', { lod: 0, seg: 6, ...O });
        }
      } else {
        const p0 = toWorld(at[0], at[1] + 0.29, at[2], yaw, 0, -0.43, 0, 0);
        const p1 = toWorld(at[0], at[1] + 0.29, at[2], yaw, 0, 0.43, 0, 0);
        k.limb(p0, p1, 0.29, mat, { lod: 1, seg: sg });
        if (near) {
          for (const f of [-0.15, 0.15]) {
            const q0 = toWorld(at[0], at[1] + 0.29, at[2], yaw, 0, f - 0.022, 0, 0);
            const q1 = toWorld(at[0], at[1] + 0.29, at[2], yaw, 0, f + 0.022, 0, 0);
            k.limb(q0, q1, 0.308, 'metal_dark', { lod: 0, seg: sg });
          }
        }
      }
    };

    if (variant === 'a') {
      // (a) Cracked/displaced jersey barriers + burst sandbag wall + spilled sand mound + ammo crates + tipped tripod floodlight
      const jYaw = (rr[0] - 0.5) * 20;
      const b1x = -1.58 * mir, b1z = -0.32, b1r = (-18 + jYaw) * mir;
      const b2x = 1.52 * mir, b2z = -0.05, b2r = (24 + jYaw * 0.7) * mir;
      const b3x = 2.05 * mir, b3z = 1.25, b3r = (68 + (rr[1] - 0.5) * 24) * mir;
      k.box([b1x, 0, b1z], [2.05, 0.82, 0.56], 'concrete', { lodOnly: 2, rotY: b1r, ...O });
      jersey([b1x, 0, b1z], b1r, 2.05, true, true, 1);
      jersey([b2x, 0, b2z], b2r, 1.98, false, true, 1);
      jersey([b3x, 0.012, b3z], b3r, 1.20, true, false, 0);
      k.collider([b1x, 0.41, b1z], [2.05, 0.82, 0.62], b1r, 'solid');
      k.collider([b2x, 0.41, b2z], [1.98, 0.82, 0.62], b2r, 'solid');

      // Spilled sand mound + layered burst sandbags visible through & in front of the breach gap
      k.ball([-0.10 * mir, 0.09, -0.15], 0.55, 'tan', { lod: 1, detail: 0, squash: [1.9, 0.24, 1.35], rotY: 12 * mir, ...O });
      const bagSpots = [
        [-0.72, 0.09, 0.05, 12, 0], [-0.26, 0.09, 0.14, -8, 0], [0.22, 0.09, 0.12, 18, 0],
        [0.64, 0.09, -0.04, -24, 0], [-0.48, 0.28, 0.08, 6, 4], [0.02, 0.28, 0.05, -14, -5],
        [0.42, 0.27, -0.02, 22, 8], [-0.22, 0.46, 0.04, 15, 10],
        [0.14, 0.09, 0.56, 45, 12], [-0.52, 0.09, 0.52, -35, -14],
      ];
      bagSpots.forEach(([bx, by, bz, ry, rz], i) => {
        sandbag([bx * mir + (rr[10 + i] - 0.5) * 0.12, by, bz + (rr[20 + i] - 0.5) * 0.12], ry * mir, i % 2 ? 'tan' : 'canvas', i < 3 ? 1 : 0, rz * mir);
      });

      // Open ammo crate + closed crate (visible on flank/front) + helmet & radio gear
      ammoCrate([0.52 * mir, 0, -0.95], (-38 + rr[2] * 20) * mir, true);
      if (near) {
        ammoCrate([1.45 * mir, 0, 0.72], 24 * mir, false);
        // Field helmet & spilled water bottle near sandbags
        k.ball([1.42 * mir, 0.36, 0.75], 0.14, 'olive', { lod: 0, detail: 0, squash: [1.05, 0.72, 1.15], rotY: 32, ...O });
        k.cyl([-0.82 * mir, 0.01, 0.75], 0.045, 0.16, 'plastic_blue', { lod: 0, seg: 6, rotZ: 82, rotY: 45, ...O });
        // Leaning caution sign board beside barrier
        tiltedSlab(k, -2.55 * mir, 0.02, 0.35, -18 * mir, 68 * mir, -0.32, 0.32, 0.0, 0.035, -0.26, 0.26, 'plastic_orange', { lod: 0 });
        tiltedSlab(k, -2.55 * mir, 0.02, 0.35, -18 * mir, 68 * mir, -0.24, 0.24, 0.038, 0.055, -0.18, 0.18, 'plastic_white', { lod: 0 });
        // Extra sandbags & concrete rubble chunks
        sandbag([-1.02 * mir, 0.09, 0.22], 32, 'canvas', 0, 6);
        sandbag([0.85 * mir, 0.09, 0.32], -40, 'tan', 0, -8);
        for (let i = 0; i < 3; i++) {
          k.ball([(-0.25 + i * 0.42) * mir, 0.06, 1.05 + (i % 2) * 0.24], 0.14, 'concrete', { lod: 0, detail: 0, squash: [1.2, 0.55, 0.9], rotY: i * 45, ...O });
        }
      }

      // Tipped yellow tripod floodlight visible on the front-left flank
      const tx = -1.65 * mir, tz = 0.85;
      k.limb([tx, 0.14, tz], [tx + 1.15 * mir, 0.22, tz - 0.35], 0.034, 'plastic_yellow', { lod: 1, seg: 5 });
      if (near) {
        k.limb([tx - 0.32 * mir, 0.04, tz + 0.35], [tx + 0.08 * mir, 0.14, tz], 0.022, 'metal_dark', { lod: 0, seg: 4 });
        k.limb([tx - 0.35 * mir, 0.04, tz - 0.30], [tx + 0.08 * mir, 0.14, tz], 0.022, 'metal_dark', { lod: 0, seg: 4 });
        k.limb([tx + 0.22 * mir, 0.26, tz + 0.32], [tx + 0.08 * mir, 0.14, tz], 0.022, 'metal_dark', { lod: 0, seg: 4 });
        // Twin floodlight head + dark recessed lens
        tiltedSlab(k, tx + 1.24 * mir, 0.16, tz - 0.38, 18 * mir, 22 * mir, -0.10, 0.10, -0.11, 0.11, -0.21, 0.21, 'plastic_yellow', { lod: 0 });
        tiltedSlab(k, tx + 1.24 * mir, 0.16, tz - 0.38, 18 * mir, 22 * mir, 0.105 * mir, 0.14 * mir, -0.08, 0.08, -0.17, 0.17, 'screen_off', { lod: 0 });
        k.cable([tx + 0.85 * mir, 0.18, tz - 0.25], [tx + 1.55 * mir, 0.03, tz + 0.55], { sag: 0.08, r: 0.015, n: 5, seg: 4, mat: 'plastic_black', lod: 0 });
      }
      return;
    }

    if (variant === 'b') {
      // (b) Collapsed military/evac canopy tent + overturned folding field table + radio/generator + sandbags
      const yaw = (rr[0] - 0.5) * 32;
      k.box([0, 0, -0.1], [2.4, 0.85, 2.0], 'olive', { lodOnly: 2, rotY: yaw, ...O });
      k.collider([0, 0.65, -0.1], [2.5, 1.3, 2.1], yaw, 'solid');

      // 4 canopy frame poles: back-left still leaning up ~1.4m, others buckled/collapsed
      const poles = [
        [[-1.25 * mir, 0, -1.10], [-1.05 * mir, 1.42, -0.95]],
        [[1.25 * mir, 0, -1.10], [0.85 * mir, 0.92, -0.85]],
        [[-1.20 * mir, 0, 1.05], [-0.45 * mir, 0.34, 1.15]],
        [[1.20 * mir, 0, 1.05], [1.48 * mir, 0.22, 0.65]],
      ];
      poles.forEach(([a, b], i) => {
        const A = toWorld(0, 0, -0.1, yaw, 0, a[0], a[1], a[2]);
        const B = toWorld(0, 0, -0.1, yaw, 0, b[0], b[1], b[2]);
        k.limb(A, B, 0.028, 'metal_dark', { lod: i < 2 ? 1 : 0, seg: 5 });
      });
      // Ridge & eave poles connecting tops
      const ridgeL = toWorld(0, 0, -0.1, yaw, 0, -1.05 * mir, 1.42, -0.95);
      const ridgeR = toWorld(0, 0, -0.1, yaw, 0, 0.85 * mir, 0.92, -0.85);
      const frontL = toWorld(0, 0, -0.1, yaw, 0, -0.45 * mir, 0.34, 1.15);
      const frontR = toWorld(0, 0, -0.1, yaw, 0, 1.48 * mir, 0.22, 0.65);
      k.limb(ridgeL, ridgeR, 0.024, 'metal', { lod: 1, seg: 5 });
      k.limb(ridgeL, frontL, 0.022, 'metal', { lod: 0, seg: 5 });
      k.limb(ridgeR, frontR, 0.022, 'metal', { lod: 0, seg: 5 });

      // Draped & torn olive/canvas canopy panels (offset cleanly, steep angles)
      tiltedSlab(k, -0.15 * mir, 0.02, -0.15, yaw, -28 * mir, -1.15, 1.10, 0.95, 1.02, -0.95, 0.95, 'olive', { lod: 1 });
      tiltedSlab(k, 0.20 * mir, 0.02, 0.35, yaw + 14 * mir, -42 * mir, -0.85, 0.95, 0.55, 0.61, -0.65, 0.72, 'canvas', { lod: 1 });
      if (near) {
        tiltedSlab(k, -0.95 * mir, 0.02, 0.15, yaw - 18 * mir, 52 * mir, -0.75, 0.45, 0.48, 0.53, -0.80, 0.65, 'olive', { lod: 0 });
        k.cable(ridgeL, toWorld(0, 0, -0.1, yaw, 0, -2.05 * mir, 0.03, -1.55), { sag: 0.16, r: 0.013, n: 5, seg: 4, mat: 'rope', lod: 0 });
        k.cable(ridgeR, toWorld(0, 0, -0.1, yaw, 0, 2.05 * mir, 0.03, -1.45), { sag: 0.14, r: 0.013, n: 5, seg: 4, mat: 'rope', lod: 0 });
      }

      // Overturned folding field table in front (+Z): tabletop resting near ground, legs sticking UP at 14 deg tilt
      const tx = 1.45 * mir, tz = 1.45, tYaw = yaw - 35 * mir, tTilt = 14 * mir;
      tiltedSlab(k, tx, 0.22, tz, tYaw, tTilt, -0.72, 0.72, -0.025, 0.025, -0.36, 0.36, 'wood', { lod: 1 });
      if (near) {
        for (const sx of [-0.58, 0.58]) for (const sz of [-0.28, 0.28]) {
          const a = toWorld(tx, 0.22, tz, tYaw, tTilt, sx, 0.02, sz);
          const b = toWorld(tx, 0.22, tz, tYaw, tTilt, sx * 1.08, 0.70, sz);
          k.limb(a, b, 0.016, 'metal_dark', { lod: 0, seg: 4 });
        }
        const brA = toWorld(tx, 0.22, tz, tYaw, tTilt, -0.60, 0.38, -0.28);
        const brB = toWorld(tx, 0.22, tz, tYaw, tTilt, 0.60, 0.38, 0.28);
        k.limb(brA, brB, 0.014, 'metal_dark', { lod: 0, seg: 4 });
      }

      // Radio / field generator box + supply crate + 2 collapsed camp chairs + sandbags
      k.box([-1.75 * mir, 0, 1.35], [0.64, 0.46, 0.42], 'olive', { lod: 1, rotY: yaw + 22, ...O });
      if (near) {
        k.box([-1.75 * mir, 0.14, 1.35], [0.68, 0.22, 0.46], 'metal_dark', { lod: 0, rotY: yaw + 22, ...O });
        k.limb([-1.58 * mir, 0.44, 1.42], [-1.32 * mir, 1.25, 1.65], 0.014, 'metal', { lod: 0, seg: 4 });
        k.box([-1.15 * mir, 0.02, 1.65], [0.28, 0.025, 0.22], 'paper', { lod: 0, rotY: 28, ...O });
        k.box([-0.92 * mir, 0.032, 1.85], [0.24, 0.025, 0.30], 'paper', { lod: 0, rotY: -44, ...O });
        k.box([-1.05 * mir, 0, 1.05], [0.46, 0.26, 0.34], 'plastic_white', { lod: 0, rotY: yaw - 18, ...O });
        k.box([-1.05 * mir, 0.265, 1.05], [0.16, 0.025, 0.16], 'plastic_green', { lod: 0, rotY: yaw - 18, ...O });
        k.cyl([0.35 * mir, 0, 1.75], 0.14, 0.38, 'plastic_blue', { lod: 0, seg: 8, ...O });
        // 2 collapsed folding camp chairs (real thin legs + fabric seat/back)
        for (const [cx, cz, cyaw, ctilt] of [[0.25 * mir, 0.95, yaw + 65, 82], [-0.45 * mir, 1.38, yaw - 35, -78]]) {
          tiltedSlab(k, cx, 0.24, cz, cyaw, ctilt, -0.22, 0.22, 0.38, 0.415, -0.20, 0.20, 'canvas', { lod: 0 });
          tiltedSlab(k, cx, 0.24, cz, cyaw, ctilt, -0.22, -0.185, 0.42, 0.82, -0.20, 0.20, 'canvas', { lod: 0 });
          for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) {
            k.limb(toWorld(cx, 0.24, cz, cyaw, ctilt, -lx, 0.0, lz), toWorld(cx, 0.24, cz, cyaw, ctilt, lx, 0.40, lz), 0.014, 'metal_dark', { lod: 0, seg: 4 });
          }
        }
        k.limb(frontL, frontR, 0.020, 'metal', { lod: 0, seg: 4 });
        sandbag([0.65 * mir, 0.09, -1.65], 40, 'tan', 0, 6);
        sandbag([1.12 * mir, 0.09, -1.52], -22, 'canvas', 0, -5);
      }
      for (let i = 0; i < 4; i++) sandbag([(-1.7 + i * 0.46) * mir, 0.09, -1.65 + (i % 2) * 0.22], i * 21, i % 2 ? 'tan' : 'canvas', i < 2 ? 1 : 0, 0);
      return;
    }

    if (variant === 'c') {
      // (c) Police/riot blockade: knocked-over steel crowd barriers + traffic barrels/cones + concertina wire coils + riot shield
      const yaw = (rr[0] - 0.5) * 24;
      k.box([-0.2, 0, 0], [2.8, 0.72, 1.1], 'metal_dark', { lodOnly: 2, rotY: yaw, ...O });
      k.collider([-1.15 * mir, 0.45, -0.15], [2.1, 0.9, 0.6], yaw - 12 * mir, 'solid');
      k.collider([1.15 * mir, 0.40, 0.25], [2.1, 0.8, 0.6], yaw + 18 * mir, 'solid');

      // Build crowd barrier with 2 m length along Z, tipping over ON ITS FACE (around Z in X-Y plane, so it lies flat on ground!)
      const crowdBarrier = (ox, oz, ry, tipDeg, lodBase) => {
        const oy = 0.04;
        const bars = [
          [[0, 0.06, -1.02], [0, 0.96, -1.02]],
          [[0, 0.06, 1.02], [0, 0.96, 1.02]],
          [[0, 0.96, -1.02], [0, 0.96, 1.02]],
          [[0, 0.20, -1.02], [0, 0.20, 1.02]],
        ];
        bars.forEach(([a, b]) => {
          k.limb(toWorld(ox, oy, oz, ry, tipDeg, ...a), toWorld(ox, oy, oz, ry, tipDeg, ...b), 0.022, 'metal', { lod: lodBase, seg: 5 });
        });
        for (const sz of [-0.95, 0.95]) {
          k.limb(toWorld(ox, oy, oz, ry, tipDeg, -0.26, 0.02, sz), toWorld(ox, oy, oz, ry, tipDeg, 0.26, 0.02, sz), 0.020, 'metal_dark', { lod: 0, seg: 4 });
        }
        if (near) {
          for (let i = -3; i <= 3; i++) {
            const pz = i * 0.25;
            k.limb(toWorld(ox, oy, oz, ry, tipDeg, 0, 0.20, pz), toWorld(ox, oy, oz, ry, tipDeg, 0, 0.96, pz), 0.013, 'chrome', { lod: 0, seg: 4, caps: false });
          }
        }
      };

      // Note: ry + 90 orients the 2 m barrier length along X, and tipDeg = -78/+28 tips it forward/backward onto the road!
      crowdBarrier(-1.15 * mir, -0.25, yaw + 90 - 12 * mir, -78, 1);
      crowdBarrier(1.15 * mir, 0.25, yaw + 90 + 18 * mir, -34, 1);

      // Orange traffic barrels (1 standing, 1 tipped) & cones
      const barrel = (ox, oz, tipped, ry) => {
        if (!tipped) {
          k.cyl([ox, 0, oz], 0.31, 0.06, 'rubber', { lod: 1, seg: sg, ...O });
          k.cyl([ox, 0.06, oz], 0.24, 0.34, 'plastic_orange', { lod: 1, seg: sg, rTop: 0.23, ...O });
          k.cyl([ox, 0.40, oz], 0.23, 0.20, 'plastic_white', { lod: near ? 0 : 1, seg: sg, rTop: 0.22, ...O });
          k.cyl([ox, 0.60, oz], 0.22, 0.26, 'plastic_orange', { lod: 1, seg: sg, rTop: 0.19, ...O });
        } else {
          const a = toWorld(ox, 0.22, oz, ry, 0, -0.40, 0, 0);
          const b = toWorld(ox, 0.22, oz, ry, 0, 0.0, 0, 0);
          const c = toWorld(ox, 0.22, oz, ry, 0, 0.22, 0, 0);
          const d = toWorld(ox, 0.22, oz, ry, 0, 0.45, 0, 0);
          k.limb(a, b, 0.23, 'plastic_orange', { lod: 1, seg: sg });
          k.limb(b, c, 0.225, 'plastic_white', { lod: 0, seg: sg });
          k.limb(c, d, 0.21, 'plastic_orange', { lod: 1, seg: sg, rEnd: 0.19 });
        }
      };
      barrel(-2.25, 0.85, false, 0);
      barrel(2.15, -0.75, true, 42);

      // Traffic cones (stacked segments in Y, zero Z-fighting)
      const cone = (ox, oz, tipped, ry) => {
        if (!tipped) {
          k.box([ox, 0, oz], [0.34, 0.04, 0.34], 'rubber', { lod: 0, rotY: ry, ...O });
          k.cyl([ox, 0.04, oz], 0.13, 0.24, 'plastic_orange', { lod: 0, seg: 6, rTop: 0.085, ...O });
          k.cyl([ox, 0.28, oz], 0.085, 0.14, 'plastic_white', { lod: 0, seg: 6, rTop: 0.058, ...O });
          k.cyl([ox, 0.42, oz], 0.058, 0.18, 'plastic_orange', { lod: 0, seg: 6, rTop: 0.025, ...O });
        } else {
          k.limb(toWorld(ox, 0.10, oz, ry, 0, -0.26, 0, 0), toWorld(ox, 0.04, oz, ry, 0, 0.28, 0, 0), 0.12, 'plastic_orange', { lod: 0, seg: 6, rEnd: 0.025 });
        }
      };
      if (near) {
        cone(-0.15, 1.35, false, 15);
        cone(0.95, -1.25, true, -52);
      }

      // Coiled concertina razor-wire rings (helical k.limb)
      if (near) {
        const coil = (x0, x1, zc, R, turns, steps) => {
          let prev = null;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps, ang = t * turns * Math.PI * 2;
            const pt = [x0 + (x1 - x0) * t, R + 0.02 + Math.sin(ang) * R, zc + Math.cos(ang) * R];
            if (prev) k.limb(prev, pt, 0.014, i % 2 ? 'metal' : 'metal_dark', { lod: 0, seg: 4, caps: false });
            prev = pt;
          }
        };
        coil(-2.1, -0.25, -1.25, 0.34, 2.5, 18);
        coil(0.15, 2.05, -1.10, 0.32, 2.2, 16);
      }

      // Dropped riot shield & equipment crate
      tiltedSlab(k, -0.35, 0.03, 0.68, yaw + 35, 6, -0.24, 0.24, 0.0, 0.03, -0.44, 0.44, 'gun_black', { lod: 1 });
      if (near) {
        tiltedSlab(k, -0.35, 0.065, 0.68, yaw + 35, 6, -0.18, 0.18, 0.0, 0.025, 0.10, 0.32, 'glass_dark', { lod: 0 });
        k.box([0.55, 0, 1.25], [0.58, 0.26, 0.38], 'plastic_blue', { lod: 0, rotY: -22, ...O });
      }
      return;
    }

    // (d) Heavy arterial roadblock: staggered concrete barriers + tipped floodlight trailer tower + sawhorse barricade + fuel jerrycans & drums
    const yaw = (rr[0] - 0.5) * 20;
    k.box([-1.35 * mir, 0, -0.55], [2.15, 0.82, 0.56], 'concrete', { lodOnly: 2, rotY: yaw - 14 * mir, ...O });
    jersey([-1.35 * mir, 0, -0.55], yaw - 14 * mir, 2.15, false, true, 1);
    jersey([1.45 * mir, 0, 0.75], yaw + 16 * mir, 2.05, true, true, 1);
    k.collider([-1.35 * mir, 0.41, -0.55], [2.15, 0.82, 0.62], yaw - 14 * mir, 'solid');
    k.collider([1.45 * mir, 0.41, 0.75], [2.05, 0.82, 0.62], yaw + 16 * mir, 'solid');

    // Tipped floodlight trailer tower on its side (~74 deg roll)
    const tx = -0.35 * mir, tz = 1.25, tYaw = yaw - 28 * mir, tTilt = 74 * mir;
    k.collider([tx, 0.45, tz], [1.4, 0.9, 1.1], tYaw, 'solid');
    tiltedSlab(k, tx, 0.50, tz, tYaw, tTilt, -0.48, 0.48, 0.0, 0.62, -0.64, 0.64, 'plastic_yellow', { lod: 1 });
    // Trailer frame & hitch tongue
    k.limb(toWorld(tx, 0.50, tz, tYaw, tTilt, 0, -0.05, -0.70), toWorld(tx, 0.50, tz, tYaw, tTilt, 0, -0.05, -1.55), 0.032, 'metal_dark', { lod: 1, seg: 5 });
    // Two wheels on opposite sides of trailer
    for (const sx of [-0.52, 0.52]) {
      const wA = toWorld(tx, 0.50, tz, tYaw, tTilt, sx - 0.08, -0.08, 0.05);
      const wB = toWorld(tx, 0.50, tz, tYaw, tTilt, sx + 0.08, -0.08, 0.05);
      k.limb(wA, wB, 0.28, 'tire', { lod: 1, seg: 8 });
      if (near) k.limb(wA, wB, 0.14, 'metal', { lod: 0, seg: 6 });
    }
    // Fallen telescoping light mast + T-bar + 3 floodlight pods
    const mBase = toWorld(tx, 0.50, tz, tYaw, tTilt, 0, 0.62, 0.15);
    const mTip = [mBase[0] + 1.65 * mir, 0.18, mBase[2] + 0.95];
    k.limb(mBase, mTip, 0.042, 'metal_dark', { lod: 1, seg: 6 });
    if (near) {
      k.limb([mTip[0] - 0.25, mTip[1], mTip[2] + 0.42], [mTip[0] + 0.25, mTip[1], mTip[2] - 0.42], 0.025, 'metal', { lod: 0, seg: 5 });
      for (const f of [-0.32, 0, 0.32]) {
        k.box([mTip[0] + f * 0.6, mTip[1] + 0.04, mTip[2] - f * 0.9], [0.20, 0.16, 0.22], 'metal_dark', { lod: 0, rotY: 28, ...O });
        k.box([mTip[0] + f * 0.6, mTip[1] + 0.02, mTip[2] - f * 0.9], [0.16, 0.04, 0.18], 'screen_off', { lod: 0, rotY: 28, ...O });
      }
    }

    // Sawhorse barricade (kicked slightly crooked)
    const sx = 0.55, sz = -1.45, sYaw = yaw + 14;
    k.box([sx, 0.72, sz], [1.45, 0.22, 0.06], 'plastic_orange', { lod: 1, rotY: sYaw, ...O });
    if (near) {
      k.box([sx, 0.735, sz], [0.42, 0.19, 0.08], 'plastic_white', { lod: 0, rotY: sYaw, ...O });
      for (const lx of [-0.55, 0.55]) for (const lz of [-1, 1]) {
        k.limb(toWorld(sx, 0, sz, sYaw, 0, lx, 0, lz * 0.28), toWorld(sx, 0, sz, sYaw, 0, lx, 0.78, 0), 0.024, 'wood', { lod: 0, seg: 4 });
      }
    }

    // Supply drums, jerrycans & trailer cable/rubble
    drum([-2.15, 0, -1.55], 'steel_green', false, 0);
    drum([-1.45, 0, -1.85], 'rust', true, 35);
    jerrycan([2.15, 0, -0.45], 24, 'plastic_red', false);
    jerrycan([2.45, 0, -0.15], -48, 'olive', true);
    if (near) {
      jerrycan([2.05, 0, 0.18], 112, 'plastic_yellow', false);
      k.cable(mBase, mTip, { sag: 0.12, r: 0.015, n: 6, seg: 4, mat: 'plastic_black', lod: 0 });
      for (let i = 0; i < 4; i++) {
        k.ball([-0.25 + i * 0.62, 0.06, -0.25 + (i % 2) * 0.35], 0.14, 'concrete', { lod: 0, detail: 0, squash: [1.3, 0.55, 0.9], rotY: i * 50, ...O });
      }
    }
    return;
  }

  // =========================================================================
  // 2. FALLEN_POLE
  // =========================================================================
  if (piece === 'fallen_pole') {
    const sg = near ? 8 : 5;
    const poleSeg = k.lod === 0 ? 8 : k.lod === 1 ? 6 : 4;
    const fallDir = (rr[0] - 0.5) * 16;

    // Preserve solid collider along the fallen pole shaft (outside LOD checks)
    k.collider([0.1, 0.25, 0.2], [0.45, 0.55, 3.6], -3 + fallDir, 'solid');

    if (variant === 'a') {
      // (a) Snapped curved gooseneck streetlamp: fluted concrete base, jagged metal break, curved arm, cobra-head + broken lens + sagging cables
      k.cyl([0, 0, -1.75], 0.23, 0.28, 'concrete', { lod: 1, seg: 8, ...O });
      k.cyl([0, 0.28, -1.75], 0.17, 0.20, 'metal_dark', { lod: 1, seg: 8, rTop: 0.11, ...O });
      k.limb([0, 0.44, -1.75], [0, 0.82, -1.68], 0.095, 'metal_dark', { lod: 1, seg: sg, rEnd: 0.085 });
      if (near) {
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          k.limb([Math.cos(ang) * 0.16, 0.28, -1.75 + Math.sin(ang) * 0.16], [Math.cos(ang) * 0.10, 0.50, -1.73 + Math.sin(ang) * 0.10], 0.018, 'metal', { lod: 0, seg: 4 });
        }
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2;
          k.cyl([Math.cos(ang) * 0.15, 0.28, -1.75 + Math.sin(ang) * 0.15], 0.018, 0.032, 'chrome', { lod: 0, seg: 6, ...O });
          k.wedge([Math.cos(ang) * 0.05, 0.78, -1.68 + Math.sin(ang) * 0.05], [0.04, 0.16, 0.04], 'metal', { lod: 0, rotY: i * 90, ...O });
        }
        // Fallen concrete chunks at base
        for (let i = 0; i < 3; i++) {
          k.ball([(rr[i] - 0.5) * 0.7, 0.05, -1.75 + (rr[i + 3] - 0.5) * 0.6], 0.13, 'concrete', { lod: 0, detail: 0, squash: [1.3, 0.5, 1.0], ...O });
        }
      }
      // Main fallen pole shaft (LOD2)
      const pTip = [0.18 + rr[1] * 0.15, 0.13, 1.35];
      k.limb([0, 0.72, -1.65], pTip, 0.082, 'metal_dark', { lod: 2, seg: poleSeg, rEnd: 0.058, caps: false });
      // Access panel collar & gooseneck slipfitter
      if (near) {
        k.box([0.04, 0.45, -1.10], [0.14, 0.16, 0.36], 'metal', { lod: 0, rotY: 4, ...O });
        k.limb([pTip[0] - 0.02, pTip[1] - 0.01, 1.28], [pTip[0] + 0.02, pTip[1] + 0.02, 1.42], 0.072, 'metal', { lod: 0, seg: 6 });
      }
      // Curved gooseneck arm sweeping toward tip
      const g1 = [pTip[0] + 0.16, 0.24, 1.72];
      const g2 = [pTip[0] + 0.42, 0.20, 2.08];
      k.limb(pTip, g1, 0.054, 'metal_dark', { lod: 1, seg: sg, rEnd: 0.045 });
      k.limb(g1, g2, 0.045, 'metal_dark', { lod: 1, seg: sg, rEnd: 0.038 });
      // Cobra-head lantern + broken lens cavity
      k.box([g2[0] + 0.12, 0.10, g2[2] + 0.18], [0.36, 0.16, 0.56], 'metal', { lod: 1, rotY: 26, rotZ: 28, ...O });
      if (near) {
        k.box([g2[0] + 0.12, 0.06, g2[2] + 0.18], [0.26, 0.05, 0.42], 'gun_black', { lod: 0, rotY: 26, rotZ: 28, ...O });
        k.cyl([g2[0] + 0.14, 0.07, g2[2] + 0.20], 0.042, 0.09, 'lamp_glow', { lod: 0, seg: 6, rotX: 70, ...O });
        // Glass shards on ground under lantern (radial spread + distinct Y so zero Z-fighting)
        for (let i = 0; i < 4; i++) {
          const ang = i * 1.55 + rr[5 + i] * 0.4, rad = 0.20 + i * 0.11;
          k.wedge([g2[0] + Math.cos(ang) * rad, 0.005 + i * 0.010, g2[2] + 0.22 + Math.sin(ang) * rad], [0.09, 0.024 + i * 0.004, 0.13], i % 2 ? 'glass_clear' : 'glass_dark', { lod: 0, rotY: rr[15 + i] * 360, ...O });
        }
        // Sagging snapped cables + coiled ground wire
        k.cable([-0.06, 0.72, -1.62], [pTip[0] - 0.15, 0.06, 1.10], { sag: 0.26, r: 0.018, n: 8, seg: 4, mat: 'cable', lod: 0 });
        k.cable([0.08, 0.68, -1.64], [-0.35, 0.04, 0.45], { sag: 0.18, r: 0.015, n: 6, seg: 4, mat: 'metal_dark', lod: 0 });
        k.cable([g2[0] - 0.10, 0.06, g2[2] - 0.15], [g2[0] - 0.65, 0.03, g2[2] + 0.45], { sag: 0.12, r: 0.014, n: 6, seg: 4, mat: 'cable', lod: 0 });
      }
      return;
    }

    if (variant === 'b') {
      // (b) Traffic signal mast arm pole: octagonal tapered mast, cantilevered arm, 3-lens signal head w/ visors + ped signal + cables
      k.box([0, 0, -1.75], [0.46, 0.10, 0.46], 'concrete', { lod: 1, ...O });
      k.box([0, 0.10, -1.75], [0.36, 0.06, 0.36], 'metal_dark', { lod: 1, ...O });
      k.limb([0, 0.16, -1.75], [0, 0.68, -1.65], 0.125, 'metal_dark', { lod: 1, seg: 8, rEnd: 0.115 });
      if (near) {
        for (const sx of [-0.13, 0.13]) for (const sz of [-0.13, 0.13]) {
          k.cyl([sx, 0.16, -1.75 + sz], 0.018, 0.04, 'chrome', { lod: 0, seg: 6, ...O });
        }
        // Gusset fins around snapped base
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          k.wedge([Math.cos(a) * 0.15, 0.16, -1.75 + Math.sin(a) * 0.15], [0.04, 0.18, 0.08], 'metal_dark', { lod: 0, rotY: i * 90, ...O });
        }
      }
      // Fallen tapered octagonal mast (LOD2)
      const mEnd = [0.05, 0.15, 1.55];
      k.limb([0, 0.64, -1.62], mEnd, 0.115, 'metal_dark', { lod: 2, seg: poleSeg, rEnd: 0.075, caps: false });
      // Cantilevered horizontal signal arm bent sideways at ground impact
      const armEnd = [1.85, 0.12, 1.40];
      k.limb([0.04, 0.18, 1.15], armEnd, 0.068, 'metal_dark', { lod: 1, seg: sg, rEnd: 0.044 });
      if (near) {
        k.box([0.05, 0.10, 1.15], [0.22, 0.22, 0.28], 'metal', { lod: 0, ...O });
        // Blank green street-name sign plate + bracket clamps mounted on signal arm
        k.box([0.75, 0.15, 1.24], [0.76, 0.20, 0.04], 'steel_green', { lod: 0, rotY: 12, ...O });
        k.box([0.75, 0.12, 1.26], [0.64, 0.04, 0.06], 'metal_dark', { lod: 0, rotY: 12, ...O });
        k.box([0.04, 0.22, -0.55], [0.12, 0.12, 0.34], 'metal', { lod: 0, ...O });
        // Additional signal pole collar rings & curved visor hoods
        k.cyl([0, 0.18, -1.75], 0.15, 0.05, 'metal', { lod: 0, seg: 8, ...O });
      }
      // 3-lens traffic signal housing with visors
      const hx = 1.45, hz = 1.42, hy = 0.08;
      k.box([hx, hy, hz], [0.32, 0.22, 0.88], 'plastic_yellow', { lod: 1, rotY: 8, rotZ: 12, ...O });
      if (near) {
        // Backplate + 3 unlit/cracked signal lenses + protruding visors
        k.box([hx, hy - 0.03, hz], [0.42, 0.04, 0.98], 'gun_black', { lod: 0, rotY: 8, rotZ: 12, ...O });
        const lensMats = ['light_red', 'screen_off', 'plastic_green'];
        for (let i = 0; i < 3; i++) {
          const lz = hz + (i - 1) * 0.26;
          k.cyl([hx, hy + 0.23, lz], 0.092, 0.03, lensMats[i], { lod: 0, seg: 8, ...O });
          // Sun visor hood offset forward in Z (no overlap with lens disc)
          k.box([hx + 0.04, hy + 0.25, lz - 0.11], [0.12, 0.08, 0.04], 'metal_dark', { lod: 0, ...O });
          k.box([hx - 0.06, hy + 0.25, lz - 0.11], [0.06, 0.10, 0.04], 'metal_dark', { lod: 0, ...O });
        }
        // Pedestrian signal box mid-mast + push button
        k.box([-0.18, 0.04, 0.25], [0.30, 0.26, 0.34], 'metal_dark', { lod: 0, rotY: -12, ...O });
        k.box([-0.22, 0.30, 0.25], [0.22, 0.03, 0.26], 'screen_off', { lod: 0, rotY: -12, ...O });
        k.box([0.15, 0.12, -0.35], [0.12, 0.14, 0.18], 'plastic_yellow', { lod: 0, rotY: 8, ...O });
        // Dangling cables
        k.cable([-0.10, 0.62, -1.58], [0.65, 0.05, 0.85], { sag: 0.22, r: 0.017, n: 8, seg: 4, mat: 'cable', lod: 0 });
        k.cable([0.12, 0.58, -1.60], [-0.45, 0.04, 0.55], { sag: 0.16, r: 0.015, n: 6, seg: 4, mat: 'metal_dark', lod: 0 });
        k.cable([1.72, 0.12, 1.38], [2.15, 0.03, 0.72], { sag: 0.08, r: 0.014, n: 6, seg: 4, mat: 'cable', lod: 0 });
      }
      return;
    }

    if (variant === 'c') {
      // (c) Wooden utility/power pole: splintered timber stump, fallen wood shaft, double crossarm + insulators, pole transformer, tangled cables
      k.cyl([0, 0, -1.80], 0.17, 0.65, 'trunk', { lod: 1, seg: sg, rTop: 0.16, ...O });
      if (near) {
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          k.wedge([Math.cos(ang) * 0.07, 0.62, -1.80 + Math.sin(ang) * 0.07], [0.05, 0.20 + rr[i] * 0.12, 0.05], i % 2 ? 'wood_light' : 'trunk', { lod: 0, rotY: i * 72, ...O });
        }
      }
      // Fallen wood shaft (LOD2)
      const pTip = [0.12, 0.20, 1.85];
      k.limb([0, 0.56, -1.68], pTip, 0.155, 'trunk', { lod: 2, seg: poleSeg, rEnd: 0.115, caps: false });
      // Double timber crossarms near upper end
      for (const cz of [1.18, 1.48]) {
        k.box([0.10, 0.18, cz], [1.75, 0.10, 0.11], 'wood', { lod: 1, rotY: 6, rotZ: 14, ...O });
      }
      // Cylindrical pole transformer strapped to upper pole
      k.cyl([-0.24, 0.02, 0.68], 0.22, 0.54, 'metal', { lod: 1, seg: sg, rotZ: 24, ...O });
      if (near) {
        // Pole climbing pegs along fallen shaft
        for (let i = 0; i < 6; i++) {
          const pz = -0.9 + i * 0.35, sx = i % 2 ? 1 : -1;
          k.limb([sx * 0.12, 0.35 - i * 0.03, pz], [sx * 0.26, 0.35 - i * 0.03, pz], 0.014, 'metal_dark', { lod: 0, seg: 4 });
        }
        // Cooling fins & porcelain bushings on transformer + strap bands
        k.box([-0.42, 0.18, 0.68], [0.08, 0.34, 0.26], 'metal_dark', { lod: 0, rotZ: 24, ...O });
        k.cyl([-0.34, 0.52, 0.60], 0.032, 0.12, 'plastic_white', { lod: 0, seg: 6, rotZ: 24, ...O });
        k.cyl([-0.30, 0.52, 0.76], 0.032, 0.12, 'plastic_white', { lod: 0, seg: 6, rotZ: 24, ...O });
        k.cyl([-0.32, 0.52, 0.68], 0.032, 0.12, 'plastic_white', { lod: 0, seg: 6, rotZ: 24, ...O });
        // Ceramic pin insulators along crossarms + diagonal V-braces
        for (const ix of [-0.68, -0.25, 0.32, 0.74]) {
          k.cyl([0.10 + ix, 0.26, 1.18], 0.035, 0.09, 'plastic_white', { lod: 0, seg: 6, ...O });
          k.cyl([0.10 + ix, 0.26, 1.48], 0.035, 0.09, 'plastic_white', { lod: 0, seg: 6, ...O });
        }
        k.limb([0.10, 0.22, 0.92], [-0.45, 0.24, 1.18], 0.016, 'metal_dark', { lod: 0, seg: 4 });
        k.limb([0.10, 0.22, 0.92], [0.65, 0.20, 1.18], 0.016, 'metal_dark', { lod: 0, seg: 4 });
        // Tangled multi-strand cables
        k.cable([-0.15, 0.54, -1.65], [-0.55, 0.28, 1.32], { sag: 0.28, r: 0.016, n: 6, seg: 4, mat: 'cable', lod: 0 });
        k.cable([0.16, 0.52, -1.68], [0.75, 0.22, 1.35], { sag: 0.24, r: 0.016, n: 6, seg: 4, mat: 'cable', lod: 0 });
        k.cable([-0.45, 0.26, 1.32], [-1.35, 0.03, 0.45], { sag: 0.12, r: 0.014, n: 5, seg: 4, mat: 'metal_dark', lod: 0 });
        k.cable([0.45, 0.24, 1.48], [1.25, 0.03, 0.25], { sag: 0.14, r: 0.014, n: 5, seg: 4, mat: 'cable', lod: 0 });
      }
      return;
    }

    // (d) Uprooted concrete footing block pulled partway out + bent twin-arm boulevard lamp OR highway sign gantry
    k.box([0, 0.06, -1.75], [0.64, 0.52, 0.64], 'concrete', { lod: 1, rotX: 34, rotY: 12, ...O });
    if (near) {
      k.box([0, 0.46, -1.52], [0.40, 0.06, 0.40], 'metal_dark', { lod: 0, rotX: 34, rotY: 12, ...O });
      for (const sx of [-0.14, 0.14]) for (const sz of [-0.14, 0.14]) {
        k.cyl([sx, 0.50, -1.52 + sz], 0.018, 0.04, 'chrome', { lod: 0, seg: 6, ...O });
      }
      for (let i = 0; i < 5; i++) {
        k.ball([(rr[i] - 0.5) * 1.1, 0.12, -1.75 + (rr[i + 5] - 0.5) * 0.9], 0.24, i % 2 ? 'soil' : 'asphalt', { lod: 0, detail: 0, squash: [1.3, 0.5, 1.1], ...O });
        k.limb([0, 0.14, -1.85], [(rr[10 + i] - 0.5) * 0.6, 0.04, -2.05 - rr[15 + i] * 0.3], 0.015, 'rust', { lod: 0, seg: 4 });
      }
    }
    const pTip = [0.10, 0.16, 1.55];
    k.limb([0, 0.44, -1.48], pTip, 0.10, 'steel_green', { lod: 2, seg: poleSeg, rEnd: 0.07, caps: false });
    if (near) {
      // Ornamental stepped base skirt on shaft
      k.limb([0, 0.44, -1.48], [0.02, 0.36, -0.85], 0.145, 'steel_green', { lod: 0, seg: 8, rEnd: 0.115 });
    }

    const isTwinLamp = rr[20] < 0.55;
    if (isTwinLamp) {
      for (const s of [-1, 1]) {
        const elbow = [pTip[0] + s * 0.65, 0.28 + (s > 0 ? 0.12 : 0), 1.82];
        const tip = [pTip[0] + s * 1.15, 0.16, 1.98];
        k.limb(pTip, elbow, 0.046, 'steel_green', { lod: 1, seg: sg, rEnd: 0.038 });
        k.limb(elbow, tip, 0.038, 'steel_green', { lod: 1, seg: sg, rEnd: 0.032 });
        if (near) {
          k.limb([0.08, 0.18, 1.25], [pTip[0] + s * 0.55, 0.22, 1.72], 0.020, 'steel_green', { lod: 0, seg: 4 });
        }
        k.box([tip[0], 0.06, tip[2]], [0.32, 0.14, 0.44], 'metal_dark', { lod: 1, rotY: s * 22, ...O });
        if (near) {
          k.box([tip[0], 0.03, tip[2]], [0.24, 0.04, 0.34], 'screen_off', { lod: 0, rotY: s * 22, ...O });
          k.ball([tip[0] + s * 0.18, 0.12, tip[2] + 0.25], 0.10, 'glass_clear', { lod: 0, detail: 0, squash: [1.2, 0.4, 0.8], ...O });
        }
      }
    } else {
      // Bent highway/street sign gantry frame with rear truss rails
      k.limb([0.08, 0.18, 0.95], [1.45, 0.26, 1.45], 0.048, 'metal', { lod: 1, seg: sg });
      tiltedSlab(k, 0.88, 0.04, 1.40, 18, 12, -0.78, 0.78, 0.0, 0.04, -0.44, 0.44, 'steel_green', { lod: 1 });
      if (near) {
        tiltedSlab(k, 0.88, 0.085, 1.40, 18, 12, -0.72, 0.72, 0.0, 0.022, -0.38, 0.38, 'metal_dark', { lod: 0 });
        for (const sx of [-0.55, 0.55]) {
          k.limb([0.88 + sx * 0.6, 0.12, 1.25], [0.88 + sx * 0.6, 0.14, 1.68], 0.020, 'metal', { lod: 0, seg: 4 });
        }
      }
    }
    if (near) {
      k.cable([-0.12, 0.32, -1.55], [0.25, 0.06, 0.85], { sag: 0.18, r: 0.016, n: 8, seg: 4, mat: 'cable', lod: 0 });
      k.cable([0.14, 0.34, -1.52], [-0.45, 0.05, 0.35], { sag: 0.14, r: 0.015, n: 6, seg: 4, mat: 'metal_dark', lod: 0 });
      k.cable([0.08, 0.18, 1.45], [0.95, 0.04, 1.85], { sag: 0.12, r: 0.014, n: 6, seg: 4, mat: 'cable', lod: 0 });
      for (let i = 0; i < 4; i++) {
        k.ball([(rr[i] - 0.5) * 1.4, 0.05, 1.55 + (rr[i + 4] - 0.5) * 0.9], 0.13, 'concrete', { lod: 0, detail: 0, squash: [1.3, 0.5, 0.9], ...O });
      }
    }
    return;
  }

  // =========================================================================
  // 3. BURNT_TREE (LOD2 <= 16 tris: just main trunk + primary fork!)
  // =========================================================================
  if (piece === 'burnt_tree') {
    const s = 0.88 + rr[0] * 0.32;
    const yaw = rr[1] * 360;
    const twigSeg = near ? 5 : 4;
    const branchSeg = near ? 7 : 5;
    const trunkSeg = k.lod === 0 ? 8 : k.lod === 1 ? 6 : 4; // 4 at LOD2 => 8 tris per caps:false limb!

    const branchTree = (nodes, lod2Count = 2) => {
      nodes.forEach(([a, b, r0, r1, mat, lod], idx) => {
        const wa = toWorld(0, 0, 0, yaw, 0, ...a);
        const wb = toWorld(0, 0, 0, yaw, 0, ...b);
        const seg = lod === 2 ? trunkSeg : (lod === 1 ? branchSeg : twigSeg);
        k.limb(wa, wb, r0, mat, { rEnd: r1, seg, lod, caps: lod === 2 ? false : near && r0 > 0.08 });
      });
    };

    // Ground soot/ash ring + fallen charred branch debris + bark plates (LOD0, zero Z-fighting)
    const groundDebris = (radius, fallenBranches) => {
      if (!near) return;
      k.cyl([0, 0.002, 0], radius * 0.72, 0.022, 'soot', { lod: 0, seg: 10, ...O });
      for (let i = 0; i < 6; i++) {
        const a = rr[10 + i] * 6.283, d = radius * (0.45 + rr[15 + i] * 0.55);
        k.ball([Math.cos(a) * d, 0.016, Math.sin(a) * d], 0.38, i % 2 ? 'soot' : 'trunk_dk', { lod: 0, detail: 0, squash: [1.3, 0.06, 0.9], rotY: a * 57, ...O });
      }
      // Charred bark ridges hugging lower trunk
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + rr[i];
        k.limb([Math.cos(a) * 0.18, 0.15, Math.sin(a) * 0.18], [Math.cos(a) * 0.14, 1.15 * s, Math.sin(a) * 0.14], 0.032, i % 2 ? 'trunk_dk' : 'soot', { rEnd: 0.018, seg: 4, lod: 0, caps: false });
      }
      fallenBranches.forEach(([a, b, r0, r1], idx) => {
        const wa = toWorld(0, 0, 0, yaw, 0, ...a);
        const wb = toWorld(0, 0, 0, yaw, 0, ...b);
        k.limb(wa, wb, r0, idx % 2 ? 'soot' : 'trunk_dk', { rEnd: r1, seg: 5, lod: 0 });
      });
    };

    // Root flare + charred bark ribs (LOD0)
    const rootFlare = (count, rBase, spread) => {
      if (!near) return;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rr[20 + i] * 0.5;
        const wa = toWorld(0, 0, 0, yaw, 0, Math.cos(a) * spread, 0.03, Math.sin(a) * spread);
        const wm = toWorld(0, 0, 0, yaw, 0, Math.cos(a) * spread * 0.55, 0.18 * s, Math.sin(a) * spread * 0.55);
        const wb = toWorld(0, 0, 0, yaw, 0, Math.cos(a) * rBase * 0.5, 0.55 * s, Math.sin(a) * rBase * 0.5);
        k.limb(wa, wm, rBase * 0.42, 'trunk_dk', { rEnd: rBase * 0.50, seg: 5, lod: 0, caps: false });
        k.limb(wm, wb, rBase * 0.52, 'soot', { rEnd: rBase * 0.34, seg: 5, lod: 0, caps: false });
      }
    };

    if (variant === 'a') {
      // (a) Tall forked boulevard tree with jagged broken crown
      const nodes = [
        // 2 LOD2 limbs = 16 tris at LOD2
        [[0, 0, 0], [0.18 * s, 2.7 * s, 0.08 * s], 0.25 * s, 0.16 * s, 'soot', 2],
        [[0.16 * s, 2.55 * s, 0.06 * s], [1.15 * s, 4.75 * s, 0.48 * s], 0.14 * s, 0.055 * s, 'soot', 2],
        // LOD1 primary forks & trunk top stub
        [[0.16 * s, 2.55 * s, 0.06 * s], [-0.95 * s, 4.45 * s, -0.38 * s], 0.13 * s, 0.05 * s, 'trunk_dk', 1],
        [[0.12 * s, 2.20 * s, 0.04 * s], [-0.28 * s, 3.65 * s, 0.92 * s], 0.10 * s, 0.038 * s, 'soot', 1],
        [[0.17 * s, 2.68 * s, 0.07 * s], [0.22 * s, 4.10 * s, -0.25 * s], 0.11 * s, 0.03 * s, 'trunk_dk', 1],
        // LOD0 secondary & tertiary jagged twigs
        [[0.72 * s, 3.80 * s, 0.30 * s], [1.55 * s, 5.10 * s, 0.10 * s], 0.055 * s, 0.018 * s, 'soot', 0],
        [[0.65 * s, 3.65 * s, 0.25 * s], [0.95 * s, 4.65 * s, 1.05 * s], 0.050 * s, 0.016 * s, 'trunk_dk', 0],
        [[1.02 * s, 4.45 * s, 0.42 * s], [1.62 * s, 4.88 * s, 0.72 * s], 0.038 * s, 0.014 * s, 'soot', 0],
        [[1.22 * s, 4.55 * s, 0.24 * s], [1.82 * s, 5.35 * s, -0.25 * s], 0.032 * s, 0.013 * s, 'trunk_dk', 0],
        [[0.85 * s, 4.15 * s, 0.65 * s], [1.35 * s, 4.92 * s, 1.32 * s], 0.030 * s, 0.013 * s, 'soot', 0],
        [[-0.55 * s, 3.65 * s, -0.20 * s], [-1.42 * s, 4.85 * s, 0.25 * s], 0.052 * s, 0.018 * s, 'soot', 0],
        [[-0.62 * s, 3.80 * s, -0.24 * s], [-1.15 * s, 4.65 * s, -1.02 * s], 0.048 * s, 0.016 * s, 'trunk_dk', 0],
        [[-0.85 * s, 4.25 * s, -0.34 * s], [-0.62 * s, 5.15 * s, -0.15 * s], 0.038 * s, 0.014 * s, 'soot', 0],
        [[-1.08 * s, 4.35 * s, 0.05 * s], [-1.72 * s, 4.95 * s, 0.55 * s], 0.032 * s, 0.013 * s, 'trunk_dk', 0],
        [[-0.92 * s, 4.28 * s, -0.72 * s], [-1.42 * s, 4.88 * s, -1.35 * s], 0.030 * s, 0.013 * s, 'soot', 0],
        [[-0.12 * s, 3.05 * s, 0.55 * s], [-0.72 * s, 3.95 * s, 1.25 * s], 0.042 * s, 0.015 * s, 'trunk_dk', 0],
        [[-0.08 * s, 2.95 * s, 0.48 * s], [0.35 * s, 3.85 * s, 1.28 * s], 0.040 * s, 0.015 * s, 'soot', 0],
        [[0.19 * s, 3.45 * s, -0.12 * s], [0.58 * s, 4.42 * s, -0.78 * s], 0.042 * s, 0.014 * s, 'soot', 0],
        [[0.42 * s, 4.02 * s, -0.52 * s], [0.82 * s, 4.72 * s, -1.12 * s], 0.028 * s, 0.013 * s, 'trunk_dk', 0],
        [[0.08 * s, 1.55 * s, 0.04 * s], [-0.52 * s, 2.15 * s, -0.45 * s], 0.065 * s, 0.022 * s, 'trunk_dk', 0],
        [[-0.25 * s, 1.85 * s, -0.22 * s], [-0.72 * s, 2.52 * s, -0.68 * s], 0.034 * s, 0.014 * s, 'soot', 0],
      ];
      branchTree(nodes);
      rootFlare(5, 0.24 * s, 0.52 * s);
      groundDebris(1.35 * s, [
        [[0.65, 0.04, 0.45], [1.45, 0.12, 0.85], 0.055, 0.025],
        [[1.02, 0.07, 0.64], [1.28, 0.16, 0.35], 0.03, 0.015],
        [[-0.95, 0.04, 0.25], [-0.45, 0.06, 0.95], 0.042, 0.018],
        [[-0.70, 0.05, 0.60], [-0.88, 0.12, 1.02], 0.026, 0.014],
      ]);
      return;
    }

    if (variant === 'b') {
      // (b) Trunk snapped mid-height with fallen charred upper trunk + branches beside it
      const nodes = [
        // 2 LOD2 limbs = 16 tris at LOD2 (standing stump + fallen upper trunk)
        [[0, 0, 0], [0.10 * s, 2.15 * s, 0.05 * s], 0.28 * s, 0.21 * s, 'soot', 2],
        [[0.38 * s, 0.32 * s, 0.22 * s], [2.25 * s, 0.16 * s, 0.85 * s], 0.19 * s, 0.11 * s, 'soot', 2],
        // LOD1 limbs on stump & fallen upper crown
        [[0.06 * s, 1.65 * s, 0.04 * s], [-0.85 * s, 2.75 * s, -0.35 * s], 0.10 * s, 0.038 * s, 'trunk_dk', 1],
        [[1.45 * s, 0.22 * s, 0.58 * s], [2.45 * s, 0.82 * s, 1.25 * s], 0.095 * s, 0.035 * s, 'soot', 1],
        [[1.75 * s, 0.20 * s, 0.68 * s], [2.55 * s, 0.35 * s, -0.15 * s], 0.088 * s, 0.030 * s, 'trunk_dk', 1],
        // LOD0 jagged splinters on stump + fallen twigs
        [[0.08 * s, 2.08 * s, 0.04 * s], [0.16 * s, 2.52 * s, 0.12 * s], 0.045 * s, 0.016 * s, 'wood_light', 0],
        [[0.12 * s, 2.05 * s, 0.00 * s], [-0.04 * s, 2.48 * s, -0.08 * s], 0.040 * s, 0.014 * s, 'trunk', 0],
        [[0.06 * s, 2.06 * s, 0.10 * s], [0.22 * s, 2.42 * s, -0.06 * s], 0.036 * s, 0.014 * s, 'wood_light', 0],
        [[0.38 * s, 0.32 * s, 0.22 * s], [0.18 * s, 0.48 * s, 0.14 * s], 0.042 * s, 0.015 * s, 'wood_light', 0],
        [[0.40 * s, 0.28 * s, 0.18 * s], [0.16 * s, 0.38 * s, 0.28 * s], 0.036 * s, 0.014 * s, 'trunk', 0],
        [[-0.45 * s, 2.25 * s, -0.18 * s], [-1.15 * s, 3.05 * s, 0.15 * s], 0.042 * s, 0.015 * s, 'soot', 0],
        [[-0.55 * s, 2.38 * s, -0.22 * s], [-0.95 * s, 3.12 * s, -0.82 * s], 0.036 * s, 0.014 * s, 'trunk_dk', 0],
        [[1.95 * s, 0.52 * s, 0.92 * s], [2.72 * s, 1.18 * s, 0.85 * s], 0.042 * s, 0.015 * s, 'soot', 0],
        [[2.15 * s, 0.65 * s, 1.05 * s], [2.85 * s, 0.98 * s, 1.55 * s], 0.032 * s, 0.013 * s, 'trunk_dk', 0],
        [[2.12 * s, 0.18 * s, 0.78 * s], [2.85 * s, 0.42 * s, 1.12 * s], 0.045 * s, 0.016 * s, 'trunk_dk', 0],
        [[2.15 * s, 0.26 * s, 0.28 * s], [2.68 * s, 0.75 * s, -0.45 * s], 0.036 * s, 0.014 * s, 'soot', 0],
        [[1.25 * s, 0.24 * s, 0.52 * s], [1.05 * s, 0.85 * s, -0.22 * s], 0.046 * s, 0.016 * s, 'soot', 0],
        [[1.12 * s, 0.58 * s, 0.12 * s], [1.45 * s, 1.08 * s, -0.45 * s], 0.028 * s, 0.013 * s, 'trunk_dk', 0],
      ];
      branchTree(nodes);
      rootFlare(5, 0.27 * s, 0.58 * s);
      groundDebris(1.55 * s, [
        [[-0.95, 0.04, 0.55], [-0.15, 0.08, 1.05], 0.05, 0.02],
        [[-0.55, 0.06, 0.80], [-0.72, 0.14, 1.25], 0.028, 0.014],
        [[0.85, 0.04, -0.55], [1.65, 0.05, -0.25], 0.045, 0.018],
      ]);
      return;
    }

    if (variant === 'c') {
      // (c) Gnarled wide-spreading park tree with hollow/split blackened fork
      const nodes = [
        // 2 LOD2 limbs = 16 tris
        [[0, 0, 0], [0.05 * s, 1.55 * s, 0.0], 0.34 * s, 0.26 * s, 'soot', 2],
        [[0.04 * s, 1.45 * s, 0.0], [1.65 * s, 2.85 * s, 0.65 * s], 0.17 * s, 0.07 * s, 'soot', 2],
        // LOD1 gnarled spreading boughs
        [[-0.04 * s, 1.45 * s, -0.02 * s], [-1.55 * s, 2.75 * s, -0.55 * s], 0.16 * s, 0.065 * s, 'trunk_dk', 1],
        [[0.02 * s, 1.52 * s, 0.04 * s], [0.15 * s, 2.95 * s, -1.25 * s], 0.13 * s, 0.048 * s, 'soot', 1],
        [[0.95 * s, 2.25 * s, 0.38 * s], [2.25 * s, 2.65 * s, -0.25 * s], 0.085 * s, 0.03 * s, 'soot', 1],
        // LOD0 crooked limbs & split fork stubs
        [[-0.85 * s, 2.15 * s, -0.32 * s], [-2.18 * s, 2.55 * s, 0.38 * s], 0.082 * s, 0.028 * s, 'trunk_dk', 0],
        [[0.85 * s, 2.15 * s, 0.34 * s], [1.35 * s, 3.45 * s, 1.15 * s], 0.072 * s, 0.024 * s, 'soot', 0],
        [[1.45 * s, 2.68 * s, 0.56 * s], [2.22 * s, 3.32 * s, 0.92 * s], 0.050 * s, 0.018 * s, 'trunk_dk', 0],
        [[1.65 * s, 2.52 * s, 0.04 * s], [2.48 * s, 2.95 * s, -0.55 * s], 0.038 * s, 0.014 * s, 'soot', 0],
        [[1.12 * s, 2.85 * s, 0.78 * s], [1.45 * s, 3.68 * s, 1.48 * s], 0.034 * s, 0.013 * s, 'trunk_dk', 0],
        [[-1.12 * s, 2.38 * s, -0.40 * s], [-1.85 * s, 3.38 * s, -0.95 * s], 0.062 * s, 0.020 * s, 'soot', 0],
        [[-1.55 * s, 2.35 * s, 0.02 * s], [-2.35 * s, 3.05 * s, 0.68 * s], 0.044 * s, 0.015 * s, 'soot', 0],
        [[-1.48 * s, 2.85 * s, -0.68 * s], [-2.05 * s, 3.55 * s, -1.25 * s], 0.034 * s, 0.013 * s, 'trunk_dk', 0],
        [[0.08 * s, 2.25 * s, -0.62 * s], [-0.45 * s, 3.25 * s, -1.55 * s], 0.055 * s, 0.018 * s, 'trunk_dk', 0],
        [[0.12 * s, 2.45 * s, -0.82 * s], [0.78 * s, 3.38 * s, -1.52 * s], 0.048 * s, 0.016 * s, 'soot', 0],
        [[0.0, 1.48 * s, 0.08 * s], [-0.15 * s, 2.15 * s, 0.78 * s], 0.068 * s, 0.022 * s, 'trunk', 0],
        [[-0.08 * s, 1.85 * s, 0.45 * s], [0.35 * s, 2.65 * s, 1.05 * s], 0.038 * s, 0.014 * s, 'soot', 0],
      ];
      branchTree(nodes);
      rootFlare(6, 0.34 * s, 0.72 * s);
      groundDebris(1.75 * s, [
        [[1.15, 0.04, -0.65], [2.05, 0.07, -0.25], 0.055, 0.022],
        [[-1.25, 0.04, 0.75], [-0.45, 0.06, 1.25], 0.048, 0.020],
        [[0.25, 0.04, 1.05], [0.85, 0.09, 1.45], 0.038, 0.016],
      ]);
      return;
    }

    // (d) Scorched twin-stem / leaning street tree with exposed roots and burnt curb litter
    const nodes = [
      // 2 LOD2 limbs = 16 tris (twin leaning stems)
      [[0, 0.12, 0], [0.85 * s, 3.15 * s, 0.35 * s], 0.19 * s, 0.08 * s, 'soot', 2],
      [[-0.08, 0.10, -0.05], [-0.55 * s, 2.65 * s, -0.35 * s], 0.16 * s, 0.07 * s, 'soot', 2],
      // LOD1 secondary branches
      [[0.48 * s, 1.85 * s, 0.20 * s], [1.45 * s, 3.45 * s, -0.25 * s], 0.095 * s, 0.035 * s, 'trunk_dk', 1],
      [[0.62 * s, 2.35 * s, 0.25 * s], [1.15 * s, 3.85 * s, 0.92 * s], 0.085 * s, 0.032 * s, 'soot', 1],
      [[-0.35 * s, 1.65 * s, -0.22 * s], [-1.18 * s, 3.10 * s, 0.25 * s], 0.085 * s, 0.030 * s, 'trunk_dk', 1],
      // LOD0 tertiary limbs & upturned roots
      [[0.98 * s, 2.68 * s, 0.02 * s], [1.85 * s, 3.68 * s, -0.48 * s], 0.045 * s, 0.015 * s, 'soot', 0],
      [[0.85 * s, 3.05 * s, 0.55 * s], [1.55 * s, 4.10 * s, 1.25 * s], 0.042 * s, 0.014 * s, 'trunk_dk', 0],
      [[1.22 * s, 3.12 * s, -0.14 * s], [1.72 * s, 3.88 * s, 0.32 * s], 0.032 * s, 0.013 * s, 'soot', 0],
      [[0.78 * s, 2.92 * s, 0.32 * s], [0.42 * s, 3.72 * s, 0.78 * s], 0.034 * s, 0.013 * s, 'trunk_dk', 0],
      [[-0.72 * s, 2.35 * s, 0.02 * s], [-1.48 * s, 3.45 * s, 0.58 * s], 0.042 * s, 0.015 * s, 'soot', 0],
      [[-0.45 * s, 2.15 * s, -0.28 * s], [-0.88 * s, 3.25 * s, -0.95 * s], 0.048 * s, 0.016 * s, 'soot', 0],
      [[-0.95 * s, 2.75 * s, 0.14 * s], [-1.52 * s, 3.35 * s, -0.35 * s], 0.032 * s, 0.013 * s, 'trunk_dk', 0],
      [[-0.38 * s, 2.25 * s, -0.22 * s], [-0.22 * s, 3.15 * s, 0.42 * s], 0.030 * s, 0.013 * s, 'soot', 0],
      // Exposed upturned roots gripping broken soil/curb
      [[-0.65 * s, 0.04, -0.25 * s], [-0.08 * s, 0.35 * s, -0.05 * s], 0.068 * s, 0.095 * s, 'trunk', 0],
      [[-0.35 * s, 0.04, 0.52 * s], [0.02 * s, 0.28 * s, 0.05 * s], 0.058 * s, 0.085 * s, 'soot', 0],
      [[0.55 * s, 0.03, 0.32 * s], [0.08 * s, 0.22 * s, 0.04 * s], 0.062 * s, 0.090 * s, 'soot', 0],
      [[0.18 * s, 0.03, -0.55 * s], [0.02 * s, 0.24 * s, -0.06 * s], 0.052 * s, 0.080 * s, 'trunk_dk', 0],
      [[-0.82 * s, 0.03, 0.18 * s], [-0.35 * s, 0.18 * s, -0.10 * s], 0.045 * s, 0.065 * s, 'soot', 0],
    ];
    branchTree(nodes);
    if (near) {
      k.box([-0.25, 0, 0.45], [0.55, 0.14, 0.22], 'concrete', { lod: 0, rotY: 22, rotZ: -12, ...O });
      k.box([0.42, 0, -0.42], [0.42, 0.12, 0.24], 'concrete', { lod: 0, rotY: -35, rotZ: 10, ...O });
    }
    groundDebris(1.45 * s, [
      [[0.75, 0.04, 0.75], [1.45, 0.07, 0.35], 0.042, 0.018],
      [[-0.85, 0.04, -0.55], [-0.25, 0.06, -1.05], 0.045, 0.018],
      [[0.15, 0.04, 0.95], [0.75, 0.09, 1.25], 0.032, 0.015],
    ]);
    return;
  }

  // =========================================================================
  // 4. BROKEN_HYDRANT
  // =========================================================================
  if (piece === 'broken_hydrant') {
    const sg = near ? 10 : 6;
    const hMat = variant === 'd' ? (rr[0] < 0.55 ? 'plastic_yellow' : 'plastic_red') : 'plastic_red';
    const capMat = variant === 'd' ? 'metal' : 'brass';

    // Multi-lobe organic water puddle: 1 main cyl (top y=0.024) + squashed ball lobes (curved, zero coplanar Z-fighting)
    const puddle = (cx, cz, sc, lobes) => {
      k.cyl([cx, 0.002, cz], 0.68 * sc, 0.022, 'water', { lod: 1, seg: near ? 14 : 8, ...O });
      for (let i = 0; i < lobes; i++) {
        const a = rr[i] * 6.283 + (i / lobes) * 6.283;
        const d = (0.48 + rr[10 + i] * 0.38) * sc;
        const rL = (0.34 + rr[20 + i] * 0.18) * sc;
        k.ball([cx + Math.cos(a) * d, 0.014, cz + Math.sin(a) * d], rL, 'water', {
          lod: i < 2 ? 1 : 0,
          detail: near ? 1 : 0,
          squash: [1.35, 0.045, 0.92],
          rotY: a * 57,
          ...O,
        });
      }
    };

    // Detailed hydrant body helper oriented along a local tilt
    const hydrantAssembly = (ox, oy, oz, yaw, tilt, bodyMat, missingCap = false) => {
      // Base collar + main barrel
      tiltedSlab(k, ox, oy, oz, yaw, tilt, -0.14, 0.14, 0.03, 0.55, -0.14, 0.14, bodyMat, { lod: 1 });
      // Wait: use limb for round cylindrical hydrant barrel! Smooth & round!
      const b0 = toWorld(ox, oy, oz, yaw, tilt, 0, 0.02, 0);
      const b1 = toWorld(ox, oy, oz, yaw, tilt, 0, 0.54, 0);
      k.limb(b0, b1, 0.135, bodyMat, { lod: 1, seg: sg });
      // Collar ring + dome bonnet
      const c0 = toWorld(ox, oy, oz, yaw, tilt, 0, 0.48, 0);
      const c1 = toWorld(ox, oy, oz, yaw, tilt, 0, 0.56, 0);
      k.limb(c0, c1, 0.155, bodyMat, { lod: 1, seg: sg });
      const dTop = toWorld(ox, oy, oz, yaw, tilt, 0, 0.60, 0);
      k.ball(dTop, 0.138, bodyMat, { lod: 1, detail: near ? 1 : 0, squash: [1, 0.62, 1], ...O });
      // Pentagon operating nut on top
      const n0 = toWorld(ox, oy, oz, yaw, tilt, 0, 0.68, 0);
      const n1 = toWorld(ox, oy, oz, yaw, tilt, 0, 0.74, 0);
      k.limb(n0, n1, 0.036, capMat, { lod: 0, seg: 5 });

      // Two side hose nozzles + front steamer port + hanging chains
      if (near) {
        for (const sx of [-1, 1]) {
          const sA = toWorld(ox, oy, oz, yaw, tilt, sx * 0.12, 0.36, 0);
          const sB = toWorld(ox, oy, oz, yaw, tilt, sx * 0.22, 0.36, 0);
          k.limb(sA, sB, 0.052, capMat, { lod: 0, seg: 6 });
          if (!(missingCap && sx > 0)) {
            const cA = toWorld(ox, oy, oz, yaw, tilt, sx * 0.22, 0.36, 0);
            const cB = toWorld(ox, oy, oz, yaw, tilt, sx * 0.26, 0.36, 0);
            k.limb(cA, cB, 0.062, 'metal', { lod: 0, seg: 6 });
          }
          // Hanging chain links from nozzle neck down along barrel
          const ch0 = toWorld(ox, oy, oz, yaw, tilt, sx * 0.21, 0.31, 0.02);
          const ch1 = toWorld(ox, oy, oz, yaw, tilt, sx * 0.18, 0.19, 0.03);
          const ch2 = toWorld(ox, oy, oz, yaw, tilt, sx * 0.14, 0.12, 0.02);
          k.limb(ch0, ch1, 0.012, 'chrome', { lod: 0, seg: 4, caps: false });
          k.limb(ch1, ch2, 0.012, 'chrome', { lod: 0, seg: 4, caps: false });
        }
        // Front steamer nozzle (+Z)
        const fA = toWorld(ox, oy, oz, yaw, tilt, 0, 0.34, 0.11);
        const fB = toWorld(ox, oy, oz, yaw, tilt, 0, 0.34, 0.21);
        k.limb(fA, fB, 0.072, capMat, { lod: 0, seg: 8 });
        if (!missingCap) {
          const fcA = toWorld(ox, oy, oz, yaw, tilt, 0, 0.34, 0.21);
          const fcB = toWorld(ox, oy, oz, yaw, tilt, 0, 0.34, 0.25);
          k.limb(fcA, fcB, 0.082, 'metal', { lod: 0, seg: 6 });
        }
      }
    };

    if (variant === 'a') {
      // (a) Leaning sheared hydrant with bolted base flange, pentagon nut, side nozzles + chains, multi-lobe organic puddle
      k.cyl([0, 0, 0], 0.19, 0.045, 'metal_dark', { lod: 1, seg: sg, ...O });
      k.cyl([0, 0.045, 0], 0.11, 0.08, 'metal', { lod: 0, seg: 8, ...O });
      if (near) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          k.cyl([Math.cos(a) * 0.155, 0.045, Math.sin(a) * 0.155], 0.016, 0.025, 'chrome', { lod: 0, seg: 6, ...O });
        }
      }
      // Replace boxy tiltedSlab check: draw pure round limb/ball assembly for hydrant!
      const yaw = (rr[1] - 0.5) * 40, tilt = -24 - rr[2] * 10;
      const b0 = toWorld(0, 0.07, 0, yaw, tilt, 0, 0.0, 0);
      const b1 = toWorld(0, 0.07, 0, yaw, tilt, 0, 0.54, 0);
      k.limb(b0, b1, 0.135, hMat, { lod: 1, seg: sg });
      k.limb(toWorld(0, 0.07, 0, yaw, tilt, 0, 0.48, 0), toWorld(0, 0.07, 0, yaw, tilt, 0, 0.56, 0), 0.155, hMat, { lod: 1, seg: sg });
      k.ball(toWorld(0, 0.07, 0, yaw, tilt, 0, 0.60, 0), 0.138, hMat, { lod: 1, detail: near ? 1 : 0, squash: [1, 0.62, 1], ...O });
      if (near) {
        k.limb(toWorld(0, 0.07, 0, yaw, tilt, 0, 0.68, 0), toWorld(0, 0.07, 0, yaw, tilt, 0, 0.74, 0), 0.036, 'brass', { lod: 0, seg: 5 });
        for (const sx of [-1, 1]) {
          k.limb(toWorld(0, 0.07, 0, yaw, tilt, sx * 0.12, 0.36, 0), toWorld(0, 0.07, 0, yaw, tilt, sx * 0.22, 0.36, 0), 0.052, 'brass', { lod: 0, seg: 6 });
          k.limb(toWorld(0, 0.07, 0, yaw, tilt, sx * 0.22, 0.36, 0), toWorld(0, 0.07, 0, yaw, tilt, sx * 0.26, 0.36, 0), 0.062, 'metal', { lod: 0, seg: 6 });
          const ch0 = toWorld(0, 0.07, 0, yaw, tilt, sx * 0.21, 0.31, 0.02);
          const ch1 = toWorld(0, 0.07, 0, yaw, tilt, sx * 0.18, 0.19, 0.03);
          const ch2 = toWorld(0, 0.07, 0, yaw, tilt, sx * 0.14, 0.12, 0.02);
          k.limb(ch0, ch1, 0.012, 'chrome', { lod: 0, seg: 4, caps: false });
          k.limb(ch1, ch2, 0.012, 'chrome', { lod: 0, seg: 4, caps: false });
        }
        k.limb(toWorld(0, 0.07, 0, yaw, tilt, 0, 0.34, 0.11), toWorld(0, 0.07, 0, yaw, tilt, 0, 0.34, 0.21), 0.072, 'brass', { lod: 0, seg: 8 });
        k.limb(toWorld(0, 0.07, 0, yaw, tilt, 0, 0.34, 0.21), toWorld(0, 0.07, 0, yaw, tilt, 0, 0.34, 0.25), 0.082, 'metal', { lod: 0, seg: 6 });
      }
      puddle(0.28, 0.20, 1.15, 5);
      return;
    }

    if (variant === 'b') {
      // (b) Knocked completely off its bolted base flange lying sideways + cracked concrete curb chunk + spraying/pooled water
      k.cyl([0, 0, 0], 0.19, 0.05, 'metal_dark', { lod: 1, seg: sg, ...O });
      k.cyl([0, 0.05, 0], 0.095, 0.10, 'metal', { lod: 1, seg: 8, ...O });
      if (near) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          k.cyl([Math.cos(a) * 0.155, 0.05, Math.sin(a) * 0.155], 0.016, 0.026, 'chrome', { lod: 0, seg: 6, ...O });
        }
        // Spraying water plume arching out of sheared riser pipe
        k.limb([0, 0.14, 0], [0.10, 0.56, 0.12], 0.048, 'glass_clear', { lod: 0, seg: 6, rEnd: 0.075 });
        k.limb([0.10, 0.56, 0.12], [0.35, 0.42, 0.32], 0.070, 'water', { lod: 0, seg: 6, rEnd: 0.095 });
        k.ball([0.12, 0.62, 0.14], 0.12, 'glass_clear', { lod: 0, detail: 0, squash: [1.1, 1.3, 1.1], ...O });
      }
      // Sideways knocked-off hydrant barrel lying at ~86 deg
      const hx = 0.62, hz = -0.18, hyaw = 25;
      k.limb(toWorld(hx, 0.15, hz, hyaw, 88, 0, -0.25, 0), toWorld(hx, 0.15, hz, hyaw, 88, 0, 0.30, 0), 0.135, hMat, { lod: 1, seg: sg });
      k.ball(toWorld(hx, 0.15, hz, hyaw, 88, 0, 0.35, 0), 0.138, hMat, { lod: 1, detail: near ? 1 : 0, squash: [1, 0.62, 1], ...O });
      if (near) {
        k.limb(toWorld(hx, 0.15, hz, hyaw, 88, 0, 0.42, 0), toWorld(hx, 0.15, hz, hyaw, 88, 0, 0.48, 0), 0.036, 'brass', { lod: 0, seg: 5 });
        k.limb(toWorld(hx, 0.15, hz, hyaw, 88, -0.12, 0.10, 0), toWorld(hx, 0.15, hz, hyaw, 88, -0.22, 0.10, 0), 0.052, 'brass', { lod: 0, seg: 6 });
        k.limb(toWorld(hx, 0.15, hz, hyaw, 88, 0.12, 0.10, 0), toWorld(hx, 0.15, hz, hyaw, 88, 0.22, 0.10, 0), 0.052, 'brass', { lod: 0, seg: 6 });
        // Cracked concrete curb chunk
        k.box([-0.55, 0.02, -0.35], [0.78, 0.15, 0.34], 'concrete', { lod: 0, rotY: 16, rotZ: 12, ...O });
      }
      puddle(0.22, 0.35, 1.25, 5);
      return;
    }

    if (variant === 'c') {
      // (c) Crushed/bent hydrant wedged against a bent bollard with puddle + wet skid
      k.cyl([-0.38, 0, -0.12], 0.15, 0.04, 'concrete', { lod: 1, seg: 8, ...O });
      k.limb([-0.38, 0.04, -0.12], [-0.28, 0.42, -0.08], 0.095, 'plastic_yellow', { lod: 1, seg: sg });
      k.limb([-0.28, 0.42, -0.08], [0.05, 0.85, 0.08], 0.090, 'plastic_yellow', { lod: 1, seg: sg });
      // Crushed hydrant wedged against bollard
      k.cyl([0.16, 0, 0.05], 0.17, 0.04, 'metal_dark', { lod: 1, seg: sg, ...O });
      k.limb([0.16, 0.03, 0.05], [-0.04, 0.52, 0.16], 0.132, hMat, { lod: 1, seg: sg });
      k.ball([-0.06, 0.56, 0.18], 0.135, hMat, { lod: 1, detail: near ? 1 : 0, squash: [1.1, 0.58, 0.95], ...O });
      if (near) {
        k.limb([-0.08, 0.62, 0.20], [-0.11, 0.68, 0.22], 0.035, 'brass', { lod: 0, seg: 5 });
        k.limb([0.04, 0.32, 0.12], [0.22, 0.34, 0.16], 0.052, 'brass', { lod: 0, seg: 6 });
        k.limb([0.02, 0.30, 0.22], [0.00, 0.32, 0.32], 0.068, 'brass', { lod: 0, seg: 8 });
        // Wet skid streak along pavement
        k.ball([-0.68, 0.012, 0.62], 0.42, 'soot', { lod: 0, detail: 0, squash: [2.2, 0.03, 0.45], rotY: -24, ...O });
      }
      puddle(0.24, 0.28, 1.10, 4);
      return;
    }

    // (d) Sunken/tilted yellow or red hydrant with broken valve stem, loose cap, wide irregular water pool
    const yaw = (rr[1] - 0.5) * 45, tilt = 22 + rr[2] * 12;
    k.limb(toWorld(0, -0.06, 0, yaw, tilt, 0, 0, 0), toWorld(0, -0.06, 0, yaw, tilt, 0, 0.44, 0), 0.138, hMat, { lod: 1, seg: sg });
    k.ball(toWorld(0, -0.06, 0, yaw, tilt, 0, 0.48, 0), 0.14, hMat, { lod: 1, detail: near ? 1 : 0, squash: [1, 0.62, 1], ...O });
    if (near) {
      // Broken/bent valve stem sticking sideways out of top
      k.limb(toWorld(0, -0.06, 0, yaw, tilt, 0, 0.54, 0), toWorld(0, -0.06, 0, yaw, tilt, 0.12, 0.64, 0.06), 0.020, 'brass', { lod: 0, seg: 5 });
      for (const sx of [-1, 1]) {
        k.limb(toWorld(0, -0.06, 0, yaw, tilt, sx * 0.12, 0.28, 0), toWorld(0, -0.06, 0, yaw, tilt, sx * 0.22, 0.28, 0), 0.052, capMat, { lod: 0, seg: 6 });
      }
      // Loose cap resting in the puddle + cracked pavement blocks around sunken base
      k.cyl([0.48, 0.025, 0.38], 0.075, 0.045, capMat, { lod: 0, seg: 6, ...O });
      k.box([-0.24, 0.015, -0.22], [0.34, 0.06, 0.28], 'asphalt', { lod: 0, rotY: 20, rotZ: 14, ...O });
      k.box([0.24, 0.015, -0.24], [0.30, 0.06, 0.26], 'concrete', { lod: 0, rotY: -28, rotZ: -12, ...O });
    }
    puddle(0.18, 0.22, 1.35, 6);
    return;
  }

  // =========================================================================
  // 5. LOOTED_SHELF (NO boxy cube chairs or solid box shelves!)
  // =========================================================================
  if (piece === 'looted_shelf') {
    const sg = near ? 8 : 5;

    // Small spilled can / bottle / box helpers (LOD0, grid+jitter prevents overlap & Z-fighting)
    const spilledGoods = (ox, oz, count, spread) => {
      if (!near) return;
      const cols = 4;
      for (let i = 0; i < count; i++) {
        const gx = ((i % cols) - (cols - 1) / 2) * (spread * 0.55);
        const gz = (Math.floor(i / cols) - 1) * (spread * 0.52);
        const x = ox + gx + (rr[i] - 0.5) * 0.18;
        const z = oz + gz + (rr[10 + i] - 0.5) * 0.18;
        const ry = rr[20 + i] * 360;
        const kind = i % 3;
        if (kind === 0) {
          // Small cardboard / cereal carton (unique height per item)
          k.box([x, 0.004 + (i % 4) * 0.010, z], [0.17, 0.08 + i * 0.011, 0.22], pickR(['cardboard', 'plastic_red', 'plastic_blue', 'plastic_yellow'], 30 + i), { lod: 0, rotY: ry, ...O });
        } else if (kind === 1) {
          // Tipped can lying horizontally
          const p0 = toWorld(x, 0.04, z, ry, 0, -0.06, 0, 0);
          const p1 = toWorld(x, 0.04, z, ry, 0, 0.06, 0, 0);
          k.limb(p0, p1, 0.036, pickR(['plastic_red', 'metal', 'plastic_blue', 'plastic_green'], 35 + i), { lod: 0, seg: 6 });
        } else {
          // Bottle standing or tipped
          const p0 = toWorld(x, 0.038, z, ry, 0, -0.10, 0, 0);
          const p1 = toWorld(x, 0.038, z, ry, 0, 0.06, 0, 0);
          k.limb(p0, p1, 0.036, pickR(['glass_bottle', 'glass_clear', 'plastic_green'], 40 + i), { lod: 0, seg: 6, rEnd: 0.018 });
        }
      }
    };

    if (variant === 'a') {
      // (a) Supermarket open-frame metal gondola shelf tipped over: upright T-posts, thin back panel, angled shelf trays + front lip rails + scattered goods
      const yaw = (rr[0] - 0.5) * 40, tilt = 76;
      const oy = 0.24, frameMat = 'metal_dark', trayMat = pickR(['plastic_white', 'metal'], 1);
      // 2 upright T-posts + T-feet + top cross tie
      for (const sz of [-0.68, 0.68]) {
        k.limb(toWorld(0, oy, 0, yaw, tilt, 0, 0, sz), toWorld(0, oy, 0, yaw, tilt, 0, 1.72, sz), 0.032, frameMat, { lod: 1, seg: 5 });
        k.limb(toWorld(0, oy, 0, yaw, tilt, -0.24, 0.02, sz), toWorld(0, oy, 0, yaw, tilt, 0.36, 0.02, sz), 0.030, frameMat, { lod: 1, seg: 5 });
      }
      k.limb(toWorld(0, oy, 0, yaw, tilt, 0, 1.70, -0.68), toWorld(0, oy, 0, yaw, tilt, 0, 1.70, 0.68), 0.026, frameMat, { lod: 1, seg: 4 });
      // Thin back panel
      tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.035, -0.005, 0.10, 1.66, -0.66, 0.66, 'metal', { lod: 1 });
      // 4 open shelf trays projecting toward +X (tipped downward toward ground) + brackets + front lip rails + wire dividers
      const shelves = [0.16, 0.62, 1.08, 1.52];
      shelves.forEach((sy, idx) => {
        const lod = idx < 3 ? 1 : 0;
        tiltedSlab(k, 0, oy, 0, yaw, tilt, 0.01, 0.42, sy, sy + 0.032, -0.66, 0.66, trayMat, { lod });
        if (near) {
          // Front lip rail & price-tag molding along shelf edge
          k.limb(toWorld(0, oy, 0, yaw, tilt, 0.41, sy + 0.055, -0.65), toWorld(0, oy, 0, yaw, tilt, 0.41, sy + 0.055, 0.65), 0.013, 'chrome', { lod: 0, seg: 4 });
          // Wire dividers across shelf
          for (const dz of [-0.30, 0.0, 0.30]) {
            k.limb(toWorld(0, oy, 0, yaw, tilt, 0.03, sy + 0.05, dz), toWorld(0, oy, 0, yaw, tilt, 0.40, sy + 0.05, dz), 0.012, 'metal', { lod: 0, seg: 4 });
          }
          // Under-shelf angled support brackets
          for (const sz of [-0.62, 0.62]) {
            k.limb(toWorld(0, oy, 0, yaw, tilt, 0.02, sy - 0.12, sz), toWorld(0, oy, 0, yaw, tilt, 0.34, sy, sz), 0.015, frameMat, { lod: 0, seg: 4 });
          }
        }
      });
      if (near) {
        // Vertical back ribs & bottom kickplate
        for (const dz of [-0.42, 0.0, 0.42]) {
          k.limb(toWorld(0, oy, 0, yaw, tilt, 0.005, 0.12, dz), toWorld(0, oy, 0, yaw, tilt, 0.005, 1.66, dz), 0.014, 'metal_dark', { lod: 0, seg: 4 });
        }
        // Tipped plastic shopping basket beside fallen rack
        const bx = -0.58, bz = 0.72, byaw = yaw - 45;
        tiltedSlab(k, bx, 0.14, bz, byaw, 92, -0.18, 0.18, 0.0, 0.024, -0.13, 0.13, 'plastic_red', { lod: 0 });
        for (const sx of [-0.16, 0.16]) for (const sz of [-0.11, 0.11]) {
          k.limb(toWorld(bx, 0.14, bz, byaw, 92, sx, 0.02, sz), toWorld(bx, 0.14, bz, byaw, 92, sx * 1.15, 0.22, sz * 1.15), 0.013, 'plastic_red', { lod: 0, seg: 4 });
        }
      }
      spilledGoods(0.78, 0.15, 14, 0.90);
      return;
    }

    if (variant === 'b') {
      // (b) Overturned cafe patio set: round bistro table w/ pedestal & splayed feet + 2-3 real legged chairs + broken patio umbrella
      const yaw = (rr[0] - 0.5) * 40;
      const chairMat = pickR(['wood', 'accent', 'metal'], 1);

      // Tipped round bistro table (resting on tabletop rim & splayed feet)
      const tx = -0.35, tz = 0.0, tyaw = yaw + 18, ttilt = 72;
      const topCenter = toWorld(tx, 0.36, tz, tyaw, ttilt, 0, 0.72, 0);
      const topUnder = toWorld(tx, 0.36, tz, tyaw, ttilt, 0, 0.68, 0);
      k.limb(topUnder, topCenter, 0.42, 'sign', { lod: 1, seg: near ? 12 : 6 });
      // Central pedestal column + 4 splayed feet
      const pedBot = toWorld(tx, 0.36, tz, tyaw, ttilt, 0, 0.06, 0);
      k.limb(pedBot, topUnder, 0.036, 'metal_dark', { lod: 1, seg: 6 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.78;
        const foot = toWorld(tx, 0.36, tz, tyaw, ttilt, Math.cos(a) * 0.34, 0.01, Math.sin(a) * 0.34);
        k.limb(pedBot, foot, 0.022, 'metal_dark', { lod: i < 2 ? 1 : 0, seg: 4 });
      }

      // Real legged cafe chair helper (4 thin legs + thin seat + 2 upright posts + curved backrest)
      const cafeChair = (cx, cz, cyaw, ctilt, oy, lodMain) => {
        // Thin seat slab
        tiltedSlab(k, cx, oy, cz, cyaw, ctilt, -0.20, 0.20, 0.43, 0.465, -0.20, 0.20, chairMat, { lod: lodMain });
        // 4 splayed legs
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          k.limb(toWorld(cx, oy, cz, cyaw, ctilt, sx * 0.19, 0.0, sz * 0.19), toWorld(cx, oy, cz, cyaw, ctilt, sx * 0.16, 0.44, sz * 0.16), 0.016, 'metal_dark', { lod: lodMain, seg: 4 });
        }
        // 2 backrest uprights (LOD0) + curved 3-segment top rail + middle cross slat + leg stretchers
        if (near) {
          for (const sz of [-0.16, 0.16]) {
            k.limb(toWorld(cx, oy, cz, cyaw, ctilt, -0.17, 0.46, sz), toWorld(cx, oy, cz, cyaw, ctilt, -0.22, 0.88, sz), 0.016, 'metal_dark', { lod: 0, seg: 4 });
          }
          const rPts = [[-0.22, 0.85, -0.17], [-0.25, 0.87, 0], [-0.22, 0.85, 0.17]];
          for (let i = 0; i < 2; i++) {
            k.limb(toWorld(cx, oy, cz, cyaw, ctilt, ...rPts[i]), toWorld(cx, oy, cz, cyaw, ctilt, ...rPts[i + 1]), 0.022, chairMat, { lod: 0, seg: 5 });
          }
          k.limb(toWorld(cx, oy, cz, cyaw, ctilt, -0.20, 0.66, -0.16), toWorld(cx, oy, cz, cyaw, ctilt, -0.20, 0.66, 0.16), 0.018, chairMat, { lod: 0, seg: 4 });
          k.limb(toWorld(cx, oy, cz, cyaw, ctilt, -0.17, 0.18, -0.17), toWorld(cx, oy, cz, cyaw, ctilt, 0.17, 0.18, 0.17), 0.012, 'metal_dark', { lod: 0, seg: 4 });
        }
      };

      // 2 tipped chairs + optional 3rd chair
      cafeChair(0.75, -0.35, yaw - 34, -95, 0.24, 1);
      cafeChair(0.52, 0.72, yaw + 110, 78, 0.22, 1);
      if (rr[2] < 0.75) cafeChair(-1.15, 0.55, yaw - 125, 32, 0.12, 0);

      // Broken patio umbrella pole + weighted base + collapsed torn canopy ribs/fabric
      k.cyl([-1.05, 0, -0.85], 0.24, 0.06, 'concrete', { lod: 1, seg: 6, ...O });
      k.limb([-1.05, 0.04, -0.85], [-0.55, 0.35, -0.65], 0.026, 'metal', { lod: 1, seg: 4 });
      const hub = [0.25, 0.14, -1.25];
      k.limb([-0.55, 0.35, -0.65], hub, 0.024, 'metal', { lod: 1, seg: 4 });
      if (near) {
        const ribAngles = [0, 62, 128, 194, 260, 315];
        ribAngles.forEach((ra, i) => {
          const rad = (ra * Math.PI) / 180;
          const rTip = [hub[0] + Math.cos(rad) * 0.78, 0.04 + (i % 2) * 0.05, hub[2] + Math.sin(rad) * 0.78];
          k.limb(hub, rTip, 0.013, 'metal_dark', { lod: 0, seg: 4 });
          if (i % 2 === 0) {
            tiltedSlab(k, (hub[0] + rTip[0]) / 2, 0.05, (hub[2] + rTip[2]) / 2, ra + 90, 14 + i * 3, -0.26, 0.26, 0.0, 0.022, -0.32, 0.32, 'awning', { lod: 0 });
          }
        });
        // Fallen coffee cups & saucers
        for (let i = 0; i < 3; i++) {
          const sx = 0.05 + i * 0.34, sz = 0.45 + (i % 2) * 0.22;
          k.cyl([sx, 0.004 + i * 0.008, sz], 0.08, 0.022, 'plastic_white', { lod: 0, seg: 8, ...O });
          k.limb([sx + 0.06, 0.04, sz], [sx + 0.14, 0.04, sz + 0.04], 0.032, 'plastic_white', { lod: 0, seg: 6 });
        }
      }
      return;
    }

    if (variant === 'c') {
      // (c) Toppled glass-front vending machine / beverage cooler lying on its back/side (recessed interior, shelves, shattered glass, spilled cans, cord)
      const yaw = (rr[0] - 0.5) * 40, tilt = 85;
      const cabMat = pickR(['plastic_red', 'plastic_blue', 'accent'], 1);
      const oy = 0.38;
      // 5-walled hollow cabinet (clean butt joints, zero shared coplanar faces!)
      tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.34, -0.26, 0.12, 1.74, -0.43, 0.43, cabMat, { lod: 1 }); // back wall
      tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.34, 0.34, 0.0, 0.12, -0.43, 0.43, cabMat, { lod: 1 });  // bottom plinth
      tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.34, 0.34, 1.74, 1.84, -0.43, 0.43, cabMat, { lod: 1 }); // top header
      tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.34, 0.34, 0.0, 1.84, -0.52, -0.44, cabMat, { lod: 1 }); // left wall
      tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.34, 0.34, 0.0, 1.84, 0.44, 0.52, cabMat, { lod: 1 });  // right wall
      // Dark interior liner inside back wall (separated cleanly by +0.025m from back wall)
      tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.235, -0.205, 0.15, 1.71, -0.40, 0.40, 'screen_off', { lod: 1 });
      // 4 interior wire shelf trays + front edge bars + remaining cans inside
      [0.44, 0.80, 1.16, 1.50].forEach((sy, idx) => {
        tiltedSlab(k, 0, oy, 0, yaw, tilt, -0.18, 0.24, sy, sy + 0.024, -0.42, 0.42, 'metal', { lod: idx < 2 ? 1 : 0 });
        if (near) {
          k.limb(toWorld(0, oy, 0, yaw, tilt, 0.24, sy + 0.04, -0.41), toWorld(0, oy, 0, yaw, tilt, 0.24, sy + 0.04, 0.41), 0.013, 'chrome', { lod: 0, seg: 4 });
          for (const bz of [-0.24, 0.0, 0.24]) {
            k.limb(toWorld(0, oy, 0, yaw, tilt, -0.16, sy + 0.03, bz), toWorld(0, oy, 0, yaw, tilt, 0.22, sy + 0.03, bz), 0.012, 'metal_dark', { lod: 0, seg: 4 });
          }
          // 1-2 bottles still wedged inside cooler
          k.limb(toWorld(0, oy, 0, yaw, tilt, -0.06, sy + 0.06, -0.2 + idx * 0.12), toWorld(0, oy, 0, yaw, tilt, 0.08, sy + 0.06, -0.2 + idx * 0.12), 0.032, idx % 2 ? 'plastic_red' : 'glass_bottle', { lod: 0, seg: 6 });
        }
      });
      // Detached/bent glass door frame beside cooler + lower compressor grille
      if (near) {
        for (let i = 0; i < 4; i++) {
          const gz = -0.30 + i * 0.20;
          k.limb(toWorld(0, oy, 0, yaw, tilt, 0.35, 0.04, gz), toWorld(0, oy, 0, yaw, tilt, 0.35, 0.10, gz), 0.014, 'metal_dark', { lod: 0, seg: 4 });
        }
        for (const bar of [
          [[-0.46, 0.02, -0.46], [-0.46, 0.02, 0.46]],
          [[0.46, 0.02, -0.46], [0.46, 0.02, 0.46]],
          [[-0.46, 0.02, -0.46], [0.46, 0.02, -0.46]],
          [[-0.46, 0.02, 0.46], [0.46, 0.02, 0.46]],
        ]) {
          k.limb(toWorld(0.45, 0.04, 1.08, yaw + 24, 0, ...bar[0]), toWorld(0.45, 0.04, 1.08, yaw + 24, 0, ...bar[1]), 0.024, 'metal_dark', { lod: 0, seg: 4 });
        }
        // Shattered glass shards on ground (distinct heights >= 0.022m, angled so zero Z-fighting)
        for (let i = 0; i < 10; i++) {
          const sx = (rr[i] - 0.5) * 1.5, sz = 0.72 + (rr[8 + i] - 0.5) * 0.9;
          k.wedge([sx, 0.01, sz], [0.14, 0.025 + i * 0.004, 0.20], i % 2 ? 'glass_clear' : 'glass_dark', { lod: 0, rotY: rr[16 + i] * 360, rotX: 6 + i * 2, ...O });
        }
        // Coiled power cord
        k.cable(toWorld(0, oy, 0, yaw, tilt, -0.34, 0.20, -0.35), [-1.25, 0.03, -0.75], { sag: 0.10, r: 0.015, n: 6, seg: 4, mat: 'plastic_black', lod: 0 });
      }
      spilledGoods(0.15, 0.85, 13, 0.95);
      return;
    }

    // (d) Smashed retail display counter / wooden market stall: collapsed awning frame, splintered wood crates, tipped shopping basket, spilled wares
    const yaw = (rr[0] - 0.5) * 35, cTilt = -22;
    const oy = 0.30;
    // Tilted counter top & 4 legs (front-right leg snapped so counter lists heavily)
    tiltedSlab(k, 0, oy, 0, yaw, cTilt, -0.82, 0.82, 0.72, 0.78, -0.38, 0.38, 'wood_light', { lod: 1 });
    for (const sx of [-0.74, 0.74]) for (const sz of [-0.32, 0.32]) {
      const len = sx > 0 && sz > 0 ? 0.35 : 0.74;
      k.limb(toWorld(0, oy, 0, yaw, cTilt, sx, 0.74 - len, sz), toWorld(0, oy, 0, yaw, cTilt, sx, 0.74, sz), 0.030, 'wood', { lod: 1, seg: 4 });
    }
    // Slatted front skirt planks (with gaps) + diagonal stall braces
    if (near) {
      for (const py of [0.22, 0.42, 0.60]) {
        tiltedSlab(k, 0, oy, 0, yaw, cTilt, -0.72, 0.72, py, py + 0.11, 0.30, 0.34, 'wood', { lod: 0 });
      }
      k.limb(toWorld(0, oy, 0, yaw, cTilt, -0.72, 0.12, -0.32), toWorld(0, oy, 0, yaw, cTilt, 0.72, 0.68, -0.32), 0.020, 'wood', { lod: 0, seg: 4 });
      k.limb(toWorld(0, oy, 0, yaw, cTilt, 0.72, 0.12, -0.32), toWorld(0, oy, 0, yaw, cTilt, -0.72, 0.68, -0.32), 0.020, 'wood', { lod: 0, seg: 4 });
    }
    // Collapsed awning frame & fabric
    const pL0 = toWorld(0, oy, 0, yaw, cTilt, -0.76, 0.76, -0.34);
    const pL1 = toWorld(0, oy, 0, yaw, cTilt, -0.88, 1.95, -0.18);
    const pR0 = toWorld(0, oy, 0, yaw, cTilt, 0.76, 0.76, -0.34);
    const pR1 = toWorld(0, oy, 0, yaw, cTilt, 0.92, 1.48, 0.12);
    k.limb(pL0, pL1, 0.025, 'metal_dark', { lod: 1, seg: 5 });
    k.limb(pR0, pR1, 0.025, 'metal_dark', { lod: 1, seg: 5 });
    k.limb(pL1, pR1, 0.022, 'metal', { lod: 1, seg: 5 });
    k.wedge([0.0, 1.15, 0.10], [1.65, 0.38, 0.85], 'awning', { lod: 1, rotY: yaw, rotZ: -16, ...O });
    if (near) {
      k.wedge([0.45, 0.98, 0.42], [0.75, 0.22, 0.48], 'fabric', { lod: 0, rotY: yaw + 18, rotZ: -38, ...O });
      // Knocked-over A-frame sidewalk signboard
      tiltedSlab(k, -1.25, 0.03, -0.45, yaw - 28, 12, -0.28, 0.28, 0.0, 0.03, -0.42, 0.42, 'wood', { lod: 0 });
      tiltedSlab(k, -1.25, 0.065, -0.45, yaw - 28, 12, -0.22, 0.22, 0.0, 0.022, -0.34, 0.34, 'screen_off', { lod: 0 });
    }

    // Splintered open-frame wood crate + tipped shopping basket + spilled wares
    const crate = (cx, cz, cyaw, ctilt) => {
      tiltedSlab(k, cx, 0.02, cz, cyaw, ctilt, -0.24, 0.24, 0.0, 0.03, -0.18, 0.18, 'wood', { lod: 1 });
      if (near) {
        for (const sx of [-0.22, 0.22]) for (const sz of [-0.16, 0.16]) {
          k.limb(toWorld(cx, 0.02, cz, cyaw, ctilt, sx, 0.02, sz), toWorld(cx, 0.02, cz, cyaw, ctilt, sx, 0.26, sz), 0.018, 'wood_light', { lod: 0, seg: 4 });
        }
        tiltedSlab(k, cx, 0.02, cz, cyaw, ctilt, -0.23, 0.23, 0.14, 0.22, -0.18, -0.15, 'wood_light', { lod: 0 });
        tiltedSlab(k, cx, 0.02, cz, cyaw, ctilt, -0.23, 0.23, 0.14, 0.22, 0.15, 0.18, 'wood_light', { lod: 0 });
      }
    };
    crate(-0.95, 0.72, yaw + 24, 18);
    if (near) {
      crate(0.88, 0.82, yaw - 35, 82);
      // Tipped open-frame shopping basket
      const bx = 0.18, bz = 0.88, byaw = yaw + 48;
      tiltedSlab(k, bx, 0.14, bz, byaw, 96, -0.16, 0.16, 0.0, 0.025, -0.12, 0.12, 'plastic_red', { lod: 0 });
      for (const sx of [-0.15, 0.15]) for (const sz of [-0.11, 0.11]) {
        k.limb(toWorld(bx, 0.14, bz, byaw, 96, sx, 0.02, sz), toWorld(bx, 0.14, bz, byaw, 96, sx * 1.15, 0.20, sz * 1.15), 0.014, 'plastic_red', { lod: 0, seg: 4 });
      }
      k.limb(toWorld(bx, 0.14, bz, byaw, 96, -0.17, 0.20, -0.12), toWorld(bx, 0.14, bz, byaw, 96, 0.17, 0.20, -0.12), 0.013, 'chrome', { lod: 0, seg: 4 });
      // Spilled produce/apples/jars on ground
      for (let i = 0; i < 4; i++) {
        k.ball([-0.55 + i * 0.24, 0.055, 1.12 + (i % 2) * 0.18], 0.055, i % 2 ? 'plastic_red' : 'plastic_green', { lod: 0, detail: 0, ...O });
      }
    }
    spilledGoods(0.10, 0.85, 12, 0.90);
    return;
  }

  // =========================================================================
  // 5. Fallback (unreachable)
  // =========================================================================
}
