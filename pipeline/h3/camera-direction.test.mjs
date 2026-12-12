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

import { directSequence } from "./compile/continuity.mjs";
test("6C reverse dialogue and a moving single stay on the same side across the cut", () => {
  for (const ids of [["a","b"],["a"]]) {
    const first = draft(ids.length === 2 ? "dialogue" : "travel", ids);
    const next = {...first, subjects: ids.slice().reverse(), t0:5,t1:10,frame:{from:180}};
    const p = (id,t) => [id==="a" ? (ids.length===1 ? t : -1) : 1, 0];
    const cams = directSequence([first,next],p,[]).map(s=>resolveKitCamera(s,s.t0,(id,t)=>{
      const [x,z]=p(id,t);
      return {x,z,hx:x,hz:z,hy:1.5};
    }));
    assert.ok(cams[0].pos[2]*cams[1].pos[2]>0);
  }
});
test("6C a new threat opens up the next frame", () => {
  const [a,b] = directSequence([draft("action",["a","b"]),
    {...draft("action",["a","c"]),t0:5,t1:10}], id=>[id==="a"?0:1,0],[]);
  assert.ok(b.frame.size>a.frame.size);
  assert.deepEqual(b.frame.axis,["a","c"]);
});

import { paceSequence } from "./compile/pacing.mjs";
test("6D holds a conversation across a reply, with an upper bound and no change to input", () => {
  const first = draft("dialogue",["a","b"]);
  const reply = {...first,subjects:["b","a"],t0:5,t1:7};
  const out = paceSequence([first,reply,{...reply,t0:7,t1:11}]);
  assert.deepEqual(out.map(s=>[s.t0,s.t1]),[[0,7],[7,11]]);
  assert.equal(first.t1,5);
});
test("6D keeps a brief new subject, a memory and a beat but holds continuous action", () => {
  const first = draft("action",["a","b"]);
  const next = {...first,t0:5,t1:5.7};
  for (const patch of [{subjects:["a","c"]},{look:"memory"},{beat:"discovery"}])
    assert.equal(paceSequence([first,{...next,...patch}]).length,2);
  assert.equal(paceSequence([first,next]).length,1);
  assert.deepEqual(paceSequence([]),[]);
});

import { planEmphasis, checkInserts } from "./compile/emphasis.mjs";
test("6E limits short named reactions by seconds and separates them with context", () => {
  const cue = {...draft("reaction",["a"]),beat:"recognition",t1:1.5};
  const cuts = [cue,{...cue,t0:1.5,t1:3},{...cue,t0:8,t1:9.5}];
  const selected = planEmphasis(cuts,20);
  assert.deepEqual(selected.map(s=>s.emphasis),["face",undefined,undefined]);
  const [face] = directSequence(selected,()=>[1,1],[]);
  assert.equal(face.frame.size,"close");
  assert.equal(face.lens,65);
  assert.equal(checkInserts(selected,20),1.5);
  for (const patch of [{beat:" "},{intent:"action"},{subjects:["a","b"]},{t1:4}])
    assert.equal(planEmphasis([{...cue,...patch}],80)[0].emphasis,undefined);
});
test("6E authored details need a reason, time budget and separation", () => {
  const s = {t0:0,t1:2,emphasis:"detail",beat:"hands in the opening"};
  assert.throws(()=>checkInserts([s],12),/budget/);
  assert.throws(()=>checkInserts([s,{...s,t0:2,t1:3}],81),/separated/);
  assert.throws(()=>checkInserts([{...s,beat:""}],81),/beat/);
  assert.equal(checkInserts([s],81),2);
});

import { measureShot, framingSummary } from "./framing.mjs";
const point = (x,ky,z) => ({x,y:0,ky,kx:ky*9/16,z});
const body = (id,x,ky,z) => ({id,head:point(x,ky,z),feet:point(x,ky,z),radius:.215});
const measure = (shot,at,ids=[]) => measureShot({shot,ids,project:(_,p)=>p,
  sample:t=>({cam:{},bodies:at(t),blocked:p=>p.x<-.8})});
test("6F catches a close-up between cuts, including manual 35mm shots", () => {
  const s = {t0:0,t1:4,lens:35};
  const f = measure(s,t=>[body("a",0,t<1||t>=3 ? .5 : 2,1)]);
  assert.equal(f.seconds.close,2);
  assert.equal(f.seconds.wide,2);
  const warnings = [];
  const r = framingSummary([{shot:0,framing:f},{shot:1,framing:f}],[s,{...s,t0:4,t1:8}],warnings);
  assert.equal(r.closeShare,.5);
  assert.ok(warnings.some(w=>w.includes("consecutive")));
});
test("6F distinguishes hidden faces, empty views, and an intentional insert", () => {
  const s = {t0:0,t1:2};
  const f = measure(s,()=>[body("near",0,1.5,1),body("far",0,.5,3),body("wall",-.9,1,2)],["far","wall"]);
  assert.deepEqual(f.visibility,{far:0,wall:0});
  assert.equal(measure(s,()=>[]).seconds.unclassified,2);
  assert.equal(measure({...s,emphasis:"detail"},()=>[]).seconds.detail,2);
});

test("a group seen end-on is reframed so the foreground performer does not hide the other", () => {
  const shot = {...draft("action",["a","b"]),frame:{from:0}};
  const [chosen] = directSequence([shot],id=>[0,id==="a" ? 0 : 2],[]);
  assert.ok(Math.abs(chosen.frame.from)>=35);
});
