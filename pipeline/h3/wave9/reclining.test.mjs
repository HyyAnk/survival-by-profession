import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { RECLINING } from "../../../channel/h3/engine/clips/reclining.js";
import { supportGaps } from "../../../channel/h3/engine/motion-support.js";
import { Vector3 } from "../../../channel/h3/vendor/three.module.js";

test("24 rests, floor and mattress, maintain heading and load",()=>{
  for(const {name,dur} of RECLINING) for(const height of [0,.62]) {
    const play=fixture(name,{kind:height?"bed":"ground",height},{duration:dur});
    for(let i=0;i<=16;i++) {
      const {D,j,pose}=play(dur*i/16);
      const gaps=Object.fromEntries(supportGaps(pose,D).map(([id,v])=>[id,v*D.scale-height]));
      assert.ok(Math.min(...Object.values(gaps))>=-.0001 && gaps.pelvis<.008,name);
      assert.ok(j.headP.z<-.35,name);
      if(["lie_prone_elbows","lie_prone_look"].includes(name))
        assert.ok(Math.max(gaps.elbowL,gaps.elbowR)<.004,name+" "+gaps.elbowL);
      if(name==="lie_shade") assert.ok(j.haRP.y>j.headP.y+D.headR*D.scale);
    }
  }
});
test("front, back, left and right are different orientations",()=>{
  for(const [name,axis,sign] of [["prone","y",-1],["supine","y",1],["left","x",1],["right","x",-1]]) {
    const {j}=fixture("lie_"+name)(0);
    assert.ok(new Vector3(0,0,1).applyQuaternion(j._F.pelvisQ)[axis]*sign>.99);
  }
});
