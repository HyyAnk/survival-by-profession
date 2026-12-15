import {applyBeats} from "./beats.mjs";
import {parseScript} from "../../lib/script.mjs";
import {checkScript} from "../../lib/script-check.mjs";
import {checkPlaces} from "../../lib/atlas-sites.mjs";
import {checkLayout} from "../../lib/layout.mjs";
import {capabilities} from "./capabilities.mjs";
import {track} from "./continuity.mjs";
import {hash,openPacket,seal} from "./packet.mjs";
import {prioritize,requirements} from "./requests.mjs";
import {sceneMap} from "./scenes.mjs";
import {fit} from "./venues.mjs";
import {planSets} from "../venue/fit/design-io.mjs";

export {capabilities};
export {brief,feedback,draftNeeds} from "./feedback.mjs";
export async function feasibility(input,options) {
  const result = await fit(input,options);
  return {...result,requests:prioritize(result.requests)};
}

function venueSource(ep,scenes,layout) {
  return {episode_id:ep.front.story_id,front:{building_map:ep.front.building_map,timeline:ep.front.timeline},
    scenes:scenes.map(({n,day,bar,castLine,lines,requirements,cutaway})=>({
      n,day,bar,cast:castLine,lines,requirements,...(cutaway?{timeline:"cutaway-"+n}:{})
    })),h3:{stage:layout.stage}};
}

export async function analyze(md,{source,plan,notes,previous,venue,mode="preview"}={}) {
  const locked = mode==="locked";
  const stage = locked?"production":"draft";
  const check = await checkScript(md,stage,{all:true});
  const ep = parseScript(md,{stage,includeProductionNotes:true,onRepair:()=>{}});
  const {front,lines} = ep;
  if (check.errors.length || !check.id || ep.method!=="H3" || source?.id && check.id!==source.id)
    throw new Error("H3 script check failed: "+[...check.errors,check.id].join(" | "));
  if (locked && (!source?.approval || !source.lock || source.sha256!==hash(md) || check.deferred.length))
    throw new Error("Locked source evidence missing or changed");
  const draftHash = source?.draftHash??hash(md);
  if (notes && (notes.draftHash!==draftHash || !Array.isArray(notes.scenes) ||
      Object.keys(notes).some(k=>!["draftHash","scenes"].includes(k)))) throw new Error("Invalid or stale directions");
  const directed = applyBeats(ep,notes?.scenes??[]);
  const scenes = sceneMap(directed,plan,notes?.scenes);
  if (directed!==ep) {
    const seconds = directed.stats.action_seconds;
    check.counts.actionSeconds = seconds;
    check.counts.minutes = +(ep.stats.words/162+seconds/60).toFixed(1);
    for (const p of check.counts.parts) {
      p.actionSeconds = +directed.lines.filter(l=>l.part===p.n && l.kind==="action")
        .reduce((sum,l)=>sum+l.seconds,0).toFixed(3);
      p.minutes = +(p.words/162+p.actionSeconds/60).toFixed(1);
    }
  }
  if (!scenes.length) throw new Error("No H3 story scenes");
  const atlas = checkPlaces(front,lines), layout = checkLayout(front,lines);
  const registry = capabilities();
  const input = venueSource(ep,scenes,layout);
  const venues = await fit(input,venue);
  venues.design = planSets({...input,front},{comparison:venues.comparison});
  const continuity = track(front,scenes,layout,previous ? openPacket(previous) : null);
  const travel = [...check.warnings,...check.advice].filter(w=>/the clock goes backwards|km by road/.test(w))
    .map(what=>({kind:"route",what,priority:"story"}));
  const requests = prioritize([...atlas.needs,...layout.needs,...travel,...venues.requests,...continuity.requests,
    ...requirements(scenes,registry)]);
  return seal({mode,id:check.id,series:front.series??null,draftHash,source:source??{sha256:hash(md)},
    previous:previous?.sha256??null,registry,check,scenes,venueInput:input,venues,continuity,requests,
    review:requests.filter(r=>r.priority==="story"),layout});
}
