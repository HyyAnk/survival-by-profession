import { batch, frames, distance } from './sections.js';

function segment(out, r, a, b) {
  const h = r.width / 2,
    { band } = out;
  band('concrete', a, b, -h, h, -0.08, -0.62);
  band('girder', a, b, -h * 0.74, h * 0.74, -0.62, -1.52);
  band('asphalt', a, b, -h + 0.02, h - 0.02, 0, -0.08);
  for (let k = 1; k < r.lanes; k++) {
    const u = -h + (k * r.width) / r.lanes;
    if (r.twoWay && k === r.lanes / 2) band('amber', a, b, u - 0.11, u + 0.11, 0.026);
    else if (Math.floor(a.s / 6) % 2 === 0) band('paint', a, b, u - 0.08, u + 0.08, 0.025);
  }
  for (const side of [-1, 1]) {
    const open = r.openings?.some(([dir, start, end]) => dir === side && a.s < end && b.s > start);
    if (open) continue;
    const [x, y, z] = a.point(side * (h - 0.23), 0),
      [X, Y, Z] = b.point(side * (h - 0.23), 0);
    out.colliders.push({
      id: r.id + ':rail:' + out.colliders.length,
      model: 'junction-rail',
      center: [(x + X) / 2, (z + Z) / 2],
      half: [Math.hypot(X - x, Z - z) / 2, 0.22],
      rot: -Math.atan2(Z - z, X - x),
      y0: Math.min(y, Y),
      h: 0.97 + Math.abs(Y - y),
    });
    const u = side * (h - 0.23),
      v = side * (h - 0.8);
    band('edge', a, b, u - 0.22, u + 0.22, 0.83, 0);
    band('steel', a, b, u - 0.09, u + 0.09, 0.97, 0.83);
    band('paint', a, b, v - 0.075, v + 0.075, 0.025);
  }
}
function pier(out, r, f, ground) {
  const h = f.y - ground(f.x, f.z);
  if (h < 3.4) return;
  const width = r.width > 13 ? 3.4 : 2.25;
  out.box('concrete', f, 0, -h - 0.6, width, h - 2.2, 2.25);
  out.box('edge', f, 0, -2.85, r.width * 0.76, 1.03, 2.55);
  for (const dir of [-1, 1]) out.box('steel', f, dir * r.width * 0.23, -1.82, 0.8, 0.31, 1.25);
  out.colliders.push({
    id: r.id + ':pier:' + out.colliders.length,
    model: 'pier',
    center: [f.x, f.z],
    half: [1.15, width / 2],
    rot: f.rot,
    y0: f.y - h,
    h: h - 2.8,
  });
}
function lamp(out, f, h) {
  const u = h - 0.24;
  out.box('steel', f, u, 0.9, 0.14, 6.5, 0.14);
  out.box('steel', f, u - 1, 7.32, 2.1, 0.14, 0.16);
  out.box('lamp', f, u - 2, 7.15, 0.65, 0.2, 0.42);
}
export function decks(routes, ground, exclusions = []) {
  const out = batch();
  for (const r of routes) {
    const line = frames(r.line);
    let nextPier = 17,
      nextLamp = 22,
      nextJoint = 58;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        f = line[i];
      segment(out, r, a, f);
      if (f.s >= nextJoint) {
        out.box('steel', f, 0, 0.009, r.width - 0.8, 0.01, 0.19);
        nextJoint += 61;
      }
      if (f.s >= nextLamp && !r.openings?.some(([dir, start, end]) => dir === 1 && f.s >= start && f.s <= end)) {
        if (!routes.some((q) => q !== r && distance(f.x, f.z, q.line) < q.width / 2 + r.width / 2 + 2))
          lamp(out, f, r.width / 2);
        nextLamp += 57;
      }
      if (f.s < nextPier || line.at(-1).s - f.s < 9) continue;
      if ([...routes, ...exclusions].some((q) => q !== r && distance(f.x, f.z, q.line) < q.width / 2 + 4)) continue;
      if (r.from && line.some((g) => Math.abs(f.s - g.s) > 35 && Math.hypot(f.x - g.x, f.z - g.z) < r.width / 2 + 6))
        continue;
      pier(out, r, f, ground);
      nextPier = f.s + 34;
    }
  }
  return out;
}
