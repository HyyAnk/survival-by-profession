// W5 block generator — open lots: plazas (six compositions) and parks (five). Each lot first finds its "square" (the
// biggest free rectangle in its own frame), lays the composition there, then dresses the rest so nothing stays bare.
import { LIFT, coverFree, edgeTrees, scatterTrees, clump, looseGrove, bench, lamp, greenBits } from './common.mjs';
import { chaikin } from './geom.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- plazas
export function plaza(ctx) {
  const { R, occ } = ctx;
  const comp = ctx.compose([['axial', 3], ['forecourt', 2], ['market', 2], ['bosque', 2], ['garden', 2], ['water', 2]]);
  ctx.treeKinds = ctx.kinds(R.int(2, 3));   // a square keeps to two or three species; every tree still its own form
  const rc = occ.maxRect({ minI: 5, minJ: 5 });
  // the paving field under everything: the square with a pattern, the rest of the lot plainer
  const base = occ.clone(), tone = R.seed();
  if (rc) {
    const S = occ.rect(rc);
    ctx.patch(comp === 'bosque' ? 'gravel' : 'paving', S.c, occ.ax, S.w, S.d, { pattern: comp === 'market' ? 'checker' : comp === 'garden' ? 'plain' : 'auto', seed: tone });
    base.takeCells(rc);
  }
  coverFree(ctx, base, 'paving', { pattern: R.pick(['plain', 'border', 'bands']) }, 2);
  if (!rc) { greenBits(ctx, occ, { lift: LIFT }); return comp; }
  const S = occ.rect(rc), F = { ctx, g: occ, S, cu: (S.u0 + S.u1) / 2, cv: (S.v0 + S.v1) / 2, W: S.w, D: S.d };
  occ.takeCells(rc, 0);   // keep it free for the composition; the rect is the frame of reference
  ({ axial, forecourt, market, bosque, garden, water })[comp](F);
  rooms(ctx, occ, comp);
  // the rest of the square and of the lot: trees along the edge, then green bits
  edgeTrees(ctx, occ, 3.5, 9 + R() * 4);
  greenBits(ctx, occ, { lift: LIFT });
  return comp;
}

const W = (F, u, v) => F.g.world(u, v);
const take = (F, u0, u1, v0, v1, pad = 0) => F.g.takeRect({ u0, u1, v0, v1 }, pad);
const toward = (F, p, q) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; };
/** the centre piece: a plaza_kit piece if the kit has it, else a stand-in from ground_kit */
function centrePiece(F, kind, u, v, size) {
  const { ctx } = F, p = W(F, u, v);
  if (ctx.piece('plaza_kit', kind, p, ctx.rotOf(F.g.nv), { size })) { F.g.takeDisc(p, size / 2 + 1.5); return; }
  if (kind === 'fountain' || kind === 'basin') ctx.patch('basin', p, F.g.ax, size, size, { shape: 'round', lift: LIFT });
  else { ctx.patch('bed', p, F.g.ax, size * 0.7, size * 0.7, { shape: 'round', lift: LIFT }); ctx.prop('lamp', p, 0); }
  F.g.takeDisc(p, size / 2 + 1.5);
}
function rowTrees(F, v, u0, u1, step, scale = 1) {   // an allée: one species along the row, each tree its own form; a little off line, now and then a gap
  const R = F.ctx.R, kind = R.pick(F.ctx.treeKinds || ['round']);
  for (let u = u0 + R() * 1.5; u <= u1 + 0.01; u += step * (0.82 + R() * 0.36)) {
    if (R.chance(0.08)) continue;
    const p = W(F, u, v + (R() - 0.5) * 1.1); if (F.g.freeAt(p[0], p[1])) { F.ctx.prop('tree', p, R() * 360, { scale: scale * (0.82 + R() * 0.36), kind }); F.g.takeDisc(p, 2); }
  }
}

