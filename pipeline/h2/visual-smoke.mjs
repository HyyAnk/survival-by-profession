// H2 — Automated Chrome Visual Smoke Test (Gói 3, 2026-11-22).
// Verifies the real browser rendering pipeline (things Node `regress.mjs` cannot see):
//   - Offline local GSAP + Hook Registry + zero console/page/network errors
//   - WebGL PLX28 plate parallax canvas rendering
//   - NO depth fade (the motion-31 atmos tint was removed 2026-11-23): a motion-31 shot renders pixel-identical to motion 30, no `at31_*`
//   - Motion 29 rim light (`rf29_*`) on a night shot, still with no `at31_*` depth tint
//   - no handheld drift / roll on a combat shot (removed 2026-11-23, even when the shot writes cam.handheld) + zero exposed black borders
//   - Lazy mount + LRU unmount cap (<= 2 live shots) + backward-seek pixel determinism
//
// Runs entirely inside `~/.cache/sbp/smoke/` — never writes into `episodes/`.
//
// Data (2026-11-23): by DEFAULT the smoke runs on a FROZEN fixture, `pipeline/h2/fixtures/smoke/` (fixture.json + plates/), so an
// episode being re-cut by another session can no longer turn the gate red — a red smoke now means the engine changed.
//
// Usage:
//   node pipeline/h2/visual-smoke.mjs [--keep]                        the frozen fixture (what `run.mjs h2-smoke` runs)
//   node pipeline/h2/visual-smoke.mjs --live [<ep dir>] [--keep]      pick the curated shots from a live episode (default H2-E018)
//   node pipeline/h2/visual-smoke.mjs --freeze [<ep dir>] [--parts <dir>]   re-freeze the fixture from an episode (its shots.json,
//       stages from h2/parts; --parts = another folder of part files, e.g. h2/parts/_bak, whose stages win), then run the smoke on it.
//   --day / --night / --combat / --tail <shot id>   (live / freeze) another curated shot for that role (it must still be that kind)
//   --engine <dir>   run with rig.js + stage.js from <dir> (bisecting: is a red check the engine or the data?)
//       Re-freeze only on purpose (the fixture lost a feature the checks need), and only from a state that passes.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, EPISODES_DIR, readJson, ensureDir, parseArgs } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { stageIndex, resolveFeeds, feedPlates } from "./feeds.mjs";
import { gpuStatus } from "../lib/gpu-guard.mjs";

const args = parseArgs();
// Do not launch headless Chrome when another render/TTS holds the shared GPU (owner rule + P1-4)
if (!args["force-gpu"]) {
  const gs = gpuStatus();
  if (gs.holder || (gs.jobs && gs.jobs.length)) {
    const who = gs.holder ? `${gs.holder.what} (pid ${gs.holder.pid})` : gs.jobs[0];
    console.error(`visual-smoke: GPU is currently busy (${who}) — skipping Chrome smoke to avoid colliding with active render (pass --force-gpu to override)`);
    process.exit(2);
  }
}
const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "smoke");
const DEFAULT_EP = path.join(EPISODES_DIR, "H2-E018_teacher_zombie");
const MODE = args.freeze ? "freeze" : (args.live || args._[0]) ? "live" : "fixture";
const absDir = (d) => (path.isAbsolute(d) ? d : path.resolve(d));

