// Bolt cutters, padlock, chain, and handcuffs family (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = pointing direction, +Y = up.
export const meta = {
  id: 'cutters_lock',
  kit: 2,
  group: 'item',
  title: 'Bolt cutters, chain, padlock, cuffs',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['bolt_cutters', 'padlock', 'chain', 'cuffs'] },
    state: { list: ['new', 'rusty', 'cut'] },
    length: { min: 0.4, max: 3, step: 0.1, variants: ['chain'], affectsSize: true },
  },
  defaults: { variant: 'bolt_cutters', state: 'new', length: 1, seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'bolt cutters (new)', variant: 'bolt_cutters', state: 'new', seed: 1 },
    { name: 'padlock (new)', variant: 'padlock', state: 'new', seed: 2 },
    { name: 'chain (new)', variant: 'chain', state: 'new', seed: 3 },
    { name: 'cuffs (new)', variant: 'cuffs', state: 'new', seed: 4 },
    { name: 'padlock (cut)', variant: 'padlock', state: 'cut', seed: 2 },
    { name: 'chain (cut)', variant: 'chain', state: 'cut', seed: 3 },
  ],
};

// Helper: convex 2D side profile in (Z, Y) plane extruded along X (rotY = -90 maps px -> +Z, py -> +Y)
function sideProfile(k, xCenter, ptsZY, widthX, mat, o = {}) {
  return k.profile([xCenter, 0, 0], ptsZY, widthX, mat, { ...o, rotY: -90 });
}

// Helper: convex 2D top-down profile in (X, Z) plane extruded along Y (yBottom to yBottom + heightY)
function flatProfile(k, yBottom, ptsXZ, heightY, mat, o = {}) {
  return k.poly(ptsXZ, yBottom, heightY, mat, { solid: false, ...o });
}

export function build(k, p) {
  k.ground(-10); // held item: keep all undersides closed

  const seg = [10, 6, 4][k.lod];
  const rusty = p.state === 'rusty';
  const cut = p.state === 'cut';

  // Seeded finishes — always evaluated outside any k.lod branch
  const cutterPaint = k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow', 'olive'], 'cutter arm colour');
  const padlockStyle = k.pick(['brass', 'laminated', 'shrouded'], 'padlock style');
  const padlockBumper = k.pick(['plastic_blue', 'plastic_red', 'plastic_yellow', 'rubber'], 'padlock bumper');
  const cuffFinish = k.pick(['chrome', 'metal', 'gun_metal'], 'cuffs finish');
  const chainFinish = k.pick(['metal', 'gun_metal', 'metal_dark'], 'chain finish');

  const ctx = {
    seg,
    rusty,
    cut,
    cutterArm: rusty ? 'rust' : cutterPaint,
    cutterGrip: rusty || cut ? 'soot' : 'rubber',
    cutterBody: rusty ? 'rust' : 'gun_black',
    cutterEdge: rusty ? 'metal_dark' : 'blade',
    boltMat: rusty ? 'rust' : 'chrome',
    padlockStyle,
    padlockBody: rusty ? 'rust' : padlockStyle === 'brass' ? 'brass' : padlockStyle === 'shrouded' ? 'gun_black' : 'metal',
    padlockAccent: rusty ? 'metal_dark' : padlockStyle === 'brass' ? 'gun_black' : padlockBumper,
    shackleMat: rusty ? 'metal_dark' : 'chrome',
    chainMat: rusty ? 'rust' : chainFinish,
    chainAlt: rusty ? 'metal_dark' : chainFinish,
    cuffMat: rusty ? 'metal_dark' : cuffFinish,
    cuffAccent: rusty ? 'rust' : 'gun_black',
  };

  ({ bolt_cutters, padlock, chain, cuffs })[p.variant]?.(k, p, ctx);
}

