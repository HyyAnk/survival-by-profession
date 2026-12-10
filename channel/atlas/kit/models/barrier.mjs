// Fixture family (kit v2, docs/item-models.md): barriers and cover — crowd barricades, water-filled road barriers,
// concrete Jersey barriers, wooden pallets, sandbag walls, traffic cones, and W-beam highway guardrails.
// Frame: ground fixture — origin = footprint centre on ground (y = 0), front faces +Z, +X = right seen from front.
export const meta = {
  id: 'barrier',
  kit: 2,
  group: 'fixture',
  title: 'Barriers and cover',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: {
      list: ['crowd', 'water_filled', 'jersey', 'pallet', 'sandbags', 'cone', 'guardrail'],
    },
    state: { list: ['new', 'worn', 'chipped'] },
  },
  defaults: { variant: 'jersey', state: 'new', seed: 1 },
  anchors: ['cover_front', 'cover_back'],
  samples: [
    { name: 'jersey (new)', variant: 'jersey', state: 'new', seed: 1 },
    { name: 'jersey (chipped)', variant: 'jersey', state: 'chipped', seed: 1 },
    { name: 'crowd (new)', variant: 'crowd', state: 'new', seed: 2 },
    { name: 'water-filled (new)', variant: 'water_filled', state: 'new', seed: 3 },
    { name: 'pallet (new)', variant: 'pallet', state: 'new', seed: 4 },
    { name: 'sandbags (worn)', variant: 'sandbags', state: 'worn', seed: 5 },
    { name: 'cone (new)', variant: 'cone', state: 'new', seed: 6 },
    { name: 'guardrail (chipped)', variant: 'guardrail', state: 'chipped', seed: 7 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod];
  const st = p.state || 'new';
  const worn = st === 'worn';
  const chipped = st === 'chipped';

  // Seeded choices made identically across all LODs and states
  const crowdMatSeed = k.pick(['metal', 'metal', 'metal_dark', 'plastic_yellow'], 'crowd_finish');
  const waterMatSeed = k.pick(['plastic_orange', 'plastic_red', 'plastic_white'], 'water_colour');
  const woodSeed = k.pick(['wood_light', 'wood', 'wood_stock'], 'pallet_wood');
  const bagPrimary = k.pick(['tan', 'tan', 'canvas', 'olive'], 'bag_style');
  const bagSecondary = bagPrimary === 'tan' ? 'canvas' : bagPrimary === 'canvas' ? 'tan' : 'canvas';
  const bagMatPool = [bagPrimary, bagPrimary, bagSecondary];
  const coneMatSeed = k.pick(['plastic_orange', 'plastic_orange', 'plastic_red'], 'cone_colour');
  const railMatSeed = k.pick(['metal', 'chrome', 'metal_dark'], 'guardrail_finish');

  const ctx = {
    seg,
    st,
    worn,
    chipped,
    crowdMatSeed,
    waterMatSeed,
    woodSeed,
    bagMatPool,
    coneMatSeed,
    railMatSeed,
  };

  const builders = {
    crowd: buildCrowd,
    water_filled: buildWaterFilled,
    jersey: buildJersey,
    pallet: buildPallet,
    sandbags: buildSandbags,
    cone: buildCone,
    guardrail: buildGuardrail,
  };
  builders[p.variant]?.(k, p, ctx);
}

function emitCoverAnchors(k, depth) {
  const cz = Math.max(depth / 2 + 0.35, 0.55);
  k.point('cover_front', [0, 0, cz], [0, 0, -1]);
  k.point('cover_back', [0, 0, -cz], [0, 0, 1]);
}

// Rotates a 2D convex cross-section (in Z-Y) extruded along X using k.profile({ rotY: -90 })
// With rotY = -90: profile +x maps to world +z, profile +y maps to world +y, profile width runs along X.
function extrudeX(k, cx, cy, cz, ptsZY, lengthX, mat, o = {}) {
  return k.profile([cx, cy, cz], ptsZY, lengthX, mat, { ...o, rotY: -90 });
}

