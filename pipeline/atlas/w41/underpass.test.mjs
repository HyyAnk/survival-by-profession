import test from 'node:test';
import assert from 'node:assert/strict';
import { underpass } from './underpass.mjs';
import { createTunnels } from '../../../channel/h3/engine/city-tunnels.js';
import { checkGrade } from '../w39/alignment.mjs';
for (const kind of ['stack', 'underpass', 'cut'])
  test(kind + ' has two portals, covered centre and continuous approach floors', () => {
    const { spec, route } = underpass({ kind, id: 'test', height: 19, bearing: 0.35, angle: 1.4, names: ['road'] });
    const t = createTunnels({ layout: { tunnels: [spec] }, heightAt: () => 19, waterAt: () => null });
    assert.equal(t.stats.portals, 2);
    assert.ok(checkGrade(route.line) < 0.04);
    const [x, z] = spec.line[0].map((v, k) => (v + spec.line[1][k]) / 2);
    assert.equal(t.groundAt(x, z), null);
    assert.equal(t.tunnelAt(x, z).floorY, 12);
    assert.ok(t.tunnelAt(x, z).ceilingY < 18.1);
    assert.ok(t.meshes.lamp_glow.length && t.colliders.length);
    for (let i = 1; i < route.line.length; i++)
      for (let n = 0; n <= 80; n++) {
        const [u, y, v] = route.line[i - 1].map((a, k) => a + ((route.line[i][k] - a) * n) / 80);
        assert.ok(Math.abs(t.walkAt(u, v, y) - y - 0.02) < 0.001);
      }
  });
