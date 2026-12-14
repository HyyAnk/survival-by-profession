// Keep old commands usable without allowing them to publish individual waves.
import { spawnSync } from 'node:child_process';
import { ROOT } from '../lib.mjs';
const result = spawnSync(process.execPath, ['pipeline/atlas/downtown-build.mjs'], { cwd: ROOT, stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
