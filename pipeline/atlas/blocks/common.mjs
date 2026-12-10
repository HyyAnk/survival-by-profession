// W5 block generator — pieces every program uses: covering free ground with patches, trees, benches, lamps, green bits.
// All positions in the lot frame (u along ctx.ax, v along its left normal) go through grid.world(u, v).

export const LIFT = 0.05;   // a patch laid over a paving field (ground_kit `lift`)

/** cover every free cell of g with rectangles (largest first) of one piece; returns the rectangles (frame metres) */
export function coverFree(ctx, g, piece, o = {}, minCells = 2, mark = true) {
  const out = [], seed = o.seed ?? ctx.R.seed();
  for (let n = 0; n < 400; n++) {
    const rc = g.maxRect({ minI: 1, minJ: 1 }); if (!rc) break;
    const ci = rc.i1 - rc.i0 + 1, cj = rc.j1 - rc.j0 + 1; if (ci * cj < minCells) break;
    const r = g.rect(rc); g.takeCells(rc, 3);
    ctx.patch(piece, r.c, g.ax, r.w, r.d, { ...o, seed });
    out.push(r);
  }
  if (!mark) for (let i = 0; i < g.g.length; i++) if (g.g[i] === 3) g.g[i] = 0;
  return out;
}

/** room for a whole tree: the trunk cell and four points on the canopy rim are free (owner: no canopy over a playground,
 *  a shed or a gazebo) */
export function canopyFree(g, p, r = 2.2) {
  if (!g.freeAt(p[0], p[1])) return false;
  for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, r * 0.7]]) {
    const st = g.at(...g.cellOf(p[0] + dx, p[1] + dz)); if (st === 2) return false;
  }
  return true;
}
/** a tree at frame (u, v) when the cell is free; marks a disc; scale (truthy) = no pavement pit */
export function tree(ctx, g, u, v, o = {}) {
  const p = g.world(u, v); if (!canopyFree(g, p)) return false;
  ctx.prop('tree', p, ctx.R() * 360, o.scale ? { scale: o.scale } : {});
  g.takeDisc(p, o.r ?? 2.4); return true;
}
/** trees along the lot edge, `inset` m in, every `step` m (± jitter), on free cells */
export function edgeTrees(ctx, g, inset = 3.5, step = 10, o = {}) {
  const P = ctx.P; let n = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 8) continue;
    const ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], nIn = [-ax[1], ax[0]];
    for (let t = step / 2 + ctx.R() * 2; t < len - 3; t += step + (ctx.R() - 0.5) * 2) {
      const ins = inset + (ctx.R() - 0.5) * 1.6, p = [a[0] + ax[0] * t + nIn[0] * ins, a[1] + ax[1] * t + nIn[1] * ins];
      if (ctx.R() < 0.1) continue;   // now and then a gap in the line
      if (!canopyFree(g, p)) continue;
      ctx.prop('tree', p, ctx.R() * 360, { scale: (o.scale || 1) * (0.8 + ctx.R() * 0.4) }); g.takeDisc(p, 2.2); n++;
    }
  }
  return n;
}
/** n trees scattered on free cells, at least `gap` m apart (clumps when centres are given) */
export function scatterTrees(ctx, g, n, gap = 5, o = {}) {
  const cells = g.freeCells(), placed = []; let k = 0;
  for (let t = 0; t < n * 12 && k < n && cells.length; t++) {
    const [i, j] = cells[Math.floor(ctx.R() * cells.length)], p = g.center(i, j);
    const q = [p[0] + (ctx.R() - 0.5) * g.cell * 0.8, p[1] + (ctx.R() - 0.5) * g.cell * 0.8];
    if (!canopyFree(g, q) || placed.some((s) => Math.hypot(s[0] - q[0], s[1] - q[1]) < gap)) continue;
    ctx.prop('tree', q, ctx.R() * 360, { scale: o.scale || 0.85 + ctx.R() * 0.35 }); g.takeDisc(q, o.r ?? 1.6); placed.push(q); k++;
  }
  return placed;
}
/**
 * A loose, natural stand of trees in the lot-frame rectangle (u0..u1, v0..v1): dart throwing with a varying gap (no
 * rows, no grid — owner 2026-12-10), denser and thinner patches round a few seeded centres, one or two clearings left
 * open. Returns the trees placed (world points).
 */
