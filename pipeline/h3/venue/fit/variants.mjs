import {createHash} from "node:crypto";
import {compareCandidate,compareRequirements} from "./compare.mjs";
import {variantPlan} from "./variant-plan.mjs";
import {makeBlockout} from "./blockout.mjs";

// Build an isolated alternative. Replacing a wing never authorises a canon overwrite.
export function generateVariant(group,options={}) {
  const {plan,sceneRooms,spec}=variantPlan(group,options);
  const {blockout,geometry}=makeBlockout(plan,spec);
  const version=createHash("sha256").update(JSON.stringify({plan,geometry,blockout})).digest("hex");
  const candidate={id:"variant-"+version.slice(0,16)+"-"+group.timeline,timeline:group.timeline,
    resolution:options.basePlan?"bespoke":"variant",mode:options.basePlan?"replacement":"new",
    version,plan,sceneRooms,geometry,blockout};
  const result=compareCandidate(group,candidate);
  const failed=result.scenes.flatMap(s=>s.checks.filter(c=>c.priority==="required" && c.status==="fail"));
  if (failed.length) throw new Error("Unmet structural requirements: "+failed.map(c=>c.kind).join(", "));
  return candidate;
}

export function generateVariants(report,plans=[]) {
  const candidates=[], issues=[...report.issues];
  for (const group of report.sites) {
    try {
      const local=plans.filter(p=>p.site===group.site);
      const matching=local.filter(p=>!p.timeline || p.timeline===group.timeline);
      if (local.length && !matching.length) throw new Error("Base plan timeline mismatch");
      if (matching.length>1) throw new Error("Several plans at this site and timeline");
      candidates.push(generateVariant(group,{basePlan:matching[0]}));
    } catch (error) {
      issues.push({site:group.site,timeline:group.timeline,code:"NO_VARIANT",reason:error.message});
    }
  }
  return {version:1,episode:report.episode,candidates,issues,comparison:compareRequirements(report,candidates)};
}
