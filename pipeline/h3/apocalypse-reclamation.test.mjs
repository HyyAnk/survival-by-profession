import test from "node:test";
import fs from "node:fs";
import { createCity } from "../../channel/h3/engine/city.js";
import * as street_kit from "../../channel/atlas/kit/models/street_kit.mjs";
import assert from "node:assert/strict";
import { Group, MeshToonMaterial, ShaderLib } from "../../channel/h3/vendor/three.module.js";
import { resolveDisaster } from "../../channel/h3/engine/city-disaster.js";
import { reclamation } from "../../channel/h3/engine/city-overgrowth.js";
import { wildPlantSites } from "../../channel/h3/engine/city-reclamation.js";
import { createWildPlants } from "../../channel/h3/engine/city-wild-plants.js";
import { exposedMetal } from "../../channel/h3/engine/city-patina.js";
import { buildStreets } from "../../channel/h3/engine/city-streets.js";
import { streetSurfaces } from "../../channel/h3/engine/city-trace-road.js";
import { patchRootBeds, patchSurfaceDamage } from "../../channel/h3/engine/city-surface-damage.js";
import { shelterSites } from "../../channel/h3/engine/city-shelters.js";
import * as shopfront_walkup from "../../channel/atlas/kit/models/shopfront_walkup.mjs";

const age = (day,opts={}) => resolveDisaster({day, ...opts});
function field(day,opts={}) {
  const disaster = age(day,opts);
  return {
    layout:{city:"BEL",size_m:[250,160]},disaster,recovery:reclamation(disaster),
    items:Array.from({length:30},(_,i)=>({m:"van",p:{},at:[i*15,0],memberId:"test/"+i,incidentRole:"assembly"})),
    colliders:[],surfaceAt:(x,z)=>.01*x+.02*z,waterAt:()=>false,
    streets:{onWalk:()=>false,inRoad:()=>false},clear:[],paving:[],
  };
}
const sites = env => wildPlantSites(env,[],[]);

test("late exposure is separate from damage and from overrides of weed density",()=>{
  for (const d of [null,age(0,{decay:1}),age(12,{weeds:1}),age(14),age(365,{aging:false}),
    age(365,{world:"W02"}),age(365,{decay:0,weeds:0})]) assert.equal(reclamation(d),null);
  const samples = [30,90,180,365].map(day=>reclamation(age(day)));
  for (const k of ["growth","rust","vines"]) {
    for (let i=1;i<samples.length;i++) assert.ok(samples[i][k]>samples[i-1][k] && samples[i][k]<=1);
  }
  assert.equal(samples[0].vines,0);
  assert.equal(reclamation(age(180,{decay:0})).rust,0);
  assert.ok(reclamation(age(180,{weeds:0})).rust>0);
  assert.deepEqual(sites(field(365,{weeds:0})),[]);
  assert.equal(age(365,{aging:false}).damage,age(365).damage);
});

test("established colonies retain their roots and increase in size through reverse visits",()=>{
  const start=sites(field(30)), mid=sites(field(90)), late=sites(field(365));
  assert.ok(start.length && start.length<mid.length && mid.length<late.length);
  assert.deepEqual(mid,sites(field(90)));
  assert.notDeepEqual(mid,sites(field(90,{seed:19})));
  const roots = new Map(late.map(p=>[p.x+","+p.z,p]));
  for (const p of mid) {
    const older = roots.get(p.x+","+p.z);
    assert.ok(older && older.scale>=p.scale && older.woody===p.woody);
    assert.equal(older.y,field(365).surfaceAt(p.x,p.z));
  }
});

test("roots stay outside water, stage discs, paved sets, solid footprints and swept walking lanes",()=>{
  const env = field(365);
  assert.deepEqual(sites({...env,waterAt:()=>true}),[]);
  assert.deepEqual(sites({...env,surfaceAt:()=>Infinity}),[]);
  assert.deepEqual(sites({...env,streets:{onWalk:()=>true,inRoad:()=>false}}),[]);
  env.clear=[[0,0,17]];
  env.paving=[{center:[45,0],width:6,depth:24,yaw:Math.PI/2}];
  env.colliders=[{center:[75,0],half:[3,6],h:3,rot:0}];
  const group=wildPlantSites(env,[],[{x0:90,z0:0,yaw:0,reach:4}]);
  assert.ok(group.length>0);
  for (const {x,z} of group) {
    assert.ok(Math.hypot(x,z)>17);
    assert.ok(Math.abs(x-45)>12 || Math.abs(z)>3);
    assert.ok(Math.abs(x-75)>3 || Math.abs(z)>6);
    assert.ok(Math.abs(x-90)>.48 || Math.abs(z)>4.58);
  }
});

