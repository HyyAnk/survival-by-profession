// Post-apocalypse stylized remains (D3, docs/world-disaster.md):
// clean cartoon slumped figures (Day 1–12) and clean white-grey cartoon skeletons in torn clothing (Day 10–60+).
// STRICT CHANNEL CONTENT RULE: ZERO blood, ZERO gore, ZERO wounds — palette slots only.

export const meta = {
  id: 'apocalypse_remains',
  kit: 1,
  group: 'prop',
  title: 'Post-apocalypse stylized remains and clean skeletons (no gore)',
  status: 'review',
  author: 'antigravity',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['skeleton_clean', 'corpse_slump'],
  poses: ['prone', 'wall_sit', 'crawl_reach', 'barricade_fall'],
  footprint: [2.8, 2.8],
  params: { piece: { any: 'pieces' }, pose: { any: 'poses' } },
  defaults: { piece: 'skeleton_clean', pose: 'prone', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'skeleton prone', piece: 'skeleton_clean', pose: 'prone', seed: 1 },
    { name: 'skeleton wall sit', piece: 'skeleton_clean', pose: 'wall_sit', seed: 3 },
    { name: 'skeleton crawl reach', piece: 'skeleton_clean', pose: 'crawl_reach', seed: 5 },
    { name: 'skeleton barricade fall', piece: 'skeleton_clean', pose: 'barricade_fall', seed: 7 },
    { name: 'corpse prone', piece: 'corpse_slump', pose: 'prone', seed: 2 },
    { name: 'corpse wall sit', piece: 'corpse_slump', pose: 'wall_sit', seed: 4 },
  ],
};

const O = { solid: false };

