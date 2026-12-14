import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';

export function terrainOf(l) {
  const a = l.terrain,
    [ox, oz] = l.frame.origin_km;
  const T = createTerrain(a.layers, { seed: a.seed, urban: a.urban, W: a.region_km[0], H: a.region_km[1] });
  const km = (x, z) => [ox + x / 1000, oz + z / 1000];
  return { water: (x, z) => T.waterAt(...km(x, z)), height: (x, z) => T.heightAt(...km(x, z)), T, km };
}
export function* samples(line, step = 1) {
  if (!(step > 0) || line.length < 2 || line.some((p) => p.length !== 2 || !p.every(Number.isFinite)))
    throw Error('Invalid road survey');
  yield line[0];
  for (let k = 1; k < line.length; k++) {
    const [x, z] = line[k - 1],
      dx = line[k][0] - x,
      dz = line[k][1] - z,
      n = Math.ceil(Math.hypot(dx, dz) / step);
    for (let j = 1; j <= n; j++) yield [x + (dx * j) / n, z + (dz * j) / n];
  }
}
export function rootProfile({ poly: [a, b], dir: [dx, dz] }, water) {
  return Array.from({ length: 41 }, (_, i) => {
    const x = a[0] + ((b[0] - a[0]) * i) / 40,
      z = a[1] + ((b[1] - a[1]) * i) / 40;
    for (let d = 0; d <= 500; d++) if (!water(x - d * dx, z - d * dz)) return d;
    throw Error('No land within 500 m of pier ' + [x, z]);
  });
}
export function survey(l) {
  const { water } = terrainOf(l),
    crossings = [],
    ends = [];
  for (const r of l.roads) {
    const line = r.id === l.bridgeApproach?.road ? [...r.line, l.bridgeApproach.join] : r.line;
    let start = null,
      prev;
    for (const q of samples(line, 5)) {
      if (water(...q)) start ??= q;
      else if (start) {
        crossings.push({ road: r.id, start, end: prev });
        start = null;
      }
      prev = q;
    }
    if (start) crossings.push({ road: r.id, start, end: prev });
    for (const q of [line[0], line.at(-1)])
      if (water(...q)) ends.push({ road: r.id, at: q, tie: r.id === l.bridgeApproach?.road });
  }
  const piers = (l.piers ?? []).map((p) => {
    const gaps = rootProfile(p, water);
    return { id: p.id, at: p.poly[0], min: Math.min(...gaps), max: Math.max(...gaps) };
  });
  return { roads: l.roads.length, crossings, ends, piers };
}
