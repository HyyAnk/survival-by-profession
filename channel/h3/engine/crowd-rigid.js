import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.js";

const cache = new WeakMap();

// The GLB fingers and shoe uppers alone cost about 41k triangles per figure.
// Merge vertices in small local-space cells once per rigid asset, preserving baked colour.
// Never touch the source buffers shared by full-size actors.
export function crowdRigidGeometry(source, cell) {
  if (!source.index || source.index.count < 6000 || source.attributes.skinIndex) return source;
  const cached = cache.get(source);
  if (cached?.cell === cell) return cached.geometry;
  const position = source.attributes.position;
  const grid = new Map();
  const remap = new Uint32Array(position.count);
  const counts = [];
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map(v => Math.round(v / cell)).join(",");
    if (!grid.has(key)) grid.set(key, grid.size);
    const j = grid.get(key);
    remap[i] = j;
    counts[j] = (counts[j] ?? 0) + 1;
  }
  const indices = [], src = source.index.array;
  for (let i = 0; i < src.length; i += 3) {
    const a = remap[src[i]], b = remap[src[i+1]], c = remap[src[i+2]];
    if (a !== b && b !== c && c !== a) indices.push(a, b, c);
  }
  if (!indices.length) return source;
  const geometry = new BufferGeometry();
  geometry.setIndex(indices);
  for (const name of ["position", "normal", "color"]) {
    const attr = source.attributes[name];
    if (!attr) continue;
    const width = attr.itemSize;
    const values = new Float32Array(grid.size * width);
    for (let i = 0; i < attr.count; i++) {
      const j = remap[i];
      for (let k = 0; k < width; k++) values[j*width+k] += attr.array[i*width+k] / counts[j];
    }
    geometry.setAttribute(name, new Float32BufferAttribute(values, width));
  }
  geometry.normalizeNormals();
  cache.set(source, { cell, geometry });
  return geometry;
}

export function fitCrowdExtremities(fig) {
  for (const joint of [fig.handL, fig.handR, fig.ankleL, fig.ankleR]) {
    const cell = joint === fig.handL || joint === fig.handR ? 0.008 : 0.012;
    joint.traverseVisible(part => {
      if (part.isMesh) part.geometry = crowdRigidGeometry(part.geometry, cell);
    });
  }
}
