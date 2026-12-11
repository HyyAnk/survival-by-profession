// Weapon family (kit v2, docs/item-models.md): bat / club family.
// Frame: held item — origin = grip_r at [0, 0, 0], shaft along +Z, striking face / +Y up.
export const meta = {
  id: 'bat',
  kit: 2,
  group: 'weapon',
  title: 'Bat / club family',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['baseball_wood', 'baseball_alu', 'cricket', 'golf'] },
    state: { list: ['new', 'worn', 'broken'] },
  },
  defaults: { variant: 'baseball_wood', state: 'new', seed: 1 },
  anchors: ['grip_r', 'grip_l', 'strike', 'tip'],
  samples: [
    { name: 'baseball wood (new)', variant: 'baseball_wood', state: 'new', seed: 1 },
    { name: 'baseball alu (worn)', variant: 'baseball_alu', state: 'worn', seed: 2 },
    { name: 'cricket bat (new)', variant: 'cricket', state: 'new', seed: 3 },
    { name: 'golf club (new)', variant: 'golf', state: 'new', seed: 4 },
    { name: 'baseball wood (broken)', variant: 'baseball_wood', state: 'broken', seed: 5 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';
  const broken = p.state === 'broken';

  // Seeded choices outside any LOD branch so all LODs share identical picks.
  const baseWood = k.pick(['wood_light', 'wood_stock'], 'wood tone');
  const woodBody = worn ? 'wood_stock' : baseWood;
  const woodWrap = k.pick(['rubber', 'leather', 'canvas'], 'wood grip wrap');
  const hasWoodTape = k.chance(0.75, 'wood grip tape');
  const woodBand = worn ? 'soot' : k.pick(['gun_black', 'plastic_red', 'plastic_blue', 'olive'], 'wood band');

  const baseAlu = k.pick(['chrome', 'metal', 'gun_metal'], 'alu alloy');
  const aluBody = worn ? 'metal_dark' : baseAlu;
  const aluAccent = worn ? 'metal_dark' : k.pick(['plastic_blue', 'plastic_red', 'plastic_orange', 'plastic_yellow'], 'alu accent');
  const aluGrip = k.pick(['rubber', 'gun_black', 'plastic_black'], 'alu grip');

  const baseWillow = k.pick(['wood_light', 'tan'], 'cricket willow');
  const cricketWillow = worn ? 'wood_stock' : baseWillow;
  const cricketGrip = k.pick(['rubber', 'plastic_blue', 'plastic_green', 'plastic_red', 'plastic_yellow'], 'cricket grip');
  const cricketBand = worn ? 'metal_dark' : k.pick(['plastic_red', 'plastic_blue', 'plastic_green', 'gun_black'], 'cricket band');

  const baseGolfHead = k.pick(['gun_black', 'gun_metal', 'metal_dark'], 'golf head');
  const golfHead = worn ? 'metal_dark' : baseGolfHead;
  const golfShaft = worn ? 'metal_dark' : k.pick(['chrome', 'metal', 'gun_metal'], 'golf shaft');
  const golfGrip = k.pick(['rubber', 'gun_black', 'plastic_black'], 'golf grip');
  const golfAccent = worn ? 'metal' : k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow', 'plastic_orange'], 'golf accent');

  const ctx = {
    seg,
    worn,
    broken,
    woodBody,
    woodWrap,
    hasWoodTape,
    woodBand,
    aluBody,
    aluAccent,
    aluGrip,
    cricketWillow,
    cricketGrip,
    cricketBand,
    golfHead,
    golfShaft,
    golfGrip,
    golfAccent,
  };

  ({ baseball_wood, baseball_alu, cricket, golf })[p.variant]?.(k, p, ctx);
}

// Helper: short jagged splinters / torn shards around a snapped break face.
function drawSplinters(k, origin, dirSign, spreadR, lenBase, mat, name, seg) {
  if (k.lod > 1) return;
  const angles = [0.25, 1.85, 3.45, 5.05];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const ox = Math.cos(a) * spreadR * 0.55;
    const oy = Math.sin(a) * spreadR * 0.55;
    const tx = Math.cos(a + 0.18) * spreadR * 1.1;
    const ty = Math.sin(a + 0.18) * spreadR * 1.1;
    const len = lenBase * (0.75 + (i % 2) * 0.40);
    k.limb(
      [origin[0] + ox, origin[1] + oy, origin[2]],
      [origin[0] + tx, origin[1] + ty, origin[2] + dirSign * len],
      0.0046,
      mat,
      { lod: i < 2 ? 1 : 0, seg: Math.min(seg, 6), rEnd: 0.0022, name },
    );
  }
}

