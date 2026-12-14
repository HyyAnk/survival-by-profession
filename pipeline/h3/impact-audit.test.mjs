import test from "node:test";
import assert from "node:assert/strict";
import { auditContacts, readContact, sampleTimes } from "./impact-audit.mjs";
import { Group, PerspectiveCamera, Scene, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createStreaks } from "../../channel/h3/engine/impact-streak.js";
import { createImpactFx } from "../../channel/h3/engine/impact-fx.js";

function row(index, patch = {}) {
  const contact = { offset:.001, tip:0, burst:0, resolved:true, reacted:true, drift:.0012,
    coverage:.02, onCamera:true, signature:"left", ...patch };
  return { index, actor:"z", at:index+1, linked:true, mark:true,
    samples:[{offset:-.033,drift:null}, contact] };
}

test("empty and valid samples have no issues, hidden surfaces need no mark", () => {
  assert.deepEqual(auditContacts([]), {total:0,errors:0,issues:[],rows:[]});
  const clean = row(0);
  clean.samples.push({offset:.25,hidden:true,drift:null});
  assert.deepEqual(auditContacts([clean]).issues, []);
});

test("cropped contacts are skipped and holds are inverted at the first crossing", () => {
  const clock = t => 2 + Math.max(0,t-.5)*.5;
  assert.deepEqual(sampleTimes(1.9,3,clock), []);
  assert.deepEqual(sampleTimes(3.26,3,clock), []);
  const times = sampleTimes(2.5,3,clock);
  assert.equal(times.length,9);
  assert.ok(Math.abs(times[1]-1.502) < 1e-8);
  assert.equal(sampleTimes(3.25,3,clock).at(-1),3);
});

test("deliberate contact, timing and drift defects each fail the gate", () => {
  for (const [patch, code] of [
    [{resolved:false},"CONTACT_MISSING"], [{tip:.013},"CONTACT_GAP"],
    [{burst:.013},"CONTACT_GAP"], [{burst:null},"CONTACT_GAP"],
    [{reacted:false},"REACTION_TIME"], [{drift:.0041},"MARK_DRIFT"], [{drift:null},"MARK_DRIFT"],
  ]) {
    const result = auditContacts([row(1,patch)]);
    assert.equal(result.errors,1);
    assert.equal(result.issues[0].code,code);
  }
  assert.equal(auditContacts([{...row(1),samples:[]}]).issues[0].code,"CONTACT_MISSING");
});

test("motion, framing, coverage and three consecutive identical reactions request review", () => {
  const rows = [row(0), row(1), row(2), row(3,{coverage:.23,onCamera:false,jump:true,slide:true,inside:true})];
  const report = auditContacts(rows);
  assert.equal(report.errors,0);
  assert.deepEqual(report.issues.map(i=>i.code), [
    "REPEATED_REACTION","FX_COVERAGE","OFF_CAMERA","MOTION_JUMP","BODY_OVERLAP","FOOT_SLIDE",
  ]);
  assert.equal(report.issues[0].index,2);
  assert.deepEqual(auditContacts([row(0), row(1,{signature:"right"}),row(2)]).issues,[]);
});

test("simultaneous events cannot borrow the other event's streak or burst", () => {
  const camera = new PerspectiveCamera(40,16/9,.1,50);
  const scene = new Scene();
  const shotEvents = [0,.01].map(x=>({t:1, impactT:1, muzzle:new Vector3(), target:new Vector3(x,0,-3)}));
  createStreaks(scene,[])(1.001,shotEvents,null,camera);
  createImpactFx(scene,[])(1.001,shotEvents,camera);
  scene.updateMatrixWorld(true);
  const frame = {scene, camera, shotEvents, figures:new Map(), motionTracks:new Map(), t:1.001};
  const read = i => readContact(frame,i).sample;
  assert.equal(read(0).tip,0);
  assert.equal(read(1).burst,0);
  for (const obj of scene.children) if (obj.userData.contactIndex===0) obj.visible = false;
  assert.equal(read(0).tip,null);
  assert.equal(read(0).burst,null);
  assert.equal(read(1).tip,0);
});

test("only planted ankles are measured for sliding during a fall", () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const fig = {root:new Group(), head:new Group(), pelvis:new Group(), ankleL:new Group()};
  fig.root.add(fig.head,fig.pelvis,fig.ankleL);
  scene.add(fig.root);
  const frame = {scene, camera, figures:new Map([["z",fig]]), motionTracks:new Map([["z",{hits:[],segs:[]}]]),
    shotEvents:[{on:"z",impactT:1,target:new Vector3(0,0,-2)}]};
  function read(x,stepping,prior) {
    fig.ankleL.position.x = x;
    scene.updateMatrixWorld(true);
    frame.t = 1+x;
    return readContact(frame,0,null,prior,()=>({feet:{L:{w:1,stepping}}}));
  }
  const planted = read(0,false);
  assert.equal(read(.01,false,planted).sample.slide,true);
  assert.equal(read(.05,true,planted).sample.slide,false);
  assert.equal(read(.004,false,planted).sample.slide,false);
});
