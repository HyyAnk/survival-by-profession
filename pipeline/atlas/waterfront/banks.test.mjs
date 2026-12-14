import test from 'node:test';
import assert from 'node:assert/strict';
import { develop } from './build.mjs';
import { terrainOf } from './survey.mjs';
import { pip } from '../lib.mjs';
import { clearance } from '../countryside/clearance.mjs';
for (const [base, kinds] of [
  ['SLT_sandwick', ['rock', 'sand']],
  ['ALD_wren_w23', ['lake']],
  ['KES_flats_w23', ['marsh']],
  ['KES_flood_w23', ['marsh']],
  ['ALD_river_w21', ['quay']],
])
  test('bank classified on water line ' + base, () => {
    const { layout: l } = develop(base),
      { water } = terrainOf(l),
      clear = clearance({ ...l, landStrips: [] });
    const points = l.waterfront.edge;
    assert.ok(points.length > 75);
    for (const kind of kinds) assert.ok(points.some((p) => p[5] === kind));
    for (const [x, z, a, b] of points) {
      assert.ok(water(x + 3 * a, z + 3 * b));
      assert.ok(!water(x - 3 * a, z - 3 * b));
      assert.ok(clear(x, z, 3));
      assert.ok(!l.piers.some((p) => pip([x, z], p.poly)));
    }
  });
