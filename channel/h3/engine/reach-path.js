// World-space IK targets. Keys use absolute scene seconds; random access must not
// depend on the previous sample or the camera. No path means a stationary target.
export function checkReachPath(reach) {
  if (reach.path == null) return reach;
  const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
  if (!point(reach.target) || !Array.isArray(reach.path) || !reach.path.length)
    throw new Error("Reach path needs an initial world point and at least one key");
  let last = reach.t0;
  for (const key of reach.path) {
    if (!point(key?.pos) || !Number.isFinite(key.t) || !(key.t > last && key.t <= reach.t1))
      throw new Error("Invalid or unordered reach path for " + reach.limb);
    last = key.t;
  }
  return reach;
}

export function reachPoint(reach, t) {
  let p = reach.target, start = reach.t0;
  if (!reach.path || t <= start) return p;
  for (const key of reach.path) {
    if (t < key.t) {
      const f = (t - start) / (key.t - start), k = f * f * (3 - 2 * f);
      return p.map((v, i) => v + (key.pos[i] - v) * k);
    }
    p = key.pos;
    start = key.t;
  }
  return p;
}
