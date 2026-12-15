// Explicit review only. No episode input is used as an import path.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

const pilots = new Map([["H3-E047", {
  source: "a9737ae25a50615ecb497a967bbe1b1f520bd5f4b54bc76619102925e5f77e1b",
  sites: new Map([
    ["BEL-aquatics", "v_aquatics"],
    ["BEL-olympic", "v_olympic_stadium"],
    ["BEL-busdepot", "v_bus_megadepot"],
  ]),
  proposals: new Map([["southport bridge", "southport_bridge"], ["west landing", "west_landing"]]),
  // Previous camera blocking used the temporary room origin. Keep the same timings and headings.
  coachOffsets: new Map([["bayfront gate", [-25, 3.06]], ["coach shed", [-12, 51]]]),
  // Keep the team door in shot from inside the new changing room.
  camera: new Map([[11, [{ at: 43.899, on: ["you", "ray"], from: -85, size: 3.4, height: 1.4 }]]]),
  // The geometric centre of the old room is now water, a rail cut or a parking lane.
  gathering: new Map([
    ["competition pool", [-20, 10.5]], ["southport bridge", [10, -19]],
    ["southport depot", [9, 10.5]], ["team road", [6.9, -32]],
  ]),
  assemblies: new Map([
    ["lobby_clock", ["clock"]], ["aquatics_change", ["lockers", "bench"]],
    ["aquatics_towels", ["cabinet", "table"]],
  ]),
}]]);

const digest = data => createHash("sha256").update(data).digest("hex");
const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

export function localProposal(id) {
  for (const [episode, pilot] of pilots) {
    for (const [place, unit] of pilot.proposals) if (unit === id) return { episode, place };
  }
  return null;
}

export function reviewOutput(dir, out, local) {
  const rel = path.relative(path.join(dir, "reviews"), out);
  if (!local || !rel || rel.startsWith("..") || path.isAbsolute(rel))
    throw new Error("Film sets require --sets-local and --out <episode>/reviews/<run>");
}

export function filmPlan(ep) {
  const pilot = pilots.get(ep.episode_id);
  if (!pilot || pilot.source !== digest(JSON.stringify(ep)))
    throw new Error("Missing or stale film set plan for " + ep.episode_id + ". Recheck the locked source and building map.");
  return new Map(ep.front.building_map.map(entry => {
    const id = entry.site ? pilot.sites.get(entry.site) : pilot.proposals.get(entry.place);
    if (!id) throw new Error("No set binding for " + entry.place);
    return [entry.place, id];
  }));
}

export async function loadFilmSets(ep, { unit, places } = {}) {
  const plan = filmPlan(ep);
  const pilot = pilots.get(ep.episode_id);
  const selected = places ? places.map(place => plan.get(place)) : plan.values();
  const ids = [...new Set(selected)].filter(id => !unit || unit === id);
  if (ids.includes(undefined)) throw new Error("Missing film set binding for selected scenes");
  if (!ids.length) throw new Error("Unknown film set " + unit);
  const modules = new Map();
  for (const id of ids) {
    const url = new URL("../compile/venues/" + id + ".mjs", import.meta.url);
    const sha256 = digest(readFileSync(url));
    const { meta, filmSet } = await import(url.href);
    if (meta?.id !== id || typeof filmSet !== "function" ||
        !(unit ? ["wip", "review", "approved"] : ["review", "approved"]).includes(meta.status))
      throw new Error("Film set unavailable for review " + id);
    modules.set(id, { filmSet, info: { id, status: meta.status, version: meta.version, sha256 } });
  }
  return context => {
    const mod = modules.get(plan.get(context.place));
    const spec = mod?.filmSet(context);
    if (!spec?.layout?.zones?.length || typeof spec.build !== "function" || !Array.isArray(spec.views) ||
        spec.views.length < 2 || spec.views.some(v => !vector(v.eye) || !vector(v.target) ||
          !Number.isFinite(v.fov) || v.fov <= 0 || v.fov >= 180))
      throw new Error("Invalid set or review views for " + context.place);
    const focusAt = context.scene === 51 ? [13.5, 17] : pilot.gathering.get(context.place);
    if (focusAt) spec.layout = { ...spec.layout, focus: spec.layout.zones[0].id, focusAt: [...focusAt] };
    const offset = pilot.coachOffsets.get(context.place);
    const coaches = offset && context.coaches?.map(coach => ({
      ...coach, path: coach.path.map(key => ({ ...key, pos: key.pos.map((value,i) => value + offset[i]) })),
    }));
    return { ...spec, coaches: coaches || context.coaches, camera: pilot.camera.get(context.scene),
      assemblies: pilot.assemblies, info: mod.info };
  };
}

export function installFilmSet(set, spec) {
  const marks = [...set.marks.keys()];
  const original = new Set(set.world.prefabs);
  const supports = new Set(set.world.prefabs.map(p => p.id));
  spec.build(set);
  delete set.world.city;
  for (const mark of marks) if (!set.marks.has(mark)) throw new Error("Lost stage mark " + mark);
  const seen = new Set();
  for (const p of set.world.prefabs) {
    if (p.id && seen.has(p.id)) throw new Error("Duplicate film set prefab " + p.id);
    if (p.id) seen.add(p.id);
    const features = spec.assemblies?.get(p.id);
    if (features && featureGeometry(p)) p.setFeatures = features;
    if (p.setFeature && !featureGeometry(p)) throw new Error("Invalid set feature " + p.id);
  }
  // A replaced shell may have carried automatic fixtures. Never detach authored fixtures silently.
  const removed = [];
  set.world.prefabs = set.world.prefabs.filter(p => {
    if (!p.on || seen.has(p.on)) return true;
    if (!original.has(p) || !supports.has(p.on)) throw new Error("Unknown support for " + p.id + ": " + p.on);
    removed.push(p.id);
    return false;
  });
  set.world.filmSet = { ...spec.info, removed };
}

export function featureGeometry(p) {
  if (!p.id || !p.type) return false;
  if (p.type === "dressing") return p.parts?.some(part => vector(part.p) &&
    vector(part.s) && part.s.every(n => n > 0)) ?? false;
  return vector(p.pos) || (p.type === "stairs" && vector(p.from)) ||
    (p.type === "ramp" && vector(p.from) && vector(p.to) && p.width > 0);
}
