// Fixture family (kit v2, docs/item-models.md): furniture — pushed, toppled, stacked into barricades.
// Frame: ground fixture — origin = footprint centre on the ground (y = 0), front faces +Z, +X = right seen from front.
export const meta = {
  id: 'furniture',
  kit: 2,
  group: 'fixture',
  title: 'Furniture (pushed, toppled, stacked into barricades)',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: {
      list: ['table', 'desk', 'chair', 'office_chair', 'sofa', 'bookcase', 'filing_cabinet', 'bed', 'shop_shelf', 'wardrobe'],
    },
    state: { list: ['new', 'worn', 'broken'] },
  },
  defaults: { variant: 'table', state: 'new', seed: 1 },
  anchors: ['push', 'top'],
  samples: [
    { name: 'table (new)', variant: 'table', state: 'new', seed: 1 },
    { name: 'desk (new)', variant: 'desk', state: 'new', seed: 2 },
    { name: 'office chair (new)', variant: 'office_chair', state: 'new', seed: 3 },
    { name: 'wardrobe (new)', variant: 'wardrobe', state: 'new', seed: 4 },
    { name: 'sofa (worn)', variant: 'sofa', state: 'worn', seed: 5 },
  ],
};

export function build(k, p) {
  const seg = [10, 6, 4][k.lod];
  const st = p.state || 'new';
  const worn = st === 'worn';
  const broken = st === 'broken';

  // Seeded material choices made identically across LODs and states
  const wood = k.pick(['wood', 'wood_stock', 'wood_light', 'door'], 'wood');
  const fabric = k.pick(['fabric', 'canvas', 'tan', 'olive', 'leather'], 'upholstery');
  const cabMat = k.pick(['metal', 'metal_dark', 'olive', 'tan', 'wall_b'], 'cabinet');
  const shelfMat = k.pick(['plastic_white', 'wall_a', 'metal', 'metal_dark'], 'shelf');
  const shelfTrim = k.pick(['plastic_red', 'plastic_blue', 'plastic_green', 'accent'], 'shelf_trim');
  const bookMats = ['fabric', 'plastic_red', 'plastic_blue', 'plastic_green', 'plastic_yellow', 'tan', 'cardboard', 'wood_stock'];

  const ctx = { seg, st, worn, broken, wood, fabric, cabMat, shelfMat, shelfTrim, bookMats };
  const builders = {
    table: buildTable,
    desk: buildDesk,
    chair: buildChair,
    office_chair: buildOfficeChair,
    sofa: buildSofa,
    bookcase: buildBookcase,
    filing_cabinet: buildFilingCabinet,
    bed: buildBed,
    shop_shelf: buildShopShelf,
    wardrobe: buildWardrobe,
  };
  builders[p.variant]?.(k, p, ctx);
}

// Helper: tilted rectangular slab extruded along Z via k.profile (used for broken/collapsed tops & shelves)
function tiltedSlab(k, cx, cy, cz, w, h, d, deg, mat, o = {}) {
  const rad = (deg * Math.PI) / 180;
  const cs = Math.cos(rad), sn = Math.sin(rad);
  const hw = w / 2, hh = h / 2;
  const rotPt = (lx, ly) => [lx * cs - ly * sn, lx * sn + ly * cs];
  const pts = [rotPt(-hw, -hh), rotPt(hw, -hh), rotPt(hw, hh), rotPt(-hw, hh)];
  k.profile([cx, cy, cz], pts, d, mat, o);
}

// Helper: small proud wear/scuff patch on a vertical box face (avoids z-fighting)
function scuff(k, box, face, { x = 0, y = 0, w, h }, mat = 'soot') {
  k.panel(box, face, { x, y, w, h }, mat, { lod: 0, proud: 0.009 });
}

