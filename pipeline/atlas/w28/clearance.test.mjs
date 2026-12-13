import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BUILD_DIR } from '../lib.mjs';
import { read } from '../draft/publish.mjs';
import { clearance } from '../countryside/clearance.mjs';
import { unpackShade } from '../../../channel/h3/engine/terrain-shade.js';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
for (const name of ['ALD_corrin_w23', 'BEL_westvale_w24', 'ALD_wren_w23', 'KES_flats_w23', 'KES_flood_w23'])
  test(name + ' restores land cover outside the streets and plots', () => {
    const l = read('layout', name),
      t = createTerrain(l.terrain.layers),
      clear = clearance(l),
      dir = 'terrain/shade',
      data = unpackShade(read(dir, name), new Uint8Array(fs.readFileSync(path.join(BUILD_DIR, dir, name + '.bin'))));
    for (const kind of ['trees', 'rocks']) {
      const p = data[kind];
      let count = 0;
      for (let i = 0; i < (p?.n ?? 0); i++) {
        const x = p.pos[i * 3],
          z = p.pos[i * 3 + 2];
        if (Math.abs(x) > l.size_m[0] / 2 || Math.abs(z) > l.size_m[1] / 2) continue;
        assert.ok(clear(x, z) && !t.waterAt(l.frame.origin_km[0] + x / 1000, l.frame.origin_km[1] + z / 1000));
        count++;
      }
      if (kind === 'trees') assert.ok(count > 25, name + ' ' + count);
    }
  });
