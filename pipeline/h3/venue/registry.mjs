import { readFileSync, readdirSync } from "node:fs";
import { CLAIM_STATES } from "./catalog.mjs";

import { VENUE_STATES as STATE_NAMES } from "../../../channel/h3/engine/venue-environment.js";
export { STATE_NAMES };
export const catalog = JSON.parse(readFileSync(new URL("../../../channel/atlas/venue_sets.json", import.meta.url), "utf8"));

function add(index, key, value) {
  if (!index.has(key)) index.set(key, []);
  index.get(key).push(value);
}

export function createRegistry(entries, units) {
  const byId = new Map(), bySite = new Map(), byType = new Map();
  for (const [id, mod] of entries) {
    const unit = units.find(u => u.id === id);
    const meta = mod.meta;
    if (!unit || !meta || meta.id !== id || byId.has(id) || !CLAIM_STATES.includes(meta.status) || !meta.author)
      throw new Error("Invalid or duplicate venue claim: " + id);
    if (meta.status === "wip" && !mod.program) continue;
    if (!mod.program?.rooms?.length || typeof mod.dress !== "function" || !meta.version ||
        !Array.isArray(meta.types) || !Array.isArray(meta.sites) || !meta.research?.length ||
        !mod.marks || !STATE_NAMES.every(k => Object.hasOwn(mod.states || {}, k)))
      throw new Error(id + ": incomplete venue module");
    byId.set(id, mod);
    // A wip or returned unit is available for explicit checks only.
    if (meta.status !== "approved" && !legacyPolice(meta)) continue;
    for (const site of unit.sites || []) add(bySite, site, mod);
    if (!unit.sites?.length) for (const type of meta.types) add(byType, type, mod);
  }
  function resolve({ category, site, venueId } = {}) {
    if (venueId) {
      if (!byId.has(venueId)) throw new Error("Unknown venue module: " + venueId);
      return byId.get(venueId);
    }
    const candidates = bySite.get(site) || byType.get(category) || [];
    if (candidates.length > 1) throw new Error("Specify venueId for " + (site || category) + ": " + candidates.map(m => m.meta.id).join(", "));
    return candidates[0] || null;
  }
  return { resolve, categories: [...byType.keys()], ids: [...byId.keys()] };
}

function legacyPolice(meta) {
  return meta.id === "police_station" && meta.version === 1 && meta.status === "review";
}

export async function loadRegistry(folder, units, requestedId = null) {
  const entries = [];
  const files = readdirSync(folder).sort();
  for (const file of files.filter(f => !f.startsWith("_") && f.endsWith(".mjs"))) {
    const id = file.slice(0, -4);
    const url = new URL(file, folder);
    const source = readFileSync(url, "utf8");
    // In-progress files can be temporarily invalid while an agent saves. Only the targeted check imports them.
    const status = /\bstatus\s*:\s*["'](\w+)["']/.exec(source)?.[1];
    if (id !== requestedId && status !== "approved") continue;
    entries.push([id, await import(url.href)]);
  }
  // Keep legacy episodes on the original program until the owner approves its replacement.
  // An explicit checker run always targets the current claim, including an incomplete stub.
  if (files.includes("_police_station_v1.mjs") && !entries.some(([id]) => id === "police_station"))
    entries.push(["police_station", await import(new URL("_police_station_v1.mjs", folder).href)]);
  return createRegistry(entries, units);
}

export const venues = await loadRegistry(new URL("../compile/venues/", import.meta.url), catalog.units, process.env.H3_CHECK_VENUE);
export function venueSignature(venue) {
  if (!venue || (venue.meta.id === "police_station" && venue.meta.version === 1)) return "";
  return "|" + venue.meta.id + "@" + venue.meta.version;
}
