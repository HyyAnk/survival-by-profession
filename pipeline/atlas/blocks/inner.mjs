// W5 block generator — the inside of a deep built lot. The stand-in keeps its street fronts (shops, offices, row houses);
// here the empty middle behind them is filled by lot kind: a tower on a podium, rear wings round a shared courtyard,
// surface parking, a service yard, gardens — the biggest free rectangle first, until only small bits are left, and those
// get lawns and trees.
import { LIFT, coverFree, bench, lamp, greenBits, edgeTrees } from './common.mjs';
import { r2 } from './geom.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** a landmark (core) lot: what stands stays; the free ground gets trees along the edge and lawns, beds and trees */
export function dress(ctx) {
  edgeTrees(ctx, ctx.occ, 3, 9 + ctx.R() * 3);
  greenBits(ctx, ctx.occ);
  return 'dress';
}

export function inner(ctx) {
  const { R, occ, lot } = ctx;
  const what = lot.what || '', zone = lot.zone;
  const industrial = ['industrial', 'port'].includes(zone) || ['warehouse', 'factory_shed', 'container_yard', 'garage', 'gas_station'].includes(what);
  const office = what === 'office_tower' || (zone === 'downtown' && what !== 'mixed_midrise' && what !== 'parking_garage');
  const shops = zone === 'commercial' || ['shops_row', 'diner', 'corner_shop', 'supermarket', 'car_dealer'].includes(what);
  const housing = ['mixed_midrise', 'apartment_block', 'rowhouses'].includes(what) || zone === 'residential_dense';
  const comp = industrial ? ctx.compose([['warehouse_yard', 3], ['loading_yard', 2], ['parking', 1]])
    : office ? ctx.compose([['tower_court', 3], ['tower_park', 2], ['service_court', 2]])
    : shops ? ctx.compose([['parking', 3], ['yard_shed', 2], ['back_garden', 1]])
    : housing ? ctx.compose([['rear_wings', 3], ['court_garden', 2], ['parking_court', 1]])
    : ctx.compose([['court_garden', 2], ['parking', 1]]);
  const used = {};
  for (let n = 0; n < 10; n++) {
    const rc = occ.maxRect({ minI: 5, minJ: 5 }); if (!rc) break;
    const r = occ.rect(rc), big = r.w >= 26 && r.d >= 26, use = pick(comp, r, used, R, what, big);
    used[use] = (used[use] || 0) + 1;
    ({ tower, rear, parking, service, court, shed })[use](ctx, r, rc);
    occ.takeCells(rc);
  }
  strips(ctx, occ, shops || industrial);
  greenBits(ctx, occ);
  if (used.court == null && used.parking == null && used.rear == null && used.shed == null && used.service == null && used.tower == null) {
    edgeTrees(ctx, occ, 2.5, 8);
  }
  return comp;
}

function pick(comp, r, used, R, what, big) {
  const fitsPark = r.w >= 17 && r.d >= 15;
  if (what === 'parking_garage' && fitsPark && !used.parking) return 'parking';
  if (comp.startsWith('tower') && big && !used.tower) return 'tower';
  if ((comp === 'warehouse_yard' || comp === 'loading_yard') && r.w >= 14 && r.d >= 12 && (used.shed || 0) < 2) return 'shed';
  if (comp === 'service_court' && !used.service) return 'service';
  if (comp === 'parking' && fitsPark && (used.parking || 0) < 2) return 'parking';
  if (comp === 'parking_court' && fitsPark && !used.parking) return 'parking';
  if (comp === 'yard_shed' && r.w >= 12 && r.d >= 10 && !used.shed) return 'shed';
  if (comp === 'rear_wings' && r.d >= 14 && r.w >= 16 && (used.rear || 0) < 2) return 'rear';
  if ((comp === 'parking' || comp === 'yard_shed' || comp === 'warehouse_yard' || comp === 'loading_yard') && !used.service) return 'service';
  if (fitsPark && R.chance(0.25) && !used.parking) return 'parking';
  return 'court';
}

