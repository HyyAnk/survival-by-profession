// Throwable weapons (kit v2, docs/item-models.md): frag grenade, flashbang stun, smoke canister, molotov cocktail.
// Frame: held item — origin = grip_r at [0, 0, 0], +Y = upright top, +Z = forward (spoon on -Z, pin pulls +X).
export const meta = {
  id: 'throwable',
  kit: 2,
  group: 'weapon',
  title: 'Grenade / flashbang / smoke / molotov',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['frag', 'flashbang', 'smoke', 'molotov'] },
    state: { list: ['new'] },
  },
  defaults: { variant: 'frag', state: 'new', seed: 1 },
  anchors: ['grip_r', 'top'],
  samples: [
    { name: 'frag grenade', variant: 'frag', state: 'new', seed: 1 },
    { name: 'flashbang stun', variant: 'flashbang', state: 'new', seed: 2 },
    { name: 'smoke canister', variant: 'smoke', state: 'new', seed: 3 },
    { name: 'molotov cocktail', variant: 'molotov', state: 'new', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: undersides below y = 0 must remain closed solids

  const seg = [14, 8, 4][k.lod];
  const seg5 = [14, 8, 5][k.lod];
  const seg6 = [14, 8, 6][k.lod];
  const hexSeg = k.lod === 2 ? 5 : 6; // exact 6-sided hex at LOD0/1, 5-sided at LOD2 to keep <= 80 tris
  const ringWireSeg = k.lod === 0 ? 6 : 4;

  // Seeded dress picks (always outside LOD branches)
  const fragBody = k.pick(['olive', 'olive', 'gun_metal'], 'frag_body');
  const fuzeNeckMat = k.pick(['brass', 'metal'], 'fuze_neck');
  const flashCap = k.pick(['metal', 'blade'], 'flash_cap');
  const flashSleeve = k.pick(['olive', 'gun_metal', 'metal_dark'], 'flash_sleeve');
  const smokeBody = k.pick(['olive', 'metal', 'gun_metal', 'tan'], 'smoke_body');
  const smokeBandPool = smokeBody === 'olive'
    ? ['plastic_red', 'plastic_yellow', 'plastic_orange', 'plastic_blue']
    : ['plastic_red', 'plastic_yellow', 'plastic_green', 'plastic_orange'];
  const smokeBand = k.pick(smokeBandPool, 'smoke_band');
  const ragMat = k.pick(['canvas', 'paper'], 'molotov_rag');
  const bottleLabel = k.pick(['paper', 'tan'], 'molotov_label');
  const hasBottleLabel = k.chance(0.65, 'molotov_has_label');
  const fuelRatio = 0.60 + 0.14 * k.rng();

  const ctx = {
    seg, seg5, seg6, hexSeg, ringWireSeg,
    fragBody, fuzeNeckMat, flashCap, flashSleeve, smokeBody, smokeBand,
    ragMat, bottleLabel, hasBottleLabel, fuelRatio,
  };
  ({ frag, flashbang, smoke, molotov })[p.variant]?.(k, p, ctx);
}

// Shared M213-style top fuze, hinged safety spoon (-Z), and sliding pull pin + ring (+X)
function drawFuze(k, ctx, { yBase, rBody, ySpoonBot, fuzeMat, headMat, spoonMat, includeNeckAtFar = true, ringX = 0.023, ringR = 0.0095 }) {
  const { seg, ringWireSeg } = ctx;
  const yNeckTop = yBase + 0.012;
  const yFuzeTop = yBase + 0.028;
  const yPin = yBase + 0.021;
  const rSpoon = rBody + 0.0045;

  // Threaded fuze neck + hex wrench base nut (LOD0) + striker housing
  k.limb([0, yBase - 0.003, 0], [0, yNeckTop, 0], 0.0085, fuzeMat, { lod: includeNeckAtFar ? 2 : 1, seg, caps: false });
  k.limb([0, yBase - 0.001, 0], [0, yBase + 0.005, 0], 0.011, fuzeMat, { lod: 0, seg: 6, caps: true });
  k.limb([0, yNeckTop, 0], [0, yFuzeTop, 0], 0.0115, headMat, { lod: 2, seg, caps: true });

  // Striker boss lugs, hinge axle, and primer cap (near detail)
  k.box([-0.0045, yBase + 0.024, 0.0085], [0.003, 0.006, 0.007], headMat, { lod: 0 });
  k.box([0.0045, yBase + 0.024, 0.0085], [0.003, 0.006, 0.007], headMat, { lod: 0 });
  k.limb([-0.0085, yFuzeTop - 0.001, 0.010], [0.0085, yFuzeTop - 0.001, 0.010], 0.0018, 'chrome', { lod: 0, seg: 6 });
  k.limb([0, yFuzeTop, 0], [0, yFuzeTop + 0.0028, 0], 0.006, 'brass', { lod: 0, seg: 8 });

  k.point('top', [0, yFuzeTop + 0.007, 0], [0, 1, 0]);

  // Safety spoon: hinged at front (+Z) top edge so rotating +55 deg around +X pops it up and off toward -Z cleanly
  k.joint('spoon', { pivot: [0, yFuzeTop, 0.010], axis: [1, 0, 0], kind: 'hinge', min: 0, max: 55, rest: 0 }, () => {
    // Top bridge cap (LOD2: 10 tris) connecting fuze top to the lever arm with zero gap at all LODs
    k.box([0, yFuzeTop + 0.001, (0.009 - (rSpoon + 0.0035)) / 2], [0.012, 0.0036, rSpoon + 0.0125], spoonMat, { lod: 2, skip: ['-y'] });
    // Main stamped side lever arm (LOD2: 12 tris), meeting the top bridge cleanly at yFuzeTop + 0.001
    k.profile(
      [0, 0, 0],
      [
        [rSpoon - 0.0005, yFuzeTop + 0.001],
        [rSpoon + 0.0035, yFuzeTop + 0.001],
        [rSpoon + 0.0065, ySpoonBot],
        [rSpoon + 0.0025, ySpoonBot],
      ],
      0.012,
      spoonMat,
      { lod: 2, rotY: 90 },
    );
    // Flared thumb lip at bottom tip + embossed center rib (near only)
    k.box([0, ySpoonBot - 0.002, -(rSpoon + 0.006)], [0.012, 0.0032, 0.007], spoonMat, { lod: 0 });
    k.limb([0, yFuzeTop - 0.008, -(rSpoon + 0.0035)], [0, ySpoonBot + 0.004, -(rSpoon + 0.006)], 0.002, spoonMat, { lod: 0, seg: 6 });
  });

  // Safety cotter pin + pull ring: slides out along +X
  k.joint('pin', { pivot: [0, yPin, 0], axis: [1, 0, 0], kind: 'slide', min: 0, max: 0.04, rest: 0 }, () => {
    k.limb([-0.013, yPin, 0], [ringX - ringR + 0.001, yPin, 0], 0.0015, 'chrome', { lod: 1, seg: 6 });
    k.limb([-0.013, yPin, 0], [-0.0155, yPin - 0.004, 0.002], 0.0014, 'chrome', { lod: 0, seg: 6 });
    // Tilted 8-segment pull ring (readable from both front and side views)
    const N = 8;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2;
      const a1 = ((i + 1) / N) * Math.PI * 2;
      const p0 = [ringX - ringR * Math.cos(a0), yPin + ringR * Math.sin(a0) * 0.82, ringR * Math.sin(a0) * 0.57];
      const p1 = [ringX - ringR * Math.cos(a1), yPin + ringR * Math.sin(a1) * 0.82, ringR * Math.sin(a1) * 0.57];
      k.limb(p0, p1, 0.0014, 'chrome', { lod: 1, seg: ringWireSeg, caps: false });
    }
    k.point('pin_ring', [ringX, yPin, 0], [1, 0, 0]);
  });
}

