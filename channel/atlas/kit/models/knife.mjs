// Knife / cleaver / machete family (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = blade tip, +Y = cutting edge.
export const meta = {
  id: 'knife',
  kit: 2,
  group: 'weapon',
  title: 'Knife / cleaver / machete family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['combat', 'kitchen', 'cleaver', 'machete', 'bread'] },
    state: { list: ['new', 'worn'] },
    sheath: { bool: true },
  },
  defaults: { variant: 'combat', state: 'new', sheath: false, seed: 1 },
  anchors: ['grip_r', 'tip', 'strike'],
  samples: [
    { name: 'combat', variant: 'combat', state: 'new', seed: 1 },
    { name: 'kitchen', variant: 'kitchen', state: 'new', seed: 2 },
    { name: 'cleaver', variant: 'cleaver', state: 'new', seed: 3 },
    { name: 'machete', variant: 'machete', state: 'new', seed: 4 },
    { name: 'bread', variant: 'bread', state: 'new', seed: 5 },
    { name: 'combat in sheath', variant: 'combat', state: 'new', sheath: true, seed: 6 },
    { name: 'machete worn', variant: 'machete', state: 'worn', seed: 7 },
  ],
};

const HANDLE_CHOICES = {
  combat: ['gun_black', 'rubber', 'leather'],
  kitchen: ['wood_stock', 'gun_black', 'rubber'],
  cleaver: ['wood_stock', 'rubber', 'gun_black'],
  machete: ['rubber', 'wood_stock', 'gun_black'],
  bread: ['wood_stock', 'rubber', 'gun_black'],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';
  const handlePick = k.pick(HANDLE_CHOICES[p.variant] || ['gun_black', 'wood_stock', 'rubber'], 'handle material');
  const sheathMat = k.pick(['leather', 'olive', 'gun_black', 'canvas'], 'sheath material');
  const gripMat = worn && handlePick === 'wood_stock' ? 'wood' : worn && handlePick === 'gun_black' ? 'metal_dark' : handlePick;
  const bladeMat = worn ? 'metal' : 'blade';
  const metalMat = worn ? 'metal_dark' : 'gun_metal';
  const trimMat = worn ? 'metal_dark' : 'brass';

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('mount_belt', [0, 0, 0.06], [0, 0, 1], { up: [-1, 0, 0] });

  const ctx = { seg, worn, gripMat, bladeMat, metalMat, trimMat, sheathMat };
  ({ combat, kitchen, cleaver, machete, bread })[p.variant]?.(k, p, ctx);
}

// Oval contoured handle built from twin vertical-offset limbs so it reads as ergonomic, never a box
function drawHandle(k, z0, z1, rx, ry, mat, { seg, worn, trimMat, rings = 0, rivets = false, pommel = null, hook = false }) {
  const off = Math.max(0, ry - rx);
  if (off > 0.001) {
    k.limb([0, -off, z0], [0, -off, z1], rx, mat, { lod: 2, seg });
    k.limb([0, off, z0], [0, off, z1], rx, mat, { lod: 2, seg });
    k.box([0, -off, (z0 + z1) / 2], [rx * 1.9, off * 2, (z1 - z0) * 0.94], mat, { lod: 1 });
  } else {
    k.limb([0, 0, z0], [0, 0, z1], rx, mat, { lod: 2, seg });
  }
  if (hook) {
    // Smooth flared butt swell on machete handle
    k.limb([0, off * 0.5, z0 + 0.012], [0, off + rx * 0.95, z0 - 0.005], rx * 0.95, mat, { lod: 1, seg: Math.min(seg, 8), rEnd: rx * 1.1 });
  }
  if (rings > 0) {
    const step = (z1 - z0 - 0.02) / (rings + 1);
    for (let i = 1; i <= rings; i++) {
      if (worn && (i === 2 || i === 3)) continue; // replaced by field tape wrap when worn
      const z = z0 + 0.01 + i * step;
      k.limb([0, -off, z], [0, -off, z + 0.004], rx + 0.0014, 'rubber', { lod: 0, seg: Math.min(seg, 8) });
      if (off > 0.001) k.limb([0, off, z], [0, off, z + 0.004], rx + 0.0014, 'rubber', { lod: 0, seg: Math.min(seg, 8) });
    }
  }
  if (rivets) {
    const span = z1 - z0;
    for (const f of [0.22, 0.5, 0.78]) {
      k.limb([-rx - 0.0008, 0, z0 + span * f], [rx + 0.0008, 0, z0 + span * f], 0.0022, trimMat, { lod: 0, seg: 6 });
    }
  }
  if (pommel) {
    k.limb([0, -off * 0.5, z0 - 0.008], [0, -off * 0.5, z0 + 0.001], rx * 1.05, pommel, { lod: 1, seg: Math.min(seg, 8) });
    if (off > 0.001) k.limb([0, off * 0.5, z0 - 0.008], [0, off * 0.5, z0 + 0.001], rx * 1.05, pommel, { lod: 1, seg: Math.min(seg, 8) });
  }
  if (worn) {
    const zm = (z0 + z1) / 2;
    k.limb([0, -off, zm - 0.016], [0, -off, zm + 0.016], rx + 0.0016, 'canvas', { lod: 1, seg: Math.min(seg, 8) });
    if (off > 0.001) k.limb([0, off, zm - 0.016], [0, off, zm + 0.016], rx + 0.0016, 'canvas', { lod: 1, seg: Math.min(seg, 8) });
  }
}

