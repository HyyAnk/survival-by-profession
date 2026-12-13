import {planFacts,resolveRoom,routeExists} from "./plan-facts.mjs";
import {measure} from "./measure.mjs";
import {validateNeed} from "./contract.mjs";

const costs=["reuse","refurnish","variant","bespoke"];
const status=checks=>checks.some(c=>c.priority==="required" && c.status==="fail")?"fail":
  checks.some(c=>c.priority==="required" && c.status==="unknown")?"unknown":"pass";
const gap=(id,evidence,resolution="clarify",state="unknown")=>
  ({id,kind:id,priority:"required",status:state,resolution,evidence});

function identity(group,candidate,facts) {
  const {plan,timeline=plan.timeline}=candidate;
  const problems=[];
  if (plan.site!==group.site || (timeline!==undefined && timeline!==group.timeline) ||
      (group.venueId && plan.venueId && group.venueId!==plan.venueId))
    problems.push(gap("identity",{site:plan.site,timeline,venueId:plan.venueId},"another-site","fail"));
  if (facts.findings.length) problems.push(gap("shell",facts.findings,"another-site","fail"));
  return problems;
}

function focus(scene,candidate,needs,facts) {
  const requested=scene.roomId ?? candidate.sceneRooms?.[scene.scene];
  if (requested) return facts.rooms.get(requested);
  const place=resolveRoom(facts.rooms,scene.place);
  if (place) return place;
  const rooms=new Set(needs.filter(n=>n.kind==="room" && n.priority==="required")
    .map(n=>resolveRoom(facts.rooms,n.value)).filter(Boolean));
  return rooms.size===1?[...rooms][0]:null;
}

function sceneFit(group,scene,candidate,facts,problems) {
  const needs=group.requirements.filter(n=>n.source.scene===scene.scene);
  const room=focus(scene,candidate,needs,facts);
  const checks=[...problems];
  if (!room) {
    const requested=scene.roomId ?? candidate.sceneRooms?.[scene.scene];
    checks.push(gap("binding",{room:requested??null,place:scene.place},requested?"variant":"clarify",requested?"fail":"unknown"));
  } else if (!routeExists(facts,{from:"outside",to:room.id})) {
    checks.push(gap("entrance",{room:room.id},"variant","fail"));
  }
  for (const issue of group.issues||[]) {
    const affected=[issue.scene,issue.source?.scene,...(issue.sources||[]).map(s=>s.scene)].filter(n=>n!=null);
    if (issue.kind==="venueId" || !affected.length || affected.includes(scene.scene))
      checks.push(gap("script",issue,"clarify",issue.code==="CONFLICT"?"fail":"unknown"));
  }
  for (const n of needs) {
    validateNeed({kind:n.kind,value:n.value,priority:n.priority},n.id);
    checks.push({...n,priority:n.priority??"required",...measure(n,needs,room,facts)});
  }
  return {scene:scene.scene,roomId:room?.id??null,status:status(checks),checks};
}

export function compareCandidate(group,candidate) {
  const numbers=new Set(group.scenes.map(s=>s.scene));
  if (!group.scenes.length || numbers.size!==group.scenes.length || [...numbers].some(n=>!Number.isSafeInteger(n)) ||
      !Array.isArray(group.requirements) || group.requirements.some(n=>!numbers.has(n.source?.scene)) ||
      typeof group.timeline!=="string" || !group.timeline.trim()) throw new TypeError("Invalid site requirements");
  const {id,resolution="reuse"}=candidate;
  if (typeof id!=="string" || !id.trim() || !costs.includes(resolution)) throw new TypeError("Invalid candidate identity or resolution");
  const facts=planFacts(candidate);
  const problems=identity(group,candidate,facts);
  const scenes=group.scenes.map(scene=>sceneFit(group,scene,candidate,facts,problems));
  const all=scenes.flatMap(s=>s.checks);
  const actions=[...new Set(all.filter(c=>c.priority==="required" && c.status!=="pass").map(c=>c.resolution))];
  const preferred=all.filter(c=>c.priority==="preferred" && c.status==="pass").length;
  return {id,resolution,status:status(all),actions,preferred,scenes};
}

function compareSite(group,candidates) {
  const {site,timeline,venueId}=group;
  const results=candidates.filter(c=>c.plan.site===site).map(c=>compareCandidate(group,c));
  const feasible=results.filter(c=>c.status==="pass").sort((a,b)=>costs.indexOf(a.resolution)-costs.indexOf(b.resolution) ||
    b.preferred-a.preferred || a.id.localeCompare(b.id));
  const selected=feasible[0]?.id??null;
  return {site,timeline,venueId,selected,candidates:results,issues:[...(group.issues||[]),
    ...(results.length?[]:[{code:"NO_CANDIDATE",resolution:"bespoke",scenes:group.scenes.map(s=>s.scene)}])]};
}

export function compareRequirements(report,candidates) {
  if (report.version!==1 || !Array.isArray(report.sites) || !Array.isArray(report.issues))
    throw new TypeError("Expected P0h version 1 report");
  if (new Set(candidates.map(c=>c.id)).size!==candidates.length) throw new TypeError("Duplicate candidate id");
  const sites=report.sites.map(g=>compareSite(g,candidates));
  return {version:1,episode:report.episode,sites,issues:report.issues,
    ready:sites.length>0 && sites.every(s=>s.selected!==null) && !report.issues.length};
}
