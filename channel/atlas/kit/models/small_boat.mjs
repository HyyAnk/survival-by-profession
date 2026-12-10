// Small boats (City Kit v2, docs/item-models.md): rowboat, skiff, rib, canoe, raft.
// Frame: waterline origin (y = 0 = water surface; keel extends down to ~-0.25 m), centered on X & Z, bow pointing +Z (+X = port / left).
export const meta = {
  id: 'small_boat',
  kit: 2,
  group: 'vehicle',
  title: 'Small boats & survival raft',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['rowboat', 'skiff', 'rib', 'canoe', 'raft'] },
    state: { list: ['clean', 'dirty', 'wrecked'] },
  },
  defaults: { variant: 'rowboat', state: 'clean', seed: 1 },
  anchors: ['seat_driver', 'seat_front', 'seat_back', 'bow_line', 'waterline'],
  samples: [
    { name: 'rowboat · clean', variant: 'rowboat', state: 'clean', seed: 1 },
    { name: 'skiff · clean', variant: 'skiff', state: 'clean', seed: 2 },
    { name: 'rib · clean', variant: 'rib', state: 'clean', seed: 3 },
    { name: 'canoe · clean', variant: 'canoe', state: 'clean', seed: 4 },
    { name: 'raft · clean', variant: 'raft', state: 'clean', seed: 7 },
    { name: 'skiff · dirty', variant: 'skiff', state: 'dirty', seed: 5 },
    { name: 'rib · wrecked', variant: 'rib', state: 'wrecked', seed: 6 },
    { name: 'raft · wrecked', variant: 'raft', state: 'wrecked', seed: 8 },
  ],
};

// Interpolate half-beam & sheer height along Z from station list [[z, halfW, sheerY], ...]
function interpStation(stations, z) {
  if (z <= stations[0][0]) return [stations[0][1], stations[0][2]];
  for (let i = 0; i < stations.length - 1; i++) {
    const [z0, w0, y0] = stations[i], [z1, w1, y1] = stations[i + 1];
    if (z <= z1) {
      const t = (z - z0) / (z1 - z0 || 1);
      return [w0 + (w1 - w0) * t, y0 + (y1 - y0) * t];
    }
  }
  const last = stations[stations.length - 1];
  return [last[1], last[2]];
}

// Build convex boat plan polygon [[x, z], ...] from [z, halfW] pairs (stern to bow)
function hullPlan(pairs, scale = 1, bowTipW = 0.015) {
  const pts = [];
  for (let i = 0; i < pairs.length; i++) {
    const [z, w] = pairs[i];
    pts.push([Math.max(bowTipW, w * scale), z]);
  }
  for (let i = pairs.length - 1; i >= 0; i--) {
    const [z, w] = pairs[i];
    pts.push([-Math.max(bowTipW, w * scale), z]);
  }
  return pts;
}

// One convex hull side wall segment from (z0, w0) to (z1, w1) on side sgn (+1 port, -1 stbd)
function drawSideSeg(k, sgn, z0, w0, z1, w1, thick, yBot, yTop, mat, lod = 2, name = 'hull side') {
  const x0o = sgn * w0, x1o = sgn * w1;
  const x0i = sgn * Math.max(0.005, w0 - thick), x1i = sgn * Math.max(0.005, w1 - thick);
  const pts = sgn > 0
    ? [[x0o, z0], [x1o, z1], [x1i, z1], [x0i, z0]]
    : [[x1o, z1], [x0o, z0], [x0i, z0], [x1i, z1]];
  k.poly(pts, yBot, yTop - yBot, mat, { lod, name });
}

// Tapered V-transom using k.profile (narrow at bilge bottom, wide at gunwale top — no corner overhang)
function drawVTransom(k, zCenter, thick, botHalfW, topHalfW, yBot, yTop, mat, lod = 2, name = 'transom') {
  k.profile([0, 0, zCenter], [
    [-botHalfW, yBot],
    [botHalfW, yBot],
    [topHalfW, yTop],
    [-topHalfW, yTop],
  ], thick, mat, { lod, name });
}

// Smooth gunwale rubbing rail along station curve
function drawGunwaleRails(k, stations, yOff, r, mat, seg, lod = 1, wreckedSide = 0) {
  for (const sgn of [1, -1]) {
    for (let i = 0; i < stations.length - 1; i++) {
      const [z0, w0, y0] = stations[i], [z1, w1, y1] = stations[i + 1];
      const drop0 = wreckedSide === sgn && i >= 1 && i <= 3 ? -0.10 : 0;
      const drop1 = wreckedSide === sgn && i + 1 >= 1 && i + 1 <= 3 ? -0.10 : 0;
      k.limb(
        [sgn * w0, y0 + yOff + drop0, z0],
        [sgn * w1, y1 + yOff + drop1, z1],
        r,
        mat,
        { lod, seg, caps: i === 0 || i === stations.length - 2 }
      );
    }
  }
}

// Outboard motor inside k.joint('motor', ...)
function drawOutboardMotor(k, { pivot, cowlingMat, trimMat, legMat, propMat, scale = 1, seg, wrecked = false }) {
  const [px, py, pz] = pivot;
  const tilt = wrecked ? 24 : 0;
  k.joint('motor', { pivot, axis: [1, 0, 0], kind: 'hinge', min: -10, max: 65, rest: tilt }, () => {
    const s = scale;
    // Transom clamp bracket straddling transom (LOD1)
    k.box([px, py - 0.04 * s, pz + 0.05 * s], [0.16 * s, 0.14 * s, 0.12 * s], legMat, { lod: 1, name: 'motor bracket' });
    // Main engine cowling (LOD2 so joint always moves a part across all LODs)
    k.box([px, py + 0.03 * s, pz - 0.14 * s], [0.24 * s, 0.22 * s, 0.30 * s], cowlingMat, { lod: 2, skip: ['-y'], name: 'motor cowling' });
    // Rounded cowling cap & proud accent band (LOD1/0, >= 14 mm proud to avoid coplanar z-fighting)
    k.frustum([px, py + 0.25 * s, pz - 0.14 * s], [0.24 * s, 0.07 * s, 0.30 * s], [0.17 * s, 0.21 * s], cowlingMat, { lod: 1, name: 'motor cap' });
    k.box([px, py + 0.13 * s, pz - 0.14 * s], [0.268 * s, 0.04 * s, 0.328 * s], trimMat, { lod: 0, name: 'motor stripe' });
    // Lower leg / drive shaft housing (LOD1)
    k.limb([px, py + 0.03 * s, pz - 0.11 * s], [px, py - 0.44 * s, pz - 0.11 * s], 0.048 * s, legMat, { lod: 1, seg: Math.min(seg, 8), rEnd: 0.034 * s, name: 'motor leg' });
    // Anti-ventilation plate + lower skeg fin (LOD0)
    k.box([px, py - 0.34 * s, pz - 0.14 * s], [0.18 * s, 0.016 * s, 0.20 * s], legMat, { lod: 0, name: 'cavitation plate' });
    k.wedge([px, py - 0.56 * s, pz - 0.10 * s], [0.02 * s, 0.11 * s, 0.12 * s], legMat, { high: '+z', lod: 0, name: 'motor skeg' });
    // Gearcase torpedo bullet + 3-blade propeller (LOD0)
    k.limb([px, py - 0.44 * s, pz - 0.03 * s], [px, py - 0.44 * s, pz - 0.23 * s], 0.036 * s, legMat, { lod: 0, seg: Math.min(seg, 8), rEnd: 0.022 * s, name: 'gearcase' });
    if (!wrecked) {
      k.limb([px, py - 0.44 * s, pz - 0.22 * s], [px, py - 0.44 * s, pz - 0.27 * s], 0.024 * s, propMat, { lod: 0, seg: 6, rEnd: 0.008 * s, name: 'prop hub' });
      for (let i = 0; i < 3; i++) {
        const a = (i * 120 * Math.PI) / 180;
        const bx = px + Math.cos(a) * 0.065 * s, by = py - 0.44 * s + Math.sin(a) * 0.065 * s;
        k.limb([px, py - 0.44 * s, pz - 0.24 * s], [bx, by, pz - 0.245 * s], 0.018 * s, propMat, { lod: 0, seg: 4, rEnd: 0.012 * s, name: 'prop blade' });
      }
    }
    // Steering tiller arm (LOD0)
    k.limb([px + 0.05 * s, py + 0.04 * s, pz - 0.04 * s], [px + 0.11 * s, py + 0.12 * s, pz + 0.28 * s], 0.016 * s, 'rubber', { lod: 0, seg: 6, rEnd: 0.018 * s, name: 'tiller arm' });
  });
}

