// Direct FFmpeg audio mixer for HyperFrames projects (2026-11-30 P1-6, opt-in via --ffmpeg-audio).
// Replaces the Chrome 1-fps dummy video pass used solely to reach HyperFrames' internal FFmpeg audio mix.
// Matches HyperFrames 0.9.28 semantics:
//   - Mono sources upmixed with pan=stereo|FL=FL+FC|FR=FR+FC (0 dB dual-mono, NOT FFmpeg's -3 dB default)
//   - Sample-accurate linear volume automation envelopes baked in 32-bit float PCM (matching applyVolumeEnvelopeToWav)
//   - 48 kHz stereo pcm_f32le sum via amix=inputs=N:duration=longest:dropout_transition=0:normalize=0
//   - Same two-pass linear loudnorm (-14 LUFS, TP -1.5 dBTP, AAC 256k 48 kHz) as render-chunks.mjs
//
// Standalone CLI (read-only on episode):
//   node pipeline/lib/ffmpeg-audio.mjs <ep dir> --out <file.m4a> [--raw-wav <file.wav>] [--clean] [--lufs -14]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { episodeDir, loadConfig, parseArgs, log } from "./common.mjs";
import { measureLoudness, loudnormArgs } from "./loudness.mjs";
import { spatialFilter } from "../h2/foley-lib.mjs";

const SAMPLE_RATE = 48000;
const STEREO_CHANNEL_FILTER = "pan=stereo|FL=FL+FC|FR=FR+FC";
const MAX_AUDIO_GAIN = 10 ** (12 / 20); // +12 dB (matches HyperFrames clampAudioGain)

const fmt = (v) => Number(Number(v).toFixed(6)).toString();
const clampGain = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 1;
  return Math.max(0, Math.min(MAX_AUDIO_GAIN, n));
};

function readAttr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`));
  return m ? (m[1] ?? m[2] ?? "") : null;
}

function hasBoolAttr(tag, name) {
  return new RegExp(`\\s${name}(?:\\s|=|>|/)`).test(tag);
}

function probeAudioStream(filePath, cache) {
  if (cache.has(filePath)) return cache.get(filePath);
  const r = spawnSync("ffprobe", [
    "-v", "error", "-select_streams", "a:0",
    "-show_entries", "stream=channels,sample_rate,duration:format=duration",
    "-of", "json", filePath,
  ], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffprobe failed on ${filePath}: ${(r.stderr || "").slice(-300)}`);
  const j = JSON.parse(r.stdout || "{}");
  const st = (j.streams && j.streams[0]) || {};
  const info = {
    channels: Number(st.channels) || 2,
    sampleRate: Number(st.sample_rate) || SAMPLE_RATE,
    duration: Number(st.duration || j.format?.duration) || 0,
  };
  cache.set(filePath, info);
  return info;
}

function resolveMediaPath(src, htmlDir, srcDir) {
  const cleaned = src.replace(/^\/+/, "");
  const c1 = path.resolve(htmlDir, src);
  if (fs.existsSync(c1)) return c1;
  const c2 = path.resolve(srcDir, cleaned);
  if (fs.existsSync(c2)) return c2;
  throw new Error(`Audio source not found: "${src}" (checked ${c1} and ${c2})`);
}

function parseVolumeLane(rawAttr, id) {
  if (!rawAttr) return null;
  let data;
  try {
    data = JSON.parse(rawAttr);
  } catch (e) {
    throw new Error(`Invalid data-automation JSON on ${id}: ${e.message}`);
  }
  const lanes = Array.isArray(data?.lanes) ? data.lanes : [];
  for (const lane of lanes) {
    if (lane.target !== "volume") {
      throw new Error(`Unsupported automation target "${lane.target}" on ${id} — use default HyperFrames audio mix`);
    }
  }
  const volLane = lanes.find((l) => l.target === "volume");
  if (!volLane || !Array.isArray(volLane.points) || !volLane.points.length) return null;
  const pts = [];
  for (const pt of volLane.points) {
    if (pt.curve || pt.viaX !== undefined || pt.viaY !== undefined) {
      throw new Error(`Curved bezier automation on ${id} is unsupported by --ffmpeg-audio — use default HyperFrames audio mix`);
    }
    const t = Number(pt.t), v = Number(pt.v);
    if (Number.isFinite(t) && Number.isFinite(v)) pts.push({ t, v });
  }
  pts.sort((a, b) => a.t - b.t);
  return pts.length ? pts : null;
}