let epId, worldId, data, plateDir, shDay, shNight, shCombat, shTail, epDirName = "";
if (MODE === "fixture") {
  const fx = readJson(path.join(FIX, "fixture.json"), null);
  if (!fx) { console.error(`visual-smoke: no fixture at ${FIX} (make one: --freeze <ep dir>)`); process.exit(1); }
  epId = `fixture ${fx.source} @ ${fx.frozen}`;
  worldId = fx.world;
  plateDir = path.join(FIX, "plates");
  data = {
    cast: fx.cast,
    world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${worldId}.json`)),
    plates: fx.plates,
    env: fx.env || null,
    plateUrl: "assets/plates/{id}.jpg",
    insertUrl: "assets/inserts/{id}.jpg",
  };
  ({ day: shDay, night: shNight, combat: shCombat, tail: shTail } = fx.shots);
} else {
  const dir = absDir((typeof args.freeze === "string" && args.freeze) || (typeof args.live === "string" && args.live) || args._[0] || DEFAULT_EP);
  if (!fs.existsSync(path.join(dir, "shots.json"))) {
    console.error(`visual-smoke: missing shots.json in ${dir}`);
    process.exit(1);
  }
  epDirName = path.basename(dir);
  const ep = readJson(path.join(dir, "episode.json"));
  epId = ep.episode_id;
  worldId = ep.front.world.id;
  const plan = readJson(path.join(dir, "shots.json"));
  // a shots.json mid re-cut (no stage on its shots yet): take each shot's stage from the part files
  { const pd = path.join(dir, "h2", "parts"), st = {};
    if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd).filter((f) => /^p\d+\.json$/.test(f))) for (const s of readJson(path.join(pd, f)).shots || []) if (s.stage) st[s.id] = s.stage;
    for (const s of plan.shots || []) if (!s.stage && st[s.id]) s.stage = st[s.id]; }
  // --parts <dir> (freeze): those part files' stages WIN (an older backup of the parts, when the live episode lost the curated shots)
  if (MODE === "freeze" && typeof args.parts === "string") {
    const pd = absDir(args.parts), st = {};
    for (const f of fs.readdirSync(pd).filter((f) => /^p\d+.*\.json$/.test(f)).sort()) for (const s of readJson(path.join(pd, f)).shots || []) if (s.stage) st[s.id] = s.stage;
    for (const s of plan.shots || []) if (st[s.id]) s.stage = st[s.id];
  }
  const byId = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));
  plateDir = path.join(dir, "h2", "plates");
  data = {
    cast: readJson(path.join(dir, "h2", "cast.json")),
    world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${worldId}.json`)),
    plates: loadPlatesMeta(dir, { depth: true }),
    env: readJson(path.join(dir, "h2", "env.json"), null),
    plateUrl: "assets/plates/{id}.jpg",
    insertUrl: "assets/inserts/{id}.jpg",
  };
  // Pick curated shots covering: (1) day wide crowd + parallax, (2) night fire + rim lights, (3) combat (no handheld), (4) distinct tail shot
  const stageShots = (plan.shots || []).filter((s) => s.stage && s.stage.plate);
  const hasKm = (pl) => !!(data.plates[pl]?.depth && fs.existsSync(path.join(plateDir, `${pl}__kmap.png`)));
  const pickOr = (id, pred) => (byId[id] && byId[id].stage && pred(byId[id]) ? byId[id] : stageShots.find(pred) || stageShots[0]); // the curated id only while it still is that kind of shot (a re-cut changes it)
  const pickId = (role, id) => (typeof args[role] === "string" ? args[role] : id); // --day / --night / --combat / --tail <shot id>
  shDay = pickOr(pickId("day", "sh_s1_023"), (s) => hasKm(s.stage.plate) && s.stage.cam?.from && (s.stage.crowd || []).length > 0);
  shNight = pickOr(pickId("night", "sh_s5_028"), (s) => /(night|dark)/.test(s.stage.plate) && (s.stage.objects || []).some((o) => o.type === "fire" || o.type === "bonfire" || o.type === "glow"));
  shCombat = pickOr(pickId("combat", "sh_s1_034"), (s) => (s.stage.objects || []).some((o) => o.type === "gunfire") || (s.stage.actors || []).some((a) => (a.do || []).some((q) => q.strike)));
  shTail = pickOr(pickId("tail", "sh_s1_025"), (s) => s.id !== shDay.id && s.id !== shNight.id && s.id !== shCombat.id);
  // camera feeds resolved here, so a frozen shot needs no other shots of the episode
  const idx = stageIndex(dir);
  [shDay, shNight, shCombat, shTail] = [shDay, shNight, shCombat, shTail].map((s) => {
    const r = resolveFeeds(s.stage, idx, s.id);
    return { id: s.id, start: s.start, end: s.end, stage: r.stage };
  });
}
const hasKmap = (pl) => !!(data.plates[pl]?.depth && fs.existsSync(path.join(plateDir, `${pl}__kmap.png`)));

