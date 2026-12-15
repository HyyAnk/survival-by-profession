import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { HF_SNAP, ensureDir, readJson } from "../lib/common.mjs";

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("-"));
if (!epArg) {
  console.error('Usage: node pipeline/h3/snapshot.mjs <episodeDir> [--at "1.5,8.5,..."]');
  process.exit(1);
}

let at = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--at" && args[i + 1]) at = args[i + 1];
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
const outDir = path.join(epDir, "snapshots");
ensureDir(outDir);

if (!at) {
  const dur = Number(scene.duration || 10);
  const pts = [0.5, dur * 0.25, dur * 0.5, dur * 0.75, Math.max(0.5, dur - 0.5)].map((n) => n.toFixed(2));
  at = pts.join(",");
}

console.log(`[H3 SNAPSHOT] Capturing frames at [${at}] via ${HF_SNAP}...`);
const r = spawnSync(
  "npx",
  ["--yes", HF_SNAP, "snapshot", ".", "--at", at, "--output", "../snapshots", "--no-end", "--describe", "false", "--browser-gpu", "--timeout", "360000"],
  { cwd: videoDir, shell: true, stdio: "inherit" }
);

if (r.status !== 0) {
  process.exit(r.status || 1);
}
console.log(`[H3 SNAPSHOT] Saved to ${outDir}`);