// ---------------------------------------------------------------------------
// 1. CROWD [2.2, 1.1, 0.6] — interlocking steel pedestrian crowd-control barricade
// ---------------------------------------------------------------------------
function buildCrowd(k, p, { seg, worn, chipped, crowdMatSeed }) {
  const W = 2.20, H = 1.10, D = 0.60;
  const frameMat = worn || chipped ? 'metal_dark' : crowdMatSeed;
  const footMat = 'metal_dark';
  const rFrame = 0.021;
  const xOuter = 1.02;         // outer vertical posts rest directly on the bridge feet (couplers reach +/-1.10 m)
  const yTop = H - rFrame;     // 1.079 m
  const yBotRail = 0.22;

  // LOD2 silhouette (56 tris <= 60): 4 outer tubular bars (caps: false -> 4*8=32) + 2 splayed tapered bridge feet (2*12=24)
  k.limb([-xOuter, 0.04, 0], [-xOuter, yTop, 0], rFrame, frameMat, { lod: 2, seg, caps: false });
  k.limb([xOuter, 0.04, 0], [xOuter, yTop, 0], rFrame, frameMat, { lod: 2, seg, caps: false });
  k.limb([-xOuter, yTop, 0], [xOuter, yTop, 0], rFrame, frameMat, { lod: 2, seg, caps: false });
  k.limb([-xOuter, yBotRail, 0], [xOuter, yBotRail, 0], rFrame * 0.85, frameMat, { lod: 2, seg, caps: false });

  // Splayed flat bridge feet (left & right) directly under outer legs via convex profile extruded along X
  for (const fx of [-xOuter, xOuter]) {
    extrudeX(k, fx, 0, 0, [[-D / 2, 0], [D / 2, 0], [0.06, 0.048], [-0.06, 0.048]], 0.058, footMat, { lod: 2 });
    // Rubber foot end pads (lod: 0)
    for (const fz of [-D / 2 + 0.025, D / 2 - 0.025]) {
      k.box([fx, 0, fz], [0.066, 0.016, 0.05], 'rubber', { lod: 0 });
    }
  }

  // Smooth corner shoulders at top corners (lod: 1)
  k.ball([-xOuter, yTop, 0], rFrame * 1.05, frameMat, { lod: 1, detail: 0 });
  k.ball([xOuter, yTop, 0], rFrame * 1.05, frameMat, { lod: 1, detail: 0 });

  // Vertical picket bars: 15 evenly spaced bars across [-0.88, +0.88]
  // Even indices (8 bars) at lod: 1, odd indices (7 bars) at lod: 0 -> clean progressive LOD
  const nPickets = 15;
  for (let i = 0; i < nPickets; i++) {
    const px = -0.88 + (i / (nPickets - 1)) * 1.76;
    const pLod = i % 2 === 0 ? 1 : 0;
    const isBent = chipped && (i === 6 || i === 7 || i === 8);
    if (isBent) {
      // Bent/damaged middle pickets in chipped state
      const bendZ = i === 7 ? 0.08 : -0.05;
      k.limb([px, yBotRail, 0], [px + (i === 7 ? 0.04 : -0.02), 0.62, bendZ], 0.0095, 'rust', { lod: pLod, seg: Math.min(seg, 8), caps: false });
      if (i !== 7) {
        k.limb([px - 0.02, 0.62, bendZ], [px, yTop, 0], 0.0095, frameMat, { lod: pLod, seg: Math.min(seg, 8), caps: false });
      }
    } else {
      k.limb([px, yBotRail, 0], [px, yTop, 0], 0.0095, frameMat, { lod: pLod, seg: Math.min(seg, 8), caps: false });
    }
  }

  // Side interlocking hook & eye couplers (lod: 0)
  for (const cy of [0.42, 0.86]) {
    // Left (-X) downward hook lugs
    k.limb([-xOuter, cy, 0], [-W / 2 + 0.008, cy, 0], 0.009, frameMat, { lod: 0, seg: 6 });
    k.limb([-W / 2 + 0.01, cy, 0], [-W / 2 + 0.01, cy - 0.055, 0], 0.009, frameMat, { lod: 0, seg: 6 });
    // Right (+X) receiving eye loops
    k.limb([xOuter, cy, -0.015], [W / 2 - 0.008, cy, 0], 0.009, frameMat, { lod: 0, seg: 6 });
    k.limb([xOuter, cy, 0.015], [W / 2 - 0.008, cy, 0], 0.009, frameMat, { lod: 0, seg: 6 });
  }

  // State wear / impact marks
  if (worn || chipped) {
    for (const rx of [-0.55, 0.15, 0.72]) {
      k.limb([rx - 0.07, yTop, 0], [rx + 0.07, yTop, 0], rFrame + 0.002, 'rust', { lod: 0, seg: 6, caps: false });
    }
    k.limb([-0.85, yBotRail, 0], [-0.45, yBotRail, 0], rFrame * 0.92, 'rust', { lod: 0, seg: 6, caps: false });
  }
  if (chipped) {
    // Impact dent / soot scar on upper rail above bent pickets
    k.ball([-0.04, yTop, 0.008], 0.032, 'soot', { lod: 0, squash: [2.2, 0.8, 0.9], detail: 0 });
  }

  emitCoverAnchors(k, D);
}

