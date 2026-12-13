import test from "node:test";
import assert from "node:assert/strict";
import {prepareVenue,venueWorld} from "../../../channel/h3/engine/venue-actions.js";
import {checkPortals,visiblePortals} from "../../../channel/h3/engine/venue-portals.js";
import {fraction} from "../../../channel/h3/engine/venue-route.js";
import {spatialPlan} from "./site-plan.mjs";
import {storeyPlan} from "./storeys.mjs";
import {planLayout} from "../compile/building-plan.mjs";
import {buildSet} from "../compile/set.mjs";

const input={rooms:[{id:"room",kind:"office",furnish:false,rect:[-5,0,5,10],components:[
  {id:"box",kind:"carton",at:[3,0,3]}, {id:"chair",kind:"chair",at:[7,0,3]},
  {id:"lamp",kind:"socket",at:[8,.9,2]}, {id:"bed",kind:"bed",at:[8,0,7]},
  {id:"files",kind:"file_cabinet",at:[3,0,8]},
]}],links:[{id:"entry",between:["room","outside"],at:0},{id:"rear",between:["room","outside"],wall:"front",at:0}],
windows:[{id:"pane",room:"room",at:3,wall:"back"}]};
const layout=planLayout(spatialPlan(input,{category:"office"}),{roomId:"room"});
const fixture=(facingDeg=180)=>{
  const cityAnchor={threshold:[100,9,120],facingDeg,layout:"BEL_police",omit:{mass:[12]},outdoor:false};
  return {...buildSet(layout,{cityAnchor,site:"BEL-police"}),cityAnchor};
};
const action=(op,target,t0=0,t1=t0+1,extras={})=>({actor:"you",op,target,t0,t1,...extras});
const scene=(pos,venueActions)=>({actors:{you:{motion:{start:{pos}}},other:{motion:{start:{pos}}}},duration:10,venueActions});
const run=(pos,events)=>prepareVenue(fixture().world,scene(pos,events));

test("rotated atlas apertures and round trips at both doors",()=>{
  for(let yaw=0;yaw<360;yaw+=5){
    const {world,cityAnchor}=fixture(yaw);
    checkPortals(world,layout,cityAnchor);
    for(const [target,z] of [["entry",-.88],["rear",10.88]]){
      const events=[action("open",target),action("enter",target,1,3),action("exit",target,3,5),action("close",target,5,6)];
      const prepared=prepareVenue(world,scene([0,z],events));
      const end=prepared.actors.you.motion.segs.find(s=>s.t0===3).to;
      assert.ok(Math.hypot(end[0],end[1]-z)<.002);
      assert.equal(fraction(prepared.venueTimeline,5),1);
      assert.equal(fraction(prepared.venueTimeline,6),0);
      const holes=new Map();
      visiblePortals(world,prepared.venueTimeline,holes);
      assert.ok([...holes.values()].flat().some(h=>h.visible(1.5,0) && !h.visible(0,0)));
    }
    world.city.origin[0]+=.07;
    assert.throws(()=>checkPortals(world,layout,cityAnchor),/threshold/);
  }
});

test("refuse unavailable doors, unsafe routes, double booking and unsupported destinations",()=>{
  assert.throws(()=>run([0,-.8],[action("enter","entry",0,2)]),/closed door/);
  assert.throws(()=>run([3,-.8],[action("walk",null,0,2,{to:[3,1]})]),/wall/);
  assert.throws(()=>run([0,-.8],[action("walk",null,0,.01,{to:[0,-5]})]),/speed/);
  assert.throws(()=>run([0,-.8],[action("walk",null,0,3,{to:[1e99,0]})]),/speed/);
  assert.throws(()=>run([0,-.8],[action("open","entry"),action("enter","entry",.5,2)]),/overlapping/);
  assert.throws(()=>run([0,-.8],[action("open","entry"),action("close","entry",.5,1.5,{actor:"other"})]),/in use/);
  assert.throws(()=>run([-2,3.6],[action("pickup","room__box"),action("pickup","room__box",1,2,{actor:"other"})]),/occupied/);
  for(const to of [[-6,0,0],[2,0,3]]) assert.throws(()=>run([-2,3.6],[action("pickup","room__box"),action("place","room__box",2,3,{to})]),/outside|occupied/);
  assert.throws(()=>run([2,3.6],[action("walk",null,0,2,{to:[2,2]})]),/component/);
});

test("native actor tracks and push, switch, seat, bed and drawer contacts survive JSON",()=>{
  for(const [op,key,pos,extra] of [
    ["sit","chair",[2,3.6]],["rest","bed",[2,7]],["open","files",[-2,9]],
    ["push","box",[-2,3.74],{to:[-2,0,2]}],["light","lamp",[3,2.65],{on:true}],
  ]){
    const {world}=fixture();
    const result=prepareVenue(world,scene(pos,[action(op,"room__"+key,0,2,extra)]));
    assert.ok(result.venueTimeline[0].contact.every(Number.isFinite));
    assert.equal(JSON.stringify(prepareVenue(world,JSON.parse(JSON.stringify(result)))),JSON.stringify(result));
  }
});

test("connected floor transfers use the matching flight and a moving lift surface",()=>{
  const plan=storeyPlan({floors:2,lift:true,rooms:[{id:"entry",name:"Entry",kind:"lobby",floor:0,words:["entry"]}]},{category:"office"});
  for(const link of plan.verticalLinks){
    const id=link.between[0],{world}=buildSet(planLayout(plan,{roomId:id}),{});
    const flight=world.prefabs.find(p=>p.type==="stairs");
    const [a,b]=world.rooms[id].box;
    const pos=flight?[flight.from[0],flight.from[2]]:[(a[0]+b[0])/2,(a[2]+b[2])/2];
    const prepared=prepareVenue(world,scene(pos,[action(link.kind,link.id,0,8)]));
    const seg=prepared.actors.you.motion.segs[0];
    if(flight) assert.equal(seg.stairs.prefab,flight.id);
    else {
      assert.equal(seg.ramp.to,3.6);
      assert.ok(!venueWorld(world,prepared).prefabs.some(p=>p.id==="floor_"+id));
    }
    assert.throws(()=>prepareVenue(world,scene(pos,[action(link.kind,link.id,0,8),action("walk",null,8,9,{to:pos})])),/destination floor/);
  }
});
