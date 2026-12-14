import test from "node:test";
import assert from "node:assert/strict";
import { lakeSurface, WATER_LOOK } from "../../../channel/h3/engine/land-water.js";
import { shoreline } from "../../../channel/h3/engine/land-shore.js";
import { waterMaterial, setWaterTime } from "../../../channel/h3/engine/water.js";

test("a concave lake has aligned depth, upward faces, no missing or duplicated surface", () => {
  const {
    positions: p,
    depth,
    foam,
  } = lakeSurface(
    [
      [0, 0],
      [600, 0],
      [600, 300],
      [300, 300],
      [300, 600],
      [0, 600],
    ],
    10,
    (x, z) => 8.5 - Math.min(x, z) / 10,
  );
  assert.equal(p.length, depth.length * 3);
  assert.equal(depth.length, foam.length);
  assert.ok(depth.some((d) => d > 12) && foam.includes(1));
  let area = 0;
  for (let i = 0; i < p.length; i += 9) {
    const cross = (p[i + 5] - p[i + 2]) * (p[i + 6] - p[i]) - (p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]);
    assert.ok(cross > 0);
    area += cross / 2;
  }
  assert.equal(area, 270000);
  assert.deepEqual(lakeSurface([], 0, () => 0).depth, []);
});

test("atlas looks remain distinct with or without reflection and allow backward seeks", () => {
  const mats = Object.values(WATER_LOOK).map((look) => waterMaterial({ color: "#123456", look }));
  for (const kind of ["sea", "lake", "river", "marsh"]) assert.ok(WATER_LOOK[kind], kind);
  assert.equal(new Set(mats.map((m) => m.userData.uniforms.uDeep.value.getHex())).size, mats.length);
  setWaterTime(mats, 12);
  setWaterTime(mats, 3);
  for (const m of mats) assert.equal(m.userData.uniforms.uTime.value, 3);
  assert.equal(waterMaterial({ color: "#123456" }).userData.uniforms.uNatural.value, 0);
});

test("two shoreline triangles meet on the same atlas edge and conserve area", () => {
  const pos = [0, 0, 0, 2, 1, 0, 0, 0, 2, 2, 1, 2],
    land = [],
    wet = [];
  const clip = shoreline({
    pos,
    col: [],
    bed: [],
    surf: [],
    isW: [2, 0, 2, 0],
    waterAt: (x) => (x < 1 ? { kind: "sea", level: 0 } : null),
    natural: () => true,
  });
  clip([0, 2, 1], land, wet);
  clip([1, 2, 3], land, wet);
  assert.equal(pos.length / 3, 7);
  const area = (tri) => {
    let sum = 0;
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, c] = tri.slice(i, i + 3).map((k) => k * 3);
      sum += ((pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2])) / 2;
    }
    return sum;
  };
  assert.equal(area(land) + area(wet), 4);
  assert.ok(Math.abs(area(wet) - 2) < 0.02);
});
