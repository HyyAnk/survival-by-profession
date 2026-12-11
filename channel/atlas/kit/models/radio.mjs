// Walkie-talkie / radio family (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r [0, 0, 0], +Z = front (speaker/face), +Y = up.
export const meta = {
  id: 'radio',
  kit: 2,
  group: 'item',
  title: 'Walkie-talkie / radio',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['walkie', 'handset', 'field_radio', 'desk_radio'] },
    state: { list: ['new', 'worn'] },
    on: { bool: true },
  },
  defaults: { variant: 'walkie', state: 'new', on: false, seed: 1 },
  anchors: ['grip_r', 'speaker'],
  samples: [
    { name: 'walkie, on', variant: 'walkie', on: true, seed: 1 },
    { name: 'handset', variant: 'handset', on: false, seed: 2 },
    { name: 'field radio, on', variant: 'field_radio', on: true, seed: 3 },
    { name: 'desk radio, on', variant: 'desk_radio', on: true, seed: 4 },
    { name: 'walkie, worn', variant: 'walkie', state: 'worn', on: false, seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';
  const screen = p.on ? 'screen_on' : 'screen_off';
  const led = p.on ? 'light_red' : 'lens';
  const ctx = { seg, worn, screen, led };
  ({ walkie, handset, field_radio: fieldRadio, desk_radio: deskRadio })[p.variant]?.(k, p, ctx);
}

// Handheld VHF/UHF radio (0.06 × 0.24 × 0.035 m including whip antenna)
function walkie(k, p, { seg, worn, screen, led }) {
  const y = (v) => v - 0.055;
  const body = worn ? 'metal_dark' : k.pick(['olive', 'gun_black', 'plastic_yellow', 'plastic_black'], 'walkie body');
  const isDark = body === 'gun_black' || body === 'plastic_black' || body === 'metal_dark';
  const grilleMat = isDark ? 'metal' : 'gun_black';
  const accent = worn ? 'gun_metal' : 'rubber';

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);

  // Main housing (LOD 2 silhouette)
  k.box([0, y(0.010), 0], [0.052, 0.138, 0.028], body, { lod: 2 });
  // Tapered rubber whip antenna (reaches v = 0.240 m)
  const tipX = worn ? 0.020 : 0.015;
  k.limb([0.015, y(0.146), -0.002], [tipX, y(0.237), -0.002], 0.005, 'rubber', { lod: 2, seg: Math.min(seg, 8), rEnd: 0.0026 });
  k.limb([0.015, y(0.146), -0.002], [0.015, y(0.163), -0.002], 0.0068, 'metal_dark', { lod: 1, seg: Math.min(seg, 6) });
  if (k.lod === 0) {
    k.cyl([0.015, y(0.148), -0.002], 0.0072, 0.005, 'brass', { lod: 0, seg: 8 });
    k.ball([tipX, y(0.237), -0.002], 0.003, 'rubber', { lod: 0 });
  }
  k.point('antenna', [tipX, y(0.240), -0.002], [0, 1, 0]);

  // Top shoulder bezel & bottom rubber boot
  k.frustum([0, y(0.148), 0], [0.052, 0.007, 0.028], [0.044, 0.022], accent, { lod: 1 });
  k.box([0, y(0.0), 0], [0.054, 0.010, 0.030], 'rubber', { lod: 1, skip: ['+y'] });

  // Top rotary volume/channel knob (hinge about Y)
  k.joint('knob', { pivot: [-0.012, y(0.155), 0], axis: [0, 1, 0], kind: 'hinge', min: -135, max: 135, rest: 0 }, () => {
    k.cyl([-0.012, y(0.155), 0], 0.007, 0.016, 'rubber', { lod: 1, seg: Math.min(seg, 8) });
    k.box([-0.012, y(0.171), 0.0025], [0.0035, 0.0035, 0.009], 'plastic_orange', { lod: 0 });
  });

  // Side push-to-talk (PTT) button (slides inward along +X)
  k.box([-0.026, y(0.085), 0], [0.004, 0.040, 0.016], 'gun_black', { lod: 0, skip: ['+x'] });
  k.joint('ptt', { pivot: [-0.028, y(0.105), 0], axis: [1, 0, 0], kind: 'slide', min: 0, max: 0.0045 }, () => {
    k.box([-0.029, y(0.088), 0], [0.0055, 0.034, 0.013], 'plastic_orange', { lod: 1 });
    if (k.lod === 0) {
      for (const dv of [0.094, 0.105, 0.116]) {
        k.box([-0.032, y(dv), 0], [0.0025, 0.003, 0.010], 'gun_black', { lod: 0, skip: ['+x'] });
      }
    }
  });
  if (k.lod === 0) {
    k.box([-0.0265, y(0.068), 0], [0.003, 0.008, 0.008], 'rubber', { lod: 0, skip: ['+x'] });
    k.box([-0.0265, y(0.054), 0], [0.003, 0.008, 0.008], 'rubber', { lod: 0, skip: ['+x'] });
    for (const dv of [0.028, 0.040, 0.052, 0.064]) {
      k.box([0.0265, y(dv), 0], [0.003, 0.004, 0.016], 'rubber', { lod: 0, skip: ['-x'] });
    }
  }

  // Front speaker grille: raised horizontal bars on +Z
  for (let i = 0; i < 5; i++) {
    const gv = 0.097 + i * 0.0085;
    k.box([0, y(gv), 0.0155], [0.039, 0.0036, 0.004], grilleMat, { lod: i % 2 === 0 ? 1 : 0, skip: ['-z'] });
  }
  k.point('speaker', [0, y(0.114), 0.018], [0, 0, 1]);

  // Status LED + LCD display + keypad
  k.limb([-0.017, y(0.140), 0.013], [-0.017, y(0.140), 0.018], 0.003, led, { lod: 0, seg: 6 });
  k.box([0, y(0.064), 0.0155], [0.034, 0.019, 0.0035], screen, { lod: 1, skip: ['-z'] });
  k.point('screen', [0, y(0.0735), 0.018], [0, 0, 1], { kind: 'screen', size: [0.034, 0.019], up: [0, 1, 0] });
  if (k.lod === 0) {
    // Frame around LCD (no overlap with screen)
    k.box([0, y(0.084), 0.0155], [0.040, 0.003, 0.004], 'gun_black', { lod: 0, skip: ['-z'] });
    k.box([0, y(0.060), 0.0155], [0.040, 0.003, 0.004], 'gun_black', { lod: 0, skip: ['-z'] });
    k.box([-0.0185, y(0.064), 0.0155], [0.003, 0.019, 0.004], 'gun_black', { lod: 0, skip: ['-z'] });
    k.box([0.0185, y(0.064), 0.0155], [0.003, 0.019, 0.004], 'gun_black', { lod: 0, skip: ['-z'] });
    // 3x3 keypad
    for (const r of [0, 1, 2]) {
      for (const c of [-1, 0, 1]) {
        k.box([c * 0.012, y(0.020 + r * 0.010), 0.0155], [0.0085, 0.005, 0.0035], r === 2 && c === 0 ? 'plastic_white' : 'rubber', { lod: 0, skip: ['-z'] });
      }
    }
  }

  // Rear belt clip on -Z (compact profile to stay near 0.035 m total depth)
  k.box([0, y(0.110), -0.0155], [0.022, 0.012, 0.004], 'gun_black', { lod: 1, skip: ['+z'] });
  k.box([0, y(0.048), -0.018], [0.017, 0.066, 0.003], worn ? 'rust' : 'metal_dark', { lod: 1 });
  k.box([0, y(0.042), -0.020], [0.017, 0.008, 0.0035], 'metal_dark', { lod: 0 });
  k.point('belt', [0, y(0.085), -0.019], [0, 0, -1]);
  k.point('mount_belt', [0, y(0.085), -0.019], [0, -1, 0], { up: [0, 0, 1] });

  // Worn edge scuffs
  if (worn && k.lod === 0) {
    k.box([0.0245, y(0.125), 0.0125], [0.004, 0.014, 0.004], 'metal', { lod: 0 });
    k.box([-0.0245, y(0.032), 0.0125], [0.004, 0.012, 0.004], 'metal', { lod: 0 });
  }
}

