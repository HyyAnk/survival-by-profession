// Auto foley (2026-11-22) — shared by pipeline/h2/foley.mjs (writes h2/foley.json) and pipeline/build.mjs (places the cues).
// The engine's events (footfalls, body falls, blows, rounds, doors) each get ONE sound from the foley kit (channel/audio/foley_kit.json,
// made by pipeline/foley-kit.mjs) at the exact frame. Guide: pipeline/h2/guide/foley.md.
import path from "node:path";
import crypto from "node:crypto";
import { CHANNEL_DIR, readJson } from "../lib/common.mjs";
import { collapseTakes } from "./takes.mjs";

export const FOLEY_V = 17; // v17 (merge 2026-11-28 of two 2026-11-24 passes that each bumped to 17 on their own — one shared bump): boarding pass + weather pass — rain / wind / sand / snow / whirl / hail beds every ≈ 3.2 s, gusts, thunder near / far, hail on metal, blown debris, bangs, flaps, a tree split, rain on a fire, an umbrella (H2Stage.WX.events; groups wx-*) — v16 (merge 2026-11-24): the stealth pass and the boats 3-D pass (motion 49) each bumped to 15 on their own branch — one shared bump; boats: engines by throttle, pull cord, slams / slaps, paddles, anchor chain, horn, hull thuds — v15 (2026-11-24): stealth pass — throws / landings / missteps, the dead growling / sniffing / snarling, heartbeat + breath out, hush windows (H2Stage.STEALTH.events / hush). v14 (merge 2026-11-24): the injury (11), restraints (12), locks (13), small fire / cooking, climb / cross and crowd-push passes landed together — their branches each bumped to 11–13 on their own, so one shared bump recomputes every episode once. v13: locks pass (keys, bolts, padlocks, rattles, ricochet, splinter, keypad — H2Stage.LOCKS.events; 11 = injury, 12 = restraints (cuffs / zip / rope / chains / padlocks, H2Stage.RST.events): on a merge take the max) — v10: blasts / fire / smoke (motion 45: bangs near / indoors / far + debris, ignitions, molotov smash + throw, fire crackle / roar bed, smoke hiss, coughs) — v9: water (motion 43: wade steps, swim strokes, plunges, rising / climbing out, boats lapping, wet steps in the rain) — v8: animals (hooves by gait, horse whinny / snort, dog bark / growl / yelp) — v7: archery (bow / crossbow release, arrow flight + landing, crank, pull / quiver) — v6: natural step cadence, root-speed gating (> 28 u/s), zombie/metal attenuation, max 2 steps/s (v5: motion 32 ext; v4: spatial)

/** FFmpeg acoustic filter chain for spatial audio: distance low-pass + subtle indoor early reflections + constant-power stereo pan. */
export function spatialFilter({ pan = 0, dist = 0, room = false } = {}) {
  const parts = [];
  const d = Math.max(0, Math.min(1, Number(dist) || 0));
  if (d >= 0.2) parts.push(`lowpass=f=${Math.round(9200 - d * 6400)}`);
  if (room) parts.push("aecho=0.88:0.75:19|41:0.16|0.09");
  const p = Math.max(-0.65, Math.min(0.65, Number(pan) || 0));
  if (Math.abs(p) >= 0.04) {
    const ang = ((p + 1) * Math.PI) / 4;
    const gL = (0.5 * Math.cos(ang) * Math.SQRT2).toFixed(3);
    const gR = (0.5 * Math.sin(ang) * Math.SQRT2).toFixed(3);
    parts.push(`pan=stereo|c0=${gL}*c0+${gL}*c1|c1=${gR}*c0+${gR}*c1`);
  }
  return parts.join(",");
}

