// Ground item (kit v2, docs/item-models.md): boxes and crates for supply storage, carrying, and stacking.
// Frame: ground item — origin = centre of footprint on the ground (y = 0), front faces +Z, +X = right seen from front.
// Anchors: lift_l / lift_r on the -X / +X carry points, top at the stacking surface centre.
export const meta = {
  id: 'crate',
  kit: 2,
  group: 'item',
  title: 'Boxes and crates',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['wood', 'plastic_crate', 'cardboard', 'water_pack', 'military'] },
    state: { list: ['closed', 'open', 'empty', 'broken'] },
  },
  defaults: { variant: 'wood', state: 'closed', seed: 1 },
  anchors: ['lift_l', 'lift_r', 'top'],
  samples: [
    { name: 'wood, closed', variant: 'wood', state: 'closed', seed: 1 },
    { name: 'plastic crate', variant: 'plastic_crate', state: 'closed', seed: 2 },
    { name: 'cardboard', variant: 'cardboard', state: 'closed', seed: 3 },
    { name: 'water pack', variant: 'water_pack', state: 'closed', seed: 4 },
    { name: 'military', variant: 'military', state: 'closed', seed: 5 },
  ],
};

export function build(k, p) {
  const seg = [10, 6, 4][k.lod];
  const st = p.state || 'closed';
  const ctx = {
    seg,
    st,
    isOpen: st === 'open',
    isEmpty: st === 'empty',
    isBroken: st === 'broken',
    hasContents: st === 'closed' || st === 'open',
  };
  ({
    wood: buildWood,
    plastic_crate: buildPlastic,
    cardboard: buildCardboard,
    water_pack: buildWaterPack,
    military: buildMilitary,
  })[p.variant]?.(k, p, ctx);
}

// Shared hollow 5-piece shell (floor + 4 walls, 34 tris at lod 2, zero coplanar faces)
function hollowShell(k, w, h, d, wallT, floorT, mat, { lod = 2, floorMat = mat, skipFront = false } = {}) {
  const iw = w - 2 * wallT, id = d - 2 * wallT;
  k.box([0, 0, 0], [iw, floorT, id], floorMat, { lod, skip: ['-y', '+x', '-x', '+z', '-z'] });
  k.box([-(w - wallT) / 2, 0, 0], [wallT, h, d], mat, { lod, skip: ['-y'] });
  k.box([(w - wallT) / 2, 0, 0], [wallT, h, d], mat, { lod, skip: ['-y'] });
  k.box([0, 0, -(d - wallT) / 2], [iw, h, wallT], mat, { lod, skip: ['-y', '+x', '-x'] });
  if (!skipFront) k.box([0, 0, (d - wallT) / 2], [iw, h, wallT], mat, { lod, skip: ['-y', '+x', '-x'] });
}

// Standard crate carry + stack anchors (identical across all LODs)
function emitAnchors(k, w, h, liftY) {
  k.point('lift_l', [-w / 2, liftY, 0], [1, 0, 0]);
  k.point('lift_r', [w / 2, liftY, 0], [-1, 0, 0]);
  k.point('top', [0, h, 0], [0, 1, 0]);
}

// Packed interior cargo blocks (clear of walls & lid so no z-fighting)
function packCargo(k, iw, floorH, hMax, id, slots) {
  const gap = 0.014, cols = 2, cw = (iw - gap * (cols + 1)) / cols, cd = id - gap * 2;
  const ch = Math.max(0.06, hMax - floorH - 0.025);
  for (let i = 0; i < cols; i++) {
    const cx = -(iw / 2) + gap + cw / 2 + i * (cw + gap);
    const mat = slots[i % slots.length];
    k.box([cx, floorH, 0], [cw, ch * (i === 0 ? 0.92 : 0.78), cd * (i === 0 ? 0.95 : 0.85)], mat, { lod: 1 });
  }
}

