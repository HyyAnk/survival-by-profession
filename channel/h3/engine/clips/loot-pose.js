// Wrist targets in actor space, metres from the floor. Legs stay planted while the pelvis lowers.
import { searchPose } from "./survival-search.js";
const { body, armAt, stand, contacts, scale } = searchPose;

export function workPose({ height = .862, lean = .12, turn = 0, look = .12, gaze = 0, L, R, roll = 0, depth = .035 * lean } = {}) {
  const pose = { ...stand, ...body([0, height, depth], [.24*lean, 0, 0],
    [.39*lean, .35*turn, 0], [.37*lean, .65*turn, roll], [look, gaze, -.4*roll]) };
  for (const [side, target] of [["L", L], ["R", R]]) {
    if (!target) continue;
    const sign = side === "L" ? 1 : -1;
    Object.assign(pose, armAt(pose, side, target.map(n => n / scale), [sign*.8, -.72, -.38]));
  }
  return pose;
}

export function action(name, label, dur, frames, spec = {}) {
  return { name, label, dur, kind: "oneshot", base: stand, contacts, stand: true,
    expr: "focused", keys: frames.map(([u, p]) => ({u, ease: "inOut", pose: p ? workPose(p) : stand})), ...spec };
}
