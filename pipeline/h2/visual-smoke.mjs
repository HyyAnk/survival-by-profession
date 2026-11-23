// H2 — Automated Chrome Visual Smoke Test (Gói 3, 2026-11-22).
// Verifies the real browser rendering pipeline (things Node `regress.mjs` cannot see):
//   - Offline local GSAP + Hook Registry + zero console/page/network errors
//   - WebGL PLX28 plate parallax canvas rendering
//   - Motion 31 Atmospheric Depth Tint (`stage.atmos`) pixel effect vs Motion 30
//   - Motion 29 rim light (`rf29_*`) + Motion 31 night `atmos` (`at31_*`) coexistence
//   - no handheld drift / roll on a combat shot (removed 2026-11-23, even when the shot writes cam.handheld) + zero exposed black borders
//   - Lazy mount + LRU unmount cap (<= 2 live shots) + backward-seek pixel determinism
//
// Runs entirely inside `~/.cache/sbp/smoke/` — never writes into `episodes/`.
//
// Usage:
//   node pipeline/h2/visual-smoke.mjs [episodes/H2-E018_teacher_zombie] [--keep]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, EPISODES_DIR, readJson, ensureDir, parseArgs } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { stageIndex, resolveFeeds, feedPlates } from "./feeds.mjs";

const args = parseArgs();
const epArg = args._[0] || path.join(EPISODES_DIR, "H2-E018_teacher_zombie");
const dir = path.isAbsolute(epArg) ? epArg : path.resolve(epArg);
if (!fs.existsSync(path.join(dir, "shots.json"))) {
  console.error(`visual-smoke: missing shots.json in ${dir}`);
  process.exit(1);
}

const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
// a shots.json mid re-cut (no stage on its shots yet): take each shot's stage from the part files
{ const pd = path.join(dir, "h2", "parts"), st = {};
  if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd).filter((f) => /^p\d+\.json$/.test(f))) for (const s of readJson(path.join(pd, f)).shots || []) if (s.stage) st[s.id] = s.stage;
  for (const s of plan.shots || []) if (!s.stage && st[s.id]) s.stage = st[s.id]; }
const byId = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));
const data = {
  cast: readJson(path.join(dir, "h2", "cast.json")),
  world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)),
  plates: loadPlatesMeta(dir, { depth: true }),
  env: readJson(path.join(dir, "h2", "env.json"), null),
  plateUrl: "assets/plates/{id}.jpg",
  insertUrl: "assets/inserts/{id}.jpg",
};

// Pick curated shots covering: (1) day wide crowd + parallax, (2) night fire + rim lights, (3) combat (no handheld), (4) distinct tail shot
const stageShots = (plan.shots || []).filter((s) => s.stage && s.stage.plate);
const hasKmap = (pl) => !!(data.plates[pl]?.depth && fs.existsSync(path.join(dir, "h2", "plates", `${pl}__kmap.png`)));
const pickOr = (id, pred) => (byId[id] && byId[id].stage && pred(byId[id]) ? byId[id] : stageShots.find(pred) || stageShots[0]); // the curated id only while it still is that kind of shot (a re-cut changes it)

const shDay = pickOr("sh_s1_023", (s) => hasKmap(s.stage.plate) && s.stage.cam?.from && (s.stage.crowd || []).length > 0);
const shNight = pickOr("sh_s5_028", (s) => /(night|dark)/.test(s.stage.plate) && (s.stage.objects || []).some((o) => o.type === "fire" || o.type === "bonfire" || o.type === "glow"));
const shCombat = pickOr("sh_s1_034", (s) => (s.stage.objects || []).some((o) => o.type === "gunfire") || (s.stage.actors || []).some((a) => (a.do || []).some((q) => q.strike)));
const shTail = pickOr("sh_s1_025", (s) => s.id !== shDay.id && s.id !== shNight.id && s.id !== shCombat.id);

const cloneWith = (s, id, role, patch) => {
  const c = structuredClone(s);
  c.id = id;
  c._role = role;
  Object.assign(c.stage, patch);
  return c;
};