// -----------------------------------------------------------------------------
// 1. WOOD — slatted timber supply crate [0.60, 0.40, 0.40]
// -----------------------------------------------------------------------------
function buildWood(k, p, { st, isOpen, isEmpty, isBroken, hasContents }) {
  const w = 0.60, h = 0.40, d = 0.40;
  const wallT = 0.016, floorT = 0.018, hBody = 0.362, inset = 0.012;
  const mw = w - inset * 2, md = d - inset * 2;

  const plankMat = isBroken ? 'wood_stock' : k.pick(['wood', 'wood_light'], 'wood tone');
  const frameMat = isBroken ? 'soot' : 'wood_stock';
  const strapMat = isBroken ? 'rust' : 'metal_dark';
  const cargoA = k.pick(['canvas', 'tan', 'olive'], 'cargo a');
  const cargoB = k.pick(['plastic_green', 'cardboard', 'metal'], 'cargo b');

  emitAnchors(k, w, h, 0.24);

  // Main inner hollow shell at LOD2 (recessed 12 mm inside outer planks -> MIN_SEP >= 0.012 m)
  hollowShell(k, mw, hBody, md, wallT, floorT, frameMat, { lod: 2, floorMat: frameMat });

  // Outer 4 corner posts (LOD1) — stand 12 mm proud to reach full 0.60 x 0.40 footprint
  const postW = 0.036;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      if (isBroken && sx === 1 && sz === 1) continue;
      k.box([sx * (w / 2 - postW / 2), 0, sz * (d / 2 - postW / 2)], [postW, hBody, postW], frameMat, { lod: 1, skip: ['-y'] });
    }
  }

  // Horizontal outer slats on +Z / -Z (LOD1: top/bottom; LOD0: middle slat)
  const slatSpanX = w - postW * 2 - 0.004;
  const slatSpanZ = d - postW * 2 - 0.004;
  const slatYs = [0.024, 0.145, 0.266];
  const slatH = 0.088;
  for (let i = 0; i < slatYs.length; i++) {
    const sy = slatYs[i], lod = i === 1 ? 0 : 1;
    // Front (+Z) and back (-Z)
    for (const sz of [-1, 1]) {
      if (isBroken && sz === 1 && i === 2) {
        // Snapped/tilted front top slat
        k.box([-0.08, sy - 0.015, sz * (d / 2 - inset / 2)], [slatSpanX * 0.58, slatH, inset], plankMat, { lod, rotY: 9 });
        continue;
      }
      k.box([0, sy, sz * (d / 2 - inset / 2)], [slatSpanX, slatH, inset], plankMat, { lod });
    }
    // Left (-X) and right (+X)
    for (const sx of [-1, 1]) {
      k.box([sx * (w / 2 - inset / 2), sy, 0], [inset, slatH, slatSpanZ], plankMat, { lod });
    }
  }

  // Side lift cleat bars at lift_l / lift_r (LOD0)
  for (const sx of [-1, 1]) {
    k.box([sx * (w / 2 - 0.008), 0.23, 0], [0.016, 0.028, 0.16], frameMat, { lod: 0 });
  }

  if (hasContents) {
    packCargo(k, mw - wallT * 2, floorT, hBody, md - wallT * 2, [cargoA, cargoB]);
  }

  // Hinged lid at rear top edge (-Z, y = hBody)
  const lidRest = (isOpen || isEmpty) ? 98 : isBroken ? 22 : 0;
  k.joint('lid', { pivot: [0, hBody, -d / 2], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: lidRest }, () => {
    const lidThick = 0.022;
    k.box([0, hBody, 0], [w - 0.016, lidThick, d - 0.016], plankMat, { lod: 2 });
    // Two top cross battens bringing total height to 0.40 m (sits on +y of lid, zero coplanar overlap)
    for (const bx of [-0.20, 0.20]) {
      k.box([bx, hBody + lidThick, 0], [0.055, 0.016, d], frameMat, { lod: 1, rotY: isBroken && bx > 0 ? 12 : 0 });
    }
    // Iron hinge straps at back and clasp at front (LOD0, 9 mm proud >= MIN_SEP)
    for (const hx of [-0.20, 0.20]) {
      k.box([hx, hBody + lidThick + 0.016, -d / 2 + 0.045], [0.032, 0.009, 0.09], strapMat, { lod: 0 });
    }
    if (!isBroken) {
      k.box([0, hBody - 0.012, d / 2 - 0.004], [0.044, 0.028, 0.012], strapMat, { lod: 0 });
    }
  });
}

