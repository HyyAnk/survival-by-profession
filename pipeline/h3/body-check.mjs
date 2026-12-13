import { parseArgs } from "node:util";
import { writeFile } from "node:fs/promises";
import { clipNames, getClip } from "../../channel/h3/engine/motion.js";
import { dimsFromFig } from "../../channel/h3/engine/motion-ik.js";
import { evalTrack } from "../../channel/h3/engine/motion-track.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { footLog as log, preview } from "./foot-library.mjs";
import { installRigAssets } from "./headless-rig.mjs";
import { bodyAudit, bodyLimits, skinProbes } from "./body-audit.mjs";

function figure(zombie) {
  const fig = createFigure3({ zombie, build: "regular", shirt: "#34648a", trousers: "#313f50",
    sleeves: "short", seed: 2 }, { cinematic: true });
  return { fig, dims: dimsFromFig(fig), probes: skinProbes(fig) };
}

function inspect(name, fps, { fig, dims, probes }) {
  const track = preview(getClip(name), dims), audit = bodyAudit(fig, dims, probes);
  if (!(track.duration > 0 && Number.isFinite(track.duration))) throw new Error("Invalid duration");
  for (let f = 0; f <= Math.ceil(track.duration * fps); f++) {
    const t = Math.min(track.duration, f / fps);
    audit.sample(t, evalTrack(track, t));
  }
  return audit.result;
}

async function main() {
  const { values } = parseArgs({ options: { fps: { type: "string", default: "60" }, json: { type: "string" } } });
  const fps = Number(values.fps), start = performance.now(), names = clipNames();
  if (!Number.isFinite(fps) || fps <= 0 || fps > 240) throw new Error("Expected 0 < --fps <= 240");
  if (!names.length) throw new Error("Empty clip library");
  log("INFO", "setup", names.length + " clips · " + fps + " fps · human + zombie · local rigs · serial");
  const report = { fps, mode: "isolated clips on reference ground", limits: bodyLimits,
    samples: 0, human: 0, zombie: 0, clips: {}, errors: {}, flagged: [] };
  const restore = await installRigAssets(["trousers", "shoe", "tee", "fist", "hand", "claw"]);
  try {
    const figures = { human: figure(false), zombie: figure(true) };
    for (const [i, name] of names.entries()) {
      const kind = name.startsWith("z_") ? "zombie" : "human";
      try {
        const result = inspect(name, fps, figures[kind]);
        report[kind]++;
        report.samples += result.samples;
        report.clips[name] = result;
        if (result.flags.length) {
          report.flagged.push(name);
          log("WARN", name, "Review " + result.flags.join(", "));
        }
      } catch (error) {
        report.errors[name] = error.message;
        log("ERROR", name, error.message + " · inspect the pose and rig");
      }
      if ((i + 1) % 100 === 0) log("STEP", "audit", (i + 1) + "/" + names.length);
    }
  } finally {
    restore();
  }
  if (values.json) await writeFile(values.json, JSON.stringify(report, null, 2) + "\n");
  const failed = Object.keys(report.errors).length, review = report.flagged.length;
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  log(failed ? "ERROR" : review ? "WARN" : "OK", "summary",
    `total ${names.length} · passed ${names.length - failed - review} · review ${review} · failed ${failed} · skipped 0 · retries 0 · ${report.samples} samples · ${seconds}s`);
  if (failed || review) process.exitCode = 1;
}

main().catch(error => {
  log("ERROR", "audit", error.message + " · check flags, rig assets and output path");
  process.exitCode = 1;
});
