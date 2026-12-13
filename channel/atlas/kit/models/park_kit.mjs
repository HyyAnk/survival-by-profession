// Park pieces for the block generator (W5, owner 2026-12-10: "parks must have lawns and trees, a small pond, walking paths
// like ordinary parks"): a natural pond with a soft bank, reeds, rocks and lily pads (variants: plain, long, with an island,
// with a wooden footbridge), a playground, a gazebo, grass knolls and picnic tables. One piece per call, placed by
// pipeline/atlas/blocks/open.mjs. Frame: the piece stands on its own origin; long ones (pond variant 1, the bridge) lie
// along X. `size` = the main dimension in metres (pond / knoll diameter, playground side, gazebo width). No text, no logos.

export const meta = {
  id: 'park_kit',
  kit: 1,
  group: 'prop',
  title: 'Park pieces: natural pond (island / footbridge), playground, gazebo, knoll, picnic tables',
  status: 'wip',
  author: 'claude-w5',
  serves: [],
  zones: ['residential', 'residential_dense', 'downtown', 'commercial', 'parkland'],
  pieces: ['pond', 'playground', 'gazebo', 'knoll', 'picnic'],
  footprint: [36, 36],
  params: { piece: { any: 'pieces' }, size: { min: 3, max: 30, step: 0.5 }, variant: { min: 0, max: 3, step: 1 } },
  defaults: { piece: 'pond', size: 14, variant: 0, seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'pond Ø 14', piece: 'pond', size: 14, variant: 0, seed: 1 },
    { name: 'long pond 22', piece: 'pond', size: 22, variant: 1, seed: 2 },
    { name: 'pond with island 18', piece: 'pond', size: 18, variant: 2, seed: 3 },
    { name: 'pond with footbridge 16', piece: 'pond', size: 16, variant: 3, seed: 4 },
    { name: 'playground 12', piece: 'playground', size: 12, seed: 5 },
    { name: 'gazebo 5', piece: 'gazebo', size: 5, seed: 6 },
    { name: 'knoll 12', piece: 'knoll', size: 12, seed: 7 },
    { name: 'picnic', piece: 'picnic', size: 8, seed: 8 },
    { name: 'small pond Ø 7', piece: 'pond', size: 7, variant: 0, seed: 9 },
  ],
};

const O = { solid: false }, TAU = Math.PI * 2;

