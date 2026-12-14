import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { BUILD_DIR, ROOT } from '../lib.mjs';
import { shadeStamp } from '../../../channel/h3/engine/terrain-shade.js';
import { chartLayout } from '../../../channel/h3/engine/maritime/chart.js';
import { areaOf, validName } from './catalogue.mjs';

const read = (rel) => JSON.parse(fs.readFileSync(path.join(BUILD_DIR, rel + '.json'), 'utf8'));
const hash = (data) => createHash('sha256').update(data).digest('hex');

export function selectAreas(groups) {
  const areas = new Map();
  for (const [group, entries] of Object.entries(groups)) {
    for (const { name, base, sha256 } of entries) {
      assert.ok(validName(name), 'Invalid area ' + name);
      const key = areaOf(name),
        previous = areas.get(key);
      if (previous || (group === 'waterfront' && base)) {
        assert.ok(
          group === 'waterfront' && previous?.group === 'region' && previous.name === base,
          'Unexpected overlap ' + name,
        );
      }
      if (group !== 'port') assert.match(sha256, /^[a-f0-9]{64}$/);
      areas.set(key, { name, base: key, group, sha256, replaces: previous?.name });
    }
  }
  return areas;
}

function sources() {
  const groups = {
    region: read('draft/review').layouts,
    junction: read('draft/junctions').layouts,
    port: [{ name: 'SLT_seaport_w38' }],
    waterfront: read('draft/waterfront').layouts,
  };
  assert.deepEqual(
    Object.values(groups).map((g) => g.length),
    [21, 16, 1, 11],
    'Incomplete regional reports',
  );
  const areas = selectAreas(groups);
  assert.equal(areas.size, 40, 'Incomplete Atlas coverage');
  // Corrin's tunnel is a separate crop, six kilometres south of the regional scene.
  for (const file of fs.readdirSync(path.join(BUILD_DIR, 'layout')).sort()) {
    if (!/^[A-Z]{3}_[\w-]+\.json$/.test(file)) continue;
    const source = file.slice(0, -5);
    if (source !== areaOf(source)) continue;
    const name = source === 'ALD_corrin' ? 'ALD_corrin_tunnel' : source;
    if (areas.has(name)) continue;
    const input = ['IRV_redfield', 'IRV_industrial'].includes(name) ? name + '_w5' : source;
    areas.set(name, { name, base: name, source: input, group: 'cut' });
  }
  return [...areas.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

function verifyCache(dir, source, l) {
  const meta = read(dir + '/' + source);
  assert.equal(meta.layout, source);
  assert.deepEqual(meta.origin_km, l.frame.origin_km);
  assert.deepEqual(meta.size_m, l.size_m);
  if (dir === 'terrain/shade')
    for (const [key, val] of Object.entries(shadeStamp(l))) assert.deepEqual(meta[key], val, source + ' ' + key);
  const length =
    dir === 'far'
      ? 2 * (meta.n16 + meta.r16)
      : Math.max(...Object.values(meta.parts).map(([offset, size]) => offset + size));
  const bytes = fs.readFileSync(path.join(BUILD_DIR, dir, source + '.bin'));
  assert.equal(bytes.length, length, source + ' ' + dir);
  return { meta, bytes };
}

function snapshot(row, write) {
  const { name, base, group, source = name, sha256, replaces } = row;
  const body = fs.readFileSync(path.join(BUILD_DIR, 'layout', source + '.json'));
  const l = JSON.parse(body);
  if (sha256) assert.equal(hash(body), sha256, name + ' layout changed after audit');
  if (replaces) assert.deepEqual(l.frame, read('layout/' + replaces).frame, name + ' origin changed');
  if (group === 'junction') assert.equal(l.junction.site.id, base);
  if (group === 'waterfront') assert.ok(l.waterfront, name + ' waterfront missing');
  if (group === 'port') assert.equal(l.maritime != null, true);
  write('layout/' + name + '.json', body);
  if (l.terrain)
    for (const dir of ['far', 'terrain/shade']) {
      const { meta, bytes } = verifyCache(dir, source, l);
      write(dir + '/' + name + '.json', JSON.stringify({ ...meta, layout: name }));
      write(dir + '/' + name + '.bin', bytes);
    }
  return {
    name,
    base,
    group,
    city: l.city,
    originKm: l.frame.origin_km,
    sizeM: l.size_m,
    maritime: !!chartLayout(l).maritime,
    sha256: hash(body),
  };
}

export function publishCurrent() {
  const rows = sources();
  const names = rows.map((r) => r.source ?? r.name);
  for (const tool of ['terrain-shade-build', 'far-city-build'])
    execFileSync(process.execPath, ['pipeline/atlas/' + tool + '.mjs', '--stale', ...names], {
      cwd: ROOT,
      encoding: 'utf8',
    });
  const releases = path.join(BUILD_DIR, 'releases');
  fs.mkdirSync(releases, { recursive: true });
  const stage = fs.mkdtempSync(path.join(releases, '.staging-'));
  const files = {};
  const write = (rel, data) => {
    const file = path.join(stage, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    files[rel] = hash(data);
  };
  const pointer = path.join(BUILD_DIR, 'current.json');
  const tmp = pointer + '.' + process.pid + '.tmp';
  try {
    const layouts = rows.map((r) => snapshot(r, write));
    assert.equal(layouts.filter((l) => l.maritime).length, 6, 'Incomplete port coverage');
    const atlas = read('draft/atlas-v3.draft');
    assert.equal(atlas.targetVersion, 3);
    write('atlas.json', JSON.stringify({ ...atlas, status: 'current' }));
    write('connections.json', JSON.stringify(read('draft/connections')));
    const id = hash(JSON.stringify({ layouts, files }));
    const dest = path.join(releases, id);
    if (!fs.existsSync(dest)) fs.renameSync(stage, dest);
    else
      for (const [rel, digest] of Object.entries(files))
        assert.equal(hash(fs.readFileSync(path.join(dest, rel))), digest, 'Damaged release ' + rel);
    const doc = { schema: 1, id, layouts, files };
    fs.writeFileSync(tmp, JSON.stringify(doc, null, 2));
    fs.renameSync(tmp, pointer);
    return doc;
  } finally {
    fs.rmSync(tmp, { force: true });
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
