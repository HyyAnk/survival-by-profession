import { isDeepStrictEqual } from "node:util";
import { HEADWEAR, REMOVABLE } from "../../../channel/h3/engine/wardrobe-accessories.js";
import { outfitLook, OUTFITS } from "../../../channel/h3/engine/wardrobe.js";
import { hatErrors } from "../../../channel/h3/engine/hat-cue.js";
import { hatCoverage } from "./film-view.mjs";
import { HAT_REVIEW_SECONDS } from "./wardrobe-progression.mjs";
import { protectionNeeded } from "./wardrobe-cues.mjs";

const head = cfg => HEADWEAR.filter(k => cfg[k]);
const isolated = scene => scene.compiled?.isolatedWardrobe || scene.compiled?.wardrobeProgression?.isolated ||
  ["memory","recap"].includes(scene.look);
const lostAt = (events, number) => events.filter(e => e.scene < number || (e.scene === number && !e.at))
  .flatMap(e => e.lose ?? []);

// Preserve intended entry and timed losses before later passes modify the live cast.
// A standalone Part needs the source take's landing even when the wearer is absent.
export function accessoryPlan({scene,cast,people,room,changes = {},trackRooms}) {
  const number = scene.compiled.scene;
  const automatic = isolated(scene) ? [] : scene.compiled.wardrobeProgression?.losses ?? [];
  const actors = {};
  for (const {id,char} of people) {
    if (!char || char.role === "extras" || !cast.actors[id]) continue;
    const cfg = outfitLook(cast.actors[id]);
    const lost = [...new Set([...lostAt(char.wardrobeEvents ?? [],number),
      ...automatic.filter(d => d.actor === id).map(d => d.key)])];
    const hat = head(cfg)[0];
    const timed = losses(cfg);
    if (!trackRooms && !hat && !lost.length && !timed.length && !changes[id]?.outfit) continue;
    actors[id] = {hat:hat ?? null,lost,timed,...(changes[id]?.outfit ? {outfit:true} : {})};
    if (hat || lost.some(k => HEADWEAR.includes(k))) {
      actors[id].look = {hair:cfg.hair ?? null,hairColor:cfg.hairColor ?? null,glasses:cfg.glasses ?? null};
      if (hat) actors[id].look[hat] = cfg[hat];
    }
  }
  if (!trackRooms && !Object.keys(actors).length && !scene.hatMotions?.length) return;
  return {room,actors,hats:structuredClone(scene.hatMotions ?? [])};
}

function losses(cfg) {
  return (cfg.wardrobeEvents ?? []).flatMap(e => (e.lose ?? []).map(key => ({key,at:e.at ?? 0})));
}

function checkEntry(id, expected, cfg, duration, errors) {
  if (!cfg) return errors.push("[WARDROBE_ENTRY] Missing cast member "+id);
  const hats = head(cfg);
  if (hats.length > 1 || (hats[0] ?? null) !== expected.hat)
    errors.push("[WARDROBE_ENTRY] "+id+" expected "+(expected.hat ?? "no hat")+", found "+(hats.join(", ") || "none"));
  for (const [key,value] of Object.entries(expected.look ?? {})) {
    if ((cfg[key] ?? null) !== value) errors.push("[WARDROBE_LOOK] "+id+" changed "+key+" after staging");
  }
  for (const key of expected.lost) {
    if (cfg[key]) errors.push("[WARDROBE_RETURN] "+id+" · lost "+key+" reappeared");
  }
  const actual = losses(cfg);
  if (!isDeepStrictEqual(actual,expected.timed)) errors.push("[WARDROBE_TIME] "+id+" lost a different accessory or at a different time");
  for (const {key,at} of actual) {
    if (!REMOVABLE.includes(key) || !Number.isFinite(at) || at < 0 || at > duration ||
        (HEADWEAR.includes(key) && !cfg[key])) errors.push("[WARDROBE_TIME] "+id+" invalid loss of "+key+" at "+at+"s");
  }
}

// Recompute from the files being packaged. A saved pass flag is never evidence.
export function accessoryErrors(scene, cast) {
  const errors = hatErrors(scene,cast).map(e => "[HAT_MOTION] "+e);
  const plan = scene.compiled?.accessoryPlan;
  if (!plan) {
    if (scene.compiled?.filmQA?.accessories) errors.push("[WARDROBE_ENTRY] Missing compiled accessory plan");
    return errors;
  }
  if (!plan.actors || typeof plan.actors !== "object" || Array.isArray(plan.actors) || !Array.isArray(plan.hats))
    return [...errors,"[WARDROBE_ENTRY] Invalid accessory plan"];
  for (const [id,expected] of Object.entries(plan.actors)) {
    const cfg = cast.get(id);
    if (!Array.isArray(expected?.lost) || !Array.isArray(expected.timed) || !scene.actors?.[id] ||
        (cfg?.outfit != null && !Object.hasOwn(OUTFITS,cfg.outfit)) ||
        (cfg?.wardrobeEvents != null && (!Array.isArray(cfg.wardrobeEvents) ||
          cfg.wardrobeEvents.some(e => !e || (e.lose != null && !Array.isArray(e.lose)))))) {
      errors.push("[WARDROBE_ENTRY] Invalid wardrobe events for "+id);
      continue;
    }
    checkEntry(id,expected,cfg && outfitLook(cfg),scene.duration,errors);
  }
  if (Array.isArray(scene.hatMotions ?? [])) {
    const actual = new Map((scene.hatMotions ?? []).map(h => [h?.id,h]));
    for (const hat of plan.hats) {
      if (!hat?.id || !isDeepStrictEqual(actual.get(hat.id),hat))
        errors.push("[HAT_PLACEMENT] Missing or altered hat "+hat?.id+" in scene "+scene.compiled.scene);
      actual.delete(hat?.id);
    }
    for (const id of actual.keys()) errors.push("[HAT_PLACEMENT] Unplanned hat "+id);
  }
  return errors;
}

