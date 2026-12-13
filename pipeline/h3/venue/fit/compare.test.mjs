import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {program} from "../../compile/venues/hospital.mjs";
import {spatialPlan} from "../site-plan.mjs";
import {compareRequirements,compareCandidate} from "./compare.mjs";
import {extractRequirements} from "./requirements.mjs";

const sample=extractRequirements(JSON.parse(readFileSync(new URL("./fixtures/script.json",import.meta.url))));
const site="ALD-hospital";
const plan=spatialPlan(program,{site,category:"hospital",venueId:"hospital",shell:null});
const candidate={id:"standard",plan};
const need=(kind,value,priority="required")=>({kind,value,priority});
const script=(requirements,roomId="lobby")=>extractRequirements({scenes:[{site,n:1,roomId,requirements}]});
const fit=(requirements,c=candidate)=>compareCandidate(script(requirements).sites[0],c).scenes[0];

test("the real Pilot hospital has five levels but no shared volume above the lobby",()=>{
  const before=structuredClone(plan);
  const report=compareRequirements(sample,[candidate]);
  assert.equal(report.ready,false);
  assert.equal(report.sites[0].selected,null);
  const result=report.sites[0].candidates[0];
  const verdict=kind=>result.scenes[0].checks.find(n=>n.kind===kind);
  assert.equal(verdict("floors").status,"pass");
  assert.equal(verdict("room").status,"pass");
  for (const kind of ["roomSize","glazedGallery","atrium","route","visibleStairs","sightline"])
    assert.equal(verdict(kind).status,"fail",kind);
  assert.equal(verdict("camera").rehearsal,true);
  assert.equal(result.scenes[1].checks.find(n=>n.kind==="revisit").resolution,"continuity");
  assert.equal(report.sites[1].issues[0].code,"NO_CANDIDATE");
  assert.deepEqual(plan,before);
});

test("plain lobby fits, optional gaps never block and no feasible design changes site",()=>{
  const input=script([need("roomSize",{width:12,depth:8}),need("prop","flowers","preferred"),need("camera","high","free")]);
  const ranked=compareRequirements(input,[{...candidate,id:"new",resolution:"variant"},
    {...candidate,id:"furnished",geometry:{lobby:{props:["flowers"]}}},candidate]);
  assert.equal(ranked.sites[0].selected,"furnished");
  assert.equal(ranked.ready,true);
  assert.equal(compareCandidate(input.sites[0],{...candidate,timeline:"another"}).status,"fail");
  assert.equal(compareCandidate(input.sites[0],{...candidate,plan:{...plan,site:"elsewhere"}}).status,"fail");
  assert.equal(compareRequirements(input,[{...candidate,plan:{...plan,site:"elsewhere"}}]).ready,false);
  assert.throws(()=>compareRequirements(input,[candidate,candidate]),/Duplicate/);
  assert.equal(fit([],{...candidate,plan:{...plan,shell:{floors:4}}}).status,"fail");
  assert.equal(fit([],{...candidate,plan:{...plan,shell:{poly:[[0,0],[10,0],[10,10],[0,10]]}}}).status,"fail");
});

test("an unbound scene and required unknowns block only the affected shot",()=>{
  const input=extractRequirements({scenes:[{site,n:1},{site,n:2,roomId:"lobby"},
    {site,n:3,roomId:"lobby",lines:[{text:"A huge model."}]},
    {site,n:4,roomId:"lobby",requirements:[need("camera","track")]}]});
  const result=compareCandidate(input.sites[0],candidate);
  assert.deepEqual(result.scenes.map(s=>s.status),["unknown","pass","unknown","unknown"]);
  assert.equal(result.scenes[3].checks[0].rehearsal,true);
  assert.equal(result.scenes[2].checks.find(c=>c.kind==="script").rehearsal,undefined);
});

test("route endpoints accept marks and doors, exclude locked links and exterior shortcuts",()=>{
  const route=(from,to,via)=>need("route",{from,to,via});
  assert.equal(fit([route("registration","front_doors")]).checks[0].rehearsal,true);
  assert.equal(fit([route("lobby","stair_2","stairs")]).checks[0].rehearsal,true);
  const locked=structuredClone(plan);
  for (const door of locked.doors)
    if (door.between.includes("lobby") && !door.between.includes("outside")) door.state="locked";
  assert.equal(fit([route("lobby","ambulance")],{...candidate,plan:locked}).status,"fail");
});

test("display clearance checks full envelope, height, columns and movable shelving",()=>{
  const needs=[need("display",{width:12,depth:8,height:4}),need("clearance",2)];
  const layout={...plan,floors:[{level:0,rooms:[{id:"lobby",rect:[0,0,16,12]}]}],storeyHeight:5,
    doors:[{id:"entry",between:["lobby","outside"]}],verticalLinks:[]};
  const display=(obstacles,clearHeight=5)=>fit(needs,{id:"demo",plan:layout,geometry:{lobby:{obstacles,clearHeight}}});
  assert.equal(display([]).status,"pass");
  assert.equal(display(undefined).status,"unknown");
  assert.equal(display([],3.5).status,"fail");
  assert.equal(display([{rect:[0,0,1,1]}]).checks[0].resolution,"variant");
  assert.equal(display([{rect:[0,0,1,1],movable:true}]).checks[0].resolution,"refurnish");
  assert.equal(display([]).checks[0].evidence.required.width,16);
  assert.throws(()=>display([{rect:[1,1,0,0]}]),/geometry/);
});

test("shared glass galleries still require an independent sightline and movement rehearsal",()=>{
  const levels=[0,1,2];
  const floors=levels.map(level=>({level,rooms:[{id:level?"gallery_"+level:"lobby",
    kind:level?"gallery":"atrium",atrium:level?"lobby":undefined,rect:[0,0,18,14]}]}));
  const verticalLinks=levels.slice(1).map(i=>({id:"s"+i,kind:"stairs",between:[floors[i-1].rooms[0].id,"gallery_"+i]}));
  const c={id:"hall",plan:{site,floors,verticalLinks,doors:[{id:"entry",between:["lobby","outside"]}]},
    geometry:{lobby:{glazedGallery:true,visibleStairs:true,sightline:true}}};
  const result=fit([need("span",3),need("glazedGallery",true),need("visibleStairs",true),
    need("sightline",{from:1,to:3}),need("route",{from:"lobby",to:"gallery_2",via:"stairs"})],c);
  assert.deepEqual(result.checks.map(x=>x.status),["pass","pass","pass","unknown","unknown"]);
  assert.equal(result.checks.filter(x=>x.rehearsal).length,2);
});

test("malformed scene groups and invalid architectural connections cannot pass",()=>{
  const single=script([]).sites[0];
  assert.throws(()=>compareCandidate({...single,scenes:[]},candidate),/site requirements/);
  assert.equal(compareRequirements({version:1,sites:[],issues:[]},[]).ready,false);
  for (const edit of [
    p=>{ p.doors[0].width=0; },
    p=>{ p.floors[0].rooms[0].rect=p.floors[0].rooms[1].rect; },
    p=>{ p.verticalLinks[0].rise=0; },
    p=>{ p.verticalLinks[0].between[1]="east_1"; },
  ]) {
    const broken=structuredClone(plan);
    edit(broken);
    assert.equal(fit([],{...candidate,plan:broken}).status,"fail");
  }
});
