// Keys, cards, locks (kit v2, docs/item-models.md): key_ring, key, car_fob, key_card, iron_keys.
// Frame: held item — origin = grip_r [0, 0, 0], +Y = up, thickness along Z.
export const meta = {
  id: 'keys',
  kit: 2,
  group: 'item',
  title: 'Keys, cards, locks',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['key_ring', 'key', 'car_fob', 'key_card', 'iron_keys'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'key_ring', state: 'new', seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'key ring (new)', variant: 'key_ring', state: 'new', seed: 1 },
    { name: 'single key (new)', variant: 'key', state: 'new', seed: 2 },
    { name: 'car key fob (new)', variant: 'car_fob', state: 'new', seed: 3 },
    { name: 'key card (new)', variant: 'key_card', state: 'new', seed: 4 },
    { name: 'iron keys (worn)', variant: 'iron_keys', state: 'worn', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [10, 4, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded choices made deterministically outside any LOD branch
  const ringKeyCount = k.int(3, 6, 'ring_keys');
  const ringHasTag = k.chance(0.75, 'ring_tag');
  const ringTagMat = k.pick(['plastic_blue', 'plastic_red', 'plastic_green', 'leather'], 'ring_tag_mat');
  const ringMat = worn ? 'metal' : k.pick(['chrome', 'metal'], 'ring_mat');

  const singleKeyMat = worn ? k.pick(['brass', 'metal_dark'], 'single_key_mat') : k.pick(['brass', 'chrome', 'metal'], 'single_key_mat');
  const singleBowShape = k.pick(['square', 'round', 'hex'], 'single_bow');
  const singleHasCap = k.chance(0.45, 'single_cap');
  const singleCapMat = k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow', 'rubber'], 'single_cap_mat');

  const fobHasBlade = k.chance(0.55, 'fob_blade');
  const fobBtnMat = k.pick(['gun_metal', 'plastic_white', 'rubber'], 'fob_btn_mat');

  const cardMat = worn
    ? k.pick(['tan', 'paper', 'plastic_white'], 'card_mat')
    : k.pick(['plastic_white', 'plastic_blue', 'plastic_green', 'plastic_yellow'], 'card_mat');
  const cardStripeMat = k.pick(['gun_black', 'plastic_blue', 'plastic_red'], 'card_stripe_mat');
  const cardHasClip = k.chance(0.6, 'card_clip');

  const ironKeyCount = k.int(3, 4, 'iron_keys');
  const ironMat = worn ? 'metal_dark' : k.pick(['gun_black', 'metal_dark'], 'iron_mat');

  const ctx = {
    seg, worn,
    ringKeyCount, ringHasTag, ringTagMat, ringMat,
    singleKeyMat, singleBowShape, singleHasCap, singleCapMat,
    fobHasBlade, fobBtnMat,
    cardMat, cardStripeMat, cardHasClip,
    ironKeyCount, ironMat,
  };

  ({
    key_ring: buildKeyRing,
    key: buildSingleKey,
    car_fob: buildCarFob,
    key_card: buildKeyCard,
    iron_keys: buildIronKeys,
  })[p.variant]?.(k, p, ctx);
}

// Helper: draw a closed loop of N k.limb segments in the X-Y plane around [cx, cy, cz]
function loopXY(k, cx, cy, cz, rx, ry, tubeR, n, mat, opts = {}) {
  const phase = opts.phase || 0;
  for (let i = 0; i < n; i++) {
    const a0 = phase + (i / n) * Math.PI * 2;
    const a1 = phase + ((i + 1) / n) * Math.PI * 2;
    k.limb(
      [cx + rx * Math.sin(a0), cy + ry * Math.cos(a0), cz],
      [cx + rx * Math.sin(a1), cy + ry * Math.cos(a1), cz],
      tubeR,
      mat,
      opts
    );
  }
}

// Helper: draw a polygon in X-Y plane extruded along Z by depthZ, rotated around pivot [px, py, pz] by degZ
function rotatedPlateXY(k, px, py, pz, degZ, ptsXY, depthZ, mat, o = {}) {
  const rad = (degZ * Math.PI) / 180;
  const cs = Math.cos(rad), sn = Math.sin(rad);
  const pts = ptsXY.map(([lx, ly]) => [px + lx * cs - ly * sn, py + lx * sn + ly * cs]);
  const ys = pts.map((q) => q[1]);
  const minY = Math.min(...ys);
  const relPts = pts.map(([x, y]) => [x, y - minY]);
  return k.profile([0, minY, pz], relPts, depthZ, mat, o);
}

// Helper: draw a single modern key (bow + collar + blade + teeth) hung from bow center [bx, by, bz] at angle degZ (0 = blade pointing -Y)
function drawFlatKey(k, bx, by, bz, degZ, {
  bladeLen = 0.038,
  bowW = 0.022,
  bowH = 0.020,
  thick = 0.0032,
  mat = 'brass',
  worn = false,
  capMat = null,
  bowShape = 'hex',
  teeth = [0.004, 0.006, 0.0035, 0.0065],
  seg = 8,
  drawSpine = true,
  bladeLod = 1,
  bowLod = 1,
  detailLod = 0,
}) {
  const rad = (degZ * Math.PI) / 180;
  const cs = Math.cos(rad), sn = Math.sin(rad);
  const tx = (lx, ly) => [bx + lx * cs - ly * sn, by + lx * sn + ly * cs];

  const spineW = 0.0052;
  const yCollarBot = -bowH * 0.5 - 0.004;
  const yTip = yCollarBot - bladeLen;
  if (drawSpine) {
    const spinePts = [
      [-spineW * 0.55, yCollarBot],
      [spineW * 0.45, yCollarBot],
      [spineW * 0.45, yTip + 0.004],
      [0.0, yTip],
      [-spineW * 0.55, yTip + 0.002],
    ];
    rotatedPlateXY(k, bx, by, bz, degZ, spinePts, thick, mat, { lod: bladeLod });
  }

  // Bow ring around [bx, by, bz] (true central keyring hole)
  const bowColor = capMat || mat;
  if (bowShape === 'square') {
    const hw = bowW * 0.5, hh = bowH * 0.5, bar = 0.0042;
    rotatedPlateXY(k, bx, by, bz, degZ, [[-hw, hh - bar], [hw, hh - bar], [hw, hh], [-hw, hh]], thick, bowColor, { lod: bowLod });
    rotatedPlateXY(k, bx, by, bz, degZ, [[-hw, -hh], [hw, -hh], [hw, -hh + bar], [-hw, -hh + bar]], thick, bowColor, { lod: bowLod });
    rotatedPlateXY(k, bx, by, bz, degZ, [[-hw, -hh + bar], [-hw + bar, -hh + bar], [-hw + bar, hh - bar], [-hw, hh - bar]], thick, bowColor, { lod: bowLod });
    rotatedPlateXY(k, bx, by, bz, degZ, [[hw - bar, -hh + bar], [hw, -hh + bar], [hw, hh - bar], [hw - bar, hh - bar]], thick, bowColor, { lod: bowLod });
  } else {
    const nSeg = k.lod >= 1 ? 4 : (bowShape === 'hex' ? 6 : 8);
    const rx = bowW * 0.42, ry = bowH * 0.42;
    for (let i = 0; i < nSeg; i++) {
      const a0 = (i / nSeg) * Math.PI * 2;
      const a1 = ((i + 1) / nSeg) * Math.PI * 2;
      const p0 = tx(rx * Math.sin(a0), ry * Math.cos(a0));
      const p1 = tx(rx * Math.sin(a1), ry * Math.cos(a1));
      k.limb([p0[0], p0[1], bz], [p1[0], p1[1], bz], thick * 0.65, bowColor, { lod: bowLod, seg: Math.min(seg, 6), caps: k.lod === 0 });
    }
  }

  // Collar / shoulder between bow and blade (detail at LOD0)
  rotatedPlateXY(
    k, bx, by, bz, degZ,
    [[-bowW * 0.36, -bowH * 0.5], [bowW * 0.36, -bowH * 0.5], [bowW * 0.30, yCollarBot], [-bowW * 0.30, yCollarBot]],
    thick + 0.0008,
    worn ? 'metal_dark' : mat,
    { lod: detailLod }
  );

  // Bitting teeth along +X edge of blade (stepped cuts, non-overlapping in Y)
  const step = (bladeLen - 0.007) / teeth.length;
  for (let i = 0; i < teeth.length; i++) {
    const ty0 = yCollarBot - 0.003 - i * step;
    const ty1 = ty0 - step * 0.72;
    const tw = teeth[i];
    const toothMat = worn && i === 1 ? 'metal_dark' : mat;
    rotatedPlateXY(
      k, bx, by, bz, degZ,
      [[spineW * 0.42, ty1], [spineW * 0.42 + tw, ty1 + step * 0.14], [spineW * 0.42 + tw, ty0 - step * 0.14], [spineW * 0.42, ty0]],
      thick,
      toothMat,
      { lod: detailLod }
    );
  }

  // Milled keyway warding rib on +Z face (narrow < 0.02 m)
  if (k.lod === 0) {
    rotatedPlateXY(
      k, bx, by, bz + thick * 0.45, degZ,
      [[-0.0014, yTip + 0.005], [0.0014, yTip + 0.005], [0.0014, yCollarBot - 0.001], [-0.0014, yCollarBot - 0.001]],
      0.0025,
      worn ? 'metal_dark' : mat,
      { lod: 0 }
    );
  }
}

// ---------------------------------------------------------------------------
// 1. key_ring: [0.07, 0.07, 0.02] — split steel ring + 3-6 seeded varied keys
// ---------------------------------------------------------------------------
function buildKeyRing(k, p, { seg, worn, ringKeyCount, ringHasTag, ringTagMat, ringMat }) {
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  const rRing = 0.0135;
  const tubeR = 0.0018;
  // Phase pi/6 puts flat horizontal edges at top (grip) and bottom (where keys hang)
  const phase = Math.PI / 6;
  loopXY(k, 0, 0, 0, rRing, rRing, tubeR, 6, ringMat, { lod: 2, seg: Math.min(seg, 8), caps: false, phase });

  // Smooth miter fill + second split-coil arc at LOD0
  if (k.lod === 0) {
    for (let i = 0; i < 6; i++) {
      const a = phase + (i / 6) * Math.PI * 2;
      k.ball([rRing * Math.sin(a), rRing * Math.cos(a), 0], tubeR * 0.96, ringMat, { lod: 0, detail: 0 });
    }
    for (let i = 0; i < 4; i++) {
      const a0 = phase + ((i + 0.5) / 6) * Math.PI * 2;
      const a1 = phase + ((i + 1.5) / 6) * Math.PI * 2;
      k.limb(
        [rRing * Math.sin(a0), rRing * Math.cos(a0), 0.002],
        [rRing * Math.sin(a1), rRing * Math.cos(a1), 0.002],
        tubeR * 0.85,
        ringMat,
        { lod: 0, seg: 6, caps: true }
      );
    }
  }

  const keySpecs = [
    { mat: 'brass', len: 0.036, bowW: 0.020, bowH: 0.018, shape: 'hex', cap: null, teeth: [0.0035, 0.0055, 0.003, 0.006] },
    { mat: 'chrome', len: 0.034, bowW: 0.019, bowH: 0.019, shape: 'round', cap: null, teeth: [0.005, 0.003, 0.006, 0.004] },
    { mat: 'metal', len: 0.036, bowW: 0.020, bowH: 0.018, shape: 'square', cap: 'plastic_red', teeth: [0.003, 0.006, 0.0045, 0.0055, 0.003] },
    { mat: 'brass', len: 0.029, bowW: 0.016, bowH: 0.015, shape: 'round', cap: null, teeth: [0.0045, 0.003, 0.005] },
    { mat: 'chrome', len: 0.035, bowW: 0.020, bowH: 0.017, shape: 'hex', cap: 'plastic_blue', teeth: [0.006, 0.0035, 0.005, 0.0035] },
    { mat: 'metal', len: 0.032, bowW: 0.018, bowH: 0.016, shape: 'square', cap: 'plastic_yellow', teeth: [0.004, 0.0055, 0.0035] },
  ];

  const totalSlots = ringKeyCount + (ringHasTag ? 1 : 0);
  const maxFan = totalSlots >= 5 ? 38 : 30;
  // Center key index supplies the clean LOD2 blade silhouette
  const centerIdx = Math.floor((ringKeyCount - 1) * 0.5);

  for (let i = 0; i < ringKeyCount; i++) {
    const spec = keySpecs[i % keySpecs.length];
    const t = totalSlots <= 1 ? 0.5 : i / (totalSlots - 1);
    const angle = i === centerIdx ? 0 : -maxFan + t * (2 * maxFan);
    const rad = (angle * Math.PI) / 180;
    // Bow sits at rRing + 0.004 so the split ring passes cleanly through the bow's keyring hole
    const bx = Math.sin(rad) * (rRing + 0.0035);
    const by = -Math.cos(rad) * (rRing + 0.0035);
    const bz = i === centerIdx ? 0 : ((i - (ringKeyCount - 1) * 0.5) / Math.max(1, ringKeyCount - 1)) * 0.012;
    const kMat = worn && i === 2 ? 'metal_dark' : spec.mat;

    if (i === centerIdx) {
      // Exact 12-tri LOD2 silhouette blade extending up to touch the bottom edge of the ring (no gap at LOD2)
      const yTopTouch = -rRing * Math.cos(phase) + 0.001;
      const yBotTip = by - spec.bowH * 0.5 - 0.004 - spec.len;
      const hBlade = yTopTouch - yBotTip;
      k.box([0, yBotTip, 0], [0.0054, hBlade, 0.003], kMat, { lod: 2 });
      // Molded plastic key-head cap covering the upper tang (0.018 x 0.016 m < 0.02 m -> no coplanar flag)
      const capCol = worn ? 'tan' : k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow'], 'center_cap');
      k.box([0, by - 0.009, 0], [0.018, 0.017, 0.0048], capCol, { lod: 1 });
    } else {
      drawFlatKey(k, bx, by, bz, angle, {
        bladeLen: spec.len,
        bowW: spec.bowW,
        bowH: spec.bowH,
        thick: 0.003,
        mat: kMat,
        worn,
        capMat: worn && spec.cap === 'plastic_blue' ? 'metal_dark' : spec.cap,
        bowShape: spec.shape,
        teeth: spec.teeth,
        seg,
        drawSpine: true,
        bladeLod: 1,
        bowLod: 1,
        detailLod: 0,
      });
    }
  }

  // Optional blank solid-colour key tag / leather fob on the outer right of the fan
  if (ringHasTag) {
    const tagAngle = maxFan;
    const rad = (tagAngle * Math.PI) / 180;
    const tx = Math.sin(rad) * (rRing + 0.015);
    const ty = -Math.cos(rad) * (rRing + 0.015);
    const tz = 0.005;
    rotatedPlateXY(
      k, tx, ty, tz, tagAngle,
      [[-0.008, -0.018], [0.008, -0.018], [0.009, 0.004], [0.005, 0.009], [-0.005, 0.009], [-0.009, 0.004]],
      0.0035,
      worn ? 'tan' : ringTagMat,
      { lod: 1 }
    );
    k.limb([tx - 0.002, ty + 0.006, tz - 0.002], [tx + 0.002, ty + 0.006, tz + 0.002], 0.0022, ringMat, { lod: 0, seg: 6 });
  }
}

// ---------------------------------------------------------------------------
// 2. key: [0.025, 0.06, 0.004] — single modern house/ignition key
// ---------------------------------------------------------------------------
function buildSingleKey(k, p, { seg, worn, singleKeyMat, singleBowShape, singleHasCap, singleCapMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);

  const mat = singleKeyMat;
  const bowMat = singleHasCap && !worn ? singleCapMat : mat;
  const thick = 0.0034;

  // Bow at top around y = 0 (open frame so keyring hole is visible even at LOD2)
  k.box([0, 0.0075, 0], [0.023, 0.0042, thick], bowMat, { lod: 2 });
  k.box([-0.0092, -0.0045, 0], [0.0045, 0.012, thick], bowMat, { lod: 2, skip: ['+y'] });
  k.box([0.0092, -0.0045, 0], [0.0045, 0.012, thick], bowMat, { lod: 2, skip: ['+y'] });
  k.box([0, -0.0095, 0], [0.022, 0.005, thick + 0.0006], mat, { lod: 2 });
  k.box([-0.001, -0.048, 0], [0.0056, 0.0385, 0.003], mat, { lod: 2, skip: ['+y'] });

  if (singleBowShape !== 'square') {
    k.box([-0.009, 0.0085, 0], [0.005, 0.0035, thick], bowMat, { lod: 1 });
    k.box([0.009, 0.0085, 0], [0.005, 0.0035, thick], bowMat, { lod: 1 });
  }
  if (singleBowShape === 'round') {
    loopXY(k, 0, 0.001, 0, 0.010, 0.008, 0.0022, Math.min(seg, 8), bowMat, { lod: 0, seg: 6, caps: false });
  }

  k.wedge([-0.001, -0.0505, 0], [0.0056, 0.0025, 0.003], mat, { lod: 1, high: '+y', rotY: 0 });

  const toothDepths = [0.004, 0.007, 0.0035, 0.0075, 0.005];
  for (let i = 0; i < toothDepths.length; i++) {
    const ty = -0.017 - i * 0.0065;
    const w = toothDepths[i];
    const tMat = worn && i === 2 ? 'metal_dark' : mat;
    k.box([0.0018 + w * 0.5, ty, 0], [w, 0.0042, 0.003], tMat, { lod: 1, skip: ['-x'] });
  }

  k.box([-0.001, -0.046, 0.0012], [0.0026, 0.035, 0.0025], worn ? 'metal_dark' : mat, { lod: 0 });
  if (worn) {
    k.box([-0.005, -0.008, 0.0011], [0.007, 0.004, 0.0026], 'metal_dark', { lod: 0 });
  }
}

// ---------------------------------------------------------------------------
// 3. car_fob: [0.035, 0.07, 0.015] — automotive remote fob + key loop / stub blade
// ---------------------------------------------------------------------------
function buildCarFob(k, p, { seg, worn, fobHasBlade, fobBtnMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);

  const shellMat = worn ? 'gun_metal' : 'plastic_black';
  const trimMat = worn ? 'metal_dark' : 'chrome';

  // Sculpted 8-point tapered fob housing (28 tris at LOD2)
  const bodyPts = fobHasBlade
    ? [[-0.013, -0.010], [0.013, -0.010], [0.017, 0.004], [0.017, 0.022], [0.012, 0.032], [-0.012, 0.032], [-0.017, 0.022], [-0.017, 0.004]]
    : [[-0.012, -0.026], [0.012, -0.026], [0.017, -0.010], [0.017, 0.018], [0.012, 0.030], [-0.012, 0.030], [-0.017, 0.018], [-0.017, -0.010]];
  const bodyYs = bodyPts.map((q) => q[1]);
  const minY = Math.min(...bodyYs);
  k.profile([0, minY, 0], bodyPts.map(([x, y]) => [x, y - minY]), 0.013, shellMat, { lod: 2 });

  if (fobHasBlade) {
    k.box([0, -0.038, 0], [0.007, 0.028, 0.0032], trimMat, { lod: 2 });
    k.box([0, -0.035, 0.0012], [0.003, 0.022, 0.0025], 'gun_black', { lod: 0 });
    k.box([0, -0.0125, 0], [0.016, 0.004, 0.014], trimMat, { lod: 1 });
  } else {
    // Open keyring loop at bottom (2 side posts + crossbar = U-loop)
    k.box([0, -0.035, 0], [0.016, 0.004, 0.005], trimMat, { lod: 2 });
    k.box([-0.006, -0.031, 0], [0.004, 0.006, 0.005], trimMat, { lod: 1 });
    k.box([0.006, -0.031, 0], [0.004, 0.006, 0.005], trimMat, { lod: 1 });
  }

  // Chrome side rails framing the fob body (LOD1)
  const railBot = fobHasBlade ? -0.006 : -0.022;
  const railH = fobHasBlade ? 0.032 : 0.046;
  k.box([-0.0162, railBot, 0], [0.0032, railH, 0.010], trimMat, { lod: 1 });
  k.box([0.0162, railBot, 0], [0.0032, railH, 0.010], trimMat, { lod: 1 });

  // 3 proud tactile buttons on +Z front face (each <= 0.015 m wide -> zero coplanar overlap)
  const btnYBase = fobHasBlade ? 0.002 : -0.010;
  k.box([0, btnYBase + 0.018, 0.0068], [0.015, 0.009, 0.0035], fobBtnMat, { lod: 1 });
  k.box([0, btnYBase + 0.006, 0.0068], [0.015, 0.009, 0.0035], fobBtnMat, { lod: 1 });
  k.box([0, btnYBase - 0.006, 0.0068], [0.012, 0.008, 0.0035], worn ? 'metal_dark' : 'plastic_red', { lod: 1 });

  // Tactile raised dot & LED window at LOD0
  k.box([0, btnYBase + 0.029, 0.0066], [0.0032, 0.0032, 0.0028], worn ? 'metal_dark' : 'light_red', { lod: 0 });
  k.box([0, btnYBase + 0.0215, 0.0080], [0.005, 0.0025, 0.0026], trimMat, { lod: 0 });

  if (fobHasBlade) {
    loopXY(k, 0, 0.0335, 0, 0.0055, 0.0045, 0.0018, Math.min(seg, 6), trimMat, { lod: 0, seg: 6, caps: false });
  }
  if (worn) {
    k.box([-0.008, btnYBase + 0.008, 0.006], [0.006, 0.008, 0.0026], 'metal_dark', { lod: 0 });
  }
}

// ---------------------------------------------------------------------------
// 4. key_card: [0.054, 0.086, 0.002] — blank RFID/access badge (no text!)
// ---------------------------------------------------------------------------
function buildKeyCard(k, p, { seg, worn, cardMat, cardStripeMat, cardHasClip }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);

  const w = 0.054, d = 0.003;
  // Build cleanly around top slot-punch hole (42 tris at LOD2, zero overlapping faces)
  k.box([0, -0.043, 0], [w, 0.073, d], cardMat, { lod: 2 });
  k.box([-0.018, 0.030, 0], [0.018, 0.008, d], cardMat, { lod: 2, skip: ['+y', '-y'] });
  k.box([0.018, 0.030, 0], [0.018, 0.008, d], cardMat, { lod: 2, skip: ['+y', '-y'] });
  k.box([0, 0.038, 0], [w, 0.005, d], cardMat, { lod: 2 });

  // Magnetic stripe ONLY on back (-Z): 0.0025 m thick centered at z = -0.0007 (-0.00195 to +0.00055, hidden inside +Z)
  k.box([0, 0.013, -0.0007], [w, 0.010, 0.0025], 'gun_black', { lod: 1 });

  // Gold brass RFID/smart chip pad on +Z front face (0.011 × 0.009 m < 0.02 m)
  k.box([-0.012, -0.005, 0.0009], [0.011, 0.009, 0.0026], worn ? 'metal_dark' : 'brass', { lod: 1 });

  // Blank solid-colour accent strip near bottom of front (+Z) face (h = 0.005 m < 0.02 m)
  k.box([0, -0.035, 0.0007], [w, 0.005, 0.0025], cardStripeMat, { lod: 0 });

  // Optional chrome lanyard strap clip looped through the top slot punch
  if (cardHasClip) {
    const clipMat = worn ? 'metal_dark' : 'chrome';
    k.box([0, 0.034, 0], [0.010, 0.011, 0.0046], clipMat, { lod: 1 });
    loopXY(k, 0, 0.046, 0, 0.0055, 0.0038, 0.0015, Math.min(seg, 6), clipMat, { lod: 0, seg: 6, caps: false });
  }

  if (worn) {
    k.box([0.022, -0.040, 0.0004], [0.009, 0.009, 0.0032], 'soot', { lod: 0 });
  }
}

// ---------------------------------------------------------------------------
// 5. iron_keys: [0.12, 0.16, 0.02] — heavy forged warden's D-ring + 3-4 skeleton keys
// ---------------------------------------------------------------------------
function buildIronKeys(k, p, { seg, worn, ironKeyCount, ironMat }) {
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  const rArch = 0.032;
  const tubeR = 0.0046;
  const yBar = -0.028;

  // Heavy forged D-ring: 4-segment semicircular top arch + straight crossbar = 40 tris at LOD2
  for (let i = 0; i < 4; i++) {
    const a0 = -Math.PI * 0.5 + (i / 4) * Math.PI;
    const a1 = -Math.PI * 0.5 + ((i + 1) / 4) * Math.PI;
    k.limb(
      [rArch * Math.sin(a0), yBar + rArch * Math.cos(a0), 0],
      [rArch * Math.sin(a1), yBar + rArch * Math.cos(a1), 0],
      tubeR,
      ironMat,
      { lod: 2, seg: Math.min(seg, 8), caps: false }
    );
  }
  k.limb([-rArch, yBar, 0], [rArch, yBar, 0], tubeR, ironMat, { lod: 2, seg: Math.min(seg, 8), caps: false });

  // Forged collar clasp & subtle rubbed metal knuckles at LOD0
  if (k.lod === 0) {
    for (let i = 0; i <= 4; i++) {
      const a = -Math.PI * 0.5 + (i / 4) * Math.PI;
      k.ball([rArch * Math.sin(a), yBar + rArch * Math.cos(a), 0], tubeR * 0.98, ironMat, { lod: 0, detail: 0 });
    }
    k.box([0.021, yBar - 0.005, 0], [0.011, 0.011, 0.011], worn ? 'rust' : 'gun_metal', { lod: 0 });
  }

  // 3-4 detailed antique skeleton/warded keys hanging along the crossbar
  // Index 1 sits straight at x=0, angle=0, z=0 and supplies the clean LOD2 silhouette stem + bit (16 tris -> 56 tris total at LOD2)
  const specs = [
    { x: -0.019, angle: -15, len: 0.088, bowRx: 0.012, bowRy: 0.014, bitW: 0.016, bitSide: -1, z: -0.004 },
    { x: 0.0, angle: 0, len: 0.092, bowRx: 0.013, bowRy: 0.015, bitW: 0.017, bitSide: 1, z: 0.0 },
    { x: 0.019, angle: 15, len: 0.085, bowRx: 0.012, bowRy: 0.014, bitW: 0.015, bitSide: 1, z: -0.003 },
    { x: -0.008, angle: 7, len: 0.078, bowRx: 0.011, bowRy: 0.012, bitW: 0.014, bitSide: -1, z: 0.005 },
  ];

  for (let i = 0; i < ironKeyCount; i++) {
    const s = specs[i];
    const rad = (s.angle * Math.PI) / 180;
    const cs = Math.cos(rad), sn = Math.sin(rad);
    const pt = (lx, ly) => [s.x + lx * cs - ly * sn, yBar + lx * sn + ly * cs, s.z];
    const keyMat = worn && i % 2 === 1 ? 'rust' : (i === 0 && !worn ? 'gun_metal' : ironMat);
    const isHeroCenter = i === 1;

    // Oval forged bow hanging on crossbar
    const bowSeg = k.lod >= 1 ? 4 : 6;
    for (let j = 0; j < bowSeg; j++) {
      const a0 = (j / bowSeg) * Math.PI * 2;
      const a1 = ((j + 1) / bowSeg) * Math.PI * 2;
      const p0 = pt(s.bowRx * Math.sin(a0), -s.bowRy + s.bowRy * Math.cos(a0));
      const p1 = pt(s.bowRx * Math.sin(a1), -s.bowRy + s.bowRy * Math.cos(a1));
      k.limb(p0, p1, 0.0032, keyMat, { lod: 1, seg: 4, caps: k.lod === 0 });
    }

    // Long cylindrical stem (hero center key starts right at the crossbar so LOD2 has zero floating gap)
    const yCollar = -s.bowRy * 2 - 0.004;
    const yTip = yCollar - s.len;
    k.limb(
      pt(0, isHeroCenter ? 0 : yCollar),
      pt(0, yTip),
      0.0042,
      keyMat,
      isHeroCenter ? { lod: 2, seg: 4, caps: false } : { lod: 1, seg: Math.min(seg, 6), caps: true }
    );

    // Turned collar bead & finial tip knob at LOD0
    if (k.lod === 0) {
      k.ball(pt(0, yCollar - 0.005), 0.0062, worn ? 'metal' : 'gun_metal', { lod: 0, detail: 0 });
      k.ball(pt(0, yTip), 0.0052, keyMat, { lod: 0, detail: 0 });
    }

    // Intricate L-warded bit near the tip (hero center key supplies simple LOD2 bit wedge)
    const [bx, by] = pt(0, yTip + 0.010);
    const dir = s.bitSide;
    if (isHeroCenter) {
      k.wedge([bx + 0.009, by - 0.006, 0], [0.016, 0.014, 0.005], keyMat, { lod: 2, high: '-x' });
    } else {
      rotatedPlateXY(
        k, bx, by, s.z, s.angle,
        [[0, -0.008], [dir * s.bitW, -0.008], [dir * s.bitW, -0.002], [dir * s.bitW * 0.45, -0.002], [dir * s.bitW * 0.45, 0.008], [0, 0.008]],
        0.005,
        keyMat,
        { lod: 1 }
      );
    }
    if (k.lod === 0) {
      rotatedPlateXY(
        k, bx, by, s.z, s.angle,
        [[dir * s.bitW * 0.45, 0.003], [dir * s.bitW, 0.003], [dir * s.bitW, 0.009], [dir * s.bitW * 0.45, 0.009]],
        0.005,
        worn ? 'rust' : 'metal',
        { lod: 0 }
      );
    }
  }
}
