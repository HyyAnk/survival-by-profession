import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { buildLandTrees, KIND } from '../../../channel/h3/engine/land-trees.js';
import { MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
import { wave } from './audit.mjs';
test('V3 draft covers the seven rural scenes, 23 centres and 21 layouts', () => {
  const r = read('draft', 'review'),
    w = read('draft', 'atlas-v3.draft');
  assert.equal(r.status, 'draft');
  assert.equal(r.wave, wave);
  assert.equal(w.targetVersion, 3);
  assert.equal(r.layouts.length, 21);
  assert.equal(w.settlements.length, 23);
  assert.equal(r.layouts.filter((p) => p.survey.ends).length, 7);
  for (const l of r.layouts.filter((l) => l.survey.ends))
    assert.equal(
      Object.values(l.survey.ends).reduce((n, x) => n + x, 0),
      2 * l.roads,
    );
});
test('Distant woodland reuses geometry and reduces triangles without dropping instances', () => {
  const trees = {
    pos: new Float32Array([10, 0, 0, 3500, 0, 0, 6500, 0, 0]),
    attr: new Uint8Array(Array(3).fill([KIND.broad, 21, 55, 80]).flat()),
    n: 3,
  };
  const options = { trees, toon: () => new MeshBasicMaterial(), habitat: { origin: [0, 0], field: () => 0.5 } };
  const before = buildLandTrees(options),
    after = buildLandTrees({ ...options, survey: true });
  assert.equal(before.stats.trees, after.stats.trees);
  assert.ok(after.stats.tris < before.stats.tris * 0.7);
  const [a, b] = after.group.children.filter((p) => p.isInstancedMesh);
  assert.equal(a.geometry, b.geometry);
});
