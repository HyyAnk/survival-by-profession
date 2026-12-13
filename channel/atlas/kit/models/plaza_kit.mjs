// Plaza pieces for the block generator (W5, owner 2026-12-10): the things a square is remembered by — a fountain, a
// statue or monument, a clock column, a kiosk, market stalls, a pergola, flagpoles, a ring planter (the generator puts a tree in it), seat steps.
// One piece per call, placed by pipeline/atlas/blocks/open.mjs with k.place-style parameters { piece, size, seed }.
// Frame: a piece stands on its own origin; long ones (stall, pergola, seat steps) lie along X, their front is +Z.
// `size` = the main dimension in metres (fountain / planter diameter, pergola length, monument base). No text, no logos:
// the clock has hands and ticks only, flags are plain colours.

export const meta = {
  id: 'plaza_kit',
  kit: 1,
  group: 'prop',
  title: 'Plaza pieces: fountains, statues, monuments, clock, kiosk, stalls, pergola, flagpoles',
  status: 'wip',
  author: 'claude-w5',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential'],
  pieces: ['fountain', 'statue', 'monument', 'clock', 'kiosk', 'stall', 'pergola', 'flagpoles', 'planter_ring', 'seat_steps'],
  footprint: [16, 16],
  params: { piece: { any: 'pieces' }, size: { min: 3, max: 14, step: 0.5 }, variant: { min: 0, max: 2, step: 1 } },
  defaults: { piece: 'fountain', size: 8, seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'tiered fountain Ø 9', piece: 'fountain', size: 9, seed: 1 },
    { name: 'statue', piece: 'statue', size: 5, seed: 3, variant: 0 },
    { name: 'rider statue', piece: 'statue', size: 6, seed: 3, variant: 2 },
    { name: 'monument', piece: 'monument', size: 5, seed: 2 },
    { name: 'clock column', piece: 'clock', size: 4, seed: 4 },
    { name: 'kiosk', piece: 'kiosk', size: 4, seed: 5 },
    { name: 'market stall', piece: 'stall', size: 4, seed: 6 },
    { name: 'pergola 10 m', piece: 'pergola', size: 10, seed: 7 },
    { name: 'flagpoles', piece: 'flagpoles', size: 6, seed: 8 },
    { name: 'ring planter', piece: 'planter_ring', size: 4, seed: 9 },
    { name: 'seat steps', piece: 'seat_steps', size: 10, seed: 2 },
    { name: 'jet fountain Ø 12', piece: 'fountain', size: 12, seed: 5 },
  ],
};

const O = { solid: false };

