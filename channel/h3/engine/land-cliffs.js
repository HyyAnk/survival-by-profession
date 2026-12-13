// A cross-section along natural east-coast segments. Use a narrow talus shelf,
// a broken rock face and a cap that sinks back into the rendered terrain.
export function coastalCliffs({ T, origin, size, field, surface, reach }) {
  const pos = [],
    col = [],
    idx = [];
  if (origin[0] + reach < 147 || origin[1] + reach < 99) return { pos, col, idx };
  const lines = T.shoreLines(origin[0] - reach, origin[1] - reach, origin[0] + reach, origin[1] + reach);
  for (const { kind, line } of lines) {
    if (kind !== "sea") continue;
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1],
        b = line[k],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz);
      if (!length || Math.max(a[0], b[0]) < 147) continue;
      const n = Math.ceil((length * 1000) / 24);
      let last = null;
      for (let i = 0; i <= n; i++) {
        const x = a[0] + (dx * i) / n,
          z = a[1] + (dz * i) / n;
        const X = (x - origin[0]) * 1000,
          Z = (z - origin[1]) * 1000;
        const margin = Math.max(Math.abs(X) - size[0] / 2, Math.abs(Z) - size[1] / 2);
        if (x < 147 || z < 99 || z > 104 || margin < 450 || margin > reach * 1000 || T.urbanNear(x, z)) {
          last = null;
          continue;
        }
        const sign = T.isSea(x + (dz / length) * 0.04, z - (dx / length) * 0.04) ? -1 : 1;
        const nx = (sign * dz) / length,
          nz = (-sign * dx) / length;
        const f = field(x, z),
          variation = field(x * 8, z * 8);
        const H = (16 + f * 67) * (0.76 + 0.35 * variation) * Math.min(1, (x - 147) * 2);
        const start = pos.length / 3;
        const shelf = Math.pow(field(x * 3, z * 3), 2) * 47;
        const profile = [
          [-12 - shelf, -5, 0.38],
          [-shelf, 2 + variation * 3, 0.68],
          [1 - shelf * 0.7, H * (0.21 + variation * 0.13), 0.39],
          [7 + variation * 6 - shelf * 0.6, H * 0.57, 0.61],
          [15 + variation * 9, H * 0.92, 0.79],
          [26, H, 1],
          [72, H * 0.72, 1],
          [156, -3, 1],
        ];
        for (const [d, h, tint] of profile) {
          const px = X + nx * d,
            pz = Z + nz * d;
          pos.push(px, surface(px, pz, 0) + h, pz);
          const base = d >= 26 ? [0.095, 0.2, 0.093] : [0.255, 0.242, 0.215];
          for (const c of base) col.push(c * tint * (0.72 + variation * 0.49));
        }
        if (last !== null)
          for (let j = 0; j < profile.length - 1; j++) {
            const p = last + j,
              q = start + j;
            if (sign > 0) idx.push(p, q, p + 1, p + 1, q, q + 1);
            else idx.push(p, p + 1, q, p + 1, q + 1, q);
          }
        last = start;
      }
    }
  }
  return { pos, col, idx };
}
