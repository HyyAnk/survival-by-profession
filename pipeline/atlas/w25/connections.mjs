import fs from 'node:fs';
import path from 'node:path';
import { BUILD_DIR } from '../lib.mjs';
import { rail, ferry, ports, exchanges } from './transit.mjs';
export function publishConnections(world) {
  const dir = path.join(BUILD_DIR, 'draft');
  fs.mkdirSync(dir, { recursive: true });
  const network = {
    wave: 25,
    estimated: true,
    exchanges,
    ports,
    passenger: rail('ALD-station', 'BEL-central', world),
    crossings: [
      ferry('SLT-cruise', 'BEL-ferry', world),
      ferry('THW-ferry', 'RUR-gullrock', world),
      ferry('THW-ferry', 'RUR-pelican', world),
    ],
  };
  const target = path.join(dir, 'connections.json'),
    tmp = target + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(network));
  fs.renameSync(tmp, target);
}
