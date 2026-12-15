import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson } from "../../lib/common.mjs";
import { softenDye } from "../compile/wardrobe-colour.mjs";
import { pickSamples } from "./samples.mjs";
import { captureSamples } from "./capture.mjs";

function log(level, message) {
  const tint = { STEP: "1;34", OK: "32", WARN: "33" }[level];
  const line = new Date().toISOString() + " [" + level + "] [STEP:wardrobe] " + message;
  console.log(process.stdout.isTTY ? "\x1b[" + tint + "m" + line + "\x1b[0m" : line);
}

function loadPlace(videoDir, place, windows) {
  const dir = path.join(videoDir, "assets", ...(place.id ? ["places", place.id] : []));
  const scene = readJson(path.join(dir, "scene.json"));
  if (!scene.compiled?.filmQA?.colour) return [];
  const cast = readJson(path.join(dir, "cast.json"));
  const world = readJson(path.join(dir, "world.json"));
  return pickSamples({ scene, cast, world, place, windows }).map(sample => ({ ...sample, dir, scene, cast }));
}

function correct(samples, results) {
  const changes = new Set(), files = new Map();
  for (const [i, { conflicts }] of results.entries()) {
    const { dir, cast, scene, others } = samples[i];
    for (const { costume } of others) {
      if (!conflicts.includes(costume.id) || costume.locked || changes.has(costume) ||
          softenDye(costume.dye) === costume.dye) continue;
      costume.soften();
      changes.add(costume);
      files.set(path.join(dir, "cast.json"), cast);
      files.set(path.join(dir, "scene.json"), scene);
    }
  }
  return { files, changed: [...changes].map(c => c.id) };
}

// Only the disposable build is adjusted. A fresh build always starts with the compiler's palette.
export function reviewWardrobe(videoDir, { places = [{ start: 0 }], windows = [], skipCheck = false } = {}, capture = captureSamples) {
  const started = Date.now();
  const output = path.join(videoDir, "wardrobe-review.json");
  fs.rmSync(output, { force: true });
  if (skipCheck) return;
  const samples = places.flatMap(place => loadPlace(videoDir, place, windows)).sort((a,b) => a.at - b.at);
  if (!samples.length) return;
  log("STEP", `HyperFrames · ${samples.length} samples · ${places.length} places · workers=1`);
  const before = capture(videoDir, samples);
  const { files, changed } = correct(samples, before);
  const originals = new Map();
  try {
    for (const [file, value] of files) {
      originals.set(file, fs.readFileSync(file));
      writeJson(file, value);
    }
    if (changed.length) log("STEP", `Rechecking ${changed.length} adjusted costumes`);
    const after = changed.length ? capture(videoDir, samples) : before;
    const skipped = after.filter(r => !r.measured.length).length;
    const warnings = after.filter(r => r.conflicts.length).length;
    const report = { status: warnings || skipped ? "review" : "pass", changed, skipped, warnings,
      ...(changed.length ? { before } : {}), samples: after };
    writeJson(output, report);
    log(report.status === "pass" ? "OK" : "WARN", `total=${after.length} checked=${after.length - skipped} skipped=${skipped} warnings=${warnings} retries=${Number(!!changed.length)} elapsed=${Date.now() - started}ms · ${output}`);
    return report;
  } catch (error) {
    for (const [file, data] of originals) fs.writeFileSync(file, data);
    throw error;
  }
}
