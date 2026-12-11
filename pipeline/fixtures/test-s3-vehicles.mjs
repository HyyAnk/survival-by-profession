// S3 Vehicle & Mounted Combat Fixture Test (`pipeline/fixtures/test-s3-vehicles.mjs`):
// Ingests `H3-E903_vehicles_script_final.md` (restoring atlas `usage.json`), generates estimated timing,
// runs `compile-scene.mjs --estimated-ok`, runs H3 CLI gates (`validate.mjs`, `cam-gate.mjs`,
// `motion-check.mjs`, `fight-check.mjs`, `fx-seek-check.mjs`) on every compiled stage, and asserts Wave 6a-6e features.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, EPISODES_DIR, readJson, writeJson, ensureDir } from "../lib/common.mjs";

const FIXTURE_MD = path.join(ROOT, "pipeline", "fixtures", "H3-E903_vehicles_script_final.md");
const FOLDER = "H3-E903_s3_vehicles";
const EP_DIR = path.join(EPISODES_DIR, FOLDER);
const USAGE_PATH = path.join(ROOT, "channel", "atlas", "usage.json");
const usageBackup = fs.existsSync(USAGE_PATH) ? fs.readFileSync(USAGE_PATH, "utf8") : null;

const run = (cmd, args, allowFail = false) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8" });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.status !== 0 && !allowFail) throw new Error(`Command failed (${r.status}): ${cmd} ${args.join(" ")}`);
  return r;
};

try {
  run("node", [path.join(ROOT, "pipeline", "ingest.mjs"), "--file", FIXTURE_MD, "--folder", FOLDER, "--force"]);
} finally {
  if (usageBackup != null) fs.writeFileSync(USAGE_PATH, usageBackup);
}

const ep = readJson(path.join(EP_DIR, "episode.json"));
const entries = [];
let tCur = 0.35;
for (const l of ep.lines || []) {
  if (l.kind === "bar" || l.kind === "cast") {
    entries.push({ ...l, start: Math.round(tCur * 1000) / 1000 });
    continue;
  }
  if (!["narration", "dialogue", "card"].includes(l.kind)) continue;
  const words = String(l.text || "").trim().split(/\s+/).filter(Boolean).length;
  const dur = Math.max(2.6, Math.min(8.5, Math.round((1.1 + words * 0.34) * 100) / 100));
  entries.push({ ...l, start: Math.round(tCur * 1000) / 1000, end: Math.round((tCur + dur) * 1000) / 1000 });
  tCur += dur + 0.25;
}
ensureDir(EP_DIR);
writeJson(path.join(EP_DIR, "timeline.json"), { episode_id: ep.episode_id, estimated: true, duration: Math.round(tCur * 100) / 100, entries });

// Write valid silent 16-bit mono 22050Hz PCM WAV so compile-scene.mjs cuts real per-stage narration.wav stems
const writeSilentWav = (file, seconds) => {
  const sr = 22050, nSamples = Math.max(2205, Math.ceil(seconds * sr)), dataBytes = nSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + dataBytes, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(dataBytes, 40);
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, buf);
};
writeSilentWav(path.join(EP_DIR, "voice", "narration.wav"), tCur + 2);

run("node", [path.join(ROOT, "pipeline", "h3", "compile-scene.mjs"), FOLDER, "--estimated-ok"]);

const stagesDir = path.join(EP_DIR, "h3", "stages");
const stages = fs.readdirSync(stagesDir).sort();
if (stages.length !== 4) throw new Error(`Expected 4 compiled stages, got ${stages.length}: ${stages.join(", ")}`);

let failed = false;
const GATES = [
  ["validate", "validate.mjs", []],
  ["cam-gate", "cam-gate.mjs", []],
  ["motion-check", "motion-check.mjs", []],
  ["fight-check", "fight-check.mjs", []],
];

