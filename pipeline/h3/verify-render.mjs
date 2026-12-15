// Final MP4 stream & Rec.709 broadcast verification for H3 renders (adapted from print_film.py checks).
//   node pipeline/h3/verify-render.mjs <file.mp4> [--frames N] [--fps 30] [--width 1920] [--height 1080] [--audio|--no-audio] [--qa]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Compute expected frame count from composition duration and fps (matches fastRender / blocks.mjs). */
export function expectedFrameCount(duration, fps = 30) {
  const raw = Number(duration) * fps;
  const rounded = Math.round(raw);
  return Math.abs(raw - rounded) <= 1e-6 ? rounded : Math.ceil(raw);
}

function parseRate(str) {
  if (!str || !String(str).includes("/")) return Number(str);
  const [n, d] = String(str).split("/").map(Number);
  return d ? n / d : NaN;
}

function probeStreams(mp4Path) {
  const r = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_format", "-show_streams", "-of", "json", mp4Path],
    { encoding: "utf8", maxBuffer: 1 << 24 }
  );
  if (r.status !== 0) {
    throw new Error(`ffprobe failed (exit ${r.status}): ${(r.stderr || "").trim()}`);
  }
  return JSON.parse(r.stdout || "{}");
}

function countVideoPackets(mp4Path) {
  const r = spawnSync(
    "ffprobe",
    ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", mp4Path],
    { encoding: "utf8", maxBuffer: 1 << 20 }
  );
  return Number((r.stdout || "").trim());
}

/**
 * Verify a rendered H3 MP4 against channel broadcast specs (H.264, yuv420p, Rec.709 tv range, fps, frame count, 48kHz stereo AAC).
 * Throws an Error listing every failed check.
 */
