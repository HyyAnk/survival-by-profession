// Held optical items (kit v2, docs/item-models.md): binoculars, collapsible telescope/spyglass, DSLR camera.
// Frame: held item — origin = grip_r at [0, 0, 0], +Z = lens/viewing direction, +Y = up, -Z = eye/eyepiece side.
export const meta = {
  id: 'binoculars',
  kit: 2,
  group: 'item',
  title: 'Binoculars / scope / camera',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['binoculars', 'telescope', 'camera'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'binoculars', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'eye', 'lens'],
  samples: [
    { name: 'binoculars (new)', variant: 'binoculars', state: 'new', seed: 1 },
    { name: 'telescope (new)', variant: 'telescope', state: 'new', seed: 2 },
    { name: 'camera (new)', variant: 'camera', state: 'new', seed: 3 },
    { name: 'binoculars (worn)', variant: 'binoculars', state: 'worn', seed: 4 },
    { name: 'telescope (worn)', variant: 'telescope', state: 'worn', seed: 5 },
    { name: 'camera (worn)', variant: 'camera', state: 'worn', seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: close all undersides
  const seg = [12, 6, 4][k.lod];
  const worn = p.state === 'worn';
  ({ binoculars, telescope, camera })[p.variant]?.(k, p, { seg, worn });
}

// Classic Porro-prism twin-barrel binoculars (~0.17 x 0.06 x 0.15 m)
// Right barrel sits at x = 0 (grip_r = [0, 0, 0]); left barrel at +BSEP (+X = user's left).
function binoculars(k, p, { seg, worn }) {
  const bsep = 0.114, cx = bsep / 2, esep = 0.064;
  const armorPick = k.pick(['rubber', 'olive', 'gun_black', 'tan'], 'armor');
  const armor = worn && armorPick === 'tan' ? 'canvas' : armorPick;
  const metal = worn ? 'metal_dark' : 'gun_metal';
  const trim = worn ? 'metal_dark' : 'brass';

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_l', [bsep, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('eye', [cx, 0, -0.078], [0, 0, -1]);
  k.point('lens', [cx, 0, 0.078], [0, 0, 1]);

  // LOD2 silhouette: central bridge + two stepped Porro prism/objective barrels (56 tris at LOD2)
  k.box([cx, -0.009, -0.016], [0.076, 0.018, 0.032], metal, { lod: 2, skip: ['+x', '-x'] });

  for (const side of [-1, 1]) {
    const bx = side < 0 ? 0 : bsep;
    const ex = cx + (side * esep) / 2;

    // Angled Porro prism housing connecting narrow eyepiece line to wider objective barrel
    k.limb([ex, 0, -0.056], [bx, 0, 0.012], 0.018, armor, { lod: 2, seg, rEnd: 0.0245 });
    // Flared objective barrel bell (ends at +0.071 so recessed lens face reads cleanly in front)
    k.limb([bx, 0, 0.010], [bx, 0, 0.071], 0.0235, armor, { lod: 2, seg, rEnd: 0.0275 });

    // Eyepiece tube + rubber eyecup + visible eyepiece glass at -Z
    k.limb([ex, 0, -0.068], [ex, 0, -0.050], 0.014, metal, { lod: 1, seg });
    k.limb([ex, 0, -0.074], [ex, 0, -0.064], 0.0155, 'rubber', { lod: 1, seg });
    k.limb([ex, 0, -0.076], [ex, 0, -0.072], 0.0115, 'lens', { lod: 1, seg: Math.min(seg, 10) });

    // Front objective lens proud of barrel end, framed by rubber bumper lip
    k.limb([bx, 0, 0.069], [bx, 0, 0.0745], 0.0225, 'lens', { lod: 1, seg });

    // Close-up armor grip ribs, trim rings, eyecup lip, strap lug
    if (k.lod === 0) {
      k.limb([ex, 0, -0.074], [ex, 0, -0.070], 0.0165, 'rubber', { lod: 0, seg });
      k.limb([bx, 0, 0.065], [bx, 0, 0.0715], 0.0282, 'rubber', { lod: 0, seg });
      k.limb([bx, 0, 0.008], [bx, 0, 0.013], 0.0252, trim, { lod: 0, seg });
      for (const zz of [0.020, 0.030, 0.040]) {
        k.limb([bx, 0, zz], [bx, 0, zz + 0.005], 0.0258, 'rubber', { lod: 0, seg });
      }
      // Outer strap lug
      k.limb([bx + side * 0.024, 0.002, -0.010], [bx + side * 0.031, 0.002, -0.010], 0.0035, metal, { lod: 0, seg: 6 });
      if (worn) {
        // Asymmetric outer-edge wear scuffs to bare metal on prism shoulder & front rim
        k.limb([bx + side * 0.006, 0.004, 0.050], [bx + side * 0.006, 0.004, 0.062], 0.0225, 'metal', { lod: 0, seg: 8 });
        k.limb([ex + side * 0.004, 0.005, -0.034], [bx + side * 0.004, 0.004, -0.008], 0.0175, 'metal_dark', { lod: 0, seg: 6 });
      }
    }
  }

  // Central hinge axle, front yoke, ribbed focus wheel
  k.limb([cx, 0, -0.036], [cx, 0, 0.024], 0.008, metal, { lod: 1, seg: Math.min(seg, 8) });
  k.box([cx, -0.007, 0.014], [0.094, 0.014, 0.012], metal, { lod: 1, skip: ['+x', '-x'] });
  k.limb([cx, 0, -0.014], [cx, 0, 0.006], 0.015, 'rubber', { lod: 1, seg });
  if (k.lod === 0) {
    k.limb([cx, 0, 0.006], [cx, 0, 0.011], 0.011, trim, { lod: 0, seg });
    k.limb([cx + 0.032, 0, -0.046], [cx + 0.032, 0, -0.040], 0.0158, 'rubber', { lod: 0, seg: 8 }); // right diopter collar
  }
}

// Brass/metal collapsible spyglass / spotting scope (~0.06 x 0.06 x 0.45 m)
function telescope(k, p, { seg, worn }) {
  const tube = worn ? 'metal_dark' : k.pick(['brass', 'gun_metal', 'metal'], 'tube');
  const collar = worn ? 'metal_dark' : 'brass';
  const wrap = worn ? 'wood_stock' : k.pick(['leather', 'rubber'], 'wrap');
  const s = k.lod === 0 ? 14 : seg;

  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.16], [0, 0, 1], [1, 0, 0]);
  k.point('eye', [0, 0, -0.144], [0, 0, -1]);
  k.point('lens', [0, 0, 0.312], [0, 0, 1]);

  // 5 stepped draw tubes from eyepiece (-0.14) to flared objective hood (+0.31) -> 48 tris at LOD2
  const innerCaps = k.lod < 2;
  k.limb([0, 0, -0.140], [0, 0, -0.075], 0.013, tube, { lod: 2, seg: s, rEnd: 0.0145 });
  k.limb([0, 0, -0.075], [0, 0, -0.015], 0.0185, tube, { lod: 2, seg: s, caps: innerCaps });
  k.limb([0, 0, -0.015], [0, 0, 0.130], 0.023, wrap, { lod: 2, seg: s, caps: innerCaps });
  k.limb([0, 0, 0.130], [0, 0, 0.250], 0.026, tube, { lod: 2, seg: s, caps: innerCaps });
  k.limb([0, 0, 0.250], [0, 0, 0.310], 0.027, tube, { lod: 2, seg: s, rEnd: 0.0295 });

  // Eyepiece rubber cup + front & rear optical lenses
  k.limb([0, 0, -0.142], [0, 0, -0.132], 0.015, 'rubber', { lod: 1, seg: s });
  k.limb([0, 0, -0.139], [0, 0, -0.134], 0.010, 'lens', { lod: 1, seg: Math.min(s, 10) });
  k.limb([0, 0, 0.298], [0, 0, 0.304], 0.0255, 'lens', { lod: 1, seg: s });

  // Brass step collars, knurled focus ring, tripod boss, worn scuffs
  if (k.lod <= 1) {
    for (const [zz, rr] of [[-0.078, 0.0165], [-0.018, 0.0205], [0.126, 0.0245], [0.246, 0.028]]) {
      k.limb([0, 0, zz], [0, 0, zz + 0.008], rr, collar, { lod: 1, seg: s });
    }
  }
  if (k.lod === 0) {
    for (const zz of [0.142, 0.152, 0.162, 0.172]) {
      k.limb([0, 0, zz], [0, 0, zz + 0.005], 0.0272, 'rubber', { lod: 0, seg: s });
    }
    k.box([0, -0.030, 0.085], [0.016, 0.008, 0.022], 'gun_metal', { lod: 0 });
    if (worn) {
      k.limb([0, 0.002, 0.285], [0, 0.002, 0.305], 0.0292, 'metal', { lod: 0, seg: 10 });
      k.limb([0, 0.002, 0.02], [0, 0.002, 0.05], 0.0235, 'rust', { lod: 0, seg: 8 });
    }
  }
}

