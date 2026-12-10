// Ground fixture family (kit v2, docs/item-models.md): camp — dome tent, campfire, tarp, fire barrel.
// Frame: ground fixture — origin = footprint centre on ground (y = 0), front faces +Z, +X = right seen from front.
export const meta = {
  id: 'camp',
  kit: 2,
  group: 'fixture',
  title: 'Tent, campfire, tarp, fire barrel',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['dome_tent', 'campfire', 'tarp', 'fire_barrel'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'dome_tent', state: 'new', seed: 1 },
  anchors: ['front'],
  samples: [
    { name: 'dome tent (new)', variant: 'dome_tent', state: 'new', seed: 1 },
    { name: 'campfire (new)', variant: 'campfire', state: 'new', seed: 2 },
    { name: 'tarp (new)', variant: 'tarp', state: 'new', seed: 3 },
    { name: 'fire barrel (worn)', variant: 'fire_barrel', state: 'worn', seed: 4 },
    { name: 'dome tent (worn)', variant: 'dome_tent', state: 'worn', seed: 5 },
    { name: 'fire barrel (new)', variant: 'fire_barrel', state: 'new', seed: 6 },
    { name: 'campfire (worn)', variant: 'campfire', state: 'worn', seed: 7 },
    { name: 'tarp (worn)', variant: 'tarp', state: 'worn', seed: 8 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod];
  const st = p.state || 'new';
  const worn = st === 'worn';

  // Seeded choices made identically across all LODs and variants
  const flyMat = k.pick(['olive', 'tan', 'canvas', 'fabric'], 'fly_colour');
  const poleMat = k.pick(['gun_black', 'plastic_yellow', 'plastic_orange', 'metal_dark'], 'pole_colour');
  const pegMat = k.pick(['plastic_yellow', 'plastic_orange', 'metal'], 'peg_colour');
  const drumMat = k.pick(['metal_dark', 'gun_metal', 'olive', 'car_2', 'car_6', 'car_1'], 'drum_colour');
  const woodMat = k.pick(['wood', 'wood_stock', 'trunk'], 'log_wood');
  const stoneMats = ['concrete', 'sidewalk', 'metal_dark', 'soil'];

  const ctx = { seg, worn, flyMat, poleMat, pegMat, drumMat, woodMat, stoneMats };
  const builders = {
    dome_tent: buildDomeTent,
    campfire: buildCampfire,
    tarp: buildTarp,
    fire_barrel: buildFireBarrel,
  };
  builders[p.variant]?.(k, p, ctx);
}

// Helper: angled ground stake + head ring (all dims >= 9 mm)
function groundStake(k, x, z, dx, dz, mat, lod = 1) {
  const s = [6, 4, 4][k.lod];
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len, uz = dz / len;
  k.limb([x - ux * 0.03, 0.005, z - uz * 0.03], [x + ux * 0.038, 0.09, z + uz * 0.038], 0.009, mat, { lod, seg: s });
  k.ball([x + ux * 0.038, 0.092, z + uz * 0.038], 0.013, 'rubber', { lod: 0, detail: 0 });
}

// ============================================================================
// 1. DOME TENT (2.1 x 1.3 x 2.1 m) — crossed-pole igloo tent, hinged arch flap
// ============================================================================
function buildDomeTent(k, _p, { seg, worn, flyMat, poleMat, pegMat }) {
  const sPole = [8, 5, 4][k.lod];
  const ropeMat = worn ? 'soil' : 'rope';

  // Standing anchor in front of the door (+Z)
  k.point('front', [0, 0, 1.5], [0, 0, -1]);

  // Dome canopy profile (corner half-width t at each height y):
  //   y = 0.00..0.10 : bathtub base (1.84 x 1.84)
  //   y = 0.10..0.74 : Tier 1 (1.82 -> 1.48) — single planar slope for door & flap
  //   y = 0.74..1.12 : Tier 2 (1.48 -> 0.88)
  //   y = 1.12..1.29 : Tier 3 (0.88 -> 0.18)
  // Total LOD2 = 12 * 4 = 48 tris (closed solids).
  k.box([0, 0, 0], [1.84, 0.1, 1.84], 'rubber', { lod: 2 });
  k.frustum([0, 0.1, 0], [1.82, 0.64, 1.82], [1.48, 1.48], 'fabric', { lod: 2 });
  k.frustum([0, 0.74, 0], [1.48, 0.38, 1.48], [0.88, 0.88], 'fabric', { lod: 2 });
  k.frustum([0, 1.12, 0], [0.88, 0.17, 0.88], [0.18, 0.18], 'fabric', { lod: 2 });

  // Rainfly cap over upper dome (stands 16-24 mm proud of Tiers 2 & 3)
  const flyLower = worn ? 'canvas' : flyMat;
  k.frustum([0, 0.74, 0], [1.53, 0.38, 1.53], [0.92, 0.92], flyLower, { lod: 1 });
  k.frustum([0, 1.12, 0], [0.92, 0.18, 0.92], [0.22, 0.22], flyMat, { lod: 1 });

  if (worn) {
    // Mud splash bands along bathtub floor & contrasting canvas repair patches on flanks
    k.box([0, 0.01, 0], [1.865, 0.056, 1.54], 'soil', { lod: 1, skip: ['-y', '+y'] });
    k.box([0, 0.01, 0], [1.54, 0.068, 1.865], 'soil', { lod: 1, skip: ['-y', '+y'] });
    k.profile([0.1, 0, 0], [[0.85, 0.22], [0.88, 0.22], [0.80, 0.54], [0.77, 0.54]], 0.42, 'canvas', { lod: 1 });
    k.profile([-0.15, 0, 0], [[-0.88, 0.2], [-0.85, 0.2], [-0.77, 0.52], [-0.80, 0.52]], 0.44, 'canvas', { lod: 1 });
  }

  // Crossed diagonal fiberglass pole arcs hugging the exact dome & rainfly corner seams
  const seamPts = [
    [0.924, 0.08],
    [0.838, 0.42],
    [0.777, 0.74],
    [0.472, 1.12],
    [0.122, 1.295],
    [0.0, 1.305],
  ];
  const fullArch = [
    ...seamPts.map(([t, y]) => [-t, y]),
    ...seamPts.slice(0, -1).reverse().map(([t, y]) => [t, y]),
  ];
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < fullArch.length - 1; i++) {
      const [t0, y0] = fullArch[i];
      const [t1, y1] = fullArch[i + 1];
      k.limb([t0, y0, sgn * t0], [t1, y1, sgn * t1], 0.009, poleMat, {
        lod: 1,
        seg: sPole,
        caps: i === 0 || i === fullArch.length - 2,
      });
    }
  }
  // Top pole hub cap (cleanly seats the crossing apex)
  k.cyl([0, 1.29, 0], 0.055, 0.028, 'rubber', { lod: 0, rTop: 0.036, seg: Math.min(seg, 8) });

  // Corner webbing loops, guy lines out to stakes at ±1.06 (clean 2.18 m footprint inside 2.1 ±25%)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      k.box([sx * 0.93, 0.02, sz * 0.93], [0.05, 0.045, 0.05], 'rubber', { lod: 0 });
      k.limb([sx * 0.75, 0.72, sz * 0.75], [sx * 0.80, 0.75, sz * 0.80], 0.007, 'rubber', { lod: 0, seg: 4 });
      k.limb([sx * 0.81, 0.54, sz * 0.81], [sx * 1.07, 0.07, sz * 1.07], 0.0055, ropeMat, { lod: 1, seg: 4, caps: false });
      groundStake(k, sx * 1.07, sz * 1.07, sx, sz, pegMat, 1);
    }
  }

  // Rear (-Z) hooded vent cowl
  k.wedge([0, 0.74, -0.78], [0.52, 0.14, 0.22], flyMat, { high: '+z', lod: 1 });
  k.box([0, 0.728, -0.79], [0.4, 0.024, 0.12], 'gun_black', { lod: 0 });

  // Front (+Z) Tier-1 wall plane formula: zWall(y) = 0.91 - (y - 0.10) * 0.265625
  const slope = 0.17 / 0.64;
  const tiltTheta = Math.atan(slope);
  const tiltDeg = (tiltTheta * 180) / Math.PI;
  const cosTilt = Math.cos(tiltTheta);
  const zWall = (y) => 0.91 - (y - 0.1) * slope;
  const doorPts = [
    [-0.41, 0.12], [-0.41, 0.44], [-0.37, 0.53], [-0.31, 0.61], [-0.23, 0.68], [-0.13, 0.72],
    [0, 0.735], [0.13, 0.72], [0.23, 0.68], [0.31, 0.61], [0.37, 0.53], [0.41, 0.44], [0.41, 0.12],
  ];
  const doorPtsSloped = doorPts.map(([x, y]) => [x, y / cosTilt]);
  const zWallZero = 0.91 + 0.1 * slope;

  // Dark arched interior doorway backing (single sloped convex plane, stands proud of Tier-1 wall)
  k.profile([0, 0, zWallZero + 0.002], doorPtsSloped, 0.016, 'gun_black', { lod: 1, rotX: -tiltDeg });

  // Arched zipper border along perimeter of doorway (lod: 0)
  for (let i = 0; i < doorPts.length - 1; i++) {
    const [x0, y0] = doorPts[i], [x1, y1] = doorPts[i + 1];
    k.limb([x0, y0, zWall(y0) + 0.012], [x1, y1, zWall(y1) + 0.012], 0.011, 'rubber', { lod: 0, seg: 6 });
  }

  // Hinged arched entry flap (single clean sloped plane swinging outward around slanted -X edge)
  k.joint('flap', { pivot: [-0.41, 0.12, zWall(0.12) + 0.028], axis: [0, -0.64, 0.17], kind: 'hinge', min: 0, max: 115, rest: 0 }, () => {
    k.profile([0, 0, zWallZero + 0.028], doorPtsSloped, 0.016, 'fabric', { lod: 1, rotX: -tiltDeg });
    // Zipper pull tab & tie-back toggle on the flap
    k.limb([0.33, 0.22, zWall(0.22) + 0.04], [0.33, 0.36, zWall(0.36) + 0.04], 0.009, 'plastic_yellow', { lod: 0, seg: 4 });
    k.box([-0.37, 0.4, zWall(0.4) + 0.036], [0.03, 0.045, 0.024], 'rubber', { lod: 0 });
  });
}

