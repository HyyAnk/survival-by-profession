import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { Object3D, Scene, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { createSceneItems, holdItem, makeItem } from "../../../../channel/h3/engine/items.js";
import { seatedHands } from "../../../../channel/h3/engine/seated-hands.js";
import { handChecks } from "../../../../channel/h3/engine/hand-checks.js";
import "../../../../channel/h3/engine/clips/index.js";

const kit=new URL("../../../../channel/atlas/kit/",import.meta.url);
const itemKit={palette:JSON.parse(readFileSync(new URL("palette.json",kit))),
  LIB:{bottle:await import(new URL("models/bottle.mjs",kit))}};
let restore;
test.before(async()=>{restore=await installRigAssets(["trousers","tee","coat","fist","hand","claw"]);});
test.after(()=>restore?.());

function fixture(cfg={}) {
  const fig=createFigure3(cfg,{cinematic:true,groupedHands:true});
  const context={figures:new Map([["a",fig]]),motionTracks:new Map(),scene:{}};
  return {fig,context};
}

function collect(context) {
  const inspect=handChecks(context);
  return t=>{
    const rows=[];
    inspect(t,(...row)=>rows.push(row));
    for(const row of rows) assert.ok(Number.isFinite(row[3]));
    return rows;
  };
}

// Seat a real index/thumb vertex on a tilted cap in a moving local frame.
for(const finger of ["index","thumb"]) test(finger+" button checks the actual digit, cap plane and stable window",()=>{
  const {fig,context}=fixture();
  const index=finger==="index", side=index?"L":"R";
  fig.setHandSide(side,index?"press":"link");
  fig.root.updateMatrixWorld(true);
  const tip=fig.handShape(side,fig.getHands()[side]).getObjectByName(finger);
  const cap=new Object3D(), joint=new Object3D();
  cap.name="contact:start";
  joint.add(cap);
  joint.rotation.set(.13,.28,.15);
  joint.updateMatrixWorld(true);
  const local=joint.matrixWorld.clone().invert().multiply(tip.matrixWorld), v=new Vector3();
  cap.position.y=Infinity;
  for(let i=0;i<tip.geometry.attributes.position.count;i++) {
    tip.getVertexPosition(i,v).applyMatrix4(local);
    if(v.y<cap.position.y) cap.position.copy(v);
  }
  const entry={item:{innerNode:()=>joint},wrapper:joint,spec:{screen:{start:1}}};
  context.sceneItems={byName:new Map([["timer",entry]])};
  if(index) context.scene.rehearsal=[{kind:"pass",from:"a",mount:"wrist_l",prop:"timer"}];
  else context.scene.filmActing={hold:{other:"a",prop:"timer",press:1,fingers:{pressFinger:"thumb",lift:2}}};
  const check=collect(context), rest=cap.position.clone();
  function sample(x,y,t=1) {
    cap.position.copy(rest).add(new Vector3(x,y,0));
    joint.updateMatrixWorld(true);
    return check(t);
  }
  assert.deepEqual(sample(0,0),[]);
  assert.deepEqual(sample(0,.009),[["button-gap-mm","a",side,-9,"timer/"+finger]]);
  assert.deepEqual(sample(0,-.012),[["button-gap-mm","a",side,12,"timer/"+finger]]);
  assert.equal(sample(.2,0)[0][0],"button-miss-mm");
  assert.deepEqual(sample(0,.009,.8),[]);
  assert.deepEqual(sample(0,.009,2.3),[]);
  assert.deepEqual(sample(0,0),[]);
  fig.setHandSide(side,index?"open":"press");
  assert.equal(sample(0,0)[0][0],"wrong-finger");
  joint.visible=false;
  assert.equal(sample(0,0)[0][0],"missing-button");
});

function seated(clip,hold) {
  const {fig,context}=fixture({trousers:"#623635",coat:"#294556"});
  context.scene.filmActing={hold};
  const support={kind:"seat",at:[0,.42,0],floor:0,table:{height:.76,edge:.31}};
  const track=compileTrack({segs:[{t0:0,clip,support}]},{duration:6,dims:dimsFromFig(fig)});
  context.motionTracks.set("a",track);
  const frame=evalTrack(track,1);
  applyTrackResult(fig,frame);
  fig.setHands(frame.hands);
  fig.root.updateMatrixWorld(true);
  seatedHands(context.scene,context.figures,context.motionTracks)(1);
  const check=collect(context);
  const wrist=fig.handR, at=wrist.getWorldPosition(new Vector3());
  return (dy,time=1)=>{
    wrist.position.copy(wrist.parent.worldToLocal(at.clone().add(new Vector3(0,dy,0))));
    fig.root.updateMatrixWorld(true);
    const before=wrist.matrixWorld.clone(), found=check(time);
    assert.deepEqual(wrist.matrixWorld,before);
    return found;
  };
}

test("supported palms are checked on settled frames against live clothing and the designated slab",()=>{
  for(const [name,target] of [["sit_upright","lap"],["sit_chair","bench"],["desk_palms","table"],["sit_armrest","armrest"]]) {
    const check=seated(name,{actor:"a",other:"b",press:2,t0:1.5,t1:3});
    assert.deepEqual(check(0),[],name);
    for(const dy of [.018,-.018]) {
      const rows=check(dy);
      assert.equal(rows.length,1,name);
      const [code,id,side,mm,kind]=rows[0];
      assert.deepEqual([code,id,side,kind],["support-gap-mm","a","R",target]);
      assert.equal(Math.sign(mm),Math.sign(dy));
    }
    assert.deepEqual(check(.04,.1),[]);
    assert.deepEqual(check(.04,5.9),[]);
    assert.deepEqual(check(0),[]);
  }
  assert.deepEqual(seated("desk_type")(.03),[]);
});

test("pre-shaped hands above a descending actor have not settled on the lap yet",()=>{
  const {fig,context}=fixture();
  const hold={actor:"b",other:"a",press:3,t0:2.8,t1:4};
  context.scene.filmActing={hold};
  const track=compileTrack({segs:[
    {t0:0,clip:"sit_chair_down"},
    {t0:1.15,clip:"sit_chair",fade:.42,support:{kind:"seat",at:[0,.42,0],floor:0}},
  ]},{duration:5,dims:dimsFromFig(fig)});
  context.motionTracks.set("a",track);
  const frame=evalTrack(track,.75);
  applyTrackResult(fig,frame);
  fig.setHands(frame.hands);
  fig.root.updateMatrixWorld(true);
  seatedHands(context.scene,context.figures,context.motionTracks)(.75);
  assert.equal(fig.getHands().R,"rest");
  assert.deepEqual(collect(context)(.75),[]);
});

test("a cast grip detects a shifted anchor independently of the holder and skips hidden or turned actors",()=>{
  const {fig,context}=fixture();
  const item=makeItem(itemKit,"bottle");
  holdItem(fig,item,{hand:"L"});
  fig.root.updateMatrixWorld(true);
  context.turns={isDead:(_,t)=>t>=2};
  const check=collect(context);
  assert.deepEqual(check(1),[]);
  const base=item.group.position.clone();
  item.group.position.x+=.016;
  fig.root.updateMatrixWorld(true);
  assert.deepEqual(check(1),[["grip-drift-mm","a","L",16,"bottle"]]);
  assert.deepEqual(check(2.1),[]);
  item.group.position.copy(base);
  fig.root.updateMatrixWorld(true);
  assert.deepEqual(check(1),[]);
  fig.handShape("L","grip").getObjectByName("pad").morphTargetInfluences[0]=1;
  assert.deepEqual(check(1),[["grip-curl-pct","a","L",60,"bottle/pad"]]);
  fig.setHandSide("L","open");
  assert.equal(check(1)[0][0],"grip-shape");
  fig.root.visible=false;
  assert.deepEqual(check(1),[]);
});

test("timeline grips exclude a handover, deliberate lift, and two-handed or drinking poses",()=>{
  const {fig,context}=fixture();
  const sceneSpec={items:[{name:"water",id:"bottle",attach:[
    {t:0,mode:"world",pos:[0,1,0]},{t:1,actor:"a",mode:"hand",hand:"R",blend:.4},
    {t:3,mode:"world",pos:[0,1,0]},
  ]}]};
  const api=createSceneItems({sceneSpec,figures:context.figures,scene:new Scene(),itemKit});
  context.sceneItems=api;
  context.motionTracks.set("a",{segs:[{t0:2.5,t1:2.8,clip:{name:"drink_bottle"}}]});
  const check=collect(context), entry=api.entries[0];
  function sample(t) {
    api.update(t);
    api.applyTwoHandAndHands(t,new Map(),new Map());
    fig.root.updateMatrixWorld(true);
    entry.wrapper.position.z+=.013;
    entry.wrapper.updateMatrixWorld(true);
    return check(t);
  }
  assert.deepEqual(sample(1.27),[]);
  assert.deepEqual(sample(2),[["grip-drift-mm","a","R",13,"water"]]);
  assert.deepEqual(sample(2.54),[]);
  assert.deepEqual(sample(2.93),[]);
  entry.spec.twoHand=true;
  assert.deepEqual(sample(2),[]);
});
