import { createNoise2D } from '../../../channel/atlas/vendor/simplex-noise.js';
import { KIND } from '../../../channel/h3/engine/land-trees.js';
import { clearance } from './clearance.mjs';
const clamp = (x) => Math.max(0, Math.min(1, x));
export function stands(l, T, data) {
  let seed = l.seed + 1987;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const field = createNoise2D(random),
    clear = clearance(l),
    [ox, oz] = l.frame.origin_km;
  const [w, d] = l.size_m.map((n) => n / 2);
  const pos = [],
    attr = [];
  const mountain = l.draft.poi === 'P01',
    farm = l.draft.poi === 'P15',
    step = mountain ? 6 : 8;
  for (let i = Math.floor((1000 * ox - w - 620) / step); i * step < 1000 * ox + w + 620; i++)
    for (let j = Math.floor((1000 * oz - d - 620) / step); j * step < 1000 * oz + d + 620; j++) {
      seed = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ l.seed) >>> 0;
      random();
      random();
      const X = (i + 0.06 + 0.88 * random()) * step,
        Z = (j + 0.06 + 0.88 * random()) * step,
        x = X - 1000 * ox,
        z = Z - 1000 * oz;
      const edge = clamp((620 - Math.max(Math.abs(x) - w, Math.abs(z) - d)) / 350);
      const stand = field(X / 313, Z / 313) * 0.66 + field(X / 115, Z / 115) * 0.28 + field(X / 34, Z / 34) * 0.12;
      const margin = Math.abs(field(X / 285 + 13, Z / 310));
      const density = mountain
        ? 0.86 * clamp((stand + 0.27) * 3.1)
        : farm
          ? 0.72 * clamp((stand - 0.25) * 5) + 0.25 * clamp(1 - margin * 13)
          : 0.52 * clamp((stand - 0.1) * 4);
      if (random() >= edge * density) continue;
      const east = X / 1000,
        south = Z / 1000;
      if (T.waterAt(east, south) || T.isUrban(east, south)) continue;
      const h = T.heightAt(east, south);
      const slope = Math.hypot(T.heightAt(east + 0.004, south) - h, T.heightAt(east, south + 0.004) - h) / 4;
      if (h > 1710 || slope > 0.86) continue;
      const scrub = random() < 0.23 || slope > 0.65,
        young = random() < 0.18;
      const kind = scrub ? KIND.scrub : mountain && random() < 0.91 ? KIND.conifer : KIND.broad;
      const r = (scrub ? 0.52 : young ? 1 : 1.85) + random() * (scrub ? 0.55 : young ? 0.65 : 1.06);
      if (!clear(x, z, r * 2.55 + 0.1)) continue;
      pos.push(x, h - 0.03, z);
      attr.push(kind, Math.round(10 * r), Math.floor(random() * 256), Math.floor(random() * 256));
    }
  for (const [west, east, base] of l.draft.windbreaks ?? []) {
    for (let i = 0; i < 2; i++)
      for (let x = west + i * 3; x < east; x += 6 + random() * 4) {
        const z = base + i * 7 + random() * 3;
        if (!clear(x, z, 4.3)) continue;
        pos.push(x, T.heightAt(ox + x / 1000, oz + z / 1000) - 0.42, z);
        attr.push(KIND.conifer, 17 + Math.floor(random() * 7), Math.floor(random() * 256), Math.floor(random() * 256));
      }
  }
  const P = new Float32Array(data.pos.length + pos.length),
    A = new Uint8Array(data.attr.length + attr.length);
  P.set(data.pos);
  P.set(pos, data.pos.length);
  A.set(data.attr);
  A.set(attr, data.attr.length);
  return { ...data, pos: P, attr: A, n: A.length / 4 };
}
