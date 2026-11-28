// H2 — merge part files (h2/parts/pNN.json) into shots.json.
//   node pipeline/h2/merge.mjs <episode dir> [pNN.json …]   (default: every h2/parts/p*.json)
// A part file: { part, shots: [{ id, stage, sfx?, fx?, focus? }], scenes?: { "<n>": { location, ambience, ambience_vol } },
//                music_cues?: [{ from, to, mood, vol? }], diagram_art?: { "rule_<shot id>": "what to draw" },
//                facts?: { "<line id>": "fact" } (pre-v5 only: v5 has no FILE NOTE, owner 2026-10-17) }
// Only these fields are written; ids must already exist in shots.json (the cut). Music cues of a part replace
// earlier cues that start inside that part.
import fs from "node:fs";
import { castHasInjury, dayOfBar } from "./injury-lib.mjs"; // injury pass (motion 47)
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, writeJson, log } from "../lib/common.mjs";
import { resolveFeeds } from "./feeds.mjs"; // H2-E032 engine pass 2: camera feeds showing other shots
import { srcSig } from "./cold-sig.mjs"; // cold open (owner 2026-11-18): stale re-staged shots
import { slowPlan, stageToShot } from "./slowmo.mjs"; // motion 28: slow motion re-times the shot's SFX
import { applyCarry } from "./carry.mjs"; // owner 2026-11-23: one place = one take (cast.json `carry: 1`)
import { expandTakes } from "./takes.mjs"; // owner 2026-11-27: master take (one continuous H2Stage spanning multiple consecutive shots)
import { applyFuseTakes } from "./fuse-takes.mjs"; // owner 2026-11-27: automatic Master Take compiler (cast.json `fuse_takes: 1`)

