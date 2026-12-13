import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import { woodland, crownScale } from "../../../channel/h3/engine/land-woodland.js";
import { buildLandTrees } from "../../../channel/h3/engine/land-trees.js";

test("stand density follows global position and varies within a wood", () => {
  const a = woodland(7),
    b = woodland(7);
  assert.equal(a(37 - 2, 14 + 4), b(39 - 4, 17 + 1));
  assert.notEqual(a(35, 18), a(35, 18.4));
  assert.ok(crownScale({ stand: 1, tone: 0 })[0] > crownScale({ stand: 0, tone: 0 })[0]);
});

test("five species keep their roots and share bounded geometry with their understorey", () => {
  const trees = {
    n: 5,
    pos: new Float32Array(15),
    attr: new Uint8Array([0, 32, 0, 10, 1, 22, 80, 72, 2, 90, 40, 0, 3, 72, 14, 203, 4, 27, 49, 221]),
  };
  const toon = () => new THREE.MeshBasicMaterial();
  const { group, stats } = buildLandTrees({ trees, toon, habitat: { origin: [34, 17], field: woodland() } });
  assert.equal(stats.trees, 5);
  assert.ok(stats.tris <= 270);
  for (const mesh of group.children) {
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    assert.equal(mesh.instanceMatrix.array[12], 0);
    assert.equal(mesh.instanceMatrix.array[14], 0);
  }
  assert.equal(buildLandTrees({ trees: { n: 0 }, toon }).stats.trees, 0);
});
