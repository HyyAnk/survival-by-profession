// Item sample (kit v2, docs/item-models.md): the torch family. Copy its structure for every item:
// meta with variant / state lists from items.json, one build function per variant, grips + points, a joint that moves parts,
// the same lod-2 parts at every level (only `seg` changes), no seeded choice inside "if (k.lod …)".
// Frame: held item — origin = grip_r (the right hand closes here), +Z = where the beam goes, +Y up.
export const meta = {
  id: 'flashlight',
  kit: 2,
  group: 'item',
  title: 'Torch / headlamp / glow stick',
  status: 'approved',
  author: 'claude',
  params: {
    variant: { list: ['handheld', 'big_lantern_torch', 'headlamp', 'glow_stick'] },
    state: { list: ['new', 'worn'] },
    on: { bool: true },
  },
  defaults: { variant: 'handheld', state: 'new', on: false, seed: 1 },
  anchors: ['grip_r', 'light'],
  samples: [
    { name: 'handheld, on', variant: 'handheld', on: true, seed: 1 },
    { name: 'big lantern torch', variant: 'big_lantern_torch', seed: 2 },
    { name: 'headlamp', variant: 'headlamp', on: true, seed: 3 },
    { name: 'glow stick', variant: 'glow_stick', on: true, seed: 4 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod], worn = p.state === 'worn';
  const body = worn ? 'metal_dark' : k.pick(['gun_black', 'plastic_red', 'plastic_yellow', 'olive'], 'body colour');
  const lens = p.on ? 'lamp_glow' : 'lens';
  ({ handheld, big_lantern_torch: lantern, headlamp, glow_stick: glow })[p.variant]?.(k, p, { seg, worn, body, lens });
}

// a metal tube torch: 0.255 m, held round its tail half (grip 4 cm behind the middle)
function handheld(k, p, { seg, worn, body, lens }) {
  const z = (v) => v - 0.02;                                     // design coordinates → origin at the grip
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('mount_belt', [0, 0, 0], [0, 0, 1], { up: [1, 0, 0] });
  k.limb([0, 0, z(-0.095)], [0, 0, z(0.105)], 0.016, body, { lod: 2, seg });                    // the tube
  k.limb([0, 0, z(0.105)], [0, 0, z(0.15)], 0.017, body, { lod: 2, seg, rEnd: 0.025 });         // the flared head
  k.limb([0, 0, z(0.15)], [0, 0, z(0.155)], 0.022, lens, { lod: 1, seg, caps: true });           // the lens, just in front
  k.limb([0, 0, z(-0.1)], [0, 0, z(-0.095)], 0.0175, 'rubber', { lod: 1, seg });                 // tail cap
  for (const zz of [-0.06, -0.04, -0.02, 0]) k.limb([0, 0, z(zz)], [0, 0, z(zz + 0.006)], 0.0172, 'rubber', { lod: 0, seg });   // grip rings
  if (worn) for (const zz of [0.03, 0.07]) k.limb([0, 0.003, z(zz)], [0, 0.003, z(zz + 0.012)], 0.0162, 'metal', { lod: 0, seg });   // scuffs to bare metal
  k.joint('switch', { pivot: [0, 0.017, z(0.04)], axis: [0, 0, 1], kind: 'slide', min: 0, max: 0.006 }, () => {
    k.box([0, 0.0155, z(0.04)], [0.01, 0.005, 0.016], 'rubber', { lod: 0 });
  });
  k.point('light', [0, 0, z(0.156)], [0, 0, 1], { kind: 'light', cone: 18 });
}

// a square-bodied spotlight with a carry handle on top: the hand is on the handle (grip_r = origin)
function lantern(k, p, { seg, worn, body, lens }) {
  const y = (v) => v - 0.2, H = [0, 0, 1];
  k.grip('grip_r', [0, 0, 0], H, [0, 1, 0]);                     // hand over the handle, palm down onto it
  k.box([0, y(0), 0.005], [0.12, 0.13, 0.15], body, { lod: 2 });                                // the battery box
  k.limb([0, y(0.075), 0.08], [0, y(0.075), 0.105], 0.058, body, { lod: 2, seg, rEnd: 0.064 }); // the reflector bowl
  k.limb([0, y(0.075), 0.105], [0, y(0.075), 0.11], 0.056, lens, { lod: 1, seg });             // the lens
  k.limb([0, y(0.13), -0.055], [0, y(0.2), -0.03], 0.011, 'rubber', { lod: 1, seg: Math.min(seg, 8) });   // handle: back post
  k.limb([0, y(0.2), -0.03], [0, y(0.2), 0.03], 0.011, 'rubber', { lod: 1, seg: Math.min(seg, 8) });     // handle: grip bar
  k.limb([0, y(0.2), 0.03], [0, y(0.13), 0.055], 0.011, 'rubber', { lod: 1, seg: Math.min(seg, 8) });    // handle: front post
  if (worn) k.panel(k.box([0, y(0.0), 0.005], [0.122, 0.02, 0.152], 'rubber', { lod: 0, solid: false }), '+z', { y: 0, w: 0.1, h: 0.012 }, 'rust', { lod: 0, proud: 0.004 });
  k.joint('switch', { pivot: [0.06, y(0.11), -0.03], axis: [0, 0, 1], kind: 'slide', min: 0, max: 0.008 }, () => {
    k.box([0.0625, y(0.1), -0.03], [0.008, 0.02, 0.01], 'plastic_red', { lod: 0 });
  });
  k.point('light', [0, y(0.075), 0.111], [0, 0, 1], { kind: 'light', cone: 24 });
}

// a lamp unit on a head band that fits the channel's 0.43 m head (band ellipse 0.18 × 0.2 m)
function headlamp(k, p, { seg, body, lens }) {
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, 0, 1]);            // fingers on the lamp unit (to switch it / pull it on)
  const cz = -0.105, rx = 0.085, rz = 0.1, N = 6;                  // band centre behind the lamp
  const pt = (i) => { const a = (i / N) * Math.PI * 2; return [rx * Math.sin(a), 0, cz + rz * Math.cos(a)]; };
  for (let i = 0; i < N; i++) k.limb(pt(i), pt(i + 1), 0.012, 'fabric', { lod: 2, seg: Math.max(4, seg - 4), caps: k.lod === 0 });
  k.box([0, -0.018, 0.0], [0.055, 0.036, 0.028], body, { lod: 2, skip: ['-z'] });                 // the lamp unit
  k.limb([0, 0, 0.014], [0, 0, 0.02], 0.012, lens, { lod: 1, seg });
  k.joint('switch', { pivot: [0, 0.018, 0.0], axis: [1, 0, 0], kind: 'slide', min: -0.004, max: 0.004 }, () => {
    k.box([0, 0.0185, 0.0], [0.012, 0.004, 0.01], 'rubber', { lod: 0 });
  });
  k.point('light', [0, 0, 0.021], [0, 0, 1], { kind: 'light', cone: 30 });
  k.point('head', [0, 0, cz], [0, 0, 1], { note: 'centre of the head that wears it' });
}

// a snapped chemical light: the whole tube glows when on
function glow(k, p, { seg }) {
  const tube = p.on ? 'lamp_glow' : k.pick(['plastic_green', 'plastic_yellow', 'plastic_orange'], 'glow colour');
  k.grip('grip_r', [0, 0, 0], [0, 0, 1], [1, 0, 0]);
  k.point('mount_belt', [0, 0, 0], [0, 0, 1], { up: [1, 0, 0] });
  k.limb([0, 0, -0.065], [0, 0, 0.075], 0.0075, tube, { lod: 2, seg: Math.min(seg, 8) });
  k.limb([0, 0, -0.072], [0, 0, -0.065], 0.008, 'plastic_black', { lod: 1, seg: Math.min(seg, 8) });
  k.limb([0, 0, 0.075], [0, 0, 0.078], 0.008, 'plastic_black', { lod: 1, seg: Math.min(seg, 8) });
  k.joint('switch', { kind: 'slide', axis: [0, 0, 1], min: 0, max: 0.001, empty: true });   // nothing to switch: snapping it is the engine's
  k.point('light', [0, 0, 0.005], [0, 1, 0], { kind: 'glow', radius: 1.5 });
}
