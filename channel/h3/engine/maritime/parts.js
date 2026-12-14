import * as T from '../../vendor/three.module.js';

// All parts share a unit primitive and one instanced draw per shape and detail level.
export function parts(group, material, palette) {
  const sets = new Map(),
    yAxis = new T.Vector3(0, 1, 0);
  function add(kind, pos, size, slot, rotation, detail) {
    const key = kind + (detail ? ':fine:' + Math.floor(pos[0] / 100) + ':' + Math.floor(pos[2] / 100) : '');
    if (!sets.has(key)) sets.set(key, []);
    if (!palette[slot]) throw Error('Missing maritime colour ' + slot);
    sets
      .get(key)
      .push([
        new T.Matrix4().compose(new T.Vector3(...pos), rotation, new T.Vector3(...size)),
        new T.Color(palette[slot]),
      ]);
  }
  function box(x, y, z, w, h, d, slot, fine = false) {
    add('box', [x, y, z], [w, h, d], slot, new T.Quaternion(), fine);
  }
  function beam(a, b, width, slot, fine = false) {
    const p = new T.Vector3(...a),
      v = new T.Vector3(...b).sub(p);
    const length = v.length(),
      center = p.addScaledVector(v, 0.5);
    add(
      'beam',
      center.toArray(),
      [width, length, width],
      slot,
      new T.Quaternion().setFromUnitVectors(yAxis, v.normalize()),
      fine,
    );
  }
  function finish() {
    for (const [key, data] of sets) {
      const geo = key.startsWith('box') ? new T.BoxGeometry() : new T.CylinderGeometry(0.5, 0.5, 1, 6);
      const mesh = new T.InstancedMesh(geo, material, data.length);
      mesh.name = key;
      data.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    sets.clear();
  }
  return { box, beam, finish };
}

export function pierFrame(p) {
  const [a, b, c, d] = p.poly;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const angle = Math.atan2(-p.dir[1], p.dir[0]);
  const length = dist(p.root, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]);
  const point = (x, z) => [
    p.root[0] + Math.cos(angle) * x + Math.sin(angle) * z,
    p.root[1] - Math.sin(angle) * x + Math.cos(angle) * z,
  ];
  return { length, half: dist(a, b) / 2, angle, point };
}
