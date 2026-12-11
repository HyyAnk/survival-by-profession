// Weapon / tool family (kit v2, docs/item-models.md): pipe wrench, spanner, wheel brace, impact wrench.
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = pointing direction, +Y = up.
export const meta = {
  id: 'wrench',
  kit: 2,
  group: 'weapon',
  title: 'Wrench / spanner / wheel brace family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['pipe_wrench', 'spanner', 'wheel_brace', 'impact_wrench'] },
    state: { list: ['new', 'worn', 'rusty'] },
  },
  defaults: { variant: 'pipe_wrench', state: 'new', seed: 1 },
  anchors: ['grip_r', 'tip', 'strike'],
  samples: [
    { name: 'pipe wrench (new)', variant: 'pipe_wrench', state: 'new', seed: 1 },
    { name: 'spanner (worn)', variant: 'spanner', state: 'worn', seed: 2 },
    { name: 'wheel brace (rusty)', variant: 'wheel_brace', state: 'rusty', seed: 3 },
    { name: 'impact wrench (new)', variant: 'impact_wrench', state: 'new', seed: 4 },
  ],
};

// 15 deg grip rake for impact wrench handle
const RAKE_Y = 0.966;
const RAKE_Z = 0.259;

export function build(k, p) {
  k.ground(-10); // held item: close all undersides below y = 0

  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';
  const rusty = p.state === 'rusty';

  // Seeded finishes (always evaluated outside any k.lod branch)
  const pipePaint = k.pick(['plastic_red', 'plastic_red', 'plastic_orange'], 'pipe wrench paint');
  const impactColor = k.pick(['plastic_yellow', 'plastic_red', 'plastic_blue', 'plastic_green'], 'impact plastic');
  const spannerFinish = k.pick(['chrome', 'metal', 'blade'], 'spanner finish');
  const braceFinish = k.pick(['gun_metal', 'metal', 'metal_dark'], 'brace steel');

  const ctx = {
    seg,
    worn,
    rusty,
    pipeBody: rusty ? 'rust' : pipePaint,
    pipeJaw: rusty ? 'rust' : worn ? 'metal_dark' : 'gun_black',
    pipeNut: rusty ? 'rust' : 'brass',
    spannerMat: rusty ? 'rust' : worn ? 'metal_dark' : spannerFinish,
    braceMat: rusty ? 'rust' : worn ? 'metal_dark' : braceFinish,
    impactPlastic: impactColor,
    impactMetal: rusty ? 'rust' : worn ? 'metal_dark' : 'gun_metal',
    impactSocket: rusty ? 'rust' : 'gun_black',
    edgeMat: rusty ? 'rust' : worn ? 'metal' : 'blade',
  };

  ({ pipe_wrench, spanner, wheel_brace, impact_wrench })[p.variant]?.(k, p, ctx);
}

// Helper: convex 2D side profile in (Z, Y) plane extruded along X (rotY = -90 maps px -> +Z, py -> +Y)
function sideProfile(k, xCenter, ptsZY, widthX, mat, o = {}) {
  return k.profile([xCenter, 0, 0], ptsZY, widthX, mat, { ...o, rotY: -90 });
}

