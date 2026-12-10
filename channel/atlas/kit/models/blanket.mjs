// Item model (kit v2, docs/item-models.md): Blankets, foil wrap & sleeping bag family.
// Frame: held item — origin = grip_r [0, 0, 0], +Z = forward, +Y = up.
export const meta = {
  id: 'blanket',
  kit: 2,
  group: 'item',
  title: 'Blankets, foil wrap & sleeping bag',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['blanket', 'foil_blanket', 'sleeping_bag', 'towel'] },
    state: { list: ['folded', 'open'] },
  },
  defaults: { variant: 'blanket', state: 'folded', seed: 1 },
  anchors: ['grip_r', 'top'],
  samples: [
    { name: 'blanket, folded', variant: 'blanket', state: 'folded', seed: 1 },
    { name: 'blanket, open', variant: 'blanket', state: 'open', seed: 2 },
    { name: 'foil blanket, folded', variant: 'foil_blanket', state: 'folded', seed: 3 },
    { name: 'foil blanket, open', variant: 'foil_blanket', state: 'open', seed: 4 },
    { name: 'sleeping bag, rolled', variant: 'sleeping_bag', state: 'folded', seed: 5 },
    { name: 'sleeping bag, open', variant: 'sleeping_bag', state: 'open', seed: 6 },
    { name: 'towel, folded', variant: 'towel', state: 'folded', seed: 7 },
    { name: 'towel, open', variant: 'towel', state: 'open', seed: 8 },
  ],
};

export function build(k, p) {
  k.ground(-10);

  const det = k.lod === 0 ? 1 : 0;
  const seg = [10, 6, 4][k.lod];
  const cylSeg = [12, 8, 6][k.lod];
  const isOpen = p.state === 'open';

  // Deterministic palette picks outside any k.lod branch
  const blanketMat = k.pick(['fabric', 'olive', 'tan', 'canvas', 'car_8', 'car_9'], 'blanket mat');
  const blanketTrim = blanketMat === 'tan' || blanketMat === 'canvas' ? 'paper' : 'tan';

  const foilDual = k.chance(0.55, 'foil dual brass');

  const bagShell = k.pick(['olive', 'fabric', 'plastic_blue', 'plastic_red', 'tan'], 'sleeping bag shell');
  const bagLine = bagShell === 'tan' || bagShell === 'plastic_red' ? 'paper' : k.pick(['tan', 'plastic_orange', 'plastic_yellow', 'canvas'], 'sleeping bag lining');
  const bagBuckle = bagShell === 'plastic_orange' ? 'plastic_black' : k.pick(['plastic_black', 'plastic_orange'], 'buckle accent');

  const towelMat = k.pick(['paper', 'plastic_white', 'canvas', 'tan', 'fabric'], 'towel mat');
  const towelStripe = towelMat === 'paper' || towelMat === 'plastic_white' ? 'fabric' : 'paper';

  const ctx = {
    det, seg, cylSeg, isOpen,
    blanketMat, blanketTrim,
    foilDual,
    bagShell, bagLine, bagBuckle,
    towelMat, towelStripe,
  };

  ({ blanket, foil_blanket: foilBlanket, sleeping_bag: sleepingBag, towel })[p.variant]?.(k, p, ctx);
}

// Helper: smooth poly-chain along waypoints
function strapArc(k, pts, r, mat, { lod = 1, seg = 6, caps = false, rEnd } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    k.limb(pts[i], pts[i + 1], r, mat, { lod, seg, caps: caps && (i === 0 || i === pts.length - 2), ...(rEnd != null ? { rEnd } : {}) });
  }
}

// Helper: rounded stadium / pillow cross-section points [[z, y], ...] (convex)
function pillPts(z0, z1, yMid, halfH, curveN = 2) {
  const cz = (z0 + z1) / 2;
  const rz = (z1 - z0) / 2;
  const rCap = Math.min(halfH, rz * 0.35);
  const zInner0 = z0 + rCap;
  const zInner1 = z1 - rCap;
  const pts = [];
  // +Z rounded cap (bottom to top)
  for (let i = 0; i <= curveN; i++) {
    const a = -Math.PI / 2 + (i / curveN) * Math.PI;
    pts.push([zInner1 + rCap * Math.cos(a), yMid + halfH * Math.sin(a)]);
  }
  // Gentle dome crest at center top
  pts.push([cz, yMid + halfH * 1.08]);
  // -Z rounded cap (top to bottom)
  for (let i = 0; i <= curveN; i++) {
    const a = Math.PI / 2 + (i / curveN) * Math.PI;
    pts.push([zInner0 + rCap * Math.cos(a), yMid + halfH * Math.sin(a)]);
  }
  // Gentle belly sag at center bottom
  pts.push([cz, yMid - halfH * 1.04]);
  return pts;
}

