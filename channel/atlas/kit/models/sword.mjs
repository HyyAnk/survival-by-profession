// Sword / ninja kit (kit v2, docs/item-models.md): katana, saya (scabbard), kunai, shuriken.
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = blade tip / forward, +Y = cutting edge / top.
export const meta = {
  id: 'sword',
  kit: 2,
  group: 'weapon',
  title: 'Sword / ninja kit',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['katana', 'saya', 'kunai', 'shuriken'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'katana', state: 'new', seed: 1 },
  anchors: ['grip_r', 'tip', 'strike'],
  samples: [
    { name: 'katana (new)', variant: 'katana', state: 'new', seed: 1 },
    { name: 'saya scabbard', variant: 'saya', state: 'new', seed: 2 },
    { name: 'kunai', variant: 'kunai', state: 'new', seed: 3 },
    { name: 'shuriken', variant: 'shuriken', state: 'new', seed: 4 },
    { name: 'katana (worn)', variant: 'katana', state: 'worn', seed: 5 },
    { name: 'kunai (worn)', variant: 'kunai', state: 'worn', seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [16, 8, 4][k.lod];
  const worn = p.state === 'worn';

  const bladeMat = worn ? 'metal' : 'blade';
  const spineMat = worn ? 'metal_dark' : 'gun_metal';
  const guardMat = worn ? 'metal_dark' : k.pick(['gun_black', 'brass', 'gun_metal'], 'guard finish');
  const trimMat = worn ? 'metal_dark' : 'brass';
  const wrapPick = k.pick(['gun_black', 'olive', 'leather', 'plastic_red'], 'wrap colour');
  const wrapMat = worn ? (wrapPick === 'gun_black' ? 'soot' : 'canvas') : wrapPick;
  const sayaPick = k.pick(['gun_black', 'car_8', 'olive', 'car_11'], 'saya lacquer');
  const sayaMat = worn ? 'soot' : sayaPick;

  const ctx = { seg, worn, bladeMat, spineMat, guardMat, trimMat, wrapMat, sayaMat };
  ({ katana, saya, kunai, shuriken })[p.variant]?.(k, p, ctx);
}

// Helper: convex side-profile segment in (Z, Y) plane centered at X = 0 (rotY = -90 maps px -> +Z, py -> +Y)
function sideSeg(k, ptsZY, widthX, mat, lod = 2) {
  const zs = ptsZY.map((q) => q[0]), ys = ptsZY.map((q) => q[1]);
  const zc = (Math.min(...zs) + Math.max(...zs)) / 2;
  const yb = Math.min(...ys);
  k.profile([0, yb, zc], ptsZY.map(([z, y]) => [z - zc, y - yb]), widthX, mat, { lod, rotY: -90 });
}

// Katana centerline curve (sori) from guard z0 = 0.060 to tip z1 = 0.810
function katanaCurveY(z) {
  const u = Math.max(0, Math.min(1, (z - 0.060) / 0.750));
  return 0.012 * 4 * u * (1 - u) - 0.005 * u;
}

// -----------------------------------------------------------------------------
// 1. KATANA: [0.075, 0.075, 1.0] — curved blade, round guard, solid-colour wrap
// -----------------------------------------------------------------------------
function katana(k, p, { seg, worn, bladeMat, spineMat, guardMat, trimMat, wrapMat }) {
  // Two-handed grip along the tsuka: grip_r near guard, grip_l near pommel
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, -0.0025, -0.125], [0, 0, 1], [-1, 0, 0]);

  // Tsuka handle core: single solid-colour wrapped grip (-0.184 .. +0.048, gentle curve back to -0.004)
  const hZ0 = -0.184, hZ1 = 0.048;
  k.limb([0, -0.004, hZ0], [0, 0, hZ1], 0.0095, wrapMat, { lod: 2, seg });

  if (k.lod <= 1) {
    // Oval contoured handle thickness (top/bottom lobes in the same solid wrap colour)
    k.limb([0, -0.007, hZ0 + 0.004], [0, -0.003, hZ1 - 0.002], 0.0085, wrapMat, { lod: 1, seg });
    k.limb([0, 0.0005, hZ0 + 0.004], [0, 0.0045, hZ1 - 0.002], 0.0085, wrapMat, { lod: 1, seg });
    // Fuchi (collar before guard) and Kashira (pommel cap)
    k.limb([0, 0.0005, 0.040], [0, 0.0005, 0.052], 0.0115, guardMat, { lod: 1, seg });
    k.limb([0, -0.004, -0.192], [0, -0.004, -0.181], 0.011, guardMat, { lod: 1, seg });
  }

  if (k.lod === 0) {
    // Subtle solid-colour ito cord wrap ribs along the tsuka (same single colour per must_read)
    for (let i = 0; i < 11; i++) {
      const f = (i + 0.5) / 11;
      const zz = -0.174 + f * 0.208;
      const yy = -0.0035 * (1 - f);
      k.limb([0, yy - 0.003, zz], [0, yy - 0.003, zz + 0.007], 0.0092, wrapMat, { lod: 0, seg: 10 });
      k.limb([0, yy + 0.004, zz], [0, yy + 0.004, zz + 0.007], 0.0092, wrapMat, { lod: 0, seg: 10 });
    }
    if (worn) {
      // Scuffed wear spot near right-hand grip
      k.limb([0, 0.001, -0.025], [0, 0.001, 0.012], 0.0102, 'metal_dark', { lod: 0, seg: 8 });
    }
  }

  // Round tsuba guard at z = 0.052 .. 0.0575 (diameter 0.076 m; seg >= 6 at LOD2 keeps X/Y >= 0.065 m)
  const tsubaSeg = [16, 12, 6][k.lod];
  k.limb([0, 0, 0.052], [0, 0, 0.0575], 0.038, guardMat, { lod: 2, seg: tsubaSeg });
  if (k.lod === 0) {
    // Seppa spacer washers on front & back of tsuba + raised rim ring (torus avoids coplanar cap overlap)
    k.limb([0, 0, 0.049], [0, 0, 0.052], 0.0155, trimMat, { lod: 0, seg: 12 });
    k.limb([0, 0, 0.0575], [0, 0, 0.0605], 0.0155, trimMat, { lod: 0, seg: 12 });
    k.torus([0, 0, 0.05475], 0.0365, 0.0022, trimMat, { axis: 'z', lod: 0, seg: 16, tubeSeg: 6 });
  }

  // Habaki blade collar (z = 0.0575 .. 0.086)
  if (k.lod <= 1) {
    sideSeg(k, [
      [0.0575, -0.011],
      [0.086, -0.010],
      [0.086, 0.012],
      [0.0575, 0.012],
    ], 0.009, trimMat, 1);
  }

  // Slightly curved katana blade: 3 profile segments + kissaki point at lod 2 (76 tris total <= 80)
  const zStops = [0.058, 0.290, 0.520, 0.755];
  const halfH = (z) => 0.0105 - 0.0028 * ((z - 0.060) / 0.750);
  for (let i = 0; i < zStops.length - 1; i++) {
    const za = zStops[i], zb = zStops[i + 1];
    const ya = katanaCurveY(za), yb = katanaCurveY(zb);
    const ha = halfH(za), hb = halfH(zb);
    sideSeg(k, [
      [za, ya - ha],
      [zb, yb - hb],
      [zb, yb + hb],
      [za, ya + ha],
    ], 0.0038, bladeMat, 2);

    // Shinogi spine ridge (thicker steel mune on -Y side, lod 1)
    if (k.lod <= 1) {
      sideSeg(k, [
        [za, ya - ha],
        [zb, yb - hb],
        [zb, yb - hb * 0.15],
        [za, ya - ha * 0.15],
      ], 0.0062, spineMat, 1);
    }

    // Honed ha cutting-edge bevel along +Y + worn nicks/patina at lod 0
    if (k.lod === 0) {
      sideSeg(k, [
        [za, ya + ha * 0.35],
        [zb, yb + hb * 0.35],
        [zb, yb + hb + 0.0005],
        [za, ya + ha + 0.0005],
      ], 0.0026, worn ? 'metal' : 'blade', 0);
    }
  }

  // Kissaki swept tip (z = 0.755 .. 0.808, total length -0.192 .. +0.808 = 1.000 m)
  const zK = 0.755, zT = 0.808;
  const yK = katanaCurveY(zK), hK = halfH(zK), yTip = katanaCurveY(zT) - 0.0035;
  sideSeg(k, [
    [zK, yK - hK],
    [zT, yTip],
    [zK, yK + hK],
  ], 0.0036, bladeMat, 2);

  if (k.lod <= 1) {
    sideSeg(k, [
      [zK, yK - hK],
      [zT - 0.012, yTip - 0.002],
      [zK, yK - hK * 0.15],
    ], 0.0056, spineMat, 1);
  }

  if (k.lod <= 1 && worn) {
    // Visible oxidation streaks and dulled edge nicks in worn state
    sideSeg(k, [
      [0.32, katanaCurveY(0.32) - 0.0085],
      [0.44, katanaCurveY(0.44) - 0.0078],
      [0.43, katanaCurveY(0.43) + 0.0015],
      [0.325, katanaCurveY(0.325) + 0.001],
    ], 0.0066, 'rust', 1);
    sideSeg(k, [
      [0.54, katanaCurveY(0.54) + 0.0025],
      [0.585, katanaCurveY(0.585) + 0.0025],
      [0.580, katanaCurveY(0.580) + 0.0086],
      [0.545, katanaCurveY(0.545) + 0.0086],
    ], 0.0042, 'metal_dark', 1);
  }
  if (k.lod === 0 && worn) {
    sideSeg(k, [
      [0.18, katanaCurveY(0.18) + 0.002],
      [0.215, katanaCurveY(0.215) + 0.002],
      [0.212, katanaCurveY(0.212) + 0.0095],
      [0.183, katanaCurveY(0.183) + 0.0095],
    ], 0.0042, 'metal_dark', 0);
  }

  k.point('tip', [0, yTip, zT], [0, 0, 1]);
  k.point('strike', [0, katanaCurveY(0.52) + halfH(0.52), 0.52], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0.04], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_back', [0, 0, 0.36], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.36], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 2. SAYA: [0.04, 0.035, 0.78] — curved lacquered scabbard, kurikata + sageo
// -----------------------------------------------------------------------------
function saya(k, p, { seg, worn, guardMat, trimMat, wrapMat, sayaMat }) {
  // Held near the koiguchi mouth / sageo wrap zone
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  const zStart = -0.125, zEnd = 0.655; // total length = 0.780 m
  const sayaCurveY = (z) => {
    const u = Math.max(0, Math.min(1, (z - zStart) / (zEnd - zStart)));
    return 0.0065 * 4 * u * (1 - u) - 0.003 * u;
  };

  // 4 slightly curved scabbard body segments (lod 2, 0.022 m thick × 0.025 m tall)
  const stops = [zStart, 0.07, 0.27, 0.47, 0.625];
  for (let i = 0; i < stops.length - 1; i++) {
    const za = stops[i], zb = stops[i + 1];
    const ya = sayaCurveY(za), yb = sayaCurveY(zb);
    const ha = 0.0125 - 0.0012 * (i / 4), hb = 0.0125 - 0.0012 * ((i + 1) / 4);
    sideSeg(k, [
      [za, ya - ha],
      [zb, yb - hb],
      [zb, yb + hb],
      [za, ya + ha],
    ], 0.022, sayaMat, 2);

    // Rounded spine & belly edge strips for smooth oval scabbard cross-section at LOD1/0
    if (k.lod <= 1) {
      k.limb([0, ya - ha + 0.003, za], [0, yb - hb + 0.003, zb], 0.008, sayaMat, { lod: 1, seg: Math.min(seg, 8) });
      k.limb([0, ya + ha - 0.003, za], [0, yb + hb - 0.003, zb], 0.008, sayaMat, { lod: 1, seg: Math.min(seg, 8) });
    }
  }

  // Kojiri end cap (z = 0.625 .. 0.655)
  const yC0 = sayaCurveY(0.625), yC1 = sayaCurveY(zEnd);
  sideSeg(k, [
    [0.625, yC0 - 0.011],
    [zEnd, yC1 - 0.0095],
    [zEnd, yC1 + 0.0095],
    [0.625, yC0 + 0.011],
  ], 0.024, trimMat, 2);

  // Sageo solid-colour cord wrap band around the upper scabbard (lod 2 keeps ~0.036 m X width, ~0.031 m Y height)
  const yS = sayaCurveY(0.0);
  k.box([0, yS - 0.0145, 0.0], [0.034, 0.029, 0.056], wrapMat, { lod: 2 });

  // Koiguchi mouth collar + kurikata cord knob on -X side (lod 1/0)
  if (k.lod <= 1) {
    const yM = sayaCurveY(zStart);
    k.box([0, yM - 0.0135, zStart + 0.011], [0.025, 0.027, 0.022], guardMat, { lod: 1 });
    // Kurikata cord cleat protruding on -X side (total X span ~0.039 m)
    k.box([-0.016, yS - 0.006, 0.042], [0.010, 0.013, 0.024], guardMat, { lod: 1 });
    if (worn) {
      k.box([0.0112, sayaCurveY(0.24) - 0.005, 0.24], [0.003, 0.010, 0.065], 'wood_stock', { lod: 1 });
      k.box([-0.0112, sayaCurveY(0.45) - 0.005, 0.45], [0.003, 0.009, 0.050], 'wood_stock', { lod: 1 });
    }
  }

  if (k.lod === 0) {
    // Individual sageo cord ridges (3 bands >= 9 mm inside the outer +/-0.028 faces so zero coplanar faces)
    for (const zz of [-0.015, 0, 0.015]) {
      k.box([0, yS - 0.0155, zz], [0.0355, 0.031, 0.007], wrapMat, { lod: 0 });
    }
    k.box([0, sayaCurveY(zStart) - 0.008, zStart + 0.001], [0.006, 0.016, 0.006], 'screen_off', { lod: 0 });
    k.limb([-0.021, yS, 0.034], [-0.021, yS, 0.050], 0.0032, wrapMat, { lod: 0, seg: 6 });
  }

  k.point('tip', [0, yC1, zEnd], [0, 0, 1]);
  k.point('strike', [0, sayaCurveY(0.32) + 0.014, 0.32], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0.04], [0, 0, 1], { up: [-1, 0, 0] });
  k.point('mount_back', [0, 0, 0.28], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.28], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 3. KUNAI: [0.03, 0.02, 0.24] — leaf throwing dagger with pommel ring
// -----------------------------------------------------------------------------
function kunai(k, p, { seg, worn, bladeMat, spineMat, wrapMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Leaf/diamond throwing blade in XZ plane (z = 0.062 .. 0.175, max X = 0.030 m)
  k.poly([
    [-0.007, 0.062],
    [0.007, 0.062],
    [0.015, 0.088],
    [0.0015, 0.175],
    [-0.0015, 0.175],
    [-0.015, 0.088],
  ], -0.0024, 0.0048, bladeMat, { lod: 2 });

  // Wrapped cylindrical shaft handle (z = -0.036 .. +0.052)
  k.limb([0, 0, -0.036], [0, 0, 0.052], 0.0085, wrapMat, { lod: 2, seg: Math.min(seg, 12) });

  // Pommel ring at the tail (z = -0.065 .. -0.035, 6-seg loop in XZ plane, total length 0.240 m)
  const rZ = -0.050, rRing = 0.0115, rTube = 0.0034, ringN = 6;
  const ringPt = (i) => {
    const a = (i / ringN) * Math.PI * 2;
    return [rRing * Math.sin(a), 0, rZ + rRing * Math.cos(a)];
  };
  for (let i = 0; i < ringN; i++) {
    k.limb(ringPt(i), ringPt(i + 1), rTube, spineMat, { lod: 2, seg: Math.max(4, Math.min(seg, 8)), caps: false });
  }

  // Tapered central diamond ridge along blade + bolster collar at LOD1/0
  if (k.lod <= 1) {
    k.limb([0, 0, 0.048], [0, 0, 0.064], 0.0096, spineMat, { lod: 1, seg: Math.min(seg, 10) });
    // seg: 4 gives a true 4-faceted diamond spine ridge on +Y and -Y (height ~0.015 m)
    k.limb([0, 0, 0.063], [0, 0, 0.173], 0.0072, spineMat, { lod: 1, seg: 4, rEnd: 0.0016 });
  }

  if (k.lod === 0) {
    // Subtle handle wrap cord bands (same solid wrap colour) + pommel neck collar
    k.limb([0, 0, -0.038], [0, 0, -0.032], 0.0092, spineMat, { lod: 0, seg: 8 });
    for (const zz of [-0.024, -0.012, 0.0, 0.012, 0.024, 0.036]) {
      k.limb([0, 0, zz], [0, 0, zz + 0.006], 0.0091, wrapMat, { lod: 0, seg: 8 });
    }
    if (worn) {
      // Oxidation along the blade mid-flat & scuffed wrap collar
      k.limb([0.004, 0.0022, 0.082], [0.002, 0.0018, 0.128], 0.0022, 'rust', { lod: 0, seg: 6 });
      k.limb([0, 0, -0.010], [0, 0, 0.010], 0.0094, 'metal_dark', { lod: 0, seg: 8 });
    }
  }

  k.point('tip', [0, 0, 0.175], [0, 0, 1]);
  k.point('strike', [0, 0.006, 0.115], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0], [0, 0, 1], { up: [-1, 0, 0] });
}

// -----------------------------------------------------------------------------
// 4. SHURIKEN: [0.11, 0.005, 0.11] — 4-point throwing star flat in XZ plane
// -----------------------------------------------------------------------------
function shuriken(k, p, { worn, bladeMat, spineMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, 1, 0]);

  const starMat = worn ? 'metal_dark' : spineMat;
  const edgeMat = worn ? 'metal' : bladeMat;
  const rotPts = (pts, idx) => {
    const fn = [
      ([x, z]) => [x, z],
      ([x, z]) => [z, -x],
      ([x, z]) => [-x, -z],
      ([x, z]) => [-z, x],
    ][idx % 4];
    return pts.map(fn);
  };

  // 4 mitered blades rotated around origin [0, 0] (zero overlap, 64 tris total at LOD2)
  for (let i = 0; i < 4; i++) {
    const chipped = worn && i === 2;
    const bladePts = chipped
      ? [[-0.009, 0.009], [0.009, 0.009], [0.017, 0.017], [0.003, 0.048], [-0.003, 0.050], [-0.017, 0.017]]
      : [[-0.009, 0.009], [0.009, 0.009], [0.017, 0.017], [0, 0.055], [-0.017, 0.017]];
    k.poly(rotPts(bladePts, i), -0.0017, 0.0034, edgeMat, { lod: 2 });

    // Raised inner spine bevel ridge around the central hole at LOD1/0 (total Y = 0.0052 m)
    if (k.lod <= 1) {
      k.poly(rotPts([
        [-0.0085, 0.0095],
        [0.0085, 0.0095],
        [0.014, 0.015],
        [0.0, 0.036],
        [-0.014, 0.015],
      ], i), -0.0026, 0.0052, starMat, { lod: 1 });
    }

    // Raised inner hub collar + worn rust patches at LOD0
    if (k.lod === 0) {
      k.poly(rotPts([
        [-0.0082, 0.009],
        [0.0082, 0.009],
        [0.011, 0.012],
        [-0.011, 0.012],
      ], i), -0.0029, 0.0058, starMat, { lod: 0 });
      if (worn && (i === 0 || i === 3)) {
        k.poly(rotPts([
          [-0.005, 0.015],
          [0.005, 0.015],
          [0.003, 0.029],
          [-0.003, 0.029],
        ], i), -0.0028, 0.0056, 'rust', { lod: 0 });
      }
    }
  }

  k.point('tip', [0, 0, 0.055], [0, 0, 1]);
  k.point('strike', [0, 0.0025, 0.042], [0, 1, 0]);
  k.point('mount_belt', [0, 0, 0], [0, 0, 1], { up: [-1, 0, 0] });
}
