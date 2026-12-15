import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  cachedBlock,
  recordBlock,
  saveRecord,
  readRecord,
  intact,
  fingerprint,
  deliveryKey,
  sameDelivery,
  publishFilm,
} from "./production-cache.mjs";
import { audioPlan } from "./production-audio.mjs";
import { inspectBlocks, pruneCache } from "./production-plan.mjs";
import { blockLimit, claimEpisode, diskPlan, checkpoint } from "./production-run.mjs";
import { loadModel, planBlocks } from "./blocks.mjs";

function scratch(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-h3-production-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const block = (id, f0 = 0) => ({
  hash: id.repeat(16),
  lines: ["place " + id],
  chunk: "p01",
  places: [id],
  gf0: f0,
  f0,
  f1: f0 + 30,
});
function put(dir, b) {
  const file = path.join(dir, b.hash + ".mp4");
  fs.writeFileSync(file, "block " + b.hash);
  b.proof = recordBlock(dir, b);
  return file;
}

test("a same-length damaged file, missing signature and truncated metadata are cache misses", (t) => {
  const dir = scratch(t),
    a = block("a"),
    b = block("b", 30),
    file = put(dir, a);
  put(dir, b);
  const prior = fs.statSync(file);
  fs.writeFileSync(file, "BLOCK " + a.hash);
  fs.utimesSync(file, prior.atime, prior.mtime);
  const chunks = [{ id: "p01", M: { fps: 30 }, blocks: [a, b] }];
  const plan = inspectBlocks(chunks, dir, { forced: new Set(), verify: true, dry: true });
  assert.deepEqual(
    plan.map((x) => x.cached),
    [false, true],
  );
  assert.match(plan[0].why, /checksum/);
  const json = path.join(dir, b.hash + ".json");
  fs.writeFileSync(json, "{");
  assert.match(cachedBlock(dir, b, {}).error, /signature/);
  fs.unlinkSync(json);
  assert.equal(cachedBlock(dir, b, {}).proof, undefined);
});

test("legacy blocks migrate only after validating the actual media, never in a dry run", (t) => {
  const dir = scratch(t),
    b = block("a"),
    model = { W: 160, H: 90, fps: 30 };
  const file = path.join(dir, b.hash + ".mp4"),
    json = path.join(dir, b.hash + ".json");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "testsrc2=size=160x90:r=30:d=1",
    "-c:v",
    "libx264",
    "-x264-params",
    "colorprim=bt709:transfer=bt709:colormatrix=bt709:range=tv",
    "-an",
    file,
  ]);
  saveRecord(json, { sig: b.lines });
  const legacy = cachedBlock(dir, b, model, { dry: true });
  assert.ok(legacy.proof, legacy.error);
  assert.equal(readRecord(json).proof, undefined);
  assert.ok(cachedBlock(dir, b, model).proof);
  assert.equal(readRecord(json).proof.sha256, fingerprint(file).sha256);
  assert.equal(cachedBlock(dir, { ...b, lines: ["different"] }, model).proof, undefined);
});

test("a final belongs to the exact order, picture outputs and audio, including after a forced capture", (t) => {
  const dir = scratch(t),
    a = block("a"),
    b = block("b", 30);
  const f = put(dir, a);
  put(dir, b);
  const master = { sha256: "master" };
  const key = deliveryKey([a, b], master),
    man = { final: { ...fingerprint(f), delivery: key } };
  assert.ok(sameDelivery(man, f, key, true));
  for (const next of [
    deliveryKey([b, a], master),
    deliveryKey([a], master),
    deliveryKey([a, b], { sha256: "changed" }),
    deliveryKey([{ ...a, proof: b.proof }, b], master),
    deliveryKey([a, block("c")], master),
  ])
    assert.equal(sameDelivery(man, f, next), false);
  fs.writeFileSync(f, "damaged");
  assert.equal(sameDelivery(man, f, key), false);
});

