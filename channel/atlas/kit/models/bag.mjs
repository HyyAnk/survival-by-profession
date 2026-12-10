// Item model (kit v2, docs/item-models.md): Bags and sacks family.
// Frame: held item — origin = grip_r [0, 0, 0] at the top tied neck or handle bar, bag hangs down (-Y), front faces +Z.
export const meta = {
  id: 'bag',
  kit: 2,
  group: 'item',
  title: 'Bags and sacks',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['sack', 'carrier', 'tote', 'duffel', 'bin_bag', 'satchel'] },
    state: { list: ['empty', 'full'] },
    fill: { min: 0, max: 1, step: 0.25 },
  },
  defaults: { variant: 'sack', state: 'empty', fill: 0, seed: 1 },
  anchors: ['grip_r', 'mouth'],
  samples: [
    { name: 'sack, empty', variant: 'sack', state: 'empty', fill: 0, seed: 1 },
    { name: 'sack, full', variant: 'sack', state: 'full', fill: 1, seed: 2 },
    { name: 'carrier, full', variant: 'carrier', state: 'full', fill: 0.75, seed: 3 },
    { name: 'tote, empty', variant: 'tote', state: 'empty', fill: 0, seed: 4 },
    { name: 'duffel, full', variant: 'duffel', state: 'full', fill: 1, seed: 5 },
    { name: 'bin bag, full', variant: 'bin_bag', state: 'full', fill: 1, seed: 6 },
    { name: 'satchel, full', variant: 'satchel', state: 'full', fill: 0.75, seed: 7 },
  ],
};

export function build(k, p) {
  k.ground(-10);

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const rawFill = clamp01(p.fill ?? 0);
  const isFull = p.state === 'full';
  // Keep empty state strictly within ±25% of catalog bbox across fill=0..1, while full swells clearly round
  const f = isFull ? 0.65 + 0.35 * rawFill : 0.25 * rawFill;
  const det = k.lod === 0 ? 1 : 0;
  const seg = [10, 6, 4][k.lod];

  // Deterministic palette picks outside any k.lod branch
  const sackMat = k.pick(['canvas', 'tan', 'rope', 'olive'], 'sack mat');
  const sackTieMat = sackMat === 'rope' ? 'leather' : 'rope';

  const carrierMat = k.pick(['plastic_white', 'plastic_blue', 'plastic_green', 'plastic_yellow', 'plastic_orange'], 'carrier mat');

  const toteMat = k.pick(['canvas', 'fabric', 'tan', 'olive', 'plastic_white'], 'tote mat');
  const toteStrapMat = toteMat === 'tan' ? 'gun_black' : 'leather';

  const duffelMat = k.pick(['fabric', 'olive', 'tan', 'canvas', 'plastic_blue', 'plastic_red'], 'duffel mat');
  const duffelTrimMat = duffelMat === 'gun_black' ? 'rubber' : 'gun_black';

  const binMat = k.pick(['plastic_black', 'gun_black', 'plastic_green', 'plastic_blue'], 'bin mat');
  const binTieMat = binMat === 'plastic_red' ? 'plastic_black' : 'plastic_red';

  const satchelMat = k.pick(['leather', 'canvas', 'tan', 'olive', 'fabric'], 'satchel mat');
  const satchelStrapMat = satchelMat === 'leather' ? 'wood_stock' : 'leather';

  const ctx = {
    f, isFull, det, seg,
    sackMat, sackTieMat,
    carrierMat,
    toteMat, toteStrapMat,
    duffelMat, duffelTrimMat,
    binMat, binTieMat,
    satchelMat, satchelStrapMat,
  };

  ({ sack, carrier, tote, duffel, bin_bag: binBag, satchel })[p.variant]?.(k, p, ctx);
}

// Smooth poly-chain strap / handle arc
function strapChain(k, pts, r, mat, { lod = 1, seg = 6, caps = false } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    k.limb(pts[i], pts[i + 1], r, mat, { lod, seg, caps });
  }
}

