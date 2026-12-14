import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BUILD_DIR } from '../lib.mjs';
import { read } from '../draft/publish.mjs';
import { design } from './types.mjs';
import { verifyRoutes } from './clearance.mjs';
import { renderJunction } from '../../../channel/h3/engine/junctions/render.js';
import { Group, MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
import * as street_kit from '../../../channel/atlas/kit/models/street_kit.mjs';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
const { layouts } = read('draft', 'junctions');
test('16 sites, 6 cities, 8 designs in a separate V3 catalogue', () => {
  assert.equal(layouts.length, 16);
  assert.equal(new Set(layouts.map((e) => e.site.city)).size, 6);
  assert.equal(new Set(layouts.map((e) => e.site.kind)).size, 8);
  assert.equal(read('draft', 'review').layouts.length, 21);
});
for (const entry of layouts)
  test(entry.name + ' geometry, traffic and published data', () => {
    const { name, site } = entry,
      l = read('layout', name);
    assert.equal(createHash('sha256').update(JSON.stringify(l)).digest('hex'), entry.sha256);
    assert.equal(streetsKey(l), l.streets.key);
    const lots = new Set(l.lots.map((o) => o.id));
    assert.ok(l.place.every((o) => !o.lot || lots.has(o.lot)));
    assert.deepEqual(l.junction.decks, JSON.parse(JSON.stringify(design(site).decks)));
    const checks = verifyRoutes(l.junction);
    assert.equal(checks.minSeparation, entry.minSeparation);
    assert.equal(checks.trips, entry.trips);
    const ground = { heightAt: () => site.height, group: new Group(), stats: { tris: 0 } };
    const api = renderJunction(l, ground, () => new MeshBasicMaterial(), { street_kit }, {});
    api.setTime(25);
    assert.ok(ground.stats.junction.cars > 0);
    for (const child of ground.group.children)
      assert.ok(child.geometry.attributes.position.array.every(Number.isFinite));
    for (const dir of ['far', 'terrain/shade']) {
      const meta = read(dir, name);
      assert.equal(meta.layout, name);
      assert.deepEqual(meta.origin_km, l.frame.origin_km);
      assert.equal(
        fs.statSync(path.join(BUILD_DIR, dir, name + '.bin')).size,
        dir === 'far' ? 2 * (meta.n16 + meta.r16) : Math.max(...Object.values(meta.parts).map(([o, n]) => o + n)),
      );
    }
  });
