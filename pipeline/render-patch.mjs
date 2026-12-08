// Patch render (owner 2026-10-30): a small fix to a video that was already rendered in full re-renders ONLY the time
// ranges that changed and splices them into renders/<EP>_final.mp4, instead of a 3–4 h full render.
//
//   node pipeline/render-patch.mjs <EP> --dry-run            what changed since the last full render (no rendering)
//   node pipeline/render-patch.mjs <EP>                      render the changed ranges + splice + re-mix the sound if it changed
//        [--clean]                 patch <EP>_clean.mp4 from video_clean/ instead
//        [--shots sh_s3_010,…]     also re-render these shots (e.g. after an engine fix with --ignore-global)
//        [--ignore-global]         accept changes that touch every shot (rig.js, stage.js, data.js cast/world, index.html):
//                                  only the ranges found otherwise (+ --shots) are re-rendered — the rest keeps the old look
//        [--shift-at <s>]          the timeline moved by a constant Δ from <s> (old-render seconds) on — a pause or a line added
//                                  early: only the head [0, old keyframe after the change + Δ) is rendered fresh and the old
//                                  render's tail (identical, just later) is appended by stream copy. Checks: every timeline
//                                  entry / segment before <s> unchanged and after it moved by exactly Δ (whole frames), the
//                                  head's last frame = the old render's matching frame (PSNR), frame count, join frames.
//                                  With --shots <the changed shots> (H2-E022 2026-10-31, owner: "render only what changed")
//        [--shifts auto | t1:Δ1,t2:Δ2,…]  several constant shifts (piecewise, 2026-12-08 H2-E045 v07): the map old → new is read
//                                  off the build (every timeline entry, segment host and clip in both states = old→new points;
//                                  two neighbouring points with one whole-frame Δ = the old picture, moved). Changed zones (a
//                                  line / clip whose length changed, sub-frame or mixed Δs, new / removed lines and clips,
//                                  changed plates, --shots) grow to the shot cuts and render fresh; the old render's pieces
//                                  between them (cut at its keyframes, ≥ --min-piece 20 s) are stream-copied to their new place.
//                                  A list t:Δ (old seconds : cumulative Δ seconds) must agree with that map or it refuses.
//                                  Like --shift-at, moved clips' hashes are not compared (any re-merge changes them): name the
//                                  really changed shots with --shots. Checks: every point inside a copied piece moved by its Δ,
//                                  pieces + fresh = the build's frames, each fresh range's unchanged edge frames = the old
//                                  render's mapped frames (PSNR ≥ 32), decoded frames on both sides of every join, frame
//                                  count; sound = a fresh full mix + loudness. --dry-run prints every fresh range / copied piece.
//        [--audio-only]            keep every picture frame, only re-mix the sound (a voice retake when the build's picture
//                                  also changed for unrelated reasons, e.g. shared engine/template edits; implies a new mix)
//        [--ignore-env]            ignore "narration level (talking mouths)" changes (a voice retake re-levels the whole narration,
//                                  so every talking second differs by a hair — invisible; H2-E022 2026-10-31)
//        [--merge-gap 2]           join ranges closer than this (s) · [--workers N] (≤ 4) · [--keep-old] keep <EP>_final.prepatch.mp4
//        [--no-reseed]             do not automatically re-seed renders/.chunks/<kind>/ after patching (default: auto re-seed when a cache exists)
//        [--force]                 patch although the final changed since its state was saved
//   node pipeline/render-patch.mjs <EP> --baseline [--force] the existing render matches the current build: record it as the
//                                  baseline (for a render made before render.mjs saved states)
//   (= node pipeline/run.mjs patch <EP> …  =  node pipeline/render.mjs <EP> --patch …)
//
// Baseline: renders/.render_state.json, written by every full final/clean render (render.mjs) — a fingerprint of the BUILT
// project (lib/render-state.mjs). Patch = `run.mjs build` first (the patch renders the built project), then this.
// Refuses (full render needed) when the timeline moved: video length, segment starts or any timeline.json entry —
// retake voice lines with `run.mjs voice <EP> --keep-timing` (or direction.json lock_len) so it does not move.
// How: each range grows to the shot cuts around it, then to the final's keyframes (H2: every 250 frames); a trimmed copy of
// index.html (only the overlapping segments, shifted to start at the range) is rendered with the final's own settings
// (same encoder → same stream), the pieces are joined by stream copy at those keyframes (ffmpeg concat, nothing else
// re-encoded), and the sound is the old track (unchanged) or a fresh full mix (audio-only render at 1 fps) through the
// channel loudness pass (−14 LUFS). Checks: frame count, decoded frames on both sides of every join, sound length.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { episodeDir, loadConfig, readJson, parseArgs, ensureDir, log, HF_RENDER } from "./lib/common.mjs";
import { buildMethod } from "./h2/data.mjs";
import { fingerprint, readState, writeState, diffStates, rangesFromSpans, mmss } from "./lib/render-state.mjs";
import { measureLoudness, loudnormArgs } from "./lib/loudness.mjs";
import { makeTrimmer } from "./lib/trim-comp.mjs";
import { acquireGpu } from "./lib/gpu-guard.mjs";
import { segmentEnv, workersOf } from "./lib/segments.mjs";

const args = parseArgs();
const MAX_WORKERS = 4; // owner 2026-10-24
const dir = episodeDir(args._[0]);
const CFG = loadConfig();
const ep = readJson(path.join(dir, "episode.json"));
const EP = ep.episode_id;
const kind = args.clean ? "clean" : "final";
// --src / --state-dir: tests only (another built project / another state folder)
const SRC = path.resolve(dir, args.src || (args.clean ? "video_clean" : "video"));
const out = ensureDir(path.join(dir, "renders"));
const stateDir = args["state-dir"] ? path.resolve(args["state-dir"]) : out;
const final = path.join(out, `${EP}_${kind}.mp4`);
const stop = (code, msg) => {
  console.error(`STOP: ${msg}`);
  process.exit(code);
};
const ENV = { ...process.env, FFMPEG_PROCESS_TIMEOUT_MS: process.env.FFMPEG_PROCESS_TIMEOUT_MS || "3600000", HF_SEGMENTED_CAPTURE: "true" }; // segmented capture always (owner 2026-11-01)
const run = (cmd, a, opts = {}) => {
  log(`$ ${cmd} ${a.join(" ")}`);
  const r = spawnSync(cmd, a, { stdio: "inherit", shell: process.platform === "win32" && cmd === "npx", env: ENV, ...opts });
  if (r.status !== 0) stop(r.status || 1, `${cmd} failed (${r.status})`);
};
const probe = (a) => spawnSync("ffprobe", ["-v", "error", ...a], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout;
if (!fs.existsSync(path.join(SRC, "index.html"))) stop(2, `${SRC} has no index.html — run \`node pipeline/run.mjs build ${EP}\` first.`);
if (!fs.existsSync(final)) stop(2, `${final} does not exist — a patch needs a full render first (node pipeline/run.mjs render ${EP}).`);

// ---- baseline for a render made before states were saved ----
if (args.baseline) {
  const fin = fs.statSync(final).mtimeMs;
  const newer = [];
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (!/^(\.hyperframes|renders|node_modules)$/.test(f.name)) walk(p); }
      else if (fs.statSync(p).mtimeMs > fin) newer.push(path.relative(SRC, p));
    }
  };
  walk(SRC);
  if (newer.length && !args.force)
    stop(3, `${newer.length} file(s) of the build are newer than ${path.basename(final)} (${newer.slice(0, 5).join(", ")}…) — the render does not show this build. Full render, or --force if you know it does.`);
  const state = fingerprint(SRC, dir);
  const vf = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", final]).trim());
  if (vf !== state.frames && !args.force) stop(3, `${path.basename(final)} has ${vf} frames, the build ${state.frames} — they do not match.`);
  const gpu = args.gpu !== undefined ? args.gpu !== "false" : buildMethod(dir) === "H2" || !!CFG.video.gpu_encode;
  writeState(stateDir, kind, state, final, { render: { quality: CFG.video.render_quality, gpu }, baseline: new Date().toISOString() });
  log(`baseline recorded: ${path.join(stateDir, ".render_state.json")} [${kind}] = ${path.basename(final)} (${state.frames} frames, ${mmss(state.duration)})`);
  process.exit(0);
}

