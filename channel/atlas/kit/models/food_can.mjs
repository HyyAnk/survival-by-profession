// Food cans, biscuit tins, glass jars, and shrink-wrapped 6-can trays (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], +Y up (upright), +Z forward.
export const meta = {
  id: 'food_can',
  kit: 2,
  group: 'item',
  title: 'Cans, tins and jars',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['can', 'can_tall', 'tin_box', 'jar', 'can_tray'] },
    state: { list: ['closed', 'open', 'empty', 'dented'] },
  },
  defaults: { variant: 'can', state: 'closed', seed: 1 },
  anchors: ['grip_r', 'top'],
  samples: [
    { name: 'can, closed', variant: 'can', state: 'closed', seed: 1 },
    { name: 'can tall, dented', variant: 'can_tall', state: 'dented', seed: 2 },
    { name: 'tin box, open', variant: 'tin_box', state: 'open', seed: 3 },
    { name: 'jar, closed', variant: 'jar', state: 'closed', seed: 4 },
    { name: 'can tray, closed', variant: 'can_tray', state: 'closed', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: undersides may sit at or below y = 0 and must remain closed solids
  const seg = [16, 10, 6][k.lod];
  const labelMat = k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow', 'plastic_green', 'accent'], 'label colour');
  const contentsMat = k.pick(['plastic_red', 'tan', 'liquid_dark', 'plastic_yellow'], 'contents colour');
  const tinMat = k.pick(['plastic_red', 'plastic_blue', 'olive', 'plastic_yellow', 'accent'], 'tin colour');
  const jarContents = k.pick(['liquid_fuel', 'tan', 'plastic_red', 'liquid_dark'], 'jar contents');
  const jarCap = k.pick(['brass', 'plastic_red', 'plastic_black', 'metal_dark'], 'jar cap');
  const ctx = { seg, labelMat, contentsMat, tinMat, jarContents, jarCap };
  ({
    can: (kk, pp) => buildCan(kk, pp, ctx, 0.11, 4),
    can_tall: (kk, pp) => buildCan(kk, pp, ctx, 0.15, 6),
    tin_box: (kk, pp) => buildTinBox(kk, pp, ctx),
    jar: (kk, pp) => buildJar(kk, pp, ctx),
    can_tray: (kk, pp) => buildCanTray(kk, pp, ctx),
  })[p.variant]?.(k, p);
}

// Shared round tin can builder (used by `can`, `can_tall`, and inside `can_tray`)
function drawCanBody(k, cx, y0, cz, r, h, state, { seg, labelMat, contentsMat, ribCount = 4, includeJoint = false, inTray = false }) {
  const y1 = y0 + h;
  const isOpen = state === 'open' || state === 'empty';
  const isEmpty = state === 'empty';
  const isDented = state === 'dented';
  const metalBody = isEmpty || isDented ? 'metal' : 'blade';
  const rimMat = isEmpty ? 'metal_dark' : 'chrome';
  const bandMat = isEmpty ? 'paper' : labelMat;
  const rRim = r + 0.0028;
  const rLabel = r + 0.0012;
  const rimH = 0.005;
  const bodyTop = y1 - rimH;
  const detailLod = inTray ? 1 : 2;
  const bodySeg = (!inTray && isDented && k.lod === 2) ? 4 : seg;
  const bodyCaps = !inTray || k.lod < 2;

  if (isDented && !inTray) {
    // Three-segment dented profile: lower intact, middle crushed inward, upper slightly skewed
    const yA = y0 + h * 0.34, yB = y0 + h * 0.70;
    const dx = -0.0045, dz = 0.003;
    k.limb([cx, y0, cz], [cx, yA, cz], r, metalBody, { lod: 2, seg: bodySeg, caps: true });
    k.limb([cx, yA, cz], [cx + dx, yB, cz + dz], r * 0.94, metalBody, { lod: 2, seg: bodySeg, rEnd: r * 0.86, caps: false });
    k.limb([cx + dx, yB, cz + dz], [cx + dx * 0.5, bodyTop, cz + dz * 0.5], r * 0.88, metalBody, { lod: 2, seg: bodySeg, rEnd: r, caps: true });
    // Label band following the dented mid-section
    k.limb([cx, y0 + h * 0.16, cz], [cx + dx * 0.85, y0 + h * 0.80, cz + dz * 0.85], rLabel, bandMat, { lod: 2, seg: bodySeg, rEnd: rLabel * 0.92, caps: false });
    // Subtle dark crease band across the crushed waist
    k.limb([cx + dx * 0.7, yA + 0.006, cz + dz * 0.7], [cx + dx, yB - 0.006, cz + dz], r * 0.87, 'metal_dark', { lod: 0, seg: Math.min(seg, 10), caps: false });
  } else {
    // Solid cylindrical body (always capped on standalone cans so LOD2 stays a closed solid)
    const tx = (isDented && inTray) ? -0.004 : 0;
    const tz = (isDented && inTray) ? 0.003 : 0;
    const rTop = (isDented && inTray) ? r * 0.90 : r;
    k.limb([cx, y0 + 0.001, cz], [cx + tx, bodyTop, cz + tz], r, metalBody, { lod: 2, seg: bodySeg, rEnd: rTop, caps: bodyCaps });
    // Solid-colour label band
    const lbl0 = y0 + rimH + (isEmpty ? 0.022 : 0.011);
    const lbl1 = y1 - rimH - (isEmpty ? 0.026 : 0.011);
    if (lbl1 > lbl0 + 0.01) {
      k.limb([cx, lbl0, cz], [cx + tx * 0.7, lbl1, cz + tz * 0.7], rLabel, bandMat, { lod: detailLod, seg: bodySeg, rEnd: isDented ? rLabel * 0.93 : rLabel, caps: false });
    }
  }

  // Top & bottom rolled seamed rims (always present at LOD2 on standalone cans so they read as cans)
  const topDx = isDented ? (inTray ? -0.004 : -0.0022) : 0;
  const topDz = isDented ? (inTray ? 0.003 : 0.0015) : 0;
  k.limb([cx, y0, cz], [cx, y0 + rimH, cz], rRim, rimMat, { lod: inTray ? 0 : 2, seg: bodySeg, caps: false });
  k.limb([cx + topDx, y1 - rimH, cz + topDz], [cx + topDx, y1, cz + topDz], isDented && inTray ? rRim * 0.92 : rRim, rimMat, { lod: detailLod, seg: bodySeg, caps: false });

  // Stamped corrugation ribs (exposed near rims + clearly raised through the label)
  if (!isDented) {
    if (!inTray) {
      k.limb([cx, y0 + rimH + 0.003, cz], [cx, y0 + rimH + 0.0065, cz], r + 0.0020, metalBody, { lod: 1, seg, caps: false });
      k.limb([cx, y1 - rimH - 0.0065, cz], [cx, y1 - rimH - 0.003, cz], r + 0.0020, metalBody, { lod: 1, seg, caps: false });
    }
    const maxRibs = inTray ? 2 : ribCount;
    for (let i = 0; i < maxRibs; i++) {
      const ry = y0 + h * (0.30 + (i / Math.max(1, maxRibs - 1)) * 0.40);
      k.limb([cx, ry - 0.0020, cz], [cx, ry + 0.0020, cz], rLabel + 0.0018, bandMat, { lod: 0, seg, caps: false });
    }
  }

  // Interior contents / dark cavity right under the top rim
  if (!inTray) {
    const innerMat = isEmpty ? 'gun_black' : contentsMat;
    k.limb([cx + topDx, bodyTop - 0.0025, cz + topDz], [cx + topDx, bodyTop + 0.0005, cz + topDz], r - 0.0015, innerMat, { lod: 1, seg, caps: true });
  }

  // Hinged lid + concentric stamped ridge + pull-tab
  const drawLidParts = () => {
    const lidLod = inTray ? 0 : 1;
    k.limb([cx + topDx, y1 - 0.0032, cz + topDz], [cx + topDx, y1 - 0.0008, cz + topDz], (isDented && inTray ? r * 0.90 : r) - 0.001, rimMat, { lod: lidLod, seg, caps: true });
    if (!inTray) {
      k.limb([cx + topDx, y1 - 0.0008, cz + topDz], [cx + topDx, y1 + 0.0004, cz + topDz], r * 0.68, metalBody, { lod: 0, seg, caps: false });
    }
    k.box([cx + topDx, y1 + 0.0004, cz + topDz + r * 0.44], [0.011, 0.0026, 0.016], rimMat, { lod: 0 });
  };

  if (includeJoint) {
    k.joint('lid', {
      pivot: [cx + topDx, y1 - 0.0015, cz + topDz - (r - 0.003)],
      axis: [-1, 0, 0],
      kind: 'hinge',
      min: 0,
      max: 110,
      rest: isOpen ? (isEmpty ? 105 : 92) : 0,
    }, drawLidParts);
  } else {
    drawLidParts();
  }
}

function buildCan(k, p, ctx, h, ribCount) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  k.point('top', [0, h * 0.5, 0], [0, 1, 0]);
  drawCanBody(k, 0, -h * 0.5, 0, 0.0353, h, p.state, {
    seg: ctx.seg,
    labelMat: ctx.labelMat,
    contentsMat: ctx.contentsMat,
    ribCount,
    includeJoint: true,
  });
}

