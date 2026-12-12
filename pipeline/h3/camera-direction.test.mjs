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
