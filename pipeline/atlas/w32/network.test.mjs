import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { urbanPolys, loadErosion } from '../lib.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { journey } from '../w25/journey.mjs';
import { settlements } from './settlements.mjs';
test('Rural centres have dry site access and a route to their hub', async () => {
  const w = read('draft', 'atlas-v3.draft'),
    t = createTerrain(w.terrain, { urban: urbanPolys(w), erosion: await loadErosion() });
  assert.deepEqual(w.settlements, settlements(w));
  assert.equal(new Set(w.settlements.map((p) => p.id)).size, w.settlements.length);
  assert.equal(new Set(w.settlements.map((p) => p.hub)).size, 6);
  for (const p of w.settlements) {
    const [x, z] = p.at;
    for (const [dx, dz] of [
      [0, 0],
      [0.16, 0],
      [-0.16, 0],
      [0, 0.16],
      [0, -0.16],
    ])
      assert.ok(!t.waterAt(x + dx, z + dz) && !t.isUrban(x + dx, z + dz), p.id);
    const trip = journey(p.id, p.hub, { mode: 'car' });
    assert.ok(
      trip.km > 0 &&
        (trip.legs[0].mode !== 'walk' || trip.legs[0].km <= 0.026) &&
        trip.legs.every((l) => l.mode !== 'walk' || l.km < 0.25),
      p.id,
    );
  }
  for (const [a, b] of [
    ['V-westvale', 'P15'],
    ['P15', 'V-westvale'],
  ])
    assert.ok(Math.abs(journey(a, b, { mode: 'car' }).km - 1.8) < 1e-6);
});
