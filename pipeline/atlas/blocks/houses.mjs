// W5 block generator — house lots: parcels along every street front (12–24 m wide, 18–40 m deep), each with a house set
// back from the street, a drive (often a car on it, sometimes under a carport), a walk to the door, a hedge / wall /
// picket or panel fence in front, a yard_kit shed or garage, a back yard with trees, a patio, sometimes a pool or beds;
// the middle of a deep block becomes allotments, a grove or a shared green.
import { scatterTrees, bench, greenBits, canopyFree } from './common.mjs';
import { r2 } from './geom.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STYLE = {   // parcel width, setback, depth
  suburb: { pw: [14, 19], sb: [5, 7], D: [28, 38] },
  garden_city: { pw: [17, 24], sb: [6, 9], D: [30, 40] },
  tight: { pw: [11, 14], sb: [3, 5], D: [22, 30] },
};

export function houses(ctx) {
  const { R, occ, fronts } = ctx;
  const comp = ctx.compose([['suburb', 3], ['garden_city', 2], ['tight', 2]]), S = STYLE[comp];
  ctx.treeKinds = ctx.kinds(3);   // a street keeps to three species, not confetti (each tree still its own form)
  let parcels = 0;
  // a close first: on a deep block a lane runs in from the longest front, houses on both sides face it (owner: no bare middles)
  const f0 = [...fronts].sort((x, y) => y.len - x.len)[0];
  if (f0 && f0.len > 60) parcels += laneClose(ctx, f0, S);
  for (const f of fronts) parcels += row(ctx, f, S);
  // the middle of the block
  commons(ctx, S);
  return comp + (parcels ? '' : ':no-parcels');
}

/** a row of parcels along front f (a street, or one side of a lane) */
function row(ctx, f, S) {
  const { R, occ } = ctx; let t = 0.8 + R() * 1.5, n = 0;
  while (t < f.len - 9) {
    const pw = Math.min(R.range(...S.pw), f.len - t - 0.5); if (pw < 10) break;
    const at = (u, v) => [f.a[0] + f.ax[0] * (t + u) + f.nIn[0] * v, f.a[1] + f.ax[1] * (t + u) + f.nIn[1] * v];
    const deep = ctx.rayDepth(at(pw / 2, 0.2), f.nIn);
    let D = Math.min(R.range(...S.D), deep - 0.5), Q = null;
    for (; D >= 18; D -= 2) { const q = rectQ(at, 0, pw, 2, D); if (occ.polyNoTaken(q)) { Q = q; break; } }
    if (!Q) { t += 4; continue; }
    parcel(ctx, f, at, pw, D, S);
    occ.takePoly(rectQ(at, 0, pw, 0, D), 0);
    n++; t += pw;
  }
  return n;
}

/** a lane in from the middle of front f, a turning circle at its end, a row of houses on each side facing the lane */
function laneClose(ctx, f, S) {
  const { R, occ } = ctx, m = [f.a[0] + f.ax[0] * f.len * (0.4 + R() * 0.2), f.a[1] + f.ax[1] * f.len * (0.4 + R() * 0.2)];
  const deep = ctx.rayDepth([m[0] + f.nIn[0] * 0.5, m[1] + f.nIn[1] * 0.5], f.nIn);
  if (deep < 85 || !R.chance(0.85)) return 0;
  const Ll = Math.min(deep - 36, 160), lane = 5.5, P = (a, n) => [m[0] + f.nIn[0] * a + f.ax[0] * n, m[1] + f.nIn[1] * a + f.ax[1] * n];
  const LQ = ctx.quad(P(Ll / 2, 0), f.nIn, Ll, lane);
  if (!occ.polyNoTaken(LQ)) return 0;
  ctx.patch('paving', P(Ll / 2 - 0.2, 0), f.nIn, Ll - 0.4, lane, { pattern: 'plain' });
  ctx.patch('paving', P(Ll - 7, 0), f.nIn, 14, 14, { shape: 'round', pattern: 'plain', lift: 0.05 });   // the turning circle
  occ.takePoly(LQ, 0.2); occ.takeDisc(P(Ll - 7, 0), 7.6);
  let n = 0;
  for (const s of [-1, 1]) {
    const a = P(0.5, s * (lane / 2 + 0.3)), side = { a, ax: f.nIn, nIn: [f.ax[0] * s, f.ax[1] * s], len: Ll - 15 };
    n += row(ctx, side, S);
  }
  return n;
}