// ---------------------------------------------------------------------------
// 2. WATER_FILLED [1.5, 0.8, 0.45] — interlocking plastic road safety barrier
// ---------------------------------------------------------------------------
function buildWaterFilled(k, p, { seg, worn, chipped, waterMatSeed }) {
  const W = 1.50, H = 0.80, D = 0.45;
  const bodyW = 1.40; // leaves 0.05 m on each side for interlock lugs -> 1.50 m total
  const bodyMat = worn && waterMatSeed === 'plastic_white' ? 'wall_b' : waterMatSeed;
  const trimMat = 'plastic_black';

  // LOD2 silhouette (32 tris <= 60): 2 stacked convex Jersey profiles along X
  extrudeX(k, 0, 0, 0, [
    [-D / 2, 0],
    [D / 2, 0],
    [D / 2 - 0.015, 0.14],
    [0.105, 0.30],
    [-0.105, 0.30],
    [-D / 2 + 0.015, 0.14],
  ], bodyW, bodyMat, { lod: 2 });

  extrudeX(k, 0, 0.30, 0, [
    [-0.105, 0],
    [0.105, 0],
    [0.072, 0.47],
    [0.055, 0.50],
    [-0.055, 0.50],
    [-0.072, 0.47],
  ], bodyW, bodyMat, { lod: 2 });

  // End interlocking pin & lug knuckles (lod: 1)
  // Left (-X) double lug ears
  for (const ly of [0.16, 0.46]) {
    k.box([-bodyW / 2 - 0.025, ly, 0], [0.05, 0.10, 0.08], bodyMat, { lod: 1 });
  }
  // Right (+X) offset mating lug + locking pin
  k.box([bodyW / 2 + 0.025, 0.31, 0], [0.05, 0.12, 0.08], bodyMat, { lod: 1 });
  k.cyl([bodyW / 2 + 0.032, 0.12, 0], 0.018, 0.52, trimMat, { lod: 0, seg: Math.min(seg, 8) });

  // Top water filler cap (lod: 1) & drain bung (lod: 0)
  if (!chipped) {
    k.cyl([0.36, H - 0.005, 0], 0.042, 0.032, trimMat, { lod: 1, seg: Math.min(seg, 10) });
  } else {
    // Missing filler cap in chipped state — open dark filler neck
    k.cyl([0.36, H - 0.005, 0], 0.038, 0.024, 'soot', { lod: 1, seg: Math.min(seg, 10) });
  }
  k.cyl([-0.46, 0.06, D / 2 - 0.015], 0.024, 0.028, trimMat, { lod: 0, seg: 8 });

  // Lower forklift pocket recesses on front & back toes (lod: 0)
  for (const fx of [-0.36, 0.36]) {
    for (const fz of [-D / 2 + 0.012, D / 2 - 0.012]) {
      k.box([fx, 0.008, fz], [0.19, 0.082, 0.026], trimMat, { lod: 0 });
    }
  }
  // Moulded vertical stiffener ribs on upper slopes (lod: 0)
  for (const rx of [-0.45, 0, 0.45]) {
    k.limb([rx, 0.32, 0.104], [rx, 0.74, 0.075], 0.014, bodyMat, { lod: 0, seg: 6 });
    k.limb([rx, 0.32, -0.104], [rx, 0.74, -0.075], 0.014, bodyMat, { lod: 0, seg: 6 });
  }

  // Wear & chipped damage
  if (worn || chipped) {
    for (const sx of [-0.32, 0.22]) {
      k.ball([sx, 0.18, D / 2 - 0.03], 0.035, 'soot', { lod: 0, squash: [2.8, 0.6, 0.5], detail: 0 });
      k.ball([-sx, 0.55, -0.085], 0.028, 'soot', { lod: 0, squash: [2.4, 0.8, 0.4], detail: 0 });
    }
  }
  if (chipped) {
    // Cracked/gouged upper corner and split side wall
    k.ball([-0.55, 0.74, 0.04], 0.055, 'soot', { lod: 1, squash: [1.5, 0.9, 1.0], detail: 0 });
    k.ball([0.10, 0.52, 0.088], 0.042, 'soot', { lod: 0, squash: [1.6, 1.1, 0.5], detail: 0 });
    k.ball([0.10, 0.52, 0.095], 0.018, 'gun_black', { lod: 0, detail: 0 });
  }

  emitCoverAnchors(k, D);
}

