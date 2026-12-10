// Item family (kit v2, docs/item-models.md): jerrycan, plastic fuel jug, propane cylinder.
// Frame: held item — origin = grip_r at [0, 0, 0] on the top carry handle / collar lip, +Z forward, +Y up.
export const meta = {
  id: 'fuel_can',
  kit: 2,
  group: 'item',
  title: 'Jerrycan / fuel can / gas bottle',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['jerrycan', 'plastic_can', 'propane'] },
    state: { list: ['full', 'empty', 'dented'] },
  },
  defaults: { variant: 'jerrycan', state: 'full', seed: 1 },
  anchors: ['grip_r', 'spout'],
  samples: [
    { name: 'jerrycan (full)', variant: 'jerrycan', state: 'full', seed: 1 },
    { name: 'plastic can (full)', variant: 'plastic_can', state: 'full', seed: 2 },
    { name: 'propane cylinder (full)', variant: 'propane', state: 'full', seed: 3 },
    { name: 'jerrycan (dented)', variant: 'jerrycan', state: 'dented', seed: 4 },
    { name: 'plastic can (empty)', variant: 'plastic_can', state: 'empty', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const empty = p.state === 'empty';
  const dented = p.state === 'dented';

  const jerryColor = k.pick(['olive', 'plastic_red', 'metal_dark', 'plastic_yellow', 'car_6'], 'jerrycan colour');
  const plasticColor = k.pick(['plastic_red', 'plastic_yellow', 'plastic_red', 'plastic_blue'], 'plastic can colour');
  const propaneColor = k.pick(['plastic_white', 'metal', 'car_3', 'car_2'], 'propane colour');
  const nozzleMat = k.pick(['plastic_yellow', 'plastic_black'], 'plastic nozzle');
  const propCapMat = k.pick(['plastic_red', 'plastic_yellow'], 'propane cap');

  const ctx = { seg, empty, dented, jerryColor, plasticColor, propaneColor, nozzleMat, propCapMat };
  ({ jerrycan, plastic_can, propane })[p.variant]?.(k, p, ctx);
}

// Classic 20 L stamped-steel NATO jerrycan: 0.17 x 0.47 x 0.35 m
function jerrycan(k, p, { seg, empty, dented, jerryColor }) {
  const body = jerryColor;
  const hSeg = k.lod === 0 ? 8 : (k.lod === 1 ? 6 : 4);
  const rSeg = k.lod === 0 ? 6 : 4;
  const caps = k.lod === 0;

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, 1, 0]);

  // Main stamped steel body (6-vert convex side profile extruded across X = 0.15 m)
  // Using rotY: -90 maps profile px -> world +Z, py -> world +Y
  const zFront = dented ? 0.180 : 0.188;
  const yShoulder = dented ? -0.158 : -0.145;
  const bodyPts = [
    [-0.155, -0.460],
    [-0.155, -0.062],
    [-0.135, -0.044],
    [0.062, -0.044],
    [zFront, yShoulder],
    [zFront, -0.460],
  ];
  k.profile([0, 0, 0], bodyPts, 0.150, body, { lod: 2, rotY: -90 });

  // Center carry-handle bar (lod 2 silhouette) + front/rear risers
  const barDrop = dented ? -0.006 : 0;
  k.limb([0, 0, -0.088], [0, barDrop, 0.052], 0.010, body, { lod: 2, seg: hSeg, caps: false });
  k.limb([0, -0.046, -0.105], [0, 0, -0.088], 0.010, body, { lod: 2, seg: hSeg, caps: false });
  k.limb([0, -0.046, 0.062], [0, barDrop, 0.052], 0.010, body, { lod: 2, seg: hSeg, caps: false });

  // Three-bar top handle: outer two bars + cross bridges + side strap legs (lod 1)
  for (const sx of [-0.036, 0.036]) {
    const dy = dented && sx > 0 ? -0.008 : 0;
    k.limb([sx, dy, -0.088], [sx, dy, 0.052], 0.0095, body, { lod: 1, seg: hSeg, caps });
    k.limb([sx, -0.046, -0.105], [sx, dy, -0.088], 0.0095, body, { lod: 1, seg: hSeg, caps: false });
    k.limb([sx, -0.046, 0.062], [sx, dy, 0.052], 0.0095, body, { lod: 1, seg: hSeg, caps: false });
  }
  k.limb([-0.040, 0, -0.088], [0.040, dented ? -0.008 : 0, -0.088], 0.009, body, { lod: 1, seg: rSeg, caps });
  k.limb([-0.040, barDrop, 0.052], [0.040, dented ? -0.008 : 0, 0.052], 0.009, body, { lod: 1, seg: rSeg, caps });

  // Center pinch-weld seam bead around the two stamped steel halves (lod 0)
  if (k.lod === 0) {
    const seam = [
      [-0.157, -0.462], [-0.157, -0.062], [-0.136, -0.042],
      [0.062, -0.042], [zFront + 0.002, yShoulder], [zFront + 0.002, -0.462], [-0.157, -0.462],
    ];
    for (let i = 0; i < seam.length - 1; i++) {
      k.limb([0, seam[i][1], seam[i][0]], [0, seam[i + 1][1], seam[i + 1][0]], 0.006, body, { lod: 0, seg: 6 });
    }
  }

  // Iconic raised X-stamp emboss on both sides (+X and -X)
  for (const s of [-1, 1]) {
    const xRib = s * 0.077;
    const kink = dented && s > 0;
    if (kink) {
      // Buckled X ribs on the dented side with bare-steel/rust crease
      k.limb([xRib, -0.385, -0.072], [xRib - 0.007, -0.280, 0.020], 0.008, 'rust', { lod: 1, seg: rSeg, caps });
      k.limb([xRib - 0.007, -0.280, 0.020], [xRib, -0.175, 0.112], 0.008, body, { lod: 1, seg: rSeg, caps });
      k.limb([xRib, -0.175, -0.072], [xRib - 0.007, -0.280, 0.020], 0.008, body, { lod: 1, seg: rSeg, caps });
      k.limb([xRib - 0.007, -0.280, 0.020], [xRib, -0.385, 0.112], 0.008, 'rust', { lod: 1, seg: rSeg, caps });
    } else {
      k.limb([xRib, -0.385, -0.072], [xRib, -0.175, 0.112], 0.008, body, { lod: 1, seg: rSeg, caps });
      k.limb([xRib, -0.175, -0.072], [xRib, -0.385, 0.112], 0.008, body, { lod: 1, seg: rSeg, caps });
    }
    // Central oval stamp pad + outer perimeter stiffening bead (lod 0)
    k.ball([kink ? xRib - 0.006 : xRib, -0.280, 0.020], 0.024, body, { lod: 0, squash: [0.35, 1.0, 0.85] });
    for (const [y0, z0, y1, z1] of [
      [-0.415, -0.105, -0.415, 0.135],
      [-0.145, -0.105, -0.145, 0.060],
      [-0.415, -0.105, -0.145, -0.105],
      [-0.415, 0.135, -0.195, 0.135],
    ]) {
      k.limb([s * 0.076, y0, z0], [s * 0.076, y1, z1], 0.0045, body, { lod: 0, seg: 4 });
    }
  }

  // Bottom skid runners (bare metal scuffs when empty or dented)
  const runnerMat = dented ? 'rust' : (empty ? 'metal' : body);
  for (const sx of [-0.068, 0.068]) {
    k.limb([sx, -0.458, -0.145], [sx, -0.458, zFront - 0.008], 0.005, runnerMat, { lod: 0, seg: 6 });
  }
  if (dented) {
    // Crushed / scraped corner edge along front-right vertical bead
    k.limb([0.070, -0.450, zFront - 0.006], [0.066, yShoulder - 0.015, zFront - 0.006], 0.0065, 'rust', { lod: 1, seg: rSeg, caps });
  }

  // Angled filler spout neck on the recessed front shoulder
  const spSeg = k.lod === 0 ? 10 : (k.lod === 1 ? 6 : 4);
  k.limb([0, -0.112, 0.120], [0, -0.048, 0.148], 0.022, body, { lod: 2, seg: spSeg, rEnd: 0.024 });
  k.limb([0, -0.056, 0.144], [0, -0.046, 0.149], 0.027, 'metal_dark', { lod: 1, seg: spSeg, caps });

  k.point('spout', [0, -0.044, 0.150], [0, 1, 0]);

  // Hinged cam-lock cap
  k.joint('cap', { pivot: [0, -0.046, 0.122], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 115, rest: empty ? 95 : 0 }, () => {
    k.limb([0, -0.046, 0.122], [0, -0.038, 0.144], 0.006, body, { lod: 1, seg: rSeg, caps: false });
    k.limb([0, -0.048, 0.148], [0, -0.033, 0.154], 0.027, body, { lod: 1, seg: spSeg });
    k.limb([0, -0.032, 0.154], [0, -0.040, 0.180], 0.006, 'metal', { lod: 0, seg: 6 });
    k.limb([-0.014, -0.044, 0.170], [0.014, -0.044, 0.170], 0.0035, 'metal', { lod: 0, seg: 6 });
  });
}

