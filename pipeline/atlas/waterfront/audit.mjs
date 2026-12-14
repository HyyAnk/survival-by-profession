import fs from 'node:fs';
import path from 'node:path';
import { BUILD_DIR } from '../lib.mjs';
import { read } from '../draft/publish.mjs';
import { survey } from './survey.mjs';
import { approach, loadCity } from './probe.mjs';
import { run } from './log.mjs';
const baseline = process.argv.includes('--baseline');
const list = read('draft', 'review').layouts;
if (!baseline)
  for (const { name, base } of read('draft', 'waterfront').layouts) {
    const row = list.find((l) => l.name === base);
    if (row) row.name = name;
    else list.push({ name });
  }
await run('waterfront-audit', list.length, async (progress) => {
  const rows = [];
  for (const { name } of list) {
    progress(rows.length + 1, name);
    const l = read('layout', name);
    const row = { name, ...survey(l) };
    if (l.bridgeApproach) row.approach = approach(l, await loadCity(l));
    rows.push(row);
  }
  const out = path.join(BUILD_DIR, 'draft', baseline ? 'waterfront-baseline.json' : 'waterfront-audit.json');
  const tmp = out + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(rows, null, 2));
  fs.renameSync(tmp, out);
  if (!baseline)
    for (const row of rows) {
      const t = row.approach;
      if (
        row.ends.some((e) => !e.tie) ||
        row.piers.some((p) => p.max) ||
        (t && (t.missing || t.obstacles.length || t.maxGrade > 0.06 || t.joint > 0.02))
      )
        throw Error('Review disconnected route in ' + row.name);
    }
});
