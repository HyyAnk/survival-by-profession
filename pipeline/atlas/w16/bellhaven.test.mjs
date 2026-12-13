import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { ATLAS_DIR } from '../lib.mjs';
import { route } from '../atlas-route.mjs';
import { segDist, streetIndex, centroid } from '../blocks/geom.mjs';
import { downtown, harbor, harborBase, expand } from './bellhaven.mjs';
import { network, localNetwork } from './network.mjs';
import { name as w15 } from '../w15/finish.mjs';
import { corridorGroup } from '../../../channel/h3/engine/city-corridors.js';
import { createCity } from '../../../channel/h3/engine/city.js';
import { MeshToonMaterial } from '../../../channel/h3/vendor/three.module.js';
import { widthAt, offsetPoint } from '../../../channel/h3/engine/street-section.js';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';

const read = (f) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, f + '.json'), 'utf8'));
const layout = (id) => read('build/layout/' + id);
const built = [downtown, harbor].every((id) => fs.existsSync(path.join(ATLAS_DIR, 'build/layout', id + '.json')));
const integration = (title, fn) => test(title, { skip: !built }, fn);

test('Horizon roads stop at the detailed kerbs and skip water and duplicate points', () => {
  const line = [
    [-500, 0],
    [-500, 0],
    [500, 0],
  ];
  const city = { size_m: [200, 200], network: { streets: [{ role: 'trunk', line }] } };
  const group = corridorGroup(
    city,
    () => 7,
    (x) => x < 0,
    () => new MeshToonMaterial(),
  );
  const xs = group.children.flatMap((m) =>
    Array.from(m.geometry.attributes.position.array).filter((_, i) => i % 3 === 0),
  );
  assert.equal(Math.min(...xs), 250);
  assert.equal(Math.max(...xs), 500);
  for (const m of group.children) assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
});

test('Reject missing corridors and near layouts that have moved their centre lines', () => {
  assert.throws(() => network({}, { roads: [] }), /Missing Bellhaven arterial/);
  const plan = {
    corridors: [
      {
        id: 'r',
        name: 'road',
        line: [
          [0, 0],
          [1, 0],
        ],
      },
    ],
    routes: [{ path: [] }],
    districts: [],
  };
  assert.throws(
    () =>
      localNetwork(plan, {
        frame: { origin_km: [0, 0] },
        roads: [
          {
            id: 'r',
            name: 'road',
            line: [
              [10, 10],
              [20, 10],
            ],
          },
        ],
      }),
    /alignment/,
  );
});

function intersects(a, b) {
  return a.slice(1).some(([x, y], i) =>
    b.slice(1).some(([X, Y], j) => {
      const [u, v] = a[i],
        [U, V] = b[j];
      const det = (x - u) * (Y - V) - (y - v) * (X - U);
      const m = ((U - u) * (Y - V) - (V - v) * (X - U)) / det,
        n = ((U - u) * (y - v) - (V - v) * (x - u)) / det;
      return m >= 0 && m <= 1 && n >= 0 && n <= 1;
    }),
  );
}
integration('All district axes belong to one connected subset of the frozen road plan', () => {
  const atlas = read('atlas'),
    source = read('build/streets/BEL');
  const { corridors, districts, routes } = network(atlas, source);
  assert.equal(corridors.length, 21);
  assert.equal(districts.length, 8);
  const linked = new Set([corridors[0]]);
  for (const r of linked)
    for (const other of corridors) if (!linked.has(other) && intersects(r.line, other.line)) linked.add(other);
  assert.equal(linked.size, corridors.length);
  for (const d of districts) assert.ok(corridors.some((r) => r.id === d.id));
  assert.equal(routes.length, 7);
  assert.deepEqual(
    routes.slice(0, 4).map((r) => r.km.toFixed(2)),
    ['11.83', '6.84', '11.77', '16.14'],
  );
  assert.equal('path' in route('BEL-tower', 'BEL-ferry'), false);
  for (const id of [downtown, harbor]) {
    const l = layout(id);
    assert.deepEqual(l.network, localNetwork({ corridors, districts, routes }, l));
    const [x, z] = l.frame.origin_km;
    for (const [a, b] of routes[0].path) {
      const p = [(a - x) * 1000, (b - z) * 1000];
      assert.ok(
        l.network.streets.some(({ line }) => line.some((q, i) => i && segDist(p, line[i - 1], q) < 10)),
        String(p),
      );
    }
  }
});

