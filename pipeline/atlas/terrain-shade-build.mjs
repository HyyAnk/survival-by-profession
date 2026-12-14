#!/usr/bin/env node
// Terrain shade bake (W6, 2026-12-10; channel/h3/engine/terrain-shade.js, docs/world-ground.md "Terrain shade"):
// per city layout, the land's skyline in 16 directions (near 30 m + far 300 m grids) and the far land's fine normals
// (100 m), so a city loads its mountain shadows / hollows / rock in a moment instead of ~5-15 s of terrain sampling.
//
//   node pipeline/atlas/terrain-shade-build.mjs ALD_river_w5 [BEL_downtown ...]   → channel/atlas/build/terrain/shade/<layout>.{json,bin}
//   node pipeline/atlas/terrain-shade-build.mjs --all                              every layout in channel/atlas/build/layout/
//   node pipeline/atlas/terrain-shade-build.mjs --all --stale                      only those whose file is missing / out of date
//
// The file also carries the layout's crop of the land's erosion (pipeline/atlas/terrain-erode.mjs): the engine shapes the
// land with it before drawing. A file is stamped with the terrain (version, seed, layers hash), the erosion id and the layout frame; city-ground.js ignores a file that
// does not match (it then bakes the horizon at load, without the fine normals). Re-run after a layout or terrain change.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { createTerrain, erosionCrop } = await import(pathToFileURL(path.join(ROOT, 'channel/atlas/ground/terrain.mjs')));
const { loadErosion } = await import(pathToFileURL(path.join(ROOT, 'pipeline/atlas/lib.mjs')));
const NOERO = process.argv.includes('--no-erosion');   // look comparisons: <layout>.noero.* baked on the plain relief
// the erosion is a build product (gitignored, deterministic): bake it once (~45 s) on a machine that has none yet
if (!NOERO && !fs.existsSync(path.join(ROOT, 'channel/atlas/build/terrain/erosion.json'))) {
  console.log('no erosion bake yet — running pipeline/atlas/terrain-erode.mjs (~45 s)');
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'pipeline/atlas/terrain-erode.mjs')], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('terrain-erode.mjs failed'); process.exit(1); }
}
const EROSION = NOERO ? null : await loadErosion();
const { bakeShade, packShade, shadeBoxes, shadeStamp } = await import(pathToFileURL(path.join(ROOT, 'channel/h3/engine/terrain-shade.js')));
const { bakeLandTrees, LAND_TREES_V } = await import(pathToFileURL(path.join(ROOT, 'channel/h3/engine/land-trees.js')));
const { bakeLandRocks, LAND_ROCKS_V } = await import(pathToFileURL(path.join(ROOT, 'channel/h3/engine/land-rocks.js')));

import {stands} from './countryside/stands.mjs';
import {filterLand} from './countryside/clearance.mjs';
const target = process.env.SBP_SHADE_STAGE || path.join(ROOT, 'channel/atlas/build');
const LAYOUTS = path.join(target, 'layout'), OUT = path.join(target, 'terrain/shade');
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
  const stamp = { ...shadeStamp(L), erosion_id: EROSION?.id ?? null, trees_v: LAND_TREES_V, rocks_v: LAND_ROCKS_V }, metaFile = path.join(OUT, `${name}${NOERO ? '.noero' : ''}.json`);
  if (stale && fs.existsSync(metaFile) && fs.existsSync(metaFile.replace(/\.json$/, ".bin"))) {
    const m = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    if (Object.keys(stamp).every((k) => JSON.stringify(m[k]) === JSON.stringify(stamp[k]))) { console.log(`${name}: up to date`); continue; }
  }
  const t = L.terrain, O = L.frame?.origin_km || [0, 0];
  const boxes = shadeBoxes(L), fb = boxes.far.box;   // the erosion this layout ever samples: its far box (+ 200 m)
  const ero = erosionCrop(EROSION, [O[0] + fb[0] / 1000 - 0.2, O[1] + fb[1] / 1000 - 0.2, O[0] + fb[2] / 1000 + 0.2, O[1] + fb[3] / 1000 + 0.2]);
  const T = createTerrain(t.layers, { seed: t.seed, W: t.region_km?.[0], H: t.region_km?.[1], urban: t.urban, erosion: ero });
  const height = (x, z) => T.heightAt(O[0] + x / 1000, O[1] + z / 1000);
  const options = { T, O, seed: t.seed, size: L.size_m, keepOut: L.countryside ? [0, 0] : L.size_m.map(v => v / 2 + 400) };
  const trees = bakeLandTrees(options), rocks = bakeLandRocks(options);
  const B = { ...bakeShade({ height, ...boxes }), erosion: ero,
    trees: L.countryside ? stands(L,T,filterLand(L,T,trees,4)) : trees,
    rocks: L.countryside ? filterLand(L,T,rocks,7) : rocks };
  const { meta, bytes } = packShade(B, { ...stamp, layout: name, baked: new Date().toISOString() });
  fs.writeFileSync(path.join(OUT, `${name}${NOERO ? '.noero' : ''}.bin`), bytes);
  fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
  let top = 0; for (const p of B.far.planes) for (const v of p) top = Math.max(top, v);
  console.log(`${name}: ${(bytes.length / 1048576).toFixed(2)} MB in ${(B.ms / 1000).toFixed(1)} s — near ${B.near.nx}×${B.near.nz}, far ${B.far.nx}×${B.far.nz}, normals ${B.detail.nx}×${B.detail.nz}; highest far skyline ${((meta.enc[0] + top / 255 * meta.enc[1]) * 180 / Math.PI).toFixed(1)}°; erosion ${ero ? `${ero.nx}×${ero.ny}` : 'none here'}; land trees ${B.trees.n}, rocks ${B.rocks.n} (${B.rocks.ms} ms)`);
}
