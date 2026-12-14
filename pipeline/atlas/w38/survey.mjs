import { distPolyEdge, pip } from '../lib.mjs';
import { read } from '../draft/publish.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';

const sub = ([a, b], [x, z]) => [a - x, b - z];
const cross = ([a, b], [x, z]) => a * z - b * x;
export function* crossings(a, b) {
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) {
      const p = a[i - 1],
        q = b[j - 1],
        u = sub(a[i], p),
        v = sub(b[j], q),
        d = cross(u, v);
      if (!d) continue;
      const t = cross(sub(q, p), v) / d,
        s = cross(sub(q, p), u) / d;
      if (t < 0 || s < 0 || t > 1 || s > 1) continue;
      const bearing = ([x, z]) => Math.atan2(z, x);
      yield { at: p.map((x, k) => x + t * u[k]), bearing: bearing(u), angle: bearing(v) - bearing(u) };
    }
}
export function survey(world, locked) {
  const terrain = createTerrain(world.terrain),
    lots = read('.', 'lots').lots.filter((l) => locked.has(l.id));
  return (city, indices) => {
    const roads = read('streets', city).roads.filter((r) => ['freeway', 'arterial'].includes(r.cls)),
      result = [];
    for (const a of roads.filter((r) => indices.includes(r.id)))
      for (const b of roads) {
        if (a === b) continue;
        for (const hit of crossings(a.line, b.line)) {
          const { at, angle } = hit;
          if (Math.abs(Math.sin(angle)) < 0.65) continue;
          const margin = Math.min(...lots.map((l) => (pip(at, l.poly) ? 0 : distPolyEdge(at, l.poly))));
          if (margin < 0.14) continue;
          const samples = [
            [0, 0],
            [0.16, 0],
            [-0.16, 0],
            [0, 0.16],
            [0, -0.16],
          ].map(([dx, dz]) => [at[0] + dx, at[1] + dz]);
          if (samples.some((p) => terrain.waterAt(...p))) continue;
          const hs = samples.map((p) => terrain.heightAt(...p));
          result.push({
            ...hit,
            city,
            roads: [a.id, b.id],
            names: [a.name, b.name],
            height: hs[0],
            relief: Math.max(...hs) - Math.min(...hs),
            margin,
          });
        }
      }
    return result;
  };
}
