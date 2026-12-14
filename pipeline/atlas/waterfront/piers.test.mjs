import test from 'node:test';
import assert from 'node:assert/strict';
import { develop } from './build.mjs';

import { survey, rootProfile } from './survey.mjs';
import { loadCity } from './probe.mjs';
test('reject a detached platform with no nearby shore', () => {
  assert.throws(() =>
    rootProfile(
      {
        poly: [
          [0, 0],
          [1, 0],
        ],
        dir: [0, 1],
      },
      () => true,
    ),
  );
});
for (const base of ['KES_narrows', 'BEL_oldharbor', 'THW_downtown'])
  test(base + ' land to berth', async () => {
    const { layout: l } = develop(base + '_w21');
    assert.ok(survey(l).piers.every((p) => p.max === 0));
    const c = await loadCity(l);
    for (const {
      landing: [x, z],
      dir: [dx, dz],
      poly,
      id,
    } of l.piers) {
      const len = Math.hypot(poly[2][0] - poly[1][0], poly[2][1] - poly[1][1]);
      for (const side of [-3, 0, 3]) {
        let prev;
        for (let s = -1; s < len - 1; s += 0.5) {
          const u = x + dx * s - dz * side,
            v = z + dz * s + dx * side,
            y = c.surfaceUnder(u, v);
          assert.ok(y > 0 && (!prev || Math.abs(y - prev) < 0.032), [id, s, prev, y].join());
          assert.equal(c.surfaceAt(u, v, prev ?? y), y);
          prev = y;
        }
      }
    }
  });
