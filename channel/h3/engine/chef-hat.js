import { LatheGeometry, Vector2 } from "../vendor/three.module.js";

// A fitted band and fluted cloth crown in head-radius units. The rig caches this mesh.
export function chefHatGeometry(radius) {
  const profile = [
    [.85,.46], [.98,.46], [.99,.51], [.97,.84], [.98,.89],
    [.99,.92], [1.10,1.02], [1.18,1.31], [1.17,1.51],
    [1.08,1.66], [.88,1.74], [.46,1.78], [0,1.79],
  ];
  const geometry = new LatheGeometry(profile.map(([r,y]) => new Vector2(r*radius,y*radius)), 96);
  const position = geometry.attributes.position;
  for (let i=0; i<position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const fold = Math.cos(16 * Math.atan2(x, z));
    const weight = Math.max(0, Math.min(1, (position.getY(i)/radius - .92) * 5));
    const scale = 1 + .035 * weight * fold;
    position.setXYZ(i, x*scale, position.getY(i), z*scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}