// Square chamfered biscuit / ration tin box: 0.22 × 0.08 × 0.22
function buildTinBox(k, p, ctx) {
  const w = 0.22, h = 0.08, d = 0.22;
  const cx = -w * 0.5; // grip_r at [0, 0, 0] sits on the +X right-hand rim
  const y0 = -h * 0.5;
  const isOpen = p.state === 'open' || p.state === 'empty';
  const isEmpty = p.state === 'empty';
  const isDented = p.state === 'dented';
  const bodyMat = isEmpty ? 'metal' : ctx.tinMat;
  const trimMat = isEmpty ? 'metal_dark' : 'chrome';

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [-w, 0, 0], [0, 0, 1], [-1, 0, 0]);
  k.point('top', [cx, y0 + h, 0], [0, 1, 0]);

  const chamfer = (cw, cd, ch = 0.018, ox = 0, oz = 0) => {
    const x0 = cx - cw / 2 + ox, x1 = cx + cw / 2 + ox, z0 = -cd / 2 + oz, z1 = cd / 2 + oz;
    return [
      [x0 + ch, z0], [x1 - ch, z0],
      [x1, z0 + ch], [x1, z1 - ch],
      [x1 - ch, z1], [x0 + ch, z1],
      [x0, z1 - ch], [x0, z0 + ch],
    ];
  };

  // Main tin body (stops below lid rim)
  const bodyH = 0.064;
  k.poly(chamfer(w, d), y0, bodyH, bodyMat, { lod: 2 });
  // Rolled bottom rim bead
  k.poly(chamfer(w + 0.005, d + 0.005), y0, 0.005, trimMat, { lod: 1 });
  // Solid-colour side label band
  k.poly(chamfer(w + 0.003, d + 0.003), y0 + 0.014, 0.032, isEmpty ? 'paper' : ctx.labelMat, { lod: 1 });

  // Inner top cavity / biscuits (visible when open or empty)
  const cavityH = 0.006;
  const innerMat = isEmpty ? 'metal_dark' : 'tan';
  k.poly(chamfer(w - 0.024, d - 0.024, 0.014), y0 + bodyH - 0.003, cavityH, innerMat, { lod: 1 });
  if (!isEmpty) {
    // Stacked biscuits / ration packs inside the tin at LOD0
    for (const bx of [-0.045, 0.045]) {
      for (const bz of [-0.045, 0.045]) {
        k.limb([cx + bx, y0 + bodyH, bz], [cx + bx, y0 + bodyH + 0.007, bz], 0.028, 'cardboard', { lod: 0, seg: 8, caps: true });
      }
    }
  }

  // Front latch & rear hinge knuckles
  k.box([cx, y0 + bodyH - 0.010, d * 0.5 + 0.002], [0.028, 0.010, 0.005], trimMat, { lod: 0 });
  for (const hx of [-0.055, 0.055]) {
    k.box([cx + hx, y0 + bodyH, -d * 0.5 - 0.002], [0.016, 0.008, 0.005], trimMat, { lod: 0 });
  }

  if (isDented) {
    // Corner dent plate on front-right corner
    k.box([cx + w * 0.42, y0 + 0.022, d * 0.42], [0.036, 0.030, 0.036], 'metal_dark', { lod: 0, rotY: 25 });
  }

  // Hinged overhanging tin lid on -Z back edge
  k.joint('lid', {
    pivot: [cx, y0 + bodyH + 0.002, -d * 0.5],
    axis: [-1, 0, 0],
    kind: 'hinge',
    min: 0,
    max: 110,
    rest: isOpen ? 95 : (isDented ? 6 : 0),
  }, () => {
    const lidY = y0 + bodyH + 0.001;
    const ox = isDented ? -0.004 : 0, oz = isDented ? 0.004 : 0;
    k.poly(chamfer(w + 0.008, d + 0.008, 0.019, ox, oz), lidY, 0.012, trimMat, { lod: 2 });
    k.poly(chamfer(w - 0.036, d - 0.036, 0.014, ox, oz), lidY + 0.012, 0.003, bodyMat, { lod: 1 });
  });
}

