#!/usr/bin/env node
/**
 * H3 Score & Spatial Ambience Engine (docs/h3-architecture.md).
 *
 * 1. Spatial Ambience Engine:
 *    Reads room/exterior metadata from set.mjs (`world.category`, `world.outdoor`, `world.lighting`, `world.rooms`,
 *    `world.prefabs`, `world.sky`, `world.name`) + `scene.json` (`actors`, `crowds`, `fx`, `todo`, `ambience`)
 *    and synthesizes a non-repeating, multi-take crossfaded room/exterior bed (`ambience_auto.wav`) levelled to
 *    MIX.ambience (-33 LUFS gap / -35+ LUFS under voice, >= 14.5 dB below narration) with smooth voice-aware ducking.
 *
 * 2. Music Cue & Tension Score Engine:
 *    Reads script beat tags ([HOOK], [COLD], [DANGER], [FIGHT], [BEAT], [TWIST], [MEMORY], scorecard, fileclosed)
 *    and compiled fights/overlays to plan `music_cues`, then mixes non-repeating full-length BGM tracks (`bgm_auto.wav`)
 *    across stages or whole parts with 4s crossfades, speech-band presence carve, and smooth voice ducking
 *    (bgm_volume_under_voice 0.11 / bgm_volume_open 0.32 in >= 1.2s pauses) ready for -14 LUFS mastering.
 *
 * Usage:
 *   node pipeline/h3/audio-score.mjs <stageOrEpisodeDir> [--dry-run] [--report] [--force] [--attach]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT, CHANNEL_DIR, ensureDir, readJson, writeJson, parseArgs, loadConfig } from "../lib/common.mjs";
import { MIX, measureLufs } from "../lib/sfxmix.mjs";
import { readWav } from "../lib/pauses.mjs";

const SR = 48000;
const HOP_S = 0.05;
const HOP = Math.round(SR * HOP_S); // 2400 samples = 50 ms
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;

function hash01(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

// ---------------------------------------------------------------------------
// Library Index & Take Discovery
// ---------------------------------------------------------------------------
let _libCache = null;
function loadAudioLibrary() {
  if (_libCache) return _libCache;
  const raw = readJson(path.join(CHANNEL_DIR, "audio", "library.json"), { items: [] });
  const exists = new Map();
  const items = [];
  const byId = new Map();
  const takesByBase = new Map();
  for (const it of raw.items || []) {
    if (!it?.id || !it?.file) continue;
    let ok = exists.get(it.file);
    if (ok === undefined) {
      ok = fs.existsSync(path.join(CHANNEL_DIR, "audio", it.file));
      exists.set(it.file, ok);
    }
    if (!ok) continue;
    items.push(it);
    byId.set(it.id, it);
    if (it.takeOf) {
      if (!takesByBase.has(it.takeOf)) takesByBase.set(it.takeOf, []);
      takesByBase.get(it.takeOf).push(it);
    }
  }
  _libCache = { items, byId, takesByBase };
  return _libCache;
}

function takesFor(baseId) {
  const lib = loadAudioLibrary();
  const base = lib.byId.get(baseId);
  if (!base) return [];
  const extras = lib.takesByBase.get(base.id) || [];
  return [base, ...extras];
}

function firstAvailable(ids = []) {
  const lib = loadAudioLibrary();
  for (const id of ids) {
    if (!id) continue;
    if (lib.byId.has(id)) return id;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Voice Envelope & Ducking Helpers (50 ms hop RMS, 400 ms smooth, 100 ms lookahead)
// ---------------------------------------------------------------------------
const _wavCache = new Map();
function readWavCached(wavPath) {
  if (!wavPath || !fs.existsSync(wavPath)) return null;
  const st = fs.statSync(wavPath);
  const key = `${path.resolve(wavPath)}|${st.size}|${st.mtimeMs}`;
  if (_wavCache.has(key)) return _wavCache.get(key);
  const w = readWav(wavPath);
  if (_wavCache.size > 4) _wavCache.clear();
  _wavCache.set(key, w);
  return w;
}

/**
 * Compute per-hop (50 ms) voice activity and smoothed voice dBFS over [offset, offset + duration].
 * Also derives open pauses >= 1.2 s for BGM swell.
 */
export function computeVoiceProfile({ wavPath = null, offset = 0, duration, voiceIntervals = [] }) {
  const nh = Math.max(1, Math.ceil(duration / HOP_S));
  const vr = new Float32Array(nh);
  const voiced = new Uint8Array(nh);

  const w = readWavCached(wavPath);
  if (w && w.x?.length && w.sr > 0) {
    const hopIn = Math.max(1, Math.round(w.sr * HOP_S));
    const startSample = Math.max(0, Math.round(offset * w.sr));
    for (let i = 0; i < nh; i++) {
      const a = startSample + i * hopIn;
      const b = Math.min(w.x.length, a + hopIn);
      if (b <= a) continue;
      let sum = 0;
      for (let j = a; j < b; j++) {
        const s = w.x[j];
        sum += s * s;
      }
      const rms = Math.sqrt(sum / (b - a));
      vr[i] = rms;
      if (rms > 0.006) voiced[i] = 1;
    }
  } else if (Array.isArray(voiceIntervals) && voiceIntervals.length) {
    for (const iv of voiceIntervals) {
      const i0 = Math.max(0, Math.floor((iv.start - 0.05) / HOP_S));
      const i1 = Math.min(nh, Math.ceil((iv.end + 0.05) / HOP_S));
      for (let i = i0; i < i1; i++) {
        vr[i] = 0.12; // ~ -18.4 dBFS nominal speech RMS
        voiced[i] = 1;
      }
    }
  }

  // Bridge brief intra-sentence pauses <= 300 ms (6 hops) so ducking stays steady across words
  const v2 = new Uint8Array(voiced);
  for (let i = 0; i < nh; i++) {
    if (voiced[i]) continue;
    let prev = false, next = false;
    for (let k = Math.max(0, i - 6); k < i; k++) if (voiced[k]) { prev = true; break; }
    for (let k = i + 1; k < Math.min(nh, i + 7); k++) if (voiced[k]) { next = true; break; }
    if (prev && next) v2[i] = 1;
  }

  // 400 ms moving RMS (8 hops) for smooth voice level estimate
  const vdb = new Float32Array(nh);
  for (let i = 0; i < nh; i++) {
    const a = Math.max(0, i - 4);
    const b = Math.min(nh, i + 4);
    let s2 = 0;
    for (let k = a; k < b; k++) s2 += vr[k] * vr[k];
    const meanRms = Math.sqrt(s2 / Math.max(1, b - a) + 1e-12);
    vdb[i] = 20 * Math.log10(meanRms);
  }

  // Extract open non-voiced gaps >= 1.2 s (24 hops) for BGM swell
  const openGaps = new Uint8Array(nh);
  let runStart = -1;
  for (let i = 0; i <= nh; i++) {
    const isQuiet = i < nh && !v2[i];
    if (isQuiet && runStart < 0) runStart = i;
    if (!isQuiet && runStart >= 0) {
      const lenS = (i - runStart) * HOP_S;
      if (lenS >= 1.2) {
        for (let k = runStart; k < i; k++) openGaps[k] = 1;
      }
      runStart = -1;
    }
  }

  const hasVoice = v2.some((x) => x === 1);
  return { nh, vr, v2, vdb, openGaps, hasVoice };
}

/**
 * Resolve voice intervals from stage/episode metadata when WAV isn't available or to supplement timeline.
 */
