import { getClip } from "../../../channel/h3/engine/clips/index.js";
import { carryHats } from "../compile/hat-continuity.mjs";

function doorExit(p, duration) {
  const a = p.openAnim;
  const initial = { state:p.state,openAngle:p.openAngle,ajarAngle:p.ajarAngle,openHatch:p.openHatch };
  if (!a || duration <= a.openStart) return initial;
  const closing = a.closeStart != null && duration > a.closeStart;
  const finish = closing ? a.closeStart + (a.closeDur ?? .8) : a.openStart + (a.openDur ?? .8);
  if (duration < finish) throw new Error("Door still moving at ellipsis: " + p.id);
  if (closing && a.restAngle == null) return initial;
  const angle = Math.abs(closing ? a.restAngle : a.openAngle ?? (p.type === "cell_door" ? 1.55 : 1.38));
  return { ...initial,state:angle === 0 ? "closed" : angle < 1 ? "ajar" : "open",openAngle:angle,ajarAngle:angle };
}

function releasedItems(scene) {
  const props = new Map();
  for (const item of scene.items ?? []) {
    const last = item.attach?.findLast(a => a.t <= scene.duration);
    if (last?.mode === "world") props.set(item.name,{ ...item,attach:[{...last,t:0}] });
    if (item.at?.world) props.set(item.id,item);
  }
  const events=[];
  for (const {motion} of Object.values(scene.actors ?? {})) {
    const starts=new Map();
    for (const e of motion?.items ?? []) {
      if (e.act === "take" && Number.isFinite(e.t)) starts.set(e.item,e.t);
      let t = e.t;
      if (t === "clip" && e.act === "put") {
        const seg = motion.segs.find(s => s.t0 >= (starts.get(e.item) ?? 0) && getClip(s.clip)?.release);
        if (!seg) continue;
        const clip = getClip(seg.clip);
        t = seg.t0 + clip.dur * clip.release.u / (seg.rate ?? 1);
      }
      if (Number.isFinite(t) && t <= scene.duration) events.push({...e,t});
    }
  }
  // A second performer can take an item from the first. Actor iteration
  // order must never undo a later placement in the same room.
  for (const e of events.sort((a,b)=>a.t-b.t)) {
    const item = scene.items?.find(i => i.id === e.item);
    if (item && e.act === "put" && e.to?.world) props.set(e.item,{ ...item,at:e.to });
    if (e.act === "take") props.delete(e.item);
  }
  return props;
}

// A room can be revisited after an ellipsis. A venue with explicit history owns its own restoration.
export function carryRooms(stages) {
  const rooms = new Map(), carried = new Set(), hats = new Map();
  return stages.map(({scene,world,room,id}) => {
    const key = room ?? id;
    carryHats(hats,key,scene);
    const prior = scene.venueContinuity ? null : rooms.get(key);
    const doors = new Map();
    for (const p of world.prefabs ?? []) {
      if (!p.id || !["hinged_door","cell_door","gym_double_doors"].includes(p.type)) continue;
      const prev = prior?.doors.get(p.id);
      if (prev && prev.type !== p.type) throw new Error("Door identity changed " + p.id);
      if (prev && !p.venueDoors && !["locked","broken"].includes(p.state)) Object.assign(p,prev.exit);
      doors.set(p.id,{ type:p.type,entry:p.state,exit:doorExit(p,scene.duration) });
    }
    const declared = new Set((scene.items ?? []).map(i => i.name ?? i.id));
    for (const [name,item] of prior?.props ?? []) {
      if (!declared.has(name) && !carried.has(name)) (scene.items ??= []).push(structuredClone(item));
    }
    const props = releasedItems(scene);
    for (const item of scene.items ?? []) {
      if (!item.name) continue;
      if (props.has(item.name)) carried.delete(item.name);
      else {
        carried.add(item.name);
        for (const saved of rooms.values()) saved.props.delete(item.name);
      }
    }
    rooms.set(key,{ id,doors,props });
    return { id,room:key,previous:prior?.id ?? null,doors:Object.fromEntries(doors),
      ...(scene.hatMotions?.length ? {hats:scene.hatMotions.map(c => c.id)} : {}),
      props:structuredClone(Object.fromEntries(props)),venue:scene.venueContinuity ?? null };
  });
}
