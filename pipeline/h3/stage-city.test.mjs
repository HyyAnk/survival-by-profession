import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { BUILD_DIR } from '../atlas/lib.mjs';
import { current, layoutFile } from '../atlas/current/catalogue.mjs';
import { stageAtlas, stageEngine } from './build.mjs';
import { cityRoads } from './compile/road-route.mjs';

const skip = !fs.existsSync(path.join(BUILD_DIR, 'current.json'));
test('Film stages keep aliases and use identical released layouts, roads, distant city and shade', { skip }, (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'h3-film-release-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const release = current(),
    assets = path.join(dir, 'assets');
  const aliases = ['BEL_downtown_w5', 'BEL_oldharbor_w21', 'BEL_grand', 'ALD_corrin_tunnel'];
  const stages = aliases.map((layout) => {
    const stage = path.join(dir, layout);
    fs.mkdirSync(stage);
    fs.writeFileSync(path.join(stage, 'world.json'), JSON.stringify({ city: { layout } }));
    return stage;
  });
  stageEngine(assets);
  stageAtlas(stages, assets, dir);
  for (const module of [
    'city-flight',
    'city-stream',
    'waterfront/conditions',
    'maritime/harbor',
    'junctions/render',
    'city-disaster-history',
    'city-disaster-lod',
    'city-disaster-sky',
    'city-smoke',
    'city-population',
    'city-walkers',
    'city-reclamation',
    'city-patina',
    'city-wild-plants',
    'city-shelters',
    'city-street-damage',
    'city-surface-damage',
  ])
    assert.ok(fs.existsSync(path.join(assets, 'h3', module + '.js')), module);
  for (const alias of aliases) {
    const file = path.join(assets, 'city', alias),
      source = release.resolve(alias);
    assert.ok(fs.readFileSync(file + '.json').equals(fs.readFileSync(layoutFile(alias, release))));
    assert.deepEqual(cityRoads({ city: { layout: alias } }), cityRoads({ city: { layout: source.name } }));
    for (const [key, sub] of [
      ['far', 'far'],
      ['shade', 'terrain/shade'],
    ]) {
      const meta = JSON.parse(fs.readFileSync(file + '.' + key + '.json'));
      assert.equal(meta.layout, alias);
      assert.deepEqual(meta.origin_km, source.originKm);
      assert.ok(
        fs
          .readFileSync(file + '.' + key + '.bin')
          .equals(fs.readFileSync(path.join(release.dir, sub, source.name + '.bin'))),
      );
    }
  }
});
