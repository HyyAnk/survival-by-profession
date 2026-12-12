import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { readJson } from "../../lib/common.mjs";
import "../../../channel/h3/engine/clips/index.js";
import { compileTrack, compileSceneTracks, evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { stageFifth } from "./phase5.mjs";

const pose = (tr,t) => worldJoints(tr,evalTrack(tr,t));
const turn = options => compileTrack({
  start:{ pos:[0,0], yaw:0 },
  segs:[{ t0:0, clip:"walk", to:[0,.24], arrive:2, through:true },
        { t0:2, clip:"walk", to:[.04,-.11], arrive:4 }],
  ...options,
}, { dims:dimsForRig("d"), duration:4 });

test("a near-stationary reversal transfers support without changing the approach or exit", () => {
  const original = turn({}), updated = turn({ contactBalance:true });
  const samples = Array.from({length:77},(_,i) => (i+202)/120);
  const support = tr => Math.max(...samples.map(t => {
    const j = pose(tr,t);
    return Math.min(j.anLP.y,j.anRP.y);
  }));
  assert.ok(support(original)>.08 && support(updated)<.045);
  for (const t of [0,1,1.6,2.4,3,4]) for (const key of ["anLP","anRP"])
    assert.deepEqual(pose(updated,t)[key],pose(original,t)[key]);
  const cold = turn({ contactBalance:true });
  for (const t of samples.reverse()) assert.deepEqual(pose(updated,t).anRP,pose(cold,t).anRP);
});

test("an explicit foot reach has priority during a reversal", () => {
  const cue = { t0:1.6,t1:2.4,limb:"footR",target:[-.06,.08,.2],fade:.1,fadeOut:.1 };
  const original = turn({ reach:[cue] }), updated = turn({ contactBalance:true,reach:[cue] });
  for (const t of [1.8,2,2.2]) assert.ok(pose(updated,t).anRP.distanceTo(pose(original,t).anRP)<1e-6);
});

const takes = process.env.H3_DEMO_TAKES;
const skip = takes ? false : "Set H3_DEMO_TAKES to the fresh demo's takes directory";
const read = (name,key) => readJson(path.join(takes,name,key+".json"));
const joints = ["headP","chestP","pelvisP","haLP","haRP","anLP","anRP"];

test("F preserves E's camera, recording, dialogue and contact windows", {skip}, () => {
  const scene = read("E","scene"), notes = read("E","analysis"), built = read("F","scene");
  for (const key of ["camera","duration","audio","speech","shots","overlays","compiled"])
    assert.deepEqual(built[key],scene[key]);
  for (const key of ["world","cast"]) assert.deepEqual(read("F",key),read("E",key));
  const windows = s => s.contacts.map(({lean,...rest}) => rest);
  assert.deepEqual(windows(scene),windows(built));
  assert.throws(()=>stageFifth(scene,{...notes,edit:"C"}),/Expected E902/);
  stageFifth(scene,notes);
  assert.deepEqual(JSON.parse(JSON.stringify(scene)),built);
});

function measure(take) {
  const scene = read(take,"scene"), cast = read(take,"cast");
  const tracks = compileSceneTracks(structuredClone(scene),Object.entries(cast.actors),
    (_,cfg)=>dimsForRig(cfg.rig ?? cast.rig,cfg),null,read(take,"world"));
  const frames = Math.round(scene.duration*30), ids = [...tracks.keys()];
  const radius = id => tracks.get(id).dims.headR * tracks.get(id).dims.scale;
  const holds = scene.contacts.filter(c => c.kind === "hold" && c.on === "dead1");
  const stats = {frames,actors:ids.length,overlap:0,over1cm:0,desk:0,lowSteps:0,lowTravel:0,plants:0,slide:0,grip:0};
  let prev;
  for (let i=0;i<frames;i++) {
    const t=i/30, body=Object.fromEntries(ids.map(id => [id,pose(tracks.get(id),t)]));
    for (const [index,id] of ids.entries()) {
      const j=body[id], scale=tracks.get(id).dims.scale;
      for (const key of joints) assert.ok(j[key].toArray().every(Number.isFinite),id+" at "+i);
      for (const other of ids.slice(index+1)) {
        const depth=radius(id)+radius(other)-j.headP.distanceTo(body[other].headP);
        stats.overlap=Math.max(stats.overlap,depth);
        if (depth>.01) stats.over1cm++;
      }
      // A screening metric for rapid motion close to the floor. Exclude
      // lying/crawling, and count each ankle separately across adjacent frames.
      if (!prev || Math.min(prev[id].pelvisP.y,j.pelvisP.y)<.52) continue;
      for (const key of ["anLP","anRP"]) {
        const p=prev[id][key], q=j[key], d=Math.hypot(p.x-q.x,p.z-q.z);
        if (Math.max(p.y,q.y)<.048*scale && d>.02) {
          stats.lowSteps++;
          stats.lowTravel+=d;
        }
      }
    }
    checkContacts(stats,body,t,holds,scene.actors.constable.motion.reach);
    prev=body;
  }
  return stats;
}

function checkContacts(stats,body,t,holds,reach) {
  const active = k => t>=k.t0+(k.fade??.2) && t<k.t1-(k.fadeOut??.25);
  const other = body.dead1, c = body.constable;
  const points = { chest:other.chestP.clone().lerp(other.neckP,.5), neck:other.neckP,
    shoulderL:other.shLP, shoulderR:other.shRP, elbowL:other.elLP };
  for (const h of holds.filter(active)) {
    const hand=body[h.by]["ha"+h.limb.at(-1)+"P"];
    stats.desk=Math.max(stats.desk,hand.distanceTo(points[h.point]));
  }
  if (t>=20 && t<25.2) stats.grip=Math.max(stats.grip,
    c.shLP.distanceTo(body.dead2.haRP),c.shRP.distanceTo(body.dead2.haLP));
  for (const cue of reach.filter(active)) if (cue.t0>=42 && cue.t1<48 && cue.limb==="handR") {
    const [x,y,z]=cue.target, p=c.haRP;
    stats.slide=Math.max(stats.slide,Math.hypot(p.x-x,p.y-y,p.z-z));
    stats.plants++;
  }
}

test("all 2,429 frames improve clearance, hand contact and rapid low foot travel", {skip}, t => {
  const E=measure("E"), F=measure("F");
  t.diagnostic(JSON.stringify({E,F}));
  assert.equal(F.frames,2429);
  assert.equal(F.actors,11);
  assert.ok(F.overlap<.03 && F.over1cm<E.over1cm*.1);
  assert.ok(F.desk<.2 && F.desk<E.desk*.4 && F.grip<.22);
  assert.ok(F.lowSteps<E.lowSteps*.8 && F.lowTravel<E.lowTravel*.75);
  assert.ok(F.plants===92 && F.slide<.01);
});