// ---------------------------------------------------------------------------
// 3. JERSEY [3.0, 0.81, 0.6] — precast concrete highway Jersey barrier
// ---------------------------------------------------------------------------
function buildJersey(k, p, { seg, worn, chipped }) {
  const W = 3.00, H = 0.81, D = 0.60;
  const concMat = 'concrete';

  // LOD2 silhouette (40 tris <= 60): 2 stacked convex Jersey concrete profiles along X
  extrudeX(k, 0, 0, 0, [
    [-D / 2, 0],
    [D / 2, 0],
    [D / 2, 0.08],
    [0.125, 0.33],
    [-0.125, 0.33],
    [-D / 2, 0.08],
  ], W, concMat, { lod: 2 });

  extrudeX(k, 0, 0.33, 0, [
    [-0.125, 0],
    [0.125, 0],
    [0.075, 0.45],
    [0.055, 0.48],
    [-0.055, 0.48],
    [-0.075, 0.45],
  ], W, concMat, { lod: 2 });

  // End tongue-and-groove shear keyways & top rebar lifting eyes (lod: 1 / lod: 0)
  k.box([W / 2 + 0.015, 0.14, 0], [0.03, 0.52, 0.09], concMat, { lod: 1 });
  k.box([-W / 2 - 0.008, 0.14, 0], [0.016, 0.52, 0.11], 'wall_b', { lod: 0 });
  for (const lx of [-0.95, 0.95]) {
    // Lifting pin recesses & steel hooks
    k.cyl([lx, H - 0.005, 0], 0.022, 0.012, 'soot', { lod: 0, seg: 8 });
    k.limb([lx - 0.02, H, 0], [lx, H + 0.025, 0], 0.008, 'rust', { lod: 0, seg: 6 });
    k.limb([lx, H + 0.025, 0], [lx + 0.02, H, 0], 0.008, 'rust', { lod: 0, seg: 6 });
  }

  // Drainage scupper shadow blocks along bottom toe (lod: 0)
  for (const sx of [-0.80, 0.80]) {
    k.box([sx, 0, 0], [0.28, 0.045, D + 0.012], 'soot', { lod: 0 });
  }

  // Worn state: tire rubs and base grime
  if (worn || chipped) {
    for (const gx of [-1.05, -0.25, 0.65]) {
      k.ball([gx, 0.12, D / 2 - 0.02], 0.045, 'soot', { lod: 0, squash: [3.2, 0.8, 0.5], detail: 0 });
      k.ball([gx + 0.3, 0.18, -D / 2 + 0.05], 0.040, 'soil', { lod: 0, squash: [2.8, 0.7, 0.5], detail: 0 });
    }
  }

  // Chipped state (E042 'chips' rule): bullet craters, concrete spall rims, chipped top ridge, exposed rebar
  if (chipped) {
    const craters = [
      // [x, y, z, r, rot] on +Z upper wall & slope
      [-0.85, 0.58, 0.095, 0.046],
      [-0.42, 0.66, 0.086, 0.052],
      [0.18, 0.44, 0.112, 0.048],
      [0.52, 0.62, 0.092, 0.055],
      [0.98, 0.24, 0.185, 0.050],
      // -Z side exit/ricochet chips
      [-0.15, 0.60, -0.092, 0.044],
      [0.64, 0.52, -0.102, 0.048],
    ];
    for (let i = 0; i < craters.length; i++) {
      const [cx, cy, cz, cr] = craters[i];
      const dirZ = cz >= 0 ? 1 : -1;
      // Outer lighter concrete spall ring (lod: 1 so mid-range shows battle damage!)
      k.ball([cx, cy, cz], cr, 'sidewalk', { lod: 1, squash: [1.35, 1.15, 0.35], detail: 0 });
      // Dark bullet crater pit inside
      k.ball([cx, cy, cz + dirZ * 0.008], cr * 0.55, 'gun_black', { lod: 1, squash: [1.1, 1.0, 0.32], detail: 0 });
      // Jagged spall chunks around rim (lod: 0)
      k.ball([cx + cr * 0.8, cy - cr * 0.4, cz + dirZ * 0.006], cr * 0.35, 'wall_b', { lod: 0, detail: 0 });
      k.ball([cx - cr * 0.7, cy + cr * 0.5, cz + dirZ * 0.006], cr * 0.32, 'wall_b', { lod: 0, detail: 0 });
    }
    // Chipped top edge notch + exposed twisted rebar stubs
    k.ball([0.35, H - 0.02, 0.01], 0.075, 'soot', { lod: 1, squash: [2.2, 0.55, 0.9], detail: 0 });
    k.ball([-0.62, H - 0.015, -0.01], 0.060, 'gun_black', { lod: 0, squash: [1.8, 0.5, 0.85], detail: 0 });
    k.limb([0.28, H - 0.02, 0], [0.39, H + 0.035, 0.025], 0.0075, 'rust', { lod: 0, seg: 6 });
    k.limb([0.34, H - 0.02, -0.01], [0.44, H + 0.022, -0.02], 0.0075, 'rust', { lod: 0, seg: 6 });
  }

  emitCoverAnchors(k, D);
}

