// S3 compiler — words → engine names: a character's `look` → rig D cast keys, a narration verb → a motion-core clip.
// What a line asks for and the table does not have goes to the compile report's gaps (like Đ6 `needs`), never guessed silently.

const COLOURS = {
  navy: "#22304a", black: "#1a1c20", white: "#eef0f2", grey: "#7d8388", gray: "#7d8388", green: "#3b5a3a", olive: "#5b6236",
  brown: "#5a4030", tan: "#a8875f", beige: "#c8b89a", khaki: "#9a8f62", red: "#8a2a24", maroon: "#5c1f22", blue: "#2f4f7a",
  orange: "#c0642a", yellow: "#c9a63a", pink: "#c78a96", purple: "#5a3d6e", teal: "#2f6b6a", cream: "#e4dcc4", denim: "#3d5675",
};
const HAIR_COL = { dark: "#231e1b", black: "#141414", brown: "#4a3426", grey: "#9b9a94", gray: "#9b9a94", white: "#d6d4ce", blonde: "#c9b27a", "grey-blonde": "#c2bda8", red: "#7a3a22", auburn: "#7a3a22", silver: "#b6b8bc" };

const colourIn = (s, def) => {
  for (const [k, v] of Object.entries(COLOURS)) if (new RegExp(`\\b${k}\\b`, "i").test(s)) return v;
  return def;
};
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

/** `look` text → rig D cast keys + the words it could not place. Never a beard on the protagonist (owner 2026-10-21). */
export function castFromLook(id, look, { female = false, protagonist = false, zombie = false } = {}) {
  const out = {}, missed = [];
  const parts = String(look || "").split(/\s*[,;]\s*|\s+and\s+/i).map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    const s = p.toLowerCase();
    if (/hair|crop|buzz|bob|ponytail|bun|curl|braid|plait|bald|shaved head/.test(s)) {
      const style = /buzz|shaved/.test(s) ? "crop" : /swept|crop/.test(s) && /grey|blonde|silver/.test(s) ? "swept_crop" : /crop|short/.test(s) ? "crop" : /bob/.test(s) ? "bob" : /ponytail/.test(s) ? "ponytail" : /braid|plait/.test(s) ? "braid" : /curl/.test(s) ? "curly_bun" : /bun/.test(s) ? "curly_bun" : /long/.test(s) ? "long" : /messy|shaggy/.test(s) ? "shaggy" : /bald/.test(s) ? null : "crop";
      if (style) out.hair = style;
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
    if (/shirt|blouse|t-shirt|tee|top|uniform|scrubs/.test(s)) { out.shirt = colourIn(s, "#c9c6bd"); continue; }
    if (/trousers|jeans|pants|slacks/.test(s)) { out.trousers = colourIn(s, /jeans/.test(s) ? "#3d5675" : "#2a2d33"); continue; }
    if (/helmet/.test(s)) { out.helmet = colourIn(s, "#1d2329"); continue; }
    if (/hard ?hat/.test(s)) { out.hardhat = colourIn(s, "#d9a83a"); continue; }
    if (/peaked cap|police cap/.test(s)) { out.peakedCap = colourIn(s, "#1c2230"); continue; }
    if (/beanie|woolly hat/.test(s)) { out.beanie = colourIn(s, "#3a4a5a"); continue; }
    if (/\bcap\b/.test(s)) { out.cap = colourIn(s, "#2f4f7a"); continue; }
    if (/glasses|spectacles/.test(s)) { out.glasses = true; continue; }
    if (/lanyard/.test(s)) { out.lanyard = colourIn(s, "#2f4f7a"); continue; }
    if (/scarf/.test(s)) { out.scarf = colourIn(s, "#8a2a24"); continue; }
    if (/backpack|rucksack/.test(s)) { out.backpack = colourIn(s, "#3b5a3a"); continue; }
    missed.push(p);
  }
  if (!out.shirt && !out.overalls && !out.hoodie && !out.suit && !out.dress) out.shirt = zombie ? ["#5e676d", "#4f5d70", "#5d4b5c", "#6a6152"][Math.floor(hash(id) * 4)] : "#3d4652";
  if (!out.hair && !out.helmet && !out.hardhat && !out.peakedCap && !out.beanie && !out.cap) {
    // women get hair even when the look omits it (owner 2026-10-17); everyone else a short crop
    out.hair = female ? ["bob", "ponytail", "curly_bun", "braid"][Math.floor(hash(id) * 4)] : (zombie ? "messy_zombie" : "crop");
  }
  if (out.hair && !out.hairColor) out.hairColor = ["#231e1b", "#3a2a20", "#4a3426", "#1c1c1e"][Math.floor(hash(id + "h") * 4)];
  out.height = Math.round((0.95 + hash(id + "z") * 0.07) * 100) / 100;
  return { keys: out, missed };
}

