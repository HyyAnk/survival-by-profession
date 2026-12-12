import { beat } from "./attention.mjs";

// Only an unoccupied stop gets follow-through. Upper-body clips persist until
// the next key (including a null release), unlike bounded reach and look cues.
function occupied(scene, id, t0, t1) {
  const actor = scene.actors[id], m = actor.motion;
  const overlaps = k => k.t0 < t1 && (k.t1 ?? Infinity) > t0;
  if (actor.showAt > t0 || actor.hideAt < t1 || m.ride?.length || m.layers?.length) return true;
  if (m.upper?.some((k, i) => k.clip && k.t0 < t1 && (k.t1 ?? m.upper[i+1]?.t0 ?? Infinity) > t0)) return true;
  if ([m.look, m.reach, m.aim, m.add, actor.eyes].some(track => track?.some(overlaps))) return true;
  if (scene.speech?.some(k => k.actor === id && overlaps(k))) return true;
  return scene.contacts?.some(k => [k.actor, k.by, k.on].includes(id) &&
    (k.t != null ? k.t >= t0 && k.t < t1 : overlaps(k)));
}

export function stageArrivals(scene, living) {
  for (const id of living) {
    const m = scene.actors[id]?.motion;
    if (!m?.segs) continue;
    for (const [i, stop] of m.segs.entries()) {
      const move = m.segs[i-1];
      if (stop.clip !== "idle_alert" || !move?.to || move.arrive !== stop.t0 ||
          !["walk", "jog", "run"].includes(move.clip) || stop.t0 - move.t0 < .4) continue;
      const t0 = stop.t0, t1 = +(t0 + (move.clip === "walk" ? .74 : .98)).toFixed(3);
      if (t1 > (m.segs[i+1]?.t0 ?? scene.duration) || occupied(scene, id, t0, t1)) continue;
      beat(m, "decelerate", t0, t1, move.clip === "walk" ? .45 : .82);
    }
    m.add?.sort((a, b) => a.t0 - b.t0);
  }
}
