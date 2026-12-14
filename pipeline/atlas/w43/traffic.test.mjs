import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { network } from '../../../channel/h3/engine/junctions/network.js';
import { traffic } from '../../../channel/h3/engine/junctions/traffic.js';
import { decks } from '../../../channel/h3/engine/junctions/decks.js';
import * as street_kit from '../../../channel/atlas/kit/models/street_kit.mjs';
import { Group, MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
const { junction: j } = read('layout', 'BEL_grand_w42'),
  net = network(j);
const [main, cross, west, east] = j.decks;
test('only explicit open transfers connect stacked roads', () => {
  assert.equal(net.route(main.id, cross.id), null);
  assert.equal(net.route(cross.id, main.id).via[1], west.id);
  assert.equal(network(j, [west.id]).route(cross.id, main.id).via[1], east.id);
  assert.equal(network(j, [main.id]).route(cross.id, main.id), null);
  assert.equal(network(j, [j.tunnel.id]).route(j.tunnel.id), null);
  for (const lift of [0, 8.05, 16.05]) {
    const y = j.site.height + lift;
    assert.ok(Math.abs(net.surfaceAt(0, 0, y, j.site.height) - y) < 0.001);
  }
});
test('both transfers stay on the road and pass the railing openings', () => {
  const boxes = decks(j.decks, () => j.site.height).colliders;
  for (const trip of net.trips.values())
    if (trip.via)
      for (let s = 0; s < trip.length; s += 2) {
        const [x, y, z] = trip.at(s);
        assert.ok(Math.abs(net.surfaceAt(x, z, y, j.site.height) - y) < 0.1, trip.id + ' off surface at ' + s);
        for (const box of boxes) {
          const dx = x - box.center[0],
            dz = z - box.center[1];
          if (Math.abs(dx) > 6 || Math.abs(dz) > 6 || box.y0 > y + 2 || box.y0 + box.h < y - 0.1) continue;
          const c = Math.cos(box.rot),
            sn = Math.sin(box.rot);
          assert.ok(
            Math.abs(dx * c - dz * sn) > box.half[0] + 1 || Math.abs(dx * sn + dz * c) > box.half[1] + 1,
            trip.id + ' ' + s + ' ' + box.id,
          );
        }
      }
});
test('instanced H3 traffic follows scene time, including backwards seeks', () => {
  const group = new Group(),
    cars = traffic(group, net, { street_kit }, {}, () => new MeshBasicMaterial());
  assert.ok(cars.count > 70);
  const snapshot = () => group.children.flatMap((m) => Array.from(m.instanceMatrix.array));
  const a = snapshot();
  cars.setTime(10);
  assert.notDeepEqual(snapshot(), a);
  cars.setTime(0);
  assert.deepEqual(snapshot(), a);
  assert.ok(a.every(Number.isFinite));
});
