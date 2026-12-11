// Stage 6 — render with HyperFrames, normalize loudness for YouTube, write upload notes.
//   node pipeline/render.mjs <E###> [--draft] [--workers N] [--gpu] [--tag NAME] [--resume]
//   --workers: 4 by default and never more (owner 2026-10-24: 6 workers on the 6 GB RTX 3050 froze the PC)
//   --resume: with HF_SEGMENTED_CAPTURE=true, reuse the segments a stopped render already finished
//   --clean: render video_clean/ (the text-free twin build.mjs writes for Shorts) → <EP>_clean.mp4, upload notes untouched
//   --gpu: GPU video encoding (NVENC) instead of CPU libx264 · --tag NAME: write <EP>_<NAME>.mp4 (test renders; upload notes untouched)
//   --patch: re-render only what changed since the last full render and splice it in (= render-patch.mjs, its flags pass through)
// → episodes/<ep>/renders/<EP>_final.mp4 + <EP>_youtube.md
// A full final/clean render also saves a fingerprint of the built project in renders/.render_state.json (lib/render-state.mjs),
// the baseline render-patch.mjs compares against.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { episodeDir, loadConfig, readJson, parseArgs, ensureDir, log, seriesTitle, HF_RENDER, isH3Episode, noVerticalForH3 } from "./lib/common.mjs";
import { fingerprint, writeState } from "./lib/render-state.mjs";
import { measureLoudness, loudnormArgs } from "./lib/loudness.mjs";
import { acquireGpu } from "./lib/gpu-guard.mjs";
import { seriesOf } from "./lib/sequel.mjs"; // H2-E033 engine pass R: sequels (Previously chapter, link to the previous part)

const args = parseArgs();
if (args.patch) {
  // small fix to a rendered video: only the changed time ranges (render-patch.mjs)
  const r = spawnSync("node", [fileURLToPath(new URL("./render-patch.mjs", import.meta.url)), ...process.argv.slice(2).filter((a) => a !== "--patch")], { stdio: "inherit" });
  process.exit(r.status ?? 1);
}
const MAX_WORKERS = 4; // owner 2026-10-24: render with 4 workers at most (H1 and H2)
const dir = episodeDir(args._[0]);
if (args.clean) noVerticalForH3(dir, "render --clean (the text-free twin for Shorts)");
const CFG = loadConfig();
const ep = readJson(path.join(dir, "episode.json"));
const tl = readJson(path.join(dir, "timeline.json"));
const EP = ep.episode_id;
const out = ensureDir(path.join(dir, "renders"));
const kind = args.clean ? "clean" : args.tag ? String(args.tag) : args.draft ? "draft" : "final";
const SRC = path.join(dir, args.clean ? "video_clean" : "video");
if (args.clean && !fs.existsSync(SRC)) {
  console.error("STOP: video_clean/ does not exist — run `node pipeline/run.mjs build <EP>` first.");
  process.exit(2);
}
const raw = path.join(out, `${EP}_raw_${kind}.mp4`);
const final = path.join(out, `${EP}_${kind}.mp4`);

// a 28-min video's audio mux outlasts hyperframes' default 300 s FFmpeg timeout (H2-E004, 2026-10-20): allow an hour
// segmented capture is always on (owner 2026-11-01): a single-pass capture of a long video stalls at its last frame
// ("capture_disk stalled", H2-E016, H2-E020) and loses the whole run; segments finish and resume (--resume)
const ENV = { ...process.env, FFMPEG_PROCESS_TIMEOUT_MS: process.env.FFMPEG_PROCESS_TIMEOUT_MS || "3600000", HF_SEGMENTED_CAPTURE: "true" };
const run = (cmd, a, opts = {}) => {
  log(`$ ${cmd} ${a.join(" ")}`);
  const r = spawnSync(cmd, a, { stdio: "inherit", shell: process.platform === "win32" && cmd === "npx", env: ENV, ...opts });
  if (r.status !== 0) {
    console.error(`${cmd} failed (${r.status})`);
    process.exit(r.status || 1);
  }
};

