import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { qcMp4 } from "../qc-mp4.mjs";

export function darkIntervals(values, duration) {
  const out = [];
  let start = null;
  for (let i = 0; i <= values.length; i++) {
    if (values[i] <= 52) {
      start ??= i;
      continue;
    }
    if (start === null) continue;
    const t0 = start / 2,
      t1 = Math.min(i / 2, duration);
    if (t1 - t0 >= 2)
      out.push({ code: "LOW_LIGHT", t0, t1, msg: "Check face and action readability in sustained low light" });
    start = null;
  }
  return out;
}

function message(level, text) {
  const color = { INFO: 36, OK: 32, WARN: 33, ERROR: "1;31" }[level];
  const label = "[" + level + "]";
  const tag = process.stderr.isTTY && !process.env.NO_COLOR ? "\x1b[" + color + "m" + label + "\x1b[0m" : label;
  process.stderr.write(new Date().toISOString() + " " + tag + " [T:main] [STEP:film-qa] " + text + "\n");
}

export function currentScan(file) {
  const source = fs.statSync(file);
  try {
    const report = JSON.parse(fs.readFileSync(file + ".qa.json", "utf8"));
    if (
      ["pass", "review"].includes(report?.status) &&
      report.source?.size === source.size &&
      report.source.mtimeMs === source.mtimeMs
    )
      return report;
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
  }
  return null;
}

// The scan is advisory. Codec, frame-count and A/V integrity remain hard gates in verify-render.
export async function inspectOutput(file, { expectAudio = true, targetLufs = -14, mix } = {}) {
  const start = Date.now(),
    out = file + ".qa.json",
    tmp = out + "." + randomUUID() + ".tmp";
  const before = fs.statSync(file);
  message(
    "INFO",
    path.basename(file) +
      " · local FFmpeg · 1 video + " +
      (expectAudio ? "1" : "optional") +
      " audio pass · target " +
      targetLufs +
      " LUFS",
  );
  let report;
  try {
    const { luma, issues, ...result } = await qcMp4(file, { profile: "h3", targetLufs });
    const after = fs.statSync(file);
    if (before.size !== after.size || before.mtimeMs !== after.mtimeMs)
      throw new Error("Video changed during analysis");
    if (!luma.length && result.duration_s >= 0.5) throw new Error("Missing luminance measurements");
    const findings = issues.filter((x) => expectAudio || x.code !== "NO_AUDIO");
    if (result.audio && !result.loudness)
      findings.push({ code: "NO_LOUDNESS", msg: "Cannot read integrated loudness" });
    for (const x of darkIntervals(luma, result.duration_s)) findings.push(x);
    report = {
      ...result,
      ok: !findings.length,
      status: findings.length ? "review" : "pass",
      issues: findings,
      lumaSamples: luma.length,
    };
  } catch (error) {
    report = { file, status: "incomplete", ok: false, issues: [{ code: "SCAN_FAILED", msg: error.message }] };
  }
  report.source = { size: before.size, mtimeMs: before.mtimeMs };
  if (mix) report.mix = mix;
  try {
    fs.writeFileSync(tmp, JSON.stringify(report, null, 2) + "\n");
    fs.renameSync(tmp, out);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  const failed = Number(report.status === "incomplete");
  message(
    failed ? "ERROR" : report.ok ? "OK" : "WARN",
    "total=1 success=" +
      (1 - failed) +
      " failed=" +
      failed +
      " skipped=0 retries=0 elapsed=" +
      (Date.now() - start) +
      "ms · " +
      report.status +
      (mix ? " · mix=" + mix.action : "") +
      " · " +
      report.issues.length +
      " findings · " +
      out,
  );
  return report;
}
