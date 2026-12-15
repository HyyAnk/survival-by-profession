import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { inspectOutput, darkIntervals, currentScan } from "./film-output.mjs";
import { acceptMix, encodeMaster } from "./film-mix.mjs";
import { qcMp4 } from "../qc-mp4.mjs";

function file(t, name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "film-qa-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, name);
}
function make(...args) {
  execFileSync("ffmpeg", ["-v", "error", "-nostdin", "-f", "lavfi", "-i", ...args]);
}
test("H3 catches short black/frozen/silent output without rewriting media or changing the default profile", async (t) => {
  const f = file(t, "black.mp4");
  make(
    "color=black:s=160x90:r=12:d=4",
    "-f",
    "lavfi",
    "-i",
    "anullsrc=r=48000:cl=stereo",
    "-t",
    "4",
    "-c:v",
    "libx264",
    "-c:a",
    "aac",
    f,
  );
  const src = fs.readFileSync(f);
  const r = await inspectOutput(f);
  assert.deepEqual(fs.readFileSync(f), src);
  assert.equal(r.status, "review");
  assert.equal(JSON.parse(fs.readFileSync(f + ".qa.json")).status, r.status);
  for (const code of ["LOW_LIGHT", "FREEZE", "SILENCE", "BLACK"])
    assert.ok(
      r.issues.some((i) => i.code === code),
      code,
    );
  const legacy = await qcMp4(f);
  assert.equal(legacy.luma, undefined);
  assert.ok(!legacy.issues.some((i) => i.code === "FREEZE"));
});
test("silent stages, corrupt input, and a brief fade have distinct outcomes", async (t) => {
  assert.deepEqual(darkIntervals([32, 32, 50, 80, 52, 52, 52, 52], 3.8), []);
  const f = file(t, "silent.mp4");
  make("testsrc2=s=160x90:r=12:d=2", "-an", f);
  assert.equal((await inspectOutput(f, { expectAudio: false })).status, "pass");
  assert.ok((await inspectOutput(f)).issues.some((i) => i.code === "NO_AUDIO"));
  assert.equal(currentScan(f).status, "review");
  fs.writeFileSync(f, "corrupt");
  assert.equal(currentScan(f), null);
  assert.equal((await inspectOutput(f)).status, "incomplete");
  assert.equal(JSON.parse(fs.readFileSync(f + ".qa.json")).issues[0].code, "SCAN_FAILED");
});

test("only accept an audible improvement without extra silence, clipping or A/V drift", () => {
  const a = { lufs: -16, target_lufs: -14, true_peak_dbtp: -1.3, duration_s: 4, silences: 0 };
  const b = { ...a, lufs: -14.3 };
  assert.ok(acceptMix(a, b, 4));
  for (const patch of [
    { lufs: -16.2 },
    { lufs: -15.6 },
    { true_peak_dbtp: -0.2 },
    { true_peak_dbtp: NaN },
    { duration_s: 4.2 },
    { silences: 1 },
  ])
    assert.ok(!acceptMix(a, { ...b, ...patch }, 4));
});
test("PCM encoding keeps a compliant first pass and removes temporary trials", async (t) => {
  const wav = file(t, "master.wav");
  make("sine=frequency=300:duration=4", "-ac", "2", "-ar", "48000", wav);
  const r = await encodeMaster(wav, wav + ".m4a", 4);
  assert.equal(r.action, "unchanged");
  assert.ok(Math.abs(r.before.lufs + 14) <= 1.5);
  assert.equal(fs.readdirSync(path.dirname(wav)).length, 2);
});
