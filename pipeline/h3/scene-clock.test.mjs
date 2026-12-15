import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { timedBar, timedStatusCards, situationLabel } from "./compile/scene-clock.mjs";
import { compileShowForScene } from "./compile/show.mjs";
import { buildH3Overlays } from "./overlays.mjs";

const opening = { day: 0, from: "16:45 at Bayfront gate" };
const cold = { cold: true, cold_day: 0, text: "COLD OPEN · DAY 0 · BAYFRONT GATE" };
const bar = { id: "b", kind: "bar", day: 0, text: "DAY 0 · 16:00 · POOL DISPATCH" };
const timing = { id: "b", kind: "bar", day_card: 2.4 };

test("cold open shows the clock, preserves the recorded hold and rewinds within Day 0", () => {
  assert.equal(situationLabel(cold, opening), "DAY 0 · 16:45 · BAYFRONT GATE");
  assert.equal(situationLabel({ ...cold, text: "DAY 0 · 16:45 · GATE" }, opening), "DAY 0 · 16:45 · GATE");
  assert.deepEqual(timedBar(bar, timing, cold, opening), {
    ...bar,
    day_card: 2.4,
    day_card_earlier: "45 MINUTES EARLIER",
  });
  assert.equal(timedBar(bar, timing, cold, { day: 0, from: "16:01" }).day_card_earlier, "1 MINUTE EARLIER");
  assert.equal(
    timedBar(bar, { ...timing, day_card_earlier: 30 }, { ...cold, cold_day: 30 }, opening).day_card_earlier,
    30,
  );
});

test("missing, conflicting and non-rewinding clocks cannot fabricate a jump", () => {
  for (const from of [undefined, "25:00", "16:46 to 16:00", "16:00", "15:59"]) {
    assert.deepEqual(timedBar(bar, timing, cold, { day: 0, from }), { ...bar, day_card: 2.4 });
  }
  assert.equal(timedBar(bar, undefined, cold, opening), bar);
  assert.equal(timedBar(bar, { ...timing, id: "a" }, cold, opening), bar);
  assert.equal(timedBar(bar, timing, bar, opening).day_card_earlier, undefined);
});

test("editor notes remain reviewable without exposing instructions or fake plans on screen", () => {
  const run = (show) =>
    compileShowForScene({
      scene: { bar: cold, cast: { show: [show] } },
      L: [],
      people: [],
      placeName: "Gate",
      set: { marks: new Map([["rear_door", { id: "rear_door", x: 2, z: 2 }]]) },
    });
  const c = run("The lobby clock reads 16:45 above coach six. Cut to 45 MINUTES EARLIER, DAY 0.");
  assert.equal(c.shows.length, 0);
  assert.equal(c.unresolved.length, 1);
  const f = run("Floor plan with a rear door").shows[0];
  assert.equal(f.marks[0].label, "REAR DOOR");
  assert.equal(f.marks[0].highlight, true);
  assert.notEqual(run("Dispatch notes").shows[0].mode, "floorplan");
});

test("long survival rules fit on paper and unrevealed words are hidden", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-rule-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const ruleCards = [
    { t: 1, end: 4.2, n: 3, text: "Keep a running generator outdoors, away from the people sleeping inside." },
  ];
  const built = buildH3Overlays({
    compDir: dir,
    videoDir: dir,
    assetsDir: dir,
    places: [{ start: 0, duration: 10, dir, scene: { overlays: { ruleCards } } }],
  });
  assert.match(built.html, /class="txt" style="font-size:62px"/);
  assert.match(built.html, /class="w" style="color:#616161"/);
  assert.match(built.js, /#h3-rule-0 \.w", \{ autoAlpha: 0/);
});

test("silent ledger uses exact line times across a place cut and preserves text", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-ledger-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const rows = [
    { label: "Food", value: "8 days" },
    { label: "Water", value: "620 L" },
  ];
  const statusCards = timedStatusCards({
    start: 12.3,
    cards: [
      { id: "a", t0: 13, t1: 16.2, card: { type: "rule" } },
      { id: "b", t0: 16.3, t1: 19.5, card: { type: "status", label: "DAY 2", items: rows } },
    ],
  });
  const built = buildH3Overlays({
    compDir: dir,
    videoDir: dir,
    assetsDir: dir,
    places: [{ start: 30, duration: 10, dir, scene: { overlays: { statusCards } } }],
  });
  assert.deepEqual(built.windows, [{ id: "h3-status-0", start: 34, end: 37.2, opaque: true }]);
  for (const value of ["DAY 2", "8 days", "620 L"]) assert.ok(built.html.includes(value));
});
