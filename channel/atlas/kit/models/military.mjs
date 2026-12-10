// Ground vehicle (kit v2, docs/item-models.md): Heavy military & armored vehicle family (humvee, apc, tank, plow_beast).
// Frame: ground vehicle_large — y = 0 at tire/track bottoms, centred on X and Z, nose faces +Z, +X = right seen from front (-X = driver side).
export const meta = {
  id: 'military',
  kit: 2,
  group: 'vehicle_large',
  title: 'Humvee / APC / tank',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['humvee', 'apc', 'tank', 'plow_beast'] },
    state: { list: ['clean', 'dirty', 'wrecked', 'burnt'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'humvee', state: 'clean', lights_on: true, seed: 1 },
  anchors: ['seat_driver', 'hatch_top', 'enter_back', 'light_head_l', 'light_head_r'],
  samples: [
    { name: 'humvee, clean', variant: 'humvee', state: 'clean', lights_on: true, seed: 1 },
    { name: 'apc 8x8, clean', variant: 'apc', state: 'clean', lights_on: true, seed: 2 },
    { name: 'tank MBT, clean', variant: 'tank', state: 'clean', lights_on: true, seed: 3 },
    { name: 'plow beast war-rig, dirty', variant: 'plow_beast', state: 'dirty', lights_on: true, seed: 4 },
    { name: 'tank, wrecked', variant: 'tank', state: 'wrecked', lights_on: false, seed: 5 },
    { name: 'humvee, burnt', variant: 'humvee', state: 'burnt', lights_on: false, seed: 6 },
  ],
};

export function build(k, p) {
  k.ground(-10);

  const v = ['humvee', 'apc', 'tank', 'plow_beast'].includes(p.variant) ? p.variant : 'humvee';
  const st = p.state || 'clean';
  const burnt = st === 'burnt';
  const wrecked = st === 'wrecked';
  const dirty = st === 'dirty';
  const seg = [12, 8, 5][k.lod];

  // Seeded military finishes (olive / tan / tactical slate) — strictly outside any LOD branch
  const baseFinish = k.pick(['olive', 'tan', 'olive', 'gun_metal'], 'hull finish');
  const trimAccent = k.pick(['gun_black', 'olive', 'tan'], 'trim accent');
  const slantBack = k.chance(0.55, 'humvee slantback');

  const paint = burnt ? 'soot' : baseFinish;
  const armorMat = burnt ? 'soot' : baseFinish === 'gun_metal' ? 'gun_black' : 'metal_dark';
  const darkMat = burnt ? 'soot' : 'gun_black';
  const metalMat = burnt ? 'soot' : 'metal_dark';
  const steelMat = burnt ? 'soot' : 'metal';
  const trimMat = burnt ? 'soot' : trimAccent === baseFinish ? 'gun_black' : trimAccent;
  const glassMat = burnt ? null : 'glass_dark';
  const lightsOn = !!p.lights_on && !burnt && !wrecked;
  const headMat = burnt ? 'soot' : lightsOn ? 'lamp_glow' : 'lens';
  const tailMat = burnt ? 'soot' : lightsOn ? 'tail' : 'plastic_red';
  const beaconMat = burnt ? 'soot' : lightsOn ? 'light_amber' : 'plastic_orange';
  const trackMat = burnt ? 'soot' : dirty ? 'soil' : 'gun_black';

  const ctx = {
    v, st, burnt, wrecked, dirty, seg, slantBack,
    paint, armorMat, darkMat, metalMat, steelMat, trimMat, glassMat,
    lightsOn, headMat, tailMat, beaconMat, trackMat,
  };

  if (v === 'humvee') buildHumvee(k, ctx);
  else if (v === 'apc') buildAPC(k, ctx);
  else if (v === 'tank') buildTank(k, ctx);
  else buildPlowBeast(k, ctx);
}

// ============================================================================
// SHARED HELPERS
// ============================================================================
function drawWheel(k, c, x, z, rNom, wNom, { isFlat = false, isDual = false, lodLevel = 2, hasHub = true } = {}) {
  const { burnt, dirty, seg, darkMat, armorMat } = c;
  const rOuter = burnt ? rNom * 0.62 : isFlat ? rNom * 0.74 : rNom;
  const yC = rOuter;
  const totalW = isDual && !burnt ? wNom * 1.85 : burnt ? wNom * 0.72 : wNom;
  const xIn = x > 0 ? x - totalW * 0.55 : x + totalW * 0.55;
  const xOut = x > 0 ? x + totalW * 0.45 : x - totalW * 0.45;
  const tireSlot = burnt ? 'soot' : dirty ? 'soil' : 'tire';
  const rimSlot = burnt ? 'rust' : dirty ? 'soil' : armorMat;

  k.limb([xIn, yC, z], [xOut, yC, z], rOuter, tireSlot, { lod: lodLevel, seg, name: 'wheel' });
  if (hasHub) {
    const xRim = x > 0 ? xOut + 0.014 : xOut - 0.014;
    k.limb([xIn, yC, z], [xRim, yC, z], rOuter * (burnt ? 0.72 : 0.52), rimSlot, { lod: 1, seg: Math.min(seg, 10) });
  }
  if (k.lod === 0) {
    const xCap = x > 0 ? xOut + 0.032 : xOut - 0.032;
    k.limb([xOut, yC, z], [xCap, yC, z], rOuter * 0.25, burnt ? 'metal_dark' : darkMat, { lod: 0, seg: 8 });
    if (!burnt) {
      const boltX = x > 0 ? xOut + 0.022 : xOut - 0.022;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const br = rOuter * 0.40;
        k.limb(
          [xOut, yC + Math.sin(a) * br, z + Math.cos(a) * br],
          [boltX, yC + Math.sin(a) * br, z + Math.cos(a) * br],
          0.024, 'metal', { lod: 0, seg: 4 },
        );
      }
    }
  }
}

function drawHatchJoint(k, c, { cx, yBase, zBack, zFront, rLid, thick = 0.05, restOpen = 0, lodLevel = 1 }) {
  const { paint, darkMat, metalMat, seg } = c;
  const pivot = [cx, yBase, zBack];
  const zMid = (zBack + zFront) / 2;
  k.joint('hatch', { pivot, axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: restOpen }, () => {
    k.cyl([cx, yBase, zMid], rLid, thick, paint, { lod: lodLevel, seg: Math.min(seg, 10), name: 'hatch lid' });
    if (k.lod <= 1) {
      k.box([cx, yBase + thick, zFront - 0.06], [0.18, 0.03, 0.05], metalMat, { lod: 1, skip: ['-y'] });
      k.box([cx, yBase + thick, zBack + 0.03], [0.24, 0.035, 0.06], darkMat, { lod: 1, skip: ['-y'] });
    }
    k.point('hatch_top', [cx, yBase + thick + 0.02, zMid], [0, 1, 0]);
  });
}

