// Logical dependencies and deterministic test sites. Test shells are never atlas entries.
const PASSES = {
  floors: "P0b", hall: "P0b", atrium: "P0b", wings: "P0b", yard: "P0b", mezzanine: "P0b",
  site: "P0c", vessel: "P0c", underground: "P0c",
};
export const CLAIM_STATES = ["wip", "review", "approved", "changes"];
export const PLATFORM_ORDER = ["P0", "P0a", "P0b", "P0c", "P0d", "P0e", "P0f", "P0g"];

export function dependencies(unit) {
  const needs = new Set(unit.needs);
  if (unit.floors > 1) needs.add("floors");
  const passes = new Set(["P0a"]);
  for (const need of needs) {
    if (!Object.hasOwn(PASSES, need)) throw new Error(unit.id + ": unknown need " + need);
    passes.add(PASSES[need]);
  }
  return [...passes].sort();
}

export function validateUnit(u) {
  const issues = [];
  if (!/^[a-z][a-z0-9_]*$/.test(u.id) || !["type", "venue", "tenant", "exterior"].includes(u.kind))
    issues.push("invalid id or kind");
  if (![1, 2, 3, 4].includes(u.wave) || !Number.isInteger(u.floors) || u.floors < 1)
    issues.push("invalid wave or floors");
  for (const key of ["needs", "must", "pieces", "sites", "types", "venues"]) {
    if (["sites", "types", "venues"].includes(key) && u[key] === undefined) continue;
    if (!Array.isArray(u[key]) || u[key].some(s => typeof s !== "string" || !s.trim()))
      issues.push("invalid " + key);
  }
  if (!u.must?.length) issues.push("missing room requirements");
  if (u.floors > 1 && !u.needs?.includes("floors")) issues.push("missing floors dependency");
  try { dependencies(u); } catch (error) { issues.push(error.message); }
  return issues.map(s => u.id + ": " + s);
}

export function testSite(unit, sites = []) {
  if (sites.length) return { id: sites[0], source: "atlas" };
  const [width, depth] = { tenant: [16, 24], type: [48, 42], venue: [96, 80], exterior: [120, 96] }[unit.kind];
  const x = width / 2;
  const id = "test-" + unit.id;
  return { id, source: "fixture", shell: {
    lot: id, mass: null, floors: unit.floors, height: unit.floors * 3.6,
    door: [0, 0, 0], poly: [[-x, 0], [x, 0], [x, depth], [-x, depth]],
  } };
}

export function createCatalog(units, atlas) {
  const assigned = new Set(units.flatMap(u => u.sites || []));
  const places = [...atlas.landmarks, ...(atlas.pois || [])];
  function sitesOf(unit) {
    if (unit.sites?.length) return unit.sites;
    return places.filter(p => unit.types?.includes(p.type) && !assigned.has(p.id)).map(p => p.id);
  }
  return { places, sitesOf, defaultSite: unit => testSite(unit, sitesOf(unit)) };
}

// A failed handoff can still be inspected in review. Approval always needs current passing evidence.
export function decisionAllowed({ status, decision, passed, current, notes }) {
  if (status !== "review") return false;
  if (decision === "changes") return Boolean(notes?.trim());
  return decision === "approved" && passed === true && current === true;
}