// 1. SACK (0.45 x 0.70 x 0.25 m): gathered burlap / grain sack pinched & tied at neck (grip_r = origin)
function sack(k, p, { f, det, seg, sackMat, sackTieMat }) {
  const zScale = 0.41 + 0.36 * f; // 0.41 (empty -> 0.197m) to 0.77 (full -> 0.370m)
  const xScale = 0.86 + 0.18 * f; // 0.86 (empty -> 0.413m) to 1.04 (full -> 0.499m)

  // LOD2 silhouette: main pouch + pinched waist-to-neck hourglass + flared mouth collar
  k.ball([0, -0.35, 0], 0.24, sackMat, {
    lod: 2, detail: det, squash: [xScale, 1.15, zScale],
  });
  k.limb([0, -0.14, 0], [0, -0.02, 0], 0.088, sackMat, {
    lod: 2, seg, rEnd: 0.044, caps: false,
  });
  k.limb([0, -0.02, 0], [0, 0.056, 0], 0.044, sackMat, {
    lod: 2, seg, rEnd: 0.072, caps: true,
  });

  // Softly tucked bottom corner drape lobes
  for (const sx of [-1, 1]) {
    k.ball([sx * (0.095 + 0.02 * f), -0.475, 0], 0.090, sackMat, {
      lod: 1, detail: det, squash: [0.95, 1.12, 0.55 + 0.28 * f],
    });
  }

  // Empty vertical drape folds vs full swollen grain belly
  if (f < 0.45) {
    for (const sx of [-1, 1]) {
      k.ball([sx * 0.068, -0.32, sx * 0.036], 0.105, sackMat, {
        lod: 1, detail: det, squash: [0.46, 1.9, 0.48],
      });
    }
  } else {
    k.ball([0, -0.36, 0], 0.21, sackMat, {
      lod: 1, detail: det, squash: [1.04, 0.96, 0.88],
    });
  }

  // Tightly cinched rope tie around pinched neck & dangling knot tails
  const tiePts = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return [0.047 * Math.sin(a), -0.02, 0.047 * Math.cos(a)];
  });
  strapChain(k, tiePts, 0.0095, sackTieMat, { lod: 1, seg: 6, caps: false });
  k.limb([0.038, -0.02, 0.028], [0.078, -0.095, 0.055], 0.008, sackTieMat, { lod: 0, seg: 5 });
  k.limb([0.028, -0.02, 0.038], [0.056, -0.115, 0.066], 0.008, sackTieMat, { lod: 0, seg: 5 });

  // Soft cloth collar pleats & recessed dark opening at top
  if (k.lod === 0) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.limb([0.042 * Math.sin(a), -0.015, 0.042 * Math.cos(a)], [0.066 * Math.sin(a), 0.054, 0.066 * Math.cos(a)], 0.018, sackMat, {
        lod: 0, seg: 5, rEnd: 0.024,
      });
    }
    k.cyl([0, 0.048, 0], 0.042, 0.010, 'soot', { lod: 0, seg: 8 });
  }

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  k.point('mouth', [0, 0.058, 0], [0, 1, 0]);
}

// 2. CARRIER (0.30 x 0.42 x 0.14 m): crinkly plastic shopping bag with vest shoulders & twin loop handles
function carrier(k, p, { f, det, seg, carrierMat }) {
  const zScale = 0.41 + 0.25 * f; // 0.41 -> 0.119m (empty) to 0.66 -> 0.191m (full)

  // LOD2 silhouette: soft hanging pouch + two main loop strap arms converging to grip_r
  k.ball([0, -0.255, 0], 0.145, carrierMat, {
    lod: 2, detail: det, squash: [0.98, 1.05, zScale],
  });
  k.limb([-0.095, -0.135, 0], [0, 0, 0], 0.012, carrierMat, { lod: 2, seg, rEnd: 0.0085, caps: false });
  k.limb([0.095, -0.135, 0], [0, 0, 0], 0.012, carrierMat, { lod: 2, seg, rEnd: 0.0085, caps: false });

  // Vest-style shoulder peaks & soft bottom gusset corners
  for (const sx of [-1, 1]) {
    k.ball([sx * 0.088, -0.335, 0], 0.068, carrierMat, {
      lod: 1, detail: det, squash: [0.90, 1.05, 0.62 + 0.28 * f],
    });
    k.ball([sx * 0.088, -0.155, 0], 0.045, carrierMat, {
      lod: 1, detail: det, squash: [0.85, 1.15, 0.55 + 0.25 * f],
    });
  }

  // Front & back separated plastic strap loops + pinched grip bundle at [0,0,0]
  k.ball([0, 0, 0], 0.016, carrierMat, { lod: 1, detail: 0, squash: [1.3, 0.75, 0.9] });
  for (const sz of [-1, 1]) {
    strapChain(k, [
      [-0.102, -0.15, sz * 0.026],
      [-0.082, -0.06, sz * 0.020],
      [0, -0.002, sz * 0.006],
      [0.082, -0.06, sz * 0.020],
      [0.102, -0.15, sz * 0.026],
    ], 0.0085, carrierMat, { lod: 0, seg: 5, caps: false });
  }

  // Contents pressing gently against plastic when full, or vertical crinkle folds when empty
  if (f >= 0.45) {
    k.ball([-0.038, -0.27, 0.022], 0.072, carrierMat, { lod: 1, detail: det, squash: [0.92, 1.0, 0.95] });
    k.ball([0.042, -0.25, -0.018], 0.066, carrierMat, { lod: 1, detail: det, squash: [0.9, 0.9, 0.95] });
  } else {
    for (const sz of [-1, 1]) {
      k.limb([-0.032, -0.175, sz * 0.038], [-0.044, -0.35, sz * 0.035], 0.011, carrierMat, { lod: 0, seg: 5 });
      k.limb([0.034, -0.175, sz * 0.038], [0.046, -0.34, sz * 0.035], 0.011, carrierMat, { lod: 0, seg: 5 });
    }
  }

  // Recessed mouth opening nestled in the top V-dip
  k.ball([0, -0.135, 0], 0.048, 'soot', { lod: 0, detail: 0, squash: [1.3, 0.25, 0.42] });

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('mouth', [0, -0.125, 0], [0, 1, 0]);
}

