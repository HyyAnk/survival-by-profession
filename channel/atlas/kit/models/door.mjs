// Ground fixture (kit v2, docs/item-models.md): Door family matching City Kit door openings.
// Frame: ground fixture — origin = [0, 0, 0] middle of threshold on y = 0, outside faces +Z, +X = right from front.
// Anchors: front (+0.9 m), back (-0.9 m), handle_front & handle_back (inside the moving leaf / slide / curtain joint).
export const meta = {
  id: 'door',
  kit: 2,
  group: 'fixture',
  title: 'Door family (fits City Kit door openings)',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['wood', 'glass', 'steel', 'bars', 'double', 'sliding_glass', 'roller'] },
    state: { list: ['closed', 'locked', 'broken', 'barricaded'] },
    w: {
      min: 0.85,
      max: 4.0,
      step: 0.05,
      affectsSize: true,
      byVariant: {
        wood: [0.85, 1.3],
        glass: [0.9, 1.35],
        steel: [0.85, 1.25],
        bars: [0.85, 1.3],
        double: [1.5, 2.2],
        sliding_glass: [1.6, 2.6],
        roller: [2.2, 4.0],
      },
    },
    h: {
      min: 2.0,
      max: 3.6,
      step: 0.05,
      affectsSize: true,
      byVariant: {
        wood: [2.0, 2.5],
        glass: [2.0, 2.6],
        steel: [2.0, 2.5],
        bars: [2.0, 2.5],
        double: [2.1, 2.7],
        sliding_glass: [2.1, 2.7],
        roller: [2.2, 3.6],
      },
    },
    frame: { bool: true },
    swing: { list: ['in', 'out'] },
  },
  defaults: { variant: 'wood', state: 'closed', frame: true, swing: 'in', seed: 1 },
  anchors: ['front', 'back', 'handle_front', 'handle_back'],
  samples: [
    { name: 'wood, closed', variant: 'wood', state: 'closed', frame: true, swing: 'in', seed: 1 },
    { name: 'glass, swing out', variant: 'glass', state: 'closed', frame: true, swing: 'out', seed: 2 },
    { name: 'steel, locked', variant: 'steel', state: 'locked', frame: true, swing: 'in', seed: 3 },
    { name: 'bars, broken', variant: 'bars', state: 'broken', frame: true, swing: 'in', seed: 4 },
    { name: 'double, barricaded', variant: 'double', state: 'barricaded', frame: true, swing: 'out', seed: 5 },
    { name: 'sliding glass', variant: 'sliding_glass', state: 'closed', frame: true, swing: 'in', seed: 6 },
    { name: 'roller shutter', variant: 'roller', state: 'closed', frame: true, swing: 'in', seed: 7 },
  ],
};

const SPECS = {
  wood: { w: 1.1, h: 2.3, d: 0.12 },
  glass: { w: 1.1, h: 2.3, d: 0.10 },
  steel: { w: 1.0, h: 2.2, d: 0.12 },
  bars: { w: 1.0, h: 2.2, d: 0.10 },
  double: { w: 1.8, h: 2.4, d: 0.12 },
  sliding_glass: { w: 2.0, h: 2.4, d: 0.15 },
  roller: { w: 3.0, h: 3.0, d: 0.40 },
};

export function build(k, p) {
  const seg = [10, 6, 4][k.lod];
  const variant = p.variant || 'wood';
  const spec = SPECS[variant] || SPECS.wood;
  const w = p.w ?? spec.w;
  const h = p.h ?? spec.h;
  const d = spec.d;
  const st = p.state || 'closed';
  const hasFrame = p.frame !== false;
  const swingOut = p.swing === 'out';

  // Seeded choices made identically across all LODs before any branching
  const woodLeafMat = k.pick(['wood', 'wood_stock', 'wood_light'], 'wood finish');
  const doubleLeafMat = k.pick(['wood_stock', 'wood', 'door'], 'double finish');
  const frameTone = k.pick(['trim', 'wood_stock', 'metal_dark'], 'frame finish');
  const steelMat = k.pick(['metal_dark', 'gun_metal', 'door'], 'steel finish');
  const hwMat = k.pick(['brass', 'chrome', 'metal'], 'hardware finish');
  const rollerMat = k.pick(['metal', 'metal_dark', 'accent'], 'roller finish');

  const ctx = {
    seg,
    w,
    h,
    d,
    st,
    isClosed: st === 'closed',
    isLocked: st === 'locked',
    isBroken: st === 'broken',
    isBarricaded: st === 'barricaded',
    hasFrame,
    swingOut,
    woodLeafMat,
    doubleLeafMat,
    frameTone,
    steelMat,
    hwMat,
    rollerMat,
  };

  k.point('front', [0, 0, 0.9], [0, 0, -1]);
  k.point('back', [0, 0, -0.9], [0, 0, 1]);

  ({
    wood: buildWood,
    glass: buildGlass,
    steel: buildSteel,
    bars: buildBars,
    double: buildDouble,
    sliding_glass: buildSlidingGlass,
    roller: buildRoller,
  })[variant]?.(k, ctx);
}

// -----------------------------------------------------------------------------
// Shared helpers
// -----------------------------------------------------------------------------

