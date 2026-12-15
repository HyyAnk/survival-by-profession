import { layoutFile } from "../atlas/current/catalogue.mjs";
import { checkPortals } from "../../channel/h3/engine/venue-portals.js";
import { venueVisit, roomPatch } from "./venue/continuity.mjs";
import { prepareVenue } from "../../channel/h3/engine/venue-actions.js";
import { isDoorImpact, stageDoorReactions } from "./compile/attention.mjs";
import { stageArrivals } from "./compile/arrivals.mjs";
import { addSoundCues } from "./compile/sound-cues.mjs";
import { stagingFor, fitCoachGround, reframeCuts, clearRoadside } from "./compile/coach-blocking.mjs";
import { castNotes, remoteCast, backgroundCast } from "./compile/cast-notes.mjs";
import { situationLabel, timedBar, timedStatusCards } from "./compile/scene-clock.mjs";
// S3 scene compiler (docs/script-h3-bridge.md §3 S3, docs/h3-architecture.md "Scene compiler"): a locked, voiced H3 script →
// one H3 stage per Situation Bar (one place = one continuous take) + h3_episode.json files joining them, so agents only
// hand-build what the compiler marks `todo` (fights, mass kills, % SHOW pictures) and fill the gaps it lists.
//
//   node pipeline/h3/compile-scene.mjs <ep> [--parts 1,2] [--scenes 1-4] [--out <dir>] [--estimated-ok] [--no-draft] [--no-film] [--no-aging]
//
// Reads  <ep>/episode.json (ingest), <ep>/timeline.json + voice/voice.json + voice/narration.wav (voice FIRST — an estimated
//        timeline STOPs unless --estimated-ok), episode.json → h3 (Đ3 / Đ4 layout, % STAGE clauses, loadout, props, fortify — read by pipeline/h3/compile/layout.mjs).
// Writes <out> (default <ep>/h3/):
//   stages/sNN_<place>/  world.json (the set: zones, marks, doors, furniture, lamps by the hour, fortify of the day)
//                        cast.json  (rig D from the script looks, hands from hands / loadout)
//                        scene.json (entrances, positions at marks, walks between marks, dialogue: facing + talk + `speech`,
//                                    calm camera from the camera kit, accents only on [BEAT] lines, `todo` stubs)
//                        audio/narration.wav (the stage's own cut, so a stage builds / snapshots alone)
//   pNN[a-z]/h3_episode.json + audio/narration.wav   (one composition per part, ≤ 12 places each)
//   compile_report.json / compile_report.md / gaps.json   (todo stubs, gaps like Đ6 needs, seconds auto vs hand)
// Never touches a stage folder that has `"hand": true` or a todo with `done_by` in its scene.json (hand work): it is kept and
// still listed in its part's episode file; so is every stage of the part left out of --scenes. Delete a folder to recompile it.
import { generateFight } from "./compile/fight.mjs";
import { timeDialogue } from "./speech.mjs";
import { readWav as readDialogueWav } from "../lib/pauses.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readJson, writeJson, ensureDir, parseArgs, episodeDir, loadConfig, ROOT as ROOT_DIR } from "../lib/common.mjs";
import { checkActionClock, directReaction, directionPlan, namedHero, performanceAngle } from "./compile/direction.mjs";
import { spatialDirector } from "./compile/spatial.mjs";
import { clearCrowdLane, crowdAngle, frameCrowdDoors } from "./compile/crowd-blocking.mjs";
import { auditFilm, finishFilmQA, filmSummary, qualityLines } from "./compile/film-qa.mjs";
import { planWardrobe } from "./compile/wardrobe-mix.mjs";
import { planHatMotion, hatLines } from "./compile/hat-motion.mjs";
import { carryHats, hatRoom, hatSourceScenes } from "./compile/hat-continuity.mjs";
import { accessoryPlan, accessoryHistory, auditAccessories } from "./compile/wardrobe-qa.mjs";
import { planWardrobeProgression, progressionLines, retainedWardrobeChanged, wardrobeAt } from "./compile/wardrobe-progression.mjs";
import { planColours } from "./compile/wardrobe-colour.mjs";
import { simulateCrowds } from "./compile/crowd-audit.mjs";
import { directedGroup, directCrowds } from "./compile/crowd-direction.mjs";
import { directPerformance } from "./compile/performance.mjs";
import { performanceMemory, restoreHands } from "./compile/performance-state.mjs";
import { visualLine } from "./bridge/beats.mjs";
import { castIds } from "../lib/script.mjs";
import { seriesOf } from "../lib/sequel.mjs";
import { placeOfBar, barPlace } from "../lib/atlas-sites.mjs";
import { bindEpisode, readLayouts, layoutFor, stageFor, propItems, handsFor, fortifyFor, zoneStateOn, words, placeKey, ALIGN } from "./compile/layout.mjs";
import { buildSet } from "./compile/set.mjs";
import { dressStage } from "./compile/dressing.mjs";
import { loadOrMakePlan, planLayout, shellFrom } from "./compile/building-plan.mjs";
import { venues } from "./venue/registry.mjs";
import { installFilmSet, loadFilmSets, reviewOutput } from "./venue/film-sets.mjs";
import { prepareProps } from "./film-props/e047.mjs";
import { rehearseScene } from "./film-props/rehearsal/direction.mjs";
import { directFilmActing } from "./compile/film-acting/direction.mjs";
import { stageHandModel } from "./compile/film-acting/contract.mjs";
import { resolveCityAnchor } from "./compile/city-anchor.mjs";
import { resolveAtlasSite, classifyPlace } from "./compile/templates.mjs";
import { compileShowForScene } from "./compile/show.mjs";
import { leftShield } from "./compile/shield.mjs";
import { compileSceneProps } from "./compile/props.mjs";
import { compileLoot } from "./compile/loot.mjs";
import { compileSurvival } from "./compile/survival.mjs";
import { resolveStageAmbience, planSceneMusicCues, planEpisodeMusicCues } from "./audio-score.mjs";
import { planEmphasis } from "./compile/emphasis.mjs";
import { paceSequence } from "./compile/pacing.mjs";
import { anchorCut, frameThreshold, retryAnchor, storySet } from "./compile/story-anchor.mjs";
import { directSequence } from "./compile/continuity.mjs";
import { camGate } from "./cam-gate.mjs";
import { hash32 } from "../../channel/atlas/kit/kit.mjs";
import { wardrobeForPerson, wardrobeForGroup } from "./compile/cast-wardrobe.mjs";
import { castIdentity, livingRoster } from "./compile/cast-identity.mjs";
import { castFromLook, groupCount, VERBS, COMBAT, NEGATED, STATE_CLIPS, ZOMBIE_STATE, VEH_BOARD_RE, VEH_ALIGHT_RE, VEH_DRIVE_RE, VEH_SWERVE_RE, VEH_BRAKE_RE, VEH_REVERSE_RE, VEH_STUNT_RE } from "./compile/lexicon.mjs";
import { swimSegments } from "./compile/motion-context.mjs";
import { postureSegment, postureStates } from "./compile/postures.mjs";
import { detectSceneVehicles, compileSceneVehicles, isCastVehicleEntry } from "./compile/vehicles.mjs";
import { vehicleAt, vehiclePoint, vehicleBox } from "../../channel/h3/engine/motion-vehicle.js";
import { clearVehicleStage } from "./compile/vehicle-clear.mjs";
import { compileCrowds } from "../../channel/h3/engine/crowd-sim.js";

const CROWD_MAX = 12; // foreground rig3 actors kept for one group; excess dead go into scene.crowds[] (crowd-sim.js / crowd.js)
const WALK = 1.35; // m/s (pace scale: walk = 100 %)
// Pace of a walk by the time its line gives (owner pace scale 2026-12-09, engine/pace.js): a move that would arrive well after
// its line goes faster — walk → brisk walk (hurry 1.2) → jog (200 %) → sprint (280 %, the `run` clip) — or sets off before
// its line (pre-roll, owner 2026-11-28: arrivals look ahead), instead of only reporting a gap. A calm scene tops out at a jog.
const PACES = { walk: { k: 1.0, clip: "walk" }, brisk: { k: 1.2, clip: "walk" }, jog: { k: 2.0, clip: "jog" }, sprint: { k: 2.8, clip: "run" } };
const PACE_SLACK = 1.0; // s a move may run on past its line and still count as on time
const PACE_LATE = 2.0; // s past its line: still late at the top pace → a gap
const PREROLL_MAX = 3.0; // s a move may set off before its line
const BODY_CLEAR = 0.6; // m: a living person standing nearer than this to a body that lies there → a gap (owner 2026-12-09: corpses are ground)
const PROXIMITY_CLEAR = 2.0; // m: loose active zombie within this distance of an idle living person outside a fight
const PROXIMITY_TIME = 3.0; // s: continuous idle proximity before flagging PROXIMITY_DEAD gap
const r2 = (n) => Math.round(n * 100) / 100, r3 = (n) => Math.round(n * 1000) / 1000;
const yawTo = (a, b) => r3(Math.atan2(b[0] - a[0], b[1] - a[1]));
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const args = parseArgs();
const epArg = args._[0];
if (!epArg) { console.error("usage: node pipeline/h3/compile-scene.mjs <ep> [--parts 1,2] [--scenes 1-4] [--out dir] [--estimated-ok] [--no-draft]"); process.exit(1); }
const epDir = episodeDir(epArg);
const ep = readJson(path.join(epDir, "episode.json"), null);
if (!ep) { console.error(`STOP: no episode.json in ${epDir} — ingest first`); process.exit(2); }
if (ep.method !== "H3") { console.error(`STOP: ${ep.episode_id} is ${ep.method}; the scene compiler builds H3 scripts only`); process.exit(2); }
const tl = readJson(path.join(epDir, "timeline.json"), null);
if (!tl) { console.error("STOP: no timeline.json — run the voice first (node pipeline/run.mjs voice <ep>; voice first, owner 2026-12-03)"); process.exit(2); }
if (tl.estimated && !args["estimated-ok"]) { console.error("STOP: timeline.json is estimated — voice first (owner 2026-12-03); --estimated-ok only for a deliberate test"); process.exit(2); }
const voice = readJson(path.join(epDir, "voice", "voice.json"), { lines: {} });
const OUT = path.resolve(args.out || path.join(epDir, "h3"));
if (args["finger-contact"] && !args["film-acting"]) throw new Error("--finger-contact requires --film-acting");
if (args["film-acting"] && !args.rehearse) throw new Error("--film-acting requires --rehearse");
if (args.rehearse && !args["film-props"]) throw new Error("--rehearse requires --film-props and a local film set review");
if (args["film-props"] && !args["film-sets"]) throw new Error("--film-props requires --film-sets --sets-local and a review output");
if (args["film-sets"]) reviewOutput(epDir, OUT, args["sets-local"]);
const front = ep.front || {};
checkActionClock(ep.lines, tl.entries);
const T = new Map(tl.entries.map((e) => [e.id, e]));
const roster = castIds(front);
const staging = stagingFor(ep, readJson(path.join(epDir, "staging.json"), null));
// Đ3 / Đ4 data (ingest → episode.json → h3, pipeline/lib/layout.mjs); without it every place is a stand-in room
if (!bindEpisode(ep)) console.log("[S3] no episode.json → h3 (the script uses no layout / loadout blocks): stand-in rooms, empty hands");
const layouts = readLayouts();
const props = propItems();
const draftFights = !args["no-draft"];
const NARR = path.join(epDir, "voice", "narration.wav");

const pick = (spec) => {
  if (!spec) return null;
  const set = new Set();
  for (const part of String(spec).split(",")) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (m) for (let i = Number(m[1]); i <= Number(m[2] ?? m[1]); i++) set.add(i);
  }
  return set;
};
const wantParts = pick(args.parts), wantScenes = pick(args.scenes);
const skipSeg = new Set([ep.roles?.scorecard, ep.roles?.coda].filter((x) => x != null));
const cfg = loadConfig();

// ---------- the scenes (one per Situation Bar) ----------
const scenes = [];
for (const l of ep.lines) {
  if (skipSeg.has(l.segment)) continue;
  if (l.kind === "bar") {
    const bar = timedBar(l, T.get(l.id), scenes.at(-1)?.bar, front.cold_open);
    scenes.push({ n: l.scene, part: l.part, bar, cast: null, lines: [], cards: [] });
  }
  const sc = scenes[scenes.length - 1];
  if (!sc || sc.n !== l.scene) continue;
  if (l.kind === "cast") sc.cast = castNotes(l, roster);
  if (l.kind === "card") {
    const t = T.get(l.id);
    if (t && t.start != null) sc.cards.push({ ...l, t0: t.start, t1: t.end ?? t.start + 3.2 });
  }
  if (l.kind === "narration" || l.kind === "action") {
    const t = T.get(l.id);
    if (!t || t.start == null) continue;
    sc.lines.push({ ...visualLine(l), t0: t.start, t1: t.end ?? t.start + 2 });
  }
}

// Ending lines (Scorecard + "The <job> file closed.")
const scoreNar = ep.lines
  .filter((l) => skipSeg.has(l.segment) && l.kind === "narration")
  .map((l) => {
    const t = T.get(l.id);
    return t && t.start != null ? { ...l, start: t.start, end: t.end ?? t.start + 2 } : null;
  })
  .filter(Boolean);
const closingLine = [...scoreNar].reverse().find((l) => /(^|\s)file closed\.?$/i.test(String(l.text || "").trim())) || null;
const scoreLines = closingLine ? scoreNar.filter((l) => l.id !== closingLine.id) : scoreNar;
const scoreStart = scoreLines.length ? scoreLines[0].start : null;
const fileClosedStart = closingLine ? Math.max(scoreStart ?? 0, closingLine.start - Number(cfg.edit?.file_card_lead_s ?? 2.2)) : null;
const endingStart = scoreStart ?? fileClosedStart;

for (let i = 0; i < scenes.length; i++) {
  const s = scenes[i];
  s.start = T.get(s.bar.id)?.start ?? s.lines[0]?.t0 ?? s.cards[0]?.t0 ?? 0;
  const next = scenes[i + 1];
  const nextStart = next ? T.get(next.bar.id)?.start : null;
  const lastNarrEnd = s.lines.length ? s.lines[s.lines.length - 1].t1 : s.start + 2;
  const lastCardEnd = s.cards.length ? s.cards[s.cards.length - 1].t1 : 0;
  const lastEnd = Math.max(lastNarrEnd, lastCardEnd);
  if (i === scenes.length - 1 && endingStart != null && endingStart > lastEnd - 0.1) {
    s.end = endingStart;
  } else {
    s.end = nextStart != null && (next.part === s.part || next.bar?.recap || s.bar?.recap) ? nextStart : lastEnd + 0.8;
  }
}
const recapScene = scenes.find((s) => s.bar?.recap) || null;
const storyScenes = scenes.filter((s) => !s.bar?.recap);
{
  let runningDay = 0;
  for (const s of storyScenes) {
    const b = s.bar || {};
    if (b.memory) s.day = b.memory_day ?? 0;
    else if (b.cold) s.day = b.cold_day ?? runningDay;
    else if (b.exhibit) s.day = b.exhibit_day ?? runningDay;
    else {
      if (b.day != null) runningDay = b.day;
      s.day = b.day ?? runningDay;
    }
  }
}
const worldId = front.world?.id || "W01";
const episodeSeed = (hash32(String(ep.episode_id || front.story_id || "H3")) % 99991) + 1;
const chosen = storyScenes.filter((s) => (!wantParts || wantParts.has(s.part)) && (!wantScenes || wantScenes.has(s.n)) && (s.lines.length || s.cards.length));
const filmSets = args["film-sets"] ? await loadFilmSets(ep, {
  places: args["stages-only"] ? chosen.map(s => placeOfBar(front, s.bar.text)?.place) : undefined,
}) : null;
if (!chosen.length && !recapScene) { console.error("STOP: no scene with voiced lines in the selection"); process.exit(2); }

const report = { episode: ep.episode_id, compiled_at: new Date().toISOString(), align: ALIGN, stages: [], gaps: [], totals: {} };
const filmProps = args["film-props"] ? await prepareProps(ep, props) : null;
if (filmProps) report.filmProps = filmProps.inventory;
if (ep.bridge) report.bridge = {sha256: ep.bridge.sha256, start: ep.bridge.start, requests: ep.bridge.requests};
const gapSeen = new Set();
const gap = (stage, g) => {
  const key = `${g.kind}|${g.what}`;
  (stage.gaps ||= []).push(g);
  if (!gapSeen.has(key)) { gapSeen.add(key); report.gaps.push({ ...g, first: stage.id }); }
};
for (const p of props) if (!p.id && !filmProps?.inventory[p.prop]) report.gaps.push({ kind: "item", what: `prop "${p.name}" has no items.json model${p.wanted ? ` (asked for "${p.wanted}")` : ""}${p.look ? ` — ${p.look}` : ""}`, first: "frontmatter" });

// ---------- people ----------
const roleOf = (c) => c?.role || "";
const femaleOf = (c) => /^f/i.test(String(c?.voice?.sex || c?.sex || c?.track || "")) || c?.role === "heroine";
/** Match a % CAST / % STAGE / sentence name to a roster id ("the custody sergeant" → pruitt, "Rhona" → rhona). */
function rosterMatch(name) {
  const w = words(name);
  if (!w.length) return null;
  if ((w.length === 1 && w[0] === "you") || namedHero(name, front)) return "you";
  for (const [id, c] of roster) {
    if (id === "you") continue;
    const pool = new Set([...words(id.replace(/_/g, " ")), ...words(c.name), ...words(c.who)]);
    if (w.every((x) => pool.has(x))) return c.id || id;
  }
  return null;
}
const isDeadState = (s) => /\b(dead|infected|turned|zombies?|undead|biters?)\b/i.test(s);
/** script `combat` (ELITE | { level, gun_level, arc: [{ day, level }] }) → the cast's `combat` on that day, or null */
function combatLevelOf(src, day) {
  if (!src) return null;
  const o = typeof src === "string" ? { level: src } : src;
  let level = o.level;
  for (const a of [].concat(o.arc || []).sort((x, y) => (x.day ?? 0) - (y.day ?? 0))) if (day != null && (a.day ?? 0) <= day && a.level) level = a.level;
  if (!level || !/^(ELITE|SKILLED|ORDINARY|SPECIAL)/i.test(String(level))) return null;
  return { level: String(level).toUpperCase().match(/ELITE|SKILLED|ORDINARY|SPECIAL/)[0], ...(o.gun_level ? { gun: String(o.gun_level).toUpperCase() } : {}) };
}

function peopleOf(scene, stage, crowdsOut = null) {
  const items = scene.cast?.cast?.items || [{ who: "You", state: "" }];
  const people = [];
  const counters = {};
  for (const it of items) {
    const state = it.state || "";
    if (remoteCast(state)) continue;
    if (isCastVehicleEntry(it.who, state)) continue;
    const numbered = groupCount(it.who);
    const dead = isDeadState(state) || isDeadState(it.who);
    const known = !numbered && rosterMatch(it.who);
    const directed = !dead && directedGroup(scene.lines, it.who, numbered, known && roster.get(known)?.role !== "extras");
    const g = directed || numbered;
    if (g) {
      const noun = g.noun.toLowerCase();
      const extra = [...roster.values()].find((c) => c.role === "extras" && words(c.who).some((x) => words(noun).includes(x)));
      const prefix = dead ? "dead" : noun.replace(/s$/, "").replace(/[^a-z]+/g, "_");
      // Living crowds > CROWD_MAX use the Crowd Engine (crowd-sim.js / crowd.js) directly; keep foreground actors only if
      // needed by a fight/bite/turn or keep 0 static mannequins when the whole group is a background evacuation crowd.
      const sceneTxt = [scene.cast?.stage || "", ...scene.lines.map((l) => l.text)].join(" ");
      const needsFgLiving = !dead && (
        scene.lines.some((l) => (l.tags || []).includes("FIGHT"))
        || /\b(bites?|bitten|turns[,.]|eyes? (?:gone|go|snap)|pinning|wrestling)\b/i.test(sceneTxt)
      );
      const useCrowd = g.n > CROWD_MAX || (directed && !needsFgLiving);
      const n = useCrowd
        ? (dead ? CROWD_MAX : (needsFgLiving ? Math.min(2, g.n) : 0))
        : g.n;
      if (useCrowd) {
        if (crowdsOut) {
          counters[`${prefix}_crowd`] = (counters[`${prefix}_crowd`] || 0) + 1;
          crowdsOut.push({
            id: `${prefix}_crowd${counters[`${prefix}_crowd`]}`,
            living: !dead,
            count: g.n - n,
            total: g.n,
            fgCount: n,
            who: it.who,
            noun,
            groupWords: words(noun),
            state,
            look: extra?.look || "",
          });
        } else if (!dead) {
          gap(stage, { kind: "other", what: `living crowd: "${it.who}" drawn as ${n} bodies` });
        }
      }
      for (let k = 0; k < n; k++) {
        counters[prefix] = (counters[prefix] || 0) + 1;
        people.push({ id: `${prefix}${counters[prefix]}`, group: dead ? "dead" : noun, groupNoun: noun, groupIndex: k, groupWords: words(noun), zombie: dead, state, look: extra?.look || "", note: state });
      }
      continue;
    }
    if (isCastVehicleEntry(it.who, state)) continue;
    const id = /^you\b/i.test(it.who.trim()) ? "you" : rosterMatch(it.who);
    if (id) {
      const c = roster.get(id) || [...roster.values()].find((x) => x.id === id) || {};
      people.push({ id, char: c, zombie: dead, state, look: c.look || (id === "you" ? front.protagonist?.look : "") || "", female: femaleOf(c), protagonist: id === "you" });
    } else {
      const prefix = (words(it.who).pop() || "extra").replace(/[^a-z]+/g, "_");
      counters[prefix] = (counters[prefix] || 0) + 1;
      people.push({ id: `${prefix}${counters[prefix] > 1 ? counters[prefix] : ""}`, extraName: it.who, zombie: dead, state, look: "", groupWords: words(it.who) });
      gap(stage, { kind: "other", what: `% CAST "${it.who}" is no character in the frontmatter — drawn as an extra` });
    }
  }
  if (!people.some((p) => p.id === "you")) people.unshift({ id: "you", char: roster.get("you"), protagonist: true, female: femaleOf(roster.get("you")), look: front.protagonist?.look || "", state: "" });
  return people;
}