// DSLR / mirrorless photo camera (~0.13 x 0.10 x 0.12 m)
// Right-hand grip sits at [0, 0, 0]; body extends toward +X (user's left), lens toward +Z.
function camera(k, p, { seg, worn }) {
  const body = worn ? 'metal_dark' : k.pick(['gun_black', 'plastic_black', 'gun_metal'], 'camera body');
  const trim = worn ? 'metal_dark' : k.pick(['chrome', 'metal'], 'trim');
  const ringAccent = worn ? 'metal_dark' : k.pick(['plastic_red', 'brass', 'chrome'], 'lens ring');
  const lx = 0.052, ly = -0.004;

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [-1, 0, 0]);
  k.grip('grip_l', [lx, -0.018, 0.046], [0, 0, 1], [0, -1, 0]);
  k.point('eye', [lx, 0.042, -0.044], [0, 0, -1]);
  k.point('lens', [lx, ly, 0.080], [0, 0, 1]);

  // LOD2 silhouette (56 tris): chamfered camera body, sculpted grip, pentaprism hump, zoom lens barrel
  const bodyPoly = [
    [-0.005, -0.030],
    [0.102, -0.030],
    [0.114, -0.018],
    [0.114, 0.002],
    [0.102, 0.012],
    [-0.005, 0.012],
  ];
  k.poly(bodyPoly, -0.040, 0.072, body, { lod: 2 });
  k.limb([0, -0.038, 0.004], [0, 0.028, 0.002], 0.017, 'rubber', { lod: 2, seg });
  k.frustum([lx, 0.032, -0.010], [0.056, 0.024, 0.044], [0.036, 0.024], body, { lod: 2 });
  k.limb([lx, ly, 0.010], [lx, ly, 0.078], 0.031, 'gun_black', { lod: 2, seg, rEnd: 0.033 });

  // Lens mount, zoom/focus grip rings, front lens glass
  k.limb([lx, ly, 0.010], [lx, ly, 0.018], 0.034, trim, { lod: 1, seg });
  k.limb([lx, ly, 0.025], [lx, ly, 0.047], 0.0338, 'rubber', { lod: 1, seg });
  k.limb([lx, ly, 0.072], [lx, ly, 0.076], 0.027, 'lens', { lod: 1, seg });

  // Top controls (shutter button, mode dial, hot shoe) + rear viewfinder + LCD
  k.limb([0.001, 0.027, 0.010], [0.001, 0.034, 0.014], 0.0055, trim, { lod: 1, seg: Math.min(seg, 8) });
  k.limb([0.018, 0.032, -0.008], [0.018, 0.041, -0.008], 0.0105, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
  k.box([lx, 0.056, -0.010], [0.022, 0.004, 0.020], trim, { lod: 1 });
  k.box([lx, 0.033, -0.036], [0.026, 0.018, 0.012], 'rubber', { lod: 1 });
  k.box([lx, -0.029, -0.032], [0.062, 0.042, 0.004], 'screen_off', { lod: 1 });

  if (k.lod === 0) {
    // Lens accent ring, focus ring, outer hood rim
    k.limb([lx, ly, 0.050], [lx, ly, 0.054], 0.0338, ringAccent, { lod: 0, seg });
    k.limb([lx, ly, 0.057], [lx, ly, 0.069], 0.034, 'rubber', { lod: 0, seg });
    k.limb([lx, ly, 0.073], [lx, ly, 0.078], 0.0342, 'gun_black', { lod: 0, seg });
    // Rear viewfinder glass (small < 2 cm, offset clear of eyecup face)
    k.box([lx, 0.037, -0.0425], [0.012, 0.010, 0.003], 'lens', { lod: 0 });
    // Rear LCD bezel frame (4 non-overlapping edge bars)
    k.box([lx, 0.013, -0.033], [0.070, 0.004, 0.005], 'gun_black', { lod: 0 });
    k.box([lx, -0.033, -0.033], [0.070, 0.004, 0.005], 'gun_black', { lod: 0 });
    k.box([lx - 0.033, -0.029, -0.033], [0.004, 0.042, 0.005], 'gun_black', { lod: 0 });
    k.box([lx + 0.033, -0.029, -0.033], [0.004, 0.042, 0.005], 'gun_black', { lod: 0 });
    // Strap lugs + command wheel
    k.limb([-0.016, 0.020, -0.010], [-0.020, 0.020, -0.010], 0.0035, trim, { lod: 0, seg: 6 });
    k.limb([0.114, 0.020, -0.010], [0.118, 0.020, -0.010], 0.0035, trim, { lod: 0, seg: 6 });
    if (worn) {
      k.box([0.100, 0.029, -0.010], [0.014, 0.005, 0.022], 'metal', { lod: 0 });
      k.limb([lx, ly, 0.074], [lx, ly, 0.0785], 0.0344, 'metal', { lod: 0, seg: 8 });
    }
  }
}
