// City Kit v1 — the ONLY drawing API a city model may use (docs/world-atlas-models.md).
// Pure JS: runs in Node (model-check) and in the browser (preview, later the H3 engine). No imports, no three.js.
//
// Frame: metres, Y up, origin = centre of the footprint on the ground, the street front faces +Z, +X = right when you
// stand in the street looking at the front. A model is `build(k, p)`: it calls k.box / k.gable / k.windows … and the kit
// records parts. The same build runs once per LOD; a part lives up to its `lod` (2 = always, 1 = near + mid, 0 = near only).

export const KIT_VERSION = 2; // v2 (2026-12-09): items — joints, grips, points, finer parts (docs/item-models.md). v1 models stay valid.

export const BUDGETS = { // max triangles per LOD [near, mid, far]
  prop: [1400, 300, 20],
  building: [2500, 700, 90],
  large: [24000, 5000, 200],
  landmark: [40000, 6000, 400],
  bridge: [45000, 8000, 800],   // v2.1 (2026-12-10): a bridge is 40–300 m long (docs/bridges.md); long ones are built in units
  // items (v2, docs/item-models.md): things held, carried, driven or pushed — seen in a close-up, so more near triangles
  weapon: [3000, 700, 80],
  item: [1600, 400, 60],
  fixture: [2500, 600, 60],
  vehicle: [9000, 2000, 160],
  vehicle_large: [18000, 4000, 300],
  ship_large: [80000, 12000, 800],
};
export const ITEM_GROUPS = ['weapon', 'item', 'fixture', 'vehicle', 'vehicle_large', 'ship_large'];
// thinnest part a group may have (metres): a trigger or a blade is a few mm; a building part is never under 2 cm
export const MIN_PART = { weapon: 0.002, item: 0.002, fixture: 0.006, vehicle: 0.006, vehicle_large: 0.01, ship_large: 0.02 };
// variety over 40 seeds of one parameter set (owner 2026-12-09: buildings must not read as one template):
// axes = named choices that really take ≥ 2 values, mid / far = distinct LOD1 / LOD2 results, top = biggest share of one
// identical LOD1 result, name = share of buildings that carry a name sign board, styles = values the named choice
// 'style' must take (whole different compositions, not shuffled trim), roofline = metres between the lowest and the highest roof
export const VARIETY = {
  prop: null, weapon: null, item: null, fixture: null, vehicle: null, vehicle_large: null, ship_large: null,   // items: variants + states instead (model-check)
  building: { axes: 7, mid: 32, far: 10, top: 0.06, name: 0.3, styles: 5, roofline: 2.0 },
  large: { axes: 4, mid: 12, far: 3, top: 0.2, name: 0.6 },
  landmark: { axes: 2, mid: 4, far: 2, top: 0.5, name: 1 },
  bridge: { axes: 3, mid: 4, far: 2, top: 0.5, name: 1 },
};
export const MIN_SEP = 0.008; // owner rule: never two opaque faces closer than 8 mm in one plane (z-fighting)

export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash32(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }

const FACES = ['+x', '-x', '+y', '-y', '+z', '-z'];
const R = (v) => Math.round(v * 1000) / 1000;

