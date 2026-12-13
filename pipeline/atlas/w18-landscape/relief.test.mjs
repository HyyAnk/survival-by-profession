import test from "node:test";
import assert from "node:assert/strict";
import { mountainRelief, ringSurface, groundInstances } from "../../../channel/h3/engine/land-relief.js";

test("mountains preserve lowlands, stage margins and named peaks", () => {
  const relief = mountainRelief(7, [{ at: [30, 8], m: 2810 }]);
  assert.equal(relief(30, 8, 2810, 8000), 2810);
  assert.equal(relief(30, 9, 1500, 210), 1500);
  assert.equal(relief(30, 9, 100, 6000), 100);
  assert.notEqual(relief(31, 9, 1500, 6000), 1500);
  assert.equal(relief(31, 9, 1500, 6000), mountainRelief(7, [{ at: [30, 8], m: 2810 }])(31, 9, 1500, 6000));
});

test("old instance positions follow both triangles without mutating the bake", () => {
  const surface = ringSurface([
    { x0: 0, z0: 0, nx: 1, nz: 1, step: 1, hole: [0, 0, 0, 0], pos: [0, 1, 0, 1, 3, 0, 0, 5, 1, 1, 11, 1] },
  ]);
  assert.equal(surface(0.25, 0.25), 2.5);
  assert.equal(surface(0.75, 0.75), 7.5);
  const bake = { pos: new Float32Array([0.25, 9, 0.25, 2, 4, 2]) };
  assert.deepEqual([...groundInstances(bake, surface, 0.5).pos], [0.25, 3, 0.25, 2, 4, 2]);
  assert.equal(bake.pos[1], 9);
});
