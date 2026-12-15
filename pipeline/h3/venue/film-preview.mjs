// Render a single authored unit in isolation, including proposals without Atlas shells.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { ROOT, episodeDir, readJson, writeJson } from "../../lib/common.mjs";
import { barPlace, placeOfBar } from "../../lib/atlas-sites.mjs";
import { buildH3Episode } from "../build.mjs";
import { bindEpisode, readLayouts, layoutFor, zoneStateOn } from "../compile/layout.mjs";
import { buildSet } from "../compile/set.mjs";
import { filmPlan, installFilmSet, loadFilmSets } from "./film-sets.mjs";
import { readScenes } from "./fit/requirements.mjs";

const start = Date.now();
function log(level, step, message) {
  const color = { INFO: 36, STEP: "1;34", OK: 32, ERROR: "1;31" }[level];
  const line = new Date().toTimeString().slice(0, 8) + " [" + level + "] [T:main] [STEP:" + step + "] " + message;
  process.stderr.write((process.stderr.isTTY ? "\x1b[" + color + "m" + line + "\x1b[0m" : line) + "\n");
}

function buildView({ entry, bar, n }, layouts, resolve) {
  const { place, site, look } = entry;
  const day = bar.day ?? bar.cold_day ?? bar.exhibit_day ?? bar.memory_day ?? 0;
  const layout = structuredClone(layoutFor(layouts, entry, barPlace(bar.text)));
  for (const z of layout.zones) z.state = zoneStateOn(place, z.id, day) || z.state;
  const spec = resolve({ place, day, scene: n, layout });
  const set = buildSet(spec.layout, { name: place, day, hour: 12, blackout: false, site, place, look, bar: bar.text });
  installFilmSet(set, spec);
  const shots = spec.views.map(({ eye, target, fov }, i) => ({
    t0: 2 * i, t1: 2 * (i + 1), pos0: eye, pos1: eye, look0: target, look1: target, fov,
  }));
  const scene = { title: place, duration: 2 * shots.length, camera: { fov: 60, shots }, actors: {}, audio: {} };
  return { world: set.world, cast: { actors: {} }, scene };
}

async function preview() {
  const { positionals, values: { unit, place, scene } } = parseArgs({ allowPositionals: true,
    options: { unit: { type: "string" }, place: { type: "string" }, scene: { type: "string" } } });
  if (!unit || positionals.length !== 1) throw new Error("Expected <episode> --unit <id> [--place <name>] [--scene <n>]");
  const ep = readJson(path.join(episodeDir(positionals[0]), "episode.json"));
  const plan = filmPlan(ep), resolve = await loadFilmSets(ep, { unit });
  bindEpisode(ep);
  const layouts = readLayouts(), rooms = new Map();
  for (const item of readScenes(ep)) {
    const entry = placeOfBar(ep.front, item.bar.text);
    if (plan.get(entry?.place) !== unit || (place && place !== entry.place) || (scene && Number(scene) !== item.n)) continue;
    if (!rooms.has(entry.place)) rooms.set(entry.place, { ...item, entry });
  }
  if (!rooms.size) throw new Error("No matching scene for " + unit);
  const dir = path.join(ROOT, "episodes", "_venue_" + unit, "film", ep.episode_id,
    scene ? "s" + Number(scene) : place ? place.replaceAll(" ", "_") : "all");
  const report = { unit, episode: ep.episode_id, complete: false, rooms: [], sheets: [] };
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "review.json");
  writeJson(file, report);
  log("INFO", unit, rooms.size + " places, daylight, 1 worker, headless Chromium, local review");
  const counts = {};
  for (const [name, item] of rooms) {
    const id = "s" + String(item.n).padStart(2, "0") + "_" + name.replaceAll(" ", "_");
    log("STEP", id, (report.rooms.length + 1) + "/" + rooms.size + " build");
    const stage = buildView(item, layouts, resolve);
    const target = path.join(dir, "stages", id);
    fs.mkdirSync(target, { recursive: true });
    for (const [key, value] of Object.entries(stage)) writeJson(path.join(target, key + ".json"), value);
    await buildH3Episode(target, { skipCheck: true });
    counts[id] = stage.scene.camera.shots.length;
    report.rooms.push({ id, views: counts[id], prefabs: stage.world.prefabs.length, filmSet: stage.world.filmSet });
  }
  const result = spawnSync("python", [path.join(ROOT, "pipeline/h3/venue/sheets.py"), dir, JSON.stringify(counts)],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], timeout: 1800000, windowsHide: true });
  if (result.status !== 0) throw result.error ?? new Error("Capture failed for " + unit);
  report.retries = JSON.parse(result.stdout).retries;
  report.sheets = Array.from({ length: Math.ceil(rooms.size / 4) }, (_, i) => "sheet-" + String(i + 1).padStart(2, "0") + ".jpg");
  report.complete = true;
  writeJson(file, report);
  log("OK", "summary", "total=" + rooms.size + " success=" + rooms.size + " failed=0 skipped=0 retries=" +
    report.retries + " elapsed=" + (Date.now() - start) + "ms " + file);
}

preview().catch(error => { log("ERROR", "preview", error.stack); process.exitCode = 1; });
