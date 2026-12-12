import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson } from "../../lib/common.mjs";
import { beat } from "../compile/attention.mjs";
import { portraits } from "./portraits.mjs";

function recovery(scene, marks) {
  const {constable, officer1, officer2, officer3, pruitt, you} = scene.actors;
  const m = constable.motion;
  const start = m.segs.findIndex(s => s.t0===42.2 && s.clip==="ground_guard");
  if (start<0 || m.segs[start+1]?.clip!=="ground_kick_back" || m.segs[start+2]?.t0!==46.9)
    throw new Error("Changed E902 floor marks");
  // Leave the floor beside the constable clear before the second body lands.
  const other = scene.actors.dead2.motion.segs;
  const release = other.findIndex(k => k.t0===40.6 && k.clip==="z_idle");
  if (release < 0) throw new Error("Missing change of footing beside the bench");
  other.splice(release,1,
    {t0:40.6,clip:"z_shamble",to:[11.7,-2.01],arrive:41.78,yaw:-.77,fade:.55,smooth:.34},
    {t0:41.78,clip:"z_idle",yaw:-.77,fade:.24});
  m.segs.splice(start,2,{t0:42.2,clip:"floor_brace_rise",fade:.38});
  m.segs[start+1].fade=.82;
  m.segs.splice(start+2,0,{t0:48.42,clip:"sit_floor",fade:1.27});
  // Two plants, with an unloaded interval as the shoulder drops back.
  for (const [t0,t1,x,z] of [[42.49,44.04,12.86,-1.63],[44.31,47.19,12.83,-1.73]]) {
    m.reach.push({t0,t1,limb:"handR",target:[x,.056,z],fade:.37,fadeOut:.32,
      hand:"flat",lean:0,weight:1});
  }
  m.reach.sort((a,b)=>a.t0-b.t0);
  m.add = m.add.filter(k=>!(k.t0>=42.2 && k.t0<46.9 && !k.event));
  beat(m,"winded",marks.floor+.34,marks.floor+1.65,.53);
  beat(scene.actors.dead2.motion,"brace_resist",marks.floor+.22,25.72,1);
  beat(m,"winded",47.66,49.57,.83);
  beat(m,"winded",76.74,78.01,.69);
  for (const [actor,stop,span,amount] of [
    [you,2.13,.85,.72],[you,11.58,1.17,.8],[pruitt,14.33,.97,.86],
    [constable,18.34,.91,.79],[pruitt,30.57,1.08,.65],[you,34.88,.81,.57],
    [officer1,44.33,1.21,.52],[pruitt,66.5,1.19,.91],[you,74.77,.95,.78],
  ]) beat(actor.motion,"decelerate",stop,stop+span,amount);
  for (const [actor,at] of [[officer2,59.32],[officer3,59.84],[officer1,60.31],[pruitt,67.65],[you,69.87]])
    beat(actor.motion,"winded",at,at+1.42,.76);
}

function roomLight(world) {
  // Light stays attached to existing strips and screen positions. The broken
  // fluorescent above the bench stays dark, with spill from the adjacent bay.
  world.look = {...world.look,exposure:1.36,ao:{intensity:.43},vignette:.34,bloom:{strength:.12}};
  world.contactShadow = {strength:1};
  const key = world.lights.find(l=>l.id==="keyDir");
  Object.assign(key,{intensity:1.28,color:"#ffe3bf",shadowRadius:2.7,normalBias:.009});
  const tubes = world.lights.filter(l=>l.type==="point");
  Object.assign(tubes[0],{color:"#adceff",intensity:2.14});
  Object.assign(tubes[1],{color:"#ffe1b3",intensity:2.64,decay:1.27});
  Object.assign(tubes[2],{color:"#98e5ed",intensity:2.17});
  world.lights.push(
    {type:"point",pos:[6.26,1.56,-1.28],color:"#96c9ff",intensity:.63,distance:4.6,decay:1.4},
    {type:"point",pos:[8,3.02,-3],color:"#ffc789",intensity:2.3,distance:9,decay:1.31});
}

export function stageFourth(scene, world, analysis) {
  if (analysis.edit!=="C" || scene.compiled.episode!=="H3-E902" || scene.compiled.scene!==1 ||
      scene.duration!==80.964 || scene.camera.shots.length!==29 || !analysis.marks)
    throw new Error("Expected the E902 C performance and recording");
  const {marks} = analysis;
  const floor = scene.camera.shots.find(s=>s.t0===marks.floor+.52);
  const retreat = scene.camera.shots.find(s=>s.t0===46.72);
  if (!floor || !retreat) throw new Error("Review E902 floor and retreat shot timings");
  recovery(scene,marks);
  portraits(scene,marks);
  roomLight(world);
  // Look across the pair from the side instead of from behind the fallen head.
  Object.assign(floor,{pos0:[12.04,.79,1.03],look0:[13.03,.45,-.45],
    pos1:[12.37,.64,.91],look1:[13.1,.43,-.4]});
  Object.assign(retreat,{pos0:[13.66,1.65,3.05],look0:[12.95,.67,-1.21],
    pos1:[13.2,1.83,3.47],look1:[11.85,1.04,-.12]});
}

export function prepareFourth(takes) {
  const src = path.join(takes,"C"), dst = path.join(takes,"E");
  const read = name => readJson(path.join(src,name+".json"));
  const scene=read("scene"), world=read("world"), analysis=read("analysis");
  stageFourth(scene,world,analysis);
  fs.mkdirSync(dst,{recursive:true});
  fs.cpSync(path.join(src,"audio"),path.join(dst,"audio"),{recursive:true});
  fs.copyFileSync(path.join(src,"cast.json"),path.join(dst,"cast.json"));
  const {sha256:sourcePerformance,...notes} = analysis;
  for (const [name,data] of Object.entries({scene,world,analysis:{...notes,edit:"E",sourcePerformance}}))
    writeJson(path.join(dst,name+".json"),data);
  return dst;
}
