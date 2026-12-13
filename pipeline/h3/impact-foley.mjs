import { shotCues } from "../../channel/h3/engine/shot-contact.js";
import { prefabSurface } from "../../channel/h3/engine/impact-material.js";
import { warpStageTime } from "../../channel/h3/engine/looks.js";

const sounds = {
  cloth: ["fol-hit-blunt-1","fol-hit-blunt-2","fol-hit-blunt-3"],
  skin: ["fol-hit-fist-1","fol-hit-fist-2"],
  concrete: ["stone-hit","stone-crack-cobbles"],
  wood: ["wood-splinter","twig-snap-small"],
  metal: ["metal-clang","bin-clang"],
  dirt: ["fol-step-dirt-walk-1","fol-step-dirt-walk-2"],
  glass: ["glass-crack","roof-glass-crack-snap"],
};

function setMaterial(prefabs, p) {
  for (const sp of prefabs ?? []) {
    const kind = prefabSurface(sp);
    if (!kind || !sp.pos || !sp.size) continue;
    const size = sp.size.length === 2 ? [sp.size[0],0,sp.size[1]] : sp.size;
    if (p.every((x,i) => Math.abs(x-sp.pos[i]) <= size[i]/2+.035)) return kind;
  }
}

export function roomProfile(world, point, indoor) {
  if (!indoor) return "open";
  for (const [id,r] of Object.entries(world.rooms ?? {})) {
    if (!r?.box || r.box.length !== 2) continue;
    const [a,b] = r.box;
    if (!point.every((x,i) => x >= Math.min(a[i],b[i]) && x <= Math.max(a[i],b[i]))) continue;
    const w = Math.abs(a[0]-b[0]), d = Math.abs(a[2]-b[2]);
    return /corridor|hallway/i.test(id) || Math.max(w,d) > 3.2*Math.min(w,d) ? "corridor" : "room";
  }
  return /corridor|hallway/i.test(world.name ?? "") ? "corridor" : "room";
}

// Stage clocks can contain a hold or a speed ramp. Find their first crossing.
export function audioTime(scene, at) {
  if (!scene.time) return at;
  let lo = 0, hi = scene.duration;
  if (at < warpStageTime(scene.time,lo) || at > warpStageTime(scene.time,hi)) return null;
  for (let i=0; i<32; i++) {
    const mid = (lo+hi)/2;
    if (warpStageTime(scene.time,mid) < at) lo = mid;
    else hi = mid;
  }
  return +hi.toFixed(3);
}

export function impactFoley({scene, world, crowdSim, actorPosAt, spatialForPoint, addCue, floorGroup}) {
  function emit(k, ids, stageAt, vol, p, tag, material, seconds) {
    const at = audioTime(scene,stageAt);
    if (at == null || at >= scene.duration) return;
    const sp = spatialForPoint(p, stageAt);
    const space = roomProfile(world, p, sp.room);
    addCue(k, ids, at, vol * (1 - .55*sp.dist), tag, tag+stageAt, sp,
      { material, space, seconds, stageAt: +stageAt.toFixed(3) });
  }
  for (const ev of shotCues(scene)) {
    if (ev.crowdId) continue;
    const pos = ev.on && actorPosAt(ev.on,ev.impactT);
    const p = ev.target.toArray();
    if (pos) { p[0] = pos.x; p[2] = pos.z; }
    const kind = ev.material ?? (ev.on ? ev.zone === "head" ? "skin" : "cloth" : setMaterial(world.prefabs,p));
    if (!Object.hasOwn(sounds,kind)) continue;
    const tag = (ev.on ?? "set")+" "+kind;
    emit("hit",sounds[kind],ev.impactT,.63,p,tag,kind,kind === "metal" ? .42 : .27);
    if (kind === "cloth") emit("rustle",["cloth-rustle-soft","cloth-grab-soft","coat-rustle"],
      ev.impactT+.043,.28,p,tag+" shift",kind,.31);
  }
  for (const hit of crowdSim?.impacts ?? []) {
    const m = crowdSim.members[hit.i], end = hit.t + .49 + .13*m.seed;
    const kind = hit.zone === "head" ? "skin" : "cloth";
    const at = crowdSim.evalMember(hit.i,hit.t), p = [at.x,at.y+1,at.z];
    if (hit.primary) emit("hit",sounds[kind],hit.t,.54,p,"crowd "+hit.i,kind,.27);
    if (end >= scene.duration) continue;
    const down = crowdSim.evalMember(hit.i,end);
    emit("fall",floorGroup(down.x,down.z,end),end,.57,[down.x,down.y,down.z],"crowd land "+hit.i,"floor",.65);
  }
}

export function contactFilter(part) {
  if (!part.seconds) return "";
  const end = part.seconds;
  const room = part.space === "corridor" ? ",aecho=0.92:0.78:31|68|106:0.19|0.12|0.06" : "";
  return "silenceremove=start_periods=1:start_duration=0.002:start_threshold=-55dB:window=0.005," +
    "asetpts=PTS-STARTPTS,atrim=0:"+end+",afade=t=out:st="+(end-.07).toFixed(3)+":d=0.07"+room;
}
