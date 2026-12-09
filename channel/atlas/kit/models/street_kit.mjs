// Street furniture, trees and parked vehicles: the small things that make a street lived-in (owner 2026-12-09:
// "facades and streets lack life"). One piece per call — the street / block generator and other models place them
// with k.place('street_kit', at, { piece: 'car' }, rotY). Every piece varies with its seed.
// Frame: a piece stands on its own origin; long things (car, bench, bus stop) lie along X, their street side is +Z.

export const meta = {
  id: 'street_kit',
  kit: 1,
  group: 'prop',
  title: 'Street furniture, trees and parked vehicles',
  status: 'approved',
  author: 'claude',
  serves: [],
  zones: ['downtown', 'commercial', 'residential_dense', 'residential', 'industrial', 'port'],
  pieces: ['tree', 'car', 'lamp', 'bench', 'bin', 'hydrant', 'bus_stop', 'cafe_set', 'planter', 'mailbox', 'bollards', 'crates', 'bike_rack', 'newsstand'],
  footprint: [8, 5],
  params: { piece: { any: 'pieces' } },
  defaults: { piece: 'tree', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'parked car', piece: 'car', seed: 7 },
    { name: 'tree', piece: 'tree', seed: 3 },
    { name: 'bus stop', piece: 'bus_stop', seed: 2 },
    { name: 'café tables', piece: 'cafe_set', seed: 5 },
    { name: 'street lamp', piece: 'lamp', seed: 4 },
    { name: 'newsstand', piece: 'newsstand', seed: 9 },
    { name: 'bench', piece: 'bench', seed: 6 },
  ],
};

const CAR = ['car_1', 'car_2', 'car_3', 'car_3', 'car_4', 'car_4', 'car_5', 'car_6', 'car_7', 'car_7', 'car_8', 'car_9', 'car_10', 'car_11'];
const TREES = {                                          // which trees line the streets of which city
  any: ['round', 'round', 'plane', 'tall', 'conifer', 'birch', 'umbrella', 'blossom'],
  ALD: ['conifer', 'conifer', 'round', 'birch', 'birch', 'tall'], THW: ['conifer', 'conifer', 'conifer', 'round', 'birch', 'plane'],
  SLT: ['palm', 'palm', 'palm', 'umbrella', 'round', 'tall'], BEL: ['round', 'plane', 'plane', 'tall', 'umbrella', 'blossom'],
  IRV: ['round', 'plane', 'tall', 'birch'], KES: ['tall', 'tall', 'round', 'plane', 'birch'],
};
const O = { solid: false };

