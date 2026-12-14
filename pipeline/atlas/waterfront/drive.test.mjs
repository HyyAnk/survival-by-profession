import test from 'node:test';
import assert from 'node:assert/strict';
import { develop } from './build.mjs';
import { loadCity, trace } from './probe.mjs';
for (const base of ['KES_narrows_w21', 'ALD_river_w21'])
  test('ramp profiles ' + base, async () => {
    const { layout } = develop(base),
      city = await loadCity(layout);
    city.prepare();
    const parts = [...city.tiles.values()]
      .flatMap((t) => t.items)
      .filter((p) => p.bridge && p.p.kind === 'ramp' && Math.hypot(...p.at) < 800);
    assert.equal(parts.length, layout.city === 'KES' ? 1 : 2);
    for (const p of parts) {
      const [a, b] = p.dir;
      for (const d of [-4.5, -1.5, 0, 1.5, 4.5]) {
        const at = (s) => [p.at[0] + a * s - b * d, p.at[1] + b * s + a * d];
        const f = -p.len / 2;
        const q = trace(city, [at(f - 12), at(f), at(-f), at(12 - f)]);
        assert.ok(q.maxGrade <= 0.06, JSON.stringify([p.at, d, q.maxGrade, q.worst]));
        assert.ok(Math.abs(city.surfaceAt(...at(f - 0.05)) - city.surfaceAt(...at(f + 0.05))) < 0.02);
        assert.equal(q.missing, 0);
        assert.deepEqual(q.obstacles, []);
      }
    }
  });
