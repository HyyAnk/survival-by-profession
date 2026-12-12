// node pipeline/run.mjs demo H3-E902 --scene 1 [--build-only] [--workers 3]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, episodeDir, parseArgs, readJson, writeJson } from "../lib/common.mjs";
import { renderWorkers } from "../lib/render-workers.mjs";
import { resolveFilmLook } from "../../channel/h3/engine/film-look.js";
import { buildH3Episode } from "./build.mjs";
import { compileFresh, verifyDemoEngine } from "./demo-source.mjs";

const started = Date.now();
const args = parseArgs();
const workers = renderWorkers(args.workers);
const total = args["build-only"] ? 2 : 3;
let done = 0, step = "input";
function log(level, message) {
  const color = { INFO: 36, STEP: "1;34", OK: 32, ERROR: "1;31" }[level];
  const tag = "[" + level + "] [STEP:" + step + "]";
  console.log(new Date().toISOString(), process.stdout.isTTY ? "\x1b[" + color + "m" + tag + "\x1b[0m" : tag, message);
}

async function stageDemo(input, id, number, output) {
  const dir = compileFresh(input, [number], output).get(number);
  if (id !== "H3-E902" || number !== 1) return dir;
  // The authored performance is tied to one specific recording and layout.
  const { preparePilot } = await import("./pilot/prepare.mjs");
  const { prepareTake } = await import("./pilot/phase2.mjs");
  const { prepareEdits } = await import("./pilot/phase3.mjs");
  const takes = path.join(output, "takes");
  preparePilot("custody", dir, input, takes);
  await prepareTake("B", path.join(takes, "custody"), path.join(takes, "B"));
  prepareEdits(path.join(takes, "B"), takes);
  const { prepareFourth } = await import("./pilot/phase4.mjs");
  prepareFourth(takes);
  const { prepareFifth } = await import("./pilot/phase5.mjs");
  prepareFifth(takes);
  const { prepareSolidTake } = await import("./pilot/solid-take.mjs");
  prepareSolidTake(takes);
  const { prepareSixth } = await import("./pilot/phase6.mjs");
  return prepareSixth(takes);
}

async function demo() {
  const number = Number(args.scene);
  if (args._.length !== 1 || typeof args.scene !== "string" || !Number.isSafeInteger(number) || number < 1 ||
      Object.keys(args).some(k => !["_", "scene", "workers", "build-only"].includes(k)) ||
      (args["build-only"] != null && args["build-only"] !== true))
    throw new Error("Use demo <episode> --scene <number> [--build-only] [--workers 3]");
  const input = episodeDir(args._[0]);
  const id = readJson(path.join(input, "episode.json")).episode_id;
  const output = fs.mkdtempSync(path.join(ROOT, "episodes", "_h3_demo_s" + number + "-"));
  step = "compile";
  log("STEP", "1/" + total + " " + id + " → " + output);
  const stage = await stageDemo(input, id, number, output);
  done++;
  step = "build";
  log("STEP", "2/" + total + " validate, rebuild and check HyperFrames · " + stage);
  const soundStage = id === "H3-E902" && number === 1 ? path.join(output,"takes","G") : null;
  const { videoDir, duration } = await buildH3Episode(stage, { soundStage });
  const assets = path.join(videoDir, "assets");
  const engine = verifyDemoEngine(path.join(ROOT, "channel/h3/engine"), path.join(assets, "h3"));
  const world = readJson(path.join(assets, "world.json"));
  const scene = readJson(path.join(assets, "scene.json"));
  const film = resolveFilmLook(world);
  const report = { episode: id, scene: number, duration, engine, stage: path.relative(output, stage),
    shots: scene.camera.shots.length, film: Boolean(film), lightingV2: !!film && world.look?.lightingV2 !== false,
    visemes: (scene.speech || []).filter(s => s.visemes?.length).length, dialogue: scene.speech?.length || 0,
    timedTrackers: (scene.overlays?.shows || []).filter(s => s.tracker).length };
  writeJson(path.join(output, "demo.json"), report);
  log("OK", JSON.stringify(report));
  done++;
  if (args["build-only"]) return;
  step = "render";
  log("STEP", "3/3 · " + duration + "s");
  execFileSync(process.execPath, [path.join(ROOT, "pipeline/h3/render.mjs"), stage, "--workers", String(workers),
    "--out", "demo.mp4"], { stdio: "inherit" });
  done++;
  log("OK", path.join(stage, "renders/demo.mp4"));
}

try {
  log("INFO", "H3 · local · one scene · workers=" + workers + " · render=" + (total === 3));
  await demo();
} catch (err) {
  log("ERROR", err.message + " · Check the source episode, audio and the failed step above");
  process.exitCode = 1;
} finally {
  const failed = Number(done !== total);
  step = "summary";
  log(failed ? "ERROR" : "OK", "total=" + total + " success=" + done + " failed=" + failed +
    " skipped=" + (total - done - failed) + " retries=0 elapsed=" + (Date.now() - started) + "ms");
}
