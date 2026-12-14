// All regional generators feed one verified release.
import { publishCurrent } from './current/publish.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { BUILD_DIR, ATLAS_DIR, ROOT } from './lib.mjs';
import { baseline, pilot, validateSource } from './w11/pilot.mjs';
import { develop } from './w12/pilot.mjs';
import { architecture } from './w13/frontages.mjs';
import { furnish } from './w14/streetscape.mjs';
import { finishStreets } from './w15/finish.mjs';
import { expand, downtown as w16, harbor, harborBase } from './w16/bellhaven.mjs';
import { network } from './w16/network.mjs';
import * as w17 from './w17/release.mjs';
import * as w18 from './w18/release.mjs';
import { buildWaterfront } from './waterfront/build.mjs';
import { buildSeaport } from './maritime/seaport.mjs';
import { buildDraft } from './draft/build.mjs';

const started = Date.now();
function log(level, step, message) {
  const ansi = process.stdout.isTTY;
  const code = { INFO: '36', STEP: '1;34', OK: '32', ERROR: '1;31' }[level];
  console.log(
    new Date().toISOString() +
      ' ' +
      (ansi ? '\x1b[' + code + 'm' : '') +
      '[' +
      level +
      '] [STEP:' +
      step +
      '] ' +
      message +
      (ansi ? '\x1b[0m' : ''),
  );
}
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const build = (...parts) => path.join(BUILD_DIR, ...parts);
const atlas = (rel) => path.join(ATLAS_DIR, rel);
const layoutFile = (id) => build('layout', id + '.json');

