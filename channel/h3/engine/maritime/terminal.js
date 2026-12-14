// Passenger pier, in deck metres. Leave the 11.6 m through lane and the quay edge clear.
function shuttle({ box, solid }, x, z, slot) {
  solid('shuttle', x, z, 12, 2.65, 3.45);
  box(x, 1.1, z, 12, 1.35, 2.54, slot);
  box(x, 2.4, z, 11.96, 1.28, 2.5, 'glass_dark');
  box(x, 3.18, z, 12, 0.32, 2.56, 'line');
  box(x - 1, 3.44, z, 5, 0.23, 1.8, 'metal');
  for (const s of [-1, 1]) {
    for (const dx of [-3.8, 3.8]) box(x + dx, 0.52, z + s * 1.13, 1.05, 1.04, 0.4, 'tire');
    box(x, 1.57, z + s * 1.279, 11.96, 0.18, 0.06, 'line');
    for (let i = -5; i <= 5; i += 2) box(x + i, 2.4, z + s * 1.25, 0.095, 1.31, 0.065, 'metal_dark', true);
  }
}

export function terminal(draw, length, half) {
  const { box, solid, beam } = draw;
  const wide = half > 75;
  for (const side of [-1, 1]) {
    const z = side * (wide ? 35 : 18);
    const span = length - 90;
    box(length / 2, 0.036, z, span, 0.056, wide ? 19 : 11, 'asphalt');
    for (let x = 58, i = 0; x < length - 56; x += 19, i++) {
      for (const lane of wide ? [-1, 1] : [1]) {
        const center = z + lane * (wide ? 6.5 : 2.6);
        box(x - 8, 0.08, center, 0.17, 0.025, 4.3, 'line');
        box(x, 0.08, center + lane * 2.15, 16, 0.025, 0.15, 'line');
        if ((i * 7 + side + lane * 3 + 9) % 11 < 3)
          shuttle(draw, x, center, ['car_9', 'car_3', 'car_2', 'car_5'][i % 4]);
      }
    }
    if (!wide) continue;
    const path = side * (half - 23);
    box(length / 2, 0.085, path, span, 0.16, 14, 'sidewalk');
    for (let x = 74; x < length - 65; x += 62) {
      const roof = side > 0 ? 'car_9' : 'car_2';
      for (const dx of [-22, 0, 22]) {
        for (const s of [-1, 1]) {
          const post = path + s * 5;
          solid('canopy', x + dx, post, 0.5, 0.5, 6);
          box(x + dx, 3, post, 0.5, 6, 0.5, 'metal_dark');
          beam([x + dx, 5.8, post], [x + dx, 8, path], 0.42, 'line');
        }
      }
      box(x, 6.1, path, 51, 0.45, 13, roof);
      box(x, 6.45, path, 50, 0.26, 11, 'line');
      box(x, 7.2, path, 50, 1.25, 3.8, 'glass_dark');
      box(x, 7.94, path, 50.4, 0.25, 4.3, roof);
      for (let i = -19; i < 20; i += 6) box(x + i, 6.64, path, 0.18, 0.18, 10, 'metal');
    }
  }
}