function drawHeadlightPair(k, c, { xOff, yPos, zPos, w = 0.22, h = 0.14, guard = true }) {
  const { burnt, wrecked, headMat, darkMat } = c;
  for (const sx of [-1, 1]) {
    const x = sx * xOff;
    const isBroken = wrecked && sx === -1;
    k.box([x, yPos, zPos], [w, h, 0.04], isBroken || burnt ? 'soot' : headMat, { lod: 1, skip: ['-z'] });
    if (guard && k.lod === 0) {
      k.box([x, yPos + h + 0.015, zPos + 0.02], [w + 0.06, 0.018, 0.05], darkMat, { lod: 0 });
      for (const bx of [-w / 2 - 0.02, w / 2 + 0.02]) {
        k.box([x + bx, yPos - 0.01, zPos + 0.02], [0.018, h + 0.03, 0.05], darkMat, { lod: 0 });
      }
    }
  }
  k.point('light_head_l', [-xOff, yPos + h / 2, zPos + 0.03], [0, 0, 1], { kind: 'light', cone: 36 });
  k.point('light_head_r', [xOff, yPos + h / 2, zPos + 0.03], [0, 0, 1], { kind: 'light', cone: 36 });
}

function drawGroundMud(k, clumps) {
  if (k.lod !== 0) return;
  for (const [at, size, rotY = 0] of clumps) {
    k.box(at, size, 'soil', { lod: 0, rotY });
  }
}

function drawDamageMarks(k, marks) {
  if (k.lod !== 0) return;
  for (const [at, size, mat = 'soot', rotY = 0] of marks) {
    k.box(at, size, mat, { lod: 0, rotY });
  }
}

