import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { loadAtlas } from '../lib.mjs';
import { review } from './review.mjs';
import { protections } from '../draft/build.mjs';
test('published regional catalogue, V2 continuity and cache bytes', () => {
  const report = read('draft', 'review'),
    w = read('draft', 'atlas-v3.draft');
  assert.equal(report.layouts.length, 21);
  assert.equal(w.status, 'draft');
  assert.equal(w.version, 2);
  assert.equal(w.targetVersion, 3);
  assert.deepEqual(w.venue_sites, loadAtlas().venue_sites);
  const entries = report.layouts.map(({ name, base }) => ({ name, base, layout: read('layout', name) }));
  const result = review(w, entries, new Map(read('.', 'lots').lots.map((p) => [p.id, p])), protections(w));
  assert.deepEqual(JSON.parse(JSON.stringify(result)), report);
  assert.equal(read('draft', 'connections').crossings.length, 3);
});