function collectVoiceIntervals({ stageDir = null, epCtx = null, offset = 0, duration = 0, scene = null }) {
  const out = [];
  if (epCtx?.tl?.entries?.length) {
    for (const e of epCtx.tl.entries) {
      if ((e.kind === "narration" || e.dialogue) && typeof e.start === "number" && typeof e.end === "number") {
        const s = e.start - offset;
        const en = e.end - offset;
        if (en > 0 && s < duration) out.push({ start: Math.max(0, s), end: Math.min(duration, en) });
      }
    }
  } else if (stageDir && fs.existsSync(path.join(stageDir, "timeline.json"))) {
    const tl = readJson(path.join(stageDir, "timeline.json"), {});
    for (const e of tl.entries || []) {
      if (typeof e.start === "number" && typeof e.end === "number") {
        const s = e.start - offset;
        const en = e.end - offset;
        if (en > 0 && s < duration) out.push({ start: Math.max(0, s), end: Math.min(duration, en) });
      }
    }
  }
  for (const sp of scene?.speech || []) {
    if (typeof sp.t0 === "number" && typeof sp.t1 === "number" && sp.t1 > sp.t0) {
      out.push({ start: Math.max(0, sp.t0), end: Math.min(duration, sp.t1) });
    }
  }
  out.sort((a, b) => a.start - b.start);
  const merged = [];
  for (const iv of out) {
    if (merged.length && iv.start - merged[merged.length - 1].end < 0.15) {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, iv.end);
    } else {
      merged.push({ ...iv });
    }
  }
  return merged;
}

// ---------------------------------------------------------------------------
// PCM WAV Reader / Gain Envelope Applicator (zero ffmpeg command-line limits)
// ---------------------------------------------------------------------------
function readStereoFloatWav(file) {
  const b = fs.readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error(`Invalid WAV: ${file}`);
  }
  let fmt = null;
  let off = 12;
  while (off + 8 <= b.length) {
    const id = b.toString("ascii", off, off + 4);
    const size = b.readUInt32LE(off + 4);
    const body = off + 8;
    if (id === "fmt ") {
      fmt = {
        format: b.readUInt16LE(body),
        channels: b.readUInt16LE(body + 2),
        sr: b.readUInt32LE(body + 4),
        bits: b.readUInt16LE(body + 14),
      };
    } else if (id === "data" && fmt) {
      const ch = fmt.channels || 2;
      const bytesPerSample = fmt.bits / 8;
      const frames = Math.floor(Math.min(size, b.length - body) / (bytesPerSample * ch));
      const L = new Float32Array(frames);
      const R = new Float32Array(frames);
      for (let i = 0; i < frames; i++) {
        const p = body + i * bytesPerSample * ch;
        const v0 = fmt.format === 3 ? b.readFloatLE(p) : fmt.bits === 16 ? b.readInt16LE(p) / 32768 : 0;
        const p1 = ch > 1 ? p + bytesPerSample : p;
        const v1 = fmt.format === 3 ? b.readFloatLE(p1) : fmt.bits === 16 ? b.readInt16LE(p1) / 32768 : 0;
        L[i] = v0;
        R[i] = v1;
      }
      return { sr: fmt.sr, frames, L, R };
    }
    off = body + size + (size % 2);
  }
  throw new Error(`Missing data chunk in WAV: ${file}`);
}

/** Apply linearly-interpolated 50 ms hop gain[] + safety soft-clip + 16-bit PCM WAV output. */
function writeDuckedPcm16Wav(rawFloatWav, hopGains, outWav, { fadeInS = 0.25, fadeOutS = 0.4 } = {}) {
  const { sr, frames, L, R } = readStereoFloatWav(rawFloatWav);
  const dataBytes = frames * 4; // 2 channels * 2 bytes
  const buf = Buffer.allocUnsafe(44 + dataBytes);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataBytes, 40);

  const hopSamples = Math.round(sr * HOP_S);
  const fadeInSamples = Math.max(1, Math.round(fadeInS * sr));
  const fadeOutSamples = Math.max(1, Math.round(fadeOutS * sr));
  const fadeOutStart = Math.max(0, frames - fadeOutSamples);
  const maxHop = hopGains.length - 1;

  for (let i = 0; i < frames; i++) {
    const hf = i / hopSamples;
    const h0 = Math.min(maxHop, Math.floor(hf));
    const h1 = Math.min(maxHop, h0 + 1);
    const frac = hf - h0;
    let g = hopGains[h0] + (hopGains[h1] - hopGains[h0]) * frac;
    if (i < fadeInSamples) g *= i / fadeInSamples;
    if (i >= fadeOutStart) g *= Math.max(0, (frames - i) / fadeOutSamples);

    let sL = L[i] * g;
    let sR = R[i] * g;
    // Soft knee limiter at 0.89 (-1 dBFS) so summed mixes never hard-clip
    const aL = Math.abs(sL);
    if (aL > 0.85) sL = Math.sign(sL) * (0.85 + Math.tanh((aL - 0.85) * 4) * 0.12);
    const aR = Math.abs(sR);
    if (aR > 0.85) sR = Math.sign(sR) * (0.85 + Math.tanh((aR - 0.85) * 4) * 0.12);

    const i16L = Math.max(-32768, Math.min(32767, Math.round(sL * 32767)));
    const i16R = Math.max(-32768, Math.min(32767, Math.round(sR * 32767)));
    const pos = 44 + i * 4;
    buf.writeInt16LE(i16L, pos);
    buf.writeInt16LE(i16R, pos + 2);
  }
  ensureDir(path.dirname(outWav));
  fs.writeFileSync(outWav, buf);
}

// ---------------------------------------------------------------------------
// 1. Spatial Ambience Classifier (from set.mjs / world.json + scene.json)
// ---------------------------------------------------------------------------
function inferHour(world, scene) {
  if (typeof world?.lighting?.hour === "number") return world.lighting.hour;
  const txt = `${world?.name || ""} ${scene?.title || ""}`;
  const m = txt.match(/\b(\d{1,2}):(\d{2})\b/);
  if (m) return Number(m[1]) + Number(m[2]) / 60;
  const preset = String(world?.lighting?.preset || "").toLowerCase();
  if (/night/.test(preset)) return 23;
  if (/dusk|dawn|overcastdusk/.test(preset)) return 18;
  return 12;
}

function inferCategory(world, scene) {
  if (world?.category) return String(world.category);
  const txt = `${world?.name || ""} ${scene?.title || ""} ${Object.keys(world?.rooms || {}).join(" ")}`.toLowerCase();
  if (/\b(?:sewer|storm\s*drain|culvert|cistern|pipe\s*shaft|drainage\s*tunnel|catacomb)\b/.test(txt)) return "sewer";
  if (/\b(?:metro|subway|underground|concourse|platform|tunnel)\b/.test(txt)) return "metro_station";
  if (/\b(?:police|precinct|custody|booking|cell\s*block|dispatch|locker\s*room)\b/.test(txt)) return "police_station";
  if (/\b(?:supermarket|grocery|market|mall|store|shop|cafe|mart)\b/.test(txt)) return "supermarket";
  if (/\b(?:hospital|clinic|triage|ward|icu|er)\b/.test(txt)) return "hospital";
  if (/\b(?:school|classroom|gymnasium|cafeteria)\b/.test(txt)) return "school";
  if (/\b(?:fire\s*station|firehouse|engine\s*bay)\b/.test(txt)) return "fire_station";
  if (/\b(?:warehouse|depot|hangar|factory|basement|storeroom)\b/.test(txt)) return "warehouse";
  if (/\b(?:office|control\s*room|server\s*room|bank)\b/.test(txt)) return "office";
  if (/\b(?:roof(?:top)?|terrace|helipad)\b/.test(txt)) return "roof";
  if (/\b(?:canal|harbor|harbour|quay|dock|wharf|pier|river)\b/.test(txt)) return "dock_water";
  if (/\b(?:park|woods|forest|garden|cemetery|lawn)\b/.test(txt)) return "park";
  if (/\b(?:street|road|avenue|highway|motorway|square|plaza|alley)\b/.test(txt)) return "street";
  if (/\b(?:parking|car\s*park|yard|courtyard)\b/.test(txt)) return "parking";
  if (/\b(?:apartment|house|home|cabin|hotel|residential)\b/.test(txt)) return "residential";
  return world?.outdoor ? "street" : "default_interior";
}

function skyWeatherActive(world) {
  const sky = world?.sky;
  if (!sky || sky.sound === false) return false;
  const k0 = sky.keys?.[0] || sky;
  const rain = Math.max(Number(k0.rain || 0), ...(sky.keys || []).map((k) => Number(k.rain || 0)));
  const windArr = [k0.wind, ...(sky.keys || []).map((k) => k.wind)].filter((w) => Array.isArray(w));
  const maxWind = windArr.reduce((m, w) => Math.max(m, Math.hypot(w[0] || 0, w[1] || 0)), 0);
  const inten = sky.intensity ?? 1;
  return rain * inten > 0.15 || maxWind > 1.8;
}

