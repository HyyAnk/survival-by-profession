import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createCity } from '../../../channel/h3/engine/city.js';
import { PerspectiveCamera } from '../../../channel/h3/vendor/three.module.js';
import { read } from '../draft/publish.mjs';
import { areas } from './fixtures.mjs';
const kit = { LIB: {}, palette: createRequire(import.meta.url)('../../../channel/atlas/kit/palette.json') };
for (const name of areas)
  test(name + ' H3 ground, collision and LOD', (t) => {
    const source = read('layout', name);
    // Isolate the full terrain and pier pass from unrelated building model imports.
    const layout = {
      ...source,
      place: [],
      mass: [],
      lots: [],
      roads: [],
      streets: undefined,
      streetFinish: undefined,
      regional: undefined,
    };
    const city = createCity({
      layout,
      kit,
      toonGrad: null,
      signs: false,
      terrainShade: false,
      landRocks: false,
      landTrees: false,
      horizon: null,
      waterReflect: false,
    });
    const root = city.group.getObjectByName('maritime');
    assert.ok(root && city.stats.maritime.moored > 0);
    t.diagnostic(JSON.stringify(city.stats.maritime));
    const pole = city.colliders.find((c) => c.model === 'mast');
    if (pole) assert.ok(city.blocked(...pole.center));
    const camera = new PerspectiveCamera();
    city.setTime(7);
    city.setNight(1, { wind: [2, 1], rain: 0.4 });
    camera.position.set(9000, 500, 9000);
    city.update(camera);
    assert.ok(
      !root.children
        .filter((g) => g.isGroup && g.getObjectByName('box'))
        .some((g) => g.name === 'yacht' && g.visible),
    );
    if (name.startsWith('SLT')) {
      const details = [];
      root.children
        .filter((g) => g.name === 'cargo')
        .forEach((g) =>
          g.traverse((o) => {
            if (o.name.includes(':fine:')) details.push(o);
          }),
        );
      assert.ok(details.length > 0 && details.every((m) => !m.visible));
      camera.position.set(320, 12, -365);
      city.update(camera);
      assert.ok(details.some((m) => m.visible) && details.some((m) => !m.visible));
      const pier = city.piers.find((p) => p.id === 'pier:PRT:1240');
      assert.ok(city.surfaceAt(320, -381) > pier.waterLvl);
      assert.equal(city.blocked(320, -381), null);
    }
  });
