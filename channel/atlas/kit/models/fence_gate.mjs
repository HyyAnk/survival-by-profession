// Ground fixture (kit v2, docs/item-models.md): Climbable fence panels and gates.
// Frame: ground fixture — origin = [0, 0, 0] centre of the footprint on y = 0, front faces +Z, +X = right from front.
// Anchors: front (+0.9 m), back (-0.9 m), climb_hand (mid-face grip), climb_top (top-edge mantle point).
export const meta = {
  id: 'fence_gate',
  kit: 2,
  group: 'fixture',
  title: 'Fence panels and gates (climbable)',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['chain_link', 'temp_mesh', 'palisade', 'farm_gate', 'sliding_gate'] },
    state: { list: ['new', 'rusty', 'broken'] },
    wire_top: { bool: true },
  },
  defaults: { variant: 'chain_link', state: 'new', wire_top: false, seed: 1 },
  anchors: ['front', 'back', 'climb_hand', 'climb_top'],
  samples: [
    { name: 'chain link, new', variant: 'chain_link', state: 'new', wire_top: false, seed: 1 },
    { name: 'chain link, wire top', variant: 'chain_link', state: 'new', wire_top: true, seed: 2 },
    { name: 'temp mesh, rusty', variant: 'temp_mesh', state: 'rusty', wire_top: false, seed: 3 },
    { name: 'palisade, wire top', variant: 'palisade', state: 'new', wire_top: true, seed: 4 },
    { name: 'farm gate, new', variant: 'farm_gate', state: 'new', wire_top: false, seed: 5 },
    { name: 'sliding gate, broken', variant: 'sliding_gate', state: 'broken', wire_top: true, seed: 6 },
  ],
};

export function build(k, p) {
  const seg = [10, 6, 4][k.lod];
  const pSeg = [8, 6, 4][k.lod];
  const variant = p.variant || 'chain_link';
  const st = p.state || 'new';
  const rusty = st === 'rusty';
  const broken = st === 'broken';
  const wireTop = !!p.wire_top;

  // Deterministic seeded picks made identically across all LODs before variant dispatch
  const galvPick = k.pick(['blade', 'metal'], 'galvanized finish');
  const palisadePick = k.pick(['gun_metal', 'metal_dark', 'car_6', 'car_4'], 'palisade finish');
  const tempBasePick = k.pick(['concrete', 'plastic_black', 'plastic_orange'], 'temp base block');
  const farmPostPick = k.pick(['wood_stock', 'wood', 'metal_dark'], 'farm post finish');
  const slidePick = k.pick(['gun_metal', 'metal_dark', 'car_4', 'car_2'], 'sliding gate finish');

  const ctx = {
    seg,
    pSeg,
    st,
    rusty,
    broken,
    wireTop,
    galvMat: rusty ? 'metal_dark' : galvPick,
    meshMat: rusty ? 'rust' : 'blade',
    hwMat: rusty ? 'rust' : 'metal_dark',
    palisadeMat: rusty ? 'rust' : palisadePick,
    palisadeRailMat: rusty ? 'metal_dark' : 'gun_metal',
    tempBaseMat: rusty ? 'soil' : tempBasePick,
    farmPostMat: rusty && farmPostPick !== 'metal_dark' ? 'trunk_dk' : (rusty ? 'rust' : farmPostPick),
    slideMat: rusty ? 'rust' : slidePick,
    wireMat: rusty ? 'rust' : 'blade',
  };

  k.point('front', [0, 0, 0.9], [0, 0, -1]);
  k.point('back', [0, 0, -0.9], [0, 0, 1]);

  ({
    chain_link: buildChainLink,
    temp_mesh: buildTempMesh,
    palisade: buildPalisade,
    farm_gate: buildFarmGate,
    sliding_gate: buildSlidingGate,
  })[variant]?.(k, ctx);
}

