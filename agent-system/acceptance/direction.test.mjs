import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseScript } from "../../pipeline/lib/script.mjs";
import { analyze } from "../../pipeline/h3/bridge/index.mjs";
import { applyBeats } from "../../pipeline/h3/bridge/beats.mjs";
import { hash, forIngest } from "../../pipeline/h3/bridge/packet.mjs";
import { checkActionClock, performanceAngle } from "../../pipeline/h3/compile/direction.mjs";
import { sample, sandbox } from "./writing-fixture.mjs";

const md = `---
story_id: H3-E999
production_method: H3
format: one-video
world: {id: W01}
status: draft
narration_mode: third_person
protagonist: {name: Evan, id: you, look: "short brown hair, navy jacket", voice: {sex: M, age: 29}}
supporting: [{name: June, id: june, look: "black ponytail, green shirt", voice: {sex: F, age: 30}}]
building_map: [{place: Dispatch}]
---
### Part 1 · Roll call
> DAY 59 · 16:00 · DISPATCH
% CAST · You · June
Evan has one name left on the list. [HOOK]
EVAN (quiet, to JUNE): "Your turn."
JUNE (soft, to EVAN): "Ray?"
For the first time today, nobody answers. [CLIFF]`;
const notes = {
  draftHash: hash(md),
  scenes: [
    {
      n: 1,
      intent: "June takes over the roll call.",
      beats: [
        { line: "s1_002", actor: "you", visual: "Evan points.", intent: "Pass the list", detail: "One name remains" },
        {
          after: "s1_003",
          seconds: 2.4,
          actor: "june",
          visual: "June nods.",
          react: "you",
          focus: "june",
          sound: "Paper rustle",
        },
        { after: "s1_003", seconds: 1.2, actor: "you", visual: "Evan nods.", focus: "you" },
      ],
    },
  ],
};
const parse = () => parseScript(md, { stage: "draft" });
const directed = () => applyBeats(parse(), notes.scenes);
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

test("S5 directs visuals separately from speech and preserves existing voice IDs", async () => {
  const ep = directed();
  assert.deepEqual(
    ep.lines.filter((l) => l.kind !== "action").map((l) => l.id),
    parse().lines.map((l) => l.id),
  );
  assert.equal(ep.stats.words, parse().stats.words);
  assert.equal(ep.stats.action_seconds, 3.6);
  assert.deepEqual(
    ep.lines.filter((l) => l.dialogue).map((l) => [l.speaker, l.to]),
    [
      ["you", "june"],
      ["june", "you"],
    ],
  );
  const { data } = await analyze(md, { notes });
  assert.equal(data.check.counts.parts[0].actionSeconds, 3.6);
  assert.equal(data.scenes[0].reading[1].react, "june");
  const ambiguous = await analyze(md.replace("For the first time today, nobody answers.", "He nods."));
  assert.ok(ambiguous.data.requests.some((r) => r.what === "resolve subject" && r.line === "s1_005"));
  assert.ok(data.scenes[0].actions.some((a) => a.line === "s1_002" && a.cues.includes("point")));
  assert.ok(data.requests.some((r) => r.kind === "sound" && r.line === "s1_003_a1"));
  assert.ok(data.review.some((r) => r.line === "s1_002" && /One name/.test(r.what)));
  await assert.rejects(analyze(md + "\n", { notes }), /stale/);
});

test("bad direction cannot steal a line or land on an unrelated scene", () => {
  const ep = parse(),
    beat = notes.scenes[0].beats[1];
  assert.equal(applyBeats(ep, []), ep);
  for (const patch of [
    { seconds: -1 },
    { seconds: "2" },
    { actor: "nobody" },
    { after: "missing" },
    { line: "s1_002" },
    { react: "june" },
    { visual: "" },
  ])
    assert.throws(() => applyBeats(ep, [{ n: 1, beats: [{ ...beat, ...patch }] }]), /Invalid direction/);
  assert.throws(() => checkActionClock(directed().lines, []), /clock/);
  assert.throws(() => applyBeats(ep, [{ n: 1, beats: Array(2).fill(notes.scenes[0].beats[0]) }]), /Duplicate/);
});

test("locked package restores silent beats from the same immutable source", async (t) => {
  const locked = sample().replace("status: draft", "status: locked\nlocked_on: 2026-12-14");
  const source = { sha256: hash(locked), approval: { test: true }, lock: { test: true } };
  const beats = [{ after: "s1_002", seconds: 2, actor: "you", visual: "You nod.", camera: "reaction", performance: { pose: "worried", persist: "day" } }];
  const packet = await analyze(locked, {
    mode: "locked",
    source,
    notes: { draftHash: source.sha256, scenes: [{ n: 1, beats }] },
  });
  const { root: dir } = sandbox(t);
  for (const name of ["packet.mjs", "beats.mjs"]) {
    const file = path.join("pipeline/h3/bridge", name);
    fs.cpSync(file, path.join(dir, file));
  }
  const src = path.join(dir, "locked.md");
  fs.writeFileSync(src, locked);
  const file = path.join(dir, "bridge.json");
  fs.writeFileSync(file, JSON.stringify(packet));
  const parsed = parseScript(locked);
  const bridge = forIngest(file, locked, parsed);
  assert.deepEqual(bridge.scenes[0].direction.beats, beats);
  run(process.execPath, [path.join(dir, "pipeline/ingest.mjs"), "--file", src, "--bridge", file, "--folder", "test"]);
  const ingested = read(path.join(dir, "episodes/test/episode.json"));
  assert.equal(ingested.lines.find((l) => l.id === "s1_002_a1").seconds, 2);
  assert.equal(ingested.lines.find((l) => l.id === "s1_002_a1").direction.camera, "reaction");
  assert.deepEqual(ingested.lines.find((l) => l.id === "s1_002_a1").direction.performance, beats[0].performance);
  assert.equal(ingested.stats.words, parsed.stats.words);
  assert.equal(fs.readFileSync(path.join(dir, "episodes/test/source/script_final.md"), "utf8"), locked);
  assert.throws(() => forIngest(file, locked + " ", parsed), /Stale/);
});

