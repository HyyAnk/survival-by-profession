// This opt-in study never enters ingest, the locked package or a production episode.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { ROOT, readJson, writeJson } from "../../lib/common.mjs";
import { verifyDemoEngine } from "../demo-source.mjs";
import { buildH3Episode } from "../build.mjs";
import { day30Stage, day30Times } from "./day30-stage.mjs";
import { recordPreview, day30Mix } from "./preview-audio.mjs";
import { checkDay30 } from "./narrated-clock.mjs";

const start = Date.now();
const buildOnly = process.argv.includes("--build-only");
const total = buildOnly ? 3 : 4;
let done = 0;
function log(level, step, text) {
  const color = { INFO: 36, STEP: "1;34", OK: 32, ERROR: "1;31" }[level];
  const label = "[" + level + "] [T:1] [STEP:" + step + "]";
  const styled = process.stdout.isTTY ? "\x1b[" + color + "m" + label + "\x1b[0m" : label;
  console.log(new Date().toISOString(), styled, text);
}
function digest(file) {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

async function preview() {
  const file = path.resolve(process.argv[2] || "");
  log("INFO", "input", "config=" + file + " profiles=0 mode=pilot workers=1 method=Kokoro/H3 render=" + !buildOnly);
  const input = readJson(file);
  const source = path.resolve(path.dirname(file), "..", "concept_v01.md");
  checkDay30(input, digest(source));
  const inputHash = digest(file);
  fs.mkdirSync(path.join(ROOT, "episodes"), { recursive: true });
  const dir = fs.mkdtempSync(path.join(ROOT, "episodes", "_h3_demo_day30-"));
  const audio = path.join(dir, "audio");
  fs.mkdirSync(audio);
  log("STEP", "record", "1/" + total + " " + dir);
  const clock = recordPreview(input, audio, log);
  const times = day30Times(clock);
  writeJson(path.join(dir, "clock.json"), clock);
  done++;
  log("STEP", "direct", "2/" + total + " action, speech and sound");
  day30Mix(audio, times, clock.duration);
  const stage = day30Stage(clock, times);
  for (const [name, data] of Object.entries(stage)) writeJson(path.join(dir, name + ".json"), data);
  done++;
  log("STEP", "build", "3/" + total + " H3 and HyperFrames");
  const { videoDir, duration } = await buildH3Episode(dir);
  const engine = verifyDemoEngine(path.join(ROOT, "channel/h3/engine"), path.join(videoDir, "assets/h3"));
  if (digest(file) !== inputHash || digest(source) !== input.sha256) throw new Error("Source changed while building");
  writeJson(path.join(dir, "demo.json"), {
    episode: input.episode,
    day: input.day,
    preview: input.format,
    source: input.source,
    sha256: input.sha256,
    inputHash,
    engine,
    duration,
    shots: stage.scene.camera.shots.length,
    dialogue: clock.speech.length,
    visemes: clock.speech.filter((s) => s.visemes?.length).length,
    voices: input.voices,
  });
  done++;
  if (!buildOnly) {
    log("STEP", "render", "4/4 " + duration + " seconds");
    execFileSync(process.execPath, [path.join(ROOT, "pipeline/h3/render.mjs"), dir, "--workers", "1", "--out", "demo.mp4"], {
      stdio: "inherit",
    });
    done++;
  }
  log("OK", "output", buildOnly ? dir : path.join(dir, "renders/demo.mp4"));
}
try {
  await preview();
} catch (err) {
  log("ERROR", "stage-" + (done + 1), err.message + " · Check the pilot, local voice cache and stage above");
  process.exitCode = 1;
} finally {
  const failed = Number(done < total);
  log(
    failed ? "ERROR" : "OK",
    "summary",
    "total=" +
      total +
      " success=" +
      done +
      " failed=" +
      failed +
      " skipped=" +
      (total - done - failed) +
      " retries=0 elapsed=" +
      (Date.now() - start) +
      "ms",
  );
}
