import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildModel } from '../../../channel/atlas/kit/kit.mjs';
import * as tower from '../../../channel/atlas/kit/models/office_tower.mjs';
import * as shop from '../../../channel/atlas/kit/models/shopfront_walkup.mjs';
import { ATLAS_DIR } from '../lib.mjs';
import { lotUse } from '../lot-use.mjs';
import { streetIndex, inside } from '../blocks/geom.mjs';
import { bellhavenTower, towerEnvelope } from '../blocks/bellhaven-tower.mjs';
import { baseline, corners, pilot } from '../w11/pilot.mjs';
import { baseName, name, develop, sites } from './pilot.mjs';
import { towerLot } from './square.mjs';
import { createCity } from '../../../channel/h3/engine/city.js';
import { pathToFileURL } from 'node:url';

const read = (rel) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, rel + '.json'), 'utf8'));
const source = new Map(read('versions/v2/streets/BEL').lots.map((l) => [l.id, l]));
const usage = read('usage');
const live = fs.existsSync(path.join(ATLAS_DIR, 'build/layout', baseline + '.json'));
const base = live && pilot(read('build/layout/' + baseline), 'B2');
const run = (u = usage) => develop(base, source, u);

test('service flags cannot mask an explicit filler type or become a far-city kind', () => {
  assert.equal(lotUse({ service: true, filler: { kind: 'bank' } }), 'bank');
  assert.equal(lotUse({ service: false, type: 'clinic' }), 'clinic');
  assert.equal(lotUse({ service: 'bar', filler: { kind: 'mixed_midrise' } }), 'bar');
  assert.equal(lotUse({ service: true }), null);
});

test('a blocked site or missing shaft never counts as a landmark', () => {
  const lot = {
    id: towerLot,
    poly: [
      [0, 0],
      [150, 0],
      [150, 90],
      [0, 90],
    ],
  };
  assert.throws(() => bellhavenTower(lot, () => true), /0605.*\nNW 0,0.*\n\|#+\|/);
  const model = bellhavenTower(lot, () => false);
  model.p.seed = 327;
  assert.throws(() => towerEnvelope(model), /incomplete tower/);
});

test('Downtown publishes the approved B2 + W12 layout and matching assets', { skip: !live }, () => {
  assert.equal(name, 'BEL_downtown_w12');
  for (const folder of ['far', 'terrain/shade']) {
    assert.equal(read('build/' + folder + '/' + name).layout, name);
    assert.ok(fs.statSync(path.join(ATLAS_DIR, 'build', folder, name + '.bin')).size > 0);
  }
  if (fs.existsSync(path.join(ATLAS_DIR, 'build/layout', baseName + '.json')))
    assert.deepEqual(base, read('build/layout/' + baseName));
  if (fs.existsSync(path.join(ATLAS_DIR, 'build/layout/BEL_W12.json')))
    assert.deepEqual(read('build/layout/' + name), read('build/layout/BEL_W12'));
});

test('W12 preserves B2 roads, parcel boundaries and other sites', { skip: !live }, () => {
  const d = run();
  assert.deepEqual(d, read('build/layout/' + name));
  for (const key of ['roads', 'streets', 'frame', 'terrain', 'piers']) assert.deepEqual(d[key], base[key]);
  assert.deepEqual(
    d.lots.map((l) => [l.id, l.poly]),
    base.lots.map((l) => [l.id, l.poly]),
  );
  for (const key of ['place', 'mass', 'lots']) {
    const other = (data) => data[key].filter((p) => !sites.includes(key === 'lots' ? p.id : p.lot));
    assert.deepEqual(other(d), other(base));
  }
  assert.ok(!d.mass.some((m) => sites.includes(m.lot)));
  assert.equal(
    d.trial.lots.filter((l) => corners.includes(l.to)).reduce((n, l) => n + l.after, 0),
    93,
  );
  assert.equal(d.place.filter((p) => p.m === 'apartment_block' && corners.includes(p.lot)).length, 7);
  assert.ok(read('build/far/' + name).kinds.every((k) => typeof k === 'string'));
});

test('a changed input or newly featured site fails before publishing', { skip: !live }, () => {
  assert.throws(() => develop({ ...base, trial: {} }, source, usage), /B2/);
  assert.throws(() => run({ episodes: { locked: { lots: { 'BEL-tower': 'featured' } } } }), /Protected/);
  assert.throws(() => develop(base, new Map([...source].filter(([id]) => id !== 'BEL-FIN-0450')), usage), /0450/);
});

test('services have matching occupied premises and the bank opens onto the B2 forecourt', { skip: !live }, () => {
  const d = run();
  const streets = streetIndex(d);
  for (const [number, use] of [
    ['0450', 'bank'],
    ['0650', 'bar'],
    ['0694', 'restaurant'],
  ]) {
    const id = 'BEL-FIN-' + number;
    assert.equal(d.lots.find((l) => l.id === id).what, use);
    const p = d.place.find((p) => p.lot === id && p.p.tenant === use);
    assert.equal(p.m, shop.meta.id);
    if (use !== 'bank') continue;
    const model = buildModel(shop, { ...p.p, city: d.city }, 0);
    assert.ok(model.signs.length && p.name === 'GREYWATER BANK');
    const [x, , z] = model.anchors.find((a) => a.name === 'entrance').pos;
    const t = (p.rot * Math.PI) / 180;
    for (let i = 0; i <= 9.5; i += 0.25) {
      const at = [p.at[0] + x * Math.cos(t) + (z + i) * Math.sin(t), p.at[1] - x * Math.sin(t) + (z + i) * Math.cos(t)];
      assert.ok(streets.onWalk(...at) && !streets.inRoad(...at));
      assert.ok(!d.place.some((o) => o.m === 'street_kit' && Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) < 1.2));
    }
  }
});

