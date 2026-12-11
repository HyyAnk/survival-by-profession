// Post-apocalypse street debris props (D3, docs/world-disaster.md):
// 7 pieces x 4 variants ('a' | 'b' | 'c' | 'd', or 'auto' picked deterministically from seed):
//   cart_tipped, trash_pile, rubble_mound, luggage_spill, paper_scatter, glass_spill, skid_scorch
// Every piece sits on y >= 0 (skid_scorch >= +0.056 on carriageways, >= 0.012 m layer separation),
// stays inside footprint [5.0, 5.0], uses palette slots only, and is deterministic across all LODs.

export const meta = {
  id: 'apocalypse_debris',
  kit: 1,
  group: 'prop',
  title: 'Post-apocalypse street debris and clutter',
  status: 'approved',
  author: 'antigravity',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['paper_scatter', 'trash_pile', 'glass_spill', 'rubble_mound', 'luggage_spill', 'cart_tipped', 'skid_scorch'],
  footprint: [5.0, 5.0],
  params: {
    piece: { any: 'pieces' },
    variant: { list: ['auto', 'a', 'b', 'c', 'd'] },
  },
  defaults: { piece: 'trash_pile', variant: 'auto', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'tipped cart (auto variety)', piece: 'cart_tipped', variant: 'auto', seed: 4 },
    { name: 'rubble mound (wall corner)', piece: 'rubble_mound', variant: 'a', seed: 2 },
    { name: 'trash pile (wheeled bin)', piece: 'trash_pile', variant: 'a', seed: 3 },
    { name: 'trash pile (alley pallet)', piece: 'trash_pile', variant: 'b', seed: 8 },
    { name: 'cart tipped (upside-down)', piece: 'cart_tipped', variant: 'b', seed: 1 },
    { name: 'luggage spill (suitcase)', piece: 'luggage_spill', variant: 'a', seed: 9 },
    { name: 'luggage spill (hiking pack)', piece: 'luggage_spill', variant: 'b', seed: 11 },
    { name: 'paper scatter (news bundle)', piece: 'paper_scatter', variant: 'b', seed: 5 },
    { name: 'glass spill (shop frame)', piece: 'glass_spill', variant: 'a', seed: 7 },
    { name: 'skid and scorch (blast)', piece: 'skid_scorch', variant: 'a', seed: 6 },
  ],
};

const O = { solid: false };
const DEG = Math.PI / 180;

// 3D Euler transform matching kit.mjs order (rotX -> rotZ -> rotY -> translate)
function mkXform(origin, rxDeg = 0, ryDeg = 0, rzDeg = 0) {
  const rx = rxDeg * DEG, cx = Math.cos(rx), sx = Math.sin(rx);
  const rz = rzDeg * DEG, cz = Math.cos(rz), sz = Math.sin(rz);
  const ry = ryDeg * DEG, cy = Math.cos(ry), sy = Math.sin(ry);
  return ([x, y, z]) => {
    if (rxDeg) { const y1 = y * cx - z * sx, z1 = y * sx + z * cx; y = y1; z = z1; }
    if (rzDeg) { const x1 = x * cz - y * sz, y1 = x * sz + y * cz; x = x1; y = y1; }
    return [origin[0] + x * cy + z * sy, origin[1] + y, origin[2] - x * sy + z * cy];
  };
}

// Tilted solid box via k.profile in XY plane, avoiding kit.mjs box rotX/rotZ pivot swing
function tiltedBox(k, cx, cy, cz, w, h, d, tiltZ, yaw, mat, o = {}) {
  const rad = tiltZ * DEG, cs = Math.cos(rad), sn = Math.sin(rad);
  const hw = w / 2, hh = h / 2;
  const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [x * cs - y * sn, cy + x * sn + y * cs]);
  return k.profile([cx, 0, cz], pts, Math.max(d, 0.022), mat, { rotY: yaw, ...O, ...o });
}

function drawCan(k, x, y, z, r, h, yaw, mat, lod = 0) {
  const xf = mkXform([x, y + r, z], 0, yaw, 90);
  k.limb(xf([0, -h / 2, 0]), xf([0, h / 2, 0]), Math.max(r, 0.014), mat, { seg: 7, caps: true, lod, ...O });
}

function drawBottle(k, x, y, z, yaw, mat, lod = 0) {
  const xf = mkXform([x, y + 0.036, z], 0, yaw, 88);
  k.limb(xf([0, -0.10, 0]), xf([0, 0.04, 0]), 0.036, mat, { seg: 7, caps: true, lod, ...O });
  k.limb(xf([0, 0.04, 0]), xf([0, 0.11, 0]), 0.028, mat, { rEnd: 0.014, seg: 7, caps: true, lod, ...O });
}

function drawBag(k, x, y, z, r, squash, mat, yaw, lod = 1) {
  const sy = squash[1];
  const cy = y + r * sy;
  k.ball([x, cy, z], r, mat, { lod, squash, rotY: yaw, detail: lod === 1 && k.lod === 0 ? 1 : 0, ...O });
  const ny = cy + r * sy * 0.72;
  k.cyl([x, ny, z], 0.032, 0.055, mat, { lod: 0, rTop: 0.018, seg: 7, ...O });
  k.frustum([x, ny + 0.05, z], [0.045, 0.05, 0.045], [0.095, 0.085], mat, { lod: 0, rotY: yaw + 25, ...O });
}

function drawCrateFragment(k, x, y, z, yaw, mat, lod = 1) {
  const s = [0.44, 0.24, 0.34], rad = yaw * DEG, cs = Math.cos(rad), sn = Math.sin(rad);
  k.box([x, y, z], [s[0], 0.024, s[2]], mat, { lod, rotY: yaw, ...O });
  // Butt-jointed walls separated in height & shortened so corner never overlaps coplanarly
  k.box([x - cs * 0.19, y + 0.026, z + sn * 0.19], [0.026, 0.20, s[2] - 0.06], mat, { lod, rotY: yaw, ...O });
  k.box([x - sn * 0.15, y + 0.040, z - cs * 0.15], [s[0] - 0.07, 0.18, 0.026], mat, { lod: 0, rotY: yaw, ...O });
  tiltedBox(k, x + 0.16, y + 0.06, z + 0.12, 0.36, 0.024, 0.065, 16, yaw + 28, mat, { lod: 0 });
}

