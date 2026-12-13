// Atlas-locked woodland stands. The bake supplies species and safe roots; no second placement pass.
import { createNoise2D } from "../../atlas/vendor/simplex-noise.js";

export function woodland(seed = 7) {
  let s = (seed ^ 0x46704) >>> 0;
  const noise = createNoise2D(() => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  return (x, z) => {
    const stand = noise(x * 1.35, z * 1.35);
    const edge = noise(x * 5.3, z * 5.3);
    return Math.max(0, Math.min(1, 0.52 + stand * 0.43 + edge * 0.23));
  };
}

export function crownScale({ grove, conifer, willow, tone, stand }) {
  if (willow) return [1.15, 0.86 + 0.18 * tone];
  const width = grove ? 1.05 + 0.48 * stand : (conifer ? 1.46 : 1.42) + 1.19 * stand;
  const height = grove ? 0.68 + 0.28 * stand : (conifer ? 1.65 : 1.26) + 0.36 * stand + 0.41 * tone;
  return [width, height];
}
