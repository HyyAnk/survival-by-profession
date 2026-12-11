// Seek gate (docs/h3-fx-roadmap.md F0): a frame must be the same whatever was drawn before it — render workers seek out of
// order. Snapshots the stage at A, then B, C (earlier and later), then A again, and compares the two A frames pixel by pixel.
//   node pipeline/h3/fx-seek-check.mjs <episodeDir> [--at 8] [--others "3,12"] [--tol 1.5]
//   FX_SEEK_DRIFT when the mean absolute difference (0–255) is over the tolerance; prints where the frames differ.
// Default A = the first explosion + 0.6 s (else the middle of the scene); B/C = 30 % before it and 40 % after it.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { HF_SNAP, readJson, ensureDir } from "../lib/common.mjs";

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("-"));
if (!epArg) {
  console.error('Usage: node pipeline/h3/fx-seek-check.mjs <episodeDir> [--at 8] [--others "3,12"] [--tol 1.5]');
  process.exit(1);
}
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const epDir = path.resolve(epArg);
const videoDir = path.join(epDir, "video");
if (!fs.existsSync(path.join(videoDir, "index.html"))) {
  console.error(`Missing built composition in ${videoDir}. Run pipeline/h3/build.mjs first.`);
  process.exit(1);
}
const scene = readJson(path.join(epDir, "scene.json"));
const dur = Number(scene.duration || 10);
const boom = (scene.fx || []).find((e) => e.kind === "explosion");
const A = Number(opt("--at", boom ? Math.min(dur - 0.2, boom.t + 0.6) : dur / 2));
const others = String(opt("--others", `${(A * 0.3).toFixed(2)},${Math.min(dur - 0.1, A + (dur - A) * 0.4).toFixed(2)}`)).split(",").map(Number);
const tol = Number(opt("--tol", 1.5));
const at = [A, ...others, A].map((v) => Number(v).toFixed(2)).join(",");
const outDir = path.join(epDir, "snapshots", "_seek");
fs.rmSync(outDir, { recursive: true, force: true });
ensureDir(outDir);
console.log(`[H3 FX SEEK] frames at ${at} (the first and last must match)`);
const r = spawnSync("npx", ["--yes", HF_SNAP, "snapshot", ".", "--at", at, "--output", "../snapshots/_seek", "--no-end", "--describe", "false", "--browser-gpu", "--timeout", "30000"], { cwd: videoDir, shell: true, stdio: "pipe", encoding: "utf8" });
if (r.status !== 0) {
  console.error(r.stdout?.slice(-2000), r.stderr?.slice(-2000));
  process.exit(r.status || 1);
}
const frames = fs.readdirSync(outDir).filter((f) => /^frame-\d+.*\.png$/.test(f)).sort();
if (frames.length < 2) {
  console.error(`[H3 FX SEEK] expected ${others.length + 2} frames, got ${frames.length}`);
  process.exit(1);
}
const f0 = path.join(outDir, frames[0]), f1 = path.join(outDir, frames[frames.length - 1]);
// raw RGB of both through ffmpeg, compared here (mean abs difference + the share of pixels off by more than 8)
const raw = (f) => spawnSync("ffmpeg", ["-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 28 }).stdout;
const a = raw(f0), b = raw(f1);
if (!a?.length || a.length !== b?.length) {
  console.error("[H3 FX SEEK] could not read the frames (ffmpeg)");
  process.exit(1);
}
let sum = 0, off = 0;
for (let i = 0; i < a.length; i++) {
  const d = Math.abs(a[i] - b[i]);
  sum += d;
  if (d > 8) off++;
}
const mad = sum / a.length, share = (off / a.length) * 100;
const msg = `mean |Δ| ${mad.toFixed(3)} / 255, ${share.toFixed(2)} % of values off by > 8 (${frames[0]} vs ${frames[frames.length - 1]})`;
if (mad > tol) {
  console.error(`[H3 FX SEEK] FX_SEEK_DRIFT: ${msg} — something carries state between frames`);
  process.exit(1);
}
console.log(`[H3 FX SEEK] PASS: ${msg}`);
