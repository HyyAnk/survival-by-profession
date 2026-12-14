import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
import { resolveDisaster, validateDisasterSpec } from '../../../channel/h3/engine/city-disaster.js';
import { renderJunction } from '../../../channel/h3/engine/junctions/render.js';
import * as street_kit from '../../../channel/atlas/kit/models/street_kit.mjs';
import { read } from '../draft/publish.mjs';
const layout = read('layout', 'BEL_grand_w42');
function scenario(mode) {
  const ground = { heightAt: () => layout.junction.site.height, group: new Group(), stats: { tris: 0 } };
  const city = renderJunction(
    layout,
    ground,
    (color) => new MeshBasicMaterial({ color }),
    { street_kit },
    {},
    resolveDisaster({ junction: mode }),
  );
  const mesh = (slot) => ground.group.getObjectByName('junction:' + slot);
  return { city, mesh, stats: ground.stats.junction };
}
test('flood closes only the bore and blocks both approaches', () => {
  const { city, mesh } = scenario('flood');
  assert.ok(mesh('water'));
  assert.equal(city.trips.size, 4);
  assert.equal(city.route(layout.junction.tunnel.id), null);
  assert.equal(city.colliders.filter((c) => c.model === 'barricade').length, 2);
  assert.equal(scenario('normal').city.trips.size, 5);
});
test('evacuation adds slow traffic and abandonment produces stationary obstacles', () => {
  const normal = scenario('normal'),
    evac = scenario('evacuation'),
    abandoned = scenario('abandoned');
  assert.ok(evac.stats.cars > normal.stats.cars * 2);
  assert.equal(abandoned.city.trips.size, 0);
  assert.equal(abandoned.city.setTime, undefined);
  assert.equal(abandoned.city.colliders.filter((c) => c.model === 'abandoned-car').length, abandoned.stats.cars);
  assert.ok(normal.stats.tris < 130000);
});
test('lights, mode validation and legacy day zero', () => {
  assert.equal(resolveDisaster({ day: 0 }), null);
  assert.notEqual(
    scenario('blackout').mesh('lamp').material.color.getHex(),
    scenario('normal').mesh('lamp').material.color.getHex(),
  );
  assert.ok(validateDisasterSpec({ junction: 'bad' }).errors.length);
  assert.equal(validateDisasterSpec({ junction: 'flood' }).errors.length, 0);
});
