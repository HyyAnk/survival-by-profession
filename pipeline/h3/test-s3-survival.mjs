// End-to-end S3 Scene Compiler test for Wave 7 survival life kit (`H3-E904_script_final.md`):
//   (1) Search kitchen (drawers, fridge, shelf, bag, read label) -> rows 50-51
//   (2) Board window + chain door (plank, hammer, nails, board_up, chain_handles) -> rows 52-53
//   (3) Camp & comms (lighter/lantern, eat_can, tally_wall, type_keyboard + mouse_click + hand_tremble, radio_talk) -> rows 54-57
//   (4) Watch + restraint (keep_watch_sit, look_out_window, zip_tie_wrists + zip_tied + bound_sit) -> rows 55, 58
//   (5) Verifies 0 Wave 7 survival verb gaps, validate.mjs, motion-check.mjs (0 pops), and build + fx-seek-check.mjs
//
// Run (after SA7 compile/survival.mjs + validate.mjs kit.id fix are merged):
//   node pipeline/h3/test-s3-survival.mjs
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, readJson, writeJson, ensureDir } from "../lib/common.mjs";

const FIXTURE_MD = path.join(ROOT, "pipeline", "fixtures", "H3-E904_script_final.md");
const USAGE_FILE = path.join(ROOT, "channel", "atlas", "usage.json");
const EP_FOLDER = "H3-E904_building_caretaker_zombie";
const EP_DIR = path.join(ROOT, "episodes", EP_FOLDER);

const SURVIVAL_CLIP_SET = new Set([
  // Row 50
  "open_drawer_low", "open_drawer_mid", "open_drawer_high", "shut_drawer", "shut_drawer_hip",
  "rummage_drawer", "open_cabinet", "open_fridge", "open_locker", "search_shelf", "check_under",
  // Row 51
  "rummage_bag", "stuff_bag", "bag_on", "bag_off", "read_label", "search_body", "count_supplies",
  // Row 52
  "hold_board", "hammer_nail", "hammer_nail_high", "wedge_chair", "tip_furniture",
  "stack_lift", "test_barricade", "peek_gap",
  // Row 53
  "chain_handles", "tie_rope", "tape_wrap",
  // Row 54
  "eat_can", "eat_hands", "drink_bottle", "drink_share", "cook_stir",
  "light_match", "light_lighter", "light_lantern",
  // Row 55
  "bedroll_lay", "sleep_side", "sleep_back", "wake_start", "wake_slow",
  "keep_watch_sit", "look_out_window", "rest_head_hands", "tally_wall",
  // Row 56
  "bandage_self", "bandage_other", "wash_face", "sharpen_blade", "clean_gun",
  "write_notebook", "read_map_table",
  // Row 57
  "type_keyboard", "mouse_click", "scroll_phone", "radio_talk",
  "load_magazine", "hand_tremble", "count_rounds",
  // Row 58
  "zip_tie_wrists", "zip_tied", "bound_stand", "bound_sit", "bound_walk",
  "cuff_to_rail", "untie", "hug_knees_up", "sit_wall_up",
]);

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
    const dur = Math.max(2.8, Math.min(7.5, Math.round((words / 2.2 + 1.0) * 1000) / 1000));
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

function collectClips(scene) {
  const out = new Set();
  for (const a of Object.values(scene.actors || {})) {
    const m = a?.motion || {};
    for (const s of m.segs || []) if (s?.clip) out.add(s.clip);
    for (const s of m.upper || []) if (s?.clip) out.add(s.clip);
    for (const s of m.add || []) if (s?.clip) out.add(s.clip);
    for (const l of m.layers || []) for (const s of l?.segs || []) if (s?.clip) out.add(s.clip);
  }
  return out;
}

let usageBackup = null;
let hadUsage = false;
if (fs.existsSync(USAGE_FILE)) {
  usageBackup = fs.readFileSync(USAGE_FILE, "utf8");
  hadUsage = true;
}

const fails = [];
const assert = (cond, msg) => {
  if (!cond) {
    fails.push(msg);
    console.error(`  FAIL ${msg}`);
  } else {
    console.log(`  PASS ${msg}`);
  }
};