// Clear glass food jar with visible contents, solid-colour label band, and hinged flip-clamp lid: 0.08 × 0.12 × 0.08
function buildJar(k, p, ctx) {
  const h = 0.12, y0 = -h * 0.5, y1 = h * 0.5;
  const r = 0.0385;
  const isOpen = p.state === 'open' || p.state === 'empty';
  const isEmpty = p.state === 'empty';
  const isDented = p.state === 'dented';
  const seg = k.lod === 2 ? 5 : ctx.seg;

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);
  k.point('top', [0, y1, 0], [0, 1, 0]);

  // Visible contents inside clear glass (full when closed, ~65% when open, none when empty)
  if (!isEmpty) {
    const fillTop = isOpen ? y0 + 0.056 : y0 + 0.086;
    k.limb([0, y0 + 0.006, 0], [0, fillTop, 0], r - 0.004, ctx.jarContents, { lod: 1, seg, caps: true });
  } else {
    // Faint bottom residue ring when empty
    k.limb([0, y0 + 0.006, 0], [0, y0 + 0.010, 0], r - 0.005, ctx.jarContents, { lod: 0, seg, caps: true });
  }

  // Outer clear glass jar: base, belly, tapered shoulder, neck (closed solid at LOD2 too)
  k.limb([0, y0, 0], [0, y0 + 0.009, 0], r - 0.003, 'glass_clear', { lod: 1, seg, rEnd: r, caps: true });
  k.limb([0, y0 + 0.007, 0], [0, y0 + 0.082, 0], r, 'glass_clear', { lod: 2, seg, caps: true });
  k.limb([0, y0 + 0.082, 0], [0, y0 + 0.100, 0], r, 'glass_clear', { lod: 2, seg, rEnd: 0.029, caps: false });
  k.limb([0, y0 + 0.100, 0], [0, y0 + 0.108, 0], 0.029, 'glass_clear', { lod: 1, seg, caps: false });

  // Solid-colour label band
  const bandMat = isEmpty ? 'paper' : ctx.labelMat;
  const lbl0 = isEmpty ? y0 + 0.032 : y0 + 0.024;
  const lbl1 = isEmpty ? y0 + 0.062 : y0 + 0.070;
  k.limb([0, lbl0, 0], [0, lbl1, 0], r + 0.0012, bandMat, { lod: 2, seg, caps: false });

  // Neck wire clamp collar + front clasp
  k.limb([0, y0 + 0.098, 0], [0, y0 + 0.102, 0], 0.0315, 'chrome', { lod: 0, seg: Math.min(seg, 12), caps: false });

  // Hinged lid on the -Z rear lip
  k.joint('lid', {
    pivot: [0, y0 + 0.104, -0.030],
    axis: [-1, 0, 0],
    kind: 'hinge',
    min: 0,
    max: 110,
    rest: isOpen ? (isEmpty ? 105 : 94) : 0,
  }, () => {
    const capMat = isDented ? 'metal_dark' : ctx.jarCap;
    const dx = isDented ? 0.003 : 0, dy = isDented ? -0.002 : 0;
    k.limb([dx, y0 + 0.102 + dy, 0], [dx, y1 + dy, 0], 0.0335, capMat, { lod: 2, seg, caps: true });
    k.limb([dx, y0 + 0.102 + dy, 0], [dx, y0 + 0.106 + dy, 0], 0.0348, capMat, { lod: 0, seg, caps: false });
    if (isDented) {
      k.box([0.014, y1 - 0.004, 0.012], [0.018, 0.005, 0.018], 'rust', { lod: 0, rotY: 20 });
    }
  });
}

