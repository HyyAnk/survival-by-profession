// H3 trailer Short: one 9:16 ~60 s trailer per long video, animated by Muse video. Plan = episodes/<ep>/trailer/trailer.json.
// The whole chain is `node pipeline/run.mjs trailer <EP>`; the stages alone:
//   node pipeline/h3/trailer.mjs init  <EP> [--force]                  trailer/ + text-free cast refs + plan skeleton (Claude fills it)
//   node pipeline/h3/trailer.mjs keys  <EP> [--only id,id] [--force]   Muse image keyframes (9:16) → trailer/keys/<id>.jpg
//   node pipeline/h3/trailer.mjs clips <EP> [--only id,id] [--force]   Muse video from each keyframe → trailer/clips/<id>.mp4
//   node pipeline/h3/trailer.mjs sheet <EP>                            clip strips (1 frame/s) + keyframe sheet → trailer/_review/
//   node pipeline/h3/trailer.mjs qa    <EP> [--pass id,id]             list clips not checked since drawn / mark them checked
//   node pipeline/h3/trailer.mjs build <EP> [--draft]                  picture (ffmpeg cut + grade) + premixed sound + the
//                                                                      HyperFrames text layer → trailer/video/
//   node pipeline/h3/trailer.mjs render <EP>                           → renders/<EP>_trailer.mp4 (GPU, 4 workers, waits for a free GPU)
//   node pipeline/h3/trailer.mjs cover <EP> [--only A,C] [--force]     6 thumbnails: imgstudio poster art per cover (trailer/covers/art_<X>.jpg)
//                                                                      + TRAILER label + hook in code → renders/trailer/
//   node pipeline/h3/trailer.mjs notes <EP>                            YouTube notes → renders/<EP>_trailer.md
// Muse never draws text: every word on screen (cards, cover hook) is set in code.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, episodeDir, readJson, writeJson, parseArgs, pool, log, ensureDir, sleep, loadConfig, seriesTitle, HF_RENDER } from "../lib/common.mjs";
import { generateImageMuse, museLanes } from "../lib/muse.mjs";
import { generateImage } from "../lib/imgstudio.mjs";
import { generateVideoMuse } from "../lib/muse-video.mjs";
import { buildTrailer } from "./trailer-build.mjs";
import { acquireGpu } from "../lib/gpu-guard.mjs";
import { BIG, heroLight } from "../lib/thumb-rules.mjs";

const args = parseArgs(process.argv.slice(2));
const [cmd, epArg] = args._;
const dir = episodeDir(epArg);
const ep = readJson(path.join(dir, "episode.json"));
const EP = ep.episode_id;
const T = path.join(dir, "trailer");
const PLAN = path.join(T, "trailer.json");
const QA = path.join(T, "qa.json");
const OUT = path.join(dir, "renders", `${EP}_trailer.mp4`);
const COVERS = path.join(dir, "renders", "trailer");
const STYLE = "Flat 2D cartoon in the exact style of the reference sheets: bare stick figures with big round white heads, small black dot eyes, thick pure-black outlines, thin stick arms and legs, each person wearing one plain solid-colour garment; zombies are the same stick figures with grey-green heads and blank white eyes, hunched, in plain everyday clothes. Richly painted background with thin coloured linework and cinematic movie lighting. Vertical 9:16 frame. Absolutely no text, letters, numbers, signs, logos or captions anywhere.";

if (cmd === "init") {
  init();
  process.exit(0);
}
if (!fs.existsSync(PLAN)) {
  console.error(`STOP: no ${path.relative(ROOT, PLAN)} — run init, then write the clips + edit (CLAUDE.md → H3).`);
  process.exit(3);
}
const plan = readJson(PLAN);
const only = args.only ? new Set(String(args.only).split(",")) : null;
// a clip with `dropped` (refused 3×, not in the edit) is kept for the record but never drawn again
const todo = plan.clips.filter((c) => !c.dropped && (!only || only.has(c.id)));
const lanes = Number(args.lanes || museLanes());
const clipFile = (id) => (plan.test_clips?.[id] ? path.join(T, plan.test_clips[id]) : path.join(T, "clips", `${id}.mp4`));

