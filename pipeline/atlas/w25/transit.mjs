import { currentAtlas } from '../current/catalogue.mjs';
export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const length = (line) => line.slice(1).reduce((sum, p, i) => sum + distance(p, line[i]), 0);
const berths = {
  'SLT-cruise': [95.6, 94.73],
  'BEL-ferry': [109.7, 92],
  'THW-ferry': [148.6, 102.3],
  'RUR-gullrock': [147.4, 107.47],
  'RUR-pelican': [153.5, 105.65],
};
const lines = [
  [
    'SLT-cruise',
    'BEL-ferry',
    [
      [97.6, 96],
      [102, 96.2],
      [104, 94],
    ],
  ],
  ['THW-ferry', 'RUR-gullrock', []],
  ['THW-ferry', 'RUR-pelican', []],
];
export function leg(mode, name, line, speed, wait = 0) {
  const km = length(line);
  return { mode, name, line, km, minutes: (km * 60) / speed + wait, wait };
}
export function rail(a, b, atlas = currentAtlas()) {
  const passenger = atlas.rail.find((r) => r.id === 'RL1');
  const stations = atlas.landmarks.filter(
    (p) => p.type === 'rail_station' && passenger.line.some((q) => distance(q, p.at) < 1e-6),
  );
  const index = (id) => passenger.line.findIndex((q) => stations.some((p) => p.id === id && distance(q, p.at) < 1e-6));
  const i = index(a),
    j = index(b);
  if (i < 0 || j < 0 || i === j) return null;
  const route = passenger.line.slice(Math.min(i, j), Math.max(i, j) + 1);
  const result = leg('rail', passenger.name, i < j ? route : route.reverse(), 85, 8);
  result.stops = route.flatMap((q) => stations.filter((p) => distance(q, p.at) < 1e-6).map((p) => p.id));
  result.minutes += 2 * Math.max(0, result.stops.length - 2);
  return result;
}
export function ferry(a, b, atlas = currentAtlas()) {
  const find = (id) => atlas.landmarks.find((p) => p.id === id);
  const pair = lines.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
  if (!pair) return null;
  const [x, y, middle] = pair,
    path = [berths[x], ...middle, berths[y]];
  return [
    leg('walk', 'Terminal to berth', [find(a).at, berths[a]], 4),
    leg('ferry', x + ' ↔ ' + y, x === a ? path : path.reverse(), atlas.speeds.boat_kmh, 12),
    leg('walk', 'Landing to destination', [berths[b], find(b).at], 4),
  ].filter((l) => l.km > 0);
}
export const exchanges = { ALD: 'ALD-station', IRV: 'IRV-station', SLT: 'SLT-station', BEL: 'BEL-central' };
export const ports = { SLT: 'SLT-cruise', BEL: 'BEL-ferry', THW: 'THW-ferry' };
