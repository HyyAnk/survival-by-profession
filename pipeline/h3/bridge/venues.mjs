import {resolveSite} from "../../lib/atlas-sites.mjs";
import {extractRequirements} from "../venue/fit/requirements.mjs";
import {compareRequirements} from "../venue/fit/compare.mjs";
import {rehearse} from "../venue/fit/rehearse.mjs";
import {loadVisit} from "../venue/fit/bindings.mjs";

async function travel(sites, requests) {
  const routes = [], last = new Map(), cache = new Map();
  const visits = sites.flatMap(group=>group.scenes.map(row=>({...row,site:group.site,timeline:group.timeline})));
  for (const visit of visits.sort((a,b)=>a.scene-b.scene)) {
    const prev = last.get(visit.timeline);
    last.set(visit.timeline,visit);
    if (!prev || prev.site===visit.site || !resolveSite(prev.site) || !resolveSite(visit.site)) continue;
    const key = prev.site+">"+visit.site;
    if (!cache.has(key)) {
      const {route} = await import("../../atlas/atlas-route.mjs");
      cache.set(key,route(prev.site,visit.site));
    }
    const result = cache.get(key);
    routes.push({from:prev.scene,to:visit.scene,sites:key,result});
    if (result.error || result.note) requests.push({priority:"story",
      kind:"route",scene:visit.scene,what:key+" "+(result.error || result.note)});
  }
  return routes;
}

// Run the same evidence checks on a small Outline excerpt or on the complete production script.
export async function fit(input, {candidates=[], bindings, rehearsal}={}) {
  const requirements = extractRequirements(input), requests = [], visits = [];
  if (!requirements.sites.length && !requirements.issues.length) throw new Error("No venue scenes to check");
  const comparison = compareRequirements(requirements,candidates);
  const measured = candidates.filter(c=>c.blockout && c.geometry);
  const tested = measured.length ? rehearse(requirements,measured,rehearsal) : null;
  for (const issue of requirements.issues)
    requests.push({priority:"story",kind:"place",scene:issue.scene,what:issue.code+" "+issue.place});
  for (const [index,group] of requirements.sites.entries()) {
    const {site,scenes} = group;
    const selected = tested?.sites[index].selected;
    const known = !!resolveSite(site);
    if (!known) requests.push({priority:"story",kind:"place",scene:scenes[0].scene,what:"Unknown Atlas site "+site});
    for (const scene of scenes) {
      let bound = false;
      if (bindings) {
        try {
          const {visit} = loadVisit(bindings,input,scene.scene);
          visits.push(visit);
          bound = true;
        } catch (error) {
          requests.push({priority:"story",kind:"binding",scene:scene.scene,what:site+" "+error.message});
        }
      }
      if (bound) continue;
      const needs = group.requirements.filter(r=>r.source.scene===scene.scene);
      const critical = needs.some(r=>r.priority==="required") || group.issues.length>0;
      const report = tested?.sites[index].candidates.length ? tested.sites[index] : comparison.sites[index];
      const options = report.candidates.filter(c=>!selected || c.id===selected);
      if (!options.length) for (const need of needs) {
        if (need.priority==="free") continue;
        requests.push({priority:need.priority==="required"?"story":"optional",kind:need.kind,
          scene:scene.scene,line:need.source.line,what:site+" unmeasured "+JSON.stringify(need.value)});
      }
      if (!selected && (critical || group.venueId || options.length || scene.roomId))
        requests.push({priority:critical?"story":"production",kind:"venue",scene:scene.scene,
          what:site+" "+(options.length?"requires rehearsal or revision":"needs measured geometry")});
      for (const option of options) {
        const checks = option.scenes.find(s=>s.scene===scene.scene).checks;
        for (const c of checks.filter(c=>c.status!=="pass"))
          requests.push({priority:c.priority==="required"?"story":"optional",kind:c.kind,
            what:[site,option.id,c.id,c.status,c.resolution].join(" "),scene:scene.scene});
      }
      if (selected) requests.push({priority:"production",kind:"binding",scene:scene.scene,what:site+" unbound "+selected});
    }
  }
  const routes = await travel(requirements.sites,requests);
  return {requirements,comparison,rehearsal:tested,visits,routes,requests};
}
