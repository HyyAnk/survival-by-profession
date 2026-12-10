// Camp cooking and light family (kit v2, docs/item-models.md):
// Variants: camp_stove, lantern, candle, mug, kettle, pan.
// Frame: held items — k.ground(-10), grip_r at [0, 0, 0], +Z = forward pointing direction, +Y = up.
export const meta = {
  id: 'camp_cook',
  kit: 2,
  group: 'item',
  title: 'Camp cooking and light',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['camp_stove', 'lantern', 'candle', 'mug', 'kettle', 'pan'] },
    state: { list: ['off', 'on'] },
  },
  defaults: { variant: 'camp_stove', state: 'off', seed: 1 },
  anchors: ['grip_r'],
  samples: [
    { name: 'camp stove, on', variant: 'camp_stove', state: 'on', seed: 1 },
    { name: 'lantern, on', variant: 'lantern', state: 'on', seed: 2 },
    { name: 'candle, on', variant: 'candle', state: 'on', seed: 3 },
    { name: 'mug', variant: 'mug', state: 'off', seed: 4 },
    { name: 'kettle, on', variant: 'kettle', state: 'on', seed: 5 },
    { name: 'pan, on', variant: 'pan', state: 'on', seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 6][k.lod];
  const on = p.state === 'on';
  const stoveMat = k.pick(['plastic_red', 'olive', 'plastic_blue', 'metal_dark'], 'stove colour');
  const lanternMat = k.pick(['plastic_red', 'olive', 'plastic_blue', 'brass', 'gun_metal'], 'lantern colour');
  const waxMat = k.pick(['paper', 'plastic_white', 'tan'], 'wax colour');
  const mugMat = k.pick(['plastic_blue', 'plastic_red', 'olive', 'plastic_white', 'metal'], 'mug colour');
  const kettleMat = k.pick(['metal', 'plastic_red', 'olive', 'brass'], 'kettle colour');

  const builders = {
    camp_stove: () => buildStove(k, { seg, on, bodyMat: stoveMat }),
    lantern: () => buildLantern(k, { seg, on, bodyMat: lanternMat }),
    candle: () => buildCandle(k, { seg, on, waxMat }),
    mug: () => buildMug(k, { seg, on, mugMat }),
    kettle: () => buildKettle(k, { seg, on, kettleMat }),
    pan: () => buildPan(k, { seg, on }),
  };
  builders[p.variant]?.();
}

