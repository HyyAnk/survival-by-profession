import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { speechFromEpisode } from "./speech.mjs";
import { inspectBuild } from "./pilot-build.mjs";
import { pilotCoverage, pilotStatus } from "./pilot-coverage.mjs";
import { castNotes, remoteCast } from "./compile/cast-notes.mjs";

test("the newest browser receipt must pass and postdate the built composition", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-pilot-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal(inspectBuild(dir), "absent");
  const file = path.join(dir, "index.html");
  fs.writeFileSync(file, "");
  assert.equal(inspectBuild(dir), "unchecked");
  const checks = path.join(dir, ".hyperframes", "artifacts", "checks");
  fs.mkdirSync(checks, { recursive: true });
  const first = path.join(checks, "first.json");
  fs.writeFileSync(
    first,
    JSON.stringify({ ok: true, browserSkipped: false, runtime: { ok: true }, layout: { ok: true } }),
  );
  fs.utimesSync(file, 1, 1);
  fs.utimesSync(first, 2, 2);
  assert.equal(inspectBuild(dir), "passed");
  fs.writeFileSync(path.join(checks, "second.json"), JSON.stringify({ ok: false }));
  assert.equal(inspectBuild(dir), "failed");
  fs.utimesSync(first, 1, 1);
  fs.utimesSync(file, Date.now() / 1000 + 10, Date.now() / 1000 + 10);
  assert.equal(inspectBuild(dir), "unchecked");
});

test("a radio listener retains the dialogue without creating an absent actor", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-radio-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const line = { id: "s1_02", dialogue: true, speaker: "hale", to: "ellis", text: "When?" };
  fs.writeFileSync(path.join(dir, "episode.json"), JSON.stringify({ lines: [line] }));
  fs.writeFileSync(path.join(dir, "timeline.json"), JSON.stringify({ entries: [{ id: line.id, start: 2, end: 3 }] }));
  const input = { duration: 4, actors: new Set(["hale", "you"]) };
  const radio = speechFromEpisode(dir, input);
  assert.equal(radio.list[0].actor, "hale");
  assert.equal(radio.list[0].to, undefined);
  assert.match(radio.notes[0], /off stage/);
  assert.equal(speechFromEpisode(dir, { ...input, map: { ellis: "you" } }).list[0].to, "you");
});

function film() {
  const lines = [
    { kind: "bar", scene: 1, id: "a", segment: 1 },
    { kind: "narration", id: "b", scene: 1, segment: 1, dialogue: true },
    { kind: "card", id: "c", scene: 1, segment: 1, card: { type: "status" } },
    { kind: "narration", id: "d", scene: 1, segment: 2, text: "Together: six out of ten." },
    { kind: "narration", id: "e", scene: 1, segment: 2, text: "The driver file closed." },
  ];
  const id = "s01";
  const data = {
    compiled: { scene: 1, from: 0, lines: ["b"], filmQA: { status: "pass" } },
    speech: [{ line: "b" }],
    overlays: { statusCards: [{ id: "c", t: 4 }] },
  };
  const edit = { places: [{ id }], overlays: { scorecard: { lines: [lines[3]] }, fileclosed: { start: 12 } } };
  return {
    ep: { episode_id: "H3-E123", front: { status: "locked" }, roles: { scorecard: 2 }, lines },
    timeline: {
      estimated: false,
      duration: 12,
      entries: lines.map((l, i) => ({ ...l, start: i * 2, end: i * 2 + 2 })),
    },
    voice: { lines: Object.fromEntries(["b", "d", "e"].map((k) => [k, { duration: 2 }])) },
    compilation: {
      episode: "H3-E123",
      episodes: [{ name: "p01" }],
      filmQA: { checked: 1, unchecked: 0, blocked: 0 },
    },
    chunks: [{ name: "p01", edit }],
    stages: [{ id, data }],
  };
}