// ---- what changed ----
const old = readState(stateDir, kind);
if (!old)
  stop(3, `no render state for ${kind} in ${path.join(stateDir, ".render_state.json")} — the last full render predates patching. If ${path.basename(final)} shows the current build: node pipeline/render-patch.mjs ${EP} --baseline; else a full render.`);
const fst = fs.statSync(final);
if ((fst.size !== old.output?.size || Math.abs(fst.mtimeMs - old.output?.mtimeMs) > 2000) && !args.force)
  stop(3, `${path.basename(final)} changed after its state was saved (size/date) — run --baseline if it shows the build of that state, or --force.`);
// the patch renders the built project: the plan/voice must not be newer than the build
const built = fs.statSync(path.join(SRC, "index.html")).mtimeMs;
const inputs = ["shots.json", "timeline.json", "h2/cast.json", "h2/plates_meta.json", "voice/narration.wav"].map((f) => path.join(dir, f));
for (const d of ["h2/parts", "h2/inserts.d", "h2/fg"]) if (fs.existsSync(path.join(dir, d))) for (const f of fs.readdirSync(path.join(dir, d))) inputs.push(path.join(dir, d, f));
const stale = inputs.filter((f) => fs.existsSync(f) && fs.statSync(f).mtimeMs > built + 1000);
if (stale.length && !args.src) stop(2, `the build is older than ${stale.map((f) => path.relative(dir, f)).slice(0, 4).join(", ")} — run \`node pipeline/run.mjs build ${EP}\` first.`);

