import test from "node:test";
import assert from "node:assert/strict";
import "../../channel/h3/engine/clips/index.js";
import { compileCrowds, CS_IDLE } from "../../channel/h3/engine/crowd-sim.js";
import { compileSceneTracks, rootAt, evalTrack } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { soundCues } from "./compile/sound-cues.mjs";

const clang = { name:"metal-clang", at:.55, source:[5,0] };
const left = { name:"glass-break", at:3.5, source:[-2,1,3] };
const wall = {type:"wall_box",id:"wall",pos:[2,1,0],size:[.15,2,12]};
const door = {type:"hinged_door",id:"door",pos:[2,0,0],width:3,rotY:Math.PI/2};
const scene = sfx => ({duration:10,sfx});
function crowd(spec, options={}, world={}, actorPosFn=null) {
  const group = {id:"bay",members:[{pos:[0,0],yaw:0}],...options};
  const sim = compileCrowds({sceneSpec:{...spec,crowds:[group]},world,actorPosFn});
  return t => sim.evalMember(0,t);
}
function named(spec, motion={}, world={}, role={}) {
  const dead = {...role,motion:{start:{pos:[0,0],yaw:0},segs:[{t0:0,clip:"z_idle"}],...motion}};
  const actors = {...spec.actors,dead};
  const cast = Object.keys(actors).map(id => [id,{zombie:id==="dead"}]);
  const tracks = compileSceneTracks({...spec,actors},cast,()=>dimsForRig("d"),null,world);
  return tracks.get("dead");
}
const distance = (p,[x,z]) => Math.hypot(p.x-x,p.z-z);

test("line-timed sound retains its point, radius and source validation without changing old cues", () => {
  const base = {line:"a", name:"bell", length:1, level:-20};
  const parse = opts => soundCues([{...base,...opts}],[{id:"a",b:1}],3,[{id:"bell",type:"sfx",file:"bell.wav"}])[0];
  assert.equal(parse({}).source,undefined);
  assert.deepEqual(parse({source:{actor:"lee"}}).source,{actor:"lee"});
  const s = parse({source:[3,1,4],radius:9});
  assert.deepEqual([s.at,s.source,s.radius],[1,[3,1,4],9]);
  for (const source of [[],[1,NaN],[1,2,3,4],{actor:""}]) assert.throws(()=>parse({source}),/source/);
  for (const radius of [0,-1,Infinity]) assert.throws(()=>parse({source:[0,0],radius}),/radius/);
  assert.throws(()=>parse({radius:4}),/source/);
});

test("idle and wandering members acquire a point, turn first, stop there and seek backward",()=>{
  for (const pace of ["z_chase","z_wander","z_shamble"]) {
    const read = crowd(scene([clang]),{pace});
    assert.equal(read(.54).attention,null);
    const turning = read(.85);
    assert.ok(turning.attention.yaw > .45 && turning.x < .02);
    assert.ok(read(3).x > 1);
    assert.ok(distance(read(7),[5,0]) < .55);
    assert.equal(read(9).state,CS_IDLE);
    assert.deepEqual(read(.85),turning);
  }
});

test("two distinct sources redirect both roles while repeated knocks never lock the pivot",()=>{
  const spec = scene([left,clang,...Array.from({length:12},(_,i)=>({...clang,at:.6+i*.18}))]);
  const read = crowd(spec), tr = named(spec);
  const first = read(.9), face = evalTrack(tr,.9);
  for (const sample of [read,t=>rootAt(tr,t)]) {
    assert.ok(sample(3.4).x > 2);
    assert.ok(distance(sample(9.9),[-2,3]) < .65);
  }
  assert.deepEqual(read(.9),first);
  assert.deepEqual(evalTrack(tr,.9),face);
  assert.equal(face.expr,"dead_alert");
  assert.ok(first.attention.yaw > .45);
});

test("a moving emitter is sampled once at the sound time, not at the next tick or on arrival",()=>{
  const sfx = [{...clang,source:{actor:"lee"}}], calls=[];
  const read = crowd(scene(sfx),{}, {}, (id,t)=>{calls.push(t); return {x:t===.55?4:-4,z:0};});
  assert.deepEqual(calls,[.55]);
  assert.ok(read(7).x > 3.4);
  const actors = {lee:{motion:{start:{pos:[4,0]},segs:[{t0:0,clip:"idle_alert"},{t0:1,clip:"walk",to:[-4,0],arrive:8}]}}};
  assert.ok(rootAt(named({...scene(sfx),actors}),8).x > 3.4);
  assert.equal(crowd(scene(sfx))(.9).attention,null);
});

