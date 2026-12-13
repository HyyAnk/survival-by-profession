import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { BUILD_DIR, ROOT } from '../lib.mjs';

// The intermediate stand-in is never exposed in the viewer's layout list.
export function cut(area, box, { blocks = true, select } = {}) {
  const [city, name] = area.split('_');
  const stage = fs.mkdtempSync(path.join(BUILD_DIR, '.cut-'));
  const run = (tool, args) =>
    execFileSync(process.execPath, ['pipeline/atlas/' + tool + '.mjs', ...args], {
      cwd: ROOT,
      env: { ...process.env, SBP_LAYOUT_STAGE: stage },
      encoding: 'utf8',
    });
  try {
    run('city-layout', [city, '--box', box.join(','), '--name', name, '--seed', '7']);
    if (select) {
      const file = path.join(stage, area + '.json');
      const layout = JSON.parse(fs.readFileSync(file, 'utf8'));
      select(layout);
      fs.writeFileSync(file, JSON.stringify(layout));
    }
    if (blocks) run('blocks', [area]);
    const layout = JSON.parse(fs.readFileSync(path.join(stage, area + (blocks ? '_w5' : '') + '.json'), 'utf8'));
    if (layout.frame.box_km.join() !== box.join()) throw Error('Mismatched region ' + area);
    return layout;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
