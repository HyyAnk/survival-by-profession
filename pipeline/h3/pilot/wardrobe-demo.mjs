import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, readJson, writeJson } from "../../lib/common.mjs";
import { acquireGpu } from "../../lib/gpu-guard.mjs";
import { preparePart } from "../part/prepare.mjs";
import { buildH3MultiEpisode } from "../episode.mjs";
import { verifyDemoEngine } from "../demo-source.mjs";
import { expectedFrameCount, verifyOutputMp4 } from "../verify-render.mjs";
import { wardrobeDigest, wardrobeSource } from "../bridge/wardrobe-evidence.mjs";
import { recordPreview } from "./preview-audio.mjs";
import { study, wardrobeInput } from "./wardrobe-story.mjs";
import { directStudy } from "./wardrobe-direction.mjs";
import { verifyWardrobeStudy } from "./wardrobe-proof.mjs";

const started = Date.now();
const buildOnly = process.argv.includes("--build-only");
const total = buildOnly ? 4 : 5;
let done = 0;
function log(level, step, message) {
  const color = { INFO: 36, STEP: "1;34", OK: 32, ERROR: "1;31" }[level];
  const label = "[" + level + "] [T:1] [STEP:" + step + "]";
  const styled = process.stdout.isTTY ? "\x1b[" + color + "m" + label + "\x1b[0m" : label;
  console.log(new Date().toISOString(), styled, message);
}
const run = (file, ...args) => execFileSync(process.execPath, [path.join(ROOT, "pipeline/h3", file), ...args],
  { stdio: "inherit", windowsHide: true });

function take(dir) {
  const load = name => readJson(path.join(dir, name + ".json"));
  return { dir, scene: load("scene"), cast: load("cast"), world: load("world") };
}

async function assemble(input, source, dir, clock) {
  const places = [], stages = [];
  let cursor = 0;
  for (const part of [1, 2]) {
    const base = await preparePart(input, source, dir, part);
    for (const p of readJson(path.join(base, "h3_episode.json")).places) {
      const stage = take(path.resolve(base, p.dir));
      if (Math.abs(stage.scene.compiled.from - cursor) > .001) throw new Error("Clock gap at " + p.id);
      cursor += stage.scene.duration;
      places.push({ id: p.id, dir: path.relative(dir, stage.dir).replaceAll("\\", "/"), audio: p.audio });
      stages.push(stage);
    }
  }
  if (Math.abs(cursor - clock.duration) > 1 / 30) throw new Error("Narration and picture drift");
  directStudy(stages, clock);
  for (const stage of stages) writeJson(path.join(stage.dir, "scene.json"), stage.scene);
  writeJson(path.join(dir, "h3_episode.json"), {
    title: "Four hats", audio: { narration: "narration.wav" }, places,
  });
  return places;
}

async function preview() {
  log("INFO", "startup", "config=WP5 profiles=0 mode=isolated workers=1 method=Kokoro/S3/H3 render=" + !buildOnly);
  if (process.argv.slice(2).some(arg => arg !== "--build-only")) throw new Error("Usage: wardrobe-demo.mjs [--build-only]");
  await acquireGpu("WP5 wardrobe study");
  const sourceHash = wardrobeSource(ROOT);
  fs.mkdirSync(path.join(ROOT, "episodes"), { recursive: true });
  const dir = fs.mkdtempSync(path.join(ROOT, "episodes/_h3_demo_wardrobe-"));
  const input = path.join(dir, "input"), source = path.join(dir, "source");
  const voice = path.join(input, "voice");
  fs.mkdirSync(voice, { recursive: true });
  log("STEP", "record", "1/" + total + " " + dir);
  const clock = recordPreview(study, voice, log);
  writeJson(path.join(dir, "clock.json"), clock);
  for (const [name, data] of Object.entries(wardrobeInput(clock))) writeJson(path.join(input, name + ".json"), data);
  fs.mkdirSync(path.join(dir, "audio"));
  fs.copyFileSync(path.join(voice, "narration.wav"), path.join(dir, "audio/narration.wav"));
  done++;
  log("STEP", "compile", "2/" + total + " three scenes, two Parts");
  run("compile-scene.mjs", input, "--out", source, "--sets-local", "--no-draft", "--no-dressing", "--no-plan");
  done++;
  log("STEP", "direct", "3/" + total + " Part continuity and release coverage");
  const places = await assemble(input, source, dir, clock);
  done++;
  log("STEP", "build", "4/" + total + " H3, HyperFrames and packaged wardrobe checks");
  const { videoDir, duration } = await buildH3MultiEpisode(dir);
  const assets = path.join(videoDir, "assets");
  const engine = verifyDemoEngine(path.join(ROOT, "channel/h3/engine"), path.join(assets, "h3"));
  const scenes = verifyWardrobeStudy(places.map(p => take(path.join(assets, "places", p.id))));
  const report = { preview: "h3-wardrobe/1", voices: study.voices, duration, engine, sourceHash, scenes };
  done++;
  if (!buildOnly) {
    log("STEP", "render", "5/5 " + duration.toFixed(3) + " seconds");
    run("render.mjs", dir, "--workers", "1", "--out", "demo.mp4");
    report.media = verifyOutputMp4(path.join(dir, "renders/demo.mp4"), {
      frames: expectedFrameCount(duration), expectAudio: true,
    });
    report.digest = wardrobeDigest(dir);
  }
  if (sourceHash !== wardrobeSource(ROOT)) throw new Error("Source changed during the run. Rebuild the study.");
  writeJson(path.join(dir, "demo.json"), report);
  if (!buildOnly) done++;
  log("OK", "output", buildOnly ? dir : path.join(dir, "renders/demo.mp4"));
}

try {
  await preview();
} catch (error) {
  log("ERROR", "stage-" + (done + 1), error.message + " · Check local voices, stage reports and render logs");
  process.exitCode = 1;
} finally {
  const failed = Number(!!process.exitCode);
  log(failed ? "ERROR" : "OK", "summary",
    `total=${total} success=${done} failed=${failed} skipped=${Math.max(0, total - done - failed)} retries=0 elapsed=${Date.now() - started}ms`);
}
