import test from 'node:test';
import assert from 'node:assert/strict';
import { axes, curve, run, checkGrade, crossingGaps } from './alignment.mjs';
const point = axes({ bearing: -0.1, angle: 1.5, height: 22 });
test('curved slip road follows both end grades with a 24 m crest', () => {
  const a = point(-510, 0, 16),
    d = point(0, -510, 8),
    line = curve([a, point(-90, 0), point(0, -90), d], 46);
  assert.deepEqual(line[0], a);
  assert.deepEqual(line.at(-1), d);
  assert.ok(Math.abs(Math.max(...line.map((p) => p[1])) - 46) < 0.01);
  assert.ok(checkGrade(line) < 0.06);
  for (let i = 1; i < line.length; i++) assert.ok(run(line[i - 1], line[i]) <= 6.001);
});
test('stacked roads at identical XZ stay 8 m apart', () => {
  assert.deepEqual(crossingGaps([point(-300, 0, 16), point(300, 0, 16)], [point(0, -200, 8), point(0, 200, 8)]), [8]);
});
test('invalid, vertical and excessive grades fail closed', () => {
  for (const line of [
    [],
    [
      [0, 0, 0],
      [0, 1, 0],
    ],
    [
      [1, 0, 1],
      [2, 2, 2],
    ],
    [[NaN, 0, 0]],
  ])
    assert.throws(() => checkGrade(line));
});