function rot(c, rotY, pts, rotX = 0, rotZ = 0) {
  const rx = (rotX * Math.PI) / 180, cx = Math.cos(rx), sx = Math.sin(rx);
  const rz = (rotZ * Math.PI) / 180, cz = Math.cos(rz), sz = Math.sin(rz);
  const t = (rotY * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
  return pts.map(([x, y, z]) => {
    if (rotX) { const y1 = y * cx - z * sx, z1 = y * sx + z * cx; y = y1; z = z1; }
    if (rotZ) { const x1 = x * cz - y * sz, y1 = x * sz + y * cz; x = x1; y = y1; }
    return [c[0] + x * cs + z * sn, y, c[2] - x * sn + z * cs];
  });
}
function boxQuads([w, h, d], y0) {
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, y1 = y0 + h;
  return {
    '+z': [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    '-z': [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    '+x': [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    '-x': [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    '+y': [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
    '-y': [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
  };
}
const triArea = (a, b, c) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return 0.5 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
};

export function createKit({ lod = 0, seed = 1, library = null, depth = 0, damage = null, group = 'building' } = {}) {
  const parts = [], anchors = [], signs = [], errors = [], notes = {}, joints = [], walks = [], extraColliders = [];
  let node = null; // the joint the parts being drawn now belong to (k.joint)
  let groundY = 0; // undersides at or below this level are never drawn (k.ground)
  const rnd = mulberry32(hash32('kit:' + seed)); // scrambled: neighbouring seeds must not give neighbouring choices
  const live = (l, lo) => (lo != null ? lo === lod : l >= lod); // lodOnly = drawn ONLY at that LOD; else drawn up to `lod`
  const err = (m) => { errors.push(m); };

  function add(prim, at, size, mat, o, polys) {
    const part = { prim, at: at.map(R), size: size.map(R), mat, lod: o.lod ?? 2, ...(o.lodOnly != null ? { lodOnly: o.lodOnly } : {}), rotY: o.rotY || 0, ...(o.rotX ? { rotX: o.rotX } : {}), ...(o.rotZ ? { rotZ: o.rotZ } : {}), solid: o.solid, name: o.name || null, tris: [], nrm: [], faces: o.faces || null, node };
    if (typeof mat !== 'string') err(`${prim}: material must be a palette slot name`);
    if (size.some((v) => !(v > 0))) err(`${prim}${o.name ? ' ' + o.name : ''}: size must be > 0 (${size})`);
    if (!live(part.lod, part.lodOnly)) return part; // recorded nowhere, but returned so later calls can still reference it
    const rx = o.rotX || 0, rz = o.rotZ || 0;
    for (const poly of polys) {
      const p = rot(at, part.rotY, poly, rx, rz), n = poly.n ? rot([0, 0, 0], part.rotY, poly.n, rx, rz) : null;
      for (let i = 1; i + 1 < p.length; i++) if (triArea(p[0], p[i], p[i + 1]) > 1e-7) { part.tris.push(p[0], p[i], p[i + 1]); part.nrm.push(n ? n[0] : null, n ? n[i] : null, n ? n[i + 1] : null); }
    }
    parts.push(part);
    return part;
  }

  const k = {
    lod, seed,
    // ---- seeded choices (never Math.random) ----
    rng: rnd,
    int: (a, b, name) => { const v = a + Math.floor(rnd() * (b - a + 1)); if (name) notes[name] = v; return v; },
    pick: (arr, name) => { const v = arr[Math.floor(rnd() * arr.length)]; if (name) notes[name] = v; return v; },
    chance: (p, name) => { const v = rnd() < p; if (name) notes[name] = v; return v; },

    // the model stands on a slab of its own (a park lawn, a car park): things placed at this height have no underside
    ground(y) { groundY = y; },

    // ---- solids. at = [x centre, y bottom, z centre], size = [w along X, h, d along Z] ----
    box(at, size, mat, o = {}) {
      const q = boxQuads(size, at[1]);
      const skip = new Set(o.skip || []); if (at[1] <= groundY + 0.001) skip.add('-y');
      const only = o.faces ? new Set(o.faces) : null;
      const drawn = FACES.filter((f) => !skip.has(f) && (!only || only.has(f)));
      const part = add('box', at, size, mat, o, drawn.map((f) => q[f]));
      part.drawn = drawn;
      return part;
    },
    // pitched roof: triangular prism on a w × d base, ridge along 'x' (default) or 'z', h = ridge height above `at` y
    gable(at, size, mat, o = {}) {
      const alongZ = o.ridge === 'z';
      const [w, h, d] = alongZ ? [size[2], size[1], size[0]] : size, y0 = at[1], y1 = y0 + h, x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
      const polys = [
        [[x0, y0, z1], [x1, y0, z1], [x1, y1, 0], [x0, y1, 0]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, 0], [x1, y1, 0]],
        [[x1, y0, z1], [x1, y0, z0], [x1, y1, 0]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, 0]],
        [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
      ];
      return add('gable', at, size, mat, { ...o, rotY: (o.rotY || 0) + (alongZ ? 90 : 0), solid: false }, polys);
    },
    // single slope: full height h on the `high` side ('-z' default = high at the back, low at the street), 0 on the other
    wedge(at, size, mat, o = {}) {
      const high = o.high || '-z', turn = { '-z': 0, '-x': 90, '+z': 180, '+x': 270 }[high];
      const [w, h, d] = turn % 180 ? [size[2], size[1], size[0]] : size, y0 = at[1], y1 = y0 + h, x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
      const polys = [
        [[x0, y0, z1], [x1, y0, z1], [x1, y1, z0], [x0, y1, z0]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
        [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z0]],
        [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
      ];
      return add('wedge', at, size, mat, { ...o, rotY: (o.rotY || 0) + turn, solid: false }, polys);
    },
    // tapered block: w × d base, top = [tw, td] (0 allowed: hip roof, pyramid, spire)
    frustum(at, size, top, mat, o = {}) {
      const [w, h, d] = size, [tw, td] = top, y0 = at[1], y1 = y0 + h;
      const b = [[-w / 2, y0, d / 2], [w / 2, y0, d / 2], [w / 2, y0, -d / 2], [-w / 2, y0, -d / 2]];
      const t = [[-tw / 2, y1, td / 2], [tw / 2, y1, td / 2], [tw / 2, y1, -td / 2], [-tw / 2, y1, -td / 2]];
      const polys = [0, 1, 2, 3].map((i) => [b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]]);
      polys.push([t[0], t[1], t[2], t[3]]);
      if (at[1] > groundY + 0.001) polys.push([b[3], b[2], b[1], b[0]]);
      return add('frustum', at, size, mat, { ...o, solid: o.solid ?? false }, polys);
    },
    // upright cylinder / cone: r at the bottom, o.rTop at the top (default r), o.seg sides (6–24), o.inner / o.doubleSided adds inward shell
    cyl(at, r, h, mat, o = {}) {
      const seg = Math.max(6, Math.min(24, o.seg || 12)), rt = o.rTop ?? r, y0 = at[1], y1 = y0 + h, polys = [], ring = (rr, y) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [rr * Math.sin(a), y, rr * Math.cos(a)]; });
      const b = ring(r, y0), t = ring(rt, y1), open = o.caps === false || o.openTop;
      for (let i = 0; i < seg; i++) {
        polys.push([b[i], b[(i + 1) % seg], t[(i + 1) % seg], t[i]]);
        if (o.inner || o.doubleSided) polys.push([t[i], t[(i + 1) % seg], b[(i + 1) % seg], b[i]]);
      }
      if (!open && rt > 0) polys.push(t);
      if (o.caps !== false && y0 > groundY + 0.001) polys.push(b.slice().reverse());
      return add('cyl', at, [r * 2, h, r * 2], mat, { ...o, solid: o.solid ?? false }, polys);
    },
    // a smooth torus ring centred at c, major radius R, tube radius r, o.axis ('x' | 'y' | 'z', default 'x' for wheels)
    torus(c, R, r, mat, o = {}) {
      if (!(R > 0 && r > 0)) { err(`torus: radii must be > 0 (${R}, ${r})`); return null; }
      const seg = Math.max(6, Math.min(24, o.seg || 12)), tseg = Math.max(4, Math.min(10, o.tubeSeg || 6)), ax = o.axis || 'x';
      const u1 = ax === 'y' ? [1, 0, 0] : ax === 'z' ? [1, 0, 0] : [0, 0, 1];
      const u2 = ax === 'y' ? [0, 0, 1] : [0, 1, 0];
      const u3 = ax === 'y' ? [0, 1, 0] : ax === 'z' ? [0, 0, 1] : [1, 0, 0];
      const rings = [], norms = [];
      for (let i = 0; i < seg; i++) {
        const phi = (i / seg) * Math.PI * 2, cp = Math.cos(phi), sp = Math.sin(phi);
        const rad = [0, 1, 2].map((d) => u1[d] * cp + u2[d] * sp);
        const pts = [], nms = [];
        for (let j = 0; j < tseg; j++) {
          const th = (j / tseg) * Math.PI * 2, ct = Math.cos(th), st = Math.sin(th);
          const n = [0, 1, 2].map((d) => rad[d] * ct + u3[d] * st);
          nms.push(n);
          pts.push([rad[0] * R + n[0] * r, c[1] + rad[1] * R + n[1] * r, rad[2] * R + n[2] * r]);
        }
        rings.push(pts); norms.push(nms);
      }
      const polys = [];
      for (let i = 0; i < seg; i++) {
        const i2 = (i + 1) % seg;
        for (let j = 0; j < tseg; j++) {
          const j2 = (j + 1) % tseg;
          const q = [rings[i][j], rings[i2][j], rings[i2][j2], rings[i][j2]];
          if (!o.flat) q.n = [norms[i][j], norms[i2][j], norms[i2][j2], norms[i][j2]];
          polys.push(q);
        }
      }
      const span = 2 * (R + r), thick = 2 * r;
      const sz = ax === 'x' ? [thick, span, span] : ax === 'y' ? [span, thick, span] : [span, span, thick];
      return add('torus', [c[0], c[1] - sz[1] / 2, c[2]], sz, mat, { lod: 1, ...o, solid: false }, polys);
    },

    // a round bar between two points, in any direction: wheel, pipe, branch, trunk, rail, barrel. r at `a`, o.rEnd at `b`.
    // Smooth-shaded (no facets), so it reads as round with few sides.
    limb(a, b, r, mat, o = {}) {
      const seg = Math.max(4, Math.min(16, o.seg || 8)), r2 = o.rEnd ?? r, ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...ax);
      if (!(len > 0)) { err('limb: the two ends are the same point'); return null; }
      const u = ax.map((v) => v / len), ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nz = (v) => { const l = Math.hypot(...v) || 1; return v.map((t) => t / l); };
      const e1 = nz(cr(u, ref)), e2 = cr(u, e1), c = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
      const dir = Array.from({ length: seg }, (_, i) => { const t = (i / seg) * Math.PI * 2; return [0, 1, 2].map((j) => Math.cos(t) * e1[j] + Math.sin(t) * e2[j]); });
      const ring = (q, rr) => dir.map((dd) => [q[0] + dd[0] * rr - c[0], q[1] + dd[1] * rr, q[2] + dd[2] * rr - c[2]]);
      const A = ring(a, r), B = ring(b, r2), polys = [];
      for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, quad = [A[i], A[j], B[j], B[i]]; quad.n = [dir[i], dir[j], dir[j], dir[i]]; polys.push(quad); }
      if (o.caps !== false) { if (r > 0.001) { const cap = A.slice().reverse(); cap.n = A.map(() => u.map((v) => -v)); polys.push(cap); } if (r2 > 0.001) { const cap = B.slice(); cap.n = B.map(() => u); polys.push(cap); } }
      const rm = Math.max(r, r2), lo = [0, 1, 2].map((j) => Math.min(a[j], b[j]) - rm * Math.sqrt(1 - u[j] * u[j])), hi = [0, 1, 2].map((j) => Math.max(a[j], b[j]) + rm * Math.sqrt(1 - u[j] * u[j]));
      const part = add('limb', [c[0], lo[1], c[2]], [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]].map((v) => Math.max(v, 0.02)), mat, { lod: 1, ...o, solid: false, rotY: 0 }, polys);
      part.ends = [a.map(R), b.map(R)];
      return part;
    },
    // a low-poly ball, smooth-shaded: foliage clumps, bushes, lamp globes, domes, boulders. o.squash = [sx, sy, sz],
    // o.detail 0 (20 faces) or 1 (80 faces)
    ball(c, r, mat, o = {}) {
      const t = (1 + Math.sqrt(5)) / 2, sq = o.squash || [1, 1, 1], nz = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
      let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nz);
      let Fc = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
      if ((o.detail ?? 0) >= 1) {
        const mid = new Map(), m = (i, j) => { const key = i < j ? `${i}_${j}` : `${j}_${i}`; if (!mid.has(key)) { V.push(nz([0, 1, 2].map((q) => V[i][q] + V[j][q]))); mid.set(key, V.length - 1); } return mid.get(key); };
        Fc = Fc.flatMap(([i, j, l]) => { const ij = m(i, j), jl = m(j, l), li = m(l, i); return [[i, ij, li], [j, jl, ij], [l, li, jl], [ij, jl, li]]; });
      }
      const polys = Fc.map((f) => { const tri = f.map((i) => [V[i][0] * r * sq[0], c[1] + V[i][1] * r * sq[1], V[i][2] * r * sq[2]]); if (!o.flat) tri.n = f.map((i) => nz([V[i][0] / sq[0], V[i][1] / sq[1], V[i][2] / sq[2]])); return tri; });
      return add('ball', [c[0], c[1] - r * sq[1], c[2]], [2 * r * sq[0], 2 * r * sq[1], 2 * r * sq[2]], mat, { lod: 1, ...o, solid: false }, polys);
    },
    // a convex SIDE-VIEW outline [[x, y], …] (relative to `at`) pushed across Z by `width`: a car body, a ramp,
    // a saw-tooth roof, a stand of seats. o.rotY/rotX/rotZ turn it; o.skip = ['+z', '-z', 'caps'] omits end caps.
    profile(at, pts, width, mat, o = {}) {
      let P = pts.map((q) => [q[0], q[1]]), a2 = 0;
      for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; a2 += P[i][0] * P[j][1] - P[j][0] * P[i][1]; }
      if (a2 < 0) P = P.reverse();
      const h = width / 2, y0 = at[1], sk = new Set(o.skip || []), polys = [];
      if (!sk.has('caps') && !sk.has('+z')) polys.push(P.map(([x, y]) => [x, y0 + y, h]));
      if (!sk.has('caps') && !sk.has('-z')) polys.push(P.map(([x, y]) => [x, y0 + y, -h]).reverse());
      for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; polys.push([[P[i][0], y0 + P[i][1], -h], [P[j][0], y0 + P[j][1], -h], [P[j][0], y0 + P[j][1], h], [P[i][0], y0 + P[i][1], h]]); }
      const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
      return add('profile', at, [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), width], mat, { lod: 1, ...o, solid: false }, polys);
    },
    // a block on any CONVEX plan: pts = [[x, z], …] (either winding), from y up h. Chamfered corners, wedge-shaped
    // lots, angled wings, octagonal towers. Its walls take k.onEdge / k.edgeWindows (edge i = pts[i] → pts[i + 1] of part.pts).
    poly(pts, y, h, mat, o = {}) {
      let P = pts.map((q) => [q[0], q[1]]), a2 = 0;
      for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; a2 += P[i][0] * P[j][1] - P[j][0] * P[i][1]; }
      if (a2 > 0) P = P.reverse();                       // walls must run left → right seen from outside
      const xs = P.map((q) => q[0]), zs = P.map((q) => q[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, y, (Math.min(...zs) + Math.max(...zs)) / 2];
      const L = P.map(([x, z]) => [x - c[0], z - c[2]]), polys = [];
      for (let i = 0; i < L.length; i++) { const j = (i + 1) % L.length; polys.push([[L[i][0], y, L[i][1]], [L[j][0], y, L[j][1]], [L[j][0], y + h, L[j][1]], [L[i][0], y + h, L[i][1]]]); }
      if (!(o.skip || []).includes('+y')) polys.push(L.map(([x, z]) => [x, y + h, z]));
      if (y > groundY + 0.001 && !(o.skip || []).includes('-y')) polys.push(L.map(([x, z]) => [x, y, z]).reverse());
      const part = add('poly', c, [Math.max(...xs) - Math.min(...xs), h, Math.max(...zs) - Math.min(...zs)], mat, { ...o, solid: o.solid ?? true }, polys);
      part.pts = P; return part;
    },
    // a thin slab on wall i of a k.poly block (x = offset from the middle of that wall, y = height above its bottom)
    onEdge(of, i, { x = 0, y = 0, w, h }, mat, o = {}) {
      if (!of || of.prim !== 'poly') { err('onEdge: needs a k.poly block'); return null; }
      const A = of.pts[i % of.pts.length], B = of.pts[(i + 1) % of.pts.length], len = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], n = [-u[1], u[0]], t = o.proud ?? 0.04;
      const m = [(A[0] + B[0]) / 2 + u[0] * x + n[0] * t / 2, (A[1] + B[1]) / 2 + u[1] * x + n[1] * t / 2];
      return k.box([m[0], of.at[1] + y, m[1]], [w, h, t], mat, { lod: 1, ...o, solid: false, rotY: (Math.atan2(-u[1], u[0]) * 180) / Math.PI, skip: ['-z'], faces: (o.flat ?? k.lod >= 1) ? ['+z'] : null });
    },
    // a grid of windows on wall i of a k.poly block (same options as k.windows)
    edgeWindows(of, i, { cols, rows = 1, w = 1.2, h = 1.5, y0 = 1.0, dy = 3.2, margin = 0.8, mat = 'glass', frame = 'trim', lod = 1 } = {}) {
      const A = of.pts[i % of.pts.length], B = of.pts[(i + 1) % of.pts.length], W = Math.hypot(B[0] - A[0], B[1] - A[1]), pitch = (W - 2 * margin) / cols;
      if (pitch < w + 0.2) err(`edgeWindows: ${cols} × ${w} m do not fit on ${R(W)} m`);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = -W / 2 + margin + (c + 0.5) * pitch, y = y0 + r * dy;
        if (frame && k.lod === 0) k.onEdge(of, i, { x, y: y - 0.1, w: w + 0.2, h: h + 0.2 }, frame, { proud: 0.03, lod: 0 });
        k.onEdge(of, i, { x, y, w, h }, mat, { proud: 0.06, lod });
      }
    },

    // ---- things ON a face of an (unrotated) box: x = offset along the face (right = +, seen from outside), y = height above the box bottom ----
    // a thin slab standing `proud` metres off the wall — never a flat decal, so nothing can z-fight
    panel(of, face, { x = 0, y = 0, w, h }, mat, o = {}) {
      if (!of || of.prim !== 'box' || of.rotY) { err('panel: needs an unrotated box'); return null; }
      const t = o.proud ?? 0.04, [cx, by, cz] = of.at, [bw, , bd] = of.size;
      const m = { '+z': [cx + x, cz + bd / 2 + t / 2, [w, h, t]], '-z': [cx - x, cz - bd / 2 - t / 2, [w, h, t]], '+x': [cx + bw / 2 + t / 2, cz - x, [t, h, w]], '-x': [cx - bw / 2 - t / 2, cz + x, [t, h, w]] }[face];
      if (!m) { err(`panel: bad face ${face}`); return null; }
      const at = face[1] === 'z' ? [m[0], by + y, m[1]] : [m[0], by + y, m[1]];
      const back = face[0] === '+' ? '-' + face[1] : '+' + face[1];
      const p = k.box(at, m[2], mat, { lod: 1, ...o, solid: false, skip: [back, ...(o.skip || [])], faces: o.flat ? [face] : null });
      p.on = { of, face }; return p;
    },
    // a thin slab of any CONVEX outline on a wall face: pts = [[x, y], …] counter-clockwise seen from outside
    // (x = offset along the face, y = height above the box bottom). Arches, round windows, pediments, shields.
    shape(of, face, pts, mat, o = {}) {
      if (!of || of.prim !== 'box' || of.rotY) { err('shape: needs an unrotated box'); return null; }
      const t = o.proud ?? 0.04, [cx, by, cz] = of.at, [bw, , bd] = of.size;
      const W = { '+z': (u, v, e) => [cx + u, by + v, cz + bd / 2 + e], '-z': (u, v, e) => [cx - u, by + v, cz - bd / 2 - e], '+x': (u, v, e) => [cx + bw / 2 + e, by + v, cz - u], '-x': (u, v, e) => [cx - bw / 2 - e, by + v, cz + u] }[face];
      if (!W) { err(`shape: bad face ${face}`); return null; }
      const us = pts.map((q) => q[0]), vs = pts.map((q) => q[1]), front = pts.map(([u, v]) => W(u, v, t)), wall = pts.map(([u, v]) => W(u, v, 0));
      const polys = [front];
      if (!(o.flat ?? k.lod >= 1)) for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; polys.push([wall[i], wall[j], front[j], front[i]]); }
      const c = W((Math.min(...us) + Math.max(...us)) / 2, Math.min(...vs), t / 2), size = [Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs), t];
      const part = add('shape', c, face[1] === 'z' ? size : [size[2], size[1], size[0]], mat, { lod: 1, ...o, solid: false }, polys.map((poly) => poly.map(([x, y, z]) => [x - c[0], y, z - c[2]])));
      part.on = { of, face }; return part;
    },
    // a window / door / opening with a round head: w wide, h high in all (the top w/2 is the half circle)
    arch(of, face, { x = 0, y = 0, w, h, seg = 6 }, mat, o = {}) {
      const r = w / 2, cy = y + Math.max(h - r, 0), pts = [[x - r, y], [x + r, y]];
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI; pts.push([x + r * Math.cos(a), cy + r * Math.sin(a)]); }
      return k.shape(of, face, pts, mat, o);
    },
    // a round window or medallion
    disc(of, face, { x = 0, y = 0, r, seg = 10 }, mat, o = {}) {
      return k.shape(of, face, Array.from({ length: seg }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), mat, o);
    },
    // a grid of windows on a face. frame slot = null for none. At LOD 1 only the glass fronts are kept.
    windows(of, face, { cols, rows = 1, w = 1.2, h = 1.5, y0 = 1.0, dy = 3.2, margin = 0.8, mat = 'glass', frame = 'trim', skip = null, lod = 1 } = {}) {
      const W = face[1] === 'z' ? of.size[0] : of.size[2], pitch = (W - 2 * margin) / cols, out = [];
      if (pitch < w + 0.2) err(`windows: ${cols} × ${w} m do not fit on ${R(W)} m`);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (skip && skip(c, r)) continue;
        const x = -W / 2 + margin + (c + 0.5) * pitch, y = y0 + r * dy;
        if (frame && k.lod === 0) k.panel(of, face, { x, y: y - 0.1, w: w + 0.2, h: h + 0.2 }, frame, { proud: 0.03, lod: 0 });
        out.push(k.panel(of, face, { x, y, w, h }, mat, { proud: 0.06, lod, flat: k.lod >= 1 }));
      }
      return out;
    },
    // x of window column c (0-based) for the same { cols, margin } as k.windows — to line a door or a bay up with a column
    colX(of, face, { cols, margin = 0.8 }, c) { const W = face[1] === 'z' ? of.size[0] : of.size[2]; return -W / 2 + margin + (c + 0.5) * ((W - 2 * margin) / cols); },
    // a flight of steps: size = [width, total rise, total run]; it climbs toward `high` ('-z' = up to a door on a +Z front).
    // Real steps at LOD 0, one ramp at LOD 1. at = centre of the flight, y = the ground it starts on.
    steps(at, size, mat, o = {}) {
      const high = o.high || '-z', n = Math.max(1, o.risers || Math.round(size[1] / 0.17)), alongZ = high[1] === 'z', sgn = high[0] === '-' ? -1 : 1;
      if (k.lod >= 1) return k.wedge(at, size, mat, { lod: o.lod ?? 1, high });
      const run = (alongZ ? size[2] : size[0]) / n, out = [];
      for (let i = 0; i < n; i++) {
        const off = sgn * (-(n / 2) + i + 0.5) * run;
        out.push(k.box(alongZ ? [at[0], at[1], at[2] + off] : [at[0] + off, at[1], at[2]], alongZ ? [size[0], (size[1] * (i + 1)) / n, run] : [run, (size[1] * (i + 1)) / n, size[2]], mat, { lod: o.lod ?? 1, solid: false }));
      }
      return out;
    },
    // a door + the anchor where a person stands in front of it
    door(of, face, { x = 0, w = 1.1, h = 2.3, mat = 'door', frame = 'trim', anchor = 'entrance' } = {}) {
      if (w < 0.9 || h < 2.1) err(`door: ${w} × ${h} m is too small for a figure (min 0.9 × 2.1)`);
      if (frame && k.lod === 0) k.panel(of, face, { x, y: 0, w: w + 0.24, h: h + 0.12 }, frame, { proud: 0.03, lod: 0, skip: ['-y'] });
      const p = k.panel(of, face, { x, y: 0, w, h }, mat, { proud: 0.06, lod: 1, flat: k.lod >= 1, skip: ['-y'] });
      if (p) p.kind = 'door';
      if (p && anchor) {
        const n = { '+z': [0, 0, 1], '-z': [0, 0, -1], '+x': [1, 0, 0], '-x': [-1, 0, 0] }[face];
        k.anchor(anchor, [p.at[0] + n[0] * 0.9, of.at[1], p.at[2] + n[2] * 0.9], { '+z': 0, '+x': 90, '-z': 180, '-x': 270 }[face], { door: [w, h] });
      }
      return p;
    },
    // a sign board; the engine prints the tenant's name on it (the model never draws letters)
    sign(of, face, { x = 0, y, w, h = 0.7, mat = 'sign', slot = 'name' } = {}) {
      const p = k.panel(of, face, { x, y, w, h }, mat, { proud: 0.08, lod: 1 });
      if (p) { p.kind = 'sign'; signs.push({ slot, face, center: [p.at[0], R(p.at[1] + h / 2), p.at[2]].map(R), size: [w, h], proud: 0.08 }); }
      return p;
    },
    // another model inside this one (a car in a car park, a tree in a park): at = where its origin goes, rotY in degrees.
    // It gets its own seed from the place it stands on, so ten placed cars are ten different cars.
    place(id, at, params = {}, rotY = 0) {
      const mod = library?.[id];
      if (!mod) { err(`place: model "${id}" is not in the library`); return null; }
      if (depth >= 2) { err('place: nested too deep'); return null; }
      const sub = createKit({ lod, seed: params.seed ?? hash32(`${seed}:${id}:${at.map(R)}`), library, depth: depth + 1 });
      if (at[1] <= groundY + 0.001) sub.ground(0.001);
      mod.build(sub, { ...(mod.meta.defaults || {}), ...params });
      const r = sub.result(), t = (rotY * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
      const tf = ([x, y, z]) => [at[0] + x * cs + z * sn, at[1] + y, at[2] - x * sn + z * cs];
      const tn = (v) => (v ? [v[0] * cs + v[2] * sn, v[1], -v[0] * sn + v[2] * cs] : null);
      for (const q of r.parts) { q.tris = q.tris.map(tf); q.nrm = q.nrm.map(tn); q.at = tf(q.at).map(R); q.rotY = (q.rotY + rotY) % 360; q.placed = id; q.node = node; parts.push(q); }   // a placed model is static: its own joints are dropped
      for (const e of r.errors) err(`${id}: ${e}`);
      return r;
    },
    // a named point: entrance, back_door, loading, roof, parking … facing in degrees (0 = +Z, 90 = +X)
    anchor(name, pos, facing = 0, extra = {}) { anchors.push({ name, pos: pos.map(R), facing, ...extra, ...(node ? { node } : {}) }); },

    // ---- items (v2): moving parts, hand holds, named points (docs/item-models.md) ----
    // a moving part: every part drawn inside fn() moves with it. kind 'hinge' (turns about axis through pivot, min/max/rest
    // in degrees), 'slide' (moves along axis, metres) or 'spin' (turns without end: wheels, rotors). Joints nest: a joint
    // opened inside another one's fn() rides on it. Call it at EVERY LOD (the gate compares the joints of the three levels).
    joint(name, { pivot = [0, 0, 0], axis = [1, 0, 0], kind = 'hinge', min = 0, max = 0, rest = 0, empty = false } = {}, fn = null) {
      const l = Math.hypot(...axis);
      if (!['hinge', 'slide', 'spin', 'scroll'].includes(kind)) err(`joint ${name}: kind must be hinge, slide, spin or scroll`);
      if (!(l > 0)) err(`joint ${name}: axis is zero`);
      if (joints.some((j) => j.name === name)) err(`joint ${name}: defined twice`);
      if (kind !== 'spin' && kind !== 'scroll' && !(max > min)) err(`joint ${name}: max must be > min`);
      joints.push({ name, kind, pivot: pivot.map(R), axis: axis.map((v) => R(v / (l || 1))), min, max, rest, parent: node, ...(empty ? { empty: true } : {}) });   // empty: a joint the catalog asks for that this variant does not move
      if (fn) { const was = node; node = name; try { fn(); } finally { node = was; } }
      return name;
    },
    // where a hand closes on the item: pos on the handle's centre line; axis = the handle's direction from the little-finger
    // side to the thumb side; palm = from the handle toward the palm. grip_r is the item's ORIGIN for held items.
    grip(name, pos, axis, palm, extra = {}) {
      const n = (v) => { const l = Math.hypot(...v) || 1; return v.map((t) => R(t / l)); };
      anchors.push({ name, kind: 'grip', pos: pos.map(R), axis: n(axis), palm: n(palm), node, ...extra });
    },
    // a named point with a direction: muzzle, eject, tip, strike, spout, seat, light, flame, screen … (extra: size, up, kind)
    point(name, pos, dir = [0, 0, 1], extra = {}) {
      const l = Math.hypot(...dir) || 1;
      anchors.push({ name, kind: extra.kind || 'point', pos: pos.map(R), dir: dir.map((t) => R(t / l)), node, ...extra });
    },

    // ---- v2.1 (2026-12-10, bridges — docs/bridges.md): lofts along a path, cables, railings, walk surfaces, colliders ----
    // a convex SECTION swept along a PATH of stations [[x, y, z], …]: a deck that follows a vertical curve, a girder, an arch
    // rib, a truss chord. section = [[u, v], …] (u = to the right of the direction of travel, v = up) or a function
    // (i, station) → that list (same vertex count at every station: a haunched girder, a tapering rib).
    // o.frame: 'normal' (default: the section stands square to the path) | 'vertical' (the section stays in a vertical plane
    // — a deck slab's depth measured plumb, a sloping chord); o.smooth: round shading (cables, rails); o.caps: false = open ends.
    loft(path, section, mat, o = {}) {
      if (!(path?.length >= 2)) { err('loft: a path needs at least 2 stations'); return null; }
      const nz = (v) => { const l = Math.hypot(...v); return l > 1e-9 ? v.map((t) => t / l) : null; };
      const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const secAt = (i) => {
        let S = (typeof section === 'function' ? section(i, path[i]) : section).map((q) => [q[0], q[1]]), a2 = 0;
        for (let j = 0; j < S.length; j++) { const l = (j + 1) % S.length; a2 += S[j][0] * S[l][1] - S[l][0] * S[j][1]; }
        return a2 < 0 ? S.reverse() : S;
      };
      const rings = [], norms = [];
      let m = -1, sPrev = null;
      for (let i = 0; i < path.length; i++) {
        const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
        const t = nz([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
        if (!t) { err(`loft: stations ${i - 1}–${i + 1} are the same point`); return null; }
        const s = nz(cr(t, [0, 1, 0])) || sPrev || nz(o.side || [0, 0, 1]); sPrev = s;
        const n = o.frame === 'vertical' ? [0, 1, 0] : cr(s, t);
        const S = secAt(i);
        if (m < 0) m = S.length; else if (S.length !== m) { err('loft: the section must keep its vertex count along the path'); return null; }
        const cu = S.reduce((q, v) => q + v[0], 0) / m, cv = S.reduce((q, v) => q + v[1], 0) / m, P = path[i];
        rings.push(S.map(([u, v]) => [P[0] + s[0] * u + n[0] * v, P[1] + s[1] * u + n[1] * v, P[2] + s[2] * u + n[2] * v]));
        norms.push(S.map(([u, v]) => nz([s[0] * (u - cu) + n[0] * (v - cv), s[1] * (u - cu) + n[1] * (v - cv), s[2] * (u - cu) + n[2] * (v - cv)]) || [0, 1, 0]));
      }
      const all = rings.flat(), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]), zs = all.map((q) => q[2]);
      const c = [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...ys), (Math.min(...zs) + Math.max(...zs)) / 2];
      const L = (q) => [q[0] - c[0], q[1], q[2] - c[2]], polys = [];
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) {
        const j2 = (j + 1) % m, quad = [L(rings[i][j]), L(rings[i + 1][j]), L(rings[i + 1][j2]), L(rings[i][j2])];
        if (o.smooth) quad.n = [norms[i][j], norms[i + 1][j], norms[i + 1][j2], norms[i][j2]];
        polys.push(quad);
      }
      if (o.caps !== false) { polys.push(rings[0].map(L)); polys.push(rings[rings.length - 1].map(L).reverse()); }
      const size = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), Math.max(...zs) - Math.min(...zs)].map((v) => Math.max(v, 0.02));
      const part = add('loft', c, size, mat, { lod: 1, ...o, solid: false, rotY: 0 }, polys);
      part.path = path.map((q) => q.map(R)); part.ends = [part.path[0], part.path[part.path.length - 1]];
      return part;
    },
    // a hanging cable from a to b, sagging `sag` metres below the chord at mid-span (a parabola): main cables, stays, wires
    cable(a, b, { sag = 0, r = 0.05, n = 12, seg = 6, mat = 'metal_dark', ...o } = {}) {
      const path = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
      const sec = Array.from({ length: seg }, (_, i) => { const q = (i / seg) * Math.PI * 2; return [r * Math.cos(q), r * Math.sin(q)]; });
      return k.loft(path, sec, mat, { smooth: true, ...o });
    },
    // a railing along a walk edge: path = the walking surface along the railing line [[x, y, z], …]; posts every o.post m,
    // a round top rail o.h above the path, the infill by o.style: 'bars' | 'mesh' | 'lattice' | 'posts' (top + mid rail only)
    // | 'parapet' (a solid wall with a coping). Every 3rd post stays at LOD1; the infill is LOD0 only. Colliders every ~10 m.
    railing(path, { h = 1.1, post = 2, style = 'bars', mat = 'metal_dark', panel = null, bar = 0.15, name = 'rail', lod = 1, collider = true } = {}) {
      if (!(path?.length >= 2)) { err('railing: a path needs at least 2 points'); return null; }
      const cum = [0];
      for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2]));
      const len = cum[cum.length - 1];
      if (!(len > 0.3)) { err('railing: shorter than 0.3 m'); return null; }
      const at = (d) => {
        let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
        const t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), a = path[i - 1], b = path[i];
        return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], yaw: (Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180) / Math.PI };
      };
      const up = (q, dy) => [q[0], q[1] + dy, q[2]];
      if (style === 'parapet') {
        k.loft(path, [[-0.15, 0], [0.15, 0], [0.15, h - 0.08], [-0.15, h - 0.08]], panel || 'concrete', { frame: 'vertical', lod: Math.max(lod, 1), name: name + '.wall' });
        const top = k.loft(path, [[-0.21, h - 0.08], [0.21, h - 0.08], [0.21, h], [-0.21, h]], 'trim', { frame: 'vertical', lod, name: name + '.top' });
        if (top) { top.railH = h; top.railBase = path.map((q) => q.map(R)); }
      } else {
        const nP = Math.max(1, Math.round(len / post)), P = Array.from({ length: nP + 1 }, (_, i) => at((len * i) / nP));
        P.forEach((q, i) => k.box(q.p, [0.07, h - 0.02, 0.07], mat, { lod: i % (len > 120 ? 8 : 5) === 0 || i === nP ? lod : 0, rotY: q.yaw, skip: k.lod ? ['-y', '+y'] : ['-y'], name: name + '.post' }));
        const r = 0.035, ns = k.lod ? 4 : 6, round = Array.from({ length: ns }, (_, i) => { const t = (i / ns) * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t)]; });
        const top = k.loft(path.map((q) => up(q, h - r)), round, mat, { smooth: true, lod, name: name + '.top' });
        if (top) { top.railH = h; top.railBase = path.map((q) => q.map(R)); }
        k.loft(path.map((q) => up(q, style === 'posts' ? h * 0.5 : 0.12)), [[-0.025, -0.025], [0.025, -0.025], [0.025, 0.025], [-0.025, 0.025]], mat, { lod: style === 'posts' ? lod : 0, name: name + '.low' });
        // 'mesh': a see-through screen of thin horizontal wires the whole length (a solid panel read as a wall up close)
        if (k.lod === 0 && style === 'mesh') for (let j = 1; j <= 6; j++) k.loft(path.map((q) => up(q, 0.12 + ((h - 0.2) * j) / 7)), [[-0.009, -0.009], [0.009, -0.009], [0.009, 0.009], [-0.009, 0.009]], panel || mat, { lod: 0, name: name + '.mesh' });
        if (k.lod === 0) for (let i = 0; i < nP; i++) {
          const A = P[i], B = P[i + 1], seg = Math.hypot(B.p[0] - A.p[0], B.p[2] - A.p[2]);
          if (style === 'bars') {
            const nb = Math.max(1, Math.round(seg / bar));
            for (let j = 1; j < nb; j++) { const q = at(((i + j / nb) * len) / nP); k.box(up(q.p, 0.145), [0.022, h - 0.2, 0.022], mat, { lod: 0, rotY: q.yaw, faces: ['+z', '-z'], name: name + '.bar' }); }
          } else if (style === 'lattice') {
            k.limb(up(A.p, 0.12), up(B.p, h - r), 0.018, mat, { seg: 4, caps: false, lod: 0, name: name + '.bar' });
            k.limb(up(B.p, 0.12), up(A.p, h - r), 0.018, mat, { seg: 4, caps: false, lod: 0, name: name + '.bar' });
          }
        }
      }
      if (collider) for (let d0 = 0; d0 < len - 0.01; d0 += 10) {
        const d1 = Math.min(len, d0 + 10), A = at(d0), B = at(d1), yv = [A.p[1], B.p[1]];
        for (let i = 0; i < path.length; i++) if (cum[i] > d0 && cum[i] < d1) yv.push(path[i][1]);
        const y0 = Math.min(...yv), y1 = Math.max(...yv) + h;
        k.collider([(A.p[0] + B.p[0]) / 2, (y0 + y1) / 2, (A.p[2] + B.p[2]) / 2], [Math.hypot(B.p[0] - A.p[0], B.p[2] - A.p[2]), y1 - y0, 0.3], (Math.atan2(-(B.p[2] - A.p[2]), B.p[0] - A.p[0]) * 180) / Math.PI, 'railing');
      }
      return { len };
    },
    // a surface a figure stands on (a deck lane, a pavement, a stair flight, a landing): a convex polygon [[x, y, z], …],
    // its height taken plane-wise between the corners. extra: { stair: risers } on a flight. Same at every LOD.
    walk(name, pts, extra = {}) { walks.push({ name, pts: pts.map((q) => q.map(R)), ...extra, ...(node ? { node } : {}) }); },
    // a collider the automatic ones miss (rotated: a railing run, a tower leg): center, size [along X, h, along Z], rotY degrees
    collider(center, size, rotY = 0, kind = 'solid') { extraColliders.push({ center: center.map(R), size: size.map(R), ...(rotY ? { rotY: R(rotY) } : {}), kind }); },

    // ---- result ----
    result() {
      if (depth === 0 && damage && damage.level > 0) applyBuildingDamage(k, parts, signs, damage, group);
      const tris = parts.reduce((n, p) => n + p.tris.length / 3, 0);
      const bb = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (const p of parts) for (const v of p.tris) for (let i = 0; i < 3; i++) { if (v[i] < bb.min[i]) bb.min[i] = v[i]; if (v[i] > bb.max[i]) bb.max[i] = v[i]; }
      const colliders = parts.filter((p) => (p.prim === 'box' || (p.prim === 'poly' && p.solid === true)) && p.lod === 2 && p.solid !== false && !p.on && p.size[1] >= 0.4 && p.rotY % 90 === 0)
        .map((p) => ({ center: [p.at[0], R(p.at[1] + p.size[1] / 2), p.at[2]], size: p.rotY % 180 ? [p.size[2], p.size[1], p.size[0]] : p.size, kind: 'solid' }));
      return { lod, seed, parts, anchors, signs, colliders: [...colliders, ...extraColliders], tris, bbox: bb, errors, notes, joints, walks };
    },
  };
  return k;
}

