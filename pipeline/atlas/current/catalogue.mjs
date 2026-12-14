import fs from 'node:fs';
import path from 'node:path';
import { ATLAS_DIR, BUILD_DIR } from '../lib.mjs';

import { areaOf } from '../../../channel/h3/engine/atlas-area.js';
export { areaOf };
export const validName = (name) => typeof name === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(name);
export function current(root = BUILD_DIR) {
  const pointer = path.join(root, 'current.json');
  if (!fs.existsSync(pointer)) throw Error('No unified Atlas release. Run node pipeline/atlas/downtown-build.mjs');
  const doc = JSON.parse(fs.readFileSync(pointer, 'utf8'));
  if (doc.schema !== 1 || !/^[a-f0-9]{64}$/.test(doc.id) || !doc.layouts?.length) throw Error('Invalid Atlas release');
  const dir = path.join(root, 'releases', doc.id);
  const byArea = new Map();
  for (const row of doc.layouts) {
    if (!validName(row.name) || row.base !== areaOf(row.name) || byArea.has(row.base.toLowerCase()))
      throw Error('Invalid Atlas area ' + row.name);
    byArea.set(row.base.toLowerCase(), row);
  }
  const resolve = (name) => (validName(name) ? byArea.get(areaOf(name).toLowerCase()) : undefined);
  return { ...doc, dir, resolve };
}

// New, unversioned episode cuts may be generated on demand between releases.
// A managed area never falls back to a loose file, even if its snapshot is damaged.
export function layoutFile(name, release = current()) {
  if (!validName(name)) throw Error('Invalid layout name');
  const row = release.resolve(name);
  if (row) return path.join(release.dir, 'layout', row.name + '.json');
  if (areaOf(name) !== name) throw Error('Unknown Atlas area ' + name);
  return path.join(BUILD_DIR, 'layout', name + '.json');
}

export function assetFile(url, release) {
  const match = /^\/channel\/atlas\/build\/(layout|far|terrain\/shade)\/([\w-]+)\.(json|bin)$/.exec(url);
  if (!match) return null;
  const row = release.resolve(match[2]);
  return row ? path.join(release.dir, match[1], row.name + '.' + match[3]) : null;
}

let geography;
export function currentAtlas(release = current()) {
  if (geography?.id !== release.id) {
    const data = JSON.parse(fs.readFileSync(path.join(release.dir, 'atlas.json'), 'utf8'));
    geography = { id: release.id, data };
  }
  return geography.data;
}

export function modelIds(kitDir = path.join(ATLAS_DIR, 'kit')) {
  return fs
    .readdirSync(path.join(kitDir, 'models'))
    .filter((f) => f.endsWith('.mjs'))
    .map((f) => f.slice(0, -4))
    .sort();
}

// Seed generation and isolated scratch builds remain available. Once an area
// is managed, public CLIs cannot overwrite its inputs one wave at a time.
export function checkLayoutOutput(name, root = BUILD_DIR) {
  if (!validName(name)) throw Error('Invalid layout name');
  if (!fs.existsSync(path.join(root, 'current.json'))) return;
  if (current(root).resolve(name))
    throw Error(
      'Managed Atlas area ' + name + '. Update the source generator and run node pipeline/atlas/downtown-build.mjs',
    );
}