/** Number words in a % CAST group ("three officers", "sixty prisoners", "12 dead"). */
const NUM = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100, dozen: 12 };
export function groupCount(who) {
  const m = String(who).toLowerCase().match(/^(\d+|[a-z]+)\s+(.+)$/);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUM[m[1]];
  if (!n || n < 2) return null;
  return { n, noun: m[2].replace(/\s*\(.*$/, "").trim() };
}

// One verb → what the motion core plays. `full` = a full-body clip (lower track), `upper` = upper-body layer, `move` = travel.
// `needs` = the clip / item it really wants (the gap is reported). Ordered: the first match wins.
export const VERBS = [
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
  { re: /\b(swims?)\b/, traversal: "swim" },
  { re: /\b(balances?)\b/, traversal: "balance_walk" },
  { re: /\b(runs?|sprints?|dash(es)?)\b(?!\s+off)/, move: "run" },
  { re: /\b(walks?|walking|crosses|cross|steps?|heads?|goes|go|comes?|moves?)\b.*\b(to|toward|towards|into|in|through|up|down|over|across|back)\b/, move: "walk" },
  { re: /\b(draws?|drawing) (your |his |her )?(pistol|gun|weapon)/, upper: ["pistol_draw", "pistol_aim"], needItem: "pistol" },
  { re: /\b(changes? magazines?|reloads?|reloading)\b/, upper: ["pistol_reload"], needItem: "pistol" },
  { re: /\bload(s|ing)? a magazine\b/, upper: ["pistol_reload"], needs: { kind: "move", what: "load a magazine by hand (magazine prop)" } },
  { re: /\b(aims?|levels?|points? (the|your|his|her) (pistol|gun|rifle))\b/, upper: ["pistol_aim"] },
  { re: /\b(points?|pointing)\b/, upper: ["point"] },
  { re: /\b(nods?)\b/, upper: ["nod"] },
  { re: /\b(shakes? (his|her|your) head)\b/, upper: ["shake_head"] },
  { re: /\b(waves?)\b/, upper: ["wave"] },
  { re: /\b(beckons?)\b/, upper: ["beckon"] },
  { re: /\b(phones?|calls?|radio(s|es)?)\b/, upper: ["phone_to_ear"] },
  { re: /\b(scrolls?|types?|taps? the (screen|keyboard))\b/, upper: ["reach_forward"], needs: { kind: "move", what: "scroll / type at a desk screen (hands on a keyboard or mouse)" } },
  { re: /\b(kneels?|kneeling)\b/, full: "kneel" },
  { re: /\b(sits?|sitting|sat)\b/, full: "sit_chair" },
  { re: /\b(lies|lying) (down|on)\b/, full: "lie_back" },
  { re: /\b(crouch(es)?|ducks?)\b/, full: "crouch" },
  { re: /\b(leans?) (on|against)\b/, full: "lean_wall" },
  { re: /\b(hands?|fingers?) (shake|shaking|tremble|trembling)\b|\bshake too hard\b/, upper: ["hands_on_knees"], needs: { kind: "move", what: "hand tremble (fine shake of both hands)" } },
  { re: /\b(looks?|stares?|watches?|glances?)\b/, upper: ["look_far"] },
  { re: /\b(wraps?|threads?|loops?) (the )?chain\b/, upper: ["reach_forward"], needs: { kind: "move", what: "wrap a chain through door handles (chain prop + hand path)" } },
  { re: /\b(pushes|push|shoves?|braces?) (on|against|the)\b/, full: "push_heavy" },
  { re: /\b(carries|carry|carrying)\b/, upper: ["carry_box"] },
  { re: /\b(hands? (him|her|you|them) )|\bgives?\b/, upper: ["hand_over"] },
  { re: /\b(picks? up|grabs?)\b/, full: "pick_floor" },
];
// "You don't run" / "never stops walking": a verb that is said NOT to happen is no action
export const NEGATED = /\b(don't|doesn't|do not|does not|never|won't|can't|cannot|not)\s+(\w+\s+)?(run|runs|walk|walks|move|moves|stop|stops|go|goes|draw|fire|look)\b/i;
// words that make a line part of a fight (it extends a [FIGHT] block)
export const COMBAT = /\b(fires?|firing|shoots?|shot|shots|drops?|kills?|bites?|lunges?|claws?|baton|strikes?|stabs?|swings?|hits?|charges?|grabs? (you|him|her)|goes still|falls?|down\b|through at once|come through|crush|wedge|gap)\b/i;
// a % STAGE / % CAST note → a held state
export const STATE_CLIPS = [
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