// -----------------------------------------------------------------------------
// 2. PLASTIC_CRATE — ribbed industrial tote / Euro crate [0.53, 0.30, 0.37]
// -----------------------------------------------------------------------------
function buildPlastic(k, p, { seg, isOpen, isEmpty, isBroken, hasContents }) {
  const w = 0.53, h = 0.30, d = 0.37;
  const wallT = 0.014, floorT = 0.015, hBody = 0.276, inset = 0.012;
  const mw = w - inset * 2, md = d - inset * 2;

  const bodyMat = k.pick(['plastic_blue', 'plastic_red', 'plastic_green', 'plastic_orange'], 'tote colour');
  const lidMat = isBroken ? 'plastic_black' : k.pick(['plastic_black', 'plastic_white', bodyMat], 'tote lid');
  const accentMat = bodyMat === 'plastic_black' ? 'plastic_yellow' : 'plastic_black';

  emitAnchors(k, w, h, 0.205);

  // Hollow plastic shell at LOD2 (inset 12 mm from outer rim/ribs)
  hollowShell(k, mw, hBody, md, wallT, floorT, bodyMat, { lod: 2 });

  // Molded top collar rim (LOD1) — stands 12 mm proud of inner shell
  const rimH = 0.030, rimY = hBody - rimH;
  for (const sx of [-1, 1]) {
    k.box([sx * (w / 2 - inset / 2), rimY, 0], [inset, rimH, d], bodyMat, { lod: 1 });
  }
  for (const sz of [-1, 1]) {
    if (isBroken && sz === 1) continue;
    k.box([0, rimY, sz * (d / 2 - inset / 2)], [w - inset * 2, rimH, inset], bodyMat, { lod: 1 });
  }

  // Bottom skirt rim (LOD1)
  const baseH = 0.024;
  for (const sx of [-1, 1]) {
    k.box([sx * (w / 2 - inset / 2), 0, 0], [inset, baseH, d], bodyMat, { lod: 1, skip: ['-y'] });
  }
  for (const sz of [-1, 1]) {
    k.box([0, 0, sz * (d / 2 - inset / 2)], [w - inset * 2, baseH, inset], bodyMat, { lod: 1, skip: ['-y'] });
  }

  // Corner bumper ribs & vertical stiffening ribs along front/back (LOD1/LOD0)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      k.box([sx * (w / 2 - inset / 2), baseH, sz * (d / 2 - inset / 2)], [inset, rimY - baseH, inset], bodyMat, { lod: 1 });
    }
  }
  for (let i = -2; i <= 2; i++) {
    const rx = i * 0.088, lod = Math.abs(i) === 1 ? 0 : 1;
    for (const sz of [-1, 1]) {
      if (isBroken && sz === 1 && i === 1) continue;
      k.box([rx, baseH, sz * (d / 2 - inset / 2)], [0.014, rimY - baseH, inset], bodyMat, { lod });
    }
  }
  for (const rz of [-0.085, 0.085]) {
    for (const sx of [-1, 1]) {
      k.box([sx * (w / 2 - inset / 2), baseH, rz], [inset, rimY - baseH, 0.014], bodyMat, { lod: 0 });
    }
  }

  // Molded side grip handles at lift_l / lift_r (LOD0)
  for (const sx of [-1, 1]) {
    k.limb([sx * (w / 2 - 0.004), 0.205, -0.055], [sx * (w / 2 - 0.004), 0.205, 0.055], 0.009, accentMat, { lod: 0, seg: Math.min(seg, 6) });
  }

  // Interior bottles / food cartons when full or open
  if (hasContents) {
    packCargo(k, mw - wallT * 2, floorT, hBody, md - wallT * 2, ['paper', 'plastic_white', 'plastic_yellow']);
  }

  // Hinged tote lid
  const lidRest = (isOpen || isEmpty) ? 102 : isBroken ? 30 : 0;
  k.joint('lid', { pivot: [0, hBody, -d / 2], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: lidRest }, () => {
    const lidH = 0.015;
    k.box([0, hBody, 0], [w, lidH, d], lidMat, { lod: 2 });
    // Raised stacking ribs on top of lid (0.291..0.300 -> 9 mm proud, butt-jointed with zero overlap)
    for (const rx of [-0.15, 0.15]) {
      k.box([rx, hBody + lidH, 0], [0.025, 0.009, d - 0.04], lidMat, { lod: 1 });
    }
    for (const rz of [-0.11, 0.11]) {
      k.box([0, hBody + lidH, rz], [0.275, 0.009, 0.022], lidMat, { lod: 0, skip: ['+x', '-x'] });
    }
    // Front snap latches
    for (const lx of [-0.14, 0.14]) {
      if (isBroken && lx > 0) continue;
      k.box([lx, hBody - 0.015, d / 2 + 0.004], [0.036, 0.028, 0.010], accentMat, { lod: 0 });
    }
  });
}

