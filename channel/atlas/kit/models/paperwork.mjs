// Paperwork family (kit v2, docs/item-models.md): notebook, clipboard, map, logbook, marker, chalk, pen.
// Frame: held items (items.json held: true) — origin = grip_r at [0, 0, 0], +Z forward, +Y up.
// k.ground(-10) keeps all undersides closed solids for parts below/near y = 0.
export const meta = {
  id: 'paperwork',
  kit: 2,
  group: 'item',
  title: 'Notebook / clipboard / map / pen',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['notebook', 'clipboard', 'map', 'logbook', 'marker', 'chalk', 'pen'] },
    state: { list: ['closed', 'open'] },
  },
  defaults: { variant: 'notebook', state: 'closed', seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'notebook, closed', variant: 'notebook', state: 'closed', seed: 1 },
    { name: 'notebook, open', variant: 'notebook', state: 'open', seed: 2 },
    { name: 'clipboard, open', variant: 'clipboard', state: 'open', seed: 3 },
    { name: 'map, closed', variant: 'map', state: 'closed', seed: 4 },
    { name: 'map, open', variant: 'map', state: 'open', seed: 4 },
    { name: 'logbook, open', variant: 'logbook', state: 'open', seed: 5 },
    { name: 'marker, open', variant: 'marker', state: 'open', seed: 6 },
    { name: 'chalk, closed', variant: 'chalk', state: 'closed', seed: 7 },
    { name: 'pen, closed', variant: 'pen', state: 'closed', seed: 8 },
    { name: 'pen, open', variant: 'pen', state: 'open', seed: 9 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const open = p.state === 'open';
  ({
    notebook: buildNotebook,
    clipboard: buildClipboard,
    map: buildMap,
    logbook: buildLogbook,
    marker: buildMarker,
    chalk: buildChalk,
    pen: buildPen,
  })[p.variant]?.(k, p, { seg, open });
}

// 1. Spiral-bound pocket field notebook (0.15 x 0.02 x 0.21 m) with hinged front cover
function buildNotebook(k, p, { seg, open }) {
  const coverMat = k.pick(['plastic_blue', 'plastic_red', 'olive', 'plastic_black', 'tan'], 'notebook cover');
  const bandMat = k.pick(['plastic_yellow', 'plastic_white', 'plastic_orange', 'rubber'], 'notebook band');
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Back cover board (y: -0.010 .. -0.007, z: -0.020 .. +0.190)
  k.box([0, -0.010, 0.085], [0.148, 0.003, 0.210], coverMat, { lod: 2 });

  // Paper block with subtle rounded fore-edge profile (y: -0.007 .. +0.007)
  k.profile(
    [0, -0.007, 0.085],
    [[-0.068, 0], [0.068, 0], [0.068, 0.014], [-0.068, 0.014], [-0.071, 0.007]],
    0.200,
    'paper',
    { lod: 2 },
  );

  // Faint ruled/page top crease line on open page (LOD0, thin profile avoiding z-fighting)
  if (open) {
    k.profile([-0.065, 0.007, 0.085], [[-0.002, 0], [0.003, 0], [0.001, 0.0025], [-0.002, 0.0025]], 0.192, 'tan', { lod: 0 });
  }

  // Spiral wire spine along +X edge (spine rod at LOD1, individual wire rings at LOD0)
  if (k.lod === 1) {
    k.limb([0.073, 0, -0.013], [0.073, 0, 0.183], 0.004, 'chrome', { lod: 1, seg: 6 });
  }
  for (let i = 0; i < 9; i++) {
    const rz = -0.005 + i * 0.0225;
    k.limb([0.067, -0.009, rz], [0.078, -0.004, rz], 0.002, 'chrome', { lod: 0, seg: 5, caps: false });
    k.limb([0.078, -0.004, rz], [0.078, 0.004, rz], 0.002, 'chrome', { lod: 0, seg: 5, caps: false });
    k.limb([0.078, 0.004, rz], [0.067, 0.009, rz], 0.002, 'chrome', { lod: 0, seg: 5, caps: false });
  }

  // Hinged front cover swinging about the +X spine
  k.joint('cover', { pivot: [0.074, 0.0085, 0.085], axis: [0, 0, -1], kind: 'hinge', min: 0, max: 175, rest: open ? 168 : 0 }, () => {
    k.box([0, 0.007, 0.085], [0.148, 0.003, 0.210], coverMat, { lod: 2 });
    // Plain solid-colour cover band & elastic closure strap (strap stands proud over band, no coplanar top)
    k.profile([0, 0.010, 0.125], [[-0.072, 0], [0.072, 0], [0.072, 0.0020], [-0.072, 0.0020]], 0.028, bandMat, { lod: 0 });
    k.profile([-0.054, 0.010, 0.085], [[-0.004, 0], [0.004, 0], [0.004, 0.0038], [-0.004, 0.0038]], 0.212, 'rubber', { lod: 1 });
  });

  k.point('page', [-0.002, 0.0075, 0.085], [0, 1, 0], {
    kind: 'screen',
    size: [0.132, 0.190],
    up: [0, 0, 1],
  });
}

