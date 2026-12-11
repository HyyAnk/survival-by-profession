// Downtown skyscraper, 20–45 floors: podium + shaft + crown, four finished faces, Bellhaven skyline.
// A FAMILY, not a template: six architectural styles (curtain, deco, frame, ribbon, twin, brutal), six massings
// (podium_setback, taper_3tier, chamfer octagon, twin_offset, blade_wing, drum), and six crowns (spire, screen,
// lantern, cantilever_hat, slant, stepped_ziggurat). Triangle-budgeted for 45 floors (continuous glass + spandrels).

export const meta = {
  id: 'office_tower',
  kit: 1,
  group: 'large',
  title: 'Downtown office tower (20–45 floors)',
  status: 'approved',
  author: 'antigravity',
  serves: ['office_tower'],
  zones: ['downtown', 'commercial'],
  params: {
    w: { min: 22, max: 46, step: 2 },
    d: { min: 20, max: 42, step: 2 },
    floors: { min: 20, max: 45 },
    corner: { bool: true },
    corner_l: { bool: true },
    open_r: { bool: true },
    open_l: { bool: true },
  },
  defaults: { w: 32, d: 28, floors: 32, corner: false, corner_l: false, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'back_door', 'loading'],
  signs: ['name'],
  samples: [
    { name: '32 floors, 32 m', w: 32, d: 28, floors: 32, seed: 7 },
    { name: '45 floors, 42 m', w: 42, d: 38, floors: 45, corner: true, seed: 14 },
    { name: '20 floors, 22 m', w: 22, d: 20, floors: 20, seed: 23 },
    { name: '38 floors, 36 m', w: 36, d: 30, floors: 38, seed: 31 },
    { name: '28 floors, 28 m', w: 28, d: 26, floors: 28, corner_l: true, seed: 42 },
  ],
};

const STYLES = ['curtain', 'deco', 'frame', 'ribbon', 'twin', 'brutal'];
const CITY_MIX = {
  ALD: { deco: 3, frame: 3, curtain: 2, ribbon: 1, twin: 1 },
  IRV: { frame: 3, brutal: 3, deco: 2, curtain: 1, ribbon: 1 },
  SLT: { curtain: 3, ribbon: 3, deco: 2, twin: 2 },
  BEL: { curtain: 3, deco: 3, frame: 2, twin: 2, ribbon: 1, brutal: 1 },
  KES: { curtain: 4, twin: 3, ribbon: 2, brutal: 2, frame: 1 },
  THW: { frame: 3, deco: 2, brutal: 2, curtain: 2, ribbon: 1 },
};
const MASSINGS = {
  curtain: ['podium_setback', 'chamfer', 'twin_offset', 'taper_3tier', 'drum'],
  deco: ['taper_3tier', 'podium_setback', 'blade_wing', 'chamfer', 'taper_3tier'],
  frame: ['podium_setback', 'blade_wing', 'twin_offset', 'taper_3tier', 'podium_setback'],
  ribbon: ['podium_setback', 'drum', 'blade_wing', 'twin_offset', 'chamfer'],
  twin: ['twin_offset', 'blade_wing', 'podium_setback', 'drum'],
  brutal: ['podium_setback', 'blade_wing', 'taper_3tier', 'twin_offset'],
};
const CROWNS = {
  curtain: ['slant', 'screen', 'lantern', 'cantilever_hat'],
  deco: ['stepped_ziggurat', 'spire', 'lantern'],
  frame: ['screen', 'cantilever_hat', 'spire'],
  ribbon: ['cantilever_hat', 'screen', 'slant'],
  twin: ['slant', 'spire', 'screen'],
  brutal: ['cantilever_hat', 'screen', 'stepped_ziggurat'],
};

