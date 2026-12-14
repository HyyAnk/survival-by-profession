import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { BUILD_DIR, ROOT } from '../lib.mjs';
import { shadeStamp } from '../../../channel/h3/engine/terrain-shade.js';

const file = (dir, name, ext = 'json') => path.join(dir, name + '.' + ext);
export const read = (dir, name) => JSON.parse(fs.readFileSync(path.join(BUILD_DIR, file(dir, name)), 'utf8'));
const dirs = ['layout', 'far', 'terrain/shade'];
const run = (tool, args, stage) =>
  execFileSync(process.execPath, ['pipeline/atlas/' + tool + '.mjs', ...args], {
    cwd: ROOT,
    env: { ...process.env, SBP_SHADE_STAGE: stage },
    encoding: 'utf8',
  });
function reuse(stage, dir, base, name) {
  const meta = read(dir, base);
  fs.copyFileSync(path.join(BUILD_DIR, file(dir, base, 'bin')), path.join(stage, file(dir, name, 'bin')));
  fs.writeFileSync(path.join(stage, file(dir, name)), JSON.stringify({ ...meta, layout: name }));
}
export function publish(entries) {
  const stage = fs.mkdtempSync(path.join(BUILD_DIR, '.draft-'));
  try {
    for (const d of dirs) fs.mkdirSync(path.join(stage, d), { recursive: true });
    const shade = [],
      far = [],
      changed = [];
    for (const { layout: l, name, base } of entries) {
      const body = JSON.stringify(l);
      const current = path.join(BUILD_DIR, file('layout', name));
      const complete = dirs
        .slice(1)
        .every((d) => ['bin', 'json'].every((ext) => fs.existsSync(path.join(BUILD_DIR, file(d, name, ext)))));
      if (complete && fs.existsSync(current) && fs.readFileSync(current, 'utf8') === body) continue;
      changed.push(name);
      fs.writeFileSync(path.join(stage, file('layout', name)), body);
      const stamp = shadeStamp(l);
      const terrainSource = base ?? (complete ? name : null);
      const cache = terrainSource && read('terrain/shade', terrainSource);
      if (cache && Object.keys(stamp).every((k) => JSON.stringify(stamp[k]) === JSON.stringify(cache[k])))
        reuse(stage, 'terrain/shade', terrainSource, name);
      else shade.push(name);
      if (base) reuse(stage, 'far', base, name);
      else far.push(name);
    }
    if (shade.length) run('terrain-shade-build', shade, stage);
    if (far.length) run('far-city-build', [...far, '--stage-dir', stage], stage);
    for (const d of [...dirs].reverse())
      for (const f of fs.readdirSync(path.join(stage, d)))
        fs.renameSync(path.join(stage, d, f), path.join(BUILD_DIR, d, f));
    return changed.length;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
