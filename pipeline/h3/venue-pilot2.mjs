import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {ROOT,readJson,writeJson} from "../lib/common.mjs";
import {camGate} from "./cam-gate.mjs";
import {buildH3Episode} from "./build.mjs";
import {boundStage} from "./venue/fit/bound-stage.mjs";
import {pilotCases} from "./venue/fit/pilot2.mjs";

const start=Date.now();
const colors={INFO:36,STEP:"1;34",OK:32,ERROR:"1;31"};
function log(level,step,text) {
  const line=new Date().toISOString()+" ["+level+"] [T:1] [STEP:"+step+"] "+text;
  process.stderr.write((process.stderr.isTTY?"\x1b["+colors[level]+"m"+line+"\x1b[0m":line)+"\n");
}

const specs=[
  ["01-hospital",1,"Hospital  /  lobby to level 3",[1]],
  ["02-mall",2,"Exhibition  /  12 x 8 x 4 m",[1.3,4,7.3,10]],
  ["03-cellar",3,"House  /  exposed stairs",[1]],
  ["04-pool",4,"Hotel  /  rooftop pool",[1]],
  ["05-transfer",5,"Station  /  continuous ascent",[0,14,21,26.7,27.58,32,39.93,40.8,50,55]],
  ["05-transfer-detail",5,"Station  /  12 standing marks",[1]],
  ["06-return",11,"Hospital  /  day 20",[1]],
];

// A separate inspection angle shows the verified standing positions alongside the track.
function crowdPreview({proof,scene,cast}) {
  const shirts=["#c46b43","#325d82","#647b64","#d5b783"];
  for (const [i,[x,y,z]] of proof.crowd.entries()) {
    const id=i?"extra_"+i:"you";
    cast.actors[id]={height:1.83/1.834,shirt:shirts[i%4],trousers:"#293342",shoes:"#312820"};
    scene.actors[id]={motion:{start:{pos:[x,z],y,yaw:1.2+i%3*.27},segs:[{t0:0,clip:"idle_alert"}]}};
  }
  scene.duration=4;
  scene.title="Platform inspection";
  scene.camera={fov:62,shots:[{t0:0,t1:4,pos0:[6.5,3.05,16.3],pos1:[5.3,2.7,16.8],
    look0:[.7,1,8.8],look1:[.7,1,8.8],fov:62}]};
}

async function stage(root,episode,[id,n,label,seconds]) {
  const bound=boundStage(path.join(root,"history"),episode,n);
  const inspection=id.endsWith("-detail");
  if (inspection) crowdPreview(bound);
  const {world,cast,scene}=bound;
  const dir=path.join(root,"stages",id);
  fs.mkdirSync(dir,{recursive:true});
  for (const [key,value] of Object.entries({world,cast,scene})) writeJson(path.join(dir,key+".json"),value);
  const gate=await camGate({world,cast,scene});
  assert.deepEqual(gate.errors,[]);
  await buildH3Episode(dir,{skipCheck:true});
  return {id,label,seconds,inspection,scene:n,episode:episode.episode_id,duration:scene.duration,warnings:gate.warnings};
}

let done=0,step="init";
const total=specs.length+2;
try {
  process.env.H3_CHECK_VENUE="hospital";
  const {checkTarget,checkPlan}=await import("./venue/check-stage.mjs");
  const parent=path.join(ROOT,"scratchpad/w10-pilot2");
  fs.mkdirSync(parent,{recursive:true});
  const root=fs.mkdtempSync(path.join(parent,"run-"));
  log("INFO",step,"local headless browser, workers=1 profiles=0, five sites, two scripts, output="+root);
  const fixture=name=>readJson(path.join(ROOT,"pipeline/h3/venue/fit/fixtures",name+".json"));
  const episode=fixture("script"),later=fixture("return");
  step="measure";
  log("STEP",step,"1/"+total+" verify original design, alternatives, negative controls and continuity");
  const base=checkPlan(await checkTarget("hospital","ALD-hospital"));
  const {report,...artifacts}=pilotCases(path.join(root,"history"),base,episode,later);
  for (const [name,data] of Object.entries({...artifacts,base})) writeJson(path.join(root,name+".json"),data);
  done++;
  const stages=[];
  for (const spec of specs) {
    step=spec[0];
    log("STEP",step,(done+1)+"/"+total+" build H3 preview");
    stages.push(await stage(root,spec[1]===11?later:episode,spec));
    done++;
  }
  writeJson(path.join(root,"stages.json"),stages);
  step="frames";
  log("STEP",step,total+"/"+total+" capture H3 frames");
  const capture=spawnSync("python",["-X","utf8",path.join(ROOT,"pipeline/h3/venue/pilot2_sheets.py"),root],
    {encoding:"utf8",timeout:300000,stdio:["ignore","pipe","inherit"]});
  if (capture.error) throw capture.error;
  if (capture.status!==0) throw new Error("Review frame capture log for "+root);
  const frames=JSON.parse(capture.stdout);
  writeJson(path.join(root,"report.json"),{...report,stages,frames,passed:true});
  done++;
  process.stdout.write(JSON.stringify({root,passed:true,stages:stages.length,frames})+"\n");
} catch (error) {
  log("ERROR",step,error.message);
  process.exitCode=1;
} finally {
  const failed=Number(done!==total);
  log(failed?"ERROR":"OK","summary","total="+total+" success="+done+" failed="+failed+" skipped="+(total-done-failed)+
    " retries=0 elapsed="+(Date.now()-start)+"ms");
}