// ---------------------------------------------------------------------------
// 1. TABLE [1.4, 0.75, 0.8]
// ---------------------------------------------------------------------------
function buildTable(k, p, { seg, worn, broken, wood }) {
  const W = 1.40, H = 0.75, D = 0.80, topT = 0.045, legW = 0.055;
  const lx = W / 2 - 0.08, lz = D / 2 - 0.08, legH = H - topT;
  const mat = wood;

  // Rear-left & front-left legs (lod 2 solid colliders)
  k.box([-lx, 0, -lz], [legW, legH, legW], mat, { lod: 2 });
  k.box([-lx, 0, lz], [legW, legH, legW], mat, { lod: 2 });

  if (!broken) {
    k.box([lx, 0, -lz], [legW, legH, legW], mat, { lod: 2 });
    k.box([lx, 0, lz], [legW, legH, legW], mat, { lod: 2 });
    const top = k.box([0, legH, 0], [W, topT, D], mat, { lod: 2 });

    // Apron rails (lod 1, inset cleanly inside legs)
    k.box([0, legH - 0.075, lz], [W - 0.16 - legW, 0.07, 0.025], mat, { lod: 1 });
    k.box([0, legH - 0.075, -lz], [W - 0.16 - legW, 0.07, 0.025], mat, { lod: 1 });
    k.box([-lx, legH - 0.075, 0], [0.025, 0.07, D - 0.16 - legW], mat, { lod: 1 });
    k.box([lx, legH - 0.075, 0], [0.025, 0.07, D - 0.16 - legW], mat, { lod: 1 });

    // Foot ferrules (lod 0, >= 10 mm proud of legW so zero coplanar)
    for (const sx of [-lx, lx]) {
      for (const sz of [-lz, lz]) {
        k.box([sx, 0, sz], [legW + 0.02, 0.028, legW + 0.02], 'metal_dark', { lod: 0 });
      }
    }
    if (worn) {
      scuff(k, top, '+z', { x: -0.25, y: 0.01, w: 0.22, h: 0.025 }, 'wood_light');
      scuff(k, top, '+z', { x: 0.35, y: 0.012, w: 0.16, h: 0.02 }, 'soot');
      k.box([-0.22, H, 0.08], [0.28, 0.009, 0.18], 'wood_light', { lod: 0 });
    }
  } else {
    // Broken: back-right leg buckled outward, front-right leg snapped mid-way, tabletop slumped to +X
    k.limb([lx + 0.10, 0.02, -lz], [lx, 0.48, -lz], 0.028, mat, { lod: 2, seg, caps: false });
    k.box([lx, 0.28, lz], [legW, 0.19, legW], 'wood_light', { lod: 2 });
    k.limb([lx - 0.08, 0.028, lz - 0.12], [lx - 0.38, 0.028, lz - 0.36], 0.026, mat, { lod: 1, seg });
    tiltedSlab(k, 0, 0.61, 0, W, topT, D, -11, mat, { lod: 2 });
    k.limb([0.12, 0.62, 0.18], [0.64, 0.52, 0.18], 0.016, 'wood_light', { lod: 0, seg });
  }

  k.point('push', [0, 0.72, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, broken ? 0.63 : H, 0], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 2. DESK [1.4, 0.75, 0.7]
// ---------------------------------------------------------------------------
function buildDesk(k, p, { seg, worn, broken, wood }) {
  const W = 1.40, H = 0.75, D = 0.70, topT = 0.04;
  const body = wood;
  const metal = 'metal_dark';

  // Left side frame leg (lod 2)
  if (!broken) {
    k.box([-0.64, 0, 0], [0.045, H - topT, 0.64], body, { lod: 2 });
  } else {
    // Left panel buckled (lod 2 uses single tiltedSlab to stay <= 60 tris, lod 1 adds buckled struts)
    tiltedSlab(k, -0.57, 0.305, 0, 0.045, 0.60, 0.64, -10, body, { lod: 2 });
    k.limb([-0.62, 0.02, -0.26], [-0.52, 0.58, -0.26], 0.018, body, { lod: 1, seg });
    k.limb([-0.62, 0.02, 0.26], [-0.52, 0.58, 0.26], 0.018, body, { lod: 1, seg });
  }

  // Right drawer pedestal: lower body + open top-drawer bay (lod 2 <= 60 tris total)
  k.box([0.44, 0, -0.01], [0.44, 0.52, 0.64], body, { lod: 2 });
  k.box([0.44, 0.52, -0.319], [0.44, 0.19, 0.022], body, { lod: 2, skip: ['+y', '-y'] });
  k.box([0.231, 0.52, 0.001], [0.022, 0.19, 0.618], body, { lod: 1, skip: ['+y', '-y', '-z'] });
  k.box([0.649, 0.52, 0.001], [0.022, 0.19, 0.618], body, { lod: 1, skip: ['+y', '-y', '-z'] });

  // Desktop (lod 2)
  if (!broken) {
    const top = k.box([0, H - topT, 0], [W, topT, D], body, { lod: 2 });
    if (worn) {
      scuff(k, top, '+z', { x: -0.3, y: 0.008, w: 0.26, h: 0.022 }, 'wood_light');
      k.box([0.1, H, -0.05], [0.32, 0.009, 0.20], 'soot', { lod: 0 });
    }
  } else {
    tiltedSlab(k, 0, 0.67, 0, W, topT, D, 7, body, { lod: 2 });
  }

  // Modesty panel & lower pedestal drawer fronts (lod 1)
  k.box([-0.21, 0.28, -0.29], [0.82, 0.42, 0.025], body, { lod: 1 });
  for (const dy of [0.04, 0.28]) {
    const df = k.box([0.44, dy, 0.322], [0.39, 0.22, 0.024], body, { lod: 1 });
    k.limb([0.38, dy + 0.11, 0.346], [0.50, dy + 0.11, 0.346], 0.009, worn || broken ? 'rust' : 'chrome', { lod: 0, seg: Math.min(seg, 6) });
    if (worn) scuff(k, df, '+z', { x: -0.08, y: 0.05, w: 0.12, h: 0.04 }, 'wood_light');
  }

  // Sliding top drawer (drawer_1)
  k.joint('drawer_1', { pivot: [0.44, 0.615, 0.322], axis: [0, 0, 1], kind: 'slide', min: 0, max: 0.35, rest: worn ? 0.06 : 0 }, () => {
    if (!broken) {
      k.box([0.44, 0.535, 0.322], [0.39, 0.165, 0.024], body, { lod: 2 });
    } else {
      tiltedSlab(k, 0.44, 0.59, 0.42, 0.39, 0.165, 0.024, -12, body, { lod: 2 });
    }
    const dz = broken ? 0.10 : 0;
    k.box([0.44, 0.545, 0.03 + dz], [0.36, 0.125, 0.52], 'wood_light', { lod: 1 });
    k.box([0.44, 0.56, 0.05 + dz], [0.24, 0.025, 0.30], 'paper', { lod: 0 });
    k.box([0.42, 0.585, 0.04 + dz], [0.22, 0.014, 0.28], 'tan', { lod: 0 });
    k.limb([0.38, 0.615, 0.346 + dz], [0.50, 0.615, 0.346 + dz], 0.009, worn || broken ? 'rust' : 'chrome', { lod: 0, seg: Math.min(seg, 6) });
  });

  // Cable grommet (lod 0)
  k.cyl([-0.38, H, -0.22], 0.032, 0.009, metal, { lod: 0, seg });

  k.point('push', [0, 0.72, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, H, 0], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 3. CHAIR [0.45, 0.9, 0.5]
// ---------------------------------------------------------------------------
function buildChair(k, p, { seg, worn, broken, wood, fabric }) {
  const W = 0.45, H = 0.90, D = 0.50;
  const seatY = 0.44, lx = 0.185, lzF = 0.20, lzR = -0.21;

  // Legs (lod 2 round/tapered limbs -> 4 * 8 = 32 tris at LOD2)
  k.limb([-lx, 0, lzF], [-lx, seatY, lzF - 0.01], 0.015, wood, { lod: 2, seg, rEnd: 0.020, caps: k.lod < 2 });
  k.limb([lx, 0, lzF], [lx, broken ? 0.405 : seatY, lzF - 0.01], 0.015, wood, { lod: 2, seg, rEnd: 0.020, caps: k.lod < 2 });
  k.limb([-lx, 0, lzR], [-lx, broken ? 0.86 : H, lzR - 0.015], 0.015, wood, { lod: 2, seg, rEnd: 0.019, caps: k.lod < 2 });
  if (!broken) {
    k.limb([lx, 0, lzR], [lx, H, lzR - 0.015], 0.015, wood, { lod: 2, seg, rEnd: 0.019, caps: k.lod < 2 });
  } else {
    k.limb([lx, 0, lzR], [lx + 0.03, 0.16, lzR - 0.01], 0.016, 'wood_light', { lod: 2, seg, caps: true });
    k.limb([lx - 0.02, 0.018, lzR + 0.06], [lx - 0.16, 0.018, lzF - 0.04], 0.015, wood, { lod: 1, seg });
  }

  // Seat (lod 2) + backrest (lod 2, >= 0.4 m tall)
  if (!broken) {
    k.box([0, seatY, 0], [W, 0.042, D - 0.04], wood, { lod: 2 });
    k.box([0, 0.482, lzR - 0.01], [W - 0.02, 0.41, 0.032], wood, { lod: 2 });
  } else {
    tiltedSlab(k, 0, seatY + 0.01, 0, W, 0.042, D - 0.04, -8, wood, { lod: 2 });
    tiltedSlab(k, 0.02, 0.68, lzR - 0.01, W - 0.04, 0.40, 0.032, -12, wood, { lod: 2 });
  }

  // Upholstered seat pad & lower stretchers (lod 1 / lod 0)
  if (!broken) {
    k.box([0, seatY + 0.042, 0.02], [W - 0.05, 0.032, D - 0.10], fabric, { lod: 1 });
    if (worn) k.box([0.04, seatY + 0.074, 0.03], [0.16, 0.009, 0.14], 'tan', { lod: 0 });
  }
  k.limb([-lx, 0.16, lzF], [-lx, 0.16, lzR], 0.010, wood, { lod: 0, seg: Math.min(seg, 6) });
  k.limb([lx, 0.16, lzF], [lx, 0.16, lzR], 0.010, wood, { lod: 0, seg: Math.min(seg, 6) });
  k.limb([-lx, 0.16, 0], [lx, 0.16, 0], 0.010, wood, { lod: 0, seg: Math.min(seg, 6) });

  k.point('push', [0, 0.85, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, H, lzR], [0, 1, 0]);
  k.point('sit', [0, seatY + 0.075, 0.02], [0, 0, 1]);
}

// ---------------------------------------------------------------------------
// 4. OFFICE CHAIR [0.6, 1.0, 0.6]
// ---------------------------------------------------------------------------
function buildOfficeChair(k, p, { seg, worn, broken, fabric }) {
  const baseMat = 'metal_dark';
  const cushion = fabric;

  // Central caster hub & pneumatic column (lod 2)
  k.cyl([0, 0, 0], 0.065, 0.08, baseMat, { lod: 2, seg: Math.max(6, seg), rTop: 0.04 });
  k.limb([0, 0.075, 0], [0, 0.44, 0], 0.026, 'chrome', { lod: 2, seg, caps: false });

  // 5-star legs + twin-wheel casters (lod 1 / lod 0)
  const arms = broken ? 4 : 5;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sx = Math.sin(a), sz = Math.cos(a);
    if (i >= arms) {
      k.limb([sx * 0.04, 0.07, sz * 0.04], [sx * 0.12, 0.055, sz * 0.12], 0.016, 'metal', { lod: 1, seg: Math.min(seg, 6) });
      continue;
    }
    k.limb([sx * 0.04, 0.072, sz * 0.04], [sx * 0.27, 0.048, sz * 0.27], 0.018, baseMat, { lod: 1, seg: Math.min(seg, 6), rEnd: 0.013 });
    k.limb([sx * 0.27, 0.048, sz * 0.27], [sx * 0.27, 0.022, sz * 0.27], 0.010, baseMat, { lod: 0, seg: Math.min(seg, 6) });
    k.limb([sx * 0.27 - sz * 0.015, 0.022, sz * 0.27 + sx * 0.015], [sx * 0.27 + sz * 0.015, 0.022, sz * 0.27 - sx * 0.015], 0.022, 'rubber', { lod: 0, seg: Math.min(seg, 8) });
  }

  // Swivel upper assembly (seat, backrest, armrests)
  k.joint('swivel', { pivot: [0, 0.44, 0], axis: [0, 1, 0], kind: 'spin' }, () => {
    k.box([0, 0.39, -0.02], [0.18, 0.05, 0.20], baseMat, { lod: 1, skip: ['+y'] });
    k.limb([0.08, 0.415, 0.02], [0.22, 0.395, 0.04], 0.008, baseMat, { lod: 0, seg: 4 });

    // Seat cushion (lod 2)
    k.box([0, 0.46, 0.02], [0.48, 0.08, 0.48], cushion, { lod: 2 });
    k.box([0, 0.442, 0.02], [0.43, 0.018, 0.43], 'plastic_black', { lod: 1, skip: ['+y'] });
    if (worn || broken) k.box([0.03, 0.54, 0.05], [0.18, 0.009, 0.16], 'tan', { lod: 0 });

    // Spine & backrest (lod 2)
    k.limb([0, 0.46, -0.10], [0, 0.46, -0.25], 0.022, baseMat, { lod: 1, seg: Math.min(seg, 6) });
    if (!broken) {
      k.limb([0, 0.46, -0.25], [0, 0.78, -0.26], 0.020, baseMat, { lod: 1, seg: Math.min(seg, 6) });
      k.box([0, 0.56, -0.21], [0.44, 0.44, 0.07], cushion, { lod: 2 });
      k.box([0, 0.57, -0.258], [0.39, 0.40, 0.018], 'plastic_black', { lod: 0 });
    } else {
      k.limb([0, 0.46, -0.25], [0, 0.70, -0.36], 0.020, baseMat, { lod: 1, seg: Math.min(seg, 6) });
      k.box([0, 0.54, -0.28], [0.44, 0.42, 0.07], cushion, { lod: 2, rotY: 12 });
    }

    // Armrests (lod 1)
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.24, 0.47, 0], [sx * 0.27, 0.65, 0], 0.014, baseMat, { lod: 1, seg: Math.min(seg, 6) });
      k.box([sx * 0.27, 0.65, 0.02], [0.06, 0.032, 0.26], 'rubber', { lod: 1 });
    }
  });

  k.point('push', [0, 0.90, -0.28], [0, 0, 1]);
  k.point('top', [0, 1.00, -0.21], [0, 1, 0]);
  k.point('sit', [0, 0.54, 0.02], [0, 0, 1]);
}

