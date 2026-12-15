import { sceneClothes } from "../../../channel/h3/engine/wardrobe-state.js";
import { REMOVABLE } from "../../../channel/h3/engine/wardrobe-accessories.js";
import { replaceWindow, beat } from "../compile/attention.mjs";

const appearance = ["height","skin","hair","hairColor","overalls","vest","shirt","trousers", ...REMOVABLE];
const visibleLook = cfg => Object.fromEntries(appearance.filter(k => k in cfg).map(k => [k,cfg[k]]));

function enterWardrobe(cfg, prior, change, progression, id) {
  const keys = progression?.losses.filter(d => d.actor === id).map(d => d.key);
  if (!keys?.length) return enter(cfg, prior, change);
  if (progression.isolated) {
    const look = {...prior?.look};
    for (const key of keys) delete look[key];
    return enter(cfg, prior && {...prior,look}, change);
  }
  return enter(cfg, prior, {...change, lost:[...(change?.lost ?? []), ...keys]});
}

function enter(cfg, prior, change) {
  const look = visibleLook(cfg);
  if (prior) {
    for (const [key,value] of Object.entries(prior.look)) {
      if (key in look && look[key] !== value && !change?.outfit && !(look[key] === null && change?.lost?.includes(key)))
        throw new Error("Undeclared appearance change: " + key);
      if (!change?.outfit && !change?.lost?.includes(key)) cfg[key] = value;
    }
    if (cfg.clothingDamage == null) cfg.clothingDamage = prior.damage;
    if (cfg.clothingDamage < prior.damage && !change?.outfit)
      throw new Error("Clothing repaired without a change");
  }
  return { look:visibleLook(cfg), damage:cfg.clothingDamage ?? 0, condition:prior?.condition ?? "steady",
    fatigue:prior?.fatigue ?? 0, emotion:prior?.emotion ?? cfg.expr, knows:[...(prior?.knows ?? [])] };
}

function perform(actor, state, event, t0, duration) {
  if (event.fact && !state.knows.includes(event.fact)) state.knows.push(event.fact);
  if (event.condition) state.condition = event.condition;
  if (event.fatigue != null) {
    if (!(event.fatigue >= 0 && event.fatigue <= 1)) throw new Error("Invalid fatigue");
    state.fatigue = event.fatigue;
  }
  if (event.emotion) state.emotion = event.emotion;
  if (!event.span) return;
  const t1 = Math.min(duration,t0 + event.span);
  actor.exprTracks = replaceWindow(actor.exprTracks ?? [], { t0,t1,expr:state.emotion,fade:.2,intensity:.88 });
  if (event.breath && actor.motion && state.fatigue)
    beat(actor.motion,"winded",t0,Math.min(t1,t0+1.65),state.fatigue,event.line);
}

function restoreCarried(scene,present,last,saved,transfers) {
  const declared = new Set((scene.items ?? []).map(item => item.name));
  for (const [name,state] of Object.entries(last)) {
    if (declared.has(name) || !present.includes(state.actor) || !saved.has(name)) continue;
    if (transfers?.[name]) continue;
    if (!["hand","stow","holster"].includes(state.mode)) continue;
    const item = saved.get(name);
    const busy = scene.items?.some(i => {
      const a = i.attach?.[0] ?? i.at;
      return a?.actor === state.actor && ((state.hand && state.hand === a.hand) || (state.mount && state.mount === a.mount));
    });
    if (busy) throw new Error("Occupied slot for " + name);
    (scene.items ??= []).push(structuredClone(item));
  }
}

function inventory(scene, last, transfers, saved) {
  const items = structuredClone(last);
  const changes = [];
  for (const item of scene.items ?? []) {
    if (!item.name || !item.attach?.length) continue;
    const first = item.attach[0], end = item.attach.findLast(a => a.t <= scene.duration), old = last[item.name];
    if (!end) continue;
    if (old && old.id !== item.id) throw new Error("Changed prop identity " + item.name);
    saved.set(item.name,{ ...item,attach:[{...end,t:0,blend:0}] });
    if (old?.actor && old.actor !== first.actor && !transfers?.[item.name])
      throw new Error("Unexplained owner change " + item.name);
    if (old && transfers?.[item.name]) changes.push({ item:item.name, reason:transfers[item.name] });
    items[item.name] = { id:item.id, actor:end.actor ?? null, mode:end.mode, hand:end.hand, mount:end.mount, pos:end.pos };
  }
  return { items, changes };
}

// Only registered names travel. Local extra IDs are re-used by the compiler in every room.
export function carryCharacters(stages, roster, entries, cues = []) {
  const byLine = new Map(entries.map(e => [e.id,e]));
  const people = Object.create(null), reports = [], pending = new Set(cues), saved = new Map();
  let items = {};
  for (const { scene,cast,changes = {},transfers } of stages) {
    const { lines,from,scene:number } = scene.compiled;
    const present = roster.filter(id => cast.actors[id] && scene.actors[id]);
    const progression = scene.compiled.wardrobeProgression;
    const savedLook = progression?.isolated ? structuredClone(people) : null;
    for (const id of present)
      people[id] = enterWardrobe(cast.actors[id],people[id],changes[id],progression,id);
    const before = structuredClone(people), events = [];
    const local = cues.filter(e => lines.includes(e.line)).map(e => {
      const line = byLine.get(e.line);
      const t = +((line?.start ?? NaN) - from + (e.delay ?? 0)).toFixed(3);
      if (line?.scene !== number || !(t >= 0 && t < scene.duration)) throw new Error("Bad cue " + e.line);
      return { e,t };
    }).sort((a,b) => a.t-b.t);
    for (const {e,t} of local) {
      if (!pending.delete(e)) throw new Error("Duplicate scene for " + e.line);
      for (const id of e.who) {
        if (!present.includes(id)) throw new Error("Absent witness " + id);
        perform(scene.actors[id],people[id],e,t,scene.duration);
      }
      events.push({ ...e,t });
    }
    for (const id of present) {
      const cfg = cast.actors[id];
      const wardrobe = (cfg.wardrobeEvents ?? []).filter(e => e.at <= scene.duration).map(e => ({ ...e,scene:0 }));
      const exit = sceneClothes(cfg,wardrobe,1);
      people[id].look = visibleLook(exit);
      people[id].damage = exit.clothingDamage ?? 0;
    }
    restoreCarried(scene,present,items,saved,transfers);
    const result = inventory(scene,items,transfers,saved);
    reports.push({ number,present,before,events,after:structuredClone(people),
      carriedIn:items,carriedOut:result.items,transfers:result.changes });
    if (savedLook) for (const {actor,key} of progression.losses) {
      if (!people[actor]) continue;
      if (savedLook[actor] && key in savedLook[actor].look) people[actor].look[key] = savedLook[actor].look[key];
      else delete people[actor].look[key];
    }
    items = result.items;
  }
  if (pending.size) throw new Error("Missing continuity cue " + [...pending][0].line);
  return reports;
}
