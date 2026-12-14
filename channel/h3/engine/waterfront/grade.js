// Sandwick is centred on the straight (46,111) to (58,108) coast segment.
export function beachGrade(raw) {
  return (x, z) => {
    const d = (-z - x * 0.25) / Math.hypot(1, 0.25),
      h = raw(x, z);
    if (Math.abs(d) > 48) return h;
    const f = Math.min(1, Math.max(0, (Math.abs(d) - 21) / 27));
    return h * f + d * (0.042 + 0.003 * Math.sin(x * 0.024)) * (1 - f);
  };
}
export function blendFeet(terrain, pieces) {
  const feet = pieces
    .filter((p) => p.p.kind === 'ramp' && Math.hypot(...p.at) < 800)
    .map((p) => ({
      x: p.at[0] - (p.dir[0] * p.len) / 2,
      z: p.at[1] - (p.dir[1] * p.len) / 2,
      dir: p.dir,
      y: p.y0,
      half: p.half,
    }));
  return (x, z) => {
    const h = terrain(x, z);
    for (const f of feet) {
      const dx = x - f.x,
        dz = z - f.z;
      if (Math.abs(dx) > 24 || Math.abs(dz) > 24) continue;
      const s = Math.abs(dx * f.dir[0] + dz * f.dir[1]),
        t = Math.abs(dz * f.dir[0] - dx * f.dir[1]);
      const w = Math.max(0, Math.min(1, (17 - s) / 14, (f.half + 5 - t) / 4));
      if (w > 0) return h + (f.y - h) * w * w * (3 - 2 * w);
    }
    return h;
  };
}
export function gradeAt({ from: [x0, z0], to: [x1, z1], half }, raw) {
  const dx = x1 - x0,
    dz = z1 - z0,
    L = Math.hypot(dx, dz),
    a = dx / L,
    b = dz / L;
  const lo = raw(x0, z0),
    hi = raw(x1, z1);
  return (x, z) => {
    const h = raw(x, z),
      s = (x - x0) * a + (z - z0) * b,
      d = Math.abs((z - z0) * a - (x - x0) * b);
    if (s <= 0 || s >= L || d >= half + 14) return h;
    const w = Math.min(1, s / 14, (L - s) / 14, (half + 14 - d) / 14);
    return h + (lo + ((hi - lo) * s) / L - h) * w * w * (3 - 2 * w);
  };
}
