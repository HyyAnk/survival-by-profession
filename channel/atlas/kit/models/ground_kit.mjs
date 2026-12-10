// Ground patches for the block generator (W5, owner 2026-12-10): the lot fill under a plaza, a park or a yard is one flat
// colour (W6, city-ground.js, 0.07 m under the land); these thin pieces lie on top of it so a square reads as paving with
// a pattern, a park as lawns with kerbs and paths, a garden as beds and clipped hedges. One piece per call, laid out by
// pipeline/atlas/blocks/*.mjs. Every piece is w (along X) × d (along Z), centred on its origin, standing on the land (y 0).
//
// Layer heights (top faces, so pieces laid side by side or on top of each other never share a plane — owner rule, ≥ 8 mm):
//   paving / gravel 0.04 · paving pattern 0.065 · path 0.06 (edging 0.085) · lawn 0.12 (kerb 0.16)
//   flower bed soil 0.32 (kerb 0.38) · basin water 0.33 (rim 0.45) · hedge / wall: their own height
// `lift` raises a piece laid over another one (W5 lays paving / gravel / paths over a paving field with lift 0.05).
// Bottoms go 3 cm under the land so no slit shows over the lower lot fill.

export const meta = {
  id: 'ground_kit',
  kit: 1,
  group: 'prop',
  title: 'Ground patches: paving, gravel, lawn, beds, hedges, walls, basins',
  status: 'wip',
  author: 'claude-w5',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['paving', 'gravel', 'lawn', 'bed', 'hedge', 'path', 'wall', 'basin'],
  patterns: ['auto', 'plain', 'grid', 'bands', 'checker', 'border', 'rings', 'diagonal'],
  params: {
    piece: { any: 'pieces' },
    w: { min: 1, max: 40, step: 0.5 },
    d: { min: 1, max: 40, step: 0.5 },
    shape: { list: ['rect', 'round'] },
    pattern: { any: 'patterns' },
    lift: { min: 0, max: 0.3, step: 0.01 },
    open: { min: 0, max: 15, step: 1 },   // lawn sides with no kerb (a tile inside a bigger lawn): 1 −z · 2 +z · 4 −x · 8 +x
  },
  defaults: { piece: 'paving', w: 12, d: 10, shape: 'rect', pattern: 'auto', lift: 0, seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'patterned paving 16 × 12', piece: 'paving', w: 16, d: 12, pattern: 'checker', seed: 3 },
    { name: 'lawn with kerb 12 × 8', piece: 'lawn', w: 12, d: 8, seed: 2 },
    { name: 'round paving rings Ø 14', piece: 'paving', w: 14, d: 14, shape: 'round', pattern: 'rings', seed: 5 },
    { name: 'flower bed 6 × 2', piece: 'bed', w: 6, d: 2, seed: 7 },
    { name: 'clipped hedge 10 m', piece: 'hedge', w: 10, d: 1, seed: 4 },
    { name: 'basin 8 × 5', piece: 'basin', w: 8, d: 5, seed: 6 },
    { name: 'gravel 10 × 10', piece: 'gravel', w: 10, d: 10, seed: 8 },
    { name: 'path 12 × 2.5', piece: 'path', w: 12, d: 2.5, seed: 9 },
    { name: 'low wall 8 m', piece: 'wall', w: 8, d: 0.4, seed: 1 },
    { name: 'gravel laid over paving (lift 0.05)', piece: 'gravel', w: 6, d: 6, lift: 0.05, seed: 2 },
  ],
};

const O = { solid: false };
const B = -0.03;   // bottoms under the land

