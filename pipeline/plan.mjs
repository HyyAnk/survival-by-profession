// Stage 3 — cut the narration timeline into shots and write the planning skeletons that
// Claude fills in (image prompts, cast, camera, SFX). Timing comes from timeline.json, so
// every cut lands on a sentence boundary like the reference edit.
//
//   node pipeline/plan.mjs <E### | episode_dir> [--force]
//
// Writes (never overwrites filled files unless --force):
//   shots.json  — one entry per image, fields `prompt`, `cast`, `shot_type`, `camera`, `sfx` to fill
//   cast.json   — characters from the frontmatter, field `look` to fill
import fs from "node:fs";
import path from "node:path";
import { episodeDir, loadConfig, readJson, writeJson, parseArgs, log } from "./lib/common.mjs";
import { inheritH1Cast } from "./lib/inherit.mjs";
import { linePauses, clauseBreaks } from "./lib/pauses.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const cfg = loadConfig().edit;
const ep = readJson(path.join(dir, "episode.json"));
const tl = readJson(path.join(dir, "timeline.json"));
// the scorecard segment: 6 in 5-part videos, parts+1 (11) in one-video stories (episode.json → roles)
const SCORE = ep.roles?.scorecard ?? 6;

// Editorial overrides kept in shots.json → cut_rules: {"new_shot_at": ["s1_006"], "join_prev": ["s2_006"]}
const prevPlan = fs.existsSync(path.join(dir, "shots.json")) ? readJson(path.join(dir, "shots.json")) : null;
// cut_rules.whole: line ids whose long sentence stays ONE picture (no breath-pause clause split)
const cutRules = { new_shot_at: [], join_prev: [], whole: [], ...(prevPlan?.cut_rules || {}) };
// cut_rules.locked: the line → shot grouping is frozen (set after planning on an estimated timeline);
// re-running with the real voice only re-times the same shots, so plans and images stay valid.
const locked = !!(cutRules.locked && prevPlan?.shots?.length);
const lockStarts = new Set(locked ? prevPlan.shots.map((s) => s.lines[0]) : []);
const lockParts = {};
if (locked) for (const s of prevPlan.shots) lockParts[s.lines[0]] = (lockParts[s.lines[0]] || 0) + 1;
const PUNCH_TAGS = new Set(["DANGER", "TWIST", "RESCUE", "BET", "SIGNATURE", "CHOICE", "RULE", "HOOK", "WIDE", "FIGHT", "COLD", "EXHIBIT"]);
// script system v5: segments are the story parts, and part markers are never shown → no chapter cards
const V5 = ep.format === "v5";
const CHAPTER = V5 ? {} : { 2: "DAY 1", 3: "WEEK 1", 4: "MONTH 1", 5: "YEAR 1", 7: "LIFE GOES ON" };
// the first bar of a new day carries a full-screen day card (timeline bar.day_card = its seconds)
// after a cold open (owner 2026-11-18) the card also reads "<N> DAYS EARLIER" (timeline bar.day_card_earlier = N)
const dayCardOf = (bar) => (bar && bar.day_card ? { day: bar.day, dur: bar.day_card, ...(bar.day_card_earlier ? { earlier: bar.day_card_earlier } : {}) } : null);

// the closing "File closed." line becomes the animated file-closed card (its own shot)
const lastNarr = [...tl.entries].reverse().find((e) => e.kind === "narration");
// "File closed." or (since 2026-10-17) "The <job> file closed."
const closingId = lastNarr && /(^|\s)file closed\.?$/i.test(lastNarr.text.trim()) ? lastNarr.id : null;