function castLine(c) {
  return c.cast.map((k) => plan.cast[k]).filter((x) => x && x.desc !== "zombies").map((x) => x.desc).join("; ");
}

// clips the edit uses that were drawn (or redrawn) after their last check — Muse drifts into detailed faces after ~3 s and
// writes labels/signs on its own (H2-E014, 2026-10-26), so every clip strip is looked at before the build
function pendingQa() {
  const qa = readJson(QA, {});
  const used = [...new Set(plan.edit.shots.map((s) => s.clip))];
  return used.filter((id) => fs.existsSync(clipFile(id)) && qa[id] !== Math.round(fs.statSync(clipFile(id)).mtimeMs));
}

function init() {
  if (fs.existsSync(PLAN) && !args.force) {
    console.error(`STOP: ${path.relative(ROOT, PLAN)} exists (--force rewrites the skeleton).`);
    process.exit(2);
  }
  const R = path.join(T, "refs");
  ensureDir(R);
  // reference crops WITHOUT the sheet labels (Muse copies any text it sees)
  const cast = {};
  const castJson = readJson(path.join(dir, "cast.json"), {});
  const castDir = path.join(dir, "cast");
  for (const f of fs.existsSync(castDir) ? fs.readdirSync(castDir).filter((f) => /\.jpg$/.test(f)) : []) {
    const id = path.basename(f, ".jpg");
    spawnSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(castDir, f), "-vf", "crop=iw:ih*0.89:0:0", "-q:v", "2", path.join(R, f)]);
    const c = castJson[id] || {};
    cast[id] = { ref: `refs/${f}`, desc: `${c.name || id}: a stick figure — ${c.script_look || c.look || "see the reference sheet"}` };
  }
  // the world's clean threat sheet (channel/h3/refs/<W##>_zombies.jpg, shared by every episode of the world); the
  // episode's threats page only when the world has none (some cast-book pages overlap their rows — check the crop)
  const worldRef = path.join(ROOT, "channel", "h3", "refs", `${String(ep.front.world?.id || "").toUpperCase()}_zombies.jpg`);
  const threats = path.join(dir, "h2", "sheets", "png");
  const t = fs.existsSync(threats) && fs.readdirSync(threats).find((f) => /threat/.test(f));
  if (fs.existsSync(worldRef)) {
    fs.copyFileSync(worldRef, path.join(R, "zombies.jpg"));
    cast.zombies = { ref: "refs/zombies.jpg", desc: "zombies" };
  } else if (t) {
    // the bottom row of the threats page (poses), without the caption line
    spawnSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(threats, t), "-vf", "crop=iw*0.94:ih*0.38:iw*0.02:ih*0.514", "-q:v", "2", path.join(R, "zombies.jpg")]);
    cast.zombies = { ref: "refs/zombies.jpg", desc: "zombies" };
  }
  writeJson(PLAN, {
    _note: "H3 trailer plan: clips (Muse keyframe prompt + motion, plate, cast) and edit (shots, code-set text, voice ids, music, sfx, flashes). See episodes/H2-E014_surgeon_zombie/trailer/trailer.json for a full example.",
    size: [1080, 1920], fps: 30, style: STYLE, cast,
    clips: [],
    edit: { duration: 60, music_dir: "channel/audio", shots: [], text: [], flashes: [], voice: [], music: [], sfx: [] },
    youtube: { hook: "", title: "", opening: "", series: "", covers: [] },
  });
  log(`init → ${path.relative(ROOT, T)}: ${Object.keys(cast).length} reference crop(s), plan skeleton written. Fill clips + edit + youtube.`);
}

