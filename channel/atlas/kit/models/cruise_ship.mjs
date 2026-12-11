// Ocean Cruise Ship (City Kit v2, General Arrangement & SOLAS layout):
//   - Deck 4 hollow Tender Lobbies behind hinged watertight Shell Doors + attached Shore Gangways
//   - Deck 5 360° walkable Promenade + enclosed Forecastle + Atrium double doors
//   - Semi-recessed Boat Deck alcoves with 2-stage Roller-Track Gravity Davits (outboard slide + vertical drop to y=0)
//   - Bridge Deck 11 hollow Officers' Corridor, Port Side Door, Wing Gates & zigzag Outside Stairs down to Promenade
//   - Deck 12 Observation Lounge overlooking Pool Deck + Aft Outside Stairs
// Frame: waterline origin (y = 0 = water surface; keel extends below y = 0), centred on X & Z, bow pointing +Z (+X = port).
export const meta = {
  id: 'cruise_ship',
  kit: 2,
  group: 'ship_large',
  title: 'Ocean cruise ship (GA layout: lobbies, corridors, outside stairs & lowering lifeboats)',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['mid_cruise', 'mega_cruise'] },
    state: { list: ['clean', 'abandoned', 'blackout', 'damaged'] },
    lights: { bool: true },
  },
  defaults: { variant: 'mid_cruise', state: 'clean', lights: true, seed: 1 },
  anchors: [
    'waterline', 'forecastle', 'tender_lobby_l', 'tender_lobby_r', 'promenade_l', 'promenade_r',
    'stern_deck', 'officers_corridor', 'obs_lounge', 'pool_deck', 'sun_deck', 'bridge',
    'bridge_wing_l', 'bridge_wing_r', 'gangway_l', 'gangway_r', 'shell_door_l', 'shell_door_r', 'light_mast',
  ],
  samples: [
    { name: 'mid_cruise · clean', variant: 'mid_cruise', state: 'clean', lights: true, seed: 1 },
    { name: 'mega_cruise · clean', variant: 'mega_cruise', state: 'clean', lights: true, seed: 2 },
    { name: 'mid_cruise · abandoned', variant: 'mid_cruise', state: 'abandoned', lights: false, seed: 3 },
    { name: 'mid_cruise · blackout', variant: 'mid_cruise', state: 'blackout', lights: false, seed: 4 },
    { name: 'mega_cruise · damaged', variant: 'mega_cruise', state: 'damaged', lights: false, seed: 5 },
  ],
};

// Build convex symmetric ship plan [[x, z], ...] from [z, halfBeam] pairs (stern -> bow)
function hullPlan(pairs, minTip = 0.08) {
  const pts = [];
  for (let i = 0; i < pairs.length; i++) pts.push([Math.max(minTip, pairs[i][1]), pairs[i][0]]);
  for (let i = pairs.length - 1; i >= 0; i--) pts.push([-Math.max(minTip, pairs[i][1]), pairs[i][0]]);
  return pts;
}

// Build rounded/chamfered deck plan polygon (`oct` = 8-pt lean silhouette; `smooth` = 12-pt curved)
function deckPlan(z0, z1, halfW, bowCurve = 6.5, sternCurve = 4.0, smooth = false) {
  const bc = Math.min(bowCurve, (z1 - z0) * 0.25);
  const sc = Math.min(sternCurve, (z1 - z0) * 0.2);
  if (!smooth) {
    return hullPlan([
      [z0, halfW * 0.68],
      [z0 + sc, halfW],
      [z1 - bc, halfW],
      [z1, halfW * 0.54],
    ], 0.5);
  }
  return hullPlan([
    [z0, halfW * 0.68],
    [z0 + sc * 0.45, halfW * 0.90],
    [z0 + sc, halfW],
    [z1 - bc, halfW],
    [z1 - bc * 0.45, halfW * 0.86],
    [z1, halfW * 0.52],
  ], 0.5);
}

// Deterministic per-cell hash without advancing kit RNG inside LOD branches
function cellHash(a, b, c, seed) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Fast rotated-free poly prism (avoids O(N^2) unrotated-box coplanar overhead in model-check)
function polyBox(k, cx, y0, cz, w, h, d, mat, lod = 0, name = 'detail', solid = false) {
  const hw = w / 2, hd = d / 2;
  return k.poly([
    [cx - hw, cz - hd],
    [cx + hw, cz - hd],
    [cx + hw, cz + hd],
    [cx - hw, cz + hd],
  ], y0, h, mat, { lod, solid, skip: ['-y'], name });
}

function shipSpec(variant) {
  if (variant === 'mega_cruise') {
    return {
      halfL: 130, halfB: 16.0, yKeel: -5.5, yLobby: 2.8, yLobbyCeil: 5.8, yMain: 11.2, yPromCeil: 14.8,
      nCabin: 7, deckH: 2.75, bridgeH: 3.15, sunH: 2.2, funnelTop: 41.8, mastTop: 42.5,
      promInset: 2.6, cabinInset: 3.3, lifeboatsPerSide: 7,
    };
  }
  return {
    halfL: 98, halfB: 13.0, yKeel: -4.8, yLobby: 2.8, yLobbyCeil: 5.8, yMain: 9.6, yPromCeil: 13.0,
    nCabin: 5, deckH: 2.7, bridgeH: 3.0, sunH: 2.1, funnelTop: 34.4, mastTop: 35.2,
    promInset: 2.4, cabinInset: 3.2, lifeboatsPerSide: 5,
  };
}

function makePalette(k, st) {
  const abandoned = st === 'abandoned';
  const damaged = st === 'damaged';
  const accentPick = k.pick(['car_2', 'car_8', 'car_9', 'car_1', 'accent'], 'livery accent');
  const funnelStyle = k.pick(['swept', 'twin_fin'], 'funnel style');
  const poolTheme = k.pick(['classic_blue', 'resort_teal'], 'pool theme');
  return {
    hullLower: damaged ? 'metal_dark' : 'car_11',
    hullUpper: damaged ? 'wall_b' : (abandoned ? 'wall_a' : 'plastic_white'),
    bootStripe: damaged ? 'rust' : accentPick,
    superWhite: damaged ? 'wall_a' : 'plastic_white',
    deckWood: damaged ? 'soot' : (abandoned ? 'wood' : 'wood_light'),
    deckSteel: abandoned ? 'wall_c' : 'concrete',
    trim: damaged ? 'rust' : (abandoned ? 'metal_dark' : 'trim'),
    rail: damaged ? 'rust' : 'chrome',
    accent: damaged ? 'rust' : accentPick,
    glassClear: damaged ? 'glass_dark' : 'glass_clear',
    glassDark: 'glass_dark',
    water: (abandoned || damaged) ? 'wall_c' : (poolTheme === 'resort_teal' ? 'liquid_water' : 'glass'),
    funnelStyle,
  };
}

// =============================================================================
// Reusable Marine & Deck Furniture Helpers
// =============================================================================
function drawRailing(k, pts, yBase, h, rPost, rRail, mat, seg, lod = 1, midBar = true, damaged = false) {
  if (k.lod > lod) return;
  const pSeg = Math.min(seg, 5);
  if (k.lod >= 1) {
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i];
      if (i === 0 || i === pts.length - 1 || i % 2 === 0) {
        k.limb([x, yBase, z], [x, yBase + h, z], rPost, mat, { lod, seg: 4, name: 'rail stanchion' });
      }
      if (i < pts.length - 1) {
        const [nx, nz] = pts[i + 1];
        k.limb([x, yBase + h, z], [nx, yBase + h, nz], rRail, mat, { lod, seg: 4, caps: false, name: 'top rail' });
      }
    }
    return;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const nSpan = Math.max(1, Math.round(len / 2.6));
    for (let s = 0; s <= nSpan; s++) {
      if (s === 0 && i > 0) continue;
      const t = s / nSpan;
      const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
      const drop = damaged && (s % 5 === 2) ? 0.22 : 0;
      k.limb([px, yBase, pz], [px, yBase + h - drop, pz], rPost, mat, { lod: 0, seg: pSeg, name: 'rail post' });
    }
    const d0 = damaged && i === 1 ? 0.18 : 0;
    const d1 = damaged && i === 2 ? 0.18 : 0;
    k.limb([x0, yBase + h - d0, z0], [x1, yBase + h - d1, z1], rRail, mat, { lod: 0, seg: pSeg, caps: false, name: 'top rail' });
    if (midBar) {
      k.limb([x0, yBase + h * 0.52 - d0 * 0.5, z0], [x1, yBase + h * 0.52 - d1 * 0.5, z1], rRail * 0.72, mat, { lod: 0, seg: 4, caps: false, name: 'mid rail' });
      k.limb([x0, yBase + h * 0.26 - d0 * 0.25, z0], [x1, yBase + h * 0.26 - d1 * 0.25, z1], rRail * 0.65, mat, { lod: 0, seg: 4, caps: false, name: 'low rail' });
    }
  }
}

// Lifeboat hull + canopy + lifting slings (moves inside vertical drop joint)
function drawLifeboatCraft(k, x, y, z, sgn, matHull, matTop, glassMat, seg, lod = 1) {
  k.profile([x, y, z], [
    [-4.3, 0.0], [4.3, 0.0], [4.5, 0.75], [3.5, 1.2], [-3.5, 1.2], [-4.5, 0.75],
  ], 2.8, matHull, { lod, rotY: -90, name: 'lifeboat hull' });
  if (k.lod <= 1) {
    k.profile([x, y + 1.2, z], [
      [-3.2, 0], [3.2, 0], [2.2, 0.90], [-2.3, 0.90],
    ], 2.35, matTop, { lod: 1, rotY: -90, name: 'lifeboat canopy' });
  }
  if (k.lod === 0) {
    k.box([x + sgn * 0.05, y + 1.32, z + 2.2], [2.4, 0.40, 1.0], glassMat, { lod: 0, name: 'lifeboat cockpit glass' });
    k.box([x + sgn * 0.04, y + 1.32, z - 0.3], [2.38, 0.32, 3.2], glassMat, { lod: 0, name: 'lifeboat side glass' });
    k.limb([x + sgn * 1.38, y + 0.76, z - 3.4], [x + sgn * 1.38, y + 0.76, z + 3.4], 0.075, 'rubber', { lod: 0, seg: 5, name: 'lifeboat rub rail' });
    k.cyl([x, y + 0.22, z - 4.35], 0.16, 0.32, 'metal_dark', { lod: 0, seg: 6, name: 'lifeboat thruster' });
    // Lifting hook slings at fore & aft davit pick points
    for (const dz of [-2.9, 2.9]) {
      k.limb([x, y + 2.1, z + dz], [x, y + 2.5, z + dz], 0.04, 'metal', { lod: 0, seg: 4, name: 'lifting strop' });
    }
  }
}