export function build(k, p) {
  const piece = p.piece || 'skeleton_clean';
  const pose = p.pose || 'prone';
  const near = k.lod === 0;
  const sg = near ? 7 : 5;
  const coat = k.pick(['fabric', 'olive', 'tan', 'accent']);
  const pants = k.pick(['gun_black', 'metal_dark', 'fabric']);

  if (piece === 'corpse_slump') {
    const skin = 'stone';
    if (pose === 'wall_sit') {
      // Sitting slumped against a wall/tyre (-Z behind)
      k.ball([0, 0.22, -0.18], 0.20, pants, { lod: 1, squash: [1.1, 0.75, 1.0], ...O });
      k.limb([0, 0.22, -0.22], [0.06, 0.68, -0.14], 0.14, coat, { lod: 1, seg: sg, rEnd: 0.13, ...O });
      k.ball([0.10, 0.86, -0.06], 0.19, skin, { lod: 1, detail: near ? 1 : 0, ...O });
      // Legs sprawled forward (+Z)
      k.limb([-0.10, 0.16, -0.12], [-0.18, 0.12, 0.36], 0.065, pants, { lod: 1, seg: sg, ...O });
      k.limb([-0.18, 0.12, 0.36], [-0.20, 0.06, 0.78], 0.055, pants, { lod: 1, seg: sg, ...O });
      k.limb([0.10, 0.16, -0.12], [0.16, 0.24, 0.26], 0.065, pants, { lod: 1, seg: sg, ...O });
      k.limb([0.16, 0.24, 0.26], [0.14, 0.06, 0.56], 0.055, pants, { lod: 1, seg: sg, ...O });
      // Loose arms
      k.limb([-0.14, 0.60, -0.14], [-0.26, 0.22, 0.06], 0.045, coat, { lod: 1, seg: sg, ...O });
      k.limb([0.16, 0.60, -0.14], [0.24, 0.14, 0.12], 0.045, coat, { lod: 1, seg: sg, ...O });
      if (near) {
        k.box([-0.20, 0.02, 0.82], [0.10, 0.09, 0.18], 'rubber', { lod: 0, ...O });
        k.box([0.14, 0.02, 0.60], [0.10, 0.09, 0.18], 'rubber', { lod: 0, ...O });
      }
      return;
    }

    // Prone / crawl_reach / barricade_fall: lying face-down/angled on ground
    const reach = pose === 'crawl_reach';
    const twist = pose === 'barricade_fall' ? 0.22 : 0.08;
    k.ball([0, 0.15, 0.12], 0.18, coat, { lod: 1, squash: [1.15, 0.65, 1.4], ...O });
    k.ball([0, 0.14, -0.18], 0.16, pants, { lod: 1, squash: [1.05, 0.65, 1.1], ...O });
    k.ball([twist * 0.4, 0.19, 0.48], 0.19, skin, { lod: 1, detail: near ? 1 : 0, ...O });
    // Legs behind (-Z)
    k.limb([-0.10, 0.10, -0.22], [-0.16, 0.07, -0.68], 0.06, pants, { lod: 1, seg: sg, ...O });
    k.limb([-0.16, 0.07, -0.68], [-0.14, 0.05, -1.06], 0.05, pants, { lod: 1, seg: sg, ...O });
    k.limb([0.10, 0.10, -0.22], [0.22, 0.08, -0.62], 0.06, pants, { lod: 1, seg: sg, ...O });
    k.limb([0.22, 0.08, -0.62], [0.12, 0.05, -0.98], 0.05, pants, { lod: 1, seg: sg, ...O });
    // Arms forward/out
    k.limb([0.16, 0.14, 0.24], [0.22, 0.06, reach ? 0.88 : 0.56], 0.045, coat, { lod: 1, seg: sg, ...O });
    k.limb([-0.16, 0.14, 0.24], [-0.38, 0.06, 0.36], 0.045, coat, { lod: 1, seg: sg, ...O });
    if (near) {
      k.box([-0.14, 0.01, -1.10], [0.10, 0.08, 0.17], 'rubber', { lod: 0, ...O });
      k.box([0.12, 0.01, -1.02], [0.10, 0.08, 0.17], 'rubber', { lod: 0, ...O });
    }
    return;
  }

  // ---- skeleton_clean: stylized white-grey cartoon bones + torn fabric scraps ----
  const bone = 'paper', rib = 'concrete';
  const skull = (c, yaw = 0, pitch = 0) => {
    k.ball(c, 0.175, bone, { lod: 1, detail: near ? 1 : 0, squash: [0.95, 1.0, 1.02], ...O });
    if (near) {
      const r = (yaw * Math.PI) / 180, p2 = (pitch * Math.PI) / 180;
      const fwd = [Math.sin(r) * Math.cos(p2), Math.sin(p2), Math.cos(r) * Math.cos(p2)];
      const rt = [Math.cos(r), 0, -Math.sin(r)];
      for (const s of [-1, 1]) {
        const ex = c[0] + fwd[0] * 0.145 + rt[0] * s * 0.062;
        const ey = c[1] + fwd[1] * 0.145 + 0.02;
        const ez = c[2] + fwd[2] * 0.145 + rt[2] * s * 0.062;
        k.ball([ex, ey, ez], 0.036, 'gun_black', { lod: 0, ...O });
      }
      // Jaw box under skull
      k.box([c[0] + fwd[0] * 0.06, c[1] - 0.16, c[2] + fwd[2] * 0.06], [0.14, 0.07, 0.14], rib, { lod: 0, rotY: yaw, ...O });
    }
  };

  if (pose === 'wall_sit') {
    // Pelvis + torn jacket torso leaning back against -Z
    k.box([0, 0.04, -0.18], [0.26, 0.14, 0.16], rib, { lod: 1, ...O });
    k.limb([0, 0.16, -0.22], [0.05, 0.66, -0.14], 0.04, bone, { lod: 1, seg: sg, ...O });
    // Torn coat wrap around ribcage
    k.limb([0.02, 0.26, -0.20], [0.04, 0.60, -0.15], 0.125, coat, { lod: 1, seg: sg, ...O });
    if (near) for (let i = 0; i < 3; i++) {
      const ry = 0.34 + i * 0.095;
      k.limb([-0.11, ry, -0.13], [0.13, ry, -0.13], 0.02, bone, { lod: 0, seg: 5, ...O });
    }
    skull([0.08, 0.80, -0.04], 15, -25);
    // Bone legs splayed forward
    k.limb([-0.09, 0.10, -0.12], [-0.20, 0.07, 0.34], 0.032, bone, { lod: 1, seg: sg, ...O });
    k.limb([-0.20, 0.07, 0.34], [-0.22, 0.04, 0.76], 0.025, bone, { lod: 1, seg: sg, ...O });
    k.limb([0.09, 0.10, -0.12], [0.16, 0.18, 0.26], 0.032, bone, { lod: 1, seg: sg, ...O });
    k.limb([0.16, 0.18, 0.26], [0.18, 0.04, 0.64], 0.025, bone, { lod: 1, seg: sg, ...O });
    // Bone arms
    k.limb([-0.14, 0.56, -0.14], [-0.26, 0.18, 0.06], 0.024, bone, { lod: 1, seg: sg, ...O });
    k.limb([0.15, 0.56, -0.14], [0.24, 0.12, 0.14], 0.024, bone, { lod: 1, seg: sg, ...O });
    if (near) {
      k.box([-0.22, 0.01, 0.80], [0.09, 0.06, 0.16], 'rubber', { lod: 0, ...O });
      k.box([0.18, 0.01, 0.68], [0.09, 0.06, 0.16], 'rubber', { lod: 0, ...O });
    }
    return;
  }

  // Prone / crawl_reach / barricade_fall
  const reach = pose === 'crawl_reach';
  const tilt = pose === 'barricade_fall' ? 0.18 : 0.05;
  // Spine + pelvis
  k.box([0, 0.03, -0.22], [0.25, 0.10, 0.16], rib, { lod: 1, rotY: tilt * 40, ...O });
  k.limb([0, 0.09, -0.18], [tilt * 0.2, 0.11, 0.34], 0.036, bone, { lod: 1, seg: sg, ...O });
  // Torn jacket remnant over upper back + exposed ribs
  k.ball([tilt * 0.15, 0.11, 0.14], 0.14, coat, { lod: 1, squash: [1.15, 0.45, 1.3], ...O });
  if (near) for (let i = 0; i < 3; i++) {
    const rz = 0.04 + i * 0.10;
    k.limb([-0.12, 0.13, rz], [0.13, 0.13, rz], 0.02, bone, { lod: 0, seg: 5, ...O });
  }
  skull([tilt * 0.3, 0.18, 0.52], reach ? 12 : 45, -15);
  // Bone legs + torn trouser cloth on thigh
  k.limb([-0.09, 0.06, -0.26], [-0.17, 0.05, -0.70], 0.036, pants, { lod: 1, seg: sg, ...O });
  k.limb([-0.17, 0.05, -0.70], [-0.14, 0.04, -1.06], 0.024, bone, { lod: 1, seg: sg, ...O });
  k.limb([0.09, 0.06, -0.26], [0.22, 0.05, -0.64], 0.032, bone, { lod: 1, seg: sg, ...O });
  k.limb([0.22, 0.05, -0.64], [0.14, 0.04, -0.98], 0.024, bone, { lod: 1, seg: sg, ...O });
  // Bone arms
  k.limb([0.14, 0.10, 0.26], [0.20, 0.05, reach ? 0.62 : 0.44], 0.024, bone, { lod: 1, seg: sg, ...O });
  k.limb([0.20, 0.05, reach ? 0.62 : 0.44], [0.14, 0.04, reach ? 0.94 : 0.58], 0.022, bone, { lod: 1, seg: sg, ...O });
  k.limb([-0.14, 0.10, 0.26], [-0.36, 0.05, 0.36], 0.024, bone, { lod: 1, seg: sg, ...O });
  if (near) {
    k.box([0.14, 0.01, -1.02], [0.09, 0.06, 0.16], 'rubber', { lod: 0, ...O });
    if (reach) k.cyl([0.10, 0.04, 1.05], 0.035, 0.18, 'plastic_blue', { lod: 0, seg: 6, rotZ: 88, rotY: 22, ...O });
  }
}
