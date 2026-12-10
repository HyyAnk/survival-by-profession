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
//     "places": [
//       { "id": "custody", "dir": "../H3-SLICE-E046_sc1", // a stage folder (relative to the episode folder) or places/<id>
//         "start": 0,                                    // optional: video time it starts (default: right after the previous place)
//         "duration": 98.51,                             // optional: play only the first N s of the stage (default scene.duration)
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
import { ROOT, HF_RENDER, ensureDir, readJson } from "../lib/common.mjs";
import { validateH3Episode } from "./validate.mjs";
import { stageEngine, stageModels, stageAtlas, buildSkyFor, buildFoleyFor, copyRecursive } from "./build.mjs";

const MAX_PLACES = 12;
const fx3 = (n) => Number(n).toFixed(3);

/** Read the manifest and resolve every place: folder, scene, start, duration, fades, kept stems. */
export function loadEpisode(epDir) {
  const file = path.join(epDir, "h3_episode.json");
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
  const man = readJson(file);
  const list = man.places || [];
  if (!list.length) throw new Error("h3_episode.json: no places");
  if (list.length > MAX_PLACES) throw new Error(`h3_episode.json: ${list.length} places > ${MAX_PLACES} (WebGL context limit) — split the episode into compositions and join the renders`);
  const ids = new Set();
  let cursor = 0;
  const places = list.map((p, i) => {
    if (!p.id || !/^[a-z0-9_-]+$/i.test(p.id)) throw new Error(`place ${i}: id must be [a-z0-9_-]+`);
    if (ids.has(p.id)) throw new Error(`place id "${p.id}" used twice`);
    ids.add(p.id);
    const dir = path.resolve(epDir, p.dir || path.join("places", p.id));
    for (const f of ["world.json", "scene.json"]) if (!fs.existsSync(path.join(dir, f))) throw new Error(`place "${p.id}": missing ${path.join(dir, f)}`);
    const scene = readJson(path.join(dir, "scene.json"));
    const full = Number(scene.duration);
    const duration = p.duration != null ? Number(p.duration) : full;
    if (!(duration > 0) || duration > full + 1e-6) throw new Error(`place "${p.id}": duration ${p.duration} must be in (0, ${full}]`);
    const start = p.start != null ? Number(p.start) : cursor;
    if (start < cursor - 1e-6) throw new Error(`place "${p.id}" starts at ${start}s, before the previous place ends (${fx3(cursor)}s)`);
    if (start > cursor + 1e-6) console.warn(`[H3 EPISODE] WARN ${fx3(cursor)}–${fx3(start)}s: no place — black`);
    cursor = start + duration;
    return {
      id: p.id, dir, scene, start, duration,
      fadeIn: p.fadeIn ?? (i === 0 ? 0.55 : 0),
      fadeOut: p.fadeOut ?? (i === list.length - 1 ? 0.75 : 0),
      keep: p.audio ? new Set(p.audio) : null,
    };
  });
  return { title: man.title || path.basename(epDir), audio: man.audio || {}, places, duration: cursor };
}

