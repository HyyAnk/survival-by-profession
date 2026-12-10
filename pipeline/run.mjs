// Orchestrator: one command per production step, plus a status view.
//
//   <E###> = an episode id: "H2-E001-1" (script system v5: method · story · Ep.) or an older "E003"
//   node pipeline/run.mjs dashboard          web dashboard of every episode → http://localhost:4317  [--port N] [--lan]
//   node pipeline/run.mjs youtube <auth|whoami|upload|sync> [<E###>] …   YouTube Data API (= pipeline/youtube.mjs)
//   node pipeline/run.mjs status   <E###>    where is this episode in the pipeline?
//   node pipeline/run.mjs cut      <E###>    estimated timeline → shot cut (locked), so plates can run while the voice records — parts are planned only AFTER `voice` (voice-first.mjs, owner 2026-12-03)
//   node pipeline/run.mjs voice    <E###>    TTS → narration.wav + timeline.json → shots/cast skeleton (re-times existing plans)
//                                            --only <ids> --keep-timing: retakes keep their old length (timeline stays put → patch)
//   node pipeline/run.mjs images   <E###>    character sheets + shot images (10 lanes, fallback) → contact sheets
//   node pipeline/run.mjs build    <E###>    HyperFrames project + `hyperframes check`
//   node pipeline/run.mjs preview  <E###>    open HyperFrames Studio on the episode
//   node pipeline/run.mjs render   <E###>    final MP4 (-14 LUFS) + YouTube notes   [--draft]
//   node pipeline/run.mjs chunks   <E###> seed|render  block render cache (render-chunks.mjs): the final kept as ~90 s blocks by
//                                            content hash; render re-renders only blocks whose content changed (also after a
//                                            timing shift); `render` uses it by itself once a cache exists (--full = old way)
//   node pipeline/run.mjs patch    <E###>    small fix after a render: re-render only the changed time ranges and splice them
//                                            into the final (= render-patch.mjs; --dry-run lists them; refuses when the timeline moved)
//   node pipeline/run.mjs produce  <E###>    images → build → render (after the plan is filled)
//   node pipeline/run.mjs thumbnail <E###>    YouTube thumbnails (always 3 variants) from the script's thumbnail text  [--only A] [--force]
//   node pipeline/run.mjs h1-inherit <E###>  H1 v5 Ep. 2: take Ep. 1's approved characters (look + sheet) — re-run after Ep. 1's cast changes
//   node pipeline/run.mjs shorts   <E###>    one 9:16 short + cover per script part, cut from the final render  [--parts 1,2] [--force] [--notes-only]
//   node pipeline/run.mjs trailer  <E###>    H3 trailer Short (Muse video): keys → clips → strips + QA gate → build → render → 6 covers → notes
//                                            (plan trailer/trailer.json first; resumable; = pipeline/h3/trailer.mjs stages)
//
// H3 (the only method since 2026-12-10): status · voice · compile (S3 scene compiler → h3/stages + h3/pNN episode files) ·
//   build [--stage sNN | --chunk p01] · snapshot [--at "…"] · render (GPU lock, ≤ 4 workers) — docs/h3-architecture.md "Scene compiler"
// The script's frontmatter `build: H1 | H2` picks the method (episode.json → method). H2-only stages:
//   h2-init  <E###>   scaffold h2/ (cast skeleton from the frontmatter, plates/filenotes/inserts files)
//   h2-light <E###>   plate light vs scene time (--scenes: lights each place needs, before plates.json)
//   h2-cast  <E###>   cast book (h2/sheets/png) + motion reel + cast refs for thumbnails   → owner approval
//   h2-plates <E###>  empty background plates (+ coordinate grids in h2/grids/)
//   h2-merge <E###>   parts → shots.json, validate every stage shot, inserts, missing SFX
//   stills   <E###>   one still per stage shot → images/ (cards, covers) + scorecard portrait
// For H2, `images` = plates + inserts, `build` = build + premix + per-line ducking + check, `render` adds
// --gpu --workers 4 unless given (render.mjs caps it at 4), `produce` = stills → build → render.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { ROOT, episodeDir, readJson, parseArgs, log, HF_RENDER } from "./lib/common.mjs";
import { buildMethod } from "./h2/data.mjs";
import { inheritH1Cast } from "./lib/inherit.mjs";