// =============================================================================
// 1. CART_TIPPED — Real tubular wireframe shopping trolley (NO box stand-in!)
// =============================================================================
function drawCart(k, origin, rx, ry, rz, opts) {
  const { gripMat, frameMat = 'metal', wheelMat = 'tire', simplified = false, crumpledWheel = false, bentBasket = false } = opts;
  const xfRaw = mkXform(origin, rx, ry, rz);

  const probePts = [
    [-0.26, 0.00, -0.36], [0.26, 0.00, -0.36], [-0.20, 0.00, 0.38], [0.20, 0.00, 0.38],
    [-0.27, 0.96, -0.44], [0.27, 0.96, -0.44], [-0.22, 0.84, 0.46], [0.22, 0.84, 0.46],
    [-0.25, 0.44, -0.36], [0.25, 0.44, -0.36], [-0.19, 0.48, 0.40], [0.19, 0.48, 0.40],
  ];
  let minY = Infinity;
  for (const pt of probePts) minY = Math.min(minY, xfRaw(pt)[1]);
  const dy = 0.024 - minY;
  const xf = (pt) => { const q = xfRaw(pt); return [q[0], q[1] + dy, q[2]]; };

  const near = k.lod === 0;
  const railSeg = near && !simplified ? 6 : 4;
  const meshSeg = 4;
  const bar = (a, b, r, lod = 1, mat = frameMat, seg = railSeg) =>
    k.limb(xf(a), xf(b), r, mat, { lod, seg, caps: false, ...O });

  // Lower chassis rails
  const fl = [-0.20, 0.14, 0.38], fr = [0.20, 0.14, 0.38];
  const rl = [-0.26, 0.14, -0.36], rr = [0.26, 0.14, -0.36];
  bar(rl, fl, 0.016, 1);
  bar(rr, fr, 0.016, 1);
  bar(fl, fr, 0.016, simplified ? 0 : 1);
  bar(rl, rr, 0.015, 0);
  if (!simplified) {
    for (const tx of [-0.11, 0.0, 0.11]) bar([tx, 0.14, -0.34], [tx * 0.85, 0.14, 0.36], 0.010, 0, frameMat, meshSeg);
  }

  // 4 caster wheels + forks
  const wheels = [
    { p: [-0.26, 0.06, -0.34], top: rl, crumple: false },
    { p: [0.26, 0.06, -0.34], top: rr, crumple: false },
    { p: [-0.20, 0.06, 0.36], top: fl, crumple: crumpledWheel },
    { p: [0.20, 0.06, 0.36], top: fr, crumple: false },
  ];
  for (const w of wheels) {
    const wLod = simplified ? 0 : 1;
    const ax = w.crumple ? [0.022, -0.015, 0.012] : [0.018, 0, 0];
    const pA = [w.p[0] - ax[0], w.p[1] - ax[1], w.p[2] - ax[2]];
    const pB = [w.p[0] + ax[0], w.p[1] + ax[1], w.p[2] + ax[2]];
    const wSeg = near ? (simplified ? 6 : 10) : 6;
    k.limb(xf(pA), xf(pB), 0.058, wheelMat, { lod: wLod, seg: wSeg, caps: near && !simplified, ...O });
    bar([w.p[0], w.p[1] + 0.02, w.p[2]], w.top, 0.012, 0, 'metal_dark', simplified ? 4 : 5);
    if (!simplified) {
      k.limb(xf([w.p[0] - ax[0] * 1.25, w.p[1], w.p[2]]), xf([w.p[0] + ax[0] * 1.25, w.p[1], w.p[2]]), 0.016, 'chrome', { lod: 0, seg: 6, caps: true, ...O });
    }
  }

  // Rear angled push uprights + handle + grip
  const ulTop = [-0.27, 0.96, -0.44], urTop = [0.27, 0.96, -0.44];
  bar(rl, ulTop, 0.016, 1);
  bar(rr, urTop, 0.016, 1);
  bar(ulTop, urTop, 0.016, simplified ? 0 : 1);
  k.limb(xf([-0.22, 0.96, -0.44]), xf([0.22, 0.96, -0.44]), 0.024, gripMat, { lod: 1, seg: near && !simplified ? 8 : 6, caps: !simplified, ...O });

  // Basket geometry (optionally bent)
  const bSkew = bentBasket ? 0.09 : 0;
  const bBL = [-0.25, 0.44, -0.36], bBR = [0.25, 0.44, -0.36];
  const bFL = [-0.19, 0.48, 0.40], bFR = [0.19, 0.48 + bSkew * 0.4, 0.40];
  const tBL = [-0.27, 0.86, -0.38], tBR = [0.27, 0.86, -0.38];
  const tFL = [-0.22, 0.82 - bSkew * 0.5, 0.46], tFR = [0.22, 0.82 + bSkew, 0.46];

  const bLod = simplified ? 0 : 1;
  bar(bBL, bFL, 0.013, bLod); bar(bBR, bFR, 0.013, bLod);
  bar(bBL, bBR, 0.013, bLod); bar(bFL, bFR, 0.013, bLod);
  bar(tBL, tFL, 0.015, 1); bar(tBR, tFR, 0.015, 1);
  bar(tBL, tBR, 0.015, simplified ? 0 : 1); bar(tFL, tFR, 0.015, 1);

  bar(bFL, tFL, 0.013, simplified ? 0 : 1); bar(bFR, tFR, 0.013, simplified ? 0 : 1);
  bar(bBL, tBL, 0.012, 0); bar(bBR, tBR, 0.012, 0);
  if (!simplified) {
    bar([-0.22, 0.14, 0.02], [-0.22, 0.46, 0.02], 0.013, 0);
    bar([0.22, 0.14, 0.02], [0.22, 0.46, 0.02], 0.013, 0);
  }

  // Wireframe mesh bars (LOD0 only, airier spacing so ink outlines read clearly)
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const yTs = simplified ? [0.5] : [0.35, 0.68];
  for (const ty of yTs) {
    bar(lerp3(bBL, tBL, ty), lerp3(bFL, tFL, ty), 0.010, 0, frameMat, meshSeg);
    bar(lerp3(bBR, tBR, ty), lerp3(bFR, tFR, ty), 0.010, 0, frameMat, meshSeg);
    bar(lerp3(bFL, tFL, ty), lerp3(bFR, tFR, ty), 0.010, 0, frameMat, meshSeg);
    bar(lerp3(bBL, tBL, ty), lerp3(bBR, tBR, ty), 0.010, 0, frameMat, meshSeg);
  }
  const sideTs = simplified ? [0.33, 0.67] : [0.25, 0.50, 0.75];
  for (const tz of sideTs) {
    bar(lerp3(bBL, bFL, tz), lerp3(tBL, tFL, tz), 0.010, 0, frameMat, meshSeg);
    bar(lerp3(bBR, bFR, tz), lerp3(tBR, tFR, tz), 0.010, 0, frameMat, meshSeg);
  }
  const endTs = simplified ? [0.5] : [0.33, 0.67];
  for (const tx of endTs) {
    bar(lerp3(bFL, bFR, tx), lerp3(tFL, tFR, tx), 0.010, 0, frameMat, meshSeg);
    if (!simplified) bar(lerp3(bBL, bBR, tx), lerp3(tBL, tBR, tx), 0.010, 0, frameMat, meshSeg);
  }
  if (!simplified) {
    for (const tx of [0.28, 0.5, 0.72]) bar(lerp3(bBL, bBR, tx), lerp3(bFL, bFR, tx), 0.010, 0, frameMat, meshSeg);
    for (const tz of [0.33, 0.67]) bar(lerp3(bBL, bFL, tz), lerp3(bBR, bFR, tz), 0.010, 0, frameMat, meshSeg);
    for (const tx of [0.25, 0.75]) bar(lerp3([-0.23, 0.60, -0.18], [0.23, 0.60, -0.18], tx), lerp3([-0.24, 0.84, -0.24], [0.24, 0.84, -0.24], tx), 0.010, 0, frameMat, meshSeg);
    bar([-0.23, 0.60, -0.18], [0.23, 0.60, -0.18], 0.011, 0, gripMat, meshSeg);
    bar([-0.24, 0.84, -0.24], [0.24, 0.84, -0.24], 0.011, 0, gripMat, meshSeg);
    bar([-0.22, 0.60, -0.18], [-0.24, 0.60, -0.35], 0.010, 0, frameMat, meshSeg);
    bar([0.22, 0.60, -0.18], [0.24, 0.60, -0.35], 0.010, 0, frameMat, meshSeg);
  }
}

function buildCartTipped(k, variant) {
  const gripMat = k.pick(['plastic_red', 'plastic_blue', 'plastic_orange', 'plastic_green'], 'cartGrip');
  const frameMat = k.pick(['metal', 'chrome', 'metal', 'chrome'], 'cartMetal');
  const yaw = (k.rng() - 0.5) * 90;
  const spillCol1 = k.pick(['cardboard', 'plastic_white', 'tan', 'accent']);
  const spillCol2 = k.pick(['plastic_green', 'plastic_blue', 'plastic_red', 'plastic_yellow']);

  if (variant === 'a') {
    const sideSign = k.chance(0.5) ? 1 : -1;
    drawCart(k, [-0.08, 0, -0.05], (k.rng() - 0.5) * 14, yaw, sideSign * (82 + k.rng() * 7), { gripMat, frameMat });
    k.box([0.48, 0, 0.25], [0.24, 0.14, 0.18], spillCol1, { lod: 1, rotY: yaw + 24, ...O });
    tiltedBox(k, 0.34, 0.12, -0.22, 0.22, 0.12, 0.16, 18, yaw - 35, spillCol2, { lod: 1 });
    k.box([0.66, 0, -0.08], [0.18, 0.10, 0.14], 'paper', { lod: 0, rotY: yaw + 62, ...O });
    k.box([-0.42, 0, 0.44], [0.20, 0.08, 0.16], 'cardboard', { lod: 0, rotY: yaw - 18, ...O });
    for (let i = 0; i < 4; i++) {
      const a = yaw * DEG + i * 0.85, r = 0.48 + (i % 2) * 0.24;
      drawCan(k, Math.cos(a) * r + 0.15, 0, Math.sin(a) * r + 0.15, 0.036, 0.11, i * 52, i % 2 ? 'plastic_red' : 'metal', 0);
    }
    drawBottle(k, 0.55, 0, 0.46, yaw + 40, 'glass_bottle', 0);
    drawBottle(k, 0.22, 0, 0.58, yaw - 25, 'plastic_blue', 0);
    k.ball([0.15, 0.08, -0.45], 0.11, 'plastic_white', { lod: 0, squash: [1.3, 0.7, 1.0], ...O });
    return;
  }

  if (variant === 'b') {
    drawCart(k, [0, 0, 0], (k.rng() - 0.5) * 14 + 12, yaw, 162 + (k.rng() - 0.5) * 10, { gripMat, frameMat, bentBasket: true });
    k.box([0.52, 0, 0.32], [0.28, 0.11, 0.22], 'cardboard', { lod: 1, rotY: yaw + 18, ...O });
    tiltedBox(k, -0.52, 0.08, -0.26, 0.22, 0.09, 0.18, -14, yaw + 55, spillCol2, { lod: 1 });
    drawCan(k, 0.36, 0, -0.42, 0.038, 0.11, 15, 'metal', 0);
    drawCan(k, -0.44, 0, 0.38, 0.038, 0.11, 75, 'plastic_yellow', 0);
    drawBottle(k, 0.64, 0, -0.14, yaw + 70, 'glass_clear', 0);
    drawBottle(k, -0.25, 0, 0.56, yaw - 40, 'glass_bottle', 0);
    return;
  }

  if (variant === 'c') {
    drawCart(k, [-0.08, 0, 0], (k.rng() - 0.5) * 12, yaw, 16 + k.rng() * 10, { gripMat, frameMat, crumpledWheel: true });
    tiltedBox(k, -0.32, 0.09, 0.08, 0.32, 0.14, 0.18, 12, yaw + 12, 'concrete', { lod: 1 });
    tiltedBox(k, 0.04, 0.64, 0.02, 0.32, 0.20, 0.28, 18, yaw + 8, 'plastic_green', { lod: 1 });
    k.ball([0.08, 0.80, -0.08], 0.18, 'olive', { lod: 1, squash: [1.1, 0.85, 1.2], ...O });
    tiltedBox(k, 0.14, 0.72, 0.24, 0.24, 0.14, 0.20, 24, yaw - 22, 'cardboard', { lod: 0 });
    drawBottle(k, 0.46, 0, 0.34, yaw + 30, 'plastic_blue', 0);
    drawCan(k, 0.42, 0, -0.28, 0.036, 0.11, 45, 'plastic_red', 0);
    return;
  }

  // Variant 'd': Two tangled/nested tipped carts (first simplified slightly + second reduced) + crate
  drawCart(k, [-0.28, 0, -0.10], 6, yaw, 84, { gripMat, frameMat });
  drawCart(k, [0.24, 0, 0.14], -12, yaw + 34, -82, { gripMat: k.pick(['plastic_red', 'plastic_blue']), frameMat, simplified: true, bentBasket: true });
  drawCrateFragment(k, 0.58, 0, -0.42, yaw - 38, 'wood', 0);
  drawCan(k, -0.58, 0, 0.48, 0.038, 0.11, 20, 'metal', 0);
  drawBottle(k, 0.42, 0, 0.56, yaw + 15, 'glass_bottle', 0);
}

