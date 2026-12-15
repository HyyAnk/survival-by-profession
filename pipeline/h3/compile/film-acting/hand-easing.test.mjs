import test from "node:test";
import assert from "node:assert/strict";
import {installRigAssets} from "../../headless-rig.mjs";
import {createFigure3} from "../../../../channel/h3/engine/rig3.js";
import {dimsFromFig} from "../../../../channel/h3/engine/motion-ik.js";
import {compileTrack,evalTrack,applyTrackResult} from "../../../../channel/h3/engine/motion-track.js";
import {rehearsalPass} from "../../../../channel/h3/engine/prop-rehearsal.js";
import {Object3D,Quaternion,Vector3} from "../../../../channel/h3/vendor/three.module.js";
import "../../../../channel/h3/engine/clips/index.js";

let restore;
test.before(async()=>{restore=await installRigAssets(["fist","hand","claw"]);});
test.after(()=>restore?.());

const pass={kind:"pass",prop:"watch",from:"a",to:"b",mount:"wrist_l",side:"L",t0:1,t:1.78,t1:3.833};
const ear={kind:"ear",actor:"a",side:"L",t0:1,t:4.945,t1:6.265};
const start=3.183;
const world=node=>node.getWorldPosition(new Vector3());

function fixture(event) {
  const figures=new Map(), tracks=new Map();
  for(const [id,pos,yaw] of [["a",[-.78,.22],1.84],["b",[0,0],-1.472]]) {
    const fig=createFigure3({},{cinematic:true,groupedHands:true});
    figures.set(id,fig);
    tracks.set(id,compileTrack({start:{pos,yaw},segs:[{t0:0,clip:"idle_alert"}]},
      {dims:dimsFromFig(fig),duration:7,seed:2}));
  }
  const wrapper=new Object3D(), joint=new Object3D();
  wrapper.add(joint);
  const item={anchor:()=>({pos:[0,-.09,0]}),innerNode:()=>joint};
  const state={t:.25,mode:"hand",actor:"a",hand:"L"};
  const entry={wrapper,item,spec:{screen:{start}},states:[state]};
  const byName=new Map([["watch",entry]]);
  const layer=rehearsalPass([event],figures,{byName},{grouped:true});
  const a=figures.get("a");
  return t=>{
    for(const [id,fig] of figures) {
      const pose=evalTrack(tracks.get(id),t);
      applyTrackResult(fig,pose);
      fig.setHands(pose.hands);
      fig.root.updateMatrixWorld(true);
    }
    layer.pose(t);
    // Recreate the live attachment between the two rehearsal phases on every seek.
    wrapper.position.copy(a.handL.localToWorld(new Vector3(-.012,-.071,0)));
    a.handL.getWorldQuaternion(wrapper.quaternion);
    entry.active=event.kind==="pass" && t>=state.t && t<event.t?{state,blendK:1}:null;
    if(entry.active) a.setHandSide("L","grip");
    joint.position.y=t>=start && t<start+.09?-.003:0;
    wrapper.updateMatrixWorld(true);
    layer.finish(t);
    const shape=a.getHands().L, hand=a.handShape("L",shape);
    return {shape,hand,wrist:world(a.handL),q:a.handL.getWorldQuaternion(new Quaternion()),
      local:a.handL.matrixWorld.clone().invert().multiply(wrapper.matrixWorld),
      watch:wrapper.matrixWorld.clone(),dial:wrapper.quaternion.clone(),cap:joint.getObjectByName("contact:start")};
  };
}

function padGap({hand,cap},part) {
  const mesh=hand.getObjectByName(part), button=world(cap);
  let gap=Infinity;
  for(let i=0;i<mesh.geometry.attributes.position.count;i++)
    gap=Math.min(gap,mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld).distanceTo(button));
  return gap;
}

test("watch handoff eases from the incoming attachment and stays repeatable on backwards seeks",()=>{
  const at=fixture(pass), entry=at(pass.t0-1e-5), first=at(pass.t0);
  assert.equal(entry.shape,"press");
  assert.notEqual(at(.24).shape,"press");
  const carry=at(.26);
  assert.equal(carry.shape,"press");
  for(const t of [.75,pass.t0,pass.t0+.1,pass.t-.1,.26]) {
    const current=at(t);
    current.local.elements.forEach((v,i)=>assert.ok(Math.abs(v-carry.local.elements[i])<1e-6));
  }
  assert.ok(entry.dial.angleTo(first.dial)<.001);
  assert.ok(entry.wrist.distanceTo(first.wrist)<.001);
  let previous=first;
  for(let i=1;i<=69;i++) {
    const t=pass.t0+i/24, current=at(t);
    const step=previous.wrist.distanceTo(current.wrist);
    assert.ok(step<.12,`wrist step ${step} at ${t}`);
    if(t<pass.t) assert.ok(previous.dial.angleTo(current.dial)<.85,`dial turn at ${t}`);
    previous=current;
  }
  const contact=at(pass.t-.25);
  at(start);
  const replay=at(pass.t-.25);
  for(const key of ["wrist","q","watch"]) assert.deepEqual(replay[key],contact[key]);
});

test("the selected fingertip follows the depressed cap and clears it after release",()=>{
  for(const pressFinger of [undefined,"thumb"]) {
    const at=fixture({...pass,pressFinger}), digit=pressFinger??"index";
    assert.ok(padGap(at(start-.35),digit)>.01);
    for(const t of [start,start+.05]) assert.ok(padGap(at(t),digit)<.002,digit);
    assert.ok(padGap(at(start+.30),digit)>.01);
  }
});

test("listening curls the hand progressively and limits the lift and return speed",()=>{
  const at=fixture(ear), curl=t=>1-at(t).hand.children[0].morphTargetInfluences[0];
  assert.ok(curl(1)<curl(1.45) && curl(1.45)<curl(ear.t));
  assert.ok(curl(ear.t)>curl(5.9) && curl(5.9)>curl(6.23));
  let previous=at(ear.t0);
  for(let i=1;i<=127;i++) {
    const t=ear.t0+i/24, current=at(t);
    assert.ok(previous.wrist.distanceTo(current.wrist)<.09,`ear wrist step at ${t}`);
    previous=current;
  }
});
