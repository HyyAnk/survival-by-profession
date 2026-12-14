// Architectural detail lives in the tile's existing material batches. No extra scene nodes.
import { BoxGeometry } from "../vendor/three.module.js";
const unit = new BoxGeometry().toNonIndexed();
const { position, normal } = unit.attributes;
export const cityTowers = new Set(["office_tower", "residential_tower", "office_midrise"]);

export function roofFixtures(parts, seed) {
  const deck = parts.find(p => p.name === "roof deck" && !p.rotY && p.mat === "roof_flat");
  if (!deck || parts.some(p => p.name === "helipad")) return [];
  const [x, base, z] = deck.at, [w, h, d] = deck.size, y = base + h;
  if (w < 10 || d < 9) return [];
  const blocked = [];
  for (const p of parts) {
    if (p === deck || !p.tris.some(v => v[1] > y + 0.01)) continue;
    const xs = p.tris.map(v => v[0]), zs = p.tris.map(v => v[2]);
    blocked.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]);
  }
  const boxes = [];
  for (const side of [1, -1]) {
    const cz = z + side * (d / 2 - 2);
    const bays = Math.min(5, Math.floor((w - 2) / 3.4));
    for (let i = 0; i < bays; i++) {
      const cx = x + (i - (bays - 1) / 2) * 3.4;
      if (blocked.some(([a,b,c,e]) => a < cx + 1.6 && b > cx - 1.6 && c < cz + 1.3 && e > cz - 1.3)) continue;
      const glass = (seed + side + i) % 3 === 0;
      const height = glass ? 0.38 : 0.95 + (seed % 4) * 0.19;
      boxes.push(["metal_dark", cx, y, cz, 2.8, 0.16, 2.1],
        [glass ? "glass_dark" : "metal", cx, y + 0.16, cz, 2.5, height, 1.85]);
      if (!glass) for (const dx of [-0.57, 0.57])
        boxes.push(["metal_dark", cx + dx, y + height + 0.16, cz, 0.86, 0.09, 1.28]);
    }
    if (boxes.length) break;
  }
  return boxes;
}

export function dressRoof(result, seed, slots) {
  for (const [key, x, y, z, w, h, d] of roofFixtures(result.parts, seed)) {
    if (!Array.isArray(slots[key]?.pos)) {
      slots[key] = { pos: Array.from(slots[key]?.pos ?? []), nrm: Array.from(slots[key]?.nrm ?? []) };
    }
    const batch = slots[key];
    for (let i = 0; i < position.count; i++) {
      batch.pos.push(x + w * position.getX(i), y + h * (position.getY(i) + 0.5), z + d * position.getZ(i));
      batch.nrm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
    }
    result.tris += 12;
  }
}
