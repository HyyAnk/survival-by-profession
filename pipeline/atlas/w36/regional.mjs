import { settlements } from '../w32/settlements.mjs';
import { segDist } from '../blocks/geom.mjs';
export function regional(l, world) {
  const [ox, oz] = l.frame.origin_km,
    local = ([x, z]) => [Math.round((x - ox) * 1000), Math.round((z - oz) * 1000)],
    reach = 24500;
  const roads = [];
  for (const r of world.roads) {
    if (!r.line.some((p, i) => i && segDist([ox, oz], r.line[i - 1], p) < reach / 1000)) continue;
    const w =
      l.roads.find((s) => s.id === r.id)?.w ??
      (r.id === 'R1' ? 20 : r.id === 'R9' ? 14 : r.class === 'freeway' ? 21 : 10);
    roads.push({ id: r.id, line: r.line.map(local), w });
  }
  if (l.draft.landmark === 'ALD-dam')
    roads.push({
      id: 'R31-spur',
      line: [[-490, 600], [-500, 1020], local(world.roads.find((r) => r.id === 'R31').line.at(-1))],
      w: 12,
    });
  if (l.draft.landmark === 'KES-refuge')
    roads.push({
      id: 'Flats loop',
      w: 8,
      line: [
        [-650, 0],
        [-980, 0],
        [-1140, -70],
        [-1240, -290],
        [-1270, -640],
        [-1000, -990],
        [-510, -1180],
        [320, -1110],
        [870, -850],
        [1160, -540],
        [1200, -270],
        [1040, -55],
        [919, 0],
        [650, 0],
      ],
    });
  const villages = settlements(world)
    .map(({ id, at, bearing, tier }) => ({ id, at: local(at), bearing, tier }))
    .filter(
      ({ at: [x, z] }) =>
        Math.hypot(x, z) < reach && (Math.abs(x) > l.size_m[0] / 2 + 320 || Math.abs(z) > l.size_m[1] / 2 + 320),
    );
  l.regional = { roads, villages, reach };
}