const cur = fingerprint(SRC, dir);
let forced = args.shots ? String(args.shots).split(",").map((s) => s.trim()).filter(Boolean) : [];
// Master Take (round 3, 2026-11-27): a take's follower shots have no clip of their own — the whole take is ONE clip under the master's id
{
  let plan0 = { shots: [] }; try { plan0 = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")); } catch {}
  const masterOf = new Map((plan0.shots || []).filter((x) => x.stage && x.stage.take && x.stage.take.idx > 0).map((x) => [x.id, x.stage.take.master]));
  const mapped = forced.filter((id) => masterOf.has(id));
  if (mapped.length) log(`--shots: ${mapped.map((id) => `${id} → ${masterOf.get(id)}`).join(", ")} (take followers re-render with their take's one clip)`);
  forced = [...new Set(forced.map((id) => masterOf.get(id) || id))];
}
const D = diffStates(old, cur, { shots: forced });
if (args["ignore-env"]) { const n = D.spans.length; D.spans = D.spans.filter((x) => x[2] !== "narration level (talking mouths)"); if (n !== D.spans.length) log(`! ignoring ${n - D.spans.length} narration-level (talking mouth) span(s) (--ignore-env)`); }
if (D.unknownShots.length) stop(2, `--shots: no clip in the build for ${D.unknownShots.join(", ")}`);
const SHIFT = args["shift-at"] !== undefined ? Number(args["shift-at"]) : null;
const SHIFTS = args.shifts !== undefined && args.shifts !== true ? String(args.shifts).trim() : args.shifts === true ? "auto" : null;
if (SHIFT !== null && SHIFTS !== null) stop(2, "--shift-at and --shifts: pick one (--shifts auto also finds a single shift)");
if (D.moved.length && SHIFT === null && SHIFTS === null) {
  console.error(`STOP: the timeline moved since the last full render — a full render is required (node pipeline/run.mjs render ${EP}):`);
  for (const m of D.moved.slice(0, 12)) console.error(`  - ${m}`);
  console.error(`  (retake voice lines with \`node pipeline/run.mjs voice ${EP} --only <ids> --keep-timing\` so the timeline stays put)`);
  process.exit(4);
}
if (D.global.length && !args["ignore-global"]) {
  console.error(`STOP: changes that touch every shot: ${D.global.join(", ")} — a full render is the safe choice.`);
  console.error(`  If only some shots really look different, patch those: --ignore-global --shots <ids> (the other shots keep the old render).`);
  process.exit(5);
}
if (D.global.length) log(`! ignoring changes to ${D.global.join(", ")} (--ignore-global)`);
// --audio-only (H2-E019 2026-10-31: a voice retake after other sessions changed the shared engine/templates): keep every
// picture frame of the old render, only re-mix the sound — the talking mouths of the retaken lines stay as rendered
if (args["audio-only"]) {
  if (D.spans.length) log(`! --audio-only: keeping the old picture (${D.spans.length} changed span(s) not re-rendered)`);
  D.spans = [];
  D.audio = true;
}

// ---- ranges → shot cuts → the final's keyframes ----
const fps = cur.fps;
const total = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", final]).trim());
// a dry run still lists the shot ranges when the final does not match (no keyframe alignment then)
const mismatch = total !== cur.frames;
if (mismatch && !args["dry-run"] && SHIFT === null && SHIFTS === null) stop(3, `${path.basename(final)} has ${total} frames but the build makes ${cur.frames} — full render.`);
const vStart = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=start_time", "-of", "csv=p=0", final]).trim()) || 0;
function keyframes(from, to) {
  const txt = probe(["-select_streams", "v:0", "-read_intervals", `${Math.max(0, from).toFixed(3)}%${to.toFixed(3)}`, "-show_entries", "packet=pts_time,flags", "-of", "csv=p=0", final]);
  return txt.split(/\r?\n/).filter((l) => /K/.test(l.split(",")[1] || "")).map((l) => Math.round((Number(l.split(",")[0]) - vStart) * fps));
}
function alignDown(f) {
  for (let w = 20; ; w *= 3) {
    const k = keyframes(f / fps - w, f / fps + 0.01).filter((x) => x <= f);
    if (k.length) return Math.max(...k);
    if (f / fps - w <= 0) return 0;
  }
}
function alignUp(f) {
  if (f >= total) return total;
  for (let w = 20; w < 1e5; w *= 3) {
    const k = keyframes(f / fps, f / fps + w).filter((x) => x >= f);
    if (k.length) return Math.min(...k);
    if (f / fps + w >= total / fps) return total;
  }
  return total;
}
// main-level clips (fade in/out) are shifted, not cut: a range never starts inside one
const T = makeTrimmer(SRC, "_patch_");
const mainClips = [...T.index.matchAll(/<div\b(?![^>]*data-composition-)[^>]*\bdata-start="([^"]*)"[^>]*\bdata-duration="([^"]*)"/g)]
  .map((m) => [Number(m[1]), Number(m[1]) + Number(m[2])]);
const chunkMan = path.join(out, ".chunks", kind, "manifest.json");
const hasChunkCache = () => !args.src && !args["state-dir"] && fs.existsSync(chunkMan);
// Auto re-seed only when the patched final shows the CURRENT build everywhere (2026-11-30 review fix): after --ignore-global
// (engine / template change kept for the unpatched shots) or --audio-only (picture kept while the build changed) the unpatched
// frames are the OLD build — seeding would file them under the current build's block hashes, and a later plain `render`
// would reuse old pixels as up to date. Those patches leave the cache as it was (its old hashes still re-render on demand).
const reseedSkip = () => (args["no-reseed"] ? "--no-reseed" : args["ignore-global"] ? "--ignore-global: unpatched shots still show the old build" : args["audio-only"] ? "--audio-only: picture kept from the old build" : null);
const reseedNote = () => { const why = reseedSkip(); return why ? `existing .chunks/${kind}/ kept untouched (${why})` : `will auto re-seed .chunks/${kind}/ after patch`; };
// --shifts: the piecewise plan (fresh ranges + old pieces at their new place) replaces the changed ranges; exits after a --dry-run
const PIECE = SHIFTS !== null ? planShifts() : null;
const ranges = [];
for (const r of PIECE ? [] : rangesFromSpans(D.spans, cur, { mergeGap: Number(args["merge-gap"] ?? 2) })) {
  let f1 = Math.floor(r.start * fps + 1e-6);
  const f2 = Math.ceil(r.end * fps - 1e-6);
  let k1 = mismatch ? f1 : alignDown(f1);
  const k2 = mismatch ? f2 : alignUp(f2);
  for (const [a, b] of mainClips) if (a < k1 / fps && k1 / fps < b && !mismatch) k1 = alignDown(Math.floor(a * fps));
  const last = ranges[ranges.length - 1];
  if (last && k1 <= last.k2) {
    last.k2 = Math.max(last.k2, k2);
    last.end = Math.max(last.end, r.end); // 2026-11-20 (SP01): a range merged in by its keyframes widens the change too — else the
    // line-up check compares a frame of the merged (changed) shot with the old render and stops (range #3, 29.7 dB)
    last.why.push(...r.why);
    last.shots.push(...r.shots);
  } else ranges.push({ ...r, k1, k2 });
}
const secs = ranges.reduce((a, r) => a + (r.k2 - r.k1) / fps, 0);
if (!PIECE) {
console.log(`\n${EP} ${kind} — patch against the full render of ${old.created?.slice(0, 16) || "?"} (${path.basename(final)})`);
if (mismatch) console.log(`  ! ${path.basename(final)} has ${total} frames, the build ${cur.frames}: it is not this build's render — ranges below are shot ranges only (no keyframe alignment); a patch would refuse`);
if (!ranges.length) console.log("  picture: nothing changed");
for (const [i, r] of ranges.entries()) {
  const why = [...new Set(r.why)], shots = [...new Set(r.shots)];
  console.log(`  #${i + 1} ${mmss(r.k1 / fps)} – ${mmss(r.k2 / fps)}  (${((r.k2 - r.k1) / fps).toFixed(1)} s, frames ${r.k1}–${r.k2 - 1}; changed ${mmss(r.start)}–${mmss(r.end)})`);
  console.log(`      shots: ${shots.slice(0, 8).join(", ")}${shots.length > 8 ? ` … +${shots.length - 8}` : ""}`);
  console.log(`      why:   ${why.slice(0, 4).join(" · ")}${why.length > 4 ? ` · +${why.length - 4} more` : ""}`);
}
console.log(`  sound: ${D.audio ? "changed → full re-mix (audio-only pass) + loudness" : "unchanged → old track copied"}`);
if (hasChunkCache()) console.log(`  cache: ${reseedNote()}`);
console.log(`  to render: ${secs.toFixed(1)} s of ${cur.duration.toFixed(0)} s (${((100 * secs) / cur.duration).toFixed(1)} %)\n`);
if (args["dry-run"] && SHIFT === null) process.exit(0);
if (!ranges.length && !D.audio && SHIFT === null) {
  log("nothing to patch");
  process.exit(0);
}
}

// H2 pre-render QA gate (2026-11-30 P0, opt-in via cast.json gate: 1 or --gate):
// On gated episodes, check freshness + global blockers + all shots in the patched ranges (expanding Master Takes).
if (!args["dry-run"] && !args["skip-qa"] && !(args["audio-only"] && !ranges.length)) {
  const castPath = path.join(dir, "h2", "cast.json");
  if (fs.existsSync(castPath)) {
    const cast = readJson(castPath, {});
    if (cast.gate || args.gate) {
      const { evaluateH2Gate, formatH2GateSummary } = await import("./h2/h2-gate.mjs");
      const planPatch = readJson(path.join(dir, "shots.json"), { shots: [] });
      const takeMembers = new Map();
      for (const s of planPatch.shots || []) {
        if (s?.stage?.take?.master && Array.isArray(s.stage.take.ids)) {
          takeMembers.set(s.stage.take.master, s.stage.take.ids);
          takeMembers.set(s.id, s.stage.take.ids);
        }
      }
      const changedShots = new Set();
      for (const r of PIECE ? PIECE.fresh : ranges) for (const sid of r.shots || []) {
        changedShots.add(sid);
        for (const m of takeMembers.get(sid) || []) changedShots.add(m);
      }
      for (const sid of forced) {
        changedShots.add(sid);
        for (const m of takeMembers.get(sid) || []) changedShots.add(m);
      }
      const g = evaluateH2Gate(dir, { onlyShots: changedShots.size ? changedShots : null });
      if (!g.ok) {
        for (const l of formatH2GateSummary(EP, g)) console.error(l);
        stop(3, `H2 pre-render gate failed on patched shot(s) — fix the issues above or record inspected waivers via \`node pipeline/run.mjs h2-gate ${EP} --waive ... --reason "..."\` (or --skip-qa for a test patch)`);
      }
      log(`h2-gate (patch): OK (${changedShots.size ? `${changedShots.size} patched shot(s)` : "full episode"}${g.waived.length ? `, ${g.waived.length} waived` : ""})`);
    } else {
      log(`h2-gate (patch): skipped (legacy episode without cast.gate — pass --gate to enforce)`);
    }
  }
}

// ---- owner rule: one GPU job at a time, machine-wide — wait for a running render / voice (owner 2026-11-05: never STOP) ----
if (!args["dry-run"]) await acquireGpu(`patch ${EP} ${kind}`);

// ---- trimmed compositions (shared lib/trim-comp.mjs) ----
const tmp = path.join(out, `.patch_${kind}`);
if (!args["dry-run"]) ensureDir(tmp);
const flags = ["--quality", old.render?.quality || CFG.video.render_quality, "--workers", String(Math.min(Number(args.workers) || MAX_WORKERS, MAX_WORKERS)), ...((old.render?.gpu ?? true) ? ["--gpu"] : [])];
const comp = (name, html) => T.comp(name, html);
const trimmed = (...a) => {
  try { return T.trimmed(...a); } catch (e) { stop(6, e.message); }
};
process.on("exit", () => T.cleanup());

/** Keep renders/.chunks/<kind>/ in sync with the patched final so the next block render reuses every patched range. */
function reseedChunks() {
  T.cleanup();
  if (!hasChunkCache()) return;
  const why = reseedSkip();
  if (why) { if (!args["no-reseed"]) log(`.chunks/${kind}/ not re-seeded (${why}) — the next block render re-renders the blocks that differ; seed by hand (node pipeline/run.mjs chunks ${EP} seed) only if every frame of the final shows this build`); return; }
  log(`re-seeding .chunks/${kind}/ from patched ${path.basename(final)}…`);
  const r = spawnSync("node", [fileURLToPath(new URL("./render-chunks.mjs", import.meta.url)), dir, "seed", ...(args.clean ? ["--clean"] : [])], { stdio: "inherit" });
  if (r.status !== 0) {
    log(`! block cache not re-seeded (render-chunks.mjs seed exited ${r.status}) — run \`node pipeline/run.mjs chunks ${EP} seed${args.clean ? " --clean" : ""}\` before the next block render`);
  }
}

/** PSNR (dB, 99 = identical) of one frame of a at ta s against one frame of b at tb s */
function psnr(a, ta, b, tb) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-ss", Math.max(0, ta - 0.005).toFixed(6), "-i", a, "-ss", Math.max(0, tb - 0.005).toFixed(6), "-i", b,
    "-lavfi", "[0:v]trim=end_frame=1[a];[1:v]trim=end_frame=1[b];[a][b]psnr=stats_file=-", "-an", "-f", "null", "-"], { encoding: "utf8" });
  const m = (r.stdout || "").match(/psnr_avg:(inf|[\d.]+)/);
  return !m ? 0 : m[1] === "inf" ? 99 : Number(m[1]);
}
const t0 = Date.now();
if (SHIFT !== null) { shiftPatch(); process.exit(0); }
if (PIECE) { piecewisePatch(PIECE); process.exit(0); }
function shiftPatch() {
  const EPSs = 0.002, d = cur.duration - old.duration, df = cur.frames - old.frames;
  if (!df || Math.abs(d * fps - df) > 0.51) stop(4, `--shift-at: length moved ${d.toFixed(3)} s = ${(d * fps).toFixed(2)} frames — not a whole-frame shift`);
  const D2 = df / fps, bad = [];
  // timeline: from the shift point on moved by exactly Δ. Before it, anything may change (new lines, a reorder: H2-E016
  // opening rewrite 2026-11-04) as long as it stays inside the head [0, SHIFT + Δ), which is rendered fresh anyway.
  const prev = new Map(old.timeline.entries.map((e) => [e[0], e]));
  for (const e of cur.timeline.entries) {
    const o = prev.get(e[0]);
    if (!o || o[1] < SHIFT - EPSs) {
      if (e[1] >= SHIFT + D2 - EPSs) bad.push(`${o ? "" : "new entry "}${e[0]} at ${e[1].toFixed(3)} lands past the head (${(SHIFT + D2).toFixed(3)})`);
      continue;
    }
    const want = o[1] + D2;
    if (Math.abs(e[1] - want) > EPSs) bad.push(`${e[0]} ${o[1].toFixed(3)} → ${e[1].toFixed(3)} (want ${want.toFixed(3)})`);
  }
  for (const h of cur.hosts) {
    const o = old.hosts.find((x) => x.id === h.id);
    if (!o) { bad.push(`new segment ${h.id}`); continue; }
    const ws = o.start >= SHIFT - EPSs ? o.start + D2 : o.start, wd = o.start < SHIFT && o.start + o.dur > SHIFT ? o.dur + D2 : o.dur;
    if (Math.abs(h.start - ws) > EPSs || Math.abs(h.dur - wd) > EPSs) bad.push(`segment ${h.id} ${o.start.toFixed(2)}+${o.dur.toFixed(2)} → ${h.start.toFixed(2)}+${h.dur.toFixed(2)}`);
  }
  if (bad.length) stop(4, `--shift-at ${SHIFT}: not a clean shift by ${D2.toFixed(3)} s — ${bad.slice(0, 6).join("; ")}`);
  // the changed region (new time) = the forced shots' clips; the head ends on the first old keyframe after it (old time) + Δ
  let endNew = SHIFT + D2;
  for (const seg of Object.values(cur.segments)) for (const c of Object.values(seg.clips)) if (forced.some((f) => c.shot === f)) endNew = Math.max(endNew, seg.start + c.s + c.d);
  const endOld = endNew - D2;
  const K = alignUp(Math.ceil(endOld * fps - 1e-6)), H = K + df;
  if (K >= total) stop(4, `--shift-at: no keyframe of the old render after ${mmss(endOld)} — full render`);
  log(`shift ${D2.toFixed(3)} s (${df} frames) from ${mmss(SHIFT)}: head 0 – ${mmss(H / fps)} rendered fresh (${H} frames), old ${mmss(K / fps)} – end appended`);
  if (hasChunkCache()) log(`cache: ${reseedNote()}`);
  if (args["dry-run"]) process.exit(0); // (the GPU lock was taken above, before shiftPatch runs)
  const head = path.join(tmp, "head.mp4");
  comp("_patch_head.html", trimmed(0, H / fps, false, "h_"));
  run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", "_patch_head.html", "-o", `"${head}"`, ...flags], { env: segmentEnv(ENV, H, workersOf(flags)) });
  const n = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", head]).trim());
  if (n !== H) stop(6, `head rendered ${n} frames, expected ${H} — nothing replaced.`);
  const p = psnr(head, (H - 1) / fps, final, (K - 1) / fps + vStart);
  log(`  head's last frame vs the old render's frame ${K - 1}: ${p.toFixed(1)} dB`);
  if (p < 32) stop(6, `the head's last frame does not match the old render (${p.toFixed(1)} dB) — the shift is off; nothing replaced (${head})`);
  // sound: always a fresh full mix (the timing moved)
  const target = CFG.audio.final_lufs, araw = path.join(tmp, "audio_raw.mp4"), am = path.join(tmp, "audio.m4a");
  comp("_patch_audio.html", trimmed(0, cur.duration, true));
  log("sound: audio-only pass of the full timeline (1 fps picture)");
  run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", "_patch_audio.html", "-o", `"${araw}"`, "--fps", "1", "--quality", "draft", "--workers", "1"]);
  const meas = measureLoudness(araw, target);
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", araw, "-vn", "-t", (cur.frames / fps).toFixed(6), ...loudnormArgs(meas, target), am]);
  log(`loudness ${meas.input_i} LUFS → ${target} LUFS`);
  const q = (x) => `file '${x.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
  const timescale = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=time_base", "-of", "csv=p=0", final]).trim().split("/")[1]) || 15360;
  const next = path.join(out, `${EP}_${kind}.patching.mp4`), list = path.join(tmp, "concat.txt");
  const md5 = (file, f, base = 0) =>
    (spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", Math.max(0, (f - base) / fps - 0.005).toFixed(6), "-i", file, "-map", "0:v:0", "-frames:v", "2", "-f", "framemd5", "-"], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout || "")
      .split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop().trim());
  const same = (a, b) => a.length === 2 && a.every((x, i) => x === b[i]);
  const go = (video) => {
    fs.writeFileSync(list, ["ffconcat version 1.0", q(head), `duration ${(H / fps).toFixed(6)}`, q(video), `inpoint ${(K / fps + vStart + 0.0005).toFixed(6)}`].join("\n") + "\n");
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", am, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-bsf:v", `setts=ts=N/(${fps}*TB)`, "-video_track_timescale", String(timescale), "-c:a", "copy", "-movflags", "+faststart", next]);
    const nf = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", next]).trim());
    if (nf !== cur.frames) return `the spliced video has ${nf} frames, the build ${cur.frames}`;
    if (!same(md5(next, H - 2), md5(head, H - 2))) return "frames before the join differ from the head";
    if (!same(md5(next, H), md5(final, K))) return "frames after the join differ from the old render";
    return null;
  };
  let prob = go(final);
  if (prob) {
    log(`! ${prob} — retrying from a picture-only copy`);
    const vonly = path.join(tmp, "final_video.mp4");
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", final, "-map", "0:v:0", "-c", "copy", vonly]);
    prob = go(vonly);
  }
  if (prob) stop(6, `${prob} — ${path.basename(final)} left as it was (${next} kept)`);
  const prevF = path.join(out, `${EP}_${kind}.prepatch.mp4`);
  fs.rmSync(prevF, { force: true });
  try { fs.renameSync(final, prevF); } catch (e) { stop(6, `cannot move ${path.basename(final)} (${e.code}) — the patched video is ${next}`); }
  fs.renameSync(next, final);
  if (!args["keep-old"]) fs.rmSync(prevF, { force: true });
  fs.rmSync(tmp, { recursive: true, force: true });
  writeState(stateDir, kind, cur, final, { render: old.render, patches: [...(old.patches || []), { at: new Date().toISOString(), shift: { at: SHIFT, frames: df }, head: [0, H], from: old.created }] });
  log(`shift-patched: ${(H / fps).toFixed(1)} s head re-rendered + old tail from ${mmss(K / fps)} + sound re-mixed in ${((Date.now() - t0) / 60000).toFixed(1)} min → ${final} (${mmss(cur.frames / fps)})`);
  reseedChunks();
}
// ---- --shifts: several constant timeline shifts (piecewise, 2026-12-08, H2-E045 v07) ----
// The map old → new is read off the build itself: every timeline.json entry, segment host and clip that exists in both
// states is a pair of points (old start → new start, old end → new end). Between two neighbouring points (new time) that
// moved by the same WHOLE-frame Δ the picture is the old one, just later/earlier; anything else (a point that moved by a
// fraction of a frame, two Δs meeting, a line / clip whose start and end moved differently, new / removed lines and clips,
// changed plates, --shots) is a changed zone → grown to the shot cuts → rendered fresh. The old render's pieces between the
// changed zones are cut at its own keyframes and stream-copied to their new place.
function planShifts() {
  const ptsGroup = 0.001; // points closer than 1 ms (new time) are one instant
  const EPSs = 0.002, minPiece = Number(args["min-piece"] ?? 20), name = path.basename(final);
  if (!old.timeline || !cur.timeline) stop(4, "--shifts needs timeline.json in both the render state and the build");
  if (old.fps !== cur.fps) stop(4, `--shifts: fps ${old.fps} → ${cur.fps} — full render`);
  if (total !== old.frames) stop(3, `${name} has ${total} frames but its render state says ${old.frames} — it is not the render of that state`);
  const wf = (d) => { const f = Math.round(d * fps); return Math.abs(d * fps - f) <= EPSs * fps ? f : null; }; // whole-frame Δ (frames) or null
  const dfEnd = cur.frames - total;
  if (wf(cur.duration - old.duration) === null) stop(4, `--shifts: length moved ${(cur.duration - old.duration).toFixed(3)} s = ${((cur.duration - old.duration) * fps).toFixed(2)} frames — not whole frames`);
  const pts = [], zones = [], oldZones = []; // zones: [newStart, newEnd, why, shot] · oldZones: [oldStart, oldEnd, why]
  const pt = (o, n) => pts.push({ o, n, df: wf(n - o) });
  const zone = (a, b, why, shot) => zones.push([a, Math.max(b, a + 1 / fps), why, shot]);
  pt(0, 0);
  pt(old.duration, cur.duration);
  // timeline.json lines
  const prevE = new Map(old.timeline.entries.map((e) => [e[0], e])), curE = new Set();
  for (const e of cur.timeline.entries) {
    curE.add(e[0]);
    const o = prevE.get(e[0]), ce = e[2] ?? e[1];
    if (!o) { zone(e[1], ce, `new line ${e[0]}`); continue; }
    const oe = o[2] ?? o[1];
    pt(o[1], e[1]); pt(oe, ce);
    if (wf(e[1] - o[1]) === null || wf(e[1] - o[1]) !== wf(ce - oe)) zone(e[1], ce, `line ${e[0]} re-timed`);
  }
  for (const o of old.timeline.entries) if (!curE.has(o[0])) oldZones.push([o[1], o[2] ?? o[1], `removed line ${o[0]}`]);
  // segment hosts
  for (const h of cur.hosts) {
    const o = old.hosts.find((x) => x.id === h.id);
    if (!o) { zone(h.start, h.start + h.dur, `new segment ${h.id}`); continue; }
    pt(o.start, h.start); pt(o.start + o.dur, h.start + h.dur);
  }
  for (const o of old.hosts) if (!cur.hosts.some((h) => h.id === o.id)) oldZones.push([o.start, o.start + o.dur, `removed segment ${o.id}`]);
  // clips (shots, bars, cards…): their cut points join the map; a clip whose length changed is a changed zone. Clip HASHES are
  // not compared: a clip that moved inside its segment, or any re-merge, changes them (like --shift-at, the content of the
  // moved shots is trusted — list the really changed ones with --shots).
  const changedPlates = new Set(Object.keys({ ...old.plates, ...cur.plates }).filter((p) => old.plates[p] !== cur.plates[p]));
  const isForced = (f, id, c) => { const bare = id.replace(/^seg\d+-/, ""), n = String(f).replace(/_/g, "-"); return f === c.shot || f === id || bare === n || bare.startsWith(n + "-"); };
  let hashOnly = 0;
  const frameChanged = [];
  for (const [sid, seg] of Object.entries(cur.segments)) {
    const os = old.segments[sid];
    if (os && os.frame !== seg.frame) frameChanged.push(sid);
    for (const [id, c] of Object.entries(seg.clips)) {
      const o = os?.clips[id];
      if (forced.some((f) => isForced(f, id, c))) zone(c.s, c.s + c.d, "--shots", c.shot);
      if ((c.plates || []).some((p) => changedPlates.has(p))) zone(c.s, c.s + c.d, `plate ${(c.plates || []).filter((p) => changedPlates.has(p)).join(", ")} changed`, c.shot);
      if (!o) { zone(c.s, c.s + c.d, `new ${id}`, c.shot); continue; }
      pt(o.s, c.s); pt(o.s + o.d, c.s + c.d);
      if (wf(c.s - o.s) === null || wf(c.s - o.s) !== wf(c.s + c.d - o.s - o.d)) zone(c.s, c.s + c.d, `${id} re-timed`, c.shot);
      else if (o.h !== c.h) hashOnly++;
    }
    if (os) for (const [id, o] of Object.entries(os.clips)) if (!seg.clips[id]) oldZones.push([o.s, o.s + o.d, `removed ${id}`]);
  }
  // the map: group the points by new time; a gap between two groups is rigid when both carry one and the same whole-frame Δ
  pts.sort((a, b) => a.n - b.n || a.o - b.o);
  const groups = [];
  for (const p of pts) {
    const g = groups[groups.length - 1];
    if (g && p.n - g.n <= ptsGroup) g.dfs.add(p.df); else groups.push({ n: p.n, dfs: new Set([p.df]) });
  }
  const one = (g) => (g.dfs.size === 1 && !g.dfs.has(null) ? [...g.dfs][0] : null);
  const runs = []; // [newStart, newEnd, df]
  for (let i = 0; i + 1 < groups.length; i++) {
    const a = groups[i], b = groups[i + 1], df = one(a);
    if (df !== null && df === one(b)) {
      const r = runs[runs.length - 1];
      if (r && r[2] === df && Math.abs(r[1] - a.n) <= ptsGroup) r[1] = b.n; else runs.push([a.n, b.n, df]);
    } else zone(a.n, b.n, "timeline moved unevenly");
  }
  for (const [s, e, why] of oldZones) {
    const r = runs.find((x) => s >= x[0] - x[2] / fps - ptsGroup && s < x[1] - x[2] / fps);
    if (r) zone(s + r[2] / fps, e + r[2] / fps, why);
  }
  // explicit --shifts t:Δ,… = the expected map (old seconds : Δ seconds, cumulative); auto = whatever the build says
  let expect = null;
  if (SHIFTS !== "auto") {
    expect = SHIFTS.split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
      const m = x.match(/^([\d.]+)\s*:\s*([+-]?[\d.]+)$/);
      if (!m) stop(2, `--shifts: "${x}" is not <old seconds>:<Δ seconds>`);
      const df = wf(Number(m[2]));
      if (df === null) stop(4, `--shifts: Δ ${m[2]} s is not a whole number of frames at ${fps} fps`);
      return { t: Number(m[1]), df };
    }).sort((a, b) => a.t - b.t);
  }
  const expDf = (oldT) => { let d = 0; for (const x of expect) if (oldT >= x.t - EPSs) d = x.df; return d; };
  // changed zones → shot cuts (the current build) → merged
  const fz = rangesFromSpans(zones.map(([a, b, why, shot]) => [Math.max(0, a), Math.min(cur.duration, b), why, shot]), cur, { mergeGap: Number(args["merge-gap"] ?? 2) });
  // the old render's pieces: the runs minus the changed zones, shrunk to the old render's keyframes
  const pieces = [];
  for (const [A, B, df] of runs) {
    let cand = [[A, B]];
    for (const z of fz) cand = cand.flatMap(([a, b]) => (z.end <= a || z.start >= b ? [[a, b]] : [[a, z.start], [z.end, b]].filter(([x, y]) => y - x > 1 / fps)));
    for (const [a, b] of cand) {
      const o1 = Math.ceil(a * fps - 1e-6) - df, o2 = Math.floor(b * fps + 1e-6) - df;
      if (o2 - o1 < minPiece * fps) continue;
      const K1 = o1 <= 0 ? 0 : alignUp(o1);
      let K2 = o2 >= total ? total : alignDown(o2);
      // a fresh range never starts inside a main-level clip (fade): end the piece before it
      for (let pass = 0; pass < 3; pass++) {
        const mc = mainClips.find(([x, y]) => x < (K2 + df) / fps && (K2 + df) / fps < y);
        if (!mc || K2 >= total) break;
        K2 = alignDown(Math.floor(mc[0] * fps + 1e-6) - df);
      }
      if (K2 - K1 < minPiece * fps) continue;
      pieces.push({ K1, K2, df, cand: [a, b] });
    }
  }
  pieces.sort((x, y) => x.K1 + x.df - (y.K1 + y.df));
  // fresh = everything the pieces leave
  const fresh = [];
  let at = 0, prevP = null;
  const shotsIn = (f1, f2) => {
    const ids = new Set();
    for (const seg of Object.values(cur.segments)) for (const c of Object.values(seg.clips)) if (c.shot && c.s < f2 / fps - 0.01 && c.s + c.d > f1 / fps + 0.01) ids.add(c.shot);
    return [...ids];
  };
  const whyIn = (f1, f2) => [...new Set(fz.filter((z) => z.start < f2 / fps && z.end > f1 / fps).flatMap((z) => z.why))];
  for (const p of [...pieces, null]) {
    const n1 = p ? p.K1 + p.df : cur.frames;
    if (n1 < at) stop(6, `--shifts: pieces overlap at new frame ${n1} (< ${at}) — internal error, nothing rendered`);
    if (n1 > at) fresh.push({ f1: at, f2: n1, left: prevP, right: p, shots: shotsIn(at, n1), why: whyIn(at, n1) });
    if (p) { at = p.K2 + p.df; prevP = p; }
  }
  // guards: every point inside a piece moved by its Δ, no changed zone inside it, the pieces + fresh ranges cover the build
  const bad = [];
  for (const p of pieces) {
    const n1 = (p.K1 + p.df) / fps, n2 = (p.K2 + p.df) / fps;
    for (const g of groups) if (g.n > n1 + ptsGroup && g.n < n2 - ptsGroup && one(g) !== p.df) bad.push(`point at ${mmss(g.n)} moved by ${[...g.dfs].join("/")} f inside a piece shifted by ${p.df} f`);
    for (const z of zones) if (z[0] < n2 - 1e-3 && z[1] > n1 + 1e-3) bad.push(`${z[2]} (${mmss(z[0])}) inside a copied piece`);
    if (p.K2 + p.df > cur.frames || p.K1 < 0 || p.K2 > total) bad.push(`piece ${p.K1}–${p.K2} (Δ ${p.df} f) runs off the video`);
    if (expect && expDf(p.K1 / fps) !== p.df) bad.push(`old ${mmss(p.K1 / fps)} – ${mmss(p.K2 / fps)} moved by ${(p.df / fps).toFixed(3)} s but --shifts says ${(expDf(p.K1 / fps) / fps).toFixed(3)} s there`);
  }
  const last = pieces[pieces.length - 1];
  if (last && last.K2 === total && last.df !== dfEnd) bad.push(`the last piece ends the old video but moved by ${last.df} f, the length by ${dfEnd} f`);
  const sum = pieces.reduce((a, p) => a + p.K2 - p.K1, 0) + fresh.reduce((a, f) => a + f.f2 - f.f1, 0);
  if (sum !== cur.frames) bad.push(`pieces + fresh ranges = ${sum} frames, the build ${cur.frames}`);
  if (bad.length) stop(4, `--shifts: not a clean piecewise shift — ${bad.slice(0, 6).join("; ")}${bad.length > 6 ? ` … +${bad.length - 6}` : ""}`);

  // ---- the plan ----
  const freshS = fresh.reduce((a, f) => a + (f.f2 - f.f1) / fps, 0), copyS = pieces.reduce((a, p) => a + (p.K2 - p.K1) / fps, 0);
  const sg = (df) => `${df >= 0 ? "+" : "−"}${(Math.abs(df) / fps).toFixed(3)} s (${df} f)`;
  console.log(`\n${EP} ${kind} — piecewise shift patch against the render of ${old.created?.slice(0, 16) || "?"} (${name}: ${mmss(old.duration)} → build ${mmss(cur.duration)}, ${sg(dfEnd)})`);
  console.log(`  map (new time): ${runs.filter((r) => r[1] - r[0] >= minPiece).map((r) => `${mmss(r[0])}–${mmss(r[1])} ${sg(r[2])}`).join(" · ") || "no run ≥ min-piece"}`);
  const items = [...fresh.map((f) => ({ n: f.f1, f })), ...pieces.map((p) => ({ n: p.K1 + p.df, p }))].sort((a, b) => a.n - b.n);
  let fi = 0;
  for (const it of items) {
    if (it.f) {
      const f = it.f, sh = f.shots;
      console.log(`  FRESH #${++fi} new ${mmss(f.f1 / fps)} – ${mmss(f.f2 / fps)}  (${((f.f2 - f.f1) / fps).toFixed(1)} s, frames ${f.f1}–${f.f2 - 1})`);
      console.log(`      shots: ${sh.slice(0, 8).join(", ")}${sh.length > 8 ? ` … +${sh.length - 8}` : ""}`);
      if (f.why.length) console.log(`      why:   ${f.why.slice(0, 4).join(" · ")}${f.why.length > 4 ? ` · +${f.why.length - 4} more` : ""}`);
    } else {
      const p = it.p;
      console.log(`  copy  old ${mmss(p.K1 / fps)} – ${mmss(p.K2 / fps)} → new ${mmss((p.K1 + p.df) / fps)} – ${mmss((p.K2 + p.df) / fps)}  (${((p.K2 - p.K1) / fps).toFixed(1)} s, ${sg(p.df)})`);
    }
  }
  if (hashOnly || frameChanged.length || D.global.length)
    console.log(`  not re-rendered (like --shift-at; add --shots if they really look different): ${hashOnly} clip(s) differ by hash only${frameChanged.length ? `, segment frame/script changed in ${frameChanged.join(", ")}` : ""}${D.global.length ? `, global ${D.global.join(", ")}${args["ignore-global"] ? " (--ignore-global)" : ""}` : ""}`);
  console.log(`  sound: fresh full mix (audio-only pass) + loudness ${CFG.audio.final_lufs} LUFS`);
  if (hasChunkCache()) console.log(`  cache: ${reseedNote()}`);
  const estMin = freshS * 2.1 / 60 + fresh.length * 0.5 + 8; // H2-E045 v05: 93 s head in 3.3 min at 4 workers; the 1 fps sound pass ≈ 8 min
  console.log(`  to render: ${freshS.toFixed(1)} s fresh in ${fresh.length} range(s) of ${cur.duration.toFixed(0)} s (${((100 * freshS) / cur.duration).toFixed(1)} %), ${pieces.length} old piece(s) copied (${copyS.toFixed(1)} s) · ≈ ${Math.round(estMin)} min\n`);
  if (args["dry-run"]) process.exit(0);
  return { fresh, pieces, runs };
}

