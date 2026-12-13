import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ATLAS_DIR } from '../lib.mjs';
import { footprint, inside, streetIndex } from '../blocks/geom.mjs';
import { checkEntrances } from '../w16/check-entrances.mjs';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { shadeStamp } from '../../../channel/h3/engine/terrain-shade.js';
import { widthAt, offsetPoint } from '../../../channel/h3/engine/street-section.js';
import { baselines, developArea, network } from './release.mjs';

const read = (f) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, f + '.json'), 'utf8'));
const layout = (id) => read('build/layout/' + id);
const built = baselines.every((id) =>
  fs.existsSync(path.join(ATLAS_DIR, 'build/layout', id.replace(/_w5$/, '_w18.json'))),
);
const integration = (title, fn) => test(title, { skip: !built }, fn);

test('Do not substitute another crop or silently drop an arterial', () => {
  assert.throws(() => developArea({ city: 'THW' }, 'SLT_port'), /Invalid W5/);
  assert.throws(() => network('ALD', {}, { roads: [] }), /Missing open arterial/);
});

integration('Districts use surveyed axes and all twelve road trips use the graph', () => {
  const atlas = read('atlas');
  for (const [city, count, km] of [
    ['ALD', 7, [7.23, 9.26, 16.78, 18.2]],
    ['SLT', 7, [4.2, 7.88, 10.6, 10.04]],
    ['THW', 6, [15.51, 5.71, 5.91, 10.54]],
  ]) {
    const plan = network(city, atlas, read('build/streets/' + city));
    assert.equal(plan.districts.length, count);
    assert.equal(new Set(plan.corridors.map((r) => r.id)).size, plan.corridors.length);
    for (const d of plan.districts) assert.ok(plan.corridors.some((r) => r.id === d.id));
    assert.deepEqual(
      plan.routes.map((r) => +r.km.toFixed(2)),
      km,
    );
    for (const r of plan.routes) assert.ok(r.path.length > 1);
  }
});

integration('Rebuild all five areas without moving a W5 building, lot, route or protected site', () => {
  const atlas = read('atlas'),
    usage = read('usage');
  const protectedIds = new Set([
    ...Object.values(atlas.venue_sites).flat(),
    ...Object.values(usage.episodes).flatMap((e) => Object.keys(e.lots).filter((id) => e.lots[id] === 'featured')),
  ]);
  const plans = new Map();
  for (const id of baselines) {
    const old = layout(id),
      area = id.slice(0, -3),
      name = area + '_w18',
      l = layout(name),
      city = old.city;
    if (!plans.has(city)) plans.set(city, network(city, atlas, read('build/streets/' + city)));
    const rebuilt = developArea(old, area, plans.get(city), protectedIds);
    assert.ok(JSON.stringify(l) === JSON.stringify(rebuilt), 'stale ' + name);
    for (const field of ['lots', 'mass', 'frame', 'terrain', 'piers']) assert.deepEqual(l[field], old[field]);
    assert.equal(l.streets.key, streetsKey(l));
    assert.deepEqual(
      l.roads.map(({ role, section, ...r }) => r),
      old.roads,
    );
    const index = streetIndex(l),
      previous = streetIndex(old);
    for (const [i, p] of old.place.entries()) {
      const next = l.place[i];
      if (protectedIds.has(p.lot) || (p.lot === 'ALD-OLD-0712' && [92439, 97360].includes(p.p.seed)))
        assert.deepEqual(next, p);
      if (!p.prop) {
        assert.deepEqual(
          [next.lot, next.m, next.at, next.rot, next.p.seed, next.p.w, next.p.d],
          [p.lot, p.m, p.at, p.rot, p.p.seed, p.p.w, p.p.d],
        );
        for (const corner of footprint(p.at, p.rot, p.p.w, p.p.d))
          assert.ok(!index.onStreet(...corner) || previous.onStreet(...corner), p.lot);
      } else if (p.m === 'street_kit') assert.ok(!index.inRoad(...next.at) || previous.inRoad(...p.at), p.at.join());
    }
    for (const p of l.place.slice(old.place.length)) {
      assert.ok(city === 'ALD' && p.outside && p.prop && !p.lot);
      const points = p.m === 'ground_kit' ? footprint(p.at, p.rot, p.p.w, p.p.d) : [p.at];
      for (const pt of points)
        assert.ok(!index.onStreet(...pt) && !l.lots.some((lot) => inside(pt, lot.poly)), pt.join());
    }
    assert.equal(read('build/far/' + name).layout, name);
    const shade = read('build/terrain/shade/' + name);
    assert.equal(shade.layout, name);
    for (const [field, v] of Object.entries(shadeStamp(l))) assert.deepEqual(shade[field], v);
  }
});

integration('Walley provides six continuous lanes and two clear walks with no false intersection', () => {
  const l = layout('SLT_port_w18'),
    r = l.roads.find((r) => r.id === 'SLT-S151'),
    q = r.section,
    index = streetIndex(l);
  assert.equal(q.lanes, 6);
  assert.equal(widthAt(r, 0).row, 29);
  assert.ok(!l.streetscape.nodes.some((p) => p.join() === q.origin.join()));
  for (let s = -q.ends[0]; s <= q.ends[1]; s++) {
    const w = widthAt(r, s);
    if (s >= -128 && s <= 132) assert.equal(w.half, 10);
    if (s === -192 || s === 196) assert.equal(w.row, 22);
    for (const sign of [-1, 1]) {
      assert.ok(index.inRoad(...offsetPoint(q, s, sign * (w.half - 0.3))), String(s));
      for (const u of [0.4, 2.5, 4]) assert.ok(index.onWalk(...offsetPoint(q, s, sign * (w.half + u))), String(s));
    }
  }
});
integration('Asymmetric walks widen on the public side only', () => {
  for (const [area, id, walk] of [
    ['ALD_river', 219, 6.25],
    ['SLT_port', 7, 6.5],
    ['THW_downtown', 5, 7],
  ]) {
    const l = layout(area + '_w18'),
      r = l.roads.find((r) => r.id === l.city + '-S' + id);
    assert.equal(widthAt(r, 0, -1).walk, walk);
    assert.equal(widthAt(r, 0, 1).walk, 4.5);
  }
});
for (const id of baselines)
  integration('H3 checks every new entrance and retains W5 building visibility in ' + id, async () => {
    const l = layout(id.replace(/_w5$/, '_w18'));
    const city = await checkEntrances(l, layout(id));
    assert.equal(l.trial.streetProps, l.place.filter((p) => p.streetZone).length);
    if (id === 'SLT_port_w5') {
      const q = l.roads.find((r) => r.id === 'SLT-S151').section;
      for (const sign of [-1, 1])
        for (let s = -128; s <= 132; s += 0.5) {
          const pt = offsetPoint(q, s, sign * 12.9);
          const hit = city.blocked(...pt, 0.3);
          assert.ok(!hit, hit?.id + ' at ' + pt);
        }
    }
  });
