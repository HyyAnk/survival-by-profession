import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera } from "../../../channel/h3/vendor/three.module.js";
import { flightPose, flightSamples, duration } from "../../../channel/h3/engine/city-flight.js";

test("camera can seek both ways, has bounded speed and exact endpoints", () => {
  const camera = new PerspectiveCamera();
  const samples = flightSamples(camera, {colliders:[],surfaceAt:()=>0}, 60);
  assert.equal(samples.length, duration * 60 + 1);
  assert.equal(samples[0].position.y,490);
  for (let i=1;i<samples.length;i++) {
    assert.ok(samples[i].position.distanceTo(samples[i-1].position)<6);
    assert.ok(samples[i].quaternion.angleTo(samples[i-1].quaternion) < 0.06);
  }
  flightPose(camera,9);
  flightPose(camera,3);
  assert.ok(camera.position.equals(samples[180].position));
});
test("blocked shots and invalid capture rates fail before playback", () => {
  const camera = new PerspectiveCamera();
  const city = {colliders:[{center:[1050,15],half:[4,4],rot:0,y0:0,h:510,id:"A"}],surfaceAt:()=>0};
  assert.throws(()=>flightSamples(camera,city),/vướng/);
  assert.throws(()=>flightSamples(camera,city,NaN),RangeError);
  assert.throws(()=>flightSamples(camera,{...city,colliders:[],surfaceAt:()=>500}),/mặt đất/);
});
