import { journey } from '../w16/network.mjs';

// Only the urban approaches are painted by the horizon renderer. Bridge decks
// and the regional expressway keep their own geometry and materials.
const links = {
  IRV: { trunk: [112, 73, 76, 171], link: [12, 13, 14, 16, 18, 64, 70, 71, 72, 74, 87, 140, 141, 148, 182, 186, 225] },
  KES: { trunk: [2, 5, 108], link: [6, 8, 46, 54, 58, 60, 61, 92, 96, 100, 105] },
};
function routes(city, atlas) {
  if (city === 'IRV')
    return [
      journey('IRV-steel', 'IRV-station', 14),
      journey('IRV-station', 'IRV-hall', 5.22),
      journey('IRV-station', 'IRV-yard', 10.04),
      journey('IRV-hall', 'IRV-steel', 15.59),
    ];
  const bridge = atlas.features.find((f) => f.id === 'F-narrows');
  if (!bridge?.carries.includes('road')) throw Error('Missing Narrows road crossing');
  const [north, south] = bridge.line.map((p) => p.join(','));
  return [
    journey('KES-ballpark', north, 10.47),
    journey('KES-freight', north, 12.73),
    journey('KES-oilterminal', north, 13.61),
    journey(north, south, 4.7),
  ];
}
export function cityNetwork(city, atlas, streets) {
  const { trunk, link } = links[city];
  const corridors = [...trunk, ...link].map((n) => {
    const id = city + '-S' + n,
      r = streets.roads.find((p) => p.id === id);
    if (!r || r.closed || r.cls !== 'arterial' || r.line.length < 2) throw Error('Missing open arterial ' + id);
    return { id, name: r.name, line: r.line, role: trunk.includes(n) ? 'trunk' : 'link' };
  });
  const checks = routes(city, atlas);
  const expressway = city === 'KES' ? streets.roads.find((r) => r.id === 'KES-S0' && !r.closed)?.line : null;
  if (city === 'KES' && !expressway?.length) throw Error('Missing Bay Expressway');
  return { expressway, corridors, districts: [], routes: checks, accessRoutes: city === 'IRV' ? checks : [checks[0]] };
}