// -----------------------------------------------------------------------------
// 3. CARDBOARD — corrugated shipping carton [0.40, 0.30, 0.30]
// -----------------------------------------------------------------------------
function buildCardboard(k, p, { isOpen, isEmpty, isBroken, hasContents }) {
  const w = 0.40, h = 0.30, d = 0.30;
  const wallT = 0.010, floorT = 0.010, hBody = 0.288;

  const boxMat = k.pick(['cardboard', 'tan'], 'cardboard tone');
  const tapeMat = boxMat === 'tan' ? 'cardboard' : 'tan';

  emitAnchors(k, w, h, 0.19);

  // Hollow corrugated carton shell at LOD2 (34 tris)
  const mainBox = k.box([0, 0, 0], [w, hBody, d], boxMat, { lod: 2, solid: false, skip: ['+x', '-x', '+y', '-y', '+z', '-z'] });
  hollowShell(k, w, hBody, d, wallT, floorT, boxMat, { lod: 2 });

  // Recessed dark grip cutouts on -X and +X (using k.shape proud 4 mm, LOD0)
  for (const face of ['-x', '+x']) {
    k.shape(mainBox, face, [[-0.045, 0.175], [0.045, 0.175], [0.038, 0.205], [-0.038, 0.205]], 'soot', { lod: 0, proud: 0.004 });
  }

  // Blank plain shipping label band on +Z (no text, proud 4 mm via k.shape, LOD0)
  k.shape(mainBox, '+z', [[-0.06, 0.13], [0.06, 0.13], [0.06, 0.21], [-0.06, 0.21]], 'paper', { lod: 0, proud: 0.004 });

  // Narrow packing tape strips (<= 19 mm wide so zero coplanar overlap threshold issues, LOD1)
  for (const sz of [-1, 1]) {
    if (isBroken && sz === 1) continue;
    k.box([0, 0.21, sz * (d / 2 + 0.002)], [0.019, 0.078, 0.004], tapeMat, { lod: 1 });
  }

  // Crushed/buckled corner indicator when broken
  if (isBroken) {
    k.wedge([w / 2 - 0.06, hBody - 0.05, d / 2 - 0.06], [0.12, 0.06, 0.12], 'soot', { lod: 1, high: '-z' });
  }

  // Inner packing contents (folded paper + parcels)
  if (hasContents) {
    packCargo(k, w - wallT * 2, floorT, hBody, d - wallT * 2, ['paper', 'plastic_blue']);
  }

  // Hinged top carton flap lid (opens along back top edge)
  const lidRest = (isOpen || isEmpty) ? 105 : isBroken ? 28 : 0;
  k.joint('lid', { pivot: [0, hBody, -d / 2], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: lidRest }, () => {
    const lidH = 0.012;
    k.box([0, hBody, 0], [w, lidH, d], boxMat, { lod: 2 });
    // Center seam tape strip along X (18 mm wide) + subtle raised flap edges (10 mm gap from center tape)
    if (!isBroken) {
      k.box([0, hBody + lidH, 0], [w, 0.004, 0.018], tapeMat, { lod: 1 });
    }
    // Inner dust flap ridge underneath (LOD0, 10 mm proud >= MIN_SEP)
    k.box([0, hBody - 0.010, d / 2 - 0.018], [w - 0.03, 0.010, 0.020], boxMat, { lod: 0 });
  });
}

