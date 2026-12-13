// Only the surface layer reads these events. They never feed the kit's damage generator.
import { hash32 } from "../../atlas/kit/kit.mjs";

const GLASS = new Set(["intact", "cracked", "partial", "shattered"]);
const text = value => typeof value === "string" && value.trim().length > 0;

export function traceErrors(spec, where) {
  const errors = [];
  if (spec.traces !== undefined && typeof spec.traces !== "boolean") errors.push(`${where}.traces must be boolean`);
  const events = spec.surfaceEvents;
  if (events === undefined) return errors;
  if (!Array.isArray(events)) return [...errors, `${where}.surfaceEvents must be an array`];
  for (const [i, e] of events.entries()) {
    const key = `${where}.surfaceEvents[${i}]`;
    if (!Number.isSafeInteger(e?.day) || e.day < 1) errors.push(`${key}.day must be a positive integer`);
    if (!text(e?.lot) || !Number.isSafeInteger(e?.buildingSeed)) errors.push(`${key} requires lot and integer buildingSeed`);
    if (e?.glass !== undefined && !GLASS.has(e.glass)) errors.push(`${key}.glass must be intact, cracked, partial or shattered`);
    for (const k of ["scorch", "marks"]) {
      if (e?.[k] !== undefined && typeof e[k] !== "boolean") errors.push(`${key}.${k} must be boolean`);
    }
    if (e?.glass === undefined && e?.scorch === undefined && e?.marks === undefined) errors.push(`${key} has no surface change`);
  }
  return errors;
}

// An atlas lot can contain many tenants of the same type. Do not key by model or array index.
const buildingKey = (lot, seed) => `${lot}:${seed}`;
export function tracePolicy(disaster, city, origin) {
  if (!disaster?.aging || !disaster.traces || !(disaster.day > 0)) return null;
  const { day, seed, decay, hotspots, surfaceEvents } = disaster;
  const changes = new Map();
  for (const e of [...surfaceEvents].sort((a, b) => a.day - b.day)) {
    if (e.day > day) break;
    const key = buildingKey(e.lot, e.buildingSeed);
    changes.set(key, { ...changes.get(key), ...e });
  }
  const sites = hotspots.filter(h => h.kind === "burn" || h.kind === "looting");
  return (pl, level) => {
    if (pl.prop || pl.bridge || pl.disaster) return null;
    const key = buildingKey(pl.lot, pl.p?.seed);
    const edit = changes.get(key);
    const id = hash32(`${city}:${key}:${pl.at}:${seed}`);
    let scorch = level >= 2, broken = level >= 1;
    for (const h of sites) {
      const dist = Math.hypot(pl.at[0] - origin[0] - h.at[0], pl.at[1] - origin[1] - h.at[1]);
      if (dist > (h.radius ?? 14)) continue;
      if (h.kind === "burn") scorch = true;
      if (h.kind === "looting") broken = true;
    }
    const busy = /hospital|clinic|police|shopfront|mall|store|station/.test(pl.m);
    const chance = (id >>> 8) / 16777216;
    const marks = edit?.marks ?? (chance < (busy ? 0.60 : 0.22) * decay);
    const glass = edit?.glass ?? (broken ? (level >= 2 ? "partial" : "cracked") : "intact");
    return { id, glass, scorch: edit?.scorch ?? scorch, marks, decay,
      grime: edit?.marks ?? (chance < 0.78 * decay), strength: edit?.marks ? 0.96 : 0.51 + 0.44 * decay };
  };
}
