import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { BUILD_DIR, ROOT } from '../lib.mjs';
import { publish } from '../draft/publish.mjs';
import { chartLayout } from '../../../channel/h3/engine/maritime/chart.js';

export function buildSeaport() {
  const start = Date.now(),
    stage = fs.mkdtempSync(path.join(BUILD_DIR, '.seaport-'));
  const log = (level, step, msg) =>
    console.log(
      new Date().toISOString() +
        ' ' +
        (process.stdout.isTTY ? '\x1b[' + { INFO: 36, STEP: '1;34', OK: 32, ERROR: '1;31' }[level] + 'm' : '') +
        '[' +
        level +
        '] [STEP:' +
        step +
        '] ' +
        msg +
        (process.stdout.isTTY ? '\x1b[0m' : ''),
    );
  const run = (tool, ...args) =>
    execFileSync(process.execPath, ['pipeline/atlas/' + tool + '.mjs', ...args], {
      cwd: ROOT,
      env: { ...process.env, SBP_LAYOUT_STAGE: stage },
    });
  try {
    log('INFO', 'maritime', 'SLT_seaport · V2 → local draft · 1 worker · 1 layout');
    run('city-layout', 'SLT', '--box', '101.4,89.8,103.4,92.6', '--name', 'seaport');
    const file = path.join(stage, 'SLT_seaport.json');
    const source = JSON.parse(fs.readFileSync(file));
    // The southern finger intersects the Bay Bridge approach outside this crop.
    source.piers = source.piers.filter((p) => p.id !== 'pier:PRT:1290');
    fs.writeFileSync(file, JSON.stringify(source));
    log('STEP', '2/3', 'Building waterfront lots');
    run('blocks', 'SLT_seaport');
    const layout = chartLayout({
      ...JSON.parse(fs.readFileSync(path.join(stage, 'SLT_seaport_w5.json'))),
      draft: { base: 'SLT_seaport', wave: 38 },
    });
    if (layout.piers.length !== 5 || layout.piers.some((p) => !p.role)) throw Error('Unexpected Saltmere piers');
    log('STEP', '3/3', 'Publishing layout, shadows and distant city');
    const changed = publish([{ name: 'SLT_seaport_w38', layout }]);
    // The viewer looks up the base name before selecting the latest numbered crop.
    const base = path.join(BUILD_DIR, 'layout', 'SLT_seaport.json');
    if (!fs.existsSync(base) || !fs.readFileSync(base).equals(fs.readFileSync(file))) fs.renameSync(file, base);
    log(
      'OK',
      'finish',
      '1 total · 1 succeeded · ' +
        changed +
        ' changed · 0 failed/skipped/retries · ' +
        (Date.now() - start) +
        ' ms',
    );
  } catch (error) {
    log(
      'ERROR',
      'seaport',
      '1 total · 1 failed · 0 succeeded/skipped/retries · ' +
        (Date.now() - start) +
        ' ms · check V2 inputs and terrain cache · ' +
        error.message,
    );
    throw error;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) buildSeaport();