// Helper: ribbed grip tape rings at LOD0.
function drawGripRibs(k, z0, z1, step, r, mat, name) {
  if (k.lod !== 0) return;
  for (let z = z0; z <= z1; z += step) {
    k.limb([0, 0, z], [0, 0, z + step * 0.45], r, mat, { lod: 0, seg: 10, name });
  }
}

// -----------------------------------------------------------------------------
// 1. BASEBALL WOOD: [0.07, 0.07, 0.84] — turned ash bat with knob & cupped end
// -----------------------------------------------------------------------------
function baseball_wood(k, p, ctx) {
  const { seg, worn, broken, woodBody, woodWrap, hasWoodTape, woodBand } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.16], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, 0.28], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.30], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.30], [0, 0, 1], { up: [-1, 0, 0] });

  if (!broken) {
    k.point('strike', [0, 0.0345, 0.59], [0, 1, 0]);
    k.point('tip', [0, 0, 0.75], [0, 0, 1]);

    // Primary silhouette (lod: 2): knob -> handle -> taper -> barrel -> tip (-0.09 to +0.75 = 0.84 m)
    k.limb([0, 0, -0.090], [0, 0, -0.068], 0.025, woodBody, { lod: 2, seg, rEnd: 0.0155, caps: true });
    k.limb([0, 0, -0.068], [0, 0, 0.180], 0.0145, woodBody, { lod: 2, seg, rEnd: 0.015, caps: false });
    k.limb([0, 0, 0.180], [0, 0, 0.420], 0.015, woodBody, { lod: 2, seg, rEnd: 0.0335, caps: false });
    k.limb([0, 0, 0.420], [0, 0, 0.732], 0.0335, woodBody, { lod: 2, seg, rEnd: 0.0345, caps: false });
    k.limb([0, 0, 0.732], [0, 0, 0.750], 0.0345, woodBody, { lod: 2, seg, rEnd: 0.026, caps: true });

    // Mid detail (lod: 1): grip tape, pine-tar zone, solid brand band, cupped tip plug
    if (hasWoodTape) {
      k.limb([0, 0, -0.055], [0, 0, 0.175], 0.0156, woodWrap, { lod: 1, seg, rEnd: 0.0158 });
    }
    k.limb([0, 0, 0.185], [0, 0, 0.285], 0.016, 'soot', { lod: 1, seg, rEnd: 0.023 });
    k.limb([0, 0, 0.345], [0, 0, 0.395], 0.0282, woodBand, { lod: 1, seg, rEnd: 0.0322 });
    k.limb([0, 0, 0.742], [0, 0, 0.751], 0.020, 'wood_stock', { lod: 1, seg });

    // Close-up detail (lod: 0): knob dome, grip tape ribs, cupped barrel lip, localized scuff patches
    if (k.lod === 0) {
      k.ball([0, 0, -0.087], 0.0235, woodBody, { lod: 0, squash: [1, 1, 0.38] });
      if (hasWoodTape) {
        drawGripRibs(k, -0.045, 0.160, 0.022, 0.0164, woodWrap);
        k.limb([0, 0, 0.174], [0, 0, 0.182], 0.0166, woodBand, { lod: 0, seg: 10 });
      }
      k.limb([0, 0, 0.746], [0, 0, 0.752], 0.014, 'soot', { lod: 0, seg: 10 });
      if (worn) {
        k.ball([0.008, 0.032, 0.54], 0.012, 'wood_light', { lod: 0, squash: [0.9, 0.35, 2.4] });
        k.ball([-0.014, 0.029, 0.62], 0.013, 'soot', { lod: 0, squash: [0.85, 0.35, 2.2] });
        k.ball([0.018, -0.026, 0.67], 0.011, 'trunk_dk', { lod: 0, squash: [0.85, 0.35, 2.0] });
        k.ball([0.012, 0.028, 0.735], 0.009, 'wood_light', { lod: 0, squash: [1.0, 0.4, 1.2] });
      }
    }
    return;
  }

  // BROKEN: cleanly snapped at handle neck into 'handle' and tilted 'barrel' pieces
  k.point('strike', [0.026, 0.068, 0.59], [0, 1, 0]);
  k.point('tip', [0.036, 0.056, 0.75], [0, 0, 1]);

  // Piece 1: handle (name: 'handle') — knob + grip + jagged wood fracture (lod: 2 = 32 tris)
  k.limb([0, 0, -0.090], [0, 0, -0.068], 0.025, woodBody, { lod: 2, seg, rEnd: 0.0155, caps: true, name: 'handle' });
  k.limb([0, 0, -0.068], [0, 0, 0.200], 0.0145, woodBody, { lod: 2, seg, rEnd: 0.0155, caps: false, name: 'handle' });
  k.limb([0, 0, 0.200], [0.005, -0.004, 0.238], 0.0155, 'wood_light', { lod: 2, seg, rEnd: 0.008, caps: true, name: 'handle' });

  if (hasWoodTape) {
    k.limb([0, 0, -0.055], [0, 0, 0.175], 0.0156, woodWrap, { lod: 1, seg, rEnd: 0.0158, name: 'handle' });
  }
  drawSplinters(k, [0.001, 0, 0.205], 1, 0.012, 0.050, 'wood_light', 'handle', seg);
  if (k.lod === 0) {
    k.ball([0, 0, -0.087], 0.0235, woodBody, { lod: 0, squash: [1, 1, 0.38], name: 'handle' });
    if (hasWoodTape) drawGripRibs(k, -0.045, 0.160, 0.022, 0.0164, woodWrap, 'handle');
  }

  // Piece 2: barrel (name: 'barrel') — clearly separated and angled upward/sideways (lod: 2 = 40 tris)
  const b0 = [0.012, 0.020, 0.278];
  const b1 = [0.016, 0.026, 0.318];
  const b2 = [0.021, 0.035, 0.435];
  const b3 = [0.035, 0.054, 0.735];
  const b4 = [0.036, 0.056, 0.752];
  k.limb(b0, b1, 0.010, 'wood_light', { lod: 2, seg, rEnd: 0.021, caps: true, name: 'barrel' });
  k.limb(b1, b2, 0.021, woodBody, { lod: 2, seg, rEnd: 0.0335, caps: false, name: 'barrel' });
  k.limb(b2, b3, 0.0335, woodBody, { lod: 2, seg, rEnd: 0.0345, caps: false, name: 'barrel' });
  k.limb(b3, b4, 0.0345, woodBody, { lod: 2, seg, rEnd: 0.026, caps: true, name: 'barrel' });

  k.limb([0.018, 0.030, 0.360], [0.020, 0.033, 0.410], 0.027, woodBand, { lod: 1, seg, rEnd: 0.0315, name: 'barrel' });
  k.limb([0.0355, 0.055, 0.744], b4, 0.020, 'wood_stock', { lod: 1, seg, name: 'barrel' });
  drawSplinters(k, b1, -1, 0.015, 0.055, 'wood_light', 'barrel', seg);
  if (k.lod === 0) {
    k.ball([0.027, 0.070, 0.56], 0.012, 'soot', { lod: 0, squash: [0.9, 0.35, 2.2], name: 'barrel' });
  }
}

