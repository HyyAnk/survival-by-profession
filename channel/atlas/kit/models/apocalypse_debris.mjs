// Post-apocalypse street debris props (D3, docs/world-disaster.md): paper scatter, trash piles, broken glass spills,
// rubble mounds with rebar, spilled evacuation luggage, tipped shopping carts, and road skid/scorch marks.
// Every piece sits on y = 0 (or +0.055 on carriageways for road decals), stays inside footprint, and uses palette slots only.

export const meta = {
  id: 'apocalypse_debris',
  kit: 1,
  group: 'prop',
  title: 'Post-apocalypse street debris and clutter',
  status: 'review',
  author: 'antigravity',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['paper_scatter', 'trash_pile', 'glass_spill', 'rubble_mound', 'luggage_spill', 'cart_tipped', 'skid_scorch'],
  footprint: [5.0, 5.0],
  params: { piece: { any: 'pieces' } },
  defaults: { piece: 'trash_pile', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'trash pile', piece: 'trash_pile', seed: 3 },
    { name: 'paper scatter', piece: 'paper_scatter', seed: 5 },
    { name: 'glass spill', piece: 'glass_spill', seed: 7 },
    { name: 'rubble mound', piece: 'rubble_mound', seed: 2 },
    { name: 'luggage spill', piece: 'luggage_spill', seed: 9 },
    { name: 'tipped shopping cart', piece: 'cart_tipped', seed: 4 },
    { name: 'skid and scorch', piece: 'skid_scorch', seed: 6 },
  ],
};

const O = { solid: false };

