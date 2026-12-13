// Block render cache (owner 2026-10-31: "mark every scene so a fix re-renders only that scene and splices it in").
// The final video is kept as ~90 s blocks in renders/.chunks/<kind>/, each a separately encoded mp4 named by the content
// hash of its time window (lib/chunk-hash.mjs: every time relative to the block start). A render re-plans the blocks on the
// current build, reuses every block whose hash is cached (also when it only MOVED in time: a pause or line added earlier),
// renders the missing ones one by one (a trimmed copy of the project, same settings as the full render), joins them by
// stream copy and lays the soundtrack over it (cached by the sound's own hash; else an audio-only pass + −14 LUFS).
// Block edges sit at shot cuts or anchors inside shots, stored as { shot, off } so they move with the story.
//
//   node pipeline/render-chunks.mjs <EP> seed   [--clean] [--block 90]   cut the existing final (it must show the current
//                                                build) at its keyframes into blocks: the cache starts full
//   node pipeline/render-chunks.mjs <EP> render [--clean] [--dry-run] [--keep-old] [--ignore-global] [--only-blocks 5,6] [--force-blocks 10,11]   re-render only the
//                                                changed blocks (--ignore-global: an engine edit this episode does not use;
//                                                --only-blocks: keep cached mp4s for all other blocks with identical [f0,f1])
//        [--remote [--remote-workers 4]]          render those blocks on the rented PC (pipeline/remote/remote-blocks.mjs);
//                                                sound + join stay here
//        [--ffmpeg-audio]                         opt-in direct FFmpeg audio mix (skips Chrome 1-fps audio pass; default = HyperFrames)
//   (= node pipeline/run.mjs chunks <EP> seed|render …; render.mjs uses it automatically when a cache exists)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { requireH2, episodeDir, loadConfig, readJson, parseArgs, ensureDir, log, HF_RENDER } from "./lib/common.mjs";
import { fingerprint, readState, writeState, diffStates, mmss } from "./lib/render-state.mjs";
import { measureLoudness, loudnormArgs } from "./lib/loudness.mjs";
import { buildModel, blockHash, sigMatch } from "./lib/chunk-hash.mjs";
import { makeTrimmer } from "./lib/trim-comp.mjs";
import { renderWorkers } from "./lib/render-workers.mjs";
import { acquireGpu } from "./lib/gpu-guard.mjs";
import { segmentEnv, workersOf } from "./lib/segments.mjs";
import { renderBlocksRemote } from "./remote/remote-blocks.mjs";
import { mixProjectAudio } from "./lib/ffmpeg-audio.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
requireH2(dir);
const cmd = args._[1] || "render";
const CFG = loadConfig();
const EP = readJson(path.join(dir, "episode.json")).episode_id;
const kind = args.clean ? "clean" : "final";
const SRC = path.join(dir, args.clean ? "video_clean" : "video");
const out = ensureDir(path.join(dir, "renders"));
const CACHE = ensureDir(path.join(out, ".chunks", kind));
const MAN = path.join(CACHE, "manifest.json");
const final = path.join(out, `${EP}_${kind}.mp4`);
const TARGET = Number(args.block || 90), MIN = 25, MAX = 160;
const ENV = { ...process.env, FFMPEG_PROCESS_TIMEOUT_MS: process.env.FFMPEG_PROCESS_TIMEOUT_MS || "3600000", HF_SEGMENTED_CAPTURE: "true" }; // segmented capture always (owner 2026-11-01)
const stop = (code, msg) => { console.error(`STOP: ${msg}`); process.exit(code); };
const run = (c, a, env = ENV) => {
  log(`$ ${c} ${a.join(" ")}`);
  const r = spawnSync(c, a, { stdio: "inherit", shell: process.platform === "win32" && c === "npx", env });
  if (r.status !== 0) stop(r.status || 1, `${c} failed (${r.status})`);
};
const probe = (a) => spawnSync("ffprobe", ["-v", "error", ...a], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout;
const nframes = (f) => Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", f]).trim());
if (!fs.existsSync(path.join(SRC, "index.html"))) stop(2, `${SRC} has no index.html — run \`node pipeline/run.mjs build ${EP}\` first.`);

const M = buildModel(SRC);
const fps = M.fps, total = M.frames;
const shots = readJson(path.join(dir, "shots.json")).shots.map((s) => ({ id: s.id, start: s.start, end: s.end })).sort((a, b) => a.start - b.start);
const byId = new Map(shots.map((s) => [s.id, s]));
// a block may not start inside a main-level clip (fade in / out): trimmed() shifts those, never cuts them
const inMain = (t) => M.mainElems.some(([a, b]) => t > a + 1e-6 && t < b - 1e-6);
const anchorOf = (f) => { const t = f / fps, s = [...shots].reverse().find((x) => x.start <= t + 1e-6) || shots[0]; return { shot: s.id, off: +(t - s.start).toFixed(6) }; };
const frameOf = (a) => { const s = byId.get(a.shot); return s ? Math.round((s.start + a.off) * fps) : null; };

/** Block edges (frames) for the current build from the manifest's anchors; long blocks split at the shot cut nearest the middle */
function plan(anchors) {
  let edges = [0];
  const exact = new Map(); // edge frame → exact anchor time (blockHash t0)
  const src = new Map(); // edge frame → the anchor it came from (saved back unchanged by writeMan)
  for (const a of anchors || []) { const f = frameOf(a); if (f != null && f > 0 && f < total && !inMain(f / fps)) { edges.push(f); if (!exact.has(f)) { exact.set(f, byId.get(a.shot).start + a.off); src.set(f, a); } } }
  edges = [...new Set(edges)].sort((a, b) => a - b);
  edges = edges.filter((f, i) => i === 0 || f - edges[i - 1] >= MIN * fps);
  if (total - edges[edges.length - 1] < MIN * fps && edges.length > 1) edges.pop();
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i], b = edges[i + 1] ?? total;
    if (b - a <= MAX * fps) continue;
    const want = a + Math.min(TARGET * fps, (b - a) / 2), cuts = shots.map((s) => Math.round(s.start * fps)).filter((f) => f > a + MIN * fps && f < b - MIN * fps && !inMain(f / fps));
    if (!cuts.length) continue;
    const cf = cuts.reduce((x, y) => (Math.abs(y - want) < Math.abs(x - want) ? y : x));
    if (!exact.has(cf)) { const s = shots.find((s) => Math.round(s.start * fps) === cf); exact.set(cf, s.start); src.set(cf, { shot: s.id, off: 0 }); }
    edges.splice(i + 1, 0, cf);
  }
  return edges.map((f0, i) => ({ f0, f1: edges[i + 1] ?? total, t0: exact.get(f0), anchor: src.get(f0) }));
}
const fileOf = (h) => path.join(CACHE, `${h}.mp4`);
const audioOf = (h) => path.join(CACHE, `audio_${h}.m4a`);
const sigOf = (h) => path.join(CACHE, `${h}.sig.txt`);
const writeSig = (h, lines) => { try { fs.writeFileSync(sigOf(h), lines.join("\n")); } catch { /* the sig only helps the fuzzy match */ } };
const readMan = () => (fs.existsSync(MAN) ? readJson(MAN) : null);
function writeMan(blocks, extra = {}) {
  const prev = readMan();
  const man = { version: 1, ep: EP, kind, fps, frames: total, updated: new Date().toISOString(), anchors: blocks.slice(1).map((b) => b.anchor || anchorOf(b.f0)), // H2-E034 2026-11-13: keep the EXACT anchor the block was hashed with — re-deriving it from the frame-rounded f0 moved every block's relative times by up to ½ frame, so the next render re-rendered all of them
    blocks: blocks.map((b) => ({ f0: b.f0, f1: b.f1, hash: b.hash })), audio: M.audio, global: M.global, prev: prev ? [...new Set([...(prev.blocks || []).map((b) => b.hash), prev.audio])] : [], ...extra };
  fs.writeFileSync(MAN, JSON.stringify(man, null, 1));
  // keep the current and the previous set (one step back), drop the rest
  const keep = new Set([...man.blocks.map((b) => `${b.hash}.mp4`), ...man.prev.map((h) => `${h}.mp4`), ...man.blocks.map((b) => `${b.hash}.sig.txt`), ...man.prev.map((h) => `${h}.sig.txt`), `audio_${man.audio}.m4a`, ...man.prev.map((h) => `audio_${h}.m4a`), "manifest.json"]);
  // recursive: a killed HyperFrames render leaves a `._<hash>.hf-transaction-*` FOLDER here (H2-E034 2026-11-13: EISDIR after the join)
  for (const f of fs.readdirSync(CACHE)) if (!keep.has(f) && !f.startsWith("_")) fs.rmSync(path.join(CACHE, f), { force: true, recursive: true });
  return man;
}