// =============================================================================
// 2. TRASH_PILE — 4 distinct compositions
// =============================================================================
function buildTrashPile(k, variant) {
  const binCol = k.pick(['plastic_green', 'metal_dark', 'plastic_blue', 'steel_green'], 'binColor');
  const yaw = k.rng() * 360;
  const rx = [];
  for (let i = 0; i < 16; i++) rx.push(k.rng());

  if (variant === 'a') {
    const bx = -0.34, bz = -0.12, by = 0.02;
    const bXf = mkXform([bx, by + 0.26, bz], 0, yaw + 18, 84);
    k.profile([bx, 0, bz], [[-0.24, 0.02], [0.24, 0.02], [0.28, 0.88], [-0.28, 0.88]], 0.46, binCol, { lod: 1, rotY: yaw + 18, rotZ: 84, ...O });
    tiltedBox(k, bx + Math.cos((yaw + 18) * DEG) * 0.46, 0.22, bz - Math.sin((yaw + 18) * DEG) * 0.46, 0.52, 0.04, 0.48, -58, yaw + 18, binCol, { lod: 1 });
    k.limb(bXf([-0.28, 0.08, -0.22]), bXf([0.28, 0.08, -0.22]), 0.016, 'metal_dark', { lod: 0, seg: 6, ...O });
    k.limb(bXf([-0.29, 0.08, -0.22]), bXf([-0.24, 0.08, -0.22]), 0.095, 'tire', { lod: 1, seg: 8, caps: true, ...O });
    k.limb(bXf([0.24, 0.08, -0.22]), bXf([0.29, 0.08, -0.22]), 0.095, 'tire', { lod: 1, seg: 8, caps: true, ...O });
    k.limb(bXf([-0.22, 0.86, -0.28]), bXf([0.22, 0.86, -0.28]), 0.016, 'metal', { lod: 0, seg: 6, ...O });
    k.limb(bXf([-0.22, 0.86, -0.22]), bXf([-0.22, 0.86, -0.28]), 0.014, 'metal', { lod: 0, seg: 5, ...O });
    k.limb(bXf([0.22, 0.86, -0.22]), bXf([0.22, 0.86, -0.28]), 0.014, 'metal', { lod: 0, seg: 5, ...O });

    drawBag(k, 0.24, 0, 0.18, 0.26, [1.15, 0.68, 1.05], 'plastic_black', yaw + 10, 1);
    drawBag(k, 0.52, 0, -0.18, 0.23, [1.08, 0.72, 1.12], 'gun_black', yaw + 70, 1);
    drawBag(k, 0.08, 0, -0.44, 0.21, [1.1, 0.65, 1.0], 'plastic_black', yaw + 140, 0);
    k.ball([0.38, 0.08, 0.44], 0.12, 'cardboard', { lod: 0, squash: [1.3, 0.6, 1.1], ...O });

    for (let i = 0; i < 4; i++) {
      drawCan(k, -0.68 + i * 0.44, 0, 0.48 - (i % 2) * 0.16, 0.036, 0.11, i * 45, i % 2 ? 'plastic_red' : 'metal', 0);
    }
    drawBottle(k, 0.42, 0, 0.54, 48, 'glass_bottle', 0);
    drawBottle(k, -0.35, 0, -0.56, -20, 'plastic_blue', 0);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + rx[i] * 0.4, rad = 0.55 + (i % 2) * 0.28;
      k.wedge([Math.cos(ang) * rad, 0.035 + (i % 4) * 0.014, Math.sin(ang) * rad], [0.18, 0.024, 0.24], i % 2 ? 'paper' : 'cardboard', { lod: 0, rotY: rx[i + 6] * 360, rotX: 4 + i * 2, rotZ: ((i % 3) - 1) * 3, ...O });
    }
    return;
  }

  if (variant === 'b') {
    for (let i = 0; i < 3; i++) {
      const lz = -0.34 + i * 0.34;
      k.box([Math.sin(yaw * DEG) * lz, 0, Math.cos(yaw * DEG) * lz], [0.96, 0.055, 0.075], 'wood_stock', { lod: i < 2 ? 1 : 0, rotY: yaw, ...O });
    }
    for (let i = 0; i < 5; i++) {
      const lx = -0.38 + i * 0.19;
      const dx = Math.cos(yaw * DEG) * lx, dz = -Math.sin(yaw * DEG) * lx;
      const snap = i === 3 ? 12 : (i === 4 ? -18 : 0);
      tiltedBox(k, dx, 0.07 + (i === 3 ? 0.04 : 0), dz, 0.13, 0.024, 0.88, snap, yaw + (i === 4 ? 14 : 0), i % 2 ? 'wood' : 'wood_light', { lod: i < 3 ? 1 : 0 });
    }
    for (const [bx, bz, bw, bd, ry] of [[0.46, 0.18, 0.42, 0.34, 24], [-0.46, 0.32, 0.36, 0.30, -32]]) {
      k.box([bx, 0, bz], [bw, 0.16, bd], 'cardboard', { lod: 1, rotY: ry, ...O });
      tiltedBox(k, bx, 0.19, bz + bd * 0.42, bw * 0.92, 0.022, bd * 0.45, 32, ry, 'cardboard', { lod: 0 });
      tiltedBox(k, bx, 0.19, bz - bd * 0.42, bw * 0.92, 0.022, bd * 0.45, -45, ry + 180, 'cardboard', { lod: 0 });
      tiltedBox(k, bx + bw * 0.42, 0.19, bz, bd * 0.45, 0.022, bd * 0.86, 26, ry, 'cardboard', { lod: 0 });
    }
    drawBag(k, -0.14, 0.08, -0.18, 0.25, [1.2, 0.65, 1.05], 'plastic_black', yaw + 35, 1);
    drawBag(k, 0.18, 0.07, -0.46, 0.20, [1.1, 0.7, 1.0], 'gun_black', yaw - 20, 0);
    k.ball([0.08, 0.10, 0.36], 0.13, 'plastic_green', { lod: 0, squash: [1.3, 0.65, 1.1], ...O });
    for (let i = 0; i < 5; i++) {
      drawCan(k, -0.35 + i * 0.22, 0, 0.64 - (i % 2) * 0.16, 0.036, 0.11, i * 44, i % 2 ? 'plastic_red' : 'metal', 0);
    }
    drawBottle(k, 0.68, 0, -0.24, 62, 'glass_bottle', 0);
    drawBottle(k, -0.66, 0, -0.34, -30, 'plastic_blue', 0);
    for (let i = 0; i < 8; i++) {
      k.wedge([-0.55 + i * 0.17, 0.032 + (i % 4) * 0.014, 0.56 + (i % 2) * 0.20], [0.18, 0.022, 0.22], i % 2 ? 'paper' : 'sign', { lod: 0, rotY: rx[i] * 360, rotX: 5 + i * 2, rotZ: ((i % 3) - 1) * 3, ...O });
    }
    return;
  }

  if (variant === 'c') {
    const bXf = mkXform([-0.22, 0.28, -0.05], 0, yaw + 22, 86);
    const nSlats = 10;
    for (let i = 0; i < nSlats; i++) {
      const a = (i / nSlats) * Math.PI * 2;
      const sx = 0.23 * Math.cos(a), sz = 0.23 * Math.sin(a);
      k.limb(bXf([sx, -0.34, sz]), bXf([sx, 0.34, sz]), 0.013, binCol, { lod: i % 2 === 0 ? 1 : 0, seg: 5, caps: false, ...O });
    }
    for (const hy of [-0.34, 0.0, 0.34]) {
      const hLod = hy === 0 ? 0 : 1;
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
        k.limb(bXf([0.24 * Math.cos(a0), hy, 0.24 * Math.sin(a0)]), bXf([0.24 * Math.cos(a1), hy, 0.24 * Math.sin(a1)]), 0.016, 'metal_dark', { lod: hLod, seg: 5, caps: false, ...O });
      }
    }
    k.ball(bXf([0, 0.18, 0]), 0.20, 'plastic_black', { lod: 1, detail: k.lod === 0 ? 1 : 0, squash: [1.0, 1.4, 1.0], ...O });
    drawBag(k, 0.32, 0, 0.12, 0.20, [1.2, 0.68, 1.0], 'plastic_black', yaw, 1);

    for (let i = 0; i < 4; i++) {
      const ang = (yaw + 22 - 35 + i * 24) * DEG, dist = 0.45 + i * 0.15;
      const cx = Math.cos(ang) * dist + 0.12, cz = -Math.sin(ang) * dist;
      k.cyl([cx, 0.025, cz], 0.032, 0.12, 'plastic_white', { lod: 0, rTop: 0.044, seg: 7, rotZ: 82, rotY: i * 48, ...O });
    }
    for (let i = 0; i < 8; i++) {
      const ang = (yaw + (i - 3.5) * 18) * DEG, dist = 0.38 + (i % 3) * 0.22;
      k.wedge([Math.cos(ang) * dist + 0.18, 0.032 + (i % 4) * 0.014, -Math.sin(ang) * dist], [0.16, 0.022, 0.20], i % 3 === 0 ? 'plastic_yellow' : (i % 2 ? 'paper' : 'plastic_red'), { lod: 0, rotY: rx[i] * 360, rotX: 6 + i * 2, rotZ: ((i % 3) - 1) * 3, ...O });
    }
    drawCan(k, 0.56, 0, -0.34, 0.036, 0.11, 20, 'metal', 0);
    drawBottle(k, 0.26, 0, 0.58, -15, 'glass_clear', 0);
    return;
  }

  // Variant 'd': Clustered black/green/blue sacks beside wooden crate fragments & stray traffic cone
  const sackSpecs = [
    [-0.24, 0, -0.10, 0.27, [1.12, 0.72, 1.05], 'plastic_black', 1],
    [0.20, 0, 0.06, 0.25, [1.08, 0.68, 1.15], 'plastic_green', 1],
    [-0.02, 0.22, -0.02, 0.22, [1.10, 0.70, 1.05], 'plastic_blue', 1],
    [-0.46, 0, 0.24, 0.21, [1.15, 0.66, 1.00], 'gun_black', 0],
    [0.34, 0, -0.32, 0.22, [1.05, 0.68, 1.12], 'plastic_black', 0],
  ];
  for (let i = 0; i < sackSpecs.length; i++) {
    const [sx, sy, sz, sr, sq, sm, sl] = sackSpecs[i];
    drawBag(k, sx, sy, sz, sr, sq, sm, yaw + i * 47, sl);
  }
  drawCrateFragment(k, 0.58, 0, 0.34, yaw + 25, 'wood', 1);
  const cXf = mkXform([-0.56, 0.11, -0.38], 0, yaw - 35, 84);
  tiltedBox(k, -0.58, 0.14, -0.38, 0.28, 0.035, 0.28, 84, yaw - 35, 'plastic_orange', { lod: 1 });
  k.limb(cXf([0, 0, 0]), cXf([0, 0.50, 0]), 0.11, 'plastic_orange', { rEnd: 0.028, lod: 1, seg: 8, caps: true, ...O });
  k.limb(cXf([0, 0.22, 0]), cXf([0, 0.35, 0]), 0.075, 'plastic_white', { rEnd: 0.054, lod: 0, seg: 8, caps: false, ...O });
  drawBottle(k, 0.15, 0, 0.58, 42, 'glass_bottle', 0);
  drawCan(k, -0.22, 0, 0.56, 0.036, 0.11, 88, 'metal', 0);
  drawCan(k, 0.44, 0, 0.62, 0.036, 0.11, 140, 'plastic_red', 0);
  for (let i = 0; i < 6; i++) {
    k.wedge([-0.3 + i * 0.16, 0.032 + (i % 3) * 0.014, 0.68], [0.16, 0.022, 0.20], i % 2 ? 'paper' : 'cardboard', { lod: 0, rotY: rx[i] * 360, rotX: 4 + i * 2.5, rotZ: ((i % 3) - 1) * 3, ...O });
  }
}

