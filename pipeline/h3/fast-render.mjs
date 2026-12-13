import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { acquireGpu } from "../lib/gpu-guard.mjs";
import { parseArgs } from "../lib/common.mjs";
import { renderWorkers } from "../lib/render-workers.mjs";
import { fileURLToPath } from "node:url";

const PY_SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "fast_render.py");
let _canFastCache = null;

/**
 * Probe once per process whether fast_render.py can execute here
 * (requires fast_render.py, Python 3, and playwright.async_api).
 */
export function canFastRender() {
  if (_canFastCache) return _canFastCache;
  if (!fs.existsSync(PY_SCRIPT)) {
    _canFastCache = { ok: false, reason: `missing ${PY_SCRIPT}` };
    return _canFastCache;
  }
  const probe = spawnSync("python", ["-B", PY_SCRIPT, "--help"], {
    encoding: "utf8",
    timeout: 15_000,
  });
  if (probe.error || probe.status !== 0) {
    const err = probe.error?.message || (probe.stderr || "").trim().split(/\r?\n/).pop() || `exit ${probe.status}`;
    _canFastCache = { ok: false, reason: `python/playwright unavailable (${err})` };
    return _canFastCache;
  }
  _canFastCache = { ok: true, reason: "ok" };
  return _canFastCache;
}

/**
 * Resolve whether direct WebGL2 GPU + WebCodecs rendering should run.
 * Defaults to ON when supported, with --no-fast / SBP_H3_FAST=0 opt-out and automatic HyperFrames fallback.
 */
export function resolveFastMode({ noFast = false, fast = undefined, env = process.env.SBP_H3_FAST } = {}) {
  if (noFast || fast === false || fast === "0" || fast === "false") {
    return { enabled: false, forced: false, reason: "disabled by --no-fast" };
  }
  const forced = Boolean(fast === true || fast === "1" || fast === "true" || env === "1");
  if (!forced && env === "0") {
    return { enabled: false, forced: false, reason: "disabled by SBP_H3_FAST=0" };
  }
  if (forced) return { enabled: true, forced: true, reason: "forced" };
  const cap = canFastRender();
  if (!cap.ok) return { enabled: false, forced: false, reason: cap.reason };
  return { enabled: true, forced: false, reason: "default" };
}

/**
 * Render an H3 built composition (or block composition `_blk_N.html`) via direct WebGL2 GPU I420 + WebCodecs
 * (with seamless hybrid DOM capture for frames with active HTML overlays / looks).
 */
export function fastRender({
  videoDir,
  outMp4,
  composition = "index.html",
  frames = null,
  fps = 30,
  workers = 4,
  bitrate = 25_000_000,
} = {}) {
  if (!fs.existsSync(path.join(videoDir, composition))) {
    throw new Error(`Missing composition: ${path.join(videoDir, composition)}`);
  }
  const pyArgs = [
    "-B", PY_SCRIPT,
    path.resolve(videoDir),
    path.resolve(outMp4),
    "--composition",
    composition,
    "--fps",
    String(fps),
    "--workers",
    String(renderWorkers(workers)),
    "--bitrate",
    String(bitrate),
  ];
  if (frames != null) pyArgs.push("--frames", String(frames));

  const r = spawnSync("python", pyArgs, { stdio: "inherit" });
  if (r.status !== 0 || !fs.existsSync(outMp4)) {
    throw new Error(`fast_render.py failed (exit ${r.status})`);
  }
  return outMp4;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const argv = parseArgs();
  const [videoDir, outMp4] = argv._;
  if (!videoDir || !outMp4) {
    console.error("Usage: node pipeline/h3/fast-render.mjs <videoDir> <outMp4> [--composition index.html] [--frames N] [--fps 30] [--workers 4]");
    process.exit(1);
  }
  await acquireGpu("H3 direct render");
  fastRender({
    videoDir,
    outMp4,
    composition: argv.composition ?? "index.html",
    frames: argv.frames ?? null,
    fps: Number(argv.fps ?? 30),
    workers: Number(argv.workers ?? 4),
    bitrate: Number(argv.bitrate ?? 25_000_000),
  });
}
