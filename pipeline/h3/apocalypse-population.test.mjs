import assert from "node:assert/strict";
import test from "node:test";
import { resolveDisaster, validateDisasterSpec } from "../../channel/h3/engine/city-disaster.js";
import { populationPlan, walkerAt } from "../../channel/h3/engine/city-population.js";
import { walkingSpace } from "../../channel/h3/engine/city-incident-space.js";
import { shelterSites } from "../../channel/h3/engine/city-shelters.js";
import * as shopfront_walkup from "../../channel/atlas/kit/models/shopfront_walkup.mjs";

const lot = (what,x) => ({ id:what, what, poly:[[x-38,-38],[x+38,-38],[x+38,38],[x-38,38]] });
function env(hours = 64, density = {}) {
  return {
    disaster:resolveDisaster({ day:1+Math.floor(hours/24), hour:hours%24, density }),
    regionAt:() => ({hours}),
    layout:{city:"BEL",lots:[lot("hospital",0),lot("rail_station",100),lot("plaza",200),lot("park",300)]},
    items:[{incidentRole:"assembly",eventId:"evac",at:[300,0]}],
    props:[], clear:[], colliders:[], streets:{ inRoad:()=>false, onWalk:()=>true },
    surfaceAt:(x,z) => 1+.01*x+.02*z, waterAt:()=>false,
  };
}

test("ambient presence follows the local outbreak, with a surge then quieter streets", () => {
  const plan = hours => populationPlan(env(hours));
  const early = plan(6), peak = plan(64), late = plan(288);
  assert.ok(early.length && early.length < peak.length && late.length < peak.length);
  assert.deepEqual(peak,plan(64));
  assert.deepEqual(late,peak.filter(m => late.some(a => a.id === m.id)));
  assert.deepEqual(new Set(peak.map(m => m.kind)),new Set(["hub","square","camp"]));
  assert.equal(peak.filter(m => m.kind === "hub").length,50);
  assert.equal(peak.filter(m => m.kind === "camp").length,26);
  for (const disaster of [null,resolveDisaster({day:0,blackout:true}),resolveDisaster({day:2,world:"W02"})]) {
    assert.deepEqual(populationPlan({...env(),disaster}),[]);
  }
  assert.deepEqual(populationPlan({...env(),regionAt:()=>({hours:0})}),[]);
  assert.deepEqual(populationPlan(env(64,{zombies:0})),[]);
  assert.equal(populationPlan(env(64,{bodies:0})).length,peak.length);
  assert.deepEqual(populationPlan({...env(),waterAt:()=>true}),[]);
  assert.deepEqual(populationPlan({...env(),surfaceAt:()=>NaN}),[]);
});

test("walking corridors exclude solid footprints, fallen carts, other walkers and the stage", () => {
  const reserve = walkingSpace([{center:[0,0],half:[1,4],rot:Math.PI/2,h:2}],
    [{m:"apocalypse_debris",p:{piece:"cart_tipped"},at:[10,0]}]);
  assert.equal(reserve([3,2],0,2),false);
  assert.equal(reserve([10,2],0,2),false);
  assert.ok(reserve([20,0],0,2));
  assert.equal(reserve([21,0],Math.PI/2,2),false);
  const scene = {...env(),clear:[[0,0,15]],waterAt:(x,z)=>z>10};
  for (const m of populationPlan(scene)) {
    for (const t of [0,1,7,69,481,12345]) {
      const p = walkerAt(m,t);
      assert.ok(Math.hypot(p.x,p.z)>15 && p.z<=10);
      assert.ok(Math.abs(p.y-scene.surfaceAt(p.x,p.z))<1e-6);
    }
  }
});

test("shambling, pause and turn evaluate directly on the shot clock", () => {
  const m = populationPlan(env())[0], start = -m.offset, travel = 2*m.reach/m.speed;
  const p = walkerAt(m,start), mid = walkerAt(m,start+travel/2);
  assert.ok(p.walking && Math.hypot(mid.x-m.x0,mid.z-m.z0)<1e-6);
  const end = walkerAt(m,start+travel+m.pause*.1);
  assert.equal(end.walking,false);
  const turned = walkerAt(m,start+travel+m.pause*.99);
  assert.equal(end.x,turned.x);
  assert.ok(Math.abs(turned.yaw-p.yaw-Math.PI)<1e-6);
  walkerAt(m,481);
  assert.deepEqual(walkerAt(m,start),p);
});

test("sidewalk singles and wreck groups need a real pedestrian surface", () => {
  const props = Array.from({length:300},(_,i)=>({m:"street_kit",p:{piece:"lamp"},at:[i*30,0]}));
  const items = props.map((p,i)=>({at:[p.at[0],40],m:"car",memberId:"car/"+i}));
  const scene = {...env(),layout:{city:"BEL"},props,items};
  const walkers = populationPlan(scene);
  const singles = walkers.filter(m=>m.kind==="walk");
  assert.ok(singles.length>0 && singles.length<props.length/4);
  assert.ok(walkers.some(m=>m.kind==="wreck" && m.localIdx===2));
  assert.deepEqual(populationPlan({...scene,streets:null}),[]);
});

test("window traces use actual surviving panes, after local onset and outside clear areas", () => {
  const places = Array.from({length:120},(_,idx)=>({idx,m:"shopfront_walkup",rot:90,
    at:[idx*30,0],p:{seed:idx,w:18,d:16,floors:3}}));
  const context = {...env(288),LIB:{shopfront_walkup},baseY:new Map(places.map(p=>[p.idx,18])),buildingDamage:new Map()};
  const sites = options => shelterSites(places,{...context,...options});
  const active = sites({});
  assert.ok(active.some(s=>s.occupied) && active.some(s=>!s.occupied));
  assert.ok(active.every(s=>s.y>21 && Math.abs(s.x%30-8)<.3));
  assert.deepEqual(active,sites({}));
  assert.deepEqual(sites({buildingDamage:new Map(places.map(p=>[p.idx,2]))}),[]);
  assert.deepEqual(sites({baseY:new Map()}),[]);
  assert.deepEqual(sites({regionAt:()=>({hours:10})}),[]);
  assert.deepEqual(sites({clear:[[0,0,4000]]}),[]);
  assert.deepEqual(sites({disaster:env(288,{shelters:0}).disaster}),[]);
  assert.deepEqual(sites({disaster:env(288,{zombies:0}).disaster}),active);
});

test("ambient density accepts only finite values in range", () => {
  for (const key of ["zombies","shelters"]) {
    for (const v of [-1,1.1,NaN,"1"]) {
      assert.ok(validateDisasterSpec({day:1,density:{[key]:v}}).errors.some(e=>e.includes(key)));
    }
    assert.deepEqual(validateDisasterSpec({day:2,density:{[key]:.4}}).errors,[]);
  }
});