// Dual-agent rule sync safety net: keep .agents/rules/claude_part*.md + .agents/skills.json fresh from CLAUDE.md
try {
  spawnSync("node", [path.join(ROOT, "pipeline", "sync-agent-rules.mjs"), "--hook-claude"], { stdio: "ignore", timeout: 3000 });
} catch {}

const args = parseArgs();
const [stage, epArg] = args._;
if (stage === "youtube") {
  // YouTube Data API: connect the channel, upload video/Shorts with the notes text, schedule, sync (also from the dashboard)
  const r = spawnSync("node", [path.join(ROOT, "pipeline", "youtube.mjs"), ...process.argv.slice(3)], { stdio: "inherit" });
  process.exit(r.status ?? 0);
}
if (stage === "dashboard") {
  // no episode id: the local dashboard of every episode (H1/H2 → story → video, upload pack, progress, publish.json)
  const r = spawnSync("node", [path.join(ROOT, "pipeline", "dashboard.mjs"), ...process.argv.slice(3)], { stdio: "inherit" });
  process.exit(r.status ?? 0);
}
if (stage === "h2-bundle") {
  // rebuild / check channel/h2/rig.js & stage.js from modular channel/h2/src/
  const r = spawnSync("node", [path.join(ROOT, "pipeline", "h2", "bundle-engine.mjs"), ...process.argv.slice(3)], { stdio: "inherit" });
  process.exit(r.status ?? 0);
}
if (stage === "h2-after-merge") {
  // after merging engine branches (infra pass 2026-11-24): git kept our rig.js / stage.js / ENGINE_INDEX.md (merge=h2gen) —
  // rebuild them from the merged src/ + guides, then check the motion-level registry for a number used twice
  for (const [script, ...rest] of [["bundle-engine.mjs"], ["engine-index.mjs", ...process.argv.slice(3)]]) {
    const r = spawnSync("node", [path.join(ROOT, "pipeline", "h2", script), ...rest], { stdio: "inherit" });
    if (r.status) process.exit(r.status);
  }
  console.log("h2-after-merge: done — now regress (regress.mjs compare) + h2-smoke before committing the merge");
  process.exit(0);
}
if (stage === "h2-idempotency") {
  // merge idempotency test (2026-11-30 P2-1): run merge.mjs --no-gates twice on isolated temp copies and deep-diff entire shots.json
  const extraArgs = process.argv.slice(3);
  const r = spawnSync("node", [path.join(ROOT, "pipeline", "h2", "merge-idempotency.mjs"), ...(extraArgs.length ? extraArgs : ["--fixture"])], { stdio: "inherit" });
  process.exit(r.status ?? 0);
}
if (stage === "h2-smoke") {
  // real-Chrome visual smoke test (Playwright + local assets + WebGL PLX28 + M29/M31 + m32-51) + merge idempotency self-test
  const r = spawnSync("node", [path.join(ROOT, "pipeline", "h2", "visual-smoke.mjs"), ...process.argv.slice(3)], { stdio: "inherit" });
  if (r.status) process.exit(r.status);
  const r2 = spawnSync("node", [path.join(ROOT, "pipeline", "h2", "merge-idempotency.mjs"), "--fixture"], { stdio: "inherit" });
  process.exit(r2.status ?? 0);
}
if (!stage || !epArg) {
  console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(0, 10).join("\n"));
  process.exit(1);
}
const dir = episodeDir(epArg);
const METHOD = buildMethod(dir);
// v5 ids carry the method ("H2-E001-1"): it must agree with the script's production_method and with the stage
// (Drive README: never build an H1 script with the H2 pipeline or the reverse)
const idMethod = String(readJson(path.join(dir, "episode.json"), {}).episode_id || "").match(/^(H[123])-/)?.[1];
if (idMethod && idMethod !== METHOD) {
  console.error(`STOP: the id says ${idMethod} but the episode's method is ${METHOD} — re-check the script's production_method.`);
  process.exit(2);
}
// H3 (3-D): ingest → voice → compile (S3 scene compiler, docs/script-h3-bridge.md) → build → snapshot → render.
// The H3 steps are handled in h3Steps() below, before the H1/H2 switch; every other step STOPs for an H3 episode.
const H3_STEPS = ["status", "voice", "compile", "build", "ending-stills", "snapshot", "render"];
if (METHOD === "H3" && !H3_STEPS.includes(stage)) {
  console.error(`STOP: ${stage} is not an H3 step — H3 runs ${H3_STEPS.join(" / ")} (docs/h3-architecture.md "Scene compiler").`);
  process.exit(2);
}
if (METHOD !== "H3" && stage === "compile") {
  console.error(`STOP: compile is the H3 scene compiler, and this episode is ${METHOD}.`);
  process.exit(2);
}
if (stage === "h1-inherit" && METHOD !== "H1") {
  console.error(`STOP: h1-inherit is an H1 stage (H2 inherits in h2-init), and this episode is ${METHOD}.`);
  process.exit(2);
}
if (["h2-init", "h2-cast", "h2-plates", "h2-merge", "h2-light", "h2-gate", "stills"].includes(stage) && METHOD !== "H2") {
  console.error(`STOP: ${stage} is an H2 stage, and this episode is ${METHOD}.`);
  process.exit(2);
}
const P = (f) => path.join(ROOT, "pipeline", f);
const sh = (cmd, a, opts = {}) => {
  const r = spawnSync(cmd, a, { stdio: "inherit", cwd: opts.cwd || ROOT, shell: process.platform === "win32" && cmd === "npx" });
  if (r.status !== 0 && !opts.allowFail) {
    console.error(`✗ ${cmd} ${a.join(" ")} → exit ${r.status}`);
    process.exit(r.status || 1);
  }
  return r.status;
};
// the engine is BUILT from channel/h2/src/ (2026-11-22): a hand edit to rig.js / stage.js would be wiped by the next h2-bundle,
// and src edits not yet bundled would be missing from the episode — either way STOP before the episode uses the engine
const engineGuard = () => {
  if (METHOD !== "H2") return;
  const r = spawnSync("node", [P("h2/bundle-engine.mjs"), "--check"], { encoding: "utf8", cwd: ROOT });
  if (r.status !== 0) {
    console.error((r.stdout || "") + (r.stderr || ""));
    console.error("STOP: channel/h2/rig.js / stage.js do not match channel/h2/src/ — edit the module in src/, then `node pipeline/run.mjs h2-bundle` (docs/engine-architecture.md)");
    process.exit(1);
  }
};
const extra =Object.entries(args).filter(([k]) => k !== "_").flatMap(([k, v]) => (v === true ? [`--${k}`] : [`--${k}`, String(v)]));

