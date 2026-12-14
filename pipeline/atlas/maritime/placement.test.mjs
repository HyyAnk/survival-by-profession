import test from 'node:test';
import assert from 'node:assert/strict';
import { site, areas } from './fixtures.mjs';
import { arrange, footprint, overlaps } from '../../../channel/h3/engine/maritime/placement.js';
import { fleet } from '../../../channel/h3/engine/maritime/hulls.js';
for (const area of areas)
  test(area + ' berth and traffic clearances', (t) => {
    const { layout, waterAt, bed } = site(area),
      boats = arrange(layout, waterAt);
    const docked = boats.filter((b) => b.pier);
    t.diagnostic(docked.length + ' berthed, ' + (boats.length - docked.length) + ' offshore');
    assert.ok(docked.length && boats.length > docked.length);
    const occupied = layout.piers.map((p) => p.poly);
    for (const b of boats) {
      const poly = footprint(b);
      assert.ok(
        occupied.every((o) => !overlaps(o, poly)),
        b.type,
      );
      occupied.push(poly);
      for (const p of [...poly, [b.x, b.z]])
        assert.ok(waterAt(...p)?.level - bed(...p) > fleet[b.type][4], b.type + ' shallow at ' + p);
    }
    if (area.startsWith('SLT'))
      for (const type of ['container', 'cruise', 'trawler', 'tanker', 'yacht', 'speedboat'])
        assert.ok(
          boats.some((b) => b.type === type),
          type,
        );
  });