// -----------------------------------------------------------------------------
// Shared barbed-wire top assembly (stays inside variant Z tolerances)
// -----------------------------------------------------------------------------
function drawBarbedWireTop(k, c, { x0, x1, yBase, yMidBase = yBase, zCenter = 0, crankZ = 0.025, height = 0.22, broken = false }) {
  const { wireMat, hwMat, pSeg } = c;
  const yTop = yBase + height;
  const yMid = yBase + height * 0.52;
  const zTop = zCenter + crankZ;
  const zMid = zCenter + crankZ * 0.5;
  const span = x1 - x0;

  // LOD 1: upper strand + support extension arms + lower strands (no floating wire at LOD2)
  if (broken) {
    const xSnapped = x0 + span * 0.45;
    k.limb([x0, yTop, zTop], [xSnapped, yMidBase + 0.03, zTop], 0.005, wireMat, { lod: 1, seg: 4, caps: false });
  } else {
    k.limb([x0, yTop, zTop], [x1, yTop, zTop], 0.005, wireMat, { lod: 1, seg: 4, caps: false });
  }

  const armXs = [x0, (x0 + x1) / 2, x1];
  for (let i = 0; i < armXs.length; i++) {
    const ax = armXs[i];
    const ay0 = i === 1 ? yMidBase : yBase;
    const ay1 = i === 1 && broken ? yMidBase + height * 0.72 : yTop;
    k.limb([ax, ay0, zCenter], [ax, ay1, zTop], 0.012, hwMat, { lod: 1, seg: pSeg, caps: k.lod === 0 });
  }
  k.limb([x0, yMid, zMid], [x1, broken ? yMidBase + 0.04 : yMid, zMid], 0.004, wireMat, { lod: 1, seg: 4, caps: false });
  k.limb([x0, yBase + 0.05, zCenter], [x1, yBase + 0.05, zCenter], 0.004, wireMat, { lod: 1, seg: 4, caps: false });

  // LOD 0: helical concertina / diagonal barbs along the top span
  if (k.lod === 0) {
    const coils = Math.max(6, Math.round(span / 0.28));
    const dz = Math.max(0.022, Math.abs(crankZ) + 0.015);
    for (let i = 0; i < coils; i++) {
      const u0 = i / coils;
      const u1 = (i + 1) / coils;
      const xa = x0 + u0 * span;
      const xb = x0 + u1 * span;
      const xm = (xa + xb) / 2;
      if (broken && Math.abs(xm - (x0 + span * 0.5)) < 0.35) continue;
      const yLo = yBase + 0.04;
      const yHi = yTop - 0.01;
      k.limb([xa, yLo, zCenter - dz * 0.5], [xm, yHi, zTop + dz * 0.5], 0.004, wireMat, { lod: 0, seg: 4, caps: false });
      k.limb([xm, yHi, zTop + dz * 0.5], [xb, yLo, zCenter - dz * 0.5], 0.004, wireMat, { lod: 0, seg: 4, caps: false });
      // Barb ticks
      if (i % 2 === 0) {
        k.limb([xm - 0.014, yTop - 0.014, zTop], [xm + 0.014, yTop + 0.014, zTop], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
      }
    }
  }
}

// Clip a diagonal line (y = s * x + b) to rectangle [x0, x1] x [y0, y1]
function clipDiag(s, b, x0, x1, y0, y1) {
  const pts = [];
  const add = (x, y) => {
    if (x >= x0 - 1e-4 && x <= x1 + 1e-4 && y >= y0 - 1e-4 && y <= y1 + 1e-4) {
      if (!pts.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1e-3)) pts.push([x, y]);
    }
  };
  add(x0, s * x0 + b);
  add(x1, s * x1 + b);
  add((y0 - b) / s, y0);
  add((y1 - b) / s, y1);
  return pts.length === 2 ? pts : null;
}

