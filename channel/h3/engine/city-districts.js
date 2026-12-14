// Aerial district footprints are expressed in the host's metre frame. Unlike lot-centre
// hashes, the extrema survive removal of collinear road vertices during the far bake.
function lotKey(poly, dx = 0, dz = 0) {
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  return [Math.min(...xs) + dx, Math.min(...zs) + dz,
    Math.max(...xs) + dx, Math.max(...zs) + dz].map(Math.round).join(",");
}

export function districtShells(layout, origin, excluded) {
  const [dx, dz] = layout.frame.origin_km.map((v,i) => Math.round((v - origin[i]) * 1000));
  const lots = new Map();
  for (const l of layout.lots) {
    if (!excluded.has(l.id)) lots.set(l.id, { id: l.id, key: lotKey(l.poly, dx, dz), buildings: [] });
  }
  for (const item of layout.place) {
    const lot = lots.get(item.lot), p = item.p;
    if (!lot || item.prop || !p || !(p.w > 0 && p.d > 0 && p.floors > 0)) continue;
    lot.buildings.push({
      x: item.at[0] + dx, z: item.at[1] + dz, rot: item.rot ?? 0,
      w: p.w, d: p.d, h: p.floors * 3.4 + 1.4, type: item.m,
    });
  }
  return [...lots.values()].filter(l => l.buildings.length);
}

export function matchDistricts(rows) {
  const map = new Map();
  for (const row of rows) if (!map.has(row.key)) map.set(row.key, row);
  return (poly) => {
    if (!map.size) return null;
    const key = lotKey(poly), match = map.get(key);
    if (match) map.delete(key);
    return match;
  };
}

export function projectedScale(fov = 50) {
  return Math.min(1.75, Math.max(0.72, Math.tan(25 * Math.PI / 180) / Math.tan(fov * Math.PI / 360)));
}

export function districtLevel(distance, thresholds, previous = -1) {
  const [near, mid] = thresholds;
  if (previous === 0 && distance < near * 1.06) return 0;
  if (previous === 1 && distance >= near * 0.94 && distance < mid * 1.06) return 1;
  if (previous === 2 && distance >= mid * 0.94) return 2;
  return distance < near ? 0 : distance < mid ? 1 : 2;
}
