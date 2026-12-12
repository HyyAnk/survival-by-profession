import test from "node:test";
import assert from "node:assert/strict";
import { timedTracker } from "../compile/tracker-cues.mjs";
import { trackerFrame } from "../../../channel/h3/engine/tracker-frame.js";
import { updateShowOverlays } from "../../../channel/h3/engine/show-overlay.js";
import { seatPair, hatchReach } from "./blocking.mjs";
import { soundReactions } from "./reaction.mjs";

const map = {
  t0: 20, footer: "U-9 TRACKER LOST", dots: [{ id: "U-9", label: "U-9", offAt: 20.6, at: [0.2, 0.3] }],
  rings: [{ label: "SIGNAL LOST" }, { label: "OTHER" }],
};
const lines = [
  { id: "bridge", a: 10, text: "People cross the bridge." },
  { id: "unit", a: 24, text: "U-9 never came in.", speaker: "teo" },
  { id: "lost", a: 27, text: "Its tracker went off at 19:22.", speaker: "teo" },
];

test("unit, loss and neutral states survive reverse seeking and Part offsets", () => {
  const spec = timedTracker(map, lines);
  for (const offset of [0, 144.496]) {
    const stage = { ...spec, t0: spec.t0 + offset };
    const at = t => trackerFrame(stage, t + offset);
    assert.equal(at(27).footer, "U-9 TRACKER LOST");
    assert.equal(at(27).rings.length, 2);
    assert.equal(at(23.999).dots[0].label, undefined);
    assert.equal(at(24).dots[0].label, "U-9");
    assert.equal(at(26.999).dots[0].offAt, undefined);
    assert.equal(at(26.999).rings.length, 1);
    assert.equal(at(26.999).footer, "VEHICLE LOCATIONS");
    assert.equal(at(27).dots[0].offAt, offset + 27);
  }
  assert.equal(trackerFrame(map, 25), map);
});

test("no loss inferred from bridge, missing unit, or an unrelated vehicle", () => {
  assert.throws(() => timedTracker(map, []), /Missing spoken/);
  for (const text of ["They stopped on the bridge.", "U-8 lost signal.", "U-9 is late."]) {
    const frame = trackerFrame(timedTracker(map, [...lines.slice(0, 2), { id: "x", a: 26, text }]), 99);
    assert.equal(frame.dots[0].offAt, undefined);
    assert.equal(frame.footer, "VEHICLE LOCATIONS");
  }
});

test("the WebCodecs capture sees the map and clears it on backward seek", () => {
  const labels = [];
  const ctx = new Proxy({
    measureText: text => ({ width: text.length * 7 }),
    fillText: text => labels.push(text),
  }, { get: (target, key) => target[key] ?? (() => {}) });
  const canvas = { width: 1920, height: 1080, getContext: () => ctx };
  const shows = [{ ...timedTracker(map, lines), mode: "route", t1: 33, map: { roads: [], landmarks: [] } }];
  updateShowOverlays(canvas, shows, 28);
  assert.equal(canvas._h3ShowDirty, true);
  assert.ok(labels.includes("U-9 TRACKER LOST"));
  labels.length = 0;
  updateShowOverlays(canvas, shows, 22);
  assert.ok(!labels.some(text => /U-9|LOST/.test(text)));
  updateShowOverlays(canvas, shows, 19);
  assert.equal(canvas._h3ShowDirty, false);
});

test("a chair can move and rotate, missing and duplicate seats block staging", () => {
  const bench = { type: "chair", id: "b", pos: [3, 0, 5], width: 2, depth: 0.5, yaw: Math.PI/2, seatH: 0.42 };
  const seats = prefabs => seatPair({ prefabs }, "b");
  assert.deepEqual(seats([bench]).map(s => s.pos), [[3.41, 4.5], [3.41, 5.5]]);
  assert.throws(() => seats([]), /anchor/);
  assert.throws(() => seats([bench, bench]), /anchor/);
  assert.throws(() => seats([{ ...bench, width: 0.5 }]), /fit/);
  assert.throws(() => hatchReach({ prefabs: [{ ...bench, type: "hinged_door" }] }, "b"), /hatch/);
});

test("an event respects existing work, is idempotent and fails atomically on conflict", () => {
  const actors = { a: { motion: {} }, b: { motion: {} }, c: { motion: {} } };
  const e = { id: "door", target: [0, 1, 2], time: 3, listeners: { a: "turn", b: "glance", c: "busy" } };
  const result = soundReactions(actors, e, 10);
  assert.equal(result.length, 2);
  assert.ok(result.every(r => r.t0 > e.time) && result[1].t0 > result[0].t0);
  assert.deepEqual(soundReactions(actors, e, 10), result);
  assert.equal(actors.a.motion.look.length, 1);
  assert.equal(actors.c.motion.look, undefined);
  actors.b.motion.look.push({ t0: 4, t1: 5 });
  const before = structuredClone(actors);
  assert.throws(() => soundReactions(actors, { ...e, time: 3.3 }, 10), /conflict for b/);
  assert.deepEqual(actors, before);
});