// -----------------------------------------------------------------------------
// 1. CHAIN LINK (2.5 x 2.0 x 0.08 m)
// -----------------------------------------------------------------------------
function buildChainLink(k, c) {
  const { pSeg, galvMat, meshMat, hwMat, broken, wireTop } = c;
  const px = 1.215;
  const rPost = 0.033;
  const yBot = 0.07;
  const yTop = 1.94;
  const rightTopX = broken ? px + 0.22 : px;
  const rightTopY = broken ? 1.88 : 1.98;

  // LOD 2: Posts + top/bottom rails + 1 central vertical bar (40 normal / 48 broken; +8 wireTop <= 56)
  k.limb([-px, 0, 0], [-px, 1.98, 0], rPost, galvMat, { lod: 2, seg: pSeg, caps: k.lod === 0 });
  k.limb([px, 0, 0], [rightTopX, rightTopY, 0], rPost, galvMat, { lod: 2, seg: pSeg, caps: k.lod === 0 });
  k.limb([-px, yBot, 0], [px, yBot, 0], 0.017, galvMat, { lod: 2, seg: pSeg, caps: false });
  if (broken) {
    k.limb([-px, yTop, 0], [0, 1.72, 0], 0.02, galvMat, { lod: 2, seg: pSeg, caps: false });
    k.limb([0, 1.72, 0], [rightTopX, rightTopY - 0.04, 0], 0.02, galvMat, { lod: 2, seg: pSeg, caps: false });
    k.limb([-0.68, yBot, 0], [-0.68, yTop - 0.1, 0], 0.008, meshMat, { lod: 2, seg: 4, caps: false });
  } else {
    k.limb([-px, yTop, 0], [px, yTop, 0], 0.02, galvMat, { lod: 2, seg: pSeg, caps: false });
    k.limb([-0.42, yBot, 0], [-0.42, yTop, 0], 0.008, meshMat, { lod: 2, seg: 4, caps: false });
    k.limb([0.42, yBot, 0], [0.42, yTop, 0], 0.008, meshMat, { lod: 2, seg: 4, caps: false });
  }

  // Diamond mesh: wide-pitch at LOD1 (0.45 m), fine intermediate diagonals at LOD0 (0.15 m)
  const xMin = -px + rPost;
  const xMax = px - rPost;
  const yMin = yBot + 0.015;
  const yMax = broken ? 1.76 : yTop - 0.015;
  const pitch = 0.15;
  const cStart = Math.floor((yMin - xMax) / pitch) * pitch;
  const cEnd = Math.ceil((yMax - xMin) / pitch) * pitch;

  let idx = 0;
  for (let b = cStart; b <= cEnd + 1e-4; b += pitch, idx++) {
    const lodLevel = idx % 3 === 0 ? 1 : 0;
    if (k.lod > lodLevel) continue;
    for (const s of [1, -1]) {
      const segPts = clipDiag(s, s === 1 ? b : b + (xMax + xMin) * 0, xMin, xMax, yMin, yMax);
      if (!segPts) continue;
      let [a, d] = segPts;
      if (broken) {
        const mx = (a[0] + d[0]) / 2;
        const my = (a[1] + d[1]) / 2;
        if (Math.hypot(mx, my - 0.95) < 0.42) continue;
      }
      // Slight Z weave offset so +45 and -45 wires sit crisply
      const zOff = s === 1 ? 0.002 : -0.002;
      k.limb([a[0], a[1], zOff], [d[0], d[1], zOff], 0.004, meshMat, { lod: lodLevel, seg: 4, caps: false });
    }
  }

  // LOD 0: Post caps, tension bands, concrete ground collars
  k.ball([-px, 1.985, 0], 0.036, hwMat, { lod: 0, squash: [1, 0.55, 1] });
  k.ball([rightTopX, rightTopY + 0.005, 0], 0.036, hwMat, { lod: 0, squash: [1, 0.55, 1] });
  k.cyl([-px, 0, 0], 0.042, 0.04, 'concrete', { lod: 0, seg: 8 });
  k.cyl([px, 0, 0], 0.042, 0.04, 'concrete', { lod: 0, seg: 8 });
  for (const by of [0.28, 0.78, 1.28, 1.78]) {
    k.limb([-px, by, 0], [-px, by + 0.024, 0], 0.037, hwMat, { lod: 0, seg: 8, caps: true });
    const bx = broken ? px + (by / rightTopY) * 0.22 : px;
    k.limb([bx, by, 0], [bx, by + 0.024, 0], 0.037, hwMat, { lod: 0, seg: 8, caps: true });
  }
  if (c.rusty) {
    k.limb([-px, 0.04, 0], [-px, 0.14, 0], 0.035, 'rust', { lod: 0, seg: 8, caps: false });
    k.limb([px, 0.04, 0], [px, 0.14, 0], 0.035, 'rust', { lod: 0, seg: 8, caps: false });
    k.limb([-0.6, yTop, 0], [-0.25, yTop, 0], 0.0215, 'rust', { lod: 0, seg: 6, caps: false });
    k.limb([0.35, yBot, 0], [0.75, yBot, 0], 0.0185, 'rust', { lod: 0, seg: 6, caps: false });
  }
  if (broken && k.lod === 0) {
    // Curled loose wire ends around the breach
    k.limb([-0.38, 0.72, 0.01], [-0.25, 0.82, 0.035], 0.004, meshMat, { lod: 0, seg: 4, caps: false });
    k.limb([0.36, 1.12, -0.01], [0.22, 1.01, -0.032], 0.004, meshMat, { lod: 0, seg: 4, caps: false });
  }

  if (wireTop) {
    drawBarbedWireTop(k, c, { x0: -px, x1: rightTopX, yBase: broken ? 1.88 : 1.96, yMidBase: broken ? 1.72 : 1.96, crankZ: 0.018, height: 0.22, broken });
  }

  k.point('climb_hand', [0, 1.25, 0.03], [0, 0, -1]);
  k.point('climb_top', [0, broken ? 1.74 : yTop + 0.02, 0], [0, 1, 0]);
}

