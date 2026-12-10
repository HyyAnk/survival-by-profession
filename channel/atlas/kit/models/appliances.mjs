// Ground fixture (kit v2, docs/item-models.md): Fridge, stove, vending machine & ATM.
// Frame: ground fixture — origin = centre of footprint on y = 0, front faces +Z, +X = right seen from front.
// Anchors: front (+0.9 m), use (handle/knobs/keypad); vending & atm add screen point (zero text/logos).
export const meta = {
  id: 'appliances',
  kit: 2,
  group: 'fixture',
  title: 'Fridge, stove, vending machine & ATM',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['fridge', 'stove', 'vending', 'atm'] },
    state: { list: ['off', 'on', 'broken'] },
  },
  defaults: { variant: 'fridge', state: 'off', seed: 1 },
  anchors: ['front', 'use'],
  samples: [
    { name: 'fridge, on', variant: 'fridge', state: 'on', seed: 1 },
    { name: 'stove, on', variant: 'stove', state: 'on', seed: 2 },
    { name: 'vending, on', variant: 'vending', state: 'on', seed: 3 },
    { name: 'atm, on', variant: 'atm', state: 'on', seed: 4 },
    { name: 'fridge, broken', variant: 'fridge', state: 'broken', seed: 5 },
    { name: 'vending, broken', variant: 'vending', state: 'broken', seed: 6 },
    { name: 'stove, off', variant: 'stove', state: 'off', seed: 7 },
    { name: 'atm, broken', variant: 'atm', state: 'broken', seed: 8 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod];
  const variant = p.variant || 'fridge';
  const st = p.state || 'off';

  // Seeded choices made identically across all LODs before variant dispatch
  const fridgeMat = k.pick(['chrome', 'plastic_white', 'car_4'], 'fridge finish');
  const stoveMat = k.pick(['plastic_white', 'chrome', 'gun_black'], 'stove finish');
  const vendMat = k.pick(['car_1', 'car_2', 'gun_black'], 'vending finish');
  const atmMat = k.pick(['gun_metal', 'plastic_blue', 'car_11'], 'atm finish');
  const accentBand = k.pick(['plastic_red', 'plastic_blue', 'plastic_orange', 'plastic_green'], 'vending accent');

  const ctx = {
    seg,
    st,
    isOn: st === 'on',
    isOff: st === 'off',
    isBroken: st === 'broken',
    fridgeMat,
    stoveMat,
    vendMat,
    atmMat,
    accentBand,
  };

  k.point('front', [0, 0, 0.9], [0, 0, -1]);

  ({
    fridge: buildFridge,
    stove: buildStove,
    vending: buildVending,
    atm: buildAtm,
  })[variant]?.(k, ctx);
}

// Helper for small raised grime/scorch patches on a box face (proud >= 9 mm to avoid coplanar z-fighting)
function addDamagePatches(k, of, face, specs, mat, lod = 0) {
  for (const s of specs) {
    k.panel(of, face, { x: s.x, y: s.y, w: s.w, h: s.h }, mat, { lod, proud: s.proud ?? 0.010 });
  }
}

