import { segmentHitsSolid } from "./motion-obstacles.js";
import { doorCrossing, passageStart } from "./motion-doors.js";

// Staging distances in scene metres. A mixed track without a source has no world position.
const ranges = [
  [/whisper/, 4], [/footstep|step-/, 8], [/glass|shatter/, 28],
  [/scream|shout|yell/, 32], [/horn|siren|alarm/, 55],
  [/explosion|blast|thunder/, 70], [/door|slam/, 20], [/crash/, 30],
];

export function soundLocation({ source, radius }) {
  if (source == null && radius == null) return {};
  const point = Array.isArray(source) && [2,3].includes(source.length) && source.every(Number.isFinite);
  const actor = typeof source?.actor === "string" && source.actor.trim();
  if (!point && !actor) throw new Error("Sound source needs [x,z], [x,y,z] or {actor}");
  if (radius != null && (!Number.isFinite(radius) || radius <= 0)) throw new Error("Sound radius must be positive");
  return { source: point ? [...source] : { actor }, ...(radius != null && {radius}) };
}

function rainFactor(sky, t) {
  let weather = sky?.weather;
  for (const k of sky?.keys ?? []) if (k.t <= t && k.weather) weather = k.weather;
  return weather === "storm" ? .55 : weather === "rain" ? .75 : 1;
}

// Snapshot sources at emission, including actor positions between simulation ticks.
// Never infer a direction from a camera pan, a music bed or a missing actor.
export function soundEvents(scene, world, fx, position, tracks) {
  const events = [];
  function add(t, name, source, radius, actor) {
    if (!Number.isFinite(t) || t < 0 || t >= (scene.duration ?? Infinity)) return;
    if (!Array.isArray(source) || ![2,3].includes(source.length) || !source.every(Number.isFinite)) return;
    const reach = radius ?? ranges.find(([re]) => re.test(name))?.[1] ?? 12;
    if (!(reach > 0) || !Number.isFinite(reach)) return;
    events.push({ t, point: [source[0], source.at(-1)], radius: reach * rainFactor(world?.sky,t), actor });
  }
  const fromActor = (t, name, id, radius) => {
    const p = position?.(id,t);
    if (p) add(t, name, [p.x,p.z], radius, id);
  };
  for (const s of scene.sfx ?? []) {
    if (!s || (s.source == null && s.radius == null) || s.hearing === false) continue;
    const { source, radius } = soundLocation(s);
    if (!Number.isFinite(s.at) || s.at < 0 || s.at >= (scene.duration ?? Infinity))
      throw new Error("Positioned sound needs a time inside the scene");
    if (source.actor) fromActor(s.at, s.name, source.actor, radius);
    else add(s.at, s.name, source, radius);
  }
  for (const s of scene.shots ?? []) if (s.hearing !== false)
    fromActor(s.t ?? 0, "shot", s.actor || "you", 25);
  const prefabs = world?.prefabs ?? [];
  for (const p of prefabs) {
    if (!p?.pos || p.hearing === false) continue;
    if (Array.isArray(p.booms)) for (const t of p.booms) add(t, "door", p.pos);
    if (Array.isArray(p.swing?.rattle)) add(p.swing.rattle[0], "rattle", p.pos, 11);
  }
  for (const e of fx) {
    if (!e || e.hearing === false || e.sheet || !["explosion","glass","door_blast","wall_break","car_crash"].includes(e.kind)) continue;
    const at = e.at ?? (e.prefab && prefabs.find(p => p.id === e.prefab)?.pos);
    add(e.t ?? (e.kind === "explosion" ? 0 : undefined), e.kind, at);
  }
  if (tracks) events.push(...scratchEvents(tracks,world));
  return events.sort((a,b) => a.t - b.t);
}

// A snapshot of confirmed contact, shared by both kinds of listener. Keep
// the door identity separate from the location so the listener can stop on
// its own side even when the leaf starts moving during the approach.
export function scratchEvents(tracks,world) {
  const events = [];
  for (const [actor,tr] of tracks) {
    const radius = tr.spec.scratchRadius;
    if (!(radius > 0)) continue;
    for (const {t,point,door} of tr.scratches ?? []) {
      events.push({t,actor,door,point:[point[0],point[2]],radius:radius*rainFactor(world?.sky,t)});
    }
  }
  return events.sort((a,b) => a.t-b.t || (a.actor < b.actor ? -1 : a.actor > b.actor ? 1 : 0));
}

export function closedDoorBetween(x, z, point, doors, t, pad = 0) {
  for (const d of doors.values()) {
    if (passageStart(d,t) == null && doorCrossing(d,x,z,point,pad) != null) return true;
  }
  return false;
}

export function clearSight(x, z, point, space, t) {
  return !segmentHitsSolid(x,z,...point,space.walls,.04) && !closedDoorBetween(x,z,point,space.doors,t);
}

// Select the most audible event in the tick. Stable event order breaks exact ties.
export function heardAt(events, x, z, space, self, minDistance = .35) {
  let best = null, score = 0;
  for (const e of events) {
    if (self && e.actor === self) continue;
    const d = Math.hypot(e.point[0]-x,e.point[1]-z);
    if (d > e.radius || d < minDistance) continue;
    let reach = e.radius;
    if (segmentHitsSolid(x,z,...e.point,space.walls,.01)) reach *= .45;
    if (closedDoorBetween(x,z,e.point,space.doors,e.t)) reach *= .6;
    const strength = reach / Math.max(.5,d);
    if (d <= reach && strength > score) { best = e; score = strength; }
  }
  return best;
}