const cloneWith = (s, id, role, patch) => {
  const c = structuredClone(s);
  c.id = id;
  c._role = role;
  Object.assign(c.stage, patch);
  return c;
};

let shots = [
  // parallax forced on (stage.parallax: true): the WebGL path is tested even when the curated day shot has a door / plate twin
  cloneWith(shDay, `${shDay.id}_smoke_m30`, "day_m30", { motion: 30, atmos: false, parallax: true }), // a written atmos must do nothing (removed 2026-11-23)
  cloneWith(shDay, `${shDay.id}_smoke_m31`, "day_m31", { motion: 31, parallax: true, cam: { ...(shDay.stage.cam || {}), handheld: false } }),
  cloneWith(shNight, `${shNight.id}_smoke_night`, "night_m31", { motion: 31 }),
  cloneWith(shCombat, `${shCombat.id}_smoke_combat`, "combat_m31", { motion: 31, cam: { ...(shCombat.stage.cam || {}), roll: undefined, handheld: "action" } }), // a written handheld must do nothing (2026-11-23)
  cloneWith(shTail, `${shTail.id}_smoke_tail`, "tail_shot", { motion: 31 }),
];

// P1-4 (2026-11-30): additive motion 32-51 + opt-in kit smoke scenes (weather, darkness, 3-D boats, briefing,
// small fire/scavenge/traps, Master Take + motion 51 door cut-out). Only loaded in fixture mode so --live stays clean.
const m32File = path.join(FIX, "m32_51.json");
const baselinesDir = path.join(FIX, "baselines");
let extraRoles = [];
if (MODE === "fixture" && fs.existsSync(m32File)) {
  const m32 = readJson(m32File, { shots: [] });
  for (const s of m32.shots || []) {
    const c = structuredClone(s);
    c._role = s.role || s.id;
    c._sampleAt = s.sample_at ?? 0.5;
    c._masterTake = Boolean(s.master_take);
    shots.push(c);
    extraRoles.push(c._role);
  }
}

const workDir = path.join(os.homedir(), ".cache", "sbp", "smoke", `run_${Date.now()}`);
ensureDir(path.join(workDir, "assets", "plates"));
// --engine <dir>: rig.js + stage.js from another folder (bisect an older engine, e.g. `git show <rev>:channel/h2/stage.js`)
const engDir = typeof args.engine === "string" ? absDir(args.engine) : path.join(CHANNEL_DIR, "h2");
for (const f of ["rig.js", "stage.js"]) fs.copyFileSync(path.join(engDir, f), path.join(workDir, "assets", f));
const gsapLocal = path.join(CHANNEL_DIR, "vendor", "gsap.min.js");
if (!fs.existsSync(gsapLocal)) {
  console.error("visual-smoke: missing local channel/vendor/gsap.min.js");
  process.exit(1);
}
fs.copyFileSync(gsapLocal, path.join(workDir, "assets", "gsap.min.js"));
fs.writeFileSync(path.join(workDir, "assets", "data.js"), `window.H2_DATA = ${JSON.stringify(data)};\n`);