// ---- group narration into shots ----
const shots = [];
let pendingBar = null;
let cur = null;
let lastNarrEnd = 0;
let lastSeg = null;
const flush = () => {
  if (cur) shots.push(cur);
  cur = null;
};
for (const e of tl.entries) {
  if (e.kind === "cast") continue; // planning data only (scenes[k].cast)
  if (e.kind === "ending_voice") continue; // "Case still open." is mixed into narration.wav under the open-file card
  if (e.kind === "ending") {
    // v5 Ep. 1: the case file left open after the last cliff (silent card, drawn by the composition)
    flush();
    shots.push({ segment: e.segment, scene: e.scene, storyPart: e.part ?? null, start: e.start, narrStart: e.start, end: e.end, lines: [e.id], text: [], tags: [], bar: null, ending: "fileopen" });
    continue;
  }
  if (e.kind === "bar") {
    flush();
    pendingBar = e;
    continue;
  }
  if (e.kind === "card" && e.card?.type === "hud") {
    // H2-SP01 v13 (2026-11-20): "@ HUD · LABEL: value · …" = a silent readout over a first-person picture (never a full-screen card):
    // its own picture shot (layout full, planned like any shot), carrying `hud_card`; build.mjs draws the machine HUD from it unless
    // the shot's stage.hud says otherwise
    flush();
    shots.push({ segment: e.segment, scene: e.scene, storyPart: e.part ?? null, start: pendingBar ? pendingBar.start : e.start, narrStart: e.start, end: e.end, lines: [e.id], text: [], tags: [], bar: pendingBar ? pendingBar.text : null, dayCard: dayCardOf(pendingBar), hud_card: e.card });
    pendingBar = null;
    lastNarrEnd = e.end;
    lastSeg = e.segment;
    continue;
  }
  if (e.kind === "card") {
    // "@ STATUS …" data card: its own full-screen shot, drawn by the composition (no image)
    flush();
    shots.push({ segment: e.segment, scene: e.scene, storyPart: e.part ?? null, start: pendingBar ? pendingBar.start : e.start, narrStart: e.start, end: e.end, lines: [e.id], text: [e.text], tags: [], bar: pendingBar ? pendingBar.text : null, dayCard: dayCardOf(pendingBar), card: e.card });
    pendingBar = null;
    lastNarrEnd = e.end;
    lastSeg = e.segment;
    continue;
  }
  const lineDur = e.end - e.start;
  const forceOwn = e.tags.some((t) => PUNCH_TAGS.has(t)) || e.segment === SCORE || e.id === closingId;
  const sameScene = cur && cur.scene === e.scene && cur.segment === e.segment;
  const withThis = cur ? e.end - cur.narrStart : 0;
  const join = cutRules.join_prev.includes(e.id) && sameScene;
  if (locked) {
    // locked cut: keep every existing boundary, but still honour new splits added to cut_rules.new_shot_at
    if (!sameScene || lockStarts.has(e.id) || cutRules.new_shot_at.includes(e.id)) flush();
  } else if (!join && (!sameScene || forceOwn || cutRules.new_shot_at.includes(e.id) || (cur && cur.forceOwn) || (cur && cur.end - cur.narrStart >= cfg.shot_target_s - 1.2) || withThis > cfg.shot_max_s)) flush();
  if (!cur) {
    // A segment with a chapter card opens right after the previous narration, so the card has air.
    const opensChapter = lastSeg !== null && e.segment !== lastSeg && CHAPTER[e.segment];
    // the file-closed card opens a beat before its line, so the dossier is on screen when the voice says it
    // a line with a `lead` (silence for a loud SFX before the voice) opens its shot that much earlier
    const start = e.id === closingId ? e.start - (cfg.file_card_lead_s ?? 1.2) : opensChapter ? lastNarrEnd + 0.25 : pendingBar ? pendingBar.start : e.start - (e.lead || 0);
    cur = { segment: e.segment, scene: e.scene, storyPart: e.part ?? null, start, narrStart: pendingBar ? pendingBar.start : e.start, end: e.end, lines: [], text: [], tags: [], bar: pendingBar ? pendingBar.text : null, dayCard: dayCardOf(pendingBar), forceOwn };
    pendingBar = null;
  }
  cur.lines.push(e.id);
  cur.text.push(e.text);
  cur.tags.push(...e.tags);
  cur.end = e.end;
  lastNarrEnd = e.end;
  lastSeg = e.segment;
  if (lineDur > cfg.shot_max_s) cur.long = true;
}
flush();

// Contiguous coverage: each shot runs until the next one starts.
shots.forEach((s, i) => {
  s.start = i === 0 ? 0 : s.start;
  s.end = i + 1 < shots.length ? shots[i + 1].start : tl.duration;
});