// ---- surfaces: plates_meta[plate].surface | the base plate's | words in the plate prompt | concrete
export const SURFACES = ["concrete", "road", "wood", "grass", "gravel", "dirt", "mud", "wet", "metal", "tile", "carpet", "stone", "snow", "sand", "hay"];
const SURF_WORDS = [
  ["carpet", /\bcarpet(ed)?\b|\brugs?\b/g], ["tile", /\btiled?\b|\btiles\b|\blino(leum)?\b|\bmarble\b|\bvinyl floor/g],
  ["wood", /\bwood(en)? (floor|deck|boards|planks|stage|porch|jetty|veranda)|\bfloorboards\b|\bplanks?\b|\bboardwalk\b|\bdeck(ing)?\b/g],
  ["metal", /\b(steel|iron|metal) (floor|deck|grating|grate|gangway|walkway|catwalk|stairs?|plates?)\b|\bcatwalk\b|\bgrating\b/g],
  ["snow", /\bsnow(y|-covered)?\b/g], ["sand", /\bsand(y)?\b|\bbeach\b|\bdunes?\b/g], ["mud", /\bmud(dy)?\b|\bswamp\b|\bmarsh\b/g],
  ["wet", /\bpuddles?\b|\brain-?soaked\b|\bwet (street|road|floor|tarmac)/g], ["hay", /\b(straw|hay)[- ](strewn|covered|floor|bedding)\b|\bhayloft\b/g],
  ["gravel", /\bgravel\b|\bshingle\b|\bballast\b/g], ["grass", /\bgrass(y)?\b|\blawns?\b|\bmeadows?\b|\bfields?\b|\bpasture\b|\bpaddock\b/g],
  ["dirt", /\bdirt\b|\bearth(en)?\b|\bsoil\b|\bdusty (track|yard|lane|ground)|\bfarmyard\b/g],
  ["road", /\btarmac\b|\basphalt\b|\broads?\b|\bstreets?\b|\bhighway\b|\bmotorway\b|\bcar ?park\b|\brunway\b/g],
  ["stone", /\bcobbles?(tones)?\b|\bflagstones?\b|\bstone (floor|path|steps|yard)/g], ["concrete", /\bconcrete\b|\bpavement\b|\bsidewalk\b|\bplatform\b|\bwarehouse\b|\bgarage\b/g],
];
const INDOOR = /\binterior\b|\bindoors?\b|\binside (a|an|the|its|this)( [a-z-]+){0,4} (hall|room|barn|house|building|warehouse|shed|church|school|hospital|store|shop|garage|station|office|tunnel|cabin|kitchen|corridor|stable|factory|mall|cinema|theatre|gym|bunker)\b|\bcorridor\b|\bhallway\b|\bkitchen\b|\bstairwell\b|\bbasement\b|\bcellar\b|\blobby\b|\bclassroom\b|\bliving room\b|\bbedroom\b/;
// the floor the walk area stands on, said outright ("standing on the sand floor", "a concrete floor", "the muddy track") — weighs 6
const FLOOR_PHRASE = /(?:standing|stands|walking|seen) on (?:the |a |an )?([a-z -]{2,30}?)(?= of\b| in\b| at\b| with\b| by\b|,|\.)|\b([a-z-]+(?: [a-z-]+)?) (?:floor|ground|deck|underfoot|surface|yard|track|lane|path|road|street|courtyard)\b/g;
export function plateInfo(dir, cache = {}) {
  if (cache.map) return cache.map;
  const meta = readJson(path.join(dir, "h2", "plates_meta.json"), {}), P = readJson(path.join(dir, "h2", "plates.json"), { plates: {} }).plates || {};
  const map = {};
  const of = (id, depth = 0) => {
    if (map[id]) return map[id];
    const m = meta[id] || {}, p = P[id] || {}, pr = String(p.prompt || "").toLowerCase();
    let surface = m.surface || null, indoor = m.indoor ?? null, why = surface ? "plates_meta" : "";
    if (!surface && p.base && depth < 3 && P[p.base]) { const b = of(p.base, depth + 1); surface = b.surface; why = `base ${p.base}`; if (indoor == null) indoor = b.indoor; }
    if (!surface && pr) {
      // the walk area is near the camera: words in the first half of the prompt weigh double
      const score = {};
      for (const [k, re] of SURF_WORDS) for (const mm of pr.matchAll(re)) score[k] = (score[k] || 0) + (mm.index < pr.length / 2 ? 2 : 1);
      for (const mm of pr.matchAll(FLOOR_PHRASE)) {
        const w = ` ${mm[1] || mm[2] || ""} floor `;
        const hit = SURF_WORDS.find(([k, re]) => new RegExp(re.source).test(w) || new RegExp(`\\b${k}\\b`).test(w));
        if (hit) score[hit[0]] = (score[hit[0]] || 0) + 6;
      }
      let best = null, bs = 0;
      for (const [k, v] of Object.entries(score)) if (v > bs) { bs = v; best = k; }
      if (best) { surface = best; why = "prompt words"; }
    }
    if (indoor == null) indoor = INDOOR.test(pr.slice(0, 400));
    return (map[id] = { surface: surface || "concrete", indoor: !!indoor, why: why || "default" });
  };
  for (const id of new Set([...Object.keys(meta), ...Object.keys(P)])) of(id);
  cache.map = map;
  return map;
}