test('Bellhaven Tower has a connected podium, shaft and spire at all three detail levels', { skip: !live }, () => {
  const d = run(),
    streets = streetIndex(d);
  const p = d.place.find((p) => p.landmark === 'BEL-tower');
  const lot = d.lots.find((l) => l.id === towerLot);
  assert.equal(p.lot, lot.id);
  assert.equal(p.name, lot.name);
  for (const lod of [0, 1, 2]) {
    const model = buildModel(tower, { ...p.p, city: 'BEL' }, lod);
    assert.deepEqual(model.errors, []);
    for (const name of ['podium', 'tower shaft', 'upper shaft', 'spire mast'])
      assert.ok(model.parts.some((b) => b.name === name));
    const { min, max } = model.bbox;
    for (const x of [min[0], max[0]])
      for (const z of [min[2], max[2]]) {
        const at = [p.at[0] + x, p.at[1] + z];
        assert.ok(inside(at, lot.poly) && !streets.onStreet(...at));
      }
    assert.ok(Math.abs(max[1] - d.trial.landmark.height) < 0.01);
  }
  for (const other of d.place.filter((o) => o.m === 'office_tower' && o !== p))
    assert.ok(buildModel(tower, { ...other.p, city: 'BEL' }, 2).bbox.max[1] < d.trial.landmark.height);
});

test('H3 loads every building and retains the expected corner entrances', { skip: !live }, async () => {
  const layout = run(),
    LIB = {};
  for (const id of new Set(layout.place.map((p) => p.m)))
    LIB[id] = await import(pathToFileURL(path.join(ATLAS_DIR, 'kit', 'models', id + '.mjs')).href);
  // Isolate loader filtering from terrain lighting. Browser QA runs with the full terrain and painted look.
  const city = createCity({
    layout: { ...layout, terrain: null },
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
  const { mass, massCut, place } = city.stats.offStreet;
  assert.deepEqual([mass, massCut, place], [0, 0, 0]);
  const loaded = new Set(city.colliders.map((c) => c.id));
  for (const [i, p] of layout.place.entries())
    if (!p.prop) assert.ok(loaded.has(p.lot + ':' + i), 'Missing ' + p.lot + ' #' + i);
  for (const { to, after } of layout.trial.lots)
    assert.equal(city.anchors.filter((a) => a.lot === to && a.name === 'entrance').length, after, to);
});