test("a single root mask covers paving, markings and asphalt without replacing D5 traces",()=>{
  const ground = new Group();
  const roads = [{id:"a",cls:"arterial",w:18,walk:2.5,line:[[-55,0],[55,0]]}];
  const {group} = buildStreets({layout:{roads,size_m:[140,100]},colors:{road:"#525457",walk:"#a0a0a0"},
    toon:color=>new MeshToonMaterial({color}),landAt:()=>0,roadY:()=>()=>0});
  ground.add(group);
  const {asphalt,pavement}=streetSurfaces(ground);
  const car={m:"car",at:[0,0],p:{state:"wrecked",seed:4},disaster:true};
  assert.ok(exposedMetal(car,"car_2") && !exposedMetal(car,"glass") && !exposedMetal(car,"tire"));
  patchSurfaceDamage(ground,age(180),[car]);
  patchRootBeds(ground,[{x:2,z:4,angle:0,scale:1}],[],[140,100],1);
  let shared;
  for (const mesh of [asphalt,pavement,group.getObjectByName("ground:marks")]) {
    const shader={...ShaderLib.toon,uniforms:{}};
    mesh.material.onBeforeCompile(shader);
    assert.ok(shader.uniforms.uDamageMap);
    const texture=shader.uniforms.uRootMap.value;
    shared ??= texture;
    assert.equal(shared,texture);
    const {data,width,height}=texture.image;
    assert.equal(data.length,width*height);
    assert.ok(data.some(v=>v>200));
  }
});

test("near plant batches cull and return without moving or duplicating instances",()=>{
  const root=new Group(),env={...field(365),fireTime:{value:0},toonGrad:null,ground:new Group(),noInk:[]};
  const batch=createWildPlants(root,env,[],[]);
  assert.ok(batch.stats.shrubs && batch.stats.wildClumps>batch.stats.shrubs);
  const visible=x=>{batch.update({x,y:0,z:0});return root.children.filter(m=>m.visible).map(m=>m.uuid)};
  const first=visible(0);
  assert.ok(first.length>0);
  assert.deepEqual(visible(900),[]);
  assert.deepEqual(visible(0),first);
  assert.equal(root.children.reduce((n,m)=>n+m.count,0),batch.stats.wildClumps);
});

test("late refuges reuse surviving grade-one panes only after their regional return date",()=>{
  const places=Array.from({length:300},(_,idx)=>({idx,m:"shopfront_walkup",at:[idx*30,0],
    rot:0,p:{seed:idx,w:18,d:16,floors:3}}));
  const sample=(day,damage,options={})=>shelterSites(places,{...field(day),LIB:{shopfront_walkup},
    baseY:new Map(places.map(p=>[p.idx,20])),buildingDamage:new Map(places.map(p=>[p.idx,damage])),
    regionAt:()=>({hours:day*24}),...options});
  assert.deepEqual(sample(30,1),[]);
  assert.deepEqual(sample(365,2),[]);
  assert.deepEqual(sample(365,1,{regionAt:()=>({hours:240})}),[]);
  assert.deepEqual(sample(365,1,{disaster:age(365,{aging:false})}),[]);
  const late=sample(365,1);
  assert.ok(late.length && late.every(p=>p.reinforced));
  assert.deepEqual(sample(365,1),late);
});

test("a crowd-free city prepares plants once and shares one corrosion batch per tile level",async()=>{
  const palette=JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json",import.meta.url)));
  const place=Array.from({length:30},(_,i)=>({m:"street_kit",prop:true,at:[i*4-58,8],rot:0,p:{piece:"lamp",seed:i+1}}));
  const layout={city:"BEL",size_m:[150,100],place,lots:[],mass:[],
    roads:[{id:"a",cls:"arterial",w:18,walk:2.5,line:[[-70,0],[70,0]]}]};
  const city=createCity({layout,kit:{LIB:{street_kit},palette},toonGrad:null,horizon:null,
    disaster:{day:365,density:{zombies:0,shelters:0,damage:0,traffic:0,bodies:0,debris:0}}});
  city.prepare({position:{x:0,y:4,z:12}});
  const first=city.preparePopulation();
  assert.equal(first,city.preparePopulation());
  await first;
  assert.equal(city.stats.disaster.zombies,0);
  assert.ok(city.stats.disaster.wildClumps>0);
  assert.equal(city.group.children.filter(c=>c.name==="city:population").length,1);
  let found=0;
  for (const tile of city.tiles.values()) for (const lod of tile.levels.filter(Boolean)) {
    const metal=lod.children.filter(m=>m.geometry?.attributes.patinaHeight);
    assert.ok(metal.length<=1);
    for (const mesh of metal) {
      const attr=mesh.geometry.attributes;
      assert.equal(attr.color.count,attr.position.count);
      assert.equal(attr.patinaHeight.count,attr.position.count);
      const shader={...ShaderLib.toon,uniforms:{}};
      mesh.material.onBeforeCompile(shader);
      assert.ok(shader.uniforms.uPatina.value[2]>.99);
      found++;
    }
  }
  assert.ok(found);
});