// Static semi-recessed gravity davit overhead track rails & winch pedestal (fixed to ship alcove)
function drawDavitTrack(k, xAlcoveIn, xAlcoveOut, yFloor, yCeil, z, seg) {
  if (k.lod > 1) return;
  for (const dz of [-2.9, 2.9]) {
    // Fixed overhead roller track rail under Deck 7 soffit
    k.limb([xAlcoveIn, yCeil - 0.12, z + dz], [xAlcoveOut, yCeil - 0.12, z + dz], 0.09, 'metal_dark', { lod: 1, seg: 4, name: 'davit track rail' });
    // Fixed rear A-frame stanchion seated on Boat Deck floor
    k.limb([xAlcoveIn, yFloor, z + dz], [xAlcoveIn, yCeil - 0.1, z + dz], 0.11, 'metal_dark', { lod: 1, seg: 4, name: 'davit rear frame' });
  }
  if (k.lod === 0) {
    // Electric gravity winch drum between davit frames
    k.cyl([xAlcoveIn + (xAlcoveOut > 0 ? 0.35 : -0.35), yFloor, z], 0.28, 0.75, 'gun_metal', { lod: 0, seg: Math.min(seg, 6), name: 'davit winch' });
  }
}

// Moving roller-track carriage arms (slides outboard inside *_out joint)
function drawDavitCarriage(k, xBoat, yBoat, yCeil, z, sgn, seg) {
  if (k.lod > 1) return;
  for (const dz of [-2.9, 2.9]) {
    k.limb([xBoat - sgn * 0.9, yCeil - 0.15, z + dz], [xBoat, yCeil - 0.35, z + dz], 0.10, 'metal', { lod: 1, seg: Math.min(seg, 5), name: 'davit roller arm' });
    k.limb([xBoat, yCeil - 0.35, z + dz], [xBoat, yBoat + 2.45, z + dz], 0.04, 'metal', { lod: 1, seg: 4, name: 'davit fall cable' });
  }
}

function drawLifebuoy(k, x, y, z, r, mat) {
  k.torus([x, y, z], r, 0.045, mat, { lod: 0, axis: 'x', seg: 10, tubeSeg: 5, name: 'life ring' });
}

function drawDeckBench(k, x, y, z, len, matSeat, matFrame) {
  polyBox(k, x, y + 0.40, z, 0.50, 0.06, len, matSeat, 0, 'promenade bench seat');
  polyBox(k, x - (x > 0 ? 0.22 : -0.22), y + 0.46, z, 0.06, 0.40, len, matSeat, 0, 'promenade bench back');
  for (const dz of [-len * 0.38, len * 0.38]) {
    k.limb([x - 0.20, y, z + dz], [x - 0.20, y + 0.40, z + dz], 0.03, matFrame, { lod: 0, seg: 4, name: 'bench leg' });
    k.limb([x + 0.20, y, z + dz], [x + 0.20, y + 0.40, z + dz], 0.03, matFrame, { lod: 0, seg: 4, name: 'bench leg' });
  }
}

function drawUmbrella(k, x, y, z, canopyMat, poleMat) {
  k.limb([x, y, z], [x, y + 2.35, z], 0.035, poleMat, { lod: 0, seg: 5, name: 'umbrella pole' });
  k.frustum([x, y + 2.15, z], [2.2, 0.42, 2.2], [0.15, 0.15], canopyMat, { lod: 0, name: 'umbrella canopy' });
}

function drawLounger(k, x, y, z, sgn, frameMat, padMat) {
  polyBox(k, x, y + 0.22, z, 1.85, 0.10, 0.72, frameMat, 0, 'lounger frame');
  polyBox(k, x - sgn * 0.22, y + 0.32, z, 1.25, 0.07, 0.64, padMat, 0, 'lounger cushion');
  k.wedge([x + sgn * 0.68, y + 0.32, z], [0.50, 0.42, 0.58], padMat, { high: sgn > 0 ? '+x' : '-x', lod: 0, name: 'lounger backrest' });
  for (const dx of [-0.72, 0.72]) {
    k.limb([x + dx, y, z - 0.28], [x + dx, y + 0.22, z - 0.28], 0.028, frameMat, { lod: 0, seg: 4, name: 'lounger leg' });
    k.limb([x + dx, y, z + 0.28], [x + dx, y + 0.22, z + 0.28], 0.028, frameMat, { lod: 0, seg: 4, name: 'lounger leg' });
  }
}

function drawDeckLadder(k, x, y0, y1, z, nx, nz, railMat, rRail = 0.025) {
  const h = y1 - y0;
  for (const s of [-0.24, 0.24]) {
    const px = x + nz * s, pz = z - nx * s;
    k.limb([px, y0, pz], [px, y1 + 0.35, pz], rRail, railMat, { lod: 0, seg: 4, name: 'vertical ladder rail' });
  }
  const nRungs = Math.max(3, Math.floor(h / 0.32));
  for (let r = 1; r <= nRungs; r++) {
    const ry = y0 + (r / (nRungs + 1)) * h;
    k.limb([x - nz * 0.24, ry, z + nx * 0.24], [x + nz * 0.24, ry, z - nx * 0.24], 0.018, railMat, { lod: 0, seg: 4, name: 'vertical ladder rung' });
  }
}

// Wooden-rung Pilot Rope Ladder hanging vertically from Promenade rail down to waterline
function drawPilotLadder(k, x, yTop, yBot, z) {
  if (k.lod > 0) return;
  for (const dz of [-0.24, 0.24]) {
    k.limb([x, yTop + 0.4, z + dz], [x, yBot, z + dz], 0.022, 'rope', { lod: 0, seg: 4, name: 'pilot ladder rope' });
  }
  const nRungs = Math.max(8, Math.floor((yTop - yBot) / 0.35));
  for (let r = 0; r <= nRungs; r++) {
    const ry = yBot + (r / nRungs) * (yTop - yBot);
    polyBox(k, x, ry, z, 0.12, 0.035, 0.56, 'wood_stock', 0, 'pilot ladder rung');
  }
}

// Glass balustrade + chrome handrail following EXACT convex deck contour (zero overhang!)
function drawDeckContourBalustrade(k, pts, yBase, h, glassMat, railMat, seg, lod = 1) {
  if (k.lod > lod) return;
  const pSeg = Math.min(seg, 5);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const nx = (-dz / len) * 0.025, nz = (dx / len) * 0.025;
    // Angled glass pane seated cleanly on deck edge
    k.poly([
      [x0 - nx, z0 - nz],
      [x1 - nx, z1 - nz],
      [x1 + nx, z1 + nz],
      [x0 + nx, z0 + nz],
    ], yBase + 0.02, h - 0.04, glassMat, { lod, solid: false, skip: ['-y', '+y'], name: 'contour balcony glass' });
    // Top handrail
    k.limb([x0, yBase + h, z0], [x1, yBase + h, z1], 0.032, railMat, { lod, seg: pSeg, caps: false, name: 'contour handrail' });
    // Corner stanchion seated on deck
    k.limb([x0, yBase, z0], [x0, yBase + h, z0], 0.030, railMat, { lod, seg: 4, name: 'contour stanchion' });
  }
  const [lx, lz] = pts[pts.length - 1];
  k.limb([lx, yBase, lz], [lx, yBase + h, lz], 0.030, railMat, { lod, seg: 4, name: 'contour stanchion' });
}

// Zigzag exterior side stair tower with cantilever brackets into ship wall & 3-sided landing rails
function drawOutsideStairTower(k, xSide, xWall, yBot, yTop, zCenter, nFlights, pal, seg) {
  if (k.lod > 1) return;
  const run = 3.8;
  const totalH = yTop - yBot;
  const stepH = totalH / nFlights;
  const sgn = xSide > 0 ? 1 : -1;
  for (let f = 0; f < nFlights; f++) {
    const y0 = yBot + f * stepH;
    const goFwd = f % 2 === 0;
    k.steps([xSide, y0, zCenter], [1.25, stepH, run], pal.trim, {
      lod: 1, high: goFwd ? '+z' : '-z', risers: Math.max(6, Math.round(stepH / 0.22)), name: 'outside side stair',
    });
    const landZ = goFwd ? zCenter + run / 2 + 0.65 : zCenter - run / 2 - 0.65;
    if (f < nFlights - 1) {
      const yLand = y0 + stepH;
      polyBox(k, xSide, yLand - 0.14, landZ, 1.35, 0.14, 1.3, pal.deckSteel, 1, 'outside stair landing');
      // Cantilever steel brackets anchoring landing into ship wall!
      for (const dz of [-0.55, 0.55]) {
        k.limb([xWall, yLand - 0.08, landZ + dz], [xSide + sgn * 0.60, yLand - 0.08, landZ + dz], 0.055, 'metal_dark', { lod: 1, seg: 4, name: 'stair support beam' });
        k.limb([xWall, yLand - 1.10, landZ + dz], [xSide + sgn * 0.55, yLand - 0.08, landZ + dz], 0.045, 'metal_dark', { lod: 1, seg: 4, name: 'stair diagonal brace' });
      }
      // 3-sided guardrails seated cleanly on the landing platform
      if (k.lod === 0) {
        const zEnd = goFwd ? landZ + 0.60 : landZ - 0.60;
        const xIn = xSide - sgn * 0.62, xOut = xSide + sgn * 0.62;
        const zBack = goFwd ? landZ - 0.60 : landZ + 0.60;
        drawRailing(k, [[xOut, zBack], [xOut, zEnd], [xIn, zEnd]], yLand, 1.02, 0.025, 0.028, pal.rail, seg, 0, false, false);
      }
    }
    if (k.lod === 0) {
      const zA = goFwd ? zCenter - run / 2 : zCenter + run / 2;
      const zB = goFwd ? zCenter + run / 2 : zCenter - run / 2;
      for (const hx of [xSide + sgn * 0.60, xSide - sgn * 0.60]) {
        k.limb([hx, y0 + 0.95, zA], [hx, y0 + stepH + 0.95, zB], 0.028, pal.rail, { lod: 0, seg: Math.min(seg, 5), name: 'outside stair rail' });
        k.limb([hx, y0, zA], [hx, y0 + 0.95, zA], 0.028, pal.rail, { lod: 0, seg: 4, name: 'outside stair post' });
      }
    }
  }
}