// Convex side-profile blade with tapered cutting-edge bevel and flat worn patina
function drawBlade(k, spinePts, edgePts, thick, bladeMat, { worn, edgeSlot = 'blade', fuller = null }) {
  const fullPts = [...spinePts, ...edgePts];
  k.profile([0, 0, 0], fullPts, thick, bladeMat, { rotY: -90, lod: 2 });

  // Honed cutting-edge bevel: meets cleanly at the tip (edgePts[0]) and steps inward from interior edge points
  const minSpineY = Math.min(...spinePts.map((q) => q[1]));
  const bevelPts = [...edgePts];
  for (let i = edgePts.length - 1; i >= 1; i--) {
    const [z, y] = edgePts[i];
    bevelPts.push([z, Math.max(minSpineY + 0.002, y - 0.005)]);
  }
  if (bevelPts.length >= 4) {
    k.profile([0, 0, 0], bevelPts, Math.max(0.0025, thick - 0.001), edgeSlot, { rotY: -90, lod: 1 });
  }

  if (fuller) {
    const [fz0, fz1, fy] = fuller;
    k.limb([0, fy, fz0], [0, fy, fz1], thick * 0.52, 'metal_dark', { lod: 0, seg: 6 });
  }

  if (worn) {
    // Flat patina / oxidation patches along spine and mid-blade (no blobby cylinders)
    const [z0, y0] = spinePts[0];
    const [z1] = spinePts[spinePts.length - 1];
    const r0 = z0 + (z1 - z0) * 0.14;
    const r1 = z0 + (z1 - z0) * 0.44;
    k.profile([0, 0, 0], [
      [r0, y0],
      [r1, y0],
      [r1 - 0.008, y0 + 0.007],
      [r0 + 0.004, y0 + 0.008],
    ], thick + 0.0008, 'rust', { rotY: -90, lod: 1 });

    const s0 = z0 + (z1 - z0) * 0.54;
    const s1 = z0 + (z1 - z0) * 0.78;
    k.profile([0, 0, 0], [
      [s0, y0 + 0.002],
      [s1, y0 + 0.002],
      [s1 - 0.005, y0 + 0.009],
      [s0 + 0.005, y0 + 0.009],
    ], thick + 0.0006, 'metal_dark', { rotY: -90, lod: 0 });
  }
}