// Compact tactical shoulder-mic / speaker-mic (0.06 × 0.09 × 0.03 m)
function handset(k, p, { seg, worn, led }) {
  const y = (v) => v - 0.045;
  const body = worn ? 'metal_dark' : k.pick(['olive', 'plastic_black', 'gun_black'], 'handset body');

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, -1]);

  // Ergonomic contoured shell (profile extruded across X)
  const pts = [
    [-0.010, 0.010],
    [0.011, 0.010],
    [0.014, 0.050],
    [0.012, 0.082],
    [-0.011, 0.082],
    [-0.013, 0.046],
  ];
  k.profile([0, y(0), 0], pts, 0.052, body, { lod: 2, rotY: -90 });

  // Bottom coiled cord strain-relief boot (reaches v = 0.000)
  k.limb([0, y(0.012), 0], [0, y(0.000), 0], 0.0065, 'rubber', { lod: 2, rEnd: 0.004, seg: Math.min(seg, 8) });
  if (k.lod === 0) {
    k.limb([0, y(0.008), 0], [0, y(0.005), 0], 0.0075, 'gun_black', { lod: 0, seg: 8 });
    k.limb([0, y(0.004), 0], [0, y(0.001), 0], 0.0072, 'gun_black', { lod: 0, seg: 8 });
  }

  // Round speaker housing & contrasting grille bars on +Z
  k.limb([0, y(0.058), 0.012], [0, y(0.058), 0.015], 0.020, 'gun_black', { lod: 1, seg });
  for (let i = 0; i < 4; i++) {
    const gv = 0.046 + i * 0.0075;
    k.box([0, y(gv), 0.0155], [0.028, 0.0032, 0.0035], 'metal', { lod: i % 2 === 0 ? 1 : 0, skip: ['-z'] });
  }
  k.point('speaker', [0, y(0.058), 0.018], [0, 0, 1]);

  // Mic pinhole & tiny status indicator
  if (k.lod === 0) {
    k.limb([0, y(0.024), 0.011], [0, y(0.024), 0.0145], 0.004, 'gun_black', { lod: 0, seg: 6 });
    k.limb([0.014, y(0.074), 0.011], [0.014, y(0.074), 0.0145], 0.0026, led, { lod: 0, seg: 6 });
    k.box([0.0265, y(0.060), 0], [0.003, 0.012, 0.009], 'rubber', { lod: 0, skip: ['-x'] });
  }

  // Side PTT bar (slides inward along +X)
  k.joint('ptt', { pivot: [-0.026, y(0.048), 0], axis: [1, 0, 0], kind: 'slide', min: 0, max: 0.0045 }, () => {
    k.box([-0.0275, y(0.028), 0], [0.005, 0.038, 0.014], 'plastic_orange', { lod: 1 });
    if (k.lod === 0) {
      for (const dv of [0.035, 0.047, 0.059]) {
        k.box([-0.0305, y(dv), 0], [0.0025, 0.003, 0.011], 'gun_black', { lod: 0, skip: ['+x'] });
      }
    }
  });

  // Top channel/volume knob (hinge about Y)
  k.joint('knob', { pivot: [0.013, y(0.081), -0.001], axis: [0, 1, 0], kind: 'hinge', min: -135, max: 135, rest: 0 }, () => {
    k.cyl([0.013, y(0.081), -0.001], 0.007, 0.010, 'gun_metal', { lod: 1, seg: Math.min(seg, 8) });
    k.box([0.013, y(0.089), 0.002], [0.003, 0.003, 0.007], 'plastic_orange', { lod: 0 });
  });

  // Rear alligator clip on -Z
  k.box([0, y(0.035), -0.015], [0.018, 0.036, 0.004], worn ? 'rust' : 'metal_dark', { lod: 1 });
  k.box([0, y(0.058), -0.0175], [0.016, 0.016, 0.004], 'gun_metal', { lod: 0 });
  k.point('mount_belt', [0, y(0.045), -0.016], [0, -1, 0], { up: [0, 0, 1] });

  if (worn && k.lod === 0) {
    k.box([-0.022, y(0.072), 0.011], [0.005, 0.007, 0.004], 'metal', { lod: 0 });
  }
}

