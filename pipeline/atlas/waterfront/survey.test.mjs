import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { survey, samples } from './survey.mjs';
import { approach, loadCity } from './probe.mjs';
test('invalid and short lines', () => {
  assert.throws(() => [...samples([[0, 0]])]);
  assert.throws(() => [
    ...samples([
      [0, 0],
      [NaN, 0],
    ]),
  ]);
  assert.deepEqual(
    [
      ...samples([
        [0, 0],
        [0, 0],
        [0.5, 0],
      ]),
    ],
    [
      [0, 0],
      [0.5, 0],
    ],
  );
});
test('baseline HFR differs from Old Harbor and Thornwood', async () => {
  for (const id of ['BEL_oldharbor', 'THW_downtown', 'KES_narrows']) {
    const l = read('layout', id + '_w21'),
      row = survey(l);
    assert.equal(row.piers.length, 7);
    assert.deepEqual(row, survey(l));
    if (l.city !== 'KES') {
      assert.ok(row.piers.every((p) => p.max === 0));
      continue;
    }
    assert.ok(row.piers.every((p) => p.min >= 49 && p.max <= 52));
    for (const id of ['KES-S662', 'KES-S1807']) assert.ok(row.ends.some((r) => r.road === id));
    const t = approach(l, await loadCity(l));
    assert.ok(t.maxGrade > 0.28 && t.joint < 0.02);
    assert.ok(t.obstacles.some((o) => o.kind === 'railing' && o.id.includes('S1807')));
  }
});