function piecewisePatch({ fresh, pieces }) {
  const name = path.basename(final);
  const inCand = (f, df) => pieces.some((p) => p.df === df && f / fps >= p.cand[0] + 0.05 && (f + 1) / fps <= p.cand[1] - 0.05);
  for (const [i, f] of fresh.entries()) {
    f.file = path.join(tmp, `fresh${i + 1}.mp4`);
    const n = f.f2 - f.f1, cn = `_patch_fresh${i + 1}.html`;
    comp(cn, trimmed(f.f1 / fps, n / fps, false, `f${i + 1}_`));
    log(`fresh #${i + 1}: ${mmss(f.f1 / fps)} – ${mmss(f.f2 / fps)} (${n} frames)`);
    run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", cn, "-o", `"${f.file}"`, ...flags], { env: segmentEnv(ENV, n, workersOf(flags)) });
    const got = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", f.file]).trim());
    if (got !== n) stop(6, `fresh #${i + 1} rendered ${got} frames, expected ${n} — nothing replaced.`);
    // line-up: an edge frame outside the changed zones must be the old render's frame at its old time
    let checked = 0;
    for (const [fr, side, df, label] of [[f.f1, f.left, f.left?.df, "first"], [f.f2 - 1, f.right, f.right?.df, "last"]]) {
      if (!side || !inCand(fr, df)) continue;
      const p = psnr(f.file, (fr - f.f1) / fps, final, (fr - df) / fps + vStart);
      log(`  ${label} frame vs the old render's frame ${fr - df}: ${p.toFixed(1)} dB`);
      if (p < 32) stop(6, `fresh #${i + 1}: its ${label} frame (unchanged, old frame ${fr - df}) does not match the old render (${p.toFixed(1)} dB) — the shift map or the trimmed composition is off; nothing replaced (${f.file}).`);
      checked++;
    }
    if (!checked && (f.left || f.right)) log(`  ! fresh #${i + 1}: no unchanged edge frame to line up with the old render (joins still checked after the splice)`);
  }
  // sound: always a fresh full mix (the timing moved)
  const target = CFG.audio.final_lufs, araw = path.join(tmp, "audio_raw.mp4"), am = path.join(tmp, "audio.m4a");
  comp("_patch_audio.html", trimmed(0, cur.duration, true));
  log("sound: audio-only pass of the full timeline (1 fps picture)");
  run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", "_patch_audio.html", "-o", `"${araw}"`, "--fps", "1", "--quality", "draft", "--workers", "1"]);
  const meas = measureLoudness(araw, target);
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", araw, "-vn", "-t", (cur.frames / fps).toFixed(6), ...loudnormArgs(meas, target), am]);
  log(`loudness ${meas.input_i} LUFS → ${target} LUFS`);
  const q = (x) => `file '${x.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
  const timescale = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=time_base", "-of", "csv=p=0", final]).trim().split("/")[1]) || 15360;
  const next = path.join(out, `${EP}_${kind}.patching.mp4`), list = path.join(tmp, "concat.txt");
  const st = new Map(), startOf = (f) => { if (!st.has(f)) st.set(f, Number(probe(["-select_streams", "v:0", "-show_entries", "stream=start_time", "-of", "csv=p=0", f]).trim()) || 0); return st.get(f); };
  const md5 = (file, f, base = 0) =>
    (spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", Math.max(0, (f - base) / fps + startOf(file) - 0.005).toFixed(6), "-i", file, "-map", "0:v:0", "-frames:v", "2", "-f", "framemd5", "-"], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout || "")
      .split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop().trim());
  const same = (a, b) => a.length === 2 && a.every((x, i) => x === b[i]);
  const go = (video) => {
    const items = [...fresh.map((f) => ({ n: f.f1, f })), ...pieces.map((p) => ({ n: p.K1 + p.df, p }))].sort((a, b) => a.n - b.n);
    const lines = ["ffconcat version 1.0"];
    for (const it of items) {
      if (it.f) { lines.push(q(it.f.file), `duration ${((it.f.f2 - it.f.f1) / fps).toFixed(6)}`); continue; }
      // the old picture from keyframe K1 to keyframe K2 (as splice(): inpoint lands ON K1, K2 is the first frame dropped)
      lines.push(q(video));
      if (it.p.K1 > 0) lines.push(`inpoint ${(it.p.K1 / fps + vStart + 0.0005).toFixed(6)}`);
      if (it.p.K2 < total) lines.push(`outpoint ${(it.p.K2 / fps + vStart - 0.0005).toFixed(6)}`);
    }
    fs.writeFileSync(list, lines.join("\n") + "\n");
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", am, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-bsf:v", `setts=ts=N/(${fps}*TB)`, "-video_track_timescale", String(timescale), "-c:a", "copy", "-movflags", "+faststart", next]);
    st.delete(next);
    const nf = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", next]).trim());
    if (nf !== cur.frames) return `the spliced video has ${nf} frames, the build ${cur.frames}`;
    const badJ = [];
    for (const [i, f] of fresh.entries()) {
      if (f.left && !same(md5(next, f.f1 - 2), md5(final, f.f1 - 2 - f.left.df))) badJ.push(`#${i + 1} before ${mmss(f.f1 / fps)}`);
      if (!same(md5(next, f.f1), md5(f.file, f.f1, f.f1))) badJ.push(`#${i + 1} start ${mmss(f.f1 / fps)}`);
      if (!same(md5(next, f.f2 - 2), md5(f.file, f.f2 - 2, f.f1))) badJ.push(`#${i + 1} end ${mmss(f.f2 / fps)}`);
      if (f.right && !same(md5(next, f.f2), md5(final, f.f2 - f.right.df))) badJ.push(`#${i + 1} after ${mmss(f.f2 / fps)}`);
    }
    return badJ.length ? `decoded frames differ at the joins: ${badJ.join(", ")}` : null;
  };
  let prob = go(final);
  if (prob) {
    log(`! ${prob} — retrying from a picture-only copy`);
    const vonly = path.join(tmp, "final_video.mp4");
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", final, "-map", "0:v:0", "-c", "copy", vonly]);
    prob = go(vonly);
  }
  if (prob) stop(6, `${prob} — ${name} left as it was (${next} and ${tmp} kept to inspect)`);
  const ad = Number(probe(["-select_streams", "a:0", "-show_entries", "stream=duration", "-of", "csv=p=0", next]).trim());
  if (Math.abs(ad - cur.frames / fps) > 0.25) log(`! sound is ${ad.toFixed(2)} s for ${(cur.frames / fps).toFixed(2)} s of picture — check the end`);
  const prevF = path.join(out, `${EP}_${kind}.prepatch.mp4`);
  fs.rmSync(prevF, { force: true });
  try { fs.renameSync(final, prevF); } catch (e) { stop(6, `cannot move ${name} (${e.code}) — the patched video is ${next}`); }
  fs.renameSync(next, final);
  if (!args["keep-old"]) fs.rmSync(prevF, { force: true });
  fs.rmSync(tmp, { recursive: true, force: true });
  const freshS = fresh.reduce((a, f) => a + (f.f2 - f.f1) / fps, 0);
  writeState(stateDir, kind, cur, final, { render: old.render, patches: [...(old.patches || []), { at: new Date().toISOString(), shifts: pieces.map((p) => ({ old: [p.K1, p.K2], frames: p.df })), ranges: fresh.map((f) => [f.f1, f.f2]), audio: true, from: old.created }] });
  log(`shift-patched (piecewise): ${freshS.toFixed(1)} s in ${fresh.length} range(s) re-rendered + ${pieces.length} old piece(s) moved + sound re-mixed in ${((Date.now() - t0) / 60000).toFixed(1)} min → ${final} (${mmss(cur.frames / fps)})`);
  reseedChunks();
  if (args["keep-old"]) log(`old render kept: ${prevF}`);
  if (kind === "final" && fs.existsSync(path.join(out, "shorts"))) log(`! Shorts are cut from the final: re-cut them (the timeline moved)`);
}
for (const [i, r] of ranges.entries()) {
  r.file = path.join(tmp, `range${i + 1}.mp4`);
  const name = `_patch_range${i + 1}.html`;
  comp(name, trimmed(r.k1 / fps, (r.k2 - r.k1) / fps, false, `r${i + 1}_`));
  log(`range #${i + 1}: ${mmss(r.k1 / fps)} – ${mmss(r.k2 / fps)} (${r.k2 - r.k1} frames)`);
  run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", name, "-o", `"${r.file}"`, ...flags], { env: segmentEnv(ENV, r.k2 - r.k1, workersOf(flags)) }); // one segment per worker (2026-11-19)
  const n = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", r.file]).trim());
  if (n !== r.k2 - r.k1) stop(6, `range #${i + 1} rendered ${n} frames, expected ${r.k2 - r.k1} — nothing replaced.`);
  // line-up check: the padding between the keyframe and the change was not changed, so the new render must match the old
  // one there (a time offset in the trimmed composition would show here)
  for (const [f, label] of [[r.k1, "first"], [r.k2 - 1, "last"]]) {
    if (f / fps > r.start - 0.05 && f / fps < r.end + 0.05) continue; // inside the change: nothing to compare
    const p = psnr(r.file, (f - r.k1) / fps, final, f / fps + vStart);
    log(`  ${label} frame vs the old render: ${p.toFixed(1)} dB`);
    if (p < 32) stop(6, `range #${i + 1}: its ${label} frame (unchanged) does not match the old render (${p.toFixed(1)} dB) — the trimmed composition is off; nothing replaced (${r.file}).`);
  }
}

