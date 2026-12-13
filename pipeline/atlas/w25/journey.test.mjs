import assert from 'node:assert/strict';
import test from 'node:test';
import { journey } from './journey.mjs';
import { loadAtlas } from '../lib.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { distance } from './transit.mjs';
const t = createTerrain(loadAtlas().terrain);
for (const [a, b, mode] of [
  ['ALD', 'BEL', 'rail'],
  ['SLT', 'BEL', 'ferry'],
  ['THW', 'RUR-gullrock', 'ferry'],
  ['THW-ferry', 'RUR-pelican', 'ferry'],
  ['P01', 'P15', 'car'],
  ['ALD', 'ALD-dam', 'car'],
])
  test(a + ' ↔ ' + b + ' ' + mode, () => {
    const r = journey(a, b, { mode }),
      s = journey(b, a, { mode });
    assert.ok(Math.abs(r.km - s.km) < 0.01 && r.minutes > 0);
    assert.ok(r.legs.some((l) => l.mode === mode));
    for (const [i, l] of r.legs.entries()) {
      if (i) assert.ok(distance(l.line[0], r.legs[i - 1].line.at(-1)) < 0.00001);
      if (l.mode === 'rail') assert.deepEqual(l.stops, ['ALD-station', 'IRV-station', 'SLT-station', 'BEL-central']);
      if (l.mode === 'ferry')
        for (let j = 1; j < l.line.length; j++) {
          const a = l.line[j - 1],
            b = l.line[j],
            n = Math.ceil(distance(a, b) / 0.02);
          for (let k = 0; k <= n; k++) assert.ok(t.isSea(...a.map((x, q) => x + ((b[q] - x) * k) / n)));
        }
    }
  });
test('Island transfer from Bellhaven and via stop', () => {
  const j = journey('BEL', 'RUR-gullrock', { via: 'THW-ferry' });
  assert.ok(j.legs.some((l) => l.mode === 'car') && j.legs.some((l) => l.mode === 'ferry'));
  assert.deepEqual(j.legs, journey('BEL', 'RUR-gullrock').legs);
});
test('No car to islands or remote refuge, no freight boarding', () => {
  for (const id of ['KES-refuge', 'RUR-gullrock', 'RUR-pelican'])
    assert.throws(() => journey('BEL', id, { mode: 'car' }), /road access|approach/);
  assert.throws(() => journey('BEL', 'IRV-yard', { mode: 'rail' }), /No rail/);
});
