import test from 'node:test';
import assert from 'node:assert/strict';
import { develop } from './build.mjs';
import { loadCity } from './probe.mjs';
test('Old Harbor has seven usable pier axes and no grounded hulls', async () => {
  const { layout: l } = develop('BEL_oldharbor_w21'),
    c = await loadCity(l);
  c.prepare();
  assert.equal(new Set(c.groundStats.waterfront.harbor).size, 7);
  for (const {
    landing: [x, z],
    dir: [dx, dz],
    poly,
    id,
  } of l.piers) {
    const len = Math.hypot(poly[2][0] - poly[1][0], poly[2][1] - poly[1][1]);
    for (let s = 1; s < len - 2; s += 1) {
      const a = x + dx * s,
        b = z + dz * s;
      assert.ok(c.surfaceAt(a, b) > 0);
      assert.equal(c.blocked(a, b, 0.75), null, id + ' at ' + s);
    }
  }
  const h = c.ground.getObjectByName('ground:waterfront:hull'),
    v = h.instanceMatrix.array;
  assert.ok(h.count >= 25);
  for (let i = 0; i < h.count; i++) assert.equal(c.waterAt(v[i * 16 + 12], v[i * 16 + 14]).kind, 'sea');
});
