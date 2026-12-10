// W5 block generator — house lots: parcels along every street front (12–24 m wide, 18–40 m deep), each with a house set
// back from the street, a drive (often a car on it), a walk to the door, a hedge or low wall in front, a shed or garage,
// a back yard with trees, a patio, sometimes a pool or beds; the middle of a deep block becomes allotments, a grove or a
// shared green. Until `detached_house` is approved the house is an `@house` massing.
import { scatterTrees, bench, greenBits } from './common.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STYLE = {   // parcel width, setback, depth
  suburb: { pw: [14, 19], sb: [5, 7], D: [28, 38] },
  garden_city: { pw: [17, 24], sb: [6, 9], D: [30, 40] },
  tight: { pw: [11, 14], sb: [3, 5], D: [22, 30] },
};

export function houses(ctx) {
  const { R, occ, fronts } = ctx;
  const comp = ctx.compose([['suburb', 3], ['garden_city', 2], ['tight', 2]]), S = STYLE[comp];
  ctx.treeSeeds = [R.seed(), R.seed(), R.seed()];   // a street keeps to three kinds of tree, not confetti
  let parcels = 0;
  for (const f of fronts) {
    let t = 0.8 + R() * 1.5;
    while (t < f.len - 9) {
      const pw = Math.min(R.range(...S.pw), f.len - t - 0.5); if (pw < 10) break;
      const at = (u, v) => [f.a[0] + f.ax[0] * (t + u) + f.nIn[0] * v, f.a[1] + f.ax[1] * (t + u) + f.nIn[1] * v];
      const deep = ctx.rayDepth(at(pw / 2, 0.2), f.nIn);
      let D = Math.min(R.range(...S.D), deep - 0.5), Q = null;
      for (; D >= 18; D -= 2) { const q = rectQ(at, 0, pw, 2, D); if (occ.polyNoTaken(q)) { Q = q; break; } }
      if (!Q) { t += 4; continue; }
      parcel(ctx, f, at, pw, D, S);
      occ.takePoly(rectQ(at, 0, pw, 0, D), 0);
      parcels++;
      t += pw;
    }
  }
  // the middle of the block
  commons(ctx);
  return comp + (parcels ? '' : ':no-parcels');
}

/** world corners of the parcel rectangle u0..u1 × v0..v1 */
const rectQ = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const mid = (at, u0, u1, v0, v1) => { const a = at((u0 + u1) / 2, (v0 + v1) / 2); return a; };

