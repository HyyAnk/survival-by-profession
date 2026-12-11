// Post-apocalypse stylized remains (D3, docs/world-disaster.md):
// clean cartoon slumped figures (Day 1–12) and clean white-grey cartoon skeletons in torn clothing (Day 10–60+).
// STRICT CHANNEL CONTENT RULE: ZERO blood, ZERO gore, ZERO wounds — palette slots only.

export const meta = {
  id: 'apocalypse_remains',
  kit: 1,
  group: 'prop',
  title: 'Post-apocalypse stylized remains and clean skeletons (no gore)',
  status: 'approved',
  author: 'antigravity',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['skeleton_clean', 'corpse_slump'],
  poses: ['prone', 'wall_sit', 'crawl_reach', 'barricade_fall', 'car_door'],
  footprint: [2.8, 2.8],
  params: {
    piece: { any: 'pieces' },
    pose: { any: 'poses' },
    variant: { list: ['auto', 'a', 'b', 'c', 'd'] },
  },
  defaults: { piece: 'skeleton_clean', pose: 'prone', variant: 'auto', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'skeleton prone', piece: 'skeleton_clean', pose: 'prone', variant: 'auto', seed: 15 },
    { name: 'skeleton wall sit', piece: 'skeleton_clean', pose: 'wall_sit', variant: 'b', seed: 16 },
    { name: 'skeleton crawl reach', piece: 'skeleton_clean', pose: 'crawl_reach', variant: 'c', seed: 5 },
    { name: 'skeleton barricade fall', piece: 'skeleton_clean', pose: 'barricade_fall', variant: 'd', seed: 7 },
    { name: 'corpse prone supine', piece: 'corpse_slump', pose: 'prone', variant: 'c', seed: 2 },
    { name: 'corpse wall sit', piece: 'corpse_slump', pose: 'wall_sit', variant: 'd', seed: 4 },
    { name: 'corpse car door', piece: 'corpse_slump', pose: 'car_door', variant: 'a', seed: 6 },
    { name: 'corpse crawl reach', piece: 'corpse_slump', pose: 'crawl_reach', variant: 'a', seed: 9 },
  ],
};

const O = { solid: false };

// ---- 3-D vector & local-frame helpers (pure deterministic math) ----
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

