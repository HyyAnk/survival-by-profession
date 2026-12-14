import test from 'node:test';
import assert from 'node:assert/strict';
import { develop, sources } from './build.mjs';
import { survey } from './survey.mjs';
import { loadCity, approach } from './probe.mjs';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
test('No untied street ends in water, street bake matches', () => {
  for (const id of sources) {
    const { layout: l } = develop(id);
    assert.deepEqual(
      survey(l).ends.filter((e) => !e.tie),
      [],
      id,
    );
    assert.equal(l.streets.key, streetsKey(l));
  }
});
test('Narrows approach walk, slope, collision and joint', async () => {
  const { layout: l } = develop('KES_narrows_w21'),
    c = await loadCity(l),
    t = approach(l, c);
  assert.ok(t.maxGrade <= 0.06, JSON.stringify([t.maxGrade, t.worst]));
  assert.ok(t.joint < 0.02);
  assert.equal(t.missing, 0);
  assert.deepEqual(t.obstacles, []);
  assert.ok(c.blocked(-93.9, 354.5, 0.3, 1.8));
});