// =============================================================================
// 1. Hull + Hollow Deck 4 Tender Lobbies + Enclosed Forecastle + Underwater Gear
// =============================================================================
function buildHull(k, S, pal, st, lit, seg) {
  const { halfL, halfB, yKeel, yLobby, yLobbyCeil, yMain } = S;
  const damaged = st === 'damaged';
  const abandoned = st === 'abandoned';
  const zStern = -halfL;
  const zAftTaper = -halfL * 0.72;
  const zMidAft = -halfL * 0.42;
  const zMidFwd = halfL * 0.36;
  const zShoulder = halfL * 0.66;
  const zBowWl = halfL * 0.90;
  const zBowTip = halfL;

  // Deck 4 Tender Lobby sits amidships directly beneath the Mid Tender/Lifeboat davits (LB4 / T4)!
  const zDoor = halfL * 0.10;
  const zLobbyAft = zDoor - 4.4;
  const zLobbyFwd = zDoor + 4.4;

  // 1. Submerged bilge & keel (yKeel -> +0.4 m)
  k.poly(hullPlan([
    [zStern + 8.0, halfB * 0.62],
    [zAftTaper, halfB * 0.88],
    [zMidAft, halfB * 0.94],
    [zMidFwd, halfB * 0.94],
    [zShoulder, halfB * 0.68],
    [zBowWl - 2.0, 0.25],
  ]), yKeel, 0.4 - yKeel, pal.hullLower, { lod: 2, solid: false, name: 'submerged hull' });

  k.ball([0, yKeel + 2.2, zBowWl - 1.2], 1.6, pal.hullLower, {
    lod: 1, squash: [0.85, 0.95, 2.4], detail: k.lod === 0 ? 1 : 0, name: 'bulbous bow',
  });

  // Underwater twin propellers & rudder at stern (LOD0)
  if (k.lod === 0) {
    for (const sgn of [1, -1]) {
      k.limb([sgn * 3.2, yKeel + 2.0, zStern + 15.0], [sgn * 3.6, yKeel + 1.8, zStern + 9.0], 0.35, 'metal_dark', { lod: 0, seg: 6, name: 'propeller shaft' });
      k.cyl([sgn * 3.6, yKeel + 1.5, zStern + 8.8], 0.45, 0.6, 'brass', { lod: 0, seg: 8, name: 'propeller hub' });
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2;
        k.limb(
          [sgn * 3.6, yKeel + 1.8, zStern + 8.8],
          [sgn * 3.6 + Math.cos(ang) * 1.45, yKeel + 1.8 + Math.sin(ang) * 1.45, zStern + 8.8],
          0.22, 'brass', { lod: 0, seg: 4, rEnd: 0.08, name: 'propeller blade' }
        );
      }
    }
    polyBox(k, 0, yKeel + 0.6, zStern + 6.5, 0.5, 3.2, 2.6, pal.hullLower, 0, 'rudder blade');
  }

  // 2. Boot-top waterline stripe (y = 0.4 -> 1.3 m)
  k.poly(hullPlan([
    [zStern + 5.5, halfB * 0.72],
    [zAftTaper, halfB * 0.94],
    [zMidAft, halfB * 0.98],
    [zMidFwd, halfB * 0.98],
    [zShoulder, halfB * 0.74],
    [zBowWl, 0.22],
  ]), 0.4, 0.9, pal.bootStripe, { lod: 2, solid: false, name: 'boot stripe' });

  // 3. Lower Hull split around Deck 4 HOLLOW Tender Lobbies (y = 1.3 -> 5.8 m)
  // 3a. Aft lower hull block (zStern -> zLobbyAft)
  k.poly(hullPlan([
    [zStern + 3.0, halfB * 0.82],
    [zAftTaper, halfB * 0.98],
    [zMidAft, halfB],
    [zLobbyAft, halfB],
  ]), 1.3, yLobbyCeil - 1.3, pal.hullUpper, { lod: 2, solid: true, skip: ['+y'], name: 'lower hull aft' });

  // 3b. Forward lower hull block (zLobbyFwd -> bow)
  k.poly(hullPlan([
    [zLobbyFwd, halfB],
    [zMidFwd, halfB],
    [zShoulder, halfB * 0.80],
    [zBowWl + 4.5, 0.20],
  ]), 1.3, yLobbyCeil - 1.3, pal.hullUpper, { lod: 2, solid: true, skip: ['+y'], name: 'lower hull fwd' });

  // 3c. Hollow Tender Lobby Section (zLobbyAft -> zLobbyFwd):
  // Floor slab (y = 1.3 -> yLobby 2.8 m) + central crew stair core + jamb piers + lintel!
  k.poly([
    [halfB, zLobbyAft], [halfB, zLobbyFwd], [-halfB, zLobbyFwd], [-halfB, zLobbyAft],
  ], 1.3, yLobby - 1.3, pal.hullUpper, { lod: 2, solid: true, name: 'tender lobby floor' });
  k.box([0, yLobby, zDoor], [6.4, yLobbyCeil - yLobby, zLobbyFwd - zLobbyAft], pal.superWhite, {
    lod: 2, solid: true, skip: ['-y', '+y'], name: 'lobby central stairwell core',
  });
  // Jamb piers framing the 4.6 m wide shell door portal on both Port & Starboard
  for (const sgn of [1, -1]) {
    polyBox(k, sgn * (halfB - 0.5), yLobby, zLobbyAft + 1.0, 1.0, yLobbyCeil - yLobby, 2.0, pal.hullUpper, 2, 'lobby aft jamb', true);
    polyBox(k, sgn * (halfB - 0.5), yLobby, zLobbyFwd - 1.0, 1.0, yLobbyCeil - yLobby, 2.0, pal.hullUpper, 2, 'lobby fwd jamb', true);
    polyBox(k, sgn * (halfB - 0.5), yLobbyCeil - 0.45, zDoor, 1.0, 0.45, 4.8, pal.hullUpper, 2, 'lobby lintel');
  }
  // Inside the Tender Lobbies (visible through open shell doors!): Deck 4 -> Deck 5 stair, bench, lighting
  if (k.lod <= 1) {
    for (const sgn of [1, -1]) {
      const lx = sgn * 5.2;
      k.steps([lx, yLobby, zDoor + 1.2], [1.4, yLobbyCeil - yLobby, 3.6], pal.trim, {
        lod: 1, high: '+z', risers: 12, name: 'tender lobby stairs to promenade',
      });
      if (k.lod === 0) {
        polyBox(k, sgn * (halfB - 2.6), yLobby + 0.02, zDoor, 3.6, 0.03, 7.6, pal.deckSteel, 0, 'lobby deck floor');
        if (lit) k.cyl([sgn * (halfB - 2.8), yLobbyCeil - 0.16, zDoor], 0.24, 0.10, 'lamp_glow', { lod: 0, seg: 6, name: 'lobby ceiling lamp' });
        drawDeckBench(k, sgn * 3.8, yLobby, zDoor - 1.6, 2.0, 'wood_stock', 'metal_dark');
      }
    }
  }

  // 4. Upper flared hull up to main weather deck (yLobbyCeil 5.8 -> yMain, skip -y to butt flush)
  k.poly(hullPlan([
    [zStern + 0.8, halfB * 0.88],
    [zAftTaper, halfB],
    [zMidAft, halfB],
    [zMidFwd, halfB],
    [zShoulder, halfB * 0.84],
    [zBowTip - 1.2, 0.18],
  ]), yLobbyCeil, yMain - yLobbyCeil, pal.hullUpper, { lod: 2, solid: true, skip: ['-y'], name: 'upper hull' });

  // 5. Raked stem spine
  k.profile([0, 0, 0], [
    [zBowWl - 6.0, yKeel + 0.5],
    [zBowWl - 1.5, 0.2],
    [zBowTip, yMain + 1.1],
    [zBowTip - 2.6, yMain + 1.1],
    [zBowWl - 6.0, yMain - 0.5],
  ], 0.55, pal.hullUpper, { lod: 2, rotY: -90, name: 'raked stem' });

  // Main walkable weather deck (Deck 5)
  const yWalk = yMain + 0.42;
  k.poly(hullPlan([
    [zStern + 1.4, halfB * 0.84],
    [zAftTaper, halfB * 0.96],
    [zMidAft, halfB * 0.96],
    [zMidFwd, halfB * 0.96],
    [zShoulder, halfB * 0.80],
    [zBowTip - 2.2, 0.20],
  ]), yMain, 0.42, pal.deckSteel, { lod: 2, solid: true, name: 'main weather deck' });

  // Enclosed Bow Forecastle housing twin windlasses + port-aft forecastle door to Promenade
  const zFcAft = halfL * 0.62, zFcFwd = halfL * 0.88;
  const fcH = 2.6;
  if (k.lod <= 1) {
    // Side walls & raised whaleback roof over forecastle (open aft-port doorway into anchor deck!)
    for (const sgn of [1, -1]) {
      k.limb([sgn * 0.25, yMain + 0.95, zBowTip - 2.0], [sgn * (halfB * 0.80), yMain + 0.85, zShoulder], 0.14, pal.hullUpper, {
        lod: 1, seg: Math.min(seg, 6), name: 'bow bulwark',
      });
      k.box([sgn * (halfB + 0.03), yMain - 0.9, -halfL * 0.06], [0.08, 0.48, halfL * 1.05], pal.accent, {
        lod: 1, name: 'hull accent stripe',
      });
      const zAnch = halfL * 0.81, xAnch = sgn * (halfB * 0.46);
      k.box([xAnch, yMain - 2.4, zAnch], [0.35, 1.3, 1.0], 'metal_dark', { lod: 1, rotY: sgn * -24, name: 'anchor recess' });
      k.box([xAnch + sgn * 0.18, yMain - 2.8, zAnch], [0.22, 1.5, 0.9], 'gun_black', { lod: 0, rotY: sgn * -24, name: 'bow anchor shank' });
      k.box([xAnch + sgn * 0.22, yMain - 3.0, zAnch], [0.24, 0.45, 1.55], 'gun_black', { lod: 0, rotY: sgn * -24, name: 'bow anchor flukes' });
    }
    // Forecastle aft enclosure bulkhead (right half closed + left doorway open onto foredeck!)
    polyBox(k, -2.6, yWalk, zFcAft, 5.2, fcH, 0.22, pal.superWhite, 1, 'forecastle aft bulkhead');
    polyBox(k, 4.2, yWalk, zFcAft, 1.8, fcH, 0.22, pal.superWhite, 1, 'forecastle port pier');
    polyBox(k, 1.65, yWalk + 2.25, zFcAft, 3.3, 0.35, 0.22, pal.superWhite, 1, 'forecastle door lintel');
    k.poly(hullPlan([
      [zFcAft, halfB * 0.72],
      [halfL * 0.76, halfB * 0.48],
      [zFcFwd, 0.6],
    ]), yWalk + fcH, 0.28, pal.superWhite, { lod: 1, solid: false, name: 'forecastle whaleback roof' });
  }

  // Forecastle mooring gear inside/fore, stern bollards & perimeter railings
  if (k.lod <= 1) {
    for (const sgn of [1, -1]) {
      const wx = sgn * 2.1, wz = halfL * 0.74;
      k.cyl([wx, yWalk, wz], 0.60, 1.10, 'metal_dark', { lod: 1, seg: Math.min(seg, 8), name: 'anchor windlass' });
      if (k.lod === 0) {
        k.limb([wx - sgn * 0.75, yWalk + 0.72, wz], [wx + sgn * 0.75, yWalk + 0.72, wz], 0.32, 'gun_metal', { lod: 0, seg: 8, name: 'windlass drum' });
        k.limb([wx, yWalk + 0.62, wz + 0.3], [wx * 0.85, yWalk + 0.12, halfL * 0.83], 0.11, 'gun_black', { lod: 0, seg: 5, name: 'anchor chain' });
        k.cyl([wx * 0.85, yWalk, halfL * 0.83], 0.30, 0.22, 'metal_dark', { lod: 0, seg: 6, name: 'hawsepipe collar' });

        for (const bz of [halfL * 0.66, halfL * 0.88, -halfL * 0.86, -halfL * 0.92]) {
          k.cyl([sgn * (halfB * 0.56), yWalk, bz], 0.18, 0.48, 'gun_black', { lod: 0, seg: 6, name: 'mooring bollard' });
        }
        k.cyl([sgn * 4.5, yWalk, -halfL * 0.89], 0.55, 0.95, 'metal_dark', { lod: 0, seg: 8, name: 'stern mooring winch' });
      }
    }
    k.limb([0, yMain + 0.9, zBowTip - 1.5], [0, yMain + 4.4, zBowTip - 1.5], 0.08, pal.rail, { lod: 1, seg: 5, name: 'bow jackstaff' });
    k.cyl([0, yMain + 4.35, zBowTip - 1.5], 0.12, 0.18, lit ? 'lamp_glow' : 'lens', { lod: 0, seg: 6, name: 'jackstaff anchor light' });

    drawRailing(k, [
      [halfB * 0.84 - 0.15, zStern + 1.6],
      [halfB * 0.96 - 0.15, zAftTaper],
      [halfB * 0.96 - 0.15, zMidAft],
      [halfB * 0.96 - 0.15, zMidFwd],
      [halfB * 0.80 - 0.15, zShoulder],
      [halfB * 0.30, zBowTip - 5.0],
    ], yWalk, 1.05, 0.035, 0.04, pal.rail, seg, 1, true, damaged);
    drawRailing(k, [
      [-(halfB * 0.84 - 0.15), zStern + 1.6],
      [-(halfB * 0.96 - 0.15), zAftTaper],
      [-(halfB * 0.96 - 0.15), zMidAft],
      [-(halfB * 0.96 - 0.15), zMidFwd],
      [-(halfB * 0.80 - 0.15), zShoulder],
      [-(halfB * 0.30), zBowTip - 5.0],
    ], yWalk, 1.05, 0.035, 0.04, pal.rail, seg, 1, true, damaged);
    drawRailing(k, [
      [-(halfB * 0.84 - 0.15), zStern + 1.6],
      [halfB * 0.84 - 0.15, zStern + 1.6],
    ], yWalk, 1.05, 0.035, 0.04, pal.rail, seg, 1, true, damaged);
  }

  // Lower hull portholes, vertical rescue ladders, pilot ladder, fenders & weathering
  if (k.lod === 0) {
    // Vertical steel hull rescue ladders from waterline (y = 0.4) up to Promenade Deck 5 (yWalk)
    for (const sgn of [1, -1]) {
      for (const lz of [-halfL * 0.36, halfL * 0.30]) {
        drawDeckLadder(k, sgn * (halfB + 0.06), 0.45, yWalk + 0.7, lz, sgn, 0, pal.rail, 0.03);
      }
      for (let pz = -halfL * 0.58; pz <= halfL * 0.45; pz += 4.8) {
        if (Math.abs(pz - zDoor) < 5.5) continue;
        polyBox(k, sgn * (halfB + 0.01), yMain - 2.68, pz, 0.05, 0.84, 1.48, pal.trim, 0, 'hull window frame');
        polyBox(k, sgn * (halfB + 0.03), yMain - 2.62, pz, 0.05, 0.72, 1.34, pal.glassDark, 0, 'hull window');
      }
      if (abandoned) {
        for (const fz of [-halfL * 0.35, -halfL * 0.14, halfL * 0.28]) {
          k.limb([sgn * (halfB + 0.35), 2.8, fz], [sgn * (halfB + 0.35), 0.7, fz], 0.38, 'tire', { lod: 0, seg: 6, name: 'hull fender' });
          k.limb([sgn * (halfB + 0.10), 4.2, fz], [sgn * (halfB + 0.35), 2.8, fz], 0.03, 'rope', { lod: 0, seg: 4, name: 'fender line' });
        }
      }
    }
    // Port Pilot Rope Ladder hanging from Promenade near Tender Lobby down to waterline
    drawPilotLadder(k, halfB - 0.15, yWalk, 0.25, zDoor - 5.2);
    // Vertical ladder climbing from Forecastle deck onto Forecastle Whaleback roof
    drawDeckLadder(k, 4.9, yWalk, yWalk + fcH + 0.28, zFcAft - 0.15, 0, -1, pal.rail, 0.025);
    if (abandoned || damaged) {
      for (const rz of [-halfL * 0.45, -halfL * 0.12, halfL * 0.34]) {
        for (const [ox, zShift] of [[1, 0], [-1, 4.0]]) {
          polyBox(k, ox * (halfB + 0.02), 1.4, rz + zShift, 0.08, 3.8, 1.1, damaged ? 'soot' : 'rust', 0, 'hull drip streak');
          polyBox(k, ox * (halfB + 0.02), 2.2, rz + zShift + 1.3, 0.08, 2.5, 0.7, damaged ? 'soot' : 'rust', 0, 'hull drip streak');
        }
      }
    }
  }
  return { zDoor, yWalk };
}

