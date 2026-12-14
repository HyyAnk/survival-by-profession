import { crossroads } from '../w36/crossroads.mjs';
import { regional } from '../w36/regional.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { BUILD_DIR, loadAtlas } from '../lib.mjs';
import { correctNorth } from '../w19/geography.mjs';
import { regions } from '../w23/regions.mjs';
import { westvale } from '../w24/westvale.mjs';
import { publish, read } from '../draft/publish.mjs';
import { protections } from '../draft/build.mjs';
import { review, writeReview } from '../w27/review.mjs';

// A partial publish changes the hashes in the regional catalogue as well.
function refreshCatalogue(world, layouts) {
  const entries = layouts.map(({ name, base }) => ({ name, base, layout: read('layout', name) }));
  const lots = new Map(read('.', 'lots').lots.map((lot) => [lot.id, lot]));
  writeReview(world, review(world, entries, lots, protections(world)));
}
const t = Date.now(),
  ids = process.argv.slice(2);
const log = (level, msg) =>
  console.log(
    new Date().toISOString() +
      ' \x1b[' +
      { INFO: 36, OK: 32, ERROR: '1;31' }[level] +
      'm[' +
      level +
      '] [STEP:countryside]\x1b[0m ' +
      msg,
  );
try {
  log('INFO', 'Local Atlas · 1 worker · ' + (ids.join(' ') || 'all rural scenes'));
  const w = correctNorth(structuredClone(loadAtlas()));
  const entries = [...regions(w), westvale(w), ...crossroads(w)].filter(
    (e) => !ids.length || ids.includes(e.name.replace(/_w\d+$/, '')),
  );
  if (ids.length && ids.length !== entries.length) throw Error('Check scene names');
  const layouts = fs.existsSync(path.join(BUILD_DIR, 'draft', 'review.json')) ? read('draft', 'review').layouts : null;
  for (const e of entries) regional(e.layout, w);
  const changed = publish(entries);
  if (layouts) refreshCatalogue(w, layouts);
  log(
    'OK',
    entries.length +
      ' scenes · ' +
      changed +
      ' updated · ' +
      (entries.length - changed) +
      ' unchanged · 0 failed · ' +
      (Date.now() - t) +
      ' ms',
  );
} catch (err) {
  log('ERROR', err.message + ' · check source layouts and terrain');
  throw err;
}
