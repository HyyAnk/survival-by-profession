// Duct tape roll & torn adhesive strip (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r at [0, 0, 0], +Z forward, +Y up.
export const meta = {
  id: 'duct_tape',
  kit: 2,
  group: 'item',
  title: 'Duct tape roll & torn strip',
  status: 'review',
  author: 'SA2',
  params: {
    variant: { list: ['roll', 'strip'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'roll', state: 'new', seed: 1 },
  anchors: ['grip_r', 'tip'],
  samples: [
    { name: 'duct tape roll (new)', variant: 'roll', state: 'new', seed: 1 },
    { name: 'duct tape roll (worn, half-used)', variant: 'roll', state: 'worn', seed: 2 },
    { name: 'duct tape strip (new)', variant: 'strip', state: 'new', seed: 3 },
    { name: 'duct tape strip (worn)', variant: 'strip', state: 'worn', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10);
  const worn = p.state === 'worn';
  const tapeMat = worn
    ? k.pick(['metal_dark', 'gun_metal', 'tan'], 'worn tape colour')
    : k.pick(['metal', 'blade', 'gun_black', 'olive'], 'tape colour');
  const ctx = { worn, tapeMat };
  ({ roll, strip })[p.variant]?.(k, p, ctx);
}

function ringLoft(k, cx, rIn, rOut, h, mat, seg, opts = {}) {
  const rMid = (rIn + rOut) * 0.5;
  const thick = rOut - rIn;
  // Tangent-aligned lead-in/lead-out points eliminate the V-notch seam at a=0/2pi
  const ringPts = Array.from({ length: seg + 1 }, (_, i) => {
    const a = (i / seg) * Math.PI * 2;
    return [cx + rMid * Math.cos(a), 0, rMid * Math.sin(a)];
  });
  const path = [
    [cx + rMid, 0, -0.0005],
    ...ringPts,
    [cx + rMid, 0, 0.0005],
  ];
  const sec = [
    [-thick * 0.5, -h * 0.5],
    [thick * 0.5, -h * 0.5],
    [thick * 0.5, h * 0.5],
    [-thick * 0.5, h * 0.5],
  ];
  return k.loft(path, sec, mat, { frame: 'vertical', caps: false, ...opts });
}

// -----------------------------------------------------------------------------
// 1. ROLL: [0.12, 0.052, 0.12]
//    Hollow duct tape coil around an open cardboard core + peeled starter tab
// -----------------------------------------------------------------------------
function roll(k, p, { worn, tapeMat }) {
  const rCoreIn = 0.035;
  const rCoreOut = 0.039;
  const rOut = worn ? 0.049 : 0.060;
  const cx = -(rCoreOut + rOut) * 0.5; // grip_r [0,0,0] sits in the tape wall so fingers pass through core
  const tapeH = 0.050;
  const coreH = 0.052;
  const seg = [18, 12, 5][k.lod];

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [-1, 0, 0]);
  k.point('tip', [cx + rOut + 0.008, 0, 0.024], [0, 0, 1]);

  // Outer wound tape ring (lodOnly: 2 5-seg ring = 56 tris <= 60; smooth ring at LOD0/1)
  ringLoft(k, cx, rCoreOut, rOut, tapeH, tapeMat, 5, { lodOnly: 2 });
  if (k.lod <= 1) {
    ringLoft(k, cx, rCoreOut, rOut, tapeH, tapeMat, seg, { lod: 1 });
  }

  // Inner open cardboard tube core (LOD1/0, 2 mm taller so top/bottom lip shows cleanly)
  if (k.lod <= 1) {
    ringLoft(k, cx, rCoreIn, rCoreOut, coreH, 'cardboard', Math.min(seg, 12), { lod: 1 });
  }

  // Subtle tangential peeled starter flap lifting off the outer rim at +X
  if (k.lod <= 1) {
    k.box([cx + rOut + 0.0025, -tapeH * 0.5, 0.012], [0.0025, tapeH, 0.024], tapeMat, { lod: 1, rotY: 16 });
  }
  if (k.lod === 0) {
    // Small folded pull-tab corner at the flap tip
    k.box([cx + rOut + 0.006, -tapeH * 0.5, 0.023], [0.0025, tapeH, 0.005], 'paper', { lod: 0, rotY: 36 });
  }
}

// -----------------------------------------------------------------------------
// 2. STRIP: [0.05, 0.015, 0.22]
//    Gently arched 50 mm torn strip of duct tape
// -----------------------------------------------------------------------------
function strip(k, p, { worn, tapeMat }) {
  const w = 0.050, t = 0.0028, z0 = -0.05, z1 = 0.17, len = z1 - z0;
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  k.point('tip', [0, 0.004, z1], [0, 0, 1]);

  const archH = worn ? 0.014 : 0.010;
  const makeStripPath = (n) => Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n;
    const z = z0 + u * len;
    const y = Math.sin(u * Math.PI) * archH + (worn ? Math.sin(u * Math.PI * 2.5) * 0.002 : 0);
    return [0, y, z];
  });
  const sec = [
    [-w * 0.5, -t * 0.5],
    [w * 0.5, -t * 0.5],
    [w * 0.5, t * 0.5],
    [-w * 0.5, t * 0.5],
  ];
  k.loft(makeStripPath(3), sec, tapeMat, { frame: 'vertical', caps: true, lodOnly: 2 });
  if (k.lod <= 1) {
    k.loft(makeStripPath(k.lod === 0 ? 10 : 6), sec, tapeMat, { frame: 'vertical', caps: true, lod: 1 });
  }

  // Slightly curled/folded adhesive tab & torn serration edge at LOD0
  if (k.lod === 0) {
    k.box([0, -0.002, z0 - 0.003], [w * 0.94, 0.003, 0.007], 'paper', { lod: 0, rotX: -25 });
    k.box([0, 0.001, z1 + 0.002], [w * 0.92, 0.003, 0.006], 'paper', { lod: 0, rotX: 20 });
  }
}
