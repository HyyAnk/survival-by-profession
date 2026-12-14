import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCity } from './probe.mjs';
import { develop } from './build.mjs';
for (const base of ['KES_narrows_w21', 'ALD_river_w21'])
  test('service access ' + base, async () => {
    const { layout: l } = develop(base),
      c = await loadCity(l),
      report = c.groundStats.waterfront;
    assert.ok(report.maintenance > 0);
    if (l.city === 'KES') {
      assert.equal(report.passage, 94);
      const {
        landing: [x, z],
        dir: [dx, dz],
      } = l.piers[3];
      for (let s = 7; s <= 99; s++) assert.equal(c.blocked(x + s * dx, z + s * dz, 0.3, 1.86), null);
    }
  });
