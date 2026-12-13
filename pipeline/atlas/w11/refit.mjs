// Redistribute the existing four corner blocks, keeping the neighbouring curbs,
// building IDs/seeds and floor counts. Reserve the full setback through the taper.
import { area, centroid, footprint, overlap, r2 } from '../blocks/geom.mjs';
import { widthAt, station, offsetPoint, walkProfile } from '../../../channel/h3/engine/street-section.js';
import { meta as shop } from '../../../channel/atlas/kit/models/shopfront_walkup.mjs';
import { meta as office } from '../../../channel/atlas/kit/models/office_midrise.mjs';
import { meta as tower } from '../../../channel/atlas/kit/models/office_tower.mjs';
import { meta as parking } from '../../../channel/atlas/kit/models/parking_lot.mjs';

const models = new Map([shop, office, tower, parking].map((m) => [m.id, m.params]));
const lateral = (q, p) => (p[1] - q.origin[1]) * q.axis[0] - (p[0] - q.origin[0]) * q.axis[1];

function remap(poly, roads) {
  // Solve in the two road normals, which are not quite orthogonal.
  const rows = roads.map((r) => {
    const q = r.section,
      sign = Math.sign(lateral(q, centroid(poly)));
    const distances = poly.map((p) => sign * lateral(q, p));
    const min = Math.min(...distances),
      max = Math.max(...distances);
    if (Math.abs(min - r.w / 2) > 1) throw Error('Unexpected setback along ' + r.id);
    return { q, sign, max, ratio: (max - widthAt(r, 0, sign).edge - 0.12) / (max - min) };
  });
  const [[a, b], [c, d]] = rows.map(({ q }) => [-q.axis[1], q.axis[0]]);
  return (p) => {
    const [u, v] = rows.map(({ q, sign, max, ratio }) => (sign * max - lateral(q, p)) * (1 - ratio));
    return [p[0] + (d * u - b * v) / (a * d - b * c), p[1] + (a * v - c * u) / (a * d - b * c)].map(r2);
  };
}

