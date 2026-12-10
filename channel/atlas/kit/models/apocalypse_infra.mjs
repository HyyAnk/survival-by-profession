// Post-apocalypse infrastructure & checkpoint ruins (D3, docs/world-disaster.md):
// fallen street lamp/signal poles with sagging cables, sheared hydrants, leafless charred trees,
// toppled retail shelves / cafe sets, and overrun military/police checkpoint ruins.

export const meta = {
  id: 'apocalypse_infra',
  kit: 1,
  group: 'prop',
  title: 'Post-apocalypse street infrastructure and checkpoint ruins',
  status: 'review',
  author: 'antigravity',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['fallen_pole', 'broken_hydrant', 'burnt_tree', 'looted_shelf', 'checkpoint_ruin'],
  footprint: [7.2, 7.2],
  params: { piece: { any: 'pieces' } },
  defaults: { piece: 'checkpoint_ruin', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'checkpoint ruin', piece: 'checkpoint_ruin', seed: 4 },
    { name: 'fallen lamp pole', piece: 'fallen_pole', seed: 2 },
    { name: 'burnt tree', piece: 'burnt_tree', seed: 7 },
    { name: 'broken hydrant', piece: 'broken_hydrant', seed: 5 },
    { name: 'looted shop shelf', piece: 'looted_shelf', seed: 3 },
  ],
};

const O = { solid: false };