// =============================================================================
// 3. RUBBLE_MOUND — 4 compositions + 10-tri LOD2 massing mound
// =============================================================================
function buildRubbleMound(k, variant) {
  const yaw = k.rng() * 360;
  const rVals = [];
  for (let i = 0; i < 42; i++) rVals.push(k.rng());
  const wallCol = k.pick(['wall_a', 'wall_b', 'stone', 'concrete'], 'rubbleWall');
  const brickCol = k.pick(['chimney', 'wall_c', 'concrete', 'stone']);

  // LOD2 massing mound (10 triangles <= 16, drawn identically at LOD0/1/2)
  k.frustum([0, 0, 0], [1.95, 0.36, 1.55], [0.85, 0.65], 'concrete', { lod: 2, rotY: yaw, ...O });

  if (variant === 'a') {
    tiltedBox(k, -0.24, 0.36, -0.12, 0.92, 0.22, 0.68, 16, yaw + 12, wallCol, { lod: 1 });
    tiltedBox(k, 0.28, 0.32, 0.16, 0.72, 0.18, 0.54, -22, yaw - 24, 'wall_c', { lod: 1 });
    tiltedBox(k, -0.10, 0.54, -0.22, 0.62, 0.44, 0.22, 12, yaw + 8, wallCol, { lod: 1 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rVals[i] * 0.4, rad = 0.24 + (i % 3) * 0.34;
      const sx = 0.18 + rVals[i + 16] * 0.18, sy = 0.09 + rVals[i + 24] * 0.10, sz = 0.14 + rVals[i] * 0.14;
      const y = (rad < 0.48 ? 0.40 : 0.09) + (i % 4) * 0.035;
      const mat = i % 3 === 0 ? brickCol : (i % 2 ? 'concrete' : 'stone');
      const tilt = ((i % 5) - 2) * 13 + (rVals[i] - 0.5) * 6;
      tiltedBox(k, Math.cos(a) * rad, y, Math.sin(a) * rad, sx, sy, sz, tilt, yaw + 35 + i * 23, mat, { lod: i < 4 ? 1 : 0 });
    }
    for (let i = 0; i < 4; i++) {
      const rx = -0.35 + i * 0.22, rz = -0.18 + (i % 2) * 0.26;
      const mid = [rx + (rVals[i] - 0.5) * 0.25, 0.72 + rVals[i + 4] * 0.24, rz + 0.16];
      const tip = [mid[0] + 0.16, mid[1] - 0.10, mid[2] + 0.12];
      const mat = i % 2 ? 'rust' : 'metal_dark';
      k.limb([rx, 0.28, rz], mid, 0.015, mat, { lod: 0, seg: 5, ...O });
      k.limb(mid, tip, 0.014, mat, { lod: 0, seg: 5, ...O });
    }
  } else if (variant === 'b') {
    tiltedBox(k, -0.30, 0.24, -0.10, 0.96, 0.12, 0.74, 24, yaw + 15, 'asphalt', { lod: 1 });
    tiltedBox(k, 0.34, 0.22, 0.18, 0.84, 0.12, 0.66, -28, yaw - 18, 'asphalt', { lod: 1 });
    tiltedBox(k, 0.04, 0.40, -0.28, 0.82, 0.14, 0.22, 14, yaw + 48, 'sidewalk', { lod: 1 });
    for (let i = 0; i < 4; i++) {
      const jx = -0.38 + i * 0.26, jz = 0.22 - (i % 2) * 0.42;
      tiltedBox(k, jx, 0.34 + (i % 2) * 0.10, jz, 0.92, 0.09, 0.08, 18 - i * 11, yaw + i * 32, i % 2 ? 'wood' : 'wood_stock', { lod: i < 2 ? 1 : 0 });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2, rad = 0.36 + (i % 3) * 0.30;
      tiltedBox(k, Math.cos(a) * rad, 0.12 + (i % 2) * 0.18, Math.sin(a) * rad, 0.26, 0.14, 0.16, (rVals[i] - 0.5) * 38, rVals[i + 8] * 360, i % 3 === 0 ? 'asphalt' : 'concrete', { lod: i < 3 ? 1 : 0 });
    }
  } else if (variant === 'c') {
    const moldPts = [[-0.45, 0], [0.45, 0], [0.45, 0.14], [0.32, 0.22], [0.36, 0.34], [-0.36, 0.34], [-0.45, 0.14]];
    k.profile([-0.24, 0.36, -0.10], moldPts, 0.44, 'trim', { lod: 1, rotY: yaw + 18, rotZ: 18, ...O });
    k.profile([0.36, 0.22, 0.24], moldPts.map(([x, y]) => [x * 0.72, y * 0.78]), 0.36, wallCol, { lod: 1, rotY: yaw - 42, rotZ: -24, ...O });
    const pXf = mkXform([0.12, 0.42, -0.18], 12, yaw + 35, 22);
    k.limb(pXf([-0.55, 0, 0]), pXf([0.28, 0, 0]), 0.055, 'metal_dark', { lod: 1, seg: 8, caps: true, ...O });
    k.limb(pXf([0.28, 0, 0]), pXf([0.48, 0.22, 0.12]), 0.055, 'metal_dark', { lod: 0, seg: 8, caps: true, ...O });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, rad = 0.32 + (i % 3) * 0.26;
      tiltedBox(k, Math.cos(a) * rad, 0.12 + (i % 2) * 0.14, Math.sin(a) * rad, 0.22, 0.10, 0.16, (rVals[i] - 0.5) * 40, rVals[i + 5] * 360, i % 2 ? 'stone' : 'wall_a', { lod: i < 3 ? 1 : 0 });
    }
  } else {
    tiltedBox(k, -0.28, 0.34, -0.14, 0.78, 0.24, 0.64, 18, yaw, 'concrete', { lod: 1 });
    tiltedBox(k, 0.32, 0.32, 0.18, 0.74, 0.22, 0.58, -20, yaw + 45, 'stone', { lod: 1 });
    const bYaw = yaw + 22;
    tiltedBox(k, 0.08, 0.62, 0.04, 1.35, 0.14, 0.032, 32, bYaw, 'rust', { lod: 1 });
    tiltedBox(k, 0.05, 0.70, 0.04, 1.35, 0.028, 0.14, 32, bYaw, 'metal_dark', { lod: 1 });
    tiltedBox(k, 0.11, 0.54, 0.04, 1.35, 0.028, 0.14, 32, bYaw, 'metal_dark', { lod: 0 });
    const cXf = mkXform([-0.24, 0.44, 0.16], 15, yaw - 35, -26);
    for (const [rx, ry] of [[-0.08, -0.08], [0.08, -0.08], [0.08, 0.08], [-0.08, 0.08]]) {
      k.limb(cXf([rx, ry, -0.35]), cXf([rx, ry, 0.45]), 0.014, 'rust', { lod: 0, seg: 5, ...O });
    }
    for (const tz of [0.05, 0.26]) {
      k.limb(cXf([-0.08, -0.08, tz]), cXf([0.08, -0.08, tz]), 0.012, 'metal_dark', { lod: 0, seg: 4, ...O });
      k.limb(cXf([0.08, -0.08, tz]), cXf([0.08, 0.08, tz]), 0.012, 'metal_dark', { lod: 0, seg: 4, ...O });
      k.limb(cXf([0.08, 0.08, tz]), cXf([-0.08, 0.08, tz]), 0.012, 'metal_dark', { lod: 0, seg: 4, ...O });
      k.limb(cXf([-0.08, 0.08, tz]), cXf([-0.08, -0.08, tz]), 0.012, 'metal_dark', { lod: 0, seg: 4, ...O });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rad = 0.42 + (i % 2) * 0.34;
      tiltedBox(k, Math.cos(a) * rad, 0.16 + (i % 2) * 0.12, Math.sin(a) * rad, 0.24, 0.12, 0.18, (rVals[i] - 0.5) * 34, rVals[i + 4] * 360, i % 2 ? 'concrete' : 'wall_c', { lod: 0 });
    }
  }

  // Gravel & rubble boulder scatter around skirt & crest (LOD0 only)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + rVals[i] * 0.45, rad = 0.38 + rVals[(i + 15) % 42] * 0.88;
    const gr = 0.068 + rVals[(i + 9) % 42] * 0.068;
    k.ball([Math.cos(a) * rad, gr * 0.55 + (rad < 0.65 ? 0.18 : 0), Math.sin(a) * rad], gr, i % 3 === 0 ? brickCol : (i % 2 ? 'concrete' : 'stone'), { lod: 0, squash: [1.3, 0.65, 1.1], ...O });
  }
}