// 3. TOTE (0.38 x 0.40 x 0.12 m): soft canvas shopper with wide mouth, flat base drape & twin webbing straps
function tote(k, p, { f, det, seg, toteMat, toteStrapMat }) {
  const zScale = 0.29 + 0.19 * f; // 0.29 -> 0.107m (empty) to 0.48 -> 0.178m (full)

  // LOD2 silhouette: soft flattened pouch + 3-segment top handle arch
  k.ball([0, -0.265, 0], 0.185, toteMat, {
    lod: 2, detail: det, squash: [1.0, 0.68, zScale],
  });
  strapChain(k, [
    [-0.088, -0.148, 0],
    [-0.042, 0, 0],
    [0.042, 0, 0],
    [0.088, -0.148, 0],
  ], 0.011, toteStrapMat, { lod: 2, seg, caps: false });

  // Soft wide top corners & draped base gussets so tote reads as rectangular-soft canvas
  for (const sx of [-1, 1]) {
    k.ball([sx * 0.115, -0.315, 0], 0.070, toteMat, {
      lod: 1, detail: det, squash: [0.95, 0.90, 0.62 + 0.26 * f],
    });
    k.ball([sx * 0.125, -0.20, 0], 0.056, toteMat, {
      lod: 1, detail: det, squash: [0.85, 0.95, 0.55 + 0.24 * f],
    });
  }

  // Top stitched fabric rim & dark mouth slit
  k.limb([-0.155, -0.15, 0], [0.155, -0.15, 0], 0.017, toteMat, { lod: 1, seg: 6 });
  k.limb([-0.135, -0.141, 0], [0.135, -0.141, 0], 0.008, 'soot', { lod: 0, seg: 5 });

  // Twin separate front & back straps stitched down flat onto the canvas faces
  for (const sz of [-1, 1]) {
    const faceZ = sz * (0.042 + 0.022 * f);
    strapChain(k, [
      [-0.090, -0.245, faceZ * 0.92],
      [-0.088, -0.152, sz * 0.020],
      [-0.042, 0, sz * 0.005],
      [0.042, 0, sz * 0.005],
      [0.088, -0.152, sz * 0.020],
      [0.090, -0.245, faceZ * 0.92],
    ], 0.0085, toteStrapMat, { lod: 0, seg: 5, caps: true });
  }

  // Plump centre swell when full
  if (f >= 0.45) {
    k.ball([0, -0.265, 0], 0.14, toteMat, { lod: 1, detail: det, squash: [1.1, 0.72, 0.68] });
  }

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('mouth', [0, -0.142, 0], [0, 1, 0]);
}