/** a tower in the middle of the lot, a plaza ring round its foot */
function tower(ctx, r) {
  const { R, occ } = ctx;
  const isOffice = ctx.lot.what === 'office_tower' || (ctx.lot.zone === 'downtown' && R.chance(0.75));
  const id = isOffice && ctx.has('office_tower') ? 'office_tower' : ctx.has('residential_tower') ? 'residential_tower' : null;
  let w = clamp(r.w - 8, 22, 46), d = clamp(r.d - 8, 20, 42);
  let placed = false;
  if (id) {
    const pm = ctx.LIB[id]?.params || {};
    const maxW = Math.min(pm.w?.max || 46, r.w - 6), maxD = Math.min(pm.d?.max || 42, r.d - 6);
    const pt = ctx.fit(id, maxW, maxD);
    if (pt) {
      w = pt.w; d = pt.d;
      if (id === 'office_tower') {
        const lo = pm.floors?.min || 20, hi = pm.floors?.max || 45;
        pt.floors = Math.round(lo + Math.pow(R(), 1.3) * (hi - lo));
      }
      const dir = R.chance(0.5) ? occ.nv : [-occ.nv[0], -occ.nv[1]];
      ctx.model(id, pt, r.c, dir);
      placed = true;
    }
  }
  if (!placed) {
    const Q = ctx.quad(r.c, occ.ax, clamp(r.w - 10, 22, 46), clamp(r.d - 10, 20, 42));
    ctx.mass('@tower', Q, R.range(48, 130) * (ctx.lot.what === 'office_tower' ? 1 : 0.7), 'flat', R.pick(['glass_dark', 'glass', 'wall_c', 'concrete', 'wall_b', 'stone', 'wall_a']));
  }
  ctx.patch('paving', r.c, occ.ax, r.w, r.d, { pattern: R.pick(['grid', 'bands', 'border']) });
  // trees in beds and benches on the ring
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const p = occ.world((r.u0 + r.u1) / 2 + s * (w / 2 + (r.w - w) / 4), (r.v0 + r.v1) / 2 + t * (d / 2 + (r.d - d) / 4));
    ctx.patch('bed', p, occ.ax, 2.4, 2.4, { shape: 'round', lift: LIFT }); ctx.prop('tree', p, R() * 360, { scale: 0.9 });
  }
}
/** rear wings: a block along the back of the free room, the rest a shared courtyard */
function rear(ctx, r) {
  const { R, occ } = ctx, depth = clamp(R.range(11, 14), 10, r.d - 6), len = clamp(r.w - 2, 14, 46);
  const back = R.chance(0.5), v0 = back ? r.v1 - depth - 0.5 : r.v0 + 0.5, cu = (r.u0 + r.u1) / 2;
  const Q = ctx.quad(occ.world(cu, v0 + depth / 2), occ.ax, len, depth);
  ctx.mass('@block', Q, R.range(9.5, 19), R.chance(0.25) ? 'gable' : 'flat', R.pick(['wall_a', 'wall_b', 'wall_c']), back ? [-occ.nv[0], -occ.nv[1]] : occ.nv);
  const cv0 = back ? r.v0 : v0 + depth + 0.5, cv1 = back ? v0 - 0.5 : r.v1;
  if (cv1 - cv0 > 5) court(ctx, occ.rectUV(r.u0, r.u1, cv0, cv1));
}
/** surface parking (the parking_lot model), trees on the leftover strip */
function parking(ctx, r) {
  const { occ } = ctx, p = ctx.fit('parking_lot', r.w - 1, r.d - 1);
  if (!p) return court(ctx, r);
  const cu = r.u0 + 0.5 + p.w / 2, cv = r.v0 + 0.5 + p.d / 2;
  ctx.model('parking_lot', p, occ.world(cu, cv), ctx.R.chance(0.5) ? occ.nv : [-occ.nv[0], -occ.nv[1]]);
  const restU = r.u1 - (r.u0 + 1 + p.w), restV = r.v1 - (r.v0 + 1 + p.d);
  if (restU > 4) court(ctx, occ.rectUV(r.u0 + 1 + p.w, r.u1, r.v0, r.v1));
  else if (restV > 4) court(ctx, occ.rectUV(r.u0, r.u0 + 1 + p.w, r.v0 + 1 + p.d, r.v1));
}
/** a service yard: concrete, dumpsters, pallets, chain-link fence, bins, crates, parked cars, a lamp */
function service(ctx, r) {
  const { R, occ } = ctx;
  ctx.patch('paving', r.c, occ.ax, r.w, r.d, { pattern: 'plain' });
  const hasYard = ctx.has('yard_kit'), ind = ['industrial', 'port'].includes(ctx.lot.zone);
  if (hasYard && r.w >= 6 && r.d >= 6) {
    const fl = r2(Math.min(18, r.w - 1));
    ctx.piece('yard_kit', 'fence', occ.world((r.u0 + r.u1) / 2, r.v1 - 0.5), ctx.rotOf([-occ.nv[0], -occ.nv[1]]), { w: fl, size: fl, variant: ind ? 2 : R.pick([1, 2]) });
    if (r.w >= 5) {
      ctx.piece('yard_kit', 'dumpster', occ.world(r.u0 + 2.4, r.v0 + 1.8), ctx.rotOf(occ.nv), { w: 3.4, d: 2.2, size: 3.4, variant: R.int(0, 3) });
    }
    const np = clamp(Math.floor((r.w - 4) / 4.5), 1, 4);
    for (let i = 0; i < np; i++) {
      if (ind || R.chance(0.5)) {
        const px = r.u0 + 5.5 + i * 4.2;
        if (px + 2 < r.u1) ctx.piece('yard_kit', 'pallets', occ.world(px, r.v0 + 2.2), ctx.rotOf(occ.nv), { w: 3.0, d: 2.2, size: 3.0, variant: R.int(0, 3) });
      }
    }
  }
  const n = clamp(Math.floor((r.w * r.d) / 80), 1, 6);
  for (let i = 0; i < n; i++) {
    const p = occ.world(r.u0 + 1.5 + R() * (r.w - 3), r.v0 + 4.2 + R() * Math.max(0.5, r.d - 7.5)), piece = R.weighted([['crates', 3], ['bin', 3], ['bike_rack', 1]]);
    if (ctx.inside(p) && occ.freeAt(p[0], p[1])) ctx.prop(piece, p, ctx.rotOf(occ.nv));
  }
  for (let i = 0; i < Math.min(3, Math.floor(r.w / 7)); i++) if (R.chance(0.35)) ctx.prop('car', occ.world(r.u0 + 4 + i * 3.2, r.v1 - 3.4), ctx.rotOf(occ.ax));   // nose-in, side by side (a car lies along its X)
  lamp(ctx, occ, occ.world(r.u1 - 1.2, r.v0 + 1.2));
}
/** a low shed / workshop at the back (with loading bay when deep enough), the rest a yard */
function shed(ctx, r) {
  const { R, occ } = ctx;
  const fit = ctx.has('warehouse_shed') && r.w >= 18 && r.d >= 16 ? ctx.fit('warehouse_shed', r.w - 3, r.d - 5) : null;
  if (fit) {
    const vCenter = r.v1 - fit.d / 2 - 0.6;
    ctx.model('warehouse_shed', fit, occ.world((r.u0 + r.u1) / 2, vCenter), [-occ.nv[0], -occ.nv[1]]);
    const restV1 = vCenter - fit.d / 2 - 0.5;
    if (restV1 - r.v0 > 4) service(ctx, occ.rectUV(r.u0, r.u1, r.v0, restV1));
    return;
  }
  const w = clamp(r.w - 4, 10, 26), d = clamp(r.d - 6, 8, 18), cu = (r.u0 + r.u1) / 2, v1 = r.v1 - 0.5;
  ctx.mass('@shed', ctx.quad(occ.world(cu, v1 - d / 2), occ.ax, w, d), R.range(4.5, 6.8), R.chance(0.4) ? 'gable' : 'flat', R.pick(['metal', 'wall_b', 'wall_c']), [-occ.nv[0], -occ.nv[1]]);
  let restV1 = v1 - d - 0.5;
  if (ctx.has('yard_kit') && restV1 - r.v0 >= 6 && w >= 8) {
    const bw = r2(clamp(w * 0.55, 4.5, 10));
    ctx.piece('yard_kit', 'loading_bay', occ.world(cu, restV1 - 1.6), ctx.rotOf([-occ.nv[0], -occ.nv[1]]), { w: bw, d: 3.6, size: bw, variant: R.int(0, 3) });
    restV1 -= 4.2;
  }
  if (restV1 - r.v0 > 4) service(ctx, occ.rectUV(r.u0, r.u1, r.v0, restV1));
}
/** a courtyard garden: paving, a lawn with trees, beds, benches */
function court(ctx, r) {
  const { R, occ } = ctx;
  ctx.patch('paving', r.c, occ.ax, r.w, r.d, { pattern: R.pick(['plain', 'grid', 'border']) });
  if (r.w > 7 && r.d > 7) {
    const lw = r.w - 4, ld = r.d - 4, round = R.chance(0.2) && Math.abs(lw - ld) < 4;
    ctx.patch('lawn', r.c, occ.ax, lw, ld, { lift: LIFT, ...(round ? { shape: 'round' } : {}) });
    const nt = clamp(Math.floor((lw * ld) / 80), 1, 6);
    for (let i = 0; i < nt; i++) ctx.prop('tree', occ.world(r.u0 + 3.5 + R() * (r.w - 7), r.v0 + 3.5 + R() * (r.d - 7)), R() * 360, { scale: 0.85 + R() * 0.35 });
    if (lw > 6 && R.chance(0.6)) ctx.patch('bed', occ.world((r.u0 + r.u1) / 2, r.v0 + 2.6), occ.ax, Math.min(8, lw * 0.6), 1.2, { lift: LIFT + 0.12 });
  }
  const p = occ.world(r.u0 + r.w / 2, r.v0 + 1);
  if (occ.freeAt(p[0], p[1])) ctx.prop('bench', p, ctx.rotOf(occ.nv));
  void bench; void coverFree;
}

