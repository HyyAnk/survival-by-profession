#!/usr/bin/env node
// Self-test for the Master Take compiler's object timing (pipeline/h2/fuse-takes.mjs; H2-E043 pass D, 2026-12-04): the keys one level
// down move onto the take clock, and a door planned again in a later shot of the take keeps that shot's keys.
//   node pipeline/h2/fuse-selftest.mjs        exit 1 on any failure
import assert from "node:assert/strict";
import { shiftObject, mergeDoorKeys } from "./fuse-takes.mjs";

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log(`  ok ${name}`); };

// (a) H2-E043 sh_s2_063_2 + sh_s2_064: the follower's hinge `shear` (and gap_arms faces) on the take clock, and kept by the take's door
const first = shiftObject({ type: "hinge", door: "fire_door", id: "door1", open: [[0, 0]] }, 0, 4.315, {});
const second = shiftObject({ type: "hinge", door: "fire_door", id: "door1", shear: { at: 2.1 }, open: [[0, 0]] }, 4.315, 3.2, {});
ok("shear.at shifted by the offset", () => assert.equal(second.shear.at, 6.415));
mergeDoorKeys(first, second, 4.315);
ok("the take's door keeps the follower's shear", () => assert.deepEqual(first.shear, { at: 6.415 }));
const ga = shiftObject({ type: "gap_arms", id: "ga", shear: "door1", faces: [{ at: 2.7, press: [[2.7, 4.6]] }], grab: [{ arm: 0, actor: "you", at: 1, free: 2.5 }], hits: [{ at: 3, arm: 0 }] }, 4.315, 3.2, {});
ok("gap_arms faces at / press on the take clock", () => assert.deepEqual(ga.faces[0], { at: 7.015, press: [[7.015, 8.915]] }));
ok("gap_arms grab at / free and hits at on the take clock", () => { assert.equal(ga.grab[0].at, 5.315); assert.equal(ga.grab[0].free, 6.815); assert.equal(ga.hits[0].at, 7.315); });

// (b) H2-E043 sh_s5_002_1 / 005: a lock opened in a follower opens in the take
const d0 = shiftObject({ type: "hinge", door: "gate", open: [[0, 0]], lock: { kind: "chain_padlock", state: "locked", at: [-0.1, 0.5] } }, 0, 4, {});
const d1 = shiftObject({ type: "hinge", door: "gate", open: [[0, 0]], lock: { kind: "chain_padlock", state: "locked", at: [-0.1, 0.5], changes: [[1.5, "open"]], strain: [[0.5, 1.2, 1]] } }, 10, 4, {});
ok("lock.changes / lock.strain on the take clock, lock.at (a place) untouched", () => { assert.deepEqual(d1.lock.changes, [[11.5, "open"]]); assert.deepEqual(d1.lock.strain, [[10.5, 11.2, 1]]); assert.deepEqual(d1.lock.at, [-0.1, 0.5]); });
mergeDoorKeys(d0, d1, 10);
ok("the take's lock gets the follower's change", () => assert.deepEqual(d0.lock.changes, [[11.5, "open"]]));
const d2 = shiftObject({ type: "hinge", door: "gate", lock: { kind: "chain_padlock", state: "open" } }, 20, 4, {});
mergeDoorKeys(d0, d2, 20);
ok("a later shot restating the lock in the same state adds nothing", () => assert.deepEqual(d0.lock.changes, [[11.5, "open"]]));
const d3 = shiftObject({ type: "hinge", door: "gate", lock: { kind: "chain_padlock", state: "locked" } }, 30, 4, {});
mergeDoorKeys(d0, d3, 30);
ok("a later shot written locked again → a change at its start", () => assert.deepEqual(d0.lock.changes, [[11.5, "open"], [30, "locked"]]));
ok("shot 0 (no offset) unchanged", () => assert.deepEqual(shiftObject({ type: "hinge", door: "g", shear: { at: 1 } }, 0, 4, {}).shear, { at: 1 }));

console.log(`fuse-selftest: ${n} checks passed`);