// 4. DUFFEL (0.60 x 0.30 x 0.30 m): cylindrical sports/kit bag with twin carry handles & shoulder strap
function duffel(k, p, { f, det, seg, duffelMat, duffelTrimMat }) {
  const yCenter = -0.185;
  const r = 0.145;
  const ySq = 0.78 + 0.22 * f;
  const zSq = 0.84 + 0.20 * f;

  // LOD2 silhouette: soft elongated duffel barrel + central carry handles to grip_r
  k.ball([0, yCenter, 0], r, duffelMat, {
    lod: 2, detail: det, squash: [2.05, ySq, zSq],
  });
  k.limb([-0.085, -0.078, 0], [0, 0, 0], 0.011, duffelTrimMat, { lod: 2, seg, caps: false });
  k.limb([0.085, -0.078, 0], [0, 0, 0], 0.011, duffelTrimMat, { lod: 2, seg, caps: false });

  // Cylindrical end-cap pockets & piped rim rings (cleanly blended into the barrel ends)
  const endR = r * (0.78 + 0.16 * f);
  for (const sx of [-1, 1]) {
    k.ball([sx * 0.225, yCenter - 0.008 * (1 - f), 0], endR, duffelTrimMat, {
      lod: 1, detail: det, squash: [0.55, 0.88 + 0.10 * f, 0.95],
    });
    k.ball([sx * 0.20, yCenter - 0.006 * (1 - f), 0], endR * 1.04, duffelMat, {
      lod: 0, detail: 1, squash: [0.42, 0.90 + 0.10 * f, 0.97],
    });
  }

  // Wrap-around webbing straps & padded top grip at [0,0,0]
  k.limb([-0.045, 0, 0], [0.045, 0, 0], 0.016, duffelTrimMat, { lod: 1, seg: 6 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      strapChain(k, [
        [sx * 0.11, -0.25, sz * (0.09 + 0.02 * f)],
        [sx * 0.10, -0.11, sz * (0.08 + 0.015 * f)],
        [sx * 0.04, 0, sz * 0.008],
      ], 0.009, duffelTrimMat, { lod: 0, seg: 5, caps: false });
    }
  }

  // Top main zipper track (mouth)
  k.limb([-0.18, -0.072 - 0.02 * (1 - f), 0], [0.18, -0.072 - 0.02 * (1 - f), 0], 0.008, 'metal', {
    lod: 1, seg: 5,
  });

  // Draped shoulder strap along the +Z front side + shoulder pad ('strap' anchor)
  const strapZ = 0.122 + 0.022 * f;
  strapChain(k, [
    [-0.232, -0.135, 0.072],
    [-0.135, -0.215, strapZ * 0.95],
    [0, -0.245, strapZ],
    [0.135, -0.215, strapZ * 0.95],
    [0.232, -0.135, 0.072],
  ], 0.0085, duffelTrimMat, { lod: 1, seg: 5, caps: false });
  k.limb([-0.045, -0.245, strapZ], [0.045, -0.245, strapZ], 0.016, duffelTrimMat, { lod: 0, seg: 6 });
  if (k.lod === 0) {
    for (const sx of [-1, 1]) k.box([sx * 0.232, -0.135, 0.072], [0.014, 0.020, 0.014], 'metal', { lod: 0 });
  }

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('mouth', [0, -0.072, 0], [0, 1, 0]);
  k.point('strap', [0, -0.245, strapZ], [0, 1, 0]);
}

// 5. BIN BAG (0.45 x 0.65 x 0.40 m): tied plastic garbage sack with pinched knot & flared bunny ears
function binBag(k, p, { f, det, seg, binMat, binTieMat }) {
  const zScale = 0.76 + 0.24 * f; // 0.334m empty -> 0.440m full
  const xScale = 0.95 + 0.08 * f;

  // LOD2 silhouette: sagging bulky sac + pinched waist-to-tie hourglass + top knot flare
  k.ball([0, -0.355, 0], 0.22, binMat, {
    lod: 2, detail: det, squash: [xScale, 1.07, zScale],
  });
  k.limb([0, -0.17, 0], [0, -0.015, 0], 0.076, binMat, {
    lod: 2, seg, rEnd: 0.032, caps: false,
  });
  k.limb([0, -0.015, 0], [0, 0.055, 0], 0.032, binMat, {
    lod: 2, seg, rEnd: 0.062, caps: true,
  });

  // Asymmetrical lumpy lobes (bulging when full, slack & slumped when empty)
  const lobeScale = 0.74 + 0.38 * f;
  k.ball([-0.115, -0.385, 0.075], 0.112 * lobeScale, binMat, { lod: 1, detail: det, squash: [1.05, 1.1, 0.85] });
  k.ball([0.118, -0.415, -0.065], 0.118 * lobeScale, binMat, { lod: 1, detail: det, squash: [0.95, 1.05, 1.0] });
  k.ball([0.04, -0.305, 0.095], 0.095 * lobeScale, binMat, { lod: 1, detail: det, squash: [1.1, 0.9, 0.88] });
  if (k.lod === 0) {
    k.ball([-0.085, -0.46, -0.08], 0.088 * lobeScale, binMat, { lod: 0, detail: 1, squash: [1.0, 0.9, 0.95] });
    k.ball([0.095, -0.275, 0.06], 0.075 * lobeScale, binMat, { lod: 0, detail: 0, squash: [0.9, 1.2, 0.8] });
  }

  // Drawstring tie tape around tight pinch & prominent knotted bunny-ear flaps
  const ringPts = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return [0.036 * Math.sin(a), -0.015, 0.036 * Math.cos(a)];
  });
  strapChain(k, ringPts, 0.008, binTieMat, { lod: 1, seg: 5, caps: false });
  k.limb([-0.012, 0.015, 0], [-0.082, 0.065, 0.028], 0.022, binMat, { lod: 1, seg: 5, rEnd: 0.014 });
  k.limb([0.012, 0.015, 0], [0.080, 0.068, -0.024], 0.022, binMat, { lod: 1, seg: 5, rEnd: 0.014 });

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  k.point('mouth', [0, 0.05, 0], [0, 1, 0]);
}