// Helper: one soft folded fabric layer extruded across X with rounded side bolsters
function softFoldLayer(k, { w, yMid, halfH, z0, z1, mat, lod = 1, seg = 8, trimMat = null, trimOn = null }) {
  const cz = (z0 + z1) / 2;
  const rBolster = halfH * 0.92;
  const innerW = Math.max(0.04, w - 2 * rBolster);
  const pts = pillPts(z0 - cz, z1 - cz, 0, halfH, k.lod === 0 ? 3 : 2);

  // Smooth side-profiled cushion extruded along X (rotY: 90 turns profile's X->Z, Z->X)
  k.profile([0, yMid, cz], pts, innerW, mat, { lod, rotY: 90 });

  // Continuous rounded fabric bolsters capping the -X and +X side edges (no sharp profile caps!)
  const rz = Math.max(0.02, (z1 - z0) / 2 - rBolster);
  for (const sx of [-1, 1]) {
    k.limb([sx * (innerW / 2), yMid, cz - rz], [sx * (innerW / 2), yMid, cz + rz], rBolster, mat, {
      lod, seg, caps: true,
    });
  }

  // Optional solid-colour hem binding edge on the open side
  if (trimMat && trimOn === '+z') {
    k.limb([-innerW * 0.48, yMid, z1 - halfH * 0.15], [innerW * 0.48, yMid, z1 - halfH * 0.15], halfH * 0.36, trimMat, {
      lod: 0, seg: Math.min(seg, 6), caps: true,
    });
  }
}

