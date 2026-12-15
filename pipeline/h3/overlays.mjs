// Shared H3 Overlay, Ending & Sequel Opening Engine.
// Used by both pipeline/h3/episode.mjs (multi-place episodes / parts) and pipeline/h3/build.mjs (single stages).
// Reuses the channel's canonical overlay HTML/CSS/GSAP builders (pipeline/lib/overlays.mjs), sequel helper
// (pipeline/lib/sequel.mjs), world ending kits (channel/style/ending/<W##>/), and audio mastering (pipeline/lib/sfxmix.mjs).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT, CHANNEL_DIR, loadConfig, readJson, ensureDir, sha, episodeDir } from "../lib/common.mjs";
import { MIX, mixClass, measureLufs, masteredSfx, placeCue } from "../lib/sfxmix.mjs";
import { readWav } from "../lib/pauses.mjs";
import {
  SEGMENT_CSS,
  escapeHtml,
  sitbar,
  dayCard,
  statusCard,
  survivalRuleCard,
  ruleCard,
  scorecard,
  fileClosedCard,
  seriesOpenCard,
} from "../lib/overlays.mjs";
import { seriesOf, prevFileCard, seriesOpenTimes } from "../lib/sequel.mjs";

const PIPELINE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fx3 = (n) => Number(n).toFixed(3);
const scoreText = (s) => {
  if (!s) return "?/10";
  let idx = s.index;
  if (idx == null) {
    const vals = [s.trapped ?? s.solo, s.breakout, s.together, s.alone, s.in_a_group, s.long_run]
      .filter((v) => typeof v === "number" && Number.isFinite(v));
    if (vals.length) idx = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  return `${idx ?? "?"}/${s.profile != null || s.expected != null || (idx != null && idx > 10) ? 100 : 10}`;
};

function placeFile(src, dst) {
  if (!src || !fs.existsSync(src)) return false;
  ensureDir(path.dirname(dst));
  if (fs.existsSync(dst)) {
    const a = fs.statSync(src);
    const b = fs.statSync(dst);
    if (a.size === b.size && a.mtimeMs <= b.mtimeMs) return true;
    fs.unlinkSync(dst);
  }
  try {
    fs.linkSync(src, dst);
  } catch {
    fs.copyFileSync(src, dst);
  }
  return true;
}

/** Find the enclosing episode.json + timeline.json if `dir` is an episode root or `<ep>/h3/pNN` or `<ep>/h3/stages/sNN`. */
export function findEpisodeContext(dirInput) {
  let cur = path.resolve(dirInput);
  for (let i = 0; i < 4; i++) {
    const epPath = path.join(cur, "episode.json");
    if (fs.existsSync(epPath)) {
      return {
        epRoot: cur,
        ep: readJson(epPath),
        tl: readJson(path.join(cur, "timeline.json"), null),
      };
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return { epRoot: null, ep: null, tl: null };
}

/** Low-pass + reverb treatment for recap SFX / ambience / foley stems (docs/series-sequel.md §3). */
export function applyRecapAudioFilter(srcAbs, outAbs) {
  if (fs.existsSync(outAbs) && fs.statSync(outAbs).mtimeMs >= fs.statSync(srcAbs).mtimeMs) return true;
  ensureDir(path.dirname(outAbs));
  const r = spawnSync(
    "ffmpeg",
    [
      "-hide_banner", "-loglevel", "error", "-y", "-i", srcAbs,
      "-af", "lowpass=f=3000,lowpass=f=3000,aecho=0.8:0.55:60|130:0.32|0.18,volume=-2dB,alimiter=limit=0.89",
      "-ar", "48000", "-ac", "2", outAbs,
    ],
    { encoding: "utf8" }
  );
  return r.status === 0 && fs.existsSync(outAbs);
}

/** Extract speech intervals [{start, end}] for voice-aware SFX ducking. */
function detectVoiceIntervals({ epCtx, compiledFrom, duration, narrationWavPath }) {
  if (epCtx?.tl?.entries?.length) {
    const offset = Number(compiledFrom || 0);
    return epCtx.tl.entries
      .filter((e) => e.kind === "narration" && e.end > offset && e.start < offset + duration)
      .map((e) => ({ start: Math.max(0, e.start - offset), end: Math.min(duration, e.end - offset) }));
  }
  if (narrationWavPath && fs.existsSync(narrationWavPath)) {
    try {
      const { samples, sr } = readWav(narrationWavPath);
      const step = Math.max(1, Math.floor(sr * 0.05));
      const out = [];
      let inVoice = false;
      let vStart = 0;
      for (let i = 0; i < samples.length; i += step) {
        let rms = 0;
        const end = Math.min(samples.length, i + step);
        for (let j = i; j < end; j++) rms += samples[j] * samples[j];
        rms = Math.sqrt(rms / Math.max(1, end - i));
        const t = i / sr;
        if (!inVoice && rms > 0.015) {
          inVoice = true;
          vStart = t;
        } else if (inVoice && rms < 0.008) {
          inVoice = false;
          if (t - vStart >= 0.12) out.push({ start: vStart, end: t });
        }
      }
      if (inVoice) out.push({ start: vStart, end: samples.length / sr });
      return out;
    } catch {}
  }
  return [];
}

function loadAudioLib() {
  const lib = readJson(path.join(CHANNEL_DIR, "audio", "library.json"), { items: [] });
  lib.items = (lib.items || []).filter((x) => !x.file || fs.existsSync(path.join(CHANNEL_DIR, "audio", x.file)));
  return lib;
}

const SOURCE_RANK = (x) => (/elevenlabs/.test(x.source || "") ? 3 : /user/.test(x.source || "") ? 3 : /Pixabay/.test(x.source || "") ? 2 : 1);

function findSfxItem(lib, name) {
  const n = String(name).toLowerCase();
  const items = lib.items.filter((x) => x.type === "sfx");
  const exact = items.find((x) => x.id === n);
  if (exact) return exact;
  const tagged = items.filter((x) => (x.tags || []).includes(n)).sort((a, b) => SOURCE_RANK(b) - SOURCE_RANK(a));
  if (tagged.length) return tagged[0];
  const words = n.split(/[-\s_]+/);
  let hit = null;
  let best = 0;
  for (const x of items) {
    const score = words.filter((w) => (x.tags || []).includes(w) || x.id.includes(w)).length + SOURCE_RANK(x) * 0.01;
    if (score >= 1 && score > best) {
      best = score;
      hit = x;
    }
  }
  return hit;
}

function musicStingFile(videoDir, item, dur, seed) {
  const off = ((parseInt(sha(`${item.id}|${seed}`).slice(0, 6), 16) % 1000) / 1000) * Math.max(0, (item.duration || 30) * 0.5 - dur);
  const rel = `assets/sfx/sting_${item.id}_${off.toFixed(1)}_${dur.toFixed(1)}.mp3`;
  const out = path.join(videoDir, rel);
  if (fs.existsSync(out)) return rel;
  ensureDir(path.dirname(out));
  const r = spawnSync(
    "ffmpeg",
    [
      "-hide_banner", "-loglevel", "error", "-y",
      "-ss", off.toFixed(2), "-i", path.join(CHANNEL_DIR, "audio", item.file),
      "-t", dur.toFixed(2),
      "-af", `afade=t=in:d=0.25,afade=t=out:st=${Math.max(0.3, dur - 1.2).toFixed(2)}:d=1.2`,
      "-ar", "48000", "-b:a", "192k", out,
    ],
    { encoding: "utf8" }
  );
  return r.status === 0 && fs.existsSync(out) ? rel : null;
}

/**
 * Build all H3 overlays, ending cards, sequel opening, and mastered overlay SFX for a composition.
 *
 * `places`: [{ id, dir, scene, start, duration, look?, transition?, recap?, stripBar? }]
 * `rootOverlays`: { situationBars?, dayCards?, ruleCards?, scorecard?, fileclosed?, seriesOpen?, world?, job?, worldName?, scores?, days? }
 */
export function buildH3Overlays({
  compDir,
  videoDir,
  assetsDir,
  places = [],
  rootOverlays = {},
  compiledFrom = 0,
  narrationWavPath = null,
  trackBase = 20,
  audioTrackBase = 100,
  duration: totalDuration = 0,
}) {
  const cfg = loadConfig();
  const epCtx = findEpisodeContext(compDir);
  const front = epCtx.ep?.front || {};
  const worldId = String(rootOverlays.world || front.world?.id || "W01").toUpperCase();
  const worldName = String(rootOverlays.worldName || front.world?.name || "").toUpperCase();
  const jobRaw = rootOverlays.job || front.profession?.name || "";
  const jobUpper = String(jobRaw).toUpperCase();
  const daysSpan = String(rootOverlays.days || front.days || "");
  const scores = rootOverlays.scores ?? front.scores ?? null;
  const endFade = Number(rootOverlays.endFade ?? cfg.edit?.end_fade_s ?? 3.4);

  const lib = loadAudioLib();
  const pick = (...ids) => ids.find((id) => lib.items.some((x) => x.id === id)) || ids[ids.length - 1];
  const voice = detectVoiceIntervals({ epCtx, compiledFrom, duration: totalDuration, narrationWavPath });

  const sfxQueue = [];
  const audioTags = [];
  const lanesEnd = [];
  const allocAudioTrack = (t, d) => {
    let i = lanesEnd.findIndex((end) => end <= t);
    if (i < 0) i = lanesEnd.push(0) - 1;
    lanesEnd[i] = t + d + 0.01;
    return audioTrackBase + i;
  };

  let sfxCounter = 0;
  const addSfx = (name, t, vol = 1, maxDur) => {
    if (!Number.isFinite(t) || t < -0.05 || t >= totalDuration) return;
    const item = findSfxItem(lib, name);
    if (!item) return;
    const start = Math.max(0, t);
    const room = Math.max(0.15, totalDuration - start);
    const baseDur = Number(item.duration || item.dur || maxDur || 1.5);
    const cap = maxDur ? Number(maxDur) : baseDur;
    let d = Math.min(item.fit ? Math.min(baseDur / 0.8, cap) : baseDur, cap, room);
    if (!Number.isFinite(d) || d <= 0) d = Math.min(cap, room, 1.5);
    const pl = placeCue({ cls: mixClass(item), t: start, dur: d, voice });
    d = Math.max(0.15, Math.min(Number.isFinite(pl?.dur) ? pl.dur : d, room));
    if (!Number.isFinite(d)) {
      throw new Error(`Invalid SFX dur (${name}): t=${t}, start=${start}, total=${totalDuration}, room=${room}, baseDur=${baseDur}, cap=${cap}, pl=${JSON.stringify(pl)}`);
    }
    ensureDir(path.join(assetsDir, "sfx"));
    const rel = masteredSfx({ channelDir: CHANNEL_DIR, projectDir: videoDir, item, target: pl.target, dur: d });
    const v = Math.min(2.4, vol).toFixed(3);
    audioTags.push(
      `      <audio id="ov-sfx-${++sfxCounter}" src="${rel}" data-start="${fx3(start)}" data-duration="${fx3(d)}" data-track-index="${allocAudioTrack(start, d)}" data-volume="${v}" preload="auto"></audio>`
    );
    sfxQueue.push({ name: item.id, t: start, dur: d });
  };

  // Helper: stage world ending kit art
  const kitCache = {};
  const endingKit = (wId, key) => {
    const W = String(wId || worldId).toUpperCase();
    const ck = `${W}:${key}`;
    if (ck in kitCache) return kitCache[ck];
    const ext = key === "stamp" || key === "cover" ? "png" : "jpg";
    const src = path.join(CHANNEL_DIR, "style", "ending", W, `${key}.${ext}`);
    const rel = `assets/img/ending/${W}_${key}.${ext}`;
    kitCache[ck] = placeFile(src, path.join(videoDir, rel)) ? rel : "";
    return kitCache[ck];
  };

  // Helper: resolve diagram art (with paper_alpha.py keying if .jpg)
  const resolveDiagramArt = (artRef, placeDir) => {
    if (!artRef) return "";
    const candidates = [
      path.isAbsolute(artRef) ? artRef : null,
      placeDir ? path.resolve(placeDir, artRef) : null,
      epCtx.epRoot ? path.join(epCtx.epRoot, "images", "diagrams", `${artRef}.png`) : null,
      epCtx.epRoot ? path.join(epCtx.epRoot, "images", "diagrams", `${artRef}.jpg`) : null,
      epCtx.epRoot ? path.resolve(epCtx.epRoot, artRef) : null,
      path.resolve(compDir, artRef),
    ].filter(Boolean);
    let src = candidates.find((p) => fs.existsSync(p));
    if (!src) return "";
    if (/\.jpe?g$/i.test(src)) {
      const png = src.replace(/\.jpe?g$/i, ".png");
      if (!fs.existsSync(png) || fs.statSync(png).mtimeMs < fs.statSync(src).mtimeMs) {
        spawnSync("python", [path.join(PIPELINE_DIR, "paper_alpha.py"), src, png], { encoding: "utf8" });
      }
      if (fs.existsSync(png)) src = png;
    }
    const rel = `assets/img/diagrams/${path.basename(src)}`;
    return placeFile(src, path.join(videoDir, rel)) ? rel : "";
  };

  // Helper: resolve portrait or polaroid image path
  const resolveImage = (imgRef, dstName, placeDirs = []) => {
    const candidates = [];
    if (imgRef) {
      if (path.isAbsolute(imgRef)) candidates.push(imgRef);
      else {
        candidates.push(path.resolve(compDir, imgRef));
        if (epCtx.epRoot) candidates.push(path.resolve(epCtx.epRoot, imgRef));
        for (const pd of placeDirs) candidates.push(path.resolve(pd, imgRef));
      }
    }
    const hit = candidates.find((p) => fs.existsSync(p));
    if (!hit) return "";
    const ext = path.extname(hit) || ".jpg";
    const rel = `assets/img/ending/${dstName}${ext}`;
    return placeFile(hit, path.join(videoDir, rel)) ? rel : "";
  };

  const allPlaceDirs = places.map((p) => p.dir);
  const autoEndingImage = (baseName) => {
    for (const ext of [".jpg", ".png"]) {
      const cands = [
        path.join(compDir, "ending", `${baseName}${ext}`),
        epCtx.epRoot ? path.join(epCtx.epRoot, "h3", "ending", `${baseName}${ext}`) : null,
      ].filter(Boolean);
      const hit = cands.find((p) => fs.existsSync(p));
      if (hit) return resolveImage(hit, baseName, allPlaceDirs);
    }
    return "";
  };

  // Collect overlays across places + root
  const sitBars = [];
  const dayCards = [];
  const ruleCards = [];
  const statusCards = [];
  for (const p of places) {
    const ov = p.scene.overlays || {};
    const tr = p.transition || p.scene.transition;
    const trObj = tr && typeof tr === "object" ? tr : {};
    const isWipe = tr === "recap_wipe" || trObj.type === "recap_wipe";
    const wipeWait = isWipe ? Number(trObj.at ?? 0) + Number(trObj.dur ?? 0.7) + 0.05 : 0;

    if (!p.stripBar) {
      for (const b of ov.situationBars || []) {
        if (b.t >= p.duration) continue;
        const bt = Math.max(b.t, wipeWait);
        const end = Math.min(p.duration, Math.max(bt + 1.8, b.end));
        if (end > bt + 0.2) sitBars.push({ ...b, t: p.start + bt, end: p.start + end });
      }
    }
    for (const d of ov.dayCards || []) {
      if (d.t >= p.duration) continue;
      dayCards.push({ ...d, t: p.start + d.t, end: p.start + Math.min(p.duration, d.end ?? d.t + (d.dur || 1.3)) });
    }
    for (const card of ov.statusCards || []) {
      if (card.t >= p.duration) continue;
      statusCards.push({ ...card, t: p.start + card.t, end: p.start + Math.min(p.duration, card.end) });
    }
    for (const r of ov.ruleCards || []) {
      if (r.t >= p.duration) continue;
      ruleCards.push({ ...r, _placeDir: p.dir, t: p.start + r.t, end: p.start + Math.min(p.duration, r.end ?? r.t + 3.2) });
    }
    if (isWipe && trObj.riser !== false) {
      const end = p.start + Number(trObj.at ?? 0) + Number(trObj.dur ?? 0.7);
      addSfx(pick("riser-short", "riser"), Math.max(0, end - 2.2), 0.55, 2.2);
    }
  }
  for (const b of rootOverlays.situationBars || []) sitBars.push({ ...b });
  for (const d of rootOverlays.dayCards || []) dayCards.push({ ...d, end: d.end ?? d.t + (d.dur || 1.3) });
  for (const r of rootOverlays.ruleCards || []) ruleCards.push({ ...r, end: r.end ?? r.t + (r.dur || 3.2) });

  const scorecardSpec = rootOverlays.scorecard || null;
  const fileclosedSpec = rootOverlays.fileclosed || null;
  const seriesOpenSpec = rootOverlays.seriesOpen || null;

  const html = [];
  const js = [];
  const windows = []; // { id, start, end, opaque }
  const captureBindings = []; // live canvas fallback captures when pre-rendered stills don't exist
  let trackIdx = trackBase;
  let needsOverlayCss = false;

  const fixTrack = (rawHtml, track) =>
    rawHtml.replace(/data-track-index="\d+"/, `data-track-index="${track}"`);

  // 1) Situation bars (channel sitbar)
  sitBars.forEach((b, idx) => {
    const id = `h3-bar-${idx}`;
    const text = b.location ? `${b.location} · ${b.label}` : b.label;
    const dur = Math.max(1.2, b.end - b.t);
    const o = sitbar(id, text, b.t, dur);
    html.push(fixTrack(o.html, trackIdx++));
    js.push(o.js);
    windows.push({ id, start: b.t, end: b.t + dur, opaque: false });
    addSfx(pick("typewriter-burst", "typing"), b.t + 0.2, 0.55, Math.min(1.5, 0.032 * text.length + 0.2));
    needsOverlayCss = true;
  });

  // 2) Day cards
  dayCards.forEach((d, idx) => {
    const id = `h3-day-${idx}`;
    const dur = Math.max(0.8, (d.end ?? d.t + 1.3) - d.t);
    const o = dayCard(id, d.day, d.t, dur, d.label || null, d.earlier || null, d.flash ? d.flash : null);
    const dayTxt = String(d.label || `DAY ${d.day ?? 0}`);
    const scaledHtml = dayTxt.length > 10
      ? o.html.replace('<div class="big">', `<div class="big" style="font-size:${Math.max(120, Math.round((300 * 10) / dayTxt.length))}px">`)
      : o.html;
    html.push(fixTrack(scaledHtml, trackIdx++));
    js.push(o.js);
    windows.push({ id, start: d.t, end: d.t + dur, opaque: true });
    if (d.earlier) {
      addSfx(pick("rewind-sweep", "riser-reverse", "whoosh-air"), d.t, 0.45, 1.2);
      addSfx(pick("typewriter-burst", "typing"), d.t + 0.15, 0.5, 0.7);
      addSfx(pick("hit-cinematic", "impact-low"), d.t + o.slamAt, 0.5);
    } else {
      addSfx("whoosh-air", d.t, 0.4);
      addSfx(pick("hit-cinematic", "impact-low"), d.t + 0.06, 0.4);
    }
    needsOverlayCss = true;
  });

  // 3) Rule Cards ("@ RULE · N · text" and "[RULE]")
  ruleCards.forEach((r, idx) => {
    const id = `h3-rule-${idx}`;
    const dur = Math.max(1.5, (r.end ?? r.t + 3.2) - r.t);
    const ruleNum = r.n ?? r.num ?? null;
    const isTypedRule = ruleNum != null || r.kind === "survival" || r.type === "rule";
    if (isTypedRule) {
      const art = resolveDiagramArt(r.art || (r.id ? `rule_${r.id}` : ""), r._placeDir);
      const o = survivalRuleCard(
        id,
        {
          n: ruleNum,
          text: r.text,
          art,
          kit: { desk: endingKit(worldId, "desk"), inside: endingKit(worldId, "inside") },
        },
        r.t,
        dur
      );
      // A long sentence must fit above the bottom of the paper, even when the
      // source has no diagram. Hide unrevealed words until their own tween.
      const length = String(r.text ?? "").length;
      const size = length > 60 ? 62 : length > 42 ? 70 : 88;
      // Charcoal stays legible on both the paper and a dark reveal frame.
      const sheet = (art ? o.html : o.html.replace('<div class="txt">', `<div class="txt" style="font-size:${size}px">`))
        .replaceAll('<span class="w">', '<span class="w" style="color:#616161">');
      html.push(fixTrack(sheet, trackIdx++));
      js.push(o.js.split("\n").map(line => line.includes(`"#${id} .w"`) ? line.replaceAll("opacity:", "autoAlpha:") : line).join("\n"));
      windows.push({ id, start: r.t, end: r.t + dur, opaque: true });
      addSfx("paper-slide", r.t + 0.05, 0.8);
      addSfx(pick("pencil-scribble", "paper-rustle", "paper-slide"), r.t + 0.45, 0.45);
      addSfx(pick("stamp-real", "stamp", "file-closed-slam"), o.stampAt - 0.03, 1.0);
    } else {
      const o = ruleCard(
        id,
        { kicker: r.kicker || "SURVIVAL RULE", head: r.head || "RULE", text: r.text || "", icon: r.icon || "" },
        r.t,
        dur
      );
      const cleanHtml = o.html.replace('<div class="kicker">', '<div class="kicker" style="font-size:28px">');
      const cleanJs = r.icon ? o.js : o.js.replace(new RegExp(`^tl\\.fromTo\\("#${id} \\.icon"[^\\n]*\\n?`, "m"), "");
      html.push(fixTrack(cleanHtml, trackIdx++));
      js.push(cleanJs);
      windows.push({ id, start: r.t, end: r.t + dur, opaque: true });
      addSfx("paper-slide", r.t + 0.05, 0.6);
      addSfx(pick("hit-cinematic", "impact-low"), r.t + 0.38, 0.25);
    }
    needsOverlayCss = true;
  });

  statusCards.forEach(({ label, t, end, rows }, idx) => {
    const id = `h3-status-${idx}`;
    if (!rows?.length || !Number.isFinite(end - t) || end <= t) throw new Error(`Invalid status card ${id}`);
    const kit = { desk: endingKit(worldId, "desk"), inside: endingKit(worldId, "inside") };
    const o = statusCard(id, { title: label, rows, kit }, t, end - t);
    html.push(fixTrack(o.html, trackIdx++));
    js.push(o.js);
    windows.push({ id, start: t, end, opaque: true });
    addSfx("paper-slide", t + 0.05, 0.65);
    if (o.stampAt != null) addSfx(pick("stamp-real", "stamp"), t + o.stampAt - 0.03, 0.7);
    needsOverlayCss = true;
  });

  // 4) Scorecard
  if (scorecardSpec) {
    const id = "h3-scorecard";
    const start = Number(scorecardSpec.start || 0);
    const dur = Math.max(3.0, Number(scorecardSpec.duration || (scorecardSpec.end - start) || 10));
    const lines = scorecardSpec.lines || [];
    const sc = scorecardSpec.scores || scores || {};
    const portraitSrc = resolveImage(scorecardSpec.portrait, "portrait", allPlaceDirs) || autoEndingImage("portrait");
    const textOnly = Boolean(scorecardSpec.text_scorecard || (epCtx.ep?.roles?.text_scorecard && !sc.trapped && !sc.alone));

    const atExpr = (re, idx) => {
      for (const e of lines) {
        const m = re.exec(String(e.text || ""));
        if (!m) continue;
        const len = Math.max(1, String(e.text).length);
        const d = Math.max(0, (e.end ?? e.start) - e.start);
        return e.start + (m.index / len) * d;
      }
      const fallback = lines[idx] || lines[lines.length - 1];
      return fallback ? fallback.start : start + 1.0 + idx * 1.4;
    };

    const SOS = "(?:^|[.!?;:]\\s+)";
    const trappedVal = sc.trapped ?? sc.solo;
    const SCORE_ROWS =
      trappedVal != null || sc.breakout != null
        ? [
            ["TRAPPED", "trapped", new RegExp(`${SOS}trapped\\b`, "i")],
            ["BREAKOUT", "breakout", new RegExp(`${SOS}break(ing)?\\s*out\\b`, "i")],
            ["TOGETHER", "together", new RegExp(`${SOS}together\\b`, "i")],
          ]
        : [
            ["ALONE", "alone", new RegExp(`${SOS}alone\\b`, "i")],
            ["IN A GROUP", "in_a_group", new RegExp(`${SOS}in a group\\b`, "i")],
            ["LONG RUN", "long_run", new RegExp(`${SOS}long run\\b`, "i")],
          ];
    const rowVal = (key) => (key === "trapped" ? trappedVal : sc[key]);
    const lead = lines.length && /\?$/.test(String(lines[0].text || "").trim()) ? 1 : 0;
    const label = String(sc.label || "SURVIVOR").toUpperCase();
    const stampLine = lines.find((e) => label && String(e.text || "").toUpperCase().includes(label)) || lines[lines.length - 1];
    // scoring v7 (lib/score-v7.mjs): "Expected: Expendable, twenty-five. Proved: Functional, forty-eight." — the expected
    // score types in on "Expected", the proved stamp slams on "Proved"
    const EXP = sc.expected && sc.expected.index != null ? sc.expected : null;
    const provedAt = EXP && lines.some((e) => /\bproved\b/i.test(String(e.text || ""))) ? atExpr(/\bproved\b/i, lines.length - 1) : null;
    const expectedAt = EXP && lines.some((e) => /\bexpected\b/i.test(String(e.text || ""))) ? atExpr(/\bexpected\b/i, lines.length - 1) : null;
    const stampLineStart = provedAt != null ? provedAt + 0.25 : stampLine ? stampLine.start : start + dur - 2.2;
    const firstRowAt = Math.min(...SCORE_ROWS.map(([, , re], k) => atExpr(re, k + lead)));
    const summaryLines = !textOnly
      ? lines
          .filter((e) => !/(^|\s)file closed\.?$/i.test(String(e.text || "")) && e.start < firstRowAt - 0.15)
          .map((e) => ({ text: e.text, at: e.start, end: e.end ?? e.start }))
      : [];

    const scJob = String(scorecardSpec.job || jobRaw || "");
    const scWorld = String(scorecardSpec.worldName || worldName || "");
    const scCaption = [scJob.toUpperCase(), scWorld.toUpperCase()].filter(Boolean);

    const o = scorecard(
      id,
      textOnly
        ? {
            photo: portraitSrc,
            caption: scCaption,
            job: scJob,
            rows: [],
            stamp: null,
            lines: lines.filter((e) => !/(^|\s)file closed\.?$/i.test(String(e.text || ""))).map((e) => ({ text: e.text, at: e.start + 0.1 })),
            start,
            dur,
          }
        : {
            photo: portraitSrc,
            caption: scCaption,
            job: scJob,
            rows: SCORE_ROWS.map(([lbl, key, re], k) => ({
              label: lbl,
              score: Math.round(rowVal(key) ?? 0),
              ...(EXP && EXP[key] != null ? { was: Math.round(EXP[key]) } : {}),
              at: atExpr(re, k + lead) + 0.4,
            })),
            summaryLines,
            ...(EXP ? { expected: { text: `EXPECTED · ${String(EXP.label || "").toUpperCase()} · ${EXP.index}/100`, at: expectedAt ?? Math.max(start + 0.5, stampLineStart - 1.6) } } : {}),
            stamp: { text: `${label} · ${scoreText(sc)}`, at: stampLineStart + 0.15 },
            start,
            dur,
          }
    );
    html.push(fixTrack(o.html, trackIdx++));
    js.push(o.js);
    windows.push({ id, start, end: start + dur, opaque: true });

    if (!portraitSrc && places.length) {
      captureBindings.push({
        selector: `#${id} .photo img`,
        placeId: scorecardSpec.portraitPlace || places[places.length - 1].id,
        at: Math.max(0.2, (places[places.length - 1].duration || 2) * 0.5),
      });
    }

    addSfx("paper-slide", start + 0.05, 0.8);
    if (textOnly) {
      for (const e of lines) addSfx(pick("typewriter-burst", "typing"), e.start + 0.12, 0.35, 0.6);
    } else {
      for (const [k, [, key, re]] of SCORE_ROWS.entries()) {
        const rowAt = atExpr(re, k + lead) + 0.4;
        const val = Math.round(rowVal(key) ?? 0);
        for (let c = 0; c < val; c++) addSfx("tick", rowAt + c * 0.09, 0.7);
      }
      addSfx(pick("file-closed-slam", "stamp-real", "stamp"), stampLineStart + 0.3, 1.3);
      addSfx(pick("hit-cinematic", "impact-low"), stampLineStart + 0.33, 0.3);
      // scoring v7: the EXPECTED line types in, then a marker strikes it as the proved stamp lands (same times as scorecard())
      if (EXP) {
        const expAt = expectedAt ?? Math.max(start + 0.5, stampLineStart - 1.6);
        addSfx(pick("typewriter-burst", "typing"), expAt + 0.05, 0.35, 0.6);
        addSfx(pick("marker-strike-paper", "pen-scrawl", "pen-scratch-paper"), Math.max(expAt + 0.4, stampLineStart + 0.35), 0.45, 0.8);
      }
    }
    needsOverlayCss = true;
  }

  // 5) Closed Case-File Card ("The <job> file closed.")
  if (fileclosedSpec) {
    const id = "h3-fileclosed";
    const start = Number(fileclosedSpec.start || 0);
    const dur = Math.max(3.5, Number(fileclosedSpec.duration || (fileclosedSpec.end - start) || 8));
    const stampAt = fileclosedSpec.stampAt != null
      ? Number(fileclosedSpec.stampAt)
      : fileclosedSpec.lineEnd != null
        ? Math.max(1.5, Number(fileclosedSpec.lineEnd) - start + 0.08)
        : Math.max(1.5, Math.min(dur - 2.5, 2.8));
    const closeAt = fileclosedSpec.closeAt != null ? Number(fileclosedSpec.closeAt) : Math.max(1.3, stampAt - 0.8);

    const portraitSrc = resolveImage(fileclosedSpec.portrait, "portrait", allPlaceDirs) || autoEndingImage("portrait");
    const explicitPhotos = (fileclosedSpec.photos || []).map((p, k) => resolveImage(p, `pol${k}`, allPlaceDirs));
    const autoPhotos = [0, 1, 2].map((k) => explicitPhotos[k] || autoEndingImage(`pol${k}`));
    const sc = fileclosedSpec.scores || scores || null;
    const fcJob = String(fileclosedSpec.job || jobUpper || "").toUpperCase();
    const fcWorld = String(fileclosedSpec.worldName || worldName || "").toUpperCase();
    const lastDay = String(fileclosedSpec.days || daysSpan || "").split("-").pop() || "?";

    const lines = fileclosedSpec.lines || [
      `SUBJECT ..... ${fcJob}`,
      `WORLD ....... ${fcWorld}`,
      sc ? `VERDICT ..... ${String(sc.label || "").toUpperCase()} · ${scoreText(sc)}` : `CASE ........ CLOSED · DAY ${lastDay}`,
    ];
    const label = fileclosedSpec.label || [
      `SUBJECT: ${fcJob}`,
      `WORLD: ${fcWorld}`,
      sc ? `VERDICT: ${String(sc.label || "").toUpperCase()} · ${scoreText(sc)}` : "SURVIVAL BY PROFESSION",
    ];

    const o = fileClosedCard(
      id,
      {
        portrait: portraitSrc,
        photos: autoPhotos,
        lines,
        label,
        kit: {
          desk: endingKit(worldId, "desk"),
          inside: endingKit(worldId, "inside"),
          stamp: endingKit(worldId, "stamp"),
          cover: endingKit(worldId, "cover"),
        },
      },
      start,
      dur,
      { closeAt, stampAt }
    );
    let fcHtml = o.html
      .replaceAll('class="fc-ch"', 'class="fc-ch" data-layout-allow-occlusion')
      .replace(/(<div class="fc-label">)([\s\S]*?)(<\/div><\/div>)/, (_, a, mid, b) => a + mid.replaceAll("<div ", '<div data-layout-allow-occlusion ') + b);
    if (!portraitSrc && places.length) {
      fcHtml = fcHtml.replace(`<div class="fc-por" id="${id}-por"></div>`, `<div class="fc-por" id="${id}-por"><img src="" alt=""></div>`);
    }
    html.push(fixTrack(fcHtml, trackIdx++));
    js.push(o.js);
    windows.push({ id, start, end: start + dur, opaque: true });

    if (!portraitSrc && places.length) {
      captureBindings.push({
        selector: `#${id}-por img`,
        placeId: fileclosedSpec.portraitPlace || places[places.length - 1].id,
        at: Math.max(0.2, (places[places.length - 1].duration || 2) * 0.5),
      });
    }
    autoPhotos.forEach((src, k) => {
      if (!src && places.length) {
        const pid = places[Math.min(places.length - 1, Math.floor((k * places.length) / 3))].id;
        const pl = places.find((x) => x.id === pid);
        captureBindings.push({
          selector: `#${id}-pols .fc-pol:nth-child(${k + 1}) img`,
          placeId: pid,
          at: Math.max(0.1, (pl?.duration || 2) * (0.25 + k * 0.25)),
        });
      }
    });

    addSfx("paper-slide", start + 0.05, 0.8);
    addSfx(pick("paper-rustle", "paper-slide"), start + 0.4, 0.5);
    addSfx(pick("whoosh-air", "whoosh"), start + closeAt, 0.5);
    addSfx(pick("door-slam", "impact-low"), start + closeAt + 0.55, 0.3);
    addSfx(pick("file-closed-slam", "stamp-real", "stamp"), start + stampAt - 0.03, 2.4);
    addSfx(pick("impact-low", "hit-cinematic"), start + stampAt, 1.1);
    for (const at of [0.9, 2.3]) addSfx(pick("lamp-flicker", "click-soft"), start + stampAt + at, 0.7);
    needsOverlayCss = true;
  }

  // 6) Sequel Opening ("Previously" reopened case file + polaroid dive)
  if (seriesOpenSpec) {
    const id = "h3-series-open";
    const start = Number(seriesOpenSpec.start || 0);
    const dur = Math.max(2.6, Number(seriesOpenSpec.duration || (seriesOpenSpec.end != null ? Number(seriesOpenSpec.end) - start : 0) || 4.2));
    const prevId = seriesOpenSpec.prev || seriesOf(epCtx.ep)?.prev;
    if (prevId) {
      const P = prevFileCard(prevId, endFade);
      const putPrev = (src, name) => {
        if (!src || !fs.existsSync(src)) return "";
        const rel = `assets/img/prev/${name}`;
        return placeFile(src, path.join(videoDir, rel)) ? rel : "";
      };
      const Wdir = path.join(CHANNEL_DIR, "style", "ending", P.world);
      const kit = Object.fromEntries(
        ["desk", "inside", "stamp", "cover"].map((k) => {
          const ext = k === "stamp" || k === "cover" ? "png" : "jpg";
          return [k, putPrev(path.join(Wdir, `${k}.${ext}`), `${P.world}_${k}.${ext}`)];
        })
      );
      const xs = [1, 2].map((k) => {
        const f = path.join(Wdir, `stamp_x${k}.png`);
        return fs.existsSync(f) ? putPrev(f, `${P.world}_stamp_x${k}.png`) : "";
      });
      const prev = {
        ...P,
        kit,
        portrait: putPrev(P.portrait, `${P.id}_portrait${path.extname(P.portrait || ".jpg") || ".jpg"}`),
        photos: P.photos.map((p, k) => putPrev(p, `${P.id}_pol${k}${path.extname(p || ".jpg") || ".jpg"}`)),
      };

      const diveFile = seriesOpenSpec.diveStill
        ? putPrev(
            path.isAbsolute(seriesOpenSpec.diveStill)
              ? seriesOpenSpec.diveStill
              : path.resolve(epCtx.epRoot || compDir, seriesOpenSpec.diveStill),
            `dive${path.extname(seriesOpenSpec.diveStill) || ".jpg"}`
          )
        : "";
      const times = seriesOpenTimes(dur, seriesOpenSpec.typeAt != null ? Number(seriesOpenSpec.typeAt) - start : null, seriesOpenSpec);
      const o = seriesOpenCard(id, prev, start, dur, {
        times,
        x1: xs[0],
        x2: xs[1],
        dive: diveFile,
        tag: seriesOpenSpec.tag,
      });
      const soHtml = o.html
        .replaceAll('class="fc-ch"', 'class="fc-ch" data-layout-allow-occlusion')
        .replace(/(<div class="fc-label">)([\s\S]*?)(<\/div><img )/, (_, a, mid, b) => a + mid.replaceAll("<div ", '<div data-layout-allow-occlusion ') + b);
      html.push(fixTrack(soHtml, trackIdx++));
      js.push(`tl.set("#${id}", { opacity: 1 }, ${start.toFixed(3)});\n${o.js}`);
      windows.push({ id, start, end: start + dur, opaque: true });

      if (!diveFile) {
        const divePlace = seriesOpenSpec.divePlace || places.find((x) => x.look === "recap" || x.scene?.look === "recap")?.id || places[0]?.id;
        if (divePlace) {
          captureBindings.push({
            selector: `#${id}-pols .fc-pol169 img, #${id}-dive img`,
            placeId: divePlace,
            at: 0,
            recapGrade: true,
          });
        }
      }

      addSfx(pick("lamp-click-buzz", "lamp-flicker"), start + 0.05, 0.5);
      const flickBase = Math.max(0.05, Math.min(0.3, times.bars[0] - 0.95));
      for (const at of [flickBase, flickBase + 0.42]) addSfx(pick("lamp-flicker", "click-soft"), start + at, 0.55);
      times.bars.forEach((b, k) => {
        addSfx(pick("file-closed-slam", "stamp-real", "stamp"), start + b - 0.03, k ? 2.2 : 1.9);
        addSfx(pick("impact-low", "hit-cinematic"), start + b, 0.6);
      });
      addSfx(pick("paper-rustle", "paper-slide"), start + times.openAt, 0.8);
      addSfx(pick("trailer-sub-drop", "impact-low"), start + times.openAt + 0.25, 1.0);
      addSfx(pick("typewriter-burst", "key-press"), start + times.typeAt, 0.35);
      addSfx(pick("whoosh-air", "whoosh"), start + times.diveAt + 0.05, 0.7);

      const mood = seriesOpenSpec.sting ?? (P.music.find((c) => c.mood === "climax") || P.music[P.music.length - 1] || {}).mood;
      const beds = mood
        ? lib.items.filter((x) => x.type === "bgm" && !x.placeholder && (x.id === mood || x.mood === mood || (x.tags || []).includes(mood)))
        : [];
      if (mood !== false && beds.length) {
        const item = beds[parseInt(sha(`${P.id}|sting`).slice(0, 6), 16) % beds.length];
        const sd = Math.min(4.5, dur - times.openAt + 1.2);
        const rel = musicStingFile(videoDir, item, sd, `${P.id}|${id}`);
        if (rel) {
          const at0 = start + times.openAt;
          audioTags.push(
            `      <audio id="ov-sfx-${++sfxCounter}" src="${rel}" data-start="${fx3(at0)}" data-duration="${fx3(sd)}" data-track-index="${allocAudioTrack(at0, sd)}" data-volume="${(0.55 * (item.gain ?? 1)).toFixed(3)}" preload="auto"></audio>`
          );
        }
      }
      needsOverlayCss = true;
    }
  }

  const fontLoadHtml = `      <div class="h3-fontload" aria-hidden="true"><span class="g">Aa</span><span class="m">Aa</span><span class="i">Aa</span></div>`;
  const overlayCss = `
      .h3-fontload { position: absolute; left: -9999px; top: 0; opacity: 0; pointer-events: none; }
      .h3-fontload .g { font-family: "League Gothic", sans-serif; }
      .h3-fontload .m { font-family: "IBM Plex Mono", monospace; font-weight: 700; }
      .h3-fontload .i { font-family: "Inter", sans-serif; font-weight: 700; }
      ${needsOverlayCss ? SEGMENT_CSS.replace(/#root/g, "#main") : ""}
      /* Preserve the channel's 0.04em tracking as a gap between painted glyphs. */
      #main .sitbar .txt { display: inline-flex; background-color: inherit; }
      #main .sitbar .ch { background-color: inherit; letter-spacing: 0; margin-right: 0.04em; }
      #main .clip.score, #main .clip.fc, #main .clip.srule, #main .clip.daycard, #main .clip.card, #main .clip.sitbar-wrap { z-index: 45; pointer-events: none; visibility: hidden; }
  `;

  return {
    css: overlayCss,
    html: `${html.map((h) => "      " + h).join("\n")}\n${fontLoadHtml}`,
    js: js.join("\n"),
    audioTags: audioTags.join("\n"),
    windows,
    captureBindings,
    sfxCount: sfxQueue.length,
    nextTrackIndex: trackIdx,
    audioNextTrack: audioTrackBase + lanesEnd.length + 2,
    endFade,
  };
}
