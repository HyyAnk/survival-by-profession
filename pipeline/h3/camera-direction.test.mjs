import test from "node:test";
import assert from "node:assert/strict";
import { composeShot } from "./compile/composition.mjs";

const draft = (intent, subjects) => ({intent, subjects, frame:{on:subjects, from:22}, t0:0, t1:5});
const at = (id,t) => [id === "a" ? 0 : 6*Math.sin(t*Math.PI/5),0];

test("6A keeps both performers and reserves room for the middle of a crossing", () => {
  const s = composeShot(draft("action", ["a","b","a"]),at);
  assert.deepEqual(s.frame.on, ["a","b"]);
  assert.ok(s.frame.size >= 7.5*9/16 && s.follow === "pan");
  assert.ok(composeShot(draft("action", ["a"]),at).frame.size > 2.3);
});
test("6A holds the listener in a two-shot and respects vehicle and locked cameras", () => {
  const s = composeShot(draft("dialogue", ["a","b"]), () => [1,0]);
  assert.deepEqual(s.frame.two,["a","b"]);
  assert.equal(s.follow,"still");
  for (const manual of [{pos0:[0,0,0]}, {frame:{vehicle:"car"}}])
    assert.equal(composeShot(manual, at), manual);
});

import { fitOptics, lensFor } from "./compile/optics.mjs";
import { resolveKitCamera } from "../../channel/h3/engine/camera-kit.js";
test("6B room depth sets lens, explicit optics win, and the same subject still fits", () => {
  const p = () => [0,0];
  const shot = composeShot(draft("action", ["a"]),p);
  const fit = depth => fitOptics(shot,p,[{x0:-20,x1:20,z0:-20,z1:depth}]);
  assert.equal(fit(20).lens,35);
  assert.equal(fit(3).lens,24);
  assert.equal(fit(3).frame.size,fit(20).frame.size);
  assert.equal(lensFor("dialogue",2,5),50);
  assert.equal(fitOptics({...shot,lens:40},p,[]).lens,40);
  assert.equal(fitOptics({...shot,fov:44},p,[]).lens,undefined);
});
test("6B reserves enough distance for a subject walking toward a fixed tripod", () => {
  const p = (_,t) => [0,t];
  const shot = fitOptics(composeShot({...draft("travel",["a"]),frame:{from:0}},p),p,[]);
  const cam = resolveKitCamera(shot,5,(_,t)=>({x:0,z:t,hx:0,hy:1.5,hz:t}));
  assert.ok((cam.pos[2]-5)*2*Math.tan(cam.fov*Math.PI/360)>2.09);
});
