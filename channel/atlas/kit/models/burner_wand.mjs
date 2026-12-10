// City Kit v2 item model: burner_wand (weapon group, held: true).
// Variants: burner_wand (long propane weed/roofing lance), welding_torch (oxy-acetylene gooseneck),
// blowtorch (handheld propane cylinder + angled swirl burner).
// Frame: held item — grip_r = [0, 0, 0], +Z = nozzle / flame pointing direction, +Y = up.
export const meta = {
  id: 'burner_wand',
  kit: 2,
  group: 'weapon',
  title: 'Burner wand / welding & blowtorch',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['burner_wand', 'welding_torch', 'blowtorch'] },
    state: { list: ['off', 'on', 'worn'] },
  },
  defaults: { variant: 'burner_wand', state: 'off', seed: 1 },
  anchors: ['grip_r', 'flame', 'tip'],
  samples: [
    { name: 'burner wand (on)', variant: 'burner_wand', state: 'on', seed: 1 },
    { name: 'burner wand (off)', variant: 'burner_wand', state: 'off', seed: 2 },
    { name: 'welding torch (on)', variant: 'welding_torch', state: 'on', seed: 3 },
    { name: 'blowtorch (off)', variant: 'blowtorch', state: 'off', seed: 4 },
    { name: 'burner wand (worn)', variant: 'burner_wand', state: 'worn', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: parts sit near or below y = 0, keep all undersides closed
  const seg = [14, 8, 4][k.lod];
  const segCup = [16, 10, 5][k.lod];
  const on = p.state === 'on';
  const worn = p.state === 'worn';

  // Seeded finishes (kept outside LOD branches so LOD0/1/2 stay identical)
  const tankMat = worn ? 'metal_dark' : k.pick(['plastic_blue', 'car_1', 'plastic_green', 'brass'], 'tank colour');
  const wandTubeMat = worn ? 'metal_dark' : k.pick(['chrome', 'metal'], 'lance metal');
  const gripMat = worn ? 'soot' : 'rubber';
  const valveWheelMat = worn ? 'rust' : k.pick(['plastic_red', 'plastic_blue', 'brass'], 'valve knob');
  const brassMat = worn ? 'rust' : 'brass';
  const cupMat = worn ? 'soot' : 'brass';

  const ctx = { seg, segCup, on, worn, tankMat, wandTubeMat, gripMat, valveWheelMat, brassMat, cupMat };
  ({ burner_wand: buildBurnerWand, welding_torch: buildWeldingTorch, blowtorch: buildBlowtorch })[p.variant]?.(k, p, ctx);
}

// Variant 1: Propane burner wand (~0.06 x 0.14 x 0.65 m)
function buildBurnerWand(k, _p, { seg, segCup, on, worn, wandTubeMat, gripMat, brassMat, cupMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, -0.017, 0.265], [0, -0.19, 0.98], [0, -1, 0]);

  // Rear brass hose swivel & barb (-0.105 .. -0.072)
  k.limb([0, 0, -0.105], [0, 0, -0.082], 0.006, brassMat, { lod: 1, seg: Math.min(seg, 10), rEnd: 0.0085 });
  k.limb([0, 0, -0.082], [0, 0, -0.070], 0.0155, brassMat, { lod: 1, seg: 6 }); // hex nut

  // Main ribbed rubber handle around grip_r (-0.070 .. +0.060)
  k.limb([0, 0, -0.070], [0, 0, 0.060], 0.0155, gripMat, { lod: 2, seg: segCup });
  for (const zz of [-0.056, -0.038, -0.020, -0.002, 0.016, 0.034]) {
    k.limb([0, 0, zz], [0, 0, zz + 0.007], 0.0175, worn ? 'metal_dark' : 'gun_black', { lod: 0, seg: Math.min(seg, 12) });
  }

  // Brass valve body & top needle adjustment knob (+0.055 .. +0.105)
  k.limb([0, 0, 0.055], [0, 0, 0.105], 0.0145, brassMat, { lod: 1, seg: Math.min(seg, 10) });
  k.limb([0, 0.014, 0.076], [0, 0.032, 0.076], 0.0045, 'metal', { lod: 0, seg: 8 });
  k.limb([0, 0.032, 0.076], [0, 0.042, 0.076], 0.012, worn ? 'soot' : 'plastic_red', { lod: 0, seg: 10 });
  // Trigger pivot pin boss
  k.limb([-0.013, -0.015, 0.095], [0.013, -0.015, 0.095], 0.004, 'metal_dark', { lod: 0, seg: 6 });

  // Squeeze valve trigger lever (hinges upward toward handle when squeezed)
  k.joint('valve', { pivot: [0, -0.015, 0.095], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 18, rest: 0 }, () => {
    k.limb([0, -0.016, 0.095], [0, -0.048, 0.010], 0.005, 'brass', { lod: 1, seg: Math.min(seg, 8) });
    k.limb([0, -0.048, 0.010], [0, -0.043, -0.016], 0.007, 'brass', { lod: 0, seg: 8, rEnd: 0.0055 });
    k.limb([0, -0.004, 0.082], [0, -0.023, 0.082], 0.0032, 'metal', { lod: 0, seg: 6 });
  });

  // Continuous stainless steel lance tube (overlaps handle at 0.056 and cup at 0.470 so LOD2 has zero gaps)
  k.limb([0, 0, 0.056], [0, 0, 0.155], 0.008, wandTubeMat, { lod: 2, seg, caps: false });
  k.limb([0, 0, 0.155], [0, -0.055, 0.425], 0.008, wandTubeMat, { lod: 2, seg, caps: false });
  k.limb([0, -0.055, 0.425], [0, -0.055, 0.470], 0.0085, wandTubeMat, { lod: 1, seg, caps: false });
  k.ball([0, 0, 0.155], 0.0085, wandTubeMat, { lod: 0, detail: 0 });
  k.ball([0, -0.055, 0.425], 0.0085, wandTubeMat, { lod: 0, detail: 0 });
  if (worn) {
    k.limb([0, -0.022, 0.26], [0, -0.036, 0.33], 0.0088, 'rust', { lod: 0, seg: 8 });
  }

  // Front support sleeve around grip_l (z = 0.21 .. 0.32 along lance)
  k.limb([0, -0.011, 0.210], [0, -0.032, 0.315], 0.0135, gripMat, { lod: 1, seg: Math.min(seg, 12) });
  for (const t of [0.15, 0.38, 0.62, 0.85]) {
    const z0 = 0.210 + t * 0.105, y0 = -0.011 - t * 0.021;
    k.limb([0, y0, z0], [0, y0 - 0.0014, z0 + 0.007], 0.015, 'gun_black', { lod: 0, seg: 10 });
  }
  k.limb([0, -0.010, 0.204], [0, -0.011, 0.211], 0.0145, brassMat, { lod: 0, seg: 10 });
  k.limb([0, -0.032, 0.314], [0, -0.033, 0.321], 0.0145, brassMat, { lod: 0, seg: 10 });

  // Perforated breather collar & flared brass burner bell cup (+0.424 .. +0.545)
  // Start the cup taper at 0.424 inside LOD2 (covered by breather collar at LOD0/1) so LOD2 is unbroken
  k.limb([0, -0.055, 0.424], [0, -0.055, 0.545], 0.011, cupMat, { lod: 2, seg: segCup, rEnd: 0.0295 });
  k.limb([0, -0.055, 0.425], [0, -0.055, 0.468], 0.0138, brassMat, { lod: 1, seg: Math.min(seg, 10) });
  // Perforated air-intake vents (dark port rings + radial hole dots)
  for (const zz of [0.434, 0.451]) {
    k.limb([0, -0.055, zz], [0, -0.055, zz + 0.0065], 0.0146, 'gun_black', { lod: 0, seg: 8 });
  }
  // Cup lip torus + hollow dark burner face + central brass gas orifice
  k.torus([0, -0.055, 0.544], 0.0280, 0.0024, worn ? 'gun_black' : 'brass', { lod: 0, axis: 'z', seg: 14, tubeSeg: 6 });
  k.limb([0, -0.055, 0.542], [0, -0.055, 0.546], 0.0255, 'gun_black', { lod: 1, seg: Math.min(seg, 12) });
  k.limb([0, -0.055, 0.544], [0, -0.055, 0.549], 0.006, 'brass', { lod: 0, seg: 8, rEnd: 0.003 });
  if (worn) {
    k.limb([0, -0.055, 0.515], [0, -0.055, 0.544], 0.025, 'gun_metal', { lod: 0, seg: 12, rEnd: 0.0303 });
  }

  // Emissive flame cone when state === 'on'
  if (on) {
    k.limb([0, -0.055, 0.544], [0, -0.055, 0.605], 0.021, 'flame', { lod: 1, seg: Math.min(seg, 10), rEnd: 0.0035 });
    k.ball([0, -0.055, 0.548], 0.016, 'flame', { lod: 0, detail: 0, squash: [1, 1, 1.3] });
  }

  k.point('tip', [0, -0.055, 0.546], [0, 0, 1]);
  k.point('flame', [0, -0.055, 0.554], [0, 0, 1]);
}

