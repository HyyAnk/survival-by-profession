import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { HF_RENDER, ensureDir, readJson, parseArgs } from "../lib/common.mjs";
import { renderWorkers } from "../lib/render-workers.mjs";
import { acquireGpu } from "../lib/gpu-guard.mjs";
import { measureLoudness, loudnormArgs } from "../lib/loudness.mjs";
import { mixProjectAudio } from "../lib/ffmpeg-audio.mjs";
import { fastRender, resolveFastMode } from "./fast-render.mjs";
import { encodeMaster } from "./film-mix.mjs";
import { inspectOutput } from "./film-output.mjs";
import { verifyOutputMp4, expectedFrameCount } from "./verify-render.mjs";

const args = process.argv.slice(2);
const options = parseArgs(args);
const epArg = options._[0];
if (!epArg) {
  console.error("Usage: node pipeline/h3/render.mjs <episodeDir> [--out <filename.mp4>] [--workers 4] [--no-fast]");
  process.exit(1);
}

const outName = options.out;
const workers = renderWorkers(options.workers);
const noFast = args.includes("--no-fast") || args.includes("--fast=0") || args.includes("--fast=false");
const fastArg = args.includes("--fast") ? true : args.includes("--fast=1") ? "1" : args.includes("--fast=true") ? "true" : undefined;
const fastMode = resolveFastMode({ noFast, fast: fastArg });

const epDir = path.resolve(epArg);
const videoDir = path.join(epDir, "video");
const indexHtml = path.join(videoDir, "index.html");
if (!fs.existsSync(indexHtml)) {
  console.error(`Missing built composition: ${indexHtml}. Run pipeline/h3/build.mjs first.`);
  process.exit(1);
}

// a multi-place episode (pipeline/h3/episode.mjs) has no scene.json: its length is in the built hyperframes.json
const hfPath = path.join(videoDir, "hyperframes.json");
const hf = fs.existsSync(hfPath) ? readJson(hfPath) : null;
const scene = fs.existsSync(path.join(epDir, "scene.json")) ? readJson(path.join(epDir, "scene.json")) : hf;
const fps = Number(hf?.fps) || 30;
const width = Number(hf?.width) || 1920;
const height = Number(hf?.height) || 1080;
const expectedFrames = expectedFrameCount(scene.duration, fps);
const rendersDir = path.join(epDir, "renders");
ensureDir(rendersDir);

const baseName = outName || `${path.basename(epDir)}_${Math.round(scene.duration)}s.mp4`;
const finalPath = path.join(rendersDir, baseName);
const rawName = baseName.replace(/\.mp4$/i, ".raw.mp4");
const rawPath = path.join(rendersDir, rawName);
const relRawOut = `../renders/${rawName}`;

await acquireGpu(`H3 render ${path.basename(epDir)}`);

