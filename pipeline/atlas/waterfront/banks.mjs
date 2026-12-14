import { loadAtlas, pip } from '../lib.mjs';
import { site } from '../draft/site.mjs';
import { regional } from '../w36/regional.mjs';
import { clearance } from '../countryside/clearance.mjs';
import { terrainOf } from './survey.mjs';

export function banks(l) {
  const { T, km, water } = terrainOf(l),
    [ox, oz] = l.frame.origin_km;
  const [w, h] = l.size_m,
    clear = clearance({ ...l, landStrips: [] }),
    edge = [];
  for (const shore of T.shoreLines(...l.frame.box_km)) {
    const line = shore.line.map(([x, z]) => [(x - ox) * 1000, (z - oz) * 1000]);
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        dx = line[i][0] - x,
        dz = line[i][1] - z,
        len = Math.hypot(dx, dz);
      const a = dx / len,
        b = dz / len;
      for (let s = 3; s < len; s += 6) {
        const u = x + s * a,
          v = z + s * b;
        if (Math.abs(u) > w / 2 || Math.abs(v) > h / 2) continue;
        const side = water(u - b * 3, v + a * 3) ? 1 : -1,
          nx = -side * b,
          nz = side * a;
        const wet = water(u + nx * 3, v + nz * 3);
        if (
          !wet ||
          water(u - nx * 3, v - nz * 3) ||
          !clear(u, v, 3) ||
          (l.piers || []).some((p) => pip([u, v], p.poly))
        )
          continue;
        const kind = l.waterside?.reservoir
          ? 'lake'
          : l.waterside
            ? 'marsh'
            : T.urbanNear(...km(u, v))
              ? 'quay'
              : shore.kind === 'sea'
                ? Math.abs(u) > 340 + 65 * Math.sin(v * 0.08)
                  ? 'rock'
                  : 'sand'
                : shore.kind;
        edge.push([u, v, nx, nz, wet.level, kind]);
      }
    }
  }
  l.waterfront.edge = edge;
}
export function coast() {
  const w = loadAtlas(),
    { l, road, finish } = site(w, 'SLT_sandwick', [56.3, 107.8, 57.7, 108.7], 42);
  const pt = (x, d) => [x, -x * 0.25 - d];
  road('sandwick-rim', 'Sandwick Strand', [pt(-700, 119), pt(0, 141), pt(700, 107)], 9, 1.5);
  road('sandwick-access', 'Beach Lane', [pt(0, 141), pt(32, 93), pt(32, 65)], 7, 1);
  l.landStrips = [];
  for (const [off, width, color, lift] of [
    [30, 28, '#bfaa79', -0.052],
    [17, 26, '#e1c794', -0.039],
    [4, 10, '#ae9270', -0.016],
  ]) {
    const line = [];
    for (let x = -690; x <= 690; x += 6)
      line.push(pt(x, off + Math.sin(x * 0.022) * (off / 12) + Math.cos(x * 0.062) * off * 0.055));
    l.landStrips.push({ line, width, color, lift });
  }
  l.landStrips.push({ line: [pt(32, 65), pt(28, 40), pt(4, 22)], width: 3.8, color: '#a6835b', lift: 0.019 });
  l.waterfront = { beach: true };
  regional(l, w);
  const entry = finish();
  banks(l);
  return entry;
}
