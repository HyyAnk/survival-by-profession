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
//        [--audio-only]            keep every picture frame, only re-mix the sound (a voice retake when the build's picture
//                                  also changed for unrelated reasons, e.g. shared engine/template edits; implies a new mix)
//        [--ignore-env]            ignore "narration level (talking mouths)" changes (a voice retake re-levels the whole narration,
//                                  so every talking second differs by a hair — invisible; H2-E022 2026-10-31)
//        [--merge-gap 2]           join ranges closer than this (s) · [--workers N] (≤ 4) · [--keep-old] keep <EP>_final.prepatch.mp4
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
import { episodeDir, loadConfig, readJson, parseArgs, ensureDir, log, HF_RENDER } from "./lib/common.mjs";
import { buildMethod } from "./h2/data.mjs";
import { fingerprint, readState, writeState, diffStates, rangesFromSpans, mmss } from "./lib/render-state.mjs";
import { measureLoudness, loudnormArgs } from "./lib/loudness.mjs";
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
if (D.moved.length && SHIFT === null) {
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
if (mismatch && !args["dry-run"] && SHIFT === null) stop(3, `${path.basename(final)} has ${total} frames but the build makes ${cur.frames} — full render.`);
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
const mainClips = [...fs.readFileSync(path.join(SRC, "index.html"), "utf8").matchAll(/<div\b(?![^>]*data-composition-)[^>]*\bdata-start="([^"]*)"[^>]*\bdata-duration="([^"]*)"/g)]
  .map((m) => [Number(m[1]), Number(m[1]) + Number(m[2])]);
const ranges = [];
for (const r of rangesFromSpans(D.spans, cur, { mergeGap: Number(args["merge-gap"] ?? 2) })) {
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
console.log(`  to render: ${secs.toFixed(1)} s of ${cur.duration.toFixed(0)} s (${((100 * secs) / cur.duration).toFixed(1)} %)\n`);
if (args["dry-run"] && SHIFT === null) process.exit(0);
if (!ranges.length && !D.audio && SHIFT === null) {
  log("nothing to patch");
  process.exit(0);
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
      for (const r of ranges) for (const sid of r.shots || []) {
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

// ---- trimmed compositions ----
const index = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
const tmp = ensureDir(path.join(out, `.patch_${kind}`));
const fix = (v) => (Math.abs(v) < 5e-10 ? 0 : v).toFixed(9).replace(/\.?0+$/, "");
/** A copy of a segment composition that starts `o` s into it (HyperFrames clamps a negative host start to 0, so the
 *  segment is shifted inside): its clips move by −o (cut at 0; gone ones parked after the end, H2Stage still finds them)
 *  and its timeline is driven through tl.tweenFromTo(o, o + len) — every tween and H2Stage shot keeps its own times. */
function shiftedSegment(file, id, o, len) {
  let h = fs.readFileSync(path.join(SRC, file), "utf8");
  h = h.replace(/<div\b[^>]*>/g, (tag) => {
    if (new RegExp(`data-composition-id="${id}"`).test(tag)) return tag.replace(/data-duration="[^"]*"/, `data-duration="${fix(len)}"`);
    if (!/\bclass="(?:[^"]*\s)?clip(?:\s[^"]*)?"/.test(tag) || !/data-start="/.test(tag)) return tag;
    const s = Number(tag.match(/data-start="([^"]*)"/)[1]), d = Number(tag.match(/data-duration="([^"]*)"/)?.[1] ?? 0);
    if (s + d <= o) return tag.replace(/data-start="[^"]*"/, `data-start="${fix(len + 10)}"`);
    if (s >= o) return tag.replace(/data-start="[^"]*"/, `data-start="${fix(s - o)}"`);
    return tag.replace(/data-start="[^"]*"/, 'data-start="0"').replace(/data-duration="[^"]*"/, `data-duration="${fix(s + d - o)}"`);
  });
  const reg = `window.__timelines["${id}"] = tl;`;
  if (!h.includes(reg)) stop(6, `${file}: no \`${reg}\` line — cannot shift this segment`);
  h = h.replace(reg, `const __patch = gsap.timeline({ paused: true });\n        __patch.add(tl.tweenFromTo(${fix(o)}, ${fix(o + len)}, { ease: "none" }), 0);\n        window.__timelines["${id}"] = __patch;`);
  return h;
}
/** index.html cut to [t0, t0 + len): hosts and main-level clips/tweens shifted (a segment that began earlier → a shifted
 *  copy, shiftedSegment), those outside dropped; picture only (no <audio>) — or `audioOnly`: the full timeline, only <audio> */
function trimmed(t0, len, audioOnly = false, tag = "") {
  let h = index.replace(/(<div\b[^>]*data-composition-id="main"[^>]*data-duration=")([^"]*)(")/, (m, a, v, b) => a + (audioOnly ? v : fix(len)) + b);
  const dropped = new Set();
  h = h.replace(/<div\b[^>]*\bdata-start="[^"]*"[^>]*>(?:\s*<\/div>)?/g, (el) => {
    if (/data-composition-id="main"/.test(el)) return el;
    const s = Number(el.match(/data-start="([^"]*)"/)[1]), d = Number(el.match(/data-duration="([^"]*)"/)?.[1] ?? Infinity);
    const id = el.match(/\bid="([^"]*)"/)?.[1];
    if (audioOnly || s + d <= t0 || s >= t0 + len) {
      if (id) dropped.add(id);
      return "";
    }
    const src = el.match(/data-composition-src="([^"]*)"/)?.[1];
    if (src && s < t0) {
      const cid = el.match(/data-composition-id="([^"]*)"/)[1];
      const name = `compositions/_patch_${tag}${cid}.html`;
      const l = Math.min(s + d, t0 + len) - t0;
      comp(name, shiftedSegment(src, cid, t0 - s, l));
      return el.replace(src, name).replace(/data-start="[^"]*"/, 'data-start="0"').replace(/data-duration="[^"]*"/, `data-duration="${fix(l)}"`);
    }
    return el.replace(/data-start="[^"]*"/, `data-start="${fix(s - t0)}"`);
  });
  if (!audioOnly) h = h.replace(/<audio\b[^>]*>(?:\s*<\/audio>)?/g, "");
  // main timeline tweens: `tl.xxx("#id", …, <position>);` — shift, or drop with their element
  h = h.replace(/^(\s*tl\.\w+\(\s*"#([\w-]+)"[^\n]*,\s*)([-\d.]+)(\s*\);\s*)$/gm, (m, a, id, pos, b) => (dropped.has(id) ? "" : a + fix(Number(pos) - t0) + b));
  return h;
}
const flags = ["--quality", old.render?.quality || CFG.video.render_quality, "--workers", String(Math.min(Number(args.workers) || MAX_WORKERS, MAX_WORKERS)), ...((old.render?.gpu ?? true) ? ["--gpu"] : [])];
const comp = (name, html) => {
  const f = path.join(SRC, name);
  fs.writeFileSync(f, html);
  return f;
};
const cleanup = () => {
  for (const d of [SRC, path.join(SRC, "compositions")])
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/^_patch_.*\.html$/.test(f)) fs.rmSync(path.join(d, f), { force: true });
};
process.on("exit", cleanup);

/** PSNR (dB, 99 = identical) of one frame of a at ta s against one frame of b at tb s */
function psnr(a, ta, b, tb) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-ss", Math.max(0, ta - 0.005).toFixed(6), "-i", a, "-ss", Math.max(0, tb - 0.005).toFixed(6), "-i", b,
    "-lavfi", "[0:v]trim=end_frame=1[a];[1:v]trim=end_frame=1[b];[a][b]psnr=stats_file=-", "-an", "-f", "null", "-"], { encoding: "utf8" });
  const m = (r.stdout || "").match(/psnr_avg:(inf|[\d.]+)/);
  return !m ? 0 : m[1] === "inf" ? 99 : Number(m[1]);
}
const t0 = Date.now();
if (SHIFT !== null) { shiftPatch(); process.exit(0); }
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
if (args["keep-old"]) log(`old render kept: ${prev}`);
if (kind === "final" && fs.existsSync(path.join(out, "shorts"))) log(`! Shorts are cut from the final: re-cut the parts that contain the patched ranges if needed`);
