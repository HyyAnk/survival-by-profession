// Run in the W11 checkout. Read the baseline from a separate, explicit W5 build.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { BUILD_DIR, ROOT, ATLAS_DIR } from '../lib.mjs';
import { baseline, pilot, validateSource } from './pilot.mjs';

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const start = Date.now();
const variants = process.argv.includes('--b2') ? ['B2'] : ['B', 'C'];
const total = 1 + variants.length;
function log(level, step, message) {
  const color = { STEP: '1;34', INFO: '36', OK: '32', ERROR: '1;31' }[level];
  const paint = process.stdout.isTTY ? '\x1b[' + color + 'm' : '';
  console.log(
    new Date().toISOString() +
      ' ' +
      paint +
      '[' +
      level +
      '] [STEP:' +
      step +
      '] ' +
      message +
      (paint ? '\x1b[0m' : ''),
  );
}

function inputFiles(root) {
  return [
    'layout/' + baseline + '.json',
    ...['far', 'terrain/shade'].flatMap((dir) => ['json', 'bin'].map((ext) => dir + '/' + baseline + '.' + ext)),
  ].map((rel) => [rel, path.join(root, rel)]);
}

function build() {
  const source = process.argv[2];
  if (!source) throw Error('Pass the source checkout containing the V2 W5 build');
  const atlasRoot = path.resolve(source, 'channel/atlas');
  if (fs.realpathSync(atlasRoot) === fs.realpathSync(ATLAS_DIR)) throw Error('Use an isolated worktree');
  const inputs = inputFiles(path.join(atlasRoot, 'build'));
  const local = (rel) => path.join(ATLAS_DIR, rel);
  const frozen = ['atlas.json', 'usage.json', 'versions/v2/lots.json', 'versions/v2/streets/BEL.json'];
  for (const rel of frozen)
    if (digest(local(rel)) !== digest(path.join(atlasRoot, rel))) throw Error('Checkout differs from source: ' + rel);
  const base = read(inputs[0][1]);
  const protection = validateSource(
    base,
    read(local('atlas.json')),
    read(local('versions/v2/lots.json')).lots,
    read(local('usage.json')),
  );
  const far = read(inputs[1][1]);
  if (
    far.layout !== baseline ||
    far.origin_km.join() !== base.frame.origin_km.join() ||
    far.size_m.join() !== base.size_m.join()
  )
    throw Error('Mismatched far city');
  const manifest = {
    revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    seed: base.seed,
    frame: base.frame,
    protection,
    files: {},
    trials: {},
  };
  for (const rel of frozen) manifest.files[rel] = digest(local(rel));
  for (const [rel, file] of inputs) {
    manifest.files['build/' + rel] = digest(file);
    const dest = path.join(BUILD_DIR, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (fs.existsSync(dest) && digest(dest) !== digest(file)) throw Error('Baseline changed: ' + rel);
    if (!fs.existsSync(dest)) fs.copyFileSync(file, dest);
  }
  log('STEP', '1/' + total, 'A · ' + protection.venues + ' venues, ' + protection.featured.length + ' featured sites');
  for (const [index, variant] of variants.entries()) {
    const layout = pilot(base, variant),
      name = 'BEL_W11_' + variant;
    const file = path.join(BUILD_DIR, 'layout', name + '.json');
    // The pilot stays inside the near layout. The frame, terrain and all distant roads are identical.
    for (const [rel, src] of inputs.slice(1)) {
      const dest = path.join(BUILD_DIR, rel.replace(baseline, name));
      if (rel === 'far/' + baseline + '.json') fs.writeFileSync(dest, JSON.stringify({ ...far, layout: name }));
      else fs.copyFileSync(src, dest);
    }
    fs.writeFileSync(file, JSON.stringify(layout));
    manifest.trials[variant] = { ...layout.trial, sha256: digest(file), key: layout.streets.key };
    log('STEP', index + 2 + '/' + total, name + ' · ' + layout.trial.lots.length + ' lots · ' + layout.streets.key);
  }
  for (const [rel, hash] of Object.entries(manifest.files))
    if (digest(path.join(atlasRoot, rel)) !== hash) throw Error('Source changed during build: ' + rel);
  const out = path.join(BUILD_DIR, 'trial', 'w11');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(
    path.join(out, variants.includes('B2') ? 'manifest-b2.json' : 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  );
}

log('INFO', 'start', 'Bellhaven W11 · local A/' + variants.join('/') + ' · 1 worker · V2 read-only');
try {
  build();
  log('OK', 'finish', total + '/' + total + ' · failed 0 · skipped 0 · retries 0 · ' + (Date.now() - start) + ' ms');
} catch (e) {
  log('ERROR', 'build', e.message + ' · check W5 inputs and corner geometry · ' + (Date.now() - start) + ' ms');
  process.exitCode = 1;
}
