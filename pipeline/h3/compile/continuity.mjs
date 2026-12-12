import { axisSide, cameraAt } from "../../../channel/h3/engine/camera-kit.js";
import { composeShot } from "./composition.mjs";
import { obstructionCost } from "./sightlines.mjs";
import { fitOptics } from "./optics.mjs";

function screenTravel(id, shot, cam, position) {
  const a = position(id, shot.t0), b = position(id, shot.t1);
  if (!a || !b) return 0;
  const x = cam.pos[0]-cam.look[0], z = cam.pos[2]-cam.look[2];
  const lateral = ((b[0]-a[0])*z - (b[1]-a[1])*x)/(Math.hypot(x,z) || 1);
  return Math.abs(lateral) < .3 ? 0 : Math.sign(lateral);
}

// Compare the two sides of a cut in the same actor order, including a reversed speaker pair.
export function directSequence(drafts, position, zones) {
  const at = (id,t) => {
    const p = position(id,t);
    return p && {x:p[0], z:p[1], hx:p[0], hz:p[1], hy:1.5};
  };
  const result = [];
  for (const draft of drafts) {
    const prev = result.at(-1);
    if (!draft.frame || draft.frame.vehicle) { result.push(draft); continue; }
    const shot = composeShot(draft, position);
    const shared = prev?.frame && !prev.frame.vehicle && prev.look === shot.look
      ? prev.subjects.filter(id => shot.subjects.includes(id)) : [];
    const pair = shared.slice(0,2);
    const before = shared.length && cameraAt(prev, prev.t1-.001, at);
    const priorSide = before && pair.length === 2 && axisSide(pair, before, at, prev.t1-.001);
    const walker = shared.length === 1 && shared[0];
    const direction = before && walker && screenTravel(walker, prev, before, position);
    if (shot.subjects.length === 2) shot.frame.axis = shot.subjects;
    // A change of threat needs enough surrounding space to locate it.
    if (shot.intent === "action" && prev?.intent === "action" && shared.length < 2 &&
        shot.subjects.some(id => !shared.includes(id))) shot.frame.size = Math.max(3.4, shot.frame.size);
    let chosen, best = Infinity;
    for (const turn of [0, -35, 35, -75, 75, 180]) {
      const frame = {...shot.frame, from:shot.frame.from + turn};
      const next = fitOptics({...shot,frame}, position, zones);
      chosen ??= next;
      if (!priorSide && !direction && shot.subjects.length === 1) break;
      const cam = cameraAt(next, shot.t0, at);
      if (!cam || (priorSide && axisSide(pair,cam,at,shot.t0) !== priorSide)) continue;
      if (direction && screenTravel(walker, next, cam, position) === -direction) continue;
      const cost = obstructionCost(next,at) + Math.abs(turn)/180;
      if (cost < best) { chosen = next; best = cost; }
      if (cost === 0) break;
    }
    result.push(chosen);
  }
  return result;
}
