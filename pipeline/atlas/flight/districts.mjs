import fs from 'node:fs/promises';
import path from 'node:path';
import { districtShells } from '../../../channel/h3/engine/city-districts.js';

// No writes to frozen files. One current version of each area, with precedence for
// overlapping lots from the host and then the most recent corridor.
export async function districtData(dir, hostName, names) {
  const read = async (name) => JSON.parse(await fs.readFile(path.join(dir, name + '.json'), 'utf8'));
  const host = await read(hostName),
    seen = new Set(host.lots.map((l) => l.id));
  const result = [];
  // The release already chose one scene per area. Detailed districts own overlapping lots.
  const areas = names
    .filter((row) => row.city === host.city && row.group !== 'cut')
    .sort(
      (a, b) => Number(b.group === 'waterfront') - Number(a.group === 'waterfront') || a.name.localeCompare(b.name),
    );
  for (const { name } of areas) {
    if (name === hostName) continue;
    const district = await read(name);
    if (district.city !== host.city || district.atlas_version !== host.atlas_version) continue;
    const distance = Math.hypot(...district.frame.origin_km.map((v, i) => v - host.frame.origin_km[i]));
    if (distance > 26) continue;
    for (const row of districtShells(district, host.frame.origin_km, seen)) {
      seen.add(row.id);
      result.push(row);
    }
  }
  return result;
}