// ============================================================================
// VARIANT 1: HUMVEE (2.20 x 1.90 x 4.90 m)
// ============================================================================
function buildHumvee(k, c) {
  const { burnt, wrecked, dirty, slantBack, paint, armorMat, darkMat, metalMat, steelMat, glassMat, tailMat, seg } = c;
  const W = 2.16, rWheel = 0.45, tireW = 0.32;
  const dropY = burnt ? -(rWheel - rWheel * 0.62) : 0;
  const yFlr = 0.44 + dropY;
  const yBelt = 1.18 + dropY;
  const yRoof = 1.78 + dropY;
  const zAxleF = 1.66, zAxleR = -1.64;

  // 1. Central chassis spine + rock sliders (LOD2 / LOD1)
  k.box([0, Math.max(0.20, yFlr - 0.14), 0], [1.24, 0.18, 4.30], darkMat, { lod: 2, name: 'humvee chassis' });
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.08), Math.max(0.24, yFlr - 0.06), 0.0], [0.16, 0.08, 2.10], armorMat, { lod: 1 });
  }

  // 2. Iconic wide sloped hood & front fender flares (LOD2 silhouette!)
  k.profile([0, 0, 0], [
    [1.02, yFlr + 0.04],
    [2.32, yFlr + 0.04],
    [2.36, yBelt - 0.16],
    [2.24, yBelt - 0.06],
    [1.02, yBelt + 0.04],
  ], W - 0.10, paint, { lod: 2, rotY: -90, name: 'humvee hood' });

  // Wheel-arch fender eyebrows over front & rear wheels (LOD1) — clear of body beltline and hood latches
  for (const sx of [-1, 1]) {
    for (const wz of [zAxleF, zAxleR]) {
      k.box([sx * (W / 2 - 0.14), yBelt - 0.15, wz], [0.28, 0.09, 0.96], armorMat, { lod: 1 });
    }
  }

  // Hood grille slats, tow shackles, side hood latches & raised air-intake louver (LOD1/0)
  k.box([0, yFlr + 0.18, 2.34], [1.10, 0.42, 0.05], darkMat, { lod: 1, skip: ['-z'] });
  if (k.lod === 0) {
    for (let i = -3; i <= 3; i++) {
      k.box([i * 0.14, yFlr + 0.20, 2.37], [0.05, 0.36, 0.025], armorMat, { lod: 0, skip: ['-z'] });
    }
    k.box([0, yBelt + 0.015, 1.48], [0.68, 0.035, 0.32], darkMat, { lod: 0, skip: ['-y'] });
    for (const sx of [-1, 1]) {
      // External hood latches mounted proud on hood sides (x = ±1.045)
      k.box([sx * 1.045, yBelt - 0.19, 1.85], [0.04, 0.10, 0.07], darkMat, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      k.limb([sx * 0.52, yFlr + 0.04, 2.46], [sx * 0.52, yFlr + 0.12, 2.52], 0.024, steelMat, { lod: 0, seg: 5 });
    }
  }

  // 3. Heavy front brush guard + winch bumper (LOD1/0)
  const bSkew = wrecked ? 6 : 0;
  k.box([0, Math.max(0.24, yFlr - 0.04), 2.40], [W - 0.04, 0.20, 0.16], armorMat, { lod: 1, rotY: bSkew, name: 'front bumper' });
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.56, yFlr + 0.14, 2.44], [sx * 0.46, yBelt - 0.06, 2.42], 0.026, darkMat, { lod: 1, seg: 6 });
    k.limb([sx * 0.56, yFlr + 0.38, 2.44], [sx * 0.98, yFlr + 0.38, 2.34], 0.022, darkMat, { lod: 1, seg: 6 });
    k.limb([sx * 0.98, yFlr + 0.16, 2.34], [sx * 0.98, yFlr + 0.48, 2.32], 0.022, darkMat, { lod: 1, seg: 6 });
  }
  k.limb([-0.46, yBelt - 0.06, 2.42], [0.46, yBelt - 0.06, 2.42], 0.026, darkMat, { lod: 1, seg: 6 });
  if (k.lod === 0) {
    k.cyl([0, yFlr + 0.02, 2.43], 0.09, 0.14, metalMat, { lod: 0, seg: 8 });
  }

  // 4. Lower cab & rear body hull (LOD2) — cut above wheel-wells at the rear
  k.box([0, yFlr, 0.05], [W - 0.08, yBelt - yFlr, 1.92], paint, { lod: 2, name: 'cab lower hull' });
  k.box([0, yFlr + 0.24, -1.65], [W - 0.10, yBelt - yFlr - 0.26, 1.46], paint, { lod: 2, name: 'rear body hull' });

  // Upper cab walls, armored doors & slantback / cargo roof (LOD2)
  const zCabF = 0.96, zWindTop = 0.68, zCabR = -0.96, zRear = -2.32;
  k.box([0, yRoof - 0.08, (zWindTop + zCabR) / 2], [W - 0.24, 0.08, zWindTop - zCabR], paint, { lod: 2, name: 'humvee roof' });
  for (const sx of [-1, 1]) {
    const xW = sx * (W / 2 - 0.12);
    k.limb([xW, yBelt, zCabF], [xW, yRoof - 0.05, zWindTop], 0.045, paint, { lod: 1, seg: 5 });
    k.box([xW, yBelt, 0.02], [0.14, yRoof - yBelt - 0.04, 0.18], paint, { lod: 1 });
    k.box([xW, yBelt, zCabR + 0.08], [0.14, yRoof - yBelt - 0.04, 0.20], paint, { lod: 2 });
    if (glassMat) {
      k.box([sx * (W / 2 - 0.09), yBelt + 0.14, 0.44], [0.024, 0.34, 0.62], glassMat, { lod: 1 });
      k.box([sx * (W / 2 - 0.09), yBelt + 0.14, -0.44], [0.024, 0.34, 0.62], glassMat, { lod: 1 });
    }
    if (k.lod <= 1) {
      k.limb([xW, yBelt + 0.18, zCabF - 0.08], [sx * (W / 2 + 0.08), yBelt + 0.22, zCabF - 0.10], 0.016, darkMat, { lod: 1, seg: 5 });
      k.box([sx * (W / 2 + 0.09), yBelt + 0.14, zCabF - 0.12], [0.05, 0.21, 0.08], darkMat, { lod: 1 });
    }
    if (k.lod === 0) {
      // Door hinges & recessed latches
      for (const dz of [0.22, -0.66]) {
        k.box([sx * (W / 2 - 0.02), yBelt - 0.14, dz], [0.03, 0.05, 0.14], darkMat, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      }
      // Roof edge grab rails
      k.limb([sx * (W / 2 - 0.18), yRoof + 0.02, 0.45], [sx * (W / 2 - 0.18), yRoof + 0.02, -0.75], 0.014, darkMat, { lod: 0, seg: 4 });
    }
    if (sx === 1) {
      k.limb([W / 2 - 0.06, yBelt - 0.02, zCabF + 0.06], [W / 2 - 0.06, yRoof + 0.04, zWindTop + 0.06], 0.042, darkMat, { lod: 1, seg: 6 });
      if (k.lod === 0) k.cyl([W / 2 - 0.06, yRoof + 0.04, zWindTop + 0.06], 0.065, 0.10, darkMat, { lod: 0, seg: 8 });
    }
  }

  // Split armored windshield (two panes + thick armor divider; left pane shattered when wrecked)
  if (glassMat) {
    for (const sx of [-1, 1]) {
      if (wrecked && sx === -1) {
        // Shattered corner shard on wrecked driver windshield
        k.profile([sx * 0.66, 0, 0], [
          [zCabF - 0.02, yBelt],
          [zCabF + 0.02, yBelt],
          [zWindTop + 0.14, yBelt + 0.22],
          [zWindTop + 0.10, yBelt + 0.22],
        ], 0.36, glassMat, { lod: 2, rotY: -90, name: 'shattered windshield' });
      } else {
        k.profile([sx * 0.46, 0, 0], [
          [zCabF - 0.02, yBelt],
          [zCabF + 0.02, yBelt],
          [zWindTop + 0.02, yRoof - 0.06],
          [zWindTop - 0.02, yRoof - 0.06],
        ], 0.82, glassMat, { lod: 2, rotY: -90, name: 'split windshield' });
      }
    }
  }
  k.limb([0, yBelt, zCabF], [0, yRoof - 0.06, zWindTop], 0.045, paint, { lod: 1, seg: 5 });

  // Slantback rear armor hatch OR cargo truck rear bed with cab rear bulkhead
  if (slantBack) {
    k.profile([0, 0, 0], [
      [zRear + 0.04, yBelt],
      [zCabR + 0.04, yBelt],
      [zCabR + 0.04, yRoof],
    ], W - 0.22, paint, { lod: 2, rotY: -90, name: 'slantback deck' });
    if (k.lod === 0) {
      k.box([0, yBelt + 0.26, -1.62], [0.96, 0.04, 0.72], armorMat, { lod: 0 });
    }
  } else {
    const zBedF = zCabR - 0.04;
    // Enclosed rear cab wall & rear cab window separating cab from cargo bed
    k.box([0, yBelt, zCabR + 0.04], [W - 0.36, yRoof - yBelt - 0.06, 0.10], paint, { lod: 2, name: 'cab rear bulkhead' });
    if (glassMat) {
      k.box([0, yBelt + 0.16, zCabR - 0.015], [0.92, 0.26, 0.03], glassMat, { lod: 1, skip: ['+z'] });
    }
    for (const sx of [-1, 1]) {
      k.box([sx * (W / 2 - 0.12), yBelt + 0.015, (zBedF + zRear) / 2], [0.14, 0.26, zBedF - zRear], paint, { lod: 2 });
    }
    k.box([0, yBelt + 0.015, zRear + 0.08], [W - 0.42, 0.26, 0.12], paint, { lod: 2 });
    if (k.lod === 0) {
      k.box([0, yBelt - 0.02, (zBedF + zRear) / 2], [W - 0.40, 0.04, zBedF - zRear - 0.14], darkMat, { lod: 0, skip: ['-y'] });
    }
  }

  // 5. Roof gunner turret ring + hinged `hatch` (LOD2/1)
  const cupZ = -0.14;
  k.cyl([0, yRoof, cupZ], 0.48, 0.10, armorMat, { lod: 2, seg: Math.min(seg, 10), name: 'roof turret ring' });
  drawHatchJoint(k, c, {
    cx: 0, yBase: yRoof + 0.10, zBack: cupZ - 0.36, zFront: cupZ + 0.36,
    rLid: 0.38, thick: 0.045, restOpen: burnt ? 62 : wrecked ? 28 : 0, lodLevel: 2,
  });

  // 6. Cab interior visible at LOD0/1
  if (k.lod <= 1) {
    for (const sx of [-1, 1]) {
      k.box([sx * 0.54, yFlr + 0.16, 0.20], [0.46, 0.42, 0.46], darkMat, { lod: 1 });
    }
    k.box([0, yBelt - 0.22, 0.78], [1.65, 0.20, 0.24], darkMat, { lod: 1 });
  }

  // 7. Rear bumper, tow hitch, taillights, spare tire / jerrycan (LOD1/0)
  k.box([0, Math.max(0.24, yFlr - 0.02), -2.38], [W - 0.06, 0.20, 0.14], armorMat, { lod: 1, name: 'rear bumper' });
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.22), yFlr + 0.32, -2.39], [0.16, 0.24, 0.04], tailMat, { lod: 1, skip: ['+z'] });
  }
  if (k.lod === 0) {
    k.limb([0, yFlr + 0.42, -2.41], [0, yFlr + 0.42, -2.62], 0.34, burnt ? 'soot' : 'tire', { lod: 0, seg: 10 });
    k.limb([-W / 2 + 0.02, yFlr + 0.28, -1.95], [-W / 2 - 0.06, yFlr + 0.28, -1.95], 0.08, burnt ? 'soot' : 'tan', { lod: 0, seg: 6 });
    k.limb([W / 2 - 0.18, yBelt + 0.06, -2.22], [W / 2 - 0.18, 2.08 + dropY, wrecked ? -2.45 : -2.22], 0.012, darkMat, { lod: 0, seg: 4 });
  }

  // 8. Four chunky off-road wheels
  const xWheel = W / 2 - tireW / 2 - 0.01;
  drawWheel(k, c, -xWheel, zAxleF, rWheel, tireW, { isFlat: wrecked, lodLevel: 2 });
  drawWheel(k, c, xWheel, zAxleF, rWheel, tireW, { lodLevel: 2 });
  drawWheel(k, c, -xWheel, zAxleR, rWheel, tireW, { lodLevel: 2 });
  drawWheel(k, c, xWheel, zAxleR, rWheel, tireW, { lodLevel: 2 });

  // 9. Lights & realistic wheel-arch mud / impact damage state dress
  drawHeadlightPair(k, c, { xOff: 0.78, yPos: yFlr + 0.28, zPos: 2.34, w: 0.20, h: 0.14 });
  if (dirty) {
    drawGroundMud(k, [
      [[0, yFlr + 0.01, 0.92], [W - 0.02, 0.10, 0.46], 3],
      [[0, yFlr + 0.01, -0.94], [W - 0.02, 0.12, 0.52], -4],
      [[-W / 2 + 0.04, yFlr + 0.12, -1.64], [0.12, 0.24, 0.94], 2],
      [[W / 2 - 0.04, yFlr + 0.12, 1.66], [0.12, 0.22, 0.92], -2],
    ]);
  }
  if (wrecked) {
    drawDamageMarks(k, [
      [[-W / 2 + 0.06, yFlr + 0.22, 1.85], [0.14, 0.28, 0.62], 'soot', 7],
      [[-0.58, yBelt - 0.02, 1.98], [0.46, 0.04, 0.54], 'metal_dark', 11],
      [[-W / 2 + 0.04, yFlr + 0.26, -0.35], [0.06, 0.16, 0.85], 'rust', 3],
    ]);
  }
  if (burnt) {
    drawDamageMarks(k, [
      [[0, yBelt + 0.01, 1.52], [0.72, 0.03, 0.36], 'metal_dark', 3],
      [[-W / 2 + 0.04, yFlr + 0.14, 1.62], [0.08, 0.22, 0.64], 'rust', 4],
      [[W / 2 - 0.04, yFlr + 0.16, -1.45], [0.08, 0.20, 0.56], 'metal_dark', -3],
    ]);
  }

  // 10. Anchors
  k.point('seat_driver', [-0.56, yFlr + 0.26, 0.22], [0, 0, 1]);
  k.point('enter_back', [0, 0, -2.95], [0, 0, 1]);
}