// -----------------------------------------------------------------------------
// 2. BASEBALL ALU: [0.066, 0.066, 0.82] — sleek metallic alloy bat + end plug
// -----------------------------------------------------------------------------
function baseball_alu(k, p, ctx) {
  const { seg, worn, broken, aluBody, aluAccent, aluGrip } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.155], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, 0.28], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.30], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.30], [0, 0, 1], { up: [-1, 0, 0] });

  if (!broken) {
    k.point('strike', [0, 0.033, 0.56], [0, 1, 0]);
    k.point('tip', [0, 0, 0.735], [0, 0, 1]);

    // Primary silhouette (lod: 2): alloy knob -> grip -> taper -> alloy barrel -> composite end cap (0.82 m)
    k.limb([0, 0, -0.085], [0, 0, -0.066], 0.0235, aluBody, { lod: 2, seg, rEnd: 0.0145, caps: true });
    k.limb([0, 0, -0.066], [0, 0, 0.195], 0.0148, aluGrip, { lod: 2, seg, rEnd: 0.0145, caps: false });
    k.limb([0, 0, 0.195], [0, 0, 0.400], 0.0135, aluBody, { lod: 2, seg, rEnd: 0.0325, caps: false });
    k.limb([0, 0, 0.400], [0, 0, 0.715], 0.0325, aluBody, { lod: 2, seg, rEnd: 0.033, caps: false });
    k.limb([0, 0, 0.715], [0, 0, 0.735], 0.033, 'plastic_black', { lod: 2, seg, rEnd: 0.025, caps: true });

    // Solid anodized colour band & rubber choke collar (lod: 1)
    k.limb([0, 0, 0.395], [0, 0, 0.485], 0.0334, aluAccent, { lod: 1, seg });
    k.limb([0, 0, 0.188], [0, 0, 0.205], 0.0168, 'rubber', { lod: 1, seg });

    if (k.lod === 0) {
      k.ball([0, 0, -0.083], 0.018, aluAccent, { lod: 0, squash: [1, 1, 0.35] });
      k.ball([0, 0, 0.731], 0.025, 'plastic_black', { lod: 0, squash: [1, 1, 0.35] });
      drawGripRibs(k, -0.050, 0.172, 0.020, 0.0156, aluGrip);
      k.limb([0, 0, 0.388], [0, 0, 0.396], 0.0336, 'plastic_black', { lod: 0, seg: 12 });
      k.limb([0, 0, 0.484], [0, 0, 0.492], 0.0336, 'plastic_black', { lod: 0, seg: 12 });
      if (worn) {
        k.ball([0.010, 0.030, 0.56], 0.012, 'chrome', { lod: 0, squash: [0.9, 0.35, 2.5] });
        k.ball([-0.014, 0.028, 0.45], 0.011, 'soot', { lod: 0, squash: [0.9, 0.35, 2.0] });
        k.ball([0.012, -0.028, 0.64], 0.011, 'chrome', { lod: 0, squash: [0.85, 0.35, 2.0] });
      }
    }
    return;
  }

  // BROKEN: kinked/snapped alloy tube into 'handle' and 'barrel'
  k.point('strike', [0.025, 0.064, 0.56], [0, 1, 0]);
  k.point('tip', [0.035, 0.052, 0.735], [0, 0, 1]);

  k.limb([0, 0, -0.085], [0, 0, -0.066], 0.0235, aluBody, { lod: 2, seg, rEnd: 0.0145, caps: true, name: 'handle' });
  k.limb([0, 0, -0.066], [0, 0, 0.195], 0.0148, aluGrip, { lod: 2, seg, rEnd: 0.0145, caps: false, name: 'handle' });
  k.limb([0, 0, 0.195], [0.004, -0.004, 0.245], 0.0145, aluBody, { lod: 2, seg, rEnd: 0.009, caps: true, name: 'handle' });

  k.limb([0, 0, 0.188], [0, 0, 0.205], 0.0168, 'rubber', { lod: 1, seg, name: 'handle' });
  drawSplinters(k, [0.001, 0, 0.222], 1, 0.011, 0.042, 'chrome', 'handle', seg);
  if (k.lod === 0) {
    k.ball([0, 0, -0.083], 0.018, aluAccent, { lod: 0, squash: [1, 1, 0.35], name: 'handle' });
    drawGripRibs(k, -0.050, 0.172, 0.020, 0.0156, aluGrip, 'handle');
  }

  const b0 = [0.012, 0.020, 0.285];
  const b1 = [0.016, 0.026, 0.318];
  const b2 = [0.020, 0.033, 0.425];
  const b3 = [0.034, 0.050, 0.715];
  const b4 = [0.035, 0.052, 0.735];
  k.limb(b0, b1, 0.010, 'metal_dark', { lod: 2, seg, rEnd: 0.021, caps: true, name: 'barrel' });
  k.limb(b1, b2, 0.021, aluBody, { lod: 2, seg, rEnd: 0.0325, caps: false, name: 'barrel' });
  k.limb(b2, b3, 0.0325, aluBody, { lod: 2, seg, rEnd: 0.033, caps: false, name: 'barrel' });
  k.limb(b3, b4, 0.033, 'plastic_black', { lod: 2, seg, rEnd: 0.025, caps: true, name: 'barrel' });

  k.limb([0.020, 0.033, 0.415], [0.024, 0.038, 0.500], 0.0334, aluAccent, { lod: 1, seg, name: 'barrel' });
  drawSplinters(k, b1, -1, 0.014, 0.045, 'chrome', 'barrel', seg);
  if (k.lod === 0) {
    k.ball(b4, 0.024, 'plastic_black', { lod: 0, squash: [1, 1, 0.35], name: 'barrel' });
  }
}

