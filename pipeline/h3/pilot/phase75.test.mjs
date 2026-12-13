import test from "node:test";
import assert from "node:assert/strict";
import {Vector3 as V} from "../../../channel/h3/vendor/three.module.js";
import {bodyPush} from "../../../channel/h3/engine/contact-frame.js";

test("a leaning torso never switches sides of the leaf, even on a reverse seek",()=>{
  const box={leaf:true,center:[0,1,0],half:[.52,1,.045],co:0,si:1};
  for(const side of [1,-1]) for(const x of [.002,-.003,.001,-.003]) {
    const p=new V(x,1,0);
    p.add(bodyPush(p,.2,box,new V(side*.15,0,0)));
    assert.ok(Math.abs(p.x-side*.245)<1e-8);
  }
  assert.equal(bodyPush(new V(0,1,1),.2,box,new V(.1,0,0)),null);
});

import "../../../channel/h3/engine/clips/index.js";
import {compileSceneTracks,evalTrack,worldJoints} from "../../../channel/h3/engine/motion-track.js";
import {dimsForRig} from "../../../channel/h3/engine/motion-ik.js";

test("an offstage body cannot displace a visible actor or pull a hand across a cut",()=>{
  const actor=z=>({motion:{solidContacts:true,start:{pos:[0,z],yaw:0},segs:[{t0:0,clip:"idle_alert"}]}});
  const compile=actors=>compileSceneTracks({duration:3,actors},Object.keys(actors).map(id=>[id,{}]),()=>dimsForRig("d"));
  const alone=compile({a:actor(0)}), pair=compile({a:actor(0),b:{...actor(.2),showAt:1,hideAt:2}});
  function joints(tracks,t) {const a=tracks.get("a");return worldJoints(a,evalTrack(a,t));}
  for(const t of [0,1,2,1.99,.99,2.99,1]) {
    const actual=joints(pair,t), ref=joints(alone,t);
    if(t>=1 && t<2) assert.ok(actual.headP.distanceTo(ref.headP)>.01);
    else for(const key of ["headP","pelvisP","haLP","haRP"]) assert.deepEqual(actual[key],ref[key]);
  }
});

import {arrivalQuota,resumeSearch} from "../compile/crowd-intent.mjs";
test("a running total reserves the original crowd, an explicit new wave adds arrivals",()=>{
  const total={summary:true,n:12};
  assert.equal(arrivalQuota(12,total,4,"Twelve make it to the gap"),8);
  assert.equal(arrivalQuota(12,total,4,"Twelve more come through"),12);
  assert.equal(arrivalQuota(12,null,4,"Twelve come through"),12);
  assert.equal(arrivalQuota(12,total,15,"Twelve make it"),0);
});
test("lost partner triggers search, then a reachable replacement, never a path through the wall",()=>{
  const lunge={t0:2,clip:"z_grapple"}, motion={segs:[lunge]};
  resumeSearch({motion,charge:{lunge,arrive:2,to:[0,0],target:"a"},until:6,people:["a","b"],
    position:(id,t)=>id==="a"?[-1,0]:t<3?null:[2,0], clear:(_,to)=>to[0]>0});
  assert.deepEqual(motion.segs.map(s=>s.clip),["z_grapple","z_idle","z_chase","z_chase","z_grapple"]);
  for(const seg of motion.segs.filter(s=>s.to)) assert.ok(seg.to[0]>0 && seg.to[0]<2);
});

import {compileCrowds} from "../../../channel/h3/engine/crowd-sim.js";
test("handoff preserves direction and speed in either seek order",()=>{
  const crowd={id:"extras",count:1,spawn:{box:[-.2,-.2,.2,.2]},target:[0,0],handoffs:[{at:2,actor:"z"}]};
  const sim=compileCrowds({world:{prefabs:[]},sceneSpec:{duration:3,crowds:[crowd],actors:{}},
    actorPosFn:(_,t)=>({x:t-2,z:0,yaw:Math.PI/2})});
  const now=sim.evalMember(0,2), prev=sim.evalMember(0,1.999);
  assert.equal(now.visible,false);
  assert.equal(prev.visible,true);
  assert.ok(Math.abs(prev.yaw-Math.PI/2)<.001);
  assert.ok(Math.abs((now.x-prev.x)*1000-1)<.015);
  assert.deepEqual(sim.evalMember(0,2),now);
});