// Variant 2: Oxy-acetylene welding torch (~0.04 x 0.12 x 0.32 m)
function buildWeldingTorch(k, _p, { seg, segCup, on, worn, brassMat, cupMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);

  // Fluted brass/gunmetal mixing handle (-0.074 .. +0.055, meets rear manifold at -0.074)
  const handleMat = worn ? 'metal_dark' : 'gun_metal';
  k.limb([0, 0, -0.074], [0, 0, 0.055], 0.0125, handleMat, { lod: 2, seg: segCup });
  // Lengthwise brass fluting ribs at LOD0
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fx = Math.cos(a) * 0.0122, fy = Math.sin(a) * 0.0122;
    k.limb([fx, fy, -0.056], [fx, fy, 0.048], 0.0022, brassMat, { lod: 0, seg: 6 });
  }
  // Front & rear brass hex union nuts
  k.limb([0, 0, -0.074], [0, 0, -0.062], 0.0145, brassMat, { lod: 1, seg: 6 });
  k.limb([0, 0, 0.053], [0, 0, 0.082], 0.0145, brassMat, { lod: 1, seg: 6 });

  // Rear twin hose manifold & barbs (-0.116 .. -0.072)
  k.box([0, 0, -0.080], [0.025, 0.018, 0.016], brassMat, { lod: 2 });
  for (const sx of [-0.008, 0.008]) {
    k.limb([sx, 0, -0.086], [sx, 0, -0.116], 0.0044, 'brass', { lod: 1, seg: 8, rEnd: 0.003 });
    k.limb([sx, 0, -0.094], [sx, 0, -0.088], 0.0054, 'metal', { lod: 0, seg: 6 });
    k.limb([sx, 0, -0.108], [sx, 0, -0.104], 0.0046, 'brass', { lod: 0, seg: 6 });
  }

  // Rotary needle valve joint (fuel handwheel on -X side, red)
  k.joint('valve', { pivot: [-0.013, -0.006, -0.062], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 135, rest: 0 }, () => {
    k.limb([-0.011, -0.006, -0.062], [-0.018, -0.006, -0.062], 0.0035, 'brass', { lod: 1, seg: 6 });
    k.limb([-0.017, -0.006, -0.062], [-0.021, -0.006, -0.062], 0.008, worn ? 'rust' : 'plastic_red', { lod: 1, seg: 8 });
    k.limb([-0.021, -0.014, -0.062], [-0.021, 0.002, -0.062], 0.0022, 'metal', { lod: 0, seg: 6 });
  });
  // Secondary companion oxygen valve knob on +X side (blue)
  k.limb([0.011, -0.006, -0.062], [0.018, -0.006, -0.062], 0.0035, 'brass', { lod: 0, seg: 6 });
  k.limb([0.017, -0.006, -0.062], [0.021, -0.006, -0.062], 0.008, worn ? 'soot' : 'plastic_blue', { lod: 0, seg: 8 });

  // Swept copper/brass gooseneck (starts at 0.052 inside handle end so LOD2 is unbroken)
  k.limb([0, 0, 0.052], [0, 0.022, 0.130], 0.0055, brassMat, { lod: 2, seg, caps: false });
  k.limb([0, 0.022, 0.130], [0, 0.065, 0.168], 0.0055, brassMat, { lod: 2, seg, caps: false });
  k.limb([0, 0.065, 0.168], [0, 0.086, 0.202], 0.0055, brassMat, { lod: 2, seg, caps: false });
  k.ball([0, 0.022, 0.130], 0.0058, brassMat, { lod: 0, detail: 0 });
  k.ball([0, 0.065, 0.168], 0.0058, brassMat, { lod: 0, detail: 0 });
  k.ball([0, 0.086, 0.202], 0.0058, brassMat, { lod: 0, detail: 0 });

  // Precision orifice tip (+0.202 .. +0.222)
  k.limb([0, 0.086, 0.202], [0, 0.086, 0.222], 0.0068, cupMat, { lod: 2, seg, rEnd: 0.0032 });
  k.limb([0, 0.086, 0.200], [0, 0.086, 0.206], 0.0075, brassMat, { lod: 0, seg: 6 });

  if (on) {
    k.limb([0, 0.086, 0.220], [0, 0.086, 0.258], 0.0034, 'flame', { lod: 1, seg: 8, rEnd: 0.0012 });
    k.ball([0, 0.086, 0.224], 0.0046, 'flame', { lod: 0, detail: 0, squash: [1, 1, 1.5] });
  }

  k.point('tip', [0, 0.086, 0.222], [0, 0, 1]);
  k.point('flame', [0, 0.086, 0.224], [0, 0, 1]);
}