// Rugged military manpack / PRC field transceiver (0.30 × 0.25 × 0.12 m)
function fieldRadio(k, p, { seg, worn, screen, led }) {
  const y = (v) => v - 0.235;
  const body = worn ? 'olive' : k.pick(['olive', 'tan', 'car_6'], 'field body');
  const cage = 'gun_black';
  const fseg = Math.min(seg, 6);

  // Top carry handle grip at [0, 0, 0]
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('handle', [0, 0, 0], [0, 1, 0]);
  k.point('mount_back', [0, y(0.11), -0.052], [0, 1, 0], { up: [0, 0, 1] });
  k.point('mount_chest', [0, y(0.11), 0.052], [0, 1, 0], { up: [0, 0, -1] });

  // Main upper chassis (LOD 2) + lower battery pack
  k.box([0, y(0.062), 0], [0.264, 0.124, 0.104], body, { lod: 2 });
  k.box([0, y(0.012), 0], [0.262, 0.050, 0.102], 'metal_dark', { lod: 1, skip: ['+y'] });

  // Roll-cage protective side bars & top carry handle (LOD 2)
  k.limb([-0.141, y(0.065), 0], [-0.141, y(0.235), 0], 0.010, cage, { lod: 2, seg: fseg, caps: k.lod === 0 });
  k.limb([0.141, y(0.065), 0], [0.141, y(0.235), 0], 0.010, cage, { lod: 2, seg: fseg, caps: k.lod === 0 });
  k.limb([-0.141, y(0.235), 0], [0.141, y(0.235), 0], 0.010, cage, { lod: 2, seg: fseg });
  // Lower side cross-struts & padded center handle grip
  k.limb([-0.141, y(0.070), 0], [-0.128, y(0.070), 0], 0.009, cage, { lod: 1, seg: fseg, caps: false });
  k.limb([0.141, y(0.070), 0], [0.128, y(0.070), 0], 0.009, cage, { lod: 1, seg: fseg, caps: false });
  k.limb([-0.055, y(0.235), 0], [0.055, y(0.235), 0], 0.0135, 'rubber', { lod: 1, seg: fseg });

  // Rubber feet & battery clamp latches
  for (const fx of [-0.105, 0.105]) {
    for (const fz of [-0.036, 0.036]) {
      k.cyl([fx, y(0.0), fz], 0.012, 0.012, 'rubber', { lod: 0, seg: 6 });
    }
  }
  for (const sx of [-0.135, 0.135]) {
    k.box([sx, y(0.048), 0], [0.007, 0.024, 0.018], 'metal', { lod: 0 });
  }

  // Top whip antenna socket & folded whip
  k.cyl([0.095, y(0.186), -0.024], 0.012, 0.022, 'brass', { lod: 1, seg: fseg });
  k.cyl([0.095, y(0.208), -0.024], 0.008, 0.014, 'metal_dark', { lod: 0, seg: 6 });
  k.limb([0.095, y(0.220), -0.024], [-0.045, y(0.244), -0.032], 0.0045, 'rubber', { lod: 2, rEnd: 0.0028, seg: fseg });

  // Front control panel on +Z
  k.box([0, y(0.172), 0.054], [0.244, 0.008, 0.007], cage, { lod: 1, skip: ['-z'] });
  k.box([0, y(0.072), 0.054], [0.244, 0.008, 0.007], cage, { lod: 1, skip: ['-z'] });

  // Speaker circular recess + raised grille bars
  k.limb([-0.068, y(0.132), 0.051], [-0.068, y(0.132), 0.057], 0.032, 'gun_black', { lod: 1, seg: fseg });
  for (let i = 0; i < 5; i++) {
    const gv = 0.114 + i * 0.009;
    k.box([-0.068, y(gv), 0.0575], [0.052, 0.004, 0.004], 'metal', { lod: i % 2 === 0 ? 1 : 0, skip: ['-z'] });
  }
  k.point('speaker', [-0.068, y(0.132), 0.060], [0, 0, 1]);

  // Frequency LCD window + LED (screen stands 9 mm proud of chassis +z = 0.052 to avoid z-fighting)
  k.box([0.045, y(0.138), 0.0565], [0.072, 0.024, 0.009], screen, { lod: 1, skip: ['-z'] });
  if (k.lod === 0) {
    k.box([0.045, y(0.162), 0.057], [0.080, 0.004, 0.010], 'gun_black', { lod: 0, skip: ['-z'] });
    k.box([0.045, y(0.134), 0.057], [0.080, 0.004, 0.010], 'gun_black', { lod: 0, skip: ['-z'] });
    k.box([0.007, y(0.138), 0.057], [0.004, 0.024, 0.010], 'gun_black', { lod: 0, skip: ['-z'] });
    k.box([0.083, y(0.138), 0.057], [0.004, 0.024, 0.010], 'gun_black', { lod: 0, skip: ['-z'] });
  }
  k.point('screen', [0.045, y(0.150), 0.061], [0, 0, 1], { kind: 'screen', size: [0.072, 0.024], up: [0, 1, 0] });
  k.limb([0.095, y(0.150), 0.051], [0.095, y(0.150), 0.059], 0.004, led, { lod: 0, seg: 6 });

  // Main tuning / mode knob (hinge about Z)
  k.joint('knob', { pivot: [0.072, y(0.102), 0.052], axis: [0, 0, 1], kind: 'hinge', min: -135, max: 135, rest: 0 }, () => {
    k.limb([0.072, y(0.102), 0.052], [0.072, y(0.102), 0.068], 0.017, 'gun_black', { lod: 1, seg: fseg });
    k.box([0.072, y(0.112), 0.069], [0.005, 0.012, 0.004], 'plastic_white', { lod: 0 });
  });

  if (k.lod === 0) {
    k.limb([0.016, y(0.102), 0.052], [0.016, y(0.102), 0.064], 0.011, 'metal_dark', { lod: 0, seg: 8 });
    k.limb([-0.095, y(0.088), 0.051], [-0.095, y(0.088), 0.063], 0.009, 'brass', { lod: 0, seg: 8 });
    k.limb([-0.040, y(0.088), 0.052], [-0.040, y(0.094), 0.063], 0.003, 'chrome', { lod: 0, seg: 6 });
    if (worn) {
      k.box([-0.128, y(0.165), 0.048], [0.016, 0.014, 0.010], 'metal', { lod: 0 });
      k.box([0.118, y(0.032), -0.048], [0.018, 0.014, 0.010], 'rust', { lod: 0 });
    }
  }
}

