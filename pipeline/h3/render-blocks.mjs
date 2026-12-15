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
//          --max-blocks N    finish up to N pending picture blocks, then pause before assembly if more remain
//          --verify-cache    rehash inputs and cached output bytes even if file timestamps match
//          --workers N (≤ 4) · --keep-old (the previous final kept as <ID>_final.prev.mp4) · --no-cleanup
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readRecord, saveRecord, recordBlock, deliveryKey, sameDelivery, fingerprint, publishFilm } from "./production-cache.mjs";
import { audioPlan, mixParts } from "./production-audio.mjs";
import { adoptBlocks, inspectBlocks, pruneCache } from "./production-plan.mjs";
import { blockLimit, checkpoint, claimEpisode, diskPlan, event } from "./production-run.mjs";
import { episodeDir, readJson, parseArgs, ensureDir, loadConfig, HF_RENDER } from "../lib/common.mjs";
import { acquireGpu } from "../lib/gpu-guard.mjs";
import { segmentEnv } from "../lib/segments.mjs";
import { loadModel, planBlocks, blockSig, useHashCache, saveHashCache, hashFile } from "./blocks.mjs";
import { MAX_RENDER_WORKERS, renderWorkers } from "../lib/render-workers.mjs";
import { captureBlocks, groupBlocks, measuredStats } from "./block-capture.mjs";
import { resolveFastMode } from "./fast-render.mjs";
import { currentScan, inspectOutput } from "./film-output.mjs";
import { verifyOutputMp4 } from "./verify-render.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const cmd = args._[1] || "render";
const CFG = loadConfig();
const LUFS = CFG.audio?.final_lufs ?? -14;
const EP = readJson(path.join(dir, "episode.json")).episode_id;
const OUT = path.join(dir, "renders");
const CACHE = path.join(OUT, ".h3blocks");
const MAN = path.join(CACHE, "manifest.json");
const FINAL = path.join(OUT, `${EP}_final.mp4`);
const WORKERS = renderWorkers(args.workers);
const fastMode = resolveFastMode({ noFast: Boolean(args["no-fast"]), fast: args.fast });
const FAST = fastMode.enabled;
const ENV = { ...process.env, HF_SEGMENTED_CAPTURE: "true", FFMPEG_PROCESS_TIMEOUT_MS: process.env.FFMPEG_PROCESS_TIMEOUT_MS || "3600000" }; // owner 2026-11-01: segmented only
const DRY = Boolean(args["dry-run"]);
const VERIFY = Boolean(args["verify-cache"]);
const limit = blockLimit(args["max-blocks"]);
if (limit !== Infinity && args.force) throw new Error("--force cannot be combined with --max-blocks. Run a targeted patch instead.");
const stop = (code, msg) => { event("ERROR", cmd, msg); process.exit(code); };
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
if (!DRY) {
  await claimEpisode(dir);
  ensureDir(CACHE);
}
useHashCache(path.join(CACHE, "filehash.json"), { refresh: VERIFY });
const barRenderer = FAST && process.env.SBP_H3_CANVAS_BAR !== "0"
  ? hashFile(new URL("./fast-sitbar.js", import.meta.url)) : null;
const man = readRecord(MAN);
if (man && (man.ep !== EP || man.version !== 1 || !Array.isArray(man.chunks) || man.chunks.some(c => !Array.isArray(c?.blocks))))
  stop(3, "Unrecognized or mismatched block manifest: " + MAN);
if (!man && fs.existsSync(MAN)) event("WARN", "cache", "Unreadable manifest. Run render to recover from valid block records.");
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
    ...(adopt ? { alt: blockSig(M, b.f0, b.f1, { global: prev.global, barRenderer }) } : {}),
    chunk: id, gf0: offF + b.f0,
  }));
  // under --ignore-global the cached blocks still show the OLD engine: the manifest keeps the old global (as H2 does), so the
  // next patch reports the engine change again instead of taking it as rendered
  const kept = global !== M.globalHash;
  chunks.push({ id, videoDir, M, blocks, prev, offF, globalChanged: Boolean(prev && prev.global !== M.globalHash), global, globalFiles: kept ? prev.globalFiles : M.globalFiles });
  offF += M.frames;
}
const total = offF;
const allBlocks = inspectBlocks(chunks, CACHE, { forced, man, verify: VERIFY, dry: DRY });
if (!Number.isSafeInteger(total) || total < 1 || !allBlocks.length) stop(2, "No frames to render");
const todo = allBlocks.filter((b) => !b.cached);
const secs = todo.reduce((a, b) => a + (b.f1 - b.f0) / fps, 0);
// render speed: measured on this machine by earlier block renders (manifest.stats), else the E046 slice's 2.1 × real time
const st = man?.stats || {};
const rate = st.rate || 2.1, per = st.per_block ?? 25;
const mounts = (blocks) => FAST ? groupBlocks(blocks).length : blocks.length;
const estMin = (s, blocks) => (s * rate + mounts(blocks) * per + 60) / 60;

