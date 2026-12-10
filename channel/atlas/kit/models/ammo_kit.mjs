// Ammunition and holders (kit v2, docs/item-models.md): magazines, shotgun shell, shell box, .50-cal ammo can, holster.
// Frame: held item — origin = grip_r ([0, 0, 0]), +Z forward, +Y up.
export const meta = {
  id: 'ammo_kit',
  kit: 2,
  group: 'item',
  title: 'Ammunition and holders',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['mag_pistol', 'mag_rifle', 'shell', 'shell_box', 'ammo_can', 'holster'] },
    state: { list: ['new', 'worn'] },
    full: { min: 0, max: 1, step: 0.25 },
  },
  defaults: { variant: 'ammo_can', state: 'new', full: 1, seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'ammo can, full', variant: 'ammo_can', state: 'new', full: 1, seed: 1 },
    { name: 'shell box, full', variant: 'shell_box', state: 'new', full: 1, seed: 2 },
    { name: 'rifle mag, full', variant: 'mag_rifle', state: 'new', full: 1, seed: 3 },
    { name: 'pistol mag, full', variant: 'mag_pistol', state: 'new', full: 1, seed: 4 },
    { name: '12ga shell', variant: 'shell', state: 'new', full: 1, seed: 5 },
    { name: 'duty holster', variant: 'holster', state: 'new', full: 1, seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: keep undersides closed below y = 0
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';
  const full = Math.max(0, Math.min(1, p.full ?? 1));
  ({
    mag_pistol: magPistol,
    mag_rifle: magRifle,
    shell,
    shell_box: shellBox,
    ammo_can: ammoCan,
    holster,
  })[p.variant]?.(k, p, { seg, worn, full });
}

// Helper: draw one shotgun shell standing upright (+Y) with base at [cx, y0, cz]
function drawShell(k, [cx, y0, cz], { r = 0.0095, h = 0.068, hullMat, worn, seg, detail = true }) {
  const brassH = h * 0.26;
  const hullH = h - brassH - (detail ? 0.003 : 0);
  const s = Math.max(4, seg);
  // Brass head + extraction rim
  k.cyl([cx, y0, cz], r * 1.03, brassH, worn ? 'rust' : 'brass', { lod: detail ? 2 : 1, seg: s });
  if (detail) {
    k.cyl([cx, y0 - 0.001, cz], r * 1.12, 0.0035, 'brass', { lod: 1, seg: s });
    k.cyl([cx, y0 - 0.0015, cz], 0.003, 0.0025, 'chrome', { lod: 0, seg: Math.min(s, 8) }); // primer
    k.cyl([cx, y0 + brassH * 0.35, cz], r * 1.07, 0.0025, 'brass', { lod: 0, seg: s });
    k.cyl([cx, y0 + brassH * 0.72, cz], r * 1.07, 0.0025, 'brass', { lod: 0, seg: s });
  }
  // Plastic hull
  k.cyl([cx, y0 + brassH, cz], r * 0.96, hullH, hullMat, { lod: detail ? 2 : 1, seg: s });
  if (detail) {
    // Crimped top bevel + recessed star plug
    k.cyl([cx, y0 + brassH + hullH, cz], r * 0.94, 0.004, hullMat, { lod: 1, rTop: r * 0.72, seg: s });
    k.cyl([cx, y0 + brassH + hullH + 0.002, cz], r * 0.55, 0.0025, 'metal_dark', { lod: 0, seg: Math.min(s, 8) });
    if (worn) {
      k.cyl([cx, y0 + brassH + hullH * 0.55, cz], r * 0.99, 0.004, 'metal_dark', { lod: 0, seg: s });
    }
  }
}

// Helper: draw one belted / loose rifle or pistol cartridge pointing +Z or +X
function drawCartridge(k, a, dir, rCase, lenCase, lenBullet, { seg, lod = 0, worn = false }) {
  const bStart = [a[0] + dir[0] * lenCase, a[1] + dir[1] * lenCase, a[2] + dir[2] * lenCase];
  const bTip = [bStart[0] + dir[0] * lenBullet, bStart[1] + dir[1] * lenBullet, bStart[2] + dir[2] * lenBullet];
  k.limb(a, bStart, rCase, worn ? 'rust' : 'brass', { lod, seg, caps: true });
  k.limb(bStart, bTip, rCase * 0.86, 'rust', { lod, rEnd: Math.max(0.0014, rCase * 0.28), seg, caps: true });
}

