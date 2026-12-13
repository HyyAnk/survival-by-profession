// Clone only the swimmer's coloured textile and hair materials. Other actors may share cached originals.
import { Color } from "../vendor/three.module.js";
import { smooth01 } from "./motion.js";

export function swimWear(figure, cfg, track) {
  const intervals = track.segs.filter(s => s.clip?.aquatic);
  if (!intervals.length) return null;
  const tones = new Set(["shirt", "jacket", "coat", "trousers", "hoodie", "hairColor", "vest", "suit", "dress"]
    .map(k => cfg[k]).filter(v => typeof v === "string" || typeof v === "number").map(v => new Color(v).getHex()));
  const copies = new Map();
  function isolate(src) {
    if (!src?.color || !tones.has(src.color.getHex())) return src;
    if (!copies.has(src)) {
      const m = src.clone();
      m.onBeforeCompile = src.onBeforeCompile;
      m.customProgramCacheKey = src.customProgramCacheKey;
      copies.set(src, m);
    }
    return copies.get(src);
  }
  figure.root.traverse(obj => {
    if (!obj.isMesh) return;
    obj.material = Array.isArray(obj.material) ? obj.material.map(isolate) : isolate(obj.material);
  });
  return t => {
    let amount = 0;
    for (const s of intervals) {
      if (t < s.t0) break;
      amount = Math.max(amount, (s.t0 === 0 ? 1 : smooth01((t - s.t0) / 0.45)) * (1 - smooth01((t - s.t1) / 24)));
    }
    for (const [src, mat] of copies) {
      mat.color.copy(src.color).multiplyScalar(1 - 0.32 * amount);
      if (src.roughness != null) mat.roughness = src.roughness * (1 - 0.42 * amount);
    }
  };
}
