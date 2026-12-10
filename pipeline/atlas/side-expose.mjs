// Smart side-wall exposure pass for City Kit layouts (city-layout.mjs + W5 blocks.mjs).
// Detects for each placed building whether its +X / -X side faces a street (corner / corner_l)
// or open space such as an alley >= 2.2 m, parking lot, plaza, or yard (open_r / open_l),
// while keeping touching party walls blank.
import { footprint, inside, overlap } from './blocks/geom.mjs';

const OPEN_MODELS = new Set([
  'parking_lot', 'pocket_park', 'ground_kit', 'plaza_kit', 'park_kit',
  'yard_kit', 'street_kit', 'tree_kit', 'vehicle_parked_kit',
]);

function bboxOf(poly) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of poly) {
    if (x < x0) x0 = x;
    if (z < z0) z0 = z;
    if (x > x1) x1 = x;
    if (z > z1) z1 = z;
  }
  return [x0, z0, x1, z1];
}

export function applySideExposure({ place, mass, LIB, onStreet }) {
  const CELL = 60;
  const grid = new Map();
  const addBlocker = (poly, ref) => {
    const bb = bboxOf(poly);
    const b = { poly, bb, ref };
    for (let gx = Math.floor(bb[0] / CELL); gx <= Math.floor(bb[2] / CELL); gx++) {
      for (let gz = Math.floor(bb[1] / CELL); gz <= Math.floor(bb[3] / CELL); gz++) {
        const key = `${gx},${gz}`;
        let list = grid.get(key);
        if (!list) grid.set(key, list = []);
        list.push(b);
      }
    }
  };

  for (const ms of mass) addBlocker(ms.poly, ms);
  for (const pl of place) {
    if (pl.prop || OPEN_MODELS.has(pl.m)) continue;
    const meta = LIB[pl.m];
    if (!meta) continue;
    const w = meta.footprint ? meta.footprint[0] : (pl.p?.w ?? meta.defaults?.w);
    const d = meta.footprint ? meta.footprint[1] : (pl.p?.d ?? meta.defaults?.d);
    if (!w || !d) continue;
    addBlocker(footprint(pl.at, pl.rot || 0, w, d), pl);
  }

  const nearby = (bb) => {
    const seen = new Set(), out = [];
    for (let gx = Math.floor(bb[0] / CELL); gx <= Math.floor(bb[2] / CELL); gx++) {
      for (let gz = Math.floor(bb[1] / CELL); gz <= Math.floor(bb[3] / CELL); gz++) {
        for (const b of grid.get(`${gx},${gz}`) || []) {
          if (!seen.has(b)) { seen.add(b); out.push(b); }
        }
      }
    }
    return out;
  };

  const stats = { corner: 0, corner_l: 0, open_r: 0, open_l: 0 };

  for (const pl of place) {
    if (pl.prop) continue;
    const P = LIB[pl.m]?.params;
    if (!P || !(P.corner || P.corner_l || P.open_r || P.open_l)) continue;
    const meta = LIB[pl.m];
    const w = pl.p?.w ?? meta.defaults?.w ?? 10;
    const d = pl.p?.d ?? meta.defaults?.d ?? 10;
    const th = ((pl.rot || 0) * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
    const toWorld = (lx, lz) => [pl.at[0] + lx * c + lz * s, pl.at[1] - lx * s + lz * c];

    for (const dir of [1, -1]) {
      const xA = dir * (w / 2 + 0.25), xB = dir * (w / 2 + 1.45), zSpan = d * 0.42;
      const probe = [
        toWorld(xA, -zSpan), toWorld(xB, -zSpan),
        toWorld(xB, zSpan), toWorld(xA, zSpan),
      ];
      const pbb = bboxOf(probe);
      let blocked = false;
      const blockers = nearby(pbb);
      for (const b of blockers) {
        if (b.ref === pl) continue;
        if (b.bb[2] < pbb[0] || b.bb[0] > pbb[2] || b.bb[3] < pbb[1] || b.bb[1] > pbb[3]) continue;
        if (overlap(probe, b.poly, 0.05)) { blocked = true; break; }
      }

      let streetHits = 0;
      if (onStreet && !blocked) {
        for (const dist of [1.8, 4.0, 6.5]) {
          for (const zf of [-0.25, 0, 0.25]) {
            const pt = toWorld(dir * (w / 2 + dist), d * zf);
            if (onStreet(pt[0], pt[1]) && !blockers.some((b) => b.ref !== pl && inside(pt, b.poly))) streetHits++;
          }
        }
      }

      const isStreet = !blocked && streetHits >= 2;
      const isOpen = !blocked;
      pl.p = pl.p || {};
      if (dir === 1) {
        if (P.corner) {
          if (isStreet) { pl.p.corner = true; stats.corner++; }
          else if (pl.p.corner) pl.p.corner = false;
        }
        if (P.open_r) {
          if (!isStreet && isOpen) { pl.p.open_r = true; stats.open_r++; }
          else if (pl.p.open_r) pl.p.open_r = false;
        }
      } else {
        if (P.corner_l) {
          if (isStreet) { pl.p.corner_l = true; stats.corner_l++; }
          else if (pl.p.corner_l) pl.p.corner_l = false;
        }
        if (P.open_l) {
          if (!isStreet && isOpen) { pl.p.open_l = true; stats.open_l++; }
          else if (pl.p.open_l) pl.p.open_l = false;
        }
      }
    }
  }
  return stats;
}
