// Bow / crossbow family + arrow (kit v2, docs/item-models.md).
// Frame: held weapon — origin = grip_r [0, 0, 0], +Z = forward / point direction, +Y = up.
// Variants: crossbow (0.62 x 0.16 x 0.86), compound (0.10 x 0.95 x 0.30), longbow (0.05 x 1.75 x 0.12), arrow (0.012 x 0.012 x 0.76).
export const meta = {
  id: 'bow',
  kit: 2,
  group: 'weapon',
  title: 'Bow / crossbow family + arrow',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['crossbow', 'compound', 'longbow', 'arrow'] },
    state: { list: ['new', 'worn'] },
    loaded: { bool: true, affectsSize: true },
  },
  defaults: { variant: 'crossbow', state: 'new', loaded: false, seed: 1 },
  anchors: ['grip_r', 'tip'],
  samples: [
    { name: 'crossbow (loaded)', variant: 'crossbow', state: 'new', loaded: true, seed: 1 },
    { name: 'compound bow', variant: 'compound', state: 'new', loaded: false, seed: 2 },
    { name: 'longbow', variant: 'longbow', state: 'new', loaded: false, seed: 3 },
    { name: 'arrow', variant: 'arrow', state: 'new', loaded: false, seed: 4 },
    { name: 'crossbow (worn)', variant: 'crossbow', state: 'worn', loaded: false, seed: 5 },
    { name: 'compound bow (worn, loaded)', variant: 'compound', state: 'worn', loaded: true, seed: 6 },
  ],
};

// 18 deg grip rake vectors for crossbow pistol grip
const RAKE_Y = 0.951;
const RAKE_Z = 0.309;

function sideProfile(k, at, pts, widthX, mat, o = {}) {
  return k.profile(at, pts, widthX, mat, { ...o, rotY: -90 });
}

