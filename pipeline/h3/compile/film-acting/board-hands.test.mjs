import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { boardHands } from "../../../../channel/h3/engine/board-hands.js";
import { BOARD_UP_PREFABS } from "../../../../channel/h3/engine/board-up.js";
import { Group, Scene, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import "../../../../channel/h3/engine/clips/index.js";

let restore;
test.before(async()=>{restore=await installRigAssets(["fist","hand","claw"]);});
test.after(()=>restore?.());

function fixture(clip,{busy=()=>false,seg={},scene={},motion={},wave7Items,atT=0,yaw=0}={}) {
  const fig=createFigure3({},{cinematic:true,groupedHands:true});
  const spec={start:{pos:[0,0],yaw:Math.PI+yaw},segs:[{clip,t0:0,...seg}],...motion};
  const track=compileTrack(spec,{dims:dimsFromFig(fig),duration:6});
  const instance=BOARD_UP_PREFABS.board_up({scene:new Scene()},{
    id:"boards",type:"board_up",at:[-.57*Math.sin(yaw),0,-.57*Math.cos(yaw)],rotY:yaw,w:1.2,
    boards:[{y:1.235,atT,tilt:.02},{y:1.712,atT,tilt:-.04}],
  });
  const apply=boardHands({scene,figures:new Map([["a",fig]]),motionTracks:new Map([["a",track]]),
    prefabsById:new Map([["boards",instance]]),wave7Items},busy);
  return (t=.7)=>{
    const result=evalTrack(track,t);
    applyTrackResult(fig,result);
    fig.setHands(result.hands,{L:.7,R:.8});
    fig.root.updateMatrixWorld(true);
    instance.update(t);
    const original={L:fig.handL.matrixWorld.clone(),R:fig.handR.matrixWorld.clone()};
    apply(t);
    return {fig,original,boards:instance.boards};
  };
}

function checkContact(fig,side,board) {
  const {mesh,spec}=board;
  const inverse=mesh.matrixWorld.clone().invert();
  let gap=Infinity;
  assert.equal(fig.getHands()[side],"flat");
  for(const part of fig.handShape(side,"flat").children) {
    if(!part.isMesh) continue;
    for(let i=0;i<part.geometry.attributes.position.count;i++) {
      const p=part.getVertexPosition(i,new Vector3()).applyMatrix4(part.matrixWorld).applyMatrix4(inverse);
      if(Math.abs(p.y)<=spec.bh/2 && Math.abs(p.x)<=spec.len/2) gap=Math.min(gap,p.z-spec.bt/2);
    }
  }
  assert.ok(Math.abs(gap)<.002,side+" pad distance "+gap);
}

test("both palms follow the visible face and a reverse seek restores contact",()=>{
  for(const yaw of [0,.61]) {
    const sample=fixture("hold_board",{yaw});
    const {fig,boards}=sample();
    for(const side of ["L","R"]) checkContact(fig,side,boards[0]);
    const first=fig.handL.matrixWorld.clone();
    sample(1.6);
    assert.deepEqual(sample().fig.handL.matrixWorld,first);
  }
});

test("the supporting hand selects the correct height without changing the active hand",()=>{
  for(const [clip,index] of [["hammer_nail",0],["hammer_nail_high",1]]) {
    const {fig,original,boards}=fixture(clip)();
    checkContact(fig,"L",boards[index]);
    assert.deepEqual(fig.handR.matrixWorld,original.R);
  }
});

test("a hidden board, reserved wrist, authored pose or IK keeps the sampled hand",()=>{
  for(const options of [
    {atT:1}, {busy:(_,side)=>side==="L"}, {seg:{hands:{L:"open"}}},
    {scene:{contacts:[{by:"a",limb:"handL",t0:0,t1:2}]}},
    {motion:{layers:[{mask:"armL",segs:[{t0:0,clip:"talk"}]}]}},
    {scene:{ik:[{actor:"a",side:"L",t0:0,t1:2}]}},
    {motion:{reach:[{limb:"handL",t0:0,t1:2,target:[.18,1.1,-.32]}]}},
  ]) {
    const {fig,original}=fixture("hold_board",options)();
    assert.deepEqual(fig.handL.matrixWorld,original.L);
  }
});

test("a carried plank can take both standard grips without moving its wrapper",()=>{
  const wrapper=new Group();
  wrapper.position.set(0,1.21,-.44);
  wrapper.rotation.y=-Math.PI/2;
  wrapper.updateMatrixWorld(true);
  const before=wrapper.matrixWorld.clone();
  const anchors={grip_l:[0,0,.25],grip_r:[0,0,-.25],nail_1:[.016,0,0]};
  const item={params:{variant:"plank"},anchor:key=>({pos:anchors[key]})};
  const active={actor:"a",hand:"R",mode:"hand",state:{}};
  const wave7Items={entries:[{id:"p",kitId:"plank",wrapper,item,active}],
    grip2Windows:[{actor:"a",hand:"L",anchor:"grip_l",itemId:"p",weight:1,shape:"grip",t0:0,t1:2}]};
  const {fig}=fixture("hold_board",{wave7Items,busy:()=>true})();
  const face=new Group();
  face.position.copy(wrapper.position);
  face.updateMatrixWorld(true);
  for(const side of ["L","R"]) checkContact(fig,side,{mesh:face,spec:{bt:.032,bh:.15,len:1.2}});
  assert.deepEqual(wrapper.matrixWorld,before);
});
