import wardrobe from "../../../channel/h3/wardrobe.json" with { type: "json" };
import { OUTFITS, TOPS } from "../../../channel/h3/engine/wardrobe.js";
import { outfitFromWords } from "./wardrobe-words.mjs";

const jobs = new Map(wardrobe.jobs.map(job => [job.label.toLowerCase(), job.cast]));
const mainDye = look => look?.[TOPS.find(key => look?.[key])];
const stripe = /\byellow[ -]+(?:reflective[ -]+)?(?:stripes?|bands?|strips?|trim|piping)\b/i;

// Only identify a uniform if the description says the character is wearing one.
// A job title or hat alone must never add headwear or equipment.
export function uniformFor(job, look) {
  if (!/\buniforms?\b/i.test(look)) return;
  if (/\b(?:police|cop|sheriff|constable)\b/i.test(job)) return "duty";
  return outfitFromWords(job);
}

export function withoutYellowDetail(part) {
  return part.replace(stripe, "").replace(/\byellow (?:accents?|details?)\b/i, "").trim();
}

function yellow(dye) {
  if (typeof dye !== "string") return false;
  if (/^(?:yellow|gold|goldenrod)$/i.test(dye)) return true;
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(dye);
  if (!match) return false;
  const raw = match[1].length === 3 ? [...match[1]].map(c => c + c).join("") : match[1];
  const [r,g,b] = raw.match(/../g).map(v => parseInt(v, 16));
  const high = Math.max(r,g), chroma = high - b;
  // Yellow through amber and lime-yellow. Leave khaki, tan, cream and olive alone.
  return high >= 140 && chroma >= high * .38 && g - b >= chroma * .66 && r - b >= chroma * .75;
}

export function yellowGarments(look) {
  return [...TOPS, "vest", "apron"].filter(k => yellow(look[k]) && !(k === "shirt" && look.suit));
}

export function dressHero(keys, job, look) {
  const preset = OUTFITS[keys.outfit];
  const profession = jobs.get(String(job ?? "").replaceAll("_", " ").trim().toLowerCase());
  const palette = profession ?? OUTFITS[outfitFromWords(job)];
  for (const key of yellowGarments(keys)) {
    const choices = [preset?.[key], mainDye(preset), palette?.[key], mainDye(palette)];
    keys[key] = choices.find(dye => dye && !yellow(dye)) ?? "#3d4652";
    if (key === "shirt" && keys.trim === "scrubs" && preset?.trousers && yellow(keys.trousers)) keys.trousers = preset.trousers;
  }
  if (stripe.test(look) && mainDye(keys) && keys.trim !== "turnout") keys.yellowStripe = true;
  if (/\bpadded\b/i.test(look) && keys.outfit === "duty") keys.sleeves = "long";
}
