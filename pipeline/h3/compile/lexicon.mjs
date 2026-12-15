// S3 compiler — words → engine names: a character's `look` → rig D cast keys, a narration verb → a motion-core clip.
// What a line asks for and the table does not have goes to the compile report's gaps (like Đ6 `needs`), never guessed silently.

import { outfitFromWords } from "./wardrobe-words.mjs";
import { dressHero, uniformFor, withoutYellowDetail } from "./hero-wardrobe.mjs";
import { postureStates, postureVerbs } from "./postures.mjs";
import { waterVerbs } from "./motion-context.mjs";
import { TOPS, OUTFITS, outfitLook } from "../../../channel/h3/engine/wardrobe.js";
import { completeZombieLook } from "../../../channel/h3/engine/zombie-looks.js";

const COLOURS = {
  navy: "#22304a", black: "#1a1c20", white: "#eef0f2", grey: "#7d8388", gray: "#7d8388", green: "#3b5a3a", olive: "#5b6236",
  brown: "#5a4030", tan: "#a8875f", beige: "#c8b89a", khaki: "#9a8f62", red: "#8a2a24", maroon: "#5c1f22", blue: "#2f4f7a",
  orange: "#c0642a", yellow: "#c9a63a", pink: "#c78a96", purple: "#5a3d6e", teal: "#2f6b6a", cream: "#e4dcc4", denim: "#3d5675",
};
const HAIR_COL = { dark: "#231e1b", black: "#141414", brown: "#4a3426", grey: "#9b9a94", gray: "#9b9a94", white: "#d6d4ce", blonde: "#c9b27a", "grey-blonde": "#c2bda8", red: "#7a3a22", auburn: "#7a3a22", silver: "#b6b8bc" };

const colourIn = (s, def) => {
  if (/\bdark[ -]blue\b/i.test(s)) return COLOURS.navy;
  for (const [k, v] of Object.entries(COLOURS)) if (new RegExp(`\\b${k}\\b`, "i").test(s)) return v;
  return def;
};

export function scriptedClothingColour(look) {
  return String(look ?? "").split(/[,;]|\band\b/i).some(part =>
    /shirt|blouse|hood|jacket|coat|suit|dress|overalls|uniform|scrubs|gown|polo|pajamas|trousers|jeans|pants|vest|apron|cardigan|jumpsuit|tee\b|\btop\b/i.test(part)
    && colourIn(part, null));
}
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

