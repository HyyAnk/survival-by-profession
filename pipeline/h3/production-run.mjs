import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { createHash } from "node:crypto";
import { saveRecord } from "./production-cache.mjs";

export function event(level, step, text) {
  const color = { INFO: 36, STEP: "1;34", OK: 32, WARN: 33, ERROR: "1;31" }[level];
  let label = "[" + level + "]";
  if (process.stdout.isTTY && !process.env.NO_COLOR) label = "\x1b[" + color + "m" + label + "\x1b[0m";
  process.stdout.write(new Date().toISOString() + " " + label + " [T:main] [STEP:" + step + "] " + text + "\n");
}

// A kernel-owned socket excludes overlapping writers, including audio-only jobs.
// The OS releases it even after an abrupt shutdown. Never place it in the cache.
export async function claimEpisode(dir) {
  const real = fs.realpathSync.native(dir);
  const win = process.platform === "win32";
  const id = createHash("sha256")
    .update(win ? real.toLowerCase() : real)
    .digest("hex")
    .slice(0, 32);
  const address = win
    ? "\\\\.\\pipe\\sbp-h3-" + id
    : process.platform === "linux"
      ? "\0sbp-h3-" + id
      : { host: "127.0.0.1", port: 30000 + (parseInt(id.slice(0, 4), 16) % 30000) };
  const server = net.createServer((s) => s.destroy());
  await new Promise((resolve, reject) => {
    server.once("error", (error) =>
      reject(
        error.code === "EADDRINUSE" ? new Error("Another H3 render owns " + real + ". Retry after it exits.") : error,
      ),
    );
    server.listen(address, resolve);
  });
  server.unref();
  return () => server.close();
}

export function blockLimit(value) {
  if (value === undefined) return Infinity;
  const n = Number(value);
  if (typeof value !== "string" || !/^\d+$/.test(value) || !Number.isSafeInteger(n) || n <= 0)
    throw new Error("--max-blocks expects a positive integer");
  return n;
}

export function diskPlan({ total, fps, pending, parts, masterCached, previous, keepOld }) {
  // A planning estimate, not a refusal: compression varies with the actual picture.
  const bytesPerFrame = Math.max(1, previous?.final?.size / previous?.frames || 1000000 / fps);
  const pcm = parts.reduce((n, p) => n + (p.hit ? 0 : p.model.frames), 0);
  const audio = masterCached ? 0 : ((pcm + (parts.length > 1 ? total : 0)) * 288000 + total * 64000) / fps;
  return Math.ceil((total + pending) * bytesPerFrame + audio + (keepOld ? (previous?.final?.size ?? 0) : 0));
}

export function checkpoint({ out, ep, cmd, blocks, audio, workers, fps, mode, estimate, free }) {
  const file = path.join(out, "production.json");
  const start = Date.now();
  const state = {
    version: 1,
    episode: ep,
    cmd,
    pid: process.pid,
    mode,
    workers,
    fps,
    started: new Date(start).toISOString(),
    disk: { estimatedBytes: estimate, freeBytes: free },
    audio: { masterCached: !!audio.hit, parts: audio.parts.map((p) => ({ id: p.id, cached: p.hit })) },
    blocks: blocks.map((b) => ({
      chunk: b.chunk,
      hash: b.hash,
      start: b.gf0,
      frames: b.f1 - b.f0,
      places: b.places,
      state: b.adopted ? "adopted" : b.cached ? "cached" : "pending",
      reason: b.why,
    })),
  };
  const rows = new Map(blocks.map((b, i) => [b, state.blocks[i]]));
  const total = state.blocks.reduce((n, b) => n + b.frames, 0);
  function update(phase, extra = {}) {
    const done = state.blocks.filter((b) => ["rendered", "cached", "adopted"].includes(b.state));
    const ready = done.reduce((n, b) => n + b.frames, 0);
    const elapsedMs = Date.now() - start;
    const summary = {
      total: blocks.length,
      ready: done.length,
      remaining: blocks.length - done.length,
      retries: done.filter((b) => b.retried).length,
      rendered: done.filter((b) => b.state === "rendered").length,
      reused: done.filter((b) => b.state !== "rendered").length,
      frames: total,
      readyFrames: ready,
      picturePercent: Math.floor((1000 * ready) / total) / 10,
      elapsedMs,
    };
    Object.assign(state, { phase, updated: new Date().toISOString(), summary }, extra);
    saveRecord(file, state);
    const level = phase === "failed" ? "ERROR" : phase === "complete" ? "OK" : phase === "paused" ? "WARN" : "STEP";
    event(
      level,
      phase,
      ep +
        " · picture " +
        summary.picturePercent +
        "% · blocks " +
        done.length +
        "/" +
        blocks.length +
        " · rendered=" +
        summary.rendered +
        " reused=" +
        summary.reused +
        " remaining=" +
        summary.remaining +
        " retries=" +
        summary.retries +
        " elapsed=" +
        elapsedMs +
        "ms" +
        (extra.error ? " · " + extra.error : ""),
    );
  }
  function onExit(code) {
    try {
      update("failed", { error: "Exit " + code + " during " + state.phase + ". Rerun the same build to resume." });
    } catch (error) {
      event("ERROR", "checkpoint", error.message);
    }
  }
  process.once("exit", onExit);
  return {
    update,
    rendered(b, ms, retried) {
      Object.assign(rows.get(b), { state: "rendered", ms, retried: !!retried });
      update("capture");
    },
    finish(phase, extra) {
      update(phase, extra);
      process.removeListener("exit", onExit);
    },
  };
}