/** world corners of the parcel rectangle u0..u1 × v0..v1 */
const rectQ = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const mid = (at, u0, u1, v0, v1) => { const a = at((u0 + u1) / 2, (v0 + v1) / 2); return a; };

function parcel(ctx, f, at, pw, D, S) {
  const { R, occ } = ctx, out = [-f.nIn[0], -f.nIn[1]], alongIn = f.nIn;
  const free = (q) => occ.polyFree(q), ok = (p) => occ.freeAt(p[0], p[1]);
  let sb = R.range(...S.sb); const driveRight = R.chance(0.5), dw = 3;
  // the house
  const form = R.weighted([['wide', 4], ['deep', 2], ['tall', 2], ['modern', 1]]);   // the ridge follows the long side
  let hw = form === 'deep' ? R.range(7.5, 9) : clamp(pw - R.range(4.5, 6.5), 8, 14), hd = form === 'deep' ? R.range(11, 14) : R.range(8, 10.5);
  let hp = null;
  if (ctx.has('detached_house')) {   // the real house model wherever it fits (a shallow parcel gets a shorter front garden)
    const tryFit = (s) => { const dm = Math.min(Math.max(hd, 8), D - s - 5); return dm >= 8 && pw - 2 >= 8 ? ctx.fit('detached_house', clamp(Math.max(hw, 8), 8, Math.min(14, pw - 2)), dm) : null; };
    hp = tryFit(sb); if (!hp && sb > 3) { hp = tryFit(3); if (hp) sb = 3; }
    if (hp) { hw = hp.w; hd = hp.d; }
  }
  const hu0 = driveRight ? 1.2 : pw - 1.2 - hw, hu1 = hu0 + hw;
  let built = false;
  for (const back of [0, 1.5, -1]) {
    const v0 = Math.max(2.5, sb + back); let v1 = v0 + hd; if (v1 > D - 4) continue;
    const Q = rectQ(at, hu0, hu1, v0, v1);
    if (!free(Q) || Q.some((q) => !ctx.inside(q) && ctx.edgeDist(q) > 0.6)) continue;
    const c = mid(at, hu0, hu1, v0, v1);
    if (hp) ctx.model('detached_house', hp, c, out);
    else {
      const wall = R.pick(['wall_a', 'wall_a', 'wall_b', 'wall_c']), h = form === 'tall' ? R.range(8, 9.6) : form === 'modern' ? R.range(6, 7) : R.range(5.2, 7);
      ctx.mass('@house', Q, h, form === 'modern' ? 'flat' : 'gable', wall, out);
      // a lower wing on the back, butted to the house (sides 0.4 m in, so no wall shares a plane)
      if (R.chance(0.45) && v1 + 5 < D - 3) {
        const half = R.chance(0.5), wu0 = half ? hu0 + 0.4 : hu0 + hw * 0.45, wu1 = half ? hu0 + hw * 0.55 : hu1 - 0.4, wd = R.range(3.5, 5.5);
        const WQ = rectQ(at, wu0, wu1, v1, v1 + wd);
        if (free(WQ)) { ctx.mass('@house', WQ, R.range(3.2, 4.2), R.chance(0.5) ? 'flat' : 'gable', wall, out); occ.takePoly(WQ, 0.3); v1 += wd; }
      }
    }
    occ.takePoly(Q, 0.4); built = { v0, v1 }; break;
  }
  if (!built) { scatterTrees(ctx, occ, 2, 5); return; }
  const du = driveRight ? pw - dw / 2 - 0.8 : dw / 2 + 0.8, hu = (hu0 + hu1) / 2;
  // drive (and a car on it, sometimes under a yard_kit carport), a garden shed at its end
  const dv1 = built.v0 + hd * 0.75;
  const dc = mid(at, du - dw / 2, du + dw / 2, 0.3, dv1);
  if (ok(dc)) {
    ctx.patch('path', dc, alongIn, dv1 - 0.3, dw, {});
    const cpLen = Math.min(5.6, dv1 - 1.2);
    if (ctx.has('yard_kit') && cpLen >= 4.0 && R.chance(0.35)) {
      const cpc = at(du, dv1 - cpLen / 2 - 0.3);
      if (ok(cpc)) ctx.piece('yard_kit', 'carport', cpc, ctx.rotOf(out), { w: 3.2, d: r2(cpLen), size: r2(cpLen), variant: R.int(0, 3) });
    }
    if (R.chance(0.55)) ctx.prop('car', at(du, Math.min(dv1 - 3, built.v0 + 1.5)), ctx.rotOf([-alongIn[1], alongIn[0]]));
    occ.takePoly(rectQ(at, du - dw / 2, du + dw / 2, 0.3, dv1), 0.2);
  }
  const sv0 = Math.max(dv1, built.v1) + 0.6;   // behind the house line, at the end of the drive
  if (R.chance(0.3) && sv0 + 4.5 < D - 1) {
    const sw = 3.0, sd = 2.6, Q = rectQ(at, du - sw / 2, du + sw / 2, sv0, sv0 + sd);
    if (free(Q)) {
      const sc = mid(at, du - sw / 2, du + sw / 2, sv0, sv0 + sd);
      if (!ctx.piece('yard_kit', 'shed', sc, ctx.rotOf(out), { w: sw, d: sd, size: sw, variant: R.int(0, 3) })) {
        ctx.mass('@shed', Q, R.range(2.7, 3.3), R.chance(0.5) ? 'gable' : 'flat', R.pick(['wall_b', 'wall_c', 'wood']), out);
      }
      occ.takePoly(Q, 0.3);
    }
  }
  // a walk to the door
  if (R.chance(0.65) && built.v0 > 2.5) { const c = mid(at, hu - 0.6, hu + 0.6, 0.3, built.v0); ctx.patch('path', c, alongIn, built.v0 - 0.3, 1.2, {}); }
  // the front boundary (a gap at the drive and at the walk)
  const fbOpts = ctx.has('yard_kit')
    ? [['fence_picket', 3], ['fence_panel', 2], ['hedge', 3], ['wall', 1], ['none', 3]]
    : [['hedge', 4], ['wall', 2], ['none', 4]];
  const fb = R.weighted(fbOpts);
  if (fb !== 'none') {
    const gaps = [[du - dw / 2 - 0.3, du + dw / 2 + 0.3], [hu - 1, hu + 1]].sort((a, b) => a[0] - b[0]);
    let u = 0.3;
    for (const [g0, g1] of [...gaps, [pw - 0.3, pw]]) {
      const L = g0 - u;
      if (L > 1.5) {
        const c = at(u + L / 2, 1.7);
        if (ok(c)) {
          if (fb.startsWith('fence_')) {
            ctx.piece('yard_kit', 'fence', c, ctx.rotOf(out), { w: r2(Math.min(18, L)), size: r2(Math.min(18, L)), variant: fb === 'fence_picket' ? 0 : 1 });
          } else {
            ctx.patch(fb, c, f.ax, L, fb === 'hedge' ? 0.7 : 0.35, {});
          }
        }
      }
      u = Math.max(u, g1);
    }
  }
  // a side fence, hedge or wall (one side only, so neighbours do not double it)
  if (R.chance(0.55)) {
    const L = D - built.v0 - 0.5, c = at(0.45, built.v0 + L / 2);
    if (L > 3 && ok(c)) {
      if (ctx.has('yard_kit') && R.chance(0.55)) {
        const seg = Math.min(18, L);
        ctx.piece('yard_kit', 'fence', c, ctx.rotOf([-f.ax[0], -f.ax[1]]), { w: r2(seg), size: r2(seg), variant: R.pick([1, 1, 0]) });
      } else {
        ctx.patch(R.chance(0.7) ? 'hedge' : 'wall', c, alongIn, L, 0.6, {});
      }
    }
  }
  // the back yard
  const yv0 = built.v1 + 0.3, yd = D - yv0 - 0.8;
  if (yd > 4 && R.chance(0.55)) {
    const ptW = r2(clamp(hw * 0.6, 3.0, 7.5)), ptD = 3.4, c = mid(at, hu - ptW / 2, hu + ptW / 2, yv0, yv0 + ptD);
    if (ok(c)) {
      if (!ctx.piece('yard_kit', 'patio', c, ctx.rotOf(f.nIn), { w: ptW, d: ptD, size: ptW, variant: R.int(0, 3) })) {
        ctx.patch('paving', c, f.ax, ptW, ptD, { pattern: R.pick(['plain', 'grid']) });
      }
      occ.takePoly(rectQ(at, hu - ptW / 2, hu + ptW / 2, yv0, yv0 + ptD), 0.2);
    }
  }
  if (yd > 13 && R.chance(0.14)) {
    const c = mid(at, hu - 3.5, hu + 3.5, yv0 + 5, yv0 + 9);
    if (ok(c)) {
      if (!ctx.piece('yard_kit', 'pool', c, ctx.rotOf(f.nIn), { w: 7, d: 4, size: 7, variant: R.int(0, 3) })) {
        ctx.patch('basin', c, alongIn, 7, 4, {});
      }
      occ.takePoly(rectQ(at, hu - 3.5, hu + 3.5, yv0 + 5, yv0 + 9), 0.5);
    }
  }
  if (yd > 5 && R.chance(0.3)) { const c = at(driveRight ? 1.4 : pw - 1.4, yv0 + yd * 0.6); if (ok(c)) ctx.patch('bed', c, alongIn, Math.min(6, yd * 0.5), 1.2, {}); }
  const nt = yd > 6 ? R.int(1, 3) : yd > 3 ? 1 : 0;
  for (let i = 0; i < nt; i++) {
    const p = at(1.5 + R() * (pw - 3), yv0 + 2 + R() * Math.max(0.5, yd - 3));
    if (canopyFree(occ, p, 1.8)) { ctx.prop('tree', p, R() * 360, { scale: 0.8 + R() * 0.4 }); occ.takeDisc(p, 2); }
  }
  if (sb > 5 && R.chance(0.45)) { const p = at(driveRight ? 2.5 + R() * 3 : pw - 2.5 - R() * 3, sb * 0.45); if (canopyFree(occ, p, 1.8)) { ctx.prop('tree', p, R() * 360, { scale: 0.75 + R() * 0.3, kind: ctx.treeKinds[0] }); occ.takeDisc(p, 2); } }
}