const cpPlate = (name) => {
  const src = path.join(plateDir, name);
  const dst = path.join(workDir, "assets", "plates", name);
  if (fs.existsSync(src) && !fs.existsSync(dst)) fs.copyFileSync(src, dst);
};
const plateTag = (id) => {
  cpPlate(`${id}.jpg`);
  cpPlate(`${id}__iron.png`);
  const m = (data.plates[id] || {}).ext;
  const e = Array.isArray(m) ? m : [m, m, m, m];
  let mainTag;
  if (Math.max(...e) > 0 && fs.existsSync(path.join(plateDir, `${id}__ext.jpg`))) {
    cpPlate(`${id}__ext.jpg`);
    mainTag = `<img class="h2plate" src="assets/plates/${id}__ext.jpg" alt="" style="left:${(-7.5 - 1935 * e[0]).toFixed(2)}px;top:${(-1080 * e[1]).toFixed(2)}px;width:${(1935 * (1 + e[0] + e[2])).toFixed(2)}px;height:${(1080 * (1 + e[1] + e[3])).toFixed(2)}px">`;
  } else {
    mainTag = `<img class="h2plate" src="assets/plates/${id}.jpg" alt="">`;
  }
  let kmTag = "";
  if (hasKmap(id)) {
    cpPlate(`${id}__kmap.png`);
    kmTag = `<img class="h2kmap" src="assets/plates/${id}__kmap.png" alt="" style="position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none">`;
  }
  return mainTag + kmTag;
};

let t = 0;
const list = [], html = [], metaShots = [];
for (const s of shots) {
  const dur = Math.max(2, +((s.end ?? 0) - (s.start ?? 0)).toFixed(3)) || 4;
  const pl = s.stage.plate;
  for (const o of s.stage.objects || []) {
    if (o.insidePlate) cpPlate(`${o.insidePlate}.jpg`);
    if ((o.type === "plate_tip" || o.type === "plate_piece")) for (const tp of [o.plate, o.cover, o.land]) if (tp) cpPlate(`${tp}.jpg`); // H2-E039 pass C
    if (o.type === "bigjet" && o.art?.plate) cpPlate(`${o.art.plate}.jpg`); // H2-E041 pass B
    if (o.type === "hinge" && o.interior?.plate) cpPlate(`${o.interior.plate}.jpg`);
    if (o.type === "hinge" && o.twin) { const tp = typeof o.twin === "string" ? o.twin : o.twin.plate; if (tp) { cpPlate(`${tp}.jpg`); cpPlate(`${tp}__iron.png`); } }
    if ((o.type === "plate_fade" || o.type === "cabin_lights") && o.plate) { cpPlate(`${o.plate}.jpg`); cpPlate(`${o.plate}__ext.jpg`); }
  }
  for (const fp of feedPlates(s.stage)) { cpPlate(`${fp}.jpg`); cpPlate(`${fp}__ext.jpg`); }
  const sid = "sm-" + s.id.replace(/[^a-zA-Z0-9-]/g, "-");
  html.push(`<div id="${sid}" class="shot h2shot"><div class="h2cam">${plateTag(pl)}<div class="h2tint"></div><svg class="h2svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="h2flash"></div></div>`);
  list.push({ sel: `#${sid}`, t0: +t.toFixed(3), dur, g0: +(s.start ?? 0).toFixed(3), shot: { id: s.id, stage: s.stage } });
  metaShots.push({ id: s.id, sel: `#${sid}`, t0: +t.toFixed(3), dur, role: s._role, sample_at: s._sampleAt ?? 0.5, master_take: !!s._masterTake });
  t = +(t + dur).toFixed(3);
}

fs.writeFileSync(path.join(workDir, "index.html"), `<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><title>H2 Visual Smoke</title>
<script src="assets/gsap.min.js"></script>
<script src="assets/rig.js"></script>
<script src="assets/stage.js"></script>
<script src="assets/data.js"></script>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1920px; height: 1080px; overflow: hidden; background: #000; }
#main { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
.shot { position: absolute; inset: 0; overflow: hidden; background: #000; visibility: hidden; }
.h2shot .h2cam { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; }
.h2shot .h2plate { position: absolute; left: -7.5px; top: 0; width: 1935px; height: 1080px; }
.h2shot .h2tint { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; opacity: 0; }
.h2shot .h2svg { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: visible; }
.h2shot .h2flash { position: absolute; inset: 0; opacity: 0; }
@font-face { font-family: "H2Hand"; src: local("Segoe Print Bold"), local("SegoePrint-Bold"), local("Segoe Print"); font-weight: 700; }
@font-face { font-family: "H2Hand"; src: local("Segoe Print"), local("SegoePrint"); font-weight: 400; }
.h2fontload { position: absolute; left: -9999px; top: 0; opacity: 0; font-family: "H2Hand", cursive; }
</style></head><body>
<div class="h2fontload" aria-hidden="true"><span style="font-weight:400">Aa</span><span style="font-weight:700">Aa</span></div>
<div id="main">${html.join("\n")}</div>
<script>
const __shots = ${JSON.stringify(list)};
const tl = gsap.timeline({ paused: true });
H2Stage.segment(tl, "#main", __shots);
window.__tl = tl;
window.__seek = (t) => {
  tl.seek(t, false);
  for (const s of __shots) {
    const el = document.querySelector(s.sel);
    if (el) el.style.visibility = (t >= s.t0 - 0.001 && t < s.t0 + s.dur - 0.001) ? "visible" : "hidden";
  }
};
window.__seek(0);
</script></body></html>`);

