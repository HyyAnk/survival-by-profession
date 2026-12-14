import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { segDist } from '../blocks/geom.mjs';
test('Westvale clusters have road access, open agricultural land, orchards and services', () => {
  const l = read('layout', 'BEL_westvale_w24'),
    homes = l.place.filter((p) => !p.prop);
  for (const [x, z] of [
    [-565, -320],
    [970, -245],
    [-695, 80],
  ])
    assert.ok(homes.filter((p) => Math.hypot(x - p.at[0], z - p.at[1]) < 165).length >= 12);
  for (const p of homes) {
    assert.ok(
      l.roads.some((r) => r.line.some((q, i) => i && segDist(p.at, r.line[i - 1], q) < 65)),
      p.at.join(),
    );
    assert.ok(!l.fields.some((f) => p.at[0] >= f.x && p.at[0] <= f.x + f.w && p.at[1] >= f.z && p.at[1] <= f.z + f.d));
  }
  assert.ok(l.fields.some((f) => f.crop === 'orchard'));
  assert.ok(homes.some((p) => p.p.tenant === 'clinic'));
});
