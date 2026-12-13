import { makeSection, offsetPoint, station, widthAt } from '../../../channel/h3/engine/street-section.js';
import { bakeStreets } from '../../../channel/h3/engine/city-streets.js';
import { r2 } from '../blocks/geom.mjs';

const compact = { furniture: 1.6, clear: 2.2, front: 0.7 };
const shop = { furniture: 1.5, clear: 2.15, front: 0.85 };
const works = { furniture: 1.8, clear: 2.2, front: 0.5 };
const promenade = { furniture: 1.9, clear: 3.6, front: 1 };
const plans = {
  IRV_foundry: [
    {
      axes: [112, 1716],
      surface: 'works',
      main: [122, 114, 169, 160],
      median: 2,
      carriageway: 14.8,
      walk: { negative: { furniture: 1.9, clear: 2.7, front: 1 }, positive: works },
    },
  ],
  IRV_station: [{ axes: [171, 76], surface: 'station', main: [74, 83, 94, 104], cross: [64, 66, 82, 84] }],
  IRV_downtown: [{ axes: [70, 484], surface: 'station', main: [92, 96, 115, 119] }],
  KES_narrows: [
    { axes: [5, 108], surface: 'quay', main: [109, 67, 130, 87], cross: [63, 32, 83, 45] },
    { axes: [2, 108], surface: 'quay', main: [29, 121, 48, 153], walk: { negative: compact, positive: promenade } },
  ],
};
export const areas = Object.keys(plans);

function crossing(a, b) {
  for (let i = 1; i < a.line.length; i++)
    for (let j = 1; j < b.line.length; j++) {
      const [x, z] = a.line[i - 1],
        [X, Z] = b.line[j - 1];
      const dx = a.line[i][0] - x,
        dz = a.line[i][1] - z,
        ex = b.line[j][0] - X,
        ez = b.line[j][1] - Z;
      const det = dx * ez - dz * ex;
      if (!det) continue;
      const t = ((X - x) * ez - (Z - z) * ex) / det,
        u = ((X - x) * dz - (Z - z) * dx) / det;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [x + t * dx, z + t * dz];
    }
  throw Error('Missing junction ' + a.id + ' / ' + b.id);
}

function profile(road, origin, extent, plan, other) {
  const median = plan.median ?? 0;
  road.section = makeSection(road, origin, {
    lanes: plan.lanes ?? 4,
    carriageway: plan.carriageway ?? 13,
    median,
    opening: median ? 14 : 0,
    walk: plan.walk ?? { negative: shop, positive: compact },
    plateau: extent.slice(0, 2),
    ends: extent.slice(2),
  });
  road.section.surface = plan.surface;
  if (other) road.section.crossEdge = other.w / 2;
}

// Preserve placement indices. Re-seat fittings only on the selected approach,
// leaving unrelated off-street furniture and the crosswalk mouths alone.
function fitKerb(layout, road) {
  const q = road.section,
    [dx, dz] = q.axis;
  for (const p of layout.place) {
    if (p.lot || p.m !== 'street_kit') continue;
    const s = station(q, p.at),
      u = (p.at[1] - q.origin[1]) * dx - (p.at[0] - q.origin[0]) * dz;
    const side = Math.sign(u),
      w = widthAt(road, s, side);
    if (!w.f || (q.crossEdge != null && Math.abs(s) < q.crossEdge + 5) || Math.abs(u) > road.w / 2) continue;
    const piece = p.p.piece;
    if (piece === 'car') {
      if ((q.median || q.lanes === 6) && Math.abs(u) > 4) p.at = offsetPoint(q, s, side * (w.half - 1.25)).map(r2);
      continue;
    }
    if (Math.abs(u) < 6.5) continue;
    const band = q.walk[side < 0 ? 'negative' : 'positive'];
    const offset = piece === 'bus_stop' ? 1.05 : piece === 'bike_rack' ? 0.68 : band.furniture / 2;
    p.at = offsetPoint(q, s, side * (w.half + offset)).map(r2);
    const face = piece === 'lamp' || piece === 'bus_stop' ? -side : side;
    p.rot = r2((-Math.atan2(dz, dx) * 180) / Math.PI + (face < 0 ? 180 : 0));
  }
}
function pointAt(road, { segment, metres }) {
  const a = road.line[segment],
    b = road.line[segment + 1];
  if (!a || !b) throw Error('Missing straight on ' + road.id);
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!(metres > 0 && metres < length)) throw Error('Station outside ' + road.id);
  return a.map((v, i) => v + ((b[i] - v) * metres) / length);
}
export function applySections(layout, area, sections = plans[area]) {
  const nodes = [];
  for (const plan of sections) {
    const [a, b] = plan.axes.map((id) => layout.roads.find((r) => r.id === layout.city + '-S' + id));
    if (!a || (!b && !plan.station) || (plan.cross && !b)) throw Error('Missing roads in ' + area);
    if (a.section || (plan.cross && b.section)) throw Error('Duplicate profile in ' + area);
    const origin = plan.station ? pointAt(a, plan.station) : crossing(a, b);
    if (b) nodes.push(origin);
    profile(a, origin, plan.main, plan, b);
    fitKerb(layout, a);
    if (plan.cross) {
      profile(b, origin, plan.cross, plan, a);
      fitKerb(layout, b);
      layout.streetscape = { main: a.id, cross: b.id };
    }
  }
  layout.streetscape = { ...layout.streetscape, nodes };
  layout.streets = bakeStreets(layout);
}