// -----------------------------------------------------------------------------
// 2. TEMP MESH (Heras-style temporary construction panel: 3.5 x 2.0 x 0.7 m)
// -----------------------------------------------------------------------------
function buildTempMesh(k, c) {
  const { pSeg, galvMat, meshMat, hwMat, tempBaseMat, broken, wireTop } = c;
  const fx = 1.66;
  const rTube = 0.020;
  const yBot = 0.24;
  const yTop = 1.96;
  const zLean = broken ? 0.16 : 0;
  const rTopDrop = broken ? -0.18 : 0;

  // LOD 2: Two heavy ballast feet (0.70 m Z depth!) + main uprights + top/bottom rails (52 tris; +8 wireTop = 60)
  k.box([-fx, 0, 0], [0.24, 0.14, 0.70], tempBaseMat, { lod: 2 });
  k.box([fx, 0, broken ? 0.04 : 0], [0.24, 0.14, 0.70], tempBaseMat, { lod: 2, rotY: broken ? 8 : 0 });

  k.limb([-fx, 0.14, 0], [-fx, yTop - 0.14, zLean], rTube, galvMat, { lod: 2, seg: pSeg, caps: false });
  k.limb([fx, 0.14, broken ? 0.04 : 0], [fx, yTop - 0.14 + rTopDrop, zLean], rTube, galvMat, { lod: 2, seg: pSeg, caps: false });
  k.limb([-fx + 0.12, yTop, zLean], [fx - 0.12, yTop + rTopDrop, zLean], rTube, galvMat, { lod: 2, seg: pSeg, caps: false });
  k.limb([-fx, yBot, 0.02 * zLean], [fx, yBot, 0.02 * zLean], rTube, galvMat, { lod: 2, seg: pSeg, caps: false });

  // LOD 1: Curved top corner bends + center stiffener + coarse welded mesh grid
  k.limb([-fx, yTop - 0.14, zLean], [-fx + 0.04, yTop - 0.04, zLean], rTube, galvMat, { lod: 1, seg: pSeg, caps: false });
  k.limb([-fx + 0.04, yTop - 0.04, zLean], [-fx + 0.12, yTop, zLean], rTube, galvMat, { lod: 1, seg: pSeg, caps: false });
  k.limb([fx, yTop - 0.14 + rTopDrop, zLean], [fx - 0.04, yTop - 0.04 + rTopDrop, zLean], rTube, galvMat, { lod: 1, seg: pSeg, caps: false });
  k.limb([fx - 0.04, yTop - 0.04 + rTopDrop, zLean], [fx - 0.12, yTop + rTopDrop, zLean], rTube, galvMat, { lod: 1, seg: pSeg, caps: false });
  k.limb([0, yBot, 0.02 * zLean], [0, yTop + rTopDrop * 0.5, zLean], 0.015, galvMat, { lod: 1, seg: 6, caps: false });

  // Welded wire grid: vertical wires every 0.11 m (every 4th at LOD1, rest at LOD0)
  const nV = 28;
  for (let i = 1; i < nV; i++) {
    const u = i / nV;
    const vx = -fx + 0.04 + u * (2 * fx - 0.08);
    if (Math.abs(vx) < 0.03) continue;
    const lodLevel = i % 4 === 0 ? 1 : 0;
    if (k.lod > lodLevel) continue;
    if (broken && vx > 0.10 && vx < 0.68) continue;
    const vyTop = yTop - 0.03 + u * rTopDrop;
    k.limb([vx, yBot + 0.01, 0.02 * zLean], [vx, vyTop, zLean], 0.004, meshMat, { lod: lodLevel, seg: 4, caps: false });
  }
  // Horizontal welded wires every 0.22 m
  const hYs = [0.46, 0.68, 0.90, 1.12, 1.34, 1.56, 1.76];
  for (let i = 0; i < hYs.length; i++) {
    const lodLevel = i % 2 === 1 ? 1 : 0;
    if (k.lod > lodLevel) continue;
    const f = (hYs[i] - yBot) / (yTop - yBot);
    const hz = zLean * f;
    if (broken && i >= 2 && i <= 4) {
      k.limb([-fx + 0.02, hYs[i], hz], [0.10, hYs[i] - 0.03, hz], 0.004, meshMat, { lod: lodLevel, seg: 4, caps: false });
      k.limb([0.68, hYs[i] - 0.06, hz], [fx - 0.02, hYs[i] - 0.10, hz], 0.004, meshMat, { lod: lodLevel, seg: 4, caps: false });
    } else {
      k.limb([-fx + 0.02, hYs[i], hz], [fx - 0.02, hYs[i] + rTopDrop * f, hz], 0.004, meshMat, { lod: lodLevel, seg: 4, caps: false });
    }
  }

  // LOD 0: Coupler clamps & ballast socket sleeves
  for (const sx of [-fx, fx]) {
    k.box([sx, 0.14, broken && sx > 0 ? 0.04 : 0], [0.09, 0.04, 0.11], hwMat, { lod: 0 });
    k.box([sx, 1.62, zLean * 0.8], [0.065, 0.08, 0.06], hwMat, { lod: 0 });
    k.box([sx, 0.42, zLean * 0.12], [0.065, 0.08, 0.06], hwMat, { lod: 0 });
  }

  if (wireTop) {
    drawBarbedWireTop(k, c, { x0: -fx + 0.12, x1: fx - 0.12, yBase: yTop + rTopDrop * 0.5, zCenter: zLean, crankZ: 0.04, height: 0.22, broken });
  }

  k.point('climb_hand', [0, 1.25, 0.03 + zLean * 0.6], [0, 0, -1]);
  k.point('climb_top', [0, yTop + 0.02, zLean], [0, 1, 0]);
}

