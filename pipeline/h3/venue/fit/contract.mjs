// Metres, human floor numbers (ground = 1), and stable script identifiers.
const positive = n => Number.isFinite(n) && n > 0;
const count = n => Number.isSafeInteger(n) && n > 0;
const named = s => typeof s === "string" && s.trim().length > 0;
const flag = b => typeof b === "boolean";
const shape = (v, keys) => v && typeof v === "object" && !Array.isArray(v) &&
  Object.keys(v).every(k => keys.includes(k));
const extent = v => shape(v, ["width", "depth", "height"]) && positive(v.width) && positive(v.depth) &&
  (v.height === undefined || positive(v.height));
const validators = {
  floors: count, span: count, crowd: count, clearance: positive, clearHeight: positive,
  roomSize: extent, display: extent, room: named, prop: named, action: named,
  atrium: flag, glazedGallery: flag, visibleStairs: flag, hiddenBasement: flag,
  rooftopPool: flag, interchange: flag, clearSpan: flag, continuous: flag, revisit: flag,
  route: v => shape(v, ["from", "to", "via", "actor"]) && named(v.from) && named(v.to) &&
    (v.via === undefined || named(v.via)) && (v.actor === undefined || named(v.actor)),
  sightline: v => shape(v, ["from", "to"]) && count(v.from) && count(v.to),
  camera: v => ["wide", "track", "orbit", "high", "reverse"].includes(v),
};

export function validateNeed(need, where) {
  if (!shape(need, ["kind", "value", "priority"]) || typeof need.kind !== "string" ||
    !Object.hasOwn(validators, need.kind) || !validators[need.kind](need.value) ||
    !["required", "preferred", "free", undefined].includes(need.priority)) {
    throw new TypeError("Invalid venue requirement at " + where + " (" + String(need?.kind) + ")");
  }
  return {kind:need.kind, value:need.value, priority:need.priority ?? "required"};
}

// Only exclusive hard facts can conflict. Dimensions of movable displays may change per visit.
export function checkConflicts(site) {
  const fixed = new Map();
  for (const {kind, value, priority, source} of site.requirements) {
    if (priority !== "required" || typeof value !== "boolean" || ["continuous","revisit"].includes(kind)) continue;
    const prior = fixed.get(kind);
    if (prior && prior.value !== value) site.issues.push({code:"CONFLICT", kind, sources:[prior.source, source]});
    else if (!prior) fixed.set(kind,{value, source});
  }
}
