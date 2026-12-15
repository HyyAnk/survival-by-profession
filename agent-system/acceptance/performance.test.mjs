import assert from "node:assert/strict";
import { test } from "node:test";
import { compileSample, run } from "./directed-fixture.mjs";
import path from "node:path";
import { parseScript } from "../../pipeline/lib/script.mjs";
import { analyze } from "../../pipeline/h3/bridge/index.mjs";
import { hash } from "../../pipeline/h3/bridge/packet.mjs";
import { applyBeats } from "../../pipeline/h3/bridge/beats.mjs";

const md = `---
story_id: H3-E999
production_method: H3
format: one-video
world: {id: W01}
status: draft
protagonist: {name: Evan, id: you, look: "short brown hair, navy jacket", voice: {sex: M, age: 29}}
supporting:
  - {name: June, id: june, look: "silver ponytail, red coat", voice: {sex: F, age: 57}}
loadout: [{day: 0, right: depot_set, source: "Nell's desk"}]
props:
  - {id: depot_set, name: "Nell's radio", item: radio.walkie}
building_map: [{place: Dispatch}]
---
### Part 1 · The last name
> DAY 0 · 16:00 · DISPATCH
% CAST · You · June
You have one name left and almost no voice. [HOOK]
YOU (quiet, to JUNE): "Switch with me."
JUNE (soft, to YOU): "Ray?"
For the first time today, nobody answers.

> DAY 0 · 16:04 · DISPATCH
% CAST · You · June
Four minutes go by before you hear the old man's cough.
YOU (quiet, to JUNE): "That's him."
June knows that cough better than you do.
JUNE (warm, to YOU): "That's my dad." [CLIFF]`;
const spatial = { to: "june", give: "depot_set", fromHand: "R", toHand: "L" };
const reaction = { pose: "worried", gaze: "down", intensity: 0.98, gesture: "hesitate", persist: "day" };
const give = {
  actor: "you",
  visual: "You hand June the radio.",
  after: "s1_003",
  seconds: 3.2,
  spatial,
  performance: { pose: "exhausted", intensity: 0.8, gaze: "down" },
  reaction,
};
const notes = {
  draftHash: hash(md),
  scenes: [
    { n: 1, beats: [give] },
    {
      n: 2,
      beats: [
        {
          line: "s1_007",
          actor: "june",
          visual: "June waits.",
          camera: "reaction",
          performance: { pose: "worried", gaze: "blink", gesture: "sag_forward", intensity: 0.98 },
        },
        {
          line: "s1_009",
          actor: "june",
          visual: "June exhales.",
          camera: "reaction",
          performance: { pose: "relieved", gesture: "catch_breath", persist: "day" },
        },
      ],
    },
  ],
};
const parse = () => parseScript(md, { stage: "draft" });
test("S5 credits a silent response to the correct listener and rejects invalid directions", async () => {
  const { data } = await analyze(md, { notes });
  const read = data.scenes[0].reading.find((b) => b.role === "handoff");
  assert.equal(read.performers[1].actor, "june");
  assert.ok(data.requests.some((r) => r.kind === "performance" && r.line === read.line));
  for (const patch of [
    { pose: "unknown" },
    { intensity: 1.2 },
    { gesture: "walk" },
    { gaze: "?" },
    { persist: true },
    { extra: 1 },
  ])
    assert.throws(
      () => applyBeats(parse(), [{ n: 1, beats: [{ ...give, reaction: { ...reaction, ...patch } }] }]),
      /Invalid direction/,
    );
  assert.throws(
    () => applyBeats(parse(), [{ n: 1, beats: [{ ...give, spatial: undefined, react: undefined }] }]),
    /Invalid direction/,
  );
});

test("S3 highlights you by default and preserves per-scene choices on recompile", (t) => {
  const { read, save, compile } = compileSample(t, { name: "hero", md, notes });
  const [a, b] = read("compile_report.json").stages.map(({ id }) => "stages/" + id + "/world.json");
  const custom = { actor: "you", line: { width: 2 }, glow: false, auto: false };
  for (const file of [a, b]) assert.deepEqual(read(file).hero, { actor: "you" });
  save("h3/" + a, { ...read(a), hero: false });
  save("h3/" + b, { ...read(b), hero: custom });
  compile();
  assert.equal(read(a).hero, false);
  assert.deepEqual(read(b).hero, custom);
});

test("voice to S3 keeps June's performance and radio across the cut and a partial rebuild", (t) => {
  const real = process.env.H3_PERFORMANCE_AUDIO === "1";
  const { dir, ep, save, read, compile } = compileSample(t, { name: "performance", md, notes, real });
  const [a, b] = read("compile_report.json").stages;
  const first = read("stages/" + a.id + "/scene.json"),
    second = read("stages/" + b.id + "/scene.json");
  assert.equal(read("compile_report.json").filmQA.checked, 2);
  assert.ok(a.filmQA.checks.some((c) => c.code === "REACTION" && c.actor === "june"));
  assert.equal(a.spatial[0].status, "planned");
  assert.equal(a.performance.records[1].status, "applied", JSON.stringify(a.performance.records));
  assert.ok(a.performance.records[1].t0 > a.spatial[0].contact);
  assert.equal(first.actors.june.motion.add.find((c) => c.event === "s1_003_a1").clip, "hesitate");
  assert.deepEqual(a.performance.closing, b.performance.opening);
  assert.equal(second.actors.june.exprTracks[0].expr, "worried");
  assert.equal(second.actors.june.exprTracks.at(-1).expr, "relieved");
  assert.deepEqual(
    second.actors.june.motion.add.map((a) => a.clip),
    ["sag_forward", "catch_breath"],
  );
  assert.equal(b.gaps.filter((g) => g.kind === "performance").length, 0);
  assert.equal(second.items.filter((i) => i.name === "depot_set").length, 1);
  const holder = second.items.find((i) => i.name === "depot_set").attach[0];
  assert.deepEqual([holder.actor, holder.hand], ["june", "L"]);
  assert.equal(first.speech.length, 2);
  assert.equal(second.speech.length, 2);
  for (const stage of [a, b])
    run(process.execPath, ["pipeline/h3/validate.mjs", path.join(dir, "h3/stages", stage.id)]);
  compile("--scenes", "2");
  assert.equal(read("compile_report.json").filmQA.unchecked, 1);
  assert.deepEqual(read("stages/" + b.id + "/scene.json").compiled.performance, b.performance);
  if (real) compile();
  else {
    ep.lines.find((l) => l.id === "s1_003_a1").direction.reaction.pose = "sad";
    save("episode.json", ep);
    compile("--scenes", "2");
    const stale = read("compile_report.json").stages[0];
    assert.ok(stale.gaps.some((g) => g.kind === "performance" && g.what.includes("Recompile")));
    assert.deepEqual(stale.performance.opening.props, []);
  }
});