// Keep the last good version readable during a bake. Publish its layout last,
// since this is the file the live viewer polls for a change.
function prepare(stage, { layout, name, shadeBase }) {
  const files = [
    'far/' + name + '.bin',
    'far/' + name + '.json',
    'terrain/shade/' + name + '.bin',
    'terrain/shade/' + name + '.json',
    'layout/' + name + '.json',
  ];
  for (const dir of ['layout', 'terrain/shade']) fs.mkdirSync(path.join(stage, dir), { recursive: true });
  const staged = (rel) => path.join(stage, rel);
  fs.writeFileSync(staged('layout/' + name + '.json'), JSON.stringify(layout));
  const shade = 'terrain/shade/' + shadeBase;
  fs.copyFileSync(build(shade + '.bin'), staged('terrain/shade/' + name + '.bin'));
  const meta = read(build(shade + '.json'));
  if (
    meta.layout !== shadeBase ||
    meta.size_m.join() !== layout.size_m.join() ||
    meta.origin_km.join() !== layout.frame.origin_km.join()
  )
    throw Error('Mismatched terrain shade for ' + shadeBase);
  fs.writeFileSync(staged('terrain/shade/' + name + '.json'), JSON.stringify({ ...meta, layout: name }));
  execFileSync(process.execPath, ['pipeline/atlas/far-city-build.mjs', name, '--stage-dir', stage], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const changed = files.filter((rel) => !fs.existsSync(build(rel)) || hash(staged(rel)) !== hash(build(rel)));
  if (changed.length && !changed.includes(files.at(-1))) changed.push(files.at(-1));
  return changed;
}

function publish(outputs, verify) {
  const stage = fs.mkdtempSync(build('.downtown-'));
  try {
    const changed = outputs.flatMap((output) => prepare(stage, output));
    verify();
    if (!changed.length) return 'Already current';
    changed.sort((a, b) => Number(a.startsWith('layout/')) - Number(b.startsWith('layout/')));
    for (const rel of changed) {
      fs.mkdirSync(path.dirname(build(rel)), { recursive: true });
      fs.renameSync(path.join(stage, rel), build(rel));
    }
    return 'Published ' + changed.length + ' files';
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function regionalOutputs(region, world, protectedIds) {
  const plans = new Map();
  return region.baselines.map((shadeBase) => {
    const area = shadeBase.slice(0, -3),
      city = area.slice(0, 3);
    if (!plans.has(city)) plans.set(city, region.network(city, world, read(build('streets', city + '.json'))));
    const layout = region.developArea(read(layoutFile(shadeBase)), area, plans.get(city), protectedIds);
    return { layout, name: area + '_' + layout.trial.phase.toLowerCase(), shadeBase };
  });
}

function buildSources() {
  const regions = [w17, w18];
  const name = w16;
  const extra = regions.flatMap((r) => r.baselines);
  for (const id of extra) {
    if (!fs.existsSync(layoutFile(id))) throw Error('Missing W5 input ' + id);
  }
  // Reuse the terrain baker's stamp check. A crop may have moved without
  // changing its layout name. Missing binaries always need an unconditional bake.
  if (extra.length) {
    log('STEP', 'terrain', 'Checking ' + extra.length + ' regional terrain caches');
    const missing = extra.filter((id) => !fs.existsSync(build('terrain/shade', id + '.bin')));
    const bake = (args) =>
      execFileSync(process.execPath, ['pipeline/atlas/terrain-shade-build.mjs', ...args], {
        cwd: ROOT,
        encoding: 'utf8',
      });
    if (missing.length) bake(missing);
    bake(['--stale', ...extra]);
  }
  const inputs = [
    'atlas.json',
    'usage.json',
    ...extra.flatMap((id) => [
      'build/layout/' + id + '.json',
      'build/terrain/shade/' + id + '.json',
      'build/terrain/shade/' + id + '.bin',
    ]),
    'build/layout/' + baseline + '.json',
    'build/terrain/shade/' + baseline + '.bin',
    'build/terrain/shade/' + baseline + '.json',
  ];
  inputs.push(
    'build/layout/' + harborBase + '.json',
    'build/terrain/shade/' + harborBase + '.bin',
    'build/terrain/shade/' + harborBase + '.json',
  );
  const pinned = [
    'lots.json',
    ...fs
      .readdirSync(atlas('versions/v2/streets'))
      .filter((s) => /^[A-Z]{3}\.json$/.test(s))
      .map((s) => 'streets/' + s),
  ];
  const digests = new Map(inputs.map((rel) => [rel, hash(atlas(rel))]));
  for (const rel of pinned) digests.set('build/' + rel, hash(atlas('versions/v2/' + rel)));
  const verify = () => {
    for (const [rel, digest] of digests) if (hash(atlas(rel)) !== digest) throw Error('Changed downtown input ' + rel);
  };
  verify();
  const base = read(layoutFile(baseline));
  const usage = read(atlas('usage.json'));
  const world = read(atlas('atlas.json'));
  const protection = validateSource(base, world, read(build('lots.json')).lots, usage);
  log('STEP', '1/3', 'Verified ' + digests.size + ' inputs · ' + protection.venues + ' venue mappings');
  const city = read(build('streets/BEL.json'));
  const source = new Map(city.lots.map((l) => [l.id, l]));
  const blocks = develop(pilot(base, 'B2'), source, usage);
  const layout = finishStreets(furnish(architecture(blocks)));
  let outputs = [{ layout, name, shadeBase: baseline }];
  {
    const plan = network(world, city);
    const protectedIds = new Set([...protection.featured, ...Object.values(world.venue_sites).flat()]);
    outputs = [...outputs, { layout: read(layoutFile(harborBase)), name: harbor, shadeBase: harborBase }].map((o) => ({
      ...o,
      layout: expand(o.layout, plan, protectedIds),
    }));
    log(
      'INFO',
      'BEL',
      plan.corridors.length +
        ' corridors · ' +
        plan.districts.length +
        ' districts · ' +
        plan.routes.length +
        ' routes',
    );
    for (const region of regions) outputs.push(...regionalOutputs(region, world, protectedIds));
    for (const o of outputs)
      log('INFO', o.name, o.layout.trial.frontages + ' frontages · ' + o.layout.trial.streetProps + ' street props');
  }
  const cities = new Map(outputs.map((o) => [o.layout.city, o.layout.network]));
  for (const [city, net] of cities)
    if (city !== 'BEL')
      log('INFO', city, net.streets.filter((r) => r.id).length + ' corridors · ' + net.routes.length + ' routes');
  log(
    'STEP',
    '2/3',
    outputs.length +
      ' layouts · ' +
      cities.size +
      ' cities · ' +
      outputs.reduce((n, o) => n + o.layout.place.length, 0) +
      ' placements',
  );
  log('STEP', '3/3', publish(outputs, verify) + ' · ' + outputs.map((o) => o.name).join(' + '));
}
async function synchronize() {
  const lock = build('.publish.lock');
  log('INFO', 'start', 'Atlas · complete release · local · 1 worker');
  try {
    fs.writeFileSync(lock, String(process.pid), { flag: 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST')
      throw Error('Atlas build already locked by PID ' + fs.readFileSync(lock, 'utf8') + ' at ' + lock);
    throw error;
  }
  try {
    buildSources();
    buildDraft();
    buildSeaport();
    await buildWaterfront();
    if (process.exitCode) throw Error('Waterfront build failed');
    log('STEP', 'release', 'Verifying all areas, terrain and distant city');
    const doc = publishCurrent();
    log(
      'OK',
      'release',
      doc.id.slice(0, 12) +
        ' · ' +
        doc.layouts.length +
        ' areas · 0 failed · 0 skipped · 0 retries · ' +
        (Date.now() - started) +
        ' ms',
    );
  } finally {
    fs.unlinkSync(lock);
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await synchronize();
  } catch (error) {
    log('ERROR', 'release', error.message + ' · 1 failed · no promotion · ' + (Date.now() - started) + ' ms');
    process.exitCode = 1;
  }
}
