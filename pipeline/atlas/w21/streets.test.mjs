import test from 'node:test';
import assert from 'node:assert/strict';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { streetIndex } from '../blocks/geom.mjs';
import { bases, latest } from '../draft/build.mjs';
import { read } from '../draft/publish.mjs';
test('Rebaked walks, fixed junctions and continuous lane hierarchy', () => {
  const types = new Set();
  for (const b of bases) {
    const l = read('layout', latest(b)),
      old = read('layout', b),
      index = streetIndex(l),
      prev = streetIndex(old);
    assert.equal(streetsKey(l), l.streets.key);
    for (const [i, r] of l.roads.entries()) {
      if (!r.streetUse) {
        assert.deepEqual(r, old.roads[i]);
        continue;
      }
      types.add(r.streetUse);
      assert.ok(r.w - 2 * r.walk >= 5 && r.walk >= 2);
    }
    for (const [i, p] of l.place.entries()) {
      if (p.noParking) assert.equal(p.p.piece, 'car');
      if (p.localKerb && index.inRoad(...p.at)) assert.ok(prev.inRoad(...old.place[i].at), b + ' ' + p.at);
    }
  }
  assert.ok(types.size >= 5);
});