// ============================================================================
// VARIANT 2: APC 8x8 (2.90 x 2.60 x 7.00 m)
// ============================================================================
function buildAPC(k, c) {
  const { burnt, wrecked, dirty, paint, armorMat, darkMat, metalMat, steelMat, glassMat, tailMat, beaconMat, seg } = c;
  const W = 2.86, rWheel = 0.56, tireW = 0.36;
  const dropY = burnt ? -(rWheel - rWheel * 0.62) : 0;
  const yFloor = 0.68 + dropY;
  const yBelt = 1.48 + dropY;
  const yDeck = 2.02 + dropY;
  const zAxles = [2.25, 0.85, -0.95, -2.35];

  // 1. Armored boat-shaped V-hull lower + upper faceted body (LOD2!)
  k.profile([0, 0, 0], [
    [-3.36, yFloor + 0.24],
    [-3.18, yFloor],
    [2.72, yFloor],
    [3.42, yBelt - 0.18],
    [2.45, yBelt],
    [-3.38, yBelt],
  ], W - 0.56, paint, { lod: 2, rotY: -90, name: 'apc lower hull' });

  k.profile([0, 0, 0], [
    [-3.36, yBelt - 0.04],
    [2.48, yBelt - 0.04],
    [1.82, yDeck],
    [-3.18, yDeck],
  ], W - 0.36, paint, { lod: 2, rotY: -90, name: 'apc upper hull' });

  // Flared side sponson armor skirts over 8x8 wheels (LOD2) + wheel mudguards (LOD1)
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.24), yBelt - 0.20, -0.05], [0.46, 0.28, 6.20], paint, { lod: 2, name: 'apc sponson' });
    k.box([sx * (W / 2 - 0.14), yBelt + 0.04, -0.45], [0.06, 0.42, 4.90], armorMat, { lod: 1 });
    for (const wz of zAxles) {
      k.box([sx * (W / 2 - 0.24), yBelt - 0.26, wz], [0.48, 0.10, 1.18], armorMat, { lod: 1 });
    }
    if (k.lod === 0) {
      k.limb([sx * (W / 2 - 0.14), yDeck - 0.04, 1.55], [sx * (W / 2 - 0.14), yDeck - 0.04, -2.75], 0.022, darkMat, { lod: 0, seg: 5 });
      for (const fz of [1.55, 0.10, -1.65, -2.95]) {
        k.box([sx * (W / 2 - 0.04), yBelt - 0.16, fz], [0.08, 0.20, 0.46], darkMat, { lod: 0 });
      }
      // Tow shackles on bow glacis
      k.limb([sx * 0.72, yFloor + 0.20, 3.12], [sx * 0.72, yFloor + 0.28, 3.24], 0.030, steelMat, { lod: 0, seg: 5 });
    }
  }

  // 2. Driver raised periscope dome & armored vision blocks (front-left)
  k.box([-0.68, yBelt + 0.16, 1.98], [0.58, 0.22, 0.68], paint, { lod: 1, name: 'driver blister' });
  if (glassMat) {
    for (const px of [-0.84, -0.68, -0.52]) {
      k.box([px, yBelt + 0.26, 2.33], [0.11, 0.07, 0.03], glassMat, { lod: 1, skip: ['-z'] });
    }
  }
  if (k.lod === 0) {
    for (let i = 0; i < 4; i++) {
      k.box([0.58, yBelt + 0.16 + i * 0.06, 2.02 - i * 0.16], [0.85, 0.025, 0.12], darkMat, { lod: 0 });
    }
  }

  // 3. Rear troop ramp & hydraulic actuator rams (LOD1)
  k.box([0, yFloor + 0.22, -3.36], [1.68, 1.18, 0.12], armorMat, { lod: 1, name: 'rear ramp' });
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.34), yBelt - 0.06, -3.38], [0.22, 0.16, 0.04], tailMat, { lod: 1, skip: ['+z'] });
    if (k.lod === 0) {
      k.limb([sx * 0.72, yDeck - 0.14, -3.26], [sx * 0.72, yFloor + 0.32, -3.40], 0.032, metalMat, { lod: 0, seg: 6 });
      k.box([sx * 0.42, yFloor + 0.72, -3.43], [0.06, 0.24, 0.04], darkMat, { lod: 0, skip: ['+z'] });
    }
  }

  // 4. Roof rear troop `hatch` (`hinge`)
  drawHatchJoint(k, c, {
    cx: 0.42, yBase: yDeck, zBack: -2.25, zFront: -1.55,
    rLid: 0.36, thick: 0.055, restOpen: burnt ? 62 : wrecked ? 26 : 0, lodLevel: 1,
  });

  // 5. Rotating armored `turret` (`hinge` Y-axis) + nested `gun` (`hinge` X-axis) + `muzzle`
  const turZ = 0.28;
  const turR = 0.72;
  const turRest = burnt ? -32 : wrecked ? 22 : 0;
  k.cyl([0, yDeck, turZ], turR + 0.06, 0.08, darkMat, { lod: 2, seg: Math.min(seg, 12), name: 'turret ring' });

  k.joint('turret', { pivot: [0, yDeck + 0.06, turZ], axis: [0, 1, 0], kind: 'hinge', min: -135, max: 135, rest: turRest }, () => {
    k.frustum([0, yDeck + 0.06, turZ - 0.05], [1.38, 0.48, 1.56], [1.02, 1.18], paint, { lod: 2, name: 'apc turret' });
    k.box([0, yDeck + 0.14, turZ - 0.88], [0.96, 0.34, 0.38], armorMat, { lod: 1 });
    k.cyl([-0.38, yDeck + 0.54, turZ + 0.12], 0.14, 0.16, armorMat, { lod: 1, seg: 8 });
    k.box([-0.38, yDeck + 0.60, turZ + 0.25], [0.16, 0.10, 0.05], burnt ? 'soot' : 'lens', { lod: 1 });
    if (k.lod === 0) {
      for (const sx of [-1, 1]) {
        for (let g = 0; g < 3; g++) {
          k.limb(
            [sx * 0.64, yDeck + 0.22 + g * 0.05, turZ + 0.36],
            [sx * 0.78, yDeck + 0.34 + g * 0.05, turZ + 0.52],
            0.032, darkMat, { lod: 0, seg: 6 },
          );
        }
      }
      k.cyl([0.40, yDeck + 0.54, turZ - 0.42], 0.06, 0.11, beaconMat, { lod: 0, seg: 8 });
    }

    const gunY = yDeck + 0.30;
    const gunZ0 = turZ + 0.68;
    const gunZTip = gunZ0 + 1.85;
    const gunRest = burnt ? -6 : wrecked ? -8 : 0;
    k.joint('gun', { pivot: [0, gunY, gunZ0], axis: [-1, 0, 0], kind: 'hinge', min: -10, max: 40, rest: gunRest }, () => {
      k.box([0, gunY - 0.12, gunZ0 + 0.06], [0.36, 0.26, 0.30], armorMat, { lod: 2, name: 'apc mantlet' });
      k.limb([0, gunY, gunZ0 + 0.18], [0, gunY, gunZTip - 0.12], 0.045, darkMat, { rEnd: 0.036, lod: 2, seg: Math.min(seg, 8), name: '30mm autocannon' });
      k.limb([0, gunY, gunZTip - 0.12], [0, gunY, gunZTip], 0.055, darkMat, { lod: 1, seg: 8 });
      if (k.lod === 0) {
        k.limb([0.14, gunY - 0.02, gunZ0 + 0.14], [0.14, gunY - 0.02, gunZ0 + 0.65], 0.018, darkMat, { lod: 0, seg: 6 });
        k.limb([0, gunY, gunZ0 + 0.18], [0, gunY, gunZ0 + 0.58], 0.065, armorMat, { lod: 0, seg: 8 });
      }
      k.point('muzzle', [0, gunY, gunZTip + 0.02], [0, 0, 1]);
    });
  });

  // 6. 8x8 Armored Run-Flat Wheels (4 axles)
  const xWheel = W / 2 - tireW / 2 - 0.02;
  for (let i = 0; i < zAxles.length; i++) {
    drawWheel(k, c, -xWheel, zAxles[i], rWheel, tireW, { isFlat: wrecked && i === 0, lodLevel: 2 });
    drawWheel(k, c, xWheel, zAxles[i], rWheel, tireW, { lodLevel: 2 });
  }

  // 7. Front headlights, amphibious trim vane, antennas, state dress
  drawHeadlightPair(k, c, { xOff: 1.02, yPos: yBelt - 0.14, zPos: 3.12, w: 0.20, h: 0.12 });
  if (k.lod === 0) {
    // Folded front amphibious wave-breaker trim vane & side stowage bins
    k.box([0, yBelt - 0.26, 3.34], [1.92, 0.18, 0.06], armorMat, { lod: 0 });
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.96, yDeck, -2.95], [sx * 0.96, yDeck + 0.78, wrecked ? -3.22 : -2.95], 0.012, darkMat, { lod: 0, seg: 4 });
      k.box([sx * (W / 2 - 0.05), yBelt + 0.08, -1.65], [0.12, 0.24, 0.84], darkMat, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
    }
  }
  if (dirty) {
    drawGroundMud(k, [
      [[0, yFloor + 0.04, 1.55], [W - 0.02, 0.16, 1.25], 2],
      [[0, yFloor + 0.04, -1.65], [W - 0.02, 0.18, 1.45], -2],
      [[0, yFloor + 0.18, 2.88], [1.65, 0.16, 0.22], 3],
    ]);
  }
  if (wrecked) {
    drawDamageMarks(k, [
      [[-W / 2 + 0.12, yBelt - 0.04, 1.95], [0.14, 0.30, 1.05], 'soot', 4],
      [[-0.45, yDeck + 0.02, -0.95], [0.68, 0.03, 0.72], 'metal_dark', -8],
    ]);
  }
  if (burnt) {
    drawDamageMarks(k, [
      [[0.15, yDeck + 0.02, -1.10], [0.85, 0.03, 0.75], 'metal_dark', -5],
      [[-W / 2 + 0.12, yBelt - 0.08, 1.15], [0.10, 0.24, 0.95], 'rust', 3],
    ]);
  }

  k.point('seat_driver', [-0.68, yFloor + 0.34, 1.85], [0, 0, 1]);
  k.point('enter_back', [0, 0, -4.05], [0, 0, 1]);
}

