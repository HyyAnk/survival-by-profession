// Ground fixture (kit v2, docs/item-models.md): Ladders — stepladder, two-section extension ladder, and rope ladder.
// Frame: ground fixture — origin = [0, 0, 0] centre of the footprint on y = 0, climb side faces +Z, +X = right from front.
// Anchors: foot, top, and rung_0 … rung_n along the climb path at 0.28–0.30 m vertical pitch.
export const meta = {
  id: 'ladder',
  kit: 2,
  group: 'fixture',
  title: 'Ladders',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['step', 'extension', 'rope'] },
    state: { list: ['new', 'worn'] },
    height: {
      min: 1.5,
      max: 4.8,
      step: 0.1,
      byVariant: { step: [1.5, 2.2], extension: [3.2, 4.8], rope: [2.4, 3.6] },
      affectsSize: true,
    },
  },
  defaults: { variant: 'step', state: 'new', seed: 1 },
  anchors: ['foot', 'top', 'rung_0', 'rung_1', 'rung_2', 'rung_3', 'rung_4'],
  samples: [
    { name: 'stepladder, new', variant: 'step', state: 'new', seed: 1 },
    { name: 'extension ladder, new', variant: 'extension', state: 'new', seed: 2 },
    { name: 'rope ladder, new', variant: 'rope', state: 'new', seed: 3 },
    { name: 'stepladder, worn', variant: 'step', state: 'worn', seed: 4 },
    { name: 'extension ladder, worn', variant: 'extension', state: 'worn', seed: 5 },
    { name: 'rope ladder, worn', variant: 'rope', state: 'worn', seed: 6 },
  ],
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function build(k, p) {
  const seg = [10, 6, 4][k.lod];
  const variant = p.variant || 'step';
  const worn = p.state === 'worn';

  // Seeded choices made identically across all LODs before branching
  const stepRailPick = k.pick(['plastic_yellow', 'plastic_orange', 'plastic_blue', 'metal'], 'step rail finish');
  const extRailPick = k.pick(['metal', 'blade', 'plastic_yellow'], 'extension rail finish');
  const woodRungPick = k.pick(['wood_light', 'wood_stock', 'wood'], 'rope rung wood');
  const ropePick = k.pick(['rope', 'tan', 'canvas'], 'rope line material');
  const capPick = k.pick(['plastic_black', 'plastic_red', 'plastic_blue'], 'cap accent');

  const ctx = {
    seg,
    worn,
    stepRailMat: worn ? (stepRailPick === 'metal' ? 'metal_dark' : stepRailPick) : stepRailPick,
    treadMat: worn ? 'metal_dark' : 'blade',
    extRailMat: worn ? 'metal_dark' : extRailPick,
    extFlyMat: worn ? 'metal' : (extRailPick === 'blade' ? 'metal' : 'blade'),
    extRungMat: worn ? 'metal' : 'blade',
    woodRungMat: worn ? 'trunk_dk' : woodRungPick,
    ropeMat: worn ? 'soil' : ropePick,
    capMat: worn ? 'rubber' : capPick,
    hwMat: worn ? 'rust' : 'metal_dark',
    scuffMat: k.pick(['soot', 'rust'], 'wear patch'),
  };

  ({
    step: buildStep,
    extension: buildExtension,
    rope: buildRope,
  })[variant]?.(k, p, ctx);
}

