import assert from "node:assert/strict";
import { test } from "node:test";
import path from "node:path";
import { analyze } from "../../pipeline/h3/bridge/index.mjs";
import { hash } from "../../pipeline/h3/bridge/packet.mjs";
import { compileSample, run } from "./directed-fixture.mjs";
import { compileCrowds } from "../../channel/h3/engine/crowd-sim.js";

const md = `---
story_id: H3-E999
production_method: H3
format: one-video
world: {id: W01}
status: draft
protagonist: {name: Evan, id: you, look: "short brown hair, navy jacket", voice: {sex: M, age: 29}}
supporting:
  - {name: June, id: june, look: "silver ponytail, red coat", voice: {sex: F, age: 57}}
building_map: [{place: Hospital}]
---
### Part 1 · The last bus
> DAY 0 · 16:00 · HOSPITAL
% CAST · You · June · families
The last bus has twelve seats. There are twelve names left on your list. [HOOK]
JUNE (calm, to YOU): "Two at a time."
For once, nobody has to stay behind. [CLIFF]`;
const group = "families",
  door = "er_doors";
const beats = [
  {
    line: "s1_002",
    actor: "june",
    visual: "June waits.",
    crowd: { group, count: 12, action: "listen" },
    performance: { pose: "worried", persist: "day" },
  },
  {
    after: "s1_003",
    seconds: 4.6,
    actor: "june",
    visual: "June watches the line.",
    crowd: { group, action: "queue", door },
  },
  {
    after: "s1_003",
    seconds: 10,
    actor: "june",
    visual: "June nods.",
    crowd: { group, action: "pass", door, open: true },
    performance: { pose: "relieved", persist: "clear" },
  },
];
const notes = { draftHash: hash(md), scenes: [{ n: 1, beats }] };
test("S5 assigns the exact CAST group and rejects invalid crowd cues", async () => {
  const { data } = await analyze(md, { notes });
  assert.equal(data.scenes[0].reading.filter((r) => r.crowd).length, 3);
  assert.equal(data.requests.filter((r) => r.kind === "crowd").length, 3);
  for (const patch of [
    { group: "June" },
    { group: "missing" },
    { action: "fly" },
    { count: 0 },
    { count: 1.5 },
    { responders: 13 },
    { responders: 0 },
    { door },
    { open: true },
    { foo: true },
    { action: "queue" },
  ]) {
    const first = { ...beats[0], crowd: { ...beats[0].crowd, ...patch } };
    await assert.rejects(
      analyze(md, { notes: { ...notes, scenes: [{ n: 1, beats: [first] }] } }),
      /Invalid direction/,
    );
  }
});
test("voice clock to S3 to simulation keeps the group inside until the door finishes opening", (t) => {
  const real = process.env.H3_CROWD_AUDIO === "1";
  const { read, dir } = compileSample(t, { name: "crowd", md, notes, real });
  const [stage] = read("compile_report.json").stages;
  const at = (file) => read("stages/" + stage.id + "/" + file + ".json");
  const scene = at("scene"),
    world = at("world");
  assert.deepEqual(stage.filmQA, scene.compiled.filmQA);
  assert.ok(stage.filmQA.checks.some((c) => c.code === "SPEAKER" && c.actor === "june" && c.ok));
  assert.equal(scene.crowds[0].count, 12);
  assert.equal(Object.keys(scene.actors).length, 2);
  assert.deepEqual(
    stage.crowdBehavior.map((r) => r.status),
    ["planned", "planned", "planned"],
    JSON.stringify(stage.gaps),
  );
  const gate = world.prefabs.find((d) => d.id === door);
  const start = stage.crowdBehavior[2].ready;
  assert.ok(Math.abs(start - gate.openAnim.openStart - gate.openAnim.openDur) < 0.001);
  assert.equal(stage.performance.records.length, 2);
  run(process.execPath, ["pipeline/h3/validate.mjs", path.join(dir, "h3/stages", stage.id)]);
  const sim = compileCrowds({
    sceneSpec: scene,
    world,
    cast: at("cast"),
    actorPosFn: (id) => {
      const [x, z] = scene.actors[id].motion.start.pos;
      return { x, z };
    },
  });
  const crossed = (time) => sim.members.filter((m) => sim.evalMember(m.idx, time).z < gate.pos[2] - 0.3).length;
  assert.equal(crossed(start), 0);
  assert.equal(crossed(scene.duration), 12);
  assert.equal(stage.crowdBehavior[2].crossed, 12);
  assert.ok(
    stage.crowdBehavior[2].firstCross >= start &&
      stage.crowdBehavior[2].lastCross > stage.crowdBehavior[2].firstCross,
  );
});