export function build(k, p) {
  const piece = p.piece, w = p.w, d = p.d, round = p.shape === 'round', L = Math.max(0, p.lift || 0);   // lift: laid over another piece
  const r = Math.min(w, d) / 2, seg = k.lod === 0 ? 28 : k.lod === 1 ? 16 : 5;
  // ---- every seeded choice first, the same at every LOD ----
  const tone = k.pick(['sidewalk', 'concrete', 'stone', 'stone', 'tan'], 'tone');
  const tone2 = k.pick(['chimney', 'rust', 'wall_c', 'tan', 'chimney'], 'second tone');   // dark enough to read from the air
  let pattern = p.pattern && p.pattern !== 'auto' ? p.pattern : k.pick(['plain', 'grid', 'bands', 'checker', 'border', 'diagonal', 'grid', 'border'], 'pattern');
  if (round && !['plain', 'rings', 'border'].includes(pattern)) pattern = 'rings';
  if (!round && pattern === 'rings') pattern = 'border';
  const unit = k.pick([1.2, 1.6, 2, 2.5, 3], 'pattern unit'), band = k.int(2, 4, 'band every');
  const flower = k.pick(['blossom', 'leaf_red', 'leaf_gold', 'accent', 'blossom'], 'flowers'), flower2 = k.pick(['leaf_c', 'blossom', 'leaf_gold'], 'second flowers');
  const hedgeH = 0.75 + k.rng() * 0.6, hedgeLeaf = k.pick(['leaf_dark', 'leaf_b', 'leaf_dark'], 'hedge leaf');
  const wallH = 0.45 + k.rng() * 0.45, wallSlot = k.pick(['concrete', 'stone', 'wall_c', 'wall_b'], 'wall'), coping = k.chance(0.6, 'coping');
  const edging = k.pick(['concrete', 'stone', 'wood', 'metal_dark'], 'edging'), pathSlot = k.pick([tone, 'tan', 'sidewalk'], 'path');
  const rs = Array.from({ length: 64 }, () => k.rng());

  const slab = (y0, y1, slot, o = {}) => round
    ? k.cyl([0, y0, 0], r, y1 - y0, slot, { seg, ...O, ...o })
    : k.box([0, y0, 0], [w, y1 - y0, d], slot, { ...O, ...o });
  const openS = round ? 0 : (p.open | 0) & 15;
  const kerb = (y1, t, slot, lod = 1) => {               // a raised edge round the piece, top at y1, t thick
    if (round) {                                         // a ring of short tangent blocks (no ring primitive)
      const n = k.lod === 0 ? 20 : 12, L = 2 * r * Math.tan(Math.PI / n) + 0.02;
      for (let i = 0; i < n; i++) { const a = (i / n) * 360, rad = (a * Math.PI) / 180; k.box([Math.sin(rad) * (r - t / 2), B, Math.cos(rad) * (r - t / 2)], [L, y1 - B + (i % 2) * 0.012, t], slot,   /* every other block 12 mm higher: the overlapping corners never share a top */ { ...O, lod: 1, rotY: a, name: 'kerb' }); }
      return;
    }
    for (const s of [-1, 1]) {
      if (!(openS & (s < 0 ? 1 : 2))) k.box([0, B, s * (d / 2 - t / 2)], [w, y1 - B, t], slot, { ...O, lod, name: 'kerb' });
      if (!(openS & (s < 0 ? 4 : 8))) k.box([s * (w / 2 - t / 2), B, 0], [t, y1 - B, d - 2 * t], slot, { ...O, lod, name: 'kerb' });
    }
  };
  k.ground(0);

  if (piece === 'paving' || piece === 'gravel') {
    const top = 0.04 + L, base = piece === 'gravel' ? 'tan' : tone;
    slab(B, top, base, { name: piece });
    if (piece === 'gravel') {                              // an edging strip near
      if (!round && w > 2 && d > 2) for (const s of [-1, 1]) {   // `open` sides (a tile of a bigger gravel field) get no edging
        if (!(openS & (s < 0 ? 1 : 2))) k.box([0, top, s * (d / 2 - 0.06)], [w, 0.03, 0.12], edging, { ...O, lod: 0 });
        if (!(openS & (s < 0 ? 4 : 8))) k.box([s * (w / 2 - 0.06), top, 0], [0.12, 0.03, d - 0.24], edging, { ...O, lod: 0 });
      }
      return;
    }
    const y = top, h = 0.025, pat = { ...O, lod: 1, faces: ['+y'] };
    if (pattern === 'grid') {                              // joints between big slabs
      const nx = Math.floor(w / unit), nz = Math.floor(d / unit);
      for (let i = 1; i < nx && i < 30; i++) k.box([-w / 2 + (i * w) / nx, y, 0], [0.16, h, d - 0.2], tone2, pat);
      for (let j = 1; j < nz && j < 30; j++) k.box([0, y + 0.012, -d / 2 + (j * d) / nz], [w - 0.2, h, 0.16], tone2, { ...pat, lod: 1 });   // 12 mm over the crossing joints
    } else if (pattern === 'bands') {                      // wide bands of a second stone across the long side
      const long = w >= d, L = long ? w : d, n = Math.floor(L / unit);
      for (let i = 1; i < n && i < 40; i++) if (i % band === 0) {
        const c = -L / 2 + (i * L) / n;
        k.box(long ? [c, y, 0] : [0, y, c], long ? [unit * 0.6, h, d - 0.3] : [w - 0.3, h, unit * 0.6], tone2, pat);
      }
    } else if (pattern === 'checker') {                    // big squares of the second stone, every other one
      const nx = Math.max(1, Math.floor(w / unit)), nz = Math.max(1, Math.floor(d / unit)), sx = w / nx, sz = d / nz;
      for (let i = 0; i < nx && i < 24; i++) for (let j = 0; j < nz && j < 24; j++) if ((i + j) % 2 === 0)
        k.box([-w / 2 + (i + 0.5) * sx, y, -d / 2 + (j + 0.5) * sz], [sx - 0.06, h, sz - 0.06], tone2, pat);
    } else if (pattern === 'diagonal') {                   // a lattice of diagonal joints, each line clipped to the patch
      const st = unit * 1.6;
      for (let c = -w - d; c < w + d; c += st) for (const dir of [1, -1]) {
        // the line x = c + dir * z
        const za = dir > 0 ? -w / 2 - c : c - w / 2, zb = dir > 0 ? w / 2 - c : c + w / 2;
        const z0 = Math.max(-d / 2, Math.min(za, zb)) + 0.25, z1 = Math.min(d / 2, Math.max(za, zb)) - 0.25;
        if (z1 - z0 < 0.6) continue;
        const zm = (z0 + z1) / 2, L = (z1 - z0) * Math.SQRT2;
        k.box([c + dir * zm, dir > 0 ? y : y + 0.012, zm], [0.16, h, L], tone2, { ...pat, lod: dir > 0 ? 1 : 0, rotY: dir * 45 });
      }
    } else if (pattern === 'border') {                     // a frame of darker stone and one inner frame
      const t = Math.min(unit * 0.6, Math.min(w, d) / 6);
      if (round) { k.cyl([0, y, 0], r, h, tone2, { seg, ...O, lod: 1 }); k.cyl([0, y + 0.012, 0], r - t, h, base, { seg, ...O, lod: 1 }); }
      else {
        for (const s of [-1, 1]) { k.box([0, y, s * (d / 2 - t / 2)], [w, h, t], tone2, pat); k.box([s * (w / 2 - t / 2), y, 0], [t, h, d - 2 * t], tone2, pat); }
        if (w > 8 * t && d > 8 * t) for (const s of [-1, 1]) { k.box([0, y + 0.012, s * (d / 2 - 3 * t)], [w - 5 * t, h, t * 0.4], tone2, { ...pat, lod: 0 }); k.box([s * (w / 2 - 3 * t), y + 0.024, 0], [t * 0.4, h, d - 6.4 * t], tone2, { ...pat, lod: 0 }); }
      }
    } else if (pattern === 'rings') {                      // concentric rings, each a disc 12 mm over the one outside it
      const n = Math.max(1, Math.min(6, Math.floor(r / unit)));
      for (let i = 0; i < n; i++) k.cyl([0, y + i * 0.012, 0], r - (i + 0.5) * (r / (n + 0.5)), h, i % 2 ? base : tone2, { seg, ...O, lod: i < 3 ? 1 : 0 });
    }
    return;
  }

  if (piece === 'lawn') {
    if (w < 1.2 || d < 1.2) { slab(B, 0.12 + L, 'grass', { name: 'lawn' }); return; }
    kerb(0.16 + L, 0.15, edging === 'wood' ? 'wood' : 'concrete');
    if (round) k.cyl([0, B, 0], r - 0.12, 0.12 + L - B, 'grass', { seg, ...O, lod: 2, name: 'lawn' });
    else {   // an open side runs the grass to the tile edge, so tiles of one lawn join without a seam
      const x0 = openS & 4 ? -w / 2 : -w / 2 + 0.15, x1 = openS & 8 ? w / 2 : w / 2 - 0.15, z0 = openS & 1 ? -d / 2 : -d / 2 + 0.15, z1 = openS & 2 ? d / 2 : d / 2 - 0.15;
      k.box([(x0 + x1) / 2, B, (z0 + z1) / 2], [x1 - x0, 0.12 + L - B, z1 - z0], 'grass', { ...O, lod: 2, name: 'lawn' });
    }
    return;
  }

  if (piece === 'bed') {                                   // a raised flower bed: kerb, soil, clumps of flowers
    const kh = 0.38 + L, t = Math.min(0.22, Math.min(w, d) / 5);
    kerb(kh, t, edging === 'metal_dark' ? 'stone' : edging);
    if (round) k.cyl([0, B, 0], r - t + 0.01, 0.32 + L - B, 'soil', { seg, ...O, lod: 2, name: 'soil' });
    else k.box([0, B, 0], [w - 2 * t, 0.32 + L - B, d - 2 * t], 'soil', { ...O, lod: 2, name: 'soil' });
    const iw = (round ? r * 1.3 : w - 2 * t) - 0.3, id = (round ? r * 1.3 : d - 2 * t) - 0.3;
    if (iw < 0.3 || id < 0.3 || k.lod === 2) return;
    const n = Math.min(24, Math.max(2, Math.round((iw * id) / 0.7)));
    for (let i = 0; i < n; i++) {
      if (k.lod === 1 && i % 4) continue;
      const x = (rs[(i * 2) % 64] - 0.5) * iw, z = (rs[(i * 2 + 1) % 64] - 0.5) * id, s = 0.22 + rs[(i * 3) % 64] * 0.16;
      k.ball([x, 0.36 + L + s * 0.4, z], s, i % 3 === 2 ? flower2 : flower, { squash: [1, 0.7, 1], detail: 0, ...O });
    }
    return;
  }

  if (piece === 'hedge') {                                 // clipped hedge along X, soft rounded top
    const t = Math.max(0.5, Math.min(d, 1.8)), h = hedgeH + L;
    k.box([0, B, 0], [w, h - 0.15 - B, t], hedgeLeaf, { ...O, lod: 2, name: 'hedge' });
    k.profile([0, h - 0.15, 0], [[-t / 2, 0], [t / 2, 0], [t / 2 - 0.08, 0.1], [t / 2 - 0.22, 0.15], [-t / 2 + 0.22, 0.15], [-t / 2 + 0.08, 0.1]], w - 0.02, hedgeLeaf, { rotY: 90, lod: 1, ...O });
    return;
  }

  if (piece === 'path') {                                  // a walk along X: a strip with edging
    slab(B, 0.06 + L, pathSlot, { name: 'path' });
    if (!round && d > 1) for (const s of [-1, 1]) k.box([0, 0.06 + L, s * (d / 2 - 0.05)], [w, 0.025, 0.1], edging === 'wood' ? 'wood' : 'concrete', { ...O, lod: 0, faces: ['+y'] });
    return;
  }

  if (piece === 'wall') {                                  // a low garden / square wall along X
    const t = Math.max(0.25, Math.min(d, 0.6));
    k.box([0, B, 0], [w, wallH + L - B, t], wallSlot, { ...O, lod: 2, name: 'wall' });
    if (coping) k.box([0, wallH + L, 0], [w + 0.06, 0.06, t + 0.08], 'concrete', { ...O, lod: 1, name: 'coping' });
    return;
  }

  if (piece === 'basin') {                                 // a shallow water basin with a rim and a row of low jets
    const t = Math.min(0.35, Math.min(w, d) / 6);
    kerb(0.45 + L, t, tone === 'tan' ? 'stone' : tone);
    if (round) k.cyl([0, B, 0], r - t + 0.01, 0.33 + L - B, 'water', { seg, ...O, lod: 2, name: 'water' });
    else k.box([0, B, 0], [w - 2 * t, 0.33 + L - B, d - 2 * t], 'water', { ...O, lod: 2, name: 'water' });
    const nj = Math.min(5, Math.floor(w / 3));
    if (!round && k.lod === 0 && nj > 0) for (let i = 0; i < nj; i++) {
      const x = -w / 2 + (i + 0.5) * (w / nj);
      k.limb([x, 0.33 + L, 0], [x, 0.95 + L, 0], 0.05, 'water', { rEnd: 0.02, seg: 5, ...O });
    }
  }
}