// -----------------------------------------------------------------------------
// 1. A-frame stepladder (0.50 × 1.80 × 0.90 m), hinged rear `legs`
// -----------------------------------------------------------------------------
function buildStep(k, p, ctx) {
  const { seg, worn, stepRailMat, treadMat, capMat, hwMat, scuffMat } = ctx;
  const h = clamp(p.height ?? 1.8, 1.5, 2.2);
  const xBot = 0.224;
  const xTop = 0.164;
  const zFrontBot = 0.424;
  const zFrontTop = 0.055;
  const zRearTop = -0.045;
  const zRearBot = -0.424;
  const yCapBot = h - 0.042;
  const yPivot = h - 0.045;
  const pitch = 0.29;
  const nTreads = Math.max(2, Math.round((h - 0.35) / pitch));
  const midIdx = Math.floor(nTreads / 2);

  const frontAt = (y) => {
    const t = clamp((y - 0.018) / (yCapBot - 0.018), 0, 1);
    return { x: lerp(xBot, xTop, t), z: lerp(zFrontBot, zFrontTop, t) };
  };
  const rearAt = (y) => {
    const t = clamp((y - 0.018) / (yPivot - 0.018), 0, 1);
    return { x: lerp(xBot, xTop, t), z: lerp(zRearBot, zRearTop, t) };
  };

  // Anchors at every LOD
  k.point('foot', [0, 0, zFrontBot + 0.03], [0, 0, -1]);
  for (let i = 0; i < nTreads; i++) {
    const yr = Number(((i + 1) * pitch).toFixed(3));
    const pt = frontAt(yr);
    k.point(`rung_${i}`, [0, yr, pt.z + 0.035], [0, 0, -1]);
  }
  const topRungY = Number(((nTreads + 1) * pitch).toFixed(3));
  k.point(`rung_${nTreads}`, [0, Math.min(topRungY, h - 0.02), zFrontTop + 0.03], [0, 0, -1]);
  k.point('top', [0, h, zFrontTop + 0.02], [0, 0, -1]);

  // Fixed front rails (LOD2 silhouette: 2 * 8 = 16 tris at LOD2)
  for (const s of [-1, 1]) {
    k.limb([s * xBot, 0.018, zFrontBot], [s * xTop, yCapBot + 0.005, zFrontTop], 0.022, stepRailMat, {
      lod: 2,
      seg,
      caps: k.lod < 2,
    });
    // Non-slip rubber shoe at bottom of front leg
    k.box([s * xBot, 0, zFrontBot], [0.050, 0.036, 0.052], 'rubber', { lod: 1 });
    if (k.lod === 0) {
      k.box([s * xTop, yCapBot - 0.036, zFrontTop - 0.008], [0.016, 0.042, 0.048], hwMat, { lod: 0 });
    }
  }

  // Top moulded standing cap / tool tray (LOD2: 12 tris)
  k.box([0, yCapBot, 0.004], [0.38, 0.042, 0.21], capMat, { lod: 2 });
  if (k.lod === 0) {
    // Raised tray perimeter lip (>= 9 mm above cap top, 12 mm wide -> zero coplanar overlap)
    k.box([0, h, 0.098], [0.36, 0.010, 0.014], capMat, { lod: 0 });
    k.box([0, h, -0.090], [0.36, 0.010, 0.014], capMat, { lod: 0 });
    k.box([-0.173, h, 0.004], [0.014, 0.010, 0.174], capMat, { lod: 0 });
    k.box([0.173, h, 0.004], [0.014, 0.010, 0.174], capMat, { lod: 0 });
    // Tool sockets on top tray
    k.cyl([-0.08, h, 0.01], 0.016, 0.008, 'rubber', { lod: 0, seg: 8 });
    k.cyl([0.08, h, 0.01], 0.012, 0.008, 'rubber', { lod: 0, seg: 8 });
  }

  // Front flat ribbed treads
  for (let i = 0; i < nTreads; i++) {
    const yr = (i + 1) * pitch;
    const pt = frontAt(yr);
    const treadW = (pt.x - 0.014) * 2;
    const isMid = i === midIdx;
    // Keep only the middle tread at LOD2 (12 tris) so total LOD2 stays <= 60 tris
    k.box([0, yr - 0.011, pt.z], [treadW, 0.022, 0.078], treadMat, { lod: isMid ? 2 : 1 });

    if (k.lod === 0) {
      // Anti-slip rubber tread grip strips (9 mm proud on +Y, 12 mm deep)
      for (const dz of [-0.019, 0.019]) {
        k.box([0, yr + 0.011, pt.z + dz], [treadW - 0.024, 0.009, 0.012], 'rubber', { lod: 0 });
      }
      // Corner gusset braces under bottom tread
      if (i === 0) {
        for (const s of [-1, 1]) {
          k.limb([s * (pt.x - 0.004), yr - 0.08, pt.z + 0.018], [s * (pt.x - 0.068), yr - 0.01, pt.z], 0.007, hwMat, {
            lod: 0,
            seg: 6,
          });
        }
      }
    }
  }

  // Front half of folding spreader lock linkage
  const ySpread = h * 0.43;
  const fSp = frontAt(ySpread);
  const kPt = [0.18, ySpread + 0.09, -0.04];
  for (const s of [-1, 1]) {
    k.limb([s * (fSp.x - 0.012), ySpread, fSp.z - 0.01], [s * kPt[0], kPt[1], kPt[2]], 0.008, hwMat, {
      lod: 1,
      seg: Math.min(seg, 6),
    });
  }

  // Worn scuffs on fixed frame
  if (worn) {
    const wf = frontAt(h * 0.56);
    k.limb([-wf.x, h * 0.50, wf.z + 0.008], [-wf.x + 0.003, h * 0.63, wf.z - 0.018], 0.025, scuffMat, {
      lod: 0,
      seg: 6,
    });
    k.limb([wf.x, h * 0.24, frontAt(h * 0.24).z + 0.004], [wf.x - 0.003, h * 0.34, frontAt(h * 0.34).z - 0.004], 0.025, scuffMat, {
      lod: 0,
      seg: 6,
    });
    k.box([0.05, pitch + 0.011, frontAt(pitch).z], [0.11, 0.010, 0.036], scuffMat, { lod: 0 });
    k.box([-0.08, h, 0.04], [0.09, 0.009, 0.05], scuffMat, { lod: 0 });
  }

  // Hinged rear leg frame (`legs` joint: rotates forward +22 deg about -X to fold shut)
  k.joint('legs', { pivot: [0, yPivot, zRearTop], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 22, rest: 0 }, () => {
    for (const s of [-1, 1]) {
      k.limb([s * xTop, yPivot, zRearTop], [s * xBot, 0.018, zRearBot], 0.019, stepRailMat, {
        lod: 2,
        seg,
        caps: k.lod < 2,
      });
      k.box([s * xBot, 0, zRearBot], [0.048, 0.036, 0.052], 'rubber', { lod: 1 });

      // Rear half of spreader lock linkage + pivot pin
      const rSp = rearAt(ySpread);
      k.limb([s * (rSp.x - 0.012), ySpread, rSp.z + 0.01], [s * kPt[0], kPt[1], kPt[2]], 0.008, hwMat, {
        lod: 1,
        seg: Math.min(seg, 6),
      });
      if (k.lod === 0) {
        k.limb([s * (kPt[0] - 0.008), kPt[1], kPt[2]], [s * (kPt[0] + 0.008), kPt[1], kPt[2]], 0.011, 'blade', {
          lod: 0,
          seg: 6,
        });
        k.box([s * xTop, yPivot - 0.032, zRearTop - 0.004], [0.014, 0.044, 0.042], hwMat, { lod: 0 });
      }
    }

    // Horizontal rear cross-braces
    for (const frac of [0.22, 0.54, 0.82]) {
      const yb = h * frac;
      const rPt = rearAt(yb);
      k.limb([-(rPt.x - 0.008), yb, rPt.z], [rPt.x - 0.008, yb, rPt.z], 0.011, treadMat, {
        lod: 1,
        seg: Math.min(seg, 6),
        caps: false,
      });
    }

    // Diagonal rear X-braces at LOD0
    if (k.lod === 0) {
      const rLo = rearAt(h * 0.22);
      const rMid = rearAt(h * 0.54);
      k.limb([-(rLo.x - 0.01), h * 0.22, rLo.z], [rMid.x - 0.01, h * 0.54, rMid.z], 0.007, hwMat, { lod: 0, seg: 6 });
      k.limb([rLo.x - 0.01, h * 0.22, rLo.z], [-(rMid.x - 0.01), h * 0.54, rMid.z], 0.007, hwMat, { lod: 0, seg: 6 });
    }
  });
}

