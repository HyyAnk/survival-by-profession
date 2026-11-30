// Pre-mix every segment's SFX + ambience into one stem (works for H1 and H2 builds).
//   node pipeline/premix.mjs <episode dir>        (after build.mjs, before render)
// Why: HyperFrames mixes all <audio> clips in ONE ffmpeg call; with hundreds of SFX cues the command line passes
// the Windows limit (render fails with "spawn ENAMETOOLONG"). Each compositions/segN.html loses its <audio> tags,
// video/assets/audio/segN_fx.wav holds their exact mix (same start, length, volume), and index.html plays that stem.
// Narration and music beds (with their automation lanes) stay as they are. Re-running build.mjs restores the tags.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { episodeDir, ensureDir, log } from "./lib/common.mjs";
import { spatialFilter } from "./h2/foley-lib.mjs";

const dir = episodeDir(process.argv[2]);
const V = path.join(dir, "video");
const indexP = path.join(V, "index.html");
let index = fs.readFileSync(indexP, "utf8");
const attr = (tag, k) => (tag.match(new RegExp(`\\s${k}="([^"]*)"`)) || [])[1];
ensureDir(path.join(V, "assets", "audio"));
const stems = [], clips = [];
for (const f of fs.readdirSync(path.join(V, "compositions")).filter((x) => /^seg\d+\.html$/.test(x)).sort()) {
  const cid = f.replace(".html", "");
  const P = path.join(V, "compositions", f);
  let html = fs.readFileSync(P, "utf8");
  const tags = html.match(/<audio\b[^>]*><\/audio>/g) || [];
  if (!tags.length) continue;
  const host = index.match(new RegExp(`<div id="host-${cid}"[^>]*>`));
  if (!host) throw new Error(`no host for ${cid} in index.html`);
  const segStart = parseFloat(attr(host[0], "data-start")), segDur = parseFloat(attr(host[0], "data-duration"));
  const lines = [], labels = [];
  tags.forEach((tag, i) => {
    if (/data-automation=/.test(tag)) throw new Error(`${cid}: audio with automation is not supported by premix (${attr(tag, "id")})`);
    const src = attr(tag, "src"), st = parseFloat(attr(tag, "data-start") || "0"), d = parseFloat(attr(tag, "data-duration") || "0");
    const vol = parseFloat(attr(tag, "data-volume") ?? "1"), ms = Math.max(0, Math.round(st * 1000));
    if (!src || d <= 0) return;
    const sp = spatialFilter({ pan: parseFloat(attr(tag, "data-pan") || "0"), dist: parseFloat(attr(tag, "data-dist") || "0"), room: attr(tag, "data-room") === "1" });
    lines.push(`amovie=${src.replace(/\\/g, "/")},aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${d.toFixed(3)},asetpts=PTS-STARTPTS${sp ? `,${sp}` : ""},volume=${vol.toFixed(4)},adelay=${ms}|${ms}[a${i}];`);
    labels.push(`[a${i}]`);
  });
  lines.push(`${labels.join("")}amix=inputs=${labels.length}:normalize=0:dropout_transition=0,apad,atrim=0:${segDur.toFixed(3)}[out]`);
  const script = path.join(V, "assets", "audio", `${cid}_fx.ffgraph`);
  fs.writeFileSync(script, lines.join("\n"));
  const out = `assets/audio/${cid}_fx.wav`;
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-/filter_complex", path.relative(V, script), "-map", "[out]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_f32le", out], { cwd: V, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${cid} premix failed: ${(r.stderr || "").slice(-400)}`);
  // 2026-11-30 (H2-E040 32:09, seg6 +15.5 dBFS): the render clamps every sample past full scale, so a stem over 0 dBFS = a
  // distorted burst in the final. Report it (build_report anomaly → h2-gate BLOCK `build:CLIP`); the fix is the cue levels.
  const pk = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", out, "-af", "astats=measure_overall=Peak_level:measure_perchannel=none", "-f", "null", "-"], { cwd: V, encoding: "utf8" });
  const peakDb = parseFloat(((pk.stderr || "").match(/Peak level dB:\s*(-?[\d.]+|inf)/) || [])[1]);
  if (Number.isFinite(peakDb) && peakDb > 0) clips.push({ cid, peakDb });
  html = html.replace(/\s*<audio\b[^>]*><\/audio>/g, "");
  fs.writeFileSync(P, html);
  stems.push(`      <audio id="fx-${cid}" src="${out}" data-start="${segStart.toFixed(3)}" data-duration="${segDur.toFixed(3)}" data-track-index="${30 + stems.length}" data-volume="1"></audio>`);
  log(`${cid}: ${tags.length} clips → ${out}`);
}
index = index.replace(/\n\s*<audio id="fx-seg\d+"[^>]*><\/audio>/g, "");
index = index.replace(/(<audio id="narration"[^>]*><\/audio>)/, `$1\n${stems.join("\n")}`);
fs.writeFileSync(indexP, index);
log(`premix: ${stems.length} segment stems written into index.html`);
// stems past full scale → build_report.json anomalies (h2-gate reads them; a rebuild rewrites the report, so old lines never linger)
{
  const rp = path.join(dir, "build_report.json");
  if (fs.existsSync(rp)) {
    const rep = JSON.parse(fs.readFileSync(rp, "utf8"));
    rep.anomalies = (rep.anomalies || []).filter((a) => !/^premix: seg\d+_fx peaks/.test(String(a)));
    for (const c of clips) rep.anomalies.push(`premix: ${c.cid}_fx peaks +${c.peakDb.toFixed(1)} dBFS — clips in the render (look for stacked or too-loud cues in that segment)`);
    fs.writeFileSync(rp, JSON.stringify(rep, null, 2));
  }
  for (const c of clips) log(`! premix: ${c.cid}_fx peaks +${c.peakDb.toFixed(1)} dBFS — it will clip in the render`);
}
