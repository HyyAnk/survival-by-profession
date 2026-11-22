// The channel's loudness pass (render.mjs, render-patch.mjs): measure, then one linear-normalized loudnorm pass to the
// target (−14 LUFS, true peak −1.5), AAC 256k 48 kHz.
import { spawnSync } from "node:child_process";

export function measureLoudness(input, target) {
  const m = spawnSync("ffmpeg", ["-hide_banner", "-i", input, "-af", `loudnorm=I=${target}:TP=-1.5:LRA=11:print_format=json`, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 26 });
  return JSON.parse(m.stderr.slice(m.stderr.lastIndexOf("{"), m.stderr.lastIndexOf("}") + 1));
}

/** ffmpeg output args for the second pass (audio only; the caller adds inputs, maps and the video codec) */
export function loudnormArgs(meas, target) {
  return ["-af",
    `loudnorm=I=${target}:TP=-1.5:LRA=11:measured_I=${meas.input_i}:measured_TP=${meas.input_tp}:measured_LRA=${meas.input_lra}:measured_thresh=${meas.input_thresh}:offset=${meas.target_offset}:linear=true`,
    "-c:a", "aac", "-b:a", "256k", "-ar", "48000"];
}