// ---------------------------------------------------------------------------
// 5. SOFA [2.0, 0.85, 0.9]
// ---------------------------------------------------------------------------
function buildSofa(k, p, { seg, worn, broken, wood, fabric }) {
  const W = 2.00, H = 0.85, D = 0.90;
  const armW = 0.15, innerW = W - armW * 2;

  // 4 short legs (lod 1)
  for (const sx of [-0.90, 0.90]) {
    for (const sz of [-0.37, 0.37]) {
      k.box([sx, 0, sz], [0.065, 0.07, 0.065], wood, { lod: 1 });
    }
  }

  // Disjoint LOD2 structural boxes forming exact real outline (48 tris)
  k.box([0, 0.07, 0.10], [innerW, 0.21, 0.70], fabric, { lod: 2 });          // base deck
  k.box([0, 0.07, -0.35], [innerW, H - 0.07, 0.20], fabric, { lod: 2 });      // backrest
  k.box([0.925, 0.07, 0], [armW, 0.53, D], fabric, { lod: 2 });               // right arm

  if (!broken) {
    k.box([-0.925, 0.07, 0], [armW, 0.53, D], fabric, { lod: 2 });            // left arm
  } else {
    tiltedSlab(k, -0.90, 0.30, 0, armW, 0.48, D, 18, fabric, { lod: 2 });
  }

  // Rounded armrest top bolsters (lod 0)
  k.limb([0.925, 0.60, -0.38], [0.925, 0.60, 0.38], 0.074, fabric, { lod: 0, seg });
  if (!broken) k.limb([-0.925, 0.60, -0.38], [-0.925, 0.60, 0.38], 0.074, fabric, { lod: 0, seg });

  // 3 seat cushions & 3 back cushions (lod 1, cleanly separated)
  const xs = [-0.56, 0, 0.56];
  for (let i = 0; i < 3; i++) {
    const cx = xs[i];
    if (broken && i === 1) {
      // Middle cushion knocked askew off the front edge of the sofa deck (keeps footprint centred)
      k.box([0.04, 0.02, 0.34], [0.52, 0.13, 0.38], fabric, { lod: 1, rotY: 16 });
      k.box([0, 0.28, 0.10], [0.46, 0.02, 0.52], 'wood_light', { lod: 0 });
      k.ball([-0.08, 0.32, 0.08], 0.055, 'tan', { lod: 0, squash: [1.4, 0.6, 1.1] });
    } else {
      k.box([cx, 0.28, 0.11], [0.53, 0.14, 0.66], fabric, { lod: 1 });
      if (worn && i === 0) k.box([cx + 0.02, 0.42, 0.12], [0.24, 0.009, 0.22], 'tan', { lod: 0 });
    }
    k.box([cx, 0.42, -0.16], [0.53, 0.40, 0.16], fabric, { lod: 1 });
  }

  // Throw pillows (lod 0)
  k.ball([-0.74, 0.52, -0.02], 0.12, 'accent', { lod: 0, squash: [0.55, 1.1, 1.1], detail: 0 });
  if (!broken) k.ball([0.74, 0.52, 0.02], 0.12, 'canvas', { lod: 0, squash: [0.55, 1.1, 1.1], detail: 0 });

  k.point('push', [0, 0.80, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, H, -0.35], [0, 1, 0]);
  k.point('sit', [0, 0.42, 0.11], [0, 0, 1]);
}