// Split shots that are still too long into A/B angles of the same moment.
const byId = Object.fromEntries(tl.entries.map((e) => [e.id, e]));
const lineSplit = [];
for (const s of shots) {
  if (locked || s.segment === SCORE || s.card || s.hud_card || s.ending || s.lines.length < 2 || s.end - s.start <= cfg.shot_max_s) {
    lineSplit.push(s);
    continue;
  }
  // Too long with several lines: cut on sentence boundaries instead of mid-sentence.
  s.lines.forEach((id, k) => {
    const e = byId[id];
    lineSplit.push({ ...s, lines: [id], text: [e.text], tags: e.tags, start: k === 0 ? s.start : e.start, end: k + 1 < s.lines.length ? byId[s.lines[k + 1]].start : s.end, bar: k === 0 ? s.bar : null, dayCard: k === 0 ? s.dayCard : null });
  });
}
// One long sentence (story-voice scripts, Writing Rules v4): cut it where the narrator breathes, at a
// comma / colon / dash that has a real pause in voice/lines/<id>.wav, so each clause gets its own
// picture ("you haul the cart out, | swing it across the aisle, | …"). Each piece carries `clause`.
const CLAUSE_SPLIT = cfg.clause_split_s ?? Infinity;
const CLAUSE_MIN = cfg.clause_min_s ?? 2;
function clausePieces(s) {
  if (locked || s.segment === SCORE || s.card || s.hud_card || s.ending || s.lines.length !== 1 || s.lines[0] === closingId || (cutRules.whole || []).includes(s.lines[0])) return null;
  const dur = s.end - s.start;
  if (dur <= CLAUSE_SPLIT) return null;
  const e = byId[s.lines[0]];
  const br = clauseBreaks(e.text, e.end - e.start, linePauses(path.join(dir, "voice", "lines", `${e.id}.wav`)))
    .filter((b) => b.snapped)
    .map((b) => ({ ...b, abs: e.start + b.t }));
  let n = Math.max(2, Math.round(dur / cfg.shot_target_s));
  while (dur / n > cfg.shot_max_s) n++;
  const chosen = [];
  let last = s.start;
  for (let k = 1; k < n; k++) {
    const ideal = s.start + (dur * k) / n;
    const cands = br.filter((b) => b.abs - last >= CLAUSE_MIN && s.end - b.abs >= CLAUSE_MIN);
    if (!cands.length) break;
    const b = cands.reduce((a, c) => (Math.abs(c.abs - ideal) < Math.abs(a.abs - ideal) ? c : a));
    chosen.push(b);
    last = b.abs;
  }
  if (!chosen.length) return null;
  const cuts = [s.start, ...chosen.map((b) => b.abs), s.end];
  // a piece still far too long → equal angles read better than one stuck frame
  if (cuts.some((t, i) => i > 0 && t - cuts[i - 1] > cfg.shot_max_s + 1)) return null;
  const at = [0, ...chosen.map((b) => b.at), e.text.length];
  return cuts.slice(1).map((t, k) => ({ ...s, start: cuts[k], end: t, part: k + 1, parts: cuts.length - 1, bar: k === 0 ? s.bar : null, dayCard: k === 0 ? s.dayCard : null, clause: e.text.slice(at[k], at[k + 1]).trim() }));
}

const out = [];
for (const s of lineSplit) {
  const pieces = clausePieces(s);
  if (pieces) {
    out.push(...pieces);
    continue;
  }
  const dur = s.end - s.start;
  // the closing "File closed." line is one animated case-file card: never split it into angles
  const parts = s.lines[0] === closingId || s.ending ? 1 : locked ? lockParts[s.lines[0]] || 1 : s.segment === SCORE || s.card || s.hud_card ? 1 : Math.max(1, Math.ceil(dur / cfg.shot_max_s));
  for (let k = 0; k < parts; k++) {
    const a = s.start + (dur * k) / parts;
    const b = s.start + (dur * (k + 1)) / parts;
    out.push({ ...s, start: a, end: b, part: parts > 1 ? k + 1 : undefined, parts: parts > 1 ? parts : undefined, bar: k === 0 ? s.bar : null, dayCard: k === 0 ? s.dayCard : null });
  }
}