export function looseGrove(ctx, g, rc, gap = 6.5, o = {}) {
  const { R } = ctx, w = rc.u1 - rc.u0, d = rc.v1 - rc.v0; if (w < 3 || d < 3) return [];
  const clear = Array.from({ length: w * d > 900 ? R.int(1, 2) : 0 }, () => [rc.u0 + R() * w, rc.v0 + R() * d, 3 + R() * Math.min(w, d) * 0.18]);
  const dense = Array.from({ length: R.int(1, 3) }, () => [rc.u0 + R() * w, rc.v0 + R() * d]);
  const placed = [], want = Math.round(((w * d) / (gap * gap)) * 1.05), dmax = Math.hypot(w, d) * 0.5;
  for (let t = 0; t < want * 14 && placed.length < want; t++) {
    const u = rc.u0 + R() * w, v = rc.v0 + R() * d;
    if (clear.some(([cu, cv, cr]) => Math.hypot(u - cu, v - cv) < cr)) continue;
    const near = Math.min(...dense.map(([cu, cv]) => Math.hypot(u - cu, v - cv))) / dmax;   // 0 at a dense centre … 1 far off
    const gg = gap * (0.72 + near * 0.6) * (0.85 + R() * 0.3);
    if (placed.some(([pu, pv]) => Math.hypot(u - pu, v - pv) < gg)) continue;
    if (!canopyFree(g, g.world(u, v), o.r ?? 2)) continue;
    placed.push([u, v]);
  }
  const out = [];
  for (const [u, v] of placed) { const p = g.world(u, v); ctx.prop('tree', p, R() * 360, { scale: (o.scale || 1) * (0.75 + R() * 0.5), ...(o.kind ? { kind: o.kind } : {}) }); out.push(p); }
  for (const p of out) g.takeDisc(p, 1.4);
  return out;
}
/** a clump: m trees round a centre within radius rad */
export function clump(ctx, g, c, m, rad, gap = 4.2) {
  const placed = [];
  for (let t = 0; t < m * 10 && placed.length < m; t++) {
    const a = ctx.R() * Math.PI * 2, r = Math.sqrt(ctx.R()) * rad, q = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    if (!canopyFree(g, q) || placed.some((s) => Math.hypot(s[0] - q[0], s[1] - q[1]) < gap)) continue;
    ctx.prop('tree', q, ctx.R() * 360, { scale: 0.85 + ctx.R() * 0.45 }); placed.push(q);
  }
  for (const q of placed) g.takeDisc(q, 1.8);
  return placed;
}
/** a bench at world p facing direction f (world vector) */
export function bench(ctx, g, p, f) { if (!g.freeAt(p[0], p[1])) return false; ctx.prop('bench', p, ctx.rotOf(f)); g.takeDisc(p, 1.4); return true; }
export function lamp(ctx, g, p) { if (!g.freeAt(p[0], p[1])) return false; ctx.prop('lamp', p, ctx.R() * 360); g.takeDisc(p, 0.8); return true; }

/** small leftovers: lawns with a tree or two, beds, a bench — so no corner of a lot stays bare */
export function greenBits(ctx, g, o = {}) {
  const { R } = ctx, lift = o.lift ?? 0;
  for (let n = 0; n < 60; n++) {
    const rc = g.maxRect({ minI: 2, minJ: 2 }); if (!rc) break;
    const r = g.rect(rc); g.takeCells(rc);
    const kind = r.w * r.d > 60 ? R.weighted([['lawn', 5], ['bed', 1], ['gravel', 1]]) : R.weighted([['bed', 2], ['lawn', 2], ['planters', 1]]);
    if (kind === 'planters') { ctx.prop('planter', r.c, ctx.rotOf(g.nv)); continue; }
    const w = Math.max(1, r.w - 0.6), d = Math.max(1, r.d - 0.6);
    ctx.patch(kind, r.c, g.ax, w, d, { lift: kind === 'gravel' ? lift : lift ? lift : 0 });
    if (kind !== 'bed' && w >= 4 && d >= 4) {
      const nt = Math.min(4, Math.max(1, Math.floor((w * d) / 70)));
      for (let i = 0; i < nt; i++) ctx.prop('tree', g.world(r.u0 + 2 + R() * (r.w - 4), r.v0 + 2 + R() * (r.d - 4)), R() * 360, { scale: 0.8 + R() * 0.35 });
    }
  }
}
