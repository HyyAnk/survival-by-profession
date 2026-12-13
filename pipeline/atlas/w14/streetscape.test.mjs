import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ATLAS_DIR } from '../lib.mjs';
import { name as w13 } from '../w13/frontages.mjs';
import { furnish, name } from './streetscape.mjs';
import { walkRoute } from './walk.mjs';
import { streetIndex } from '../blocks/geom.mjs';
import { createCity } from '../../../channel/h3/engine/city.js';
import { PerspectiveCamera } from '../../../channel/h3/vendor/three.module.js';
import { offsetPoint, walkProfile, widthAt } from '../../../channel/h3/engine/street-section.js';
import '../../../channel/h3/engine/clips/index.js';
import { dimsForRig } from '../../../channel/h3/engine/motion-ik.js';
import { compileTrack, evalTrack, worldJoints } from '../../../channel/h3/engine/motion-track.js';

const read = (rel) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, rel + '.json'), 'utf8'));
const live = fs.existsSync(path.join(ATLAS_DIR, 'build/layout', w13 + '.json'));
const base = live && read('build/layout/' + w13);
const layout = live && furnish(base);
const props = live && layout.place.filter((p) => p.walkBoxes);
const integration = (name, fn) => test(name, { skip: !live }, fn);

test('Require W13, both avenues and a real local intersection', () => {
  assert.throws(() => furnish({ trial: {} }), /W13/);
  if (!live) return;
  const bad = structuredClone(base);
  bad.roads.find((r) => r.id === 'BEL-S3060').line = [
    [10, 10],
    [15, 10],
  ];
  assert.throws(() => furnish(bad), /local crossing/);
});

integration('Published W14 preserves the W13 street mesh, every building and placement index', () => {
  assert.deepEqual(read('build/layout/' + name), layout);
  for (const field of ['roads', 'streets', 'mass', 'lots', 'terrain', 'frame'])
    assert.deepEqual(layout[field], base[field]);
  assert.equal(layout.place.length, base.place.length);
  for (const [i, p] of layout.place.entries())
    if (!p.walkBoxes) assert.deepEqual(p, base.place[i]);
    else assert.ok(base.place[i].prop);
  assert.equal(props.filter((p) => p.pickup === 'bus').length, 2);
  assert.equal(props.filter((p) => p.pickup === 'taxi').length, 1);
  for (const area of ['far', 'terrain/shade']) assert.equal(read('build/' + area + '/' + name).layout, name);
});

integration('Street furniture stays in the kerb or shop band, even at its outer edges', () => {
  const { local } = layout.streetscape;
  for (const p of props) {
    const road = layout.roads.find((r) => r.id === p.streetZone);
    const q = road.section ?? local;
    const [ax, az] = q.axis;
    const u = (p.at[1] - q.origin[1]) * ax - (p.at[0] - q.origin[0]) * az;
    const t = (p.rot * Math.PI) / 180 + Math.atan2(az, ax);
    const band = walkProfile(q.walk, u) ?? local;
    const start = (road.section ? widthAt(road, 0).half : local.half) + band.furniture;
    for (const [x0, z0, x1, z1, h] of p.walkBoxes) {
      assert.ok(x1 > x0 && z1 > z0 && h > 0);
      const span = [x0, x1].flatMap((x) => [z0, z1].map((z) => Math.abs(u - x * Math.sin(t) + z * Math.cos(t))));
      assert.ok(
        Math.max(...span) <= start + 0.02 || Math.min(...span) >= start + band.clear - 0.02,
        p.p.piece + ' at ' + p.at,
      );
    }
  }
});

