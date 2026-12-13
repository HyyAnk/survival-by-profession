import {extractRequirements} from "./requirements.mjs";
import {rehearse} from "./rehearse.mjs";
import {digest,readBindings,updateBindings} from "./binding-store.mjs";
import {geometryOf,visitGeometry} from "./binding-geometry.mjs";

const same=(a,b)=>a.site===b.site && a.timeline===b.timeline;
const number=id=>{
  if (typeof id!=="string" || !/^H3-E\d{1,9}$/.test(id)) throw new TypeError("Expected an H3 episode id");
  return Number(id.slice(4));
};

function choose(data,group,candidates) {
  const pinned=data.sites.find(s=>same(s,group));
  const list=candidates.filter(c=>c.plan?.site===group.site && c.timeline===group.timeline);
  if (list.length>1) throw new Error("Select one measured variant for "+group.site);
  const input=list[0];
  if (!input && candidates.some(c=>c.plan.site===group.site)) throw new Error("Candidate timeline mismatch");
  if (!input && !pinned) throw new Error("No measured variant for "+group.site);
  const variant=input && geometryOf(input);
  if (pinned && variant && pinned.version!==variant.version) throw new Error("Locked architecture for "+group.site);
  if (pinned && group.venueId && pinned.venueId!==group.venueId) throw new Error("Locked venue identity");
  const {site,timeline}=group;
  const entry=pinned??{site,timeline,venueId:input.plan.venueId,version:variant.version,
    planHash:digest(variant.base.plan),base:variant.base};
  if (!pinned) data.sites.push(entry);
  return {entry,input,exhibit:variant?.exhibit};
}

function measureVisit(group,scene,chosen,previous,episode,options) {
  const {entry,input}=chosen;
  const needs=group.requirements.filter(n=>n.source.scene===scene.scene);
  const exhibit=needs.some(n=>n.kind==="display" || (n.kind==="prop" && n.value==="display")) ? chosen.exhibit : null;
  const geometry=visitGeometry(entry,exhibit);
  const room=scene.roomId ?? input?.sceneRooms?.[scene.scene] ??
    (previous?.place===scene.place ? previous.roomId : undefined);
  const candidate={...geometry,id:entry.version,timeline:entry.timeline,sceneRooms:{[scene.scene]:room}};
  const single={...group,scenes:[scene],requirements:needs};
  const result=rehearse({version:1,episode,issues:[],sites:[single]},[candidate],options);
  const measured=result.sites[0].candidates[0], visit=measured.scenes[0];
  if (!measured.rehearsed || !visit.proof.cameras.some(c=>c.poses?.length)) {
    const missing=visit.checks.filter(c=>c.priority==="required" && c.status!=="pass").map(c=>c.kind);
    throw new Error("Unverified scene "+scene.scene+" at "+entry.site+": "+(missing.join(", ")||"no usable camera"));
  }
  const predecessor=previous?{episode:previous.episode,scene:previous.scene,version:previous.version}:null;
  for (const check of visit.checks.filter(c=>c.kind==="revisit")) {
    const pass=check.value===!!previous;
    if (!pass && check.priority==="required") throw new Error("Invalid revisit predecessor for scene "+scene.scene);
    Object.assign(check,{status:pass?"pass":"fail",evidence:{predecessor},resolution:"continuity"});
  }
  return {episode,site:entry.site,timeline:entry.timeline,venueId:entry.venueId,version:entry.version,
    planHash:entry.planHash,measurementHash:measured.version,predecessor,scene:scene.scene,roomId:visit.roomId,
    place:scene.place,day:scene.day,exhibit,checks:visit.checks,proof:visit.proof};
}

function bindGroup(data,group,candidates,episode,options) {
  const chosen=choose(data,group,candidates);
  const history=data.episodes.flatMap(r=>r.visits).filter(v=>same(v,group));
  let previous=history.at(-1);
  let latestDay=history.findLast(v=>v.day!=null)?.day;
  if (previous && number(previous.episode)>=number(episode))
    throw new Error("Out-of-order episode at "+group.site);
  const visits=[];
  for (const scene of group.scenes) {
    if (previous && previous.episode===episode && scene.scene<=previous.scene)
      throw new Error("Out-of-order scene at "+group.site);
    if (scene.day!=null) {
      if (!Number.isSafeInteger(scene.day)) throw new Error("Invalid story day");
      if (latestDay!=null && scene.day<latestDay) throw new Error("Earlier story day requires a separate timeline");
      latestDay=scene.day;
    }
    previous=measureVisit(group,scene,chosen,previous,episode,options);
    visits.push(previous);
  }
  return visits;
}

export function bindEpisode(directory,episode,candidates=[],options={}) {
  const report=extractRequirements(episode);
  number(report.episode);
  if (!Array.isArray(candidates) || !report.sites.length || report.issues.length || report.sites.some(s=>s.issues.length))
    throw new Error("Resolve script or site issues before binding");
  if (candidates.some(c=>!c?.plan?.site || typeof c.timeline!=="string") ||
      (candidates.length && !candidates.some(c=>report.sites.some(g=>g.site===c.plan.site && g.timeline===c.timeline))))
    throw new Error("No matching site and timeline in variant input");
  const scriptHash=digest(episode), optionsHash=digest(options);
  return updateBindings(directory,data=>{
    const prior=data.episodes.find(r=>r.episode===report.episode);
    if (prior) {
      if (prior.scriptHash!==scriptHash || prior.optionsHash!==optionsHash) throw new Error("Stale script or rehearsal options");
      for (const group of report.sites) {
        const {input}=choose(data,group,candidates);
        if (input && prior.inputs.find(i=>same(i,group))?.hash!==digest(input)) throw new Error("Stale variant input");
      }
      return {...prior,ready:true,replayed:true};
    }
    const visits=report.sites.flatMap(g=>bindGroup(data,g,candidates,report.episode,options)).sort((a,b)=>a.scene-b.scene);
    const inputs=report.sites.map(({site,timeline})=>({site,timeline,
      hash:digest(candidates.find(c=>c.plan.site===site && c.timeline===timeline)??null)}));
    const record={episode:report.episode,scriptHash,optionsHash,inputs,visits};
    data.episodes.push(record);
    return {...record,ready:true,replayed:false};
  });
}

export function loadVisit(directory,episode,sceneNumber) {
  const data=readBindings(directory);
  const record=data.episodes.find(r=>r.episode===episode.episode_id);
  if (!record || record.scriptHash!==digest(episode)) throw new Error("Missing binding or stale script");
  const visit=record.visits.find(v=>v.scene===sceneNumber);
  if (!visit) throw new Error("Unbound scene "+sceneNumber);
  const pin=data.sites.find(s=>same(s,visit));
  if (!pin || pin.version!==visit.version || digest(pin.base.plan)!==visit.planHash) throw new Error("Stale binding");
  const geometry=visitGeometry(pin,visit.exhibit);
  if (digest(geometry)!==visit.measurementHash) throw new Error("Stale measurement");
  return {visit,...geometry};
}