// Blow-molded plastic fuel jug: 0.20 x 0.30 x 0.32 m
function plastic_can(k, p, { seg, empty, dented, plasticColor, nozzleMat }) {
  const body = plasticColor;
  const hSeg = k.lod === 2 ? 4 : Math.min(seg, 8);

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, 1, 0]);

  // Blow-molded jug body (6-vert side profile extruded across X = 0.172 m)
  const bodyPts = [
    [-0.145, -0.286],
    [-0.145, -0.072],
    [-0.120, -0.050],
    [0.038, -0.050],
    [0.145, -0.122],
    [0.145, -0.286],
  ];
  k.profile([0, 0, 0], bodyPts, 0.172, body, { lod: 2, rotY: -90 });

  // Integral top carry handle
  k.limb([0, 0, -0.085], [0, dented ? -0.004 : 0, 0.028], 0.014, body, { lod: 2, seg: hSeg, caps: false });
  k.limb([0, -0.052, -0.108], [0, 0, -0.085], 0.015, body, { lod: 2, seg: hSeg, caps: false });
  k.limb([0, -0.052, 0.038], [0, dented ? -0.004 : 0, 0.028], 0.015, body, { lod: 2, seg: hSeg, caps: false });

  // Rounded blow-molded corner pillars & side grip ribs (lod 1)
  for (const sx of [-0.084, 0.084]) {
    k.limb([sx, -0.278, -0.136], [sx, -0.078, -0.136], 0.014, body, { lod: 1, seg: 6 });
    k.limb([sx, -0.278, 0.136], [sx, -0.130, 0.136], 0.014, body, { lod: 1, seg: 6 });
    k.limb([sx, -0.185, -0.134], [sx, -0.185, 0.134], 0.012, body, { lod: 1, seg: 6 });
  }
  k.limb([-0.084, -0.276, -0.136], [0.084, -0.276, -0.136], 0.012, body, { lod: 0, seg: 6 });
  k.limb([-0.084, -0.276, 0.136], [0.084, -0.276, 0.136], 0.012, body, { lod: 0, seg: 6 });

  // Side fuel-level sight strip on +X (shows liquid_fuel when not empty)
  k.limb([0.090, -0.245, -0.025], [0.090, -0.110, -0.025], 0.011, 'glass_clear', { lod: 0, seg: 8 });
  k.limb([0.090, -0.250, -0.025], [0.090, -0.242, -0.025], 0.013, 'plastic_black', { lod: 0, seg: 8 });
  k.limb([0.090, -0.113, -0.025], [0.090, -0.105, -0.025], 0.013, 'plastic_black', { lod: 0, seg: 8 });
  if (!empty) {
    k.limb([0.089, -0.242, -0.025], [0.089, -0.125, -0.025], 0.008, 'liquid_fuel', { lod: 0, seg: 6 });
  }

  // Rear vent cap
  k.limb([0, -0.056, -0.126], [0, -0.032, -0.126], 0.011, nozzleMat, { lod: 1, seg: 8 });

  // Dented buckle crease on plastic wall
  if (dented) {
    k.limb([0.082, -0.250, 0.045], [0.086, -0.145, 0.105], 0.010, 'plastic_white', { lod: 1, seg: 6 });
    k.limb([0.084, -0.245, 0.040], [0.088, -0.150, 0.100], 0.007, 'soot', { lod: 0, seg: 6 });
  }

  // Angled filler spout nozzle + threaded base collar
  k.limb([0, -0.114, 0.108], [0, -0.090, 0.126], 0.026, nozzleMat, { lod: 1, seg: Math.min(seg, 10) });
  k.limb([0, -0.112, 0.110], [0, -0.034, 0.168], 0.020, nozzleMat, { lod: 2, seg: k.lod === 2 ? 4 : Math.min(seg, 10), rEnd: 0.014 });

  k.point('spout', [0, -0.030, 0.170], [0, 1, 0]);

  // Hinged tethered spout cap
  k.joint('cap', { pivot: [0, -0.044, 0.146], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 125, rest: empty ? 105 : 0 }, () => {
    k.limb([0, -0.050, 0.140], [0, -0.034, 0.168], 0.005, nozzleMat, { lod: 0, seg: 6 });
    k.limb([0, -0.038, 0.165], [0, -0.022, 0.177], 0.018, nozzleMat, { lod: 1, seg: Math.min(seg, 10) });
    k.limb([0, -0.022, 0.177], [0, -0.014, 0.158], 0.005, nozzleMat, { lod: 0, seg: 6 });
  });
}