if (cmd === "keys") {
  ensureDir(path.join(T, "keys"));
  const jobs = todo.filter((c) => !c.key_source && (args.force || !fs.existsSync(path.join(T, "keys", `${c.id}.jpg`))));
  log(`keys: ${jobs.length} keyframe(s), ${lanes} Muse lane(s)`);
  const failed = [];
  await pool(jobs, lanes, async (c) => {
    const refs = [], refRoles = [];
    for (const k of c.cast) { refs.push(path.join(T, plan.cast[k].ref)); refRoles.push("character"); }
    if (c.plate) { refs.push(path.join(dir, "h2", "plates", `${c.plate}.jpg`)); refRoles.push("plate"); }
    const who = castLine(c);
    const prompt = [
      plan.style,
      `Scene: ${c.key}`,
      who ? `Characters (draw exactly as on their reference sheets): ${who}.` : "",
      c.plate ? "Use the location reference only for the place, its look and colours; reframe it as a vertical cinematic shot." : "",
      "Characters keep the exact stick-figure design of the reference sheets. Vertical 9:16, cinematic composition, strong depth. No text anywhere.",
    ].filter(Boolean).join("\n");
    const r = await generateImageMuse({ prompt, refs, refRoles, aspect: "9:16", outPath: path.join(T, "keys", `${c.id}.jpg`) });
    if (r.ok) log(`✓ key ${c.id}`);
    else { failed.push(c.id); log(`✗ key ${c.id}: ${r.reasons.join(" | ")}`); }
  });
  // a refused keyframe: soften the wording, or crop an H2 plate/still to 9:16 as keys/<id>.jpg and set `key_source`
  if (failed.length) { log(`failed: ${failed.join(",")}`); process.exit(4); }
} else if (cmd === "clips") {
  ensureDir(path.join(T, "clips"));
  const jobs = todo.filter((c) => !plan.test_clips?.[c.id] && fs.existsSync(path.join(T, "keys", `${c.id}.jpg`)) && (args.force || !fs.existsSync(path.join(T, "clips", `${c.id}.mp4`))));
  log(`clips: ${jobs.length} clip(s), ${lanes} Muse lane(s)`);
  const failed = [];
  await pool(jobs, lanes, async (c) => {
    const prompt = [
      "Animate this exact image as a cinematic movie-trailer shot. Keep its flat 2D cartoon style exactly: bold black outlines, round white stick-figure heads (zombies grey-green), painted background, same characters and colours.",
      c.motion,
      // H3 test 2026-10-26: after ~3 s Muse drifts into detailed faces (wrinkles, noses, anime hair, hoodies) — lock the design
      "STYLE LOCK for the whole clip: every person stays a simple stick figure exactly as in the first frame — a plain round head with only two small black dot eyes (and a tiny mouth at most), thin black stick limbs, one flat solid-colour garment. Never add noses, wrinkles, eyelids, skin texture, realistic or anime features, hair detail, hoods or extra clothing. The camera never moves in closer than the first frame on a face.",
      "Smooth, deliberate motion, no morphing, no extra limbs, no new characters. No text, captions, name labels, signs with words, lettering on buildings, letters or logos anywhere, at any moment of the clip.",
    ].join("\n");
    const r = await generateVideoMuse({ prompt, refs: [{ path: path.join(T, "keys", `${c.id}.jpg`), role: "first_frame" }], duration: c.duration || 6, outPath: path.join(T, "clips", `${c.id}.mp4`) });
    if (r.ok) log(`✓ clip ${c.id} (${r.elapsed_s}s)`);
    else { failed.push(c.id); log(`✗ clip ${c.id}: ${r.reasons.join(" | ")}`); }
  });
  if (failed.length) { log(`failed: ${failed.join(",")}`); process.exit(4); }
} else if (cmd === "sheet") {
  const R = path.join(T, "_review");
  ensureDir(R);
  for (const c of plan.clips) {
    const clip = clipFile(c.id);
    if (fs.existsSync(clip))
      spawnSync("ffmpeg", ["-v", "error", "-y", "-i", clip, "-vf", "fps=1,scale=240:-2,tile=6x1", "-frames:v", "1", path.join(R, `${c.id}.jpg`)]);
  }
  const keys = plan.clips.map((c) => path.join(T, "keys", `${c.id}.jpg`)).filter((p) => fs.existsSync(p));
  if (keys.length > 1) {
    const inputs = keys.flatMap((k) => ["-i", k]);
    const n = keys.length, cols = Math.min(7, n);
    const f = keys.map((_, i) => `[${i}]scale=270:480[s${i}]`).join(";") + ";" + keys.map((_, i) => `[s${i}]`).join("") + `xstack=inputs=${n}:layout=${keys.map((_, i) => `${(i % cols) * 270}_${Math.floor(i / cols) * 480}`).join("|")}:fill=black`;
    spawnSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", f, path.join(R, "keys.jpg")]);
  }
  log(`sheets → ${R}`);
} else if (cmd === "qa") {
  const qa = readJson(QA, {});
  if (args.pass) {
    for (const id of String(args.pass).split(",")) {
      if (!fs.existsSync(clipFile(id))) { console.error(`no clip ${id}`); process.exit(1); }
      qa[id] = Math.round(fs.statSync(clipFile(id)).mtimeMs);
    }
    writeJson(QA, qa);
  }
  const p = pendingQa();
  log(p.length ? `qa: ${p.length} clip(s) not checked since drawn: ${p.join(",")} — look at trailer/_review/<id>.jpg` : "qa: every clip the edit uses is checked");
  if (p.length && !args.pass) process.exit(5);
} else if (cmd === "build") {
  const p = args.draft ? [] : pendingQa();
  if (p.length) {
    console.error(`STOP: ${p.length} clip(s) not checked since drawn: ${p.join(",")}. Look at trailer/_review/<id>.jpg (style drift, Muse-written text), set each shot's from/dur, then trailer.mjs qa ${EP} --pass <ids>.`);
    process.exit(5);
  }
  await buildTrailer(dir, plan, { draft: !!args.draft });
} else if (cmd === "render") {
  await render();
} else if (cmd === "cover") {
  await cover();
} else if (cmd === "notes") {
  notes();
} else {
  console.error("usage: trailer.mjs init|keys|clips|sheet|qa|build|render|cover|notes <EP> [--only ids] [--force]");
  process.exit(1);
}