/**
 * Parse every audible <audio> track from a built HyperFrames project (index.html + nested child compositions).
 * Fails loudly if any unsupported HyperFrames audio feature (fx-chain, video audio, playback-rate, curved automation) is present.
 */
export function parseAudioTracks(srcDir, totalDuration = null) {
  const indexPath = path.join(srcDir, "index.html");
  if (!fs.existsSync(indexPath)) throw new Error(`Missing ${indexPath}`);
  const indexHtml = fs.readFileSync(indexPath, "utf8");
  const mainTag = (indexHtml.match(/<div\b[^>]*data-composition-id="main"[^>]*>/) || [])[0] || "";
  const docDur = Number(readAttr(mainTag, "data-duration")) || 0;
  const durTotal = totalDuration != null ? Number(totalDuration) : docDur;
  const probeCache = new Map();
  const tracks = [];

  function scanHtml(htmlPath, offset, windowDur) {
    const html = fs.readFileSync(htmlPath, "utf8");
    const htmlDir = path.dirname(htmlPath);

    // Guard: reject audible <video data-has-audio="true"> so nothing is silently dropped
    const vidMatches = html.match(/<video\b[^>]*data-has-audio="true"[^>]*>/g) || [];
    for (const vt of vidMatches) {
      if (readAttr(vt, "data-muted") !== "true") {
        throw new Error(`Audible <video data-has-audio="true"> in ${path.relative(srcDir, htmlPath)} — use default HyperFrames audio mix`);
      }
    }

    // Parse <audio ...> elements in this document
    const audioTags = html.match(/<audio\b[^>]*>/g) || [];
    for (const tag of audioTags) {
      const id = readAttr(tag, "id") || `audio_${tracks.length}`;
      const src = readAttr(tag, "src");
      if (!src) continue;
      if (readAttr(tag, "data-muted") === "true" || hasBoolAttr(tag, "muted")) continue;
      const style = readAttr(tag, "style") || "";
      if (/display\s*:\s*none/i.test(style)) continue;

      if (readAttr(tag, "data-fx-chain")) {
        throw new Error(`Audio FX chain on "${id}" — use default HyperFrames audio mix`);
      }
      const rateAttr = readAttr(tag, "data-playback-rate");
      if (rateAttr != null && Math.abs(Number(rateAttr) - 1) > 1e-6) {
        throw new Error(`Non-unit playback rate (${rateAttr}) on "${id}" — use default HyperFrames audio mix`);
      }

      const srcPath = resolveMediaPath(src, htmlDir, srcDir);
      const localStart = Number(readAttr(tag, "data-start") || "0");
      const start = offset + localStart;
      const trimBefore = Math.max(0, Number(readAttr(tag, "data-trim-before") || "0"));
      const rawDur = readAttr(tag, "data-duration");
      const rawEnd = readAttr(tag, "data-end");
      const meta = probeAudioStream(srcPath, probeCache);
      let dur;
      if (rawDur != null && Number.isFinite(Number(rawDur))) dur = Number(rawDur);
      else if (rawEnd != null && Number.isFinite(Number(rawEnd))) dur = Number(rawEnd) - localStart;
      else dur = Math.max(0, meta.duration - trimBefore);

      if (windowDur != null && localStart + dur > windowDur) {
        dur = Math.max(0, windowDur - localStart);
      }
      if (!(dur > 0)) continue;

      const volume = clampGain(readAttr(tag, "data-volume") ?? "1");
      const fadeIn = Math.max(0, Number(readAttr(tag, "data-fade-in") || "0"));
      const fadeOut = Math.max(0, Number(readAttr(tag, "data-fade-out") || "0"));
      const loop = hasBoolAttr(tag, "data-loop") && readAttr(tag, "data-loop") !== "false";
      const pan = Number(readAttr(tag, "data-pan") || "0");
      const dist = Number(readAttr(tag, "data-dist") || "0");
      const room = readAttr(tag, "data-room") === "1";
      const volumePoints = parseVolumeLane(readAttr(tag, "data-automation"), id);

      tracks.push({
        id, srcPath, start, duration: dur, trimBefore, volume,
        fadeIn, fadeOut, loop, pan, dist, room,
        channels: meta.channels, volumePoints,
      });
    }

    // Recurse into child compositions (<div ... data-composition-src="...">)
    const hostTags = html.match(/<div\b[^>]*data-composition-src="[^"]*"[^>]*>/g) || [];
    for (const ht of hostTags) {
      const csrc = readAttr(ht, "data-composition-src");
      if (!csrc) continue;
      const cStart = Number(readAttr(ht, "data-start") || "0");
      const cDurRaw = readAttr(ht, "data-duration");
      const cDur = cDurRaw != null && Number.isFinite(Number(cDurRaw)) ? Number(cDurRaw) : null;
      const childPath = path.resolve(htmlDir, csrc);
      if (fs.existsSync(childPath)) scanHtml(childPath, offset + cStart, cDur);
    }
  }

  scanHtml(indexPath, 0, null);
  return { totalDuration: durTotal, tracks };
}

