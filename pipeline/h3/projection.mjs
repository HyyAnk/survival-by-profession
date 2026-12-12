const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A point in the 16:9 frame: x, y in -1…1 at the edges; kx / ky = frame units per metre at that depth (null behind). */
export function project(cam, p) {
  const f = norm(sub(cam.look, cam.pos));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const d = sub(p, cam.pos);
  const z = dot(d, f);
  if (z < 0.1) return null;
  const tv = Math.tan((cam.fov * Math.PI) / 360);
  return { x: dot(d, r) / (z * tv * (16 / 9)), y: dot(d, u) / (z * tv), kx: 1 / (z * tv * (16 / 9)), ky: 1 / (z * tv), z };
}
