import * as THREE from '../vendor/three.module.js';

// Instanced shoreline clumps. Root height follows the loaded terrain, including erosion and local grading.
export function addWaterside({ group, toon, heightAt, noInk }, { reservoir, edge }) {
  const stones = [],
    reeds = [],
    walls = [],
    metal = [],
    water = [],
    foam = [];
  const obj = new THREE.Object3D();
  function batch(name, list, geo, color, mask = false) {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(geo, toon(color), list.length);
    m.name = 'ground:bank:' + name;
    list.forEach(([x, y, z, w, h, d, angle = 0, tilt = 0, tone = 1], i) => {
      obj.position.set(x, y, z);
      obj.rotation.set(tilt, angle, 0);
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      m.setMatrixAt(i, obj.matrix);
      m.setColorAt(i, new THREE.Color(tone, tone, tone));
    });
    m.receiveShadow = true;
    m.computeBoundingSphere();
    group.add(m);
    if (mask) {
      m.userData.inkMask = 'land';
      noInk.push(m);
    }
  }
  for (const [x, z, kind] of edge) {
    const y = heightAt(x, z),
      phase = x * 44.18 + z * 39.6;
    if (kind === 'stone' || Math.sin(phase) > 0.71) {
      for (let j = 0; j < 4; j++) {
        const a = phase + j * 1.58,
          r = 0.52 + 0.27 * Math.cos(a) + 0.25 * j;
        stones.push([
          x + Math.cos(a) * 1.3,
          y - 0.24,
          z + Math.sin(a) * 1.3,
          r,
          0.84 * r,
          r * 1.24,
          a,
          0.31,
          0.85 + 0.24 * Math.sin(a),
        ]);
      }
    } else {
      for (let j = 0; j < 14; j++) {
        const a = phase + j * 2.4,
          r = 0.15 * j,
          h = 0.65 + 0.4 * Math.sin(a) + 0.42 * Math.cos(phase) ** 2;
        reeds.push([
          x + Math.cos(a) * r,
          y + h * 0.39 - 0.1,
          z + Math.sin(a) * r,
          0.22,
          h,
          0.26,
          a,
          0.19 + 0.31 * Math.cos(a),
          0.74 + 0.36 * Math.sin(phase + j),
        ]);
      }
    }
  }
  batch('rushes', reeds, new THREE.ConeGeometry(1, 1, 4), '#92a454', true);
  batch('riprap', stones, new THREE.DodecahedronGeometry(1, 0), '#918573', true);
  if (!reservoir) return;
  // Spillway and apron along the existing six-metre drop. Keep both pavement edges open.
  walls.push([0, 181.28, -100, 69, 1.6, 9]);
  for (let i = -3; i <= 3; i++) {
    walls.push([i * 10, 182, -100, 2.8, 6.4, 10], [i * 10, 181.7, -56, 1.7, 2, 81]);
    if (i < 3) metal.push([i * 10 + 5, 182.3, -101, 7.3, 2.7, 7]);
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 10;
    walls.push([x, 180, 15, 2.4, 12, 10], [x, 178.4, 36, 1.6, 5.5, 46, 0, 0.155], [x, 175.2, 66, 1.5, 2.4, 19]);
    metal.push([x, 186.5, 14, 2.75, 1.2, 8]);
    if (i === 3) continue;
    metal.push([x + 5, 182.1, 14, 7.8, 6, 2, 0, 0, 0.76]);
    water.push([x + 5, 179.42, 41.6, 8.45, 0.45, 53, 0, 0.155], [x + 5, 175.36, 73, 8.45, 0.42, 13]);
    for (let j = 0; j < 3; j++)
      foam.push([x + 2 + 3 * j, 175.45, 77 + 1.5 * Math.cos(x + j), 2.3, 0.37, 4 + Math.sin(x + j)]);
  }
  walls.push([0, 185.26, 14, 64, 1.4, 4]);
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) walls.push([side * (37 + i * 11), 179.4, 19, 10.95, 7.4, 11]);
  batch('headworks', walls, new THREE.BoxGeometry(), '#b5ab99');
  batch('gates', metal, new THREE.BoxGeometry(), '#45535a');
  batch('chute', water, new THREE.BoxGeometry(), '#669eac', true);
  batch('spray', foam, new THREE.IcosahedronGeometry(1, 0), '#e3f1e7', true);
}
