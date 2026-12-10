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
  footprint: [9, 9],   // a spreading tree (form 2) is up to ~8.5 m across
  params: { piece: { any: 'pieces' }, form: { min: 0, max: 6, step: 1 } },
  defaults: { piece: 'tree', seed: 1 },
  anchors: [],
  signs: [],
  samples: [
    { name: 'parked car', piece: 'car', seed: 7 },
    { name: 'tree', piece: 'tree', seed: 3 },
    ...[0, 1, 2, 3, 4, 5, 6].map((form) => ({ name: `tree form ${form}`, piece: 'tree', seed: 11 + form, form, kind: 'round' })),
    ...[0, 3, 5].map((form) => ({ name: `conifer form ${form}`, piece: 'tree', seed: 21 + form, form, kind: 'conifer' })),
    { name: 'twin palm', piece: 'tree', seed: 31, form: 4, kind: 'palm' },
    { name: 'bus stop', piece: 'bus_stop', seed: 2 },
    { name: 'café tables', piece: 'cafe_set', seed: 5 },
    { name: 'street lamp', piece: 'lamp', seed: 4 },
    { name: 'newsstand', piece: 'newsstand', seed: 9 },
    { name: 'bench', piece: 'bench', seed: 6 },
  ],
};

const CAR = ['car_1', 'car_2', 'car_3', 'car_3', 'car_4', 'car_4', 'car_5', 'car_6', 'car_7', 'car_7', 'car_8', 'car_9', 'car_10', 'car_11'];
export const TREES = {                                   // which trees line the streets of which city (W5 parks pick from it too)
  any: ['round', 'round', 'plane', 'tall', 'conifer', 'birch', 'umbrella', 'blossom'],
  ALD: ['conifer', 'conifer', 'round', 'birch', 'birch', 'tall'], THW: ['conifer', 'conifer', 'conifer', 'round', 'birch', 'plane'],
  SLT: ['palm', 'palm', 'palm', 'umbrella', 'round', 'tall'], BEL: ['round', 'plane', 'plane', 'tall', 'umbrella', 'blossom'],
  IRV: ['round', 'plane', 'tall', 'birch'], KES: ['tall', 'tall', 'round', 'plane', 'birch'],
};
export const TREE_KINDS = ['round', 'plane', 'tall', 'conifer', 'birch', 'umbrella', 'blossom', 'palm'];   // p.kind; p.form 0–6 = its seven forms
const O = { solid: false };