// 1. Double-stack pistol magazine: 0.025 x 0.13 x 0.035 m
function magPistol(k, p, { seg, worn, full }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const bodyMat = worn ? 'gun_metal' : k.pick(['gun_black', 'gun_metal'], 'pistol mag finish');
  const padMat = worn ? 'metal_dark' : 'plastic_black';

  // Raked double-stack steel tube (profile in XY with rotY -90 -> ZY side silhouette)
  const tubePts = [[-0.015, -0.056], [0.016, -0.056], [0.011, 0.053], [-0.018, 0.053]];
  k.profile([0, 0, 0], tubePts, 0.021, bodyMat, { lod: 2, rotY: -90 });

  // Polymer floorplate base pad
  k.box([0, -0.066, -0.0005], [0.025, 0.010, 0.035], padMat, { lod: 2 });
  // Flared base-pad bumper lip (profile avoids coplanar box check)
  k.profile([0, -0.067, 0], [[-0.019, 0], [0.019, 0], [0.017, 0.004], [-0.017, 0.004]], 0.027, 'metal_dark', { lod: 1, rotY: -90 });

  // Feed lips at top (left & right steel rails)
  k.box([-0.0085, 0.053, -0.003], [0.0035, 0.008, 0.024], 'gun_metal', { lod: 1 });
  k.box([0.0085, 0.053, -0.003], [0.0035, 0.008, 0.024], 'gun_metal', { lod: 1 });

  // Follower or top 9mm cartridge depending on `full`
  if (full > 0) {
    drawCartridge(k, [0, 0.060, -0.013], [0, 0.08, 1], 0.0046, 0.020, 0.012, { seg: Math.min(seg, 8), lod: 1, worn });
    if (full >= 0.5) {
      k.box([0, 0.045, -0.003], [0.014, 0.008, 0.024], 'brass', { lod: 0 });
    }
  } else {
    k.box([0, 0.051, -0.003], [0.015, 0.007, 0.025], 'plastic_orange', { lod: 1 }); // empty mag follower
  }

  // Side witness ribs & catch notch (LOD0)
  for (const sx of [-0.0112, 0.0112]) {
    k.box([sx, -0.015, -0.002], [0.0025, 0.056, 0.010], worn ? 'metal' : 'metal_dark', { lod: 0 });
  }
  if (worn) {
    k.box([0, 0.044, 0.011], [0.018, 0.012, 0.003], 'metal', { lod: 0 });
  }
}

// 2. Curved 30-round rifle magazine: 0.03 x 0.19 x 0.07 m
function magRifle(k, p, { seg, worn, full }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const bodyMat = worn ? 'metal_dark' : k.pick(['gun_black', 'gun_metal', 'tan', 'olive'], 'rifle mag finish');
  const padMat = worn ? 'gun_metal' : 'plastic_black';

  // 3-segment curved STANAG/AK banana silhouette via tangent convex profiles (lod: 2 -> 36 tris)
  const s1 = [[-0.030, 0.028], [0.028, 0.028], [0.026, 0.090], [-0.032, 0.090]]; // upper magwell neck
  const s2 = [[-0.023, -0.030], [0.034, -0.022], [0.028, 0.028], [-0.030, 0.028]]; // mid curve
  const s3 = [[-0.013, -0.085], [0.043, -0.072], [0.034, -0.022], [-0.023, -0.030]]; // lower forward curve
  k.profile([0, 0, 0], s1, 0.024, bodyMat, { lod: 2, rotY: -90 });
  k.profile([0, 0, 0], s2, 0.024, bodyMat, { lod: 2, rotY: -90 });
  k.profile([0, 0, 0], s3, 0.024, bodyMat, { lod: 2, rotY: -90 });

  // Angled floorplate (lod: 2 -> 12 tris, total LOD2 = 48 <= 60)
  k.profile([0, 0, 0], [[-0.015, -0.094], [0.046, -0.080], [0.044, -0.072], [-0.014, -0.085]], 0.028, padMat, { lod: 2, rotY: -90 });

  // Over-insertion collar & catch rib (lod: 1)
  k.box([0, 0.034, -0.002], [0.028, 0.006, 0.062], worn ? 'metal' : 'metal_dark', { lod: 1 });

  // Steel feed lips (lod: 1)
  k.box([-0.0095, 0.089, -0.004], [0.004, 0.008, 0.044], 'gun_metal', { lod: 1 });
  k.box([0.0095, 0.089, -0.004], [0.004, 0.008, 0.044], 'gun_metal', { lod: 1 });

  // Top 5.56 cartridge or follower depending on `full`
  if (full > 0) {
    drawCartridge(k, [0, 0.095, -0.022], [0, 0.06, 1], 0.0048, 0.033, 0.020, { seg: Math.min(seg, 8), lod: 1, worn });
    if (full >= 0.5) {
      k.box([0, 0.083, -0.003], [0.015, 0.008, 0.042], 'brass', { lod: 0 });
    }
  } else {
    k.box([0, 0.085, -0.003], [0.016, 0.007, 0.042], 'plastic_orange', { lod: 1 });
  }

  // Side molded PMAG/STANAG reinforcing ribs on ±X (lod: 0)
  for (const sx of [-0.0135, 0.0135]) {
    k.box([sx, -0.005, 0.003], [0.003, 0.007, 0.048], 'metal_dark', { lod: 0 });
    k.box([sx, -0.032, 0.007], [0.003, 0.007, 0.048], 'metal_dark', { lod: 0 });
    k.box([sx, -0.058, 0.012], [0.003, 0.007, 0.048], 'metal_dark', { lod: 0 });
  }
  if (worn) {
    k.box([0, 0.065, 0.027], [0.020, 0.020, 0.003], 'metal', { lod: 0 });
  }
}

