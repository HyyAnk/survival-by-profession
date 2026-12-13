import test from "node:test";
import assert from "node:assert/strict";
import { SEATING } from "../../../channel/h3/engine/clips/seating.js";
import { getClip, sampleClip } from "../../../channel/h3/engine/motion.js";
import { supportGaps } from "../../../channel/h3/engine/motion-support.js";
import { fixture } from "./fixture.mjs";

test("seating catalog loops and mounts chairs of different heights",()=>{
  for(const c of SEATING) {
    const clip = getClip(c.name);
    assert.deepEqual(sampleClip(clip,0),sampleClip(clip,1));
    for(const height of [.25,.35,.42,.5,.65,.8]) {
      const {j,D,pose,feet}=fixture(c.name,{kind:"seat",height},{height:height===.25?1.13:.98})(.7);
      assert.ok(Math.abs(j.pelvisP.y-height+(c.seat.sink??0)-D.pelvisR*D.scale)<1e-5,c.name);
      for (const [id,g] of supportGaps(pose,D).slice(-2)) {
        assert.ok(g>=-.003,c.name+" "+id+" "+g);
        if(feet[id.at(-1)].planted) assert.ok(g<.005,c.name+" floats "+g);
      }
    }
  }
});
test("footrest, armrest, back, front edge and free feet",()=>{
  const chair={kind:"seat",height:.76,footrest:.35};
  const {j,D}=fixture("sit_armrest",{...chair,armrest:.21})(1);
  assert.ok(Math.abs(j.haLP.y-.97-D.handR*D.scale)<.001);
  assert.ok(Math.abs(j.anLP.y-.35-D.ankleH*D.scale)<.002);
  assert.equal(fixture("sit_high_stool")(1).feet.R.planted,false);
  assert.equal(fixture("sit_cross_legs")(1).feet.R.planted,false);
  const back=fixture("sit_lean_back",{...chair,back:.22,at:[0,.76,0]})(0);
  assert.ok(Math.abs(back.j.neckP.z+.22-D.chestR*D.scale)<.001);
  assert.ok(fixture("sit_edge",{...chair,depth:.5,at:[0,.76,0]})(0).j.pelvisP.z>.13);
});
