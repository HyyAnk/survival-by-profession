import {createHash} from "node:crypto";
import {compareRequirements} from "./compare.mjs";
import {bounds,crowdPositions,inspectWalk,point} from "./rehearsal-space.mjs";
import {walk} from "./rehearsal-walk.mjs";
import {camera,sightline} from "./rehearsal-camera.mjs";

const verdict=checks=>checks.some(c=>c.status==="fail")?"fail":checks.some(c=>c.status!=="pass")?"unknown":"pass";
const required=n=>n.priority==="required";
const hash=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");

function verifyDisplay(block,boxes,checks,proof) {
  const d=block.display;
  const model=boxes.find(b=>b.id===d?.id && b.kind==="display");
  if (!model) return proof.issues.push("missing physical display");
  const [x,y,z]=model.p,[w,h,l]=model.s;
  const gap=Math.max(0,...checks.filter(c=>c.kind==="clearance").map(c=>c.value));
  const size=checks.find(c=>c.kind==="display")?.value;
  if (size && (size.width!==w || size.height!==h || size.depth!==l)) proof.issues.push("display dimensions disagree");
  if (Math.abs(y-h/2)>.001) proof.issues.push("unsupported display");
  const dx=w/2+gap/2,dz=l/2+gap/2;
  if (gap>0) {
    const path=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>[x+a*dx,0,z+b*dz]);
    const hit=inspectWalk(boxes,path,null,Math.max(.54,gap-.001));
    if (hit) proof.issues.push("display perimeter "+hit);
    proof.perimeter=path;
  }
}

function stage(scene,block,options) {
  const needs=scene.checks.filter(required);
  const proof={routes:[],cameras:[],sightlines:[],issues:[]};
  if (!block?.boxes?.length || !block.rooms?.[scene.roomId] || !point(block.anchors?.[scene.roomId])) {
    proof.issues.push("missing blockout or active room");
    return proof;
  }
  const boxes=bounds(block.boxes);
  Object.assign(proof,walk(block,boxes,needs,options));
  if (block.display || needs.some(n=>n.kind==="display")) verifyDisplay(block,boxes,needs,proof);
  if (needs.some(n=>n.kind==="interchange" && n.value) &&
      (!(block.platforms?.length>=2) || !block.platforms.every(v=>point(v.point)) ||
        !proof.routes.some(r=>Math.abs(r.points.at(-1)[1]-r.points[0][1])>.5)))
    proof.issues.push("missing platform transfer");
  if (needs.some(n=>n.kind==="rooftopPool" && n.value) && !boxes.some(b=>b.kind==="water" && b.id===block.pool?.id))
    proof.issues.push("missing water volume");
  if (needs.some(n=>n.kind==="hiddenBasement" && n.value) && !boxes.some(b=>b.id===block.hatch?.id && b.kind==="hatch"))
    proof.issues.push("missing concealed entrance");
  const glass=needs.some(n=>n.kind==="glazedGallery" && n.value);
  for (const need of scene.checks.filter(n=>n.kind==="sightline")) {
    const result=sightline(block,boxes,need.value,glass);
    proof.sightlines.push({id:need.id,...result});
    if (required(need) && result.issue) proof.issues.push(result.issue);
  }
  const subjects=proof.sightlines.find(s=>!s.issue)?.subjects??[block.anchors[scene.roomId]];
  const kinds=new Set(scene.checks.filter(n=>n.kind==="camera").map(n=>n.value));
  if (scene.checks.some(n=>n.kind==="continuous" && n.value)) kinds.add("track");
  if (!kinds.size) kinds.add("wide");
  for (const kind of kinds) proof.cameras.push(camera(kind,block,boxes,subjects,proof.routes[0],options));
  const count=Math.max(0,...scene.checks.filter(n=>n.kind==="crowd").map(n=>n.value));
  if (count) proof.crowd=crowdPositions(boxes,block.rooms[scene.roomId],count,proof.routes);
  return proof;
}

