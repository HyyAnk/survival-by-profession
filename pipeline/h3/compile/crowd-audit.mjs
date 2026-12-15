import { compileCrowds, CROWD_SIM_HZ } from "../../../channel/h3/engine/crowd-sim.js";
import { rootAt } from "../../../channel/h3/engine/motion-track.js";
import { posedTracks } from "./cinematic-view.mjs";

export function simulateCrowds(scene, cast, world) {
  const tracks = posedTracks(scene, cast, world);
  const actorPosFn = (id, t) => {
    const a = scene.actors[id],
      track = tracks.get(id);
    if (!track || t < a.showAt || t >= (a.hideAt ?? Infinity)) return null;
    return rootAt(track, t);
  };
  return compileCrowds({ sceneSpec: structuredClone(scene), cast, world, actorPosFn, tracks });
}

// Measure actual crossings through this opening, not people merely ending up beyond its wall.
export function auditPassage(scene, cast, world, records, issue, simulation) {
  const passes = records.filter((r) => r.action === "pass" && r.status === "planned");
  if (!passes.length) return;
  const sim = simulation ?? simulateCrowds(scene, cast, world);
  for (const r of passes) {
    const d = sim.doors.get(r.door);
    const end = records.find((next) => next.id === r.id && next.ready > r.ready)?.ready ?? scene.duration;
    const start = records.findLast((prev) => prev.id === r.id && prev.ready < r.ready)?.ready ?? 0;
    const crossings = [];
    for (const m of sim.members) {
      if (m.crowdId !== r.id) continue;
      const depth = (p) => (p.x - d.cx) * d.nx + (p.z - d.cz) * d.nz;
      let old = depth(sim.evalMember(m.idx, start));
      for (let i = Math.floor(start * CROWD_SIM_HZ) + 1; i <= Math.ceil(end * CROWD_SIM_HZ); i++) {
        const t = Math.min(end, i / CROWD_SIM_HZ),
          p = sim.evalMember(m.idx, t),
          dist = depth(p);
        if (old * dist <= 0 && old !== dist && Math.abs((p.x - d.cx) * d.nz - (p.z - d.cz) * d.nx) <= d.halfW) {
          crossings.push(t);
          break;
        }
        old = dist;
      }
    }
    r.crossed = crossings.length;
    if (r.crossed) Object.assign(r, { firstCross: Math.min(...crossings), lastCross: Math.max(...crossings) });
    if (r.crossed !== r.count || r.firstCross < r.ready) {
      r.status = "review";
      r.reason =
        r.firstCross < r.ready ? "Check early crossing" : "Only " + r.crossed + "/" + r.count + " crossed " + r.door;
      issue(r);
    }
  }
}