// ---------------------------------------------------------------------------
// 6. BOOKCASE [0.9, 1.9, 0.35]
// ---------------------------------------------------------------------------
function buildBookcase(k, p, { seg, worn, broken, wood, bookMats }) {
  const W = 0.90, H = 1.90, D = 0.35, sideT = 0.03, innerW = W - sideT * 2;

  // Frame (lod 2 <= 44 tris)
  k.box([-W / 2 + sideT / 2, 0, 0], [sideT, H - 0.04, D - 0.01], wood, { lod: 2, skip: ['+y'] });
  k.box([W / 2 - sideT / 2, 0, 0], [sideT, H - 0.04, D - 0.01], wood, { lod: 2, skip: ['+y'] });
  k.box([0, 0, -D / 2 + 0.015], [innerW, H - 0.04, 0.02], wood, { lod: 2, skip: ['+x', '-x', '+y'] });
  k.box([0, 0, 0.015], [innerW, 0.08, D - 0.05], wood, { lod: 2, skip: ['+x', '-x', '-z'] });
  k.box([0, H - 0.04, 0], [W + 0.02, 0.04, D + 0.02], wood, { lod: 2 });

  const shelfYs = [0.40, 0.72, 1.04, 1.38];
  // Middle shelf (lod 2, skipped hidden faces -> 6 tris)
  if (!broken) {
    k.box([0, shelfYs[2], 0.005], [innerW, 0.025, D - 0.04], wood, { lod: 2, skip: ['+x', '-x', '-z'] });
  } else {
    tiltedSlab(k, 0, shelfYs[2] - 0.06, 0.005, innerW, 0.025, D - 0.04, -18, wood, { lod: 2 });
  }

  // Other shelves (lod 1)
  for (let i = 0; i < shelfYs.length; i++) {
    if (i === 2) continue;
    if (broken && i === 3) {
      tiltedSlab(k, 0, shelfYs[i] - 0.05, 0.005, innerW, 0.025, D - 0.04, 14, wood, { lod: 1 });
    } else {
      k.box([0, shelfYs[i], 0.005], [innerW, 0.025, D - 0.04], wood, { lod: 1, skip: ['+x', '-x', '-z'] });
    }
  }

  // Books on shelves (lod 0, seeded per shelf, clean spacing)
  const bookShelves = broken ? [0.08, shelfYs[0] + 0.025, shelfYs[1] + 0.025] : [0.08, ...shelfYs.map((y) => y + 0.025)];
  for (let s = 0; s < bookShelves.length; s++) {
    const sy = bookShelves[s];
    let bx = -innerW / 2 + 0.03;
    const limit = innerW / 2 - 0.05;
    while (bx < limit) {
      if (k.chance(worn || broken ? 0.35 : 0.15, `gap_${s}`)) { bx += 0.09; continue; }
      const bw = 0.026 + k.rng() * 0.022;
      const bh = 0.19 + k.rng() * 0.07;
      const bd = 0.18 + k.rng() * 0.04;
      const bMat = k.pick(bookMats, `book_${s}`);
      if (bx + bw > limit) break;
      k.box([bx + bw / 2, sy, 0.02], [bw, bh, bd], bMat, { lod: 0 });
      bx += bw + 0.010;
    }
  }
  if (broken) {
    // Fallen books tucked against the front plinth (keeps footprint centred)
    k.box([-0.14, 0, 0.14], [0.18, 0.035, 0.20], 'plastic_red', { lod: 0, rotY: 22 });
    k.box([0.16, 0, 0.13], [0.16, 0.032, 0.19], 'plastic_blue', { lod: 0, rotY: -18 });
  }

  k.point('push', [0, 1.10, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, H, 0], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 7. FILING CABINET [0.47, 1.3, 0.62]
// ---------------------------------------------------------------------------
function buildFilingCabinet(k, p, { seg, worn, broken, cabMat }) {
  const W = 0.47, H = 1.30, D = 0.62;
  const bodyD = 0.59, bodyZ = -0.015; // body front face at +0.280

  // Lower body + open top-drawer bay + top plate (lod 2 = 42 tris)
  k.box([0, 0, bodyZ], [W, 0.96, bodyD], cabMat, { lod: 2 });
  k.box([-W / 2 + 0.011, 0.96, bodyZ], [0.022, 0.31, bodyD], cabMat, { lod: 2, skip: ['+y', '-y'] });
  k.box([W / 2 - 0.011, 0.96, bodyZ], [0.022, 0.31, bodyD], cabMat, { lod: 2, skip: ['+y', '-y'] });
  k.box([0, 0.96, -0.30], [W - 0.044, 0.31, 0.02], cabMat, { lod: 2, skip: ['+x', '-x', '+y', '-y'] });
  k.box([0, 1.27, bodyZ], [W, 0.03, bodyD], cabMat, { lod: 2 });

  // Lower 3 drawer fronts (lod 1, proud of body front z = 0.280 -> z = 0.294)
  for (let i = 0; i < 3; i++) {
    const dy = 0.045 + i * 0.31;
    const tilt = broken && i === 1 ? 8 : 0;
    const dz = broken && i === 1 ? 0.08 : 0;
    const df = k.box([0, dy, 0.294 + dz], [0.42, 0.28, 0.024], cabMat, { lod: 1, rotY: tilt });
    k.limb([-0.06, dy + 0.14, 0.318 + dz], [0.06, dy + 0.14, 0.318 + dz], 0.008, worn || broken ? 'rust' : 'chrome', { lod: 0, seg: Math.min(seg, 6) });
    k.box([0, dy + 0.20, 0.315 + dz], [0.09, 0.038, 0.012], 'paper', { lod: 0, rotY: tilt });
    if (worn) scuff(k, df, '+z', { x: 0.08, y: 0.06, w: 0.14, h: 0.06 }, 'rust');
  }

  // Sliding top drawer (drawer_1)
  k.joint('drawer_1', { pivot: [0, 1.115, 0.294], axis: [0, 0, 1], kind: 'slide', min: 0, max: 0.35, rest: worn ? 0.05 : broken ? 0.18 : 0 }, () => {
    if (!broken) {
      k.box([0, 0.975, 0.294], [0.42, 0.28, 0.024], cabMat, { lod: 2 });
    } else {
      tiltedSlab(k, 0, 1.115, 0.294, 0.42, 0.28, 0.024, -10, cabMat, { lod: 2 });
    }
    k.box([0, 0.985, 0.02], [0.39, 0.19, 0.50], 'metal_dark', { lod: 1 });
    // Manila folders inside top drawer (lod 0)
    for (let f = 0; f < 5; f++) {
      k.box([0, 1.01, -0.15 + f * 0.075], [0.34, 0.20, 0.016], f % 2 ? 'tan' : 'paper', { lod: 0 });
    }
    k.limb([-0.06, 1.115, 0.318], [0.06, 1.115, 0.318], 0.008, worn || broken ? 'rust' : 'chrome', { lod: 0, seg: Math.min(seg, 6) });
    k.box([0, 1.175, 0.315], [0.09, 0.038, 0.012], 'paper', { lod: 0 });
  });

  // Lock cylinder & side scuffs (lod 0)
  k.cyl([0.17, 1.24, 0.305], 0.010, 0.012, 'chrome', { lod: 0, seg: Math.min(seg, 6) });
  if (broken) k.box([0, 0.65, -0.02], [W + 0.02, 0.28, 0.22], 'soot', { lod: 0 });

  k.point('push', [0, 1.05, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, H, 0], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 8. BED [1.4, 0.5, 2.0]  (rest height <= 0.62 m so within 0.5 +/- 25%)
// ---------------------------------------------------------------------------
function buildBed(k, p, { seg, worn, broken, wood, fabric }) {
  const W = 1.40, D = 2.00;
  const hbH = 0.58;

  // Headboard (lod 2)
  if (!broken) {
    k.box([0, 0, -D / 2 + 0.03], [W, hbH, 0.06], wood, { lod: 2 });
  } else {
    k.box([-0.36, 0, -D / 2 + 0.03], [0.68, hbH, 0.06], wood, { lod: 2 });
    k.limb([0.02, 0.45, -D / 2 + 0.03], [0.65, 0.28, -D / 2 + 0.03], 0.026, wood, { lod: 2, seg, caps: false });
  }

  // Front legs & base frame (lod 2)
  k.box([-0.64, 0, D / 2 - 0.04], [0.07, 0.14, 0.07], wood, { lod: 2, skip: ['+y'] });
  k.box([0.64, 0, D / 2 - 0.04], [0.07, 0.14, 0.07], wood, { lod: 2, skip: ['+y'] });
  k.box([0, 0.14, 0.03], [W - 0.02, 0.12, D - 0.06], wood, { lod: 2 });

  // Mattress (lod 2)
  if (!broken) {
    k.box([0, 0.26, 0.03], [W - 0.08, 0.18, D - 0.12], 'paper', { lod: 2 });
  } else {
    tiltedSlab(k, 0, 0.33, 0.03, W - 0.08, 0.17, D - 0.12, -8, 'paper', { lod: 2 });
    k.ball([0.28, 0.37, 0.32], 0.07, 'tan', { lod: 0, squash: [1.3, 0.5, 1.2] });
  }

  // Blanket / duvet & pillows (lod 1 / lod 0, wider & proud of mattress foot so zero coplanar)
  if (!broken) {
    const duvet = k.box([0, 0.34, 0.36], [W - 0.05, 0.115, 1.26], fabric, { lod: 1 });
    k.box([0, 0.44, -0.20], [W - 0.045, 0.025, 0.15], 'paper', { lod: 0 });
    if (worn) scuff(k, duvet, '+z', { x: 0.2, y: 0.03, w: 0.32, h: 0.05 }, 'tan');
    k.ball([-0.33, 0.48, -0.71], 0.15, 'paper', { lod: 1, squash: [1.55, 0.45, 1.0] });
    k.ball([0.33, 0.48, -0.71], 0.15, 'paper', { lod: 1, squash: [1.55, 0.45, 1.0] });
  } else {
    k.box([-0.15, 0.01, 0.55], [0.90, 0.06, 0.80], fabric, { lod: 1, rotY: 24 });
    k.ball([-0.28, 0.45, -0.70], 0.14, 'tan', { lod: 1, squash: [1.4, 0.45, 0.95] });
  }

  // Headboard moulding rail (lod 0)
  if (!broken) k.box([0, hbH, -D / 2 + 0.03], [W + 0.03, 0.03, 0.08], wood, { lod: 0 });

  k.point('push', [0, 0.46, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, hbH, -D / 2 + 0.03], [0, 1, 0]);
  k.point('lie', [0, 0.44, 0.05], [0, 0, 1]);
}

// ---------------------------------------------------------------------------
// 9. SHOP SHELF [1.25, 1.8, 0.9]
// ---------------------------------------------------------------------------
function buildShopShelf(k, p, { seg, worn, broken, shelfMat, shelfTrim, bookMats }) {
  const W = 1.25, H = 1.80, D = 0.90;

  // Gondola base, spine, mid & top shelves (lod 2 = 42 tris; spine butts cleanly against uprights)
  k.box([0, 0, 0], [W, 0.14, D], shelfMat, { lod: 2 });
  k.box([0, 0.14, 0], [W - 0.11, H - 0.14, 0.05], shelfMat, { lod: 2, skip: ['+x', '-x'] });
  if (!broken) {
    k.box([0, 0.94, 0], [W, 0.035, 0.72], shelfMat, { lod: 2 });
    k.box([0, 1.62, 0], [W, 0.04, 0.54], shelfMat, { lod: 2 });
  } else {
    tiltedSlab(k, 0, 0.88, 0, W, 0.035, 0.72, 16, shelfMat, { lod: 2 });
    tiltedSlab(k, 0, 1.56, 0, W, 0.04, 0.54, -13, shelfMat, { lod: 2 });
  }

  // Side uprights & additional tiers (lod 1; uprights span x = +-0.570..+-0.610, inset 15mm inside shelves)
  for (const sx of [-W / 2 + 0.035, W / 2 - 0.035]) {
    if (!broken || sx < 0) {
      k.box([sx, 0.14, 0], [0.04, H - 0.14, 0.08], 'metal_dark', { lod: 1 });
    } else {
      k.limb([sx, 0.14, 0], [sx - 0.08, H - 0.05, 0.06], 0.028, 'metal_dark', { lod: 1, seg });
    }
  }
  const extraTiers = [
    [0.54, 0.80],
    [1.28, 0.62],
  ];
  for (const [ty, td] of extraTiers) {
    if (!broken) {
      k.box([0, ty, 0], [W, 0.032, td], shelfMat, { lod: 1 });
      // Price-rail strips proud on front & back
      k.box([0, ty, td / 2 + 0.006], [W, 0.024, 0.012], shelfTrim, { lod: 0 });
      k.box([0, ty, -td / 2 - 0.006], [W, 0.024, 0.012], shelfTrim, { lod: 0 });
    }
  }
  if (!broken) {
    k.box([0, 0.94, 0.366], [W, 0.024, 0.012], shelfTrim, { lod: 0 });
    k.box([0, 0.94, -0.366], [W, 0.024, 0.012], shelfTrim, { lod: 0 });
  }

  // Stocked goods (lod 0, seeded)
  const stockRows = broken ? [[0.14, 0.32]] : [[0.14, 0.32], [0.572, 0.28], [0.975, 0.24], [1.312, 0.20]];
  for (let r = 0; r < stockRows.length; r++) {
    const [sy, zOff] = stockRows[r];
    for (const side of [-1, 1]) {
      let sx = -W / 2 + 0.10;
      while (sx < W / 2 - 0.12) {
        const skipP = broken ? 0.65 : worn ? 0.45 : 0.15;
        if (k.chance(skipP, `empty_${r}_${side}`)) { sx += 0.14; continue; }
        const mat = k.pick(bookMats, `item_${r}_${side}`);
        if (r % 2 === 0) {
          k.box([sx, sy, side * zOff], [0.09, 0.16, 0.10], mat, { lod: 0 });
        } else {
          k.cyl([sx, sy, side * zOff], 0.036, 0.12, mat, { lod: 0, seg: Math.min(seg, 8) });
        }
        sx += 0.13;
      }
    }
  }

  k.point('push', [0, 1.10, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, H, 0], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 10. WARDROBE [1.0, 2.0, 0.6]
// ---------------------------------------------------------------------------
function buildWardrobe(k, p, { seg, worn, broken, wood, fabric }) {
  const W = 1.00, H = 2.00, D = 0.60;
  const sideT = 0.03, wallD = 0.56, wallZ = -0.02;

  // Carcass (lod 2 = 32 tris: left, right, back, top cornice)
  k.box([-W / 2 + sideT / 2, 0, wallZ], [sideT, H - 0.04, wallD], wood, { lod: 2, skip: ['+y'] });
  k.box([W / 2 - sideT / 2, 0, wallZ], [sideT, H - 0.04, wallD], wood, { lod: 2, skip: ['+y'] });
  k.box([0, 0, -D / 2 + 0.015], [W - sideT * 2, H - 0.04, 0.02], wood, { lod: 2, skip: ['+x', '-x', '+y'] });
  k.box([0, H - 0.04, 0], [W + 0.02, 0.04, D], wood, { lod: 2 });

  // Plinth, interior shelf & clothes rail (lod 1 / lod 0; plinth starts in front of back panel at z = -0.275)
  k.box([0, 0, -0.012], [W - sideT * 2, 0.08, 0.526], wood, { lod: 1, skip: ['+x', '-x', '-z'] });
  k.box([0, 1.56, -0.012], [W - sideT * 2, 0.025, 0.50], wood, { lod: 1, skip: ['+x', '-x', '-z'] });
  if (!broken) {
    k.limb([-0.46, 1.48, 0], [0.46, 1.48, 0], 0.014, 'chrome', { lod: 1, seg: Math.min(seg, 6) });
    for (const hx of [-0.28, -0.05, 0.18]) {
      k.box([hx, 0.72, 0], [0.06, 0.74, 0.34], fabric, { lod: 0 });
    }
  } else {
    k.limb([-0.46, 1.48, 0], [0.44, 1.12, 0.08], 0.014, 'rust', { lod: 1, seg: Math.min(seg, 6) });
  }

  // Left door (door_l) swings outward around left front edge [-0.495, *, 0.285]
  k.joint('door_l', { pivot: [-0.495, 1.015, 0.285], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 105, rest: worn ? 8 : 0 }, () => {
    if (!broken) {
      const dl = k.box([-0.2495, 0.08, 0.273], [0.491, 1.87, 0.024], wood, { lod: 2 });
      k.panel(dl, '+z', { x: 0, y: 0.14, w: 0.36, h: 1.58 }, 'wood_light', { lod: 0, proud: 0.012 });
      k.limb([-0.045, 0.92, 0.302], [-0.045, 1.12, 0.302], 0.010, worn ? 'rust' : 'brass', { lod: 0, seg: Math.min(seg, 6) });
    } else {
      tiltedSlab(k, -0.255, 1.00, 0.273, 0.48, 1.84, 0.024, -6, wood, { lod: 2 });
    }
  });

  // Right door (door_r) swings outward around right front edge [+0.495, *, 0.285]
  k.joint('door_r', { pivot: [0.495, 1.015, 0.285], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 105, rest: 0 }, () => {
    if (!broken) {
      const dr = k.box([0.2495, 0.08, 0.273], [0.491, 1.87, 0.024], wood, { lod: 2 });
      k.panel(dr, '+z', { x: 0, y: 0.14, w: 0.36, h: 1.58 }, 'wood_light', { lod: 0, proud: 0.012 });
      k.limb([0.045, 0.92, 0.302], [0.045, 1.12, 0.302], 0.010, worn ? 'rust' : 'brass', { lod: 0, seg: Math.min(seg, 6) });
    } else {
      // Right door hanging askew from its lower hinge, slightly forward of door_l so zero overlap
      tiltedSlab(k, 0.25, 0.96, 0.302, 0.46, 1.78, 0.024, 14, wood, { lod: 2 });
    }
  });

  k.point('push', [0, 1.15, -D / 2 - 0.02], [0, 0, 1]);
  k.point('top', [0, H, 0], [0, 1, 0]);
}