test("a foreground actor cannot hide the face in a directed single", () => {
  const people = new Map([
    ["june", { yaw: 0 }],
    ["you", { yaw: Math.PI }],
  ]);
  const angle = performanceAngle(
    "june",
    1,
    people,
    new Map([["june", { segs: [] }]]),
    (id) => (id === "june" ? [0, 0] : [0, 1.6]),
    () => 0,
  );
  assert.ok(Math.abs(Math.sin((angle * Math.PI) / 180)) * 1.6 > 0.6);
  assert.ok(Math.cos((angle * Math.PI) / 180) > 0);
});

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 120000 });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr + result.stdout);
}
test("voice clock → compiler → validated performance and coverage", (t) => {
  const real = process.env.H3_DIRECTION_AUDIO === "1";
  const dir = fs.mkdtempSync(path.join(real ? "episodes" : os.tmpdir(), "_h3_demo_direction-"));
  if (!real) t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  else t.diagnostic(path.resolve(dir));
  const ep = { ...directed(), episode_id: "H3-E999" };
  fs.writeFileSync(path.join(dir, "episode.json"), JSON.stringify(ep));
  fs.writeFileSync(path.join(dir, "sample.md"), md);
  fs.writeFileSync(path.join(dir, "directions.json"), JSON.stringify(notes, null, 2));
  run(process.execPath, ["pipeline/dialogue-voices.mjs", dir]);
  const casting = read(path.join(dir, "voice", "direction.json"));
  assert.equal(casting.lines.s1_003.parts[0].voice, "you");
  assert.notEqual(casting.voices.you.reference, casting.voices.june.reference);
  run("python", ["pipeline/tts.py", dir, ...(real ? ["--engine", "kokoro"] : ["--estimate"])]);
  const tl = read(path.join(dir, "timeline.json"));
  const silent = tl.entries.filter((l) => l.kind === "action");
  assert.deepEqual(
    silent.map((l) => +(l.end - l.start).toFixed(3)),
    [2.4, 1.2],
  );
  assert.equal(silent[0].end, silent[1].start);
  const stale = structuredClone(tl.entries);
  stale.find((x) => x.kind === "action").end += 0.3;
  assert.throws(() => checkActionClock(ep.lines, stale), /clock/);
  if (!real) {
    // Estimated timelines carry no audio. Supply an isolated test stem to validate the stage contract.
    run("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=r=24000:cl=mono",
      "-t",
      String(tl.duration),
      path.join(dir, "voice/narration.wav"),
    ]);
  }
  if (real) {
    const takes = read(path.join(dir, "voice", "voice.json")).lines;
    assert.equal(new Set(Object.values(takes).map((l) => l.voice)).size, 3);
    assert.equal(Object.keys(takes).length, 4);
  }
  run(process.execPath, [
    "pipeline/h3/compile-scene.mjs",
    dir,
    "--sets-local",
    "--stages-only",
    "--no-dressing",
    ...(real ? [] : ["--estimated-ok"]),
  ]);
  const stage = read(path.join(dir, "h3", "compile_report.json")).stages[0];
  const folder = path.join(dir, "h3", "stages", stage.id);
  const scene = read(path.join(folder, "scene.json"));
  assert.deepEqual(
    scene.speech.map((l) => l.actor),
    ["you", "june"],
  );
  assert.ok(scene.actors.you.motion.upper.some((x) => x.clip === "point"));
  assert.ok(scene.actors.june.motion.upper.some((x) => x.clip === "nod"));
  const beat = stage.direction.beats.find((b) => b.line === silent[0].id);
  assert.equal(beat.actor, "june");
  assert.ok(beat.shots.some((i) => scene.camera.shots[i].subjects.includes("june")));
  assert.ok(
    scene.actors.you.motion.look.some((x) => x.target.actor === "june" && x.t0 <= beat.t0 && x.t1 >= beat.t1),
  );
  assert.ok(stage.gaps.some((g) => g.kind === "sound" && g.line === beat.line));
  run(process.execPath, ["pipeline/h3/validate.mjs", folder]);
  if (real) return;
  const old = parseScript(md.replace("narration_mode: third_person", "").replaceAll("EVAN", "YOU"), {
    stage: "draft",
  });
  fs.writeFileSync(path.join(dir, "episode.json"), JSON.stringify(old));
  casting.lines.s1_004 = { parts: [{ voice: "june", say: "Ray?" }], note: "manual" };
  const file = path.join(dir, "voice", "direction.json");
  fs.writeFileSync(file, JSON.stringify(casting));
  run(process.execPath, ["pipeline/dialogue-voices.mjs", dir]);
  assert.equal(read(file).lines.s1_003.parts[0].voice, undefined);
  assert.deepEqual(read(file).lines.s1_004, casting.lines.s1_004);
});