// 1. Portable single-burner camp stove (0.30 x 0.12 x 0.30 m), rear carry rail = grip_r at [0,0,0]
function buildStove(k, { seg, on, bodyMat }) {
  const sBar = [8, 4, 4][k.lod];
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // LOD2 silhouette: main body, rear carry grip rail, burner head
  k.box([0, -0.048, 0.155], [0.29, 0.066, 0.26], bodyMat, { lod: 2 });
  k.limb([-0.065, 0, 0], [0.065, 0, 0], 0.009, 'gun_black', { lod: 2, seg: sBar, caps: false });
  k.cyl([-0.04, 0.018, 0.155], 0.036, 0.030, 'brass', { lod: 2, rTop: 0.042, seg });

  // Rear grip side arms connecting rail at z=0 to body at z=0.025
  k.limb([-0.065, 0, 0], [-0.065, -0.006, 0.027], 0.008, 'gun_black', { lod: 1, seg: sBar });
  k.limb([0.065, 0, 0], [0.065, -0.006, 0.027], 0.008, 'gun_black', { lod: 1, seg: sBar });
  k.ball([-0.065, 0, 0], 0.009, 'gun_black', { lod: 0, detail: 0 });
  k.ball([0.065, 0, 0], 0.009, 'gun_black', { lod: 0, detail: 0 });

  // Rubber feet under base (y = -0.056 to -0.048)
  for (const fx of [-0.115, 0.115]) {
    for (const fz of [0.05, 0.255]) {
      k.cyl([fx, -0.056, fz], 0.013, 0.008, 'rubber', { lod: 0, seg: Math.min(seg, 8) });
    }
  }

  // Drip bowl + canister bay flap (separated in X and height >= 0.009 m from top at 0.018)
  k.cyl([-0.04, 0.018, 0.155], 0.088, 0.009, 'metal', { lod: 1, seg });
  k.box([0.102, 0.018, 0.155], [0.078, 0.012, 0.23], 'metal_dark', { lod: 1, skip: ['-y'] });
  k.box([0.102, 0.030, 0.22], [0.024, 0.009, 0.036], 'gun_metal', { lod: 0, skip: ['-y'] }); // canister latch tab

  // Burner crown cap & concentric grate prongs (4 radial pot-support arms)
  k.cyl([-0.04, 0.048, 0.155], 0.040, 0.005, 'gun_metal', { lod: 0, rTop: 0.032, seg });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(a), cz = Math.sin(a);
    const x0 = -0.04 + cx * 0.044, z0 = 0.155 + cz * 0.044;
    const x1 = -0.04 + cx * 0.092, z1 = 0.155 + cz * 0.092;
    k.limb([x0, 0.056, z0], [x1, 0.062, z1], 0.0035, 'gun_black', { lod: 1, seg: sBar, caps: false });
    k.limb([x1, 0.062, z1], [x1, 0.026, z1], 0.0035, 'gun_black', { lod: 1, seg: sBar, caps: false });
  }

  // Front control panel collar & rotary valve knob (hinge joint on +Z front)
  k.limb([0.102, -0.015, 0.282], [0.102, -0.015, 0.292], 0.019, 'gun_black', { lod: 1, seg: Math.min(seg, 10) });
  k.joint('knob', { pivot: [0.102, -0.015, 0.294], axis: [0, 0, 1], kind: 'hinge', min: 0, max: 135, rest: 0 }, () => {
    k.limb([0.102, -0.015, 0.292], [0.102, -0.015, 0.308], 0.014, 'plastic_black', { lod: 1, seg: Math.min(seg, 10) });
    k.box([0.102, -0.007, 0.305], [0.005, 0.014, 0.008], 'plastic_red', { lod: 0 });
  });
  // Piezo lever beside knob
  k.box([0.056, -0.034, 0.285], [0.016, 0.012, 0.012], 'plastic_red', { lod: 0, skip: ['-z'] });

  // Active burner flame ring when state === 'on'
  if (on) {
    k.cyl([-0.04, 0.048, 0.155], 0.034, 0.014, 'flame', { lod: 1, rTop: 0.020, seg });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = -0.04 + Math.cos(a) * 0.028, pz = 0.155 + Math.sin(a) * 0.028;
      k.limb([px, 0.052, pz], [px, 0.068, pz], 0.0045, 'flame', { lod: 0, rEnd: 0.001, seg: 6 });
    }
  }

  k.point('flame', [-0.04, 0.056, 0.155], [0, 1, 0], { kind: 'flame' });
}

