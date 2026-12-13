import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MeshToonMaterial } from '../../../channel/h3/vendor/three.module.js';
import { streetsKey, buildStreets } from '../../../channel/h3/engine/city-streets.js';
import { makeSection, widthAt, offsetPoint, sectionMarks } from '../../../channel/h3/engine/street-section.js';
import { shopSide, officeSide } from './sidewalks.mjs';
import { BUILD_DIR, ATLAS_DIR } from '../lib.mjs';
import { streetIndex, footprint, overlap, inside } from '../blocks/geom.mjs';
import { baseline, corners, origin, pilot, validateSource } from './pilot.mjs';
import { verifyWalks } from './walk-check.mjs';

const r = {
  cls: 'arterial',
  w: 22,
  walk: 4.5,
  line: [
    [-400, 0],
    [400, 0],
  ],
  id: 'test',
};
const spec = { lanes: 6, carriageway: 20, walk: 6, plateau: [156, 156], ends: [216, 216], median: 4, opening: 19 };
const road = { ...r, section: makeSection(r, [0, 0], spec) };

test('symmetric widths, continuous taper, equal total widths with different sections invalidate the bake', () => {
  assert.equal(widthAt(road, -84).row, 36);
  assert.equal(widthAt(road, 186).row, 29);
  assert.equal(widthAt(road, 217).row, 22);
  assert.throws(() => makeSection(r, [0, 0], { ...spec, lanes: 5 }));
  assert.throws(() => makeSection(r, [0, 0], { ...spec, ends: [120, 216] }));
  assert.throws(() => makeSection(r, [395, 0], spec));
  const other = { ...r, section: makeSection(r, [0, 0], { ...spec, median: 0, carriageway: 24 }) };
  assert.notEqual(streetsKey({ roads: [road] }), streetsKey({ roads: [other] }));
});

test('B2 keeps the carriageway centred and tapers each side independently', () => {
  const walk = { negative: shopSide, positive: officeSide };
  const section = makeSection(r, [0, 0], { ...spec, median: 0, walk });
  const b2 = { ...r, section };
  for (const s of [-156, 0, 156]) {
    assert.equal(widthAt(b2, s, -1).edge, 17);
    assert.equal(widthAt(b2, s, 1).edge, 15);
    assert.equal(widthAt(b2, s).row, 32);
    assert.equal(widthAt(b2, s).half, 10);
  }
  for (const sign of [-1, 1]) {
    assert.equal(widthAt(b2, sign * 186, -1).edge, 14);
    assert.equal(widthAt(b2, sign * 186, 1).edge, 13);
    assert.equal(widthAt(b2, sign * 216, sign).edge, 11);
  }
  const mirror = { ...r, section: { ...section, walk: { negative: officeSide, positive: shopSide } } };
  assert.notEqual(streetsKey({ roads: [b2] }), streetsKey({ roads: [mirror] }));
  for (const bad of [
    { negative: shopSide },
    { ...walk, positive: { ...officeSide, clear: 0 } },
    { ...walk, negative: { ...shopSide, front: NaN } },
  ]) {
    assert.throws(() => makeSection(r, [0, 0], { ...spec, walk: bad }), RangeError);
  }
});

test('fractional junction limits terminate and draw two internal dashes per direction', () => {
  const cuts = [];
  sectionMarks(road, 100, [[17.99, 328.128]], (_, a, b, l, h) => {
    assert.ok(b > a && b - a <= 4.001);
    if (a <= 19.5 && b > 19.5) cuts.push((l + h) / 2);
  });
  assert.equal(cuts.length, 8);
  assert.deepEqual(
    cuts
      .filter((x) => x > 0)
      .sort((a, b) => a - b)
      .map((x) => +x.toFixed(2)),
    [2.22, 5.33, 8.67, 11.55],
  );
});

test('W5 excludes interior rings from a road polygon', () => {
  const a = streetIndex({
    streets: { C: [[0, 0, [1, 1, 19, 1, 19, 19, 1, 19], [5, 5, 15, 5, 15, 15, 5, 15]]], P: [] },
  });
  assert.equal(a.inRoad(10, 10), false);
  assert.equal(a.inRoad(3, 10), true);
});

const read = (rel) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, rel), 'utf8'));
const live = fs.existsSync(path.join(BUILD_DIR, 'layout', baseline + '.json'));
const base = live && read('build/layout/' + baseline + '.json');

