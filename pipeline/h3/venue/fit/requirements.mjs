import {barPlace, placeOfBar} from "../../../lib/atlas-sites.mjs";
import {validateNeed, checkConflicts} from "./contract.mjs";
import {parseNarrative} from "./narrative.mjs";

function list(value, field) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new TypeError("Expected array at "+field);
  return value;
}
function label(value, field) {
  if (typeof value!=="string" || !value.trim()) throw new TypeError("Expected text at "+field);
  return value.trim();
}
export function readScenes(ep) {
  if (ep.scenes !== undefined) return list(ep.scenes,"scenes");
  const scenes = [], skip = new Set([ep.roles?.scorecard,ep.roles?.coda].filter(n=>n!=null));
  for (const line of list(ep.lines,"lines")) {
    if (skip.has(line.segment) || line.kind==="held") continue;
    if (line.kind==="bar") scenes.push({n:line.scene,bar:line,lines:[]});
    const scene=scenes.at(-1);
    if (!scene || scene.n!==line.scene) continue;
    if (line.kind==="cast") scene.cast=line;
    if (["narration","dialogue","action","camera","stage"].includes(line.kind)) scene.lines.push(line);
  }
  return scenes;
}
export function resolveEntry(entries,scene) {
  const text=scene.bar?.text ?? "";
  const place=scene.place || barPlace(text) || text.trim();
  const same=s=>s?.trim().toLowerCase()===place.toLowerCase();
  const exact=entries.filter(e=>same(e.bar) || same(e.place));
  const matches=exact.length ? exact : entries.filter(e=>placeOfBar({building_map:[e]},text));
  const choices=scene.site ? matches.filter(e=>e.site===scene.site) : matches;
  return {entry:choices.length===1 ? choices[0] : {},place,ambiguous:choices.length>1};
}

function collect(site,scene,entry,clauses) {
  const seen=new Set(), unmet=new Map(), starts=new Map();
  const source=(line,field,text)=>({scene:scene.n,line:line ?? null,field,text});
  function add(raw,src) {
    const need=validateNeed(raw,"scene "+scene.n+" "+src.field);
    const key=JSON.stringify([need,src]);
    if (seen.has(key)) return;
    seen.add(key);
    site.requirements.push({id:"s"+scene.n+"-"+seen.size,...need,source:src});
  }
  function read(text,field,line) {
    if (!text) return;
    const src=source(line,field,label(text,field));
    parseNarrative(text,need=>add(need,src),(kind,priority)=>{
      if (priority==="required") unmet.set(kind,src);
    });
  }
  function explicit(needs,field) {
    for (const [n,need] of list(needs,field).entries())
      add(need,source(null,field+"["+n+"]",JSON.stringify(need)));
  }
  explicit(entry.requirements,"building_map.requirements");
  explicit(scene.requirements,"scene.requirements");
  explicit(scene.bar?.requirements,"bar.requirements");
  read(entry.look,"look");
  read(scene.place || barPlace(scene.bar?.text ?? "") || scene.bar?.text,"place",scene.bar?.id);
  read(scene.cast?.stage,"stage",scene.cast?.id);
  for (const [i,line] of list(scene.lines,"scene.lines").entries()) {
    if (line.kind==="held") continue;
    read(line.direction?.visual??line.text,line.dialogue?"dialogue":line.kind ?? "text",line.id ?? i+1);
  }
  for (const c of clauses) {
    const src=source(scene.cast?.id,"stage",c.text ?? "");
    if (!scene.cast?.stage) read(c.text,"stage",scene.cast?.id);
    if (c.ref && c.kind==="zone") add({kind:"room",value:c.ref},src);
    if (c.ref && ["mark","zone","door"].includes(c.kind)) {
      const actor=c.who_id || c.who || "you";
      if (c.rel==="from" || c.rel==="at") starts.set(actor,c.ref);
      if (c.rel==="to" && starts.has(actor)) {
        add({kind:"route",value:{actor,from:starts.get(actor),to:c.ref}},src);
        starts.set(actor,c.ref);
      }
    }
    if (c.hold?.prop) add({kind:"prop",value:c.hold.prop},src);
  }
  for (const [kind,src] of unmet) {
    if (!site.requirements.some(r=>r.source.scene===scene.n && r.kind===kind && r.priority==="required"))
      site.issues.push({code:"UNKNOWN",kind,source:src});
  }
}

export function extractRequirements(ep) {
  if (!ep || (!Array.isArray(ep.lines) && !Array.isArray(ep.scenes))) throw new TypeError("Expected H3 lines or scenes");
  const sites=new Map(), issues=[], sceneIds=new Set();
  const entries=[].concat(ep.front?.building_map ?? ep.building_map ?? []);
  if (entries.some(e=>!e || typeof e!=="object" || Array.isArray(e))) throw new TypeError("Invalid building_map");
  const stages=list(ep.h3?.stage,"h3.stage");
  for (const scene of readScenes(ep)) {
    if (scene.bar?.recap) continue;
    if (!Number.isSafeInteger(scene.n) || sceneIds.has(scene.n)) throw new TypeError("Missing or duplicate scene id "+scene.n);
    sceneIds.add(scene.n);
    const {entry,place,ambiguous}=resolveEntry(entries,scene);
    const site=scene.site ?? entry.site;
    const timeline=label(scene.timeline ?? entry.timeline ?? ep.front?.timeline ?? ep.timeline ?? "main","timeline");
    const venueId=scene.venueId ?? entry.venueId ?? null;
    const roomId=scene.roomId ?? entry.roomId ?? null;
    if (venueId!==null) label(venueId,"venueId");
    if (roomId!==null) label(roomId,"roomId");
    if (ambiguous || !site) {
      const unresolved={code:ambiguous?"AMBIGUOUS_SITE":"MISSING_SITE",scene:scene.n,place,timeline,requirements:[],issues:[]};
      const stage=stages.find(s=>s.scene===scene.n);
      collect(unresolved,scene,entry,list(stage?.clauses,"stage.clauses"));
      issues.push(unresolved);
      continue;
    }
    const key=JSON.stringify([timeline,label(site,"site")]);
    if (!sites.has(key)) sites.set(key,{site:site.trim(),timeline,venueId,scenes:[],requirements:[],issues:[]});
    const group=sites.get(key);
    if (venueId && group.venueId && venueId!==group.venueId)
      group.issues.push({code:"CONFLICT",kind:"venueId",scene:scene.n,values:[group.venueId,venueId]});
    group.venueId ??= venueId;
    group.scenes.push({scene:scene.n,place,roomId,day:scene.day ?? scene.bar?.day ?? scene.bar?.memory_day ?? null});
    const stage=stages.find(s=>s.scene===scene.n);
    collect(group,scene,entry,list(stage?.clauses,"stage.clauses"));
  }
  for (const group of sites.values()) checkConflicts(group);
  return {version:1,episode:ep.episode_id ?? null,sites:[...sites.values()],issues};
}
