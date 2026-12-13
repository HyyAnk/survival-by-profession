import { wardrobeProfile, outfitAt } from "../../../channel/h3/engine/wardrobe-context.js";
import { outfitFromWords } from "./wardrobe-words.mjs";

export function wardrobeForGroup(group, category, room) {
  const outfit = outfitFromWords(group.look) ?? outfitFromWords(group.noun);
  if (outfit) return {outfit};
  if (group.look) return {};
  const wardrobe=wardrobeProfile(category,room);
  return wardrobe ? {wardrobe} : {};
}

export function wardrobeForPerson(p, category, room) {
  if (p.protagonist || p.handoffPalette?.look) return;
  if (p.look && /shirt|blouse|hoodie|jacket|coat|suit|dress|overalls|uniform|scrubs|gown|polo|pajamas/i.test(p.look)) return;
  const explicit = p.char?.outfit ?? outfitFromWords(p.char?.who || p.extraName || p.groupNoun);
  if (explicit || p.char || p.look) return explicit;
  return outfitAt(wardrobeProfile(category,room), p.groupNoun ?? p.id, p.groupIndex);
}