export function coverageNotes(coverage) {
  const notes = [];
  for (const c of coverage) {
    if (!c.ok) notes.push({code:"HAT_COVERAGE",actor:c.actor,key:c.key,line:c.line,at:c.at,shot:c.shot,
      what:"[HAT_COVERAGE] "+c.actor+" · "+c.key+" · shot "+c.shot+" · "+c.at+"s · head visible in "+
        c.visible+"/"+c.samples+" samples. Review the framing at release."});
  }
  return notes;
}

function protectionNotes(plan,source,people) {
  if (!source || !plan) return [];
  const notes = [];
  for (const person of people) {
    const entry = plan.actors[person.id];
    if (!entry || person.zombie) continue;
    const key = [...entry.lost,...entry.timed.map(e => e.key)].find(k => k === "helmet" || k === "hardhat");
    if (!key || !protectionNeeded({scene:source,person})) continue;
    notes.push({code:"HAT_PROTECTION",actor:person.id,key,
      what:"[HAT_PROTECTION] "+person.id+" · "+key+" · Check the scripted loss against the hazard in this scene."});
  }
  return notes;
}

export function auditAccessories({scene,cast,world,sim,decisions,history,review,source,people}) {
  const plan = scene.compiled.accessoryPlan;
  const actors = new Map(Object.entries(cast.actors));
  const errors = accessoryErrors(scene,actors);
  const continuityErrors = errors.length ? [] : history(scene,actors);
  errors.push(...continuityErrors);
  const coverage = errors.length ? [] : hatCoverage(scene,cast,world,sim);
  const notes = [...review,...coverageNotes(coverage),...protectionNotes(plan,source,people)];
  for (const d of decisions) {
    if (!d.review || d.scene !== scene.compiled.scene) continue;
    notes.push({code:"HAT_DURATION",actor:d.actor,key:d.key,what:"[HAT_DURATION] "+d.actor+" · "+d.key+" · "+HAT_REVIEW_SECONDS+"s or more · "+d.reason+
      ". Check whether the hat is still useful or scripted before choosing a cut."});
  }
  if (!plan && !errors.length && !notes.length) return;
  return {actors:Object.keys(plan?.actors ?? {}).length,hats:plan?.hats.length ?? 0,
    errors,...(continuityErrors.length ? {continuityErrors} : {}),review:notes,coverage,
    status:errors.length ? "blocked" : notes.length ? "review" : "pass"};
}

// One history per compile or composition. A skipped source or a flashback has no
// authority over the next main-line entry. A declared outfit starts a new look.
export function accessoryHistory() {
  const missing = new Map(), wornHats = new Map(), floors = new Map();
  return (scene, cast) => {
    const plan = scene.compiled?.accessoryPlan;
    if (!plan || isolated(scene)) return [];
    const errors = [];
    for (const [id,entry] of Object.entries(plan.actors)) {
      if (entry.outfit) {
        missing.delete(id);
        wornHats.delete(id);
      }
      const cfg = cast.get(id);
      if (!cfg) continue;
      const worn = outfitLook(cfg);
      const previous = wornHats.get(id);
      if (previous && !entry.lost.includes(previous) && !worn[previous])
        errors.push("[WARDROBE_ENTRY] "+id+" lost "+previous+" without a cue or declared change");
      const hat = head(worn)[0];
      if (hat && !entry.timed.some(e => e.key === hat)) wornHats.set(id,hat);
      else wornHats.delete(id);
      for (const key of missing.get(id) ?? []) {
        if (worn[key]) errors.push("[WARDROBE_RETURN] "+id+" regained "+key+" without a wardrobe change");
      }
      missing.set(id,new Set([...(missing.get(id) ?? []),...entry.lost,...entry.timed.map(e => e.key)]));
    }
    const hats = scene.hatMotions ?? [];
    for (const [id,prior] of floors) {
      if (prior.room === plan.room && !hats.some(h => h.id === id))
        errors.push("[HAT_ROOM] Missing "+id+" on return to the room");
    }
    for (const h of hats) {
      const {id,key,mode,side,land,yaw,look} = h;
      const state = {room:plan.room,key,mode,side,land,yaw,look,floor:h.floor ?? null};
      const prior = floors.get(id);
      if (prior && (!h.resting || !isDeepStrictEqual(state,prior)))
        errors.push("[HAT_ROOM] "+id+" moved room, changed appearance or landed twice");
      else if (!prior) floors.set(id,structuredClone(state));
    }
    return errors;
  };
}