// positions per palette slot: { slot: Float32Array [x,y,z, x,y,z, …] } — flat-shaded, non-indexed
export function meshBySlot(result) {
  const by = {};
  for (const p of result.parts) (by[p.mat] ||= []).push(p.tris);
  return Object.fromEntries(Object.entries(by).map(([slot, lists]) => [slot, new Float32Array(lists.flat(2))]));
}

// the same with normals: { slot: { pos, nrm } } — flat per triangle, except the smooth round parts (limb, ball)
export function meshBySlotN(result, node) { // node: only the parts of that joint (null = the fixed body); undefined = all
  const by = {};
  for (const p of result.parts) {
    if (node !== undefined && (p.node ?? null) !== node) continue;
    const b = (by[p.mat] ||= { pos: [], nrm: [] });
    for (let i = 0; i < p.tris.length; i += 3) {
      const [a, c, d] = [p.tris[i], p.tris[i + 1], p.tris[i + 2]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...f) || 1; f = f.map((t) => t / l);
      for (let j = 0; j < 3; j++) { b.pos.push(...p.tris[i + j]); b.nrm.push(...(p.nrm[i + j] || f)); }
    }
  }
  return Object.fromEntries(Object.entries(by).map(([slot, b]) => [slot, { pos: new Float32Array(b.pos), nrm: new Float32Array(b.nrm) }]));
}