const metaPath = path.join(workDir, "meta.json");
fs.writeFileSync(metaPath, JSON.stringify({
  episode: epId,
  shots: metaShots,
  extra_roles: extraRoles,
  baselines_dir: baselinesDir,
  freeze_extra: Boolean(args["freeze-m32-51"]),
}, null, 2));

// --freeze: the plates this run copied + the four shots, cast, the used plates' meta and env → pipeline/h2/fixtures/smoke/
if (MODE === "freeze") {
  const used = fs.readdirSync(path.join(workDir, "assets", "plates"));
  const ids = new Set(used.map((f) => f.replace(/(__[a-z]+)?\.(jpg|png)$/, "")));
  fs.rmSync(path.join(FIX, "plates"), { recursive: true, force: true });
  ensureDir(path.join(FIX, "plates"));
  for (const f of used) fs.copyFileSync(path.join(workDir, "assets", "plates", f), path.join(FIX, "plates", f));
  const fx = {
    note: "Frozen data for pipeline/h2/visual-smoke.mjs (run.mjs h2-smoke). Never edit by hand; re-freeze with --freeze.",
    source: epDirName, frozen: new Date().toISOString().slice(0, 10), world: worldId,
    shots: { day: shDay, night: shNight, combat: shCombat, tail: shTail },
    cast: data.cast,
    plates: Object.fromEntries(Object.entries(data.plates).filter(([k]) => ids.has(k))),
    env: data.env,
  };
  fs.writeFileSync(path.join(FIX, "fixture.json"), JSON.stringify(fx) + "\n");
  console.log(`visual-smoke: froze ${epDirName} (${[shDay, shNight, shCombat, shTail].map((s) => s.id).join(", ")}; ${used.length} plate files) → ${FIX}`);
}

const pyScript = path.join(path.dirname(fileURLToPath(import.meta.url)), "visual_smoke.py");
const r = spawnSync("python", [pyScript, workDir, metaPath], { encoding: "utf8" });

if (!r.stdout.trim()) {
  console.error("visual-smoke: python runner produced no JSON output:\n", r.stderr);
  if (!args.keep) fs.rmSync(workDir, { recursive: true, force: true });
  process.exit(1);
}

const res = JSON.parse(r.stdout.trim());
const passed = res.results.filter((x) => x.ok).length;
console.log(`H2 Chrome Visual Smoke (${epId}) — ${passed}/${res.results.length} passed in ${res.elapsed_s}s`);
for (const item of res.results) {
  console.log(`  [${item.ok ? "PASS" : "FAIL"}] ${item.name.padEnd(22)} ${item.detail}`);
}
if (res.console_errors?.length) console.error("  console errors:", res.console_errors);
if (res.page_errors?.length) console.error("  page errors:", res.page_errors);
if (res.external_reqs?.length) console.error("  blocked external URLs:", res.external_reqs);
if (res.failed_reqs?.length) console.error("  failed requests:", res.failed_reqs);

if (args.keep) console.log(`  kept artifacts in: ${workDir}`);
else fs.rmSync(workDir, { recursive: true, force: true });

process.exit(r.status === 0 ? 0 : 1);
