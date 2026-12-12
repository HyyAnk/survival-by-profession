import { seatPair, hatchReach } from "./blocking.mjs";
import { soundReactions } from "./reaction.mjs";

function camera(t0, t1, pos0, look0, room, pos1 = pos0) {
  return { t0, t1, pos0, pos1, look0, look1: look0, lens: "normal", city: "keep", subjects: [], cut: { room } };
}

export function custodyPilot(scene, world, lines) {
  const { actors } = scene;
  const [right, left] = seatPair(world, "bench_bench");
  actors.dead2.motion.start = right;
  actors.dead3.motion.start = left;
  const { start, hands } = hatchReach(world, "cell_hatches");
  world.prefabs.find(p => p.id === "cell_hatches").openHatch = true;
  const cell = actors.dead5.motion;
  cell.start = start;
  cell.reach = cell.segs.flatMap((s, i) => s.clip === "z_reach_through" ?
    hands.map(h => ({ ...h, t0: s.t0, t1: cell.segs[i + 1].t0, fade: 0.18, fadeOut: 0.2 })) : []);

  // The stock forward lean puts the face outside this narrow opening.
  for (const seg of cell.segs) if (seg.clip === "z_reach_through") seg.clip = "idle_alert";
  const boom = lines.find(l => l.id === "s1_008");
  if (!boom || !/gym doors boom/i.test(boom.text)) throw new Error("Review changed gym cue");
  const event = {
    id: "gym-boom", source: boom.id, time: boom.a, target: [16.5, 1.9, -3.2],
    listeners: { you: "alert", pruitt: "turn", officer1: "glance", officer2: "busy", officer3: "busy", constable: "busy" },
  };
  // Replace only the three manual wall looks in this specific source take.
  for (const id of ["you", "pruitt", "officer1"]) {
    const m = actors[id].motion;
    const old = m.look.filter(k => k.t0 === 30.15 && String(k.target) === String(event.target));
    if (old.length !== 1) throw new Error("Review changed wall look for " + id);
    m.look = m.look.filter(k => k !== old[0]);
  }
  const reactions = soundReactions(actors, event, scene.duration);
  const turn = actors.pruitt.motion.segs.find(s => s.t0 === 30.15 && s.clip === "idle_alert");
  if (!turn) throw new Error("Review Pruitt's turn");
  turn.t0 = reactions.find(c => c.actor === "pruitt").t0;

  scene.camera = { fov: 47, shots: [
    camera(0, 6.5, [10.55, 1.44, -0.05], [11.9, 0.99, -3.5], "booking", [10.97, 1.33, -0.55]),
    { ...scene.camera.shots[0], t0: 6.5, t1: 25.2 },
    camera(25.2, 29.3, [17.36, 1.44, 0.28], [18, 1.33, -1.8], "cells", [17.83, 1.43, 0.03]),
    camera(29.3, 34.7, [13.14, 1.78, 3.48], [9.16, 1.31, 1.41], "booking", [12.95, 1.71, 3.37]),
    { ...scene.camera.shots[0], t0: 34.7 },
  ] };
  return { seats: [right, left], hatch: { start, hands }, event, reactions };
}
