// Channel audio library: one place for every BGM bed and SFX the system may use.
// Same library for every episode → the channel sounds the same from video to video.
//
//   node pipeline/audio-lib.mjs init      # build the starter library (bundled Pixabay SFX + synthesized utility SFX/beds)
//   node pipeline/audio-lib.mjs import <file> --mood tension --id gemini-tension-01 [--tags a,b] [--source "..."]
//                                         # trim silence, normalize to -16 LUFS, file into bgm/<mood>/
//   node pipeline/audio-lib.mjs scan      # index files you dropped into channel/audio/{bgm,sfx}/<category>/ (adds missing entries)
//   node pipeline/audio-lib.mjs list
//   node pipeline/audio-lib.mjs seed [--only id,id] [--music-only|--sfx-only|--loops]   # ElevenLabs channel kit from channel/audio/seed.json
//   node pipeline/audio-lib.mjs gen-sfx <id> "<prompt>" [--dur 3] [--loop] [--tags a,b]
//   node pipeline/audio-lib.mjs lyria [--only id,id] [--lanes 4] [--force]   # music beds via Lyria 3 Pro (OpenRouter) from gemini_music_prompts.json
//   node pipeline/audio-lib.mjs fill <E###>   # generate every SFX cue the episode plan names that the library lacks
//
// library.json entry: { id, type: "sfx"|"bgm", file, tags:[], mood?, duration, loop?, gain?, source, license }
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import os from "node:os";
import { CHANNEL_DIR, readJson, writeJson, log, ensureDir, pool, parseArgs, episodeDir } from "./lib/common.mjs";
import { soundEffect, music, logResult, ElevenFatal, runOnKeys } from "./lib/elevenlabs.mjs";
import { lyriaTrack, OpenRouterFatal } from "./lib/openrouter.mjs";
import { sunoTrack, KieFatal } from "./lib/kie-suno.mjs";

const LIB_DIR = path.join(CHANNEL_DIR, "audio");
// Gentle bed compression: keeps sparse passages audible under the narrator without squashing hits.
const BED_COMP = "acompressor=threshold=-26dB:ratio=2.5:attack=30:release=400:makeup=2";
const LIB = path.join(LIB_DIR, "library.json");
const cmd = process.argv[2] || "list";

function ffmpeg(args) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
}
export function probeDuration(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Math.round(parseFloat(r.stdout) * 100) / 100;
}

function upsert(lib, entry) {
  const i = lib.items.findIndex((x) => x.id === entry.id);
  if (i >= 0) lib.items[i] = { ...lib.items[i], ...entry };
  else lib.items.push(entry);
}