// Variant 3: Handheld propane cylinder blowtorch (~0.09 x 0.24 x 0.20 m)
function buildBlowtorch(k, _p, { seg, segCup, on, worn, tankMat, brassMat, valveWheelMat, cupMat }) {
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, 1]);

  // Propane cylinder body (-0.085 .. +0.045) + smooth domed shoulder (+0.045 .. +0.082) + brass collar (+0.080 .. +0.098)
  k.limb([0, -0.085, 0], [0, 0.046, 0], 0.043, tankMat, { lod: 2, seg: segCup });
  k.ball([0, 0.046, 0], 0.043, tankMat, { lod: 2, detail: k.lod === 0 ? 1 : 0, squash: [1, 0.85, 1] });
  k.limb([0, -0.087, 0], [0, -0.081, 0], 0.044, 'metal_dark', { lod: 1, seg: segCup }); // base rolled rim
  k.limb([0, 0.015, 0], [0, 0.025, 0], 0.0436, worn ? 'rust' : 'plastic_yellow', { lod: 0, seg: segCup }); // plain solid colour band (no text)
  if (worn) {
    k.limb([0, -0.035, 0], [0, -0.015, 0], 0.0436, 'rust', { lod: 0, seg: 10 });
  }
  k.limb([0, 0.080, 0], [0, 0.098, 0], 0.0165, brassMat, { lod: 1, seg: Math.min(seg, 10) });

  // Cast brass regulator head (starts at 0.078 inside dome so LOD2 is unbroken) + rear housing
  k.limb([0, 0.078, 0], [0, 0.130, 0], 0.0145, brassMat, { lod: 2, seg: Math.min(seg, 8) });
  k.box([0, 0.105, -0.014], [0.022, 0.026, 0.028], worn ? 'gun_black' : 'gun_metal', { lod: 1 });
  // Piezo igniter trigger button at front of regulator
  k.box([0, 0.104, 0.018], [0.010, 0.014, 0.012], 'plastic_red', { lod: 0 });

  // Rotary flame-control valve knob on +X side
  k.joint('valve', { pivot: [0.014, 0.116, -0.012], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 135, rest: 0 }, () => {
    k.limb([0.012, 0.116, -0.012], [0.024, 0.116, -0.012], 0.004, 'brass', { lod: 1, seg: 6 });
    k.limb([0.023, 0.116, -0.012], [0.028, 0.116, -0.012], 0.010, valveWheelMat, { lod: 1, seg: 8 });
    k.limb([0.029, 0.105, -0.012], [0.029, 0.127, -0.012], 0.0025, 'metal', { lod: 0, seg: 6 });
  });

  // Continuous angled burner tube from regulator (0.004) to nozzle (0.125) so LOD2 is unbroken
  k.limb([0, 0.118, 0.004], [0, 0.146, 0.125], 0.0085, worn ? 'metal_dark' : 'chrome', { lod: 2, seg, caps: false });
  k.limb([0, 0.119, 0.008], [0, 0.133, 0.056], 0.010, brassMat, { lod: 1, seg: Math.min(seg, 8) });
  // Breather vent rings
  for (const zz of [0.064, 0.078]) {
    const yy = 0.133 + ((zz - 0.056) / 0.069) * 0.013;
    k.limb([0, yy, zz], [0, yy + 0.001, zz + 0.006], 0.0105, 'gun_black', { lod: 0, seg: 8 });
  }
  // Flared brass swirl nozzle cup + recessed dark mouth + lip torus
  k.limb([0, 0.146, 0.122], [0, 0.151, 0.157], 0.011, cupMat, { lod: 2, seg: segCup, rEnd: 0.0145 });
  k.limb([0, 0.150, 0.153], [0, 0.151, 0.1575], 0.012, 'gun_black', { lod: 1, seg: Math.min(seg, 10) });
  k.torus([0, 0.151, 0.156], 0.0138, 0.0018, worn ? 'gun_black' : 'brass', { lod: 0, axis: 'z', seg: 12, tubeSeg: 6 });

  if (on) {
    k.limb([0, 0.150, 0.152], [0, 0.157, 0.200], 0.0105, 'flame', { lod: 1, seg: 8, rEnd: 0.0025 });
    k.ball([0, 0.151, 0.158], 0.008, 'flame', { lod: 0, detail: 0, squash: [1, 1, 1.4] });
  }

  k.point('tip', [0, 0.151, 0.157], [0, 0.14, 1]);
  k.point('flame', [0, 0.152, 0.161], [0, 0.14, 1]);
}