function parcel(ctx, f, at, pw, D, S) {
  const { R, occ } = ctx, out = [-f.nIn[0], -f.nIn[1]], alongIn = f.nIn;
  const free = (q) => occ.polyFree(q), ok = (p) => occ.freeAt(p[0], p[1]);
  const sb = R.range(...S.sb), driveRight = R.chance(0.5), dw = 3;
  // the house
  const form = R.weighted([['wide', 4], ['deep', 2], ['tall', 2], ['modern', 1]]);   // the ridge follows the long side
  let hw = form === 'deep' ? R.range(7.5, 9) : clamp(pw - R.range(4.5, 6.5), 8, 14), hd = form === 'deep' ? R.range(11, 14) : R.range(8, 10.5);
  let hp = null;
  if (ctx.has('detached_house')) { hp = ctx.fit('detached_house', hw, Math.min(hd, D - sb - 6)); if (hp) { hw = hp.w; hd = hp.d; } }
  const hu0 = driveRight ? 1.2 : pw - 1.2 - hw, hu1 = hu0 + hw;
  let built = false;
  for (const back of [0, 1.5, -1]) {
    const v0 = Math.max(2.5, sb + back); let v1 = v0 + hd; if (v1 > D - 4) continue;
    const Q = rectQ(at, hu0, hu1, v0, v1);
    if (!free(Q)) continue;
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
  // drive (and a car on it), a garage / shed at its end
  const dv1 = built.v0 + hd * 0.75;
  const dc = mid(at, du - dw / 2, du + dw / 2, 0.3, dv1);
  if (ok(dc)) {
    ctx.patch('path', dc, alongIn, dv1 - 0.3, dw, {});
    if (R.chance(0.55)) ctx.prop('car', at(du, Math.min(dv1 - 3, built.v0 + 1.5)), ctx.rotOf([-alongIn[1], alongIn[0]]));
    occ.takePoly(rectQ(at, du - dw / 2, du + dw / 2, 0.3, dv1), 0.2);
  }
  const sv0 = Math.max(dv1, built.v1) + 0.6;   // behind the house line, at the end of the drive
  if (R.chance(0.42) && sv0 + 6 < D - 1) {
    const Q = rectQ(at, du - 1.9, du + 1.9, sv0, sv0 + 5.7);
    if (free(Q)) { ctx.mass('@shed', Q, R.range(2.7, 3.3), R.chance(0.5) ? 'gable' : 'flat', R.pick(['wall_b', 'wall_c', 'wood']), out); occ.takePoly(Q, 0.3); }
  }
  // a walk to the door
  if (R.chance(0.65) && built.v0 > 2.5) { const c = mid(at, hu - 0.6, hu + 0.6, 0.3, built.v0); ctx.patch('path', c, alongIn, built.v0 - 0.3, 1.2, {}); }
  // the front boundary (a gap at the drive and at the walk)
  const fb = R.weighted([['hedge', 4], ['wall', 2], ['none', 4]]);
  if (fb !== 'none') {
    const gaps = [[du - dw / 2 - 0.3, du + dw / 2 + 0.3], [hu - 1, hu + 1]].sort((a, b) => a[0] - b[0]);
    let u = 0.3;
    for (const [g0, g1] of [...gaps, [pw - 0.3, pw]]) {
      const L = g0 - u; if (L > 1.5) { const c = at(u + L / 2, 1.7); if (ok(c)) ctx.patch(fb, c, f.ax, L, fb === 'hedge' ? 0.7 : 0.35, {}); }
      u = Math.max(u, g1);
    }
  }
  // a side hedge or wall (one side only, so neighbours do not double it)
  if (R.chance(0.5)) { const L = D - built.v0 - 0.5, c = at(0.45, built.v0 + L / 2); if (L > 3 && ok(c)) ctx.patch(R.chance(0.7) ? 'hedge' : 'wall', c, alongIn, L, 0.6, {}); }
  // the back yard
  const yv0 = built.v1 + 0.3, yd = D - yv0 - 0.8;
  if (yd > 4 && R.chance(0.5)) { const c = mid(at, hu - hw * 0.3, hu + hw * 0.3, yv0, yv0 + 3.4); if (ok(c)) { ctx.patch('paving', c, f.ax, hw * 0.6, 3.4, { pattern: R.pick(['plain', 'grid']) }); occ.takePoly(rectQ(at, hu - hw * 0.3, hu + hw * 0.3, yv0, yv0 + 3.4), 0.2); } }
  if (yd > 13 && R.chance(0.12)) { const c = mid(at, hu - 2, hu + 2, yv0 + 5, yv0 + 12); if (ok(c)) { ctx.patch('basin', c, alongIn, 7, 4, {}); occ.takePoly(rectQ(at, hu - 2, hu + 2, yv0 + 5, yv0 + 12), 0.5); } }
  if (yd > 5 && R.chance(0.3)) { const c = at(driveRight ? 1.4 : pw - 1.4, yv0 + yd * 0.6); if (ok(c)) ctx.patch('bed', c, alongIn, Math.min(6, yd * 0.5), 1.2, {}); }
  const nt = yd > 6 ? R.int(1, 3) : yd > 3 ? 1 : 0;
  for (let i = 0; i < nt; i++) {
    const p = at(1.5 + R() * (pw - 3), yv0 + 2 + R() * Math.max(0.5, yd - 3));
    if (ok(p)) { ctx.prop('tree', p, R() * 360, { scale: 0.8 + R() * 0.4, seed: R.pick(ctx.treeSeeds) }); occ.takeDisc(p, 2); }
  }
  if (sb > 5 && R.chance(0.45)) { const p = at(driveRight ? 2.5 + R() * 3 : pw - 2.5 - R() * 3, sb * 0.45); if (ok(p)) { ctx.prop('tree', p, R() * 360, { scale: 0.75 + R() * 0.3, seed: ctx.treeSeeds[0] }); occ.takeDisc(p, 2); } }
}

function commons(ctx) {
  const { R, occ } = ctx; let last = null;
  for (let n = 0; n < 12; n++) {
    const rc = occ.maxRect({ minI: 5, minJ: 5 }); if (!rc) break;
    const r = occ.rect(rc); occ.takeCells(rc);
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
      if (R.chance(0.5)) for (let t = 0; t < 3; t++) ctx.prop('tree', P(-LA / 2 + 1 + R() * (LA - 2), LN / 2 - 1), R() * 360, { scale: 0.7, seed: ctx.treeSeeds[0] });
      const sq = ctx.quad(occ.world(r.u1 - 2.4, r.v1 - 2.4), occ.ax, 3, 2.4);
      ctx.mass('@shed', sq, 2.6, 'gable', 'wood', occ.nv);
    } else if (kind === 'green') {
      ctx.patch('lawn', r.c, occ.ax, r.w - 1, r.d - 1, {});
      const nt = clamp(Math.floor((r.w * r.d) / 120), 1, 8);
      for (let i = 0; i < nt; i++) ctx.prop('tree', occ.world(r.u0 + 2 + R() * (r.w - 4), r.v0 + 2 + R() * (r.d - 4)), R() * 360, { scale: 0.85 + R() * 0.4, seed: R.pick(ctx.treeSeeds) });
      bench(ctx, occ, occ.world(r.u0 + r.w / 2, r.v0 + 0.6), occ.nv);
    } else if (kind === 'orchard') {      // fruit trees in rows, one kind
      const st = R.range(4.5, 6), seed = R.seed(), nu = Math.floor((r.w - 2) / st), nv = Math.floor((r.d - 2) / st);
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) ctx.prop('tree', occ.world((r.u0 + r.u1) / 2 - (nu * st) / 2 + i * st, (r.v0 + r.v1) / 2 - (nv * st) / 2 + j * st), R() * 360, { seed, scale: 0.75 });
    } else {
      const nt = clamp(Math.floor((r.w * r.d) / 45), 2, 30);
      for (let i = 0; i < nt; i++) ctx.prop('tree', occ.world(r.u0 + 1.5 + R() * (r.w - 3), r.v0 + 1.5 + R() * (r.d - 3)), R() * 360, { scale: 0.8 + R() * 0.5, seed: R.pick(ctx.treeSeeds) });
    }
  }
  greenBits(ctx, occ);
}
