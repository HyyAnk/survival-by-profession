// W10 isolated stage checker. Only the targeted draft is imported alongside production modules.
import { environmentOptions } from "../../channel/h3/engine/venue-environment.js";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { ROOT, writeJson } from "../lib/common.mjs";
import { buildH3Episode } from "./build.mjs";
import { camGate } from "./cam-gate.mjs";

const t0 = Date.now();
function log(level, step, message) {
  const color = { INFO: 36, STEP: "1;34", OK: 32, WARN: 33, ERROR: "1;31" }[level];
  const line = new Date().toTimeString().slice(0, 8) + " [" + level + "] [STEP:" + step + "] " + message;
  process.stderr.write((process.stderr.isTTY ? "\x1b[" + color + "m" + line + "\x1b[0m" : line) + "\n");
}

function python(script, ...args) {
  const proc = spawnSync("python", [path.join(ROOT, "pipeline/h3", script), ...args],
    { stdio: ["ignore", "pipe", "inherit"], encoding:"utf8", timeout: 30 * 60 * 1000 });
  if (proc.status !== 0) throw new Error(script + " failed: " + (proc.error?.message || proc.status));
  return proc.stdout;
}

async function check() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    hour:{type:"string"}, power:{type:"string"}, weather:{type:"string"},
    site: { type: "string" }, rooms: { type: "string" }, state: { type: "string", default: "clean" },
  } });
  const [id] = positionals;
  if (positionals.length !== 1 || !/^[a-z][a-z0-9_]*$/.test(id)) throw new Error("Expected one venue id");
  process.env.H3_CHECK_VENUE = id;
  const { STATE_NAMES } = await import("./venue/registry.mjs");
  const { checkTarget, checkPlan, compileCheckStage } = await import("./venue/check-stage.mjs");
  const { crowdIssues, dressingIssues, planIssues } = await import("./venue/gates.mjs");
  const { state, site } = values;
  if (!STATE_NAMES.includes(state)) throw new Error("Invalid state " + state);
  const environment=environmentOptions({state,hour:values.hour===undefined?12:Number(values.hour),weather:values.weather,power:values.power});
  const target = await checkTarget(id, site), plan = checkPlan(target);
  const all = plan.floors.flatMap(f => f.rooms);
  const selection = values.rooms?.split(",");
  if (selection?.some(name => !all.some(r => r.id === name))) throw new Error("Unknown room in " + values.rooms);
  const rooms = all.filter(r => !selection || selection.includes(r.id));
  if (!rooms.length || all.some(r => !/^[a-zA-Z0-9_-]+$/.test(r.id))) throw new Error("Invalid room list");
  const dir = path.join(ROOT, "episodes", "_venue_" + id, "h3", state);
  fs.mkdirSync(dir, { recursive: true });
  const reportFile = path.join(dir, "report.json");
  const source = fs.readFileSync(path.join(ROOT, "pipeline/h3/compile/venues", id + ".mjs"));
  const sha256 = createHash("sha256").update(source).digest("hex");
  const report = { id, state, environment, sha256, site: target.site, source: target.source, total: all.length,
    rooms: rooms.map(r => r.id), passed: false, complete: false, issues: planIssues(plan), sheets: [] };
  writeJson(reportFile, report);
  log("INFO", id, [target.site, target.source, state, rooms.length + " rooms", "1 worker, headless Chrome"].join(" · "));
  writeJson(path.join(dir, "plan.json"), plan);
  for (const [index, room] of rooms.entries()) {
    log("STEP", room.id, (index+1) + "/" + rooms.length + " compile, validate, build");
    const stageDir = path.join(dir, "stages", room.id);
    const stage = compileCheckStage(target, plan, room, state, stageDir, environment);
    const camera = await camGate(stage);
    report.issues.push(...dressingIssues(stage.world, room), ...crowdIssues(stage.world, room),
      ...camera.errors.map(msg => room.id + " " + msg));
    await buildH3Episode(stageDir, { skipCheck: true }); // includes validateH3Episode; no npx or network
  }
  python("plan-sheet.py", path.join(dir, "plan.json"), path.join(dir, "plan.png"));
  report.plans = plan.floors.map((f,i) => ({ level:f.level, file:i ? "plan-level-" + f.level + ".png" : "plan.png" }));
  const {retries} = JSON.parse(python("venue/sheets.py", dir, JSON.stringify(report.rooms)));
  report.retries = retries;
  report.sheets = Array.from({ length: Math.ceil(rooms.length/4) }, (_, i) => "sheet-" + String(i+1).padStart(2,"0") + ".jpg");
  report.complete = rooms.length === all.length;
  report.passed = !report.issues.length;
  report.finished = new Date().toISOString();
  report.elapsedSeconds = Math.round((Date.now()-t0)/1000);
  writeJson(reportFile, report);
  for (const issue of report.issues) log("WARN", id, issue);
  log(report.passed ? "OK" : "WARN", "summary", "rooms=" + rooms.length + " built=" + rooms.length +
    " skipped=" + (all.length-rooms.length) + " issues=" + report.issues.length + " retries=" + retries + " elapsed=" + report.elapsedSeconds + "s " + reportFile);
  if (!report.passed) process.exitCode = 1;
}

check().catch(error => { log("ERROR", "check", error.stack); process.exitCode = 2; });
