// The cache and the final join still operate on individual blocks. A mounted page
// can span adjacent pieces of one long place, never a gap, a card or a chunk boundary.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { blockHtml } from "./blocks.mjs";
import { renderWorkers, blockWorkers } from "../lib/render-workers.mjs";
import { log } from "../lib/common.mjs";

const script = fileURLToPath(new URL("./fast_render.py", import.meta.url));

export function groupBlocks(blocks) {
  const groups = [];
  for (const block of blocks) {
    const group = groups.at(-1);
    const prev = group?.at(-1);
    if (prev && prev.chunk === block.chunk && prev.f1 === block.f0 && !prev.card && !block.card &&
        block.mount.length === 1 && prev.mount.length === 1 && prev.mount[0] === block.mount[0]) {
      group.push(block);
    } else groups.push([block]);
  }
  return groups;
}

// A single request in flight. EOF shuts down all browsers before a fallback can start.
function openSession(videoDir, limit) {
  const child = spawn("python", ["-B", script, videoDir, "--session", "--workers", String(limit)], {
    stdio: ["pipe", "pipe", "inherit"], windowsHide: true,
  });
  let failure;
  const closed = new Promise((resolve) => child.once("close", resolve));
  child.on("error", (err) => { failure = err; });
  child.stdin.on("error", (err) => { failure = err; });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  return {
    async render(job) {
      if (failure) throw failure;
      child.stdin.write(JSON.stringify(job) + "\n");
      const line = await lines.next();
      if (line.done) throw failure || new Error(`WebCodecs session exited (${await closed})`);
      const result = JSON.parse(line.value);
      if (result.frames !== job.frames || result.workers.length > job.workers || !fs.existsSync(job.outMp4)) {
        throw new Error("Unexpected WebCodecs output");
      }
      return result;
    },
    async close() {
      child.stdin.end();
      await closed;
    },
  };
}

const compositionName = (first, last) => `_blk_${process.pid}_${first.f0}_${last.f1}.html`;

async function withComposition(model, first, last, capture) {
  const name = compositionName(first, last);
  const file = path.join(model.videoDir, name);
  fs.writeFileSync(file, blockHtml(model, first.f0, last.f1, first.mount));
  try {
    await capture(name);
  } finally {
    fs.rmSync(file, { force: true });
  }
}

export async function captureBlocks({ model, blocks, workers, mode, destination, fallback, onStart, onDone }) {
  const limit = renderWorkers(workers);
  let session;
  const close = async () => {
    await session?.close();
    session = undefined;
  };
  async function renderOne(block, composition, offset) {
    const frames = block.f1 - block.f0;
    const count = blockWorkers(limit, frames, model.fps);
    const outMp4 = destination(block);
    const started = Date.now();
    onStart(block, count);
    let result;
    if (mode.enabled) {
      try {
        session ??= openSession(model.videoDir, limit);
        result = await session.render({ composition, offset, frames, fps: model.fps, workers: count, outMp4 });
      } catch (error) {
        await close();
        if (mode.forced) throw error;
        log(`[WARN] [H3] Block at frame ${block.f0}: ${error.message}. Retrying with HyperFrames.`);
        fs.rmSync(outMp4, { force: true });
      }
    }
    if (!result) {
      const retry = (name) => fallback(name, outMp4, frames, count);
      // A fallback must start at the original block's first frame, even halfway through a shared page.
      if (mode.enabled && composition !== compositionName(block, block)) await withComposition(model, block, block, retry);
      else await retry(composition);
    }
    await onDone(block, outMp4, Date.now() - started, result);
  }

  try {
    const groups = mode.enabled ? groupBlocks(blocks) : blocks.map((b) => [b]);
    for (const group of groups) {
      await withComposition(model, group[0], group.at(-1), async (name) => {
        for (const block of group) await renderOne(block, name, block.f0 - group[0].f0);
      });
    }
  } finally {
    await close();
  }
}

// Workers mount in parallel. Charge the slowest mount once, and zero for a reused page.
export function measuredStats(timings, rendered, took, previousMount) {
  const cold = timings.filter((t) => t.mount !== 0);
  const loading = cold.reduce((sum, t) => sum + (t.mount ?? Math.min(previousMount, t.ms / 2000)), 0);
  return {
    rate: Math.max(0.01, +((took - loading) / rendered).toFixed(2)),
    per_block: cold.length ? +(loading / cold.length).toFixed(2) : previousMount,
    measured: new Date().toISOString(),
    last: { blocks: timings.length, reused: timings.length - cold.length, video_s: +rendered.toFixed(1), took_s: +took.toFixed(1) },
  };
}