// Scorecard: one designed layout spanning the scorecard segment (SCORE).
const final = [];
for (const s of out) {
  const prev = final[final.length - 1];
  if (s.segment === SCORE && prev && prev.segment === SCORE && s.lines[0] !== closingId && prev.lines[0] !== closingId) {
    prev.end = s.end;
    prev.lines.push(...s.lines);
    prev.text.push(...s.text);
    continue;
  }
  final.push(s);
}

const firstOfSegment = new Set();
const segSeen = new Set();
const shotsJson = final.map((s, i) => {
  // Stable id = first sentence of the shot (+ part), so re-timing never renames shots or orphans images.
  const id = `sh_${s.lines[0]}${s.part ? `_${s.part}` : ""}`;
  const isFirst = !segSeen.has(s.segment);
  segSeen.add(s.segment);
  if (isFirst) firstOfSegment.add(id);
  return {
    id,
    segment: s.segment,
    scene: s.scene,
    start: +s.start.toFixed(3),
    end: +s.end.toFixed(3),
    dur: +(s.end - s.start).toFixed(2),
    lines: s.lines,
    narration: s.text.join(" "),
    ...(s.clause ? { clause: s.clause } : {}),
    tags: [...new Set(s.tags)],
    bar: s.bar,
    ...(s.dayCard ? { day_card: s.dayCard } : {}),
    chapter: isFirst && CHAPTER[s.segment] ? CHAPTER[s.segment] : null,
    part: s.part ?? null,
    story_part: s.storyPart ?? null,
    ...(s.card ? { card: s.card } : {}),
    ...(s.hud_card ? { hud_card: s.hud_card } : {}),
    // cards and [RULE] lines are typographic shots drawn by the composition; the planner may override rule → full
    // v5 "@ RULE · N · text" lines are rule cards; the v5 Ep. 1 ending is the open case file
    layout: s.ending ? s.ending : s.lines[0] === closingId ? "fileclosed" : s.segment === SCORE ? "scorecard" : s.card ? (s.card.type === "rule" ? "rule" : "card") : s.tags.includes("RULE") ? "rule" : "full",
    cast: [],
    shot_type: "",
    prompt: "",
    bubble: false,
    camera: "",
    sfx: [],
  };
});

const shotsPath = path.join(dir, "shots.json");
const PLAN_FIELDS = ["layout", "cast", "shot_type", "prompt", "bubble", "camera", "sfx", "panels", "inset", "refs_extra", "notes", "location", "image", "base", "focus", "icon", "fx", "reuse", "time", "lock", "lock_opts", "transition", "motion", "marks"];
if (fs.existsSync(shotsPath) && !args.force) {
  const old = readJson(shotsPath);
  const byOldId = Object.fromEntries(old.shots.map((s) => [s.id, s]));
  let kept = 0;
  const review = [];
  for (const s of shotsJson) {
    let src = byOldId[s.id];
    if (src) kept++;
    else {
      src = old.shots.find((o) => o.lines.includes(s.lines[0]));
      if (src && src.prompt) {
        s.needs_review = `cut changed: plan copied from ${src.id}`;
        review.push(s.id);
      }
    }
    if (src) for (const k of PLAN_FIELDS) if (src[k] !== undefined && !(k === "layout" && (s.segment === SCORE || s.card || s.layout === "fileclosed" || s.layout === "fileopen")) && !(s.layout === "fileclosed" && k !== "sfx" && k !== "notes") && !(s.layout === "fileopen" && !["sfx", "notes", "prompt", "cast", "shot_type", "location", "reuse"].includes(k))) s[k] = src[k];
  }
  // the script's % CAST line is the source of truth for who is in each scene: refresh it on every re-cut
  const scenesNow = { ...old.scenes };
  for (const e of tl.entries.filter((x) => x.kind === "cast")) scenesNow[String(e.scene)] = { ...(scenesNow[String(e.scene)] || {}), cast: e.text, ...(e.stage ? { stage: e.stage } : {}) };
  // the Situation Bar of each scene comes from the timeline too (H2-E037 v03, 2026-11-19: a cold open inserted at the top renumbered every
  // scene, and the old bars stayed one scene off — cold-open.mjs found no "COLD OPEN" bar and the light check misread every plate)
  for (const e of tl.entries.filter((x) => x.kind === "bar")) scenesNow[String(e.scene)] = { ...(scenesNow[String(e.scene)] || {}), segment: e.segment, bar: e.text, ...(e.memory ? { flashback: "memory" } : e.prologue ? { flashback: "prologue" } : {}), ...(e.hide ? { bar_hidden: true } : {}) }; // special episodes (H2-SP01): MEMORY / PROLOGUE scenes
  writeJson(shotsPath, { ...old, cut_rules: cutRules, scenes: scenesNow, shots: shotsJson });
  log(`re-timed${locked ? " (cut locked)" : ""}: ${kept}/${shotsJson.length} shots kept their plan${review.length ? `; review ${review.join(", ")}` : ""}`);
} else writeJson(shotsPath, { cut_rules: cutRules, scenes: buildScenes(), music_cues: [], icons: {}, facts: {}, shots: shotsJson });

