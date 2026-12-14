import { surveySummary, wave } from '../w37/audit.mjs';
import { settlements } from '../w32/settlements.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { ATLAS_DIR, BUILD_DIR } from '../lib.mjs';
import { route } from '../atlas-route.mjs';
import { read } from '../draft/publish.mjs';
import { shadeStamp } from '../../../channel/h3/engine/terrain-shade.js';
import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
const hash = (data) => createHash('sha256').update(data).digest('hex');
const size = (dir, name) => fs.statSync(path.join(BUILD_DIR, dir, name + '.bin')).size;
const frozen = (id) => fs.readFileSync(path.join(ATLAS_DIR, 'versions/v2', id + '.json'));
function checkLayout({ name, layout: l, base }, locked) {
  assert.equal(l.streets.key, streetsKey(l), name + ' street bake');
  assert.equal(l.atlas_version, 2);
  assert.equal(new Set(l.lots.map((o) => o.id)).size, l.lots.length);
  if (base) {
    const original = read('layout', base);
    assert.deepEqual(l.frame, original.frame);
    for (const k of ['lots', 'place', 'mass']) {
      const keep = (o) => locked.has(k === 'lots' ? o.id : o.lot);
      assert.deepEqual(l[k].filter(keep), original[k].filter(keep), name + ' protected ' + k);
    }
  }
  const far = read('far', name),
    shade = read('terrain/shade', name);
  for (const meta of [far, shade]) {
    assert.equal(meta.layout, name);
    assert.deepEqual(meta.origin_km, l.frame.origin_km);
    assert.deepEqual(meta.size_m, l.size_m);
  }
  for (const [k, v] of Object.entries(shadeStamp(l))) assert.deepEqual(shade[k], v, name + ' terrain ' + k);
  assert.equal(size('far', name), 2 * (far.n16 + far.r16));
  assert.equal(size('terrain/shade', name), Math.max(...Object.values(shade.parts).map(([o, n]) => o + n)));
  const digest = hash(JSON.stringify(l));
  assert.equal(digest, hash(fs.readFileSync(path.join(BUILD_DIR, 'layout', name + '.json'))));
  return {
    name,
    base,
    sha256: digest,
    city: l.city,
    box: l.frame.box_km,
    seed: l.seed,
    lots: l.lots.length,
    buildings: l.place.filter((p) => !p.prop).length,
    frontages: l.trial.frontages,
    roads: l.roads.length,
    streetTypes: l.draft.streetTypes,
    survey: surveySummary(l),
  };
}
export function review(world, entries, source, locked) {
  const data = frozen('atlas'),
    v2 = JSON.parse(data);
  assert.deepEqual(world.venue_sites, v2.venue_sites);
  assert.deepEqual(world.landmarks, v2.landmarks);
  const features = new Set(world.features.map((f) => f.id));
  const pinned = JSON.parse(frozen('lots')).lots.filter((p) => locked.has(p.id));
  const pinnedIds = new Set(pinned.map((p) => p.id));
  for (const id of locked) assert.ok(pinnedIds.has(id) || features.has(id), 'Missing protected id ' + id);
  for (const p of pinned) assert.deepEqual(source.get(p.id), p, p.id);
  const stops = ['BEL-police', 'BEL-park', 'BEL-busdepot', 'BEL-ferry'];
  const trips = stops.slice(1).map((to, i) => {
    const r = route(stops[i], to, { atlas: world });
    assert.ok(!r.note && !r.error);
    assert.ok(Math.abs(r.km - [6.84, 11.77, 16.14][i]) < 0.02);
    return { from: stops[i], to, km: r.km };
  });
  const layouts = entries.map((e) => checkLayout(e, locked));
  assert.equal(new Set(layouts.map((l) => l.city)).size, 6);
  assert.equal(new Set(layouts.map((l) => l.name)).size, entries.length);
  return {
    status: 'draft',
    target: 3,
    sourceVersion: 2,
    sourceSHA256: hash(data),
    wave,
    venues: Object.keys(world.venue_sites).length,
    protectedIds: [...locked].sort(),
    trips,
    layouts,
  };
}
export function writeReview(world, report) {
  const dir = path.join(BUILD_DIR, 'draft');
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, data] of [
    ['atlas-v3.draft', { ...world, settlements: settlements(world), status: 'draft', targetVersion: 3 }],
    ['review', report],
  ]) {
    const file = path.join(dir, name + '.json'),
      tmp = file + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
  }
}