// -----------------------------------------------------------------------------
// 4. WATER_PACK — shrink-wrapped pack of 6 water bottles in tray [0.38, 0.30, 0.26]
// -----------------------------------------------------------------------------
function buildWaterPack(k, p, { seg, isOpen, isEmpty, isBroken, hasContents }) {
  const w = 0.38, h = 0.30, d = 0.26;
  const trayH = 0.072, wallT = 0.008, floorT = 0.008;
  const wrapW = w - 0.012, wrapD = d - 0.012, wrapH = 0.220;

  const trayMat = isBroken ? 'soot' : 'cardboard';
  const capMat = k.pick(['plastic_blue', 'plastic_white'], 'bottle cap');

  emitAnchors(k, w, h, 0.14);

  // Cardboard tray base at LOD2 (34 tris)
  hollowShell(k, w, trayH, d, wallT, floorT, trayMat, { lod: 2, skipFront: false });

  // Outer clear shrink-wrap sleeve from trayH up to h - 0.008 (LOD2: 8 tris; hollow ends)
  if (!isEmpty) {
    k.box([0, trayH, 0], [wrapW, wrapH, wrapD], 'glass_clear', { lod: 2, solid: false, skip: ['+y', '-y'] });
  } else {
    // Crumpled leftover film rim inside empty tray
    k.box([0, floorT, 0], [wrapW - 0.02, 0.018, wrapD - 0.02], 'glass_clear', { lod: 2, solid: false });
  }

  // 6 water bottles (3 cols x 2 rows) clearly visible through glass_clear
  if (hasContents) {
    const bRad = 0.048, bTopY = 0.288;
    const xs = [-0.106, 0, 0.106], zs = [-0.056, 0.056];
    for (let ix = 0; ix < xs.length; ix++) {
      for (let iz = 0; iz < zs.length; iz++) {
        // When open, front-left and front-center bottles have been taken out
        if (isOpen && iz === 1 && ix < 2) continue;
        // When broken, skip front-right bottle and tip front-center bottle
        if (isBroken && iz === 1 && ix === 2) continue;

        const bx = xs[ix], bz = zs[iz];
        if (isBroken && iz === 1 && ix === 1) {
          // Tipped bottle resting sideways across tray
          k.limb([bx - 0.05, floorT + bRad, bz], [bx + 0.07, floorT + bRad, bz + 0.02], bRad * 0.9, 'liquid_water', { lod: 1, seg, rEnd: bRad * 0.9 });
          k.limb([bx + 0.07, floorT + bRad, bz + 0.02], [bx + 0.10, floorT + bRad, bz + 0.025], bRad * 0.9, 'liquid_water', { lod: 1, seg, rEnd: 0.016 });
          continue;
        }
        // Main bottle body
        k.limb([bx, floorT, bz], [bx, 0.215, bz], bRad, 'liquid_water', { lod: 1, seg, caps: true });
        // Solid plain colour label band around bottle waist (LOD0)
        k.limb([bx, 0.095, bz], [bx, 0.165, bz], bRad + 0.002, capMat, { lod: 0, seg, caps: false });
        // Tapered bottle shoulder + neck
        k.limb([bx, 0.215, bz], [bx, 0.268, bz], bRad, 'liquid_water', { lod: 1, seg, rEnd: 0.015, caps: false });
        // Screw cap
        k.limb([bx, 0.268, bz], [bx, bTopY, bz], 0.017, capMat, { lod: 1, seg: Math.min(seg, 6), caps: true });
      }
    }
  }

  // Top shrink-wrap tear-open flap (`lid` hinge required by catalog)
  const lidRest = (isOpen || isEmpty) ? 100 : isBroken ? 35 : 0;
  k.joint('lid', { pivot: [0, trayH + wrapH, -wrapD / 2], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: lidRest }, () => {
    k.box([0, trayH + wrapH, 0], [wrapW, 0.006, wrapD], 'glass_clear', { lod: 2, solid: false });
    // Blue plastic carry strap + arched grip loop across the top wrap (18 mm wide, zero coplanar conflict)
    if (!isEmpty) {
      k.box([0, trayH + wrapH + 0.006, 0], [wrapW, 0.004, 0.018], capMat, { lod: 1 });
      k.limb([-0.06, trayH + wrapH + 0.010, 0], [-0.04, trayH + wrapH + 0.024, 0], 0.005, capMat, { lod: 0, seg: 6 });
      k.limb([-0.04, trayH + wrapH + 0.024, 0], [0.04, trayH + wrapH + 0.024, 0], 0.005, capMat, { lod: 0, seg: 6 });
      k.limb([0.04, trayH + wrapH + 0.024, 0], [0.06, trayH + wrapH + 0.010, 0], 0.005, capMat, { lod: 0, seg: 6 });
    }
  });
}