// ---------------------------------------------------------------------------
// 4. PALLET [1.2, 0.144, 0.8] — wooden Euro shipping pallet
// ---------------------------------------------------------------------------
function buildPallet(k, p, { worn, chipped, woodSeed }) {
  const W = 1.20, H = 0.144, D = 0.80;
  const deckMat = worn || chipped ? 'wood_stock' : woodSeed;
  const blockMat = worn || chipped ? 'wood_stock' : 'wood';

  const bT = 0.022;  // bottom board thickness (y: 0 -> 0.022)
  const blkH = 0.078; // spacer block height (y: 0.022 -> 0.100)
  const strT = 0.022; // stringer thickness (y: 0.100 -> 0.122)
  const topT = 0.022; // top deck slat thickness (y: 0.122 -> 0.144)

  // Bottom deck boards (outer 2 at lod: 2 = 20 tris; middle at lod: 1 = 10 tris)
  for (const bz of [-0.35, 0, 0.35]) {
    const bLod = bz === 0 ? 1 : 2;
    k.box([0, 0, bz], [W, bT, 0.10], deckMat, { lod: bLod });
  }

  // 9 spacer blocks (lod: 1; skip top/bottom hidden faces -> 9 * 8 = 72 tris)
  for (const bx of [-0.53, 0, 0.53]) {
    for (const bz of [-0.35, 0, 0.35]) {
      if (chipped && bx === 0.53 && bz === 0.35) {
        // Broken/split corner block
        k.box([bx - 0.02, bT, bz - 0.015], [0.09, blkH, 0.07], 'soot', { lod: 1, skip: ['+y', '-y'] });
      } else {
        k.box([bx, bT, bz], [0.14, blkH, 0.10], blockMat, { lod: 1, skip: ['+y', '-y'] });
      }
    }
  }

  // 3 transverse stringers along Z (lod: 1 -> 3 * 12 = 36 tris)
  for (const sx of [-0.53, 0, 0.53]) {
    k.box([sx, bT + blkH, 0], [0.14, strT, D], blockMat, { lod: 1 });
  }

  // Top deck slats: 7 slats across [-0.35, +0.35]
  // Outer 2 + center slat at lod: 2 (3 * 12 = 36 tris -> total LOD2 = 20 + 36 = 56 tris <= 60!)
  // Intermediate slats at lod: 1 / lod: 0
  const topZs = [-0.35, -0.233, -0.116, 0, 0.116, 0.233, 0.35];
  for (let i = 0; i < topZs.length; i++) {
    const tz = topZs[i];
    const sLod = (i === 0 || i === 3 || i === 6) ? 2 : (i === 1 || i === 5 ? 1 : 0);
    const slatW = (i === 0 || i === 3 || i === 6) ? 0.10 : 0.088;
    if (chipped && i === 5) {
      // Snapped top slat: left stub only + angled splintered plank
      k.box([-0.28, bT + blkH + strT, tz], [0.64, topT, slatW], deckMat, { lod: sLod });
      k.profile([0.28, bT + blkH + strT + 0.025, tz], [[-0.22, -0.011], [0.22, -0.04], [0.22, -0.018], [-0.22, 0.011]], slatW, 'wood_light', { lod: 1 });
    } else {
      k.box([0, bT + blkH + strT, tz], [W, topT, slatW], deckMat, { lod: sLod });
    }
  }

  // Close-up details (lod: 0): nail heads & corner cleat stamps
  for (const bx of [-0.53, 0, 0.53]) {
    for (const bz of [-0.35, 0, 0.35]) {
      k.cyl([bx, H, bz], 0.008, 0.007, 'metal_dark', { lod: 0, seg: 6 });
    }
  }

  if (worn || chipped) {
    k.ball([-0.22, H, 0.12], 0.04, 'soot', { lod: 0, squash: [3.0, 0.25, 1.4], detail: 0 });
    k.ball([0.35, H, -0.20], 0.035, 'soil', { lod: 0, squash: [2.5, 0.25, 1.2], detail: 0 });
  }

  emitCoverAnchors(k, D);
}

