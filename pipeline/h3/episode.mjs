// H3 multi-place episode: several place stages (each = world.json + cast.json + scene.json, built and validated alone by
// pipeline/h3/build.mjs) played one after another in ONE HyperFrames composition — one build, one render, one clock, one
// audio mix. Doc: docs/h3-architecture.md "Multi-place episodes".
//
//   node pipeline/h3/episode.mjs <episodeDir> [--skip-check]
//
// <episodeDir>/h3_episode.json:
//   {
//     "title": "…",
//     "audio": { "narration": "narration.wav" },        // optional: files in <episodeDir>/audio/, played from 0 over the whole video
//     "overlays": {                                     // optional: episode-level cards, ruleCards, scorecard, fileclosed, seriesOpen
//       "seriesOpen": { "prev": "H3-E051", "start": 0, "duration": 4.2, "divePlace": "recap_1" },
//       "ruleCards": [...],
//       "scorecard": { ... },
//       "fileclosed": { ... }
//     },
//     "places": [
//       { "id": "custody", "dir": "../H3-SLICE-E046_sc1", // a stage folder (relative to the episode folder) or places/<id>
//         "start": 0,                                    // optional: video time it starts (default: right after the previous place)
//         "duration": 98.51,                             // optional: play only the first N s of the stage (default scene.duration)
//         "window": [t0, t1], "speed": 1, "cam": {...},  // optional (sequel recap, series-sequel-h3.md §4): source clock window + overrides
//         "look": "recap" | "memory", "caption": "…",    // optional look & recap metadata
//         "transition": "recap_wipe",                    // optional transition on arrival
//         "audio": ["fx"],                               // optional: which of the stage's scene.audio stems (+ "sky") to keep (default all)
//         "fadeIn": 0.55, "fadeOut": 0.35 }              // optional: through black (default: 0.55 in on the first, 0.75 out on the last)
//     ]
//   }
//
// Every place gets its own canvas and director, all mounted before the first frame (a seek must render synchronously), and
// only the place under the clock is drawn. Chrome allows 16 WebGL contexts per page: more than MAX_PLACES places = split the
// episode (e.g. one composition per part) and join the renders.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { ROOT, HF_RENDER, ensureDir, readJson, loadConfig } from "../lib/common.mjs";
import { createGiStager } from "./gi/stage.mjs";
import { validateH3Episode } from "./validate.mjs";
import { accessoryHistory } from "./compile/wardrobe-qa.mjs";
import { stageEngine, stageModels, stageAtlas, buildSkyFor, buildFoleyFor, buildAmbienceFor, copyRecursive } from "./build.mjs";
import { planEpisodeMusicCues, buildBgmStem } from "./audio-score.mjs";
import { buildH3Overlays, applyRecapAudioFilter } from "./overlays.mjs";
import { reviewWardrobe } from "./wardrobe-review/index.mjs";

const MAX_PLACES = 12;
const FPS = 30; // the composition's data-fps
const fx3 = (n) => Number(n).toFixed(3);

function maxOverlayEnd(ov = {}) {
  let m = 0;
  for (const b of ov.situationBars || []) m = Math.max(m, Number(b.end || 0));
  for (const d of ov.dayCards || []) m = Math.max(m, Number(d.end ?? (d.t || 0) + (d.dur || 1.3)));
  for (const r of ov.ruleCards || []) m = Math.max(m, Number(r.end ?? (r.t || 0) + (r.dur || 3.2)));
  if (ov.scorecard) m = Math.max(m, Number(ov.scorecard.end ?? (ov.scorecard.start || 0) + (ov.scorecard.duration || 10)));
  if (ov.fileclosed) m = Math.max(m, Number(ov.fileclosed.end ?? (ov.fileclosed.start || 0) + (ov.fileclosed.duration || 8)));
  if (ov.seriesOpen) m = Math.max(m, Number(ov.seriesOpen.end ?? (ov.seriesOpen.start || 0) + (ov.seriesOpen.duration || 4.2)));
  return m;
}

