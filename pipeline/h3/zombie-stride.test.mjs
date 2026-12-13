import test from "node:test";
import assert from "node:assert/strict";
import { evalCrowdPose } from "../../channel/h3/engine/crowd.js";
import { CS_CHASE, CS_SHAMBLE } from "../../channel/h3/engine/crowd-sim.js";
import { createStrideSampler } from "../../channel/h3/engine/crowd-stride.js";
import { plantCrowdFeet } from "../../channel/h3/engine/zombie-footing.js";

test("shared support follows exact soles within 2 mm and leaves individual gestures unchanged", () => {
  const sample = createStrideSampler(evalCrowdPose);
  for (const state of [CS_CHASE, CS_SHAMBLE]) for (let i=520; i>=-10; i--) {
    const ev = {state, phase:i/513, attention:{weight:.5,yaw:.15}};
    const pose = () => evalCrowdPose(ev, {seed:.81, sidePref:-1}, .275, true);
    const exact = plantCrowdFeet(pose()), sampled = sample(pose(),ev);
    assert.ok(Math.abs(exact.pelvisY-sampled.pelvisY)<.002);
    assert.deepEqual(exact.headRot,sampled.headRot);
    assert.deepEqual(exact.shL,sampled.shL);
    for (const k of ["ankleL","ankleR","ankleRollL","ankleRollR"]) assert.ok(Math.abs(exact[k]-sampled[k])<.01,k);
  }
});