export function build(k, p) {
  const piece = p.piece;

  if (piece === 'tree') {
    // species by city (or p.kind), then ONE OF SEVEN FORMS per species (p.form 0–6, else by seed — owner 2026-12-10: "6–7
    // forms per kind so the trees never look copied"), then size, lean and detail by seed. ONE leaf colour per tree (owner
    // 2026-12-09: never green and pink clumps on one tree); the only second tone is the darker shade of that same leaf,
    // underneath, for depth.
    const kind = TREE_KINDS.includes(p.kind) ? p.kind : k.pick(TREES[p.city] || TREES.any, 'tree');
    const form = Number.isInteger(p.form) ? ((p.form % 7) + 7) % 7 : k.int(0, 6, 'form');
    const s = (0.8 + k.rng() * 0.55) * (p.scale || 1) * (form === 6 ? 0.68 : 1), near = k.lod === 0, det = near ? 1 : 0;   // p.scale: smaller trees for tight places
    const autumn = k.chance(0.12), leaf = kind === 'blossom' ? 'blossom' : kind === 'conifer' ? k.pick(['leaf_dark', 'leaf_dark', 'leaf_b']) : kind === 'palm' ? 'leaf_b' : autumn ? k.pick(['leaf_gold', 'leaf_red']) : k.pick(['leaf_a', 'leaf_b', 'leaf_c']);
    const under = leaf + '_dk', a0 = k.rng() * 6.28, rr = Array.from({ length: 48 }, () => k.rng());
    const lean = [(k.rng() - 0.5) * 0.6, 0, (k.rng() - 0.5) * 0.6];
    if (k.chance(0.7) && near && !p.scale) {              // a pit in the pavement with a kerb, not in a lawn
      k.box([0, 0, 0], [1.4, 0.04, 1.4], 'soil', { lod: 0, ...O, name: 'tree pit' });
      for (const z of [-1, 1]) k.box([0, 0, z * 0.76], [1.64, 0.07, 0.12], 'concrete', { lod: 0, ...O });
      for (const x of [-1, 1]) k.box([x * 0.76, 0, 0], [0.12, 0.07, 1.4], 'concrete', { lod: 0, ...O });
    }

    if (kind === 'conifer') {
      // 0 cone · 1 narrow spire · 2 broad squat · 3 pine (bare trunk, crown high) · 4 ragged (uneven tiers) · 5 column
      // (cypress, round top) · 6 young
      const C = [[1, 1, 1, 0, 0], [0.62, 1.1, 1.15, 0, 0], [1.3, 0.8, 0.75, 0, 0], [0.85, 1.9, 0.8, 0, 0], [1, 1, 1, 0.4, 0.22], [0.5, 1.1, 0.95, 0, 0], [0.8, 0.7, 0.9, 0.1, 0]][form];
      const [rM, thM, stM, jit, off] = C, th = 1.8 * s * thM, tiers = form === 5 ? k.int(6, 8) : form === 3 ? k.int(3, 4) : k.int(5, 7), step = 0.86 * s * stM;
      const lx = form === 4 ? lean[0] * 2 : 0, lz = form === 4 ? lean[2] * 2 : 0;
      k.limb([0, 0, 0], [lx, th + 1.0, lz], 0.2 * s, 'trunk', { rEnd: 0.13 * s, seg: near ? 8 : 5, lod: 1 });
      if (near) k.limb([0, 0, 0], [0, 0.35, 0], 0.3 * s, 'trunk', { rEnd: 0.2 * s, seg: 8, lod: 0, caps: false });
      for (let i = 0; i < tiers; i++) {
        const f = form === 5 ? 1 - (i / tiers) * 0.35 : 1 - i / (tiers + 0.4), r = (1.55 * f + 0.22 + (rr[i] - 0.5) * (0.14 + jit)) * s * rM, t = (i + 1) / tiers;
        const y = th + i * step * (1 + (rr[i + 10] - 0.5) * jit), ox = lx * t + (rr[i + 20] - 0.5) * off * s * 2, oz = lz * t + (rr[i + 30] - 0.5) * off * s * 2;
        const rTop = form === 5 ? (i === tiers - 1 ? r * 0.5 : r * 0.92) : i === tiers - 1 ? 0.04 : r * 0.32;
        k.cyl([ox, y, oz], r, 1.5 * s * stM, leaf, { lod: i === 0 ? 2 : 1, seg: i === 0 ? 6 : near ? 10 : 6, rTop, rotY: i * 17 + a0 * 30 });
        if (near) k.cyl([ox, y - 0.22 * s, oz], r * 0.5, 0.22 * s, under, { lod: 0, seg: 10, rTop: r * 0.985, rotY: i * 17 + a0 * 30 });   // the shaded underside of each tier
      }
      if (form === 5) k.ball([lx, th + tiers * step * stM * 0.98 + 0.5 * s, lz], 0.55 * s * rM * 1.6, leaf, { lod: 1, squash: [1, 0.8, 1] });   // the round top of a column
      return;
    }
    if (kind === 'palm') {
      // 0 straight · 1 curved · 2 tall + thin · 3 short + stout · 4 twin (two trunks from one foot) · 5 drooping · 6 young
      const P = [[1, 1, 1, 1], [1, 2.6, 1, 1], [1.35, 0.8, 0.8, 0.9], [0.62, 0.7, 1.35, 1.1], [0.9, 1.6, 0.9, 0.85], [1, 1.2, 1, 1], [0.45, 0.5, 1.1, 0.95]][form];
      const [hM, lM, tM, fM] = P, droop = form === 5 ? 0.9 : 0, sg = near ? 8 : 5, nf = near ? 6 : form === 4 ? 3 : 4;   // twin: fewer fronds at mid (budget)
      const one = (h, ld, tr, rot, lod2) => {
        const L = [ld[0] * lM, 0, ld[2] * lM], m1 = [L[0] * 1.2, h * 0.36, L[2] * 1.2], m2 = [L[0] * 1.9 + 0.2, h * 0.72, L[2] * 1.9], top = [L[0] * 1.5 + 0.55, h, L[2] * 1.5];
        k.limb([0, 0, 0], m1, 0.22 * s * tr, 'trunk', { rEnd: 0.18 * s * tr, seg: sg, lod: 1 }); k.limb(m1, m2, 0.18 * s * tr, 'trunk', { rEnd: 0.15 * s * tr, seg: sg, lod: 1 }); k.limb(m2, top, 0.15 * s * tr, 'trunk', { rEnd: 0.13 * s * tr, seg: sg, lod: 1 });
        if (near) { k.limb([0, 0, 0], [m1[0] * 0.08, 0.4, m1[2] * 0.08], 0.34 * s * tr, 'trunk', { rEnd: 0.22 * s * tr, seg: 8, lod: 0, caps: false }); for (let i = 1; i < 6; i++) { const t = i / 6, q = [m1[0] * t * 2.2, h * t * 0.8, m1[2] * t * 2.2]; k.limb([q[0], q[1], q[2]], [q[0], q[1] + 0.07, q[2]], 0.215 * s * tr, 'trunk_dk', { seg: 8, lod: 0, caps: false }); } }
        k.ball([top[0], top[1] + 0.1, top[2]], 0.8 * s * fM, leaf, { lod: lod2 ? 2 : 1, squash: [1.6, 0.5, 1.6] });
        const f = s * fM;
        for (let i = 0; i < nf; i++) k.profile(top, [[0.1, 0.1], [0.85 * f, 0.7 - droop * 0.5], [1.85 * f, 0.65 - droop], [2.6 * f, -0.1 - droop * 1.4], [2.45 * f, -0.2 - droop * 1.4], [0.85 * f, 0.38 - droop * 0.4]], 0.5, leaf, { lod: 1, rotY: (i / nf) * 360 + rot });           // upper fronds
        for (let i = 0; i < nf; i++) k.profile(top, [[0.1, 0.0], [0.95 * f, 0.25 - droop * 0.4], [1.8 * f, -0.25 - droop], [2.3 * f, -1.2 - droop], [2.15 * f, -1.25 - droop], [0.95 * f, -0.05 - droop * 0.4]], 0.55, i % 2 ? leaf : under, { lod: near || form === 4 ? 0 : 1, rotY: ((i + 0.5) / nf) * 360 + rot });   // lower, drooping fronds
        if (near) for (let i = 0; i < 4; i++) k.ball([top[0] + Math.cos(i * 1.6) * 0.24, top[1] - 0.28, top[2] + Math.sin(i * 1.6) * 0.24], 0.15, 'trunk', { lod: 0 });
      };
      const h = (5.0 + rr[0] * 2.5) * s * hM;
      one(h, lean, tM, a0 * 57, true);
      if (form === 4) one(h * (0.7 + rr[1] * 0.15), [-lean[0] - 0.35, 0, -lean[2] + 0.25], tM * 0.85, a0 * 57 + 30, false);
      return;
    }

    // broadleaf trees: a bending trunk (or several), forks, one or more crown lobes, each of leaf clumps with small tufts.
    // Forms: 0 dome · 1 oval (tall, narrow) · 2 spreading (two lobes side by side on a fork) · 3 multi-stem (2–3 trunks
    // from one foot) · 4 windswept (strong lean, crown blown to one side) · 5 cloud tiers (lobes stacked up the trunk) · 6 young
    const birch = kind === 'birch', bark = birch ? 'bark_light' : 'trunk', tallK = kind === 'tall', sg = near ? 8 : 5;
    const FM = [[1, 1, [1, 1, 1]], [1.15, 0.86, [0.8, 1.38, 0.8]], [0.86, 0.8, [1.08, 0.82, 1.08]], [0.92, 0.7, [1, 0.95, 1]], [0.95, 0.95, [1.12, 0.78, 0.92]], [1.05, 0.62, [1, 0.9, 1]], [0.85, 0.72, [0.92, 1.08, 0.92]]][form];
    const th = (kind === 'plane' || kind === 'umbrella' ? 3.3 : birch ? 3.5 : tallK ? 1.9 : 2.6) * s * (0.9 + rr[1] * 0.3) * FM[0];
    const R0 = (tallK ? 1.15 : birch ? 1.05 : kind === 'umbrella' ? 2.2 : 1.8) * s * FM[1], tr = (birch ? 0.11 : 0.22) * s * (form === 6 ? 0.7 : 1);
    const sqK = tallK ? [0.72, 1.7, 0.72] : kind === 'umbrella' ? [1.25, 0.5, 1.25] : kind === 'plane' ? [1.15, 0.75, 1.15] : [1, 0.88, 1], sq = sqK.map((v, j) => v * FM[2][j]);
    const csq = tallK ? [0.8, 1.3, 0.8] : kind === 'umbrella' ? [1.2, 0.6, 1.2] : [1, 0.85, 1];
    const wl = form === 4 ? 2.4 : form === 6 ? 0.5 : 1, L = [lean[0] * wl, 0, lean[2] * wl];
    if (form === 4) { const l = Math.hypot(L[0], L[2]) || 1, m = 0.9 * s; L[0] = (L[0] / l) * m; L[2] = (L[2] / l) * m; }   // windswept: a clear lean, one way
    const lobes = [];   // { c: crown centre, R, sq, base: where its branch leaves the trunk }
    const stem = (base, topP, r0) => {                    // a trunk from base to top with a knee
      const knee = [base[0] + (topP[0] - base[0]) * 0.75 + (rr[2] - 0.5) * 0.25, base[1] + (topP[1] - base[1]) * 0.52, base[2] + (topP[2] - base[2]) * 0.75 + (rr[3] - 0.5) * 0.25];
      k.limb(base, knee, r0, bark, { rEnd: r0 * 0.8, seg: sg, lod: 1 }); k.limb(knee, topP, r0 * 0.8, bark, { rEnd: r0 * 0.6, seg: sg, lod: 1 });
      return knee;
    };
    const top = [L[0], th, L[2]];
    if (form === 3) {                                     // multi-stem: 2–3 trunks splay from the foot, a crown on each
      const ns = rr[4] < 0.5 ? 2 : 3;
      for (let i = 0; i < ns; i++) {
        const a = a0 + (i / ns) * 6.283 + (rr[5 + i] - 0.5) * 0.6, d = R0 * (0.55 + rr[8 + i] * 0.3), h = th * (0.85 + rr[11 + i] * 0.3);
        const t = [Math.cos(a) * d + L[0], h, Math.sin(a) * d + L[2]], r = tr * (0.75 - i * 0.08);
        k.limb([Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], t, r, bark, { rEnd: r * 0.6, seg: sg, lod: 1 });
        lobes.push({ c: [t[0], h + R0 * sq[1] * 0.6, t[2]], R: R0 * (0.95 - i * 0.08), base: t });
      }
    } else if (form === 2) {                              // spreading: the trunk forks into two wide lobes
      stem([0, 0, 0], top, tr);
      for (const side of [0, 1]) {
        const a = a0 + side * Math.PI + (rr[5 + side] - 0.5) * 0.7, d = R0 * (0.75 + rr[7 + side] * 0.25), Rl = R0 * (side ? 0.82 + rr[9] * 0.15 : 1);
        lobes.push({ c: [top[0] + Math.cos(a) * d, th + Rl * sq[1] * (0.55 + rr[10 + side] * 0.3), top[2] + Math.sin(a) * d], R: Rl, base: top });
      }
    } else if (form === 5) {                              // cloud tiers: a taller trunk, lobes stacked and stepped sideways
      const nl = tallK ? 2 : 3, hi = [L[0], th + R0 * 1.6 * (nl - 1) * sq[1], L[2]];
      stem([0, 0, 0], hi, tr);
      for (let i = 0; i < nl; i++) {
        const t = nl === 1 ? 1 : i / (nl - 1), a = a0 + i * 2.4, d = i === nl - 1 ? 0 : R0 * (0.55 + rr[5 + i] * 0.3), Rl = R0 * (1.15 - t * 0.35);
        const y = th + t * (hi[1] - th), b = [L[0] * (y / hi[1]), y, L[2] * (y / hi[1])];
        lobes.push({ c: [b[0] + Math.cos(a) * d, y + Rl * sq[1] * 0.35, b[2] + Math.sin(a) * d], R: Rl, base: b });
      }
    } else {                                              // one crown: dome, oval, windswept, young
      stem([0, 0, 0], top, tr);
      const push = form === 4 ? 0.45 : 0, l = Math.hypot(L[0], L[2]) || 1;
      lobes.push({ c: [top[0] + (L[0] / l) * R0 * push, th + R0 * sq[1] * 0.72, top[2] + (L[2] / l) * R0 * push], R: R0, base: top });
    }
    if (near && !birch && form !== 3) k.limb([0, 0, 0], [L[0] * 0.08, 0.42, L[2] * 0.08], tr * 1.6, bark, { rEnd: tr, seg: 8, lod: 0, caps: false });   // root flare
    if (near && birch) for (let i = 0; i < 5; i++) { const t = 0.15 + i * 0.17, q = [L[0] * t, th * t, L[2] * t]; k.limb(q, [q[0], q[1] + 0.06 + rr[i] * 0.05, q[2]], tr * (1.02 - t * 0.3), 'trunk_dk', { seg: 8, lod: 0, caps: false }); }   // dark marks on white bark

    // far: one ball round all lobes (the 20-face budget); mid + near: a ball per lobe
    const many = lobes.length > 1;
    if (many) {
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const q of lobes) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], q.c[j] - q.R * sq[j]); hi[j] = Math.max(hi[j], q.c[j] + q.R * sq[j]); }
      const hr = Math.max((hi[0] - lo[0]) / 2, (hi[2] - lo[2]) / 2), hy = (hi[1] - lo[1]) / 2;
      k.ball([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], hr * 0.92, leaf, { lodOnly: 2, squash: [1, hy / hr, 1] });
    }
    const n = form === 6 ? k.int(3, 4) : k.int(5, 8), sumR = lobes.reduce((a, q) => a + q.R * q.R, 0);
    let ci = 0, ui = 0;
    lobes.forEach((q, li) => {
      const { c: cc, R } = q;
      k.ball(cc, R, leaf, { lod: many ? 1 : 2, detail: li === 0 ? det : 0, squash: sq });
      const nl = Math.max(2, Math.round((n * (R * R)) / sumR) - (many ? 1 : 0));
      for (let i = 0; i < nl; i++, ci++) {                // the clumps that make the outline bumpy
        const a = a0 + li * 1.3 + (i / nl) * 6.283 + rr[(ci + 4) % 48] * 0.5, off = R * (tallK ? 0.3 : 0.74), cr = R * (0.44 + rr[(ci + 12) % 48] * 0.26) * (form === 6 ? 0.85 : 1);
        const c = [cc[0] + Math.cos(a) * off * sq[0], cc[1] + (rr[(ci + 20) % 48] - 0.4) * R * sq[1] * (tallK ? 1.5 : 0.95), cc[2] + Math.sin(a) * off * sq[2]];
        if (form === 4 && Math.cos(a - Math.atan2(L[2], L[0])) < -0.55) continue;   // windswept: the windward side is bare
        k.ball(c, cr, leaf, { lod: 1, detail: ci < 6 && li === 0 ? det : 0, squash: csq });
        if (near && i < (many ? 1 : 3) && !tallK) k.limb([q.base[0] * 0.85 + L[0] * 0.15, q.base[1] * 0.86, q.base[2] * 0.85 + L[2] * 0.15], [c[0] * 0.75 + q.base[0] * 0.25, c[1] - cr * 0.3, c[2] * 0.75 + q.base[2] * 0.25], tr * 0.42, bark, { rEnd: tr * 0.22, seg: 5, lod: 0, caps: false });   // a fork into the crown
      }
      if (many && near) k.limb(q.base, [cc[0], cc[1] - R * sq[1] * 0.4, cc[2]], tr * 0.5, bark, { rEnd: tr * 0.3, seg: 5, lod: 0, caps: false });   // the bough up into this lobe
      const nu = many ? (li < 2 ? 1 : 0) : 3;
      for (let i = 0; i < nu; i++, ui++) {                // the shaded underside: the same leaf, one tone darker
        const a = a0 + 1 + ui * 2.09;
        k.ball([cc[0] + Math.cos(a) * R * 0.42 * sq[0], cc[1] - R * sq[1] * (tallK ? 0.75 : 0.5), cc[2] + Math.sin(a) * R * 0.42 * sq[2]], R * 0.52, under, { lod: 1, detail: 0, squash: [csq[0], csq[1] * 0.8, csq[2]] });
      }
      if (near) for (let i = 0, nt = form === 6 ? 2 : many ? (li === 0 ? 3 : 2) : 6; i < nt; i++) {   // small round tufts sitting on the surface
        const a = a0 + li + i * 2.4, e = (rr[(i + 28 + li * 3) % 48] - 0.25) * 1.3, ce = Math.cos(e);
        k.ball([cc[0] + Math.cos(a) * ce * R * sq[0] * 0.98, cc[1] + Math.sin(e) * R * sq[1] * 0.98, cc[2] + Math.sin(a) * ce * R * sq[2] * 0.98], R * (0.22 + rr[(i + 7) % 48] * 0.12), leaf, { lod: 0, detail: 1, squash: csq });
      }
    });
    return;
  }

  if (piece === 'car') {
    // Sculpted street-parked vehicles: bevelled multi-station loft body with real recessed wheel wells,
    // tumblehome glass greenhouse with A/B/C pillars, crowned roof, multi-part lamps/grille/bumpers,
    // mirrors, handles, and 16-sided wheels with alloy rims. Nine kinds; x runs along car, front at +x * dir.
    const kind = k.pick(p.short ? ['sedan', 'sedan', 'hatch', 'wagon', 'suv', 'van', 'compact'] : ['sedan', 'sedan', 'hatch', 'wagon', 'suv', 'pickup', 'van', 'compact', 'truck'], 'vehicle'),   // p.short: only what fits a 5 m bay
      col = k.pick(CAR), dir = k.chance(0.5) ? 1 : -1;
    const taxi = kind === 'sedan' && k.chance(0.15), rack = (kind === 'wagon' || kind === 'suv') && k.chance(0.5),
      rollbar = kind === 'pickup' && k.chance(0.4), boxCol = k.pick(['car_3', 'car_10', 'car_7', 'car_2']), near = k.lod === 0;
    const T = {
      sedan:   { L: 4.55, W: 1.80, belt: 0.86, H: 1.44, r: 0.32, cab: [-0.31, 0.21, -0.17, 0.08], hoodDrop: 0.14, tailDrop: 0.04, tumble: 0.26 },
      hatch:   { L: 3.98, W: 1.76, belt: 0.87, H: 1.47, r: 0.31, cab: [-0.46, 0.21, -0.37, 0.07], hoodDrop: 0.14, tailDrop: 0.03, tumble: 0.24 },
      compact: { L: 3.48, W: 1.64, belt: 0.85, H: 1.48, r: 0.29, cab: [-0.45, 0.24, -0.35, 0.09], hoodDrop: 0.14, tailDrop: 0.03, tumble: 0.22 },
      wagon:   { L: 4.72, W: 1.80, belt: 0.87, H: 1.49, r: 0.32, cab: [-0.46, 0.20, -0.40, 0.07], hoodDrop: 0.13, tailDrop: 0.03, tumble: 0.22 },
      suv:     { L: 4.68, W: 1.90, belt: 1.00, H: 1.74, r: 0.38, cab: [-0.46, 0.19, -0.40, 0.07], hoodDrop: 0.12, tailDrop: 0.02, tumble: 0.20 },
      pickup:  { L: 5.28, W: 1.90, belt: 0.99, H: 1.72, r: 0.38, cab: [-0.05, 0.22, -0.02, 0.10], hoodDrop: 0.11, tailDrop: 0.02, tumble: 0.20 },
      van:     { L: 5.05, W: 1.94, belt: 1.02, H: 1.98, r: 0.34, cab: [-0.48, 0.36, -0.46, 0.24], hoodDrop: 0.18, tailDrop: 0.02, tumble: 0.16, panel: true },
      truck:   { L: 6.20, W: 2.08, belt: 0.98, H: 1.96, r: 0.40, cab: [ 0.20, 0.42,  0.22, 0.32], hoodDrop: 0.16, tailDrop: 0.02, tumble: 0.15 },
    }[kind];
    const { L, W, belt, H, r, hoodDrop, tailDrop, tumble } = T, g = r * 0.58, X = (x) => x * dir, paint = taxi ? 'car_5' : col;
    const [rb, fb, rt, ft] = T.cab.map((f) => f * L);
    const axF = kind === 'truck' ? L / 2 - 0.88 : L / 2 - (kind === 'compact' ? 0.68 : 0.84);
    const axR = kind === 'truck' ? -L / 2 + 1.45 : -L / 2 + (kind === 'compact' ? 0.66 : 0.84);
    const isOffroad = kind === 'suv' || kind === 'pickup' || kind === 'truck';
    const trimCol = isOffroad ? 'metal_dark' : paint;

    // Helper: body upper height and lateral width taper at longitudinal position x (in unflipped car coords)
    const bodyAt = (x) => {
      let yTop = belt, wScale = 1.0;
      if (x > fb) {
        const t = Math.min(1, (x - fb) / (L / 2 - fb));
        yTop = belt - hoodDrop * (t * t * 0.55 + t * 0.45);
        wScale = t > 0.68 ? 1.0 - 0.11 * ((t - 0.68) / 0.32) : 1.0 - 0.02 * t;
      } else if (x < rb) {
        const t = Math.min(1, (rb - x) / (rb + L / 2));
        yTop = belt - tailDrop * t;
        wScale = t > 0.65 ? 1.0 - 0.08 * ((t - 0.65) / 0.35) : 1.0;
      }
      return { yTop, wScale };
    };

    // ---- 1. Sculpted lower body (near: 9-station loft with recessed wheel wells & bevelled shoulders; mid: 4-station loft) ----
    const archTop = r * 2.12;
    const bodySection = (x, archCut, endPinch) => {
      const { yTop, wScale } = bodyAt(x);
      const hw = (W / 2) * wScale, inZ = Math.min(hw * 0.68, Math.max(0.28, hw - 0.26));
      const yG = endPinch ? g + 0.05 : g;
      const yOutBot = archCut > 0 ? Math.min(yTop - 0.09, g + archCut * (archTop - g)) : (endPinch ? g + 0.09 : g + 0.03);
      const yMid = Math.max(yOutBot + 0.04, yTop - 0.24);
      const ySh = yTop - 0.05;
      const yCr = endPinch ? yTop + 0.01 : yTop + 0.026;
      const botW = endPinch ? hw * 0.88 : hw * 0.92;
      return [
        [ inZ, yG], [ botW, yOutBot], [ hw, yMid], [ hw * 0.92, ySh], [ hw * 0.42, yCr],
        [-hw * 0.42, yCr], [-hw * 0.92, ySh], [-hw, yMid], [-botW, yOutBot], [-inZ, yG],
      ];
    };

    if (near) {
      const st = [
        [-L / 2, 0, true],
        [axR - r * 1.04, 0, false], [axR, 1.0, false], [axR + r * 1.04, 0, false],
        [axF - r * 1.04, 0, false], [axF, 1.0, false], [axF + r * 1.04, 0, false],
        [L / 2 - 0.16, 0, false], [L / 2, 0, true],
      ];
      k.loft(st.map(([x]) => [X(x), 0, 0]), (i) => bodySection(st[i][0], st[i][1], st[i][2]), paint, { lod: 0, lodOnly: 0, name: 'body' });
    } else {
      const st = [[-L / 2, true], [rb, false], [fb, false], [L / 2, true]];
      k.loft(st.map(([x]) => [X(x), 0, 0]), (i) => {
        const { yTop, wScale } = bodyAt(st[i][0]), hw = (W / 2) * wScale, end = st[i][1];
        const yBot = end ? g + 0.08 : g + 0.02, ySh = yTop - 0.05;
        return [[hw * 0.90, yBot], [hw, yTop - 0.20], [hw * 0.86, ySh], [-hw * 0.86, ySh], [-hw, yTop - 0.20], [-hw * 0.90, yBot]];
      }, paint, { lod: 1, lodOnly: 1, name: 'body' });
    }

    // ---- 2. Tapered cabin (tumblehome greenhouse) & crowned roof ----
    const hwCabBot = W * 0.435, hwCabTop = Math.max(0.45, hwCabBot - tumble * 0.5);
    const cabMat = T.panel ? paint : 'glass_dark';
    const cabStations = [
      { x: rb, hw: hwCabBot, y0: belt - 0.015, y1: belt + 0.03 },
      { x: rt, hw: hwCabTop, y0: belt - 0.015, y1: H - 0.055 },
      { x: ft, hw: hwCabTop, y0: belt - 0.015, y1: H - 0.055 },
      { x: fb, hw: hwCabBot, y0: belt - 0.015, y1: belt + 0.03 },
    ];
    k.loft(
      cabStations.map((s) => [X(s.x), 0, 0]),
      (i) => {
        const s = cabStations[i];
        return [[s.hw, s.y0], [s.hw * 0.96, s.y1], [-s.hw * 0.96, s.y1], [-s.hw, s.y0]];
      },
      cabMat, { lod: 1, name: 'cabin' }
    );

    // Crowned, bevelled roof cap (near: 4-pt tapered loft; mid: low box)
    const rLen = ft - rt, rMid = (rt + ft) / 2, hwR = hwCabTop + 0.02;
    if (near) {
      k.loft(
        [[X(rt - 0.03), 0, 0], [X(ft + 0.03), 0, 0]],
        () => [[hwR, H - 0.06], [hwR * 0.84, H], [-hwR * 0.84, H], [-hwR, H - 0.06]],
        paint, { lod: 0, lodOnly: 0, name: 'roof' }
      );
    } else {
      k.box([X(rMid), H - 0.06, 0], [rLen + 0.06, 0.055, hwR * 2], paint, { lod: 1, lodOnly: 1, skip: ['-y'], name: 'roof' });
    }

    // Panel van windscreen + angled cab door windows
    if (T.panel) {
      const wsSt = [
        [ft - 0.01, hwCabTop * 0.84, H - 0.11],
        [fb - 0.01, hwCabBot * 0.86, belt + 0.05],
        [fb + 0.025, hwCabBot * 0.84, belt + 0.03],
      ];
      k.loft(
        wsSt.map(([x]) => [X(x), 0, 0]),
        (i) => { const [, hw, y] = wsSt[i]; return [[hw, y - 0.03], [hw, y], [-hw, y], [-hw, y - 0.03]]; },
        'glass_dark', { lod: 1, name: 'windscreen' }
      );
      for (const z of [-1, 1]) {
        k.box([X(ft - 0.52), belt + 0.16, z * (hwCabBot - 0.015)], [0.84, 0.50, 0.04], 'glass_dark', { lod: 1, skip: [z > 0 ? '-z' : '+z'], ...O, name: 'cab window' });
        if (near) {
          k.box([X((rb + ft - 0.98) / 2), belt + 0.38, z * (hwCabTop + 0.065)], [Math.max(0.6, ft - 0.98 - rb - 0.3), 0.32, 0.03], paint, { lod: 0, skip: [z > 0 ? '-z' : '+z'], ...O });
        }
      }
    } else if (near) {
      // A, B, C pillars following exact tumblehome slope
      for (const z of [-1, 1]) {
        k.limb([X(fb - 0.02), belt + 0.01, z * hwCabBot], [X(ft + 0.01), H - 0.055, z * hwCabTop], 0.038, paint, { seg: 4, lod: 0, caps: false });
        k.limb([X(rb + 0.02), belt + 0.01, z * hwCabBot], [X(rt - 0.01), H - 0.055, z * hwCabTop], 0.044, paint, { seg: 4, lod: 0, caps: false });
        if (rLen > 1.15) {
          const bx0 = (rb + fb) / 2 - 0.06, bx1 = (rt + ft) / 2 - 0.04;
          k.limb([X(bx0), belt + 0.01, z * hwCabBot], [X(bx1), H - 0.055, z * hwCabTop], 0.032, 'metal_dark', { seg: 4, lod: 0, caps: false });
        }
      }
    }

    // ---- 3. Pickup open bed / Box truck cargo box ----
    if (kind === 'pickup') {
      const b0 = -L / 2 + 0.14, b1 = rb - 0.04, bl = b1 - b0, bc = (b0 + b1) / 2;
      k.box([X((b0 + 0.11 + b1) / 2), belt - 0.02, 0], [bl - 0.11, 0.05, W - 0.34], 'metal_dark', { lod: 1, ...O, name: 'bed floor' });
      for (const z of [-1, 1]) {
        k.box([X(bc), belt, z * (W / 2 - 0.09)], [bl, 0.26, 0.09], paint, { lod: 1, ...O, name: 'bed wall' });
        if (near) k.box([X(bc), belt + 0.26, z * (W / 2 - 0.09)], [bl, 0.03, 0.10], 'metal_dark', { lod: 0, ...O });
      }
      k.box([X(b0 + 0.05), belt, 0], [0.09, 0.26, W - 0.28], paint, { lod: 1, ...O, name: 'tailgate' });
      if (rollbar && near) {
        for (const z of [-1, 1]) k.limb([X(b1 - 0.16), belt + 0.25, z * (W / 2 - 0.16)], [X(b1 - 0.36), H - 0.06, z * (W / 2 - 0.24)], 0.032, 'chrome', { seg: 6, lod: 0 });
        k.limb([X(b1 - 0.36), H - 0.06, -(W / 2 - 0.24)], [X(b1 - 0.36), H - 0.06, W / 2 - 0.24], 0.032, 'chrome', { seg: 6, lod: 0 });
      }
    }
    if (kind === 'truck') {
      const c0 = -L / 2 + 0.08, c1 = rb - 0.12, cl = c1 - c0, cc = (c0 + c1) / 2, cH = 1.98, cW = W + 0.08;
      k.box([X(cc), belt - 0.02, 0], [cl, cH, cW], boxCol, { lod: 1, ...O, name: 'cargo box' });
      // Cab aero roof fairing + cargo box edge rails & rear roll-up door ribs
      k.loft(
        [[X(rt - 0.04), 0, 0], [X(ft + 0.04), 0, 0]],
        (i) => i === 0
          ? [[hwCabTop, H - 0.04], [hwCabTop * 0.9, H + 0.42], [-hwCabTop * 0.9, H + 0.42], [-hwCabTop, H - 0.04]]
          : [[hwCabTop, H - 0.04], [hwCabTop * 0.9, H + 0.04], [-hwCabTop * 0.9, H + 0.04], [-hwCabTop, H - 0.04]],
        paint, { lod: 1, name: 'cab fairing' }
      );
      if (near) {
        for (const z of [-1, 1]) {
          k.box([X(cc), belt + cH - 0.05, z * (cW / 2 + 0.005)], [cl + 0.03, 0.06, 0.04], 'metal', { lod: 0, ...O });
          k.box([X(cc), belt + 0.04, z * (cW / 2 + 0.005)], [cl + 0.03, 0.06, 0.04], 'metal', { lod: 0, ...O });
          k.box([X(axR - r * 0.95), g, z * (W / 2 - 0.12)], [0.04, 0.34, 0.24], 'tire', { lod: 0, ...O });
        }
        k.box([X(c0 - 0.015), belt + 0.12, 0], [0.03, cH - 0.24, cW - 0.28], 'metal_dark', { lod: 0, ...O, name: 'roll door' });
        k.box([X(c0 - 0.06), g + 0.16, 0], [0.16, 0.10, cW - 0.16], 'metal_dark', { lod: 0, ...O, name: 'rear step' });
      }
    }

    // ---- 4. Wheels (near: 10-sided smooth tire + 8-sided alloy rim; mid: 6-sided axle) ----
    const zw = W / 2 - 0.14;
    for (const ax of [axF, axR]) {
      if (near) {
        for (const z of [-1, 1]) {
          k.limb([X(ax), r, z * (zw - 0.10)], [X(ax), r, z * (zw + 0.105)], r, 'tire', { seg: 10, lod: 0 });
          k.limb([X(ax), r, z * (zw + 0.09)], [X(ax), r, z * (zw + 0.125)], r * 0.56, 'chrome', { seg: 8, lod: 0 });
        }
      } else {
        k.limb([X(ax), r, -(zw + 0.12)], [X(ax), r, zw + 0.12], r, 'tire', { seg: 6, lod: 1 });
      }
    }

    // ---- 5. Front & rear automotive trim, lights, bumpers, mirrors, handles, exhaust (near) ----
    if (near) {
      const fBody = bodyAt(L / 2 - 0.12), rBody = bodyAt(-L / 2 + 0.12);
      const fx = X(L / 2 - 0.025), bx = X(-L / 2 + 0.025);
      const fBack = dir > 0 ? '-x' : '+x', rBack = dir > 0 ? '+x' : '-x';
      const fFront = dir > 0 ? '+x' : '-x', rFront = dir > 0 ? '-x' : '+x';
      const fW = W * fBody.wScale, rW = W * rBody.wScale;
      const headY = fBody.yTop - 0.21, tailY = rBody.yTop - 0.20;

      // Sculpted front & rear bumpers
      k.box([X(L / 2 - 0.025), g + 0.07, 0], [0.14, 0.14, fW - 0.04], kind === 'pickup' || kind === 'truck' ? 'chrome' : 'metal_dark', { lod: 0, skip: [fBack, '-y'], ...O, name: 'front bumper' });
      if (kind !== 'truck') k.box([X(-L / 2 + 0.025), g + 0.07, 0], [0.14, 0.14, rW - 0.04], kind === 'pickup' ? 'chrome' : 'metal_dark', { lod: 0, skip: [rBack, '-y'], ...O, name: 'rear bumper' });

      // Grille surround + central bright bar
      k.box([fx, headY - 0.02, 0], [0.05, 0.15, fW * 0.40], 'metal_dark', { lod: 0, faces: [fFront, '+y', '+z', '-z'], ...O, name: 'grille' });
      k.box([X(L / 2 + 0.005), headY + 0.035, 0], [0.025, 0.03, fW * 0.34], 'chrome', { lod: 0, faces: [fFront], ...O, name: 'grille bar' });

      for (const z of [-1, 1]) {
        const zOut = z > 0 ? '+z' : '-z';
        // Headlight & taillight (crisp lenses with corner side wrap)
        k.box([fx, headY + 0.01, z * (fW / 2 - 0.24)], [0.05, 0.12, 0.28], 'lamp_glow', { lod: 0, faces: [fFront, '+y', '-y', zOut], ...O, name: 'headlight' });
        k.box([bx, tailY + 0.01, z * (rW / 2 - 0.22)], [0.05, 0.12, 0.26], 'tail', { lod: 0, faces: [rFront, '+y', '-y', zOut], ...O, name: 'tail light' });

        // Side-view mirror
        k.box([X(fb - 0.10), belt + 0.03, z * (W / 2 + 0.055)], [0.11, 0.085, 0.14], paint, { lod: 0, skip: ['-y'], ...O, name: 'mirror' });

        // Door handle (front)
        k.box([X(fb - 0.38), belt - 0.11, z * (W / 2 - 0.01)], [0.15, 0.03, 0.035], 'metal_dark', { lod: 0, faces: [zOut, '+y'], ...O, name: 'door handle' });
      }

      // Rear license plate & exhaust pipe
      k.box([X(-L / 2 - 0.005), g + 0.28, 0], [0.025, 0.11, 0.42], 'sign', { lod: 0, faces: [rFront], ...O, name: 'plate' });
      k.limb([X(-L / 2 + 0.20), g + 0.03, -rW * 0.28], [X(-L / 2 - 0.04), g + 0.03, -rW * 0.28], 0.03, 'chrome', { seg: 6, lod: 0 });

      if (taxi) {
        k.box([X(rMid), H + 0.01, 0], [0.34, 0.11, 0.20], 'lamp_glow', { lod: 0, skip: ['-y'], ...O, name: 'taxi light' });
      }
      if (rack) {
        const zs = hwCabTop - 0.06;
        for (const z of [-1, 1]) k.limb([X(rt + 0.18), H + 0.065, z * zs], [X(ft - 0.18), H + 0.065, z * zs], 0.022, 'metal_dark', { seg: 4, lod: 0 });
        for (const x of [rt + 0.4, ft - 0.4]) k.limb([X(x), H + 0.065, -zs], [X(x), H + 0.065, zs], 0.022, 'metal_dark', { seg: 4, lod: 0 });
      }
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
    const n = p.tables ? Math.max(1, Math.min(3, p.tables | 0)) : k.int(1, 3), shade = k.pick(['parasol', 'parasol', 'none'], 'café shade'), chair = k.pick(['wood', 'metal', 'accent']);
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