// HyperFrames keeps a Studio undo history per project folder in ~/.cache/hyperframes/history/<id> with a blob of every
// file version it has seen — each rebuild's ~55 MB premix WAV stems again — and never trims it while the folder exists
// (65 GB on 2026-10-20). The pipeline rebuilds from source, so a build starts the episode's histories afresh.
function dropHfHistory() {
  const root = path.resolve(process.env.HYPERFRAMES_HISTORY_ROOT || path.join(os.homedir(), ".cache", "hyperframes", "history"));
  const prev = path.join(dir, "h2", "preview");
  const projects = ["video", "video_clean"].map((d) => path.join(dir, d))
    .concat(fs.existsSync(prev) ? fs.readdirSync(prev).map((d) => path.join(prev, d)) : []);
  let bytes = 0, n = 0;
  const size = (p) => fs.readdirSync(p, { withFileTypes: true }).reduce((a, f) => a + (f.isDirectory() ? size(path.join(p, f.name)) : fs.statSync(path.join(p, f.name)).size), 0);
  for (const p of projects) {
    const idFile = path.join(p, ".hyperframes", "history-id");
    if (!fs.existsSync(idFile)) continue;
    const id = fs.readFileSync(idFile, "utf8").trim();
    const h = path.join(root, id);
    if (!/^[0-9a-f-]{36}$/.test(id) || !fs.existsSync(h)) continue;
    try { bytes += size(h); fs.rmSync(h, { recursive: true, force: true }); n++; } catch (e) { log(`! could not clear HyperFrames history ${id}: ${e.message}`); }
  }
  if (n) log(`cleared ${n} HyperFrames histories (${(bytes / 1e9).toFixed(1)} GB) — Studio undo starts afresh`);
}