// Cardboard tray holding 6 cans (3×2) under glass_clear shrink film: 0.24 × 0.12 × 0.16
function buildCanTray(k, p, ctx) {
  const w = 0.24, h = 0.12, d = 0.16;
  const cx = -w * 0.5; // grip_r at [0, 0, 0] sits on the +X side of the tray
  const y0 = -h * 0.5;
  const isOpen = p.state === 'open' || p.state === 'empty';
  const isEmpty = p.state === 'empty';
  const isDented = p.state === 'dented';
  const traySeg = [10, 6, 4][k.lod];

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [-w, 0, 0], [0, 0, 1], [-1, 0, 0]);
  k.point('top', [cx, y0 + h, 0], [0, 1, 0]);

  const trayH = 0.036;
  if (isEmpty) {
    // Hollow open cardboard tray when empty
    k.box([cx, y0, 0], [w, 0.004, d], 'cardboard', { lod: 2 });
    k.box([cx, y0 + 0.004, d * 0.5 - 0.002], [w, trayH - 0.004, 0.004], 'cardboard', { lod: 2, skip: ['-y'] });
    k.box([cx, y0 + 0.004, -d * 0.5 + 0.002], [w, trayH - 0.004, 0.004], 'cardboard', { lod: 2, skip: ['-y'] });
    k.box([cx - w * 0.5 + 0.002, y0 + 0.004, 0], [0.004, trayH - 0.004, d - 0.008], 'cardboard', { lod: 2, skip: ['-y'] });
    k.box([cx + w * 0.5 - 0.002, y0 + 0.004, 0], [0.004, trayH - 0.004, d - 0.008], 'cardboard', { lod: 2, skip: ['-y'] });
  } else {
    // Cardboard tray holding 6 cans (3×2 grid)
    k.box([cx, y0, 0], [w, trayH, d], 'cardboard', { lod: 2, skip: ['+y'] });
    // Corrugated tray rim accent at LOD0 (narrow 6 mm tall strip so zero coplanar overlap)
    k.box([cx, y0 + trayH - 0.006, 0], [w + 0.004, 0.006, d + 0.004], 'tan', { lod: 0, skip: ['+y', '-y'] });

    const cols = [-0.074, 0, 0.074], rows = [-0.038, 0.038];
    const canY0 = y0 + 0.004, canH = 0.110;
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < cols.length; c++) {
        // When open, front-right can has been taken out
        if (p.state === 'open' && r === 1 && c === 2) continue;
        const canState = (isDented && r === 1 && c === 2) ? 'dented' : 'closed';
        const ox = isDented && r === 1 && c === 2 ? -0.004 : 0;
        drawCanBody(k, cx + cols[c] + ox, canY0, rows[r], 0.0345, canH, canState, {
          seg: traySeg,
          labelMat: ctx.labelMat,
          contentsMat: ctx.contentsMat,
          ribCount: 2,
          includeJoint: false,
          inTray: true,
        });
      }
    }

    // Side shrink film wrap above the cardboard tray (glass_clear)
    if (!isOpen) {
      k.box([cx, y0 + trayH + 0.002, 0], [0.228, 0.074, 0.152], 'glass_clear', { lod: 1, skip: ['+y', '-y'] });
    } else {
      // Torn remaining back & side shrink film when open
      k.box([cx, y0 + trayH + 0.002, -0.036], [0.228, 0.074, 0.076], 'glass_clear', { lod: 1, skip: ['+y', '-y'] });
    }
  }

  // Top shrink-film sheet / peeled flap hinged on the -Z back edge
  const filmY = isEmpty ? y0 + trayH : y0 + 0.114;
  k.joint('lid', {
    pivot: [cx, filmY, -0.076],
    axis: [-1, 0, 0],
    kind: 'hinge',
    min: 0,
    max: 110,
    rest: isOpen ? 98 : 0,
  }, () => {
    const filmD = isEmpty ? 0.028 : 0.152;
    const filmZ = isEmpty ? -0.062 : 0;
    k.box([cx, filmY, filmZ], [0.228, 0.003, filmD], 'glass_clear', {
      lod: 2,
      faces: k.lod === 2 ? ['+y'] : null,
    });
  });
}
