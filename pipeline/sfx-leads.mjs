// Give loud SFX room before the voice (owner 2026-10-17: "let the SFX finish, then the line").
// For every planned LOUD cue (alarm, siren, horn, bell, crash, impact…) that starts before a narration line and would
// still be sounding when the voice comes in, add `lead` seconds of silence before that line in voice/direction.json.
// Then re-assemble the timeline (`run.mjs voice <ep>` reuses the recorded lines) — lock the cut first so shot ids stay.
//
//   node pipeline/sfx-leads.mjs <E###> [--dry]
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log, CHANNEL_DIR } from "./lib/common.mjs";
import { mixClass } from "./lib/sfxmix.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const plan = readJson(path.join(dir, "shots.json"));
const tl = readJson(path.join(dir, "timeline.json"));
const lib = readJson(path.join(CHANNEL_DIR, "audio", "library.json"));
const dirPath = path.join(dir, "voice", "direction.json");
const direction = readJson(dirPath, { lines: {} });
const narr = tl.entries.filter((e) => e.kind === "narration");
const ALARM = /alarm|siren|horn|bell|stampede|horde|scream/;
const MAX_LEAD = 1.6;

const leads = {};
for (const s of plan.shots) {
  for (const cue of s.sfx || []) {
    const c = typeof cue === "string" ? { name: cue } : cue;
    const item = lib.items.find((x) => x.id === c.name);
    if (!item || mixClass(item) !== "loud") continue;
    const at = s.start + (c.at || 0);
    // a cue at the very start of a line (the usual case: the shot opens with the hit) → delay that line;
    // a cue in the middle of someone speaking cannot be moved (the builder ducks it instead)
    const opening = narr.find((e) => at >= e.start - 0.05 && at <= e.start + 0.4);
    if (!opening && narr.some((e) => at > e.start && at < e.end)) continue;
    const next = opening || narr.find((e) => e.start > at);
    if (!next) continue;
    const want = Math.min(item.duration || 1, c.dur || 99, ALARM.test(item.id) ? 1.6 : 0.7);
    const room = opening ? 0 : next.start - at;
    const lead = Math.min(MAX_LEAD, Math.round((want - room) * 10) / 10);
    if (lead >= 0.2) leads[next.id] = Math.max(leads[next.id] || 0, lead);
  }
}
for (const [id, lead] of Object.entries(leads)) log(`  ${id}: +${lead.toFixed(1)} s before the line`);
log(`${Object.keys(leads).length} line(s) get a lead`);
if (!args.dry) {
  for (const [id, lead] of Object.entries(leads)) direction.lines[id] = { ...(direction.lines[id] || {}), lead };
  writeJson(dirPath, direction);
  log("written to voice/direction.json → now lock the cut and re-run `run.mjs voice` (recorded lines are reused)");
}
