import { readFileSync } from "node:fs";
import path from "node:path";
import { environmentOptions, previewVenue } from "../../../channel/h3/engine/venue-environment.js";
import { isDoor } from "../../../channel/h3/engine/venue-route.js";

const validId = s => typeof s==="string" && /^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$/.test(s);
function readPrior(from, current, out, episodeDir) {
  if (!/^H3-E[0-9]+$/.test(from?.episode) || !validId(from?.episode) || !validId(from?.stage) || !/^s\d+_/.test(from.stage)) throw new Error("Invalid predecessor episode or stage");
  const same = from.episode === current.episode;
  if (same && parseInt(from.stage.slice(1),10) >= parseInt(current.stage.slice(1),10))
    throw new Error("A venue predecessor must be an earlier stage");
  const root = same ? out : path.join(episodeDir(from.episode),"h3");
  const file = path.join(root,"stages",from.stage,"scene.json");
  const prior = JSON.parse(readFileSync(file,"utf8")).venueContinuity;
  if (!prior || prior.version !== 1 || prior.episode !== from.episode || prior.stage !== from.stage ||
      ["site","timeline","world","unit","unitVersion"].some(k=>prior[k]!==current[k]) ||
      !Number.isInteger(prior.day) || prior.day>current.day || !Array.isArray(prior.changes))
    throw new Error("Incompatible venue predecessor " + from.stage);
  return prior;
}

function move(c, prefabs, at, rooms) {
  const [low,high] = rooms[c.room].box;
  if (!Array.isArray(at) || at.length!==3 || !at.every((n,i)=>Number.isFinite(n) && low[i]<=n && n<=high[i]))
    throw new Error("Invalid inherited position " + c.id);
  const delta=at.map((v,i)=>v-c.at[i]);
  const shift=p=>p.map((v,i)=>v+delta[i]);
  for (const p of prefabs) if (c.prefabIds.includes(p.id)) {
    if (p.pos) p.pos=shift(p.pos);
    for (const part of [...(p.parts||[]),...(p.colliders||[])]) part.p=shift(part.p);
  }
  for (const [id,point] of Object.entries(c.anchors)) c.anchors[id]=shift(point);
  c.at=[...at];
}

function restore(world,changes) {
  const removed=new Set();
  for (const {id,at,open,on,absent} of changes) {
    if (!validId(id) || [open,on,absent].some(v=>v!==undefined && typeof v!=="boolean"))
      throw new Error("Invalid venue history entry " + id);
    const c=world.components?.find(c=>c.id===id);
    const door=world.prefabs.find(p=>p.id===id && isDoor(p));
    if (c && absent) { c.prefabIds.forEach(k=>removed.add(k)); continue; }
    if (c && at) move(c,world.prefabs,at,world.rooms);
    if (c && on!==undefined) c.on=on;
    if (open!==undefined) {
      if (door && !["broken","locked"].includes(door.state))
        Object.assign(door,{state:open?"open":"closed",open:Number(open)});
      else if (!door && c) c.open=open;
    }
  }
  if (removed.size) {
    world.prefabs=world.prefabs.filter(p=>!removed.has(p.id));
    world.components=world.components.filter(c=>!c.prefabIds.some(id=>removed.has(id)));
  }
  return world;
}

function accumulate(changes,events) {
  const next=new Map(changes.map(item=>[item.id,{...item}]));
  for (const {op,target:id,to,on} of events) {
    if (!["pickup","place","move","push","open","close","light"].includes(op)) continue;
    const item=next.get(id)||{id};
    if (op==="open" || op==="close") item.open=op==="open";
    else if (op==="light") item.on=on;
    else if (op==="pickup") item.absent=true;
    else Object.assign(item,{at:to,absent:false});
    next.set(id,item);
  }
  return [...next.values()];
}

// Explicit edges between frozen stage outputs, never a mutable shared "last visit".
export function venueVisit(options, { episode,stage,site,world,venue,day,hour,out,episodeDir }) {
  if (options===undefined) return null;
  if (!options || typeof options!=="object" || Array.isArray(options)) throw new Error("Expected venueEnvironment object");
  const {timeline,from,storyDay=day}=options;
  if (from!==undefined && !timeline) throw new Error("Venues need a timeline to inherit");
  const identity={version:1,episode,stage,site,world,unit:venue?.meta?.id || null,
    unitVersion:venue?.meta?.version || null,timeline,day:storyDay};
  if (timeline!==undefined && (![timeline,episode,stage,world,site].every(validId) || !Number.isInteger(storyDay) || storyDay<0))
    throw new Error("Invalid venue timeline, site, day or episode");
  const previous=from!==undefined ? readPrior(from,identity,out,episodeDir) : null;
  const optionsNow=environmentOptions({...previous?.environment,hour,...options});
  const changes=previous?.changes||[];
  const absent = new Set();
  return {
    options:optionsNow,
    sample(clean) {
      const next=restore(previewVenue(clean,optionsNow),changes);
      for (const c of clean.components || []) if (!next.components.some(other=>other.id===c.id)) absent.add(c.id);
      return next;
    },
    finish(scene) {
      if (timeline) scene.venueContinuity={...identity,environment:optionsNow,changes:accumulate(changes,[...[...absent].map(target=>({target,op:"pickup"})),...(scene.venueTimeline||[])])};
    },
  };
}

export function roomPatch(venue, room, world, state) {
  const override=venue?.states?.[state] || {};
  const patch=typeof override==="function" ? override({room,world:structuredClone(world),state}) :
    (override[room.id] ?? (["add","remove","timeline","aging","interiorDetail"].some(k=>Object.hasOwn(override,k)) ? override : {}));
  if (!patch || typeof patch!=="object" || Array.isArray(patch)) throw new Error("Invalid venue state patch for " + room.id);
  return patch;
}