function buildScenes() {
  const scenes = {};
  for (const e of tl.entries) {
    const k = String(e.scene);
    if (!scenes[k]) scenes[k] = { segment: e.segment, bar: e.kind === "bar" ? e.text : null, cast: null, location: "", ambience: "", notes: "" };
    if (e.kind === "bar") Object.assign(scenes[k], { ...(e.memory ? { flashback: "memory" } : e.prologue ? { flashback: "prologue" } : {}), ...(e.hide ? { bar_hidden: true } : {}) }); // special episodes (H2-SP01): MEMORY / PROLOGUE scenes
    if (e.kind === "cast") { scenes[k].cast = e.text; if (e.stage) scenes[k].stage = e.stage; }
  }
  return scenes;
}

// ---- cast skeleton ----
const castPath = path.join(dir, "cast.json");
if (!fs.existsSync(castPath) || args.force) {
  const f = ep.front;
  const cast = {};
  const pr = f.protagonist || {};
  cast.you = { name: "You", role: "protagonist", track: pr.track ?? null, age: pr.age ?? null, job: f.profession?.name ?? null, look: "", script_look: pr.look ?? null, wardrobe_by_segment: {} };
  if (f.loved_one?.name) {
    const k = f.loved_one.name.toLowerCase();
    cast[k] = { name: f.loved_one.name, role: "loved_one", relationship: f.loved_one.relationship ?? null, job: f.loved_one.job ?? null, trait: f.loved_one.trait ?? null, look: "", script_look: f.loved_one.look ?? null, wardrobe_by_segment: {} };
  }
  for (const s of f.supporting || []) {
    if (!s?.name) continue;
    cast[s.name.toLowerCase()] = { name: s.name, role: "supporting", trait: s.trait ?? null, look: "", script_look: s.look ?? null, wardrobe_by_segment: {} };
  }
  // recurring extras named in the script frontmatter (script format v2) get their own sheet
  for (const x of f.extras || []) {
    if (!x?.who) continue;
    const k = String(x.who).toLowerCase().replace(/^the\s+/, "").replace(/\b(from|in|with|of)\b/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    cast[k] = { name: x.who.replace(/^the\s+/i, ""), role: "extra", look: "", script_look: x.look ?? null, wardrobe_by_segment: {} };
  }
  const CREATURE = { W01: ["zombies", "the zombies"], W02: ["machines", "the System's robots and drones"], W03: ["aliens", "the alien ships and walkers"] };
  const cr = CREATURE[f.world?.id];
  if (cr) cast[cr[0]] = { name: cr[1], role: "creature", sheet: `channel:${f.world.id}_creature`, look: "exactly as in the world design sheet" };
  writeJson(castPath, cast);
  // v5 Ep. 2 (H1): characters of Ep. 1 keep Ep. 1's approved look and sheet
  if (ep.method !== "H2") inheritH1Cast(dir, ep);
}

const durs = shotsJson.map((s) => s.dur);
log(`${shotsJson.length} shots · avg ${(durs.reduce((a, b) => a + b, 0) / durs.length).toFixed(1)}s · min ${Math.min(...durs).toFixed(1)}s · max ${Math.max(...durs).toFixed(1)}s`);
log(`Fill: cast.json (look), shots.json (scenes[].location, shots[].prompt/cast/shot_type/camera/sfx). Guide: pipeline/SHOT_GUIDE.md`);
