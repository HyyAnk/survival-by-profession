// Ground fixture (kit v2, docs/item-models.md): Hospital IV drip stand on a 5-caster star base.
// Frame: ground fixture — origin = [0, 0, 0] centre of the footprint on y = 0, front faces +Z, +X = right seen from front.
export const meta = {
  id: 'iv_stand',
  kit: 2,
  group: 'fixture',
  title: 'IV drip stand',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['iv_stand'] },
    state: { list: ['new', 'worn'] },
    fill: { min: 0.2, max: 0.95, step: 0.05 },
  },
  defaults: { variant: 'iv_stand', state: 'new', fill: 0.8, seed: 1 },
  anchors: ['push', 'bag_hook'],
  samples: [
    { name: 'IV stand (new, full bag)', variant: 'iv_stand', state: 'new', fill: 0.85, seed: 1 },
    { name: 'IV stand (new, half bag)', variant: 'iv_stand', state: 'new', fill: 0.45, seed: 2 },
    { name: 'IV stand (worn, depleted)', variant: 'iv_stand', state: 'worn', fill: 0.25, seed: 3 },
    { name: 'IV stand (worn, alt finish)', variant: 'iv_stand', state: 'worn', fill: 0.3, seed: 4 },
  ],
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function build(k, p) {
  const seg = [10, 6, 4][k.lod];
  const near = k.lod === 0;
  const worn = p.state === 'worn';
  const fill = clamp(p.fill ?? 0.8, 0.2, 0.95);

  // Seeded choices made identically across all LODs before any LOD branching
  const bagBandPick = k.pick(['plastic_blue', 'plastic_green', 'plastic_white'], 'bag band');
  const knobPick = k.pick(['plastic_black', 'plastic_blue'], 'clamp knob');
  const hubPick = k.pick(['metal_dark', 'chrome'], 'base hub');
  const swivelBias = k.pick([0.22, -0.26, 0.16], 'caster swivel');

  const metalMat = worn ? 'metal' : 'chrome';
  const hubMat = worn ? 'metal_dark' : hubPick;
  const tireMat = worn ? 'soot' : 'tire';
  const knobMat = worn ? 'plastic_black' : knobPick;
  const bagBandMat = worn ? 'tan' : bagBandPick;

  // 1. 5-spoke star base resting on 5 twin-wheel swivel casters (lo[1] = 0.000)
  const rLeg = 0.228;
  const wR = 0.022; // wheel radius -> wheel center at y = 0.022 touches floor y = 0

  k.cyl([0, 0.062, 0], 0.044, 0.040, hubMat, { lod: 1, seg });
  k.cyl([0, 0.102, 0], 0.036, 0.034, knobMat, { lod: 1, rTop: 0.022, seg });
  k.torus([0, 0.082, 0], 0.043, 0.007, 'rubber', { axis: 'y', lod: 0, seg: 12, tubeSeg: 6 });

  if (worn) {
    k.cyl([0, 0.064, 0], 0.0455, 0.012, 'rust', { lod: 0, seg: 10 });
  }

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lx = Math.sin(a) * rLeg;
    const lz = Math.cos(a) * rLeg;

    // Radial star leg (LOD2 silhouette: 5 * 8 = 40 tris)
    k.limb([0, 0.086, 0], [lx, 0.056, lz], 0.014, metalMat, {
      lod: 2,
      seg: k.lod === 2 ? 4 : seg,
      caps: k.lod < 2,
      rEnd: 0.011,
    });

    // Caster socket cuff & worn rust collar (LOD0)
    k.cyl([lx, 0.044, lz], 0.014, 0.026, hubMat, { lod: 0, seg: 8 });
    if (worn && i % 2 === 0) {
      k.limb([lx * 0.42, 0.073, lz * 0.42], [lx * 0.68, 0.065, lz * 0.68], 0.014, 'rust', { lod: 0, seg: 6 });
    }

    // Swiveled twin-wheel caster
    const sa = a + (i % 2 === 0 ? swivelBias : -swivelBias * 1.15);
    const rx = Math.sin(sa);
    const rz = Math.cos(sa);
    const ax = rz;
    const az = -rx;
    const cx = lx + rx * 0.010;
    const cz = lz + rz * 0.010;

    // Swivel stem & trailing fork arm (LOD0)
    k.limb([lx, 0.052, lz], [lx, 0.032, lz], 0.007, 'metal_dark', { lod: 0, seg: 6 });
    k.limb([lx, 0.034, lz], [cx, wR, cz], 0.006, hubMat, { lod: 0, seg: 6 });

    // Twin rolling wheels touching y = 0.000 (LOD1)
    const wSeg = near ? 10 : 5;
    for (const side of [-1, 1]) {
      const inner = side * 0.0055;
      const outer = side * 0.0145;
      k.limb(
        [cx + ax * inner, wR, cz + az * inner],
        [cx + ax * outer, wR, cz + az * outer],
        wR,
        tireMat,
        { lod: 1, seg: wSeg, caps: true }
      );
    }

    // Axle pin & top caster hood (LOD0)
    k.limb([cx - ax * 0.016, wR, cz - az * 0.016], [cx + ax * 0.016, wR, cz + az * 0.016], 0.005, 'metal', { lod: 0, seg: 6 });
    k.ball([cx, wR + 0.014, cz], 0.018, worn ? 'metal_dark' : 'plastic_black', {
      lod: 0,
      squash: [1, 0.55, 1],
      detail: 0,
    });
  }

  // 2. Lower fixed outer mast, rubber push grip & telescoping locking collar
  k.limb([0, 0.088, 0], [0, 1.150, 0], 0.017, metalMat, { lod: 1, seg });

  // Ergonomic push sleeve at chest/grip height ~1.05 m + push anchor
  k.cyl([0, 0.975, 0], 0.021, 0.145, 'rubber', { lod: 1, seg });
  k.cyl([0, 0.970, 0], 0.023, 0.010, knobMat, { lod: 0, seg: 10 });
  k.cyl([0, 1.112, 0], 0.023, 0.010, knobMat, { lod: 0, seg: 10 });
  k.point('push', [0, 1.05, -0.022], [0, 0, 1], { note: 'push grip on lower fixed mast' });

  // Locking clamp collar & side adjustment knob at top of outer mast
  k.cyl([0, 1.135, 0], 0.024, 0.048, knobMat, { lod: 1, seg });
  k.limb([0.020, 1.160, 0], [0.044, 1.160, 0], 0.008, 'metal_dark', { lod: 0, seg: 6 });
  k.limb([0.042, 1.160, 0], [0.058, 1.160, 0], 0.017, knobMat, { lod: 0, seg: 8 });

  if (worn) {
    k.cyl([0, 0.42, 0], 0.0178, 0.036, 'rust', { lod: 0, seg: 8 });
    k.cyl([0, 0.78, 0], 0.0178, 0.026, 'soot', { lod: 0, seg: 8 });
    k.cyl([0, 1.02, 0], 0.0218, 0.042, 'soot', { lod: 0, seg: 8 });
  }

  // 3. Telescoping upper pole (`pole` slide joint) with twin ram's-horn IV hooks + hanging IV bag
  k.joint('pole', { pivot: [0, 1.15, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.45, rest: 0 }, () => {
    // Inner telescoping chrome pole (LOD2 = 8 tris; stays inside outer mast at rest & full extension)
    k.limb([0, 0.088, 0], [0, 1.880, 0], 0.0115, metalMat, {
      lod: 2,
      seg: k.lod === 2 ? 4 : seg,
      caps: k.lod < 2,
    });
    k.ball([0, 1.888, 0], 0.016, knobMat, { lod: 0, squash: [1, 0.75, 1], detail: 0 });

    // Top hook collar & twin crossbar (LOD2 = 8 tris -> total LOD2 = 40 + 8 + 8 = 56 <= 60 tris)
    k.cyl([0, 1.855, 0], 0.019, 0.030, knobMat, { lod: 1, seg });
    k.limb([-0.145, 1.875, 0], [0.145, 1.875, 0], 0.0085, metalMat, {
      lod: 2,
      seg: k.lod === 2 ? 4 : 6,
      caps: k.lod < 2,
    });

    // Twin curved ram's-horn IV hooks (left & right; saddle p3 reaches bag eyelet at LOD1 too)
    for (const sx of [-1, 1]) {
      const p0 = [sx * 0.145, 1.875, 0];
      const p1 = [sx * 0.168, 1.862, 0];
      const p2 = [sx * 0.164, 1.838, 0];
      const p3 = [sx * 0.132, 1.835, 0];
      const p4 = [sx * 0.116, 1.852, 0];
      const hSeg = near ? 8 : 4;
      k.limb(p0, p1, 0.0065, metalMat, { lod: 1, seg: hSeg, caps: near });
      k.limb(p1, p2, 0.0065, metalMat, { lod: 1, seg: hSeg, caps: near });
      k.limb(p2, p3, 0.0062, metalMat, { lod: 1, seg: hSeg, caps: near });
      k.limb(p3, p4, 0.0055, metalMat, { lod: 0, seg: 6 });
      k.ball(p4, 0.008, knobMat, { lod: 0, detail: 0 });
    }

    // Bag hook anchor at the right ram's-horn saddle
    const bx = 0.132;
    k.point('bag_hook', [bx, 1.838, 0], [0, -1, 0], { note: 'right IV bag suspension hook' });

    // Hanging IV fluid bag (right hook) + drip chamber + flexible tubing
    k.limb([bx, 1.838, 0], [bx, 1.790, 0], 0.004, 'plastic_white', { lod: 1, seg: 6 });
    k.box([bx, 1.778, 0], [0.090, 0.016, 0.012], 'plastic_white', { lod: 1 });

    // Outer clear translucent pouch (worn = deflated/cloudy flatter pouch)
    const bagZ = worn ? 0.17 : 0.30;
    k.ball([bx, 1.678, 0], 0.094, 'glass_clear', {
      lod: 1,
      squash: [0.62, 1.06, bagZ],
      detail: near ? 1 : 0,
    });

    // Internal saline fluid (new = bright clear fluid per fill; worn = low cloudy residual pool)
    const effFill = worn ? clamp(fill * 0.28, 0.16, 0.30) : fill;
    const fluidY = 1.678 - (1 - effFill) * 0.068;
    k.ball([bx, fluidY, 0], 0.075, 'liquid_water', {
      lod: 1,
      squash: [0.58, effFill * 0.96, worn ? 0.13 : 0.24],
      detail: 0,
    });

    // Solid-colour bag label band (no text!)
    k.box([bx, 1.690, 0], [0.064, 0.052, worn ? 0.034 : 0.058], bagBandMat, { lod: 0 });

    // Bottom welded spike port & clear drip chamber
    k.box([bx, 1.565, 0], [0.044, 0.014, 0.014], 'plastic_white', { lod: 0 });
    k.cyl([bx, 1.535, 0], 0.008, 0.032, 'plastic_white', { lod: 0, seg: 8 });
    k.cyl([bx, 1.474, 0], 0.010, 0.061, 'glass_clear', { lod: 1, seg: near ? 8 : 6 });
    k.cyl([bx, 1.475, 0], 0.008, worn ? 0.010 : 0.024, 'liquid_water', { lod: 0, seg: 8 });

    // Flexible IV drip tubing loop & roller clamp (LOD0)
    const tubePts = worn
      ? [[bx, 1.474, 0], [bx - 0.015, 1.36, 0.025], [0.075, 1.24, 0.045], [0.035, 1.14, 0.032], [0.020, 1.22, -0.018]]
      : [[bx, 1.474, 0], [bx - 0.012, 1.36, 0.022], [0.065, 1.23, 0.038], [0.024, 1.15, 0.026], [0.016, 1.28, -0.016]];
    for (let i = 0; i < tubePts.length - 1; i++) {
      k.limb(tubePts[i], tubePts[i + 1], 0.004, worn ? 'tan' : 'glass_clear', { lod: 0, seg: 6 });
    }
    k.box([0.095, 1.30, 0.030], [0.018, 0.034, 0.016], bagBandMat, { lod: 0 });
  });
}
