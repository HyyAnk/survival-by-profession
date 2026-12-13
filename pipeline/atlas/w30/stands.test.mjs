import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
import { buildLandTrees, KIND } from '../../../channel/h3/engine/land-trees.js';
import { read } from '../draft/publish.mjs';
import { stands } from '../countryside/stands.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
for (const name of ['ALD_corrin_w23', 'BEL_westvale_w24'])
  test(name + ' has layered woodland and distant proxies', () => {
    const l = read('layout', name),
      t = createTerrain(l.terrain.layers);
    const trees = stands(l, t, { pos: [], attr: [] });
    assert.deepEqual(stands(l, t, { pos: [], attr: [] }), trees);
    let scrub = 0,
      young = 0;
    for (let i = 0; i < trees.n; i++)
      if (trees.attr[i * 4] === KIND.scrub) scrub++;
      else if (trees.attr[i * 4 + 1] < 17) young++;
    assert.ok(scrub > 100 && young > 100 && trees.n > scrub + young + 500);
    const { group } = buildLandTrees({ trees, toon: () => new MeshBasicMaterial(), survey: true });
    const levels = group.children.filter((g) => g.isLOD);
    assert.ok(levels.some((g) => g.getObjectForDistance(1400).isGroup));
    assert.ok(
      levels.some(
        (g) => g.getObjectForDistance(1400).geometry?.index.count < g.getObjectForDistance(10).geometry.index.count,
      ),
    );
  });