// Steel LPG / propane cylinder: 0.30 x 0.58 x 0.30 m
function propane(k, p, { seg, empty, dented, propaneColor, propCapMat }) {
  const cz = -0.098; // cylinder centered behind the front collar handhold [0, 0, 0]
  const body = propaneColor;
  const footMat = empty || dented ? 'rust' : body;
  const cSeg = k.lod === 2 ? 8 : seg;
  const rSeg = k.lod === 0 ? 6 : 4;
  const caps = k.lod === 0;

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Cylindrical steel tank body (lod 2)
  k.limb([0, -0.515, cz], [0, -0.175, cz], 0.148, body, { lod: 2, seg: cSeg });
  // Smooth hemispherical upper dome (lod 2)
  k.ball([0, -0.175, cz], 0.148, body, { lod: 2, squash: [1, 0.52, 1], detail: k.lod === 0 ? 1 : 0 });
  // Base foot ring (lod 2)
  k.limb([0, -0.569, cz], [0, -0.505, cz], 0.112, footMat, { lod: 2, seg: k.lod === 2 ? 6 : seg, caps: false });

  // Center welded belly seam + lower dome / foot rim (lod 0/1)
  k.cyl([0, -0.350, cz], 0.150, 0.010, body, { lod: 0, seg: 16 });
  k.ball([0, -0.505, cz], 0.144, body, { lod: 0, squash: [1, 0.35, 1], detail: 0 });
  if (k.lod === 0) {
    const N = 12, rF = 0.110;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      k.limb(
        [rF * Math.cos(a0), -0.566, cz + rF * Math.sin(a0)],
        [rF * Math.cos(a1), -0.566, cz + rF * Math.sin(a1)],
        0.007, footMat, { lod: 0, seg: 6 },
      );
    }
  }

  // Upper protective steel collar with front & rear carry-handle cutouts (lod 1)
  k.limb([0, -0.110, cz], [0, -0.078, cz], 0.098, body, { lod: 1, seg: k.lod === 0 ? 12 : 8, caps: false });
  const colN = k.lod === 0 ? 12 : 6, rC = 0.098;
  for (let i = 0; i < colN; i++) {
    const a0 = (i / colN) * Math.PI * 2, a1 = ((i + 1) / colN) * Math.PI * 2;
    const y0 = dented && Math.cos(a0) > 0.3 ? -0.010 : 0;
    const y1 = dented && Math.cos(a1) > 0.3 ? -0.010 : 0;
    k.limb(
      [rC * Math.sin(a0), y0, cz + rC * Math.cos(a0)],
      [rC * Math.sin(a1), y1, cz + rC * Math.cos(a1)],
      0.011, body, { lod: 1, seg: rSeg, caps },
    );
  }
  // Side collar shields (leaving +Z and -Z handhold slots wide open)
  for (const ang of [65, 90, 115, -65, -90, -115]) {
    const rad = (ang * Math.PI) / 180;
    const x = rC * Math.sin(rad), z = cz + rC * Math.cos(rad);
    k.limb([x, -0.086, z], [x, 0, z], 0.018, body, { lod: 1, seg: rSeg, caps: false });
  }
  for (const ang of [50, 78, 102, 130, -50, -78, -102, -130]) {
    const rad = (ang * Math.PI) / 180;
    const x = rC * Math.sin(rad), z = cz + rC * Math.cos(rad);
    k.limb([x, -0.086, z], [x, 0, z], 0.014, body, { lod: 0, seg: 6, caps: false });
  }

  // Brass OPD valve + 3-lobed triangular handwheel inside the collar
  k.cyl([0, -0.105, cz], 0.019, 0.048, 'brass', { lod: 1, seg: 6 });
  k.limb([0, -0.076, cz], [0, -0.070, cz + 0.048], 0.013, 'brass', { lod: 1, seg: rSeg, caps });
  k.limb([0, -0.058, cz], [0, -0.030, cz], 0.008, 'brass', { lod: 1, seg: rSeg, caps: false });
  k.cyl([0, -0.033, cz], 0.014, 0.010, 'gun_black', { lod: 1, seg: 6 });
  const rW = 0.038;
  for (let i = 0; i < 3; i++) {
    const a0 = (i / 3) * Math.PI * 2, a1 = ((i + 1) / 3) * Math.PI * 2;
    const p0 = [rW * Math.sin(a0), -0.026, cz + rW * Math.cos(a0)];
    const p1 = [rW * Math.sin(a1), -0.026, cz + rW * Math.cos(a1)];
    k.limb([0, -0.026, cz], p0, 0.005, 'gun_black', { lod: 0, seg: 6 });
    k.limb(p0, p1, 0.006, 'gun_black', { lod: 1, seg: rSeg, caps });
  }

  // Wear / dent marks
  if (empty) {
    k.limb([0.145, -0.350, cz - 0.040], [0.145, -0.350, cz + 0.040], 0.007, 'soot', { lod: 0, seg: 6 });
  }
  if (dented) {
    k.limb([0.132, -0.380, cz + 0.025], [0.132, -0.230, cz + 0.055], 0.015, 'rust', { lod: 1, seg: rSeg, caps });
    k.ball([0.134, -0.305, cz + 0.040], 0.028, 'metal_dark', { lod: 0, squash: [0.35, 1.3, 0.9] });
  }

  k.point('spout', [0, -0.068, cz + 0.052], [0, 1, 0]);

  // Hinged protective valve outlet cap
  k.joint('cap', { pivot: [0, -0.055, cz + 0.042], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: empty ? 95 : 0 }, () => {
    k.limb([0, -0.055, cz + 0.042], [0, -0.070, cz + 0.052], 0.005, propCapMat, { lod: 0, seg: 6 });
    k.limb([0, -0.070, cz + 0.046], [0, -0.070, cz + 0.062], 0.016, propCapMat, { lod: 1, seg: Math.min(seg, 6) });
    k.limb([0, -0.070, cz + 0.062], [0, -0.050, cz + 0.064], 0.005, propCapMat, { lod: 0, seg: 6 });
  });
}
