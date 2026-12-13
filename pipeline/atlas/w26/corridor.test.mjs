import assert from 'node:assert/strict';
import test from 'node:test';
import { read } from '../draft/publish.mjs';
import { checkEntrances } from '../w16/check-entrances.mjs';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
const l = read('layout', 'IRV_thornley_w26');
test('single-owner parcels, same houses in Atlas coordinates', () => {
  assert.equal(l.streets.key, streetsKey(l));
  assert.equal(new Set(l.lots.map((p) => p.id)).size, l.lots.length);
  for (const { name, lots } of l.draft.parents) {
    const s = read('layout', name);
    assert.ok(lots.length > 0);
    const list = (L) =>
      L.place
        .filter((p) => !p.prop && lots.includes(p.lot))
        .map((p) => [p.lot, p.m, p.p, p.rot, ...p.at.map((v, i) => Math.round(100 * v + L.frame.origin_km[i] * 1e5))]);
    assert.deepEqual(list(l), list(s));
  }
});
test('clear travel lane across both boundaries', async () => {
  const city = await checkEntrances(l),
    [[x, z], [u, v]] = l.roads.find((r) => r.id === l.draft.spine).line;
  // The concave emergency centre in the source crosses the road. H3 must retain its clipped parts.
  assert.equal(city.stats.offStreet.mass, 0);
  assert.ok(city.stats.offStreet.massCut >= 1 && city.stats.offStreet.massPieces >= 1);
  const len = Math.hypot(u - x, v - z);
  assert.ok(len > 2900);
  let last;
  for (let i = 10; i < len; i += 2) {
    const a = x + ((u - x) * i - (v - z) * 1.7) / len,
      b = z + ((v - z) * i + (u - x) * 1.7) / len,
      y = city.surfaceAt(a, b);
    assert.ok(!city.blocked(a, b, 0.85), 'blocked at ' + [a, b]);
    assert.ok(last == null || Math.abs(y - last) < 0.55, 'height ' + [i, y, last]);
    last = y;
  }
});