// ============================================================================
// 1. BLANKET: folded [0.38, 0.14, 0.28] / open wide draped sheet
// ============================================================================
function blanket(k, _p, { det, seg, isOpen, blanketMat, blanketTrim }) {
  if (!isOpen) {
    // Folded wool/fleece stack: x [-0.19, 0.19], y [-0.13, 0.01], z [-0.24, 0.04]
    // LOD2 silhouette (48 tris): smooth rounded-oval pillow profile + central soft cushion (no brick ends)
    const lod2Pts = [
      [-0.138, 0], [-0.095, 0.062], [0, 0.068], [0.095, 0.062],
      [0.138, 0], [0.095, -0.062], [0, -0.068], [-0.095, -0.062],
    ];
    k.profile([0, -0.060, -0.10], lod2Pts, 0.35, blanketMat, { lod: 2, rotY: 90 });
    k.ball([0, -0.060, -0.10], 0.140, blanketMat, { lod: 2, detail: det, squash: [1.34, 0.48, 0.96] });

    // Three distinct soft folded fabric layers (LOD1 & LOD0)
    softFoldLayer(k, {
      w: 0.376, yMid: -0.105, halfH: 0.022, z0: -0.232, z1: 0.036,
      mat: blanketMat, lod: 1, seg, trimMat: blanketTrim, trimOn: '+z',
    });
    softFoldLayer(k, {
      w: 0.370, yMid: -0.060, halfH: 0.021, z0: -0.228, z1: 0.028,
      mat: blanketMat, lod: 1, seg,
    });
    softFoldLayer(k, {
      w: 0.376, yMid: -0.014, halfH: 0.023, z0: -0.234, z1: 0.038,
      mat: blanketMat, lod: 1, seg, trimMat: blanketTrim, trimOn: '+z',
    });

    // Smooth continuous curved fold bends wrapping from layer to layer (LOD1 & LOD0)
    // Back U-fold connecting top & mid layers along -Z, and mid & bottom layers along -Z
    k.limb([-0.165, -0.037, -0.225], [0.165, -0.037, -0.225], 0.024, blanketMat, { lod: 1, seg, caps: true });
    k.limb([-0.165, -0.083, -0.224], [0.165, -0.083, -0.224], 0.024, blanketMat, { lod: 0, seg, caps: true });
    // Side U-fold wrap along -X connecting bottom & mid layers (reads as continuous folded sheet!)
    k.limb([-0.172, -0.083, -0.205], [-0.172, -0.083, 0.010], 0.024, blanketMat, { lod: 0, seg, caps: true });

    // Soft layered edge rolls along the loose +Z front (clearly shows stacked fabric layers)
    k.limb([-0.162, -0.014, 0.024], [0.162, -0.014, 0.024], 0.018, blanketMat, { lod: 0, seg, caps: true });
    k.limb([-0.160, -0.105, 0.022], [0.160, -0.105, 0.022], 0.018, blanketMat, { lod: 0, seg, caps: true });

    k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);
    k.point('top', [0, 0.012, -0.10], [0, 1, 0]);
    return;
  }

  // OPEN BLANKET: unfolded wide draped sheet (~1.36 m wide x 0.10 m ripple x 1.80 m long)
  // Built from wide smooth continuous wave profiles across X + organic cross-folds bridging seams
  // LOD2 silhouette (48 tris): 3 wide 5-point arched sheet panels preserving full 1.36 x 1.80 m spread
  const waveStrips = [
    { z0: -0.10, z1: 0.54, y: -0.026, h: 0.020, crest: 0.024 },
    { z0: 0.46, z1: 1.14, y: -0.016, h: 0.022, crest: 0.028 },
    { z0: 1.06, z1: 1.70, y: -0.024, h: 0.020, crest: 0.024 },
  ];
  for (const w of waveStrips) {
    const cz = (w.z0 + w.z1) / 2;
    const hz = (w.z1 - w.z0) / 2;
    const pts = [
      [-hz, -w.h * 0.45], [hz, -w.h * 0.45],
      [hz, w.h * 0.35], [0, w.h * 0.55 + w.crest], [-hz, w.h * 0.35],
    ];
    k.profile([0, w.y, cz], pts, 1.34, blanketMat, { lod: 2, rotY: 90 });
  }

  // Soft undulating cross-fold wave rolls bridging seams & across surface (LOD1 & LOD0)
  for (const [z0, z1, y0, y1, l] of [
    [0.08, 0.24, -0.012, 0.020, 0],
    [0.44, 0.56, -0.008, 0.026, 1],
    [1.04, 1.16, -0.010, 0.026, 1],
    [1.38, 1.54, -0.012, 0.020, 0],
  ]) {
    strapArc(k, [
      [-0.64, y0, z0],
      [-0.22, y1, (z0 + z1) * 0.5],
      [0.24, y1 * 0.85, z1],
      [0.64, y0, (z0 + z1) * 0.52],
    ], 0.024, blanketMat, { lod: l, seg, caps: true });
  }
  // Subtle diagonal drape swell across middle of open blanket (LOD0)
  strapArc(k, [
    [-0.45, -0.004, 0.18],
    [-0.10, 0.022, 0.72],
    [0.32, 0.018, 1.25],
  ], 0.026, blanketMat, { lod: 0, seg, caps: true });

  // Smooth draped side edge bolsters & contrasting hem trim border
  for (const sx of [-1, 1]) {
    strapArc(k, [
      [sx * 0.67, -0.028, -0.09],
      [sx * 0.68, -0.012, 0.42],
      [sx * 0.66, -0.024, 0.96],
      [sx * 0.67, -0.016, 1.68],
    ], 0.015, blanketMat, { lod: 1, seg, caps: true });
    k.ball([sx * 0.66, -0.028, -0.08], 0.042, blanketMat, { lod: 0, detail: 0, squash: [1.1, 0.48, 1.1] });
    k.ball([sx * 0.66, -0.024, 1.68], 0.042, blanketMat, { lod: 0, detail: 0, squash: [1.1, 0.48, 1.1] });
  }
  k.limb([-0.66, -0.024, -0.095], [0.66, -0.024, -0.095], 0.011, blanketTrim, { lod: 1, seg: Math.min(seg, 6), caps: true });
  k.limb([-0.66, -0.020, 1.695], [0.66, -0.020, 1.695], 0.011, blanketTrim, { lod: 1, seg: Math.min(seg, 6), caps: true });

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);
  k.point('top', [0, 0.03, 0.80], [0, 1, 0]);
}