/**
 * Determine spatial ambience track(s) and acoustic profile for an H3 stage.
 * Returns null if explicitly disabled or silent test stage.
 */
export function resolveStageAmbience({ world = {}, scene = {} } = {}) {
  if (scene.ambience === false || scene.silent === true) return null;
  if (scene.audio?.ambience && scene.ambience !== true) return null;

  // Explicit string or object override
  if (typeof scene.ambience === "string") {
    const id = firstAvailable([scene.ambience]);
    if (!id) return null;
    const outdoor = world?.outdoor === true;
    return { id, secondary: null, vol: 1, outdoor, space: outdoor ? "outdoor" : "indoor", category: inferCategory(world, scene), reason: "scene.ambience" };
  }
  const explicitObj = scene.ambience && typeof scene.ambience === "object" ? scene.ambience : null;
  // Hand-built stages that already ship a mixed `fx.wav` stay untouched unless `scene.ambience` is explicitly requested
  if (scene.audio?.fx && !explicitObj && scene.ambience !== true) return null;
  // Silent motion/FX test stages with empty `scene.audio: {}` and no narration stay silent
  const hasNarration = Boolean(scene.audio?.narration);
  if (!hasNarration && !explicitObj && scene.ambience !== true && !scene.music_cues) return null;

  const category = inferCategory(world, scene);
  const outdoor = world?.outdoor === true || (!world?.rooms && /^(street|roof|dock_water|park|parking|yard)$/.test(category));
  const hour = inferHour(world, scene);
  const isNight = hour >= 20 || hour < 5;
  const isDusk = !isNight && (hour < 7 || hour >= 17);
  const roomNames = Object.keys(world?.rooms || {}).join(" ").toLowerCase();
  const txt = `${world?.name || ""} ${scene?.title || ""} ${roomNames}`.toLowerCase();
  const prefabs = world?.prefabs || [];
  const hasScreens = prefabs.some((p) => p?.type === "screen_wall") || /\b(control|dispatch|radio)\b/.test(txt);
  const hasWater = prefabs.some((p) => p?.type === "water") || /\b(flood|water|sewer|drain|drip|canal|river)\b/.test(txt);
  const hasPanicOrCrowds = (scene?.crowds || []).length > 0 || /\b(panic|horde|riot|stampede|swarm)\b/.test(txt);
  const hasDeadOrLost = Object.keys(scene?.actors || {}).some((id) => /^dead/i.test(id)) || /\b(dead|abandoned|empty|dark)\b/.test(txt);
  const disDay = Number(world?.city?.disaster?.day ?? 0);
  const skyActive = skyWeatherActive(world);

  let primaryCands = [];
  let secondaryCands = [];
  let space = outdoor ? "outdoor" : "room";
  let extraVol = 1.0;

  switch (category) {
    case "police_station":
      space = hasScreens ? "control" : "institutional";
      if (hasScreens) {
        primaryCands = isNight
          ? ["amb-control-room-night", "amb-control-room", "amb-office"]
          : ["amb-control-room", "amb-office", "amb-building-quiet"];
      } else if (/\b(dock|garage|sally)\b/.test(roomNames) && !/\b(booking|cells|corridor)\b/.test(roomNames)) {
        primaryCands = ["amb-loading-dock", "amb-building-night-hum", "amb-service-corridor"];
      } else {
        primaryCands = isNight
          ? ["amb-building-night-hum", "amb-service-corridor", "amb-foyer-night", "amb-stairwell-echo"]
          : ["amb-service-corridor", "amb-office", "amb-building-quiet"];
      }
      break;

    case "sewer":
      space = "tunnel";
      primaryCands = hasWater
        ? ["amb-tunnel-drip", "amb-basement-drip", "amb-pipe-shaft", "amb-underwater-tunnel"]
        : ["amb-pipe-shaft", "amb-tunnel-drip", "amb-basement-drip", "amb-storeroom"];
      secondaryCands = ["amb-basement-drip", "amb-pipe-shaft"];
      break;

    case "metro_station":
      space = "tunnel";
      primaryCands = hasWater
        ? ["amb-underwater-tunnel", "amb-tunnel-drip", "amb-subway-dead"]
        : ["amb-subway-dead", "amb-concourse-dark", "amb-pipe-shaft"];
      break;

    case "street":
      space = "street";
      if (hasPanicOrCrowds) {
        primaryCands = ["amb-city-panic-high", "amb-city-night-empty", "amb-city-day"];
      } else if (isNight) {
        primaryCands = ["amb-city-night-empty", "amb-night-city-far", "amb-backstreet-cold"];
      } else if (isDusk) {
        primaryCands = ["amb-city-square-dusk", "amb-city-night-empty", "amb-city-day"];
      } else {
        primaryCands = hasDeadOrLost
          ? ["amb-city-night-empty", "amb-motorway-day", "amb-city-day"]
          : ["amb-city-day", "amb-motorway-day", "amb-lane-afternoon"];
      }
      break;

    case "supermarket":
      space = "retail";
      if (hasPanicOrCrowds) {
        primaryCands = ["amb-mall-panic", "amb-mall-crowd", "amb-shop"];
      } else if (isNight || hasDeadOrLost || /\bdark\b/.test(txt)) {
        primaryCands = ["amb-dark-store", "amb-mart-dead", "amb-cold-room-hum", "amb-stockroom"];
      } else {
        primaryCands = ["amb-shop", "amb-cold-store-silent", "amb-stockroom"];
      }
      break;

    case "hospital":
      space = "institutional";
      primaryCands = isNight
        ? ["amb-hospital-generators", "amb-hospital", "amb-service-corridor"]
        : ["amb-hospital", "amb-service-corridor", "amb-building-quiet"];
      break;

    case "school":
      space = "institutional";
      primaryCands = hasPanicOrCrowds
        ? ["amb-school-yard-panic", "amb-service-corridor"]
        : isNight
          ? ["amb-canteen-night", "amb-building-night-hum", "amb-service-corridor"]
          : ["amb-classroom-hum", "amb-service-corridor", "amb-building-quiet"];
      break;

    case "fire_station":
      space = "institutional";
      primaryCands = isNight
        ? ["amb-building-night-hum", "amb-loading-dock", "amb-control-room-night"]
        : ["amb-loading-dock", "amb-building-quiet", "amb-control-room"];
      break;

    case "warehouse":
      space = "warehouse";
      primaryCands = hasWater
        ? ["amb-flood-carpark", "amb-basement-drip", "amb-storeroom"]
        : ["amb-loading-dock", "amb-storeroom", "amb-cold-room-hum", "amb-building-night-hum"];
      break;

    case "office":
      space = hasScreens ? "control" : "room";
      primaryCands = isNight
        ? ["amb-control-room-night", "amb-building-night-hum", "amb-foyer-night", "amb-office"]
        : ["amb-office", "amb-control-room", "amb-building-quiet"];
      break;

    case "residential":
      space = "room";
      primaryCands = isNight
        ? ["amb-building-night-hum", "amb-cabin-cold-dark", "amb-building-quiet"]
        : ["amb-building-quiet", "amb-kitchen-hum", "amb-office"];
      break;

    case "roof":
      space = "outdoor_wind";
      if (skyActive) {
        // sky_weather.wav already supplies storm/wind — pick subtle urban/night distant bed so they don't clash
        primaryCands = isNight ? ["amb-night-city-far", "amb-roof-night"] : ["amb-roof-after-storm", "amb-city-square-dusk"];
        extraVol = 0.72;
      } else {
        primaryCands = isNight
          ? ["amb-roof-night", "amb-roof-wind", "amb-wind"]
          : ["amb-roof-wind", "amb-roof-after-storm", "amb-wind"];
      }
      break;

    case "dock_water":
      space = "waterfront";
      primaryCands = isNight
        ? ["amb-boatyard-night", "amb-canal-towpath", "amb-river"]
        : ["amb-canal-towpath", "amb-river", "amb-harbour-dawn"];
      break;

    case "park":
      space = "outdoor";
      primaryCands = isNight
        ? ["amb-night-crickets", "amb-river", "amb-woods-day"]
        : isDusk
          ? ["amb-fields-dusk-wind", "amb-woods-day"]
          : ["amb-woods-day", "amb-dawn-birds", "amb-reeds-day-wind"];
      break;

    case "parking":
    case "yard":
      space = "outdoor";
      primaryCands = hasWater
        ? ["amb-flood-carpark", "amb-flood-yard-silent", "amb-city-night-empty"]
        : isNight || disDay >= 2
          ? ["amb-yard-rubble-dawn", "amb-city-night-empty", "amb-carpark-hum", "amb-night-city-far"]
          : ["amb-yard-rubble-dawn", "amb-carpark-hum", "amb-city-day"];
      break;

    default:
      space = outdoor ? "outdoor" : "room";
      primaryCands = outdoor
        ? (isNight || disDay >= 2 ? ["amb-city-night-empty", "amb-night-city-far", "amb-yard-rubble-dawn"] : ["amb-city-day", "amb-lane-afternoon"])
        : (isNight ? ["amb-building-night-hum", "amb-storeroom", "amb-dark-room"] : ["amb-building-quiet", "amb-office", "amb-storeroom"]);
      break;
  }

  // If indoor and rain is hitting outside without sky_weather covering indoor rain, softly blend window rain
  if (!outdoor && skyActive && !secondaryCands.length) {
    // sky_weather already renders indoor-lowpassed rain, so trim ambience slightly rather than doubling rain
    extraVol *= 0.78;
  }

  const chosenId = explicitObj?.id ? firstAvailable([explicitObj.id, ...primaryCands]) : firstAvailable(primaryCands);
  if (!chosenId) return null;
  const secId = explicitObj?.secondary
    ? firstAvailable([explicitObj.secondary])
    : secondaryCands.length
      ? firstAvailable(secondaryCands.filter((x) => x !== chosenId))
      : null;

  return {
    id: chosenId,
    secondary: secId,
    vol: (explicitObj?.vol ?? 1.0) * extraVol,
    outdoor,
    space,
    category,
    hour: r2(hour),
    skyActive,
    reason: explicitObj?.id ? "explicit" : `${category}/${isNight ? "night" : isDusk ? "dusk" : "day"}${hasWater ? "+water" : ""}${hasScreens ? "+screens" : ""}`,
  };
}