export function build(k, p) {
  const piece = p.piece, S = Math.min(14, Math.max(3, p.size || 8)), near = k.lod === 0;
  const sg = (n0, n1, n2) => (k.lod === 0 ? n0 : k.lod === 1 ? n1 : n2);
  // ---- every seeded choice first ----
  const stone = k.pick(['concrete', 'stone', 'stone', 'trim'], 'stone'), bronze = k.pick(['metal_dark', 'metal_dark', 'brass'], 'bronze');
  const kv = k.int(0, 2, 'variant'), kind = p.variant ?? kv, acc = k.pick(['accent', 'awning', 'awning', 'accent'], 'colour');
  const rs = Array.from({ length: 24 }, () => k.rng());
  const goods = [0, 1, 2, 3].map(() => k.pick(['leaf_red', 'leaf_gold', 'leaf_c', 'plastic_orange', 'blossom']));
  k.ground(0);

  if (piece === 'fountain') {
    const R0 = S / 2, fk = k.pick([0, 0, 0, 1, 2], 'fountain');                                          // tiered bowls most often
    k.cyl([0, 0, 0], R0, 0.5, stone, { seg: sg(28, 14, 5), name: 'basin' });                                // lod 2: the stone basin
    k.cyl([0, 0.5, 0], R0 - 0.4, 0.04, 'water', { seg: sg(28, 14, 6), lod: 1, ...O, name: 'water' });
    // a water arc: a parabola in four tapered pale pieces, rising from p0 toward angle a and falling back to the water
    function arc(p0, a, reach, up, r0) {
      const c = Math.cos(a), sn = Math.sin(a), pt = (t) => [p0[0] + c * reach * t, Math.max(0.55, p0[1] + 4 * up * t * (1 - t) - 0.3 * t), p0[2] + sn * reach * t];
      const n = near ? 4 : 2;
      for (let i = 0; i < n; i++) k.limb(pt(i / n), pt((i + 1) / n), r0 * (1 - i * 0.18), 'glass_clear', { rEnd: r0 * (1 - (i + 1) * 0.18), seg: near ? 5 : 3, ...O, lod: 1 });
    }
    if (fk === 0) {
      k.cyl([0, 0.56, 0], 0.35, 1.5, stone, { seg: sg(10, 6, 5), lod: 1, ...O });
      k.cyl([0, 2.0, 0], Math.min(1.8, R0 * 0.4), 0.3, stone, { seg: sg(18, 10, 6), rTop: Math.min(2.1, R0 * 0.45), lod: 1, ...O, name: 'lower bowl' });
      k.cyl([0, 2.3, 0], 0.22, 1.0, stone, { seg: sg(10, 6, 5), lod: 1, ...O });
      k.cyl([0, 3.2, 0], 0.8, 0.22, stone, { seg: sg(14, 8, 5), rTop: 0.95, lod: 1, ...O, name: 'upper bowl' });
      k.cyl([0, 2.32, 0], 1.0, 0.9, 'glass_clear', { seg: sg(14, 8, 5), rTop: 0.97, lod: 1, ...O, name: 'water curtain' });
      if (near) { k.ball([0, 3.6, 0], 0.22, stone, { detail: 1, lod: 0 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; arc([Math.cos(a) * 0.85, 3.35, Math.sin(a) * 0.85], a, 0.8, 0.35, 0.05); } }
    } else if (fk === 1) {                                                                                // a ring of jets round a centre jet
      const n = Math.min(near ? 12 : 8, Math.round(R0 * 1.6));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = R0 * 0.62; arc([Math.cos(a) * r, 0.54, Math.sin(a) * r], a + Math.PI, R0 * 0.25, 1.4 + rs[i % 24] * 0.5, 0.06); }
      k.limb([0, 0.56, 0], [0, 3.4 + rs[0], 0], 0.1, 'glass_clear', { rEnd: 0.03, seg: sg(6, 4, 3), lod: 1, ...O });
    } else {                                                                                              // a sculpted centre: a sphere on a pedestal
      k.box([0, 0.56, 0], [1.1, 1.0, 1.1], stone, { lod: 1, ...O });
      k.ball([0, 2.15, 0], 0.65, bronze, { detail: near ? 1 : 0, lod: 1, ...O });
      if (near) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; k.limb([Math.cos(a) * 0.55, 1.4, Math.sin(a) * 0.55], [Math.cos(a) * 1.8, 0.56, Math.sin(a) * 1.8], 0.05, 'glass_clear', { rEnd: 0.03, seg: 4, ...O, lod: 0 }); }
    }
    return;
  }

  if (piece === 'statue' || piece === 'monument') {
    const b = Math.min(S, 6) * 0.5;
    k.box([0, 0, 0], [b * 2, 0.3, b * 2], stone, { lod: 1, ...O, name: 'step' });
    k.box([0, 0, 0], [b * 1.1, piece === 'statue' ? 2.2 : 1.4, b * 1.1], stone, { name: 'plinth' });                // lod 2
    k.box([0, 0.3, 0], [b * 1.5, 0.25, b * 1.5], stone, { lod: 1, ...O });
    if (piece === 'statue') {                                                                               // a standing figure, one arm raised; a horse rider for variant 2
      const y = 2.2, s = 1.25;
      if (kind === 2) {
        k.profile([0, y, 0], [[-1.25, 0.7], [1.05, 0.65], [1.35, 1.15], [1.1, 1.5], [-1.1, 1.48], [-1.35, 1.05]], 0.55, bronze, { lod: 1 });         // body of the horse
        for (const [x, z] of [[-0.95, -0.18], [-0.95, 0.18], [0.85, -0.18], [0.85, 0.18]]) k.limb([x, y + 0.65, z], [x + (x > 0 ? 0.2 : 0), y, z], 0.09, bronze, { seg: 5, lod: 1 });
        k.limb([1.15, y + 1.3, 0], [1.75, y + 1.85, 0], 0.2, bronze, { rEnd: 0.13, seg: 6, lod: 1 }); k.ball([1.98, y + 1.72, 0], 0.24, bronze, { squash: [1.6, 0.75, 0.75], lod: 1 });
        k.limb([0, y + 1.5, 0], [0, y + 2.4, 0], 0.18, bronze, { rEnd: 0.14, seg: 6, lod: 1 }); k.ball([0, y + 2.6, 0], 0.2, bronze, { lod: 1 });
        k.limb([0, y + 2.25, 0], [0.55, y + 2.9, 0.1], 0.06, bronze, { seg: 4, lod: 0 });
      } else {
        for (const x of [-0.13, 0.13]) k.limb([x * s, y, 0], [x * s * 0.8, y + 0.85 * s, 0], 0.1 * s, bronze, { rEnd: 0.12 * s, seg: 6, lod: 1 });   // legs
        k.limb([0, y + 0.8 * s, 0], [0, y + 1.5 * s, 0], 0.24 * s, bronze, { rEnd: 0.2 * s, seg: 8, lod: 1, name: 'body' });
        k.limb([0, y + 1.45 * s, 0], [0, y + 1.75 * s, 0], 0.1 * s, bronze, { seg: 6, lod: 1 });
        k.ball([0, y + 1.95 * s, 0], 0.24 * s, bronze, { detail: near ? 1 : 0, lod: 1 });
        const up = kind === 0;
        k.limb([0.28 * s, y + 1.4 * s, 0], up ? [0.55 * s, y + 2.35 * s, 0.1] : [0.5 * s, y + 0.8 * s, 0.25], 0.1 * s, bronze, { seg: 5, lod: 1 });
        k.limb([-0.28 * s, y + 1.4 * s, 0], [-0.42 * s, y + 0.75 * s, 0.1], 0.1 * s, bronze, { seg: 5, lod: 1 });
        if (!up && near) k.box([0.5 * s, y + 0.55 * s, 0.25], [0.35, 0.45, 0.08], bronze, { ...O, lod: 0 });
      }
    } else {                                                                                                // obelisk, stele with a wreath, or a column with an urn
      if (kind === 0) k.frustum([0, 1.4, 0], [b * 0.6, 5 + rs[1] * 4, b * 0.6], [0.25, 0.25], stone, { lod: 1, name: 'obelisk' });
      else if (kind === 1) { k.box([0, 1.4, 0], [b * 0.9, 3.2, 0.5], stone, { lod: 1, name: 'stele' }); k.limb([-0.4, 3.4, 0.27], [0.4, 3.4, 0.27], 0.12, 'leaf_dark', { seg: 6, lod: 0 }); k.ball([0, 3.4, 0.3], 0.35, 'leaf_dark', { squash: [1, 1, 0.4], lod: 0 }); }
      else { k.cyl([0, 1.4, 0], 0.4, 4.5, stone, { seg: sg(12, 8, 5), lod: 1, name: 'column' }); k.box([0, 5.9, 0], [1.0, 0.25, 1.0], stone, { lod: 1 }); k.cyl([0, 6.15, 0], 0.32, 0.6, bronze, { rTop: 0.18, seg: sg(10, 6, 5), lod: 1 }); }
    }
    return;
  }

  if (piece === 'clock') {                                                                                  // a cast-iron clock column with two faces
    k.cyl([0, 0, 0], 0.32, 3.4, 'metal_dark', { seg: sg(10, 6, 4), rTop: 0.14, name: 'post' });
    const head = k.box([0, 3.3, 0], [0.9, 0.9, 0.42], 'metal_dark', { lod: 1, ...O, name: 'head' });
    for (const f of ['+z', '-z']) k.disc(head, f, { x: 0, y: 0.45, r: 0.34 }, 'line', { lod: 1 });
    k.frustum([0, 4.2, 0], [0.9, 0.35, 0.42], [0.2, 0.2], 'metal_dark', { lod: 1, ...O });
    for (const s of [-1, 1]) {
      if (near) { k.limb([0, 3.75, s * 0.245], [0.12, 3.92, s * 0.245], 0.025, 'metal_dark', { seg: 3, lod: 0 }); k.limb([0, 3.75, s * 0.245], [-0.18, 3.7, s * 0.245], 0.02, 'metal_dark', { seg: 3, lod: 0 }); }
    }
    if (near) k.ball([0, 4.6, 0], 0.09, 'brass', { lod: 0 });
    return;
  }

  if (piece === 'kiosk') {                                                                                  // a round kiosk with a dome, or a glass box with an awning
    if (kind < 2) {
      k.cyl([0, 0, 0], 1.6, 2.6, 'wall_b', { seg: sg(14, 8, 5), name: 'kiosk' });
      k.cyl([0, 2.6, 0], 1.9, 0.6, acc, { seg: sg(14, 8, 5), rTop: 0.3, lod: 1, ...O });
      if (near) { k.ball([0, 3.3, 0], 0.15, 'brass', { lod: 0 }); k.box([0, 0.9, 1.3], [1.4, 1.0, 0.5], 'glass_shop', { ...O, lod: 0 }); }
    } else {
      k.box([0, 0, 0], [3.0, 2.6, 2.2], 'glass_shop', { name: 'kiosk' });
      k.box([0, 2.6, 0], [3.3, 0.25, 2.5], 'roof_flat', { lod: 1, ...O });
      k.wedge([0, 2.0, 1.6], [3.0, 0.5, 1.0], acc, { high: '-z', lod: 1, ...O });
    }
    return;
  }

  if (piece === 'stall') {                                                                                  // a market stall: trestle table, canopy on four poles, goods
    const w = Math.min(4, Math.max(2.4, S * 0.8)), d = 1.8;
    k.box([0, 0, 0], [w, 0.85, d * 0.6], 'wood', { name: 'table' });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.limb([x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05)], [x * (w / 2 - 0.05), 2.35, z * (d / 2 - 0.05)], 0.04, 'metal_dark', { seg: 4, lod: 1 });
    if (kind === 0) k.gable([0, 2.3, 0], [w + 0.3, 0.55, d + 0.3], acc, { ridge: 'x', lod: 1, ...O, name: 'canopy' });
    else k.wedge([0, 2.25, 0], [w + 0.3, 0.45, d + 0.4], acc, { high: '-z', lod: 1, ...O, name: 'canopy' });
    for (let i = 0; i < 4; i++) k.box([-w / 2 + (i + 0.5) * (w / 4), 0.85, 0], [w / 4 - 0.12, 0.18 + rs[i] * 0.15, d * 0.45], goods[i], { ...O, lod: 1 });
    return;
  }

  if (piece === 'pergola') {                                                                                // posts, beams and slats along X; climbing green on some
    const L = Math.max(4, S), d = 3.2, n = Math.max(2, Math.round(L / 2.6));
    k.box([0, 2.62, 0], [L, 0.12, d], 'wood', { ...O, name: 'roof frame' });    // lod 2 (thin far stand-in)
    for (let i = 0; i <= n; i++) for (const z of [-1, 1]) k.box([-L / 2 + 0.12 + (i * (L - 0.24)) / n, 0, z * (d / 2 - 0.12)], [0.22, 2.62, 0.22], kind === 1 ? 'concrete' : 'wood', { lod: 1, ...O });
    if (near) for (let i = 0; i < Math.round(L / 0.6); i++) k.box([-L / 2 + 0.3 + i * 0.6, 2.74, 0], [0.08, 0.14, d + 0.5], 'wood', { ...O, lod: 0 });
    if (k.lod <= 1 && kind !== 2) for (let i = 0; i < n; i += 2) k.ball([-L / 2 + (i * L) / n + 0.3, 2.85, (rs[i] - 0.5) * d * 0.6], 0.9, 'leaf_b', { squash: [1.4, 0.45, 1.2], lod: 1, ...O });
    return;
  }

  if (piece === 'flagpoles') {                                                                              // three (or five) poles, plain flags
    const n = kind === 2 ? 5 : 3, gap = Math.min(2.6, S / n);
    k.box([0, 0, 0], [gap * n + 0.6, 0.3, 1.2], 'concrete', { name: 'base' });
    for (let i = 0; i < n; i++) {
      const x = -((n - 1) * gap) / 2 + i * gap, h = 9 - Math.abs(i - (n - 1) / 2) * 0.8;
      k.limb([x, 0.3, 0], [x, h, 0], 0.07, 'chrome', { rEnd: 0.045, seg: sg(6, 4, 3), lod: 1 });
      k.box([x + 0.85, h - 1.15, 0], [1.6, 1.0, 0.04], k.pick(['accent', 'awning', 'light_blue', 'light_red', 'leaf_gold'], 'flag'), { lod: 1, ...O });
    }
    return;
  }

  if (piece === 'planter_ring') {                                                                           // a round raised planter with a seat ledge (the tree is placed by the generator)
    const r = Math.min(3, S / 2);
    k.cyl([0, 0, 0], r, 0.48, stone, { seg: sg(20, 12, 5), name: 'planter' });
    k.cyl([0, 0.48, 0], r - 0.25, 0.04, 'soil', { seg: sg(20, 12, 5), lod: 1, ...O });
    const shrub = k.pick(['leaf_b', 'leaf_dark', 'leaf_c'], 'shrubs'), ns = 5;
    for (let i = 0; i < ns; i++) { const a = (i / ns) * Math.PI * 2 + 0.3, rr = (r - 0.25) * 0.6, sr = Math.min(0.75, r * 0.32); k.ball([Math.cos(a) * rr, 0.52 + sr * 0.7, Math.sin(a) * rr], sr, shrub, { squash: [1, 0.8, 1], detail: 0, lod: 1, ...O, name: 'shrub' }); }
    return;
  }

  if (piece === 'seat_steps') {                                                                             // amphitheatre seat steps along X, rising to -Z
    const L = Math.max(4, S), n = 3 + kind;
    // far: a wedge kept just inside the steps (never seen near); near: one butted block per step, each 0.45 m higher
    k.wedge([0, 0.02, -(n * 0.9) / 2], [L - 0.06, 0.45 * n - 0.5, n * 0.9 - 0.06], stone, { high: '-z', name: 'steps far' });
    for (let i = 0; i < n; i++) k.box([0, 0, -i * 0.9 - 0.45], [L, 0.45 * (i + 1), 0.9], i % 2 ? 'wall_b' : stone, { ...O, lod: 1, name: 'step' });
  }
}