// Utility sounds synthesized with ffmpeg (deterministic, license-free). Good enough for UI-like accents;
// real-world foley (doors, crowds, zombies, rain) should come from a proper library — see README.
const SYNTH = [
  { id: "stamp", tags: ["stamp", "thud", "scorecard"], dur: 0.6, expr: "0.9*sin(2*PI*85*t)*exp(-22*t)+0.5*(random(0)*2-1)*exp(-55*t)", af: "lowpass=f=2500,volume=1.6" },
  { id: "impact-low", tags: ["impact", "hit", "danger", "chapter"], dur: 2.2, expr: "0.9*sin(2*PI*48*t)*exp(-3.5*t)+0.35*(random(0)*2-1)*exp(-18*t)", af: "lowpass=f=600,volume=1.8" },
  { id: "tick", tags: ["tick", "ui", "bar-fill"], dur: 0.08, expr: "0.6*sin(2*PI*2600*t)*exp(-120*t)", af: "volume=1.0" },
  { id: "paper-slide", tags: ["paper", "file", "slide"], dur: 0.6, expr: "(random(0)*2-1)*sin(PI*t/0.6)*0.5", af: "highpass=f=1800,lowpass=f=7000,volume=0.8" },
  { id: "heartbeat", tags: ["heartbeat", "tension", "danger"], dur: 4.0, expr: "0.9*(sin(2*PI*55*t)*exp(-28*mod(t,1))+0.7*sin(2*PI*50*t)*exp(-28*mod(t-0.28,1))*gte(mod(t,1),0.28))", af: "lowpass=f=180,volume=2.2" },
  { id: "whoosh-air", tags: ["whoosh", "transition", "swish"], dur: 0.9, expr: "(random(0)*2-1)*pow(sin(PI*t/0.9),3)*0.8", af: "bandpass=f=900:width_type=o:w=2,volume=1.6" },
  { id: "bed-tension-drone", type: "bgm", tags: ["tension", "danger", "dark", "drone"], mood: "tense", dur: 40, expr: "0.25*sin(2*PI*55*t)+0.18*sin(2*PI*82.4*t+0.3*sin(2*PI*0.07*t))+0.08*sin(2*PI*110.3*t)*(0.6+0.4*sin(2*PI*0.11*t))", af: "lowpass=f=900,aecho=0.8:0.7:120|260:0.35|0.25,volume=0.9", loop: true },
  { id: "bed-calm-pad", type: "bgm", tags: ["calm", "warm", "hopeful", "pad"], mood: "warm", dur: 40, expr: "0.16*sin(2*PI*130.8*t)+0.13*sin(2*PI*164.8*t+0.2*sin(2*PI*0.09*t))+0.11*sin(2*PI*196*t)+0.07*sin(2*PI*261.6*t)*(0.5+0.5*sin(2*PI*0.06*t))", af: "lowpass=f=2200,aecho=0.8:0.8:200|400:0.4|0.3,volume=0.9", loop: true },
  { id: "bed-somber-pad", type: "bgm", tags: ["somber", "sad", "quiet", "pad"], mood: "somber", dur: 40, expr: "0.16*sin(2*PI*110*t)+0.13*sin(2*PI*130.8*t+0.2*sin(2*PI*0.05*t))+0.11*sin(2*PI*164.8*t)+0.06*sin(2*PI*220*t)*(0.5+0.5*sin(2*PI*0.04*t))", af: "lowpass=f=1600,aecho=0.8:0.8:240|480:0.4|0.3,volume=0.9", loop: true },
];

const BUNDLED_TAGS = {
  whoosh: ["whoosh", "transition"], "whoosh-short": ["whoosh", "quick"], "whoosh-cinematic": ["whoosh", "chapter", "big"],
  "impact-bass-1": ["impact", "hit", "chapter", "danger"], "impact-bass-2": ["impact", "swell", "reveal"], riser: ["riser", "build", "tension"],
  typing: ["typing", "keys", "situation-bar"], "key-press": ["key", "type"], click: ["click", "switch"], "click-soft": ["click", "soft"],
  pop: ["pop", "appear"], chime: ["chime", "positive"], ping: ["ping", "reveal"], notification: ["notification", "alert", "phone"],
  error: ["error", "wrong"], sparkle: ["sparkle"], "glitch-1": ["glitch", "digital"], "glitch-2": ["glitch", "harsh"], "glitch-3": ["glitch", "subtle"],
};