async function render() {
  const V = path.join(T, "video");
  if (!fs.existsSync(path.join(V, "index.html"))) { console.error("STOP: no trailer/video — run build first."); process.exit(2); }
  // one GPU job at a time, machine-wide (lib/gpu-guard.mjs): wait for a running render / Chatterbox voice, then hold it
  await acquireGpu(`trailer ${EP}`);
  ensureDir(path.dirname(OUT));
  const workers = Math.min(4, Number(args.workers) || 4);
  const r = spawnSync("npx", ["--yes", HF_RENDER, "render", ".", "-o", `"${OUT}"`, "--quality", "high", "--workers", String(workers), "--gpu"], { stdio: "inherit", cwd: V, shell: true });
  if (r.status !== 0) process.exit(r.status || 1);
  // the render's own audio pass lands ~1.3 LU under the −14 LUFS premix (H2-E021, 2026-11-01): put the premix back on the picture
  const mix = path.join(V, "assets", "mix.wav"), tmp = OUT.replace(/\.mp4$/, "_mux.mp4");
  if (fs.existsSync(mix)) {
    const x = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", OUT, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp], { encoding: "utf8" });
    if (x.status === 0) fs.renameSync(tmp, OUT); else log(`! premix remux failed: ${x.stderr.trim().slice(0, 200)}`);
  }
  const m = spawnSync("ffmpeg", ["-i", OUT, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const I = [...m.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1];
  log(`render → ${OUT} · ${(fs.statSync(OUT).size / 1e6).toFixed(0)} MB · ${I} LUFS`);
}

function titleCase(s) {
  const SMALL = new Set("a an and as at but by for from in into nor of on or the to up with".split(" "));
  return String(s).trim().replace(/[.!]+$/, "").toLowerCase().split(/\s+/).map((w, i, a) => (i && i < a.length - 1 && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
}
function job() { return ep.front.profession?.name || "Survivor"; }
function world() { return ep.front.world?.name || ""; }

// Cover art (owner 2026-10-26: "frames cut from the video don't look good — draw them with Muse"): every cover is its own
// Muse poster picture, made like the long-video thumbnails (hero big and terrified, the threat in action within arm's
// reach, a horde behind, hero lit the way his job fits — lib/thumb-rules.mjs), vertical, with calm bands left for the
// lettering. The art never carries text: label, series line and hook are set in code (short_cover.py).
// A cover may still use `bg` (a keyframe or { clip, at }) instead of `art`.
function coverArtPrompt(c) {
  const who = (c.cast || []).map((k) => plan.cast[k]).filter((x) => x && x.desc !== "zombies").map((x) => x.desc).join("; ");
  return [
    plan.style,
    "Vertical 9:16 movie-poster thumbnail art for a YouTube Short: dramatic, high contrast, saturated, instantly readable at phone size.",
    `Scene: ${c.art}`,
    who ? `Characters (draw exactly as on their reference sheets): ${who}.` : "",
    BIG,
    heroLight(job()),
    "Layout, because lettering is added later: the hero's face sits in the middle band of the frame, between 25% and 62% of the height; the top 14% and the bottom 28% are darker, simpler areas (sky, smoke, floor, shadow) with no faces and no hands. One continuous scene from edge to edge — never a panel, inset frame, border, split or second picture.",
    // owner 2026-10-26 (E014 covers): the dead must look frantic and greedy for him — a waiting crowd kills the danger
    "The zombies are frantic and greedy for him: sprinting, leaping mid-air, lunging with their whole bodies, mouths wide open, clawing hands inches from his face and grabbing his clothes, climbing over each other to reach him first; not one of them stands still, waits or looks away.",
    "The protagonist looks terrified: eyes wide, mouth open. No text, letters, numbers, signs or logos anywhere.",
  ].filter(Boolean).join("\n");
}

async function cover() {
  const Y = plan.youtube || {};
  const covers = Y.covers || [];
  // owner 2026-10-26: always SIX trailer thumbnails A–F to choose from (six moments, six hooks — threat on YOU, 2–5 words)
  if (covers.length !== 6) {
    console.error(`STOP: trailer.json → youtube.covers has ${covers.length} entr${covers.length === 1 ? "y" : "ies"}; write 6 ({ art: "<poster scene>", cast: [ids], plate?, text }).`);
    process.exit(2);
  }
  ensureDir(COVERS);
  ensureDir(path.join(T, "build"));
  ensureDir(path.join(T, "covers"));
  const want = args.only ? new Set(String(args.only).split(",")) : null;
  const artFile = (X) => path.join(T, "covers", `art_${X}.jpg`);
  const draw = covers.map((c, i) => ({ c, X: String.fromCharCode(65 + i) }))
    .filter(({ c, X }) => c.art && (!want || want.has(X)) && (args.force || !fs.existsSync(artFile(X))));
  if (draw.length) log(`cover art: ${draw.length} imgstudio picture(s)`);
  const failed = [];
  await pool(draw, lanes, async ({ c, X }) => {
    const refs = [], refRoles = [];
    for (const k of c.cast || []) if (plan.cast[k]) { refs.push(path.join(T, plan.cast[k].ref)); refRoles.push("character"); }
    if (c.plate) { refs.push(path.join(dir, "h2", "plates", `${c.plate}.jpg`)); refRoles.push("plate"); }
    // straight to imgstudio (owner OK 2026-10-26): Muse refused every threat-in-action cover (H2-E014, H2-E012) and each
    // refusal/timeout cost ~4 min × 3 tries before the fallback; imgstudio draws one in ~10 s for ~150đ
    const r = await generateImage({ backend: "imgstudio", prompt: coverArtPrompt(c), refs, refRoles, aspect: "9:16", outPath: artFile(X), idemBase: `sbp-${EP}-trailer-cover-${X}-${Date.now().toString(36)}` });
    if (r.ok) log(`✓ cover art ${X} (${r.provider}${r.cost_vnd ? `, ${r.cost_vnd}đ` : ""})`);
    else { failed.push(X); log(`✗ cover art ${X}: ${r.reasons.join(" | ")}`); }
  });
  if (failed.length) { console.error(`STOP: cover art failed on Muse and imgstudio for ${failed.join(",")} — soften those scenes and run again.`); process.exit(4); }
  const jobs = covers.map((c, i) => {
    const X = String.fromCharCode(65 + i);
    let bg = c.art ? artFile(X) : c.bg && typeof c.bg === "string" ? path.join(T, c.bg) : null;
    if (!c.art && c.bg && typeof c.bg === "object") {
      bg = path.join(T, "build", `cover_${X}.jpg`);
      spawnSync("ffmpeg", ["-v", "error", "-y", "-ss", String(c.bg.at || 0), "-i", clipFile(c.bg.clip), "-frames:v", "1", "-q:v", "2", bg]);
    }
    if (!bg || !fs.existsSync(bg)) { console.error(`cover ${X}: no picture (${c.art ? "art not drawn" : JSON.stringify(c.bg)})`); process.exit(1); }
    return { bg, out: path.join(COVERS, `${EP}_trailer_cover_${X}.jpg`), x: c.x ?? 0.5, y: c.y ?? 0.5, zoom: c.zoom || 1, label: c.label || "TRAILER", series: Y.series || `${job()} · ${world()}`, headline: c.text };
  });
  const jf = path.join(T, "build", "covers.json");
  fs.writeFileSync(jf, JSON.stringify(jobs, null, 2));
  const here = path.join(ROOT, "pipeline");
  const r = spawnSync("python", [path.join(here, "short_cover.py"), jf], { encoding: "utf8", cwd: here });
  if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
  spawnSync("python", [path.join(here, "short_cover.py"), "--preview", path.join(COVERS, `${EP}_trailer_covers_preview.jpg`), ...jobs.map((j) => j.out)], { cwd: here });
  log(`covers → ${path.relative(dir, COVERS)}: ${jobs.map((j) => path.basename(j.out)).join(", ")} + preview`);
}

function notes() {
  const CFG = loadConfig();
  const Y = plan.youtube || {};
  const YT = readJson(path.join(dir, "youtube.json"), {});
  const WT = CFG.youtube?.world_tags?.[String(ep.front.world?.id || "").toUpperCase()] || {};
  const hook = Y.hook || plan.edit.text.find((t) => t.kind === "card")?.lines.join(" ") || "";
  const head = Y.title || `${job()} in ${world()} · Official Trailer${hook ? `: ${titleCase(hook)}` : ""}`;
  const withTags = [head, ...(WT.short_title || [])].join(" ");
  const title = withTags.length <= 100 ? withTags : head;
  const full = seriesTitle(ep, CFG) || (YT.titles || [ep.front.title])[0];
  const tags = [...new Set([...(YT.shorts_tags || ["#shorts"]), "#trailer", ...(WT.short_desc || [])])];
  const desc = [
    Y.opening || YT.opening || "",
    "",
    `🎬 The trailer. ▶️ Full story: ${full}`,
    "",
    Y.question || YT.question || "", // the trailer may carry its own question (never the mystery answer)
    "",
    tags.join(" "),
  ].join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const dur = fs.existsSync(OUT) ? Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", OUT], { encoding: "utf8" }).stdout) : null;
  const covers = fs.existsSync(COVERS) ? fs.readdirSync(COVERS).filter((f) => /_cover_[A-Z]\.jpg$/.test(f)) : [];
  const fence = "```";
  const md = [
    `# ${EP} · Trailer Short (H3)`,
    "",
    `- File: \`renders/${path.basename(OUT)}\`${dur ? ` · ${dur.toFixed(0)} s · 1080×1920` : " · ⚠️ not rendered yet"}${dur > 180 ? " · ⚠️ over 180 s" : ""}`,
    `- Title (${title.length}/100): **${title}**${title.length > 100 ? " ⚠️ too long" : ""}`,
    ...(covers.length ? [`- Thumbnails: ${covers.map((f) => `\`renders/trailer/${f}\``).join(" · ")} (preview \`renders/trailer/${EP}_trailer_covers_preview.jpg\`; upload one if the channel has "Upload thumbnail" for Shorts)`] : ["- Thumbnails: — (run trailer.mjs cover)"]),
    "- On upload: set **Related video** = the full video (not in the API); publish the trailer a day before the full video or with it.",
    "- Description:",
    "",
    fence,
    desc,
    fence,
    "",
  ];
  if (desc.length > 5000 || /[<>]/.test(desc)) log("! description over 5000 characters or contains < >");
  ensureDir(path.join(dir, "renders"));
  fs.writeFileSync(path.join(dir, "renders", `${EP}_trailer.md`), md.join("\n"));
  log(`trailer notes → renders/${EP}_trailer.md (title ${title.length}/100)`);
}
