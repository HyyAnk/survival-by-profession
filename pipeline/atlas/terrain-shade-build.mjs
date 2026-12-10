#!/usr/bin/env node
// Terrain shade bake (W6, 2026-12-10; channel/h3/engine/terrain-shade.js, docs/world-ground.md "Terrain shade"):
// per city layout, the land's skyline in 16 directions (near 30 m + far 300 m grids) and the far land's fine normals
// (100 m), so a city loads its mountain shadows / hollows / rock in a moment instead of ~5-15 s of terrain sampling.
//
//   node pipeline/atlas/terrain-shade-build.mjs ALD_river_w5 [BEL_downtown ...]   → channel/atlas/build/terrain/shade/<layout>.{json,bin}
//   node pipeline/atlas/terrain-shade-build.mjs --all                              every layout in channel/atlas/build/layout/
//   node pipeline/atlas/terrain-shade-build.mjs --all --stale                      only those whose file is missing / out of date
//
// A file is stamped with the terrain (version, seed, layers hash) and the layout frame; city-ground.js ignores a file that
// does not match (it then bakes the horizon at load, without the fine normals). Re-run after a layout or terrain change.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { createTerrain } = await import(pathToFileURL(path.join(ROOT, 'channel/atlas/ground/terrain.mjs')));
const { bakeShade, packShade, shadeBoxes, shadeStamp } = await import(pathToFileURL(path.join(ROOT, 'channel/h3/engine/terrain-shade.js')));

const LAYOUTS = path.join(ROOT, 'channel/atlas/build/layout'), OUT = path.join(ROOT, 'channel/atlas/build/terrain/shade');
const args = process.argv.slice(2), all = args.includes('--all'), stale = args.includes('--stale');
let names = args.filter((a) => !a.startsWith('--'));
if (all) names = fs.readdirSync(LAYOUTS).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
if (!names.length) { console.log('usage: terrain-shade-build.mjs <layout ...> | --all [--stale]'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

for (const name of names) {
  const file = path.join(LAYOUTS, `${name}.json`);
  if (!fs.existsSync(file)) { console.log(`${name}: no layout (${path.relative(ROOT, file)})`); process.exitCode = 1; continue; }
  const L = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!L.terrain) { console.log(`${name}: flat layout (no terrain) — nothing to bake`); continue; }
  const stamp = shadeStamp(L), metaFile = path.join(OUT, `${name}.json`);
  if (stale && fs.existsSync(metaFile)) {
    const m = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    if (Object.keys(stamp).every((k) => JSON.stringify(m[k]) === JSON.stringify(stamp[k]))) { console.log(`${name}: up to date`); continue; }
  }
  const t = L.terrain, O = L.frame?.origin_km || [0, 0];
  const T = createTerrain(t.layers, { seed: t.seed, W: t.region_km?.[0], H: t.region_km?.[1], urban: t.urban });
  const height = (x, z) => T.heightAt(O[0] + x / 1000, O[1] + z / 1000);
  const B = bakeShade({ height, ...shadeBoxes(L) });
  const { meta, bytes } = packShade(B, { ...stamp, layout: name, baked: new Date().toISOString() });
  fs.writeFileSync(path.join(OUT, `${name}.bin`), bytes);
  fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
  let top = 0; for (const p of B.far.planes) for (const v of p) top = Math.max(top, v);
  console.log(`${name}: ${(bytes.length / 1048576).toFixed(2)} MB in ${(B.ms / 1000).toFixed(1)} s — near ${B.near.nx}×${B.near.nz}, far ${B.far.nx}×${B.far.nz}, normals ${B.detail.nx}×${B.detail.nz}; highest far skyline ${((meta.enc[0] + top / 255 * meta.enc[1]) * 180 / Math.PI).toFixed(1)}°`);
}
