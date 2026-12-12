import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCatalog, validateUnit, dependencies, decisionAllowed } from "./catalog.mjs";
const read = name => JSON.parse(readFileSync(new URL("../../../channel/atlas/" + name + ".json", import.meta.url)));
const { units } = read("venue_sets");
const catalog = createCatalog(units, read("atlas"));

test("every catalog entry has valid capabilities and a deterministic test target", () => {
  assert.equal(units.length, 224);
  assert.deepEqual(units.flatMap(validateUnit), []);
  assert.equal(units.filter(u => dependencies(u).length === 1).length, 42);
  const targets = units.map(catalog.defaultSite);
  assert.equal(targets.filter(t => t.source === "fixture").length, 82);
  for (const [i, target] of targets.entries()) {
    assert.deepEqual(catalog.defaultSite(units[i]), target);
    if (target.source === "atlas") assert.ok(units[i].sites?.includes(target.id) || catalog.places.some(p => p.id === target.id));
    else {
      assert.equal(target.shell.floors, units[i].floors);
      assert.ok(target.shell.poly[0][0] < 0 && target.shell.poly[1][0] > 0);
      assert.ok(!catalog.places.some(p => p.id === target.id));
    }
  }
});
test("unknown capabilities fail closed and multiple floors always require P0b", () => {
  const unit = { ...units[0], floors: 2, needs: [] };
  assert.deepEqual(dependencies(unit), ["P0a", "P0b"]);
  assert.match(validateUnit(unit)[0], /missing floors/);
  assert.throws(() => dependencies({ ...unit, needs: ["typo"] }), /unknown need/);
});
test("approval needs current passing checks, rework needs a note", () => {
  const request = { status: "review", decision: "approved", passed: true, current: true };
  assert.ok(decisionAllowed(request));
  for (const change of [{ status: "wip" }, { passed: false }, { current: false }, { decision: "changes" }])
    assert.ok(!decisionAllowed({ ...request, ...change }));
  assert.ok(decisionAllowed({ ...request, decision: "changes", passed: false, notes: "Check lobby" }));
});