export function build(k, p) {
  const piece = p.piece || 'checkpoint_ruin';
  const near = k.lod === 0;

  if (piece === 'fallen_pole') {
    const sg = near ? 8 : 5;
    // Snapped stump at z = -1.6, bent pole lying across to z = +1.8
    k.cyl([0, 0, -1.6], 0.14, 0.22, 'concrete', { lod: 1, seg: sg, ...O });
    k.limb([0, 0.12, -1.6], [0, 0.58, -1.52], 0.085, 'metal_dark', { lod: 1, seg: sg, rEnd: 0.075, ...O });
    k.limb([0, 0.56, -1.50], [0.18, 0.12, 1.75], 0.075, 'metal_dark', { lod: 2, seg: sg, rEnd: 0.055, ...O });
    // Lantern / signal housing at tip
    k.box([0.22, 0.06, 1.95], [0.34, 0.18, 0.52], 'metal_dark', { lod: 1, rotY: 14, rotZ: 24, ...O });
    if (near) {
      k.box([0.24, 0.03, 1.98], [0.24, 0.06, 0.36], 'screen_off', { lod: 0, rotY: 14, rotZ: 24, ...O });
      k.cable([-0.2, 0.42, -1.45], [0.15, 0.08, 1.4], { sag: 0.22, r: 0.022, n: 6, seg: 4, mat: 'cable', lod: 0 });
    }
    k.collider([0.1, 0.25, 0.2], [0.4, 0.5, 3.4], -3, 'solid');
    return;
  }

  if (piece === 'broken_hydrant') {
    // Tilted sheared hydrant body + nozzle caps + flat puddle
    k.cyl([0, 0, 0], 0.14, 0.58, 'plastic_red', { lod: 1, seg: near ? 8 : 6, rotZ: 28, rotX: 12, ...O });
    k.cyl([0.18, 0.44, 0.08], 0.16, 0.12, 'plastic_red', { lod: 1, seg: near ? 8 : 6, rotZ: 28, rotX: 12, ...O });
    if (near) {
      for (const sx of [-1, 1]) k.cyl([sx * 0.18, 0.34, 0.04], 0.05, 0.12, 'metal', { lod: 0, seg: 6, rotZ: 90 + 28, ...O });
    }
    k.cyl([0.25, 0.012, 0.2], 0.95, 0.02, 'water', { lod: 1, seg: near ? 12 : 8, ...O });
    return;
  }

  if (piece === 'burnt_tree') {
    const s = 0.85 + k.rng() * 0.35, lean = (k.rng() - 0.5) * 0.6;
    const sg = near ? 7 : 5;
    // Blackened trunk + 2 main forks at LOD2 (<= 20 tris? Keep LOD2 to trunk + 1 branch = 10-12 tris!)
    k.limb([0, 0, 0], [lean * 0.5, 2.4 * s, 0.1], 0.24 * s, 'soot', { lod: 2, seg: 4, rEnd: 0.15 * s, caps: false, ...O });
    k.limb([lean * 0.45, 2.2 * s, 0.08], [lean + 1.1 * s, 4.1 * s, 0.5 * s], 0.13 * s, 'soot', { lod: 2, seg: 4, rEnd: 0.05 * s, caps: false, ...O });
    // Extra charred stubs at LOD1 / LOD0
    k.limb([lean * 0.45, 2.0 * s, 0.06], [lean - 1.05 * s, 3.8 * s, -0.45 * s], 0.12 * s, 'trunk_dk', { lod: 1, seg: sg, rEnd: 0.04 * s, ...O });
    k.limb([lean * 0.3, 1.7 * s, 0.0], [lean * 0.2 - 0.3 * s, 3.2 * s, 1.0 * s], 0.10 * s, 'soot', { lod: 1, seg: sg, rEnd: 0.03 * s, ...O });
    if (near) {
      k.limb([lean + 0.65 * s, 3.3 * s, 0.3 * s], [lean + 1.45 * s, 4.4 * s, 0.1 * s], 0.05 * s, 'trunk_dk', { lod: 0, seg: 5, rEnd: 0.02 * s, ...O });
      k.limb([lean - 0.65 * s, 3.1 * s, -0.3 * s], [lean - 1.35 * s, 4.2 * s, 0.2 * s], 0.05 * s, 'soot', { lod: 0, seg: 5, rEnd: 0.02 * s, ...O });
      k.cyl([0, 0.014, 0], 0.85 * s, 0.022, 'soot', { lod: 0, seg: 8, ...O });
    }
    return;
  }

  if (piece === 'looted_shelf') {
    const kind = k.pick(['shelf', 'cafe']);
    if (kind === 'shelf') {
      // Tipped metal store rack lying at an angle + spilled boxes
      k.box([0, 0.16, 0], [1.4, 1.7, 0.44], 'metal_dark', { lod: 1, rotX: 76, rotY: 18, ...O });
      for (const yOff of [-0.45, 0.0, 0.45]) {
        k.box([0.06, 0.22 + yOff * 0.15, yOff * 0.85], [1.34, 0.04, 0.40], 'metal', { lod: 1, rotX: 76, rotY: 18, ...O });
      }
      if (near) {
        for (let i = 0; i < 5; i++) {
          k.box([(k.rng() - 0.5) * 1.4, 0.02 + (i % 2) * 0.02, 0.65 + (k.rng() - 0.5) * 0.7], [0.22, 0.16, 0.18], k.pick(['cardboard', 'plastic_red', 'plastic_blue']), { lod: 0, rotY: k.rng() * 360, ...O });
        }
      }
    } else {
      // Overturned café table & chair
      k.cyl([-0.35, 0.35, 0], 0.42, 0.04, 'wood', { lod: 1, seg: near ? 10 : 6, rotZ: 74, rotY: 20, ...O });
      k.limb([-0.35, 0.35, 0], [0.25, 0.18, 0.08], 0.03, 'metal_dark', { lod: 1, seg: 5, ...O });
      k.box([0.65, 0.04, -0.25], [0.46, 0.46, 0.46], 'accent', { lod: 1, rotZ: -86, rotY: -32, ...O });
    }
    return;
  }

  // checkpoint_ruin: angled concrete jersey barriers + torn sandbags + knocked-over floodlight + empty ammo crate
  const jersey = (at, rotY) => {
    k.profile(at, [[-0.30, 0], [0.30, 0], [0.18, 0.24], [0.10, 0.82], [-0.10, 0.82], [-0.18, 0.24]], 2.1, 'concrete', { lod: 1, rotY: rotY + 90, ...O });
    k.collider([at[0], 0.41, at[2]], [2.1, 0.82, 0.6], rotY, 'solid');
  };
  jersey([-1.3, 0, -0.2], -18);
  jersey([1.25, 0, 0.45], 28);
  // Sandbag cluster knocked open behind the gap
  for (let i = 0; i < (near ? 6 : 3); i++) {
    const sx = -0.35 + (i % 3) * 0.42 + (k.rng() - 0.5) * 0.15, sz = -0.75 - Math.floor(i / 3) * 0.28;
    const sy = i >= 3 ? 0.24 : 0.08;
    k.ball([sx, sy, sz], 0.22, i % 2 ? 'tan' : 'canvas', { lod: i < 3 ? 1 : 0, squash: [1.45, 0.55, 0.9], rotY: (k.rng() - 0.5) * 28, ...O });
  }
  // Empty olive ammo crate + tipped tripod work light
  k.box([0.35, 0.02, -1.25], [0.75, 0.32, 0.38], 'olive', { lod: 1, rotY: -42, ...O });
  if (near) {
    k.limb([-1.5, 0.14, -1.2], [-0.1, 0.22, -1.75], 0.032, 'plastic_yellow', { lod: 0, seg: 5, ...O });
    k.box([-0.05, 0.14, -1.78], [0.28, 0.22, 0.18], 'metal_dark', { lod: 0, rotY: 32, rotZ: 22, ...O });
  }
}