/** Read the manifest and resolve every place: folder, scene, start, duration, fades, kept stems. */
export function loadEpisode(epDir) {
  const file = path.join(epDir, "h3_episode.json");
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
  const man = readJson(file);
  const cfg = loadConfig();
  const list = man.places || [];
  const ov = man.overlays || {};
  const hasFullCard = Boolean(ov.scorecard || ov.fileclosed || ov.seriesOpen || (ov.ruleCards || []).length || (ov.dayCards || []).length);
  if (!list.length && !hasFullCard) throw new Error("h3_episode.json: no places");
  if (list.length > MAX_PLACES) throw new Error(`h3_episode.json: ${list.length} places > ${MAX_PLACES} (WebGL context limit) — split the episode into compositions and join the renders`);

  const hasSeriesOpen = Boolean(ov.seriesOpen);
  const hasEnding = Boolean(ov.scorecard || ov.fileclosed);
  const soEnd = hasSeriesOpen ? Number(ov.seriesOpen.end ?? (ov.seriesOpen.start || 0) + (ov.seriesOpen.duration || 4.2)) : 0;

  const ids = new Set();
  let cursor = hasSeriesOpen ? soEnd : 0;
  const places = list.map((p, i) => {
    if (!p.id || !/^[a-z0-9_-]+$/i.test(p.id)) throw new Error(`place ${i}: id must be [a-z0-9_-]+`);
    if (ids.has(p.id)) throw new Error(`place id "${p.id}" used twice`);
    ids.add(p.id);
    const dir = path.resolve(epDir, p.dir || path.join("places", p.id));
    for (const f of ["world.json", "scene.json"]) if (!fs.existsSync(path.join(dir, f))) throw new Error(`place "${p.id}": missing ${path.join(dir, f)}`);
    const scene = readJson(path.join(dir, "scene.json"));
    const full = Number(scene.duration);
    const hasWindow = Array.isArray(p.window) && p.window.length >= 2;
    const w0 = hasWindow ? Number(p.window[0]) : 0;
    const w1 = hasWindow ? Number(p.window[1]) : full;
    const hold = Number(p.hold || 0);
    let duration;
    if (p.duration != null) duration = Number(p.duration);
    else if (hasWindow) duration = (w1 - w0) / Math.max(0.05, Number(p.speed ?? 1)) + hold;
    else duration = full;

    if (!(duration > 0)) throw new Error(`place "${p.id}": duration must be > 0`);
    if (!hasWindow && p.speed == null && !p.ramp && duration > full + 1e-6) {
      throw new Error(`place "${p.id}": duration ${p.duration} must be in (0, ${full}]`);
    }
    const start = p.start != null ? Number(p.start) : cursor;
    if (start < cursor - 1e-6 && !(i === 0 && hasSeriesOpen && start >= soEnd - 1e-6)) {
      throw new Error(`place "${p.id}" starts at ${start}s, before the previous place ends (${fx3(cursor)}s)`);
    }
    if (start > cursor + 1e-6) {
      const coveredBySeriesOpen = hasSeriesOpen && cursor <= Number(ov.seriesOpen.start || 0) + 1e-6 && start <= soEnd + 1e-6;
      if (!coveredBySeriesOpen) console.warn(`[H3 EPISODE] WARN ${fx3(cursor)}–${fx3(start)}s: no place — black`);
    }
    cursor = start + duration;
    return {
      id: p.id,
      dir,
      scene,
      // a place starts on a whole frame (H3 block render cache, docs/render-patch-cache.md "H3"): a place that only MOVED
      // (a line earlier got longer) then renders pixel-identical and its cached block is reused; ≤ ½ frame (17 ms) vs the voice
      start: Math.round(start * FPS) / FPS,
      duration,
      window: hasWindow ? [w0, w1] : null,
      speed: p.speed ?? null,
      ramp: p.ramp ?? null,
      hold: p.hold ?? null,
      cam: p.cam ?? null,
      look: p.look ?? null,
      caption: p.caption ?? null,
      tag: p.tag ?? null,
      flicker: p.flicker ?? null,
      weave: p.weave ?? null,
      aspect: p.aspect ?? null,
      recap: p.recap ?? null,
      transition: p.transition ?? null,
      stripBar: Boolean(p.stripBar),
      fadeIn: p.fadeIn ?? (i === 0 && !hasSeriesOpen ? 0.55 : 0),
      fadeOut: p.fadeOut ?? (i === list.length - 1 && !hasEnding ? 0.75 : 0),
      keep: p.audio ? new Set(p.audio) : null,
    };
  });

  const duration = Math.max(cursor, maxOverlayEnd(ov), Number(man.duration || 0));
  const masterFadeIn = hasSeriesOpen ? Number(man.fadeIn ?? 0.55) : 0;
  const masterFadeOut = hasEnding ? Number(man.fadeOut ?? cfg.edit?.end_fade_s ?? 3.4) : 0;

  return {
    title: man.title || path.basename(epDir),
    audio: man.audio || {},
    music_cues: man.music_cues || null,
    bgm: man.bgm ?? null,
    overlays: ov,
    compiled: man.compiled || null,
    places,
    duration,
    masterFadeIn,
    masterFadeOut,
  };
}