// -----------------------------------------------------------------------------
// 1. BOLT CUTTERS: [0.14, 0.035, 0.60]
// Right handle grip at [0, 0, 0], left handle at x = +0.100, compound linkage & jaws at +Z
// -----------------------------------------------------------------------------
function bolt_cutters(k, p, c) {
  const seg = c.seg;
  const cx = 0.050; // centerline of head/jaws between right (x=0) and left (x=0.100) handles

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0.100, 0, 0], [0, 0, 1], [-1, 0, 0]);
  k.point('tip', [cx, 0, 0.505], [0, 0, 1]);

  // Rubber comfort grips (z: -0.095 .. +0.105)
  for (const hx of [0, 0.100]) {
    k.limb([hx, 0, -0.095], [hx, 0, 0.105], 0.0155, c.cutterGrip, {
      lod: 2,
      seg: k.lod === 2 ? 4 : Math.min(seg, 8),
      caps: k.lod < 2,
    });
    // Flared butt & front grip bolsters (diameter 0.035 -> Y = 0.035, X = 0.135)
    k.limb([hx, 0, -0.095], [hx, 0, -0.080], 0.0175, c.cutterGrip, { lod: 1, seg: k.lod === 0 ? 8 : 6, caps: k.lod === 0 });
    k.limb([hx, 0, 0.095], [hx, 0, 0.110], 0.0175, c.cutterGrip, { lod: 1, seg: k.lod === 0 ? 8 : 6, caps: k.lod === 0 });

    // Molded grip ribs at LOD0
    if (k.lod === 0) {
      for (const gz of [-0.055, -0.025, 0.005, 0.035, 0.065]) {
        k.limb([hx, 0, gz], [hx, 0, gz + 0.006], 0.0165, 'gun_black', { lod: 0, seg: 8, caps: false });
      }
    }
  }

  // Tubular steel handle arms converging from grip front (z=0.105) to jaw clevis pivots (z=0.375)
  k.limb([0, 0, 0.105], [cx - 0.024, 0, 0.375], 0.0115, c.cutterArm, {
    lod: 2,
    seg: k.lod === 2 ? 4 : Math.min(seg, 8),
    rEnd: 0.010,
    caps: k.lod < 2,
  });
  k.limb([0.100, 0, 0.105], [cx + 0.024, 0, 0.375], 0.0115, c.cutterArm, {
    lod: 2,
    seg: k.lod === 2 ? 4 : Math.min(seg, 8),
    rEnd: 0.010,
    caps: k.lod < 2,
  });

  // Rubber handle-stop bumpers facing inward on the arms (LOD1+)
  k.limb([cx - 0.026, 0, 0.315], [cx - 0.012, 0, 0.315], 0.007, 'rubber', { lod: 1, seg: 6 });
  k.limb([cx + 0.026, 0, 0.315], [cx + 0.012, 0, 0.315], 0.007, 'rubber', { lod: 1, seg: 6 });

  // Rust or cut-wear scuff bands on arms
  if (c.rusty || c.cut) {
    const patchMat = c.rusty ? 'metal_dark' : 'metal';
    k.limb([cx - 0.035, 0, 0.22], [cx - 0.030, 0, 0.26], 0.0118, patchMat, { lod: 0, seg: 6 });
    k.limb([cx + 0.035, 0, 0.18], [cx + 0.030, 0, 0.23], 0.0118, patchMat, { lod: 0, seg: 6 });
  }

  // Compound toggle bridge side straps (top & bottom plates across pivot bolts)
  k.box([cx, 0.0095, 0.402], [0.056, 0.0045, 0.068], c.cutterBody, { lod: 1 });
  k.box([cx, -0.014, 0.402], [0.056, 0.0045, 0.068], c.cutterBody, { lod: 1 });

  // Clevis yokes & 4 compound pivot bolts (LOD0 / LOD1)
  for (const [bx, bz] of [
    [cx - 0.022, 0.378],
    [cx + 0.022, 0.378],
    [cx - 0.014, 0.425],
    [cx + 0.014, 0.425],
  ]) {
    k.cyl([bx, -0.0165, bz], 0.0055, 0.033, c.boltMat, { lod: 1, seg: 6 });
  }
  // Eccentric cam adjuster bolt in the middle of the bridge
  k.cyl([cx, -0.016, 0.398], 0.0045, 0.032, 'brass', { lod: 0, seg: 6 });

  // Fixed anvil jaw (right side, x <= cx): 4-pt tapered blade profile at lod:2 + rear clevis flare at lod:1
  flatProfile(k, -0.0085, [
    [cx - 0.022, 0.372],
    [cx - 0.001, 0.372],
    [cx - 0.001, 0.505],
    [cx - 0.016, 0.485],
  ], 0.017, c.cutterBody, { lod: 2 });
  flatProfile(k, -0.0085, [
    [cx - 0.026, 0.372],
    [cx - 0.018, 0.372],
    [cx - 0.014, 0.440],
    [cx - 0.026, 0.435],
  ], 0.017, c.cutterBody, { lod: 1 });

  // Bright hardened bevel edge on the fixed jaw
  flatProfile(k, -0.0050, [
    [cx - 0.0055, 0.440],
    [cx - 0.0005, 0.440],
    [cx - 0.0005, 0.505],
    [cx - 0.0065, 0.498],
  ], 0.010, c.cutterEdge, { lod: 1 });

  // Movable jaw (left side, x >= cx) inside hinge joint `jaws` pivoting around left jaw bolt
  k.joint('jaws', { pivot: [cx + 0.015, 0, 0.415], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 36, rest: 0 }, () => {
    flatProfile(k, -0.0085, [
      [cx + 0.001, 0.372],
      [cx + 0.022, 0.372],
      [cx + 0.016, 0.485],
      [cx + 0.001, 0.505],
    ], 0.017, c.cutterBody, { lod: 2 });
    flatProfile(k, -0.0085, [
      [cx + 0.018, 0.372],
      [cx + 0.026, 0.372],
      [cx + 0.026, 0.435],
      [cx + 0.014, 0.440],
    ], 0.017, c.cutterBody, { lod: 1 });

    // Bright hardened bevel edge on the moving jaw (with visible nick in 'cut' state)
    if (c.cut) {
      flatProfile(k, -0.0050, [
        [cx + 0.0005, 0.440],
        [cx + 0.0055, 0.440],
        [cx + 0.0065, 0.468],
        [cx + 0.0020, 0.468],
      ], 0.010, c.cutterEdge, { lod: 1 });
      flatProfile(k, -0.0050, [
        [cx + 0.0020, 0.480],
        [cx + 0.0065, 0.480],
        [cx + 0.0055, 0.500],
        [cx + 0.0005, 0.505],
      ], 0.010, c.cutterEdge, { lod: 1 });
    } else {
      flatProfile(k, -0.0050, [
        [cx + 0.0005, 0.440],
        [cx + 0.0055, 0.440],
        [cx + 0.0065, 0.498],
        [cx + 0.0005, 0.505],
      ], 0.010, c.cutterEdge, { lod: 1 });
    }
  });
}

