import { segDist } from '../blocks/geom.mjs';
const joins = (point, road) => road.line.some((b, i) => i && segDist(point, road.line[i - 1], b) < 0.1);
export function roadsides(l, prop) {
  const strips = (l.landStrips ??= []),
    ends = (l.roadEnds = []);
  const strip = (line, width, color, lift) => strips.push({ line, width, color, lift });
  const [w, d] = l.size_m;
  for (const r of l.roads) {
    const shoulder = r.cls === 'arterial' ? 2.6 : r.walk ? 1.1 : 1.65;
    const radius = r.w / 2 + r.walk + shoulder;
    strip(r.line, radius * 2, '#a79676', -0.075);
    if (!r.walk || r.cls === 'arterial') {
      for (let i = 1; i < r.line.length; i++) {
        const [x, z] = r.line[i - 1],
          [X, Z] = r.line[i],
          len = Math.hypot(X - x, Z - z),
          u = (X - x) / len,
          v = (Z - z) / len;
        if (len < 48) continue;
        for (const side of [-1, 1]) {
          const at = (t, n) => [x + t * u - side * v * n, z + t * v + side * u * n];
          strip([at(12, radius + 0.68), at(len - 12, radius + 0.68)], 1.3, '#687346', -0.084);
          for (let t = 30; t < len - 24; t += 65) {
            const p = at(t, radius - 0.55);
            if (l.roads.some((s) => s !== r && s.line.some((b, k) => k && segDist(p, s.line[k - 1], b) < s.w / 2 + 7)))
              continue;
            prop('bollards', p, (Math.atan2(-v, u) * 180) / Math.PI);
          }
        }
      }
    }
    for (const start of [true, false]) {
      const p = start ? r.line[0] : r.line.at(-1),
        a = start ? r.line[1] : r.line.at(-2);
      const end = { id: r.id, start, at: p };
      ends.push(end);
      if (l.roads.some((s) => s !== r && joins(p, s))) {
        end.type = 'junction';
        continue;
      }
      const [x, z] = p,
        angle = Math.atan2(z - a[1], x - a[0]),
        u = Math.cos(angle),
        v = Math.sin(angle);
      if (Math.abs(x) >= w / 2 - 0.01 || Math.abs(z) >= d / 2 - 0.01) {
        end.type = 'through';
        end.line = [p, [x + 110 * u, z + 110 * v], [x + 248 * u, z + 248 * v]];
        strip(end.line, radius * 2, '#a79676', -0.075);
        strip(end.line, r.w, '#515257', -0.005);
        continue;
      }
      end.type = r.id === 'P15-lane' ? 'yard' : 'turn';
      end.radius = r.w >= 10 ? 16 : 12;
      const offset = end.type === 'yard' ? 2 : Math.sqrt(end.radius ** 2 - (r.w / 2 + r.walk) ** 2) - 0.4;
      end.center = [x + u * offset, z + v * offset];
      const lines = l.terrain.layers.earthworks.lines;
      const match = lines.flatMap((b) => b.line).find((q) => q[0] === x && q[1] === z);
      if (match) {
        const pad = [...end.center, match[2]];
        lines.push({ line: [pad, pad], r: end.radius + 7, blend: 90 });
      }
      for (const side of [-1, 1]) {
        const dist = end.radius + offset + 0.9,
          gap = end.type === 'yard' ? 6.3 : 4;
        prop(
          'fence',
          [x + dist * u - side * gap * v, z + dist * v + side * gap * u],
          90 - (angle * 180) / Math.PI,
          { w: 7.6, variant: 2 },
          'yard_kit',
        );
      }
      prop('lamp', [x - v * (end.radius + 1), z + u * (end.radius + 1)]);
    }
  }
}