function axial(F) {   // a fountain at the crossing of two axes, four lawn parterres, rows of trees on the long sides
  const { ctx, cu, cv, W: w, D: d, S } = F, R = ctx.R, fr = clamp(Math.min(w, d) * 0.12, 2.5, 7);
  ctx.patch('paving', W(F, cu, cv), F.g.ax, fr * 2 + 8, fr * 2 + 8, { shape: 'round', pattern: 'rings', lift: LIFT });
  centrePiece(F, 'fountain', cu, cv, fr * 2);
  const g0 = fr + 6, mu = (w / 2 - g0 - 3), mv = (d / 2 - g0 - 3);
  if (mu > 4 && mv > 4) for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const pu = cu + su * (g0 + mu / 2), pv = cv + sv * (g0 + mv / 2);
    ctx.patch('lawn', W(F, pu, pv), F.g.ax, mu, mv, { lift: LIFT });
    if (mu > 7 && mv > 5) ctx.patch('bed', W(F, pu, pv), F.g.ax, Math.min(8, mu * 0.45), Math.min(3, mv * 0.3), { lift: LIFT + 0.12 });
    if (mu > 6) ctx.patch('hedge', W(F, pu, pv + sv * (mv / 2 - 0.5)), F.g.ax, mu - 1, 0.8);
    take(F, pu - mu / 2, pu + mu / 2, pv - mv / 2, pv + mv / 2, 0.5);
  }
  if (d > 26) { rowTrees(F, S.v0 + 2.5, S.u0 + 4, S.u1 - 4, 8 + R() * 3); rowTrees(F, S.v1 - 2.5, S.u0 + 4, S.u1 - 4, 8 + R() * 3); }
  const c = W(F, cu, cv);
  for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = W(F, cu + du * (fr + 3.2), cv + dv * (fr + 3.2)); bench(ctx, F.g, p, toward(F, p, c)); }
  for (const [du, dv] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) lamp(ctx, F.g, W(F, cu + du * (fr + 4), cv + dv * (fr + 4)));
}

function forecourt(F) {  // a monument on a raised round step, rings of paving, flagpoles, trees in planters round it
  const { ctx, cu, cv, W: w, D: d } = F, R = ctx.R, rr = clamp(Math.min(w, d) * 0.3, 6, 16);
  ctx.patch('paving', W(F, cu, cv), F.g.ax, rr * 2, rr * 2, { shape: 'round', pattern: 'rings', lift: LIFT });
  centrePiece(F, R.pick(['statue', 'monument', 'clock']), cu, cv, clamp(rr * 0.4, 3, 6));
  const n = R.int(6, 10), c = W(F, cu, cv), ringKind = R.pick(ctx.treeKinds);
  for (let i = 0; i < n; i++) {   // planters with trees round the ring
    const a = (i / n) * Math.PI * 2 + R() * 0.2, p = W(F, cu + Math.cos(a) * (rr + 3), cv + Math.sin(a) * (rr + 3));
    if (!F.g.freeAt(p[0], p[1])) continue;
    if (!ctx.piece('plaza_kit', 'planter_ring', p, 0, { size: 3 })) ctx.patch('bed', p, F.g.ax, 2.6, 2.6, { shape: 'round', lift: LIFT });
    ctx.prop('tree', p, R() * 360, { scale: 0.8 + R() * 0.25, kind: ringKind }); F.g.takeDisc(p, 2.4);
  }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, p = W(F, cu + Math.cos(a) * (rr * 0.65), cv + Math.sin(a) * (rr * 0.65)); bench(ctx, F.g, p, toward(F, p, c)); }
  if (!ctx.piece('plaza_kit', 'flagpoles', W(F, cu, cv - rr - 6), ctx.rotOf(F.g.nv))) lamp(ctx, F.g, W(F, cu, cv - rr - 6));
  F.g.takeDisc(c, rr);
  if (w > 50) for (const s of [-1, 1]) { const p = W(F, cu + s * (rr + 12), cv); ctx.patch('lawn', p, F.g.ax, Math.min(16, w / 2 - rr - 6), Math.min(14, d - 8), { lift: LIFT }); F.g.takeDisc(p, 7); }
}

