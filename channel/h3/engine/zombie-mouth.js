// Width, opening, corner slope, chin offset, lower width, tooth count, gaps.
const mouths = [
  [0.76, 0.85, 0, 0, 0.65, 5, false],
  [1.32, 0.85, 0, 0, 0.86, 8, false],
  [1.08, 1, 13, -10, 0.69, 6, false],
  [1.08, 1, -13, 10, 0.69, 6, false],
  [1, 1.34, 3, 4, 0.88, 6, false],
  [1.18, 1, -4, -3, 0.79, 7, true],
  [1.12, 0.49, 1, 0, 0.82, 7, false],
  [0.8, 1.55, -2, 0, 0.55, 5, false],
];

export function mouthIndex(value, id) {
  if (Number.isInteger(value) && mouths[value]) return value;
  if (!id) return null;
  let hash = 2166136261;
  for (const c of "jaw/" + id) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 17) % mouths.length;
}

export function drawZombieMouth(ctx, index, width, height) {
  const [scale, open, slope, offset, base, count, gaps] = mouths[index];
  const w = width * scale, lower = w * base;
  const h = Math.min(118, Math.max(10, height * open, height > 70 ? height * 0.82 : 0));
  const x = 256 + offset, y = 361, chin = y + h;
  const tilt = Math.min(1, h / 22) * slope;
  ctx.beginPath();
  ctx.moveTo(256 - w, y - tilt);
  ctx.quadraticCurveTo(256, y - 12, 256 + w, y + tilt);
  ctx.quadraticCurveTo(256 + w + 2, y + h * 0.62 + tilt, x + lower, chin + tilt * 0.6);
  ctx.quadraticCurveTo(x, chin + 10, x - lower, chin - tilt * 0.6);
  ctx.quadraticCurveTo(256 - w - 2, y + h * 0.62 - tilt, 256 - w, y - tilt);
  ctx.closePath();
  ctx.fillStyle = "#241414";
  ctx.fill();
  ctx.strokeStyle = "#181311";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#e7dfc6";
  for (const sign of [1,-1]) {
    const n = sign > 0 ? count : count - 1;
    const span = sign > 0 ? w : lower;
    for (let i = 0; i < n; i++) {
      if (gaps && (sign > 0 ? i === 1 || i === 4 : i === 3)) continue;
      const u = (2 * i + 1) / n - 1;
      const cx = (sign > 0 ? 256 : x) + u * span;
      const edge = sign > 0 ? y + u * tilt - 4 : chin + u * tilt * 0.6 + 3;
      const len = Math.min(24, h * (index === 6 ? 0.26 : 0.46)) * (0.75 + (i * 7 + index) % 5 * 0.08);
      const dx = span / n;
      ctx.beginPath();
      ctx.moveTo(cx - dx, edge - sign * 9);
      ctx.lineTo(cx + dx, edge - sign * 9);
      ctx.lineTo(cx + sign * 2, edge + sign * len);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