// 3. Single 12-gauge shotgun shell: 0.02 x 0.07 x 0.02 m
function shell(k, p, { seg, worn }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const hullMat = k.pick(['plastic_red', 'plastic_green'], 'shell hull');
  drawShell(k, [0, -0.034, 0], { r: 0.0098, h: 0.069, hullMat, worn, seg, detail: true });
}

// 4. Shotgun shell box: 0.1 x 0.06 x 0.07 m, hinged top lid, shells visible inside via `full`
function shellBox(k, p, { seg, worn, full }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const boxMat = worn ? 'tan' : k.pick(['cardboard', 'tan', 'plastic_red', 'olive'], 'shell box colour');
  const bandMat = boxMat === 'plastic_red' ? 'plastic_white' : 'plastic_red';
  const shellHull = k.pick(['plastic_red', 'plastic_green'], 'box shell colour');

  const W = 0.098, H = 0.058, D = 0.068, t = 0.003;
  const yBot = -H / 2, yTop = yBot + H - t;

  // Hollow open-top carton (4 walls + floor = 44 tris at LOD2)
  k.box([0, yBot, 0], [W, t, D], boxMat, { lod: 2 });
  k.box([-W / 2 + t / 2, yBot + t, 0], [t, H - 2 * t, D], boxMat, { lod: 2, skip: ['-y'] });
  k.box([W / 2 - t / 2, yBot + t, 0], [t, H - 2 * t, D], boxMat, { lod: 2, skip: ['-y'] });
  k.box([0, yBot + t, D / 2 - t / 2], [W - 2 * t, H - 2 * t, t], boxMat, { lod: 2, skip: ['-y', '+x', '-x'] });
  k.box([0, yBot + t, -D / 2 + t / 2], [W - 2 * t, H - 2 * t, t], boxMat, { lod: 2, skip: ['-y', '+x', '-x'] });

  // Solid colour label band on front (+Z) & worn corner scuff (no text!)
  k.box([0, yBot + 0.016, D / 2 + 0.0015], [W * 0.88, 0.020, 0.003], bandMat, { lod: 1, skip: ['-z'] });
  if (worn) {
    k.box([-W / 2 - 0.001, yBot + 0.004, D / 2 - 0.01], [0.003, 0.012, 0.016], 'cardboard', { lod: 0 });
  }

  // Interior grid of 12-ga shells (4 cols x 3 rows = 12 shells) controlled by `full`
  const cols = 4, rows = 3, count = Math.round(full * cols * rows);
  const sSeg = k.lod === 0 ? 6 : 4;
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (idx++ >= count) break;
      const sx = -0.033 + c * 0.022;
      const sz = -0.020 + r * 0.020;
      // Shells stand upright with brass heads facing up so brass + red/green hulls both read when opened
      k.cyl([sx, yBot + t, sz], 0.0086, 0.036, shellHull, { lod: 1, seg: sSeg });
      k.cyl([sx, yBot + t + 0.036, sz], 0.0090, 0.013, worn ? 'rust' : 'brass', { lod: 0, seg: 6 });
      k.cyl([sx, yBot + t + 0.049, sz], 0.0030, 0.0025, 'chrome', { lod: 0, seg: 4 });
    }
  }

  // Hinged top lid along back edge (-Z): axis [-1, 0, 0] swings upward & back (0 -> 115°)
  k.joint('lid', { pivot: [0, yTop + t / 2, -D / 2], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 115, rest: 0 }, () => {
    k.box([0, yTop, 0], [W, t, D], boxMat, { lod: 2 }); // 12 tris -> total LOD2 = 56 <= 60
    // Tuck-in front flap inside lid edge
    k.box([0, yTop - 0.010, D / 2 - t * 1.5], [W - 0.010, 0.010, t], boxMat, { lod: 1 });
    // Top solid colour label band (profile avoids coplanar box face with lid top)
    k.profile([0, yTop + t + 0.0025, 0], [[-D * 0.28, 0], [D * 0.28, 0], [D * 0.28, 0.0025], [-D * 0.28, 0.0025]], W * 0.72, bandMat, { lod: 0, rotY: -90 });
  });
}

