import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { Scene, Triangle, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import { FIST, makeItem, holdItem, updateHeld, createSceneItems } from "../../../../channel/h3/engine/items.js";

const base=new URL("../../../../channel/atlas/kit/",import.meta.url);
const kit={palette:JSON.parse(readFileSync(new URL("palette.json",base))),LIB:{}};
for (const id of ["paperwork","food_can","first_aid","flashlight","keys","bottle"])
  kit.LIB[id]=await import(new URL("models/"+id+".mjs",base));
let restore;
test.before(async()=>{restore=await installRigAssets(["hand","fist","claw"]);});
test.after(()=>restore?.());

// Signed distances in mm to the kit bodies, measured after transforming
// deformed skin into the prop frame. A rim or taper changes that surface.
function canGap({x,y,z},height) {
  const radius=Math.hypot(x,z), a=Math.abs(y);
  const label=Math.max(radius-36.5,a-height/2+16);
  const rim=Math.max(radius-38.1,Math.abs(a-height/2+2.5)-2.5);
  const ribCount=height===110?4:6;
  const interval=.4*height/(ribCount-1);
  const rib=Math.round((y+.2*height)/interval);
  const groove=rib>=0 && rib<ribCount ? Math.max(radius-38.3,Math.abs(y+.2*height-rib*interval)-2) : Infinity;
  return Math.min(groove,rim,label,Math.max(radius-35.3,a-height/2));
}
const probes=[
  ["paperwork","pen",({x,y,z})=>Math.hypot(x,y)-(z<15?5.6+.8*(z+60)/76:6.8)],
  ["paperwork","marker",({x,y,z})=>Math.hypot(x,y)-(z<24?8.6:8.9)],
  ["paperwork","chalk",({x,y,z})=>Math.max(Math.hypot(x,y)-(z<-6?6.4:6-1.2*(z+38)/80),-38-z,z-42)],
  ["flashlight","glow_stick",({x,y})=>Math.hypot(x,y)-7.5],
  ["paperwork","notebook",({y,z})=>Math.max(Math.abs(y)-10,-20-z)],
  ["paperwork","map",({y,z})=>Math.max(Math.abs(y+.1)-7.3,-20-z)],
  ["paperwork","clipboard",({y,z})=>Math.min(Math.max(y+4,-9-y,-20-z),Math.max(y,-4-y,-8-z))],
  ["keys","key_card",({x,y,z})=>Math.max(Math.abs(z)-1.5,Math.abs(x)-27,Math.abs(y)-43)],
  ["first_aid","bandage",({x,y,z})=>Math.max(Math.hypot(x,y)-29,Math.abs(z)-40)],
  ["food_can","can",p=>canGap(p,110)],
  ["food_can","can_tall",p=>canGap(p,150)],
  ["food_can","jar",({x,y,z})=>Math.hypot(x,z)-(y>=-36&&y<=10?39.7:38.5)],
  ["bottle","steel",({x,y,z})=>Math.hypot(x,z)-(y>=-28&&y<=32?39.5:37.5)],
  ["bottle","glass",({x,y,z})=>Math.hypot(x,z)-(y>=-58&&y<=22?39.5:37.5)],
];

// Independently check whether the chosen contact is near an actual visible
// face. The low-poly barrels do not have a perfect circular section.
function faceDistance(item,point) {
  const triangle=new Triangle(), sample=new Vector3();
  let squared=Infinity;
  item.group.traverseVisible(node=>{
    if(!node.isMesh) return;
    const {index,attributes}=node.geometry;
    const position=attributes.position, count=index?.count??position.count;
    const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(node.matrixWorld);
    for(let i=0;i<count;i+=3) {
      vertex(triangle.a,i);
      vertex(triangle.b,i+1);
      vertex(triangle.c,i+2);
      triangle.closestPointToPoint(point,sample);
      squared=Math.min(squared,sample.distanceToSquared(point));
    }
  });
  return 1000*Math.sqrt(squared);
}

function measure(mesh,item,probe) {
  const local=item.group.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const v=new Vector3();
  let gap=Infinity,best;
  for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
    mesh.getVertexPosition(i,v).applyMatrix4(local).multiplyScalar(1000);
    const d=probe(v);
    if(d<gap) { gap=d; best=i; }
  }
  mesh.getVertexPosition(best,v).applyMatrix4(mesh.matrixWorld);
  return {gap:+gap.toFixed(3),face:+faceDistance(item,v).toFixed(3)};
}