test("a second source during a pivot waits for support without erasing the first reaction",()=>{
  const spec = scene([clang,{...left,at:.91}]);
  const read = crowd(spec), track = named(spec);
  assert.ok(read(1.2).attention.yaw > 0);
  assert.ok(evalTrack(track,1.2).pose.q.headRot.y > 0);
  for (const sample of [read,t=>rootAt(track,t)]) {
    assert.ok(sample(1.55).yaw > 1.3);
    assert.ok(distance(sample(9),[-2,3]) < .65);
  }
});

test("an untimed wander changes course without rewriting its earlier path or input",()=>{
  const motion={segs:[{t0:0,clip:"z_wander",pace:"z_wander",to:[0,12]}]};
  const saved=structuredClone(motion);
  const track=named(scene([{...clang,at:2.8}]),motion), quiet=named(scene([]),motion);
  assert.ok(Math.abs(rootAt(track,1.8).z-rootAt(quiet,1.8).z)<.001);
  assert.ok(rootAt(track,7).x > 4);
  assert.deepEqual(motion,saved);
});

test("visible living target wins, an obscured one can be distracted and reacquired",()=>{
  const target={actor:"lee"}, pos=()=>({x:0,z:7});
  const read = crowd(scene([clang]),{target},{},pos);
  assert.ok(read(3).z > 1 && Math.abs(read(3).x)<.05);
  const screen={...door,rotY:0,pos:[0,0,2],width:10,openAt:3.4};
  const hidden = crowd(scene([clang]),{target},{prefabs:[screen]},pos);
  assert.ok(hidden(3.3).x > 1);
  assert.ok(hidden(9).z > 4);
});

test("walls, closed doors and rain reduce audibility and solid partitions stop travel",()=>{
  const weak = scene([{...clang,radius:7}]);
  for (const p of [wall,door]) {
    const world = {prefabs:[p]};
    assert.equal(crowd(weak,{},world)(1).attention,null);
    assert.equal(rootAt(named(weak,{},world),8).x,0);
    const loud = scene([{...clang,radius:20}]);
    for (const p of [crowd(loud,{},world)(7),rootAt(named(loud,{},world),7)])
      assert.ok(p.x > .8 && p.x < 2);
  }
  assert.ok(crowd(weak,{},{prefabs:[{...door,openAt:.2}]})(7).x > 4);
  assert.equal(crowd(weak,{},{sky:{weather:"storm"}})(1).attention,null);
  assert.ok(crowd(weak)(1).attention);
});

test("glass FX and door events have spatial origins, unrelated audio and hidden actors do not",()=>{
  const glass={kind:"glass",t:.7,at:[4,1,0]};
  assert.ok(crowd({...scene([]),fx:[glass]})(7).x > 3);
  assert.ok(rootAt(named({...scene([]),fx:[glass]}),7).x > 3);
  for (const cue of [{booms:[.5]},{swing:{rattle:[.5,1.5]}}])
    assert.ok(crowd(scene([]),{},{prefabs:[{...door,...cue}]})(4).x > 1);
  assert.equal(crowd(scene([{name:"glass-break",at:.5}]))(3).x,0);
  assert.equal(rootAt(named(scene([clang]),{},{},{showAt:1}),8).x,0);
});

test("same-time priority, opt-outs, timed routes, poses and living extras",()=>{
  const weak={...clang,source:[-5,0],radius:6};
  for(const list of [[clang,weak],[weak,clang]]) {
    assert.ok(crowd(scene(list))(6).x>4);
    assert.ok(rootAt(named(scene(list)),6).x>4);
  }
  for (const opts of [{stir:false},{hearing:false},{kind:"living"},{speed:1},{targets:[{t:0,to:[0,10]}]}])
    assert.ok(Math.abs(crowd(scene([clang]),opts)(5).x) < .01);
  for (const opts of [{stir:false},{hearing:false},{segs:[{t0:0,clip:"z_idle"},{t0:4,clip:"z_chase",to:[0,6],arrive:8}]},
    {segs:[{t0:0,clip:"z_dead_still"}]}]) assert.equal(rootAt(named(scene([clang]),opts),7).x,0);
});