// Fitted sheath covering the blade from guard/bolster to tip, plus belt loop & belt anchor
function drawSheath(k, spinePts, edgePts, width, mat, trimMat, { hasGuard = false }) {
  const zMin = spinePts[0][0] + 0.001;
  const zTip = spinePts[spinePts.length - 1][0] + 0.008;
  const yMin = Math.min(...spinePts.map((q) => q[1])) - 0.003;
  const yMax = Math.max(...edgePts.map((q) => q[1])) + 0.005;
  const yTip = spinePts[spinePts.length - 1][1];
  const yFrontTop = Math.max(edgePts[0][1] + 0.005, Math.min(yMax, (edgePts[1]?.[1] ?? yTip) + 0.005));
  const pts = [
    [zMin, yMin],
    [zTip - 0.016, yMin],
    [zTip, yTip],
    [zTip - 0.014, yFrontTop],
    [zMin, yMax],
  ];
  k.profile([0, 0, 0], pts, width, mat, { rotY: -90, lod: 2 });

  // Throat collar at sheath mouth
  const throatH = yMax - yMin + 0.003;
  k.box([0, yMin - 0.0015, zMin + 0.008], [width + 0.0025, throatH, 0.016], trimMat, { lod: 1 });

  // Tip chape cap fitted around the tip profile
  const chapeTop = Math.min(yFrontTop, yTip + 0.012);
  const chapeBot = Math.max(yMin, yTip - 0.008);
  k.box([0, chapeBot, zTip - 0.011], [width + 0.002, Math.max(0.008, chapeTop - chapeBot), 0.018], trimMat, { lod: 0 });

  // Retaining snap strap over the grip base
  const strapZ = hasGuard ? zMin - 0.018 : zMin - 0.014;
  k.limb([-width * 0.52, -0.012, strapZ], [width * 0.52, -0.012, strapZ], 0.003, mat, { lod: 0, seg: 6 });
  k.limb([-width * 0.52, 0.012, strapZ], [width * 0.52, 0.012, strapZ], 0.003, mat, { lod: 0, seg: 6 });
  k.limb([width * 0.52, -0.012, strapZ], [width * 0.52, 0.012, strapZ], 0.003, mat, { lod: 0, seg: 6 });

  // Welt rivets along cutting-edge seam
  const nRiv = Math.max(3, Math.min(6, Math.round((zTip - zMin) / 0.06)));
  for (let i = 1; i <= nRiv; i++) {
    const f = i / (nRiv + 1);
    const rz = zMin + (zTip - zMin - 0.02) * f;
    const ry = yMax - 0.003;
    k.limb([-width * 0.52, ry, rz], [width * 0.52, ry, rz], 0.0022, trimMat, { lod: 0, seg: 6 });
  }

  // Belt loop on the -X face near the throat
  const loopZ = zMin + 0.026;
  const loopX = -width * 0.5 - 0.003;
  k.box([loopX, -0.006, loopZ], [0.004, 0.022, 0.024], mat, { lod: 1 });
  k.point('belt', [loopX - 0.002, 0.004, loopZ], [-1, 0, 0]);
}

function combat(k, p, { seg, worn, gripMat, bladeMat, metalMat, trimMat, sheathMat }) {
  // Total Z: -0.060 .. +0.240 (0.30 m); guard 0.030 × 0.036 m
  drawHandle(k, -0.052, 0.048, 0.0095, 0.0125, gripMat, { seg, worn, trimMat, rings: 4, pommel: metalMat });
  k.box([0, -0.018, 0.053], [0.030, 0.036, 0.009], metalMat, { lod: 2 });

  const spinePts = [
    [0.057, -0.011],
    [0.185, -0.011],
    [0.240, -0.002],
  ];
  const edgePts = [
    [0.240, -0.002],
    [0.215, 0.010],
    [0.175, 0.015],
    [0.057, 0.015],
  ];
  drawBlade(k, spinePts, edgePts, 0.0038, bladeMat, {
    worn,
    edgeSlot: 'blade',
    fuller: [0.072, 0.168, -0.003],
  });

  if (p.sheath) drawSheath(k, spinePts, edgePts, 0.013, sheathMat, metalMat, { hasGuard: true });
  k.point('tip', [0, -0.002, 0.240], [0, 0, 1]);
  k.point('strike', [0, 0.015, 0.145], [0, 1, 0]);
}

function kitchen(k, p, { seg, worn, gripMat, bladeMat, metalMat, trimMat, sheathMat }) {
  // Total Z: -0.060 .. +0.260 (0.32 m); chef blade heel height 0.040 m
  drawHandle(k, -0.058, 0.052, 0.0085, 0.011, gripMat, { seg, worn, trimMat, rivets: true });
  k.box([0, -0.012, 0.060], [0.012, 0.024, 0.016], metalMat, { lod: 1 });

  const spinePts = [
    [0.066, -0.012],
    [0.260, -0.009],
  ];
  const edgePts = [
    [0.260, -0.009],
    [0.228, 0.009],
    [0.170, 0.022],
    [0.105, 0.028],
    [0.068, 0.028],
  ];
  drawBlade(k, spinePts, edgePts, 0.003, bladeMat, { worn, edgeSlot: 'blade' });

  if (p.sheath) drawSheath(k, spinePts, edgePts, 0.011, sheathMat, metalMat, {});
  k.point('tip', [0, -0.009, 0.260], [0, 0, 1]);
  k.point('strike', [0, 0.024, 0.155], [0, 1, 0]);
}