function buildMultiHtml({ title, duration, places, audioTags }) {
  const D = fx3(duration);
  const canvases = places
    .map((p, i) => `      <div id="clip-${p.id}" class="clip" data-start="${fx3(p.start)}" data-duration="${fx3(p.duration)}" data-track-index="${1 + i}" data-layout-allow-overflow>
        <canvas id="cv-${p.id}" class="h3-canvas" width="1920" height="1080" data-layout-allow-overflow></canvas>
      </div>`)
    .join("\n");
  const bars = places.flatMap((p) =>
    (p.scene.overlays?.situationBars || [])
      .filter((b) => b.t < p.duration)
      .map((b) => ({ ...b, t: p.start + b.t, end: p.start + Math.min(b.end, p.duration) }))
  );
  const meta = places.map((p) => ({ id: p.id, start: p.start, duration: p.duration, fadeIn: p.fadeIn, fadeOut: p.fadeOut }));
  const sitTrack = 1 + places.length;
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
      .h3-canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; z-index: 1; visibility: hidden; }
      .sitbar-wrap { position: absolute; inset: auto; left: 56px; top: 50px; z-index: 40; pointer-events: none; }
      .sitbar {
        display: inline-flex; align-items: center; gap: 16px;
        padding: 14px 26px 14px 20px;
        background: #F4EEDF;
        border: 4px solid #141414;
        box-shadow: 7px 7px 0 rgba(0, 0, 0, 0.85);
        font-family: "IBM Plex Mono", "Consolas", monospace;
        font-weight: 700;
        font-size: 32px;
        letter-spacing: 0.04em;
        color: #141414;
        text-transform: uppercase;
        white-space: nowrap;
        opacity: 0;
      }
      .sitbar .dot { display: block; width: 18px; height: 18px; background: #C8102E; flex: none; }
      #black { position: absolute; inset: 0; pointer-events: none; z-index: 60; background: #000; opacity: 1; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1920" data-height="1080" data-fps="30">
${canvases}

      <div id="sitbar-clip" class="clip sitbar-wrap" data-start="0" data-duration="${D}" data-track-index="${sitTrack}">
        <div id="sitbar-inner" class="sitbar">
          <span class="dot"></span>
          <span id="sit-text">${bars[0]?.label || ""}</span>
        </div>
      </div>

      <div id="black-clip" class="clip" data-start="0" data-duration="${D}" data-track-index="${sitTrack + 1}">
        <div id="black"></div>
      </div>

${audioTags}
    </div>

    <script type="module">
      import { mountH3Scene } from "./assets/h3/index.js";

      const DURATION = ${D};
      const PLACES = ${JSON.stringify(meta)};
      const SIT_BARS = ${JSON.stringify(bars)};

      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady["h3"] = false;
      window.__timelines = window.__timelines || {};

      const placeAt = (t) => {
        for (let i = PLACES.length - 1; i >= 0; i--) if (t >= PLACES[i].start - 1e-6) return t <= PLACES[i].start + PLACES[i].duration + 1e-6 ? PLACES[i] : null;
        return null;
      };
      const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

      function updateOverlays(t, p) {
        // through black: 1 outside every place, eased in / out at a place's edges
        let black = 1;
        if (p) {
          const local = t - p.start;
          black = 0;
          if (p.fadeIn > 0 && local < p.fadeIn) black = Math.max(black, 1 - smooth(local / p.fadeIn));
          if (p.fadeOut > 0 && local > p.duration - p.fadeOut) black = Math.max(black, smooth((local - (p.duration - p.fadeOut)) / p.fadeOut));
        }
        document.getElementById("black").style.opacity = String(black);

        const barEl = document.getElementById("sitbar-inner");
        const txtEl = document.getElementById("sit-text");
        let active = null;
        for (const b of SIT_BARS) if (t >= b.t && t <= b.end) { active = b; break; }
        if (!active) { barEl.style.opacity = "0"; return; }
        const op = Math.max(0, Math.min(Math.min(1, (t - active.t) / 0.35), Math.min(1, (active.end - t) / 0.35)));
        barEl.style.opacity = String(op);
        barEl.style.transform = "translateX(" + ((op - 1) * 40).toFixed(2) + "px)";
        const label = active.location ? active.location + " · " + active.label : active.label;
        if (txtEl.textContent !== label) txtEl.textContent = label;
      }

      async function init() {
        const directors = {};
        for (const p of PLACES) {   // one after another: the places' worlds and models load without a memory spike
          directors[p.id] = await mountH3Scene(document.getElementById("cv-" + p.id), {
            baseUrl: "./assets/places/" + p.id,
            textureBase: "./assets/textures",
          });
        }
        if (document.fonts && document.fonts.ready) await document.fonts.ready;

        let lastT = -1, shown = null;
        function renderDeterministic(t) {
          const clamped = Math.max(0, Math.min(DURATION, Number(t) || 0));
          if (Math.abs(clamped - lastT) < 1e-5) return;
          lastT = clamped;
          const p = placeAt(clamped);
          if (shown !== (p && p.id)) {
            for (const q of PLACES) document.getElementById("cv-" + q.id).style.visibility = p && q.id === p.id ? "visible" : "hidden";
            shown = p && p.id;
          }
          if (p) directors[p.id].renderAt(Math.max(0, Math.min(p.duration, clamped - p.start)));
          updateOverlays(clamped, p);
        }

        renderDeterministic(0);

        const clock = { t: 0 };
        const tl = gsap.timeline({ paused: true });
        tl.to(clock, { t: DURATION, duration: DURATION, ease: "none", onUpdate: () => renderDeterministic(clock.t) }, 0);

        window.addEventListener("hf-seek", (e) => {
          if (e && e.detail && typeof e.detail.time === "number") {
            const t = Math.max(0, Math.min(DURATION, e.detail.time));
            tl.seek(t, false);
            renderDeterministic(t);
          }
        });

        window.__timelines["main"] = tl;
        window.__hf.buildReady["h3"] = true;
      }

      init().catch((err) => {
        console.error("[H3 INIT FAILED]", err);
        throw err;
      });
    </script>
  </body>
</html>
`;
}

export async function buildH3MultiEpisode(epDirInput, { skipCheck = false } = {}) {
  const epDir = path.resolve(epDirInput);
  const ep = loadEpisode(epDir);

  // every place must pass its own gate first (the same check as a single-stage build)
  const errors = [];
  for (const p of ep.places) {
    const val = await validateH3Episode(p.dir);
    if (!val.ok) errors.push(...val.errors.map((e) => `[${p.id}] ${e}`));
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
  const tag = (id, src, start, dur, vol) =>
    tags.push(`      <audio id="${id}" src="${src}" data-start="${fx3(start)}" data-duration="${fx3(dur)}" data-track-index="${30 + tags.length}" data-volume="${vol}" preload="auto"></audio>`);
  for (const [stem, file] of Object.entries(ep.audio)) {
    if (!file) continue;
    const src = path.join(epDir, "audio", file);
    if (!fs.existsSync(src)) throw new Error(`episode audio "${stem}": missing ${src}`);
    copyRecursive(src, path.join(assetsDir, "audio", file));
    tag(`audio-${stem}`, `assets/audio/${file}`, 0, ep.duration, stem === "fx" ? "0.95" : "1");
  }
  for (const p of ep.places) {
    const pdir = path.join(assetsDir, "places", p.id);
    ensureDir(pdir);
    for (const name of ["world.json", "cast.json", "scene.json"]) {
      const src = path.join(p.dir, name);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(pdir, name));
      else if (name === "cast.json") fs.writeFileSync(path.join(pdir, name), JSON.stringify({ actors: {} }));
    }
    const world = readJson(path.join(p.dir, "world.json"));
    if (world.city?.layout) for (const f of [`${world.city.layout}.json`, `${world.city.layout}.shade.json`, `${world.city.layout}.shade.bin`]) {
      if (fs.existsSync(path.join(assetsDir, "city", f))) copyRecursive(path.join(assetsDir, "city", f), path.join(pdir, "city", f));   // + the terrain shade
    }
    const stems = { ...(p.scene.audio || {}) };
    const sky = await buildSkyFor(p.dir, p.duration, path.join(assetsDir, "audio", p.id, "sky_weather.wav"));
    if (sky) stems.sky = sky.file;
    let autoFoley = null;
    if (!p.keep || p.keep.has("foley")) {
      const foley = await buildFoleyFor(p.dir, null, p.duration, path.join(assetsDir, "audio", p.id, "foley_auto.wav"), {
        voiceSource: ep.audio?.narration ? path.join(epDir, "audio", ep.audio.narration) : null,
        voiceOffset: p.start,
      });
      if (foley) { stems.foley = foley.file; autoFoley = foley.file; }
    }
    for (const [stem, file] of Object.entries(stems)) {
      if (!file || (p.keep && !p.keep.has(stem))) continue;
      if (stem !== "sky" && !(stem === "foley" && file === autoFoley)) {
        const src = path.join(p.dir, "audio", file);
        if (!fs.existsSync(src)) throw new Error(`place "${p.id}" audio "${stem}": missing ${src}`);
        copyRecursive(src, path.join(assetsDir, "audio", p.id, file));
      }
      tag(`audio-${p.id}-${stem}`, `assets/audio/${p.id}/${file}`, p.start, p.duration, stem === "fx" ? "0.95" : "1");
    }
  }

  fs.writeFileSync(path.join(videoDir, "index.html"), buildMultiHtml({ title: ep.title, duration: ep.duration, places: ep.places, audioTags: tags.join("\n") }), "utf8");
  fs.writeFileSync(path.join(videoDir, "hyperframes.json"), JSON.stringify({ width: 1920, height: 1080, fps: 30, duration: ep.duration }, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(videoDir, "package.json"), JSON.stringify({ name: path.basename(epDir).toLowerCase(), private: true, type: "module" }, null, 2) + "\n", "utf8");
  for (const p of ep.places) console.log(`[H3 EPISODE] ${fx3(p.start).padStart(9)}–${fx3(p.start + p.duration).padEnd(9)} ${p.id}  (${path.relative(ROOT, p.dir)})`);

  if (!skipCheck) {
    console.log(`[H3 EPISODE] Running ${HF_RENDER} check...`);
    const r = spawnSync("npx", ["--yes", HF_RENDER, "check", "--json"], { cwd: videoDir, shell: true, encoding: "utf8" });
    if (r.status !== 0) {
      console.error(r.stdout || "");
      console.error(r.stderr || "");
      throw new Error(`hyperframes check failed with exit ${r.status}`);
    }
    const parsed = JSON.parse((r.stdout || "{}").trim());
    if (!parsed.ok && !parsed.passed) throw new Error(`hyperframes check failed:\n${r.stdout}`);
    console.log(`[H3 EPISODE] HyperFrames check PASSED (${videoDir})`);
  }
  return { videoDir, duration: ep.duration, places: ep.places.length };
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
