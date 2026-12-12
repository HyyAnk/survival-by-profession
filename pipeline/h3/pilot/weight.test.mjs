// Prepare the phase 2 and 3 takes first. Sampling is independent of the renderer.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readJson, ROOT } from "../../lib/common.mjs";
import { stageWeight } from "./weight.mjs";
import { compileSceneTracks, evalTrack, worldJoints, trackEvents } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";

const read = (take, key = "scene") => readJson(path.join(ROOT,"episodes",
  take === "B" ? "_h3_phase2" : "_h3_phase3",take,key+".json"));
if (!fs.existsSync(path.join(ROOT, "episodes", "_h3_phase3"))) {
  test.skip("E902 weight needs the local recording and prepared takes (docs/h3-e902-phase3.md)");
} else {
  const B = read("B"), C = read("C"), D = read("D");
  const {marks} = read("C","analysis");
  const solve = (scene, take) => {
    const cast = read(take,"cast");
    return compileSceneTracks(structuredClone(scene), Object.entries(cast.actors),
      (_,cfg) => dimsForRig(cfg.rig ?? cast.rig,cfg), null, read(take,"world"));
  };
  const pose = (tracks, id, f) => {
    const tr = tracks.get(id);
    return worldJoints(tr,evalTrack(tr,f/30));
  };

  test("the edits differ only by camera and use the same recorded clock", () => {
    assert.notDeepEqual(C.camera,D.camera);
    assert.deepEqual({...C,camera:null},{...D,camera:null});
    for (const key of ["speech","duration","shots","items","overlays"]) assert.deepEqual(C[key],B[key]);
    for (const key of ["world","cast"]) assert.deepEqual(read("C",key),read("D",key));
    for (const take of [C,D]) {
      let end = 0;
      for (const shot of take.camera.shots) {
        assert.equal(shot.t0,end);
        assert.ok(shot.t1>shot.t0);
        end = shot.t1;
      }
      assert.equal(end,80.964);
    }
    const missing = structuredClone(B);
    missing.contacts = missing.contacts.filter(k => k.by !== "dead2");
    assert.throws(() => stageWeight(missing),/shoulder contacts/);
  });

  function separation(tracks, first, last) {
    const dist = [];
    for (let f=first; f<last; f++) {
      const a = pose(tracks,"constable",f), b = pose(tracks,"dead2",f);
      dist.push(a.shLP.distanceTo(b.haRP),a.shRP.distanceTo(b.haLP));
    }
    return {n:dist.length,mean:dist.reduce((s,n) => s+n,0)/dist.length,peak:Math.max(...dist)};
  }

  test("shoulders follow through the drop and the last three seconds survive a cold seek", t => {
    const before = solve(B,"B"), after = solve(C,"C");
    const events = trackEvents(after.get("constable"));
    for (const [name,time] of [["hit_ground",marks.floor],["buckle",marks.buckle]]) {
      const found = events.filter(e => e.name===name && e.clip==="pulled_down");
      assert.equal(found.length,1);
      assert.ok(Math.abs(found[0].t-time)<.001);
    }
    const result = [[600,660],[660,720],[720,756]].map(([first,last]) =>
      ({first,last,b:separation(before,first,last),c:separation(after,first,last)}));
    t.diagnostic(JSON.stringify(result));
    for (const {b,c} of result) {
      assert.ok(c.mean < b.mean && c.mean < .125);
      assert.ok(c.peak < .22);
    }
    const landing = pose(after,"constable",Math.round((marks.floor+.22)*30));
    assert.ok(landing.headP.y > .15 && landing.headP.y < .39);
    const total = Math.round(C.duration*30), tail = new Map();
    const keys = ["headP","chestP","pelvisP","haLP","haRP","anLP","anRP"];
    let deskError = 0;
    for (let f=0; f<total; f++) {
      const frame = {};
      for (const id of after.keys()) {
        const j = pose(after,id,f);
        frame[id] = keys.flatMap(k => j[k].toArray());
        assert.ok(frame[id].every(Number.isFinite),id+" at frame "+f);
      }
      if (f>=total-90) tail.set(f,frame);
      if (f>=1774 && f<1886) {
        const body = pose(after,"dead1",f);
        deskError = Math.max(deskError,pose(after,"officer2",f).haLP.distanceTo(body.shLP),
          pose(after,"officer1",f).haRP.distanceTo(body.neckP),pose(after,"officer3",f).haRP.distanceTo(body.shRP));
      }
    }
    t.diagnostic("Maximum wrist-to-joint distance at the desk in metres "+deskError);
    assert.ok(deskError<.2);
    const other = solve(D,"D");
    let maxDelta=0;
    for (const [f,frame] of [...tail].reverse()) {
      for (const id of other.keys()) {
        const j = pose(other,id,f);
        const sample = keys.flatMap(k => j[k].toArray());
        for (const [idx,value] of sample.entries()) maxDelta=Math.max(maxDelta,Math.abs(frame[id][idx]-value));
      }
    }
    t.diagnostic("Final 90 frames, 11 actors, 7 joint positions per actor, max axis delta "+maxDelta);
    assert.ok(maxDelta<1e-6);
  });
}
