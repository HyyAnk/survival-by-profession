import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { checkEntrances } from '../w16/check-entrances.mjs';
for (const id of ['ALD_corrin_w23', 'BEL_westvale_w24', 'ALD_wren_w23', 'KES_flats_w23', 'KES_flood_w23'])
  test(id + ' resolves both ends of every road', async () => {
    const l = read('layout', id),
      city = await checkEntrances(l);
    assert.equal(l.roadEnds.length, l.roads.length * 2);
    for (const e of l.roadEnds) {
      assert.ok(!city.blocked(...e.at, 1), e.id);
      if (e.type === 'through') assert.ok(Math.hypot(...e.line.at(-1).map((v, i) => v - e.at[i])) >= 240);
      else if (e.type !== 'junction') {
        assert.ok(e.radius >= 10);
        for (let i = 0; i < 12; i++) {
          const x = e.center[0] + 7 * Math.cos((i * Math.PI) / 6),
            z = e.center[1] + 7 * Math.sin((i * Math.PI) / 6);
          assert.ok(!city.blocked(x, z, 0.8) && !city.waterAt(x, z), e.id + ' ' + [x, z]);
        }
      }
    }
  });