/** a shot's foley signature: its stage, length and plate surface — foley.json entries with another sig are stale */
export function foleySig(s, plates) {
  const pl = plates[s.stage && s.stage.plate] || {};
  return crypto.createHash("sha1").update(JSON.stringify([s.stage, (s.end ?? 0) - (s.start ?? 0), pl.surface, pl.indoor])).digest("hex").slice(0, 12);
}
/**
 * Master Take (round 3, 2026-11-27): every shot's foley signature in one pass — a take's shots share the signature of the collapsed
 * take (foley.mjs runs it once) + their own window; plain shots keep foleySig. foley.mjs writes these, build.mjs checks them: call it on
 * the plan's shots BEFORE anything edits a stage (build adds stage.hud from @ HUD cards).
 */
export function foleySigMap(shots, plates) {
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const out = new Map(), takes = new Map();
  for (const s of shots || []) {
    if (!s || !s.stage) continue;
    const tk = s.stage.take;
    if (tk && tk.master) { if (!takes.has(tk.master)) takes.set(tk.master, []); takes.get(tk.master).push(s); }
    else out.set(s.id, foleySig(s, plates));
  }
  for (const members of takes.values()) {
    members.sort((a, b) => a.stage.take.idx - b.stage.take.idx);
    const tsig = foleySig(collapseTakes(members)[0], plates);
    for (const x of members) out.set(x.id, `${tsig}:${x.stage.take.offset}:${r3((x.end ?? 0) - (x.start ?? 0))}`);
  }
  return out;
}
/** the episode takes foley: cast.json `foley` (h2-init writes 1) */
export function foleyOn(dir) { return !!readJson(path.join(dir, "h2", "cast.json"), {}).foley; }

// ---- the kit: group → item ids; a group missing → its fallback
let KIT = null;
export function kit() { return (KIT ||= readJson(path.join(CHANNEL_DIR, "audio", "foley_kit.json"), { groups: {} }).groups); }
const STEP_FALL = { road: "concrete", stone: "concrete", dirt: "grass", mud: "wet", hay: "grass", snow: "sand", sand: "gravel" };
export function stepGroup(surface, run) {
  const K = kit();
  for (let s = surface, i = 0; s && i < 4; s = STEP_FALL[s], i++) {
    const g = `step-${s}-${run ? "run" : "walk"}`; if (K[g] && K[g].length) return g;
    const g2 = `step-${s}-walk`; if (run && K[g2] && K[g2].length) return g2;
  }
  return run ? "step-concrete-run" : "step-concrete-walk";
}
const FALL_FALL = { stone: "concrete", wet: "mud", gravel: "dirt", snow: "soft", road: "concrete" };
export function fallGroup(surface) {
  const K = kit();
  for (let s = surface, i = 0; s && i < 4; s = FALL_FALL[s], i++) { const g = `fall-${s}`; if (K[g] && K[g].length) return g; }
  return "fall-concrete";
}
/** a deterministic pick from a group, never the same item twice running in that group (state per shot) */
export function pick(group, seed, last = {}) {
  const L = kit()[group] || [];
  if (!L.length) return null;
  let i = Math.floor(hash01(seed) * L.length);
  if (L.length > 1 && L[i] === last[group]) i = (i + 1) % L.length;
  return (last[group] = L[i]);
}
export function hash01(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }

