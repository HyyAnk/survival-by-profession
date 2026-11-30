// Remote render bench kit (owner 2026-11-19: try a rented GPU PC for 1 h before renting a bigger one).
// Copies one episode's built project WITHOUT its sound files (a block render is picture only), writes ONE block of the
// block cache as `_bench.html` + a 2 s `_warm.html` (first run downloads Chrome), adds bench.ps1, and renders the same
// block here as the reference (waits for the GPU lock like every render). Zip the kit, run bench.ps1 on the rented PC.
//
//   node pipeline/remote/make-bench-kit.mjs <EP> [--block 5] [--out remote-render/bench-kit] [--no-ref]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { episodeDir, readJson, parseArgs, ensureDir, log, ROOT, loadConfig, HF_RENDER } from "../lib/common.mjs";
import { makeTrimmer } from "../lib/trim-comp.mjs";
import { acquireGpu } from "../lib/gpu-guard.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const EP = readJson(path.join(dir, "episode.json")).episode_id;
const SRC = path.join(dir, "video");
const OUT = path.resolve(ROOT, args.out || "remote-render/bench-kit");
const PROJ = path.join(OUT, "project");
const HF = HF_RENDER;
const QUALITY = loadConfig().video.render_quality;

const st = readJson(path.join(dir, "renders", ".render_state.json")).final;
const man = readJson(path.join(dir, "renders", ".chunks", "final", "manifest.json"));
const fps = st.fps, total = st.frames;
const shots = new Map(readJson(path.join(dir, "shots.json")).shots.map((s) => [s.id, s]));
const edges = [0, ...man.anchors.map((a) => Math.round((shots.get(a.shot).start + a.off) * fps)), total];
const bi = Number(args.block || 5);
if (bi < 1 || bi >= edges.length) throw new Error(`--block 1…${edges.length - 1}`);
const f0 = edges[bi - 1], f1 = edges[bi];

// 1. copy the project without sound (assets/audio, bgm, sfx = ~1.5 GB, unused by a picture-only block) or old renders
const SKIP = new Set(["assets/audio", "assets/bgm", "assets/sfx", "renders", "node_modules"]);
ensureDir(OUT);
for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true }); // keep the folder (an open shell may sit in it)
fs.cpSync(SRC, PROJ, {
  recursive: true,
  filter: (p) => {
    const r = path.relative(SRC, p).replace(/\\/g, "/");
    return !SKIP.has(r) && !/(^|\/)_(chunk|patch|bench)_/.test(r);
  },
});

// 2. the block and a short warm-up window
const T = makeTrimmer(PROJ, "_bench_");
T.comp("_bench.html", T.trimmed(f0 / fps, (f1 - f0) / fps, false, "b_"));
T.comp("_warm.html", T.trimmed(f0 / fps, 2, false, "w_"));

// 3. bench script + font check + settings
fs.copyFileSync(path.join(ROOT, "pipeline", "remote", "bench.ps1"), path.join(OUT, "bench.ps1"));
fs.copyFileSync(path.join(ROOT, "pipeline", "remote", "check-font.mjs"), path.join(OUT, "check-font.mjs"));
fs.writeFileSync(
  path.join(OUT, "kit.json"),
  JSON.stringify({ episode: EP, block: bi, from_s: f0 / fps, to_s: f1 / fps, frames: f1 - f0, fps, quality: QUALITY, hyperframes: HF, node: process.version, made: new Date().toISOString() }, null, 2),
);
fs.writeFileSync(path.join(OUT, "RUN_ME.bat"), '@echo off\r\ncd /d "%~dp0"\r\npowershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0bench.ps1"\r\npause\r\n');
log(`kit: ${EP} block ${bi} (${(f0 / fps).toFixed(1)}–${(f1 / fps).toFixed(1)} s, ${f1 - f0} frames) → ${OUT}`);

// 4. reference render on this PC (same command bench.ps1 runs, 4 workers = the home cap)
if (!args["no-ref"]) {
  await acquireGpu(`bench-kit reference ${EP}`);
  const ref = path.join(OUT, "ref.mp4");
  const env = { ...process.env, HF_SEGMENTED_CAPTURE: "true", FFMPEG_PROCESS_TIMEOUT_MS: "3600000" };
  const t = Date.now();
  const r = spawnSync("npx", [HF, "render", `"${PROJ}"`, "--composition", "_bench.html", "-o", `"${ref}"`, "--quality", QUALITY, "--workers", "4", "--gpu"], { stdio: "inherit", shell: true, env });
  if (r.status !== 0) throw new Error(`reference render failed (${r.status})`);
  const sec = (Date.now() - t) / 1000;
  fs.writeFileSync(path.join(OUT, "ref_home.txt"), `home PC reference: ${f1 - f0} frames in ${sec.toFixed(1)} s = ${((f1 - f0) / sec).toFixed(2)} fps (4 workers, --gpu, ${QUALITY})\n`);
  log(`reference: ${sec.toFixed(1)} s (${((f1 - f0) / sec).toFixed(2)} fps)`);
}
for (const f of fs.readdirSync(PROJ)) if (/^_(chunk|patch)_/.test(f)) fs.rmSync(path.join(PROJ, f), { force: true });
