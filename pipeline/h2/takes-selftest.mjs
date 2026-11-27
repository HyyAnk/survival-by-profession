#!/usr/bin/env node
// Self-test for pipeline/h2/takes.mjs (Master Take round 3, 2026-11-27): expand → collapse round trip, takeIdAt, takeView, sfx split.
//   node pipeline/h2/takes-selftest.mjs        exit 1 on any failure
import assert from "node:assert/strict";
import { expandTakes, collapseTakes, takeIdAt, takeView, isTakeMaster, isTakeFollower } from "./takes.mjs";

const meta = [
  { id: "a", start: 10, end: 14, clause: "You run." },
  { id: "b", start: 14, end: 17.5, clause: "They follow." },
  { id: "c", start: 17.5, end: 22, clause: "The door holds." },
  { id: "d", start: 22, end: 25, clause: "Alone shot." },
];
const byId = Object.fromEntries(meta.map((m) => [m.id, m]));
const part = [
  { id: "a", take: ["a", "b", "c"], stage: { plate: "p", actors: [] }, sfx: [{ name: "x", at: 1 }, { name: "y", at: 5 }, { name: "z", at: 9 }] },
  { id: "b", takeOf: "a", fx: { vignette: 0.5 } },
  { id: "d", stage: { plate: "q", actors: [] } },
];
let n = 0;
const ok = (name, fn) => { fn(); n++; console.log(`  ok ${name}`); };

const ex = expandTakes(part, byId);
ok("expand gives every shot of the take", () => assert.deepEqual(ex.map((s) => s.id), ["a", "b", "c", "d"]));
ok("offsets and take length", () => {
  assert.equal(ex[0].stage.take.offset, 0); assert.equal(ex[1].stage.take.offset, 4); assert.equal(ex[2].stage.take.offset, 7.5);
  assert.equal(ex[2].stage.take.dur, 12); assert.ok(isTakeMaster(ex[0]) && isTakeFollower(ex[2]) && !ex[3].stage.take);
});
ok("master sfx dealt out by window", () => {
  assert.deepEqual(ex[0].sfx.map((c) => [c.name, c.at]), [["x", 1]]);
  assert.deepEqual(ex[1].sfx.map((c) => [c.name, c.at]), [["y", 1]]);
  assert.deepEqual(ex[2].sfx.map((c) => [c.name, c.at]), [["z", 1.5]]);
});
ok("follower stub keeps its own fields", () => assert.equal(ex[1].fx.vignette, 0.5));

const co = collapseTakes(ex.map((s) => ({ ...s, ...byId[s.id], stage: s.stage })));
ok("collapse = one entry per take", () => assert.deepEqual(co.map((s) => s.id), ["a", "d"]));
ok("collapsed clock = the whole take", () => { assert.equal(co[0].start, 10); assert.equal(co[0].end, 22); assert.equal(co[0].stage.time, undefined); });
ok("takeShots + takeClause", () => {
  assert.deepEqual(co[0].takeShots.map((x) => [x.id, x.off]), [["a", 0], ["b", 4], ["c", 7.5]]);
  assert.equal(co[0].takeClause, "You run. They follow. The door holds.");
});
ok("takeIdAt picks the shot a time falls in", () => {
  assert.equal(takeIdAt(co[0], 0.2), "a"); assert.equal(takeIdAt(co[0], 4), "b"); assert.equal(takeIdAt(co[0], 7.49), "b");
  assert.equal(takeIdAt(co[0], 11.9), "c"); assert.equal(takeIdAt(co[1], 2), "d"); assert.equal(takeIdAt(co[0], NaN), "a");
});
ok("takeView on part-file shots = expand + collapse", () => assert.deepEqual(takeView(part, byId).map((s) => s.id), ["a", "d"]));
ok("takeView leaves plain shots alone", () => { const p = [{ id: "d", stage: { plate: "q" } }]; assert.equal(takeView(p, byId)[0], p[0]); });
console.log(`takes-selftest: ${n} passed`);