// =============================================================================
// 4. LUGGAGE_SPILL — 4 distinct compositions
// =============================================================================
function buildLuggageSpill(k, variant) {
  const col1 = k.pick(['fabric', 'plastic_red', 'leather', 'plastic_blue'], 'luggageMain');
  const col2 = k.pick(['olive', 'tan', 'leather', 'fabric'], 'luggagePack');
  const yaw = k.rng() * 360;

  if (variant === 'a') {
    const sx = -0.22, sz = 0.04, sy = 0.04;
    k.box([sx, sy, sz], [0.68, 0.14, 0.46], col1, { lod: 1, rotY: yaw, ...O });
    k.box([sx, sy + 0.142, sz], [0.62, 0.025, 0.40], 'paper', { lod: 0, rotY: yaw, ...O });
    const lOff = 0.24;
    const lx = sx - Math.sin(yaw * DEG) * lOff, lz = sz - Math.cos(yaw * DEG) * lOff;
    tiltedBox(k, lx, sy + 0.28, lz, 0.68, 0.10, 0.46, 0, yaw, col1, { lod: 1, rotX: -62 });
    const hXf = mkXform([sx, sy + 0.07, sz], 0, yaw, 0);
    for (const hx of [-0.11, 0.11]) {
      k.limb(hXf([hx, 0, -0.23]), hXf([hx, 0, -0.58]), 0.013, 'chrome', { lod: 0, seg: 6, ...O });
    }
    k.limb(hXf([-0.12, 0, -0.58]), hXf([0.12, 0, -0.58]), 0.018, 'gun_black', { lod: 0, seg: 6, caps: true, ...O });
    for (const [wx, wz] of [[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]]) {
      k.limb(hXf([wx - 0.016, -0.05, wz]), hXf([wx + 0.016, -0.05, wz]), 0.026, 'tire', { lod: 0, seg: 7, caps: true, ...O });
    }
    // Spilled folded garments (detail 1 at LOD0) + toiletry bag + shoes + papers
    k.ball([0.36, 0.09, 0.28], 0.16, 'fabric', { lod: 1, detail: k.lod === 0 ? 1 : 0, squash: [1.35, 0.52, 0.95], rotY: yaw + 30, ...O });
    k.ball([0.18, 0.07, 0.46], 0.13, 'plastic_white', { lod: 0, detail: 1, squash: [1.4, 0.45, 1.0], rotY: yaw - 15, ...O });
    k.ball([-0.14, 0.22, 0.08], 0.12, 'awning', { lod: 0, detail: 1, squash: [1.3, 0.5, 0.9], rotY: yaw + 45, ...O });
    k.ball([0.52, 0.08, -0.34], 0.11, 'olive', { lod: 0, detail: 1, squash: [1.2, 0.5, 1.0], ...O });
    k.ball([-0.48, 0.08, 0.48], 0.12, 'tan', { lod: 1, detail: k.lod === 0 ? 1 : 0, squash: [1.3, 0.55, 0.95], ...O });
    k.box([0.52, 0, -0.16], [0.24, 0.10, 0.16], 'tan', { lod: 1, rotY: yaw + 42, ...O });
    k.box([-0.52, 0, -0.32], [0.16, 0.07, 0.11], 'leather', { lod: 0, rotY: yaw - 24, ...O });
    drawBottle(k, -0.55, 0, 0.34, yaw + 20, 'glass_clear', 0);
    drawCan(k, 0.44, 0, 0.56, 0.036, 0.10, 45, 'plastic_blue', 0);
    for (let i = 0; i < 6; i++) {
      k.wedge([0.34 + i * 0.08, 0.032 + i * 0.014, -0.44 + (i % 2) * 0.18], [0.16, 0.022, 0.20], i % 2 ? 'paper' : 'sign', { lod: 0, rotY: i * 55, rotX: 4 + i * 2, ...O });
    }
    return;
  }

  if (variant === 'b') {
    const px = -0.30, pz = -0.05;
    k.ball([px, 0.18, pz], 0.26, col2, { lod: 1, detail: k.lod === 0 ? 1 : 0, squash: [1.35, 0.72, 0.95], rotY: yaw, ...O });
    k.ball([px + 0.18, 0.12, pz + 0.14], 0.12, 'tan', { lod: 0, detail: 1, squash: [1.1, 0.7, 1.0], ...O });
    k.ball([px - 0.18, 0.11, pz - 0.16], 0.11, 'olive', { lod: 0, detail: 1, squash: [1.1, 0.7, 1.0], ...O });
    k.ball([0.08, 0.08, -0.46], 0.13, 'fabric', { lod: 1, detail: k.lod === 0 ? 1 : 0, squash: [1.3, 0.55, 1.0], ...O });
    const bXf = mkXform([px, 0.20, pz], 0, yaw, 0);
    k.limb(bXf([-0.14, 0.12, -0.18]), bXf([0.14, 0.12, -0.18]), 0.012, 'metal', { lod: 0, seg: 5, ...O });
    k.limb(bXf([-0.12, -0.05, 0.12]), bXf([-0.14, 0.14, -0.16]), 0.015, 'leather', { lod: 0, seg: 5, ...O });
    k.limb(bXf([0.12, -0.05, 0.12]), bXf([0.14, 0.14, -0.16]), 0.015, 'leather', { lod: 0, seg: 5, ...O });
    const mXf = mkXform([px - 0.04, 0.34, pz - 0.12], 0, yaw + 18, 86);
    k.limb(mXf([0, -0.24, 0]), mXf([0, 0.24, 0]), 0.095, 'plastic_blue', { lod: 1, seg: 10, caps: true, ...O });
    for (const sy of [-0.14, 0.14]) {
      k.limb(mXf([0, sy, 0]), mXf([0, sy + 0.01, 0]), 0.102, 'gun_black', { lod: 0, seg: 8, caps: false, ...O });
    }
    k.box([0.36, 0, 0.18], [0.48, 0.30, 0.32], 'plastic_red', { lod: 1, rotY: yaw + 38, ...O });
    k.box([0.62, 0, -0.28], [0.50, 0.055, 0.34], 'plastic_white', { lod: 1, rotY: yaw - 25, ...O });
    drawBottle(k, 0.04, 0, 0.48, yaw + 15, 'glass_clear', 0);
    drawBottle(k, 0.24, 0, 0.54, yaw - 35, 'liquid_water', 0);
    drawBottle(k, -0.46, 0, 0.52, yaw + 40, 'glass_bottle', 0);
    drawCan(k, -0.24, 0, 0.56, 0.036, 0.11, 22, 'plastic_red', 0);
    drawCan(k, 0.55, 0, 0.44, 0.036, 0.11, 72, 'metal', 0);
    k.cyl([-0.55, 0.03, 0.38], 0.06, 0.15, 'olive', { lod: 0, seg: 8, rotZ: 86, rotY: 22, ...O });
    const fXf = mkXform([0.48, 0.032, 0.52], 0, yaw + 60, 90);
    k.limb(fXf([0, -0.10, 0]), fXf([0, 0.08, 0]), 0.024, 'metal_dark', { lod: 0, seg: 7, caps: true, ...O });
    k.limb(fXf([0, 0.08, 0]), fXf([0, 0.13, 0]), 0.034, 'lens', { lod: 0, seg: 7, caps: true, ...O });
    return;
  }

  if (variant === 'c') {
    const dXf = mkXform([-0.26, 0.17, 0.08], 0, yaw + 14, 88);
    k.limb(dXf([0, -0.32, 0]), dXf([0, 0.32, 0]), 0.17, col1, { lod: 1, seg: 10, caps: true, ...O });
    k.ball(dXf([0, -0.32, 0]), 0.165, col1, { lod: 0, detail: 1, squash: [1.0, 0.55, 1.0], ...O });
    k.ball(dXf([0, 0.32, 0]), 0.165, col1, { lod: 0, detail: 1, squash: [1.0, 0.55, 1.0], ...O });
    k.limb(dXf([0, -0.18, 0.18]), dXf([0, 0.18, 0.18]), 0.016, 'gun_black', { lod: 0, seg: 5, ...O });
    for (const wz of [-0.12, 0.12]) {
      k.limb(dXf([-0.14, -0.34, wz - 0.015]), dXf([-0.14, -0.34, wz + 0.015]), 0.038, 'tire', { lod: 0, seg: 7, caps: true, ...O });
    }
    tiltedBox(k, 0.14, 0.20, -0.22, 0.44, 0.32, 0.11, 24, yaw - 35, 'leather', { lod: 1 });
    k.box([0.14, 0.36, -0.22], [0.14, 0.04, 0.03], 'brass', { lod: 0, rotY: yaw - 35, ...O });
    k.box([0.48, 0, 0.24], [0.36, 0.22, 0.30], 'cardboard', { lod: 1, rotY: yaw + 48, ...O });
    k.ball([-0.04, 0.08, 0.42], 0.14, 'fabric', { lod: 1, detail: k.lod === 0 ? 1 : 0, squash: [1.3, 0.55, 0.9], ...O });
    k.ball([0.52, 0.07, -0.36], 0.12, 'olive', { lod: 0, detail: 1, squash: [1.2, 0.5, 1.0], ...O });
    k.ball([-0.55, 0.07, -0.14], 0.11, 'tan', { lod: 0, detail: 1, squash: [1.25, 0.55, 0.95], ...O });
    k.wedge([-0.46, 0.030, -0.38], [0.34, 0.022, 0.28], 'paper', { lod: 0, rotY: yaw + 25, rotX: 4, ...O });
    k.wedge([-0.42, 0.045, -0.36], [0.28, 0.022, 0.22], 'sign', { lod: 0, rotY: yaw + 32, rotX: 7, ...O });
    drawCan(k, 0.18, 0, 0.48, 0.036, 0.11, 40, 'plastic_red', 0);
    drawCan(k, 0.34, 0, 0.55, 0.036, 0.11, 95, 'metal', 0);
    drawCan(k, -0.28, 0, 0.56, 0.036, 0.11, 12, 'plastic_green', 0);
    drawBottle(k, 0.62, 0, -0.22, 18, 'glass_bottle', 0);
    drawBottle(k, -0.58, 0, 0.44, -45, 'plastic_blue', 0);
    return;
  }

  // Variant 'd': Tilted family luggage stack + blanket roll + thermos + open supply pouch
  k.box([-0.24, 0, -0.10], [0.46, 0.30, 0.34], 'plastic_blue', { lod: 1, rotY: yaw, ...O });
  tiltedBox(k, -0.18, 0.38, -0.06, 0.42, 0.20, 0.30, 18, yaw + 22, 'fabric', { lod: 1 });
  k.ball([0.14, 0.12, -0.44], 0.15, 'plastic_yellow', { lod: 1, detail: k.lod === 0 ? 1 : 0, squash: [1.2, 0.65, 1.0], ...O });
  const hXf = mkXform([-0.24, 0.15, -0.10], 0, yaw, 0);
  k.limb(hXf([-0.08, 0, -0.18]), hXf([-0.08, 0.32, -0.42]), 0.012, 'chrome', { lod: 0, seg: 5, ...O });
  k.limb(hXf([0.08, 0, -0.18]), hXf([0.08, 0.32, -0.42]), 0.012, 'chrome', { lod: 0, seg: 5, ...O });
  k.limb(hXf([-0.09, 0.32, -0.42]), hXf([0.09, 0.32, -0.42]), 0.016, 'gun_black', { lod: 0, seg: 6, caps: true, ...O });
  for (const [wx, wz] of [[-0.18, -0.12], [0.18, -0.12], [-0.18, 0.12], [0.18, 0.12]]) {
    k.limb(hXf([wx - 0.014, -0.13, wz]), hXf([wx + 0.014, -0.13, wz]), 0.024, 'tire', { lod: 0, seg: 6, caps: true, ...O });
  }
  const bXf = mkXform([0.36, 0.085, 0.22], 0, yaw - 38, 86);
  k.limb(bXf([0, -0.22, 0]), bXf([0, 0.22, 0]), 0.085, 'awning', { lod: 1, seg: 9, caps: true, ...O });
  k.ball([0.48, 0.07, 0.36], 0.13, 'tan', { lod: 0, detail: 1, squash: [1.3, 0.5, 1.0], ...O });
  k.ball([-0.55, 0.08, -0.26], 0.12, 'fabric', { lod: 0, detail: 1, squash: [1.25, 0.55, 0.95], ...O });
  k.ball([0.52, 0.07, -0.48], 0.11, 'olive', { lod: 0, detail: 1, squash: [1.2, 0.55, 1.0], ...O });
  k.wedge([0.48, 0.032, 0.34], [0.28, 0.025, 0.24], 'awning', { lod: 0, rotY: yaw - 20, rotX: 6, ...O });
  const tXf = mkXform([0.42, 0.045, -0.28], 0, yaw + 50, 88);
  k.limb(tXf([0, -0.11, 0]), tXf([0, 0.09, 0]), 0.044, 'metal', { lod: 0, seg: 8, caps: true, ...O });
  k.limb(tXf([0, 0.09, 0]), tXf([0, 0.15, 0]), 0.042, 'plastic_red', { lod: 0, seg: 8, caps: true, ...O });
  k.box([-0.08, 0, 0.42], [0.28, 0.10, 0.20], 'plastic_white', { lod: 1, rotY: yaw + 15, ...O });
  k.box([-0.08, 0.105, 0.42], [0.22, 0.025, 0.05], 'plastic_red', { lod: 0, rotY: yaw + 15, ...O });
  k.box([0.16, 0, 0.56], [0.12, 0.06, 0.09], 'plastic_white', { lod: 0, rotY: yaw + 48, ...O });
  drawBottle(k, -0.52, 0, 0.34, yaw + 25, 'glass_clear', 0);
  drawCan(k, -0.34, 0, 0.56, 0.036, 0.11, 60, 'plastic_green', 0);
}

