export function bankDetail({ layout, frame, heightAt }) {
  const edge = layout.waterfront.edge ?? [];
  for (const [x, z, nx, nz, level, kind] of edge) {
    const { stone, box, pole } = frame([x, z], [nz, -nx], level);
    const p = Math.sin(x * 7 + z * 3),
      r = Math.cos(x * 0.52 + z);
    if (kind === 'quay') {
      if (r > 0.55) stone('#77756a', 0, 0.12, 2.86, 1.6, 0.95, 0.88, p);
      continue;
    }
    if (kind === 'rock' || kind === 'river' || kind === 'lake') {
      for (let i = 0; i < 5; i++) {
        const size = (kind === 'rock' ? 3.4 : 1.25) * (1 + 0.45 * Math.sin(i + x) + 0.27 * p);
        stone(
          i % 2 ? '#817767' : '#988f7e',
          i * 1.27 - 2.5,
          size * 0.19,
          r * 2 + i * 0.58,
          size * 1.42,
          size,
          size * 1.4,
          i + p,
          r * 0.3,
        );
      }
    } else {
      const d = kind === 'sand' ? 28 + 4 * p : 2.2;
      const y = heightAt(x - nx * d, z - nz * d) - level;
      if (r > 0.05)
        for (let i = 0; i < 11; i++) {
          const h = 0.43 + 0.21 * Math.sin(i + x) + (kind === 'marsh' ? 0.52 : 0);
          pole(
            i % 2 ? '#99944f' : '#acaa61',
            i * 0.22 - 1,
            y + h * 0.4,
            -d + Math.sin(i) * 0.4,
            0.105,
            h,
            0.105,
            0,
            0.26 * Math.cos(i),
          );
        }
      if (kind === 'sand' && p > 0.72)
        box('#887459', 0, heightAt(x - nx * 9, z - nz * 9) - level + 0.09, -9, 1.8, 0.18, 0.15, r * 0.5);
    }
  }
  return edge.length;
}
