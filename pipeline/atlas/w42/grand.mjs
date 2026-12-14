import { axes, curve, checkGrade } from '../w39/alignment.mjs';
import { underpass } from '../w41/underpass.mjs';
export function spine(site, axis, lift, width, half = 1000, plateau = 560) {
  const point = axes(site);
  const line = Array.from({ length: half / 2 + 1 }, (_, i) => {
    const s = i * 4 - half,
      t = Math.min(1, (half - Math.abs(s)) / (half - plateau));
    const y = lift * t * t * (3 - 2 * t) + 0.05;
    return axis ? point(0, s, y) : point(s, 0, y);
  });
  checkGrade(line);
  return { id: site.roads[axis], width, lanes: width >= 21 ? 6 : 4, twoWay: true, line, openings: [] };
}
export function slip(site, main, cross, sign, crest, reach = 460, bend = 67) {
  const p = axes(site),
    sin = Math.abs(Math.sin(site.angle)),
    h = main.line[main.line.length >> 1][1] - site.height,
    k = cross.line[cross.line.length >> 1][1] - site.height;
  const width = 8,
    a = (main.width + width) / 2 / sin,
    b = (cross.width + width) / 2 / sin;
  const at = (x, z, y) => p(x * sign, z * sign, y);
  const mid = (r) => (r.line.length - 1) * 2;
  const from = mid(main) + sign * (reach + 45 + a * Math.cos(site.angle) * Math.sign(Math.sin(site.angle)));
  const to = mid(cross) + sign * (reach + 45 + b * Math.cos(site.angle) * Math.sign(Math.sin(site.angle)));
  main.openings.push([sign, from - 45, from + 45]);
  cross.openings.push([-sign, to - 45, to + 45]);
  const line = curve([at(reach, a, h), at(bend, a, h), at(b, bend, k), at(b, reach, k)], site.height + crest);
  const parallel = (start) =>
    Array.from({ length: 23 }, (_, i) => {
      const s = reach + 4 * (start ? 23 - i : i + 1);
      return start ? at(s, a, h) : at(b, s, k);
    });
  const path = [...parallel(true), ...line, ...parallel(false)];
  const len = path.slice(1).reduce((s, [x, , z], i) => s + Math.hypot(x - path[i][0], z - path[i][2]), 0);
  return {
    id: site.id + (sign < 0 ? '-west' : '-east'),
    lanes: 2,
    width,
    line: path,
    from: { road: main.id, s: from },
    to: { road: cross.id, s: to },
    openings: [
      [1, 0, 92],
      [1, len - 92, len],
    ],
  };
}
export function grand(site) {
  const main = spine(site, 0, 16, 23),
    cross = spine(site, 1, 8, 17);
  const decks = [main, cross, slip(site, main, cross, -1, 24), slip(site, main, cross, 1, 18)];
  return { decks, bore: underpass(site) };
}
