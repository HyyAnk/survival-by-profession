import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../draft/publish.mjs';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { checkEntrances } from '../w16/check-entrances.mjs';
for (const [area, min, max] of [
  ['IRV_company', 5, 7],
  ['THW_oldpines', 3, 5],
])
  test(area + ' housing and shared spaces', async () => {
    const l = read('layout', area + '_w22');
    const lots = new Set(l.lots.filter((p) => p.zone === 'residential_dense' && p.kind === 'filler').map((p) => p.id));
    const homes = l.place.filter((p) => p.m === 'apartment_block' && lots.has(p.lot));
    assert.ok(lots.size > 25 && homes.length > 40);
    assert.ok(homes.every((p) => p.p.floors >= min && p.p.floors <= max));
    assert.ok(l.place.some((p) => p.m === 'rowhouse') && l.place.some((p) => p.m === 'ground_kit'));
    const shared = l.lots.filter((o) =>
      ['lawn', 'bench', 'tree'].every((k) => l.place.some((p) => p.lot === o.id && p.p.piece === k)),
    );
    assert.ok(shared.length > 80);
    await checkEntrances(l);
    assert.equal(l.streets.key, streetsKey(l));
    assert.equal(read('far', area + '_w22').layout, area + '_w22');
  });