// Keep model dimensions on their kit grid. Neighbours share the small residual
// displacement where rounding up would otherwise put two walls through one another.
function axes(poly) {
  return poly.map(([x, z], i) => {
    const [u, v] = poly[(i + 1) % poly.length],
      len = Math.hypot(u - x, v - z);
    return [(z - v) / len, (u - x) / len];
  });
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

function separate(A, B) {
  let best = Infinity,
    axis;
  for (const n of [...A.axes, ...B.axes]) {
    const a = A.ring.map((p) => dot(p, n)),
      b = B.ring.map((p) => dot(p, n));
    const gap = Math.max(...a) - Math.min(...b);
    if (gap <= 0) return;
    if (gap < best) {
      best = gap;
      axis = n;
    }
  }
  const step = (best + 0.015) / (B.model ? 2 : 1);
  move(A, axis, -step);
  if (B.model) move(B, axis, step);
}

function move(body, n, t) {
  for (const p of [body.model.at, ...body.ring]) {
    p[0] += t * n[0];
    p[1] += t * n[1];
  }
}

function fit(buildings, lot, taken, retries = 1) {
  const walls = axes(lot.poly);
  const fixed = taken.map((ring) => ({ ring, axes: axes(ring) }));
  const bodies = buildings.map((model) => {
    const ring = footprint(model.at, model.rot, model.p.w, model.p.d);
    return { model, ring, axes: axes(ring) };
  });
  const all = [...bodies, ...fixed];
  for (let pass = 0; pass < 120; pass++) {
    for (const [i, body] of bodies.entries()) {
      for (let j = i + 1; j < all.length; j++) separate(body, all[j]);
      for (const [j, n] of walls.entries()) {
        const inset = Math.min(...body.ring.map((p) => dot(p, n))) - dot(lot.poly[j], n);
        if (inset < 0.015) move(body, n, 0.015 - inset);
      }
    }
    if (bodies.every((b, i) => all.slice(i + 1).every((o) => !overlap(b.ring, o.ring, 0.001)))) {
      for (const b of bodies) b.model.at = b.model.at.map(r2);
      return;
    }
  }
  // A tighter block can lose less than a metre at a shared back wall. Only
  // step down a conflicting model, and never below the kit's depth limit.
  const conflict = bodies.find((b, i) => {
    const spec = models.get(b.model.m).d;
    return b.model.p.d - spec.step >= spec.min && all.slice(i + 1).some((o) => overlap(b.ring, o.ring, 0.001));
  });
  if (retries && conflict) {
    conflict.model.p.d -= models.get(conflict.model.m).d.step;
    return fit(buildings, lot, taken, retries - 1);
  }
  throw Error(
    'Cannot fit ' +
      lot.id +
      ' · ' +
      bodies.filter((b, i) => all.slice(i + 1).some((o) => overlap(b.ring, o.ring, 0.001))).map((b) => b.model.p.seed),
  );
}

export function refitLot(layout, lot, roads) {
  const old = lot.poly,
    map = remap(old, roads);
  lot.poly = old.map(map);
  const taken = [];
  for (const m of layout.mass.filter((m) => m.lot === lot.id)) {
    const mid = map(centroid(m.poly));
    m.poly = m.poly.map(map).map((p) => p.map((x, i) => r2(mid[i] + (x - mid[i]) * 0.9)));
    taken.push(m.poly);
  }
  const parts = layout.place.filter((p) => p.lot === lot.id);
  for (const p of parts) {
    const pos = p.at;
    p.at = map(pos);
    if (p.m === 'ground_kit' || !p.prop) {
      const [a, b, , d] = footprint(pos, p.rot, p.p.w, p.p.d).map(map);
      const snap = (x, key) => {
        if (p.prop) return r2(x);
        const spec = models.get(p.m)?.[key];
        if (!spec) throw Error(lot.id + ' · unexpected W5 model ' + p.m + ' · check the approved downtown baseline');
        return Math.max(spec.min, Math.floor((x + 0.55) / spec.step) * spec.step);
      };
      p.p.w = snap(Math.hypot(a[0] - b[0], a[1] - b[1]), 'w');
      p.p.d = snap(Math.hypot(a[0] - d[0], a[1] - d[1]), 'd');
    }
  }
  const buildings = parts.filter((p) => !p.prop);
  fit(buildings, lot, taken);
  return {
    id: lot.id,
    old,
    poly: lot.poly,
    count: buildings.length,
    reservedM2: r2(Math.abs(area(old)) - Math.abs(area(lot.poly))),
  };
}

export function alignStreetProps(layout, roads) {
  let moved = 0,
    removed = 0;
  layout.place = layout.place.filter((p) => {
    if (p.lot || p.m !== 'street_kit' || p.p.piece === 'car') return true;
    for (const road of roads) {
      const q = road.section,
        s = station(q, p.at),
        u = lateral(q, p.at),
        w = widthAt(road, s);
      if (!w.f || Math.abs(u) > road.w / 2) continue;
      const other = roads.find((r) => r !== road);
      if (other && Math.abs(s) < widthAt(other, 0).maxEdge + 7) {
        removed++;
        return false;
      }
      const band = walkProfile(q.walk, u);
      let setback = Math.max(0.85, Math.abs(u) - (road.w / 2 - road.walk));
      if (band) {
        const side = Math.sign(u);
        setback = band.furniture / 2;
        const yaw = (-Math.atan2(q.axis[1], q.axis[0]) * 180) / Math.PI;
        // Keep the longest dimension parallel to the kerb. Benches face pedestrians.
        p.rot = r2(yaw + (side < 0 ? 180 : 0));
        if (p.p.piece === 'bike_rack') setback = Math.max(0.68, setback - 0.32);
        if (p.p.piece === 'tree' && band.furniture < 1.65) {
          p.p.scale = 0.92;
          p.treeGrate = true;
        }
        if (p.p.piece === 'newsstand') setback = 0.88; // 1.1 m counter toward the walk
        if (p.p.piece === 'bus_stop') {
          p.rot = r2(yaw + (side > 0 ? 180 : 0)); // shelter faces the kerb
          setback = 1.1;
        }
      }
      p.at = offsetPoint(q, s, Math.sign(u) * (w.half + setback)).map(r2);
      moved++;
      break;
    }
    return true;
  });
  return { moved, removed };
}