integration('The two releases keep their lots, proxy geometry, road IDs, venue placements and shade sources', () => {
  const atlas = read('atlas'),
    usage = read('usage');
  const protectedIds = new Set([
    ...Object.values(atlas.venue_sites).flat(),
    ...Object.values(usage.episodes).flatMap((e) => Object.keys(e.lots).filter((id) => e.lots[id] === 'featured')),
  ]);
  const plan = network(atlas, read('build/streets/BEL'));
  for (const [id, prev] of [
    [downtown, w15],
    [harbor, harborBase],
  ]) {
    const l = layout(id),
      old = layout(prev);
    assert.deepEqual(l, JSON.parse(JSON.stringify(expand(old, plan, protectedIds))));
    for (const field of ['lots', 'mass', 'frame', 'terrain']) assert.deepEqual(l[field], old[field]);
    assert.equal(l.streets.key, streetsKey(l));
    assert.deepEqual(
      l.roads.map((r) => [r.id, r.name, r.line]),
      old.roads.map((r) => [r.id, r.name, r.line]),
    );
    assert.equal(l.place.length, old.place.length);
    for (const [i, p] of l.place.entries()) {
      const was = old.place[i];
      if (protectedIds.has(p.lot) && !was.frontage && !was.walkBoxes) assert.deepEqual(p, was);
      if (!p.prop) assert.deepEqual([p.lot, p.at, p.rot, p.m, p.name], [was.lot, was.at, was.rot, was.m, was.name]);
      if (p.frontage || p.walkBoxes) assert.equal(p.lightSite, 0);
    }
    for (const area of ['far', 'terrain/shade']) assert.equal(read('build/' + area + '/' + id).layout, id);
  }
});

integration('Brookford has an unobstructed walking band, a four-lane plateau and two transitions', () => {
  const l = layout(harbor),
    index = streetIndex(l);
  const r = l.roads.find((r) => r.id === 'BEL-S95');
  assert.equal(r.section.lanes, 4);
  for (const s of [-94, 94]) assert.equal(widthAt(r, s).row, 22);
  for (let s = -67; s <= 67; s++)
    for (const sign of [-1, 1]) {
      const w = widthAt(r, s, sign);
      assert.equal(w.row, 25);
      assert.equal(w.walk, 5.5);
      for (const u of [1.9, 3, 4.4]) assert.ok(index.onWalk(...offsetPoint(r.section, s, sign * (w.half + u))));
    }
});
for (const district of [harbor, downtown])
  integration('H3 preserves entrances and keeps carriageways clear in ' + district, async () => {
    const l = layout(district),
      LIB = {};
    for (const id of new Set(l.place.map((p) => p.m)))
      LIB[id] = await import(pathToFileURL(path.join(ATLAS_DIR, 'kit/models', id + '.mjs')).href);
    const city = createCity({
      layout: l,
      kit: { LIB, palette: read('kit/palette') },
      toonGrad: null,
      signs: false,
      horizon: null,
      landTrees: false,
      terrainShade: false,
      waterReflect: false,
    });
    city.prepare();
    assert.deepEqual(city.stats.missing, {});
    if (district === harbor) {
      const parts = [...city.tiles.values()].flatMap((t) => t.mass).filter((m) => m.lot === 'BEL-OHB-1816');
      assert.equal(parts.length, 2);
      const index = streetIndex(l);
      for (const m of parts) {
        assert.equal(m.name, 'Old Harbor Ferry Terminal');
        assert.ok(!index.onStreet(...centroid(m.poly)));
      }
    }
    const doors = city.anchors.filter((a) => a.name === 'entrance' && l.place[a.placeIdx]?.frontage);
    assert.equal(doors.length, l.trial.frontages);
    assert.equal(city.stats.offStreet.place, 0);
    const blocked = [];
    for (const a of doors) {
      const p = l.place[a.placeIdx],
        t = (p.rot * Math.PI) / 180,
        c = Math.cos(t),
        s = Math.sin(t);
      check: for (let i = 0; i <= p.frontage.recess + 2.25; i += 0.125)
        for (const u of [-0.4, 0, 0.4]) {
          const hit = city.blocked(a.pos[0] + i * s + u * c, a.pos[2] + i * c - u * s, 0.3);
          if (hit) {
            blocked.push([p.lot, p.p.seed, hit.model, hit.id]);
            break check;
          }
        }
    }
    assert.deepEqual(blocked, []);
  });
