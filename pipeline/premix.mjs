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
const stems = [];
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
  html = html.replace(/\s*<audio\b[^>]*><\/audio>/g, "");
  fs.writeFileSync(P, html);
  stems.push(`      <audio id="fx-${cid}" src="${out}" data-start="${segStart.toFixed(3)}" data-duration="${segDur.toFixed(3)}" data-track-index="${30 + stems.length}" data-volume="1"></audio>`);
  log(`${cid}: ${tags.length} clips → ${out}`);
}
index = index.replace(/\n\s*<audio id="fx-seg\d+"[^>]*><\/audio>/g, "");
index = index.replace(/(<audio id="narration"[^>]*><\/audio>)/, `$1\n${stems.join("\n")}`);
fs.writeFileSync(indexP, index);
log(`premix: ${stems.length} segment stems written into index.html`);
