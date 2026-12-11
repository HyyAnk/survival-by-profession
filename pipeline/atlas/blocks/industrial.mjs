// Industrial & port block program (W5, docs/world-blocks.md):
// Handles `industrial` and `port` zones (`warehouse`, `factory_shed`, `truck_yard`, `workshop`, `container_yard`, `vacant_lot`).
import { r2 } from './geom.mjs';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function lamp(ctx, occ, p) {
  if (ctx.inside(p) && occ.freeAt(p[0], p[1])) ctx.prop('lamp', p, ctx.rotOf(occ.nv));
}

function yardFences(ctx, r, chainOnly = false) {
  const { R, occ } = ctx;
  if (!ctx.has('yard_kit') || r.w < 6 || r.d < 6) return;
  const variant = chainOnly ? 2 : R.pick([2, 2, 1]);
  const wTop = r2(Math.min(18, r.w - 1.2));
  ctx.piece('yard_kit', 'fence', occ.world((r.u0 + r.u1) / 2, r.v1 - 0.5), ctx.rotOf([-occ.nv[0], -occ.nv[1]]), { w: wTop, size: wTop, variant });
  if (r.d >= 10 && R.chance(0.65)) {
    const wSide = r2(Math.min(18, r.d - 2));
    ctx.piece('yard_kit', 'fence', occ.world(r.u0 + 0.6, (r.v0 + r.v1) / 2), ctx.rotOf(occ.ax), { w: wSide, size: wSide, variant });
  }
}

function loadingApron(ctx, r) {
  const { R, occ } = ctx;
  ctx.patch('paving', r.c, occ.ax, r.w, r.d, { pattern: 'plain' });
  yardFences(ctx, r, true);
  if (ctx.has('yard_kit') && r.w >= 8 && r.d >= 7) {
    const bw = r2(clamp(r.w * 0.45, 5, 11));
    ctx.piece('yard_kit', 'loading_bay', occ.world((r.u0 + r.u1) / 2, r.v1 - 2.6), ctx.rotOf([-occ.nv[0], -occ.nv[1]]), { w: bw, d: 4.0, size: bw, variant: R.int(0, 3) });
  }
  const np = clamp(Math.floor((r.w - 3) / 4.2), 1, 5);
  for (let i = 0; i < np; i++) {
    const px = r.u0 + 2.5 + i * 4.0;
    if (px + 2 > r.u1) break;
    if (ctx.has('yard_kit') && R.chance(0.75)) {
      ctx.piece('yard_kit', 'pallets', occ.world(px, r.v0 + 2.2), ctx.rotOf(occ.nv), { w: 3.2, d: 2.2, size: 3.2, variant: R.int(0, 3) });
    } else {
      ctx.prop('crates', occ.world(px, r.v0 + 2.2), ctx.rotOf(occ.nv));
    }
  }
  if (ctx.has('yard_kit') && r.w >= 7) {
    ctx.piece('yard_kit', 'dumpster', occ.world(r.u1 - 2.4, r.v0 + 1.8), ctx.rotOf(occ.nv), { w: 3.2, d: 2.0, size: 3.2, variant: R.int(0, 3) });
  }
  for (let i = 0; i < Math.min(4, Math.floor(r.w / 6)); i++) {
    if (R.chance(0.45)) ctx.prop('car', occ.world(r.u0 + 3.2 + i * 3.4, r.v0 + r.d * 0.55), ctx.rotOf(occ.ax));
  }
  lamp(ctx, occ, occ.world(r.u0 + 1.2, r.v0 + 1.2));
}

function containerBay(ctx, r) {
  const { R, occ } = ctx;
  ctx.patch('paving', r.c, occ.ax, r.w, r.d, { pattern: 'plain' });
  yardFences(ctx, r, true);
  // Rows of shipping containers (solid industrial mass stacks) + yard gear
  const cw = 6.2, cd = 2.6;
  const cols = Math.max(1, Math.floor((r.w - 4) / (cw + 2.4)));
  const rows = Math.max(1, Math.floor((r.d - 4) / (cd + 2.6)));
  for (let ir = 0; ir < rows; ir++) {
    for (let ic = 0; ic < cols; ic++) {
      if (R.chance(0.22)) continue;
      const u = r.u0 + 3.5 + ic * (cw + 2.4), v = r.v0 + 3.0 + ir * (cd + 2.6);
      const Q = ctx.quad(occ.world(u, v), occ.ax, cw, cd);
      const stackH = R.chance(0.35) ? 5.2 : 2.6;
      const mat = R.pick(['accent', 'metal', 'metal_dark', 'rust', 'trim']);
      ctx.mass('@crate', Q, stackH, 'flat', mat, occ.nv);
    }
  }
  if (ctx.has('yard_kit') && r.w >= 6) {
    ctx.piece('yard_kit', 'pallets', occ.world(r.u1 - 2.5, r.v0 + 2.0), ctx.rotOf(occ.nv), { w: 3.0, d: 2.0, size: 3.0 });
  }
  lamp(ctx, occ, occ.world(r.u0 + 1.4, r.v1 - 1.4));
}

