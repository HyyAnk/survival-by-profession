import fs from "node:fs/promises";
import path from "node:path";
import { districtShells } from "../../../channel/h3/engine/city-districts.js";

// No writes to frozen files. One current version of each area, with precedence for
// overlapping lots from the host and then the most recent corridor.
export async function districtData(dir, hostName, names) {
  const read = async name => JSON.parse(await fs.readFile(path.join(dir, name + ".json"), "utf8"));
  const host = await read(hostName), seen = new Set(host.lots.map(l => l.id));
  const areas = new Map();
  for (const name of names) {
    const m = name.match(/^([A-Z]{3}_.+)_w(\d+)$/);
    if (!m || !name.startsWith(host.city + "_") || +m[2] < 16) continue;
    const stage = +m[2];
    if (stage > (areas.get(m[1])?.stage ?? 0)) areas.set(m[1], { name, stage });
  }
  const result = [];
  for (const {name} of [...areas.values()].sort((a,b) => b.stage - a.stage)) {
    if (name === hostName) continue;
    const district = await read(name);
    if (district.city !== host.city || district.atlas_version !== host.atlas_version) continue;
    const distance = Math.hypot(...district.frame.origin_km.map((v,i) => v - host.frame.origin_km[i]));
    if (distance > 26) continue;
    for (const row of districtShells(district, host.frame.origin_km, seen)) {
      seen.add(row.id);
      result.push(row);
    }
  }
  return result;
}