try {
  console.log("[1/4] Ingesting H3-E904 fixture...");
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

  console.log("[3/4] Checking Wave 7 survival life contracts & 0 survival gaps...");
  const stageData = stageNames.map((name) => {
    const dir = path.join(stagesDir, name);
    return {
      name,
      dir,
      scene: readJson(path.join(dir, "scene.json")),
      world: readJson(path.join(dir, "world.json")),
      cast: readJson(path.join(dir, "cast.json")),
    };
  });

  const allClips = new Set();
  for (const st of stageData) {
    for (const c of collectClips(st.scene)) allClips.add(c);
  }
  const wave7ClipsUsed = [...allClips].filter((c) => SURVIVAL_CLIP_SET.has(c));
  assert(wave7ClipsUsed.length >= 12, `uses >= 12 Wave 7 clips across rows 50-58 (${wave7ClipsUsed.length}: ${wave7ClipsUsed.join(", ")})`);

  // Row 50-51 (stage 1): kitchen search, placedItems, items, motion.items, itemKeys
  const s1 = stageData[0].scene;
  const s1Clips = collectClips(s1);
  assert(
    (s1.placedItems || []).length >= 1 || (stageData[0].world.prefabs || []).some((p) => p?.type === "kit_item"),
    "s01 places kitchen furniture (placedItems or kit_item prefabs)"
  );
  assert((s1.items || []).length >= 1, `s01 compiles movable scene.items (${(s1.items || []).length})`);
  assert((s1.actors?.you?.motion?.items || []).length >= 1, `s01 compiles actor motion.items hand-offs (${(s1.actors?.you?.motion?.items || []).length})`);
  assert((s1.itemKeys || []).length >= 1, `s01 compiles furniture joint itemKeys (${(s1.itemKeys || []).length})`);
  assert(["open_drawer_low", "open_drawer_mid", "open_drawer_high", "rummage_drawer"].some((c) => s1Clips.has(c)), "s01 plays drawer search clip");
  assert(s1Clips.has("open_fridge") && s1Clips.has("search_shelf"), "s01 plays open_fridge + search_shelf");
  assert(s1Clips.has("stuff_bag") || s1Clips.has("rummage_bag"), "s01 plays bag search/stow clip");

  // Row 52-53 (stage 2): board_up + hammer + chain_handles
  const s2 = stageData[1].scene;
  const w2 = stageData[1].world;
  const s2Clips = collectClips(s2);
  assert((w2.prefabs || []).some((p) => p?.type === "board_up"), "s02 places board_up prefab on front window");
  assert(["hold_board", "hammer_nail", "hammer_nail_high", "peek_gap"].some((c) => s2Clips.has(c)), "s02 plays window boarding clips");
  assert(s2Clips.has("chain_handles"), "s02 plays chain_handles on front door");

  // Row 54-57 (stage 3): lantern/fire fx + eat_can + tally + PC + tremble + radio
  const s3 = stageData[2].scene;
  const s3Clips = collectClips(s3);
  assert(["light_lighter", "light_lantern", "light_match"].some((c) => s3Clips.has(c)), "s03 plays fire-lighting clip");
  assert((s3.fx || []).length >= 1, `s03 compiles flame/fire fx (${(s3.fx || []).length})`);
  assert(s3Clips.has("eat_can") && s3Clips.has("tally_wall"), "s03 plays eat_can + tally_wall");
  assert(s3Clips.has("type_keyboard") && s3Clips.has("mouse_click"), "s03 plays type_keyboard + mouse_click");
  assert(s3Clips.has("hand_tremble") && s3Clips.has("radio_talk"), "s03 plays hand_tremble + radio_talk");
  assert((s3.speech || []).length >= 1, "s03 compiles radio dialogue speech");

  // Row 55 & 58 (stage 4): watch + window peek + zip-tie pair + bound_sit
  const s4 = stageData[3].scene;
  const s4Clips = collectClips(s4);
  assert(s4Clips.has("keep_watch_sit") && s4Clips.has("look_out_window"), "s04 plays keep_watch_sit + look_out_window");
  assert(s4Clips.has("zip_tie_wrists") && s4Clips.has("zip_tied"), "s04 plays zip_tie_wrists + zip_tied pair");
  assert(s4Clips.has("bound_sit") || s4Clips.has("bound_stand"), "s04 transitions captive to bound_sit / bound_stand");

  const bind = s4.actors.you.motion.items.find(e => e.act === "bind");
  assert(bind?.to?.actor === "stranger" && s4.items.some(it => it.id === bind.item && it.kit?.id === "zip_tie"),
    "s04 attaches the zip tie to the stranger's wrists");
  const segs = s4.actors.stranger.motion.segs;
  const tied = segs.findIndex(s => s.clip === "zip_tied");
  assert(tied >= 0 && segs[tied + 1]?.t0 >= segs[tied].t0 + 2.6 - 0.001, "s04 preserves the complete paired clip");

  // Check 0 gaps on Wave 7 survival verbs
  const report = readJson(path.join(h3Dir, "compile_report.json"));
  const survivalGapRe = /scroll|type|keyboard|mouse|tremble|shake|chain|drawer|fridge|shelf|rummage|bag|board|plank|hammer|nail|lantern|lighter|spoon|tally|watch|window|radio|zip.?tie|bound/i;
  const survivalGaps = (report.gaps || []).filter((g) => g?.kind === "move" || survivalGapRe.test(String(g?.what || "")));
  assert(survivalGaps.length === 0, `0 Wave 7 survival verb gaps (found ${survivalGaps.length}${survivalGaps.length ? ": " + survivalGaps.map((g) => g.what).join(" | ") : ""})`);

  console.log("[4/4] Running validate, motion-check, and fx-seek-check...");
  for (const st of stageData) {
    runNode("pipeline/h3/validate.mjs", [st.dir]);
    console.log(`  PASS ${st.name} validate.mjs`);
    const mcJson = path.join(st.dir, "_motion_check.json");
    runNode("pipeline/h3/motion-check.mjs", [st.dir, "--json", mcJson]);
    const mcReport = readJson(mcJson);
    const pops = Object.values(mcReport.actors || {}).reduce((n, a) => n + (a.pops?.length || 0), 0);
    assert(pops === 0, `${st.name} motion-check.mjs 0 pops (got ${pops})`);
  }

  // Build stage 3 (has fire fx + placedItems + items) and run fx-seek-check.mjs
  const seekStage = stageData[2];
  runNode("pipeline/h3/build.mjs", [seekStage.dir]);
  console.log(`  PASS ${seekStage.name} build.mjs`);
  runNode("pipeline/h3/fx-seek-check.mjs", [seekStage.dir]);
  console.log(`  PASS ${seekStage.name} fx-seek-check.mjs`);
} finally {
  if (hadUsage) fs.writeFileSync(USAGE_FILE, usageBackup);
  else if (fs.existsSync(USAGE_FILE)) fs.unlinkSync(USAGE_FILE);
}

if (fails.length) {
  console.error(`\nFAILED (${fails.length}):\n - ${fails.join("\n - ")}`);
  process.exit(1);
}
console.log("\nALL S3 WAVE 7 SURVIVAL TESTS PASSED");