// ============================================================================
// 2. CAMPFIRE (0.9 x 0.4 x 0.9 m) — faceted stone ring, ash bed, crossed logs
// ============================================================================
function buildCampfire(k, _p, { seg, worn, woodMat, stoneMats }) {
  const sLog = [8, 5, 4][k.lod];

  k.point('front', [0, 0, 0.9], [0, 0, -1]);
  k.point('flame', [0, 0.21, 0], [0, 1, 0]);

  // LOD2 anchor stones: 3 wide river stones around ring (3 * 12 = 36 tris with closed bottom)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const r = 0.36;
    const mat = worn && i % 2 === 0 ? 'soot' : stoneMats[i % stoneMats.length];
    k.frustum([Math.cos(a) * r, 0, Math.sin(a) * r], [0.18, 0.1, 0.15], [0.09, 0.08], mat, {
      lod: 2,
      rotY: Math.round((a * 180) / Math.PI),
    });
  }

  // LOD2 crossed primary split logs (16 tris -> 52 tris total at LOD2 <= 60)
  const logMainMat = worn ? 'soot' : woodMat;
  k.limb([-0.24, 0.045, -0.18], [0.14, 0.35, 0.12], 0.04, logMainMat, { lod: 2, seg: sLog, caps: k.lod === 0 });
  k.limb([0.24, 0.045, -0.17], [-0.13, 0.36, 0.13], 0.038, logMainMat, { lod: 2, seg: sLog, caps: k.lod === 0 });

  // Cohesive 12-stone faceted river boulder ring (LOD1/0)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (i % 2 ? 0.05 : -0.04);
    const r = 0.36 + (i % 3 === 0 ? 0.012 : -0.008);
    const sx = 0.098 + (i % 2) * 0.015;
    const sy = 0.072 + (i % 3) * 0.011;
    const sz = 0.092 + ((i + 1) % 2) * 0.016;
    const mat = worn && i % 2 === 1 ? 'soot' : stoneMats[(i + 1) % stoneMats.length];
    k.ball([Math.cos(a) * r, sy * 0.72, Math.sin(a) * r], 1.0, mat, {
      lod: i % 2 === 0 ? 1 : 0,
      detail: 0,
      flat: true,
      squash: [sx, sy, sz],
    });
  }

  // Ash & charcoal pit mound + charred ember nuggets
  k.cyl([0, 0, 0], 0.285, 0.034, worn ? 'soot' : 'concrete', { rTop: 0.22, seg: Math.max(6, seg), lod: 1 });
  k.cyl([0, 0.034, 0], 0.17, 0.024, 'soot', { rTop: 0.115, seg: Math.max(6, seg - 2), lod: 1 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    k.ball([Math.cos(a) * 0.105, 0.046, Math.sin(a) * 0.105], 0.03, worn ? 'soot' : (i % 2 ? 'trunk_dk' : 'rust'), {
      lod: 0,
      detail: 0,
      flat: true,
      squash: [1.3, 0.65, 0.9],
    });
  }

  // Secondary split teepee logs
  const secMat = worn ? 'trunk_dk' : woodMat;
  k.limb([-0.14, 0.045, 0.23], [0.1, 0.34, -0.1], 0.036, secMat, { lod: 1, seg: sLog, caps: k.lod === 0 });
  k.limb([0.16, 0.045, 0.22], [-0.08, 0.35, -0.11], 0.034, secMat, { lod: 1, seg: sLog, caps: k.lod === 0 });
  k.limb([-0.26, 0.04, 0.04], [0.22, 0.06, -0.02], 0.032, worn ? 'soot' : 'wood_light', { lod: 1, seg: sLog, caps: k.lod === 0 });

  // Fine kindling sticks at LOD0
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    k.limb([Math.cos(a) * 0.19, 0.045, Math.sin(a) * 0.19], [-Math.cos(a) * 0.05, 0.385, -Math.sin(a) * 0.05], 0.015, worn ? 'soot' : 'wood_light', {
      lod: 0,
      seg: 5,
    });
  }
}

