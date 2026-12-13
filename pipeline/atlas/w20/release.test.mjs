import test from 'node:test';
import assert from 'node:assert/strict';
import { bases, latest } from '../draft/build.mjs';
import { read } from '../draft/publish.mjs';
import { distantKind } from '../../../channel/h3/engine/city-skyline.js';
test('Preserved landmarks and different downtown clusters', () => {
  const counts = {};
  for (const base of bases) {
    const l = read('layout', latest(base)),
      old = read('layout', base);
    const landmarks = new Set(old.lots.filter((p) => p.kind === 'landmark').map((p) => p.id));
    old.place.forEach((p, i) => {
      if (landmarks.has(p.lot)) assert.deepEqual(l.place[i], p);
    });
    const ts = l.place.filter((p) => p.m === 'office_tower');
    counts[base.split('_w')[0]] = ts.length;
    assert.ok(l.place.filter((p) => p.frontage).length === l.trial.frontages);
    assert.ok(ts.every((p) => p.p.floors >= 20 && p.p.floors <= 45));
    assert.equal(distantKind(l, { kind: 'office_tower', city: 'ALD', c: [0, 0], seed: 44 }), 'mixed_midrise');
  }
  assert.ok(counts.BEL_downtown > counts.SLT_downtown && counts.SLT_downtown > counts.THW_downtown);
  assert.ok(counts.ALD_river < 10);
});