// palette slot → colour for one building: the city theme overrides the base slots; a slot given as a list is one pick per seed
export function resolvePalette(palette, city, seed = 1) {
  const out = {}, theme = palette.themes?.[city] || {};
  for (const [slot, base] of Object.entries(palette.slots)) {
    const v = theme[slot] ?? base;
    out[slot] = Array.isArray(v) ? v[hash32(`${slot.startsWith('wall_') ? 'wall' : slot}:${seed}`) % v.length] : v;
  }
  return out;
}

// run a model module for one sample at one LOD
export function buildModel(mod, params = {}, lod = 0, library = null) {
  let p = { ...(mod.meta.defaults || {}), ...params };
  if (mod.meta.fit) p = mod.meta.fit(p);   // a model may normalise impossible combinations (e.g. a bridge kind that needs a minimum length)
  const k = createKit({ lod, seed: p.seed ?? 1, library, damage: p.damage || null, group: mod.meta?.group || 'building' });
  mod.build(k, p);
  return k.result();
}

// ---------- D2: Universal City Kit Building Damage Pass (docs/world-disaster.md) ----------
function applyBuildingDamage(k, parts, signs, damage, group) {
  const level = Math.min(3, Math.max(0, Number(damage.level) || 0));
  if (!level) return;
  const dSeed = damage.seed ?? k.seed ?? 1;
  const h01 = (p, salt) => hash32(`${dSeed}:${salt}:${p.mat}:${p.at.join(',')}:${p.size.join(',')}`) / 4294967296;
  const baseTris = parts.reduce((n, p) => n + p.tris.length / 3, 0);
  const budgetMax = (BUDGETS[group] || BUDGETS.building)[k.lod] ?? 2500;
  let addedTris = 0;
  const canAdd = (n) => baseTris + addedTris + n <= budgetMax - 12;

  const DEAD_GREENS = new Set(['flowers', 'shrubs', 'terrace grass', 'planter']);
  const GLASS_MATS = new Set(['glass_shop', 'glass', 'glass_dark']);

  const faceCoords = (p) => {
    const { of, face } = p.on;
    const [cx, by, cz] = of.at, [bw, , bd] = of.size;
    const ux = face === '+z' ? p.at[0] - cx : face === '-z' ? cx - p.at[0] : face === '+x' ? cz - p.at[2] : p.at[2] - cz;
    const uy = p.at[1] - by;
    const gw = face[1] === 'z' ? p.size[0] : p.size[2];
    const gh = p.size[1];
    const fw = face[1] === 'z' ? bw : bd;
    const proud = face[1] === 'z' ? p.size[2] : p.size[0];
    return { of, face, ux, uy, gw, gh, fw, proud };
  };

  // Track surface offsets of all parts (panels AND protruding boxes) per (of, face) so overlays never Z-fight (< 8 mm)
  const faceRegs = new Map();
  const regKey = (of, face) => {
    const i = parts.indexOf(of);
    return `${i >= 0 ? i : of.at.join(',')}:${face}`;
  };
  const registerRec = (of, face, x0, x1, y0, y1, proud, tag = 'part', part = null) => {
    const key = regKey(of, face);
    let list = faceRegs.get(key);
    if (!list) faceRegs.set(key, list = []);
    list.push({ x0, x1, y0, y1, proud, tag, part });
  };
  const boxes = parts.filter((b) => b.prim === 'box' && !b.rotY && !b.rotX && !b.rotZ && !b.on);
  const facePlaneCoord = (of, face) => {
    const [cx, , cz] = of.at, [bw, , bd] = of.size;
    return face === '+z' ? cz + bd / 2 : face === '-z' ? cz - bd / 2 : face === '+x' ? cx + bw / 2 : cx - bw / 2;
  };
  for (const p of parts) {
    if (p.on) {
      const fc = faceCoords(p);
      registerRec(fc.of, fc.face, fc.ux - fc.gw / 2, fc.ux + fc.gw / 2, fc.uy, fc.uy + fc.gh, fc.proud, GLASS_MATS.has(p.mat) ? 'glass' : 'trim', p);
    } else if (p.prim === 'box' && !p.rotY && !p.rotX && !p.rotZ) {
      for (const of of boxes) {
        if (of === p) continue;
        const [cx, by, cz] = of.at, [bw, bh, bd] = of.size;
        const [px, py, pz] = p.at, [pw, ph, pd] = p.size;
        if (py + ph <= by + 0.01 || py >= by + bh - 0.01) continue;
        const y0 = py - by, y1 = y0 + ph;
        for (const face of ['+z', '-z', '+x', '-x']) {
          const wallCoord = facePlaneCoord(of, face);
          const pOuter = face === '+z' ? pz + pd / 2 : face === '-z' ? -(pz - pd / 2) : face === '+x' ? px + pw / 2 : -(px - pw / 2);
          const pr = pOuter - (face[0] === '+' ? wallCoord : -wallCoord);
          if (pr <= 0.005 || pr > 0.65) continue;
          const [uMin, uMax, fHalf] = face[1] === 'z'
            ? [px - pw / 2 - cx, px + pw / 2 - cx, bw / 2]
            : [pz - pd / 2 - cz, pz + pd / 2 - cz, bd / 2];
          if (uMax < -fHalf || uMin > fHalf) continue;
          const [x0, x1] = face === '+z' || face === '-x' ? [uMin, uMax] : [-uMax, -uMin];
          registerRec(of, face, x0, x1, y0, y1, pr, 'box');
        }
      }
    }
  }
  const clearProud = (of, face, x0, x1, y0, y1, minProud, ignoreGlass = true) => {
    let best = minProud;
    const list = faceRegs.get(regKey(of, face)) || [];
    for (const r of list) {
      if (ignoreGlass && r.tag === 'glass' && r.proud <= minProud - 0.010) continue;
      if (Math.min(x1, r.x1) - Math.max(x0, r.x0) <= 0.01) continue;
      if (Math.min(y1, r.y1) - Math.max(y0, r.y0) <= 0.01) continue;
      if (r.proud + 0.014 > best) best = r.proud + 0.014;
    }
    // Also guard against same-plane boxes elsewhere in `parts`
    const wallCoord = facePlaneCoord(of, face);
    const [cx, by, cz] = of.at;
    for (const b of boxes) {
      if (b === of) continue;
      const [bx, by2, bz] = b.at, [bw2, bh2, bd2] = b.size;
      if (by2 + bh2 <= by + y0 + 0.01 || by2 >= by + y1 - 0.01) continue;
      const bOuter = face === '+z' ? bz + bd2 / 2 : face === '-z' ? -(bz - bd2 / 2) : face === '+x' ? bx + bw2 / 2 : -(bx - bw2 / 2);
      const pr = bOuter - (face[0] === '+' ? wallCoord : -wallCoord);
      if (pr <= 0.005 || pr > 0.65) continue;
      const [u0, u1] = face[1] === 'z'
        ? [bx - bw2 / 2 - cx, bx + bw2 / 2 - cx]
        : [bz - bd2 / 2 - cz, bz + bd2 / 2 - cz];
      const [bu0, bu1] = face === '+z' || face === '-x' ? [u0, u1] : [-u1, -u0];
      if (Math.min(x1, bu1) - Math.max(x0, bu0) <= 0.01) continue;
      if (pr + 0.014 > best) best = pr + 0.014;
    }
    return R(best);
  };
  const hasOverlapTag = (of, face, x0, x1, y0, y1, tag) => {
    const list = faceRegs.get(regKey(of, face)) || [];
    return list.some((r) => r.tag === tag && Math.min(x1, r.x1) - Math.max(x0, r.x0) > 0.04 && Math.min(y1, r.y1) - Math.max(y0, r.y0) > 0.04);
  };
  const addOverlayShape = (of, face, pts, mat, proud, lod = 1, tag = 'dmg') => {
    const us = pts.map((q) => q[0]), vs = pts.map((q) => q[1]);
    const x0 = Math.min(...us), x1 = Math.max(...us), y0 = Math.min(...vs), y1 = Math.max(...vs);
    if (x1 - x0 < 0.03 || y1 - y0 < 0.03) return null;
    const pActual = Math.max(0.022, clearProud(of, face, x0, x1, y0, y1, proud, true));
    // Below y = 2.4 m, footprint tolerance is 0.20 m: never stick out > 0.185 m from a wall
    if (of.at[1] + y0 < 2.4 && pActual > 0.185) return null;
    const s = k.shape(of, face, pts, mat, { proud: pActual, lod, flat: true });
    registerRec(of, face, x0, x1, y0, y1, pActual, tag);
    return s;
  };

  // Safe part tilt: preserves floor clearance (y >= 2.45 if projecting outside footprint, y >= 0.03 inside)
  const tiltPart = (p, pivot, rxDeg, rzDeg, minSafeY = 2.45) => {
    const rx = (rxDeg * Math.PI) / 180, cx = Math.cos(rx), sx = Math.sin(rx);
    const rz = (rzDeg * Math.PI) / 180, cz = Math.cos(rz), sz = Math.sin(rz);
    const xform = (v, trans) => {
      let x = trans ? v[0] - pivot[0] : v[0], y = trans ? v[1] - pivot[1] : v[1], z = trans ? v[2] - pivot[2] : v[2];
      if (rx) { const y1 = y * cx - z * sx, z1 = y * sx + z * cx; y = y1; z = z1; }
      if (rz) { const x1 = x * cz - y * sz, y1 = x * sz + y * cz; x = x1; y = y1; }
      return trans ? [R(x + pivot[0]), R(y + pivot[1]), R(z + pivot[2])] : [x, y, z];
    };
    const nextTris = p.tris.map((v) => xform(v, true));
    let minY = Infinity;
    for (const v of nextTris) if (v[1] < minY) minY = v[1];
    if (minY < minSafeY) return false;
    p.tris = nextTris;
    p.nrm = p.nrm.map((n) => (n ? xform(n, false) : null));
    return true;
  };

  // Add jagged glass shards + optional barricade / roller shutter to a broken window cell
  const dressBrokenPane = (of, face, ux, uy, gw, gh, fw, baseProud, seedSalt, groundFloor, allowShutter) => {
    const paneKey = `${seedSalt}:${ux.toFixed(1)}:${uy.toFixed(1)}`;
    const rChoice = (s) => hash32(`${dSeed}:${paneKey}:${s}`) / 4294967296;
    if (fcSafeCheck(of, face, ux, uy, gw, gh) === false) return;

    // 1. Half-open / pried roller shutter on ground-floor shopfronts (Level 1+)
    if (allowShutter && groundFloor && gh >= 1.5 && gw >= 1.3 && rChoice('shutter') < (level === 1 ? 0.30 : 0.38) && canAdd(10)) {
      const pullFrac = 0.34 + rChoice('shf') * 0.34;
      const shH = Math.max(0.55, gh * pullFrac);
      const yTop = uy + gh;
      const skew = (rChoice('shs') - 0.5) * 0.14;
      const sx0 = Math.max(-fw / 2 + 0.06, ux - gw / 2 - 0.03);
      const sx1 = Math.min(fw / 2 - 0.06, ux + gw / 2 + 0.03);
      addOverlayShape(of, face, [[sx0, yTop - shH - skew], [sx1, yTop - shH + skew], [sx1, yTop], [sx0, yTop]], 'metal_dark', baseProud + 0.026, 1, 'shutter');
      addedTris += 2;
      if (k.lod === 0 && shH >= 0.7 && canAdd(6)) {
        const slats = Math.min(3, Math.floor(shH / 0.28));
        for (let si = 0; si < slats; si++) {
          const sy = yTop - 0.22 - si * 0.26;
          addOverlayShape(of, face, [[sx0 + 0.04, sy - skew * 0.5], [sx1 - 0.04, sy + skew * 0.5], [sx1 - 0.04, sy + 0.04 + skew * 0.5], [sx0 + 0.04, sy + 0.04 - skew * 0.5]], 'metal', baseProud + 0.044, 0, 'shutter_rib');
          addedTris += 2;
        }
      }
      // Visible jagged bottom glass shards below the half-open shutter
      if (k.lod === 0 && canAdd(2)) {
        const sw = Math.min(0.65, gw * 0.32), sh = Math.min(0.65, (gh - shH) * 0.55);
        if (sh >= 0.18) {
          addOverlayShape(of, face, [[sx0 + 0.04, uy], [sx0 + 0.04 + sw, uy], [sx0 + 0.04, uy + sh]], 'glass_clear', baseProud + 0.016, 0, 'shard');
          addedTris += 1;
        }
      }
      return;
    }

    // 2. Jagged glass shards along corners / sill (LOD0)
    if (k.lod === 0 && gw >= 0.85 && gh >= 0.9 && canAdd(4)) {
      const sw = Math.min(0.75, gw * 0.36), sh = Math.min(0.85, gh * 0.42);
      const shardMat = rChoice('shm') < 0.65 ? 'glass_clear' : 'glass_shop';
      addOverlayShape(of, face, [[ux - gw / 2, uy + gh], [ux - gw / 2, uy + gh - sh], [ux - gw / 2 + sw * 0.65, uy + gh - sh * 0.28], [ux - gw / 2 + sw, uy + gh]], shardMat, baseProud + 0.016, 0, 'shard');
      addOverlayShape(of, face, [[ux + gw / 2, uy], [ux + gw / 2 - sw, uy], [ux + gw / 2 - sw * 0.52, uy + sh * 0.38], [ux + gw / 2, uy + sh]], shardMat, baseProud + 0.016, 0, 'shard');
      addedTris += 4;
    }

    // 3. Varied barricades on ground-floor openings (planks | plywood | partial)
    const barProb = level === 1 ? 0.44 : 0.62;
    if (groundFloor && k.lod <= 1 && gw >= 0.85 && gh >= 1.0 && rChoice('bar') < barProb && canAdd(8)) {
      const pw = Math.min(gw + 0.04, fw - Math.abs(ux) * 0.15 - 0.08);
      if (pw <= 0.35) return;
      const x0 = Math.max(-fw / 2 + 0.06, ux - pw / 2), x1 = Math.min(fw / 2 - 0.06, ux + pw / 2);
      const stylePick = rChoice('bstyle');
      if (stylePick < 0.32 && gh >= 1.3) {
        // Crooked plywood sheet + timber batten
        const yLo = uy + gh * (0.06 + rChoice('py0') * 0.12);
        const yHi = uy + gh * (0.68 + rChoice('py1') * 0.20);
        const sk = (rChoice('psk') - 0.5) * 0.08;
        const pMat = rChoice('pmat') < 0.65 ? 'wood' : 'cardboard';
        addOverlayShape(of, face, [[x0, yLo - sk], [x1, yLo + sk], [x1, yHi + sk], [x0, yHi - sk]], pMat, baseProud + 0.046, 1, 'plank');
        addedTris += 2;
        if (canAdd(2)) {
          const by = (yLo + yHi) * 0.5;
          addOverlayShape(of, face, [[x0, by - 0.07], [x1, by - 0.05], [x1, by + 0.09], [x0, by + 0.07]], 'wood_stock', baseProud + 0.064, 1, 'plank');
          addedTris += 2;
        }
      } else {
        // Hand-nailed wooden planks (either full or lower-only partial)
        const partial = stylePick > 0.76;
        const slots = partial ? [0.18, 0.42] : [0.22, 0.50, 0.76];
        const ph = Math.min(0.16, gh * 0.15);
        for (let bi = 0; bi < slots.length; bi++) {
          if (!partial && bi === 2 && rChoice('b3') < 0.38) continue;
          const py = uy + gh * slots[bi];
          const tilt = (rChoice('bt' + bi) - 0.5) * 0.10;
          const pMat = bi === 1 && rChoice('wmix') < 0.35 ? 'wood_light' : 'wood';
          addOverlayShape(of, face, [[x0, py - tilt], [x1, py + tilt], [x1, py + ph + tilt], [x0, py + ph - tilt]], pMat, baseProud + 0.046, 1, 'plank');
          addedTris += 2;
        }
        if (!partial && rChoice('barx') < 0.72 && canAdd(2)) {
          const yLo = uy + gh * 0.14, yHi = uy + gh * 0.84;
          addOverlayShape(of, face, [[x0, yLo], [x0 + 0.16, yLo], [x1, yHi], [x1 - 0.16, yHi]], 'wood', baseProud + 0.064, 1, 'plank');
          addedTris += 2;
        }
      }
    }
  };
  function fcSafeCheck(of, face, ux, uy, gw, gh) {
    const fw = face[1] === 'z' ? of.size[0] : of.size[2];
    return Math.abs(ux) + gw * 0.4 <= fw * 0.5 + 0.15 && uy >= -0.05 && uy + gh <= of.size[1] + 0.15;
  }

  const snap = parts.slice();
  const scorchCandidates = [];
  let roofTarget = null;
  const tiltedSignCenters = [];

  for (const p of snap) {
    // 0. Dead / dried-out planters & flower boxes on damaged buildings
    if (DEAD_GREENS.has(p.name) && (p.mat === 'grass' || p.mat === 'blossom' || p.mat === 'leaf_a')) {
      p.mat = p.name === 'flowers' ? 'soil' : 'trunk_dk';
    }

    // 1. Broken glass (handles small panes, arch windows, AND subdivides large curtain walls / ribbon strips)
    if (GLASS_MATS.has(p.mat) && p.on) {
      const fc = faceCoords(p);
      const { of, face, ux, uy, gw, gh, fw, proud } = fc;
      const isLargeSheet = (gw >= 3.8 || gh >= 5.0) && p.prim === 'box';

      if (isLargeSheet) {
        // Subdivide giant curtain-wall / ribbon glass panels into realistic blown-out bays + shards + soot sources
        const cols = Math.max(2, Math.min(6, Math.round(gw / 2.6)));
        const rows = Math.max(1, Math.min(6, Math.round(gh / 3.4)));
        const cw = gw / cols, ch = gh / rows;
        const groundSheet = of.at[1] + uy < 2.2;
        const cellProb = groundSheet ? (level === 1 ? 0.55 : 0.72) : (level === 1 ? 0.18 : level === 2 ? 0.34 : 0.48);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cellHash = hash32(`${dSeed}:cell:${ux.toFixed(1)}:${uy.toFixed(1)}:${r}:${c}`) / 4294967296;
            if (cellHash >= cellProb || !canAdd(4)) continue;
            const cx = ux - gw / 2 + (c + 0.5) * cw;
            const cy = uy + r * ch;
            const padW = Math.min(0.14, cw * 0.08), padH = Math.min(0.14, ch * 0.08);
            const bw = cw - padW * 2, bh = ch - padH * 2;
            if (bw < 0.5 || bh < 0.5) continue;
            addOverlayShape(of, face, [[cx - bw / 2, cy + padH], [cx + bw / 2, cy + padH], [cx + bw / 2, cy + padH + bh], [cx - bw / 2, cy + padH + bh]], 'screen_off', proud + 0.012, 1, 'broken_bay');
            addedTris += 2;
            const isGroundCell = of.at[1] + cy + padH < 3.6;
            dressBrokenPane(of, face, cx, cy + padH, bw, bh, fw, proud + 0.012, `c${r}_${c}`, isGroundCell, isGroundCell && !groundSheet ? false : isGroundCell);
            if (face === '+z' || face === '+x' || face === '-x') {
              scorchCandidates.push({ of, face, ux: cx, uy: cy + padH, gw: bw, gh: bh, fw, proud: proud + 0.012 });
            }
          }
        }
      } else {
        const groundFloor = of.at[1] + uy < 3.8;
        const breakProb = groundFloor ? (level === 1 ? 0.62 : level === 2 ? 0.80 : 0.90) : (level === 1 ? 0.20 : level === 2 ? 0.38 : 0.56);
        if (h01(p, 'brk') < breakProb) {
          p.mat = 'screen_off';
          if (face === '+z' || face === '+x' || face === '-x') scorchCandidates.push(fc);
          if (p.prim === 'box') {
            dressBrokenPane(of, face, ux, uy, gw, gh, fw, proud, 'w', groundFloor, p.mat === 'screen_off' && groundFloor && gh >= 1.5);
          } else if (k.lod === 0 && gw >= 0.7 && gh >= 0.9 && canAdd(2)) {
            // Arch / disc window: crisp lower corner glass shard
            const sw = Math.min(0.45, gw * 0.36), sh = Math.min(0.55, gh * 0.32);
            addOverlayShape(of, face, [[ux - gw * 0.36, uy + 0.04], [ux - gw * 0.36 + sw, uy + 0.04], [ux - gw * 0.36, uy + 0.04 + sh]], 'glass_clear', proud + 0.016, 0, 'shard');
            addedTris += 1;
          }
        }
      }
    }

    // 2. Doors barricaded or kicked open (Level 1+)
    if ((p.kind === 'door' || p.mat === 'door') && p.on) {
      const rDoor = h01(p, 'door');
      if (rDoor < 0.22 + level * 0.06) {
        p.mat = 'screen_off';   // kicked open / dark doorway
      } else if (rDoor < 0.62 + level * 0.12 && k.lod <= 1 && canAdd(6)) {
        const { of, face, ux, uy, gw, gh, fw, proud } = faceCoords(p);
        const x0 = Math.max(-fw / 2 + 0.06, ux - gw * 0.54), x1 = Math.min(fw / 2 - 0.06, ux + gw * 0.54);
        if (x1 - x0 >= 0.6) {
          addOverlayShape(of, face, [[x0, uy + gh * 0.32], [x1, uy + gh * 0.32], [x1, uy + gh * 0.42], [x0, uy + gh * 0.42]], 'wood', proud + 0.046, 1, 'plank');
          addOverlayShape(of, face, [[x0, uy + gh * 0.60], [x1, uy + gh * 0.60], [x1, uy + gh * 0.70], [x0, uy + gh * 0.70]], 'wood', proud + 0.046, 1, 'plank');
          addOverlayShape(of, face, [[x0, uy + gh * 0.18], [x0 + 0.15, uy + gh * 0.18], [x1, uy + gh * 0.80], [x1 - 0.15, uy + gh * 0.80]], 'wood_light', proud + 0.064, 1, 'plank');
          addedTris += 6;
        }
      }
    }

    // 3. Level 2+: Tilted / scorched awnings & small entrance canopies (never large gas-station canopies)
    if (level >= 2 && p.lod <= 1 && (p.mat === 'awning' || p.name === 'canopy' || p.name === 'lobby canopy' || p.name === 'entrance canopy' || p.name === 'door hood') && p.size[0] <= 7.5 && p.size[2] <= 3.5 && p.tris.length && h01(p, 'awn') < (level === 2 ? 0.60 : 0.82)) {
      const side = h01(p, 'awns') < 0.5 ? 1 : -1;
      const ok = tiltPart(p, [p.at[0] + side * p.size[0] * 0.45, p.at[1] + p.size[1], p.at[2] - p.size[2] * 0.45], 6 + h01(p, 'ax') * 8, side * (6 + h01(p, 'az') * 8), 2.45);
      if (!ok) {
        // Too low to droop below 2.45 m: tilt slightly upward/back or scorch instead
        tiltPart(p, [p.at[0], p.at[1] + p.size[1], p.at[2] - p.size[2] * 0.45], -5, side * 5, 2.42);
      }
      if (level === 3 && h01(p, 'awnc') < 0.55) p.mat = 'soot';
    }

    // 4. Level 2+: Crooked signs & billboards (stay clear of ground/wall Z-fighting)
    if (level >= 2 && p.lod <= 1 && (p.kind === 'sign' || p.name === 'hanging sign' || p.name === 'blade sign' || p.name === 'billboard' || p.name === 'hanging board') && p.tris.length && h01(p, 'sgn') < (level === 2 ? 0.65 : 0.88)) {
      const side = h01(p, 'sgns') < 0.5 ? 1 : -1;
      const minYLim = p.on ? 0.4 : 2.45;
      const angZ = side * (9 + h01(p, 'srz') * 12);
      // Offset panel signs slightly proud before tilting so rotated edges don't poke back into the wall or overlap planks
      if (p.on) {
        const nf = { '+z': [0, 0, 0.055], '-z': [0, 0, -0.055], '+x': [0.055, 0, 0], '-x': [-0.055, 0, 0] }[p.on.face] || [0, 0, 0];
        p.tris = p.tris.map((v) => [R(v[0] + nf[0]), v[1], R(v[2] + nf[2])]);
      }
      const ok = tiltPart(p, [p.at[0] + side * p.size[0] * 0.42, p.at[1] + p.size[1], p.at[2]], 0, angZ, minYLim);
      if (!ok) tiltPart(p, [p.at[0], p.at[1] + p.size[1] * 0.5, p.at[2]], 0, side * 7, 2.42);
      p.mat = h01(p, 'sgnc') < 0.55 ? 'metal_dark' : 'soot';
      if (p.kind === 'sign') tiltedSignCenters.push(p.at[1]);
    }

    // 5. Level 3: Tilted rooftop equipment
    if (level >= 3 && p.lod <= 1 && (p.name === 'air unit' || p.name === 'roof hvac' || p.name === 'hvac unit' || p.name === 'stair bulkhead') && p.tris.length && h01(p, 'roofp') < 0.55) {
      tiltPart(p, [p.at[0], p.at[1], p.at[2]], (h01(p, 'rx') - 0.5) * 14, (h01(p, 'rz') - 0.5) * 16, 0.2);
      if (h01(p, 'rc') < 0.5) p.mat = 'soot';
    }
    if (level >= 3 && (p.name === 'parapet' || p.name === 'cornice' || p.name === 'roof slab') && !roofTarget) {
      roofTarget = p;
    }
  }
  if (tiltedSignCenters.length) signs.length = 0;

  // 6. Level 2+: Triangular / flared soot plumes climbing walls above broken windows (spans onto upper-floor wall boxes if aligned)
  if (level >= 2 && k.lod <= 1 && scorchCandidates.length) {
    const maxPlumes = level === 2 ? 2 : 4;
    let placed = 0;
    const drawPlume = (hostBox, face, ux, yBase, wPlume, hPlume, fw, salt) => {
      if (yBase >= hostBox.size[1] - 0.35 || hPlume < 0.6) return 0;
      const clampedH = Math.min(hPlume, hostBox.size[1] - yBase - 0.04);
      if (clampedH < 0.6) return 0;
      const x0 = Math.max(-fw / 2 + 0.08, ux - wPlume * 0.5);
      const x1 = Math.min(fw / 2 - 0.08, ux + wPlume * 0.5);
      if (x1 - x0 < 0.35) return 0;
      if (hasOverlapTag(hostBox, face, x0, x1, yBase, yBase + clampedH, 'soot')) return 0;
      const xm = Math.max(x0 + 0.14, Math.min(x1 - 0.14, ux + ((hash32(`${dSeed}:px:${salt}`) % 30) - 15) / 100));
      const tipW = Math.min(0.28, (x1 - x0) * 0.24);
      addOverlayShape(hostBox, face, [
        [x0, yBase],
        [x1, yBase],
        [xm + tipW, yBase + clampedH * 0.55],
        [xm, yBase + clampedH],
        [xm - tipW, yBase + clampedH * 0.52],
      ], 'soot', 0.032, 1, 'soot');
      addedTris += 3;
      return 1;
    };

    for (const fc of scorchCandidates) {
      if (placed >= maxPlumes || !canAdd(8)) break;
      const key = `${fc.face}:${fc.ux.toFixed(1)}:${fc.uy.toFixed(1)}`;
      if (scorchCandidates.length > 3 && hash32(`${dSeed}:plume:${key}`) % 2 === 1) continue;
      const { of, face, ux, uy, gw, gh, fw } = fc;
      const yBase = uy + gh - 0.02;
      const wPlume = Math.min(gw * 0.96, 2.2);
      const hWant = 1.9 + level * 1.15;
      const availHere = of.size[1] - yBase - 0.04;
      let drew = 0;
      if (availHere >= 0.7) {
        drew += drawPlume(of, face, ux, yBase, wPlume, Math.min(availHere, hWant), fw, key);
      } else {
        // Broken window is right under the floor ceiling (e.g. ground shopfront): climb onto aligned upper storey box!
        const topY = of.at[1] + of.size[1];
        const faceWorld = face === '+z' ? of.at[2] + of.size[2] / 2 : face === '-z' ? of.at[2] - of.size[2] / 2 : face === '+x' ? of.at[0] + of.size[0] / 2 : of.at[0] - of.size[0] / 2;
        const upper = boxes.find((b) => {
          if (b === of || Math.abs(b.at[1] - topY) > 0.25) return false;
          const bFace = face === '+z' ? b.at[2] + b.size[2] / 2 : face === '-z' ? b.at[2] - b.size[2] / 2 : face === '+x' ? b.at[0] + b.size[0] / 2 : b.at[0] - b.size[0] / 2;
          return Math.abs(bFace - faceWorld) < 0.06;
        });
        if (upper) {
          const uFw = face[1] === 'z' ? upper.size[0] : upper.size[2];
          const worldU = face === '+z' ? of.at[0] + ux : face === '-z' ? of.at[0] - ux : face === '+x' ? of.at[2] - ux : of.at[2] + ux;
          const upU = face === '+z' ? worldU - upper.at[0] : face === '-z' ? upper.at[0] - worldU : face === '+x' ? upper.at[2] - worldU : worldU - upper.at[2];
          if (Math.abs(upU) + wPlume * 0.5 < uFw * 0.5 - 0.1) {
            drew += drawPlume(upper, face, upU, 0.08, wPlume, hWant, uFw, key + ':up');
          }
        }
      }
      if (drew) placed++;
    }
  }

  // 7. Fallback Level 3 roof/parapet damage (only if the building model itself didn't already execute a structural collapse)
  const hasModelCollapse = parts.some((q) => q.name === 'collapsed slab');
  if (level >= 3 && !hasModelCollapse && roofTarget && k.lod <= 1 && canAdd(24)) {
    const [rx, ry, rz] = roofTarget.at, [rw, rh, rd] = roofTarget.size;
    const sx = hash32(`${dSeed}:rcorn`) % 2 ? 1 : -1;
    const cx = rx + sx * (rw * 0.28), cy = ry + rh + 0.16, cz = rz + rd * 0.28;
    k.box([cx, cy, cz], [Math.min(1.8, rw * 0.26), 0.22, Math.min(1.2, rd * 0.22)], 'concrete', { lod: 1, solid: false, rotY: sx * 9, name: 'damaged slab' });
    addedTris += 12;
    for (let i = 0; i < 3 && canAdd(8); i++) {
      const bx = cx + (i - 1) * 0.30;
      k.limb([bx, cy + 0.20, cz], [bx + sx * (0.12 + i * 0.06), cy + 0.62 + (i % 2) * 0.18, cz + 0.32], 0.024, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'exposed rebar' });
      addedTris += 8;
    }
  }
}