// Base-station CB / dispatch transceiver (0.25 × 0.14 × 0.18 m)
function deskRadio(k, p, { seg, worn, screen, led }) {
  const y = (v) => v - 0.112;
  const body = worn ? 'metal_dark' : k.pick(['gun_black', 'metal_dark', 'car_4'], 'desk body');
  const faceMat = worn ? 'gun_metal' : 'metal';

  // Grip on top-center so a hand picking up the base unit holds it cleanly
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Sloped front main housing (LOD 2)
  const pts = [
    [-0.082, 0.008],
    [0.080, 0.008],
    [0.060, 0.112],
    [-0.082, 0.112],
  ];
  k.profile([0, y(0), 0], pts, 0.244, body, { lod: 2, rotY: -90 });

  // Four rubber feet
  for (const fx of [-0.098, 0.098]) {
    for (const fz of [-0.062, 0.060]) {
      k.cyl([fx, y(0.0), fz], 0.012, 0.009, 'rubber', { lod: 1, seg: 6 });
    }
  }

  // Brushed metal upper front faceplate & lower bezel
  k.box([0, y(0.014), 0.072], [0.228, 0.014, 0.014], faceMat, { lod: 1 });
  k.box([0, y(0.100), 0.056], [0.228, 0.012, 0.012], faceMat, { lod: 1 });

  // Front speaker grille (left side, raised horizontal bars)
  for (let i = 0; i < 6; i++) {
    const gv = 0.034 + i * 0.0095;
    const gz = 0.077 - i * 0.0018;
    k.box([-0.064, y(gv), gz], [0.078, 0.005, 0.007], 'metal', { lod: i % 2 === 0 ? 1 : 0 });
  }
  k.point('speaker', [-0.064, y(0.058), 0.080], [0, 0.19, 0.98]);

  // Frequency display window (upper right)
  k.box([0.044, y(0.070), 0.064], [0.094, 0.026, 0.008], 'gun_black', { lod: 1 });
  k.box([0.044, y(0.073), 0.069], [0.084, 0.020, 0.005], screen, { lod: 1, skip: ['-z'] });
  k.point('screen', [0.044, y(0.083), 0.072], [0, 0.19, 0.98], { kind: 'screen', size: [0.084, 0.020], up: [0, 0.98, -0.19] });

  // Main tuning knob (hinge about Z)
  k.joint('knob', { pivot: [0.084, y(0.044), 0.071], axis: [0, 0, 1], kind: 'hinge', min: -135, max: 135, rest: 0 }, () => {
    k.limb([0.084, y(0.044), 0.071], [0.084, y(0.044), 0.089], 0.015, 'chrome', { lod: 1, seg: Math.min(seg, 10) });
    k.box([0.084, y(0.052), 0.090], [0.004, 0.010, 0.0035], 'gun_black', { lod: 0 });
  });

  // Rear heatsink fins
  for (let i = 0; i < 6; i++) {
    const fx = -0.075 + i * 0.030;
    k.box([fx, y(0.018), -0.087], [0.005, 0.084, 0.012], 'metal_dark', { lod: i % 2 === 0 ? 1 : 0, skip: ['+z'] });
  }

  // Rear telescopic stub antenna (LOD 2 so silhouette reads)
  k.cyl([0.092, y(0.112), -0.056], 0.008, 0.010, 'chrome', { lod: 1, seg: 6 });
  k.limb([0.092, y(0.112), -0.056], [0.010, y(0.138), -0.064], 0.004, 'chrome', { lod: 2, rEnd: 0.0026, seg: Math.min(seg, 6) });

  if (k.lod === 0) {
    k.limb([0.040, y(0.042), 0.071], [0.040, y(0.042), 0.084], 0.0085, 'metal', { lod: 0, seg: 8 });
    k.limb([0.008, y(0.042), 0.071], [0.008, y(0.042), 0.084], 0.0085, 'metal', { lod: 0, seg: 8 });
    k.limb([0.098, y(0.083), 0.062], [0.098, y(0.083), 0.070], 0.0035, led, { lod: 0, seg: 6 });
    k.limb([-0.016, y(0.034), 0.072], [-0.016, y(0.034), 0.082], 0.007, 'brass', { lod: 0, seg: 8 });
    k.box([-0.106, y(0.032), 0.073], [0.010, 0.012, 0.006], 'plastic_red', { lod: 0 });
    if (worn) {
      k.box([-0.115, y(0.098), 0.052], [0.016, 0.012, 0.010], 'metal', { lod: 0 });
      k.box([0.020, y(0.020), -0.084], [0.040, 0.018, 0.006], 'soot', { lod: 0 });
    }
  }
}
