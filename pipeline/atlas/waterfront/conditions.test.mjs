import { develop } from './build.mjs';
import { loadCity } from './probe.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('Sandwick sea follows timeline on both sides of the waterline and rewinds', async () => {
  const c = await loadCity(develop('SLT_sandwick').layout);
  const sea = c.ground.getObjectByName('water:sea-near');
  const period = 12.42 * 3600;
  for (const [t, high] of [
    [period / 4, true],
    [(3 * period) / 4, false],
    [period / 4, true],
  ]) {
    c.setTime(t);
    assert.equal(sea.position.y, high ? 0.24 : -0.24);
    assert.equal(!!c.waterAt(0, -3), high);
    assert.equal(!!c.waterAt(0, 3), high);
    assert.equal(c.waterAt(0, 32).level, sea.position.y);
    assert.equal(c.waterAt(0, -72), null);
  }
});
test('Rain is reversible and live offshore traffic coexists with authored berths', async () => {
  const c = await loadCity(develop('BEL_oldharbor_w21').layout);
  assert.ok(c.stats.maritime.offshore > 0);
  assert.equal(c.stats.maritime.moored, 0);
  const m = c.ground.getObjectByName('ground:waterfront:box').material;
  const dry = m.color.r;
  c.setNight(0.7, { rain: 1 });
  assert.ok(m.color.r < dry);
  c.setNight(0.2, { wet: 0 });
  assert.equal(m.color.r, dry);
});
