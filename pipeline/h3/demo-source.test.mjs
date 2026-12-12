import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { compileFresh, verifyDemoEngine } from "./demo-source.mjs";
import { stageDoorReactions } from "./compile/attention.mjs";
import { stageArrivals } from "./compile/arrivals.mjs";
import { timedTracker } from "./compile/tracker-cues.mjs";

function scratch(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-demo-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("fresh compilation rejects stale takes and never touches them", t => {
  const dir = scratch(t);
  assert.throws(() => compileFresh(dir, [], dir), /positive/);
  assert.throws(() => compileFresh(dir, [1], dir), /episode.json/);
  const hand = path.join(dir, "scene.json");
  fs.writeFileSync(hand, '{"hand":true}');
  assert.throws(() => compileFresh(dir, [1], dir), /empty/);
  assert.equal(fs.readFileSync(hand, "utf8"), '{"hand":true}');
});

test("engine verification rejects an old clip and orphaned files", t => {
  const src = scratch(t), dst = scratch(t);
  for (const dir of [src, dst]) {
    fs.mkdirSync(path.join(dir, "clips"));
    fs.writeFileSync(path.join(dir, "clips", "a.js"), "v3");
  }
  assert.match(verifyDemoEngine(src, dst), /^[a-f0-9]{64}$/);
  fs.writeFileSync(path.join(dst, "clips", "a.js"), "v2");
  assert.throws(() => verifyDemoEngine(src, dst), /changed/);
  fs.writeFileSync(path.join(dst, "clips", "a.js"), "v3");
  fs.writeFileSync(path.join(dst, "old.js"), "");
  assert.throws(() => verifyDemoEngine(src, dst), /changed/);
});

test("new casts react once to a door cue without interrupting speech, a mark or a look", () => {
  const ids = ["lin", "ali", "bea", "mei", "ray", "kim", "cal"];
  const actors = Object.fromEntries(ids.map(id => [id, { motion: { segs: [{ t0: 0, clip: "idle_alert" }] } }]));
  actors.bea.motion.look = [{ t0: 1, t1: 4, target: [3,1,2] }];
  actors.mei.motion.segs[0].clip = "walk";
  actors.ray.showAt = 5;
  actors.cal.eyes = [{ t0: 1, t1: 2, x: -.5, y: .3 }];
  const scene = { actors, duration: 8, speech: [{ actor: "ali", t0: 2, t1: 4 }] };
  const world = { prefabs: [{ id: "front", pos: [2,1,1], booms: [1,1], swing: { rattle: [1] } }] };
  const position = id => id === "kim" ? [70,0] : [0,0];
  for (let n = 0; n < 2; n++) stageDoorReactions(scene, world, ids, position);
  assert.equal(actors.lin.motion.add.length, 1);
  assert.equal(actors.lin.motion.look[0].event, "door-front-1");
  assert.ok(actors.lin.motion.look[0].t0 > 1);
  assert.equal(actors.lin.eyes.length, 1);
  assert.equal(actors.lin.eyes[0].t0, actors.lin.motion.look[0].t0);
  assert.ok(actors.lin.eyes[0].x > 0 && actors.lin.eyes[0].t1 < actors.lin.motion.look[0].t1);
  assert.equal(actors.cal.eyes[0].x, -.5);
  for (const id of ids.slice(1)) assert.equal(actors[id].motion.add, undefined);
  assert.deepEqual(actors.bea.motion.look[0].target, [3,1,2]);
});

test("stops settle once without disturbing speech, contacts, gestures or the next step", () => {
  const ids = ["walk", "run", "talk", "held", "busy", "short", "gone", "reach", "extra"];
  const actors = Object.fromEntries(ids.map(id => [id, { motion: { segs: [
    { t0: 0, clip: id === "run" ? "run" : "walk", to: [1, 0], arrive: 1 },
    { t0: 1, clip: "idle_alert" },
  ] } }]));
  actors.busy.motion.upper = [{ t0: .4, clip: "talk" }];
  actors.walk.motion.upper = [{ t0: 0, clip: "talk" }, { t0: .8, clip: null }];
  actors.short.motion.segs.push({ t0: 1.28, clip: "walk" });
  actors.gone.hideAt = 1.4;
  actors.reach.motion.reach = [{ t0: .9, t1: 1.27 }];
  const scene = { actors, duration: 4, speech: [{ actor: "talk", t0: 1.2, t1: 3 }],
    contacts: [{ by: "held", on: "other", t0: .4, t1: 2 }] };
  const before = structuredClone(actors.walk.motion.segs);
  for (let i = 0; i < 2; i++) stageArrivals(scene, ids.slice(0, -1));
  assert.deepEqual(actors.walk.motion.segs, before);
  for (const id of ["walk", "run"]) {
    assert.equal(actors[id].motion.add.length, 1);
    assert.equal(actors[id].motion.add[0].clip, "decelerate");
    assert.equal(actors[id].motion.add[0].t0, 1);
  }
  assert.ok(actors.run.motion.add[0].weight > actors.walk.motion.add[0].weight);
  for (const id of ids.slice(2)) assert.equal(actors[id].motion.add, undefined);
});

test("an unspoken visual identifier does not require a dialogue timestamp", () => {
  const map = { t0: 1, dots: [{ id: "U-12", offAt: 4 }] };
  assert.equal(timedTracker(map, [], { requireMention: false }), map);
  const cue = timedTracker(map, [{ id: "line", text: "u-12 is here", a: 2 }]);
  assert.deepEqual(cue.tracker.identity, { line: "line", after: 1 });
  assert.equal(cue.tracker.loss, null);
});
