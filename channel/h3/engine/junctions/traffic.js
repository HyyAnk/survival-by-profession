import * as THREE from '../../vendor/three.module.js';
import { buildModel, meshBySlotN } from '../../../atlas/kit/kit.mjs';
function body(kit, colors, seed) {
  const p = { piece: 'car', seed };
  const front = buildModel(kit.street_kit, p, 0, kit).parts.find((p) => p.name === 'headlight');
  const sign = Math.sign(front.tris[0][0]);
  const geo = new THREE.BufferGeometry(),
    pos = [],
    rgb = [];
  for (const [slot, part] of Object.entries(meshBySlotN(buildModel(kit.street_kit, p, 1, kit)))) {
    const col = new THREE.Color(colors[slot] ?? '#787d81');
    for (let i = 0; i < part.pos.length; i += 3) {
      pos.push(sign * part.pos[i], part.pos[i + 1], sign * part.pos[i + 2]);
      rgb.push(col.r, col.g, col.b);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}
export function traffic(group, roads, kit, colors, toon, mode = 'normal') {
  if (!kit.street_kit) return null;
  const fleet = [],
    parked = [];
  const speed = mode === 'abandoned' ? 0 : mode === 'evacuation' ? 1.4 : mode === 'blackout' ? 8 : 15;
  const spacing = mode === 'evacuation' ? 16 : mode === 'abandoned' ? 63 : 92;
  for (const road of roads.trips.values()) {
    if (road.via && mode === 'evacuation') continue;
    const n = Math.floor(road.length / spacing);
    for (let i = 0; i < n; i++) {
      const dir = road.via || i % 2 ? 1 : -1;
      fleet.push({
        road,
        dir,
        offset: road.via ? 0 : dir * (road.kind === 'tunnel' ? 2.4 : 2.05),
        s: ((i + 0.35) * road.length) / n,
      });
    }
  }
  const groups = [77, 31, 104, 511, 13].map((seed, j) => {
    const cars = fleet.filter((_, i) => i % 5 === j);
    const mesh = new THREE.InstancedMesh(body(kit, colors, seed), toon('#ffffff', true), cars.length);
    mesh.name = 'junction:traffic';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return { cars, mesh };
  });
  const pose = new THREE.Object3D();
  function setTime(t) {
    for (const { cars, mesh } of groups) {
      cars.forEach(({ road, dir, offset, s }, i) => {
        const d = (((s + dir * t * speed) % road.length) + road.length) % road.length;
        const a = road.at(d, offset),
          b = road.at(d + dir * 1.4, offset),
          c = road.at(d - dir * 1.4, offset);
        const dx = b[0] - c[0],
          dz = b[2] - c[2];
        pose.position.set(a[0], a[1] + 0.045, a[2]);
        pose.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(b[1] - c[1], Math.hypot(dx, dz)), 'YXZ');
        if (!speed)
          parked.push({
            id: 'parked:' + parked.length,
            model: 'abandoned-car',
            center: [a[0], a[2]],
            half: [2.3, 1],
            rot: pose.rotation.y,
            y0: a[1],
            h: 1.7,
          });
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  setTime(0);
  return { setTime: speed ? setTime : undefined, parked, count: fleet.length };
}