// ---- sound: the old track, or a fresh full mix through the channel loudness pass ----
const target = CFG.audio.final_lufs;
let audioSrc = final, audioArgs = ["-c:a", "copy"];
if (D.audio) {
  const name = "_patch_audio.html";
  const araw = path.join(tmp, "audio_raw.mp4");
  comp(name, trimmed(0, cur.duration, true));
  log("sound changed: audio-only pass of the full timeline (1 fps picture)");
  run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "--composition", name, "-o", `"${araw}"`, "--fps", "1", "--quality", "draft", "--workers", "1"]);
  const meas = measureLoudness(araw, target);
  const am = path.join(tmp, "audio.m4a");
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", araw, "-vn", "-t", (total / fps).toFixed(6), ...loudnormArgs(meas, target), am]);
  log(`loudness ${meas.input_i} LUFS → ${target} LUFS`);
  audioSrc = am;
  audioArgs = ["-c:a", "copy"];
}

// ---- splice: stream copy, joins on the final's keyframes ----
const q = (p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
const next = path.join(out, `${EP}_${kind}.patching.mp4`);
const timescale = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=time_base", "-of", "csv=p=0", final]).trim().split("/")[1]) || 15360;
const starts = new Map();
const startOf = (f) => {
  if (!starts.has(f)) starts.set(f, Number(probe(["-select_streams", "v:0", "-show_entries", "stream=start_time", "-of", "csv=p=0", f]).trim()) || 0);
  return starts.get(f);
};
function splice(video) {
  const lines = ["ffconcat version 1.0"];
  let at = 0;
  const piece = (a, b) => {
    // the old picture from keyframe a to keyframe b: inpoint just after a's time so the seek lands ON keyframe a,
    // outpoint just before b's time so frame b is the first one dropped
    lines.push(q(video));
    if (a > 0) lines.push(`inpoint ${(a / fps + vStart + 0.0005).toFixed(6)}`);
    if (b < total) lines.push(`outpoint ${(b / fps + vStart - 0.0005).toFixed(6)}`);
  };
  for (const r of ranges) {
    if (r.k1 > at) piece(at, r.k1);
    lines.push(q(r.file), `duration ${((r.k2 - r.k1) / fps).toFixed(6)}`);
    at = r.k2;
  }
  if (at < total) piece(at, total);
  const list = path.join(tmp, "concat.txt");
  fs.writeFileSync(list, lines.join("\n") + "\n");
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", audioSrc,
    // picture timestamps rebuilt from the frame number: the concat otherwise moves the picture by the old file's AAC
    // priming (~21 ms) and leaves uneven steps at the joins
    "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-bsf:v", `setts=ts=N/(${fps}*TB)`, "-video_track_timescale", String(timescale),
    ...audioArgs, "-movflags", "+faststart", next]);

  // checks: frame count, and the decoded frames on both sides of every join
  const nf = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", next]).trim());
  if (nf !== total) return [`the spliced video has ${nf} frames, the final ${total}`];
  const md5 = (file, f, n = 2, base = 0) =>
    (spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", Math.max(0, (f - base) / fps + startOf(file) - 0.005).toFixed(6), "-i", file, "-map", "0:v:0", "-frames:v", String(n), "-f", "framemd5", "-"], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout || "")
      .split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop().trim());
  const same = (a, b) => a.length > 0 && a.length === b.length && a.every((x, i) => x === b[i]);
  const bad = [];
  for (const [i, r] of ranges.entries()) {
    if (r.k1 > 0 && !same(md5(next, r.k1 - 2), md5(final, r.k1 - 2))) bad.push(`#${i + 1} before ${mmss(r.k1 / fps)}`);
    if (!same(md5(next, r.k1), md5(r.file, r.k1, 2, r.k1))) bad.push(`#${i + 1} start ${mmss(r.k1 / fps)}`);
    if (!same(md5(next, r.k2 - 2), md5(r.file, r.k2 - 2, 2, r.k1))) bad.push(`#${i + 1} end ${mmss(r.k2 / fps)}`);
    if (r.k2 < total && !same(md5(next, r.k2), md5(final, r.k2))) bad.push(`#${i + 1} after ${mmss(r.k2 / fps)}`);
  }
  return bad.length ? [`decoded frames differ at the joins: ${bad.join(", ")}`] : [];
}
let problems = splice(final);
if (problems.length) {
  // the old file's sound packets can end a piece early (concat outpoint fires on any stream): retry from a picture-only copy
  log(`! ${problems[0]} — retrying from a picture-only copy of the final`);
  const vonly = path.join(tmp, "final_video.mp4");
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", final, "-map", "0:v:0", "-c", "copy", vonly]);
  problems = splice(vonly);
}
if (problems.length) stop(6, `${problems[0]} — ${path.basename(final)} left as it was (${next} and ${tmp} kept to inspect).`);
const ad = Number(probe(["-select_streams", "a:0", "-show_entries", "stream=duration", "-of", "csv=p=0", next]).trim());
if (Math.abs(ad - total / fps) > 0.25) log(`! sound is ${ad.toFixed(2)} s for ${(total / fps).toFixed(2)} s of picture — check the end`);

// ---- replace ----
const prev = path.join(out, `${EP}_${kind}.prepatch.mp4`);
fs.rmSync(prev, { force: true });
try {
  fs.renameSync(final, prev);
} catch (e) {
  stop(6, `cannot move ${path.basename(final)} (${e.code}: open in a player or the dashboard?) — the patched video is ${next}`);
}
fs.renameSync(next, final);
if (!args["keep-old"]) fs.rmSync(prev, { force: true });
fs.rmSync(tmp, { recursive: true, force: true });
writeState(stateDir, kind, cur, final, {
  render: old.render,
  patches: [...(old.patches || []), { at: new Date().toISOString(), ranges: ranges.map((r) => [r.k1, r.k2]), audio: D.audio, from: old.created }],
});
log(`patched ${ranges.length} range(s), ${secs.toFixed(1)} s re-rendered${D.audio ? " + sound re-mixed" : ""} in ${((Date.now() - t0) / 60000).toFixed(1)} min → ${final}`);
reseedChunks();
if (args["keep-old"]) log(`old render kept: ${prev}`);
if (kind === "final" && fs.existsSync(path.join(out, "shorts"))) log(`! Shorts are cut from the final: re-cut the parts that contain the patched ranges if needed`);
