import { sceneClothes } from "../../../channel/h3/engine/wardrobe-state.js";
import { accessoryRoles } from "../../../channel/h3/engine/wardrobe-accessories.js";
import { castFromLook } from "./lexicon.mjs";
import { styleExtra } from "./cast-wardrobe.mjs";

// Index the whole episode before applying --parts or --scenes, including flashbacks.
// A generic extra's local id (dead1, nurse1…) is never an episode identity.
export function livingRoster(scenes, resolve, isDead) {
  const living = new Set(["you"]);
  for (const scene of scenes) {
    for (const { who, state } of scene.cast?.cast?.items ?? []) {
      if (isDead(state) || isDead(who)) continue;
      const id = resolve(who);
      if (id) living.add(id);
    }
  }
  return living;
}

export function castIdentity(person, living, scene = 0, heroJob, progression) {
  const { id, look, zombie, female, protagonist, handoffPalette: handoff } = person;
  const known = (person.char || protagonist) && living.has(id);
  const result = castFromLook(id, look, { female, protagonist, heroJob, zombie: zombie && !known, outfit: person.char?.outfit ?? person.outfit });
  const inherited = !look && !known && !person.char?.outfit && handoff?.look;
  const keys = { ...(inherited || result.keys) };
  styleExtra(person, keys);
  if (handoff && !known && !look && !person.char?.outfit) {
    if (!inherited && handoff.shirt && keys.shirt) keys.shirt = handoff.shirt;
    for (const key of ["trousers", "skin", "height"]) if (handoff[key] != null) keys[key] = handoff[key];
  }
  if (known && zombie) Object.assign(keys, { turned: true, clothingDamage: 0 });
  if (zombie) keys.zombie = true;
  keys.expr = zombie ? "dead_snarl" : id === "you" ? "focused" : "grim";
  if (person.char?.clothingDamage != null) keys.clothingDamage=person.char.clothingDamage;
  const events = person.char?.wardrobeEvents ?? [];
  const automatic = progression && !progression.isolated && person.char && person.char.role !== "extras"
    ? progression.losses.filter(d => d.actor === id).map(d => ({scene:d.scene, lose:[d.key]})) : [];
  const entry = sceneClothes(keys, automatic.length ? [...events, ...automatic] : events, scene);
  if (protagonist || (person.char && person.char.role !== "extras")) {
    const job = (protagonist && heroJob) || person.char?.who;
    const roles = accessoryRoles(entry, job, look);
    if (Object.keys(roles).length) entry.accessoryRoles = roles;
  }
  return { keys:entry, missed: result.missed };
}
