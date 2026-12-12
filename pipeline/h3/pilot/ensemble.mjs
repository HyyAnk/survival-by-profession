import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, rootAt } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { applyAttention, beat, replaceWindow, resolveAttention } from "../compile/attention.mjs";

const latency = { you: .11, pruitt: .21, constable: .17, officer1: .27, officer2: .34, officer3: .4, dead2: .33, dead3: .62 };

function causes(scene, world, lines) {
  const time = id => lines.find(l => l.id === id).a;
  const door = id => world.prefabs.find(p => p.id === id);
  const team = ["you", "pruitt", "constable", "officer1", "officer2", "officer3"];
  const event = (id, time, source, kind, radius, witnesses = team) => ({ id, time, source, kind, radius, witnesses });
  const cell = door("cell_4"), hatch = door("cell_hatches");
  return [
    event("arrival", time("s1_002"), "you", "follow", 12, ["pruitt","officer3"]),
    event("struggle", scene.actors.dead1.motion.segs[1].t0, "dead1", "follow", 8, ["dead2","dead3","constable","you"]),
    event("recoil", scene.actors.officer1.motion.segs.find(s => s.clip === "bitten_recoil_arm").t0,
      "officer1", "shock", 9, ["you","pruitt","constable","officer2","officer3","dead2","dead3"]),
    event("call", time("s1_004"), "pruitt", "follow", 6, ["you","officer1","constable"]),
    event("rise", scene.actors.dead2.motion.segs.find(s => s.clip === "sit_chair_up").t0,
      "dead2", "follow", 5.8, ["constable","pruitt","officer3"]),
    event("fall", scene.actors.constable.motion.segs.find(s => s.clip === "pulled_down").t0,
      "constable", "shock", 8, ["pruitt","you","officer1","officer3"]),
    event("gym-1", time("s1_008"), [16.5,1.9,-3.2], "listen", 11),
    ...scene.shots.map(({ t, actor }, i) => event("report-" + (i + 1), t, actor, "shock", 8.2, team.slice(1))),
    event("rattle", cell.swing.rattle[0], cell.pos, "listen", 10.5),
    event("cell", cell.openAnim.openStart, cell.pos, "follow", 12),
    event("hatch", hatch.openAnim.openStart, hatch.pos, "follow", 12),
    event("protest", time("s1_016"), "pruitt", "follow", 6, ["you","officer1","officer2","officer3","constable"]),
    event("answer", time("s1_017"), "you", "shock", 4, ["pruitt","constable"]),
    event("gym-2", time("s1_019"), [26,1.52,0], "listen", 21),
    event("warning", time("s1_020"), "constable", "follow", 6, ["you","pruitt","officer1"]),
  ].sort((a,b) => a.time - b.time);
}

function gesture(m, mask, clip, start, end, fade = .24) {
  (m.layers ??= []).push({ mask, segs: [
    { t0: 0, clip: null }, { t0: start, clip, fade }, { t0: end, clip: null, fade },
  ] });
}

function bench(actors) {
  for (const [id, offset] of [["dead2",0],["dead3",1.42]]) {
    const a = actors[id], m = a.motion;
    m.look = m.look.filter(l => l.t0 >= 17);
    beat(m,"sag_forward",.2 + offset,6.8 + offset,1.12);
    beat(m,"sag_forward",9.3 + offset,16.96 + offset * .46,.89);
    gesture(m, "armR", "reach_forward", 4.48 + offset, 6.27 + offset, .48);
    gesture(m, "armL", "reach_forward", 14.38 + offset, 16.89 + offset * .45, .44);
    const wake = 4.05 + offset;
    a.exprTracks = replaceWindow(a.exprTracks, {t0: 0, t1: wake, expr: "dead_closed"});
    a.exprTracks = replaceWindow(a.exprTracks, {t0: wake + .62, t1: wake + 1.42, expr: "bite_open"});
  }
}

