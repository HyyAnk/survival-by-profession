import { HEADWEAR } from "../../../channel/h3/engine/wardrobe-accessories.js";

export function hatSourceScenes(decisions, roster) {
  const sources = new Set(decisions.filter(d => !d.cutOnly && HEADWEAR.includes(d.key) &&
    ["impact","scripted-removal"].includes(d.reason)).map(d => d.sourceScene));
  for (const person of roster.values()) {
    for (const e of person.wardrobeEvents ?? []) if (e.motion) sources.add(e.scene);
  }
  return sources;
}

// A landing is in set coordinates. Never transplant it to a different layout.
export function hatRoom(world, place, override) {
  if (override) return override;
  if (!world || !place) return null;
  return JSON.stringify([place,world.city?.layout,world.city?.origin,world.outdoor,
    Object.keys(world.rooms ?? {}).sort()]);
}

export function carryHats(rooms, room, scene) {
  if (!scene || !room || scene.look === "memory" || scene.compiled?.isolatedWardrobe ||
      scene.compiled?.wardrobeProgression?.isolated) return;
  const saved = rooms.get(room) ?? new Map();
  const declared = new Set((scene.hatMotions ?? []).map(c => c.id));
  for (const [id,hat] of saved) {
    if (!declared.has(id)) (scene.hatMotions ??= []).push(structuredClone(hat));
  }
  for (const cue of scene.hatMotions ?? []) {
    const {id,key,mode,side,land,yaw,floor,look} = cue;
    saved.set(id,structuredClone({id,key,mode,side,land,yaw,floor,look,resting:true}));
  }
  if (saved.size) rooms.set(room,saved);
}