// =============================================================================
// 5. PAPER_SCATTER — 4 distinct compositions with curved/folded/creased sheets
// =============================================================================
function drawSheet(k, y, x, z, w, d, rotY, tilt, mat, style, lod) {
  if (style === 0) {
    k.wedge([x, y, z], [w, 0.032, d], mat, { lod, rotY, ...O });
  } else if (style === 1) {
    k.gable([x, y, z], [w, 0.048, d], mat, { lod, ridge: 'x', rotY, ...O });
  } else if (style === 2) {
    const hw = w / 2;
    const pts = [[-hw, y], [hw, y], [hw * 0.78, y + 0.034], [0, y + 0.048], [-hw * 0.78, y + 0.032]];
    k.profile([x, 0, z], pts, d, mat, { lod, rotY, ...O });
  } else {
    k.box([x, y, z], [w, 0.022 + (tilt % 1) * 0.004, d], mat, { lod, rotY, ...O });
  }
}

function buildPaperScatter(k, variant) {
  const rows = 7, cols = 7;
  const items = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      items.push({
        r, c, idx,
        jx: (k.rng() - 0.5) * 0.14, jz: (k.rng() - 0.5) * 0.14,
        w: 0.18 + k.rng() * 0.16, d: 0.22 + k.rng() * 0.16,
        ry: k.rng() * 360, tilt: 2 + k.rng() * 10,
        mat: k.pick(['paper', 'paper', 'sign', 'cardboard', 'plastic_white']),
        style: idx % 4,
      });
    }
  }
  const yaw = k.rng() * 360;

  if (variant === 'a') {
    for (const it of items) {
      const x = (it.c - 3) * 0.46 + it.jx, z = (it.r - 3) * 0.46 + it.jz;
      const lvl = (it.r % 2) * 2 + (it.c % 2);
      drawSheet(k, 0.014 + lvl * 0.014, x, z, it.w, it.d, it.ry, it.tilt, it.mat, it.style, it.idx % 5 === 0 ? 1 : 0);
    }
    for (let i = 0; i < 10; i++) {
      const it = items[i * 4];
      k.ball([(it.c - 3) * 0.42 + it.jx, 0.048, (it.r - 3) * 0.42 + it.jz], 0.055, 'paper', { lod: 0, squash: [1.1, 0.8, 1.0], ...O });
    }
    return;
  }

  if (variant === 'b') {
    for (let s = 0; s < 5; s++) {
      k.box([-0.32, s * 0.036, -0.18], [0.38, 0.034, 0.30], s % 2 ? 'paper' : 'sign', { lod: s < 3 ? 1 : 0, rotY: yaw + (s - 2) * 3.5, ...O });
    }
    const tXf = mkXform([-0.32, 0.09, -0.18], 0, yaw, 0);
    k.limb(tXf([-0.20, 0.095, 0]), tXf([0.20, 0.095, 0]), 0.012, 'rope', { lod: 0, seg: 5, ...O });
    k.limb(tXf([0, 0.095, -0.16]), tXf([0, 0.095, 0.16]), 0.012, 'rope', { lod: 0, seg: 5, ...O });
    const dir = yaw * DEG, cs = Math.cos(dir), sn = Math.sin(dir);
    for (const it of items) {
      const lx = 0.28 + it.c * 0.28 + it.jx * 0.6, lz = (it.r - 3) * 0.34 + it.jz * 0.6;
      const wx = -0.20 + lx * cs + lz * sn, wz = -0.15 - lx * sn + lz * cs;
      const lvl = (it.r % 2) * 2 + (it.c % 2);
      drawSheet(k, 0.014 + lvl * 0.014, wx, wz, it.w * 0.85, it.d * 0.85, it.ry, it.tilt, it.mat, it.style, it.idx % 5 === 0 ? 1 : 0);
    }
    for (let i = 0; i < 6; i++) {
      k.ball([-0.15 + i * 0.28, 0.046, 0.25 + (i % 2) * 0.22], 0.050, 'paper', { lod: 0, squash: [1.1, 0.8, 1.0], ...O });
    }
    return;
  }

  if (variant === 'c') {
    const dir = yaw * DEG, cs = Math.cos(dir), sn = Math.sin(dir);
    for (const it of items) {
      const lx = (it.c - 3) * 0.44 + it.jx, lz = -0.82 + it.r * 0.26 + it.jz * 0.35;
      const wx = lx * cs + lz * sn, wz = -lx * sn + lz * cs;
      const lvl = (it.r % 2) * 2 + (it.c % 2);
      const bankY = Math.floor(it.r / 2) * 0.062;
      drawSheet(k, 0.014 + bankY + lvl * 0.014, wx, wz, it.w * 0.9, it.d * 0.85, yaw + (it.ry % 60) - 30, it.tilt, it.mat, it.style, it.idx % 5 === 0 ? 1 : 0);
    }
    for (let i = 0; i < 6; i++) {
      const lx = (i - 2.5) * 0.42, lz = -0.55;
      k.ball([lx * cs + lz * sn, 0.052, -lx * sn + lz * cs], 0.052, 'paper', { lod: 0, squash: [1.15, 0.8, 1.0], ...O });
    }
    return;
  }

  // Variant 'd': Torn cardboard/poster scraps + stray clipboard + open folder
  k.box([-0.38, 0.015, 0.34], [0.26, 0.022, 0.36], 'wood_stock', { lod: 1, rotY: yaw + 24, ...O });
  k.box([-0.38, 0.040, 0.34], [0.22, 0.020, 0.30], 'paper', { lod: 0, rotY: yaw + 24, ...O });
  k.box([-0.38, 0.064, 0.34], [0.10, 0.022, 0.05], 'metal', { lod: 0, rotY: yaw + 24, ...O });
  k.box([0.38, 0.015, -0.28], [0.28, 0.022, 0.34], 'tan', { lod: 1, rotY: yaw - 30, ...O });
  tiltedBox(k, 0.52, 0.06, -0.22, 0.24, 0.022, 0.32, 22, yaw - 30, 'tan', { lod: 0 });
  for (const it of items) {
    const x = (it.c - 3) * 0.46 + it.jx, z = (it.r - 3) * 0.46 + it.jz;
    // Skip central clipboard/folder spots cleanly
    if (Math.hypot(x + 0.38, z - 0.34) < 0.34 || Math.hypot(x - 0.38, z + 0.28) < 0.34) continue;
    const mat = it.idx % 3 === 0 ? 'cardboard' : (it.idx % 5 === 0 ? 'awning' : it.mat);
    const scale = it.idx % 3 === 0 ? 1.25 : 0.95;
    const lvl = (it.r % 2) * 2 + (it.c % 2);
    drawSheet(k, 0.014 + lvl * 0.014, x, z, it.w * scale, it.d * scale, it.ry, it.tilt, mat, it.style, it.idx % 6 === 0 ? 1 : 0);
  }
  for (let i = 0; i < 8; i++) {
    const it = items[i * 5];
    k.ball([(it.c - 3) * 0.40 + it.jx, 0.048, (it.r - 3) * 0.40 + it.jz], 0.052, 'paper', { lod: 0, squash: [1.15, 0.8, 1.0], ...O });
  }
}

