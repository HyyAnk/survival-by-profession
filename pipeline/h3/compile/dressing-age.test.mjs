import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildSet } from "./set.mjs";
import { dressStage } from "./dressing.mjs";
import { ageDressing, dressingStateAt } from "./dressing-age.mjs";
import { resolveDisaster } from "../../../channel/h3/engine/city-disaster.js";

const views = [{ pos: [0, 1.5, 3.5], look: [0, 1, -4], fov: 70 }];
const parts = world => world.prefabs.flatMap(p => p.parts || []);

function makeFixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-dressing-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "room.json");
  const stateFile = path.join(dir, "room.state.json");
  function visit(day, options = {}) {
    const layout = {
      category: "metro_station", outdoor: false, doors: [], marks: [],
      zones: [{ id: "hall", kind: "corridor", size: [10, 8], at: [0, 0] }],
    };
    const { world, zones, disaster } = buildSet(layout, { day, seed: 49 });
    assert.equal(world.city, undefined, "interiors without a city have their own story clock");
    const report = dressStage({ world, zones, disaster, views, seed: 49, file, stateFile, ...options });
    return { world, report };
  }
  return { visit, file, stateFile };
}

test("canonical room stays byte-identical across later days, replays and flashbacks", t => {
  const { visit, file } = makeFixture(t);
  const first = visit(0);
  const saved = fs.readFileSync(file, "utf8");
  const late = visit(60);
  assert.ok(late.report.aging.surfaces > 0 && late.report.aging.marks > 0 && late.report.aging.sheets > 0);
  assert.equal(late.report.reused, true);
  assert.deepEqual(visit(0).world, first.world);
  assert.deepEqual(visit(60).world, late.world);
  assert.equal(fs.readFileSync(file, "utf8"), saved);
  const visible = (day) => parts(visit(day).world).find(p => p.t === "scuff").o;
  const wear = [0, 1, 3, 7, 15, 30, 60].map(visible);
  assert.ok(wear.every((value, i) => value <= 1 && (!i || value > wear[i - 1])));
});

test("same geometry and site palette, no extra draws, age stays independent of camera", t => {
  const { visit } = makeFixture(t);
  const fresh = visit(60, { aging: false }).world;
  const aged = visit(60).world;
  assert.equal(fresh.prefabs.length, aged.prefabs.length);
  const geometry = world => world.prefabs.map(p => ({
    id: p.id, pos: p.pos, size: p.size, colliders: p.colliders,
    parts: p.parts?.map(({ id, p, s, r }) => ({ id, p, s, r })),
  }));
  assert.deepEqual(geometry(aged), geometry(fresh));
  for (const p of fresh.prefabs.filter(p => p.color != null)) {
    assert.equal(aged.prefabs.find(q => q.id === p.id).color, p.color);
  }
  const baseOnly = parts(visit(60, { views: [] }).world);
  assert.ok(baseOnly.length > 0 && baseOnly.length < parts(aged).length);
  for (const p of baseOnly) assert.deepEqual(p, parts(aged).find(q => q.id === p.id));
});

test("place override disables automatic aging but preserves timed authored state", t => {
  const { visit, stateFile } = makeFixture(t);
  const baseline = visit(20, { aging: false });
  const id = parts(baseline.world).find(p => p.t === "scuff").id;
  const sheet = { id: "evidence", type: "dressing", parts: [{ k: "decal", t: "paper", p: [1, 0.012, 2], s: [0.21, 0.297] }] };
  fs.writeFileSync(stateFile, JSON.stringify({ aging: false, timeline: [
    { day: 30, remove: [sheet.id] }, { day: 15, add: [sheet], remove: [id] },
  ] }));
  const { world, report } = visit(20);
  assert.equal(report.aging, undefined);
  assert.equal(report.state, 2);
  assert.deepEqual(world.prefabs.at(-1), sheet);
  assert.ok(!parts(world).some(p => p.id === id));
  assert.ok(!visit(30).world.prefabs.some(p => p.id === sheet.id));
  assert.ok(parts(visit(3).world).some(p => p.id === id));
});