// ---------------------------------------------------------------------------
// 5. SANDBAGS [1.5, 0.9, 0.6] — staggered bunker wall of squashed sandbags (k.ball)
// ---------------------------------------------------------------------------
function buildSandbags(k, p, { worn, chipped, bagMatPool }) {
  const W = 1.50, H = 0.90, D = 0.60;
  const mainBagMat = worn ? 'canvas' : bagMatPool[0];

  // LOD2 silhouette (20 tris <= 60): tapered sandbag berm core tucked safely inside the outer k.ball courses
  extrudeX(k, 0, 0.04, 0, [
    [-0.17, 0],
    [0.17, 0],
    [0.15, 0.22],
    [0.10, 0.56],
    [0.06, 0.70],
    [-0.06, 0.70],
    [-0.10, 0.56],
    [-0.15, 0.22],
  ], 1.24, mainBagMat, { lod: 2 });

  // Staggered courses of soft squashed k.ball sandbags (lod: 1 at detail 0, lod: 0 bumps detail 1 on front/top!)
  const bagDetail = k.lod === 0 ? 1 : 0;
  const rows = [
    // course 0 (bottom, 2 deep x 3 wide = 6 bags)
    { y: 0.095, zOffs: [-0.145, 0.145], xs: [-0.49, 0, 0.49], sx: 1.78, sy: 0.68, sz: 1.04 },
    // course 1 (staggered 2 deep x 3 wide = 6 bags)
    { y: 0.265, zOffs: [-0.135, 0.135], xs: [-0.46, 0, 0.46], sx: 1.68, sy: 0.66, sz: 1.00, shiftX: 0.06 },
    // course 2 (2 deep x 3 wide = 6 bags)
    { y: 0.435, zOffs: [-0.115, 0.115], xs: [-0.46, 0, 0.46], sx: 1.65, sy: 0.66, sz: 0.96 },
    // course 3 (2 deep x 2 wide = 4 bags)
    { y: 0.605, zOffs: [-0.09, 0.09], xs: [-0.33, 0.33], sx: 1.92, sy: 0.67, sz: 0.94 },
    // course 4 (top ridge, 3 bags)
    { y: 0.785, zOffs: [0], xs: [-0.42, 0, 0.42], sx: 1.68, sy: 0.68, sz: 1.14 },
  ];

  let idx = 0;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (const zOff of row.zOffs) {
      for (const bx of row.xs) {
        idx++;
        const mat = worn
          ? (idx % 3 === 0 ? 'olive' : 'canvas')
          : bagMatPool[idx % bagMatPool.length];
        const jx = ((idx * 17) % 7 - 3) * 0.008 + (row.shiftX && zOff > 0 ? row.shiftX : row.shiftX ? -row.shiftX : 0);
        const jz = ((idx * 13) % 5 - 2) * 0.006;
        const cx = bx + jx;
        const cz = zOff + jz;

        // Burst middle-top bag in chipped state
        if (chipped && r === 4 && bx === 0) {
          k.ball([cx - 0.08, row.y - 0.01, cz], 0.14, mat, { lod: 1, squash: [1.1, 0.58, 1.05], detail: bagDetail });
          k.ball([cx + 0.09, row.y - 0.01, cz], 0.14, mat, { lod: 1, squash: [1.1, 0.58, 1.05], detail: bagDetail });
          k.ball([cx, row.y - 0.02, cz + 0.04], 0.095, 'soil', { lod: 1, squash: [1.6, 0.55, 1.4], detail: 0 });
          k.ball([cx, row.y + 0.03, cz + 0.02], 0.055, 'soot', { lod: 0, squash: [1.3, 0.6, 1.1], detail: 0 });
        } else {
          // Use detail 1 only on front/top hero bags at LOD0 to stay well under 2500 tris
          const useDetail = (k.lod === 0 && (zOff >= 0 || r >= 3)) ? 1 : 0;
          k.ball([cx, row.y, cz], 0.15, mat, {
            lod: 1,
            squash: [row.sx, row.sy, row.sz],
            detail: useDetail,
          });
        }

        // Tied bag neck ears & twine knots on end bags at LOD0
        if (k.lod === 0 && (bx <= -0.42 || bx >= 0.42)) {
          const side = bx < 0 ? -1 : 1;
          const earX = cx + side * 0.24;
          k.ball([earX, row.y, cz], 0.048, mat, { lod: 0, squash: [0.9, 0.7, 1.1], detail: 0 });
          k.limb([earX - side * 0.02, row.y - 0.02, cz], [earX - side * 0.02, row.y + 0.02, cz], 0.012, 'rope', { lod: 0, seg: 6 });
        }
      }
    }
  }

  // Spilled sand & bullet scars on lower front bags in worn/chipped states
  if (worn || chipped) {
    k.ball([-0.26, 0.04, 0.24], 0.075, 'soil', { lod: 0, squash: [2.2, 0.5, 1.2], detail: 0 });
    k.ball([0.34, 0.04, 0.23], 0.065, 'soil', { lod: 0, squash: [1.9, 0.45, 1.1], detail: 0 });
  }
  if (chipped) {
    k.ball([-0.22, 0.46, 0.24], 0.038, 'soot', { lod: 0, squash: [1.2, 0.9, 0.5], detail: 0 });
    k.ball([0.24, 0.29, 0.26], 0.042, 'soot', { lod: 0, squash: [1.3, 0.9, 0.5], detail: 0 });
  }

  emitCoverAnchors(k, D);
}

