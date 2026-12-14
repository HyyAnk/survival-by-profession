import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, BUILD_DIR } from '../atlas/lib.mjs';
import { layoutFile } from '../atlas/current/catalogue.mjs';

// Keep the episode's filename contract while sourcing all three assets from the same release.
export function stageCity(city, destination, release) {
  const alias = city.layout;
  const file = layoutFile(alias, release);
  const row = release.resolve(alias);
  const src = row?.name ?? alias;
  const root = row ? release.dir : BUILD_DIR;
  const layout = JSON.parse(fs.readFileSync(file, 'utf8'));
  const assets = [];
  for (const [key, folder, tool, enabled] of [
    ['shade', 'terrain/shade', 'terrain-shade-build', city.terrainShade],
    ['far', 'far', 'far-city-build', city.far],
  ]) {
    if (!layout.terrain || enabled === false) continue;
    if (!row)
      execFileSync(process.execPath, [path.join(ROOT, 'pipeline/atlas', tool + '.mjs'), alias, '--stale'], {
        cwd: ROOT,
      });
    const from = path.join(root, folder, src);
    const meta = JSON.parse(fs.readFileSync(from + '.json', 'utf8'));
    if (meta.layout !== src || JSON.stringify(meta.origin_km) !== JSON.stringify(layout.frame.origin_km))
      throw Error('Mismatched ' + key + ' cache for ' + alias);
    assets.push({ key, meta, from });
  }
  fs.mkdirSync(destination, { recursive: true });
  for (const { key, meta, from } of assets) {
    const dest = path.join(destination, alias + '.' + key);
    fs.writeFileSync(dest + '.json', JSON.stringify({ ...meta, layout: alias }));
    fs.copyFileSync(from + '.bin', dest + '.bin');
  }
  fs.copyFileSync(file, path.join(destination, alias + '.json'));
}
