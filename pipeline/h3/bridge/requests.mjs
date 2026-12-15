import {VERBS} from "../compile/lexicon.mjs";
import {clips} from "./capabilities.mjs";
import {performers} from "./beats.mjs";

const order = ["story","production","optional"];
const cues = new Set(VERBS.flatMap(clips));
export function prioritize(rows) {
  const unique = new Map();
  for (const row of rows) {
    const priority = order.includes(row.priority) ? row.priority : "production";
    const key = JSON.stringify([row.kind,row.what,row.ref,row.scene,row.day,row.line,row.origin]);
    if (!unique.has(key) || order.indexOf(priority)<order.indexOf(unique.get(key).priority))
      unique.set(key,{...row,priority});
  }
  return [...unique.values()].sort((a,b)=>order.indexOf(a.priority)-order.indexOf(b.priority));
}

export function requirements(scenes,registry) {
  const rows = [];
  for (const scene of scenes) {
    const add = (kind,what,priority="production",line)=>rows.push({kind,what,priority,scene:scene.n,line});
    for (const beat of scene.reading??[])
      for (const reason of beat.review) add("direction",reason,"production",beat.line);
    if (!scene.direction.intent) add("direction","Review intent for "+scene.place);
    if (scene.nonRoadNotice) add("vehicle","Verify manual staging for "+scene.nonRoadNotice);
    for (const vehicle of scene.vehicles) add("vehicle","Verify model "+vehicle.model.id);
    for (const show of scene.direction.show??[]) add("show","Verify overlay "+show);
    for (const line of scene.lines) {
      const d = line.direction;
      for (const {actor,cue} of performers(d))
        add("performance","Check "+actor+" · "+cue.pose+(cue.persist?" · "+cue.persist:""),"production",line.id);
      if (d?.crowd) add("crowd","Check "+d.crowd.group+" · "+d.crowd.action+(d.crowd.door?" · "+d.crowd.door:""),"production",line.id);
      if (d?.camera) add("camera","Verify "+d.camera+" shot for "+(d.focus??d.actor),"production",line.id);
      if (d?.spatial?.give) add("interaction","Verify transfer of "+d.spatial.give+" from "+d.actor+" to "+d.spatial.to,"production",line.id);
      if (d?.detail) add("direction","Check visible detail · "+d.detail,"story",line.id);
      if (d?.sound) add("sound","Check sound · "+d.sound,"production",line.id);
      if (d && !d.performance && !d.crowd && !scene.actions.some(a=>a.line===line.id))
        add("action","Review performance · "+d.actor+" · "+d.visual,"production",line.id);
      if (line.tags?.some(tag=>/^(FIGHT|MASS_KILL)/.test(tag))) add("action","Review staged action", "production",line.id);
      if (line.tags?.includes("BEAT") && !scene.actions.some(a=>a.line===line.id))
        add("action","Check visual beat · "+line.text,"production",line.id);
    }
    for (const action of scene.actions)
      for (const cue of action.cues) add("move","Verify compiler cue "+cue,"production",action.line);
  }
  return [...rows,...featureRequests(scenes,registry)];
}

export function featureRequests(scenes,registry) {
  const rows = [];
  for (const scene of scenes) {
    if (!Array.isArray(scene.features)) throw new Error("Expected scene features");
    for (const feature of scene.features) {
      const {id,priority="production",line} = feature;
      if (typeof id!=="string" || !id.trim() || !order.includes(priority) ||
          (line!==undefined && ![scene.bar,scene.castLine,...scene.lines].some(l=>l && l.id===line)) ||
          Object.keys(feature).some(k=>!["id","priority","line"].includes(k))) throw new Error("Invalid scene feature");
      const item = registry.entries.find(row=>row.id===id);
      // Even a measured demo of this operation cannot close a specific scene request.
      let status = item?.engine ? "compiler unconfirmed" : "unknown";
      if ((item?.compiler && item.engine) || cues.has(id)) status = "unverified";
      if (item?.build) status = "demo only, verify scene";
      rows.push({kind:"feature",id,what:id+" · "+status,priority,scene:scene.n,line});
    }
  }
  return rows;
}