// 6. SATCHEL (0.36 x 0.28 x 0.10 m): soft messenger/book bag with rounded fold-over front flap & twin straps
function satchel(k, p, { f, det, seg, satchelMat, satchelStrapMat }) {
  const zScale = 0.26 + 0.16 * f; // 0.091m empty -> 0.147m full

  // LOD2 silhouette: soft horizontal pouch + top grab handle arch
  k.ball([0, -0.15, 0], 0.175, satchelMat, {
    lod: 2, detail: det, squash: [1.0, 0.68, zScale],
  });
  k.limb([-0.065, -0.042, 0], [0, 0, 0], 0.011, satchelStrapMat, { lod: 2, seg, caps: false });
  k.limb([0.065, -0.042, 0], [0, 0, 0], 0.011, satchelStrapMat, { lod: 2, seg, caps: false });

  // Soft tucked bottom gussets (inside main X width so nothing pokes out like feet)
  for (const sx of [-1, 1]) {
    k.ball([sx * 0.098, -0.188, 0], 0.060, satchelMat, {
      lod: 1, detail: det, squash: [1.05, 0.85, 0.62 + 0.28 * f],
    });
  }

  // Smooth rounded fold-over top flap wrapping cleanly over top & down +Z front face
  const fz = 0.032 + 0.024 * f;
  k.profile([0, -0.17, 0], [
    [-0.010, 0.132],
    [0.018, 0.138],
    [fz + 0.010, 0.122],
    [fz + 0.014, 0.018],
    [fz + 0.002, 0.0],
    [fz - 0.006, 0.105],
  ], 0.265, satchelMat, { lod: 1, rotY: 90 });
  // Rounded side-edges on the front flap so its corners look soft and stitched
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.132, -0.055, fz * 0.72], [sx * 0.132, -0.158, fz + 0.006], 0.012, satchelMat, {
      lod: 1, seg: 6, rEnd: 0.008,
    });
  }

  // Twin vertical buckle straps flush on the front flap + brass buckles (LOD0)
  for (const sx of [-1, 1]) {
    const bx = sx * 0.080;
    const bz = fz + 0.016;
    k.limb([bx, -0.048, bz - 0.004], [bx, -0.195, bz - 0.002], 0.0095, satchelStrapMat, { lod: 1, seg: 5 });
    if (k.lod === 0) {
      k.box([bx, -0.162, bz + 0.003], [0.022, 0.022, 0.008], 'brass', { lod: 0 });
    }
  }

  // Soft draped shoulder strap along the back (-Z) side + brass side D-rings
  const backStrapZ = -(0.044 + 0.012 * f);
  strapChain(k, [
    [-0.162, -0.068, 0],
    [-0.120, -0.185, backStrapZ * 0.9],
    [0, -0.225, backStrapZ],
    [0.120, -0.185, backStrapZ * 0.9],
    [0.162, -0.068, 0],
  ], 0.008, satchelStrapMat, { lod: 1, seg: 5, caps: false });
  if (k.lod === 0) {
    for (const sx of [-1, 1]) k.box([sx * 0.164, -0.068, 0], [0.012, 0.020, 0.016], 'brass', { lod: 0 });
  }

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('mouth', [0, -0.06, fz], [0, 0.6, 0.8]);
  k.point('strap', [0, -0.225, backStrapZ], [0, 1, 0]);
}
