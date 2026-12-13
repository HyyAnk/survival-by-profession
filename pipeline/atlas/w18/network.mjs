import { journey, districtAxes } from '../w16/network.mjs';

// Only select open surveyed arterials. Route checks also pick up connecting
// streets outside the five detailed crops.
const trunks = { ALD: [3, 62, 136, 191, 219], SLT: [6, 7, 67, 68, 69, 70, 75, 141, 151], THW: [5, 50, 51, 80] };
const links = { ALD: [94, 95, 96, 192], SLT: [13, 20, 63, 66, 93], THW: [] };

function itineraries(city, atlas) {
  if (city === 'ALD')
    return [
      journey('ALD-station', 'ALD-hall', 7.23),
      journey('ALD-hall', 'ALD-college', 9.26),
      journey('ALD-castle', 'ALD-dam', 16.78),
      journey('ALD-dam', 'ALD-station', 18.2),
    ];
  if (city === 'SLT')
    return [
      journey('SLT-station', 'SLT-hall', 4.2),
      journey('SLT-hall', 'SLT-port', 7.88),
      journey('SLT-port', 'SLT-cruise', 10.6),
      journey('SLT-cruise', 'SLT-station', 10.04),
    ];
  const bridge = atlas.features.find((f) => f.id === 'F-eastchannel');
  if (!bridge?.carries.includes('road')) throw Error('Missing East Channel road crossing');
  const east = bridge.line.at(-1).join(',');
  return [
    journey(east, 'THW-ferry', 15.51),
    journey('THW-ferry', 'THW-logport', 5.71),
    journey('THW-logport', 'THW-papermill', 5.91),
    journey('THW-papermill', east, 10.54),
  ];
}
export function network(city, atlas, streets) {
  const roads = streets.roads.filter((r) => !r.closed && r.cls === 'arterial' && r.line.length > 1);
  const selected = new Map();
  for (const n of [...trunks[city], ...links[city]]) {
    const id = city + '-S' + n;
    if (!roads.some((r) => r.id === id)) throw Error('Missing open arterial ' + id);
    selected.set(id, trunks[city].includes(n) ? 'trunk' : 'link');
  }
  const routes = itineraries(city, atlas);
  const names = new Set(routes.flatMap((r) => r.roads));
  for (const r of roads) if (names.has(r.name) && !selected.has(r.id)) selected.set(r.id, 'link');
  const districts = districtAxes(atlas, city, roads, selected);
  const corridors = roads
    .filter((r) => selected.has(r.id))
    .map(({ id, name, line }) => ({ id, name, line, role: selected.get(id) }));
  return { routes, accessRoutes: routes, corridors, districts };
}