// -----------------------------------------------------------------------------
// 1. PIPE WRENCH: [0.05, 0.13, 0.45]
// Stillson cast I-beam handle, fixed heel jaw, knurled nut, sliding hook jaw at +Z
// -----------------------------------------------------------------------------
function pipe_wrench(k, p, c) {
  const seg = c.seg;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Tapered cast handle + rear hanging boss as one clean convex side profile (z: -0.075 .. +0.285)
  sideProfile(k, 0, [
    [-0.075, -0.015],
    [0.285, -0.020],
    [0.285, 0.020],
    [-0.075, 0.015],
  ], 0.014, c.pipeBody, { lod: 2 });

  // Raised I-beam top & bottom flange ribs (wide enough so ±X faces clear web by 9 mm)
  k.box([0, 0.017, 0.105], [0.032, 0.008, 0.340], c.pipeBody, { lod: 1 });
  k.box([0, -0.025, 0.105], [0.032, 0.008, 0.340], c.pipeBody, { lod: 1 });

  // Butt hanging eye boss & comfort grip knurling at LOD0
  k.limb([0, 0, -0.075], [0, 0, -0.058], 0.019, c.pipeBody, { lod: 0, seg: 8 });
  k.limb([-0.010, 0, -0.068], [0.010, 0, -0.068], 0.006, 'gun_black', { lod: 0, seg: 6 });
  for (const zz of [-0.032, -0.012, 0.008, 0.028]) {
    k.box([0, -0.026, zz], [0.034, 0.052, 0.006], c.worn || c.rusty ? 'soot' : 'rubber', { lod: 0 });
  }

  // Stationary cast head frame / jaw carriage housing with open side window for the knurled nut
  // Rear bridge (z: 0.274 .. 0.290) + front bridge (z: 0.322 .. 0.348) + lower spine
  k.box([0, -0.024, 0.311], [0.034, 0.018, 0.074], c.pipeBody, { lod: 2 });
  k.box([0, -0.006, 0.282], [0.038, 0.042, 0.016], c.pipeBody, { lod: 1 });
  k.box([0, -0.006, 0.335], [0.038, 0.042, 0.026], c.pipeBody, { lod: 2 });
  k.box([0, 0.036, 0.311], [0.036, 0.012, 0.074], c.pipeBody, { lod: 1 });

  // Stationary lower heel jaw (steel insert protruding toward +Z/+Y)
  sideProfile(k, 0, [
    [0.344, 0.002],
    [0.377, 0.012],
    [0.375, 0.040],
    [0.338, 0.034],
  ], 0.024, c.pipeJaw, { lod: 2 });

  // Fixed jaw face serration teeth (LOD0)
  for (let i = 0; i < 4; i++) {
    const zt = 0.346 + i * 0.008;
    k.box([0, 0.035 + i * 0.0012, zt], [0.022, 0.005, 0.004], c.edgeMat, { lod: 0 });
  }

  // Knurled adjusting ring nut clearly visible inside open carriage window
  k.cyl([0, -0.006, 0.306], 0.022, 0.028, c.pipeNut, { lod: 1, seg: Math.min(seg, 12) });
  if (k.lod === 0) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      k.box([Math.sin(a) * 0.022, -0.005, 0.306 + Math.cos(a) * 0.022], [0.0035, 0.025, 0.0035], c.pipeJaw, { lod: 0 });
    }
    // Housing rivets & wear scuffs
    k.limb([-0.020, 0.032, 0.334], [0.020, 0.032, 0.334], 0.003, 'chrome', { lod: 0, seg: 6 });
    if (c.worn) {
      k.box([0, 0.025, 0.14], [0.034, 0.009, 0.09], 'metal', { lod: 0, skip: ['-y'] });
      k.box([0, 0.048, 0.311], [0.036, 0.009, 0.05], 'metal', { lod: 0, skip: ['-y'] });
    } else if (c.rusty) {
      k.box([0, 0.025, 0.16], [0.034, 0.009, 0.09], 'rust', { lod: 0, skip: ['-y'] });
    }
  }

  // Sliding upper hook jaw along threaded shank axis (slightly canted +Y/+Z)
  k.joint('jaw', { pivot: [0, 0.048, 0.304], axis: [0, 0.985, 0.174], kind: 'slide', min: 0, max: 0.038, rest: 0 }, () => {
    // Threaded vertical shank riding through the nut & housing
    k.box([0, -0.022, 0.304], [0.020, 0.105, 0.022], c.pipeJaw, { lod: 2 });

    // Hooked upper jaw overhanging +Z above the heel jaw
    sideProfile(k, 0, [
      [0.294, 0.072],
      [0.375, 0.072],
      [0.372, 0.104],
      [0.302, 0.105],
    ], 0.024, c.pipeJaw, { lod: 2 });

    // Threaded notches along shank back & upper jaw serrations (LOD0)
    if (k.lod === 0) {
      for (let yy = -0.015; yy <= 0.060; yy += 0.008) {
        k.box([0, yy, 0.293], [0.018, 0.0035, 0.004], c.edgeMat, { lod: 0 });
      }
      for (let i = 0; i < 4; i++) {
        const zt = 0.338 + i * 0.009;
        k.box([0, 0.068, zt], [0.022, 0.005, 0.004], c.edgeMat, { lod: 0 });
      }
      if (c.worn) {
        k.box([0, 0.103, 0.335], [0.022, 0.004, 0.040], 'metal', { lod: 0 });
      }
    }
  });

  k.point('tip', [0, 0.055, 0.375], [0, 0, 1]);
  k.point('strike', [0, 0.105, 0.338], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 2. SPANNER: [0.012, 0.05, 0.3]
// Chrome/steel combination wrench: flat ribbed beam, U-shaped open jaw at +Z, ring box-end at -Z
// -----------------------------------------------------------------------------
function spanner(k, p, c) {
  const seg = c.seg;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Flat forged beam (z: -0.052 .. +0.168) — skip ends hidden in ring & jaw to keep LOD2 = 80 tris
  k.box([0, -0.008, 0.058], [0.008, 0.016, 0.220], c.spannerMat, { lod: 2, skip: ['-z', '+z'] });

  // Rounded raised edge ribs along top & bottom of beam (LOD1)
  k.limb([0, 0.008, -0.042], [0, 0.008, 0.150], 0.005, c.spannerMat, { lod: 1, seg: Math.min(seg, 8) });
  k.limb([0, -0.008, -0.042], [0, -0.008, 0.150], 0.005, c.spannerMat, { lod: 1, seg: Math.min(seg, 8) });

  // Open-end U-shaped jaw at +Z (upper and lower forged prongs angled slightly)
  // Upper prong (y: +0.008 .. +0.025, z: +0.150 .. +0.214)
  sideProfile(k, 0, [
    [0.150, 0.008],
    [0.214, 0.013],
    [0.208, 0.025],
    [0.156, 0.024],
  ], 0.010, c.spannerMat, { lod: 2 });

  // Lower prong (y: -0.025 .. -0.008, z: +0.150 .. +0.208)
  sideProfile(k, 0, [
    [0.150, -0.008],
    [0.156, -0.024],
    [0.204, -0.025],
    [0.208, -0.012],
  ], 0.010, c.spannerMat, { lod: 2 });

  // Chamfered jaw inner faces & grip polish scuffs at LOD0
  if (k.lod === 0) {
    k.box([0, 0.011, 0.190], [0.011, 0.004, 0.036], c.edgeMat, { lod: 0 });
    k.box([0, -0.015, 0.186], [0.011, 0.004, 0.034], c.edgeMat, { lod: 0 });
    if (c.worn) {
      k.box([0, -0.002, 0.04], [0.009, 0.006, 0.09], 'metal', { lod: 0 });
    } else if (c.rusty) {
      k.box([0, -0.002, 0.08], [0.009, 0.006, 0.06], 'rust', { lod: 0 });
    }
  }

  // Hollow 6-segment hexagonal ring box-end behind grip_r (center [0, 0, -0.068], radius 0.0185)
  const rRing = 0.0185;
  const rTube = 0.0052;
  const cz = -0.068;
  const N = 6;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2;
    const a1 = ((i + 1) / N) * Math.PI * 2;
    k.limb(
      [0, rRing * Math.sin(a0), cz + rRing * Math.cos(a0)],
      [0, rRing * Math.sin(a1), cz + rRing * Math.cos(a1)],
      rTube,
      c.spannerMat,
      { lod: 2, seg: [10, 6, 4][k.lod], caps: false },
    );
  }
  // Smooth joint spheres & inner 12-point ring teeth detail at LOD1/0
  if (k.lod <= 1) {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      k.ball([0, rRing * Math.sin(a), cz + rRing * Math.cos(a)], rTube, c.spannerMat, { lod: 1, detail: 0 });
    }
  }
  if (k.lod === 0) {
    // Raised forged beam panel (plain solid band, no text) + 12-point inner teeth on ring
    k.box([0, -0.004, 0.055], [0.010, 0.008, 0.115], c.worn ? 'metal' : c.spannerMat, { lod: 0, skip: ['+y', '-y'] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.box([0, (rRing - 0.004) * Math.sin(a), cz + (rRing - 0.004) * Math.cos(a)], [0.008, 0.003, 0.003], c.edgeMat, { lod: 0 });
    }
  }

  k.point('tip', [0, 0.018, 0.214], [0, 0, 1]);
  k.point('strike', [0, 0.025, 0.185], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0.05], [0, 0, 1], { up: [1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 3. WHEEL BRACE: [0.03, 0.07, 0.42]
// Heavy L-shaped steel lug wrench: pry chisel at -Z, long bar, 90-deg bend into deep hex socket
// -----------------------------------------------------------------------------
function wheel_brace(k, p, c) {
  const seg = c.seg;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Main round forged shaft along +Z (z: -0.055 .. +0.285)
  k.limb([0, 0, -0.055], [0, 0, 0.285], 0.0082, c.braceMat, { lod: 2, seg });

  // Flared hubcap pry chisel tip at -Z (z: -0.095 .. -0.050)
  k.profile([0, 0, 0], [
    [-0.050, -0.008],
    [-0.050, 0.008],
    [-0.095, 0.003],
    [-0.095, -0.003],
  ], 0.026, c.edgeMat, { lod: 2, rotY: -90 });

  // Smooth 90-degree forged elbow bend turning upward in +Y at +Z
  k.limb([0, 0, 0.282], [0, 0.012, 0.306], 0.0082, c.braceMat, { lod: 2, seg, caps: false });
  k.limb([0, 0.010, 0.304], [0, 0.032, 0.312], 0.0085, c.braceMat, { lod: 2, seg, caps: false });

  // Deep flared hex lug socket at the top of the L-bend (y: 0.028 .. 0.064, diameter 0.030 m)
  k.cyl([0, 0.028, 0.312], 0.0145, 0.036, c.braceMat, { lod: 2, seg: [12, 8, 6][k.lod], rTop: 0.015 });

  // Chrome socket collar & recessed dark hex bore at LOD1/0
  k.cyl([0, 0.023, 0.312], 0.0105, 0.007, 'chrome', { lod: 1, seg: Math.min(seg, 10), rTop: 0.0148 });
  if (k.lod === 0) {
    k.cyl([0, 0.058, 0.312], 0.009, 0.0065, 'gun_black', { lod: 0, seg: 6 });
    // Knurled rubber grip sleeve rings around grip_r
    for (const zz of [-0.028, -0.010, 0.008, 0.026]) {
      k.limb([0, 0, zz - 0.005], [0, 0, zz + 0.005], 0.0096, c.worn || c.rusty ? 'soot' : 'rubber', { lod: 0, seg: 8 });
    }
    if (c.worn) {
      k.limb([0, 0, 0.14], [0, 0, 0.21], 0.0085, 'metal', { lod: 0, seg: 8 });
    }
  }

  k.point('tip', [0, 0.016, 0.326], [0, 0, 1]);
  k.point('strike', [0, 0.062, 0.312], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 4. IMPACT WRENCH: [0.08, 0.25, 0.25]
// Pistol-shaped cordless power impact gun: plastic body, rubber grip, battery, trigger, anvil + socket
// -----------------------------------------------------------------------------
function impact_wrench(k, p, c) {
  const seg = c.seg;
  k.grip('grip_r', [0, 0, 0], [0, RAKE_Y, RAKE_Z], [0, RAKE_Z, -RAKE_Y]);

  // Pistol grip handle core (raked ~15 deg, y: -0.080 .. +0.052)
  sideProfile(k, 0, [
    [-0.042, -0.080],
    [-0.002, -0.080],
    [0.024, 0.052],
    [-0.020, 0.052],
  ], 0.036, c.impactPlastic, { lod: 2 });

  // Molded rubber overmold panels on grip (LOD1)
  sideProfile(k, 0, [
    [-0.036, -0.066],
    [-0.007, -0.066],
    [0.016, 0.036],
    [-0.014, 0.036],
  ], 0.040, 'rubber', { lod: 1 });

  // Battery foot collar & slide-on cordless battery pack (y: -0.140 .. -0.080)
  k.box([0, -0.082, -0.022], [0.072, 0.014, 0.106], c.impactPlastic, { lod: 1 });
  k.box([0, -0.140, -0.022], [0.078, 0.058, 0.114], 'plastic_black', { lod: 2 });

  // Battery release latches, rubber base pads & LED charge bar (LOD0)
  if (k.lod === 0) {
    k.box([0, -0.106, -0.022], [0.082, 0.014, 0.024], c.impactPlastic, { lod: 0 });
    for (const bz of [-0.062, 0.018]) {
      k.box([0, -0.143, bz], [0.066, 0.004, 0.020], 'rubber', { lod: 0 });
    }
    for (const bx of [-0.014, 0, 0.014]) {
      k.box([bx, -0.115, 0.036], [0.007, 0.005, 0.003], 'plastic_green', { lod: 0 });
    }
    // Lower front LED work light housing above battery foot
    k.box([0, -0.068, 0.024], [0.020, 0.012, 0.020], 'plastic_black', { lod: 0 });
    k.limb([0, -0.062, 0.034], [0, -0.062, 0.036], 0.005, 'lens', { lod: 0, seg: 8 });
  }

  // Upper motor barrel housing (z: -0.068 .. +0.058, y: 0.072, diam ~0.074 m)
  k.limb([0, 0.072, -0.068], [0, 0.072, 0.058], 0.037, c.impactPlastic, { lod: 2, seg: [12, 8, 6][k.lod] });

  // Rear rubber motor cap & side cooling louver vents (LOD1/0)
  k.limb([0, 0.072, -0.074], [0, 0.072, -0.066], 0.033, 'rubber', { lod: 1, seg: Math.min(seg, 10) });
  if (k.lod === 0) {
    for (let i = 0; i < 4; i++) {
      const vz = -0.048 + i * 0.011;
      k.box([0, 0.072, vz], [0.076, 0.026, 0.005], 'plastic_black', { lod: 0 });
    }
    // Forward/reverse selector cross-pin above trigger
    k.box([0, 0.038, 0.014], [0.046, 0.008, 0.008], 'plastic_black', { lod: 0 });
  }

  // Cast metal hammer / anvil nose cone (z: +0.058 .. +0.126)
  k.limb([0, 0.072, 0.058], [0, 0.072, 0.126], 0.036, c.impactMetal, { lod: 2, seg: [12, 8, 6][k.lod], rEnd: 0.023 });
  k.limb([0, 0.072, 0.098], [0, 0.072, 0.118], 0.029, 'rubber', { lod: 1, seg: Math.min(seg, 8), rEnd: 0.026 });

  // 1/2" square drive anvil & heavy deep impact lug socket (z: +0.126 .. +0.178)
  k.box([0, 0.064, 0.130], [0.016, 0.016, 0.014], c.edgeMat, { lod: 1 });
  k.limb([0, 0.072, 0.136], [0, 0.072, 0.178], 0.016, c.impactSocket, { lod: 2, seg: [12, 8, 4][k.lod] });

  if (k.lod === 0) {
    // Friction collar band & recessed hex bore on impact socket
    k.limb([0, 0.072, 0.144], [0, 0.072, 0.150], 0.0166, 'brass', { lod: 0, seg: 10 });
    k.limb([0, 0.072, 0.176], [0, 0.072, 0.179], 0.0095, 'soot', { lod: 0, seg: 6 });
    if (c.worn) {
      k.limb([0, 0.072, 0.065], [0, 0.072, 0.088], 0.035, 'metal', { lod: 0, seg: 8 });
      k.box([0, -0.142, -0.022], [0.080, 0.010, 0.095], 'soot', { lod: 0, skip: ['+y', '-y'] });
    } else if (c.rusty) {
      k.box([0, -0.142, -0.022], [0.080, 0.010, 0.095], 'soot', { lod: 0, skip: ['+y', '-y'] });
    }
  }

  // Trigger guard frame under motor housing (LOD1)
  k.limb([0, 0.038, 0.012], [0, 0.008, 0.018], 0.004, c.impactPlastic, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, 0.008, 0.018], [0, 0.008, 0.052], 0.004, c.impactPlastic, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, 0.008, 0.052], [0, 0.040, 0.056], 0.004, c.impactPlastic, { lod: 1, seg: Math.min(seg, 6) });

  // Trigger hinge joint (pulls backward into handle)
  k.joint('trigger', { pivot: [0, 0.038, 0.024], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 22, rest: 0 }, () => {
    k.box([0, 0.016, 0.028], [0.010, 0.024, 0.012], 'plastic_black', { lod: 1 });
    k.box([0, 0.014, 0.035], [0.010, 0.008, 0.008], 'plastic_red', { lod: 0 });
  });

  k.point('tip', [0, 0.072, 0.178], [0, 0, 1]);
  k.point('strike', [0, 0.109, 0.062], [0, 1, 0]);
  k.point('mount_belt', [0, 0.04, 0.04], [0, 0, 1], { up: [1, 0, 0] });
}