// =============================================================================
// 2. Promenade + Semi-Recessed Boat Alcoves + Corridors + Stairs + Bridge + Pool
// =============================================================================
function buildSuperstructure(k, S, pal, p, lit, seg, zDoor) {
  const { halfL, halfB, yMain, yPromCeil, nCabin, deckH, bridgeH, sunH, funnelTop, mastTop, promInset, cabinInset, lifeboatsPerSide } = S;
  const yWalk = yMain + 0.42;
  const damaged = p.state === 'damaged';
  const abandoned = p.state === 'abandoned';
  const seed = p.seed ?? 1;

  // 1. Promenade Deck 5 core & 360° walkable wooden promenade
  const promCoreHalf = halfB - promInset;
  const promZ0 = -halfL * 0.76, promZ1 = halfL * 0.56;
  const promLen = promZ1 - promZ0, promMid = (promZ0 + promZ1) / 2;

  k.poly(deckPlan(promZ0, promZ1, promCoreHalf, 10.0, 6.0), yWalk, yPromCeil - yWalk, pal.superWhite, {
    lod: 2, solid: true, skip: ['-y'], name: 'promenade core',
  });
  if (k.lod <= 1) {
    for (const sgn of [1, -1]) {
      k.box([sgn * (promCoreHalf + promInset * 0.45), yWalk, promMid], [promInset * 0.84, 0.04, promLen - 12.0], pal.deckWood, {
        lod: 1, skip: ['-y'], name: 'promenade planking',
      });
      k.box([sgn * (promCoreHalf + 0.03), yWalk + 0.9, promMid], [0.06, 1.45, promLen - 22.0], pal.glassDark, {
        lod: 1, name: 'promenade glass strip',
      });
    }
  }
  if (k.lod === 0) {
    for (const sgn of [1, -1]) {
      const promDoors = [-halfL * 0.24, zDoor, halfL * 0.22];
      for (let pz = promZ0 + 14.0; pz <= promZ1 - 14.0; pz += 7.6) {
        k.limb([sgn * (halfB - 0.55), yWalk, pz], [sgn * (halfB - 0.55), yPromCeil, pz], 0.13, pal.superWhite, { lod: 0, seg: 6, name: 'promenade pillar' });
        if (!promDoors.some((dz) => Math.abs(pz - dz) < 1.3)) {
          polyBox(k, sgn * (promCoreHalf + 0.07), yWalk + 0.85, pz, 0.07, 1.55, 0.14, pal.trim, 0, 'promenade mullion');
        }
        if (Math.abs(pz) % 15.2 < 7.6) {
          drawDeckBench(k, sgn * (promCoreHalf + 0.42), yWalk + 0.04, pz + 3.8, 1.8, 'wood_stock', 'metal_dark');
          drawLifebuoy(k, sgn * (halfB - 0.65), yWalk + 0.55, pz + 3.8, 0.34, 'plastic_orange');
        }
        if (lit) {
          k.cyl([sgn * (promCoreHalf + 1.05), yPromCeil - 0.14, pz + 2.0], 0.16, 0.08, 'lamp_glow', { lod: 0, seg: 6, name: 'promenade ceiling light' });
        }
      }
      // Double Atrium Entrance + Tender Lobby Crew Access Doors along Promenade
      for (const dz of promDoors) {
        polyBox(k, sgn * (promCoreHalf + 0.04), yWalk + 0.02, dz, 0.06, 2.3, 2.0, pal.trim, 0, 'promenade door frame');
        polyBox(k, sgn * (promCoreHalf + 0.075), yWalk + 0.02, dz, 0.04, 2.15, 1.8, dz === zDoor ? pal.trim : pal.glassClear, 0, 'promenade door');
      }
    }
  }

  // Boat Deck Floor Slab (recessed outward edge supports davit cradles cleanly without protruding past hull!)
  const boatDeckHalf = halfB - 0.35;
  k.poly(deckPlan(promZ0 - 1.8, promZ1 + 1.8, boatDeckHalf, 11.5, 6.5), yPromCeil, 0.40, pal.superWhite, {
    lod: 2, solid: true, name: 'boat deck slab',
  });

  // 2. Stepped Cabin Decks
  // Note: Deck 6 (d = 0) forms the SEMI-RECESSED BOAT ALCOVE! Its balcony overhang starts ABOVE Deck 6 (y = yCabStart + deckH)
  const yCabStart = yPromCeil + 0.40;
  const cabCoreHalf = halfB - cabinInset;
  const slabHalf = halfB - 0.50;
  const yBridgeBase = yCabStart + nCabin * deckH;
  const zBridgeFwd = promZ1 - nCabin * 2.4 + 2.2;
  const zBridgeAft = zBridgeFwd - 24.0;
  const zBridgeMid = (zBridgeAft + zBridgeFwd) / 2;
  const zStairOutside = zBridgeMid - 2.45; // Top step meets aft edge of Bridge Wing Gate flush!
  const zBoatFwd = zBridgeMid + 5.8;

  // Static Aft Lifeboat Bays inside Semi-Recessed Boat Alcove (LB6, LB8, LB10... / LB5, LB7, LB9...)
  const boatY = yCabStart + 0.05;
  const boatCeil = yCabStart + deckH - 0.35;
  const boatXAlcoveIn = cabCoreHalf + 0.15;
  const boatXStowed = halfB - 1.45;
  const boatXAlcoveOut = halfB - 0.45;

  // Fixed Davit Tracks for Forward & Mid Interactive Slots + Static Aft Slots
  for (const sgn of [1, -1]) {
    drawDavitTrack(k, sgn * boatXAlcoveIn, sgn * boatXAlcoveOut, yCabStart, boatCeil, zBoatFwd, seg);
    drawDavitTrack(k, sgn * boatXAlcoveIn, sgn * boatXAlcoveOut, yCabStart, boatCeil, zDoor, seg);
    const nAftBoats = lifeboatsPerSide - 2;
    const zAft0 = zDoor - 12.0, zAft1 = -halfL * 0.36;
    const aftStep = nAftBoats > 1 ? (zAft0 - zAft1) / (nAftBoats - 1) : 0;
    for (let i = 0; i < nAftBoats; i++) {
      const zb = zAft0 - i * aftStep;
      drawDavitTrack(k, sgn * boatXAlcoveIn, sgn * boatXAlcoveOut, yCabStart, boatCeil, zb, seg);
      if (k.lod <= 1) {
        drawDavitCarriage(k, sgn * boatXStowed, boatY, boatCeil, zb, sgn, seg);
        drawLifeboatCraft(k, sgn * boatXStowed, boatY, zb, sgn, 'plastic_orange', pal.superWhite, pal.glassDark, seg, 1);
      }
    }
  }

  for (let d = 0; d < nCabin; d++) {
    const y0 = yCabStart + d * deckH;
    const sternShift = d * (halfL * 0.055);
    const bowShift = d * 2.4;
    const z0 = promZ0 + sternShift;
    const z1 = promZ1 - bowShift;
    const len = z1 - z0, midZ = (z0 + z1) / 2;

    // Inner cabin bulkhead (recessed inward 3.2 m at Deck 6 to create semi-recessed boat alcove!)
    k.poly(deckPlan(z0, z1, cabCoreHalf, 8.5, 5.5, false), y0, deckH - 0.35, pal.superWhite, {
      lod: 2, solid: false, skip: ['-y'], name: `cabin deck ${d + 1}`,
    });
    // Overhanging balcony slab (on Deck 6 d=0 this forms the roof over the semi-recessed lifeboat alcove!)
    k.poly(deckPlan(z0 - 1.2, z1 + 0.8, slabHalf, 9.5, 6.0, true), y0 + deckH - 0.35, 0.35, pal.superWhite, {
      lod: 1, solid: false, name: `balcony slab ${d + 1}`,
    });

    if (k.lod <= 1) {
      for (const sgn of [1, -1]) {
        k.box([sgn * (cabCoreHalf + 0.03), y0 + 0.15, midZ], [0.06, deckH - 0.65, len - 15.0], pal.glassDark, {
          lod: 1, name: `cabin glass strip ${d + 1}`,
        });
      }
      // Contour-hugging balcony glass + handrails following EXACT deckPlan vertices (zero overhang!)
      if (d >= 1) {
        const bz0 = z0 - 1.05, bz1 = z1 + 0.65;
        const bW = slabHalf - 0.12;
        const bc = Math.min(9.5, (bz1 - bz0) * 0.25), sc = Math.min(6.0, (bz1 - bz0) * 0.2);
        const portEdge = [
          [bW * 0.68, bz0],
          [bW * 0.90, bz0 + sc * 0.45],
          [bW, bz0 + sc],
          [bW, bz1 - bc],
          [bW * 0.86, bz1 - bc * 0.45],
          [bW * 0.52, bz1],
        ];
        const stbdEdge = portEdge.map(([x, z]) => [-x, z]);
        drawDeckContourBalustrade(k, portEdge, y0, 1.04, pal.glassClear, pal.rail, seg, 1);
        drawDeckContourBalustrade(k, stbdEdge, y0, 1.04, pal.glassClear, pal.rail, seg, 1);
        drawDeckContourBalustrade(k, [[-(bW * 0.68), bz0], [bW * 0.68, bz0]], y0, 1.04, pal.glassClear, pal.rail, seg, 1);
      }
      k.box([0, y0 + 0.35, z1 - 0.04], [cabCoreHalf * 0.96, deckH - 1.05, 0.14], pal.glassDark, {
        lod: 1, name: `bow front glass ${d + 1}`,
      });
      k.box([0, y0 + 0.35, z0 - 0.04], [cabCoreHalf * 1.25, deckH - 0.95, 0.14], pal.glassDark, {
        lod: 1, name: `aft lounge glass ${d + 1}`,
      });
      if (d < nCabin - 1) {
        const stairX = (d % 2 === 0 ? 1 : -1) * (slabHalf * 0.45);
        k.steps([stairX, y0, z0 - 2.95], [1.6, deckH, 3.0], pal.trim, {
          lod: 1, high: '+z', risers: 14, name: `aft deck stair ${d + 1}`,
        });
        if (k.lod === 0) {
          for (const hs of [-0.78, 0.78]) {
            k.limb([stairX + hs, y0 + 0.95, z0 - 4.4], [stairX + hs, y0 + deckH + 0.95, z0 - 1.4], 0.03, pal.rail, {
              lod: 0, seg: 4, name: 'stair handrail',
            });
            k.limb([stairX + hs, y0, z0 - 4.4], [stairX + hs, y0 + 0.95, z0 - 4.4], 0.03, pal.rail, {
              lod: 0, seg: 4, name: 'stair post',
            });
          }
        }
      }
    }

    if (k.lod === 0 && d >= 1) {
      const bayPitch = 3.6;
      const zB0 = z0 + 6.5, zB1 = z1 - 9.0;
      const nBays = Math.max(4, Math.floor((zB1 - zB0) / bayPitch));
      const bayH = deckH - 0.42;
      const partW = slabHalf - cabCoreHalf - 0.14;
      const bayStep = (zB1 - zB0) / nBays;

      for (const sgn of [1, -1]) {
        for (let b = 0; b <= nBays; b++) {
          const zb = zB0 + b * bayStep;
          const xIn = sgn * (cabCoreHalf + 0.05);
          const xOut = sgn * (cabCoreHalf + partW);
          const xMid = sgn * (cabCoreHalf + partW * 0.72);
          k.poly([
            [xIn, zb - 0.04], [xOut, zb - 0.04], [xOut, zb + 0.04], [xIn, zb + 0.04],
          ], y0 + 0.02, bayH, pal.superWhite, { lod: 0, solid: false, name: 'balcony divider' });

          if (b < nBays) {
            const zMidBay = zb + 0.5 * bayStep;
            polyBox(k, xIn + sgn * 0.03, y0 + 0.16, zMidBay, 0.05, bayH - 0.35, 0.10, pal.trim, 0, 'cabin door mullion');
            const hVal = cellHash(d, b, sgn, seed);
            if (lit && hVal < 0.24) {
              polyBox(k, xIn + sgn * 0.04, y0 + 0.45, zMidBay + 0.65, 0.05, 1.55, 1.25, 'lamp_glow', 0, 'lit cabin window');
            }
            if (hVal > 0.62) {
              const bx = sgn * (cabCoreHalf + partW * 0.52);
              k.cyl([bx, y0 + 0.04, zMidBay - 0.45], 0.26, 0.45, pal.superWhite, { lod: 0, seg: 6, name: 'balcony chair' });
              k.cyl([bx, y0 + 0.04, zMidBay + 0.45], 0.22, 0.48, pal.trim, { lod: 0, seg: 6, name: 'balcony side table' });
            }
          }
          if (b % 6 === 0) {
            k.poly([
              [xMid, zb - 0.06], [xOut + sgn * 0.12, zb - 0.06], [xOut + sgn * 0.12, zb + 0.06], [xMid, zb + 0.06],
            ], y0 + 0.01, bayH + 0.02, pal.trim, { lod: 0, solid: false, name: 'structural mullion' });
          }
        }
      }
      if (d % 2 === 1) {
        for (const tx of [-3.4, 0, 3.4]) {
          k.cyl([tx, y0, z0 - 2.2], 0.55, 0.75, pal.superWhite, { lod: 0, seg: 6, name: 'terrace table' });
          drawUmbrella(k, tx, y0, z0 - 2.2, pal.accent, pal.rail);
        }
      }
    }
  }

  // 3. Bridge Deck (Deck 11): Hollow Bridge + Hollow Officers' Corridor + Port Side Deck + Outside Stairs
  const bridgeW = (halfB + 1.8) * 2;
  const brHalfW = cabCoreHalf + 2.1;

  // Walkable protruding bridge wings (solid collider, floor at yBridgeBase + 0.49)
  k.box([0, yBridgeBase + 0.04, zBridgeMid + 3.2], [bridgeW, 0.45, 7.5], pal.superWhite, {
    lod: 2, solid: true, name: 'bridge wing span',
  });
  // Flush Deck 11 floor slab under Officers' Corridor & Port Open Side Deck (ends flush at zBridgeMid - 0.55)
  k.poly(deckPlan(zBridgeAft, zBridgeMid - 0.55, brHalfW, 2.0, 0.5), yBridgeBase + 0.04, 0.45, pal.superWhite, {
    lod: 2, solid: false, name: 'deck 11 aft floor',
  });
  // Forward Bridge lower waist wall (1.15 m under panoramic windshield)
  k.poly(deckPlan(zBridgeMid + 2.5, zBridgeFwd, brHalfW, 6.0, 0.5), yBridgeBase, 1.15, pal.superWhite, {
    lod: 2, solid: false, skip: ['-y'], name: 'bridge waist',
  });
  const corHalf = 1.35;
  const blockW = brHalfW - corHalf;
  const blockLen = (zBridgeMid + 2.5) - zBridgeAft;
  const blockMidZ = (zBridgeAft + zBridgeMid + 2.5) / 2;
  const yDeck11 = yBridgeBase + 0.49;
  const wallH11 = bridgeH - 0.49;
  // Starboard officer block (stands flush on yDeck11)
  k.box([-(corHalf + blockW / 2), yDeck11, blockMidZ], [blockW, wallH11, blockLen], pal.superWhite, {
    lod: 2, solid: false, skip: ['-y'], name: 'starboard officers quarters',
  });
  // Port officer block split at aft Port Side Door -> open side deck flush to Port Wing!
  k.box([corHalf + (blockW - 1.6) / 2, yDeck11, blockMidZ + 1.4], [blockW - 1.6, wallH11, blockLen - 2.8], pal.superWhite, {
    lod: 2, solid: false, skip: ['-y'], name: 'port officers mess',
  });
  // Aft fire-door bulkhead across Officers' Corridor
  k.box([0, yDeck11, zBridgeAft + 0.25], [corHalf * 2, wallH11, 0.4], pal.trim, {
    lod: 1, name: 'corridor aft fire door',
  });

  // Visor roof over bridge & wings (Monkey Island)
  k.box([0, yBridgeBase + bridgeH, zBridgeMid + 4.0], [bridgeW - 1.0, 0.24, 9.2], pal.superWhite, {
    lod: 2, solid: false, name: 'bridge roof visor',
  });
  // Panoramic front windshield & angled cheek windows (inset 2 cm bot / 4 cm top from mullions)
  const zGlassFwd = zBridgeFwd - 0.08;
  k.box([0, yBridgeBase + 1.17, zGlassFwd], [brHalfW * 1.06, bridgeH - 1.24, 0.08], pal.glassClear, {
    lod: 2, name: 'bridge windshield',
  });
  for (const sgn of [1, -1]) {
    k.box([sgn * (brHalfW * 0.77), yBridgeBase + 1.17, zBridgeFwd - 3.0], [0.08, bridgeH - 1.24, 8.0], pal.glassClear, {
      lod: 2, rotY: sgn * -43, name: 'bridge cheek glass',
    });
  }

  if (k.lod <= 1) {
    for (const sgn of [1, -1]) {
      k.box([sgn * (halfB + 1.76), yBridgeBase + 0.49, zBridgeMid + 3.2], [0.08, 1.05, 7.3], pal.superWhite, {
        lod: 1, name: 'bridge wing outer bulwark',
      });
      k.box([sgn * (halfB + 1.75), yBridgeBase + 1.54, zBridgeMid + 3.2], [0.06, 0.55, 7.1], pal.glassClear, {
        lod: 1, name: 'bridge wing windscreen',
      });
      k.box([sgn * (halfB + 1.82), yBridgeBase + 1.15, zBridgeMid + 6.6], [0.28, 0.36, 0.55], lit ? (sgn > 0 ? 'light_red' : 'plastic_green') : 'lens', {
        lod: 1, name: sgn > 0 ? 'port wing nav light' : 'stbd wing nav light',
      });
    }
    // Forward Zigzag Outside Stairs directly from Bridge Wing Gate (zBridgeMid - 0.55) down to Promenade!
    for (const sgn of [1, -1]) {
      drawOutsideStairTower(k, sgn * (halfB + 0.25), sgn * (cabCoreHalf + 0.2), yWalk, yDeck11, zStairOutside, 6, pal, seg);
    }
    // Port Open Side Deck guardrail hugging EXACT deckPlan contour of deck 11 aft floor (zero overhang!)
    drawRailing(k, [
      [brHalfW * 0.68 - 0.14, zBridgeAft + 0.18],
      [brHalfW - 0.14, zBridgeAft + 2.50],
      [brHalfW - 0.14, zBridgeMid - 0.55],
    ], yDeck11, 1.05, 0.03, 0.035, pal.rail, seg, 1, true, damaged);
    // Port Side Door frame at aft end of Port Officers' Mess (stands flush on yDeck11)
    polyBox(k, corHalf + (blockW - 1.6) + 0.04, yDeck11, zBridgeAft + 2.0, 0.10, 2.15, 1.1, pal.trim, 1, 'port side door');
  }
  if (k.lod === 0) {
    for (let mx = -brHalfW * 0.44; mx <= brHalfW * 0.44; mx += 2.2) {
      polyBox(k, mx, yBridgeBase + 1.15, zGlassFwd + 0.02, 0.12, bridgeH - 1.18, 0.14, pal.trim, 0, 'bridge mullion');
    }
    for (const sgn of [1, -1]) {
      polyBox(k, sgn * (brHalfW * 0.53), yBridgeBase + 1.15, zGlassFwd, 0.22, bridgeH - 1.18, 0.22, pal.superWhite, 0, 'bridge corner post');
      polyBox(k, sgn * (brHalfW - 0.10), yBridgeBase + 1.15, zBridgeFwd - 5.9, 0.24, bridgeH - 1.18, 0.24, pal.superWhite, 0, 'bridge side post');
    }
    // Bridge interior + Officers' Corridor floor & lights + Forward Crew Stair opening
    const yBrFloor = yBridgeBase + 0.49;
    k.box([0, yBrFloor, zBridgeMid - 3.5], [2.65, 0.03, blockLen], pal.deckWood, {
      lod: 0, skip: ['-y'], name: 'officers corridor floor',
    });
    if (lit) {
      for (let cz = zBridgeAft + 2.5; cz <= zBridgeMid + 1.0; cz += 4.2) {
        k.cyl([0, yBridgeBase + bridgeH - 0.12, cz], 0.14, 0.06, 'lamp_glow', { lod: 0, seg: 6, name: 'corridor ceiling lamp' });
      }
    }
    k.box([0, yBrFloor, zBridgeFwd - 2.6], [7.2, 0.95, 1.1], 'metal_dark', { lod: 0, skip: ['-y'], name: 'bridge helm console' });
    k.box([0, yBrFloor + 0.96, zBridgeFwd - 2.6], [6.4, 0.22, 0.7], lit ? 'screen_on' : 'screen_off', { lod: 0, name: 'bridge radar consoles' });
    polyBox(k, 0, yBrFloor + 0.96, zBridgeFwd - 3.1, 0.35, 0.28, 0.40, 'gun_metal', 0, 'bridge throttle quadrant');
    for (const cx of [-2.2, 0, 2.2]) {
      k.cyl([cx, yBrFloor, zBridgeFwd - 3.9], 0.10, 0.65, 'metal_dark', { lod: 0, seg: 6, name: 'helm chair pedestal' });
      polyBox(k, cx, yBrFloor + 0.65, zBridgeFwd - 3.9, 0.55, 0.52, 0.52, 'leather', 0, 'helm chair');
    }
    k.torus([0, yBrFloor + 1.12, zBridgeFwd - 3.25], 0.24, 0.03, 'chrome', { lod: 0, axis: 'z', seg: 8, name: 'bridge helm wheel' });
    polyBox(k, -2.5, yBrFloor, zBridgeFwd - 5.4, 2.2, 0.88, 1.2, 'wood_stock', 0, 'chart table');
    polyBox(k, -2.5, yBrFloor + 0.88, zBridgeFwd - 5.4, 1.1, 0.03, 0.8, 'paper', 0, 'nautical chart');

    for (const sgn of [1, -1]) {
      k.cyl([sgn * (halfB + 1.1), yBrFloor + 0.04, zBridgeMid + 4.8], 0.18, 1.15, 'metal_dark', { lod: 0, seg: 6, name: 'wing repeater stand' });
      k.cyl([sgn * (halfB + 1.1), yBrFloor + 1.22, zBridgeMid + 4.8], 0.12, 0.16, 'brass', { lod: 0, seg: 6, name: 'pelorus compass' });
    }
  }

  // 4. Deck 12 Observation Lounge (behind Monkey Island, aft glass wall facing Pool Deck!) + Pool Deck
  const zPoolAft = promZ0 + nCabin * (halfL * 0.055) + 2.0;
  const zPoolFwd = zBridgeAft - 0.5;
  const poolLen = zPoolFwd - zPoolAft;
  const poolMidZ = (zPoolAft + zPoolFwd) / 2;
  k.box([0, yBridgeBase, poolMidZ], [(halfB - 0.6) * 2, 0.45, poolLen], pal.deckWood, {
    lod: 2, solid: true, name: 'pool deck floor',
  });
  k.poly(deckPlan(zPoolAft, zPoolAft + 15.5, cabCoreHalf * 0.82, 3.0, 3.0), yBridgeBase + 0.45, bridgeH - 0.45, pal.superWhite, {
    lod: 2, solid: false, skip: ['-y'], name: 'aft lido pavilion',
  });

  // Observation Lounge (Deck 12, sits above Officers' Corridor behind Monkey Island)
  const yObs = yBridgeBase + bridgeH + 0.24;
  k.box([0, yObs, zBridgeAft + 7.2], [brHalfW * 1.75, sunH, 14.5], pal.superWhite, {
    lod: 2, solid: true, skip: ['-y'], name: 'observation lounge',
  });
  if (k.lod <= 1) {
    // Observation Lounge aft-facing panoramic glass wall looking over Pool Deck + stairs to Obs & Sun Deck
    k.box([0, yObs + 0.45, zBridgeAft - 0.08], [brHalfW * 1.55, sunH - 0.65, 0.10], pal.glassClear, {
      lod: 1, name: 'observation aft glass',
    });
    k.steps([-(brHalfW * 0.6), yBridgeBase + 0.45, zBridgeAft - 1.8], [1.6, bridgeH, 3.2], pal.trim, {
      lod: 1, high: '+z', risers: 12, name: 'pool to obs stair',
    });
    // Exterior stair climbing from Observation Lounge level up onto top Sun Deck (flush outside obs wall)
    const sunStairX = brHalfW * 0.875 + 0.66;
    k.steps([sunStairX, yObs, zBridgeAft + 2.2], [1.2, sunH, 3.4], pal.trim, {
      lod: 1, high: '+z', risers: 10, name: 'obs to sun deck stair',
    });
    if (k.lod === 0) {
      for (const hs of [-0.56, 0.56]) {
        k.limb([sunStairX + hs, yObs + 0.95, zBridgeAft + 0.5], [sunStairX + hs, yObs + sunH + 0.95, zBridgeAft + 3.9], 0.028, pal.rail, { lod: 0, seg: 4, name: 'sun stair handrail' });
      }
    }
  }

  const yPoolFloor = yBridgeBase + 0.45;
  if (k.lod <= 1) {
    const p1z = poolMidZ + 3.5;
    k.box([0, yPoolFloor, p1z], [9.2, 0.42, 16.5], pal.superWhite, { lod: 1, skip: ['-y'], name: 'main pool basin' });
    k.box([0, yPoolFloor + 0.42, p1z], [7.8, 0.06, 15.0], pal.water, { lod: 1, skip: ['-y'], name: 'main pool water' });

    const p2z = p1z - 14.0;
    k.box([0, yPoolFloor, p2z], [5.8, 0.42, 6.8], pal.superWhite, { lod: 1, skip: ['-y'], name: 'spa pool basin' });
    k.box([0, yPoolFloor + 0.42, p2z], [4.6, 0.06, 5.6], pal.water, { lod: 1, skip: ['-y'], name: 'spa pool water' });

    k.box([0, yPoolFloor, zPoolFwd - 3.5], [8.5, 0.55, 3.8], pal.trim, { lod: 1, skip: ['-y'], name: 'lido stage' });
    k.box([0, yPoolFloor + 1.2, zPoolFwd - 1.8], [7.6, 4.2, 0.35], 'metal_dark', { lod: 1, name: 'lido screen frame' });
    k.box([0, yPoolFloor + 1.38, zPoolFwd - 2.0], [7.0, 3.8, 0.08], lit ? 'screen_on' : 'screen_off', { lod: 1, name: 'lido big screen' });

    for (const sgn of [1, -1]) {
      drawDeckContourBalustrade(k, [
        [sgn * (halfB - 0.72), zPoolAft + 1.5],
        [sgn * (halfB - 0.72), zPoolFwd - 1.5],
      ], yPoolFloor, 1.30, pal.glassClear, pal.rail, seg, 1);
    }
  }
  if (k.lod === 0) {
    for (const sgn of [1, -1]) {
      for (let lz = poolMidZ - 10.0; lz <= poolMidZ + 12.0; lz += 2.6) {
        drawLounger(k, sgn * 7.8, yPoolFloor, lz, sgn, pal.superWhite, pal.accent);
      }
      for (let uz = poolMidZ - 7.0; uz <= poolMidZ + 9.0; uz += 8.5) {
        drawUmbrella(k, sgn * 9.3, yPoolFloor, uz, 'awning', pal.rail);
      }
      k.cyl([sgn * 5.6, yPoolFloor, poolMidZ + 13.0], 1.45, 0.72, pal.superWhite, { lod: 0, seg: 10, name: 'jacuzzi tub' });
      k.cyl([sgn * 5.6, yPoolFloor + 0.72, poolMidZ + 13.0], 1.15, 0.05, pal.water, { lod: 0, seg: 10, name: 'jacuzzi water' });
      k.limb([sgn * 3.9, yPoolFloor + 0.1, poolMidZ + 3.5], [sgn * 3.9, yPoolFloor + 0.95, poolMidZ + 3.5], 0.03, pal.rail, { lod: 0, seg: 4, name: 'pool ladder' });
    }
    // Red Fire Station on Port Rail of Pool Deck (matches E043 GA!)
    polyBox(k, halfB - 1.15, yPoolFloor, zPoolFwd - 5.5, 0.65, 1.35, 0.95, 'plastic_red', 0, 'pool fire station');
    k.box([0, yPoolFloor, zPoolAft + 16.8], [7.2, 1.05, 1.4], pal.deckWood, { lod: 0, skip: ['-y'], name: 'pool bar counter' });
    k.box([0, yPoolFloor + 2.4, zPoolAft + 16.8], [8.0, 0.18, 2.2], 'awning', { lod: 0, name: 'pool bar canopy' });
    for (const bx of [-3.4, 3.4]) {
      k.limb([bx, yPoolFloor, zPoolAft + 16.8], [bx, yPoolFloor + 2.4, zPoolAft + 16.8], 0.07, pal.rail, { lod: 0, seg: 5, name: 'bar post' });
    }
    for (let sx = -2.6; sx <= 2.6; sx += 1.3) {
      k.cyl([sx, yPoolFloor, zPoolAft + 17.9], 0.06, 0.72, pal.rail, { lod: 0, seg: 5, name: 'bar stool stem' });
      k.cyl([sx, yPoolFloor + 0.72, zPoolAft + 17.9], 0.22, 0.07, pal.accent, { lod: 0, seg: 8, name: 'bar stool seat' });
    }
  }

  // Sun Deck / Monkey Island Roof Rails & Satcoms
  const ySunTop = yObs + sunH;
  if (k.lod <= 1) {
    drawRailing(k, [
      [-(brHalfW * 0.86), zBridgeAft + 0.1],
      [brHalfW * 0.86, zBridgeAft + 0.1],
      [brHalfW * 0.86, zBridgeAft + 14.3],
      [-(brHalfW * 0.86), zBridgeAft + 14.3],
      [-(brHalfW * 0.86), zBridgeAft + 0.1],
    ], ySunTop, 1.05, 0.035, 0.04, pal.rail, seg, 1, true, damaged);
    for (const sx of [-4.2, 4.2]) {
      k.cyl([sx, ySunTop, zBridgeAft + 2.8], 0.65, 0.9, pal.superWhite, { lod: 1, seg: Math.min(seg, 8), name: 'satcom pedestal' });
      k.ball([sx, ySunTop + 1.6, zBridgeAft + 2.8], 1.15, pal.superWhite, { lod: 1, detail: k.lod === 0 ? 1 : 0, name: 'satcom radome' });
    }
  }
  if (k.lod === 0) {
    polyBox(k, 0, ySunTop, zBridgeAft + 7.2, brHalfW * 1.45, 0.03, 12.2, pal.accent, 0, 'sun deck track');
    // Vertical service ladder climbing Radar Mast from Sun Deck
    drawDeckLadder(k, 0, ySunTop, ySunTop + (mastTop - ySunTop) * 0.68, zBridgeAft + 9.5 - 1.15, 0, -1, pal.rail, 0.025);
  }

  // 5. Funnel + Maintenance Ladder & Louvers (seated cleanly on aft lido pavilion roof)
  const zFunnel = zPoolAft + 10.5;
  const yFunnelBase = yBridgeBase + bridgeH;
  const capH = 1.15;
  const fH = Math.max(3.5, (funnelTop - capH) - yFunnelBase);
  k.profile([0, yFunnelBase, zFunnel], [
    [-7.5, 0], [4.2, 0], [1.2, fH], [-9.2, fH],
  ], 5.6, pal.accent, { lod: 2, rotY: -90, skip: ['-y', '+y'], name: 'funnel body' });
  k.box([0, funnelTop - capH - 0.04, zFunnel - 4.0], [6.8, capH + 0.04, 12.0], pal.trim, { lod: 2, name: 'funnel cap' });
  if (pal.funnelStyle === 'twin_fin') {
    for (const sgn of [1, -1]) {
      k.box([sgn * 2.1, funnelTop, zFunnel - 5.2], [0.55, 0.85, 3.2], pal.accent, { lod: 1, skip: ['-y'], name: 'funnel fin' });
    }
  }
  if (k.lod <= 1) {
    for (const ex of [-1.2, 0, 1.2]) {
      k.cyl([ex, funnelTop - 0.02, zFunnel - 3.8], 0.45, 0.87, 'metal_dark', { lod: 1, seg: Math.min(seg, 8), name: 'exhaust pipe' });
    }
  }
  if (k.lod === 0) {
    for (const sgn of [1, -1]) {
      for (let ly = yFunnelBase + 0.8; ly < funnelTop - capH - 0.6; ly += 0.7) {
        polyBox(k, sgn * 2.84, ly, zFunnel - 2.0, 0.08, 0.16, 4.2, 'metal_dark', 0, 'funnel louver');
      }
    }
    drawDeckLadder(k, 0, yFunnelBase + 0.1, funnelTop - capH - 0.2, zFunnel + 2.8, 0, 1, pal.rail);
  }

  // 6. Radar Mast
  const zMast = zBridgeAft + 9.5;
  const yMastBase = ySunTop;
  const mH = mastTop - yMastBase;
  k.frustum([0, yMastBase, zMast], [2.4, mH * 0.78, 2.4], [0.8, 0.8], pal.superWhite, { lod: 2, name: 'radar mast tower' });
  k.limb([0, yMastBase + mH * 0.78, zMast], [0, mastTop, zMast], 0.14, pal.rail, { lod: 2, seg: Math.min(seg, 6), name: 'mast spire' });
  k.limb([-4.2, yMastBase + mH * 0.62, zMast], [4.2, yMastBase + mH * 0.62, zMast], 0.10, pal.rail, { lod: 1, seg: 6, name: 'mast yardarm' });

  if (k.lod === 0) {
    for (const ax of [-3.9, 3.9]) {
      k.limb([ax, yMastBase + mH * 0.62, zMast], [ax, yMastBase + mH * 0.62 + 2.8, zMast], 0.03, pal.rail, { lod: 0, seg: 4, name: 'whip antenna' });
    }
    polyBox(k, 0, yMastBase + mH * 0.68, zMast + 0.5, 2.2, 0.15, 1.8, pal.superWhite, 0, 'radar platform');
    for (const sx of [-2.4, 2.4]) {
      k.cyl([sx, yMastBase + 0.1, zMast + 1.8], 0.28, 0.55, 'metal_dark', { lod: 0, seg: 6, name: 'mast searchlight' });
      k.box([sx, yMastBase + 0.42, zMast + 2.1], [0.32, 0.32, 0.12], lit ? 'lamp_glow' : 'lens', { lod: 0, name: 'searchlight lens' });
    }
  }

  const yRadar = yMastBase + mH * 0.72;
  k.joint('radar', { pivot: [0, yRadar, zMast + 0.6], axis: [0, 1, 0], kind: 'spin', rest: 0 }, () => {
    k.cyl([0, yRadar, zMast + 0.6], 0.35, 0.32, pal.superWhite, { lod: 1, seg: Math.min(seg, 8), name: 'radar hub' });
    k.box([0, yRadar + 0.32, zMast + 0.6], [3.4, 0.24, 0.42], pal.accent, { lod: 2, name: 'radar scanner' });
  });
  k.cyl([0, mastTop - 0.25, zMast], 0.18, 0.25, lit ? 'lamp_glow' : 'lens', { lod: 1, seg: 6, name: 'masthead light' });

  if (damaged && k.lod === 0) {
    k.box([halfB * 0.45, yBridgeBase + 0.5, zFunnel + 4.0], [3.4, 2.2, 8.5], 'soot', { lod: 0, name: 'deck scorch patch' });
  }

  return {
    yWalk, yCabStart, yBridgeBase, yObs, ySunTop, zBridgeAft, zBridgeFwd, zBridgeMid,
    zPoolAft, zPoolFwd, zMast, mastTop, cabCoreHalf, brHalfW, boatY, boatCeil, boatXStowed, zStairOutside, zBoatFwd,
  };
}

