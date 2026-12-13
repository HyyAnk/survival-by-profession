// Publish both Bellhaven layouts into the standard viewer from their approved W5 sources.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { BUILD_DIR, ATLAS_DIR, ROOT } from './lib.mjs';
import { baseline, pilot, validateSource } from './w11/pilot.mjs';
import { develop, name as w12 } from './w12/pilot.mjs';
import { architecture, name as w13 } from './w13/frontages.mjs';
import { furnish, name as w14 } from './w14/streetscape.mjs';
import { finishStreets, name as w15 } from './w15/finish.mjs';
import { expand, downtown as w16, harbor, harborBase } from './w16/bellhaven.mjs';
import { network } from './w16/network.mjs';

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
  if (meta.layout !== shadeBase || meta.size_m.join() !== layout.size_m.join()) throw Error('Mismatched terrain shade');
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

function run(name) {
  const inputs = [
    'atlas.json',
    'usage.json',
    'build/layout/' + baseline + '.json',
    'build/terrain/shade/' + baseline + '.bin',
    'build/terrain/shade/' + baseline + '.json',
  ];
  if (name === w16)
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
  const fronts = name === w12 ? blocks : architecture(blocks);
  const streets = name === w14 || name === w15 || name === w16 ? furnish(fronts) : fronts;
  const layout = name === w15 || name === w16 ? finishStreets(streets) : streets;
  let outputs = [{ layout, name, shadeBase: baseline }];
  if (name === w16) {
    const plan = network(world, city);
    const protectedIds = new Set([...protection.featured, ...Object.values(world.venue_sites).flat()]);
    outputs = [...outputs, { layout: read(layoutFile(harborBase)), name: harbor, shadeBase: harborBase }].map((o) => ({
      ...o,
      layout: expand(o.layout, plan, protectedIds),
    }));
    log(
      'INFO',
      'network',
      plan.corridors.length +
        ' corridors · ' +
        plan.districts.length +
        ' districts · ' +
        plan.routes.length +
        ' routes',
    );
    for (const o of outputs)
      log('INFO', o.name, o.layout.trial.frontages + ' frontages · ' + o.layout.trial.streetProps + ' street props');
  }
  log('STEP', '2/3', layout.trial.buildings + ' placements · ' + layout.trial.landmark.height + ' m Bellhaven Tower');
  log('STEP', '3/3', publish(outputs, verify) + ' · ' + outputs.map((o) => o.name).join(' + '));
}
export function buildDowntown(name = w16) {
  if (![w12, w13, w14, w15, w16].includes(name)) throw Error('Unsupported downtown release ' + name);
  log('INFO', 'start', baseline + ' → B2 → ' + name + ' · 1 worker');
  try {
    run(name);
    log('OK', 'finish', '3/3 · failed 0 · skipped 0 · retries 0 · ' + (Date.now() - started) + ' ms');
  } catch (error) {
    log(
      'ERROR',
      'build',
      error.message + ' · check the approved W5 baseline and site constraints · ' + (Date.now() - started) + ' ms',
    );
    process.exitCode = 1;
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) buildDowntown();
