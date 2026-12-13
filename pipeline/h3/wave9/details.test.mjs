import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { REST_DETAILS } from "../../../channel/h3/engine/clips/rest-details.js";

test("gestures preserve seat and shoe positions when sampled in any order",()=>{
  for(const {name} of REST_DETAILS) {
    const play=fixture("sit_upright",undefined,{add:[{t0:0,t1:4,clip:name}]});
    const first=play(0), during=play(1.12);
    for(const k of ["pelvisP","anLP","anRP"]) assert.ok(first.j[k].distanceTo(during.j[k])<1e-5,name);
    play(3.71);
    assert.deepEqual(play(1.12).pose,during.pose);
  }
});
test("sleep, fatigue, pain and alertness compose with supported tracks",()=>{
  const at=mood=>fixture(null,null,{segs:[{t0:0,clip:"desk_palms",mood}]})(1.4);
  for(const [mood,expr] of Object.entries({sleep:"blink",relaxed:"calm",tired:"sad",alert:"focused",cold:"grim",pain:"grim",unconscious:"blink"})) {
    const {j,D,expr:actual}=at(mood);
    assert.equal(actual,expr);
    assert.ok(Math.abs(j.haLP.y-.76-D.scale*D.handR)<.001);
  }
  assert.equal(at("unconscious").hands,"limp");
  assert.throws(()=>at("invalid"),/mood/);
});