// ---- planned SFX already cover an event: a cue of the same class near it (build drops the foley cue)
// [class, matches, never (a handling / other sound that only shares a word: a pump rack is not a round, a tap running is not a step)]
const PLAN_CLASS = [
  // weather pass (2026-11-24, FOLEY_V 17): first — "thunder-boom" is no blast, "hail-clatter" no hit, "rain-on-tarp" no flap. Beds (rain / wind /
  // storm / sand / snow / whirl / hail) cover the foley beds of their class for the planned cue's length (a loop / an amb- bed: the rest of the
  // shot); "storm" covers rain + wind (WX_COVER). Weather words that are something else stay out (brass-rain, drain, windmill, wind-down …).
  ["thunder", /thunder|lightning-(crack|strike)/, /crowd-feet|thunder-roll-city|hooves|stampede|train|feet/],
  ["treesplit", /(tree|willow|oak|trunk)-(split|crack)|lightning-split/, /(?!)/],
  ["hail", /(^|-)hail(storm)?(-|$)|hailstones?/, /coins/],
  ["sandst", /sand-?storm|dust-storm|grit-hiss/, /(?!)/],
  ["blizzard", /blizzard|snow-?storm|sleet-wind|winter-wind/, /(?!)/],
  ["whirl", /whirlwind|tornado|twister|dust-devil/, /(?!)/],
  ["storm", /(^|-)storm(-|$)|hurricane|typhoon|monsoon|tempest/, /brainstorm|^trailer|lamp|shout|voice|door|gate/],
  ["firehiss", /rain-(on-)?fire|fire-rain-hiss|embers-rain/, /(?!)/],
  ["umbrella", /umbrella-(snap|flip|inside-out|invert|whump)/, /(?!)/],
  ["rain", /(^|-)rain(-|$)|downpour|drizzle|rainfall/, /brass-rain|glass|shards|bodies-rain|coins|whisper|swarm|^trailer|rain-cut|ballast|stops|last-drops|thinning|drip|door|gate/],
  ["gust", /(^|-)gusts?(-|$)/, /door|corridor|window|sign/],
  ["flap", /tarp-flap|flag-(flap|snap)|sheets-snap-wind|netting-wind-flap|cloth-flap|wind-flap/, /(?!)/],
  ["wxbang", /wind-gust-sign|wind-bang|sign-bang|window-bang|casement-bang|shutter-rattle-wind/, /(?!)/],
  ["wxdebris", /leaves-(skitter|blow|scatter|scrape)|debris-(skitter|blow|clatter)|paper-(skitter|flutter)|wind-debris/, /(?!)/],
  ["wind", /(^|-)winds?(-|$)|(^|-)windy(-|$)|breeze|(^|-)gale(-|$)|howl(ing)?-wind|draught/, /wind-down|windmill|wind-chime|clock-wind|dial-wind|siren-wind|glide-wind|unwind|rewind|apu|turbine|fan-wind|corridor|door|gate|bandage|radio|voice|laugh|shout|scream/],
  // motion 45 (2026-11-23): blasts, fire, smoke — before "gun" / "hit" (a planned explosion / crackle covers the engine's own)
  ["bang", /explosion|explode|(^|-)blast(-|$)|grenade-blast|he-shell|shell-(impact|burst)|(^|-)boom(-|$)|flashbang|charge-blast/, /shotgun|horn|door-slam|blast-door|gate|siren|bass|jerrycan|metal-boom|pistol|rifle|stage-boom|scaffold|ramp|ball|bay-door|fire-door|wave|sea/],
  ["debris", /debris-(settle|fall)/, /(?!)/],
  ["ignite", /ignite|fire-whoosh|rag-catch|catches-fire|roar-up/, /(?!)/],
  ["smash", /bottle-(smash|burst)|champagne-bottle|glass-smash/, /(?!)/],
  ["throwb", /burning-bundle-whoosh/, /(?!)/],
  ["firebed", /fire-crackle|fire-roar|amb-.*fire|barn-fire|records-fire|water-fire-roar|fire-smoulder/, /alarm|station|pump|jets|door|bell/],
  ["hiss", /smoke-hiss|smoke-boil/, /alarm/],
  ["cough", /cough/, /engine|diesel|generator|launch/],
  // 2026-11-22 (motion 35 fight-gen SFX): a head slammed into a wall IS the blow (the "wall" exclusion below is for doors / walls hit by
  // other things); a whoosh / swish of a missed blow is the swing cue
  ["hit", /^head-slam/, /(?!)/],
  ["hoof", /^horse-(hooves|trot|gallop)|^hoof|cattle-gallop/, /(?!)/], // animals (2026-11-23)
  ["wade", /wade|wading|^water-splash-wade/, /(?!)/], // water (motion 43, 2026-11-23): before "step" (a wade is not a dry footstep)
  ["swim", /^swim-strokes?/, /(?!)/],
  ["splash", /body-(fall-)?splash|splash-into|plunge|^water-arm-sweep|^water-climb|fold-into-water/, /bullet|cup|footsteps|tiles/],
  ["lap", /^water-lap/, /(?!)/],
  ["animal", /^horse-(whinny|neigh|snort)|^dog-(bark|growl|yelp|whine)|terrier-bark|^cat-(meow|hiss|yowl)|^goat-(bleat|butt)|^pig-(oink|grunt|squeal)|^(chicken|hen)-(cluck|squawk|flap)|^wolf-(howl|growl|snarl)/, /(?!)/],
  // archery (2026-11-23): an arrow / bolt landing is the hit; the release, the crank, an arrow pulled / drawn have their own classes
  ["hit", /^arrow-(hit|wood|grass)|^shuriken-thunk/, /(?!)/],
  ["bow", /bow-release|bowstring|crossbow-shot|^bow-shot|arrow-release/, /(?!)/],
  ["whoosh", /^arrow-(flight|hiss)/, /(?!)/],
  ["crank", /crossbow-crank|crossbow-span/, /(?!)/],
  ["apull", /^arrow-pull|quiver-draw/, /(?!)/],
  ["swish", /^punch-whoosh-miss$/, /(?!)/], // only this name: fire / throw / swing whooshes of built episodes keep their mix
  ["gun", /gunshot|gunfire|gun-shots?|shots?-|-shots?\b|shotgun-(blast|boom)|rifle-(shot|crack|burst|volley|pair|hip)|pistol-(shot|boom)|carbine-(crack|suppressed)|volley|muzzle-blast|hmg-|machine-gun/, /pump|rack|load|click|cock|mag|shell|break|drop|shove|flame|weeder|holster|draw|empty|dry|sling|clatter|pickup|wipe/],
  ["step", /footsteps?|(^|-)steps?(-|$)|stomp|stride|shuffle|stagger|sneak|(^|-)walk(ing)?(-|$)|(^|-)run(ning)?(-|$)/, /tap|water|engine|motor|treadmill|escalator|crowd|herd|stampede|horde|pack/],
  ["hit", /punch|(^|-)hit(-|$)|thud|stab|club|whack|bone|smack|strike|bash|slash|chop|skull|cleaver|(^|-)bat-|crowbar-hit|axe-hit|kick-hit|kick-body/, /door|gate|glass|metal|steel|van|bus|car|wall|shelf|table|locker|bin|tray|ground|floor|fists-on/],
  ["fall", /body-(fall|drop|slump|land|lands|tumble|thud|knees)|falls?-|collapse|crumple/, /scream|far|splash|water|river/],
  ["spray", /extinguisher-(burst|spray|blast)|ext-spray/, /(?!)/],
  ["pin", /pin-pull/, /grenade/],
  ["door", /(^|-)door(-|$)|shutter|hatch|latch|gate-(slam|creak|clang|shut|open)/, /pounding|fists|hammer|knock|rattle|strain|hands|bang-far|far/],
];
export function planClass(name) { for (const [k, re, no] of PLAN_CLASS) if (re.test(name) && !no.test(name)) return k; return null; }
// weather pass: a kit group → the foley class of its cue (foley.mjs add(k)); a planned cue of WX_COVER[class] also covers it
const WX_CLASS = { "wx-rain-light": "rain", "wx-rain": "rain", "wx-rain-heavy": "rain", "wx-rain-roof": "rain", "wx-rain-muffled": "rain",
  "wx-wind-breeze": "wind", "wx-wind-strong": "wind", "wx-wind-gale": "wind", "wx-wind-muffled": "wind", "wx-sand": "sandst", "wx-blizzard": "blizzard",
  "wx-whirl": "whirl", "wx-hail": "hail", "wx-hail-metal": "hail", "wx-gust": "gust", "wx-thunder-near": "thunder", "wx-thunder-far": "thunder",
  "wx-debris-clatter": "wxdebris", "wx-debris-soft": "wxdebris", "wx-bang": "wxbang", "wx-flap": "flap", "wx-tree-split": "treesplit",
  "wx-fire-hiss": "firehiss", "wx-umbrella": "umbrella" };