// 2. Hurricane oil lantern (0.16 x 0.30 x 0.16 m), wire bail top = grip_r at [0,0,0]
function buildLantern(k, { seg, on, bodyMat }) {
  const sLimb = [8, 5, 4][k.lod];
  const sGlass = [12, 7, 5][k.lod];
  const sCyl = [12, 6, 6][k.lod];
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // LOD2 silhouette (58 tris): fount base, glass globe chimney, crown cap, 3-part wire bail
  k.limb([0, -0.292, 0], [0, -0.215, 0], 0.075, bodyMat, { lod: 2, rEnd: 0.052, seg: sLimb });
  k.limb([0, -0.205, 0], [0, -0.095, 0], 0.046, 'glass_clear', { lod: 2, rEnd: 0.038, seg: sGlass, caps: false });
  k.limb([0, -0.095, 0], [0, -0.058, 0], 0.044, bodyMat, { lod: 2, rEnd: 0.022, seg: sLimb });
  k.limb([-0.046, -0.075, 0], [-0.032, 0, 0], 0.0032, 'metal', { lod: 2, seg: sLimb, caps: false });
  k.limb([-0.032, 0, 0], [0.032, 0, 0], 0.0038, 'metal', { lod: 2, seg: sLimb, caps: false });
  k.limb([0.032, 0, 0], [0.046, -0.075, 0], 0.0032, 'metal', { lod: 2, seg: sLimb, caps: false });

  // Domed fount shoulder, base foot ring & brass burner gallery
  k.cyl([0, -0.292, 0], 0.077, 0.010, 'metal_dark', { lod: 0, seg });
  k.cyl([0, -0.236, 0], 0.072, 0.022, bodyMat, { lod: 1, rTop: 0.040, seg: sCyl });
  k.cyl([0, -0.216, 0], 0.038, 0.014, 'brass', { lod: 1, rTop: 0.042, seg: sCyl });
  k.cyl([0, -0.096, 0], 0.048, 0.008, 'metal_dark', { lod: 0, seg }); // crown rim
  k.cyl([0, -0.062, 0], 0.024, 0.014, 'metal_dark', { lod: 0, rTop: 0.018, seg }); // top vent cap

  // Classic hurricane side air tubes on -X and +X
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.042, -0.082, 0], [sx * 0.072, -0.096, 0], 0.0055, bodyMat, { lod: 1, seg: sLimb, caps: false });
    k.limb([sx * 0.072, -0.096, 0], [sx * 0.072, -0.228, 0], 0.0055, bodyMat, { lod: 1, seg: sLimb, caps: false });
    k.limb([sx * 0.072, -0.228, 0], [sx * 0.056, -0.244, 0], 0.0055, bodyMat, { lod: 1, seg: sLimb, caps: false });
    k.ball([sx * 0.072, -0.096, 0], 0.006, bodyMat, { lod: 0, detail: 0 });
    k.ball([sx * 0.072, -0.228, 0], 0.006, bodyMat, { lod: 0, detail: 0 });
  }

  // Protective wire cage around glass chimney (4 vertical bars + waist ring)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(a) * 0.050, bz = Math.sin(a) * 0.050;
    const tx = Math.cos(a) * 0.043, tz = Math.sin(a) * 0.043;
    k.limb([bx, -0.205, bz], [tx, -0.096, tz], 0.0022, 'metal_dark', { lod: 0, seg: 4, caps: false });
  }
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
    k.limb([Math.cos(a0) * 0.047, -0.150, Math.sin(a0) * 0.047], [Math.cos(a1) * 0.047, -0.150, Math.sin(a1) * 0.047], 0.0022, 'metal_dark', { lod: 0, seg: 4, caps: false });
  }

  // Fuel filler cap on +Z shoulder of fount
  k.limb([0, -0.236, 0.048], [0, -0.222, 0.056], 0.008, 'brass', { lod: 1, seg: 8 });

  // Inner burner cone, wick, and lit glow
  k.cyl([0, -0.202, 0], 0.022, 0.016, 'brass', { lod: 1, rTop: 0.012, seg: 8 });
  k.box([0, -0.186, 0], [0.012, 0.010, 0.004], 'gun_black', { lod: 0 });
  if (on) {
    k.ball([0, -0.168, 0], 0.014, 'flame', { lod: 1, squash: [0.85, 1.45, 0.85], detail: 0 });
    k.ball([0, -0.157, 0], 0.007, 'lamp_glow', { lod: 0, squash: [0.8, 1.3, 0.8], detail: 0 });
  }

  // Wick adjuster knob (hinge joint on +X)
  k.joint('knob', { pivot: [0.056, -0.210, 0], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 180, rest: 0 }, () => {
    k.limb([0.024, -0.210, 0], [0.058, -0.210, 0], 0.0025, 'brass', { lod: 1, seg: 6 });
    k.limb([0.057, -0.210, 0], [0.063, -0.210, 0], 0.010, 'brass', { lod: 1, seg: 8 });
    k.box([0.060, -0.203, 0], [0.004, 0.009, 0.004], 'gun_black', { lod: 0 });
  });

  k.point('light', [0, -0.166, 0], [0, 0, 1], { kind: 'light', cone: 180 });
}

// 3. Taper/pillar candle (0.03 x 0.15 x 0.03 m), shaft middle = grip_r at [0,0,0]
function buildCandle(k, { seg, on, waxMat }) {
  const sWick = k.lod === 2 ? 4 : 6;
  const sFlame = k.lod === 2 ? 5 : 8;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  // LOD2 silhouette (32 tris off / 48 tris on): wax shaft + charred wick + optional flame tongue
  k.limb([0, -0.055, 0], [0, 0.078, 0], 0.0145, waxMat, { lod: 2, rEnd: 0.013, seg });
  k.limb([0, 0.078, 0], [0, 0.095, 0], 0.0022, 'gun_black', { lod: 2, seg: sWick });
  if (on) {
    k.limb([0, 0.088, 0], [0, 0.114, 0], 0.0055, 'flame', { lod: 2, rEnd: 0.0015, seg: sFlame });
  }

  // Foil/brass base ferrule & dished top rim
  k.cyl([0, -0.055, 0], 0.015, 0.014, 'brass', { lod: 1, seg });
  k.cyl([0, 0.075, 0], 0.0135, 0.005, waxMat, { lod: 1, rTop: 0.0115, seg });

  // Melted wax drips running down the upper barrel
  const drips = [[0.0125, 0.052, 0.003], [-0.010, 0.058, 0.008], [0.002, 0.046, -0.012]];
  for (const [dx, dy, dz] of drips) {
    k.limb([dx, 0.075, dz], [dx, dy, dz], 0.0022, waxMat, { lod: 0, rEnd: 0.0026, seg: 5 });
    k.ball([dx, dy, dz], 0.0027, waxMat, { lod: 0, detail: 0 });
  }

  if (on) {
    k.ball([0, 0.093, 0], 0.0045, 'lamp_glow', { lod: 0, squash: [0.8, 1.4, 0.8], detail: 0 });
  }

  k.point('flame', [0, 0.095, 0], [0, 1, 0], { kind: 'flame' });
}