// ============================================================================
// 3. TARP (3.0 x 1.8 x 3.0 m) — pitched A-frame tarp, poles, guy lines, pegs
// ============================================================================
function buildTarp(k, _p, { seg, worn, pegMat }) {
  const sPole = [10, 6, 4][k.lod];
  const sCord = [6, 4, 4][k.lod];
  const ropeMat = worn ? 'soil' : 'rope';

  k.point('front', [0, 0, 1.9], [0, 0, -1]);

  // LOD2: two solid taut fabric wings (12 + 12 = 24 tris), ridge pole (8), two uprights (16) -> 48 tris
  const wingL = [[-0.002, 1.768], [-1.14, 0.65], [-1.155, 0.666], [-0.017, 1.784]];
  const wingR = [[0.002, 1.768], [0.017, 1.784], [1.155, 0.666], [1.14, 0.65]];
  k.profile([0, 0, 0], wingL, 2.6, 'fabric', { lod: 2 });
  k.profile([0, 0, 0], wingR, 2.6, 'fabric', { lod: 2 });

  // Ridge pole under ridge + solid proud fabric ridge seam cap over top
  k.limb([0, 1.756, -1.31], [0, 1.756, 1.31], 0.016, worn ? 'rust' : 'metal_dark', { lod: 2, seg: sCord, caps: false });
  k.box([0, 1.78, 0], [0.05, 0.018, 2.62], 'fabric', { lod: 1 });

  // Two telescoping upright poles
  for (const sz of [-1, 1]) {
    const pz = sz * 1.28;
    k.limb([0, 0, pz], [0, 1.8, pz], 0.017, 'metal', { lod: 2, seg: sPole, caps: false });
    k.limb([0, 0, pz], [0, 0.95, pz], 0.022, worn ? 'rust' : 'metal_dark', { lod: 1, seg: sPole });
    k.cyl([0, 0.94, pz], 0.028, 0.04, 'rubber', { lod: 0, seg: Math.min(seg, 8) });
    k.cyl([0, 0, pz], 0.038, 0.024, 'rubber', { lod: 0, seg: Math.min(seg, 8) });
    k.cyl([0, 1.792, pz], 0.024, 0.028, worn ? 'rust' : 'brass', { lod: 0, rTop: 0.012, seg: Math.min(seg, 8) });
  }

  // Worn state: solid canvas repair patches + muddy eave trim strips
  if (worn) {
    k.profile([0, 0, 0.35], [[0.42, 1.38], [0.436, 1.396], [0.816, 1.024], [0.8, 1.008]], 0.54, 'canvas', { lod: 1 });
    k.profile([0, 0, -0.4], [[-0.8, 1.008], [-0.816, 1.024], [-0.436, 1.396], [-0.42, 1.38]], 0.48, 'canvas', { lod: 1 });
    k.profile([0, 0, 0], [[-1.14, 0.65], [-1.162, 0.672], [-1.042, 0.79], [-1.02, 0.768]], 2.6, 'soil', { lod: 1 });
    k.profile([0, 0, 0], [[1.02, 0.768], [1.042, 0.79], [1.162, 0.672], [1.14, 0.65]], 2.6, 'soil', { lod: 1 });
  }

  // 6 angled eave guy cords (>= 10 mm thick) + grommet tabs + ground pegs reaching 3.0 x 3.0 footprint
  for (const sx of [-1, 1]) {
    for (const gz of [-1.25, 0, 1.25]) {
      const sz = gz === 0 ? 0 : Math.sign(gz);
      const ex = sx * 1.14, ey = 0.66;
      const px = sx * 1.48, pz = gz + sz * 0.18;
      k.box([ex - sx * 0.015, ey, gz], [0.055, 0.028, 0.06], 'rubber', { lod: 0 });
      k.limb([ex, ey, gz], [px, 0.072, pz], 0.0055, ropeMat, { lod: 1, seg: sCord, caps: false });
      groundStake(k, px, pz, sx, sz * 0.4, pegMat, 1);
    }
  }
  // 2 ridge guy lines from pole tops to front/back stakes
  for (const sz of [-1, 1]) {
    const pz = sz * 1.66;
    k.limb([0, 1.79, sz * 1.29], [0, 0.072, pz], 0.0055, ropeMat, { lod: 1, seg: sCord, caps: false });
    groundStake(k, 0, pz, 0, sz, pegMat, 1);
  }
}

