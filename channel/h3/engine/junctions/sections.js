// Local frame. Positive lateral offset is to the right in the XZ map.
export function frames(line) {
  let s = 0;
  return line.map(([x, y, z], i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(i + 1, line.length - 1)];
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      len = Math.hypot(dx, dz);
    if (!len) throw Error('Invalid deck tangent');
    if (i) s += Math.hypot(x - a[0], z - a[2]);
    const point = (u, h, t = 0) => [x + (t * dx - u * dz) / len, y + h, z + (t * dz + u * dx) / len];
    return { x, y, z, s, point, rot: -Math.atan2(dz, dx) };
  });
}
export function batch() {
  const meshes = {},
    colliders = [];
  function quad(slot, a, b, c, d) {
    (meshes[slot] ??= []).push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  function band(slot, a, b, l, r, top, bottom, caps = false) {
    const A = a.point(l, top),
      B = a.point(r, top),
      C = b.point(r, top),
      D = b.point(l, top);
    quad(slot, A, B, C, D);
    if (bottom == null) return;
    const E = a.point(l, bottom),
      F = a.point(r, bottom),
      G = b.point(r, bottom),
      H = b.point(l, bottom);
    quad(slot, H, G, F, E);
    quad(slot, A, D, H, E);
    quad(slot, B, F, G, C);
    if (!caps) return;
    quad(slot, A, E, F, B);
    quad(slot, D, C, G, H);
  }
  function box(slot, f, u, y, w, h, len) {
    const end = (t) => ({ point: (v, l) => f.point(v, l, t) });
    band(slot, end(-len / 2), end(len / 2), u - w / 2, u + w / 2, y + h, y, true);
  }
  return { meshes, colliders, band, box };
}
export function distance(x, z, line) {
  let min = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [a, , b] = line[i - 1],
      [c, , d] = line[i],
      u = c - a,
      v = d - b;
    const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    min = Math.min(min, Math.hypot(x - a - t * u, z - b - t * v));
  }
  return min;
}