// =============================================================================
// 3. Interactive Joints: Shell Doors, Connected Gangways, 2-Stage Nested Lifeboats,
//    Bridge Wing Doors & Outside Stair Wing Gates
// =============================================================================
function buildInteractiveJoints(k, S, M, pal, st, lit, seg, zDoor) {
  const { halfL, halfB, yLobby, yPromCeil } = S;
  const abandoned = st === 'abandoned';
  const damaged = st === 'damaged';
  const doorW = 4.6, doorH = 2.65;
  const dropMax = Math.round((M.boatY) * 10) / 10; // drops boat hull bottom to y = 0.0 waterline!

  for (const [side, sgn] of [['l', 1], ['r', -1]]) {
    const xHull = sgn * halfB;

    // 1. Hinged Hydraulic Watertight Shell Door opening upward/outward to reveal hollow Deck 4 Tender Lobby!
    const doorOpen = (abandoned && sgn > 0) || (damaged && sgn > 0) ? 88 : 0;
    if (k.lod === 0) {
      k.box([xHull + sgn * 0.06, yLobby + doorH + 0.24, zDoor], [0.12, 0.18, 0.40], lit ? 'light_amber' : 'lens', { lod: 0, name: `shell beacon ${side}` });
    }
    k.joint(`shell_door_${side}`, {
      pivot: [xHull + sgn * 0.04, yLobby + doorH, zDoor],
      axis: [0, 0, sgn],
      kind: 'hinge',
      min: 0,
      max: 95,
      rest: doorOpen,
    }, () => {
      k.box([xHull + sgn * 0.04, yLobby, zDoor], [0.14, doorH, doorW], pal.superWhite, { lod: 1, name: `shell door ${side}` });
      if (k.lod === 0) {
        k.box([xHull + sgn * 0.09, yLobby + 1.35, zDoor], [0.06, 0.85, 1.5], pal.glassDark, { lod: 0, name: `shell door window ${side}` });
      }
    });

    // 2. Shore/Tender Gangway hinged directly from Shell Door sill (sloped ramp + parallel handrails)
    const gwAngle = abandoned && sgn > 0 ? 80 : 0;
    const zGwPivot = zDoor - doorW / 2 + 0.2;
    k.joint(`gangway_${side}`, {
      pivot: [xHull + sgn * 0.14, yLobby, zGwPivot],
      axis: [0, -sgn, 0],
      kind: 'hinge',
      min: 0,
      max: 88,
      rest: gwAngle,
    }, () => {
      k.profile([xHull + sgn * 0.54, yLobby, zGwPivot], [
        [-6.2, -1.05], [0.0, 0.0], [0.0, 0.16], [-6.2, -0.89],
      ], 0.96, pal.deckWood, { lod: 1, rotY: -90, name: `gangway deck ${side}` });
      if (k.lod === 0) {
        for (const ox of [0.08, 1.00]) {
          k.limb([xHull + sgn * ox, yLobby + 1.05, zGwPivot], [xHull + sgn * ox, yLobby, zGwPivot - 6.1], 0.035, pal.rail, {
            lod: 0, seg: 5, name: `gangway rail ${side}`,
          });
          k.limb([xHull + sgn * ox, yLobby + 0.12, zGwPivot], [xHull + sgn * ox, yLobby + 1.05, zGwPivot], 0.035, pal.rail, {
            lod: 0, seg: 4, name: `gangway post ${side}`,
          });
          k.limb([xHull + sgn * ox, yLobby - 0.92, zGwPivot - 6.1], [xHull + sgn * ox, yLobby, zGwPivot - 6.1], 0.035, pal.rail, {
            lod: 0, seg: 4, name: `gangway post ${side}`,
          });
        }
      }
    });

    // 2b. Promenade-to-Waterline Main Accommodation Ladder (deploys straight from Promenade Deck 5 down to quay/water!)
    const zAccom = -halfL * 0.14;
    const accomAngle = abandoned && sgn > 0 ? 86 : 0;
    const accomLen = M.yWalk - 0.5;
    // Fixed upper Promenade embarkation landing pad standing 6 cm proud of main deck (2 cm proud of planking)
    k.box([xHull - sgn * 0.25, M.yWalk, zAccom], [1.2, 0.06, 1.8], pal.deckSteel, { lod: 1, skip: ['-y'], name: `accom upper platform ${side}` });
    // Axis u = (-0.77, -sgn*0.64, 0) swings stowed -Z boom outward (+X) & downward (-Y) to y ~ 0.4 m;
    // width vector W = (+sgn*0.64, -0.77, 0) maps to world Z when deployed, upright -u = (+sgn*0.77, +0.64, 0) stays perpendicular!
    k.joint(`accom_ladder_${side}`, {
      pivot: [xHull + sgn * 0.25, M.yWalk - 0.35, zAccom],
      axis: [-0.77, -sgn * 0.64, 0],
      kind: 'hinge',
      min: 0,
      max: 90,
      rest: accomAngle,
    }, () => {
      const px = xHull + sgn * 0.25, py = M.yWalk - 0.35;
      const wx = sgn * 0.64 * 0.52, wy = -0.77 * 0.52;   // half-width (1.04 m total width)
      const ux = sgn * 0.77 * 0.92, uy = 0.64 * 0.92;    // 0.92 m handrail height
      for (const s of [-1, 1]) {
        k.limb([px + s * wx, py + s * wy, zAccom], [px + s * wx, py + s * wy, zAccom - accomLen], 0.05, pal.rail, {
          lod: 1, seg: 5, name: `accom stringer ${side}`,
        });
        if (k.lod === 0) {
          k.limb([px + s * wx + ux, py + s * wy + uy, zAccom], [px + s * wx + ux, py + s * wy + uy, zAccom - accomLen], 0.032, pal.rail, {
            lod: 0, seg: 4, name: `accom handrail ${side}`,
          });
          for (let pIdx = 0; pIdx <= 4; pIdx++) {
            const pz = zAccom - (pIdx / 4) * accomLen;
            k.limb([px + s * wx, py + s * wy, pz], [px + s * wx + ux, py + s * wy + uy, pz], 0.025, pal.rail, {
              lod: 0, seg: 4, name: `accom stanchion ${side}`,
            });
          }
        }
      }
      if (k.lod <= 1) {
        // Bottom boarding platform at lower end + non-slip step treads
        const nSteps = Math.max(12, Math.floor(accomLen / 0.55));
        for (let r = 1; r <= nSteps; r++) {
          const rz = zAccom - (r / (nSteps + 1)) * accomLen;
          k.limb([px - wx, py - wy, rz], [px + wx, py + wy, rz], 0.06, pal.deckWood, {
            lod: r % 2 === 0 ? 1 : 0, seg: 4, name: `accom tread ${side}`,
          });
        }
        k.box([px, py - 0.12, zAccom - accomLen], [1.05, 0.16, 1.25], pal.deckSteel, {
          lod: 1, name: `accom bottom platform ${side}`,
        });
      }
    });
    const bays = [
      { key: `lifeboat_fwd_${side}`, z: M.zBoatFwd, deployed: false },
      { key: `lifeboat_mid_${side}`, z: zDoor, deployed: abandoned && sgn > 0 }, // T4 deployed over Tender Lobby in abandoned!
    ];
    for (const bay of bays) {
      const outRest = bay.deployed ? 3.6 : 0;
      const dropRest = bay.deployed ? dropMax : 0;
      k.joint(`${bay.key}_out`, {
        pivot: [sgn * M.boatXStowed, M.boatY, bay.z],
        axis: [sgn, 0, 0],
        kind: 'slide',
        min: 0,
        max: 3.6,
        rest: outRest,
      }, () => {
        drawDavitCarriage(k, sgn * M.boatXStowed, M.boatY, M.boatCeil, bay.z, sgn, seg);
        k.joint(`${bay.key}_drop`, {
          pivot: [sgn * M.boatXStowed, M.boatY, bay.z],
          axis: [0, -1, 0],
          kind: 'slide',
          min: 0,
          max: dropMax,
          rest: dropRest,
        }, () => {
          drawLifeboatCraft(k, sgn * M.boatXStowed, M.boatY, bay.z, sgn, 'plastic_orange', pal.superWhite, pal.glassDark, seg, 1);
        });
      });
    }

    // 4. Bridge Wing Doors & Wing Tip Outside-Stair Gates
    const yBridgeBase = M.yBridgeBase;
    const zBridgeDoor = M.zBridgeMid + 3.2;
    const cabSideX = M.brHalfW - 0.1;
    k.joint(`bridge_door_${side}`, {
      pivot: [sgn * cabSideX, yBridgeBase + 0.45, zBridgeDoor + 0.55],
      axis: [0, -sgn, 0],
      kind: 'hinge',
      min: 0,
      max: 95,
      rest: abandoned ? 45 : 0,
    }, () => {
      k.box([sgn * (cabSideX + 0.06), yBridgeBase + 0.45, zBridgeDoor], [0.10, 2.2, 1.1], pal.trim, { lod: 1, name: `bridge door ${side}` });
      if (k.lod === 0) {
        k.box([sgn * (cabSideX + 0.08), yBridgeBase + 1.65, zBridgeDoor], [0.12, 0.85, 0.65], pal.glassClear, { lod: 0, name: `bridge door glass ${side}` });
      }
    });

    const zGate = M.zBridgeMid - 0.55;
    k.joint(`wing_gate_${side}`, {
      pivot: [sgn * (halfB + 1.6), yBridgeBase + 0.49, zGate],
      axis: [0, sgn, 0],
      kind: 'hinge',
      min: 0,
      max: 95,
      rest: abandoned && sgn < 0 ? 75 : 0,
    }, () => {
      k.box([sgn * (halfB + 0.65), yBridgeBase + 0.52, zGate], [1.9, 1.05, 0.08], pal.rail, { lod: 1, name: `wing gate ${side}` });
    });
  }
}