// -----------------------------------------------------------------------------
// 1. FRIDGE — [0.75, 1.80, 0.75] rounded-edge refrigerator-freezer
// -----------------------------------------------------------------------------
function buildFridge(k, c) {
  const { seg, isOn, isBroken, fridgeMat } = c;
  const body = isBroken && fridgeMat === 'plastic_white' ? 'wall_b' : fridgeMat;
  const trim = fridgeMat === 'chrome' ? 'metal_dark' : 'chrome';
  const lightMat = isOn ? 'lamp_glow' : (isBroken ? 'soot' : 'lens');

  // LOD2 silhouette + hollow fresh-food compartment (54 tris total at LOD2)
  // Lower freezer block (y: 0.00..0.60, z: -0.34..+0.33)
  const freezer = k.box([0, 0, -0.005], [0.74, 0.60, 0.67], body, { lod: 2, skip: ['-y'] });
  // Upper compartment back, left, right, top walls (y: 0.60..1.78)
  const backWall = k.box([0, 0.60, -0.315], [0.74, 1.12, 0.05], body, { lod: 2, skip: ['-y', '+y'] });
  k.box([-0.345, 0.60, -0.015], [0.05, 1.12, 0.55], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  k.box([0.345, 0.60, -0.015], [0.05, 1.12, 0.55], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  k.box([0, 1.72, -0.04], [0.74, 0.06, 0.60], body, { lod: 2 });

  // Rounded-edge cabinet corner fillets & front plinth detail (LOD 1 / 0)
  const rEdge = 0.022;
  for (const sx of [-0.348, 0.348]) {
    k.limb([sx, 0.03, -0.318], [sx, 1.758, -0.318], rEdge, body, { lod: 1, seg: Math.min(seg, 8) });
  }
  k.limb([-0.348, 1.758, -0.318], [-0.348, 1.758, 0.24], rEdge, body, { lod: 1, seg: Math.min(seg, 8) });
  k.limb([0.348, 1.758, -0.318], [0.348, 1.758, 0.24], rEdge, body, { lod: 1, seg: Math.min(seg, 8) });
  k.limb([-0.348, 1.758, 0.24], [0.348, 1.758, 0.24], rEdge, body, { lod: 1, seg: Math.min(seg, 8) });

  // Dark bottom toe-kick / compressor vent grille + freezer drawer face & handle
  k.panel(freezer, '+z', { x: 0, y: 0.015, w: 0.66, h: 0.055 }, 'plastic_black', { lod: 1, proud: 0.010 });
  const fzFront = k.panel(freezer, '+z', { x: 0, y: 0.085, w: 0.72, h: 0.49 }, body, { lod: 1, proud: 0.024 });
  // Vertical bar handle on freezer left (matching upper door bar handle)
  k.limb([-0.285, 0.14, 0.382], [-0.285, 0.51, 0.382], 0.012, trim, { lod: 1, seg: Math.min(seg, 8) });
  k.limb([-0.285, 0.17, 0.348], [-0.285, 0.17, 0.382], 0.010, trim, { lod: 0, seg: 6 });
  k.limb([-0.285, 0.48, 0.348], [-0.285, 0.48, 0.382], 0.010, trim, { lod: 0, seg: 6 });

  // Interior white liner walls (12 mm proud of inner walls so zero coplanar z-fighting)
  k.box([0, 0.61, -0.278], [0.62, 1.10, 0.014], 'plastic_white', { lod: 1, skip: ['-z', '+y', '-y'] });
  k.box([-0.311, 0.61, -0.015], [0.014, 1.10, 0.52], 'plastic_white', { lod: 1, skip: ['-x', '-z', '+y', '-y'] });
  k.box([0.311, 0.61, -0.015], [0.014, 1.10, 0.52], 'plastic_white', { lod: 1, skip: ['+x', '-z', '+y', '-y'] });
  k.box([0, 0.60, -0.015], [0.60, 0.016, 0.52], 'plastic_white', { lod: 1, skip: ['-y', '-z'] });

  // Interior glass shelves & front trim rails (LOD 1)
  for (const sy of [0.89, 1.16, 1.43]) {
    k.box([0, sy, -0.04], [0.59, 0.012, 0.44], 'glass_clear', { lod: 1 });
    k.box([0, sy - 0.002, 0.186], [0.59, 0.016, 0.014], 'plastic_white', { lod: 0, skip: ['-z'] });
  }
  // Crisper drawer bins at bottom of fresh-food compartment
  for (const cx of [-0.15, 0.15]) {
    k.box([cx, 0.625, -0.05], [0.27, 0.17, 0.40], 'glass_clear', { lod: 1 });
    k.box([cx, 0.72, 0.158], [0.12, 0.022, 0.014], 'plastic_white', { lod: 0, skip: ['-z'] });
  }

  // Interior ceiling lamp housing & diffuser
  k.box([0, 1.695, -0.10], [0.18, 0.022, 0.10], 'plastic_white', { lod: 1, skip: ['+y'] });
  k.box([0, 1.682, -0.10], [0.14, 0.012, 0.07], lightMat, { lod: 1, skip: ['+y'] });

  // Stocked bottles & cartons inside shelves (LOD 0)
  if (k.lod === 0) {
    const items = [
      { x: -0.19, y: 0.905, z: -0.06, r: 0.032, h: 0.21, mat: 'glass_bottle', tilt: 0 },
      { x: -0.09, y: 0.905, z: -0.10, r: 0.034, h: 0.22, mat: 'plastic_blue', tilt: isBroken ? 0.06 : 0 },
      { x: 0.16, y: 0.905, z: -0.04, r: 0.036, h: 0.18, mat: 'plastic_orange', tilt: 0 },
      { x: -0.16, y: 1.175, z: -0.08, r: 0.032, h: 0.17, mat: 'plastic_red', tilt: 0 },
      { x: 0.04, y: 1.175, z: -0.04, r: 0.030, h: 0.16, mat: 'liquid_water', tilt: isBroken ? -0.05 : 0 },
      { x: 0.18, y: 1.445, z: -0.06, r: 0.033, h: 0.19, mat: 'plastic_green', tilt: 0 },
    ];
    for (const it of items) {
      k.limb([it.x, it.y, it.z], [it.x + it.tilt, it.y + it.h, it.z], it.r, it.mat, { lod: 0, seg: 8 });
    }
    k.box([0.08, 1.445, -0.08], [0.08, 0.19, 0.08], 'plastic_white', { lod: 0 });
    k.box([-0.14, 1.445, -0.06], [0.11, 0.11, 0.12], 'plastic_yellow', { lod: 0 });
  }

  // Hinge pins on right edge (+X)
  k.cyl([0.355, 0.60, 0.295], 0.012, 0.025, 'metal_dark', { lod: 0, seg: 8 });
  k.cyl([0.355, 1.755, 0.295], 0.012, 0.025, 'metal_dark', { lod: 0, seg: 8 });

  // Use anchor at upper vertical bar handle
  k.point('use', [-0.285, 1.15, 0.39], [0, 0, -1]);

  // Hinged upper fresh-food door (right-hinged at x=+0.365, swings 0..115° outward +Z/+X)
  k.joint('door', { pivot: [0.365, 1.19, 0.305], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 115, rest: isBroken ? 32 : 0 }, () => {
    const doorBox = k.box([0, 0.62, 0.30], [0.73, 1.15, 0.052], body, { lod: 2 });

    // Rounded vertical side fillets on door front (LOD 1)
    for (const sx of [-0.352, 0.352]) {
      k.limb([sx, 0.635, 0.312], [sx, 1.755, 0.312], 0.016, body, { lod: 1, seg: Math.min(seg, 8) });
    }
    // Rubber perimeter gasket on door inside (-Z face)
    k.panel(doorBox, '-z', { x: 0, y: 0.02, w: 0.68, h: 1.11 }, 'rubber', { lod: 1, proud: 0.012 });

    // Vertical bar handle on left of door (+Z face)
    k.limb([-0.285, 0.78, 0.376], [-0.285, 1.52, 0.376], 0.013, trim, { lod: 1, seg: Math.min(seg, 8) });
    k.limb([-0.285, 0.83, 0.326], [-0.285, 0.83, 0.376], 0.010, trim, { lod: 0, seg: 6 });
    k.limb([-0.285, 1.47, 0.326], [-0.285, 1.47, 0.376], 0.010, trim, { lod: 0, seg: 6 });

    // Exterior water/ice dispenser alcove on upper door (+Z face, LOD 0/1)
    const disp = k.panel(doorBox, '+z', { x: 0.03, y: 0.42, w: 0.22, h: 0.30 }, 'gun_black', { lod: 1, proud: 0.010 });
    k.panel(disp, '+z', { x: 0, y: 0.23, w: 0.16, h: 0.032 }, isOn ? 'screen_on' : (isBroken ? 'soot' : 'screen_off'), { lod: 1, proud: 0.010 });
    if (k.lod === 0) {
      k.panel(disp, '+z', { x: 0, y: 0.05, w: 0.09, h: 0.12 }, trim, { lod: 0, proud: 0.012 });
      k.panel(disp, '+z', { x: 0, y: 0.01, w: 0.18, h: 0.022 }, 'chrome', { lod: 0, proud: 0.014 });
    }

    // Interior door bottle shelves (sit cleanly in front of main shelves when closed)
    if (k.lod === 0) {
      for (const ry of [0.76, 1.08, 1.38]) {
        k.box([0, ry, 0.242], [0.56, 0.014, 0.044], 'plastic_white', { lod: 0, skip: ['+z'] });
        k.box([0, ry + 0.014, 0.224], [0.56, 0.055, 0.010], 'glass_clear', { lod: 0 });
      }
    }

    if (isBroken) {
      addDamagePatches(k, doorBox, '+z', [
        { x: -0.18, y: 0.85, w: 0.18, h: 0.14 },
        { x: 0.18, y: 0.18, w: 0.16, h: 0.12 },
      ], 'soot', 0);
      // Hanging loose rubber seal strip
      k.limb([-0.32, 0.62, 0.275], [-0.08, 0.50, 0.285], 0.007, 'rubber', { lod: 0, seg: 6 });
    }
  });

  if (isBroken) {
    addDamagePatches(k, fzFront, '+z', [
      { x: 0.12, y: 0.14, w: 0.22, h: 0.10 },
    ], 'rust', 0);
    addDamagePatches(k, backWall, '+z', [
      { x: -0.06, y: 0.32, w: 0.24, h: 0.18 },
    ], 'soot', 0);
    k.panel(freezer, '+x', { x: 0.05, y: 0.05, w: 0.28, h: 0.18 }, 'rust', { lod: 0, proud: 0.010 });
  }
}

// -----------------------------------------------------------------------------
// 2. STOVE — [0.76, 0.92, 0.68] freestanding range with openable glass oven door
// -----------------------------------------------------------------------------
function buildStove(k, c) {
  const { seg, isOn, isBroken, stoveMat } = c;
  const body = isBroken && stoveMat === 'plastic_white' ? 'wall_b' : stoveMat;
  const enamel = 'gun_black';
  const trim = stoveMat === 'chrome' ? 'metal_dark' : 'chrome';

  // LOD2 silhouette + hollow oven cavity (54 tris at LOD2)
  // Bottom storage drawer base (y: 0.00..0.21, z: -0.32..+0.30)
  const baseBox = k.box([0, 0, -0.01], [0.75, 0.21, 0.62], body, { lod: 2, skip: ['-y'] });
  // Back wall + backsplash column (y: 0.21..0.92, z: -0.32..-0.23)
  const backCol = k.box([0, 0.21, -0.275], [0.75, 0.71, 0.09], body, { lod: 2, skip: ['-y'] });
  // Left & right oven side walls (y: 0.21..0.78, z: -0.23..+0.30)
  const leftWall = k.box([-0.33, 0.21, 0.035], [0.09, 0.57, 0.53], body, { lod: 2, skip: ['-y', '-z'] });
  const rightWall = k.box([0.33, 0.21, 0.035], [0.09, 0.57, 0.53], body, { lod: 2, skip: ['-y', '-z'] });
  // Cooktop deck bridging side walls (y: 0.72..0.78)
  k.box([0, 0.72, 0.035], [0.57, 0.06, 0.53], body, { lod: 2, skip: ['+x', '-x', '-z'] });

  // Recessed cooktop enamel pan & raised perimeter rim (LOD 1)
  k.box([0, 0.78, 0.03], [0.65, 0.012, 0.46], enamel, { lod: 1, skip: ['-y'] });
  // Rim strips around cooktop pan
  k.box([0, 0.78, 0.28], [0.75, 0.018, 0.04], body, { lod: 1, skip: ['-y'] });
  k.box([-0.35, 0.78, 0.02], [0.05, 0.018, 0.48], body, { lod: 1, skip: ['-y', '+z'] });
  k.box([0.35, 0.78, 0.02], [0.05, 0.018, 0.48], body, { lod: 1, skip: ['-y', '+z'] });

  // 4 cooktop burners (front-right & rear-left glow when ON)
  const burners = [
    { x: -0.175, z: 0.14, R: 0.072, active: false },
    { x: 0.175, z: 0.14, R: 0.082, active: isOn },
    { x: -0.175, z: -0.09, R: 0.082, active: isOn },
    { x: 0.175, z: -0.09, R: 0.068, active: false },
  ];
  for (let i = 0; i < burners.length; i++) {
    const b = burners[i];
    const outerMat = b.active ? 'light_red' : 'metal_dark';
    const innerMat = b.active ? 'flame' : 'gun_black';
    const tilt = isBroken && i === 1 ? 0.012 : 0;
    k.cyl([b.x, 0.792, b.z], b.R * 0.85, 0.012, k.lod >= 1 ? outerMat : enamel, { lod: 1, seg: k.lod === 0 ? 10 : 6 });
    if (k.lod === 0) {
      k.torus([b.x, 0.808 + tilt, b.z], b.R, 0.008, outerMat, { lod: 0, axis: 'y', seg: 12, tubeSeg: 6 });
      k.torus([b.x, 0.810 + tilt, b.z], b.R * 0.52, 0.007, innerMat, { lod: 0, axis: 'y', seg: 10, tubeSeg: 5 });
      k.box([b.x, 0.802, b.z], [b.R * 2.1, 0.008, 0.012], 'metal_dark', { lod: 0 });
      k.box([b.x, 0.802, b.z], [0.012, 0.008, b.R * 2.1], 'metal_dark', { lod: 0 });
    }
  }

  // Backsplash control fascia & 5 rotary knobs
  const fascia = k.panel(backCol, '+z', { x: 0, y: 0.60, w: 0.71, h: 0.10 }, 'gun_black', { lod: 1, proud: 0.012 });
  for (let i = 0; i < 5; i++) {
    const kx = -0.25 + i * 0.125;
    const ky = 0.855 + (isBroken && i === 2 ? -0.012 : 0);
    k.limb([kx, ky, -0.222], [kx, ky, -0.194], 0.020, 'plastic_black', { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.limb([kx, ky, -0.196], [kx, ky, -0.188], 0.014, trim, { lod: 0, seg: 8 });
      if (i === 1 || i === 3) {
        k.box([kx + 0.032, ky, -0.214], [0.010, 0.010, 0.010], isOn ? 'light_red' : 'metal_dark', { lod: 0, skip: ['-z'] });
      }
    }
  }
  k.point('use', [0.125, 0.855, -0.18], [0, 0, -1]);

  // Bottom storage drawer face & recessed pull slot (LOD 1)
  const drawer = k.panel(baseBox, '+z', { x: 0, y: 0.025, w: 0.71, h: 0.16 }, body, { lod: 1, proud: 0.018 });
  k.panel(drawer, '+z', { x: 0, y: 0.115, w: 0.36, h: 0.022 }, 'plastic_black', { lod: 1, proud: 0.010 });

  // Hollow oven cavity enamel liner & wire racks (LOD 1 / 0)
  k.box([0, 0.21, 0.035], [0.56, 0.016, 0.51], enamel, { lod: 1, skip: ['-y'] });
  k.box([0, 0.225, -0.220], [0.55, 0.48, 0.016], enamel, { lod: 1, skip: ['-z', '+y', '-y'] });
  k.box([-0.276, 0.225, 0.035], [0.016, 0.48, 0.50], enamel, { lod: 1, skip: ['-x', '-z', '+y', '-y'] });
  k.box([0.276, 0.225, 0.035], [0.016, 0.48, 0.50], enamel, { lod: 1, skip: ['+x', '-z', '+y', '-y'] });
  // Interior oven light
  k.box([0.21, 0.64, -0.19], [0.06, 0.045, 0.045], isOn ? 'lamp_glow' : 'lens', { lod: 1, skip: ['-z'] });
  // Wire oven rack
  k.box([0, 0.41, 0.03], [0.53, 0.010, 0.44], trim, { lod: 1 });
  if (k.lod === 0) {
    for (let rx = -0.22; rx <= 0.221; rx += 0.055) {
      k.limb([rx, 0.422, -0.18], [rx, 0.422, 0.24], 0.0045, trim, { lod: 0, seg: 6 });
    }
    for (const rz of [-0.12, 0.02, 0.16]) {
      k.limb([-0.26, 0.422, rz], [0.26, 0.422, rz], 0.0045, trim, { lod: 0, seg: 6 });
    }
    // Baking tray sitting on the wire rack
    k.box([-0.04, 0.428, 0.02], [0.30, 0.022, 0.24], 'metal_dark', { lod: 0, skip: ['-y'] });
  }

  // Drop-down hinged oven door: bottom pivot at y=0.22, axis [1, 0, 0], swings 0..90° downward
  k.joint('door', { pivot: [0, 0.22, 0.30], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 90, rest: isBroken ? 20 : 0 }, () => {
    // Far LOD single solid slab (lodOnly: 2, 12 tris) so LOD2 stays <= 60 tris
    k.box([0, 0.22, 0.315], [0.73, 0.49, 0.042], body, { lod: 2, lodOnly: 2 });

    // Near/Mid windowed oven door frame (4 bars + clear glass window + pull handle)
    const winGlass = isBroken ? 'glass_dark' : 'glass_clear';
    k.box([0, 0.22, 0.315], [0.73, 0.09, 0.042], body, { lod: 1 });
    k.box([0, 0.62, 0.315], [0.73, 0.09, 0.042], body, { lod: 1 });
    k.box([-0.305, 0.31, 0.315], [0.12, 0.31, 0.042], body, { lod: 1, skip: ['-y', '+y'] });
    k.box([0.305, 0.31, 0.315], [0.12, 0.31, 0.042], body, { lod: 1, skip: ['-y', '+y'] });
    k.box([0, 0.31, 0.315], [0.49, 0.31, 0.014], winGlass, { lod: 1 });

    // Horizontal tubular pull handle across upper oven door
    k.limb([-0.28, 0.665, 0.368], [0.28, 0.665, 0.368], 0.012, trim, { lod: 1, seg: Math.min(seg, 8) });
    k.limb([-0.25, 0.665, 0.335], [-0.25, 0.665, 0.368], 0.010, trim, { lod: 0, seg: 6 });
    k.limb([0.25, 0.665, 0.335], [0.25, 0.665, 0.368], 0.010, trim, { lod: 0, seg: 6 });

    if (isBroken) {
      // Diagonal crack bar on broken oven glass + soot scorch (10 mm proud of door +z=0.336)
      k.limb([-0.18, 0.34, 0.326], [0.16, 0.58, 0.326], 0.005, 'soot', { lod: 0, seg: 6 });
      k.box([0.10, 0.64, 0.341], [0.18, 0.045, 0.010], 'soot', { lod: 0, skip: ['-z'] });
    }
  });

  if (isBroken) {
    addDamagePatches(k, fascia, '+z', [{ x: -0.14, y: 0.01, w: 0.22, h: 0.07 }], 'soot', 0);
    addDamagePatches(k, leftWall, '-x', [{ x: 0.05, y: 0.22, w: 0.24, h: 0.16 }], 'rust', 0);
    addDamagePatches(k, rightWall, '+x', [{ x: -0.05, y: 0.10, w: 0.20, h: 0.14 }], 'soot', 0);
  }
}

// -----------------------------------------------------------------------------
// 3. VENDING — [0.95, 1.85, 0.85] backlit snack/drink machine (no logos/text)
// -----------------------------------------------------------------------------
function buildVending(k, c) {
  const { seg, isOn, isBroken, vendMat, accentBand } = c;
  const body = isBroken ? 'metal_dark' : vendMat;
  const bayBackMat = isOn ? 'plastic_white' : (isBroken ? 'gun_black' : 'metal');
  const glassMat = isBroken ? 'glass_dark' : 'glass_clear';
  const ledStrip = isOn ? 'lamp_glow' : (isBroken ? 'soot' : 'metal_dark');

  // LOD2 silhouette + recessed display bay (54 tris at LOD2)
  // Lower plinth & pickup bin section (y: 0.00..0.52, z: -0.41..+0.40)
  const lowerBox = k.box([0, 0, -0.005], [0.94, 0.52, 0.81], body, { lod: 2, skip: ['-y'] });
  // Back cabinet behind display bay (y: 0.52..1.85, z: -0.41..-0.05)
  k.box([0, 0.52, -0.23], [0.94, 1.33, 0.36], body, { lod: 2, skip: ['-y'] });
  // Left frame pier (y: 0.52..1.72, z: -0.05..+0.40)
  const leftPier = k.box([-0.43, 0.52, 0.175], [0.08, 1.20, 0.45], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  // Right coin/card control column (y: 0.52..1.72, z: -0.05..+0.40)
  const rightCol = k.box([0.33, 0.52, 0.175], [0.28, 1.20, 0.45], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  // Top header canopy (y: 1.72..1.85, z: -0.05..+0.40)
  const topCap = k.box([0, 1.72, 0.175], [0.94, 0.13, 0.45], body, { lod: 2, skip: ['-z'] });
  // Front glass pane enclosing the display bay
  if (!isBroken) {
    k.box([-0.10, 0.52, 0.375], [0.58, 1.20, 0.012], glassMat, { lod: 2 });
  } else {
    // Broken state keeps the upper shard pane at LOD2 so silhouette & glass stay consistent
    k.box([-0.10, 1.18, 0.375], [0.58, 0.54, 0.012], glassMat, { lod: 2 });
  }

  // Top solid-colour backlit header band (zero text/logos)
  k.panel(topCap, '+z', { x: -0.10, y: 0.02, w: 0.58, h: 0.09 }, isOn ? accentBand : 'plastic_black', { lod: 1, proud: 0.010 });

  // Interior display bay lining & backlit side strips
  k.box([-0.10, 0.52, -0.038], [0.57, 1.19, 0.018], bayBackMat, { lod: 1, skip: ['-z', '+y', '-y'] });
  k.box([-0.375, 0.54, 0.31], [0.018, 1.14, 0.028], ledStrip, { lod: 1 });
  k.box([0.175, 0.54, 0.31], [0.018, 1.14, 0.028], ledStrip, { lod: 1 });

  // 4 display shelves stocked with solid-colour cans/bottles (no text/logos)
  const shelfYs = [0.68, 0.94, 1.20, 1.46];
  const itemMats = ['plastic_red', 'plastic_blue', 'plastic_green', 'plastic_yellow', 'plastic_orange', 'glass_bottle'];
  for (let r = 0; r < shelfYs.length; r++) {
    const sy = shelfYs[r];
    const brokenShift = isBroken && r === 1 ? 0.03 : 0;
    k.box([-0.10, sy - brokenShift, 0.14], [0.56, 0.016, 0.34], 'metal_dark', { lod: 1 });
    if (k.lod <= 1) {
      const cols = k.lod === 0 ? 5 : 3;
      for (let i = 0; i < cols; i++) {
        if (isBroken && ((r + i) % 3 === 0)) continue; // knocked/missing stock when broken
        const ix = -0.31 + (i + 0.5) * (0.42 / cols);
        const imat = itemMats[(r * 3 + i) % itemMats.length];
        const isBottle = r >= 2;
        const h = isBottle ? 0.17 : 0.115;
        const rad = isBottle ? 0.026 : 0.028;
        const lean = isBroken && i === 1 ? 0.04 : 0;
        k.limb([ix, sy + 0.016 - brokenShift, 0.18], [ix + lean, sy + 0.016 - brokenShift + h, 0.18], rad, imat, { lod: 1, seg: Math.min(seg, 8) });
        if (k.lod === 0 && isBottle) {
          k.limb([ix + lean, sy + 0.016 - brokenShift + h, 0.18], [ix + lean, sy + 0.016 - brokenShift + h + 0.022, 0.18], 0.012, 'plastic_white', { lod: 0, seg: 6 });
        }
        if (k.lod === 0 && !isBottle) {
          // Vending coil ring in front of snack/can slot
          k.torus([ix, sy + 0.055 - brokenShift, 0.27], 0.024, 0.0045, 'chrome', { lod: 0, axis: 'z', seg: 8, tubeSeg: 4 });
        }
      }
    }
  }

  // Broken jagged glass shards along bottom sill
  if (isBroken && k.lod <= 1) {
    k.limb([-0.34, 0.52, 0.375], [-0.22, 0.72, 0.375], 0.008, 'glass_dark', { lod: 1, seg: 6 });
    k.limb([0.14, 0.52, 0.375], [0.02, 0.78, 0.375], 0.008, 'glass_dark', { lod: 1, seg: 6 });
    k.limb([-0.18, 1.18, 0.375], [0.04, 0.96, 0.375], 0.008, 'glass_dark', { lod: 0, seg: 6 });
  }

  // Right-side coin/card/keypad column
  const colPlate = k.panel(rightCol, '+z', { x: 0, y: 0.22, w: 0.22, h: 0.84 }, 'gun_black', { lod: 1, proud: 0.012 });
  // Small backlit screen (`screen` point size [0.12, 0.08])
  const scrMat = isOn ? 'screen_on' : (isBroken ? 'soot' : 'screen_off');
  k.panel(colPlate, '+z', { x: 0, y: 0.58, w: 0.13, h: 0.09 }, scrMat, { lod: 1, proud: 0.010 });
  k.point('screen', [0.33, 1.365, 0.425], [0, 0, 1], { kind: 'screen', size: [0.12, 0.08], up: [0, 1, 0] });

  // Card reader bezel + coin slot + return cup + keypad buttons
  k.panel(colPlate, '+z', { x: -0.04, y: 0.42, w: 0.08, h: 0.10 }, isOn ? 'plastic_green' : 'metal_dark', { lod: 1, proud: 0.010 });
  k.panel(colPlate, '+z', { x: 0.055, y: 0.44, w: 0.04, h: 0.07 }, 'chrome', { lod: 0, proud: 0.012 });
  k.panel(colPlate, '+z', { x: 0, y: 0.14, w: 0.15, h: 0.18 }, 'metal_dark', { lod: 1, proud: 0.010 });
  if (k.lod === 0) {
    for (let kr = 0; kr < 4; kr++) {
      for (let kc = 0; kc < 3; kc++) {
        k.panel(colPlate, '+z', { x: -0.042 + kc * 0.042, y: 0.16 + kr * 0.040, w: 0.026, h: 0.024 }, 'chrome', { lod: 0, proud: 0.020 });
      }
    }
  }
  k.point('use', [0.33, 1.00, 0.43], [0, 0, -1]);

  // Bottom delivery bin recess & hinged push flap
  const binFrame = k.panel(lowerBox, '+z', { x: -0.10, y: 0.14, w: 0.58, h: 0.28 }, 'gun_black', { lod: 1, proud: 0.012 });
  k.panel(binFrame, '+z', { x: 0, y: isBroken ? 0.02 : 0.06, w: 0.50, h: 0.18 }, 'plastic_black', { lod: 1, proud: 0.014 });

  if (isBroken) {
    addDamagePatches(k, lowerBox, '+z', [{ x: 0.31, y: 0.12, w: 0.18, h: 0.18 }], 'soot', 0);
    addDamagePatches(k, leftPier, '-x', [{ x: 0.02, y: 0.30, w: 0.22, h: 0.26 }], 'rust', 0);
  }
}

// -----------------------------------------------------------------------------
// 4. ATM — [0.65, 1.48, 0.72] recessed privacy-hooded bank kiosk (no text/logos)
// -----------------------------------------------------------------------------
function buildAtm(k, c) {
  const { isOn, isBroken, atmMat } = c;
  const body = isBroken ? 'metal_dark' : atmMat;
  const trim = 'chrome';
  const scrMat = isOn ? 'screen_on' : (isBroken ? 'glass_dark' : 'screen_off');

  // 18° screen tilt (tilted back from bottom to top): normal & slope-aligned up
  const th = (18 * Math.PI) / 180;
  const dirScr = [0, Math.sin(th), Math.cos(th)];
  const upScr = [0, Math.cos(th), -Math.sin(th)];

  // LOD2 silhouette (56 tris total at LOD2)
  // Lower safe pedestal base (y: 0.00..0.84, z: -0.34..+0.32)
  const pedBox = k.box([0, 0, -0.01], [0.62, 0.84, 0.66], body, { lod: 2, skip: ['-y'] });
  // Upper kiosk back housing (y: 0.84..1.48, z: -0.34..+0.08)
  const headBack = k.box([0, 0.84, -0.13], [0.62, 0.64, 0.42], body, { lod: 2, skip: ['-y'] });
  // Sloped front console block via k.profile rotated -90° around Y (profile +X -> +Z)
  // Exact 18° slope from [z=0.28, y=0] to [z=0.095, y=0.57]
  k.profile([0, 0.84, 0], [
    [0.06, 0],
    [0.28, 0],
    [0.095, 0.57],
    [0.06, 0.57],
  ], 0.54, 'gun_black', { lod: 2, rotY: -90 });
  // Left & right privacy cheek wings (y: 0.84..1.41, butt-jointed under hoodTop at y=1.41)
  const wingL = k.box([-0.29, 0.84, 0.21], [0.04, 0.57, 0.26], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  const wingR = k.box([0.29, 0.84, 0.21], [0.04, 0.57, 0.26], body, { lod: 2, skip: ['-y', '+y', '-z'] });
  // Top privacy hood visor (droops slightly forward when broken)
  const hoodTop = isBroken
    ? k.profile([0, 1.40, 0], [[0.08, 0.01], [0.34, -0.03], [0.34, 0.04], [0.08, 0.08]], 0.62, body, { lod: 2, rotY: -90 })
    : k.box([0, 1.41, 0.21], [0.62, 0.07, 0.26], body, { lod: 2, skip: ['-z'] });

  // Recessed toe-kick plinth & lower vault door panel (LOD 1)
  k.panel(pedBox, '+z', { x: 0, y: 0.02, w: 0.56, h: 0.07 }, 'plastic_black', { lod: 1, proud: 0.010 });
  const vaultDoor = k.panel(pedBox, '+z', { x: 0, y: 0.14, w: 0.50, h: 0.52 }, 'gun_metal', { lod: 1, proud: 0.010 });

  // Top fascia accent bar (solid colour only — zero text/logos)
  if (!isBroken) {
    k.panel(hoodTop, '+z', { x: 0, y: 0.014, w: 0.54, h: 0.042 }, isOn ? 'plastic_blue' : 'plastic_black', { lod: 1, proud: 0.010 });
  } else {
    k.box([0, 1.385, 0.345], [0.54, 0.042, 0.012], 'soot', { lod: 1, skip: ['-z'] });
  }

  // Sloped screen bezel frame + screen pane flush along the 18° front console slope (rotY: -90)
  const scY = 1.16, scZ = 0.176, scH = 0.26, scW = 0.35;
  const hz = (scH / 2) * upScr[2], hy = (scH / 2) * upScr[1];
  const nz = 0.014 * dirScr[2], ny = 0.014 * dirScr[1];
  // Outer bezel collar slightly wider & shallower than screen pane
  const bhz = ((scH + 0.04) / 2) * upScr[2], bhy = ((scH + 0.04) / 2) * upScr[1];
  const bnz = 0.008 * dirScr[2], bny = 0.008 * dirScr[1];
  k.profile([0, 0, 0], [
    [scZ - bhz, scY - bhy],
    [scZ - bhz + bnz, scY - bhy + bny],
    [scZ + bhz + bnz, scY + bhy + bny],
    [scZ + bhz, scY + bhy],
  ], scW + 0.04, 'gun_metal', { lod: 1, rotY: -90 });
  k.profile([0, 0, 0], [
    [scZ - hz, scY - hy],
    [scZ - hz + nz, scY - hy + ny],
    [scZ + hz + nz, scY + hy + ny],
    [scZ + hz, scY + hy],
  ], scW, scrMat, { lod: 1, rotY: -90 });

  // 4 tactile softkey bumps flanking left & right edges of the sloped screen (LOD 0)
  if (k.lod === 0) {
    for (let si = 0; si < 4; si++) {
      const tOff = -0.075 + si * 0.050;
      const sy = scY + tOff * upScr[1] + 0.008 * dirScr[1];
      const sz = scZ + tOff * upScr[2] + 0.008 * dirScr[2];
      for (const sx of [-0.215, 0.215]) {
        k.box([sx, sy, sz], [0.022, 0.016, 0.018], trim, { lod: 0 });
      }
    }
  }

  k.point('screen', [0, scY + ny + 0.001, scZ + nz + 0.002], dirScr, { kind: 'screen', size: [0.34, 0.25], up: upScr });

  // Angled keypad shelf deck jutting out at waist height (tilted when broken)
  k.box([0, 0.78, 0.335], [0.56, 0.08, 0.06], 'gun_metal', { lod: 1 });
  const kpTilt = isBroken ? -0.025 : 0;
  k.profile([0, 0.84, 0], [
    [0.14, 0.00],
    [0.33, -0.02 + kpTilt],
    [0.33, 0.015 + kpTilt],
    [0.14, 0.045],
  ], 0.24, 'metal', { lod: 1, rotY: -90 });

  // Tactile key bumps on keypad (LOD 0)
  if (k.lod === 0) {
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const kx = -0.075 + col * 0.048;
        const kz = 0.18 + r * 0.032;
        const ky = 0.878 - r * (0.005 + (isBroken ? 0.004 : 0));
        const kMat = col === 3 ? (r === 0 ? 'plastic_red' : r === 1 ? 'plastic_yellow' : 'plastic_green') : trim;
        k.box([kx, ky, kz], [0.028, 0.012, 0.020], kMat, { lod: 0, skip: ['-y'] });
      }
    }
  }
  k.point('use', [0, 0.88, 0.24], [0, 0, -1]);

  // Card reader slot & receipt slot on right side of console
  k.box([0.19, 0.86, 0.24], [0.075, 0.055, 0.085], isOn ? 'plastic_green' : 'plastic_black', { lod: 1 });
  if (k.lod === 0) {
    k.box([0.19, 0.915, 0.27], [0.050, 0.012, 0.025], isOn ? 'light_amber' : 'metal_dark', { lod: 0, skip: ['-y'] });
    // Receipt dispenser slot on left of console (+ tiny paper slip when on)
    k.box([-0.19, 0.865, 0.24], [0.070, 0.028, 0.055], 'plastic_black', { lod: 0 });
    if (isOn) {
      k.box([-0.19, 0.875, 0.28], [0.048, 0.010, 0.045], 'paper', { lod: 0 });
    }
  }
  // Cash dispenser slot & protruding lip
  k.panel(pedBox, '+z', { x: -0.04, y: 0.69, w: 0.30, h: 0.075 }, 'plastic_black', { lod: 1, proud: 0.018 });
  k.box([-0.04, 0.68, 0.345], [0.28, 0.014, 0.045], trim, { lod: 1 });

  // Under-hood overhead downlight bar (LOD 0/1)
  k.box([0, 1.395, 0.21], [0.44, 0.016, 0.05], isOn ? 'lamp_glow' : 'lens', { lod: 1, skip: ['+y'] });

  if (isBroken) {
    // Diagonal crack bars across screen + scorch & rust grime
    k.limb([-0.12, 1.06, 0.21], [0.12, 1.25, 0.145], 0.006, 'soot', { lod: 0, seg: 6 });
    k.limb([0.09, 1.07, 0.205], [-0.08, 1.22, 0.155], 0.005, 'soot', { lod: 0, seg: 6 });
    addDamagePatches(k, vaultDoor, '+z', [{ x: -0.05, y: 0.28, w: 0.28, h: 0.18 }], 'soot', 0);
    addDamagePatches(k, headBack, '-x', [{ x: 0.02, y: 0.24, w: 0.22, h: 0.18 }], 'rust', 0);
    addDamagePatches(k, wingR, '+x', [{ x: 0, y: 0.28, w: 0.16, h: 0.20 }], 'soot', 0);
  }
}
