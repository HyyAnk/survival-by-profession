// Rebuild both pilots from the episode source and the current compiler.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { ROOT, readJson, writeJson } from "../../lib/common.mjs";
import { pathToFileURL } from "node:url";
import { compileFresh } from "../demo-source.mjs";
import { custodySet } from "./custody-set.mjs";
import { applyCustodyPerformance } from "./custody-performance.mjs";
import { custodyPilot } from "./custody.mjs";

const started = Date.now();
function log(level, step, message) {
  const color = { INFO: 36, STEP: "1;34", OK: 32, ERROR: "1;31" }[level];
  const label = "[" + level + "] [STEP:" + step + "]";
  const tag = process.stdout.isTTY ? "\x1b[" + color + "m" + label + "\x1b[0m" : label;
  console.log(new Date().toISOString(), tag, message);
}

function sources(episode, timeline, scene) {
  const byId = new Map(timeline.entries.map(l => [l.id, l]));
  const from = scene.compiled.from;
  if (timeline.estimated || episode.episode_id !== scene.compiled.episode) throw new Error("Wrong voice or episode");
  return scene.compiled.lines.map(id => {
    const line = episode.lines.find(l => l.id === id);
    const voice = byId.get(id);
    if (!line || !voice || line.text !== voice.text || !(voice.end > voice.start))
      throw new Error("Missing or stale recording " + id);
    const speech = scene.speech.find(s => s.line === id);
    const a = +(voice.start - from).toFixed(3), b = +(voice.end - from).toFixed(3);
    if (line.dialogue && (speech?.actor !== line.speaker || Math.abs(speech.t0 - a) > 0.01))
      throw new Error("Review speaker or timing " + id);
    return { id, text: line.text, a, b, speaker: line.speaker, dialogue: line.dialogue, tags: line.tags };
  });
}

export function preparePilot(name, src, input, output) {
  const episode = readJson(path.join(input, "episode.json"));
  const timeline = readJson(path.join(input, "timeline.json"));
  const dst = path.join(output, name);
  const scene = readJson(path.join(src, "scene.json"));
  let world = readJson(path.join(src, "world.json"));
  const lines = sources(episode, timeline, scene);
  let notes;
  if (name === "control") {
    const shows = scene.overlays.shows;
    const tracker = shows[0]?.tracker;
    if (!tracker?.loss || tracker.unit !== "U-9") throw new Error("Review tracker lines");
    notes = { tracker, mapStart: shows[0].t0 };
  } else {
    applyCustodyPerformance(scene);
    world = custodySet(world);
    notes = custodyPilot(scene, world, lines);
  }
  fs.mkdirSync(path.join(dst, "audio"), { recursive: true });
  fs.copyFileSync(path.join(src, "cast.json"), path.join(dst, "cast.json"));
  fs.copyFileSync(path.join(src, "audio", "narration.wav"), path.join(dst, "audio", "narration.wav"));
  if (notes.event) {
    const delay = Math.round(notes.event.time * 1000);
    scene.audio.gym = "gym-boom.wav";
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(ROOT, "channel/audio/sfx/el/bay-door-boom.mp3"),
      "-af", "lowpass=f=1600,volume=0.54,adelay=" + delay + ":all=1,apad", "-t", String(scene.duration),
      "-ar", "48000", path.join(dst, "audio", scene.audio.gym)]);
  }
  writeJson(path.join(dst, "world.json"), world);
  writeJson(path.join(dst, "scene.json"), scene);
  writeJson(path.join(dst, "analysis.json"), { source: path.basename(src), ...scene.compiled, lines, notes });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let done = 0;
  try {
    log("INFO", "prepare", "H3-E902 · 2 stages · local JSON and WAV · concurrency=1");
    const input = path.resolve(process.argv[2] || path.join(ROOT, "episodes"), "H3-E902_s3_fixture");
    const output = path.join(ROOT, "episodes", "_h3_pilot");
    fs.mkdirSync(output, { recursive: true });
    const compiled = compileFresh(input, [1, 4], fs.mkdtempSync(path.join(output, "source-")));
    for (const [name, number] of [["control", 4], ["custody", 1]]) {
      log("STEP", name, (done + 1) + "/2 · " + compiled.get(number));
      preparePilot(name, compiled.get(number), input, output);
      done++;
    }
  } catch (error) {
    log("ERROR", "prepare", error.message + " · Check the matching E902 source take and voice");
    process.exitCode = 1;
  } finally {
    log(done === 2 ? "OK" : "ERROR", "summary", "total=2 success=" + done + " failed=" + Number(done < 2) +
      " skipped=" + Math.max(0, 1 - done) + " retries=0 elapsed=" + (Date.now() - started) + "ms");
  }
}