// Waterline scum / rust / algae streaks for dirty & wrecked states
function drawWeathering(k, stations, yWater, mat, seg, wrecked = false) {
  for (const sgn of [1, -1]) {
    for (let i = 0; i < stations.length - 1; i++) {
      const [z0, w0] = stations[i], [z1, w1] = stations[i + 1];
      const r = wrecked ? 0.026 : 0.018;
      k.limb(
        [sgn * (w0 * 0.94), yWater, z0],
        [sgn * (w1 * 0.94), yWater, z1],
        r,
        mat,
        { lod: 0, seg: Math.min(seg, 6), caps: false, name: 'waterline stain' }
      );
    }
  }
}

export function build(k, p) {
  // Waterline origin: y = 0 is water surface, keep underwater hull undersides closed!
  k.ground(-10);

  const st = p.state || 'clean';
  const dirty = st === 'dirty';
  const wrecked = st === 'wrecked';
  const seg = [12, 8, 4][k.lod];

  k.point('waterline', [0, 0, 0], [0, 1, 0]);

  const dispatch = { rowboat, skiff, rib, canoe, raft };
  (dispatch[p.variant] || rowboat)(k, p, { st, dirty, wrecked, seg });
}

// =============================================================================
// 1. ROWBOAT (1.40 x 0.65 x 3.60 m) — Classic clinker/wooden dinghy + 2 hinged oars
// =============================================================================
function rowboat(k, p, { dirty, wrecked, seg }) {
  const baseHull = k.pick(['plastic_white', 'car_2', 'car_6', 'car_8', 'wood_stock', 'car_3'], 'rowboat hull');
  const hullMat = wrecked ? 'wood' : (dirty ? 'tan' : baseHull);
  const insideMat = wrecked ? 'wood_stock' : (dirty ? 'wood' : 'wood_light');
  const gunwaleMat = wrecked ? 'soot' : 'wood_stock';
  const keelMat = wrecked ? 'soot' : 'wood_stock';
  const metalMat = (dirty || wrecked) ? 'rust' : 'brass';

  // Stations [z, halfBeam, sheerY] from transom (-1.78) to bow stem (+1.78)
  const stn = [
    [-1.78, 0.43, 0.34],
    [-1.15, 0.61, 0.32],
    [-0.40, 0.69, 0.31],
    [0.40, 0.68, 0.32],
    [1.15, 0.50, 0.36],
    [1.78, 0.025, 0.43],
  ];

  // LOD2 silhouette (<= 160 tris): 6-pt keel + 8-pt bilge + 3-seg/side curved walls + V-transom + thwart + 2 oar shafts
  k.profile([0, 0, 0], [
    [-1.78, -0.15],
    [-0.95, -0.22],
    [0.85, -0.22],
    [1.79, 0.43],
    [1.68, 0.43],
    [-1.75, -0.04],
  ], 0.055, keelMat, { lod: 2, rotY: 90, name: 'keel stem' });

  // Lower bilge hull (8-pt boat plan, y = -0.16 to -0.04)
  k.poly(hullPlan([
    [-1.74, 0.34],
    [-0.70, 0.53],
    [0.55, 0.52],
    [1.68, 0.02],
  ], 1, 0.02), -0.16, 0.12, hullMat, { lod: 2, name: 'bilge hull' });

  // 3-segment-per-side curved cockpit walls (smooth rounded midship, flared bow!)
  for (const sgn of [1, -1]) {
    const aftH = wrecked && sgn === 1 ? 0.24 : 0.32;
    const midH = wrecked && sgn === 1 ? 0.21 : 0.31;
    const fwdH = wrecked && sgn === 1 ? 0.30 : 0.41;
    drawSideSeg(k, sgn, -1.76, 0.43, -0.60, 0.67, 0.045, -0.05, aftH, hullMat, 2, 'aft hull side');
    drawSideSeg(k, sgn, -0.60, 0.67, 0.55, 0.65, 0.045, -0.05, midH, hullMat, 2, 'mid hull side');
    drawSideSeg(k, sgn, 0.55, 0.65, 1.76, 0.03, 0.045, -0.05, fwdH, hullMat, 2, 'fwd hull side');
  }

  // Tapered V-transom closing stern cleanly with zero corner overhang (LOD2)
  drawVTransom(k, -1.75, 0.05, 0.32, 0.43, -0.13, 0.34, insideMat, 2, 'transom');

  // Center rowing thwart (LOD2)
  k.box([0, 0.19, 0.0], [1.26, 0.032, 0.24], insideMat, { lod: 2, skip: ['-y'], name: 'center thwart' });

  // Smooth curved gunwale rails (LOD1)
  drawGunwaleRails(k, stn, 0.0, 0.024, gunwaleMat, Math.min(seg, 8), 1, wrecked ? 1 : 0);

  if (k.lod <= 1) {
    // Stepped clinker hull strake along mid-hull
    for (const sgn of [1, -1]) {
      for (let i = 0; i < stn.length - 1; i++) {
        const [z0, w0, y0] = stn[i], [z1, w1, y1] = stn[i + 1];
        k.limb([sgn * w0 * 0.90, y0 * 0.45, z0], [sgn * w1 * 0.90, y1 * 0.45, z1], 0.018, hullMat, { lod: 1, seg: Math.min(seg, 6), caps: false, name: 'clinker strake' });
      }
    }
    // Bow breast-hook deck, front thwart, stern bench
    k.poly([[0.22, 1.25], [-0.22, 1.25], [-0.03, 1.73], [0.03, 1.73]], 0.34, 0.03, insideMat, { lod: 1, name: 'bow breast-hook' });
    k.box([0, 0.19, 0.88], [0.98, 0.03, 0.22], insideMat, { lod: 1, name: 'front thwart' });
    k.box([0, 0.19, -1.42], [0.84, 0.03, 0.34], insideMat, { lod: 1, name: 'stern bench' });
  }

  if (k.lod === 0) {
    // Slatted floorboards (duckboards) inside bilge
    for (const xOff of [-0.22, -0.075, 0.075, 0.22]) {
      k.box([xOff, -0.025, -0.10], [0.09, 0.018, 2.20], insideMat, { lod: 0, name: 'floorboard' });
    }
    // Interior curved wooden ribs
    for (const rz of [-1.05, -0.55, 0.45, 0.95]) {
      const [hw, sy] = interpStation(stn, rz);
      k.limb([hw - 0.04, sy - 0.04, rz], [hw * 0.55, -0.03, rz], 0.014, gunwaleMat, { lod: 0, seg: 5, name: 'hull rib' });
      k.limb([hw * 0.55, -0.03, rz], [-hw * 0.55, -0.03, rz], 0.014, gunwaleMat, { lod: 0, seg: 5, name: 'hull rib' });
      k.limb([-hw * 0.55, -0.03, rz], [-hw + 0.04, sy - 0.04, rz], 0.014, gunwaleMat, { lod: 0, seg: 5, name: 'hull rib' });
    }
    // Transom knees & brass bow mooring eye
    for (const sgn of [1, -1]) {
      k.wedge([sgn * 0.36, 0.24, -1.64], [0.05, 0.10, 0.18], gunwaleMat, { high: '-z', lod: 0, name: 'transom knee' });
    }
    k.limb([0, 0.38, 1.78], [0, 0.38, 1.83], 0.016, metalMat, { lod: 0, seg: 8, name: 'bow eye' });

    if (dirty || wrecked) {
      drawWeathering(k, stn, 0.01, wrecked ? 'soot' : 'leaf_dark', seg, wrecked);
      k.box([0.12, -0.005, -0.25], [0.28, 0.012, 0.45], 'soil', { lod: 0, rotY: 8, name: 'bilge dirt' });
    }
    if (wrecked) {
      // Stove-in port hull breach splinters & collapsed front bench
      k.limb([0.56, 0.16, 0.02], [0.74, 0.39, 0.36], 0.02, 'wood_light', { lod: 0, seg: 5, name: 'splinter' });
      k.limb([0.62, 0.12, 0.44], [0.72, 0.34, 0.12], 0.018, 'soot', { lod: 0, seg: 5, name: 'splinter' });
      k.box([0.16, 0.22, 0.88], [0.44, 0.025, 0.18], 'soot', { lod: 0, rotY: 16, name: 'broken bench' });
    }
  }

  // Rowlocks + Hinged Oars (`oar_l` on +X port, `oar_r` on -X starboard)
  // Axis signs ensure BOTH oars sweep outboard & forward into the water at max (never through the hull!)
  for (const [jName, sgn, axis] of [['oar_l', 1, [0, -1, 0]], ['oar_r', -1, [0, 1, 0]]]) {
    const piv = [sgn * 0.67, 0.34, 0.12];
    k.cyl([piv[0], 0.31, piv[2]], 0.015, 0.055, metalMat, { lod: 0, seg: 8, name: 'rowlock' });
    const restAngle = wrecked && sgn === 1 ? 22 : 0;
    k.joint(jName, { pivot: piv, axis, kind: 'hinge', min: -5, max: 60, rest: restAngle }, () => {
      const inPt = [sgn * 0.22, 0.39, 0.34];
      const outPt = [sgn * 0.81, 0.14, -0.96];
      const oarMat = wrecked && sgn === 1 ? 'wood' : 'wood_light';
      k.limb(inPt, wrecked && sgn === 1 ? [sgn * 0.72, 0.25, -0.26] : outPt, 0.019, oarMat, { lod: 2, seg: Math.min(seg, 8), caps: false, name: 'oar shaft' });
      k.limb([sgn * 0.12, 0.40, 0.40], inPt, 0.015, 'rubber', { lod: 0, seg: 6, name: 'oar grip' });
      k.limb([sgn * 0.64, 0.35, 0.14], [sgn * 0.69, 0.32, 0.02], 0.024, 'leather', { lod: 0, seg: 6, name: 'oar collar' });
      if (!(wrecked && sgn === 1)) {
        k.limb([sgn * 0.78, 0.19, -0.70], outPt, 0.022, oarMat, { lod: 1, seg: 6, rEnd: 0.055, name: 'oar blade' });
      }
      k.point(jName, inPt, [0, 0, 1]);
    });
  }

  k.point('seat_driver', [0, 0.22, 0.0], [0, 0, 1]);
  k.point('seat_front', [0, 0.22, 0.88], [0, 0, 1]);
  k.point('seat_back', [0, 0.22, -1.42], [0, 0, 1]);
  k.point('bow_line', [0, 0.41, 1.80], [0, 0, 1]);
}