function market(F) {     // rows of stalls on one half, café tables under a grid of trees on the other, a kiosk
  const { ctx, S, cu, W: w, D: d } = F, R = ctx.R, split = S.u0 + w * (0.45 + R() * 0.15);
  const rows = clamp(Math.floor((d - 6) / 7), 1, 5), per = clamp(Math.floor((split - S.u0 - 4) / 4.2), 1, 12);
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const p = W(F, S.u0 + 3 + (i + 0.5) * 4.2, S.v0 + 4 + r * 7 + 1.5), f = r % 2 ? F.g.nv : [-F.g.nv[0], -F.g.nv[1]];
    if (!F.g.freeAt(p[0], p[1])) continue;
    if (!ctx.piece('plaza_kit', 'stall', p, ctx.rotOf(f))) ctx.prop(R.chance(0.7) ? 'newsstand' : 'crates', p, ctx.rotOf(f));
    F.g.takeDisc(p, 1.8);
  }
  // café side: a loose stand of shade trees with tables in their shade (no grid)
  for (const p of looseGrove(ctx, F.g, { u0: split + 3, u1: S.u1 - 2, v0: S.v0 + 3, v1: S.v1 - 2 }, 8.5)) {
    const a = R() * 6.28, q = [p[0] + Math.cos(a) * 3.2, p[1] + Math.sin(a) * 3.2];
    if (F.g.freeAt(q[0], q[1]) && R.chance(0.7)) { ctx.prop('cafe_set', q, ctx.rotOf(F.g.ax) + R.pick([0, 90]) + (R() - 0.5) * 24, { tables: R.chance(0.7) ? 1 : 2 }); F.g.takeDisc(q, 1.6); }
  }
  const k = W(F, cu, S.v1 - 4); if (!ctx.piece('plaza_kit', 'kiosk', k, ctx.rotOf(F.g.nv))) ctx.prop('newsstand', k, ctx.rotOf(F.g.nv));
  F.g.takeDisc(k, 3);
}

function bosque(F) {     // a loose wood on gravel (owner 2026-12-10: never a grid), a cross walk with benches, a small basin in the middle
  const { ctx, S, cu, cv, W: w, D: d } = F, R = ctx.R;
  if (R.chance(0.6) && w > 24 && d > 24) centrePiece(F, 'basin', cu, cv, clamp(Math.min(w, d) * 0.18, 4, 9));
  const wu = w > 28, wv = d > 28;
  if (wu) { ctx.patch('paving', W(F, cu, cv), F.g.ax, 2.6, d - 2, { pattern: 'plain', lift: LIFT + 0.03 }); take(F, cu - 2.3, cu + 2.3, S.v0, S.v1); }
  if (wv) { ctx.patch('paving', W(F, cu, cv), F.g.ax, w - 2, 2.6, { pattern: 'plain', lift: LIFT + 0.015 }); take(F, S.u0, S.u1, cv - 2.3, cv + 2.3); }
  for (let u = S.u0 + 4; u < S.u1 - 3; u += 9 + R() * 6) if (wv && R.chance(0.6)) { const s = R.chance(0.5) ? 1 : -1, q = W(F, u, cv + s * 2.6); bench(ctx, F.g, q, s > 0 ? F.g.nv : [-F.g.nv[0], -F.g.nv[1]]); }
  looseGrove(ctx, F.g, { u0: S.u0 + 1.5, u1: S.u1 - 1.5, v0: S.v0 + 1.5, v1: S.v1 - 1.5 }, 6.3);
  for (let i = 0; i < 4; i++) lamp(ctx, F.g, W(F, cu + (i % 2 ? 1 : -1) * 3, cv + (i < 2 ? 1 : -1) * 3));
}