test('protected corners and stale inputs fail closed', { skip: !live }, () => {
  const atlas = read('atlas.json'),
    lots = read('versions/v2/lots.json').lots,
    usage = read('usage.json');
  assert.ok(validateSource(base, atlas, lots, usage).venues >= 109);
  assert.throws(() => validateSource({ ...base, atlas_version: 1 }, atlas, lots, usage));
  usage.episodes.test = { lots: { [corners[0]]: 'featured' } };
  assert.throws(() => validateSource(base, atlas, lots, usage), /protected/);
});

for (const variant of ['B', 'C', 'B2'])
  test('Langwick ' + variant + ' · same V2 outside pilot, build, walk and drive', { skip: !live }, () => {
    const layout = pilot(base, variant);
    const preview = 'build/layout/BEL_W11_' + variant + '.json';
    if (fs.existsSync(path.join(ATLAS_DIR, preview))) assert.deepEqual(layout, read(preview));
    assert.deepEqual(
      layout.roads.map((r) => r.line),
      base.roads.map((r) => r.line),
    );
    const outside = (d) => d.lots.filter((l) => !corners.includes(l.id));
    assert.deepEqual(outside(layout), outside(base));
    const buildings = (d) => d.place.filter((p) => !p.prop && corners.includes(p.lot));
    assert.deepEqual(
      buildings(layout).map((p) => [p.m, p.p.seed, p.p.floors]),
      buildings(base).map((p) => [p.m, p.p.seed, p.p.floors]),
    );
    const ground = buildStreets({
      layout,
      landAt: () => 0,
      roadY: () => () => 0,
      colors: { road: '#494b50', walk: '#cfcfcf' },
      toon: (color) => new MeshToonMaterial({ color }),
    });
    assert.ok(ground.stats.baked);
    const junction = ground.junctions.find((j) => Math.hypot(j.p[0] - origin[0], j.p[1] - origin[1]) < 0.001);
    assert.deepEqual(
      junction.arms.map((a) => a.cw),
      variant === 'C' ? [7, 7, 12, 12] : [7, 7, 10, 10],
    );
    assert.equal(ground.posts.length, 2);
    for (const post of ground.posts) assert.ok(ground.onWalk(...post.center));
    const index = streetIndex(layout);
    if (variant === 'B2') verifyWalks(layout, ground, index);
    for (const lot of layout.lots.filter((l) => corners.includes(l.id))) {
      const rings = [
        ...layout.mass.filter((m) => m.lot === lot.id).map((m) => m.poly),
        ...buildings(layout)
          .filter((p) => p.lot === lot.id)
          .map((p) => footprint(p.at, p.rot, p.p.w, p.p.d)),
      ];
      for (const [i, Q] of rings.entries()) {
        assert.ok(
          Q.every((p) => inside(p, lot.poly) && !index.inRoad(...p)),
          lot.id + ' footprint ' + i,
        );
        assert.ok(
          rings.slice(i + 1).every((P) => !overlap(P, Q, 0.02)),
          lot.id + ' overlap ' + i,
        );
      }
    }
    for (const road of layout.roads.filter((r) => r.section)) {
      const q = road.section,
        main = q.lanes === 6;
      for (const sign of [-1, 1]) {
        const station = sign * (main ? 90 : 30),
          h = widthAt(road, station).half;
        for (const u of [-1, 1]) {
          assert.ok(ground.onWalk(...offsetPoint(q, station, u * (h + 3))));
          assert.ok(ground.inRoad(...offsetPoint(q, station, u * (h - 0.2))));
          const edge = widthAt(road, station, u).edge;
          assert.ok(ground.onWalk(...offsetPoint(q, station, u * (edge - 0.1))));
          assert.ok(!ground.onWalk(...offsetPoint(q, station, u * (edge + 0.1))));
        }
        const crossing = sign * ((main ? 7 : variant === 'C' ? 12 : 10) + 7.6);
        for (let x = -h + 0.5; x < h; x += 0.25) assert.ok(ground.inRoad(...offsetPoint(q, crossing, x)));
        for (let t = 0; t < q.ends[sign < 0 ? 0 : 1]; t += 0.5) {
          const p = offsetPoint(q, t * sign, sign * 4.8);
          assert.ok(ground.inRoad(...p) && index.inRoad(...p), 'drive ' + p);
          assert.ok(!ground.onWalk(...p));
        }
        const centre = offsetPoint(q, station, 0);
        assert.equal(ground.onWalk(...centre), main && variant === 'C');
        assert.equal(ground.inRoad(...centre), index.inRoad(...centre));
      }
    }
  });
