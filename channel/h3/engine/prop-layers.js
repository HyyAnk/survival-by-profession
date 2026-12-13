import { blendQPose, maskOf } from "./motion.js";

// Keep one timeline per owner, even when successive clips animate different joints.
export function propMask(seg, fallback) {
  return seg.clipMask ? maskOf(seg.clip?.mask) || fallback : fallback;
}

export function blendPropLayer(base, active, fallback, sample) {
  let result = base;
  for (let i = active.length - 1; i >= 0; i--) {
    const { seg, w } = active[i];
    const target = seg.clip ? blendQPose(base, sample(seg), 1, propMask(seg, fallback)) : base;
    result = blendQPose(result, target, w);
  }
  return result;
}

export function layerHands(previous, next, mask) {
  if (next == null) return previous;
  const left = !mask || mask.wristL || mask.shL;
  const right = !mask || mask.wristR || mask.shR;
  if (left && right && (typeof next === "string" || (next.L && next.R))) return next;
  const hands = typeof previous === "string" ? { L: previous, R: previous } : { ...previous };
  for (const side of ["L", "R"]) {
    const shape = typeof next === "string" ? next : next[side];
    if (shape && (side === "L" ? left : right)) hands[side] = shape;
  }
  return Object.keys(hands).length ? hands : previous;
}
