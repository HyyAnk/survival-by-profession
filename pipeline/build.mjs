// Stage 5 — assemble the HyperFrames project for an episode:
//   episodes/<ep>/video/index.html            narration + music beds + one sub-composition per segment
//   episodes/<ep>/video/compositions/segN.html shots (Ken Burns), overlays, SFX for segment N
//
//   node pipeline/build.mjs <E###>
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, episodeDir, loadConfig, readJson, writeJson, parseArgs, ensureDir, sha, log, HF_RENDER } from "./lib/common.mjs";
import { MIX, mixClass, measureLufs, masteredSfx, placeCue } from "./lib/sfxmix.mjs";
import { foleyOn, foleyFor, foleySig, foleySigMap, plateInfo } from "./h2/foley-lib.mjs";
import { loadPlatesMeta } from "./h2/data.mjs";
import { pushTwins } from "./h2/push-lib.mjs"; // crowd-push pass (motion 48)
import { stageIndex, resolveFeeds, feedPlates } from "./h2/feeds.mjs"; // H2-E032 engine pass 2
import { isTakeMaster, isTakeFollower, masterStageForRender } from "./h2/takes.mjs"; // owner 2026-11-27: master take (single DOM mount across consecutive same-plate shots)
import { H2CARDS_CSS, fileNotePage } from "./lib/h2cards.mjs";
import { cleanTwin } from "./clean-twin.mjs";
import { motionLayer, MOTION_CSS, timerLayer, timerBar } from "./lib/motion.mjs";
import { diagramCard, DIAGRAM_CSS } from "./lib/diagram.mjs";
import { fileNoteCard } from "./lib/overlays.mjs";
import { SEGMENT_CSS, escapeHtml, sitbar, exhibitStamp, chapterCard, fileNote, lessonStrip, scorecard, statusCard, ruleCard, focusFx, fileClosedCard, dayCard, survivalRuleCard, seriesOpenCard, machineHud, diagnosticPanel, hudFromCard as hudFromCardData } from "./lib/overlays.mjs";
import { seriesOf, prevFileCard, seriesOpenTimes } from "./lib/sequel.mjs"; // H2-E033 engine pass R: the sequel opening
import { isAutoSfx, stackedSfx } from "./h2/auto-sfx.mjs"; // 2026-11-30: stacked auto cues (H2-E040 32:09)
// gate-only stage fields (never drawn): left out of the composition so a gate note does not change the render / block hashes
// (stage.nearOk — threat-check.mjs, owner 2026-11-16)
const GATE_ONLY = ["nearOk"];
const stageForRender = (st) => { if (!st || !GATE_ONLY.some((k) => k in st)) return st; const o = { ...st }; for (const k of GATE_ONLY) delete o[k]; return o; };

const args = parseArgs();
const dir = episodeDir(args._[0]);
const CFG = loadConfig();
// final fade to black (owner 2026-10-18: the CASE OPEN ending wanted ~2 s more fade than the old 1.2 s)
const END_FADE = CFG.edit?.end_fade_s ?? 3.4;
const ep = readJson(path.join(dir, "episode.json"));
const tl = readJson(path.join(dir, "timeline.json"));
const plan = readJson(path.join(dir, "shots.json"));
// motion 28 plate parallax: depth maps travel with the plates only for an episode / shot at motion ≥ 28 (older builds stay identical)
const CAST_CFG = readJson(path.join(dir, "h2", "cast.json"), {});
const DEPTH28 = (CAST_CFG.motion >= 28) || (plan.shots || []).some((s) => s.stage && s.stage.motion >= 28);
// motion 31 / cinema audio: automatic J-cut & L-cut ambience overlaps across scene cuts (older builds stay identical unless opted in via cast.cinema_audio or --cinema-audio)
const CINEMA_AUDIO = (CAST_CFG.motion >= 31) || !!CAST_CFG.cinema_audio || !!args["cinema-audio"];
// auto foley (2026-11-22, pipeline/h2/foley.mjs → h2/foley.json): the engine's footfalls / falls / blows / rounds / doors, only for an
// episode that takes it (cast.json `foley: 1`, written by h2-init; `--foley` for a one-off) — older builds stay identical
const FOLEY = foleyOn(dir) || args.foley ? readJson(path.join(dir, "h2", "foley.json"), null) : null;
const FOLEY_PL = FOLEY ? plateInfo(dir) : null;
const FOLEY_SIGS = FOLEY ? foleySigMap(plan.shots || [], FOLEY_PL) : null; // Master Take (round 3): take shots carry the take's signature (foley-lib foleySigMap)
const foleyStat = { cues: 0, stale: [], missing: 0 };
// Flashback (owner 2026-11-17, H2-E036 only so far): episode.json → flashback = { day: 0, label: "YESTERDAY", grade?: { hold: 4, fade: 3 } }.
// The first scene of that day (the one with its day card) opens a flashback: the day card and every "DAY <day> · …" situation bar read
// the label instead; grade = the picture after the day card starts black-and-white, holds `hold` s, then fades to full colour over `fade` s.
const FB = ep.flashback && ep.flashback.day != null ? { ...ep.flashback } : null;
if (FB) { const s0 = (plan.shots || []).find((x) => x.day_card && x.day_card.day === FB.day); if (s0) { FB.from = s0.start; FB.g0 = s0.start + s0.day_card.dur; } }
// cold open (owner 2026-11-18): "COLD OPEN · DAY 30 · …" is production data — the viewer reads "DAY 30 · …"
const barLabel = (b0) => { const b = b0 ? String(b0).replace(/^\s*cold\s+open\s*·?\s*/i, "") : b0; return (FB && FB.label && b ? String(b).replace(new RegExp(`^DAY\\s+${FB.day}(?=\\s|$)`), String(FB.label).toUpperCase()) : b); };
// H2-E032 engine pass 2: camera feeds `{ shot: "<id>" }` still unresolved (shots.json from an older merge) → that shot's stage
{ const idx = stageIndex(dir); for (const s of plan.shots) if (s.stage) { const r = resolveFeeds(s.stage, idx, s.id); s.stage = r.stage; } }
const lib = readJson(path.join(CHANNEL_DIR, "audio", "library.json"));
// 2026-11-29 (H2-E037): an entry whose file is gone (the 11-28 worktree-junction wipe lost every SFX made after 11-16) must never be
// picked — drop it here so every lookup below falls back to an item that exists; `node pipeline/audio-regen-missing.mjs` re-makes them.
{
  const lost = lib.items.filter((x) => x.file && !fs.existsSync(path.join(CHANNEL_DIR, "audio", x.file)));
  if (lost.length) {
    console.warn(`! audio library: ${lost.length} item(s) without a file skipped (${lost.slice(0, 8).map((x) => x.id).join(", ")}${lost.length > 8 ? " …" : ""}) — node pipeline/audio-regen-missing.mjs --ids …`);
    const gone = new Set(lost);
    lib.items = lib.items.filter((x) => !gone.has(x));
  }
}
const bgmMap = readJson(path.join(CHANNEL_DIR, "audio", "bgm_map.json"));
const F = ep.front;
const V5 = ep.format === "v5"; // script system v5 (Drive README 2026-10-17)
const EP = ep.episode_id; // internal production id: file names/logs only, never shown on screen
const JOB = String(F.profession?.name || "").toUpperCase();
const V = ensureDir(path.join(dir, "video"));
for (const sub of ["assets/img", "assets/audio", "assets/sfx", "assets/bgm", "assets/vendor", "compositions"]) ensureDir(path.join(V, sub));
const anomalies = [];

// ---------- assets ----------
function place(src, relDst) {
  const dst = path.join(V, relDst);
  if (fs.existsSync(dst)) {
    const a = fs.statSync(src), b = fs.statSync(dst);
    if (a.size === b.size && a.mtimeMs <= b.mtimeMs) return relDst;
    fs.unlinkSync(dst);
  }
  try {
    fs.linkSync(src, dst);
  } catch {
    fs.copyFileSync(src, dst);
  }
  return relDst;
}
// brightness grid of every picture (lum_grid.py) → auto-contrast colours for arrows / rings / boxes / leaders
const LUM = (() => {
  const r = spawnSync("python", [path.join(path.dirname(fileURLToPath(import.meta.url)), "lum_grid.py"), dir], { encoding: "utf8" });
  if (r.status !== 0) anomalies.push(`lum_grid failed: ${(r.stderr || "").slice(-200)}`);
  return readJson(path.join(dir, "images", "_lum.json"), {});
})();
const lumOf = (picId) => {
  const g = LUM[picId];
  return g ? (x, y) => g[Math.max(0, Math.min(8, Math.floor(y * 9)))][Math.max(0, Math.min(15, Math.floor(x * 16)))] : null;
};
// detailed illustration for a diagram / FILE NOTE sketch (pipeline/diagram-art.mjs)
function diagramArt(key) {
  const src = path.join(dir, "images", "diagrams", `${key}.jpg`);
  if (!key || !fs.existsSync(src)) {
    if (key) anomalies.push(`missing diagram art ${key} → node pipeline/diagram-art.mjs ${EP}`);
    return "";
  }
  // paper keyed out (paper_alpha.py) so the drawing sits on any page colour without a box
  const png = path.join(dir, "images", "diagrams", `${key}.png`);
  if (!fs.existsSync(png) || fs.statSync(png).mtimeMs < fs.statSync(src).mtimeMs) {
    const r = spawnSync("python", [path.join(path.dirname(fileURLToPath(import.meta.url)), "paper_alpha.py"), src, png], { encoding: "utf8" });
    if (r.status !== 0) anomalies.push(`paper_alpha failed for ${key}: ${(r.stderr || "").slice(-200)}`);
  }
  ensureDir(path.join(V, "assets/img/diagrams"));
  return fs.existsSync(png) ? place(png, `assets/img/diagrams/${key}.png`) : place(src, `assets/img/diagrams/${key}.jpg`);
}
function img(id) {
  // shot.image = reuse another shot's picture (reframed by the camera instead of a new drawing)
  const reuse = plan.shots.find((x) => x.id === id)?.image;
  if (reuse) id = reuse;
  const src = path.join(dir, "images", `${id}.jpg`);
  if (!fs.existsSync(src)) {
    anomalies.push(`missing image ${id}`);
    return "";
  }
  return place(src, `assets/img/${id}.jpg`);
}
place(path.join(dir, "voice", "narration.wav"), "assets/audio/narration.wav");

