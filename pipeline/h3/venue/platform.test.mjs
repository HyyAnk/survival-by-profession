import { test } from "node:test";
import assert from "node:assert/strict";
import { createRegistry, loadRegistry, STATE_NAMES } from "./registry.mjs";
import { dressingIssues, planIssues, crowdIssues } from "./gates.mjs";
import { checkTarget } from "./check-stage.mjs";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { join, sep } from "node:path";

function moduleEntry(id, status = "approved") {
  return [id, {
    meta: { id, author: "test", status, version: 2, types: ["type"], sites: [], research: ["fixture"] },
    program: { rooms: [{}] }, dress() {}, marks: {}, states: Object.fromEntries(STATE_NAMES.map(k => [k, {}])),
  }];
}

test("site overrides type, ambiguous matches require an explicit unit, drafts do not shadow production", () => {
  const units = [{ id: "standard" }, { id: "named", sites: ["A"] }, { id: "other", sites: ["A"] }];
  const entries = units.map(u => moduleEntry(u.id));
  let registry = createRegistry([...entries.slice(0,2), moduleEntry("other", "review")], units);
  assert.equal(registry.resolve({ category: "type", site: "A" }).meta.id, "named");
  assert.equal(registry.resolve({ category: "type", site: "B" }).meta.id, "standard");
  registry = createRegistry(entries, units);
  assert.throws(() => registry.resolve({ category: "type", site: "A" }), /Specify venueId/);
  assert.equal(registry.resolve({ venueId: "other", site: "A" }).meta.id, "other");
  assert.throws(() => registry.resolve({ venueId: "unknown" }), /Unknown venue/);
  assert.throws(() => createRegistry([...entries, entries[0]], units), /duplicate/);
});

test("an unfinished wip file and shared helpers cannot break discovery", async () => {
  const dir = mkdtempSync(join(tmpdir(), "h3-registry-"));
  try {
    writeFileSync(join(dir, "draft.mjs"), 'export const meta = { status: "wip",');
    writeFileSync(join(dir, "_common.mjs"), 'throw new Error("helper should not be loaded");');
    const url = pathToFileURL(dir + sep);
    assert.deepEqual((await loadRegistry(url, [])).ids, []);
    await assert.rejects(loadRegistry(url, [], "draft"), SyntaxError);
  } finally { rmSync(dir, { force: true, recursive: true }); }
});

test("police episodes retain v1 until approval while explicit checks see the current claim", async t => {
  const id = "police_station", legacy = new URL("../compile/venues/_police_station_v1.mjs",import.meta.url);
  for (const status of [null,"wip","review","changes","approved"]) {
    const dir = mkdtempSync(join(tmpdir(), "h3-pilot-"));
    t.after(() => rmSync(dir, { force:true, recursive:true }));
    const folder = pathToFileURL(dir + sep);
    writeFileSync(join(dir,"_police_station_v1.mjs"),`export * from "${legacy.href}";`);
    if (status) writeFileSync(join(dir,id + ".mjs"),`
      export * from "${legacy.href}";
      import { meta as v1 } from "${legacy.href}";
      export const meta = { ...v1, status:"${status}", version:2 };
    `);
    const normal = await loadRegistry(folder,[{id}]);
    const check = await loadRegistry(folder,[{id}],id);
    const expected = status === "approved" ? 2 : 1;
    assert.equal(normal.resolve({category:id}).meta.version,expected);
    assert.equal(normal.resolve({venueId:id}).meta.version,expected);
    assert.equal(check.resolve({venueId:id}).meta.version,status ? 2 : 1);
  }
});

test("checker refuses impossible targets without falling through to an unrelated building", async () => {
  await assert.rejects(checkTarget("police_station", "unknown"), /incompatible/);
  await assert.rejects(checkTarget("police_station", "BEL-airport"), /incompatible/);
  await assert.rejects(checkTarget("invalid"), /Unknown unit/);
});

const lobby = { id: "lobby", kind: "lobby", rect: [0,0,10,10], words: ["a","b","c","d"] };
test("plan gates detect overlapping, unreachable, unnamed, undersized and out-of-bounds rooms", () => {
  const plan = {
    floors: [{ rooms: [lobby] }], doors: [{ id: "entry", between: ["outside", "lobby"], kind: "double" }],
    shell: { poly: [[0,0],[10,0],[10,10],[0,10]] },
  };
  assert.deepEqual(planIssues(plan), []);
  plan.floors[0].rooms.push({ id: "annex", words: [], rect: [9,9,11,11] });
  plan.doors[0].width = 1.5;
  assert.deepEqual(planIssues(plan).map(s => s.split(" ")[0]).sort(), [
    "VENUE_DOOR_SIZE", "VENUE_OUTSIDE_SHELL", "VENUE_OVERLAP", "VENUE_UNREACHABLE", "VENUE_WORDS",
  ]);
});

test("room gates distinguish table-supported items from floating ones and detect near-coplanar faces", () => {
  const world = { rooms: { lobby: { box: [[0,0,0],[10,3.2,10]] } }, prefabs: [
    { id: "wall", type: "wall_box", size: [10,3,0.2], pos: [5,1.5,0] },
    { id: "door", type: "hinged_door", pos: [5,0,1] },
    { id: "desk", type: "booking_desk", pos: [5,0,1.5] },
    { id: "ok", type: "kit_item", pos: [5,1.074,1.5] },
    { id: "loose", type: "kit_item", pos: [7,1.074,8] },
    { id: "pair", type: "dressing", parts: [
      { id: "one", k: "box", p: [3,0.5,3], s: [1,1,1] },
      { id: "two", k: "box", p: [3,0.505,3], s: [1,1,1] },
    ] },
  ] };
  const issues = dressingIssues(world,lobby);
  assert.deepEqual(issues.filter(s => s.startsWith("VENUE_FLOAT")), ["VENUE_FLOAT lobby loose"]);
  for (const code of ["VENUE_EMPTY_WALL","VENUE_DENSITY","VENUE_BLOCKED_DOOR","COPLANAR_ZFIGHT"])
    assert.ok(issues.some(s => s.startsWith(code)), code);
  assert.deepEqual(crowdIssues({ prefabs: [] },lobby), []);
});