function status() {
  const ex = (f) => fs.existsSync(path.join(dir, f));
  const ep = readJson(path.join(dir, "episode.json"));
  const out = { episode: ep.episode_id, method: METHOD, title: ep.front.title, words: ep.stats.words };
  if (METHOD === "H2") {
    const h = (f) => path.join(dir, "h2", f);
    const n = (d, re) => (fs.existsSync(h(d)) ? fs.readdirSync(h(d)).filter((f) => re.test(f)).length : 0);
    const cast = fs.existsSync(h("cast.json")) ? readJson(h("cast.json")) : null;
    const todo = cast ? Object.values(cast.characters).filter((c) => c.hair?.style === "?").length : null;
    out.h2_cast = !cast ? "— (run h2-init)" : `${Object.keys(cast.characters).length} characters${todo ? ` · ${todo} still to design` : ""} · book ${n("sheets/png", /^\d\d_.*\.png$/)} pages`;
    const plates = fs.existsSync(h("plates.json")) ? Object.keys(readJson(h("plates.json")).plates || {}).length : 0;
    out.h2_plates = `${n("plates", /\.jpg$/)}/${plates} drawn · ${n("fg", /\.json$/)} occluder files`;
    out.h2_parts = `${n("parts", /^p\d+\.json$/)}/${ep.parts?.length || "?"} part files`;
  }
  if (ex("timeline.json")) {
    const tl = readJson(path.join(dir, "timeline.json"));
    out.voice = `${tl.voice} @${tl.speed} · ${(tl.duration / 60).toFixed(1)} min`;
  }
  if (ex("cast.json") && METHOD === "H1") {
    const c = readJson(path.join(dir, "cast.json"));
    out.cast = `${Object.values(c).filter((x) => x.look || x.sheet).length}/${Object.keys(c).length} defined`;
  }
  if (ex("shots.json")) {
    const p = readJson(path.join(dir, "shots.json"));
    if (METHOD === "H2") {
      const full = p.shots.filter((s) => !s.layout || s.layout === "full");
      out.plan = `${full.filter((s) => s.stage).length}/${full.length} stage shots planned (+${p.shots.length - full.length} card/scorecard/file shots)`;
      out.stills = `${p.shots.filter((s) => s.stage && fs.existsSync(path.join(dir, "images", `${s.id}.jpg`))).length}/${full.length}`;
    } else
    out.plan = `${p.shots.filter((s) => s.prompt || s.image || s.panels?.length || s.layout === "card" || s.layout === "fileclosed" || (s.layout === "rule" && (s.icon || p.diagram_art?.[`rule_${s.id}`]))).length}/${p.shots.length} shots planned` + (p.shots.some((s) => s.needs_review) ? ` · ${p.shots.filter((s) => s.needs_review).length} need review` : "");
    const imgs = p.shots.filter((s) => fs.existsSync(path.join(dir, "images", `${s.id}.jpg`)) || fs.existsSync(path.join(dir, "images", `${s.id}_p1.jpg`))).length;
    if (METHOD === "H1") out.images = `${imgs}/${p.shots.length}`;
  }
  if (ex("images/spend.log")) {
    const rows = fs.readFileSync(path.join(dir, "images/spend.log"), "utf8").trim().split(/\r?\n/);
    out.image_cost = `${rows.reduce((a, l) => a + Number(l.split("\t")[3] || 0), 0)}đ (all runs)`;
  }
  if (ex("build_report.json")) {
    const b = readJson(path.join(dir, "build_report.json"));
    out.build = `${b.built_at.slice(0, 16)} · ${b.anomalies.length} anomalies`;
  }
  if (METHOD === "H3") {
    const rep = readJson(path.join(dir, "h3", "compile_report.json"), null);
    out.h3_compile = rep ? `${rep.totals.stages} stage(s) · ${rep.totals.film_s.toFixed(0)} s · ${(rep.totals.auto_share * 100).toFixed(0)} % compiled · ${rep.totals.fight_stub_s.toFixed(0)} s fight stubs · ${rep.totals.show_stubs} show stub(s) · ${rep.totals.gaps} gap(s) (${rep.compiled_at.slice(0, 16)})` : "— (run compile)";
    const H = path.join(dir, "h3");
    const ch = fs.existsSync(H) ? fs.readdirSync(H).filter((d) => fs.existsSync(path.join(H, d, "h3_episode.json"))) : [];
    if (ch.length) out.h3_build = ch.map((c) => `${c}: ${fs.existsSync(path.join(H, c, "video", "index.html")) ? "built" : "not built"}${fs.existsSync(path.join(H, c, "renders", `${c}.mp4`)) ? " + rendered" : ""}`).join(" · ");
  }
  const r = path.join(dir, "renders", `${out.episode}_final.mp4`);
  out.render = fs.existsSync(r) ? `${(fs.statSync(r).size / 1e6).toFixed(0)} MB · ${fs.statSync(r).mtime.toISOString().slice(0, 16)}` : "—";
  const tr = path.join(dir, "renders", `${out.episode}_trailer.mp4`);
  if (ex("trailer/trailer.json")) {
    const tp = readJson(path.join(dir, "trailer", "trailer.json"));
    const cl = tp.clips.filter((c) => !c.dropped);
    const n = (d) => cl.filter((c) => ex(`trailer/${d}/${c.id}.${d === "keys" ? "jpg" : "mp4"}`) || (d === "clips" && tp.test_clips?.[c.id])).length;
    out.trailer = `H3 · ${n("keys")}/${cl.length} keys · ${n("clips")}/${cl.length} clips · ${fs.existsSync(tr) ? `rendered ${fs.statSync(tr).mtime.toISOString().slice(0, 16)}` : "not rendered"}`;
  }
  for (const [k, v] of Object.entries(out)) console.log(`${k.padEnd(11)} ${v}`);
}