function shedYard(ctx, r) {
  const { R, occ } = ctx;
  const fit = ctx.has('warehouse_shed') && r.w >= 18 && r.d >= 16 ? ctx.fit('warehouse_shed', r.w - 3, r.d - 5) : null;
  if (fit) {
    const vCenter = r.v1 - fit.d / 2 - 0.8;
    ctx.model('warehouse_shed', fit, occ.world((r.u0 + r.u1) / 2, vCenter), [-occ.nv[0], -occ.nv[1]]);
    const restD = vCenter - fit.d / 2 - r.v0 - 0.6;
    if (restD >= 5) loadingApron(ctx, occ.rectUV(r.u0, r.u1, r.v0, r.v0 + restD));
    return;
  }
  const w = clamp(r.w - 4, 9, 24), d = clamp(r.d - 6, 7, 16), cu = (r.u0 + r.u1) / 2, v1 = r.v1 - 0.6;
  ctx.mass('@shed', ctx.quad(occ.world(cu, v1 - d / 2), occ.ax, w, d), R.range(4.8, 7.2), R.chance(0.45) ? 'gable' : 'flat', R.pick(['metal', 'wall_b', 'wall_c']), [-occ.nv[0], -occ.nv[1]]);
  const restV1 = v1 - d - 0.6;
  if (restV1 - r.v0 >= 5) loadingApron(ctx, occ.rectUV(r.u0, r.u1, r.v0, restV1));
}

function vacantYard(ctx, r) {
  const { R, occ } = ctx;
  const useGravel = R.chance(0.55);
  ctx.patch(useGravel ? 'gravel' : 'lawn', r.c, occ.ax, r.w, r.d, useGravel ? {} : { pattern: 'rough' });
  yardFences(ctx, r, true);
  if (ctx.has('yard_kit') && r.w >= 6 && r.d >= 6) {
    ctx.piece('yard_kit', 'dumpster', occ.world(r.u0 + 2.2, r.v0 + 2.2), ctx.rotOf(occ.nv), { w: 2.8, d: 1.8, size: 2.8 });
    if (R.chance(0.6)) ctx.piece('yard_kit', 'pallets', occ.world(r.u0 + 6.0, r.v0 + 2.4), ctx.rotOf(occ.ax), { w: 3.0, d: 2.0, size: 3.0 });
  }
  const nt = clamp(Math.floor((r.w * r.d) / 140), 1, 5);
  for (let i = 0; i < nt; i++) {
    const p = occ.world(r.u0 + 2 + R() * Math.max(1, r.w - 4), r.v0 + 2 + R() * Math.max(1, r.d - 4));
    if (ctx.inside(p) && occ.freeAt(p[0], p[1])) ctx.prop('tree', p, R() * 360, { scale: 0.7 + R() * 0.4 });
  }
}

export function industrial(ctx) {
  const { lot, occ, R } = ctx;
  const what = lot.what || lot.zone || 'industrial';
  let placedRects = 0;

  // Large rectangular working bays
  for (let n = 0; n < 8; n++) {
    const rc = occ.maxRect({ minI: 3, minJ: 3 }); if (!rc) break;
    const r = occ.rect(rc); if (r.w < 6 || r.d < 6) break;
    occ.takeCells(rc);
    placedRects++;

    if (what === 'vacant_lot') {
      vacantYard(ctx, r);
    } else if (what === 'container_yard' || lot.zone === 'port') {
      if (r.w >= 16 && r.d >= 14 && placedRects === 1 && R.chance(0.55)) containerBay(ctx, r);
      else loadingApron(ctx, r);
    } else if (what === 'truck_yard') {
      loadingApron(ctx, r);
    } else {
      // warehouse / factory_shed / workshop / generic industrial
      if (r.w >= 14 && r.d >= 14 && R.chance(0.45)) shedYard(ctx, r);
      else loadingApron(ctx, r);
    }
  }

  // Fill any remaining perimeter/internal strips with paving / gravel + utility gear
  for (let n = 0; n < 18; n++) {
    const rc = occ.maxRect({ minI: 1, minJ: 1 }); if (!rc) break;
    const r = occ.rect(rc); if (r.w < 2.5 || r.d < 2.5) break;
    occ.takeCells(rc);
    ctx.patch(what === 'vacant_lot' ? 'gravel' : 'paving', r.c, occ.ax, r.w, r.d, { pattern: 'plain' });
    if (ctx.has('yard_kit') && Math.max(r.w, r.d) >= 6 && r.w >= 3 && r.d >= 3) {
      const p = occ.world((r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2);
      ctx.piece('yard_kit', R.chance(0.5) ? 'dumpster' : 'pallets', p, ctx.rotOf(occ.nv), { w: 2.8, d: 1.8, size: 2.8 });
    }
  }
  return what;
}
