// Merge a partial plan into an episode's cast.json / shots.json. Lets the shot planning be done
// in parts (one segment at a time, or by parallel helpers) without hand-editing big JSON files.
//
//   node pipeline/plan-merge.mjs <E###> <partial.json>
//
// partial.json:
// {
//   "cast":   { "you": { "look": "...", "wardrobe_by_segment": { "3": "..." } } },
//   "scenes": { "4": { "location": "...", "notes": "..." } },
//   "music":  { "3": "somber" },
//   "facts":  { "s2_026": "5 TRIAGE LEVELS" },
//   "icons":  { "Medicine": "a small brown medical bag with a red cross" },   (status-card rows)
//   "music_cues": [{ "from": "s4_020", "to": "s4_030", "mood": "climax" }],
//   "cut_rules": { "new_shot_at": ["s2_014"], "join_prev": [] },
//   "shots":  { "sh_s2_004": { "cast": ["you"], "shot_type": "close", "camera": "punch", "prompt": "...", "sfx": ["impact"] } }
// }
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log } from "./lib/common.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const part = readJson(path.resolve(args._[1]));
const castPath = path.join(dir, "cast.json");
const shotsPath = path.join(dir, "shots.json");
const cast = readJson(castPath);
const plan = readJson(shotsPath);
const SHOT_FIELDS = new Set(["layout", "cast", "shot_type", "prompt", "bubble", "camera", "sfx", "panels", "inset", "refs_extra", "notes", "location", "image", "base", "focus", "icon", "fx", "reuse", "time", "lock", "lock_opts", "transition", "motion", "marks"]);
const warn = [];
// a shot is planned when it has its own prompt, reuses a picture, or is a data/rule card
const planned = (s) => s.prompt || s.image || s.panels?.length || s.layout === "card" || s.layout === "fileclosed" || (s.layout === "rule" && (s.icon || plan.diagram_art?.[`rule_${s.id}`]));

for (const [id, c] of Object.entries(part.cast || {})) {
  cast[id] = { ...(cast[id] || { name: id[0].toUpperCase() + id.slice(1), role: "extra" }), ...c, wardrobe_by_segment: { ...(cast[id]?.wardrobe_by_segment || {}), ...(c.wardrobe_by_segment || {}) } };
}
for (const [k, s] of Object.entries(part.scenes || {})) plan.scenes[k] = { ...(plan.scenes[k] || {}), ...s };
if (part.music) plan.music = { ...(plan.music || {}), ...part.music };
if (part.facts) plan.facts = { ...(plan.facts || {}), ...part.facts };
if (part.diagram_art) plan.diagram_art = { ...(plan.diagram_art || {}), ...part.diagram_art };
if (part.timers) plan.timers = part.timers; // continuous on-screen timers (build.mjs → timerLayer)
// code-drawn explainer diagrams on [JOB:*] lines (lib/diagram.mjs): { "<line id>": { title, els: [...] } }
if (part.diagrams) plan.diagrams = { ...(plan.diagrams || {}), ...part.diagrams };
if (part.icons) plan.icons = { ...(plan.icons || {}), ...part.icons };
if (part.music_cues) plan.music_cues = part.music_cues;
if (part.cut_rules) plan.cut_rules = { ...(plan.cut_rules || {}), new_shot_at: [...new Set([...(plan.cut_rules?.new_shot_at || []), ...(part.cut_rules.new_shot_at || [])])], join_prev: [...new Set([...(plan.cut_rules?.join_prev || []), ...(part.cut_rules.join_prev || [])])], whole: [...new Set([...(plan.cut_rules?.whole || []), ...(part.cut_rules.whole || [])])] };
let n = 0;
for (const [id, fields] of Object.entries(part.shots || {})) {
  const s = plan.shots.find((x) => x.id === id);
  if (!s) {
    warn.push(`unknown shot ${id}`);
    continue;
  }
  for (const [k, v] of Object.entries(fields)) {
    if (!SHOT_FIELDS.has(k)) warn.push(`${id}: ignored field "${k}"`);
    else s[k] = v;
  }
  for (const c of s.cast || []) if (!cast[c]) warn.push(`${id}: cast "${c}" is not defined in cast.json`);
  delete s.needs_review;
  n++;
}
// Repetition / motion check (owner 2026-10-17): the same picture twice in a row (a reframe of the shot just
// before) reads as a repeat; strong camera moves back to back drown the emphasis they are meant to give.
const pic = (s) => s.image || s.id;
const ACCENT = (s) => s.camera === "punch" || (s.focus && s.focus.start !== undefined && (s.focus.zoom ?? 1.6) - s.focus.start >= 0.25);
const vis = plan.shots.filter((s) => planned(s) && !["card", "scorecard", "fileclosed", "rule"].includes(s.layout));
for (let i = 1; i < vis.length; i++) {
  const a = vis[i - 1], b = vis[i];
  if (pic(a) === pic(b) && !(b.camera === "punch" && (b.tags || []).some((t) => ["DANGER", "TWIST", "CLIFF"].includes(t)))) warn.push(`${b.id}: same picture as the shot before (${pic(b)}) — draw a new frame or join the lines`);
  if (ACCENT(a) && ACCENT(b)) warn.push(`${b.id}: two accent moves in a row (${a.id} → ${b.id}) — make one of them still/drift`);
}
// % CAST check (Writing Rules 5.8): every named person in a shot must be listed in its scene's cast line
// (matched through cast.json → aliases / name). Creatures are free; unnamed extras live in the prompt only.
for (const s of plan.shots) {
  const line = plan.scenes?.[String(s.scene)]?.cast;
  if (!line || !planned(s) || s.bubble) continue; // a thought bubble may show people from memory
  const text = line.toLowerCase();
  for (const id of [...(s.cast || []), ...(s.panels || []).flatMap((p) => p.cast || [])]) {
    const c = cast[id];
    if (!c || c.role === "creature") continue;
    const names = [...(c.aliases || []), c.name].filter(Boolean).map((x) => String(x).toLowerCase());
    if (!names.some((n) => text.includes(n))) warn.push(`${s.id}: cast "${id}" is not in this scene's % CAST line`);
  }
}
writeJson(castPath, cast);
writeJson(shotsPath, plan);
log(`merged ${n} shot(s); plan ${plan.shots.filter(planned).length}/${plan.shots.length} filled`);
for (const w of warn) log(`  ! ${w}`);
if (part.cut_rules) log("cut_rules changed → run `node pipeline/plan.mjs <E###>` to re-cut (plans are kept by shot id).");
