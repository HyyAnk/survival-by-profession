import { wardrobeProfile, outfitAt, extraHair, extraClothes } from "../../../channel/h3/engine/wardrobe-context.js";
import { outfitFromWords } from "./wardrobe-words.mjs";

function uniform(noun) {
  if (/\bguards?\b/i.test(noun)) return "security";
  if (/\bofficers?\b/i.test(noun)) return "duty";
}

export function wardrobeForGroup(group, category, room) {
  const outfit = outfitFromWords(group.look) ?? outfitFromWords(group.noun);
  if (outfit) return {outfit};
  if (group.look) return {};
  const role = group.living && uniform(group.noun);
  if (role) return { outfit: role };
  const wardrobe=wardrobeProfile(category,room) ?? (group.living ? "civilian" : null);
  return wardrobe ? {wardrobe} : {};
}

export function wardrobeForPerson(p, category, room) {
  if (p.protagonist || p.handoffPalette?.look) return;
  if (p.look && /shirt|blouse|hoodie|jacket|coat|suit|dress|overalls|uniform|scrubs|gown|polo|pajamas/i.test(p.look)) return;
  const explicit = p.char?.outfit ?? outfitFromWords(p.char?.who || p.extraName || p.groupNoun);
  if (explicit || p.char || p.look) return explicit;
  const role = !p.zombie && uniform(p.extraName ?? p.groupNoun);
  if (role) return role;
  const profile = wardrobeProfile(category,room) ?? (p.zombie ? null : "civilian");
  return outfitAt(profile, p.groupNoun ?? p.id, p.groupIndex);
}

export function styleExtra(person, keys) {
  if (person.zombie || person.protagonist || person.char || person.look || person.handoffPalette) return;
  const group = person.groupNoun ?? person.id;
  const index = person.groupIndex ?? 0;
  if (keys.hair) Object.assign(keys, extraHair(group, index));
  Object.assign(keys, extraClothes(person.outfit, group, index));
}
