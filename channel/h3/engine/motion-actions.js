// Finite performances own only the channels they key. Keep explicit world / pair constraints authoritative.
import { getClip, smooth01 } from "./motion.js";

export function actionLayers(actions, duration) {
  const layers = [];
  for (const { clip: name, t0, t1, fade = 0.18 } of actions ?? []) {
    const clip = getClip(name);
    if (!clip?.performance) throw new Error("[H3 action] Unknown performance: " + name);
    const end = Math.min(duration, t1 ?? t0 + clip.dur);
    if (![t0, end, fade].every(Number.isFinite) || t0 < 0 || t0 >= duration || end <= t0 || fade <= 0)
      throw new Error("[H3 action] Invalid interval for " + name);
    const overlap = layers.find(a => a.end > t0 && a.start < end &&
      Object.keys(a.mask).some(key => clip.mask[key]));
    if (overlap) throw new Error("[H3 action] Joint conflict: " + overlap.name + " / " + name);
    const edge = Math.min(fade, (end - t0) / 3);
    layers.push({ name, start: t0, end, edge, mask: clip.mask, release: clip.release,
      segs: [{ t0, clip: name, fade: edge, rate: clip.dur / (end - t0) },
        { t0: end - edge, clip: null, fade: edge }] });
  }
  return layers;
}

export function gripWeight(actions, reach, t) {
  if (!reach.target?.vehicle || !/^(wheel_[lr]|grip_bar_[lr])$/.test(reach.target.point)) return 1;
  for (const a of actions) {
    if (t <= a.start || t >= a.end || !a.release?.includes(reach.limb)) continue;
    return 1 - smooth01(Math.min(t - a.start, a.end - t) / a.edge);
  }
  return 1;
}