// image QA gate (owner 2026-10-17): H1 checks picture anatomy; H2 checks pre-render QA gate (2026-11-30 P0, opt-in via cast.json gate: 1 or --gate)
if (!args["notes-only"] && !args["skip-qa"] && !args.tag && !args.draft) {
  const castPath = path.join(dir, "h2", "cast.json");
  if (fs.existsSync(castPath)) {
    const cast = readJson(castPath, {});
    if (cast.gate || args.gate) {
      const { evaluateH2Gate, formatH2GateSummary } = await import("./h2/h2-gate.mjs");
      const g = evaluateH2Gate(dir);
      if (!g.ok) {
        for (const l of formatH2GateSummary(EP, g)) console.error(l);
        console.error(`STOP: H2 pre-render gate failed — fix the issues above or record inspected waivers via \`node pipeline/run.mjs h2-gate ${EP} --waive ... --reason "..."\` (or --skip-qa for a test render)`);
        process.exit(3);
      }
      log(`h2-gate: OK (${g.presentReports.length} reports${g.waived.length ? `, ${g.waived.length} waived` : ""})`);
    } else {
      log(`h2-gate: skipped (legacy episode without cast.gate — pass --gate to enforce)`);
    }
  } else if (fs.existsSync(path.join(dir, "images"))) {
    const { qaPending } = await import("./qa-gate.mjs");
    const { pending } = qaPending(dir);
    if (pending.length) {
      console.error(`STOP: ${pending.length} picture(s) not QA-checked since they were drawn (anatomy: 2 arms + 2 legs, limb length, cast): ${pending.join(", ")}
Check them, then: node pipeline/qa-gate.mjs ${EP} --pass <ids>  (or --skip-qa for a test render)`);
      process.exit(3);
    }
  }
}
// --notes-only: rewrite the upload notes without rendering again
// block render cache (owner 2026-10-31): once renders/.chunks/<kind>/ exists, a render re-renders only the blocks whose
// content changed (render-chunks.mjs) — `--full` forces the old single-pass render (which re-seeds the cache afterwards)
const chunkMan = path.join(out, ".chunks", kind, "manifest.json");
if (!args["notes-only"] && !args.full && !args.resume && (kind === "final" || kind === "clean") && fs.existsSync(chunkMan)) {
  const r = spawnSync("node", [fileURLToPath(new URL("./render-chunks.mjs", import.meta.url)), dir, "render", "--skip-qa", ...(args.clean ? ["--clean"] : []), ...(args.workers ? ["--workers", String(args.workers)] : []), ...(args["ignore-global"] ? ["--ignore-global"] : []), ...(args["ffmpeg-audio"] ? ["--ffmpeg-audio"] : []), ...(args["no-qc"] ? ["--no-qc"] : [])], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status || 1);
} else if (!args["notes-only"]) {
  // one GPU job at a time, machine-wide: wait for a running render / Chatterbox voice (any session or IDE) to finish
  await acquireGpu(`render ${EP} ${kind}`);
  // patch baseline: fingerprint the build as it is when the render starts (only full final/clean renders)
  const quality = args.draft ? "draft" : CFG.video.render_quality;
  const gpu = !!(args.gpu || CFG.video.gpu_encode);
  const state = kind === "final" || kind === "clean" ? fingerprint(SRC, dir) : null;
  const t0 = Date.now();
  run("npx", ["--yes", HF_RENDER, "render", `"${SRC}"`, "-o", `"${raw}"`, "--quality", quality, "--workers", String(Math.min(Number(args.workers) || MAX_WORKERS, MAX_WORKERS)), ...(gpu ? ["--gpu"] : []), ...(args.resume ? ["--resume"] : [])]);
  const renderMin = (Date.now() - t0) / 60000;

  // Loudness: measure, then one linear-normalized pass to the channel target (video stream copied).
  const target = CFG.audio.final_lufs;
  const meas = measureLoudness(raw, target);
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", raw, "-c:v", "copy", ...loudnormArgs(meas, target), "-movflags", "+faststart", final]);
  if (!args["keep-raw"]) fs.unlinkSync(raw); // the loudness-normalized file is the deliverable
  if (state) writeState(out, kind, state, final, { render: { quality, gpu } });
  log(`render ${renderMin.toFixed(1)} min → ${final}`);
  log(`loudness ${meas.input_i} LUFS → ${target} LUFS`);
  // seed the block cache from this render (a stream-copy cut, no re-render) so later fixes re-render only their blocks
  if (state) { const r = spawnSync("node", [fileURLToPath(new URL("./render-chunks.mjs", import.meta.url)), dir, "seed", ...(args.clean ? ["--clean"] : [])], { stdio: "inherit" }); if (r.status !== 0) log("! block cache not seeded (render-chunks.mjs seed) — the next render will be a full one"); }
  // post-render MP4 QC (2026-11-30 P1-3, read-only, report-only: never blocks render or re-encodes final)
  if (kind === "final" && !args["no-qc"]) {
    const rQc = spawnSync("node", [fileURLToPath(new URL("./qc-mp4.mjs", import.meta.url)), dir, "--json"], { stdio: "inherit" });
    if (rQc.status !== 0) log(`! qc-mp4 reported status ${rQc.status} (non-blocking)`);
  }
}

