// Pry bar family (kit v2, docs/item-models.md): crowbar, halligan, short_bar, steel_bar, track_bar.
// Frame: held item — origin = grip_r [0, 0, 0], shaft along +Z, head/bend facing +Y.
export const meta = {
  id: 'pry_bar',
  kit: 2,
  group: 'weapon',
  title: 'Crowbar / halligan / steel bar family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['crowbar', 'halligan', 'short_bar', 'steel_bar', 'track_bar'] },
    state: { list: ['new', 'worn', 'rusty'] },
  },
  defaults: { variant: 'crowbar', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'strike', 'tip'],
  samples: [
    { name: 'crowbar, new', variant: 'crowbar', state: 'new', seed: 1 },
    { name: 'halligan, new', variant: 'halligan', state: 'new', seed: 2 },
    { name: 'short_bar, worn', variant: 'short_bar', state: 'worn', seed: 3 },
    { name: 'steel_bar, new', variant: 'steel_bar', state: 'new', seed: 4 },
    { name: 'track_bar, rusty', variant: 'track_bar', state: 'rusty', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const worn = p.state === 'worn', rusty = p.state === 'rusty';
  const paint = k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow', 'gun_black', 'gun_metal'], 'coat');
  const forged = k.pick(['gun_metal', 'gun_black', 'metal_dark'], 'forged');
  const pipe = k.pick(['metal', 'chrome', 'gun_metal', 'metal_dark'], 'pipe');

  const body = rusty ? 'rust' : worn ? 'metal_dark' : paint;
  const steel = rusty ? 'rust' : worn ? 'metal_dark' : forged;
  const tube = rusty ? 'rust' : worn ? 'metal_dark' : pipe;
  const edge = rusty ? 'metal_dark' : 'blade';

  ({ crowbar, halligan, short_bar, steel_bar, track_bar })[p.variant]?.(k, { worn, rusty, body, steel, tube, edge });
}

function addWearBands(k, zs, r, seg, worn, rusty) {
  if (!worn && !rusty) return;
  const mat = rusty ? 'rust' : 'metal';
  for (const z of zs) k.limb([0, 0, z - 0.008], [0, 0, z + 0.008], r, mat, { lod: 0, seg });
}

function addGripKnurl(k, zCenter, r, seg, mat = 'rubber') {
  for (const dz of [-0.036, -0.018, 0, 0.018, 0.036]) {
    k.limb([0, 0, zCenter + dz - 0.005], [0, 0, zCenter + dz + 0.005], r, mat, { lod: 0, seg });
  }
}

// 1. Crowbar: hex bar with a curved gooseneck split claw at +Z and a flat chisel at the grip end
function crowbar(k, { worn, rusty, body, edge }) {
  const s = k.lod === 2 ? 4 : 6;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.28], [0, 0, 1], [1, 0, 0]);

  // Hexagonal shaft (seg: 6 at all LODs so the hex silhouette reads cleanly)
  k.limb([0, 0, -0.09], [0, 0, 0.49], 0.010, body, { lod: 2, seg: 6 });

  // Flared flat chisel at the grip end (-Z)
  k.profile([0, 0, 0], [[-0.082, -0.009], [-0.082, 0.009], [-0.156, -0.004], [-0.160, -0.009]], 0.028, edge, { lod: 2, rotY: -90 });
  k.limb([0, 0, -0.072], [0, 0, -0.090], 0.0102, body, { lod: 0, seg: 6, rEnd: 0.012 });

  // Continuous curved gooseneck rising at +Z into the crown (all lod: 2 so LOD2 stays connected!)
  k.limb([0, 0, 0.482], [0, 0.038, 0.576], 0.010, body, { lod: 2, seg: s, caps: false });
  k.limb([0, 0.035, 0.574], [0, 0.092, 0.562], 0.010, body, { lod: 2, seg: s, caps: false });
  k.limb([0, 0.036, 0.574], [0, 0.078, 0.594], 0.0098, body, { lod: 0, seg: 6, caps: false });
  k.limb([0, 0.078, 0.594], [0, 0.095, 0.556], 0.0098, body, { lod: 0, seg: 6, caps: false });

  // Split claw tines with V-notch curving back from the crown
  for (const sx of [-1, 1]) {
    k.profile([sx * 0.0080, 0, 0], [
      [0.572, 0.096],
      [0.566, 0.081],
      [0.470, 0.068],
      [0.466, 0.074],
    ], 0.009, edge, { lod: 2, rotY: -90 });
  }
  // Forged heel bridge behind the V-notch
  k.profile([0, 0, 0], [[0.576, 0.097], [0.570, 0.081], [0.522, 0.076], [0.525, 0.091]], 0.025, body, { lod: 1, rotY: -90 });

  // Subtle close-up wear/chisel chamfer & scuffs
  k.limb([0, 0, -0.008], [0, 0, 0.008], 0.0106, body, { lod: 0, seg: 6 });
  addWearBands(k, [0.12, 0.36, 0.45], 0.0104, 6, worn, rusty);

  k.point('strike', [0, 0.097, 0.566], [0, 0.92, 0.39]);
  k.point('tip', [0, 0.071, 0.466], [0, -0.35, -0.94]);
  k.grip('grip_carry', [0, 0, 0.24], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.24], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.24], [0, 0, 1], { up: [-1, 0, 0] });
}

