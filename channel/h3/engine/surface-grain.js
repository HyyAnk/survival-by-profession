import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "../vendor/three.module.js";

// One tileable, linear 256 KiB data sheet per mounted set. R/G/B store
// successively finer deposits. Alpha supplies uncorrelated pores and flecks.
export function surfaceGrain() {
  const n = 256;
  const pixels = new Uint8Array(n * n * 4);
  let seed = 17417;
  function next() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed >>> 24;
  }
  const fade = x => x * x * (3 - 2 * x);
  for (const [channel, size] of [8, 32, 96, n].entries()) {
    const grid = Uint8Array.from({ length: size * size }, next);
    const at = (x, y) => grid[(y % size) * size + x % size];
    for (let j = 0; j < n; j++) {
      const y = j * size / n, v = Math.floor(y), b = fade(y - v);
      for (let i = 0; i < n; i++) {
        const x = i * size / n, u = Math.floor(x), a = fade(x - u);
        const top = at(u, v) * (1 - a) + at(u + 1, v) * a;
        const bottom = at(u, v + 1) * (1 - a) + at(u + 1, v + 1) * a;
        pixels[4 * (j * n + i) + channel] = Math.round(top * (1 - b) + bottom * b);
      }
    }
  }
  const texture = new DataTexture(pixels, n, n);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
