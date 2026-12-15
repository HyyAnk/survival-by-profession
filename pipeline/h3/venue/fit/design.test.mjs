import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {productionDesign} from "./design.mjs";
import {writeDesign,planSets} from "./design-io.mjs";

const make=(place,look,extra={})=>({
  method:"H3",episode_id:"H3-E998",front:{building_map:[{place,look,site:"BEL-aquatics",...extra}]},
  lines:[{kind:"bar",scene:1,text:"DAY 1 · 09:00 · "+place,id:"b1",day:1,part:1}],
});
const stage=(...prefabs)=>({evidence:"compiled",world:{category:"default_interior",prefabs}});
const read=file=>JSON.parse(fs.readFileSync(file,"utf8"));

test("a linear requirement reports the source and floor bound without guessing multi-room clearance",()=>{
  const ep=make("Gallery","");
  ep.lines.push({kind:"narration",scene:1,id:"length",text:"Fifty meters of glass separate the doors."});
  const item=stage();
  const box=[[0,0,0],[17.4,3.2,7]];
  item.world={...item.world,outdoor:false,rooms:{hall:{box}}};
  const result=()=>productionDesign(ep,{stages:new Map([[1,item]])}).locations[0].visits[0].checks[0];
  assert.equal(result().status,"short");
  assert.equal(result().source.line,"length");
  assert.equal(result().metres,50);
  assert.equal(result().diagonal,18.76);
  item.world.rooms.other={box};
  assert.equal(result().status,"verify");
  assert.equal(result().diagonal,null);
});
function temp(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"h3-design-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test("water bottle, room names and marks cannot prove a swimming pool",()=>{
  const ep=make("Competition Pool","Eight lanes",{layout:{marks:[{id:"water_surface"}]}});
  ep.lines.push({kind:"bar",scene:2,text:"DAY 4 · 16:00 · COMPETITION POOL",day:4},
    {kind:"bar",scene:3,recap:true,text:"Previously"});
  const stages=new Map([[1,stage({id:"drink",type:"kit_item",item:"bottle",params:{variant:"water"}})],
    [2,stage({id:"pool",type:"water_surface"},{id:"lanes",type:"swim_lane"})]]);
  const before=structuredClone(ep);
  const plan=productionDesign(ep,{stages});
  assert.deepEqual(ep,before);
  assert.equal(plan.totals.locations,1);
  assert.equal(plan.totals.scenes,2);
  const p=plan.locations[0];
  assert.deepEqual(p.days,[1,4]);
  assert.equal(p.action,"variant");
  assert.deepEqual(p.visits[0].checks.map(c=>c.status),["absent","absent"]);
  assert.deepEqual(p.visits[1].checks.map(c=>c.status),["present","measure"]);
  assert.equal(p.visits[1].checks[1].required,8);
  assert.equal(p.visits[1].status,"review");
});

test("new places survive missing Atlas IDs and retain independent timelines",()=>{
  const ep=make("Bridge","Broken freeway above a freight cut, separate lower crossing",{site:null,new:{near:"BEL-pier"}});
  ep.scenes=["main","main","past"].map((timeline,i)=>({n:i+1,place:"Bridge",timeline,lines:[]}));
  const plan=productionDesign(ep);
  assert.deepEqual(plan.locations.map(p=>p.visits.length),[2,1]);
  assert.equal(plan.sites.length,2);
  assert.equal(plan.locations[0].proposed.near,"BEL-pier");
  assert.equal(plan.queue[0].action,"bespoke");
  assert.deepEqual(plan.locations[0].visits[0].checks.map(c=>c.id),["gap","rail","walkway"]);
  assert.equal(plan.status,"blocked");
});

test("same site shares a brief, indirect references remain questions and spoken directions do not build rooms",()=>{
  const ep=make("Hall","Six bays of tiered blue seats behind glass");
  ep.front.building_map.push({place:"Office",site:"BEL-aquatics",look:"No swimming pool. Lockers"});
  ep.lines.push({kind:"narration",scene:1,id:"act",text:"A stretcher jams at the turn."},
    {kind:"bar",scene:2,text:"DAY 2 · 10:00 · Office"},
    {kind:"narration",scene:2,id:"a",text:"We went through the double doors."},
    {kind:"narration",scene:2,dialogue:true,text:"Across the gap there is a broken bridge."});
  const plan=productionDesign(ep,{stages:new Map([[1,stage()],[2,stage()]])});
  assert.equal(plan.sites.length,1);
  const [hall,office]=plan.locations;
  assert.equal(hall.visits[0].rehearsal[0].line,"act");
  assert.equal(hall.visits[0].checks.find(c=>c.id==="stands").required,6);
  assert.equal(office.action,"refurnish");
  assert.deepEqual(office.visits[0].checks.map(c=>c.status),["verify","absent"]);
});

