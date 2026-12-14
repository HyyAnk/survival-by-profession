// Keep roads, pads and plots open. Only the rural survey uses this mask.
import { segDist } from '../blocks/geom.mjs';
export function clearance(l) {
  const cells = new Map(),
    key = (x, z) => Math.floor(x / 64) * 100000 + Math.floor(z / 64);
  function add(x, z, u, v, hit) {
    for (let i = Math.floor((x - 16) / 64); i <= Math.floor((u + 16) / 64); i++)
      for (let j = Math.floor((z - 16) / 64); j <= Math.floor((v + 16) / 64); j++) {
        const k = i * 100000 + j;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(hit);
      }
  }
  function strip(line, r) {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i];
      add(
        Math.min(a[0], b[0]) - r,
        Math.min(a[1], b[1]) - r,
        Math.max(a[0], b[0]) + r,
        Math.max(a[1], b[1]) + r,
        (x, z, d) => segDist([x, z], a, b) <= r + d,
      );
    }
  }
  for (const band of l.works ?? []) strip(band.line, band.width / 2);
  for (const r of l.roads) strip(r.line, r.w / 2 + 2);
  for (const e of l.roadEnds ?? []) if (e.center) strip([e.center, e.center], e.radius + 1);
  for (const s of l.landStrips ?? []) strip(s.line, s.width / 2 + 0.5);
  for (const f of l.fields ?? [])
    add(
      f.x,
      f.z,
      f.x + f.w,
      f.z + f.d,
      (x, z, d) => x >= f.x - d && x <= f.x + f.w + d && z >= f.z - d && z <= f.z + f.d + d,
    );
  for (const p of l.place) {
    const [x, z] = p.at,
      r = Math.hypot(p.p.w ?? 2, p.p.d ?? 2) / 2 + (p.prop ? 1 : 4);
    add(x - r, z - r, x + r, z + r, (u, v, d) => Math.hypot(u - x, v - z) <= r + d);
  }
  return (x, z, r = 0) => !cells.get(key(x, z))?.some((f) => f(x, z, r));
}
export function filterLand(l, T, data, stride) {
  const clear = clearance(l),
    [ox, oz] = l.frame.origin_km;
  let n = 0;
  for (let i = 0; i < data.n; i++) {
    const x = data.pos[i * 3],
      z = data.pos[i * 3 + 2],
      r = data.attr[i * stride + 1] * (stride === 4 ? 0.25 : 0.07);
    if (
      Math.abs(x) < l.size_m[0] / 2 + 425 &&
      Math.abs(z) < l.size_m[1] / 2 + 425 &&
      (!clear(x, z, r) || T.waterAt(ox + x / 1000, oz + z / 1000))
    )
      continue;
    if (n !== i) {
      data.pos.copyWithin(3 * n, 3 * i, 3 * i + 3);
      data.attr.copyWithin(stride * n, stride * i, stride * (i + 1));
    }
    n++;
  }
  return { ...data, n, pos: data.pos.slice(0, 3 * n), attr: data.attr.slice(0, stride * n) };
}