import {doorLane} from "../compile/crowd-intent.mjs";
test("a group queues behind a rotated doorway without spilling through the wall",()=>{
  const door={pos:[-7,0,0],rotY:Math.PI/2,width:2.4};
  const points=Array.from({length:12},(_,i)=>doorLane(door,[-9,0],i,12));
  assert.equal(new Set(points.map(String)).size,12);
  assert.ok(points.every(([x,z])=>x < -7 && Math.abs(z)<.9));
});

import {storySet,anchorCut,retryAnchor} from "../compile/story-anchor.mjs";
import {resolveCut} from "../../../channel/h3/engine/cutaway.js";
test("a cutaway cannot discard a story door or its supporting wall",()=>{
  const world={prefabs:[{id:"wall",type:"wall_box",pos:[0,1.6,0],size:[.2,3.2,4],openings:[{x:0,y:0,w:2.4,h:2.5}]},
    {id:"door",type:"gym_double_doors",pos:[0,0,0],rotY:Math.PI/2}]};
  const shot={cut:anchorCut({hide:["wall"]},storySet(world,["door"])),frame:{on:"a",from:0}};
  assert.deepEqual(shot.cut.keep,["door","wall"]);
  assert.ok(retryAnchor(shot,"wall",0));
  assert.equal(shot.frame.from,55);
  shot.cut.hide=["wall","door"];
  assert.equal(resolveCut(world,shot,[[2,1,0]]).hidden.size,0);
  assert.throws(()=>storySet(world,["missing"]),/Unknown story/);
});

import {resolveKitCamera} from "../../../channel/h3/engine/camera-kit.js";
test("anchored pan rejects a single-frame jump and limits travel regardless of seek order",()=>{
  const shot={t0:0,t1:2,frame:{on:"a",from:0,size:3},follow:"pan",cut:{anchors:["door"]}};
  const at=(t,speed)=>resolveKitCamera(shot,t,(_,s)=>{
    const x=s*speed+(Math.abs(s-1)<.02?1:0);
    return {x,z:0,hx:x,hy:1.6,hz:0};
  });
  assert.deepEqual(at(1,.01),at(0,.01));
  const cams=Array.from({length:61},(_,i)=>at(i/30,3));
  assert.deepEqual(cams[24],at(.8,3));
  for(let i=1;i<cams.length;i++){
    assert.deepEqual(cams[i].pos,cams[0].pos);
    assert.equal(cams[i].fov,cams[0].fov);
    assert.ok(Math.abs(cams[i].look[0]-cams[i-1].look[0])<.05);
  }
});

import {carryRooms} from "../part/rooms.mjs";
test("room history sorts the two carriers by time even when the recipient is listed first",()=>{
  const chain={id:"chain",at:{world:[0,0,0,0]}};
  const a={motion:{items:[{t:1,act:"take",item:"chain"}]}};
  const b={motion:{items:[{t:2,act:"take",item:"chain"},{t:3,act:"put",item:"chain",to:{world:[1,1,1,0]}}]}};
  for (const actors of [{a,b},{b,a}]) {
    const [end]=carryRooms([{id:"gym",world:{},scene:{actors,items:[chain],duration:4}}]);
    assert.deepEqual(end.props.chain.at.world,[1,1,1,0]);
  }
});

import {frameThreshold} from "../compile/story-anchor.mjs";
test("mixed doorway framing keeps the visible group and the threshold, even when extras are behind the wall",()=>{
  const draft={frame:{on:["inside","outside"]},subjects:["inside","outside"],t0:1,t1:3,cut:{anchors:["door"]}};
  const shot=frameThreshold(draft,{pos:[-7,0,0],rotY:Math.PI/2},id=>id==="inside"?[-8,0]:[-5,0]);
  assert.deepEqual(shot.subjects,["outside"]);
  assert.ok(shot.pos0[0]>-5 && shot.look0[0]<-5);
  assert.deepEqual(shot.cut,draft.cut);
  assert.deepEqual(draft.subjects,["inside","outside"]);
});

import {isDoorImpact} from "../compile/attention.mjs";
test("sustained pressure never adds a second impact at the chain handoff",()=>{
  assert.ok(isDoorImpact("The double doors bow outward."));
  assert.ok(isDoorImpact("They push on the doors again."));
  assert.ok(!isDoorImpact("They push on the doors all night."));
  assert.ok(!isDoorImpact("They push on the doors for two hours."));
});

import {changedPixels} from "../part/frame-review.mjs";
test("a one-frame reversal is flagged separately from a persistent change",()=>{
  const a=Uint8Array.from([64,64,64]), b=Uint8Array.from([95,94,67]);
  assert.equal(changedPixels(a,b,a),2);
  assert.equal(changedPixels(a,b,b),0);
});
