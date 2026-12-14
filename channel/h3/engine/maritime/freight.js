const paint = ['car_1', 'car_2', 'car_9', 'car_3', 'car_8', 'car_5', 'car_11', 'car_6'];
export function container({ box }, x, y, z, length, index) {
  const colour = paint[index % paint.length];
  box(x, y + 1.29, z, length, 2.56, 2.44, colour);
  for (const s of [-1, 1]) {
    box(x, y + 2.48, z + s * 1.225, length, 0.12, 0.07, 'metal_dark', true);
    for (let i = -length / 2 + 0.3; i < length / 2; i += 0.58)
      box(x + i, y + 1.27, z + s * 1.228, 0.105, 2.29, 0.06, colour, true);
    for (const offset of [-0.79, -0.23, 0.23, 0.79])
      box(x + s * (length / 2 + 0.028), y + 1.29, z + offset, 0.07, 2.35, 0.055, 'metal', true);
  }
}

export function gantry({ box, beam, solid }, x, edge, s) {
  const z = (d) => s * (edge + d),
    paint = 'car_1';
  for (const side of [-1, 1]) {
    const foot = x + side * 9,
      top = x + side * 5;
    for (const d of [-31, -5]) {
      solid('crane', foot, z(d), 8, 3, 7);
      box(foot, 1.4, z(d), 8, 2.8, 3, 'metal_dark');
      beam([foot, 2, z(d)], [top, 37, z(-12 + (d === -31 ? -13 : 5))], 2.8, paint);
      for (let i = -3; i <= 3; i += 2) box(foot + i, 0.72, z(d), 1.2, 1.4, 3.3, 'tire', true);
    }
    box(top, 38, z(3), 1.3, 2.2, 104, paint);
    box(top, 41, z(3), 0.65, 0.8, 104, 'car_3');
    for (let i = -49; i < 55; i += 4) beam([top, 38, z(i)], [top, 41, z(i + 4)], 0.36, paint, true);
    beam([top, 38, z(-8)], [top, 65, z(-11)], 1.75, paint);
    for (const d of [-46, 20, 51]) beam([top, 65, z(-11)], [top, 41, z(d)], 0.38, 'metal_dark');
    beam([foot, 14, z(-28)], [foot, 14, z(-6)], 1.5, paint);
  }
  for (const d of [-46, -10, 23, 54]) box(x, 39, z(d), 11, 1, 1.6, paint);
  box(x, 65, z(-11), 11, 1.5, 2, paint);
  box(x, 41.6, z(-37), 9, 6, 12, 'car_3');
  box(x, 37, z(16), 9, 2, 7, 'metal_dark');
  box(x + 3, 34.5, z(16), 3, 3, 4, 'glass_dark');
  for (const i of [-3, 3])
    for (const d of [15, 17]) beam([x + i, 36, z(d)], [x + i, 33, z(d)], 0.14, 'metal_dark');
  box(x, 32.6, z(16), 11, 0.9, 2.6, 'car_5');
}

export function freight(d, length, half, role) {
  const { box, solid, stats } = d;
  const large = half > 75;
  for (const s of [-1, 1]) {
    if (large || s === 1) {
      for (const v of [5, 31]) box(length / 2, 0.06, s * (half - v), length - 20, 0.12, 0.25, 'metal_dark');
      for (let x = 95 + (s === 1 ? 0 : 52); x < length - 35; x += role === 'yard' ? 230 : 144) {
        gantry(d, x, half, s);
        stats.cranes++;
      }
    }
    if (!large && s === 1) continue;
    const limit = large ? half - 38 : half - 6;
    let n = 0;
    for (let z = 13; z < limit; z += 12) {
      for (let x = 56; x < length - 16; x += 15) {
        n++;
        if (n % 8 === 0 || n % 13 === 0) continue;
        const tiers = 1 + ((n * 17 + Math.floor(x / 55)) % 5);
        for (let r = 0; r < 3; r++) {
          const depth = s * (z + 2.85 * r),
            split = (n + r) % 3 === 0;
          solid('stack', x, depth, 12.2, 2.45, tiers * 2.6);
          for (let h = 0; h < tiers; h++)
            for (const off of split ? [-3.05, 3.05] : [0]) {
              container(d, x + off, h * 2.6, depth, split ? 6 : 12.15, n * 3 + h + 2 * r + (off > 0 ? 1 : 0));
              stats.containers++;
            }
        }
      }
    }
  }
}

export function containerRibs(poly, height, quad) {
  for (let i = 0; i < 4; i++) {
    const a = poly[i],
      b = poly[(i + 1) % 4],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz),
      normal = [dz / len, -dx / len];
    const pos = (t) => [a[0] + dx * t + 0.024 * normal[0], a[1] + dz * t + 0.024 * normal[1]];
    for (let j = 0.18; j < len; j += len > 4 ? 0.61 : 0.69)
      quad(pos((j + 0.05) / len), pos(j / len), 0.08, height - 0.08, normal);
    if (height > 3) quad(pos(1), pos(0), 2.55, 2.65, normal);
  }
}
