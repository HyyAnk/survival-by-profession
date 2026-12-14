import test from "node:test";
import assert from "node:assert/strict";
import { createTileStream, warmRoute } from "../../../channel/h3/engine/city-stream.js";
import { adaptivePreview } from "../../../channel/h3/viewer/world-preview.js";
import { PerspectiveCamera } from "../../../channel/h3/vendor/three.module.js";

test("route collects once per level and supports abort and retry", async () => {
  const seen = [], signal = new AbortController();
  const visit = (id, add) => add(id, () => seen.push(id));
  const route = [1, 1, 2];
  await assert.rejects(warmRoute(route, visit, { signal: signal.signal, progress(n) { if (n === 1) signal.abort(); } }), { name: "AbortError" });
  assert.deepEqual(seen, [1]);
  assert.equal((await warmRoute(route, visit)).size, 2);
  assert.deepEqual(seen, [1, 1, 2]);
  assert.equal((await warmRoute([], visit)).size, 0);
});

test("stream shares in-flight work, preserves visible levels and disposes evicted geometry", () => {
  let runs = 0, disposed = 0;
  const create = key => ({ key, levels: [], shown: 0, group: { visible: true, remove() {} } });
  const a = create("a"), b = create("b");
  const stream = createTileStream(function* (tile, level) {
    ++runs;
    yield;
    tile.levels[level] = { traverse(fn) { fn({ geometry: { dispose() { ++disposed; } }, userData: {} }); } };
  }, [], 1);
  assert.equal(stream.request(a, 0), stream.request(a, 0));
  stream.ensure(a, 0);
  stream.request(b, 1);
  stream.pump(100);
  assert.equal(runs, 2);
  stream.trim(new Set(["b/1"]));
  assert.equal(disposed, 0);
  stream.trim();
  assert.equal(disposed, 1);
  assert.ok(a.levels[0]);
  assert.equal(stream.pending, 0);
});

test("auto preview restores full output when still or capturing", () => {
  const c = new PerspectiveCamera(), sizes = [];
  const p = adaptivePreview({setSize: w => sizes.push(w)}, c);
  assert.equal(p.update(0), false);
  c.position.x++;
  assert.equal(p.update(5), true);
  assert.equal(p.update(10, true), false);
  assert.equal(p.update(12), true);
  assert.equal(p.update(400), false);
  assert.deepEqual(sizes, [1280, 1920, 1280, 1920]);
});
