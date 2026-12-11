// Downtown office / mixed-use mid-rise, 5–12 floors: the tall filler that stands above the 2–4 floor shop rows.
// A FAMILY, not a template. The seed picks, in this order:
//   1. a STYLE — six whole compositions: stone (base · shaft · crown, pilasters), deco (piers and window strips, stepped
//      top), glass (curtain wall), loft (brick warehouse, big barred windows), brutal (concrete, deep ribs / egg-crate /
//      punched), slab (postwar ribbon windows);
//   2. a MASSING — podium + set-back tower, stepped upper floors, lower wing, end / centre tower 1–3 floors above the
//      roof, round corner drum (k.cyl), light court (U plan); a plain block is 1 in 6 at most;
//   3. the crown (cornice, mansard, pavilions, ziggurat, needle, fins, plant screen, floating slab, butterfly, hat…),
//      the lobby (flush / recessed bay with planters / arcade behind piers), lobby and floor heights, colours, roof plant
//      (machine room, water tank, cooling towers, air units), aerial, blank billboard or painted hoarding, fire escape,
//      canopy and sign kind (a written name on 1 in 5).
// Each city has its own mix of styles (p.city). The back has the staff door and a loading door (anchor 'loading').
// Windows are budgeted (NEAR_WIN / MID_WIN): a 12-floor corner building must still fit 2 500 / 600 triangles, so big
// faces get flat glass near and one strip per column across the district.

export const meta = {
  id: 'office_midrise',
  kit: 1,
  group: 'building',
  title: 'Downtown office / mixed-use mid-rise',
  status: 'approved',
  author: 'agent-office',
  serves: ['office'],
  zones: ['downtown', 'commercial'],
  params: {
    w: { min: 14, max: 30, step: 2 },          // frontage along the street (X)
    d: { min: 16, max: 24, step: 2 },          // depth (Z)
    floors: { min: 5, max: 12 },               // ground floor (lobby + shops) + floors - 1 office floors
    corner: { bool: true },                    // true = the +X side also faces a street
    corner_l: { bool: true },                  // true = the -X side also faces a street
    open_r: { bool: true },                    // true = the +X side is exposed to open space (alley, parking, plaza)
    open_l: { bool: true },                    // true = the -X side is exposed to open space
  },
  defaults: { w: 20, d: 20, floors: 8, corner: false, corner_l: false, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'back_door', 'loading'],
  signs: ['name'],                             // most seeds have none
  samples: [
    { name: '8 floors, 20 m', w: 20, d: 20, floors: 8, seed: 25 },
    { name: 'corner, 12 floors, 22 m', w: 22, d: 24, floors: 12, corner: true, seed: 4 },
    { name: '5 floors, 14 m', w: 14, d: 16, floors: 5, open_r: true, seed: 22 },
    { name: '10 floors, 18 m', w: 18, d: 22, floors: 10, open_l: true, seed: 6 },
    { name: '6 floors, 16 m', w: 16, d: 18, floors: 6, seed: 48 },
    { name: 'corner, 9 floors, 16 m', w: 16, d: 20, floors: 9, corner: true, seed: 16 },
    { name: 'open sides, 9 floors, 20 m', w: 20, d: 20, floors: 9, open_r: true, open_l: true, seed: 12 },
  ],
};

const STYLES = ['stone', 'deco', 'glass', 'loft', 'brutal', 'slab'];
const CITY_MIX = {                                       // how often each style appears in each city
  ALD: { stone: 4, loft: 2, deco: 1, slab: 1 },
  IRV: { loft: 4, stone: 2, brutal: 2, deco: 1, slab: 1 },
  SLT: { deco: 3, stone: 2, slab: 2, glass: 1 },
  BEL: { deco: 3, glass: 3, stone: 2, slab: 2, brutal: 1, loft: 1 },
  KES: { glass: 3, slab: 3, brutal: 3, deco: 1 },
  THW: { loft: 3, stone: 3, slab: 1, brutal: 1 },
};
const MASSING = {
  stone: ['court', 'tower', 'podium', 'drum', 'wing', 'block'],          // a plain block is the exception, 1 in 6 at most
  deco: ['stepped', 'tower', 'podium', 'drum', 'wing', 'stepped'],
  glass: ['podium', 'drum', 'wing', 'stepped', 'podium', 'block'],
  loft: ['court', 'tower', 'wing', 'stepped', 'wing', 'block'],
  brutal: ['tower', 'podium', 'wing', 'stepped', 'tower', 'block'],
  slab: ['podium', 'wing', 'tower', 'stepped', 'podium', 'block'],
};
const CROWNS = {
  stone: ['cornice', 'mansard', 'pavilions', 'parapet'],
  deco: ['ziggurat', 'needle', 'fins'],
  glass: ['screen', 'floating slab', 'parapet'],
  loft: ['parapet', 'stepped gable', 'cornice'],
  brutal: ['overhang', 'parapet', 'screen'],
  slab: ['floating slab', 'butterfly', 'parapet'],
};
const LOBBY = {
  stone: ['flush', 'recess', 'arcade', 'flush'], deco: ['flush', 'recess', 'recess'], glass: ['recess', 'arcade', 'flush'],
  loft: ['flush', 'flush', 'recess'], brutal: ['arcade', 'arcade', 'recess'], slab: ['arcade', 'recess', 'flush'],
};
const BASE = {
  stone: ['wall_c', 'wall_c', 'wall_b'], deco: ['wall_c', 'trim', 'wall_a'], glass: ['wall_c', 'metal_dark', 'concrete'],
  loft: ['wall_c', 'wall_a', 'wall_a'], brutal: ['concrete', 'concrete', 'wall_c'], slab: ['wall_c', 'wall_b', 'concrete'],
};
const LIM = 48;                                          // more windows than this on one face = strips at mid distance
const NEAR_WIN = 1150, MID_WIN = 190;                    // triangles the windows of one building may take (near / mid)