// who does a % STAGE / sentence word mean → list of people
function resolveWho(who, people) {
  const w = String(who).toLowerCase().trim();
  if (w === "you") return people.filter((p) => p.id === "you");
  if (/^(dead|zombies?|infected|prisoners?|biters?|the dead)$/.test(w)) return people.filter((p) => p.zombie);
  const byId = people.filter((p) => p.id === w || p.char?.id === w);
  if (byId.length) return byId;
  const rid = rosterMatch(w);
  const byRoster = rid ? people.filter((p) => p.id === rid) : [];
  if (byRoster.length) return byRoster;
  const ww = words(w).map((x) => x.replace(/s$/, ""));
  return people.filter((p) => (p.groupWords || []).some((g) => ww.includes(g.replace(/s$/, ""))));
}

/** The subject of a sentence: dialogue speaker, "You …", a named character, a group noun, or the dead. */
function subjectOf(line, people) {
  if (line.direction) return people.find(p => p.id === line.direction.actor) || null;
  if (line.dialogue) return people.find((p) => p.id === line.speaker) || null;
  const t = line.text.trim();
  if (/^you\b/i.test(t) || namedHero(t, front)) return people.find((p) => p.id === "you");
  const head = t.split(/[,:;]/)[0];
  for (const p of people) {
    if (p.id === "you" || p.zombie) continue;
    const c = p.char;
    const names = [c?.id, ...(c?.name ? String(c.name).split(/\s+/) : []), c?.who].filter(Boolean);
    if (names.some((n) => new RegExp(`^(the\\s+)?${String(n).replace(/[^a-z0-9 ]/gi, "")}\\b`, "i").test(head.replace(/['’]s\b/, "")))) return p;
  }
  if (/^(he|she)\b/i.test(t)) return null;
  return null;
}

// ---------- one stage ----------
async function compileStage(scene, memory, selection) {
  const entry = placeOfBar(front, scene.bar.text);
  const bp = barPlace(scene.bar.text);
  const placeName = entry?.place || bp || `scene ${scene.n}`;
  const id = `s${String(scene.n).padStart(2, "0")}_${placeKey(placeName).replace(/\s+/g, "_").slice(0, 24)}`;
  const stage = { id, scene: scene.n, part: scene.part, place: placeName, bar: scene.bar.text, start: r3(scene.start), end: r3(scene.end), gaps: [], todo: [] };
  const brief = ep.bridge?.scenes.find(s => s.n === scene.n && s.part === scene.part);
  if (brief) stage.brief = brief;
  const dir = path.join(OUT, "stages", id);
  const old = readJson(path.join(dir, "scene.json"), null);
  const roomOverride = front.continuityChanges?.[scene.n]?.room;
  const roomLabel = roomOverride ?? placeName;
  const isolated = scene.bar.memory || scene.bar.cold || scene.bar.exhibit || scene.bar.prologue || scene.bar.recap;
  function resumeHats() {
    if (isolated || !hatSources.has(scene.n)) return;
    const world = old && readJson(path.join(dir,"world.json"),null);
    if (!world || !old.hatMotions?.length || retainedWardrobeChanged(wardrobePlan,scene,old)) {
      missingHatRooms.set(roomLabel,id);
      return;
    }
    carryHats(hatRooms,hatRoom(world,placeName,roomOverride),{hatMotions:old.hatMotions.filter(h => !h.resting)});
  }
  if (selection === "replay") {
    resumeHats();
    memory.resume(old);
    return null;
  }
  // hand work is never overwritten: "hand": true, or a todo someone finished (done_by) — delete the stage folder to recompile it
  // a scene left out of --scenes keeps what it has (the part's episode file still lists it)
  const keep = (why) => {
    resumeHats();
    memory.resume(old);
    if (retainedWardrobeChanged(wardrobePlan, scene, old))
      gap(stage, {kind:"film-qa", priority:"production", scene:scene.n, what:`[WARDROBE_RETAINED] Wardrobe plan changed for retained ${id}. Review the cast before using this take.`});
    const todo = [].concat(old.todo || []);
    Object.assign(stage, { kept: why, duration: old.duration, todo, fight_s: r3(todo.filter((t) => t.kind === "fight").reduce((s, t) => s + (t.t1 - t.t0), 0)), people: Object.keys(old.actors || {}).length, shots: old.camera?.shots?.length ?? 0, speech: (old.speech || []).length });
    console.log(`  ${id}: kept (${why})`);
    return { stage, dir, duration: old.duration };
  };
  if (selection === "keep" && old) return keep("not in --scenes");
  if (old?.hand || [].concat(old?.todo || []).some((t) => t.done_by)) return keep(old.hand ? 'hand-finished, "hand": true' : "hand-finished, a todo done_by");
  const day = scene.day ?? scene.bar.day ?? scene.bar.cold_day ?? scene.bar.exhibit_day ?? scene.bar.memory_day ?? 0;
  const hm = situationLabel(scene.bar, front.cold_open).match(/\b(\d{1,2}):(\d{2})\b/);
  const hour = hm ? Number(hm[1]) + Number(hm[2]) / 60 : 12;
  const layout0 = layoutFor(layouts, entry, bp);
  // zone states of the day (`then` changes): lost / held decide where the dead wander
  let layout = layout0 && { ...layout0, zones: layout0.zones.map((z) => ({ ...z, state: zoneStateOn(placeName, z.id, day) || z.state })) };
  const blocking = staging[scene.n];
  if (blocking?.exterior && layout) {
    layout = { ...layout, outdoor: true, zones: layout.zones.map(z => ({ ...z, outdoor: true })) };
  }
  for (const g of layout0?.gaps || []) gap(stage, g);
  if (!entry) gap(stage, { kind: "place", what: `bar "${bp}" matches no building_map entry` });
  // fortify: built on day D shows from the NEXT visit of the place (it is built during the scene that tells it)
  const fortify = fortifyFor(placeName, day).filter((f) => f.day < day || visited.has(placeKey(placeName)));
  visited.add(placeKey(placeName));
  const sceneText = [scene.bar.text, scene.cast?.text || "", ...scene.lines.map((l) => l.text)].join(" ");
  if (/\b(?:skydiv(?:e|es|ing)|free[- ]?fall(?:ing)?|parachut(?:e|es|ing))\b/i.test(sceneText))
    gap(stage, { kind: "layout", what: "Aerial sequence needs motion.parachute with authored height, open and land times" });
  const atlasPre = resolveAtlasSite({ site: entry?.site || null, homeCity: front.home_city || null, place: placeName, look: entry?.look || "", bar: scene.bar.text });
  const clsPre = classifyPlace(placeName, entry?.look || "", scene.bar.text, atlasPre, (layout?.zones || []).some((z) => !z.outdoor));
  const filmSet = filmSets?.({ place: placeName, scene: scene.n, day, layout: structuredClone(layout), coaches: blocking?.coaches });
  if (filmSet) layout = filmSet.layout;
  const cityAnchor = filmSet ? null : await resolveCityAnchor({
    atlasSite: atlasPre,
    category: blocking?.pavement ? "street" : layout?.category || clsPre.category,
    outdoor: layout?.outdoor ?? clsPre.outdoor,
    wantDoorKind: (layout?.doors || []).find((d) => (d.between || []).includes("outside"))?.kind || null,
  });
  // building plan (compile/building-plan.mjs, docs/h3-hero-sets.md "Building plans"): a site with no script layout
  // whose type has a room program becomes ONE saved building — this scene shows its room + the door neighbours
  const venue = !layout?.zones?.length && entry?.site && !args["no-plan"] &&
    venues.resolve({ category: clsPre.category, site: entry.site, venueId: entry.venueId });
  if (venue && ((cityAnchor && !cityAnchor.outdoor) || (venue.program.vessel && !venue.program.site))) {
    const cityJson = cityAnchor && readJson(layoutFile(cityAnchor.layout), null);
    const shell = shellFrom(cityAnchor, cityJson, venue.program);
    if (venue.program.site && !shell) throw new Error("Missing matched atlas lot for " + entry.site);
    const canonPlan = /^H3-E0\d\d$/.test(String(ep.episode_id)) && !args["sets-local"];
    const planFile = canonPlan ? path.join(ROOT_DIR, "channel", "atlas", "sets", entry.site, "_plan.json") : path.join(OUT, "sets", `${entry.site}__plan.json`);
    const got = loadOrMakePlan({ file: planFile, category: clsPre.category, shell, seed: hash32(`${entry.site}:plan`), site: entry.site, venueId: entry.venueId });
    const pl = got && planLayout(got.plan, { place: placeName, bar: scene.bar.text, look: entry.look || "" });
    if (pl) {
      layout = pl;
      stage.plan = { file: path.relative(ROOT_DIR, planFile).replace(/\\/g, "/"), room: pl.focus, rooms: pl.zones.map((z) => z.id), reused: got.reused };
      for (const n of got.plan.notes || []) gap(stage, { kind: "layout", what: `building plan: ${n}` });
    } else if (got) gap(stage, { kind: "layout", what: `building plan: "${placeName}" names no room of the ${clsPre.category} plan (stand-in layout used)` });
  }
  const coaches = filmSet?.coaches ?? blocking?.coaches;
  const vehDet = coaches
    ? { coaches, vehicles: coaches, estDist: 0 }
    : detectSceneVehicles({ scene, front, entry, placeName, hour, cityAnchor, layout });
  if (vehDet.nonRoadNotice) gap(stage, { kind: "layout", what: vehDet.nonRoadNotice, at: stage.id });
  const set = buildSet(layout, {
    name: `${placeName} · ${scene.bar.text.split("·")[1]?.trim() || ""}`,
    hour,
    day,
    worldId,
    // a building plan is furnished from its site's seed: the same desks / cabinets in every scene and episode
    seed: layout?.plan && entry?.site ? hash32(`${entry.site}:set`) : episodeSeed,
    sceneText,
    fortify,
    site: entry?.site || null,
    place: placeName,
    look: entry?.look || "",
    bar: scene.bar.text,
    homeCity: front.home_city || null,
    cityAnchor,
    roadSpan: vehDet.roadSpan,
  });
  if (filmSet) {
    installFilmSet(set, filmSet);
    stage.filmSet = filmSet.info;
  } else {
    if (blocking?.clearRoadside) clearRoadside(set.world);
    fitCoachGround(set.world, blocking?.coaches);
  }
  for (const g of set.gaps) gap(stage, g);
  if (args["no-film"]) set.world.look = { ...set.world.look, mode: "ink" };
  if (set.world?.city && vehDet.vehicles.length && vehDet.estDist > 45) {
    set.world.city.stage = {
      ...(set.world.city.stage || {}),
      r0: Math.max(set.world.city.stage?.r0 ?? 60, vehDet.estDist + 25),
      r1: Math.max(set.world.city.stage?.r1 ?? 95, vehDet.estDist + 65),
    };
  }
  const DEF_SOLID_SIZE = { booking_desk: [2.8, 1.05, 0.95], counter: [2.4, 1.0, 0.8], desk: [1.5, 0.75, 0.75], bed: [1.1, 0.6, 2.0], bunk_bed: [1.1, 1.7, 2.0] };
  const solids = [];
  for (const x of set.world.prefabs || []) {
    if (!x?.pos) continue;
    const isNamedSolid = /^(booking_desk|counter|desk|bed|bunk_bed)$/.test(x.type || "");
    const sz = Array.isArray(x.size) ? x.size : (isNamedSolid ? DEF_SOLID_SIZE[x.type] : null);
    if (!sz || sz[1] < 0.45) continue;
    if (x.collider === "solid" || isNamedSolid) {
      const cy = Math.abs(Math.cos(x.yaw || 0)), sy = Math.abs(Math.sin(x.yaw || 0));
      const hx = (cy * sz[0] + sy * sz[2]) / 2;
      const hz = (sy * sz[0] + cy * sz[2]) / 2;
      solids.push({ id: x.id, type: x.type, cx: x.pos[0], cz: x.pos[2], hx, hz });
    }
  }
  const D = r3(scene.end - scene.start);
  const L = scene.lines.map((l) => ({ ...l, a: r3(l.t0 - scene.start), b: r3(l.t1 - scene.start) }));
  const st = stageFor(scene);
  const crowdSpecs = [];
  const people = withHands(peopleOf(scene, stage, crowdSpecs), day, st.hands);
  const P = new Map(people.map((p) => [p.id, p]));
  const performanceGap = (r, reason) => gap(stage, { kind:"performance", priority:"production",
    scene:scene.n, line:r.line, what:(r.line ?? id) + " · " + reason });
  if (memory.missing) performanceGap({}, "Recompile from scene " + memory.missing + " to verify prior state");
  restoreHands(P, st.hands, memory.opening.props, props, performanceGap);
  for (const raw of st.raw) gap(stage, { kind: "layout", what: `% STAGE part not by marks: "${raw}" (kept for the fight agent)` });
  // where people go when the script places nobody: the plan's room of the scene, else the biggest zone
  const mainZone = (zones) => (layout?.focus && set.zones.get(layout.focus)) || zones.reduce((a, b) => ((b.x1 - b.x0) * (b.z1 - b.z0) > (a.x1 - a.x0) * (a.z1 - a.z0) ? b : a));
  const markOf = (mid) => {
    const m = set.marks.get(mid) || set.marks.get(layout?.alias?.[mid]); // a zone off the set / outside = its door
    if (!m) gap(stage, { kind: "layout", what: `% STAGE mark "${mid}" is not in the layout` });
    return m;
  };

  // --- start positions ---
  const ringOff = (k) => (k === 0 ? [0, 0] : [Math.cos(k * 2.4) * 0.85 * Math.ceil(k / 6), Math.sin(k * 2.4) * 0.85 * Math.ceil(k / 6)]);
  const used = new Map(); // mark → count
  const place = (p, m, how, note) => {
    const k = used.get(m.id) || 0;
    used.set(m.id, k + 1);
    const o = ringOff(k);
    let pos = [m.stand[0] + o[0], m.stand[1] + o[1]];
    if (how === "from" && p.zombie && !/^(door|double_door|shutter|cell|doorway|stair)$/.test(m.kind)) how = "at";
    if (how === "from" && p.zombie && m.wall) {
      // the dead come from behind a door: they wait outside the set until their line
      const out = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[m.wall];
      pos = [m.x + out[0] * (1.4 + 0.5 * Math.floor(k / 3)) + (out[0] ? 0 : ((k % 3) - 1) * 0.7), m.z + out[1] * (1.4 + 0.5 * Math.floor(k / 3)) + (out[1] ? 0 : ((k % 3) - 1) * 0.7)];
      p.behind = m.id;
      p.behindOrig = m.id;
    }
    p.pos = pos.map(r3);
    p.how = how; p.mark = m.id; p.note = note || p.note || "";
  };
  const matchCrowdSpec = (whoStr) => {
    const ww = words(whoStr).map((x) => x.replace(/s$/, ""));
    return crowdSpecs.find((cr) => cr.groupWords.some((g) => ww.includes(g.replace(/s$/, ""))) || /\b(crowd|people|everyone|civilians)\b/i.test(whoStr));
  };
  const assign = (list, how) => {
    for (const tok of list) {
      const m = markOf(tok.mark);
      if (!m) continue;
      const who = resolveWho(tok.who, people).filter((p) => !p.pos);
      if (!who.length) {
        const cr = matchCrowdSpec(tok.who);
        if (cr) { cr[`stage_${how}`] = m.id; continue; }
        gap(stage, { kind: "layout", what: `% STAGE "${tok.who} ${how} ${tok.mark}": nobody in % CAST by that name` });
        continue;
      }
      // "dead at X" takes ONE body per token (the next tokens place the others); a group noun takes the whole group
      const take = /^(dead|zombies?|infected|prisoners?|the dead)$/.test(tok.who) && !/from/.test(how) ? who.slice(0, 1) : who;
      for (const p of take) { place(p, m, how, tok.note); if (how === "from") p.from = m.id; }
    }
  };
  assign(st.at, "at");
  assign(st.from, "from");
  for (const tok of st.to || []) {
    const m = set.marks.get(tok.mark) || set.marks.get(layout?.alias?.[tok.mark]);
    const cr = m && matchCrowdSpec(tok.who);
    if (cr) cr.stage_to = m.id;
  }
  // dead without a token: share the at-tokens of the dead round-robin (from the second), else the lost zone
  const deadTok = st.at.filter((t) => /^(dead|zombies?|prisoners?|infected)$/.test(t.who));
  let rr = 1;
  for (const p of people.filter((x) => !x.pos)) {
    if (p.zombie && deadTok.length) { const t = deadTok[rr++ % deadTok.length]; const m = set.marks.get(t.mark); if (m) { place(p, m, "at", t.note); continue; } }
    const zones = [...set.zones.values()];
    const Z = (p.zombie && zones.find((z) => z.state === "lost")) || mainZone(zones);
    const k = used.get(`zone:${Z.id}`) || 0;
    used.set(`zone:${Z.id}`, k + 1);
    const o = ringOff(k + 1);
    const c0 = (Z.id === layout?.focus && layout?.focusAt) || [(Z.x0 + Z.x1) / 2, (Z.z0 + Z.z1) / 2];
    p.pos = [r3(c0[0] + o[0]), r3(c0[1] + o[1] + 0.8)];
    p.how = "auto";
  }

  // --- tracks ---
  if (crowdSpecs.length) clearCrowdLane(L, crowdSpecs, people, set, solids);
  const tr = new Map(people.map((p) => [p.id, { segs: [], ride: [], board: [], alight: [], reach: [], upper: [], layers: [], look: [], aim: [], expr: [], showAt: null, hideAt: null }]));
  const at = new Map(people.map((p) => [p.id, [...p.pos]])); // where each one stands as the lines play
  const busy = new Map(people.map((p) => [p.id, []])); // [t0, t1] windows of upper-body work
  const stateClip = (p) => {
    const n = `${p.note || ""} ${p.state || ""}`.toLowerCase();
    if (p.zombie && p.behind) return "z_idle";
    if (p.zombie && set.marks.get(p.mark)?.kind === "cell") return "z_reach_through";
    for (const s of p.zombie ? ZOMBIE_STATE : STATE_CLIPS) if (s.re.test(n)) return s.full;
    return p.zombie ? (set.zones.get(set.marks.get(p.mark)?.zone)?.state === "lost" ? "z_wander" : "z_idle") : "idle_alert";
  };
  const you = P.get("you");
  const zombies = people.filter((p) => p.zombie);
  const centroid = (list) => (list.length ? [list.reduce((s, p) => s + p.pos[0], 0) / list.length, list.reduce((s, p) => s + p.pos[1], 0) / list.length] : [0, 0]);
  for (const p of people) {
    const target = p.zombie ? you.pos : p.id === "you" ? (zombies.length ? centroid(zombies.filter((z) => !z.behind).length ? zombies.filter((z) => !z.behind) : zombies) : centroid(people.filter((x) => x !== p))) : you.pos;
    const m = set.marks.get(p.mark);
    const sitting = /sit_chair/.test(stateClip(p)) && m;
    p.yaw = sitting ? m.face : (dist(p.pos, target) > 0.1 ? yawTo(p.pos, target) : 0);
    p.base = stateClip(p);
  }

  // --- seats, floor-sitters, elbow room (snapshot review 2026-12-10: people sat in the air / through benches, heads stacked) ---
  const seated = new Set();
  for (const p of people) {
    const m = set.marks.get(p.mark);
    if (postureStates.some(v=>v.full===p.base)) {
      const placement=postureSegment(p.base,(p.note+" "+p.state).toLowerCase(),p.pos,set.world);
      if (placement.error) {
        gap(stage,{kind:"layout",what:p.id+": "+placement.error});
        p.base="idle_alert";
      } else {
        seated.add(p);
        p.posture=placement;
        p.yaw=placement.yaw??p.yaw;
      }
    } else if (p.base === "sit_chair") {
      seated.add(p);
      if (m && m.kind === "bench") p.pos = [p.pos[0], r3(m.wall === "front" ? m.z - 0.45 : m.wall === "back" ? m.z + 0.45 : m.z)];
      else if (m && m.kind === "chair") p.pos = [m.x, m.z];
      else set.world.prefabs.push({ id: `${p.id}_seat`, type: "chair", pos: [p.pos[0], 0, p.pos[1]], yaw: r3(p.yaw) });
      if (m) p.yaw = m.face;
    } else if (/^sit_floor|^pin_hold|^kneel/.test(p.base)) {
      seated.add(p);
      if (m && /^(bench|desk|chair|lockers|cell|screen_wall)$/.test(m.kind)) {
        // sit clear of the furniture, back to it
        const d = [m.stand[0] - m.x, m.stand[1] - m.z], n = Math.hypot(d[0], d[1]) || 1;
        p.pos = [r3(p.pos[0] + (d[0] / n) * 0.55), r3(p.pos[1] + (d[1] / n) * 0.55)];
        if (p.base === "sit_floor") p.yaw = m.face;
      }
    }
  }
  {
    const zoneBox = (pos) => [...set.zones.values()].find((Z) => pos[0] >= Z.x0 && pos[0] <= Z.x1 && pos[1] >= Z.z0 && pos[1] <= Z.z1);
    const free = people.filter((p) => !p.behind && !/pin_hold|z_pinned|z_reach_|z_bang|z_strain|z_glass_slap/.test(p.base)); // a pinning group and the dead at barriers stay as placed
    for (let it = 0; it < 16; it++) {
      let moved = false;
      for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
        const A = free[i], B = free[j];
        const need = seated.has(A) || seated.has(B) ? 0.95 : 0.8;
        const dx = B.pos[0] - A.pos[0], dz = B.pos[1] - A.pos[1], d = Math.hypot(dx, dz);
        if (d >= need) continue;
        const ux = d > 1e-3 ? dx / d : Math.cos(i + j), uz = d > 1e-3 ? dz / d : Math.sin(i + j), push = (need - d) / 2 + 0.01;
        const mA = seated.has(A) && !seated.has(B) ? 0 : seated.has(B) && !seated.has(A) ? 2 : 1, mB = 2 - mA;
        for (const [X, sg, k] of [[A, -1, mA], [B, 1, mB]]) {
          if (!k) continue;
          const Z = zoneBox(X.pos);
          let nx = X.pos[0] + sg * ux * push * k, nz = X.pos[1] + sg * uz * push * k;
          if (Z) { nx = Math.min(Z.x1 - 0.35, Math.max(Z.x0 + 0.35, nx)); nz = Math.min(Z.z1 - 0.35, Math.max(Z.z0 + 0.35, nz)); }
          X.pos = [r3(nx), r3(nz)];
        }
        moved = true;
      }
      if (!moved) break;
    }
  }
  for (const p of people) {
    at.set(p.id, [...p.pos]);
    tr.get(p.id).segs.push({ t0: 0, clip: p.base, ...p.posture, ...(p.base === "z_wander" ? { to: [r3(p.pos[0] + 0.6), r3(p.pos[1] + 0.4)] } : {}) });
  }

  // --- fight blocks: a [FIGHT] line + the combat lines after it (dialogue inside is kept) ---
  const fights = [];
  for (let i = 0; i < L.length; i++) {
    if (!(L[i].tags || []).includes("FIGHT")) continue;
    let j = i;
    while (j + 1 < L.length) {
      const nx = L[j + 1];
      if (nx.dialogue && j + 2 < L.length && COMBAT.test(L[j + 2].text)) { j++; continue; }
      if (!nx.dialogue && COMBAT.test(nx.text) && !(nx.tags || []).includes("FIGHT")) { j++; continue; }
      break;
    }
    fights.push({ i0: i, i1: j, t0: L[i].a, t1: L[j].b });
    i = j;
  }
  const inFight = (i) => fights.find((f) => i >= f.i0 && i <= f.i1);
  // the line before a fight that brings the dead in (DANGER / [BEAT] with lunge, bow, shear…) belongs to the fight agent too
  for (const f of fights) if (f.i0 > 0 && /\b(lunges?|bows?|shears?|bursts?|charges?|rising|swings? out)\b/i.test(L[f.i0 - 1].text) && !inFight(f.i0 - 1)) { f.i0--; f.t0 = L[f.i0].a; }

  // --- lines: entrances, walks, actions, dialogue ---
  const entered = new Set();
  const doorGap = new Set();
  const segIntersectsBox = (a, b, B, pad = 0.36) => {
    const x0 = B.cx - B.hx - pad, x1 = B.cx + B.hx + pad, z0 = B.cz - B.hz - pad, z1 = B.cz + B.hz + pad;
    let t0 = 0, t1 = 1;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dz, a[1] - z0], [dz, z1 - a[1]]]) {
      if (Math.abs(p) < 1e-8) { if (q < 0) return false; }
      else { const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    }
    return t0 <= t1;
  };
  const insideSolid = (pt, pad = 0.34) => solids.find((B) => Math.abs(pt[0] - B.cx) < B.hx + pad && Math.abs(pt[1] - B.cz) < B.hz + pad) || null;
  const zoneOfPt = (pt) => [...set.zones.values()].find((Z) => pt[0] >= Z.x0 && pt[0] <= Z.x1 && pt[1] >= Z.z0 && pt[1] <= Z.z1);
  const routeAroundSolids = (from, dest, Z) => {
    if (!solids.length || dist(from, dest) < 1.0) return null;
    const large = solids.filter((B) => Math.max(B.hx, B.hz) >= 0.55);
    const hit = large.find((B) => {
      const pad = 0.32;
      const fIn = Math.abs(from[0] - B.cx) < B.hx + pad && Math.abs(from[1] - B.cz) < B.hz + pad;
      const dIn = Math.abs(dest[0] - B.cx) < B.hx + pad && Math.abs(dest[1] - B.cz) < B.hz + pad;
      return !fIn && !dIn && segIntersectsBox(from, dest, B, pad);
    });
    if (!hit) return null;
    const clampZ = (c) => (Z ? [Math.min(Z.x1 - 0.35, Math.max(Z.x0 + 0.35, c[0])), Math.min(Z.z1 - 0.35, Math.max(Z.z0 + 0.35, c[1]))] : c);
    const mPad = 0.65;
    const cands = [
      [hit.cx, hit.cz - hit.hz - mPad - 0.25],
      [hit.cx, hit.cz + hit.hz + mPad + 0.25],
      [hit.cx - hit.hx - mPad - 0.25, hit.cz],
      [hit.cx + hit.hx + mPad + 0.25, hit.cz],
      [hit.cx - hit.hx - mPad, hit.cz - hit.hz - mPad],
      [hit.cx + hit.hx + mPad, hit.cz - hit.hz - mPad],
      [hit.cx - hit.hx - mPad, hit.cz + hit.hz + mPad],
      [hit.cx + hit.hx + mPad, hit.cz + hit.hz + mPad],
    ].map(clampZ);
    let best = null, bestLen = Infinity;
    for (const wp of cands) {
      if (insideSolid(wp, 0.32)) continue;
      if (large.some((B) => segIntersectsBox(from, wp, B, 0.12) || segIntersectsBox(wp, dest, B, 0.12))) continue;
      const len = dist(from, wp) + dist(wp, dest);
      if (len < bestLen) { bestLen = len; best = wp.map(r3); }
    }
    if (best && dist(from, best) >= 0.4 && dist(best, dest) >= 0.4) return best;
    // Fallback: pick whichever side-midpoint keeps a clean bend outside the desk footprint
    const fb = cands.slice(0, 4).filter((wp) => !insideSolid(wp, 0.3) && dist(from, wp) >= 0.4 && dist(wp, dest) >= 0.4)
      .sort((a, b) => (dist(from, a) + dist(a, dest)) - (dist(from, b) + dist(b, dest)))[0];
    return fb ? fb.map(r3) : null;
  };
  // a walk ends with elbow room: ≥ 0.8 m from where the others stand then (0.95 m from someone seated / pinning, clear of lying dead & solids)
  const clearSpot = (p, dest, skipZombieClear = false) => {
    if (p.zombie) return dest;
    let d = [...dest];
    const allowFixture = seated.has(p) || /desk|bench|chair|counter/.test(p.mark || "");
    for (let it = 0; it < 10; it++) {
      let moved = false;
      for (const q of people) {
        if (q === p || q.behind) continue;
        const o = at.get(q.id);
        const looseDead = q.zombie && !/sit_floor|lie_|z_pinned|z_reach_|z_bang|z_strain|z_glass_slap/.test(q.base || "");
        if (skipZombieClear && looseDead) continue;
        const lyingDead = q.zombie && /^(sit_floor|lie_|pin_hold|z_pinned)/.test(q.base || "");
        const need = looseDead ? 2.1 : (seated.has(q) ? 0.95 : lyingDead ? BODY_CLEAR + 0.08 : 0.8);
        const dx = d[0] - o[0], dz = d[1] - o[1], r = Math.hypot(dx, dz);
        if (r >= need) continue;
        const ux = r > 1e-3 ? dx / r : 1, uz = r > 1e-3 ? dz / r : 0;
        d = [o[0] + ux * (need + 0.02), o[1] + uz * (need + 0.02)];
        moved = true;
      }
      if (!allowFixture) {
        for (const B of solids) {
          const px = Math.abs(d[0] - B.cx), pz = Math.abs(d[1] - B.cz);
          const needX = B.hx + 0.4, needZ = B.hz + 0.4;
          if (px < needX && pz < needZ) {
            if (needX - px <= needZ - pz) d[0] = B.cx + (d[0] >= B.cx ? 1 : -1) * (needX + 0.02);
            else d[1] = B.cz + (d[1] >= B.cz ? 1 : -1) * (needZ + 0.02);
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
    const Z = zoneOfPt(dest);
    if (Z) d = [Math.min(Z.x1 - 0.35, Math.max(Z.x0 + 0.35, d[0])), Math.min(Z.z1 - 0.35, Math.max(Z.z0 + 0.35, d[1]))];
    return d.map(r3);
  };
  // a scene with the dead loose in it (or a fight) may sprint; a calm one tops out at a jog
  const threatScene = fights.length > 0 || people.some((z) => z.zombie && !z.behind);
  const paceLog = []; // moves the compiler sped up or set off early (→ stage.paces, report)
  const paceLadder = (kind, line) => {
    const threat = threatScene || (line?.tags || []).some((t) => t === "DANGER" || t === "FIGHT");
    if (kind === "sprint" || (kind === "run" && /\b(sprints?|dash(es)?|flat out)\b/i.test(line?.text || ""))) return ["sprint"];
    if (kind === "run") return threat ? ["jog", "sprint"] : ["jog"];
    // the line SAYS walk: never a run on screen against its words — a brisk walk / an early start at most, else a gap
    if (/\b(walks?|walking|strolls?|steps?)\b/i.test(line?.text || "")) return ["walk", "brisk"];
    return threat ? ["walk", "brisk", "jog", "sprint"] : ["walk", "brisk", "jog"];
  };
  // a vehicle that stands still is a solid for walks (owner 2026-12-11: never through a car): a walk that would cross its
  // body goes round its corners — the living, the dead, and anyone walking to its own door (set by compileSceneVehicles)
  let vehWalls = [];
  const routeAroundVehicles = (from, dest, t0, t1) => {
    for (const v of vehWalls) {
      const pa = vehicleAt(v, t0), pb = vehicleAt(v, t1 ?? t0 + 3);
      if (Math.max(pa.speed || 0, pb.speed || 0) > 0.6 || Math.hypot(pa.x - pb.x, pa.z - pb.z) > 0.5) continue;
      const B = vehicleBox(v), c = Math.cos(pa.yaw), sn = Math.sin(pa.yaw);
      const loc = (q) => { const dx = q[0] - pa.x, dz = q[1] - pa.z; return [dx * c - dz * sn, dx * sn + dz * c]; };
      const wld = (q) => [r3(pa.x + q[0] * c + q[1] * sn), r3(pa.z - q[0] * sn + q[1] * c)];
      const core = { x0: -B.halfW - 0.26, x1: B.halfW + 0.26, z0: -B.back - 0.26, z1: B.halfL + 0.26 };
      const cross = (a, b) => {
        let u0 = 0, u1 = 1;
        const dx = b[0] - a[0], dz = b[1] - a[1];
        for (const [pp, qq] of [[-dx, a[0] - core.x0], [dx, core.x1 - a[0]], [-dz, a[1] - core.z0], [dz, core.z1 - a[1]]]) {
          if (Math.abs(pp) < 1e-9) { if (qq < 0) return false; continue; }
          const r = qq / pp;
          if (pp < 0) { if (r > u1) return false; if (r > u0) u0 = r; } else { if (r < u0) return false; if (r < u1) u1 = r; }
        }
        return u1 - u0 > 1e-3;
      };
      const f = loc(from), d0 = loc(dest);
      if (!cross(f, d0)) continue;
      const m = 0.75, X = B.halfW + m, F = B.halfL + m, K = -B.back - m;
      const C = { fl: [X, F], fr: [-X, F], bl: [X, K], br: [-X, K] };
      const paths = [["fl"], ["fr"], ["bl"], ["br"], ["fl", "bl"], ["bl", "fl"], ["fr", "br"], ["br", "fr"], ["fl", "fr"], ["fr", "fl"], ["bl", "br"], ["br", "bl"]];
      let best = null;
      for (const ps of paths) {
        const pts = [f, ...ps.map((k) => C[k]), d0];
        let ok = true, L = 0;
        for (let i = 0; i + 1 < pts.length; i++) { if (cross(pts[i], pts[i + 1])) { ok = false; break; } L += dist(pts[i], pts[i + 1]); }
        if (ok && (!best || L < best.L)) best = { L, wps: ps.map((k) => wld(C[k])) };
      }
      if (best) return best.wps;
    }
    return null;
  };
  const moveTo = (p, t0, dest, kind = "walk", tEnd = null, line = null, toOverride = null) => {
    dest = toOverride ? dest.map(r3) : clearSpot(p, dest);
    const from = at.get(p.id);
    const vwps = vehWalls.length ? routeAroundVehicles(from, dest, t0, tEnd ?? t0 + 3) : null;
    const wp1 = !vwps && !toOverride && !p.zombie ? routeAroundSolids(from, dest, zoneOfPt(dest)) : null;
    const wps = vwps || (wp1 ? [wp1] : []);
    const wp = wps.length ? wps[wps.length - 1] : null;
    const legs = [from, ...wps, dest];
    const d = legs.reduce((acc, q, i) => (i ? acc + dist(legs[i - 1], q) : 0), 0);
    if (d < 0.25 && !toOverride) return t0;
    const segs = tr.get(p.id).segs;
    let pick;
    if (p.zombie) {
      // the dead have no run (owner 2026-12-09): a stirred one lurches at 160 %
      pick = kind === "run" || kind === "sprint" ? { name: "z_chase", clip: "z_chase", t0, arrive: t0 + Math.max(0.8, d / (WALK * 1.6)) } : { name: "walk", clip: "walk", t0, arrive: t0 + Math.max(0.8, d / WALK) };
    } else {
      const carryK = p.hands?.both ? 0.9 : 1; // two hands on one thing: the owner's carry 0.9
      // the earliest it may set off: not before its last segment, its last move's arrival, or the scene start
      const free = segs.reduce((m, s) => Math.max(m, s.t0 + 0.2, s.arrive != null ? s.arrive + 0.2 : 0), 0);
      const pre = Math.max(0, free, t0 - PREROLL_MAX);
      const opts = [];
      for (const name of paceLadder(kind, line)) {
        const speed = WALK * PACES[name].k * carryK;
        opts.push({ name, clip: PACES[name].clip, t0, arrive: t0 + Math.max(0.8, d / speed) });
        if (pre < t0 - 0.05) opts.push({ name, clip: PACES[name].clip, t0: pre, arrive: pre + Math.max(0.8, d / speed), preroll: true });
      }
      // no line end: the first pace; otherwise the calmest that is on time — a calm scene sets off early before it jogs,
      // a scene under threat jogs / sprints before it pre-rolls (who would stroll there with the dead loose)
      const rank = { walk: 0, brisk: 1, jog: 3, sprint: 4 };
      const cost = (o) => rank[o.name] + (o.preroll ? (threatScene ? 10 : 1.5) : 0);
      const order = [...opts].sort((a, b) => cost(a) - cost(b));
      pick = tEnd == null ? order[0] : order.find((o) => o.arrive <= tEnd + PACE_SLACK) || opts.filter((o) => o.preroll).pop() || opts[opts.length - 1];
    }
    const arrive = r3(pick.arrive);
    const fadeMove = pick.name === "sprint" || pick.name === "jog" ? 0.25 : 0.35;
    if (wps.length) {
      let acc = 0, tPrev = r3(pick.t0);
      wps.forEach((w, i) => {
        acc += dist(legs[i], w);
        const tMid = r3(pick.t0 + (arrive - pick.t0) * (acc / Math.max(0.01, d)));
        segs.push({ t0: tPrev, clip: pick.clip, to: w, arrive: tMid, fade: i ? 0.2 : fadeMove });
        tPrev = tMid;
      });
      segs.push({ t0: tPrev, clip: pick.clip, to: toOverride || dest.map(r3), arrive, fade: 0.2 });
    } else {
      segs.push({ t0: r3(pick.t0), clip: pick.clip, to: toOverride || dest.map(r3), arrive, fade: fadeMove });
    }
    if (!toOverride) segs.push({ t0: arrive, clip: p.base === "z_wander" ? "z_idle" : (p.zombie ? "z_idle" : "idle_alert"), yaw: yawTo(wp || from, dest), fade: 0.4 });
    at.set(p.id, dest);
    if (pick.name !== "walk" || pick.preroll) paceLog.push({ id: p.id, d: r2(d), pace: pick.name, ...(pick.preroll ? { preroll: r2(t0 - pick.t0) } : {}), line: line?.id ?? null });
    if (tEnd != null && arrive > tEnd + PACE_LATE) gap(stage, { kind: "other", what: `${p.id} ${pick.name === "walk" ? "walks" : pick.name === "brisk" ? "walks fast" : pick.name === "jog" ? "jogs" : pick.name === "sprint" ? "sprints" : "goes"} ${d.toFixed(1)} m in a ${(tEnd - t0).toFixed(1)} s line${pick.preroll ? ` (set off ${(t0 - pick.t0).toFixed(1)} s early)` : ""} and still arrives ${(arrive - tEnd).toFixed(1)} s after it — move the mark nearer, give the walk the line before, or cut to the spot (another place / time skip)` });
    return arrive;
  };
  const findMark = (text, from = null) => {
    const tw = new Set(words(text));
    let best = null, bestN = 0;
    for (const m of set.marks.values()) {
      const mw = [...new Set([...words(m.id.replace(/_/g, " ")), ...words(m.name)])].filter((w) => !/^\d+$/.test(w));
      // (a mark with no name is found by its id only — an empty name's `every` would match every line)
      const nw = words(m.name);
      const ok = words(m.id.replace(/_/g, " ")).every((w) => tw.has(w)) || (nw.length > 0 && nw.every((w) => tw.has(w)));
      if (ok && mw.length > bestN) { best = m; bestN = mw.length; }
    }
    if (best) return { pos: best.stand, label: best.id, face: best.face, kind: best.kind };
    for (const Z of set.zones.values()) {
      const zw = words(Z.name);
      if (!zw.length || !zw.every((w) => tw.has(w))) continue;
      // into a zone = to its nearest point, 1.2 m inside (the mouth of a corridor, not its far end)
      const c = [(Z.x0 + Z.x1) / 2, (Z.z0 + Z.z1) / 2];
      if (!from) return { pos: c.map(r3), label: Z.id };
      const nx = Math.min(Z.x1 - 1.2, Math.max(Z.x0 + 1.2, from[0])), nz = Math.min(Z.z1 - 0.8, Math.max(Z.z0 + 0.8, from[1]));
      return { pos: [r3(nx), r3(nz)], label: Z.id };
    }
    return null;
  };
  const vehCompiled = await compileSceneVehicles({
    detected: vehDet,
    scene,
    L,
    D,
    people,
    st,
    set,
    tr,
    at,
    busy,
    subjectOf,
    gap,
    stage,
    cityAnchor,
    moveToFn: moveTo,
    onVehicles: (list) => { vehWalls = list; },
  });
  const vehMap = new Map(vehCompiled.vehicles.map((v) => [v.id, v]));
  const rideAt = (id, t) => (vehCompiled.riders.get(id) || []).find((r) => t >= r.t0 - 0.1 && t <= r.t1 + 0.1) || null;
  const isVehBusyAt = (id, t) => !!rideAt(id, t)
    || (tr.get(id)?.board || []).some((b) => t >= b.t - 0.3 && t <= b.t + 2.2)
    || (tr.get(id)?.alight || []).some((a) => t >= a.t - 0.2 && t <= a.t + 1.8);

  const spatial = L.some(l => l.direction?.spatial) ? spatialDirector({
    set, people: P, at, tr, busy, solids, stage, gap, speed: WALK, isVehBusyAt, vehicleBlock: routeAroundVehicles,
  }, L, props) : null;
  if (spatial) stage.spatial = spatial.records;
  const speech = [];
  const accentLines = new Set();
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    const f = inFight(i);
    const subj = subjectOf(l, people);
    l.subject = subj?.id || null;
    if (l.direction?.spatial) {
      spatial.direct(l, f);
      if (l.spatialPlan) {
        entered.add(l.subject);
        if (l.direction.react && l.direction.react !== l.spatialPlan.to) directReaction(l, tr);
      }
      continue;
    }
    if ((l.tags || []).includes("BEAT")) accentLines.add(i);
    // entrances: a "from" person walks in on the first line they act in (move verb), or the first line
    for (const p of people.filter((x) => x.from && !x.zombie && !entered.has(x.id))) {
      if (isVehBusyAt(p.id, l.a) || (tr.get(p.id)?.board || []).length) continue;
      const acts = subj === p && VERBS.some((v) => v.move && v.re.test(l.text.toLowerCase()));
      if (!acts && !(i === 0 && p.id === "you" && !L.some((x) => subjectOf(x, people) === p && VERBS.some((v) => v.move && v.re.test(x.text.toLowerCase()))))) continue;
      entered.add(p.id);
      p.enterLine = i;
      const target = findMark(l.text.replace(/\bfrom\b.*$/i, ""), at.get(p.id)) || null;
      const others = people.filter((x) => x !== p && !x.zombie && !x.behind);
      let dest = target?.pos;
      if (!dest) {
        const c = others.length ? centroid(others) : [0, 0];
        const v = [p.pos[0] - c[0], p.pos[1] - c[1]], n = Math.hypot(...v) || 1;
        dest = [r3(c[0] + (v[0] / n) * 2.4), r3(c[1] + (v[1] / n) * 2.4)];
      }
      moveTo(p, Math.max(0, l.a + 0.2), dest, /\b(runs?|sprints?|dash(es)?)\b/i.test(l.text) ? "run" : "walk", l.b, l);
    }
    const low = l.text.toLowerCase();
    if (!f && subj && !l.dialogue && !(l.direction && /\b(?:never|not|won't|can't|doesn't|don't|cannot)\b/i.test(low))) { // fight lines: the fight agent (or the draft below) owns the moves
      const subjRiding = isVehBusyAt(subj.id, l.a);
      const isVehLine = vehDet.vehicles.length > 0 && (VEH_BOARD_RE.test(low) || VEH_ALIGHT_RE.test(low) || VEH_DRIVE_RE.test(low) || VEH_SWERVE_RE.test(low) || VEH_BRAKE_RE.test(low) || VEH_REVERSE_RE.test(low) || VEH_STUNT_RE.test(low));
      for (const v of VERBS) {
        if (!v.re.test(low)) continue;
        if ((subjRiding || isVehLine) && (v.move || v.full || v.traversal)) continue;
        if (v.posture) {
          if (subj.zombie || /\b(?:not|never|cannot|doesn't|don't|won't)\b/.test(low)) break;
          const previous=tr.get(subj.id).segs.filter(s=>s.t0<=l.a).sort((a,b)=>b.t0-a.t0)[0];
          const pose=postureSegment(v.full,low,at.get(subj.id),set.world,previous);
          if (pose.error) gap(stage,{kind:"layout",what:subj.id+": "+pose.error});
          else tr.get(subj.id).segs.push({t0:r3(l.a+.2),fade:.35,...pose});
          break;
        }
        if (v.traversal) {
          const kind = v.traversal;
          if (subj.zombie && kind !== "stairs_up" && kind !== "stairs_down" && kind !== "wade") continue;
          const posNow = at.get(subj.id);
          if (kind.startsWith("swim_")) {
            if (/\b(never|not|can't|cannot|doesn't|don't|won't)\b/.test(low)) break;
            const to = findMark(l.text, posNow)?.pos ?? [posNow[0], r3(posNow[1] + 2)];
            const plan = swimSegments({ clip: kind, from: posNow, to, prefabs: set.world.prefabs ?? [], a: r3(l.a + 0.15), b: r3(l.b) });
            if (plan.error) gap(stage, { kind: "layout", what: subj.id + ": " + plan.error });
            else {
              tr.get(subj.id).segs.push(...plan.segs);
              at.set(subj.id, plan.dest);
            }
            break;
          }
          const nearOf = (type) => (set.world.prefabs || [])
            .filter((x) => x && (Array.isArray(type) ? type.includes(x.type) : x.type === type))
            .map((x) => { const p = x.from || x.at || x.pos || [0, 0, 0]; return { x: x, d: Math.hypot(p[0] - posNow[0], p[2] - posNow[1]), p }; })
            .sort((a, b) => a.d - b.d)[0]?.x || null;
          if (kind === "stairs_up" || kind === "stairs_down") {
            const st = nearOf(["stairs", "stair_flight"]);
            const clip = subj.zombie ? `z_${kind}` : kind;
            if (st) {
              const down = kind === "stairs_down";
              const ux = st.dir?.[0] ?? 0, uz = st.dir?.[1] ?? 1;
              const dest = down ? [st.from[0], st.from[2]] : [r3(st.from[0] + ux * (st.run ?? 2.8)), r3(st.from[2] + uz * (st.run ?? 2.8))];
              const arrive = r3(l.a + Math.max(1.2, (st.run ?? 2.8) / 0.55));
              tr.get(subj.id).segs.push({ t0: r3(l.a + 0.15), clip, to: dest, arrive, stairs: st.id, fade: 0.3 });
              tr.get(subj.id).segs.push({ t0: arrive, clip: subj.zombie ? "z_idle" : "idle_alert", fade: 0.35 });
              at.set(subj.id, dest);
            } else {
              tr.get(subj.id).segs.push({ t0: r3(l.a + 0.15), clip, to: [r3(posNow[0]), r3(posNow[1] + 2)], arrive: r3(l.b), fade: 0.3 });
            }
          } else if (kind === "ladder_up" || kind === "ladder_down") {
            const ld = nearOf("ladder");
            const tStart = r3(l.a + 0.15);
            if (kind === "ladder_up") {
              tr.get(subj.id).segs.push(
                { t0: tStart, clip: "ladder_on", fade: 0.25, ...(ld ? { ladder: ld.id } : {}) },
                { t0: r3(tStart + 1.3), clip: "climb_ladder", fade: 0.12 },
                { t0: r3(Math.max(tStart + 2.8, l.b - 2.6)), clip: "ladder_off", fade: 0.12 },
                { t0: r3(Math.max(tStart + 5.4, l.b)), clip: "idle_alert", fade: 0.3 },
              );
            } else {
              tr.get(subj.id).segs.push(
                { t0: tStart, clip: "ladder_down_on", fade: 0.25, ...(ld ? { ladder: ld.id } : {}) },
                { t0: r3(tStart + 2.5), clip: "climb_ladder_down", fade: 0.12 },
                { t0: r3(Math.max(tStart + 4.1, l.b - 1.3)), clip: "ladder_down_off", fade: 0.12 },
                { t0: r3(Math.max(tStart + 5.4, l.b)), clip: "idle_alert", fade: 0.3 },
              );
            }
          } else if (kind === "rope_up" || kind === "rope_down") {
            const rp = nearOf("rope");
            const tStart = r3(l.a + 0.15);
            const midClip = kind === "rope_up" ? "climb_rope" : "climb_rope_down";
            const offClip = kind === "rope_up" ? "rope_off" : "rope_down_off";
            tr.get(subj.id).segs.push(
              { t0: tStart, clip: "rope_on", fade: 0.25, ...(rp ? { rope: rp.id } : {}) },
              { t0: r3(tStart + 1.15), clip: midClip, fade: 0.12 },
              { t0: r3(Math.max(tStart + 2.6, l.b - 1.5)), clip: offClip, fade: 0.12 },
              { t0: r3(Math.max(tStart + 4.2, l.b)), clip: "idle_alert", fade: 0.3 },
            );
          } else if (/^(climb_fence|vault|wall_climb|mantle|jump_across|jump_up|jump_down)$/.test(kind)) {
            const durMap = { climb_fence: 3.4, vault: 1.1, wall_climb: 2.35, mantle: 1.55, jump_across: 1.0, jump_up: 1.2, jump_down: 1.3 };
            const tStart = r3(l.a + 0.15);
            tr.get(subj.id).segs.push({ t0: tStart, clip: kind, fade: 0.2 });
            tr.get(subj.id).segs.push({ t0: r3(tStart + durMap[kind]), clip: "idle_alert", fade: 0.3 });
          } else {
            const target = findMark(l.text, posNow);
            const dest = target?.pos || [r3(posNow[0]), r3(posNow[1] + 2)];
            tr.get(subj.id).segs.push({ t0: r3(l.a + 0.15), clip: kind, to: dest, arrive: r3(Math.max(l.a + 1.5, l.b)), fade: 0.35 });
            tr.get(subj.id).segs.push({ t0: r3(Math.max(l.a + 1.5, l.b)), clip: "idle_alert", fade: 0.35 });
            at.set(subj.id, dest);
          }
          break;
        }
        if (v.move && (i === subj.enterLine || NEGATED.test(low))) continue;
        if (v.move) {
          const destClause = /\b(?:to|toward|towards|into|reach)\s+([^,.]+)/i.exec(l.text)?.[1];
          const target = (destClause && findMark(destClause, at.get(subj.id))) || findMark(l.text.replace(/\bfrom\s+[^,.]+/i, ""), at.get(subj.id));
          if (target) { moveTo(subj, l.a + 0.2, target.pos, v.move, l.b, l); continue; }
          if (/\b(walks? in|comes? in|enters?)\b/.test(low)) continue;
          gap(stage, { kind: "layout", what: `"${l.text.slice(0, 60)}" — a move to a place the layout has no mark for` });
          continue;
        }
        if (v.needItem && !(subj.hands?.R === v.needItem || subj.hands?.L === v.needItem || (v.needItem === "pistol" && subj.id === "you"))) continue;
        if (v.upper) {
          let t = l.a + (l.direction ? Math.min(0.3, (l.b - l.a) / 4) : 0.3);
          for (const c of v.upper) { tr.get(subj.id).upper.push({ t0: r3(t), clip: c, fade: 0.15 }); t += c === "pistol_draw" ? 0.6 : 0.9; }
          const keep = v.upper.includes("pistol_aim") || v.upper.includes("pistol_draw");
          const release = l.direction ? l.b : l.b + 0.6;
          if (!keep) tr.get(subj.id).upper.push({ t0: r3(Math.min(release, D)), clip: null, fade: 0.45 });
          busy.get(subj.id).push([l.a, keep ? D : release]);
          if (v.upper.includes("pistol_draw")) subj.drawAt = l.a + 0.3;
        }
        if (v.full) tr.get(subj.id).segs.push({ t0: r3(l.a + 0.2), clip: v.full, fade: 0.35 });
        if (v.needs) gap(stage, { ...v.needs, at: `${stage.id} ${l.id}` });
        break;
      }
    }
    if (l.direction && !f) directReaction(l, tr);
    if (l.dialogue) {
      const sp = P.get(l.speaker);
      if (!sp) { gap(stage, { kind: "other", what: `${l.id}: speaker "${l.speaker}" is not in this scene's % CAST — no mouth / facing` }); continue; }
      const to = l.to ? P.get(l.to) : (sp.id !== "you" ? you : people.find((x) => x !== sp && !x.zombie));
      if (to) {
        const yaw = yawTo(at.get(sp.id), at.get(to.id));
        if (!sp.posture && !/sit_|sit_floor|pin_hold|z_/.test(sp.base) && !isVehBusyAt(sp.id, l.a)) tr.get(sp.id).segs.push({ t0: r3(Math.max(0, l.a - 0.25)), clip: sp.base, yaw, fade: 0.45 });
        if (!to.posture && !/sit_|sit_floor|pin_hold|z_/.test(to.base) && to.id !== "you" && !isVehBusyAt(to.id, l.a)) tr.get(to.id).segs.push({ t0: r3(Math.max(0, l.a - 0.1)), clip: to.base, yaw: yawTo(at.get(to.id), at.get(sp.id)), fade: 0.5 });
        tr.get(sp.id).look.push({ t0: r3(l.a - 0.2), t1: r3(l.b + 0.3), target: { actor: to.id, point: "head" }, weight: 0.8 });
        tr.get(to.id).look.push({ t0: r3(l.a), t1: r3(l.b + 0.5), target: { actor: sp.id, point: "head" }, weight: 0.7 });
      }
      const armed = busy.get(sp.id).some(([a, b]) => l.a < b && l.b > a);
      if (!armed) {
        tr.get(sp.id).upper.push({ t0: r3(Math.max(0, l.a - 0.05)), clip: "talk", fade: 0.25 }, { t0: r3(l.b + 0.1), clip: null, fade: 0.45 });
      }
      if (/shout|yell|scream|bark/i.test(l.manner || "")) tr.get(sp.id).expr.push({ t0: r3(l.a - 0.05), t1: r3(l.b + 0.2), expr: "shout" });
      speech.push({ actor: sp.id, text: l.text, manner: l.manner, t0: r2(l.a), t1: r2(l.b), ...(to ? { to: to.id } : {}), auto: true, line: l.id });
    }
  }

  // --- crowds: package any excess dead or living group (> CROWD_MAX) into scene.crowds[] before fights so fight.mjs can promote & fire into them ---
  const wardrobeCategory = layout?.category || clsPre.category;
  const wardrobeRoom = zone => [zone?.id || layout?.focus, zone?.kind, zone?.what].filter(Boolean).join(" ");
  const crowds = [];
  for (let ci = 0; ci < crowdSpecs.length; ci++) {
    const cr = crowdSpecs[ci];
    const isLiving = !!cr.living;
    const lk = cr.look ? castFromLook(cr.id, cr.look, { zombie: !isLiving }) : { keys: {} };
    const shirt = lk.keys.shirt || lk.keys.overalls || lk.keys.coat || lk.keys.jacket || lk.keys.hoodie;
    const trousers = lk.keys.trousers || lk.keys.overalls;
    const palette = {};
    if (shirt) palette.shirts = [shirt];
    if (trousers) palette.trousers = [trousers];
    if (lk.keys.skin) palette.skins = [lk.keys.skin];

    if (isLiving) {
      const zones = [...set.zones.values()];
      const atMark = (cr.stage_at || cr.stage_from) ? set.marks.get(cr.stage_at || cr.stage_from) : null;
      const spawnZ = (atMark && set.zones.get(atMark.zone))
        || zones.find((z) => z.state !== "lost")
        || zones.reduce((a, b) => ((b.x1 - b.x0) * (b.z1 - b.z0) > (a.x1 - a.x0) * (a.z1 - a.z0) ? b : a));
      let spawnBox;
      if (atMark) {
        const wSpan = r2(Math.max(3.0, Math.min(spawnZ.x1 - spawnZ.x0 - 1.1, Math.sqrt(cr.count) * 0.85)));
        const dSpan = r2(Math.max(2.6, Math.min(spawnZ.z1 - spawnZ.z0 - 1.1, Math.sqrt(cr.count) * 0.85)));
        const x0 = r2(Math.max(spawnZ.x0 + 0.55, Math.min(spawnZ.x1 - 0.55 - wSpan, atMark.x - wSpan * 0.5)));
        const z0 = r2(Math.max(spawnZ.z0 + 0.55, Math.min(spawnZ.z1 - 0.55 - dSpan, atMark.z - dSpan * 0.5)));
        spawnBox = [x0, z0, r2(x0 + wSpan), r2(z0 + dSpan)];
      } else {
        spawnBox = [
          r2(spawnZ.x0 + 0.65), r2(spawnZ.z0 + 0.65),
          r2(Math.max(spawnZ.x0 + 1.5, spawnZ.x1 - 0.65)), r2(Math.max(spawnZ.z0 + 1.5, spawnZ.z1 - 0.65)),
        ];
      }

      const hasThreats = fights.length > 0 || zombies.length > 0 || crowdSpecs.some((x) => !x.living);
      const panicCue = hasThreats || /\b(panic|panicked|flee|fleeing|evacuat|scream|stampede|terror|rush|chaos|bolting|scrambl|run)\b/i.test(`${cr.state} ${sceneText}`);
      const pace = panicCue ? "panic" : (/\bjog|hurry|brisk\b/i.test(cr.state) ? "jog" : "walk");

      const entry = {
        id: cr.id,
        kind: "living",
        count: cr.count,
        seed: 100 + stage.scene * 31 + ci * 17,
        rig: "d",
        maxNear: 10,
        lodDist: [10, 60],
        pace,
        panic: panicCue,
        fleeFire: true,
        fleeZombies: true,
        burnable: true,
        ...(Object.keys(palette).length ? { palette } : {}),
        spawn: { box: spawnBox, spacing: 0.58 },
      };

      const toMark = cr.stage_to ? set.marks.get(cr.stage_to) : null;
      const exitDoors = set.world.prefabs.filter((x) => x.type === "gym_double_doors" || x.type === "hinged_door");
      if (toMark) {
        const doorTo = exitDoors.find((d) => d.id === toMark.id);
        if (doorTo) {
          const out = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[toMark.wall] || [0, -1];
          entry.flow = [
            { door: doorTo.id, radius: 1.4, pace },
            { to: [r2(toMark.x + out[0] * 2.8), r2(toMark.z + out[1] * 2.8)], radius: 1.5, pace },
          ];
        } else {
          entry.target = [r2(toMark.x), r2(toMark.z)];
        }
      } else if (exitDoors.length) {
        entry.exits = exitDoors.map((d) => ({ door: d.id, weight: d.type === "gym_double_doors" ? 1.5 : 1.0 }));
      } else if (panicCue) {
        entry.target = [r2(spawnZ.x1 - 0.9), r2((spawnZ.z0 + spawnZ.z1) * 0.5)];
      }
      Object.assign(entry, wardrobeForGroup(cr, wardrobeCategory, wardrobeRoom(spawnZ)));
      crowds.push(entry);
      continue;
    }

    const fromTok = st.from.find((tok) => {
      const tw = words(tok.who).map((x) => x.replace(/s$/, ""));
      return /^(dead|zombies?|infected|prisoners?|biters?)$/.test(tok.who.toLowerCase()) || cr.groupWords.some((g) => tw.includes(g.replace(/s$/, "")));
    });
    const behindId = (fromTok && (set.marks.get(fromTok.mark) || set.marks.get(layout?.alias?.[fromTok.mark]))?.id)
      || zombies.find((z) => z.behindOrig)?.behindOrig
      || zombies.find((z) => z.from)?.from
      || null;
    const behindMark = behindId ? set.marks.get(behindId) : null;
    const doorPrefab = behindMark
      ? set.world.prefabs.find((x) => x.id === behindMark.id && (x.type === "gym_double_doors" || x.type === "hinged_door" || (x.type === "cell_door" && x.hinged)))
      : null;

    let spawnBox;
    if (behindMark && behindMark.wall) {
      const out = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[behindMark.wall] || [0, -1];
      const wSpan = r2(Math.max(2.6, Math.min(5.6, Math.sqrt(cr.count) * 0.68)));
      const dSpan = r2(Math.max(2.6, Math.ceil((cr.count * 0.48) / wSpan) + 0.8));
      const padFront = 0.85;
      if (Math.abs(out[1]) > 0.5) {
        const zA = behindMark.z + out[1] * padFront;
        const zB = behindMark.z + out[1] * (padFront + dSpan);
        spawnBox = [r2(behindMark.x - wSpan * 0.5), r2(Math.min(zA, zB)), r2(behindMark.x + wSpan * 0.5), r2(Math.max(zA, zB))];
      } else {
        const xA = behindMark.x + out[0] * padFront;
        const xB = behindMark.x + out[0] * (padFront + dSpan);
        spawnBox = [r2(Math.min(xA, xB)), r2(behindMark.z - wSpan * 0.5), r2(Math.max(xA, xB)), r2(behindMark.z + wSpan * 0.5)];
      }
    } else {
      const zones = [...set.zones.values()];
      const Z = zones.find((z) => z.state === "lost") || (layout?.behind && set.zones.get(layout.behind)) || mainZone(zones);
      const x0 = r2(Z.x0 + 0.55), x1 = r2(Math.max(Z.x0 + 1.4, Z.x1 - 0.55));
      const z0 = r2(Z.z0 + 0.55), z1 = r2(Math.max(Z.z0 + 1.4, Z.z1 - 0.55));
      spawnBox = [x0, z0, x1, z1];
    }

    const pace = (fights.length || /\bchase|charge|rush|pour|surge\b/i.test(cr.state)) ? "z_chase" : "z_wander";
    const breakLine = L.find((l) => /\b(bursts?\s+open|shears?|gives?\s+way|breaks?\s+open|rips?\s+off|buckles?)\b/i.test(l.text));
    const entry = {
      id: cr.id,
      count: cr.count,
      seed: 100 + stage.scene * 31 + ci * 17,
      rig: "d",
      // the 16 nearest dead are full figures (the engine's cap): a horde packed at the lens never shows the LOD1 dolls
      // close up (owner 2026-12-11, gym doors: "zombie trông tạo hình rất lạ … không có mắt sáng")
      maxNear: 16,
      lodDist: [9, 55],
      pace,
      fleeFire: true,
      burnable: true,
      ...(Object.keys(palette).length ? { palette } : {}),
      spawn: { box: spawnBox, spacing: 0.56 },
      _avail: cr.count,
      _look: cr.look || "",
      _doorMark: behindMark || null,
      _doorId: doorPrefab?.id || null,
    };
    const floodLine = L.find((l) => /\b(pours?|floods?|swarms?|surges?|spills?)\b[^.]*\b(in|into|through)\b/i.test(l.text));
    const held = doorPrefab && fights.length && zombies.some((z) => z.behindOrig === doorPrefab.id) && !floodLine;
    if (held) {
      const out = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[behindMark.wall] || [0, -1];
      delete doorPrefab.crowdBreak;
      delete doorPrefab.breakAt;
      entry.pace = "z_chase";
      entry.target = [r2(behindMark.x + out[0] * 0.9), r2(behindMark.z + out[1] * 0.9)];
      entry.held = doorPrefab.id;
      const dp = doorPrefab.pos, dw = doorPrefab.width ?? 2.4;
      const wall = set.world.prefabs.find((w) => w.type === "wall_box" && Array.isArray(w.size) && Math.abs(w.pos[0] - dp[0]) <= w.size[0] / 2 + 0.05 && Math.abs(w.pos[2] - dp[2]) <= w.size[2] / 2 + 0.05 && Math.min(w.size[0], w.size[2]) < 0.6);
      if (wall) {
        const alongX = wall.size[0] >= wall.size[2], len = alongX ? wall.size[0] : wall.size[2];
        const ox = alongX ? dp[0] - wall.pos[0] : wall.pos[2] - dp[2];
        wall.collider = true;
        if (!(wall.openings || []).some((o) => Math.abs(o.x - ox) < dw / 2)) wall.openings = [...(wall.openings || []), { x: r3(ox), y: 0, w: r3(Math.min(dw, len - 0.2)), h: r3(Math.min(2.5, wall.size[1] - 0.3)) }];
        const half = Math.max(0.9, len / 2 - 0.3), c = alongX ? dp[0] : dp[2];
        if (alongX) { spawnBox[0] = r2(Math.max(spawnBox[0], c - half)); spawnBox[2] = r2(Math.min(spawnBox[2], c + half)); }
        else { spawnBox[1] = r2(Math.max(spawnBox[1], c - half)); spawnBox[3] = r2(Math.min(spawnBox[3], c + half)); }
      }
      if (breakLine && (!doorPrefab.openAnim || doorPrefab.openAnim.openStart > breakLine.a)) doorPrefab.openAnim = { openStart: r2(breakLine.a + 0.3), openDur: 0.6, openAngle: 0.55 };
    } else if (doorPrefab) {
      if (breakLine || floodLine) {
        const bt = r2(Math.max(0.2, (breakLine || floodLine).a));
        doorPrefab.crowdBreak = { threshold: Math.min(8, cr.count), hold: 2.0 };
        doorPrefab.breakAt = bt;
        entry.doorBreak = { [doorPrefab.id]: { threshold: Math.min(8, cr.count), hold: 2.0, breakAt: bt } };
        entry.targets = [
          { t: 0, door: doorPrefab.id, pace: "z_chase" },
          { t: bt, target: { actor: "you" }, pace: "z_chase" },
        ];
      } else {
        doorPrefab.crowdBreak = doorPrefab.crowdBreak || { threshold: Math.min(8, cr.count), hold: 3.0 };
        entry.target = { door: doorPrefab.id };
      }
    } else {
      entry.target = { actor: "you" };
    }
    const [x0, z0, x1, z1] = spawnBox;
    const source = set.zones.get(behindMark?.zone) || zoneOfPt([(x0+x1)/2, (z0+z1)/2]);
    Object.assign(entry, wardrobeForGroup(cr, wardrobeCategory, wardrobeRoom(source)));
    crowds.push(entry);
  }
  const zombieCrowds = crowds.filter((c) => c.kind !== "living");
  const crowdKills = [];
  const promotedZombies = [];
  const promoteZombie = ({ cr, at: tEnter = 0, near = [0, 0], behind = null }) => {
    const targetCr = cr || zombieCrowds[0];
    if (!targetCr) return null;
    const id = `crowd_z_${promotedZombies.length + 1}`;
    const showAt = r3(Math.max(0.05, tEnter - 0.55));
    const initPos = (Array.isArray(near) ? near : [0, 0]).map(r3);
    const pz = {
      id,
      group: "dead",
      groupWords: ["dead"],
      zombie: true,
      state: "hostile",
      look: targetCr._look || "",
      note: "",
      pos: initPos,
      yaw: 0,
      base: "z_chase",
      behind: false,
      behindOrig: behind || targetCr._doorId || null,
      from: behind || targetCr._doorId || null,
      showAt,
      promotedFrom: targetCr.id,
      mark: targetCr._doorMark?.id || null,
    };
    people.push(pz);
    zombies.push(pz);
    P.set(id, pz);
    tr.set(id, { segs: [{ t0: 0, clip: "z_idle" }], ride: [], board: [], alight: [], reach: [], upper: [], look: [], aim: [], expr: [], showAt, hideAt: null });
    at.set(id, [...initPos]);
    busy.set(id, []);
    promotedZombies.push(pz);
    (targetCr.handoffs ||= []).push({ at: showAt, actor: id, guideDur: 0.6 });
    return pz;
  };
  const crowdCtx = zombieCrowds.length ? { zombieCrowds, crowdKills, promoteZombie } : null;

  // --- fights: a stub for the fight agent (+ a gun draft so the stub reads) ---
  const shots = [];
  const contacts = [];
  const fightFx = [...(vehCompiled.fx || [])]; // (fight v2a + vehicle fx → scene `fx`, fx-expand.js)
  const fightFocus = new Map(); // line index → who the camera keeps in the picture (fight generator)
  const fightFace = new Map(); // line index → { id, yaw, prey }: a face the camera must see (one turning on screen)
  const bodyFrom = new Map(); // id of one of the dead put down in a fight → from when its body lies there (that fight's end)
  for (const f of fights) {
    const fl = L.slice(f.i0, f.i1 + 1);
    const actorsIn = people.filter((p) => p.zombie || /pistol|shotgun|carbine|baton|bat|axe|sword|knife|riot_shield/.test(`${p.hands?.R} ${p.hands?.L}`));
    const todo = {
      kind: "fight", t0: f.t0, t1: f.t1, draft: draftFights,
      lines: fl.map((l) => ({ id: l.id, t0: l.a, t1: l.b, text: l.text, tags: l.tags })),
      stage: scene.cast?.stage || "", marks: Object.fromEntries([...set.marks.values()].map((m) => [m.id, { pos: [r3(m.x), r3(m.z)], stand: m.stand, kind: m.kind }])),
      actors: actorsIn.map((p) => ({ id: p.id, pos: at.get(p.id), zombie: !!p.zombie, hands: p.hands || null, mark: p.mark || null })),
      brief: "Hand-build: replace the draft tracks of these actors inside [t0, t1] (docs/fight-rules.md, owner H3 fight rules); keep positions at t0 / t1 continuous with the compiled scene.",
    };
    stage.todo.push(todo);
    if (!draftFights) continue;
    // the fight generator (compile/fight.mjs): arrivals, rounds by distance, blows, falls by ballistics, camera focus
    const g = generateFight({ L, people, zombies, you, at, tr, busy, set, D, subjectOf, findMark, gap, stage, dist, yawTo, r3, WALK, doorGap, stageNote: scene.cast?.stage || "", vehCtx: vehCompiled, crowdCtx, insideSolid, nextT0: fights[fights.indexOf(f) + 1]?.t0 ?? D, levels: new Map(people.filter((p) => !p.zombie).map((p) => [p.id, combatLevelOf(p.id === "you" ? front.combat : p.char?.combat, scene.day)]).filter(([, v]) => v)) }, f);
    for (const pz of promotedZombies) {
      if (!todo.actors.some((a) => a.id === pz.id)) {
        todo.actors.push({ id: pz.id, pos: pz.pos, zombie: true, hands: null, mark: pz.mark || null });
      }
    }
    for (const z of zombies) if (z.down === true && !bodyFrom.has(z.id)) bodyFrom.set(z.id, f.t1);
    shots.push(...g.shots);
    contacts.push(...g.contacts);
    fightFx.push(...(g.fx || []));
    for (const [k, v] of g.focus) fightFocus.set(k, v);
    for (const [k, v] of g.face || []) fightFace.set(k, v);
    Object.assign(todo, {
      generated: { by: "pipeline/h3/compile/fight.mjs", arrivals: g.arrivals, rounds: g.rounds, kills: g.kills, blows: g.blows, ...Object.fromEntries(["bites", "turns", "grabs", "throws", "reloads", "vehRams", "vehBoards", "crowdKills", "crowdPromotes"].filter((k) => g[k]).map((k) => [k, g[k]])), ...(g.turned?.length ? { turned: g.turned } : {}), ...(g.lof?.length ? { lof: g.lof } : {}), ...(g.pressure?.length ? { pressure: g.pressure } : {}), ...(g.notes.length ? { notes: g.notes } : {}) },
      brief: "Generated (compile/fight.mjs): look at it first and tune only what reads wrong (docs/fight-rules.md, owner H3 fight rules); keep positions at t0 / t1 continuous with the compiled scene. Set done_by when you touch it.",
    });
    for (const n of g.notes) gap(stage, { kind: "move", what: `fight ${f.t0.toFixed(1)}–${f.t1.toFixed(1)} s: ${n}`, at: stage.id });
  }
  for (const cr of crowds) {
    delete cr._avail;
    delete cr._look;
    delete cr._doorMark;
    delete cr._doorId;
    delete cr._flooded;
  }
  if (promotedZombies.length && crowds.some((c) => c.handoffs?.length)) {
    const preActors = {};
    for (const p of people) {
      preActors[p.id] = { motion: { start: { pos: p.pos, yaw: p.yaw }, segs: [...(tr.get(p.id)?.segs || [])].sort((a, b) => a.t0 - b.t0) } };
    }
    const prePosAt = (id, t) => {
      const pa = preActors[id];
      if (!pa) return null;
      let pos = [...pa.motion.start.pos];
      for (const sg of pa.motion.segs || []) {
        if (sg.t0 > t || !Array.isArray(sg.to)) continue;
        const arr = sg.arrive ?? sg.t0 + 1;
        if (t >= arr) pos = sg.to;
        else { const k = (t - sg.t0) / Math.max(0.01, arr - sg.t0); pos = [pos[0] + (sg.to[0] - pos[0]) * k, pos[1] + (sg.to[1] - pos[1]) * k]; }
      }
      return { x: pos[0], z: pos[1] };
    };
    try {
      const sim = compileCrowds({ sceneSpec: { duration: D, crowds }, world: set.world, actorPosFn: prePosAt });
      for (const pz of promotedZombies) {
        const hp = sim?.handoffPose?.(pz.id);
        if (!hp) continue;
        pz.pos = [r3(hp.x), r3(hp.z)];
        pz.yaw = r3(hp.yaw);
        pz.handoffPalette = { look: hp.look, shirt: hp.shirt, trousers: hp.trousers, skin: hp.skin, height: hp.height };
      }
    } catch (err) {
      gap(stage, { kind: "other", what: `crowd handoff pre-pass: ${err.message}`, at: stage.id });
    }
  }
  // doors the dead push on rattle on the lines that say so (gym_double_doors `booms`)
  const dd = set.world.prefabs.find((x) => x.type === "gym_double_doors");
  if (dd) dd.booms = L.filter((l) => isDoorImpact(l.text)).map((l) => r2(l.a + 0.4));
  if (fights.length) gap(stage, { kind: "move", what: `fight(s) ${fights.map((f) => `${f.t0.toFixed(1)}–${f.t1.toFixed(1)} s`).join(", ")}: ${draftFights ? "generated — review / tune (fight agent only where it reads wrong)" : "hand choreography (fight agent)"}`, at: stage.id });
  // where someone stands or rides at time t (vehicles via vehiclePoint; walk segments: start → `to`)
  const posAt = (id, t) => {
    const rd = rideAt(id, t);
    if (rd) {
      const vSpec = vehMap.get(rd.vehicle);
      if (vSpec) {
        const ptName = rd.onto === "bed" ? "bed" : rd.onto === "aisle" ? "aisle_front" : rd.seat;
        const pt = vehiclePoint(vSpec, ptName, t);
        if (pt) return [r3(pt.x), r3(pt.z)];
      }
    }
    let pos = P.get(id)?.pos;
    if (!pos) return null;
    for (const sg of [...tr.get(id).segs].sort((a, b) => a.t0 - b.t0)) {
      if (sg.t0 > t) break;
      if (!Array.isArray(sg.to)) continue;
      const arr = sg.arrive ?? sg.t0 + 1;
      if (t >= arr) pos = sg.to;
      else { const k = (t - sg.t0) / Math.max(0.01, arr - sg.t0); pos = [pos[0] + (sg.to[0] - pos[0]) * k, pos[1] + (sg.to[1] - pos[1]) * k]; break; }
    }
    return pos;
  };
  // --- the living standing on a body (auto-sidestep off corpses >= BODY_CLEAR when free time exists, else warn) ---
  if (bodyFrom.size) {
    const lyingBase = /^(sit_|ground_|desk_|lie_|pin_hold|kneel)/;
    const living = people.filter((p) => !p.zombie && !p.turned && !p.behind);
    const warned = new Set();
    const warn = (p, z, t, d, why) => {
      const key = `${p.id}|${z}|${why}`;
      if (warned.has(key)) return;
      warned.add(key);
      gap(stage, { kind: "move", what: `${p.id} stands ${d.toFixed(2)} m from ${z}'s body ${why} (${t.toFixed(1)} s) — step off it: a stand ≥ ${BODY_CLEAR} m from where a body lies (it may tread on one only on the move)`, at: stage.id });
    };
    const clearOffBodies = (pt, tRef, p) => {
      const corpses = [...bodyFrom.entries()].filter(([, from]) => from <= tRef).map(([z]) => posAt(z, tRef) || at.get(z)).filter(Boolean);
      const Z = zoneOfPt(pt);
      const minClear = BODY_CLEAR + 0.12;
      let best = null, bestD = Infinity;
      for (const rad of [0.78, 1.15, 1.6]) {
        for (let k = 0; k < 12; k++) {
          const ang = (k * Math.PI) / 6;
          let cand = [pt[0] + Math.cos(ang) * rad, pt[1] + Math.sin(ang) * rad];
          if (Z) cand = [Math.min(Z.x1 - 0.35, Math.max(Z.x0 + 0.35, cand[0])), Math.min(Z.z1 - 0.35, Math.max(Z.z0 + 0.35, cand[1]))];
          if (corpses.some((c) => dist(cand, c) < minClear)) continue;
          if (insideSolid(cand, 0.38)) continue;
          if (living.some((q) => q !== p && dist(cand, posAt(q.id, tRef) || at.get(q.id)) < 0.72)) continue;
          const dc = dist(pt, cand);
          if (dc < bestD) { bestD = dc; best = cand.map(r3); }
        }
        if (best) break;
      }
      return best;
    };
    for (const p of living) {
      if (lyingBase.test(p.base || "")) continue;
      // (a) as a later fight starts
      for (const f of fights) for (const [z, from] of bodyFrom) {
        if (from > f.t0 || isVehBusyAt(p.id, f.t0)) continue;
        const pp = posAt(p.id, f.t0);
        const d = dist(pp, at.get(z));
        if (d < BODY_CLEAR) {
          const segs = tr.get(p.id).segs;
          const freeBefore = segs.filter((s) => s.t0 < f.t0 - 0.05).reduce((m, s) => Math.max(m, s.t0 + 0.2, s.arrive != null ? s.arrive + 0.1 : 0), 0);
          const alt = f.t0 - freeBefore >= 0.9 ? clearOffBodies(pp, f.t0, p) : null;
          if (alt) {
            const tStep0 = r3(Math.max(freeBefore, f.t0 - 0.8));
            const tArr = r3(f.t0 - 0.06);
            segs.push({ t0: tStep0, clip: "walk", to: alt, arrive: tArr, fade: 0.25 }, { t0: tArr, clip: "idle_alert", yaw: yawTo(pp, alt), fade: 0.2 });
          } else {
            warn(p, z, f.t0, d, "as the fight starts");
          }
        }
      }
      // (b) where a walk ends once the bodies lie there
      for (const s of tr.get(p.id).segs) {
        if (!Array.isArray(s.to) || s.arrive == null || /^z_|^(lunge|strike|blow|attack)/.test(s.clip || "") || isVehBusyAt(p.id, s.arrive)) continue;
        for (const [z, from] of bodyFrom) {
          if (s.arrive < from) continue;
          const d = dist(s.to, at.get(z));
          if (d < BODY_CLEAR) {
            const alt = clearOffBodies(s.to, s.arrive, p);
            if (alt) {
              const oldTo = s.to;
              s.to = alt;
              const trail = tr.get(p.id).segs.find((x) => !Array.isArray(x.to) && Math.abs(x.t0 - s.arrive) < 0.06);
              if (trail) trail.yaw = yawTo(oldTo, alt);
            } else {
              warn(p, z, s.arrive, d, "where a walk ends");
            }
          }
        }
      }
    }
  }
  // --- PROXIMITY_DEAD: idle living actor standing < 2.0 m from a loose active zombie outside fights for >= 3.0 s ---
  {
    // (the dead the script holds — cuffed, zip-tied, chained, strapped down — are no threat to stand by, unless the line has them breaking free)
    const restrained = (z) => /\b(cuffed|handcuffed|zip[- ]?tied|tied|chained|shackled|strapped|restrained)\b/i.test(`${z.state || ""} ${z.note || ""}`) && !/\b(break(s|ing)?|broke|snap(s|ping)?|slip(s|ping)?|tear(s|ing)?|free)\b/i.test(`${z.state || ""} ${z.note || ""}`);
    const looseZombies = zombies.filter((z) => !z.behindOrig && !restrained(z) && !/z_pinned|z_reach_|z_bang|z_strain|z_glass_slap/.test(z.base || ""));
    if (looseZombies.length) {
      const downAt = new Map();
      for (const z of looseZombies) {
        const falls = contacts.filter((c) => c.kind === "fall" && c.actor === z.id && (c.cause === "melee" || c.cause === "vehicle" || c.zone === "head" || c.zone === "leg" || !c.zone)).map((c) => c.t);
        const dt = falls.length ? Math.min(...falls) : (z.down === true ? (fights.find((f) => f.t1)?.t1 ?? D) : Infinity);
        downAt.set(z.id, dt);
      }
      const stationaryBase = /^(sit_|ground_|desk_|lie_|pin_hold|kneel)/;
      const inAnyFight = (t) => fights.some((f) => t >= f.t0 - 0.1 && t <= f.t1 + 0.1);
      const isMovingAt = (id, t) => tr.get(id).segs.some((s) => Array.isArray(s.to) && s.arrive != null && t >= s.t0 && t <= s.arrive);
      for (const p of people) {
        if (p.zombie || p.turned || p.behind || stationaryBase.test(p.base || "")) continue;
        const runs = []; // every stretch this person idles by one of the dead → ONE gap per person (not one per pair)
        for (const z of looseZombies) {
          let runStart = null, runEnd = null, minD = Infinity;
          const flush = () => {
            if (runStart != null && runEnd - runStart >= PROXIMITY_TIME) runs.push({ z: z.id, d: minD, t0: runStart, t1: runEnd });
            runStart = null; runEnd = null; minD = Infinity;
          };
          for (let t = 0; t <= D; t += 0.5) {
            if (inAnyFight(t) || isVehBusyAt(p.id, t) || isMovingAt(p.id, t)) { flush(); continue; }
            if (z.cameAt != null && t < z.cameAt) { flush(); continue; }
            if (t >= (downAt.get(z.id) ?? Infinity)) { flush(); continue; }
            const pp = posAt(p.id, t), zp = posAt(z.id, t);
            if (!pp || !zp) { flush(); continue; }
            const d = dist(pp, zp);
            if (d < PROXIMITY_CLEAR) {
              if (runStart == null) runStart = t;
              runEnd = t + 0.5;
              if (d < minD) minD = d;
            } else {
              flush();
            }
          }
          flush();
        }
        if (runs.length) {
          const near = runs.reduce((m, r) => (r.d < m.d ? r : m));
          const ids = [...new Set(runs.map((r) => r.z))];
          const t0 = Math.min(...runs.map((r) => r.t0)), t1 = Math.max(...runs.map((r) => r.t1)), longest = Math.max(...runs.map((r) => r.t1 - r.t0));
          gap(stage, {
            kind: "move",
            what: `PROXIMITY_DEAD: ${p.id} idles < ${PROXIMITY_CLEAR} m from ${ids.length} loose dead (${ids.slice(0, 6).join(", ")}${ids.length > 6 ? ", …" : ""}; nearest ${near.z} ${near.d.toFixed(2)} m) for up to ${longest.toFixed(1)} s in ${t0.toFixed(1)}–${t1.toFixed(1)} s — move ${p.id} or the dead ≥ ${PROXIMITY_CLEAR} m apart, put the dead behind their door / mark, or engage at once`,
            at: stage.id,
          });
        }
      }
    }
  }
  if (paceLog.length) stage.paces = paceLog;

  // --- crowds already built above before fights ---

  // --- camera: calm coverage, accents only on [BEAT] ---
  const FROMS = [0, -28, 24, -42, 36, 12, -16];
  let fromI = 0;
  // a building plan says which side of the action the cameras stand on (building-plan.mjs camFrom); 0 = the +z side
  const FROM0 = layout?.plan ? layout.camFrom || 0 : 0;
  const nextFrom = () => FROMS[fromI++ % FROMS.length] + FROM0;
  // a fight shot keeps the camera on the set's side of its walls: the next angle of the round whose camera (≈ 6 m off the
  // subjects' middle) stands inside the set's x-range and in front of its back wall — never out behind a wall in the horde
  // (snapshot review 2026-12-10, s02: the doorway fight filmed from behind the crowd)
  const ZB = [...set.zones.values()].reduce((b, Z) => [Math.min(b[0], Z.x0), Math.max(b[1], Z.x1), Math.min(b[2], Z.z0)], [Infinity, -Infinity, Infinity]);
  const fromInside = (ids, t) => {
    const ps = ids.map((id) => posAt(id, t)).filter(Boolean);
    const c = ps.length ? [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length] : [0, 0];
    for (let k = 0; k < FROMS.length; k++) {
      const f = FROMS[(fromI + k) % FROMS.length] + FROM0, az = (f * Math.PI) / 180, cx = c[0] + Math.sin(az) * 6, cz = c[1] + Math.cos(az) * 6;
      if (cx >= ZB[0] + 0.3 && cx <= ZB[1] - 0.3 && cz >= ZB[2] + 0.3) { fromI += k + 1; return f; }
    }
    return nextFrom();
  };
  // a camera that sees a face (fight v2a turn: the one turning must not have its back to the lens): three-quarter front of
  // where it looks, so its prey in front of it stands beside it in the picture, not in front of the face; inside the room
  const faceFrom = (ids, t, fc) => {
    if (!fc) return null;
    const me = posAt(fc.id, t), prey = fc.prey && posAt(fc.prey, t);
    if (!me) return null;
    const ps = ids.map((id) => posAt(id, t)).filter(Boolean);
    const c = ps.length ? [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length] : me;
    const yd = (fc.yaw * 180) / Math.PI;
    // (what stands between the lens and the face: stairs and tall solid fixtures, as floor rectangles [cx, cz, hx, hz])
    const boxes = (set.world.prefabs || []).flatMap((x) => {
      if (x.type === "stairs" && x.from && x.dir) { const ax = Math.abs(x.dir[0]) > Math.abs(x.dir[1]); return [[x.from[0] + x.dir[0] * x.run / 2, x.from[2] + x.dir[1] * x.run / 2, ax ? x.run / 2 : x.width / 2, ax ? x.width / 2 : x.run / 2]]; }
      if (x.type === "kit_item" && x.collider === "solid" && Array.isArray(x.size) && x.size[1] >= 1 && x.pos) return [[x.pos[0], x.pos[2], x.size[0] / 2, x.size[2] / 2]];
      return [];
    });
    // (a ray from the body out toward the lens, 12 m: camera-kit sets the distance by the group's size, so test the whole way)
    const blocked = (az, q) => { for (let k = 2; k <= 60; k++) { const sd = k * 0.2, x = q[0] + Math.sin(az) * sd, z = q[1] + Math.cos(az) * sd; if (boxes.some((B) => Math.abs(x - B[0]) <= B[2] + 0.15 && Math.abs(z - B[1]) <= B[3] + 0.15)) return true; } return false; };
    let best = null;
    for (const off of [55, -55, 40, -40, 70, -70, 25, -25, 85, -85]) {
      const f = Math.round(((yd + off + 540) % 360) - 180), az = (f * Math.PI) / 180;
      const cx = c[0] + Math.sin(az) * 6, cz = c[1] + Math.cos(az) * 6;
      if (!(cx >= ZB[0] + 0.3 && cx <= ZB[1] - 0.3 && cz >= ZB[2] + 0.3)) continue;
      if (blocked(az, me)) continue;
      // how far apart the face and the prey stand as the lens sees them (degrees); the face must not be behind the prey
      let sep = 90;
      if (prey) {
        const a1 = Math.atan2(me[0] - cx, me[1] - cz), a2 = Math.atan2(prey[0] - cx, prey[1] - cz);
        sep = Math.abs((((a1 - a2) * 180) / Math.PI + 540) % 360 - 180);
      }
      const score = Math.min(sep, 12) * 3 - Math.abs(off - 55 * Math.sign(off)) * 0.2 - (prey && blocked(az, prey) ? 8 : 0); // (the face first: a prey half behind a stair still reads)
      if (!best || score > best.score) best = { f, score };
    }
    return best ? best.f : null;
  };
  const units = L.map((l, i) => ({ a: l.a, b: l.b, i, l, fight: inFight(i) }));
  const shotsCam = [];
  const primaryV = vehCompiled.primaryId ? vehMap.get(vehCompiled.primaryId) : null;
  const isBikeVeh = primaryV?.model?.id === "motorbike";
  const ridersAt = (t) => people.filter((p) => !p.zombie && rideAt(p.id, t));
  const roomsOf = (ids, t0 = 0, t1 = t0) => {
    const rs = new Set();
    for (const id of ids) for (const t of [t0, (t0 + t1) / 2, t1]) {
      const p = posAt(id, t);
      for (const Z of set.zones.values()) if (p && p[0] >= Z.x0 - 0.3 && p[0] <= Z.x1 + 0.3 && p[1] >= Z.z0 - 0.3 && p[1] <= Z.z1 + 0.3) rs.add(Z.id);
    }
    return rs.size ? [...rs] : [...set.zones.keys()];
  };
  const seenAt = (p, t) => (p.showAt == null || t >= p.showAt) && (p.hideAt == null || t < p.hideAt) && (!p.behindOrig || (p.cameAt != null && t >= p.cameAt));
  const visibleIds = people.filter((p) => seenAt(p, 0)).map((p) => p.id);
  // who a line without a subject is about: the people at the mark / zone it names, the characters it names, else the dead it names
  const focusOf = (l) => {
    const ids = new Set();
    const mk = findMark(l.text);
    if (mk && set.marks.has(mk.label)) for (const p of people) if (p.mark === mk.label && seenAt(p, l.a)) ids.add(p.id);
    const Z = mk && set.zones.get(mk.label);
    if (Z) for (const p of people) if (seenAt(p, l.a) && p.pos[0] >= Z.x0 && p.pos[0] <= Z.x1) ids.add(p.id);
    const tw = new Set(words(l.text));
    for (const p of people) {
      if (p.zombie || p.id === "you") continue;
      const nm = [p.char?.who, p.char?.name, p.extraName].filter(Boolean).map(words).filter((w) => w.length);
      if (nm.some((w) => w.every((x) => tw.has(x))) || (p.groupWords || []).some((g) => tw.has(g))) ids.add(p.id);
    }
    if (!ids.size && /\b(dead|prisoners?|hands|they|them)\b/i.test(l.text)) for (const z of zombies) if (seenAt(z, l.a)) ids.add(z.id);
    return [...ids];
  };
  for (let u = 0; u < units.length; u++) {
    const U = units[u];
    let shot, key;
    const l = U.l;
    const sid = l.subject && P.get(l.subject) ? l.subject : null;
    const onFoot = sid && !rideAt(sid, U.a);
    if (primaryV && !onFoot && ridersAt(U.a).length > 0) {
      const rList = ridersAt(U.a);
      const vid = primaryV.id;
      const foc = fightFocus.get(U.i);
      const lookVictim = foc?.find((x) => !rList.some((r) => r.id === x)) || sid || rList[0]?.id || "road";
      if (accentLines.has(U.i)) {
        const beatRig = ["chase", "quarter", "side", "hood"][u % 4];
        shot = { frame: { vehicle: vid, rig: beatRig, from: beatRig === "chase" ? 168 : (u % 2 ? 44 : -44), lookAt: U.fight ? lookVictim : "road" }, beat: l.text.slice(0, 80) };
        key = `vbeat:${U.i}`;
      } else if (l.dialogue && P.get(l.speaker) && rideAt(l.speaker, U.a)) {
        const sp = l.speaker;
        if (!isBikeVeh) {
          const rig = u % 2 === 0 ? "backseat" : "over_shoulder";
          shot = { frame: { vehicle: vid, rig, lookAt: sp } };
          key = `vdlg:${rig}:${sp}`;
        } else {
          shot = { frame: { vehicle: vid, rig: "quarter", from: u % 2 ? 42 : -42, lookAt: sp }, follow: "pan" };
          key = `vdlg:bike:${sp}`;
        }
      } else if (U.fight) {
        if (!isBikeVeh && u % 2 === 0) {
          shot = { frame: { vehicle: vid, rig: "windscreen", lookAt: lookVictim === "you" ? "road" : lookVictim } };
          key = `vfight:ws:${U.i}`;
        } else {
          shot = { frame: { vehicle: vid, rig: "quarter", from: u % 2 ? 48 : -48, lookAt: lookVictim }, follow: "pan" };
          key = `vfight:q:${U.i}`;
        }
      } else if (u === 0 || (l.tags || []).includes("WIDE")) {
        shot = { frame: { vehicle: vid, rig: "quarter", from: 38, lookAt: "vehicle" }, follow: "pan" };
        key = "vwide";
      } else if (!isBikeVeh) {
        const rig = ["windscreen", "dash", "backseat"][u % 3];
        const lk = rig === "dash" ? (sid || rList[0]?.id || "driver") : "road";
        shot = { frame: { vehicle: vid, rig, lookAt: lk } };
        key = `vdrv:${rig}:${lk}`;
      } else {
        const rig = u % 2 === 0 ? "quarter" : "side";
        shot = { frame: { vehicle: vid, rig, from: nextFrom(), lookAt: sid || "you" }, follow: "pan" };
        key = `vbike:${rig}`;
      }
    } else if (U.fight && U.i === U.fight.i0) {
      // a fight opens wide on everyone in it (the dead that will come through included)
      const ids = people.filter((p) => seenAt(p, U.a)).map((p) => p.id);
      shot = { frame: { on: ids.length ? ids : ["you"], size: "wide", from: FROM0, angle: "high" }, follow: "still" };
      key = `fight:${U.i}`;
    } else if (l.spatialPlan?.to) {
      const pair = [sid, l.spatialPlan.to];
      const [a,b] = pair.map(id => posAt(id, l.spatialPlan.arrive));
      const from = Math.round(yawTo(a,b)*180/Math.PI + 90);
      shot = { frame: { two: pair, size: "medium", from }, follow: "still" };
      key = "interaction:" + l.id;
    } else if (!U.fight && l.direction?.crowd && !l.direction.camera) {
      const from = crowdAngle(l.direction.crowd, set.world, centroid(people), FROM0);
      shot = { frame: { on: visibleIds, size: "wide", from }, crowdView: l.direction.crowd.action, crowdDoor: l.direction.crowd.door, follow: "still" };
      key = "crowd:" + l.direction.crowd.group;
    } else if (!U.fight && l.direction && P.has(l.direction.focus ?? sid) && seenAt(P.get(l.direction.focus ?? sid), U.a)) {
      const target = l.direction.focus ?? sid;
      const moving = tr.get(target).segs.some(s => s.to && s.t0 >= l.a && s.t0 < l.b);
      const from = moving ? nextFrom() : performanceAngle(target, U.a, P, tr, posAt, faceFrom);
      shot = { frame: { on: target, size: moving ? "full" : "medium", from }, follow: moving ? "pan" : "still" };
      key = `directed:${target}`;
    } else if (accentLines.has(U.i) && U.fight && (fightFocus.get(U.i) || []).length > 1) {
      // a fight beat: the shooter and what it shoots, together (no push-in on a pair)
      shot = { frame: { on: fightFocus.get(U.i), size: "medium", from: faceFrom(fightFocus.get(U.i), U.a, fightFace.get(U.i)) ?? fromInside(fightFocus.get(U.i), U.a) }, follow: "pan", beat: l.text.slice(0, 80) };
      key = `beat${U.i}`;
    } else if (accentLines.has(U.i)) {
      shot = { frame: { on: sid || "you", size: "medium", from: nextFrom() }, beat: l.text.slice(0, 80) };
      key = `beat${U.i}`;
    } else if (U.fight) {
      // inside a fight (draft): the one who acts + the nearest dead, full size, a new angle per line
      const who = sid || "you";
      const wp = posAt(who, U.a) || P.get(who).pos;
      const gf = fightFocus.get(U.i);
      if (gf && gf.length) {
        // the generator's focus: who acts, who they hit, every dead body on the move — the camera turns with them (pan)
        shot = { frame: { on: gf, size: "full", from: faceFrom(gf, U.a, fightFace.get(U.i)) ?? fromInside(gf, U.a) }, follow: "pan" };
        key = `fl:${U.i}`;
      } else {
      const near = zombies.filter((z) => seenAt(z, U.a) && dist(posAt(z.id, U.a) || z.pos, wp) < 5).sort((a, b) => dist(posAt(a.id, U.a) || a.pos, wp) - dist(posAt(b.id, U.a) || b.pos, wp)).slice(0, 2).map((z) => z.id);
      shot = { frame: { on: [who, ...near], size: "full", from: nextFrom() }, follow: "pan" };
      key = `fl:${U.i}`;
      }
    } else if ((u === 0 && !(l.dialogue && P.has(l.speaker))) || (l.tags || []).includes("WIDE")) {
      shot = { frame: { on: visibleIds, size: "wide", from: FROM0, angle: "high" }, follow: "still" };
      key = "wide";
    } else if (l.dialogue && P.get(l.speaker)) {
      const sp = l.speaker, to = speech.find((x) => x.line === l.id)?.to;
      if (scene.bar.cold && u === 0) {
        const from = performanceAngle(sp, l.a, P, tr, posAt, faceFrom);
        shot = { frame: { on: sp, size: "medium", from }, follow: "still" };
        key = `med:${sp}`;
      } else if (to && P.get(to)) { shot = { frame: { two: [to, sp], size: "medium", from: FROM0 } }; key = `pair:${to}>${sp}`; }
      else { shot = { frame: { on: sp, size: "medium", from: nextFrom() } }; key = `med:${sp}`; }
    } else if (sid) {
      const moving = tr.get(sid).segs.some((x) => x.to && x.t0 >= l.a - 0.3 && x.t0 < l.b);
      shot = { frame: { on: sid, size: "full", from: nextFrom() }, follow: moving ? "pan" : "still" };
      key = `full:${sid}`;
    } else {
      const ids = focusOf(l);
      if (ids.length) { shot = { frame: { on: ids, size: ids.length > 3 ? "wide" : "full", from: nextFrom() }, follow: "still" }; key = `focus:${ids.join(",")}`; }
      else { shot = { frame: { on: "you", size: "full", from: nextFrom() }, follow: "still" }; key = "full:you"; }
    }
    const subjects = [].concat(shot.frame.on || shot.frame.ots || shot.frame.two || []);
    const isMemoryLine = (l.tags || []).includes("MEMORY");
    if (isMemoryLine) { shot.look = "memory"; key = `mem:${key}`; }
    const intent = shot.frame.vehicle ? "vehicle" : shot.frame.size === "wide" ? "geography" :
      U.fight || l.tags?.includes("DANGER") ? "action" : l.dialogue || l.spatialPlan?.to ? "dialogue" : shot.beat ? "reaction" :
      shot.follow === "pan" ? "travel" : l.direction ? "reaction" : "observe";
    shotsCam.push({ t0: U.a, t1: U.b, ...shot, subjects, intent, key,
      cameraCue: ["reaction", "follow"].includes(l.direction?.camera) });
  }
  // cover the whole stage: first shot from 0, each shot until the next, the last to the end
  shotsCam.forEach((s, k) => { s.t0 = k === 0 ? 0 : shotsCam[k - 1].t1; s.t1 = k === shotsCam.length - 1 ? D : shotsCam[k + 1].t0; });
  const coverage = planEmphasis(paceSequence(shotsCam), D);
  // doors the story plays on stay in every picture (round-3 review: a cutaway took the gym doors out with their wall)
  const doorIds = set.world.prefabs.filter((x) => x.type === "gym_double_doors").map((x) => x.id);
  // a building plan's scene at a door ("the gym doors"): that door AND the wall it stands in are the picture — a camera
  // on the corridor side keeps them, the dead behind it stay behind it (a camera that ends up behind that wall is still
  // inspected by the gate below, which can retry the sightline without losing the anchor)
  if (layout?.plan && layout.focusDoor) {
    const d = set.world.prefabs.find((x) => x.id === layout.focusDoor);
    const host = d && set.world.prefabs.find((x) => x.type === "wall_box" && (x.openings || []).length && x.size && x.pos
      && Math.abs(x.pos[0] - d.pos[0]) <= x.size[0] / 2 + 0.3 && Math.abs(x.pos[2] - d.pos[2]) <= x.size[2] / 2 + 0.3
      && Math.min(x.size[0], x.size[2]) < 0.6);
    for (const id of [d?.id, host?.id]) if (id && !doorIds.includes(id)) doorIds.push(id);
  }
  // … and who is still in the room behind that door is not framed: the door is the picture, not the dead behind it
  // (a camera told to show them cuts the wall away and the door with it — heroset pilot 2026-12-11, s02 gym doors)
  const behindZ = layout?.plan && layout.focusDoor && layout.behind ? set.zones.get(layout.behind) : null;
  if (behindZ) {
    const inside = (id, t) => { const p = posAt(id, t); return p && p[0] > behindZ.x0 + 0.1 && p[0] < behindZ.x1 - 0.1 && p[1] > behindZ.z0 + 0.1 && p[1] < behindZ.z1 - 0.1; };
    for (const sh of coverage) {
      if (sh.frame?.vehicle) continue;
      const out = (id) => [sh.t0, (sh.t0 + sh.t1) / 2, sh.t1].every((t) => inside(id, t));
      const keepS = sh.subjects.filter((id) => !out(id));
      if (!keepS.length || keepS.length === sh.subjects.length) continue;
      sh.subjects = keepS;
      for (const k of ["on", "ots", "two"]) if (Array.isArray(sh.frame[k])) sh.frame[k] = sh.frame[k].filter((id) => keepS.includes(id));
    }
  }
  const anchors = storySet(set.world,[...doorIds,...(entry?.storyAnchors ?? [])]);
  const cameraZones = [...set.zones.values()];
  const focusDoors=set.world.prefabs.filter(p=>p.type==="gym_double_doors");
  const threshold=focusDoors.length===1 ? focusDoors[0] : null;
  const camShots = directSequence(coverage, posAt, cameraZones).map(({ subjects, ...s }) => frameThreshold({
    ...s,
    t0: r3(s.t0),
    t1: r3(s.t1),
    ...(s.frame?.vehicle ? {} : { cut: anchorCut({ room: roomsOf(subjects, s.t0, s.t1) },anchors) }),
    subjects,
  },threshold,posAt));

  // --- % SHOW motion graphics & live 3D screens ---
  const showOut = compileShowForScene({ scene, L, front, entry, placeName, set, people, at, fortify, camShots,
    timedTrackers: !args["no-timed-trackers"] });
  const compiledShows = showOut.shows || [];
  for (const sh of compiledShows) {
    stage.todo.push({
      kind: "show", t0: sh.t0, t1: sh.t1, mode: sh.mode, draft: true, what: sh.title,
      brief: `Compiled into scene.overlays.shows (${sh.mode}, layout ${sh.layout}). Tune JSON or set done_by to lock.`,
    });
  }
  for (const u of showOut.unresolved || []) {
    stage.todo.push({ kind: "show", t0: u.t0, t1: u.t1, what: u.what, brief: u.why });
    gap(stage, { kind: "other", what: `% SHOW "${u.what}": ${u.why}`, at: stage.id });
  }

  // --- props lifecycle (createSceneItems() in items.js) ---
  const propOut = compileSceneProps({
    shieldOpening: memory.opening.shields,
    speech,
    props, people, L, set, tr, busy, subjectOf, findMark, D, reservations: spatial?.reservations,
    shows: compiledShows,
    hour,
    isBlackout: set.disaster?.blackout === true,
    fights,
    vehCompiled,
  });

  // --- cast.json ---
  const actorsCast = {};
  const missedLook = [];
  const progression = wardrobeAt(wardrobePlan, scene, people);
  for (const p of people) {
    const zone = set.zones.get(set.marks.get(p.mark)?.zone) || (p.pos && zoneOfPt(p.pos));
    p.outfit = wardrobeForPerson(p, wardrobeCategory, wardrobeRoom(zone));
    const { keys: c, missed } = castIdentity(p, castLiving, scene.n, front.profession?.name, progression);
    if (missed.length) missedLook.push(`${p.id}: ${missed.join(", ")}`);
    // the fighting level (fight v2a): the hero's from the frontmatter `combat` (its `arc` by the scene's day), a fighting
    // character's from its own entry — the engine reads it for tempo, the blow pool, kill spacing and the set-ups / misses
    if (!p.zombie) { const lv = combatLevelOf(p.id === "you" ? front.combat : p.char?.combat, scene.day); if (lv) c.combat = lv; }
    const h = p.hands || {};
    const items = [];
    if (h.holster === "pistol") c.pistol = true; // on the belt: drawn on the first shot (holsterUntil)
    for (const [hand, itemId] of [["R", h.R], ["L", h.L]]) {
      if (!itemId) continue;
      if (itemId === "pistol") { c.pistol = true; continue; }
      const itemVar = h.variants?.[hand] || props.find((x) => x.id === itemId)?.variant || null;
      if (itemId === "crossbow" || (itemId === "bow" && itemVar === "crossbow")) { c.crossbow = true; c.gun = "pistol"; continue; }
      if (/^(carbine|shotgun|rifle|smg|longgun|long_gun)$/i.test(itemId)) { c.longGun = /rifle|carbine/i.test(itemId) ? { kind: "rifle" } : true; continue; }
      // a hand weapon the fight generator strikes with: the engine's melee weapon (blow family, reach, hit-stop)
      if (p.fightMelee && itemId === p.fightMelee.item) { c.melee = p.fightMelee.melee; continue; }
      if (itemId === "riot_shield") { c.shield = true; continue; }
      if (propOut.handledCastKeys.has(`${p.id}|${hand}|${itemId}`)) continue;
      const pr = props.find((x) => x.id === itemId);
      const itemVariant = h.variants?.[hand] || pr?.variant || null;
      const itemParams = itemVariant ? { variant: itemVariant, ...(pr?.params || {}) } : (pr?.params || null);
      items.push({ id: itemId, hand, ...(itemParams ? { params: itemParams } : {}) });
    }
    if (items.length) c.items = items;
    actorsCast[p.id] = c;
  }
  for (const m of missedLook) gap(stage, { kind: "item", what: `look words with no rig item — ${m}` });

  // --- scene.json ---
  const actors = {};
  for (const p of people) {
    const t = tr.get(p.id);
    const segs = t.segs.sort((a, b) => a.t0 - b.t0);
    const upper = t.upper.sort((a, b) => a.t0 - b.t0).filter((s, k, arr) => !(k > 0 && arr[k - 1].clip === s.clip && s.clip === null));
    const a = {
      ...(p.showAt != null ? { showAt: r3(p.showAt) } : {}),
      ...(p.hideAt != null ? { hideAt: r3(p.hideAt) } : {}),
      motion: {
        start: { pos: p.pos, yaw: p.yaw, ...(filmSet && set.marks.get(p.mark)?.y ? { y: set.marks.get(p.mark).y } : {}) },
        contactBalance: true,
        solidContacts: true,
        segs,
        ...(t.ride.length ? { ride: t.ride } : {}),
        ...(t.actions?.length ? { actions: t.actions } : {}),
        ...(t.board.length ? { board: t.board } : {}),
        ...(t.alight.length ? { alight: t.alight } : {}),
        ...(t.reach.length ? { reach: t.reach } : {}),
        ...(upper.length ? { upper } : {}),
        ...(t.layers?.length ? { layers: t.layers } : {}),
        ...(t.look.length ? { look: t.look } : {}),
        ...(t.aim.length ? { aim: t.aim } : {}),
      },
    };
    const blink = { kind: "blink_or", expr: actorsCast[p.id].expr, blinkSeed: 1 + (people.indexOf(p) % 9) };
    a.exprTracks = p.zombie ? [{ t0: 0, t1: D, expr: "dead_snarl" }] : splitExpr(t.expr, D, blink);
    if (p.id === "you" || /pistol/.test(`${p.hands?.R} ${p.hands?.holster}`)) {
      const armedScene = zombies.length > 0 || crowds.some((cr) => cr.kind !== "living");
      const inHandPistol = (p.hands?.R === "pistol" && p.hands?.stances?.R !== "stowed") || (p.hands?.L === "pistol" && p.hands?.stances?.L !== "stowed");
      a.holsterUntil = inHandPistol ? 0 : (!armedScene ? (p.drawAt != null ? r3(p.drawAt) : 9999) : (p.drawAt != null ? r3(p.drawAt) : 0));
    }
    actors[p.id] = a;
  }
  // the fight agent's actor list: where each one stands when the window opens and when it closes
  for (const t of stage.todo) if (t.kind === "fight") for (const a of t.actors) { a.pos = posAt(a.id, t.t0 - 0.01)?.map(r3) || a.pos; a.pos_end = posAt(a.id, t.t1)?.map(r3) || null; }
  const statusCards = timedStatusCards(scene);
  const ruleCards = [
    ...(scene.cards || []).filter((c) => c.card?.type === "rule").map((c) => ({
      id: c.id, n: c.card.n, text: c.card.text, label: c.card.label,
      t: r3(c.t0 - scene.start), end: r3(c.t1 - scene.start),
    })),
    ...L.filter((l) => (l.tags || []).includes("RULE")).map((l) => ({
      id: l.id, text: l.text, kind: "rule", t: r3(l.a), end: r3(l.b),
    })),
  ];
  const dayCards = scene.bar.day_card ? [{
    day: scene.bar.day, t: 0, end: r3(scene.bar.day_card),
    ...(scene.bar.day_card_earlier ? { earlier: scene.bar.day_card_earlier } : {}),
  }] : [];
  const barT = scene.bar.day_card ? r3(scene.bar.day_card + 0.1) : 0.4;
  const situationBars = scene.bar.hide ? [] : [{ t: barT, end: Math.min(D - 0.2, barT + 5.4), label: situationLabel(scene.bar, front.cold_open) }];
  crowds.push(...backgroundCast(blocking?.background, scene.n, L));
  const ambSpec = resolveStageAmbience({ world: set.world, scene: { title: `${placeName} · ${scene.bar.text}`, audio: { narration: "narration.wav" }, actors, crowds, todo: stage.todo } });
  const musicCues = planSceneMusicCues({ lines: L, fights, duration: D, sceneStart: stage.start });

  const allFx = [...fightFx, ...(vehCompiled.fx || [])];
  const scenePlay = {
    ...(brief ? { storyBrief: brief } : {}),
    ...stageHandModel({rehearse:args.rehearse, fingerContact:args["finger-contact"]}),
    title: `${placeName} · ${scene.bar.text}`,
    compiled: { by: "pipeline/h3/compile-scene.mjs", episode: ep.episode_id, scene: scene.n, from: stage.start, lines: L.map((l) => l.id) },
    duration: D,
    primaryShooter: "you",
    capsuleRadius: 0.21,
    ...(scene.bar.memory ? { look: "memory" } : {}),
    audio: { narration: "narration.wav" },
    ...(ambSpec ? { ambience: { id: ambSpec.id, ...(ambSpec.secondary ? { secondary: ambSpec.secondary } : {}), space: ambSpec.space, reason: ambSpec.reason } } : {}),
    ...(musicCues.length ? { music_cues: musicCues } : {}),
    overlays: {
      situationBars,
      ...(dayCards.length ? { dayCards } : {}),
      ...(ruleCards.length ? { ruleCards } : {}),
      ...(statusCards.length ? { statusCards } : {}),
      ...(compiledShows.length ? { shows: compiledShows } : {}),
    },
    camera: { fov: 50, accentMax: 0.15, shots: camShots },
    ...(vehCompiled.vehicles.length ? { vehicles: vehCompiled.vehicles } : {}),
    ...(vehCompiled.vehicles.length && shots.length ? { ballistics: true } : {}),
    actors,
    ...(shots.length ? { shots } : {}),
    ...(contacts.length ? { contacts } : {}),
    ...(allFx.length ? { fx: allFx } : {}),
    ...(crowdKills.length ? { crowdKills } : {}),
    ...(speech.length ? { speech } : {}),
    ...(propOut.items.length ? { items: propOut.items } : {}),
    ...(crowds.length ? { crowds } : {}),
    todo: stage.todo,
  };
  const lootPlan = entry?.loot?.[stage.id];
  const survivalLines = lootPlan?.lineIds ? L.filter(l => !lootPlan.lineIds.includes(l.id)) : L;
  compileSurvival({ scene: scenePlay, world: set.world, cast: actorsCast, people, L: survivalLines, D, set, tr, at, busy, props, propOut, subjectOf, findMark, gap, stage, posAt, isVehBusyAt, inFight, day, placeName, entry, outDir: OUT, ep, setsLocal: !!args["sets-local"] });

  if (lootPlan) {
    let carried = [];
    if (lootPlan.continueFrom) {
      const prev = lootPlan.continueFrom;
      if (!/^s[0-9]+_[^/\\]+$/.test(prev) || Number(prev.slice(1).split("_")[0]) >= scene.n)
        throw new Error("[LOOT] Expected an earlier stage ID");
      carried = readJson(path.join(OUT,"stages",prev,"scene.json")).lootInventory;
      if (!Array.isArray(carried)) throw new Error("[LOOT] No saved inventory for "+prev);
    }
    compileLoot(scenePlay, {...lootPlan,items:[...carried,...(lootPlan.items ?? [])]});
    for (const obj of scenePlay.items) {
      if (obj.packOwner && actorsCast[obj.packOwner]) delete actorsCast[obj.packOwner].backpack;
    }
  }

  if (filmProps) {
    scenePlay.items ??= propOut.items;
    stage.filmProps = filmProps.direct(scenePlay, L, posAt);
  }
  const visit = venueVisit(entry?.venueEnvironment, { episode:ep.episode_id, stage:id, site:entry?.site, world:worldId,
    venue, day, hour, out:OUT, episodeDir });
  const cleanWorld = set.world;
  // Preserve an explicit stage override (including false) only for the same episode and scene.
  if (actors.you && actorsCast.you && cleanWorld.hero === undefined) {
    const sameStage = old?.compiled?.episode === ep.episode_id && old?.compiled?.scene === scene.n;
    const saved = sameStage ? readJson(path.join(dir, "world.json"), {}).hero : undefined;
    cleanWorld.hero = saved === undefined ? { actor: "you" } : saved;
  }
  if (visit) set.world = visit.sample(cleanWorld);
  if (entry?.venueActions) {
    if (layout?.plan) checkPortals(set.world, layout, cityAnchor);
    scenePlay.venueActions = entry.venueActions;
    Object.assign(scenePlay, prepareVenue(set.world, scenePlay));
  }
  const livingIds = people.filter(p => !p.zombie && !p.turned && !p.behind).map(p => p.id);
  const crowdIssue = r => gap(stage, {
    kind: "crowd", priority: "production", scene: scene.n, line: r.line, what: r.line + " · " + r.group + " · " + r.reason,
  });
  const behavior = directCrowds(scenePlay, set.world, L, crowdSpecs, crowdIssue);
  if (progression) stage.wardrobeProgression = scenePlay.compiled.wardrobeProgression = progression;
  if (behavior.length) stage.crowdBehavior = scenePlay.compiled.crowdBehavior = behavior;
  stageDoorReactions(scenePlay, set.world, livingIds, posAt);
  stageArrivals(scenePlay, livingIds);
  const performances = memory.active ? directPerformance(scenePlay, L, livingIds, memory.opening.expressions) : [];
  for (const r of performances) if (r.reason) performanceGap(r, r.actor + " · " + r.reason);
  // the camera gate on the compiled cameras: a wall it names (camera inside it / a subject behind it) is taken out of that
  // shot (cut.hide — the invisible cutaway); up to 3 rounds, what is left is reported
  const castFile = { rig: "d", actors: actorsCast };
  // Positioned effects also drive zombie routes. Frame and audit the same scene that plays.
  ensureDir(path.join(dir, "audio"));
  addSoundCues(scenePlay, blocking?.sounds, L, dir);
  if (L.some(l => l.direction)) {
    const { directCinematic } = await import("./compile/cinematic.mjs");
    const decisions = directCinematic(scenePlay, castFile, set.world, L);
    if (decisions.length) stage.cinematic = scenePlay.compiled.cinematic = decisions;
  }
  reframeCuts(scenePlay, filmSet?.camera ?? blocking?.camera);
  if (args.rehearse) stage.rehearsal = rehearseScene(scenePlay, set.world, L);
  if (args["film-acting"]) stage.acting = directFilmActing(scenePlay, set.world, L, livingIds, stage.rehearsal, {fingerContact: args["finger-contact"]});
  if (isolated) scenePlay.compiled.isolatedWardrobe = true;
  const hatLocation = hatRoom(set.world,placeName,roomOverride);
  const accessoryReview = [];
  if (!isolated && missingHatRooms.has(roomLabel)) accessoryReview.push({code:"HAT_SOURCE",
    what:"[HAT_SOURCE] Recompile "+missingHatRooms.get(roomLabel)+" to verify hat placement on return to "+placeName});
  carryHats(hatRooms,hatLocation,scenePlay);
  planHatMotion({
    number:scene.n, decisions:wardrobePlan, lines:L, scene:scenePlay, cast:castFile, people, posAt,
    review:(what,line) => accessoryReview.push({code:"HAT_STAGING",what:"[HAT_STAGING] "+what,line}),
    clear(origin,land,t,actor) {
      if (zoneOfPt(origin) !== zoneOfPt(land) || insideSolid(land,.25) ||
          solids.some(box => segIntersectsBox(origin,land,box,.13))) return false;
      return !people.some(p => p.id !== actor && seenAt(p,t) && dist(posAt(p.id,t) ?? p.pos,land) < .52);
    },
  });
  if (scenePlay.hatMotions?.length) {
    stage.hatMotions = scenePlay.hatMotions;
    carryHats(hatRooms,hatLocation,scenePlay);
  }
  const expectedAccessories = accessoryPlan({scene:scenePlay,cast:castFile,people,room:hatLocation,
    changes:front.continuityChanges?.[scene.n]?.actors,trackRooms:hatSources.size > 0});
  if (expectedAccessories) scenePlay.compiled.accessoryPlan = expectedAccessories;
  for (let round = 0; round < 3; round++) {
    const g = await camGate({ world: set.world, cast: castFile, scene: scenePlay, framingHz: 0 });
    const errs = (g.errors || []).filter((e) => /CAM_IN_WALL|CAM_BLOCKED|CAM_CITY|SPEAKER_CUT|SPEAKER_SMALL|CAM_DOOR_FLOAT/.test(e));
    if (!errs.length) break;
    let fixed = 0;
    for (const e of errs) {
      if (/CAM_DOOR_FLOAT/.test(e)) {
        // a kept door whose wall this shot cuts: let it go with the wall (no frame floating in the room)
        const m = e.match(/camera shot (\d+) .*?door ([A-Za-z0-9_]+) is kept/);
        const sh = m && scenePlay.camera.shots[Number(m[1])];
        if (sh && retryAnchor(sh,m[2],round)) { fixed++; continue; }
        if (sh?.cut?.keep?.includes(m[2])) {
          sh.cut.keep = sh.cut.keep.filter((k) => k !== m[2]);
          if (!sh.cut.keep.length) delete sh.cut.keep;
          fixed++;
        }
        continue;
      }
      if (/CAM_IN_WALL|CAM_BLOCKED/.test(e)) {
        const m = e.match(/camera shot (\d+) .*?(?:inside|behind) ([A-Za-z0-9_]+)/);
        if (!m) continue;
        const sh = scenePlay.camera.shots[Number(m[1])];
        if (!sh) continue;
        if (retryAnchor(sh,m[2],round)) { fixed++; continue; }
        sh.cut ||= {};
        if (Array.isArray(sh.cut.keep) && sh.cut.keep.includes(m[2])) {
          sh.cut.keep = sh.cut.keep.filter((k) => k !== m[2]);
          if (!sh.cut.keep.length) delete sh.cut.keep;
          fixed++;
        }
        sh.cut.hide ||= [];
        if (!sh.cut.hide.includes(m[2])) { sh.cut.hide.push(m[2]); fixed++; }
      } else {
        const m = e.match(/camera shot (\d+) /);
        const sh = m && scenePlay.camera.shots[Number(m[1])];
        if (!sh?.frame) continue;
        if (sh.frame.ots) {
          sh.frame = { two: [...sh.frame.ots], size: "full", from: 0 };
          sh.follow = "pan";
          fixed++;
        } else if (/SPEAKER_/.test(e) && typeof sh.frame.size === "number" && sh.frame.size < 3) {
          sh.frame.size = +(sh.frame.size * 1.18).toFixed(3);
          sh.follow = "pan";
          fixed++;
        } else if (/SPEAKER_/.test(e) && sh.frame.two) {
          const sm = e.match(/"([A-Za-z0-9_]+)" speaks/);
          const spId = sm ? sm[1] : sh.frame.two[1];
          sh.frame = { on: spId, size: "medium", from: 0 };
          sh.follow = "pan";
          fixed++;
        } else if (sh.frame.size === "close" || sh.frame.size === "medium") {
          sh.frame = { ...sh.frame, size: "full" };
          fixed++;
        } else if (sh.frame.size === "full") {
          sh.frame = { ...sh.frame, size: "wide" };
          fixed++;
        }
      }
    }
    if (!fixed) break;
  }
  let cameraReport;
  {
    if (behavior.length) frameCrowdDoors(scenePlay.camera.shots, set.world, posAt);
    const g = await camGate({ world: set.world, cast: castFile, scene: scenePlay });
    cameraReport = g;
    // hero set: the place's near detail (canon pool, saved) drawn where this scene's cameras look (docs/h3-hero-sets.md)
    if (!filmSet && !args["no-dressing"]) {
      const views = (g.report || []).flatMap((r) => r.views || []);
      const avoid = [];
      for (const m of set.marks.values()) if (m?.stand) avoid.push([m.stand[0], m.stand[1], 0.6]);
      for (const a of Object.values(scenePlay.actors || {})) {
        const st = a?.motion?.start?.pos;
        if (st) avoid.push([st[0], st[1], 0.6]);
        for (const sg of a?.motion?.segs || []) if (Array.isArray(sg.to)) avoid.push([sg.to[0], sg.to[1], 0.6]);
      }
      // (never in a vehicle's lane: its body round every place it is during the scene)
      for (const v of vehWalls) {
        const B = vehicleBox(v), rr = Math.hypot(B.halfW, Math.max(B.halfL, B.back) * 0.5) + 0.5;
        for (let t = 0; t <= D; t += 0.25) {
          const q = vehicleAt(v, t), off = Math.max(B.halfL, B.back) * 0.5;
          for (const k of [-1, 0, 1]) avoid.push([r3(q.x + Math.sin(q.yaw) * off * k), r3(q.z + Math.cos(q.yaw) * off * k), r3(rr)]);
        }
      }
      const pk = placeKey(placeName).replace(/[^a-z0-9]+/gi, "_").toLowerCase();
      const siteId = entry?.site || null;
      const canon = siteId && /^H3-E0\d\d$/.test(String(ep.episode_id)) && !args["sets-local"];
      const file = canon ? path.join(ROOT_DIR, "channel", "atlas", "sets", siteId, `${pk}.json`) : path.join(OUT, "sets", `${siteId || "place"}__${pk}.json`);
      const stateFile = path.join(OUT, "sets", `${siteId || "place"}__${pk}.state.json`);
      // a building plan: one canon pool per ROOM (sets/<site>/rooms/<room>.json), shared by every place that shows it
      const roomFile = stage.plan && siteId
        ? (room) => (canon ? path.join(ROOT_DIR, "channel", "atlas", "sets", siteId, "rooms", `${room}.json`) : path.join(OUT, "sets", `${siteId}__room__${room}.json`))
        : null;
      const focusRoom = layout?.storey?.rooms.find(r=>r.id===layout.focus) || layout?.zones?.find(z=>z.id===layout.focus) || {id:placeName};
      const venuePatch = visit && roomPatch(venue,focusRoom,cleanWorld,visit.options.state);
      const dr = dressStage({ world: cleanWorld, views, avoid, file, stateFile, roomFile, venuePatch,
        disaster: set.disaster, zones: set.zones, aging: !args["no-aging"],
        seed: roomFile ? hash32(`${siteId}:rooms`) : hash32(`${siteId || ep.episode_id}:${pk}`) });
      if (visit) set.world = visit.sample(cleanWorld);
      stage.dressing = { ...dr, file: path.relative(ROOT_DIR, file).replace(/\\/g, "/") };
    }
  }
  // the last pass: nothing drives through anything (compile/vehicle-clear.mjs: the VEHICLE_THROUGH gate, mended in place)
  if (scenePlay.vehicles?.length && !args["no-vehicle-clear"]) {
    const vc = await clearVehicleStage({ scene: scenePlay, cast: { rig: "d", actors: actorsCast }, world: set.world, log: (m) => console.log(m) });
    if (vc.before) stage.vehicle_clear = { found: vc.before, left: vc.after, fixes: vc.fixes };
    for (const g of vc.gaps) gap(stage, g);
  }
  visit?.finish(scenePlay);
  writeJson(path.join(dir, "world.json"), set.world);
  const narrationPath = path.join(dir, "audio", "narration.wav");
  const cut = cutAudio(NARR, scene.start, D, narrationPath);
  if (cut && scenePlay.speech?.length) timeDialogue(scenePlay.speech, readDialogueWav(narrationPath));
  const finalScene = { scene: scenePlay, cast: castFile, world: set.world };
  if (stage.dressing || stage.vehicle_clear) cameraReport = await camGate(finalScene);
  const { gate: g, qa, sim: auditedSim } = await auditFilm({ ...finalScene, lines: L, records: behavior, performances, gate: cameraReport });
  const sim = auditedSim ?? (scenePlay.crowds?.length ? simulateCrowds(scenePlay, castFile, set.world) : null);
  const wardrobe = planWardrobe({ ...finalScene, people, sim });
  qa.colour = planColours({ ...finalScene, people, sim });
  const accessories = auditAccessories({...finalScene,sim,source:scene,people,
    decisions:wardrobePlan,history:hatHistory,review:accessoryReview});
  if (accessories) qa.accessories = accessories;
  if (wardrobe) {
    qa.wardrobe = wardrobe;
    if (wardrobe.conflicts.length || wardrobe.unchecked) gap(stage, {
      kind: "film-qa", priority: "production", scene: stage.scene,
      what: `[CROWD_WARDROBE] ${wardrobe.conflicts.length} single-cut views, ${wardrobe.unchecked} frames without a camera. Check locked looks and camera coverage.`,
    });
  }
  writeJson(path.join(dir, "cast.json"), castFile);
  for (const e of g.errors || []) gap(stage, { kind: "other", what: `camera gate after the compiler's fixes: ${e}` });
  stage.cam_errors = (g.errors || []).length;
  stage.framing = g.framing;
  if (stage.cinematic) {
    const { reviewCinematic } = await import("./compile/cinematic.mjs");
    reviewCinematic(scenePlay, stage, g.report, gap);
  }
  stage.framingWarnings = g.warnings.filter(w => /^\[CAM_(SCALE|EDGE|VISIBILITY|REPEAT|AXIS)\]/.test(w));
  stage.direction = directionPlan(L, scenePlay, stage, gap);
  scenePlay.compiled.direction = stage.direction;
  if (spatial) {
    if (spatial.records.some(r => r.give && r.status === "planned")) {
      const { auditTransfers } = await import("./compile/spatial-audit.mjs");
      auditTransfers(scenePlay, castFile, set.world, spatial.records);
      for (const r of spatial.records.filter(r => r.status === "review"))
        gap(stage, { kind: "interaction", priority: "story", scene: stage.scene, line: r.line, what: r.line + " · " + r.reason });
    }
    scenePlay.compiled.spatial = spatial.records;
  }
  if (behavior.some(r => r.action === "pass" && r.status === "planned")) {
    const { auditPassage } = await import("./compile/crowd-audit.mjs");
    auditPassage(scenePlay, castFile, set.world, behavior, crowdIssue, sim);
  }
  const performance = memory.finish(performances, spatial?.records ?? [], scenePlay.items);
  if (performance) stage.performance = scenePlay.compiled.performance = performance;
  stage.filmQA = scenePlay.compiled.filmQA = finishFilmQA(stage, qa, g, gap);
  writeJson(path.join(dir, "scene.json"), scenePlay);

  const stubS = stage.todo.filter((t) => t.kind === "fight").reduce((s, t) => s + (t.t1 - t.t0), 0);
  const showS = compiledShows.reduce((s, x) => s + (x.t1 - x.t0), 0);
  const crowdN = crowds.reduce((s, c) => s + (c.count || 0), 0);
  const disInfo = set.disaster ? { day: set.disaster.day, blackout: set.disaster.blackout, decay: r2(set.disaster.decay), city: !!set.world.city } : null;
  const anchorInfo = set.world.city ? { layout: set.world.city.layout, model: set.cityAnchor?.model || null, lot: set.cityAnchor?.lot || null, yaw: set.world.city.yaw ?? 0 } : null;
  const accentS = scenePlay.camera.shots.filter(s => s.move || s.beat).reduce((a, s) => a + s.t1 - s.t0, 0);
  Object.assign(stage, { duration: D, people: people.length, ...(crowdN ? { crowd: crowdN } : {}), ...(disInfo ? { disaster: disInfo } : {}), ...(anchorInfo ? { city_anchor: anchorInfo } : {}), shots: scenePlay.camera.shots.length, accent_share: r3(accentS / D), fight_s: r3(stubS), items: propOut.items.length, show: compiledShows.length, show_stubs: (showOut.unresolved || []).length, show_s: r3(showS), speech: speech.length, ambience: ambSpec?.id || null, music_cues: musicCues.length });
  console.log(`  ${id}: ${D.toFixed(1)} s · ${people.length} people${crowdN ? ` (+${crowdN} crowd)` : ""}${anchorInfo ? ` · city:${anchorInfo.layout}` : ""}${disInfo ? ` · day ${disInfo.day}${disInfo.blackout ? " blackout" : ""}` : ""} · ${scenePlay.camera.shots.length} shots (accent ${(accentS / D * 100).toFixed(0)} %) · ${speech.length} spoken · ${propOut.items.length} item(s) · ${compiledShows.length} show(s) · fight stub ${stubS.toFixed(1)} s · ${ambSpec?.id || "no-amb"} · ${musicCues.length} cue(s) · ${stage.gaps.length} gap(s)${stage.dressing?.pool ? ` · dressing ${stage.dressing.base}+${stage.dressing.near} of ${stage.dressing.pool} (${stage.dressing.reused ? "saved set" : "new set"})` : ""}`);
  return { stage, dir, duration: D };
}
function splitExpr(list, D, base) {
  const out = [];
  let t = 0;
  for (const e of list.sort((a, b) => a.t0 - b.t0)) {
    const a = Math.max(t, e.t0), b = Math.min(D, e.t1);
    if (b <= a) continue;
    if (a > t) out.push({ t0: r3(t), t1: r3(a), ...base });
    out.push({ t0: r3(a), t1: r3(b), expr: e.expr });
    t = b;
  }
  if (t < D) out.push({ t0: r3(t), t1: r3(D), ...base });
  return out;
}
function cutAudio(src, start, dur, out) {
  if (!fs.existsSync(src)) return false;
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-ss", start.toFixed(3), "-t", dur.toFixed(3), "-i", src, "-ac", "1", "-ar", "48000", out], { encoding: "utf8" });
  if (r.status) console.warn(`  ! ffmpeg cut failed: ${r.stderr}`);
  return !r.status;
}

// ---------- run ----------
const castLiving = livingRoster(storyScenes, rosterMatch, isDeadState);
const wardrobePlan = planWardrobeProgression(storyScenes, front, {
  roster, living:castLiving, resolve:rosterMatch, dead:isDeadState, subject:subjectOf,
});
if (wardrobePlan.length) report.wardrobeProgression = wardrobePlan;
const visited = new Set();
const hatSources = hatSourceScenes(wardrobePlan,roster);
const hatHistory = accessoryHistory();
const hatRooms = new Map(), missingHatRooms = new Map();
console.log(`[S3] ${ep.episode_id}: ${chosen.length} scene(s) → ${OUT}`);
// hands of the day per character (provisional Đ4 `hands` / loadout words), and % STAGE "<item> right hand" for you
const results = [];
{
  const memory = performanceMemory(ep);
  const hasShieldLoadout = JSON.stringify(ep.h3?.loadout ?? []).includes("riot_shield");
  for (const s of storyScenes) {
    if (!s.lines.length && !s.cards.length) continue;
    const selection = chosen.includes(s) ? "compile" : (args["stages-only"] || (wantParts && !wantParts.has(s.part))) ? "replay" : "keep";
    const state = memory.begin(s);
    if (selection === "replay" && !state.active && !props.some(p => p.id === "riot_shield") && !hasShieldLoadout &&
        !hatSources.has(s.n)) continue;
    const r = await compileStage(s, state, selection);
    if (r) results.push(r);
  }
}
/** What each living person holds that day: Đ4 hands / loadout, then the scene's `% STAGE · <item> right hand` (for you). */
function withHands(list, day, stageHands) {
  for (const p of list) {
    if (p.zombie) continue;
    const h = handsFor(p.id, day);
    // `% STAGE · <item> right hand` wins for that scene (the loadout check already warned when it disagrees)
    for (const x of stageHands.filter((x) => (x.who || "you") === p.id)) {
      if (x.hand === "both") {
        h.R = x.item; h.L = null; h.both = true;
        if (x.variant) { h.variants = h.variants || {}; h.variants.R = x.variant; }
        if (x.prop) { h.props = h.props || {}; h.props.R = x.prop; }
        if (x.stance) { h.stances = h.stances || {}; h.stances.R = x.stance; }
      } else {
        h[x.hand] = x.item;
        if (x.variant) { h.variants = h.variants || {}; h.variants[x.hand] = x.variant; }
        if (x.prop) { h.props = h.props || {}; h.props[x.hand] = x.prop; }
        if (x.stance) { h.stances = h.stances || {}; h.stances[x.hand] = x.stance; }
      }
      if (h.holster && (h.R === h.holster || h.L === h.holster)) delete h.holster;
    }
    p.hands = leftShield(h);
  }
  return list;
}

// ---------- sequel recap resolution (docs/series-sequel-h3.md) ----------
function resolveSequelRecap(recapSc, firstStoryResult) {
  const ser = seriesOf(ep);
  if (!recapSc || !ser) return null;
  const rLines = recapSc.lines || [];
  if (!rLines.length) return null;
  const openLine = rLines[0];
  const picLines = rLines.slice(1);
  const openStart = recapSc.start;
  const openEnd = picLines.length ? picLines[0].t0 : recapSc.end;
  const seriesOpen = {
    prev: ser.prev,
    start: 0,
    duration: r3(Math.max(2.6, openEnd - openStart)),
    typeAt: r3(Math.max(0.2, openLine.t0 - openStart)),
    tag: "PREVIOUSLY",
  };

  let prevStages = [];
  let prevDir = null;
  try {
    prevDir = episodeDir(ser.prev);
    const rep = readJson(path.join(prevDir, "h3", "compile_report.json"), null);
    const stDir = path.join(prevDir, "h3", "stages");
    if (rep?.stages?.length) {
      prevStages = rep.stages.map((s) => ({ ...s, dir: path.join(stDir, s.id) })).filter((s) => fs.existsSync(path.join(s.dir, "scene.json")));
    } else if (fs.existsSync(stDir)) {
      prevStages = fs.readdirSync(stDir)
        .filter((d) => fs.existsSync(path.join(stDir, d, "scene.json")))
        .sort()
        .map((id) => {
          const sc = readJson(path.join(stDir, id, "scene.json"));
          return { id, place: sc.title?.split("·")[0]?.trim() || id, bar: sc.title?.split("·").slice(1).join("·").trim() || "", duration: sc.duration, dir: path.join(stDir, id) };
        });
    }
  } catch {}

  const recapPlaces = [];
  const firstSite = firstStoryResult ? placeOfBar(front, firstStoryResult.stage.bar)?.site : null;
  const firstPlaceName = firstStoryResult?.stage?.place || "";

  if (!prevStages.length && picLines.length) {
    report.gaps.push({ kind: "place", what: `sequel recap (${ser.prev}): no compiled h3/stages/ found in ${ser.prev} — compile ${ser.prev} first to re-film [RECAP] lines`, first: "recap" });
  } else {
    picLines.forEach((rl, idx) => {
      const isLast = idx === picLines.length - 1;
      const lineWords = new Set(words(rl.text));
      let best = prevStages[Math.min(prevStages.length - 1, idx)];
      let bestScore = -1;
      for (const ps of prevStages) {
        let sc = 0;
        if (isLast && firstPlaceName && placeKey(ps.place) === placeKey(firstPlaceName)) sc += 20;
        if (isLast && firstSite && ps.bar && new RegExp(placeKey(firstPlaceName), "i").test(ps.bar)) sc += 10;
        const pWords = new Set([...words(ps.place), ...words(ps.bar)]);
        for (const w of lineWords) if (pWords.has(w)) sc += 2;
        if (sc > bestScore) { bestScore = sc; best = ps; }
      }
      const nextT = idx + 1 < picLines.length ? picLines[idx + 1].t0 : recapSc.end;
      const dur = r3(Math.max(1.3, nextT - rl.t0));
      const srcDur = Number(best.duration || 6);
      const winLen = Math.min(srcDur, dur);
      const cap = (best.bar || best.place || "").split("·").map((x) => x.trim()).filter((x) => x && !/^\d{1,2}:\d{2}$/.test(x)).join(" · ");
      recapPlaces.push({
        recap: true,
        id: `recap_${idx + 1}`,
        dir: best.dir,
        start: rl.t0,
        duration: dur,
        window: [0, r3(winLen)],
        ...(idx === 0 ? { hold: 0.25 } : {}),
        look: "recap",
        caption: cap || best.place?.toUpperCase() || "PREVIOUSLY",
        tag: "PREVIOUSLY",
        audio: ["foley", "sky", "ambience"],
        stage: { id: `recap_${idx + 1}`, part: 1, place: best.place, bar: cap, start: rl.t0, duration: dur },
      });
    });
  }
  return { openStart, seriesOpen, recapPlaces, firstSite };
}

// ---------- episode files: one per part, ≤ 12 places ----------
const byPart = new Map();
if (!args["stages-only"]) for (const r of results) {
  if (!byPart.has(r.stage.part)) byPart.set(r.stage.part, []);
  byPart.get(r.stage.part).push(r);
}
const sequelRecap = byPart.has(1) ? resolveSequelRecap(recapScene, byPart.get(1)[0]) : null;
if (sequelRecap && sequelRecap.recapPlaces.length && byPart.has(1)) {
  const p1 = byPart.get(1);
  if (p1[0]) p1[0].recapWipeFrom = sequelRecap.recapPlaces[sequelRecap.recapPlaces.length - 1].caption;
  byPart.set(1, [...sequelRecap.recapPlaces, ...p1]);
}

const episodes = [];
const partKeys = [...byPart.keys()].sort((a, b) => a - b);
const maxStoryPart = Math.max(...storyScenes.map((s) => s.part || 1), 1);

for (const part of partKeys) {
  const list = byPart.get(part);
  for (let c = 0; c * 12 < list.length; c++) {
    const chunk = list.slice(c * 12, c * 12 + 12);
    const isFirstP1Chunk = part === 1 && c === 0 && sequelRecap;
    const isLastChunk = part === maxStoryPart && (c + 1) * 12 >= list.length;
    const name = `p${String(part).padStart(2, "0")}${list.length > 12 ? String.fromCharCode(97 + c) : ""}`;
    const edir = path.join(OUT, name);
    ensureDir(path.join(edir, "audio"));
    const t0 = isFirstP1Chunk ? sequelRecap.openStart : chunk[0].stage.start;

    const places = chunk.map((r, k) => {
      if (r.recap) {
        return {
          id: r.id,
          dir: path.relative(edir, r.dir).replace(/\\/g, "/"),
          start: r3(r.start - t0),
          duration: r.duration,
          window: r.window,
          ...(r.hold ? { hold: r.hold } : {}),
          look: "recap",
          caption: r.caption,
          tag: r.tag,
          stripBar: true,
          audio: r.audio,
        };
      }
      return {
        id: r.stage.id,
        dir: path.relative(edir, r.dir).replace(/\\/g, "/"),
        start: r3(r.stage.start - t0),
        audio: ["fx", "foley", "sky", "ambience"],
        ...(r.recapWipeFrom ? { transition: "recap_wipe", recap: { caption: r.recapWipeFrom, tag: "PREVIOUSLY" } } : {}),
        ...(k > 0 && !r.recapWipeFrom && !chunk[k - 1]?.recap ? { fadeIn: 0.3 } : {}),
        ...(k < chunk.length - 1 && !chunk[k + 1]?.recap ? { fadeOut: 0.3 } : {}),
      };
    });

    const ov = {};
    if (isFirstP1Chunk) {
      ov.seriesOpen = {
        ...sequelRecap.seriesOpen,
        ...(sequelRecap.recapPlaces.length ? { divePlace: sequelRecap.recapPlaces[0].id } : {}),
      };
    }

    let dur = chunk[chunk.length - 1].stage.start + chunk[chunk.length - 1].duration - t0;
    if (isLastChunk && (scoreLines.length || closingLine)) {
      if (scoreLines.length) {
        const scEnd = fileClosedStart ?? tl.duration;
        ov.scorecard = {
          start: r3(scoreStart - t0),
          end: r3(scEnd - t0),
          duration: r3(scEnd - scoreStart),
          job: front.profession?.name || "",
          worldName: front.world?.name || "",
          scores: front.scores || null,
          ...(ep.roles?.text_scorecard ? { text_scorecard: true } : {}),
          lines: scoreLines.map((l) => ({ id: l.id, text: l.text, start: r3(l.start - t0), end: r3(l.end - t0) })),
        };
      }
      if (closingLine) {
        ov.fileclosed = {
          start: r3(fileClosedStart - t0),
          end: r3(tl.duration - t0),
          duration: r3(tl.duration - fileClosedStart),
          lineEnd: r3(closingLine.end - t0),
          job: front.profession?.name || "",
          worldName: front.world?.name || "",
          days: front.days || "",
          scores: front.scores || null,
        };
      }
      dur = r3(tl.duration - t0);
    }

    cutAudio(NARR, t0, dur, path.join(edir, "audio", "narration.wav"));
    const epPlacesForScore = chunk.map((r, k) => {
      const scPath = path.join(r.dir, "scene.json");
      const scJson = fs.existsSync(scPath) ? readJson(scPath, {}) : {};
      return {
        id: r.recap ? r.id : r.stage.id,
        start: places[k].start,
        duration: r.duration ?? scJson.duration ?? 0,
        look: r.recap ? "recap" : scJson.look || null,
        scene: scJson,
      };
    });
    const epMusicCues = planEpisodeMusicCues({ places: epPlacesForScore, overlays: ov, duration: dur });
    writeJson(path.join(edir, "h3_episode.json"), {
      title: `${front.title || ep.episode_id} · Part ${part}`,
      compiled: { from: r3(t0), by: "pipeline/h3/compile-scene.mjs" },
      audio: { narration: "narration.wav" },
      ...(epMusicCues.length ? { music_cues: epMusicCues } : {}),
      ...(Object.keys(ov).length ? { overlays: ov } : {}),
      places,
    });
    episodes.push({ name, dir: edir, from: r3(t0), duration: r3(dur), places: places.length });
  }
}

// ---------- report ----------
const stages = results.map((r) => r.stage);
const film = stages.reduce((s, x) => s + (x.duration || 0), 0);
const fightS = stages.reduce((s, x) => s + (x.fight_s || 0), 0);
report.stages = stages;
report.filmQA = filmSummary(stages, storyScenes.filter(s => s.lines.length || s.cards.length).length, report.gaps);
if (ep.bridge) {
  const {prioritize} = await import("./bridge/requests.mjs");
  report.bridge.requests = prioritize([...ep.bridge.requests, ...report.gaps]);
}
report.episodes = episodes;
report.totals = { stages: stages.length, film_s: r3(film), fight_stub_s: r3(fightS), auto_s: r3(film - fightS), auto_share: r3((film - fightS) / film), shows_compiled: stages.reduce((s, x) => s + (x.show || 0), 0), show_stubs: stages.reduce((s, x) => s + (x.show_stubs || 0), 0), paced: stages.reduce((s, x) => s + (x.paces?.length || 0), 0), gaps: report.gaps.length };
const { writeDesign } = await import("./venue/fit/design-io.mjs");
report.productionDesign = writeDesign(ep, OUT, { compilation: report });
writeJson(path.join(OUT, "compile_report.json"), report);
writeJson(path.join(OUT, "gaps.json"), report.gaps);
const md = [
  `# S3 compile report · ${ep.episode_id}`, "",
  `[Production design](production-design.md) · ${report.productionDesign.status} · ${report.productionDesign.checked}/${report.productionDesign.scenes} sets checked by scene`, "",
  `${stages.length} stage(s), ${film.toFixed(1)} s of film: ${(film - fightS).toFixed(1)} s compiled (calm coverage, dialogue, walks, ${report.totals.shows_compiled} % SHOW graphic(s)), ${fightS.toFixed(1)} s in fight stubs (\`todo: fight\`${draftFights ? ", with a gun / blow draft" : ""}), ${report.totals.show_stubs} unresolved % SHOW stub(s).`, "",
  "| stage | place | s | people | shots | accent | spoken | fight stub | gaps |", "|---|---|---|---|---|---|---|---|---|",
  ...stages.map((s) => `| ${s.id}${s.kept ? ` (kept: ${s.kept})` : ""} | ${s.place} | ${s.duration?.toFixed(1)} | ${s.people} | ${s.shots} | ${s.kept ? "–" : `${((s.accent_share || 0) * 100).toFixed(0)} %`} | ${s.speech} | ${(s.fight_s || 0).toFixed(1)} s | ${s.kept ? "–" : s.gaps.length} |`),
  ...qualityLines(report.filmQA, stages),
  ...progressionLines(wardrobePlan),
  ...hatLines(stages),
  ...(stages.some(s => s.spatial?.length) ? ["", "## Spatial direction (stage seconds)", "",
    ...stages.flatMap(s => (s.spatial || []).map(r => [
      "- " + s.id, r.line, r.status, r.actor + " → " + (r.to ?? r.mark),
      r.path && (r.metres + " m, arrival " + r.arrive + " s"),
      r.contact && (r.give + " " + r.fromHand + " → " + r.toHand + " at " + r.contact + " s"),
      r.wristMetres != null && ("wrists " + r.wristMetres + " m apart"), r.reason,
    ].filter(Boolean).join(" · "))) ] : []),
  ...(stages.some(s => s.cinematic?.length) ? ["", "## Cinematic Camera V3", "",
    ...stages.flatMap(s => (s.cinematic || []).map(r => [
      "- " + s.id, r.line, r.request, r.status, r.shots.length && ("shots " + r.shots.join(", ")),
      r.contact && ("detail at " + r.contact + " s"), r.reaction && ("reaction " + r.reaction),
      r.focus, r.reason,
    ].filter(Boolean).join(" · "))) ] : []),
  ...(stages.some(s => s.crowdBehavior) ? ["", "## Crowd behavior", "",
    ...stages.flatMap(s => (s.crowdBehavior ?? []).map(r =>
      "- " + [s.id, r.line, r.group, r.count, r.action, r.door, r.status, r.crossed != null && r.crossed + "/" + r.count + " crossed", r.reason].filter(Boolean).join(" · "))),
  ] : []),
  ...(stages.some(s => s.performance) ? ["", "## Character performance", "",
    ...stages.flatMap(s => (s.performance?.records ?? []).map(r =>
      "- " + s.id + " · " + r.line + " · " + r.actor + " · " + r.pose + " · " + r.status + (r.reason ? " · " + r.reason : ""))),
    ...stages.flatMap(s => (s.performance?.opening.expressions ?? []).map(r =>
      "- " + s.id + " · " + r.actor + " starts " + r.pose + " from " + r.line)),
    ...stages.flatMap(s => (s.performance?.opening.props ?? []).map(r =>
      "- " + s.id + " · " + r.actor + " starts with " + r.prop + " in " + r.hand + " from " + r.line)),
  ] : []),
  "", "## Hand work (todo)", "",
  ...stages.flatMap((s) => s.todo.map((t) => `- ${s.id} ${t.t0.toFixed(1)}–${t.t1.toFixed(1)} s · **${t.kind}**${t.done_by ? ` (done by ${t.done_by})` : ""} · ${t.kind === "fight" ? t.lines.map((l) => l.id).join(", ") : t.what}`)),
  ...(report.totals.paced ? ["", "## Moves paced to their lines (walk → brisk → jog → sprint, or set off early)", "", ...stages.flatMap((s) => (s.paces || []).map((x) => `- ${s.id} · ${x.id} ${x.d} m · **${x.pace}**${x.preroll ? ` · set off ${x.preroll} s before its line` : ""}${x.line ? ` (${x.line})` : ""}`))] : []),
  "", "## Gaps (like Đ6 needs: make these before or while building)", "",
  ...report.gaps.map((g) => `- [${g.kind}] ${g.what}${g.first ? ` (${g.first})` : ""}`),
  "", "## What the layout reader assumed (Đ3 / Đ4 name spots, never metres — pipeline/h3/compile/layout.mjs)", "", ...ALIGN.map((a) => `- ${a}`), "",
  "## Next", "", ...episodes.map((e) => `- \`node pipeline/run.mjs build ${ep.episode_id}\` → ${path.relative(epDir, e.dir)} (${e.places} place(s), ${e.duration.toFixed(1)} s)`),
].join("\n");
fs.writeFileSync(path.join(OUT, "compile_report.md"), md + "\n");
console.log(`[S3] ${film.toFixed(1)} s compiled: ${(film - fightS).toFixed(1)} s auto, ${fightS.toFixed(1)} s fight stubs, ${report.gaps.length} gap(s) → ${path.join(OUT, "compile_report.md")}`);
for (const e of episodes) console.log(`[S3] episode file ${e.dir} (${e.places} place(s), ${e.duration.toFixed(1)} s)`);
