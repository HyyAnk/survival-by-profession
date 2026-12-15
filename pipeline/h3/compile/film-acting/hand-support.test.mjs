import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { seatedHands } from "../../../../channel/h3/engine/seated-hands.js";
import { measureLapGap } from "../../../../channel/h3/engine/hand-clearance.js";
import { Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import "../../../../channel/h3/engine/clips/index.js";

let restore;
test.before(async()=>{restore=await installRigAssets(["fist","hand","claw"]);});
test.after(()=>restore?.());
const up=new Vector3(0,1,0);

function fixture(clip,{cfg={},seg={},motion={},busy,settle}={}) {
  const fig=createFigure3(cfg,{cinematic:true,groupedHands:true});
  const spec={start:{pos:[0,0]},segs:[{clip,t0:0,...seg}],...motion};
  const tr=compileTrack(spec,{dims:dimsFromFig(fig),duration:6});
  const apply=seatedHands({},new Map([["a",fig]]),new Map([["a",tr]]),busy);
  return (t=1)=>{
    const result=evalTrack(tr,t);
    applyTrackResult(fig,result);
    fig.setHands(settle?"flat":result.hands,settle);
    fig.root.updateMatrixWorld(true);
    const original={L:fig.handL.matrixWorld.clone(),R:fig.handR.matrixWorld.clone()};
    apply(t);
    return {fig,original};
  };
}

// Measure the displayed, mirrored mesh independently of the solver's wrist target.
function gap(fig,side,point,normal=up) {
  const hand=fig.handShape(side,fig.getHands()[side]);
  let low=Infinity;
  for(const part of ["pad","thumb"]) {
    const mesh=hand.getObjectByName(part);
    for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
      const p=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld);
      low=Math.min(low,p.sub(point).dot(normal));
    }
  }
  return low;
}

test("thigh support follows both seated legs and keeps the free arm on one knee",()=>{
  for(const cfg of [{},{coat:"#735033"}]) {
    const {fig}=fixture("sit_upright",{cfg})();
    assert.deepEqual(fig.getHands(),{L:"rest",R:"rest"});
    for(const side of ["L","R"]) {
      const contact=measureLapGap(fig,side);
      assert.ok(contact && Math.abs(contact.gap)<.002,JSON.stringify(contact));
    }
  }
  const {fig,original}=fixture("kneel")();
  assert.equal(fig.getHands().L,"rest");
  assert.deepEqual(fig.handR.matrixWorld,original.R);
});

test("armrests, raised tables, beds and tilted ground support the visible pads",()=>{
  for(const [clip,support,height] of [
    ["sit_armrest",{kind:"seat",height:.43,armrest:.24},.67],
    ["desk_palms",{kind:"seat",height:.42,table:{height:.79,edge:.29}},.79],
    ["lie_supine",{kind:"bed",at:[0,.54,0],sink:.03},.51],
    ["lie_prone_elbows",{kind:"ground"},0],
    ["ground_hands",{kind:"ground",slope:[.11,.06]},0],
  ]) {
    const {fig}=fixture(clip,{seg:{support},motion:{start:{pos:[0,0],yaw:.65}}})();
    const normal=support.slope?new Vector3(-.11,1,-.06).transformDirection(fig.root.matrixWorld):up;
    for(const side of ["L","R"]) {
      const d=gap(fig,side,new Vector3(0,height,0),normal);
      assert.ok(Math.abs(d)<.002,clip+" "+side+" distance "+d);
      const q=fig["hand"+side].quaternion;
      assert.ok(Math.hypot(q.w,q.y)>Math.cos(70*Math.PI/360),clip+" bent wrist");
    }
  }
});

test("the table supports full size pads after an incoming shape transition",()=>{
  const sample=fixture("desk_palms",{settle:{L:.7,R:.8}});
  for(const t of [1,.6,1]) {
    const {fig}=sample(t);
    for(const side of ["L","R"]) assert.ok(Math.abs(gap(fig,side,new Vector3(0,.76,0)))<.002);
  }
});

test("an authored arm, reach, or reserved hand keeps its sampled transform",()=>{
  for(const config of [
    {seg:{hands:{L:"open"}}},
    {busy:(_,side)=>side==="L"},
    {motion:{layers:[{mask:"armL",segs:[{t0:0,clip:"talk"}]}]}},
    {motion:{reach:[{t0:0,t1:3,limb:"handL",target:[.21,.86,-.06]}]}},
  ]) {
    const {fig,original}=fixture("sit_chair",config)();
    assert.deepEqual(fig.handL.matrixWorld,original.L);
    if(config.seg) assert.deepEqual(fig.handR.matrixWorld,original.R);
    else assert.equal(fig.getHands().R,"rest");
  }
});

test("writing and chin gestures keep the active hand, one-handed desk rest splits support",()=>{
  for(const clip of ["desk_write","desk_chin","desk_page","desk_eat"]) {
    const {fig,original}=fixture(clip)();
    assert.deepEqual(fig.handR.matrixWorld,original.R);
    assert.ok(Math.abs(gap(fig,"L",new Vector3(0,.76,0)))<.002);
  }
  const {fig}=fixture("desk_one_hand")();
  assert.deepEqual(fig.getHands(),{L:"rest",R:"flat"});
});

test("typing retains alternating lift and produces the same pose on rewind",()=>{
  const sample=fixture("desk_type");
  const base=new Vector3(0,.76,0);
  const first=sample(.45).fig.handL.matrixWorld.clone();
  const differences=[];
  for(let i=1;i<=24;i++) {
    const {fig}=sample(i/24);
    const l=gap(fig,"L",base), r=gap(fig,"R",base);
    assert.ok(Math.min(l,r)>-.002);
    differences.push(l-r);
  }
  assert.ok(Math.max(...differences)>.01 && Math.min(...differences)<-.01);
  assert.deepEqual(sample(.45).fig.handL.matrixWorld,first);
});