// 2. Hardboard / plastic clipboard with heavy spring clip and clamped paper pad (0.23 x 0.02 x 0.32 m)
function buildClipboard(k, p, { seg, open }) {
  const boardMat = k.pick(['wood', 'wood_stock', 'plastic_blue', 'plastic_black'], 'clipboard board');
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Chamfered rectangular backing board (0.23 x 0.005 x 0.32 m)
  const boardPts = [
    [-0.108, -0.020], [0.108, -0.020],
    [0.115, -0.013], [0.115, 0.290],
    [0.105, 0.300], [-0.105, 0.300],
    [-0.115, 0.290], [-0.115, -0.013],
  ];
  k.poly(boardPts, -0.009, 0.005, boardMat, { lod: 2 });

  // Clamped paper stack (0.204 x 0.004 x 0.276 m)
  k.poly(
    [[-0.102, -0.008], [0.102, -0.008], [0.102, 0.268], [-0.102, 0.268]],
    -0.004,
    0.004,
    'paper',
    { lod: 2 },
  );

  // When open, the top loose sheet lifts/curls slightly at the lower edge; when closed, a plain folio sheet lies flat
  if (open) {
    k.profile(
      [-0.082, 0.000, -0.004],
      [[-0.018, 0], [0.016, 0], [0.016, 0.0025], [-0.016, 0.007]],
      0.036,
      'paper',
      { lod: 1 },
    );
  }

  // Brushed steel spring clip at the top (+Z)
  k.box([0, -0.004, 0.278], [0.114, 0.007, 0.036], 'chrome', { lod: 2, skip: ['-y'] });
  k.limb([-0.050, 0.0075, 0.270], [0.050, 0.0075, 0.270], 0.0045, 'chrome', { lod: 1, seg });
  // Clip base rivets & hanging eyelet
  for (const sx of [-0.044, 0.044]) {
    k.cyl([sx, 0.003, 0.285], 0.0035, 0.0025, 'metal_dark', { lod: 0, seg: 6 });
  }
  k.limb([-0.012, -0.003, 0.296], [0, -0.003, 0.304], 0.0025, 'chrome', { lod: 0, seg: 6 });
  k.limb([0.012, -0.003, 0.296], [0, -0.003, 0.304], 0.0025, 'chrome', { lod: 0, seg: 6 });

  // Twin spring pinch wire arms (tilted upward when open)
  const armY = open ? 0.014 : 0.007;
  const armZ = open ? 0.286 : 0.294;
  for (const sx of [-0.022, 0.022]) {
    k.limb([sx, 0.006, 0.274], [sx, armY, armZ], 0.0022, 'chrome', { lod: 1, seg: 6 });
  }
  k.limb([-0.022, armY, armZ], [0.022, armY, armZ], 0.0022, 'chrome', { lod: 1, seg: 6 });

  k.point('page', [0, 0.0005, 0.128], [0, 1, 0], {
    kind: 'screen',
    size: [0.190, 0.252],
    up: [0, 0, 1],
  });
}