function rotVec(v, ry = 0, rx = 0, rz = 0) {
  let [x, y, z] = v;
  if (rx) { const a = (rx * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (rz) { const a = (rz * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); [x, y] = [x * c - y * s, x * s + y * c]; }
  if (ry) { const a = (ry * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); [x, z] = [x * c + z * s, -x * s + z * c]; }
  return [x, y, z];
}

function makeBasis(ry, rx, rz) {
  return {
    right: rotVec([1, 0, 0], ry, rx, rz),
    up: rotVec([0, 1, 0], ry, rx, rz),
    fwd: rotVec([0, 0, 1], ry, rx, rz),
  };
}

function toWorld(origin, basis, lx, ly, lz) {
  return [
    origin[0] + basis.right[0] * lx + basis.up[0] * ly + basis.fwd[0] * lz,
    origin[1] + basis.right[1] * lx + basis.up[1] * ly + basis.fwd[1] * lz,
    origin[2] + basis.right[2] * lx + basis.up[2] * ly + basis.fwd[2] * lz,
  ];
}

function torsoBasisFromSpine(pelvis, chest, hintRight) {
  const up = norm3(sub3(chest, pelvis));
  let fwd = norm3(cross3(hintRight, up));
  if (Math.hypot(...fwd) < 0.1) fwd = [0, 0, 1];
  const right = norm3(cross3(up, fwd));
  return { right, up, fwd };
}

function rotateLandmarks(L, yaw) {
  if (!yaw) return L;
  const r = (v) => rotVec(v, yaw, 0, 0);
  const out = {
    ...L,
    pelvis: r(L.pelvis),
    spineMid: r(L.spineMid),
    chest: r(L.chest),
    neckBase: r(L.neckBase),
    headC: r(L.headC),
    headAng: [L.headAng[0] + yaw, L.headAng[1], L.headAng[2]],
    tb: { right: r(L.tb.right), up: r(L.tb.up), fwd: r(L.tb.fwd) },
    lHip: r(L.lHip), rHip: r(L.rHip),
    lKnee: r(L.lKnee), rKnee: r(L.rKnee),
    lAnkle: r(L.lAnkle), rAnkle: r(L.rAnkle),
    lToe: r(L.lToe), rToe: r(L.rToe),
    lSh: r(L.lSh), rSh: r(L.rSh),
    lElb: r(L.lElb), rElb: r(L.rElb),
    lWri: r(L.lWri), rWri: r(L.rWri),
    lHandEnd: r(L.lHandEnd), rHandEnd: r(L.rHandEnd),
    propAt: r(L.propAt),
    propYaw: (L.propYaw || 0) + yaw,
    hatOffAt: r(L.hatOffAt),
    hatOffYaw: (L.hatOffYaw || 0) + yaw,
    packAt: r(L.packAt),
    packYaw: (L.packYaw || 0) + yaw,
  };
  if (L.support) {
    out.support = { ...L.support, at: r(L.support.at), yaw: (L.support.yaw || 0) + yaw };
  }
  if (L.strayBoot) {
    out.strayBoot = [r(L.strayBoot[0]), r(L.strayBoot[1])];
  }
  return out;
}

// ---- Seeded pose & outfit generator (all RNG consumed up front, identical at every LOD) ----
function sampleCharacter(k, p, pose) {
  const pickedVar = k.pick(['a', 'b', 'c', 'd'], 'variant');
  const variant = (p.variant && p.variant !== 'auto') ? p.variant : pickedVar;

  const role = k.pick([
    'civilian', 'civilian',
    'worker', 'worker',
    'police_security',
    'medic',
    'evac_hiker', 'evac_hiker',
  ], 'role');

  // Role-driven clothing, headwear, vests, and survival props (fixed RNG call order)
  const coatPool = role === 'worker' ? ['fabric', 'tan', 'metal_dark', 'olive']
    : role === 'police_security' ? ['car_11', 'gun_black', 'plastic_blue']
    : role === 'medic' ? ['plastic_white', 'plastic_blue', 'steel_green']
    : role === 'evac_hiker' ? ['olive', 'plastic_red', 'plastic_orange', 'tan', 'accent']
    : ['fabric', 'olive', 'tan', 'accent', 'leather'];
  const coat = k.pick(coatPool, 'coat');

  const shirtPool = role === 'medic' ? ['plastic_blue', 'steel_green', 'plastic_white']
    : role === 'police_security' ? ['plastic_blue', 'paper', 'metal_dark']
    : ['paper', 'wall_a', 'concrete', 'tan', 'accent'];
  const shirt = k.pick(shirtPool, 'shirt');

  const pantsPool = role === 'police_security' ? ['car_11', 'gun_black', 'metal_dark']
    : role === 'medic' ? ['plastic_blue', 'steel_green', 'plastic_white']
    : role === 'worker' ? ['fabric', 'metal_dark', 'tan']
    : ['gun_black', 'metal_dark', 'fabric', 'olive'];
  const pants = k.pick(pantsPool, 'pants');

  const bootPool = role === 'police_security' ? ['gun_black']
    : role === 'medic' ? ['plastic_white', 'rubber', 'gun_black']
    : role === 'evac_hiker' ? ['leather', 'rubber']
    : ['rubber', 'leather', 'gun_black'];
  const bootMat = k.pick(bootPool, 'boots');

  const hairMat = k.pick(['gun_black', 'trunk_dk', 'wood', 'stone'], 'hair');

  const hatPool = role === 'worker' ? ['hardhat', 'hardhat', 'hardhat', 'beanie']
    : role === 'police_security' ? ['helmet', 'cap', 'helmet']
    : role === 'medic' ? ['none', 'cap', 'beanie']
    : role === 'evac_hiker' ? ['beanie', 'cap', 'none']
    : ['none', 'none', 'cap', 'beanie'];
  const hatKind = k.pick(hatPool, 'headwear');

  const hatMatPool = hatKind === 'hardhat' ? ['plastic_yellow', 'plastic_orange', 'plastic_white']
    : hatKind === 'helmet' ? ['gun_black', 'car_11', 'plastic_blue']
    : role === 'medic' ? ['plastic_blue', 'plastic_white', 'steel_green']
    : role === 'evac_hiker' ? ['plastic_orange', 'plastic_red', 'olive', 'accent']
    : ['fabric', 'accent', 'plastic_red', 'olive'];
  const hatMat = k.pick(hatMatPool, 'hat_mat');

  const vestMat = k.pick(['plastic_orange', 'plastic_yellow'], 'vest_mat');
  const vestKind = role === 'worker' ? 'hivis'
    : role === 'police_security' ? 'tactical'
    : role === 'medic' ? 'medic_trim'
    : role === 'evac_hiker' ? 'hiker_harness'
    : 'none';

  const hasPackChance = role === 'evac_hiker' ? 1.0 : (role === 'civilian' ? 0.34 : 0.22);
  const hasPack = k.chance(hasPackChance, 'backpack');
  const packMat = k.pick(['canvas', 'olive', 'leather', 'plastic_red', 'plastic_blue'], 'pack_mat');
  const matRollMat = k.pick(['tan', 'olive', 'plastic_blue', 'plastic_orange'], 'roll_mat');
  const hasMatRoll = (role === 'evac_hiker' || k.chance(0.45, 'pack_roll')) && hasPack;

  const hasBelt = role === 'police_security' || role === 'worker' || k.chance(0.72, 'belt');
  const openJacket = role === 'worker' ? k.chance(0.45, 'open_jacket') : k.chance(0.65, 'open_jacket');
  const hasScarf = role === 'civilian' && k.chance(0.32, 'scarf');
  const missingShoe = role !== 'police_security' && k.chance(0.28, 'missing_shoe');
  const hatOff = hatKind !== 'none' && k.chance(0.40, 'hat_knocked_off');

  const hasProp = pose === 'crawl_reach' || role === 'medic' || k.chance(0.55, 'dropped_prop');
  const propPool = role === 'worker' ? ['wrench', 'crowbar', 'lantern', 'can']
    : role === 'police_security' ? ['radio', 'flashlight', 'crowbar']
    : role === 'medic' ? ['med_pouch', 'med_pouch', 'bottle', 'flashlight']
    : role === 'evac_hiker' ? ['canteen', 'lantern', 'satchel', 'bottle']
    : ['bottle', 'flashlight', 'can', 'satchel', 'lantern'];
  const propKind = k.pick(propPool, 'prop_kind');

  const sideSign = k.chance(0.5, 'mirror') ? 1 : -1;
  const fullSpin = k.rng() * 360;
  const wideYaw = (k.rng() - 0.5) * 86;
  const medYaw = (k.rng() - 0.5) * 44;
  const tightYaw = (k.rng() - 0.5) * 20;
  const bodyYaw = pose === 'prone' ? fullSpin
    : pose === 'crawl_reach' ? wideYaw
    : pose === 'barricade_fall' ? medYaw
    : tightYaw;

  const slump = (k.rng() - 0.5) * 0.14;
  const jawOpen = 6 + k.rng() * 14;
  const tornSide = k.chance(0.5) ? 1 : -1;
  const limbFlex = (k.rng() - 0.5) * 0.16;
  const propAngle = (k.rng() - 0.5) * 140;
  const supportKind = k.pick(['crate', 'pack'], 'support_kind');

  return {
    variant, role, coat, shirt, pants, bootMat, hairMat, hatKind, hatMat, hatOff,
    vestMat, vestKind, hasPack, packMat, matRollMat, hasMatRoll, hasBelt, openJacket,
    hasScarf, missingShoe, hasProp, propKind, sideSign, bodyYaw, slump, jawOpen,
    tornSide, limbFlex, propAngle, supportKind,
  };
}

// ---- 5 poses × 4 distinct variants (a, b, c, d) ----
function buildPoseLandmarks(pose, ch) {
  const s = ch.sideSign;
  const v = ch.variant;
  const fx = ch.limbFlex;

  if (pose === 'wall_sit') {
    let L;
    if (v === 'a') {
      // (a) Head drooped forward onto chest, knees drawn up
      const sx = ch.slump * 0.6;
      const pelvis = [0, 0.12, -0.22];
      const spineMid = [sx * 0.4, 0.34, -0.19];
      const chest = [sx * 0.8, 0.56, -0.13];
      const neckBase = [sx * 0.9, 0.67, -0.06];
      const headC = [sx + s * 0.02, 0.69, 0.08];
      const headAng = [s * 14, 48, s * 14];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, 0, 0.1 * s]);
      const lHip = add3(pelvis, scale3(tb.right, 0.105));
      const rHip = add3(pelvis, scale3(tb.right, -0.105));
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb, lHip, rHip,
        lKnee: [0.16 + fx * 0.2, 0.32, 0.16], lAnkle: [0.15, 0.06, 0.44],
        rKnee: [-0.18 + fx * 0.2, 0.26, 0.20], rAnkle: [-0.20, 0.06, 0.52],
        lSh: add3(chest, scale3(tb.right, 0.175)), rSh: add3(chest, scale3(tb.right, -0.175)),
        lElb: [0.25, 0.34, -0.02], lWri: [0.14, 0.22, 0.18],
        rElb: [-0.26, 0.33, -0.02], rWri: [-0.16, 0.18, 0.22],
      };
    } else if (v === 'b') {
      // (b) Slumped heavily to one side with arm outstretched onto pavement
      const pelvis = [0, 0.12, -0.22];
      const spineMid = [s * 0.09, 0.30, -0.18];
      const chest = [s * 0.20, 0.46, -0.13];
      const neckBase = [s * 0.25, 0.54, -0.07];
      const headC = [s * 0.31, 0.56, 0.02];
      const headAng = [s * 28, 20, -s * 48];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, -0.35 * s, 0]);
      const lHip = add3(pelvis, scale3(tb.right, 0.105));
      const rHip = add3(pelvis, scale3(tb.right, -0.105));
      const outElb = [s * 0.46, 0.20, 0.02];
      const outWri = [s * 0.66, 0.04, 0.16];
      const inElb = [-s * 0.02, 0.28, 0.02];
      const inWri = [-s * 0.10, 0.06, 0.24];
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb, lHip, rHip,
        lKnee: [0.14 - s * 0.08, 0.14, 0.24], lAnkle: [0.10 - s * 0.14, 0.05, 0.64],
        rKnee: [-0.14 - s * 0.08, 0.12, 0.26], rAnkle: [-0.18 - s * 0.12, 0.05, 0.68],
        lSh: add3(chest, scale3(tb.right, 0.175)), rSh: add3(chest, scale3(tb.right, -0.175)),
        lElb: s > 0 ? outElb : inElb, lWri: s > 0 ? outWri : inWri,
        rElb: s > 0 ? inElb : outElb, rWri: s > 0 ? inWri : outWri,
      };
    } else if (v === 'c') {
      // (c) Head tilted back against wall, legs sprawled wide, arms limp on ground
      const sx = ch.slump * 0.5;
      const pelvis = [0, 0.12, -0.22];
      const spineMid = [sx * 0.4, 0.35, -0.20];
      const chest = [sx * 0.8, 0.58, -0.16];
      const neckBase = [sx * 0.9, 0.70, -0.14];
      const headC = [sx + s * 0.04, 0.84, -0.11];
      const headAng = [s * 18, -32, s * 10];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, 0, 0.08 * s]);
      const lHip = add3(pelvis, scale3(tb.right, 0.105));
      const rHip = add3(pelvis, scale3(tb.right, -0.105));
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb, lHip, rHip,
        lKnee: [0.24 + fx * 0.2, 0.11, 0.26], lAnkle: [0.34, 0.05, 0.66],
        rKnee: [-0.26 + fx * 0.2, 0.10, 0.28], rAnkle: [-0.36, 0.05, 0.70],
        lSh: add3(chest, scale3(tb.right, 0.175)), rSh: add3(chest, scale3(tb.right, -0.175)),
        lElb: [0.28, 0.32, -0.06], lWri: [0.38, 0.04, 0.10],
        rElb: [-0.28, 0.30, -0.06], rWri: [-0.40, 0.04, 0.14],
      };
    } else {
      // (d) Hunched sideways cradling a dropped pack/crate between knees
      const pelvis = [0, 0.12, -0.22];
      const spineMid = [s * 0.05, 0.30, -0.14];
      const chest = [s * 0.10, 0.45, -0.01];
      const neckBase = [s * 0.12, 0.54, 0.08];
      const headC = [s * 0.15, 0.58, 0.20];
      const headAng = [s * 22, 52, -s * 26];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, 0, -0.2 * s]);
      const lHip = add3(pelvis, scale3(tb.right, 0.105));
      const rHip = add3(pelvis, scale3(tb.right, -0.105));
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb, lHip, rHip,
        lKnee: [0.24, 0.22, 0.14], lAnkle: [0.20, 0.05, 0.48],
        rKnee: [-0.24, 0.20, 0.16], rAnkle: [-0.22, 0.05, 0.50],
        lSh: add3(chest, scale3(tb.right, 0.175)), rSh: add3(chest, scale3(tb.right, -0.175)),
        lElb: [0.26, 0.30, 0.14], lWri: [0.09, 0.20, 0.28],
        rElb: [-0.24, 0.28, 0.14], rWri: [-0.09, 0.18, 0.28],
        support: { kind: ch.supportKind, at: [0, 0.01, 0.24], size: [0.28, 0.18, 0.22], yaw: s * 16 },
      };
    }

    const packSide = v === 'b' ? -s * 0.44 : s * 0.42;
    return rotateLandmarks({
      ...L,
      lToe: add3(L.lAnkle, [0.04, 0, 0.15]), rToe: add3(L.rAnkle, [-0.04, 0, 0.15]),
      lHandEnd: add3(L.lWri, [0.02, -0.02, 0.10]), rHandEnd: add3(L.rWri, [-0.02, -0.02, 0.10]),
      propAt: [-s * 0.42, 0.02, 0.36],
      propYaw: ch.propAngle,
      hatOffAt: [s * 0.34, 0.025, 0.26],
      hatOffYaw: ch.propAngle * 0.5,
      packAt: [packSide, 0.02, -0.08],
      packYaw: s * 32,
      packGround: true,
    }, ch.bodyYaw);
  }

  if (pose === 'car_door') {
    let L;
    if (v === 'a') {
      // (a) Classic head-first spill onto pavement
      const sx = ch.slump;
      const pelvis = [0, 0.30, -0.32];
      const spineMid = [sx * 0.4, 0.21, -0.10];
      const chest = [sx * 0.7, 0.15, 0.12];
      const neckBase = [sx * 0.8, 0.16, 0.27];
      const headC = [sx * 0.9 + s * 0.05, 0.195, 0.43];
      const headAng = [s * 52, 24, -s * 55];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, 0, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [0.16, 0.28, -0.62], lAnkle: [0.20, 0.24, -0.94],
        rKnee: [-0.15, 0.26, -0.58], rAnkle: [-0.16, 0.14, -0.88],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [0.28, 0.08, 0.28], lWri: [0.22, 0.04, 0.56],
        rElb: [-0.28, 0.09, 0.22], rWri: [-0.40, 0.04, 0.44],
      };
    } else if (v === 'b') {
      // (b) Side-slumped twisted out of door, one arm flung sideways
      const pelvis = [s * 0.04, 0.28, -0.30];
      const spineMid = [s * 0.08, 0.20, -0.08];
      const chest = [s * 0.12, 0.16, 0.14];
      const neckBase = [s * 0.14, 0.17, 0.30];
      const headC = [s * 0.16, 0.195, 0.46];
      const headAng = [-s * 68, 22, s * 68];
      const tb = torsoBasisFromSpine(pelvis, chest, [0.35 * s, -s * 0.92, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [s * 0.18, 0.28, -0.58], lAnkle: [s * 0.12, 0.32, -0.92],
        rKnee: [-s * 0.10, 0.18, -0.54], rAnkle: [-s * 0.18, 0.10, -0.86],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [s * 0.32, 0.12, 0.22], lWri: [s * 0.52, 0.04, 0.34],
        rElb: [-s * 0.20, 0.07, 0.26], rWri: [-s * 0.12, 0.04, 0.56],
      };
    } else if (v === 'c') {
      // (c) Supine half-out (face-up) sprawled onto asphalt
      const pelvis = [0, 0.28, -0.30];
      const spineMid = [ch.slump * 0.5, 0.18, -0.06];
      const chest = [ch.slump, 0.14, 0.16];
      const neckBase = [ch.slump * 1.1, 0.15, 0.32];
      const headC = [ch.slump * 1.1, 0.195, 0.47];
      const headAng = [180 + s * 22, -78, s * 10];
      const tb = torsoBasisFromSpine(pelvis, chest, [-1, 0, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [-0.18, 0.24, -0.60], lAnkle: [-0.22, 0.18, -0.92],
        rKnee: [0.16, 0.28, -0.56], rAnkle: [0.22, 0.28, -0.88],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [-0.34, 0.07, 0.24], lWri: [-0.46, 0.04, 0.46],
        rElb: [0.34, 0.07, 0.14], rWri: [0.48, 0.04, -0.04],
      };
    } else {
      // (d) Curled sideways on ground beside sill
      const pelvis = [s * 0.06, 0.18, -0.22];
      const spineMid = [s * 0.14, 0.16, -0.02];
      const chest = [s * 0.06, 0.15, 0.18];
      const neckBase = [-s * 0.02, 0.16, 0.32];
      const headC = [-s * 0.06, 0.195, 0.44];
      const headAng = [-s * 75, 28, s * 72];
      const tb = torsoBasisFromSpine(pelvis, chest, [0.2 * s, -s * 0.96, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [s * 0.24, 0.20, -0.44], lAnkle: [s * 0.14, 0.22, -0.80],
        rKnee: [s * 0.20, 0.11, -0.48], rAnkle: [s * 0.06, 0.08, -0.84],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [s * 0.24, 0.12, 0.26], lWri: [s * 0.10, 0.08, 0.40],
        rElb: [-s * 0.14, 0.06, 0.28], rWri: [-s * 0.02, 0.04, 0.42],
      };
    }

    return rotateLandmarks({
      ...L,
      lToe: add3(L.lAnkle, [0.02, 0.06, -0.12]), rToe: add3(L.rAnkle, [-0.02, 0.06, -0.12]),
      lHandEnd: add3(L.lWri, [0.02, -0.01, 0.10]), rHandEnd: add3(L.rWri, [-0.02, -0.01, 0.10]),
      propAt: [s * 0.36, 0.02, 0.62],
      propYaw: ch.propAngle,
      hatOffAt: [-s * 0.28, 0.025, 0.56],
      hatOffYaw: ch.propAngle * 0.6,
      packAt: [-s * 0.46, 0.02, 0.18],
      packYaw: -s * 24,
      packGround: true,
    }, ch.bodyYaw);
  }

  if (pose === 'crawl_reach') {
    let L;
    if (v === 'a') {
      // (a) Classic one-arm forward reach toward dropped item
      const sx = s * 0.05;
      const pelvis = [-sx, 0.11, -0.28];
      const spineMid = [0, 0.13, -0.08];
      const chest = [sx, 0.15, 0.12];
      const neckBase = [sx * 1.2, 0.18, 0.28];
      const headC = [sx * 1.4, 0.22, 0.44];
      const headAng = [s * 14, 18, s * 18];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, 0.15 * s, 0]);
      const reachL = s > 0;
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: s > 0 ? [0.28, 0.09, -0.34] : [0.14, 0.07, -0.66],
        lAnkle: s > 0 ? [0.18, 0.05, -0.74] : [0.16, 0.04, -1.04],
        rKnee: s > 0 ? [-0.15, 0.07, -0.68] : [-0.28, 0.09, -0.34],
        rAnkle: s > 0 ? [-0.14, 0.04, -1.05] : [-0.18, 0.05, -0.74],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: reachL ? [0.22, 0.07, 0.48] : [0.30, 0.07, 0.20],
        lWri: reachL ? [0.12, 0.04, 0.86] : [0.26, 0.04, 0.44],
        rElb: reachL ? [-0.30, 0.07, 0.20] : [-0.22, 0.07, 0.48],
        rWri: reachL ? [-0.26, 0.04, 0.44] : [-0.12, 0.04, 0.86],
        propAt: [s * 0.10, 0.02, 1.06],
      };
    } else if (v === 'b') {
      // (b) Both arms stretched forward, collapsed flat between shoulders
      const pelvis = [0, 0.10, -0.32];
      const spineMid = [0, 0.11, -0.10];
      const chest = [0, 0.13, 0.12];
      const neckBase = [0, 0.14, 0.28];
      const headC = [s * 0.02, 0.195, 0.44];
      const headAng = [s * 36, 34, -s * 42];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, 0, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [0.15, 0.07, -0.70], lAnkle: [0.14, 0.04, -1.06],
        rKnee: [-0.16, 0.07, -0.68], rAnkle: [-0.18, 0.04, -1.04],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [0.22, 0.06, 0.44], lWri: [0.15, 0.04, 0.78],
        rElb: [-0.22, 0.06, 0.42], rWri: [-0.14, 0.04, 0.74],
        propAt: [0, 0.02, 1.02],
      };
    } else if (v === 'c') {
      // (c) Propped up on one forearm, reaching arm raised slightly forward
      const pelvis = [-s * 0.04, 0.11, -0.28];
      const spineMid = [0, 0.17, -0.08];
      const chest = [s * 0.04, 0.25, 0.12];
      const neckBase = [s * 0.04, 0.27, 0.26];
      const headC = [s * 0.05, 0.30, 0.40];
      const headAng = [s * 16, 8, -s * 18];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, -0.22 * s, 0]);
      const reachL = s > 0;
      const braceElb = [-s * 0.22, 0.06, 0.22], braceWri = [-s * 0.14, 0.04, 0.46];
      const reachElb = [s * 0.16, 0.18, 0.46], reachWri = [s * 0.10, 0.11, 0.80];
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [0.22, 0.08, -0.58], lAnkle: [0.18, 0.05, -0.96],
        rKnee: [-0.22, 0.08, -0.58], rAnkle: [-0.18, 0.05, -0.96],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: reachL ? reachElb : braceElb, lWri: reachL ? reachWri : braceWri,
        rElb: reachL ? braceElb : reachElb, rWri: reachL ? braceWri : reachWri,
        propAt: [s * 0.08, 0.02, 1.02],
      };
    } else {
      // (d) Twisted mid-turn collapse while crawling
      const pelvis = [-s * 0.06, 0.12, -0.26];
      const spineMid = [s * 0.02, 0.15, -0.06];
      const chest = [s * 0.12, 0.17, 0.14];
      const neckBase = [s * 0.18, 0.18, 0.28];
      const headC = [s * 0.24, 0.195, 0.42];
      const headAng = [s * 48, 24, -s * 54];
      const tb = torsoBasisFromSpine(pelvis, chest, [0.7, -s * 0.7, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [0.24, 0.10, -0.44], lAnkle: [0.14, 0.05, -0.84],
        rKnee: [-0.20, 0.08, -0.62], rAnkle: [-0.24, 0.04, -0.98],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [s > 0 ? 0.36 : -0.18, 0.08, 0.34], lWri: [s > 0 ? 0.44 : -0.10, 0.04, 0.68],
        rElb: [s > 0 ? -0.18 : -0.36, 0.08, 0.12], rWri: [s > 0 ? -0.32 : -0.44, 0.04, 0.36],
        propAt: [s * 0.42, 0.02, 0.88],
      };
    }

    return rotateLandmarks({
      ...L,
      lToe: add3(L.lAnkle, [0.02, 0.03, -0.13]), rToe: add3(L.rAnkle, [-0.02, 0.03, -0.13]),
      lHandEnd: add3(L.lWri, [0.01 * s, -0.01, 0.11]), rHandEnd: add3(L.rWri, [-0.01 * s, -0.01, 0.11]),
      propYaw: ch.propAngle,
      hatOffAt: [-s * 0.28, 0.025, 0.56],
      hatOffYaw: ch.propAngle * 0.7,
      packAt: [0, 0.22, 0.02],
      packYaw: 0,
      packGround: false,
    }, ch.bodyYaw);
  }

  if (pose === 'barricade_fall') {
    let L;
    if (v === 'a') {
      // (a) Sprawled sideways fall with one knee raised
      const rollRad = (s * 24 * Math.PI) / 180;
      const pelvis = [0, 0.14, -0.14];
      const spineMid = [s * 0.04, 0.16, 0.06];
      const chest = [s * 0.09, 0.19, 0.25];
      const neckBase = [s * 0.11, 0.21, 0.41];
      const headC = [s * 0.13, 0.22, 0.57];
      const headAng = [s * 42, -55, s * 28];
      const tb = torsoBasisFromSpine(pelvis, chest, [Math.cos(rollRad), Math.sin(rollRad), 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: s > 0 ? [0.22, 0.26, -0.46] : [0.18, 0.09, -0.54],
        lAnkle: s > 0 ? [0.16, 0.14, -0.84] : [0.20, 0.05, -0.92],
        rKnee: s > 0 ? [-0.20, 0.08, -0.52] : [-0.22, 0.26, -0.46],
        rAnkle: s > 0 ? [-0.22, 0.05, -0.90] : [-0.16, 0.14, -0.84],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [0.34, 0.09, 0.34], lWri: [0.48, 0.04, 0.52],
        rElb: [-0.30, 0.09, 0.18], rWri: [-0.42, 0.04, -0.02],
      };
    } else if (v === 'b') {
      // (b) Jackknifed face-down over low rubble/pack
      const pelvis = [0, 0.22, -0.20];
      const spineMid = [s * 0.03, 0.20, 0.02];
      const chest = [s * 0.06, 0.14, 0.22];
      const neckBase = [s * 0.08, 0.14, 0.38];
      const headC = [s * 0.10, 0.195, 0.54];
      const headAng = [s * 60, 26, -s * 64];
      const tb = torsoBasisFromSpine(pelvis, chest, [1, 0, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [0.22, 0.12, -0.56], lAnkle: [0.26, 0.05, -0.92],
        rKnee: [-0.20, 0.10, -0.54], rAnkle: [-0.24, 0.05, -0.90],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [0.32, 0.06, 0.28], lWri: [0.28, 0.04, 0.54],
        rElb: [-0.32, 0.06, 0.16], rWri: [-0.46, 0.04, 0.36],
        support: { kind: ch.supportKind, at: [0, 0.01, -0.14], size: [0.36, 0.14, 0.26], yaw: s * 22 },
      };
    } else if (v === 'c') {
      // (c) Supine splayed across barricade approach (face-up)
      const pelvis = [0, 0.12, -0.18];
      const spineMid = [s * 0.04, 0.14, 0.04];
      const chest = [s * 0.06, 0.15, 0.24];
      const neckBase = [s * 0.07, 0.15, 0.40];
      const headC = [s * 0.08, 0.195, 0.56];
      const headAng = [180 + s * 28, -76, s * 14];
      const tb = torsoBasisFromSpine(pelvis, chest, [-1, 0, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [-0.20, 0.08, -0.56], lAnkle: [-0.12, 0.05, -0.94],
        rKnee: [0.24, 0.24, -0.48], rAnkle: [0.18, 0.05, -0.82],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [-0.36, 0.06, 0.28], lWri: [-0.52, 0.04, 0.44],
        rElb: [0.34, 0.06, 0.14], rWri: [0.48, 0.04, -0.06],
      };
    } else {
      // (d) Side-collapsed huddled
      const pelvis = [-s * 0.04, 0.14, -0.18];
      const spineMid = [s * 0.08, 0.15, 0.02];
      const chest = [s * 0.04, 0.16, 0.22];
      const neckBase = [-s * 0.02, 0.17, 0.36];
      const headC = [-s * 0.08, 0.195, 0.48];
      const headAng = [-s * 76, 26, s * 74];
      const tb = torsoBasisFromSpine(pelvis, chest, [0.2 * s, -s * 0.96, 0]);
      L = {
        pelvis, spineMid, chest, neckBase, headC, headAng, tb,
        lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
        lKnee: [s * 0.24, 0.16, -0.34], lAnkle: [s * 0.16, 0.14, -0.72],
        rKnee: [s * 0.22, 0.08, -0.38], rAnkle: [s * 0.10, 0.05, -0.76],
        lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
        lElb: [s * 0.24, 0.10, 0.30], lWri: [s * 0.10, 0.08, 0.46],
        rElb: [-s * 0.16, 0.06, 0.32], rWri: [-s * 0.04, 0.04, 0.50],
      };
    }

    return rotateLandmarks({
      ...L,
      lToe: add3(L.lAnkle, [0.03, 0.06, -0.11]), rToe: add3(L.rAnkle, [-0.03, 0.06, -0.11]),
      lHandEnd: add3(L.lWri, [0.04, -0.01, 0.09]), rHandEnd: add3(L.rWri, [-0.04, -0.01, -0.06]),
      propAt: [-s * 0.44, 0.02, 0.54],
      propYaw: ch.propAngle,
      hatOffAt: [s * 0.34, 0.025, 0.68],
      hatOffYaw: ch.propAngle * 0.5,
      packAt: [s * 0.48, 0.02, 0.06],
      packYaw: s * 40,
      packGround: v === 'c' || v === 'd',
    }, ch.bodyYaw);
  }

  // ---- Default: 'prone' (4 distinct postures + full 360° yaw + mirror) ----
  let L;
  if (v === 'a') {
    // (a) Face-down splayed asymmetrically
    const pelvis = [0, 0.10, -0.25];
    const spineMid = [ch.slump * 0.5, 0.11, -0.05];
    const chest = [ch.slump + s * 0.03, 0.13, 0.15];
    const neckBase = [ch.slump + s * 0.04, 0.14, 0.31];
    const headC = [ch.slump + s * 0.05, 0.195, 0.47];
    const headAng = [s * 64, 24, -s * 70];
    const tb = torsoBasisFromSpine(pelvis, chest, [1, 0.12 * s, 0]);
    const armUpElb = [0.34 * s, 0.06, 0.34], armUpWri = [0.22 * s, 0.04, 0.58];
    const armOutElb = [-0.36 * s, 0.06, 0.06], armOutWri = [-0.58 * s, 0.04, -0.08];
    L = {
      pelvis, spineMid, chest, neckBase, headC, headAng, tb,
      lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
      lKnee: s > 0 ? [0.30, 0.08, -0.44] : [0.16, 0.07, -0.64],
      lAnkle: s > 0 ? [0.20, 0.05, -0.82] : [0.14, 0.04, -1.02],
      rKnee: s > 0 ? [-0.15, 0.07, -0.62] : [-0.30, 0.08, -0.44],
      rAnkle: s > 0 ? [-0.16, 0.04, -1.00] : [-0.20, 0.05, -0.82],
      lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
      lElb: s > 0 ? armUpElb : armOutElb, lWri: s > 0 ? armUpWri : armOutWri,
      rElb: s > 0 ? armOutElb : armUpElb, rWri: s > 0 ? armOutWri : armUpWri,
    };
  } else if (v === 'b') {
    // (b) Curled / fetal side-lying posture
    const pelvis = [-s * 0.09, 0.14, -0.22];
    const spineMid = [s * 0.06, 0.15, -0.02];
    const chest = [s * 0.02, 0.16, 0.17];
    const neckBase = [-s * 0.05, 0.16, 0.30];
    const headC = [-s * 0.12, 0.195, 0.42];
    const headAng = [-s * 76, 32, s * 74];
    const tb = torsoBasisFromSpine(pelvis, chest, [0.18 * s, -s * 0.98, 0]);
    L = {
      pelvis, spineMid, chest, neckBase, headC, headAng, tb,
      lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
      lKnee: [s * 0.26, 0.17, 0.02], lAnkle: [s * 0.16, 0.13, -0.34],
      rKnee: [s * 0.22, 0.08, -0.05], rAnkle: [s * 0.08, 0.05, -0.40],
      lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
      lElb: [s * 0.22, 0.13, 0.24], lWri: [s * 0.06, 0.10, 0.36],
      rElb: [-s * 0.16, 0.06, 0.26], rWri: [-s * 0.02, 0.04, 0.40],
    };
  } else if (v === 'c') {
    // (c) Supine (face-up) twisted torso with one raised bent knee
    const pelvis = [0, 0.11, -0.25];
    const spineMid = [ch.slump * 0.5, 0.12, -0.05];
    const chest = [ch.slump, 0.14, 0.15];
    const neckBase = [ch.slump * 1.1, 0.15, 0.31];
    const headC = [ch.slump * 1.1 + s * 0.03, 0.195, 0.47];
    const headAng = [180 + s * 24, -76, s * 12];
    const tb = torsoBasisFromSpine(pelvis, chest, [-1, 0, 0]);
    const raisedKnee = [-0.18 * s, 0.35, -0.46], raisedAnkle = [-0.16 * s, 0.05, -0.72];
    const flatKnee = [0.22 * s, 0.08, -0.60], flatAnkle = [0.28 * s, 0.05, -0.96];
    const acrossElb = [-0.30 * s, 0.08, 0.08], acrossWri = [0.04 * s, 0.20, 0.02];
    const flungElb = [0.32 * s, 0.06, 0.34], flungWri = [0.24 * s, 0.04, 0.62];
    L = {
      pelvis, spineMid, chest, neckBase, headC, headAng, tb,
      lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
      lKnee: s > 0 ? raisedKnee : flatKnee, lAnkle: s > 0 ? raisedAnkle : flatAnkle,
      rKnee: s > 0 ? flatKnee : raisedKnee, rAnkle: s > 0 ? flatAnkle : raisedAnkle,
      lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
      lElb: s > 0 ? acrossElb : flungElb, lWri: s > 0 ? acrossWri : flungWri,
      rElb: s > 0 ? flungElb : acrossElb, rWri: s > 0 ? flungWri : acrossWri,
    };
  } else {
    // (d) Slumped forward over a dropped backpack / crate
    const pelvis = [0, 0.11, -0.34];
    const spineMid = [s * 0.02, 0.22, -0.14];
    const chest = [s * 0.04, 0.30, 0.06];
    const neckBase = [s * 0.05, 0.26, 0.22];
    const headC = [s * 0.06, 0.20, 0.37];
    const headAng = [s * 34, 62, -s * 28];
    const tb = torsoBasisFromSpine(pelvis, chest, [1, 0.12 * s, 0]);
    L = {
      pelvis, spineMid, chest, neckBase, headC, headAng, tb,
      lHip: add3(pelvis, scale3(tb.right, 0.105)), rHip: add3(pelvis, scale3(tb.right, -0.105)),
      lKnee: [0.20, 0.08, -0.68], lAnkle: [0.22, 0.04, -1.04],
      rKnee: [-0.22, 0.08, -0.66], rAnkle: [-0.26, 0.04, -1.00],
      lSh: add3(chest, scale3(tb.right, 0.17)), rSh: add3(chest, scale3(tb.right, -0.17)),
      lElb: [0.30, 0.14, 0.22], lWri: [0.38, 0.04, 0.42],
      rElb: [-0.28, 0.15, 0.18], rWri: [-0.36, 0.04, 0.38],
      support: { kind: ch.supportKind, at: [0, 0.01, 0.06], size: [0.36, 0.18, 0.30], yaw: s * 14 },
    };
  }

  return rotateLandmarks({
    ...L,
    lToe: add3(L.lAnkle, [0.03 * s, 0.02, -0.13]), rToe: add3(L.rAnkle, [-0.03 * s, 0.02, -0.13]),
    lHandEnd: add3(L.lWri, [0.03 * s, -0.01, 0.09]), rHandEnd: add3(L.rWri, [-0.03 * s, -0.01, 0.09]),
    propAt: [s * 0.44, 0.02, 0.60],
    propYaw: ch.propAngle,
    hatOffAt: [-s * 0.34, 0.025, 0.54],
    hatOffYaw: ch.propAngle * 0.6,
    packAt: [s * 0.48, 0.02, 0.02],
    packYaw: s * 28,
    packGround: v === 'c' || v === 'b',
    strayBoot: [
      [L.lAnkle[0] + s * 0.24, 0.045, L.lAnkle[2] - 0.14],
      [L.lAnkle[0] + s * 0.36, 0.045, L.lAnkle[2] - 0.04],
    ],
  }, ch.bodyYaw);
}

// ---- Shared detail builders ----
function drawBoot(k, ankle, toe, mat, near) {
  const heel = add3(ankle, [0, -0.006, 0]);
  const mid = lerp3(heel, toe, 0.55);
  k.limb(heel, toe, 0.046, mat, { lod: 1, seg: near ? 5 : 4, caps: near, rEnd: 0.040, ...O });
  if (near) {
    k.limb(ankle, [ankle[0], ankle[1] + 0.05, ankle[2]], 0.044, mat, { lod: 0, seg: 5, rEnd: 0.042, ...O });
    k.limb([heel[0], Math.max(0.016, heel[1] - 0.014), heel[2]], [mid[0], Math.max(0.016, mid[1] - 0.014), mid[2]], 0.048, 'gun_black', { lod: 0, seg: 4, rEnd: 0.044, ...O });
    k.ball(toe, 0.040, mat, { lod: 0, detail: 0, ...O });
  }
}

function drawBareSkeletalFoot(k, ankle, toe, bone, rib, near) {
  const dir = norm3(sub3(toe, ankle));
  const side = norm3(cross3([0, 1, 0], dir));
  k.limb(ankle, lerp3(ankle, toe, 0.65), 0.026, bone, { lod: 1, seg: 4, caps: near, rEnd: 0.020, ...O });
  if (near) {
    for (const f of [-1, 0, 1]) {
      const s0 = add3(lerp3(ankle, toe, 0.45), scale3(side, f * 0.020));
      const s1 = add3(toe, scale3(side, f * 0.024));
      k.limb(s0, s1, 0.012, f === 0 ? bone : rib, { lod: 0, seg: 4, caps: false, rEnd: 0.011, ...O });
    }
  }
}

function drawHeadwear(k, headC, basis, ch, near) {
  if (ch.hatKind === 'none') return;
  const top = toWorld(headC, basis, 0, 0.035, -0.01);
  const crown = toWorld(headC, basis, 0, 0.112, -0.015);
  const seg = near ? 7 : 4;
  if (ch.hatKind === 'cap') {
    k.limb(top, crown, 0.168, ch.hatMat, { lod: 1, seg, caps: near, rEnd: 0.142, ...O });
    if (near) k.limb(toWorld(headC, basis, 0, 0.035, 0.12), toWorld(headC, basis, 0, 0.015, 0.24), 0.095, ch.hatMat, { lod: 0, seg: 5, rEnd: 0.075, ...O });
  } else if (ch.hatKind === 'beanie') {
    k.limb(top, toWorld(headC, basis, 0, 0.145, -0.02), 0.170, ch.hatMat, { lod: 1, seg, caps: near, rEnd: 0.118, ...O });
    if (near) k.ball(toWorld(headC, basis, 0, 0.165, -0.02), 0.034, 'paper', { lod: 0, detail: 0, ...O });
  } else if (ch.hatKind === 'hardhat') {
    k.limb(top, toWorld(headC, basis, 0, 0.128, 0), 0.176, ch.hatMat, { lod: 1, seg, caps: near, rEnd: 0.140, ...O });
    if (near) {
      k.limb(toWorld(headC, basis, 0, 0.025, 0.13), toWorld(headC, basis, 0, 0.010, 0.215), 0.10, ch.hatMat, { lod: 0, seg: 5, rEnd: 0.08, ...O });
      k.limb(toWorld(headC, basis, 0, 0.132, -0.09), toWorld(headC, basis, 0, 0.132, 0.09), 0.022, ch.hatMat, { lod: 0, seg: 4, ...O });
    }
  } else if (ch.hatKind === 'helmet') {
    k.limb(toWorld(headC, basis, 0, 0.015, -0.01), toWorld(headC, basis, 0, 0.130, -0.01), 0.180, ch.hatMat, { lod: 1, seg, caps: near, rEnd: 0.148, ...O });
    if (near) k.limb(toWorld(headC, basis, -0.12, 0.015, 0.12), toWorld(headC, basis, 0.12, 0.015, 0.12), 0.018, 'gun_black', { lod: 0, seg: 4, ...O });
  }
}

function drawKnockedOffHat(k, L, ch, near) {
  if (ch.hatKind === 'none' || !ch.hatOff) return;
  const at = L.hatOffAt;
  const basis = makeBasis(L.hatOffYaw, 155, ch.sideSign * 18);
  const c = [at[0], 0.165, at[2]];
  drawHeadwear(k, c, basis, ch, near);
}

function drawSupportObstacle(k, sup, packMat, near) {
  if (!sup) return;
  const [x, y, z] = sup.at;
  const [w, h, d] = sup.size;
  if (sup.kind === 'crate') {
    k.box([x, y, z], [w, h, d], 'wood', { lod: 1, rotY: sup.yaw, ...O });
    if (near) {
      k.box([x, y + h, z], [w + 0.03, 0.026, d + 0.03], 'wood_stock', { lod: 0, rotY: sup.yaw, ...O });
    }
  } else {
    const off = rotVec([w * 0.35, 0, 0], sup.yaw, 0, 0);
    const a = [x - off[0], y + h * 0.55, z - off[2]];
    const b = [x + off[0], y + h * 0.55, z + off[2]];
    k.limb(a, b, h * 0.58, packMat, { lod: 1, seg: near ? 6 : 4, caps: near, rEnd: h * 0.54, ...O });
    if (near) {
      const f = rotVec([0, 0, h * 0.45], sup.yaw, 0, 0);
      k.limb(add3(a, f), add3(b, f), 0.04, 'tan', { lod: 0, seg: 4, ...O });
    }
  }
}

function drawBackpack(k, L, ch, near) {
  if (!ch.hasPack) return;
  let pA, pB, rollA, rollB;
  if (L.packGround) {
    const d = rotVec([0, 0, 0.14], L.packYaw, 0, 0);
    const s = rotVec([0.11, 0, 0], L.packYaw, 0, 0);
    pA = [L.packAt[0] - d[0], 0.13, L.packAt[2] - d[2]];
    pB = [L.packAt[0] + d[0], 0.15, L.packAt[2] + d[2]];
    rollA = [pB[0] - s[0], 0.25, pB[2] - s[2]];
    rollB = [pB[0] + s[0], 0.25, pB[2] + s[2]];
  } else {
    pA = add3(lerp3(L.spineMid, L.chest, 0.2), scale3(L.tb.fwd, -0.15));
    pB = add3(L.chest, scale3(L.tb.fwd, -0.15));
    rollA = add3(add3(pB, scale3(L.tb.right, -0.11)), scale3(L.tb.up, 0.05));
    rollB = add3(add3(pB, scale3(L.tb.right, 0.11)), scale3(L.tb.up, 0.05));
  }
  const rad = ch.role === 'evac_hiker' ? 0.155 : 0.138;
  k.limb(pA, pB, rad, ch.packMat, { lod: 1, seg: near ? 6 : 4, caps: near, rEnd: rad * 0.90, ...O });
  if (near) {
    if (ch.hasMatRoll) {
      k.limb(rollA, rollB, 0.048, ch.matRollMat, { lod: 0, seg: 6, caps: true, ...O });
    } else {
      k.limb(rollA, rollB, 0.036, 'tan', { lod: 0, seg: 4, caps: false, ...O });
    }
  }
}

function drawRoleVestAndBelt(k, L, ch, torsoR, hipR, near) {
  if (ch.vestKind === 'hivis') {
    const lo = lerp3(L.spineMid, L.chest, 0.08);
    const hi = lerp3(L.spineMid, L.chest, 0.92);
    k.limb(lo, hi, torsoR + 0.016, ch.vestMat, { lod: 1, seg: near ? 6 : 4, caps: near, rEnd: torsoR + 0.018, ...O });
    if (near) {
      const sLo = lerp3(lo, hi, 0.25);
      const sHi = lerp3(lo, hi, 0.45);
      k.limb(sLo, sHi, torsoR + 0.025, 'paper', { lod: 0, seg: 6, caps: false, ...O });
      for (const side of [-1, 1]) {
        const sh = side > 0 ? L.lSh : L.rSh;
        k.limb(add3(hi, scale3(L.tb.right, side * 0.08)), lerp3(hi, sh, 0.65), 0.042, ch.vestMat, { lod: 0, seg: 4, ...O });
      }
    }
  } else if (ch.vestKind === 'tactical') {
    const lo = lerp3(L.spineMid, L.chest, 0.15);
    const hi = lerp3(L.spineMid, L.chest, 0.90);
    k.limb(lo, hi, torsoR + 0.016, 'gun_black', { lod: 1, seg: near ? 6 : 4, caps: near, rEnd: torsoR + 0.018, ...O });
    if (near) {
      const mic = add3(add3(L.lSh, scale3(L.tb.right, -0.05)), scale3(L.tb.fwd, 0.06));
      k.limb(mic, add3(mic, scale3(L.tb.up, 0.05)), 0.022, 'metal_dark', { lod: 0, seg: 4, ...O });
    }
  } else if (ch.vestKind === 'medic_trim' && near) {
    const bAt = lerp3(L.spineMid, L.chest, 0.45);
    k.limb(bAt, lerp3(L.spineMid, L.chest, 0.65), torsoR + 0.014, 'plastic_blue', { lod: 0, seg: 6, caps: false, ...O });
  } else if (ch.vestKind === 'hiker_harness' && near) {
    for (const side of [-1, 1]) {
      const hA = add3(L.pelvis, scale3(L.tb.right, side * 0.08));
      const hB = add3(L.chest, scale3(L.tb.right, side * 0.09));
      k.limb(add3(hA, scale3(L.tb.fwd, 0.08)), add3(hB, scale3(L.tb.fwd, 0.09)), 0.018, 'gun_black', { lod: 0, seg: 4, caps: false, ...O });
    }
  }

  if (ch.hasScarf && near) {
    k.limb(add3(L.neckBase, scale3(L.tb.up, -0.01)), add3(L.neckBase, scale3(L.tb.up, 0.055)), 0.082, 'accent', { lod: 0, seg: 6, ...O });
  }

  if (ch.hasBelt && near) {
    const bAt = lerp3(L.pelvis, L.spineMid, 0.25);
    const beltMat = ch.role === 'police_security' ? 'gun_black' : 'leather';
    k.limb(add3(bAt, scale3(L.tb.right, -hipR)), add3(bAt, scale3(L.tb.right, hipR)), 0.056, beltMat, { lod: 0, seg: 5, ...O });
    k.limb(add3(bAt, scale3(L.tb.fwd, 0.095)), add3(bAt, scale3(L.tb.fwd, 0.115)), 0.026, 'brass', { lod: 0, seg: 4, ...O });
    if (ch.role === 'police_security' || ch.role === 'medic') {
      const pMat = ch.role === 'medic' ? 'plastic_white' : 'gun_black';
      for (const side of [-1, 1]) {
        const pAt = add3(bAt, scale3(L.tb.right, side * (hipR + 0.02)));
        k.limb(pAt, add3(pAt, scale3(L.tb.up, 0.055)), 0.032, pMat, { lod: 0, seg: 4, ...O });
      }
    }
  }
}

function drawDroppedProp(k, at, yaw, kind, near) {
  if (!near) return;
  const [x, , z] = at;
  const dir = (dx, dz) => rotVec([dx, 0, dz], yaw, 0, 0);
  const pt = (dx, y, dz) => { const d = dir(dx, dz); return [x + d[0], y, z + d[2]]; };

  if (kind === 'bottle') {
    k.limb(pt(0, 0.04, 0), pt(0.14, 0.04, 0.04), 0.040, 'glass_bottle', { lod: 0, seg: 6, ...O });
    k.limb(pt(0.13, 0.04, 0.037), pt(0.18, 0.04, 0.052), 0.022, 'plastic_blue', { lod: 0, seg: 5, ...O });
  } else if (kind === 'flashlight') {
    k.limb(pt(0, 0.032, 0), pt(0.16, 0.032, -0.04), 0.028, 'gun_metal', { lod: 0, seg: 6, ...O });
    k.limb(pt(0.15, 0.038, -0.038), pt(0.20, 0.038, -0.05), 0.038, 'lamp_glow', { lod: 0, seg: 6, ...O });
  } else if (kind === 'can') {
    k.limb(pt(0, 0.044, 0), pt(0.11, 0.044, 0.05), 0.042, 'metal', { lod: 0, seg: 6, ...O });
    k.limb(pt(0.02, 0.044, 0.009), pt(0.09, 0.044, 0.041), 0.048, 'plastic_red', { lod: 0, seg: 6, caps: false, ...O });
  } else if (kind === 'radio') {
    k.box([x, 0.01, z], [0.08, 0.048, 0.15], 'gun_black', { lod: 0, rotY: yaw + 22, ...O });
    k.limb(pt(0.03, 0.036, 0.06), pt(0.08, 0.042, 0.18), 0.012, 'metal', { lod: 0, seg: 4, ...O });
  } else if (kind === 'med_pouch') {
    // Cross-free clean medical case with red clasp band (all faces separated >= 10 mm)
    k.box([x, 0.012, z], [0.22, 0.070, 0.15], 'plastic_white', { lod: 0, rotY: yaw - 18, ...O });
    k.box([x, 0.002, z], [0.06, 0.096, 0.18], 'plastic_red', { lod: 0, rotY: yaw - 18, ...O });
    k.limb(pt(0.08, 0.05, 0.09), pt(-0.08, 0.05, 0.09), 0.014, 'metal', { lod: 0, seg: 4, ...O });
  } else if (kind === 'canteen') {
    k.ball([x, 0.042, z], 0.075, 'olive', { lod: 0, detail: 0, squash: [1, 0.48, 0.9], ...O });
    k.limb(pt(0, 0.045, 0.06), pt(0, 0.045, 0.105), 0.022, 'metal', { lod: 0, seg: 5, ...O });
  } else if (kind === 'wrench') {
    k.limb(pt(-0.14, 0.024, 0), pt(0.14, 0.024, 0.03), 0.018, 'metal', { lod: 0, seg: 4, ...O });
    k.limb(pt(0.12, 0.024, 0.03), pt(0.18, 0.024, 0.07), 0.022, 'gun_metal', { lod: 0, seg: 4, ...O });
    k.limb(pt(0.12, 0.024, 0.03), pt(0.18, 0.024, -0.02), 0.022, 'gun_metal', { lod: 0, seg: 4, ...O });
  } else if (kind === 'crowbar') {
    k.limb(pt(-0.22, 0.024, -0.04), pt(0.24, 0.024, 0.05), 0.018, 'plastic_red', { lod: 0, seg: 5, ...O });
    k.limb(pt(0.23, 0.024, 0.05), pt(0.30, 0.05, 0.11), 0.018, 'gun_metal', { lod: 0, seg: 4, ...O });
  } else if (kind === 'lantern') {
    k.limb(pt(0, 0.06, 0), pt(0.08, 0.06, 0.02), 0.056, 'plastic_red', { lod: 0, seg: 6, ...O });
    k.limb(pt(0.08, 0.06, 0.02), pt(0.16, 0.06, 0.04), 0.048, 'glass_clear', { lod: 0, seg: 6, ...O });
    k.limb(pt(0.16, 0.06, 0.04), pt(0.20, 0.06, 0.05), 0.054, 'plastic_black', { lod: 0, seg: 6, ...O });
  } else {
    // satchel
    k.box([x, 0.010, z], [0.24, 0.065, 0.18], 'leather', { lod: 0, rotY: yaw + 15, ...O });
    k.box([x, 0.065, z], [0.20, 0.030, 0.14], 'canvas', { lod: 0, rotY: yaw + 15, ...O });
  }
}

function drawSkeleton(k, L, ch, near) {
  const bone = 'paper', rib = 'concrete';
  const basis = makeBasis(L.headAng[0], L.headAng[1], L.headAng[2]);
  const sg = near ? 5 : 4;

  // 1. Cranium (smooth detail:1 even at LOD1 for readable skull silhouette!) + facial features
  k.ball(L.headC, 0.158, bone, { lod: 1, detail: 1, squash: [0.94, 0.96, 1.04], ...O });
  const maxA = toWorld(L.headC, basis, -0.032, -0.095, 0.085);
  const maxB = toWorld(L.headC, basis, 0.032, -0.095, 0.085);
  k.limb(maxA, maxB, 0.044, bone, { lod: 1, seg: near ? 5 : 4, caps: near, ...O });

  const jawDrop = (ch.jawOpen / 20) * 0.025;
  const jawLA = toWorld(L.headC, basis, -0.062, -0.105, 0.01);
  const jawLB = toWorld(L.headC, basis, -0.030, -0.145 - jawDrop, 0.095);
  const jawRB = toWorld(L.headC, basis, 0.030, -0.145 - jawDrop, 0.095);
  const jawRA = toWorld(L.headC, basis, 0.062, -0.105, 0.01);
  k.limb(jawLB, jawRB, 0.024, rib, { lod: 1, seg: 4, caps: near, ...O });

  // Eye sockets drawn at LOD1 too (compact cylinders) so skull reads clearly at mid distance
  for (const s of [-1, 1]) {
    if (near) {
      k.ball(toWorld(L.headC, basis, s * 0.056, 0.012, 0.130), 0.036, 'gun_black', { lod: 0, detail: 0, ...O });
    } else {
      k.limb(
        toWorld(L.headC, basis, s * 0.056, 0.012, 0.125),
        toWorld(L.headC, basis, s * 0.056, 0.012, 0.155),
        0.035, 'gun_black', { lod: 1, seg: 4, caps: true, ...O }
      );
    }
  }
  if (near) {
    k.limb(jawLA, jawLB, 0.020, rib, { lod: 0, seg: 4, caps: false, ...O });
    k.limb(jawRB, jawRA, 0.020, rib, { lod: 0, seg: 4, caps: false, ...O });
    k.limb(toWorld(L.headC, basis, -0.078, -0.042, 0.112), toWorld(L.headC, basis, 0.078, -0.042, 0.112), 0.024, bone, { lod: 0, seg: 4, ...O });
    k.limb(toWorld(L.headC, basis, -0.078, 0.052, 0.134), toWorld(L.headC, basis, 0.078, 0.052, 0.134), 0.018, bone, { lod: 0, seg: 4, ...O });
    k.limb(toWorld(L.headC, basis, 0, -0.050, 0.145), toWorld(L.headC, basis, 0, -0.020, 0.145), 0.016, 'gun_black', { lod: 0, seg: 4, caps: false, ...O });
    k.limb(toWorld(L.headC, basis, -0.032, -0.118, 0.118), toWorld(L.headC, basis, 0.032, -0.118, 0.118), 0.014, 'gun_black', { lod: 0, seg: 4, caps: false, ...O });
    k.limb(toWorld(L.headC, basis, -0.028, -0.104, 0.122), toWorld(L.headC, basis, 0.028, -0.104, 0.122), 0.013, bone, { lod: 0, seg: 4, caps: false, ...O });
  }
  if (!ch.hatOff) drawHeadwear(k, L.headC, basis, ch, near);

  // 2. Neck & Spine
  k.limb(L.pelvis, L.chest, 0.036, bone, { lod: 1, seg: sg, caps: false, ...O });
  k.limb(L.chest, L.headC, 0.026, rib, { lod: 1, seg: sg, caps: false, ...O });
  if (near) {
    for (let i = 1; i <= 4; i++) {
      const p0 = add3(lerp3(L.pelvis, L.neckBase, (i - 0.22) / 5), scale3(L.tb.fwd, -0.035));
      const p1 = add3(lerp3(L.pelvis, L.neckBase, (i + 0.22) / 5), scale3(L.tb.fwd, -0.035));
      k.limb(p0, p1, 0.038, i % 2 ? rib : bone, { lod: 0, seg: 4, ...O });
    }
  }

  // 3. Pelvis
  k.limb(L.lHip, L.rHip, 0.048, rib, { lod: 1, seg: sg, caps: near, ...O });
  if (near) {
    for (const [s, hp] of [[1, L.lHip], [-1, L.rHip]]) {
      const wing = add3(add3(hp, scale3(L.tb.up, 0.055)), scale3(L.tb.right, s * 0.025));
      k.limb(hp, wing, 0.042, bone, { lod: 0, seg: 4, rEnd: 0.050, ...O });
    }
  }

  // 4. Ribcage + Clavicles + Sternum + Torn Coat / Role Vest
  const ribLo = lerp3(L.spineMid, L.chest, 0.18);
  const ribHi = lerp3(L.spineMid, L.chest, 0.88);
  if (near) {
    k.limb(add3(L.chest, scale3(L.tb.up, 0.02)), L.lSh, 0.020, bone, { lod: 0, seg: 4, caps: false, ...O });
    k.limb(add3(L.chest, scale3(L.tb.up, 0.02)), L.rSh, 0.020, bone, { lod: 0, seg: 4, caps: false, ...O });
    k.limb(add3(ribLo, scale3(L.tb.fwd, 0.105)), add3(ribHi, scale3(L.tb.fwd, 0.100)), 0.022, rib, { lod: 0, seg: 4, caps: true, ...O });
    const nRibs = 4;
    for (let i = 0; i < nRibs; i++) {
      const t = (i + 0.4) / nRibs;
      const width = 0.125 + Math.sin(t * Math.PI) * 0.032;
      const depth = 0.095 + Math.sin(t * Math.PI) * 0.020;
      const spinePt = lerp3(ribLo, ribHi, t);
      const frontPt = add3(spinePt, scale3(L.tb.fwd, depth));
      for (const s of [-1, 1]) {
        const sidePt = add3(add3(spinePt, scale3(L.tb.right, s * width)), scale3(L.tb.fwd, depth * 0.48));
        k.limb(spinePt, sidePt, 0.015, bone, { lod: 0, seg: 4, caps: false, ...O });
        k.limb(sidePt, frontPt, 0.015, bone, { lod: 0, seg: 4, caps: false, ...O });
      }
    }
  } else if (ch.openJacket) {
    // Compact mid-LOD rib arcs when jacket is open
    for (const t of [0.35, 0.72]) {
      const spinePt = add3(lerp3(ribLo, ribHi, t), scale3(L.tb.fwd, 0.04));
      k.limb(add3(spinePt, scale3(L.tb.right, -0.13)), add3(spinePt, scale3(L.tb.right, 0.13)), 0.022, bone, { lod: 1, seg: 4, caps: false, ...O });
    }
  }

  let torsoR = 0.122;
  if (ch.openJacket) {
    k.limb(add3(L.spineMid, scale3(L.tb.fwd, -0.05)), add3(L.chest, scale3(L.tb.fwd, -0.05)), 0.105, ch.coat, { lod: 1, seg: near ? 5 : 4, caps: near, rEnd: 0.125, ...O });
    if (near) {
      const shMidL = lerp3(L.lSh, L.pelvis, 0.35), shMidR = lerp3(L.rSh, L.pelvis, 0.35);
      k.limb(add3(L.lSh, scale3(L.tb.fwd, -0.02)), add3(shMidL, scale3(L.tb.right, 0.04)), 0.062, ch.coat, { lod: 0, seg: 4, rEnd: 0.048, ...O });
      k.limb(add3(L.rSh, scale3(L.tb.fwd, -0.02)), add3(shMidR, scale3(L.tb.right, -0.04)), 0.062, ch.coat, { lod: 0, seg: 4, rEnd: 0.048, ...O });
    }
  } else {
    torsoR = 0.128;
    k.limb(add3(lerp3(L.spineMid, L.chest, 0.45), scale3(L.tb.fwd, -0.01)), L.chest, 0.115, ch.coat, { lod: 1, seg: near ? 5 : 4, caps: near, rEnd: 0.130, ...O });
  }
  drawRoleVestAndBelt(k, L, ch, torsoR, 0.115, near);

  // 5. Legs
  const drawLeg = (hip, knee, ankle, toe, hasCloth, hasBoot) => {
    if (near && hasCloth) {
      k.limb(hip, lerp3(hip, knee, 0.72), 0.046, ch.pants, { lod: 0, seg: 5, caps: true, rEnd: 0.038, ...O });
      k.limb(lerp3(hip, knee, 0.65), knee, 0.028, bone, { lod: 0, seg: 4, caps: false, ...O });
    } else {
      k.limb(hip, knee, hasCloth ? 0.042 : 0.028, hasCloth ? ch.pants : bone, { lod: 1, seg: 4, caps: false, rEnd: 0.026, ...O });
    }
    if (near) k.ball(knee, 0.029, rib, { lod: 0, detail: 0, ...O });
    k.limb(knee, ankle, 0.024, bone, { lod: 1, seg: 4, caps: false, rEnd: 0.020, ...O });
    if (hasBoot) drawBoot(k, ankle, toe, ch.bootMat, near);
    else drawBareSkeletalFoot(k, ankle, toe, bone, rib, near);
  };
  drawLeg(L.lHip, L.lKnee, L.lAnkle, L.lToe, ch.tornSide > 0, !ch.missingShoe);
  drawLeg(L.rHip, L.rKnee, L.rAnkle, L.rToe, ch.tornSide < 0 || !ch.missingShoe, true);

  // 6. Arms
  const drawArm = (sh, elb, wri, handEnd, hasSleeve) => {
    if (near) k.ball(sh, 0.027, rib, { lod: 0, detail: 0, ...O });
    if (near && hasSleeve) {
      k.limb(sh, lerp3(sh, elb, 0.65), 0.040, ch.coat, { lod: 0, seg: 5, caps: true, rEnd: 0.034, ...O });
      k.limb(lerp3(sh, elb, 0.55), elb, 0.022, bone, { lod: 0, seg: 4, caps: false, ...O });
    } else {
      k.limb(sh, elb, hasSleeve ? 0.036 : 0.022, hasSleeve ? ch.coat : bone, { lod: 1, seg: 4, caps: false, rEnd: 0.020, ...O });
    }
    if (near) {
      k.ball(elb, 0.023, rib, { lod: 0, detail: 0, ...O });
      const fDir = norm3(sub3(wri, elb));
      const fOff = scale3(norm3(cross3(fDir, [0, 1, 0])), 0.012);
      k.limb(add3(elb, fOff), add3(wri, fOff), 0.014, bone, { lod: 0, seg: 4, caps: false, ...O });
      k.limb(sub3(elb, fOff), sub3(wri, fOff), 0.013, rib, { lod: 0, seg: 4, caps: false, ...O });
      const hDir = norm3(sub3(handEnd, wri));
      const hSide = norm3(cross3([0, 1, 0], hDir));
      k.limb(add3(lerp3(wri, handEnd, 0.28), scale3(hSide, -0.022)), add3(lerp3(wri, handEnd, 0.28), scale3(hSide, 0.022)), 0.016, rib, { lod: 0, seg: 4, ...O });
      for (const f of [-1, 0, 1]) {
        const f0 = add3(lerp3(wri, handEnd, 0.35), scale3(hSide, f * 0.018));
        const f1 = add3(handEnd, scale3(hSide, f * 0.028));
        k.limb(f0, f1, 0.011, bone, { lod: 0, seg: 4, caps: false, ...O });
      }
    } else {
      k.limb(elb, wri, 0.020, bone, { lod: 1, seg: 4, caps: false, ...O });
    }
  };
  drawArm(L.lSh, L.lElb, L.lWri, L.lHandEnd, ch.openJacket);
  drawArm(L.rSh, L.rElb, L.rWri, L.rHandEnd, ch.openJacket || ch.tornSide < 0);

  // 7. Support obstacle + Backpack + Knocked-off hat + Dropped prop + Stray shoe
  drawSupportObstacle(k, L.support, ch.packMat, near);
  drawBackpack(k, L, ch, near);
  if (ch.hatOff) drawKnockedOffHat(k, L, ch, near);
  if (ch.hasProp) drawDroppedProp(k, L.propAt, L.propYaw, ch.propKind, near);
  if (ch.missingShoe && near && L.strayBoot) {
    drawBoot(k, L.strayBoot[0], L.strayBoot[1], ch.bootMat, false);
  }
}

function drawCorpse(k, L, ch, near) {
  const skin = 'stone';
  const basis = makeBasis(L.headAng[0], L.headAng[1], L.headAng[2]);
  const sg = near ? 5 : 4;

  // 1. Head + neck + hair + closed eyes + headwear
  k.ball(L.headC, 0.172, skin, { lod: 1, detail: 1, squash: [0.96, 1.0, 1.02], ...O });
  k.limb(L.neckBase, L.headC, 0.054, skin, { lod: 1, seg: 4, caps: false, ...O });
  if (ch.hatKind === 'none' || ch.hatOff) {
    k.ball(toWorld(L.headC, basis, 0, 0.055, -0.045), 0.145, ch.hairMat, { lod: 1, detail: 0, ...O });
  } else {
    drawHeadwear(k, L.headC, basis, ch, near);
  }
  if (near) {
    for (const s of [-1, 1]) {
      const eIn = toWorld(L.headC, basis, s * 0.032, 0.015, 0.155);
      const eOut = toWorld(L.headC, basis, s * 0.076, 0.010, 0.142);
      k.limb(eIn, eOut, 0.011, 'gun_black', { lod: 0, seg: 4, caps: false, ...O });
      k.ball(toWorld(L.headC, basis, s * 0.162, -0.01, -0.01), 0.026, skin, { lod: 0, detail: 0, ...O });
    }
    k.ball(toWorld(L.headC, basis, 0, -0.02, 0.168), 0.024, skin, { lod: 0, detail: 0, ...O });
  }

  // 2. Sculpted Torso + jacket lapels + collar + role vest + belt
  const torsoMat = (near && ch.openJacket) ? ch.shirt : ch.coat;
  k.limb(L.pelvis, L.chest, 0.132, torsoMat, { lod: 1, seg: near ? 6 : 5, caps: near, rEnd: 0.145, ...O });
  k.limb(L.lHip, L.rHip, 0.072, ch.pants, { lod: 1, seg: 4, caps: near, ...O });
  if (near && ch.openJacket) {
    const flL0 = add3(L.pelvis, scale3(L.tb.right, 0.08)), flL1 = add3(L.lSh, scale3(L.tb.right, -0.04));
    const flR0 = add3(L.pelvis, scale3(L.tb.right, -0.08)), flR1 = add3(L.rSh, scale3(L.tb.right, 0.04));
    k.limb(flL0, flL1, 0.074, ch.coat, { lod: 0, seg: 4, rEnd: 0.080, ...O });
    k.limb(flR0, flR1, 0.074, ch.coat, { lod: 0, seg: 4, rEnd: 0.080, ...O });
    k.limb(add3(L.pelvis, scale3(L.tb.fwd, -0.04)), add3(L.chest, scale3(L.tb.fwd, -0.04)), 0.125, ch.coat, { lod: 0, seg: 5, rEnd: 0.138, ...O });
  }
  if (near) {
    k.limb(add3(L.lSh, scale3(L.tb.right, -0.08)), add3(L.neckBase, scale3(L.tb.fwd, 0.03)), 0.036, ch.coat, { lod: 0, seg: 4, ...O });
    k.limb(add3(L.rSh, scale3(L.tb.right, 0.08)), add3(L.neckBase, scale3(L.tb.fwd, 0.03)), 0.036, ch.coat, { lod: 0, seg: 4, ...O });
  }
  drawRoleVestAndBelt(k, L, ch, 0.142, 0.120, near);

  // 3. Legs
  const drawLeg = (hip, knee, ankle, toe, hasBoot) => {
    k.limb(hip, knee, 0.068, ch.pants, { lod: 1, seg: sg, caps: false, rEnd: 0.056, ...O });
    k.limb(knee, ankle, 0.055, ch.pants, { lod: 1, seg: sg, caps: false, rEnd: 0.044, ...O });
    if (near) {
      k.ball(knee, 0.056, ch.pants, { lod: 0, detail: 0, ...O });
      k.ball(ankle, 0.044, 'paper', { lod: 0, detail: 0, ...O });
    }
    drawBoot(k, ankle, toe, hasBoot ? ch.bootMat : 'paper', near);
  };
  drawLeg(L.lHip, L.lKnee, L.lAnkle, L.lToe, !ch.missingShoe);
  drawLeg(L.rHip, L.rKnee, L.rAnkle, L.rToe, true);

  // 4. Arms
  const drawArm = (sh, elb, wri, handEnd) => {
    if (near) k.ball(sh, 0.055, ch.coat, { lod: 0, detail: 0, ...O });
    k.limb(sh, elb, 0.048, ch.coat, { lod: 1, seg: sg, caps: near, rEnd: 0.042, ...O });
    k.limb(elb, wri, 0.042, ch.coat, { lod: 1, seg: sg, caps: near, rEnd: 0.034, ...O });
    if (near) {
      k.ball(lerp3(wri, handEnd, 0.35), 0.036, skin, { lod: 0, detail: 0, ...O });
      k.limb(lerp3(wri, handEnd, 0.35), handEnd, 0.026, skin, { lod: 0, seg: 4, rEnd: 0.018, ...O });
    } else {
      k.limb(wri, handEnd, 0.030, skin, { lod: 1, seg: 4, caps: false, rEnd: 0.020, ...O });
    }
  };
  drawArm(L.lSh, L.lElb, L.lWri, L.lHandEnd);
  drawArm(L.rSh, L.rElb, L.rWri, L.rHandEnd);

  // 5. Support obstacle + Backpack + Knocked-off hat + Dropped prop
  drawSupportObstacle(k, L.support, ch.packMat, near);
  drawBackpack(k, L, ch, near);
  if (ch.hatOff) drawKnockedOffHat(k, L, ch, near);
  if (ch.hasProp) drawDroppedProp(k, L.propAt, L.propYaw, ch.propKind, near);
}

export function build(k, p) {
  const piece = p.piece || 'skeleton_clean';
  const pose = p.pose || 'prone';
  const near = k.lod === 0;
  const ch = sampleCharacter(k, p, pose);
  const L = buildPoseLandmarks(pose, ch);

  if (piece === 'corpse_slump') drawCorpse(k, L, ch, near);
  else drawSkeleton(k, L, ch, near);
}
