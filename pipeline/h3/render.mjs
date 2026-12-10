import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { HF_RENDER, ensureDir, readJson } from "../lib/common.mjs";
import { acquireGpu } from "../lib/gpu-guard.mjs";
import { measureLoudness, loudnormArgs } from "../lib/loudness.mjs";

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("-"));
if (!epArg) {
  console.error("Usage: node pipeline/h3/render.mjs <episodeDir> [--out <filename.mp4>] [--workers 4]");
  process.exit(1);
}

let outName = null;
let workers = 4;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--out" && args[i + 1]) outName = args[i + 1];
  if (args[i] === "--workers" && args[i + 1]) workers = Math.min(4, Math.max(1, Number(args[i + 1]) || 4));
}

const epDir = path.resolve(epArg);
const videoDir = path.join(epDir, "video");
const indexHtml = path.join(videoDir, "index.html");
if (!fs.existsSync(indexHtml)) {
  console.error(`Missing built composition: ${indexHtml}. Run pipeline/h3/build.mjs first.`);
  process.exit(1);
}

// a multi-place episode (pipeline/h3/episode.mjs) has no scene.json: its length is in the built hyperframes.json
const scene = fs.existsSync(path.join(epDir, "scene.json")) ? readJson(path.join(epDir, "scene.json")) : readJson(path.join(videoDir, "hyperframes.json"));
const rendersDir = path.join(epDir, "renders");
ensureDir(rendersDir);

const baseName = outName || `${path.basename(epDir)}_${Math.round(scene.duration)}s.mp4`;
const finalPath = path.join(rendersDir, baseName);
const rawName = baseName.replace(/\.mp4$/i, ".raw.mp4");
const rawPath = path.join(rendersDir, rawName);
const relRawOut = `../renders/${rawName}`;

await acquireGpu(`H3 render ${path.basename(epDir)}`);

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

try {
  fs.unlinkSync(rawPath);
} catch (_) {}

console.log(`[H3 RENDER] Verifying output via ffprobe: ${finalPath}`);
spawnSync(
  "ffprobe",
  ["-v", "error", "-show_entries", "format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate", "-of", "default=noprint_wrappers=1", finalPath],
  { stdio: "inherit" }
);
console.log(`[H3 RENDER] DONE: ${finalPath}`);
