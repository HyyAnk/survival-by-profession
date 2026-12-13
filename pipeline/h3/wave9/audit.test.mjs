import test from "node:test";
import assert from "node:assert/strict";
import { groups } from "./stages.mjs";
import { demo } from "./demos.mjs";
import { fixture } from "./fixture.mjs";
import { bodySpheres,dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { compileTrack,evalTrack,worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { footAudit,shoeProbe } from "../foot-audit.mjs";

const probe=await shoeProbe();
function inspectHands(name,j,D,prev) {
  const f=j._F;
  for (const side of ["L","R"]) {
    const hand=f["ha"+side+"P"];
    for (const [id,p,r] of bodySpheres(f,D)) {
      if (!["head","chest","pelvis"].includes(id)) continue;
      assert.ok(hand.distanceTo(p)>=r+D.handR-.004,name+" hand "+side+" inside "+id);
    }
    const joint="sh"+side+"Q";
    if(prev) assert.ok(prev[joint].angleTo(f[joint])<.36,name+" shoulder jump");
  }
}
test("60 Hz, all Wave 9 clips preserve self clearance and play in order or by seek",()=>{
  for (const [, ,clips] of groups) for (const {name,dur,kind} of clips) {
    const play=kind==="additive"?fixture("sit_upright",undefined,{duration:dur,add:[{t0:0,t1:dur,clip:name}]}):
      fixture(name,undefined,{duration:dur});
    const first=play(.2);
    let prev;
    for (let i=0;i<=Math.ceil(dur*60);i++) {
      const {j,D}=play(Math.min(dur,i/60));
      inspectHands(name,j,D,prev);
      prev=j._F;
    }
    assert.deepEqual(play(.2).pose,first.pose);
  }
});
test("60 Hz, actual shoe mesh on each demo including fades and turns",()=>{
  for (const [id] of groups) {
    const {scene,world}=demo(id);
    for(const [actor,{motion}] of Object.entries(scene.actors)) {
      const dims=dimsForRig("d");
      const track=compileTrack(motion,{dims,duration:scene.duration,world});
      const audit=footAudit(track,probe);
      let prev;
      for(let frame=0;frame<=scene.duration*60;frame++) {
        const t=frame/60,res=evalTrack(track,t),j=worldJoints(track,res);
        audit.sample(t,res,j);
        inspectHands(id+" "+actor,j,dims,prev);
        prev=j._F;
      }
      assert.deepEqual(audit.result.flags,[],id+" "+actor);
    }
  }
});
