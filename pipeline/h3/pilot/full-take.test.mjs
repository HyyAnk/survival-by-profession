// Integration check after phase2.mjs. Compare the actual solved rigs, not cue counts.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ROOT, readJson } from "../../lib/common.mjs";
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";

const read = (take, key) => readJson(path.join(ROOT, "episodes/_h3_phase2",take,key + ".json"));
if (!fs.existsSync(path.join(ROOT, "episodes", "_h3_phase2"))) {
  test.skip("E902 full-take needs the local recording and prepared takes (docs/h3-e902-phase3.md)");
} else {
  const A = read("A","scene"), B = read("B","scene"), world = read("B","world"), cast = read("B","cast");
  test("two takes share the edit, voice cues, blocking, cast and set", () => {
    for (const key of ["camera","speech","contacts","shots","duration","audio","overlays"]) assert.deepEqual(A[key],B[key]);
    assert.deepEqual(read("A","world"),world);
    assert.deepEqual(read("A","cast"),cast);
    let end = 0;
    for (const s of B.camera.shots) { assert.equal(s.t0,end); assert.ok(s.t1 > end); end = s.t1; }
    assert.equal(end,80.964);
    const {events, decisions} = read("B","analysis").ensemble;
    const seen = new Set();
    for (const d of decisions.filter(d => !d.reason)) {
      const k = d.actor + "/" + d.event;
      assert.ok(!seen.has(k));
      seen.add(k);
      assert.ok(d.t0 > events.find(e => e.id === d.event).time && d.t1 <= end);
      const m = B.actors[d.actor].motion;
      assert.equal(m.add.filter(a => a.event === d.event).length,1);
      assert.equal(m.look.filter(a => a.event === d.event).length,1);
    }
  });

  const solve = scene => compileSceneTracks(scene, Object.entries(cast.actors),
    (_, cfg) => dimsForRig(cfg.rig ?? cast.rig,cfg), null, world);
  function joints(track, t) { return worldJoints(track,evalTrack(track,t)); }

  test("full 30 fps take keeps seated hips, hatch clearances and starting marks", t => {
    const a = solve(A), b = solve(B);
    const frames = Math.round(B.duration * 30);
    const seat = world.prefabs.find(p => p.id === "bench_bench");
    const door = world.prefabs.find(p => p.id === "cell_hatches");
    const [x,y,z] = door.pos;
    let drift = 0, margin = Infinity, head = Infinity, hand = Infinity, maxFoot = 0;
    const samples = B.camera.shots.map(() => ({peak:0, frames:0}));
    const target = ["you","dead2","officer1","you","pruitt","officer3","constable","constable","dead5",
      "pruitt","pruitt","pruitt","officer1","constable","constable","dead3","dead4","dead4","dead4",
      "officer1","dead5","pruitt","pruitt","you","you","you","constable"];
    for (let f=0; f<frames; f++) {
      const sec = f / 30, i = B.camera.shots.findIndex(s => s.t0 <= sec && s.t1 > sec);
      for (const [id, track] of b) {
        const j = joints(track, sec);
        for (const k of ["pelvisP","headP","haRP","haLP","anLP","anRP"]) {
          const p = j[k];
          if (!p || !Number.isFinite(p.x+p.y+p.z)) assert.fail(id + " frame " + f + " " + k);
        }
        if (id === target[i]) {
          const j0 = joints(a.get(id),sec);
          const delta = Math.max(...["headP","haLP","haRP"].map(k => j[k].distanceTo(j0[k])));
          samples[i].peak = Math.max(samples[i].peak,delta);
          if (delta >= .05) samples[i].frames++;
          for (const k of ["anLP","anRP"]) maxFoot = Math.max(maxFoot,j[k].distanceTo(j0[k]));
        }
        if ((id === "dead2" || id === "dead3") && sec < 17) {
          const side = id === "dead2" ? 1 : -1;
          drift = Math.max(drift, Math.hypot(j.pelvisP.x - seat.pos[0] - side*seat.width/4, j.pelvisP.z - seat.pos[2]));
          assert.ok(Math.abs(j.pelvisP.y - seat.seatH - .095) < .025);
        }
        if (id !== "dead5" || !B.actors.dead5.motion.reach.some(r => r.t0 + .2 <= sec && sec < r.t1 - .21)) continue;
        const D = track.dims;
        head = Math.min(head, z - .04 - j.headP.z - D.headR*D.scale);
        for (const side of ["L","R"]) {
          const h = j["ha"+side+"P"], e = j["el"+side+"P"];
          hand = Math.min(hand, h.z - z - .04);
          for (const face of [z-.04,z+.04]) {
            const u = (face-e.z)/(h.z-e.z);
            assert.ok(u>=0 && u<=1,"Elbow or hand crossed at " + sec);
            const p = e.clone().lerp(h,u);
            margin = Math.min(margin, Math.min(door.glassWidth/2-Math.abs(p.x-x),
              door.glassHeight/2-Math.abs(p.y-y-door.height/2-door.glassY))-D.scale*D.limbR);
          }
        }
      }
    }
    t.diagnostic(JSON.stringify({frames,drift,margin,head,hand,maxFoot,measurements:samples.map((s,i) =>
      [target[i], Math.round(s.peak*100), s.frames]),changed:samples.reduce((n,s) => n+s.frames,0)}));
    assert.ok(drift<.04 && margin>0 && head>0 && hand>0);
    assert.ok(maxFoot < .065, "Review foot placement across takes");
    assert.equal(frames,2429);
  });
}