function garden(F) {     // lawn blocks between paved walks, beds along them, trees on the lawns, a pergola at one end
  const { ctx, S, W: w, D: d } = F, R = ctx.R, nu = w > 60 ? 3 : 2, nv = d > 40 ? 2 : 1, walk = 3.2;
  const bw = (w - walk * (nu + 1)) / nu, bd = (d - walk * (nv + 1)) / nv;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u0 = S.u0 + walk + i * (bw + walk), v0 = S.v0 + walk + j * (bd + walk), c = W(F, u0 + bw / 2, v0 + bd / 2);
    if (bw < 4 || bd < 4) continue;
    const round = R.chance(0.25);
    ctx.patch('lawn', c, F.g.ax, bw, bd, { lift: LIFT, ...(round ? { shape: 'round' } : {}) });
    if (bw > 8) ctx.patch('bed', W(F, u0 + bw / 2, v0 + 1.2), F.g.ax, bw - 3, 1.4, { lift: LIFT + 0.12 });
    const nt = clamp(Math.floor((bw * bd) / 90), 1, 5);
    for (let t = 0; t < nt; t++) ctx.prop('tree', W(F, u0 + 2.5 + R() * (bw - 5), v0 + 3 + R() * (bd - 5)), R() * 360, { scale: 0.9 + R() * 0.3 });
    take(F, u0, u0 + bw, v0, v0 + bd, 0.3);
  }
  for (let i = 0; i <= nu; i++) { const p = W(F, S.u0 + walk / 2 + i * (bw + walk), S.v0 + d / 2); bench(F.ctx, F.g, p, F.g.ax); }
  const end = W(F, S.u0 + w / 2, S.v1 - walk / 2);
  if (!ctx.piece('plaza_kit', 'pergola', end, ctx.rotOf(F.g.nv), { size: Math.min(12, w * 0.3) })) lamp(ctx, F.g, end);
  F.g.takeDisc(end, 2);
}

function water(F) {      // a long basin with jets on the axis, rows of trees and benches beside it
  const { ctx, S, cu, cv, W: w, D: d } = F, R = ctx.R, L = clamp(w * 0.62, 10, 60), bwid = clamp(d * 0.16, 3, 7);
  const n = Math.ceil(L / 30);
  for (let i = 0; i < n; i++) ctx.patch('basin', W(F, cu - L / 2 + (i + 0.5) * (L / n), cv), F.g.ax, L / n - 0.4, bwid, { lift: LIFT });
  take(F, cu - L / 2, cu + L / 2, cv - bwid / 2, cv + bwid / 2, 1);
  for (const s of [-1, 1]) {
    rowTrees(F, cv + s * (bwid / 2 + 4.5), cu - L / 2, cu + L / 2, 7.5 + R() * 2);
    for (let u = cu - L / 2 + 3; u < cu + L / 2; u += 11) { const p = W(F, u, cv + s * (bwid / 2 + 2)); bench(ctx, F.g, p, s > 0 ? [-F.g.nv[0], -F.g.nv[1]] : F.g.nv); }
  }
  if (d > 30) for (const s of [-1, 1]) { const p = W(F, cu, cv + s * (d / 2 - 6)); ctx.patch('lawn', p, F.g.ax, Math.min(w - 8, 30), 6, { lift: LIFT }); take(F, cu - 15, cu + 15, cv + s * (d / 2 - 6) - 3, cv + s * (d / 2 - 6) + 3); }
  void S;
}

/** the rest of a plaza after its main composition: smaller rooms (a tree grid, a seating ring, a kiosk with café
 *  tables, seat steps, a lawn) on the free rectangles, never the same room twice in a row */
