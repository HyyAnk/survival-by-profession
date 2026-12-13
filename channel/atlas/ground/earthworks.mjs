// Surveyed centre lines in local metres. A point pair of equal height can also form a terrace.
export function earthworks({ origin, lines }) {
  const segments = lines.flatMap(({ line, r, blend }) =>
    line.slice(1).map(([X, Z, Y], i) => {
      const [x, z, y] = line[i],
        dx = X - x,
        dz = Z - z,
        b = r + blend;
      return {
        x,
        z,
        y,
        dx,
        dz,
        dy: Y - y,
        den: dx * dx + dz * dz || 1,
        r,
        blend,
        x0: Math.min(x, X) - b,
        x1: Math.max(x, X) + b,
        z0: Math.min(z, Z) - b,
        z1: Math.max(z, Z) + b,
      };
    }),
  );
  return (east, south, h) => {
    const x = 1000 * (east - origin[0]),
      z = 1000 * (south - origin[1]);
    let weighted = 0,
      total = 0;
    let best = 1,
      level = h;
    for (const s of segments) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      const u = x - s.x,
        v = z - s.z,
        k = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) / s.den));
      const dist = (Math.hypot(u - s.dx * k, v - s.dz * k) - s.r) / s.blend;
      if (dist > 0 && dist < 1) {
        const weight = ((1 - dist) / dist) ** 2;
        total += weight;
        weighted += weight * (s.y + k * s.dy);
      }
      if (dist < best) {
        best = dist;
        level = s.y + k * s.dy;
      }
    }
    if (best > 0 && total > 0) level = weighted / total;
    const f = Math.max(0, best);
    return level + (h - level) * f * f * (3 - 2 * f);
  };
}
