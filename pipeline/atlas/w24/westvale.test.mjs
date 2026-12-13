import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAtlas } from '../lib.mjs';
import { read } from '../draft/publish.mjs';
import { checkEntrances } from '../w16/check-entrances.mjs';
test('R9 and the complete Miller Farm approach', async () => {
  const l = read('layout', 'BEL_westvale_w24'),
    [r, s] = l.roads;
  const km = (p) => p.map((v, i) => +(l.frame.origin_km[i] + v / 1000).toFixed(8));
  for (const p of r.line) {
    const [x, y] = km(p);
    assert.ok(Math.abs(76 + 1.4 * (x - 24) - y) < 0.00001);
  }
  assert.deepEqual(s.line[0], r.line[1]);
  assert.deepEqual(km(s.line.at(-1)), loadAtlas().pois.find((p) => p.id === 'P15').at);
  assert.ok(l.fields.length >= 20);
  assert.equal(new Set(l.fields.map((f) => f.crop)).size, 4);
  const homes = l.place.filter((p) => !p.prop);
  assert.ok(homes.every((p) => p.at[0] < -300 || p.at[0] > 700));
  for (const [i, p] of homes.entries())
    for (const q of homes.slice(i + 1))
      assert.ok(
        Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]) >= (Math.hypot(p.p.w, p.p.d) + Math.hypot(q.p.w, q.p.d)) / 2,
      );
  const c = await checkEntrances(l);
  for (const r of [...l.roads, { line: l.draft.track }])
    for (let i = 1; i < r.line.length; i++) {
      const [x, z] = r.line[i - 1],
        [u, v] = r.line[i],
        n = Math.ceil(Math.hypot(u - x, v - z) / 3);
      for (let k = 0; k <= n; k++) {
        const a = x + ((u - x) * k) / n,
          b = z + ((v - z) * k) / n;
        assert.ok(!c.waterAt(a, b) && !c.blocked(a, b, 1), 'blocked ' + [a, b]);
      }
    }
});