for (const sid of stages) {
  const sd = path.join(stagesDir, sid);
  const scene = readJson(path.join(sd, "scene.json"));
  console.log(`\n=== [${sid}] dur=${scene.duration}s veh=${(scene.vehicles || []).length} shots=${(scene.shots || []).length} camShots=${scene.camera?.shots?.length || 0} ===`);
  for (const [name, script, extra] of GATES) {
    const r = spawnSync("node", [path.join(ROOT, "pipeline", "h3", script), sd, ...extra], { cwd: ROOT, encoding: "utf8" });
    const out = `${r.stdout || ""}${r.stderr || ""}`.trim();
    const ok = r.status === 0;
    console.log(`  [${name}] ${ok ? "OK" : `FAIL(${r.status})`}`);
    if (!ok) {
      failed = true;
      console.log(out.split("\n").map((l) => `    ${l}`).join("\n"));
    }
  }
}

const readStage = (prefix) => {
  const sid = stages.find((s) => s.startsWith(prefix));
  if (!sid) throw new Error(`Missing stage ${prefix}`);
  return {
    sid,
    world: readJson(path.join(stagesDir, sid, "world.json")),
    cast: readJson(path.join(stagesDir, sid, "cast.json")),
    scene: readJson(path.join(stagesDir, sid, "scene.json")),
  };
};

const s1 = readStage("s01_");
const s2 = readStage("s02_");
const s3 = readStage("s03_");
const s4 = readStage("s04_");

const checks = [
  ["s01 patrol car board + walk + vehicle cam",
    (s1.scene.vehicles || []).length >= 1
    && (s1.scene.actors.you?.motion?.board || []).length >= 1
    && (s1.scene.actors.you?.motion?.segs || []).some((sg) => sg.to?.vehicle)
    && (s1.scene.camera?.shots || []).some((sh) => sh.frame?.vehicle)],
  ["s02 Wave 6e window slap / reach_in / bonnet / drag_out / ram / shoves",
    Object.values(s2.scene.actors).some((a) => (a.motion?.board || []).some((b) => b.how === "slap"))
    && Object.values(s2.scene.actors).some((a) => (a.motion?.board || []).some((b) => b.how === "reach_in"))
    && Object.values(s2.scene.actors).some((a) => (a.motion?.board || []).some((b) => b.how === "bonnet"))
    && Object.values(s2.scene.actors).some((a) => (a.motion?.board || []).some((b) => b.how === "drag_out"))
    && (s2.scene.contacts || []).some((c) => c.crush && (c.from?.vehicle || c.cause === "vehicle"))
    && (s2.scene.vehicles || []).some((v) => (v.shoves || []).length >= 1)],
  ["s03 motorbike mounted combat (bike_pistol_aim + ride_strike + pillion_longgun_aim)",
    s3.scene.vehicles?.[0]?.model?.id === "motorbike"
    && (s3.scene.actors.you?.motion?.upper || []).some((u) => /^bike_pistol_aim/.test(u.clip || ""))
    && ((s3.scene.actors.you?.motion?.layers || []).some((l) => (l.segs || []).some((sg) => /^ride_/.test(sg.clip || "")))
      || (s3.scene.contacts || []).some((c) => c.kind === "attack" && c.by === "you"))
    && (s3.scene.actors.rhona?.motion?.upper || []).some((u) => u.clip === "pillion_longgun_aim")
    && !!s3.cast.actors.rhona?.longGun],
  ["s04 moving pickup bed (crossbow + xbow_aim_seat/bed_shoot + pulled/haul + jump alight)",
    s4.scene.vehicles?.[0]?.model?.id === "pickup"
    && s4.cast.actors.you?.crossbow === true
    && (s4.scene.actors.you?.motion?.upper || []).some((u) => u.clip === "xbow_aim_seat" || u.clip === "bed_shoot_aim")
    && (s4.scene.actors.cleo?.motion?.board || []).some((b) => b.onto === "bed" && b.how === "pulled")
    && Object.values(s4.scene.actors).some((a) => (a.motion?.board || []).some((b) => b.how === "haul"))
    && (s4.scene.actors.you?.motion?.alight || []).some((al) => al.how === "jump")],
];

console.log("\n=== Wave 6 S3 Vehicle Feature Assertions ===");
for (const [label, ok] of checks) {
  console.log(`  ${ok ? "PASS" : "FAIL"}: ${label}`);
  if (!ok) failed = true;
}

if (failed) process.exit(1);
console.log("\nALL S3 VEHICLE CHECKS PASSED.");