event("INFO", "start", `${EP} — H3 block render cache: ${chunks.length} episode file(s), ${allBlocks.length} blocks, ${mmss(total / fps)} (${total} frames)`);
for (const [i, b] of allBlocks.entries()) {
  const s = b.gf0 / fps, e = (b.gf0 + b.f1 - b.f0) / fps;
  const status = b.cached ? `cached${b.adopted ? " (--adopt-global)" : ""}${b.moved ? ` (moved ${b.moved > 0 ? "+" : ""}${b.moved.toFixed(3)} s)` : ""}` : `RENDER — ${b.why}`;
  event(b.cached ? "INFO" : "STEP", "plan", `${String(i + 1).padStart(2)} ${b.chunk} ${mmss(s).padStart(7)} – ${mmss(e).padStart(7)}  ${(b.places.join("+") || "(no place)").padEnd(40)} ${status}`);
}
const audio = audioPlan(CACHE, chunks, LUFS, VERIFY);
const { key: audioKey, file: AUDIO } = audio;
const audioCached = !!audio.hit;
const countPCM = audio.parts.filter(p => p.hit).length;
const batch = todo.slice(0,limit);
const key = deliveryKey(allBlocks, audio.hit?.proof);
const reuse = !todo.length && !allBlocks.some(b => b.adopted) && sameDelivery(man, FINAL, key, VERIFY);
const disk = fs.statfsSync(dir);
const free = disk.bavail * disk.bsize;
const estimate = reuse ? 0 : diskPlan({total,fps,pending:Math.round(secs * fps),parts:audio.parts,masterCached:audioCached,previous:man,keepOld:args["keep-old"]});
const gib = n => (n / 2**30).toFixed(2);
event(estimate>free?"WARN":"INFO","plan",`${EP} · ${cmd} · ${DRY?"dry-run":"local"} · ${batch.length}/${todo.length} pending blocks this run · disk estimate ${gib(estimate)} GiB, free ${gib(free)} GiB`);
event("INFO","cache",`master=${audioCached?"cached":"mix"} PCM=${countPCM}/${chunks.length} · final=${reuse?"unchanged":"assemble"} · verify=${VERIFY?"full":"on change"}`);
event("INFO", "workers", `max=${WORKERS}/${MAX_RENDER_WORKERS} · ${FAST ? "WebCodecs GPU" : "HyperFrames"} · profiles=0`);
const batchSeconds = batch.reduce((s,b) => s + (b.f1-b.f0)/fps, 0);
const minutes = batch.length ? estMin(batchSeconds,batch).toFixed(1) : 0;
event("INFO", "estimate", `${batchSeconds.toFixed(1)} s of picture this run · ${secs.toFixed(1)} s pending · ≈ ${minutes} min${st.rate ? "" : " (estimated rate)"}`);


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
}
if (DRY) {
  event("OK", "dry-run", `total=${allBlocks.length} cached=${allBlocks.length-todo.length} pending=${todo.length} · no media written`);
  process.exit(0);
}
const job = checkpoint({out:OUT,ep:EP,cmd,blocks:allBlocks,audio,workers:WORKERS,fps,mode:FAST?"WebCodecs":"HyperFrames",estimate,free});
job.update("planned");
if (reuse) {
  for (const c of chunks) c.M.assertCurrent();
  const qa = currentScan(FINAL) ?? await inspectOutput(FINAL,{targetLufs:LUFS,mix:audio.hit.mix});
  if(qa.status==="incomplete")stop(6,"QA incomplete, retry render");
  job.finish("complete",{delivery:key,qa:qa.status,final:FINAL,unchanged:true});
  process.exit(0);
}
adoptBlocks(CACHE,allBlocks);

