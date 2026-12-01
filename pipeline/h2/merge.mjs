// H2 — merge part files (h2/parts/pNN.json) into shots.json.
//   node pipeline/h2/merge.mjs <episode dir> [pNN.json …]   (default: every h2/parts/p*.json)
// A part file: { part, shots: [{ id, stage, sfx?, fx?, focus? }], scenes?: { "<n>": { location, ambience, ambience_vol } },
//                music_cues?: [{ from, to, mood, vol? }], diagram_art?: { "rule_<shot id>": "what to draw" },
//                facts?: { "<line id>": "fact" } (pre-v5 only: v5 has no FILE NOTE, owner 2026-10-17) }
// Only these fields are written; ids must already exist in shots.json (the cut). Music cues of a part replace
// earlier cues that start inside that part.
import fs from "node:fs";
import os from "node:os";
import { castHasInjury, dayOfBar } from "./injury-lib.mjs"; // injury pass (motion 47)
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, writeJson, pool, log } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { resolveFeeds } from "./feeds.mjs"; // H2-E032 engine pass 2: camera feeds showing other shots
import { srcSig } from "./cold-sig.mjs"; // cold open (owner 2026-11-18): stale re-staged shots
import { stageToShot } from "./slowmo.mjs"; // motion 28: slow motion re-times the shot's SFX
import { stripAutoSfx, addAutoSfx } from "./auto-sfx.mjs"; // motion 28/29 auto cues, idempotent (2026-11-30)
import { applyCarry } from "./carry.mjs"; // owner 2026-11-23: one place = one take (cast.json `carry: 1`)
import { expandTakes } from "./takes.mjs"; // owner 2026-11-27: master take (one continuous H2Stage spanning multiple consecutive shots)
import { applyFuseTakes } from "./fuse-takes.mjs"; // owner 2026-11-27: automatic Master Take compiler (cast.json `fuse_takes: 1`)
import { computeShotHashes } from "./h2-gate.mjs"; // 2026-11-30 P0: deterministic plan_hash for stale-report detection

