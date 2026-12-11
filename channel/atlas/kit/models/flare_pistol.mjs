// Flare pistol (kit v2, docs/item-models.md): classic Orion-style break-open marine signal pistol.
// Frame: held weapon — origin = grip_r [0, 0, 0], +Z = muzzle, +Y = up, grip raked back 18 deg.
export const meta = {
  id: 'flare_pistol',
  kit: 2,
  group: 'weapon',
  title: 'Flare pistol',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['flare'] },
    state: { list: ['new', 'worn'] },
    loaded: { bool: true },
  },
  defaults: { variant: 'flare', state: 'new', loaded: true, seed: 1 },
  anchors: ['grip_r', 'muzzle'],
  samples: [
    { name: 'flare pistol, new (loaded)', variant: 'flare', state: 'new', loaded: true, seed: 1 },
    { name: 'flare pistol, worn', variant: 'flare', state: 'worn', loaded: true, seed: 2 },
    { name: 'flare pistol, unloaded', variant: 'flare', state: 'new', loaded: false, seed: 3 },
  ],
};

// 18 deg grip rake unit vectors (up-forward along grip axis)
const RAKE_Y = 0.951;
const RAKE_Z = 0.309;

// Helper: convex 2D side profile [z, y] extruded across X by `width`, centred at X = 0
function sideProfile(k, at, pts, widthX, mat, o = {}) {
  return k.profile(at, pts, widthX, mat, { ...o, rotY: -90 });
}

