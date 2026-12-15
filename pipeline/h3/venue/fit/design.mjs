import {extractRequirements,readScenes,resolveEntry} from "./requirements.mjs";
import {compareCandidate} from "./compare.mjs";
import {setChecks,worldFacts,rehearsalNotes} from "./design-evidence.mjs";

const lower=s=>s.trim().toLowerCase();
const byNumber=(a,b)=>a.scene-b.scene;
const riskOrder=["bespoke","variant","refurnish","inspect","reuse"];

function decision(visit,entry,compiled) {
  if (visit.issue==="AMBIGUOUS_SITE" || visit.conflicts.length) return ["review","inspect"];
  if (!visit.site && !visit.world?.filmSet) return entry.new ? ["blocked","bespoke"] : ["review","inspect"];
  const absent=visit.checks.filter(c=>["absent","short"].includes(c.status));
  const failed=visit.fit?.checks.filter(c=>c.priority==="required" && c.status==="fail")??[];
  if (absent.length || failed.length) {
    const structural=absent.some(c=>c.action==="variant") || failed.some(c=>c.resolution!=="refurnish");
    return ["blocked",structural?"variant":"refurnish"];
  }
  if (compiled && (!visit.world || visit.world.filmSet)) return ["review","inspect"];
  if (visit.checks.some(c=>["measure","verify"].includes(c.status)) || visit.fit?.status==="unknown" ||
    visit.unresolved.length || visit.layoutGaps.length) return ["review","inspect"];
  // A catalogue hit or an empty list of requirements never qualifies a place for reuse.
  if ((!compiled || (visit.room && visit.room===visit.fit?.roomId)) &&
      visit.fit?.status==="pass" && visit.requirements.some(r=>r.priority==="required") &&
      visit.checks.every(c=>c.status==="present")) return ["candidate","reuse"];
  return ["review","inspect"];
}

function indexRequirements(report,inventory,comparison) {
  const index=new Map();
  for (const group of report.sites) {
    const {timeline,site}=group;
    const plan=inventory.get(site)?.plan;
    const options=comparison?.sites.find(s=>s.site===site && s.timeline===timeline);
    const selected=options?.candidates.find(c=>c.id===options.selected);
    const single=options?.candidates.length===1?options.candidates[0]:null;
    const result=selected??single??(plan && (plan.timeline??"main")===timeline ? compareCandidate(group,plan) : null);
    for (const row of group.scenes) {
      const issues=group.issues.filter(i=>i.kind==="venueId" || i.scene===row.scene ||
        i.source?.scene===row.scene || i.sources?.some(s=>s.scene===row.scene));
      index.set(row.scene,{...row,site,timeline,requirements:group.requirements.filter(n=>n.source.scene===row.scene),
        candidate:result?.id??null,fit:result?.scenes.find(s=>s.scene===row.scene)??null,issues});
    }
  }
  for (const issue of report.issues) index.set(issue.scene,{...issue,issue:issue.code,site:null,fit:null});
  return index;
}

function locationFor(index,visit,entry,units) {
  const key=JSON.stringify([visit.timeline,visit.site,lower(visit.place),visit.roomId??null]);
  if (!index.has(key)) {
    const {site,timeline,place,roomId}=visit;
    index.set(key,{site,timeline,place,roomId,proposed:entry.new??null,units,
      look:entry.look??null,layout:entry.layout??null,visits:[]});
  }
  return index.get(key);
}

function summarize(location) {
  const visits=location.visits.sort(byNumber);
  const status=visits.some(v=>v.status==="blocked")?"blocked":visits.some(v=>v.status==="review")?"review":"candidate";
  const action=riskOrder.find(a=>visits.some(v=>v.action===a));
  const days=[...new Set(visits.map(v=>v.day).filter(Number.isFinite))].sort((a,b)=>a-b);
  return {...location,days,status,action};
}

// Multiple rooms of the same physical venue share a brief. A cut between them
// is a continuity check, never proof that two rooms are physically adjacent.
function siteBriefs(places) {
  const groups=new Map();
  for (const p of places) {
    const key=JSON.stringify([p.timeline,p.site, p.site?null:p.place]);
    if (!groups.has(key)) groups.set(key,{site:p.site,timeline:p.timeline,places:[],visits:[],units:[]});
    const group=groups.get(key);
    group.places.push(p.place);
    for (const u of p.units) if (!group.units.some(x=>x.id===u.id)) group.units.push(u);
    for (const {scene,day,action} of p.visits) group.visits.push({scene,day,place:p.place,action});
  }
  return [...groups.values()].map(g=>({...g,visits:g.visits.sort(byNumber)}));
}

export function productionDesign(ep,{inventory=new Map(),assets=[],stages=null,comparison}={}) {
  const report=extractRequirements(ep);
  const index=indexRequirements(report,inventory,comparison);
  const locations=new Map();
  const entries=[].concat(ep.front?.building_map??ep.building_map??[]);
  for (const s of readScenes(ep)) {
    const row=index.get(s.n);
    if (!row) continue;
    const {entry}=resolveEntry(entries,s);
    const source=stages?.get(s.n);
    const site=inventory.get(row.site);
    const units=(site?.units??[]).filter(u=>!(s.venueId??entry.venueId) || u.id===(s.venueId??entry.venueId));
    const world=source?.world;
    const visit={scene:s.n,site:row.site,timeline:row.timeline,place:entry.place??row.place,roomId:row.roomId??null,
      day:row.day??s.day??s.bar?.day??s.bar?.cold_day??s.bar?.memory_day??null,
      bar:s.bar?.id??null,part:s.bar?.part??s.part??null,issue:row.issue??null,
      conflicts:row.issues.filter(i=>i.code==="CONFLICT"),unresolved:row.issues.filter(i=>i.code!=="CONFLICT"),
      requirements:row.requirements,candidate:row.candidate??null,fit:row.fit,
      checks:setChecks({...s,place:row.place,lines:s.lines??[]},entry,world),rehearsal:rehearsalNotes(s,entry),
      staging:ep.h3?.stage?.find(t=>t.scene===s.n)?.clauses??[],
      evidence:source?.evidence??(stages?"uncompiled":"script"),room:source?.room??null,world:worldFacts(world),
      layoutGaps:source?.gaps??[]};
    [visit.status,visit.action]=decision(visit,entry,Boolean(stages));
    locationFor(locations,visit,entry,units).visits.push(visit);
  }
  const places=[...locations.values()].map(summarize);
  const totals={scenes:index.size,locations:places.length,checked:places.flatMap(p=>p.visits).filter(v=>v.world).length,
    blocked:places.filter(p=>p.status==="blocked").length,review:places.filter(p=>p.status==="review").length,
    candidates:places.filter(p=>p.status==="candidate").length,missingAssets:assets.filter(a=>!a.available).length};
  const queue=riskOrder.flatMap(action=>places.filter(p=>p.action===action).map(p=>({
    action,site:p.site,timeline:p.timeline,place:p.place,scenes:p.visits.map(v=>v.scene)})));
  return {schema:"h3.production-design/1",episode:report.episode,phase:stages?"compiled":"script",
    status:totals.blocked||totals.missingAssets?"blocked":totals.review||!places.length?"review":"candidate",
    totals,sites:siteBriefs(places),queue,assets,needs:[].concat(ep.front?.needs??[]),locations:places};
}