// -----------------------------------------------------------------------------
// 2. PADLOCK: [0.06, 0.095, 0.03]
// Body centered around grip_r [0, 0, 0], U-shackle sliding +Y (min 0, max 0.025)
// -----------------------------------------------------------------------------
function padlock(k, p, c) {
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 0, 1]);

  // Body dimensions: width 0.060 (x: -0.030..+0.030), height 0.050 (y: -0.025..+0.025), depth 0.028 (z: -0.014..+0.014)
  // Chamfered 8-gon body at LOD0/1; clean box at LOD2? No — 4-sided box at lod:2 + chamfered limbs at lod:0/1 keeps LOD2 <= 60 tris!
  k.box([0, -0.025, 0], [0.056, 0.050, 0.026], c.padlockBody, { lod: 2 });

  // Vertical rounded edge fillets to break the box silhouette at LOD0/1 (also widens X to 0.060, Z to 0.029)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      k.limb([sx * 0.0265, -0.025, sz * 0.011], [sx * 0.0265, 0.025, sz * 0.011], 0.0035, c.padlockBody, {
        lod: 1,
        seg: 6,
      });
    }
  }

  // Style variations (laminated chamfered plates, shrouded shoulders, or brass body accents)
  const chamf = (w, d, ch) => {
    const hw = w / 2, hd = d / 2;
    return [
      [-hw + ch, -hd], [hw - ch, -hd], [hw, -hd + ch], [hw, hd - ch],
      [hw - ch, hd], [-hw + ch, hd], [-hw, hd - ch], [-hw, -hd + ch],
    ];
  };
  if (c.padlockStyle === 'laminated') {
    for (let i = 0; i < 4; i++) {
      const yy = -0.015 + i * 0.010;
      flatProfile(k, yy, chamf(0.059, 0.028, 0.004), 0.004, i % 2 === 0 ? 'metal_dark' : 'metal', { lod: 0 });
    }
    // Weather bumper collar around base (chamfered poly avoids box coplanar checks)
    flatProfile(k, -0.026, chamf(0.061, 0.030, 0.005), 0.010, c.padlockAccent, { lod: 1 });
  } else if (c.padlockStyle === 'shrouded') {
    // Raised armored shoulder guards beside shackle legs
    k.box([-0.023, 0.025, 0], [0.014, 0.016, 0.026], c.padlockBody, { lod: 1, skip: ['-y'] });
    k.box([0.023, 0.025, 0], [0.014, 0.016, 0.026], c.padlockBody, { lod: 1, skip: ['-y'] });
  } else {
    // Brass padlock: subtle top rim band & brass pin rivets on front/back faces
    k.box([0, 0.017, 0], [0.058, 0.005, 0.028], c.padlockBody, { lod: 0, skip: ['+y', '-y'] });
    k.limb([-0.028, 0.006, 0], [0.028, 0.006, 0], 0.0028, 'metal_dark', { lod: 0, seg: 6 });
    k.limb([-0.028, -0.008, 0], [0.028, -0.008, 0], 0.0028, 'metal_dark', { lod: 0, seg: 6 });
    for (const rx of [-0.018, 0.018]) {
      for (const ry of [-0.014, 0.014]) {
        k.limb([rx, ry, -0.014], [rx, ry, 0.014], 0.0022, c.rusty ? 'metal_dark' : 'metal', { lod: 0, seg: 6 });
      }
    }
  }

  // Shackle port collars on top face (y = +0.025)
  for (const sx of [-0.017, 0.017]) {
    k.cyl([sx, 0.025, 0], 0.0072, 0.0035, c.padlockAccent, { lod: 0, seg: 8 });
  }

  // Bottom keyway cylinder boss & dark keyhole slot (y = -0.0285 .. -0.025)
  k.cyl([0, -0.0285, 0], 0.009, 0.0035, c.rusty ? 'rust' : 'brass', { lod: 1, seg: 8 });
  k.box([0, -0.029, 0], [0.003, 0.003, 0.011], 'gun_black', { lod: 0 });

  // Rusty corrosion patch on front face
  if (c.rusty) {
    k.box([0.008, -0.012, 0.0135], [0.022, 0.018, 0.003], 'metal_dark', { lod: 0, skip: ['-z'] });
  }

  // U-shaped steel shackle (slide joint along +Y: 0 -> 0.025 m)
  // Top of arch reaches y = +0.067 (total height -0.0285 to +0.067 = 0.0955 m)
  k.joint('shackle', { pivot: [0, 0.025, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.025, rest: 0 }, () => {
    const r = 0.0045;
    const archSeg = k.lod === 2 ? 4 : Math.min(c.seg, 8);

    // Long heel leg (x = -0.017, remains anchored inside lock body when open)
    k.limb([-0.017, -0.002, 0], [-0.017, 0.046, 0], r, c.shackleMat, {
      lod: 2,
      seg: archSeg,
      caps: false,
    });

    if (c.cut) {
      // Severed shackle: arch stops before right leg, with bright cut face and tilted severed stub on the right!
      const pts = [
        [-0.017, 0.046, 0],
        [-0.012, 0.058, 0],
        [0.0, 0.0625, 0],
        [0.009, 0.060, 0],
      ];
      for (let i = 0; i < pts.length - 1; i++) {
        k.limb(pts[i], pts[i + 1], r, c.shackleMat, {
          lod: 2,
          seg: archSeg,
          caps: i === pts.length - 2,
        });
      }
      // Bright fresh-cut metal face at top gap
      k.limb([0.008, 0.0602, 0], [0.0105, 0.0596, 0], r * 0.98, 'blade', { lod: 0, seg: 6 });
      // Severed short toe leg stub tilted outward with gap above it
      k.limb([0.017, 0.016, 0], [0.021, 0.042, 0], r, c.shackleMat, { lod: 2, seg: archSeg });
      k.limb([0.0205, 0.040, 0], [0.0215, 0.0435, 0], r * 0.98, 'blade', { lod: 0, seg: 6 });
    } else {
      // Intact U-arch: smooth 4-segment lod:2 arch across all LODs (60 tris at LOD2), plus joint balls at LOD0
      const pts = [
        [-0.017, 0.046, 0],
        [-0.012, 0.057, 0],
        [0, 0.0625, 0],
        [0.012, 0.057, 0],
        [0.017, 0.046, 0],
      ];
      for (let i = 0; i < pts.length - 1; i++) {
        k.limb(pts[i], pts[i + 1], r, c.shackleMat, { lod: 2, seg: archSeg, caps: false });
      }
      for (const bp of pts) k.ball(bp, r * 0.99, c.shackleMat, { lod: 0, detail: 0 });
      k.limb([0.017, 0.018, 0], [0.017, 0.046, 0], r, c.shackleMat, {
        lod: 2,
        seg: archSeg,
        caps: k.lod < 2,
      });
    }
  });
}

