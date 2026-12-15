import { execFileSync } from "node:child_process";

import os from "node:os";
import { mix } from "../mix-tracks.mjs";
import path from "node:path";
import { ROOT } from "../../lib/common.mjs";
import { readWav } from "../../lib/pauses.mjs";
import { timeDialogue } from "../speech.mjs";
import { checkPreview, previewClock } from "./narrated-clock.mjs";

const cache = path.join(os.homedir(), ".cache", "hyperframes", "tts");
const run = (cmd, args) => execFileSync(cmd, args, { windowsHide: true, timeout: 120000 });
const fx = (name) => path.join(ROOT, "channel", "audio", "sfx", "el", name + ".mp3");

export function recordPreview(input, dir, log) {
  checkPreview(input);
  const lengths = {},
    tracks = [];
  const spoken = input.beats.filter((b) => b.kind !== "action");
  for (const [i, beat] of spoken.entries()) {
    const file = path.join(dir, beat.id + ".wav");
    const voice = input.voices[beat.actor ?? "narrator"];
    log("STEP", "voice", i + 1 + "/" + spoken.length + " " + beat.id + " " + voice);
    run("python", [
      path.join(cache, "synth-v3.py"),
      path.join(cache, "models/kokoro-v1.0.onnx"),
      path.join(cache, "voices/voices-v1.0.bin"),
      beat.text,
      voice,
      "0.98",
      file,
      "en-us",
    ]);
    const wav = readWav(file);
    if (!wav?.x.some((x) => Math.abs(x) > 0.01)) throw new Error("No speech in " + beat.id);
    lengths[beat.id] = wav.x.length / wav.sr;
  }
  const clock = previewClock(input, lengths);
  for (const b of clock.beats.filter((b) => b.kind !== "action")) {
    tracks.push({
      file: path.join(dir, b.id + ".wav"),
      at: b.t0,
      length: b.t1 - b.t0,
      level: -17,
      process: b.id === "call" ? "highpass=f=330,lowpass=f=3900,acompressor=threshold=0.07:ratio=4," : "",
    });
  }
  const voice = path.join(dir, "narration.wav");
  mix(tracks, clock.duration, voice);
  timeDialogue(clock.speech, readWav(voice));
  return clock;
}

export function day30Mix(dir, t, duration) {
  const cue = (id, at, length, level, fade) => ({ file: fx(id), at, length, level, fade });
  mix(
    [
      {
        file: path.join(ROOT, "channel/audio/bgm/suspense/gemini-suspense-01.mp3"),
        at: 0,
        length: t.click,
        level: -33,
        fade: 1.7,
      },
      cue("amb-pool-hall-echo", 0, t.wait, -36, 1),
      cue("dead-crowd-moan-far-wind", t.doubt, t.click - t.doubt, -32, 0.5),
      cue("breath-held-tense", t.wait, 1.9, -26, 0.25),
      cue("battery-clunk", t.click, 0.65, -24),
      cue("megaphone-click", t.call - 0.36, 0.34, -24),
      cue("dead-crowd-surge-hall", t.turn + 0.32, duration - t.turn - 0.32, -24),
      cue("footsteps-running-tarmac", t.rush - 0.3, 3.45, -23),
      cue("body-slam-glass", t.glass - 0.42, 0.7, -20),
      cue("glass-burst", t.glass, 1.54, -18, 0.28),
    ],
    duration,
    path.join(dir, "sound.wav"),
  );
}
