import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { PerspectiveCamera, Scene, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import { createSceneItems } from "../../../../channel/h3/engine/items.js";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { compileTrack, evalTrack, applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { wristBend } from "../../../../channel/h3/engine/prop-wrist.js";
import { handTasks } from "../../../../channel/h3/engine/hand-tasks.js";
import "../../../../channel/h3/engine/clips/index.js";

const base=new URL("../../../../channel/atlas/kit/",import.meta.url);
const kit={palette:JSON.parse(readFileSync(new URL("palette.json",base))),LIB:{}};
for(const id of ["paperwork","bottle"]) kit.LIB[id]=await import(new URL("models/"+id+".mjs",base));
let restore;
test.before(async()=>{restore=await installRigAssets(["hand","fist","claw"]);});
test.after(()=>restore?.());

function stage(clip,{height=1,state,joints,yaw=0,rate=1}={}) {
  const drink=clip==="drink_bottle";
  const fig=createFigure3({height},{cinematic:true,groupedHands:true});
  const support=drink?undefined:{kind:"seat",at:[0,.42,.18],yaw,table:{height:.76,edge:.31}};
  const motion={start:{pos:[0,drink?0:.18],yaw},segs:[{clip,t0:0,fade:0,support,rate}]};
  const track=compileTrack(motion,{duration:4,seed:2,dims:dimsFromFig(fig)});
  const figures=new Map([["you",fig]]);
  const params={variant:drink?"water":"pen",state:state??(drink?"closed":"open")};
  const attach=[{t:0,mode:"hand",actor:"you",hand:"R"}];
  const scene={items:[{id:drink?"bottle":"paperwork",params,attach,joints}]};
  const sceneItems=createSceneItems({sceneSpec:scene,scene:new Scene(),figures,itemKit:kit});
  const entry=sceneItems.entries[0], {item,wrapper}=entry;
  const context={figures,scene,sceneItems,motionTracks:new Map([["you",track]])};
  const camera=new PerspectiveCamera();
  camera.position.set(1.6,1.59,1.14);
  let occupied=false;
  const tasks=handTasks(context,(_,side)=>side==="R" || occupied);
  function frame(t,busy=false) {
    occupied=busy;
    const result=evalTrack(track,t);
    applyTrackResult(fig,result);
    fig.setHands(result.hands);
    fig.root.updateMatrixWorld(true);
    sceneItems.update(t);
    sceneItems.applyTwoHandAndHands(t,new Map(),new Map());
    const before=wrapper.quaternion.clone();
    tasks(t,camera);
    wrapper.updateMatrixWorld(true);
    fig.root.updateMatrixWorld(true);
    return before;
  }
  return {frame,fig,item,wrapper,scene};
}

function minimum(mesh,frame,distance) {
  const matrix=frame?frame.matrixWorld.clone().invert().multiply(mesh.matrixWorld):mesh.matrixWorld;
  const p=new Vector3();
  let d=Infinity;
  for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
    mesh.getVertexPosition(i,p).applyMatrix4(matrix);
    d=Math.min(d,distance(p));
  }
  return d;
}

test("cap stays between the fingers through opening, carrying and closing",()=>{
  for(const height of [.9,1,1.1]) {
    const {frame,fig,item,wrapper}=stage("drink_bottle",{height,yaw:.4});
    const cap=item.innerNode("cap").parent;
    const rest=cap.position.clone();
    const samples=[];
    for(const t of [.55,.74,1.1,1.62,2.15,2.51,2.76,2.89,1.62]) {
      frame(t);
      assert.equal(fig.getHands().L,"pinch");
      assert.equal(fig.getHands().R,"grip");
      if(t<.74 || t>2.72) assert.ok(cap.position.distanceTo(rest)<.0005);
      if(t===1.62) {
        assert.ok(cap.position.distanceTo(rest)>.25);
        const face=fig.head.getObjectByProperty("material",fig.faceMat);
        const {position,uv}=face.geometry.attributes;
        const mouth=new Vector3();
        // The middle of the painted mouth is between the two central
        // vertices adjoining UV (.5,.25) on the rendered face patch.
        for(let i=0;i<uv.count;i++) if(uv.getX(i)===.5 && Math.abs(uv.getY(i)-.25)<.03)
          mouth.addScaledVector(new Vector3().fromBufferAttribute(position,i),.5);
        face.localToWorld(mouth);
        const spout=wrapper.localToWorld(new Vector3(...item.anchor("spout").pos));
        assert.ok(mouth.distanceTo(spout)<.002);
        for(const mesh of fig.handShape("R","grip").children)
          assert.ok(minimum(mesh,fig.head,p=>p.length()-.215)>0,"hand intersects cheek");
      }
      for(const mesh of fig.handShape("L","pinch").children) {
        const gap=minimum(mesh,cap,p=>Math.max(Math.abs(p.y-.0075)-.0095,Math.hypot(p.x,p.z)-.018));
        assert.ok(Math.abs(gap)<.0015,mesh.name+" at "+t+" gap "+gap);
      }
      samples.push(cap.matrixWorld.toArray());
    }
    assert.ok(samples.at(-1).every((x,i)=>Math.abs(x-samples[3][i])<1e-10));
    frame(0);
    assert.deepEqual(cap.position,rest);
    for(let i=0;i<=81;i++) {
      frame(i/24);
      for(const joint of [fig.handL,fig.handR]) assert.ok(wristBend(joint.quaternion)<1.31);
    }
  }
});

test("write and sign land on the paper, clear the desk and lift for recovery",()=>{
  for(const clip of ["desk_write","desk_sign"]) {
    const {frame,fig,item,wrapper}=stage(clip,{yaw:.35,rate:1.15});
    const tip=t=>{
      frame(t/1.15);
      return wrapper.localToWorld(new Vector3(...item.anchor("tip").pos));
    };
    const a=tip(.4),b=tip(1.25);
    assert.ok(a.distanceTo(b)>.025);
    for(const p of [a,b]) assert.ok(Math.abs(p.y-.761)<.0001);
    for(const mesh of fig.handShape("R","pinch").children)
      assert.ok(minimum(mesh,null,p=>p.y)>.760);
    assert.ok(tip(clip==="desk_sign"?1.74:2.55).y>.775);
    assert.ok(tip(.4).distanceTo(a)<1e-10);
  }
});

test("explicit cap animation, busy second hand, IK and closed pens keep authored poses",()=>{
  for(const [clip,opts,busy] of [["drink_bottle",{joints:{cap:.021}},false],
    ["drink_bottle",{},true],["desk_write",{state:"closed"},false],["desk_write",{},false]]) {
    const {frame,wrapper,item,scene}=stage(clip,opts);
    if(clip==="desk_write" && !opts.state) scene.ik=[{t0:0,t1:3,actor:"you",side:"R"}];
    const original=frame(1.62,busy);
    assert.ok(wrapper.quaternion.equals(original));
    if(opts.joints) assert.ok(Math.abs(item.innerNode("cap").parent.position.y-.139)<1e-5);
  }
});
