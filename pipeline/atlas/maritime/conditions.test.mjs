import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { MeshToonMaterial } from '../../../channel/h3/vendor/three.module.js';
import { resolvePalette } from '../../../channel/atlas/kit/kit.mjs';
import { buildHarbor } from '../../../channel/h3/engine/maritime/harbor.js';
import { resolveDisaster } from '../../../channel/h3/engine/city-disaster.js';
import { site } from './fixtures.mjs';
const palette = resolvePalette(
  createRequire(import.meta.url)('../../../channel/atlas/kit/palette.json'),
  'BEL',
  1,
);
function build(spec) {
  const { layout, waterAt } = site('BEL_oldharbor_w21');
  return buildHarbor(
    layout,
    { waterAt, piers: layout.piers.map((p) => ({ ...p, topY: 1.86 })) },
    () => new MeshToonMaterial(),
    palette,
    resolveDisaster(spec),
  );
}
test('lights follow sky, wind changes motion, timeline seek is repeatable', () => {
  const h = build(),
    lights = h.group.getObjectByName('harbor lights'),
    boat = h.group.getObjectByName('yacht');
  h.setTime(12);
  h.setNight(1);
  assert.ok(lights.visible);
  const p = boat.position.clone();
  h.setNight(1, { rain: 1, wind: [6, 4] });
  assert.notEqual(boat.position.y, p.y);
  h.setNight(0);
  h.setTime(33);
  h.setTime(12);
  assert.ok(!lights.visible && boat.position.equals(p));
});
test('partial and full blackout', () => {
  const h = build({ blackout: 'partial' });
  h.setNight(1);
  assert.equal(h.group.getObjectByName('harbor lights').material.opacity, 0.35);
  const off = build({ blackout: true });
  off.setNight(1);
  assert.equal(off.group.getObjectByName('harbor lights'), undefined);
  assert.ok(off.stats.offshore > 0);
});
test('abandoned port retains moored vessels, no underway craft or foam', () => {
  const h = build({ day: 12 });
  assert.equal(h.stats.offshore, 0);
  assert.ok(h.stats.moored);
  assert.equal(h.group.getObjectByName('wake'), undefined);
});
