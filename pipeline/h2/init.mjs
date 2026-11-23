// H2 — scaffold the h2/ folder of an episode from its locked script (after ingest).
//   node pipeline/h2/init.mjs <E### | dir> [--force]
// Writes (never overwrites without --force): h2/cast.json (every named person of the frontmatter, roles and who-text
// filled, LOOK FIELDS EMPTY — designing them is the creative step), h2/plates.json, h2/filenotes.json,
// h2/inserts.json and the parts/ fg/ inserts.d/ folders. STOPs (exit 2) when the world has no H2 kit yet.
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, episodeDir, readJson, writeJson, ensureDir, parseArgs, log } from "../lib/common.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const F = ep.front;
const W = String(F.world?.id || "").toUpperCase();
const H = ensureDir(path.join(dir, "h2"));
for (const d of ["parts", "fg", "inserts.d", "plates"]) ensureDir(path.join(H, d));

const worldKit = path.join(CHANNEL_DIR, "h2", "worlds", `${W}.json`);
if (!fs.existsSync(worldKit)) {
  console.error(`STOP: no H2 kit for world ${W} (channel/h2/worlds/${W}.json). The first H2 episode of a world creates it:
  creature/threat variants (stick-figure rules of style v4.1 + the world's anchor ${W}_creature), crowd_mix, motion notes
  — copy the structure of channel/h2/worlds/W01.json, show it on the cast book, and get the owner's OK.`);
  process.exit(2);
}
const put = (name, data) => {
  const p = path.join(H, name);
  if (fs.existsSync(p) && !args.force) return log(`keep ${path.relative(dir, p)} (exists)`);
  writeJson(p, data);
  log(`wrote ${path.relative(dir, p)}`);
};
const slug = (s) => String(s || "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24);
const TODO = { hair: { style: "?", color: "?" }, headwear: [], face: [], body: [] };
const chars = {
  you: { name: "You", role: "protagonist", who: `${F.profession?.name?.toLowerCase()}, ${F.protagonist?.age ?? ""} — ${F.protagonist?.starting_zone ?? F.protagonist?.trapped_in ?? ""}`.trim(), script_look: F.protagonist?.look ?? "", kind: "human", height: 1.0, halo: "#f3efe4", ...TODO, props: [], variants: {} },
};
if (F.loved_one?.name) chars[slug(F.loved_one.name)] = { name: F.loved_one.name, role: "loved_one", who: `${F.loved_one.relationship ?? ""}, ${F.loved_one.job ?? ""} — ${F.loved_one.trait ?? ""}`, script_look: F.loved_one.look ?? "", kind: "human", height: 0.95, ...TODO, props: [], variants: {} };
// the heroine (script field `heroine`, e.g. H2-E032/E033 Mara) is a named lead like a loved one
if (F.heroine?.name && !chars[slug(F.heroine.name)]) chars[slug(F.heroine.name)] = { name: F.heroine.name, role: "heroine", who: `${F.heroine.job ?? ""} — ${F.heroine.trait ?? ""}`, script_look: F.heroine.look ?? "", kind: "human", height: 0.95, ...TODO, props: [], variants: {} };
for (const s of F.supporting || []) chars[slug(s.name)] = { name: s.name, role: "supporting", who: s.trait ?? "", script_look: s.look ?? "", kind: "human", height: 1.0, ...TODO, props: [] };
// "the mercenaries (flashback only)": the note in brackets is not part of the name (keys match the previous episode's cast)
const bare = (w) => String(w || "").replace(/\s*\([^)]*\)\s*$/, "");
for (const x of F.extras || []) chars[slug(bare(x.who))] = { name: bare(x.who).replace(/^the\s+/i, "").replace(/^./, (c) => c.toUpperCase()), role: "extra", who: x.who, script_look: x.look ?? "", kind: /grey|zombie|infected|creature/i.test(`${x.who} ${x.look}`) ? "zombie" : "human", height: 1.0, ...TODO };
// combat levels (2026-11-08, guide/fight-levels.md): the script's `combat` (hero) and supporting / extras `combat` → characters.<id>.combat
// SPECIAL (H2-SP01, "SPECIAL (beyond ELITE)"): a special episode's machine hero — the first word of the level names it
const LV = new Set(["ELITE", "SKILLED", "ORDINARY", "SPECIAL"]);
const lvOf = (v) => { const l = String((v && typeof v === "object" ? v.level : v) || "").toUpperCase().trim().split(/[\s(]/)[0]; return LV.has(l) ? l : null; };
const combatOf = (v, hero) => {
  const level = lvOf(v); if (!level) return null;
  if (!hero || typeof v !== "object") return { level };
  const gun = lvOf(v.gun_level || v.gun);
  const arc = (v.arc || []).map((a) => ({ day: +a.day, level: lvOf(a.level), ...(a.why ? { why: a.why } : {}) })).filter((a) => a.level && a.day >= 0).sort((a, b) => a.day - b.day);
  return { level, ...(gun && gun !== level ? { gun } : {}), ...(arc.length ? { arc } : {}), ...(v.edge ? { edge: v.edge } : {}), ...(v.weak ? { weak: v.weak } : {}), ...(v.main_weapon ? { main_weapon: v.main_weapon } : {}), ...(v.caps ? { caps: v.caps } : {}) };
};
{ const c = combatOf(F.combat, true); if (c) chars.you.combat = c; }
for (const s of F.supporting || []) { const c = combatOf(s.combat); if (c) chars[slug(s.name)].combat = c; }
for (const h of [F.loved_one, F.heroine]) { const c = h && h.name && combatOf(h.combat); if (c && chars[slug(h.name)]) chars[slug(h.name)].combat = c; }
for (const x of F.extras || []) { const c = combatOf(x.combat); if (c && chars[slug(bare(x.who))].kind === "human") chars[slug(bare(x.who))].combat = c; }
put("cast.json", {
  episode: ep.episode_id, method: "H2", motion: 46, foley: 1, carry: 1, // motion 46 (2026-11-23): barricade pass — gap_arms / boards / furniture / assault; an arm by a blow jerks back, a gap actor killed leaves its arms limp, bracers jolt (guide/barricades.md); motion 45 (2026-11-23): blast / fire / smoke pass — F17 fireball, blasts throw / knock / flinch the living, molotov, aftermath, room_smoke (guide/blasts-smoke.md); motion 44 (2026-11-23): short steps keep the facing + walk_back sideways = back off (fights read; guide/everyday-acting.md "Motion 44"); carry (owner 2026-11-23): one place = one take — same-plate cuts run on (pipeline/h2/carry.mjs, H2_SHOT_GUIDE §3 rule 2); motion 43 (2026-11-23): water pass — a person wading from the knees up holds the arms out over the water, the dead lurch; splash crowns at footfalls + drips off figures in the rain (a precip rain on / a plate surface "wet"); water foley (wade steps, strokes, plunges, climbing out, boats lapping); a `water` jet's spray mist in its core colour (additive at any level: surface swimmers swim / swim_breast / tow / towed / float_face / float_back / z_float cut at their own y, steps climb_out / tow / surface, one water level stage.water { level | depth } read by wade / floodwater / float_debris (+ `level` / `depth` / `link` per object), OBJ puddle, stage.wet, actor dry / stage.dry — guide/water.md); motion 42 (2026-11-23): kit-gap drawing fixes — look "thermal" grades plate cut-outs exactly like the plate (no light patches), cam.roll turns the whole pov_arms layer, hill_sink sinks the pile inside its own outline (what is painted above stays; `hold` keeps a catwalk), a low / dying flame unit (lying bodies, low fire sheets) is a small tongue never a flat lens, far fire rows merge into a ragged band (additive at any level: van doors cab / side / rear, vehicle transport_heli with a rear ramp, the pair carry prop.pair, steps glasses_off / glasses_on, OBJ bed_line, robot was_cut — guide/vehicles.md "Van doors", guide/aircraft.md "Transport helicopter", guide/cast-items.md "Kit gaps 2026-11-23", guide/robots.md "Pieces across a cut", guide/set-pieces.md "Motion 42"); motion 41 (2026-11-23): animals packages 2 + 3 — idle animals look at who is near (ears flick, tails swish / wag, alarm at the dead), a slanting walk draws the three-quarter view, a view step turns through it, the gallop seen head-on / from behind rolls and works its haunches (stampede rear view too); additive at any level: species cat / goat / pig / wolf / feral_dog / chicken, a person's `lead` on a dog, `holding` / hold_animal / put_animal (guide/animals-farm-site.md "Animals packages 2 + 3"); motion 40 (2026-11-23): riot kit + splitting axe — the riot shield in hand 0 stays up in front through every blow / walk (shield guard), a written shove = shield_bash reaching to the shield face, auto kills alternate over the rim (props riot_baton / riot_shield rim / splitting_axe, steps shield_take / shield_pin / split_wood, objects chop_block / woodpile work at any level — guide/riot-axe.md); motion 39 (2026-11-23): an animal walking along the depth turns head-on / away (front / back views, guide/animals-farm-site.md "Weak-spot pass"); motion 38 (2026-11-23): archery — a bow shot during a go shoots on the move (the archery pass itself is additive: crossbow shoot + span, bolts, quick / fire arrows, pull / pick arrows, back / front views — guide/archery.md "Archery pass 2026-11-23"); motion 37 (2026-11-23): backlog visual fixes — a body down / tumbling on a slope lies along it whichever way it faces (≤ 24°, about the hip), pitchfork tine tips at the matrix point, phone_ui notice above the input bar over a thread, one-hand gun aimed by the scale on its own ground in every episode — guide/close-quarters.md "Motion 37"; motion 36 (2026-11-22): extinguisher fixes (spray on the move, jet stopped by a body in it, kneeling composites, the bottle in hand 0) + a blow at a body already killed lands where it lies — guide/extinguisher.md "Motion 36"; motion 35 (2026-11-22): hand to hand — block / parry / slip / duck, exchanges placed in time order, knockouts, slam into a wall — guide/hand-to-hand.md; motion 34 (2026-11-22): living gunmen — rounds that miss on purpose, cover, wound / disarm / surrender — guide/gunmen.md; motion 33 (2026-11-22): fight accuracy — named weapon blows aimed + placed like auto, deck / stair heights, `<blow>~d8` names — guide/fight-matrix.md "Motion 33"; motion 32 (2026-11-22): the fire extinguisher kit — guide/extinguisher.md; motion 31 (owner trial 2026-11-22): stage.atmos far-figure air tint + J/L-cut ambience (its cam.handheld drift was removed 2026-11-23, owner) — src/stage/98_motion_31_export.js; motion 30: H2-E018 v12 fixes — foley: auto foley (2026-11-22, pipeline/h2/foley.mjs → h2/foley.json; guide/foley.md) — natural motion (motion 29, 2026-11-21 light on the figures, motes, notice / under_door, two-person steps embrace / help_up / shoulder / tend — guide/camera-depth.md + everyday-acting.md "Motion 29"; motion 28, 2026-11-21 head turns + feelings (`feel`) — guide/everyday-acting.md "Motion 28"; plate parallax from plate-depth.mjs + slow motion (`stage.slowmo`, any level) — guide/camera-depth.md; motion 27, 2026-11-21 two-wheelers: motorbike / police_bike / dirt_bike / scooter / bicycle in 3-D, mount / dismount / ride_kick / rpose — guide/vehicles.md "Motion 27"; motion 26, 2026-11-21 melee methods: new blows, guard steps, fend / pin / trip / takedown / clinch / stuck — guide/fight-variety.md "Motion 26"; motion 25, 2026-11-21 depth gait in 3-D: front / back walks + runs with knees / elbows bent toward the camera, a reversal along the depth brakes and turns back → side → front — guide/everyday-acting.md "Motion 25"; motion 24, 2026-11-21 3-D vehicles: combine, tractor, cattle_trailer, car, saloon, police_car, pickup, van, box_truck, lorry as real 3-D volumes — heading from the path, `path` curves, steering wheels, riders inside, a true tow — guide/vehicles.md "Motion 24: 3-D vehicles"; motion 23, 2026-11-20 tired / winded: the breath layer on any pose (breath: light / hard / spent, calm, fog), step tired (auto rest pose by place / wound / tool / combat level), step slide_down — guide/everyday-acting.md "Tired, winded, hurt (motion 23)", gate tired-check.mjs; motion 22, 2026-11-20 guns on the move + hand-overs: long guns aimed and fired while walking / backing / strafing (gunfire on a go, step aim_move, go back: true), pump / reload on the move, muzzle_shove, gunfire pb (point blank), give (hand to hand), grab_item (torn off a slot / out of a hand, flung, pick_up later), a grenade drawn from the pouches + throw_grenade, lean_on (seated), set_down surface (onto a table) — guide/close-quarters.md "Guns on the move, hand-overs (motion 22)"; motion 21, 2026-11-20 loadout pass: body item loadout — several weapons in slots back / back2 / chest / shoulder / hip / thigh / chest_knife / back_sword / belt, gun holds patrol / low_ready / shoulder_carry / one_hand_carry / overhead, steps stow / draw / swap / sling_front / pick_up / drop / toss / gun_hold — guide/cast-items.md "Loadout, slings, swaps (motion 21)"; motion 20, 2026-11-20 carry pass: lift onto the shoulder / into the arms / piggyback, carry with a load walk, set_down, support walking — guide/everyday-acting.md "Carry, lift, set down, support (motion 20)"; motion 19, 2026-11-20 laser cut: a laser_blade kill cuts the dead apart — waist / diag / neck / chest hole / arm, a white-hot edge that cools in ≈ 0.45 s, no dust puff — guide/fights-combat.md "Laser cut (motion 19)"; motion 18, 2026-11-19 action-detail pass: trample contact, herd gallop, body heaps, held-pose life, crowd reactions, sink stages — guide "Motion 18 A/B", guide/action-detail.md; motion 17, 2026-11-19 fire pass after H2-E038: slender flames, body flame mantle + full char, jet licks, bonfire over a painted fire — guide/set-pieces.md "Fire (motion 17)"; motion 16, 2026-11-20 E038 pass A: the pitchfork tines-first; motion 15, 2026-11-19 E037 pass C: fall_off rest aim, seated cycles, recorder top, slipped-item colour — guide modules "Motion 15"; motion 14, 2026-11-18 E036 melee pass; motion 13, 2026-11-16 E036 pass: level decks, fall_off, seat fire, climbers / runners shot, fuel char — guide modules "Motion 13"; motion 12, 2026-11-15 E035 pass B: the cleaver in the fight matrix; motion 11, 2026-11-11 E033 pass 2F): guide/everyday-acting.md + guide/ground-fights.md + guide/fight-variety.md + guide/fight-levels.md + guide/fight-matrix.md "On a stair"
  note: "H2 cast — fill hair/headwear/face/body from the libraries in channel/h2/rig.js (HAIR, HEADWEAR, FACEWEAR, BODY, PROPS) following style v4.1 (bare stick figure; identity = hair/headwear + 1–2 accessories; the script's clothing becomes ONE accessory or a colour). Story variants: variants.<name> = overrides + parts:[n]. Then node pipeline/run.mjs h2-cast <ep> → cast book + reel → owner approval (STOP).",
  characters: chars,
  generic_humans: readJson(path.join(CHANNEL_DIR, "h2", "generic_humans.json"), null) ?? {
    note: "crowd / campers / waiting rooms: seeded mix, never a named character's look",
    hair: [["messy_short", "#2b2b2b"], ["messy_short", "#6b4a2f"], ["bob", "#2b2b2b"], ["bob", "#b08a4a"], ["ponytail", "#3b2a20"], ["ponytail", "#c99a52"], ["curly", "#2b2b2b"], ["curly", "#a0703c"], ["bald", ""]],
    headwear: [["", ""], ["", ""], ["", ""], ["beanie", "#7a3b3b"], ["cap", "#3b5f8a"], ["beanie", "#4a6a4a"]],
    body: [["", ""], ["", ""], ["", ""], ["id_badge", "#3a3f44"]],
  },
});
// an existing cast (made before the script carried `combat`, or before 2026-11-08): fill the levels it lacks — never its motion
{ const castP = path.join(H, "cast.json"), cj = readJson(castP, null); let n = 0;
  if (cj && cj.characters) for (const [k, c] of Object.entries(chars)) if (c.combat && cj.characters[k] && !cj.characters[k].combat) { cj.characters[k].combat = c.combat; n++; }
  if (n) { writeJson(castP, cj); log(`cast.json: combat level added to ${n} character(s)`); }
  if (!F.combat) log(`! the script has no \`combat\` field (docs/script-agent-combat-level-prompt.md) — the fights use no combat level (motion 10 needs one: add characters.you.combat by hand, or re-ingest a script that has it)`);
  else log(`combat: You ${chars.you.combat ? `${chars.you.combat.level}${chars.you.combat.gun ? ` (guns ${chars.you.combat.gun})` : ""}${chars.you.combat.arc ? ` · arc ${chars.you.combat.arc.map((a) => `Day ${a.day} → ${a.level}`).join(", ")}` : ""}` : "? (bad level)"}`); }
put("plates.json", { note: "one EMPTY plate per location (no people). `base`: same camera, other light/time. Then plates_meta.json (ground/walk/spots, MEASURED against a known object) + h2/fg/<plate>.json occluders.", plates: {} });
put("plates_meta.json", {});
if (ep.format !== "v5") put("filenotes.json", { note: "one case-file page (design A) per FILE NOTE fact line: { n, kicker, title, ill (insert id), rows: [[icon, text]×3], stamp: [big, small], callouts: [[text, u, v, rot]×2] }. icons: snow cal sun drop clock cup hand door check warn glass teeth thermo sugar bottle bucket eye arrows", pages: {} });
put("inserts.json", { inserts: {} });
// Script system v5: a story is two videos with the SAME people and places. Ep. 2 takes Ep. 1's approved character
// designs (matched by key, name or Ep. 1 `aliases` — e.g. Ep. 1's "figure in the yellow helmet" with aliases ["Ade"])
// and all of Ep. 1's plates (copied by `reuse`, no new drawing) with their coordinates and occluders. Safe to re-run:
// it only fills characters still undesigned here and plates this episode does not have yet.
// A sequel (frontmatter `series: { prev, offset }`, 2026-11-11, docs/series-sequel.md) inherits the previous episode's approved
// cast the same way (and its characters the script no longer lists, e.g. Voss lying dead at the gate, kept as `from_prev`), but NOT
// all of its plates: the recap opening takes only the plates of the shots it re-stages (pipeline/h2/recap-import.mjs).
const SEQUEL = ep.format === "v5" && F.series?.prev;
if (ep.format === "v5" && Number(F.ep) === 2 && F.other_episode) inheritFromEp1(F.other_episode, true);
else if (SEQUEL) inheritFromEp1(F.series.prev, false);

function inheritFromEp1(OTHER, withPlates) {
  let src;
  try {
    src = episodeDir(OTHER);
  } catch {
    return log(`! ${OTHER} is not ingested here — nothing to inherit yet (re-run h2-init after its cast is approved)`);
  }
  if (!fs.existsSync(path.join(src, "h2", "cast.json"))) return log(`! ${OTHER} has no h2/cast.json yet`);
  const rel = path.relative(dir, src).split(path.sep).join("/");
  const c1 = readJson(path.join(src, "h2", "cast.json"), null);
  const castP = path.join(H, "cast.json");
  const cast = readJson(castP);
  const took = [];
  for (const [k, c] of Object.entries(cast.characters)) {
    if (c.hair?.style !== "?") continue; // designed here already
    const hit = Object.entries(c1?.characters || {}).find(([k1, x]) => x.hair?.style !== "?" && [k1, slug(x.name), ...(x.aliases || []).map(slug)].some((key) => key === k || key === slug(c.name)));
    if (!hit) continue;
    const [k1, x] = hit;
    // Ep. 1 variants stay available as id@variant; their `parts` meant Ep. 1's parts
    const variants = Object.fromEntries(Object.entries(x.variants || {}).map(([v, o]) => { const { parts, ...rest } = o; return [v, parts ? { ...rest, ep1_parts: parts } : rest]; }));
    cast.characters[k] = { ...x, variants, name: c.name, role: c.role, who: c.who, script_look: c.script_look, inherited_from: `${OTHER}:${k1}`, ...(c.combat ? { combat: c.combat } : {}) }; // this script's combat level / arc wins
    took.push(k1 === k ? k : `${k}←${k1}`);
  }
  // a sequel also keeps the previous episode's other designed people (recap shots and leftovers such as a body at the gate)
  if (!withPlates) for (const [k1, x] of Object.entries(c1?.characters || {})) {
    if (cast.characters[k1] || x.hair?.style === "?") continue;
    cast.characters[k1] = { ...x, from_prev: true, inherited_from: `${OTHER}:${k1}` };
    took.push(`${k1} (previous episode only)`);
  }
  if (took.length) writeJson(castP, cast);
  log(c1 ? `cast: ${took.length ? `inherited ${took.join(", ")} from ${OTHER} (approved there — only the new characters need approval)` : "nothing new to inherit"}` : `! ${OTHER} has no h2/cast.json yet`);
  if (!withPlates) return log(`plates: a sequel takes only the plates its recap re-stages — node pipeline/h2/recap-import.mjs ${ep.episode_id} (docs/series-sequel.md)`);

  const p1 = readJson(path.join(src, "h2", "plates.json"), { plates: {} }).plates || {};
  const platesP = path.join(H, "plates.json");
  const pj = readJson(platesP);
  const meta1 = readJson(path.join(src, "h2", "plates_meta.json"), {});
  const metaP = path.join(H, "plates_meta.json");
  const meta = readJson(metaP, {});
  const newPlates = [];
  for (const [id, p] of Object.entries(p1)) {
    if (pj.plates[id]) continue;
    pj.plates[id] = { ...p, reuse: `${rel}/h2/plates/${id}.jpg`, inherited_from: OTHER };
    if (meta1[id] && !meta[id]) meta[id] = meta1[id];
    const fg1 = path.join(src, "h2", "fg", `${id}.json`), fg = path.join(H, "fg", `${id}.json`);
    if (fs.existsSync(fg1) && !fs.existsSync(fg)) fs.copyFileSync(fg1, fg);
    newPlates.push(id);
  }
  if (newPlates.length) {
    writeJson(platesP, pj);
    writeJson(metaP, meta);
  }
  log(`plates: ${newPlates.length ? `inherited ${newPlates.length} from ${OTHER} (${newPlates.join(", ")}) — copied by h2-plates, no new drawing` : "nothing new to inherit"}`);
}

// women's hair: show which styles other stories already use, so this story's women get different ones
{
  const WOMEN = ["pixie", "sleek_bob", "high_ponytail", "top_bun", "long_wavy", "curly_cloud", "twin_braids", "side_plait", "short_curls", "long_straight", "twin_buns", "crop", "long_braid", "swept_crop", "curly_puff", "curly_bun", "soft_crop", "blunt_bob", "tight_curls", "side_shave", "dutch_plait", "fringe_pixie", "fringe_bob", "low_bun", "curly_topknot", "tousled_pixie", "stick_bun"]; // H2-E023: curly_bun, soft_crop
  const reg = readJson(path.join(CHANNEL_DIR, "h2", "hair_registry.json"), { stories: {} });
  const story = ep.story?.story_id || F.story_id || ep.episode_id;
  const used = Object.entries(reg.stories || {}).filter(([sid]) => sid !== story).flatMap(([, cs]) => Object.values(cs).map((c) => c.style));
  const free = WOMEN.filter((w) => !used.includes(w));
  log(`women's hair (rig HAIR set v2, catalog: node pipeline/h2/hair-catalog.mjs): unused by other stories → ${free.join(", ") || "none (reuse the least used)"}${reg.stories?.[story] ? `; this story already registered ${Object.values(reg.stories[story]).map((c) => `${c.name} ${c.style}`).join(", ")}` : ""}`);
}

log(`H2 scaffold ready in ${path.relative(path.dirname(dir), H)} — next: design the cast (cast.json), then node pipeline/run.mjs h2-cast ${ep.episode_id}`);