/** `look` text → rig D cast keys + the words it could not place. Never a beard on the protagonist (owner 2026-10-21). */
export function castFromLook(id, look, { female = false, protagonist = false, zombie = false, outfit = null, heroJob } = {}) {
  const out = {}, missed = [];
  if (protagonist) outfit ??= uniformFor(heroJob, look);
  const parts = String(look || "").split(/\s*[,;]\s*|\s+and\s+|\s+(?:with|carrying|holding|wearing)\s+(?=(?:an?\s+)?\w+\s+(?:stopwatch|watch|timer|radio|lanyard|badge|whistle)\b)/i).map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    const s = protagonist ? withoutYellowDetail(p.toLowerCase()) : p.toLowerCase();
    if (!s) continue;
    // Match the piece before the occupation. A helmet alone does not imply a turnout coat.
    if (/\b(chef(?:['’]s)? (?:hat|cap|toque)|toque(?: blanche)?)\b/.test(s)) {
      out.chefHat = colourIn(s, "#f4f1e7"); continue;
    }
    if (/\b(?:peaked cap|(?:police(?: officer)?|pilot|airline pilot|security guard)(?:['’]s)? (?:cap|hat))\b/.test(s)) {
      out.peakedCap = colourIn(s, "#1c2230"); continue;
    }
    if (/\b(?:fire ?fighter|fireman|fire)(?:['’]s)? (?:helmet|hard ?hat|hat)\b/.test(s)) {
      out.hardhat = colourIn(s, "#ac3624"); continue;
    }
    const profession = outfitFromWords(s);
    if (profession) {
      outfit = profession;
      const top = TOPS.find(k => OUTFITS[outfit][k]);
      const colour = colourIn(s, null);
      if (colour) {
        out[top] = colour;
        if (outfit === "nurse" || outfit === "medic") out.trousers = colour;
      }
      continue;
    }
    if (/hair|crop|buzz|bob|ponytail|bun|curl|braid|plait|bald|shaved head/.test(s)) {
      const style = /buzz|shaved/.test(s) ? "crop" : /swept|crop/.test(s) && /grey|blonde|silver/.test(s) ? "swept_crop" : /crop|short/.test(s) ? "crop" : /bob/.test(s) ? "bob" : /ponytail/.test(s) ? "ponytail" : /braid|plait/.test(s) ? "braid" : /curl/.test(s) ? "curly_bun" : /bun/.test(s) ? "curly_bun" : /long/.test(s) ? "long" : /messy|shaggy/.test(s) ? "shaggy" : /bald/.test(s) ? null : "crop";
      if (style || zombie || /bald/.test(s)) out.hair = zombie && /buzz|shaved/.test(s) ? "buzz" : style;
      const col = Object.keys(HAIR_COL).sort((a, b) => b.length - a.length).find((k) => s.includes(k));
      if (col) out.hairColor = HAIR_COL[col];
      continue;
    }
    if (/beard|stubble|moustache|mustache/.test(s)) { if (!protagonist) out.beard = colourIn(s, "#3a2e26"); continue; }
    if (/overalls|jumpsuit|coverall/.test(s)) { out.overalls = colourIn(s, "#22304a"); continue; }
    if (/body armour|body armor|stab vest|vest|armour|armor/.test(s)) { out.vest = colourIn(s, "#1a2026"); continue; }
    if (/hoodie|hooded/.test(s)) { out.hoodie = colourIn(s, "#6b7178"); continue; }
    if (/cardigan|coat|jacket|parka|anorak|blazer/.test(s)) { out.coat = colourIn(s, "#5a4030"); continue; }
    if (/suit/.test(s)) { out.suit = colourIn(s, "#2a2d33"); continue; }
    if (/dress/.test(s)) { out.dress = colourIn(s, "#5a3d6e"); continue; }
    if (/apron/.test(s)) { out.apron = colourIn(s, "#d8d2c4"); continue; }
    if (/tie\b/.test(s)) { out.tie = colourIn(s, "#1c1e22"); continue; }
    if (/\b(?:(?:t-|sweat|under|over)?shirts?|blouses?|tees?|tops?|uniforms?|scrubs)\b/.test(s)) {
      const key = outfit && /\buniforms?\b/.test(s) ? TOPS.find(k => OUTFITS[outfit]?.[k]) : "shirt";
      if (key) out[key] = colourIn(s, OUTFITS[outfit]?.[key] ?? "#c9c6bd");
      continue;
    }
    if (/trousers|jeans|pants|slacks/.test(s)) { out.trousers = colourIn(s, /jeans/.test(s) ? "#3d5675" : "#2a2d33"); continue; }
    if (/helmet/.test(s)) { out.helmet = colourIn(s, "#1d2329"); continue; }
    if (/hard ?hat/.test(s)) { out.hardhat = colourIn(s, "#d9a83a"); continue; }
    if (/beanie|woolly hat/.test(s)) { out.beanie = colourIn(s, "#3a4a5a"); continue; }
    if (/\bcap\b/.test(s)) { out.cap = colourIn(s, "#2f4f7a"); continue; }
    if (/glasses|spectacles/.test(s)) { out.glasses = true; continue; }
    if (/lanyard/.test(s)) { out.lanyard = colourIn(s, "#2f4f7a"); continue; }
    if (/scarf/.test(s)) { out.scarf = colourIn(s, "#8a2a24"); continue; }
    if (/backpack|rucksack/.test(s)) { out.backpack = colourIn(s, "#3b5a3a"); continue; }
    missed.push(p);
  }
  if (outfit) Object.assign(out, outfitLook({outfit,...out}));
  if (protagonist) dressHero(out, heroJob, look);
  if (zombie) return { keys: completeZombieLook(id, out, female), missed };
  if (!outfit && !out.shirt && !out.overalls && !out.hoodie && !out.suit && !out.dress) out.shirt = "#3d4652";
  if (!("hair" in out)) {
    // women get hair even when the look omits it (owner 2026-10-17); everyone else a short crop
    out.hair = female ? ["bob", "ponytail", "curly_bun", "braid"][Math.floor(hash(id) * 4)] : "crop";
  }
  if (out.hair && !out.hairColor) out.hairColor = ["#231e1b", "#3a2a20", "#4a3426", "#1c1c1e"][Math.floor(hash(id + "h") * 4)];
  out.height = Math.round((0.95 + hash(id + "z") * 0.07) * 100) / 100;
  return { keys: out, missed };
}

/** Number words in a % CAST group ("three officers", "sixty prisoners", "twenty-four infected", "12 dead"). */
const ONES = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, dozen: 12 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
const NUM = { ...ONES, ...TENS };
export function groupCount(who) {
  const s = String(who).toLowerCase().trim();
  const mc = s.match(/^([a-z]+)[-\s]([a-z]+)\s+(.+)$/);
  if (mc && TENS[mc[1]] && ONES[mc[2]] && ONES[mc[2]] < 10) {
    return { n: TENS[mc[1]] + ONES[mc[2]], noun: mc[3].replace(/\s*\(.*$/, "").trim() };
  }
  const m = s.match(/^(\d+|[a-z]+)\s+(.+)$/);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUM[m[1]];
  if (!n || n < 2) return null;
  return { n, noun: m[2].replace(/\s*\(.*$/, "").trim() };
}

// One verb → what the motion core plays. `full` = a full-body clip (lower track), `upper` = upper-body layer, `move` = travel.
// `needs` = the clip / item it really wants (the gap is reported). Ordered: the first match wins.
export const VERBS = [
  ...postureVerbs,
  ...waterVerbs,
  { re: /\b(climbs?|scrambles?|goes|heads?)\s+down\b.*\b(ladder|rungs?)\b/, traversal: "ladder_down" },
  { re: /\b(climbs?|scrambles?)\b.*\b(ladder|rungs?)\b/, traversal: "ladder_up" },
  { re: /\b(rappels?|slides?|climbs?\s+down)\b.*\b(rope|cable)\b/, traversal: "rope_down" },
  { re: /\b(climbs?|hauls?)\b.*\b(rope|cable)\b/, traversal: "rope_up" },
  { re: /\b(goes|walks?|runs?|climbs?|heads?|rushes?|charges?)\s+up\b.*\b(stairs?|steps?|stairway|stairwell)\b/, traversal: "stairs_up" },
  { re: /\b(goes|walks?|runs?|climbs?|heads?|rushes?|descends?)\s+down\b.*\b(stairs?|steps?|stairway|stairwell)\b/, traversal: "stairs_down" },
  { re: /\b(climbs?|scrambles?)\s+(over\s+)?(the\s+)?(chain-?link\s+)?fence\b/, traversal: "climb_fence" },
  { re: /\b(vaults?|leaps?\s+over|hops?\s+over)\b/, traversal: "vault" },
  { re: /\b(climbs?|scrambles?)\s+(up|onto)\s+(the\s+)?(wall|roof|ledge|parapet)\b/, traversal: "wall_climb" },
  { re: /\b(mantles?|pulls?\s+(yourself|himself|herself)\s+up\s+onto)\b/, traversal: "mantle" },
  { re: /\b(jumps?|leaps?)\s+(across|over)\b/, traversal: "jump_across" },
  { re: /\b(jumps?|hops?)\s+(up|onto)\b/, traversal: "jump_up" },
  { re: /\b(jumps?|drops?|steps?)\s+(down|off)\b/, traversal: "jump_down" },
  { re: /\b(crawls?)\b/, traversal: "crawl_hands_knees" },
  { re: /\b(wades?)\b/, traversal: "wade" },
  { re: /\b(balances?)\b/, traversal: "balance_walk" },
  // ---------- Wave 7 survival life kit (rows 50–58; ordered before generic verbs like walk / look_far / sit_chair) ----------
  // Row 50: search furniture
  { re: /\b(?:takes?|retrieves?|pulls?|lifts?|gets?)\b.*\b(?:from|out of)\b.*\bdrawer\b/i, survival: "take_drawer" },
  { re: /\b(?:takes?|retrieves?|pulls?|lifts?|gets?)\b.*\b(?:from|out of)\b.*\b(?:cabinet|cupboard|wardrobe|locker|fridge)\b/i, survival: "take_braced" },
  { re: /\b(checks?|looks?|peers?|peeks?|reach(?:es)?|sweeps?)\s+(?:under|underneath|beneath)\b.*\b(bed|desk|table|sofa|couch|cabinet|bunk)\b/i, survival: "check_under" },
  { re: /\b(opens?|pulls?\s+open|slides?\s+open)\b.*\b(bottom|low|lower)\s+drawer\b/i, survival: "open_drawer_low" },
  { re: /\b(opens?|pulls?\s+open|slides?\s+open)\b.*\b(top|high|upper|filing\s+cabinet)\s+drawer\b|\b(opens?|pulls?\s+open)\b.*\bfiling\s+cabinet\b/i, survival: "open_drawer_high" },
  { re: /\b(opens?|pulls?\s+open|slides?\s+open)\b.*\bdrawer\b/i, survival: "open_drawer_mid" },
  { re: /\b(shuts?|closes?|push(?:es)?\s+shut|bumps?\s+shut|nudges?\s+shut)\b.*\b(hip|knee)\b.*\bdrawer\b|\b(shuts?|closes?|push(?:es)?\s+shut|bumps?\s+shut|nudges?\s+shut)\b.*\bdrawer\b.*\b(hip|knee)\b|\b(hip[- ]?bumps?|nudges?)\b.*\bdrawer\b.*\b(shut|closed)\b/i, survival: "shut_drawer_hip" },
  { re: /\b(shuts?|closes?|push(?:es)?\s+shut|slides?\s+shut)\b.*\bdrawer\b/i, survival: "shut_drawer" },
  { re: /\b(rummages?|digs?|rifles?|sifts?|search(?:es)?)\b.*\bdrawer\b/i, survival: "rummage_drawer" },
  { re: /\b(opens?|pulls?\s+open|swings?\s+open|checks?|search(?:es)?)\b.*\b(fridge|refrigerator|freezer|cooler)\b/i, survival: "open_fridge" },
  { re: /\b(opens?|pulls?\s+open|swings?\s+open|unlocks?|checks?|search(?:es)?)\b.*\b(locker|safe|gun\s+locker|metal\s+locker)\b/i, survival: "open_locker" },
  { re: /\b(opens?|pulls?\s+open|swings?\s+open|checks?|search(?:es)?)\b.*\b(cabinet|cupboard|wardrobe|closet)\b/i, survival: "open_cabinet" },
  { re: /\b(search(?:es)?|scans?|checks?|reach(?:es)?\s+(?:up|onto|to)|grabs?|takes?|pulls?)\b.*\b(shel(?:f|ves)|bookcase|rack|aisle)\b/i, survival: "search_shelf" },
  // Row 51: search things
  { re: /\b(stuffs?|packs?|shoves?|tucks?|drops?|puts?)\b.*\b(?:into|in)\s+(?:the\s+|your\s+|his\s+|her\s+)?(bag|pack|backpack|rucksack|duffel|satchel|tote)\b/i, survival: "stuff_bag" },
  { re: /\b(slings?|shoulders?|puts?\s+on|hoists?|straps?\s+on)\b.*\b(bag|pack|backpack|rucksack|duffel|satchel)\b/i, survival: "bag_on" },
  { re: /\b(takes?\s+off|drops?|slips?\s+off|unslings?|sets?\s+down)\b.*\b(bag|pack|backpack|rucksack|duffel|satchel)\b/i, survival: "bag_off" },
  { re: /\b(rummages?|digs?|search(?:es)?|rifles?|sifts?)\b.*\b(bag|pack|backpack|rucksack|duffel|satchel|tote)\b/i, survival: "rummage_bag" },
  { re: /\b(reads?|checks?|squints?\s+at|turns?|inspects?)\b.*\b(label|tin|can|jar|expiry|ingredients)\b/i, survival: "read_label" },
  { re: /\b(search(?:es)?|pats?\s+down|checks?|rifles?\s+through)\b.*\b(body|corpse|pockets?|dead\s+(?:man|woman|guard|officer|stranger))\b/i, survival: "search_body" },
  { re: /\b(counts?|sorts?|checks?)\b.*\b(rounds?|bullets?|shells?|ammo|ammunition|cartridges?)\b/i, survival: "count_rounds" },
  { re: /\b(counts?|lines?\s+up|tallies?|sorts?|checks?)\b.*\b(supplies|cans|rations|tins|bottles|food|jars|gear|inventory)\b/i, survival: "count_supplies" },
  // Row 52: fortify
  { re: /\b(holds?|press(?:es)?|lifts?|lines?\s+up|braces?)\b.*\b(board|plank|plywood|timber|slat)\b/i, survival: "hold_board" },
  { re: /\b(hammers?|nails?|drives?\s+(?:a\s+|the\s+)?nails?|pounds?\s+(?:a\s+|the\s+)?nails?)\b.*\b(high|top|overhead|above|upper|tiptoe)\b/i, survival: "hammer_nail_high" },
  { re: /\b(hammers?|nails?|drives?\s+(?:a\s+|the\s+)?nails?|pounds?\s+(?:a\s+|the\s+)?nails?|boards?\s+up|boards?\s+(?:the\s+|over\s+(?:the\s+)?)?(?:window|door|opening))\b/i, survival: "hammer_nail" },
  { re: /\b(wedges?|jams?|props?|shoves?)\s+(?:a\s+|the\s+)?chair\b.*\b(door|handle|knob|under)\b/i, survival: "wedge_chair" },
  { re: /\b(tips?|topples?|shoves?\s+over|push(?:es)?\s+over|knocks?\s+over|flips?)\b.*\b(cabinet|shelf|shelving|bookcase|wardrobe|desk|table|furniture|fridge|locker)\b/i, survival: "tip_furniture" },
  { re: /\b(stacks?|piles?|heaves?|lifts?)\b.*\b(chair|crate|box|table|desk|barricade|pile)\b/i, survival: "stack_lift" },
  { re: /\b(tests?|shoves?|push(?:es)?|checks?)\b.*\b(barricade|boards?|planks?|bracing)\b/i, survival: "test_barricade" },
  { re: /\b(peeks?|peers?|squints?|looks?)\s+(?:out\s+)?(?:through|between)\s+(?:the\s+)?(gap|slit|crack|boards?|planks?)\b/i, survival: "peek_gap" },
  // Wrist-specific actions take precedence over generic knot and bandage gestures.
  { re: /\b(?:un(?:hand)?cuffs?|unties?|cuts?\s+(?:loose|free)|frees?|(?:slices?|cuts?)\s+(?:the\s+)?(?:zip[- ]?ties?|rope|ties))\b/i, survival: "untie" },
  { re: /\b((?:hand)?cuff(?:s|ed)?|chains?|locks?|tethers?)\b.*\b(rail|pipe|bar|bed|radiator|fence|handle)\b/i, survival: "cuff_to_rail" },
  { re: /\b(?:is|are|stands?|stays?|waits?)\s+(?:already\s+)?(?:hand)?cuffed\b/i, survival: "bound_stand" },
  { re: /\b(?:handcuffs?|cuffs?)\s+(?:him|her|them|you|the|his|[a-z]+['’]s)\b|\b(?:ties?|binds?)\b.*\b(?:wrists|hands)\b/i, survival: "zip_tie_wrists" },
  // Row 53: chains & ties
  { re: /\b(wraps?|threads?|loops?|chains?|locks?|padlocks?)\b.*\b(chain|padlock)\b|\b(chains?)\s+(?:the\s+)?(?:door|doors|handles?|gate)\b/i, survival: "chain_handles" },
  { re: /\b(ties?|knots?|lash(?:es)?|binds?|loops?)\b.*\b(rope|cord|line|knot)\b/i, survival: "tie_rope" },
  { re: /\b(tapes?|wraps?|seals?|winds?)\b.*\b(duct\s+tape|tape)\b/i, survival: "tape_wrap" },
  // Row 54: food & fire
  { re: /\b(eats?|spoons?|scoops?|chews?)\b.*\b(can|tin|beans|soup|stew|rations|spoon|jar)\b/i, survival: "eat_can" },
  { re: /\b(eats?|chews?|gnaws?|bites?\s+(?:into|off))\b.*\b(bread|bars?|crackers?|rations?|biscuits?|jerky|apples?|food)\b/i, survival: "eat_hands" },
  { re: /\b(shares?|pass(?:es)?|hands?)\b.*\b(bottle|water|drink|canteen|flask)\b|\b(drinks?|sips?)\b.*\b(pass(?:es)?|hands?|shares?)\b/i, survival: "drink_share" },
  { re: /\b(drinks?|sips?|gulps?|uncaps?|swallows?)\b.*\b(bottle|water|canteen|flask|jug)\b|\btakes?\s+a\s+(sip|drink|gulp)\b/i, survival: "drink_bottle" },
  { re: /\b(cooks?|stirs?|simmers?|heats?|boils?|warms?)\b.*\b(pot|pan|stove|soup|stew|kettle|meal)\b/i, survival: "cook_stir" },
  { re: /\b(lights?|kindles?|ignites?)\b.*\b(lantern|lamp|candle)\b/i, survival: "light_lantern" },
  { re: /\b(lights?|flicks?|clicks?|snaps?\s+open)\b.*\b(lighter|zippo)\b/i, survival: "light_lighter" },
  { re: /\b(strikes?|lights?)\b.*\bmatch(es|stick)?\b/i, survival: "light_match" },
  // Row 55: rest & watch
  { re: /\b(lays?\s+out|unrolls?|spreads?\s+out|rolls?\s+out)\b.*\b(bedroll|sleeping\s+bag|blanket|mat)\b/i, survival: "bedroll_lay" },
  { re: /\b(sleeps?|dozes?|curls?\s+up|lies?\s+on\s+(?:your|his|her)\s+side)\b.*\b(side|curled)\b|\b(sleeps?|naps?)\s+on\s+(?:your|his|her)\s+side\b/i, survival: "sleep_side" },
  { re: /\b(sleeps?|naps?|dozes?|pass(?:es)?\s+out|drifts?\s+off)\b/i, survival: "sleep_back" },
  { re: /\b(jolts?|jerks?|snaps?|bolts?|starts?)\s+awake\b|\bwakes?\s+(?:up\s+)?(?:fast|suddenly|with\s+a\s+start|gasping)\b/i, survival: "wake_start" },
  { re: /\b(wakes?\s+up|stirs?\s+awake|sits?\s+up\s+slowly|blinks?\s+awake)\b/i, survival: "wake_slow" },
  { re: /\b(keeps?\s+watch|stands?\s+watch|sits?\s+(?:on|keeping)\s+watch|watch(?:es)?\s+the\s+door)\b/i, survival: "keep_watch_sit" },
  { re: /\b(looks?|peers?|peeks?|glances?|watch(?:es)?)\s+(?:out|through)\s+(?:the\s+)?window\b/i, survival: "look_out_window" },
  { re: /\b(rests?|buries?|drops?|holds?|puts?)\s+(?:your|his|her)\s+head\s+in\s+(?:your|his|her)\s+hands\b/i, survival: "rest_head_hands" },
  { re: /\b(tallies?|scratch(?:es)?|marks?|chalks?)\b.*\b(tally|mark|stroke|chalk|wall|days?)\b/i, survival: "tally_wall" },
  // Row 56: care & tools
  { re: /\b(bandages?|wraps?|binds?|dress(?:es)?)\b.*\b(?:rhona|kit|stranger|prisoner|him|her|them|his|her)\b/i, survival: "bandage_other" },
  { re: /\b(bandages?|wraps?|binds?|dress(?:es)?)\b.*\b(arm|forearm|wrist|wound|cut|bandage|gauze)\b/i, survival: "bandage_self" },
  { re: /\b(wash(?:es)?|splash(?:es)?|rinses?|wipes?)\b.*\b(face|eyes|forehead|cheeks)\b/i, survival: "wash_face" },
  { re: /\b(sharpens?|hones?|whets?)\b.*\b(blade|knife|axe|hatchet|machete|edge)\b/i, survival: "sharpen_blade" },
  { re: /\b(cleans?|wipes?|oils?|brush(?:es)?)\b.*\b(gun|pistol|rifle|shotgun|carbine|revolver|barrel|receiver)\b/i, survival: "clean_gun" },
  { re: /\b(writes?|jots?|logs?|scribbles?|records?)\b.*\b(notebook|logbook|journal|diary|pad|page|notes?)\b/i, survival: "write_notebook" },
  { re: /\b(reads?|stud(?:y|ies)|traces?|spreads?|checks?)\b.*\b(map|chart|blueprint|route)\b/i, survival: "read_map_table" },
  // Row 57: fine hands
  { re: /\b(types?|typing|taps?\s+(?:at|on)\s+(?:the\s+)?(?:keyboard|keys|pc|laptop|computer)|keys?\s+in)\b/i, survival: "type_keyboard" },
  { re: /\b(clicks?|double[- ]?clicks?|moves?\s+(?:the\s+)?mouse)\b/i, survival: "mouse_click" },
  { re: /\b(scrolls?|swipes?|taps?\s+(?:the|on\s+the)\s+(?:phone|screen))\b/i, survival: "scroll_phone" },
  { re: /\b(radios?|talks?\s+(?:on|into)\s+(?:the\s+)?(?:radio|walkie|handset)|keys?\s+(?:the\s+)?(?:mic|radio|walkie|ptt)|press(?:es)?\s+(?:the\s+)?(?:talk|ptt))\b/i, survival: "radio_talk" },
  { re: /\b(loads?|loading|thumbs?|press(?:es)?)\b.*\b(rounds?|bullets?|shells?|cartridges?)\s+(?:into\s+)?(?:the\s+|a\s+)?mag(azine)?\b|\bloads?\s+(?:a|the|each|one)?\s*mag(azine)?\b/i, survival: "load_magazine" },
  { re: /\b(hands?|fingers?) (?:shakes?|shaking|trembles?|trembling)\b|\bshake too hard\b/i, survival: "hand_tremble" },
  // Row 58: restraint + get-ups
  { re: /\b(zip[- ]?ties?|binds?|restrains?)\b|\bties?\b.*\b(wrists?|hands?|stranger|prisoner|survivor|him|her|them)\b/i, survival: "zip_tie_wrists" },
  { re: /\b(gets?|is|are|kneels?)\s+(zip[- ]?tied|bound|tied\s+up)\b/i, survival: "zip_tied" },
  { re: /\b(?:walks?|shuffles?)\b.*\b(?:hand)?cuffed\b/i, survival: "bound_walk" },
  { re: /\bsits?\b.*\b(?:hand)?cuffed\b/i, survival: "bound_sit" },
  { re: /\b(shuffles?|walks?|stumbles?|limps?)\b.*\b(bound|tied|zip[- ]?tied|wrists?)\b|\bbound\b.*\b(walks?|shuffles?)\b/i, survival: "bound_walk" },
  { re: /\b(sits?|slumps?)\b.*\b(bound|tied|zip[- ]?tied|wrists?)\b|\b(bound|tied)\b.*\b(sits?|chair|bench)\b/i, survival: "bound_sit" },
  { re: /\b(stands?|stays?|waits?)\b.*\b(bound|tied|zip[- ]?tied)\b/i, survival: "bound_stand" },
  { re: /\b(gets?\s+up|rises?|stands?\s+up|push(?:es)?\s+up)\b.*\b(knees|curled|floor)\b/i, survival: "hug_knees_up" },
  { re: /\b(gets?\s+up|rises?|push(?:es)?\s+up|stands?\s+up)\b.*\b(wall|seated)\b/i, survival: "sit_wall_up" },
  { re: /\b(runs?|sprints?|dash(es)?)\b(?!\s+off)/, move: "run" },
  { re: /\b(walks?|walking|crosses|cross|steps?|heads?|goes|go|comes?|moves?)\b.*\b(to|toward|towards|into|in|through|up|down|over|across|back)\b/, move: "walk" },
  { re: /\b(draws?|drawing) (your |his |her )?(pistol|gun|weapon)/, upper: ["pistol_draw", "pistol_aim"], needItem: "pistol" },
  { re: /\b(changes? magazines?|reloads?|reloading)\b/, upper: ["pistol_reload"], needItem: "pistol" },
  { re: /\b(aims?|levels?|points? (the|your|his|her) (pistol|gun|rifle))\b/, upper: ["pistol_aim"] },
  { re: /\b(points?|pointing)\b/, upper: ["point"] },
  { re: /\b(nods?)\b/, upper: ["nod"] },
  { re: /\b(shakes? (his|her|your) head)\b/, upper: ["shake_head"] },
  { re: /\b(waves?)\b/, upper: ["wave"] },
  { re: /\b(beckons?)\b/, upper: ["beckon"] },
  { re: /\b(phones?|calls?|radio(s|es)?)\b/, upper: ["phone_to_ear"] },
  { re: /\b(kneels?|kneeling)\b/, full: "kneel" },
  { re: /\b(sits?|sitting|sat)\b/, full: "sit_chair" },
  { re: /\b(lies|lying) (down|on)\b/, full: "lie_back" },
  { re: /\b(crouch(es)?|ducks?)\b/, full: "crouch" },
  { re: /\b(leans?) (on|against)\b/, full: "lean_wall" },
  { re: /\b(looks?|stares?|watches?|glances?)\b/, upper: ["look_far"] },
  { re: /\b(pushes|push|shoves?|braces?) (on|against|the)\b/, full: "push_heavy" },
  { re: /\b(carries|carry|carrying)\b/, upper: ["carry_box"] },
  { re: /\b(hands? (him|her|you|them) )|\bgives?\b/, upper: ["hand_over"] },
  { re: /\b(picks? up|grabs?)\b/, full: "pick_floor" },
];
// "You don't run" / "never stops walking": a verb that is said NOT to happen is no action
export const NEGATED = /\b(don't|doesn't|do not|does not|never|won't|can't|cannot|not)\s+(\w+\s+)?(run|runs|walk|walks|move|moves|stop|stops|go|goes|draw|fire|look)\b/i;
// words that make a line part of a fight (it extends a [FIGHT] block)
export const COMBAT = /\b(fires?|firing|shoots?|shot|shots|looses?|drops?|kills?|bites?|lunges?|claws?|baton|strikes?|stabs?|swings?|slash(?:es)?|splits?|hits?|charges?|grabs? (you|him|her)|goes still|falls?|down\b|through at once|come through|crush|wedge|gap|bitten|teeth|ankle|reloads?|reloading|mag(?:azine)?|dry click|clicks? (?:empty|dry)|out of (?:rounds|ammo)|throws?|tosses|lobs?|hurls?|grenade|molotov|petrol bomb|bottle|blast|explodes?|flames?|burns?|eyes? (?:gone|go|open|snap open) (?:grey|milky|white|dead)|rams?|ramming|smash(?:es)?|smashing|plows?|ploughs?|mows? down|runs? .{0,24}\bdown\b|shoves? .{0,24}\b(?:aside|away|clear)\b|slaps? .{0,20}\b(?:glass|window)\b|slapping .{0,20}\b(?:glass|window)\b|pounds? on .{0,20}\b(?:glass|window)\b|reaches? (?:in|through) .{0,20}\bwindow\b|bonnet|hood|drags? .{0,24}\bout\b|hauls? .{0,24}\b(?:out|in|onto)\b|kicks? .{0,20}\bfrom\b)\b|\bturns[,.]/i;

// ---------- Wave 6 vehicle vocabulary (S3 vehicle & mounted-combat compiler) ----------
export const VEHICLE_MODELS = [
  { re: /\b(dirt ?bike|motocross|trail bike)\b/i, id: "motorbike", variant: "dirt" },
  { re: /\b(cruiser bike|chopper|harley|heavy motorbike)\b/i, id: "motorbike", variant: "cruiser" },
  { re: /\b(scooter|moped)\b/i, id: "motorbike", variant: "scooter" },
  { re: /\b(bicycle|pushbike|pedal bike)\b/i, id: "motorbike", variant: "bicycle" },
  { re: /\b(motorbike|motorcycle|sport ?bike|bike)\b/i, id: "motorbike", variant: "street" },
  { re: /\b(armoured|armored)\s+(pickup|ute|truck)\b/i, id: "pickup", variant: "armored" },
  { re: /\bsingle[- ]cab\s+pickup\b/i, id: "pickup", variant: "single_cab" },
  { re: /\b(old|rusted|beat[- ]up)\s+pickup\b/i, id: "pickup", variant: "old" },
  { re: /\b(pickup|pickup truck|ute)\b/i, id: "pickup", variant: "crew_cab" },
  { re: /\b(ambulance)\b/i, id: "van", variant: "ambulance" },
  { re: /\b(minivan|people carrier|mpv)\b/i, id: "van", variant: "minivan" },
  { re: /\b(riot van|swat van)\b/i, id: "emergency", variant: "riot_van" },
  { re: /\b(fire engine|fire truck|aerial ladder truck)\b/i, id: "emergency", variant: "fire_engine" },
  { re: /\b(water cannon)\b/i, id: "emergency", variant: "water_cannon" },
  { re: /\b(forklift|lift truck)\b/i, id: "work_machine", variant: "forklift" },
  { re: /\b(mobile crane|crane truck|boom crane|crane)\b/i, id: "work_machine", variant: "mobile_crane" },
  { re: /\b(excavator|digger|backhoe)\b/i, id: "work_machine", variant: "excavator" },
  { re: /\b(bulldozer|dozer)\b/i, id: "work_machine", variant: "dozer" },
  { re: /\b(swat van|swat truck|tactical van)\b/i, id: "emergency", variant: "swat" },
  { re: /\b(combine harvester|harvester)\b/i, id: "work_machine", variant: "combine" },
  { re: /\b(tractor)\b/i, id: "work_machine", variant: "tractor" },
  { re: /\b(police van|custody van|prison van|delivery van|panel van|camper van|van)\b/i, id: "van", variant: "panel" },
  { re: /\b(school bus)\b/i, id: "bus", variant: "school" },
  { re: /\b(coach)\b/i, id: "bus", variant: "coach" },
  { re: /\b(minibus|shuttle bus)\b/i, id: "bus", variant: "minibus" },
  { re: /\b(bus)\b/i, id: "bus", variant: "city" },
  { re: /\b(plow beast)\b/i, id: "military", variant: "plow_beast" },
  { re: /\b(apc|armoured personnel|armored personnel|armoured truck|armored truck|iron beast|plow truck)\b/i, id: "military", variant: "apc" },
  { re: /\b(humvee|hummer|military jeep)\b/i, id: "military", variant: "humvee" },
  { re: /\b(tank)\b/i, id: "military", variant: "tank" },
  { re: /\b(line truck|bucket truck|cherry picker|utility bucket|utility lift)\b/i, id: "truck", variant: "bucket" },
  { re: /\b(tow truck|recovery truck|wrecker)\b/i, id: "truck", variant: "tow" },
  { re: /\b(flatbed)\b/i, id: "truck", variant: "flatbed" },
  { re: /\b(army truck|military truck)\b/i, id: "truck", variant: "army" },
  { re: /\b(semi|articulated lorry|tractor[- ]trailer)\b/i, id: "truck", variant: "semi" },
  { re: /\b(box truck|lorry|truck)\b/i, id: "truck", variant: "box" },
  { re: /\b(patrol car|squad car|police car|police cruiser|cop car|cruiser)\b/i, id: "car", variant: "police" },
  { re: /\b(suv|4x4|four[- ]wheel[- ]drive|jeep|land rover)\b/i, id: "car", variant: "suv" },
  { re: /\b(hatchback)\b/i, id: "car", variant: "hatchback" },
  { re: /\b(estate|station wagon)\b/i, id: "car", variant: "estate" },
  { re: /\b(coupe|sports car)\b/i, id: "car", variant: "coupe" },
  { re: /\b(sedan|saloon|taxi|cab|car|vehicle)\b/i, id: "car", variant: "sedan" },
];

export const NON_ROAD_VEHICLE = /\b(boat|skiff|rowboat|raft|kayak|canoe|trawler|ferry|ship|train|subway|metro|tram|helicopter|chopper|plane|aircraft|cessna)\b/i;

/** Infer a City Kit vehicle `{ id, variant, state }` from descriptive text, or null. */
export function inferVehicleModel(text) {
  const s = String(text || "");
  if (!s || (NON_ROAD_VEHICLE.test(s) && !VEHICLE_MODELS.some((m) => m.re.test(s)))) return null;
  for (const m of VEHICLE_MODELS) {
    if (m.re.test(s)) {
      const state = /\b(burnt|burned|charred|scorched)\b/i.test(s)
        ? "burnt"
        : /\b(wrecked|smashed|crashed|broken windows?|shattered)\b/i.test(s)
          ? "wrecked"
          : /\b(abandoned|stalled|dead engine)\b/i.test(s)
            ? "abandoned"
            : /\b(dirty|muddy|dusty)\b/i.test(s)
              ? "dirty"
              : "clean";
      return { id: m.id, variant: m.variant, state };
    }
  }
  return null;
}

export const VEH_SEAT_STATE = [
  { re: /\b(driving|at the wheel|behind the wheel|driver['’]s seat|steering)\b/i, seat: "seat_driver" },
  { re: /\b(passenger seat|front seat|beside the driver|shotgun seat)\b/i, seat: "seat_front" },
  { re: /\b(back ?seat|rear seat)\b/i, seat: "seat_rear_l" },
  { re: /\b(pickup bed|truck bed|cargo bed|cargo deck|back of the (?:pickup|truck)|in the bed|in the back of the truck|flatbed)\b/i, seat: "bed", onto: "bed" },
  { re: /\b(pillion|behind (?:you|him|her) on the bike|on the back of the bike)\b/i, seat: "seat_pillion" },
  { re: /\b(roof hatch|turret hatch|cupola|in the hatch|through the hatch)\b/i, seat: "hatch_top", onto: "hatch" },
  { re: /\b(on the roof|on top of the (?:van|truck|bus|car|ambulance|apc|tank|humvee)|vehicle roof|cab roof)\b/i, seat: "roof_top", onto: "roof" },
  { re: /\b(on the forks?|standing on the forks?|forklift forks?)\b/i, seat: "fork_stand", onto: "fork" },
  { re: /\b(in|inside|on) (?:the )?(?:bucket|aerial basket|cherry picker|lift basket)\b/i, seat: "bucket_stand", onto: "bucket" },
  { re: /\b(on|top of|at the tip of) (?:the )?(?:aerial |fire )?ladder|ladder platform\b/i, seat: "ladder_top_stand", onto: "ladder" },
  { re: /\bcrane (?:cab|operator)|operating (?:the )?crane\b/i, seat: "crane_seat", onto: "crane" },
  { re: /\b(bus aisle|in the aisle|standing in the bus)\b/i, seat: "aisle", onto: "aisle" },
  { re: /\b(on the bike|astride|motorbike|motorcycle|bicycle|scooter)\b/i, seat: "seat_driver" },
];

export const VEH_BOARD_RE = /\b(gets? (?:in|into)|climbs? (?:in|into|onto|on|up into|up onto|aboard|behind|through)|drops? (?:in|into|through) (?:the )?(?:roof )?hatch|dives? (?:in|into|aboard)|hops? (?:in|into|on|onto|aboard)|swings? (?:onto|into|aboard|a leg(?: over)?)|mounts?|slides? into (?:the )?(?:seat|cab|van|car|truck|pickup)|steps? onto (?:the )?(?:bus|aisle)|jumps? (?:into|onto|aboard) (?:the )?(?:bed|tailgate|back|pickup|truck|flatbed|roof)?|pulls? .{0,24}\b(?:into|onto|up over|aboard) (?:the )?(?:bed|tailgate|roof)?|hauls? .{0,24}\b(?:into|onto|up over|aboard)(?: the (?:bed|tailgate|roof))?)\b/i;
export const VEH_ALIGHT_RE = /\b(gets? out|steps? out|climbs? out|bails? out|dismounts?|swings? off|(?:jumps?|leaps?|vaults?) (?:out|off|cleanly off|down from))\b/i;
export const VEH_DRIVE_RE = /\b(drives?|driving|drove|pulls? away|pulls? out|speeds? (?:up|away|down|past|along)|accelerates?|floors? it|punches? the gas|guns? (?:the engine|it)|heads? down|tears? down|races? down|cruises?|rolls? forward|steers?)\b/i;
export const VEH_SWERVE_RE = /\b(swerves?|cuts? (?:left|right|across)|veers?|jerks? the wheel|yanks? the wheel)\b/i;
export const VEH_BRAKE_RE = /\b(stomps? (?:on )?the brakes?|slams? (?:on )?the brakes?|jams? (?:on )?the brakes?|brakes? hard|hits? the brakes?|skids? to a (?:stop|halt)|screeches? to a (?:stop|halt)|stops? the (?:car|van|truck|pickup|bike|bus)|pulls? up|halts?)\b/i;
export const VEH_REVERSE_RE = /\b(reverses?|reversing|backs? up|throws? it in reverse)\b/i;
export const VEH_RAM_RE = /\b(rams?|ramming|smash(?:es)? (?:straight )?(?:into|through)|plows? (?:through|into)|ploughs? (?:through|into)|mows? down|runs? .{0,24}\bdown\b|runs? over|clips? (?:one|two|three|them|the dead)|slams? into (?:the|them)|hits? (?:one|two|three|them) with the (?:bumper|car|van|truck|pickup))\b/i;
export const VEH_SHOVE_RE = /\b(shoves? .{0,30}\b(?:aside|away|clear|out of the way)|pushes? (?:the )?(?:stalled|parked|wrecked) .{0,20}\b(?:aside|away|clear))\b/i;
export const VEH_STUNT_RE = /\b(skids?|powerslides?|wheelie|stoppie|jumps? (?:the )?(?:ramp|gap)|crashes?|lays? the bike down)\b/i;
// a % STAGE / % CAST note → a held state
export const STATE_CLIPS = [
  ...postureStates,
  { re: /sitting|seated|at the desk/, full: "sit_chair" },
  { re: /on the floor|down|lying/, full: "sit_floor" },
  { re: /pinning|wrestling|holding (a|the) prisoner/, full: "pin_hold" },
  { re: /kneeling/, full: "kneel" },
];
export const ZOMBIE_STATE = [
  { re: /pinned|pinning|on the (booking )?desk/, full: "z_pinned" },
  { re: /under (the )?(door|shutter|gate|gap)/, full: "z_reach_under_door" },
  { re: /(door )?slit|crack(ed)? door|door gap|half[- ]open door/, full: "z_reach_door_slit" },
  { re: /boarded|between (the )?(boards|planks)/, full: "z_reach_boards" },
  { re: /low hole|crawlspace|bottom vent|dog door/, full: "z_reach_low_hole" },
  { re: /wall hole|breach(ed)? wall|broken wall|hole in the wall/, full: "z_reach_wall_hole" },
  { re: /over (the )?(wall|fence|gate|rail|top)/, full: "z_reach_over_top" },
  { re: /car window|through the window|broken window/, full: "z_reach_in_window" },
  { re: /slapping (the )?glass|against the glass|window glass/, full: "z_glass_slap" },
  { re: /banging|pounding (the )?door/, full: "z_bang" },
  { re: /straining|pressing (the )?(fence|rail|barricade)/, full: "z_strain" },
  { re: /hatch|through the (bars|hatch)|reaching through/, full: "z_reach_through" },
  { re: /lunging|lunge/, full: "z_idle" },
];
