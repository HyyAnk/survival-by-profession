import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ROOT, readJson, writeJson } from "../../lib/common.mjs";
import { previewClock } from "./narrated-clock.mjs";
import { study, wardrobeInput } from "./wardrobe-story.mjs";
import { directStudy } from "./wardrobe-direction.mjs";
import { verifyWardrobeStudy } from "./wardrobe-proof.mjs";
import { wardrobeEvidence } from "../bridge/wardrobe-evidence.mjs";

function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-wardrobe-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("the measured beats stay on one clock across the kitchen return", () => {
  const clock = previewClock(study, Object.fromEntries(study.beats.map((b, i) => [b.id, 1.85 + i * .1])));
  const { episode, timeline } = wardrobeInput(clock);
  assert.equal(timeline.estimated, undefined);
  assert.equal(timeline.parts[0].end, timeline.parts[1].start);
  assert.equal(timeline.parts[1].start, clock.beats.find(b => b.id === "return").t0);
  assert.equal(timeline.parts[1].end, clock.duration);
  assert.deepEqual(episode.lines.map(l => l.id), timeline.entries.map(e => e.id));
  for (const beat of clock.beats) {
    const entry = timeline.entries.find(e => e.id === beat.id);
    assert.deepEqual([entry.start, entry.end], [beat.t0, beat.t1]);
  }
});

test("S3 wardrobe study preserves releases, protective gear and the original landing after camera direction", t => {
  const dir = temporary(t);
  const clock = previewClock(study, Object.fromEntries(study.beats.map(b => [b.id, 2])));
  const { episode, timeline } = wardrobeInput(clock);
  writeJson(path.join(dir, "episode.json"), episode);
  writeJson(path.join(dir, "timeline.json"), { ...timeline, estimated: true });
  const out = path.join(dir, "source");
  execFileSync(process.execPath, [path.join(ROOT, "pipeline/h3/compile-scene.mjs"), dir,
    "--out", out, "--stages-only", "--sets-local", "--estimated-ok", "--no-draft", "--no-plan", "--no-dressing"],
    { windowsHide: true, timeout: 90000 });
  const stages = readJson(path.join(out, "compile_report.json")).stages.map(({ id }) => {
    const load = name => readJson(path.join(out, "stages", id, name + ".json"));
    return { scene: load("scene"), cast: load("cast"), world: load("world") };
  });
  const original = structuredClone(stages);
  directStudy(stages, clock);
  const result = verifyWardrobeStudy(stages);
  assert.deepEqual(result.map(s => s.releases), [["police", "chef", "pilot"], [], ["fire"]]);
  assert.deepEqual(result.map(s => s.resting), [0, 0, 3]);
  assert.deepEqual(result.map(s => s.checks), [5, 0, 2]);
  for (const [i, stage] of stages.entries()) {
    assert.deepEqual(stage.scene.hatMotions, original[i].scene.hatMotions);
    assert.deepEqual(stage.cast, original[i].cast);
  }
  for (const alter of [
    s => s[0].scene.hatMotions[0].mode = "fall",
    s => s[1].cast.actors.sam.hardhat = null,
    s => s[1].scene.hatMotions = s[0].scene.hatMotions,
    s => s[2].cast.actors.pruitt.chefHat = "#fff",
    s => s[2].scene.hatMotions[0].land[0] += .7,
    s => s[2].cast.actors.you.glasses = false,
    s => s[0].scene.camera.shots[2].look0 = [100, 100, 100],
  ]) {
    const broken = structuredClone(stages);
    alter(broken);
    assert.throws(() => verifyWardrobeStudy(broken));
  }
});

test("no local film, build-only and malformed evidence never certify a wardrobe demo", t => {
  const root = temporary(t);
  assert.equal(wardrobeEvidence(root), undefined);
  const dir = path.join(root, "episodes/_h3_demo_wardrobe-test");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "demo.json");
  writeJson(file, { preview: "h3-wardrobe/1", duration: 25, scenes: [] });
  assert.equal(wardrobeEvidence(root), undefined);
  fs.writeFileSync(file, "{");
  assert.equal(wardrobeEvidence(root), undefined);
});