// -----------------------------------------------------------------------------
// 2. Two-section extension ladder (0.46 × 4.00 × 0.12 m), sliding `fly`
// -----------------------------------------------------------------------------
function buildExtension(k, p, ctx) {
  const { seg, worn, extRailMat, extFlyMat, extRungMat, hwMat, scuffMat } = ctx;
  const h = clamp(p.height ?? 4.0, 3.2, 4.8);
  const xBase = 0.21;
  const zBase = -0.026;
  const xFly = 0.172;
  const zFly = 0.026;
  const pitch = 0.29;
  const nRungs = Math.max(4, Math.floor((h - 0.18) / pitch));
  const midIdx = Math.floor(nRungs / 2);
  const maxSlide = Number((h * 0.55).toFixed(2));

  // Anchors at every LOD
  k.point('foot', [0, 0, 0.04], [0, 0, -1]);
  for (let i = 0; i < nRungs; i++) {
    const yr = Number(((i + 1) * pitch).toFixed(3));
    k.point(`rung_${i}`, [0, yr, zFly + 0.018], [0, 0, -1]);
  }
  k.point('top', [0, h, zFly], [0, 0, -1]);

  // Base rails (LOD2: 2 * 8 = 16 tris)
  for (const s of [-1, 1]) {
    k.limb([s * xBase, 0.035, zBase], [s * xBase, h - 0.015, zBase], 0.022, extRailMat, {
      lod: 2,
      seg,
      caps: k.lod < 2,
    });
    // Articulated rubber swivel foot shoes
    k.box([s * xBase, 0, -0.010], [0.058, 0.044, 0.106], 'rubber', { lod: 1 });
    if (k.lod === 0) {
      k.box([s * xBase, 0.044, zBase], [0.046, 0.036, 0.044], hwMat, { lod: 0 });
      // Top plastic end plug on base rails
      k.box([s * xBase, h - 0.024, zBase], [0.046, 0.024, 0.046], 'plastic_black', { lod: 0 });
    }
  }

  // Base rungs (bottom and top at LOD2: 2 * 8 = 16 tris; others at LOD1)
  for (let i = 0; i < nRungs; i++) {
    const yr = (i + 1) * pitch;
    const isEnd = i === 0 || i === nRungs - 1;
    k.limb([-xBase + 0.008, yr, zBase], [xBase - 0.008, yr, zBase], 0.0145, extRungMat, {
      lod: isEnd ? 2 : 1,
      seg: Math.min(seg, 8),
      caps: false,
    });
    if (k.lod === 0) {
      for (const s of [-1, 1]) {
        k.cyl([s * (xBase - 0.014), yr - 0.016, zBase], 0.019, 0.032, hwMat, { lod: 0, seg: 6 });
      }
    }
  }

  // Upper guide brackets on base section gripping the fly rails
  const yGuide = h - 0.20;
  for (const s of [-1, 1]) {
    k.box([s * xBase, yGuide, 0.002], [0.052, 0.064, 0.100], hwMat, { lod: 1 });
  }

  // Pulley and halyard rope at LOD0
  if (k.lod === 0) {
    const yPulley = h - 0.24;
    k.cyl([0.02, yPulley - 0.025, zBase + 0.022], 0.026, 0.018, hwMat, { lod: 0, seg: 8 });
    k.limb([0.035, 0.30, zBase + 0.024], [0.035, yPulley, zBase + 0.024], 0.006, 'rope', { lod: 0, seg: 6 });
    k.limb([0.01, 0.60, zBase + 0.024], [0.01, yPulley, zBase + 0.024], 0.006, 'rope', { lod: 0, seg: 6 });
  }

  if (worn) {
    k.limb([xBase, h * 0.32, zBase], [xBase, h * 0.45, zBase], 0.024, scuffMat, { lod: 0, seg: 6 });
    k.limb([-xBase + 0.05, pitch * 3, zBase], [-xBase + 0.18, pitch * 3 + 0.008, zBase], 0.016, scuffMat, {
      lod: 0,
      seg: 6,
    });
  }

  // Sliding fly section (`fly` joint: slides straight up +Y)
  k.joint('fly', { pivot: [0, 0, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: maxSlide, rest: 0 }, () => {
    for (const s of [-1, 1]) {
      k.limb([s * xFly, 0.07, zFly], [s * xFly, h - 0.02, zFly], 0.019, extFlyMat, {
        lod: 2,
        seg,
        caps: k.lod < 2,
      });
      // Rubber top wall-bumper caps
      k.box([s * xFly, h - 0.054, zFly], [0.048, 0.054, 0.058], 'rubber', { lod: 1 });
      if (k.lod === 0) {
        // Lower guide brackets attached to bottom of fly section
        k.box([s * xFly, 0.11, 0.002], [0.046, 0.048, 0.094], hwMat, { lod: 0 });
        // Spring-loaded rung lock dogs near lower fly
        k.box([s * (xFly - 0.014), 0.55, zFly - 0.016], [0.030, 0.088, 0.048], 'plastic_red', { lod: 0 });
        k.box([s * (xFly - 0.014), 1.42, zFly - 0.016], [0.028, 0.072, 0.046], hwMat, { lod: 0 });
      }
    }

    for (let i = 0; i < nRungs; i++) {
      const yr = (i + 1) * pitch;
      const isMid = i === midIdx;
      k.limb([-xFly + 0.008, yr, zFly], [xFly - 0.008, yr, zFly], 0.0135, extRungMat, {
        lod: isMid ? 2 : 1,
        seg: Math.min(seg, 8),
        caps: false,
      });
    }
  });
}

// -----------------------------------------------------------------------------
// 3. Flexible rope ladder (0.40 × 3.00 × 0.06 m), wooden rungs + top shackle
// -----------------------------------------------------------------------------
function buildRope(k, p, ctx) {
  const { seg, worn, woodRungMat, ropeMat, hwMat, scuffMat } = ctx;
  const h = clamp(p.height ?? 3.0, 2.4, 3.6);
  const xRope = 0.165;
  const xRung = 0.20;
  const pitch = 0.29;
  const nRungs = Math.max(4, Math.floor((h - 0.20) / pitch));
  const yStart = 0.18;
  const midIdx = Math.floor(nRungs / 2);

  const swayZ = (y) => Math.sin((y / h) * Math.PI) * 0.012;

  // Anchors at every LOD
  k.point('foot', [0, 0, 0.02], [0, 0, -1]);
  for (let i = 0; i < nRungs; i++) {
    const yr = Number((yStart + i * pitch).toFixed(3));
    k.point(`rung_${i}`, [0, yr, swayZ(yr) + 0.019], [0, 0, -1]);
  }
  k.point('top', [0, h, 0], [0, 0, -1]);

  // Twin side ropes (2 segments each at LOD2 = 32 tris, keeping rectangular silhouette)
  const yTopRung = yStart + (nRungs - 1) * pitch;
  const zMidSway = swayZ(yTopRung * 0.5);
  for (const s of [-1, 1]) {
    k.limb([s * xRope, 0.01, 0], [s * xRope, yTopRung * 0.5, zMidSway], 0.0105, ropeMat, {
      lod: 2,
      seg: Math.min(seg, 8),
      caps: k.lod < 2,
    });
    k.limb([s * xRope, yTopRung * 0.5, zMidSway], [s * xRope, yTopRung + 0.04, 0], 0.0105, ropeMat, {
      lod: 2,
      seg: Math.min(seg, 8),
      caps: k.lod < 2,
    });
    // Top V-bridle converging into spliced thimble below carabiner
    k.limb([s * xRope, yTopRung + 0.04, 0], [s * 0.018, h - 0.095, 0], 0.010, ropeMat, {
      lod: 1,
      seg: Math.min(seg, 6),
      caps: k.lod === 0,
    });
  }

  // Oval forged steel carabiner shackle at apex (LOD1)
  const ringPts = [
    [-0.022, h - 0.075],
    [-0.026, h - 0.042],
    [0, h - 0.010],
    [0.026, h - 0.042],
    [0.022, h - 0.075],
    [0, h - 0.095],
  ];
  for (let i = 0; i < ringPts.length; i++) {
    const a = ringPts[i], b = ringPts[(i + 1) % ringPts.length];
    k.limb([a[0], a[1], 0], [b[0], b[1], 0], 0.008, hwMat, { lod: 1, seg: Math.min(seg, 6) });
  }

  if (k.lod === 0) {
    // Bottom stopper knots and brass carabiner screwgate sleeve
    for (const s of [-1, 1]) {
      k.ball([s * xRope, 0.022, 0], 0.017, ropeMat, { lod: 0, squash: [1.1, 1.3, 1.1] });
    }
    k.limb([0.025, h - 0.062, 0], [0.025, h - 0.036, 0], 0.011, 'brass', { lod: 0, seg: 6 });
    k.ball([0, h - 0.095, 0], 0.016, ropeMat, { lod: 0, squash: [1.2, 1.0, 1.0] });
  }

  // Cylindrical wooden rungs
  for (let i = 0; i < nRungs; i++) {
    const yr = yStart + i * pitch;
    const zr = swayZ(yr);
    const isKey = i === 0 || i === midIdx || i === nRungs - 1;
    const tilt = isKey ? 0 : Math.sin(i * 1.9) * 0.006;
    const zz = isKey ? zr : zr + Math.cos(i * 1.4) * 0.004;

    k.limb([-xRung, yr - tilt, zz], [xRung, yr + tilt, zz], 0.019, woodRungMat, {
      lod: isKey ? 2 : 1,
      seg: Math.min(seg, 8),
      caps: k.lod < 2,
    });

    if (k.lod === 0) {
      // Rope whipping/lashing clamps above and below each rung
      for (const s of [-1, 1]) {
        const yTie = yr + s * tilt * (xRope / xRung);
        k.limb([s * xRope, yTie - 0.034, zz], [s * xRope, yTie + 0.034, zz], 0.014, 'plastic_black', {
          lod: 0,
          seg: 6,
        });
      }
      if (worn && (i === 1 || i === midIdx || i === nRungs - 2)) {
        k.limb([-0.07, yr - tilt * 0.35, zz], [0.06, yr + tilt * 0.3, zz], 0.0198, scuffMat, { lod: 0, seg: 6 });
      }
    }
  }
}