// =============================================================================
// 2. SKIFF (1.70 x 0.85 x 4.60 m) — Fiberglass/aluminum utility motor skiff + outboard
// =============================================================================
function skiff(k, p, { dirty, wrecked, seg }) {
  const hullPick = k.pick(['plastic_white', 'metal', 'car_2', 'car_7', 'car_3'], 'skiff hull');
  const hullMat = wrecked ? 'metal_dark' : (dirty ? 'wall_b' : hullPick);
  const deckMat = wrecked ? 'soot' : (dirty ? 'concrete' : 'wall_a');
  const railMat = wrecked ? 'soot' : 'rubber';
  const trimMat = wrecked ? 'rust' : k.pick(['plastic_red', 'plastic_blue', 'accent', 'car_4'], 'skiff accent');
  const motorMat = wrecked ? 'soot' : 'gun_black';

  // Stations [z, halfBeam, sheerY] from transom (-2.12) to bow (+2.24)
  const stn = [
    [-2.12, 0.73, 0.44],
    [-1.25, 0.82, 0.43],
    [-0.15, 0.85, 0.44],
    [0.95, 0.77, 0.47],
    [1.75, 0.46, 0.51],
    [2.24, 0.03, 0.55],
  ];

  // LOD2 silhouette (<= 160 tris): 6-pt keel + 8-pt bilge + 3-seg/side curved walls + V-transom + bow deck + motor
  k.profile([0, 0, 0], [
    [-2.12, -0.21],
    [-0.85, -0.25],
    [1.00, -0.22],
    [2.25, 0.54],
    [2.12, 0.54],
    [-2.10, -0.04],
  ], 0.07, hullMat, { lod: 2, rotY: 90, name: 'skiff keel' });

  k.poly(hullPlan([
    [-2.08, 0.62],
    [-0.80, 0.75],
    [0.75, 0.71],
    [2.14, 0.025],
  ], 1, 0.02), -0.19, 0.14, hullMat, { lod: 2, name: 'skiff bilge' });

  // 3-segment-per-side curved walls
  for (const sgn of [1, -1]) {
    const aftH = wrecked && sgn === -1 ? 0.30 : 0.44;
    const midH = wrecked && sgn === -1 ? 0.28 : 0.45;
    const fwdH = wrecked && sgn === -1 ? 0.36 : 0.52;
    drawSideSeg(k, sgn, -2.12, 0.73, -0.65, 0.84, 0.055, -0.06, aftH, hullMat, 2, 'skiff aft wall');
    drawSideSeg(k, sgn, -0.65, 0.84, 0.90, 0.78, 0.055, -0.06, midH, hullMat, 2, 'skiff mid wall');
    drawSideSeg(k, sgn, 0.90, 0.78, 2.22, 0.035, 0.055, -0.06, fwdH, hullMat, 2, 'skiff fwd wall');
  }

  // Tapered V-transom (LOD2)
  drawVTransom(k, -2.10, 0.07, 0.60, 0.73, -0.15, 0.44, hullMat, 2, 'skiff transom');

  // Raised bow casting deck (LOD2, compact 4-pt trapezoid for low tris)
  k.poly([
    [0.76, 0.92],
    [0.03, 2.20],
    [-0.03, 2.20],
    [-0.76, 0.92],
  ], 0.36, 0.06, deckMat, { lod: 2, name: 'bow casting deck' });

  // Side helm console & windscreen (LOD1)
  k.box([-0.34, 0.0, 0.25], [0.42, 0.52, 0.46], deckMat, { lod: 1, name: 'helm console' });
  if (!wrecked) {
    k.wedge([-0.34, 0.52, 0.32], [0.38, 0.12, 0.26], 'glass_dark', { high: '-z', lod: 1, name: 'windscreen' });
  }

  drawGunwaleRails(k, stn, 0.0, 0.028, railMat, Math.min(seg, 8), 1, wrecked ? -1 : 0);

  if (k.lod <= 1) {
    for (const sgn of [1, -1]) {
      for (let i = 0; i < stn.length - 1; i++) {
        const [z0, w0, y0] = stn[i], [z1, w1, y1] = stn[i + 1];
        k.limb([sgn * (w0 + 0.005), y0 - 0.12, z0], [sgn * (w1 + 0.005), y1 - 0.12, z1], 0.018, trimMat, { lod: 1, seg: Math.min(seg, 6), caps: false, name: 'sheer stripe' });
      }
    }
    k.box([0, 0.22, 0.72], [1.48, 0.05, 0.28], deckMat, { lod: 1, name: 'front bench' });
    k.box([0, 0.22, -1.70], [1.40, 0.05, 0.38], deckMat, { lod: 1, name: 'stern bench' });
    k.box([-0.34, 0.26, -0.22], [0.36, 0.05, 0.32], trimMat, { lod: 1, name: 'driver seat' });
  }

  if (k.lod === 0) {
    k.box([0, -0.045, -0.45], [1.20, 0.022, 2.80], deckMat, { lod: 0, name: 'cockpit floor' });
    k.cyl([-0.34, 0.44, 0.01], 0.11, 0.024, 'gun_black', { lod: 0, seg: 10, name: 'helm wheel' });
    k.box([-0.74, 0.28, 0.05], [0.06, 0.12, 0.16], 'gun_metal', { lod: 0, name: 'throttle box' });
    k.box([0, 0.27, -1.96], [1.34, 0.12, 0.04], deckMat, { lod: 0, name: 'splashwell' });
    k.limb([0.38, 0.48, 1.65], [0.05, 0.60, 2.16], 0.014, 'chrome', { lod: 0, seg: 6, name: 'bow rail' });
    k.limb([-0.38, 0.48, 1.65], [-0.05, 0.60, 2.16], 0.014, 'chrome', { lod: 0, seg: 6, name: 'bow rail' });
    k.limb([0.05, 0.60, 2.16], [-0.05, 0.60, 2.16], 0.014, 'chrome', { lod: 0, seg: 6, name: 'bow rail' });
    k.box([0, 0.43, 2.02], [0.12, 0.03, 0.04], 'chrome', { lod: 0, name: 'bow cleat' });

    if (dirty || wrecked) {
      drawWeathering(k, stn, 0.015, wrecked ? 'soot' : 'leaf_dark', seg, wrecked);
      k.box([0.16, -0.018, -0.35], [0.40, 0.015, 0.70], 'soil', { lod: 0, rotY: -10, name: 'deck dirt' });
    }
    if (wrecked) {
      k.limb([-0.72, 0.24, 0.55], [-0.86, 0.42, 0.85], 0.022, 'soot', { lod: 0, seg: 5, name: 'hull gash' });
      k.box([0.12, 0.24, 0.72], [0.55, 0.04, 0.26], 'soot', { lod: 0, rotY: -18, name: 'broken bench' });
    }
  }

  drawOutboardMotor(k, {
    pivot: [0, 0.36, -2.14],
    cowlingMat: motorMat,
    trimMat,
    legMat: (dirty || wrecked) ? 'rust' : 'metal_dark',
    propMat: (dirty || wrecked) ? 'metal_dark' : 'chrome',
    scale: 1.0,
    seg,
    wrecked,
  });

  k.point('seat_driver', [-0.34, 0.32, -0.22], [0, 0, 1]);
  k.point('seat_front', [0, 0.28, 0.72], [0, 0, 1]);
  k.point('seat_back', [0, 0.28, -1.70], [0, 0, 1]);
  k.point('bow_line', [0, 0.48, 2.26], [0, 0, 1]);
}