function rooms(ctx, g, comp) {
  const { R } = ctx; let last = null;
  for (let n = 0; n < 8; n++) {
    const rc = g.maxRect({ minI: 5, minJ: 4 }); if (!rc) break;
    const r = g.rect(rc), kinds = [['grove', 3], ['seats', 3], ['cafe', 2], ['lawn', 2], ['steps', r.w >= 12 ? 1 : 0]].filter(([k, wt]) => wt && k !== last && !(k === 'grove' && comp === 'bosque'));
    const kind = R.weighted(kinds); last = kind;
    const cu = (r.u0 + r.u1) / 2, cv = (r.v0 + r.v1) / 2, c = r.c;
    if (kind === 'grove') {
      ctx.patch('gravel', c, g.ax, r.w - 1, r.d - 1, { lift: LIFT });
      looseGrove(ctx, g, { u0: r.u0 + 1.5, u1: r.u1 - 1.5, v0: r.v0 + 1.5, v1: r.v1 - 1.5 }, 6.5 + R() * 1.5);
    } else if (kind === 'seats') {
      if (!ctx.piece('plaza_kit', 'planter_ring', c, 0, { size: Math.min(5, Math.min(r.w, r.d) - 3) })) ctx.patch('bed', c, g.ax, 3, 3, { shape: 'round', lift: LIFT });
      ctx.prop('tree', c, R() * 360, { scale: 1.1 });
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = g.world(cu + du * Math.min(r.w / 2 - 1, 4), cv + dv * Math.min(r.d / 2 - 1, 4)); ctx.prop('bench', p, ctx.rotOf([c[0] - p[0], c[1] - p[1]])); }
    } else if (kind === 'cafe') {
      // a kiosk with a small terrace in front of it (owner 2026-12-10: never a field of tables on a grid): single tables and
      // pairs set loosely, squared to the kiosk with a little slack, a planter or two at the terrace corners; the rest of the
      // room stays free for the next room
      const tw = Math.min(r.w, 10 + R() * 8), td = Math.min(r.d, 8 + R() * 5), tu = r.u0 + R() * (r.w - tw), T = { u0: tu, u1: tu + tw, v0: r.v1 - td, v1: r.v1 };
      const kp = g.world(tu + tw / 2 + (R() - 0.5) * tw * 0.4, r.v1 - 2.5), face = ctx.rotOf(g.nv), base = ctx.rotOf(g.ax);
      if (!ctx.piece('plaza_kit', 'kiosk', kp, face)) ctx.prop('newsstand', kp, face);
      g.takeDisc(kp, 3);
      const want = clamp(Math.round((tw * td) / 26), 2, 8), pts = [];
      for (let t = 0; t < want * 25 && pts.length < want; t++) {
        const two = R.chance(0.3), u = T.u0 + (two ? 3.4 : 1.6) + R() * Math.max(0.1, tw - (two ? 6.8 : 3.2)), v = T.v0 + 1.6 + R() * Math.max(0.1, td - 5.5);
        if (pts.some(([pu, pv, pr]) => Math.hypot(u - pu, v - pv) < pr + (two ? 3.4 : 1.7) + 0.4 + R() * 0.8)) continue;
        const p = g.world(u, v); if (!g.freeAt(p[0], p[1])) continue;
        pts.push([u, v, two ? 3.4 : 1.7]);
        ctx.prop('cafe_set', p, base + (two ? 0 : R.pick([0, 90])) + (R() - 0.5) * 22, { tables: two ? 2 : 1 });
      }
      for (const [du, dv] of [[0.8, 0.8], [tw - 0.8, 0.8]]) if (R.chance(0.6)) { const p = g.world(T.u0 + du, T.v0 + dv); if (g.freeAt(p[0], p[1])) ctx.prop('planter', p, base); }
      g.takeRect(T, 0.5);
    } else if (kind === 'steps') {
      ctx.piece('plaza_kit', 'seat_steps', g.world(cu, r.v1 - 2), ctx.rotOf(g.nv), { size: Math.min(14, r.w - 2) });
      ctx.patch('lawn', g.world(cu, r.v0 + (r.d - 4) / 2), g.ax, r.w - 2, Math.max(1, r.d - 6), { lift: LIFT });
    } else {
      ctx.patch('lawn', c, g.ax, r.w - 1, r.d - 1, { lift: LIFT });
      const nt = clamp(Math.floor((r.w * r.d) / 60), 1, 6);
      for (let i = 0; i < nt; i++) ctx.prop('tree', g.world(r.u0 + 2 + R() * (r.w - 4), r.v0 + 2 + R() * (r.d - 4)), R() * 360, { scale: 0.9 + R() * 0.3 });
    }
    if (kind !== 'cafe') g.takeCells(rc);   // a café takes only its terrace
  }
}