// -----------------------------------------------------------------------------
// 3. PALISADE (Industrial security palisade: 2.5 x 2.2 x 0.1 m)
// -----------------------------------------------------------------------------
function buildPalisade(k, c) {
  const { palisadeMat, palisadeRailMat, hwMat, broken, wireTop } = c;
  const px = 1.20;
  const postH = 2.12;

  // LOD 2: Two heavy square/H posts + 2 horizontal rails + 1 central pale (46 tris; +8 wireTop = 54)
  k.box([-px, 0, 0], [0.10, postH, 0.10], palisadeRailMat, { lod: 2 });
  k.box([px, 0, 0], [0.10, broken ? postH - 0.06 : postH, 0.10], palisadeRailMat, { lod: 2, rotY: broken ? -8 : 0 });
  k.limb([-px + 0.05, 0.42, 0], [px - 0.05, 0.42, 0], 0.025, palisadeRailMat, { lod: 2, seg: 4, caps: false });
  k.limb([-px + 0.05, 1.72, 0], [px - 0.05, broken ? 1.56 : 1.72, 0], 0.025, palisadeRailMat, { lod: 2, seg: 4, caps: false });

  // Central pale at LOD 2 (skip bottom face so 10 tris)
  k.box([0, 0.08, 0.032], [0.062, 2.04, 0.024], palisadeMat, { lod: 2, skip: ['-y'] });

  // Vertical pales across [-1.04, +1.04] at 0.148 m pitch (15 pales total; center already drawn)
  const nPales = 15;
  for (let i = 0; i < nPales; i++) {
    const x = -1.036 + i * 0.148;
    const isCenter = i === 7;
    const lodLevel = i % 2 === 0 ? 1 : 0;
    const paleBroken = broken && (i === 8 || i === 9);
    const paleMat = palisadeMat;

    if (!isCenter && k.lod <= lodLevel) {
      if (paleBroken && i === 8) {
        // Bent pried-aside pale creating a squeeze gap
        k.limb([x, 0.08, 0.032], [x - 0.24, 1.98, 0.045], 0.022, paleMat, { lod: lodLevel, seg: 4, caps: true });
      } else if (!paleBroken) {
        k.box([x, 0.08, 0.032], [0.062, 2.04, 0.024], paleMat, { lod: lodLevel, skip: ['-y'] });
      }
    }

    // Pointed security spear tip on top (LOD 1 on even pales, LOD 0 on all)
    if (!paleBroken) {
      const tipLod = isCenter || i % 2 === 0 ? 1 : 0;
      if (k.lod <= tipLod) {
        k.frustum([x, 2.12, 0.032], [0.062, 0.09, 0.024], [0.008, 0.008], paleMat, { lod: tipLod });
      }
      // LOD 0: W-section rib & triple splayed security spikes + rail bolts
      if (k.lod === 0) {
        k.box([x, 0.12, 0.049], [0.024, 1.96, 0.010], paleMat, { lod: 0, skip: ['-z'] });
        k.limb([x - 0.018, 2.08, 0.032], [x - 0.038, 2.19, 0.032], 0.005, paleMat, { lod: 0, seg: 4, caps: true });
        k.limb([x + 0.018, 2.08, 0.032], [x + 0.038, 2.19, 0.032], 0.005, paleMat, { lod: 0, seg: 4, caps: true });
        k.box([x, 0.41, 0.059], [0.014, 0.014, 0.008], hwMat, { lod: 0 });
        k.box([x, 1.71, 0.059], [0.014, 0.014, 0.008], hwMat, { lod: 0 });
      }
    }
  }

  // LOD 0: Post cap plates and rail fishplate brackets
  k.frustum([-px, postH, 0], [0.105, 0.03, 0.105], [0.06, 0.06], hwMat, { lod: 0 });
  k.frustum([px, broken ? postH - 0.06 : postH, 0], [0.105, 0.03, 0.105], [0.06, 0.06], hwMat, { lod: 0, rotY: broken ? -8 : 0 });
  for (const ry of [0.40, 1.70]) {
    k.box([-px + 0.065, ry, 0], [0.04, 0.07, 0.075], hwMat, { lod: 0 });
    k.box([px - 0.065, broken && ry > 1 ? ry - 0.16 : ry, 0], [0.04, 0.07, 0.075], hwMat, { lod: 0 });
  }

  if (wireTop) {
    drawBarbedWireTop(k, c, { x0: -px, x1: px, yBase: 2.12, crankZ: 0.015, height: 0.24, broken });
  }

  k.point('climb_hand', [0, 1.35, 0.05], [0, 0, -1]);
  k.point('climb_top', [0, 2.19, 0.03], [0, 1, 0]);
}

