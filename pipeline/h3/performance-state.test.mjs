import assert from "node:assert/strict";
import { test } from "node:test";
import { performanceMemory, restoreHands } from "./compile/performance-state.mjs";
import { directPerformance } from "./compile/performance.mjs";
import { eyeTrack } from "../../channel/h3/engine/eye-cues.js";

const worried = { pose: "worried", persist: "day" };
const cue = { line: "a", actor: "june", status: "applied", ...worried };
const handoff = { line: "a", give: "radio", to: "june", toHand: "L", status: "planned" };
const scene = (n, day = 0, bar = {}) => ({
  n,
  day,
  bar,
  lines: [{ direction: { actor: "june", performance: worried } }],
});
const episode = () => performanceMemory({ episode_id: "H3-E999" });
test("day changes, flashbacks and explicit resets respect each actor's scope", () => {
  const m = episode();
  const a = m.begin(scene(1)).finish([cue, { ...cue, actor: "you", persist: "episode" }], [handoff]);
  const flash = m.begin(scene(2, 3, { memory: true }));
  assert.deepEqual(flash.opening, { props: [], expressions: [] });
  assert.deepEqual(flash.finish([cue], [handoff]).closing, flash.opening);
  const same = m.begin(scene(3));
  assert.deepEqual(same.opening, a.closing);
  const next = m.begin(scene(4, 1));
  assert.deepEqual(next.opening.props, []);
  assert.deepEqual(
    next.opening.expressions.map((x) => x.actor),
    ["you"],
  );
  next.finish([{ ...cue, actor: "you", persist: "clear" }], []);
  assert.deepEqual(m.begin(scene(5, 1)).opening.expressions, []);
  assert.deepEqual(episode().begin(scene(1)).opening.expressions, []);
});
test("unverified transfers, released items, hand-edited stages and tampered snapshots cannot seed the next scene", () => {
  const m = episode();
  assert.deepEqual(m.begin(scene(1)).finish([cue], [{ ...handoff, status: "review" }]).closing, {
    props: [],
    expressions: [],
  });
  const released = m
    .begin(scene(2))
    .finish([{ ...cue, status: "blocked" }], [handoff], [{ name: "radio", attach: [{ mode: "floor" }] }]);
  assert.deepEqual(released.closing, { props: [], expressions: [] });
  const performance = episode().begin(scene(1)).finish([cue], [handoff]);
  for (const old of [
    { compiled: { performance }, hand: true },
    { compiled: { performance }, todo: { done_by: "owner" } },
    { compiled: { performance: { ...performance, closing: released.closing } } },
  ]) {
    const fresh = episode();
    fresh.begin(scene(1)).resume(old);
    fresh.begin(scene(2)).resume(null);
    const retry = fresh.begin(scene(3));
    assert.equal(retry.missing, 1);
    assert.deepEqual(retry.opening, released.closing);
    assert.equal(retry.finish([], []).incompleteFrom, 1);
  }
});
test("manual staging and occupied hands win without losing or cloning the original item", () => {
  const people = new Map([
    ["you", { id: "you", hands: { R: "radio.walkie", props: { R: "radio" } } }],
    ["june", { id: "june", hands: { L: "pen" } }],
  ]);
  const issues = [];
  const restore = (staged) =>
    restoreHands(
      people,
      staged,
      [{ actor: "june", prop: "radio", hand: "L" }],
      [{ prop: "radio", id: "radio.walkie" }],
      (s) => issues.push(s),
    );
  restore([]);
  assert.equal(people.get("june").hands.L, "pen");
  delete people.get("june").hands.L;
  restore([{ who: "you", hand: "R" }]);
  assert.equal(issues.length, 2);
  assert.equal(people.get("you").hands.R, "radio.walkie");
  restore([]);
  assert.equal(people.get("you").hands.R, null);
  assert.equal(people.get("june").hands.props.L, "radio");
});
test("the listener waits for arrival and never responds to a blocked approach", () => {
  const june = { motion: { segs: [] }, exprTracks: [{ kind: "blink_or", expr: "focused", t0: 0, t1: 6 }] };
  const direction = { actor: "you", spatial: { to: "june" }, reaction: worried };
  const lines = [
    { id: "a", a: 0, b: 2, direction },
    { id: "b", a: 2, b: 6, direction, spatialPlan: { arrive: 4 } },
  ];
  const [blocked, applied] = directPerformance({ actors: { june }, duration: 6 }, lines, ["june"], []);
  assert.equal(blocked.status, "blocked");
  assert.equal(applied.t0, 4.16);
  assert.equal(june.exprTracks[0].t1, 4.16);
});
test("expressions resume after a transient beat, protect dialogue and clear back to the original face", () => {
  const locked = { t0: 2, t1: 3, expr: "shout" };
  const base = { kind: "blink_or", expr: "focused" };
  const june = {
    exprTracks: [{ ...base, t0: 0, t1: 2 }, locked, { ...base, t0: 3, t1: 7 }],
    motion: { segs: [{ t0: 0, clip: "idle" }] },
  };
  const line = (id, a, b, performance) => ({ id, a, b, direction: { actor: "june", performance } });
  const records = directPerformance(
    { duration: 7, actors: { june }, speech: [{ actor: "june", t0: 1, t1: 2 }] },
    [
      line("a", 1, 2, { pose: "sad", gesture: "hesitate", gaze: "down" }),
      line("b", 2, 3, { pose: "sad" }),
      line("c", 4, 5, { pose: "relieved", persist: "clear" }),
    ],
    ["june"],
    [cue],
  );
  assert.deepEqual(
    records.map((s) => s.status),
    ["partial", "blocked", "applied"],
  );
  assert.equal(june.motion.add, undefined);
  assert.ok(june.exprTracks.includes(locked));
  assert.deepEqual(
    june.exprTracks.map((s) => s.expr),
    ["worried", "sad", "shout", "worried", "relieved", "focused"],
  );
  const gaze = eyeTrack(june.eyes);
  const sample = (t) => {
    const state = { gazeX: 0, gazeY: 0, blink: 0 };
    gaze(state, t);
    return state.gazeY;
  };
  const first = sample(1.25);
  assert.ok(first > 0);
  assert.equal(sample(6), 0);
  assert.equal(sample(1.25), first);
});
