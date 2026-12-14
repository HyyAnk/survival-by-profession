import test from 'node:test';
import assert from 'node:assert/strict';
import { site, areas } from './fixtures.mjs';
import { arrange, footprint, overlaps } from '../../../channel/h3/engine/maritime/placement.js';
import { circuit, motion } from '../../../channel/h3/engine/maritime/traffic.js';
import { fleet } from '../../../channel/h3/engine/maritime/hulls.js';
for (const area of areas)
  test(area + ' full circuits, depth, docking, seeking', () => {
    const { layout, waterAt, bed } = site(area),
      boats = arrange(layout, waterAt);
    const moving = boats.filter((b) => b.lane),
      fixed = boats.filter((b) => !b.lane);
    const bridges = layout.terrain.bridges.map(({ line }) => {
      const [[x, z], [u, v]] = line.map((p) => p.map((x, i) => (x - layout.frame.origin_km[i]) * 1000));
      const d = Math.hypot(u - x, v - z),
        a = (48 * (v - z)) / d,
        b = (48 * (x - u)) / d;
      return [
        [x + a, z + b],
        [u + a, v + b],
        [u - a, v - b],
        [x - a, z - b],
      ];
    });
    const obstacles = [...bridges, ...layout.piers.map((p) => p.poly), ...fixed.map((b) => footprint(b))];
    for (const b of moving) {
      b.route = circuit(b.lane);
      b.start = (b.distance / b.lane.length) * b.route.length;
      const first = motion(b, 0),
        end = motion(b, b.route.length / b.route.speed);
      assert.ok(Math.hypot(first.x - end.x, first.z - end.z) < 1e-6);
      assert.deepEqual(motion(b, 0), first);
    }
    for (let i = 0; i <= 400; i++) {
      const seen = [];
      for (const b of moving) {
        const state = motion(b, ((i / 400) * b.route.length) / b.route.speed);
        const p = footprint({ ...b, ...state }, 0.75);
        const note = b.type + ' at ' + state.x + ',' + state.z;
        for (const q of p) assert.ok(waterAt(...q)?.level - bed(...q) > fleet[b.type][4], note);
        assert.ok(
          seen.every((poly) => !overlaps(poly, p)),
          note + ' traffic',
        );
        assert.ok(
          obstacles.every((poly) => !overlaps(poly, p)),
          note + ' fixed',
        );
        seen.push(p);
      }
    }
    for (const b of fixed) assert.equal(motion(b, 812).x, b.x);
  });
