import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { regional } from './regional.mjs';
import { addRegional } from '../../../channel/h3/engine/land-routes.js';
import { Group, MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
import { segDist } from '../blocks/geom.mjs';
test('All published scenes share regional chainage and settlement centres', () => {
  const world = read('draft', 'atlas-v3.draft');
  const visible = new Set(['V-westvale', 'V-corrin']);
  for (const { name } of read('draft', 'review').layouts) {
    const l = read('layout', name),
      saved = l.regional;
    if (l.draft.settlement) visible.add(l.draft.settlement);
    for (const v of saved.villages) visible.add(v.id);
    regional(l, world);
    assert.deepEqual(saved, l.regional, name);
    for (const e of l.roadEnds ?? [])
      if (e.type === 'through') {
        assert.ok(
          saved.roads.some((r) => r.line.some((q, i) => i && segDist(e.line.at(-1), r.line[i - 1], q) < 1)),
          name + e.id,
        );
      }
  }
  assert.deepEqual([...visible].sort(), world.settlements.map((p) => p.id).sort());
});
test('Distant roads support villages, clear tree roots and leave a dry transition to the local survey', () => {
  const l = read('layout', 'BEL_westvale_w24'),
    group = new Group();
  const keep = addRegional({
    layout: l,
    group,
    toon: () => new MeshBasicMaterial(),
    surface: (x, z, h) => h,
    raw: () => 1,
    waterAt: () => null,
    T: { isUrban: () => false },
    noInk: [],
  });
  const mesh = group.getObjectByName('ground:regional:asphalt');
  assert.ok(mesh.geometry.attributes.position.count > 500);
  assert.ok(group.getObjectByName('ground:regional:roofs').count > 10);
  assert.ok(keep(0, 0));
  assert.ok(!keep(800, 1900));
});