// -----------------------------------------------------------------------------
// 4. FARM GATE (Rural tubular steel 6-bar gate: 3.6 x 1.2 x 0.1 m, joint: gate)
// -----------------------------------------------------------------------------
function buildFarmGate(k, c) {
  const { pSeg, galvMat, farmPostMat, hwMat, broken, wireTop } = c;
  const postX = 1.75;
  const leafX0 = -1.64;
  const leafX1 = 1.64;
  const latchDrop = broken ? -0.22 : 0;

  // Fixed gate posts (16 tris at LOD2)
  k.limb([-postX, 0, 0], [-postX, 1.28, 0], 0.05, farmPostMat, { lod: 2, seg: pSeg, caps: k.lod === 0 });
  k.limb([postX, 0, 0], [broken ? postX + 0.14 : postX, 1.28, 0], 0.05, farmPostMat, { lod: 2, seg: pSeg, caps: k.lod === 0 });

  // LOD 0: Post cap bevels & hinge eye-bolts + latch catch
  k.cyl([-postX, 1.28, 0], 0.052, 0.03, hwMat, { lod: 0, seg: 8, rTop: 0.035 });
  k.cyl([broken ? postX + 0.14 : postX, 1.28, 0], 0.052, 0.03, hwMat, { lod: 0, seg: 8, rTop: 0.035 });
  for (const hy of [0.24, 1.10]) {
    k.limb([-postX + 0.04, hy, 0], [-1.65, hy, 0], 0.012, hwMat, { lod: 0, seg: 6, caps: true });
  }
  k.box([broken ? postX + 0.08 : postX - 0.05, 0.90, 0], [0.05, 0.09, 0.045], hwMat, { lod: 0 });

  // Swinging gate leaf inside 'gate' hinge joint (turns 0..100 deg about -X hinge post)
  k.joint('gate', { pivot: [-1.68, 0, 0], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 100, rest: 0 }, () => {
    // LOD 2: Hinge stile + latch stile + top/bottom rails (32 tris; total LOD2 = 48, +8 wireTop = 56 <= 60)
    k.limb([leafX0, 0.14, 0], [leafX0, 1.20, 0], 0.024, galvMat, { lod: 2, seg: pSeg, caps: k.lod === 0 });
    k.limb([leafX1, 0.14 + latchDrop * 0.6, 0], [leafX1, 1.20 + latchDrop, 0], 0.024, galvMat, { lod: 2, seg: pSeg, caps: k.lod === 0 });
    k.limb([leafX0, 1.18, 0], [leafX1, 1.18 + latchDrop, 0], 0.022, galvMat, { lod: 2, seg: pSeg, caps: false });
    k.limb([leafX0, 0.18, 0], [leafX1, 0.18 + latchDrop * 0.6, 0], 0.022, galvMat, { lod: 2, seg: pSeg, caps: false });

    // LOD 1: 4 intermediate horizontal rails + diagonal brace + vertical cross-braces
    const innerYs = [0.36, 0.56, 0.76, 0.98];
    for (let i = 0; i < innerYs.length; i++) {
      const yL = innerYs[i];
      const yR = yL + latchDrop * (0.6 + 0.4 * (i / 3));
      k.limb([leafX0, yL, 0], [leafX1, yR, 0], 0.015, galvMat, { lod: 1, seg: pSeg, caps: false });
    }
    if (broken) {
      k.limb([leafX0, 0.18, 0], [-0.15, 0.62, 0.02], 0.016, galvMat, { lod: 1, seg: 6, caps: true });
      k.limb([0.25, 0.72, -0.02], [leafX1, 1.18 + latchDrop, 0], 0.016, galvMat, { lod: 1, seg: 6, caps: true });
    } else {
      k.limb([leafX0, 0.18, 0], [leafX1, 1.18, 0], 0.016, galvMat, { lod: 1, seg: 6, caps: false });
    }
    for (const bx of [-0.55, 0.55]) {
      const f = (bx - leafX0) / (leafX1 - leafX0);
      k.limb([bx, 0.18 + latchDrop * 0.6 * f, 0.015], [bx, 1.18 + latchDrop * f, 0.015], 0.013, galvMat, { lod: 1, seg: 6, caps: false });
    }

    // LOD 0: Hinge brackets, sliding latch bolt & handle, stile caps
    k.ball([leafX0, 1.205, 0], 0.026, hwMat, { lod: 0, squash: [1, 0.5, 1] });
    k.ball([leafX1, 1.205 + latchDrop, 0], 0.026, hwMat, { lod: 0, squash: [1, 0.5, 1] });
    for (const hy of [0.24, 1.10]) {
      k.box([leafX0 - 0.02, hy - 0.018, 0], [0.05, 0.036, 0.05], hwMat, { lod: 0 });
    }
    // Sliding spring latch at latch stile
    k.limb([leafX1 - 0.12, 0.90 + latchDrop * 0.8, 0.028], [leafX1 + 0.06, 0.90 + latchDrop * 0.8, 0.028], 0.010, hwMat, { lod: 0, seg: 6, caps: true });
    k.box([leafX1 - 0.08, 0.87 + latchDrop * 0.8, 0.028], [0.04, 0.09, 0.02], hwMat, { lod: 0 });

    if (wireTop) {
      drawBarbedWireTop(k, c, { x0: leafX0, x1: leafX1, yBase: 1.20 + latchDrop * 0.5, crankZ: 0.018, height: 0.19, broken });
    }

    k.point('climb_hand', [0, 0.76, 0.03], [0, 0, -1]);
    k.point('climb_top', [0, 1.20 + latchDrop * 0.5, 0], [0, 1, 0]);
  });
}