function commons(ctx, S) {
  const { R, occ } = ctx; let last = null;
  for (let n = 0; n < 12; n++) {
    const rc = occ.maxRect({ minI: 5, minJ: 5 }); if (!rc) break;
    const r = occ.rect(rc);
    occ.takeCells(rc);
    const kind = R.weighted([['allotments', ctx.allot ? 0 : 2], ['green', 2], ['grove', 3], ['orchard', 2]].filter(([k, wt]) => wt && k !== last)); last = kind;
    if (kind === 'allotments') ctx.allot = true;   // one allotment field per lot
    if (kind === 'allotments') {          // rows of beds either side of a walk (rows across u or v), a shed
      const across = R.chance(0.5), A = across ? occ.ax : occ.nv, N = across ? occ.nv : occ.ax, LA = across ? r.w : r.d, LN = across ? r.d : r.w;
      const pitch = R.range(2.3, 3.6), rows = Math.floor((LN - 2) / pitch), cols = clamp(R.int(1, 4), 1, Math.max(1, Math.floor(LA / 7))), cw = (LA - 1.6 * (cols + 1)) / cols;
      const P = (a, n) => [r.c[0] + A[0] * a + N[0] * n, r.c[1] + A[1] * a + N[1] * n];
      for (let c = 0; c < cols && cw >= 2; c++) {
        const ac = -LA / 2 + 1.6 + c * (cw + 1.6) + cw / 2;
        for (let i = 0; i < rows; i++) if (R.chance(0.85)) ctx.patch(R.chance(0.2) ? 'lawn' : 'bed', P(ac, -LN / 2 + 1.4 + i * pitch), A, cw - 0.4, pitch * R.range(0.4, 0.6), {});
        if (c < cols - 1 || cols === 1) ctx.patch('path', P(cols === 1 ? -LA / 2 + 0.9 : ac + cw / 2 + 0.8, 0), N, LN - 1, 1.4, {});
      }
      if (R.chance(0.5)) for (let t = 0; t < 3; t++) ctx.prop('tree', P(-LA / 2 + 1 + R() * (LA - 2), LN / 2 - 1), R() * 360, { scale: 0.6 + R() * 0.25, kind: ctx.treeKinds[0] });
      const shedC = occ.world(r.u1 - 2.4, r.v1 - 2.4);
      if (!ctx.piece('yard_kit', 'shed', shedC, ctx.rotOf(occ.nv), { w: 3, d: 2.4, size: 3, variant: 0 })) {
        const sq = ctx.quad(shedC, occ.ax, 3, 2.4);
        ctx.mass('@shed', sq, 2.6, 'gable', 'wood', occ.nv);
      }
    } else if (kind === 'green') {
      ctx.patch('lawn', r.c, occ.ax, r.w - 1, r.d - 1, {});
      bench(ctx, occ, occ.world(r.u0 + r.w / 2, r.v0 + 0.6), occ.nv);
      if (r.w * r.d > 700) {   // a big green is a neighbourhood green: a walk across, a playground or picnic spot, tree clumps (never a bare lawn)
        const along = r.w >= r.d, A = along ? occ.ax : occ.nv, L = along ? r.w : r.d;
        ctx.patch('path', r.c, A, L - 2, 1.8, { lift: 0.13 });
        const pc = occ.world(r.u0 + r.w * R.range(0.3, 0.7), r.v0 + r.d * (R.chance(0.5) ? 0.27 : 0.73));
        const piece = R.weighted([['playground', 3], ['picnic', 2], ['gazebo', 1]]), sz = clamp(Math.min(r.w, r.d) * 0.4, 6, 14);
        ctx.piece('park_kit', piece, pc, ctx.rotOf(occ.nv), { size: sz });
        const nc = clamp(Math.floor((r.w * r.d) / 900), 1, 5);
        for (let i = 0; i < nc; i++) {
          const cc = occ.world(r.u0 + 4 + R() * (r.w - 8), r.v0 + 4 + R() * (r.d - 8));
          if (Math.hypot(cc[0] - pc[0], cc[1] - pc[1]) < sz / 2 + 6) continue;
          const m = R.int(3, 7), kind = R.pick(ctx.treeKinds);
          for (let t = 0; t < m; t++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 6; ctx.prop('tree', [cc[0] + Math.cos(a) * rr, cc[1] + Math.sin(a) * rr], R() * 360, { scale: 0.85 + R() * 0.4, kind }); }
        }
      } else {
        const nt = clamp(Math.floor((r.w * r.d) / 120), 1, 6);
        for (let i = 0; i < nt; i++) ctx.prop('tree', occ.world(r.u0 + 2 + R() * (r.w - 4), r.v0 + 2 + R() * (r.d - 4)), R() * 360, { scale: 0.85 + R() * 0.4 });
      }
    } else if (kind === 'orchard') {      // fruit trees in rows, one kind
      ctx.patch('lawn', r.c, occ.ax, r.w - 1, r.d - 1, {});
      // loose rows (hand-planted: a little off line, a gap where one died, young and old trees) — never a stamped grid
      const st = R.range(4.5, 6), kind = R.pick(['round', 'blossom', 'round']), nu = Math.floor((r.w - 2) / st), nv = Math.floor((r.d - 2) / st);
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) if (!R.chance(0.14)) ctx.prop('tree', occ.world((r.u0 + r.u1) / 2 - (nu * st) / 2 + i * st + (R() - 0.5) * 1.2, (r.v0 + r.v1) / 2 - (nv * st) / 2 + j * st + (R() - 0.5) * 1.2), R() * 360, { kind, scale: 0.55 + R() * 0.3 });
    } else {
      ctx.patch('lawn', r.c, occ.ax, r.w - 1, r.d - 1, {});
      const nt = clamp(Math.floor((r.w * r.d) / 45), 2, 30);
      for (let i = 0; i < nt; i++) ctx.prop('tree', occ.world(r.u0 + 1.5 + R() * (r.w - 3), r.v0 + 1.5 + R() * (r.d - 3)), R() * 360, { scale: 0.8 + R() * 0.5 });
    }
  }
  greenBits(ctx, occ);
}