test("base changes and same-day changes compose in file order, invalid dates fail before a canon write", t => {
  const a = { id: "a", type: "dressing", parts: [] };
  const b = { ...a, id: "b" };
  const updated = { ...b, cut: "keep" };
  const state = { add: [a], remove: ["old"], timeline: [
    { day: 2, remove: ["a"], add: [b] }, { day: 2, add: [updated] },
  ] };
  assert.deepEqual(dressingStateAt(state, 2).add, [updated]);
  assert.deepEqual(dressingStateAt(state, 0).add, [a]);
  assert.deepEqual(dressingStateAt(state, 2).remove, ["old", "a"]);
  const { visit, file, stateFile } = makeFixture(t);
  for (const value of [{ aging: "on" }, { timeline: [{}] },
    { timeline: [{ day: 3, add: [{}] }] }, { timeline: [{ day: 5, add: [a, a] }] }]) {
    fs.writeFileSync(stateFile, JSON.stringify(value));
    assert.throws(() => visit(0), /dressing state/);
    assert.ok(!fs.existsSync(file));
  }
});

test("outdoor stages are left to the existing city disaster layer", () => {
  const world = { outdoor: true, rooms: {}, prefabs: [] };
  assert.equal(dressStage({ world, disaster: { day: 60, decay: 1 } }).skipped, "outdoor or no rooms");
  assert.deepEqual(world.prefabs, []);
});

function traceSample(day, kind, seed = 49) {
  const zones = new Map([["main", { kind }]]);
  const disaster = resolveDisaster({ day }) ?? { day: 0, decay: 0 };
  const floor = { type: "floor_plane", id: "floor_main", tex: "linoleum" };
  const marks = ["scuff", "smudge", "drip", "mat", "paper", "roster"].map(t => ({
    k: "decal", t, id: t, o: t === "mat" ? 1 : 0.6, p: [1, 0.012, 2], n: "y",
  }));
  ageDressing([floor], { disaster, seed, zones }).apply(marks, "main");
  return { floor, ...Object.fromEntries(marks.map(p => [p.t, p])) };
}

test("traffic builds before damp and loose paper ages faster than posted records", () => {
  const clean = traceSample(0, "lobby");
  const first = traceSample(1, "lobby");
  assert.ok(first.scuff.o > clean.scuff.o && first.smudge.o > clean.smudge.o);
  assert.notEqual(first.mat.c, clean.mat.c);
  assert.deepEqual(first.drip, clean.drip);
  assert.deepEqual(first.paper, clean.paper);
  assert.deepEqual(traceSample(3, "lobby").drip, clean.drip);
  assert.ok(traceSample(3, "locker_room").drip.o > clean.drip.o);
  const late = traceSample(60, "lobby");
  const storage = traceSample(60, "storage");
  assert.ok(late.scuff.o > storage.scuff.o);
  assert.notEqual(late.floor.color, storage.floor.color);
  assert.ok(parseInt(late.paper.c.slice(-2), 16) < parseInt(late.roster.c.slice(-2), 16));
  assert.deepEqual(traceSample(90, "lobby"), late);
  assert.notDeepEqual(traceSample(60, "lobby", 7), late);
  assert.deepEqual(traceSample(1, "lobby"), first);
});

test("a continuous wall keeps its finish across cuts, explicit colors and story symbols stay intact", () => {
  const wall = { type: "wall_box", id: "wall_front_left", pos: [2, 1.5, 0], size: [0.2, 3, 10], tex: "plaster" };
  const partition = { ...wall, id: "part_front_hall", pos: [2, 1.5, -3], size: [0.2, 3, 4] };
  const painted = { ...wall, color: "#ffee99" };
  const marks = [
    { k: "decal", t: "tally", v: 1 }, { k: "decal", t: "exit" }, { k: "decal", t: "crack" },
    { k: "decal", t: "paper", c: "#eeefff" }, { k: "decal", t: "grime", c: "#ffddcc", o: 0.5 },
    { k: "decal", t: "drip", o: 0 }, { k: "box", c: "#aaccff" },
  ];
  const before = structuredClone(marks);
  const age = ageDressing([wall, partition, painted], { disaster: resolveDisaster({ day: 60 }), seed: 7 });
  age.apply(marks, "front");
  assert.equal(age.report.surfaces, 2);
  assert.equal(wall.color, partition.color);
  assert.equal(painted.color, "#ffee99");
  assert.deepEqual(marks, before);
});