function measured({kind,value,id},proof) {
  const {routes,issues,cameras,sightlines,crowd}=proof;
  const fail=reason=>({status:"fail",resolution:"rehearse",evidence:{reason}});
  const ok=evidence=>({status:"pass",resolution:"reuse",evidence});
  if (kind==="sightline") {
    const shot=sightlines.find(s=>s.id===id);
    return !shot ? null : shot.issue ? fail(shot.issue) : ok(shot);
  }
  if (kind==="camera" || (kind==="continuous" && value)) {
    const shot=cameras.find(s=>s.kind===(kind==="camera"?value:"track"));
    if (!shot) return null;
    return shot.issue ? fail(shot.issue) : ok({mode:shot.kind,samples:shot.poses.length,aspect:shot.aspect,fov:shot.poses[0].fov});
  }
  if (kind==="crowd" && crowd) return crowd.length>=value ? ok({positions:crowd.length}) : fail("insufficient free standing area");
  if (issues.length) return fail(issues[0]);
  if (kind==="display" || (kind==="clearance" && proof.perimeter)) return null;
  if (kind==="route" || kind==="clearance" || kind==="action") {
    if (!routes.length) return null;
    if (kind==="action" && !["walk","run","climb"].includes(value)) return null;
    if (value==="climb" && !routes.some(r=>r.points.some(p=>p[1]>r.points[0][1]+.25))) return fail("no ascent");
    return ok({actors:routes.map(({actor,seconds})=>({actor,seconds}))});
  }
  return null;
}

function evaluate(scene,block,options) {
  if (options.seconds!==undefined && (!Number.isFinite(options.seconds) || options.seconds<=0))
    throw new TypeError("Invalid scene seconds");
  const proof=stage(scene,block,options);
  const checks=scene.checks.map(c=>{
    if (!c.rehearsal || c.status!=="unknown") return c;
    if (!required(c) && ["route","action","clearance"].includes(c.kind)) return c;
    return {...c,...measured(c,proof)};
  });
  if (proof.issues.length) checks.push({kind:"walkthrough",id:"walkthrough",priority:"required",status:"fail",
    resolution:"rehearse",evidence:proof.issues});
  return {...scene,proof,checks,status:verdict(checks.filter(required))};
}

export function rehearse(report,candidates,options={}) {
  if (!Array.isArray(candidates)) throw new TypeError("Expected P0j candidates");
  const data=compareRequirements(report,candidates);
  const byId=new Map(candidates.map(c=>[c.id,c]));
  for (const site of data.sites) {
    for (const c of site.candidates) {
      const {blockout,plan,geometry}=byId.get(c.id);
      c.version=hash({plan,geometry,blockout});
      c.scenes=c.scenes.map(s=>evaluate(s,blockout,options.scenes?.[s.scene]??{}));
      const checks=c.scenes.flatMap(s=>s.checks);
      const hard=checks.filter(required);
      c.status=verdict(hard);
      c.rehearsed=verdict(hard.filter(n=>n.kind!=="revisit"))==="pass";
      c.actions=[...new Set(hard.filter(n=>n.status!=="pass").map(n=>n.resolution))];
      c.preferred=checks.filter(n=>n.priority==="preferred" && n.status==="pass").length;
    }
    const costs=["reuse","refurnish","variant","bespoke"];
    site.selected=site.candidates.filter(c=>c.status==="pass").sort((a,b)=>
      costs.indexOf(a.resolution)-costs.indexOf(b.resolution) || b.preferred-a.preferred || a.id.localeCompare(b.id))[0]?.id??null;
  }
  data.rehearsed=!!data.sites.length && !data.issues.length && data.sites.every(s=>s.candidates.some(c=>c.rehearsed));
  data.ready=!!data.sites.length && !data.issues.length && data.sites.every(s=>s.selected);
  return data;
}