test("set concerns reach the screening without changing legacy reports", () => {
  const f = film();
  assert.equal(pilotCoverage(f).productionDesign, undefined);
  f.compilation.productionDesign = { status: "blocked", checked: 1, missingAssets: 2 };
  const result = pilotCoverage(f);
  assert.equal(pilotStatus(result), "review");
  assert.ok(result.review.includes("production-design"));
  assert.equal(result.productionDesign.missingAssets, 2);
});

test("fight timing clips takes to the action and separates dialogue, narration and room for effects", () => {
  const f = film();
  const stage = f.stages[0].data;
  stage.duration = 9;
  stage.todo = [
    { kind: "fight", t0: 3, t1: 5 },
    { kind: "fight", t0: 4, t1: 7.25 },
  ];
  assert.deepEqual(pilotCoverage(f).voice.fights, {
    marks: 2,
    durationS: 4.25,
    narrationS: 1.25,
    dialogueS: 1,
    withoutVoiceS: 2,
  });
  stage.todo[1].t1 = 10;
  assert.ok(pilotCoverage(f).missing.includes("fight-clock"));
  f.timeline.estimated = true;
  assert.equal(pilotCoverage(f).voice.fights, null);
});

test("a complete edit can go to a screening, never to an automatic approval", () => {
  const result = pilotCoverage(film());
  assert.deepEqual(result.missing, []);
  assert.equal(pilotStatus(result), "ready-for-screening");
});

test("a pilot cannot pass with estimated speech, a missing card, an omitted ending or a repeated cut", () => {
  const f = film();
  f.timeline.estimated = true;
  delete f.voice.lines.b;
  f.chunks[0].edit.places.push({ id: "s01" });
  delete f.chunks[0].edit.overlays.fileclosed;
  delete f.stages[0].data.overlays;
  const result = pilotCoverage(f);
  assert.deepEqual(result.missing, ["voice", "recorded-timeline", "story-scenes", "silent-cards", "ending"]);
  assert.equal(pilotStatus(result), "incomplete");
});

test("a retake or a shifted scene cannot pass on matching IDs alone", () => {
  const f = film();
  f.voice.lines.b.duration = 3;
  f.stages[0].data.compiled.from = 1;
  assert.deepEqual(pilotCoverage(f).missing, ["recorded-timeline", "scene-clock"]);
  f.voice.lines.b.duration = 2;
  f.timeline.entries[1].text = "A different take";
  assert.ok(pilotCoverage(f).missing.includes("recorded-timeline"));
});

test("track deferred work independently of stream integrity", () => {
  const f = film();
  f.voice.lines.b.qc_ok = false;
  f.stages[0].data.speech = [];
  f.stages[0].data.todo = [{ kind: "show" }];
  const result = pilotCoverage(f);
  assert.deepEqual(result.review, ["voice-qc", "off-camera-dialogue", "hand-work"]);
  assert.equal(pilotStatus(result), "review");
  assert.deepEqual(result.voice.offCamera, ["b"]);
});

test("cast names survive free-form stage notes, including passengers, pairs and radio calls", () => {
  const roster = new Map(["nell", "mara", "kit", "dad", "lin", "sid"].map((id) => [id, { id }]));
  const raw = [
    "Nell gripping your arm",
    "Mara driving coach six",
    "Kit with Dad",
    "Sid and Lin on radio",
    "a driver beside Nell",
  ];
  const cast = { cast: { items: raw.map((who) => ({ who, state: "" })) } };
  const out = castNotes(cast, roster).cast.items;
  assert.deepEqual(
    out.map((i) => i.who),
    ["nell", "mara", "kit", "dad", "sid", "lin", raw[4]],
  );
  assert.deepEqual(
    out.filter((i) => remoteCast(i.state)).map((i) => i.who),
    ["sid", "lin"],
  );
  assert.equal(out[1].state, "driving coach six");
  assert.equal(cast.cast.items[0].who, raw[0]);
  assert.equal(remoteCast("at the window and on radio"), false);
});
