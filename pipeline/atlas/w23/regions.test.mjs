import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { checkEntrances } from '../w16/check-entrances.mjs';
for (const id of ['ALD_corrin', 'ALD_wren', 'KES_flats', 'KES_flood'])
  test(id + ' roads, pads and water', async () => {
    const l = read('layout', id + '_w23'),
      t = createTerrain(l.terrain.layers, { urban: l.terrain.urban }),
      km = (x, z) => [l.frame.origin_km[0] + x / 1000, l.frame.origin_km[1] + z / 1000],
      y = (x, z) => t.heightAt(...km(x, z));
    for (const r of l.roads)
      for (let i = 1; i < r.line.length; i++) {
        const [a, b] = r.line[i - 1],
          [c, d] = r.line[i],
          len = Math.hypot(c - a, d - b),
          n = Math.ceil(len / 4);
        let h = y(a, b);
        for (let j = 0; j <= n; j++) {
          const x = a + ((c - a) * j) / n,
            z = b + ((d - b) * j) / n,
            H = y(x, z);
          assert.ok(!t.waterAt(...km(x, z)), r.id + ' wet ' + [x, z]);
          assert.ok((Math.abs(H - h) * n) / len < 0.11, r.id + ' slope ' + [x, z, H, h]);
          h = H;
        }
      }
    for (const p of l.place.filter((p) => !p.prop)) {
      const [x, z] = p.at;
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          assert.ok(Math.abs(y(x + (i * p.p.w) / 2, z + (j * p.p.d) / 2) - y(x, z)) < 0.15, p.at.join());
    }
    if (l.city === 'KES') {
      assert.ok(y(0, 108) < t.waterAt(...km(0, 108)).level);
      const wet = id === 'KES_flood';
      assert.equal(!!t.waterAt(...km(0, 0)), wet);
      assert.equal(
        l.roads.some((r) => r.id === 'K-low'),
        !wet,
      );
      for (const mode of ['car', 'foot']) assert.ok(l.roads.find((r) => r.id === l.draft.access[mode] && r.walk >= 1));
    }
    await checkEntrances(l);
  });
