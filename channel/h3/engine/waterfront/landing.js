export function pierHeight(pr, x, z, ground, lip) {
  if (!pr.landing) return Math.max(pr.top + lip, ground + 0.03);
  const s = (x - pr.landing[0]) * pr.dir[0] + (z - pr.landing[1]) * pr.dir[1];
  const f = Math.max(0, Math.min(1, s / 6));
  return Math.max(pr.top, ground) + 0.006 + (lip - 0.006) * f;
}
// Subdivide only at equipped waterfronts. Preserve the sea wall below the opening.
export function quaySections(run, piers) {
  if (!piers.some((p) => p.landing)) return run;
  const out = [];
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1],
      b = run[i],
      dx = b.p[0] - a.p[0],
      dz = b.p[1] - a.p[1];
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 3));
    for (let k = 0; k < n; k++)
      out.push({
        ...a,
        p: [a.p[0] + (dx * k) / n, a.p[1] + (dz * k) / n],
        lvl: a.lvl + ((b.lvl - a.lvl) * k) / n,
      });
  }
  out.push(run.at(-1));
  return out;
}