export function build(k, p) {
  const piece = p.piece || 'trash_pile';
  const near = k.lod === 0;

  if (piece === 'paper_scatter') {
    const n = near ? k.int(10, 16) : 5;
    for (let i = 0; i < n; i++) {
      const x = (k.rng() - 0.5) * 3.4, z = (k.rng() - 0.5) * 3.4;
      const w = 0.22 + k.rng() * 0.24, d = 0.28 + k.rng() * 0.28;
      const mat = k.pick(['paper', 'paper', 'sign', 'cardboard']);
      const ry = k.rng() * 360;
      k.box([x, 0.014 + i * 0.012, z], [w, 0.02, d], mat, { lod: i < 5 ? 1 : 0, rotY: ry, ...O });
    }
    return;
  }

  if (piece === 'trash_pile') {
    const binCol = k.pick(['plastic_green', 'metal_dark', 'plastic_blue']);
    // Tipped bin lying on its side
    k.cyl([-0.45, 0.24, -0.15], 0.24, 0.72, binCol, { lod: 1, seg: near ? 10 : 6, rTop: 0.28, rotZ: 82, rotY: 24, ...O });
    // Ripping bin bags
    const nBags = k.int(2, 4);
    for (let i = 0; i < nBags; i++) {
      const bx = -0.1 + i * 0.34 + (k.rng() - 0.5) * 0.2, bz = 0.15 + (k.rng() - 0.5) * 0.55;
      const r = 0.22 + k.rng() * 0.1;
      k.ball([bx, r * 0.65, bz], r, i % 2 ? 'plastic_black' : 'gun_black', { lod: i < 2 ? 1 : 0, squash: [1.15, 0.65, 1.05], ...O });
    }
    // Crushed cardboard box + stray cartons & papers
    k.box([0.55, 0.02, -0.28], [0.46, 0.22, 0.38], 'cardboard', { lod: 1, rotY: 32, rotZ: -12, ...O });
    if (near) {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + k.rng() * 0.35, rad = 0.58 + (i % 2) * 0.28;
        k.box([Math.cos(ang) * rad, 0.012 + i * 0.011, Math.sin(ang) * rad], [0.20, 0.02, 0.25], k.pick(['paper', 'cardboard']), { lod: 0, rotY: k.rng() * 360, rotX: 3 + i * 2.5, ...O });
      }
      k.cyl([0.35, 0.04, 0.55], 0.04, 0.14, 'plastic_red', { lod: 0, seg: 6, rotZ: 88, rotY: 40, ...O });
      k.cyl([-0.75, 0.04, 0.42], 0.04, 0.15, 'metal', { lod: 0, seg: 6, rotZ: 88, rotY: -25, ...O });
    }
    return;
  }

  if (piece === 'glass_spill') {
    const n = near ? k.int(12, 18) : 6;
    for (let i = 0; i < n; i++) {
      const a = (k.rng() - 0.5) * 1.9, dist = 0.15 + k.rng() * 1.35;
      const x = Math.sin(a) * dist, z = Math.cos(a) * dist * 0.7 - 0.3;
      const w = 0.10 + k.rng() * 0.22, d = 0.12 + k.rng() * 0.26;
      const mat = i % 3 === 0 ? 'glass_clear' : 'glass_dark';
      k.wedge([x, 0.014 + i * 0.010, z], [w, 0.022, d], mat, { lod: i < 6 ? 1 : 0, rotY: k.rng() * 360, rotX: 2 + (i % 5) * 3.5, rotZ: ((i % 3) - 1) * 4.5, ...O });
    }
    return;
  }

  if (piece === 'rubble_mound') {
    // Low coarse base chunk at LOD2 so piles stay grounded from afar
    k.ball([0, 0.16, 0], 0.55, 'concrete', { lod: 2, squash: [1.5, 0.48, 1.3], ...O });
    const n = near ? 10 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k.rng() * 0.5, rad = 0.18 + k.rng() * 0.85;
      const sx = 0.24 + k.rng() * 0.36, sy = 0.14 + k.rng() * 0.24, sz = 0.22 + k.rng() * 0.34;
      const y = rad < 0.45 ? 0.16 + k.rng() * 0.16 : 0.0;
      const mat = k.pick(['concrete', 'stone', 'wall_a', 'wall_c', 'rust']);
      k.box([Math.cos(a) * rad, y, Math.sin(a) * rad], [sx, sy, sz], mat, { lod: i < 5 ? 1 : 0, rotY: k.rng() * 360, rotX: (k.rng() - 0.5) * 28, rotZ: (k.rng() - 0.5) * 28, ...O });
    }
    if (near) {
      for (let i = 0; i < 3; i++) {
        const ax = (i - 1) * 0.35, az = (k.rng() - 0.5) * 0.4;
        k.limb([ax, 0.15, az], [ax + (k.rng() - 0.5) * 0.5, 0.62 + k.rng() * 0.25, az + 0.3], 0.022, i % 2 ? 'metal_dark' : 'rust', { lod: 0, seg: 5, ...O });
      }
    }
    return;
  }

  if (piece === 'luggage_spill') {
    const col1 = k.pick(['fabric', 'plastic_red', 'leather', 'plastic_blue']);
    const col2 = k.pick(['olive', 'tan', 'leather', 'fabric']);
    // Open suitcase (two hinged halves)
    k.box([-0.25, 0.01, 0.0], [0.68, 0.14, 0.46], col1, { lod: 1, rotY: 18, ...O });
    k.box([-0.42, 0.14, -0.28], [0.68, 0.10, 0.46], col1, { lod: 1, rotY: 18, rotX: -68, ...O });
    if (near) k.box([-0.25, 0.14, 0.0], [0.46, 0.05, 0.32], 'paper', { lod: 0, rotY: 22, ...O });
    // Duffel bag + backpack
    k.ball([0.48, 0.16, 0.22], 0.24, col2, { lod: 1, squash: [1.3, 0.72, 0.9], rotY: -34, ...O });
    if (near) {
      k.box([0.12, 0.015, 0.55], [0.28, 0.03, 0.22], 'accent', { lod: 0, rotY: 42, ...O });
      k.cyl([-0.55, 0.04, 0.48], 0.04, 0.20, 'plastic_blue', { lod: 0, seg: 6, rotZ: 88, rotY: 15, ...O });
    }
    return;
  }

  if (piece === 'cart_tipped') {
    // Shopping trolley lying on its side (rotZ ~ 84°)
    const frameMat = 'metal', gripMat = 'plastic_red';
    // Base frame + tipped basket shell
    k.box([0.0, 0.04, 0.0], [0.56, 0.05, 0.92], frameMat, { lod: 1, rotZ: 84, rotY: 12, ...O });
    k.box([-0.28, 0.22, 0.0], [0.54, 0.46, 0.78], frameMat, { lod: 1, rotZ: 84, rotY: 12, ...O });
    k.limb([-0.55, 0.24, -0.42], [-0.55, 0.72, -0.42], 0.025, gripMat, { lod: 1, seg: 6, ...O });
    // Wheels sticking out on the raised side
    for (const [wx, wz] of [[0.08, -0.36], [0.08, 0.36], [0.06, -0.34], [0.06, 0.34]]) {
      k.cyl([wx, 0.12, wz], 0.06, 0.03, 'tire', { lod: 0, seg: 8, rotZ: 84, ...O });
    }
    if (near) {
      for (let i = 0; i < 4; i++) {
        k.box([-0.3 + i * 0.08, 0.02 + i * 0.005, 0.42 + (i % 2) * 0.22], [0.16, 0.08, 0.12], i % 2 ? 'cardboard' : 'plastic_green', { lod: 0, rotY: i * 48, ...O });
      }
    }
    return;
  }

  // skid_scorch: dual curved tyre skid streaks leading to an irregular blast/fire scorch mark (raised +0.055 over road)
  const yRoad = 0.056;
  for (const side of [-0.65, 0.65]) {
    k.box([side, yRoad, -0.8], [0.22, 0.020, 2.1], 'tire', { lod: 1, rotY: 6, ...O });
    k.box([side + 0.16, yRoad + 0.012, 1.0], [0.22, 0.020, 1.35], 'tire', { lod: 1, rotY: 16, ...O });
  }
  k.cyl([0.2, yRoad + 0.024, 1.35], 1.15, 0.022, 'soot', { lod: 1, seg: 10, ...O });
  if (near) k.cyl([-0.35, yRoad + 0.038, 1.05], 0.65, 0.020, 'soot', { lod: 0, seg: 8, ...O });
}