// 3. Large field map: accordion-folded packet (0.15 x 0.015 x 0.22 m) when closed,
//    unfolded 4x2 creased sheet (0.60 x 0.005 x 0.45 m) when open.
function buildMap(k, p, { seg, open }) {
  const accentMat = k.pick(['tan', 'olive', 'plastic_blue', 'plastic_red'], 'map cover panel');
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  if (!open) {
    // 4 stacked accordion-folded leaves spanning 0.15 x 0.015 x 0.22 m (z: -0.020 .. +0.200)
    // Slight alternating pitch creates crisp air-gap pleats visible from the -Z/+Z ends.
    const leaves = [
      [-0.072, -0.0074, 0.073, -0.0070],
      [-0.073, -0.0033, 0.072, -0.0038],
      [-0.072, 0.0005, 0.073, 0.0009],
      [-0.073, 0.0046, 0.072, 0.0042],
    ];
    for (const [x0, y0, x1, y1] of leaves) {
      k.profile(
        [0, 0, 0.090],
        [[x0, y0], [x1, y1], [x1, y1 + 0.0026], [x0, y0 + 0.0026]],
        0.220,
        'paper',
        { lod: 2 },
      );
    }

    // Alternating Z-fold spine bends on +X (leaves 0->1, 2->3) and -X (leaves 1->2)
    const foldSeg = Math.min(seg, 6);
    k.limb([0.0725, -0.0041, -0.020], [0.0725, -0.0041, 0.200], 0.0033, 'paper', { lod: 1, seg: foldSeg });
    k.limb([-0.0725, -0.0001, -0.020], [-0.0725, -0.0001, 0.200], 0.0033, 'paper', { lod: 1, seg: foldSeg });
    k.limb([0.0725, 0.0038, -0.020], [0.0725, 0.0038, 0.200], 0.0033, 'paper', { lod: 1, seg: foldSeg });

    // +Z end half-fold spine ribs (showing the 2-ply Z-fold) & subtle front cover band (LOD0)
    k.limb([-0.070, -0.0020, 0.200], [0.070, -0.0020, 0.200], 0.0026, 'paper', { lod: 0, seg: 4 });
    k.limb([-0.070, 0.0042, 0.200], [0.070, 0.0042, 0.200], 0.0026, 'paper', { lod: 0, seg: 4 });
    // Plain solid-colour cover band standing cleanly proud on top leaf (no text/markings)
    k.profile(
      [0, 0, 0.145],
      [[-0.068, 0.0072], [0.068, 0.0068], [0.068, 0.0094], [-0.068, 0.0098]],
      0.048,
      accentMat,
      { lod: 0 },
    );

    k.point('page', [0, 0.0076, 0.090], [0, 1, 0], {
      kind: 'screen',
      size: [0.130, 0.195],
      up: [0, 0, 1],
    });
  } else {
    // Unfolded 4-panel sheet (0.60 x 0.0055 x 0.45 m) with subtle accordion wave & crisp fold creases
    const pts = [
      [-0.300, -0.0016], [-0.150, -0.0004], [0.000, -0.0016], [0.150, -0.0004], [0.300, -0.0016],
    ];
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      k.profile(
        [0, 0, 0.205],
        [[x0, y0], [x1, y1], [x1, y1 + 0.0028], [x0, y0 + 0.0028]],
        0.450,
        'paper',
        { lod: 2 },
      );
    }
    // Crisp vertical fold crease ribs (between the 4 panels) & central horizontal crease rib
    const creaseSeg = 4;
    for (const [cx, cy] of [[-0.150, 0.0022], [0.000, 0.0010], [0.150, 0.0022]]) {
      k.limb([cx, cy, -0.018], [cx, cy, 0.428], 0.0013, 'tan', { lod: 1, seg: creaseSeg });
    }
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      k.limb([x0, y0 + 0.0026, 0.205], [x1, y1 + 0.0026, 0.205], 0.0013, 'tan', { lod: 0, seg: creaseSeg });
    }
    // Plain tinted outer margin tab on +Z/+X corner (outside main page rect, no text)
    k.profile(
      [0.225, 0, 0.418],
      [[-0.072, 0.0014], [0.072, 0.0002], [0.072, 0.0027], [-0.072, 0.0039]],
      0.022,
      accentMat,
      { lod: 0 },
    );

    k.point('page', [0, 0.0028, 0.205], [0, 1, 0], {
      kind: 'screen',
      size: [0.560, 0.410],
      up: [0, 0, 1],
    });
  }
}