// =============================================================================
// 6. GLASS_SPILL — 4 distinct compositions, non-overlapping polar rings
// =============================================================================
function drawWorldShard(k, y, x, z, s, rotY, mat, lod, shapeSeed) {
  const rad = rotY * DEG, cs = Math.cos(rad), sn = Math.sin(rad);
  const local = [
    [-s * 0.44, -s * 0.34],
    [s * 0.52, -s * (0.12 + shapeSeed * 0.22)],
    [s * (shapeSeed - 0.45) * 0.45, s * 0.64],
  ];
  const pts = local.map(([lx, lz]) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs]);
  k.poly(pts, y, 0.022, mat, { lod, ...O });
}

function buildGlassSpill(k, variant) {
  const ringCounts = [5, 9, 13, 17, 20];
  const shards = [];
  for (let r = 0; r < ringCounts.length; r++) {
    const cnt = ringCounts[r];
    for (let s = 0; s < cnt; s++) {
      const idx = shards.length;
      shards.push({
        r, s, idx,
        a: -1.15 + ((s + 0.3 + k.rng() * 0.4) / cnt) * 2.3,
        dist: 0.26 + r * 0.28 + (k.rng() - 0.5) * 0.04,
        size: 0.09 + k.rng() * 0.11,
        ry: k.rng() * 360,
        shape: k.rng(),
        mat: idx % 3 === 0 ? 'glass_clear' : 'glass_dark',
      });
    }
  }
  const yaw = (k.rng() - 0.5) * 50;

  if (variant === 'a') {
    tiltedBox(k, -0.24, 0.04, -0.35, 1.10, 0.04, 0.06, 5, yaw + 14, 'metal_dark', { lod: 1 });
    tiltedBox(k, 0.22, 0.09, -0.18, 0.06, 0.04, 0.85, -6, yaw - 26, 'metal_dark', { lod: 1 });
    tiltedBox(k, -0.46, 0.08, -0.05, 0.05, 0.035, 0.62, 8, yaw + 48, 'trim', { lod: 0 });
    k.limb([-0.55, 0.04, -0.45], [0.55, 0.04, -0.15], 0.014, 'metal', { lod: 0, seg: 5, ...O });
  } else if (variant === 'b') {
    k.cyl([-0.18, 0, -0.25], 0.26, 0.16, 'concrete', { lod: 1, seg: 8, ...O });
    k.box([-0.18, 0.16, -0.25], [0.36, 0.06, 0.36], 'plastic_white', { lod: 1, rotY: yaw + 20, ...O });
    k.limb([-0.12, 0.18, -0.22], [0.42, 0.04, 0.28], 0.018, 'chrome', { lod: 1, seg: 7, ...O });
    k.limb([0.42, 0.04, 0.28], [0.68, 0.04, 0.04], 0.018, 'chrome', { lod: 0, seg: 7, ...O });
  } else if (variant === 'c') {
    tiltedBox(k, 0, 0.05, -0.28, 1.25, 0.055, 0.10, 5, yaw, 'wood', { lod: 1 });
    tiltedBox(k, -0.55, 0.11, 0.08, 0.09, 0.055, 0.85, -6, yaw + 18, 'wood', { lod: 1 });
    tiltedBox(k, -0.10, 0.28, -0.10, 0.78, 0.025, 0.56, 36, yaw + 12, 'glass_clear', { lod: 1 });
    tiltedBox(k, 0.18, 0.18, 0.06, 0.52, 0.025, 0.40, 22, yaw - 18, 'glass_dark', { lod: 1 });
  } else {
    for (const [bx, bz, bm, by] of [[-0.28, -0.18, 'glass_bottle', 15], [0.34, 0.12, 'glass_clear', -42], [-0.08, 0.36, 'glass_bottle', 75]]) {
      k.cyl([bx, 0.02, bz], 0.045, 0.12, bm, { lod: 1, seg: 7, caps: false, rotZ: 86, rotY: by, ...O });
    }
    k.cyl([0.48, 0, -0.32], 0.042, 0.055, 'metal', { lod: 0, seg: 7, ...O });
    k.cyl([-0.48, 0, 0.28], 0.040, 0.050, 'brass', { lod: 0, seg: 7, ...O });
  }

  for (const sh of shards) {
    const x = Math.sin(sh.a) * sh.dist, z = Math.cos(sh.a) * sh.dist * 0.78 - 0.15;
    const mat = variant === 'd' && sh.idx % 4 === 0 ? 'glass_bottle' : sh.mat;
    const lvl = (sh.r % 2) * 2 + (sh.s % 2);
    drawWorldShard(k, 0.012 + lvl * 0.013, x, z, sh.size, sh.ry, mat, sh.idx % 5 === 0 ? 1 : 0, sh.shape);
  }
  // Extra tilted propped glass shards along the frame/mound
  for (let i = 0; i < 8; i++) {
    tiltedBox(k, -0.45 + i * 0.14, 0.10, -0.18 + (i % 2) * 0.18, 0.16, 0.022, 0.12, 22 + (i % 3) * 14, yaw + i * 38, i % 2 ? 'glass_clear' : 'glass_dark', { lod: 0 });
  }
}

