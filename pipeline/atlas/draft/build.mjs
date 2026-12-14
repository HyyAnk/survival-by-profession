import { release as releaseJunctions } from '../w44/release.mjs';
import { crossroads } from '../w36/crossroads.mjs';
import { regional as addRegion } from '../w36/regional.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ATLAS_DIR, loadAtlas } from '../lib.mjs';
import { baselines as west } from '../w17/release.mjs';
import { baselines as east } from '../w18/release.mjs';
import { correctNorth } from '../w19/geography.mjs';
import { reconcile } from '../w19/services.mjs';
import { read, publish } from './publish.mjs';

import { shapeSkyline } from '../w20/skyline.mjs';
import { localStreets } from '../w21/streets.mjs';
import { housingAreas } from '../w22/housing.mjs';
import { regions } from '../w23/regions.mjs';
import { westvale } from '../w24/westvale.mjs';
import { publishConnections } from '../w25/connections.mjs';
import { corridor } from '../w26/corridor.mjs';
import { review, writeReview } from '../w27/review.mjs';
import { wave } from '../w37/audit.mjs';
export { wave };
const regional = (names, w) => names.map((n) => n.replace(/_w5$/, '_w' + w));
export const bases = ['BEL_downtown_w16', 'BEL_oldharbor_w16', ...regional(west, 17), ...regional(east, 18)];
export const areaOf = (name) => name.replace(/_w\d+$/, '');
export const latest = (name) => areaOf(name) + '_w21';
export function protections(world) {
  const usage = JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, 'usage.json'), 'utf8'));
  return new Set([
    ...Object.values(world.venue_sites).flat(),
    ...Object.values(usage.episodes).flatMap((e) => Object.keys(e.lots).filter((id) => e.lots[id] === 'featured')),
  ]);
}
export function buildDraft() {
  const t = Date.now();
  const log = (level, msg) =>
    console.log(
      new Date().toISOString() +
        ' \x1b[' +
        { INFO: 36, OK: 32, ERROR: '1;31' }[level] +
        'm[' +
        level +
        '] [STEP:W' +
        wave +
        ']\x1b[0m ' +
        msg,
    );
  log('INFO', 'Building local draft from ' + bases.length + ' pinned layouts · 1 worker');
  try {
    const world = correctNorth(structuredClone(loadAtlas())),
      locked = protections(world);
    const source = new Map(read('.', 'lots').lots.map((p) => [p.id, p]));
    const entries = bases.map((base) => {
      const layout = read('layout', base);
      if (layout.atlas_version !== 2 || !layout.trial) throw Error('Unexpected source ' + base);
      reconcile(layout, source, locked);
      if (layout.city === 'ALD') {
        layout.terrain.layers = world.terrain;
        layout.transit = world.cities.find((c) => c.id === 'ALD').metro;
      }
      layout.draft = { wave: 21, base };
      shapeSkyline(layout, locked);
      localStreets(layout);
      layout.trial.phase = 'W21';
      return { layout, base, name: latest(base) };
    });
    entries.push(...housingAreas(locked));
    entries.push(...regions(world));
    entries.push(westvale(world), ...crossroads(world));
    entries.push(corridor(entries, locked, source));
    for (const e of entries) addRegion(e.layout, world);
    const changed = publish(entries);
    publishConnections(world);
    writeReview(world, review(world, entries, source, locked));
    releaseJunctions();
    log(
      'OK',
      changed + ' published · ' + (entries.length - changed) + ' unchanged · 0 failed · ' + (Date.now() - t) + ' ms',
    );
  } catch (e) {
    log('ERROR', e.message + ' · verify baseline layouts, lots and terrain');
    throw e;
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await import('../current/forward.mjs');