// 4. Enamel camp mug (0.11 x 0.10 x 0.08 m), C-handle = grip_r at [0,0,0]
function buildMug(k, { seg, on, mugMat }) {
  const sCup = k.lod === 2 ? 8 : seg;
  const sH = k.lod === 2 ? 4 : 6;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  // LOD2 silhouette (52 tris): cup cylinder + 3-segment C-handle
  k.cyl([0.055, -0.050, 0], 0.040, 0.088, mugMat, { lod: 2, seg: sCup });
  k.limb([0.018, 0.028, 0], [0, 0.026, 0], 0.0055, mugMat, { lod: 2, seg: sH, caps: false });
  k.limb([0, 0.026, 0], [0, -0.026, 0], 0.0055, mugMat, { lod: 2, seg: sH, caps: false });
  k.limb([0, -0.026, 0], [0.018, -0.028, 0], 0.0055, mugMat, { lod: 2, seg: sH, caps: false });

  // Rounded handle elbows & rolled bottom foot bead
  k.ball([0, 0.026, 0], 0.0056, mugMat, { lod: 1, detail: 0 });
  k.ball([0, -0.026, 0], 0.0056, mugMat, { lod: 1, detail: 0 });
  k.cyl([0.055, -0.050, 0], 0.041, 0.006, 'metal_dark', { lod: 0, seg });

  // Recessed hollow rim wall (rolled metal lip rising 12 mm above 0.038 floor)
  const rimSeg = k.lod === 0 ? 12 : 8;
  for (let i = 0; i < rimSeg; i++) {
    const a0 = (i / rimSeg) * Math.PI * 2, a1 = ((i + 1) / rimSeg) * Math.PI * 2;
    const x0 = 0.055 + Math.cos(a0) * 0.0385, z0 = Math.sin(a0) * 0.0385;
    const x1 = 0.055 + Math.cos(a1) * 0.0385, z1 = Math.sin(a1) * 0.0385;
    k.limb([x0, 0.045, z0], [x1, 0.045, z1], 0.0042, 'metal_dark', { lod: 1, seg: 6, caps: false });
    k.limb([x0, 0.038, z0], [x1, 0.038, z1], 0.0032, mugMat, { lod: 0, seg: 5, caps: false });
  }

  // Dark coffee / hollow interior disc inside the recessed lip
  k.cyl([0.055, 0.038, 0], 0.035, 0.003, 'liquid_dark', { lod: 1, seg });

  if (on) {
    k.ball([0.055, 0.058, 0], 0.010, 'glass_clear', { lod: 0, squash: [1, 1.5, 1], detail: 0 });
    k.ball([0.052, 0.076, 0.004], 0.008, 'glass_clear', { lod: 0, squash: [0.9, 1.4, 0.9], detail: 0 });
  }
}

// 5. Whistling camp kettle (0.22 x 0.24 x 0.18 m), top arch grip = grip_r at [0,0,0], spout +Z
function buildKettle(k, { seg, on, kettleMat }) {
  const sBody = k.lod === 2 ? 6 : seg;
  const sArc = k.lod === 2 ? 4 : 6;
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // LOD2 silhouette (56 tris): conical domed body, gooseneck spout, 3-part top carry arch
  k.limb([0, -0.228, 0], [0, -0.105, 0], 0.084, kettleMat, { lod: 2, rEnd: 0.046, seg: sBody });
  k.limb([0, -0.175, 0.064], [0, -0.112, 0.105], 0.015, 'metal', { lod: 2, rEnd: 0.010, seg: sArc });
  k.limb([-0.092, -0.115, 0], [-0.040, 0, 0], 0.0045, 'metal_dark', { lod: 2, seg: sArc, caps: false });
  k.limb([-0.040, 0, 0], [0.040, 0, 0], 0.0055, 'metal_dark', { lod: 2, seg: sArc, caps: false });
  k.limb([0.040, 0, 0], [0.092, -0.115, 0], 0.0045, 'metal_dark', { lod: 2, seg: sArc, caps: false });

  // Lower skirt belly, rolled base ring, domed lid & phenolic lid knob
  k.cyl([0, -0.228, 0], 0.085, 0.048, kettleMat, { lod: 1, rTop: 0.082, seg });
  k.cyl([0, -0.228, 0], 0.086, 0.008, 'metal_dark', { lod: 0, seg });
  k.cyl([0, -0.105, 0], 0.046, 0.014, 'metal', { lod: 1, rTop: 0.030, seg });
  k.cyl([0, -0.091, 0], 0.014, 0.016, 'plastic_black', { lod: 1, rTop: 0.018, seg: 8 });

  // Comfort grip sleeve on top carry handle + side bracket ears
  k.limb([-0.038, 0, 0], [0.038, 0, 0], 0.010, 'plastic_black', { lod: 1, seg: 8 });
  for (const sx of [-1, 1]) {
    k.box([sx * 0.090, -0.124, 0], [0.012, 0.022, 0.018], 'metal_dark', { lod: 0 });
  }

  // Whistle cap nozzle at tip of spout
  k.limb([0, -0.115, 0.102], [0, -0.108, 0.109], 0.012, 'plastic_red', { lod: 0, rEnd: 0.009, seg: 8 });

  if (on) {
    k.ball([0, -0.092, 0.116], 0.012, 'glass_clear', { lod: 0, squash: [0.9, 1.4, 0.9], detail: 0 });
    k.ball([0, -0.072, 0.124], 0.010, 'glass_clear', { lod: 0, squash: [1, 1.3, 1], detail: 0 });
  }

  k.point('spout', [0, -0.108, 0.109], [0, 0.4, 0.92]);
}