// 1. M67-style fragmentation grenade: 0.06 x 0.11 x 0.06
function frag(k, p, ctx) {
  const { seg, fragBody, fuzeNeckMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const yCenter = -0.012;
  const rBody = 0.029;
  // Compact olive sphere-oval body (20 tris at LOD2, 80 tris at LOD0/1)
  k.ball([0, yCenter, 0], rBody, fragBody, { lod: 2, detail: k.lod === 2 ? 0 : 1, squash: [1, 1.08, 1] });
  // Equatorial crimp seam + raised shoulder & base steel plugs
  k.limb([0, yCenter - 0.0022, 0], [0, yCenter + 0.0022, 0], rBody + 0.0012, 'metal_dark', { lod: 1, seg, caps: false });
  k.limb([0, 0.013, 0], [0, 0.022, 0], 0.0165, fragBody, { lod: 1, seg, rEnd: 0.0115, caps: false });
  k.limb([0, -0.0445, 0], [0, -0.041, 0], 0.0085, 'metal_dark', { lod: 0, seg: 8 });

  drawFuze(k, ctx, {
    yBase: 0.021,
    rBody,
    ySpoonBot: -0.036,
    fuzeMat: fuzeNeckMat,
    headMat: 'metal_dark',
    spoonMat: 'olive',
    includeNeckAtFar: true,
    ringX: 0.023,
    ringR: 0.0095,
  });
}

// 2. M84-style stun flashbang canister: 0.05 x 0.135 x 0.05
function flashbang(k, p, ctx) {
  const { seg, hexSeg, flashCap, flashSleeve, fuzeNeckMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const rCap = 0.0245;
  const rCore = 0.0172;
  const rSleeve = 0.0222;

  // Heavy hexagonal bottom & top end caps (6 sides at LOD0/1, 5 at LOD2 to keep <= 80 tris)
  k.limb([0, -0.052, 0], [0, -0.034, 0], rCap, flashCap, { lod: 2, seg: hexSeg, caps: true });
  k.limb([0, 0.030, 0], [0, 0.048, 0], rCap, flashCap, { lod: 2, seg: hexSeg, caps: true });

  // Recessed central core (LOD2 silhouette: 8 tris; forms exposed dark gas-port grooves at LOD0/1)
  k.limb([0, -0.034, 0], [0, 0.030, 0], rCore, 'gun_black', { lod: 2, seg, caps: false });

  // Middle grip sleeve (LOD0/1), exposing upper & lower recessed gas port rings
  k.limb([0, -0.023, 0], [0, 0.019, 0], rSleeve, flashSleeve, { lod: 1, seg: 10, caps: true });
  // Knurled grip rings + 6 radial gas-port ribs inside each recessed channel (near only)
  for (const yr of [-0.014, -0.006, 0.002, 0.010]) {
    k.limb([0, yr, 0], [0, yr + 0.003, 0], rSleeve + 0.0014, 'gun_black', { lod: 0, seg: 10, caps: false });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = 0.021 * Math.sin(a);
    const pz = 0.021 * Math.cos(a);
    k.limb([px, -0.034, pz], [px, -0.023, pz], 0.0024, flashCap, { lod: 0, seg: 4, caps: false });
    k.limb([px, 0.019, pz], [px, 0.030, pz], 0.0024, flashCap, { lod: 0, seg: 4, caps: false });
  }

  drawFuze(k, ctx, {
    yBase: 0.048,
    rBody: rCap,
    ySpoonBot: -0.036,
    fuzeMat: fuzeNeckMat,
    headMat: 'gun_metal',
    spoonMat: 'gun_metal',
    includeNeckAtFar: false, // keeps LOD2 <= 80 tris (74 tris total)
    ringX: 0.021,
    ringR: 0.0085,
  });
}

// 3. M18-style cylindrical smoke canister: 0.065 x 0.155 x 0.065
function smoke(k, p, ctx) {
  const { seg, seg6, smokeBody, smokeBand, fuzeNeckMat } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const rBody = 0.031;
  // Main olive/steel cylindrical canister
  k.limb([0, -0.064, 0], [0, 0.054, 0], rBody, smokeBody, { lod: 2, seg: seg6, caps: true });
  // Contrasting solid-colour identification band (NO text or markings)
  k.limb([0, -0.015, 0], [0, 0.025, 0], rBody + 0.001, smokeBand, { lod: 2, seg: seg6, caps: false });

  // Rolled top & bottom crimp rims + tapered shoulder collar
  k.limb([0, -0.065, 0], [0, -0.060, 0], rBody + 0.0015, 'metal_dark', { lod: 1, seg, caps: false });
  k.limb([0, 0.050, 0], [0, 0.055, 0], rBody + 0.0015, 'metal_dark', { lod: 1, seg, caps: false });
  k.limb([0, 0.054, 0], [0, 0.060, 0], 0.018, 'metal_dark', { lod: 0, seg: 10, rEnd: 0.014, caps: true });
  // Four prominent top smoke emission vent ports around the fuze base (near only)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const vx = 0.022 * Math.sin(a);
    const vz = 0.022 * Math.cos(a);
    k.limb([vx, 0.053, vz], [vx, 0.058, vz], 0.0052, 'metal_dark', { lod: 0, seg: 6, caps: true });
    k.limb([vx, 0.055, vz], [vx, 0.0585, vz], 0.0032, 'gun_black', { lod: 0, seg: 6, caps: true });
  }

  drawFuze(k, ctx, {
    yBase: 0.056,
    rBody,
    ySpoonBot: -0.042,
    fuzeMat: fuzeNeckMat,
    headMat: 'metal_dark',
    spoonMat: 'olive',
    includeNeckAtFar: true,
    ringX: 0.023,
    ringR: 0.0095,
  });
}

// 4. Molotov cocktail: 0.08 x 0.32 x 0.08 — glass_bottle + liquid_fuel inside + stuffed rag + flame point
function molotov(k, p, ctx) {
  const { seg, seg5, ragMat, bottleLabel, hasBottleLabel, fuelRatio } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const yBot = -0.145;
  const yShoulder = 0.025;
  const yNeck = 0.085;
  const yMouth = 0.135;
  const rBody = 0.038;
  const rNeck = 0.0145;

  // Bottle outer silhouette (36 tris at LOD2)
  k.limb([0, yBot, 0], [0, yShoulder, 0], rBody, 'glass_bottle', { lod: 2, seg: seg5, caps: true });
  k.limb([0, yShoulder, 0], [0, yNeck, 0], rBody, 'glass_bottle', { lod: 2, seg: seg5, rEnd: rNeck, caps: false });
  k.limb([0, yNeck, 0], [0, yMouth, 0], rNeck, 'glass_bottle', { lod: 2, seg: seg5, caps: false });

  // Thick heel rim & rolled bottle lip (near only)
  k.limb([0, yBot, 0], [0, yBot + 0.010, 0], rBody + 0.0012, 'glass_bottle', { lod: 0, seg, caps: false });
  k.limb([0, yMouth - 0.006, 0], [0, yMouth, 0], rNeck + 0.0024, 'glass_bottle', { lod: 0, seg, caps: false });

  // Plain solid-colour lower label band (leaves upper body clear to show liquid_fuel)
  if (hasBottleLabel) {
    k.limb([0, -0.112, 0], [0, -0.068, 0], rBody + 0.0008, bottleLabel, { lod: 1, seg, caps: false });
  }

  // Visible liquid_fuel sloshing inside the glass bottle (LOD0/1)
  const yFuelBot = yBot + 0.007;
  const yFuelTop = yFuelBot + fuelRatio * (yShoulder - yFuelBot + 0.02);
  k.limb([0, yFuelBot, 0], [0, yFuelTop, 0], rBody - 0.0045, 'liquid_fuel', { lod: 1, seg, caps: true });
  // Visibly tilted fuel slosh wave on top
  k.limb([-0.003, yFuelTop - 0.008, -0.002], [0.006, yFuelTop + 0.012, 0.004], rBody - 0.005, 'liquid_fuel', { lod: 1, seg, rEnd: rBody - 0.011 });

  // Cloth rag stuffed inside neck + twisted bunched wick + hanging cloth tail
  k.limb([0, yNeck + 0.005, 0], [0, yMouth + 0.002, 0], rNeck - 0.0032, ragMat, { lod: 1, seg, caps: true });
  k.limb([0, yMouth - 0.004, 0], [0.002, yMouth + 0.015, 0.002], 0.018, ragMat, { lod: 2, seg: 4, caps: true });
  k.limb([0.002, yMouth + 0.011, 0.002], [0.007, yMouth + 0.042, 0.009], 0.013, ragMat, { lod: 2, seg: 4, rEnd: 0.0075, caps: true });
  // Crinkled cloth knot & draped trailing tail outside the neck (near only)
  k.ball([-0.005, yMouth + 0.008, 0.007], 0.011, ragMat, { lod: 0, detail: 0, squash: [1.1, 0.85, 0.9] });
  k.limb([-0.004, yMouth + 0.006, 0.005], [-0.016, yMouth - 0.036, 0.016], 0.010, ragMat, { lod: 0, seg: 6, rEnd: 0.006, caps: true });

  // Dynamic lit flame plume at tip of rag + flame & top anchors
  const flameBase = [0.007, yMouth + 0.039, 0.009];
  const flameTip = [0.008, yMouth + 0.068, 0.011];
  k.limb(flameBase, flameTip, 0.012, 'flame', { lod: 2, seg: 4, rEnd: 0.0025, caps: true });
  k.ball([0.007, yMouth + 0.047, 0.009], 0.0125, 'flame', { lod: 0, detail: 0, squash: [0.9, 1.35, 0.9] });
  k.limb([0.004, yMouth + 0.045, 0.006], [0.014, yMouth + 0.063, 0.005], 0.006, 'flame', { lod: 0, seg: 5, rEnd: 0.002, caps: true });

  k.point('flame', [0.008, yMouth + 0.055, 0.010], [0, 1, 0], { kind: 'flame' });
  k.point('top', flameTip, [0, 1, 0]);
}
