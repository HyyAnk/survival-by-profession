#!/usr/bin/env node
// Auto foley check: lay the cues of `foley.mjs --demo … --json <cues>` (or an episode's h2/foley.json for --shots) on one audio track,
// levelled exactly as build.mjs does (lib/sfxmix: class targets, softening, fades), to put under a silent demo / preview render.
//   node pipeline/h2/foley-mix.mjs <cues.json> <demo.json> <out.wav> [--video in.mp4 --out out.mp4]
// The demo's shots play back to back from 0 (their start / end); every cue at shot start + at.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { CHANNEL_DIR, readJson, parseArgs } from "../lib/common.mjs";
import { mixClass, masteredSfx, placeCue } from "../lib/sfxmix.mjs";
import { spatialFilter } from "./foley-lib.mjs";

const args = parseArgs();
const [cuesP, demoP, outP] = args._.map((p) => path.resolve(p));
if (!outP) { console.error("usage: foley-mix.mjs <cues.json> <demo.json> <out.wav> [--video in.mp4 --out out.mp4]"); process.exit(2); }
const cues = readJson(cuesP).shots, demo = readJson(demoP).shots;
const lib = readJson(path.join(CHANNEL_DIR, "audio", "library.json"));
const byId = Object.fromEntries(lib.items.map((x) => [x.id, x]));
const proj = fs.mkdtempSync(path.join(os.tmpdir(), "foleymix-"));
fs.mkdirSync(path.join(proj, "assets", "sfx"), { recursive: true });
let t0 = 0;
const parts = [];
const total = demo.reduce((a, s) => a + (s.end - s.start), 0);
for (const s of demo) {
  for (const c of (cues[s.id] || {}).cues || []) {
    const item = byId[c.name]; if (!item) continue;
    const pl = placeCue({ cls: mixClass(item), t: t0 + c.at, dur: item.duration, voice: [] });
    const rel = masteredSfx({ channelDir: CHANNEL_DIR, projectDir: proj, item, target: pl.target, dur: pl.dur });
    parts.push({ f: path.join(proj, rel), at: Math.max(0, t0 + c.at), vol: c.vol, pan: c.pan, dist: c.dist, room: c.room });
  }
  t0 += s.end - s.start;
}
// mix in chunks of 40 inputs (ffmpeg's command line), then the chunks together
function mix(list, out, dur) {
  const inp = list.flatMap((p) => ["-i", p.f]);
  const fl = list.map((p, i) => {
    const sp = spatialFilter(p);
    return `[${i}:a]aformat=sample_fmts=fltp:channel_layouts=stereo${sp ? `,${sp}` : ""},adelay=${Math.round(p.at * 1000)}|${Math.round(p.at * 1000)},volume=${(p.vol ?? 1).toFixed(3)}[a${i}]`;
  }).join(";");
  const graph = `${fl};${list.map((_, i) => `[a${i}]`).join("")}amix=inputs=${list.length}:normalize=0:dropout_transition=0,apad,atrim=0:${dur.toFixed(3)}[o]`;
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...inp, "-filter_complex", graph, "-map", "[o]", "-ar", "48000", "-ac", "2", out], { encoding: "utf8" });
  if (r.status) throw new Error(r.stderr);
}
const chunks = [];
for (let i = 0; i < parts.length; i += 40) { const f = path.join(proj, `chunk${i}.wav`); mix(parts.slice(i, i + 40), f, total); chunks.push({ f, at: 0, vol: 1 }); }
if (chunks.length === 1) fs.copyFileSync(chunks[0].f, outP); else mix(chunks, outP, total);
console.log(`foley-mix: ${parts.length} cues → ${outP} (${total.toFixed(1)} s)`);
if (args.video && args.out) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", path.resolve(args.video), "-i", outP, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-c:a", "aac", "-b:a", "192k", "-shortest", path.resolve(args.out)], { encoding: "utf8" });
  if (r.status) { console.error(r.stderr); process.exit(1); }
  console.log(`  → ${path.resolve(args.out)}`);
}
fs.rmSync(proj, { recursive: true, force: true });