function buildStagedScene(p) {
  const s = JSON.parse(JSON.stringify(p.scene));
  const srcDur = Number(p.scene.duration);
  s.duration = p.duration;

  if (p.window || p.speed != null || p.ramp || p.hold != null) {
    const w0 = p.window ? p.window[0] : 0;
    const w1 = p.window ? p.window[1] : srcDur;
    const hold = Number(p.hold || 0);
    const speed = p.speed != null ? Number(p.speed) : (w1 - w0) / Math.max(0.1, p.duration - hold);
    s.time = {
      offset: w0,
      ...(p.ramp ? { ramp: p.ramp } : { speed }),
      ...(hold > 0 ? { hold } : {}),
      dur: srcDur,
    };
  }
  if (p.cam) {
    if (Array.isArray(p.cam)) s.camera = { ...(s.camera || {}), shots: p.cam };
    else if (Array.isArray(p.cam.shots)) s.camera = { ...(s.camera || {}), ...p.cam };
    else s.camera = { ...(s.camera || {}), shots: [{ t0: 0, t1: srcDur, ...p.cam }] };
  }
  if (p.look) s.look = p.look;
  if (p.look === "recap" || p.recap || p.caption != null || p.tag != null || p.flicker != null || p.weave != null || p.aspect != null) {
    s.recap = {
      ...(s.recap || {}),
      ...(p.recap || {}),
      ...(p.caption != null ? { caption: p.caption } : {}),
      ...(p.tag != null ? { tag: p.tag } : {}),
      ...(p.flicker != null ? { flicker: p.flicker } : {}),
      ...(p.weave != null ? { weave: p.weave } : {}),
      ...(p.aspect != null ? { aspect: p.aspect } : {}),
    };
  }
  if (p.transition) s.transition = p.transition;
  return s;
}

