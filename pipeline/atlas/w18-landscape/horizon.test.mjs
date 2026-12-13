import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import { buildHorizon } from "../../../channel/h3/engine/land-horizon.js";
import { FAR_STEP } from "../../../channel/h3/engine/land-relief.js";

function makeLandscape(horizon) {
  const group = new THREE.Group();
  const layout = { size_m: [600, 600], frame: { origin_km: [80, 45] }, terrain: { seed: 7, layers: {} } };
  const raw = (x, z) => 87 + x * 0.007 - z * 0.012;
  const T = { classAt: () => "hills", urbanNear: () => false };
  const { surface } = buildHorizon({
    T,
    layout,
    inner: [-330, -330, 330, 330],
    horizon,
    raw,
    waterAt: () => null,
    colors: {},
    toon: () => new THREE.MeshBasicMaterial(),
    group,
    rmatW: () => null,
    noInk: [],
    stats: {},
    landRocks: false,
    landTrees: false,
  });
  return { group, surface, raw };
}

test("crossing both sides of the near/far overlap never exposes empty terrain", () => {
  const { group, surface, raw } = makeLandscape({ near: 600, far: 2100 });
  assert.equal(group.children.length, 2);
  const ray = new THREE.Raycaster();
  for (const sign of [-1, 1])
    for (let d = 553; d <= 1130; d += 11) {
      const x = sign * d,
        z = 93;
      ray.set(new THREE.Vector3(x, 500, z), new THREE.Vector3(0, -1, 0));
      const hits = ray.intersectObjects(group.children);
      assert.ok(hits.length);
      assert.ok(Math.abs(surface(x, z) - hits[0].point.y) < 0.001);
      assert.ok(Math.abs(surface(x, z) - raw(x, z)) < 1.51);
    }
  assert.equal(FAR_STEP, 150);
  for (const child of group.children) {
    const { position, habitat } = child.geometry.attributes;
    assert.equal(position.count, habitat.count);
    assert.ok(position.array.every(Number.isFinite));
  }
});

test("layouts with the horizon disabled keep the original elevation fallback", () => {
  const { group, surface } = makeLandscape(null);
  assert.equal(group.children.length, 0);
  assert.equal(surface(600, 700, 39), 39);
});