function cleaver(k, p, { seg, worn, gripMat, bladeMat, metalMat, trimMat, sheathMat }) {
  // Total Z: -0.060 .. +0.260 (0.32 m); tall rectangular blade 0.090 m in Y
  drawHandle(k, -0.058, 0.056, 0.0072, 0.0115, gripMat, { seg, worn, trimMat, rivets: true });
  k.box([0, -0.013, 0.062], [0.012, 0.025, 0.012], metalMat, { lod: 1 });

  const spinePts = [
    [0.066, -0.014],
    [0.252, -0.014],
    [0.260, -0.004],
  ];
  const edgePts = [
    [0.260, 0.064],
    [0.246, 0.075],
    [0.066, 0.075],
  ];
  drawBlade(k, spinePts, edgePts, 0.0034, bladeMat, { worn, edgeSlot: 'blade' });

  // Butcher's hanging hole near the front-spine corner
  k.limb([-0.0024, 0.002, 0.236], [0.0024, 0.002, 0.236], 0.0055, 'gun_black', { lod: 0, seg: 8 });

  if (p.sheath) drawSheath(k, spinePts, edgePts, 0.011, sheathMat, metalMat, {});
  k.point('tip', [0, 0.030, 0.260], [0, 0, 1]);
  k.point('strike', [0, 0.075, 0.165], [0, 1, 0]);
}

function machete(k, p, { seg, worn, gripMat, bladeMat, metalMat, trimMat, sheathMat }) {
  // Total Z: -0.070 .. +0.550 (0.62 m); long blade widening toward the tip (0.060 m)
  drawHandle(k, -0.068, 0.072, 0.0072, 0.013, gripMat, { seg, worn, trimMat, rivets: true, hook: true });
  k.box([0, -0.013, 0.078], [0.012, 0.030, 0.012], metalMat, { lod: 1 });

  const spinePts = [
    [0.082, -0.014],
    [0.525, -0.012],
    [0.550, -0.002],
  ];
  const edgePts = [
    [0.550, -0.002],
    [0.535, 0.025],
    [0.495, 0.043],
    [0.420, 0.046],
    [0.082, 0.020],
  ];
  drawBlade(k, spinePts, edgePts, 0.0034, bladeMat, { worn, edgeSlot: 'blade' });

  if (p.sheath) drawSheath(k, spinePts, edgePts, 0.011, sheathMat, trimMat, {});
  k.point('tip', [0, -0.002, 0.550], [0, 0, 1]);
  k.point('strike', [0, 0.045, 0.420], [0, 1, 0]);
}

function bread(k, p, { seg, worn, gripMat, bladeMat, metalMat, trimMat, sheathMat }) {
  // Total Z: -0.060 .. +0.280 (0.34 m); long narrow serrated blade
  drawHandle(k, -0.058, 0.058, 0.0078, 0.011, gripMat, { seg, worn, trimMat, rivets: true });
  k.box([0, -0.011, 0.064], [0.011, 0.022, 0.012], metalMat, { lod: 1 });

  const spinePts = [
    [0.068, -0.011],
    [0.268, -0.011],
    [0.280, -0.002],
  ];
  const edgePts = [
    [0.280, 0.009],
    [0.266, 0.020],
    [0.068, 0.020],
  ];
  drawBlade(k, spinePts, edgePts, 0.0028, bladeMat, { worn, edgeSlot: 'blade' });

  // Serrated teeth along the +Y cutting edge at close-up (LOD0)
  for (let z = 0.074; z <= 0.260; z += 0.009) {
    k.gable([0, 0.020, z], [0.0026, 0.0028, 0.007], bladeMat, { lod: 0, ridge: 'x' });
  }

  if (p.sheath) drawSheath(k, spinePts, edgePts, 0.010, sheathMat, metalMat, {});
  k.point('tip', [0, 0.003, 0.280], [0, 0, 1]);
  k.point('strike', [0, 0.022, 0.170], [0, 1, 0]);
}
