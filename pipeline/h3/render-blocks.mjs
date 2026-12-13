// H3 block render cache + patch (owner 2026-10-30/31: after a render a fix is a patch or the block cache, never a blind full
// re-render) — docs/render-patch-cache.md "H3". Every episode file (h3/pNN, built by pipeline/h3/episode.mjs) is cut into blocks
// (pipeline/h3/blocks.mjs: a block per place, edges on whole frames, long places split, card windows apart), each hashed on
// everything its frames read. A render re-plans the blocks on the current build, reuses every cached block (also one that only
// MOVED: a line earlier got longer), renders the rest one by one (the same composition played from the block's first frame,
// segmented capture, GPU lock, ≤ 4 workers), joins them by stream copy with timestamps rebuilt from the frame number, mixes
// the sound ONCE over the whole video (every episode file's <audio>, FFmpeg, sample-exact) and normalises it ONCE (−14 LUFS).
//
//   node pipeline/h3/render-blocks.mjs <EP> render [--dry-run]          (= run.mjs render H3-E###) first render seeds the cache
//   node pipeline/h3/render-blocks.mjs <EP> patch  [--dry-run]          (= run.mjs patch  H3-E###) only after a block render;
//        STOPs (with the full-render time) when an engine / template change touches every block
//   flags: --ignore-global   an engine / template edit that cannot change this episode's pixels (read the diff first): blocks
//                            that differ only by it are reused; the others render on the current engine
//          --adopt-global    blocks that differ ONLY by the global hash are taken as current and re-filed under it (a change
//                            that provably moves no pixel: a hash-definition change, an engine edit checked frame by frame)
//          --force <ids>     also re-render these blocks (block numbers or place ids), e.g. after --ignore-global
//          --workers N (≤ 4) · --keep-old (the previous final kept as <ID>_final.prev.mp4) · --no-cleanup
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { episodeDir, readJson, parseArgs, ensureDir, log, loadConfig, HF_RENDER } from "../lib/common.mjs";
import { acquireGpu } from "../lib/gpu-guard.mjs";
import { measureLoudness, loudnormArgs } from "../lib/loudness.mjs";
import { segmentEnv } from "../lib/segments.mjs";
import { mixProjectAudio } from "../lib/ffmpeg-audio.mjs";
import { loadModel, planBlocks, blockSig, useHashCache, saveHashCache, hashFile } from "./blocks.mjs";
import { MAX_RENDER_WORKERS, renderWorkers } from "../lib/render-workers.mjs";
import { captureBlocks, groupBlocks, measuredStats } from "./block-capture.mjs";
import { resolveFastMode } from "./fast-render.mjs";
import { verifyOutputMp4 } from "./verify-render.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const cmd = args._[1] || "render";
const CFG = loadConfig();
const LUFS = CFG.audio?.final_lufs ?? -14;
const EP = readJson(path.join(dir, "episode.json")).episode_id;
const OUT = ensureDir(path.join(dir, "renders"));
const CACHE = ensureDir(path.join(OUT, ".h3blocks"));
const MAN = path.join(CACHE, "manifest.json");
const FINAL = path.join(OUT, `${EP}_final.mp4`);
const WORKERS = renderWorkers(args.workers);
const fastMode = resolveFastMode({ noFast: Boolean(args["no-fast"]), fast: args.fast });
const FAST = fastMode.enabled;
const ENV = { ...process.env, HF_SEGMENTED_CAPTURE: "true", FFMPEG_PROCESS_TIMEOUT_MS: process.env.FFMPEG_PROCESS_TIMEOUT_MS || "3600000" }; // owner 2026-11-01: segmented only
const DRY = Boolean(args["dry-run"]);
const stop = (code, msg) => { console.error(`STOP: ${msg}`); process.exit(code); };
const run = (c, a, env = ENV) => {
  const r = spawnSync(c, a, { stdio: "inherit", shell: process.platform === "win32" && c === "npx", env });
  if (r.status !== 0) stop(r.status || 1, `${c} ${a.slice(0, 3).join(" ")}… failed (${r.status})`);
};
const probe = (a) => spawnSync("ffprobe", ["-v", "error", ...a], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout || "";
const nframes = (f) => Number(probe(["-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f]).trim());
const mmss = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const q = (p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
if (!["render", "patch"].includes(cmd)) stop(2, `unknown command ${cmd} (render | patch)`);

// ---------------------------------------------------------------- the episode files and their blocks
const H = path.join(dir, "h3");
const chunkIds = fs.existsSync(H) ? fs.readdirSync(H).filter((d) => fs.existsSync(path.join(H, d, "h3_episode.json"))).sort() : [];
if (!chunkIds.length) stop(2, `no compiled episode file in ${H} — run: node pipeline/run.mjs compile ${EP}`);
for (const c of chunkIds) if (!fs.existsSync(path.join(H, c, "video", "index.html"))) stop(2, `${c} is not built — run: node pipeline/run.mjs build ${EP}`);
useHashCache(path.join(CACHE, "filehash.json"));
const barRenderer = FAST && process.env.SBP_H3_CANVAS_BAR !== "0"
  ? hashFile(new URL("./fast-sitbar.js", import.meta.url)) : null;
const man = fs.existsSync(MAN) ? readJson(MAN) : null;
const forced = new Set(String(args.force || "").split(",").map((x) => x.trim()).filter(Boolean));

const fileOf = (h) => path.join(CACHE, `${h}.mp4`);
const chunks = [];
let offF = 0, fps = null;
for (const id of chunkIds) {
  const videoDir = path.join(H, id, "video");
  const M = await loadModel(videoDir);
  if (fps && M.fps !== fps) stop(2, `${id} runs at ${M.fps} fps, the others at ${fps}`);
  fps = M.fps;
  const prev = man?.chunks?.find((c) => c.id === id) || null;
  let global = M.globalHash;
  if (args["ignore-global"] && prev?.global && prev.global !== M.globalHash) global = prev.global;
  // --adopt-global: the cached blocks that differ ONLY by the global hash are taken as showing the current engine / template
  // (linked under their new hash): for a change that provably moves no pixel (a hash-definition change, an engine edit checked
  // frame by frame). Unlike --ignore-global the manifest then records the current global.
  const adopt = Boolean(args["adopt-global"] && prev?.global && prev.global !== M.globalHash);
  const blocks = planBlocks(M).map((b) => ({
    ...b, ...blockSig(M, b.f0, b.f1, { global, barRenderer }),
    ...(adopt ? { alt: blockSig(M, b.f0, b.f1, { global: prev.global, barRenderer }).hash } : {}),
    chunk: id, gf0: offF + b.f0,
  }));
  // under --ignore-global the cached blocks still show the OLD engine: the manifest keeps the old global (as H2 does), so the
  // next patch reports the engine change again instead of taking it as rendered
  const kept = global !== M.globalHash;
  chunks.push({ id, videoDir, M, blocks, prev, offF, globalChanged: Boolean(prev && prev.global !== M.globalHash), global, globalFiles: kept ? prev.globalFiles : M.globalFiles });
  offF += M.frames;
}
const total = offF;
const allBlocks = chunks.flatMap((c) => c.blocks);

/** why a block must render: its signature against the previous render's block of the same place (or the same slot) */
function reason(c, b) {
  const P = c.prev;
  if (!P) return "new (no earlier block render)";
  // the old block that showed the same first place (the same piece of a split place), else the one at the same frame
  const nth = (L, x) => L.filter((y) => y.places?.[0] === x.places[0] && y.f0 < x.f0).length;
  const old = (b.places[0] && P.blocks.find((x) => x.places?.[0] === b.places[0] && nth(P.blocks, x) === nth(c.blocks, b))) || P.blocks.find((x) => x.f0 === b.f0);
  if (!old?.sig) return "new block";
  const A = new Set(old.sig), why = [];
  const changed = b.lines.filter((l) => !A.has(l));
  for (const l of changed) {
    const k = l.split(" ")[0];
    if (k === "global") {
      const was = P.globalFiles || {}, now = c.M.globalFiles;
      const files = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((f) => was[f] !== now[f]);
      why.push(`engine/template (${files.slice(0, 4).join(", ")}${files.length > 4 ? ` +${files.length - 4}` : ""})`);
    } else if (k === "place") {
      const id = l.split(" ")[1], oldL = old.sig.find((x) => x.startsWith(`place ${id} `));
      if (!oldL) { why.push(`place ${id} now in this block`); continue; }
      const [, , st, du, fa, h] = l.split(" "), [, , st0, du0, fa0, h0] = oldL.split(" ");
      if (h !== h0) {
        const was = P.places?.[id]?.files || {}, now = c.M.places[id]?.files || {};
        const files = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((f) => was[f] !== now[f]);
        why.push(`place ${id} (${files.length ? files.join(", ") : "rig models / City Kit"})`);
      }
      if (du !== du0) why.push(`place ${id} length ${du0.slice(4)} → ${du.slice(4)} s`);
      if (st !== st0 || fa !== fa0) why.push(`place ${id} timing in the block`);
    } else if (k === "el") {
      // the same element, content and images, only its span in the block differs → timing, not a changed overlay
      const t = l.split(" "), o = old.sig.find((x) => x.startsWith(`el ${t[1]} `))?.split(" ");
      why.push(o && o[4] === t[4] && o[5] === t[5] ? `overlay ${t[1]} timing` : `overlay ${t[1]}`);
    } else if (k === "tw") why.push(`overlay ${(l.match(/"#([\w-]+)/) || [])[1]}`);
    else if (k === "sitbar") why.push("Situation Bar renderer");
    else if (k === "frame") why.push("block length");
    else if (k === "cap") why.push(`card photo of ${(l.split(" ").find((x) => x.includes("@")) || "?").split("@")[0]}`);
    else why.push(k);
  }
  const B = new Set(b.lines);
  for (const l of old.sig.filter((x) => !B.has(x))) {
    const k = l.split(" ")[0];
    if (k === "sitbar") why.push("Situation Bar renderer");
    else if (k === "el") why.push(`overlay ${l.split(" ")[1]} no longer in the block`);
    else if (k === "cap" && old.sig.filter((x) => x.startsWith("cap ")).length > b.lines.filter((x) => x.startsWith("cap ")).length) why.push("fewer places mounted for card photos");
    else if (k === "place" && !b.lines.some((x) => x.startsWith(`place ${l.split(" ")[1]} `))) why.push(`place ${l.split(" ")[1]} no longer in the block`);
  }
  return [...new Set(why)].join("; ") || "signature differs";
}

const isForced = (b, i) => forced.has(String(i + 1)) || b.places.some((p) => forced.has(p));
const oldAt = new Map((man?.chunks || []).flatMap((c) => c.blocks.map((b) => [b.hash, (c.offF ?? 0) + b.f0])));
for (const [i, b] of allBlocks.entries()) {
  if (b.alt && !fs.existsSync(fileOf(b.hash)) && fs.existsSync(fileOf(b.alt)) && !isForced(b, i)) b.adopted = true;
  b.cached = (fs.existsSync(fileOf(b.hash)) || b.adopted) && !isForced(b, i);
  const was = oldAt.get(b.adopted ? b.alt : b.hash);
  if (b.cached && was != null && was !== b.gf0) b.moved = (b.gf0 - was) / fps;
  if (!b.cached) b.why = isForced(b, i) ? "--force" : reason(chunks.find((c) => c.id === b.chunk), b);
}
const todo = allBlocks.filter((b) => !b.cached);
const secs = todo.reduce((a, b) => a + (b.f1 - b.f0) / fps, 0);
// render speed: measured on this machine by earlier block renders (manifest.stats), else the E046 slice's 2.1 × real time
const st = man?.stats || {};
const rate = st.rate || 2.1, per = st.per_block ?? 25;
const mounts = (blocks) => FAST ? groupBlocks(blocks).length : blocks.length;
const estMin = (s, blocks) => (s * rate + mounts(blocks) * per + 60) / 60;

console.log(`\n${EP} — H3 block render cache: ${chunks.length} episode file(s), ${allBlocks.length} blocks, ${mmss(total / fps)} (${total} frames)`);
for (const [i, b] of allBlocks.entries()) {
  const s = b.gf0 / fps, e = (b.gf0 + b.f1 - b.f0) / fps;
  const status = b.cached ? `cached${b.adopted ? " (--adopt-global)" : ""}${b.moved ? ` (moved ${b.moved > 0 ? "+" : ""}${b.moved.toFixed(3)} s)` : ""}` : `RENDER — ${b.why}`;
  console.log(`  ${String(i + 1).padStart(2)} ${b.chunk} ${mmss(s).padStart(7)} – ${mmss(e).padStart(7)}  ${(b.places.join("+") || "(no place)").padEnd(40)} ${status}`);
}
const hashOf = (x) => createHash("sha1").update(x).digest("hex").slice(0, 16);
const audioKey = hashOf(chunks.map((c) => `${c.id} ${c.M.audioSig}`).join("\n") + `\n${LUFS}`);
const AUDIO = path.join(CACHE, `audio_${audioKey}.m4a`);
const audioCached = fs.existsSync(AUDIO);
console.log(`  sound: ${audioCached ? "cached" : "re-mix (FFmpeg, every episode file) + one −14 LUFS pass"}`);
console.log(`  workers: maximum ${WORKERS} (hard limit ${MAX_RENDER_WORKERS})`);
console.log(`  renderer: ${FAST ? `fast WebCodecs GPU (${fastMode.forced ? "forced" : "default"})` : `HyperFrames (${fastMode.reason})`}`);
console.log(`  to render: ${secs.toFixed(1)} s of ${(total / fps).toFixed(1)} s (${((100 * secs) / (total / fps)).toFixed(1)} %) in ${todo.length} block(s) ≈ ${todo.length ? estMin(secs, todo).toFixed(0) : 0} min${st.rate ? "" : " (speed not measured here yet: 2.1 × real time + 25 s a block)"}\n`);


// ---------------------------------------------------------------- honest refusals (patch)
if (cmd === "patch") {
  if (!man) stop(3, `${EP} has no H3 block render yet (${MAN}) — the first render seeds the cache: node pipeline/run.mjs render ${EP} (≈ ${estMin(total / fps, allBlocks).toFixed(0)} min)`);
  const gl = chunks.filter((c) => c.globalChanged && !args["ignore-global"]);
  if (gl.length && todo.length === allBlocks.length && !args["adopt-global"]) {
    const files = [...new Set(gl.flatMap((c) => { const was = c.prev.globalFiles || {}, now = c.M.globalFiles; return [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((f) => was[f] !== now[f]); }))];
    stop(4, `an engine / template change touches every block (${files.slice(0, 8).join(", ")}${files.length > 8 ? ` +${files.length - 8}` : ""}) — a patch would re-render the whole video.\n` +
      `  Full render: node pipeline/run.mjs render ${EP}  (≈ ${estMin(total / fps, allBlocks).toFixed(0)} min)\n` +
      `  Or, ONLY if this edit cannot change this episode's pixels (read the diff first): node pipeline/run.mjs patch ${EP} --ignore-global [--force <blocks / places that do use it>]`);
  }
  if (!todo.length && audioCached && fs.existsSync(FINAL) && man.final && fs.statSync(FINAL).size === man.final.size) { console.log(`nothing changed — ${FINAL} shows this build`); process.exit(0); }
}
if (DRY) process.exit(0);

for (const b of allBlocks) if (b.adopted) {
  try { fs.linkSync(fileOf(b.alt), fileOf(b.hash)); } catch { fs.copyFileSync(fileOf(b.alt), fileOf(b.hash)); }
  fs.writeFileSync(path.join(CACHE, `${b.hash}.json`), JSON.stringify({ chunk: b.chunk, f0: b.f0, f1: b.f1, places: b.places, sig: b.lines, adoptedFrom: b.alt }, null, 1));
}

// ---------------------------------------------------------------- render the missing blocks
if (todo.length) await acquireGpu(`H3 ${cmd} ${EP} (${todo.length} block${todo.length > 1 ? "s" : ""})`); // owner 2026-11-05: wait, never stop
const t0 = Date.now();
const timings = [];
let completed = 0;
for (const { id, M, videoDir } of chunks) {
  const pending = todo.filter((b) => b.chunk === id);
  if (!pending.length) continue;
  await captureBlocks({
    model: M, blocks: pending, workers: WORKERS, mode: fastMode,
    destination: (b) => path.join(CACHE, `_${b.hash}.mp4`),
    onStart(b, workers) {
      log(`[STEP] block ${completed + 1}/${todo.length}: ${id} ${mmss(b.gf0 / fps)} – ${mmss((b.gf0 + b.f1 - b.f0) / fps)} (${b.f1 - b.f0} frames, ${b.places.join("+") || "no place"}; mounts ${b.mount.join(", ") || "none"}; ${workers} worker(s))`);
    },
    fallback(name, file, frames, workers) {
      const args = ["--yes", HF_RENDER, "render", `"${videoDir}"`, "--composition", name, "-o", `"${file}"`, "--workers", String(workers), "--browser-gpu", "--gpu"];
      const r = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32", env: segmentEnv(ENV, frames, workers) });
      if (r.status !== 0) throw r.error || new Error(`HyperFrames failed (exit ${r.status})`);
    },
    onDone(b, tmp, ms, result) {
      const n = b.f1 - b.f0, got = nframes(tmp);
      if (got !== n) throw new Error(`Block ${id} ${mmss(b.gf0 / fps)} rendered ${got} frames, expected ${n} (${tmp} kept)`);
      fs.renameSync(tmp, fileOf(b.hash));
      fs.writeFileSync(path.join(CACHE, `${b.hash}.json`), JSON.stringify({ chunk: id, f0: b.f0, f1: b.f1, places: b.places, sig: b.lines }, null, 1));
      timings.push({ s: n / fps, ms, mount: result && Math.max(...result.workers.map((w) => w.reused ? 0 : w.mount_s)) });
      completed++;
    },
  });
}

// ---------------------------------------------------------------- the sound: one mix of every episode file, one loudness pass
if (!audioCached) {
  const wavs = [];
  for (const c of chunks) {
    const w = path.join(CACHE, `_mix_${c.id}.wav`);
    try {
      const mx = mixProjectAudio({ srcDir: c.videoDir, totalDuration: c.M.duration, trimDuration: c.M.frames / fps, outWav: w });
      log(`sound ${c.id}: ${mx.tracks} track(s) mixed in ${(mx.mixMs / 1000).toFixed(1)} s`);
    } catch (e) {
      // a feature the direct mix does not reproduce: HyperFrames' own mix (1-fps picture pass) of the full composition
      log(`sound ${c.id}: direct mix refused (${e.message}) — HyperFrames audio pass`);
      const tmpA = path.join(CACHE, `_aud_${c.id}.mp4`);
      await acquireGpu(`H3 ${cmd} ${EP} (sound pass)`);
      run("npx", ["--yes", HF_RENDER, "render", `"${c.videoDir}"`, "-o", `"${tmpA}"`, "--fps", "1", "--quality", "draft", "--workers", "1"]);
      run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", tmpA, "-vn", "-af", "apad", "-t", (c.M.frames / fps).toFixed(6), "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2", w]);
      fs.rmSync(tmpA, { force: true });
    }
    wavs.push(w);
  }
  let master = wavs[0];
  if (wavs.length > 1) {
    master = path.join(CACHE, "_mix_all.wav");
    const list = path.join(CACHE, "_mix.txt");
    fs.writeFileSync(list, wavs.map(q).join("\n") + "\n");
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", master]);
    fs.rmSync(list, { force: true });
  }
  const meas = measureLoudness(master, LUFS);
  const ln = loudnormArgs(meas, LUFS);
  const ai = ln.indexOf("-af");
  ln[ai + 1] = `apad=pad_dur=0.2,${ln[ai + 1]}`; // flush loudnorm's look-ahead, then cut to the last frame (lib/ffmpeg-audio.mjs)
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", master, "-vn", "-t", (total / fps).toFixed(6), ...ln, AUDIO]);
  log(`sound: ${meas.input_i} LUFS → ${LUFS} LUFS (one pass over ${mmss(total / fps)})`);
  for (const w of new Set([...wavs, master])) fs.rmSync(w, { force: true });
}

// ---------------------------------------------------------------- join: stream copy, timestamps rebuilt from the frame number
const list = path.join(CACHE, "_concat.txt"), next = path.join(OUT, `${EP}_final.blocks.mp4`);
fs.writeFileSync(list, ["ffconcat version 1.0", ...allBlocks.flatMap((b) => [q(fileOf(b.hash)), `duration ${((b.f1 - b.f0) / fps).toFixed(6)}`])].join("\n") + "\n");
run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", AUDIO, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-bsf:v", `setts=ts=N/(${fps}*TB)`, "-video_track_timescale", "15360", "-c:a", "copy", "-movflags", "+faststart", next]);
fs.rmSync(list, { force: true });
const nf = nframes(next);
if (nf !== total) stop(6, `the joined video has ${nf} frames, the build ${total} — ${path.basename(FINAL)} left as it was (${next} kept)`);
const md5 = (file, f) => (spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", Math.max(0, f / fps - 0.005).toFixed(6), "-i", file, "-map", "0:v:0", "-frames:v", "2", "-f", "framemd5", "-"], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout || "").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop().trim());
for (const b of allBlocks.slice(1)) {
  const a = md5(next, b.gf0), c = md5(fileOf(b.hash), 0);
  if (a.length !== 2 || a.some((x, i) => x !== c[i])) stop(6, `the join at ${mmss(b.gf0 / fps)} does not show its block's first frames — ${path.basename(FINAL)} left as it was (${next} kept)`);
}
const adur = Number(probe(["-select_streams", "a:0", "-show_entries", "stream=duration", "-of", "csv=p=0", next]).trim());
if (!(Math.abs(adur - total / fps) < 0.05)) stop(6, `the sound is ${adur} s, the picture ${(total / fps).toFixed(3)} s (${next} kept)`);
try {
  verifyOutputMp4(next, { fps, frames: total, expectAudio: true, maxAudioDeltaS: 0.05 });
} catch (e) {
  stop(6, `${e.message} — ${path.basename(FINAL)} left as it was (${next} kept)`);
}
const prevF = path.join(OUT, `${EP}_final.prev.mp4`);
if (fs.existsSync(FINAL)) { fs.rmSync(prevF, { force: true }); try { fs.renameSync(FINAL, prevF); } catch (e) { stop(6, `cannot move ${path.basename(FINAL)} (${e.code}) — the new video is ${next}`); } }
fs.renameSync(next, FINAL);
if (!args["keep-old"]) fs.rmSync(prevF, { force: true });

// ---------------------------------------------------------------- manifest + cache cleanup (keep this set and the one before)
const rendered = timings.reduce((a, t) => a + t.s, 0), took = timings.reduce((a, t) => a + t.ms, 0) / 1000;
const stats = timings.length ? measuredStats(timings, rendered, took, per) : st;
const fst = fs.statSync(FINAL);
const newMan = {
  version: 1, ep: EP, fps, frames: total, updated: new Date().toISOString(), audio: audioKey,
  final: { file: path.basename(FINAL), size: fst.size, mtimeMs: fst.mtimeMs, frames: total },
  stats,
  chunks: chunks.map((c) => ({
    id: c.id, offF: c.offF, frames: c.M.frames, global: c.global, globalFiles: c.globalFiles,
    places: Object.fromEntries(Object.entries(c.M.places).map(([id, p]) => [id, { hash: p.hash, files: p.files }])),
    blocks: c.blocks.map((b) => ({ f0: b.f0, f1: b.f1, hash: b.hash, places: b.places, sig: b.lines })),
  })),
  prev: man ? [...new Set([...(man.chunks || []).flatMap((c) => c.blocks.map((b) => b.hash)), man.audio])] : [],
};
fs.writeFileSync(MAN, JSON.stringify(newMan, null, 1));
if (!args["no-cleanup"]) {
  const keep = new Set(["manifest.json", "filehash.json", `audio_${audioKey}.m4a`, ...newMan.prev.flatMap((h) => [`${h}.mp4`, `${h}.json`, `audio_${h}.m4a`]), ...allBlocks.flatMap((b) => [`${b.hash}.mp4`, `${b.hash}.json`])]);
  for (const f of fs.readdirSync(CACHE)) if (!keep.has(f)) fs.rmSync(path.join(CACHE, f), { force: true, recursive: true });
}
saveHashCache();
const meas = measureLoudness(FINAL, LUFS);
console.log(`\nH3 ${cmd}: ${todo.length}/${allBlocks.length} block(s) rendered (${secs.toFixed(1)} s of picture)${audioCached ? "" : " + sound re-mixed"} in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
console.log(`  ${FINAL}\n  ${mmss(total / fps)} · ${total} frames · ${meas.input_i} LUFS (true peak ${meas.input_tp} dBTP)`);