// ---------------------------------------------------------------- seed: cut the existing final into blocks
if (cmd === "seed") {
  if (!fs.existsSync(final)) stop(2, `${final} does not exist — render first`);
  const st = readState(out, kind);
  if (!st) stop(3, `no render state for ${kind} — the final may not show this build; a full render seeds the cache by itself`);
  const fst = fs.statSync(final);
  if ((fst.size !== st.output?.size || Math.abs(fst.mtimeMs - st.output?.mtimeMs) > 2000) && !args.force) stop(3, `${path.basename(final)} changed after its state was saved — --force if it shows the current build`);
  const D = diffStates(st, fingerprint(SRC, dir), { shots: [] });
  const envOnly = D.spans.every((x) => x[2] === "narration level (talking mouths)");
  if ((D.moved.length || !envOnly || D.audio) && !args.force) stop(3, `the build differs from the render (${[...D.moved, ...new Set(D.spans.map((x) => x[2]))].slice(0, 4).join("; ") || "sound"}) — patch first, then seed`);
  if (nframes(final) !== total) stop(3, `${path.basename(final)} has ${nframes(final)} frames, the build ${total}`);
  // edges: the final's keyframes nearest every TARGET s (the pieces are cut by stream copy), never inside a fade
  const kf = probe(["-select_streams", "v:0", "-skip_frame", "nokey", "-show_entries", "frame=pts_time", "-of", "csv=p=0", final]).split(/\r?\n/).filter(Boolean).map((x) => Math.round(Number(x) * fps));
  const edges = [0];
  for (let t = TARGET * fps; t < total - MIN * fps; t += TARGET * fps) {
    const k = kf.filter((f) => f > edges[edges.length - 1] + MIN * fps && !inMain(f / fps)).reduce((x, y) => (Math.abs(y - t) < Math.abs(x - t) ? y : x), Infinity);
    if (Number.isFinite(k) && total - k >= MIN * fps) edges.push(k);
  }
  const blocks = edges.map((f0, i) => ({ f0, f1: edges[i + 1] ?? total }));
  const tmp = ensureDir(path.join(CACHE, "_seed"));
  log(`seed: ${blocks.length} blocks from ${path.basename(final)} (keyframes, ~${TARGET} s)`);
  if (edges.length === 1) {
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", final, "-map", "0:v:0", "-c", "copy", path.join(tmp, "p000.mp4")]);
  } else {
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", final, "-map", "0:v:0", "-c", "copy", "-f", "segment", "-segment_frames", edges.slice(1).join(","), "-reset_timestamps", "1", path.join(tmp, "p%03d.mp4")]);
  }
  for (const [i, b] of blocks.entries()) {
    const p = path.join(tmp, `p${String(i).padStart(3, "0")}.mp4`), n = nframes(p);
    if (n !== b.f1 - b.f0) stop(6, `seed piece ${i} has ${n} frames, expected ${b.f1 - b.f0}`);
    const sig = [];
    b.hash = blockHash(M, b.f0, b.f1, b.t0, sig);
    fs.renameSync(p, fileOf(b.hash));
    writeSig(b.hash, sig);
  }
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", final, "-vn", "-c:a", "copy", audioOf(M.audio)]);
  fs.rmSync(tmp, { recursive: true, force: true });
  writeMan(blocks, { seeded: path.basename(final) });
  log(`seed done: ${blocks.map((b) => `${mmss(b.f0 / fps)}`).join(" · ")} → ${CACHE}`);
  process.exit(0);
}

