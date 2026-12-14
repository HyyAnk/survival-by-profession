import { hullGeometry } from './marine.js';
import * as THREE from '../../vendor/three.module.js';

// Coordinates in a site frame are longitudinal, vertical, transverse (metres).
export function surfaces(group, toon) {
  const batches = new Map(),
    colliders = [],
    obj = new THREE.Object3D();
  function frame([x, z], [dx, dz], floor) {
    const theta = -Math.atan2(dz, dx);
    const at = (s, t) => [x + s * dx - t * dz, z + s * dz + t * dx];
    function part(kind, color, s, h, t, w, b, d, angle = 0, tilt = 0, solid = false) {
      const [u, v] = at(s, t),
        y = typeof floor === 'function' ? floor(u, v) : floor;
      if (![u, v, y, h, w, b, d, angle, tilt].every(Number.isFinite) || Math.min(w, b, d) <= 0)
        throw Error('Invalid waterfront part');
      obj.position.set(u, y + h, v);
      obj.scale.set(w, b, d);
      obj.rotation.set(0, theta + angle, tilt, 'YXZ');
      obj.updateMatrix();
      if (!batches.has(kind)) batches.set(kind, []);
      batches.get(kind).push([obj.matrix.clone(), color]);
      if (solid)
        colliders.push({
          model: 'waterfront',
          id: 'waterfront:' + colliders.length,
          center: [u, v],
          half: [w / 2, d / 2],
          rot: theta + angle,
          y0: y + h - b / 2,
          h: b,
        });
    }
    return {
      at,
      hull: part.bind(null, 'hull'),
      box: part.bind(null, 'box'),
      pole: part.bind(null, 'pole'),
      stone: part.bind(null, 'stone'),
      solid: (...a) => part('box', ...a.slice(0, 7), a[7] ?? 0, 0, true),
    };
  }
  function finish() {
    for (const [kind, list] of batches) {
      const g =
        kind === 'hull'
          ? hullGeometry()
          : kind === 'box'
            ? new THREE.BoxGeometry()
            : kind === 'pole'
              ? new THREE.CylinderGeometry(0.5, 0.5, 1, 10)
              : new THREE.DodecahedronGeometry(0.5);
      const mesh = new THREE.InstancedMesh(g, toon('#ffffff'), list.length);
      mesh.name = 'ground:waterfront:' + kind;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      list.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new THREE.Color(c));
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    return colliders;
  }
  return { frame, finish };
}
