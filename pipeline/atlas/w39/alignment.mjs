// Survey kilometres become layout metres. Coordinate order is [east, elevation, south].
export function axes({ bearing, angle, height }) {
  const a = bearing + angle + (Math.sin(angle) < 0 ? Math.PI : 0);
  return (x, z, y = 0) => [
    x * Math.cos(bearing) + z * Math.cos(a),
    height + y,
    x * Math.sin(bearing) + z * Math.sin(a),
  ];
}
export const run = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]);
export function stations(points) {
  let length = 0;
  return points.map((p, i) => {
    if (p.length !== 3 || !p.every(Number.isFinite)) throw Error('Invalid XYZ');
    if (i) {
      const d = run(points[i - 1], p);
      if (d < 1e-5) throw Error('Degenerate alignment');
      length += d;
    }
    return length;
  });
}
export function checkGrade(points) {
  const s = stations(points);
  if (s.length < 2) throw Error('Empty alignment');
  let peak = 0;
  for (let i = 1; i < s.length; i++)
    peak = Math.max(peak, Math.abs(points[i][1] - points[i - 1][1]) / (s[i] - s[i - 1]));
  if (peak > 0.060001) throw Error('Excess grade ' + peak);
  return peak;
}
export function curve(control, crest) {
  const [a, b, c, d] = control,
    count = Math.ceil((3 * Math.max(run(a, b), run(b, c), run(c, d))) / 6);
  if (!count) throw Error('Empty alignment');
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count,
      u = 1 - t;
    return a.map((v, k) => v * u ** 3 + 3 * b[k] * u * u * t + 3 * c[k] * u * t * t + d[k] * t ** 3);
  });
  const s = stations(points),
    end = s.at(-1);
  const rise = crest - a[1],
    fall = crest - d[1],
    top = (end * Math.abs(rise)) / (Math.abs(rise) + Math.abs(fall) || 1);
  for (const [i, p] of points.entries()) {
    const up = s[i] < top,
      t = up ? s[i] / top : (end - s[i]) / (end - top || 1);
    p[1] = (up ? a[1] : d[1]) + (up ? rise : fall) * t * t * (3 - 2 * t);
  }
  points[0] = a;
  points[count] = d;
  checkGrade(points);
  return points;
}
export function crossingGaps(a, b) {
  const gaps = [];
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) {
      const p = a[i - 1],
        q = b[j - 1],
        v = a[i].map((n, k) => n - p[k]),
        w = b[j].map((n, k) => n - q[k]);
      const det = v[0] * w[2] - v[2] * w[0];
      if (Math.abs(det) < 1e-8) continue;
      const x = q[0] - p[0],
        z = q[2] - p[2],
        t = (x * w[2] - z * w[0]) / det,
        u = (x * v[2] - z * v[0]) / det;
      if (t >= 0 && u >= 0 && t <= 1 && u <= 1) gaps.push(Math.abs(p[1] + t * v[1] - q[1] - u * w[1]));
    }
  return gaps;
}