// ============================================================================
// 2. FOIL_BLANKET: folded [0.16, 0.04, 0.22] / open crinkled Mylar sheet
// ============================================================================
function foilBlanket(k, _p, { isOpen, foilDual }) {
  const foilA = 'chrome';
  const foilB = 'blade';
  const foilGold = foilDual ? 'brass' : 'chrome';

  if (!isOpen) {
    // Crisp metallic Mylar emergency packet: 0.16 x 0.04 x 0.22 m
    // Puffy hex-cushion profile (LOD2 = 20 tris) + front/rear crimped pouch tabs (24 tris) = 44 tris
    const pouchPts = [
      [-0.078, -0.004], [-0.048, -0.018], [0.048, -0.018],
      [0.078, -0.004], [0.078, 0.004], [0.048, 0.018],
      [-0.048, 0.018], [-0.078, 0.004],
    ];
    k.profile([0, 0, -0.03], pouchPts, 0.19, foilA, { lod: 2 });
    k.box([0, -0.002, -0.132], [0.156, 0.005, 0.016], foilB, { lod: 2 });
    k.box([0, -0.002, 0.072], [0.156, 0.005, 0.016], foilB, { lod: 2 });

    // Subtle dual-sided brass/gold foil fold peeking along +X edge & folded inner layer (LOD1)
    k.profile([0.038, 0.001, -0.03], [
      [-0.034, -0.008], [0.038, -0.005], [0.042, 0.005], [-0.032, 0.008],
    ], 0.165, foilGold, { lod: 1 });

    // Crinkled metallic foil fold facets on top (+Y) — crisp low-profile tilted facets
    const facets = [
      { at: [-0.022, 0.013, -0.058], sz: [0.068, 0.005, 0.082], mat: foilB, ry: 18, rx: 3, high: '+z' },
      { at: [0.024, 0.013, -0.035], sz: [0.068, 0.005, 0.090], mat: foilA, ry: -24, rx: -2, high: '-x' },
      { at: [-0.016, 0.013, 0.022], sz: [0.072, 0.005, 0.070], mat: foilB, ry: -14, rx: 2, high: '+x' },
      { at: [0.022, 0.013, 0.026], sz: [0.062, 0.005, 0.068], mat: foilGold, ry: 26, rx: -3, high: '-z' },
    ];
    for (const f of facets) {
      k.wedge(f.at, f.sz, f.mat, { lod: 1, high: f.high, rotY: f.ry, rotX: f.rx });
    }

    // Crisp diagonal crease fold ridges & heat-seal crimp ribs (LOD0)
    k.limb([-0.068, 0.015, -0.105], [0.064, 0.016, 0.042], 0.0028, foilB, { lod: 0, seg: 4 });
    k.limb([0.062, 0.015, -0.095], [-0.058, 0.016, 0.035], 0.0028, foilA, { lod: 0, seg: 4 });
    k.limb([-0.070, -0.015, -0.035], [0.070, -0.015, -0.035], 0.0032, foilGold, { lod: 0, seg: 4 });

    for (let i = -3; i <= 3; i++) {
      const xx = i * 0.021;
      k.limb([xx, -0.001, 0.066], [xx, -0.001, 0.079], 0.003, foilA, { lod: 0, seg: 4 });
      k.limb([xx, -0.001, -0.139], [xx, -0.001, -0.126], 0.003, foilA, { lod: 0, seg: 4 });
    }

    k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);
    k.point('top', [0, 0.021, -0.03], [0, 1, 0]);
    return;
  }

  // OPEN FOIL_BLANKET: wide crinkled chrome/brass Mylar emergency sheet (~1.30 x 0.08 x 2.00 m)
  // LOD2 silhouette (36 tris): 3 large angular foil panels across full length
  k.box([0, -0.018, 0.25], [1.30, 0.005, 0.68], foilA, { lod: 2, rotX: 3, rotZ: -1.5 });
  k.box([0, -0.012, 0.92], [1.30, 0.005, 0.68], foilB, { lod: 2, rotX: -3.5, rotZ: 2 });
  k.box([0, -0.020, 1.59], [1.30, 0.005, 0.68], foilA, { lod: 2, rotX: 2.5, rotZ: -1 });

  // Crinkled angular Mylar diamond/wedge facets across the sheet (LOD1 & LOD0)
  const xs = [-0.42, 0, 0.42];
  const zs = [0.08, 0.42, 0.76, 1.10, 1.44, 1.78];
  for (let zi = 0; zi < zs.length; zi++) {
    for (let xi = 0; xi < xs.length; xi++) {
      const odd = (xi + zi) % 2 === 1;
      const mat = (xi === 2 && zi === 5) || (xi === 0 && zi === 0) ? foilGold : odd ? foilB : foilA;
      k.gable([xs[xi], -0.010 + (odd ? 0.008 : 0), zs[zi]], [0.45, 0.036, 0.36], mat, {
        lod: zi % 2 === 0 ? 1 : 0,
        ridge: odd ? 'z' : 'x',
        rotY: ((xi - 1) * 9) + (odd ? 12 : -10),
      });
    }
  }

  // Sharp fold crease lines across the Mylar sheet (LOD0)
  for (const zz of [0.32, 0.74, 1.18, 1.58]) {
    k.limb([-0.63, 0.006, zz - 0.04], [0.63, 0.004, zz + 0.05], 0.0045, foilB, { lod: 0, seg: 4 });
  }
  for (const xx of [-0.24, 0.22]) {
    k.limb([xx - 0.03, 0.005, -0.05], [xx + 0.04, 0.005, 1.90], 0.004, foilGold, { lod: 0, seg: 4 });
  }

  // Upturned foil corner tabs showing gold/brass underside
  k.wedge([-0.55, -0.005, 1.82], [0.22, 0.05, 0.22], foilGold, { lod: 1, high: '-x', rotY: -20 });
  k.wedge([0.55, -0.005, 0.02], [0.20, 0.045, 0.20], foilGold, { lod: 1, high: '+x', rotY: 18 });

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);
  k.point('top', [0, 0.03, 0.92], [0, 1, 0]);
}