if (cmd === "init") {
  const lib = readJson(LIB, { version: 1, items: [] });
  ensureDir(path.join(LIB_DIR, "sfx", "ui"));
  ensureDir(path.join(LIB_DIR, "bgm", "placeholder"));
  const bundled = path.join(os.homedir(), ".claude", "skills", "media-use", "audio", "assets", "sfx");
  if (fs.existsSync(bundled)) {
    for (const f of fs.readdirSync(bundled).filter((x) => x.endsWith(".mp3"))) {
      const id = path.basename(f, ".mp3");
      const dst = path.join(LIB_DIR, "sfx", "ui", f);
      fs.copyFileSync(path.join(bundled, f), dst);
      upsert(lib, { id, type: "sfx", file: `sfx/ui/${f}`, tags: BUNDLED_TAGS[id] || [id], duration: probeDuration(dst), source: "hyperframes media-use bundle (Pixabay)", license: "Pixabay Content License" });
    }
  }
  for (const s of SYNTH) {
    const type = s.type || "sfx";
    const rel = type === "bgm" ? `bgm/placeholder/${s.id}.wav` : `sfx/ui/${s.id}.wav`;
    const dst = path.join(LIB_DIR, rel);
    ffmpeg(["-f", "lavfi", "-i", `aevalsrc='${s.expr}':s=44100:d=${s.dur}`, "-af", `${s.af},afade=t=in:d=0.005,afade=t=out:st=${Math.max(0, s.dur - (type === "bgm" ? 3 : 0.05))}:d=${type === "bgm" ? 3 : 0.05}`, "-ac", "2", dst]);
    upsert(lib, { id: s.id, type, file: rel, tags: s.tags, mood: s.mood, loop: !!s.loop, duration: s.dur, source: "synthesized (ffmpeg)", license: "own", placeholder: type === "bgm" });
  }
  writeJson(LIB, lib);
  log(`library: ${lib.items.length} items → ${path.relative(process.cwd(), LIB)}`);
} else if (cmd === "scan") {
  const lib = readJson(LIB, { version: 1, items: [] });
  let added = 0;
  for (const type of ["sfx", "bgm"]) {
    const base = path.join(LIB_DIR, type);
    if (!fs.existsSync(base)) continue;
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    for (const f of walk(base).filter((x) => /\.(mp3|wav|m4a|ogg|flac)$/i.test(x))) {
      const rel = path.relative(LIB_DIR, f).split(path.sep).join("/");
      if (lib.items.some((x) => x.file === rel)) continue;
      const category = path.relative(base, path.dirname(f)).split(path.sep).filter(Boolean);
      const id = path.basename(f).replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const words = id.split("-").filter((w) => w.length > 2 && !/^\d+$/.test(w));
      upsert(lib, { id, type, file: rel, tags: [...new Set([...category, ...words])], mood: type === "bgm" ? category[0] : undefined, loop: false, duration: probeDuration(f), source: "user library", license: "see source" });
      added++;
    }
  }
  writeJson(LIB, lib);
  log(`scan: ${added} new item(s), ${lib.items.length} total`);
} else if (cmd === "seed" || cmd === "gen-sfx" || cmd === "fill") {
  const args = parseArgs(process.argv.slice(3));
  const lib = readJson(LIB, { version: 1, items: [] });
  const jobs = [];
  const sfxJob = (id, prompt, tags, dur, loop) => ({ kind: "sfx", id, prompt, tags, dur, loop, file: `sfx/el/${id}.mp3` });
  if (cmd === "seed") {
    const seed = readJson(path.join(LIB_DIR, "seed.json"));
    const only = args.only ? new Set(String(args.only).split(",")) : null;
    if (!args["sfx-only"]) for (const m of seed.music) jobs.push({ kind: "bgm", ...m, file: `bgm/el/${m.id}.mp3` });
    if (!args["music-only"]) for (const x of seed.sfx) jobs.push(sfxJob(x.id, x.prompt, x.tags, x.dur, !!x.loop));
    // Music beds without the Music API (free plans): 30 s seamless loops from the SFX endpoint.
    if (args.loops) {
      jobs.length = 0;
      for (const m of seed.music_loops || []) jobs.push({ kind: "loopbed", ...m, file: `bgm/el-loops/${m.id}.mp3` });
    }
    for (let i = jobs.length - 1; i >= 0; i--) {
      const j = jobs[i];
      if ((only && !only.has(j.id)) || (!args.force && !only && lib.items.some((x) => x.id === j.id) && fs.existsSync(path.join(LIB_DIR, j.file)))) jobs.splice(i, 1);
    }
  } else if (cmd === "gen-sfx") {
    const [id, prompt] = args._;
    jobs.push(sfxJob(id, prompt, String(args.tags || id).split(",").flatMap((t) => t.split("-")), Number(args.dur) || null, !!args.loop));
  } else {
    // fill: every planned cue that does not resolve to a library item gets generated from its description.
    const dir = episodeDir(args._[0]);
    const plan = readJson(path.join(dir, "shots.json"));
    const have = (n) => lib.items.some((x) => x.type === "sfx" && (x.id === n || x.tags.includes(n)));
    const seen = new Set();
    for (const s of plan.shots)
      for (const cue of s.sfx || []) {
        const c = typeof cue === "string" ? { name: cue } : cue;
        const id = String(c.name).toLowerCase().replace(/[^a-z0-9]+/g, "-");
        if (have(id) || seen.has(id)) continue;
        seen.add(id);
        const prompt = c.desc || `${id.replace(/-/g, " ")}, clean single sound effect, no music`;
        // length: the cue's gen_dur, else its planned dur, else 3 s (left to itself the model returns ~1 s clips —
        // H2-E001-1, 2026-10-17: a 1 s "fire roar" and "roof collapse"); ambiences 22 s loops
        const len = c.gen_dur || (/^amb|ambience/.test(id) ? 30 : Math.min(8, Math.max(2, Number(c.dur) || 3)));
        jobs.push(sfxJob(id, prompt, id.split("-"), len, /^amb|ambience/.test(id)));
      }
  }
  log(`${cmd}: ${jobs.length} item(s) to generate with ElevenLabs`);
  if (!jobs.length) process.exit(0);
  try {
    // Music first: the longest jobs start immediately on separate keys.
    jobs.sort((a, b) => (a.kind === "bgm" ? 0 : 1) - (b.kind === "bgm" ? 0 : 1));
    await runOnKeys(jobs, async (j, key) => {
      const out = path.join(LIB_DIR, j.file);
      const r =
        j.kind === "bgm" ? await music(key, { prompt: j.prompt, lengthS: j.length_s, outPath: out })
        : j.kind === "loopbed" ? await soundEffect(key, { text: j.prompt, duration: 30, loop: true, influence: 0.6, outPath: out })
        : await soundEffect(key, { text: j.prompt, duration: j.dur, loop: j.loop, outPath: out });
      logResult(j.id, r);
      if (!r.ok) return;
      upsert(lib, j.kind === "loopbed"
        ? { id: j.id, type: "bgm", file: j.file, tags: j.tags, mood: j.mood, loop: true, duration: probeDuration(out), source: "elevenlabs sound-generation loop", license: "ElevenLabs (account plan terms)", prompt: j.prompt }
        : j.kind === "bgm"
        ? { id: j.id, type: "bgm", file: j.file, tags: j.tags, mood: j.mood, loop: false, duration: probeDuration(out), source: "elevenlabs music", license: "ElevenLabs (account plan terms)", prompt: j.prompt }
        : { id: j.id, type: "sfx", file: j.file, tags: [...new Set([j.id, ...j.tags])], loop: j.loop, duration: probeDuration(out), source: "elevenlabs sound-generation", license: "ElevenLabs (account plan terms)", prompt: j.prompt });
      writeJson(LIB, lib);
    });
  } catch (e) {
    if (e instanceof ElevenFatal) {
      console.error(`STOP: ${e.message}`);
      process.exit(6);
    }
    throw e;
  }
  writeJson(LIB, lib);
  log(`library: ${lib.items.length} items`);
} else if (cmd === "takes") {
  // Ambience takes (owner 2026-10-19: "ambience and BGM must never loop short — it sounds amateur"). For every looped
  // ambience an episode uses, make extra 30 s ElevenLabs takes of the same sound (library items `<id>--take<k>`,
  // `takeOf: <id>`) until the unique material covers the longest continuous bed in the episode (≥ 60 s, ≤ 200 s).
  // build.mjs then joins the takes in a shuffled order with crossfades instead of repeating one 22 s file.
  //   node pipeline/audio-lib.mjs takes <EP> [--prompts file.json {id: prompt}] [--replace id,id] [--min 60]
  const args = parseArgs(process.argv.slice(3));
  const dir = episodeDir(args._[0]);
  const plan = readJson(path.join(dir, "shots.json"));
  const lib = readJson(LIB, { version: 1, items: [] });
  const prompts = args.prompts ? readJson(path.resolve(args.prompts)) : {};
  const replace = new Set(String(args.replace || "").split(",").filter(Boolean));
  const byId = (id) => lib.items.find((x) => x.id === id);
  const need = {};
  const bump = (id, d) => { if (byId(id)?.loop) need[id] = Math.max(need[id] || 0, d); };
  const shotsOf = (k) => plan.shots.filter((x) => String(x.scene) === String(k));
  for (const [k, sc] of Object.entries(plan.scenes || {})) {
    const ss = shotsOf(k);
    if (!ss.length) continue;
    const from = sc.ambience_from && ss.find((x) => x.id === sc.ambience_from);
    const end = Math.max(...ss.map((x) => x.end)), start = from ? from.start : Math.min(...ss.map((x) => x.start));
    const until = sc.ambience_until && ss.find((x) => x.id === sc.ambience_until);
    // a scene whose bed is cued on a shot (no scene `ambience`, H2-E005 P9) still needs takes for that cue
    if (sc.ambience) bump(sc.ambience, (until ? until.start : end) - start);
    for (const s of ss) for (const c of s.sfx || []) if (typeof c === "object" && c.vol !== 0) bump(c.name, end - s.start - (c.at || 0));
  }
  const jobs = [];
  for (const [id, d] of Object.entries(need)) {
    const item = byId(id);
    if (replace.has(id)) jobs.push({ id, takeOf: null, file: item.file, prompt: prompts[id] || item.prompt });
    const takes = lib.items.filter((x) => x.takeOf === id);
    let have = (replace.has(id) ? 30 : item.duration || 20) + takes.reduce((a, x) => a + (x.duration || 30), 0);
    const target = Math.min(200, Math.max(Number(args.min || 60), d * 1.1));
    // next free take number (a removed silent take leaves a gap; never overwrite a kept take)
    let k = Math.max(1, ...takes.map((x) => Number(/--take(\d+)$/.exec(x.id)?.[1] || 0))) + 1;
    while (have < target) {
      jobs.push({ id: `${id}--take${k}`, takeOf: id, file: `sfx/el/${id}--take${k}.mp3`, prompt: prompts[id] || item.prompt });
      have += 30;
      k++;
    }
    log(`${id}: longest bed ${d.toFixed(0)} s → ${takes.length + 1} take(s) now, +${jobs.filter((j) => j.takeOf === id).length}`);
  }
  if (!jobs.length) { log("takes: every ambience already has enough material"); process.exit(0); }
  try {
    await runOnKeys(jobs, async (j, key) => {
      const out = path.join(LIB_DIR, j.file);
      const raw = out.replace(/\.mp3$/, ".raw.mp3");
      const r = await soundEffect(key, { text: `${j.prompt}. Continuous, evolving, no repeating pattern.`, duration: 30, loop: true, outPath: raw });
      logResult(j.id, r);
      if (!r.ok) return;
      // the generator often clips crowd/scream beds: declip + a soft limiter, never a hard edge
      ffmpeg(["-i", raw, "-af", "volume=-4dB,adeclip,alimiter=limit=0.89:level=false", "-b:a", "192k", out]);
      fs.rmSync(raw, { force: true });
      const base = byId(j.takeOf || j.id);
      upsert(lib, j.takeOf
        ? { id: j.id, type: "sfx", file: j.file, tags: [j.takeOf, "take"], loop: true, takeOf: j.takeOf, duration: probeDuration(out), source: "elevenlabs sound-generation take", license: "ElevenLabs (account plan terms)", prompt: j.prompt }
        : { ...base, duration: probeDuration(out), prompt: j.prompt });
      writeJson(LIB, lib);
    });
  } catch (e) {
    if (e instanceof ElevenFatal) { console.error(`STOP: ${e.message}`); process.exit(6); }
    throw e;
  }
  writeJson(LIB, lib);
  log(`takes: ${jobs.length} generated · library ${lib.items.length} items`);
} else if (cmd === "suno") {
  // Music with Suno V6 through Kie AI (fallback when OpenRouter/Lyria is out of credit). Same prompt file as lyria;
  // a track may set length_s (10–360). Suno returns two takes per request: library ids <id>-a and <id>-b.
  //   node pipeline/audio-lib.mjs suno --only id,id
  const args = parseArgs(process.argv.slice(3));
  const spec = readJson(path.join(LIB_DIR, "gemini_music_prompts.json"));
  const only = new Set(String(args.only || "").split(",").filter(Boolean));
  const todo = spec.tracks.filter((t) => only.has(t.id));
  if (!todo.length) { console.error("usage: audio-lib.mjs suno --only <track id,…> (ids from gemini_music_prompts.json)"); process.exit(1); }
  try {
    await pool(todo, 2, async (t) => {
      const raw = path.join(LIB_DIR, "bgm", "_incoming", t.id);
      const r = await sunoTrack({ title: t.title || t.id, style: t.prompt, negative: t.negative || "vocals, singing, choir words, lo-fi", duration: t.length_s, outBase: raw });
      if (!r.ok) return log(`✗ ${t.id}: ${r.reason}`);
      ensureDir(path.join(LIB_DIR, "bgm", t.mood));
      const fresh = readJson(LIB, { version: 1, items: [] });
      for (const [i, fl] of r.files.entries()) {
        const id = `${t.id}-${String.fromCharCode(97 + i)}`;
        const rel = `bgm/${t.mood}/${id}.mp3`;
        // trailer cues keep their dynamics (hits, silences): loudness only, no bed compressor
        const comp = t.mood === "trailer" ? "" : `${BED_COMP},`;
        ffmpeg(["-i", fl.path, "-af", `${comp}loudnorm=I=-16:TP=-1.5:LRA=${t.mood === "trailer" ? 18 : 11}`, "-ar", "44100", "-b:a", "192k", path.join(LIB_DIR, rel)]);
        upsert(fresh, { id, type: "bgm", file: rel, tags: [...new Set([t.mood, ...t.tags])], mood: t.mood, loop: false, duration: probeDuration(path.join(LIB_DIR, rel)), source: "Suno V6 via Kie AI", license: "Suno / Kie AI terms", prompt: t.prompt });
        log(`✓ ${id} (${probeDuration(path.join(LIB_DIR, rel))} s)`);
      }
      writeJson(LIB, fresh);
    });
  } catch (e) {
    if (e instanceof KieFatal) { console.error(`STOP: Kie AI ${e.message}`); process.exit(6); }
    throw e;
  }
} else if (cmd === "import") {
  // Bring a downloaded music bed into the library: trim leading/trailing silence (so crossfades
  // never dip into a dead tail), normalize every bed to the same loudness, file it by mood.
  const args = parseArgs(process.argv.slice(3));
  const src = path.resolve(args._[0]);
  const mood = String(args.mood || "").toLowerCase();
  if (!fs.existsSync(src) || !mood) {
    console.error("usage: audio-lib.mjs import <file> --mood <mood> [--id <id>] [--tags a,b] [--source text] [--prompt text]");
    process.exit(1);
  }
  const lib = readJson(LIB, { version: 1, items: [] });
  const id = args.id || path.basename(src).replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const rel = `bgm/${mood}/${id}.mp3`;
  ensureDir(path.join(LIB_DIR, "bgm", mood));
  const trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.3,areverse";
  ffmpeg(["-i", src, "-af", `${trim},${BED_COMP},loudnorm=I=-16:TP=-1.5:LRA=11`, "-ar", "44100", "-b:a", "192k", path.join(LIB_DIR, rel)]);
  const tags = [...new Set([mood, ...String(args.tags || "").split(",").filter(Boolean)])];
  upsert(lib, { id, type: "bgm", file: rel, tags, mood, loop: false, duration: probeDuration(path.join(LIB_DIR, rel)), source: args.source || "imported", license: args.license || "see source", prompt: args.prompt });
  writeJson(LIB, lib);
  log(`imported ${id} → ${rel} (${probeDuration(path.join(LIB_DIR, rel))} s)`);
} else if (cmd === "lyria") {
  // Music beds with Google Lyria 3 Pro through OpenRouter: parallel lanes, each result trimmed,
  // loudness-normalized and filed by mood (same path as a manual Gemini download).
  const args = parseArgs(process.argv.slice(3));
  const spec = readJson(path.join(LIB_DIR, "gemini_music_prompts.json"));
  const lib = readJson(LIB, { version: 1, items: [] });
  const only = args.only ? new Set(String(args.only).split(",")) : null;
  const todo = spec.tracks.filter((t) => (only ? only.has(t.id) : t.status !== "done" && (args.force || !lib.items.some((x) => x.id === t.id))));
  const lanes = Number(args.lanes || 4);
  log(`lyria: ${todo.length} track(s), ${lanes} lane(s)`);
  let spent = 0;
  const failed = [];
  try {
    await pool(todo, lanes, async (t) => {
      const raw = path.join(LIB_DIR, "bgm", "_incoming", `${t.id}.mp3`);
      const prompt = spec.template.replace("{body}", t.prompt);
      const r = await lyriaTrack({ prompt, outPath: raw });
      if (!r.ok) {
        failed.push(t.id);
        return log(`✗ ${t.id}: ${r.reason}`);
      }
      spent += r.cost || 0;
      const rel = `bgm/${t.mood}/${t.id}.mp3`;
      ensureDir(path.join(LIB_DIR, "bgm", t.mood));
      const trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.3,areverse";
      ffmpeg(["-i", raw, "-af", `${trim},${BED_COMP},loudnorm=I=-16:TP=-1.5:LRA=11`, "-ar", "44100", "-b:a", "192k", path.join(LIB_DIR, rel)]);
      const fresh = readJson(LIB, { version: 1, items: [] });
      upsert(fresh, { id: t.id, type: "bgm", file: rel, tags: [...new Set([t.mood, ...t.tags])], mood: t.mood, loop: false, duration: probeDuration(path.join(LIB_DIR, rel)), source: "Lyria 3 Pro via OpenRouter", license: "Google Lyria / OpenRouter terms", prompt });
      writeJson(LIB, fresh);
      t.status = "done";
      writeJson(path.join(LIB_DIR, "gemini_music_prompts.json"), spec);
      log(`✓ ${t.id} (${probeDuration(path.join(LIB_DIR, rel))} s${r.cost != null ? `, $${r.cost}` : ""})`);
    });
  } catch (e) {
    if (e instanceof OpenRouterFatal) {
      console.error(`STOP: OpenRouter ${e.message}`);
      process.exit(6);
    }
    throw e;
  }
  log(`lyria done · spent ~$${spent.toFixed(2)}${failed.length ? ` · failed: ${failed.join(", ")}` : ""}`);
  if (failed.length) process.exit(4);
} else {
  const lib = readJson(LIB, { items: [] });
  for (const x of lib.items) console.log(`${x.type.padEnd(4)} ${x.id.padEnd(22)} ${String(x.duration).padStart(6)}s  [${x.tags.join(", ")}]${x.placeholder ? "  (placeholder)" : ""}`);
}
