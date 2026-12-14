import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { checkEntrances } from '../w16/check-entrances.mjs';
test('Corrin public path climbs from church terrace to lookout without obstructions', async () => {
  const l = read('layout', 'ALD_corrin_w23'),
    c = await checkEntrances(l),
    line = l.draft.ridgeWalk;
  assert.ok(l.place.some((p) => p.m === 'parish_church') && l.place.filter((p) => !p.prop).length >= 24);
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [X, Z] = line[i],
      d = Math.hypot(X - x, Z - z),
      n = Math.ceil(d);
    let prev = c.surfaceAt(x, z);
    for (let j = 1; j <= n; j++) {
      const a = x + ((X - x) * j) / n,
        b = z + ((Z - z) * j) / n,
        h = c.surfaceAt(a, b);
      assert.ok(!c.blocked(a, b, 0.35) && !c.waterAt(a, b), 'blocked ' + [a, b]);
      assert.ok((Math.abs(h - prev) * n) / d < 0.16, 'slope ' + [a, b, h, prev]);
      prev = h;
    }
  }
});
