import test from "node:test";
import assert from "node:assert/strict";
import { compileCrowds, CS_CHASE, CS_SHAMBLE, CS_IDLE, CS_BANG, CS_FALL, CS_DEAD } from "../../channel/h3/engine/crowd-sim.js";
import { crowdPose } from "../../channel/h3/engine/crowd.js";
import { bearingAt, zombieManner } from "../../channel/h3/engine/zombie-acting.js";

test("six temperaments keep the original foot cycle and leave special actions alone", () => {
  const bins = Array(6).fill(0);
  for (let i=0;i<100;i++) bins[zombieManner((i+0.5)/100)]++;
  assert.deepEqual(bins,[18,17,25,15,15,10]);
  for (const state of [CS_IDLE,CS_SHAMBLE,CS_CHASE,CS_BANG,CS_FALL,CS_DEAD]) {
    const ev={state,phase:0.43,fallAge:0.3,killAge:0.45};
    const motions=new Set();
    for (let manner=0;manner<6;manner++) {
      const member={seed:0.42,manner,living:false};
      const old=crowdPose(ev,member,1,false), film=crowdPose(ev,member,1,true);
      for (const k of ["hipL","hipR","kneeL","kneeR","pelvisY","pelvisRot"]) assert.deepEqual(film[k],old[k]);
      motions.add(JSON.stringify(film.headRot));
      if ([CS_BANG,CS_FALL,CS_DEAD].includes(state)) assert.deepEqual(film,old);
    }
    assert.equal(motions.size,[CS_IDLE,CS_SHAMBLE,CS_CHASE].includes(state)?6:1);
  }
});

test("the head acquires its target before the chase, including across the yaw seam", () => {
  const cue={start:2,end:3,yaw:-Math.PI+0.1};
  assert.equal(bearingAt(cue,1.9,0),null);
  assert.ok(Math.abs(bearingAt(cue,2.3,Math.PI-0.1).yaw-0.2)<1e-6);
  assert.equal(bearingAt(cue,3.5,0),null);
  const sceneSpec={duration:4,crowds:[{id:"street",target:[3,10],members:Array.from({length:12},(_,i)=>({pos:[i-6,0],yaw:0}))}]};
  const sim=compileCrowds({sceneSpec,world:{}});
  const read=(i,t)=>sim.evalMember(i,t);
  const first=read(0,0.2);
  assert.ok(first.attention.weight>0);
  assert.notEqual(first.state,CS_CHASE);
  const arrivals=sim.members.map((m,i)=>Array.from({length:40},(_,j)=>j/10).find(t=>read(i,t).state===CS_CHASE));
  assert.ok(new Set(arrivals.filter(Number.isFinite)).size>=3);
  assert.equal(read(0,3).attention,null);
  assert.deepEqual(read(0,0.2),first);
});
