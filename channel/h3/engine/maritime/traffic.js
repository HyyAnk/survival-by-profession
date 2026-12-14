import * as T from '../../vendor/three.module.js';
import { fleet } from './hulls.js';

const speed = { shipping: 5, coastal: 6, leisure: 8, barge: 2.7 };
export function circuit(lane) {
  const radius = Math.min(lane.length * 0.2, { shipping: 154, coastal: 66, leisure: 28, barge: 15 }[lane.kind]);
  const run = lane.length - 2 * radius,
    arc = Math.PI * radius;
  const length = 2 * (run + arc);
  function pose(distance) {
    const s = ((distance % length) + length) % length;
    const back = s >= run + arc,
      local = back ? s - run - arc : s;
    const turn = Math.max(0, (local - run) / radius);
    const along = radius + Math.min(local, run) + Math.sin(turn) * radius;
    const lateral = (back ? 1 : -1) * radius * Math.cos(turn);
    const [x, z] = lane.at(back ? lane.length - along : along);
    return {
      x: x + Math.sin(lane.angle) * lateral,
      z: z + Math.cos(lane.angle) * lateral,
      angle: lane.angle - (back ? Math.PI : 0) - turn,
    };
  }
  return { pose, length, speed: speed[lane.kind] };
}

export function motion(b, t, swell = 1) {
  const [l] = fleet[b.type],
    phase = b.x * 0.3 + b.z * 0.7;
  const { x, z, angle } = b.route ? b.route.pose(b.start + t * b.route.speed) : b;
  const amplitude = Math.min(0.13, Math.sqrt(l) * 0.017) * swell * (b.route ? 1 : 0.54);
  const wave = t * (1.45 + 3 / (l + 1)) + phase;
  return {
    x,
    z,
    angle,
    heave: amplitude * Math.sin(wave),
    roll: ((amplitude * 2.4) / l) * Math.sin(wave * 0.74),
    pitch: (amplitude / l) * Math.cos(wave),
  };
}

// A tapered foam ribbon in water space, independent of the hull's roll and pitch.
function wake(type, material) {
  const [l, b] = fleet[type],
    vertices = [],
    alpha = [];
  for (const side of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const x = -l * (j ? 0.46 : 0.09),
        z = side * b * (j ? 0.29 : 0.49),
        tail = Math.min(88, l * 0.7 + 13);
      const width = (j ? 0.19 : 0.08) * b;
      const point = (u, v) => [x - tail * u, 0, z + side * (tail * u * (j ? 0.085 : 0.22) + v * width * (1 + u))];
      for (const [u, v] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ]) {
        vertices.push(...point(u, v));
        alpha.push(1, 1, 1, u ? 0 : j ? 0.47 : 0.68);
      }
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(alpha, 4));
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'wake';
  return mesh;
}

export function shipping(boats, group, waterAt, palette, state) {
  const foam = new T.MeshBasicMaterial({
    color: palette.line,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  for (const b of boats) {
    b.level = waterAt(b.x, b.z).level;
    if (!b.lane) continue;
    b.route = circuit(b.lane);
    b.start = (b.distance / b.lane.length) * b.route.length;
    b.wake = wake(b.type, foam);
    group.add(b.wake);
  }
  return (time, swell = 1) => {
    for (const b of boats) {
      const { x, z, angle, heave, roll, pitch } = motion(b, time, swell);
      const y = b.route ? waterAt(x, z).level : b.level;
      b.model.position.set(x, y + heave, z);
      const list = state.aging && b.x % 3 > 1 ? state.aging * 0.065 : 0;
      b.model.rotation.set(roll + list, angle, pitch, 'YXZ');
      b.model.updateMatrix();
      if (b.wake) {
        b.wake.position.set(x, y + 0.075, z);
        b.wake.rotation.y = angle;
        b.wake.scale.z = 1 + 0.034 * Math.sin(time * 3 + x);
      }
    }
  };
}
