// Dialogue voices (owner 2026-12-10, docs/script-h3-bridge.md Đ1): a script that writes dialogue as its own lines
// (`LENA (quiet, to you): "…"`, docs/script-agent-dialogue-prompt.md) gets each speaker's voice in voice/direction.json
// without hand work:
//   - voices.<id>  : a reference clip from channel/voice_samples/ picked from the frontmatter `voice: { sex, age, tone }`,
//                    a different clip per speaker, never the narrator's; tempo by age; note = name, age, job, tone
//   - lines.<id>   : parts [{ voice, say, exaggeration }] — shouted / whispered lines get more / less exaggeration
// Entries written here carry `auto: true` and are refreshed on every run (text changed → new take); an entry without
// `auto` (hand-tuned) is never touched. Directed H3 scripts cast YOU separately.
//
//   node pipeline/dialogue-voices.mjs <episode dir|id> [--dry-run]
// run.mjs voice calls it before the voice step.
import fs from "node:fs";
import path from "node:path";
import { ROOT, episodeDir, parseArgs, readJson, writeJson, loadConfig, log } from "./lib/common.mjs";
import { castIds } from "./lib/script.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
if (!ep) { console.error(`no episode.json in ${dir}`); process.exit(1); }
const dlg = (ep.lines || []).filter((l) => l.dialogue);
const separate = ep.method === "H3" && (ep.front?.narration_mode === "third_person" || ep.lines.some(l => l.direction));

const dp = path.join(dir, "voice", "direction.json");
const direction = readJson(dp, {}) || {};
direction.voices ||= {};
direction.lines ||= {};
const cast = castIds(ep.front || {});
const active = new Set(dlg.map(l => l.id));
let changed = false;
for (const [id, line] of Object.entries(direction.lines)) {
  if (ep.method === "H3" && line.auto && line.parts && !active.has(id)) {
    delete direction.lines[id];
    changed = true;
  }
}
if (!separate && direction.voices.you?.auto && direction.voices.you.directed) {
  delete direction.voices.you;
  changed = true;
}
if (!dlg.length) {
  if (changed && !args["dry-run"]) writeJson(dp, direction);
  log("dialogue-voices: no dialogue lines");
  process.exit(0);
}

// sample pool: Kokoro clips, a = American, b = British; f / m. The narrator's clip is never a character's.
const cfg = loadConfig();
const narrator = String(cfg.voice?.voice || "am_michael");
const SAMPLES = fs.readdirSync(path.join(ROOT, "channel", "voice_samples")).filter((f) => /^[ab][fm]_[a-z]+_x1\.00\.mp3$/.test(f) && !f.startsWith(narrator + "_"));
// rough age colour of each clip (deeper / older first in each list): picked by the speaker's age band
const ORDER = { m: { old: ["bm_george", "am_onyx", "bm_lewis", "am_fenrir"], mid: ["bm_daniel", "am_adam", "bm_lewis", "am_onyx", "bm_george"], young: ["am_liam", "am_eric", "bm_fable", "am_adam"] },
  f: { old: ["bf_isabella", "af_bella", "bf_emma", "af_heart"], mid: ["af_bella", "bf_isabella", "bf_emma", "af_heart"], young: ["bf_emma", "af_heart", "af_bella", "bf_isabella"] } };
const used = new Set(Object.values(direction.voices).map((v) => path.basename(String(v.reference || "")).replace(/_x1\.\d+\.mp3$/, "")));

const sexOf = (c) => {
  const s = String(c.voice?.sex || c.sex || c.track || "").toLowerCase();
  if (/^f|female|woman/.test(s)) return "f";
  if (/^m|male|man/.test(s)) return "m";
  return c.role === "heroine" ? "f" : null;
};
const ageOf = (c) => Number(c.voice?.age ?? c.age) || null;
const band = (a) => (a == null ? "mid" : a >= 50 ? "old" : a <= 26 ? "young" : "mid");
const tempo = (a) => (a == null ? 0.94 : a >= 55 ? 0.88 : a >= 45 ? 0.91 : a <= 24 ? 0.97 : 0.94);

const notes = [];
function pickVoice(id) {
  const c = cast.get(id) || { id };
  let sex = sexOf(c);
  if (!sex) { sex = "m"; notes.push(`${id}: no voice.sex in the frontmatter — guessed male`); }
  const age = ageOf(c);
  const pref = ORDER[sex][band(age)];
  const avail = (n) => SAMPLES.includes(`${n}_x1.00.mp3`);
  const name = pref.find((n) => avail(n) && !used.has(n))
    || SAMPLES.map((f) => f.replace(/_x1\.00\.mp3$/, "")).find((n) => n[1] === sex && !used.has(n))
    || pref.find(avail);
  if (!name) throw new Error("No voice sample available for " + id);
  if (used.has(name)) notes.push(`${id}: ran out of distinct ${sex === "f" ? "female" : "male"} clips — shares ${name}`);
  used.add(name);
  const short = (s) => String(s || "").split(/[;(]/)[0].trim().slice(0, 60);
  const label = [c.name || c.who || id, age, short(c.job), c.voice?.tone || short(c.trait)].filter(Boolean).join(", ");
  return { reference: `channel/voice_samples/${name}_x1.00.mp3`, exaggeration: 0.5, cfg_weight: 0.3, fx: `atempo=${tempo(age)}`, note: label, auto: true };
}
const exgFor = (manner = "", base = 0.5) => (/shout|yell|scream|roar|bark/i.test(manner) ? 0.85 : /whisper|quiet|low|murmur|breath|soft/i.test(manner) ? 0.4 : /urgent|sharp|snap|hiss/i.test(manner) ? 0.65 : base);

let addedV = 0, setL = 0, kept = 0;
for (const l of dlg) {
  const narr = !separate && l.speaker === "you" && !direction.voices.you;
  const v = direction.voices[l.speaker];
  if (!narr && (!v || v.auto)) {
    const fresh = v && v.auto ? v : pickVoice(l.speaker);
    if (!v && l.speaker === "you") fresh.directed = true;
    if (!v) addedV++;
    direction.voices[l.speaker] = fresh;
  }
  const cur = direction.lines[l.id];
  if (cur && !cur.auto) { kept++; continue; } // hand-tuned line: never overwritten
  const base = direction.voices[l.speaker]?.exaggeration ?? 0.5;
  const part = { ...(narr ? {} : { voice: l.speaker }), say: l.text, exaggeration: exgFor(l.manner, base) };
  direction.lines[l.id] = { ...(cur || {}), parts: [part], auto: true };
  setL++;
}

log(`dialogue-voices: ${dlg.length} dialogue line(s), ${new Set(dlg.map((l) => l.speaker)).size} speaker(s) · ${addedV} new voice(s) · ${setL} line(s) set · ${kept} hand-tuned kept`);
for (const [id, v] of Object.entries(direction.voices)) if (dlg.some((l) => l.speaker === id)) log(`  ${id.padEnd(16)} ${path.basename(v.reference)}  ${v.fx || ""}  ${v.note || ""}${v.auto ? "" : "  (hand-tuned)"}`);
for (const n of notes) log(`  ! ${n}`);
if (args["dry-run"]) log("  (dry run: direction.json not written)");
else writeJson(dp, direction);