// -----------------------------------------------------------------------------
// 3. CHAIN: [0.05, 0.03, 1.0] (honors p.length in 0.4..3.0 m, default 1.0 m)
// LOD0: detailed alternating stadium/oval k.limb links
// LOD1: real alternating rectangular k.limb links (capped at 12 links -> <= 384 tris)
// LOD2: single solid chain bar with lodOnly: 2 (20 tris, never drawn in LOD0/LOD1)
// -----------------------------------------------------------------------------
function chain(k, p, c) {
  const rawLen = Number(p.length);
  const L = Number.isFinite(rawLen) ? Math.max(0.4, Math.min(3.0, rawLen)) : 1.0;

  const wireR = 0.0056;
  const linkW = 0.040;
  const halfW = linkW / 2 - wireR;
  const z0 = -0.040; // start near grip_r [0, 0, 0]

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('end_a', [0, 0, z0], [0, 0, -1]);
  k.point('end_b', [0, 0, z0 + L], [0, 0, 1]);

  // Far stand-in: single solid chain bar spanning full length (20 tris <= 60, excluded from mass check via lodOnly: 2)
  k.limb([0, 0, z0], [0, 0, z0 + L], 0.015, c.chainMat, { lodOnly: 2, seg: 6, caps: true });

  // Helper to transform link-local (u = across width, v = along Z) into world 3D rotated around Z
  const rotZ = (u, v, zc, ang, dx = 0, dy = 0) => {
    const cs = Math.cos(ang), sn = Math.sin(ang);
    return [dx + u * cs, dy + u * sn, zc + v];
  };

  // Link count & pitch: LOD1 caps at 12 real interlocked links to stay <= 400 tris up to L = 3.0 m
  const baseLinkLen0 = L > 1.6 ? 0.120 : 0.102;
  const nLinks0 = Math.max(5, Math.round((L - baseLinkLen0) / (baseLinkLen0 - 4 * wireR)) + 1);
  const nLinks = k.lod === 1 ? Math.min(nLinks0, 12) : nLinks0;
  const linkLen = k.lod === 1 && nLinks0 > 12
    ? (L + 4.5 * wireR * (nLinks - 1)) / nLinks
    : baseLinkLen0;
  const pitch = (L - linkLen) / (nLinks - 1);
  const halfLen = linkLen / 2 - wireR;
  const cutIdx = Math.floor(nLinks / 2);
  const useCompact0 = nLinks0 > 14;
  const ringSeg = useCompact0 ? 4 : 6;

  if (k.lod > 1) return;

  for (let i = 0; i < nLinks; i++) {
    const zc = z0 + linkLen / 2 + i * pitch;
    // Alternate ~8.6 deg and ~79 deg so X ~ 0.040 and Y ~ 0.039 match [0.05, 0.03]
    const ang = i % 2 === 0 ? 0.15 : 1.38;
    const isCutLink = c.cut && i === cutIdx;
    // Slight offset on second half when chain is cut open
    const kinkX = c.cut && i > cutIdx ? 0.010 : 0;
    const kinkY = c.cut && i > cutIdx ? -0.006 : 0;
    const mat = i % 3 === 0 ? c.chainAlt : c.chainMat;

    if (k.lod === 0) {
      const straight = halfLen * (useCompact0 ? 0.72 : 0.56);
      if (isCutLink) {
        // Severed center link: omit one side segment and bend the open tips apart
        const cutPts = [
          [-halfW, -straight],
          [-halfW, straight],
          [-halfW * 0.65, halfLen],
          [halfW * 0.65, halfLen],
          [halfW + 0.007, straight * 0.65],
        ];
        const cutPts2 = [
          [halfW + 0.009, -straight * 0.55],
          [halfW * 0.65, -halfLen],
          [-halfW * 0.65, -halfLen],
          [-halfW, -straight],
        ];
        for (let j = 0; j < cutPts.length - 1; j++) {
          k.limb(
            rotZ(cutPts[j][0], cutPts[j][1], zc, ang),
            rotZ(cutPts[j + 1][0], cutPts[j + 1][1], zc, ang),
            wireR,
            mat,
            { lod: 0, seg: ringSeg, caps: j === cutPts.length - 2 }
          );
        }
        for (let j = 0; j < cutPts2.length - 1; j++) {
          k.limb(
            rotZ(cutPts2[j][0], cutPts2[j][1], zc, ang),
            rotZ(cutPts2[j + 1][0], cutPts2[j + 1][1], zc, ang),
            wireR,
            mat,
            { lod: 0, seg: ringSeg, caps: j === 0 }
          );
        }
        // Bright cut faces at the severed tips
        k.limb(
          rotZ(halfW + 0.006, straight * 0.65, zc, ang),
          rotZ(halfW + 0.008, straight * 0.55, zc, ang),
          wireR * 0.95,
          'blade',
          { lod: 0, seg: 6 }
        );
        k.limb(
          rotZ(halfW + 0.008, -straight * 0.45, zc, ang),
          rotZ(halfW + 0.010, -straight * 0.55, zc, ang),
          wireR * 0.95,
          'blade',
          { lod: 0, seg: 6 }
        );
      } else if (useCompact0) {
        // Compact 6-segment oval for long chains (keeps tris <= 1600 up to 3.0 m)
        const pts6 = [
          [-halfW, -straight],
          [-halfW, straight],
          [0, halfLen],
          [halfW, straight],
          [halfW, -straight],
          [0, -halfLen],
        ];
        for (let j = 0; j < 6; j++) {
          const a = pts6[j], b = pts6[(j + 1) % 6];
          k.limb(
            rotZ(a[0], a[1], zc, ang, kinkX, kinkY),
            rotZ(b[0], b[1], zc, ang, kinkX, kinkY),
            wireR,
            mat,
            { lod: 0, seg: 4, caps: false }
          );
        }
      } else {
        // Full 8-point stadium loop
        const pts8 = [
          [-halfW, -straight],
          [-halfW, straight],
          [-halfW * 0.65, halfLen],
          [halfW * 0.65, halfLen],
          [halfW, straight],
          [halfW, -straight],
          [halfW * 0.65, -halfLen],
          [-halfW * 0.65, -halfLen],
        ];
        for (let j = 0; j < 8; j++) {
          const a = pts8[j], b = pts8[(j + 1) % 8];
          k.limb(
            rotZ(a[0], a[1], zc, ang, kinkX, kinkY),
            rotZ(b[0], b[1], zc, ang, kinkX, kinkY),
            wireR,
            mat,
            { lod: 0, seg: ringSeg, caps: false }
          );
        }
      }
    } else if (k.lod === 1) {
      // Real alternating hollow 4-limb rectangular chain links at LOD1 (32 tris/link, max 12 links = 384 tris)
      const rectPts = [
        [-halfW, -halfLen],
        [-halfW, halfLen],
        [halfW, halfLen],
        [halfW, -halfLen],
      ];
      for (let j = 0; j < 4; j++) {
        if (isCutLink && j === 2) continue; // open the severed center link
        const a = rectPts[j], b = rectPts[(j + 1) % 4];
        k.limb(
          rotZ(a[0], a[1], zc, ang, kinkX, kinkY),
          rotZ(b[0], b[1], zc, ang, kinkX, kinkY),
          wireR,
          mat,
          { lod: 1, seg: 4, caps: false }
        );
      }
    }
  }
}

