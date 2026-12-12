import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT, readJson } from "../../lib/common.mjs";
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { eyeTrack } from "../../../channel/h3/engine/eye-cues.js";
import { checkFilmLook } from "../../../channel/h3/engine/film-look.js";
import { stageFourth } from "./phase4.mjs";

test("eye direction and release are identical on cold and reverse seeks", () => {
  const sample = eyeTrack([{t0:1,t1:2,x:-1,y:.5,blink:1}]);
  const at = t => {
    const state = {gazeX:4,gazeY:2,blink:0};
    sample(state,t);
    return state;
  };
  const times = [0,.9,1,1.04,1.5,1.94,2,3];
  assert.deepEqual(times.map(at),times.toReversed().map(at).reverse());
  assert.deepEqual(at(1.5),{gazeX:-13,gazeY:4.5,blink:1});
  assert.deepEqual(at(0),at(2));
  assert.ok(at(1.04).blink>0 && at(1.04).blink<1);
});

test("invalid eye ranges, overlaps and reversed clocks fail before playback", () => {
  const k = {t0:1,t1:2,x:0,y:0};
  for (const bad of [{x:1.01},{y:NaN},{t1:1},{t0:-1},{blink:1.5}])
    assert.throws(()=>eyeTrack([{...k,...bad}],"test"),/eye cue for test/);
  assert.throws(()=>eyeTrack([k,k]),/overlapping/);
});

const dir = process.env.H3_DEMO_TAKES
  ? path.resolve(process.env.H3_DEMO_TAKES, "C")
  : path.join(ROOT,"episodes/_h3_phase3/C");
const read = key => readJson(path.join(dir,key+".json"));
const skip = process.env.H3_DEMO_TAKES || fs.existsSync(dir) ? false : "Prepare E902 takes through phase 3 first";

test("E902 preserves the recording, 29 cuts and authored contacts", {skip}, () => {
  const old = read("scene"), scene = structuredClone(old), world = read("world");
  const notes = read("analysis");
  assert.throws(()=>stageFourth(scene,world,{...notes,edit:"A"}),/performance/);
  assert.throws(()=>stageFourth(scene,world,{...notes,marks:{...notes.marks,floor:24}}),/timings/);
  stageFourth(scene,world,notes);
  if (process.env.H3_DEMO_TAKES) {
    const built = key => readJson(path.join(dir, "../E", key+".json"));
    assert.deepEqual(JSON.parse(JSON.stringify(scene)), built("scene"));
    assert.deepEqual(world, built("world"));
  }
  for (const key of ["audio","duration","compiled","contacts","overlays","shots"])
    assert.deepEqual(scene[key],old[key]);
  const clock = s => s.camera.shots.map(k=>[k.t0,k.t1]);
  assert.deepEqual(clock(scene),clock(old));
  assert.equal(scene.camera.shots.filter((s,i)=>s.pos0[0]!==old.camera.shots[i].pos0[0]).length,2);
  assert.deepEqual(scene.speech.map(({emotion,reaction,...rest})=>rest),old.speech);
  assert.equal(scene.speech.filter(s=>s.visemes && s.emotion && s.reaction).length,3);
  assert.deepEqual(checkFilmLook(world),[]);
  for (const a of Object.values(scene.actors).filter(a=>a.eyes)) {
    eyeTrack(a.eyes);
    for (let i=1;i<a.exprTracks.length;i++) assert.equal(a.exprTracks[i-1].t1,a.exprTracks[i].t0);
  }
});

function solve(scene, world) {
  const cast = read("cast");
  const tracks = compileSceneTracks(structuredClone(scene),Object.entries(cast.actors),
    (_,cfg)=>dimsForRig(cfg.rig ?? cast.rig,cfg),null,world);
  return (id,time) => {
    const tr = tracks.get(id);
    return worldJoints(tr,evalTrack(tr,time));
  };
}

test("full E902 performance keeps both wrist plants and separates the heads on recovery", {skip}, t => {
  const scene=read("scene"), world=read("world");
  stageFourth(scene,world,read("analysis"));
  const at = solve(scene,world);
  const keys=["headP","chestP","pelvisP","haLP","haRP","anLP","anRP"];
  const ids=Object.keys(scene.actors);
  const frames=Math.round(scene.duration*30);
  let minHead=Infinity, maxSlide=0, peakGrip=0, desk=0, samples=0;
  const revisit=[];
  for (let i=0;i<frames;i++) {
    const time=i/30;
    const body=Object.fromEntries(ids.map(id=>[id,at(id,time)]));
    for (const j of Object.values(body)) for (const key of keys)
      assert.ok(j[key].toArray().every(Number.isFinite),"Bad joint at "+i);
    const c=body.constable, other=body.dead2;
    if (time>=20 && time<25.2)
      peakGrip=Math.max(peakGrip,c.shLP.distanceTo(other.haRP),c.shRP.distanceTo(other.haLP));
    if (time>=42 && time<51.2) minHead=Math.min(minHead,c.headP.distanceTo(other.headP));
    for (const cue of scene.actors.constable.motion.reach) {
      if (cue.t0>47 || time<cue.t0+cue.fade || time>=cue.t1-cue.fadeOut) continue;
      const [x,y,z]=cue.target, p=c.haRP;
      maxSlide=Math.max(maxSlide,Math.hypot(p.x-x,p.y-y,p.z-z));
      samples++;
    }
    if (time>=59.14 && time<62.86) desk=Math.max(desk,
      body.officer2.haLP.distanceTo(body.dead1.shLP),body.officer1.haRP.distanceTo(body.dead1.neckP),
      body.officer3.haRP.distanceTo(body.dead1.shRP));
    if (i%13===0 || i>=frames-90) revisit.push([time,c.headP.toArray(),c.haRP.toArray()]);
  }
  const height=[43.3,44.12,45.44].map(time=>at("constable",time).headP.y);
  t.diagnostic(JSON.stringify({frames,actors:ids.length,samples,minHead,maxSlide,peakGrip,desk,height}));
  assert.ok(minHead>.55 && samples>75 && maxSlide<.01 && peakGrip<.22 && desk<.2);
  assert.ok(height[0]-height[1]>.25 && height[2]-height[1]>.4);
  const cold=solve(scene,world);
  for (const [time,head,palm] of revisit.reverse()) {
    const j=cold("constable",time);
    assert.deepEqual(j.headP.toArray(),head);
    assert.deepEqual(j.haRP.toArray(),palm);
  }
});