// =============================================================================
// 3. RIB (2.20 x 1.10 x 5.50 m) — Rigid inflatable patrol/rescue boat + A-frame + outboard
// =============================================================================
function rib(k, p, { dirty, wrecked, seg }) {
  const tubePick = k.pick(['plastic_orange', 'gun_metal', 'plastic_red', 'plastic_yellow', 'plastic_blue'], 'rib tube');
  const tubeMat = wrecked ? 'metal_dark' : (dirty ? 'olive' : tubePick);
  const hullMat = wrecked ? 'soot' : (dirty ? 'wall_b' : 'plastic_white');
  const deckMat = wrecked ? 'soot' : 'metal_dark';
  const trimMat = wrecked ? 'rust' : 'rubber';
  const archMat = wrecked ? 'rust' : 'chrome';
  const motorMat = wrecked ? 'soot' : 'gun_black';

  // Fiberglass deep-V hull core (LOD2: 5-pt keel = 16 tris, 6-pt hull = 20 tris)
  k.profile([0, 0, 0], [
    [-2.42, -0.22],
    [-0.95, -0.26],
    [1.30, -0.21],
    [2.48, 0.28],
    [-2.40, -0.02],
  ], 0.12, hullMat, { lod: 2, rotY: 90, name: 'rib v-keel' });

  k.poly(hullPlan([
    [-2.40, 0.62],
    [0.25, 0.65],
    [2.42, 0.04],
  ], 1, 0.03), -0.18, 0.24, hullMat, { lod: 2, name: 'rib hull core' });

  // Tapered V-transom (LOD2, 12 tris)
  drawVTransom(k, -2.38, 0.08, 0.56, 0.74, -0.06, 0.48, hullMat, 2, 'rib transom');

  // Unified 6-segment U-shaped inflatable sponson collar (LOD2 so LOD0/1/2 share identical smooth path!)
  // At LOD2: 6 segments * 8 tris = 48 tris + 2 cones * 8 tris = 16 tris -> 64 tris total!
  const collar = [
    [-0.84, 0.24, -2.18, 0.25],
    [-0.86, 0.24, -0.10, 0.25],
    [-0.64, 0.26, 1.50, 0.22],
    [0.0, 0.30, 2.54, 0.19],
    [0.64, 0.26, 1.50, 0.22],
    [0.86, 0.24, -0.10, 0.25],
    [0.84, 0.24, -2.18, 0.25],
  ];
  for (let i = 0; i < collar.length - 1; i++) {
    const a = collar[i], b = collar[i + 1];
    const dA = wrecked && i <= 2 ? 0.12 : a[3];
    const dB = wrecked && i <= 1 ? 0.12 : b[3];
    const yDropA = wrecked && i <= 2 ? -0.09 : 0;
    const yDropB = wrecked && i <= 1 ? -0.09 : 0;
    k.limb([a[0], a[1] + yDropA, a[2]], [b[0], b[1] + yDropB, b[2]], dA, tubeMat, {
      lod: 2,
      seg,
      rEnd: dB,
      caps: false,
      name: 'sponson tube',
    });
  }
  for (const sgn of [-1, 1]) {
    const d = wrecked && sgn === -1;
    k.limb([sgn * 0.84, d ? 0.15 : 0.24, -2.18], [sgn * 0.84, d ? 0.12 : 0.22, -2.48], d ? 0.12 : 0.25, tubeMat, {
      lod: 2,
      seg,
      rEnd: 0.035,
      caps: false,
      name: 'sponson cone',
    });
  }

  // Smooth spherical knuckle joints at collar bends (LOD1)
  if (k.lod <= 1) {
    for (let i = 0; i < collar.length; i++) {
      const [x, y, z, r] = collar[i];
      const d = wrecked && i <= 2;
      k.ball([x, y + (d ? -0.09 : 0), z], d ? r * 0.50 : r * 0.99, tubeMat, { lod: 1, detail: 0, name: 'sponson joint' });
    }
  }

  // Center helm console (LOD2, skip -y -> 10 tris)
  k.box([0, 0.06, 0.35], [0.68, 0.58, 0.56], hullMat, { lod: 2, skip: ['-y'], name: 'helm console' });

  // Rear A-frame radar/light arch (LOD2, height keeps ~1.10 m total!)
  const archTopY = wrecked ? 0.68 : 0.80;
  for (const sgn of [1, -1]) {
    k.limb([sgn * 0.72, 0.34, -2.02], [sgn * 0.52, archTopY, -2.16], 0.026, archMat, { lod: 2, seg: Math.min(seg, 6), caps: false, name: 'a-frame leg' });
  }
  k.limb([-0.52, archTopY, -2.16], [0.52, archTopY, -2.16], 0.026, archMat, { lod: 2, seg: Math.min(seg, 6), caps: false, name: 'a-frame bar' });

  if (k.lod <= 1) {
    if (!wrecked) {
      k.wedge([0, 0.64, 0.44], [0.62, 0.16, 0.30], 'glass_dark', { high: '-z', lod: 1, name: 'console windscreen' });
      k.limb([0.33, 0.62, 0.30], [0.33, 0.80, 0.32], 0.016, archMat, { lod: 1, seg: 6, name: 'console grab bar' });
      k.limb([-0.33, 0.62, 0.30], [-0.33, 0.80, 0.32], 0.016, archMat, { lod: 1, seg: 6, name: 'console grab bar' });
      k.limb([0.33, 0.80, 0.32], [-0.33, 0.80, 0.32], 0.016, archMat, { lod: 1, seg: 6, name: 'console grab bar' });
    }
    k.box([-0.18, 0.06, -0.38], [0.24, 0.44, 0.46], trimMat, { lod: 1, name: 'driver jockey seat' });
    k.box([0.18, 0.06, -0.38], [0.24, 0.44, 0.46], trimMat, { lod: 1, name: 'crew jockey seat' });
    k.box([0, 0.06, 0.90], [0.56, 0.34, 0.36], trimMat, { lod: 1, name: 'front seat' });
    k.box([0, 0.06, -1.78], [1.14, 0.34, 0.36], hullMat, { lod: 1, name: 'stern bench' });
    const lightSlot = wrecked ? 'metal_dark' : k.pick(['light_amber', 'light_blue', 'light_red'], 'rib beacon');
    k.cyl([0, archTopY + 0.015, -2.16], 0.045, 0.065, lightSlot, { lod: 1, seg: 8, name: 'beacon light' });
  }

  if (k.lod === 0) {
    k.box([0, 0.045, -0.15], [1.10, 0.025, 3.60], deckMat, { lod: 0, name: 'rib deck' });
    k.cyl([0.10, 0.56, 0.06], 0.13, 0.028, 'gun_black', { lod: 0, seg: 10, name: 'steering wheel' });
    k.box([-0.18, 0.64, 0.16], [0.12, 0.05, 0.10], 'screen_on', { lod: 0, name: 'plotter screen' });
    k.box([-0.24, 0.58, 0.06], [0.06, 0.10, 0.12], 'gun_metal', { lod: 0, name: 'throttle' });
    for (let i = 0; i < collar.length - 1; i++) {
      const a = collar[i], b = collar[i + 1];
      const yA = a[1] + (wrecked && i <= 2 ? -0.09 : 0), yB = b[1] + (wrecked && i <= 1 ? -0.09 : 0);
      k.limb([a[0] * 1.03, yA, a[2]], [b[0] * 1.03, yB, b[2]], 0.028, trimMat, { lod: 0, seg: 5, caps: false, name: 'rub strake' });
      if (i === 1 || i === 4) {
        k.limb([a[0] * 0.92, yA + 0.24, a[2]], [b[0] * 0.92, yB + 0.24, b[2]], 0.012, 'rope', { lod: 0, seg: 5, name: 'lifeline' });
      }
    }
    k.box([0, 0.49, 2.48], [0.18, 0.03, 0.12], trimMat, { lod: 0, name: 'bow roller pad' });
    if (dirty || wrecked) drawWeathering(k, [[-2.18, 0.85], [-0.10, 0.88], [1.50, 0.65], [2.48, 0.05]], -0.02, wrecked ? 'soot' : 'leaf_dark', seg, wrecked);
  }

  drawOutboardMotor(k, {
    pivot: [0, 0.42, -2.44],
    cowlingMat: motorMat,
    trimMat: wrecked ? 'rust' : tubeMat,
    legMat: (dirty || wrecked) ? 'rust' : 'gun_metal',
    propMat: (dirty || wrecked) ? 'metal_dark' : 'chrome',
    scale: 1.25,
    seg,
    wrecked,
  });

  k.point('seat_driver', [-0.18, 0.50, -0.38], [0, 0, 1]);
  k.point('seat_front', [0, 0.40, 0.90], [0, 0, 1]);
  k.point('seat_back', [0, 0.40, -1.78], [0, 0, 1]);
  k.point('bow_line', [0, 0.36, 2.74], [0, 0, 1]);
}