// ============================================================================
// VARIANT 3: MAIN BATTLE TANK (3.60 x 2.50 x 9.60 m)
// ============================================================================
function buildTank(k, c) {
  const { burnt, wrecked, dirty, paint, armorMat, darkMat, metalMat, steelMat, glassMat, trackMat, tailMat, seg } = c;
  const W = 3.56;
  const zHullF = 3.15, zHullR = -4.25;
  const yHullBot = 0.44;
  const yHullDeck = 1.44;
  const yEngDeck = 1.56;

  // 1. Sloped MBT Composite Hull (LOD2!)
  k.profile([0, 0, 0], [
    [zHullR + 0.25, yHullBot],
    [2.30, yHullBot],
    [zHullF, 0.92],
    [1.65, yHullDeck],
    [zHullR, yEngDeck],
    [zHullR, yHullBot + 0.25],
  ], W - 1.24, paint, { lod: 2, rotY: -90, name: 'tank hull' });

  for (const sx of [-1, 1]) {
    const xSkirt = sx * (W / 2 - 0.08);
    k.box([sx * (W / 2 - 0.38), 1.06, -0.55], [0.72, 0.38, 7.15], paint, { lod: 2, name: 'tank sponson' });
    if (wrecked && sx === -1) {
      k.box([xSkirt, 0.64, -1.65], [0.10, 0.56, 4.65], armorMat, { lod: 2, rotY: 3, name: 'damaged side skirt' });
    } else {
      k.box([xSkirt, 0.64, -0.55], [0.10, 0.56, 6.90], paint, { lod: 2, name: 'ballistic side skirt' });
      if (k.lod === 0) {
        for (let i = -3; i <= 3; i++) {
          k.box([sx * (W / 2 - 0.015), 0.66, -0.55 + i * 0.96], [0.03, 0.50, 0.86], armorMat, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
        }
      }
    }
    k.box([sx * (W / 2 - 0.38), 1.00, 3.04], [0.68, 0.14, 0.34], armorMat, { lod: 1 });
    if (k.lod === 0) {
      k.limb([sx * 0.85, 0.80, 2.95], [sx * 0.85, 0.86, 3.08], 0.035, steelMat, { lod: 0, seg: 5 });
    }
  }

  // Driver central periscope hatch + vision glass & rear engine radiator louvers (LOD1/0)
  k.box([0, yHullDeck - 0.02, 2.02], [0.64, 0.08, 0.54], armorMat, { lod: 1 });
  if (glassMat) {
    k.box([0, yHullDeck + 0.04, 2.30], [0.34, 0.04, 0.03], glassMat, { lod: 1, skip: ['-z'] });
  }
  if (k.lod === 0) {
    for (let i = 0; i < 6; i++) {
      k.box([0, yEngDeck - 0.04, -2.55 - i * 0.26], [1.88, 0.06, 0.14], darkMat, { lod: 0, skip: ['-y'] });
    }
    for (const sx of [-1, 1]) {
      k.box([sx * (W / 2 - 0.38), 1.06, zHullR - 0.03], [0.42, 0.18, 0.05], tailMat, { lod: 0, skip: ['+z'] });
    }
  }

  // 2. Left & Right Continuous Track Runs (`track_l` & `track_r` `scroll` joints)
  const xTrack = W / 2 - 0.42;
  const trackW = 0.62;
  const rRoad = 0.34;
  for (const [tName, sx] of [['track_l', -1], ['track_r', 1]]) {
    const tx = sx * xTrack;
    k.joint(tName, { pivot: [tx, 0.49, -0.48], axis: [1, 0, 0], kind: 'scroll' }, () => {
      k.profile([tx, 0, 0], [
        [-3.42, 0.0],
        [2.32, 0.0],
        [2.98, 0.62],
        [2.72, 0.96],
        [-3.78, 0.98],
        [-3.95, 0.64],
      ], trackW, trackMat, { lod: 2, rotY: -90, name: tName });

      if (k.lod <= 1) {
        const roadZs = [-3.10, -2.20, -1.30, -0.40, 0.50, 1.40, 2.25];
        for (const rz of roadZs) {
          k.limb([tx - sx * 0.05, rRoad + 0.01, rz], [tx + sx * (trackW / 2 + 0.02), rRoad + 0.01, rz], rRoad, armorMat, { lod: 1, seg: Math.min(seg, 8) });
          k.limb([tx + sx * (trackW / 2 + 0.015), rRoad + 0.01, rz], [tx + sx * (trackW / 2 + 0.035), rRoad + 0.01, rz], rRoad * 0.64, paint, { lod: 1, seg: Math.min(seg, 8) });
        }
        k.limb([tx - sx * 0.05, 0.72, 2.74], [tx + sx * (trackW / 2 + 0.02), 0.72, 2.74], 0.30, armorMat, { lod: 1, seg: 8 });
        k.limb([tx - sx * 0.05, 0.72, -3.70], [tx + sx * (trackW / 2 + 0.03), 0.72, -3.70], 0.33, darkMat, { lod: 1, seg: 8 });
      }
      if (k.lod === 0) {
        for (let z = -3.30; z <= 2.20; z += 0.34) {
          k.box([tx, 0.0, z], [trackW + 0.02, 0.03, 0.12], darkMat, { lod: 0 });
        }
      }
    });
  }

  // 3. Rotating Low-Profile Composite `turret` (`hinge` Y-axis) + nested `hatch` + `gun` (`hinge` X-axis)
  const turZ = -0.38;
  const turY = yHullDeck + 0.02;
  const turRest = burnt ? -36 : wrecked ? 24 : 0;

  k.cyl([0, yHullDeck, turZ], 1.18, 0.06, darkMat, { lod: 2, seg: Math.min(seg, 12), name: 'turret ring' });
  k.joint('turret', { pivot: [0, turY, turZ], axis: [0, 1, 0], kind: 'hinge', min: -135, max: 135, rest: turRest }, () => {
    k.profile([0, 0, 0], [
      [turZ - 1.85, turY + 0.14],
      [turZ + 1.05, turY + 0.06],
      [turZ + 1.52, turY + 0.42],
      [turZ + 0.92, turY + 0.86],
      [turZ - 1.78, turY + 0.86],
      [turZ - 1.98, turY + 0.48],
    ], 2.52, paint, { lod: 2, rotY: -90, name: 'tank turret' });

    for (const sx of [-1, 1]) {
      k.box([sx * 1.28, turY + 0.16, turZ - 0.18], [0.16, 0.58, 2.20], armorMat, { lod: 1 });
      if (k.lod === 0) {
        for (let g = 0; g < 3; g++) {
          k.limb(
            [sx * 1.34, turY + 0.36 + g * 0.05, turZ + 0.56],
            [sx * 1.54, turY + 0.48 + g * 0.05, turZ + 0.84],
            0.036, darkMat, { lod: 0, seg: 6 },
          );
        }
      }
    }

    k.box([0, turY + 0.24, turZ - 2.08], [2.10, 0.46, 0.36], darkMat, { lod: 1, name: 'bustle rack' });
    if (k.lod === 0) {
      k.limb([-1.05, turY + 0.72, turZ - 1.85], [-1.05, turY + 0.72, turZ - 2.28], 0.022, metalMat, { lod: 0, seg: 5 });
      k.limb([1.05, turY + 0.72, turZ - 1.85], [1.05, turY + 0.72, turZ - 2.28], 0.022, metalMat, { lod: 0, seg: 5 });
      k.limb([-1.05, turY + 0.72, turZ - 2.28], [1.05, turY + 0.72, turZ - 2.28], 0.022, metalMat, { lod: 0, seg: 5 });
      for (const sx of [-1, 1]) {
        k.limb([sx * 0.92, turY + 0.86, turZ - 1.55], [sx * 0.92, 2.76, wrecked ? turZ - 1.95 : turZ - 1.55], 0.014, darkMat, { lod: 0, seg: 4 });
      }
      // Turret bustle blowout panels & commander pintle-mounted heavy MG on turret roof
      for (const sx of [-1, 1]) {
        k.box([sx * 0.58, turY + 0.86, turZ - 1.32], [0.76, 0.03, 0.62], armorMat, { lod: 0, skip: ['-y'] });
      }
      k.limb([0.42, turY + 0.86, turZ - 0.15], [0.42, turY + 1.12, turZ - 0.15], 0.026, darkMat, { lod: 0, seg: 6 });
      k.box([0.42, turY + 1.06, turZ + 0.02], [0.12, 0.14, 0.42], darkMat, { lod: 0 });
      k.limb([0.42, turY + 1.14, turZ + 0.22], [0.42, turY + 1.14, turZ + 0.92], 0.018, darkMat, { lod: 0, seg: 6 });
    }

    k.box([0.62, turY + 0.86, turZ + 0.48], [0.42, 0.22, 0.44], armorMat, { lod: 1 });
    k.box([0.62, turY + 0.90, turZ + 0.71], [0.28, 0.14, 0.03], burnt ? 'soot' : 'lens', { lod: 1, skip: ['-z'] });
    k.cyl([-0.54, turY + 0.86, turZ + 0.22], 0.16, 0.20, armorMat, { lod: 1, seg: 8 });

    drawHatchJoint(k, c, {
      cx: -0.52, yBase: turY + 0.86, zBack: turZ - 0.92, zFront: turZ - 0.18,
      rLid: 0.38, thick: 0.06, restOpen: burnt ? 62 : wrecked ? 32 : 0, lodLevel: 1,
    });

    const gunY = turY + 0.48;
    const gunZ0 = turZ + 1.28;
    const gunTip = 5.35;
    const gunRest = burnt ? -7 : wrecked ? -6 : 0;
    k.joint('gun', { pivot: [0, gunY, gunZ0], axis: [-1, 0, 0], kind: 'hinge', min: -8, max: 22, rest: gunRest }, () => {
      k.box([0, gunY - 0.18, gunZ0 + 0.08], [0.58, 0.36, 0.44], armorMat, { lod: 2, name: 'gun mantlet' });
      k.limb([0, gunY, gunZ0 + 0.22], [0, gunY, gunTip], 0.085, paint, { rEnd: 0.072, lod: 2, seg: Math.min(seg, 10), name: '120mm barrel' });
      k.limb([0, gunY, 2.35], [0, gunY, 3.15], 0.132, armorMat, { lod: 2, seg: Math.min(seg, 10), name: 'bore evacuator' });
      if (k.lod === 0) {
        for (const bz of [1.65, 3.65, 4.45]) {
          k.limb([0, gunY, bz], [0, gunY, bz + 0.07], 0.088, darkMat, { lod: 0, seg: 8 });
        }
        k.box([0, gunY + 0.08, gunTip - 0.08], [0.03, 0.07, 0.08], metalMat, { lod: 0 });
        k.limb([0.22, gunY - 0.02, gunZ0 + 0.25], [0.22, gunY - 0.02, gunZ0 + 0.72], 0.020, darkMat, { lod: 0, seg: 6 });
      }
      k.point('muzzle', [0, gunY, gunTip + 0.02], [0, 0, 1]);
    });
  });

  // 4. Headlights, rear tow shackles, state dress, anchors
  drawHeadlightPair(k, c, { xOff: 1.24, yPos: 1.04, zPos: 3.18, w: 0.22, h: 0.12 });
  if (k.lod === 0) {
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.72, 0.82, zHullR - 0.02], [sx * 0.72, 0.88, zHullR - 0.14], 0.032, steelMat, { lod: 0, seg: 5 });
    }
  }
  if (dirty) {
    drawGroundMud(k, [
      [[0, 0.50, -0.55], [W + 0.02, 0.22, 5.20], 1],
      [[0, 0.68, 2.85], [2.20, 0.18, 0.28], 2],
    ]);
  }
  if (wrecked) {
    drawDamageMarks(k, [
      [[-1.68, 0.72, 1.85], [0.16, 0.40, 1.35], 'soot', 6],
      [[0.35, yEngDeck + 0.01, -3.15], [1.25, 0.03, 0.85], 'metal_dark', -4],
    ]);
  }
  if (burnt) {
    drawDamageMarks(k, [
      [[0.25, yEngDeck + 0.01, -3.05], [1.35, 0.03, 0.88], 'metal_dark', -4],
      [[-1.68, 0.68, 0.45], [0.12, 0.34, 1.20], 'rust', 3],
    ]);
  }

  k.point('seat_driver', [0, 0.92, 1.95], [0, 0, 1]);
  k.point('enter_back', [0, 0, -4.85], [0, 0, 1]);
}

