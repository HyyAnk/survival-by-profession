import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { compileFresh, verifyDemoEngine } from "./demo-source.mjs";
import { stageDoorReactions } from "./compile/attention.mjs";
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
  const ids = ["lin", "ali", "bea", "mei", "ray", "kim"];
  const actors = Object.fromEntries(ids.map(id => [id, { motion: { segs: [{ t0: 0, clip: "idle_alert" }] } }]));
  actors.bea.motion.look = [{ t0: 1, t1: 4, target: [3,1,2] }];
  actors.mei.motion.segs[0].clip = "walk";
  actors.ray.showAt = 5;
  const scene = { actors, duration: 8, speech: [{ actor: "ali", t0: 2, t1: 4 }] };
  const world = { prefabs: [{ id: "front", pos: [2,1,1], booms: [1,1], swing: { rattle: [1] } }] };
  const position = id => id === "kim" ? [70,0] : [0,0];
  for (let n = 0; n < 2; n++) stageDoorReactions(scene, world, ids, position);
  assert.equal(actors.lin.motion.add.length, 1);
  assert.equal(actors.lin.motion.look[0].event, "door-front-1");
  assert.ok(actors.lin.motion.look[0].t0 > 1);
  for (const id of ids.slice(1)) assert.equal(actors[id].motion.add, undefined);
  assert.deepEqual(actors.bea.motion.look[0].target, [3,1,2]);
});

test("an unspoken visual identifier does not require a dialogue timestamp", () => {
  const map = { t0: 1, dots: [{ id: "U-12", offAt: 4 }] };
  assert.equal(timedTracker(map, [], { requireMention: false }), map);
  const cue = timedTracker(map, [{ id: "line", text: "u-12 is here", a: 2 }]);
  assert.deepEqual(cue.tracker.identity, { line: "line", after: 1 });
  assert.equal(cue.tracker.loss, null);
});
