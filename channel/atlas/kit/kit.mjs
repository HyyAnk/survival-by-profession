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
  // items (v2, docs/item-models.md): things held, carried, driven or pushed — seen in a close-up, so more near triangles
  weapon: [3000, 700, 80],
  item: [1600, 400, 60],
  fixture: [2500, 600, 60],
  vehicle: [9000, 2000, 160],
  vehicle_large: [18000, 4000, 300],
};
export const ITEM_GROUPS = ['weapon', 'item', 'fixture', 'vehicle', 'vehicle_large'];
// thinnest part a group may have (metres): a trigger or a blade is a few mm; a building part is never under 2 cm
export const MIN_PART = { weapon: 0.002, item: 0.002, fixture: 0.006, vehicle: 0.006, vehicle_large: 0.01 };
// variety over 40 seeds of one parameter set (owner 2026-12-09: buildings must not read as one template):
// axes = named choices that really take ≥ 2 values, mid / far = distinct LOD1 / LOD2 results, top = biggest share of one
// identical LOD1 result, name = share of buildings that carry a name sign board, styles = values the named choice
// 'style' must take (whole different compositions, not shuffled trim), roofline = metres between the lowest and the highest roof
export const VARIETY = {
  prop: null, weapon: null, item: null, fixture: null, vehicle: null, vehicle_large: null,   // items: variants + states instead (model-check)
  building: { axes: 7, mid: 32, far: 10, top: 0.06, name: 0.3, styles: 5, roofline: 2.0 },
  large: { axes: 4, mid: 12, far: 3, top: 0.2, name: 0.6 },
  landmark: { axes: 2, mid: 4, far: 2, top: 0.5, name: 1 },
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

export function createKit({ lod = 0, seed = 1, library = null, depth = 0 } = {}) {
  const parts = [], anchors = [], signs = [], errors = [], notes = {}, joints = [];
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
      return add('limb', [c[0], lo[1], c[2]], [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]].map((v) => Math.max(v, 0.02)), mat, { lod: 1, ...o, solid: false, rotY: 0 }, polys);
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
      if (p && anchor) {
        const n = { '+z': [0, 0, 1], '-z': [0, 0, -1], '+x': [1, 0, 0], '-x': [-1, 0, 0] }[face];
        k.anchor(anchor, [p.at[0] + n[0] * 0.9, of.at[1], p.at[2] + n[2] * 0.9], { '+z': 0, '+x': 90, '-z': 180, '-x': 270 }[face], { door: [w, h] });
      }
      return p;
    },
    // a sign board; the engine prints the tenant's name on it (the model never draws letters)
    sign(of, face, { x = 0, y, w, h = 0.7, mat = 'sign', slot = 'name' } = {}) {
      const p = k.panel(of, face, { x, y, w, h }, mat, { proud: 0.08, lod: 1 });
      if (p) signs.push({ slot, face, center: [p.at[0], R(p.at[1] + h / 2), p.at[2]].map(R), size: [w, h], proud: 0.08 });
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

    // ---- result ----
    result() {
      const tris = parts.reduce((n, p) => n + p.tris.length / 3, 0);
      const bb = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (const p of parts) for (const v of p.tris) for (let i = 0; i < 3; i++) { if (v[i] < bb.min[i]) bb.min[i] = v[i]; if (v[i] > bb.max[i]) bb.max[i] = v[i]; }
      const colliders = parts.filter((p) => (p.prim === 'box' || (p.prim === 'poly' && p.solid === true)) && p.lod === 2 && p.solid !== false && !p.on && p.size[1] >= 0.4 && p.rotY % 90 === 0)
        .map((p) => ({ center: [p.at[0], R(p.at[1] + p.size[1] / 2), p.at[2]], size: p.rotY % 180 ? [p.size[2], p.size[1], p.size[0]] : p.size, kind: 'solid' }));
      return { lod, seed, parts, anchors, signs, colliders, tris, bbox: bb, errors, notes, joints };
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
  const p = { ...(mod.meta.defaults || {}), ...params };
  const k = createKit({ lod, seed: p.seed ?? 1, library });
  mod.build(k, p);
  return k.result();
}
