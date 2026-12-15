#!/usr/bin/env node
// Post-render MP4 QC (2026-11-30 P1-3) — strictly read-only, NEVER re-encodes the final MP4.
// Report-only by default (exit 0 unless `--strict` is passed).
// Checks:
//   1. Stream & A/V sync sanity (ffprobe: video + audio present, duration delta <= 0.5 s)
//   2. Loudness & True Peak (loudnorm measure: |I - target| <= 1.5 LU, True Peak <= +0.3 dBTP)
//   3. Unintended black screens (blackdetect >= 0.5 s, excluding intro/outro fades & cold-open transitions)
//   4. Unintended frozen video (freezedetect -60 dB on 480x270 fast pass: flags >= 2.0 s across a plate/layout cut
//      or >= 3.0 s inside a moving-camera shot; excludes cold open freeze/rewind, still-camera shots, cards & ending file)
//   5. Unintended dead silence (silencedetect <= -55 dB for >= 2.5 s, excluding intro/outro, pre-scorecard mystery breath,
//      and silent cards)
//
// Usage:
//   node pipeline/qc-mp4.mjs <EP | dir | file.mp4> [--clean] [--tag NAME] [--json [out.json]] [--strict]
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { episodeDir, loadConfig, readJson, writeJson, parseArgs, log } from "./lib/common.mjs";

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}.${String(Math.floor((s % 1) * 10))}`;

function runFfmpegAsync(ffArgs) {
  return new Promise((resolve) => {
    const child = spawn("ffmpeg", ffArgs, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d) => { stderr += d; });
    child.on("close", (status) => resolve({ status: status ?? 1, stderr }));
    child.on("error", (err) => resolve({ status: 1, stderr: err.message }));
  });
}

function ffprobeStreams(mp4) {
  const r = spawnSync("ffprobe", [
    "-v", "error", "-show_entries",
    "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,duration,nb_frames",
    "-of", "json", mp4,
  ], { encoding: "utf8", maxBuffer: 1 << 24 });
  if (r.status !== 0) throw new Error(`ffprobe failed: ${(r.stderr || "").trim()}`);
  return JSON.parse(r.stdout || "{}");
}

function isStillShot(s) {
  if (!s) return true;
  if (s.layout && s.layout !== "full") return true;
  const cam = s.stage?.cam;
  if (!cam) return true;
  if (Array.isArray(cam.keys) && cam.keys.length >= 2) {
    let maxD = 0, maxZ = 0;
    const k0 = cam.keys[0];
    for (const k of cam.keys.slice(1)) {
      const a = Array.isArray(k0) ? k0.slice(1) : [k0.x ?? 960, k0.y ?? 540, k0.z ?? k0.s ?? 1];
      const b = Array.isArray(k) ? k.slice(1) : [k.x ?? 960, k.y ?? 540, k.z ?? k.s ?? 1];
      maxD = Math.max(maxD, Math.hypot((b[0] ?? 960) - (a[0] ?? 960), (b[1] ?? 540) - (a[1] ?? 540)));
      maxZ = Math.max(maxZ, Math.abs((b[2] ?? 1) - (a[2] ?? 1)));
    }
    return maxD < 25 && maxZ < 0.04;
  }
  const f = cam.from, t = cam.to;
  if (!Array.isArray(f) || !Array.isArray(t)) return true;
  const dist = Math.hypot((t[0] ?? 960) - (f[0] ?? 960), (t[1] ?? 540) - (f[1] ?? 540));
  const dz = Math.abs((t[2] ?? 1) - (f[2] ?? 1));
  return dist < 25 && dz < 0.04;
}

function buildExclusions(plan, ep, dur, cfg) {
  const shots = Array.isArray(plan?.shots) ? plan.shots : [];
  const scenes = plan?.scenes || {};
  const coldSceneIds = new Set(
    Object.entries(scenes)
      .filter(([, sc]) => /^\s*cold\s+open\b/i.test(String(sc?.bar || "")))
      .map(([k]) => String(k))
  );
  const CARD_LAYOUTS = new Set(["scorecard", "fileopen", "fileclosed", "series_open", "status", "rule", "title", "chapter", "cold_card"]);
  const END_LAYOUTS = new Set(["scorecard", "fileopen", "fileclosed"]);

  const blackEx = [[0, 1.8], [Math.max(0, dur - 5.5), dur + 1]];
  const freezeEx = [[0, 1.5], [Math.max(0, dur - 12.0), dur + 1]];
  const silenceEx = [[0, 2.0], [Math.max(0, dur - 6.0), dur + 1]];

  const breathS = Number(cfg?.voice?.mystery_hold_s ?? 1.0);
  let endStart = null;
  for (const s of shots) {
    if (typeof s.start !== "number" || typeof s.end !== "number") continue;
    const isCold = Boolean(s.stage?.cold || s.cold || s.layout === "cold_card" || coldSceneIds.has(String(s.scene)));
    const isCard = Boolean(s.layout && CARD_LAYOUTS.has(s.layout));
    if (isCold) {
      // Cold open opens out of black, freezes, rewinds into "N DAYS EARLIER" card
      blackEx.push([Math.max(0, s.start - 0.5), s.end + 1.5]);
      freezeEx.push([Math.max(0, s.start - 0.5), s.end + 1.5]);
      silenceEx.push([Math.max(0, s.start - 0.3), s.end + 0.5]);
    }
    if (isCard) {
      freezeEx.push([Math.max(0, s.start - 0.3), s.end + 0.3]);
      if (s.layout === "status" || s.layout === "rule" || END_LAYOUTS.has(s.layout)) {
        silenceEx.push([Math.max(0, s.start - 0.5), s.end + 0.5]);
      }
    }
    if (s.layout && END_LAYOUTS.has(s.layout) && (endStart === null || s.start < endStart)) {
      endStart = s.start;
    }
  }
  if (endStart !== null) {
    // Mystery breath (~1 s before scorecard) + entire scorecard & closing case-file card tail
    silenceEx.push([Math.max(0, endStart - Math.max(2.5, breathS + 1.5)), endStart + 1.0]);
    freezeEx.push([Math.max(0, endStart - 0.5), dur + 1]);
    blackEx.push([Math.max(0, dur - 8.0), dur + 1]);
  }
  const mergeWins = (arr) => {
    const sorted = arr.slice().sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const [a, b] of sorted) {
      if (!out.length || a > out[out.length - 1][1] + 0.05) out.push([a, b]);
      else out[out.length - 1][1] = Math.max(out[out.length - 1][1], b);
    }
    return out;
  };
  return { shots, blackEx: mergeWins(blackEx), freezeEx: mergeWins(freezeEx), silenceEx: mergeWins(silenceEx) };
}

const coveredBy = (a, b, wins) => wins.some(([w0, w1]) => a >= w0 - 0.15 && b <= w1 + 0.15);

/** Inspect a rendered MP4 (read-only) and return structured QC findings. */
export async function qcMp4(mp4, { epDir = null, targetLufs = -14, cfg = null, profile = "default" } = {}) {
  if (!fs.existsSync(mp4)) throw new Error(`MP4 not found: ${mp4}`);
  const t0 = Date.now();
  const CFG = cfg || loadConfig();
  const target = Number(targetLufs ?? CFG?.audio?.final_lufs ?? -14);

  const probe = ffprobeStreams(mp4);
  const streams = probe.streams || [];
  const vStream = streams.find((s) => s.codec_type === "video");
  const aStream = streams.find((s) => s.codec_type === "audio");
  const dur = Number(probe.format?.duration || vStream?.duration || 0);

  const plan = epDir && fs.existsSync(path.join(epDir, "shots.json")) ? readJson(path.join(epDir, "shots.json"), null) : null;
  const ep = epDir && fs.existsSync(path.join(epDir, "episode.json")) ? readJson(path.join(epDir, "episode.json"), null) : null;
  // H3 has short standalone scenes too. The legacy end-card exclusions can cover an entire clip.
  const h3 = profile === "h3";
  const edge = Math.min(.85,dur*.1);
  const { shots, blackEx, freezeEx, silenceEx } = h3
    ? { shots: [], blackEx: [[0,edge],[dur-edge,dur]], freezeEx: [], silenceEx: [] }
    : buildExclusions(plan, ep, dur, CFG);
  const lumaFilter = h3 ? ",fps=2,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG" : "";

  const issues = [];
  const notes = [];
  if (!vStream) issues.push({ code: "NO_VIDEO", msg: "MP4 has no video stream" });
  if (!aStream) issues.push({ code: "NO_AUDIO", msg: "MP4 has no audio stream" });
  if (vStream && aStream) {
    const vd = Number(vStream.duration || dur), ad = Number(aStream.duration || dur);
    if (Math.abs(vd - ad) > 0.5) {
      issues.push({ code: "AV_SYNC", msg: `video (${vd.toFixed(2)} s) and audio (${ad.toFixed(2)} s) duration differ by ${Math.abs(vd - ad).toFixed(2)} s (> 0.5 s)` });
    }
  }

  // Parallel read-only FFmpeg null-output passes: fast 480x270 video scan (-an) + fast ebur128+silencedetect audio scan (-vn)
  const [rV, rA] = await Promise.all([
    vStream
      ? runFfmpegAsync(["-hide_banner", "-i", mp4, "-an", "-vf", "scale=480:270:flags=fast_bilinear,blackdetect=d=0.5:pix_th=0.05,freezedetect=n=-60dB:d=2.0" + lumaFilter, "-f", "null", "-"])
      : Promise.resolve({ status: 0, stderr: "" }),
    aStream
      ? runFfmpegAsync(["-hide_banner", "-i", mp4, "-vn", "-af", "silencedetect=n=-55dB:d=2.5,ebur128=peak=true:framelog=quiet", "-f", "null", "-"])
      : Promise.resolve({ status: 0, stderr: "" }),
  ]);
  if (rV.status !== 0) throw new Error(`ffmpeg video QC pass failed (${rV.status}): ${(rV.stderr || "").slice(-400)}`);
  if (rA.status !== 0) throw new Error(`ffmpeg audio QC pass failed (${rA.status}): ${(rA.stderr || "").slice(-400)}`);
  const errV = rV.stderr || "";
  const errA = rA.stderr || "";
  const luma = h3 ? Array.from(errV.matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g), m=>Number(m[1])) : null;

  // 1. Loudness + True Peak (ebur128 Summary block — 15x faster than loudnorm, exact EBU R128 I / LRA / True Peak)
  let loudness = null;
  if (aStream) {
    const sumIdx = errA.lastIndexOf("Summary:");
    const tail = sumIdx >= 0 ? errA.slice(sumIdx) : errA;
    const mI = /Integrated loudness:[\s\S]*?I:\s*([-\d.]+)\s*LUFS/.exec(tail);
    const mLra = /Loudness range:[\s\S]*?LRA:\s*([-\d.]+)\s*LU/.exec(tail);
    const mTp = /True peak:[\s\S]*?Peak:\s*([-\d.]+)\s*dBFS/.exec(tail);
    if (mI) {
      const I = Number(mI[1]), TP = mTp ? Number(mTp[1]) : NaN, LRA = mLra ? Number(mLra[1]) : NaN;
      loudness = { lufs: I, true_peak_dbtp: TP, lra: LRA, target_lufs: target };
      if (Number.isFinite(I) && Math.abs(I - target) > 1.5) {
        issues.push({ code: "LOUDNESS", msg: `integrated loudness ${I.toFixed(2)} LUFS drifts > 1.5 LU from target ${target} LUFS` });
      }
      if (Number.isFinite(TP) && TP > 0.3) {
        issues.push({ code: "CLIP_TP", msg: `True Peak ${TP.toFixed(2)} dBTP > +0.3 dBTP (clipping risk)` });
      }
    }
  }

  // 2. Black frames
  const rawBlacks = [...errV.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)]
    .map((m) => ({ a: +m[1], b: +m[2], d: +m[3] }));
  let excludedBlacks = 0;
  for (const x of rawBlacks) {
    if (coveredBy(x.a, x.b, blackEx)) { excludedBlacks++; continue; }
    const s = shots.find((q) => x.a >= q.start - 0.1 && x.a <= q.end + 0.1);
    issues.push({ code: "BLACK", at: fmt(x.a), dur: +x.d.toFixed(2), shot: s?.id || "-", msg: `black frame ${fmt(x.a)}–${fmt(x.b)} (${x.d.toFixed(2)} s${s ? `, ${s.id}` : ""})` });
  }

  // 3. Freezes (FFmpeg prints freeze_start, then freeze_duration, then freeze_end)
  const rawFreezes = [];
  let curF = null;
  for (const line of errV.split(/\r?\n/)) {
    let m = /freeze_start:\s*([\d.]+)/.exec(line);
    if (m) curF = { a: +m[1], d: null, b: null };
    m = /freeze_duration:\s*([\d.]+)/.exec(line);
    if (m && curF) curF.d = +m[1];
    m = /freeze_end:\s*([\d.]+)/.exec(line);
    if (m && curF) {
      curF.b = +m[1];
      if (curF.d == null) curF.d = +(curF.b - curF.a).toFixed(3);
      rawFreezes.push(curF);
      curF = null;
    }
  }
  if (curF && curF.a != null) {
    curF.b = curF.d != null ? +(curF.a + curF.d).toFixed(3) : dur;
    curF.d = +(curF.b - curF.a).toFixed(3);
    if (curF.d >= 2.0) rawFreezes.push(curF);
  }

  let excludedFreezes = 0;
  for (const x of rawFreezes) {
    if (coveredBy(x.a, x.b, freezeEx)) { excludedFreezes++; continue; }
    const ov = shots.filter((q) => q.end > x.a + 0.15 && q.start < x.b - 0.15);
    const plates = new Set(ov.map((q) => q.stage?.plate || q.layout || "full"));
    const crossesCut = ov.length >= 2 && plates.size >= 2;
    if (crossesCut) {
      issues.push({
        code: "FREEZE_CUT", at: fmt(x.a), dur: +x.d.toFixed(2), shot: ov.map((q) => q.id).join("->"),
        msg: `frozen video ${fmt(x.a)}–${fmt(x.b)} (${x.d.toFixed(2)} s) spans cut across different plates/layouts (${ov.map((q) => q.id).join(" → ")})`,
      });
      continue;
    }
    const allStill = ov.length > 0 && ov.every((q) => isStillShot(q));
    if (allStill) { excludedFreezes++; continue; }
    if (x.d >= 3.0) {
      issues.push({
        code: "FREEZE", at: fmt(x.a), dur: +x.d.toFixed(2), shot: ov[0]?.id || "-",
        msg: `frozen video ${fmt(x.a)}–${fmt(x.b)} (${x.d.toFixed(2)} s${ov[0] ? `, ${ov[0].id}` : ""})${h3 ? "" : " during moving-camera shot"}`,
      });
    } else {
      notes.push({ code: "FREEZE_SHORT", at: fmt(x.a), dur: +x.d.toFixed(2), shot: ov[0]?.id || "-" });
    }
  }

  // 4. Dead silences (<= -55 dB for >= 2.5 s)
  const rawSilences = [];
  let curS = null;
  for (const line of errA.split(/\r?\n/)) {
    let m = /silence_start:\s*([\d.]+)/.exec(line);
    if (m) curS = { a: +m[1] };
    m = /silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/.exec(line);
    if (m && curS) { rawSilences.push({ a: curS.a, b: +m[1], d: +m[2] }); curS = null; }
  }
  if (curS && curS.a != null && dur - curS.a >= 2.5) rawSilences.push({ a: curS.a, b: dur, d: +(dur - curS.a).toFixed(3) });
  let excludedSilences = 0;
  for (const x of rawSilences) {
    if (coveredBy(x.a, x.b, silenceEx)) { excludedSilences++; continue; }
    const s = shots.find((q) => x.a >= q.start - 0.1 && x.a <= q.end + 0.1);
    issues.push({ code: "SILENCE", at: fmt(x.a), dur: +x.d.toFixed(2), shot: s?.id || "-", msg: `dead silence <= -55 dB at ${fmt(x.a)}–${fmt(x.b)} (${x.d.toFixed(2)} s${s ? `, ${s.id}` : ""})` });
  }

  return {
    file: mp4,
    ...(h3 ? {luma} : {}),
    duration_s: +dur.toFixed(2),
    elapsed_s: +((Date.now() - t0) / 1000).toFixed(1),
    video: vStream ? { codec: vStream.codec_name, w: vStream.width, h: vStream.height, fps: vStream.r_frame_rate, frames: Number(vStream.nb_frames || 0) } : null,
    audio: aStream ? { codec: aStream.codec_name, sr: Number(aStream.sample_rate || 0) } : null,
    loudness,
    raw_counts: { blacks: rawBlacks.length, freezes: rawFreezes.length, silences: rawSilences.length },
    excluded: { blacks: excludedBlacks, freezes: excludedFreezes, silences: excludedSilences },
    issues,
    notes,
    ok: issues.length === 0,
  };
}

export function formatQcSummary(label, res) {
  const ln = res.loudness ? `${res.loudness.lufs.toFixed(2)} LUFS · TP ${res.loudness.true_peak_dbtp.toFixed(2)} dBTP` : "no audio";
  const ex = `excluded ${res.excluded.blacks}B/${res.excluded.freezes}F/${res.excluded.silences}S`;
  const lines = [
    `qc-mp4 ${label} (${fmt(res.duration_s)}, ${res.elapsed_s} s): ${res.ok ? "CLEAN" : `${res.issues.length} warning(s)`} | ${ln} | ${ex}`,
  ];
  for (const it of res.issues.slice(0, 20)) lines.push(`  ! ${it.code.padEnd(10)} ${it.msg}`);
  if (res.issues.length > 20) lines.push(`  ! … +${res.issues.length - 20} more warnings`);
  return lines;
}

if (process.argv[1] && path.basename(process.argv[1]) === "qc-mp4.mjs") {
  const args = parseArgs();
  if (!args._[0]) {
    console.error("usage: qc-mp4.mjs <EP | dir | file.mp4> [--clean] [--tag NAME] [--json [out.json]] [--strict]");
    process.exit(2);
  }
  const targetArg = String(args._[0]);
  let mp4, epDir = null, label;
  if (/\.mp4$/i.test(targetArg) && fs.existsSync(path.resolve(targetArg))) {
    mp4 = path.resolve(targetArg);
    label = path.basename(mp4);
    const parent = path.dirname(mp4);
    if (path.basename(parent) === "renders" && fs.existsSync(path.join(path.dirname(parent), "shots.json"))) {
      epDir = path.dirname(parent);
    }
  } else {
    epDir = episodeDir(targetArg);
    const ep = readJson(path.join(epDir, "episode.json"));
    const kind = args.clean ? "clean" : args.tag ? String(args.tag) : "final";
    mp4 = path.join(epDir, "renders", `${ep.episode_id}_${kind}.mp4`);
    label = `${ep.episode_id}_${kind}`;
  }

  const res = await qcMp4(mp4, { epDir });
  for (const l of formatQcSummary(label, res)) log(l);
  if (args.json) {
    const outPath = typeof args.json === "string"
      ? path.resolve(args.json)
      : path.join(path.dirname(mp4), `${path.basename(mp4, ".mp4")}_qc.json`);
    writeJson(outPath, res);
    log(`qc-mp4: wrote ${outPath}`);
  }
  process.exit(args.strict && !res.ok ? 3 : 0);
}
