// SFX mastering + voice-aware placement (owner 2026-10-17: a loud alarm bell under the narration made the voice
// unintelligible and sounded harsh). Every one-shot SFX file is measured once (integrated LUFS, cached), levelled to a
// per-class target, softened (high-shelf cut, low-pass on loud classes) and faded; the builder then keeps loud cues out
// of the narration (they end before the voice comes in) and pulls any cue that does play under the voice well down.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";

// Effective loudness targets (the narration sits around -16 LUFS before the final -14 LUFS master)
export const MIX = {
  loud: { gap: -23, under: -30 }, // alarms, sirens, horns, bells, screams, crashes, impacts, stampedes
  normal: { gap: -24, under: -30 },
  soft: { gap: -27, under: -32 }, // clicks, ticks, rustles, drips, beeps, keys
  step: { gap: -35, under: -40 }, // footsteps: subtle grounded texture, well under narration (-23 LUFS)
  ambience: { gap: -33, under: -35 }, // scene loops run under everything
};
const LOUD = /alarm|siren|horn|bell|scream|stampede|horde|crash|glass-break|impact|hit-|explosion|gunshot|slam|bang|burst|roar|shatter|thud|clang|ram|gush/;
const SOFT = /click|tick|step|footstep|tink|drip|rustle|beep|key|lock|paper|creak|whisper|breath|crunch|knock|spray/;

/** Mix class of a library item: auto-foley footsteps take dedicated `step` curve before explicit `mix`. */
export function mixClass(item) {
  if (/^fol-step-/.test(item.id)) return "step";
  if (item.mix) return item.mix;
  if (item.loop || /^amb-/.test(item.id)) return "ambience";
  if (LOUD.test(item.id)) return "loud";
  if (/(^|-)footsteps?(-|$)|(^|-)steps?(-|$)/.test(item.id)) return "step";
  if (SOFT.test(item.id)) return "soft";
  return "normal";
}

const cachePath = (channelDir) => path.join(channelDir, "audio", "loudness_cache.json");
let cache = null;
/** Integrated loudness of a file (LUFS), cached by path + size. Short transient clips (< 0.4 s) fall back to volumedetect instead of -40. */
export function measureLufs(channelDir, file) {
  cache = cache || (fs.existsSync(cachePath(channelDir)) ? JSON.parse(fs.readFileSync(cachePath(channelDir), "utf8")) : {});
  const st = fs.statSync(file);
  const key = `${path.relative(channelDir, file)}|${st.size}`;
  if (cache[key] !== undefined) return cache[key];
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" });
  const I = Number((r.stderr.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)?.[0]);
  const M = Math.max(...[...r.stderr.matchAll(/M:\s*(-?[\d.]+)/g)].map((m) => Number(m[1])).filter((x) => x > -70), -70);
  let v;
  if (Number.isFinite(I) && I > -60) {
    v = I;
  } else if (M > -70) {
    v = M - 3;
  } else {
    const vd = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
    const mean = Number((vd.stderr.match(/mean_volume:\s*(-?[\d.]+)/) || [])[1]);
    const max = Number((vd.stderr.match(/max_volume:\s*(-?[\d.]+)/) || [])[1]);
    v = Number.isFinite(mean) && Number.isFinite(max) ? Math.max(mean, max - 12) : Number.isFinite(mean) ? mean : -20;
    v = Number(v.toFixed(1));
  }
  cache[key] = v;
  fs.writeFileSync(cachePath(channelDir), JSON.stringify(cache, null, 1));
  return v;
}

/**
 * Write a mastered copy of a one-shot SFX into the project: levelled to `target` LUFS, softened, trimmed to `dur`
 * with a short fade-in and a fade-out over the last ~0.35 s. Returns the project-relative path.
 */
export function masteredSfx({ channelDir, projectDir, item, target, dur }) {
  const src = path.join(channelDir, "audio", item.file);
  const lufs = measureLufs(channelDir, src);
  const gainDb = Math.max(-30, Math.min(24, target - lufs));
  const cls = mixClass(item);
  const d = Math.max(0.15, dur);
  // library `fit: true` (owner-supplied standard sounds, e.g. rewind-std 2026-11-21): stretched to the cue length (atempo, pitch kept,
  // ×0.8 at most), its own timbre kept (no high-shelf) and only a short fade so its own stop at the end still reads
  const tempo = item.fit && d > item.duration ? Math.max(0.8, item.duration / d) : 1;
  const fadeOut = item.fit ? Math.min(0.08, d * 0.1) : Math.min(0.35, d * 0.4);
  const filters = [
    ...(tempo < 1 ? [`atempo=${tempo.toFixed(4)}`] : []),
    `volume=${gainDb.toFixed(1)}dB`,
    ...(cls === "step" ? ["highshelf=f=3800:g=-7"] : item.fit ? [] : ["highshelf=f=5000:g=-5"]), // soften steps & take edge off every SFX
    ...(cls === "loud" ? ["lowpass=f=9000", "acompressor=threshold=-18dB:ratio=3:attack=5:release=120"] : []),
    "afade=t=in:d=0.015",
    `afade=t=out:st=${(d - fadeOut).toFixed(3)}:d=${fadeOut.toFixed(3)}`,
    "alimiter=limit=0.89",
  ].join(",");
  const tag = crypto.createHash("sha1").update(`${item.file}|${target}|${d.toFixed(2)}|${filters}`).digest("hex").slice(0, 8);
  const rel = `assets/sfx/m_${item.id}_${tag}.mp3`;
  const out = path.join(projectDir, rel);
  if (!fs.existsSync(out)) {
    const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-t", d.toFixed(3), "-af", filters, "-ar", "48000", "-b:a", "192k", out], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`sfx master failed (${item.id}): ${r.stderr}`);
  }
  return rel;
}

/**
 * Voice-aware placement for one cue. `voice` = narration intervals [{start,end}] in the same (local) time base.
 * Loud cues that start before a line are cut to end just as the voice comes in; cues that would play under the voice
 * are pulled down to the class's `under` target (and loud ones are kept short).
 * Returns { dur, target, under }.
 */
export function placeCue({ cls, t, dur, voice }) {
  const tgt = MIX[cls] || MIX.normal;
  const speaking = voice.find((v) => t >= v.start - 0.05 && t < v.end);
  if (speaking) return { dur: cls === "loud" ? Math.min(dur, 1.4) : dur, target: tgt.under, under: true };
  const next = voice.find((v) => v.start > t);
  if (next && t + dur > next.start) {
    if (cls === "loud" || cls === "normal") return { dur: Math.max(0.3, next.start + 0.15 - t), target: tgt.gap, under: false };
    return { dur, target: tgt.under, under: true };
  }
  return { dur, target: tgt.gap, under: false };
}
