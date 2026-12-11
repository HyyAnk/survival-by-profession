// Cable / restraint zip ties: standard & heavy flex-cuff (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], strap/loop along +Z, +Y up.
export const meta = {
  id: 'zip_tie',
  kit: 2,
  group: 'item',
  title: 'Cable / restraint zip ties',
  status: 'review',
  author: 'SA2',
  params: {
    variant: { list: ['standard', 'heavy'] },
    state: { list: ['open', 'closed'] },
  },
  defaults: { variant: 'standard', state: 'open', seed: 1 },
  anchors: ['grip_r', 'tip'],
  samples: [
    { name: 'standard (open)', variant: 'standard', state: 'open', seed: 1 },
    { name: 'standard (closed loop)', variant: 'standard', state: 'closed', seed: 2 },
    { name: 'heavy flex-cuff (open)', variant: 'heavy', state: 'open', seed: 3 },
    { name: 'heavy flex-cuff (closed double loop)', variant: 'heavy', state: 'closed', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const heavy = p.variant === 'heavy';
  const closed = p.state === 'closed';
  const mat = heavy
    ? k.pick(['plastic_black', 'plastic_yellow', 'plastic_orange'], 'heavy tie colour')
    : k.pick(['plastic_white', 'plastic_black', 'plastic_yellow', 'olive'], 'standard tie colour');
  const headMat = mat === 'plastic_black' ? 'gun_black' : mat;
  const ctx = { heavy, closed, mat, headMat };
  buildTie(k, ctx);
}

function buildOvalLoop(k, cx, cz, rx, rz, w, t, mat, seg, opts = {}) {
  const path = Array.from({ length: seg + 1 }, (_, i) => {
    const a = (i / seg) * Math.PI * 2;
    return [cx + rx * Math.sin(a), 0, cz - rz * Math.cos(a)];
  });
  const sec = [[-t * 0.5, -w * 0.5], [t * 0.5, -w * 0.5], [t * 0.5, w * 0.5], [-t * 0.5, w * 0.5]];
  return k.loft(path, sec, mat, { frame: 'vertical', caps: false, ...opts });
}

function buildTie(k, { heavy, closed, mat, headMat }) {
  const strapW = heavy ? 0.011 : 0.0065;
  const strapT = heavy ? 0.0032 : 0.0025;
  const headW = heavy ? 0.018 : 0.012;
  const headH = heavy ? 0.012 : 0.009;
  const headL = heavy ? 0.022 : 0.014;
  const totalLen = heavy ? 0.36 : 0.25;

  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);

  // Locking ratchet head sits at -Z end (z = -0.040)
  const headZ = -0.040;
  k.box([0, -headH * 0.5, headZ], [headW, headH, headL], headMat, { lod: 2 });

  // Ratchet slot & heavy-duty side reinforcement ribs at LOD0 (limbs avoid coplanar Z-fighting)
  if (k.lod === 0) {
    k.limb([-strapW * 0.52, headH * 0.52, headZ], [strapW * 0.52, headH * 0.52, headZ], 0.0018, 'gun_black', { lod: 0, seg: 6 });
    if (heavy) {
      for (const sx of [-1, 1]) {
        k.limb([sx * headW * 0.48, 0, headZ - headL * 0.42], [sx * headW * 0.48, 0, headZ + headL * 0.42], 0.0018, 'gun_black', { lod: 0, seg: 6 });
      }
    }
  }

  if (!closed) {
    // Open straight strap along +Z
    const zStart = headZ + headL * 0.5;
    const zEnd = headZ + totalLen;
    const bodyEnd = zEnd - 0.024;
    k.point('tip', [0, 0, zEnd], [0, 0, 1]);

    k.box([0, -strapT * 0.5, (zStart + bodyEnd) * 0.5], [strapW, strapT, bodyEnd - zStart], mat, { lod: 2, skip: ['-z'] });
    // Tapered insertion tail tip (12 tris at LOD2)
    k.poly([
      [-strapW * 0.5, bodyEnd],
      [strapW * 0.5, bodyEnd],
      [strapW * 0.22, zEnd],
      [-strapW * 0.22, zEnd],
    ], -strapT * 0.5, strapT, mat, { lod: 2, solid: false, skip: ['-z'] });

    // Raised ratchet teeth ridges along the strap at LOD0
    if (k.lod === 0) {
      const pitch = heavy ? 0.014 : 0.012;
      for (let zz = zStart + 0.012; zz < bodyEnd - 0.012; zz += pitch) {
        k.limb([-strapW * 0.46, strapT * 0.55, zz], [strapW * 0.46, strapT * 0.55, zz], 0.0011, headMat, { lod: 0, seg: 4 });
      }
    }
  } else if (!heavy) {
    // Closed standard single wrist loop (lodOnly: 2 stand-in 4-seg = 32 tris + 12 head + 10 tail = 54 <= 60)
    const rz = 0.036, rx = 0.032, cz = headZ + headL * 0.5 + rz;
    buildOvalLoop(k, 0, cz, rx, rz, strapW, strapT, mat, 4, { lodOnly: 2 });
    if (k.lod <= 1) {
      buildOvalLoop(k, 0, cz, rx, rz, strapW, strapT, mat, k.lod === 0 ? 14 : 8, { lod: 1 });
    }
    // Protruding excess tail past the ratchet head (kept at LOD2 so length stays consistent)
    const tailEnd = headZ - 0.068;
    k.box([0, -strapT * 0.5, (headZ - headL * 0.5 + tailEnd) * 0.5], [strapW, strapT, 0.060], mat, { lod: 2, skip: ['+z'] });
    k.point('tip', [0, 0, tailEnd], [0, 0, -1]);
  } else {
    // Closed heavy double-loop riot flex-cuff
    const rz = 0.038, rx = 0.032, cz = headZ + headL * 0.5 + rz;
    // Far stand-in: single wide encompassing loop at LOD2 (40 tris + 12 head = 52 tris <= 60)
    buildOvalLoop(k, 0, cz, 0.064, rz, strapW, strapT, mat, 5, { lodOnly: 2 });
    // Near/mid: true twin side-by-side wrist loops + protruding cinch tails
    const loopSeg = k.lod === 0 ? 12 : 8;
    if (k.lod <= 1) {
      buildOvalLoop(k, -0.034, cz, rx, rz, strapW, strapT, mat, loopSeg, { lod: 1 });
      buildOvalLoop(k, 0.034, cz, rx, rz, strapW, strapT, mat, loopSeg, { lod: 1 });
      k.box([-0.005, -strapT * 0.5, headZ - headL * 0.5 - 0.025], [strapW * 0.85, strapT, 0.050], mat, { lod: 1, rotY: 12 });
      k.box([0.005, -strapT * 0.5, headZ - headL * 0.5 - 0.025], [strapW * 0.85, strapT, 0.050], mat, { lod: 1, rotY: -12 });
    }
    k.point('tip', [0, 0, headZ - headL * 0.5 - 0.050], [0, 0, -1]);
  }
}
