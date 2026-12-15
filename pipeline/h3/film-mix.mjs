import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { measureLoudness, loudnormArgs } from "../lib/loudness.mjs";
import { qcMp4 } from "../qc-mp4.mjs";

// Use the same EBU measurement as the delivery scan, on the encoded AAC stream.
async function measure(file, targetLufs) {
  const { loudness, duration_s, raw_counts } = await qcMp4(file, { targetLufs, profile: "h3" });
  if (!loudness) throw new Error("Cannot measure encoded master");
  return { ...loudness, duration_s, silences: raw_counts.silences };
}

export function acceptMix(before, after, duration) {
  const error = (m) => Math.abs(m.lufs - before.target_lufs);
  return (
    error(after) < error(before) &&
    error(after) <= 1.5 &&
    Number.isFinite(after.true_peak_dbtp) &&
    after.true_peak_dbtp <= -1 &&
    Math.abs(after.duration_s - duration) < 0.05 &&
    after.silences <= before.silences
  );
}

// Only the PCM renderer may retry. Never transcode an already delivered film.
export async function encodeMaster(master, out, duration, target = -14) {
  const args = loudnormArgs(measureLoudness(master, target), target);
  const index = args.indexOf("-af") + 1;
  const tmp = out + "." + randomUUID(),
    base = tmp + ".m4a",
    candidate = tmp + ".retry.m4a";
  function encode(file, extra = "") {
    const codec = args.slice();
    codec[index] = "apad=pad_dur=0.2," + args[index] + extra;
    execFileSync("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "error",
      "-nostdin",
      "-i",
      master,
      "-vn",
      "-t",
      duration.toFixed(6),
      ...codec,
      file,
    ]);
  }
  try {
    encode(base);
    const before = await measure(base, target);
    const report = { before, action: "unchanged" };
    const delta = +(target - before.lufs).toFixed(2);
    if (Math.abs(delta) > 1.5 && Math.abs(delta) <= 4) {
      try {
        encode(candidate, ",aresample=48000,volume=" + delta + "dB,alimiter=limit=0.80:level=0:latency=1");
        report.trial = await measure(candidate, target);
        report.action = acceptMix(before, report.trial, duration) ? "corrected" : "rejected";
      } catch (error) {
        report.action = "rejected";
        report.reason = error.message;
      }
    }
    fs.renameSync(report.action === "corrected" ? candidate : base, out);
    return report;
  } finally {
    for (const file of [base, candidate]) fs.rmSync(file, { force: true });
  }
}