// 5. M2A1 .50-cal steel ammo can: 0.15 x 0.19 x 0.29 m, olive steel, front latch, rear hinge, folding top handle
function ammoCan(k, p, { seg, worn, full }) {
  // Grip on the top folding wire carry handle (just like lantern in flashlight.mjs)
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, 1, 0]);
  k.point('handle', [0, 0, 0], [0, 1, 0]);

  const canMat = 'olive';
  const trimMat = worn ? 'rust' : 'gun_metal';
  const W = 0.148, D = 0.286, t = 0.004;
  const yBot = -0.194, lidY = -0.036, lidH = 0.012, wallH = lidY - yBot;

  // Hollow steel body (4 walls full height + inner floor = 44 tris at LOD2)
  k.box([-W / 2 + t / 2, yBot, 0], [t, wallH, D], canMat, { lod: 2 });
  k.box([W / 2 - t / 2, yBot, 0], [t, wallH, D], canMat, { lod: 2 });
  k.box([0, yBot, D / 2 - t / 2], [W - 2 * t, wallH, t], canMat, { lod: 2, skip: ['+x', '-x'] });
  k.box([0, yBot, -D / 2 + t / 2], [W - 2 * t, wallH, t], canMat, { lod: 2, skip: ['+x', '-x'] });
  k.box([0, yBot, 0], [W - 2 * t, t, D - 2 * t], canMat, { lod: 2, skip: ['+x', '-x', '+z', '-z'] });

  // Stamped side vertical stiffening ribs on ±X (lod: 0; <= 0.018 m wide & skip inner face)
  for (const [sx, inner] of [[-W / 2 - 0.002, '+x'], [W / 2 + 0.002, '-x']]) {
    for (const rz of [-0.078, 0, 0.078]) {
      k.box([sx, yBot + 0.022, rz], [0.004, wallH - 0.044, 0.018], canMat, { lod: 0, skip: [inner] });
    }
  }
  // Bottom protective weld skid rails (lod: 0)
  k.box([0, yBot - 0.003, -0.10], [W * 0.88, 0.003, 0.016], trimMat, { lod: 0 });
  k.box([0, yBot - 0.003, 0.10], [W * 0.88, 0.003, 0.016], trimMat, { lod: 0 });

  // Front toggle latch base & recessed wire pull handle on +Z (lod: 1 / 0)
  k.box([0, lidY - 0.056, D / 2 + 0.005], [0.036, 0.046, 0.010], trimMat, { lod: 1, skip: ['-z'] });
  k.box([0, lidY - 0.052, D / 2 + 0.012], [0.018, 0.030, 0.004], canMat, { lod: 0, skip: ['-z'] });
  // Front wire drag handle below latch
  k.limb([-0.038, yBot + 0.048, D / 2 + 0.005], [-0.038, yBot + 0.072, D / 2 + 0.005], 0.003, 'gun_metal', { lod: 0, seg: 6 });
  k.limb([-0.038, yBot + 0.072, D / 2 + 0.005], [0.038, yBot + 0.072, D / 2 + 0.005], 0.003, 'gun_metal', { lod: 0, seg: 6 });
  k.limb([0.038, yBot + 0.072, D / 2 + 0.005], [0.038, yBot + 0.048, D / 2 + 0.005], 0.003, 'gun_metal', { lod: 0, seg: 6 });

  // Rear hinge bracket & pin on -Z (lod: 1)
  k.limb([-0.034, lidY, -D / 2 - 0.004], [0.034, lidY, -D / 2 - 0.004], 0.005, 'gun_metal', { lod: 1, seg: Math.min(seg, 8) });

  // Worn paint chips / rust scuffs on body corners (lod: 0)
  if (worn) {
    k.box([-W / 2 - 0.002, yBot + 0.01, -0.04], [0.004, 0.018, 0.048], 'rust', { lod: 0, skip: ['+x'] });
    k.box([W / 2 + 0.002, lidY - 0.032, 0.06], [0.004, 0.018, 0.045], 'metal', { lod: 0, skip: ['-x'] });
  }

  // Interior belted .50-cal ammunition controlled by `full`
  if (full > 0) {
    const stackH = Math.max(0.022, (wallH - 0.042) * full);
    // Lower stacked ammo belt mass inside the box (visible when opened at LOD1 & LOD0)
    k.box([0, yBot + t, 0], [W - 0.018, stackH, D - 0.024], worn ? 'rust' : 'brass', { lod: 1, skip: ['-y'] });
    k.box([0, yBot + t + stackH, 0], [0.018, 0.005, D - 0.026], 'gun_black', { lod: 1, skip: ['-y'] }); // belt link spine

    // Top row of individual linked .50 BMG rounds across X (up to 9 rounds along Z)
    const maxRounds = 9;
    const nRounds = Math.max(1, Math.round(full * maxRounds));
    const roundY = yBot + t + stackH + 0.011;
    const rSeg = Math.min(seg, 6);
    for (let i = 0; i < nRounds; i++) {
      const rz = -0.112 + i * 0.028;
      // Cartridge pointing +X across the can width
      drawCartridge(k, [-0.064, roundY, rz], [1, 0, 0], 0.0085, 0.088, 0.040, { seg: rSeg, lod: 0, worn });
      // Dark steel disintegrating belt link clip around case neck
      k.box([-0.015, roundY - 0.009, rz], [0.022, 0.019, 0.021], 'gun_black', { lod: 0 });
    }
  }

  // Hinged top lid along rear edge (-Z): swings upward & back (0 -> 110°)
  k.joint('lid', { pivot: [0, lidY, -D / 2], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: 0 }, () => {
    // Lid top deck (12 tris -> total LOD2 = 56 <= 60)
    k.box([0, lidY, 0], [W + 0.004, lidH, D + 0.004], canMat, { lod: 2 });

    // Lid perimeter skirt flanges & rubber seal (lod: 1 / 0)
    k.box([0, lidY - 0.006, D / 2 + 0.002], [W + 0.004, 0.008, 0.004], canMat, { lod: 1 });
    k.box([-W / 2 - 0.002, lidY - 0.006, 0], [0.004, 0.008, D], canMat, { lod: 1 });
    k.box([W / 2 + 0.002, lidY - 0.006, 0], [0.004, 0.008, D], canMat, { lod: 1 });
    // Perimeter rubber gasket strips on lid underside
    k.box([0, lidY - 0.003, D / 2 - 0.006], [W - 0.004, 0.003, 0.008], 'rubber', { lod: 0, skip: ['+y'] });
    k.box([0, lidY - 0.003, -D / 2 + 0.006], [W - 0.004, 0.003, 0.008], 'rubber', { lod: 0, skip: ['+y'] });
    k.box([-W / 2 + 0.006, lidY - 0.003, 0], [0.008, 0.003, D - 0.020], 'rubber', { lod: 0, skip: ['+y'] });
    k.box([W / 2 - 0.006, lidY - 0.003, 0], [0.008, 0.003, D - 0.020], 'rubber', { lod: 0, skip: ['+y'] });

    // Upper latch catch tab on lid front (+Z)
    k.box([0, lidY - 0.014, D / 2 + 0.005], [0.032, 0.020, 0.005], trimMat, { lod: 1 });

    // Folding wire carry handle on top of lid: top grip bar centered at [0, 0, 0] = grip_r
    const hSeg = Math.min(seg, 8);
    k.profile([0, lidY + lidH, 0], [[-0.054, 0], [0.054, 0], [0.046, 0.005], [-0.046, 0.005]], 0.028, trimMat, { lod: 1, rotY: -90 }); // handle saddle bracket
    k.limb([0, lidY + lidH + 0.002, -0.044], [0, 0, -0.036], 0.004, 'gun_metal', { lod: 1, seg: hSeg });
    k.limb([0, 0, -0.036], [0, 0, 0.036], 0.0045, 'gun_metal', { lod: 1, seg: hSeg });
    k.limb([0, 0, 0.036], [0, lidY + lidH + 0.002, 0.044], 0.004, 'gun_metal', { lod: 1, seg: hSeg });

    if (worn) {
      k.profile([0, lidY + lidH, 0.075], [[-0.020, 0], [0.020, 0], [0.018, 0.0025], [-0.018, 0.0025]], 0.056, 'metal', { lod: 0, rotY: -90 });
    }
  });
}