// 2. Halligan: forged head at +Z with perpendicular adze (+Y) + tapered pick (-Y), flared fork at -Z
function halligan(k, { worn, rusty, steel, edge }) {
  const seg = k.lod === 2 ? 6 : 10;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.28], [0, 0, 1], [1, 0, 0]);

  // Forged bar shaft
  k.limb([0, 0, -0.07], [0, 0, 0.52], 0.013, steel, { lod: 2, seg, caps: false });
  k.limb([0, 0, -0.07], [0, 0, -0.09], 0.0135, steel, { lod: 1, seg, rEnd: 0.0155 });

  // Rear flared forked pry end (-Z)
  for (const sx of [-1, 1]) {
    k.profile([sx * 0.012, 0, 0], [
      [-0.075, -0.012],
      [-0.075, 0.012],
      [-0.170, -0.017],
      [-0.174, -0.008],
    ], 0.012, edge, { lod: 2, rotY: -90 });
  }
  k.box([0, -0.011, -0.088], [0.036, 0.024, 0.032], steel, { lod: 1 });

  // Heavy forged head boss at +Z
  k.box([0, -0.020, 0.554], [0.038, 0.044, 0.068], steel, { lod: 2 });
  k.limb([0, 0, 0.506], [0, 0, 0.524], 0.014, steel, { lod: 0, seg: 8, rEnd: 0.0185 });

  // Adze blade (+Y): wide curved pry wedge
  k.profile([0, 0, 0], [
    [0.530, 0.022],
    [0.576, 0.022],
    [0.592, 0.095],
    [0.578, 0.099],
  ], 0.048, edge, { lod: 2, rotY: -90 });
  k.box([0, 0.022, 0.554], [0.048, 0.014, 0.044], steel, { lod: 0 });

  // Tapered curved pick (-Y): 4-sided forged horn
  k.limb([0, -0.018, 0.556], [0, -0.084, 0.540], 0.0135, edge, { lod: 2, seg: 4, rEnd: 0.0025 });
  k.limb([0, -0.018, 0.556], [0, -0.036, 0.552], 0.015, steel, { lod: 0, seg: 4, rEnd: 0.012 });

  // Grip collars & knurling
  k.limb([0, 0, -0.052], [0, 0, -0.042], 0.0155, 'rubber', { lod: 1, seg: 8 });
  k.limb([0, 0, 0.042], [0, 0, 0.052], 0.0155, 'rubber', { lod: 1, seg: 8 });
  addGripKnurl(k, 0, 0.0145, 8, 'rubber');
  addGripKnurl(k, 0.28, 0.0145, 8, 'rubber');
  addWearBands(k, [0.14, 0.42], 0.0134, 8, worn, rusty);

  k.point('strike', [0, 0.099, 0.584], [0, 1, 0]);
  k.point('tip', [0, 0, 0.592], [0, 0, 1]);
  k.grip('grip_carry', [0, 0, 0.26], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.26], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.26], [0, 0, 1], { up: [-1, 0, 0] });
}

// 3. Short bar: compact flat wonder bar with curved nail-puller lip at +Z and bevelled flat end at -Z
function short_bar(k, { worn, rusty, body, edge }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.16], [0, 0, 1], [1, 0, 0]);

  // Flat spring-steel bar body
  k.box([0, -0.0035, 0.125], [0.030, 0.007, 0.35], body, { lod: 2 });

  // Bevelled flat chisel end at -Z
  k.profile([0, 0, 0], [
    [-0.048, -0.0035],
    [-0.048, 0.0035],
    [-0.098, -0.005],
    [-0.100, -0.008],
  ], 0.032, edge, { lod: 2, rotY: -90 });

  // Curved 90-deg nail-puller bend at +Z
  k.profile([0, 0, 0], [
    [0.296, -0.0035],
    [0.296, 0.0035],
    [0.338, 0.025],
    [0.325, 0.029],
  ], 0.030, body, { lod: 2, rotY: -90 });

  // Split nail-puller tines at the +Z upturned lip
  for (const sx of [-1, 1]) {
    k.profile([sx * 0.0095, 0, 0], [
      [0.324, 0.025],
      [0.337, 0.023],
      [0.350, 0.053],
      [0.340, 0.057],
    ], 0.010, edge, { lod: 2, rotY: -90 });
  }

  // Close-up grip wrap ribs & central stiffening rib (non-coplanar)
  for (const zz of [-0.030, -0.010, 0.010, 0.030]) {
    k.limb([-0.015, 0, zz], [0.015, 0, zz], 0.0055, 'rubber', { lod: 0, seg: 6 });
  }
  k.profile([0, 0, 0], [
    [0.08, 0.0035],
    [0.24, 0.0035],
    [0.22, 0.007],
    [0.10, 0.007],
  ], 0.011, worn || rusty ? (rusty ? 'rust' : 'metal') : body, { lod: 0, rotY: -90 });

  k.point('strike', [0, 0.057, 0.342], [0, 1, 0]);
  k.point('tip', [0, 0.054, 0.350], [0, 0.3, 0.95]);
  k.point('mount_belt', [0, 0, 0.08], [0, 0, 1], { up: [1, 0, 0] });
}

