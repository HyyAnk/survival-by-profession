// Clip mixed lattice triangles at the atlas waterline. All triangles sharing an edge
// reuse the same vertex, so the two halves meet without cracks.
export function shoreline({ pos, col, bed, surf, isW, waterAt, natural }) {
  const edges = new Map();
  function cross(a, b, kind) {
    const key = kind + ":" + Math.min(a, b) + ":" + Math.max(a, b);
    if (edges.has(key)) return edges.get(key);
    let lo = 0,
      hi = 1;
    const ax = pos[a * 3],
      az = pos[a * 3 + 2];
    const dx = pos[b * 3] - ax,
      dz = pos[b * 3 + 2] - az;
    const name = kind === 2 ? "sea" : kind === 1 ? "river" : "lake";
    for (let n = 0; n < 8; n++) {
      const t = (lo + hi) / 2;
      if (waterAt(ax + dx * t, az + dz * t)?.kind === name) lo = t;
      else hi = t;
    }
    const x = ax + dx * lo,
      z = az + dz * lo;
    const id = pos.length / 3,
      sandy = natural(x, z);
    pos.push(x, kind === 2 ? 0 : (waterAt(x, z) ?? waterAt(ax, az)).level, z);
    col.push(...(sandy ? [0.54, 0.43, 0.25] : [0.31, 0.29, 0.26]));
    bed.push(0);
    surf.push(sandy ? 1 : 0);
    edges.set(key, id);
    return id;
  }
  const fan = (tri, dst) => {
    for (let i = 2; i < tri.length; i++) dst.push(tri[0], tri[i - 1], tri[i]);
  };
  return (tri, land, water) => {
    if (!(isW[tri[0]] || isW[tri[1]] || isW[tri[2]])) {
      land.push(...tri);
      return;
    }
    if (isW[tri[0]] === isW[tri[1]] && isW[tri[1]] === isW[tri[2]]) {
      if (isW[tri[0]] === 2) water.push(...tri);
      return;
    }
    const kind = tri.some((v) => isW[v] === 2) ? 2 : tri.some((v) => isW[v] === 3) ? 3 : 1;
    const dry = [],
      wet = [];
    for (let i = 0; i < 3; i++) {
      const a = tri[i],
        b = tri[(i + 1) % 3],
        inside = isW[a] === kind;
      (inside ? wet : dry).push(a);
      if (inside === (isW[b] === kind)) continue;
      const id = inside ? cross(a, b, kind) : cross(b, a, kind);
      dry.push(id);
      wet.push(id);
    }
    fan(dry, land);
    if (kind === 2) fan(wet, water); // lakes and rivers already have continuous meshes
  };
}