// ---------------------------------------------------------------------------
// 6. CONE [0.35, 0.7, 0.35] — traffic safety cone with plain white collar band
// ---------------------------------------------------------------------------
function buildCone(k, p, { seg, worn, chipped, coneMatSeed }) {
  const W = 0.35, H = 0.70, D = 0.35;
  const coneMat = coneMatSeed;
  const baseH = 0.044;
  const coneR0 = 0.135;
  const coneR1 = 0.036;
  const coneH = H - baseH; // 0.656 m

  const rAt = (y) => coneR0 + ((y - baseH) / coneH) * (coneR1 - coneR0);

  // Heavy square rubber base (lod: 2 -> 10 tris)
  k.box([0, 0, 0], [W, baseH, D], 'rubber', { lod: 2 });

  // Main tapered cone body (lod: 2 -> 20 tris at seg=6; total LOD2 = 30 tris <= 60)
  k.cyl([0, baseH, 0], coneR0, coneH, coneMat, { rTop: coneR1, seg: Math.max(6, seg), lod: 2 });

  // Plain solid white reflective collar band (lod: 1; NO text or stripes)
  const collarMat = worn || chipped ? 'wall_b' : 'plastic_white';
  k.cyl([0, 0.33, 0], rAt(0.33) + 0.004, 0.17, collarMat, {
    rTop: rAt(0.50) + 0.004,
    seg: Math.max(6, seg),
    lod: 1,
  });

  // Lower moulded octagonal collar flange & raised corner grip pads (lod: 0)
  k.cyl([0, baseH, 0], 0.152, 0.028, coneMat, { rTop: 0.140, seg: 8, lod: 0 });
  for (const fx of [-0.115, 0.115]) {
    for (const fz of [-0.115, 0.115]) {
      if (chipped && fx > 0 && fz > 0) continue; // missing/chipped corner pad
      k.box([fx, baseH, fz], [0.068, 0.012, 0.068], 'plastic_black', { lod: 0, skip: ['-y'] });
    }
  }

  // Hollow top rim & dark bore (lod: 0)
  k.cyl([0, H - 0.014, 0], coneR1 + 0.005, 0.014, coneMat, { rTop: coneR1 + 0.003, seg, lod: 0 });
  k.cyl([0, H - 0.007, 0], coneR1 - 0.010, 0.010, 'soot', { rTop: coneR1 - 0.010, seg, lod: 0 });

  if (worn || chipped) {
    k.ball([0.05, 0.22, 0.105], 0.030, 'soot', { lod: 0, squash: [1.8, 0.8, 0.5], detail: 0 });
    k.ball([-0.04, 0.42, -0.075], 0.025, 'soot', { lod: 0, squash: [1.5, 0.9, 0.5], detail: 0 });
  }
  if (chipped) {
    // Chipped corner gouge + cracked rim
    k.ball([0.135, 0.028, 0.135], 0.036, 'soot', { lod: 1, squash: [1.2, 0.7, 1.2], detail: 0 });
    k.ball([0.025, H - 0.01, 0.025], 0.022, 'soot', { lod: 0, detail: 0 });
  }

  emitCoverAnchors(k, D);
}