export function build(k, p) {
  const piece = p.piece, near = k.lod === 0;
  const sg = (n0, n1, n2) => (k.lod === 0 ? n0 : k.lod === 1 ? n1 : n2);
  // ---- every seeded choice first, the same at every LOD ----
  const kv = k.int(0, 3, 'variant'), variant = p.variant ?? kv;
  const ph = [k.rng() * TAU, k.rng() * TAU], amp = [0.06 + k.rng() * 0.08, 0.02 + k.rng() * 0.025];
  const rs = Array.from({ length: 48 }, () => k.rng());
  const bankSlot = k.pick(['soil', 'tan', 'soil'], 'bank'), reed = k.pick(['leaf_c', 'olive', 'leaf_b'], 'reeds');
  const play = [0, 1, 2, 3].map(() => k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow', 'plastic_green', 'plastic_orange']));
  const surface = k.pick(['tan', 'plastic_green', 'tan', 'rubber'], 'surface'), wood = k.pick(['wood', 'wood_light', 'wood'], 'wood');
  const roof = k.pick(['roof_pitch', 'accent', 'steel_green', 'roof_pitch'], 'roof'), postSlot = k.pick(['plastic_white', 'wood', 'trim'], 'posts');
  k.ground(0);

  if (piece === 'pond') {
    const S = Math.min(30, Math.max(4, p.size || 14)), long = variant === 1, sx = S / 2, sz = long ? S * 0.32 : S * 0.42;
    // a convex blob: an ellipse with two gentle waves (small enough to stay convex)
    const blob = (n, f, wob = 1) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU, m = 1 + wob * (amp[0] * Math.cos(2 * a + ph[0]) + amp[1] * Math.cos(3 * a + ph[1]));
      return [Math.cos(a) * sx * f * m, Math.sin(a) * sz * f * m];
    });
    // far: the water itself (a hexagon inside everything nearer); near / mid: a bank of earth, the water a little higher
    k.poly(blob(6, 0.82, 0), -0.03, 0.09, 'water', { lodOnly: 2, name: 'pond far' });   // far only: nearer, the bank + water layers replace it                         // top 0.06
    k.poly(blob(sg(20, 10, 10), 1.04), -0.03, 0.075, bankSlot, { lod: 1, ...O, name: 'bank' });  // top 0.045, a soft rim
    k.poly(blob(sg(20, 10, 10), 0.97), -0.03, 0.105, 'water', { lod: 1, ...O, name: 'water' });  // top 0.075, covers the far hexagon
    const edge = (a, f = 1) => { const m = 1 + amp[0] * Math.cos(2 * a + ph[0]) + amp[1] * Math.cos(3 * a + ph[1]); return [Math.cos(a) * sx * f * m, Math.sin(a) * sz * f * m]; };
    // reeds in two or three clumps on the bank, rocks between them
    const nClump = 2 + Math.floor(rs[0] * 2);
    for (let c = 0; c < nClump; c++) {
      const a0 = ph[0] + c * (TAU / nClump) + rs[c + 1] * 0.8, n = near ? 7 : 2;
      for (let i = 0; i < n; i++) {
        const a = a0 + (rs[(i * 5 + c * 11) % 48] - 0.5) * (2.2 / Math.max(3, S / 2)), [x, z] = edge(a, 0.9 + rs[(i + c * 7) % 48] * 0.16), h = 0.6 + rs[(i * 3 + c) % 48] * 1.1;
        k.limb([x, 0.03, z], [x + (rs[(i + 9) % 48] - 0.5) * 0.3, 0.03 + h, z], 0.16 + rs[(i + 5) % 48] * 0.1, reed, { rEnd: 0.02, seg: near ? 5 : 3, lod: 1, name: 'reeds' });
      }
    }
    const nRock = near ? 5 : 2;
    for (let i = 0; i < nRock; i++) {
      const a = ph[1] + i * (TAU / nRock) + rs[10 + i] * 0.5, [x, z] = edge(a, 1.02), r = 0.35 + rs[15 + i] * 0.35;
      k.ball([x, r * 0.6 - 0.01, z], r, i % 2 ? 'stone' : 'concrete', { squash: [1.2, 0.6, 1], detail: 0, lod: 1, ...O, name: 'rock' });
    }
    // a second lobe (a kidney / bay shape), each layer 12 mm over the main one so no top shares a plane
    if (variant !== 3 && S >= 9) {
      const la = ph[0] + Math.PI * 0.5, [lx, lz] = edge(la, 0.62), lr = Math.min(sx, sz) * (0.45 + rs[42] * 0.15), m = sg(14, 8, 8);
      const lobe = (f) => Array.from({ length: m }, (_, i) => { const a = (i / m) * TAU; return [lx + Math.cos(a) * lr * f * 1.15, lz + Math.sin(a) * lr * f]; });
      k.poly(lobe(1.07), -0.03, 0.087, bankSlot, { lod: 1, ...O, name: 'bay bank' });   // top 0.057
      k.poly(lobe(1), -0.03, 0.117, 'water', { lod: 1, ...O, name: 'bay water' });       // top 0.087
    }
    const pads = [];
    if (near) for (let i = 0; i < Math.min(9, Math.round(S * 0.5)); i++) {    // lily pads (never overlapping one another)
      const a = rs[20 + i] * TAU, f = 0.25 + rs[30 + i] * 0.5, [x, z] = edge(a, f * 0.9);
      if (pads.some(([px, pz]) => Math.hypot(px - x, pz - z) < 1.25)) continue; pads.push([x, z]);
      k.cyl([x, 0.1, z], 0.35 + rs[(25 + i) % 48] * 0.25, 0.02, 'leaf_c', { seg: 7, lod: 0, ...O, name: 'lily pad' });
    }
    if (variant === 2) {                                                     // a small island with bushes and a tree
      const ix = sx * 0.28 * (rs[40] > 0.5 ? 1 : -1), iz = sz * 0.12, ir = Math.min(sx, sz) * 0.32;
      k.poly(Array.from({ length: sg(10, 6, 6) }, (_, i) => { const a = (i / sg(10, 6, 6)) * TAU; return [ix + Math.cos(a) * ir * 1.2, iz + Math.sin(a) * ir]; }), -0.03, 0.18, 'grass', { lod: 1, ...O, name: 'island' });
      const br = Math.min(1.2, ir * 0.35);
      k.ball([ix - ir * 0.4, 0.13 + br * 0.7, iz + ir * 0.3], br, 'leaf_dark', { squash: [1, 0.7, 1], detail: 0, lod: 1, ...O });
      const tx = ix + ir * 0.2, tz = iz - ir * 0.1, th = Math.min(3.2, ir * 1.2);   // a simple tree (a street_kit tree would blow the budget)
      k.limb([tx, 0.15, tz], [tx, 0.15 + th, tz], 0.14, 'trunk', { rEnd: 0.09, seg: 4, lod: 1, name: 'island tree' });
      k.ball([tx, 0.15 + th + 0.6, tz], Math.min(2, ir * 0.7), 'leaf_b', { squash: [1, 0.85, 1], detail: 0, lod: 1, ...O });
    }
    if (variant === 3) {                                                     // a hump-backed wooden footbridge across the middle (along Z)
      const L = sz * 2 + 1.6, w = 1.7, top = Math.min(1.1, 0.35 + L * 0.06);
      k.profile([0, 0.11, 0], [[-L / 2, 0], [L / 2, 0], [L * 0.28, top], [-L * 0.28, top]], w, wood, { rotY: 90, name: 'bridge deck' });
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.06), pts = [[-L / 2 + 0.2, 0.11], [-L * 0.28, 0.11 + top], [L * 0.28, 0.11 + top], [L / 2 - 0.2, 0.11]];
        for (let i = 0; i < 3; i++) k.limb([x, pts[i][1] + 0.95, pts[i][0]], [x, pts[i + 1][1] + 0.95, pts[i + 1][0]], 0.05, wood, { seg: 4, lod: 1, name: 'handrail' });
        for (const [z, y] of pts) k.limb([x, y, z], [x, y + 0.95, z], 0.06, wood, { seg: 4, lod: 0 });
      }
    } else if (variant === 1 && S > 12) {                                    // a little jetty on the long pond
      const [x, z] = edge(Math.PI / 2 + 0.2, 1);
      k.box([x, 0.16, z - 1.6], [1.4, 0.1, 3.4], wood, { lod: 1, ...O, name: 'jetty' });
      if (near) for (const dx of [-0.6, 0.6]) for (const dz of [-3.1, -0.3]) k.limb([x + dx, 0, z + dz], [x + dx, 0.16, z + dz], 0.07, wood, { seg: 4, lod: 0 });
    }
    return;
  }

  if (piece === 'playground') {                                              // a soft surface, swings, a slide tower, a seesaw, a sandbox
    const S = Math.min(18, Math.max(8, p.size || 12)), h = S / 2;
    k.box([0, -0.03, 0], [S, 0.07, S * 0.8], surface, { name: 'surface' });                     // top 0.04
    // swings: two A-frames and a top bar on the left
    const sw = -h + 2.2, sl = Math.min(4.2, S * 0.35);
    for (const z of [-sl / 2, sl / 2]) for (const dx of [-0.8, 0.8]) k.limb([sw + dx, 0.04, z], [sw, 2.4, z], 0.07, play[0], { seg: sg(6, 4, 4), lod: 1, name: 'swing frame' });
    k.limb([sw, 2.4, -sl / 2], [sw, 2.4, sl / 2], 0.07, play[0], { seg: sg(6, 4, 4), lod: 1, name: 'swing bar' });
    for (let i = 0; i < 2; i++) {
      const z = -sl / 4 + i * (sl / 2);
      k.box([sw, 0.55, z], [0.45, 0.05, 0.25], 'rubber', { lod: 1, ...O, name: 'seat' });
      if (near) for (const dz of [-0.18, 0.18]) k.limb([sw, 0.6, z + dz], [sw, 2.4, z + dz], 0.015, 'metal', { seg: 3, lod: 0 });
    }
    // a slide tower in the middle: a platform on posts, a little roof, a ladder at the back, the slide to the front
    const tx = 0.5, tz = -S * 0.15, ph2 = 1.5;
    for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) k.limb([tx + dx, 0.04, tz + dz], [tx + dx, ph2 + 1.3, tz + dz], 0.07, postSlot, { seg: sg(6, 4, 4), lod: 1 });
    k.box([tx, ph2, tz], [1.6, 0.12, 1.6], wood, { lod: 1, ...O, name: 'platform' });
    k.gable([tx, ph2 + 1.3, tz], [1.9, 0.6, 1.9], play[1], { lod: 1, ...O, name: 'tower roof' });
    k.profile([tx, 0.04, tz + 0.8], [[0, ph2 + 0.1], [0, ph2 - 0.1], [2.6, 0.05], [2.9, 0.05], [2.9, 0.3]], 0.6, play[2], { rotY: -90, lod: 1, name: 'slide' });
    if (near) { for (const dx of [-0.3, 0.3]) k.limb([tx + dx, 0.04, tz - 1.4], [tx + dx, ph2 + 0.1, tz - 0.8], 0.04, 'metal', { seg: 4, lod: 0 }); for (let i = 1; i < 5; i++) { const t = i / 5; k.limb([tx - 0.3, 0.04 + t * ph2, tz - 1.4 + t * 0.6], [tx + 0.3, 0.04 + t * ph2, tz - 1.4 + t * 0.6], 0.025, 'metal', { seg: 3, lod: 0 }); } }
    // a seesaw on the right
    const ssx = h - 2.2, ssz = -S * 0.15;
    k.box([ssx, 0.04, ssz], [0.3, 0.45, 0.4], 'metal_dark', { lod: 1, ...O });
    k.limb([ssx - 1.6, 0.35, ssz], [ssx + 1.6, 0.75, ssz], 0.1, play[3], { seg: 4, lod: 1, name: 'seesaw' });
    // a sandbox at the front right, benches for parents on the front edge
    const bx = h - 2.6, bz = S * 0.22;
    const sandOk = bx + 1.5 < tx - 0.5 || bx - 1.5 > tx + 0.5 || bz + 1.5 < tz + 0.7 || bz - 1.5 > tz + 3.9;   // a small playground: no sandbox under the slide
    if (sandOk) {
      for (const s of [-1, 1]) { k.box([bx, 0.04, bz + s * 1.3], [2.8, 0.25, 0.2], 'wood', { lod: 1, ...O }); k.box([bx + s * 1.3, 0.04, bz], [0.2, 0.25, 2.4], 'wood', { lod: 1, ...O }); }
      k.box([bx, 0.04, bz], [2.4, 0.12, 2.4], 'tan', { lod: 1, ...O, name: 'sand' });
    }
    if (near) k.place('street_kit', [-h + 3, 0.04, S * 0.4 - 0.6], { piece: 'bench' }, 180);
    return;
  }

  if (piece === 'gazebo') {                                                  // a square pavilion on a low floor, railings on three sides, a pyramid roof
    const S = Math.min(8, Math.max(3.5, p.size || 5)), r = S / 2, H = 2.6, floor = k.pick(['wood', 'stone', 'concrete'], 'floor');
    k.box([0, -0.03, 0], [S, 0.43, S], floor, { name: 'floor' });                                   // top 0.4
    k.frustum([0, H + 0.2, 0], [S + 0.9, 1.4, S + 0.9], [0, 0], roof, { name: 'roof' });
    for (const s of [-1, 1]) { k.box([0, H, s * (r - 0.2)], [S - 0.2, 0.2, 0.16], postSlot, { lod: 1, ...O }); k.box([s * (r - 0.2), H, 0], [0.16, 0.2, S - 0.56], postSlot, { lod: 1, ...O }); }
    const P = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [-1, 1], [-1, 0]].map(([a, b]) => [a * (r - 0.2), b * (r - 0.2)]);
    for (const [x, z] of [...P, [0, r - 0.2]].filter((q, i) => i !== 7)) k.limb([x, 0.4, z], [x, H, z], 0.09, postSlot, { seg: sg(6, 4, 4), lod: 1, name: 'post' });
    for (let i = 0; i < P.length - 1; i++) {                               // railings round all but the front (+Z, between the last two posts)
      const [x, z] = P[i], [x2, z2] = P[i + 1];
      if (z === r - 0.2 && z2 === r - 0.2) continue;
      k.limb([x, 1.3, z], [x2, 1.3, z2], 0.045, postSlot, { seg: 4, lod: 1, name: 'rail' });
      if (near) for (let j = 1; j < 4; j++) { const t = j / 4, px = x + (x2 - x) * t, pz = z + (z2 - z) * t; k.limb([px, 0.4, pz], [px, 1.3, pz], 0.02, postSlot, { seg: 3, lod: 0 }); }
    }
    k.box([0, -0.03, r + 0.35], [1.4, 0.23, 0.7], 'stone', { lod: 1, ...O, name: 'step' });
    if (near) k.ball([0, H + 1.65, 0], 0.12, 'brass', { lod: 0 });
    return;
  }

  if (piece === 'knoll') {                                                   // a low grass mound (and sometimes a second, smaller one)
    const S = Math.min(24, Math.max(4, p.size || 12)), r = S / 2;
    k.cyl([0, -0.03, 0], r, r * 0.16, 'grass', { rTop: r * 0.45, seg: sg(14, 10, 5), name: 'knoll' });
    k.cyl([0, r * 0.16 - 0.03, 0], r * 0.45, r * 0.05, 'grass', { rTop: r * 0.12, seg: sg(14, 10, 6), lod: 1, ...O });
    if (variant >= 2 && S > 8) k.cyl([r * 0.75, -0.03, r * 0.55], r * 0.38, r * 0.08, 'grass', { rTop: r * 0.12, seg: sg(10, 8, 6), lod: 1, ...O });
    return;
  }

  if (piece === 'picnic') {                                                  // two or three picnic tables with benches
    const S = Math.min(14, Math.max(5, p.size || 8)), n = Math.max(1, Math.min(2 + (variant % 2), Math.floor(S / 2.7)));   // ≥ 2.7 m apart: tables and benches never overlap
    for (let i = 0; i < n; i++) {
      const x = -S / 2 + (i + 0.5) * (S / n), z = (rs[i] - 0.5) * 1.6, ry = (rs[i + 4] - 0.5) * 50;
      k.box([x, 0.72, z], [1.8, 0.06, 0.8], wood, { rotY: ry, lod: i === 0 ? 2 : 1, ...O, name: 'table' });
      for (const s of [-1, 1]) {
        const c = Math.cos((ry * Math.PI) / 180), sn = Math.sin((ry * Math.PI) / 180), bx = x + sn * s * 0.75, bz = z + c * s * 0.75;
        k.box([bx, 0.44, bz], [1.8, 0.05, 0.3], wood, { rotY: ry, lod: 1, ...O, name: 'bench' });
        for (const t of [-0.7, 0.7]) { const lx = x + c * t, lz = z - sn * t; k.limb([lx + sn * s * 0.75, 0, lz + c * s * 0.75], [lx, 0.72, lz], 0.05, wood, { seg: 4, lod: 1 }); }
      }
    }
  }
}