test("different hand sizes enclose round and flat props on both wrists",t=>{
  const rows=[];
  for(const height of [.9,1,1.1]) for(const hand of ["L","R"]) {
    const fig=createFigure3({height},{cinematic:true,groupedHands:true});
    for(const [id,variant,probe] of probes) {
      const item=makeItem(kit,id,{params:{variant}});
      const holder=holdItem(fig,item,{hand});
      fig.setHands("point");
      fig["hand"+hand].rotation.set(.2,-.87,.45);
      updateHeld(fig,.5);
      fig.root.updateMatrixWorld(true);
      assert.notDeepEqual(holder.position.toArray(),FIST[hand],variant);
      assert.equal(fig.getHands()[hand==="L"?"R":"L"],"point");
      const shape=fig.handShape(hand,fig.getHands()[hand]);
      for(const part of ["pad","thumb"]) {
        const contact=measure(shape.getObjectByName(part),item,probe);
        rows.push({height,hand,variant,part,...contact});
      }
      holder.removeFromParent();
      fig.heldItems.pop();
    }
  }
  const gaps=rows.map(r=>r.gap);
  t.diagnostic(JSON.stringify({samples:rows.length, minGap:Math.min(...gaps), maxGap:Math.max(...gaps),
    maxFaceDistance:Math.max(...rows.map(r=>r.face))}));
  const bad=rows.filter(r=>r.gap < -1.5 || r.gap > 2.5 || !(r.face<2.5));
  assert.deepEqual(bad,[]);
});

test("irregular contours and prescribed grips retain the original attachment",()=>{
  const f=createFigure3({},{cinematic:true,groupedHands:true});
  for(const [id,variant,state,opts] of [
    ["paperwork","map","open",{}],["food_can","can","dented",{}],
    ["first_aid","bandage","open",{}],["paperwork","pen","closed",{shape:"open"}],
    ["paperwork","notebook","closed",{roll:30}],["food_can","can","closed",{hang:true}],
  ]) {
    const item=makeItem(kit,id,{params:{variant,state}});
    const h=holdItem(f,item,opts);
    assert.deepEqual(h.position.toArray(),FIST.R);
  }
});

test("clipboard attachment fits opposite wrists on transfer and reverses without a stale roll",()=>{
  const figures=new Map(["a","b"].map(id=>[id,createFigure3({},{cinematic:true,groupedHands:true})]));
  const sceneSpec={items:[{id:"paperwork",params:{variant:"clipboard"},attach:[
    {t:0,mode:"hand",actor:"a",hand:"L"},
    {t:1,mode:"hand",actor:"b",hand:"R",blend:.4},
    {t:2,mode:"world",pos:[0,.2,0],blend:.3},
  ]}]};
  const items=createSceneItems({sceneSpec,figures,scene:new Scene(),itemKit:kit});
  const {wrapper,item}=items.entries[0];
  function sample(t) {
    for(const fig of figures.values()) {
      fig.setHands("open");
      fig.root.updateMatrixWorld(true);
    }
    items.update(t);
    items.applyTwoHandAndHands(t,new Map(),new Map());
    wrapper.updateMatrixWorld(true);
    return [...wrapper.matrixWorld.elements,figures.get("a").getHands().L,figures.get("b").getHands().R];
  }
  const start=sample(.6);
  assert.deepEqual(start.slice(-2),["pinch","open"]);
  const middle=sample(1.2);
  assert.deepEqual(middle.slice(-2),["pinch","pinch"]);
  assert.deepEqual(sample(1.5).slice(-2),["open","pinch"]);
  const shape=figures.get("b").handShape("R","pinch");
  for(const part of ["pad","thumb"]) {
    const probe=probes.find(([,variant])=>variant==="clipboard")[2];
    assert.ok(measure(shape.getObjectByName(part),item,probe).face<2.5);
  }
  assert.deepEqual(sample(2.5).slice(-2),["open","open"]);
  for(const [time,expected] of [[1.2,middle],[.6,start]]) {
    const replay=sample(time);
    assert.deepEqual(replay.slice(-2),expected.slice(-2));
    assert.ok(replay.slice(0,16).every((v,i)=>Math.abs(v-expected[i])<1e-10));
  }
});