// 4. Heavy cloth/leather-bound hardcover logbook / ledger (0.21 x 0.04 x 0.30 m) with hinged cover
function buildLogbook(k, p, { seg, open }) {
  const coverMat = k.pick(['leather', 'wood_stock', 'olive', 'plastic_red', 'gun_black'], 'logbook cover');
  const trimMat = k.pick(['brass', 'chrome'], 'logbook corners');
  const ribbonMat = k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow'], 'bookmark ribbon');
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Back hardcover board (y: -0.020 .. -0.015, z: -0.020 .. +0.280)
  k.box([0, -0.020, 0.130], [0.204, 0.005, 0.300], coverMat, { lod: 2 });

  // Rounded bookbinding spine along +X edge
  k.limb([0.096, 0, -0.020], [0.096, 0, 0.280], 0.020, coverMat, { lod: 2, seg: k.lod === 2 ? 6 : seg });
  // Raised binding ribs on spine
  for (const rz of [0.030, 0.095, 0.165, 0.230]) {
    k.limb([0.096, 0, rz - 0.004], [0.096, 0, rz + 0.004], 0.0215, trimMat, { lod: 1, seg: Math.min(seg, 8) });
  }

  // Thick cream paper page block with curved fore-edge (y: -0.015 .. +0.015)
  k.profile(
    [0, -0.015, 0.130],
    [[-0.095, 0], [0.092, 0], [0.092, 0.030], [-0.095, 0.030], [-0.099, 0.015]],
    0.284,
    'paper',
    { lod: 2 },
  );

  // Dangling cloth bookmark ribbon extending out the bottom (-Z) edge
  k.profile(
    [-0.025, 0.001, -0.026],
    [[-0.006, 0], [0.006, 0], [0.006, 0.0025], [-0.006, 0.0025]],
    0.045,
    ribbonMat,
    { lod: 1 },
  );

  // Hinged front hardcover swinging about the +X spine
  k.joint('cover', { pivot: [0.096, 0.0175, 0.130], axis: [0, 0, -1], kind: 'hinge', min: 0, max: 175, rest: open ? 166 : 0 }, () => {
    k.box([-0.002, 0.015, 0.130], [0.204, 0.005, 0.300], coverMat, { lod: 2 });
    // Raised blind-embossed frame plate (plain solid colour, no letters)
    k.profile(
      [-0.006, 0.020, 0.130],
      [[-0.068, 0], [0.068, 0], [0.068, 0.0025], [-0.068, 0.0025]],
      0.220,
      'tan',
      { lod: 0 },
    );
    // Brass corner guards on outer (-X) corners
    for (const cz of [-0.010, 0.270]) {
      k.profile(
        [-0.094, 0.0145, cz],
        [[-0.012, 0], [0.012, 0], [0.012, 0.007], [-0.012, 0.007]],
        0.024,
        trimMat,
        { lod: 0 },
      );
    }
  });

  k.point('page', [-0.004, 0.0155, 0.130], [0, 1, 0], {
    kind: 'screen',
    size: [0.175, 0.265],
    up: [0, 0, 1],
  });
}

// 5. Industrial chisel-tip permanent marker (0.018 x 0.018 x 0.14 m): capped when closed, posted cap + nib when open
function buildMarker(k, p, { seg, open }) {
  const inkMat = k.pick(['plastic_black', 'plastic_red', 'plastic_blue', 'plastic_green'], 'marker ink colour');
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Main cylindrical barrel (z: -0.062 .. +0.044)
  k.limb([0, 0, -0.062], [0, 0, 0.044], 0.0086, 'plastic_white', { lod: 2, seg });
  // Rear end plug & colour-coded band
  k.limb([0, 0, -0.065], [0, 0, -0.056], 0.0088, inkMat, { lod: 1, seg });
  k.limb([0, 0, 0.024], [0, 0, 0.044], 0.0089, inkMat, { lod: 1, seg });

  // Tapered grip collar + chisel felt nib (always drawn; cap covers it when closed)
  k.limb([0, 0, 0.044], [0, 0, 0.066], 0.0080, 'plastic_black', { lod: 1, seg, rEnd: 0.0042 });
  k.limb([0, 0, 0.066], [0, 0, 0.075], 0.0032, inkMat, { lod: 1, seg: Math.min(seg, 6), rEnd: 0.0020 });

  // Cap: over the nib (+Z) when closed, posted on the tail (-Z) when open
  const capZ0 = open ? -0.098 : 0.042;
  const capZ1 = open ? -0.055 : 0.080;
  k.limb([0, 0, capZ0], [0, 0, capZ1], 0.0092, inkMat, { lod: 2, seg, rEnd: open ? 0.0092 : 0.0082 });
  // Pocket clip along +Y of cap
  const clipZ = (capZ0 + capZ1) * 0.5;
  k.box([0, 0.0085, clipZ], [0.004, 0.003, 0.030], inkMat, { lod: 0, skip: ['-y'] });

  const tipZ = open ? 0.076 : 0.080;
  k.point('tip', [0, 0, tipZ], [0, 0, 1]);
}

// 6. Chalk stick (0.012 x 0.012 x 0.08 m): full stick with sleeve when closed, worn bevelled tip when open
function buildChalk(k, p, { seg, open }) {
  const chalkMat = k.pick(['plastic_white', 'plastic_white', 'paper', 'plastic_yellow'], 'chalk colour');
  const wrapMat = k.pick(['tan', 'cardboard', 'paper', 'plastic_blue'], 'chalk wrapper');
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  const zEnd = open ? 0.034 : 0.042;
  const rTip = open ? 0.0032 : 0.0048;
  // Tapered chalk stick along +Z
  k.limb([0, 0, -0.038], [0, 0, zEnd], 0.0060, chalkMat, { lod: 2, seg, rEnd: rTip });
  if (open) {
    // Worn slanted writing bevel at tip
    k.limb([0, 0, zEnd], [0, 0.001, zEnd + 0.006], rTip, chalkMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.0020 });
  }
  // Protective paper sleeve around base
  k.limb([0, 0, -0.034], [0, 0, open ? -0.012 : -0.006], 0.0064, wrapMat, { lod: 1, seg: Math.min(seg, 8) });

  const tipZ = open ? zEnd + 0.006 : zEnd;
  k.point('tip', [0, 0, tipZ], [0, 0, 1]);
}