integration('H3 follows both zebras, Linden and the side street with stable entrances and collisions', async (t) => {
  const LIB = {};
  for (const id of new Set(layout.place.map((p) => p.m)))
    LIB[id] = await import(pathToFileURL(path.join(ATLAS_DIR, 'kit/models', id + '.mjs')).href);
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
  assert.deepEqual(city.stats.missing, {});
  assert.equal(city.stats.offStreet.place, 0);
  assert.equal(city.colliders.filter((c) => c.model === 'traffic_signal').length, 8);
  assert.equal(city.colliders.filter((c) => c.model === 'direction_post').length, 2);
  const obstacles = city.colliders.filter((c) => c.id.startsWith('walk:'));
  assert.equal(
    obstacles.length,
    props.reduce((n, p) => n + p.walkBoxes.length, 0),
  );
  for (const c of obstacles) assert.ok(city.blocked(...c.center, 0));
  const doors = () => city.anchors.filter((a) => a.name === 'entrance' && layout.place[a.placeIdx]?.frontage);
  const before = structuredClone(doors());
  assert.equal(before.length, 43);
  const clinic = before.find((a) => a.sign === 'NORTHSIDE MEDICAL');
  const west = walkRoute(layout).spec.segs[3].to;
  for (let k = 0; k <= 1; k += 0.01) {
    const x = west[0] + k * (clinic.pos[0] - west[0]);
    const z = west[1] + k * (clinic.pos[2] - west[1]);
    const hit = city.blocked(x, z, 0.3);
    assert.ok(!hit || hit.h < 1.5, 'clinic sight line blocked by ' + hit?.model);
  }
  const first = before.find((a) => a.sign === 'GREYWATER BANK');
  const camera = new PerspectiveCamera(55, 16 / 9, 0.3, 2000);
  const tile = [...city.tiles.values()].find((t) => t.items.some((p) => p.idx === first.placeIdx));
  for (const [distance, level] of [
    [0, 0],
    [430, 1],
    [950, 2],
    [0, 0],
  ]) {
    camera.position.set(first.pos[0], first.pos[1] + 2, first.pos[2] + distance);
    camera.lookAt(...first.pos);
    camera.updateMatrixWorld();
    city.update(camera);
    assert.equal(tile.shown, level);
    assert.deepEqual(doors(), before);
    assert.equal(city.colliders.filter((c) => c.id.startsWith('walk:')).length, obstacles.length);
  }
  for (const a of before) {
    const p = layout.place[a.placeIdx],
      angle = (p.rot * Math.PI) / 180,
      c = Math.cos(angle),
      s = Math.sin(angle);
    for (let i = 0; i <= p.frontage.recess + 2.25; i += 0.125)
      for (const u of [-0.4, 0, 0.4])
        assert.ok(!city.blocked(a.pos[0] + i * s + u * c, a.pos[2] + i * c - u * s, 0.3), p.lot + ' ' + p.p.seed);
  }
  const { duration, spec } = walkRoute(layout);
  const track = compileTrack(spec, { dims: dimsForRig('d'), duration, surfaceAt: city.surfaceAt });
  const streets = streetIndex(layout);
  let maxRise = 0,
    last,
    crossings = 0,
    onRoad = false;
  for (let i = 0; i < duration * 24; i++) {
    const res = evalTrack(track, i / 24),
      { x, y, z } = res.root;
    assert.ok(!city.blocked(x, z, 0.36), 'obstacle at frame ' + i);
    const road = streets.inRoad(x, z);
    if (road && !onRoad) crossings++;
    onRoad = road;
    if (!road) assert.ok(streets.onWalk(x, z), 'off pavement at frame ' + i);
    if (last) maxRise = Math.max(maxRise, Math.abs(y - last.y));
    last = res.root;
    const j = worldJoints(track, res);
    for (const point of [j.anLP, j.anRP]) assert.ok(!city.blocked(point.x, point.z, 0.12));
  }
  assert.equal(crossings, 2);
  assert.ok(maxRise < 0.032, 'root step ' + maxRise);
  const local = layout.streetscape.local;
  for (const side of [-1, 1])
    for (const dir of [-1, 1]) {
      const point = offsetPoint(local, dir * (6.5 + 7.6), side * (local.half + 0.1));
      assert.ok(city.surfaceAt(...point) - city.heightAt(...point) < 0.04);
    }
  t.diagnostic(Math.ceil(duration * 24) + ' frames, max height delta ' + maxRise.toFixed(4) + ' m');
  const id = obstacles.find((o) => o.model === 'tree').placeIdx;
  city.dropItems([id]);
  assert.ok(!city.colliders.some((c) => c.placeIdx === id));
});