const rawArgs = process.argv.slice(2);
const noGates = rawArgs.includes("--no-gates");
const wIdx = rawArgs.indexOf("--workers");
const optWorkers = wIdx >= 0 ? Number(rawArgs[wIdx + 1]) : null;
const posArgs = rawArgs.filter((a, i) => !a.startsWith("--") && (wIdx < 0 || i !== wIdx + 1));
const dir = path.resolve(posArgs[0]);
const pdir = path.join(dir, "h2", "parts");
const files = posArgs.slice(1).length ? posArgs.slice(1) : fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f)).sort();
const sp = path.join(dir, "shots.json");
const plan = readJson(sp);
const ep = readJson(path.join(dir, "episode.json"));
const partOf = Object.fromEntries(ep.lines.map((l) => [l.id, l.part]));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let n = 0;
const problems = [];
for (const f of files) {
  const P = readJson(path.join(pdir, path.basename(f)));
  for (const s of expandTakes(P.shots || [], byId)) {
    const t = byId[s.id];
    if (!t) { problems.push(`${f}: unknown shot ${s.id}`); continue; }
    for (const k of ["stage", "sfx", "fx", "focus", "motion", "marks", "foley", "cut"]) if (s[k] !== undefined) t[k] = s[k]; // foley: false = no auto foley (guide/foley.md)
    // SFX cue times may be "40%" of the shot like stage times: resolved against the current (voiced) length
    const dur = (t.end ?? 0) - (t.start ?? 0);
    const pc = (v) => (typeof v === "string" && /^-?[\d.]+%$/.test(v) ? +((parseFloat(v) / 100) * dur).toFixed(3) : v);
    // the merge's own cues (slow-motion whoosh, notice sting) are re-made on every merge — never stacked (auto-sfx.mjs, H2-E040 32:09)
    stripAutoSfx(t);
    if (Array.isArray(t.sfx)) t.sfx = t.sfx.map((c) => (typeof c === "string" ? c : { ...c, at: pc(c.at), dur: pc(c.dur) }));
    // motion 28 slow motion (stage.slowmo): SFX `at` are written on the STAGE clock like the steps → re-timed to the shot clock
    // (`clock: "shot"` on a cue keeps it as written). A re-timed cue is marked `clock: "shot"` so a later merge of a part shot without
    // its own `sfx` (the list stays in shots.json) does not re-time it a second time.
    if (t.stage && t.stage.slowmo && !t.stage.time) {
      const sm = t.stage.slowmo;
      if (Array.isArray(t.sfx)) t.sfx = t.sfx.map((c) => (typeof c === "string" || c.clock === "shot" || typeof c.at !== "number" ? c : { ...c, at: +stageToShot(sm, c.at).toFixed(3), clock: "shot" }));
    }
    // motion layer (lib/motion.mjs) items take the same "40%" times
    for (const k of ["motion", "marks"]) if (Array.isArray(t[k])) t[k] = t[k].map((c) => ({ ...c, at: pc(c.at), dur: pc(c.dur) }));
    // motion 28 whoosh in / release per slow-motion window + motion 29 notice sting (auto-sfx.mjs)
    addAutoSfx(t);
    if (t.stage && (!t.layout || t.layout === "full")) t.layout = "full";
    n++;
  }
  for (const [k, v] of Object.entries(P.scenes || {})) plan.scenes[k] = { ...(plan.scenes[k] || {}), ...v };
  if (ep.format !== "v5") for (const [k, v] of Object.entries(P.facts || {})) (plan.facts ||= {})[k] = v;
  // the SURVIVAL RULE card's illustration (pipeline/diagram-art.mjs → images/diagrams/rule_<shot id>.jpg)
  for (const [k, v] of Object.entries(P.diagram_art || {})) (plan.diagram_art ||= {})[k] = v;
  for (const [k, v] of Object.entries(P.diagrams || {})) (plan.diagrams ||= {})[k] = v;
  if (P.music_cues) {
    const part = P.part;
    // 2026-11-16 (H2-E036): planners write cues with SHOT ids (sh_s1_067); build.mjs keys them by LINE id → store line ids
    // (from = the shot's first line, to = its last). Before this every cue was dropped by build and, since partOf only knows
    // line ids, never replaced on a re-merge either (E036 had each cue 7×).
    const byShot = Object.fromEntries(plan.shots.map((t) => [t.id, t.lines || []]));
    const toLine = (id, last) => (partOf[id] !== undefined || !byShot[id]?.length ? id : byShot[id][last ? byShot[id].length - 1 : 0]);
    const mapped = P.music_cues.map((c) => ({ ...c, from: toLine(c.from, false), to: toLine(c.to || c.from, true) }));
    const cues = mapped.filter((c) => {
      if (partOf[c.from] !== undefined) return true;
      problems.push(`${f}: music_cue from "${c.from}" does not map to a line in episode.json — dropped`);
      return false;
    });
    plan.music_cues = (plan.music_cues || []).map((c) => ({ ...c, from: toLine(c.from, false), to: toLine(c.to || c.from, true) }))
      .filter((c) => partOf[c.from] !== undefined && partOf[c.from] !== part).concat(cues); // H2-E030 v06: a cue on a line the re-lock removed/renamed is dropped (it stuck forever before)
  }
}
// combat levels (motion 10, guide/fight-levels.md): a character whose level changes over the story (cast.json → characters.<id>.combat.arc
// [{ day, level }]) fights at that day's level — written into the shot as stage.combat.<actor key> (a level the part file sets wins)
{ const cast = readJson(path.join(dir, "h2", "cast.json"), { characters: {} }), arcs = Object.entries(cast.characters || {}).filter(([, c]) => c.combat && c.combat.arc && c.combat.arc.length);
  let na = 0;
  if (arcs.length && (cast.motion || 1) >= 10) for (const t of plan.shots) {
    if (!t.stage || !t.stage.actors?.length) continue;
    const bar = t.bar || (plan.scenes[t.scene] || {}).bar || "", m = /DAY\s+(\d+)/i.exec(bar); if (!m) continue;
    const day = +m[1];
    for (const [id, c] of arcs) {
      let lv = c.combat.level; for (const a of c.combat.arc) if (a.day <= day) lv = a.level;
      if (lv === c.combat.level) continue;
      for (const a of t.stage.actors) { if (String(a.who || "").split("@")[0] !== id) continue; const key = a.key || id;
        if (!(t.stage.combat && t.stage.combat[key])) { t.stage.combat = { ...(t.stage.combat || {}), [key]: { level: lv, ...(c.combat.gun ? { gun: c.combat.gun } : {}) } }; na++; } }
    }
  }
  if (na) log(`combat arc: ${na} actor(s) in shots set to their day's level (stage.combat)`); }
// injury pass (motion 47, guide/injuries.md): characters with `injury` entries (cast.json characters.<id>.injury or a variant's, with
// from / heal days) — every shot gets its Situation Bar day as stage.day, so the engine knows which injuries a shot shows (a day the
// part file sets wins). Nothing is written when no character has an injury.
{ const cast = readJson(path.join(dir, "h2", "cast.json"), { characters: {} });
  if (castHasInjury(cast)) { let nd = 0;
    for (const t of plan.shots) { if (!t.stage || !t.stage.actors?.length || t.stage.day != null || ((t.stage.motion || cast.motion || 1) < 47)) continue;
      const d = dayOfBar(t.bar || (plan.scenes[t.scene] || {}).bar); if (d == null) continue; t.stage.day = d; nd++; }
    if (nd) log(`injury: ${nd} shot(s) given their day (stage.day) for the cast's injuries`); } }
