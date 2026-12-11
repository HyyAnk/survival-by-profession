// High-rise residential / apartment tower, 15–30 floors with balconies, loggias, and stepped roof terraces.
// A FAMILY, not a template: five styles (modern_balc, brick_point, ribbon_condo, twin_wing, terrace_step),
// five massings (podium_slab, stepped_terrace, h_wing, offset_twin, chamfer_condo), four finished faces,
// residential lobby canopy, and roof amenities (bulkhead, water tank, pergola, HVAC).

export const meta = {
  id: 'residential_tower',
  kit: 1,
  group: 'large',
  title: 'High-rise residential tower (15–30 floors)',
  status: 'approved',
  author: 'antigravity',
  serves: ['apartment_block'],
  zones: ['downtown', 'residential_dense'],
  params: {
    w: { min: 18, max: 36, step: 2 },
    d: { min: 16, max: 28, step: 2 },
    floors: { min: 15, max: 30 },
    corner: { bool: true },
    corner_l: { bool: true },
    open_r: { bool: true },
    open_l: { bool: true },
  },
  defaults: { w: 26, d: 20, floors: 22, corner: false, corner_l: false, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'back_door'],
  signs: ['name'],
  samples: [
    { name: '22 floors, 26 m', w: 26, d: 20, floors: 22, seed: 3 },
    { name: '30 floors, 34 m', w: 34, d: 26, floors: 30, corner: true, seed: 12 },
    { name: '15 floors, 18 m', w: 18, d: 16, floors: 15, seed: 21 },
    { name: '26 floors, 28 m', w: 28, d: 22, floors: 26, seed: 34 },
    { name: '18 floors, 22 m', w: 22, d: 20, floors: 18, corner_l: true, seed: 47 },
  ],
};

const STYLES = ['modern_balc', 'brick_point', 'ribbon_condo', 'twin_wing', 'terrace_step'];
const CITY_MIX = {
  ALD: { brick_point: 4, terrace_step: 3, modern_balc: 2, twin_wing: 1 },
  IRV: { brick_point: 4, twin_wing: 3, modern_balc: 2, ribbon_condo: 1 },
  SLT: { ribbon_condo: 4, modern_balc: 3, terrace_step: 3, twin_wing: 1 },
  BEL: { modern_balc: 3, brick_point: 3, ribbon_condo: 2, terrace_step: 2, twin_wing: 2 },
  KES: { ribbon_condo: 3, modern_balc: 3, twin_wing: 3, terrace_step: 1 },
  THW: { brick_point: 4, terrace_step: 2, modern_balc: 2, twin_wing: 2 },
};
const MASSINGS = {
  modern_balc: ['podium_slab', 'stepped_terrace', 'chamfer_condo', 'offset_twin'],
  brick_point: ['podium_slab', 'h_wing', 'stepped_terrace', 'offset_twin'],
  ribbon_condo: ['podium_slab', 'chamfer_condo', 'stepped_terrace', 'offset_twin'],
  twin_wing: ['h_wing', 'offset_twin', 'podium_slab'],
  terrace_step: ['stepped_terrace', 'podium_slab', 'offset_twin'],
};