export function build(k, p) {
  const piece = p.piece;

  if (piece === 'tree') {
    // species by city, then size, lean and shape by seed. ONE leaf colour per tree (owner 2026-12-09: never green and
    // pink clumps on one tree); the only second tone is the darker shade of that same leaf, underneath, for depth.
    const kind = k.pick(TREES[p.city] || TREES.any, 'tree'), s = (0.8 + k.rng() * 0.55) * (p.scale || 1), near = k.lod === 0, det = near ? 1 : 0;   // p.scale: smaller trees for tight places
    const autumn = k.chance(0.12), leaf = kind === 'blossom' ? 'blossom' : kind === 'conifer' ? k.pick(['leaf_dark', 'leaf_dark', 'leaf_b']) : kind === 'palm' ? 'leaf_b' : autumn ? k.pick(['leaf_gold', 'leaf_red']) : k.pick(['leaf_a', 'leaf_b', 'leaf_c']);
    const under = leaf + '_dk', lean = [(k.rng() - 0.5) * 0.6, 0, (k.rng() - 0.5) * 0.6], n = k.int(5, 8), a0 = k.rng() * 6.28, rr = Array.from({ length: 40 }, () => k.rng());
    if (k.chance(0.7) && near && !p.scale) {              // a pit in the pavement with a kerb, not in a lawn
      k.box([0, 0, 0], [1.4, 0.04, 1.4], 'soil', { lod: 0, ...O, name: 'tree pit' });
      for (const z of [-1, 1]) k.box([0, 0, z * 0.76], [1.64, 0.07, 0.12], 'concrete', { lod: 0, ...O });
      for (const x of [-1, 1]) k.box([x * 0.76, 0, 0], [0.12, 0.07, 1.4], 'concrete', { lod: 0, ...O });
    }

    if (kind === 'conifer') {
      const th = 1.8 * s, tiers = k.int(5, 7), step = 0.86 * s;
      k.limb([0, 0, 0], [0, th + 1.0, 0], 0.2 * s, 'trunk', { rEnd: 0.13 * s, seg: near ? 8 : 5, lod: 1 });
      if (near) k.limb([0, 0, 0], [0, 0.35, 0], 0.3 * s, 'trunk', { rEnd: 0.2 * s, seg: 8, lod: 0, caps: false });
      for (let i = 0; i < tiers; i++) {
        const f = 1 - i / (tiers + 0.4), r = (1.55 * f + 0.22 + (rr[i] - 0.5) * 0.14) * s, y = th + i * step;
        k.cyl([0, y, 0], r, 1.5 * s, leaf, { lod: i === 0 ? 2 : 1, seg: i === 0 ? 6 : near ? 10 : 6, rTop: i === tiers - 1 ? 0.04 : r * 0.32, rotY: i * 17 });
        if (near) k.cyl([0, y - 0.22 * s, 0], r * 0.5, 0.22 * s, under, { lod: 0, seg: 10, rTop: r * 0.985, rotY: i * 17 });   // the shaded underside of each tier
      }
      return;
    }
    if (kind === 'palm') {
      const h = (5.0 + rr[0] * 2.5) * s, m1 = [lean[0] * 1.2, h * 0.36, lean[2] * 1.2], m2 = [lean[0] * 1.9 + 0.2, h * 0.72, lean[2] * 1.9], top = [lean[0] * 1.5 + 0.55, h, lean[2] * 1.5];
      const sg = near ? 8 : 5;
      k.limb([0, 0, 0], m1, 0.22 * s, 'trunk', { rEnd: 0.18 * s, seg: sg, lod: 1 }); k.limb(m1, m2, 0.18 * s, 'trunk', { rEnd: 0.15 * s, seg: sg, lod: 1 }); k.limb(m2, top, 0.15 * s, 'trunk', { rEnd: 0.13 * s, seg: sg, lod: 1 });
      if (near) { k.limb([0, 0, 0], [m1[0] * 0.08, 0.4, m1[2] * 0.08], 0.34 * s, 'trunk', { rEnd: 0.22 * s, seg: 8, lod: 0, caps: false }); for (let i = 1; i < 6; i++) { const t = i / 6, q = [m1[0] * t * 2.2, h * t * 0.8, m1[2] * t * 2.2]; k.limb([q[0], q[1], q[2]], [q[0], q[1] + 0.07, q[2]], 0.215 * s, 'trunk_dk', { seg: 8, lod: 0, caps: false }); } }
      k.ball([top[0], top[1] + 0.1, top[2]], 0.8 * s, leaf, { lod: 2, squash: [1.6, 0.5, 1.6] });
      const nf = near ? 6 : 4;
      for (let i = 0; i < nf; i++) k.profile(top, [[0.1, 0.1], [0.85 * s, 0.7], [1.85 * s, 0.65], [2.6 * s, -0.1], [2.45 * s, -0.2], [0.85 * s, 0.38]], 0.5, leaf, { lod: 1, rotY: (i / nf) * 360 + a0 * 57 });           // upper fronds
      for (let i = 0; i < nf; i++) k.profile(top, [[0.1, 0.0], [0.95 * s, 0.25], [1.8 * s, -0.25], [2.3 * s, -1.2], [2.15 * s, -1.25], [0.95 * s, -0.05]], 0.55, i % 2 ? leaf : under, { lod: near ? 0 : 1, rotY: ((i + 0.5) / nf) * 360 + a0 * 57 });   // lower, drooping fronds
      if (near) for (let i = 0; i < 4; i++) k.ball([top[0] + Math.cos(i * 1.6) * 0.24, top[1] - 0.28, top[2] + Math.sin(i * 1.6) * 0.24], 0.15, 'trunk', { lod: 0 });
      return;
    }

    // broadleaf trees: a bending trunk, forks, a crown of many leaf clumps with small tufts on its surface
    const birch = kind === 'birch', bark = birch ? 'bark_light' : 'trunk', th = (kind === 'plane' || kind === 'umbrella' ? 3.3 : birch ? 3.5 : kind === 'tall' ? 1.9 : 2.6) * s * (0.9 + rr[1] * 0.3);
    const R = (kind === 'tall' ? 1.15 : birch ? 1.05 : kind === 'umbrella' ? 2.2 : 1.8) * s, top = [lean[0], th, lean[2]], knee = [lean[0] * 0.75 + (rr[2] - 0.5) * 0.25, th * 0.52, lean[2] * 0.75 + (rr[3] - 0.5) * 0.25];
    const tr = (birch ? 0.11 : 0.22) * s, sg = near ? 8 : 5;
    k.limb([0, 0, 0], knee, tr, bark, { rEnd: tr * 0.8, seg: sg, lod: 1 }); k.limb(knee, top, tr * 0.8, bark, { rEnd: tr * 0.6, seg: sg, lod: 1 });
    if (near && !birch) k.limb([0, 0, 0], [knee[0] * 0.1, 0.42, knee[2] * 0.1], tr * 1.6, bark, { rEnd: tr, seg: 8, lod: 0, caps: false });   // root flare
    if (near && birch) for (let i = 0; i < 5; i++) { const t = 0.15 + i * 0.17, q = [knee[0] * t * 1.9, th * t, knee[2] * t * 1.9]; k.limb(q, [q[0], q[1] + 0.06 + rr[i] * 0.05, q[2]], tr * (1.02 - t * 0.3), 'trunk_dk', { seg: 8, lod: 0, caps: false }); }   // dark marks on white bark
    const sq = kind === 'tall' ? [0.72, 1.7, 0.72] : kind === 'umbrella' ? [1.25, 0.5, 1.25] : kind === 'plane' ? [1.15, 0.75, 1.15] : [1, 0.88, 1];
    const csq = kind === 'tall' ? [0.8, 1.3, 0.8] : kind === 'umbrella' ? [1.2, 0.6, 1.2] : [1, 0.85, 1], cy = th + R * sq[1] * 0.72;
    k.ball([top[0], cy, top[2]], R, leaf, { lod: 2, detail: det, squash: sq });
    for (let i = 0; i < n; i++) {                         // the clumps that make the outline bumpy
      const a = a0 + (i / n) * 6.283 + rr[i + 4] * 0.5, off = R * (kind === 'tall' ? 0.3 : 0.74), cr = R * (0.44 + rr[i + 12] * 0.26);
      const c = [top[0] + Math.cos(a) * off * sq[0], cy + (rr[i + 20] - 0.4) * R * sq[1] * (kind === 'tall' ? 1.5 : 0.95), top[2] + Math.sin(a) * off * sq[2]];
      k.ball(c, cr, leaf, { lod: 1, detail: i < 6 ? det : 0, squash: csq });
      if (near && i < 3 && kind !== 'tall') k.limb([top[0] * 0.85 + knee[0] * 0.15, th * 0.86, top[2] * 0.85 + knee[2] * 0.15], [c[0] * 0.75 + top[0] * 0.25, c[1] - cr * 0.3, c[2] * 0.75 + top[2] * 0.25], tr * 0.42, bark, { rEnd: tr * 0.22, seg: 5, lod: 0, caps: false });   // a fork into the crown
    }
    for (let i = 0; i < 3; i++) {                         // the shaded underside: the same leaf, one tone darker
      const a = a0 + 1 + i * 2.09;
      k.ball([top[0] + Math.cos(a) * R * 0.42 * sq[0], cy - R * sq[1] * (kind === 'tall' ? 0.75 : 0.5), top[2] + Math.sin(a) * R * 0.42 * sq[2]], R * 0.52, under, { lod: 1, detail: 0, squash: [csq[0], csq[1] * 0.8, csq[2]] });
    }
    if (near) for (let i = 0; i < 6; i++) {               // small round tufts sitting on the surface
      const a = a0 + i * 2.4, e = (rr[i + 28] - 0.25) * 1.3, ce = Math.cos(e);
      k.ball([top[0] + Math.cos(a) * ce * R * sq[0] * 0.98, cy + Math.sin(e) * R * sq[1] * 0.98, top[2] + Math.sin(a) * ce * R * sq[2] * 0.98], R * (0.22 + rr[(i + 7) % 40] * 0.12), leaf, { lod: 0, detail: 1, squash: csq });
    }
    return;
  }

  if (piece === 'car') {
    // a side-view body with a sloped nose and tail, a glass cabin under a coloured roof, round wheels with hubs,
    // lamps, bumpers, mirrors. Nine vehicle kinds; x runs along the car, the front is at +x · dir.
    const kind = k.pick(p.short ? ['sedan', 'sedan', 'hatch', 'wagon', 'suv', 'van', 'compact'] : ['sedan', 'sedan', 'hatch', 'wagon', 'suv', 'pickup', 'van', 'compact', 'truck'], 'vehicle'),   // p.short: only what fits a 5 m bay
      col = k.pick(CAR), dir = k.chance(0.5) ? 1 : -1;
    const taxi = kind === 'sedan' && k.chance(0.15), rack = (kind === 'wagon' || kind === 'suv') && k.chance(0.5), boxCol = k.pick(['car_3', 'car_10', 'car_7', 'car_2']), near = k.lod === 0;
    const T = {
      sedan: { L: 4.5, W: 1.8, belt: 0.86, H: 1.42, r: 0.32, cab: [-0.30, 0.20, -0.17, 0.08] }, hatch: { L: 3.9, W: 1.75, belt: 0.88, H: 1.45, r: 0.31, cab: [-0.47, 0.20, -0.40, 0.06] },
      compact: { L: 3.4, W: 1.62, belt: 0.86, H: 1.48, r: 0.29, cab: [-0.46, 0.24, -0.36, 0.10] }, wagon: { L: 4.7, W: 1.8, belt: 0.88, H: 1.46, r: 0.32, cab: [-0.47, 0.20, -0.43, 0.07] },
      suv: { L: 4.6, W: 1.9, belt: 1.02, H: 1.74, r: 0.38, cab: [-0.47, 0.19, -0.43, 0.08] }, pickup: { L: 5.3, W: 1.9, belt: 1.0, H: 1.7, r: 0.38, cab: [-0.06, 0.22, -0.03, 0.11] },
      van: { L: 5.0, W: 1.95, belt: 1.05, H: 1.98, r: 0.34, cab: [-0.49, 0.36, -0.485, 0.24], panel: true }, truck: { L: 6.2, W: 2.1, belt: 0.98, H: 1.95, r: 0.4, cab: [0.2, 0.42, 0.21, 0.32] },
    }[kind];
    const { L, W, belt, H, r } = T, g = r * 0.62, X = (x) => x * dir, paint = taxi ? 'car_5' : col;
    const [rb, fb, rt, ft] = T.cab.map((f) => f * L), zs = (W - 0.16) / 2;
    k.profile([0, 0, 0], [[-L / 2, g + 0.22], [-L / 2 + 0.16, g], [L / 2 - 0.16, g], [L / 2, g + 0.22], [L / 2 - 0.03, belt - 0.2], [fb + 0.05, belt], [-L / 2 + 0.35, belt], [-L / 2 + 0.02, belt - 0.14]].map(([x, y]) => [X(x), y]), W, paint, { lod: 1, name: 'body' });
    k.profile([0, 0, 0], [[rb, belt - 0.02], [fb, belt - 0.02], [ft, H - 0.06], [rt, H - 0.06]].map(([x, y]) => [X(x), y]), W - 0.16, T.panel ? paint : 'glass_dark', { lod: 1, name: 'cabin' });
    k.profile([0, 0, 0], [[rt - 0.04, H - 0.06], [ft + 0.04, H - 0.06], [ft - 0.06, H], [rt + 0.06, H]].map(([x, y]) => [X(x), y]), W - 0.14, paint, { lod: 1, name: 'roof' });
    if (T.panel) {                                        // a panel van: only the windscreen and the cab windows are glass
      k.profile([0, 0, 0], [[fb + 0.045, belt + 0.04], [ft + 0.045, H - 0.1], [ft, H - 0.1], [fb, belt + 0.04]].map(([x, y]) => [X(x), y]), W - 0.4, 'glass_dark', { lod: 1, name: 'windscreen' });
      for (const z of [-1, 1]) k.box([X(ft - 0.55), belt + 0.2, z * (zs + 0.012)], [0.8, 0.5, 0.03], 'glass_dark', { lod: 1, ...O });
    } else if (near) {                                    // pillars over the glass
      for (const z of [-1, 1]) {
        k.limb([X(fb), belt, z * zs], [X(ft), H - 0.04, z * zs], 0.04, paint, { seg: 5, lod: 0, caps: false });
        k.limb([X(rb), belt, z * zs], [X(rt), H - 0.04, z * zs], 0.045, paint, { seg: 5, lod: 0, caps: false });
        if (rt - ft < -1.3) k.limb([X((rb + fb) / 2 - 0.1), belt, z * zs], [X((rt + ft) / 2 - 0.1), H - 0.04, z * zs], 0.035, paint, { seg: 5, lod: 0, caps: false });
      }
    }
    if (kind === 'pickup') {                              // an open bed behind the cab
      const b0 = -L / 2 + 0.1, b1 = rb - 0.08, bl = b1 - b0;
      for (const z of [-1, 1]) k.box([X((b0 + b1) / 2), belt - 0.02, z * (W / 2 - 0.06)], [bl, 0.3, 0.08], paint, { lod: 1, ...O });
      k.box([X(b0 + 0.04), belt - 0.02, 0], [0.08, 0.3, W - 0.26], paint, { lod: 1, ...O });
      if (near) k.box([X((b0 + b1) / 2), belt, 0], [bl - 0.2, 0.03, W - 0.3], 'metal_dark', { lod: 0, ...O });
    }
    if (kind === 'truck') k.box([X((-L / 2 + 0.06 + rb - 0.12) / 2), belt - 0.02, 0], [rb - 0.12 + L / 2 - 0.06, 1.95, W + 0.08], boxCol, { lod: 1, ...O, name: 'cargo box' });
    // wheels: round, with a bright hub when the camera is close
    const axles = [L / 2 - 0.85, kind === 'truck' ? -L / 2 + 1.45 : -L / 2 + 0.85], zw = W / 2 - 0.11;
    for (const ax of axles) {
      if (near) for (const z of [-1, 1]) {
        k.limb([X(ax), r, z * (zw - 0.12)], [X(ax), r, z * (zw + 0.13)], r, 'tire', { seg: 12, lod: 0 });
        k.limb([X(ax), r, z * (zw + 0.13)], [X(ax), r, z * (zw + 0.15)], r * 0.56, 'chrome', { seg: 8, lod: 0 });
      } else k.limb([X(ax), r, -(zw + 0.13)], [X(ax), r, zw + 0.13], r, 'tire', { seg: 8, lod: 1 });
    }
    if (near) {
      const fx = X(L / 2 - 0.02), bx = X(-L / 2 + 0.02);
      for (const z of [-1, 1]) {
        k.box([fx, belt - 0.4, z * (W / 2 - 0.32)], [0.07, 0.15, 0.36], 'lamp_glow', { lod: 0, ...O, name: 'headlight' });
        k.box([bx, belt - 0.34, z * (W / 2 - 0.26)], [0.06, 0.14, 0.3], 'tail', { lod: 0, ...O, name: 'tail light' });
        k.box([X(fb - 0.12), belt + 0.03, z * (W / 2 + 0.05)], [0.13, 0.1, 0.16], paint, { lod: 0, ...O, name: 'mirror' });
      }
      k.box([fx, belt - 0.43, 0], [0.05, 0.17, W * 0.42], 'metal_dark', { lod: 0, ...O, name: 'grille' });
      k.box([X(L / 2 - 0.04), g + 0.06, 0], [0.13, 0.15, W - 0.06], kind === 'pickup' || kind === 'truck' ? 'chrome' : 'metal_dark', { lod: 0, ...O, name: 'front bumper' });
      k.box([X(-L / 2 + 0.04), g + 0.06, 0], [0.13, 0.15, W - 0.06], 'metal_dark', { lod: 0, ...O, name: 'rear bumper' });
      k.box([X(-L / 2 + 0.005), g + 0.3, 0], [0.03, 0.12, 0.44], 'sign', { lod: 0, ...O, name: 'plate' });
      if (taxi) k.box([X((rt + ft) / 2), H, 0], [0.34, 0.13, 0.2], 'lamp_glow', { lod: 0, ...O, name: 'taxi light' });
      if (rack) { for (const z of [-1, 1]) k.limb([X(rt + 0.2), H + 0.07, z * (zs - 0.12)], [X(ft - 0.2), H + 0.07, z * (zs - 0.12)], 0.022, 'metal_dark', { seg: 4, lod: 0 }); for (const x of [rt + 0.4, ft - 0.4]) k.limb([X(x), H + 0.07, -zs + 0.08], [X(x), H + 0.07, zs - 0.08], 0.022, 'metal_dark', { seg: 4, lod: 0 }); }
    }
    return;
  }

  if (piece === 'lamp') {
    const kind = k.pick(['arm', 'twin', 'lantern', 'globe'], 'lamp'), h = kind === 'lantern' || kind === 'globe' ? 3.6 + k.rng() * 0.5 : 5.4 + k.rng() * 1.2, near = k.lod === 0;
    k.limb([0, 0, 0], [0, h, 0], 0.09, 'metal_dark', { rEnd: 0.055, seg: near ? 8 : 5, lod: 1 });
    if (near) k.limb([0, 0, 0], [0, 0.55, 0], 0.17, 'metal_dark', { rEnd: 0.1, seg: 8, lod: 0 });
    if (kind === 'lantern') { k.cyl([0, h, 0], 0.15, 0.48, 'lamp_glow', { lod: 1, seg: 6, rTop: 0.25 }); k.cyl([0, h + 0.48, 0], 0.32, 0.22, 'metal_dark', { lod: 1, seg: 6, rTop: 0.04 }); }
    else if (kind === 'globe') { k.ball([0, h + 0.24, 0], 0.27, 'lamp_glow', { lod: 1, detail: near ? 1 : 0 }); if (near) for (const s of [-1, 1]) { k.limb([0, h - 0.5, 0], [s * 0.55, h - 0.25, 0], 0.03, 'metal_dark', { seg: 5, lod: 0 }); k.ball([s * 0.55, h - 0.02, 0], 0.2, 'lamp_glow', { lod: 0, detail: 1 }); } }
    else for (const s of kind === 'twin' ? [-1, 1] : [1]) {
      k.limb([0, h - 0.05, 0], [0, h + 0.35, s * 0.7], 0.04, 'metal_dark', { seg: 5, lod: 1 }); k.limb([0, h + 0.35, s * 0.7], [0, h + 0.3, s * 1.3], 0.04, 'metal_dark', { seg: 5, lod: 1 });
      k.box([0, h + 0.2, s * 1.35], [0.26, 0.1, 0.55], 'metal_dark', { lod: 1, ...O }); if (near) k.box([0, h + 0.17, s * 1.35], [0.2, 0.035, 0.45], 'lamp_glow', { lod: 0, ...O });
    }
    return;
  }

  if (piece === 'bench') {
    const slot = k.pick(['wood', 'wood', 'metal', 'accent']), back = k.chance(0.75);
    k.box([0, 0.4, 0], [1.9, 0.08, 0.5], slot, { lod: 1, ...O });
    if (back) k.box([0, 0.5, -0.24], [1.9, 0.46, 0.06], slot, { lod: 1, ...O });
    if (k.lod === 0) for (const s of [-1, 1]) k.box([s * 0.8, 0, 0], [0.08, 0.4, 0.46], 'metal_dark', { lod: 0, ...O });
    return;
  }

  if (piece === 'bin') {
    if (k.chance(0.5)) { k.cyl([0, 0, 0], 0.3, 0.85, 'metal_dark', { lod: 1, seg: 8 }); k.cyl([0, 0.85, 0], 0.33, 0.1, 'metal', { lod: 0, seg: 8 }); }
    else { k.box([0, 0, 0], [0.7, 1.05, 0.8], k.pick(['car_6', 'car_2', 'metal_dark']), { lod: 1, ...O }); k.box([0, 1.05, 0], [0.76, 0.08, 0.86], 'metal_dark', { lod: 0, ...O }); }
    return;
  }

  if (piece === 'hydrant') {
    const c = k.pick(['car_1', 'car_5']);
    k.cyl([0, 0, 0], 0.13, 0.55, c, { lod: 1, seg: 6 }); k.cyl([0, 0.55, 0], 0.15, 0.14, c, { lod: 0, seg: 6, rTop: 0.05 }); k.box([0, 0.3, 0], [0.46, 0.12, 0.12], c, { lod: 0, ...O });
    return;
  }

  if (piece === 'bus_stop') {
    const kind = k.pick(['shelter', 'shelter', 'cantilever', 'pole'], 'bus stop'), frame = k.pick(['metal_dark', 'metal', 'accent']);
    if (kind === 'pole') { k.cyl([0, 0, 0], 0.05, 2.7, 'metal_dark', { lod: 1, seg: 6 }); k.box([0, 2.1, 0], [0.5, 0.5, 0.06], 'accent', { lod: 1, ...O }); k.place('street_kit', [1.4, 0, -0.3], { piece: 'bench' }); return; }
    k.box([0, 2.45, kind === 'cantilever' ? 0.2 : 0], [3.8, 0.1, 1.7], frame, { lod: 1, ...O });
    k.box([0, 0.15, -0.75], [3.5, 2.1, 0.05], 'glass', { lod: 1, ...O });
    for (const s of [-1, 1]) k.box([s * 1.8, 0, -0.75], [0.09, 2.45, 0.09], frame, { lod: 1, ...O, faces: ['+z', '-z', '+x', '-x'] });
    if (kind === 'shelter') { for (const s of [-1, 1]) k.box([s * 1.8, 0, 0.7], [0.09, 2.45, 0.09], frame, { lod: 0, ...O }); k.box([1.86, 0.4, 0], [0.05, 1.7, 1.3], 'accent', { lod: 1, ...O }); }   // blank advert panel
    k.box([-0.4, 0.42, -0.45], [2.0, 0.07, 0.4], 'wood', { lod: 0, ...O });
    return;
  }

  if (piece === 'cafe_set') {
    const n = k.int(1, 3), shade = k.pick(['parasol', 'parasol', 'none'], 'café shade'), chair = k.pick(['wood', 'metal', 'accent']);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 2.3;
      k.cyl([x, 0.7, 0], 0.38, 0.05, 'sign', { lod: 1, seg: 6 }); k.cyl([x, 0, 0], 0.05, 0.7, 'metal_dark', { lod: 0, seg: 6 });
      for (const s of [-1, 1]) { k.box([x + s * 0.68, 0, 0], [0.4, 0.44, 0.4], chair, { lod: 0, ...O }); if (k.lod === 0) k.box([x + s * 0.86, 0.44, 0], [0.05, 0.4, 0.4], chair, { lod: 0, ...O }); }
      if (shade === 'parasol') { k.cyl([x, 0.75, 0], 0.03, 1.6, 'metal_dark', { lod: 0, seg: 6 }); k.cyl([x, 2.2, 0], 1.15, 0.42, 'awning', { lod: 1, seg: 6, rTop: 0.05 }); }
    }
    return;
  }

  if (piece === 'planter') {
    const w = 0.9 + k.rng() * 1.3;
    k.box([0, 0, 0], [w, 0.55, 0.7], k.pick(['concrete', 'wood', 'wall_c']), { lod: 1, ...O });
    k.box([0, 0.55, 0], [w - 0.14, 0.1, 0.56], 'soil', { lod: 0, ...O });
    for (let i = 0; i < Math.round(w / 0.7); i++) k.cyl([(i - (Math.round(w / 0.7) - 1) / 2) * 0.7, 0.6, 0], 0.3, 0.5 + k.rng() * 0.4, k.pick(['leaf_a', 'leaf_b', 'leaf_c']), { lod: 1, seg: 6, rTop: 0.12 });
    return;
  }

  if (piece === 'mailbox') {
    const c = k.pick(['car_2', 'car_1', 'car_6']);
    k.box([0, 0.35, 0], [0.55, 0.75, 0.5], c, { lod: 1, ...O }); k.box([0, 1.1, 0], [0.59, 0.1, 0.54], c, { lod: 0, ...O });
    for (const s of [-1, 1]) k.box([s * 0.2, 0, 0], [0.07, 0.35, 0.4], 'metal_dark', { lod: 0, ...O });
    return;
  }

  if (piece === 'bollards') {
    const n = k.int(3, 5), c = k.pick(['metal_dark', 'concrete', 'car_5']);
    for (let i = 0; i < n; i++) k.cyl([(i - (n - 1) / 2) * 1.4, 0, 0], 0.11, 0.9, c, { lod: 1, seg: 6 });
    return;
  }

  if (piece === 'crates') {
    const n = k.int(2, 5);
    for (let i = 0; i < n; i++) { const s = 0.5 + k.rng() * 0.4; k.box([(i % 3 - 1) * 0.85 + k.rng() * 0.1, i >= 3 ? 0.62 : 0, (i % 2) * 0.2], [s, 0.6, s * 0.8], k.pick(['wood', 'wood', 'car_6', 'car_5']), { lod: 1, ...O, rotY: k.int(0, 3) * 7 }); }
    return;
  }

  if (piece === 'bike_rack') {
    const n = k.int(3, 5);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.7; k.box([x, 0, 0], [0.05, 0.85, 0.05], 'metal', { lod: 1, ...O }); k.box([x, 0.82, 0.37], [0.07, 0.05, 0.75], 'metal', { lod: 0, ...O }); }
    return;
  }

  // newsstand: a small kiosk with a counter, an awning and blank poster panels
  const posters = [k.pick(['car_5', 'car_1', 'sign', 'car_2']), k.pick(['car_5', 'car_1', 'sign', 'car_2'])];
  const body = k.box([0, 0, 0], [2.4, 2.3, 1.6], k.pick(['wall_c', 'accent', 'wood']), { lod: 1, ...O });
  k.box([0, 2.3, 0.15], [2.7, 0.12, 2.1], 'metal_dark', { lod: 1, ...O });
  k.panel(body, '+z', { x: 0, y: 1.0, w: 1.8, h: 1.0 }, 'glass_dark', { proud: 0.04, flat: k.lod >= 1 });
  k.box([0, 0.9, 0.95], [1.9, 0.07, 0.3], 'wood', { lod: 0, ...O });
  if (k.lod === 0) for (const s of [-1, 1]) k.panel(body, s > 0 ? '+x' : '-x', { x: 0, y: 0.5, w: 1.1, h: 1.4 }, posters[s > 0 ? 0 : 1], { proud: 0.03, lod: 0 });
}