export function build(k, p) {
  const { w, d, floors, seed } = p, near = k.lod === 0, mid = k.lod <= 1, hw = w / 2, hd = d / 2;
  const dmg = p.damage?.level ? Math.min(3, Math.max(0, p.damage.level | 0)) : 0;
  const dSeed = p.damage?.seed ?? p.seed ?? 1;
  const d01 = (s) => { let h = 0x811c9dc5 ^ dSeed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0) / 4294967296; };

  // ---- 0. seeded choices in fixed order ----
  const mix = CITY_MIX[p.city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const massing = k.pick(MASSINGS[style], 'massing');
  const crown = k.pick(CROWNS[style], 'crown');
  const GF = k.pick([5.0, 5.6, 6.4], 'lobby height');
  const FH = k.pick([3.3, 3.5, 3.7], 'floor height');
  const lobbyStyle = k.pick(['recess', 'arcade', 'flush'], 'lobby');
  const baseSlot = k.pick(['wall_c', 'concrete', 'metal_dark', 'wall_b'], 'podium slot');
  const podFloors = k.int(1, 3, 'podium floors');
  const glassSlot = k.pick(style === 'brutal' ? ['glass_dark', 'glass'] : ['glass', 'glass', 'glass_dark'], 'glass');
  const wallSlot = style === 'brutal' ? 'concrete' : k.pick(['wall_a', 'wall_b', 'concrete', 'trim'], 'wall');
  const shade = k.pick(['canopy', 'porte', 'slab', 'none'], 'canopy');
  const signKind = k.pick(['board', 'band', 'blade', 'none', 'none', 'none'], 'sign');
  const roofGear = k.pick(['units', 'cooling', 'helipad', 'penthouse'], 'roof gear');
  const flip = k.chance(0.5, 'flip') ? 1 : -1;
  const a = k.int(0, 99), b = k.int(0, 99);
  void seed;

  const U = floors - 1;
  const podH = GF + (podFloors - 1) * FH;
  const Y = (f) => podH + f * FH;
  const shaftFloors = Math.max(12, U - (podFloors - 1));
  const rimSlot = style === 'curtain' || style === 'twin' ? 'metal_dark' : 'trim';

  // ---- 1. Podium (ground + 0..2 mezzanine floors, fills footprint) ----
  const rec = lobbyStyle === 'flush' ? 0 : lobbyStyle === 'recess' ? 2.2 : 2.6;
  const bayW = Math.min(w - 6, 8 + (a % 5));
  const doorX = (massing === 'twin_offset' || massing === 'blade_wing') ? flip * Math.min(w * 0.2, 4) : 0;
  const bx0 = lobbyStyle === 'arcade' ? -hw + 1.2 : doorX - bayW / 2;
  const bx1 = lobbyStyle === 'arcade' ? hw - 1.2 : doorX + bayW / 2;
  const podMain = k.box([0, 0, -rec / 2], [w, podH, d - rec], baseSlot, { name: 'podium', skip: [] });
  if (rec > 0) {
    if (bx0 > -hw + 0.5) k.box([(-hw + bx0) / 2, 0, hd - rec / 2], [bx0 + hw, podH, rec], baseSlot, { name: 'podium wing L', skip: ['-z'] });
    if (hw - bx1 > 0.5) k.box([(bx1 + hw) / 2, 0, hd - rec / 2], [hw - bx1, podH, rec], baseSlot, { name: 'podium wing R', skip: ['-z'] });
    k.box([(bx0 + bx1) / 2, GF - 0.7, hd - rec / 2], [bx1 - bx0, podH - (GF - 0.7), rec], baseSlot, { name: 'lobby soffit', solid: false, skip: ['-z'] });
    if (lobbyStyle === 'arcade') {
      const nc = Math.max(3, Math.round((bx1 - bx0) / 4.8));
      for (let i = 1; i < nc; i++) {
        const cx = bx0 + (i * (bx1 - bx0)) / nc;
        k.cyl([cx, 0, hd - 0.6], 0.42, GF - 0.7, 'concrete', { lod: 1, seg: 8, name: 'colonnade pier' });
      }
    }
  }
  // Podium glazing & entrance
  k.door(podMain, '+z', { x: doorX, w: 2.2, h: 2.6, mat: 'glass_dark', frame: 'metal_dark' });
  const transW = 2.4;
  if (GF > 3.4) k.panel(podMain, '+z', { x: doorX, y: 2.75, w: transW, h: GF - 3.35 }, 'glass_shop', { proud: 0.05, flat: true });
  for (const s of [-1, 1]) {
    const gx = doorX + s * (2.6 + Math.min(3.5, Math.max(1.2, (w / 2 - 4) * 0.42)));
    if (gx - 1.15 >= bx0 + 0.25 && gx + 1.15 <= bx1 - 0.25) k.panel(podMain, '+z', { x: gx, y: 0.35, w: 2.2, h: GF - 1.25 }, 'glass_shop', { proud: 0.05, flat: !near });
  }
  for (const face of ['+x', '-x']) {
    const fW = podMain.size[2], sw = fW - 2.6;
    if (sw >= 4) {
      k.panel(podMain, face, { x: 0, y: 0.55, w: sw, h: GF - 1.45 }, 'glass_shop', { proud: 0.05, flat: !near });
      if (near) {
        const nm = Math.max(2, Math.round(sw / 3.4));
        for (let i = 1; i < nm; i++) k.panel(podMain, face, { x: -sw / 2 + i * (sw / nm), y: 0.5, w: 0.1, h: GF - 1.35 }, 'metal_dark', { proud: 0.08, lod: 0, flat: true });
      }
    }
    if (podH >= 5) k.panel(podMain, face, { x: 0, y: podH - 0.3, w: fW - 0.8, h: 0.22 }, rimSlot, { proud: 0.06, flat: true });
  }
  if (podFloors > 1) {
    for (const face of ['+z', '-z', '+x', '-x']) {
      const fW = (face[1] === 'z' ? w : d - rec) - 2.2;
      if (fW > 6) {
        for (let r = 1; r < podFloors; r++) {
          k.panel(podMain, face, { x: 0, y: GF + (r - 1) * FH + 0.6, w: fW, h: FH - 1.2 }, 'glass_dark', { proud: 0.05, flat: true });
        }
      }
    }
  }
  // Canopy / porte-cochere (above 2.4 m, <= 1.45 m projection; planters inside recess only)
  if (shade === 'canopy') {
    k.box([doorX, 3.2, hd + 0.7], [Math.min(8, w * 0.35), 0.28, 1.4], 'metal_dark', { lod: 1, solid: false, name: 'lobby canopy' });
  } else if (shade === 'porte') {
    const pw = Math.min(10, w * 0.4);
    k.box([doorX, 3.6, hd + 0.68], [pw, 0.35, 1.36], 'trim', { lod: 1, solid: false, name: 'porte cochere' });
    if (near && rec > 1.2) for (const s of [-1, 1]) k.cyl([doorX + s * (pw / 2 - 0.5), 0, hd - 0.4], 0.22, 3.6, 'metal_dark', { lod: 0, seg: 8, name: 'canopy post' });
  } else if (shade === 'slab') {
    k.box([0, GF - 0.85, hd + 0.65], [w - 1.2, 0.24, 1.3], 'concrete', { lod: 1, solid: false, name: 'podium brow' });
  }
  if (near && rec > 1.2) {
    for (const s of [-1, 1]) {
      const px = doorX + s * (Math.min(bayW / 2 - 0.8, 3.2));
      k.box([px, 0, hd - 0.55], [1.3, 0.52, 0.6], 'concrete', { lod: 0, solid: false, name: 'planter' });
      k.box([px, 0.52, hd - 0.55], [1.05, 0.32, 0.4], 'grass', { lod: 0, solid: false, name: 'shrubs' });
    }
  }
  // Back door & loading bay
  k.door(podMain, '-z', { x: w / 2 - 2.4, w: 1.1, h: 2.2, anchor: 'back_door', frame: null });
  k.door(podMain, '-z', { x: -(w / 2 - 4.2), w: 3.4, h: 3.4, mat: 'metal', anchor: 'loading', frame: null });
  k.box([-(w / 2 - 4.2), 3.65, -hd - 0.45], [4.2, 0.16, 0.9], 'metal_dark', { lod: 1, solid: false, name: 'loading canopy' });

  // Signs (max 1 in 4)
  if (signKind === 'board') {
    k.sign(podMain, '+z', { x: doorX, y: GF - 0.65, w: Math.min(7, w * 0.28), h: 0.48 });
  } else if (signKind === 'band') {
    k.panel(podMain, '+z', { x: 0, y: GF - 0.65, w: w - 2, h: 0.44 }, 'accent', { proud: 0.06, flat: true });
  } else if (signKind === 'blade') {
    k.box([flip * (hw - 1.2), GF + 1.5, hd + 0.55], [0.24, 5.5, 0.9], 'accent', { lod: 1, solid: false, name: 'blade sign' });
  }

  // ---- 2. Tower Shafts (four-sided architecture, triangle-budgeted) ----
  const shafts = [];
  const dressBox = (box, rows, slot, altStyle = style) => {
    if (!mid) return;
    const bw = box.size[0], bd = box.size[2], H = box.size[1];
    const spStep = near ? 1 : 2;
    for (const face of ['+z', '-z', '+x', '-x']) {
      const fW = face[1] === 'z' ? bw : bd;
      if (fW < 4) continue;
      const gW = fW - (altStyle === 'curtain' ? 0.5 : 1.6);
      // 1) Vertical glass backdrop (at most 1-4 flat panels per face)
      if (altStyle === 'curtain' || altStyle === 'ribbon') {
        k.panel(box, face, { x: 0, y: 0.4, w: gW, h: H - 0.8 }, glassSlot, { proud: 0.03, flat: true, lod: 1 });
      } else {
        const cols = Math.max(2, Math.min(6, Math.round(gW / 4.2))), cw = (gW / cols) * 0.64;
        for (let c = 0; c < cols; c++) {
          const cx = -gW / 2 + (c + 0.5) * (gW / cols);
          k.panel(box, face, { x: cx, y: 0.6, w: cw, h: H - 1.2 }, glassSlot, { proud: 0.03, flat: true, lod: 1 });
        }
      }
      // 2) Horizontal floor spandrel strips (flat = 2 tris per floor!)
      const spSlot = altStyle === 'curtain' ? 'glass_dark' : altStyle === 'ribbon' ? (slot === 'wall_a' ? 'wall_b' : 'wall_a') : slot;
      const spH = altStyle === 'ribbon' ? FH * 0.44 : altStyle === 'curtain' ? 0.55 : 0.42;
      for (let r = 1; r < rows; r += spStep) {
        k.panel(box, face, { x: 0, y: r * FH - spH / 2, w: gW + 0.1, h: spH }, spSlot, { proud: 0.06, flat: true, lod: 1 });
      }
      // 3) Vertical fins / piers (proud 0.11 m so strictly > 8 mm off spandrels)
      if (altStyle === 'curtain' || altStyle === 'frame' || altStyle === 'brutal' || (near && (altStyle === 'ribbon' || altStyle === 'deco'))) {
        const stepM = altStyle === 'curtain' ? 3.2 : altStyle === 'ribbon' ? 3.0 : 4.5;
        const nf = Math.max(2, Math.min(8, Math.round(fW / stepM)));
        const finW = altStyle === 'brutal' ? 0.55 : altStyle === 'frame' ? 0.42 : 0.14;
        const finSlot = (altStyle === 'curtain' || altStyle === 'ribbon' || altStyle === 'deco') ? 'metal_dark' : slot;
        for (let i = 0; i <= nf; i++) {
          const fx = -fW / 2 + 0.55 + i * ((fW - 1.1) / nf);
          if (altStyle === 'deco' && (i === 0 || i === nf)) continue;
          if (dmg >= 2 && d01(`otfin:${face}:${i}`) < 0.18) continue;
          k.panel(box, face, { x: fx, y: 0.1, w: finW, h: H - 0.2 }, finSlot, { proud: 0.11, flat: !near || altStyle === 'curtain' || altStyle === 'ribbon' || altStyle === 'deco', skip: ['-y', '+y'], lod: near ? 0 : 1 });
        }
      }
      if (altStyle === 'deco') {
        for (const s of [-1, 1]) k.panel(box, face, { x: s * (fW / 2 - 0.45), y: 0, w: 0.65, h: H }, 'trim', { proud: 0.125, flat: true, lod: 1 });
      }
    }
  };

  let topDeck = null; // { cx, cz, w, d, y, slot }
  const ins = Math.min(4.0, Math.max(2.0, Math.min(w, d) * 0.14));
  const sw = Math.max(12, w - 2 * ins), sd = Math.max(12, d - 2 * ins);

  if (massing === 'podium_setback') {
    const f1 = Math.round(shaftFloors * 0.72), f2 = shaftFloors - f1;
    const b1 = k.box([0, podH, 0], [sw, f1 * FH, sd], wallSlot, { name: 'tower shaft', skip: ['-y', '+y'] });
    dressBox(b1, f1, wallSlot);
    const b2 = k.box([0, Y(f1), 0], [sw - 3.6, f2 * FH, sd - 3.6], wallSlot, { name: 'upper shaft', skip: ['-y'] });
    dressBox(b2, f2, wallSlot);
    topDeck = { cx: 0, cz: 0, w: sw - 3.6, d: sd - 3.6, y: Y(shaftFloors), slot: wallSlot };
    shafts.push(b1, b2);
  } else if (massing === 'taper_3tier') {
    const f1 = Math.round(shaftFloors * 0.45), f2 = Math.round(shaftFloors * 0.32), f3 = shaftFloors - f1 - f2;
    const b1 = k.box([0, podH, 0], [sw, f1 * FH, sd], wallSlot, { name: 'tier 1', skip: ['-y', '+y'] });
    const b2 = k.box([0, Y(f1), 0], [sw - 3.2, f2 * FH, sd - 3.2], wallSlot, { name: 'tier 2', skip: ['-y', '+y'] });
    const b3 = k.box([0, Y(f1 + f2), 0], [sw - 6.4, f3 * FH, sd - 6.4], wallSlot, { name: 'tier 3', skip: ['-y'] });
    dressBox(b1, f1, wallSlot); dressBox(b2, f2, wallSlot); dressBox(b3, f3, wallSlot);
    topDeck = { cx: 0, cz: 0, w: sw - 6.4, d: sd - 6.4, y: Y(shaftFloors), slot: wallSlot };
    shafts.push(b1, b2, b3);
  } else if (massing === 'chamfer') {
    const ch = Math.min(4.2, sw * 0.22, sd * 0.22), hwS = sw / 2, hdS = sd / 2;
    const poly = [
      [-hwS + ch, -hdS], [hwS - ch, -hdS], [hwS, -hdS + ch], [hwS, hdS - ch],
      [hwS - ch, hdS], [-hwS + ch, hdS], [-hwS, hdS - ch], [-hwS, -hdS + ch],
    ];
    const f1 = Math.round(shaftFloors * 0.8), f2 = shaftFloors - f1;
    const sH = f1 * FH;
    const polyPart = k.poly(poly, podH, sH, wallSlot, { name: 'chamfer shaft' });
    if (mid) {
      const step = near ? 1 : 2;
      for (let ei = 0; ei < polyPart.pts.length; ei++) {
        const A = polyPart.pts[ei], B = polyPart.pts[(ei + 1) % polyPart.pts.length];
        const edgeLen = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (edgeLen < 1.8) continue;
        const gw = edgeLen - 0.7;
        k.onEdge(polyPart, ei, { x: 0, y: 0.4, w: gw, h: sH - 0.8 }, glassSlot, { proud: 0.03, flat: true, lod: 1 });
        for (let r = 1; r < f1; r += step) {
          k.onEdge(polyPart, ei, { x: 0, y: r * FH - 0.2, w: gw + 0.08, h: 0.4 }, wallSlot, { proud: 0.06, flat: true, lod: 1 });
        }
      }
    }
    const topW = sw - 4.4, topD = sd - 4.4;
    const b2 = k.box([0, Y(f1), 0], [topW, f2 * FH, topD], wallSlot, { name: 'crown shaft', skip: ['-y'] });
    dressBox(b2, f2, wallSlot);
    topDeck = { cx: 0, cz: 0, w: topW, d: topD, y: Y(shaftFloors), slot: wallSlot };
    shafts.push(b2);
  } else if (massing === 'twin_offset') {
    const fA = shaftFloors, fB = Math.max(10, shaftFloors - (5 + (b % 5)));
    const wA = Math.round(sw * 0.54), wB = sw - wA;
    const cxA = flip * (sw / 2 - wA / 2), cxB = -flip * (sw / 2 - wB / 2);
    const bA = k.box([cxA, podH, 1.0], [wA, fA * FH, sd - 2.2], wallSlot, { name: 'tower A', skip: ['-y'] });
    const bB = k.box([cxB, podH, -1.0], [wB, fB * FH, sd - 2.2], wallSlot === 'wall_a' ? 'wall_b' : 'wall_a', { name: 'tower B', skip: ['-y'] });
    dressBox(bA, fA, wallSlot);
    dressBox(bB, fB, wallSlot === 'wall_a' ? 'wall_b' : 'wall_a', 'curtain');
    k.box([cxB, Y(fB), -1.0], [wB + 0.4, 0.45, sd - 1.8], rimSlot, { solid: false, name: 'wing B rim' });
    topDeck = { cx: cxA, cz: 1.0, w: wA, d: sd - 2.2, y: Y(fA), slot: wallSlot };
    shafts.push(bA, bB);
  } else if (massing === 'blade_wing') {
    const fA = shaftFloors, fB = Math.round(shaftFloors * 0.52);
    const wA = Math.round(sw * 0.6), wB = sw - wA;
    const cxA = flip * (sw / 2 - wA / 2), cxB = -flip * (sw / 2 - wB / 2);
    const bA = k.box([cxA, podH, 0], [wA, fA * FH, sd], wallSlot, { name: 'main tower', skip: ['-y'] });
    const bB = k.box([cxB, podH, -0.6], [wB, fB * FH, sd - 1.4], 'wall_b', { name: 'low wing', skip: ['-y'] });
    dressBox(bA, fA, wallSlot);
    dressBox(bB, fB, 'wall_b');
    k.box([cxB, Y(fB), -0.6], [wB + 0.3, 0.4, sd - 1.1], rimSlot, { solid: false, name: 'wing rim' });
    topDeck = { cx: cxA, cz: 0, w: wA, d: sd, y: Y(fA), slot: wallSlot };
    shafts.push(bA, bB);
  } else {
    // drum: main shaft + tall rounded glass corner core
    const R = Math.min(5.2, Math.max(3.4, Math.min(sw, sd) * 0.24));
    const dx = flip * (sw / 2 - R * 0.8), dz = sd / 2 - R * 0.8;
    const b1 = k.box([0, podH, 0], [sw - 1.4, shaftFloors * FH, sd - 1.4], wallSlot, { name: 'drum shaft', skip: ['-y'] });
    dressBox(b1, shaftFloors, wallSlot);
    const drumH = (shaftFloors + 2) * FH;
    k.cyl([dx, podH, dz], R, drumH, glassSlot, { seg: k.lod === 2 ? 8 : 14, name: 'glass drum' });
    if (mid) {
      for (let r = 2; r < shaftFloors + 2; r += near ? 2 : 4) {
        if (r === shaftFloors) continue;
        k.cyl([dx, podH + r * FH - 0.16, dz], R + 0.08, 0.32, rimSlot, { seg: 12, lod: near ? 0 : 1, name: 'drum ring' });
      }
    }
    k.cyl([dx, podH + drumH, dz], R + 0.25, 0.4, rimSlot, { seg: k.lod === 2 ? 8 : 14, name: 'drum cap' });
    topDeck = { cx: 0, cz: 0, w: sw - 1.4, d: sd - 1.4, y: Y(shaftFloors), slot: wallSlot };
    shafts.push(b1);
  }

  // ---- 3. Crown + Roof Plant ----
  const { cx, cz, w: cw, d: cd, y: cy } = topDeck;
  let plantY = cy;
  if (crown === 'slant') {
    k.wedge([cx, cy, cz], [cw, Math.min(6.5, cw * 0.24), cd], glassSlot, { high: flip > 0 ? '+x' : '-x', name: 'slanted crown' });
    plantY = cy;
  } else if (crown === 'screen') {
    k.box([cx, cy, cz], [cw + 0.5, 0.45, cd + 0.5], rimSlot, { solid: false, name: 'crown rim' });
    k.box([cx, cy + 0.45, cz], [cw - 0.6, 3.2, cd - 0.6], 'metal_dark', { solid: false, name: 'plant screen', skip: ['-y'] });
    k.box([cx, cy + 3.65, cz], [cw - 0.2, 0.35, cd - 0.2], rimSlot, { solid: false, name: 'screen cap' });
    plantY = cy + 4.0;
  } else if (crown === 'lantern') {
    k.box([cx, cy, cz], [cw + 0.4, 0.45, cd + 0.4], rimSlot, { solid: false, name: 'crown rim' });
    k.box([cx, cy + 0.45, cz], [cw * 0.72, 3.4, cd * 0.72], 'glass_shop', { solid: false, name: 'crown lantern', skip: ['-y'] });
    k.frustum([cx, cy + 3.85, cz], [cw * 0.76, 1.8, cd * 0.76], [cw * 0.45, cd * 0.45], rimSlot, { name: 'lantern cap' });
    plantY = cy + 5.65;
  } else if (crown === 'cantilever_hat') {
    k.box([cx, cy, cz], [cw - 1.4, 1.6, cd - 1.4], 'glass_dark', { solid: false, name: 'shadow band', skip: ['-y', '+y'] });
    k.box([cx, cy + 1.6, cz], [cw + 1.4, 1.4, cd + 1.4], wallSlot, { solid: false, name: 'crown hat' });
    plantY = cy + 3.0;
  } else if (crown === 'stepped_ziggurat') {
    k.box([cx, cy, cz], [cw - 2.0, 2.8, cd - 2.0], wallSlot, { solid: false, name: 'ziggurat 1', skip: ['-y'] });
    k.box([cx, cy + 2.8, cz], [cw - 5.2, 2.6, cd - 5.2], 'trim', { solid: false, name: 'ziggurat 2', skip: ['-y'] });
    plantY = cy + 5.4;
  } else {
    // spire
    k.box([cx, cy, cz], [cw + 0.4, 0.8, cd + 0.4], rimSlot, { solid: false, name: 'crown parapet' });
    k.box([cx, cy + 0.8, cz], [cw * 0.56, 2.6, cd * 0.56], wallSlot, { solid: false, name: 'spire base', skip: ['-y'] });
    k.frustum([cx, cy + 3.4, cz], [2.4, 8.5, 2.4], [0.22, 0.22], 'metal', { name: 'spire mast' });
    plantY = cy + 0.8;
  }

  // Roof mechanical clutter & beacons
  if (crown !== 'slant') {
    k.box([cx, plantY, cz], [cw - 1.8, 0.06, cd - 1.8], 'roof_flat', { lod: 1, solid: false, name: 'roof deck', skip: ['-y', '+x', '-x', '+z', '-z'] });
    if (roofGear === 'units' && near) {
      for (let i = -1; i <= 1; i++) k.box([cx + i * 2.4, plantY, cz - cd * 0.15], [1.6, 1.1, 1.3], 'metal', { lod: 0, solid: false, name: 'roof hvac' });
    } else if (roofGear === 'cooling' && mid) {
      for (const s of [-1, 1]) k.cyl([cx + s * 2.0, plantY, cz], 1.1, 1.8, 'metal', { seg: 8, lod: 1, name: 'cooling tower' });
    } else if (roofGear === 'helipad' && cw >= 14 && cd >= 14 && mid) {
      k.cyl([cx, plantY + 0.08, cz], 4.2, 0.22, 'concrete', { seg: 12, lod: 1, name: 'helipad' });
      k.cyl([cx, plantY + 0.3, cz], 3.4, 0.04, 'accent', { seg: 12, lod: 1, name: 'helipad ring' });
    } else if (crown !== 'spire') {
      k.box([cx - cw * 0.18, plantY, cz - cd * 0.12], [Math.min(5.2, cw * 0.35), 2.8, Math.min(5.2, cd * 0.35)], 'wall_b', { lod: 1, solid: false, name: 'lift bulkhead', skip: ['-y'] });
    }
    if (crown !== 'spire') {
      if (dmg >= 3) {
        k.limb([cx + cw * 0.25, plantY, cz + cd * 0.2], [cx + cw * 0.25 + 1.1, plantY + 5.2, cz + cd * 0.2 + 0.5], 0.14, 'metal_dark', { seg: 6, lod: 1, name: 'antenna' });
        const scW = Math.min(4.2, cw * 0.34), scD = Math.min(3.8, cd * 0.34);
        k.box([cx - cw * 0.26, plantY + 0.04, cz + cd * 0.24], [scW, 0.24, scD], 'concrete', { lod: 1, solid: false, name: 'collapsed slab' });
        k.box([cx - cw * 0.26, plantY + 0.28, cz + cd * 0.24], [scW * 0.65, 0.35, scD * 0.65], 'soot', { lod: 1, solid: false, rotY: 16, name: 'crown scorch' });
        for (let i = 0; i < 3; i++) k.limb([cx - cw * 0.26 + (i - 1) * 0.7, plantY + 0.26, cz + cd * 0.24], [cx - cw * 0.26 + (i - 1) * 0.85, plantY + 0.95 + (i % 2) * 0.3, cz + cd * 0.24 + 0.55], 0.03, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'exposed rebar' });
      } else {
        k.cyl([cx + cw * 0.25, plantY, cz + cd * 0.2], 0.14, 5.5, 'metal_dark', { seg: 6, lod: 1, name: 'antenna' });
      }
    }
  }
}