// ============================================================================
// 3. SLEEPING_BAG: rolled [0.24, 0.42, 0.24] / open quilted mummy bag
// ============================================================================
function sleepingBag(k, _p, { det, seg, cylSeg, isOpen, bagShell, bagLine, bagBuckle }) {
  if (!isOpen) {
    // Rolled compression stuff-sack: diameter 0.24 m, height 0.42 m (y = -0.415 to +0.008)
    // LOD2 silhouette (44 tris): open-ended barrel + bottom dome cap + tapered cinched top collar
    k.cyl([0, -0.355, 0], 0.114, 0.285, bagShell, { lod: 2, seg: cylSeg, caps: false });
    k.ball([0, -0.355, 0], 0.114, bagShell, { lod: 2, detail: det, squash: [1.0, 0.48, 1.0] });
    k.cyl([0, -0.070, 0], 0.114, 0.054, bagShell, { lod: 2, rTop: 0.056, seg: cylSeg, caps: false });

    // Top cinched collar lining peek & flared drawcord ruffle (LOD1)
    k.ball([0, -0.024, 0], 0.056, bagLine, { lod: 1, detail: 0, squash: [1.0, 0.55, 1.0] });
    k.cyl([0, -0.024, 0], 0.054, 0.016, bagShell, { lod: 1, rTop: 0.068, seg: Math.min(cylSeg, 8), openTop: true });

    // Soft stuffed compression bulges between straps (LOD0 & LOD1)
    for (const [yy, l] of [[-0.29, 1], [-0.21, 0], [-0.13, 1]]) {
      k.torus([0, yy, 0], 0.102, 0.015, bagShell, { lod: l, axis: 'y', seg: k.lod === 0 ? 10 : 6, tubeSeg: k.lod === 0 ? 5 : 4 });
    }

    // Two longitudinal compression straps proud of bulges (-X / +X) + side-release buckles
    for (const sx of [-1, 1]) {
      strapArc(k, [
        [sx * 0.042, -0.410, 0],
        [sx * 0.098, -0.390, 0],
        [sx * 0.123, -0.340, 0],
        [sx * 0.124, -0.215, 0],
        [sx * 0.122, -0.075, 0],
        [sx * 0.074, -0.028, 0],
      ], 0.0085, 'gun_black', { lod: 1, seg: 4, caps: false });

      // Side-release plastic buckle (LOD1 body + LOD0 release clip)
      k.box([sx * 0.124, -0.228, 0], [0.015, 0.036, 0.028], 'plastic_black', { lod: 1 });
      k.box([sx * 0.126, -0.207, 0], [0.012, 0.012, 0.034], bagBuckle, { lod: 0 });
    }

    // Horizontal cinch straps (upper collar at LOD1 + lower compression band at LOD0)
    k.torus([0, -0.062, 0], 0.111, 0.0085, 'gun_black', { lod: 1, axis: 'y', seg: k.lod === 0 ? 10 : 6, tubeSeg: 4 });
    k.torus([0, -0.325, 0], 0.111, 0.0085, 'gun_black', { lod: 0, axis: 'y', seg: 10, tubeSeg: 4 });
    k.box([0, -0.030, 0.058], [0.016, 0.016, 0.016], bagBuckle, { lod: 0 });
    k.limb([0.005, -0.030, 0.064], [0.022, -0.085, 0.088], 0.0035, 'rope', { lod: 0, seg: 4 });
    k.limb([-0.005, -0.030, 0.064], [-0.018, -0.090, 0.084], 0.0035, 'rope', { lod: 0, seg: 4 });

    // Webbing carry loop at top (grip_r = [0, 0, 0]) & bottom grab handle
    strapArc(k, [
      [0, -0.025, -0.052],
      [0, 0.002, -0.032],
      [0, 0.006, 0],
      [0, 0.002, 0.032],
      [0, -0.025, 0.052],
    ], 0.008, 'gun_black', { lod: 1, seg: 4, caps: false });

    strapArc(k, [
      [0, -0.405, -0.045],
      [0, -0.415, 0],
      [0, -0.405, 0.045],
    ], 0.007, 'gun_black', { lod: 0, seg: 5, caps: false });

    k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, -1, 0]);
    k.point('top', [0, 0.012, 0], [0, 1, 0]);
    return;
  }

  // OPEN SLEEPING_BAG: long quilted mummy bag (~0.82 m wide x 0.18 m tall x 1.96 m long)
  // LOD2 silhouette (40 tris): main quilted torso + rounded mummy hood
  k.ball([0, -0.04, 0.78], 0.48, bagShell, { lod: 2, detail: det, squash: [0.85, 0.19, 1.95] });
  k.ball([0, -0.02, -0.18], 0.24, bagShell, { lod: 2, detail: det, squash: [1.35, 0.34, 1.05] });

  // Inner hood pillow lining & folded-down collar cuff (LOD1)
  k.ball([0, 0.005, -0.16], 0.19, bagLine, { lod: 1, detail: 0, squash: [1.22, 0.24, 0.90] });
  k.limb([-0.34, 0.002, 0.02], [0.34, 0.002, 0.02], 0.042, bagLine, { lod: 1, seg, caps: true });

  // Lofted horizontal baffle pillows tapering toward the rounded footbox
  const baffles = [
    { z: 0.16, w: 0.36, r: 0.072 },
    { z: 0.40, w: 0.38, r: 0.076 },
    { z: 0.65, w: 0.37, r: 0.076 },
    { z: 0.90, w: 0.35, r: 0.074 },
    { z: 1.15, w: 0.32, r: 0.070 },
    { z: 1.38, w: 0.27, r: 0.066 },
    { z: 1.58, w: 0.22, r: 0.064 },
  ];
  for (let i = 0; i < baffles.length; i++) {
    const b = baffles[i];
    k.ball([0, -0.02, b.z], b.r, bagShell, {
      lod: i % 2 === 0 ? 1 : 0,
      detail: det,
      squash: [b.w / b.r, 1.0, 1.85],
    });
  }

  // Side bolster rails & zipper welt along +X edge (LOD0)
  for (const sx of [-1, 1]) {
    strapArc(k, [
      [sx * 0.34, -0.03, 0.06],
      [sx * 0.39, -0.03, 0.55],
      [sx * 0.35, -0.03, 1.10],
      [sx * 0.24, -0.03, 1.58],
    ], 0.048, bagShell, { lod: 0, seg: 6, caps: true });
  }
  strapArc(k, [
    [0.36, 0.010, 0.06],
    [0.41, 0.010, 0.55],
    [0.37, 0.010, 1.10],
    [0.26, 0.010, 1.58],
  ], 0.008, 'gun_black', { lod: 0, seg: 5, caps: false });

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);
  k.point('top', [0, 0.075, 0.65], [0, 1, 0]);
}