// ---------------------------------------------------------------- parks
export function park(ctx) {
  const { R, occ } = ctx;
  const small = ctx.area < 1400;
  ctx.treeKinds = ctx.kinds(3);   // a park keeps to three species; every tree still its own form
  const comp = small ? ctx.compose([['pocket', 3], ['grove', 2], ['lawns', 2]]) : ctx.compose([['pond', 3], ['meadow', 2], ['woodland', 1], ['rooms', 2], ['pleasure', 2]]);
  const rc = occ.maxRect({ minI: 4, minJ: 4 });
  const S = rc ? occ.rect(rc) : null;
  // hedge or low wall along the main street front, with a gap for the way in
  const f = ctx.fronts[0];
  if (f && f.len > 16 && R.chance(0.55)) {
    const kind = R.pick(['hedge', 'hedge', 'wall']), gap = 5;
    for (const [t0, t1] of [[2, f.len / 2 - gap / 2], [f.len / 2 + gap / 2, f.len - 2]]) {
      const L = t1 - t0; if (L < 3) continue;
      const c = [f.a[0] + f.ax[0] * (t0 + L / 2) + f.nIn[0] * 1.6, f.a[1] + f.ax[1] * (t0 + L / 2) + f.nIn[1] * 1.6];
      if (!occ.freeAt(c[0], c[1])) continue;
      ctx.patch(kind, c, f.ax, L, kind === 'hedge' ? 0.9 : 0.4); occ.takePoly(ctx.quad(c, f.ax, L, 1.2), 0.3);
    }
  }
  if (small || !S) {
    if (comp === 'pocket' && S && ctx.has('pocket_park')) {
      const p = ctx.fit('pocket_park', Math.min(S.w, S.d * 1.2) - 1, Math.min(S.d, S.w) - 1);
      if (p) { const n = f ? [-f.nIn[0], -f.nIn[1]] : occ.nv; ctx.model('pocket_park', p, S.c, n); occ.takeDisc(S.c, Math.max(p.w, p.d) / 2 + 0.5); }
    }
    if (comp !== 'pocket' && S && S.w >= 11 && S.d >= 9 && ctx.has('park_kit') && R.chance(0.5)) {
      const size = clamp(Math.min(S.w - 1, (S.d - 1) / 0.8), 8, 12);
      ctx.piece('park_kit', 'playground', S.c, ctx.rotOf(occ.nv), { size }); occ.takePoly(ctx.quad(S.c, occ.ax, size + 1, size * 0.8 + 1), 0.5);
    }
    if (comp === 'lawns') { greenBits(ctx, occ); return comp; }
    scatterTrees(ctx, occ, Math.ceil(ctx.area / 90), 5);
    benchesOnFree(ctx, occ, Math.ceil(ctx.area / 400));
    return comp;
  }
  const cu = (S.u0 + S.u1) / 2, cv = (S.v0 + S.v1) / 2, c = occ.world(cu, cv);
  // a loop walk round the middle, spokes out to the street fronts
  const loop = [], iu = S.w / 2 - Math.min(8, S.w * 0.18), iv = S.d / 2 - Math.min(8, S.d * 0.18);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, wob = 1 + (R() - 0.5) * 0.12; loop.push(occ.world(cu + Math.cos(a) * iu * wob, cv + Math.sin(a) * iv * wob)); }
  loop.push(loop[0]);
  // every park has water (owner 2026-12-10): a big natural pond in the middle for 'pond', a smaller one off-centre otherwise
  const mn = Math.min(S.w, S.d), big = comp === 'pond';
  const pond = big ? clamp(mn * 0.55, 12, 30) : comp === 'woodland' ? clamp(mn * 0.3, 8, 14) : clamp(mn * 0.38, 8, 20);
  if (pond >= 5 && mn >= 18) {
    const variant = big ? R.weighted([[0, 2], [1, 2], [2, 2], [3, 2]]) : R.weighted([[0, 3], [1, 2], [3, 1]]);
    const half = pond / 2 + 1.2, off = big ? 0 : Math.max(0, Math.min(S.w * 0.2, iu - half - 3.5)), pc = occ.world(cu + off * (R.chance(0.5) ? 1 : -1), cv);
    if (!ctx.piece('park_kit', 'pond', pc, ctx.rotOf(occ.nv), { size: pond, variant })) ctx.patch('basin', pc, occ.ax, pond, pond, { shape: 'round' });
    occ.takeDisc(pc, half + 4);   // open lawn round the water: trees keep back so the pond reads from the air
    if (comp === 'pleasure' && ctx.has('park_kit')) {     // a gazebo by the water
      const gp = occ.world(cu, cv + (pond * 0.42 + 4.5) * (R.chance(0.5) ? 1 : -1));
      if (occ.freeAt(gp[0], gp[1])) { ctx.piece('park_kit', 'gazebo', gp, ctx.rotOf([pc[0] - gp[0], pc[1] - gp[1]]), { size: 5 }); occ.takeDisc(gp, 4.2); }
    }
  }
  walk(ctx, occ, loop, 2.8);
  for (const fr of ctx.fronts.slice(0, 3)) {
    const m = [(fr.a[0] + fr.b[0]) / 2 + fr.nIn[0] * 1.5, (fr.a[1] + fr.b[1]) / 2 + fr.nIn[1] * 1.5];
    let best = loop[0], bd = Infinity; for (const q of loop) { const dd = Math.hypot(q[0] - m[0], q[1] - m[1]); if (dd < bd) { bd = dd; best = q; } }
    if (bd < 6 || bd > 90) continue;
    const mid = [(m[0] + best[0]) / 2 + (R() - 0.5) * bd * 0.25, (m[1] + best[1]) / 2 + (R() - 0.5) * bd * 0.25];
    walk(ctx, occ, chaikin([m, mid, best], 2), 2.4);
  }
  // rooms on free rectangles: a playground, a gazebo, picnic tables, pocket parks (courts, bandstands, gardens) — no two alike
  const nRooms = comp === 'rooms' ? 4 : comp === 'woodland' ? 1 : 2 + (ctx.area > 9000 ? 1 : 0);
  const usedRoom = new Set();
  for (let i = 0; i < nRooms; i++) {
    const rr = occ.maxRect({ minI: 4, minJ: 4 }); if (!rr) break;
    const q = occ.rect(rr), opts = [['playground', q.w >= 11 && q.d >= 9 ? 3 : 0], ['gazebo', q.w >= 8 && q.d >= 8 ? 2 : 0], ['picnic', q.w >= 9 && q.d >= 6 ? 2 : 0], ['pocket', 0]]   // pocket_park's courts carry their own trees and walls: not inside a big park
      .filter(([k, wt]) => wt && !usedRoom.has(k) && (k === 'pocket' || ctx.has('park_kit')));
    if (!opts.length) { occ.takeCells(rr); continue; }
    const kind = R.weighted(opts); usedRoom.add(kind);
    const face = R.chance(0.5) ? occ.nv : [-occ.nv[0], -occ.nv[1]];
    if (kind === 'pocket') {
      const p = ctx.fit('pocket_park', q.w - 1, q.d - 1); if (!p) { occ.takeCells(rr); continue; }
      const cc = occ.world(q.u0 + p.w / 2 + 0.5, q.v0 + p.d / 2 + 0.5);
      ctx.model('pocket_park', p, cc, face); occ.takePoly(ctx.quad(cc, occ.ax, p.w, p.d), 1);
    } else {
      const size = kind === 'playground' ? clamp(Math.min(q.w - 1, (q.d - 1) / 0.8), 8, 16) : kind === 'gazebo' ? clamp(Math.min(q.w, q.d) - 3, 4, 6) : clamp(q.w - 2, 6, 12);
      const w = kind === 'playground' ? size : kind === 'gazebo' ? size + 1 : size, d = kind === 'playground' ? size * 0.8 : kind === 'gazebo' ? size + 1.5 : 4;
      const cc = occ.world(q.u0 + w / 2 + 0.5, q.v0 + d / 2 + 0.5);
      ctx.piece('park_kit', kind, cc, ctx.rotOf(face), { size, variant: R.int(0, 3) });
      occ.takePoly(ctx.quad(cc, occ.ax, w + 1, d + 1), 2.5);   // canopies keep clear of the piece
      if (kind === 'playground') for (const s of [-1, 1]) bench(ctx, occ, occ.world(q.u0 + w / 2 + 0.5 + s * (w / 2 - 1), q.v0 + d + 1.6), occ.nv);
    }
  }
  // grass knolls on the open lawn (meadows get more)
  for (let i = 0; i < (comp === 'meadow' ? 4 : comp === 'woodland' ? 0 : 2) && ctx.has('park_kit'); i++) {
    const rr = occ.maxRect({ minI: 4, minJ: 4 }); if (!rr) break;
    const q = occ.rect(rr), size = clamp(Math.min(q.w, q.d) - 2, 6, 18);
    ctx.piece('park_kit', 'knoll', q.c, R() * 360, { size, variant: R.int(0, 3) });
    occ.takeDisc(q.c, size / 2 + 1);
  }
  // benches and lamps along the loop
  for (let i = 1; i < loop.length - 1; i += 2) {
    const a = loop[i], b = loop[i + 1], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1, n = [-t[1] / l, t[0] / l];
    const out = Math.hypot(a[0] + n[0] - c[0], a[1] + n[1] - c[1]) > Math.hypot(a[0] - c[0], a[1] - c[1]) ? n : [-n[0], -n[1]];
    const p = [a[0] + out[0] * 2.6, a[1] + out[1] * 2.6];
    if (i % 4 === 1) bench(ctx, occ, p, [-out[0], -out[1]]); else lamp(ctx, occ, p);
  }
  // trees: clumps (woodland: many), scattered singles on the meadow
  const nClumps = comp === 'woodland' ? Math.ceil(ctx.area / 900) : Math.ceil(ctx.area / 2200);   // open lawn between the clumps
  const cells = occ.freeCells();
  for (let i = 0; i < nClumps && cells.length; i++) { const [ci, cj] = cells[Math.floor(R() * cells.length)]; clump(ctx, occ, occ.center(ci, cj), comp === 'woodland' ? R.int(6, 14) : R.int(4, 9), comp === 'woodland' ? 12 : 9); }
  scatterTrees(ctx, occ, Math.ceil(ctx.area / (comp === 'meadow' ? 1100 : comp === 'woodland' ? 600 : 750)), 8);
  if (comp === 'pleasure' || comp === 'meadow') for (let i = 0; i < 4; i++) { const rr = occ.maxRect({ minI: 3, minJ: 2 }); if (!rr) break; const q = occ.rect(rr); ctx.patch('bed', q.c, occ.ax, Math.min(10, q.w - 1), Math.min(3, q.d - 1)); occ.takeCells(rr); }
  benchesOnFree(ctx, occ, 2);
  return comp;
}

/** a walk along a polyline: butted path pieces (no overlap, so no shared faces), marks the cells */
function walk(ctx, g, line, width) {
  const seed = ctx.R.seed();
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
    const ax = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!ctx.inside(c) || ctx.street.onStreet(c[0], c[1])) continue;
    // neighbours sit 12 mm apart (no shared top where they overlap) and a round pad 50 mm up joins each bend, so the walk turns
    // smoothly instead of leaving a notch at every corner (owner 2026-12-10)
    ctx.patch('path', c, ax, L, width, { seed, lift: i % 2 ? 0.012 : 0 });
    if (i > 0) ctx.patch('path', a, ax, width, width, { seed, shape: 'round', lift: 0.05 });   // top 0.11: clear of both edging tops (0.085 / 0.097)
    g.takePoly(ctx.quad(c, ax, L, width), 0.8);
  }
}
function benchesOnFree(ctx, g, n) { const cells = g.freeCells(); for (let i = 0; i < n && cells.length; i++) { const [ci, cj] = cells[Math.floor(ctx.R() * cells.length)]; bench(ctx, g, g.center(ci, cj), [Math.cos(ctx.R() * 6.28), Math.sin(ctx.R() * 6.28)]); } }