// 4. Steel bar: round steel bar / scaffold pipe with collars and knurling at grip
function steel_bar(k, { worn, rusty, tube, edge }) {
  const seg = k.lod === 2 ? 6 : k.lod === 1 ? 8 : 12;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.34], [0, 0, 1], [1, 0, 0]);

  // Main round shaft
  k.limb([0, 0, -0.125], [0, 0, 0.74], 0.0155, tube, { lod: 2, seg });

  // Chamfered steel end caps / collars
  k.limb([0, 0, 0.735], [0, 0, 0.760], 0.0175, edge, { lod: 2, seg, rEnd: 0.014 });
  k.limb([0, 0, -0.140], [0, 0, -0.118], 0.0145, edge, { lod: 2, seg, rEnd: 0.0175 });

  // Grip collars & mid-shaft reinforcement bands
  k.limb([0, 0, -0.055], [0, 0, -0.044], 0.0175, 'gun_black', { lod: 1, seg: Math.min(seg, 10) });
  k.limb([0, 0, 0.044], [0, 0, 0.055], 0.0175, 'gun_black', { lod: 1, seg: Math.min(seg, 10) });
  k.limb([0, 0, 0.610], [0, 0, 0.625], 0.0175, 'metal_dark', { lod: 1, seg: Math.min(seg, 10) });

  // Close-up grip knurl & pipe bore recess
  addGripKnurl(k, 0, 0.0168, 10, 'rubber');
  addGripKnurl(k, 0.34, 0.0168, 10, 'rubber');
  k.limb([0, 0, 0.758], [0, 0, 0.761], 0.009, 'gun_black', { lod: 0, seg: 10 });
  addWearBands(k, [0.18, 0.48, 0.68], 0.0160, 10, worn, rusty);

  k.point('strike', [0, 0.017, 0.68], [0, 1, 0]);
  k.point('tip', [0, 0, 0.760], [0, 0, 1]);
  k.grip('grip_carry', [0, 0, 0.32], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.32], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.32], [0, 0, 1], { up: [-1, 0, 0] });
}

// 5. Track bar: long heavy 1.5 m railroad lining/pinch bar with thickened chisel wedge toe at +Z
function track_bar(k, { worn, rusty, steel, edge }) {
  const seg = k.lod === 2 ? 6 : 8;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.52], [0, 0, 1], [1, 0, 0]);

  // Heavy 1.5 m octagonal bar
  k.limb([0, 0, -0.185], [0, 0, 1.16], 0.015, steel, { lod: 2, seg });
  k.limb([0, 0, -0.220], [0, 0, -0.180], 0.011, steel, { lod: 2, seg, rEnd: 0.0165 });

  // Bold forged fulcrum heel & upturned chisel wedge toe at +Z
  k.profile([0, 0, 0], [
    [1.145, -0.017],
    [1.145, 0.016],
    [1.215, 0.028],
    [1.215, -0.014],
  ], 0.036, steel, { lod: 2, rotY: -90 });

  k.profile([0, 0, 0], [
    [1.210, -0.014],
    [1.210, 0.028],
    [1.280, 0.052],
    [1.280, 0.045],
    [1.248, 0.002],
  ], 0.040, edge, { lod: 2, rotY: -90 });

  // Forged grip collars & knurl bands
  k.limb([0, 0, -0.055], [0, 0, -0.044], 0.017, 'gun_black', { lod: 1, seg });
  k.limb([0, 0, 0.044], [0, 0, 0.055], 0.017, 'gun_black', { lod: 1, seg });
  addGripKnurl(k, 0, 0.0162, 8, 'rubber');
  addGripKnurl(k, 0.52, 0.0162, 8, 'rubber');
  addWearBands(k, [0.25, 0.78, 1.05], 0.0154, 8, worn, rusty);

  k.point('strike', [0, 0.042, 1.245], [0, 1, 0]);
  k.point('tip', [0, 0.050, 1.280], [0, 0.35, 0.94]);
  k.grip('grip_carry', [0, 0, 0.50], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.50], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.50], [0, 0, 1], { up: [-1, 0, 0] });
}