// ---------------------------------------------------------------- render the missing blocks
if (todo.length) await acquireGpu(`H3 ${cmd} ${EP} (${todo.length} block${todo.length > 1 ? "s" : ""})`); // owner 2026-11-05: wait, never stop
const t0 = Date.now();
const timings = [];
let completed = 0;
for (const { id, M, videoDir } of chunks) {
  const pending = batch.filter((b) => b.chunk === id);
  if (!pending.length) continue;
  await captureBlocks({
    model: M, blocks: pending, workers: WORKERS, mode: fastMode,
    destination: (b) => path.join(CACHE, `_${b.hash}.mp4`),
    onStart(b, workers) {
      M.assertCurrent();
      event("STEP","capture",`block ${completed + 1}/${batch.length}: ${id} ${mmss(b.gf0 / fps)} – ${mmss((b.gf0 + b.f1 - b.f0) / fps)} (${b.f1 - b.f0} frames, ${b.places.join("+") || "no place"}; mounts ${b.mount.join(", ") || "none"}; ${workers} worker(s))`);
    },
    fallback(name, file, frames, workers) {
      const args = ["--yes", HF_RENDER, "render", `"${videoDir}"`, "--composition", name, "-o", `"${file}"`, "--workers", String(workers), "--browser-gpu", "--gpu"];
      const r = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32", env: segmentEnv(ENV, frames, workers) });
      if (r.status !== 0) throw r.error || new Error(`HyperFrames failed (exit ${r.status})`);
    },
    onDone(b, tmp, ms, result) {
      const n = b.f1 - b.f0, got = nframes(tmp);
      if (got !== n) throw new Error(`Block ${id} ${mmss(b.gf0 / fps)} rendered ${got} frames, expected ${n} (${tmp} kept)`);
      M.assertCurrent();
      verifyOutputMp4(tmp, { width: M.W, height: M.H, fps, frames: n, expectAudio: false });
      fs.renameSync(tmp, fileOf(b.hash));
      b.proof = recordBlock(CACHE,b);
      job.rendered(b,ms,FAST && !result);
      timings.push({ s: n / fps, ms, mount: result && Math.max(...result.workers.map((w) => w.reused ? 0 : w.mount_s)) });
      completed++;
    },
  });
}

saveHashCache();
if (batch.length < todo.length) {
  job.finish("paused",{remaining:todo.length-batch.length});
  event("INFO","resume","Rerun the same command to continue. The final film is unchanged.");
  process.exit(0);
}

job.update("audio");
const master = audio.hit ?? await mixParts(audio,{
  run,quote:q,
  progress:(id,done)=>job.update("audio",{lastPart:id,mixedOrReused:done}),
  async fallback(p,w,error) {
    event("WARN","sound",p.id+" · "+error.message+" · trying HyperFrames");
    const tmpA = path.join(CACHE, `_aud_${p.id}.mp4`);
    await acquireGpu(`H3 ${cmd} ${EP} (sound pass)`);
    run("npx", ["--yes", HF_RENDER, "render", `"${p.videoDir}"`, "-o", `"${tmpA}"`, "--fps", "1", "--quality", "draft", "--workers", "1"]);
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", tmpA, "-vn", "-af", "apad", "-t", (p.model.frames / fps).toFixed(6), "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2", w]);
    fs.rmSync(tmpA, {force:true});
  }
});
const audioQA = master.mix;
const delivery = deliveryKey(allBlocks,master.proof);
if (!delivery) stop(6,"Missing block or audio receipt");
job.update("join");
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
job.update("qa");
const qa = await inspectOutput(next, {targetLufs: LUFS, mix: audioQA});
if (qa.status === "incomplete") stop(6,"QA failed. Previous final retained. Inspect "+next+".qa.json");
for (const c of chunks) c.M.assertCurrent();
publishFilm(next, FINAL, qa, args["keep-old"]);

// ---------------------------------------------------------------- manifest + cache cleanup (keep this set and the one before)
const rendered = timings.reduce((a, t) => a + t.s, 0), took = timings.reduce((a, t) => a + t.ms, 0) / 1000;
const stats = timings.length ? measuredStats(timings, rendered, took, per) : st;
const pcm = audio.parts.map(p=>p.key);
const newMan = {
  version: 1, ep: EP, fps, frames: total, updated: new Date().toISOString(), audio: audioKey, audioQA, pcm,
  final: { file: path.basename(FINAL), ...fingerprint(FINAL), delivery, frames: total },
  stats,
  chunks: chunks.map((c) => ({
    id: c.id, offF: c.offF, frames: c.M.frames, global: c.global, globalFiles: c.globalFiles,
    places: Object.fromEntries(Object.entries(c.M.places).map(([id, p]) => [id, { hash: p.hash, files: p.files }])),
    blocks: c.blocks.map((b) => ({ f0: b.f0, f1: b.f1, hash: b.hash, places: b.places, sig: b.lines })),
  })),
  prev: man ? [...new Set([...(man.chunks || []).flatMap((c) => c.blocks.map((b) => b.hash)), man.audio, ...(man.pcm ?? [])])] : [],
};
saveRecord(MAN,newMan);
if (!args["no-cleanup"]) pruneCache(CACHE,newMan);
job.finish("complete",{delivery,qa:qa.status,final:FINAL,unchanged:false});
const meas = qa.loudness;
event("OK", "summary", `H3 ${cmd}: ${todo.length}/${allBlocks.length} block(s) rendered (${secs.toFixed(1)} s of picture)${audioCached ? "" : " + sound re-mixed"} in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
event("OK", "output", `${FINAL} · ${mmss(total / fps)} · ${total} frames · ${meas?.lufs ?? "unknown"} LUFS (true peak ${meas?.true_peak_dbtp ?? "unknown"} dBTP)`);
