import test from 'node:test';
import assert from 'node:assert/strict';
import { freight } from './freight.mjs';
import { loadCity, trace } from './probe.mjs';
import { samples, survey } from './survey.mjs';
test('Marford to crane apron, turning loop and separate pedestrian route', async () => {
  const { layout: l } = freight(),
    c = await loadCity(l);
  c.prepare();
  assert.deepEqual(c.stats.missing, {});
  const { truck, walk } = l.waterfront;
  assert.deepEqual(truck[0], l.roads.find((r) => r.id === 'SLT-S140').line.at(-1));
  assert.deepEqual(truck.at(-1), truck[6]);
  for (const route of [truck, walk]) {
    const a = trace(c, route);
    assert.ok(a.maxGrade < 0.06);
    assert.equal(a.missing, 0);
    assert.deepEqual(a.obstacles, []);
  }
  for (const [x, z] of samples(truck, 2)) assert.equal(c.blocked(x, z, 1.6, c.surfaceAt(x, z), 4.2), null);
  assert.ok(survey(l).piers.every((p) => p.max === 0));
  const a = c.ground.getObjectByName('ground:waterfront:hull').instanceMatrix.array;
  assert.equal(c.waterAt(a[12], a[14]).kind, 'sea');
  assert.equal(c.groundStats.waterfront.freight.cranes, 3);
});