// H2-E032 engine pass 2 (2026-11-09): camera feeds `{ shot: "<id>" }` (tablet_ui / screen app "cams") → that shot's stage copied into
// `scene` (+ its length), so the tile shows the same scene as the full shot (pipeline/h2/feeds.mjs; the part files keep the reference)
{ const idx = Object.fromEntries(plan.shots.filter((t) => t.stage).map((t) => [t.id, { stage: t.stage, dur: Math.max(0.5, (t.end ?? 0) - (t.start ?? 0)) || 4 }]));
  let nf = 0;
  for (const t of plan.shots) { if (!t.stage) continue; const r = resolveFeeds(t.stage, idx, t.id); if (r.stage !== t.stage) { t.stage = r.stage; nf++; } for (const q of r.problems) problems.push(`${t.id}: ${q}`); }
  if (nf) log(`camera feeds: ${nf} shot(s) with scene feeds resolved`); }
// cold open (owner 2026-11-18, guide/set-pieces.md "Cold open"): Part 1's cold shots re-stage later shots (cold-open.mjs) — flag the
// ones never imported and the ones whose source changed since
{
  const coldK = Object.keys(plan.scenes || {}).find((k) => /^\s*cold\s+open\b/i.test(String(plan.scenes[k].bar || "")));
  if (coldK) {
    const refs = [];
    for (const f of files) for (const s of readJson(path.join(pdir, path.basename(f))).shots || []) if (s.src && byId[s.id] && String(byId[s.id].scene) === String(coldK)) refs.push(s);
    const stale = refs.filter((s) => byId[s.src] && s.src_sig && srcSig(byId[s.src]) !== s.src_sig).map((s) => `${s.id}←${s.src}`);
    const never = refs.filter((s) => !s.src_sig).map((s) => s.id);
    if (stale.length) problems.push(`cold open copied from an older plan of its source: ${stale.join(", ")} → node pipeline/h2/cold-open.mjs <ep>, then h2-merge again`);
    if (never.length) problems.push(`cold-open shot(s) with src but never imported: ${never.join(", ")} → node pipeline/h2/cold-open.mjs <ep>`);
  }
}
plan.music_cues = (plan.music_cues || []).filter((c, i, a) => a.findIndex((x) => JSON.stringify(x) === JSON.stringify(c)) === i).sort((a, b) => plan.shots.findIndex((s) => s.lines.includes(a.from)) - plan.shots.findIndex((s) => s.lines.includes(b.from)));
if (ep.format === "v5" && plan.facts) delete plan.facts;
// Master Take compiler (owner 2026-11-27): fuse consecutive same-plate runs into ONE continuous H2Stage (cast.json `fuse_takes: 1`)
applyFuseTakes(dir, plan);
// one place = one take (owner 2026-11-23, H2-E018): same-plate cuts run on — the camera glides from the last frame, people carry over
// (pipeline/h2/carry.mjs; on with cast.json `carry: 1`; a re-merge first restores the planned actors kept in stage.carry.was)
applyCarry(dir, plan);
writeJson(sp, plan);
// FILE NOTE pages written per part (h2/filenotes.d/pNN.json → { pages }) merge into h2/filenotes.json, so parallel
// part planners never write one shared file (script system v5: one page per part)
const fnd = path.join(dir, "h2", "filenotes.d");
if (ep.format !== "v5" && fs.existsSync(fnd)) {
  const fnp = path.join(dir, "h2", "filenotes.json");
  const fn = readJson(fnp, { pages: {} });
  let pages = 0;
  for (const f of fs.readdirSync(fnd).filter((x) => /^p\d+\.json$/.test(x)).sort()) {
    for (const [k, v] of Object.entries(readJson(path.join(fnd, f)).pages || {})) { fn.pages[k] = v; pages++; }
  }
  writeJson(fnp, fn);
  log(`FILE NOTE pages: ${pages} merged from h2/filenotes.d into h2/filenotes.json`);
}
const noArt = plan.shots.filter((s) => s.layout === "rule" && !plan.diagram_art?.[`rule_${s.id}`]).map((s) => s.id);
if (noArt.length) problems.push(`SURVIVAL RULE card(s) without an illustration: ${noArt.join(", ")} → add diagram_art.rule_<shot id> to the part file`);
const missing = plan.shots.filter((s) => (!s.layout || s.layout === "full") && !s.stage).map((s) => s.id);
log(`merged ${n} shots from ${files.length} part file(s); ${missing.length} full shots still without a stage`);
for (const p of problems) log(`  ! ${p}`);
// ---------------------------------------------------------------- parallel QA gate suite (2026-11-30 P0)
// Runs all 22 read-only H2 QA gates concurrently (capped at 4 workers; auto-throttled to 2 when free RAM < 4 GB or a GPU
// render holds ~/.cache/sbp/gpu.lock). Mutating passes (fuse-takes, carry, shots.json write, filenotes) ran sequentially
// above; foley runs sequentially afterwards in run.mjs. Feature-specific gates whose features are absent are skipped
// (writing a clean empty JSON report so h2-gate.mjs never reads stale files from an older merge).
const gateCrashes = [];
let gatesRanCount = 0, gatesSkippedCount = 0;
if (!noGates) {
  const HERE = path.dirname(fileURLToPath(import.meta.url));
  const H2D = path.join(dir, "h2");
  const castObj = readJson(path.join(H2D, "cast.json"), { characters: {} });
  const pmeta = loadPlatesMeta(dir);
  const stageShots = (plan.shots || []).filter((s) => s && s.stage && (!s.layout || s.layout === "full"));
  const stageBlob = stageShots.map((s) => JSON.stringify(s.stage)).join("\n");
  const metaVals = Object.values(pmeta || {});
  const feat = {
    fight: /"(strike|combo|gunfire|flame_jet|burn|kill|swarm|fend|pin|trip|takedown|clinch|slam|bite|shoot|arrow|grenade|molotov|explosion|he_burst|drone_swarm)"/.test(stageBlob),
    injury: castHasInjury(castObj) || /"(hurt|treat|injury)"/.test(stageBlob),
    cross: metaVals.some((m) => m && m.obstacles && (Array.isArray(m.obstacles) ? m.obstacles.length : Object.keys(m.obstacles).length)) || /"(cross|climb|press|obstacles)"/.test(stageBlob),
    push: metaVals.some((m) => m && m.pushables && (Array.isArray(m.pushables) ? m.pushables.length : Object.keys(m.pushables).length)) || /"(pushable|shove_obj|topple|furniture|barrier|fence|shelf|barricade)"/.test(stageBlob),
    stealth: /"(aware|hide_box|tall_grass|sneak_to|misstep|distract|near_miss|play_dead|st_creep|st_lowrun)"/.test(stageBlob),
    weather: /"(weather|weather_carry|whirlwind|precip|downpour|blown)"/.test(stageBlob),
    dark: /"(dark|light_beam)"/.test(stageBlob),
    boat: /"type":"boat"|"mooring"|"buoy_throw"/.test(stageBlob),
    board: /"(ride|board|alight|get_in|get_out|boarding|alighting|pile)"/.test(stageBlob),
    saddle: /"kind":"(motorbike|police_bike|dirt_bike|scooter|bicycle)"|animal:horse|"ride_strike"/.test(stageBlob), // saddle combat (motion 52): a two-wheeler in the episode
    text: /"type":"(phone_ui|screen|paper|tablet_ui|writing|sign|label|placard|briefing|tactical_card|word|wall_notes|notebook_page|logbook_open|log_screen|licence_card|loupe)"/.test(stageBlob),
    lock: metaVals.some((m) => Object.values((m && m.doors) || {}).some((d) => d && d.lock)) || /"(lock|unlock|pick_lock|cut_lock|try_door|bar_door|slide_bolt|fumble)"/.test(stageBlob),
    bound: /"(bound|cuff|zip_tie|tie_hands|chain_to|chain_line|lead_prisoner|rs_bind|slip_out|step_through)"/.test(stageBlob),
    fire: /"type":"(campfire|stove|candle|lantern|pot|kettle|pan|can|roast_stick|camp_stove)"|"on_fire"|"gather_wood"|"light_held"/.test(stageBlob),
    showHide: /"(show|hide)"/.test(stageBlob),
    lie: /lie_/.test(stageBlob),
    tired: /"(tired|breath|pant|hands_on_knees|lean_wall|sit_wall|slide_down|kneel_spent|clutch_|retch|lie_gasp|sit_slump|sit_elbows_knees|all_fours|hips_bent|bent_hold)"/.test(stageBlob),
  };

  const runAsync = (script, args) =>
    new Promise((resolve) => {
      const t0 = Date.now();
      const child = spawn(process.execPath, [path.join(HERE, script), ...args], { stdio: ["ignore", "pipe", "pipe"] });
      let stdout = "", stderr = "";
      child.stdout.on("data", (d) => { stdout += d; });
      child.stderr.on("data", (d) => { stderr += d; });
      child.on("close", (status, signal) => resolve({ status: status ?? 1, signal: signal || null, stdout, stderr, ms: Date.now() - t0 }));
      child.on("error", (err) => resolve({ status: 1, signal: null, stdout, stderr: err.message, ms: Date.now() - t0 }));
    });

  const stdPrint = (label, sumRe, rowRe, okRe, hint, jsonName, skipMsg) => (res) => {
    if (res.skipped) { log(`  ${label}: ${skipMsg} (skipped)`); return; }
    const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
    const sum = lines.find((l) => sumRe.test(l)) || `${label}: failed (${(res.stderr || "").trim().split(/\r?\n/).pop() || res.status})`;
    const rows = rowRe ? lines.filter((l) => rowRe.test(l)) : lines.filter((l) => !sumRe.test(l));
    for (const l of rows.slice(0, 25)) log(`  ! ${label}: ${l}`);
    if (rows.length > 25) log(`  ! ${label}: … ${rows.length - 25} more in h2/${jsonName}`);
    if (rows.length || !okRe.test(sum)) log(`  ! ${sum}${hint ? ` → ${hint}` : ""}`);
    else log(`  ${sum}`);
  };

  const j = (name) => path.join(H2D, name);
  const GATES = [
    {
      name: "framing", script: "framing.mjs", json: j("framing_check.json"), empty: { shots: 0, closeShare: 0, composition: [], openers: [], closeRuns: [] },
      on: stageShots.length > 0, args: [dir, "--report", "--json", j("framing_check.json")],
      print: (res) => {
        if (res.skipped) return;
        const out = (res.stdout || "").trim().split(/\r?\n/).filter((l) => l && !/measured in/.test(l));
        for (const l of out) log(`  framing: ${l.length > 400 ? l.slice(0, 400) + " …" : l}`);
        try {
          const d = readJson(j("framing_check.json"), {});
          if (d.closeShare > 0.12 || (d.composition || []).length) log("  ! framing: close shots over 12 % of the time or composition breaks → node pipeline/h2/framing.mjs <ep dir> --fix (H2_SHOT_GUIDE §3 rule 9)");
        } catch {}
      },
    },
    {
      name: "threat-check", script: "threat-check.mjs", json: j("threat_check.json"), empty: [],
      on: stageShots.length > 0, args: [dir, "--report", "--json", j("threat_check.json")],
      print: (res) => {
        if (res.skipped) return;
        const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
        const bad = lines.filter((l) => /^sh_|^  (NEAR|HERD|FROZEN|SLOW|OPEN)/.test(l));
        if (bad.length) {
          for (const l of bad.slice(0, 30)) log(`  ! threat: ${l.trim()}`);
          if (bad.length > 30) log(`  ! threat: … more in h2/threat_check.json`);
          log(`  ! threat: ${lines[lines.length - 1]} → restage (H2_SHOT_GUIDE §3 rule 11, guide/threat-staging.md) or stage.nearOk`);
        } else log(`  threat: ${lines[lines.length - 1] || "?"}`);
      },
    },
    {
      name: "fight-read", script: "fight-read.mjs", json: j("fight_read.json"), empty: [],
      on: feat.fight, args: [dir, "--report", "--json", j("fight_read.json")],
      print: stdPrint("fight-read", /^fight-read:/, /^(FLIP|SKATE|RUSH|OVERLAP|FIRE|JITTER|SLOW)\s/, /clean/, "fix the part files (pipeline/h2/FIGHT_READ_BRIEF.md; node pipeline/h2/fight-read.mjs <ep dir> --check --part N)", "fight_read.json", "no fight shots"),
    },
    {
      name: "action-detail", script: "action-detail.mjs", json: j("action_detail.json"), empty: { counts: {}, problems: [], shots: [] },
      on: feat.fight, args: [dir, "--report", "--json", j("action_detail.json")],
      print: (res) => {
        if (res.skipped) { log("  action-detail: no fight shots (skipped)"); return; }
        const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
        const sum = lines.find((l) => /action detail clean|action-detail problem/.test(l)) || `action-detail: failed (${(res.stderr || "").trim().split(/\r?\n/).pop() || res.status})`;
        const rows = lines.filter((l) => /^sh_|^scene /.test(l));
        for (const l of rows.slice(0, 25)) log(`  ! action-detail: ${l}`);
        if (rows.length > 25) log(`  ! action-detail: … ${rows.length - 25} more in h2/action_detail.json`);
        log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → fix fight detail (guide/action-detail.md; node pipeline/h2/action-detail.mjs <ep dir> --part N)` : `  ${sum}`);
      },
    },
    {
      name: "fight-tempo", script: "fight-tempo.mjs", json: j("fight_tempo.json"), empty: [],
      on: feat.fight, args: [dir, "--report", "--json", j("fight_tempo.json")],
      print: (res) => {
        if (res.skipped) { log("  fight-tempo: no fight shots (skipped)"); return; }
        const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
        const sum = lines.find((l) => /fight shots with issues/.test(l)) || `fight-tempo: failed (${(res.stderr || "").trim().split(/\r?\n/).pop() || res.status})`;
        const rows = lines.filter((l) => /^sh_/.test(l));
        for (const l of rows.slice(0, 20)) log(`  ! fight-tempo: ${l}`);
        if (rows.length > 20) log(`  ! fight-tempo: … ${rows.length - 20} more in h2/fight_tempo.json`);
        log(/^0 fight shots with issues/.test(sum) ? `  fight-tempo: clean` : `  ! fight-tempo: ${sum}`);
      },
    },
    {
      name: "fight-level", script: "fight-level.mjs", json: j("fight_level.json"), empty: [],
      on: feat.fight, args: [dir, "--report", "--json", j("fight_level.json")],
      print: (res) => {
        if (res.skipped) { log("  fight-level: no fight shots (skipped)"); return; }
        const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
        const sum = lines.find((l) => /^fight-level/.test(l)) || `fight-level: failed (${(res.stderr || "").trim().split(/\r?\n/).pop() || res.status})`;
        const rows = lines.filter((l) => /^sh_/.test(l));
        for (const l of rows.slice(0, 20)) log(`  ! fight-level: ${l}`);
        if (rows.length > 20) log(`  ! fight-level: … ${rows.length - 20} more in h2/fight_level.json`);
        log(rows.length ? `  ! ${sum} → guide/fight-levels.md` : `  ${sum}`);
      },
    },
    {
      name: "fight-variety", script: "fight-variety.mjs", json: j("fight_variety.json"), empty: { attackers: {}, falls: null, fails: [] },
      on: feat.fight, args: [dir, "--report", "--json", j("fight_variety.json")],
      print: (res) => {
        if (res.skipped) { log("  fight-variety: no fight shots (skipped)"); return; }
        const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
        const fails = lines.filter((l) => /^\s*!\s/.test(l));
        for (const l of fails) log(`  ! fight-variety: ${l.replace(/^\s*!\s*/, "")}`);
        const sum = lines.find((l) => /^fight variety/.test(l)) || "fight-variety";
        log(fails.length ? `  ! ${sum} (${fails.length} fail(s) in h2/fight_variety.json)` : `  ${sum} · clean`);
      },
    },
    {
      name: "tired-check", script: "tired-check.mjs", json: j("tired_check.json"), empty: { beats: [], issues: [] },
      on: feat.tired, args: [dir, "--report", "--json", j("tired_check.json")],
      print: stdPrint("tired-check", /^tired-check:/, /^(REPEAT|TOP|CLAUSE|FOG|MOUNT)\s/, /clean/, "guide/everyday-acting.md (node pipeline/h2/tired-check.mjs <ep dir> --part N)", "tired_check.json", "no tired beats"),
    },
    {
      name: "pose-pops", script: "pose-pops.mjs", json: j("pose_pops.json"), empty: [],
      on: feat.lie, args: [dir, "--report", "--json", j("pose_pops.json")],
      print: stdPrint("pose-pops", /^pose-pops:/, /^(POSEPOP|ERR)\s/, /clean/, "lying figure pops upright mid-shot (node pipeline/h2/pose-pops.mjs <ep dir> --part N)", "pose_pops.json", "no lying shots"),
    },
    {
      name: "injury-check", script: "injury-check.mjs", json: j("injury_check.json"), empty: [],
      on: feat.injury, args: [dir, "--report", "--json", j("injury_check.json")],
      print: stdPrint("injury-check", /^injury-check:/, null, /clean|no injuries/, "fix the part files (guide/injuries.md; node pipeline/h2/injury-check.mjs <ep dir> --part N)", "injury_check.json", "no injuries"),
    },
    {
      name: "cross-check", script: "cross-check.mjs", json: j("cross_check.json"), empty: [],
      on: feat.cross, args: [dir, "--report", "--json", j("cross_check.json")],
      print: stdPrint("cross-check", /^cross-check:/, null, /clean/, "fix the part files (guide/climbing.md; node pipeline/h2/cross-check.mjs <ep dir> --part N)", "cross_check.json", "no obstacles / climbs"),
    },
    {
      name: "push-check", script: "push-check.mjs", json: j("push_check.json"), empty: [],
      on: feat.push, args: [dir, "--report", "--json", j("push_check.json")],
      print: stdPrint("push-check", /^push-check:/, null, /clean|nothing to push/, "fix the part files (guide/crowd-push.md; node pipeline/h2/push-check.mjs <ep dir> --part N)", "push_check.json", "nothing to push"),
    },
    {
      name: "stealth-check", script: "stealth-check.mjs", json: j("stealth_check.json"), empty: [],
      on: feat.stealth, args: [dir, "--report", "--json", j("stealth_check.json")],
      print: stdPrint("stealth-check", /^stealth-check:/, null, /clean|no stealth/, "fix the part files (guide/stealth.md; node pipeline/h2/stealth-check.mjs <ep dir> --part N)", "stealth_check.json", "no stealth"),
    },
    {
      name: "weather-check", script: "weather-check.mjs", json: j("weather_check.json"), empty: { summary: "no weather", issues: [], notes: [] },
      on: feat.weather, args: [dir, "--report", "--json", j("weather_check.json")],
      print: (res) => {
        if (res.skipped) { log("  weather-check: no weather (skipped)"); return; }
        const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
        const sum = lines.find((l) => /^weather-check:/.test(l)) || `weather-check: failed (${(res.stderr || "").trim().split(/\r?\n/).pop() || res.status})`;
        const rows = lines.filter((l) => !/^weather-check:/.test(l)), bad = rows.filter((l) => !/^SWAY\b/.test(l));
        for (const l of rows.slice(0, 25)) log(`  ${/^SWAY\b/.test(l) ? "·" : "!"} weather-check: ${l}`);
        if (rows.length > 25) log("  ! weather-check: … more in h2/weather_check.json");
        if (bad.length || !/clean|no weather/.test(sum)) log(`  ! ${sum} → fix the part files (guide/weather.md; node pipeline/h2/weather-check.mjs <ep dir> --part N)`);
        else log(`  ${sum}`);
      },
    },
    {
      name: "dark-check", script: "dark-check.mjs", json: j("dark_check.json"), empty: [],
      on: feat.dark, args: [dir, "--report", "--json", j("dark_check.json")],
      print: stdPrint("dark-check", /^dark-check:/, null, /clean|no dark/, "fix the part files (guide/darkness.md; node pipeline/h2/dark-check.mjs <ep dir> --part N)", "dark_check.json", "no dark shots"),
    },
    {
      name: "boat-check", script: "boat-check.mjs", json: j("boat_check.json"), empty: [],
      on: feat.boat, args: [dir, "--json", j("boat_check.json")],
      print: stdPrint("boat-check", /^boat-check:/, null, /clean|no boats/, "fix the part files (guide/boats.md; node pipeline/h2/boat-check.mjs <ep dir> --part N)", "boat_check.json", "no boats"),
    },
    {
      name: "board-check", script: "board-check.mjs", json: j("board_check.json"), empty: [],
      on: feat.board, args: [dir, "--report", "--json", j("board_check.json")],
      print: stdPrint("board-check", /^board-check:/, null, /clean|no riders/, "fix the part files (guide/boarding.md; node pipeline/h2/board-check.mjs <ep dir> --part N)", "board_check.json", "no riders"),
    },
    {
      name: "saddle-check", script: "saddle-check.mjs", json: j("saddle_check.json"), empty: [],
      on: feat.saddle, args: [dir, "--report", "--json", j("saddle_check.json")],
      print: stdPrint("saddle-check", /^saddle-check:/, /^(REACH|BORE|MISS|M52|WARN)\s/, /clean|no riders/, "fix the part files (guide/saddle-combat.md; node pipeline/h2/saddle-check.mjs <ep dir> --part N --all)", "saddle_check.json", "no two-wheelers"),
    },
    {
      name: "text-fit", script: "text-fit.mjs", json: j("text_fit.json"), empty: [],
      on: feat.text, args: [dir, "--report", "--json", j("text_fit.json")],
      print: stdPrint("text-fit", /^text-fit:/, /^(CROP|LATE|SQUEEZE|SMALL|PUSH)\s/, /clean/, "move / resize the note, phone, screen or loupe; SMALL / PUSH = proposals: a `loupe` line to paste (node pipeline/h2/text-fit.mjs <ep dir> --part N)", "text_fit.json", "no readable text objects"),
    },
    {
      name: "lock-check", script: "lock-check.mjs", json: j("lock_check.json"), empty: { issues: [] },
      on: feat.lock, args: [dir, "--report", "--json", j("lock_check.json")],
      print: stdPrint("lock-check", /^lock-check:/, /^(OPEN|STATE|KIND|THRU|GAP|STEP)\s/, /clean/, "fix the part files (guide/locks.md; node pipeline/h2/lock-check.mjs <ep dir> --part N)", "lock_check.json", "no locks"),
    },
    {
      name: "bound-check", script: "bound-check.mjs", json: j("bound_check.json"), empty: [],
      on: feat.bound, args: [dir, "--report", "--json", j("bound_check.json")],
      print: (res) => {
        if (res.skipped) return;
        const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
        const sum = lines.find((l) => /^bound-check:/.test(l)) || `bound-check: failed (${(res.stderr || "").trim().split(/\r?\n/).pop() || res.status})`;
        const rows = lines.filter((l) => /^(PROP|CHAIN|FREE|SWITCH|BLOW|SPEED|ERROR)\s/.test(l));
        for (const l of rows.slice(0, 25)) log(`  ! bound-check: ${l}`);
        if (rows.length || !/clean \(0 shot/.test(sum)) log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → fix the part files (guide/restraints.md; node pipeline/h2/bound-check.mjs <ep dir> --check --part N)` : `  ${sum}`);
      },
    },
    {
      name: "fire-check", script: "fire-check.mjs", json: j("fire_check.json"), empty: { summary: "no small fires", issues: [] },
      on: feat.fire, args: [dir, "--report", "--json", j("fire_check.json")],
      print: stdPrint("fire-check", /^fire-check:/, /^[A-Z_]{4,}\s/, /clean/, "fix the part files (guide/small-fires.md; node pipeline/h2/fire-check.mjs <ep dir> --part N)", "fire_check.json", "no small fires"),
    },
    {
      name: "pop-check", script: "pop-check.mjs", json: j("pop_check.json"), empty: [],
      on: feat.showHide, args: [dir, "--report", "--json", j("pop_check.json")],
      print: stdPrint("pop", /^pop-check:/, /^(POPIN|VANISH)\s/, /clean/, "bring them in / out (walk, a door, get_out / get_in, emerge, fade — pipeline/h2/pop-check.mjs header)", "pop_check.json", "no mid-shot show/hide"),
    },
  ];

  // Schedule heavy whole-episode probes first (fight-read, threat-check, action-detail, framing, pose-pops, pop-check)
  // while keeping console output in the stable GATES order.
  const HEAVY_ORDER = ["fight-read", "threat-check", "action-detail", "framing", "pose-pops", "pop-check"];
  const rank = (name) => { const i = HEAVY_ORDER.indexOf(name); return i >= 0 ? i : 99; };

  // Hard cap at 4 workers (each read-only worker loads the 8.5 MB H2 engine + mounts shots);
  // auto-throttle to 2 when free RAM < 4 GB or an active GPU render/TTS holds ~/.cache/sbp/gpu.lock.
  const freeGb = os.freemem() / 1024 ** 3;
  let gpuBusy = false;
  try {
    const lockPath = process.env.SBP_GPU_LOCK_FILE || path.join(os.homedir(), ".cache", "sbp", "gpu.lock");
    if (fs.existsSync(lockPath)) {
      const lk = JSON.parse(fs.readFileSync(lockPath, "utf8"));
      if (lk && Number.isInteger(lk.pid)) { try { process.kill(lk.pid, 0); gpuBusy = true; } catch {} }
    }
  } catch {}
  let maxConc = 4;
  let throttleWhy = "";
  if (freeGb < 2) { maxConc = 1; throttleWhy = `low RAM ${freeGb.toFixed(1)} GB free`; }
  else if (freeGb < 4 || gpuBusy) { maxConc = 2; throttleWhy = gpuBusy ? "GPU render active" : `low RAM ${freeGb.toFixed(1)} GB free`; }
  const reqConc = optWorkers || Number(process.env.SBP_QA_WORKERS) || maxConc;
  const CONC = Math.max(1, Math.min(4, maxConc, reqConc));

  const tGates = Date.now();
  const active = GATES.filter((g) => g.on).sort((a, b) => rank(a.name) - rank(b.name));
  // Clear old report JSON BEFORE running active gates so a crash can never leave behind a stale clean report
  for (const g of active) if (g.json && fs.existsSync(g.json)) fs.rmSync(g.json, { force: true });
  for (const g of GATES) if (!g.on && g.json) writeJson(g.json, g.empty);
  const resList = await pool(active, CONC, (g) => runAsync(g.script, g.args));
  const resByName = new Map(active.map((g, i) => [g.name, resList[i]]));
  for (const g of active) {
    const res = resByName.get(g.name);
    let jsonOk = !g.json;
    if (g.json && fs.existsSync(g.json)) {
      try { JSON.parse(fs.readFileSync(g.json, "utf8")); jsonOk = true; } catch { jsonOk = false; }
    }
    if (!res || res.status !== 0 || res.signal || !jsonOk) {
      if (g.json && fs.existsSync(g.json)) fs.rmSync(g.json, { force: true });
      const tail = ((res?.stderr || res?.stdout || "").trim().split(/\r?\n/).slice(-2).join(" | ") || "unknown error").slice(0, 180);
      gateCrashes.push({
        gate: g.name,
        code: "CRASH",
        msg: `exit ${res?.status ?? "?"}${res?.signal ? ` (${res.signal})` : ""}${!jsonOk ? ", missing/invalid JSON" : ""}: ${tail}`,
      });
    }
  }
  for (const g of GATES) g.print(resByName.get(g.name) || { skipped: true, status: 0, stdout: "", stderr: "", ms: 0 });
  for (const c of gateCrashes) log(`  ! CRASH ${c.gate}: ${c.msg} (blocking in h2-gate)`);
  gatesRanCount = active.length;
  gatesSkippedCount = GATES.length - active.length;
  log(`  gates: ${active.length} ran, ${GATES.length - active.length} skipped${gateCrashes.length ? `, ${gateCrashes.length} CRASHED` : ""} in ${((Date.now() - tGates) / 1000).toFixed(1)} s (${CONC} worker${CONC === 1 ? "" : "s"}${throttleWhy ? `, throttled: ${throttleWhy}` : ""}, ${freeGb.toFixed(1)} GB RAM free at start)`);
}

