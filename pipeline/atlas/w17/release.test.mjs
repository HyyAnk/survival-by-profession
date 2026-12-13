import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ATLAS_DIR } from '../lib.mjs';
import { streetIndex, centroid } from '../blocks/geom.mjs';
import { checkEntrances } from '../w16/check-entrances.mjs';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { widthAt, offsetPoint } from '../../../channel/h3/engine/street-section.js';
import { developArea, baselines } from './release.mjs';
import { cityNetwork } from './network.mjs';

const read = (f) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, f + '.json'), 'utf8'));
const layout = (id) => read('build/layout/' + id);
const built = baselines.every((id) =>
  fs.existsSync(path.join(ATLAS_DIR, 'build/layout', id.replace(/_w5$/, '_w17.json'))),
);
const integration = (title, fn) => test(title, { skip: !built }, fn);

test('Reject lost arteries and invalid source layouts', () => {
  assert.throws(() => cityNetwork('IRV', {}, { roads: [] }), /Missing open arterial/);
  assert.throws(() => developArea({ city: 'KES' }, 'IRV_station'), /Invalid W5/);
});

integration('Check eight road journeys and the surveyed tie-in beyond the Kestrel crop', () => {
  for (const [city, count, lengths] of [
    ['IRV', 21, ['14.00', '5.22', '10.04', '15.59']],
    ['KES', 14, ['10.47', '12.73', '13.61', '4.70']],
  ]) {
    const plan = cityNetwork(city, read('atlas'), read('build/streets/' + city));
    assert.equal(plan.corridors.length, count);
    assert.deepEqual(
      plan.routes.map((r) => r.km.toFixed(2)),
      lengths,
    );
    if (city === 'KES') {
      const l = layout('KES_narrows_w5');
      assert.throws(() => developArea(l, 'KES_narrows', { ...plan, expressway: [] }, new Set()), /Unverified Narrows/);
      l.streets.key = 'stale';
      assert.throws(() => developArea(l, 'KES_narrows', plan, new Set()), /Invalid W5/);
    }
  }
});

integration('W17 keeps W5 sites, terrain, placements and centre lines across all four crops', () => {
  const atlas = read('atlas'),
    usage = read('usage');
  const protectedIds = new Set([
    ...Object.values(atlas.venue_sites).flat(),
    ...Object.values(usage.episodes).flatMap((e) => Object.keys(e.lots).filter((id) => e.lots[id] === 'featured')),
  ]);
  for (const id of baselines) {
    const old = layout(id),
      area = id.slice(0, -3),
      name = area + '_w17',
      l = layout(name);
    const plan = cityNetwork(old.city, atlas, read('build/streets/' + old.city));
    const rebuilt = developArea(old, area, plan, protectedIds);
    assert.ok(JSON.stringify(l) === JSON.stringify(rebuilt), name + ' out of date');
    for (const field of ['lots', 'mass', 'frame', 'terrain']) assert.deepEqual(l[field], old[field]);
    assert.equal(l.streets.key, streetsKey(l));
    assert.deepEqual(
      l.roads.map((r) => [r.id, r.name, r.line]),
      old.roads.map((r) => [r.id, r.name, r.line]),
    );
    assert.equal(l.place.length, old.place.length);
    for (const [i, p] of l.place.entries()) {
      const was = old.place[i];
      if (protectedIds.has(was.lot) || (was.lot === 'IRV-DTN-0897' && was.p.seed === 73018)) assert.deepEqual(p, was);
      if (!was.prop)
        assert.deepEqual(
          [p.lot, p.at, p.rot, p.m, p.name, p.p.seed],
          [was.lot, was.at, was.rot, was.m, was.name, was.p.seed],
        );
      if (p.frontage || p.walkBoxes) assert.equal(p.lightSite, 0);
    }
    for (const dir of ['far', 'terrain/shade']) assert.equal(read('build/' + dir + '/' + name).layout, name);
  }
});

integration('Industrial and waterfront section widths taper back into W5 on both sides', () => {
  for (const [id, roadId, half, left, right] of [
    ['IRV_foundry', 'IRV-S112', 8.4, 5.6, 4.5],
    ['KES_narrows', 'KES-S2', 6.5, 4.5, 6.5],
    ['IRV_station', 'IRV-S171', 6.5, 4.5, 4.5],
    ['IRV_downtown', 'IRV-S70', 6.5, 4.5, 4.5],
  ]) {
    const l = layout(id + '_w17'),
      road = l.roads.find((r) => r.id === roadId),
      q = road.section,
      index = streetIndex(l);
    assert.equal(q.lanes, 4);
    for (const sign of [-1, 1]) {
      const w = widthAt(road, 0, sign);
      assert.equal(w.half, half);
      assert.equal(w.walk, sign < 0 ? left : right);
      assert.equal(widthAt(road, sign * q.ends[sign < 0 ? 0 : 1]).row, road.w);
      assert.ok(index.onWalk(...offsetPoint(q, 24, sign * (w.half + 2.5))), road.id);
    }
  }
});

function checkApproach(city, l) {
  assert.deepEqual(l.bridgeApproach.join, [200, 856]);
  const decks = [...city.tiles.values()]
    .flatMap((t) => t.items)
    .filter((p) => p.bridge && p.len && p.p.named === 'narrows');
  const first = decks.find((p) => Math.abs(p.at[1] - p.len / 2 - l.bridgeApproach.join[1]) < 0.01);
  assert.equal(first?.p.marks, true, 'first named span must continue the approach markings');
  assert.equal(city.walkAt(200, 600), null);
  assert.ok(city.walkAt(200, 900) > 0);
  assert.ok(Math.abs(city.walkAt(200, 856.01) - city.walkAt(200, 855.99)) < 0.02);
  const line = [...l.roads.find((r) => r.id === 'KES-S0').line.slice(4), l.bridgeApproach.join, [200, 1100]];
  let prev = city.surfaceAt(...line[0]);
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      dx = line[i][0] - x,
      dz = line[i][1] - z,
      n = Math.ceil(Math.hypot(dx, dz) / 5);
    for (let j = 1; j <= n; j++) {
      const a = x + (dx * j) / n,
        b = z + (dz * j) / n,
        h = city.surfaceAt(a, b);
      if (b >= 388) assert.ok(city.walkAt(a, b) != null, 'missing deck ' + [a, b]);
      assert.ok(Math.abs(h - prev) < 0.36, 'step at ' + [a, b, h, prev]);
      prev = h;
    }
  }
}
for (const base of baselines)
  integration('Clear H3 entrances and drivable streets in ' + base.slice(0, -3), async () => {
    const l = layout(base.replace(/_w5$/, '_w17')),
      city = await checkEntrances(l);
    if (l.city === 'KES') checkApproach(city, l);
    if (base === 'IRV_downtown_w5') {
      const parts = [...city.tiles.values()].flatMap((t) => t.mass).filter((m) => m.lot === 'IRV-DTN-B3621');
      const index = streetIndex(l);
      assert.equal(parts.length, 2);
      for (const part of parts) assert.ok(!index.onStreet(...centroid(part.poly)));
    }
  });
