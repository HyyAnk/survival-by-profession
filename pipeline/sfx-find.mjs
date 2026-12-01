// Find sound ids in the channel library by keyword (instead of printing all ~2,600 items into an agent's context).
//   node pipeline/sfx-find.mjs door slam [metal] [--amb] [--bgm] [--n 10] [--all]
// Every word is matched against the id, tags and prompt; items matching more words rank first (an id hit counts double).
// --amb = ambience beds only (amb-*), --bgm = music beds (mood list), --all = also extra takes and placeholders.
// No match → describe the new sound in the part file: { "name": "new-id", "at": 1.2, "desc": "… (ElevenLabs prompt)" }.
import path from "node:path";
import { CHANNEL_DIR, readJson, parseArgs } from "./lib/common.mjs";

const args = parseArgs();
const words = args._.map((w) => String(w).toLowerCase()).filter(Boolean);
const lib = readJson(path.join(CHANNEL_DIR, "audio", "library.json")).items;
const n = Number(args.n) || 10; // 25 → 10 (token pass 3, 2026-12-01): agents rarely use past the top 10; --n 25 / --all for more

let items = lib.filter((x) => (args.bgm ? x.type === "bgm" : x.type === "sfx"));
if (args.amb) items = items.filter((x) => x.id.startsWith("amb-"));
if (!args.all) items = items.filter((x) => !x.takeOf && !x.placeholder);

if (args.bgm && !words.length) {
  const moods = {};
  for (const x of items) (moods[x.mood || "?"] ||= []).push(`${x.id} (${Math.round(x.duration)} s)`);
  for (const [m, ids] of Object.entries(moods)) console.log(`${m}: ${ids.join(", ")}`);
  process.exit(0);
}
if (!words.length) {
  console.error("usage: node pipeline/sfx-find.mjs <word> [word …] [--amb] [--bgm] [--n 10] [--all]");
  process.exit(2);
}

// a word matches at a word start ("rain" finds rain / raindrops, not train)
const res = words.map((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
const scored = [];
for (const x of items) {
  const id = x.id.toLowerCase(), hay = `${(x.tags || []).join(" ")} ${x.prompt || ""} ${x.mood || ""}`.toLowerCase();
  let s = 0;
  for (const re of res) s += re.test(id) ? 2 : re.test(hay) ? 1 : 0;
  if (s) scored.push([s, x]);
}
scored.sort((a, b) => b[0] - a[0] || a[1].id.localeCompare(b[1].id));
for (const [, x] of scored.slice(0, n)) {
  const what = (x.prompt || (x.tags || []).join(" ")).replace(/,? clean single sound effect, no music/i, "").slice(0, 70);
  console.log(`${x.id} · ${x.duration ? x.duration.toFixed(1) + " s" : "?"}${x.loop ? " · loop" : ""} · ${what}`);
}
console.log(scored.length > n ? `… ${scored.length - n} more (--n ${scored.length})` : `${scored.length} match(es)`);
