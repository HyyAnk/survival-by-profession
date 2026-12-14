import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { BUILD_DIR } from '../lib.mjs';
import { verifyRoutes } from './clearance.mjs';
import { catalogue } from '../w38/catalog.mjs';
import { junctionLayout } from '../w42/layout.mjs';
import { design } from './types.mjs';
import { read, publish } from '../draft/publish.mjs';
const colors = { STEP: '1;34', INFO: '36', OK: '32', ERROR: '1;31' };
function log(level, step, msg) {
  const color = (s, k) => (process.stdout.isTTY ? '\x1b[' + k + 'm' + s + '\x1b[0m' : s);
  console.log(
    color(new Date().toISOString(), '2;37') +
      ' ' +
      color('[' + level + ']', colors[level]) +
      ' [T:1] [STEP:' +
      step +
      '] ' +
      msg,
  );
}
export function release() {
  const start = Date.now(),
    locked = new Set(read('draft', 'review').protectedIds),
    world = read('draft', 'atlas-v3.draft');
  const sites = catalogue(world, locked),
    list = [];
  let changed = 0,
    step = 'W44';
  log('INFO', step, sites.length + ' sites · V3 draft · local H3 · 1 worker');
  try {
    for (const site of sites) {
      step = site.id;
      const wave = site.kind === 'stack' ? 42 : 44;
      log('STEP', step, list.length + 1 + '/' + sites.length + ' · ' + site.kind);
      const plan = design(site);
      const checks = verifyRoutes({ site, decks: plan.decks, tunnel: plan.bore?.route });
      const entry = junctionLayout(site, plan, locked, wave);
      changed += publish([entry]);
      const { layout: l, name } = entry;
      const bytes = fs.readFileSync(path.join(BUILD_DIR, 'layout', name + '.json'));
      list.push({
        name,
        site,
        ...checks,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        decks: l.junction.decks.length,
        portals: l.tunnels?.length ? 2 : 0,
      });
    }
    const file = path.join(BUILD_DIR, 'draft', 'junctions.json'),
      tmp = file + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ status: 'draft', layouts: list }, null, 2));
    fs.renameSync(tmp, file);
    log(
      'OK',
      'W44',
      sites.length +
        ' total · ' +
        list.length +
        ' OK · ' +
        changed +
        ' published · 0 failed · 0 skipped · 0 retries · ' +
        (Date.now() - start) +
        ' ms',
    );
  } catch (e) {
    log(
      'ERROR',
      step,
      e.message +
        ' · ' +
        list.length +
        ' OK · 1 failed · ' +
        (sites.length - list.length - 1) +
        ' skipped · 0 retries · ' +
        (Date.now() - start) +
        ' ms · check terrain and source streets',
    );
    throw e;
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await import('../current/forward.mjs');
