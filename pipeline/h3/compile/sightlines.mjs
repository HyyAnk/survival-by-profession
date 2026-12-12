import { cameraAt } from "../../../channel/h3/engine/camera-kit.js";
import { project } from "../projection.mjs";

// Evaluate the actual line-up inside the group. City avoidance separately checks buildings and bystanders.
export function obstructionCost(shot, at) {
  let cost = 0;
  for (const k of [0,.25,.5,.75,.999]) {
    const t = shot.t0+(shot.t1-shot.t0)*k;
    const cam = cameraAt(shot,t,at);
    if (!cam) return Infinity;
    const heads = [];
    for (const id of shot.subjects) {
      const p = at(id,t);
      if (!p) continue;
      const h = project(cam,[p.hx,p.hy,p.hz]);
      if (!h || Math.abs(h.x)+.22*h.kx>1 || Math.abs(h.y)+.22*h.ky>1) cost += 3;
      if (!h) continue;
      for (const other of heads) {
        const separation = Math.hypot((h.x-other.x)*16/9,h.y-other.y);
        if (separation < .24*Math.max(h.ky,other.ky)) cost++;
      }
      heads.push(h);
    }
  }
  return cost;
}