const dir = path.resolve(process.argv[2]);
const pdir = path.join(dir, "h2", "parts");
const files = process.argv.slice(3).length ? process.argv.slice(3) : fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f)).sort();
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
    if (Array.isArray(t.sfx)) t.sfx = t.sfx.map((c) => (typeof c === "string" ? c : { ...c, at: pc(c.at), dur: pc(c.dur) }));
    // motion 28 slow motion (stage.slowmo): SFX `at` are written on the STAGE clock like the steps → re-timed to the shot clock
    // (`clock: "shot"` on a cue keeps it as written); each window gets a whoosh in + a release out (`sfx: false` on the window = none)
    if (t.stage && t.stage.slowmo && !t.stage.time) {
      const sm = t.stage.slowmo, { W } = slowPlan(sm);
      if (Array.isArray(t.sfx)) t.sfx = t.sfx.map((c) => (typeof c === "string" || c.clock === "shot" || typeof c.at !== "number" ? c : { ...c, at: +stageToShot(sm, c.at).toFixed(3) }));
      for (const w of W) if (w.sfx) (t.sfx ||= []).push(
        { name: "slowmo-whoosh-in", at: +Math.max(0, w.t0 - 0.2).toFixed(3), vol: 0.5, desc: "cinematic slow motion transition: a deep soft whoosh that sinks in pitch and muffles, airy low boom tail, no music", _m28: true },
        { name: "slowmo-release", at: +Math.max(0, w.t2 - 0.12).toFixed(3), vol: 0.42, desc: "cinematic slow motion ending: a short reversed air swell rushing back up to normal speed, clean, no music", _m28: true });
    }
    // motion layer (lib/motion.mjs) items take the same "40%" times
    for (const k of ["motion", "marks"]) if (Array.isArray(t[k])) t[k] = t[k].map((c) => ({ ...c, at: pc(c.at), dur: pc(c.dur) }));
    // motion 29 suspense: a `notice` step (the moment someone sees the threat) gets a sting (`sting: false` on the step = none)
    if (t.stage && Array.isArray(t.stage.actors)) for (const A of t.stage.actors) for (const q of A.do || []) {
      if (q.notice === undefined || !q.notice || (typeof q.notice === "object" && q.notice.sting === false) || typeof q.t !== "number") continue;
      const at = t.stage.slowmo && !t.stage.time ? stageToShot(t.stage.slowmo, q.t) : q.t;
      (t.sfx ||= []).push({ name: "suspense-sting", at: +Math.max(0, at - 0.05).toFixed(3), vol: 0.5, desc: "horror film suspense sting: a sudden low string stab with a sharp metallic scrape on top, dying away in two seconds, no music bed", _m29: true });
    }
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
    const cues = P.music_cues.map((c) => ({ ...c, from: toLine(c.from, false), to: toLine(c.to || c.from, true) }));
    plan.music_cues = (plan.music_cues || []).map((c) => ({ ...c, from: toLine(c.from, false), to: toLine(c.to || c.from, true) }))
      .filter((c) => partOf[c.from] !== undefined && partOf[c.from] !== part).concat(cues); // H2-E030 v06: a cue on a line the re-lock removed/renamed is dropped (it stuck forever before)
  }
}
// combat levels (motion 10, guide/fight-levels.md): a character whose level changes over the story (cast.json → characters.<id>.combat.arc
// [{ day, level }]) fights at that day's level — written into the shot as stage.combat.<actor key> (a level the part file sets wins)
{ const cast = readJson(path.join(dir, "h2", "cast.json"), { characters: {} }), arcs = Object.entries(cast.characters || {}).filter(([, c]) => c.combat && c.combat.arc && c.combat.arc.length);
  let na = 0;
  if (arcs.length && (cast.motion || 1) >= 10) for (const t of plan.shots) {
    if (!t.stage || !t.stage.actors) continue;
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
    for (const t of plan.shots) { if (!t.stage || !t.stage.actors || t.stage.day != null || ((t.stage.motion || cast.motion || 1) < 47)) continue;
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
// shot sizes + composition (owner 2026-11-01: too many close shots; H2_SHOT_GUIDE "Shot sizes"): the summary of framing.mjs
{
  const fr = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "framing.mjs"), dir], { encoding: "utf8" });
  const out = (fr.stdout || "").trim().split("\n").filter((l) => !/measured in/.test(l));
  for (const l of out) log(`  framing: ${l.length > 400 ? l.slice(0, 400) + " …" : l}`);
  if (fr.status) log("  ! framing: close shots over 12 % of the time or composition breaks → node pipeline/h2/framing.mjs <ep dir> --fix (H2_SHOT_GUIDE §3 rule 9)");
}
// the hero beside the dead (owner 2026-11-16, H2-E035: strolls among the herd, slow dead on "pour"): threat-check.mjs, every shot listed
{
  const tc = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "threat-check.mjs"), dir], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (tc.stdout || "").trim().split("\n").filter(Boolean);
  if (tc.status) { for (const l of lines.filter((l) => /^sh_|^  (NEAR|HERD|FROZEN|SLOW)/.test(l))) log(`  ! threat: ${l.trim()}`); log(`  ! threat: ${lines[lines.length - 1]} → restage (H2_SHOT_GUIDE §3 rule 11, guide/threat-staging.md) or stage.nearOk where the script wants the closeness`); }
  else log(`  threat: ${lines[lines.length - 1] || "?"}`);
}
// fights must read (owner 2026-11-23, H2-E018 "the fights look chaotic, figures move erratically"): fight-read.mjs on every fight shot —
// FLIP / SKATE / RUSH / OVERLAP / FIRE / JITTER, the list in h2/fight_read.json; fix brief pipeline/h2/FIGHT_READ_BRIEF.md
{
  const fj = path.join(dir, "h2", "fight_read.json");
  const fx = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "fight-read.mjs"), dir, "--report", "--json", fj], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (fx.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^fight-read:/.test(l)) || `fight-read: failed (${(fx.stderr || "").trim().split("\n").pop() || fx.status})`;
  const rows = lines.filter((l) => /^(FLIP|SKATE|RUSH|OVERLAP|FIRE|JITTER|SLOW)\s/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! fight-read: ${l}`);
  if (rows.length > 25) log(`  ! fight-read: … ${rows.length - 25} more in h2/fight_read.json`);
  log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → fix the part files (pipeline/h2/FIGHT_READ_BRIEF.md; node pipeline/h2/fight-read.mjs <ep dir> --check --part N)` : `  ${sum}`);
}
// injuries carry on (injury pass, motion 47, guide/injuries.md): injury-check.mjs — SIDE / RUN / TWOHAND / KICK / POP / ITEM / HAND
{
  const ij = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "injury-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "injury_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (ij.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^injury-check:/.test(l)) || `injury-check: failed (${(ij.stderr || "").trim().split("\n").pop() || ij.status})`;
  const rows = lines.filter((l) => !/^injury-check:/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! injury-check: ${l}`);
  if (rows.length > 25) log(`  ! injury-check: … ${rows.length - 25} more in h2/injury_check.json`);
  if (rows.length || !/clean|no injuries/.test(sum)) log(`  ! ${sum} → fix the part files (guide/injuries.md; node pipeline/h2/injury-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// climbing / crossing (climb pass 2026-11-24, guide/climbing.md): cross-check.mjs — THROUGH / HANDS / INJURY / HIGH / LONGGUN / DEAD / NOOB
{
  const cx = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "cross-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "cross_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (cx.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^cross-check:/.test(l)) || `cross-check: failed (${(cx.stderr || "").trim().split("\n").pop() || cx.status})`;
  const rows = lines.filter((l) => !/^cross-check:/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! cross-check: ${l}`);
  if (rows.length > 25) log(`  ! cross-check: … ${rows.length - 25} more in h2/cross_check.json`);
  if (rows.length || !/clean/.test(sum)) log(`  ! ${sum} → fix the part files (guide/climbing.md; node pipeline/h2/cross-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// things knocked over carry on (crowd-push pass, motion 48, guide/crowd-push.md): push-check.mjs — CROSS / STAND / HEAVY / WARN
{
  const pc = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "push-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "push_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (pc.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^push-check:/.test(l)) || `push-check: failed (${(pc.stderr || "").trim().split("\n").pop() || pc.status})`;
  const rows = lines.filter((l) => !/^push-check:/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! push-check: ${l}`);
  if (rows.length > 25) log(`  ! push-check: … ${rows.length - 25} more in h2/push_check.json`);
  if (rows.length || !/clean|nothing to push/.test(sum)) log(`  ! ${sum} → fix the part files (guide/crowd-push.md; node pipeline/h2/push-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// hiding from the dead (stealth pass 2026-11-24, guide/stealth.md): stealth-check.mjs — SEEN / SPOTTED / UNHEARD / NOSPOT / BODIES / WARN
{
  const sc = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "stealth-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "stealth_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (sc.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^stealth-check:/.test(l)) || `stealth-check: failed (${(sc.stderr || "").trim().split("\n").pop() || sc.status})`;
  const rows = lines.filter((l) => !/^stealth-check:/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! stealth-check: ${l}`);
  if (rows.length > 25) log(`  ! stealth-check: … ${rows.length - 25} more in h2/stealth_check.json`);
  if (rows.length || !/clean|no stealth/.test(sum)) log(`  ! ${sum} → fix the part files (guide/stealth.md; node pipeline/h2/stealth-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// the weather of each scene (weather pass 2026-11-24, guide/weather.md): weather-check.mjs — JUMP / INDOOR / THUNDER / STILL / PLATE / WARN (+ SWAY notes)
{
  const wc = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "weather-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "weather_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (wc.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^weather-check:/.test(l)) || `weather-check: failed (${(wc.stderr || "").trim().split("\n").pop() || wc.status})`;
  const rows = lines.filter((l) => !/^weather-check:/.test(l)), bad = rows.filter((l) => !/^SWAY\b/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ${/^SWAY\b/.test(l) ? "·" : "!"} weather-check: ${l}`);
  if (rows.length > 25) log(`  ! weather-check: … ${rows.length - 25} more in h2/weather_check.json`);
  if (bad.length || !/clean|no weather/.test(sum)) log(`  ! ${sum} → fix the part files (guide/weather.md; node pipeline/h2/weather-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// darkness + light beams (darkness pass 2026-11-28, guide/darkness.md): dark-check.mjs — NOLIGHT / UNSEEN / HERO / PLATE / WARN
{
  const dc = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "dark-check.mjs"), dir, "--json", path.join(dir, "h2", "dark_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (dc.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^dark-check:/.test(l)) || `dark-check: failed (${(dc.stderr || "").trim().split("\n").pop() || dc.status})`;
  const rows = lines.filter((l) => !/^dark-check:/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! dark-check: ${l}`);
  if (rows.length > 25) log(`  ! dark-check: … ${rows.length - 25} more in h2/dark_check.json`);
  if (rows.length || !/clean|no dark/.test(sum)) log(`  ! ${sum} → fix the part files (guide/darkness.md; node pipeline/h2/dark-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// boats (boats 3-D pass, motion 49, guide/boats.md "Boats 3-D (motion 49)"): boat-check.mjs — OFFBOARD / LAND / WAKE / MOOR
{
  const bc = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "boat-check.mjs"), dir, "--json", path.join(dir, "h2", "boat_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (bc.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^boat-check:/.test(l)) || `boat-check: failed (${(bc.stderr || "").trim().split("\n").pop() || bc.status})`;
  const rows = lines.filter((l) => !/^boat-check:/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! boat-check: ${l}`);
  if (rows.length > 25) log(`  ! boat-check: … ${rows.length - 25} more in h2/boat_check.json`);
  if (rows.length || !/clean|no boats/.test(sum)) log(`  ! ${sum} → fix the part files (guide/boats.md; node pipeline/h2/boat-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// boarding (boarding pass 2026-11-24, guide/boarding.md): board-check.mjs — SEATPOP / LEFT / TWIN / SEAT / NODOOR / MOVING / HALF / NOTIN
{
  const bd = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "board-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "board_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (bd.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^board-check:/.test(l)) || `board-check: failed (${(bd.stderr || "").trim().split("\n").pop() || bd.status})`;
  const rows = lines.filter((l) => !/^board-check:/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! board-check: ${l}`);
  if (rows.length > 25) log(`  ! board-check: … ${rows.length - 25} more in h2/board_check.json`);
  if (rows.length || !/clean|no riders/.test(sum)) log(`  ! ${sum} → fix the part files (guide/boarding.md; node pipeline/h2/board-check.mjs <ep dir> --part N)`); else log(`  ${sum}`);
}
// text fits the frame and reads in time (owner 2026-11-24, H2-E018 25:05 / 5:47 / 5:31): text-fit.mjs — CROP / LATE / SQUEEZE
{
  const tx = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "text-fit.mjs"), dir, "--report", "--json", path.join(dir, "h2", "text_fit.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (tx.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^text-fit:/.test(l)) || `text-fit: failed (${(tx.stderr || "").trim().split("\n").pop() || tx.status})`;
  const rows = lines.filter((l) => /^(CROP|LATE|SQUEEZE)\s/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! text-fit: ${l}`);
  log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → move / resize the note, phone or screen (node pipeline/h2/text-fit.mjs <ep dir> --part N)` : `  ${sum}`);
}
// locks (locks pass 2026-11-24, guide/locks.md): lock-check.mjs — OPEN / STATE / KIND / THRU / GAP / STEP
{
  const lx = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "lock-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "lock_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (lx.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^lock-check:/.test(l)) || `lock-check: failed (${(lx.stderr || "").trim().split("\n").pop() || lx.status})`;
  const rows = lines.filter((l) => /^(OPEN|STATE|KIND|THRU|GAP|STEP)\s/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! lock-check: ${l}`);
  log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → fix the part files (guide/locks.md; node pipeline/h2/lock-check.mjs <ep dir> --part N)` : `  ${sum}`);
}
// restraints (2026-11-24, restraints pass): bound-check.mjs on the shots with a bound actor / a restraint step — PROP / CHAIN / FREE / SWITCH /
// BLOW / SPEED, the list in h2/bound_check.json (guide/restraints.md); no output line for an episode without restraints
{
  const bx = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "bound-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "bound_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (bx.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^bound-check:/.test(l)) || `bound-check: failed (${(bx.stderr || "").trim().split("\n").pop() || bx.status})`;
  const rows = lines.filter((l) => /^(PROP|CHAIN|FREE|SWITCH|BLOW|SPEED|ERROR)\s/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! bound-check: ${l}`);
  if (rows.length || !/clean \(0 shot/.test(sum)) log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → fix the part files (guide/restraints.md; node pipeline/h2/bound-check.mjs <ep dir> --check --part N)` : `  ${sum}`);
}
// small fires / cooking (2026-11-24, guide/small-fires.md): fire-check.mjs — LIGHT_NOSRC / LIT_NOSTEP / STEAM_OFF / STEAM_COLD / HOT_HANDLE /
// NOTARGET / STATE (a fire, stove, candle, lantern or pot that changes state across a cut of one place with no action); only shots with them are mounted
{
  const fx = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "fire-check.mjs"), dir, "--json", path.join(dir, "h2", "fire_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (fx.stdout || "").trim().split("\n").filter(Boolean), sum = lines.find((l) => /^fire-check:/.test(l)) || `fire-check: failed (${(fx.stderr || "").trim().split("\n").pop() || fx.status})`;
  const rows = lines.filter((l) => /^[A-Z_]{4,}\s/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! fire-check: ${l}`);
  log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → fix the part files (guide/small-fires.md; node pipeline/h2/fire-check.mjs <ep dir> --part N)` : `  ${sum}`);
}
// nobody pops in / vanishes mid-picture (owner 2026-11-24, H2-E018 27:58): pop-check.mjs — POPIN / VANISH
{
  const pc = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "pop-check.mjs"), dir, "--report", "--json", path.join(dir, "h2", "pop_check.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const lines = (pc.stdout || "").trim().split(/\r?\n/).filter(Boolean), sum = lines.find((l) => /^pop-check:/.test(l)) || `pop-check: failed (${(pc.stderr || "").trim().split(/\r?\n/).pop() || pc.status})`;
  const rows = lines.filter((l) => /^(POPIN|VANISH)\s/.test(l));
  for (const l of rows.slice(0, 25)) log(`  ! pop: ${l}`);
  if (rows.length > 25) log(`  ! pop: … ${rows.length - 25} more in h2/pop_check.json`);
  log(rows.length || !/clean/.test(sum) ? `  ! ${sum} → bring them in / out (walk, a door, get_out / get_in, emerge, fade — pipeline/h2/pop-check.mjs header)` : `  ${sum}`);
}
// plate margins (2026-11-23 debt pass, backlog: a reused plates_meta.ext stretched plates, H2-E018 v05): ext-check.mjs
{
  const { checkExt } = await import("./ext-check.mjs");
  try { const rows = checkExt(dir), bad = rows.filter((r) => r.bad), wn = rows.filter((r) => r.warn); for (const r of [...bad, ...wn]) log(`  ${r.bad ? "!" : "?"} plate margin ${r.id}: ${r.msg}`); log(`  plate margins: ${rows.length} plate(s) with ext · ${bad.length} wrong · ${wn.length} to look at`); }
  catch (e) { log(`  ! plate margins: ext-check failed (${e.message})`); }
}
