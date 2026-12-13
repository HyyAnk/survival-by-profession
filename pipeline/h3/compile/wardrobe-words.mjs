// Only explicit role / clothing phrases. Location defaults are resolved separately.
const words = [
  [/\b(patient gowns?|hospital gowns?|patients?)\b/, "patient"],
  [/\b(doctors?|physicians?|lab coats?|white coats?)\b/, "doctor"],
  [/\b(paramedics?|medical technicians?|medics?)\b/, "medic"],
  [/\b(nurses?|scrubs|nursing uniforms?)\b/, "nurse"],
  [/\b(turnout|bunker gear|fire ?fighters?|firem[ae]n|fire crews?)\b/, "fireCrew"],
  [/\b(station uniform|fire duty|duty uniform)\b/, "duty"],
  [/\b(office skirts?|pencil skirts?|skirt suits?)\b/, "blouse"],
  [/\b(business suit|business suits|executives?)\b/, "executive"],
  [/\b(office shirts?|office workers?|dress shirts?)\b/, "office"],
  [/\b(polos?|polo shirts?)\b/, "polo"],
  [/\b(p[ay]jamas?|pjs)\b/, "pajamas"],
  [/\b(bathrobes?|housecoats?)\b/, "housecoat"],
  [/\b(cleaners?|janitors?)\b/, "cleaner"],
  [/\b(security guards?)\b/, "security"],
];
export function outfitFromWords(text) {
  return words.find(([pattern])=>pattern.test(String(text).toLowerCase()))?.[1];
}