// 6. Cast-iron frying pan / skillet (0.26 x 0.05 x 0.46 m), handle = grip_r at [0,0,0], bowl +Z
function buildPan(k, { seg, on }) {
  const sBowl = k.lod === 2 ? 8 : seg;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [0, 1, 0]);

  // LOD2 silhouette (40 tris): heavy skillet base + long forged handle
  k.cyl([0, -0.028, 0.250], 0.118, 0.018, 'gun_black', { lod: 2, rTop: 0.122, seg: sBowl });
  k.box([0, -0.005, 0.028], [0.026, 0.010, 0.205], 'gun_black', { lod: 2 });

  // Sloped hollow skillet rim wall (12 segments from y=-0.018 to +0.018, forming a true hollow interior)
  const wSeg = k.lod === 0 ? 12 : 8;
  for (let i = 0; i < wSeg; i++) {
    const a0 = (i / wSeg) * Math.PI * 2, a1 = ((i + 1) / wSeg) * Math.PI * 2;
    const x0 = Math.cos(a0) * 0.123, z0 = 0.250 + Math.sin(a0) * 0.123;
    const x1 = Math.cos(a1) * 0.123, z1 = 0.250 + Math.sin(a1) * 0.123;
    k.limb([x0, 0.002, z0], [x1, 0.002, z1], 0.016, 'gun_metal', { lod: 1, seg: 6, caps: false });
    const rx0 = Math.cos(a0) * 0.127, rz0 = 0.250 + Math.sin(a0) * 0.127;
    const rx1 = Math.cos(a1) * 0.127, rz1 = 0.250 + Math.sin(a1) * 0.127;
    k.limb([rx0, 0.014, rz0], [rx1, 0.014, rz1], 0.006, 'gun_black', { lod: 0, seg: 6, caps: false });
  }

  // Side pour lips at +/-X and riveted handle neck + helper hang loop at tail (-Z)
  for (const sx of [-1, 1]) {
    k.box([sx * 0.130, 0.008, 0.250], [0.012, 0.010, 0.032], 'gun_metal', { lod: 0 });
  }
  k.box([0, -0.009, 0.122], [0.034, 0.018, 0.018], 'gun_metal', { lod: 0 }); // riveted collar
  k.ball([-0.008, 0.007, 0.122], 0.0035, 'metal', { lod: 0, detail: 0 });
  k.ball([0.008, 0.007, 0.122], 0.0035, 'metal', { lod: 0, detail: 0 });
  k.limb([-0.010, 0.001, -0.072], [0.010, 0.001, -0.072], 0.004, 'gun_metal', { lod: 0, seg: 6 }); // tail hang bar

  // Hot sizzling cooking oil & steam wisps when state === 'on'
  if (on) {
    k.cyl([0, -0.010, 0.250], 0.088, 0.0025, 'liquid_fuel', { lod: 1, seg });
    k.ball([-0.03, 0.016, 0.23], 0.014, 'glass_clear', { lod: 0, squash: [1.1, 1.3, 1.1], detail: 0 });
    k.ball([0.03, 0.028, 0.27], 0.012, 'glass_clear', { lod: 0, squash: [1, 1.4, 1], detail: 0 });
  }
}
