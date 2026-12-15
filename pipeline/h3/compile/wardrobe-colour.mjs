import { Color, SRGBColorSpace } from "../../../channel/h3/vendor/three.module.js";
import { TOPS, outfitLook } from "../../../channel/h3/engine/wardrobe.js";
import { scriptedClothingColour } from "./lexicon.mjs";

// Relative lightness and saturation in display sRGB. Keep low values readable in shadow.
const reductions = {
  featured: [.12, .12], supporting: [.20, .25], crowd: [.30, .32], dead: [.35, .43],
};
const swatches = new Map(Object.entries({
  "#697758": "#46523d", "#83504c": "#603f3c", "#637f90": "#435966",
  "#8d805c": "#62573f", "#69586d": "#504456", "#63847a": "#405c54",
}));
const uniforms = new Set(["doctor", "nurse", "medic", "patient", "fireCrew", "fireCoat",
  "duty", "officer", "security", "cleaner", "maintenance"]);
const hsl = hex => /^#[0-9a-f]{6}$/i.test(hex) ? new Color(hex).getHSL({}, SRGBColorSpace) : null;
const hex = (h, s, l) => "#" + new Color().setHSL(h, s, l, SRGBColorSpace).getHexString();

export function garmentColour(look) {
  const cfg = outfitLook(look);
  return cfg[TOPS.find(key => cfg[key])];
}

export function toneDye(dye, role, hero) {
  const c = hsl(dye);
  if (!c || c.l <= .24) return dye;
  const ref = hsl(hero);
  const distance = ref ? Math.abs(c.h - ref.h) : 1;
  const similar = ref?.s > .15 && c.s > .10 && Math.min(distance, 1 - distance) < 32 / 360;
  const [light, saturation] = reductions[role];
  const picked = role === "crowd" && swatches.get(dye.toLowerCase());
  const base = picked ? hsl(picked) : {
    h: c.h, s: c.s * (1 - saturation), l: Math.min(c.l * (1 - light), .65 - light * .7),
  };
  return hex(base.h, base.s * (similar ? .74 : 1), Math.max(.24, base.l * (similar ? .87 : 1)));
}

// One extra correction at most, applied to an entire packaged take.
export function softenDye(dye) {
  const c = hsl(dye);
  return !c || c.l <= .24 ? dye : hex(c.h, Math.min(.30, c.s * .84), Math.max(.24, Math.min(.36, c.l * .84)));
}

function roleOf(p, look) {
  if (scriptedClothingColour(p.look) || p.handoffPalette || p.promotedFrom || p.char?.outfit ||
      uniforms.has(look.outfit ?? p.outfit)) return "locked";
  if (p.char && p.char.role !== "extras") return "featured";
  if (p.zombie) return "dead";
  return p.groupNoun || p.char?.role === "extras" ? "crowd" : "supporting";
}

// Store only the changed fields. Never alter skin, hair, face, identity or garment geometry.
function applyTone(look, role, hero, fields) {
  const changes = {};
  for (const key of fields) {
    const value = toneDye(look[key], role, hero);
    if (value !== look[key]) changes[key] = value;
  }
  return changes;
}

export function adjustableMember(m, group) {
  return !m.promoteActor && !m.actorLook && !uniforms.has(m.outfit) &&
    !group.members?.[m.localIdx]?.shirt && !group.palette?.shirts;
}

export function planColours({ people, cast, scene, world, sim }) {
  const hero = world.hero?.actor ?? "you";
  const reference = garmentColour(cast.actors[hero] ?? cast.actors.you ?? {});
  const report = { hero, reference, roles: {}, changed: 0, members: 0 };
  for (const p of people) {
    const look = cast.actors[p.id];
    if (!look || p.protagonist || p.id === "you" || p.id === hero) continue;
    const role = roleOf(p, look);
    report.roles[p.id] = role;
    if (role === "locked") continue;
    const dyes = applyTone(look, role, reference, [...TOPS, "trousers", "vest", "apron"]);
    if (Object.keys(dyes).length) {
      Object.assign(look, dyes);
      report.changed++;
    }
  }
  const groups = new Map((scene.crowds ?? []).map(g => [g.id, g]));
  for (const m of sim?.members ?? []) {
    const group = groups.get(m.crowdId);
    if (!adjustableMember(m, group)) continue;
    const fields = group.palette?.trousers || group.members?.[m.localIdx]?.trousers ? ["shirt"] : ["shirt", "trousers"];
    const dyes = applyTone(m, m.living ? "crowd" : "dead", reference, fields);
    if (Object.keys(dyes).length) {
      (group.wardrobeDyes ??= {})[m.localIdx] = dyes;
      report.members++;
    }
  }
  return report;
}
