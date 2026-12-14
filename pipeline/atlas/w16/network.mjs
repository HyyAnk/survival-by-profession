import { loadAtlas } from '../lib.mjs';
import { route } from '../atlas-route.mjs';
import { centroid, segDist } from '../blocks/geom.mjs';

// These are roles, not a blanket right-of-way change. The remaining arterials keep their W5 profile.
const trunk = [123, 2, 58, 95];
// Calgate ties Eastside, Midtown and the station to Langwick. Glenwick reaches Stadium District.
const links = [6, 12, 94, 109, 177, 135, 56, 89, 69, 70];
const checks = [
  ['BEL-tower', 'BEL-ferry', 11.83],
  ['BEL-police', 'BEL-park', 6.84],
  ['BEL-park', 'BEL-busdepot', 11.77],
  ['BEL-busdepot', 'BEL-ferry', 16.14],
];

function nearest(roads, point) {
  let best,
    distance = Infinity;
  for (const r of roads)
    for (let i = 1; i < r.line.length; i++) {
      const d = segDist(point, r.line[i - 1], r.line[i]);
      if (d < distance) {
        best = r;
        distance = d;
      }
    }
  return best;
}

const sourceAtlas = loadAtlas();
export function journey(from, to, expected) {
  const { km, note, error, path, roads } = route(from, to, { withPath: true, atlas: sourceAtlas });
  if (error || note || path.length < 2 || (expected && Math.round(km * 100) !== Math.round(expected * 100)))
    throw Error('Atlas route changed: ' + from + ' → ' + to + ' ' + (error || note || km));
  return { from, to, km, roads, path };
}
export function districtAxes(atlas, city, roads, selected) {
  return atlas.cities
    .find((c) => c.id === city)
    .districts.map(({ code, poly }) => {
      const at = centroid(poly),
        { id } = nearest(roads, at);
      if (!selected.has(id)) selected.set(id, 'district');
      return { code, at, id };
    });
}

export function network(atlas, streets) {
  const roads = streets.roads.filter((r) => r.cls === 'arterial' && !r.closed && r.line.length > 1);
  const selected = new Map();
  for (const n of [...trunk, ...links]) {
    const r = roads.find((r) => r.id === 'BEL-S' + n);
    if (!r) throw Error('Missing Bellhaven arterial S' + n);
    selected.set(r.id, trunk.includes(n) ? 'trunk' : 'link');
  }
  const districts = districtAxes(atlas, 'BEL', roads, selected);
  const bridge = atlas.features.find((f) => f.id === 'F-baybridge').line.at(-1);
  const routes = checks.map((args) => journey(...args));
  routes.push(
    journey('BEL-tower', 'BEL-central'),
    journey('BEL-central', bridge.join(',')),
    journey('BEL-tower', 'BEL-busdepot'),
  );
  const corridors = roads
    .filter((r) => selected.has(r.id))
    .map(({ id, name, line }) => ({ id, name, line, role: selected.get(id) }));
  return { corridors, districts, routes };
}

// Fill the gaps between classified roads on the four landmark journeys only.
// These strips are part of the distant scenery and never enter the routing graph.
function approaches({ corridors, routes }) {
  const out = [];
  for (const r of routes) {
    let run;
    for (let i = 1; i < r.path.length; i++) {
      const a = r.path[i - 1],
        b = r.path[i];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (
        corridors.some(({ line }) =>
          line.some(
            (p, j) =>
              j &&
              segDist(mid, line[j - 1], p) < 0.009 &&
              segDist(a, line[j - 1], p) < 0.009 &&
              segDist(b, line[j - 1], p) < 0.009,
          ),
        )
      ) {
        run = null;
        continue;
      }
      if (!run) {
        run = { role: 'access', line: [a] };
        out.push(run);
      }
      run.line.push(b);
    }
  }
  return out;
}
export function localNetwork(plan, layout) {
  const [x, z] = layout.frame.origin_km;
  const local = ([a, b]) => [Math.round((a - x) * 1000), Math.round((b - z) * 1000)];
  const routes = plan.accessRoutes ?? [plan.routes[0], ...plan.routes.slice(4)];
  const streets = [...plan.corridors, ...approaches({ corridors: plan.corridors, routes })].map((r) => ({
    ...r,
    line: r.line.map(local),
  }));
  for (const r of layout.roads) {
    const match = streets.find((s) => s.id === r.id.split('~')[0]);
    if (!match) continue;
    if (
      r.name !== match.name ||
      r.line.some((p) => !match.line.some((q, i) => i && segDist(p, match.line[i - 1], q) <= 1))
    )
      throw Error('Unexpected alignment ' + r.id);
    r.role = match.role;
  }
  return {
    streets,
    districts: plan.districts.map((d) => ({ ...d, at: local(d.at) })),
    routes: plan.routes.map(({ path, ...r }) => r),
  };
}
