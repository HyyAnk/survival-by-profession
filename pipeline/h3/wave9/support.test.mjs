import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { supportGaps } from "../../../channel/h3/engine/motion-support.js";

test("rejects invalid supports before playback",()=>{
  for(const s of [{kind:"crate"},{kind:"seat",height:NaN},{kind:"seat",at:[1,2]},
    {kind:"seat",height:.3,footrest:.35},{kind:"bed",sink:-1}])
    assert.throws(()=>fixture("sit_chair",s),/support/);
});
test("world anchor follows yaw and scales the pelvis, not the furniture",()=>{
  for (const height of [.9,1,1.1]) {
    const at = [.34,.43,-.17], play = fixture("sit_chair",{kind:"seat",at},{height,yaw:1.1});
    const {j,D,pose} = play(.4);
    assert.ok(j.pelvisP.distanceTo({x:at[0],y:at[1]+D.pelvisR*D.scale,z:at[2]})<1e-6);
    for (const k of ["anLP","anRP"]) assert.ok(Math.abs(j[k].y-D.ankleH*D.scale)<.004);
    play(2.1);
    assert.deepEqual(play(.4).pose,pose);
  }
});
test("bed clearance includes hands, head and shoe edges",()=>{
  const {D,pose}=fixture("lie_back",{kind:"bed",height:.51})(1);
  assert.ok(Math.abs(Math.min(...supportGaps(pose,D).map(([,v])=>v))*D.scale-.51)<1e-6);
});
