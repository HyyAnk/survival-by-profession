import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogue } from './catalog.mjs';
import { read } from '../draft/publish.mjs';
import { crossings } from './survey.mjs';
const w = read('draft', 'atlas-v3.draft'),
  all = catalogue(w, new Set(read('draft', 'review').protectedIds));
test('16 distinct dry crossings, clear of protected lots', () => {
  assert.deepEqual(
    Object.values(Object.groupBy(all, (h) => h.city)).map((a) => a.length),
    [6, 3, 3, 2, 1, 1],
  );
  assert.equal(new Set(all.map((h) => h.id)).size, 16);
  for (const h of all) {
    assert.ok(h.height > 0 && h.margin >= 0.14 && h.relief < 10, h.id);
    for (const b of all) if (h !== b) assert.ok(Math.hypot(...b.at.map((v, i) => v - h.at[i])) > 1.3, h.id);
  }
});
test('Grand is on the Bellhaven side of Bay Bridge', () => {
  const bridge = w.features.find((f) => f.id === 'F-baybridge');
  assert.deepEqual(read('streets', 'BEL').roads.find((r) => r.id === all[0].roads[0]).line[0], bridge.line.at(-1));
  assert.equal(all[0].names[1], 'Marmore Avenue');
});
test('no crossing at parallel roads or imaginary extensions', () => {
  for (const b of [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [2, -1],
      [2, 1],
    ],
  ])
    assert.equal(
      [
        ...crossings(
          [
            [0, 0],
            [1, 0],
          ],
          b,
        ),
      ].length,
      0,
    );
});