// =============================================================================
// 4. CANOE (0.85 x 0.40 x 4.80 m) — Sleek double-ended expedition canoe + paddle
// =============================================================================
function canoe(k, p, { dirty, wrecked, seg }) {
  const hullPick = k.pick(['plastic_red', 'plastic_green', 'car_6', 'car_5', 'wood_stock', 'plastic_orange'], 'canoe hull');
  const hullMat = wrecked ? 'wood' : (dirty ? 'olive' : hullPick);
  const trimMat = wrecked ? 'soot' : 'wood_light';
  const gunwaleMat = wrecked ? 'soot' : 'wood_stock';

  // Stations [z, halfBeam, sheerY] symmetric double-ended from stern (-2.40) to bow (+2.40)
  const stn = [
    [-2.40, 0.015, 0.26],
    [-1.70, 0.23, 0.21],
    [-0.90, 0.38, 0.18],
    [0.0, 0.425, 0.175],
    [0.90, 0.38, 0.18],
    [1.70, 0.23, 0.21],
    [2.40, 0.015, 0.26],
  ];

  // LOD2 (<= 160 tris): 6-pt keel + 8-pt spindle bilge + 3-seg/side smooth curved walls + yoke
  k.profile([0, 0, 0], [
    [-2.40, 0.26],
    [-1.40, -0.14],
    [1.40, -0.14],
    [2.40, 0.26],
    [2.28, 0.26],
    [-2.28, 0.26],
  ], 0.032, gunwaleMat, { lod: 2, rotY: 90, name: 'canoe keel' });

  k.poly(hullPlan([
    [-2.30, 0.02],
    [-0.90, 0.33],
    [0.90, 0.33],
    [2.30, 0.02],
  ], 1, 0.015), -0.13, 0.10, hullMat, { lod: 2, name: 'canoe bilge' });

  // 3-segment-per-side graceful canoe curvature
  for (const sgn of [1, -1]) {
    const midTop = wrecked && sgn === 1 ? 0.12 : 0.18;
    const endTop = wrecked && sgn === 1 ? 0.17 : 0.21;
    drawSideSeg(k, sgn, -2.38, 0.02, -0.85, 0.39, 0.028, -0.04, endTop, hullMat, 2, 'canoe stern wall');
    drawSideSeg(k, sgn, -0.85, 0.39, 0.85, 0.39, 0.028, -0.04, midTop, hullMat, 2, 'canoe mid wall');
    drawSideSeg(k, sgn, 0.85, 0.39, 2.38, 0.02, 0.028, -0.04, endTop, hullMat, 2, 'canoe bow wall');
  }

  k.box([0, 0.15, 0.0], [0.80, 0.024, 0.09], trimMat, { lod: 2, skip: ['-y'], name: 'carrying yoke' });

  drawGunwaleRails(k, stn, 0.0, 0.016, gunwaleMat, Math.min(seg, 8), 1, wrecked ? 1 : 0);

  if (k.lod <= 1) {
    k.poly([[0.12, 2.02], [-0.12, 2.02], [-0.018, 2.38], [0.018, 2.38]], 0.21, 0.022, gunwaleMat, { lod: 1, name: 'bow deck' });
    k.poly([[0.12, -2.02], [0.018, -2.38], [-0.018, -2.38], [-0.12, -2.02]], 0.21, 0.022, gunwaleMat, { lod: 1, name: 'stern deck' });
    k.box([0, 0.10, 1.15], [0.62, 0.024, 0.24], trimMat, { lod: 1, name: 'front seat' });
    k.box([0, 0.10, -1.25], [0.58, 0.024, 0.24], trimMat, { lod: 1, name: 'back seat' });
    k.box([0, 0.15, 0.62], [0.74, 0.02, 0.04], trimMat, { lod: 1, name: 'fwd thwart' });
  }

  if (k.lod === 0) {
    for (const rz of [-1.45, -0.95, -0.45, 0.45, 0.95, 1.45]) {
      const [hw, sy] = interpStation(stn, rz);
      k.limb([hw - 0.02, sy - 0.02, rz], [hw * 0.55, -0.03, rz], 0.01, gunwaleMat, { lod: 0, seg: 5, name: 'canoe rib' });
      k.limb([hw * 0.55, -0.03, rz], [-hw * 0.55, -0.03, rz], 0.01, gunwaleMat, { lod: 0, seg: 5, name: 'canoe rib' });
      k.limb([-hw * 0.55, -0.03, rz], [-hw + 0.02, sy - 0.02, rz], 0.01, gunwaleMat, { lod: 0, seg: 5, name: 'canoe rib' });
    }
    // Stowed spare paddle
    k.limb([0.14, 0.02, -0.85], [0.08, 0.05, 0.65], 0.014, trimMat, { lod: 0, seg: 6, name: 'paddle shaft' });
    k.limb([0.08, 0.05, 0.65], [0.16, 0.05, 0.65], 0.012, gunwaleMat, { lod: 0, seg: 6, name: 'paddle t-grip' });
    k.limb([0.0, 0.05, 0.65], [0.08, 0.05, 0.65], 0.012, gunwaleMat, { lod: 0, seg: 6, name: 'paddle t-grip' });
    if (!wrecked) {
      k.box([0.16, 0.005, -1.12], [0.14, 0.014, 0.50], trimMat, { lod: 0, rotY: 5, name: 'paddle blade' });
    }
    k.limb([0, 0.24, 2.26], [0, 0.24, 2.36], 0.01, 'rope', { lod: 0, seg: 5, name: 'bow toggle' });
    k.limb([0, 0.24, -2.26], [0, 0.24, -2.36], 0.01, 'rope', { lod: 0, seg: 5, name: 'stern toggle' });

    if (dirty || wrecked) drawWeathering(k, stn, 0.005, wrecked ? 'soot' : 'leaf_dark', seg, wrecked);
    if (wrecked) {
      k.limb([0.36, 0.08, -0.15], [0.44, 0.22, 0.25], 0.014, 'soot', { lod: 0, seg: 5, name: 'canoe split' });
    }
  }

  k.point('seat_driver', [0, 0.16, -0.12], [0, 0, 1]);
  k.point('seat_front', [0, 0.13, 1.15], [0, 0, 1]);
  k.point('seat_back', [0, 0.13, -1.25], [0, 0, 1]);
  k.point('bow_line', [0, 0.25, 2.40], [0, 0, 1]);
}

