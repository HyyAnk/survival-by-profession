import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { POSTURE_TRANSITIONS as paths } from "../../../channel/h3/engine/clips/posture-transitions.js";
import { getClip, sampleClip } from "../../../channel/h3/engine/motion.js";

test("every path has a reverse and matching endpoint rotations",()=>{
  for (const path of paths) {
    const {from,then,name}=path;
    assert.ok(paths.some(p=>p.from===then && p.then===from));
    for(const [u,key] of [[0,from],[1,then]]) {
      const a=sampleClip(getClip(name),u), b=sampleClip(getClip(key),0);
      for (const joint of ["pelvisRot","hipR","hipL","lowSpineRot"]) {
        if (key!=="idle_alert") assert.ok(a.q[joint].angleTo(b.q[joint])<.001,name+" "+joint);
      }
    }
  }
});
test("60 Hz transitions have continuous head, hands, pelvis and feet",()=>{
  for (const {name,dur} of paths) {
    const play=fixture(name,undefined,{duration:dur});
    let prev=play(0).j;
    for(let f=1;f<=Math.ceil(dur*60);f++) {
      const j=play(Math.min(f/60,dur)).j;
      for (const k of ["pelvisP","headP","haLP","haRP","anLP","anRP"])
        assert.ok(j[k].distanceTo(prev[k])<(k==="pelvisP"?.025:.055),name+" "+f+" "+k);
      prev=j;
    }
    assert.deepEqual(play(.25).pose,fixture(name,undefined,{duration:dur})(.25).pose);
  }
});
test("bed entry and exit meet at the same place and respect mattress height",()=>{
  const bed={kind:"bed",at:[0,.52,0],depth:2.2};
  const down=fixture("bed_recline",bed),up=fixture("bed_rise",bed);
  assert.ok(down(0).j.pelvisP.z>.9);
  assert.ok(down(3).j.pelvisP.distanceTo(up(0).j.pelvisP)<.001);
  assert.ok(up(3.27).j.pelvisP.distanceTo(down(0).j.pelvisP)<.001);
});
