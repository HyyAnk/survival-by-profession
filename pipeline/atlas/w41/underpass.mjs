import { axes, checkGrade } from '../w39/alignment.mjs';
export function underpass(site) {
  const point = axes(site),
    cut = site.kind === 'cut',
    half = cut ? 32 : 96,
    approach = cut ? 270 : 180;
  const offset = site.kind === 'stack' ? 52 : 0;
  const at = (x, dy) => point(x, offset, dy);
  const xz = ([x, , z]) => [x, z],
    id = site.id + '-bore';
  const line = [at(-half - approach, 0), at(-half, -7), at(half, -7), at(half + approach, 0)];
  checkGrade(line);
  const spec = {
    id,
    road: id,
    name: site.names[0],
    kind: 'road',
    line: line.slice(1, 3).map(xz),
    y: site.height - 7,
    approach,
    w: 15,
    h: 5.6,
  };
  const earthwork = { line: line.map(([x, , z]) => [x, z, site.height]), r: 19, blend: 24 };
  const tails = [-1, 1].map((sign) => [xz(at(sign * (half + approach), 0)), xz(at(sign * 660, 0))]);
  return { spec, earthwork, tails, route: { id, width: 12, lanes: 2, twoWay: true, line, kind: 'tunnel' } };
}