export function verifyOutputMp4(
  mp4Path,
  { width = 1920, height = 1080, fps = 30, frames = null, expectAudio = null, maxAudioDeltaS = 0.1 } = {}
) {
  if (!fs.existsSync(mp4Path) || fs.statSync(mp4Path).size === 0) {
    throw new Error(`Missing or empty MP4: ${mp4Path}`);
  }
  const info = probeStreams(mp4Path);
  const streams = info.streams || [];
  const videos = streams.filter((s) => s.codec_type === "video");
  const audios = streams.filter((s) => s.codec_type === "audio");
  const errs = [];

  if (videos.length !== 1) errs.push(`expected 1 video stream, got ${videos.length}`);
  if (audios.length > 1) errs.push(`expected at most 1 audio stream, got ${audios.length}`);
  if (streams.length !== videos.length + audios.length) {
    errs.push(`unexpected extra stream(s): total ${streams.length}`);
  }
  if (expectAudio === true && audios.length !== 1) errs.push("expected an audio stream, got none");
  if (expectAudio === false && audios.length !== 0) errs.push(`expected silent output, got ${audios.length} audio stream(s)`);

  let nbFrames = 0;
  let vDur = 0;
  const v = videos[0];
  if (v) {
    if (v.codec_name !== "h264") errs.push(`video codec ${v.codec_name} !== h264`);
    if (v.pix_fmt !== "yuv420p") errs.push(`pix_fmt ${v.pix_fmt} !== yuv420p`);
    if (v.width !== width || v.height !== height) errs.push(`dimensions ${v.width}x${v.height} !== ${width}x${height}`);
    const rFps = parseRate(v.r_frame_rate);
    const avgFps = parseRate(v.avg_frame_rate);
    if (!(Math.abs(rFps - fps) < 1e-4)) errs.push(`r_frame_rate ${v.r_frame_rate} !== ${fps}`);
    if (!(Math.abs(avgFps - fps) < 1e-4)) errs.push(`avg_frame_rate ${v.avg_frame_rate} !== ${fps}`);

    for (const [k, want] of [
      ["color_range", "tv"],
      ["color_space", "bt709"],
      ["color_primaries", "bt709"],
      ["color_transfer", "bt709"],
    ]) {
      if (v[k] !== want) errs.push(`${k} ${v[k] ?? "unset"} !== ${want}`);
    }

    const vStart = Number(v.start_time ?? 0);
    if (!Number.isFinite(vStart) || Math.abs(vStart) > 0.001) errs.push(`video start_time ${v.start_time} !== 0`);

    nbFrames = Number(v.nb_frames);
    if (!Number.isFinite(nbFrames) || nbFrames <= 0) nbFrames = countVideoPackets(mp4Path);
    if (!Number.isFinite(nbFrames) || nbFrames <= 0) errs.push(`invalid video frame count (${v.nb_frames})`);
    else if (frames != null && nbFrames !== frames) errs.push(`frame count ${nbFrames} !== expected ${frames}`);

    vDur = Number(v.duration);
    if (!Number.isFinite(vDur) || (nbFrames > 0 && Math.abs(vDur - nbFrames / fps) > 0.01)) {
      errs.push(`video duration ${v.duration}s mismatches ${nbFrames} frames @ ${fps}fps`);
    }
  }

  let aDur = null;
  const a = audios[0];
  if (a) {
    if (a.codec_name !== "aac") errs.push(`audio codec ${a.codec_name} !== aac`);
    if (Number(a.sample_rate) !== 48000) errs.push(`sample_rate ${a.sample_rate} !== 48000`);
    if (Number(a.channels) !== 2) errs.push(`channels ${a.channels} !== 2`);
    const aStart = Number(a.start_time ?? 0);
    if (!Number.isFinite(aStart) || Math.abs(aStart) > 0.02) errs.push(`audio start_time ${a.start_time} !== 0`);
    aDur = Number(a.duration);
    const refDur = nbFrames > 0 ? nbFrames / fps : vDur;
    if (!Number.isFinite(aDur) || (refDur > 0 && Math.abs(aDur - refDur) > maxAudioDeltaS)) {
      errs.push(`audio duration ${a.duration}s differs from picture ${refDur.toFixed(3)}s by > ${maxAudioDeltaS}s`);
    }
  }

  if (errs.length) {
    throw new Error(`MP4 verification failed for ${mp4Path}:\n  - ${errs.join("\n  - ")}`);
  }

  return {
    ok: true,
    width,
    height,
    fps,
    frames: nbFrames,
    duration: vDur,
    hasAudio: Boolean(a),
    audioDuration: aDur,
    size: fs.statSync(mp4Path).size,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const argv = process.argv.slice(2);
  const file = argv.find((a) => !a.startsWith("-"));
  if (!file) {
    console.error("Usage: node pipeline/h3/verify-render.mjs <file.mp4> [--frames N] [--fps 30] [--width 1920] [--height 1080] [--audio|--no-audio] [--qa]");
    process.exit(1);
  }
  const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
  const expectAudio = argv.includes("--audio") ? true : argv.includes("--no-audio") ? false : null;
  const framesArg = opt("--frames", null);
  const res = verifyOutputMp4(path.resolve(file), {
    width: Number(opt("--width", 1920)),
    height: Number(opt("--height", 1080)),
    fps: Number(opt("--fps", 30)),
    frames: framesArg != null ? Number(framesArg) : null,
    expectAudio,
  });
  if (argv.includes("--qa")) {
    const { inspectOutput, currentScan } = await import("./film-output.mjs");
    const media = path.resolve(file);
    const report = await inspectOutput(media, { expectAudio: expectAudio !== false, mix: currentScan(media)?.mix });
    if (report.status === "incomplete") process.exitCode = 1;
  }
  console.log(
    `[H3 VERIFY] Streams OK: ${res.width}x${res.height} @ ${res.fps}fps, ${res.frames} frames (${res.duration.toFixed(3)}s), h264 yuv420p bt709 tv` +
      (res.hasAudio ? `, aac 48kHz 2ch (${res.audioDuration.toFixed(3)}s)` : ", silent")
  );
}