// ---------------------------------------------------------------------------
// 2. Non-Repeating Long Ambience Bed Assembly + Voice Ducking
// ---------------------------------------------------------------------------
function buildFilterForSpace(spec) {
  if (!spec) return [];
  const f = [];
  if (!spec.outdoor) {
    // Warm enclosed room tone: tame brittle highs so narration sits cleanly in front
    f.push("highshelf=f=4800:g=-3.0");
    if (spec.space === "tunnel") {
      // Subtle concrete/underground spatial reflection (never muddy)
      f.push("aecho=0.88:0.75:24|52:0.14|0.08");
    } else if (spec.space === "institutional" || spec.space === "warehouse") {
      f.push("aecho=0.90:0.78:18|38:0.10|0.05");
    }
  } else {
    f.push("highshelf=f=6500:g=-1.5");
  }
  return f;
}

function renderLoopBedGraph({ baseId, duration, seed, workDir, tag }) {
  const takes = takesFor(baseId);
  if (!takes.length) return null;
  const rawWav = path.join(workDir, `bed_${tag}.wav`);
  const D = Math.max(0.5, Number(duration));
  const h = parseInt(crypto.createHash("sha256").update(`${baseId}|${seed}|${takes.length}`).digest("hex").slice(0, 8), 16);

  const refPath = path.join(CHANNEL_DIR, "audio", takes[0].file);
  const refLufs = measureLufs(CHANNEL_DIR, refPath);
  const args = ["-hide_banner", "-loglevel", "error", "-y"];

  if (takes.length === 1) {
    const srcDur = takes[0].duration || 22;
    const off = ((h % 997) / 997) * Math.max(0, srcDur - 1.5);
    args.push("-stream_loop", "-1", "-ss", off.toFixed(2), "-i", refPath, "-t", D.toFixed(3));
    args.push("-af", `aresample=${SR},aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${D.toFixed(3)},asetpts=PTS-STARTPTS`);
  } else {
    const XC = 3.0;
    const seq = [];
    let cyc = 0;
    let firstOrder = takes
      .map((x, i) => ({ x, k: (Math.sin((h % 1000) + i * 7.13) * 43758.5453) % 1 }))
      .sort((a, b) => a.k - b.k)
      .map((o) => o.x);
    const startOff = ((h % 991) / 991) * Math.max(0, (firstOrder[0].duration || 22) - XC - 4);
    let len = -startOff;
    while (len < D + 1.5) {
      const order = cyc === 0
        ? firstOrder
        : takes
            .map((x, i) => ({ x, k: (Math.sin((h % 1000) + cyc * 31 + i * 7.13) * 43758.5453) % 1 }))
            .sort((a, b) => a.k - b.k)
            .map((o) => o.x);
      if (seq.length && order[0] === seq[seq.length - 1]) order.push(order.shift());
      for (const x of order) {
        seq.push(x);
        len += Math.max(4, (x.duration || 22) - XC);
        if (len >= D + 1.5) break;
      }
      cyc++;
    }
    for (let i = 0; i < seq.length; i++) {
      const fp = path.join(CHANNEL_DIR, "audio", seq[i].file);
      if (i === 0) args.push("-ss", startOff.toFixed(2));
      args.push("-i", fp);
    }
    const chainParts = [];
    for (let i = 0; i < seq.length; i++) {
      const fp = path.join(CHANNEL_DIR, "audio", seq[i].file);
      const lufs = measureLufs(CHANNEL_DIR, fp);
      const gainDb = clamp(refLufs - lufs, -12, 12);
      chainParts.push(`[${i}:a]aresample=${SR},aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${gainDb.toFixed(2)}dB[s${i}]`);
    }
    let last = "[s0]";
    for (let i = 1; i < seq.length; i++) {
      chainParts.push(`${last}[s${i}]acrossfade=d=${XC}:c1=qsin:c2=qsin[c${i}]`);
      last = `[c${i}]`;
    }
    chainParts.push(`${last}apad=whole_dur=${D.toFixed(3)},atrim=0:${D.toFixed(3)},asetpts=PTS-STARTPTS[out]`);
    args.push("-filter_complex", chainParts.join(";"), "-map", "[out]");
  }

  args.push("-ar", String(SR), "-ac", "2", "-c:a", "pcm_f32le", rawWav);
  const r = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ambience bed ffmpeg failed (${baseId}): ${(r.stderr || "").slice(-600)}`);
  return { rawWav, refLufs, takeCount: takes.length };
}

/**
 * Build a stage's spatial ambience WAV stem (`ambience_auto.wav`), non-repeating and voice-ducked.
 */
export async function buildStageAmbience({
  stageDir,
  world = null,
  scene = null,
  duration = null,
  outFile,
  voiceSource = null,
  voiceOffset = 0,
  voiceIntervals = null,
  seed = null,
  force = false,
}) {
  const dir = path.resolve(stageDir);
  const W = world || readJson(path.join(dir, "world.json"));
  const S = scene || readJson(path.join(dir, "scene.json"));
  const D = Number(duration ?? S.duration ?? 0);
  if (!(D > 0)) return null;

  const spec = resolveStageAmbience({ world: W, scene: S });
  if (!spec) {
    if (outFile && fs.existsSync(outFile)) fs.rmSync(outFile, { force: true });
    return null;
  }

  const narSrc = voiceSource || (S.audio?.narration ? path.join(dir, "audio", S.audio.narration) : null);
  const narExists = Boolean(narSrc && fs.existsSync(narSrc));
  const narStat = narExists ? fs.statSync(narSrc) : null;
  const ivs = Array.isArray(voiceIntervals)
    ? voiceIntervals
    : collectVoiceIntervals({ stageDir: dir, offset: voiceOffset, duration: D, scene: S });

  const takes = takesFor(spec.id);
  const secTakes = spec.secondary ? takesFor(spec.secondary) : [];
  const sig = crypto
    .createHash("sha1")
    .update(JSON.stringify({
      v: 1,
      spec,
      takes: takes.map((t) => t.id),
      secTakes: secTakes.map((t) => t.id),
      D: r3(D),
      seed: seed || path.basename(dir),
      nar: narExists ? `${narStat.size}:${narStat.mtimeMs}:${r3(voiceOffset)}` : ivs,
    }))
    .digest("hex")
    .slice(0, 12);

  const sigFile = `${outFile}.sig`;
  if (!force && fs.existsSync(outFile) && fs.existsSync(sigFile) && fs.readFileSync(sigFile, "utf8").trim() === sig) {
    return {
      file: path.basename(outFile),
      id: spec.id,
      secondary: spec.secondary,
      takes: takes.length,
      space: spec.space,
      reason: spec.reason,
      cached: true,
      sig,
    };
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "h3amb-"));
  try {
    const bedSeed = seed || `${path.basename(dir)}:${S.title || ""}`;
    const pri = renderLoopBedGraph({ baseId: spec.id, duration: D, seed: bedSeed, workDir, tag: "pri" });
    if (!pri) return null;

    let combinedRaw = pri.rawWav;
    const eq = buildFilterForSpace(spec);

    if (spec.secondary && secTakes.length) {
      const sec = renderLoopBedGraph({ baseId: spec.secondary, duration: D, seed: `${bedSeed}:sec`, workDir, tag: "sec" });
      if (sec) {
        const mixedWav = path.join(workDir, "mixed.wav");
        const secDeltaDb = pri.refLufs - sec.refLufs - 7.0; // secondary layer sits 7 dB below primary bed
        const af = [
          `[0:a]aformat=sample_fmts=fltp:channel_layouts=stereo[p]`,
          `[1:a]aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${secDeltaDb.toFixed(2)}dB[s]`,
          `[p][s]amix=inputs=2:normalize=0:duration=longest,atrim=0:${D.toFixed(3)}${eq.length ? `,${eq.join(",")}` : ""}[out]`,
        ].join(";");
        const rm = spawnSync(
          "ffmpeg",
          ["-hide_banner", "-loglevel", "error", "-y", "-i", pri.rawWav, "-i", sec.rawWav, "-filter_complex", af, "-map", "[out]", "-ar", String(SR), "-ac", "2", "-c:a", "pcm_f32le", mixedWav],
          { encoding: "utf8" }
        );
        if (rm.status !== 0) throw new Error(`ambience secondary mix failed: ${(rm.stderr || "").slice(-500)}`);
        combinedRaw = mixedWav;
      }
    } else if (eq.length) {
      const eqWav = path.join(workDir, "eq.wav");
      const re = spawnSync(
        "ffmpeg",
        ["-hide_banner", "-loglevel", "error", "-y", "-i", pri.rawWav, "-af", eq.join(","), "-ar", String(SR), "-ac", "2", "-c:a", "pcm_f32le", eqWav],
        { encoding: "utf8" }
      );
      if (re.status !== 0) throw new Error(`ambience spatial EQ failed: ${(re.stderr || "").slice(-500)}`);
      combinedRaw = eqWav;
    }

    // Compute target level + smooth voice-aware ducking (gap: -33 LUFS, >= 14.5 dB under voice)
    const gapDb = MIX.ambience.gap + (spec.skyActive ? -2.5 : 0) + 20 * Math.log10(Math.max(0.1, spec.vol || 1));
    const underFloorDb = MIX.ambience.under + (spec.skyActive ? -2.5 : 0) + 20 * Math.log10(Math.max(0.1, spec.vol || 1));
    const baseGainDb = clamp(gapDb - pri.refLufs, -28, 18);
    const baseLinear = Math.pow(10, baseGainDb / 20);

    const vp = computeVoiceProfile({
      wavPath: narExists ? narSrc : null,
      offset: voiceOffset,
      duration: D,
      voiceIntervals: ivs,
    });

    const rawDuckDb = new Float32Array(vp.nh);
    for (let i = 0; i < vp.nh; i++) {
      if (vp.v2[i]) {
        // Stereo narration plays +3 dB louder than mono sample RMS (pan=stereo|FL=FL+FC|FR=FR+FC)
        const stereoVoiceDb = vp.vdb[i] + 3.0;
        const wantDb = Math.min(underFloorDb, stereoVoiceDb - 14.5);
        rawDuckDb[i] = clamp(wantDb - gapDb, -8.0, -2.0);
      } else {
        rawDuckDb[i] = 0;
      }
    }
    // Smooth attack (~80 ms) & release (~500 ms) + 100 ms lookahead
    const smDb = new Float32Array(vp.nh);
    const att = 1 - Math.exp(-HOP_S / 0.08);
    const rel = 1 - Math.exp(-HOP_S / 0.50);
    let cur = 0;
    for (let i = 0; i < vp.nh; i++) {
      const tgt = rawDuckDb[i];
      cur += (tgt - cur) * (tgt < cur ? att : rel);
      smDb[i] = cur;
    }
    const hopGains = new Float32Array(vp.nh);
    for (let i = 0; i < vp.nh; i++) {
      const la = Math.min(smDb[i], smDb[Math.min(vp.nh - 1, i + 2)]);
      hopGains[i] = baseLinear * Math.pow(10, la / 20);
    }

    writeDuckedPcm16Wav(combinedRaw, hopGains, outFile, { fadeInS: 0.35, fadeOutS: 0.45 });
    fs.writeFileSync(sigFile, sig, "utf8");
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }

  return {
    file: path.basename(outFile),
    id: spec.id,
    secondary: spec.secondary,
    takes: takes.length,
    space: spec.space,
    reason: spec.reason,
    cached: false,
    sig,
  };
}

// ---------------------------------------------------------------------------
// 3. Script-Beat & Tension Score Planner (music_cues)
// ---------------------------------------------------------------------------
const MOOD_PRIORITY = {
  calm: 1,
  curious: 2,
  somber: 2,
  warm: 2,
  hopeful: 3,
  suspense: 4,
  tension: 5,
  climax: 6,
  ending: 6,
};

function mergeMusicCues(rawCues, maxDur) {
  const sorted = rawCues
    .filter((c) => c && c.mood && Number.isFinite(c.t0) && Number.isFinite(c.t1) && c.t1 > c.t0)
    .map((c) => ({
      ...c,
      t0: r3(Math.max(0, c.t0)),
      t1: r3(Math.min(maxDur, c.t1)),
    }))
    .filter((c) => c.t1 - c.t0 >= 1.5)
    .sort((a, b) => a.t0 - b.t0);

  const out = [];
  for (const c of sorted) {
    const prev = out[out.length - 1];
    if (prev && !c.noMerge && !prev.noMerge && c.t0 <= prev.t1 + 4.5) {
      const sameFamily = prev.mood === c.mood || (["suspense", "tension", "climax"].includes(prev.mood) && ["suspense", "tension", "climax"].includes(c.mood));
      if (sameFamily) {
        prev.t1 = r3(Math.max(prev.t1, c.t1));
        if ((MOOD_PRIORITY[c.mood] || 0) > (MOOD_PRIORITY[prev.mood] || 0)) prev.mood = c.mood;
        prev.vol = Math.max(prev.vol ?? 1, c.vol ?? 1);
        prev.reason = `${prev.reason}+${c.reason}`;
        if (c.to) prev.to = c.to;
        continue;
      }
      // Different mood: trim boundary cleanly so two cues don't fight each other
      if (c.t0 < prev.t1) {
        const mid = r3((prev.t1 + c.t0) * 0.5);
        prev.t1 = Math.max(prev.t0 + 1.5, mid);
        c.t0 = prev.t1;
      }
    }
    if (c.t1 - c.t0 >= 1.5) out.push({ ...c });
  }
  return out;
}

/**
 * Plan music cues for a single compiled stage from its lines (stage-local time a/b) + fight windows.
 */
export function planSceneMusicCues({ lines = [], fights = [], duration = 0, sceneStart = 0 } = {}) {
  if (!(duration > 0) || !lines.length) return [];
  const cues = [];
  const beatCountIn = (a, b) => lines.filter((l) => l.a >= a - 0.1 && l.b <= b + 0.1 && (l.tags || []).includes("BEAT")).length;

  // 1) Cold Open ([COLD])
  const coldLines = lines.filter((l) => (l.tags || []).includes("COLD"));
  if (coldLines.length) {
    const c0 = Math.max(0, coldLines[0].a - 0.4);
    const c1 = Math.min(duration, coldLines[coldLines.length - 1].b + 0.15);
    const intense = coldLines.some((l) => (l.tags || []).some((t) => t === "DANGER" || t === "FIGHT"));
    cues.push({
      t0: r3(c0),
      t1: r3(c1),
      from: coldLines[0].id,
      to: coldLines[coldLines.length - 1].id,
      mood: intense ? "suspense" : "curious",
      vol: 1.0,
      fadeIn: 0.6,
      fadeOut: 0.3,
      noMerge: true,
      reason: "cold_open",
    });
  }

  // 2) Opening Hook ([HOOK])
  const hookIdx = lines.findIndex((l) => (l.tags || []).includes("HOOK"));
  if (hookIdx >= 0) {
    const hLine = lines[hookIdx];
    const endLine = lines[Math.min(lines.length - 1, hookIdx + 2)];
    const t0 = Math.max(0, hLine.a - 0.5);
    const t1 = Math.min(duration, Math.max(hLine.b + 3.5, endLine.b + 1.0));
    cues.push({
      t0: r3(t0),
      t1: r3(t1),
      from: hLine.id,
      to: endLine.id,
      mood: "curious",
      vol: 0.95,
      reason: "hook",
    });
  }

  // 3) Fight blocks ([FIGHT] + combat lines)
  for (const f of fights || []) {
    const fLines = lines.slice(f.i0, f.i1 + 1);
    const fText = fLines.map((l) => l.text).join(" ");
    const beats = beatCountIn(f.t0, f.t1);
    const isClimax = beats >= 2 || f.t1 - f.t0 >= 22 || /\b(shotgun|rifle|horde|swarm|explosion|breach|collapse|flood|fire)\b/i.test(fText);
    cues.push({
      t0: r3(Math.max(0, f.t0 - 1.2)),
      t1: r3(Math.min(duration, f.t1 + 3.0)),
      from: fLines[0]?.id,
      to: fLines[fLines.length - 1]?.id,
      mood: isClimax ? "climax" : "tension",
      vol: isClimax ? 1.05 : 1.0,
      reason: isClimax ? "fight_climax" : "fight",
    });
  }

  // 4) Standalone [DANGER], [BEAT], [TWIST], [MEMORY] outside fights
  const inAnyFight = (l) => (fights || []).some((f) => l.a >= f.t0 - 0.05 && l.b <= f.t1 + 0.05);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (inAnyFight(l)) continue;
    const tags = l.tags || [];
    if (tags.includes("TWIST")) {
      cues.push({
        t0: r3(Math.max(0, l.a - 0.8)),
        t1: r3(Math.min(duration, Math.max(l.b + 4.0, l.a + 9.0))),
        from: l.id,
        to: l.id,
        mood: "climax",
        vol: 1.0,
        reason: "twist",
      });
    } else if (tags.includes("BEAT")) {
      cues.push({
        t0: r3(Math.max(0, l.a - 1.0)),
        t1: r3(Math.min(duration, Math.max(l.b + 3.2, l.a + 8.0))),
        from: l.id,
        to: l.id,
        mood: tags.includes("DANGER") ? "tension" : "suspense",
        vol: 0.95,
        reason: "beat",
      });
    } else if (tags.includes("DANGER")) {
      cues.push({
        t0: r3(Math.max(0, l.a - 0.8)),
        t1: r3(Math.min(duration, Math.max(l.b + 3.5, l.a + 8.5))),
        from: l.id,
        to: l.id,
        mood: "suspense",
        vol: 0.92,
        reason: "danger",
      });
    } else if (tags.includes("MEMORY")) {
      cues.push({
        t0: r3(Math.max(0, l.a - 0.6)),
        t1: r3(Math.min(duration, Math.max(l.b + 2.5, l.a + 7.5))),
        from: l.id,
        to: l.id,
        mood: "somber",
        vol: 0.9,
        reason: "memory",
      });
    }
  }

  return mergeMusicCues(cues, duration).map((c) => {
    // Ensure non-cold cues last at least 7.5 s so music never pops in/out abruptly
    if (!c.noMerge && c.t1 - c.t0 < 7.5) {
      c.t1 = r3(Math.min(duration, c.t0 + 7.5));
    }
    return c;
  });
}

/**
 * Plan continuous episode-level music cues across multiple places + ending (scorecard & fileclosed).
 */
export function planEpisodeMusicCues({ places = [], overlays = {}, duration = 0 } = {}) {
  const raw = [];
  for (const p of places) {
    const isRecap = p.look === "recap" || p.scene?.look === "recap";
    if (isRecap) continue; // seriesOpen / recap has its own sting & memory-filtered audio
    const sceneCues = p.scene?.music_cues;
    if (Array.isArray(sceneCues) && sceneCues.length) {
      for (const c of sceneCues) {
        const a = Number(c.t0 ?? 0);
        const b = Number(c.t1 ?? p.duration);
        if (a >= p.duration) continue;
        raw.push({
          ...c,
          t0: r3(p.start + a),
          t1: r3(p.start + Math.min(p.duration, b)),
        });
      }
    } else if (Array.isArray(p.scene?.todo)) {
      // Fallback for hand-authored stages without `scene.music_cues`: score any fight windows
      for (const td of p.scene.todo) {
        if (td.kind !== "fight") continue;
        raw.push({
          t0: r3(p.start + Math.max(0, td.t0 - 1.2)),
          t1: r3(p.start + Math.min(p.duration, td.t1 + 3.0)),
          mood: td.t1 - td.t0 >= 20 ? "climax" : "tension",
          vol: 1.0,
          reason: "todo_fight",
        });
      }
    }
  }

  const sc = overlays?.scorecard;
  const fc = overlays?.fileclosed;
  if (sc) {
    const scStart = Number(sc.start || 0);
    const scEnd = Number(sc.end ?? scStart + (sc.duration || 10));
    raw.push({
      t0: r3(scStart),
      t1: r3(fc ? Math.min(Number(fc.start || scEnd) + 0.8, scEnd + 0.8) : scEnd),
      mood: "calm",
      vol: 0.92,
      fadeIn: 1.0,
      fadeOut: fc ? 1.2 : 2.0,
      noMerge: true,
      reason: "scorecard",
    });
  }
  if (fc) {
    const fcStart = Number(fc.start || 0);
    const fcEnd = Number(fc.end ?? fcStart + (fc.duration || 8));
    raw.push({
      t0: r3(fcStart),
      t1: r3(Math.max(fcStart + 2.0, Math.min(duration || fcEnd, fcEnd) - 0.2)),
      mood: "ending",
      vol: 1.0,
      fadeIn: 1.2,
      fadeOut: 2.5,
      noMerge: true,
      reason: "fileclosed",
    });
  }

  return mergeMusicCues(raw, duration || 99999);
}

// ---------------------------------------------------------------------------
// 4. BGM Track Selection & Stem Mixing (Non-Repeating + Voice Ducking)
// ---------------------------------------------------------------------------
function pickBgmPool(want) {
  const lib = loadAudioLibrary();
  const bgm = lib.items.filter((x) => x.type === "bgm");
  if (!want) return [];
  const direct = bgm.find((x) => x.id === want);
  if (direct) return [direct];

  const tags = String(want).toLowerCase().split(/[,\s]+/).filter(Boolean);
  const real = bgm.filter((x) => !x.placeholder);
  const pool = real.some((x) => tags.some((t) => x.mood === t || (x.tags || []).includes(t))) ? real : bgm;
  const scored = pool
    .map((x) => ({ x, s: (x.mood === tags[0] ? 3 : 0) + tags.filter((t) => (x.tags || []).includes(t)).length }))
    .filter((o) => o.s > 0)
    .sort((a, b) => b.s - a.s);
  if (!scored.length) return [];

  const topMood = scored[0].x.mood;
  const sameMood = scored.filter((o) => (topMood ? o.x.mood === topMood : o.x === scored[0].x)).map((o) => o.x);
  const fullTracks = sameMood.filter((x) => !x.loop);
  return fullTracks.length ? fullTracks : sameMood;
}

function renderBgmCueSegment({ cue, seed, usedIds, workDir, idx }) {
  const pool = pickBgmPool(cue.mood);
  if (!pool.length) return null;
  const cueDur = Math.max(0.5, cue.t1 - cue.t0);

  // Rotate deterministically and avoid repeating the previously used track
  const h = Math.floor(hash01(`${seed}:${idx}:${cue.mood}`) * pool.length);
  const rotated = pool.slice(h).concat(pool.slice(0, h));
  const fresh = rotated.filter((x) => !usedIds.has(x.id));
  const ordered = fresh.length ? fresh.concat(rotated.filter((x) => usedIds.has(x.id))) : rotated;

  // Prefer a non-loop track long enough to cover the whole cue without any crossfade/loop
  const first = ordered.find((x) => !x.loop && x.duration >= cueDur) || ordered[0];
  usedIds.add(first.id);

  const outWav = path.join(workDir, `cue_${idx}.wav`);
  const fIn = clamp(cue.fadeIn ?? 1.4, 0.05, cueDur * 0.4);
  const fOut = clamp(cue.fadeOut ?? 1.8, 0.05, cueDur * 0.45);
  // Subtle presence dip at 2.4 kHz keeps narrator consonants crystal clear over instruments
  const carve = "equalizer=f=2400:t=q:w=1.2:g=-2.5";
  const fades = `afade=t=in:d=${fIn.toFixed(3)},afade=t=out:st=${Math.max(0, cueDur - fOut).toFixed(3)}:d=${fOut.toFixed(3)}`;

  let args;
  if (first.duration >= cueDur) {
    const src = path.join(CHANNEL_DIR, "audio", first.file);
    const lufs = measureLufs(CHANNEL_DIR, src);
    const normDb = clamp(-16 - lufs, -18, 18);
    const off = cue.offset != null
      ? Math.max(0, Number(cue.offset))
      : first.loop
        ? Math.floor(hash01(`${seed}:off:${idx}`) * Math.max(0, first.duration - 20))
        : 0;
    args = [
      "-hide_banner", "-loglevel", "error", "-y",
      "-ss", off.toFixed(2), "-i", src, "-t", cueDur.toFixed(3),
      "-af", `aresample=${SR},aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${normDb.toFixed(2)}dB,${carve},${fades}`,
    ];
  } else {
    // Chain distinct tracks of the same mood with 4 s crossfades so music never audibly loops
    const XC = first.loop ? 2.0 : 4.0;
    const seq = [];
    let len = 0;
    let k = 0;
    while (len < cueDur + 0.5) {
      const trk = ordered[k % ordered.length];
      seq.push(trk);
      len += Math.max(4, (trk.duration || 30) - (k === 0 ? 0 : XC));
      k++;
    }
    const inputs = seq.flatMap((t) => ["-i", path.join(CHANNEL_DIR, "audio", t.file)]);
    const parts = seq.map((t, j) => {
      const src = path.join(CHANNEL_DIR, "audio", t.file);
      const normDb = clamp(-16 - measureLufs(CHANNEL_DIR, src), -18, 18);
      return `[${j}:a]aresample=${SR},aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${normDb.toFixed(2)}dB[b${j}]`;
    });
    let last = "[b0]";
    for (let j = 1; j < seq.length; j++) {
      parts.push(`${last}[b${j}]acrossfade=d=${XC}:c1=${first.loop ? "qsin" : "tri"}:c2=${first.loop ? "qsin" : "tri"}[x${j}]`);
      last = `[x${j}]`;
    }
    parts.push(`${last}atrim=0:${cueDur.toFixed(3)},asetpts=PTS-STARTPTS,${carve},${fades}[out]`);
    args = ["-hide_banner", "-loglevel", "error", "-y", ...inputs, "-filter_complex", parts.join(";"), "-map", "[out]"];
  }

  args.push("-ar", String(SR), "-ac", "2", "-c:a", "pcm_f32le", outWav);
  const r = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`bgm cue ${idx} (${first.id}) failed: ${(r.stderr || "").slice(-600)}`);
  return { wav: outWav, trackId: first.id, mood: cue.mood, t0: cue.t0, t1: cue.t1, vol: cue.vol ?? 1, duck: cue.duck !== false };
}

/**
 * Build an episode or stage BGM WAV stem (`bgm_auto.wav`) from `music_cues`,
 * using non-repeating full tracks and smooth voice ducking (`bgm_volume_under_voice` / `bgm_volume_open`).
 */
export async function buildBgmStem({
  cues = [],
  duration,
  outFile,
  voiceSource = null,
  voiceOffset = 0,
  voiceIntervals = [],
  seed = "h3",
  force = false,
}) {
  const D = Number(duration || 0);
  if (!(D > 0) || !Array.isArray(cues) || !cues.length) {
    if (outFile && fs.existsSync(outFile)) fs.rmSync(outFile, { force: true });
    return null;
  }

  const validCues = mergeMusicCues(cues, D);
  if (!validCues.length) {
    if (outFile && fs.existsSync(outFile)) fs.rmSync(outFile, { force: true });
    return null;
  }

  const cfg = loadConfig();
  const underVol = Number(cfg.audio?.bgm_volume_under_voice ?? 0.11);
  const openVol = Number(cfg.audio?.bgm_volume_open ?? 0.32);

  const narExists = Boolean(voiceSource && fs.existsSync(voiceSource));
  const narStat = narExists ? fs.statSync(voiceSource) : null;
  const sig = crypto
    .createHash("sha1")
    .update(JSON.stringify({
      v: 1,
      cues: validCues,
      D: r3(D),
      underVol,
      openVol,
      seed,
      nar: narExists ? `${narStat.size}:${narStat.mtimeMs}:${r3(voiceOffset)}` : voiceIntervals,
    }))
    .digest("hex")
    .slice(0, 12);

  const sigFile = `${outFile}.sig`;
  if (!force && fs.existsSync(outFile) && fs.existsSync(sigFile) && fs.readFileSync(sigFile, "utf8").trim() === sig) {
    return {
      file: path.basename(outFile),
      cues: validCues,
      tracks: [],
      cached: true,
      sig,
    };
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "h3bgm-"));
  try {
    const usedIds = new Set();
    const rendered = [];
    for (let i = 0; i < validCues.length; i++) {
      const seg = renderBgmCueSegment({ cue: validCues[i], seed, usedIds, workDir, idx: i });
      if (seg) rendered.push(seg);
    }
    if (!rendered.length) return null;

    // Combine cue segments onto full duration timeline
    const rawTimelineWav = path.join(workDir, "bgm_raw.wav");
    const inputs = rendered.flatMap((s) => ["-i", s.wav]);
    const parts = rendered.map((s, i) => {
      const ms = Math.max(0, Math.round(s.t0 * 1000));
      return `[${i}:a]aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${(s.vol ?? 1).toFixed(3)},adelay=${ms}|${ms}[m${i}]`;
    });
    const mixFilter = `${parts.join(";")};${rendered.map((_, i) => `[m${i}]`).join("")}amix=inputs=${rendered.length}:normalize=0:dropout_transition=0,apad=whole_dur=${D.toFixed(3)},atrim=0:${D.toFixed(3)}[out]`;
    const rm = spawnSync(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-y", ...inputs, "-filter_complex", mixFilter, "-map", "[out]", "-ar", String(SR), "-ac", "2", "-c:a", "pcm_f32le", rawTimelineWav],
      { encoding: "utf8" }
    );
    if (rm.status !== 0) throw new Error(`bgm timeline mix failed: ${(rm.stderr || "").slice(-600)}`);

    // Smooth voice ducking curve: bgm_volume_under_voice (0.11) under voice, rising to bgm_volume_open (0.32) in >= 1.2s gaps
    const vp = computeVoiceProfile({
      wavPath: narExists ? voiceSource : null,
      offset: voiceOffset,
      duration: D,
      voiceIntervals,
    });
    const noDuckMap = new Uint8Array(vp.nh);
    for (const s of rendered) {
      if (!s.duck) {
        const i0 = Math.max(0, Math.floor(s.t0 / HOP_S));
        const i1 = Math.min(vp.nh, Math.ceil(s.t1 / HOP_S));
        for (let i = i0; i < i1; i++) noDuckMap[i] = 1;
      }
    }

    const rawGain = new Float32Array(vp.nh);
    for (let i = 0; i < vp.nh; i++) {
      if (noDuckMap[i] || !vp.hasVoice) {
        rawGain[i] = openVol;
      } else {
        rawGain[i] = vp.openGaps[i] ? openVol : underVol;
      }
    }
    // Lookahead 150 ms (3 hops) so BGM ducks smoothly right before voice onset
    const targetGain = new Float32Array(vp.nh);
    for (let i = 0; i < vp.nh; i++) {
      targetGain[i] = Math.min(rawGain[i], rawGain[Math.min(vp.nh - 1, i + 3)]);
    }
    const hopGains = new Float32Array(vp.nh);
    const att = 1 - Math.exp(-HOP_S / 0.14); // ~140 ms dip
    const rel = 1 - Math.exp(-HOP_S / 0.35); // ~350 ms swell
    let cur = targetGain[0] ?? underVol;
    for (let i = 0; i < vp.nh; i++) {
      const tgt = targetGain[i];
      cur += (tgt - cur) * (tgt < cur ? att : rel);
      hopGains[i] = cur;
    }

    writeDuckedPcm16Wav(rawTimelineWav, hopGains, outFile, { fadeInS: 0.1, fadeOutS: 0.2 });
    fs.writeFileSync(sigFile, sig, "utf8");

    return {
      file: path.basename(outFile),
      cues: rendered.map((r) => ({ mood: r.mood, track: r.trackId, t0: r.t0, t1: r.t1, vol: r.vol })),
      tracks: rendered.map((r) => r.trackId),
      cached: false,
      sig,
    };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 5. CLI Entrypoint (Stage or Multi-Place Episode)
// ---------------------------------------------------------------------------
async function main() {
  const args = parseArgs();
  const target = args._[0];
  if (!target) {
    console.error("Usage: node pipeline/h3/audio-score.mjs <stageOrEpisodeDir> [--dry-run] [--report] [--force] [--attach]");
    process.exit(1);
  }
  const dir = path.resolve(target);
  const epManifestPath = path.join(dir, "h3_episode.json");
  const isMulti = fs.existsSync(epManifestPath);

  if (isMulti) {
    const man = readJson(epManifestPath);
    let cursor = man.overlays?.seriesOpen ? Number(man.overlays.seriesOpen.end ?? (man.overlays.seriesOpen.start || 0) + (man.overlays.seriesOpen.duration || 4.2)) : 0;
    const epPlaces = (man.places || []).map((p) => {
      const pDir = path.resolve(dir, p.dir || path.join("places", p.id));
      const sc = readJson(path.join(pDir, "scene.json"));
      const dur = Number(p.duration ?? (Array.isArray(p.window) ? (p.window[1] - p.window[0]) / Math.max(0.05, Number(p.speed ?? 1)) + Number(p.hold || 0) : sc.duration));
      const start = p.start != null ? Number(p.start) : cursor;
      cursor = start + dur;
      return { id: p.id, dir: pDir, scene: sc, start, duration: dur, look: p.look || sc.look || null };
    });
    const epDur = Math.max(cursor, Number(man.duration || 0), Number(man.overlays?.fileclosed?.end || 0), Number(man.overlays?.scorecard?.end || 0));
    const nar = man.audio?.narration ? path.join(dir, "audio", man.audio.narration) : null;
    const cues = Array.isArray(man.music_cues) && man.music_cues.length
      ? man.music_cues
      : planEpisodeMusicCues({ places: epPlaces, overlays: man.overlays || {}, duration: epDur });

    console.log(`[H3 SCORE EPISODE] ${path.basename(dir)} (${epPlaces.length} places, ${epDur.toFixed(1)}s)`);
    for (const p of epPlaces) {
      const w = readJson(path.join(p.dir, "world.json"));
      const sp = resolveStageAmbience({ world: w, scene: p.scene });
      console.log(`  place ${p.id.padEnd(22)} ${p.duration.toFixed(1).padStart(6)}s -> amb=${sp ? `${sp.id}${sp.secondary ? `+${sp.secondary}` : ""} (${sp.reason})` : "none"}`);
      if (!args["dry-run"] && sp) {
        await buildStageAmbience({
          stageDir: p.dir,
          world: w,
          scene: p.scene,
          duration: p.duration,
          outFile: path.join(dir, "audio", `${p.id}_ambience.wav`),
          voiceSource: nar,
          voiceOffset: p.start,
          force: !!args.force,
        });
      }
    }
    console.log(`  music cues (${cues.length}):`);
    for (const c of cues) console.log(`    ${c.t0.toFixed(2).padStart(7)}–${c.t1.toFixed(2).padStart(7)}s  ${c.mood.padEnd(9)} (${c.reason || "cue"})`);
    if (!args["dry-run"] && cues.length) {
      const outBgm = path.join(dir, "audio", "bgm_auto.wav");
      const res = await buildBgmStem({
        cues,
        duration: epDur,
        outFile: outBgm,
        voiceSource: nar,
        seed: path.basename(dir),
        force: !!args.force,
      });
      if (res) console.log(`  -> bgm: ${outBgm} [${res.tracks.join(", ") || "cached"}]`);
    }
    return;
  }

  // Single stage
  const world = readJson(path.join(dir, "world.json"));
  const sceneFile = path.join(dir, "scene.json");
  const scene = readJson(sceneFile);
  const D = Number(scene.duration || 0);
  const sp = resolveStageAmbience({ world, scene });
  const cues = Array.isArray(scene.music_cues) ? scene.music_cues : [];

  console.log(`[H3 SCORE STAGE] ${path.basename(dir)} (${D.toFixed(1)}s) -> amb=${sp ? `${sp.id}${sp.secondary ? `+${sp.secondary}` : ""} [${sp.space}, ${sp.reason}]` : "none"}, music_cues=${cues.length}`);
  if (args.report || args["dry-run"]) {
    for (const c of cues) console.log(`  cue ${c.t0.toFixed(2)}–${c.t1.toFixed(2)}s  ${c.mood} (${c.reason || ""})`);
  }
  if (args["dry-run"]) return;

  ensureDir(path.join(dir, "audio"));
  const nar = scene.audio?.narration ? path.join(dir, "audio", scene.audio.narration) : null;
  let updated = false;
  if (sp) {
    const outAmb = path.join(dir, "audio", "ambience_auto.wav");
    const r = await buildStageAmbience({ stageDir: dir, world, scene, duration: D, outFile: outAmb, voiceSource: nar, force: !!args.force });
    if (r) {
      console.log(`  ambience -> ${outAmb} (${r.id}, ${r.takes} take(s)${r.cached ? ", cached" : ""})`);
      if (args.attach) { scene.audio = { ...(scene.audio || {}), ambience: "ambience_auto.wav" }; updated = true; }
    }
  }
  if (cues.length) {
    const outBgm = path.join(dir, "audio", "bgm_auto.wav");
    const r = await buildBgmStem({ cues, duration: D, outFile: outBgm, voiceSource: nar, seed: path.basename(dir), force: !!args.force });
    if (r) {
      console.log(`  bgm -> ${outBgm} (${r.tracks.join(", ") || "cached"})`);
      if (args.attach) { scene.audio = { ...(scene.audio || {}), bgm: "bgm_auto.wav" }; updated = true; }
    }
  }
  if (updated) writeJson(sceneFile, scene);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