// 7. Classic fountain pen (0.014 x 0.014 x 0.142 m closed): tapered barrel, trim rings, pocket clip,
//    capped over nib when closed or posted on rear (-Z) exposing tapered grip section & pointed nib when open.
function buildPen(k, p, { seg, open }) {
  const bodyMat = k.pick(['gun_black', 'car_8', 'car_11', 'metal'], 'pen body colour');
  const trimMat = k.pick(['brass', 'chrome'], 'pen trim colour');
  const gripMat = bodyMat === 'gun_black' ? 'plastic_black' : 'gun_black';
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Rear blind-cap finial & tapered main barrel (z: -0.070 .. +0.016)
  k.limb([0, 0, -0.070], [0, 0, -0.060], 0.0040, bodyMat, { lod: 1, seg, rEnd: 0.0056 });
  k.limb([0, 0, -0.0715], [0, 0, -0.0695], 0.0026, trimMat, { lod: 0, seg: Math.min(seg, 8) });
  k.limb([0, 0, -0.060], [0, 0, 0.016], 0.0056, bodyMat, { lod: 2, seg, rEnd: 0.0064 });
  // Rear trim band & central barrel collar
  k.limb([0, 0, -0.0605], [0, 0, -0.058], 0.0058, trimMat, { lod: 0, seg });
  k.limb([0, 0, 0.0135], [0, 0, 0.0165], 0.0066, trimMat, { lod: 1, seg });

  // Tapered grip section, ink feed & gleaming pointed fountain nib (visible when open)
  const nibLod = open ? 2 : 1;
  k.limb([0, 0, 0.016], [0, 0, 0.038], 0.0054, gripMat, { lod: nibLod, seg, rEnd: 0.0043 });
  k.limb([0, 0, 0.0365], [0, 0, 0.039], 0.0045, trimMat, { lod: 0, seg: Math.min(seg, 8) });
  k.limb([0, -0.0012, 0.038], [0, -0.0005, 0.056], 0.0024, 'plastic_black', { lod: 1, seg: Math.min(seg, 6), rEnd: 0.0012 });
  if (open) {
    k.poly(
      [[-0.0028, 0.038], [0.0028, 0.038], [0.0039, 0.047], [0.000, 0.064], [-0.0039, 0.047]],
      -0.0004,
      0.0025,
      trimMat,
      { lod: 2 },
    );
  }

  // Cap: pushed over the nib (+Z) when closed, posted on the rear (-Z) when open.
  // dir = +1 when closed (mouth at +0.015 -> finial at +0.072); dir = -1 when posted (mouth at -0.050 -> finial at -0.107).
  const dir = open ? -1 : 1;
  const mouthZ = open ? -0.050 : 0.015;
  const zAt = (d) => mouthZ + dir * d;
  k.limb([0, 0, zAt(0.001)], [0, 0, zAt(0.054)], 0.0068, bodyMat, { lod: 2, seg, rEnd: 0.0058 });
  k.limb([0, 0, zAt(0.000)], [0, 0, zAt(0.005)], 0.0069, trimMat, { lod: 1, seg });
  k.limb([0, 0, zAt(0.054)], [0, 0, zAt(0.057)], 0.0058, trimMat, { lod: 1, seg, rEnd: 0.0036 });
  // Pocket clip collar, raised crown lug, proud slender arm & tip drop on +Y
  k.limb([0, 0, zAt(0.048)], [0, 0, zAt(0.052)], 0.0064, trimMat, { lod: 1, seg });
  k.box([0, 0.0058, zAt(0.050)], [0.0036, 0.0042, 0.0050], trimMat, { lod: 1 });
  k.box([0, 0.0073, zAt(0.0285)], [0.0030, 0.0022, 0.041], trimMat, { lod: 1 });
  k.ball([0, 0.0078, zAt(0.008)], 0.0014, trimMat, { lod: 0, detail: 0 });

  const tipZ = open ? 0.065 : 0.0725;
  k.point('tip', [0, open ? 0.0008 : 0, tipZ], [0, 0, 1]);
}
