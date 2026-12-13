import * as THREE from '../vendor/three.module.js';
import { ROAD_PAD } from './city-streets.js';

// Horizon-scale bands. Stay inside the 22 m arterial reservation. The detailed
// kerbs, markings and actual lane changes belong to buildStreets inside its pad.
const widths = { trunk: [8, 11], link: [7, 10.5], district: [6.5, 10], access: [3.5, 5] };
const normal = ([x, z], [u, v]) => {
  const d = Math.hypot(u - x, v - z);
  return [(z - v) / d, (u - x) / d];
};
function joint(a, b) {
  const scale = 1 / Math.max(0.55, 1 + a[0] * b[0] + a[1] * b[1]);
  return [(a[0] + b[0]) * scale, (a[1] + b[1]) * scale];
}
function cuts(a, b, limit) {
  const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16);
  const steps = Array.from({ length: count + 1 }, (_, i) => i / count);
  for (const i of [0, 1])
    for (const sign of [-1, 1]) {
      const f = (limit[i] * sign - a[i]) / (b[i] - a[i]);
      if (f > 0 && f < 1) steps.push(f);
    }
  return steps.sort((x, y) => x - y);
}
export function corridorGroup(layout, surf, wet, toon) {
  const limit = layout.size_m.map((s) => s / 2 + ROAD_PAD);
  // Spatial batches keep geometry behind the street camera out of both colour and depth passes.
  const batches = new Map();
  const asphalt = new THREE.Color('#686c70'),
    kerb = new THREE.Color('#b9b5ac');
  function strip({ positions, colors, indices }, a, b, lo, hi, color) {
    const start = positions.length / 3;
    for (const [x, z, nx, nz] of [a, b])
      for (const u of [lo, hi]) {
        const X = x + nx * u,
          Z = z + nz * u;
        positions.push(X, surf(X, Z) + 0.12, Z);
        colors.push(color.r, color.g, color.b);
      }
    indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
  }
  for (const { line, role } of layout.network.streets) {
    const [half, edge] = widths[role];
    const pts = line.filter(([x, z], i) => !i || x !== line[i - 1][0] || z !== line[i - 1][1]);
    if (pts.length < 2) continue;
    const normals = pts.slice(1).map((p, i) => normal(pts[i], p));
    const nodes = pts.map((p, i) => [...p, ...joint(normals[i - 1] ?? normals[i], normals[i] ?? normals[i - 1])]);
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1],
        b = nodes[i];
      const at = (t) => a.map((v, j) => v + (b[j] - v) * t);
      const steps = cuts(a, b, limit);
      for (let j = 1; j < steps.length; j++) {
        const s = steps[j - 1],
          t = steps[j];
        if (t - s < 1e-7) continue;
        const [x, z] = at((s + t) / 2);
        if ((Math.abs(x) < limit[0] && Math.abs(z) < limit[1]) || wet(x, z)) continue;
        const p = at(s),
          q = at(t);
        const key = Math.floor(x / 4000) + ',' + Math.floor(z / 4000);
        if (!batches.has(key)) batches.set(key, { positions: [], colors: [], indices: [] });
        const batch = batches.get(key);
        strip(batch, p, q, -edge, -half, kerb);
        strip(batch, p, q, -half, half, asphalt);
        strip(batch, p, q, half, edge, kerb);
      }
    }
  }
  const group = new THREE.Group();
  group.name = 'far:corridors';
  const mat = toon('#fefdfd', true);
  for (const { positions, colors, indices } of batches.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo, mat));
  }
  return group;
}
