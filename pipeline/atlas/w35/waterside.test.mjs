import { lakeSurface } from '../../../channel/h3/engine/land-water.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
test('calm shallow channels retain depth without surf', () => {
  const a = lakeSurface(
    [
      [0, 0],
      [72, 0],
      [72, 18],
      [0, 18],
    ],
    1.1,
    () => -0.4,
    { marsh: true },
  );
  assert.ok(a.depth.length > 18 && a.depth.every((d) => d > 1.49) && a.foam.every((f) => f === 0));
});
for (const id of ['ALD_wren', 'KES_flats', 'KES_flood'])
  test(id + ' riparian bands follow real banks', () => {
    const l = read('layout', id + '_w23'),
      t = createTerrain(l.terrain.layers),
      [u, v] = l.frame.origin_km,
      water = (x, z) => t.waterAt(u + x / 1000, v + z / 1000);
    assert.ok(l.waterside.edge.length > 120);
    for (const [x, z] of l.waterside.edge) {
      assert.ok(!water(x, z), [x, z].join());
      assert.ok(
        [
          [5, 0],
          [-5, 0],
          [0, 5],
          [0, -5],
          [9, 6],
          [-9, -6],
          [6, 0],
          [0, 6],
          [-6, 0],
          [0, -6],
          [10, 7],
          [-10, -7],
        ].some(([a, b]) => water(x + a, z + b)),
      );
    }
    if (l.waterside.reservoir) {
      assert.ok(l.works.some((b) => b.width >= 66));
      assert.equal(water(0, -120).level, 181);
      assert.equal(water(0, 90).level, 175);
      assert.ok(l.waterside.edge.some((p) => p[2] === 'stone'));
    } else assert.equal(!!water(0, 0), id === 'KES_flood');
  });