// -----------------------------------------------------------------------------
// 4. CUFFS: [0.22, 0.02, 0.09]
// Twin handcuffs joined by short center chain around grip_r [0, 0, 0]
// -----------------------------------------------------------------------------
function cuffs(k, p, c) {
  const seg = c.seg;
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);

  const cuffR = 0.039;
  const wireR = 0.0040;

  // Two symmetric handcuffs centered at x = -0.068 (right) and x = +0.068 (left)
  for (const sgn of [-1, 1]) {
    const cutShift = c.cut ? sgn * 0.006 : 0;
    const cx = sgn * 0.068 + cutShift;

    // Lock body housing at inner side of cuff (lod: 2 -> 24 tris total)
    k.box([cx - sgn * 0.026, -0.0095, 0], [0.026, 0.019, 0.034], c.cuffMat, { lod: 2 });

    // Keyhole boss & dark keyhole slot on top (+Y) of lock housing
    k.cyl([cx - sgn * 0.024, 0.0095, 0], 0.0055, 0.0025, c.cuffAccent, { lod: 0, seg: 8 });
    k.box([cx - sgn * 0.024, 0.010, 0], [0.0025, 0.0025, 0.006], 'gun_black', { lod: 0 });
    // Double-lock pin on side of housing
    k.cyl([cx - sgn * 0.030, -0.002, 0.016], 0.0028, 0.003, c.boltMat, { lod: 0, seg: 6 });

    // Outer cuff bow outermost arc segment (lod: 2 -> 24 tris total, keeps 0.22 m width at LOD2 without cutting across wrist hole)
    const pOuterA = [cx + sgn * cuffR * 0.96, 0, -0.014];
    const pOuterB = [cx + sgn * cuffR * 0.96, 0, 0.014];
    k.limb(pOuterA, pOuterB, wireR, c.cuffMat, {
      lod: 2,
      seg: k.lod === 2 ? 4 : Math.min(seg, 8),
      caps: k.lod === 2,
    });

    // Smooth circular cuff bows at LOD0 & LOD1:
    // Upper/front half (+Z): single swinging ratchet bow
    const N = k.lod === 0 ? 6 : 3;
    for (let i = 0; i < N; i++) {
      const a0 = -Math.PI * 0.12 + (i / N) * (Math.PI * 0.72);
      const a1 = -Math.PI * 0.12 + ((i + 1) / N) * (Math.PI * 0.72);
      const p0 = [cx + sgn * cuffR * Math.cos(a0), 0, cuffR * Math.sin(a0)];
      const p1 = [cx + sgn * cuffR * Math.cos(a1), 0, cuffR * Math.sin(a1)];
      k.limb(p0, p1, wireR, c.cuffMat, { lod: 1, seg: k.lod === 0 ? 8 : 4, caps: false });
    }

    // Lower/rear half (-Z): double-bar cheek bow (two parallel rails at y = ±0.0052)
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI * 0.12 + (i / N) * (Math.PI * 0.72);
      const a1 = Math.PI * 0.12 + ((i + 1) / N) * (Math.PI * 0.72);
      for (const yy of [-0.0052, 0.0052]) {
        const p0 = [cx + sgn * cuffR * Math.cos(a0), yy, -cuffR * Math.sin(a0)];
        const p1 = [cx + sgn * cuffR * Math.cos(a1), yy, -cuffR * Math.sin(a1)];
        k.limb(p0, p1, 0.0028, c.cuffMat, { lod: 1, seg: k.lod === 0 ? 6 : 4, caps: false });
      }
    }

    // Hinge pivot rivet at outer junction
    k.cyl([cx + sgn * cuffR * 0.94, -0.008, 0.013], 0.0045, 0.016, c.boltMat, { lod: 0, seg: 8 });

    // Ratchet teeth near lock jaw entry (LOD0)
    if (k.lod === 0) {
      for (const tz of [0.020, 0.025, 0.030]) {
        k.box([cx - sgn * 0.014, -0.0025, tz], [0.003, 0.005, 0.003], c.cuffAccent, { lod: 0 });
      }
    }

    // Inner swivel ring housing where chain attaches
    k.cyl([cx - sgn * 0.041, -0.006, 0], 0.0055, 0.012, c.boltMat, { lod: 1, seg: 6 });
  }

  // Short center chain linking the two cuffs (x: -0.027 .. +0.027)
  const linkMat = c.rusty ? 'rust' : c.cuffMat;
  if (c.cut) {
    // Severed center chain: two open half-links pointing toward each other with bright cut ends
    k.limb([-0.027, 0, -0.005], [-0.008, 0, -0.009], 0.0032, linkMat, { lod: 1, seg: 6 });
    k.limb([-0.027, 0, 0.005], [-0.010, 0, 0.010], 0.0032, linkMat, { lod: 1, seg: 6 });
    k.limb([0.027, 0, -0.005], [0.009, 0, -0.010], 0.0032, linkMat, { lod: 1, seg: 6 });
    k.limb([0.027, 0, 0.005], [0.008, 0, 0.009], 0.0032, linkMat, { lod: 1, seg: 6 });
    k.limb([-0.010, 0, 0.009], [-0.007, 0, 0.011], 0.0030, 'blade', { lod: 0, seg: 6 });
    k.limb([0.007, 0, -0.011], [0.010, 0, -0.009], 0.0030, 'blade', { lod: 0, seg: 6 });
  } else {
    // 2 interlocking center oval chain links
    for (const [lx0, lx1, ly] of [
      [-0.027, -0.002, 0.0065],
      [0.002, 0.027, 0.0065],
    ]) {
      const mx = (lx0 + lx1) / 2, hx = (lx1 - lx0) / 2;
      const pts = [
        [lx0, 0, -ly * 0.5],
        [mx, 0, -ly],
        [lx1, 0, -ly * 0.5],
        [lx1, 0, ly * 0.5],
        [mx, 0, ly],
        [lx0, 0, ly * 0.5],
      ];
      for (let j = 0; j < 6; j++) {
        k.limb(pts[j], pts[(j + 1) % 6], 0.0032, linkMat, { lod: 1, seg: k.lod === 0 ? 6 : 4, caps: false });
      }
    }
    // Center vertical connecting ring at x = 0
    const cPts = [
      [-0.006, 0, 0],
      [-0.003, -0.0065, 0],
      [0.003, -0.0065, 0],
      [0.006, 0, 0],
      [0.003, 0.0065, 0],
      [-0.003, 0.0065, 0],
    ];
    for (let j = 0; j < 6; j++) {
      k.limb(cPts[j], cPts[(j + 1) % 6], 0.0032, linkMat, { lod: 1, seg: k.lod === 0 ? 6 : 4, caps: false });
    }
  }
}
