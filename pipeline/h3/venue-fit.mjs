// Bind writes a local registry. Design only writes episode reports.
import fs from "node:fs";
import path from "node:path";
import {writeDesign} from "./venue/fit/design-io.mjs";
import {generateVariants} from "./venue/fit/variants.mjs";
import {compareRequirements} from "./venue/fit/compare.mjs";
import {extractRequirements} from "./venue/fit/requirements.mjs";
import {rehearse} from "./venue/fit/rehearse.mjs";
import {bindEpisode} from "./venue/fit/bindings.mjs";
import {boundStage} from "./venue/fit/bound-stage.mjs";

const start=Date.now();
const args=process.argv.slice(2);
const usage=[
  "<episode.json>",
  "design <episode.json> [--compiled]",
  "compare <episode-or-requirements.json> <plan-or-candidate.json> [...]",
  "variants <episode-or-requirements.json> [<base-plan.json> ...]",
  "rehearse <episode-or-requirements.json> <variants.json>",
  "bind <episode.json> <variants.json|reuse> <local-dir>",
  "stage <episode.json> <scene-number> <local-dir>",
].map(t=>"node pipeline/h3/venue-fit.mjs "+t).join("\n");
const read=file=>JSON.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,""));
function candidate(file,index) {
  const input=read(file);
  const plan=input?.plan??input;
  if (!plan?.site || !Array.isArray(plan.floors)) throw new TypeError("Expected a plan at "+file);
  return {...(input.plan?input:{}),plan,id:input.id??(plan.venueId??plan.site)+"-"+(index+1)};
}
function log(level,step,message) {
  const color={INFO:"36",STEP:"1;34",OK:"32",WARN:"33",ERROR:"1;31"}[level];
  const line=new Date().toISOString()+" ["+level+"] [T:1] [STEP:"+step+"] "+message;
  process.stderr.write((process.stderr.isTTY?"\x1b["+color+"m"+line+"\x1b[0m":line)+"\n");
}

function run(command,file,rest) {
  const sizes={design:[0,1],compare:[1,Infinity],variants:[0,Infinity],rehearse:[1,1],bind:[2,2],stage:[2,2],requirements:[0,0]};
  if (!file || file.startsWith("--") || !Object.hasOwn(sizes,command) ||
      rest.length<sizes[command][0] || rest.length>sizes[command][1]) throw new Error("Usage "+usage);
  log("STEP","input","1/2 "+file);
  const input=read(file);
  log("STEP",command,"2/2 "+command);
  if (command==="design") {
    if (rest.length && rest[0]!=="--compiled") throw new Error("Usage "+usage);
    const dir=path.resolve(path.dirname(file),rest.length?"h3":".");
    return {directory:dir,...writeDesign(input,dir,{inspect:rest.length===1})};
  }
  if (command==="bind") {
    const bundle=rest[0]==="reuse"?{candidates:[]}:read(rest[0]);
    if (!Array.isArray(bundle.candidates)) throw new TypeError("Expected a variant bundle");
    if (bundle.episode!=null && bundle.episode!==input.episode_id) throw new Error("Stale variant episode. Generate this episode or use reuse.");
    return bindEpisode(rest[1],input,bundle.candidates);
  }
  if (command==="stage") return boundStage(rest[1],input,Number(rest[0]));
  if (command==="requirements") return extractRequirements(input);
  const report=Array.isArray(input?.sites)?input:extractRequirements(input);
  if (command==="rehearse") return rehearse(report,read(rest[0]).candidates);
  const candidates=rest.map(candidate);
  return command==="variants"?generateVariants(report,candidates.map(c=>({...c.plan,timeline:c.timeline??c.plan.timeline}))):
    compareRequirements(report,candidates);
}

if (args.length===1 && args[0]==="--help") process.stdout.write(usage+"\n");
else {
  const command=args.length===1?"requirements":args.shift();
  log("INFO","start","mode="+(command==="bind"?"local-binding":command==="design"?"local-report":"read-only")+" input=JSON workers=1 episodes=1");
  try {
    const data=run(command,args.shift(),args);
    const sites=data.comparison?.sites??data.sites??[];
    const issues=sites.reduce((sum,s)=>sum+s.issues.length,data.issues?.length??0);
    process.stdout.write(JSON.stringify(data,null,2)+"\n");
    const summary=command==="design"?" locations="+data.locations+" scenes="+data.scenes+" status="+data.status:
      data.visits?" visits="+data.visits.length+" replayed="+data.replayed:
      data.binding?" scene="+data.binding.scene:" sites="+sites.length+" issues="+issues;
    log(issues||data.ready===false||(command==="design" && data.status!=="candidate")?"WARN":"OK","summary","total=1 success=1 failed=0 skipped=0 retries=0"+summary+
      (["compare","rehearse"].includes(command)?" blocked="+sites.filter(s=>!s.selected).length:"")+" elapsed="+(Date.now()-start)+"ms");
  } catch(error) {
    log("ERROR","summary",error.message+" · total=1 success=0 failed=1 skipped=0 retries=0 elapsed="+(Date.now()-start)+"ms");
    process.exitCode=2;
  }
}
