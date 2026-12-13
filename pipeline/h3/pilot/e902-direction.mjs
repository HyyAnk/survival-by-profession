import { gymContinuity } from "./gym-continuity.mjs";
import { checkInserts } from "../compile/emphasis.mjs";

export function dressRooms([,gym,locker]) {
  gymContinuity(gym);
  // The layout guessed three lockers for a named bench, on top of the actual lockers.
  const seen = new Set();
  locker.world.prefabs = locker.world.prefabs.filter(p => {
    if (p.id?.startsWith("locker_bench_locker_")) return false;
    if (p.item !== "locker_safe") return true;
    const point = p.pos.join();
    if (seen.has(point)) return false;
    seen.add(point);
    return true;
  });
  const [x,z] = locker.scene.actors.you.motion.start.pos;
  locker.world.prefabs.push({ id:"locker_bench",type:"holding_bench",pos:[x,0,z+.415],seatH:.412,width:1.88 });
}

export function directCustodyPart(stages,manifest,reports) {
  const [,gym,locker,control] = stages;
  const map = control.scene.overlays.shows.find(s => s.tracker?.unit === "U-9");
  for (const k of ["identity","loss"]) {
    const {line,after} = map.tracker[k];
    const at = reports[3].events.find(e => e.line === line)?.t;
    if (!(Math.abs(at-map.t0-after) < .002)) throw new Error("Early or missing tracker reveal " + line);
  }
  // Leave the map while the operator is talking. Return to the people for the name.
  map.t1 = reports[3].events.find(e => e.fact === "danny_assigned_u9").t - .18;
  const hold = (t0,t1,pos,look,intent,lens) => ({ t0,t1,intent,lens,subjects:["you"],
    pos0:pos,pos1:pos,look0:look,look1:look,cut:{room:"lockers"},city:"keep" });
  locker.scene.camera.shots = [
    hold(0,5.66,[-1.52,1.13,-1.79],[.22,.86,-.32],"observe",24),
    hold(5.66,8.45,[2.91,1.5,-1.77],[0,.83,-.5],"geography",24),
  ];
  const [first,pressure,quiet,reveal] = manifest.places;
  first.audio = [...new Set([...first.audio,"gym","movement"])];
  first.fadeOut = .12;
  pressure.fadeIn = .12;
  pressure.fadeOut = .46;
  quiet.fadeIn = .39;
  quiet.fadeOut = .33;
  reveal.fadeIn = .28;
  for (const cue of manifest.music_cues) {
    if (cue.from === "s1_022") Object.assign(cue,{mood:"suspense",vol:.78});
    if (cue.from === "s1_023") Object.assign(cue,{vol:.93,fadeOut:2.2});
    if (cue.from === "s1_039") Object.assign(cue,{mood:"suspense",vol:.59,fadeOut:2.3});
    if (cue.from === "s1_048") Object.assign(cue,{vol:.84,fadeIn:1.1});
    if (cue.t0 < reveal.start && cue.t1 > quiet.start) throw new Error("Music overlaps locker pause");
  }
  if (!gym.scene.crowds?.length || !locker.scene.actors.you.motion.add.some(a => a.clip === "hand_tremble"))
    throw new Error("Missing crowd or private reaction");
  const beats = ["custody","pressure","private tremor","revelation"];
  return stages.map(({scene},i) => ({ beat:beats[i],start:manifest.places[i].start,
    shots:scene.camera.shots.length,closeSeconds:checkInserts(scene.camera.shots,scene.duration) }));
}