/**
 * Sample-accurate linear volume envelope over a 32-bit float stereo WAV (matches HyperFrames applyVolumeEnvelopeToWav).
 */
function buildEnvelopePoints(points, duration, baseVolume) {
  const g = clampGain(baseVolume);
  const pts = points.map((p) => ({
    t: Math.max(0, Math.min(duration, p.t)),
    v: clampGain(g * p.v),
  }));
  if (pts[0].t > 0) pts.unshift({ t: 0, v: pts[0].v });
  const deduped = [];
  for (const p of pts) {
    const prev = deduped[deduped.length - 1];
    if (prev && Math.abs(prev.t - p.t) < 1e-9) prev.v = p.v;
    else deduped.push(p);
  }
  const last = deduped[deduped.length - 1];
  if (duration > last.t) deduped.push({ t: duration, v: last.v });
  return deduped;
}

function findWavDataChunk(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("Unexpected non-WAV buffer while baking volume envelope");
  }
  let off = 12, channels = 2, sampleRate = SAMPLE_RATE, audioFmt = 3, bits = 32;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    const next = off + 8 + sz + (sz & 1);
    if (id === "fmt ") {
      audioFmt = buf.readUInt16LE(off + 8);
      channels = buf.readUInt16LE(off + 10);
      sampleRate = buf.readUInt32LE(off + 12);
      bits = buf.readUInt16LE(off + 22);
    } else if (id === "data") {
      // Streaming wav output from ffmpeg sometimes writes 0xffffffff size when piped; clamp to buffer length
      const dataSize = sz === 0xffffffff ? buf.length - (off + 8) : Math.min(sz, buf.length - (off + 8));
      return { dataOffset: off + 8, dataSize, channels, sampleRate, audioFmt, bits };
    }
    off = next;
  }
  throw new Error("WAV data chunk not found");
}

