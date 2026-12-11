// End-to-end S3 Scene Compiler test for:
//   (1) road vehicles (boarding, riding, dialogue in-car, swerves, brakes, shoves, crush, alighting, vehicle-cam)
//   (2) vehicle combat Wave 6d/6e (window aim, bonnet climb, drag-out, pickup bed shoot, motorbike melee + pistol + skid)
//   (3) > 12 crowds inside combat (doorway handoffs promotion, gunfire crowdKills, grenade crowd blast, door flood, living crowd evacs)
//   (4) locomotion & obstacle/corpse avoidance (booking_desk detour, corpse sidestep)
//
// Run: node pipeline/h3/test-s3-vehicles-crowds.mjs
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { ROOT, readJson, writeJson, ensureDir } from "../lib/common.mjs";

const FIXTURE_MD = path.join(ROOT, "pipeline", "fixtures", "H3-E903_script_final.md");
const USAGE_FILE = path.join(ROOT, "channel", "atlas", "usage.json");
const EP_FOLDER = "H3-E903_riot_police_officer_zombie";
const EP_DIR = path.join(ROOT, "episodes", EP_FOLDER);

function runNode(scriptRel, args = []) {
  const r = spawnSync("node", [path.join(ROOT, scriptRel), ...args], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: "pipe",
  });
  if (r.status !== 0) {
    throw new Error(`${scriptRel} ${args.join(" ")} failed (exit ${r.status}):\n${r.stdout}\n${r.stderr}`);
  }
  return r.stdout;
}

function buildEstimatedTimeline(ep) {
  const entries = [];
  let t = 0.35;
  const segments = [];
  const segStarts = new Map();
  let curSeg = null;
  for (const l of ep.lines || []) {
    if (l.kind === "bar") {
      if (curSeg != null && curSeg !== l.segment) {
        segments.push({ segment: curSeg, start: segStarts.get(curSeg), end: Math.round(t * 1000) / 1000 });
        t += 0.6;
      }
      curSeg = l.segment;
      if (!segStarts.has(curSeg)) segStarts.set(curSeg, Math.round(t * 1000) / 1000);
      entries.push({ ...l, start: Math.round(t * 1000) / 1000 });
      t += 0.5;
      continue;
    }
    if (l.kind === "cast" || l.kind === "stage" || l.kind === "show") {
      entries.push({ ...l, start: Math.round(t * 1000) / 1000 });
      continue;
    }
    if (l.kind === "card") {
      const start = Math.round(t * 1000) / 1000;
      t += 1.6;
      entries.push({ ...l, start, end: Math.round(t * 1000) / 1000 });
      continue;
    }
    const words = String(l.text || "").trim().split(/\s+/).filter(Boolean).length;
    const dur = Math.max(2.6, Math.min(7.5, Math.round((words / 2.3 + 0.9) * 1000) / 1000));
    const start = Math.round(t * 1000) / 1000;
    const end = Math.round((t + dur) * 1000) / 1000;
    t = Math.round((end + 0.35) * 1000) / 1000;
    entries.push({ ...l, start, end });
  }
  if (curSeg != null) {
    segments.push({ segment: curSeg, start: segStarts.get(curSeg), end: Math.round(t * 1000) / 1000 });
  }
  return {
    voice: "estimated:test",
    speed: 1.0,
    estimated: true,
    duration: Math.round((t + 1.0) * 1000) / 1000,
    segments,
    parts: [{ part: 1, start: 0.35, end: Math.round(t * 1000) / 1000 }],
    entries,
  };
}

let usageBackup = null;
let hadUsage = false;
if (fs.existsSync(USAGE_FILE)) {
  usageBackup = fs.readFileSync(USAGE_FILE, "utf8");
  hadUsage = true;
}

const fails = [];
const assert = (cond, msg) => {
  if (!cond) fails.push(msg);
  else console.log(`  PASS ${msg}`);
};