let shots = [
  // parallax forced on (stage.parallax: true): the WebGL path is tested even when the curated day shot has a door / plate twin
  cloneWith(shDay, `${shDay.id}_smoke_m30`, "day_m30", { motion: 30, atmos: false, parallax: true }),
  cloneWith(shDay, `${shDay.id}_smoke_m31`, "day_m31", { motion: 31, parallax: true, cam: { ...(shDay.stage.cam || {}), handheld: false } }),
  cloneWith(shNight, `${shNight.id}_smoke_night`, "night_m31", { motion: 31 }),
  cloneWith(shCombat, `${shCombat.id}_smoke_combat`, "combat_m31", { motion: 31, cam: { ...(shCombat.stage.cam || {}), roll: undefined, handheld: "action" } }), // a written handheld must do nothing (2026-11-23)
  cloneWith(shTail, `${shTail.id}_smoke_tail`, "tail_shot", { motion: 31 }),
];

// Resolve camera feeds if any
const idx = stageIndex(dir);
shots = shots.map((s) => {
  const r = resolveFeeds(s.stage, idx, s.id);
  return r.stage === s.stage ? s : { ...s, stage: r.stage };
});

const workDir = path.join(os.homedir(), ".cache", "sbp", "smoke", `run_${Date.now()}`);
ensureDir(path.join(workDir, "assets", "plates"));
for (const f of ["rig.js", "stage.js"]) fs.copyFileSync(path.join(CHANNEL_DIR, "h2", f), path.join(workDir, "assets", f));
const gsapLocal = path.join(CHANNEL_DIR, "vendor", "gsap.min.js");
if (!fs.existsSync(gsapLocal)) {
  console.error("visual-smoke: missing local channel/vendor/gsap.min.js");
  process.exit(1);
}
fs.copyFileSync(gsapLocal, path.join(workDir, "assets", "gsap.min.js"));
fs.writeFileSync(path.join(workDir, "assets", "data.js"), `window.H2_DATA = ${JSON.stringify(data)};\n`);

const cpPlate = (name) => {
  const src = path.join(dir, "h2", "plates", name);
  const dst = path.join(workDir, "assets", "plates", name);
  if (fs.existsSync(src) && !fs.existsSync(dst)) fs.copyFileSync(src, dst);
};
const plateTag = (id) => {
  cpPlate(`${id}.jpg`);
  cpPlate(`${id}__iron.png`);
  const m = (data.plates[id] || {}).ext;
  const e = Array.isArray(m) ? m : [m, m, m, m];
  let mainTag;
  if (Math.max(...e) > 0 && fs.existsSync(path.join(dir, "h2", "plates", `${id}__ext.jpg`))) {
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
    if (o.type === "hinge" && o.interior?.plate) cpPlate(`${o.interior.plate}.jpg`);
    if (o.type === "hinge" && o.twin) { const tp = typeof o.twin === "string" ? o.twin : o.twin.plate; if (tp) { cpPlate(`${tp}.jpg`); cpPlate(`${tp}__iron.png`); } }
    if (o.type === "plate_fade" && o.plate) { cpPlate(`${o.plate}.jpg`); cpPlate(`${o.plate}__ext.jpg`); }
  }
  for (const fp of feedPlates(s.stage)) { cpPlate(`${fp}.jpg`); cpPlate(`${fp}__ext.jpg`); }
  const sid = "sm-" + s.id.replace(/[^a-zA-Z0-9-]/g, "-");
  html.push(`<div id="${sid}" class="shot h2shot"><div class="h2cam">${plateTag(pl)}<div class="h2tint"></div><svg class="h2svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="h2flash"></div></div>`);
  list.push({ sel: `#${sid}`, t0: +t.toFixed(3), dur, g0: +(s.start ?? 0).toFixed(3), shot: { id: s.id, stage: s.stage } });
  metaShots.push({ id: s.id, sel: `#${sid}`, t0: +t.toFixed(3), dur, role: s._role });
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
</style></head><body>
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
fs.writeFileSync(metaPath, JSON.stringify({ episode: ep.episode_id, shots: metaShots }, null, 2));

const pyScript = path.join(path.dirname(fileURLToPath(import.meta.url)), "visual_smoke.py");
const r = spawnSync("python", [pyScript, workDir, metaPath], { encoding: "utf8" });

if (!r.stdout.trim()) {
  console.error("visual-smoke: python runner produced no JSON output:\n", r.stderr);
  if (!args.keep) fs.rmSync(workDir, { recursive: true, force: true });
  process.exit(1);
}

const res = JSON.parse(r.stdout.trim());
const passed = res.results.filter((x) => x.ok).length;
console.log(`H2 Chrome Visual Smoke (${ep.episode_id}) — ${passed}/${res.results.length} passed in ${res.elapsed_s}s`);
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