// ---------------------------------------------------------------- render: only the blocks the cache lacks
if (cmd !== "render") stop(2, `unknown command ${cmd} (seed | render)`);
if (!args["dry-run"] && !args["skip-qa"] && fs.existsSync(path.join(dir, "h2", "cast.json"))) {
  const cast = readJson(path.join(dir, "h2", "cast.json"), {});
  if (cast.gate || args.gate) {
    const { evaluateH2Gate, formatH2GateSummary } = await import("./h2/h2-gate.mjs");
    const g = evaluateH2Gate(dir);
    if (!g.ok) {
      for (const l of formatH2GateSummary(EP, g)) console.error(l);
      stop(3, `H2 pre-render gate failed — fix the issues above or record inspected waivers via \`node pipeline/run.mjs h2-gate ${EP} --waive ... --reason "..."\` (or --skip-qa for a test render)`);
    }
    log(`h2-gate: OK (${g.presentReports.length} reports${g.waived.length ? `, ${g.waived.length} waived` : ""})`);
  } else {
    log(`h2-gate: skipped (legacy episode without cast.gate — pass --gate to enforce)`);
  }
}
const man = readMan();
// --ignore-global: an engine/cast edit that cannot touch this episode (e.g. a new stage.js feature it does not use) keeps
// the cached blocks — they hash with the global of the cached set, the blocks that DO change render on the new engine
if (args["ignore-global"]) {
  if (!man?.global) stop(2, "--ignore-global: the manifest has no global hash (seeded before 2026-11-01)");
  if (man.global !== M.global) log(`--ignore-global: engine/globals changed (${M.global} → kept ${man.global}); unchanged blocks are reused`);
  M.global = man.global;
}
const blocks = plan(man?.anchors);
// --force-blocks 10,11 (H2-E037 2026-11-30): render these blocks even when cached — an engine fix that only they show (a prop redraw)
// while --ignore-global keeps every other block; the new file replaces the cached one under the same hash.
const forceBlocks = args["force-blocks"] ? new Set(String(args["force-blocks"]).split(",").map((x) => Number(x.trim())).filter(Boolean)) : null;
const onlyBlocks = args["only-blocks"] ? new Set(String(args["only-blocks"]).split(",").map((x) => Number(x.trim())).filter(Boolean)) : null;
// When --only-blocks is used after a timing shift (e.g. trimming Block 1), a ±1 frame rounding flip on an untouched anchor
// splits a pair of unchanged blocks into (len+1, len-1). Snap that internal boundary back by ±1 frame so BOTH cached MP4s match
// their exact frame counts with zero total-frame drift.
if (onlyBlocks && man?.blocks && man.blocks.length === blocks.length) {
  for (let i = 0; i < blocks.length - 1; i++) {
    if (onlyBlocks.has(i + 1) || onlyBlocks.has(i + 2)) continue;
    const d0 = (blocks[i].f1 - blocks[i].f0) - (man.blocks[i].f1 - man.blocks[i].f0);
    const d1 = (blocks[i + 1].f1 - blocks[i + 1].f0) - (man.blocks[i + 1].f1 - man.blocks[i + 1].f0);
    if (Math.abs(d0) === 1 && d0 === -d1) {
      blocks[i].f1 -= d0;
      blocks[i + 1].f0 -= d0;
    }
  }
}
// exact hash first; else a cached block whose signature differs only by timeline rounding (sigMatch, ±4 ms) — linked in
const sigs = fs.existsSync(CACHE) ? fs.readdirSync(CACHE).filter((f) => f.endsWith(".sig.txt")).map((f) => ({ h: f.slice(0, -8), lines: fs.readFileSync(path.join(CACHE, f), "utf8").split("\n") })).filter((x) => fs.existsSync(fileOf(x.h))) : [];
for (const [bi, b] of blocks.entries()) {
  b.sig = [];
  b.hash = blockHash(M, b.f0, b.f1, b.t0, b.sig);
  b.cached = fs.existsSync(fileOf(b.hash));
  if (!b.cached) { const m = sigs.find((x) => sigMatch(x.lines, b.sig)); if (m) { b.cached = true; b.from = m.h; } }
  // H2-E019 2026-11-19 (owner: "the system re-renders only what I fixed"): a shared TEMPLATE edit by another session (build.mjs /
  // overlays.mjs CSS — e.g. the H2-SP01 machine-HUD rules) changes every composition's static hash ("comp seg …"), so every block
  // missed although no pixel of this episode moved. The template is global like the engine: under --ignore-global a block whose
  // signature matches once its "comp …" lines are dropped (every timed element, tween, stage shot, plate and voice line equal) is reused.
  if (!b.cached && args["ignore-global"]) { const strip = (L) => L.filter((l) => !/^comp /.test(l)); const m = sigs.find((x) => sigMatch(strip(x.lines), strip(b.sig))); if (m) { b.cached = true; b.from = m.h; b.tpl = true; } }
  // --only-blocks: when fixing a targeted scene, reuse the previous rendered mp4 for every other block with matching duration
  if (!b.cached && onlyBlocks && !onlyBlocks.has(bi + 1)) {
    const prev = (man?.blocks?.[bi] && (man.blocks[bi].f1 - man.blocks[bi].f0) === (b.f1 - b.f0) && fs.existsSync(fileOf(man.blocks[bi].hash)))
      ? man.blocks[bi]
      : man?.blocks?.find((p) => p.f0 === b.f0 && p.f1 === b.f1 && fs.existsSync(fileOf(p.hash)));
    if (prev) { b.cached = true; b.hash = prev.hash; b.keptPrev = true; }
  }
  if (forceBlocks && forceBlocks.has(bi + 1)) { b.cached = false; b.from = undefined; b.tpl = false; b.keptPrev = false; b.forced = true; }
}
const todo = blocks.filter((b) => !b.cached), audioCached = fs.existsSync(audioOf(M.audio));
const useFfmpegAudio = !!args["ffmpeg-audio"]; // opt-in direct FFmpeg audio mix (2026-11-30 P1-6); HyperFrames 1-fps remains default
console.log(`\n${EP} ${kind} — ${blocks.length} blocks, ${mmss(total / fps)} (${total} frames)`);
for (const [i, b] of blocks.entries()) console.log(`  ${String(i + 1).padStart(2)} ${mmss(b.f0 / fps)} – ${mmss(b.f1 / fps)}  ${b.cached ? (b.keptPrev ? "cached (--only-blocks)" : b.tpl ? "cached (template edit ignored)" : b.from ? "cached (≈ timing)" : "cached") : "RENDER"}`);
const secs = todo.reduce((a, b) => a + (b.f1 - b.f0) / fps, 0);
console.log(`  sound: ${audioCached ? "cached" : useFfmpegAudio ? "re-mix (FFmpeg direct --ffmpeg-audio + loudness)" : "re-mix (audio-only pass + loudness)"}\n  to render: ${secs.toFixed(1)} s of ${(total / fps).toFixed(0)} s (${((100 * secs) / (total / fps)).toFixed(1)} %)\n`);
if (args["dry-run"]) process.exit(0);
for (const b of blocks) if (b.from && !fs.existsSync(fileOf(b.hash))) { try { fs.linkSync(fileOf(b.from), fileOf(b.hash)); } catch { fs.copyFileSync(fileOf(b.from), fileOf(b.hash)); } writeSig(b.hash, b.sig); }