export function build(k, p) {
  k.ground(-10); // held weapon: keep all undersides closed

  const seg = [12, 6, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded finishes (always evaluated outside any k.lod branch)
  const xbowFinish = k.pick(['gun_black', 'olive', 'tan', 'wood_stock'], 'crossbow stock');
  const compFinish = k.pick(['gun_black', 'olive', 'tan'], 'compound riser');
  const woodTone = k.pick(['wood_light', 'wood_stock'], 'longbow wood');
  const vaneMat = k.pick(['plastic_red', 'plastic_orange', 'plastic_green'], 'fletching colour');

  const ctx = {
    seg,
    worn,
    xbowStock: worn ? (xbowFinish === 'wood_stock' ? 'wood_light' : 'canvas') : xbowFinish,
    compRiser: worn ? 'metal_dark' : compFinish,
    woodMat: worn ? 'wood_light' : woodTone,
    metalMat: worn ? 'metal' : 'gun_metal',
    darkMetal: worn ? 'metal_dark' : 'gun_black',
    bladeMat: worn ? 'metal_dark' : 'blade',
    stringMat: worn ? 'rope' : 'gun_black',
    cordMat: worn ? 'soot' : 'rope',
    gripMat: worn ? 'canvas' : 'rubber',
    leatherMat: worn ? 'canvas' : 'leather',
    vaneMat: worn ? 'tan' : vaneMat,
    cockVaneMat: worn ? 'cardboard' : 'plastic_white',
  };

  if (p.variant === 'crossbow') buildCrossbow(k, p, ctx);
  else if (p.variant === 'compound') buildCompound(k, p, ctx);
  else if (p.variant === 'longbow') buildLongbow(k, p, ctx);
  else buildArrow(k, p, ctx);
}

// Shared helper: draws a complete arrow / bolt along +Z from zNock to zTip
function drawProjectile(k, { x = 0, y = 0, zNock, length, shaftR, vaneR, headW, shaftMat, c, lodShaft = 1, isBolt = false }) {
  const seg = c.seg;
  const headLen = isBolt ? 0.036 : 0.042;
  const zHeadBase = zNock + length - headLen;
  const zTip = zNock + length;
  const zVane0 = zNock + 0.014;
  const zVane1 = zVane0 + (isBolt ? 0.052 : 0.072);

  // Main shaft
  k.limb([x, y, zNock + 0.008], [x, y, zHeadBase], shaftR, shaftMat, {
    lod: lodShaft,
    seg: Math.min(seg, 8),
    caps: k.lod < 2,
  });

  // Nock cap
  k.limb([x, y, zNock], [x, y, zNock + 0.010], shaftR * 1.12, c.cockVaneMat, {
    lod: 1,
    seg: Math.min(seg, 6),
  });

  // Point / Broadhead
  k.limb([x, y, zHeadBase], [x, y, zTip], headW * 0.36, c.bladeMat, {
    lod: lodShaft,
    seg: Math.min(seg, 6),
    rEnd: 0.0022,
    caps: k.lod < 2,
  });
  if (k.lod === 0) {
    // Broadhead blades (cross-profiled fins >= 2.5 mm thick)
    sideProfile(k, [x, y, 0], [
      [zHeadBase + 0.004, -headW * 0.14],
      [zHeadBase + 0.010, -headW * 0.50],
      [zTip - 0.004, -0.002],
      [zTip - 0.004, 0.002],
      [zHeadBase + 0.010, headW * 0.50],
      [zHeadBase + 0.004, headW * 0.14],
    ], 0.0025, c.bladeMat, { lod: 0 });
  }

  // 3-vane fletching (top cock vane + 2 angled hen vanes)
  sideProfile(k, [x, y, 0], [
    [zVane0, shaftR * 0.8],
    [zVane0 + 0.008, vaneR],
    [zVane1 - 0.010, vaneR * 0.88],
    [zVane1, shaftR * 0.8],
  ], 0.0025, c.cockVaneMat, { lod: 1 });

  const dx = vaneR * 0.866;
  const dy = -vaneR * 0.5;
  for (const s of [-1, 1]) {
    k.limb([x + s * shaftR * 0.6, y - shaftR * 0.4, zVane0 + 0.005], [x + s * dx, y + dy, zVane1 - 0.012], 0.0022, c.vaneMat, {
      lod: 1,
      seg: 4,
    });
    k.limb([x + s * dx, y + dy, zVane1 - 0.012], [x + s * shaftR * 0.6, y - shaftR * 0.4, zVane1], 0.0022, c.vaneMat, {
      lod: 1,
      seg: 4,
    });
  }
  return zTip;
}

// ---- 1. CROSSBOW (0.62 x 0.16 x 0.86 m) ----
function buildCrossbow(k, p, c) {
  const seg = c.seg;
  const railY = 0.052;
  const prodZ = 0.465;

  // Origin grip_r: firing pistol grip
  k.grip('grip_r', [0, 0, 0], [0, RAKE_Y, RAKE_Z], [0, RAKE_Z, -RAKE_Y]);
  // Support hand grip_l under the forend
  k.grip('grip_l', [0, 0.008, 0.240], [0, 0, 1], [0, 1, 0]);
  k.point('mount_back', [0, 0.03, 0.16], [0, 0, 1], { up: [0, 1, 0] });
  k.point('mount_chest', [0, 0.03, 0.16], [0, 0, 1], { up: [0, -1, 0] });

  // Pistol grip (raked 18 deg) - LOD2
  k.limb([0, -0.054, -0.017], [0, 0.030, 0.010], 0.0145, c.gripMat, { lod: 2, seg: Math.min(seg, 8), rEnd: 0.0165, caps: false });
  if (k.lod === 0) {
    k.limb([0, -0.058, -0.018], [0, -0.052, -0.016], 0.0165, c.darkMetal, { lod: 0, seg: 8 });
  }

  // Buttstock (z = -0.300 to -0.040) - LOD2 upper buffer tube
  k.limb([0, 0.036, -0.290], [0, 0.036, -0.040], 0.015, c.xbowStock, { lod: 2, seg: Math.min(seg, 8), rEnd: 0.016, caps: false });
  // Lower skeletal stock strut, vertical web, & rubber buttpad
  k.limb([0, -0.032, -0.285], [0, -0.042, -0.035], 0.010, c.xbowStock, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, -0.032, -0.220], [0, 0.032, -0.220], 0.008, c.xbowStock, { lod: 1, seg: 6 });
  k.box([0, -0.044, -0.292], [0.028, 0.098, 0.018], 'rubber', { lod: 1 });
  if (k.lod === 0) {
    k.box([0, 0.044, -0.175], [0.032, 0.014, 0.110], c.gripMat, { lod: 0, skip: ['-y'] });
  }
  k.point('shoulder', [0, 0.005, -0.302], [0, 0, -1]);

  // Receiver (z = -0.045 to +0.105) + Main Rail (z = +0.105 to +0.440) butt cleanly at z = 0.105
  k.box([0, 0.018, 0.030], [0.034, 0.042, 0.150], c.metalMat, { lod: 2, skip: ['+z'] });
  k.box([0, 0.026, 0.2725], [0.030, 0.030, 0.335], c.metalMat, { lod: 2, skip: ['-z', '+z'] });

  // Trigger guard + trigger joint (0..18 deg hinge)
  k.box([0, 0.002, 0.035], [0.008, 0.004, 0.046], c.darkMetal, { lod: 0 });
  k.box([0, 0.002, 0.056], [0.008, 0.018, 0.004], c.darkMetal, { lod: 0, skip: ['-y'] });
  k.joint('trigger', { pivot: [0, 0.020, 0.034], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 18, rest: 0 }, () => {
    k.limb([0, 0.019, 0.034], [0, 0.006, 0.031], 0.003, c.bladeMat, { lod: 0, seg: 6 });
  });

  // Top scope rail + crossbow optic (y = 0.060..0.114)
  k.box([0, 0.060, 0.025], [0.020, 0.010, 0.120], c.darkMetal, { lod: 1, skip: ['-y'] });
  k.limb([0, 0.094, -0.038], [0, 0.094, 0.088], 0.0135, c.darkMetal, { lod: 2, seg: Math.min(seg, 8), caps: false });
  k.limb([0, 0.094, 0.056], [0, 0.094, 0.092], 0.0165, c.darkMetal, { lod: 1, seg: Math.min(seg, 6), rEnd: 0.0185 });
  k.limb([0, 0.094, 0.092], [0, 0.094, 0.095], 0.016, 'lens', { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, 0.094, -0.042], [0, 0.094, -0.038], 0.015, 'lens', { lod: 1, seg: Math.min(seg, 6) });
  if (k.lod === 0) {
    for (const rz of [-0.012, 0.048]) {
      k.box([0, 0.070, rz], [0.022, 0.024, 0.014], c.metalMat, { lod: 0 });
    }
    k.limb([0, 0.104, 0.018], [0, 0.114, 0.018], 0.006, c.metalMat, { lod: 0, seg: 6 });
  }
  k.point('sight', [0, 0.094, -0.045], [0, 0, 1]);

  // Twin raised rail tracks leaving central bolt groove open at y = 0.056
  for (const s of [-1, 1]) {
    k.box([s * 0.010, 0.056, 0.285], [0.008, 0.006, 0.355], c.xbowStock, { lod: 1, skip: ['-y'] });
  }
  // Sculpted forend under rail (around grip_l, y = 0.002..0.026 -> top meets rail bottom cleanly)
  k.box([0, 0.002, 0.245], [0.036, 0.024, 0.155], c.gripMat, { lod: 1, skip: ['+y'] });
  if (k.lod === 0) {
    for (let z = 0.185; z <= 0.305; z += 0.024) {
      k.box([0, -0.003, z], [0.038, 0.005, 0.010], c.darkMetal, { lod: 0 });
    }
    k.limb([0, 0.072, 0.078], [0, 0.064, 0.165], 0.003, c.bladeMat, { lod: 0, seg: 6 });
  }

  // Riser head (z = +0.440 to +0.488, y = 0.015..0.060)
  k.box([0, 0.015, prodZ], [0.092, 0.045, 0.048], c.metalMat, { lod: 2 });

  // Swept prod limbs (LOD2 primary span always drawn; LOD1 curved overlay + limb pockets + tip cams)
  for (const s of [-1, 1]) {
    k.limb([s * 0.045, 0.046, prodZ], [s * 0.302, 0.056, 0.255], 0.010, c.darkMetal, { lod: 2, seg: 4, rEnd: 0.007, caps: false });
    k.box([s * 0.044, 0.024, prodZ - 0.004], [0.028, 0.032, 0.042], c.darkMetal, { lod: 1 });
    const pts = [
      [s * 0.045, 0.046, prodZ],
      [s * 0.145, 0.050, 0.435],
      [s * 0.235, 0.054, 0.360],
      [s * 0.302, 0.056, 0.255],
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      k.limb(pts[i], pts[i + 1], 0.0125 - i * 0.0012, c.darkMetal, {
        lod: 1,
        seg: Math.min(seg, 8),
        rEnd: 0.0115 - i * 0.0012,
        caps: i === pts.length - 2,
      });
    }
    // Compact cam wheel at prod tips
    k.limb([s * 0.295, 0.044, 0.255], [s * 0.295, 0.068, 0.255], 0.022, c.metalMat, { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.limb([s * 0.295, 0.041, 0.255], [s * 0.295, 0.071, 0.255], 0.005, c.bladeMat, { lod: 0, seg: 6 });
    }
    // Crossbow accessory buss cables (LOD1)
    k.limb([s * 0.292, 0.050, 0.255], [-s * 0.014, 0.038, 0.380], 0.0024, c.cordMat, { lod: 1, seg: 4 });
  }

  // Foot stirrup at front nose (z = +0.485 to +0.558)
  k.limb([-0.045, 0.036, 0.485], [-0.052, 0.036, 0.552], 0.0065, c.metalMat, { lod: 1, seg: 6 });
  k.limb([0.045, 0.036, 0.485], [0.052, 0.036, 0.552], 0.0065, c.metalMat, { lod: 1, seg: 6 });
  k.limb([-0.052, 0.036, 0.552], [0.052, 0.036, 0.552], 0.007, c.metalMat, { lod: 1, seg: 4, caps: false });
  k.point('tip', [0, 0.045, 0.560], [0, 0, 1]);

  if (c.worn && k.lod === 0) {
    // Prominent weathered scuffs & rust on stirrup, rail edges, and scope mounts
    k.limb([-0.036, 0.037, 0.552], [0.036, 0.037, 0.552], 0.0076, 'rust', { lod: 0, seg: 4 });
    k.box([0.016, 0.025, 0.465], [0.004, 0.018, 0.036], 'rust', { lod: 0 });
    k.box([-0.010, 0.062, 0.285], [0.008, 0.003, 0.140], 'metal_dark', { lod: 0 });
    k.limb([0, 0.036, -0.195], [0, 0.036, -0.105], 0.016, 'rope', { lod: 0, seg: 6 });
  }

  // Bowstring joint (slides backward 0.31 m to the latch at z = -0.055)
  k.joint('string', { pivot: [0, railY + 0.010, 0.255], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.31, rest: 0 }, () => {
    k.limb([-0.298, railY + 0.010, 0.255], [0.298, railY + 0.010, 0.255], 0.0026, c.stringMat, { lod: 2, seg: 4, caps: false });
    k.limb([-0.028, railY + 0.010, 0.255], [0.028, railY + 0.010, 0.255], 0.0040, c.darkMetal, { lod: 0, seg: 6 });
    k.point('nock', [0, railY + 0.010, 0.255], [0, 0, 1]);
    if (p.loaded) {
      drawProjectile(k, {
        x: 0,
        y: railY + 0.010,
        zNock: 0.255,
        length: 0.39,
        shaftR: 0.0045,
        vaneR: 0.011,
        headW: 0.020,
        shaftMat: c.darkMetal,
        c,
        lodShaft: 1,
        isBolt: true,
      });
    }
  });
}

// ---- 2. COMPOUND BOW (0.10 x 0.95 x 0.30 m) ----
function buildCompound(k, p, c) {
  const seg = c.seg;
  const arrowY = 0.068;

  // Origin grip_r: bow hand on vertical riser grip (palm pushes forward +Z)
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);
  k.point('mount_back', [0, 0, -0.02], [0, 1, 0], { up: [-1, 0, 0] });

  // Ergonomic riser grip (LOD2)
  k.limb([0, -0.056, 0.0], [0, 0.056, 0.0], 0.0155, c.gripMat, { lod: 2, seg: Math.min(seg, 8), rEnd: 0.015, caps: false });

  // Machined aluminum riser backbone (LOD2: 2 crisp spans -> 16 tris)
  k.limb([0, 0.052, 0.002], [0, 0.315, -0.008], 0.013, c.compRiser, { lod: 2, seg: 4, caps: false });
  k.limb([0, -0.052, 0.002], [0, -0.315, -0.008], 0.013, c.compRiser, { lod: 2, seg: 4, caps: false });

  // Detailed curved center-shot riser sight-window (bows gently to -x around arrow pass) + truss (LOD1/0)
  k.limb([0, 0.052, 0.002], [-0.014, 0.145, 0.036], 0.013, c.compRiser, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([-0.014, 0.145, 0.036], [-0.014, 0.245, 0.028], 0.012, c.compRiser, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([-0.014, 0.245, 0.028], [0, 0.315, -0.008], 0.014, c.compRiser, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, -0.052, 0.002], [0, -0.175, 0.032], 0.014, c.compRiser, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, -0.175, 0.032], [0, -0.315, -0.008], 0.015, c.compRiser, { lod: 1, seg: Math.min(seg, 6) });
  if (k.lod === 0) {
    k.limb([-0.012, 0.120, 0.025], [-0.008, 0.255, 0.005], 0.006, c.compRiser, { lod: 0, seg: 6 });
    k.limb([0, -0.115, 0.018], [0, -0.265, 0.004], 0.006, c.compRiser, { lod: 0, seg: 6 });
  }

  // Limb pockets, swept split limbs, and eccentric cam wheels (total height = 0.946 m)
  for (const s of [-1, 1]) {
    k.box([0, s * 0.300, -0.012], [0.034, 0.034, 0.042], c.metalMat, { lod: 1 });
    // LOD2 primary limb span
    k.limb([0, s * 0.315, -0.012], [0, s * 0.425, -0.122], 0.011, c.darkMetal, { lod: 2, seg: 4, rEnd: 0.008, caps: false });
    // LOD1 split twin limbs
    for (const sx of [-0.011, 0.011]) {
      k.limb([sx, s * 0.315, -0.012], [sx * 1.1, s * 0.385, -0.058], 0.008, c.darkMetal, { lod: 1, seg: 6, rEnd: 0.007 });
      k.limb([sx * 1.1, s * 0.385, -0.058], [sx * 1.2, s * 0.425, -0.122], 0.007, c.darkMetal, { lod: 1, seg: 6, rEnd: 0.006 });
    }
    // Eccentric cam pulley wheel (LOD2: 4-sided disc -> 12 tris per cam; LOD1/0 smoother)
    k.limb([-0.007, s * 0.425, -0.122], [0.007, s * 0.425, -0.122], 0.048, c.metalMat, { lod: 2, seg: [12, 8, 4][k.lod] });
    if (k.lod === 0) {
      k.limb([-0.010, s * 0.415, -0.115], [0.010, s * 0.415, -0.115], 0.028, c.darkMetal, { lod: 0, seg: 10 });
      k.limb([-0.016, s * 0.425, -0.122], [0.016, s * 0.425, -0.122], 0.005, c.bladeMat, { lod: 0, seg: 6 });
    }
  }

  // Cable guard rod + twin buss cables
  k.limb([0.020, 0.092, 0.024], [0.020, 0.092, -0.095], 0.004, c.darkMetal, { lod: 1, seg: 6 });
  k.box([0.024, 0.086, -0.085], [0.012, 0.014, 0.022], c.metalMat, { lod: 0 });
  k.limb([0.006, 0.415, -0.122], [0.024, 0.092, -0.085], 0.0024, c.cordMat, { lod: 1, seg: 4 });
  k.limb([0.024, 0.092, -0.085], [0.006, -0.415, -0.122], 0.0024, c.cordMat, { lod: 1, seg: 4 });

  // Bow sight bracket & hood (reaches x = +0.066 -> total X ~0.095 m)
  k.limb([0.004, 0.130, 0.035], [0.048, 0.130, 0.065], 0.004, c.darkMetal, { lod: 1, seg: 6 });
  k.limb([0.048, 0.130, 0.054], [0.048, 0.130, 0.080], 0.018, c.darkMetal, { lod: 1, seg: Math.min(seg, 8), caps: false });
  if (k.lod === 0) {
    k.limb([0.048, 0.118, 0.067], [0.048, 0.130, 0.067], 0.0025, 'plastic_green', { lod: 0, seg: 6 });
  }

  // Front stabilizer rod + damper (LOD2)
  k.limb([0, -0.130, 0.032], [0, -0.130, 0.124], 0.009, c.darkMetal, { lod: 2, seg: Math.min(seg, 8), caps: false });
  k.limb([0, -0.130, 0.124], [0, -0.130, 0.138], 0.014, 'rubber', { lod: 1, seg: Math.min(seg, 8) });

  // Center-shot whisker/drop-away arrow rest bracket + anchor at x = 0
  k.limb([-0.010, arrowY - 0.008, 0.028], [0.0, arrowY - 0.003, 0.032], 0.0035, c.metalMat, { lod: 1, seg: 6 });
  k.point('rest', [0, arrowY, 0.032], [0, 0, 1]);
  k.point('tip', [0, -0.130, 0.138], [0, 0, 1]);

  if (c.worn && k.lod === 0) {
    k.limb([-0.014, 0.155, 0.036], [-0.014, 0.215, 0.032], 0.008, 'metal', { lod: 0, seg: 6 });
    k.box([-0.010, -0.305, -0.012], [0.004, 0.022, 0.024], 'rust', { lod: 0 });
  }

  // Bowstring joint (0 = rest at z = -0.162, max = full draw 0.62 m)
  k.joint('string', { pivot: [0, arrowY, -0.162], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.62, rest: 0 }, () => {
    k.limb([0, -0.425, -0.162], [0, 0.425, -0.162], 0.0025, c.stringMat, { lod: 2, seg: 4, caps: false });
    k.limb([0, arrowY - 0.030, -0.162], [0, arrowY + 0.030, -0.162], 0.0036, c.darkMetal, { lod: 0, seg: 6 });
    if (k.lod === 0) {
      k.limb([0, arrowY - 0.006, -0.162], [0, arrowY - 0.006, -0.172], 0.0022, c.vaneMat, { lod: 0, seg: 4 });
    }
    k.point('nock', [0, arrowY, -0.162], [0, 0, 1]);
    if (p.loaded) {
      drawProjectile(k, {
        x: 0,
        y: arrowY,
        zNock: -0.162,
        length: 0.76,
        shaftR: 0.0042,
        vaneR: 0.010,
        headW: 0.016,
        shaftMat: c.darkMetal,
        c,
        lodShaft: 1,
        isBolt: false,
      });
    }
  });
}

