import fs from "node:fs";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { HF_SNAP } from "../../lib/common.mjs";
import { measureSample } from "./samples.mjs";

// Isolate each pass from user snapshots and from an interrupted earlier review.
export function captureSamples(videoDir, samples) {
  const target = fs.mkdtempSync(path.join(path.dirname(videoDir), ".colour-"));
  try {
    const times = samples.map(s => s.at).join(",");
    const result = spawnSync("npx", ["--yes", HF_SNAP, "snapshot", ".", "--at", times,
      "--output", "../" + path.basename(target), "--no-end", "--describe", "false",
      "--browser-gpu", "--timeout", "360000"], {
      cwd: videoDir, shell: true, encoding: "utf8", timeout: 420000, maxBuffer: 4 * 1024 * 1024,
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error("Wardrobe snapshot failed. " +
      (result.stderr || result.stdout).slice(-1000));
    const frames = fs.readdirSync(target).filter(name => /^frame-\d+-at-.*\.png$/.test(name))
      .sort((a,b) => parseInt(a.split("-")[1]) - parseInt(b.split("-")[1]));
    if (frames.length !== samples.length) throw new Error(`Wardrobe review expected ${samples.length} frames, got ${frames.length}`);
    return frames.map((file, index) => {
      const sample = samples[index];
      const time = Number(file.match(/-at-([\d.]+)s\.png$/)?.[1]);
      if (!Number.isFinite(time) || Math.abs(time - sample.at) > .034) throw new Error("Unexpected wardrobe frame " + file);
      const rgb = execFileSync("ffmpeg", ["-v", "error", "-i", path.join(target, file),
        "-vf", "scale=960:540", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        { maxBuffer: 2 * 1024 * 1024, timeout: 30000, windowsHide: true });
      if (rgb.length !== 960 * 540 * 3) throw new Error("Incomplete wardrobe frame " + file);
      return measureSample(sample, rgb, 960, 540);
    });
  } finally {
    fs.rmSync(target, { recursive: true, force: true });
  }
}