// owner rule: one GPU job at a time, machine-wide — wait (owner 2026-11-05: never STOP) for a running render / voice
const needGpuForAudio = !audioCached && !useFfmpegAudio;
if (args.remote ? needGpuForAudio && !todo.length : todo.length || needGpuForAudio) await acquireGpu(`render ${EP} ${kind} (blocks)`); // --remote: the home GPU is needed only for the HF sound pass (taken below)

const st = readState(out, kind);
const flags = ["--quality", st?.render?.quality || CFG.video.render_quality, "--workers", String(renderWorkers(args.workers)), ...((st?.render?.gpu ?? true) ? ["--gpu"] : [])];
const T = makeTrimmer(SRC, "_chunk_");
process.on("exit", () => T.cleanup());
const t0 = Date.now();
if (args.remote && todo.length) {
  const rb = todo.map((b, i) => { const name = `_chunk_${i}.html`; T.comp(name, T.trimmed(b.f0 / fps, (b.f1 - b.f0) / fps, false, `b${i}_`)); return { ...b, i: blocks.indexOf(b), name }; });
  const qi = flags.indexOf("--quality");
  try {
    await renderBlocksRemote({
      EP, SRC, blocks: rb, fps, quality: flags[qi + 1], gpu: flags.includes("--gpu"), workers: renderWorkers(args["remote-workers"] ?? args.workers),
      hf: HF_RENDER, nframes, dlDir: CACHE,
      store: (b, file) => { fs.renameSync(file, fileOf(b.hash)); writeSig(b.hash, b.sig); },
    });
  } catch (e) { stop(7, `remote render: ${e.message} — blocks already back stay cached; run again to finish`); }
  if (needGpuForAudio) await acquireGpu(`render ${EP} ${kind} (sound pass after remote blocks)`);
}
for (const [i, b] of (args.remote ? [] : todo).entries()) {
  const name = `_chunk_${i}.html`, tmpf = path.join(CACHE, `_${b.hash}.mp4`);
  T.comp(name, T.trimmed(b.f0 / fps, (b.f1 - b.f0) / fps, false, `b${i}_`));
  log(`block ${i + 1}/${todo.length}: ${mmss(b.f0 / fps)} – ${mmss(b.f1 / fps)} (${b.f1 - b.f0} frames)`);
  run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", name, "-o", `"${tmpf}"`, ...flags], segmentEnv(ENV, b.f1 - b.f0, workersOf(flags))); // one segment per worker (2026-11-19)
  const n = nframes(tmpf);
  if (n !== b.f1 - b.f0) stop(6, `block ${mmss(b.f0 / fps)} rendered ${n} frames, expected ${b.f1 - b.f0}`);
  fs.renameSync(tmpf, fileOf(b.hash));
  writeSig(b.hash, b.sig);
}
if (!audioCached) {
  if (useFfmpegAudio) {
    log("sound: direct FFmpeg audio mix (--ffmpeg-audio, skipping Chrome 1-fps pass)");
    const mx = mixProjectAudio({
      srcDir: SRC,
      totalDuration: M.duration,
      trimDuration: total / fps,
      outM4a: audioOf(M.audio),
      targetLufs: CFG.audio.final_lufs,
    });
    log(`ffmpeg-audio: ${mx.tracks} track(s), mix ${(mx.mixMs / 1000).toFixed(1)}s, loudness ${mx.meas.input_i} LUFS → ${CFG.audio.final_lufs} LUFS (${(mx.loudnormMs / 1000).toFixed(1)}s)`);
  } else {
    const araw = path.join(CACHE, "_audio_raw.mp4");
    T.comp("_chunk_audio.html", T.trimmed(0, M.duration, true));
    log("sound: audio-only pass of the full timeline (1 fps picture)");
    run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", "_chunk_audio.html", "-o", `"${araw}"`, "--fps", "1", "--quality", "draft", "--workers", "1"]);
    const meas = measureLoudness(araw, CFG.audio.final_lufs);
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", araw, "-vn", "-t", (total / fps).toFixed(6), ...loudnormArgs(meas, CFG.audio.final_lufs), audioOf(M.audio)]);
    fs.rmSync(araw, { force: true });
    log(`loudness ${meas.input_i} LUFS → ${CFG.audio.final_lufs} LUFS`);
  }
}

