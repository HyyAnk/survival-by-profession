import test from "node:test";
import assert from "node:assert/strict";
import { compileCrowds, CS_DEAD } from "../../channel/h3/engine/crowd-sim.js";
import { createCrowdMarks, linkCrowdEvents } from "../../channel/h3/engine/crowd-marks.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { Matrix4, Scene, Vector3 } from "../../channel/h3/vendor/three.module.js";

const stage = (crowd, world = {}) => compileCrowds({world,sceneSpec:{duration:3,crowds:[{
  id:"c", members:[0,.65,1.3,1.95].map(x => ({pos:[x,0]})), speed:0,
  kills:[{t:.31,at:[0,0],r:.34,zone:"head",shotT:.27,actor:"a"}], ...crowd
}]}});

test("a local fall ripples one more row, leaves distant members alone and rewinds", () => {
  const s = stage({});
  assert.equal(s.evalMember(0,.30).alive, true);
  assert.equal(s.evalMember(0,.31).state, CS_DEAD);
  const before = s.evalMember(1,.65);
  assert.equal(before.reaction.kind, "stumble");
  assert.equal(s.evalMember(2,.85).reaction.kind, "sway");
  assert.equal(s.evalMember(3,.85).reaction, null);
  assert.equal(s.evalMember(1,2.9).reaction, null);
  assert.deepEqual(s.evalMember(1,.65), before);
  assert.equal(stage({living:true}).impacts.length,0);
});

test("a walking neighbour steps around a prone body", () => {
  const sim = stage({target:[0,4],speed:.85,members:[0,-1.75].map(z=>({pos:[0,z]})),
    kills:[{t:.05,at:[0,0],r:.38,zone:"torso"}]});
  assert.equal(sim.evalMember(1,2).reaction.kind,"step");
  assert.ok(Math.abs(sim.evalMember(1,2.6).x) > .05);
});

test("mark identity survives pooled driver swaps, distance culling and rewind", () => {
  const sim = stage({}), scene = new Scene();
  const ev = {t:.27,actor:"a",crowdId:"c",target:new Vector3()};
  linkCrowdEvents(sim,[ev]);
  const marks = createCrowdMarks(scene,sim,dimsForRig("d"));
  const id = new Matrix4(), head = new Matrix4().makeTranslation(4,1,0);
  const draw = (t,size) => {
    marks.begin(t);
    marks.far(1,id,id,id,size);
    marks.far(0,head,id,id,size);
    marks.end();
    return marks.mesh.count;
  };
  assert.equal(draw(.32,120),1);
  assert.equal(ev.crowdPoint.x,4);
  assert.equal(draw(.35,30),0);
  assert.equal(draw(.2,120),0);
  assert.equal(draw(.32,120),1);
  assert.equal(scene.children.length,1);
  assert.ok(marks.mesh.isInstancedMesh);
});
