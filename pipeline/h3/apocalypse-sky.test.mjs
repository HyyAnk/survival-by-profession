import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Scene } from "../../channel/h3/vendor/three.module.js";
import { resolveDisaster } from "../../channel/h3/engine/city-disaster.js";
import { smokeSources } from "../../channel/h3/engine/city-disaster-buildings.js";
import { districtHaze, distantDisaster } from "../../channel/h3/engine/city-disaster-sky.js";
import { createRegions } from "../../channel/h3/engine/city-disaster-regions.js";
import { createFarStreets } from "../../channel/h3/engine/city-far-lights.js";
import { createCityFx } from "../../channel/h3/engine/city-fx.js";
import { ashAt } from "../../channel/h3/engine/city-smoke.js";

const at = (hours,opts = {}) => resolveDisaster({ day: 1+Math.floor(hours/24), hour: hours%24, ...opts });
const layout = { city: "BEL", size_m: [650,450], frame: { origin_km: [123,94] },
  place: [[0,0],[10,0],[1500,0],[1560,0],[1600,0]].map((p,i) => ({ at:p, p:{ floors: i === 1 ? 30 : 3 } })) };
const fires = new Map(layout.place.map((_,i) => [i,{ age: 8, lifetime: 20, active: i !== 3 }]));
const ground = () => 16, omit = (_,i) => i === 4;

test("clustered smoke follows the taller active roof and keeps distant fires and authored priority", () => {
  const spec = at(30,{ hotspots:[{kind:"burn",at:[2,3]}] });
  const candidates = smokeSources(layout,spec,fires,[100,200],ground,omit,24);
  assert.deepEqual(candidates.map(b => [b.x,b.z]),[[102,203],[10,0],[1500,0]]);
  assert.ok(candidates[1].y > 100 && candidates[1].w > candidates[2].w);
  const shifted = smokeSources(layout,at(30),fires,[500,-50],ground,omit,24);
  assert.deepEqual(shifted,candidates.slice(1));
  assert.equal(smokeSources(layout,spec,fires,[100,200],ground,omit,1).length,1);
});

test("district haze outlasts the fire, dissipates and respects omitted buildings", () => {
  function sample(age) {
    const history = new Map([[0,{ age, lifetime: 13, active: age < 13 }],[4,{ age: 1, lifetime: 12, active: true }]]);
    return districtHaze(layout,history,ground,omit);
  }
  assert.equal(sample(5).length,1);
  assert.ok(sample(23)[0].w < sample(13)[0].w);
  assert.equal(sample(43).length,0);
  assert.deepEqual(sample(5),sample(13));
});

function districts(time, options, wet = () => false) {
  const lots = Array.from({length: 1900},(_,i) => ({
    city: "BEL", seed: 17*i, zone: "commercial", c: [500+(i%50)*96, -2000+Math.floor(i/50)*108], open: i%5 === 0,
  }));
  const d = at(time,options);
  const result = distantDisaster(new Map([[0,{lots}]]),layout,d,ground,wet,createRegions(layout,d));
  return { lots, result };
}

test("far lots retain soot across seeks, with a finite smoke budget and dry occupied sources", () => {
  const first = districts(24), late = districts(900);
  assert.ok(first.result.smoke.length > 0 && first.result.smoke.length <= 16);
  assert.equal(late.result.smoke.length,0);
  assert.ok(late.result.burned > first.result.burned);
  for (const [i,lot] of first.lots.entries()) {
    if (lot.scorch) assert.equal(late.lots[i].scorch,lot.scorch);
    if (lot.open) assert.equal(late.lots[i].scorch,undefined);
  }
  assert.equal(districts(24,{},()=>true).result.burned,0);
  assert.equal(districts(24,{ density:{ damage:0 } }).result.burned,0);
  assert.deepEqual(districts(24).result.smoke,first.result.smoke);
  assert.equal(distantDisaster(null,layout,null),null);
});

test("distant windows and lamp heads use one regional clock, without moving street furniture", () => {
  const {lots,result} = districts(24);
  assert.ok(result.dark > 0 && result.dark < lots.length);
  for (const lot of lots) assert.equal(result.powerAt(...lot.c),!lot.outage);
  assert.equal(districts(72).result.dark,lots.length);
  assert.equal(districts(72,{blackout:false}).result.dark,0);
  assert.equal(districts(1,{blackout:true}).result.dark,lots.length);
  const roads = [{cls:"arterial",P:[[0,0],[1500,0]]}];
  const build = powerAt => createFarStreets({ roads,groundAt:ground,powerAt,traffic:false });
  const on = build(null), partial = build(x => x < 750);
  assert.ok(partial.stats.poweredLamps > 0 && partial.stats.poweredLamps < on.stats.poweredLamps);
  assert.deepEqual(partial.furniture("0,0"),on.furniture("0,0"));
  const lamps = partial.group.getObjectByName("far:lamps").geometry.attributes;
  const pool = partial.group.getObjectByName("far:pools").geometry.attributes.ic;
  assert.deepEqual(lamps.color.array,pool.array);
  for (let i = 0; i < lamps.position.count; i++) {
    if (lamps.position.getX(i) > 752) assert.equal(lamps.color.getX(i),0);
  }
});

test("the plume batch uses scene coordinates, survives long playback and seeks with live wind", () => {
  const noInk = [], scene = new Scene(), camera = new PerspectiveCamera();
  const burns = [{x:12,y:38,z:25,w:4}], haze = [{x:10,y:80,z:20,w:.7}];
  const city = { disaster:at(30), stageY:8, disasterFx:{burns,haze}, surfaceAt:()=>8 };
  const fx = createCityFx({ city,scene,noInk,world:{city:{origin:[10,20],yaw:Math.PI/2}} });
  const mesh = fx.group.getObjectByName("city:smoke");
  assert.equal(fx.stats().plumes,1);
  assert.ok(noInk.includes(mesh) && !mesh.material.depthWrite);
  const attr = mesh.geometry.attributes.aSource, end = attr.count-1;
  assert.deepEqual([attr.getX(end),attr.getY(end),attr.getZ(end)],[5,30,-2]);
  const ash = fx.group.children.find(m => m.userData.fxKind === "disaster_ash");
  const state = (t,wind,x) => {
    camera.position.set(x,2,0);
    fx.update(t,camera,wind);
    const u = mesh.material.uniforms;
    return [u.uTime.value,...u.uWind.value.toArray(),ash.visible,ash.material.uniforms.uActivity.value];
  };
  const first = state(6,[1,0],5);
  assert.ok(first[3] && first[4] > 0);
  assert.deepEqual(state(481,[-1,.25],2000),[481,-1,.25,false,0]);
  assert.deepEqual(state(6,[1,0],5),first);
  assert.ok(ashAt(burns,{x:215,z:25},[1,0]) > ashAt(burns,{x:215,z:25},[-1,0]));
  assert.equal(ashAt([],{x:12,z:25},[0,0]),0);
});

test("clean frames and episode overrides leave smoke and airborne particles out", () => {
  const scene = new Scene();
  const none = {smokePlumes:false,windDebris:false,sparks:false,emergencyLights:false};
  assert.equal(createCityFx({scene,city:{disaster:resolveDisaster({ day:0,blackout:true })}}),null);
  assert.equal(createCityFx({scene,city:{disaster:at(12,{fx:none})}}),null);
  const city = { disaster:at(12,{fx:{smokePlumes:false}}), disasterFx:{burns:[]} };
  const fx = createCityFx({scene,city});
  assert.equal(fx.stats().plumes,0);
  assert.equal(fx.stats().moteLayers,1);
});