// ---------- H3 steps (docs/h3-architecture.md "Scene compiler") ----------
// compile   node pipeline/h3/compile-scene.mjs <ep> [--parts --scenes --estimated-ok --no-draft] → <ep>/h3/stages + h3/pNN/h3_episode.json;
//           then, when pipeline/h3/speech.mjs exists (the dialogue pass), the mouth envelopes of every stage's `speech`
// build     every episode file (h3/pNN*) through pipeline/h3/episode.mjs (each place validated + gated first); --stage <id> = one
//           stage alone through pipeline/h3/build.mjs (to tune it); --chunk p01 = one episode file
// snapshot  pipeline/h3/snapshot.mjs on the chunk (or --stage) [--at "1,5,9"]
// render    pipeline/h3/render.mjs per chunk (GPU lock — waits, never stops — and ≤ 4 workers inside it), then the chunks joined
//           into renders/<ID>_final.mp4 (−14 LUFS per chunk; a join of several chunks is a stream copy)
function h3Steps() {
  const H = path.join(dir, "h3");
  const chunks = () => (fs.existsSync(H) ? fs.readdirSync(H).filter((d) => fs.existsSync(path.join(H, d, "h3_episode.json"))).sort() : []);
  const pickDirs = () => {
    if (args.stage) {
      const st = fs.existsSync(path.join(H, "stages")) ? fs.readdirSync(path.join(H, "stages")).find((d) => d === args.stage || d.startsWith(`${args.stage}_`)) : null;
      if (!st) { console.error(`STOP: no stage "${args.stage}" in ${path.join(H, "stages")} — run compile first`); process.exit(2); }
      return [path.join(H, "stages", st)];
    }
    const list = chunks().filter((c) => !args.chunk || c === args.chunk);
    if (!list.length) { console.error(`STOP: no compiled episode file in ${H}${args.chunk ? ` named ${args.chunk}` : ""} — run: node pipeline/run.mjs compile ${epArg}`); process.exit(2); }
    return list.map((c) => path.join(H, c));
  };
  const pass = Object.entries(args).filter(([k]) => !["_", "stage", "chunk"].includes(k)).flatMap(([k, v]) => (v === true ? [`--${k}`] : [`--${k}`, String(v)]));
  switch (stage) {
    case "compile": {
      sh("node", [P("h3/compile-scene.mjs"), dir, ...pass]);
      const speech = P("h3/speech.mjs");
      const rep = readJson(path.join(H, "compile_report.json"), null);
      if (fs.existsSync(speech) && rep) {
        for (const s of rep.stages) if (!s.kept && s.speech) sh("node", [speech, path.join(H, "stages", s.id), "--from", dir, "--offset", String(s.start)], { allowFail: true });
      } else if (rep?.stages?.some((s) => s.speech)) console.log("  (no pipeline/h3/speech.mjs in this checkout: `speech` entries carry no mouth envelope yet — the talk clip still plays)");
      return;
    }
    case "build":
      for (const d of pickDirs()) sh("node", [P(args.stage ? "h3/build.mjs" : "h3/episode.mjs"), d]);
      return;
    case "ending-stills":
      for (const d of pickDirs()) sh("node", [P("h3/ending-stills.mjs"), d, ...pass]);
      return;
    case "snapshot":
      for (const d of pickDirs()) sh("node", [P("h3/snapshot.mjs"), d, ...(args.at ? ["--at", String(args.at)] : [])]);
      return;
    case "render": {
      const outs = [];
      const workers = String(Math.min(4, Number(args.workers) || 4)); // owner 2026-10-24: 4 workers at most
      for (const d of pickDirs()) {
        const name = `${path.basename(d)}.mp4`;
        sh("node", [P("h3/render.mjs"), d, "--out", name, "--workers", workers]);
        outs.push(path.join(d, "renders", name));
      }
      if (args.stage || args.chunk) { console.log(`H3 render: ${outs.join(", ")}`); return; }
      fs.mkdirSync(path.join(dir, "renders"), { recursive: true });
      const final = path.join(dir, "renders", `${readJson(path.join(dir, "episode.json")).episode_id}_final.mp4`);
      if (outs.length === 1) fs.copyFileSync(outs[0], final);
      else {
        const list = path.join(dir, "renders", "_h3_concat.txt");
        fs.writeFileSync(list, outs.map((o) => `file '${o.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n") + "\n");
        sh("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", final]);
      }
      console.log(`H3 render: ${final}`);
      return;
    }
  }
}
if (METHOD === "H3" && stage !== "status" && stage !== "voice") {
  h3Steps();
  process.exit(0);
}

switch (stage) {
  case "status":
    status();
    break;
  case "cut": {
    sh("python", [P("tts.py"), dir, "--estimate"]);
    sh("node", [P("plan.mjs"), dir]);
    const sp = path.join(dir, "shots.json");
    const pl = readJson(sp);
    pl.cut_rules = { ...(pl.cut_rules || {}), locked: true };
    fs.writeFileSync(sp, JSON.stringify(pl, null, 2) + "\n");
    log("cut locked: plan and images can start now; `run.mjs voice` later only re-times these shots");
    break;
  }
  case "h1-inherit":
    inheritH1Cast(dir, readJson(path.join(dir, "episode.json")));
    break;
  case "h2-init":
    sh("node", [P("h2/init.mjs"), dir, ...extra]);
    break;
  case "h2-cast": {
    // owner 2026-10-21 (H2-E005): the protagonist NEVER has a beard or moustache, in any video, whatever the script look says
    const cast = JSON.parse(fs.readFileSync(path.join(dir, "h2", "cast.json"), "utf8")).characters || {};
    for (const [id, c] of Object.entries(cast)) if (c.role === "protagonist")
      for (const v of [c, ...Object.values(c.variants || {})]) if ((v.face || []).some((w) => ["beard", "moustache"].includes(w.type))) {
        console.error(`STOP: ${id} (protagonist) has facial hair in h2/cast.json — the protagonist never has a beard or moustache (owner rule)`); process.exit(1);
      }
    // owner 2026-11-06 (H2-E029): never a round shape in the middle of a body — the `belly` item reads as a disc stuck on the
    // stick figure. Heavy / huge characters are shown by height, a coat and their props, never by a belly circle.
    for (const [id, c] of Object.entries(cast))
      for (const v of [c, ...Object.values(c.variants || {})]) if ((v.body || []).some((w) => w.type === "belly")) {
        console.error(`STOP: ${id} has a "belly" item in h2/cast.json — never a round shape on the body (owner rule 2026-11-06); remove it`); process.exit(1);
      }
  }
    sh("node", [P("h2/sheets.mjs"), dir]);
    sh("node", [P("h2/reel.mjs"), dir]);
    log(`STOP for review: show the owner h2/sheets/png/*.png and h2/reel/cast_reel.mp4 (give the full paths) — scenes start only after the cast is approved`);
    break;
  case "h2-plates":
    sh("node", [P("h2/plates.mjs"), dir, ...extra], { allowFail: true });
    sh("python", [P("h2/plate_grid.py"), path.join(dir, "h2", "plates"), path.join(dir, "h2", "grids")]);
    break;
  case "h2-light": // plate light vs scene time: --scenes before writing plates.json, plain after planning
    sh("node", [P("h2/lightcheck.mjs"), dir, ...extra]);
    break;
  case "h2-gate": // pre-render H2 QA gate (2026-11-30 P0): summarizes all h2/*_check.json + waivers
    sh("node", [P("h2/h2-gate.mjs"), dir, ...extra]);
    break;
  case "h2-merge":
    engineGuard();
    sh("node", [P("h2/merge.mjs"), dir, ...extra]);
    sh("node", [P("h2/validate.mjs"), dir]);
    sh("node", [P("h2/lightcheck.mjs"), dir]); // plate light vs scene time (report)
    sh("node", [P("h2/inserts.mjs"), dir]);
    sh("node", [P("audio-lib.mjs"), "fill", dir]);
    // motion 28: depth maps for plate parallax (CPU, only plates new or re-painted since the last run)
    if ((readJson(path.join(dir, "h2", "cast.json"), {}).motion ?? 0) >= 28) sh("node", [P("h2/plate-depth.mjs"), dir], { allowFail: true });
    // auto foley (2026-11-22): the engine's footfalls / falls / blows / rounds / doors → h2/foley.json (cached per shot; cast.json `foley`)
    if (readJson(path.join(dir, "h2", "cast.json"), {}).foley) sh("node", [P("h2/foley.mjs"), dir], { allowFail: true });
    // direction gate (2026-11-22, guide/director.md): notice / feel / slow motion / air / frozen shots against the narration (report)
    sh("node", [P("h2/director-check.mjs"), dir, "--quiet"], { allowFail: true });
    // pre-render gate summary (report-only during merge; render.mjs / render-chunks.mjs enforce it)
    sh("node", [P("h2/h2-gate.mjs"), dir], { allowFail: true });
    break;
  case "stills":
    if (METHOD !== "H2") { console.error("stills is an H2 stage (H1 draws its images with `images`)"); process.exit(1); }
    sh("node", [P("h2/stills.mjs"), dir, ...extra]);
    break;
  case "voice":
    // dialogue lines (NAME: "…", docs/script-agent-dialogue-prompt.md) → each speaker's voice in voice/direction.json
    sh("node", [P("dialogue-voices.mjs"), dir]);
    sh("python", [P("tts.py"), dir, ...extra]);
    if (METHOD !== "H3") sh("node", [P("plan.mjs"), dir]); // the H2/H1 shot plan; H3 builds its own scenes
    break;
  case "images": {
    if (METHOD === "H2") {
      sh("node", [P("h2/plates.mjs"), dir, ...extra]);
      sh("node", [P("h2/inserts.mjs"), dir]);
      break;
    }
    const code = sh("node", [P("images.mjs"), dir, ...extra], { allowFail: true });
    sh("node", [P("review.mjs"), dir]);
    if (code) process.exit(code);
    break;
  }
  case "build":
    // H2-E036 (2026-11-16): NaN in a drawn attribute = a broken shape in the render; validate (h2-merge) checks it per part,
    // this catches shots.json edits made after the merge (splices, hand fixes). ~5 s; stops the build only when one is found
    engineGuard();
    if (METHOD === "H2") sh("node", [P("h2/nan-scan.mjs"), dir]);
    if (METHOD === "H2" && readJson(path.join(dir, "h2", "cast.json"), {}).foley) sh("node", [P("h2/foley.mjs"), dir], { allowFail: true }); // auto foley: only shots changed since the last run
    dropHfHistory();
    sh("node", [P("build.mjs"), dir]);
    // both methods (H1 too since H1-E002-1, 2026-10-18: 471 audio clips broke the H1 render with spawn ENAMETOOLONG):
    // hundreds of SFX clips → one stem per segment (Windows command-line limit), then every line ≥ 13 dB over it
    sh("node", [P("premix.mjs"), dir]);
    sh("python", [P("duck_fx.py"), dir, "--per-line", "--gap", "14.5", "--max", "12"]);
    sh("node", [P("clean-twin.mjs"), dir]); // text-free twin for Shorts, from the premixed project
    sh("npx", ["--yes", HF_RENDER, "check", "--timeout", "120000", "--samples", "4"], { cwd: path.join(dir, "video") }); // 9 samples of a 27-min H2 episode overrun check's own deadline (H2-E005, 2026-10-21)
    break;
  case "preview":
    sh("npx", ["--yes", HF_RENDER, "preview"], { cwd: path.join(dir, "video") });
    break;
  case "render": {
    // H2: Chrome capture on the GPU + NVENC; 4 workers (owner 2026-10-24: 4 at most — 6 froze the PC; each H2 worker ≈ 1.4 GB)
    const h2 = METHOD === "H2" ? [...(args.gpu ? [] : ["--gpu"]), ...(args.workers ? [] : ["--workers", "4"])] : [];
    sh("node", [P("render.mjs"), dir, ...extra, ...h2]);
    break;
  }
  case "chunks":
    // block render cache: seed (cut the current final into blocks) | render (only the blocks that changed) — render-chunks.mjs
    sh("node", [P("render-chunks.mjs"), dir, ...args._.slice(2), ...extra]); // the subcommand (seed | render) is positional
    break;
  case "patch":
    // only the time ranges that changed since the last full render (render-patch.mjs; same render settings as that render)
    sh("node", [P("render-patch.mjs"), dir, ...extra]);
    break;
  case "qc":
    // post-render MP4 quality check (read-only, report-only by default — never re-encodes the final MP4)
    sh("node", [P("qc-mp4.mjs"), dir, ...extra]);
    break;
  case "thumbnail":
    sh("node", [P("thumbnail.mjs"), dir, ...extra]);
    break;
  case "shorts":
    // covers first: the shorts notes list each cover + the frame time for the app's frame picker
    sh("node", [P("short-covers.mjs"), dir, ...extra]);
    sh("node", [P("shorts.mjs"), dir, ...extra]);
    break;
  case "trailer": {
    // H3 (owner 2026-10-26): one ~60 s 9:16 trailer per long video. Every stage skips what exists, so a re-run resumes;
    // it stops for Claude at a missing plan (3), refused keyframes/clips (4) and clips not checked since drawn (5)
    const H3 = (s, more = [], o = {}) => sh("node", [P("h3/trailer.mjs"), s, dir, ...more], o);
    if (!fs.existsSync(path.join(dir, "trailer", "trailer.json"))) {
      H3("init");
      console.error("STOP: write trailer/trailer.json (clips, edit, youtube with 6 covers) — CLAUDE.md → H3 — then run again.");
      process.exit(3);
    }
    for (const s of ["keys", "clips"]) {
      const code = H3(s, [], { allowFail: true });
      if (code) { console.error(`STOP: ${s} failed for some ids (Muse refusal?) — soften those prompts or set key_source, then run again.`); process.exit(code); }
    }
    H3("sheet");
    if (H3("qa", [], { allowFail: true })) {
      console.error(`STOP: look at every clip strip in trailer/_review/, fix shot from/dur, then: node pipeline/h3/trailer.mjs qa ${epArg} --pass <ids>`);
      process.exit(5);
    }
    H3("build");
    sh("npx", ["--yes", HF_RENDER, "check"], { cwd: path.join(dir, "trailer", "video") });
    H3("render", args.workers ? ["--workers", String(args.workers)] : []);
    H3("cover");
    H3("notes");
    break;
  }
  case "produce":
    dropHfHistory();
    if (METHOD === "H2") {
      sh("node", [P("h2/stills.mjs"), dir]);
      sh("node", [P("build.mjs"), dir]);
      sh("node", [P("premix.mjs"), dir]);
      sh("python", [P("duck_fx.py"), dir, "--per-line", "--gap", "14.5", "--max", "12"]);
      sh("node", [P("clean-twin.mjs"), dir]); // text-free twin for Shorts, from the premixed project
      sh("npx", ["--yes", HF_RENDER, "check", "--timeout", "120000", "--samples", "4"], { cwd: path.join(dir, "video") }); // 9 samples of a 27-min H2 episode overrun check's own deadline (H2-E005, 2026-10-21)
      sh("node", [P("render.mjs"), dir, ...extra, ...(args.gpu ? [] : ["--gpu"]), ...(args.workers ? [] : ["--workers", "4"])]);
      break;
    }
    sh("node", [P("images.mjs"), dir]);
    sh("node", [P("review.mjs"), dir]);
    sh("node", [P("build.mjs"), dir]);
    sh("npx", ["--yes", HF_RENDER, "check"], { cwd: path.join(dir, "video") });
    sh("node", [P("render.mjs"), dir, ...extra]);
    break;
  default:
    console.error(`unknown stage ${stage}`);
    process.exit(1);
}
log(`done: ${stage}`);