// =============================================================================
// 5. RAFT (1.80 x 0.65 x 3.40 m) — Inflatable survival raft + 3 thwarts + 2 hinged oars
// =============================================================================
function raft(k, p, { dirty, wrecked, seg }) {
  const tubePick = k.pick(['plastic_orange', 'plastic_yellow', 'olive'], 'raft tube');
  const dirtyMat = tubePick === 'olive' ? 'tan' : (tubePick === 'plastic_orange' ? 'rust' : 'olive');
  const tubeMat = wrecked ? (tubePick === 'olive' ? 'metal_dark' : 'rust') : (dirty ? dirtyMat : tubePick);
  const floorMat = wrecked ? 'soot' : (dirty ? 'metal_dark' : 'gun_metal');
  const strakeMat = wrecked ? 'soot' : 'rubber';
  const ropeMat = k.pick(['rope', 'tan'], 'raft rope');
  const metalMat = (dirty || wrecked) ? 'rust' : 'chrome';
  const bladeMat = wrecked ? 'metal_dark' : (tubePick === 'plastic_yellow' ? 'plastic_orange' : 'plastic_yellow');

  // 12-station rounded stadium/oval inflatable pontoon loop [x, y, z, r] (+X = port, +Z = bow)
  // Bow sheer rises to y = 0.34 (top 0.54 m); midship tube y = 0.14 (top 0.36 m, bottom -0.08 m).
  const baseRing = [
    [0.00, 0.34, 1.48, 0.20],   // 0: bow apex (sheer bump)
    [0.42, 0.26, 1.32, 0.21],   // 1: bow port shoulder
    [0.65, 0.16, 0.82, 0.22],   // 2: fwd port quarter
    [0.68, 0.14, 0.10, 0.22],   // 3: mid port
    [0.66, 0.15, -0.78, 0.22],  // 4: aft port quarter
    [0.42, 0.21, -1.31, 0.21],  // 5: stern port shoulder
    [0.00, 0.24, -1.46, 0.21],  // 6: stern apex
    [-0.42, 0.21, -1.31, 0.21], // 7: stern stbd shoulder
    [-0.66, 0.15, -0.78, 0.22], // 8: aft stbd quarter
    [-0.68, 0.14, 0.10, 0.22],  // 9: mid stbd
    [-0.65, 0.16, 0.82, 0.22],  // 10: fwd stbd quarter
    [-0.42, 0.26, 1.32, 0.21],  // 11: bow stbd shoulder
  ];

  // When wrecked, port (+X) side stations 1..5 droop and lose inflation pressure
  const ring = baseRing.map(([x, y, z, r], i) => {
    if (!wrecked || i < 1 || i > 5) return [x, y, z, r];
    if (i === 1 || i === 5) return [x * 0.94, y - 0.05, z, r * 0.78];
    if (i === 2 || i === 4) return [x * 0.85, y - 0.10, z, r * 0.56];
    return [x * 0.80, y - 0.12, z, r * 0.48];
  });

  // Continuous inflatable pontoon ring (LOD2: 12 * 8 = 96 tris)
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    k.limb([a[0], a[1], a[2]], [b[0], b[1], b[2]], a[3], tubeMat, {
      lod: 2,
      seg,
      rEnd: b[3],
      caps: false,
      name: 'raft pontoon',
    });
  }

  // Smooth spherical knuckle joints at pontoon bends (LOD1)
  if (k.lod <= 1) {
    for (let i = 0; i < ring.length; i++) {
      const [x, y, z, r] = ring[i];
      k.ball([x, y, z], r * 0.99, tubeMat, { lod: 1, detail: k.lod === 0 ? 1 : 0, name: 'pontoon joint' });
    }
  }

  // Self-bailing drop-stitch floor hull tucked cleanly inside the rockered pontoon ring (y = -0.09 to +0.04)
  k.poly(hullPlan([
    [-1.26, 0.22],
    [-0.70, 0.54],
    [0.70, 0.54],
    [1.26, 0.22],
  ], 1, 0.02), -0.09, 0.13, floorMat, { lod: 2, name: 'raft floor hull' });

  // 3 tubular inflatable cross thwarts (front & center at LOD2, aft at LOD1)
  // In wrecked state, front and center thwarts sit crooked and sagging on the deflated port side
  const fwdA = [-0.56, 0.16, 0.68];
  const fwdB = wrecked ? [0.42, 0.04, 0.84] : [0.56, 0.16, 0.68];
  k.limb(fwdA, fwdB, 0.10, tubeMat, { lod: 2, seg: Math.min(seg, 8), rEnd: wrecked ? 0.065 : 0.10, caps: false, name: 'front thwart' });

  const midA = [-0.58, 0.16, -0.05];
  const midB = wrecked ? [0.44, 0.05, -0.16] : [0.58, 0.16, -0.05];
  k.limb(midA, midB, 0.10, tubeMat, { lod: 2, seg: Math.min(seg, 8), rEnd: wrecked ? 0.07 : 0.10, caps: false, name: 'center thwart' });

  const aftA = [-0.55, 0.16, -0.78];
  const aftB = wrecked ? [0.42, 0.07, -0.74] : [0.55, 0.16, -0.78];
  k.limb(aftA, aftB, 0.10, tubeMat, { lod: 1, seg: Math.min(seg, 8), rEnd: wrecked ? 0.075 : 0.10, caps: false, name: 'aft thwart' });

  if (k.lod <= 1) {
    // Bow grab handle mounted atop the bow sheer bump
    const bowY = 0.535;
    k.limb([-0.14, bowY - 0.02, 1.48], [-0.12, bowY + 0.03, 1.54], 0.014, strakeMat, { lod: 1, seg: 6, name: 'bow handle' });
    k.limb([-0.12, bowY + 0.03, 1.54], [0.12, bowY + 0.03, 1.54], 0.016, strakeMat, { lod: 1, seg: 6, name: 'bow handle' });
    k.limb([0.12, bowY + 0.03, 1.54], [0.14, bowY - 0.02, 1.48], 0.014, strakeMat, { lod: 1, seg: 6, name: 'bow handle' });

    // Perimeter grab rope loops along outer port (1..5) and starboard (7..11) sponsons
    const drawGrabRope = (indices) => {
      for (let idx = 0; idx < indices.length - 1; idx++) {
        const a = ring[indices[idx]], b = ring[indices[idx + 1]];
        const sgn = a[0] >= 0 ? 1 : -1;
        const ax = a[0] + sgn * (a[3] + 0.015), ay = a[1] + a[3] * 0.55, az = a[2];
        const bx = b[0] + sgn * (b[3] + 0.015), by = b[1] + b[3] * 0.55, bz = b[2];
        const mx = (ax + bx) * 0.5 + sgn * 0.02, my = Math.min(ay, by) - 0.055, mz = (az + bz) * 0.5;
        k.limb([ax, ay, az], [mx, my, mz], 0.011, ropeMat, { lod: 1, seg: 5, caps: false, name: 'grab rope' });
        k.limb([mx, my, mz], [bx, by, bz], 0.011, ropeMat, { lod: 1, seg: 5, caps: false, name: 'grab rope' });
        k.ball([ax, ay, az], 0.022, strakeMat, { lod: 0, detail: 0, name: 'rope d-ring' });
      }
      const last = ring[indices[indices.length - 1]];
      const sgn = last[0] >= 0 ? 1 : -1;
      k.ball([last[0] + sgn * (last[3] + 0.015), last[1] + last[3] * 0.55, last[2]], 0.022, strakeMat, { lod: 0, detail: 0, name: 'rope d-ring' });
    };
    drawGrabRope([1, 2, 3, 4, 5]);
    drawGrabRope([7, 8, 9, 10, 11]);

    if (dirty || wrecked) {
      // Waterline algae/scum & floor grime visible at mid + near distance
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const lenA = Math.hypot(a[0], a[2]) || 1, lenB = Math.hypot(b[0], b[2]) || 1;
        const ax = a[0] + (a[0] / lenA) * (a[3] * 0.96), az = a[2] + (a[2] / lenA) * (a[3] * 0.96);
        const bx = b[0] + (b[0] / lenB) * (b[3] * 0.96), bz = b[2] + (b[2] / lenB) * (b[3] * 0.96);
        k.limb([ax, 0.01, az], [bx, 0.01, bz], wrecked ? 0.028 : 0.022, wrecked ? 'soot' : 'leaf_dark', { lod: 1, seg: 5, caps: false, name: 'waterline scum' });
      }
      k.box([0.08, 0.055, -0.32], [0.38, 0.018, 0.58], 'soil', { lod: 1, rotY: 12, name: 'floor grime' });
    }
    if (wrecked) {
      k.limb([0.52, 0.04, 0.55], [0.50, 0.03, -0.55], 0.038, 'soot', { lod: 1, seg: 6, name: 'tube tear grime' });
      k.box([0.48, 0.09, 0.10], [0.16, 0.022, 0.42], 'soot', { lod: 1, rotY: -8, name: 'deflated fold' });
    }
  }

  if (k.lod === 0) {
    // Non-skid inflated I-beam floor tubes (standing cleanly proud of y = 0.04 floor top)
    for (const fx of [-0.36, -0.18, 0.0, 0.18, 0.36]) {
      const zSpan = Math.abs(fx) > 0.25 ? 0.88 : 1.10;
      k.limb([fx, 0.044, -zSpan], [fx, 0.044, zSpan], 0.020, floorMat, { lod: 0, seg: 6, name: 'floor air beam' });
    }
    // Outer protective rubber rub strake around pontoon equator
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const lenA = Math.hypot(a[0], a[2]) || 1, lenB = Math.hypot(b[0], b[2]) || 1;
      const ax = a[0] + (a[0] / lenA) * a[3], az = a[2] + (a[2] / lenA) * a[3];
      const bx = b[0] + (b[0] / lenB) * b[3], bz = b[2] + (b[2] / lenB) * b[3];
      k.limb([ax, a[1], az], [bx, b[1], bz], 0.024, strakeMat, { lod: 0, seg: 5, caps: false, name: 'rub strake' });
    }
    // Bow towing D-ring patch & metal D-ring
    k.box([0, 0.31, 1.675], [0.10, 0.10, 0.03], strakeMat, { lod: 0, name: 'bow patch' });
    k.limb([0, 0.34, 1.685], [0, 0.34, 1.725], 0.012, metalMat, { lod: 0, seg: 6, name: 'bow d-ring' });
    // Inflation valves on inner sponson wall
    for (const vz of [0.85, -0.85]) {
      k.cyl([-0.46, 0.20, vz], 0.024, 0.022, 'plastic_black', { lod: 0, seg: 8, name: 'air valve' });
    }
  }

  // Rowlocks + Hinged Oars (`oar_l` on +X port, `oar_r` on -X starboard)
  // Pivot sits above tube crown (y = 0.41 vs tube top 0.36) so 0 -> 60° outward swing clears cleanly
  for (const [jName, sgn, axis] of [['oar_l', 1, [0, -1, 0]], ['oar_r', -1, [0, 1, 0]]]) {
    const portWrecked = wrecked && sgn === 1;
    const baseTubeY = portWrecked ? 0.02 + 0.22 * 0.48 : 0.36;
    const baseTubeX = portWrecked ? 0.544 : 0.68;
    const piv = [sgn * (baseTubeX + 0.02), baseTubeY + 0.05, 0.10];

    // Rubber rowlock base pad + metal/plastic pin & U-fork
    k.box([sgn * baseTubeX, baseTubeY - 0.01, 0.10], [0.11, 0.028, 0.16], strakeMat, { lod: 1, name: 'rowlock pad' });
    k.cyl([piv[0], baseTubeY + 0.01, piv[2]], 0.016, 0.042, metalMat, { lod: 1, seg: 8, name: 'rowlock pin' });
    k.limb([piv[0], piv[1] - 0.005, piv[2] - 0.022], [piv[0], piv[1] + 0.028, piv[2] - 0.022], 0.008, metalMat, { lod: 0, seg: 5, name: 'rowlock horn' });
    k.limb([piv[0], piv[1] - 0.005, piv[2] + 0.022], [piv[0], piv[1] + 0.028, piv[2] + 0.022], 0.008, metalMat, { lod: 0, seg: 5, name: 'rowlock horn' });

    const restAngle = portWrecked ? 18 : 0;
    k.joint(jName, { pivot: piv, axis, kind: 'hinge', min: -5, max: 60, rest: restAngle }, () => {
      const inPt = [sgn * 0.26, piv[1] + 0.04, 0.28];
      const outPt = [sgn * 0.94, piv[1] - 0.11, -0.88];
      const stubEnd = [sgn * (baseTubeX + 0.12), piv[1] - 0.02, -0.02];
      const shaftMat = portWrecked ? 'metal_dark' : 'chrome';

      k.limb(inPt, portWrecked ? stubEnd : outPt, 0.018, shaftMat, { lod: 2, seg: Math.min(seg, 8), caps: false, name: 'oar shaft' });
      k.limb([sgn * 0.15, piv[1] + 0.05, 0.33], inPt, 0.021, 'rubber', { lod: 0, seg: 6, name: 'oar grip' });
      k.limb([sgn * (baseTubeX - 0.03), piv[1] + 0.006, 0.13], [sgn * (baseTubeX + 0.05), piv[1] - 0.008, 0.04], 0.025, 'plastic_black', { lod: 0, seg: 6, name: 'oar sleeve' });
      if (!portWrecked) {
        k.limb([sgn * 0.87, piv[1] - 0.07, -0.60], outPt, 0.020, bladeMat, { lod: 1, seg: 6, rEnd: 0.058, name: 'oar blade' });
      }
      k.point(jName, inPt, [0, 0, 1]);
    });
  }

  k.point('seat_driver', [0, 0.26, -0.05], [0, 0, 1]);
  k.point('seat_front', [0, 0.26, 0.68], [0, 0, 1]);
  k.point('seat_back', [0, 0.26, -0.78], [0, 0, 1]);
  k.point('bow_line', [0, 0.34, 1.72], [0, 0, 1]);
}