test("reuse needs a measured plan and a matching room, conflicting and empty sources never pass",()=>{
  const ep=make("Lobby","",{roomId:"lobby",requirements:[{kind:"roomSize",value:{width:6,depth:5}}]});
  const plan={site:"BEL-aquatics",floors:[{level:0,rooms:[{id:"lobby",rect:[0,0,6,5]}]}],
    doors:[{id:"outside1",between:["lobby","outside"]}]};
  const inventory=new Map([[plan.site,{units:[],plan:{id:"measure",plan}}]]);
  assert.equal(productionDesign(ep,{inventory}).status,"candidate");
  assert.equal(productionDesign(ep,{inventory,stages:new Map([[1,stage()]])}).status,"review");
  plan.floors[0].rooms[0].rect[2]=5;
  assert.equal(productionDesign(ep,{inventory}).status,"blocked");
  ep.front.building_map.push({...ep.front.building_map[0],site:"elsewhere"});
  assert.equal(productionDesign(ep,{inventory}).queue[0].action,"inspect");
  assert.equal(productionDesign({lines:[]}).status,"review");
});

test("explicit bridge needs survive import and are separate from unavailable models",()=>{
  const ep=make("Hall","Khán đài sau vách kính");
  ep.bridge={scenes:[{n:1,timeline:"flashback",requirements:[{kind:"route",value:{from:"a",to:"b"}}]}]};
  ep.front.props=[{id:"m",item:"no_such_set_model"},{id:"b",item:"paperwork.notebook"}];
  const plan=planSets(ep);
  assert.deepEqual(plan.assets.map(a=>a.available),[false,true]);
  assert.equal(plan.totals.missingAssets,1);
  assert.equal(plan.sites[0].timeline,"flashback");
  assert.equal(plan.locations[0].visits[0].requirements[0].kind,"route");
  assert.deepEqual(plan.locations[0].visits[0].checks.map(c=>c.id),["stands","glazing"]);
});

test("partial, kept, stale and invalid compiled evidence never silently fills a visit",t=>{
  const dir=temp(t),ep=make("Room","Lockers");
  const stage1={id:"s01_room",bar:ep.lines[0].text,scene:1};
  const compilation={episode:ep.episode_id,stages:[stage1]};
  const save=()=>writeDesign(ep,dir,{compilation});
  assert.equal(save().checked,0);
  const target=path.join(dir,"stages",stage1.id);
  fs.mkdirSync(target,{recursive:true});
  fs.writeFileSync(path.join(target,"world.json"),JSON.stringify(stage().world));
  stage1.kept="hand";
  assert.equal(save().checked,0);
  delete stage1.kept;
  compilation.productionDesign=save();
  const store=()=>fs.writeFileSync(path.join(dir,"compile_report.json"),JSON.stringify(compilation));
  store();
  assert.equal(writeDesign(ep,dir,{inspect:true}).checked,1);
  const file=path.join(dir,"production-design.json");
  const before=read(file);
  ep.front.building_map[0].look="Changed";
  assert.throws(()=>writeDesign(ep,dir,{inspect:true}),/Stale/);
  stage1.id="../outside";
  assert.throws(save,/Invalid/);
  assert.deepEqual(read(file),before);
});

test("design CLI writes a reproducible local brief and does not require a recording",t=>{
  const dir=temp(t),file=path.join(dir,"episode.json");
  const ep=make("Bể bơi","8 làn bơi");
  fs.writeFileSync(file,JSON.stringify(ep));
  const run=()=>execFileSync(process.execPath,["pipeline/h3/venue-fit.mjs","design",file],{encoding:"utf8",stdio:"pipe",windowsHide:true});
  assert.equal(run(),run());
  assert.match(fs.readFileSync(path.join(dir,"production-design.md"),"utf8"),/làn bơi × 8/);
  assert.deepEqual(read(file),ep);
  assert.deepEqual(fs.readdirSync(dir).sort(),["episode.json","production-design.json","production-design.md"]);
});