export function build(k, p) {
  k.ground(-20);

  const st = p.state || 'clean';
  const lit = !!p.lights && st !== 'blackout' && st !== 'damaged';
  const seg = [10, 6, 4][k.lod];
  const S = shipSpec(p.variant || 'mid_cruise');
  const pal = makePalette(k, st);

  const H = buildHull(k, S, pal, st, lit, seg);
  const M = buildSuperstructure(k, S, pal, p, lit, seg, H.zDoor);
  buildInteractiveJoints(k, S, M, pal, st, lit, seg, H.zDoor);

  // Anchors & Points (identical across all 3 LODs)
  const { halfL, halfB, yLobby } = S;
  k.point('waterline', [0, 0, 0], [0, 1, 0]);
  k.point('forecastle', [0, M.yWalk, halfL * 0.76], [0, 0, 1]);
  k.point('tender_lobby_l', [halfB - 2.6, yLobby, H.zDoor], [1, 0, 0]);
  k.point('tender_lobby_r', [-(halfB - 2.6), yLobby, H.zDoor], [-1, 0, 0]);
  k.point('promenade_l', [halfB - 1.2, M.yWalk, 0], [0, 0, 1]);
  k.point('promenade_r', [-(halfB - 1.2), M.yWalk, 0], [0, 0, 1]);
  k.point('stern_deck', [0, M.yWalk, -halfL * 0.88], [0, 0, -1]);
  k.point('officers_corridor', [0, M.yBridgeBase + 0.45, M.zBridgeMid - 2.0], [0, 0, 1]);
  k.point('obs_lounge', [0, M.yObs, M.zBridgeAft + 4.0], [0, 0, -1]);
  k.point('pool_deck', [0, M.yBridgeBase + 0.45, (M.zPoolAft + M.zPoolFwd) / 2], [0, 0, 1]);
  k.point('sun_deck', [0, M.ySunTop, M.zBridgeAft + 7.2], [0, 0, 1]);
  k.point('bridge', [0, M.yBridgeBase + 0.45, M.zBridgeFwd - 4.0], [0, 0, 1]);
  k.point('bridge_wing_l', [halfB + 1.1, M.yBridgeBase + 0.50, M.zBridgeMid + 3.2], [1, 0, 0]);
  k.point('bridge_wing_r', [-(halfB + 1.1), M.yBridgeBase + 0.50, M.zBridgeMid + 3.2], [-1, 0, 0]);
  k.point('gangway_l', [halfB + 3.2, 1.9, H.zDoor - 2.1], [1, 0, 0]);
  k.point('gangway_r', [-(halfB + 3.2), 1.9, H.zDoor - 2.1], [-1, 0, 0]);
  k.point('shell_door_l', [halfB + 0.2, yLobby, H.zDoor], [1, 0, 0]);
  k.point('shell_door_r', [-(halfB + 0.2), yLobby, H.zDoor], [-1, 0, 0]);
  k.point('light_mast', [0, M.mastTop, M.zMast], [0, 0, 1], { kind: 'light', cone: 90 });
}