// Outer perimeter jambs + top header + low threshold sill (28 tris at LOD2)
function drawPerimeterFrame(k, w, h, d, jambW, headerH, frameMat, sillMat, hasFrame) {
  if (!hasFrame) return { wIn: w, hIn: h, yBase: 0.012 };
  const jambH = h - headerH;
  // Left & right jambs stopping cleanly beneath header (zero overlap)
  k.box([-(w / 2 - jambW / 2), 0, 0], [jambW, jambH, d], frameMat, { lod: 2, skip: ['-y', '+y'] });
  k.box([w / 2 - jambW / 2, 0, 0], [jambW, jambH, d], frameMat, { lod: 2, skip: ['-y', '+y'] });
  // Top header spanning full width
  k.box([0, jambH, 0], [w, headerH, d], frameMat, { lod: 2 });
  // Low metal threshold sill plate (LOD0)
  k.box([0, 0, 0], [w - jambW * 2 - 0.004, 0.012, d - 0.004], sillMat, { lod: 0, skip: ['-y', '+x', '-x'] });
  return { wIn: w - jambW * 2 - 0.008, hIn: jambH - 0.016, yBase: 0.014 };
}

// 3 hinge barrel knuckles along hinge pivot edge (LOD0)
function drawHinges(k, hingeX, yBase, hLeaf, hingeZ, mat, seg) {
  for (const frac of [0.14, 0.5, 0.86]) {
    const hy = yBase + hLeaf * frac;
    k.limb([hingeX, hy - 0.04, hingeZ], [hingeX, hy + 0.04, hingeZ], 0.009, mat, { lod: 0, seg: Math.min(seg, 6) });
  }
}

