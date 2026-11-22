// Builds full image prompts from channel style + world + segment + scene + cast + shot,
// and the "reference images" preamble that tells the model what each ref is for.
import path from "node:path";
import { CHANNEL_DIR, readJson } from "./common.mjs";

export const style = readJson(path.join(CHANNEL_DIR, "style", "style.json"));

// Edit-mode models tend to copy whatever is in a reference. Every ref therefore gets a role.
export const STYLE_REF_NOTE =
  "The reference image is a DRAWING-STYLE reference only: match its line weight, head and eye design, shading and color treatment. Create a completely new image — do not copy its people, objects, background, layout or composition.";

const ROLE_TEXT = {
  character: (r) => `shows ${r.name}. Draw this exact character: same face shape, hair, eye design, body proportions and outfit colors (only change clothes if the scene says so). Ignore its plain background and its poses.`,
  creature: (r) => `is the design sheet for ${r.name}. Draw them with exactly this design. Ignore its plain background and layout.`,
  // owner 2026-10-17: a close shot drawn from a wide location ref kept the wide background and inflated the people
  location: (r) => `shows the location "${r.name}" from another camera. Use it ONLY to keep the same place: architecture, materials, props and colors. Do NOT copy its framing: the camera has moved to the position described below. When the new shot is closer, show only the part of the place around the action, with walls, doors and furniture enlarged by exactly the same amount as the people — people and objects keep their real-life size relative to each other (a doorway is a little taller than a standing person).`,
  style: () => "is a DRAWING-STYLE reference only: match line weight, head and eye design, shading and color. Do not copy its people, objects, background or composition.",
  // a flat-shaded 3-D block-out of the set from the floor plan (pipeline/h2/blockout.py; H2-E035 layout rebuild 2026-11-18)
  layout: () => "is a rough grey 3-D LAYOUT BLOCK-OUT of THIS EXACT CAMERA, built to scale from the floor plan. Copy its camera position, height, angle, lens and horizon exactly, and put every object exactly where its block is, at the block's size and shape (a white slab = a table, a white drum = a round table, a brown block = a stage or counter, a dark slab = a screen or a door, blue = glass, orange lines = straps). Replace every flat block with the fully painted real object described below; ignore its flat colours, hard outlines and plain surfaces.",
  // same camera, next moment: the reference IS this shot a little earlier
  plate: () => "is THIS SAME SHOT a few moments earlier. Keep exactly the same camera position, angle, lens, framing, architecture, furniture and lighting; change only what the scene text below describes (poses, new or moved objects, time of day, weather).",
};

/** refs: [{path, role: character|creature|location|style|plate, name}] */
export function refPreamble(refs) {
  if (!refs.length) return "";
  const parts = refs.map((r, i) => `Reference image ${i + 1} ${ROLE_TEXT[r.role](r)}`);
  return `${parts.join(" ")} Generate a brand-new illustration of the scene below; never paste or collage the reference images.`;
}

function castLine(c, segment) {
  const wardrobe = c.wardrobe_by_segment?.[String(segment)];
  return `${c.name}: ${c.look}${wardrobe ? ` Now wearing: ${wardrobe}.` : ""}`;
}

// v5 scripts: segments are story parts (5 per video), not the old Cold open … Year 1 phases, so the segment moods
// would put a "one year later" settlement into Day 30. The moment comes from the scene instead: its Situation Bar
// (day + clock → light) plus the planner's scenes[k].mood. The scorecard portrait keeps its style mood (segment 6 in
// 5-part videos, 11 in one-video stories — keyed by the shot's layout, not the segment number, so Part 6 keeps its light).
function lightAt(hhmm) {
  const h = Number(String(hhmm || "").split(":")[0]);
  if (!Number.isFinite(h)) return "";
  if (h >= 5 && h < 7) return "first grey-blue dawn light, low sun or none yet";
  if (h >= 7 && h < 11) return "clear morning daylight";
  if (h >= 11 && h < 16) return "hard bright midday / afternoon light";
  if (h >= 16 && h < 19) return "late-afternoon light turning warm";
  if (h >= 19 && h < 21) return "dusk, fading orange-blue light";
  return "night: dark, lit only by torches, moonlight or distant lamps";
}
export function v5Moment(shot, scene) {
  if (shot.layout === "scorecard") return style.segments["6"]?.mood || "";
  const m = String(scene.bar || "").match(/DAY\s+(\d+)\s*·\s*(\d{1,2}:\d{2})/i);
  // shot.time ("05:50") overrides the scene clock for a line that jumps ahead ("That night…", "At dawn…")
  const clock = shot.time || m?.[2];
  const when = m ? `Day ${m[1]} of the outbreak, ${clock} — ${lightAt(clock)}.` : "";
  return [when, scene.mood || ""].filter(Boolean).join(" ");
}

/**
 * shot: shots.json entry; ctx: {world, castMeta, scenes, refs, v5}
 */
export function buildShotPrompt(shot, { world, castMeta = {}, scenes = {}, refs = [], v5 = false }) {
  const w = style.worlds[world];
  const scene0 = scenes[String(shot.scene)] || {};
  const seg = v5 ? { mood: v5Moment(shot, scene0) } : style.segments[String(shot.segment)];
  const scene = scenes[String(shot.scene)] || {};
  const castIds = shot.cast || [];
  const cast = castIds.map((id) => {
    if (!castMeta[id]) throw new Error(`${shot.id}: unknown cast id "${id}" (define it in cast.json)`);
    return castLine(castMeta[id], shot.segment);
  });
  const framing = shot.shot_type ? style.shot_vocabulary[shot.shot_type] || shot.shot_type : "";
  return [
    refPreamble(refs),
    style.prefix,
    w ? w.look : "",
    seg?.mood ? `Moment: ${seg.mood}` : "",
    // shot.location overrides the scene location for cutaways/exteriors ("" = none)
    (shot.location ?? scene.location) ? `Location: ${shot.location ?? scene.location}` : "",
    cast.length ? `Characters in this image — ${cast.join(" | ")}` : "No main characters in this image.",
    framing ? `Framing: ${framing}.` : "",
    // closer than its location reference: say that the camera moved in, so the room scales with the people
    refs.some((r) => r.role === "location") && ["close", "detail", "medium", "two", "over", "low"].includes(shot.shot_type) ? "Camera position: much closer to the action than in the location reference — only a small part of that place is visible behind the people, seen bigger and from the new angle, in the same real-life proportion to them." : "",
    `Scene: ${shot.prompt}`,
    shot.bubble ? style.suffix_allow_bubble : style.suffix,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildCharacterSheetPrompt(c, world, hasStyleRef) {
  const w = style.worlds[world];
  return [
    hasStyleRef ? refPreamble([{ role: "style" }]) : "",
    style.prefix,
    `Character: ${c.name}. ${c.look}`,
    "Headwear and accessories exactly as described, clean, as on an ordinary day before anything went wrong; the stick body itself wears nothing.",
    style.character_sheet,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Small flat icon for data cards (status rows, rule cards). Drawn on the card's paper color. */
export function buildIconPrompt(desc) {
  return [style.icon?.prefix || "Single flat cartoon icon, bold even black outlines, flat colors with one soft shade.", `Icon: ${desc}.`, style.icon?.suffix || "Centered on a plain warm off-white background (#F2EEE3), generous empty margin, no shadow on the ground, no text, no letters, no numbers, no border, no frame."].join("\n");
}