function buildMultiHtml({ title, duration, places, audioTags, ov, masterFadeIn, masterFadeOut }) {
  const D = fx3(duration);
  const canvases = places
    .map(
      (p, i) => `      <div id="clip-${p.id}" class="clip" data-start="${fx3(p.start)}" data-duration="${fx3(p.duration)}" data-track-index="${1 + i}" data-layout-allow-overflow>
        <canvas id="cv-${p.id}" class="h3-canvas" width="1920" height="1080" data-layout-allow-overflow></canvas>
      </div>`
    )
    .join("\n");
  const meta = places.map((p) => ({ id: p.id, start: p.start, duration: p.duration, fadeIn: p.fadeIn, fadeOut: p.fadeOut }));
  const shows = places.flatMap((p) =>
    [...(p.scene.overlays?.shows || []), ...(p.scene.shows || [])]
      .filter((s) => (s.t0 ?? s.t ?? 0) < p.duration)
      .map((s) => ({
        ...s,
        ...(s.t0 != null ? { t0: p.start + s.t0 } : {}),
        ...(s.t1 != null ? { t1: p.start + Math.min(s.t1, p.duration) } : {}),
        ...(s.t != null ? { t: p.start + s.t } : {}),
        ...(s.end != null ? { end: p.start + Math.min(s.end, p.duration) } : {}),
      }))
  );
  const showTrack = 1 + places.length;
  const blackTrack = Math.max(2 + places.length, ov.nextTrackIndex + 1);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>${title}</title>
    <script src="assets/vendor/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #0c1317; }
      #main { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      .clip { position: absolute; inset: 0; }
      .h3-canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; visibility: hidden; }
      .show-wrap { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 35; pointer-events: none; }
      #show-canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; }
${ov.css}
      #black { position: absolute; inset: 0; pointer-events: none; z-index: 60; background: #000; opacity: 1; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1920" data-height="1080" data-fps="30">
${canvases}
      <div id="show-clip" class="clip show-wrap" data-start="0" data-duration="${D}" data-track-index="${showTrack}" data-layout-allow-overflow>
        <canvas id="show-canvas" width="1920" height="1080" data-layout-allow-overflow></canvas>
      </div>
${ov.html}
      <div id="black-clip" class="clip" data-start="0" data-duration="${D}" data-track-index="${blackTrack}">
        <div id="black"></div>
      </div>

