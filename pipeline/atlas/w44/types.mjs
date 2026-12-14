import { grand, spine, slip } from '../w42/grand.mjs';
import { underpass } from '../w41/underpass.mjs';
import { axes, curve, stations, checkGrade } from '../w39/alignment.mjs';

// Keep the tangent merge lanes and replace only the middle curve with a three-quarter turn.
function loop(site, main, cross, sign, radius) {
  const r = slip(site, main, cross, sign, 19);
  const p = axes(site),
    scale = Math.abs(Math.sin(site.angle)),
    a = (main.width + 8) / 2 / scale,
    b = (cross.width + 8) / 2 / scale;
  const at = (x, z) => p(sign * x, sign * z, 24);
  const arc = Array.from({ length: 97 }, (_, i) => {
    const angle = Math.PI / 2 + (i * Math.PI) / 64;
    const point = at(b - radius + radius * Math.cos(angle), a - radius + radius * Math.sin(angle));
    const t = i / 96;
    point[1] += 8 * (1 - t * t * (3 - 2 * t));
    return point;
  });
  const climb = curve([r.line[23], at(310, a), at(150, a), arc[0]], site.height + 32);
  const fall = curve([arc.at(-1), at(b, 150), at(b, 310), r.line.at(-24)], site.height + 24);
  r.line = [...r.line.slice(0, 23), ...climb, ...arc.slice(1, -1), ...fall, ...r.line.slice(-23)];
  const length = stations(r.line).at(-1);
  r.openings[1] = [1, length - 92, length];
  checkGrade(r.line);
  return r;
}
export function design(site) {
  switch (site.kind) {
    case 'stack':
      return grand(site);
    case 'underpass':
    case 'cut':
      return { decks: [], bore: underpass(site) };
    case 'low':
      return { decks: [spine(site, 0, 7, 16, 840, 300)] };
    case 'viaduct':
      return { decks: [spine(site, 0, 11, 22)] };
    case 'flyover':
    case 'trumpet':
    case 'loop': {
      const main = spine(site, 0, 16, site.kind === 'flyover' ? 18 : 23),
        cross = spine(site, 1, 8, 17);
      const decks = [main, cross];
      if (site.kind === 'flyover') decks.push(slip(site, main, cross, -1, 19, 430, 105));
      else {
        decks.push(loop(site, main, cross, -1, site.kind === 'trumpet' ? 91 : 74));
        if (site.kind === 'loop') decks.push(slip(site, main, cross, 1, 19, 460, 226));
      }
      return { decks };
    }
    default:
      throw Error('Unknown junction type ' + site.kind);
  }
}