// Lever handles + escutcheon plates on +Z and -Z faces + handle_front / handle_back anchors
function drawLeverSet(k, handleX, handleY, leafZ, leafT, hwMat, seg, broken = false, opts = {}) {
  const zF = leafZ + leafT / 2;
  const zB = leafZ - leafT / 2;
  const escT = opts.escT ?? 0.010; // >= MIN_SEP (8 mm) & >= MIN_PART (6 mm)
  const standOff = opts.standOff ?? 0.028;
  const leverR = opts.leverR ?? 0.008;
  const leverDir = -1; // lever points back toward hinge (-X)

  // Front (+Z) escutcheon + lever
  k.box([handleX, handleY - 0.055, zF + escT / 2], [0.042, 0.14, escT], hwMat, { lod: 0, skip: ['-z'] });
  if (!broken) {
    k.limb([handleX, handleY, zF + escT], [handleX, handleY, zF + escT + standOff], leverR + 0.001, hwMat, { lod: 1, seg: Math.min(seg, 6) });
    k.limb([handleX, handleY, zF + escT + standOff], [handleX + leverDir * 0.11, handleY, zF + escT + standOff], leverR, hwMat, { lod: 1, seg: Math.min(seg, 6) });
  } else {
    // Drooping broken front lever
    k.limb([handleX, handleY, zF + escT], [handleX + leverDir * 0.08, handleY - 0.07, zF + escT + standOff * 0.85], leverR, hwMat, { lod: 1, seg: Math.min(seg, 6) });
  }

  // Back (-Z) escutcheon + lever
  k.box([handleX, handleY - 0.055, zB - escT / 2], [0.042, 0.14, escT], hwMat, { lod: 0, skip: ['+z'] });
  k.limb([handleX, handleY, zB - escT], [handleX, handleY, zB - escT - standOff], leverR + 0.001, hwMat, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([handleX, handleY, zB - escT - standOff], [handleX + leverDir * 0.11, handleY, zB - escT - standOff], leverR, hwMat, { lod: 1, seg: Math.min(seg, 6) });

  k.point('handle_front', [handleX + leverDir * 0.055, handleY, zF + escT + standOff], [0, 0, 1]);
  k.point('handle_back', [handleX + leverDir * 0.055, handleY, zB - escT - standOff], [0, 0, -1]);
}

// Vertical tubular D-pull handles on both faces (glass & sliding_glass)
function drawPullBarSet(k, handleX, handleY, leafZ, leafT, hwMat, seg, broken = false, barH = 0.34) {
  const zF = leafZ + leafT / 2;
  const zB = leafZ - leafT / 2;
  const standOff = 0.025;

  for (const sz of [1, -1]) {
    if (broken && sz === 1) continue;
    const zBase = sz > 0 ? zF : zB;
    const zGrip = zBase + sz * standOff;
    k.limb([handleX, handleY - barH / 2, zBase], [handleX, handleY - barH / 2, zGrip], 0.008, hwMat, { lod: 0, seg: Math.min(seg, 6) });
    k.limb([handleX, handleY + barH / 2, zBase], [handleX, handleY + barH / 2, zGrip], 0.008, hwMat, { lod: 0, seg: Math.min(seg, 6) });
    k.limb([handleX, handleY - barH / 2 - 0.015, zGrip], [handleX, handleY + barH / 2 + 0.015, zGrip], 0.010, hwMat, { lod: 1, seg: Math.min(seg, 6) });
  }

  k.point('handle_front', [handleX, handleY, zF + standOff], [0, 0, 1]);
  k.point('handle_back', [handleX, handleY, zB - standOff], [0, 0, -1]);
}

// Heavy deadbolt + padlock hasp for 'locked' state
function drawLockHardware(k, lockX, lockY, leafZ, leafT, seg, chainWrap = false) {
  const zF = leafZ + leafT / 2;
  const zB = leafZ - leafT / 2;
  const housingT = 0.018;

  for (const sz of [1, -1]) {
    const zFace = sz > 0 ? zF : zB;
    // Heavy deadbolt plate
    k.box([lockX, lockY - 0.035, zFace + sz * (housingT / 2)], [0.068, 0.072, housingT], 'gun_metal', { lod: 1 });
    // Thrown deadbolt bar
    k.box([lockX + 0.03, lockY - 0.012, zFace + sz * (housingT + 0.006)], [0.055, 0.024, 0.012], 'metal', { lod: 0 });
  }
  // Brass padlock hanging on front hasp
  const padZ = zF + housingT + 0.016;
  k.box([lockX, lockY - 0.092, padZ], [0.044, 0.052, 0.022], 'brass', { lod: 1 });
  k.limb([lockX - 0.012, lockY - 0.040, padZ], [lockX - 0.012, lockY - 0.014, padZ], 0.005, 'metal', { lod: 0, seg: Math.min(seg, 6) });
  k.limb([lockX - 0.012, lockY - 0.014, padZ], [lockX + 0.012, lockY - 0.014, padZ], 0.005, 'metal', { lod: 0, seg: Math.min(seg, 6) });
  k.limb([lockX + 0.012, lockY - 0.014, padZ], [lockX + 0.012, lockY - 0.040, padZ], 0.005, 'metal', { lod: 0, seg: Math.min(seg, 6) });

  // Optional chain wrap across meeting handles (double / sliding_glass)
  if (chainWrap) {
    k.limb([-0.14, lockY - 0.12, zF + 0.048], [0.14, lockY - 0.12, zF + 0.048], 0.009, 'gun_metal', { lod: 1, seg: Math.min(seg, 6) });
  }
}

// Nailed timber barricade planks across the doorway ('barricaded' state)
function drawBarricadePlanks(k, w, h, d, hasFrame, leafT) {
  const spanW = Math.max(0.8, w - 0.04);
  const plankT = 0.026;
  const plankH = 0.115;
  const baseZ = Math.max(hasFrame ? d / 2 : 0, leafT / 2 + 0.028) + 0.016;

  // Front (+Z) horizontal planks (LOD1)
  for (const [py, mat] of [[h * 0.28, 'wood'], [h * 0.52, 'wood_light'], [h * 0.72, 'wood']]) {
    k.box([0, py, baseZ], [spanW, plankH, plankT], mat, { lod: 1 });
    // Iron nail/bolt heads proud on +Z (LOD0)
    for (const nx of [-spanW / 2 + 0.045, spanW / 2 - 0.045]) {
      k.box([nx, py + plankH / 2 - 0.012, baseZ + plankT / 2 + 0.005], [0.016, 0.016, 0.010], 'gun_black', { lod: 0, skip: ['-z'] });
    }
  }
  // Diagonal brace plank on +Z sitting flush against horizontal planks (LOD1)
  const diagZ = baseZ + plankT;
  const xL = -spanW * 0.44, xR = spanW * 0.44, yB = h * 0.18, yT = h * 0.80, bw = 0.105;
  k.profile([0, 0, diagZ], [[xL, yB], [xR, yT - bw], [xR, yT], [xL, yB + bw]], plankT, 'wood_light', { lod: 1 });
  for (const [nx, ny] of [[xL + 0.05, yB + bw * 0.6], [xR - 0.05, yT - bw * 0.6]]) {
    k.box([nx, ny - 0.008, diagZ + plankT / 2 + 0.005], [0.016, 0.016, 0.010], 'gun_black', { lod: 0, skip: ['-z'] });
  }

  // Back (-Z) two horizontal brace planks (LOD1)
  const backZ = -baseZ;
  for (const [py, mat] of [[h * 0.34, 'wood_stock'], [h * 0.64, 'wood']]) {
    k.box([0, py, backZ], [spanW, plankH, plankT], mat, { lod: 1 });
  }
}

// -----------------------------------------------------------------------------
// 1. WOOD — paneled timber residential/commercial door [1.1, 2.3, 0.12]
// -----------------------------------------------------------------------------
function buildWood(k, ctx) {
  const { seg, w, h, d, isLocked, isBroken, isBarricaded, hasFrame, swingOut, woodLeafMat, frameTone, hwMat } = ctx;
  const frameMat = frameTone === 'metal_dark' ? 'wood_stock' : frameTone;
  const { wIn, hIn, yBase } = drawPerimeterFrame(k, w, h, d, 0.06, 0.065, frameMat, 'metal', hasFrame);

  const coreT = 0.030;
  const stileT = 0.052; // 11 mm proud per side vs coreT -> zero z-fighting
  const leafZ = 0;
  const hingeX = -wIn / 2;
  const hingeZ = swingOut ? stileT / 2 : -stileT / 2;
  const axis = swingOut ? [0, -1, 0] : [0, 1, 0];
  const rest = isBroken ? 18 : 0;

  k.joint('leaf', { pivot: [hingeX, 0, hingeZ], axis, kind: 'hinge', min: 0, max: 100, rest }, () => {
    // Core panel slab (LOD2) — inset 10 mm inside perimeter stiles/rails so zero coplanar faces
    k.box([0, yBase + 0.010, leafZ], [wIn - 0.020, hIn - 0.020, coreT], woodLeafMat, { lod: 2 });

    // Raised stiles & rails (LOD1) — strict non-overlapping perimeter around recessed bays
    const stileW = 0.12;
    const midSpan = wIn - stileW * 2;
    k.box([-wIn / 2 + stileW / 2, yBase, leafZ], [stileW, hIn, stileT], woodLeafMat, { lod: 1 });
    k.box([wIn / 2 - stileW / 2, yBase, leafZ], [stileW, hIn, stileT], woodLeafMat, { lod: 1 });

    const railBotH = 0.20, railMidH = 0.16, railTopH = 0.14;
    const midY = yBase + hIn * 0.43;
    k.box([0, yBase, leafZ], [midSpan, railBotH, stileT], woodLeafMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([0, midY, leafZ], [midSpan, railMidH, stileT], woodLeafMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([0, yBase + hIn - railTopH, leafZ], [midSpan, railTopH, stileT], woodLeafMat, { lod: 1, skip: ['+x', '-x'] });

    // Raised decorative wood field panels inside lower & upper bays (LOD0, 10 mm proud of coreT)
    const bayW = midSpan - 0.06;
    const lowH = midY - (yBase + railBotH) - 0.06;
    const upH = (yBase + hIn - railTopH) - (midY + railMidH) - 0.06;
    if (lowH > 0.1 && bayW > 0.1) {
      if (isBroken) {
        // Splintered / kicked-in lower panel breach + jagged timber splinters
        const lowBaseY = yBase + railBotH + 0.03;
        k.box([0.02, lowBaseY + 0.02, leafZ], [bayW * 0.76, lowH * 0.78, coreT + 0.018], 'soot', { lod: 0 });
        k.wedge([-bayW * 0.24, lowBaseY + 0.02, leafZ], [bayW * 0.34, lowH * 0.65, coreT + 0.024], 'wood_light', { lod: 0, high: '-x' });
        k.wedge([bayW * 0.22, lowBaseY + lowH * 0.18, leafZ], [bayW * 0.30, lowH * 0.58, coreT + 0.024], 'wood_light', { lod: 0, high: '+x' });
      } else {
        k.box([0, yBase + railBotH + 0.03, leafZ], [bayW, lowH, coreT + 0.020], woodLeafMat, { lod: 0 });
      }
    }
    if (upH > 0.1 && bayW > 0.1) {
      k.box([0, midY + railMidH + 0.03, leafZ], [bayW, upH, coreT + 0.020], woodLeafMat, { lod: 0 });
    }

    drawHinges(k, hingeX, yBase, hIn, hingeZ, hwMat, seg);
    drawLeverSet(k, wIn / 2 - 0.075, 1.02, leafZ, stileT, hwMat, seg, isBroken);
    if (isLocked) drawLockHardware(k, wIn / 2 - 0.085, 1.22, leafZ, stileT, seg, false);
  });

  if (isBarricaded) drawBarricadePlanks(k, w, h, d, hasFrame, stileT);
}

// -----------------------------------------------------------------------------
// 2. GLASS — commercial storefront glass door in slim metal frame [1.1, 2.3, 0.10]
// -----------------------------------------------------------------------------
function buildGlass(k, ctx) {
  const { seg, w, h, d, isLocked, isBroken, isBarricaded, hasFrame, swingOut, frameTone, hwMat } = ctx;
  const aluMat = frameTone === 'wood_stock' ? 'metal_dark' : frameTone;
  const { wIn, hIn, yBase } = drawPerimeterFrame(k, w, h, d, 0.055, 0.06, aluMat, 'metal', hasFrame);

  const glassT = 0.020;
  const stileT = 0.042; // 11 mm proud per side vs glassT -> zero z-fighting, Z <= 0.12 m
  const hingeX = -wIn / 2;
  const hingeZ = swingOut ? stileT / 2 : -stileT / 2;
  const axis = swingOut ? [0, -1, 0] : [0, 1, 0];
  const rest = isBroken ? 16 : 0;

  k.joint('leaf', { pivot: [hingeX, 0, hingeZ], axis, kind: 'hinge', min: 0, max: 100, rest }, () => {
    // Glass core (LOD2) — intact or shattered corner shards when broken
    if (!isBroken) {
      k.box([0, yBase + 0.01, 0], [wIn - 0.02, hIn - 0.02, glassT], 'glass_clear', { lod: 2 });
    } else {
      // Jagged corner glass shards remaining in frame (LOD2 keeps silhouette via stiles/kickrail or wedge shards)
      k.box([-wIn * 0.25, yBase + hIn - 0.45, 0], [wIn * 0.35, 0.36, glassT], 'glass_dark', { lod: 2 });
      k.wedge([wIn * 0.22, yBase + 0.24, 0], [0.28, 0.32, glassT], 'glass_clear', { lod: 1, high: '+x' });
    }

    // Perimeter aluminum stiles (LOD2 so broken + frame:false keeps full silhouette) & rails (LOD1)
    const stileW = 0.09;
    const midSpan = wIn - stileW * 2;
    k.box([-wIn / 2 + stileW / 2, yBase, 0], [stileW, hIn, stileT], aluMat, { lod: 2, skip: ['-y', '+y'] });
    k.box([wIn / 2 - stileW / 2, yBase, 0], [stileW, hIn, stileT], aluMat, { lod: 2, skip: ['-y', '+y'] });
    k.box([0, yBase, 0], [midSpan, 0.22, stileT], aluMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([0, yBase + hIn - 0.11, 0], [midSpan, 0.11, stileT], aluMat, { lod: 1, skip: ['+x', '-x'] });
    // Center push bar rail at waist height (LOD0)
    k.box([0, 1.00, 0], [midSpan, 0.045, stileT], aluMat, { lod: 0, skip: ['+x', '-x'] });

    drawHinges(k, hingeX, yBase, hIn, hingeZ, 'metal', seg);
    drawPullBarSet(k, wIn / 2 - 0.055, 1.08, 0, stileT, hwMat === 'brass' ? 'chrome' : hwMat, seg, isBroken, 0.30);
    if (isLocked) drawLockHardware(k, wIn / 2 - 0.055, 0.80, 0, stileT, seg, false);
  });

  if (isBarricaded) drawBarricadePlanks(k, w, h, d, hasFrame, stileT);
}

// -----------------------------------------------------------------------------
// 3. STEEL — heavy fire / security utility door [1.0, 2.2, 0.12]
// -----------------------------------------------------------------------------
function buildSteel(k, ctx) {
  const { seg, w, h, d, isLocked, isBroken, isBarricaded, hasFrame, swingOut, steelMat } = ctx;
  const frameMat = 'gun_metal';
  const { wIn, hIn, yBase } = drawPerimeterFrame(k, w, h, d, 0.06, 0.065, frameMat, 'metal_dark', hasFrame);

  const leafT = 0.048;
  const hingeX = -wIn / 2;
  const hingeZ = swingOut ? leafT / 2 : -leafT / 2;
  const axis = swingOut ? [0, -1, 0] : [0, 1, 0];
  const rest = isBroken ? 22 : 0;

  k.joint('leaf', { pivot: [hingeX, 0, hingeZ], axis, kind: 'hinge', min: 0, max: 100, rest }, () => {
    // Heavy steel door slab (LOD2)
    k.box([0, yBase, 0], [wIn, hIn, leafT], steelMat, { lod: 2 });

    // Reinforced vision slit bezel + glass near top (LOD1, 10 mm proud of leafT)
    const visX = 0.12, visY = yBase + hIn - 0.62, visW = 0.18, visH = 0.42;
    k.box([visX, visY, 0], [visW + 0.04, visH + 0.04, leafT + 0.020], 'gun_black', { lod: 1 });
    if (!isBroken) {
      k.box([visX, visY + 0.02, 0], [visW, visH, leafT + 0.038], 'glass_dark', { lod: 1 });
    } else {
      // Pry marks / scorched damage below lock edge (clear of lever escutcheon)
      k.box([wIn / 2 - 0.06, 0.72, 0], [0.09, 0.16, leafT + 0.020], 'soot', { lod: 1 });
    }

    // Bottom heavy steel kickplate (LOD0, 9 mm proud per side)
    k.box([0, yBase + 0.02, 0], [wIn - 0.04, 0.24, leafT + 0.018], 'metal', { lod: 0 });

    // Panic push-bar across inside (-Z) face (LOD0)
    const zIn = -leafT / 2;
    k.limb([-wIn * 0.34, 0.98, zIn], [-wIn * 0.34, 0.98, zIn - 0.032], 0.010, 'gun_black', { lod: 0, seg: Math.min(seg, 6) });
    k.limb([wIn * 0.34, 0.98, zIn], [wIn * 0.34, 0.98, zIn - 0.032], 0.010, 'gun_black', { lod: 0, seg: Math.min(seg, 6) });
    k.limb([-wIn * 0.34, 0.98, zIn - 0.032], [wIn * 0.34, 0.98, zIn - 0.032], 0.012, 'metal', { lod: 1, seg: Math.min(seg, 6) });

    drawHinges(k, hingeX, yBase, hIn, hingeZ, 'gun_black', seg);
    drawLeverSet(k, wIn / 2 - 0.075, 1.00, 0, leafT, 'metal', seg, isBroken, { escT: 0.009, standOff: 0.022, leverR: 0.007 });
    if (isLocked) drawLockHardware(k, wIn / 2 - 0.08, 1.20, 0, leafT, seg, false);
  });

  if (isBarricaded) drawBarricadePlanks(k, w, h, d, hasFrame, leafT);
}

// -----------------------------------------------------------------------------
// 4. BARS — jail cell / iron grille security gate [1.0, 2.2, 0.10]
// -----------------------------------------------------------------------------
function buildBars(k, ctx) {
  const { seg, w, h, d, isLocked, isBroken, isBarricaded, hasFrame, swingOut } = ctx;
  const ironMat = 'gun_black';
  const lockMat = 'gun_metal';
  const { wIn, hIn, yBase } = drawPerimeterFrame(k, w, h, d, 0.055, 0.06, ironMat, 'gun_metal', hasFrame);

  const stileT = 0.036;
  const hingeX = -wIn / 2;
  const hingeZ = swingOut ? stileT / 2 : -stileT / 2;
  const axis = swingOut ? [0, -1, 0] : [0, 1, 0];
  const rest = isBroken ? 14 : 0;

  k.joint('leaf', { pivot: [hingeX, 0, hingeZ], axis, kind: 'hinge', min: 0, max: 100, rest }, () => {
    // Perimeter gate frame at LOD2 (4 boxes = 30 tris + frame 28 tris = 58 tris <= 60!)
    // Top & bottom rails sit strictly between stiles and inset 16 mm in Z so zero coplanar faces
    const stileW = 0.050;
    const midSpan = wIn - stileW * 2;
    const railT = stileT - 0.016;
    k.box([-wIn / 2 + stileW / 2, yBase, 0], [stileW, hIn, stileT], ironMat, { lod: 2, skip: ['-y', '+y'] });
    k.box([wIn / 2 - stileW / 2, yBase, 0], [stileW, hIn, stileT], ironMat, { lod: 2, skip: ['-y', '+y'] });
    k.box([0, yBase, 0], [midSpan, 0.055, railT], ironMat, { lod: 2, skip: ['+x', '-x', '-y'] });
    k.box([0, yBase + hIn - 0.055, 0], [midSpan, 0.055, railT], ironMat, { lod: 2, skip: ['+x', '-x'] });

    // Horizontal mid & lower crossbars (LOD1)
    k.box([0, 1.05, 0], [midSpan, 0.048, railT], ironMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([0, 0.45, 0], [midSpan, 0.036, railT], ironMat, { lod: 0, skip: ['+x', '-x'] });

    // Vertical round iron bars (5 bars at LOD1/0; center bar bent/snapped when broken)
    const barCount = 5;
    const barSeg = Math.min(seg, 8);
    for (let i = 0; i < barCount; i++) {
      const bx = -midSpan / 2 + (i + 1) * (midSpan / (barCount + 1));
      const lod = i % 2 === 0 ? 1 : 0;
      if (isBroken && i === 2) {
        // Bent / forced-open center bar
        k.limb([bx, yBase + 0.05, 0], [bx + 0.08, 0.92, 0.14], 0.011, ironMat, { lod, seg: barSeg });
        k.limb([bx + 0.08, 0.92, 0.14], [bx, yBase + hIn - 0.05, 0], 0.011, ironMat, { lod, seg: barSeg });
        continue;
      }
      if (isBroken && i === 3) {
        // Snapped gap bar
        k.limb([bx, yBase + 0.05, 0], [bx - 0.04, 0.72, 0.06], 0.011, ironMat, { lod, seg: barSeg });
        continue;
      }
      k.limb([bx, yBase + 0.05, 0], [bx, yBase + hIn - 0.05, 0], 0.011, ironMat, { lod, seg: barSeg });
    }

    // Heavy welded lockbox on latch stile (LOD1) — +x inset 11 mm from outer stile edge -> zero z-fighting
    const lockX = wIn / 2 - 0.066;
    const lockT = stileT + 0.018;
    k.box([lockX, 0.95, 0], [0.11, 0.24, lockT], lockMat, { lod: 1 });

    drawHinges(k, hingeX, yBase, hIn, hingeZ, lockMat, seg);
    drawLeverSet(k, lockX, 1.04, 0, lockT, 'metal', seg, isBroken, { escT: 0.008, standOff: 0.018, leverR: 0.007 });
    if (isLocked) drawLockHardware(k, lockX, 1.24, 0, lockT, seg, false);
  });

  if (isBarricaded) drawBarricadePlanks(k, w, h, d, hasFrame, stileT);
}

// -----------------------------------------------------------------------------
// 5. DOUBLE — civic / commercial double-leaf doors [1.8, 2.4, 0.12]
// -----------------------------------------------------------------------------
function buildDouble(k, ctx) {
  const { seg, w, h, d, isLocked, isBroken, isBarricaded, hasFrame, swingOut, doubleLeafMat: woodLeafMat, frameTone, hwMat } = ctx;
  const frameMat = frameTone === 'metal_dark' ? 'trim' : frameTone;
  const { wIn, hIn, yBase } = drawPerimeterFrame(k, w, h, d, 0.065, 0.07, frameMat, 'metal', hasFrame);

  const centerGap = 0.012;
  const leafW = (wIn - centerGap) / 2;
  const coreT = 0.028;
  const stileT = 0.050;
  const stileW = 0.10;
  const pinZ = swingOut ? stileT / 2 : -stileT / 2;

  const drawSingleLeafOfDouble = (side, isActive) => {
    const cx = side * (leafW / 2 + centerGap / 2);
    const midSpan = leafW - stileW * 2;
    const brokenLeaf = isBroken && isActive;
    const midRailY = yBase + hIn * 0.44;
    const midSplitY = midRailY + 0.07;

    // Split core: lower wood panel + upper vision glass (no wood behind glass, zero coplanar overlap)
    const lowCoreH = midSplitY - (yBase + 0.010);
    const upCoreH = (yBase + hIn - 0.010) - midSplitY;
    k.box([cx, yBase + 0.010, 0], [leafW - 0.020, lowCoreH, coreT], woodLeafMat, { lod: 2, skip: ['-y', '+y'] });
    if (!brokenLeaf) {
      k.box([cx, midSplitY, 0], [leafW - 0.020, upCoreH, 0.018], 'glass_clear', { lod: 2, skip: ['-y', '+y'] });
    } else {
      k.wedge([cx, midSplitY + 0.08, 0], [midSpan * 0.65, upCoreH * 0.55, 0.018], 'glass_dark', { lod: 2, high: '+x' });
    }

    // Stiles & rails (LOD1)
    k.box([cx - leafW / 2 + stileW / 2, yBase, 0], [stileW, hIn, stileT], woodLeafMat, { lod: 1 });
    k.box([cx + leafW / 2 - stileW / 2, yBase, 0], [stileW, hIn, stileT], woodLeafMat, { lod: 1 });
    k.box([cx, yBase, 0], [midSpan, 0.24, stileT], woodLeafMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([cx, midRailY, 0], [midSpan, 0.14, stileT], woodLeafMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([cx, yBase + hIn - 0.14, 0], [midSpan, 0.14, stileT], woodLeafMat, { lod: 1, skip: ['+x', '-x'] });

    // Lower raised field panel (LOD0)
    const lowY = yBase + 0.24 + 0.025;
    const lowH = midRailY - lowY - 0.025;
    if (lowH > 0.1) {
      k.box([cx, lowY, 0], [midSpan - 0.05, lowH, coreT + 0.018], woodLeafMat, { lod: 0 });
    }
  };

  // Left leaf (pivot at left jamb, extends +X)
  const hingeL = -wIn / 2;
  const axisL = swingOut ? [0, -1, 0] : [0, 1, 0];
  k.joint('leaf_l', { pivot: [hingeL, 0, pinZ], axis: axisL, kind: 'hinge', min: 0, max: 100, rest: isBroken ? 8 : 0 }, () => {
    drawSingleLeafOfDouble(-1, false);
    drawHinges(k, hingeL, yBase, hIn, pinZ, hwMat, seg);
    // Passive leaf pull bar with standoff posts (LOD0)
    const px = -0.056;
    for (const sz of [1, -1]) {
      const zBase = sz * (stileT / 2);
      const zGrip = zBase + sz * 0.025;
      k.limb([px, 0.91, zBase], [px, 0.91, zGrip], 0.008, hwMat, { lod: 0, seg: Math.min(seg, 6) });
      k.limb([px, 1.21, zBase], [px, 1.21, zGrip], 0.008, hwMat, { lod: 0, seg: Math.min(seg, 6) });
      k.limb([px, 0.895, zGrip], [px, 1.225, zGrip], 0.010, hwMat, { lod: 0, seg: Math.min(seg, 6) });
    }
  });

  // Right leaf (pivot at right jamb, extends -X -> opposite Y axis sign!)
  const hingeR = wIn / 2;
  const axisR = swingOut ? [0, 1, 0] : [0, -1, 0];
  k.joint('leaf_r', { pivot: [hingeR, 0, pinZ], axis: axisR, kind: 'hinge', min: 0, max: 100, rest: isBroken ? 28 : 0 }, () => {
    drawSingleLeafOfDouble(1, true);
    drawHinges(k, hingeR, yBase, hIn, pinZ, hwMat, seg);
    drawPullBarSet(k, 0.056, 1.06, 0, stileT, hwMat, seg, isBroken, 0.30);
    if (isLocked) drawLockHardware(k, 0.056, 0.82, 0, stileT, seg, true);
  });

  if (isBarricaded) drawBarricadePlanks(k, w, h, d, hasFrame, stileT);
}

// -----------------------------------------------------------------------------
// 6. SLIDING_GLASS — commercial bi-parting sliding glass doors [2.0, 2.4, 0.15]
// -----------------------------------------------------------------------------
function buildSlidingGlass(k, ctx) {
  const { seg, w, h, d, isLocked, isBroken, isBarricaded, hasFrame, frameTone, hwMat } = ctx;
  const aluMat = frameTone === 'wood_stock' ? 'metal_dark' : frameTone;

  // Header transom track box + side jambs
  const jambW = 0.065, headerH = 0.22;
  let wIn = w, hIn = h - headerH, yBase = 0.012;
  if (hasFrame) {
    k.box([-(w / 2 - jambW / 2), 0, 0], [jambW, h - headerH, d], aluMat, { lod: 2, skip: ['-y', '+y'] });
    k.box([w / 2 - jambW / 2, 0, 0], [jambW, h - headerH, d], aluMat, { lod: 2, skip: ['-y', '+y'] });
    k.box([0, h - headerH, 0], [w, headerH, d], aluMat, { lod: 2 });
    // Motion sensor pod on header (LOD0)
    k.box([0, h - headerH + 0.03, d / 2 + 0.016], [0.18, 0.05, 0.032], 'plastic_black', { lod: 0, skip: ['-z'] });
    wIn = w - jambW * 2 - 0.008;
    hIn = h - headerH - 0.016;
  } else {
    // Still draw top drive rail when frame is false so Z stays consistent and slides have a rail
    k.box([0, h - 0.12, 0], [w, 0.12, d * 0.85], aluMat, { lod: 2 });
    hIn = h - 0.136;
  }

  // Two fixed outer sidelight panes at z = -0.028 (LOD1, zero Z overlap with front sliding leaves at z = +0.024)
  const sideW = wIn * 0.245;
  const zSide = -0.028;
  for (const sx of [-1, 1]) {
    const cx = sx * (wIn / 2 - sideW / 2);
    k.box([cx, yBase + 0.010, zSide], [sideW - 0.020, hIn - 0.020, 0.022], 'glass_clear', { lod: 1 });
    // Slim top/bottom transom rails on sidelight (11 mm proud per side vs glass)
    k.box([cx, yBase, zSide], [sideW, 0.12, 0.044], aluMat, { lod: 0 });
    k.box([cx, yBase + hIn - 0.07, zSide], [sideW, 0.07, 0.044], aluMat, { lod: 0 });
  }

  // Two center sliding leaves at z = +0.024 (separated by 10 mm center gap)
  const slideGap = 0.012;
  const leafW = wIn * 0.26;
  const slideRange = Math.max(0.25, wIn * 0.24);
  const zSlide = 0.024;
  const stileT = 0.042;
  const glassT = 0.018;

  const drawSlideLeaf = (side, brokenLeaf) => {
    const cx = side * (leafW / 2 + slideGap / 2);
    const stileW = 0.065;
    const midSpan = leafW - stileW * 2;
    if (!brokenLeaf) {
      k.box([cx, yBase + 0.01, zSlide], [leafW - 0.02, hIn - 0.02, glassT], 'glass_clear', { lod: 2 });
    } else {
      k.box([cx + stileW * 0.3, yBase + hIn - 0.48, zSlide], [leafW * 0.42, 0.36, glassT], 'glass_dark', { lod: 2 });
    }
    k.box([cx - leafW / 2 + stileW / 2, yBase, zSlide], [stileW, hIn, stileT], aluMat, { lod: 1 });
    k.box([cx + leafW / 2 - stileW / 2, yBase, zSlide], [stileW, hIn, stileT], aluMat, { lod: 1 });
    k.box([cx, yBase, zSlide], [midSpan, 0.16, stileT], aluMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([cx, yBase + hIn - 0.08, zSlide], [midSpan, 0.08, stileT], aluMat, { lod: 1, skip: ['+x', '-x'] });
  };

  k.joint('slide_l', { pivot: [-leafW / 2 - slideGap / 2, 0, zSlide], axis: [-1, 0, 0], kind: 'slide', min: 0, max: slideRange, rest: isBroken ? 0.10 : 0 }, () => {
    drawSlideLeaf(-1, false);
  });

  k.joint('slide_r', { pivot: [leafW / 2 + slideGap / 2, 0, zSlide], axis: [1, 0, 0], kind: 'slide', min: 0, max: slideRange, rest: isBroken ? 0.26 : 0 }, () => {
    drawSlideLeaf(1, isBroken);
    drawPullBarSet(k, 0.040, 1.08, zSlide, stileT, hwMat === 'brass' ? 'chrome' : hwMat, seg, isBroken, 0.30);
    if (isLocked) drawLockHardware(k, 0.040, 0.80, zSlide, stileT, seg, true);
  });

  if (isBarricaded) drawBarricadePlanks(k, w, h, d, hasFrame, stileT);
}

// -----------------------------------------------------------------------------
// 7. ROLLER — commercial/garage roll-up shutter door [3.0, 3.0, 0.40]
// -----------------------------------------------------------------------------
function buildRoller(k, ctx) {
  const { seg, w, h, d, isLocked, isBroken, isBarricaded, hasFrame, rollerMat } = ctx;
  const trackW = 0.085;
  const hoodH = 0.38;
  const hoodY = h - hoodH;
  const trackD = 0.16;

  // Top steel hood box always present (housing for the rolled curtain, holds Z ~ 0.38 m)
  k.box([0, hoodY, 0], [w, hoodH, d * 0.94], 'metal_dark', { lod: 2 });
  // Visible rolled shutter cylinder peeking beneath hood (LOD0)
  k.limb([-w / 2 + 0.08, hoodY + 0.16, 0], [w / 2 - 0.08, hoodY + 0.16, 0], 0.13, rollerMat, { lod: 0, seg: Math.min(seg, 8) });

  let wIn = w - 0.04;
  if (hasFrame) {
    // Left & right steel vertical guide tracks (LOD2)
    k.box([-(w / 2 - trackW / 2), 0, 0], [trackW, hoodY, trackD], 'gun_metal', { lod: 2, skip: ['-y', '+y'] });
    k.box([w / 2 - trackW / 2, 0, 0], [trackW, hoodY, trackD], 'gun_metal', { lod: 2, skip: ['-y', '+y'] });
    wIn = w - trackW * 2 - 0.008;
  }

  // Sliding shutter curtain (slides UP along +Y)
  const curtainH = hoodY - 0.01;
  const coreT = 0.022;
  const slatT = 0.040; // 9 mm proud per side vs coreT -> zero z-fighting
  const maxOpen = Math.max(0.5, curtainH * 0.82);
  const restOpen = isBroken ? 0.62 : 0;

  k.joint('curtain', { pivot: [0, 0, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: maxOpen, rest: restOpen }, () => {
    // Main curtain core slab (LOD2) — inset 12 mm from bottom T-rail on X (10 mm clear of gun_metal rail)
    k.box([0, 0.01, 0], [wIn - 0.024, curtainH, coreT], rollerMat, { lod: 2 });

    // Corrugated horizontal slats (LOD1 every 2nd slat, LOD0 intermediate slats)
    const slatCount = 16;
    const pitch = (curtainH - 0.10) / slatCount;
    for (let i = 0; i < slatCount; i++) {
      if (isBroken && (i === 1 || i === 2)) continue; // torn lower slats
      const sy = 0.08 + i * pitch;
      const lod = i % 2 === 0 ? 1 : 0;
      const mat = isBroken && i === 3 ? 'soot' : rollerMat;
      k.box([0, sy, 0], [wIn - 0.040, pitch * 0.52, slatT], mat, { lod, skip: ['+x', '-x'] });
    }

    // Heavy bottom T-rail + rubber floor gasket (LOD1, wider than curtain core)
    k.box([0, 0.005, 0], [wIn, 0.032, 0.064], 'rubber', { lod: 1, skip: ['-y'] });
    k.box([0, 0.037, 0], [wIn - 0.004, 0.042, 0.056], 'gun_metal', { lod: 1 });

    // Lift handles on +Z and -Z faces near bottom rail
    const hY = 0.30;
    for (const sz of [1, -1]) {
      const zOff = sz * (slatT / 2 + 0.024);
      k.box([0, hY - 0.025, sz * (slatT / 2 + 0.006)], [0.16, 0.05, 0.012], 'gun_black', { lod: 0 });
      k.limb([-0.06, hY, zOff], [0.06, hY, zOff], 0.009, 'metal', { lod: 1, seg: Math.min(seg, 6) });
    }
    k.point('handle_front', [0, hY, slatT / 2 + 0.024], [0, 0, 1]);
    k.point('handle_back', [0, hY, -(slatT / 2 + 0.024)], [0, 0, -1]);

    if (isLocked) drawLockHardware(k, 0, 0.16, 0, 0.056, seg, false);
  });

  if (isBarricaded) drawBarricadePlanks(k, w, h, d * 0.45, hasFrame, 0.08);
}