export function weatherClass(group) { return WX_CLASS[group] || "weather"; }
const WX_COVER = { storm: ["rain", "wind", "gust"], sandst: ["wind", "gust"], blizzard: ["wind", "gust"], whirl: ["wind", "gust"], wind: ["gust"] };
const WX_BED = new Set(["rain", "wind", "storm", "sandst", "blizzard", "whirl", "hail"]); // planned beds: a cue covers its own length
const covers = (pk, qk) => pk === qk || !!(WX_COVER[pk] && WX_COVER[pk].includes(qk));
const WIN = { bang: [-0.4, 0.8], debris: [-0.6, 1.5], ignite: [-0.4, 0.6], smash: [-0.3, 0.3], throwb: [-0.3, 0.5], firebed: [-3, 30], hiss: [-1, 6], cough: [-0.5, 1], swish: [-0.2, 0.15], step: [-0.05, 2.6], gun: [-0.25, 0.9], hit: [-0.2, 0.2], fall: [-0.3, 0.35], door: [-0.5, 0.6], spray: [-0.4, 1.0], pin: [-0.4, 0.4], bow: [-0.25, 0.3], whoosh: [-0.2, 0.3], crank: [-0.6, 1.4], apull: [-0.4, 0.5], hoof: [-0.1, 2.5], animal: [-0.4, 0.6], wade: [-0.05, 2.6], swim: [-0.05, 2.6], splash: [-0.3, 0.5], lap: [-0.2, 3.2],
  // weather pass: beds (a planned one-shot of a bed class with no dur covers ≈ its own 4.5 s; a loop / amb- bed / dur: see foleyFor)
  rain: [-0.5, 4.5], wind: [-0.5, 4.5], sandst: [-0.5, 4.5], blizzard: [-0.5, 4.5], whirl: [-0.5, 4.5], hail: [-0.5, 4.5], gust: [-0.6, 2.5],
  thunder: [-1.0, 4.0], treesplit: [-0.6, 1.0], firehiss: [-1.0, 3.0], umbrella: [-0.4, 0.5], flap: [-0.5, 1.2], wxbang: [-0.4, 0.6], wxdebris: [-0.4, 1.0] };