test("parts are mixed independently but master keys include order, duration and target", (t) => {
  const dir = scratch(t),
    chunks = ["a", "b"].map((id) => ({ id, M: { audioSig: id, frames: 30, duration: 1, fps: 30 } }));
  const plan = audioPlan(dir, chunks, -14);
  for (const p of plan.parts) {
    fs.writeFileSync(p.file, "pcm");
    saveRecord(p.file + ".json", { key: p.key, proof: fingerprint(p.file) });
  }
  assert.notEqual(plan.key, audioPlan(dir, [...chunks].reverse(), -14).key);
  assert.notEqual(plan.key, audioPlan(dir, chunks, -16).key);
  chunks[1].M.duration = 0.99;
  const edit = audioPlan(dir, chunks, -14);
  assert.deepEqual(
    edit.parts.map((p) => p.hit),
    [true, false],
  );
  assert.notEqual(plan.key, edit.key);
  fs.truncateSync(plan.parts[0].file, 0);
  assert.equal(audioPlan(dir, chunks, -14).parts[0].hit, false);
});

test("failed scans and failed promotions leave the previous film at its path", (t) => {
  const dir = scratch(t),
    final = path.join(dir, "demo.mp4"),
    next = path.join(dir, "new.mp4");
  fs.writeFileSync(final, "previous");
  fs.writeFileSync(next, "verified");
  assert.throws(() => publishFilm(next, final, { status: "incomplete" }, false), /incomplete/);
  assert.throws(() => publishFilm(next + "-missing", final, { status: "pass" }, false));
  assert.equal(fs.readFileSync(final, "utf8"), "previous");
  publishFilm(next, final, { status: "review" }, true);
  assert.equal(fs.readFileSync(final, "utf8"), "verified");
  assert.equal(fs.readFileSync(path.join(dir, "demo.prev.mp4"), "utf8"), "previous");
  assert.equal(readRecord(final + ".qa.json").file, final);
});

test("only the owner can mutate an episode, other episodes remain available", async (t) => {
  const a = scratch(t),
    b = scratch(t);
  const release = await claimEpisode(a);
  try {
    await assert.rejects(claimEpisode(a), /Another H3 render/);
    const other = await claimEpisode(b);
    other();
  } finally {
    release();
  }
  const again = await claimEpisode(a);
  again();
});

test("a 90 minute plan has no frame gaps, and progress counts frames separately from completion", (t) => {
  const out = scratch(t),
    total = 90 * 60 * 30;
  const blocks = planBlocks({
    fps: 30,
    frames: total,
    C: { PLACES: { value: [{ start: 0 }] }, OVERLAY_WINDOWS: { value: [] } },
  });
  assert.equal(blocks.length, 60);
  assert.equal(blocks.at(-1).f1, total);
  blocks.forEach((b, i) => assert.equal(b.f0, blocks[i - 1]?.f1 ?? 0));
  const job = checkpoint({ out, blocks, audio: { parts: [] }, ep: "test", fps: 30 });
  job.rendered(blocks[0], 70);
  job.finish("paused", { remaining: 59 });
  const state = readRecord(path.join(out, "production.json"));
  assert.equal(state.phase, "paused");
  assert.equal(state.summary.readyFrames, 2700);
  assert.equal(state.summary.frames, total);
  assert.equal(state.summary.picturePercent, 1.6);
  assert.ok(diskPlan({ total, fps: 30, pending: total, parts: [], masterCached: true }) > total * 2);
  for (const invalid of [true, "-1", "0", "NaN", "1.1", "1e2"]) assert.throws(() => blockLimit(invalid));
  assert.equal(blockLimit("2"), 2);
  assert.equal(blockLimit(), Infinity);
});

test("input changes during capture are detected, and cleanup respects other files", async (t) => {
  const dir = scratch(t),
    file = path.join(dir, "index.html");
  const fields = {
    DURATION: 3,
    PLACES: [],
    SHOWS: [],
    CAPTURE_BINDINGS: [],
    OVERLAY_WINDOWS: [],
    MASTER_FADE_IN: 0,
    MASTER_FADE_OUT: 0,
  };
  fs.writeFileSync(
    file,
    [
      '<div data-composition-id="main" data-duration="3"></div>',
      ...Object.entries(fields).map(([k, v]) => "const " + k + " = " + JSON.stringify(v) + ";"),
    ].join("\n"),
  );
  const model = await loadModel(dir);
  model.assertCurrent();
  fs.appendFileSync(file, " ");
  assert.throws(() => model.assertCurrent(), /changed during render/);
  const a = block("a"),
    b = block("b");
  const keep = put(dir, a),
    discard = put(dir, b);
  pruneCache(dir, { prev: [a.hash], pcm: [], chunks: [] });
  assert.ok(fs.existsSync(file) && intact(keep, a.proof) && !fs.existsSync(discard));
});