// ============================================================================
// 4. FIRE BARREL (0.58 x 0.9 x 0.58 m) — 55-gal open-top burn drum, vents, wood
// ============================================================================
function buildFireBarrel(k, _p, { worn, drumMat, woodMat }) {
  const sCyl = [16, 12, 6][k.lod];
  const sLog = [8, 5, 4][k.lod];
  const bodyMat = worn ? 'rust' : drumMat;
  const upperMat = worn ? 'soot' : drumMat;

  k.point('front', [0, 0, 0.9], [0, 0, -1]);
  k.point('flame', [0, 0.86, 0], [0, 1, 0]);

  // LOD2 lower drum body (0..0.68 m, 16 tris at seg=6) + upper open-top hollow section (0.68..0.88 m, 24 tris) + 2 protruding logs (16 tris) -> 56 tris <= 60
  k.cyl([0, 0, 0], 0.28, 0.68, bodyMat, { lod: 2, seg: sCyl });
  k.cyl([0, 0.68, 0], 0.28, 0.2, upperMat, { lod: 2, seg: sCyl, caps: false, inner: true });
  const mainLogMat = worn ? 'soot' : woodMat;
  k.limb([-0.1, 0.64, -0.08], [0.14, 0.89, 0.11], 0.036, mainLogMat, { lod: 2, seg: sLog, caps: k.lod === 0 });
  k.limb([0.12, 0.65, -0.07], [-0.11, 0.88, 0.1], 0.034, mainLogMat, { lod: 2, seg: sLog, caps: k.lod === 0 });

  // Two proud rolling ribs + bottom chime + top rolled rim
  k.cyl([0, 0.3, 0], 0.294, 0.028, worn ? 'rust' : 'metal', { lod: 1, seg: sCyl });
  k.cyl([0, 0.66, 0], 0.294, 0.03, worn ? 'soot' : 'metal', { lod: 1, seg: sCyl });
  k.cyl([0, 0, 0], 0.29, 0.024, worn ? 'soot' : 'metal_dark', { lod: 0, seg: sCyl });
  k.torus([0, 0.88, 0], 0.28, 0.011, worn ? 'soot' : 'metal', { axis: 'y', lod: 0, seg: sCyl, tubeSeg: 5 });

  // Cut bottom air vent slots with recessed dark throat, louver hood & scorched plumes when worn
  const vents = 6;
  for (let i = 0; i < vents; i++) {
    const a = (i / vents) * Math.PI * 2 + 0.26;
    const vx = Math.sin(a) * 0.28, vz = Math.cos(a) * 0.28;
    const rot = Math.round((a * 180) / Math.PI);
    k.box([vx, 0.075, vz], [0.08, 0.085, 0.022], 'soot', { lod: 1, rotY: rot });
    k.box([Math.sin(a) * 0.288, 0.16, Math.cos(a) * 0.288], [0.092, 0.016, 0.024], worn ? 'rust' : 'metal_dark', { lod: 0, rotY: rot });
    if (worn) {
      k.box([Math.sin(a) * 0.282, 0.178, Math.cos(a) * 0.282], [0.068, 0.115, 0.016], 'soot', { lod: 1, rotY: rot });
    }
  }

  // Interior ash bed & scrap firewood inside the open top
  k.cyl([0, 0.675, 0], 0.258, 0.032, worn ? 'soot' : 'concrete', { rTop: 0.245, seg: Math.max(8, sCyl - 4), lod: 1 });
  k.limb([-0.15, 0.69, 0.09], [0.16, 0.78, -0.06], 0.028, worn ? 'trunk_dk' : 'wood_light', { lod: 1, seg: sLog, caps: k.lod === 0 });
  k.limb([0.04, 0.69, 0.16], [-0.07, 0.85, -0.13], 0.026, worn ? 'soot' : woodMat, { lod: 0, seg: sLog });
  k.limb([-0.03, 0.69, -0.16], [0.06, 0.83, 0.14], 0.022, worn ? 'soot' : 'wood_light', { lod: 0, seg: sLog });
}