${audioTags}
    </div>

    <script>
      // Register before the module imports. HyperFrames waits on promises only,
      // and the direct WebCodecs worker waits for the final boolean.
      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady["h3"] = new Promise(function (resolve, reject) {
        window.__h3ResolveReady = resolve;
        window.__h3RejectReady = reject;
      });
    </script>
    <script type="module">
      import { mountH3Scene, updateShowOverlays } from "./assets/h3/index.js";

      const DURATION = ${D};
      const PLACES = ${JSON.stringify(meta)};
      const SHOWS = ${JSON.stringify(shows)};
      const OVERLAY_WINDOWS = ${JSON.stringify(ov.windows)};
      const CAPTURE_BINDINGS = ${JSON.stringify(ov.captureBindings)};
      const MASTER_FADE_IN = ${Number(masterFadeIn).toFixed(3)};
      const MASTER_FADE_OUT = ${Number(masterFadeOut).toFixed(3)};

      window.__timelines = window.__timelines || {};

      const placeAt = (t) => {
        for (let i = PLACES.length - 1; i >= 0; i--) {
          if (t >= PLACES[i].start - 1e-6) return t <= PLACES[i].start + PLACES[i].duration + 1e-6 ? PLACES[i] : null;
        }
        return null;
      };
      const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

      function capturePlaceFrame(directors, placeId, at, recapGrade) {
        const d = directors[placeId];
        const cv = document.getElementById("cv-" + placeId);
        if (!d || !cv) return "";
        d.renderAt(at);
        if (!recapGrade) return cv.toDataURL("image/jpeg", 0.92);
        const off = document.createElement("canvas");
        off.width = 1920;
        off.height = 1080;
        const ctx = off.getContext("2d");
        ctx.filter = "saturate(0.45) contrast(1.04)";
        ctx.drawImage(cv, 0, 0);
        ctx.filter = "none";
        ctx.fillStyle = "rgba(32,58,82,0.22)";
        ctx.fillRect(0, 0, 1920, 1080);
        ctx.fillStyle = "rgba(242,194,134,0.16)";
        ctx.fillRect(0, 0, 1920, 1080);
        return off.toDataURL("image/jpeg", 0.92);
      }

      function updateOverlays(t, p) {
        for (let i = 0; i < OVERLAY_WINDOWS.length; i++) {
          const w = OVERLAY_WINDOWS[i];
          const el = document.getElementById(w.id);
          if (el) el.style.visibility = t >= w.start - 1e-4 && t < w.end - 1e-4 ? "visible" : "hidden";
        }
        const inOpaqueOverlay = OVERLAY_WINDOWS.some((w) => w.opaque && t >= w.start - 1e-4 && t < w.end - 1e-4);

        let black = 1;
        if (p || inOpaqueOverlay) {
          black = 0;
          if (p) {
            const local = t - p.start;
            if (p.fadeIn > 0 && local < p.fadeIn) black = Math.max(black, 1 - smooth(local / p.fadeIn));
            if (p.fadeOut > 0 && local > p.duration - p.fadeOut) black = Math.max(black, smooth((local - (p.duration - p.fadeOut)) / p.fadeOut));
          }
          if (MASTER_FADE_IN > 0 && t < MASTER_FADE_IN) black = Math.max(black, 1 - smooth(t / MASTER_FADE_IN));
          if (MASTER_FADE_OUT > 0 && t > DURATION - MASTER_FADE_OUT) black = Math.max(black, smooth((t - (DURATION - MASTER_FADE_OUT)) / MASTER_FADE_OUT));
        }
        document.getElementById("black").style.opacity = String(black);
      }

      async function init() {
        const directors = {};
        const showCanvas = document.getElementById("show-canvas");
        for (const p of PLACES) {   // one after another: the places' worlds and models load without a memory spike
          directors[p.id] = await mountH3Scene(document.getElementById("cv-" + p.id), {
            baseUrl: "./assets/places/" + p.id,
            textureBase: "./assets/textures",
          });
        }

        // Populate fallback portrait / polaroid / recap dive frames directly from mounted 3D scenes when no pre-rendered file exists
        const decodes = [];
        for (const cb of CAPTURE_BINDINGS) {
          const url = capturePlaceFrame(directors, cb.placeId, cb.at, cb.recapGrade);
          if (!url) continue;
          for (const im of document.querySelectorAll(cb.selector)) {
            im.src = url;
          }
        }
        for (const im of document.querySelectorAll("img")) {
          if (im.getAttribute("src") && im.decode) decodes.push(im.decode().catch(() => {}));
        }
        if (decodes.length) await Promise.all(decodes);
        if (document.fonts && document.fonts.ready) await document.fonts.ready;

        const tl = gsap.timeline({ paused: true });
${ov.js ? ov.js.replace(/^/gm, "        ") : ""}

        let lastT = -1, shown = null;
        function renderDeterministic(t) {
          const clamped = Math.max(0, Math.min(DURATION, Number(t) || 0));
          if (Math.abs(clamped - lastT) < 1e-5) return;
          lastT = clamped;
          const p = placeAt(clamped);
          if (shown !== (p && p.id)) {
            for (const q of PLACES) {
              const vis = p && q.id === p.id ? "visible" : "hidden";
              const clip = document.getElementById("clip-" + q.id);
              const cv = document.getElementById("cv-" + q.id);
              if (clip) clip.style.visibility = vis;
              if (cv) cv.style.visibility = vis;
            }
            shown = p && p.id;
          }
          if (p) directors[p.id].renderAt(Math.max(0, Math.min(p.duration, clamped - p.start)));
          if (SHOWS.length) updateShowOverlays(showCanvas, SHOWS, clamped);
          updateOverlays(clamped, p);
        }

        const clock = { t: 0 };
        tl.to(clock, { t: DURATION, duration: DURATION, ease: "none", onUpdate: () => renderDeterministic(clock.t) }, 0);
        renderDeterministic(0);

        window.addEventListener("hf-seek", (e) => {
          if (e && e.detail && typeof e.detail.time === "number") {
            const t = Math.max(0, Math.min(DURATION, e.detail.time));
            tl.seek(t, false);
            renderDeterministic(t);
          }
        });

        window.__timelines["main"] = tl;
        window.__hf.buildReady["h3"] = true;
        window.__h3ResolveReady(true);
      }

      init().catch((err) => {
        console.error("[H3 INIT FAILED]", err);
        window.__h3RejectReady(err);
        throw err;
      });
    </script>
  </body>
