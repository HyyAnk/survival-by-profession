import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { previewVenue, VENUE_STATES } from "../../../channel/h3/engine/venue-environment.js";
import { prepareVenue } from "../../../channel/h3/engine/venue-actions.js";
import { venueVisit, roomPatch } from "./continuity.mjs";
import { compileComponent,installComponent } from "./components.mjs";

function fixture() {
  const world={rooms:{ lobby:{box:[[-8,0,0],[8,3.4,13]]} },prefabs:[
    {id:"door",type:"hinged_door",pos:[0,0,0],state:"closed",width:1.2,height:2.2},
    {id:"window",type:"window_frame",pos:[3,1.6,0],width:2,height:1.5,clear:true},
    {id:"lamp",type:"fluorescent_strip",pos:[0,3.1,5]},
  ]};
  for (const [i,kind] of ["bottle","chair","fridge","stocked_rack","carton","socket"].entries())
    installComponent(world,compileComponent({id:kind,room:"lobby",at:[2+i*2,0,5],kind},world,11).component);
  return world;
}
const item=(w,id)=>w.components.find(c=>c.id==="lobby__"+id);
const prefab=(w,id)=>w.prefabs.find(p=>p.id===id);

test("all five states are deterministic, reversible and independent of canon",()=>{
  const original=fixture(), clean=structuredClone(original);
  const snapshots=VENUE_STATES.map(state=>previewVenue(clean,{state}));
  assert.equal(new Set(snapshots.map(w=>JSON.stringify(w.prefabs))).size,5);
  assert.deepEqual(original,clean);
  const [,abandoned,looted,secured,overrun]=snapshots;
  assert.equal(item(abandoned,"chair").condition,"toppled");
  assert.equal(item(looted,"fridge").open,true);
  assert.equal(item(looted,"bottle"),undefined);
  assert.equal(prefab(looted,"lobby__stocked_rack").lod,1);
  assert.equal(prefab(secured,"door").state,"locked");
  assert.equal(prefab(secured,"window_boards").colliders.length,3);
  assert.equal(prefab(overrun,"door").state,"broken");
  assert.deepEqual(secured,previewVenue(clean,{state:"barricaded"}));
  for (const options of [{hour:24},{power:"electric"},{state:"unknown"},{weather:"fog"}])
    assert.throws(()=>previewVenue(clean,options),/Invalid venue/);
});

test("rain stays outside, daylight, emergency and blackout have distinct light sources",()=>{
  const clean=fixture(), day=previewVenue(clean,{hour:12,weather:"rain"});
  assert.equal(day.sky.ground,false);
  assert.deepEqual(day.sky.shelter,[[-8,0,8,13]]);
  const night=previewVenue(clean,{hour:22,power:"blackout"});
  assert.ok(prefab(night,"lamp").off);
  assert.ok(!night.lights.some(l=>l.type==="point" && l.intensity>0));
  assert.ok(day.lights.some(l=>l.type==="point" && l.pos[1]===1.6 && l.intensity>0));
  const emergency=previewVenue(clean,{hour:22,power:"emergency"});
  assert.ok(prefab(emergency,"emergency_0"));
  const basement=previewVenue({...clean,underground:true},{weather:"rain"});
  assert.ok(!basement.sky && !basement.lights.some(l=>l.type==="directional"));
});

function history(t) {
  const dir=mkdtempSync(path.join(tmpdir(),"h3-venue-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const identity={episode:"H3-E900",stage:"s01_lobby",site:"BEL-1",world:"W01",day:3,hour:14,out:path.join(dir,"h3"),episodeDir:()=>dir};
  const from={episode:identity.episode,stage:identity.stage};
  const author=venueVisit({timeline:"winter",state:"abandoned",weather:"rain"},identity);
  const scene={venueTimeline:[
    {op:"open",target:"door"},{op:"open",target:"lobby__fridge"},
    {op:"pickup",target:"lobby__bottle"},{op:"move",target:"lobby__carton",to:[5,0,6]},
    {op:"light",target:"lobby__socket",on:true},
  ]};
  author.sample(fixture());
  author.finish(scene);
  const root=path.join(identity.out,"stages",identity.stage);
  mkdirSync(root,{recursive:true});
  writeFileSync(path.join(root,"scene.json"),JSON.stringify(scene));
  return {from,identity:{...identity,episode:"H3-E901",day:7,hour:23}};
}

test("same timeline restores P0e changes, anchors and weather, respecting a new barricade",t=>{
  const {from,identity}=history(t);
  const visit=venueVisit({timeline:"winter",from},identity);
  const stage=visit.sample(fixture());
  assert.equal(stage.venueEnvironment.hour,23);
  assert.equal(stage.venueEnvironment.weather,"rain");
  assert.equal(stage.venueEnvironment.state,"abandoned");
  assert.equal(prefab(stage,"door").state,"open");
  assert.equal(item(stage,"bottle"),undefined);
  assert.equal(item(stage,"socket").on,true);
  assert.equal(item(stage,"fridge").open,true);
  assert.deepEqual(item(stage,"carton").at,[5,0,6]);
  assert.equal(item(stage,"carton").anchors.grip[0],5);
  assert.deepEqual(prefab(stage,"lobby__carton").pos,[5,0,6]);
  const blocked=venueVisit({timeline:"winter",from,state:"barricaded"},identity).sample(fixture());
  assert.equal(prefab(blocked,"door").state,"locked");
  assert.throws(()=>prepareVenue(blocked,{actors:{you:{motion:{start:{pos:[0,-.85]}}}},duration:3,
    venueActions:[{actor:"you",op:"open",target:"door",t0:0,t1:1}]}),/cannot operate/);
  assert.equal(venueVisit(undefined,identity),null);
});

test("predecessor is explicit and fails closed on crossed timelines, sites, worlds, days and stale stages",t=>{
  const {from,identity}=history(t);
  const opt={timeline:"winter",from};
  for(const changes of [{site:"OTHER"},{world:"W02"},{day:1},{episode:from.episode}])
    assert.throws(()=>venueVisit(opt,{...identity,...changes}));
  for(const changes of [{timeline:"summer"},{timeline:undefined},{from:{...from,stage:"../other"}},{from:{...from,episode:"../outside"}}])
    assert.throws(()=>venueVisit({...opt,...changes},identity));
});

test("room-specific rules take precedence and do not mutate source world",()=>{
  const clean=fixture(),room={id:"lobby"};
  const venue={states:{abandoned:{lobby:{remove:["f1"]}},looted:({world})=>{world.prefabs=[];return {aging:false};}}};
  assert.deepEqual(roomPatch(venue,room,clean,"abandoned"),{remove:["f1"]});
  assert.deepEqual(roomPatch(venue,room,clean,"looted"),{aging:false});
  assert.deepEqual(clean,fixture());
});
