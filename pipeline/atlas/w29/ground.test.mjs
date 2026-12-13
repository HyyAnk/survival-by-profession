import test from 'node:test';
import assert from 'node:assert/strict';
import { woodland } from '../../../channel/h3/engine/land-woodland.js';
import { surveyTint, habitatMask } from '../../../channel/h3/engine/land-regions.js';
test('same atlas colour on either side of rock classification, distinct farmland and wet ground', () => {
  const field = woodland(7);
  for (const h of [810, 900, 990, 1050])
    assert.deepEqual(surveyTint('rock', 37.6, 9, h, field), surveyTint('land', 37.6, 9, h, field));
  assert.deepEqual(habitatMask('farm'), [0, 1, 0, 0]);
  assert.deepEqual(habitatMask('marsh'), [1, 0, 0, 0]);
  assert.deepEqual(habitatMask('urban'), [0, 0, 0, 0]);
});