try {
  console.log("[1/4] Ingesting H3-E903 fixture...");
  runNode("pipeline/ingest.mjs", ["--file", FIXTURE_MD, "--force"]);
  const ep = readJson(path.join(EP_DIR, "episode.json"));
  ensureDir(path.join(EP_DIR, "voice"));
  const tl = buildEstimatedTimeline(ep);
  writeJson(path.join(EP_DIR, "timeline.json"), tl);
  writeJson(path.join(EP_DIR, "voice", "voice.json"), { lines: {} });
  const wavPath = path.join(EP_DIR, "voice", "narration.wav");
  const ff = spawnSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", String(Math.ceil(tl.duration + 2)), wavPath], { stdio: "pipe" });
  if (ff.status !== 0) throw new Error(`ffmpeg silent wav failed: ${ff.stderr?.toString()}`);

  console.log("[2/4] Compiling S3 stages...");
  const compOut = runNode("pipeline/h3/compile-scene.mjs", [EP_FOLDER, "--estimated-ok"]);
  console.log(compOut.trim());

  const h3Dir = path.join(EP_DIR, "h3");
  const stagesDir = path.join(h3Dir, "stages");
  const stageNames = fs.readdirSync(stagesDir).sort();
  assert(stageNames.length === 4, `compiled 4 stages (${stageNames.join(", ")})`);

  console.log("[3/4] Checking vehicle, crowd combat, and locomotion contracts...");
  const s1 = readJson(path.join(stagesDir, stageNames[0], "scene.json"));
  const s2 = readJson(path.join(stagesDir, stageNames[1], "scene.json"));
  const s3 = readJson(path.join(stagesDir, stageNames[2], "scene.json"));
  const s4 = readJson(path.join(stagesDir, stageNames[3], "scene.json"));

  // S1: road car + stalled obstacle + combat + dialogue + vehicle-cam
  assert((s1.vehicles || []).length >= 2, `s01 has primary + stalled obstacle vehicles (${(s1.vehicles || []).length})`);
  assert(s1.vehicles?.[0]?.crush === true, "s01 primary car has crush: true");
  assert(Array.isArray(s1.vehicles?.[0]?.shoves) && s1.vehicles[0].shoves.length >= 1, "s01 primary car shoves stalled vehicle");
  assert(s1.ballistics === true, "s01 ballistics: true enabled");
  assert((s1.actors?.you?.motion?.ride || []).length >= 1, "s01 hero has vehicle ride track");
  assert((s1.actors?.kit?.motion?.aim || []).length >= 1, "s01 kit aims from window");
  assert((s1.shots || []).length >= 2, `s01 fires multiple aimed rounds (${(s1.shots || []).length})`);
  assert((s1.camera?.shots || []).some((c) => c.frame?.vehicle), "s01 uses vehicle-cam rigs");

  // S2: pickup bed + grenade blast + > 12 dead crowd
  assert(s2.vehicles?.[0]?.model?.id === "pickup", `s02 primary vehicle is pickup (${s2.vehicles?.[0]?.model?.id})`);
  assert((s2.crowds || []).some((c) => c.kind !== "living"), "s02 packages excess (>12) dead into scene.crowds");
  assert((s2.fx || []).some((f) => f.kind === "grenade"), "s02 compiles thrown grenade fx");
  assert((s2.actors?.kit?.motion?.ride || []).some((r) => r.onto === "bed" || r.seat === "bed"), "s02 kit rides in pickup bed");
  assert((s2.actors?.you?.motion?.alight || []).length >= 1, "s02 hero bails out (alight event)");
  assert((s2.crowdKills || []).length >= 1 || (s2.fx || []).some((f) => f.kind === "grenade"), "s02 engages dead crowd via crowdKills / grenade blast");

  // S3: motorbike mount + pillion + melee/pistol + skid stunt
  assert(s3.vehicles?.[0]?.model?.id === "motorbike", "s03 primary vehicle is motorbike");
  assert((s3.vehicles?.[0]?.stunts || []).some((st) => st.kind === "skid"), "s03 compiles motorbike skid stunt");
  assert((s3.actors?.you?.motion?.board || []).some((b) => b.vehicle === s3.vehicles[0].id && b.seat === "seat_driver"), "s03 hero mounts bike from foot");
  assert((s3.actors?.rhona?.motion?.board || []).some((b) => b.vehicle === s3.vehicles[0].id && b.seat === "seat_pillion" && b.hold === "you"), "s03 rhona boards pillion holding hero");
  assert((s3.contacts || []).length >= 1 && (s3.shots || []).length >= 1, "s03 mixes bike melee contacts + pistol shots");

  // S4: living + zombie crowds, promotions/handoffs, doorway flood, booking_desk obstacle routing
  assert((s4.crowds || []).some((c) => c.kind === "living"), "s04 compiles fleeing living crowd");
  assert((s4.crowds || []).some((c) => c.kind !== "living"), "s04 compiles zombie crowd");
  const hasPromoted = (s4.crowds || []).some((c) => Array.isArray(c.handoffs) && c.handoffs.length > 0)
    && Object.entries(s4.actors || {}).some(([id, a]) => /^crowd_z_/.test(id) && a.showAt != null);
  assert(hasPromoted, "s04 promotes crowd members into full fight actors via handoffs + showAt");
  const walkSegs = (s4.actors?.you?.motion?.segs || []).filter((sg) => Array.isArray(sg.to));
  assert(walkSegs.length >= 2, `s04 hero locomotion includes multiple move segments (${walkSegs.length})`);

  const report = readJson(path.join(h3Dir, "compile_report.json"));
  const unfulfilledArrivalGap = (report.gaps || []).some((g) => /asks for \d+ arriving, \d+ could come/.test(g.what || ""));
  assert(!unfulfilledArrivalGap, "s04 has zero unfulfilled arrival count gaps");

  console.log("[4/4] Running validate, fight-check, and motion-check on all 4 stages...");
  for (const name of stageNames) {
    const dir = path.join(stagesDir, name);
    runNode("pipeline/h3/validate.mjs", [dir]);
    console.log(`  PASS ${name} validate.mjs`);
    runNode("pipeline/h3/fight-check.mjs", [dir]);
    console.log(`  PASS ${name} fight-check.mjs`);
    runNode("pipeline/h3/motion-check.mjs", [dir]);
    console.log(`  PASS ${name} motion-check.mjs`);
  }
} finally {
  if (hadUsage) fs.writeFileSync(USAGE_FILE, usageBackup);
  else if (fs.existsSync(USAGE_FILE)) fs.unlinkSync(USAGE_FILE);
}

if (fails.length) {
  console.error(`\nFAILED (${fails.length}):\n - ${fails.join("\n - ")}`);
  process.exit(1);
}
console.log("\nALL S3 VEHICLE / CROWD / LOCOMOTION TESTS PASSED");
