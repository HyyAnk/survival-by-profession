import * as THREE from '../vendor/three.module.js';

export function addRegional({ layout, group, toon, surface, localSurface, raw, waterAt, T, noInk }) {
  const { roads, villages, reach } = layout.regional,
    [ox, oz] = layout.frame.origin_km;
  const [w, d] = layout.size_m.map((n) => n / 2),
    asphalt = [],
    verge = [],
    clear = new Map(),
    lots = [];
  const outside = (x, z) => Math.max(Math.abs(x) - w, Math.abs(z) - d);
  const at = (x, z) => {
    const h = surface(x, z, -Infinity);
    const near = localSurface?.(x, z, -Infinity) ?? -Infinity;
    return Math.max(h, near) > -Infinity ? Math.max(h, near) : raw(x, z);
  };
  const pass = layout.draft.poi === 'P01';
  const key = (x, z) => Math.floor(x / 40) * 100000 + Math.floor(z / 40);
  function mark(x, z, r) {
    const k = key(x, z);
    if (!clear.has(k)) clear.set(k, []);
    clear.get(k).push([x, z, r]);
  }
  const rural = (x, z) => !waterAt(x, z) && !T.isUrban(ox + x * 0.001, oz + z * 0.001);
  function ribbon(line, width, village = false) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i],
        dx = X - x,
        dz = Z - z,
        len = Math.hypot(dx, dz);
      if (!len) continue;
      const nx = -dz / len,
        nz = dx / len;
      const close = pass && Math.min(Math.hypot(x, z), Math.hypot(X, Z)) < 4800;
      const n = Math.ceil(len / (close ? 3 : village ? 9 : 15));
      let prev = null;
      for (let j = 0; j <= n; j++) {
        const u = x + (dx * j) / n,
          v = z + (dz * j) / n,
          m = outside(u, v);
        if (m < (close ? 0 : layout.countryside ? 167 : 30) || Math.hypot(u, v) > reach || !rural(u, v)) {
          prev = null;
          continue;
        }
        const expand = 1 + Math.min(0.65, Math.hypot(u, v) / 18000);
        const pair = (r, h) =>
          [-1, 1].map((s) => {
            const xx = u + nx * r * s,
              zz = v + nz * r * s;
            return [xx, at(xx, zz) + h, zz];
          });
        const lift = close ? Math.min(1.6, 0.35 + m * 0.003) : 0.34;
        const row = [pair((width * expand) / 2, lift), pair((width * expand) / 2 + 2.4, lift - 0.16)];
        if (prev) {
          const [[a, b], [left, right]] = prev,
            [[c, e], [nextLeft, nextRight]] = row;
          asphalt.push(...a, ...b, ...c, ...b, ...e, ...c);
          verge.push(
            ...left,
            ...a,
            ...nextLeft,
            ...a,
            ...c,
            ...nextLeft,
            ...b,
            ...right,
            ...e,
            ...right,
            ...nextRight,
            ...e,
          );
        }
        mark(u, v, width / 2 + 7);
        prev = row;
      }
    }
  }
  for (const road of roads) ribbon(road.line, road.w);
  for (const {
    at: [x, z],
    bearing: a,
    tier,
  } of villages) {
    const cs = Math.cos(a),
      sn = Math.sin(a),
      pt = (s, t) => [x + cs * s - sn * t, z + sn * s + cs * t];
    const n = { town: 10, village: 6, hamlet: 3 }[tier],
      rows = tier === 'town' ? 3 : tier === 'village' ? 2 : 1;
    for (const side of [-1, 1]) {
      const depth = 68 * rows;
      ribbon([pt(0, 0), pt(0, side * depth)], 7, true);
      for (let row = 0; row < rows; row++) {
        const b = side * (row * 68 + 48);
        ribbon([pt(-n * 28, b), pt(n * 28, b)], 6, true);
        for (let j = -n; j < n; j++) {
          if (Math.abs(j * 17 + row * 11 + side) % 8 === 0) continue;
          const [u, v] = pt((j + 0.5) * 28, b - side * 19),
            t = 0.5 + 0.5 * Math.sin(u * 4 + v * 9);
          if (!rural(u, v) || outside(u, v) < 90) continue;
          const y = at(u, v),
            h = 4 + t * 4 + (row === 0 && tier === 'town' ? 5 : 0);
          if (Math.abs(at(u + 8, v) - y) > 4 || Math.abs(at(u, v + 8) - y) > 4) continue;
          lots.push([u, y, v, 11 + t * 6, h, 11 + 4 * (1 - t), -a, t]);
          mark(u, v, 13);
        }
      }
    }
  }
  for (const [name, geo, color] of [
    ['verge', verge, '#9a885c'],
    ['asphalt', asphalt, '#565759'],
  ]) {
    if (!geo.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(geo, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, toon(color));
    m.name = 'ground:regional:' + name;
    m.userData.inkMask = 'land';
    group.add(m);
    noInk.push(m);
  }
  if (lots.length) {
    const obj = new THREE.Object3D();
    for (const roof of [false, true]) {
      const geo = roof ? new THREE.ConeGeometry(0.74, 1, 4).rotateY(Math.PI / 4) : new THREE.BoxGeometry();
      const mesh = new THREE.InstancedMesh(geo, toon('#ffffff'), lots.length);
      lots.forEach(([x, y, z, w, h, d, rot, t], i) => {
        obj.position.set(x, y + (roof ? h + 1.5 : h / 2 - 2), z);
        obj.rotation.y = rot;
        obj.scale.set(w, roof ? 3 : h + 4, d);
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
        mesh.setColorAt(
          i,
          new THREE.Color(roof ? (t < 0.48 ? '#6d4842' : '#535763') : t < 0.4 ? '#ba9c79' : '#ddd0b1'),
        );
      });
      mesh.name = 'ground:regional:' + (roof ? 'roofs' : 'walls');
      mesh.userData.inkMask = 'land';
      group.add(mesh);
      noInk.push(mesh);
    }
  }
  return (x, z) => {
    if (outside(x, z) < 0) return true;
    const k = key(x, z);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (clear.get(k + 100000 * i + j)?.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < r * r)) return false;
    return true;
  };
}
