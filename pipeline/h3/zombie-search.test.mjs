import test from "node:test";
import assert from "node:assert/strict";
import "../../channel/h3/engine/clips/index.js";
import { compileCrowds, CS_IDLE } from "../../channel/h3/engine/crowd-sim.js";
import { crowdPose } from "../../channel/h3/engine/crowd.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { footAudit, shoeProbe } from "./foot-audit.mjs";

const glass = { at:.5, name:"glass", source:[3,0] };
const opposite = { ...glass, at:4.6, source:[-3,0] };
const wall = { type:"wall_box", pos:[2,1,0], size:[.15,2,10] };

function named(sfx, motion={}, world={}) {
  const dead = { motion:{ start:{pos:[0,0],yaw:0}, segs:[{t0:0,clip:"z_idle"}], ...motion } };
  const scene = { duration:14, sfx, actors:{dead} };
  return compileSceneTracks(scene,[["dead",{zombie:true}]],()=>dimsForRig("d"),null,world).get("dead");
}
function group(sfx, spec={}, world={}, actorPosFn=null) {
  const crowds = [{ id:"bay", members:[{pos:[0,0],yaw:0}], ...spec }];
  const sim = compileCrowds({ sceneSpec:{duration:14,sfx,crowds}, world, actorPosFn });
  return t => {
    const ev = sim.evalMember(0,t);
    return {...ev,pose:crowdPose(ev,sim.members[0],t,true)};
  };
}

test("a foreground listener checks both sides, keeps both feet planted and settles", async () => {
  const tr = named([glass]), off = named([glass],{search:false});
  const audit = footAudit(tr,await shoeProbe());
  const look = evalTrack(tr,4);
  assert.equal(look.expr,"dead_alert");
  assert.ok(look.pose.q.headRot.y * evalTrack(tr,5.2).pose.q.headRot.y < -.07);
  for (let i=204; i<=420; i++) {
    const t=i/60, v=evalTrack(tr,t);
    assert.ok(Math.abs(v.root.x-2.52)<.001 && Math.abs(v.root.z)<.001);
    assert.ok(!v.feet.L.stepping && !v.feet.R.stepping);
    audit.sample(t,v,worldJoints(tr,v));
  }
  assert.deepEqual(audit.result.flags,[],JSON.stringify(audit.result.peaks));
  for (const t of [.2,1,2,8]) assert.deepEqual(evalTrack(tr,t),evalTrack(off,t));
  assert.deepEqual(evalTrack(tr,4),look);
});

test("Film extras sweep with the chest following, then release the sound and resume the route",()=>{
  const read = group([glass]), before = read(4.5), after = read(6.1);
  assert.equal(before.state,CS_IDLE);
  assert.ok(before.pose.headRot[1]*after.pose.headRot[1]<-.25);
  assert.ok(before.pose.upChestRot[1]*after.pose.upChestRot[1]<0);
  assert.ok(Math.abs(before.x-after.x)<.01);
  assert.equal(read(8).attention,null);
  assert.deepEqual(read(4.5),before);
  const route = {target:[0,30],pace:"z_wander"};
  const resume = group([glass],route), off = group([glass],{...route,search:false});
  assert.ok(resume(12).z>resume(5).z+1);
  assert.ok(Math.abs(off(12).z-off(5).z)<.1);
  assert.equal(off(5).attention,null);
});

test("a second noise interrupts the sweep without a snap or a stale search at the first point",()=>{
  const tr = named([glass,opposite]), read = group([glass,opposite]);
  const first = evalTrack(tr,4.35), initial = read(4.35);
  assert.equal(first.expr,"dead_alert");
  assert.ok(initial.attention.weight>.8);
  for (let i=270;i<292;i++) {
    const a=i/60,b=(i+1)/60;
    assert.ok(evalTrack(tr,a).pose.q.headRot.angleTo(evalTrack(tr,b).pose.q.headRot)<.22);
    assert.ok(Math.abs(read(a).pose.headRot[1]-read(b).pose.headRot[1])<.25);
  }
  assert.ok(evalTrack(tr,9.5).root.x < -2 && read(9.5).x < -2);
  assert.equal(evalTrack(tr,10).expr,"dead_alert");
  assert.ok(read(10.5).attention.weight>.5);
  assert.deepEqual(evalTrack(tr,4.35),first);
  assert.deepEqual(read(4.35),initial);
});

test("a repeated source cannot loop a search but becomes audible again after expiry",()=>{
  const repeats = [glass,{...glass,at:4.2},{...glass,at:5.4},{...glass,at:8.5}];
  const tr = named(repeats), read = group(repeats);
  assert.equal(read(8).attention,null);
  assert.notEqual(evalTrack(tr,8).expr,"dead_alert");
  assert.equal(evalTrack(tr,9.7).expr,"dead_alert");
  assert.ok(read(9.7).attention.weight>.8);
  assert.deepEqual(evalTrack(tr,8).root,evalTrack(tr,9.7).root);
});

test("listeners search on the accessible side of a wall and abandon the blocked sound",()=>{
  const world={prefabs:[wall]}, read=group([glass],{},world), tr=named([glass],{},world);
  assert.ok(read(5).attention.weight>.5);
  assert.equal(evalTrack(tr,4).expr,"dead_alert");
  assert.equal(read(10).attention,null);
  assert.notEqual(evalTrack(tr,10).expr,"dead_alert");
  for(let t=0;t<12;t+=.1) assert.ok(read(t).x<2 && evalTrack(tr,t).root.x<2);
});

test("a newly visible living target ends a search, while silent scenes keep their idle poses",()=>{
  const read=group([glass],{target:{actor:"lee"}},{},(_,t)=>t<4.8 ? null : {x:2.6,z:6});
  assert.ok(read(4.5).attention.weight>.5);
  assert.ok(read(8).z>2);
  assert.equal(read(8).attention,null);
  const none=group([]), muted=group([glass],{hearing:false});
  const idle=named([]), optOut=named([glass],{hearing:false});
  for(const t of [1,4,6,9]) {
    assert.deepEqual(none(t),muted(t));
    assert.deepEqual(evalTrack(idle,t),evalTrack(optOut,t));
  }
});