export function build(k, p) {
  const { w, d, floors } = p, near = k.lod === 0, mid = k.lod <= 1, hw = w / 2, hd = d / 2;
  const dmg = p.damage?.level ? Math.min(3, Math.max(0, p.damage.level | 0)) : 0;
  const dSeed = p.damage?.seed ?? p.seed ?? 1;
  const d01 = (s) => { let h = 0x811c9dc5 ^ dSeed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0) / 4294967296; };

  // ---- 0. seeded choices in fixed order ----
  const mix = CITY_MIX[p.city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const massing = k.pick(MASSINGS[style], 'massing');
  const GF = k.pick([4.0, 4.4, 4.8], 'lobby height');
  const FH = k.pick([3.0, 3.15, 3.3], 'floor height');
  const baseSlot = k.pick(['wall_c', 'wall_b', 'concrete'], 'base');
  const wallSlot = k.pick(style === 'brick_point' ? ['wall_a', 'wall_b', 'wall_c'] : ['wall_a', 'wall_b', 'concrete'], 'wall');
  const altSlot = wallSlot === 'wall_a' ? 'wall_b' : 'wall_a';
  const railSlot = style === 'ribbon_condo' ? 'glass_dark' : 'metal_dark';
  const roofKind = k.pick(['parapet', 'pergola', 'penthouse', 'tank'], 'roof');
  const shade = k.pick(['canopy', 'awning', 'porch'], 'entrance shade');
  const signKind = k.pick(['plaque', 'board', 'none', 'none', 'none', 'none'], 'sign');
  const balcPattern = k.pick(['checker', 'cols', 'band'], 'balcony pattern');
  const flip = k.chance(0.5, 'flip') ? 1 : -1;
  const a = k.int(0, 99);

  const upFloors = floors - 1;
  const Y = (f) => GF + f * FH;

  // ---- 1. Ground floor: residential lobby + amenity windows ----
  const rec = shade === 'porch' ? 1.8 : 0;
  const gMain = k.box([0, 0, -rec / 2], [w, GF, d - rec], baseSlot, { name: 'ground floor', skip: ['+y'] });
  const doorX = massing === 'offset_twin' ? flip * Math.min(w * 0.22, 4.5) : 0;
  if (rec > 0) {
    const bw = Math.min(7.5, w * 0.36), bx0 = doorX - bw / 2, bx1 = doorX + bw / 2;
    if (bx0 > -hw + 0.5) k.box([(-hw + bx0) / 2, 0, hd - rec / 2], [bx0 + hw, GF, rec], baseSlot, { name: 'porch wing L', skip: ['-z', '+y'] });
    if (hw - bx1 > 0.5) k.box([(bx1 + hw) / 2, 0, hd - rec / 2], [hw - bx1, GF, rec], baseSlot, { name: 'porch wing R', skip: ['-z', '+y'] });
    k.box([doorX, GF - 0.65, hd - rec / 2], [bw, 0.65, rec], 'trim', { solid: false, name: 'porch lintel', skip: ['-z', '+y'] });
  }
  k.door(gMain, '+z', { x: doorX, w: 1.8, h: 2.35, mat: 'glass_dark', frame: 'trim' });
  if (GF > 3.2) k.panel(gMain, '+z', { x: doorX, y: 2.5, w: 2.0, h: GF - 3.0 }, 'glass', { proud: 0.05, flat: true });
  for (const s of [-1, 1]) {
    const gx = doorX + s * (Math.min(w * 0.32, 5.2));
    if (Math.abs(gx) + 1.5 < hw - 0.8 && (rec === 0 || Math.abs(gx - doorX) > 4.2)) {
      k.panel(gMain, '+z', { x: gx, y: 0.75, w: 2.2, h: GF - 1.6 }, 'glass_shop', { proud: 0.05, flat: !near });
    }
  }
  if (shade === 'canopy') {
    k.box([doorX, 2.85, hd + 0.68], [5.4, 0.22, 1.36], 'metal_dark', { lod: 1, solid: false, name: 'entrance canopy' });
  } else if (shade === 'awning') {
    k.wedge([doorX, 2.65, hd + 0.62], [4.4, 0.48, 1.24], 'awning', { lod: 1 });
  }
  if (near && rec > 1.0) {
    for (const s of [-1, 1]) {
      k.box([doorX + s * 2.2, 0, hd - 0.55], [1.1, 0.48, 0.55], 'concrete', { lod: 0, solid: false, name: 'planter' });
      k.box([doorX + s * 2.2, 0.48, hd - 0.55], [0.9, 0.3, 0.38], 'grass', { lod: 0, solid: false, name: 'shrubs' });
    }
  }
  k.door(gMain, '-z', { x: flip * (w / 2 - 2.2), w: 1.0, h: 2.2, anchor: 'back_door', frame: null });
  // Side ground windows (high residential utility/lobby windows)
  for (const face of ['+x', '-x']) {
    const fW = gMain.size[2];
    if (fW >= 10) {
      for (const ox of [-fW * 0.25, fW * 0.25]) {
        k.panel(gMain, face, { x: ox, y: 1.4, w: 1.8, h: 1.3 }, 'glass_dark', { proud: 0.05, flat: true });
      }
    }
  }
  if (signKind === 'board') {
    k.sign(gMain, '+z', { x: doorX, y: GF - 0.55, w: 4.8, h: 0.42 });
  } else if (signKind === 'plaque' && rec === 0) {
    k.panel(gMain, '+z', { x: doorX + 1.9, y: 1.35, w: 0.45, h: 0.6 }, 'trim', { proud: 0.08, lod: 0, flat: true });
  }

  // ---- 2. Helper: residential facade with balconies & windows (triangle-budgeted) ----
  const dressFace = (box, face, rows, balc = true) => {
    if (!mid) return;
    const fW = face[1] === 'z' ? box.size[0] : box.size[2], H = box.size[1];
    if (fW < 5) return;
    const cols = Math.max(2, Math.min(5, Math.round((fW - 1.6) / 4.2)));
    const span = fW - 1.8, pitch = span / cols;
    const winW = Math.min(2.1, pitch * 0.58);
    // Vertical glass bays (1 flat panel per column = 2 tris * cols)
    for (let c = 0; c < cols; c++) {
      const cx = -span / 2 + (c + 0.5) * pitch;
      k.panel(box, face, { x: cx, y: 0.35, w: winW, h: H - 0.7 }, 'glass', { proud: 0.03, flat: true, lod: 1 });
    }
    // Horizontal floor bands across glass bays (1 flat panel per floor)
    const fStep = near ? 1 : 2;
    for (let r = 1; r < rows; r += fStep) {
      k.panel(box, face, { x: 0, y: r * FH - 0.3, w: span + 0.2, h: 0.6 }, wallSlot, { proud: 0.06, flat: true, lod: 1 });
    }
    // Balconies! (the unmistakable signature of residential towers)
    if (!balc) return;
    const [bx, by, bz] = box.at, [bw, , bd] = box.size;
    const s = face[0] === '+' ? 1 : -1;
    const skipBack = [face[0] === '+' ? '-' + face[1] : '+' + face[1]];
    const bStep = near ? 1 : 2;
    const placeBalc = (cxLocal, wLocal, r, depth = 1.05) => {
      const ySlab = by + r * FH - 0.14;
      const scorched = dmg >= 2 && d01(`balc:${face}:${r}:${cxLocal.toFixed(1)}`) < (dmg === 3 ? 0.30 : 0.16);
      const pos = face[1] === 'z'
        ? [bx + s * cxLocal, ySlab, bz + s * (bd / 2 + depth / 2)]
        : [bx + s * (bw / 2 + depth / 2), ySlab, bz - s * cxLocal];
      const sz = face[1] === 'z' ? [wLocal, 0.16, depth] : [depth, 0.16, wLocal];
      k.box(pos, sz, scorched ? 'soot' : 'concrete', { lod: 1, solid: false, skip: skipBack, name: 'balcony' });
      if (near) {
        if (scorched && d01(`rail:${face}:${r}:${cxLocal.toFixed(1)}`) < 0.70) {
          // Broken/missing balcony railing on damaged floor
          const rw = wLocal * 0.42;
          const rPos = face[1] === 'z'
            ? [bx + s * (cxLocal - wLocal * 0.25), ySlab + 0.16, bz + s * (bd / 2 + depth - 0.04)]
            : [bx + s * (bw / 2 + depth - 0.04), ySlab + 0.16, bz - s * (cxLocal - wLocal * 0.25)];
          const rSz = face[1] === 'z' ? [rw, 0.9, 0.07] : [0.07, 0.9, rw];
          k.box(rPos, rSz, 'metal_dark', { lod: 0, solid: false, skip: ['-y'], name: 'balcony rail' });
        } else {
          const rPos = face[1] === 'z'
            ? [bx + s * cxLocal, ySlab + 0.16, bz + s * (bd / 2 + depth - 0.04)]
            : [bx + s * (bw / 2 + depth - 0.04), ySlab + 0.16, bz - s * cxLocal];
          const rSz = face[1] === 'z' ? [wLocal, 0.9, 0.07] : [0.07, 0.9, wLocal];
          k.box(rPos, rSz, railSlot, { lod: 0, solid: false, skip: ['-y'], name: 'balcony rail' });
        }
      }
    };
    if (style === 'ribbon_condo' || balcPattern === 'band') {
      const bwBand = fW - 1.6;
      for (let r = 1; r < rows; r += (near ? 2 : 3)) placeBalc(0, bwBand, r, 0.95);
    } else {
      for (let r = 1; r < rows; r += bStep) {
        for (let c = 0; c < cols; c++) {
          if (balcPattern === 'checker' && (c + r + a) % 2 === 1) continue;
          if (balcPattern === 'cols' && (c + a) % 2 === 1) continue;
          const cx = -span / 2 + (c + 0.5) * pitch;
          placeBalc(cx, Math.min(pitch - 0.55, 2.8), r, 1.0);
        }
      }
    }
  };

  // ---- 3. Tower Massing ----
  let terraces = []; // { cx, cz, w, d, y }
  let topDeck = null;

  if (massing === 'podium_slab') {
    const pf = 2;
    const pod = k.box([0, GF, 0], [w - 0.6, pf * FH, d - 0.6], baseSlot, { name: 'podium upper', skip: ['-y'] });
    for (const f of ['+z', '-z', '+x', '-x']) dressFace(pod, f, pf, false);
    const sf = upFloors - pf;
    const sw = Math.max(12, w - 3.6), sd = Math.max(11, d - 3.6);
    const shaft = k.box([0, Y(pf), 0], [sw, sf * FH, sd], wallSlot, { name: 'tower slab', skip: ['-y'] });
    for (const f of ['+z', '-z']) dressFace(shaft, f, sf, true);
    for (const f of ['+x', '-x']) dressFace(shaft, f, sf, sd >= 14);
    terraces.push({ cx: 0, cz: 0, w: w - 0.6, d: d - 0.6, y: Y(pf), innerW: sw, innerD: sd });
    topDeck = { cx: 0, cz: 0, w: sw, d: sd, y: Y(upFloors) };
  } else if (massing === 'stepped_terrace') {
    const f1 = Math.round(upFloors * 0.55), f2 = Math.round(upFloors * 0.27), f3 = upFloors - f1 - f2;
    const b1 = k.box([0, GF, 0], [w - 1.2, f1 * FH, d - 1.2], wallSlot, { name: 'tier 1', skip: ['-y'] });
    const b2 = k.box([flip * 1.2, Y(f1), -0.6], [w - 4.4, f2 * FH, d - 3.8], altSlot, { name: 'tier 2', skip: ['-y'] });
    const b3 = k.box([flip * 2.2, Y(f1 + f2), -1.0], [w - 7.6, f3 * FH, d - 6.4], wallSlot, { name: 'tier 3', skip: ['-y'] });
    for (const f of ['+z', '-z']) { dressFace(b1, f, f1, true); dressFace(b2, f, f2, true); dressFace(b3, f, f3, true); }
    for (const f of ['+x', '-x']) { dressFace(b1, f, f1, false); dressFace(b2, f, f2, false); dressFace(b3, f, f3, false); }
    terraces.push({ cx: 0, cz: 0, w: w - 1.2, d: d - 1.2, y: Y(f1), innerW: w - 4.4, innerD: d - 3.8 });
    topDeck = { cx: flip * 2.2, cz: -1.0, w: w - 7.6, d: d - 6.4, y: Y(upFloors) };
  } else if (massing === 'h_wing') {
    // Central core + two flanking wings with balconies
    const cw = Math.max(5.5, Math.round(w * 0.24)), wingW = (w - cw - 1.2) / 2;
    const fWing = upFloors - 2;
    const core = k.box([0, GF, 0], [cw, upFloors * FH, d - 3.6], baseSlot, { name: 'elevator core', skip: ['-y'] });
    const wL = k.box([-(cw / 2 + wingW / 2), GF, 0], [wingW, fWing * FH, d - 1.4], wallSlot, { name: 'wing L', skip: ['-y'] });
    const wR = k.box([cw / 2 + wingW / 2, GF, 0], [wingW, fWing * FH, d - 1.4], wallSlot, { name: 'wing R', skip: ['-y'] });
    for (const f of ['+z', '-z']) {
      dressFace(wL, f, fWing, true); dressFace(wR, f, fWing, true);
      k.panel(core, f, { x: 0, y: 0.6, w: Math.min(2.2, cw - 1.4), h: upFloors * FH - 1.2 }, 'glass_dark', { proud: 0.05, flat: true, lod: 1 });
    }
    dressFace(wL, '-x', fWing, true);
    dressFace(wR, '+x', fWing, true);
    topDeck = { cx: 0, cz: 0, w: cw, d: d - 3.6, y: Y(upFloors) };
  } else if (massing === 'offset_twin') {
    const fA = upFloors, fB = Math.max(10, upFloors - (3 + (a % 4)));
    const wA = Math.round((w - 1.2) * 0.52), wB = w - 1.2 - wA;
    const cxA = flip * ((w - 1.2) / 2 - wA / 2), cxB = -flip * ((w - 1.2) / 2 - wB / 2);
    const bA = k.box([cxA, GF, 0.8], [wA, fA * FH, d - 2.6], wallSlot, { name: 'block A', skip: ['-y'] });
    const bB = k.box([cxB, GF, -0.8], [wB, fB * FH, d - 2.6], altSlot, { name: 'block B', skip: ['-y'] });
    for (const f of ['+z', '-z']) { dressFace(bA, f, fA, true); dressFace(bB, f, fB, true); }
    dressFace(bA, flip > 0 ? '+x' : '-x', fA, false);
    dressFace(bB, flip > 0 ? '-x' : '+x', fB, false);
    k.box([cxB, Y(fB), -0.8], [wB + 0.3, 0.5, d - 2.3], 'trim', { solid: false, name: 'wing B parapet' });
    topDeck = { cx: cxA, cz: 0.8, w: wA, d: d - 2.6, y: Y(fA) };
  } else {
    // chamfer_condo: chamfered octagon residential tower
    const sw = w - 2.0, sd = d - 2.0, ch = Math.min(3.4, sw * 0.2, sd * 0.2), hwS = sw / 2, hdS = sd / 2;
    const poly = [
      [-hwS + ch, -hdS], [hwS - ch, -hdS], [hwS, -hdS + ch], [hwS, hdS - ch],
      [hwS - ch, hdS], [-hwS + ch, hdS], [-hwS, hdS - ch], [-hwS, -hdS + ch],
    ];
    const sH = upFloors * FH;
    const shaft = k.poly(poly, GF, sH, wallSlot, { name: 'chamfer condo' });
    if (mid) {
      const step = near ? 1 : 2;
      for (let ei = 0; ei < shaft.pts.length; ei++) {
        const A = shaft.pts[ei], B = shaft.pts[(ei + 1) % shaft.pts.length];
        const edgeLen = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (edgeLen < 1.8) continue;
        const gw = edgeLen - 0.9;
        k.onEdge(shaft, ei, { x: 0, y: 0.4, w: gw, h: sH - 0.8 }, 'glass', { proud: 0.03, flat: true, lod: 1 });
        for (let r = 1; r < upFloors; r += step) {
          k.onEdge(shaft, ei, { x: 0, y: r * FH - 0.22, w: gw + 0.12, h: 0.44 }, wallSlot, { proud: 0.06, flat: true, lod: 1 });
        }
      }
    }
    topDeck = { cx: 0, cz: 0, w: sw - 2 * ch, d: sd - 2 * ch, y: Y(upFloors) };
  }

  // ---- 4. Terrace railings & Roof amenities ----
  for (const tr of terraces) {
    if (near) {
      k.box([tr.cx, tr.y, tr.cz + tr.d / 2 - 0.15], [tr.w - 0.4, 0.95, 0.07], railSlot, { lod: 0, solid: false, skip: ['-y'], name: 'terrace rail' });
      k.box([tr.cx - tr.w / 2 + 0.6, tr.y, tr.cz + tr.d / 2 - 0.6], [1.4, 0.42, 0.55], 'concrete', { lod: 0, solid: false, name: 'terrace planter' });
      k.box([tr.cx - tr.w / 2 + 0.6, tr.y + 0.42, tr.cz + tr.d / 2 - 0.6], [1.2, 0.28, 0.38], 'grass', { lod: 0, solid: false, name: 'terrace grass' });
    }
  }
  const { cx, cz, w: rw, d: rd, y: ry } = topDeck;
  if (dmg >= 3 && rw >= 8 && rd >= 8) {
    const cutW = Math.min(4.0, rw * 0.34), cutD = Math.min(3.6, rd * 0.34);
    k.box([cx - cutW / 2, ry, cz], [rw + 0.4 - cutW, 0.8, rd + 0.4], 'trim', { solid: false, name: 'roof parapet' });
    k.box([cx + rw / 2 + 0.2 - cutW / 2, ry, cz - cutD / 2], [cutW, 0.8, rd + 0.4 - cutD], 'trim', { solid: false, name: 'roof parapet', skip: ['-x'] });
    k.box([cx + rw / 2 - cutW / 2, ry + 0.04, cz + rd / 2 - cutD / 2], [cutW - 0.1, 0.22, cutD - 0.1], 'concrete', { lod: 1, solid: false, name: 'collapsed slab' });
    for (let i = 0; i < 3; i++) k.limb([cx + rw / 2 - cutW, ry + 0.26, cz + rd / 2 - 0.6 - i * 0.8], [cx + rw / 2 - cutW + 0.6, ry + 0.55 + (i % 2) * 0.2, cz + rd / 2 - 0.6 - i * 0.8], 0.025, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'exposed rebar' });
  } else {
    k.box([cx, ry, cz], [rw + 0.4, 0.8, rd + 0.4], 'trim', { solid: false, name: 'roof parapet' });
  }
  k.box([cx, ry + 0.8, cz], [rw - 0.6, 0.06, rd - 0.6], 'roof_flat', { lod: 1, solid: false, skip: ['-y', '+x', '-x', '+z', '-z'], name: 'roof deck' });
  const dy = ry + 0.86;
  if (rw >= 6 && rd >= 6) {
    k.box([cx - rw * 0.2, dy, cz - rd * 0.15], [Math.min(4.2, rw * 0.35), 2.7, Math.min(4.2, rd * 0.35)], altSlot, { lod: 1, solid: false, skip: ['-y'], name: 'stair bulkhead' });
    if (roofKind === 'tank' && mid) {
      const tx = cx + rw * 0.22, tz = cz + rd * 0.18;
      for (const [ix, iz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box([tx + ix * 0.7, dy, tz + iz * 0.7], [0.14, 1.1, 0.14], 'metal_dark', { lod: 0, solid: false, skip: ['-y', '+y'] });
      k.cyl([tx, dy + 1.1, tz], 1.1, 2.0, dmg >= 3 ? 'soot' : 'wood', { lod: 1, seg: 8, name: 'water tank' });
      k.cyl([tx, dy + 3.1, tz], 1.2, 0.7, 'metal_dark', { rTop: 0, lod: 1, seg: 8, name: 'tank roof' });
    } else if (roofKind === 'pergola' && mid) {
      const px = cx + rw * 0.16, pz = cz + rd * 0.18, pw = Math.min(5.0, rw * 0.4), pd = Math.min(4.0, rd * 0.35);
      for (const [ix, iz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box([px + ix * (pw / 2 - 0.15), dy, pz + iz * (pd / 2 - 0.15)], [0.16, 2.4, 0.16], 'wood', { lod: 1, solid: false, skip: ['-y', '+y'] });
      k.box([px, dy + 2.4, pz], [pw + 0.2, 0.16, pd + 0.2], dmg >= 3 ? 'soot' : 'wood', { lod: 1, solid: false, name: 'roof pergola' });
    } else if (roofKind === 'penthouse') {
      k.box([cx + rw * 0.1, dy, cz + rd * 0.1], [Math.min(6.5, rw * 0.55), 2.8, Math.min(5.5, rd * 0.48)], dmg >= 3 ? 'screen_off' : 'glass_shop', { lod: 1, solid: false, skip: ['-y'], name: 'roof penthouse' });
      k.box([cx + rw * 0.1, dy + 2.8, cz + rd * 0.1], [Math.min(7.2, rw * 0.62), 0.22, Math.min(6.2, rd * 0.54)], 'trim', { lod: 1, solid: false, name: 'penthouse roof' });
    } else if (near) {
      for (let i = -1; i <= 1; i++) k.box([cx + i * 1.8, dy, cz + rd * 0.22], [1.2, 0.85, 0.9], 'metal', { lod: 0, solid: false, name: 'hvac unit' });
    }
    if (dmg >= 3) k.limb([cx - rw * 0.2, dy + 2.7, cz - rd * 0.15], [cx - rw * 0.2 + 0.65, dy + 5.2, cz - rd * 0.15 + 0.35], 0.08, 'metal_dark', { seg: 6, lod: 0, name: 'aerial' });
    else k.cyl([cx - rw * 0.2, dy + 2.7, cz - rd * 0.15], 0.08, 2.8, 'metal_dark', { seg: 6, lod: 0, name: 'aerial' });
  }
}