</html>
`;
}

export async function buildH3MultiEpisode(epDirInput, { skipCheck = false, giCacheDir } = {}) {
  const epDir = path.resolve(epDirInput);
  const ep = loadEpisode(epDir);

  // every place must pass its own gate first (the same check as a single-stage build)
  const errors = [];
  const checkAccessories = accessoryHistory();
  for (const p of ep.places) {
    const val = await validateH3Episode(p.dir);
    if (!val.ok) errors.push(...val.errors.map((e) => `[${p.id}] ${e}`));
    else if (!p.window && !["memory","recap"].includes(p.look)) {
      const actors = val.cast.actors;
      const cast = new Map(Array.isArray(actors) ? actors.map(a => [a.id,a]) : Object.entries(actors));
      errors.push(...checkAccessories(val.scene,cast).map(e => `[${p.id}] ${e}`));
    }
  }
  if (errors.length) throw new Error(`Validation failed:\n${errors.join("\n")}`);

  const videoDir = path.join(epDir, "video");
  const assetsDir = path.join(videoDir, "assets");
  fs.rmSync(path.join(assetsDir, "places"), { recursive: true, force: true });
  fs.rmSync(path.join(assetsDir, "audio"), { recursive: true, force: true });
  ensureDir(assetsDir);
  stageEngine(assetsDir);
  await stageModels(ep.places.map((p) => p.dir), assetsDir);
  stageAtlas(ep.places.map((p) => p.dir), assetsDir, videoDir);

  // per-place stage textures go to the shared texture folder: the same name twice must be the same file
  const texOwner = {};
  for (const p of ep.places) {
    const tdir = path.join(p.dir, "textures");
    if (!fs.existsSync(tdir)) continue;
    const walk = (d, rel = "") => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const r = path.join(rel, e.name);
        if (e.isDirectory()) walk(path.join(d, e.name), r);
        else {
          const dst = path.join(assetsDir, "textures", r);
          if (texOwner[r] && fs.statSync(dst).size !== fs.statSync(path.join(d, e.name)).size)
            throw new Error(`texture "${r}" differs between places "${texOwner[r]}" and "${p.id}" — rename one`);
          texOwner[r] = texOwner[r] || p.id;
        }
      }
    };
    walk(tdir);
    copyRecursive(tdir, path.join(assetsDir, "textures"));
  }

  // place data + audio, the episode's own audio; one <audio> tag per stem at its video time
  const tags = [];
  const gi = [], cacheStage = createGiStager(assetsDir, giCacheDir);
  const audioBase = 100;
  const tag = (id, src, start, dur, vol) =>
    tags.push(`      <audio id="${id}" src="${src}" data-start="${fx3(start)}" data-duration="${fx3(dur)}" data-track-index="${audioBase + tags.length}" data-volume="${vol}" preload="auto"></audio>`);
  let epNarrationPath = null;
  for (const [stem, file] of Object.entries(ep.audio)) {
    if (!file) continue;
    const src = path.join(epDir, "audio", file);
    if (!fs.existsSync(src)) throw new Error(`episode audio "${stem}": missing ${src}`);
    if (stem === "narration") epNarrationPath = src;
    copyRecursive(src, path.join(assetsDir, "audio", file));
    tag(`audio-${stem}`, `assets/audio/${file}`, 0, ep.duration, stem === "fx" ? "0.95" : "1");
  }
  for (const p of ep.places) {
    const pdir = path.join(assetsDir, "places", p.id);
    ensureDir(pdir);
    for (const name of ["world.json", "cast.json"]) {
      const src = path.join(p.dir, name);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(pdir, name));
      else if (name === "cast.json") fs.writeFileSync(path.join(pdir, name), JSON.stringify({ actors: {} }));
    }
    fs.writeFileSync(path.join(pdir, "scene.json"), JSON.stringify(buildStagedScene(p), null, 2));

    const world = readJson(path.join(pdir, "world.json"));
    gi.push({ place: p.id, rooms: cacheStage(world, pdir) });
    if (world.city?.layout) for (const f of [`${world.city.layout}.json`, `${world.city.layout}.shade.json`, `${world.city.layout}.shade.bin`, `${world.city.layout}.far.json`, `${world.city.layout}.far.bin`]) {
      if (fs.existsSync(path.join(assetsDir, "city", f))) copyRecursive(path.join(assetsDir, "city", f), path.join(pdir, "city", f));   // + the terrain shade + the far city
    }
    const stems = { ...(p.scene.audio || {}) };
    const sky = await buildSkyFor(p.dir, p.duration, path.join(assetsDir, "audio", p.id, "sky_weather.wav"));
    if (sky) stems.sky = sky.file;
    let autoFoley = null;
    if (!p.keep || p.keep.has("foley")) {
      const foley = await buildFoleyFor(p.dir, null, p.duration, path.join(assetsDir, "audio", p.id, "foley_auto.wav"), {
        voiceSource: epNarrationPath,
        voiceOffset: p.start,
      });
      if (foley) { stems.foley = foley.file; autoFoley = foley.file; }
    }
    let autoAmbience = null;
    if (!p.keep || p.keep.has("ambience")) {
      const amb = await buildAmbienceFor(p.dir, null, p.duration, path.join(assetsDir, "audio", p.id, "ambience_auto.wav"), {
        voiceSource: epNarrationPath,
        voiceOffset: p.start,
      });
      if (amb) { stems.ambience = amb.file; autoAmbience = amb.file; }
    }
    const isRecap = p.look === "recap" || p.scene.look === "recap";
    for (const [stem, file] of Object.entries(stems)) {
      if (!file) continue;
      if (p.keep ? !p.keep.has(stem) : (epNarrationPath && stem === "narration")) continue;
      let dstRel = `assets/audio/${p.id}/${file}`;
      const dstAbs = path.join(videoDir, dstRel);
      if (stem !== "sky" && !(stem === "foley" && file === autoFoley) && !(stem === "ambience" && file === autoAmbience)) {
        const src = path.join(p.dir, "audio", file);
        if (!fs.existsSync(src)) throw new Error(`place "${p.id}" audio "${stem}": missing ${src}`);
        copyRecursive(src, dstAbs);
      }
      if (isRecap && stem !== "narration") {
        const recapAbs = dstAbs.replace(/\.(wav|mp3)$/i, "__recap.mp3");
        if (applyRecapAudioFilter(dstAbs, recapAbs)) dstRel = dstRel.replace(/\.(wav|mp3)$/i, "__recap.mp3");
      }
      const vol = isRecap ? (stem === "fx" ? "0.72" : "0.78") : (stem === "fx" ? "0.95" : "1");
      tag(`audio-${p.id}-${stem}`, dstRel, p.start, p.duration, vol);
    }
  }

  // Episode-wide Music Score (music_cues across places + ending scorecard/fileclosed), voice-ducked
  if (ep.bgm !== false && !ep.audio?.bgm && !ep.audio?.music) {
    const epCues = Array.isArray(ep.music_cues) && ep.music_cues.length
      ? ep.music_cues
      : planEpisodeMusicCues({ places: ep.places, overlays: ep.overlays, duration: ep.duration });
    if (epCues.length) {
      const bgmRes = await buildBgmStem({
        cues: epCues,
        duration: ep.duration,
        outFile: path.join(assetsDir, "audio", "bgm_auto.wav"),
        voiceSource: epNarrationPath,
        seed: path.basename(epDir),
      });
      if (bgmRes) {
        tag("audio-bgm", `assets/audio/${bgmRes.file}`, 0, ep.duration, "1");
        console.log(`[H3 EPISODE] Music score: ${bgmRes.cues.length} cue(s)${bgmRes.tracks.length ? ` [${bgmRes.tracks.join(", ")}]` : ""}${bgmRes.cached ? " (cached)" : ""}`);
      }
    }
  }

  // Overlays, Rule Cards, Scorecard, Closed Case-File Card, Sequel Opening & Mastered SFX
  const ov = buildH3Overlays({
    compDir: epDir,
    videoDir,
    assetsDir,
    places: ep.places,
    rootOverlays: ep.overlays,
    compiledFrom: ep.compiled?.from || 0,
    narrationWavPath: epNarrationPath,
    trackBase: 3 + ep.places.length,
    audioTrackBase: audioBase + tags.length + 2,
    duration: ep.duration,
  });
  const allAudioTags = [tags.join("\n"), ov.audioTags].filter(Boolean).join("\n");

  fs.writeFileSync(
    path.join(videoDir, "index.html"),
    buildMultiHtml({
      title: ep.title,
      duration: ep.duration,
      places: ep.places,
      audioTags: allAudioTags,
      ov,
      masterFadeIn: ep.masterFadeIn,
      masterFadeOut: ep.masterFadeOut,
    }),
    "utf8"
  );
  fs.writeFileSync(path.join(videoDir, "hyperframes.json"), JSON.stringify({ width: 1920, height: 1080, fps: 30, duration: ep.duration }, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(videoDir, "package.json"), JSON.stringify({ name: path.basename(epDir).toLowerCase(), private: true, type: "module" }, null, 2) + "\n", "utf8");
  for (const p of ep.places) console.log(`[H3 EPISODE] ${fx3(p.start).padStart(9)}–${fx3(p.start + p.duration).padEnd(9)} ${p.id}  (${path.relative(ROOT, p.dir)})`);
  if (ov.windows.length) console.log(`[H3 EPISODE] Overlays: ${ov.windows.length} clip(s), ${ov.sfxCount} mastered SFX cue(s)`);

  reviewWardrobe(videoDir, { skipCheck, places: ep.places, windows: ov.windows });
  if (!skipCheck) {
    console.log(`[H3 EPISODE] Running ${HF_RENDER} check...`);
    // Long H3 cuts mount all WebGL scenes before the first seek. Allow a slow
    // sample to finish while keeping every default browser and layout check.
    const timeout = ep.duration > 450 ? "15m" : "6m";
    const r = spawnSync("npx", ["--yes", HF_RENDER, "check", "--json", "--timeout=" + timeout], {
      cwd: videoDir, shell: true, encoding: "utf8", windowsHide: true,
    });
    if (r.status !== 0) {
      console.error(r.stdout || "");
      console.error(r.stderr || "");
      throw new Error(`hyperframes check failed with exit ${r.status}`);
    }
    const parsed = JSON.parse((r.stdout || "{}").trim());
    if (!parsed.ok && !parsed.passed) throw new Error(`hyperframes check failed:\n${r.stdout}`);
    console.log(`[H3 EPISODE] HyperFrames check PASSED (${videoDir})`);
  }
  return { videoDir, duration: ep.duration, places: ep.places.length, gi };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: node pipeline/h3/episode.mjs <episodeDir> [--skip-check]");
    process.exit(1);
  }
  const out = await buildH3MultiEpisode(target, { skipCheck: process.argv.includes("--skip-check") });
  console.log(`[H3 EPISODE] Ready: ${out.videoDir} (${fx3(out.duration)}s, ${out.places} places)`);
}