// 6. Molded duty/tactical hip holster: 0.06 x 0.20 x 0.13 m
function holster(k, p, { seg, worn }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  k.point('belt', [-0.028, 0.045, 0], [0, 0, 1]);
  k.point('seat', [0.003, 0.020, 0.008], [0, 0.94, 0.34]);

  const shellMat = worn
    ? k.pick(['tan', 'metal_dark'], 'worn holster mat')
    : k.pick(['leather', 'gun_black'], 'holster mat');
  const trimMat = shellMat === 'leather' || shellMat === 'tan' ? 'brass' : 'chrome';
  const strapMat = shellMat === 'leather' ? 'gun_black' : 'gun_metal';

  // Tapered open-top pistol holster silhouette (profile extruded across X, rotY -90)
  // Left (-X) inner body plate + Right (+X) molded outer plate = open pocket for `seat`
  const wallPts = [[-0.024, -0.098], [0.032, -0.098], [0.064, 0.035], [0.052, 0.098], [-0.056, 0.098]];
  k.profile([-0.016, 0, 0], wallPts, 0.007, shellMat, { lod: 2, rotY: -90 });
  k.profile([0.021, 0, 0], wallPts, 0.007, shellMat, { lod: 2, rotY: -90 });

  // Front sight-channel spine (+Z) & rear lower trigger-guard seam (-Z) -> total LOD2 = 52 <= 60
  k.profile([0.0025, 0, 0], [[0.025, -0.098], [0.034, -0.098], [0.064, 0.035], [0.054, 0.035]], 0.038, shellMat, { lod: 2, rotY: -90 });
  k.box([0.0025, -0.098, -0.018], [0.036, 0.102, 0.022], shellMat, { lod: 2, skip: ['+x', '-x'] });
  // Upper front bridge above bend (lod: 1)
  k.profile([0.0025, 0, 0], [[0.055, 0.035], [0.064, 0.035], [0.053, 0.098], [0.044, 0.098]], 0.038, shellMat, { lod: 1, rotY: -90 });

  // Bottom muzzle lip stop & mouth rim trim
  k.box([0.0025, -0.100, 0.004], [0.036, 0.006, 0.052], shellMat, { lod: 1 });
  k.box([-0.016, 0.097, -0.002], [0.009, 0.005, 0.108], strapMat, { lod: 0 });
  k.box([0.021, 0.097, -0.002], [0.009, 0.005, 0.108], strapMat, { lod: 0 });

  // -X Belt loop tunnel (belt anchor runs along Z through [-0.028, 0.045, 0])
  k.box([-0.024, 0.068, 0], [0.016, 0.006, 0.058], strapMat, { lod: 1 });
  k.box([-0.024, 0.018, 0], [0.016, 0.006, 0.058], strapMat, { lod: 1 });
  k.box([-0.033, 0.018, 0], [0.006, 0.056, 0.058], strapMat, { lod: 1 });

  // Thumb-break retention strap arcing over top opening (-Z side) + snap stud
  k.box([0.0025, 0.099, -0.030], [0.046, 0.006, 0.024], strapMat, { lod: 1 });
  k.box([0.026, 0.062, -0.030], [0.005, 0.042, 0.022], strapMat, { lod: 1 });
  k.limb([0.027, 0.072, -0.030], [0.032, 0.072, -0.030], 0.0065, trimMat, { lod: 0, seg: Math.min(seg, 8) });

  // Sight channel ridge, molded trigger-guard contour & tension hardware (lod: 0)
  k.box([0.026, -0.030, 0.034], [0.005, 0.110, 0.014], strapMat, { lod: 0 });
  k.box([0.025, 0.010, -0.008], [0.004, 0.042, 0.030], strapMat, { lod: 0 });
  for (const ry of [-0.055, -0.020]) {
    k.limb([0.023, ry, -0.022], [0.029, ry, -0.022], 0.005, trimMat, { lod: 0, seg: 6 });
  }
  if (worn) {
    k.box([0.026, 0.020, 0.012], [0.003, 0.042, 0.022], 'tan', { lod: 0, skip: ['-x'] });
  }
}