// ============================================================================
// VARIANT 4: PLOW BEAST WAR-RIG (2.80 x 2.80 x 7.50 m)
// ============================================================================
function buildPlowBeast(k, c) {
  const { burnt, wrecked, dirty, paint, armorMat, darkMat, metalMat, steelMat, glassMat, tailMat, beaconMat, seg } = c;
  const W = 2.76, rWheel = 0.56, tireW = 0.36;
  const dropY = burnt ? -(rWheel - rWheel * 0.62) : 0;
  const yFloor = 0.74 + dropY;
  const yBelt = 1.66 + dropY;
  const yRoof = 2.66 + dropY;
  const zAxles = [1.85, -1.25, -2.55];

  // 1. Heavy 6x6 chassis rails & front engine bay (LOD2)
  k.box([0, Math.max(0.28, yFloor - 0.16), -0.39], [1.60, 0.24, 5.96], darkMat, { lod: 2, name: 'war-rig chassis' });

  k.profile([0, 0, 0], [
    [1.15, yFloor],
    [2.64, yFloor],
    [2.68, yBelt - 0.22],
    [2.52, yBelt - 0.04],
    [1.15, yBelt + 0.06],
  ], W - 0.38, paint, { lod: 2, rotY: -90, name: 'armored engine hood' });

  k.box([0, yFloor + 0.20, 2.66], [1.38, 0.54, 0.06], darkMat, { lod: 1, skip: ['-z'] });
  if (k.lod === 0) {
    for (let i = 0; i < 4; i++) {
      k.box([0, yFloor + 0.26 + i * 0.12, 2.70], [1.30, 0.03, 0.03], armorMat, { lod: 0, skip: ['-z'] });
    }
  }

  // 2. Up-armored Cab + Barred Windshield Slits + Side Armor Skirts (LOD2)
  k.box([0, yFloor, 0.55], [W - 0.12, yBelt - yFloor, 1.30], paint, { lod: 2, name: 'armored cab lower' });
  k.box([0, yBelt, 0.42], [W - 0.20, yRoof - yBelt - 0.08, 1.08], paint, { lod: 2, name: 'armored cab upper' });
  k.box([0, yRoof - 0.08, 0.44], [W - 0.16, 0.10, 1.18], armorMat, { lod: 2, name: 'cab roof cap' });

  if (glassMat) {
    for (const sx of [-1, 1]) {
      if (wrecked && sx === -1) {
        k.box([sx * 0.68, yBelt + 0.22, 0.97], [0.38, 0.24, 0.03], glassMat, { lod: 1, skip: ['-z'] });
      } else {
        k.box([sx * 0.56, yBelt + 0.22, 0.97], [0.88, 0.34, 0.03], glassMat, { lod: 1, skip: ['-z'] });
      }
    }
  }
  for (const sx of [-1, 1]) {
    for (let b = -2; b <= 2; b++) {
      k.limb([sx * 0.56 + b * 0.18, yBelt + 0.18, 1.00], [sx * 0.56 + b * 0.18, yBelt + 0.58, 1.00], 0.018, darkMat, { lod: 1, seg: 5 });
    }
    k.box([sx * (W / 2 - 0.06), yBelt + 0.22, 0.56], [0.04, 0.30, 0.72], glassMat || darkMat, { lod: 1 });
    if (k.lod <= 1) {
      for (let b = -1; b <= 1; b++) {
        k.limb([sx * (W / 2 - 0.02), yBelt + 0.18, 0.56 + b * 0.22], [sx * (W / 2 - 0.02), yBelt + 0.56, 0.56 + b * 0.22], 0.016, darkMat, { lod: 1, seg: 4 });
      }
      // Armored side mirrors
      k.limb([sx * (W / 2 - 0.08), yBelt + 0.28, 0.92], [sx * (W / 2 + 0.10), yBelt + 0.30, 0.90], 0.018, darkMat, { lod: 1, seg: 5 });
      k.box([sx * (W / 2 + 0.10), yBelt + 0.14, 0.90], [0.06, 0.28, 0.10], darkMat, { lod: 1 });
    }
    k.box([sx * (W / 2 - 0.10), yFloor + 0.38, 1.85], [0.22, 0.36, 1.38], armorMat, { lod: 1 });
    k.box([sx * (W / 2 - 0.10), yFloor + 0.38, -1.90], [0.22, 0.36, 2.70], armorMat, { lod: 1 });
    k.limb([sx * (W / 2 - 0.16), yFloor + 0.45, -0.14], [sx * (W / 2 - 0.16), yRoof + 0.12, -0.14], 0.065, burnt ? 'soot' : 'rust', { lod: 1, seg: 6 });
  }

  // Roof beacon & spotlight bar + `hatch` (`hinge`) on cab roof
  k.cyl([0.58, yRoof + 0.02, 0.62], 0.09, 0.14, beaconMat, { lod: 1, seg: 8 });
  if (k.lod === 0) {
    k.box([0.24, yRoof + 0.02, 0.92], [0.68, 0.08, 0.10], darkMat, { lod: 0 });
    for (const lx of [0.02, 0.24, 0.46]) {
      k.box([lx, yRoof + 0.03, 0.98], [0.14, 0.06, 0.03], burnt ? 'soot' : 'lamp_glow', { lod: 0, skip: ['-z'] });
    }
  }
  drawHatchJoint(k, c, {
    cx: -0.32, yBase: yRoof + 0.02, zBack: 0.06, zFront: 0.74,
    rLid: 0.34, thick: 0.055, restOpen: burnt ? 62 : wrecked ? 25 : 0, lodLevel: 1,
  });

  // 3. Rear Sloped Armored Troop / Cargo Casemate Bunker Body (LOD2)
  k.box([0, yFloor + 0.06, -1.80], [W - 0.08, 0.96, 3.28], paint, { lod: 2, name: 'armored rear bunker lower' });
  k.frustum([0, yFloor + 1.02, -1.80], [W - 0.08, 0.72, 3.28], [W - 0.56, 2.94], paint, { lod: 2, name: 'armored rear casemate' });
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.01), yFloor + 0.62, -1.80], [0.06, 0.38, 2.86], armorMat, { lod: 1, skip: [sx > 0 ? '-x' : '+x'] });
    if (k.lod === 0) {
      // Side armored gun-slit shutters, ribs, and roof grab rails
      for (const rz of [-0.75, -1.80, -2.85]) {
        k.box([sx * (W / 2 - 0.08), yFloor + 1.24, rz], [0.06, 0.16, 0.46], darkMat, { lod: 0 });
        k.box([sx * (W / 2 + 0.025), yFloor + 0.24, rz], [0.04, 0.68, 0.09], darkMat, { lod: 0, skip: [sx > 0 ? '-x' : '+x'] });
      }
      k.limb([sx * (W / 2 - 0.34), yFloor + 1.78, -0.45], [sx * (W / 2 - 0.34), yFloor + 1.78, -3.15], 0.022, darkMat, { lod: 0, seg: 5 });
    }
  }
  k.box([0, yFloor + 0.14, -3.46], [1.52, 1.36, 0.08], armorMat, { lod: 1, name: 'rear armor doors' });
  k.box([0, Math.max(0.28, yFloor - 0.08), -3.52], [W - 0.04, 0.22, 0.16], darkMat, { lod: 1, name: 'rear heavy bumper' });
  for (const sx of [-1, 1]) {
    k.box([sx * (W / 2 - 0.24), yFloor + 0.26, -3.50], [0.18, 0.28, 0.04], tailMat, { lod: 1, skip: ['+z'] });
  }
  if (k.lod === 0) {
    // Spare tire mounted on rear bunker roof + door locking bar
    k.limb([0, yFloor + 1.76, -2.55], [0, yFloor + 1.98, -2.55], 0.46, burnt ? 'soot' : 'tire', { lod: 0, seg: 10 });
    k.box([0, yFloor + 0.82, -3.51], [0.95, 0.06, 0.05], steelMat, { lod: 0, skip: ['+z'] });
  }

  // 4. Front Heavy Hydraulic V-Plow (`plow` `hinge` joint, -12..24 deg)
  const plowPivotY = 0.62 + dropY;
  const plowPivotZ = 2.60;
  const plowRest = burnt ? -8 : wrecked ? -6 : 0;
  // Static chassis hydraulic anchor brackets (outside joint so they stay bolted to the bumper!)
  for (const sx of [-1, 1]) {
    k.box([sx * 0.46, plowPivotY + 0.26, 2.58], [0.16, 0.22, 0.18], darkMat, { lod: 1 });
  }
  k.joint('plow', { pivot: [0, plowPivotY, plowPivotZ], axis: [-1, 0, 0], kind: 'hinge', min: -12, max: 24, rest: plowRest }, () => {
    const yPlowBot = 0.14;
    const yPlowTop = 1.24;
    const zProw = 3.92;
    const zWing = 2.98;
    const xWing = W / 2 + 0.04;
    const wingMat = burnt ? 'soot' : 'gun_metal';

    for (const sx of [-1, 1]) {
      // Main V-plow moldboard wing (contrasting gun_metal steel, LOD2!)
      k.poly([
        [0, zProw],
        [sx * xWing, zWing],
        [sx * xWing, zWing - 0.14],
        [0, zProw - 0.16],
      ], yPlowBot, yPlowTop - yPlowBot, wingMat, { lod: 2, name: 'v-plow wing' });
      // Upper forward-curved deflector lip
      k.poly([
        [0, zProw + 0.10],
        [sx * xWing, zWing + 0.10],
        [sx * xWing, zWing - 0.08],
        [0, zProw - 0.08],
      ], yPlowTop - 0.14, 0.16, darkMat, { lod: 1 });
      // Steel push-frame A-arms back to chassis pivot (LOD2)
      k.limb([sx * 0.56, plowPivotY, plowPivotZ], [sx * 0.84, yPlowBot + 0.34, zWing + 0.12], 0.065, darkMat, { lod: 2, seg: 6 });
      // Hydraulic lift arms anchored near plow pivot so they never dip behind bumper when raised (LOD1)
      k.limb([sx * 0.46, plowPivotY + 0.26, plowPivotZ + 0.04], [sx * 0.46, yPlowTop - 0.28, zProw - 0.28], 0.048, steelMat, { lod: 1, seg: 6 });
      // Lower hardened cutting blade edge
      k.poly([
        [0, zProw + 0.04],
        [sx * xWing, zWing + 0.04],
        [sx * xWing, zWing - 0.06],
        [0, zProw - 0.06],
      ], yPlowBot - 0.02, 0.14, burnt ? 'soot' : dirty ? 'soil' : 'blade', { lod: 1 });
      if (k.lod === 0) {
        // Welded steel ram spikes along top of V-plow
        for (const t of [0.22, 0.52, 0.82]) {
          const sxp = sx * xWing * t;
          const szp = zProw + (zWing - zProw) * t;
          k.limb([sxp, yPlowTop, szp - 0.02], [sxp, yPlowTop + 0.24, szp + 0.12], 0.032, burnt ? 'soot' : 'blade', { rEnd: 0.012, lod: 0, seg: 5 });
        }
      }
    }
    k.box([0, yPlowBot, zProw - 0.06], [0.16, yPlowTop - yPlowBot + 0.04, 0.24], darkMat, { lod: 2 });
  });

  // 5. Six heavy 6x6 off-road wheels
  const xWheel = W / 2 - tireW / 2 - 0.02;
  for (let i = 0; i < zAxles.length; i++) {
    drawWheel(k, c, -xWheel, zAxles[i], rWheel, tireW, { isFlat: wrecked && i === 0, lodLevel: 2 });
    drawWheel(k, c, xWheel, zAxles[i], rWheel, tireW, { lodLevel: 2 });
  }

  // 6. Headlights, staggered mud/rust state dress, anchors
  drawHeadlightPair(k, c, { xOff: 0.96, yPos: yFloor + 0.34, zPos: 2.66, w: 0.24, h: 0.14 });
  if (dirty) {
    drawGroundMud(k, [
      [[0, yFloor + 0.04, -1.15], [W - 0.04, 0.18, 1.15], 2],
      [[0, yFloor + 0.04, -2.65], [W - 0.04, 0.20, 0.95], -3],
      [[0, yFloor + 0.02, 0.55], [W - 0.08, 0.16, 0.95], 2],
    ]);
  }
  if (wrecked) {
    drawDamageMarks(k, [
      [[-W / 2 + 0.04, yFloor + 0.45, -1.65], [0.10, 0.48, 1.05], 'soot', 4],
      [[0.32, yRoof - 0.02, 0.45], [0.75, 0.03, 0.62], 'metal_dark', -5],
    ]);
  }
  if (burnt) {
    drawDamageMarks(k, [
      [[0.25, yRoof - 0.02, 0.42], [0.78, 0.03, 0.64], 'metal_dark', -4],
      [[-W / 2 + 0.04, yFloor + 0.40, -1.55], [0.08, 0.42, 0.95], 'rust', 3],
    ]);
  }

  k.point('seat_driver', [-0.62, yFloor + 0.38, 0.52], [0, 0, 1]);
  k.point('enter_back', [0, 0, -4.15], [0, 0, 1]);
}
