import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEntrances } from '../w16/check-entrances.mjs';
import { read } from '../draft/publish.mjs';
for (const name of ['SLT_cliffhaven_w36', 'IRV_eastbridge_w36'])
  test(name + ' models, houses and junction', async () => {
    const l = read('layout', name),
      city = await checkEntrances(l);
    assert.equal(l.place.filter((p) => !p.prop).length, 20);
    for (const road of l.roads)
      for (let i = 1; i < road.line.length; i++) {
        const [x, z] = road.line[i - 1],
          [X, Z] = road.line[i],
          n = Math.ceil(Math.hypot(X - x, Z - z) / 3);
        for (let j = 0; j <= n; j++) {
          const u = x + ((X - x) * j) / n,
            v = z + ((Z - z) * j) / n;
          assert.ok(!city.blocked(u, v, 0.75) && !city.waterAt(u, v), [name, u, v].join());
        }
      }
  });