// join: stream copy, timestamps rebuilt from the frame number
const q = (p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
const list = path.join(CACHE, "_concat.txt"), next = path.join(out, `${EP}_${kind}.chunking.mp4`);
fs.writeFileSync(list, ["ffconcat version 1.0", ...blocks.flatMap((b) => [q(fileOf(b.hash)), `duration ${((b.f1 - b.f0) / fps).toFixed(6)}`])].join("\n") + "\n");
run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", audioOf(M.audio), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-bsf:v", `setts=ts=N/(${fps}*TB)`, "-video_track_timescale", "15360", "-c:a", "copy", "-movflags", "+faststart", next]);
fs.rmSync(list, { force: true });
const nf = nframes(next);
if (nf !== total) stop(6, `the joined video has ${nf} frames, the build ${total} — ${path.basename(final)} left as it was (${next} kept)`);
const md5 = (file, f) => (spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", Math.max(0, f / fps - 0.005).toFixed(6), "-i", file, "-map", "0:v:0", "-frames:v", "2", "-f", "framemd5", "-"], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout || "").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop().trim());
for (const b of blocks.slice(1)) {
  const a = md5(next, b.f0), c = md5(fileOf(b.hash), 0);
  if (a.length !== 2 || a.some((x, i) => x !== c[i])) stop(6, `the join at ${mmss(b.f0 / fps)} does not show its block's first frames — ${path.basename(final)} left as it was (${next} kept)`);
}
const prevF = path.join(out, `${EP}_${kind}.prechunk.mp4`);
if (fs.existsSync(final)) { fs.rmSync(prevF, { force: true }); try { fs.renameSync(final, prevF); } catch (e) { stop(6, `cannot move ${path.basename(final)} (${e.code}) — the new video is ${next}`); } }
fs.renameSync(next, final);
if (!args["keep-old"]) fs.rmSync(prevF, { force: true });
writeState(out, kind, fingerprint(SRC, dir), final, { render: st?.render || { quality: CFG.video.render_quality, gpu: true }, chunks: true });
writeMan(blocks);
log(`chunks: ${todo.length}/${blocks.length} block(s) rendered (${secs.toFixed(1)} s)${audioCached ? "" : " + sound re-mixed"} in ${((Date.now() - t0) / 60000).toFixed(1)} min → ${final}`);
// post-render MP4 QC (2026-11-30 P1-3, read-only, report-only: never blocks render or re-encodes final)
if (kind === "final" && !args["no-qc"]) {
  const rQc = spawnSync("node", [fileURLToPath(new URL("./qc-mp4.mjs", import.meta.url)), dir, "--json"], { stdio: "inherit" });
  if (rQc.status !== 0) log(`! qc-mp4 reported status ${rQc.status} (non-blocking)`);
}
