// Run after prepare.mjs. Render the two takes independently from one recording.
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, readJson, writeJson } from "../../lib/common.mjs";
import { coverage } from "./coverage.mjs";

const input = path.join(ROOT, "episodes/_h3_pilot/custody");
const started = Date.now();
const takes = process.argv.slice(2);
if (!takes.length) takes.push("A", "B");
function log(level, step, msg) {
  const tag = "[" + level + "] [STEP:" + step + "]";
  const color = { INFO: 36, STEP: "1;34", OK: 32, ERROR: "1;31" }[level];
  console.log(new Date().toISOString(), process.stdout.isTTY ? "\x1b[" + color + "m" + tag + "\x1b[0m" : tag, msg);
}
function soundBed(lines, dst, duration, rattle) {
  const cues = lines.filter(l => /gym doors boom|door booms at the end/i.test(l.text));
  if (cues.length !== 2) throw new Error("Check both gym cues in the recording");
  const tracks = cues.map(({ a }, i) => "[s" + i + "]lowpass=f=" + [1600,2350][i] + ",volume=" +
    [.54,.76][i] + ",adelay=" + Math.round(a * 1000) + ":all=1[d" + i + "]");
  const noise = "[1:a]atrim=duration=1.5,afade=t=out:st=1:d=0.5,volume=0.36,adelay=" + Math.round(rattle * 1000) + ":all=1[r]";
  const filter = ["[0:a]asplit=2[s0][s1]", ...tracks, noise, "[d0][d1][r]amix=inputs=3:normalize=0,apad"].join(";");
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(ROOT,"channel/audio/sfx/el/bay-door-boom.mp3"),
    "-i", path.join(ROOT,"channel/audio/sfx/el/door-rattle-heavy.mp3"),
    "-filter_complex", filter, "-t", String(duration), "-ar", "48000", dst]);
}

export async function prepareTake(take, source, dst) {
  const read = name => readJson(path.join(source, name + ".json"));
  const scene = read("scene"), world = read("world"), analysis = read("analysis"), cast = read("cast");
  if (scene.duration !== 80.964 || analysis.lines.length !== 19) throw new Error("Review take and camera timings");
  scene.camera = coverage(scene.duration);
  if (take === "B") {
    const { perform } = await import("./ensemble.mjs");
    analysis.ensemble = perform(scene, world, cast, analysis.lines);
  }
  fs.mkdirSync(path.join(dst, "audio"), { recursive: true });
  fs.copyFileSync(path.join(source, "audio/narration.wav"), path.join(dst, "audio/narration.wav"));
  const rattle = world.prefabs.find(p => p.id === "cell_4").swing.rattle[0];
  soundBed(analysis.lines, path.join(dst, "audio", scene.audio.gym), scene.duration, rattle);
  for (const [key, data] of Object.entries({scene, world, cast, analysis})) writeJson(path.join(dst, key + ".json"), data);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let done = 0;
  try {
    log("INFO", "start", "E902 · local H3 · takes=" + takes.join(",") + " · concurrency=1");
    if (new Set(takes).size !== takes.length || takes.some(t => !["A","B"].includes(t))) throw new Error("Use A or B once");
    for (const take of takes) {
      log("STEP", take, (done + 1) + "/" + takes.length + " · 80.964 s");
      await prepareTake(take, input, path.join(ROOT, "episodes/_h3_phase2", take));
      done++;
    }
  } catch (e) {
    log("ERROR", takes[done], e.stack + " · Verify the prepared custody pilot and local audio");
    process.exitCode = 1;
  } finally {
    const failed = Number(done !== takes.length);
    log(failed ? "ERROR" : "OK", "summary", "total=" + takes.length + " success=" + done + " failed=" + failed +
      " skipped=" + (takes.length - done - failed) + " retries=0 elapsed=" + (Date.now() - started) + "ms");
  }
}
