#!/usr/bin/env node
// W6 streets: bake the carriageway / pavement polygons into a city layout (layout.streets), so the H3 loader skips the
// polygon pass (≈ half of the street build). city-layout.mjs bakes every new layout; this re-bakes existing ones.
//   node pipeline/atlas/streets-bake.mjs BEL_downtown [ALD_river …]      (no name = every layout in build/layout/)
// A baked copy carries a key of the roads + the pass's constants (city-streets.js STREETS_V): when they change the loader
// works the polygons out again, so a stale bake is slow, never wrong.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './lib.mjs';

const { bakeStreets } = await import(pathToFileURL(path.join(ROOT, 'channel/h3/engine/city-streets.js')).href);
const dir = path.join(ROOT, 'channel/atlas/build/layout');
const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const list = names.length ? names : fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
for (const name of list) {
  const file = path.join(dir, `${name}.json`);
  if (!fs.existsSync(file)) { console.error(`no layout ${name}`); process.exitCode = 1; continue; }
  const L = JSON.parse(fs.readFileSync(file, 'utf8'));
  const t0 = Date.now(), before = fs.statSync(file).size;
  L.streets = bakeStreets(L);
  fs.writeFileSync(file, JSON.stringify(L));
  const after = fs.statSync(file).size;
  console.log(`${name}: streets key ${L.streets.key} · ${L.streets.C.length} + ${L.streets.P.length} polygons · ${Date.now() - t0} ms · ${(before / 1e6).toFixed(2)} → ${(after / 1e6).toFixed(2)} MB`);
}