// -----------------------------------------------------------------------------
// 5. SLIDING GATE (Commercial rolling security gate: 5.0 x 2.0 x 0.3 m, joint: slide)
// -----------------------------------------------------------------------------
function buildSlidingGate(k, c) {
  const { pSeg, slideMat, hwMat, broken, wireTop } = c;
  const postX = 2.42;

  // Fixed twin guide portal at -X (so gate leaf slides cleanly between front/back uprights) + catch post at +X
  k.box([-postX, 0, -0.095], [0.10, 2.00, 0.075], hwMat, { lod: 2, skip: ['-y', '+y'] });
  k.box([-postX, 0, 0.095], [0.10, 2.00, 0.075], hwMat, { lod: 2, skip: ['-y', '+y'] });
  k.box([-postX, 2.00, 0], [0.12, 0.05, 0.27], hwMat, { lod: 1 });
  k.box([postX, 0, 0], [0.12, broken ? 1.92 : 2.02, 0.27], hwMat, { lod: 2, skip: ['-y'], rotY: broken ? -10 : 0 });

  // Ground track rail + electric drive motor box (LOD 1 so LOD2 stays <= 52 tris with wireTop)
  k.box([0, 0, 0], [5.0, 0.035, 0.11], hwMat, { lod: 1 });
  k.box([-2.16, 0.06, -0.115], [0.34, 0.415, 0.11], broken ? 'metal_dark' : 'plastic_orange', { lod: 1, skip: ['-y'] });
  k.box([-2.16, 0, -0.115], [0.38, 0.06, 0.13], hwMat, { lod: 0 });
  k.cyl([-2.16, 0.475, -0.115], 0.035, 0.06, broken ? 'metal_dark' : 'light_amber', { lod: 0, seg: 8 });
  // Portal guide rollers & catch fork
  k.cyl([-postX + 0.04, 1.88, 0.075], 0.028, 0.05, 'rubber', { lod: 0, seg: 8 });
  k.cyl([-postX + 0.04, 1.88, -0.075], 0.028, 0.05, 'rubber', { lod: 0, seg: 8 });
  k.box([postX - 0.07, 1.80, 0], [0.06, 0.16, 0.12], hwMat, { lod: 0 });

  // Sliding gate leaf inside 'slide' joint (moves along -X up to 3.2 m)
  k.joint('slide', { pivot: [0, 0, 0], axis: [-1, 0, 0], kind: 'slide', min: 0, max: 3.2, rest: 0 }, () => {
    const gx = 2.30;
    const zDerail = broken ? 0.09 : 0;
    const yDrop = broken ? -0.06 : 0;

    // LOD 2: Top beam + bottom beam + central vertical bar (24 tris; total LOD2 = 44, +8 wireTop = 52 <= 60)
    k.limb([-gx, 0.10, 0], [gx, 0.10 + Math.max(0, yDrop + 0.06), zDerail], 0.038, slideMat, { lod: 2, seg: 4, caps: false });
    k.limb([-gx, 1.88, 0], [gx, 1.88 + yDrop, zDerail], 0.035, slideMat, { lod: 2, seg: 4, caps: false });
    k.limb([0, 0.10, zDerail * 0.5], [0, 1.88 + yDrop * 0.5, zDerail * 0.5], 0.016, slideMat, { lod: 2, seg: 4, caps: false });

    // LOD 1: End vertical stiles + mid horizontal rail + 10 sparse pickets
    k.box([-gx, 0.07, 0], [0.07, 1.84, 0.07], slideMat, { lod: 1 });
    k.box([gx, 0.07, zDerail], [0.07, 1.84 + yDrop, 0.07], slideMat, { lod: 1 });
    k.limb([-gx, 0.98, 0], [gx, 0.98 + yDrop * 0.5, zDerail], 0.022, slideMat, { lod: 1, seg: pSeg, caps: false });

    // 23 vertical steel pickets (even at LOD1, odd at LOD0)
    const nP = 22;
    for (let i = 1; i < nP; i++) {
      if (i === 11) continue; // center bar already at LOD 2
      const u = i / nP;
      const px = -gx + u * (2 * gx);
      const lodLevel = i % 2 === 0 ? 1 : 0;
      if (k.lod > lodLevel) continue;
      if (broken && i >= 13 && i <= 15) continue;
      const pz = zDerail * u;
      const pyTop = 1.88 + yDrop * u + 0.08;
      k.limb([px, 0.10, pz], [px, pyTop, pz], 0.013, slideMat, { lod: lodLevel, seg: 4, caps: false });
      if (k.lod === 0) {
        k.frustum([px, pyTop, pz], [0.028, 0.055, 0.028], [0.006, 0.006], hwMat, { lod: 0 });
      }
    }

    // LOD 0: Bottom wheel bogies, rack gear bar, rubber leading safety edge
    for (const wx of [-1.85, 1.85]) {
      const f = (wx + gx) / (2 * gx);
      k.limb([wx, 0.06, zDerail * f - 0.03], [wx, 0.06, zDerail * f + 0.03], 0.042, 'rubber', { lod: 0, seg: 8, caps: true });
      k.box([wx, 0.05, zDerail * f], [0.16, 0.07, 0.08], hwMat, { lod: 0 });
    }
    k.box([0, 0.14, -0.042 + zDerail * 0.5], [4.4, 0.03, 0.02], hwMat, { lod: 0 });
    k.box([gx + 0.042, 0.12, zDerail], [0.022, 1.72 + yDrop, 0.055], 'rubber', { lod: 0 });

    if (wireTop) {
      drawBarbedWireTop(k, c, { x0: -gx, x1: gx, yBase: 1.94 + yDrop * 0.5, zCenter: zDerail * 0.5, crankZ: 0.04, height: 0.24, broken });
    }

    k.point('climb_hand', [0, 1.25, 0.04 + zDerail * 0.5], [0, 0, -1]);
    k.point('climb_top', [0, 1.92 + yDrop * 0.5, zDerail * 0.5], [0, 1, 0]);
  });
}
