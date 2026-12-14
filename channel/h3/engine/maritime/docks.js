import * as T from '../../vendor/three.module.js';
import { parts, pierFrame } from './parts.js';
import { terminal } from './terminal.js';
import { freight } from './freight.js';

function gate({ box, solid }, half) {
  for (const s of [-1, 1]) {
    const span = half - 12;
    if (span < 2) continue;
    const center = s * (7 + span / 2);
    solid('fence', 19, center, 0.32, span, 2.4);
    for (let i = 0; i < span; i += 3) box(19, 1.25, s * (7 + i), 0.14, 2.5, 0.14, 'metal_dark');
    for (const y of [0.25, 1.15, 2.25]) box(19, y, center, 0.12, 0.12, span, 'metal');
    for (let i = 0; i < span; i += 0.38) box(19, 1.2, s * (7 + i), 0.05, 2.1, 0.04, 'metal', true);
    box(18, 0.63, s * 6.8, 0.66, 1.26, 0.66, 'car_5');
    box(18, 3.8, s * 6.8, 0.18, 5.4, 0.18, 'car_3');
    for (let y = 1.6; y < 6.5; y += 0.9) box(18, y, s * 6.8, 0.21, 0.37, 0.21, 'car_1', true);
  }
  solid('booth', 25, 10, 4, 4, 3.5);
  box(25, 1, 10, 4, 2, 4, 'concrete');
  box(25, 2.55, 10, 3.9, 1.1, 3.9, 'glass_dark');
  box(25, 3.3, 10, 4.8, 0.4, 4.8, 'metal_dark');
}

function equip(d, length, half, role) {
  const { box, solid, beam } = d;
  if (half < 10) return;
  const industrial = ['cargo', 'yard'].includes(role);
  if (industrial) freight(d, length, half, role);
  if (industrial || role === 'passenger') gate(d, half);
  for (let x = 35; x < length - 12; x += 16) box(x, 0.035, 0, 7, 0.04, 0.19, 'line');
  for (const s of [-1, 1]) {
    box(length / 2, 0.032, 5.8 * s, length - 5, 0.04, 0.15, 'car_5');
    for (let x = 20; x < length - 6; x += 12) box(x, -1.25, s * (half + 0.28), 1.2, 2.35, 0.8, 'rubber');
    for (let x = 42; x < length - 12; x += 96) {
      const z = s * (industrial && half < 45 ? 6.8 : 8.2),
        h = industrial ? 24 : 9;
      solid('mast', x, z, 0.55, 0.55, h);
      beam([x, 0, z], [x, h, z], 0.48, 'metal');
      box(x, h, z, 3, 0.45, 1.25, 'metal_dark');
      box(x, h - 0.3, z, 2.8, 0.22, 1.17, 'lamp_glow');
    }
  }
  if (industrial) return;
  if (role === 'passenger') terminal(d, length, half);
  for (let x = 55; x < length - 28; x += role === 'fish' ? 44 : 70) {
    const z = half * 0.56;
    if (role === 'fish' || role === 'tug') {
      for (let i = 0; i < 6; i++) box(x + i * 1.6, 0.63, z, 1.48, 1.26, 2.4, i % 2 ? 'car_9' : 'wood');
      solid('bins', x + 4, z, 9.6, 2.4, 1.26);
    } else {
      for (const dx of [-9, 9])
        for (const dz of [-3, 3]) {
          box(x + dx, 2.3, z + dz, 0.26, 4.6, 0.26, 'metal_dark');
          solid('post', x + dx, z + dz, 0.26, 0.26, 4.6);
        }
      box(x, 4.7, z, 22, 0.44, 8.5, 'car_9');
      box(x, 4.98, z, 21.8, 0.15, 8.3, 'car_3');
      for (let i = -6; i < 8; i += 4) box(x + i, 0.46, z, 3, 0.92, 0.8, 'wood');
      solid('bench', x, z, 15, 0.8, 0.92);
    }
  }
}

export function buildDocks(layout, ground, material, palette) {
  const group = new T.Group(),
    colliders = [],
    stats = { cranes: 0, containers: 0 };
  group.name = 'maritime';
  for (const p of layout.piers) {
    if (!p.role) continue;
    const { point, length, angle, half } = pierFrame(p);
    const y = ground.piers.find((q) => q.id === p.id).topY;
    const g = new T.Group();
    g.name = p.role;
    g.rotation.y = angle;
    g.position.set(p.root[0], y, p.root[1]);
    group.add(g);
    const solid = (model, x, z, w, d, h) =>
      colliders.push({
        id: 'dock:' + p.id + ':' + colliders.length,
        model,
        center: point(x, z),
        half: [w / 2, d / 2],
        rot: angle,
        h,
        y0: y,
      });
    const draw = parts(g, material, palette);
    equip({ ...draw, solid, stats }, length, half, p.role);
    draw.finish();
  }
  return { group, colliders, stats };
}