// ============================================================================
// 4. TOWEL: tri-folded [0.32, 0.09, 0.22] / open flat draped towel
// ============================================================================
function towel(k, _p, { det, seg, isOpen, towelMat, towelStripe }) {
  if (!isOpen) {
    // Soft tri-folded bath/utility towel: 0.32 x 0.09 x 0.22 m
    // x [-0.16, 0.16], y [-0.08, 0.01], z [-0.19, 0.03]
    // LOD2 silhouette (48 tris): smooth rounded-oval pillow profile + central soft cushion
    const lod2Pts = [
      [-0.108, 0], [-0.072, 0.040], [0, 0.044], [0.072, 0.040],
      [0.108, 0], [0.072, -0.040], [0, -0.044], [-0.072, -0.040],
    ];
    k.profile([0, -0.035, -0.08], lod2Pts, 0.295, towelMat, { lod: 2, rotY: 90 });
    k.ball([0, -0.035, -0.08], 0.115, towelMat, { lod: 2, detail: det, squash: [1.36, 0.39, 0.94] });

    // Three clean tri-fold layers (LOD1 & LOD0)
    softFoldLayer(k, {
      w: 0.316, yMid: -0.065, halfH: 0.014, z0: -0.186, z1: 0.024,
      mat: towelMat, lod: 1, seg,
    });
    softFoldLayer(k, {
      w: 0.308, yMid: -0.035, halfH: 0.013, z0: -0.180, z1: 0.018,
      mat: towelMat, lod: 1, seg,
    });
    softFoldLayer(k, {
      w: 0.316, yMid: -0.004, halfH: 0.014, z0: -0.186, z1: 0.026,
      mat: towelMat, lod: 1, seg,
    });

    // Tight curved fold nose wrapping top layer down into middle on +Z front (LOD1)
    k.limb([-0.144, -0.019, 0.018], [0.144, -0.019, 0.018], 0.015, towelMat, { lod: 1, seg, caps: true });
    // Back U-fold connecting middle & bottom on -Z (LOD0)
    k.limb([-0.144, -0.050, -0.178], [0.144, -0.050, -0.178], 0.015, towelMat, { lod: 0, seg, caps: true });

    // Woven dobby border band (two subtle raised parallel stripes across the top flap — no text)
    k.limb([-0.142, 0.007, -0.032], [0.142, 0.007, -0.032], 0.0045, towelStripe, { lod: 1, seg: 5, caps: true });
    k.limb([-0.142, 0.007, -0.048], [0.142, 0.007, -0.048], 0.0045, towelStripe, { lod: 0, seg: 5, caps: true });

    k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);
    k.point('top', [0, 0.012, -0.08], [0, 1, 0]);
    return;
  }

  // OPEN TOWEL: flat draped bath towel (~0.72 m wide x 0.05 m ripple x 1.32 m long)
  // LOD2 silhouette (48 tris): 3 wide 5-point gently curved strips across 1.32 m length
  for (const [zc, y, h, crest] of [
    [0.18, -0.016, 0.010, 0.008],
    [0.62, -0.012, 0.010, 0.012],
    [1.06, -0.018, 0.010, 0.008],
  ]) {
    const pts = [
      [-0.22, -h * 0.5], [0.22, -h * 0.5],
      [0.22, h * 0.4], [0, h * 0.5 + crest], [-0.22, h * 0.4],
    ];
    k.profile([0, y, zc], pts, 0.71, towelMat, { lod: 2, rotY: 90 });
  }

  // Soft wavy cross-folds & woven dobby border stripes near both ends (LOD1 & LOD0)
  for (const [z0, z1, y0, y1] of [
    [0.26, 0.40, -0.012, 0.010],
    [0.72, 0.88, -0.012, 0.012],
  ]) {
    strapArc(k, [
      [-0.34, y0, z0],
      [0, y1, (z0 + z1) * 0.5],
      [0.34, y0, z1],
    ], 0.014, towelMat, { lod: 1, seg, caps: true });
  }
  for (const zz of [0.06, 0.09, 1.15, 1.18]) {
    k.limb([-0.34, -0.002, zz], [0.34, -0.002, zz], 0.0055, towelStripe, { lod: 1, seg: 5, caps: true });
  }
  // Soft rounded stitched edges along all 4 borders
  k.limb([-0.355, -0.012, -0.03], [-0.355, -0.014, 1.27], 0.009, towelMat, { lod: 1, seg: 5, caps: true });
  k.limb([0.355, -0.012, -0.03], [0.355, -0.014, 1.27], 0.009, towelMat, { lod: 1, seg: 5, caps: true });
  k.limb([-0.35, -0.012, -0.035], [0.35, -0.012, -0.035], 0.009, towelMat, { lod: 1, seg: 5, caps: true });
  k.limb([-0.35, -0.014, 1.275], [0.35, -0.014, 1.275], 0.009, towelMat, { lod: 1, seg: 5, caps: true });

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);
  k.point('top', [0, 0.015, 0.62], [0, 1, 0]);
}
