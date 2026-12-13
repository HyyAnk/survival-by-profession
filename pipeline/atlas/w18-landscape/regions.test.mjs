import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createTerrain } from "../../../channel/atlas/ground/terrain.mjs";
import { woodland } from "../../../channel/h3/engine/land-woodland.js";
import { regionalGround, lakeWoods } from "../../../channel/h3/engine/land-regions.js";
import { coastalCliffs } from "../../../channel/h3/engine/land-cliffs.js";
import { riverEnds } from "../../../channel/h3/engine/land-water.js";

const atlas = JSON.parse(fs.readFileSync(new URL("../../../channel/atlas/versions/v2/atlas.json", import.meta.url)));
const T = createTerrain(atlas.terrain);
const common = { T, field: woodland(), surface: (x, z, y) => y, size: [1600, 1100], reach: 24 };

test("reservoir woods occupy dry ground, outside staging and the spillway", () => {
  const origin = [37.4, 15],
    trees = lakeWoods({ ...common, origin });
  assert.ok(trees.n > 100);
  for (let i = 0; i < trees.pos.length; i += 3) {
    const x = origin[0] + trees.pos[i] / 1000,
      z = origin[1] + trees.pos[i + 2] / 1000;
    assert.equal(T.waterAt(x, z), null);
    assert.ok(!(z > 19 && x > 46 && x < 48));
  }
  assert.equal(lakeWoods({ ...common, origin: [123, 80] }).n, 0);
});

test("headlands stay on the east coast and every face references a real vertex", () => {
  const cliff = coastalCliffs({ ...common, origin: [139.4, 88.45] });
  assert.ok(cliff.idx.length > 100 && cliff.pos.every(Number.isFinite));
  assert.ok(cliff.idx.every((i) => i >= 0 && i < cliff.pos.length / 3));
  assert.equal(cliff.col.length, cliff.pos.length);
  assert.equal(coastalCliffs({ ...common, origin: [39, 30] }).pos.length, 0);
});

test("regional ground keeps urban land untouched and varies across the countryside", () => {
  const tint = (cls) => regionalGround(cls, 108, 79, 50, common.field);
  assert.equal(tint("urban"), null);
  const colors = ["marsh", "land", "hills", "farm", "forest", "beach"].map(tint);
  assert.equal(new Set(colors.map((c) => c.join())).size, 6);
});

test("river end caps cover the atlas endpoint but do not extend beyond its radius", () => {
  const out = [],
    depth = [],
    foam = [],
    flow = [];
  riverEnds({
    pts: [
      [0, 0],
      [100, 0],
    ],
    levels: [5, 2],
    radius: 10,
    out,
    depth,
    foam,
    flow,
  });
  assert.equal(out.length, 3 * depth.length);
  assert.equal(flow.length, 2 * foam.length);
  for (let i = 0; i < out.length; i += 3) {
    const end = out[i + 1] === 5 ? 0 : 100;
    assert.ok(Math.hypot(out[i] - end, out[i + 2]) < 10.00001);
    assert.ok(end ? out[i] >= 100 - 1e-6 : out[i] <= 1e-6);
  }
});