/** the foley cues of one shot that a planned SFX does not already cover; `sfx` = the shot's planned cues (shot clock). `beds` (weather pass,
 *  optional) = names of the looped beds running under the whole shot (the scene's ambience, a loop cued on an earlier shot of the scene): a
 *  bed of a weather class drops this shot's foley weather beds of that class (a planned "amb-storm-downpour" = no auto rain / wind on top). */
export function foleyFor(cues, sfx = [], shotDur = Infinity, beds = []) {
  const planned = (sfx || []).map((c) => (typeof c === "string" ? { name: c, at: 0 } : c)).filter((c) => !c._m28 && !c._m29)
    .map((c) => {
      const name = String(c.name || ""), k = planClass(name), dur = c.dur != null && Number.isFinite(+c.dur) ? +c.dur : null;
      // a weather bed planned as a loop / an amb- bed with no length runs on past this shot: it covers the rest of it
      return { k, at: +c.at || 0, dur: dur ?? (WX_BED.has(k) && (c.loop || /^amb-/.test(name)) ? Infinity : null) };
    });
  const bedK = [].concat(beds || []).map((b) => planClass(String(b || ""))).filter((k) => WX_BED.has(k));
  return (cues || []).filter((q) => {
    if (q.at < 0 || q.at > shotDur + 0.05) return false;
    if (WX_BED.has(q.k) && bedK.some((k) => covers(k, q.k))) return false;
    const w = WIN[q.k];
    if (!w) return true;
    return !planned.some((p) => covers(p.k, q.k) && q.at >= p.at + w[0] && q.at <= p.at + ((q.k === "step" || WX_BED.has(p.k)) && p.dur ? p.dur : w[1]));
  });
}
