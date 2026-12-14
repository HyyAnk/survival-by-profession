import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { inside } from '../blocks/geom.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { chartLayout } from '../../../channel/h3/engine/maritime/chart.js';

export const areas = [
  'SLT_seaport_w38',
  'BEL_oldharbor_w21',
  'KES_narrows_w21',
  'THW_downtown_w21',
  'ALD_river_w21',
  'IRV_downtown_w21',
];
for (const name of areas)
  test(name + ' navigable chart', () => {
    const l = chartLayout(read('layout', name)),
      t = l.terrain;
    const T = createTerrain(t.layers, { seed: t.seed, W: t.region_km[0], H: t.region_km[1], urban: t.urban });
    const km = (p) => p.map((x, i) => l.frame.origin_km[i] + x / 1000);
    const wet = (p) => {
      const w = T.waterAt(...km(p));
      return w && T.heightAt(...km(p)) < w.level - 0.25;
    };
    assert.equal(chartLayout(l), l);
    assert.ok(l.piers.length > 0);
    for (const { poly, role, id } of l.piers) {
      assert.ok(role, id);
      assert.ok(wet(poly[2]) && wet(poly[3]), id);
    }
    for (const { a, b, halfWidth } of l.maritime.lanes) {
      const x = b[0] - a[0],
        z = b[1] - a[1],
        d = Math.hypot(x, z);
      for (let i = 0; i <= Math.ceil(d / 5); i++)
        for (const s of [-halfWidth, 0, halfWidth]) {
          const f = i / Math.ceil(d / 5),
            p = [a[0] + x * f - (z * s) / d, a[1] + z * f + (x * s) / d];
          assert.ok(wet(p) && !l.piers.some((r) => inside(p, r.poly)), String(p));
          for (const { line, id } of t.bridges) {
            const [u, v] = km(p),
              [[e, n], [j, k]] = line,
              dx = j - e,
              dz = k - n;
            const m = Math.max(0, Math.min(1, ((u - e) * dx + (v - n) * dz) / (dx * dx + dz * dz)));
            assert.ok(Math.hypot(u - e - m * dx, v - n - m * dz) > 0.06, id);
          }
        }
    }
  });
test('historical layouts stay unchanged', () => {
  const l = read('layout', 'BEL_oldharbor_w16');
  assert.equal(chartLayout(l), l);
});