// -----------------------------------------------------------------------------
// 3. CRICKET: [0.11, 0.07, 0.86] — cane handle, flat willow face + pitched spine
// -----------------------------------------------------------------------------
function cricket(k, p, ctx) {
  const { seg, worn, broken, cricketWillow, cricketGrip, cricketBand } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.145], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, 0.28], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.30], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.30], [0, 0, 1], { up: [-1, 0, 0] });

  const drawCricketBlade = (zOff, yOff, xOff, bladeName) => {
    const o = bladeName ? { name: bladeName } : {};
    // Flat willow plank (y = -0.006 to +0.020, width = 0.108 m, length z = 0.225..0.770)
    const plankPts = [
      [xOff - 0.019, zOff + 0.225],
      [xOff + 0.019, zOff + 0.225],
      [xOff + 0.054, zOff + 0.305],
      [xOff + 0.054, zOff + 0.742],
      [xOff + 0.038, zOff + 0.770],
      [xOff - 0.038, zOff + 0.770],
      [xOff - 0.054, zOff + 0.742],
      [xOff - 0.054, zOff + 0.305],
    ];
    k.poly(plankPts, yOff - 0.006, 0.026, cricketWillow, { lod: 2, ...o });

    // Iconic pitched triangular spine on back (-Y side) via ZY side profile (rotY: -90 => px -> +Z, py -> +Y)
    const zC = zOff + 0.50;
    const spineZY = [
      [0.24 - zC, 0.0],
      [0.755 - zC, 0.0],
      [0.735 - zC, -0.018],
      [0.56 - zC, -0.042],
      [0.32 - zC, -0.026],
    ];
    k.profile([xOff, yOff - 0.006, zC], spineZY, 0.038, cricketWillow, { lod: 2, rotY: -90, ...o });

    // Sloped cheek ribs flanking the spine at LOD1 so the back pitches smoothly out to the edges
    if (k.lod <= 1) {
      const cheekZY = [
        [0.29 - zC, 0.0],
        [0.745 - zC, 0.0],
        [0.730 - zC, -0.011],
        [0.55 - zC, -0.025],
        [0.32 - zC, -0.014],
      ];
      k.profile([xOff - 0.026, yOff - 0.006, zC], cheekZY, 0.024, cricketWillow, { lod: 1, rotY: -90, ...o });
      k.profile([xOff + 0.026, yOff - 0.006, zC], cheekZY, 0.024, cricketWillow, { lod: 1, rotY: -90, ...o });

      // Rubber toe guard at the tip (z = 0.755..0.773)
      k.poly([
        [xOff - 0.045, zOff + 0.755],
        [xOff + 0.045, zOff + 0.755],
        [xOff + 0.038, zOff + 0.773],
        [xOff - 0.038, zOff + 0.773],
      ], yOff - 0.008, 0.030, 'rubber', { lod: 1, ...o });

      // Twine binding collar at the splice neck + solid-colour spine stripe on the back (-Y)
      k.limb([xOff, yOff + 0.004, zOff + 0.214], [xOff, yOff + 0.004, zOff + 0.242], 0.0195, cricketBand, { lod: 1, seg: 10, ...o });
      k.box([xOff, yOff - 0.049, zOff + 0.55], [0.022, 0.005, 0.22], cricketBand, { lod: 1, solid: false, ...o });
    }

    if (k.lod === 0) {
      // Splice chevron rib along shoulder joint & raised edge guard strips on +/-X sides
      k.limb([xOff - 0.016, yOff + 0.018, zOff + 0.232], [xOff, yOff + 0.018, zOff + 0.295], 0.0038, 'trunk_dk', { lod: 0, seg: 6, ...o });
      k.limb([xOff + 0.016, yOff + 0.018, zOff + 0.232], [xOff, yOff + 0.018, zOff + 0.295], 0.0038, 'trunk_dk', { lod: 0, seg: 6, ...o });
      k.box([xOff - 0.055, yOff - 0.004, zOff + 0.52], [0.003, 0.022, 0.40], cricketBand, { lod: 0, solid: false, ...o });
      k.box([xOff + 0.055, yOff - 0.004, zOff + 0.52], [0.003, 0.022, 0.40], cricketBand, { lod: 0, solid: false, ...o });
      if (worn) {
        k.ball([xOff - 0.012, yOff + 0.016, zOff + 0.56], 0.012, 'soot', { lod: 0, squash: [1.3, 0.45, 1.4], ...o });
        k.ball([xOff + 0.018, yOff + 0.016, zOff + 0.63], 0.010, 'plastic_red', { lod: 0, squash: [1.1, 0.45, 1.1], ...o });
      }
    }
  };

  if (!broken) {
    k.point('strike', [0, 0.020, 0.56], [0, 1, 0]);
    k.point('tip', [0, 0.005, 0.77], [0, 0, 1]);

    // Cane handle (-0.09 to +0.235)
    k.limb([0, 0.004, -0.090], [0, 0.004, 0.235], 0.0165, cricketGrip, { lod: 2, seg, caps: true });
    if (k.lod === 0) {
      k.ball([0, 0.004, -0.088], 0.0175, 'rubber', { lod: 0, squash: [1, 1, 0.45] });
      for (let z = -0.070; z <= 0.195; z += 0.022) {
        k.limb([0, 0.004, z], [0, 0.004, z + 0.010], 0.0174, cricketGrip, { lod: 0, seg: 10 });
      }
    }
    drawCricketBlade(0, 0, 0, null);
    return;
  }

  // BROKEN: snapped at the splice neck into 'handle' and 'barrel'
  k.point('strike', [0.020, 0.048, 0.59], [0, 1, 0]);
  k.point('tip', [0.020, 0.033, 0.81], [0, 0, 1]);

  k.limb([0, 0.004, -0.090], [0, 0.004, 0.200], 0.0165, cricketGrip, { lod: 2, seg, caps: false, name: 'handle' });
  k.limb([0, 0.004, 0.200], [0.004, -0.002, 0.238], 0.0165, 'wood_light', { lod: 2, seg, rEnd: 0.007, caps: true, name: 'handle' });
  drawSplinters(k, [0.001, 0.003, 0.205], 1, 0.013, 0.046, 'wood_light', 'handle', seg);
  if (k.lod === 0) {
    k.ball([0, 0.004, -0.088], 0.0175, 'rubber', { lod: 0, squash: [1, 1, 0.45], name: 'handle' });
    for (let z = -0.070; z <= 0.180; z += 0.022) {
      k.limb([0, 0.004, z], [0, 0.004, z + 0.010], 0.0174, cricketGrip, { lod: 0, seg: 10, name: 'handle' });
    }
  }

  // Snapped willow blade shifted forward & slightly up/sideways
  drawCricketBlade(0.040, 0.028, 0.020, 'barrel');
  drawSplinters(k, [0.020, 0.032, 0.268], -1, 0.015, 0.048, 'wood_light', 'barrel', seg);
}