// ---- 3. LONGBOW (0.05 x 1.75 x 0.12 m) ----
function buildLongbow(k, p, c) {
  const seg = c.seg;
  const arrowY = 0.062;

  // Origin grip_r: bow hand around wooden stave handle
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);
  k.point('mount_back', [0, 0, -0.02], [0, 1, 0], { up: [-1, 0, 0] });

  // Leather grip wrap (LOD2)
  k.limb([0, -0.075, 0.002], [0, 0.075, 0.002], 0.0155, c.leatherMat, { lod: 2, seg: Math.min(seg, 8), caps: false });
  // Arrow pass shelf (reaches x = +0.025 -> total X ~0.045 m)
  k.box([0.016, 0.048, 0.002], [0.020, 0.010, 0.026], c.leatherMat, { lod: 1 });
  k.point('rest', [0.016, arrowY, 0.004], [0, 0, 1]);
  k.point('tip', [0, arrowY, 0.020], [0, 0, 1]);

  // LOD2 curved stave (2 segments per limb always present -> 32 tris)
  for (const s of [-1, 1]) {
    k.limb([0, s * 0.070, 0.002], [0, s * 0.480, -0.024], 0.0135, c.woodMat, { lod: 2, seg: 4, rEnd: 0.0105, caps: false });
    k.limb([0, s * 0.480, -0.024], [0, s * 0.875, -0.105], 0.0105, c.woodMat, { lod: 2, seg: 4, rEnd: 0.0068, caps: false });
  }

  // Smooth multi-segment stave overlay (LOD1/0) + horn limb tips
  const profilePts = [
    [0.070, 0.002, 0.0155],
    [0.240, -0.002, 0.014],
    [0.440, -0.018, 0.0125],
    [0.640, -0.048, 0.0105],
    [0.800, -0.084, 0.0085],
    [0.875, -0.105, 0.0072],
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < profilePts.length - 1; i++) {
      const [y0, z0, r0] = profilePts[i];
      const [y1, z1, r1] = profilePts[i + 1];
      k.limb([0, s * y0, z0], [0, s * y1, z1], r0, c.woodMat, {
        lod: 1,
        seg: Math.min(seg, 8),
        rEnd: r1,
        caps: i === profilePts.length - 2,
      });
    }
    k.limb([0, s * 0.852, -0.098], [0, s * 0.878, -0.106], 0.0085, c.darkMetal, { lod: 1, seg: 6, rEnd: 0.0065 });
  }

  if (c.worn && k.lod === 0) {
    k.limb([0, -0.025, 0.002], [0, 0.015, 0.002], 0.016, 'rope', { lod: 0, seg: 6 });
    k.limb([0, 0.310, -0.006], [0, 0.350, -0.009], 0.013, 'wood_stock', { lod: 0, seg: 6 });
  }

  // Bowstring joint (0 = rest at z = -0.105, max = full draw 0.68 m)
  k.joint('string', { pivot: [0, arrowY, -0.105], axis: [0, 0, -1], kind: 'slide', min: 0, max: 0.68, rest: 0 }, () => {
    k.limb([0, -0.865, -0.105], [0, 0.865, -0.105], 0.0025, c.cordMat, { lod: 2, seg: 4, caps: false });
    k.limb([0, arrowY - 0.045, -0.105], [0, arrowY + 0.045, -0.105], 0.0036, c.darkMetal, { lod: 0, seg: 6 });
    k.point('nock', [0, arrowY, -0.105], [0, 0, 1]);
    if (p.loaded) {
      drawProjectile(k, {
        x: 0.014,
        y: arrowY,
        zNock: -0.105,
        length: 0.76,
        shaftR: 0.0045,
        vaneR: 0.010,
        headW: 0.016,
        shaftMat: 'wood_light',
        c,
        lodShaft: 1,
        isBolt: false,
      });
    }
  });
}

// ---- 4. ARROW (0.012 x 0.012 x 0.76 m) ----
function buildArrow(k, _p, c) {
  // Origin grip_r: fingers pinching the arrow shaft just ahead of the fletching
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const zNock = -0.095;
  const zTip = drawProjectile(k, {
    x: 0,
    y: 0,
    zNock,
    length: 0.76,
    shaftR: 0.0045,
    vaneR: 0.010,
    headW: 0.015,
    shaftMat: c.woodMat,
    c,
    lodShaft: 2,
    isBolt: false,
  });
  k.point('nock', [0, 0, zNock], [0, 0, 1]);
  k.point('tip', [0, 0, zTip], [0, 0, 1]);
  k.point('mount_back', [0, 0, 0.25], [0, 0, 1], { up: [0, 1, 0] });
}
