import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { createCity } from '../../../channel/h3/engine/city.js';
import { Raycaster, Vector3, DoubleSide } from '../../../channel/h3/vendor/three.module.js';
import { checkGrade, crossingGaps } from '../w39/alignment.mjs';
const l = read('layout', 'BEL_grand_w42');
test('Grand junction carries two spines and two curved transfers', () => {
  const [a, b, c, d] = l.junction.decks;
  assert.ok(c.from && d.from);
  assert.ok(crossingGaps(a.line, b.line).every((g) => g >= 7.99));
  for (const r of [a, b, c, d]) assert.ok(checkGrade(r.line) < 0.06);
});
for (const name of ['BEL_grand_w42', 'BEL_centralcut_w44', 'SLT_pemstead_w44', 'ALD_walfield_w44'])
  test(name + ' keeps both tunnel lanes clear at car and truck height', () => {
    const l = read('layout', name);
    const city = createCity({
      layout: { ...l, place: [], mass: [] },
      kit: {
        LIB: {},
        palette: JSON.parse(process.getBuiltinModule('fs').readFileSync('channel/atlas/kit/palette.json')),
      },
      toonGrad: null,
      horizon: null,
      landTrees: false,
      terrainShade: false,
      waterReflect: false,
    });
    if (l.junction.decks.length) assert.ok(city.groundStats.junction.piers > 80);
    city.ground.updateMatrixWorld();
    const line = l.junction.tunnel.line;
    for (const mesh of city.ground.children) if (mesh.isMesh) mesh.material.side = DoubleSide;
    for (const offset of [-2.5, 2.5])
      for (const h of [1.3, 4])
        for (let i = 1; i < line.length; i++) {
          const a = new Vector3(...line[i - 1]),
            b = new Vector3(...line[i]),
            v = b.clone().sub(a),
            len = v.length();
          v.normalize();
          a.add(new Vector3(-v.z * offset, h, v.x * offset));
          const hits = new Raycaster(a, v, 0.01, len - 0.01).intersectObject(city.ground);
          assert.deepEqual(
            hits.slice(0, 4).map((o) => [o.object.name, o.point.toArray()]),
            [],
            [offset, h, i].join(),
          );
        }
  });