function bakeAutomatedTrack(track, outWav) {
  const chain = [];
  if (track.channels === 1) chain.push(STEREO_CHANNEL_FILTER);
  else chain.push("aformat=channel_layouts=stereo");
  chain.push(`aresample=${SAMPLE_RATE}`);
  if (track.trimBefore > 0) {
    chain.push(`atrim=start=${fmt(track.trimBefore)}:end=${fmt(track.trimBefore + track.duration)}`, "asetpts=PTS-STARTPTS");
  } else {
    chain.push(`atrim=0:${fmt(track.duration)}`, "asetpts=PTS-STARTPTS");
  }
  const sp = spatialFilter({ pan: track.pan, dist: track.dist, room: track.room });
  if (sp) chain.push(sp);

  const ffArgs = [
    "-hide_banner", "-loglevel", "error", "-y",
    ...(track.loop ? ["-stream_loop", "-1"] : []),
    "-i", track.srcPath,
    "-vn", "-af", chain.join(","),
    "-ar", String(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_f32le",
    outWav,
  ];
  const r = spawnSync("ffmpeg", ffArgs, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg bake failed for ${track.id}: ${(r.stderr || "").slice(-300)}`);

  const buf = fs.readFileSync(outWav);
  const lay = findWavDataChunk(buf);
  if (lay.audioFmt !== 3 || lay.bits !== 32) {
    throw new Error(`Expected pcm_f32le WAV for ${track.id}, got fmt=${lay.audioFmt} bits=${lay.bits}`);
  }
  const env = buildEnvelopePoints(track.volumePoints, track.duration, track.volume);
  const frameBytes = lay.channels * 4;
  const frameCount = Math.floor(lay.dataSize / frameBytes);
  let seg = 0;
  for (let f = 0; f < frameCount; f++) {
    const t = f / lay.sampleRate;
    while (seg < env.length - 2 && t >= env[seg + 1].t) seg++;
    const a = env[seg];
    const b = env[seg + 1] || a;
    const span = b.t - a.t;
    const u = span <= 0 ? 0 : Math.min(1, Math.max(0, (t - a.t) / span));
    const gain = a.v + (b.v - a.v) * u;
    const base = lay.dataOffset + f * frameBytes;
    for (let ch = 0; ch < lay.channels; ch++) {
      const p = base + ch * 4;
      buf.writeFloatLE(buf.readFloatLE(p) * gain, p);
    }
  }
  fs.writeFileSync(outWav, buf);
}

function buildFadeChain(track) {
  let fi = Math.max(0, track.fadeIn || 0);
  let fo = Math.max(0, track.fadeOut || 0);
  const dur = track.duration;
  if (fi + fo > dur && fi + fo > 0) {
    const k = dur / (fi + fo);
    fi *= k;
    fo *= k;
  }
  const parts = [];
  if (fi > 0) parts.push(`afade=t=in:st=0:d=${fmt(fi)}`);
  if (fo > 0 && dur > 0) parts.push(`afade=t=out:st=${fmt(Math.max(0, dur - fo))}:d=${fmt(fo)}`);
  return parts;
}

/**
 * Mix a built HyperFrames project's audio directly with FFmpeg (and optional two-pass linear loudnorm).
 *
 * @param {object} opts
 * @param {string} opts.srcDir         Path to episode `video/` (or `video_clean/`) directory
 * @param {number} [opts.totalDuration] Exact timeline duration in seconds (defaults to index.html data-duration)
 * @param {number} [opts.trimDuration]  Exact output duration in seconds for loudnorm trim (e.g. totalFrames / fps)
 * @param {string} [opts.outWav]       Optional destination path for the raw pre-loudnorm 48 kHz float32 stereo WAV
 * @param {string} [opts.outM4a]       Optional destination path for the final loudnorm AAC 256k M4A
 * @param {number} [opts.targetLufs]   Target integrated loudness (default -14)
 */
export function mixProjectAudio({
  srcDir,
  totalDuration = null,
  trimDuration = null,
  outWav = null,
  outM4a = null,
  targetLufs = -14,
}) {
  if (!outWav && !outM4a) throw new Error("mixProjectAudio requires outWav and/or outM4a");
  const parsed = parseAudioTracks(srcDir, totalDuration);
  const dur = parsed.totalDuration;
  const finalTrim = trimDuration != null ? Number(trimDuration) : dur;
  // Pad/trim raw mix to at least finalTrim (totalFrames / fps) so sample count matches HyperFrames frame-for-frame (0 sample drift)
  const mixDur = Math.max(dur, finalTrim);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-ffaudio-"));
  const rawWav = outWav ? path.resolve(outWav) : path.join(tmpDir, "raw_mix.wav");
  fs.mkdirSync(path.dirname(rawWav), { recursive: true });
  const t0 = Date.now();

  try {
    const tracks = parsed.tracks;
    if (tracks.length === 0) {
      const r = spawnSync("ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-y",
        "-f", "lavfi", "-i", `anullsrc=r=${SAMPLE_RATE}:cl=stereo`,
        "-t", fmt(mixDur), "-acodec", "pcm_s24le", rawWav,
      ], { encoding: "utf8" });
      if (r.status !== 0) throw new Error(`silence generation failed: ${r.stderr}`);
    } else {
      const inputs = [];
      const filters = [];
      for (let i = 0; i < tracks.length; i++) {
        const tr = tracks[i];
        const delayMs = Math.round(tr.start * 1000);
        const fades = buildFadeChain(tr);
        if (tr.volumePoints && tr.volumePoints.length > 0) {
          const baked = path.join(tmpDir, `env_${i}.wav`);
          bakeAutomatedTrack(tr, baked);
          inputs.push("-i", baked);
          const chain = [
            `atrim=0:${fmt(tr.duration)}`,
            "asetpts=PTS-STARTPTS",
            ...fades,
            `adelay=${delayMs}|${delayMs}`,
          ];
          filters.push(`[${i}:a]${chain.join(",")}[a${i}]`);
        } else {
          if (tr.loop) inputs.push("-stream_loop", "-1");
          inputs.push("-i", tr.srcPath);
          const chain = [
            tr.channels === 1 ? STEREO_CHANNEL_FILTER : "aformat=channel_layouts=stereo",
            `aresample=${SAMPLE_RATE}`,
            tr.trimBefore > 0
              ? `atrim=start=${fmt(tr.trimBefore)}:end=${fmt(tr.trimBefore + tr.duration)}`
              : `atrim=0:${fmt(tr.duration)}`,
            "asetpts=PTS-STARTPTS",
          ];
          const sp = spatialFilter({ pan: tr.pan, dist: tr.dist, room: tr.room });
          if (sp) chain.push(sp);
          chain.push(`volume=${fmt(tr.volume)}`, ...fades, `adelay=${delayMs}|${delayMs}`);
          filters.push(`[${i}:a]${chain.join(",")}[a${i}]`);
        }
      }

      const mixInputs = tracks.map((_, i) => `[a${i}]`).join("");
      filters.push(`${mixInputs}amix=inputs=${tracks.length}:duration=longest:dropout_transition=0:normalize=0[mixed]`);
      filters.push(`[mixed]apad,asetpts=N/SR/TB,atrim=0:${fmt(mixDur)}[out]`);

      const graphPath = path.join(tmpDir, "mix.ffgraph");
      fs.writeFileSync(graphPath, filters.join(";\n"));
      // Output 24-bit integer PCM (144 dB dynamic range, zero AAC generation loss) which clamps unplayable >0 dBFS float32
      // SFX spikes to [-1, +1] just like HyperFrames' pre-loudnorm AAC stage, preventing loudnorm from pumping dialogue down.
      const r = spawnSync("ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-y",
        ...inputs,
        "-/filter_complex", graphPath,
        "-map", "[out]",
        "-acodec", "pcm_s24le", "-ar", String(SAMPLE_RATE), "-ac", "2",
        "-t", fmt(mixDur),
        rawWav,
      ], { encoding: "utf8" });
      if (r.status !== 0) throw new Error(`ffmpeg audio mix failed: ${(r.stderr || "").slice(-500)}`);
    }

    const mixMs = Date.now() - t0;
    let meas = null;
    let loudnormMs = 0;
    if (outM4a) {
      const t1 = Date.now();
      const absM4a = path.resolve(outM4a);
      fs.mkdirSync(path.dirname(absM4a), { recursive: true });
      meas = measureLoudness(rawWav, targetLufs);
      const ln = loudnormArgs(meas, targetLufs);
      // Pad 0.2s of trailing silence into pass-2 loudnorm so its internal lookahead buffer flushes cleanly,
      // then -t finalTrim trims the AAC output to the exact video frame boundary (0 sample drift vs HyperFrames).
      const afIdx = ln.indexOf("-af");
      if (afIdx >= 0 && ln[afIdx + 1]) ln[afIdx + 1] = `apad=pad_dur=0.2,${ln[afIdx + 1]}`;
      const r2 = spawnSync("ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-y",
        "-i", rawWav, "-vn",
        "-t", finalTrim.toFixed(6),
        ...ln,
        absM4a,
      ], { encoding: "utf8" });
      if (r2.status !== 0) throw new Error(`ffmpeg loudnorm failed: ${(r2.stderr || "").slice(-500)}`);
      loudnormMs = Date.now() - t1;
    }

    return {
      tracks: tracks.length,
      duration: dur,
      trimDuration: finalTrim,
      mixMs,
      loudnormMs,
      meas,
      outWav: outWav ? path.resolve(outWav) : null,
      outM4a: outM4a ? path.resolve(outM4a) : null,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// Standalone CLI entry
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = parseArgs();
  if (!args._[0] || (!args.out && !args["raw-wav"])) {
    console.error("usage: node pipeline/lib/ffmpeg-audio.mjs <EP> [--out <out.m4a>] [--raw-wav <raw.wav>] [--clean] [--lufs -14] [--trim <s>]");
    process.exit(2);
  }
  const dir = episodeDir(args._[0]);
  const CFG = loadConfig();
  const srcDir = path.join(dir, args.clean ? "video_clean" : "video");
  const targetLufs = args.lufs != null ? Number(args.lufs) : CFG.audio.final_lufs;
  const res = mixProjectAudio({
    srcDir,
    trimDuration: args.trim != null ? Number(args.trim) : null,
    outWav: args["raw-wav"] || null,
    outM4a: args.out || null,
    targetLufs,
  });
  log(`ffmpeg-audio: ${res.tracks} track(s), mix ${(res.mixMs / 1000).toFixed(1)}s`
    + (res.meas ? `, loudnorm ${(res.loudnormMs / 1000).toFixed(1)}s (${res.meas.input_i} → ${targetLufs} LUFS)` : "")
    + (res.outM4a ? ` → ${res.outM4a}` : ` → ${res.outWav}`));
}