let expectAudio = null, mix;
let renderedFast = false;
if (fastMode.enabled) {
  try {
    const dur = Number(scene.duration);
    const frames = expectedFrames;
    console.log(`[H3 FAST RENDER] Rendering ${videoDir} (${workers} workers, WebCodecs GPU${fastMode.forced ? ", forced" : ", default"})...`);
    fastRender({ videoDir, outMp4: rawPath, frames, fps, workers });
    const wavPath = path.join(rendersDir, baseName.replace(/\.mp4$/i, ".mix.wav"));
    let hasMixedAudio = false;
    try {
      const mx = mixProjectAudio({ srcDir: videoDir, totalDuration: dur, trimDuration: frames / fps, outWav: wavPath });
      hasMixedAudio = mx.tracks > 0 && fs.existsSync(wavPath);
    } catch (e) {
      console.warn(`[H3 FAST RENDER] Direct audio mix failed (${e.message}) — falling back to HyperFrames 1-fps audio pass...`);
      const tmpAudName = baseName.replace(/\.mp4$/i, ".aud.mp4");
      const tmpAud = path.join(rendersDir, tmpAudName);
      const relAudOut = `../renders/${tmpAudName}`;
      const hfEnv = { ...process.env, HF_SEGMENTED_CAPTURE: "true", FFMPEG_PROCESS_TIMEOUT_MS: "3600000" };
      const hfAud = spawnSync(
        "npx",
        ["--yes", HF_RENDER, "render", ".", "--output", relAudOut, "--fps", "1", "--quality", "draft", "--workers", "1"],
        { cwd: videoDir, shell: true, env: hfEnv, stdio: "inherit" }
      );
      if (hfAud.status !== 0 || !fs.existsSync(tmpAud)) {
        throw new Error(`HyperFrames audio fallback failed (exit ${hfAud.status})`);
      }
      const aProbe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", tmpAud], { encoding: "utf8" });
      if ((aProbe.stdout || "").includes("audio")) {
        const ffAud = spawnSync(
          "ffmpeg",
          ["-hide_banner", "-loglevel", "error", "-y", "-i", tmpAud, "-vn", "-af", "apad", "-t", (frames / fps).toFixed(6), "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2", wavPath],
          { stdio: "inherit" }
        );
        try { fs.unlinkSync(tmpAud); } catch (_) {}
        if (ffAud.status !== 0 || !fs.existsSync(wavPath)) {
          throw new Error(`ffmpeg audio extraction failed (exit ${ffAud.status})`);
        }
        hasMixedAudio = true;
      } else {
        try { fs.unlinkSync(tmpAud); } catch (_) {}
      }
    }
    expectAudio = hasMixedAudio;
    if (hasMixedAudio) {
      console.log(`[H3 FAST RENDER] Normalizing audio loudness to -14 LUFS...`);
      const audioPath = wavPath + ".m4a";
      try {
        mix = await encodeMaster(wavPath, audioPath, frames / fps);
        const ffRes = spawnSync(
          "ffmpeg",
          ["-y", "-hide_banner", "-i", rawPath, "-i", audioPath, "-map", "0:v:0", "-map", "1:a:0", "-c", "copy", "-movflags", "+faststart", finalPath],
          { stdio: "inherit" }
        );
        if (ffRes.status !== 0 || !fs.existsSync(finalPath)) throw new Error(`ffmpeg mux failed (exit ${ffRes.status})`);
      } finally {
        for (const file of [wavPath, audioPath]) fs.rmSync(file, { force: true });
      }
    } else {
      try { fs.unlinkSync(wavPath); } catch (_) {}
      const ffRes = spawnSync(
        "ffmpeg",
        ["-y", "-hide_banner", "-i", rawPath, "-c:v", "copy", "-an", "-movflags", "+faststart", finalPath],
        { stdio: "inherit" }
      );
      if (ffRes.status !== 0 || !fs.existsSync(finalPath)) throw new Error(`ffmpeg remux failed (exit ${ffRes.status})`);
    }
    renderedFast = true;
  } catch (err) {
    mix = undefined;
    if (fastMode.forced) throw err;
    console.warn(`[H3 RENDER] Fast GPU render failed (${err.message}) — falling back to HyperFrames...`);
    try { fs.unlinkSync(rawPath); } catch (_) {}
  }
} else {
  console.log(`[H3 RENDER] Fast GPU render disabled (${fastMode.reason}) — using HyperFrames.`);
}

if (!renderedFast) {
  const env = {
    ...process.env,
    HF_SEGMENTED_CAPTURE: "true",
    FFMPEG_PROCESS_TIMEOUT_MS: "3600000",
  };

  console.log(`[H3 RENDER] Rendering ${videoDir} (${workers} workers, GPU)...`);
  const hfRes = spawnSync(
    "npx",
    ["--yes", HF_RENDER, "render", ".", "--output", relRawOut, "--workers", String(workers), "--browser-gpu", "--gpu"],
    { cwd: videoDir, shell: true, env, stdio: "inherit" }
  );
  if (hfRes.status !== 0 || !fs.existsSync(rawPath)) {
    throw new Error(`HyperFrames render failed (exit ${hfRes.status})`);
  }

  // a silent stage (motion / rig tests: scene.audio = {}) has no audio stream to normalize: keep the picture as it is
  const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", rawPath], { encoding: "utf8" });
  const hasAudio = (probe.stdout || "").includes("audio");
  expectAudio = hasAudio;
  let lnArgs = ["-an"];
  if (hasAudio) {
    console.log(`[H3 RENDER] Normalizing audio loudness to -14 LUFS...`);
    lnArgs = loudnormArgs(measureLoudness(rawPath, -14), -14);
  } else console.log(`[H3 RENDER] No audio stream (silent stage): loudness step skipped.`);

  const ffRes = spawnSync(
    "ffmpeg",
    ["-y", "-hide_banner", "-i", rawPath, "-c:v", "copy", ...lnArgs, "-movflags", "+faststart", finalPath],
    { stdio: "inherit" }
  );
  if (ffRes.status !== 0 || !fs.existsSync(finalPath)) {
    throw new Error(`ffmpeg loudnorm failed (exit ${ffRes.status})`);
  }
}

console.log(`[H3 RENDER] Verifying output via ffprobe: ${finalPath}`);
const verified = verifyOutputMp4(finalPath, { width, height, fps, frames: expectedFrames, expectAudio });
console.log(
  `[H3 RENDER] Verified: ${verified.width}x${verified.height} @ ${verified.fps}fps, ${verified.frames} frames (${verified.duration.toFixed(3)}s), h264 yuv420p bt709 tv` +
    (verified.hasAudio ? `, aac 48kHz 2ch (${verified.audioDuration.toFixed(3)}s)` : ", silent")
);

try {
  fs.unlinkSync(rawPath);
} catch (_) {}

const qa = await inspectOutput(finalPath, { expectAudio, mix });
if (qa.status === "incomplete") process.exitCode = 1;
console.log(`[H3 RENDER] DONE: ${finalPath}`);