// -----------------------------------------------------------------------------
// 4. GOLF: [0.10, 0.06, 1.00] — tapered shaft, rubber grip, metalwood driver head
// -----------------------------------------------------------------------------
function golf(k, p, ctx) {
  const { seg, worn, broken, golfHead, golfShaft, golfGrip, golfAccent } = ctx;
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_l', [0, 0, 0.16], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_carry', [0, 0, 0.34], [0, 0, 1], [1, 0, 0]);
  k.point('mount_back', [0, 0, 0.36], [0, 0, 1], { up: [1, 0, 0] });
  k.point('mount_chest', [0, 0, 0.36], [0, 0, 1], { up: [-1, 0, 0] });

  const drawClubHead = (hx, hy, hz, headName) => {
    const o = headName ? { name: headName } : {};
    // Hosel neck curving cleanly from shaft tip into heel of head
    k.limb([hx - 0.038, hy, hz - 0.024], [hx - 0.034, hy + 0.002, hz - 0.002], 0.0072, 'plastic_black', { lod: 2, seg, rEnd: 0.0092, caps: false, ...o });
    // Sculpted teardrop metalwood driver body (lod: 2, smooth ball detail: 0/1)
    k.ball([hx, hy - 0.002, hz], 0.038, golfHead, { lod: 2, detail: k.lod === 0 ? 1 : 0, squash: [1.24, 0.72, 1.06], ...o });
    // Contoured D-shaped striking face insert tucked cleanly inside the driver perimeter (+Y face)
    const facePts = [
      [hx - 0.024, hz - 0.014],
      [hx + 0.026, hz - 0.016],
      [hx + 0.030, hz + 0.010],
      [hx - 0.022, hz + 0.010],
    ];
    k.poly(facePts, hy + 0.019, 0.0075, worn ? 'metal' : 'blade', { lod: 2, ...o });

    if (k.lod <= 1) {
      // Hosel accent ferrule ring + brass sole weight port
      k.limb([hx - 0.038, hy, hz - 0.027], [hx - 0.037, hy + 0.0005, hz - 0.019], 0.0084, golfAccent, { lod: 1, seg, ...o });
      k.ball([hx + 0.006, hy - 0.027, hz + 0.010], 0.011, 'brass', { lod: 1, squash: [1, 0.35, 1], ...o });
    }
    if (k.lod === 0) {
      // Horizontal face score-line grooves on +Y striking face
      for (const gz of [-0.010, -0.001, 0.008]) {
        k.box([hx + 0.002, hy + 0.0265, hz + gz], [0.044, 0.0025, 0.0025], 'gun_metal', { lod: 0, solid: false, ...o });
      }
      // Subtle alignment chevron dot on the crown (+Z shoulder)
      k.ball([hx + 0.004, hy + 0.014, hz + 0.032], 0.004, golfAccent, { lod: 0, squash: [1.1, 0.5, 0.8], ...o });
      if (worn) {
        k.ball([hx + 0.004, hy + 0.025, hz], 0.011, 'soot', { lod: 0, squash: [1.2, 0.3, 0.9], ...o });
      }
    }
  };

  if (!broken) {
    k.point('strike', [0.040, 0.027, 0.858], [0, 1, 0]);
    k.point('tip', [0.038, 0.0, 0.900], [0, 0, 1]);

    // Tapered rubber grip (-0.10 to +0.185) + slender shaft (0.185 to 0.836)
    k.limb([0, 0, -0.100], [0, 0, 0.185], 0.0135, golfGrip, { lod: 2, seg, rEnd: 0.0105, caps: true });
    k.limb([0, 0, 0.185], [0, 0, 0.838], 0.0075, golfShaft, { lod: 2, seg, rEnd: 0.0055, caps: false });

    drawClubHead(0.038, 0.0, 0.860, null);

    if (k.lod === 0) {
      k.ball([0, 0, -0.098], 0.0135, golfAccent, { lod: 0, squash: [1, 1, 0.38] });
      drawGripRibs(k, -0.080, 0.165, 0.024, 0.0132, golfGrip);
    }
    return;
  }

  // BROKEN: snapped mid-shaft into 'handle' and tilted 'barrel'
  k.point('strike', [0.068, 0.060, 0.858], [0, 1, 0]);
  k.point('tip', [0.066, 0.034, 0.900], [0, 0, 1]);

  k.limb([0, 0, -0.100], [0, 0, 0.185], 0.0135, golfGrip, { lod: 2, seg, rEnd: 0.0105, caps: true, name: 'handle' });
  k.limb([0, 0, 0.185], [0.004, -0.004, 0.455], 0.0075, golfShaft, { lod: 2, seg, rEnd: 0.0058, caps: true, name: 'handle' });
  drawSplinters(k, [0.003, -0.003, 0.448], 1, 0.0055, 0.028, 'metal', 'handle', seg);
  if (k.lod === 0) {
    k.ball([0, 0, -0.098], 0.0135, golfAccent, { lod: 0, squash: [1, 1, 0.38], name: 'handle' });
    drawGripRibs(k, -0.080, 0.165, 0.024, 0.0132, golfGrip, 'handle');
  }

  // Snapped lower shaft + club head ('barrel')
  k.limb([0.014, 0.020, 0.500], [0.028, 0.034, 0.838], 0.0062, golfShaft, { lod: 2, seg, rEnd: 0.0055, caps: true, name: 'barrel' });
  drawSplinters(k, [0.014, 0.020, 0.504], -1, 0.0055, 0.028, 'metal', 'barrel', seg);
  drawClubHead(0.066, 0.034, 0.860, 'barrel');
}
