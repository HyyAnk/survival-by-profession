import test from 'node:test';
import assert from 'node:assert/strict';
import { decks } from '../../../channel/h3/engine/junctions/decks.js';
const r = {
  id: 'fly',
  width: 16,
  lanes: 4,
  twoWay: true,
  line: Array.from({ length: 101 }, (_, i) => [i * 4 - 200, 12, 0]),
};
const out = decks([r], () => 3, [
  {
    line: [
      [0, 3, -100],
      [0, 3, 100],
    ],
    width: 22,
  },
]);
test('continuous deck winding and finite geometry', () => {
  for (const v of Object.values(out.meshes)) {
    assert.equal(v.length % 9, 0);
    assert.ok(v.every(Number.isFinite));
  }
  const p = out.meshes.asphalt;
  for (let i = 0; i < p.length; i += 72) {
    assert.ok((p[i + 5] - p[i + 2]) * (p[i + 6] - p[i]) > 0);
    if (i) assert.deepEqual(p.slice(i, i + 3), p.slice(i - 57, i - 54));
  }
  assert.ok(out.meshes.lamp.length && out.meshes.amber.length);
});
test('pier footprints clear the lower road', () => {
  assert.ok(out.colliders.length >= 8);
  for (const p of out.colliders.filter((c) => c.model === 'pier')) {
    assert.ok(Math.abs(p.center[0]) >= 15);
    assert.equal(p.y0, 3);
  }
});
