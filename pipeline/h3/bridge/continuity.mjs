import {carryOn} from "../../lib/layout.mjs";

const domains = new Set(["character","knowledge","relationship","prop","building","vehicle","world"]);
const named = s=>typeof s==="string" && !!s.trim();
const key = row=>JSON.stringify([row.domain,row.subject,row.field]);
function validate(event) {
  if (!domains.has(event.domain) || ![event.subject,event.field,event.value].every(named) ||
      (event.before!==undefined && !named(event.before))) throw new Error("Invalid continuity event");
}

function automatic(scene,layout,observed,owners,conflicts) {
  const events = [];
  const add = (domain,subject,field,value,line=scene.bar.id)=>events.push({domain,subject,field,value,line});
  for (const actor of scene.cast) {
    const domain = scene.vehicles.some(v=>v.castWho===actor.who) ? "vehicle" : "character";
    const who = actor.who.toLowerCase();
    if (scene.site) add(domain,who,"location",scene.site,scene.castLine.id);
    if (actor.state) add(domain,who,domain==="vehicle"?"condition":"appearance/state",actor.state,scene.castLine.id);
  }
  for (const e of scene.emotions) if (e.who) add("character",e.who,"emotion",e.value,e.line);
  if (scene.day==null) return events;
  add("world","W01","day",String(scene.day));
  // Initial facts and dated transitions must not reset a later, explicit scene change on every visit.
  for (const place of layout.places) {
    const site = place.site || place.place;
    for (const door of place.doors) if (!observed.has(door)) {
      add("building",site,"door."+door.id,door.state);
      observed.set(door,true);
    }
    for (const zone of place.zones) for (const transition of zone.states) {
      if (transition.day>scene.day || observed.has(transition) || !transition.state) continue;
      add("building",site,"zone."+zone.id,transition.state);
      observed.set(transition,true);
    }
  }
  for (const [who,states] of Object.entries(layout.loadout)) {
    const current = carryOn(layout.loadout,who,scene.day);
    if (!current) continue;
    const held = row=>[row.right,row.left,row.both,...(row.back??[]),...(row.belt??[]),...(row.chest??[])]
      .map(item=>item?.prop).filter(Boolean);
    const now = held(current);
    for (const subject of now) {
      if (owners.has(subject) && owners.get(subject)!==who)
        conflicts.push({scene:scene.n,reason:"Multiple owners",other:owners.get(subject),
          event:{domain:"prop",subject,field:"owner",value:who,line:scene.bar.id}});
      owners.set(subject,who);
    }
    if (observed.has(current)) continue;
    observed.set(current,true);
    for (const prop of now) add("prop",prop,"owner",who);
    for (const prop of new Set(states.filter(s=>s.day<current.day).flatMap(held)))
      if (!now.includes(prop)) add("prop",prop,"releasedBy",who);
  }
  for (const f of layout.fortify) if (f.day<=scene.day && f.what) {
    const broken = f.broken_day!=null && f.broken_day<=scene.day;
    if (observed.get(f)===broken) continue;
    add("building",f.place??scene.site??scene.place,f.at??f.zone,broken?"broken":f.what);
    observed.set(f,broken);
  }
  return events;
}

function inherited(front,previous,requests) {
  const series = front.series;
  if (!previous) {
    if (series?.prev || series?.part>1) requests.push({priority:"story",kind:"continuity",what:"Missing previous export "+series.prev});
    return [];
  }
  if (!series?.prev || series.prev!==previous.id || previous.id===front.story_id ||
      !series.id || series.id!==previous.series?.id || previous.series.part+1!==series.part ||
      previous.continuity.conflicts.length || previous.continuity.incomplete)
    throw new Error("Wrong or incomplete previous episode, series or sequence");
  return previous.continuity.end;
}

export function track(front,scenes,layout,previous) {
  const requests = [], conflicts = [], changes = [], observed = new Map();
  const start = inherited(front,previous,requests);
  const state = new Map(start.map(row=>{ validate(row); return [key(row),row]; }));
  const parts = [];
  for (const scene of scenes) {
    if (scene.cutaway) continue;
    if (parts.at(-1)?.part!==scene.part) parts.push({part:scene.part,scene:scene.n,start:[...state.values()]});
    const owners = new Map();
    const events = automatic(scene,layout,observed,owners,conflicts);
    const sequence = [scene.bar.id,scene.castLine?.id,...scene.lines.map(l=>l.id)];
    const ordered = [...events,...scene.events].sort((a,b)=>sequence.indexOf(a.line)-sequence.indexOf(b.line));
    for (const event of ordered) {
      validate(event);
      const k = key(event), prior = state.get(k);
      const row = {...event,episode:front.story_id,part:scene.part,scene:scene.n,day:scene.day};
      if (event.before!==undefined && prior?.value!==event.before ||
          event.domain==="world" && event.field==="day" && Number(event.value)<Number(prior?.value)) {
        conflicts.push({scene:scene.n,reason:"Unexpected prior state",event:row,prior:prior??null});
        continue;
      }
      if (row.domain==="prop" && row.field==="releasedBy" && !owners.has(row.subject)) {
        const owner = {...row,field:"owner",value:"unknown"};
        if (state.get(key(owner))?.value===row.value) {
          state.set(key(owner),owner);
          changes.push(owner);
        }
      }
      if (prior?.value===row.value) continue;
      state.set(k,row);
      changes.push(row);
    }
  }
  for (const c of conflicts) requests.push({priority:"story",kind:"continuity",scene:c.scene,
    what:[c.reason,c.event.domain,c.event.subject,c.event.field].join(" ")});
  return {start,parts,changes,end:[...state.values()],conflicts,incomplete:requests.length>0,requests};
}
