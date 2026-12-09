// First aid and medical family (kit v2, docs/item-models.md): first aid box, doctor's bag, bandage roll, defib case.
// Frame: held items (items.json held: true) — origin = grip_r at [0, 0, 0], +Z forward, +Y up.
// k.ground(-10) keeps all undersides closed solids for parts below/near y = 0.
export const meta = {
  id: 'first_aid',
  kit: 2,
  group: 'item',
  title: 'First aid and medical',
  status: 'review',
  author: 'antigravity',
  params: {
    variant: { list: ['box', 'doctor_bag', 'bandage', 'defib'] },
    state: { list: ['closed', 'open'] },
  },
  defaults: { variant: 'box', state: 'closed', seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'first aid box (closed)', variant: 'box', state: 'closed', seed: 1 },
    { name: 'first aid box (open)', variant: 'box', state: 'open', seed: 2 },
    { name: 'doctor bag', variant: 'doctor_bag', state: 'closed', seed: 3 },
    { name: 'doctor bag (open)', variant: 'doctor_bag', state: 'open', seed: 5 },
    { name: 'bandage roll', variant: 'bandage', state: 'closed', seed: 4 },
    { name: 'defib case (open)', variant: 'defib', state: 'open', seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const open = p.state === 'open';
  ({
    box: buildBox,
    doctor_bag: buildDoctorBag,
    bandage: buildBandage,
    defib: buildDefib,
  })[p.variant]?.(k, p, { seg, open });
}

// 1. Molded green or red first-aid box with white cross of raised bars, front handle & hinged lid
function buildBox(k, p, { seg, open }) {
  const body = k.pick(['plastic_green', 'plastic_red'], 'box colour');
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Carry handle on the +Z front edge (grip bar at [0, 0, 0])
  k.limb([-0.055, 0, 0], [0.055, 0, 0], 0.009, 'plastic_white', {
    lod: 2,
    seg: k.lod === 2 ? 4 : seg,
    caps: k.lod < 2,
  });
  for (const sx of [-0.055, 0.055]) {
    k.limb([sx, 0, -0.025], [sx, 0, 0], 0.007, 'plastic_white', { lod: 0, seg: 6 });
  }

  // Lower tray base (LOD2 mass up to +0.014 so LOD2 has a tight 1 mm seam with lid)
  k.box([0, -0.062, -0.115], [0.32, 0.076, 0.18], body, { lod: 2 });

  // Front latches (+Z) and back hinges (-Z)
  for (const sx of [-0.105, 0.105]) {
    k.box([sx, -0.002, -0.020], [0.028, 0.026, 0.010], 'plastic_white', { lod: 0, skip: ['-z'] });
    k.limb([sx - 0.016, 0.014, -0.207], [sx + 0.016, 0.014, -0.207], 0.005, 'metal_dark', { lod: 0, seg: 6 });
  }

  // White inner organiser liner + dividers & medical supplies (enclosed cleanly inside closed lid)
  k.box([0, 0.014, -0.115], [0.292, 0.009, 0.156], 'plastic_white', { lod: 1, skip: ['-y'] });
  k.box([0.010, 0.023, -0.115], [0.008, 0.012, 0.148], 'plastic_white', { lod: 0, skip: ['-y'] });
  k.box([-0.067, 0.023, -0.115], [0.146, 0.012, 0.008], 'plastic_white', { lod: 0, skip: ['-y'] });
  k.box([-0.070, 0.023, -0.072], [0.110, 0.011, 0.052], 'paper', { lod: 0, skip: ['-y'] });
  k.limb([-0.115, 0.031, -0.155], [-0.035, 0.031, -0.155], 0.009, 'plastic_white', { lod: 0, seg: 8 });
  k.limb([0.055, 0.031, -0.150], [0.112, 0.031, -0.150], 0.009, 'glass_bottle', { lod: 0, seg: 8 });
  k.limb([0.112, 0.031, -0.150], [0.124, 0.031, -0.150], 0.006, 'plastic_white', { lod: 0, seg: 8 });
  k.limb([0.055, 0.028, -0.078], [0.120, 0.028, -0.064], 0.004, 'blade', { lod: 0, seg: 6 });

  // Hinged lid with raised white cross (3 flush-butted bars -> zero coplanar overlap, 9 mm proud)
  k.joint('lid', { pivot: [0, 0.015, -0.205], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 105, rest: open ? 95 : 0 }, () => {
    k.box([0, 0.015, -0.115], [0.32, 0.044, 0.18], body, { lod: 2 });
    k.box([0, 0.059, -0.115], [0.110, 0.009, 0.032], 'plastic_white', { lod: 2, skip: ['-y'] });
    k.box([0, 0.059, -0.0795], [0.032, 0.009, 0.039], 'plastic_white', { lod: 2, skip: ['-y', '-z'] });
    k.box([0, 0.059, -0.1505], [0.032, 0.009, 0.039], 'plastic_white', { lod: 2, skip: ['-y', '+z'] });
  });
}

// 2. Classic Gladstone leather doctor's bag with curved soft profile, brass frame, and hinged mouth
function buildDoctorBag(k, p, { seg, open }) {
  const leather = k.pick(['leather', 'wood_stock', 'gun_black'], 'bag leather');
  const trim = k.pick(['brass', 'chrome'], 'bag clasp');
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Lower curved leather belly (extruded along X via rotY: 90)
  const lowerPts = [
    [-0.082, 0], [0.082, 0], [0.092, 0.045], [0.084, 0.105],
    [0.055, 0.153], [-0.055, 0.153], [-0.084, 0.105], [-0.092, 0.045],
  ];
  k.profile([0, -0.248, 0], lowerPts, 0.35, leather, { lod: 2, rotY: 90 });

  // Softly pleated side gussets + bottom brass studs
  for (const sx of [-0.172, 0.172]) {
    k.ball([sx, -0.172, 0], 0.082, leather, { lod: 1, squash: [0.30, 0.88, 0.96], detail: 0 });
  }
  for (const sx of [-0.135, 0.135]) {
    for (const sz of [-0.052, 0.052]) {
      k.ball([sx, -0.246, sz], 0.007, trim, { lod: 0, squash: [1, 0.6, 1], detail: 0 });
    }
  }

  // Front strap belts & medical cross emblem (LOD0/1)
  for (const sx of [-0.095, 0.095]) {
    k.limb([sx, -0.240, 0.084], [sx, -0.115, 0.072], 0.006, 'wood_stock', { lod: 0, seg: 6 });
    k.box([sx, -0.155, 0.086], [0.018, 0.016, 0.006], trim, { lod: 0 });
  }

  // Interior medical gear (visible when the Gladstone mouth swings open)
  k.limb([-0.08, -0.115, -0.01], [0.06, -0.105, 0.01], 0.012, 'plastic_white', { lod: 0, seg: 8 });
  k.limb([-0.03, -0.105, -0.02], [-0.03, -0.075, -0.02], 0.011, 'glass_bottle', { lod: 0, seg: 8 });
  k.limb([-0.03, -0.075, -0.02], [-0.03, -0.067, -0.02], 0.007, 'plastic_white', { lod: 0, seg: 8 });
  k.limb([0.04, -0.108, 0.0], [0.10, -0.092, 0.01], 0.004, 'rubber', { lod: 0, seg: 6 });
  k.ball([0.105, -0.090, 0.01], 0.012, 'chrome', { lod: 0, squash: [1, 0.5, 1], detail: 0 });

  // Hinged upper leather mouth + frame + top arch carry handle
  k.joint('lid', { pivot: [0, -0.095, -0.055], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 85, rest: open ? 72 : 0 }, () => {
    const upperPts = [
      [-0.055, 0], [0.055, 0], [0.046, 0.028],
      [0.020, 0.048], [-0.020, 0.048], [-0.046, 0.028],
    ];
    k.profile([0, -0.095, 0], upperPts, 0.34, leather, { lod: 2, rotY: 90 });

    // Top carry handle (grip bar at [0, 0, 0] at rest)
    k.limb([-0.055, 0, 0], [0.055, 0, 0], 0.011, leather, {
      lod: 2,
      seg: k.lod === 2 ? 4 : seg,
      caps: k.lod < 2,
    });
    for (const sx of [-0.078, 0.078]) {
      k.limb([sx, -0.048, 0], [sx * 0.72, 0, 0], 0.0085, leather, { lod: 1, seg: 6 });
      k.ball([sx, -0.048, 0], 0.010, trim, { lod: 0, detail: 0 });
    }

    // Brass jaw frame + center clasp
    k.limb([-0.172, -0.048, 0], [0.172, -0.048, 0], 0.007, trim, { lod: 1, seg: 6 });
    k.box([0, -0.068, 0.036], [0.032, 0.024, 0.012], trim, { lod: 0 });
  });
}

// 3. Cylindrical gauze bandage roll with cardboard core and trailing flap when open
function buildBandage(k, p, { seg, open }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Main white gauze cylinder along +Z (0.08 m long, 0.058 m diameter)
  k.limb([0, 0, -0.040], [0, 0, 0.040], 0.029, 'plastic_white', {
    lod: 2,
    seg: k.lod === 2 ? 6 : seg,
  });

  // Cardboard inner core + hollow bore + concentric wrap groove visible at both ends
  k.limb([0, 0, -0.041], [0, 0, 0.041], 0.011, 'cardboard', { lod: 1, seg: 8 });
  k.limb([0, 0, -0.0415], [0, 0, 0.0415], 0.008, 'soot', { lod: 0, seg: 8 });
  k.limb([0, 0, -0.0405], [0, 0, 0.0405], 0.021, 'paper', { lod: 0, seg: 10 });

  // Outer wrap ridge / end tab (closed = tucked neatly, open = unrolled gauze strip)
  if (!open) {
    k.box([0.027, 0.003, 0], [0.006, 0.014, 0.078], 'paper', { lod: 0 });
  } else {
    k.box([0.032, -0.042, 0], [0.004, 0.056, 0.076], 'paper', { lod: 1 });
    k.box([0.056, -0.070, 0], [0.052, 0.004, 0.076], 'paper', { lod: 0 });
  }
}

// 4. Rugged portable AED / defibrillator case with hinged lid, glowing status panel & shock button
function buildDefib(k, p, { seg, open }) {
  const shell = k.pick(['plastic_yellow', 'plastic_orange'], 'defib shell');
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('screen', [-0.04, 0.021, -0.155], [0, 1, 0], { kind: 'screen', size: [0.10, 0.065], up: [0, 0, -1] });

  // Integrated front carry handle (+Z, grip_r at [0, 0, 0])
  k.limb([-0.055, 0, 0], [0.055, 0, 0], 0.010, 'plastic_black', {
    lod: 2,
    seg: k.lod === 2 ? 4 : seg,
    caps: k.lod < 2,
  });
  for (const sx of [-0.055, 0.055]) {
    k.limb([sx, 0, -0.023], [sx, 0, 0], 0.008, 'plastic_black', { lod: 0, seg: 6 });
  }

  // Lower rugged housing (LOD2) + rounded rubber corner bumpers (LOD1)
  k.box([0, -0.056, -0.130], [0.292, 0.058, 0.215], shell, { lod: 2 });
  for (const sx of [-0.144, 0.144]) {
    for (const sz of [-0.232, -0.028]) {
      k.limb([sx, -0.056, sz], [sx, 0.012, sz], 0.010, 'plastic_black', { lod: 1, seg: 6 });
    }
  }

  // Front latch tabs
  for (const sx of [-0.102, 0.102]) {
    k.box([sx, -0.002, -0.018], [0.026, 0.026, 0.009], 'plastic_black', { lod: 0, skip: ['-z'] });
  }

  // AED control deck sitting on top of lower housing (each layer >= 9 mm proud -> zero coplanar overlap)
  k.box([0, 0.002, -0.130], [0.260, 0.009, 0.180], 'plastic_black', { lod: 1, skip: ['-y'] });
  k.box([-0.040, 0.011, -0.155], [0.110, 0.009, 0.075], open ? 'screen_on' : 'screen_off', { lod: 1, skip: ['-y'] });
  k.cyl([0.075, 0.011, -0.135], 0.022, 0.010, open ? 'light_red' : 'plastic_red', { lod: 1, seg: 10 });
  k.cyl([0.075, 0.011, -0.185], 0.011, 0.009, open ? 'plastic_green' : 'metal_dark', { lod: 0, seg: 8 });
  k.box([0.075, 0.011, -0.095], [0.020, 0.009, 0.012], open ? 'light_amber' : 'metal_dark', { lod: 0, skip: ['-y'] });

  // Electrode pad pouches + coiled cable in front bay
  k.box([-0.055, 0.011, -0.072], [0.085, 0.010, 0.048], 'plastic_white', { lod: 0, skip: ['-y'] });
  k.box([0.045, 0.011, -0.072], [0.085, 0.010, 0.048], 'plastic_blue', { lod: 0, skip: ['-y'] });
  k.limb([-0.012, 0.020, -0.098], [0.004, 0.020, -0.072], 0.003, 'rubber', { lod: 0, seg: 6 });

  // Hinged protective cover lid with top bumper ribs & clear status window (9 mm proud -> zero coplanar overlap)
  k.joint('lid', { pivot: [0, 0.021, -0.2375], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 105, rest: open ? 95 : 0 }, () => {
    k.box([0, 0.022, -0.130], [0.292, 0.036, 0.215], shell, { lod: 2 });
    for (const sx of [-0.115, 0.115]) {
      k.box([sx, 0.058, -0.130], [0.028, 0.009, 0.195], 'plastic_black', { lod: 2, skip: ['-y'] });
    }
    k.box([0, 0.058, -0.130], [0.110, 0.009, 0.075], 'glass_clear', { lod: 1, skip: ['-y'] });
  });
}
