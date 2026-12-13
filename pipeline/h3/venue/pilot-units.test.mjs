import assert from "node:assert/strict";
import test from "node:test";
import { pilotRooms } from "../../../channel/atlas/kit/venues/pilot.js";
import { catalog, loadRegistry, STATE_NAMES } from "./registry.mjs";
import { planIssues } from "./gates.mjs";
import { clearReviewViews } from "./check-views.mjs";

const folder = new URL("../compile/venues/", import.meta.url);
for (const [id, firstRoom] of Object.entries(pilotRooms)) {
  test(id + " has a filmable entry, named marks and connected storeys", async () => {
    const unit = catalog.units.find(u => u.id === id);
    const registry = await loadRegistry(folder, catalog.units, id);
    const { program, marks, states, meta } = registry.resolve({ venueId:id });
    const { rooms, links:doors, verticalLinks } = program;
    const levels = new Set(rooms.map(r => r.floor ?? 0));
    const floors = [...levels].map(level => ({level,rooms:rooms.filter(r => (r.floor ?? 0)===level)}));
    assert.ok(levels.size >= unit.floors);
    assert.ok(rooms.some(r => r.id === firstRoom));
    assert.equal(new Set(rooms.map(r => r.id)).size, rooms.length);
    assert.ok(doors.filter(d => d.between.includes("outside")).length >= 2);
    assert.deepEqual(planIssues({floors,doors,verticalLinks}), []);
    assert.ok(meta.research.length >= 10 && meta.research.length <= 30);
    assert.ok(STATE_NAMES.every(k => Object.hasOwn(states,k)));
    const placed = rooms.flatMap(r => r.marks || []).map(m => m[0]);
    assert.ok(placed.length > 0);
    assert.equal(new Set(placed).size,placed.length);
    for (const mark of placed) assert.ok(marks[mark],mark);
  });
}

test("review angles clear the installed van and thin dividers without moving clear views", () => {
  const room = { rect:[0,0,8,8] };
  const shot = { pos0:[1,1.75,1], pos1:[1,1.75,1], look0:[4,1.1,4] };
  const adjust = prefabs => clearReviewViews([shot],{prefabs},room,[4,4])[0];
  assert.equal(adjust([]),shot);
  for (const obj of [
    {type:"kit_item",pos:[1.5,0,2],size:[2,2.23,4]},
    {type:"dressing",colliders:[{p:[1.3,1,1.4],s:[.06,2,1.8]}]},
  ]) {
    const moved = adjust([obj]);
    assert.notDeepEqual(moved.pos0,shot.pos0);
    assert.equal(moved.pos0,moved.pos1);
    assert.deepEqual(moved.look0,shot.look0);
    assert.deepEqual(adjust([obj]),moved);
  }
});
