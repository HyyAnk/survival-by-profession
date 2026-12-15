import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { blockSig, loadModel } from "./blocks.mjs";
import { blockWorkers, renderWorkers } from "../lib/render-workers.mjs";
import { captureBlocks, groupBlocks, measuredStats } from "./block-capture.mjs";
import { resolveFastMode } from "./fast-render.mjs";

test("only blocks with visible Situation Bar frames depend on its renderer", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-bar-hash-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const constants = { DURATION: 3, PLACES: [], SHOWS: [], CAPTURE_BINDINGS: [],
    OVERLAY_WINDOWS: [{ id: "h3-bar-0", start: 1, end: 2 }], MASTER_FADE_IN: 0, MASTER_FADE_OUT: 0 };
  fs.writeFileSync(path.join(dir, "index.html"), [
    '<div data-composition-id="main" data-duration="3">',
    '<div id="h3-bar-0" data-start="1" data-duration="1"></div>',
    '<div id="h3-scorecard" class="clip score" data-start="2" data-duration="1"></div></div>',
    ...Object.entries(constants).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`),
  ].join("\n"));
  const model = await loadModel(dir);
  const key = (f, barRenderer) => blockSig(model, f, f + 30, { barRenderer }).hash;
  assert.equal(key(0), key(0, "v1"));
  assert.notEqual(key(30), key(30, "v1"));
  assert.notEqual(key(30, "v1"), key(30, "v2"));
  assert.equal(key(30), key(30, null));
  assert.equal(key(60), key(60, "v1"));
  // Old cropped scorecards must never be reused. Adjacent blocks stay valid.
  const full = (f) => blockSig(model, f, f + 30).lines.includes("scorecard full-frame-v1");
  assert.deepEqual([full(0), full(30), full(60)], [false, false, true]);
});

test("all renderer options resolve to a whole count between 1 and 4", () => {
  for (const [value, expected] of [[undefined, 4], [999, 4], ["8", 4], [0, 1], [-7, 1],
    ["2.9", 2], ["bad", 4], [Infinity, 4], [1, 1], [3, 3]]) {
    assert.equal(renderWorkers(value), expected);
  }
  assert.deepEqual([1, 450, 451, 1351, 5000].map((n) => blockWorkers(10, n, 30)), [1, 1, 2, 4, 4]);
  assert.equal(blockWorkers(2, 9000, 30), 2);
});

test("a shared composition cannot cross a gap, chunk, card, or change of mounted places", () => {
  const block = (i, extra = {}) => ({ chunk: "p01", f0: i * 30, f1: (i + 1) * 30, mount: ["a"], ...extra });
  assert.deepEqual(groupBlocks([]), []);
  const items = [block(0), block(1), block(2), block(4), block(5, { card: true }),
    block(6), block(7, { mount: ["b"] }), block(8, { mount: ["b", "c"] }),
    block(9, { mount: ["b", "c"] }), block(10), block(11, { chunk: "p02" })];
  const groups = groupBlocks(items);
  assert.deepEqual(groups.map((g) => g.length), [3, 1, 1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(groups.flat(), items);
});

test("fallback stays available and explicit opt-out wins over the environment", () => {
  assert.equal(resolveFastMode({ noFast: true, env: "1" }).enabled, false);
  assert.equal(resolveFastMode({ fast: "0", env: "1" }).enabled, false);
  assert.equal(resolveFastMode({ env: "0" }).enabled, false);
  assert.equal(resolveFastMode({ fast: true, env: "0" }).forced, true);
});

test("an already mounted scene is not billed a second startup in the speed estimate", () => {
  const stats = measuredStats([{ mount: 8, ms: 18000 }, { mount: 0, ms: 10000 }], 20, 28, 25);
  assert.equal(stats.rate, 1);
  assert.equal(stats.per_block, 8);
  assert.equal(stats.last.reused, 1);
});

test("a missing fast worker retries each exact block, cleans up and honors forced mode", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-block-test-"));
  const envPath = process.env.PATH;
  t.after(() => {
    process.env.PATH = envPath;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const constants = { DURATION: 120, PLACES: [{ id: "a", start: 0, duration: 120 }], SHOWS: [],
    OVERLAY_WINDOWS: [], CAPTURE_BINDINGS: [], MASTER_FADE_IN: 0, MASTER_FADE_OUT: 0 };
  const lines = Object.entries(constants).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`);
  fs.writeFileSync(path.join(dir, "index.html"), [
    '<div data-composition-id="main" data-duration="120"></div>', ...lines,
    "renderDeterministic(0);", "const t = Math.max(0, Math.min(DURATION, e.detail.time));",
    'window.__timelines["main"] = tl;',
  ].join("\n"));
  const model = await loadModel(dir);
  const blocks = [0, 1800].map((f0) => ({ f0, f1: f0 + 1800, chunk: "p01", mount: ["a"] }));
  const starts = [];
  process.env.PATH = dir; // exercise spawn failure without opening a GPU context
  const options = {
    model, blocks, workers: 42, mode: { enabled: true, forced: false },
    destination: (b) => path.join(dir, `${b.f0}.mp4`),
    onStart() {}, onDone() {},
    fallback(name, file, frames, count) {
      const html = fs.readFileSync(path.join(dir, name), "utf8");
      starts.push(Number(html.match(/const __T0 = ([\d.]+);/)[1]));
      assert.equal(count, 4);
      assert.equal(frames, 1800);
      assert.match(html, /data-duration="60"/);
    },
  };
  await captureBlocks(options);
  assert.deepEqual(starts, [0, 60]);
  await assert.rejects(captureBlocks({ ...options, mode: { enabled: true, forced: true } }), /ENOENT/);
  assert.deepEqual(starts, [0, 60]);
  assert.deepEqual(fs.readdirSync(dir), ["index.html"]);
});
