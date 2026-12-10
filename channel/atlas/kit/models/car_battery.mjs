// Item model (kit v2, docs/item-models.md): car battery + jumper cable clamp.
// Frame: held item — origin = grip_r (top strap handle on battery; insulated grip on clamp), +Z = forward, +Y = up.
export const meta = {
  id: 'car_battery',
  kit: 2,
  group: 'item',
  title: 'Car battery + jumper cables',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['battery', 'clamp'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'battery', state: 'new', seed: 1 },
  anchors: ['grip_r', 'term_pos', 'term_neg'],
  samples: [
    { name: 'battery, new', variant: 'battery', state: 'new', seed: 1 },
    { name: 'clamp (+), new', variant: 'clamp', state: 'new', seed: 2 },
    { name: 'clamp (-), new', variant: 'clamp', state: 'new', seed: 3 },
    { name: 'battery, worn', variant: 'battery', state: 'worn', seed: 4 },
    { name: 'clamp, worn', variant: 'clamp', state: 'worn', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: close all undersides below y = 0
  const worn = p.state === 'worn';
  ({ battery, clamp })[p.variant]?.(k, p, { worn });
}

// 12V automotive battery: 0.18 × 0.19 × 0.28 m, held by top strap handle (grip_r at [0, 0, 0])
function battery(k, p, { worn }) {
  const seg = [12, 8, 4][k.lod];
  const y = (v) => v - 0.182; // v = 0 is bottom of case, v = 0.182 is handle centerline (y = 0)
  const caseMat = worn ? 'gun_black' : 'plastic_black';
  const lidMat = worn ? 'gun_metal' : 'gun_black';
  const strapMat = worn ? 'metal_dark' : 'rubber';
  const leadMat = worn ? 'metal_dark' : 'chrome';
  const labelMat = worn ? 'tan' : k.pick(['plastic_blue', 'plastic_yellow', 'metal_dark'], 'label colour');

  // Grip on the arched strap handle, palm down over +Z bar
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, 1, 0]);

  // ---- LOD 2 silhouette mass (kept identical at all LODs except seg/caps; <= 60 tris) ----
  // Main black battery casing (y(0.009)..y(0.144) so lid/flange stand >= 9 mm clear on Y)
  k.box([0, y(0.009), 0], [0.162, 0.135, 0.262], caseMat, { lod: 2 });

  // Arched top carry strap handle (3 smooth limb segments passing through [0, 0, 0])
  k.limb([0, y(0.144), -0.108], [0, 0, -0.046], 0.0065, 'plastic_black', { lod: 2, seg: Math.min(seg, 8), caps: k.lod < 2 });
  k.limb([0, 0, -0.046], [0, 0, 0.046], 0.0085, strapMat, { lod: 2, seg, caps: k.lod < 2 });
  k.limb([0, 0, 0.046], [0, y(0.144), 0.108], 0.0065, 'plastic_black', { lod: 2, seg: Math.min(seg, 8), caps: k.lod < 2 });

  // Positive (+) terminal with bright red protective cap (+X, +Z side)
  k.box([0.052, y(0.144), 0.095], [0.028, 0.032, 0.030], 'plastic_red', { lod: 2, skip: ['-y'] });
  // Negative (-) bare tapered lead post (+X, -Z side)
  k.limb([0.052, y(0.144), -0.095], [0.052, y(0.175), -0.095], 0.0095, leadMat, { lod: 2, seg, rEnd: 0.0075, caps: k.lod < 2 });

  // ---- LOD 1 mid-distance details ----
  // Overhanging molded top lid (0.180 × 0.018 × 0.280: 9 mm overhang beyond main casing, +y 10 mm above casing top)
  k.box([0, y(0.136), 0], [0.180, 0.018, 0.280], lidMat, { lod: 1 });
  // Raised cell manifold bar on the -X side of the lid
  k.box([-0.036, y(0.154), 0], [0.056, 0.008, 0.216], worn ? 'rubber' : 'plastic_black', { lod: 1, skip: ['-y'] });
  // Terminal base collars
  k.cyl([0.052, y(0.154), 0.095], 0.016, 0.004, 'plastic_red', { lod: 1, seg: Math.max(6, seg) });
  k.cyl([0.052, y(0.154), -0.095], 0.014, 0.004, worn ? 'plastic_white' : 'plastic_black', { lod: 1, seg: Math.max(6, seg) });
  // Plain solid-colour side label bands on +/-X (9 mm proud of 0.162 casing -> spans +/-0.090)
  k.box([0.0855, y(0.044), 0], [0.009, 0.060, 0.104], labelMat, { lod: 1, skip: ['-x'] });
  k.box([-0.0855, y(0.044), 0], [0.009, 0.060, 0.104], labelMat, { lod: 1, skip: ['+x'] });

  // ---- LOD 0 close-up details ----
  // Molded hold-down base flange (9 mm proud, 14 mm tall; -y 9 mm below casing bottom)
  k.box([0, y(0), 0], [0.180, 0.014, 0.280], lidMat, { lod: 0 });
  // Molded casing side ribs (8 ribs on +/-X flanking the label, 4 ribs on +/-Z)
  for (const sx of [-1, 1]) {
    for (const rz of [-0.105, -0.075, 0.075, 0.105]) {
      k.box([sx * 0.0855, y(0.016), rz], [0.009, 0.116, 0.012], caseMat, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
    }
  }
  for (const sz of [-1, 1]) {
    for (const rx of [-0.046, 0.046]) {
      k.box([rx, y(0.016), sz * 0.1355], [0.014, 0.116, 0.009], caseMat, { lod: 0, skip: [sz > 0 ? '-z' : '+z'] });
    }
  }
  // Handle anchor lugs on top lid
  for (const sz of [-1, 1]) {
    k.box([0, y(0.154), sz * 0.110], [0.026, 0.008, 0.018], lidMat, { lod: 0, skip: ['-y'] });
  }
  // Hinged strap tab connecting the red cap to the lid
  k.box([0.052, y(0.154), 0.116], [0.010, 0.006, 0.016], 'plastic_red', { lod: 0, skip: ['-y'] });
  // 6 recessed/raised battery cell fill caps along the manifold
  for (const cz of [-0.085, -0.051, -0.017, 0.017, 0.051, 0.085]) {
    k.cyl([-0.036, y(0.162), cz], 0.011, 0.004, worn ? 'rust' : 'gun_metal', { lod: 0, seg: 10 });
  }
  // State-of-charge indicator eye
  k.cyl([0.014, y(0.154), -0.045], 0.009, 0.004, worn ? 'screen_off' : 'plastic_green', { lod: 0, seg: 10 });
  // Worn scuffs / terminal sulfate corrosion
  if (worn) {
    k.cyl([0.052, y(0.158), -0.095], 0.0125, 0.005, 'plastic_white', { lod: 0, seg: 8 });
    k.cyl([0.052, y(0.163), -0.095], 0.0105, 0.004, 'rust', { lod: 0, seg: 8 });
    k.box([0.0855, y(0.020), 0.025], [0.009, 0.018, 0.042], 'rust', { lod: 0, skip: ['-x'] });
    k.box([-0.0855, y(0.112), -0.025], [0.009, 0.016, 0.044], 'soot', { lod: 0, skip: ['+x'] });
  }

  // Terminal anchor points
  k.point('term_pos', [0.052, y(0.176), 0.095], [0, 1, 0]);
  k.point('term_neg', [0.052, y(0.176), -0.095], [0, 1, 0]);
}

// Heavy-duty alligator jumper cable clamp: 0.03 × 0.05 × 0.20 m
function clamp(k, p, { worn }) {
  const seg = [10, 6, 4][k.lod];
  const primary = k.pick(['plastic_red', 'plastic_black'], 'polarity');
  const sleeveMat = worn ? 'rubber' : primary;
  const bootMat = worn ? 'soot' : primary;
  const jawMat = worn ? 'rust' : 'brass';
  const trimJawMat = worn ? 'metal_dark' : 'brass';

  // Grip around the two rear insulated handle arms at origin
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // ---- Lower (fixed) jaw & handle arm ----
  // Lower jaw profile (rotY -90 maps profile X -> world +Z, profile Y -> world +Y)
  k.profile([0, 0, 0], [[0.036, -0.011], [0.125, -0.004], [0.125, 0.000], [0.038, 0.001]], 0.016, jawMat, { lod: 2, rotY: -90 });
  // Lower insulated handle arm
  k.limb([0, -0.0175, -0.045], [0, -0.004, 0.045], 0.007, sleeveMat, { lod: 2, seg, rEnd: 0.006, caps: k.lod < 2 });
  // Rear thick insulated jumper cable boot
  k.limb([0, -0.0175, -0.075], [0, -0.0175, -0.045], 0.006, bootMat, { lod: 2, seg, rEnd: 0.008, caps: k.lod < 2 });

  // Lower mid/near details: stamped jaw cheek flanges, teeth, crimp ferrule
  for (const sx of [-1, 1]) {
    k.profile([sx * 0.0095, 0, 0], [[0.044, -0.012], [0.124, -0.005], [0.124, 0.001], [0.044, 0.003]], 0.003, trimJawMat, { lod: 1, rotY: -90 });
  }
  for (const tz of [0.086, 0.099, 0.112, 0.122]) {
    k.box([0, -0.002, tz], [0.018, 0.005, 0.005], trimJawMat, { lod: 0 });
  }
  k.limb([0, -0.0175, -0.046], [0, -0.0175, -0.036], 0.0085, 'metal_dark', { lod: 0, seg: 8 });

  // ---- Pivot pin & torsion spring ----
  k.limb([-0.015, 0.002, 0.046], [0.015, 0.002, 0.046], 0.0045, worn ? 'gun_metal' : 'chrome', { lod: 1, seg: 8 });
  k.limb([-0.007, 0.002, 0.046], [0.007, 0.002, 0.046], 0.0075, 'metal_dark', { lod: 0, seg: 8 });

  // ---- Upper (hinged) jaw & handle arm ----
  // Axis [-1, 0, 0]: turning 0 -> +13 deg lifts +Z jaw up (+Y, ~18 mm gap) and squeezes -Z handle down to meet lower handle cleanly
  k.joint('jaws', { pivot: [0, 0.002, 0.046], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 13, rest: 0 }, () => {
    k.profile([0, 0, 0], [[0.038, 0.001], [0.125, 0.001], [0.125, 0.005], [0.036, 0.013]], 0.016, jawMat, { lod: 2, rotY: -90 });
    k.limb([0, 0.018, -0.045], [0, 0.006, 0.045], 0.007, sleeveMat, { lod: 2, seg, rEnd: 0.006, caps: k.lod < 2 });
    for (const sx of [-1, 1]) {
      k.profile([sx * 0.0095, 0, 0], [[0.044, -0.001], [0.124, 0.001], [0.124, 0.006], [0.044, 0.014]], 0.003, trimJawMat, { lod: 1, rotY: -90 });
    }
    for (const tz of [0.092, 0.105, 0.118]) {
      k.box([0, 0.000, tz], [0.018, 0.005, 0.005], trimJawMat, { lod: 0 });
    }
    // Ribbed handle grip ridges
    for (const rz of [-0.032, -0.018, -0.004]) {
      k.limb([0, 0.0145 - rz * 0.13, rz], [0, 0.0135 - rz * 0.13, rz + 0.006], 0.0078, sleeveMat, { lod: 0, seg: 8 });
    }
  });

  // Lower handle grip ridges
  for (const rz of [-0.032, -0.018, -0.004]) {
    k.limb([0, -0.014 + rz * 0.14, rz], [0, -0.013 + rz * 0.14, rz + 0.006], 0.0078, sleeveMat, { lod: 0, seg: 8 });
  }

  // Contact / terminal points
  k.point('term_pos', [0, 0, 0.125], [0, 0, 1]);
  k.point('term_neg', [0, -0.0175, -0.075], [0, 0, -1]);
}
