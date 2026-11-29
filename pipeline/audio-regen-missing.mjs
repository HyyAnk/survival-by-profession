// Regenerate library SFX whose FILE is missing (after the 2026-11-28 worktree-junction wipe of channel/audio/sfx; the D: backup only had
// files up to 2026-11-16). Each item keeps its library entry (id, tags, gain …) and is re-made from its stored ElevenLabs `prompt`.
//   node pipeline/audio-regen-missing.mjs <E###> [--dry]   # only items an episode uses (shots.json cues / tags, music cues, h2/foley.json ids)
//   node pipeline/audio-regen-missing.mjs --ids a,b,c [--dry]
// `audio-lib.mjs fill` skips these because their library entry still exists; this fills the file back in.
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, readJson, writeJson, log, parseArgs, episodeDir } from "./lib/common.mjs";
import { soundEffect, logResult, ElevenFatal, runOnKeys } from "./lib/elevenlabs.mjs";

const LIB_DIR = path.join(CHANNEL_DIR, "audio");
const LIB = path.join(LIB_DIR, "library.json");
const args = parseArgs(process.argv.slice(2));
const lib = readJson(LIB, { version: 1, items: [] });
const missing = (x) => x.file && !fs.existsSync(path.join(LIB_DIR, x.file));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-");

let want;
if (args.ids) want = new Set(String(args.ids).split(","));
else {
  const dir = episodeDir(args._[0]);
  const plan = readJson(path.join(dir, "shots.json"));
  const names = new Set();
  for (const s of plan.shots) for (const c of s.sfx || []) names.add(slug(typeof c === "string" ? c : c.name));
  for (const c of plan.music_cues || []) for (const k of ["bed", "id", "name"]) if (c[k]) names.add(String(c[k]).toLowerCase());
  const fp = path.join(dir, "h2", "foley.json");
  const foley = fs.existsSync(fp) ? fs.readFileSync(fp, "utf8") : "";
  for (const m of foley.matchAll(/"([a-z0-9]+(?:-[a-z0-9]+)+)"/g)) names.add(m[1]);
  want = new Set(lib.items.filter((x) => names.has(x.id) || (x.tags || []).some((t) => names.has(t))).map((x) => x.id));
}
const jobs = lib.items.filter((x) => x.type === "sfx" && want.has(x.id) && missing(x) && x.prompt && /sfx\/el\//.test(x.file));
const noPrompt = lib.items.filter((x) => want.has(x.id) && missing(x) && !(x.prompt && /sfx\/el\//.test(x.file)));
log(`regen-missing: ${jobs.length} item(s) to re-make${noPrompt.length ? ` · ${noPrompt.length} missing without an ElevenLabs prompt: ${noPrompt.map((x) => x.id).join(", ")}` : ""}`);
if (args.dry || !jobs.length) process.exit(0);
try {
  await runOnKeys(jobs, async (x, key) => {
    const out = path.join(LIB_DIR, x.file);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const dur = x.loop ? 30 : Math.min(22, Math.max(1, Math.round((x.duration || 3) * 10) / 10));
    const r = await soundEffect(key, { text: x.prompt, duration: dur, loop: !!x.loop, outPath: out });
    logResult(x.id, r);
  });
} catch (e) {
  if (e instanceof ElevenFatal) { console.error(`STOP: ${e.message}`); process.exit(6); }
  throw e;
}
const still = jobs.filter(missing);
log(`regen-missing: done · ${jobs.length - still.length}/${jobs.length} re-made${still.length ? ` · still missing: ${still.map((x) => x.id).join(", ")}` : ""}`);
writeJson(LIB, lib);