// =============================================================================
// 7. SKID_SCORCH — y >= 0.056 above road markings, >= 0.012 m layer separation
// =============================================================================
function buildSkidScorch(k, variant) {
  const y0 = 0.056;
  const yaw = (k.rng() - 0.5) * 40;
  const rArr = [];
  for (let i = 0; i < 24; i++) rArr.push(k.rng());

  const near = k.lod === 0;
  const rotPt = ([x, y, z]) => {
    const rad = yaw * DEG, cs = Math.cos(rad), sn = Math.sin(rad);
    return [x * cs + z * sn, y, -x * sn + z * cs];
  };
  const loftRibbon = (pts, halfW, yBase, h, mat, lod = 1) => {
    const path = pts.map(([x, z]) => rotPt([x, yBase, z]));
    k.loft(path, [[-halfW, 0], [halfW, 0], [halfW, h], [-halfW, h]], mat, { frame: 'vertical', caps: true, lod, ...O });
  };
  const scorchPoly = (cx, yBase, cz, rx, rz, h, ptsN, mat, lod = 1, jitter = 0.08) => {
    const j = Math.min(jitter, 0.10);
    const pts = [];
    for (let i = 0; i < ptsN; i++) {
      const a = (i / ptsN) * Math.PI * 2;
      const sc = 1 + (rArr[i % rArr.length] - 0.5) * j;
      pts.push(rotPt([cx + Math.cos(a) * rx * sc, 0, cz + Math.sin(a) * rz * sc]));
    }
    k.poly(pts.map(([x, , z]) => [x, z]), yBase, h, mat, { lod, ...O });
  };

  if (variant === 'a') {
    const nSeg = near ? 10 : 4;
    for (const side of [-0.62, 0.62]) {
      const pts = [];
      for (let i = 0; i <= nSeg; i++) {
        const t = i / nSeg, z = -1.75 + t * 2.85, x = side + t * t * 0.52;
        pts.push([x, z]);
      }
      loftRibbon(pts, 0.12, y0, 0.022, 'tire', 1);
    }
    scorchPoly(0.32, y0 + 0.015, 1.05, 1.15, 0.92, 0.024, 12, 'soot', 1, 0.35);
    scorchPoly(0.18, y0 + 0.030, 0.92, 0.72, 0.58, 0.024, 10, 'gun_black', 0, 0.25);
    scorchPoly(-0.28, y0 + 0.044, 1.25, 0.42, 0.34, 0.024, 8, 'soot', 0, 0.30);
    const tXf = mkXform(rotPt([0.45, y0 + 0.075, 1.15]), 12, yaw + 25, 80);
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 1.1, a1 = ((i + 1) / 6) * Math.PI * 1.1;
      k.limb(tXf([0.22 * Math.cos(a0), 0, 0.22 * Math.sin(a0)]), tXf([0.22 * Math.cos(a1), 0, 0.22 * Math.sin(a1)]), 0.055, 'tire', { lod: i % 2 === 0 ? 1 : 0, seg: 7, caps: true, ...O });
    }
  } else if (variant === 'b') {
    scorchPoly(-0.15, y0, -0.10, 1.35, 1.05, 0.022, 12, 'liquid_dark', 1, 0.40);
    scorchPoly(0.10, y0 + 0.015, 0.08, 0.95, 0.78, 0.024, 10, 'soot', 1, 0.35);
    scorchPoly(-0.22, y0 + 0.030, -0.18, 0.52, 0.42, 0.024, 8, 'glass_dark', 0, 0.25);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rArr[i] * 0.4;
      loftRibbon([[Math.cos(a) * 0.38, Math.sin(a) * 0.38], [Math.cos(a) * 1.45, Math.sin(a) * 1.45]], 0.065, y0 + 0.044 + (i % 2) * 0.014, 0.022, 'soot', 0);
    }
    tiltedBox(k, 0.32, y0 + 0.115, 0.25, 0.24, 0.08, 0.18, 16, yaw + 40, 'plastic_red', { lod: 1 });
  } else if (variant === 'c') {
    const nSeg = near ? 12 : 4;
    for (const side of [-0.66, 0.66]) {
      const pts = [];
      for (let i = 0; i <= nSeg; i++) {
        const t = i / nSeg, z = -1.95 + t * 3.85, x = side + Math.sin(t * 1.4) * 0.16;
        pts.push([x, z]);
      }
      loftRibbon(pts, 0.11, y0, 0.022, 'tire', 1);
    }
    scorchPoly(0.12, y0 + 0.015, 1.35, 0.85, 0.65, 0.024, 10, 'soot', 1, 0.28);
    k.box(rotPt([0.28, y0 + 0.052, 1.42]), [0.95, 0.12, 0.16], 'car_4', { lod: 1, rotY: yaw + 24, ...O });
    k.box(rotPt([0.28, y0 + 0.072, 1.42]), [0.88, 0.04, 0.19], 'chrome', { lod: 0, rotY: yaw + 24, ...O });
    const cXf = mkXform(rotPt([-0.54, y0 + 0.09, 1.15]), 0, yaw - 32, 85);
    k.limb(cXf([0, -0.18, 0]), cXf([0, 0.22, 0]), 0.10, 'plastic_orange', { rEnd: 0.032, lod: 0, seg: 7, caps: true, ...O });
  } else {
    scorchPoly(0.0, y0, 0.0, 1.42, 1.25, 0.022, 12, 'soot', 1, 0.30);
    scorchPoly(0.0, y0 + 0.015, 0.0, 0.92, 0.82, 0.024, 10, 'rust', 1, 0.25);
    scorchPoly(-0.62, y0 + 0.030, -0.45, 0.72, 0.56, 0.024, 9, 'soot', 0, 0.35);
    scorchPoly(0.66, y0 + 0.044, 0.42, 0.68, 0.52, 0.024, 9, 'gun_black', 0, 0.35);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const p0 = rotPt([Math.cos(a) * 0.45, y0 + 0.08, Math.sin(a) * 0.45]);
      const p1 = rotPt([Math.cos(a + 0.7) * 0.72, y0 + 0.16, Math.sin(a + 0.7) * 0.72]);
      k.limb(p0, p1, 0.032, i % 2 ? 'metal_dark' : 'rust', { lod: i < 2 ? 1 : 0, seg: 6, caps: true, ...O });
    }
    tiltedBox(k, -0.18, y0 + 0.11, 0.24, 0.28, 0.08, 0.20, 18, yaw + 15, 'plastic_red', { lod: 0 });
  }

  // Scattered char/ash/gravel chunks at LOD0 (shared across all skid_scorch variants)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + rArr[i % 24] * 0.5, rad = 0.20 + rArr[(i + 7) % 24] * 1.25;
    const p = rotPt([Math.cos(a) * rad, y0 + 0.072, Math.sin(a) * rad + (variant === 'a' || variant === 'c' ? 0.9 : 0)]);
    const br = 0.038 + rArr[(i + 13) % 24] * 0.042;
    k.ball(p, br, i % 3 === 0 ? 'concrete' : 'soot', { lod: 0, squash: [1.3, 0.55, 1.1], ...O });
  }
}

export function build(k, p) {
  const piece = p.piece || 'trash_pile';
  const variant = (!p.variant || p.variant === 'auto') ? k.pick(['a', 'b', 'c', 'd'], 'variant') : p.variant;

  if (piece === 'cart_tipped') return buildCartTipped(k, variant);
  if (piece === 'trash_pile') return buildTrashPile(k, variant);
  if (piece === 'rubble_mound') return buildRubbleMound(k, variant);
  if (piece === 'luggage_spill') return buildLuggageSpill(k, variant);
  if (piece === 'paper_scatter') return buildPaperScatter(k, variant);
  if (piece === 'glass_spill') return buildGlassSpill(k, variant);
  return buildSkidScorch(k, variant);
}