if (args.tag || args.clean) process.exit(0); // test render: leave the upload notes alone

// Upload notes with YouTube chapters (first chapter must be 0:00).
const NAMES = { 1: "Cold open", 2: "Day 1", 3: "Week 1", 4: "Month 1", 5: "Year 1", 6: "Scorecard", 7: "Life goes on" };
const plan = readJson(path.join(dir, "shots.json"));
const segStart = {};
for (const s of plan.shots) if (segStart[s.segment] === undefined) segStart[s.segment] = s.start;
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const f = ep.front;
const chapters = partChapters() || Object.entries(segStart).map(([n, t]) => `${fmt(Number(n) === 1 ? 0 : t)} ${NAMES[n]}`).join("\n");
// SEO metadata written per episode by Claude (episodes/<ep>/youtube.json); the pipeline assembles + checks it
const ytPath = path.join(dir, "youtube.json");
const Y = fs.existsSync(ytPath) ? readJson(ytPath) : null;
// main title = the channel formula for this method × video (owner 2026-10-19); youtube.json titles follow as alternatives
const MAIN_TITLE = seriesTitle(ep, CFG);
const TITLES = [...new Set([MAIN_TITLE, ...(Y?.titles || [f.title, f.title_ab])].filter(Boolean))].slice(0, 3);
const warn = [];
let description = "";
if (Y) {
  // short description (owner 2026-10-19, tested on upload): opening → chapters → question → subscribe/next →
  // disclaimer → hashtags. youtube.json summary / learn / sources stay as notes but are not printed.
  description = [
    Y.opening,
    "",
    "⏱️ Chapters",
    chapters,
    "",
    Y.question || "",
    "",
    "🔔 Subscribe for a new job in a new apocalypse every week — how useful is YOUR job when the world breaks?",
    Y.next ? `▶️ ${Y.next}` : "",
    prevLink(),
    "",
    Y.disclaimer || "",
    "",
    // youtube.json hashtags first (YouTube shows the first 3 above the title), then the world's channel hashtags
    [...new Set([...(Y.hashtags || []).slice(0, 3), ...(CFG.youtube?.world_tags?.[String(ep.front?.world?.id || "").toUpperCase()]?.video_desc || [])])].join(" "),
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  // YouTube limits: description 5000 chars (no < >), tags 500 chars total, first ~150 chars show above the fold
  if (description.length > 5000) warn.push(`description is ${description.length} chars (max 5000)`);
  if (/[<>]/.test(description)) warn.push("description contains < or > (YouTube rejects them)");
  if (Y.opening.length > 150) warn.push(`opening line is ${Y.opening.length} chars — only ~150 show before "more"`);
  const tagChars = (Y.tags || []).join(",").length;
  if (tagChars > 500) warn.push(`tags are ${tagChars} chars (max 500)`);
  for (const t of TITLES) if (t.length > 100) warn.push(`title over 100 chars: ${t}`);
} else warn.push(`no youtube.json — write episodes/<ep>/youtube.json (titles, opening, question, next, disclaimer, hashtags, tags) for the description`);
const notes = `# ${EP} upload notes

**Length:** ${fmt(tl.duration)} · voice ${tl.voice}
**Scores:** ${!f.scores ? "none (Ep. 1 ends on the open case file)" : f.scores.trapped != null ? `TRAPPED ${f.scores.trapped} · BREAKOUT ${f.scores.breakout} · TOGETHER ${f.scores.together}` : `ALONE ${f.scores.alone} · IN A GROUP ${f.scores.in_a_group} · LONG RUN ${f.scores.long_run}`}${f.scores ? ` → ${f.scores.label} ${f.scores.index}/${f.scores.profile != null || f.scores.expected != null || f.scores.index > 10 ? 100 : 10}` : ""}${f.scores?.expected ? ` (expected ${f.scores.expected.label} ${f.scores.expected.index}/100)` : ""}
**Thumbnails:** renders/thumbnails/${EP}_thumb_A/B/C….jpg (use YouTube "Test & compare" with up to three of them)

## Title (pick one; ≤ 100 chars, keyword first)
${TITLES.map((t, i) => `${i + 1}. ${t}  (${t.length})${i === 0 && MAIN_TITLE ? "  ← channel formula" : ""}`).join("\n")}

## Description (copy everything inside the block)
\`\`\`
${description || chapters}
\`\`\`

## Tags (paste into the Tags field, ${(Y?.tags || []).join(",").length}/500 chars)
\`\`\`
${(Y?.tags || []).join(", ")}
\`\`\`

## Upload checklist
- Audience: not made for kids · Category: Film & Animation (or Entertainment) · Language: English
- Altered/synthetic content: No (stylised animation, nothing realistic)
- Add to the channel playlist of this world; set an end screen to the next episode / subscribe
${warn.length ? `\n## ⚠️ Checks\n${warn.map((w) => `- ${w}`).join("\n")}\n` : ""}${ep.parts?.length && !isH3Episode(dir) ? `\n## Shorts\nOne short per part: \`node pipeline/run.mjs shorts ${EP}\` → renders/shorts/ + ${EP}_shorts.md (titles, descriptions, hashtags)\n` : ""}`;
fs.writeFileSync(path.join(out, `${EP}_youtube.md`), notes);
if (warn.length) for (const w of warn) log(`  ! ${w}`);

// H2-E033 engine pass R (docs/series-sequel.md §5): a sequel's description links the part before it — youtube.json `previous`
// (text with the link) wins, else the previous episode's publish.json video url / uploaded id, titled with its script title
function prevLink() {
  const ser = seriesOf(ep);
  if (!ser) return "";
  if (Y?.previous) return `⏮️ ${Y.previous}`;
  let pdir = null; try { pdir = episodeDir(ser.prev); } catch { /* not here */ }
  const pub = pdir ? readJson(path.join(pdir, "publish.json"), {}) : {}, pep = pdir ? readJson(path.join(pdir, "episode.json"), {}) : {};
  const url = pub.video?.url || (pub.video?.yt?.id ? `https://youtu.be/${pub.video.yt.id}` : "");
  if (!url) { warn.push(`sequel: no link to the previous part — set youtube.json "previous" ("Part ${(ser.part || 2) - 1}: <title> <url>") or publish ${ser.prev} first`); return ""; }
  return `⏮️ Part ${(ser.part || 2) - 1}: ${pep.front?.title || ser.name || ""} ${url}`.replace(/\s+/g, " ");
}

// Script v2: the parts are the chapters (their titles read better than "Day 1 / Week 1"). Drive README 2026-10-19:
// one chapter per part named "Day N · <Part title>" with the part's first day (parts[].days), the first at 0:00.
function partChapters() {
  if (!ep.parts?.length) return "";
  const fm = ep.front?.parts || [];
  // H2-E033 engine pass R: a sequel's recap ("> PREVIOUSLY" scene, [RECAP] lines) is its own chapter "Previously" at 0:00; Part 1's
  // chapter starts where the new story does
  // opening frame F4 (README 2026-11-19, H2-E030 v06): the "> EXHIBIT" scene is its own chapter "Exhibit" at 0:00 the same way
  // (YouTube wants the first chapter ≥ 10 s: a shorter exhibit stays inside Part 1's chapter)
  const recapScenes = new Set(Object.entries(plan.scenes || {}).filter(([, v]) => /^(PREVIOUSLY|EXHIBIT)\b/i.test(String(v.bar || ""))).map(([k]) => Number(k)));
  const isRecap = (s) => recapScenes.has(Number(s.scene)) || ["RECAP", "EXHIBIT"].some((t) => (s.tags || []).includes(t));
  const exhibitOpen = [...recapScenes].some((k) => /^EXHIBIT\b/i.test(String(plan.scenes?.[String(k)]?.bar || "")));
  const recapEnd = (seriesOf(ep) || exhibitOpen) && plan.shots.some(isRecap) ? Math.min(...plan.shots.filter((s) => !isRecap(s)).map((s) => s.start)) : null;
  return (recapEnd != null && recapEnd >= 10 ? `0:00 ${exhibitOpen ? "Exhibit" : "Previously"}\n` : "") + ep.parts
    .map((p, i) => {
      const own = plan.shots.filter((s) => s.story_part === p.n && !(recapEnd != null && isRecap(s)));
      const t = i === 0 ? (recapEnd != null && recapEnd >= 10 ? recapEnd : 0) : !own.length ? 0 : Math.min(...own.map((s) => s.start));
      const days = p.days ?? fm.find((x) => Number(x.n) === p.n)?.days;
      // a cold open's day is listed first ("30 (cold open), 0, 1, 3, 5", H2-E037 v03): the chapter is the part's own first day
      const d0 = days != null ? String(days).replace(/\d+\s*\(cold open\)\s*,?/i, "").match(/\d+/)?.[0] : null;
      return `${fmt(t)} ${d0 != null ? `Day ${d0} · ` : ""}${p.title}`;
    })
    .join("\n");
}

const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height,codec_name", "-of", "json", final], { encoding: "utf8" });
console.log(probe.stdout);