// ---------- H2 (puppet animation): shots with a `stage` are live SVG puppets on an empty plate ----------
const H2 = plan.shots.some((s) => s.stage) && fs.existsSync(path.join(dir, "h2", "cast.json"));
const H2_PLATES = H2 ? (readJson(path.join(dir, "h2", "plates.json"), {}).plates || {}) : {};
let H2_HEAD = "";
if (H2) {
  ensureDir(path.join(V, "assets/h2")); ensureDir(path.join(V, "assets/img/h2"));
  for (const f of ["rig.js", "stage.js"]) fs.copyFileSync(path.join(CHANNEL_DIR, "h2", f), path.join(V, "assets/h2", f));
  const envP = path.join(dir, "h2", "env.json");
  const nar = path.join(dir, "voice", "narration.wav");
  if (!fs.existsSync(envP) || fs.statSync(envP).mtimeMs < fs.statSync(nar).mtimeMs) {
    const r = spawnSync("python", [path.join(path.dirname(fileURLToPath(import.meta.url)), "h2", "envelope.py"), nar, envP, String(CFG.video.fps)], { encoding: "utf8" });
    if (r.status !== 0) anomalies.push(`h2 envelope failed: ${(r.stderr || "").slice(-200)}`);
  }
  const H2DATA = {
    cast: readJson(path.join(dir, "h2", "cast.json")),
    world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${F.world.id}.json`)),
    plates: loadPlatesMeta(dir, { depth: DEPTH28 }),
    env: readJson(envP, null),
  };
  const ins = path.join(dir, "h2", "inserts");
  if (fs.existsSync(ins)) { ensureDir(path.join(V, "assets/img/h2/inserts")); for (const f of fs.readdirSync(ins)) place(path.join(ins, f), `assets/img/h2/inserts/${f}`); }
  fs.writeFileSync(path.join(V, "assets/h2/data.js"), `window.H2_DATA = ${JSON.stringify(H2DATA)};\n`);
  H2_HEAD = `\n    <script src="assets/h2/rig.js"></script>\n    <script src="assets/h2/stage.js"></script>\n    <script src="assets/h2/data.js"></script>`;
}
const H2_FN = H2 ? readJson(path.join(dir, "h2", "filenotes.json"), { pages: {} }) : { pages: {} };
function insertImg(id) {
  const src = path.join(dir, "h2", "inserts", `${id}.jpg`);
  if (!fs.existsSync(src)) { anomalies.push(`missing h2 insert ${id}`); return ""; }
  return place(src, `assets/img/h2/inserts/${id}.jpg`);
}
// owner 2026-11-01 (framing): a plate with a painted margin (plates_meta.ext = [left, top, right, bottom] fractions, h2/plates/<id>__ext.jpg)
// is drawn that much further on its sides so the camera can pull back past zoom 1; the original file stays placed for the cut-out occluders
let PLATE_META = null;
function plateTag(id) { return plateTag0(id) + kmapTag(id); }
// motion 28 plate parallax: the plate's depth map as a static (invisible) img the renderer waits for; the engine (PLX28) reads it
function kmapTag(id) {
  const km = path.join(dir, "h2", "plates", `${id}__kmap.png`);
  if (!(((PLATE_META ||= loadPlatesMeta(dir, { depth: DEPTH28 }))[id]) || {}).depth || !fs.existsSync(km)) return "";
  return `<img class="h2kmap" src="${place(km, `assets/img/h2/${id}__kmap.png`)}" alt="" data-layout-allow-overflow style="position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none">`;
}
function plateTag0(id) {
  const src = plateImg(id), m = ((PLATE_META ||= loadPlatesMeta(dir, { depth: DEPTH28 }))[id] || {}).ext, ext = path.join(dir, "h2", "plates", `${id}__ext.jpg`);
  const e = Array.isArray(m) ? m : [m, m, m, m];
  if (!(Math.max(...e) > 0) || !src || !fs.existsSync(ext)) return `<img class="h2plate" src="${src}" alt="" data-layout-allow-overflow>`;
  const big = place(ext, `assets/img/h2/${id}__ext.jpg`);
  return `<img class="h2plate" src="${big}" alt="" data-layout-allow-overflow style="left:${(-7.5 - 1935 * e[0]).toFixed(2)}px;top:${(-1080 * e[1]).toFixed(2)}px;width:${(1935 * (1 + e[0] + e[2])).toFixed(2)}px;height:${(1080 * (1 + e[1] + e[3])).toFixed(2)}px">`;
}
function plateImg(id) {
  const src = path.join(dir, "h2", "plates", `${id}.jpg`);
  if (!fs.existsSync(src)) { anomalies.push(`missing h2 plate ${id}`); return ""; }
  const iron = path.join(dir, "h2", "plates", `${id}__iron.png`); // H2-E015: see-through gate leaves (pipeline/h2/iron.py)
  if (fs.existsSync(iron)) place(iron, `assets/img/h2/${id}__iron.png`);
  return place(src, `assets/img/h2/${id}.jpg`);
}
// Survival index: 0–10 until E026, 0–100 since the profile scale (scores.profile + story_adj, E027+; E018 v06).
const scoreText = (s) => `${s.index ?? "?"}/${s.profile != null || s.expected != null || s.index > 10 ? 100 : 10}`;
const H2_CSS = `
.h2shot .h2cam { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; }
.h2shot .h2plate { position: absolute; left: -7.5px; top: 0; width: 1935px; height: 1080px; }
.h2shot .h2tint { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; opacity: 0; pointer-events: none; }
.h2shot .h2svg { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: visible; }
.h2shot .h2flash { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
.h2fontload { position: absolute; left: -9999px; top: 0; opacity: 0; }
@font-face { font-family: "H2Hand"; src: local("Segoe Print Bold"), local("SegoePrint-Bold"), local("Segoe Print"); font-weight: 700; }
@font-face { font-family: "H2Hand"; src: local("Segoe Print"), local("SegoePrint"); font-weight: 400; }
.h2fontload .hand { font-family: "H2Hand", cursive; font-weight: 700; }
.h2fontload .gothic { font-family: "League Gothic", sans-serif; }
.h2fontload .mono { font-family: "IBM Plex Mono", monospace; font-weight: 700; }
.h2fontload .inter { font-family: "Inter", sans-serif; font-weight: 700; }`;
const H2_FONTLOAD = `<div class="h2fontload" aria-hidden="true"><span class="hand">Aa</span><span class="gothic">Aa</span><span class="mono">Aa</span><span class="inter">Aa</span></div>`;

// Real recordings/generations beat synthesized placeholders when several items share a tag.
const SOURCE_RANK = (x) => (/elevenlabs/.test(x.source) ? 3 : /user/.test(x.source) ? 3 : /Pixabay/.test(x.source) ? 2 : 1);
function findSfx(name) {
  const n = String(name).toLowerCase();
  const items = lib.items.filter((x) => x.type === "sfx");
  const exact = items.find((x) => x.id === n);
  if (exact) return exact;
  const tagged = items.filter((x) => x.tags.includes(n)).sort((a, b) => SOURCE_RANK(b) - SOURCE_RANK(a));
  if (tagged.length) return tagged[0];
  const words = n.split(/[-\s_]+/);
  let hit = null, best = 0;
  for (const x of items) {
    const score = words.filter((w) => x.tags.includes(w) || x.id.includes(w)).length + SOURCE_RANK(x) * 0.01;
    if (score >= 1 && score > best) (best = score), (hit = x);
  }
  return hit;
}
/** First library id that exists (auto cues prefer the real recording, fall back to the synth). */
const pick = (...ids) => ids.find((id) => lib.items.some((x) => x.id === id)) || ids[ids.length - 1];

/** Ambience bed of `dur` seconds. Owner 2026-10-19: a 22 s ElevenLabs loop repeated for a minute (screams coming back
 *  every 22 s) sounds amateur. So a bed is built from every TAKE of the ambience (library items with `takeOf: <id>`,
 *  made by `audio-lib.mjs takes <EP>`): takes in a seeded shuffled order, each cycle reshuffled, joined by 3 s
 *  crossfades, starting at a seeded offset so two scenes never open on the same second. One take only → the old
 *  seamless stream loop (and a build anomaly when the bed is much longer than the material). */
function loopedSfx(item, dur, seed = "") {
  const takes = [item, ...lib.items.filter((x) => x.takeOf === item.id && fs.existsSync(path.join(CHANNEL_DIR, "audio", x.file)))];
  const total = takes.reduce((a, x) => a + (x.duration || 20), 0);
  const D = Math.ceil(dur);
  const h = parseInt(sha(`${item.id}|${seed}|${takes.length}`).slice(0, 8), 16);
  const rel = `assets/sfx/${item.id}_bed${D}_${(h % 100000).toString(36)}_t${takes.length}.mp3`;
  if (fs.existsSync(path.join(V, rel))) return rel;
  const fade = `afade=t=in:d=0.8,afade=t=out:st=${Math.max(0, D - 1.2)}:d=1.2`;
  let args;
  if (takes.length === 1) {
    if (dur > (item.duration || 20) * 1.5) anomalies.push(`ambience "${item.id}" loops a ${Math.round(item.duration || 20)} s file for ${D} s — run: node pipeline/audio-lib.mjs takes ${EP}`);
    const off = (h % 997) / 997 * Math.max(0, (item.duration || 20) - 1);
    args = ["-stream_loop", "-1", "-ss", off.toFixed(2), "-i", path.join(CHANNEL_DIR, "audio", item.file), "-t", String(D), "-af", fade];
  } else {
    const XC = 3;
    const seq = [];
    let len = 0, cyc = 0;
    while (len < D + 1) {
      // seeded shuffle per cycle; never the same take twice in a row across the cycle seam
      const order = takes.map((x, i) => ({ x, k: (Math.sin((h % 1000) + cyc * 31 + i * 7.13) * 43758.5453) % 1 })).sort((a, b) => a.k - b.k).map((o) => o.x);
      if (seq.length && order[0] === seq[seq.length - 1]) order.push(order.shift());
      for (const x of order) {
        seq.push(x);
        len += (x.duration || 20) - XC;
        if (len >= D + 1) break;
      }
      cyc++;
    }
    const start = (h % 991) / 991 * Math.max(0, (seq[0].duration || 20) - XC - 2);
    const inputs = seq.flatMap((x, i) => (i === 0 ? ["-ss", start.toFixed(2), "-i", path.join(CHANNEL_DIR, "audio", x.file)] : ["-i", path.join(CHANNEL_DIR, "audio", x.file)]));
    // every take levelled to the first take's loudness (generated takes vary by 10–20 dB; an unlevelled join pumps)
    const ref = measureLufs(CHANNEL_DIR, path.join(CHANNEL_DIR, "audio", item.file));
    const gainOf = (x) => Math.max(-12, Math.min(12, ref - measureLufs(CHANNEL_DIR, path.join(CHANNEL_DIR, "audio", x.file))));
    let chain = seq.map((x, i) => `[${i}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${gainOf(x).toFixed(2)}dB[s${i}];`).join(""), last = "[s0]";
    for (let i = 1; i < seq.length; i++) {
      chain += `${last}[s${i}]acrossfade=d=${XC}:c1=qsin:c2=qsin[c${i}];`;
      last = `[c${i}]`;
    }
    args = [...inputs, "-filter_complex", `${chain}${last}atrim=0:${D},${fade}[out]`, "-map", "[out]"];
    if (dur > total * 1.6) anomalies.push(`ambience "${item.id}": ${D} s bed from ${Math.round(total)} s of takes — add takes (audio-lib.mjs takes ${EP})`);
  }
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args, "-b:a", "160k", path.join(V, rel)], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ambience bed failed: ${r.stderr}`);
  return rel;
}
// H2-E033 engine pass R (docs/series-sequel.md §3): a sound inside a recap shot ("previously") is the old episode heard through memory:
// low-passed ≈ 3 kHz, a short reverb, a little quieter. The per-line ducking still keeps it ≥ 13 dB under the voice.
function recapSfx(rel) {
  const out = rel.replace(/\.(mp3|wav)$/, "__recap.mp3");
  if (fs.existsSync(path.join(V, out))) return out;
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", path.join(V, rel), "-af", "lowpass=f=3000,lowpass=f=3000,aecho=0.8:0.55:60|130:0.32|0.18,volume=-2dB,alimiter=limit=0.89", "-ar", "48000", "-b:a", "192k", path.join(V, out)], { encoding: "utf8" });
  if (r.status !== 0) { anomalies.push(`recap sfx filter failed for ${rel}: ${(r.stderr || "").slice(-160)}`); return rel; }
  return out;
}
// band-limited radio / walkie / intercom EQ for planned SFX (`radio: true` or `fx: "radio"`)
function radioSfx(rel) {
  const out = rel.replace(/\.(mp3|wav)$/, "__radio.mp3");
  if (fs.existsSync(path.join(V, out))) return out;
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", path.join(V, rel), "-af", "highpass=f=350,lowpass=f=3200,acompressor=threshold=-16dB:ratio=4:attack=3:release=80,volume=1.5dB,alimiter=limit=0.89", "-ar", "48000", "-b:a", "192k", path.join(V, out)], { encoding: "utf8" });
  if (r.status !== 0) { anomalies.push(`radio sfx filter failed for ${rel}: ${(r.stderr || "").slice(-160)}`); return rel; }
  return out;
}
// a short excerpt of a music bed (the sequel's sting from the previous episode's music), faded in / out
function musicSting(item, dur, seed) {
  const off = (parseInt(sha(`${item.id}|${seed}`).slice(0, 6), 16) % 1000) / 1000 * Math.max(0, (item.duration || 30) * 0.5 - dur);
  const rel = `assets/sfx/sting_${item.id}_${off.toFixed(1)}_${dur.toFixed(1)}.mp3`;
  if (fs.existsSync(path.join(V, rel))) return rel;
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", off.toFixed(2), "-i", path.join(CHANNEL_DIR, "audio", item.file), "-t", dur.toFixed(2), "-af", `afade=t=in:d=0.25,afade=t=out:st=${Math.max(0.3, dur - 1.2).toFixed(2)}:d=1.2`, "-ar", "48000", "-b:a", "192k", path.join(V, rel)], { encoding: "utf8" });
  if (r.status !== 0) { anomalies.push(`music sting failed (${item.id}): ${(r.stderr || "").slice(-160)}`); return null; }
  return rel;
}
const sfxPlaced = new Set();
function sfxFile(item) {
  const rel = `assets/sfx/${path.basename(item.file)}`;
  if (!sfxPlaced.has(rel)) {
    place(path.join(CHANNEL_DIR, "audio", item.file), rel);
    sfxPlaced.add(rel);
  }
  return rel;
}

// ---------- camera ----------
function rand(id, k) {
  const h = parseInt(sha(`${id}:${k}`, 8), 16);
  return h / 0xffffffff;
}
function camera(sel, kind, t, dur, id, focus) {
  // Motion grammar (owner 2026-10-17): most shots are still or drift slowly; strong moves (punch, push into a
  // subject) are kept for the beats that need them, so they read as emphasis instead of constant zoom.
  const dx = ((rand(id, 1) - 0.5) * 1.5).toFixed(2);
  const dy = ((rand(id, 2) - 0.5) * 1).toFixed(2);
  const T = t.toFixed(3), D = Math.max(0.1, dur).toFixed(3);
  if (focus) {
    // Reframe inside one picture: zoom toward a point (x, y in 0..1). start = zoom at the cut
    // (default: already framed, slow creep); start < zoom = a slow dramatic push into the subject.
    const z = Math.max(1, focus.zoom ?? 1.6), z0 = Math.max(1, focus.start ?? z), z1 = focus.end ?? (z0 === z ? z * 1.02 : z);
    const ox = ((focus.x ?? 0.5) * 100).toFixed(1), oy = ((focus.y ?? 0.5) * 100).toFixed(1);
    return `tl.fromTo("${sel}", { scale: ${z0}, transformOrigin: "${ox}% ${oy}%" }, { scale: ${z1}, transformOrigin: "${ox}% ${oy}%", duration: ${D}, ease: "${z0 < z1 - 0.2 ? "power1.inOut" : "none"}" }, ${T});`;
  }
  switch (kind || "push_in") {
    case "pull_out":
      return `tl.fromTo("${sel}", { scale: 1.045, xPercent: ${dx}, yPercent: ${dy} }, { scale: 1.0, xPercent: 0, yPercent: 0, duration: ${D}, ease: "none" }, ${T});`;
    case "pan_right":
      return `tl.fromTo("${sel}", { scale: 1.06, xPercent: 1.6 }, { scale: 1.06, xPercent: -1.6, duration: ${D}, ease: "none" }, ${T});`;
    case "pan_left":
      return `tl.fromTo("${sel}", { scale: 1.06, xPercent: -1.6 }, { scale: 1.06, xPercent: 1.6, duration: ${D}, ease: "none" }, ${T});`;
    case "tilt_up":
      return `tl.fromTo("${sel}", { scale: 1.06, yPercent: -1.6 }, { scale: 1.06, yPercent: 1.6, duration: ${D}, ease: "none" }, ${T});`;
    case "tilt_down":
      return `tl.fromTo("${sel}", { scale: 1.06, yPercent: 1.6 }, { scale: 1.06, yPercent: -1.6, duration: ${D}, ease: "none" }, ${T});`;
    case "static":
    case "still":
    case "hold":
      // a held frame that only breathes (barely visible): gives the eye a rest between moving shots
      return `tl.fromTo("${sel}", { scale: 1.0 }, { scale: 1.012, duration: ${D}, ease: "none" }, ${T});`;
    case "punch":
      return `tl.fromTo("${sel}", { scale: 1.0 }, { scale: 1.12, duration: 0.3, ease: "power3.out" }, ${T});
tl.to("${sel}", { scale: 1.16, xPercent: ${dx}, duration: ${Math.max(0.1, dur - 0.3).toFixed(3)}, ease: "none" }, ${(t + 0.3).toFixed(3)});`;
    default:
      return `tl.fromTo("${sel}", { scale: 1.0, xPercent: 0, yPercent: 0 }, { scale: 1.04, xPercent: ${dx}, yPercent: ${dy}, duration: ${D}, ease: "none" }, ${T});`;
  }
}

// ---------- data cards ----------
const iconSlug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function icon(key) {
  const src = path.join(dir, "images", "icons", `${key}.jpg`);
  if (!fs.existsSync(src)) return "";
  ensureDir(path.join(V, "assets/img/icons"));
  // trim to the drawing's real bounding box (never a blind crop), centre on a square, paper → transparent
  const rel = `assets/img/icons/${key}.png`;
  const out = path.join(V, rel);
  if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs) {
    const r = spawnSync("python", [path.join(path.dirname(fileURLToPath(import.meta.url)), "icon_prep.py"), src, out], { encoding: "utf8" });
    if (r.status !== 0) {
      anomalies.push(`icon ${key}: prep failed (${(r.stderr || "").trim().split("\n").pop()}) — using the raw image`);
      return place(src, `assets/img/icons/${key}.jpg`);
    }
    try {
      if (JSON.parse(r.stdout.trim().split("\n").pop()).touches_edge) anomalies.push(`icon ${key}: the drawing runs off the generated image — regenerate it (images.mjs --only ${key.startsWith("sh_") ? key : `icon:${key}`} --force)`);
    } catch {}
  }
  return rel;
}
const numOf = (v) => {
  const m = String(v).match(/^\s*(\d+)/);
  return m ? Number(m[1]) : null;
};
const statusShots = plan.shots.filter((x) => x.layout === "card" && x.card);
const COUNTER = String(F.counter?.label || "").toLowerCase();
function statusData(s) {
  const k = statusShots.indexOf(s);
  const prev = k > 0 ? statusShots[k - 1].card : null;
  const series = (label) => statusShots.slice(0, k + 1).map((x) => ({ when: x.card.label, n: numOf(x.card.items.find((i) => i.label.toLowerCase() === label.toLowerCase())?.value) }));
  const rows = [];
  let chart = null;
  for (const it of s.card.items) {
    const n = numOf(it.value);
    if (COUNTER && it.label.toLowerCase() === COUNTER) {
      const cols = series(it.label).filter((c) => c.n !== null);
      chart = { label: it.label, icon: icon(iconSlug(it.label)), cols: cols.map((c, i) => ({ ...c, now: i === cols.length - 1 })) };
    }
    const pv = prev ? numOf(prev.items.find((i) => i.label === it.label)?.value) : null;
    // unit pictograms only when every value of this row is a small whole number in the same unit
    // ("2 days" vs "3 weeks" would draw 3 weeks as less food than 9 days)
    const vals = statusShots.map((x) => x.card.items.find((i) => i.label === it.label)?.value);
    const all = vals.map(numOf);
    const unitOf = (v) => String(v ?? "").replace(/^\s*\d+/, "").trim().toLowerCase().replace(/s$/, "");
    const small = all.every((v) => v !== null && v <= 12) && new Set(vals.map(unitOf)).size === 1;
    // a change arrow only between values in the same unit ("2 days" → "3 months" is not +1)
    const pvRaw = prev?.items.find((i) => i.label === it.label)?.value;
    const sameUnit = pvRaw != null && unitOf(pvRaw) === unitOf(it.value);
    rows.push({ label: it.label, value: it.value, prev: pvRaw != null && String(pvRaw).trim() !== String(it.value).trim() ? pvRaw : null, counter: !!(COUNTER && it.label.toLowerCase() === COUNTER), icon: icon(iconSlug(it.label)), units: small && n !== null ? { on: n, total: Math.max(...all, 1) } : null, delta: n !== null && pv !== null && sameUnit && n !== pv ? n - pv : 0 });
  }
  // the running threat counter is shown once, big, on the chart side (its change = the delta of its row)
  if (chart) chart.delta = rows.find((r) => r.counter)?.delta || 0;
  // one scale for every card of the episode, so the bars visibly grow from card to card
  if (chart) chart.max = Math.max(...statusShots.map((x) => numOf(x.card.items.find((i) => i.label.toLowerCase() === COUNTER)?.value) ?? 0), 1);
  return { title: [s.card.type.toUpperCase(), s.card.label].filter(Boolean).join(" · "), kicker: `${s.card.type.toUpperCase()} REPORT`, milestone: s.card.label, rows, chart };
}
// "@ HUD" card → machineHud data (H2-SP01 v13): the white damage check (weapons list, turning body outline, degraded) —
// overlays.hudFromCard; the episode's earlier @ HUD cards carry their damage forward
const hudCardShots = plan.shots.filter((x) => x.hud_card);
function hudFromCard(card, shotId) {
  const k = hudCardShots.findIndex((x) => x.id === shotId), seen = new Set([JSON.stringify(card)]), prev = [];
  for (const x of k > 0 ? hudCardShots.slice(0, k) : []) { const j = JSON.stringify(x.hud_card); if (!seen.has(j)) { seen.add(j); prev.push(x.hud_card); } }
  return hudFromCardData(card, prev);
}
const NUMWORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
function ruleData(text) {
  const m = text.match(/^(.*?\brule)\s+(\w+)\s*:\s*(.+)$/i);
  if (!m) return { head: "RULE", text };
  const n = NUMWORD[m[2].toLowerCase()] ?? m[2];
  const body = m[3].trim().replace(/\.$/, "");
  return { head: `${m[1]} ${n}`, text: body.charAt(0).toUpperCase() + body.slice(1) + "." };
}

/** The world's ending-kit art (channel/style/ending/<W##>/), placed into the project once. */
function endingKit(k) {
  const ext = k === "stamp" || k === "cover" ? "png" : "jpg";
  const W = String(F.world?.id || "").toUpperCase();
  const src = path.join(CHANNEL_DIR, "style", "ending", W, `${k}.${ext}`);
  if (!fs.existsSync(src)) return "";
  ensureDir(path.join(V, "assets/img/ending"));
  return place(src, `assets/img/ending/${k}.${ext}`);
}

// owner 2026-10-17 (H1-E001-1 review, both methods): script system v5 has NO FILE NOTE at all — no case-file pages
// (H2 h2/filenotes.json), no manila tabs; any `facts` left in an older plan are ignored below

// owner 2026-10-17: never a picture that flashes by. Every picture shot must stay on screen ≥ 1.0 s after anything
// full-frame that opens it (day card); shorter = a flash cut that reads as a lost scene → fix the cut (join_prev) first.
const FLASH_MIN = 1.0;
const flashCuts = [];
for (const s of plan.shots) {
  if (!(s.layout === "full" || !s.layout)) continue;
  const vis = s.end - s.start - (s.day_card ? s.day_card.dur : 0);
  if (vis < FLASH_MIN) flashCuts.push(`${s.id} (${vis.toFixed(2)} s at ${s.start.toFixed(1)} s)`);
}
if (flashCuts.length) anomalies.push(`FLASH CUT — picture on screen < ${FLASH_MIN} s: ${flashCuts.join(", ")} → join it to the shot before (cut_rules.join_prev)`);

// ---------- segments ----------
const narr = tl.entries.filter((e) => e.kind === "narration");
const segNums = [...new Set(plan.shots.map((s) => s.segment))];
// script system v5: segments are story parts, so the lesson strip carries no segment label
const LESSON_LABEL = V5 ? {} : { 2: "LESSON · ALONE", 4: "LESSON · IN A GROUP", 5: "LESSON · LONG RUN" };
const hosts = [];
const report = { shots: 0, sfx: 0, overlays: 0 };
const lineOverlaysDone = new Set();
// text drawn over the pictures (Situation Bar, FILE NOTE tab, LESSON strip): recorded so Shorts can set it in the empty
// bands of the 9:16 frame over a text-free render (Drive README: on-screen text on its own layer) — see video_clean below
const textLayer = [];

for (const n of segNums) {
  const shots = plan.shots.filter((s) => s.segment === n);
  const S0 = shots[0].start;
  const S1 = shots[shots.length - 1].end;
  const L = (t) => t - S0;
  const cid = `seg${n}`;
  const html = [];
  const js = [];
  const audio = [];
  const h2shots = [];
  let h2cardsUsed = false;
  let sfxIdx = 0;
  const lanesEnd = []; // per SFX lane: time it becomes free
  const lane = (t, d) => {
    let i = lanesEnd.findIndex((end) => end <= t);
    if (i < 0) i = lanesEnd.push(0) - 1;
    lanesEnd[i] = t + d + 0.01;
    return 20 + n * 10 + i; // segment-unique lanes (the linter compares lanes across sub-compositions)
  };
  // narration in this segment (local time): loud SFX end before the voice comes in, others duck under it
  const voiceLocal = narr.filter((e) => e.end > S0 && e.start < S1).map((e) => ({ start: L(e.start), end: L(e.end) }));
  const loopsRunning = new Map(); // loop bed id → local end time
  const addSfx = (name, t, vol = 1, maxDur, sceneEnd, fx, sp = null) => { // fx: "recap" | "radio"; sp: { pan, dist, room }
    const item = findSfx(name);
    if (!item) {
      anomalies.push(`sfx "${name}" not in library (seg ${n} @${t.toFixed(1)}s) → run: node pipeline/audio-lib.mjs fill ${EP}`);
      return;
    }
    const room = Math.max(0.05, S1 - S0 - t);
    let d, src, v;
    if (item.loop && sceneEnd !== undefined) {
      // ambience: runs under the whole scene unless the cue sets its own length; levelled to the ambience target
      d = Math.min(maxDur || sceneEnd - t, room);
      // never stack the same bed twice (H2-E002-1: a loop cue repeated on every shot ran to the scene end each time →
      // nine layers of restaurant chatter under the stampede). A repeat while it still plays is dropped.
      const runEnd = loopsRunning.get(name);
      if (runEnd !== undefined && t < runEnd - 0.05) { anomalies.push(`loop "${name}" cued again at seg ${n} @${t.toFixed(1)}s while it still plays — dropped (give the first cue a "dur")`); return; }
      loopsRunning.set(name, t + d);
      src = loopedSfx(item, d, `${n}:${t.toFixed(2)}`); // takes + seeded start, never the same 22 s loop
      const lufs = measureLufs(CHANNEL_DIR, path.join(CHANNEL_DIR, "audio", item.file));
      v = Math.min(2, Math.pow(10, (MIX.ambience.gap - lufs) / 20) * vol).toFixed(3);
    } else {
      // one-shot: mastered to its class target, kept out of / ducked under the narration (lib/sfxmix.mjs)
      d = Math.min(item.fit ? Math.min(item.duration / 0.8, maxDur || item.duration) : item.duration, maxDur || item.duration, room); // fit: stretched up to ×1.25 (sfxmix)
      const pl = placeCue({ cls: mixClass(item), t, dur: d, voice: voiceLocal });
      d = pl.dur;
      src = masteredSfx({ channelDir: CHANNEL_DIR, projectDir: V, item, target: pl.target, dur: d });
      v = Math.min(1.5, vol).toFixed(3);
      if (pl.under) report.sfx_under_voice = (report.sfx_under_voice || 0) + 1;
    }
    if (fx === "recap") { src = recapSfx(src); v = (v * 0.8).toFixed(3); }
    else if (fx === "radio") { src = radioSfx(src); }
    let spAttr = "";
    if (sp) {
      if (Number.isFinite(sp.pan) && Math.abs(sp.pan) >= 0.04) spAttr += ` data-pan="${Math.max(-1, Math.min(1, sp.pan)).toFixed(2)}"`;
      if (Number.isFinite(sp.dist) && sp.dist >= 0.2) spAttr += ` data-dist="${Math.max(0, Math.min(1, sp.dist)).toFixed(2)}"`;
      if (sp.room) spAttr += ` data-room="1"`;
    }
    audio.push(`<audio id="${cid}-sfx${++sfxIdx}" src="${src}" data-start="${Math.max(0, t).toFixed(3)}" data-duration="${d.toFixed(3)}" data-track-index="${lane(Math.max(0, t), d)}" data-volume="${v}"${spAttr} data-hf-media-start-basis="local"></audio>`);
    report.sfx++;
  };

  // full-frame diagram pages in this segment (local time): a Situation Bar waits until the page has closed
  const dgWindows = Object.entries(plan.diagrams || {}).map(([lid, sp]) => {
    const i = narr.findIndex((x) => x.id === lid);
    if (i < 0 || narr[i].segment !== n) return null;
    const cv = shots.filter((x) => x.lines.includes(lid));
    return cv.length ? [L(Math.min(...cv.map((x) => x.start))), L(Math.max(...cv.map((x) => x.end)))] : null;
  }).filter(Boolean);
  // pass CO (cold open look, owner 2026-11-20): the last cold shot freezes and runs backwards (stage.cold.out) — every sound of the cold
  // scene stops dead at the freeze (local time), then a freeze hit + a tape-rewind run to the "N DAYS EARLIER" card
  // H2-E037 pass D2 (2026-11-30): a FLASH exit (stage.cold.flash, or cold.out.flash) blows out to white instead — the cold sounds stop at
  // full white, an arc-flash boom + a ringing tone, the "N DAYS EARLIER" card on white dissolving into Day 0 (guide/set-pieces.md "Cold open")
  const flashOf = (st) => { const c = st?.look === "cold_open" && st.cold && typeof st.cold === "object" ? st.cold : null; const f = c ? (c.flash ?? (c.out && typeof c.out === "object" ? c.out.flash : null)) : null; return f ? (f === true ? {} : f) : null; };
  const coldFlash = shots.find((x) => flashOf(x.stage));
  const coldOut = shots.find((x) => x.stage?.look === "cold_open" && x.stage?.cold?.out && !flashOf(x.stage));
  const cfl = coldFlash ? flashOf(coldFlash.stage) : null, cflT = cfl ? (cfl.t != null ? +cfl.t : Math.max(0.3, coldFlash.end - coldFlash.start - 0.9)) : null, cflDur = cfl ? Math.max(0.05, +cfl.dur || 0.25) : 0;
  const coldCut = coldOut ? L(coldOut.start) + (typeof coldOut.stage.cold.out === "object" && coldOut.stage.cold.out.freeze != null ? +coldOut.stage.cold.out.freeze : Math.max(0.5, coldOut.end - coldOut.start - 1.1)) : coldFlash ? L(coldFlash.start) + cflT + cflDur : null;
  const coldScene = coldOut ? coldOut.scene : coldFlash ? coldFlash.scene : null;
  for (const s of shots) {
    const t = L(s.start);
    const dur = s.end - s.start;
    const sid = `${cid}-${s.id.replace(/_/g, "-")}`;
    report.shots++;
    // scene ambience: one loop under the whole scene (shots.json → scenes[k].ambience)
    const scn = plan.scenes?.[String(s.scene)];
    // scenes[k].ambience_from = "<shot id>": the bed starts with that shot instead of the scene's first (a quiet opener
    // before a loud hit, H2-E027 2026-11-05)
    const ambFirst = scn?.ambience_from ? shots.find((x) => x.id === scn.ambience_from) : null;
    if (scn?.ambience && (ambFirst || shots.find((x) => x.scene === s.scene)) === s) {
      const sceneEndA = L(Math.max(...shots.filter((x) => x.scene === s.scene).map((x) => x.end)));
      // scenes[k].ambience_until = "<shot id>": the bed stops where that shot starts (a later shot's looped sfx takes over,
      // e.g. a calm crowd → a panicking crowd mid-scene; H1-E002-1 2026-10-18)
      const until = scn.ambience_until && shots.find((x) => x.id === scn.ambience_until);
      const coldEnd = coldCut != null && s.scene === coldScene ? coldCut : null; // pass CO: the bed stops dead at the freeze
      // J-cut / L-cut ambience overlap across scene cuts (motion ≥ 31 / cinema_audio, or per-scene `jcut`/`lcut` seconds):
      // incoming ambience leads the picture cut by ~0.45 s and outgoing ambience tails ~0.40 s into the next scene so cuts breathe.
      const isBreak = (x) => !x || x.day_card || x.chapter || x.layout === "card" || x.series_open || x.stage?.look === "cold_open" || x.stage?.look === "recap";
      const sIdx = shots.indexOf(s), prevS = sIdx > 0 ? shots[sIdx - 1] : null;
      const nextS = shots.find((x) => L(x.start) >= sceneEndA - 0.05 && x.scene !== s.scene) || null;
      let jcut = scn.jcut === false ? 0 : typeof scn.jcut === "number" ? scn.jcut : (scn.jcut === true || CINEMA_AUDIO ? 0.45 : 0);
      if (jcut > 0) {
        if (ambFirst || t <= 0.5 || isBreak(s) || isBreak(prevS)) jcut = 0;
        else {
          const prevRun = loopsRunning.get(scn.ambience);
          const maxLead = Math.min(1.2, (prevS.end - prevS.start) * 0.5, t);
          jcut = Math.max(0, Math.min(jcut, maxLead, prevRun != null ? t - prevRun - 0.08 : Infinity));
        }
      }
      let lcut = scn.lcut === false ? 0 : typeof scn.lcut === "number" ? scn.lcut : (scn.lcut === true || CINEMA_AUDIO ? 0.40 : 0);
      if (lcut > 0) {
        const nextAmb = nextS && plan.scenes?.[String(nextS.scene)]?.ambience;
        if (until || coldEnd != null || isBreak(s) || isBreak(nextS) || nextAmb === scn.ambience) lcut = 0;
        else lcut = Math.max(0, Math.min(lcut, 1.2, (nextS.end - nextS.start) * 0.5, S1 - S0 - sceneEndA));
      }
      const ambT = Math.max(0, t - jcut);
      const ambEnd = coldEnd != null ? Math.min(sceneEndA, coldEnd) : sceneEndA + lcut;
      const ambDur = until ? Math.max(0.5, L(until.start) - ambT) : coldEnd != null ? Math.max(0.5, coldEnd - ambT) : undefined;
      addSfx(scn.ambience, ambT, scn.ambience_vol ?? 1.4, ambDur, ambEnd);
    }
    if (s.layout === "card" && s.card) {
      // the polaroid = the picture we just saw (last full-frame shot before the card); caption = where we are
      const k = plan.shots.indexOf(s);
      const hasPic = (x) => (x.layout === "full" || !x.layout) && fs.existsSync(path.join(dir, "images", `${x.image || x.id}.jpg`));
      let prevPic = plan.shots.slice(0, k).reverse().find(hasPic);
      // a card that opens a NEW scene (its caption = the new place) shows that place, not the last picture of the old one (2026-11-10)
      if (prevPic && s.scene != null && prevPic.scene !== s.scene) prevPic = plan.shots.slice(k + 1).find((x) => x.scene === s.scene && hasPic(x)) || prevPic;
      const firstScenePic = plan.shots.find((x) => x.scene === s.scene && hasPic(x));
      const prevPlate = prevPic?.stage?.plate;
      const scenePlate = firstScenePic?.stage?.plate;
      const plateWhere = prevPlate ? (H2_PLATES[prevPlate]?.where || (prevPlate !== scenePlate && H2_PLATES[prevPlate]?.place)) : "";
      const where = String(s.card.where || plateWhere || String(plan.scenes?.[String(s.scene)]?.bar || "").split("·").pop().trim().toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()));
      // a status card right after a new day's bar opens after the DAY N card (never both at once)
      const dc = s.day_card ? s.day_card.dur : 0, tc = t + dc;
      // H2-SP01 (owner pick 2026-11-19, card B): a special episode with status_fields — the UNIT NINE diagnostic drawing (from the
      // card's Skin) in place of the polaroid, Power with a gauge (+ a red LEAKING line), the other rows as usual
      let sd = statusData(s), diag = "";
      if (ep.special && Array.isArray(F.status_fields)) {
        const skin = sd.rows.find((r) => /^skin/i.test(r.label)), dayN = +(String(s.card.label || "").match(/\d+/) || [0])[0];
        if (skin) diag = diagnosticPanel(skin.value, dayN);
        sd = { ...sd, rows: sd.rows.filter((r) => r !== skin).map((r) => {
          if (!/^power/i.test(r.label)) return r;
          const pct = (v) => (v == null ? null : String(v).replace(/,.*$/, "").trim()), num = parseFloat(pct(r.value));
          return { ...r, value: pct(r.value), prev: r.prev && pct(r.prev) !== pct(r.value) ? pct(r.prev) : null, bar: Number.isFinite(num) ? num : null, note: /leak/i.test(r.value) ? "▼ LEAKING" : null };
        }) };
      }
      const o = statusCard(`${sid}-card`, { ...sd, diag, photo: diag ? "" : prevPic ? img(prevPic.image || prevPic.id) : "", caption: where, kit: { desk: endingKit("desk"), inside: endingKit("inside") } }, tc, dur - dc);
      html.push(o.html);
      js.push(o.js);
      addSfx("paper-slide", tc + 0.05, 0.8);
      if (prevPic) addSfx(pick("paper-rustle", "paper-slide"), tc + 0.34, 0.45);
      s.card.items.forEach((_, i) => addSfx("tick", tc + 0.52 + i * 0.2, 0.5));
      if (o.stampAt != null) addSfx(pick("stamp-real", "stamp", "file-closed-slam"), tc + o.stampAt - 0.05, 1.1);
      report.overlays++;
    }
    if (s.layout === "rule" && s.card?.type === "rule") {
      // v5 "@ RULE · N · text": silent index card on the desk, red number stamp
      // owner 2026-10-17: the rule card carries a small illustration (diagram art key rule_<shot id>, drawn by diagram-art.mjs)
      const ruleArt = plan.diagram_art?.[`rule_${s.id}`] ? diagramArt(`rule_${s.id}`) : "";
      if (V5 && !ruleArt) anomalies.push(`SURVIVAL RULE ${s.card.n} (${s.id}): no illustration → shots.json diagram_art.rule_${s.id} (H2: in the part file) + node pipeline/diagram-art.mjs ${EP}`);
      const o = survivalRuleCard(`${sid}-rule`, { n: s.card.n, text: s.card.text, art: ruleArt, kit: { desk: endingKit("desk"), inside: endingKit("inside") } }, t, dur);
      html.push(o.html);
      js.push(o.js);
      addSfx("paper-slide", t + 0.05, 0.8);
      addSfx(pick("pencil-scribble", "paper-rustle", "paper-slide"), t + 0.45, 0.45);
      addSfx(pick("stamp-real", "stamp", "file-closed-slam"), o.stampAt - 0.03, 1.0);
      report.overlays++;
    } else if (s.layout === "rule") {
      const line = narr.find((e) => s.lines.includes(e.id) && e.tags.includes("RULE")) || narr.find((e) => e.id === s.lines[0]);
      const r = ruleData(line ? line.text : s.narration);
      const o = ruleCard(`${sid}-rule`, { head: r.head, text: r.text, icon: icon(s.id) }, t, dur);
      html.push(o.html);
      js.push(o.js);
      addSfx("paper-slide", t + 0.05, 0.6);
      addSfx(pick("hit-cinematic", "impact-low"), t + 0.38, 0.25);
      report.overlays++;
    }
    if (s.layout === "series_open") {
      // H2-E033 engine pass R (docs/series-sequel.md §3): a sequel opens on the PREVIOUS episode's last frame — its closed case file,
      // rebuilt from the same inputs (lib/sequel.mjs) — two stamp bars X out FILE CLOSED, the cover flips open, PREVIOUSLY types on at
      // the voice's "Previously.", and the camera dives into a polaroid of the first recap shot (images/<id>__dive.jpg, run.mjs stills)
      const ser = seriesOf(ep);
      if (!ser) { anomalies.push(`${s.id}: layout series_open without a sequel (episode.json → story.series.prev)`); continue; }
      let P = null;
      try { P = prevFileCard(ser.prev, END_FADE); } catch (e) { anomalies.push(`${s.id}: series_open: ${e.message}`); continue; }
      ensureDir(path.join(V, "assets/img/prev"));
      const putPrev = (src, name) => (src && fs.existsSync(src) ? place(src, `assets/img/prev/${name}`) : (anomalies.push(`${s.id}: series_open: missing ${src || name} (the previous episode's picture)`), ""));
      const W = path.join(CHANNEL_DIR, "style", "ending", P.world);
      const kit = Object.fromEntries(["desk", "inside", "stamp", "cover"].map((k) => { const f = `${k}.${k === "stamp" || k === "cover" ? "png" : "jpg"}`; return [k, putPrev(path.join(W, f), `${P.world}_${f}`)]; }));
      const xs = [1, 2].map((k) => { const f = path.join(W, `stamp_x${k}.png`); if (!fs.existsSync(f)) { anomalies.push(`series_open: ${P.world} has no stamp_x${k}.png → python pipeline/stamp-x.py --world ${P.world}`); return ""; } return place(f, `assets/img/prev/${P.world}_stamp_x${k}.png`); });
      const diveP = path.join(dir, "images", `${s.id}__dive.jpg`);
      if (!fs.existsSync(diveP)) anomalies.push(`${s.id}: no dive still images/${s.id}__dive.jpg (the first recap shot's first frame) → node pipeline/run.mjs stills ${EP}`);
      const prev = { ...P, kit, portrait: putPrev(P.portrait, `${P.id}_portrait.jpg`), photos: P.photos.map((p, k) => putPrev(p, `${P.id}_pol${k}.jpg`)) };
      const line = narr.find((e) => s.lines.includes(e.id));
      const times = seriesOpenTimes(dur, line ? L(line.start) - t : null, s.series_open || {});
      const o = seriesOpenCard(`${sid}-so`, prev, t, dur, { times, x1: xs[0], x2: xs[1], dive: fs.existsSync(diveP) ? place(diveP, `assets/img/${s.id}__dive.jpg`) : "", tag: s.series_open?.tag });
      html.push(o.html);
      js.push(o.js);
      // sound: the lamp, two stamp hits (the ending card's stamp), the cover's paper flap + a sub boom, a whoosh into the dive
      addSfx(pick("lamp-click-buzz", "lamp-flicker"), t + 0.05, 0.5);
      for (const at of [Math.max(0.05, Math.min(0.3, times.bars[0] - 0.95)), Math.max(0.05, Math.min(0.3, times.bars[0] - 0.95)) + 0.42]) addSfx(pick("lamp-flicker", "click-soft"), t + at, 0.55);
      times.bars.forEach((b, k) => { addSfx(pick("file-closed-slam", "stamp-real", "stamp"), t + b - 0.03, k ? 2.2 : 1.9); addSfx(pick("impact-low", "hit-cinematic"), t + b, 0.6); });
      addSfx(pick("paper-rustle", "paper-slide"), t + times.openAt, 0.8);
      addSfx(pick("trailer-sub-drop", "impact-low"), t + times.openAt + 0.25, 1.0);
      addSfx(pick("typewriter-burst", "key-press"), t + times.typeAt, 0.35);
      addSfx(pick("whoosh-air", "whoosh"), t + times.diveAt + 0.05, 0.7);
      // a short sting from the previous episode's music (series_open.sting = a mood / bed id; default: its climax cue, else its last cue)
      const mood = s.series_open?.sting ?? (P.music.find((c) => c.mood === "climax") || P.music[P.music.length - 1] || {}).mood;
      const beds = mood ? lib.items.filter((x) => x.type === "bgm" && !x.placeholder && (x.id === mood || x.mood === mood || (x.tags || []).includes(mood))) : [];
      if (mood !== false && beds.length) {
        const item = beds[parseInt(sha(`${P.id}|sting`).slice(0, 6), 16) % beds.length], sd = Math.min(4.5, dur - times.openAt + 1.2);
        const src = musicSting(item, sd, `${P.id}|${s.id}`);
        if (src) { const at0 = t + times.openAt; audio.push(`<audio id="${cid}-sfx${++sfxIdx}" src="${src}" data-start="${at0.toFixed(3)}" data-duration="${sd.toFixed(3)}" data-track-index="${lane(at0, sd)}" data-volume="${(0.55 * (item.gain ?? 1)).toFixed(3)}" data-hf-media-start-basis="local"></audio>`); report.sfx++; }
      } else if (mood !== false) anomalies.push(`${s.id}: series_open sting: no music bed for "${mood}"`);
      report.overlays++;
      continue;
    }
    if (s.layout === "fileopen") {
      // v5 Ep. 1: the case file stays OPEN after the Day 30 cliff — "CASE OPEN · DAY 30" stamp + a tag to Ep. 2
      const pics = plan.shots.filter((x) => (x.layout === "full" || !x.layout) && !x.image && fs.existsSync(path.join(dir, "images", `${x.id}.jpg`)));
      const chosen = [pics[0], pics.find((x) => x.tags?.includes("TWIST")) || pics[Math.floor(pics.length / 2)], pics[pics.length - 1]].filter(Boolean);
      const lastDay = String(F.days || "").split("-").pop().trim() || [...tl.entries].reverse().find((e) => e.day != null)?.day;
      let nextTitle = "Breakout";
      try {
        const other = readJson(path.join(episodeDir(F.other_episode), "episode.json"));
        nextTitle = other.front?.ep_title || nextTitle;
      } catch {}
      const hasPortrait = fs.existsSync(path.join(dir, "images", `${s.id}.jpg`));
      if (!hasPortrait) anomalies.push(`open case file ${s.id}: no portrait (${H2 ? "add a top-level \"portrait\" stage to the last part file, then run stills" : "give the shot a prompt + cast [\"you\"], then run images"})`);
      const stampAt = Math.min(dur - 2.2, 2.0);
      const o = fileClosedCard(`${sid}-fo`, {
        portrait: hasPortrait ? img(s.id) : "",
        photos: chosen.map((x) => img(x.id)),
        lines: [`SUBJECT ..... ${JOB}`, `WORLD ....... ${String(F.world?.name || "").toUpperCase()}`, `STATUS ...... ALIVE · DAY ${lastDay}`],
        label: [],
        kit: Object.fromEntries(["desk", "inside", "stamp", "cover"].map((k) => [k, endingKit(k)])),
      }, t, dur, { closeAt: dur + 10, stampAt, open: { stamp: ["CASE OPEN", `DAY ${lastDay}`], tag: `CONTINUED IN EP. 2 · ${String(nextTitle).toUpperCase()}` } });
      html.push(o.html);
      js.push(o.js);
      addSfx("paper-slide", t + 0.05, 0.8);
      addSfx(pick("paper-rustle", "paper-slide"), t + 0.4, 0.5);
      // owner 2026-10-17: the CASE OPEN stamp is the loudest hit of Ep. 1 — a heavy slam with a low boom, then the
      // narrator says "Case still open." (tts.py mixes it ~0.45 s after the stamp)
      addSfx(pick("file-closed-slam", "stamp-real", "stamp"), t + stampAt - 0.03, 2.4);
      addSfx(pick("impact-low", "hit-cinematic"), t + stampAt, 1.2);
      addSfx(pick("hit-cinematic", "impact-low"), t + stampAt + 0.02, 0.8);
      addSfx("paper-slide", t + stampAt + 0.7, 0.6);
      for (const at of [0.9, 2.3]) addSfx(pick("lamp-flicker", "click-soft"), t + stampAt + at, 0.6);
      report.overlays++;
      continue;
    }
    if (s.layout === "fileclosed") {
      const line = narr.find((e) => s.lines.includes(e.id));
      const stampAt = (line ? L(line.end) - t : 1.0) + 0.08;
      const pics = plan.shots.filter((x) => (x.layout === "full" || !x.layout) && !x.image && fs.existsSync(path.join(dir, "images", `${x.id}.jpg`)));
      const chosen = [pics[0], pics.find((x) => x.tags?.includes("TWIST")) || pics[Math.floor(pics.length / 2)], pics[pics.length - 1]].filter(Boolean);
      const sc = plan.shots.find((x) => x.layout === "scorecard");
      const S = F.scores || {};
      const o = fileClosedCard(`${sid}-fc`, {
        portrait: sc ? img(sc.id) : "",
        photos: chosen.map((x) => img(x.id)),
        lines: [`SUBJECT ..... ${JOB}`, `WORLD ....... ${String(F.world?.name || "").toUpperCase()}`, F.scores ? `VERDICT ..... ${String(S.label || "").toUpperCase()} · ${scoreText(S)}` : `CASE ........ CLOSED · DAY ${String(F.days || "").split("-").pop() || "?"}`], // special (text scorecard, no scores): no "?/10"
        label: [`SUBJECT: ${JOB}`, `WORLD: ${String(F.world?.name || "").toUpperCase()}`, F.scores ? `VERDICT: ${String(S.label || "").toUpperCase()} · ${scoreText(S)}` : "SURVIVAL BY PROFESSION"],
        kit: Object.fromEntries(["desk", "inside", "stamp", "cover"].map((k) => {
          const ext = k === "stamp" || k === "cover" ? "png" : "jpg";
          // the ending kit belongs to the episode's WORLD (each world has its own look)
          const W = String(F.world?.id || "").toUpperCase();
          const src = path.join(CHANNEL_DIR, "style", "ending", W, `${k}.${ext}`);
          if (!fs.existsSync(src)) anomalies.push(`ending kit ${W} missing ${k}.${ext} → node pipeline/ending-assets.mjs --world ${W}`);
          ensureDir(path.join(V, "assets/img/ending"));
          return [k, fs.existsSync(src) ? place(src, `assets/img/ending/${k}.${ext}`) : ""];
        })),
      }, t, dur, { closeAt: Math.max(1.3, stampAt - 0.8), stampAt });
      html.push(o.html);
      js.push(o.js);
      addSfx("paper-slide", t + 0.05, 0.8);
      const closeAt = Math.max(1.3, stampAt - 0.8);
      addSfx(pick("paper-rustle", "paper-slide"), t + 0.4, 0.5);
      addSfx(pick("whoosh-air", "whoosh"), t + closeAt, 0.5);
      addSfx(pick("door-slam", "impact-low"), t + closeAt + 0.55, 0.3);
      // the final beat: the loudest hit of the ending — a heavy stamp slam + a low boom under it
      addSfx(pick("file-closed-slam", "stamp-real", "stamp"), t + stampAt - 0.03, 2.4);
      addSfx(pick("impact-low", "hit-cinematic"), t + stampAt, 1.1);
      for (const at of [0.9, 2.3]) addSfx(pick("lamp-flicker", "click-soft"), t + stampAt + at, 0.7);
      report.overlays++;
      continue;
    }
    if (s.layout === "scorecard") {
      const lines = narr.filter((e) => s.lines.includes(e.id));
      // the time a row fills: the line that names it. H2-E043 (2026-12-04): the regexes were anchored (^trapped …), so a script that reads
      // all three scores in ONE line ("Trapped: five out of ten. Breakout: three … Together: four …") matched only TRAPPED — BREAKOUT /
      // TOGETHER fell back to lines 2 / 3 (unrelated narration, filled 30 s early) and TRAPPED filled last, still empty at a mid-card frame.
      // Now the label is found anywhere in the line (a sentence start: line start or after . ! ? ; :), and several rows in one line fill
      // at their word's place in it (character share of the line's voice time).
      const at = (re, i) => {
        for (const e of lines) {
          const m = re.exec(e.text);
          if (!m) continue;
          const len = Math.max(1, e.text.length), d = Math.max(0, (e.end ?? e.start) - e.start);
          return L(e.start + (m.index / len) * d);
        }
        return L((lines[i] || lines[lines.length - 1]).start);
      };
      const sc = F.scores || {};
      // v5 (Ep. 2): TRAPPED / BREAKOUT / TOGETHER (scores.trapped/breakout/together), after a lead question line;
      // older scripts: ALONE / IN A GROUP / LONG RUN
      const SOS = "(?:^|[.!?;:]\\s+)";
      const SCORE_ROWS = sc.trapped != null || sc.breakout != null
        ? [["TRAPPED", "trapped", new RegExp(SOS + "trapped\\b", "i")], ["BREAKOUT", "breakout", new RegExp(SOS + "break(ing)?\\s*out\\b", "i")], ["TOGETHER", "together", new RegExp(SOS + "together\\b", "i")]]
        : [["ALONE", "alone", new RegExp(SOS + "alone\\b", "i")], ["IN A GROUP", "in_a_group", new RegExp(SOS + "in a group\\b", "i")], ["LONG RUN", "long_run", new RegExp(SOS + "long run\\b", "i")]];
      const LEAD = lines.length && /\?$/.test(lines[0].text.trim()) ? 1 : 0;
      const label = String(sc.label || "").toUpperCase();
      const stampLine = lines.find((e) => label && e.text.toUpperCase().includes(label)) || lines[lines.length - 1];
      // a special episode without scores (H2-SP01): the SCORECARD lines as text, no axes, no stamp
      const TEXT_SC = !!ep.roles?.text_scorecard && !F.scores;
      const firstRowAt = Math.min(...SCORE_ROWS.map(([, , re], k) => at(re, k + LEAD)));
      const summaryLines = !TEXT_SC ? lines
        .filter((e) => !/(^|\s)file closed\.?$/i.test(e.text) && L(e.start) < firstRowAt - 0.15)
        .map((e) => ({ text: e.text, at: L(e.start), end: L(e.end ?? e.start) })) : [];
      const o = scorecard(sid, TEXT_SC ? {
        photo: img(s.id),
        caption: [JOB, String(F.world?.name || "").toUpperCase()],
        job: F.profession?.name || "",
        rows: [],
        stamp: null,
        lines: lines.filter((e) => !/(^|\s)file closed\.?$/i.test(e.text)).map((e) => ({ text: e.text, at: L(e.start) + 0.1 })),
        start: t,
        dur,
      } : {
        photo: img(s.id),
        // two lines on the polaroid (owner 2026-10-20): the job, then the world
        caption: [JOB, String(F.world?.name || "").toUpperCase()],
        job: F.profession?.name || "",
        rows: SCORE_ROWS.map(([label, key, re], k) => ({ label, score: Math.round(sc[key] ?? 0), at: at(re, k + LEAD) + 0.4 })),
        summaryLines,
        stamp: { text: `${label} · ${scoreText(sc)}`, at: L(stampLine.start) + 0.15 },
        start: t,
        dur,
      });
      html.push(o.html);
      js.push(o.js);
      addSfx("paper-slide", t + 0.05, 0.8);
      if (TEXT_SC) { for (const e of lines) addSfx(pick("typewriter-burst", "typing"), L(e.start) + 0.12, 0.35, 0.6); continue; }
      for (const [k, [, key, re]] of SCORE_ROWS.entries()) {
        const rowAt = at(re, k + LEAD) + 0.4;
        const score = Math.round(sc[key] ?? 0);
        for (let c = 0; c < score; c++) addSfx("tick", rowAt + c * 0.09, 0.7);
      }
      addSfx(pick("file-closed-slam", "stamp-real", "stamp"), L(stampLine.start) + 0.3, 1.3);
      addSfx(pick("hit-cinematic", "impact-low"), L(stampLine.start) + 0.33, 0.3);
      continue;
    }
    if (s.layout === "card" || s.layout === "rule") {
      // typographic shot, drawn above
    } else if (s.layout?.startsWith("split")) {
      const panels = (s.panels || []).map((p, k) => `<div class="panel"><img class="kb" src="${img(`${s.id}_p${k + 1}`)}" alt="" data-layout-allow-overflow></div>`).join("");
      html.push(`<div id="${sid}" class="clip shot split" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="0">${panels}</div>`);
      js.push(`tl.fromTo("#${sid} .panel", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.25, stagger: 0.18, ease: "power2.out" }, ${t.toFixed(3)});`);
      js.push(camera(`#${sid} .kb`, "static", t, dur, s.id));
      (s.panels || []).forEach((_, k) => addSfx("whoosh-short", t + k * 0.18, 0.5));
    } else if (s.stage) {
      // Master Take (owner 2026-11-27): consecutive shots sharing one continuous H2Stage mount ONCE as a single <div class="h2shot">
      // spanning the whole take — follower shots (take.idx > 0) skip emitting a duplicate stage DOM while keeping their own SFX / foley / cards.
      if (isTakeFollower(s)) {
        // its own focus fx is drawn inside the master's clip (round 3: a bare overlay div outside any clip stayed in the composition)
      } else {
      let stageDur = dur, renderStage = s.stage;
      if (isTakeMaster(s)) {
        const masterId = s.stage.take.master;
        const takeShots = shots.filter((x) => x.stage && x.stage.take && x.stage.take.master === masterId);
        const takeEnd = Math.max(...takeShots.map((x) => x.end ?? s.end));
        stageDur = Math.max(dur, L(takeEnd) - t);
        renderStage = masterStageForRender(s.stage);
      }
      const fx0 = s.fx ? focusFx(`${sid}-fx`, { x: s.focus?.x ?? 0.5, y: s.focus?.y ?? 0.5, ...s.fx, lines: false }, t, dur) : null;
      // Master Take (round 3): each shot of the take keeps its own focus fx over its own window, all inside the one master clip
      const fxTake = isTakeMaster(s) ? shots.filter((x) => x !== s && x.fx && x.stage && x.stage.take && x.stage.take.master === s.stage.take.master)
        .map((x) => focusFx(`${cid}-${x.id.replace(/_/g, "-")}-fx`, { x: x.focus?.x ?? 0.5, y: x.focus?.y ?? 0.5, ...x.fx, lines: false }, L(x.start), x.end - x.start)) : [];
      const fx = fx0 || fxTake.length ? { html: [fx0, ...fxTake].filter(Boolean).map((q) => q.html).join(""), js: [fx0, ...fxTake].filter(Boolean).map((q) => q.js).join("\n") } : null;
      // a door opening that shows another plate of the same camera (hinge `insidePlate`, H2-E010) needs that plate too
      (renderStage.objects || []).forEach((o) => { if (o.insidePlate) plateImg(o.insidePlate); });
      (renderStage.objects || []).forEach((o) => { if (o.type === "plate_tip" || o.type === "plate_piece") for (const tp of [o.plate, o.cover, o.land]) if (tp) plateImg(tp); }); // H2-E039 pass C: painted falls (source + clean twin)
      (renderStage.objects || []).forEach((o) => { if (o.type === "drag_chain" && o.cover) { const C = typeof o.cover === "string" ? { heap: o.cover } : o.cover, h = C.heap ? ((((PLATE_META ||= loadPlatesMeta(dir, { depth: DEPTH28 }))[renderStage.plate] || {}).kit || {}).heaps || {})[C.heap] : null, tp = C.plate || (h && h.cover); if (tp) plateImg(tp); } }); // H2-E043 pass C: drag_chain `cover` (a heap-free twin)
      (renderStage.objects || []).forEach((o) => { if (o.type === "bigjet" && o.art && o.art.plate) plateImg(o.art.plate); if ((o.type === "fence_burst" || o.type === "evac_slide") && o.cover) plateImg(o.cover); }); // H2-E041 pass B: the painted jet (bigjet `art.plate`), a fence_burst's broken twin
      (renderStage.objects || []).forEach((o) => { if (o.type === "suspension_bridge" && o.cover) plateImg(typeof o.cover === "string" ? o.cover : o.cover.plate); }); // H2-E045 pass B: the bridge's empty-gorge twin
      (renderStage.objects || []).forEach((o) => { if (o.type === "church_bell") { if (o.cover && !Array.isArray(o.cover)) plateImg(typeof o.cover === "string" ? o.cover : o.cover.plate); if (o.art && o.art.plate) plateImg(o.art.plate); } }); // H2-E045 pass D: the bell's twin / art plate
      (renderStage.objects || []).forEach((o) => { for (const v of [o.type === "roof_fold" || o.type === "bunk_gate" ? o.cover : null, o.type === "roof_fold" ? o.settle : null, o.type === "trench_fire" ? o.twin : null, o.type === "brick_breach" ? o.holePlate : null]) if (v) plateImg(typeof v === "string" ? v : v.plate); }); // H2-E044 pass B: set-piece twins
      (renderStage.objects || []).forEach((o) => { if (o.type === "hinge" && o.interior && o.interior.plate) plateImg(o.interior.plate); }); // H2-E037 pass C: hinge `interior.plate`
      (renderStage.objects || []).forEach((o) => { if (o.type === "hinge" && o.twin) plateImg(typeof o.twin === "string" ? o.twin : o.twin.plate); }); // H2-E033 pass 2C: hinge `twin`
      for (const tp of pushTwins(renderStage, (PLATE_META ||= loadPlatesMeta(dir, { depth: DEPTH28 })))) plateImg(tp); // crowd-push pass: a painted pushable's twin (the gap it leaves)
      for (const fp of feedPlates(renderStage)) plateTag(fp); // H2-E032 engine pass 2: the camera-feed scenes' plates (+ painted margin)
      // motion layer (shake, rings, puffs, glow, tint, marks): image marks ride the stage camera, screen marks stay put
      const mv = motionLayer({ ...s, transition: null }, { sid, t, dur: stageDur, prevImg: null, icon: (k) => icon(iconSlug(k)) || "" });
      html.push(`<div id="${sid}" class="clip shot h2shot" data-start="${t.toFixed(3)}" data-duration="${stageDur.toFixed(3)}" data-track-index="0"><div class="sk"><div class="h2cam cam">${plateTag(renderStage.plate)}${[...(renderStage.objects || []).filter((o) => o.type === "plate_fade" || o.type === "cabin_lights" || o.reveal_plate), ...Object.values((renderStage.timelapse && renderStage.timelapse.plates) || {}).filter(Boolean).map((id) => ({ type: "plate_fade", plate: id }))].map((o) => { const tp = (o.type === "plate_fade" || o.type === "cabin_lights") ? o.plate : o.reveal_plate, tx = path.join(dir, "h2", "plates", `${tp}__ext.jpg`); plateImg(tp); if (fs.existsSync(tx)) place(tx, `assets/img/h2/${tp}__ext.jpg`); return ""; }).join("")}<div class="h2tint"></div><svg class="h2svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg"></svg>${mv.camInner}</div><div class="h2flash"></div>${(renderStage.flash || []).map((f, k) => `<div class="h2flashwrap" data-k="${k}" style="position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden;opacity:0;${f.look === "memory" ? "filter:sepia(0.62) saturate(0.55) contrast(0.94) brightness(1.06);" : ""}"><img class="h2flashplate" src="${plateImg(f.plate)}" alt="" data-layout-allow-overflow style="position:absolute;left:-7.5px;top:0;width:1935px;height:1080px;transform-origin:0 0">${f.look === "memory" ? `<div style="position:absolute;inset:0;box-shadow:inset 0 0 260px 90px rgba(40,24,8,0.78), inset 0 0 0 14px rgba(239,230,210,0.85)"></div>` : ""}</div>`).join("")}${fx ? fx.html : ""}${mv.skInner}</div></div>`);
      if (fx) js.push(fx.js);
      js.push(...mv.js);
      for (const c of mv.sfx) addSfx(c.name, c.at, c.vol, c.dur);
      if (FB && FB.grade && FB.g0 != null) { // flashback grade (see FB above): black-and-white, hold, fade to colour
        const g1 = FB.g0 + (FB.grade.hold ?? 4), g2 = g1 + (FB.grade.fade ?? 3);
        if (s.start >= FB.from - 0.01 && s.start < g2) {
          if (s.end > g1) js.push(`tl.fromTo("#${sid}", { filter: "grayscale(1)" }, { filter: "grayscale(0)", duration: ${(g2 - g1).toFixed(3)}, ease: "sine.inOut", immediateRender: true }, ${L(g1).toFixed(3)});`);
          else js.push(`tl.set("#${sid}", { filter: "grayscale(1)" }, ${t.toFixed(3)});`);
        }
      }
      { // H2-E033 engine pass R: a riser that peaks as the recap grade finishes wiping off (stage.transition "recap_wipe")
        const tr = renderStage.transition && (typeof renderStage.transition === "string" ? { type: renderStage.transition } : renderStage.transition);
        if (tr && tr.type === "recap_wipe" && tr.riser !== false) { const end = t + (tr.at ?? 0) + (tr.dur ?? 0.7); addSfx(pick("riser-short", "riser"), Math.max(0, end - 2.2), 0.55, 2.2); }
      }
      h2shots.push({ sel: `#${sid}`, t0: +t.toFixed(3), dur: +stageDur.toFixed(3), g0: +s.start.toFixed(3), shot: { id: s.id, stage: stageForRender(renderStage) } });
      }
    } else if (s.layout === "peephole") {
      html.push(`<div id="${sid}" class="clip shot peep" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="0"><div class="lens"><img class="kb" src="${img(s.id)}" alt="" data-layout-allow-overflow></div><div class="rim"></div></div>`);
      js.push(camera(`#${sid} .kb`, s.camera, t, dur, s.id, s.focus));
    } else {
      const inset = s.layout === "inset" ? `<div class="inset-ring"><img src="${img(`${s.id}_inset`)}" alt=""></div>` : "";
      // shot.fx: spotlight vignette / focus lines on the subject (hooks, fear beats)
      // shot.fx: spotlight vignette closing in on the subject (point = focus.x/y)
      const fx = s.fx ? focusFx(`${sid}-fx`, { x: s.focus?.x ?? 0.5, y: s.focus?.y ?? 0.5, ...s.fx, lines: false }, t, dur) : null;
      // motion layer (lib/motion.mjs): state transition from the previous picture, shake / rings / puffs / flicker /
      // glow / tint, and marks; image marks sit inside .cam so they follow the camera move, screen marks above it
      const k = shots.indexOf(s);
      const prev = k > 0 ? shots[k - 1] : null;
      // transition.from = an explicit earlier picture (the plate this state grew from), else the shot just before
      const prevImg = s.transition?.from ? img(s.transition.from) : prev && (prev.layout === "full" || !prev.layout) && !prev.stage ? img(prev.id) : null;
      // owner 2026-10-17: blending two pictures that contain people shows ghost figures ("echo"). A dissolve / flicker
      // between pictures is kept only when neither picture has anyone in it (sky, truck, lights); otherwise it is a hard
      // cut, and a flicker becomes a light stutter on the new picture. transition.force keeps it anyway.
      let sMv = s;
      const tr0 = typeof s.transition === "string" ? { type: s.transition } : s.transition;
      if (tr0 && tr0.type !== "flash" && !tr0.force) {
        const fromShot = tr0.from ? plan.shots.find((x) => x.id === tr0.from) : prev;
        const peopleIn = (x) => (x?.cast || []).length > 0;
        if (peopleIn(s) || peopleIn(fromShot)) {
          sMv = { ...s, transition: null, motion: tr0.type === "flicker" ? [{ type: "flicker", at: 0, dur: Math.min(1, tr0.dur ?? 0.8), sfx: tr0.sfx }, ...(s.motion || [])] : s.motion };
        }
      }
      const mv = motionLayer(sMv, { sid, t, dur, prevImg, icon: (key) => icon(iconSlug(key)) || "", lum: lumOf(s.image || s.id) });
      html.push(`<div id="${sid}" class="clip shot" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="0"><div class="sk"><div class="cam">${mv.under}<img class="kb" src="${img(s.id)}" alt="" data-layout-allow-overflow>${mv.camInner}</div>${fx ? fx.html : ""}${inset}${mv.skInner}</div></div>`);
      js.push(camera(`#${sid} .cam`, s.camera, t, dur, s.id, s.focus));
      if (fx) js.push(fx.js);
      js.push(...mv.js);
      for (const c of mv.sfx) addSfx(c.name, c.at, c.vol, c.dur);
      if (inset) {
        js.push(`tl.fromTo("#${sid} .inset-ring", { scale: 0 }, { scale: 1, duration: 0.35, ease: "back.out(1.7)" }, ${(t + 0.4).toFixed(3)});`);
        addSfx("pop", t + 0.4, 0.7);
      }
    }
    // planned SFX
    const sceneEnd0 = L(Math.max(...shots.filter((x) => x.scene === s.scene).map((x) => x.end)));
    const inCold = coldCut != null && s.scene === coldScene, sceneEnd = inCold ? Math.min(sceneEnd0, coldCut) : sceneEnd0;
    // 2026-11-30 (H2-E040 32:09): the same cue stacked N times at one moment plays N× louder and clips the segment stem. Older
    // merges stacked the auto cues (auto-sfx.mjs) — an auto cue already placed at this time is played once; any stack is reported.
    for (const e of stackedSfx(s)) anomalies.push(`sfx stacked: ${s.id} ${e.name} ×${e.n} at ${e.at}s — one cue plays ${e.n}× louder (re-run h2-merge, or node pipeline/h2/auto-sfx-repair.mjs ${EP})`);
    const autoOnce = new Set();
    for (const cue of s.sfx || []) {
      const c = typeof cue === "string" ? { name: cue } : cue;
      if (isAutoSfx(c)) { const k = `${c.name}@${Math.round((c.at || 0) * 100)}`; if (autoOnce.has(k)) continue; autoOnce.add(k); }
      const at = t + (c.at || 0);
      if (inCold && at >= coldCut - 0.05) continue; // pass CO: nothing after the freeze but the rewind
      const md = inCold ? Math.min(Number.isFinite(+c.dur) && c.dur != null ? +c.dur : Infinity, coldCut - at) : c.dur;
      const fx = c.recap || s.stage?.look === "recap" ? "recap" : c.radio || c.fx === "radio" ? "radio" : undefined;
      const sp = (c.pan != null || c.dist != null || c.room) ? { pan: +c.pan, dist: +c.dist, room: !!c.room } : null;
      addSfx(c.name, at, c.vol ?? 1, inCold ? (Number.isFinite(md) ? md : undefined) : md, sceneEnd, fx, sp);
    }
    // auto foley: the engine's events of this shot, minus those a planned SFX of the same kind already covers; a stale entry (the
    // stage changed since foley.mjs ran) is left out and reported; `foley: false` on the shot = none
    if (FOLEY && s.stage && s.foley !== false) {
      const fx = FOLEY.shots && FOLEY.shots[s.id];
      if (!fx) foleyStat.missing++;
      else if (fx.sig !== (FOLEY_SIGS && FOLEY_SIGS.get(s.id)) && fx.sig !== foleySig(s, FOLEY_PL)) foleyStat.stale.push(s.id);
      else for (const c of foleyFor(fx.cues, s.sfx, dur, [plan.scenes?.[String(s.scene)]?.ambience].filter(Boolean))) { // weather pass: a rain / wind scene ambience already covers the auto weather beds
        const at = t + c.at;
        if (inCold && at >= coldCut - 0.05) continue;
        const sp = (c.pan != null || c.dist != null || c.room) ? { pan: c.pan, dist: c.dist, room: !!c.room } : null;
        addSfx(c.name, at, c.vol, undefined, undefined, s.stage.look === "recap" ? "recap" : undefined, sp);
        foleyStat.cues++;
      }
    }
    if (s.stage?.look === "cold_open" && s.stage.cold?.in) addSfx(pick("trailer-boom-hit", "hit-cinematic", "impact-low"), t + 0.1, 0.5); // the letterbox opens on a boom
    if (s === coldOut) {
      const hold = typeof s.stage.cold.out === "object" && s.stage.cold.out.hold != null ? +s.stage.cold.out.hold : 0.3;
      addSfx(pick("hit-cinematic", "trailer-boom-hit", "impact-low"), coldCut, 0.55); // the freeze
      // the rewind runs to the cold scene's END (pass CO b: reversed pieces after the freeze shot); a real tape-rewind whirr (owner 2026-11-20:
      // the old scrub "did not sound like a tape") — owner 2026-11-21: THE standard rewind is rewind-std (ref & docs/sfx/Rewind - Sound
      // Effect.mp3, 2.69 s, library `fit`: stretched up to ×1.25 to the rewind's length); vhs-tape-rewind-3 only as a fallback
      const rwEnd = L(Math.max(...shots.filter((x) => x.scene === coldScene).map((x) => x.end)));
      addSfx(pick("rewind-std", "vhs-tape-rewind-3","vhs-tape-rewind-2", "vcr-scrub-rewind", "rewind-sweep", "whoosh-air"), coldCut + hold, 1.4, Math.max(0.3, rwEnd - coldCut - hold)); // loud: no voice over the rewind (owner wants the tape to read)
    }
    if (s === coldFlash) { // pass D2: the arc goes — a crackle on the stutters, the boom on the blow-out, then a ringing tone into the white card
      const fAt = t + cflT;
      if (cfl.pre !== false) addSfx(pick("electric-arc-crackle", "arc-crackle", "fol-arc-flash-boom-1"), Math.max(t, fAt - 0.22), 0.5, 0.3);
      addSfx(pick("arc-flash-boom", "fol-arc-flash-boom-1", "quarry-blast-boom", "city-boom-roll", "hit-cinematic"), fAt, 1.1);
      addSfx(pick("ear-ring", "ear-ring-tinnitus", "ears-ringing-after-fight"), fAt + 0.12, 0.42, 3.0);
    }
    // chapter card
    if (s.chapter) {
      const bar = tl.entries.find((e) => e.kind === "bar" && e.segment === n);
      const cardDur = Math.max(1.4, Math.min(CFG.edit.chapter_card_s, (bar ? bar.start : s.start + 2) - s.start + 0.1));
      const o = chapterCard(`${sid}-chap`, `THE ${JOB}`, s.chapter, t, cardDur);
      html.push(o.html);
      js.push(o.js);
      addSfx("whoosh-air", t, 0.45);
      addSfx(pick("hit-cinematic", "impact-low"), t + 0.08, 0.45);
      report.overlays++;
    }
    // day card (v5): the first scene of a new day opens on "DAY N", then the situation bar types in
    let dayShift = 0;
    if (s.day_card) {
      const kickEarlier = s.day_card.earlier ? (s.day_card.card || ep.front?.cold_open?.card || s.day_card.earlier) : null;
      const o = dayCard(`${sid}-day`, s.day_card.day, t, Math.min(dur, s.day_card.dur + 0.2), FB && FB.label && s.day_card.day === FB.day ? FB.label : null, kickEarlier, s.day_card.earlier && coldFlash ? { flash: true, aspect: coldFlash.stage.cold.aspect, dissolve: cfl.dissolve } : null); // pass D2: on white, dissolving into the shot
      html.push(o.html);
      js.push(o.js);
      if (s.day_card.earlier) {
        // after the cold open (owner 2026-11-18): "30 DAYS EARLIER" types in on black, then DAY 0 slams — a rewind sweep, then the hit
        if (!coldOut && !coldFlash) addSfx(pick("rewind-sweep", "riser-reverse", "whoosh-air"), t, 0.45, 1.2); // pass CO: the cold open's last shot already ran backwards
        addSfx(pick("typewriter-burst", "typing"), t + 0.15, 0.5, 0.7);
        addSfx(pick("hit-cinematic", "impact-low"), t + o.slamAt, 0.5);
      } else {
        addSfx("whoosh-air", t, 0.4);
        addSfx(pick("hit-cinematic", "impact-low"), t + 0.06, 0.4);
      }
      dayShift = s.day_card.dur;
      report.overlays++;
    }
    // opening frame F4 (Writing Rules v5.33, H2-E030 v06 2026-11-20): the "> EXHIBIT" scene shows no Situation Bar — an "EXHIBIT 1" stamp
    // slams onto its first shot and stays through the [EXHIBIT] lines (the insert itself is the part plan's stage, e.g. phone_ui)
    const exBar = s.bar ? tl.entries.find((e) => e.kind === "bar" && e.exhibit && e.text === s.bar && e.segment === n) : null;
    if (exBar) { // s.bar sits on the scene's first shot only: the stamp spans every shot of that scene
      const exEnd = L(Math.max(...shots.filter((x) => x.scene === s.scene).map((x) => x.end)));
      const o = exhibitStamp(`${sid}-exst`, "EXHIBIT 1", t, Math.max(1.5, exEnd - t), Math.min(0.45, Math.max(0.2, dur / 3)));
      html.push(o.html);
      js.push(o.js);
      addSfx(pick("stamp-real", "stamp", "file-closed-slam"), t + o.slamAt - 0.03, 1.15);
      addSfx(pick("impact-low", "hit-cinematic"), t + o.slamAt, 0.45);
      report.overlays++;
    }
    // situation bar
    // special episodes (H2-SP01, README 2026-11-19): the opening MEMORY flash ("TIME UNKNOWN") shows no Situation Bar
    if (s.bar && !exBar && !tl.entries.some((e) => e.kind === "bar" && e.text === s.bar && e.segment === n && e.hide)) {
      const bar = tl.entries.find((e) => e.kind === "bar" && e.text === s.bar && e.segment === n);
      let bt = L(bar ? bar.start : s.start) + 0.1 + dayShift;
      for (const [w0, w1] of dgWindows) if (bt >= w0 - 0.2 && bt < w1) bt = w1 + 0.1;
      // a scene that opens on a full-screen data card: the bar types in over the first picture after the card
      if (s.layout === "card" && L(s.end) + 0.1 < S1 - S0 - 2.2) bt = Math.max(bt, L(s.end) + 0.1);
      { const tr = s.stage?.transition && (typeof s.stage.transition === "string" ? { type: s.stage.transition } : s.stage.transition); if (tr && tr.type === "recap_wipe") bt = Math.max(bt, t + (tr.at ?? 0) + (tr.dur ?? 0.7) + 0.05); } // H2-E033 R: the bar after the recap grade has gone
      const bdur = Math.min(4.6, Math.max(L(s.end) - bt, 0) + (shots.indexOf(s) + 1 < shots.length ? 3 : 0));
      const o = sitbar(`${sid}-bar`, barLabel(s.bar), bt, Math.max(2.2, Math.min(bdur, S1 - S0 - bt)));
      textLayer.push({ kind: "bar", id: `${sid}-bar`, text: barLabel(s.bar), start: +(S0 + bt).toFixed(3), dur: +Math.max(2.2, Math.min(bdur, S1 - S0 - bt)).toFixed(3) });
      html.push(o.html);
      js.push(o.js);
      addSfx(pick("typewriter-burst", "typing"), bt + 0.2, 0.55, Math.min(1.5, 0.032 * s.bar.length + 0.2));
      report.overlays++;
    }
    // H2-SP01 machine HUD (owner 2026-11-19, sparse): a shot's stage.hud — Nine's readout over the picture (overlays.machineHud)
    // H2-SP01 v13: an "@ HUD · LABEL: value · …" line = shot.hud_card; the readout comes
    // straight from the card (white display: weapons list, turning body outline, POWER → the gauge, damage words → red warnings, the rest → log lines)
    // the card's derived fields fill in what a planner-written stage.hud leaves out (the planner's fields win)
    if (s.hud_card) s.stage = { ...(s.stage || {}), hud: { ...hudFromCard(s.hud_card, s.id), ...((s.stage && s.stage.hud) || {}) } };
    // Master Take (round 3): the take's stage (and its stage.hud) is shared — the HUD boots once on the master and runs to the end of the
    // take; a follower draws its own only when its own @ HUD card changes the readout
    if (s.stage && s.stage.hud && (!isTakeFollower(s) || s.hud_card)) {
      let hudSpan = dur;
      if (isTakeMaster(s) || isTakeFollower(s)) { // run on through the take's next shots until one brings its own @ HUD card
        const mates = shots.filter((x) => x.stage && x.stage.take && x.stage.take.master === s.stage.take.master && x.start > s.start).sort((p, q) => p.start - q.start);
        let end = s.end; for (const x of mates) { if (x.hud_card) break; end = x.end ?? end; }
        hudSpan = Math.max(dur, L(end) - t);
      }
      const hd = s.stage.hud, ha = Math.max(0, +hd.at || 0), hdur = Math.max(1.2, Math.min(hudSpan - ha, hd.dur != null ? +hd.dur : hudSpan - ha));
      const o = machineHud(`${sid}-hud`, hd, t + ha, hdur);
      html.push(o.html); js.push(o.js);
      textLayer.push({ kind: "hud", id: `${sid}-hud`, text: [...(hd.warn || []), ...(hd.log || [])].join(" | ") || "hud", start: +(S0 + t + ha).toFixed(3), dur: +hdur.toFixed(3) });
      if (o.bootDur) addSfx(pick("hud-boot", "riser-reverse", "whoosh-air"), t + ha, 0.4, o.bootDur);
      addSfx(pick("hud-blip", "keycard-beep", "click-soft"), t + ha + o.bootDur + 0.05, 0.35);
      if ((hd.warn || []).length) addSfx(pick("hud-warning", "keycard-beep", "click-soft"), t + ha + o.bootDur + 0.9, 0.35);
      report.overlays++;
    }
    // per-line overlays: FILE NOTE fact tab (only lines with shots.json → facts), LESSON strip
    // a line cut into several shots (sh_x_1, sh_x_2) gets its overlays once, on the first shot
    for (const e of narr.filter((x) => s.lines.includes(x.id) && !lineOverlaysDone.has(x.id))) {
      lineOverlaysDone.add(e.id);
      const fact = V5 ? null : plan.facts?.[e.id];
      // code-drawn explainer diagram on a [JOB:*] line (lib/diagram.mjs): a page over every shot of the line,
      // the FILE NOTE tab (the fact) stays on top of it
      const dgSpec = plan.diagrams?.[e.id];
      if (dgSpec) {
        // owner 2026-10-17: the page lives INSIDE the line's own shot (it slides over the picture and away again), never
        // over other shots — a covered shot flashing up for a frame when the page left read as a lost scene
        const cover = shots.filter((x) => x.lines.includes(e.id));
        const p0 = L(Math.min(...cover.map((x) => x.start))) + 0.3, p1 = L(Math.max(...cover.map((x) => x.end))) - 0.25;
        const jobNo = (plan.diagrams ? Object.keys(plan.diagrams) : []).sort((a, b) => tl.entries.findIndex((x) => x.id === a) - tl.entries.findIndex((x) => x.id === b)).indexOf(e.id) + 1;
        const factObj = typeof plan.facts?.[e.id] === "string" ? { title: plan.facts[e.id] } : plan.facts?.[e.id];
        const o = diagramCard(`${sid}-dg-${e.id}`, { job: JOB, no: jobNo, ...dgSpec, fact: dgSpec.fact || factObj }, p0, Math.max(1.5, p1 - p0), (k) => icon(iconSlug(k)) || "", (k) => diagramArt(k), { desk: endingKit("desk"), inside: endingKit("inside") });
        html.push(o.html);
        js.push(o.js);
        for (const c of o.sfx) addSfx(c.name, c.at, c.vol);
        report.overlays++;
      }
      const fnPage = H2_FN.pages?.[e.id];
      if (fact && fnPage) {
        // H2: the fact becomes a full case-file page over every shot of its line (design A)
        const cover = shots.filter((x) => x.lines.includes(e.id));
        const p0 = L(Math.min(...cover.map((x) => x.start))), p1 = L(Math.max(...cover.map((x) => x.end)));
        const o = fileNotePage(`${sid}-fnp-${e.id}`, fnPage, p0, p1 - p0, { desk: endingKit("desk"), inside: endingKit("inside") }, insertImg(fnPage.ill));
        html.push(o.html);
        js.push(o.js);
        h2cardsUsed = true;
        addSfx("paper-slide", p0, 0.8);
        addSfx(pick("paper-rustle", "paper-slide"), p0 + 0.32, 0.45);
        o.rowTimes.forEach((rt) => addSfx("tick", rt, 0.5));
        addSfx(pick("stamp-real", "stamp", "file-closed-slam"), o.stampAt + 0.17, 1.0);
        report.overlays++;
      } else if (fact && plan.diagrams?.[e.id]?.layout === "file") {
        // the case-file diagram page already carries this FILE NOTE
      } else if (fact) {
        const fDur = Math.min(Math.max(3.6, e.end - e.start + 1.2), S1 - S0 - L(e.start) + 0.1);
        const fo = typeof fact === "string" ? { title: fact } : fact;
        const o = fileNoteCard(`${sid}-fn-${e.id}`, L(e.start) - 0.1, fDur, fo, { job: JOB, kit: { inside: endingKit("inside") }, sketch: fo.sketch ? diagramArt(fo.sketch) : "" });
        textLayer.push({ kind: "fact", id: `${sid}-fn-${e.id}`, text: typeof fact === "string" ? fact : fact.title, start: +(e.start - 0.1).toFixed(3), dur: +Math.min(Math.max(3.2, e.end - e.start + 0.4), S1 - S0 - L(e.start) + 0.1).toFixed(3) });
        html.push(o.html);
        js.push(o.js);
        addSfx("paper-slide", L(e.start) - 0.1, 0.7);
        report.overlays++;
      }
      if (e.tags.includes("LESSON")) {
        const o = lessonStrip(`${sid}-ls-${e.id}`, LESSON_LABEL[n] || "LESSON", e.text, L(e.start) - 0.05, Math.min(e.end - e.start + 0.9, S1 - S0 - L(e.start) + 0.05));
        textLayer.push({ kind: "lesson", id: `${sid}-ls-${e.id}`, text: LESSON_LABEL[n] || "LESSON", start: +(e.start - 0.05).toFixed(3), dur: +Math.min(e.end - e.start + 0.9, S1 - S0 - L(e.start) + 0.05).toFixed(3) });
        html.push(o.html);
        js.push(o.js);
        addSfx("paper-slide", L(e.start) - 0.05, 0.6);
        report.overlays++;
      }
    }
  }

  // continuous timers across shots (shots.json → timers [{ id, label, keys: [{ line, at?, value }], hold? }]; owner 2026-10-19)
  for (const tm of plan.timers || []) {
    const keys = (tm.keys || []).map((k) => {
      const e = tl.entries.find((x) => x.id === k.line);
      return e && e.segment === n ? { t: L(e.start) + (k.at || 0), v: k.value } : null;
    }).filter(Boolean);
    if (keys.length < 2) continue;
    const hide = shots.filter((x) => x.layout && x.layout !== "full").map((x) => [L(x.start), L(x.end)]);
    // style "bar" (default, owner 2026-10-19: slim bottom progress bar) or "clock" (big mm:ss card)
    const o = (tm.style === "clock" ? timerLayer : timerBar)(`${cid}-tm-${tm.id || "t"}`, { label: tm.label, keys, hold: tm.hold ?? 1.6, hide, onText: tm.on || "ON" });
    html.push(o.html);
    js.push(...o.js);
    for (const c of o.sfx || []) addSfx(c.name, c.at, c.vol);
    report.overlays++;
  }

  const file = `<!doctype html>
<html lang="en">
  <head><meta charset="UTF-8" /><title>${EP} · segment ${n}</title></head>
  <body>
    <template id="${cid}-template">
      <style>
${SEGMENT_CSS.replace(/#root/g, `#${cid}`)}${MOTION_CSS}${DIAGRAM_CSS}${h2shots.length ? H2_CSS : ""}${h2cardsUsed ? H2CARDS_CSS : ""}
      </style>
      <div id="${cid}" data-composition-id="${cid}" data-width="${CFG.video.width}" data-height="${CFG.video.height}" data-duration="${(S1 - S0).toFixed(3)}">
${html.map((h) => "        " + h).join("\n")}${h2shots.length ? "\n        " + H2_FONTLOAD : ""}
${audio.map((h) => "        " + h).join("\n")}
      </div>
      <script>
        const tl = gsap.timeline({ paused: true });
${js.join("\n").replace(/^/gm, "        ")}${h2shots.length ? `\n        H2Stage.segment(tl, "#${cid}", ${JSON.stringify(h2shots)});` : ""}
        window.__timelines["${cid}"] = tl;
      </script>
    </template>
  </body>
</html>
`;
  fs.writeFileSync(path.join(V, "compositions", `${cid}.html`), file);
  hosts.push({ cid, start: S0, dur: S1 - S0, n });
}

// ---------- music beds ----------
const music = { ...bgmMap.default, ...(plan.music || {}) };
const bgmItems = lib.items.filter((x) => x.type === "bgm");
/** All beds tied for the best match (variants of one mood), best source first. */
function pickBgm(want) {
  if (!want) return [];
  const direct = bgmItems.find((x) => x.id === want);
  if (direct) return [direct];
  const tags = String(want).split(/[,\s]+/);
  const real = bgmItems.filter((x) => !x.placeholder);
  const pool = real.some((x) => tags.some((t) => x.mood === t || x.tags.includes(t))) ? real : bgmItems;
  const scored = pool
    .map((x) => ({ x, s: (x.mood === tags[0] ? 2 : 0) + tags.filter((t) => x.tags.includes(t)).length }))
    .filter((o) => o.s > 0)
    .sort((a, b) => b.s - a.s);
  if (!scored.length) return [];
  // variants = same mood as the best match only (never mix moods inside one bed)
  const top = scored[0].x;
  const same = scored.filter((o) => (top.mood ? o.x.mood === top.mood : o.x === top)).map((o) => o.x);
  // Full tracks (user library / Music API) beat 30 s generated loops of the same mood.
  const tracks = same.filter((x) => !x.loop);
  const cands = tracks.length ? tracks : same;
  // beds marked down (heavy in the speech band) only when nothing cleaner exists
  const best = Math.max(...cands.map((x) => x.gain ?? 1));
  return cands.filter((x) => (x.gain ?? 1) === best);
}
const XF = 1.5;
const bgmTags = [];
const voiceIntervals = narr.map((e) => [e.start - 0.25, e.end + 0.25]);
function bgmLane(cueStart, cueDur, gain = 1) {
  // per-track gain from the library (beds heavy in the speech band sit lower)
  const base = CFG.audio.bgm_volume_under_voice * gain, open = CFG.audio.bgm_volume_open * gain;
  const pts = [{ t: 0, v: 0 }, { t: Math.min(XF, cueDur / 3), v: base }];
  // raise the bed in every gap ≥ 1.2s between voice lines (chapter cards, pauses)
  const gaps = [];
  for (let i = 0; i + 1 < voiceIntervals.length; i++) {
    const a = voiceIntervals[i][1], b = voiceIntervals[i + 1][0];
    if (b - a >= 1.2) gaps.push([a, b]);
  }
  for (const [a, b] of gaps) {
    const ta = a - cueStart, tb = b - cueStart;
    if (ta <= XF || tb >= cueDur - XF) continue;
    pts.push({ t: +ta.toFixed(3), v: base }, { t: +(ta + 0.35).toFixed(3), v: open }, { t: +(tb - 0.35).toFixed(3), v: open }, { t: +tb.toFixed(3), v: base });
  }
  const lastVoice = voiceIntervals[voiceIntervals.length - 1][1] - cueStart;
  if (lastVoice < cueDur - 2) pts.push({ t: +Math.max(0, lastVoice).toFixed(3), v: base }, { t: +(lastVoice + 0.6).toFixed(3), v: open });
  pts.push({ t: +(cueDur - XF).toFixed(3), v: pts[pts.length - 1].v }, { t: +cueDur.toFixed(3), v: 0 });
  pts.sort((a, b) => a.t - b.t);
  return JSON.stringify({ version: 1, lanes: [{ target: "volume", points: pts }] });
}
let bgmIdx = 0;
// Music is an accent, not wallpaper: shots.json → music_cues [{from, to, mood, vol?, lead?, tail?}] places a
// bed only over the lines that need emotion. Without cues, the legacy per-segment map applies.
const beds = [];
if (Array.isArray(plan.music_cues)) {
  const at = Object.fromEntries(tl.entries.map((e) => [e.id, e]));
  // a cue may name a SHOT id (H2 part files, merged before 2026-11-16): from = its first line, to = its last
  const shotLines = Object.fromEntries((plan.shots || []).map((t) => [t.id, t.lines || []]));
  const lineOf = (id, last) => at[id] || (shotLines[id]?.length ? at[shotLines[id][last ? shotLines[id].length - 1 : 0]] : undefined);
  plan.music_cues.forEach((c, k) => {
    const a = lineOf(c.from, false), b = lineOf(c.to || c.from, true);
    if (!a || !b) return anomalies.push(`music cue ${k + 1}: unknown line ${!a ? c.from : c.to}`);
    const cueStart = Math.max(0, a.start - (c.lead ?? 1.0));
    beds.push({ key: `cue${k + 1}`, seed: `${EP}cue${k}`, cueStart, cueDur: Math.min(tl.duration - cueStart, (b.end ?? b.start) + (c.tail ?? 3.0) - cueStart), want: c.mood, gain: c.vol ?? 1, fadeIn: c.fade_in, fadeOut: c.fade_out, offset: c.offset }); // pass CO: fade_in / fade_out (s, default 1.5) + offset (s into the track) — the cold open's hard stop
  });
} else
  for (const h of hosts) if (music[String(h.n)]) beds.push({ key: `seg${h.n}`, seed: EP + h.n, cueStart: Math.max(0, h.start - XF / 2), cueDur: Math.min(tl.duration - Math.max(0, h.start - XF / 2), h.dur + XF), want: music[String(h.n)], gain: 1 });
for (const bd of beds) {
  const variants = pickBgm(bd.want);
  // rotate which variant leads, so neighbouring beds/episodes do not open on the same loop
  const lead = Math.floor(rand(bd.seed, 5) * variants.length);
  const ordered = variants.slice(lead).concat(variants.slice(0, lead));
  // owner 2026-10-19: music must never audibly loop — prefer a composed track at least as long as the cue
  const item = ordered.find((x) => !x.loop && !x.placeholder && x.duration >= bd.cueDur) || ordered.find((x) => !x.loop && !x.placeholder) || ordered[0];
  if (item && item.duration < bd.cueDur) anomalies.push(`music ${bd.key}: "${item.id}" (${Math.round(item.duration)} s) is shorter than the ${Math.round(bd.cueDur)} s cue — it will repeat; add a longer ${bd.want} track (audio-lib.mjs lyria)`);
  const loopVariants = ordered.filter((x) => x.loop);
  if (!item) {
    anomalies.push(`no music bed for ${bd.key} (wanted "${bd.want}")`);
    continue;
  }
  const { cueStart, cueDur } = bd;
  const offset = bd.offset != null ? Math.max(0, +bd.offset) : item.loop ? Math.floor(rand(bd.seed, 3) * Math.max(0, item.duration - 20)) : 0;
  const out = `assets/bgm/${bd.key}_${item.id}${loopVariants.length > 1 ? `_x${loopVariants.length}` : ""}.wav`;
  const srcFile = path.join(CHANNEL_DIR, "audio", item.file);
  const fIn = bd.fadeIn ?? XF, fOut = bd.fadeOut ?? XF;
  const fades = `afade=t=in:d=${Math.max(0.01, fIn)},afade=t=out:st=${(cueDur - Math.max(0.01, fOut)).toFixed(3)}:d=${Math.max(0.01, fOut)}`;
  let ffArgs;
  if (item.loop && loopVariants.length > 1 && item.duration < cueDur) {
    // Several loop variants of one mood: alternate A, B, A, B… with 2 s crossfades so a 30 s loop
    // does not repeat identically for minutes.
    const XC = 2;
    const n = Math.ceil((cueDur - XC) / (item.duration - XC)) + 1;
    const files = Array.from({ length: n }, (_, k) => path.join(CHANNEL_DIR, "audio", loopVariants[k % loopVariants.length].file));
    let chain = "", lastLbl = "[0:a]";
    for (let k = 1; k < n; k++) {
      chain += `${lastLbl}[${k}:a]acrossfade=d=${XC}:c1=qsin:c2=qsin[x${k}];`;
      lastLbl = `[x${k}]`;
    }
    ffArgs = [...files.flatMap((f) => ["-i", f]), "-filter_complex", `${chain}${lastLbl}atrim=0:${cueDur.toFixed(3)},${fades}[out]`, "-map", "[out]"];
  } else if (item.loop || item.duration >= cueDur) {
    ffArgs = ["-stream_loop", "-1", "-ss", String(offset), "-i", srcFile, "-t", cueDur.toFixed(3), "-af", fades];
  } else {
    // A composed track is not loop-seamless: chain copies with a 4 s crossfade instead of a hard seam.
    const XC = 4;
    const copies = Math.ceil((cueDur - XC) / (item.duration - XC)) + 1;
    const inputs = Array.from({ length: copies }, () => ["-i", srcFile]).flat();
    let chain = "", lastLbl = "[0:a]";
    for (let k = 1; k < copies; k++) {
      chain += `${lastLbl}[${k}:a]acrossfade=d=${XC}:c1=tri:c2=tri[x${k}];`;
      lastLbl = `[x${k}]`;
    }
    ffArgs = [...inputs, "-filter_complex", `${chain}${lastLbl}atrim=0:${cueDur.toFixed(3)},${fades}[out]`, "-map", "[out]"];
  }
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...ffArgs, "-ar", "48000", "-ac", "2", path.join(V, out)], { encoding: "utf8" });
  if (r.status !== 0) {
    anomalies.push(`bgm render failed ${bd.key}: ${r.stderr.slice(0, 200)}`);
    continue;
  }
  bgmTags.push(`    <audio id="bgm-${bd.key}" src="${out}" data-start="${cueStart.toFixed(3)}" data-duration="${cueDur.toFixed(3)}" data-track-index="${11 + (bgmIdx++ % 2)}" data-volume="1" data-automation='${bgmLane(cueStart, cueDur, (item.gain ?? 1) * bd.gain)}'></audio>`);
  if (item.placeholder) anomalies.push(`${bd.key} uses placeholder music "${item.id}"`);
}

// ---------- index.html ----------
const total = tl.duration;
const gsapLocal = path.join(CHANNEL_DIR, "vendor", "gsap.min.js");
const GSAP_SRC = fs.existsSync(gsapLocal) ? place(gsapLocal, "assets/vendor/gsap.min.js") : "https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js";
const index = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${CFG.video.width}, height=${CFG.video.height}" />
    <title>${escapeHtml(EP)} · ${escapeHtml(F.title || "")}</title>
    <script src="${GSAP_SRC}"></script>${H2_HEAD}
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${CFG.video.width}px; height: ${CFG.video.height}px; overflow: hidden; background: #000; }
      #main { position: relative; width: 100%; height: 100%; overflow: hidden; background: #000; }
      .fade { position: absolute; inset: 0; background: #000; pointer-events: none; }
      /* fonts used inside the sub-compositions: declared here too so the compiler resolves them for every segment */
      .fontload { position: absolute; left: -9999px; top: 0; opacity: 0; }
      .fontload .g { font-family: "League Gothic", sans-serif; } .fontload .m { font-family: "IBM Plex Mono", monospace; font-weight: 700; } .fontload .i { font-family: "Inter", sans-serif; font-weight: 700; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${total.toFixed(3)}" data-width="${CFG.video.width}" data-height="${CFG.video.height}" data-fps="${CFG.video.fps}">
${hosts.map((h) => `      <div id="host-${h.cid}" data-composition-id="${h.cid}" data-composition-src="compositions/${h.cid}.html" data-start="${h.start.toFixed(3)}" data-duration="${h.dur.toFixed(3)}" data-track-index="0" data-width="${CFG.video.width}" data-height="${CFG.video.height}"></div>`).join("\n")}
      <div class="fontload" aria-hidden="true"><span class="g">Aa</span><span class="m">Aa</span><span class="i">Aa</span></div>
      <div id="fade-in" class="clip fade" data-start="0" data-duration="0.6" data-track-index="9"></div>
      <div id="fade-out" class="clip fade" data-start="${(total - END_FADE).toFixed(3)}" data-duration="${END_FADE.toFixed(3)}" data-track-index="9"></div>
      <audio id="narration" src="assets/audio/narration.wav" data-start="0" data-duration="${total.toFixed(3)}" data-track-index="10" data-volume="1"></audio>
${bgmTags.join("\n")}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.fromTo("#fade-in", { opacity: 1 }, { opacity: 0, duration: 0.6, ease: "none" }, 0);
      tl.fromTo("#fade-out", { opacity: 0 }, { opacity: 1, duration: ${(END_FADE - 0.2).toFixed(3)}, ease: "sine.in" }, ${(total - END_FADE).toFixed(3)});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
fs.writeFileSync(path.join(V, "index.html"), index);

if (!fs.existsSync(path.join(V, "hyperframes.json")))
  writeJson(path.join(V, "hyperframes.json"), { $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", registry: "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, media: { autoProxy: true } });
if (!fs.existsSync(path.join(V, "package.json")))
  writeJson(path.join(V, "package.json"), { name: `${EP.toLowerCase()}-video`, private: true, type: "module", scripts: { dev: `npx --yes ${HF_RENDER} preview`, check: `npx --yes ${HF_RENDER} check`, render: `npx --yes ${HF_RENDER} render` } });

// ---------- text-free twin for Shorts (H1 and H2: owner 2026-10-17, Shorts set the text in the 9:16 bands) ----------
// video_clean/ = the same project with the text layer hidden (assets hard-linked, so it costs no disk);
// `render.mjs --clean` renders it to renders/<EP>_clean.mp4 and shorts.mjs sets textLayer in the 9:16 bands.
writeJson(path.join(V, "text_layer.json"), { note: "times in seconds of the long video", items: textLayer });
// H2: run.mjs makes the twin after premix + ducking (the twin must carry the premixed stems, else ENAMETOOLONG)
if (!H2) cleanTwin(dir);

if (FOLEY) { report.foley = foleyStat.cues; if (foleyStat.stale.length || foleyStat.missing) anomalies.push(`foley: ${foleyStat.stale.length} stale shot(s)${foleyStat.stale.length ? ` (${foleyStat.stale.slice(0, 6).join(", ")}${foleyStat.stale.length > 6 ? " …" : ""})` : ""} and ${foleyStat.missing} without an entry left silent → node pipeline/h2/foley.mjs ${dir}`); }
else if (foleyOn(dir)) anomalies.push(`foley: cast.json takes foley but h2/foley.json is missing → node pipeline/h2/foley.mjs ${dir}`);
writeJson(path.join(dir, "build_report.json"), { built_at: new Date().toISOString(), duration_s: total, ...report, segments: hosts.map((h) => ({ n: h.n, start: +h.start.toFixed(2), dur: +h.dur.toFixed(2) })), anomalies });
log(`built ${path.relative(dir, V)}: ${report.shots} shots, ${report.overlays} overlays, ${report.sfx} sfx cues${FOLEY ? ` (${foleyStat.cues} auto foley)` : ""}, ${bgmTags.length} music beds, ${(total / 60).toFixed(2)} min`);
if (anomalies.length) for (const a of anomalies) log(`  ! ${a}`);