function hatchHands(m) {
  for (const r of m.reach) {
    const [x,y,z] = r.target, left = r.limb === "handL";
    const keys = [];
    let t = r.t0 + (left ? .64 : .32);
    for (let i = 0; t < r.t1 - .21; i++) {
      const pull = i % 2 === 0;
      const inward = (left ? -1 : 1) * (pull ? .058 : .002);
      keys.push({ t: +t.toFixed(3), pos: [x + inward, y + (left ? 1 : -1) * (pull ? .049 : -.007), z + (pull ? -.06 : .08)] });
      t += (left ? .54 : .43) + (i % 3) * .095;
    }
    r.path = keys;
  }
}

function supportingAction(a, decisions) {
  const p = a.pruitt.motion, c = a.constable.motion;
  const listen = decisions.find(d => d.actor === "pruitt" && d.event === "gym-1" && d.mode === "listen");
  if (!listen) throw new Error("Review Pruitt's first gym cue");
  const turn = p.segs.find(s => s.t0 === 30.4 && s.clip === "idle_alert");
  if (!turn) throw new Error("Review Pruitt’s blocking at the first gym cue");
  turn.t0 = listen.t0;
  p.upper.find(s => s.t0 === 30.1).t0 = listen.t0;
  gesture(p,"armL","hand_to_ear",listen.t0 + .3,33.99,.33);
  gesture(p,"armL","talk",14.17,15.72);
  gesture(p,"arms","hands_to_face",35.86,37.44,.32);
  gesture(p,"arms","hands_to_face",70.54,72.87,.43);
  beat(p,"appeal",13.72,15.95,.84);
  beat(p,"appeal",65.87,69.78,.94);
  gesture(p,"armL","talk",67.18,69.53);
  gesture(c,"armL","hand_to_ear",75.23,77.71,.32);
  beat(c,"appeal",78.14,80.85,.76);
  beat(a.you.motion,"catch_breath",.48,2.75,.59);
  beat(a.you.motion,"appeal",70.02,71.27,.58);
  beat(a.you.motion,"sag_forward",71.5,74.29,.56);
  beat(a.officer1.motion,"sag_forward",8.32,10.61,.88);
  beat(a.officer3.motion,"catch_breath",16.01,17.42,.51);
  const rattle = decisions.find(d => d.event === "rattle" && d.actor === "constable");
  if (rattle?.mode === "glance") {
    // His arms are occupied. Let the head lead the return to the corridor.
    gesture(c,"head","shake_head",rattle.t0 + .08,46.33,.15);
    a.constable.exprTracks = replaceWindow(a.constable.exprTracks, {t0:rattle.t0,t1:46.35,expr:"surprised"});
  }
  beat(a.officer1.motion,"sag_forward",59.12,62.85,.87);
  gesture(a.officer2.motion,"head","shake_head",60.53,61.89,.23);
  beat(a.officer3.motion,"sag_forward",61.07,64.5,.82);
  beat(a.dead3.motion,"sag_forward",47.56,49.82,.74);
  beat(a.dead4.motion,"listen_right",52.03,54.26,.77);
  beat(a.dead4.motion,"appeal",54.62,57.79,.72);
  beat(a.dead5.motion,"listen_left",61.49,64.82,.69);
}

export function perform(scene, world, cast, lines) {
  const events = causes(scene, world, lines);
  const tracks = compileSceneTracks(structuredClone(scene), Object.entries(cast.actors),
    (_, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), null, world);
  const decisions = resolveAttention(scene, events, (id, time, facing) => {
    const {x,z,yaw} = rootAt(tracks.get(id), time);
    return facing ? [x,1.45,z,yaw] : [x,1.45,z];
  }, latency);
  for (const {motion: m} of Object.values(scene.actors)) {
    if (m.add) m.add = m.add.filter(k => !k.clip.startsWith("flinch_"));
    if (m.look) m.look = m.look.filter(k => k.event !== "gym-boom");
  }
  bench(scene.actors);
  hatchHands(scene.actors.dead5.motion);
  applyAttention(scene.actors, decisions);
  supportingAction(scene.actors, decisions);
  return { events, decisions };
}