// ---------------------------------------------------------------------------
// 7. GUARDRAIL [4.0, 0.75, 0.3] — highway W-beam steel guardrail span
// ---------------------------------------------------------------------------
function buildGuardrail(k, p, { seg, worn, chipped, railMatSeed }) {
  const W = 4.00, H = 0.75, D = 0.30;
  const railMat = worn || chipped ? 'metal_dark' : railMatSeed;
  const postMat = 'metal_dark';

  // Posts: 2 outer posts at lod: 2 (20 tris) + center post at lod: 1 (10 tris)
  // Web is 0.032 m wide so front/back I-beam flanges can be added cleanly at lod: 0 without coplanar overlap!
  const postXs = [-1.35, 0, 1.35];
  for (const px of postXs) {
    const pLod = px === 0 ? 1 : 2;
    const isBentPost = chipped && px === 0;
    if (isBentPost) {
      // Impact-tilted center post in chipped state
      extrudeX(k, px, 0, -0.09, [
        [-0.06, 0],
        [0.06, 0],
        [-0.02, 0.73],
        [-0.14, 0.73],
      ], 0.040, 'rust', { lod: pLod });
    } else {
      k.box([px, 0, -0.09], [0.032, H - 0.01, 0.12], postMat, { lod: pLod });
      // Front & rear I-beam flanges (lod: 0)
      k.box([px, 0, -0.023], [0.10, H - 0.01, 0.014], postMat, { lod: 0 });
      k.box([px, 0, -0.157], [0.10, H - 0.01, 0.014], postMat, { lod: 0 });
    }
  }

  // Offset spacer blocks between posts & W-beam (lod: 1)
  for (const px of postXs) {
    const sz = chipped && px === 0 ? -0.03 : 0.017;
    k.box([px, 0.39, sz], [0.11, 0.34, 0.066], postMat, { lod: 1 });
  }

  // Corrugated W-beam rail (lod: 2): center valley web (12 tris) + upper crest (12 tris) + lower crest (12 tris) = 36 tris
  // Total LOD2 = 20 (posts) + 36 (W-beam) = 56 tris <= 60!
  const railLen = 3.94;
  k.box([0, 0.49, 0.072], [railLen, 0.14, 0.044], railMat, { lod: 2 });
  extrudeX(k, 0, 0, 0, [
    [0.06, 0.60],
    [0.148, 0.635],
    [0.148, 0.695],
    [0.06, 0.73],
  ], railLen, railMat, { lod: 2 });
  extrudeX(k, 0, 0, 0, [
    [0.06, 0.39],
    [0.148, 0.425],
    [0.148, 0.485],
    [0.06, 0.52],
  ], railLen, railMat, { lod: 2 });

  // Splice plates & hex bolts at ends and posts (lod: 0)
  for (const sx of [-1.88, -1.35, 0, 1.35, 1.88]) {
    for (const by of [0.455, 0.665]) {
      k.cyl([sx, by, 0.146], 0.011, 0.012, 'chrome', { lod: 0, seg: 6 });
    }
  }
  // End safety caps (lod: 0), tucked cleanly past rail ends to reach full 4.0 m width with no coplanar overlap
  for (const ex of [-W / 2 + 0.015, W / 2 - 0.015]) {
    k.box([ex, 0.38, 0.10], [0.03, 0.36, 0.12], 'metal_dark', { lod: 0 });
  }

  if (worn || chipped) {
    for (const rx of [-1.1, 0.5, 1.4]) {
      k.ball([rx, 0.66, 0.145], 0.045, 'rust', { lod: 0, squash: [3.6, 0.5, 0.35], detail: 0 });
      k.ball([rx - 0.2, 0.45, 0.145], 0.040, 'rust', { lod: 0, squash: [3.0, 0.5, 0.35], detail: 0 });
    }
  }
  if (chipped) {
    // Crash dent & scrape gouge in middle of guardrail
    k.ball([0.05, 0.56, 0.135], 0.085, 'soot', { lod: 1, squash: [4.2, 1.2, 0.4], detail: 0 });
    k.ball([-0.15, 0.66, 0.148], 0.055, 'rust', { lod: 0, squash: [2.8, 0.7, 0.35], detail: 0 });
  }

  emitCoverAnchors(k, D);
}