export function build(k, p) {
  const { w, d, floors, corner, corner_l, open_r, open_l, city } = p, near = k.lod === 0, hw = w / 2, hd = d / 2;
  const dmg = p.damage?.level ? Math.min(3, Math.max(0, p.damage.level | 0)) : 0;
  const dSeed = p.damage?.seed ?? p.seed ?? 1;
  const d01 = (s) => { let h = 0x811c9dc5 ^ dSeed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0) / 4294967296; };

  // ---- 0. every seeded choice first, in a fixed order: the same building at every LOD ----
  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const massing = k.pick(MASSING[style], 'massing');
  const comp = k.int(0, 2, 'composition');
  const crown = k.pick(CROWNS[style], 'crown');
  const GF = k.pick([4.2, 4.8, 5.4], 'lobby height'), FH = k.pick([3.2, 3.4, 3.7], 'floor height');
  const lobby = k.pick(LOBBY[style], 'lobby');
  const baseSlot = k.pick(BASE[style], 'base');
  const two = k.chance(0.5, 'two-tone');
  const cap = k.pick(['pyramid', 'flat', 'lantern'], 'tower cap');
  const plant = k.pick(['penthouse', 'tank', 'units', 'cooling', 'penthouse', 'bare'], 'roof plant');
  const aerial = k.pick(['mast', 'lattice', 'dishes', 'none', 'none'], 'aerial');
  const billboard = k.chance(0.3, 'billboard');
  const escape = k.pick(['back', 'side', 'front', 'front', 'none'], 'fire escape');
  const shade = k.pick(['canopy', 'canopy', 'awning', 'slab', 'none'], 'canopy');
  const signKind = k.pick(['board', 'band', 'blade', 'plaque', 'none'], 'sign');   // a written name on 1 building in 5
  const sxPick = k.chance(0.5) ? 1 : -1, doorPick = k.int(0, 2), a = k.int(0, 99), b = k.int(0, 99), c = k.int(0, 99), e = k.int(0, 99);

  // the building is designed with its "feature" (tower, drum, main block) on canonical +X and mirrored by sx
  const sx = (corner && !corner_l && (massing === 'tower' || massing === 'drum')) ? 1
    : (corner_l && !corner && (massing === 'tower' || massing === 'drum')) ? -1 : sxPick;
  const U = floors - 1, Y = (f) => GF + f * FH;          // U office floors; Y(f) = the floor line f above the ground floor
  const W_A = style === 'brutal' ? (e % 3 ? 'concrete' : 'wall_a') : 'wall_a', W_B = two ? 'wall_b' : W_A;
  const glassy = style === 'glass' || style === 'slab' || style === 'brutal';
  const F = (f) => (sx > 0 || f[1] !== 'x' ? f : f[0] === '+' ? '-x' : '+x');
  const B = (x0, x1, y0, y1, z0, z1, slot, o = {}) => k.box([(sx * (x0 + x1)) / 2, y0, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], slot, { ...o, skip: (o.skip || []).map(F) });
  // a box hanging `out` metres in front of a face of another box (x along the face like k.panel, y above the box bottom)
  const hang = (box, face, x, y, out, [sa, sh, st], slot, o) => {
    const [cx, by, cz] = box.at, [bw, , bd] = box.size, s = face[0] === '+' ? 1 : -1;
    return face[1] === 'z' ? k.box([cx + s * x, by + y, cz + s * (bd / 2 + out)], [sa, sh, st], slot, o) : k.box([cx + s * (bw / 2 + out), by + y, cz - s * x], [st, sh, sa], slot, o);
  };
  const pan = (fr, x, y, pw, ph, slot, proud, o = {}) => k.panel(fr.box, fr.face, { x: fr.cx + x, y, w: pw, h: ph }, slot, { proud, lod: o.lod ?? 1, flat: o.flat ?? !near });

  // ---- 1. the ground floor: lobby + shops. flush / a recessed lobby bay / an arcade behind piers ----
  const drum = massing === 'drum', R = drum ? 3 + (a % 3) * 0.5 : 0;
  const tw = Math.min(5 + (a % 3), Math.floor(w * 0.4)), tz = 6 + (b % 3), midTower = massing === 'tower' && (style === 'deco' || style === 'stone') && w >= 18 && e % 2 === 0 && !corner && !corner_l;
  const g0 = -hw, g1 = hw - R, gW = g1 - g0, rec = lobby === 'flush' ? 0 : lobby === 'recess' ? 1.6 : 2.2;
  const bayW = Math.min(gW - 3.4, 5 + doorPick);
  let doorC = massing === 'tower' ? (midTower ? 0 : hw - tw / 2) : doorPick === 0 ? (g0 + g1) / 2 : g0 + gW * (doorPick === 1 ? 0.3 : 0.68);
  doorC = Math.max(g0 + 1.7 + bayW / 2, Math.min(g1 - 1.7 - bayW / 2, doorC));
  const bx0 = lobby === 'arcade' ? g0 + 0.9 : doorC - bayW / 2, bx1 = lobby === 'arcade' ? g1 - 0.9 : doorC + bayW / 2;
  const gTop = ['block', 'podium', 'stepped', 'court', 'drum'].includes(massing) ? ['+y'] : [];   // hidden under the floors above
  const gmain = B(g0, g1, 0, GF, -hd, hd - rec, baseSlot, { name: 'ground floor', skip: [...(rec > 1.3 ? ['+y'] : gTop), ...(drum ? ['+x'] : [])] });
  const gboxes = [gmain];
  let beam = null, blockL = null, blockR = null;
  if (rec) {
    blockL = B(g0, bx0, 0, GF, hd - rec, hd, baseSlot, { name: 'ground floor', skip: ['-z', ...gTop] });
    blockR = B(bx1, g1, 0, GF, hd - rec, hd, baseSlot, { name: 'ground floor', skip: ['-z', ...gTop, ...(drum ? ['+x'] : [])] });
    beam = B(bx0, bx1, GF - 0.6, GF, hd - rec, hd, two ? 'trim' : baseSlot, { name: 'lobby beam', solid: false, skip: ['-z', '+x', '-x', ...gTop] });
    if (lobby === 'arcade') {
      const n = Math.max(2, Math.round((bx1 - bx0) / 4.4));
      for (let i = 1; i < n; i++) {
        const x = sx * (bx0 + (i * (bx1 - bx0)) / n);
        if (glassy) k.cyl([x, 0, hd - 0.45], 0.34, GF - 0.6, 'concrete', { lod: 1, seg: 8, name: 'column' });
        else k.box([x, 0, hd - 0.42], [0.72, GF - 0.6, 0.72], baseSlot, { lod: 1, solid: false, name: 'pier', skip: ['+y'] });
      }
    }
  }
  if (drum) {
    gboxes.push(B(g1, hw, 0, GF, -hd, hd - R, baseSlot, { name: 'ground floor', skip: ['+y', '-x', '+z'] }));
    k.cyl([sx * g1, 0, hd - R], R + 0.1, GF, baseSlot, { lod: 1, seg: 12, name: 'drum base' });
    k.cyl([sx * g1, 0.6, hd - R], R + 0.16, GF - 1.8, 'glass_shop', { lod: 0, seg: 12, name: 'drum shop glass' });
  }

  // ---- 2. the volumes above (lod 2: the far silhouette) ----
  const vols = [];
  const V = (x0, x1, z0, z1, f0, f1, slot, o = {}) => {
    const box = B(x0, x1, Y(f0), Y(f1), z0, z1, slot, { name: o.name || 'floors', skip: ['-y', ...(o.skip || [])] });
    const v = { front: true, ...o, box, x0: Math.min(sx * x0, sx * x1), x1: Math.max(sx * x0, sx * x1), z0, z1, f0, f1, rows: f1 - f0, slot };
    vols.push(v); return v;
  };
  let collapseNotch = null;
  const Vcrown = (x0, x1, z0, z1, f0, f1, slot, o = {}) => {
    const rw = x1 - x0, rd = z1 - z0;
    const ok = dmg >= 3 && (f1 - f0) >= 3 && rw >= 10 && rd >= 10 && ['parapet', 'cornice', 'fins', 'stepped gable', 'screen', 'floating slab', 'overhang'].includes(crown);
    if (!ok) return V(x0, x1, z0, z1, f0, f1, slot, { roof: 'crown', top: true, ...o });
    const cutW = Math.min(4.8, Math.max(3.2, Math.round(rw * 0.30 * 10) / 10));
    const cutD = Math.min(4.4, Math.max(3.0, Math.round(rd * 0.28 * 10) / 10));
    const main = V(x0, x1, z0, z1, f0, f1 - 1, slot, { ...o, roof: null, top: false, skip: [...(o.skip || []), '+y'] });
    const sideV = V(x0, x1 - cutW, z0, z1, f1 - 1, f1, slot, { roof: 'rim parapet', top: true, name: 'top side', skip: o.skip });
    const backV = V(x1 - cutW, x1, z0, z1 - cutD, f1 - 1, f1, slot, { roof: 'rim parapet', top: true, front: false, name: 'top back', skip: ['-x', ...(o.skip || [])] });
    collapseNotch = { x0: x1 - cutW, x1, z0: z1 - cutD, z1, y0: Y(f1 - 1), main, sideV, backV, cutW, cutD };
    return sideV;
  };
  const podSlot = baseSlot.startsWith('wall') ? baseSlot : W_B;
  let roofMain, wingRows = 0;
  const tight = massing === 'tower' || drum ? 1 : 2;      // lod of the small crown pieces: the far budget is 90 triangles
  if (massing === 'block') {
    if ((style === 'stone' || style === 'loft') && e % 3 === 0 && U >= 5) {   // a two-storey base
      V(-hw, hw, -hd, hd, 0, 1, podSlot, { roof: null, skip: ['+y'] });
      roofMain = Vcrown(-hw, hw, -hd, hd, 1, U, W_A);
    } else roofMain = Vcrown(-hw, hw, -hd, hd, 0, U, W_A);
  } else if (massing === 'podium') {
    const pf = Math.max(1, Math.min(1 + (a % 3), U - 3)), zf = 2 + (b % 3), xs = 2 + (c % 2), xo = e % 2 ? xs : 0;
    V(-hw, hw, -hd, hd, 0, pf, podSlot, { roof: 'terrace', name: 'podium' });
    roofMain = Vcrown(-hw + xo, hw - xs, -hd, hd - zf, pf, U, W_A, { name: 'tower' });
  } else if (massing === 'stepped') {
    const n2 = U - 1, n1 = Math.max(1, U - 2 - (a % 2) - (U > 8 ? 1 : 0)), s = Math.min(1.6 + (b % 3) * 0.4, w / 9), so = e % 2 || style === 'deco' ? 1 : 0;
    V(-hw, hw, -hd, hd, 0, n1, W_A, { roof: 'terrace' });
    V(-hw + so * s, hw - s, -hd, hd - s, n1, n2, W_A, { roof: 'terrace' });
    roofMain = Vcrown(-hw + so * 2 * s, hw - 2 * s, -hd, hd - 2 * s, n2, U, W_B);
  } else if (massing === 'wing') {
    const mw = Math.round(w * (0.56 + (a % 3) * 0.07)), wz = c % 2 ? 1.2 : 0;
    wingRows = Math.max(1, Math.min(U - 2, Math.round(U * [0.35, 0.5, 0.65][b % 3])));
    roofMain = Vcrown(hw - mw, hw, -hd, hd, 0, U, W_A);
    V(-hw, hw - mw, -hd, hd - wz, 0, wingRows, W_B, { roof: 'rim', name: 'wing', skip: ['+x'], wing: true });
  } else if (massing === 'tower') {
    const ex = 1 + (c % 3), TS = style === 'brutal' ? W_A : W_B;   // the tower stands 1–3 floors above the roof
    if (midTower) {
      roofMain = V(-hw, -tw / 2, -hd, hd - 0.5, 0, U, W_A, { roof: 'rim', top: true, skip: ['+x'] });
      V(tw / 2, hw, -hd, hd - 0.5, 0, U, W_A, { roof: 'rim', top: true, skip: ['-x'] });
      V(-tw / 2, tw / 2, -hd, hd - tz, 0, U, W_A, { roof: 'deck', front: false, skip: ['+x', '-x', '+z'] });
      V(-tw / 2, tw / 2, hd - tz, hd, 0, U + ex, TS, { roof: 'cap', top: true, tower: true, name: 'tower' });
    } else {
      roofMain = V(-hw, hw - tw, -hd, hd - 0.5, 0, U, W_A, { roof: 'crown', top: true, skip: ['+x'] });
      V(hw - tw, hw, -hd, hd - tz, 0, U, W_A, { roof: 'deck', front: false, skip: ['-x', '+z'] });
      V(hw - tw, hw, hd - tz, hd, 0, U + ex, TS, { roof: 'cap', top: true, tower: true, name: 'tower' });
    }
  } else if (massing === 'drum') {
    roofMain = V(g0, g1, -hd, hd, 0, U, W_A, { roof: 'crown', top: true, skip: ['+x'] });
    V(g1, hw, -hd, hd - R, 0, U, W_A, { roof: 'deck', front: false, skip: ['-x', '+z'] });
  } else {                                               // court: a U plan over a podium
    const pf = Math.min(1 + (a % 2), U - 2), cz = 4 + (b % 3), cw = Math.max(4, Math.round(w * 0.3)), low = c % 2;
    V(-hw, hw, -hd, hd, 0, pf, podSlot, { roof: 'deck', name: 'podium' });
    roofMain = V(-hw, hw, -hd, hd - cz, pf, U, W_A, { roof: 'crown', top: true, front: [-cw / 2, cw / 2], name: 'bar' });
    V(-hw, -cw / 2, hd - cz, hd, pf, U - low, W_B, { roof: 'rim', top: true, skip: ['-z'] });
    V(cw / 2, hw, hd - cz, hd, pf, U, W_B, { roof: 'rim', top: true, skip: ['-z'] });
  }
  if (collapseNotch) {
    const { x0, x1, z0, z1, y0, sideV, backV, cutW, cutD } = collapseNotch;
    const scx = sx * ((x0 + x1) / 2), scz = (z0 + z1) / 2;
    k.box([scx, y0 - 0.14, scz], [cutW - 0.08, 0.22, cutD - 0.08], 'concrete', { lod: 1, solid: false, name: 'collapsed slab' });
    k.box([scx - sx * (cutW * 0.12), y0 + 0.08, scz - 0.1], [cutW * 0.52, 0.22, cutD * 0.44], 'wall_c', { lod: 1, solid: false, rotY: sx * 12, name: 'rubble block' });
    k.panel(sideV.box, F('+x'), { x: (F('+x') === '+x' ? -1 : 1) * (sideV.box.size[2] / 2 - cutD / 2), y: 0.04, w: cutD - 0.16, h: FH - 0.12 }, 'soot', { proud: 0.03, flat: true, lod: 1 });
    k.panel(backV.box, '+z', { x: 0, y: 0.04, w: cutW - 0.16, h: FH - 0.12 }, 'soot', { proud: 0.03, flat: true, lod: 1 });
    const edgeX = sx * x0;
    for (let i = 0; i < 4; i++) {
      const rz = z1 - 0.35 - i * ((cutD - 0.7) / 3);
      k.limb([edgeX - sx * 0.05, y0 + 0.12, rz], [edgeX + sx * (0.48 + (i % 2) * 0.22), y0 + 0.28 + (i % 3) * 0.12, rz], 0.025, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'exposed rebar' });
    }
    for (let i = 0; i < 3; i++) {
      const rx = scx + (i - 1) * (cutW * 0.26);
      k.limb([rx, y0 + 0.04, z0 + 0.05], [rx + (i - 1) * 0.1, y0 + 0.26, z0 + 0.55], 0.024, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'exposed rebar' });
    }
  }
  if (drum) {                                            // the round corner: one cylinder from the pavement to above the roof
    const top = Y(U) + [1.2, FH, 2 * FH][b % 3], dx = sx * g1, dz = hd - R;
    k.cyl([dx, 0, dz], R, top, W_B, { seg: k.lod === 2 ? 6 : 12, name: 'corner drum' });
    k.cyl([dx, GF + 0.5, dz], R + 0.05, top - GF - 1.0, 'glass', { lod: 1, seg: 12, name: 'drum glass' });
    for (let f = 0; f <= U; f++) k.cyl([dx, Y(f) - 0.45, dz], R + 0.1, 1.3, W_B, { lod: 0, seg: 10, name: 'drum spandrel' });
    if (cap === 'pyramid') k.cyl([dx, top, dz], R + 0.3, 2.2 + (c % 3) * 0.6, 'roof_pitch', { rTop: 0, seg: k.lod === 2 ? 6 : 12, name: 'drum cone' });
    else if (cap === 'lantern') {
      k.cyl([dx, top, dz], R * 0.55, 2.4, 'glass', { lod: 1, seg: 10, name: 'lantern' });
      k.cyl([dx, top + 2.4, dz], R * 0.55 + 0.3, 1.4, 'roof_pitch', { rTop: 0, lod: 1, seg: 10 });
    } else {
      k.cyl([dx, top, dz], R + 0.35, 0.35, 'trim', { lod: 1, seg: 12, name: 'drum lip' });
      k.box([dx, top + 0.35, dz], [0.12, 3.2, 0.12], 'metal_dark', { lod: 0, solid: false, name: 'flagpole' });
    }
  }

  // ---- 3. the facades ----
  const FR = (v, face, o = {}) => {
    const along = face[1] === 'z' ? v.box.size[0] : v.box.size[2], r = Array.isArray(o.range) ? o.range : null;
    return { box: v.box, face, v, cx: r ? (r[0] + r[1]) / 2 - v.box.at[0] : 0, W: r ? r[1] - r[0] : along, rows: o.rows ?? v.rows, f0: v.f0, top: !!v.top };
  };
  let nb = (drum ? 350 : 0) + (escape !== 'none' ? 150 : 0), mb = 0;   // window triangles spent so far (near / mid)
  function grid(fr, S, o = {}) {                         // punched windows; S = { w, h, y0 (sill), per (metres of wall per window) }
    const m = o.margin ?? 0.8, span = fr.W - 2 * m, r0 = o.r0 || 0, rows = fr.rows - r0, mat = o.mat || 'glass';
    const cols = Math.max(1, Math.min(Math.round(span / S.per), Math.floor(span / (S.w + 0.5)))), pitch = span / cols, n = cols * Math.max(rows, 0);
    const X = (col) => -fr.W / 2 + m + (col + 0.5) * pitch, ok = rows > 0 && span >= S.w + 0.3, strips = k.lod === 1 && (n > LIM || mb + 2 * n > MID_WIN);
    const deep = near && !o.flat && n <= 30 && nb + 12 * n <= NEAR_WIN * 0.55, frame = o.frame && nb + (deep ? 12 : 4) * n <= NEAR_WIN;
    if (ok) { nb += n * ((deep ? 10 : 2) + (frame ? 2 : 0)); mb += strips ? 2 * cols : 2 * n; }
    if (ok && strips) for (let col = 0; col < cols; col++) pan(fr, X(col), r0 * FH + S.y0, S.w, (rows - 1) * FH + S.h, mat, 0.06, { flat: true });
    else if (ok) for (let r = r0; r < fr.rows; r++) for (let col = 0; col < cols; col++) {
      if (o.skip && o.skip(col, r)) continue;
      if (frame) pan(fr, X(col), r * FH + S.y0 - 0.1, S.w + 0.2, S.h + 0.2, o.frame, 0.03, { lod: 0, flat: true });
      pan(fr, X(col), r * FH + S.y0, S.w, S.h, mat, 0.06, { flat: !deep });
    }
    return { cols, pitch, X, strips, n, ok };
  }
  const frontUnits = (fr, g, S) => {                      // a few window air units on a street front
    if (!near || !g.ok || fr.face !== '+z' || e % 2 || fr.rows < 2) return;
    const seen = new Set();
    for (let i = 0; i < 3; i++) {
      const col = (b + i * 5) % g.cols, r = (a + i * 3) % (fr.rows - 1);
      if (seen.has(col + ':' + r)) continue;
      seen.add(col + ':' + r);
      hang(fr.box, fr.face, fr.cx + g.X(col), r * FH + S.y0 - 0.02, 0.26, [Math.min(0.75, S.w - 0.2), 0.42, 0.5], 'metal', { lod: 0, solid: false, name: 'air unit' });
    }
  };
  const DRESS = {
    stone(fr) {                                          // punched windows between pilasters, string courses, arched top row
      const S = [{ w: 1.1, h: 1.9, y0: 0.8, per: 2.8 }, { w: 1.0, h: 1.7, y0: 0.9, per: 2.3 }, { w: 1.3, h: 1.7, y0: 0.9, per: 3.2 }][comp], H = fr.rows * FH;
      const last = fr.rows - 1, arched = comp === 2 && fr.top && fr.rows > 1;
      const g = grid(fr, S, { frame: 'trim', skip: arched ? (col, r) => r === last : null });
      if (arched && g.ok && !g.strips) mb += 6 * g.cols;
      if (arched && g.ok && !g.strips) for (let col = 0; col < g.cols; col++) k.arch(fr.box, fr.face, { x: fr.cx + g.X(col), y: last * FH + S.y0, w: S.w, h: S.h + 0.35 }, 'glass', { proud: 0.06, flat: true });
      frontUnits(fr, g, S);
      for (const s of [-1, 1]) pan(fr, s * (fr.W / 2 - 0.36), 0, 0.6, H, 'wall_b', 0.15);
      if (comp === 1) for (let i = 2; i < g.cols; i += 2) pan(fr, -fr.W / 2 + 0.8 + i * g.pitch, 0, 0.4, H, 'wall_b', 0.13);
      if (fr.f0 === 0 && fr.rows > 2) pan(fr, 0, FH - 0.14, fr.W - 0.3, 0.26, 'trim', 0.1);
      if (fr.top && fr.rows > 3) pan(fr, 0, H - FH - 0.14, fr.W - 0.3, 0.26, 'trim', 0.1);
    },
    deco(fr) {                                           // piers the whole height, glass strips with spandrels between
      const H = fr.rows * FH, pw = comp === 1 ? 0.9 : 0.5, e0 = pw / 2 + 0.05, cols = Math.max(1, Math.round((fr.W - 2 * e0) / (comp === 1 ? 3.3 : 2.6))), pitch = (fr.W - 2 * e0) / cols;
      const up = !fr.top ? 0 : crown === 'fins' ? 1.6 : 0.4, sw = pitch - pw - 0.5, strips = comp !== 2 || (k.lod === 1 && (cols * fr.rows > LIM || mb + 2 * cols * fr.rows > MID_WIN));
      mb += strips ? 2 * cols : 2 * cols * fr.rows;
      for (let i = 0; i <= cols; i++) pan(fr, -fr.W / 2 + e0 + i * pitch, 0, pw, H + up, comp === 1 ? 'wall_b' : 'trim', 0.24);
      for (let col = 0; col < cols; col++) {
        const x = -fr.W / 2 + e0 + (col + 0.5) * pitch;
        if (strips) pan(fr, x, 0.8, sw, H - 1.4, 'glass', 0.05, { flat: true });
        else for (let r = 0; r < fr.rows; r++) pan(fr, x, r * FH + 0.85, sw, 1.9, 'glass', 0.06, { flat: true });
        if (comp !== 2) for (let r = 1; r < fr.rows; r++) pan(fr, x, r * FH - 0.45, sw, 1.2, comp === 0 ? 'wall_b' : 'glass_dark', 0.09, { lod: 0, flat: true });
      }
      if (fr.top) pan(fr, 0, H - 0.42, fr.W - 0.2, 0.3, 'accent', 0.12, { flat: true });
    },
    glass(fr) {                                          // curtain wall: grid, bands or fins
      const H = fr.rows * FH, fin = comp === 2, n = Math.max(2, Math.round(fr.W / (fin ? 1.5 : 2.1)));
      if (comp === 1) {
        pan(fr, 0, 0.2, fr.W - 0.3, H - 0.4, 'glass_dark', 0.04, { flat: true });
        for (let r = 0; r < fr.rows; r++) pan(fr, 0, r * FH + 0.95, fr.W - 0.3, FH - 1.35, 'glass', 0.06, { flat: true });
      } else {
        pan(fr, 0, 0.2, fr.W - 0.3, H - 0.4, 'glass', 0.05, { flat: true });
        for (let r = 1; r < fr.rows; r++) pan(fr, 0, r * FH - 0.3, fr.W - 0.3, 0.6, 'glass_dark', 0.07, { flat: true });
      }
      for (let i = fin ? 0 : 1; i <= (fin ? n : n - 1); i++) {
        if (dmg >= 2 && d01(`fin:${i}:${H}`) < 0.20) continue;
        pan(fr, -fr.W / 2 + 0.1 + i * ((fr.W - 0.2) / n), 0.1, fin ? 0.14 : 0.07, H - 0.2, fin ? 'trim' : 'metal', fin ? 0.4 : 0.1, { lod: fin ? 1 : 0, flat: fin ? !near : true });
      }
    },
    loft(fr) {                                           // big factory windows with glazing bars between brick piers
      const S = { w: 2.2, h: 2.1, y0: 0.75, per: 3.6 }, H = fr.rows * FH, last = fr.rows - 1, arched = comp === 2 && fr.top && fr.rows > 1;
      const g = grid(fr, S, { margin: 0.7, frame: 'trim', skip: arched ? (col, r) => r === last : null });
      if (!g.ok) return;
      frontUnits(fr, g, S);
      if (arched && !g.strips) for (let col = 0; col < g.cols; col++) k.arch(fr.box, fr.face, { x: fr.cx + g.X(col), y: last * FH + S.y0, w: S.w, h: S.h + 0.3 }, 'glass', { proud: 0.06, flat: true });
      const bars = near && g.n <= 60 && nb + 4 * g.n <= NEAR_WIN;
      if (bars) nb += 4 * g.n;
      if (bars) for (let r = 0; r < fr.rows - (arched ? 1 : 0); r++) for (let col = 0; col < g.cols; col++) {
        pan(fr, g.X(col), r * FH + S.y0 - 0.02, 0.08, S.h + 0.04, 'trim', 0.09, { lod: 0, flat: true });
        pan(fr, g.X(col), r * FH + S.y0 + S.h * 0.6, S.w + 0.04, 0.08, 'trim', 0.1, { lod: 0, flat: true });
      }
      if (comp !== 1) for (let i = 0; i <= g.cols; i++) pan(fr, -fr.W / 2 + 0.7 + i * g.pitch + (i === 0 ? -0.37 : i === g.cols ? 0.37 : 0), 0, i === 0 || i === g.cols ? 0.6 : 0.5, H, 'wall_c', 0.14);
      else for (let r = 0; r < fr.rows; r++) pan(fr, 0, r * FH + 2.96, fr.W - 0.2, 0.2, 'trim', 0.09, { flat: true });
    },
    brutal(fr) {                                         // concrete: deep ribs / an egg-crate / small punched windows
      const H = fr.rows * FH, wall = fr.v.slot;
      if (comp === 0) {
        const n = Math.max(2, Math.round(fr.W / 2.7));
        for (let r = 0; r < fr.rows; r++) pan(fr, 0, r * FH + 1.0, fr.W - 0.6, FH - 1.7, 'glass_dark', 0.05, { flat: true });
        for (let i = 0; i <= n; i++) pan(fr, -fr.W / 2 + 0.26 + i * ((fr.W - 0.52) / n), 0, 0.46, H, wall, 0.5);
      } else if (comp === 1) {
        const n = Math.max(1, Math.round(fr.W / 3.4));
        pan(fr, 0, 0.3, fr.W - 0.5, H - 0.6, 'glass_dark', 0.05, { flat: true });
        for (let r = 0; r <= fr.rows; r++) pan(fr, 0, Math.min(Math.max(r * FH - 0.3, 0), H - 0.6), fr.W - 0.1, 0.6, wall, 0.45);
        for (let i = 0; i <= n; i++) pan(fr, -fr.W / 2 + 0.2 + i * ((fr.W - 0.4) / n), 0.02, 0.36, H - 0.05, wall, 0.4);
      } else {
        const sd = fr.face === '+z' ? -sx : 1;
        grid(fr, { w: 1.3, h: 1.3, y0: 1.1, per: 3.4 }, { margin: 2.0, mat: 'glass_dark', skip: (col, r) => (col * 5 + r * 3 + a) % 6 === 0 });
        pan(fr, sd * (fr.W / 2 - 1.0), 0.6, 0.7, H - 1.2, 'glass_dark', 0.05, { flat: true });
        for (let r = 1; r < fr.rows; r++) pan(fr, 0, r * FH - 0.07, fr.W - 0.1, 0.14, 'wall_c', 0.03, { lod: 0, flat: true });
      }
    },
    slab(fr) {                                           // postwar: ribbon windows, spandrels, eyebrows, a blank stair bay
      const H = fr.rows * FH, sd = fr.face === '+z' ? -sx : 1, stair = comp === 2 && fr.W > 9 ? 2.8 : 0, rw = fr.W - 0.7 - stair, rx = (-sd * stair) / 2, n = Math.max(2, Math.round(rw / 1.9));
      for (let r = 0; r < fr.rows; r++) {
        pan(fr, rx, r * FH + 1.0, rw, 1.55, 'glass', 0.06, { flat: true });
        if (comp === 1) pan(fr, rx, r * FH + 0.1, rw, 0.82, two ? 'accent' : 'wall_b', 0.05, { flat: true });
        if (comp === 0) pan(fr, rx, r * FH + 2.62, rw + 0.3, 0.14, 'trim', 0.4);
        if (stair) pan(fr, sd * (fr.W / 2 - 1.55), r * FH + 1.5, 0.7, 1.4, 'glass_dark', 0.06, { flat: true });
      }
      for (let i = 1; i < n; i++) pan(fr, rx - rw / 2 + i * (rw / n), 0.9, 0.08, H - 1.4, 'trim', 0.09, { lod: 0, flat: true });
    },
  };
  function dress(fr) {
    if (fr.v.tower && style === 'brutal') {              // a blank service core with one slit
      pan(fr, 0, 0.8, 0.7, fr.rows * FH - 1.6, 'glass_dark', 0.05, { flat: true });
      return;
    }
    if (fr.v.tower && fr.face === '+z' && (style === 'stone' || style === 'deco') && fr.rows > 2) {   // a round window in the top storey
      fr.rows -= 1;
      const r = Math.min(1.1, FH / 2 - 0.5);
      k.disc(fr.box, fr.face, { x: 0, y: (fr.rows + 0.5) * FH, r: r + 0.22 }, 'trim', { proud: 0.07 });
      k.disc(fr.box, fr.face, { x: 0, y: (fr.rows + 0.5) * FH, r }, 'glass_dark', { proud: 0.11 });
    }
    DRESS[style](fr);
  }
  function backDress(fr) {
    if (style === 'glass' || style === 'slab') { for (let r = 0; r < fr.rows; r++) pan(fr, 0, r * FH + 1.0, fr.W - 1.6, 1.4, 'glass', 0.06, { flat: true }); return null; }
    return grid(fr, { w: 1.0, h: 1.3, y0: 1.1, per: style === 'brutal' ? 4.2 : 3.4 }, { mat: style === 'brutal' ? 'glass_dark' : 'glass', flat: true });
  }
  function lightDress(fr, r0) {                          // an inner recessed/setback side
    if (style === 'brutal' || fr.W < 4) return;
    if (style === 'glass') pan(fr, 0, r0 * FH + 0.3, fr.W - 1.0, (fr.rows - r0) * FH - 0.6, 'glass', 0.05, { flat: true });
    else if (k.lod <= 1) grid(fr, { w: 1.0, h: 1.4, y0: 1.0, per: 4.0 }, { r0, flat: true, margin: 1.0 });
  }
  const hoardingSide = (!billboard && e % 3 === 1 && roofMain.rows >= 4)
    ? (Math.abs(roofMain.x0 + hw) < 0.01 && !corner_l && !open_l ? '-x' : Math.abs(roofMain.x1 - hw) < 0.01 && !corner && !open_r ? '+x' : null)
    : null;
  function sideBands(fr, r0, rows, H) {                   // corner pilasters + floor string courses (keeps top edge crisp)
    const y0 = r0 * FH;
    if (fr.W >= 6) for (const end of [-1, 1]) pan(fr, end * (fr.W / 2 - 0.34), y0, 0.5, H, two ? 'wall_b' : 'trim', 0.08, { flat: true });
    if (fr.f0 === 0 && r0 === 0) pan(fr, 0, 0.04, fr.W - 1.3, 0.22, 'trim', 0.06, { flat: true });
    if (fr.top && rows >= 2) pan(fr, 0, fr.rows * FH - 0.3, fr.W - 1.3, 0.24, 'trim', 0.06, { flat: true });
  }
  function openDress(fr, r0) {                           // exposed outer side (facing alley, parking, plaza, yard)
    const rows = fr.rows - r0, H = rows * FH;
    if (rows <= 0 || fr.W < 4.5) return;
    sideBands(fr, r0, rows, H);
    if (style === 'glass') {
      const gw = fr.W - 2.4;
      if (gw >= 3) {
        pan(fr, 0, r0 * FH + 0.35, gw, H - 0.7, 'glass', 0.05, { flat: true });
        for (let r = r0 + 1; r < fr.rows; r++) pan(fr, 0, r * FH - 0.28, gw, 0.5, 'glass_dark', 0.07, { flat: true });
        if (near) {
          const n = Math.max(2, Math.round(gw / 2.6));
          for (let i = 1; i < n; i++) pan(fr, -gw / 2 + i * (gw / n), r0 * FH + 0.35, 0.08, H - 0.7, 'metal_dark', 0.09, { lod: 0, flat: true });
        }
      }
      return;
    }
    if (style === 'slab') {
      // horizontal spandrel/eyebrow rhythm matching the front + punched bays + vertical stair glass slot
      const stairX = fr.W >= 10 ? (fr.face === '+x' ? -1 : 1) * (fr.W / 2 - 1.9) : 0;
      if (stairX) {
        pan(fr, stairX, r0 * FH + 0.55, 1.05, H - 1.1, 'glass_dark', 0.05, { flat: true });
        if (near) for (let r = r0 + 1; r < fr.rows; r++) pan(fr, stairX, r * FH - 0.06, 1.08, 0.12, 'trim', 0.07, { lod: 0, flat: true });
      }
      const mL = stairX < 0 ? 3.2 : 1.5, mR = stairX > 0 ? 3.2 : 1.5, span = fr.W - mL - mR;
      if (span >= 2.2) {
        const cols = Math.max(1, Math.min(3, Math.round(span / 4.2))), pitch = span / cols, strips = k.lod === 1 && (cols * rows > 18 || mb + 2 * cols * rows > MID_WIN);
        mb += strips ? 2 * cols : 2 * cols * rows;
        for (let c = 0; c < cols; c++) {
          const wx = -fr.W / 2 + mL + (c + 0.5) * pitch;
          if (strips) pan(fr, wx, r0 * FH + 0.95, 1.45, (rows - 1) * FH + 1.4, 'glass', 0.055, { flat: true });
          else for (let r = r0; r < fr.rows; r++) pan(fr, wx, r * FH + 0.95, 1.45, 1.4, 'glass', 0.055, { flat: true });
        }
      }
      if (near) for (let r = r0 + 1; r < fr.rows; r++) pan(fr, 0, r * FH - 0.1, fr.W - 1.4, 0.16, two ? 'wall_b' : 'trim', 0.04, { lod: 0, flat: true });
      return;
    }
    if (style === 'brutal') {
      pan(fr, 0, r0 * FH + 0.7, 0.95, H - 1.4, 'glass_dark', 0.05, { flat: true });
      const n = Math.max(2, Math.round((fr.W - 2.2) / 4.0));
      for (let i = 1; i < n; i++) {
        const px = -fr.W / 2 + 1.1 + i * ((fr.W - 2.2) / n);
        if (Math.abs(px) > 0.95) pan(fr, px, r0 * FH + 0.3, 0.38, H - 0.6, fr.v.slot, 0.14, { flat: !near });
      }
      if (near) for (let r = r0 + 1; r < fr.rows; r++) pan(fr, 0, r * FH - 0.08, fr.W - 1.3, 0.16, 'wall_c', 0.04, { lod: 0, flat: true });
      return;
    }
    if (style === 'deco') {
      const cols = Math.max(1, Math.min(3, Math.round((fr.W - 2.6) / 3.8))), pitch = (fr.W - 2.6) / cols;
      for (let c = 0; c < cols; c++) {
        const x = -fr.W / 2 + 1.3 + (c + 0.5) * pitch;
        pan(fr, x, r0 * FH + 0.7, Math.min(1.3, pitch - 0.8), H - 1.4, 'glass', 0.05, { flat: true });
      }
      for (let i = 1; i < cols; i++) pan(fr, -fr.W / 2 + 1.3 + i * pitch, r0 * FH + 0.1, 0.42, H - 0.2, 'trim', 0.1, { flat: true });
      return;
    }
    // stone / loft: framed punched windows (collapses to strips at mid distance if budget tight)
    grid(fr, { w: 1.05, h: 1.45, y0: 0.95, per: 4.1 }, { r0, margin: 1.6, frame: near ? 'trim' : null, flat: true });
    if (near && fr.rows - r0 >= 3) hang(fr.box, fr.face, fr.cx, r0 * FH + 0.92, 0.24, [0.7, 0.4, 0.48], 'metal', { lod: 0, solid: false, name: 'side air unit' });
  }
  function partyDress(fr, r0) {                          // unmarked side (<= 0.08 m proud; clean framing if visible)
    const rows = fr.rows - r0, H = rows * FH;
    if (rows <= 0 || fr.W < 4.5) return;
    sideBands(fr, r0, rows, H);
    const hasHoarding = hoardingSide === fr.face && fr.v === roofMain;
    if (!hasHoarding && H >= 5 && fr.W >= 7) {
      const bayW = Math.min(fr.W - 3.2, fr.W * 0.62);
      pan(fr, 0, r0 * FH + 0.65, bayW, H - 1.3, two ? 'wall_b' : 'concrete', 0.025, { flat: true });
    }
    if (near && !hasHoarding && rows >= 3) {
      for (let r = r0 + 2; r < fr.rows; r += 2) pan(fr, 0, r * FH - 0.07, fr.W - 1.5, 0.14, 'trim', 0.04, { lod: 0, flat: true });
    }
  }
  let backGrid = null, backVol = null;
  for (const v of vols) {
    if (v.front) dress(FR(v, '+z', { range: v.front }));
    if (v.z0 < -hd + 0.01) {
      const g = backDress(FR(v, '-z'));
      if (v.f0 === 0 && (!backVol || v.box.size[0] > backVol.box.size[0])) { backVol = v; backGrid = g; }
    }
    for (const s of ['+x', '-x']) {
      const edge = s === '+x' ? v.x1 : v.x0;
      const outer = s === '+x' ? edge > hw - 0.01 : edge < -hw + 0.01;
      const street = (s === '+x' && corner && edge > hw - 4.5) || (s === '-x' && corner_l && edge < -hw + 4.5);
      const open = (s === '+x' && open_r && edge > hw - 4.5) || (s === '-x' && open_l && edge < -hw + 4.5);
      let r0 = 0;
      for (const n of vols) if (n !== v && Math.abs((s === '+x' ? n.x0 : n.x1) - edge) < 0.01 && Math.min(n.z1, v.z1) - Math.max(n.z0, v.z0) > 1) r0 = Math.max(r0, n.f1 - v.f0);
      if (r0 >= v.rows) continue;
      const fr = FR(v, s);
      if (street && r0 === 0) dress(fr);
      else if (street || open) openDress(fr, r0);
      else if (!outer) lightDress(fr, r0);
      else partyDress(fr, r0);
    }
  }

  if (hoardingSide) {  // a blank painted hoarding high on an exposed/party wall — never letters
    const D = roofMain.box.size[2], H = roofMain.rows * FH;
    k.panel(roofMain.box, hoardingSide, { x: 0, y: H - 2 * FH - 0.5, w: Math.min(9, D * 0.5) + 0.4, h: 2 * FH - 0.4 }, 'trim', { proud: 0.045, flat: true, lod: 0 });
    k.panel(roofMain.box, hoardingSide, { x: 0, y: H - 2 * FH - 0.3, w: Math.min(9, D * 0.5), h: 2 * FH - 0.8 }, 'sign', { proud: 0.07, flat: true });
  }

  // ---- 4. the ground floor fronts: lobby door, shop bays, canopy, sign ----
  const shopGlass = style === 'brutal' ? 'glass_dark' : 'glass_shop', bayTop = GF - 1.2;
  function bays(box, x0, x1) {                           // shop windows between two offsets on a +z face
    const sw = x1 - x0;
    if (sw < 1.8) return;
    const n = Math.max(1, Math.round(sw / 3.6)), bw = sw / n - 0.6, front = box.at[2] + box.size[2] / 2;
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * (sw / n);
      if (style === 'stone' && comp === 2) {
        k.arch(box, '+z', { x, y: 0.2, w: bw + 0.24, h: bayTop - 0.08 }, 'trim', { proud: 0.03, lod: 0, flat: true });
        k.arch(box, '+z', { x, y: 0.3, w: bw, h: bayTop - 0.3 }, shopGlass, { proud: 0.06 });
      } else {
        const y = style === 'glass' ? 0.15 : 0.5;
        k.panel(box, '+z', { x, y: y - 0.1, w: bw + 0.2, h: bayTop - y + 0.2 }, glassy ? 'metal_dark' : 'trim', { proud: 0.03, lod: 0, flat: true });
        k.panel(box, '+z', { x, y, w: bw, h: bayTop - y }, shopGlass, { proud: 0.06, flat: !near });
        if (bw > 2.4) k.panel(box, '+z', { x, y: y - 0.04, w: 0.08, h: bayTop - y + 0.08 }, glassy ? 'metal_dark' : 'trim', { proud: 0.09, lod: 0, flat: true });
        if (style === 'loft') k.panel(box, '+z', { x, y: bayTop - 0.85, w: bw + 0.04, h: 0.08 }, 'trim', { proud: 0.1, lod: 0, flat: true });
      }
      if (shade === 'awning' && lobby !== 'arcade') k.wedge([box.at[0] + x, bayTop + 0.05, front + 0.6], [bw + 0.3, 0.42, 1.2], 'awning', { lod: 1 });
    }
  }
  const gx = (xc) => sx * xc - gmain.at[0], dX = gx(doorC), half = lobby === 'recess' ? bayW / 2 : 2.7;
  k.door(gmain, '+z', { x: dX, w: 1.8, h: 2.4, mat: glassy ? 'glass_dark' : 'door', frame: glassy ? 'metal_dark' : 'trim' });
  for (const s of [-1, 1]) k.panel(gmain, '+z', { x: dX + s * 1.62, y: 0.2, w: 1.0, h: bayTop - 0.2 }, 'glass', { proud: 0.05, flat: !near });
  if (bayTop > 3.0) k.panel(gmain, '+z', { x: dX, y: 2.62, w: 2.0, h: bayTop - 2.62 }, 'glass', { proud: 0.05, flat: true });
  if (lobby === 'recess') {
    bays(blockL, -blockL.size[0] / 2 + 0.4, blockL.size[0] / 2 - 0.4);
    bays(blockR, -blockR.size[0] / 2 + 0.4, blockR.size[0] / 2 - 0.4);
    for (const s of [-1, 1]) {                           // planters in the lobby bay
      k.box([sx * doorC + s * (bayW / 2 - 0.75), 0, hd - 0.55], [1.1, 0.5, 0.6], 'concrete', { lod: 0, solid: false, name: 'planter' });
      k.box([sx * doorC + s * (bayW / 2 - 0.75), 0.5, hd - 0.55], [0.9, 0.35, 0.4], 'grass', { lod: 0, solid: false, name: 'planter' });
    }
  } else {
    const lo = -gW / 2 + (lobby === 'arcade' ? 1.2 : 0.5), hi = gW / 2 - (lobby === 'arcade' ? 1.2 : 0.5);
    bays(gmain, lo, dX - half - 0.3);
    bays(gmain, dX + half + 0.3, hi);
  }
  if (lobby === 'arcade' && near) {                       // a bench and a bin under the arcade
    const bxr = Math.max(bx0 + 1.6, Math.min(bx1 - 1.6, doorC + (doorC > (g0 + g1) / 2 ? -4.2 : 4.2)));
    k.box([sx * bxr, 0, hd - rec + 0.45], [1.7, 0.46, 0.5], 'wood', { lod: 0, solid: false, name: 'bench' });
    k.cyl([sx * bxr + 1.5, 0, hd - rec + 0.4], 0.27, 0.85, 'metal_dark', { lod: 0, seg: 8, name: 'bin' });
  }
  const canopySlot = style === 'brutal' || style === 'slab' ? 'concrete' : two ? 'accent' : 'metal_dark';
  if (lobby === 'flush') {
    if (shade === 'canopy') k.box([sx * doorC, 3.0, hd + 0.72], [4.8, 0.22, 1.4], canopySlot, { lod: 1, solid: false, name: 'lobby canopy' });
    else if (shade === 'awning') k.wedge([sx * doorC, 2.75, hd + 0.66], [3.2, 0.5, 1.3], 'awning', { lod: 1 });
    else if (shade === 'slab') k.box([sx * (g0 + g1) / 2, GF - 1.08, hd + 0.66], [gW - 1.0, 0.26, 1.3], 'concrete', { lod: 1, solid: false, name: 'canopy slab' });
    for (const s of [-1, 1]) k.box([sx * doorC + s * 1.25, 2.7, hd + 0.12], [0.16, 0.3, 0.16], 'sign', { lod: 0, solid: false, name: 'wall lamp' });
  } else if (lobby === 'recess' && shade !== 'none') {
    k.box([sx * doorC, GF - 0.78, hd + 0.52], [bayW + 0.8, 0.16, 1.0], canopySlot, { lod: 1, solid: false, name: 'lobby canopy' });
  }
  for (const g of gboxes) {                              // side ground floors: corner shop glass or exposed service bays
    for (const s of ['+x', '-x']) {
      const atEdge = s === '+x' ? g.at[0] + g.size[0] / 2 > hw - 0.01 : g.at[0] - g.size[0] / 2 < -hw + 0.01;
      if (!atEdge || g.size[2] < 5) continue;
      const isCorner = s === '+x' ? corner : corner_l, isOpen = s === '+x' ? open_r : open_l;
      if (isCorner) {
        const sw = g.size[2] - 2.4;
        k.panel(g, s, { x: 0, y: 0.4, w: sw + 0.2, h: bayTop - 0.3 }, glassy ? 'metal_dark' : 'trim', { proud: 0.03, lod: 0, flat: true });
        k.panel(g, s, { x: 0, y: 0.5, w: sw, h: bayTop - 0.5 }, shopGlass, { proud: 0.06, flat: !near });
        if (near) {
          const m = Math.max(2, Math.round(sw / 3.2));
          for (let i = 1; i < m; i++) k.panel(g, s, { x: -sw / 2 + i * (sw / m), y: 0.46, w: 0.08, h: bayTop - 0.42 }, glassy ? 'metal_dark' : 'trim', { proud: 0.085, lod: 0, flat: true });
        }
      } else if (isOpen && g === gmain) {
        const sw = g.size[2], sideSign = s === '+x' ? 1 : -1;
        // side service door + high clerestory windows + utility box so exposed ground walls don't look blank
        const doorOff = -sideSign * (sw / 2 - 2.3);
        k.panel(g, s, { x: doorOff, y: 0, w: 1.05, h: 2.2 }, 'metal_dark', { proud: 0.05, flat: !near });
        if (near) k.panel(g, s, { x: doorOff + sideSign * 0.95, y: 1.15, w: 0.48, h: 0.68 }, 'metal', { proud: 0.07, lod: 0, flat: true });
        const winSpan = sw - 5.2, nw = Math.min(3, Math.floor(winSpan / 3.4));
        for (let i = 0; i < nw; i++) {
          const wx = sideSign * (1.0 + (i - (nw - 1) / 2) * 3.0);
          k.panel(g, s, { x: wx, y: GF - 1.65, w: 1.7, h: 0.95 }, 'trim', { proud: 0.03, lod: 0, flat: true });
          k.panel(g, s, { x: wx, y: GF - 1.6, w: 1.55, h: 0.85 }, 'glass_dark', { proud: 0.06, flat: true });
        }
      }
    }
  }
  const v0 = vols.find((v) => v.front === true && v.f0 === 0) || vols[0];
  if (signKind === 'board') {
    if (beam) k.sign(beam, '+z', { x: lobby === 'arcade' ? sx * doorC - beam.at[0] : 0, y: 0.08, w: Math.min(beam.size[0] - 0.6, 6), h: 0.44 });
    else k.sign(gmain, '+z', { x: dX, y: GF - 0.72, w: 5.2, h: 0.46 });
  } else if (signKind === 'band') {                      // a blank fascia, no letters
    if (beam) k.panel(beam, '+z', { x: 0, y: 0.08, w: beam.size[0] - 0.3, h: 0.44 }, 'accent', { proud: 0.05, flat: !near });
    else k.panel(gmain, '+z', { x: 0, y: GF - 0.72, w: gW - 0.6, h: 0.46 }, 'accent', { proud: 0.05, flat: !near });
  } else if (signKind === 'blade') {                     // a blank vertical blade on the corner of the front
    hang(v0.box, '+z', sx * (v0.box.size[0] / 2 - 0.9), 0.7, 0.55, [0.22, Math.min(5.2, v0.rows * FH - 1.2), 0.9], 'accent', { lod: 1, solid: false, name: 'blade sign' });
  } else if (signKind === 'plaque' && lobby !== 'arcade') {
    k.panel(gmain, '+z', { x: dX + (lobby === 'recess' ? Math.min(2.7, bayW / 2 - 0.3) : 2.72), y: 1.35, w: 0.4, h: 0.6 }, 'trim', { proud: 0.1, lod: 0 });
  }

  // ---- 5. the back: staff door, loading door, air units ----
  k.door(gmain, '-z', { x: gW / 2 - 1.7, w: 1.0, h: 2.2, anchor: 'back_door', frame: null });
  const loadX = -(gW / 2 - 3.4);
  k.door(gmain, '-z', { x: loadX, w: 3.0, h: 3.2, mat: 'metal', anchor: 'loading', frame: null });
  for (let i = 1; i < 4; i++) k.panel(gmain, '-z', { x: loadX, y: i * 0.8 - 0.03, w: 2.9, h: 0.06 }, 'metal_dark', { proud: 0.09, lod: 0, flat: true });
  hang(gmain, '-z', loadX, 3.45, 0.55, [3.8, 0.14, 1.1], 'metal_dark', { lod: 1, solid: false, name: 'loading canopy' });
  hang(gmain, '-z', gW / 2 - 1.7, 2.6, 0.1, [0.16, 0.26, 0.16], 'sign', { lod: 0, solid: false, name: 'wall lamp' });
  const unitsAt = new Set();
  if (backGrid && backGrid.ok && !glassy) for (let i = 0; i < 4; i++) {
    const col = (a + i * 3) % backGrid.cols, r = (b + i * 2) % backVol.rows;
    if (unitsAt.has(col + ':' + r)) continue;
    unitsAt.add(col + ':' + r);
    hang(backVol.box, '-z', backGrid.X(col), r * FH + 0.72, 0.26, [0.7, 0.4, 0.5], 'metal', { lod: 0, solid: false, name: 'air unit' });
  }

  // ---- 6. fire escape ----
  function fireEscape(box, face, x, ra, rb) {
    for (let r = ra; r < rb; r++) {
      const y = r * FH + 0.3, s = (r - ra) % 2 ? 1 : -1;
      hang(box, face, x, y, 0.5, [2.8, 0.08, 1.0], 'metal_dark', { lod: 0, solid: false, name: 'fire escape' });
      hang(box, face, x, y + 0.08, 0.97, [2.8, 0.9, 0.05], 'metal_dark', { lod: 0, solid: false, skip: ['-y'], name: 'fire escape rail' });
      if (r > ra) hang(box, face, x + s * 0.9, y - FH + 0.08, 0.7, [0.45, FH - 0.08, 0.06], 'metal_dark', { lod: 0, solid: false, skip: ['-y', '+y'], name: 'fire ladder' });
    }
    if (rb > ra) hang(box, face, x + 0.9, ra * FH + 0.3 - 1.9, 0.7, [0.45, 1.9, 0.06], 'metal_dark', { lod: 0, solid: false, skip: ['+y'], name: 'drop ladder' });
  }
  const feMain = collapseNotch ? collapseNotch.main : roofMain;
  if (escape === 'front' && (style === 'loft' || style === 'stone' || style === 'slab') && v0.box.size[0] >= 9 && !collapseNotch) fireEscape(v0.box, '+z', -sx * (v0.box.size[0] / 2 - 2.4), 0, Math.min(v0.rows, 8));
  else if (escape === 'side' && massing === 'wing' && feMain.rows - wingRows >= 2) fireEscape(feMain.box, F('-x'), 0, wingRows + 1, Math.min(feMain.rows, wingRows + 8));
  else if (escape === 'side' && massing === 'podium' && feMain.rows >= 2) fireEscape(feMain.box, F('+x'), 0, 1, Math.min(feMain.rows, 8));
  else if (escape === 'side' && (corner || open_r) && backVol && backVol.x1 > hw - 0.01) fireEscape(backVol.box, '+x', backVol.box.size[2] / 2 - 2.6, 0, Math.min(backVol.rows, 8));
  else if (escape === 'side' && (corner_l || open_l) && backVol && backVol.x0 < -hw + 0.01) fireEscape(backVol.box, '-x', -(backVol.box.size[2] / 2 - 2.6), 0, Math.min(backVol.rows, 8));
  else if (escape !== 'none' && backVol) fireEscape(backVol.box, '-z', -(backVol.box.size[0] / 2 - 2.6) * (loadX < 0 ? 1 : -1), 0, Math.min(backVol.rows, 8));

  // ---- 7. roofs: the crown on the main volume, parapets / terraces / caps on the others ----
  function roofOf(v) {
    const y = Y(v.f1), W = v.x1 - v.x0, D = v.z1 - v.z0, cx = (v.x0 + v.x1) / 2, cz = (v.z0 + v.z1) / 2;
    const deck = (inset, yy, lod = 2) => k.box([cx, yy, cz], [W - 2 * inset, 0.06, D - 2 * inset], 'roof_flat', { lod, solid: false, name: 'roof deck', skip: ['-y', '+x', '-x', '+z', '-z'] });
    const rim = (h, lod = 2) => k.box([cx, y, cz], [W, h, D], v.slot, { lod, solid: false, name: 'parapet', skip: ['-y'] });
    const P = (inset, yy, flat = true) => ({ x0: v.x0 + inset, x1: v.x1 - inset, z0: v.z0 + inset, z1: v.z1 - inset, y: yy, flat });
    let kind = v.roof === 'crown' ? crown : v.roof;
    if (kind === 'rim') kind = ['cornice', 'pavilions', 'mansard'].includes(crown) ? 'rim cornice' : 'rim parapet';
    if (kind === 'cap') kind = style === 'brutal' ? 'cap flat' : 'cap ' + cap;
    if (W < 7 || D < 7) { if (['screen', 'ziggurat', 'needle', 'pavilions', 'floating slab'].includes(kind)) kind = 'parapet'; }
    const coping = style === 'stone' || style === 'loft' || style === 'deco';
    if (kind === 'deck') { deck(0.3, y); return null; }
    if (kind === 'terrace') {
      deck(0.3, y);
      k.box([cx, y, v.z1 - 0.14], [W - 0.3, 1.0, 0.06], 'metal_dark', { lod: 0, solid: false, name: 'terrace rail', skip: ['-y'] });
      if (near && v.name === 'podium') for (const s of [-1, 1]) {
        k.box([cx + s * (W / 2 - 1.3), y + 0.06, v.z1 - 0.8], [1.6, 0.5, 0.6], 'concrete', { lod: 0, solid: false, name: 'planter' });
        k.box([cx + s * (W / 2 - 1.3), y + 0.56, v.z1 - 0.8], [1.4, 0.4, 0.4], 'grass', { lod: 0, solid: false, name: 'planter' });
      }
      return null;
    }
    if (kind === 'rim parapet') { rim(0.9, 1); deck(0.35, y + 0.9, 1); return P(0.6, y + 0.96); }
    if (kind === 'rim cornice') {
      k.box([cx, y + 0.02, cz], [W + 0.7, 0.45, D + 0.7], 'trim', { lod: 1, solid: false, name: 'cornice' });
      deck(0.3, y + 0.47, 1); return P(0.6, y + 0.53);
    }
    if (kind === 'parapet' || kind === 'stepped gable' || kind === 'fins') {
      rim(0.9);
      if (coping) k.box([cx, y + 0.9, cz], [W + 0.2, 0.14, D + 0.2], 'trim', { lod: 1, solid: false, name: 'coping' });
      const dy = y + (coping ? 1.04 : 0.9);
      deck(0.35, dy);
      if (kind === 'stepped gable') {
        k.box([cx, y + 0.9, v.z1 - 0.3], [W * 0.42, 1.3, 0.6], v.slot, { lod: tight, solid: false, name: 'stepped gable', skip: ['-y'] });
        k.box([cx, y + 2.2, v.z1 - 0.3], [W * 0.2, 0.8, 0.6], v.slot, { lod: 1, solid: false, name: 'stepped gable', skip: ['-y'] });
      }
      if (kind === 'fins') k.box([cx, y, v.z1 - 0.62], [W * 0.3, 3.2, 1.8], v.slot, { lod: tight, solid: false, name: 'pylon', skip: ['-y'] });
      return P(0.7, dy + 0.06);
    }
    if (kind === 'cornice' || kind === 'pavilions') {
      k.box([cx, y, cz], [W + 0.9, 0.5, D + 0.9], 'trim', { solid: false, name: 'cornice' });
      deck(0.3, y + 0.5);
      if (kind === 'pavilions') for (const s of [-1, 1]) {
        const pw = Math.min(3.4, W * 0.28), px = cx + s * (W / 2 - pw / 2 - 0.15), pz = v.z1 - pw / 2 - 0.15;
        const pav = k.box([px, y + 0.5, pz], [pw, 2.6, pw], 'wall_b', { lod: 1, solid: false, name: 'pavilion', skip: ['-y'] });
        k.frustum([px, y + 3.1, pz], [pw + 0.5, 1.8, pw + 0.5], [0, 0], 'roof_pitch', { lod: 1, name: 'pavilion roof' });
        k.panel(pav, '+z', { x: 0, y: 0.6, w: pw - 1.4, h: 1.5 }, 'glass', { proud: 0.06, flat: !near });
      }
      return P(0.7, y + 0.56);
    }
    if (kind === 'mansard') {
      k.frustum([cx, y, cz], [W + 0.3, 3.0, D + 0.3], [W - 2.2, D - 2.2], 'roof_pitch', { name: 'mansard' });
      k.box([cx, y + 3.0, cz], [W - 2.7, 0.06, D - 2.7], 'roof_flat', { lod: 1, solid: false, name: 'roof deck', skip: ['-y', '+x', '-x', '+z', '-z'] });
      const n = Math.max(1, Math.round(W / 4.5));
      for (let i = 0; i < n; i++) {
        const dormer = k.box([v.x0 + (i + 0.5) * (W / n), y + 0.35, v.z1 - 0.5], [1.4, 1.6, 1.5], 'wall_b', { lod: 1, solid: false, name: 'dormer' });
        k.panel(dormer, '+z', { x: 0, y: 0.3, w: 0.9, h: 1.0 }, 'glass', { proud: 0.05, flat: !near });
      }
      return P(1.9, y + 3.06, false);
    }
    if (kind === 'ziggurat' || kind === 'needle') {
      deck(0.3, y);
      k.box([cx, y, cz], [W - 2.8, 2.4, D - 2.8], v.slot, { solid: false, name: 'crown tier', skip: ['-y'] });
      let ty = y + 2.4;
      if (W >= 9 && D >= 9) { k.box([cx, ty, cz], [W - 6, 2.0, D - 6], 'trim', { solid: false, name: 'crown tier', skip: ['-y'] }); ty += 2.0; }
      if (kind === 'needle') k.cyl([cx, ty, cz], 0.32, Math.min(6, y * 0.2), 'metal', { rTop: 0, lod: 1, seg: 6, name: 'needle' });
      return { ...P(1.4, ty, false), apex: [cx, ty, cz] };
    }
    if (kind === 'screen') {                              // a louvred screen round the roof plant
      rim(0.5); deck(0.3, y + 0.5);
      const scr = k.box([cx, y + 0.5, cz], [W - 4.4, 2.6, D - 4.4], 'metal', { solid: false, name: 'plant screen', skip: ['-y'] });
      for (let i = 0; i < 3; i++) k.panel(scr, '+z', { x: 0, y: 0.5 + i * 0.75, w: W - 4.8, h: 0.12 }, 'metal_dark', { proud: 0.04, lod: 0, flat: true });
      return { ...P(2.6, y + 3.1, false), apex: [cx, y + 3.1, cz] };
    }
    if (kind === 'floating slab') {                       // a roof plate floating over a recessed dark band
      k.box([cx, y, cz], [W - 1.8, 1.5, D - 1.8], 'glass_dark', { solid: false, name: 'clerestory', skip: ['-y', '+y'] });
      k.box([cx, y + 1.5, cz], [W + 1.2, 0.3, D + 1.2], 'trim', { solid: false, name: 'roof plate' });
      k.box([cx, y + 1.8, cz], [W + 0.5, 0.06, D + 0.5], 'roof_flat', { lod: 1, solid: false, name: 'roof deck', skip: ['-y', '+x', '-x', '+z', '-z'] });
      return P(0.6, y + 1.86);
    }
    if (kind === 'butterfly') {                           // two slopes falling to a valley in the middle
      for (const s of [-1, 1]) k.wedge([cx + s * (W / 4 + 0.2), y, cz], [W / 2 + 0.4, 1.3 + (c % 3) * 0.3, D + 0.8], 'roof_flat', { high: s > 0 ? '+x' : '-x', name: 'butterfly roof' });
      return { ...P(1, y, false), apex: [cx, y + 0.1, v.z0 + 1.2] };
    }
    if (kind === 'overhang') {                            // a heavy hat over a shadow gap
      k.box([cx, y, cz], [W - 0.7, 0.6, D - 0.7], 'glass_dark', { solid: false, name: 'shadow gap', skip: ['-y', '+y'] });
      k.box([cx, y + 0.6, cz], [W + 0.9, 2.2, D + 0.9], v.slot, { solid: false, name: 'hat' });
      k.box([cx, y + 2.8, cz], [W + 0.3, 0.06, D + 0.3], 'roof_flat', { solid: false, name: 'roof deck', skip: ['-y', '+x', '-x', '+z', '-z'] });
      return P(0.4, y + 2.86);
    }
    // tower caps
    if (kind === 'cap pyramid') { k.frustum([cx, y, cz], [W + 0.5, 2.6 + (c % 3) * 0.7, D + 0.5], [0, 0], 'roof_pitch', { name: 'tower roof' }); return null; }
    if (kind === 'cap lantern') {
      deck(0.3, y);
      k.box([cx, y, cz], [W * 0.55, 2.6, D * 0.55], style === 'deco' ? 'trim' : 'wall_b', { solid: false, name: 'lantern', skip: ['-y'] });
      k.frustum([cx, y + 2.6, cz], [W * 0.55 + 0.4, 1.6, D * 0.55 + 0.4], [0, 0], 'roof_pitch', { lod: 1, name: 'lantern roof' });
      return null;
    }
    rim(0.9, 1); deck(0.35, y + 0.9, 1);                  // cap flat: a parapet and a flagpole / service mast
    k.box([cx, y + 0.96, cz], [0.14, Math.min(5, y * 0.18), 0.14], 'metal_dark', { lod: 1, solid: false, name: 'flagpole' });
    return null;
  }
  let PL = null;
  for (const v of vols) { if (!v.roof) continue; const r = roofOf(v); if (v === roofMain) PL = r; else if (v.wing && r && near) for (let i = 0; i < 2; i++) k.box([(r.x0 + r.x1) / 2 + (i - 0.5) * 2.2, r.y, r.z0 + 1.6], [1.5, 0.9, 1.1], 'metal', { lod: 0, solid: false, name: 'air unit' }); }

  // ---- 8. roof plant, aerial, blank billboard ----
  if (PL) {
    const W = PL.x1 - PL.x0, D = PL.z1 - PL.z0, y = PL.y, px = (t) => (sx > 0 ? PL.x0 + t * W : PL.x1 - t * W), pz = (t) => PL.z0 + t * D;
    let ap = PL.apex || [px(0.72), y, pz(0.22)];
    if (PL.flat && W >= 5 && D >= 6) {
      if (plant === 'penthouse') {                        // lift machine room
        const pw = Math.min(4.6, W - 1.6), pd = Math.min(5.4, D - 2), cxp = px(0) + sx * (0.7 + pw / 2), czp = PL.z0 + 0.7 + pd / 2;
        const ph = k.box([cxp, y - 0.06, czp], [pw, 2.9, pd], W_B === W_A ? 'wall_b' : W_B, { lod: 1, solid: false, name: 'machine room', skip: ['-y'] });
        k.box([cxp, y + 2.84, czp], [pw + 0.4, 0.14, pd + 0.4], 'trim', { lod: 1, solid: false, name: 'machine room roof' });
        k.panel(ph, '+z', { x: 0, y: 0.06, w: 0.9, h: 2.0 }, 'door', { proud: 0.05, lod: 0, flat: true });
        ap = [cxp, y + 2.98, czp];
      } else if (plant === 'tank') {                      // a timber water tank on legs
        const tx = px(0.3), tzz = pz(0.3);
        for (const [ix, iz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box([tx + ix * 0.8, y, tzz + iz * 0.8], [0.14, 1.3, 0.14], 'metal_dark', { lod: 0, solid: false, skip: ['-y', '+y'] });
        k.cyl([tx, y + 1.3, tzz], 1.25, 2.3, 'wood', { lod: 1, seg: 8, name: 'water tank' });
        k.cyl([tx, y + 3.6, tzz], 1.35, 0.8, 'metal_dark', { rTop: 0, lod: 1, seg: 8, name: 'tank roof' });
      } else if (plant === 'units') {
        const n = 2 + (e % 3);
        for (let i = 0; i < n; i++) k.box([px(0.16 + i * 0.17), y, pz(0.3)], [Math.min(1.5, W * 0.14), 0.95, 1.1], 'metal', { lod: 0, solid: false, name: 'air unit' });
        k.box([px(0.5), y, pz(0.55)], [0.5, 0.4, D * 0.3], 'metal', { lod: 0, solid: false, name: 'duct' });
      } else if (plant === 'cooling') {
        for (let i = 0; i < 2; i++) k.cyl([px(0.28 + i * 0.24), y, pz(0.3)], 1.0, 1.7, 'metal', { seg: 8, lod: i ? 0 : 1, name: 'cooling tower' });
        k.box([px(0.4), y, pz(0.6)], [2.4, 0.5, 0.5], 'metal_dark', { lod: 0, solid: false, name: 'pipe run' });
      }
    }
    const mh = Math.max(1.5, Math.min(7.5, y * 0.3 - (ap[1] - y)));
    if (aerial === 'mast') {
      k.box([ap[0], ap[1], ap[2]], [0.14, mh, 0.14], 'metal_dark', { lod: 1, solid: false, name: 'mast' });
      for (let i = 0; i < 2; i++) k.box([ap[0], ap[1] + mh * (0.62 + i * 0.2), ap[2]], [1.1 - i * 0.4, 0.06, 0.06], 'metal_dark', { lod: 0, solid: false, name: 'aerial' });
    } else if (aerial === 'lattice') {
      k.frustum([ap[0], ap[1], ap[2]], [1.2, mh, 1.2], [0.12, 0.12], 'metal', { lod: 1, name: 'radio mast' });
      k.box([ap[0], ap[1] + mh, ap[2]], [0.16, 0.5, 0.16], 'accent', { lod: 0, solid: false, name: 'beacon' });
    } else if (aerial === 'dishes') {
      k.box([ap[0], ap[1], ap[2]], [0.12, 1.6, 0.12], 'metal_dark', { lod: 0, solid: false, name: 'dish pole' });
      for (let i = 0; i < 2; i++) k.cyl([ap[0] + (i ? 0.7 : -0.6), ap[1] + 0.9 + i * 0.5, ap[2] + 0.2], 0.1, 0.4, 'metal', { rTop: 0.55 - i * 0.15, lod: 0, seg: 8, name: 'dish' });
    }
    if (billboard && PL.flat && W >= 9 && !collapseNotch) {                 // a blank hoarding on legs — never letters
      const bw = Math.min(7, W * 0.45), bxc = px(0) + sx * (0.9 + bw / 2), bz = PL.z1 - 0.5;
      for (const s of [-1, 0, 1]) k.box([bxc + s * (bw / 2 - 0.4), y, bz], [0.14, 1.2, 0.14], 'metal_dark', { lod: 0, solid: false, skip: ['-y', '+y'] });
      const frame = k.box([bxc, y + 1.2, bz], [bw, 2.5, 0.16], 'metal_dark', { lod: 1, solid: false, name: 'billboard' });
      k.panel(frame, '+z', { x: 0, y: 0.15, w: bw - 0.3, h: 2.2 }, 'sign', { proud: 0.03, flat: true });
    }
  }
}
