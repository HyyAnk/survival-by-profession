import * as THREE from '../../vendor/three.module.js';
const rubber = '#303c44',
  ochre = '#dba543',
  cream = '#f1e2c0',
  glass = '#38616d',
  steel = '#536771';

export function hullGeometry() {
  const p = [],
    sections = [
      [-0.5, 0.34, 0.34],
      [-0.42, 0.49, 0.44],
      [0.26, 0.5, 0.46],
      [0.4, 0.31, 0.48],
      [0.5, 0.018, 0.5],
    ];
  const rings = sections.map(([x, w, h]) => [
    [x, h, -w],
    [x, h, w],
    [x, -0.15, w * 0.86],
    [x, -0.5, w * 0.47],
    [x, -0.5, -w * 0.47],
    [x, -0.15, -w * 0.86],
  ]);
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < 6; j++) {
      const a = rings[i - 1],
        b = rings[i],
        k = (j + 1) % 6;
      p.push(...a[j], ...a[k], ...b[k], ...a[j], ...b[k], ...b[j]);
    }
  for (let i = 1; i < 5; i++)
    for (const [a, b, c] of [
      [rings[0], i + 1, i],
      [rings.at(-1), i, i + 1],
    ])
      p.push(...a[0], ...a[b], ...a[c]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
export function beam({ box }, color, [x, y, z], [u, v, w], width, depth = width) {
  const a = u - x,
    b = v - y,
    c = w - z;
  box(
    color,
    (x + u) / 2,
    (y + v) / 2,
    (z + w) / 2,
    Math.hypot(a, b, c),
    width,
    depth,
    -Math.atan2(c, a),
    Math.atan2(b, Math.hypot(a, c)),
  );
}
export function fittings(f, length, half) {
  for (const sign of [-1, 1]) {
    const t = sign * (half + 0.12);
    for (let s = 44; s < length - 3; s += 16) {
      f.box(rubber, s, -0.92, t, 1.15, 1.94, 0.48);
      f.box(ochre, s, -0.37, t + sign * 0.26, 1.12, 0.18, 0.06);
      if ((s - 44) % 64) continue;
      for (const u of [-0.38, 0.38]) f.pole(ochre, s + 4 + u, -0.77, t, 0.09, 3.05, 0.09);
      for (let j = 0; j < 10; j++) f.box(ochre, s + 4, 0.48 - j * 0.29, t, 0.8, 0.065, 0.08);
    }
  }
}
export function workboat(f, s, t, color = '#24657a') {
  const { hull, box, pole } = f;
  hull(color, s, 0.08, t, 23, 2.98, 7.6);
  box(cream, s - 1.5, 1.46, t, 15.8, 0.19, 7);
  for (const side of [-1, 1]) {
    box(rubber, s - 1.5, 1.12, t + side * 3.72, 15.8, 0.29, 0.21);
    for (let k = -7; k <= 5; k += 3) pole(rubber, s + k, 0.77, t + side * 3.83, 0.63, 1.23, 0.63);
    for (let k = -8; k <= 6; k += 2) box(cream, s + k, 1.94, t + side * 3.4, 0.065, 0.9, 0.065);
    box(cream, s - 1, 2.4, t + side * 3.4, 14.12, 0.065, 0.065);
  }
  box(cream, s + 0.3, 2.72, t, 7, 2.44, 5.3);
  box(cream, s + 1, 4.94, t, 5, 2, 4.6);
  box(glass, s + 1, 5.15, t, 5.1, 1.02, 4.73);
  for (let k = -1; k <= 2; k++) box(cream, s + k, 5.15, t, 0.14, 1.12, 4.83);
  box(color, s + 1, 6.07, t, 5.6, 0.28, 5.2);
  pole(steel, s - 4, 3.23, t, 0.87, 3.5, 0.87);
  pole(ochre, s - 4, 4.43, t, 0.91, 0.4, 0.91);
  pole(cream, s + 0.7, 7.55, t, 0.11, 3, 0.11);
  box(steel, s + 0.7, 8.35, t, 0.18, 0.19, 2.46);
  for (const u of [-6.6, 5.2]) pole(steel, s + u, 1.92, t, 0.94, 0.75, 0.94);
}
export function davit(f, s, t) {
  f.solid(steel, s, 0.28, t, 2.5, 0.56, 2.5);
  f.pole(ochre, s, 3.75, t, 1.15, 6.5, 1.15);
  f.box(steel, s, 6.47, t, 2.3, 1.5, 2.25);
  beam(f, ochre, [s, 6.8, t], [s + 2, 10, t + 8], 0.56);
  beam(f, steel, [s, 7.35, t], [s, 10.1, t], 0.19);
  beam(f, steel, [s, 10.1, t], [s + 2, 10, t + 8], 0.085);
  f.pole(rubber, s + 2, 7.9, t + 8, 0.06, 4.3, 0.06);
  f.box(ochre, s + 2, 5.66, t + 8, 0.42, 0.52, 0.49);
}
export function berth(env, p) {
  const [a, b, c] = p.poly,
    dist = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]);
  const half = dist(a, b) / 2,
    length = dist(b, c);
  return {
    half,
    length,
    deck: env.frame(p.landing, p.dir, p.top + 0.06),
    sea: env.frame(p.landing, p.dir, p.lvl),
  };
}
export function serviceBerth(env, p) {
  const { deck, sea, half, length } = berth(env, p);
  fittings(deck, length, half);
  if (p.id === 'pier:HFR:1433') return 0;
  const s = Math.min(149, length * 0.55),
    t = half + 5.1;
  if (!env.waterAt(...sea.at(s, t)) || env.bridge?.(...sea.at(s, t)) != null) return 0;
  workboat(sea, s, t, p.id.endsWith('2') ? '#ae4830' : '#24657a');
  for (const sign of [-1, 1]) {
    deck.pole(steel, s + sign * 15, 0.29, half - 1.5, 0.5, 0.6, 0.5);
    beam(sea, '#766248', [s + sign * 15, 2.29, half - 1.5], [s + sign * 7, 1.62, t - 3.3], 0.08);
  }
  beam(sea, '#967e60', [s - 5, 1.93, half - 1], [s - 5, 1.61, t - 2.2], 0.16, 1.6);
  davit(deck, s + 23, half - 4);
  return 1;
}