// -----------------------------------------------------------------------------
// 5. MILITARY — reinforced olive equipment / ammo chest [0.80, 0.35, 0.40]
// -----------------------------------------------------------------------------
function buildMilitary(k, p, { seg, isOpen, isEmpty, isBroken, hasContents }) {
  const w = 0.80, h = 0.35, d = 0.40;
  const wallT = 0.018, floorT = 0.018, hBody = 0.285, inset = 0.012;
  const mw = w - inset * 2, md = d - inset * 2;

  const caseMat = isBroken ? 'soot' : k.pick(['olive', 'olive', 'tan'], 'case finish');
  const trimMat = isBroken ? 'rust' : 'metal_dark';
  const latchMat = 'brass';

  emitAnchors(k, w, h, 0.175);

  // Inner hollow body at LOD2 (recessed 12 mm inside ribs/bumpers)
  hollowShell(k, mw, hBody, md, wallT, floorT, caseMat, { lod: 2 });

  // Rubber seal gasket rim at top of body (LOD1)
  k.box([0, hBody, 0], [mw - 0.004, 0.010, md - 0.004], 'rubber', { lod: 1, skip: ['-y'] });

  // Corner bumper guards (LOD1) — reach full 0.80 x 0.40 footprint
  const bumper = 0.042;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      if (isBroken && sx === 1 && sz === 1) continue;
      k.box([sx * (w / 2 - bumper / 2), 0, sz * (d / 2 - bumper / 2)], [bumper, hBody, bumper], trimMat, { lod: 1, skip: ['-y'] });
    }
  }

  // Vertical reinforcing ribs along +Z / -Z (LOD1/LOD0)
  for (const rx of [-0.22, 0, 0.22]) {
    const lod = rx === 0 ? 0 : 1;
    for (const sz of [-1, 1]) {
      if (isBroken && sz === 1 && rx > 0) continue;
      k.box([rx, 0, sz * (d / 2 - inset / 2)], [0.026, hBody, inset], caseMat, { lod, skip: ['-y'] });
    }
  }

  // Plain blank ID band on front +Z (proud 4 mm via k.shape, no text, LOD0)
  const frontRef = k.box([0, 0, 0], [mw, hBody, md], caseMat, { lod: 0, solid: false, skip: ['+x', '-x', '+y', '-y', '+z', '-z'] });
  k.shape(frontRef, '+z', [[-0.08, 0.12], [0.08, 0.12], [0.08, 0.20], [-0.08, 0.20]], 'tan', { lod: 0, proud: 0.004 });

  // Heavy steel drop carry handles on -X and +X at lift_l / lift_r (LOD1/LOD0)
  for (const sx of [-1, 1]) {
    const hx = sx * (w / 2 - inset + 0.008);
    k.limb([hx, 0.175, -0.065], [hx, 0.175, 0.065], 0.009, 'rubber', { lod: 1, seg: Math.min(seg, 6) });
    k.limb([hx - sx * 0.012, 0.215, -0.065], [hx, 0.175, -0.065], 0.006, trimMat, { lod: 0, seg: 6 });
    k.limb([hx - sx * 0.012, 0.215, 0.065], [hx, 0.175, 0.065], 0.006, trimMat, { lod: 0, seg: 6 });
  }

  // Lower latch plates on front +Z ribs (LOD0, sit proud of z = 0.200)
  for (const lx of [-0.22, 0.22]) {
    if (isBroken && lx > 0) continue;
    k.box([lx, 0.23, d / 2 + 0.007], [0.042, 0.045, 0.014], trimMat, { lod: 0 });
  }

  // Interior ammo/gear tins when closed or open
  if (hasContents) {
    packCargo(k, mw - wallT * 2, floorT, hBody, md - wallT * 2, ['olive', 'brass', 'gun_metal']);
  }

  // Hinged heavy chest lid (pivots at back edge y = 0.295, z = -d / 2)
  const lidRest = (isOpen || isEmpty) ? 100 : isBroken ? 24 : 0;
  const lidY = 0.295;
  k.joint('lid', { pivot: [0, lidY, -d / 2], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 110, rest: lidRest }, () => {
    const lidH = 0.044;
    k.box([0, lidY, 0], [w, lidH, d], caseMat, { lod: 2 });
    // Top perimeter reinforcing ribs bringing height to 0.350 m (LOD1)
    for (const rx of [-0.34, 0, 0.34]) {
      k.box([rx, lidY + lidH, 0], [0.05, 0.011, d], trimMat, { lod: rx === 0 ? 0 : 1 });
    }
    // Rear hinge knuckles aligned to pivot (LOD0)
    for (const hx of [-0.24, 0.24]) {
      k.limb([hx - 0.03, lidY, -d / 2], [hx + 0.03, lidY, -d / 2], 0.011, trimMat, { lod: 0, seg: 6 });
    }
    // Upper brass latch hasps on lid front (LOD0)
    for (const lx of [-0.22, 0.22]) {
      if (isBroken && lx > 0) continue;
      k.box([lx, lidY - 0.015, d / 2 + 0.005], [0.032, 0.036, 0.012], latchMat, { lod: 0 });
    }
  });
}