export function build(k, p) {
  k.ground(-10); // held weapon: keep all undersides closed

  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded dress choices (always evaluated outside any k.lod branch)
  const gripChoice = k.pick(['plastic_black', 'rubber'], 'grip panel');
  const latchChoice = k.pick(['plastic_black', 'gun_metal'], 'breech latch');

  const bodyMat = 'plastic_orange';
  const gripMat = worn ? 'rubber' : gripChoice;
  const latchMat = worn ? 'metal' : latchChoice;
  const metalMat = worn ? 'metal_dark' : 'gun_metal';
  const pinMat = worn ? 'metal' : 'gun_metal';

  // Core geometry constants (0.045 x 0.17 x 0.26 m)
  const boreY = 0.064;
  const breechZ = 0.046;   // barrel breech face (standing breech pocket sits z = 0.028..0.046)
  const muzzleZ = 0.212;
  const hingeY = 0.032;
  const hingeZ = 0.112;

  // Origin grip (right hand on raked polymer grip)
  k.grip('grip_r', [0, 0, 0], [0, RAKE_Y, RAKE_Z], [0, RAKE_Z, -RAKE_Y]);
  k.point('mount_belt', [0, 0.032, 0.06], [0, 0, 1], { up: [-1, 0, 0] });

  // --- 1. POLYMER FRAME & GRIP (LOD 2 silhouette) ---
  const botD = 0.056;
  const topD = 0.036;
  const botY = -botD * RAKE_Y;
  const botZ = -botD * RAKE_Z;
  const topY = topD * RAKE_Y;
  const topZ = topD * RAKE_Z;

  // Main grip core (LOD 2; width 0.020 m so 0.036 m grip panels stand 8 mm proud per side)
  sideProfile(k, [0, 0, 0], [
    [botZ - 0.022, botY],
    [botZ + 0.017, botY],
    [topZ + 0.018, topY + 0.008],
    [-0.045, 0.044],               // beaver-tail tang
    [topZ - 0.024, topY - 0.002],
  ], 0.020, bodyMat, { lod: 2 });

  // Rounded front-strap & back-strap polymer grip swells (LOD 1)
  k.limb([0, botY + 0.004, botZ + 0.012], [0, topY - 0.004, topZ + 0.012], 0.012, bodyMat, { lod: 1, seg: Math.min(seg, 8) });
  k.limb([0, botY + 0.004, botZ - 0.016], [0, 0.041, -0.034], 0.013, bodyMat, { lod: 1, seg: Math.min(seg, 8) });

  // Textured black grip panels (8 mm proud of core on each side -> zero coplanar overlap)
  sideProfile(k, [0, 0, 0], [
    [botZ - 0.015, botY + 0.007],
    [botZ + 0.011, botY + 0.007],
    [topZ + 0.011, topY - 0.004],
    [topZ - 0.016, topY - 0.004],
  ], 0.036, gripMat, { lod: 1 });

  // Molded horizontal grip ribs across black panels (LOD 0)
  if (k.lod === 0) {
    for (let i = 0; i < 5; i++) {
      const d = -0.038 + i * 0.015;
      const ry = d * RAKE_Y;
      const rz = d * RAKE_Z;
      k.limb([-0.019, ry, rz - 0.009], [-0.019, ry, rz + 0.006], 0.0026, gripMat, { lod: 0, seg: 6, caps: true });
      k.limb([0.019, ry, rz - 0.009], [0.019, ry, rz + 0.006], 0.0026, gripMat, { lod: 0, seg: 6, caps: true });
    }
  }

  // Flared polymer grip butt cap & steel lanyard loop (reaches y = -0.072)
  sideProfile(k, [0, 0, 0], [
    [botZ - 0.026, botY - 0.008],
    [botZ + 0.020, botY - 0.008],
    [botZ + 0.017, botY + 0.001],
    [botZ - 0.023, botY + 0.001],
  ], 0.038, bodyMat, { lod: 1 });
  k.limb([0, botY - 0.008, botZ - 0.020], [0, botY - 0.018, botZ - 0.020], 0.0026, pinMat, { lod: 0, seg: 6 });
  k.limb([0, botY - 0.018, botZ - 0.020], [0, botY - 0.018, botZ - 0.008], 0.0026, pinMat, { lod: 0, seg: 6 });
  k.limb([0, botY - 0.018, botZ - 0.008], [0, botY - 0.008, botZ - 0.008], 0.0026, pinMat, { lod: 0, seg: 6 });

  // Standing breech block behind the cartridge pocket (LOD 2, ends at z = 0.028)
  sideProfile(k, [0, 0, 0], [
    [-0.022, 0.032],
    [0.028, 0.032],
    [0.028, 0.082],
    [-0.012, 0.082],
    [-0.044, 0.048],
  ], 0.038, bodyMat, { lod: 2 });

  // Standing breech side cheeks enclosing the cartridge pocket up to z = 0.045 (LOD 1)
  for (const sx of [-0.0155, 0.0155]) {
    k.box([sx, 0.042, 0.0365], [0.007, 0.040, 0.017], bodyMat, { lod: 1 });
  }

  // Lower frame cradle & fore-arm extending forward to hinge pin (LOD 2)
  sideProfile(k, [0, 0, 0], [
    [0.028, 0.022],
    [hingeZ + 0.010, 0.022],
    [hingeZ + 0.014, 0.038],
    [0.028, 0.042],
  ], 0.034, bodyMat, { lod: 2 });

  // Standing breech steel recoil plate + firing pin aperture at z = 0.028 (visible when open, LOD 1/0)
  k.limb([0, boreY, 0.027], [0, boreY, 0.0295], 0.012, metalMat, { lod: 1, seg, caps: true });
  k.limb([0, boreY, 0.0285], [0, boreY, 0.0305], 0.0026, 'soot', { lod: 0, seg: 6, caps: true });

  // Exposed hammer at rear of standing breech (LOD 1)
  sideProfile(k, [0, 0, 0], [
    [-0.022, 0.056],
    [-0.010, 0.058],
    [-0.024, 0.082],
    [-0.046, 0.080],
    [-0.038, 0.072],
  ], 0.009, metalMat, { lod: 1 });
  k.limb([-0.006, 0.079, -0.044], [0.006, 0.079, -0.044], 0.0032, metalMat, { lod: 0, seg: 6, caps: true });

  // Top breech release latch / thumb catch bridging over the breech seam (LOD 1)
  sideProfile(k, [0, 0, 0], [
    [0.006, 0.082],
    [0.045, 0.082],
    [0.043, 0.089],
    [0.012, 0.090],
  ], 0.016, latchMat, { lod: 1 });
  if (k.lod === 0) {
    k.box([0, 0.090, 0.018], [0.014, 0.0035, 0.008], latchMat, { lod: 0 });
  }

  // Hinge pin transverse boss at pivot [0, 0.032, 0.112] (LOD 1)
  k.limb([-0.021, hingeY, hingeZ], [0.021, hingeY, hingeZ], 0.0052, pinMat, { lod: 1, seg: Math.min(seg, 8), caps: true });

  // Frame cross-pins at LOD 0
  if (k.lod === 0) {
    k.limb([-0.020, 0.046, 0.006], [0.020, 0.046, 0.006], 0.0025, pinMat, { lod: 0, seg: 6, caps: true });
    k.limb([-0.018, 0.028, 0.084], [0.018, 0.028, 0.084], 0.0025, pinMat, { lod: 0, seg: 6, caps: true });
  }

  // Wide marine polymer trigger guard (gloved-hand clearance, LOD 1)
  k.limb([0, 0.024, 0.022], [0, -0.002, 0.034], 0.0038, bodyMat, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, -0.002, 0.034], [0, -0.002, 0.078], 0.0038, bodyMat, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0, -0.002, 0.078], [0, 0.024, 0.086], 0.0038, bodyMat, { lod: 1, seg: Math.min(seg, 6) });

  // --- 2. TRIGGER JOINT ---
  k.joint('trigger', { pivot: [0, 0.024, 0.055], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 24, rest: 0 }, () => {
    k.limb([0, 0.024, 0.055], [0, 0.012, 0.058], 0.0034, gripMat, { lod: 1, seg: Math.min(seg, 6) });
    k.limb([0, 0.012, 0.058], [0, 0.003, 0.050], 0.0032, gripMat, { lod: 1, seg: Math.min(seg, 6) });
  });

  // --- 3. BREAK-OPEN BARREL & FLARE CARTRIDGE ---
  k.joint('break', { pivot: [0, hingeY, hingeZ], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 42, rest: 0 }, () => {
    // Fat short barrel body (LOD 2: 2 clean segments keep LOD2 well under 80 tris)
    k.limb([0, boreY, breechZ], [0, boreY, 0.178], 0.0195, bodyMat, { lod: 2, seg, rEnd: 0.0188, caps: k.lod < 2 });
    // Classic flared Orion muzzle bell (LOD 2, diameter 0.0452 m)
    k.limb([0, boreY, 0.178], [0, boreY, muzzleZ - 0.003], 0.0188, bodyMat, { lod: 2, seg, rEnd: 0.0226, caps: true });

    // Breech chamber reinforcement collar (LOD 1)
    k.limb([0, boreY, breechZ], [0, boreY, 0.098], 0.0205, bodyMat, { lod: 1, seg, caps: true });

    // Muzzle crown lip & recessed dark 26.5mm bore (LOD 1)
    k.limb([0, boreY, muzzleZ - 0.003], [0, boreY, muzzleZ], 0.0226, bodyMat, { lod: 1, seg, rEnd: 0.0206, caps: true });
    k.limb([0, boreY, muzzleZ - 0.010], [0, boreY, muzzleZ + 0.0005], 0.0132, 'soot', { lod: 1, seg, caps: true });

    // Under-barrel locking lug & hinge knuckle (LOD 1)
    sideProfile(k, [0, 0, 0], [
      [breechZ + 0.002, 0.036],
      [0.118, 0.024],
      [0.124, 0.048],
      [breechZ + 0.002, 0.052],
    ], 0.024, bodyMat, { lod: 1 });

    // Locking notch hook at top rear of barrel breech (LOD 0)
    k.box([0, 0.084, breechZ + 0.005], [0.012, 0.006, 0.009], metalMat, { lod: 0 });

    // Molded top sighting rib along barrel (LOD 1)
    k.box([0, 0.082, 0.125], [0.009, 0.007, 0.144], bodyMat, { lod: 1 });

    // Prominent front sight blade at muzzle (reaches y = 0.098, LOD 1)
    sideProfile(k, [0, 0, 0], [
      [0.188, 0.085],
      [0.207, 0.085],
      [0.204, 0.098],
      [0.194, 0.098],
    ], 0.0045, bodyMat, { lod: 1 });

    // Rear sight notch cheeks on barrel breech (LOD 0)
    k.box([-0.0055, 0.086, breechZ + 0.008], [0.004, 0.006, 0.010], gripMat, { lod: 0 });
    k.box([0.0055, 0.086, breechZ + 0.008], [0.004, 0.006, 0.010], gripMat, { lod: 0 });

    // Molded grip/cooling ribs along barrel sides (LOD 0)
    if (k.lod === 0) {
      for (let z = 0.106; z <= 0.166; z += 0.015) {
        k.limb([0, boreY, z], [0, boreY, z + 0.006], 0.0196, bodyMat, { lod: 0, seg: Math.min(seg, 10) });
      }
    }

    // Loaded 12ga / 26.5mm flare cartridge seated in the breech (protrudes cleanly into standing breech pocket,
    // so breaking open 42 deg reveals the brass rim + red flare hull unmistakably!)
    if (p.loaded) {
      k.limb([0, boreY, 0.029], [0, boreY, 0.032], 0.0118, 'brass', { lod: 1, seg: Math.min(seg, 10), caps: true });
      k.limb([0, boreY, 0.032], [0, boreY, 0.037], 0.0108, 'brass', { lod: 1, seg: Math.min(seg, 10), caps: true });
      k.limb([0, boreY, 0.037], [0, boreY, breechZ + 0.004], 0.0105, 'plastic_red', { lod: 1, seg: Math.min(seg, 10), caps: true });
      k.limb([0, boreY, 0.0284], [0, boreY, 0.0295], 0.0036, 'metal', { lod: 0, seg: 6, caps: true });
    } else {
      // Empty dark chamber bore when unloaded & broken open
      k.limb([0, boreY, breechZ - 0.001], [0, boreY, breechZ + 0.008], 0.0115, 'soot', { lod: 1, seg: Math.min(seg, 10), caps: true });
    }

    // Worn state on barrel: tapered muzzle soot + breech soot + scuffed sight rib
    if (worn) {
      k.limb([0, boreY, muzzleZ - 0.016], [0, boreY, muzzleZ - 0.003], 0.0215, 'soot', { lod: 0, seg: Math.min(seg, 10), rEnd: 0.0228 });
      k.limb([0, boreY, breechZ], [0, boreY, breechZ + 0.014], 0.0208, 'soot', { lod: 0, seg: Math.min(seg, 10) });
      k.box([0, 0.088, 0.145], [0.007, 0.003, 0.032], 'metal_dark', { lod: 0 });
    }

    // Muzzle point at barrel tip (rides with break joint)
    k.point('muzzle', [0, boreY, muzzleZ + 0.001], [0, 0, 1]);
  });

  // Worn state on frame: soot around breech face + scuffed metal edges
  if (worn) {
    k.box([0, 0.064, 0.026], [0.039, 0.022, 0.008], 'soot', { lod: 0 });
    k.box([0, 0.044, -0.004], [0.039, 0.012, 0.022], 'metal_dark', { lod: 0 });
  }
}