/** narrow leftovers behind the fronts (4–10 m wide, ≥ 10 m long): a row of parked cars, a tree strip, a bin yard */
function strips(ctx, g, shops) {
  const { R } = ctx;
  for (let n = 0; n < 12; n++) {
    const rc = g.maxRect({ minI: 2, minJ: 2 }); if (!rc) break;
    const r = g.rect(rc), L = Math.max(r.w, r.d), Wd = Math.min(r.w, r.d); if (L < 10) break;
    g.takeCells(rc);
    const along = r.w >= r.d ? g.ax : g.nv, side = r.w >= r.d ? g.nv : g.ax;
    const P = (t, s) => [r.c[0] + along[0] * t + side[0] * s, r.c[1] + along[1] * t + side[1] * s];
    const kind = Wd >= 5.5 && R.chance(shops ? 0.6 : 0.35) ? 'cars' : R.weighted([['trees', 3], ['bins', shops ? 2 : 1]]);
    if (kind === 'cars') {
      ctx.patch('paving', r.c, along, L - 0.4, Wd - 0.4, { pattern: 'plain' });
      for (let t = -L / 2 + 1.6; t < L / 2 - 1.2; t += 2.8) if (R.chance(0.7)) ctx.prop('car', P(t, 0), ctx.rotOf(along));   // nose-in across the strip
    } else if (kind === 'trees') {
      ctx.patch('lawn', r.c, along, L - 0.6, Wd - 0.6, {});
      const seed = R.seed(), st = R.range(5, 7);
      for (let t = -L / 2 + 2.5; t < L / 2 - 1.5; t += st) ctx.prop('tree', P(t, 0), R() * 360, { seed, scale: Math.min(1, Wd / 6) });
    } else {
      ctx.patch('paving', r.c, along, L - 0.4, Wd - 0.4, { pattern: 'plain' });
      for (let t = -L / 2 + 1.2; t < L / 2 - 1; t += R.range(1.6, 3)) ctx.prop(R.weighted([['bin', 3], ['crates', 2], ['bike_rack', 1]]), P(t, Wd / 2 - 1.1), ctx.rotOf([-side[0], -side[1]]));
    }
  }
}
