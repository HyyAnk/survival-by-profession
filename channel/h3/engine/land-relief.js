// Render-only mountain ridges in atlas coordinates. Physics and the frozen elevation grid stay unchanged.
import { createNoise2D } from '../../atlas/vendor/simplex-noise.js';

export const FAR_STEP = 150;
const ease = (a, b, h) => {
  const t = Math.max(0, Math.min(1, (h - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function mountainRelief(seed, peaks = []) {
  let s = (seed ?? 7) >>> 0;
  const noise = createNoise2D(() => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  return (x, z, h, margin) => {
    if (h <= 620 || margin < 320) return h;
    const amount = ease(620, 1700, h) * ease(320, 1300, margin);
    const warp = noise(x * 0.7, z * 0.7) * 0.34;
    const ridge = Math.abs(noise(x * 0.94 + warp, z * 0.61));
    const gully = Math.abs(noise(x * 2.5, z * 1.9 + warp));
    let delta = 148 - 330 * ridge - 122 * gully;
    for (const p of peaks) {
      const r = Math.hypot(x - p.at[0], z - p.at[1]);
      if (r < 3.5) {
        // Cut radial gullies into the smooth summit, preserving the named high point.
        const a = Math.atan2(z - p.at[1], x - p.at[0]);
        const flute = Math.abs(Math.sin(5 * a + warp * 2 + r * 0.55));
        delta -= (1 - ease(1, 3.5, r)) * (60 + 265 * flute);
        delta = Math.min(delta * ease(0, 0.45, r), Math.max(0, p.m - h));
      }
    }
    return h + delta * amount;
  };
}

// Re-seat foliage and rock from old bakes on the exact drawn triangles, including the near/far seam.
export function ringSurface(grids) {
  return (x, z, fallback) => {
    let y = -Infinity;
    for (const { x0, z0, step, nx, nz, pos, hole } of grids) {
      const u = (x - x0) / step,
        v = (z - z0) / step;
      const i = Math.floor(u),
        j = Math.floor(v);
      if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const X = x0 + i * step,
        Z = z0 + j * step;
      if (X > hole[0] + step && X + step < hole[2] - step && Z > hole[1] + step && Z + step < hole[3] - step) continue;
      const k = (j * (nx + 1) + i) * 3 + 1,
        row = (nx + 1) * 3;
      const a = pos[k],
        b = pos[k + 3],
        d = pos[k + row],
        e = pos[k + row + 3];
      const f = u - i,
        g = v - j;
      y = Math.max(y, f + g <= 1 ? a + f * (b - a) + g * (d - a) : e + (1 - f) * (d - e) + (1 - g) * (b - e));
    }
    return Number.isFinite(y) ? y : fallback; // outside the loaded rings, keep the baked elevation
  };
}

export function groundInstances(data, surface, offset = 0, keep = null) {
  if (keep && data.n) {
    const pos = new Float32Array(data.pos.length),
      attr = new Uint8Array(data.attr.length);
    const stride = data.attr.length / data.n;
    let n = 0;
    for (let i = 0; i < data.n; i++) {
      if (!keep(data.pos[3 * i], data.pos[3 * i + 2])) continue;
      pos.set(data.pos.subarray(3 * i, 3 * i + 3), 3 * n);
      attr.set(data.attr.subarray(stride * i, stride * (i + 1)), stride * n++);
    }
    data = { ...data, n, pos: pos.subarray(0, n * 3), attr: attr.subarray(0, n * stride) };
  }
  const pos = keep ? data.pos : data.pos.slice();
  for (let i = 0; i < pos.length; i += 3) {
    pos[i + 1] = surface(pos[i], pos[i + 2], pos[i + 1] - offset) + offset;
  }
  return { ...data, pos };
}
