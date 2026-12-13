import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ATLAS_DIR } from '../lib.mjs';
import { architecture, name } from './frontages.mjs';
import { name as w12 } from '../w12/pilot.mjs';
import { applyFrontage } from '../../../channel/h3/engine/city-frontage.js';
import { createCity } from '../../../channel/h3/engine/city.js';
import { buildModel, BUDGETS } from '../../../channel/atlas/kit/kit.mjs';
import { streetIndex } from '../blocks/geom.mjs';

const read = (rel) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, rel + '.json'), 'utf8'));
const live = fs.existsSync(path.join(ATLAS_DIR, 'build/layout', w12 + '.json'));
const base = live && read('build/layout/' + w12);
const layout = live && read('build/layout/' + name);
const fronts = live && layout.place.filter((p) => p.frontage);
const bySeed = (seed) => fronts.find((p) => p.p.seed === seed);
const LIB = {};
if (live)
  for (const id of new Set(layout.place.map((p) => p.m)))
    LIB[id] = await import(pathToFileURL(path.join(ATLAS_DIR, 'kit/models', id + '.mjs')).href);

test('Frontages reject a different stage or an obstructed corner', () => {
  assert.throws(() => architecture({ trial: { phase: 'W11' } }), /W12/);
  if (!live) return;
  const blocked = structuredClone(base);
  const bank = bySeed(60);
  for (let i = -9; i <= 9; i++)
    blocked.place.push({ prop: true, m: 'street_kit', at: [bank.at[0] + i, bank.at[1] - 9], p: { piece: 'tree' } });
  assert.throws(() => architecture(blocked), /0450.*no clear entrance/);
});

test('Downtown W13 reproduces all frontages without moving streets, lots or buildings', { skip: !live }, () => {
  assert.deepEqual(architecture(base), layout);
  for (const field of ['frame', 'streets', 'roads', 'mass', 'lots', 'terrain', 'piers'])
    assert.deepEqual(layout[field], base[field]);
  assert.equal(fronts.length, 43);
  assert.equal(layout.place.length, base.place.length);
  for (const [i, p] of layout.place.entries()) {
    const { frontage, name, ...placement } = p;
    const { name: previous, ...unchanged } = base.place[i];
    assert.deepEqual(placement, unchanged);
    if (!frontage) assert.equal(name, previous);
  }
  for (const area of ['far', 'terrain/shade']) {
    assert.equal(read('build/' + area + '/' + name).layout, name);
    assert.ok(fs.statSync(path.join(ATLAS_DIR, 'build', area, name + '.bin')).size > 0);
  }
  assert.equal(fronts.filter((p) => p.m === 'office_tower').length, 15);
});

test(
  'Same clear door in every LOD, 4–6 m bays, two elevations at corners, kit budgets respected',
  { skip: !live },
  () => {
    const palette = read('kit/palette').slots;
    for (const p of fronts) {
      const f = p.frontage,
        width = p.p.w / f.count;
      assert.ok(width >= 4 && width <= 6);
      if (p.m === 'shopfront_walkup') assert.equal(f.use, p.p.tenant);
      let anchor;
      for (const level of [0, 1, 2]) {
        const raw = buildModel(LIB[p.m], { ...p.p, city: 'BEL' }, level, LIB);
        const m = applyFrontage(raw, p);
        assert.deepEqual(m.errors, []);
        assert.ok(m.tris <= BUDGETS[LIB[p.m].meta.group][level], p.p.seed + ' LOD ' + level + ' · ' + m.tris);
        for (const o of m.parts) {
          assert.ok(palette[o.mat], o.mat);
          assert.equal(o.nrm.length, o.tris.length);
          assert.ok(o.tris.every((v) => v.every(Number.isFinite)));
        }
        const a = m.anchors.find((a) => a.name === 'entrance');
        anchor ??= a;
        assert.deepEqual(a, anchor);
        assert.equal(a.pos[0], f.entry);
        if (level === 2) continue;
        const door = m.parts.find((o) => o.name === 'entrance glass');
        assert.equal(door.size[0], a.door[0]);
        assert.ok(Math.abs(door.at[0] - a.pos[0]) < 0.001);
        assert.ok(Math.abs(a.pos[2] - door.at[2] - 0.9) < 0.01);
        const faces = new Set(m.parts.filter((o) => o.name === 'shop glass').map((o) => o.rotY));
        assert.ok(faces.has(0));
        if (f.side) assert.ok(faces.has(f.side * 90));
        if (!level && p.name) assert.equal(m.signs.length, p.landmark ? 3 : f.side ? 2 : 1);
      }
    }
  },
);

test('Distinctive architecture remains without printed signs', { skip: !live }, () => {
  for (const [seed, tenant, detail] of [
    [60, 'bank', 'cash machine'],
    [8527, 'cafe', 'valance'],
    [76689, 'clinic', 'medical cross'],
    [26066, 'office', 'sidelight'],
    [341, 'landmark', 'stepped grille'],
    [61722, 'barbershop', 'barber pole'],
    [86286, 'bar', 'bottle'],
    [56646, 'restaurant', 'counter'],
  ]) {
    const p = bySeed(seed);
    assert.equal(p.frontage.use, tenant);
    const r = applyFrontage(buildModel(LIB[p.m], { ...p.p, city: 'BEL' }), p);
    assert.ok(
      r.parts.some((o) => o.name === detail),
      detail,
    );
  }
});

test('H3 accepts the full approach with a 30 cm radius and stops at the recessed glazing', { skip: !live }, () => {
  const city = createCity({
    layout,
    kit: { LIB, palette: read('kit/palette') },
    toonGrad: null,
    signs: false,
    horizon: null,
    landTrees: false,
    terrainShade: false,
    waterReflect: false,
  });
  city.prepare();
  const streets = streetIndex(layout);
  assert.deepEqual(city.stats.missing, {});
  assert.equal(city.stats.offStreet.place, 0);
  assert.equal(
    city.anchors.filter((a) => a.name === 'entrance' && layout.place[a.placeIdx]?.frontage).length,
    fronts.length,
  );
  for (const p of fronts) {
    const idx = layout.place.indexOf(p);
    const a = city.anchors.find((a) => a.placeIdx === idx && a.name === 'entrance');
    assert.equal(a.sign, p.name);
    const t = (p.rot * Math.PI) / 180,
      c = Math.cos(t),
      s = Math.sin(t);
    const [x, y, z] = a.pos;
    assert.ok(Math.abs(city.surfaceAt(x, z) - y) < 0.015);
    assert.ok(city.blocked(x - 0.94 * s, z - 0.94 * c));
    for (let i = 0; i <= p.frontage.recess + 2.25; i += 0.125)
      for (const u of [-0.4, 0, 0.4]) {
        const X = x + i * s + u * c,
          Z = z + i * c - u * s;
        assert.ok(!city.blocked(X, Z, 0.3) && !streets.inRoad(X, Z), p.lot + ' / ' + p.p.seed + ' · ' + i);
      }
  }
});
