import test from 'node:test';
import assert from 'node:assert/strict';
import { develop } from './build.mjs';
import { loadCity } from './probe.mjs';
import { hullGeometry } from '../../../channel/h3/engine/waterfront/marine.js';
test('bow and keel finite, outward-facing hull', () => {
  const g = hullGeometry();
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  const n = g.attributes.normal;
  for (let i = 0; i < 4; i++) {
    assert.ok(n.getY(i * 36) > 0 && n.getY(i * 36 + 18) < 0);
    assert.ok(n.getZ(i * 36 + 6) > 0 && n.getZ(i * 36 + 30) < 0);
  }
  assert.ok(n.getY(36) > 0.99);
});
test('Kestrel service boats clear Narrows and shore', async () => {
  const { layout: l } = develop('KES_narrows_w21'),
    c = await loadCity(l);
  assert.equal(c.groundStats.waterfront.boats, 6);
  assert.ok(c.colliders.filter((p) => p.model === 'waterfront').length >= 6);
  const hulls = c.ground.getObjectByName('ground:waterfront:hull');
  assert.equal(hulls.count, 6);
  for (let i = 0; i < hulls.count; i++) {
    const a = hulls.instanceMatrix.array,
      x = a[16 * i + 12],
      z = a[16 * i + 14];
    assert.ok(c.waterAt(x, z));
    assert.equal(c.walkAt(x, z), null);
  }
});