// plate margins (2026-11-23 debt pass, backlog: a reused plates_meta.ext stretched plates, H2-E018 v05): ext-check.mjs
{
  const { checkExt } = await import("./ext-check.mjs");
  const extJson = path.join(dir, "h2", "ext_check.json");
  try {
    const rows = checkExt(dir), bad = rows.filter((r) => r.bad), wn = rows.filter((r) => r.warn);
    writeJson(extJson, { checked: rows.length, bad, warn: wn });
    for (const r of [...bad, ...wn]) log(`  ${r.bad ? "!" : "?"} plate margin ${r.id}: ${r.msg}`);
    log(`  plate margins: ${rows.length} plate(s) with ext · ${bad.length} wrong · ${wn.length} to look at`);
  } catch (e) {
    if (fs.existsSync(extJson)) fs.rmSync(extJson, { force: true });
    gateCrashes.push({ gate: "ext-check", code: "CRASH", msg: `ext-check threw: ${e.message}` });
    log(`  ! plate margins: ext-check failed (${e.message})`);
  }
}

// Persist crash records + freshness metadata so h2-gate.mjs blocks on --no-gates, stale reports, or crashed gates
{
  const { planHash } = computeShotHashes(dir);
  if (!noGates || gateCrashes.length) writeJson(path.join(dir, "h2", "gate_crashes.json"), gateCrashes);
  writeJson(path.join(dir, "h2", "gates_meta.json"), {
    skipped: noGates,
    plan_hash: planHash,
    ran: gatesRanCount,
    skipped_gates: gatesSkippedCount,
    crashed: gateCrashes.map((c) => c.gate),
    at: new Date().toISOString(),
  });
}
