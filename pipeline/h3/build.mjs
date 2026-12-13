import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { ROOT, HF_RENDER, ensureDir, readJson } from "../lib/common.mjs";
import { validateH3Episode } from "./validate.mjs";
import { buildH3Overlays } from "./overlays.mjs";

function copyRecursive(src, dst) {
  if (!fs.existsSync(src)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    ensureDir(dst);
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dst, entry));
    }
  } else {
    ensureDir(path.dirname(dst));
    fs.copyFileSync(src, dst);
  }
}

function buildIndexHtml(sceneSpec, ov) {
  const duration = Number(sceneSpec.duration).toFixed(3);
  const title = sceneSpec.title || "H3 Scene";
  const audioTags = Object.entries(sceneSpec.audio || {})
    .filter(([, file]) => Boolean(file))
    .map(([stem, file], idx) => {
      const vol = stem === "fx" ? "0.95" : "1";
      return `      <audio id="audio-${stem}" src="assets/audio/${file}" data-start="0" data-duration="${duration}" data-track-index="${10 + idx}" data-volume="${vol}" preload="auto"></audio>`;
    })
    .join("\n");
  const allAudioTags = [audioTags, ov.audioTags].filter(Boolean).join("\n");
  const showsJson = JSON.stringify([...(sceneSpec.overlays?.shows || []), ...(sceneSpec.shows || [])]);
  const fadeOutStart = Math.max(0, Number(sceneSpec.duration) - 0.75).toFixed(3);
  const fadeTrack = Math.max(9, ov.nextTrackIndex + 1);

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
      #main { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #0c1317; }
      .clip { position: absolute; inset: 0; }
      #h3-canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; }
      .show-wrap { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 35; pointer-events: none; }
      #show-canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; }
${ov.css}
      .fade { position: absolute; inset: 0; pointer-events: none; z-index: 60; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${duration}" data-width="1920" data-height="1080" data-fps="30">
      <div id="stage-clip" class="clip" data-start="0" data-duration="${duration}" data-track-index="1" data-layout-allow-overflow>
        <canvas id="h3-canvas" width="1920" height="1080" data-layout-allow-overflow></canvas>
      </div>

      <div id="show-clip" class="clip show-wrap" data-start="0" data-duration="${duration}" data-track-index="2" data-layout-allow-overflow>
        <canvas id="show-canvas" width="1920" height="1080" data-layout-allow-overflow></canvas>
      </div>
${ov.html}
      <div id="fade-in-clip" class="clip fade" data-start="0" data-duration="0.6" data-track-index="${fadeTrack}">
        <div id="fade-in-fill" style="width:100%;height:100%;background:#000;"></div>
      </div>
      <div id="fade-out-clip" class="clip fade" data-start="${fadeOutStart}" data-duration="0.750" data-track-index="${fadeTrack}">
        <div id="fade-out-fill" style="width:100%;height:100%;background:#000;opacity:0;"></div>
      </div>

${allAudioTags}
    </div>

    <script>
      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady["h3"] = new Promise(function (resolve, reject) {
        window.__h3ResolveReady = resolve;
        window.__h3RejectReady = reject;
      });
    </script>
    <script type="module">
      import { mountH3Scene, updateShowOverlays } from "./assets/h3/index.js";

      const DURATION = ${duration};
      const SHOWS = ${showsJson};
      const OVERLAY_WINDOWS = ${JSON.stringify(ov.windows)};
      const CAPTURE_BINDINGS = ${JSON.stringify(ov.captureBindings)};

      window.__timelines = window.__timelines || {};

      function captureFrame(director, at, recapGrade) {
        const cv = document.getElementById("h3-canvas");
        if (!director || !cv) return "";
        director.renderAt(at);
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

      function updateOverlays(t) {
        for (let i = 0; i < OVERLAY_WINDOWS.length; i++) {
          const w = OVERLAY_WINDOWS[i];
          const el = document.getElementById(w.id);
          if (el) el.style.visibility = t >= w.start - 1e-4 && t < w.end - 1e-4 ? "visible" : "hidden";
        }
      }

      async function init() {
        const canvas = document.getElementById("h3-canvas");
        const showCanvas = document.getElementById("show-canvas");
        const director = await mountH3Scene(canvas, {
          baseUrl: "./assets",
          textureBase: "./assets/textures",
        });

        const decodes = [];
        for (const cb of CAPTURE_BINDINGS) {
          const url = captureFrame(director, cb.at, cb.recapGrade);
          if (!url) continue;
          for (const im of document.querySelectorAll(cb.selector)) {
            im.src = url;
          }
        }
        for (const im of document.querySelectorAll("img")) {
          if (im.getAttribute("src") && im.decode) decodes.push(im.decode().catch(() => {}));
        }
        if (decodes.length) await Promise.all(decodes);
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }

        const clock = { t: 0 };
        const tl = gsap.timeline({ paused: true });
        tl.fromTo("#fade-in-fill", { opacity: 1 }, { opacity: 0, duration: 0.55, ease: "none" }, 0);
        tl.fromTo("#fade-out-fill", { opacity: 0 }, { opacity: 1, duration: 0.70, ease: "sine.in" }, ${fadeOutStart});
${ov.js ? ov.js.replace(/^/gm, "        ") : ""}

        let lastRendered = -1;
        function renderDeterministic(t) {
          const clamped = Math.max(0, Math.min(DURATION, Number(t) || 0));
          if (Math.abs(clamped - lastRendered) < 1e-5) return;
          lastRendered = clamped;
          director.renderAt(clamped);
          if (SHOWS.length) updateShowOverlays(showCanvas, SHOWS, clamped);
          updateOverlays(clamped);
        }

        tl.to(clock, {
          t: DURATION,
          duration: DURATION,
          ease: "none",
          onUpdate: () => renderDeterministic(clock.t),
        }, 0);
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
        window.__h3ResolveReady?.(true);
      }

      init().catch((err) => {
        console.error("[H3 INIT FAILED]", err);
        window.__h3RejectReady?.(err);
        throw err;
      });
    </script>
  </body>
</html>
`;
}

// ---- asset staging, shared by buildH3Episode (one stage) and pipeline/h3/episode.mjs (several places in one video) ----

/** The engine, its vendored libraries and the shared textures → <assets>/h3, /vendor, /textures. */
export function stageEngine(assetsDir) {
  copyRecursive(path.join(ROOT, "channel", "h3", "vendor"), path.join(assetsDir, "vendor"));
  copyRecursive(path.join(ROOT, "channel", "h3", "engine"), path.join(assetsDir, "h3"));
  copyRecursive(path.join(ROOT, "channel", "h3", "textures"), path.join(assetsDir, "textures"));
}

const castEntries = (cast) => (Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {}));
const readCast = (dir) => (fs.existsSync(path.join(dir, "cast.json")) ? readJson(path.join(dir, "cast.json")) : { actors: {} });

/** rig v3 accessories (GLB): only the models these stages' casts and scenes load (assets.js rigAssetsFor — the same list
 *  the director asks for at run time), so a composition does not carry the whole wardrobe. <assets>/models is shared. */
export async function stageModels(stageDirs, assetsDir) {
  const modelsDir = path.join(assetsDir, "models");
  fs.rmSync(modelsDir, { recursive: true, force: true });
  ensureDir(modelsDir);
  for (const dir of stageDirs) {
    const cast = readCast(dir);
    const entries = castEntries(cast);
    const sceneFile = path.join(dir, "scene.json");
    const spec = fs.existsSync(sceneFile) ? readJson(sceneFile) : null;
    if (!entries.length && !spec?.crowds?.length) continue;
    const { rigAssetsFor } = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "assets.js")).href);
    for (const name of rigAssetsFor(entries, spec)) {
      const src = path.join(ROOT, "channel", "h3", "models", `${name}.glb`);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(modelsDir, `${name}.glb`));
    }
  }
}

/** World Atlas city + City Kit items (docs/world-loader.md, opt-in): each layout under <assets>/city/ (shared), the kit
 *  (code models, palette, catalogs) at video/atlas/kit/ — where the engine's "../../atlas/kit/" points from assets/h3/. */
export function stageAtlas(stageDirs, assetsDir, videoDir) {
  const kitDst = path.join(videoDir, "atlas", "kit");
  fs.rmSync(path.join(videoDir, "atlas"), { recursive: true, force: true });
  // Shared engine modules import earcut even in stages without a city or kit.
  copyRecursive(path.join(ROOT, "channel", "atlas", "vendor"), path.join(videoDir, "atlas", "vendor"));
  let needKit = false;
  for (const dir of stageDirs) {
    const world = readJson(path.join(dir, "world.json"));
    const sceneFile = path.join(dir, "scene.json");
    const sceneJson = fs.existsSync(sceneFile) ? readJson(sceneFile) : null;
    const usesItems = castEntries(readCast(dir)).some(([, a]) => a.items?.length)
      || (world.prefabs || []).some((p) => p?.type === "kit_item")
      || (sceneJson?.items || []).length > 0
      || (sceneJson?.vehicles || []).some((v) => v.model); // (W7 / wave 6: City Kit items & vehicles)
    if (world.city?.layout) {
      const src = path.join(ROOT, "channel", "atlas", "build", "layout", `${world.city.layout}.json`);
      if (!fs.existsSync(src)) throw new Error(`world.city.layout "${world.city.layout}" not found — run: node pipeline/atlas/city-layout.mjs <CITY> --name <name>`);
      ensureDir(path.join(assetsDir, "city"));
      fs.copyFileSync(src, path.join(assetsDir, "city", `${world.city.layout}.json`));
      // terrain shade (owner approved 2026-12-10, docs/world-ground.md "Terrain shade"): baked once per layout (re-baked when
      // the layout / terrain changed), staged next to the layout as <layout>.shade.{json,bin}
      if (world.city.terrainShade !== false && readJson(src).terrain) {
        const r = spawnSync(process.execPath, [path.join(ROOT, "pipeline", "atlas", "terrain-shade-build.mjs"), world.city.layout, "--stale"], { encoding: "utf8" });
        if (r.status !== 0) throw new Error(`terrain shade bake failed for ${world.city.layout}: ${(r.stderr || r.stdout || "").slice(-400)}`);
        const shade = path.join(ROOT, "channel", "atlas", "build", "terrain", "shade", world.city.layout);
        for (const ext of ["json", "bin"]) fs.copyFileSync(`${shade}.${ext}`, path.join(assetsDir, "city", `${world.city.layout}.shade.${ext}`));
      }
      // the far city (city-far.js, 2026-12-10): every lot round the layout out to the horizon, so a high camera sees whole
      // cities; baked once per layout, staged as <layout>.far.{json,bin}; world.city.far: false = off
      if (world.city.far !== false && readJson(src).terrain) {
        const r = spawnSync(process.execPath, [path.join(ROOT, "pipeline", "atlas", "far-city-build.mjs"), world.city.layout, "--stale"], { encoding: "utf8" });
        if (r.status !== 0) throw new Error(`far city bake failed for ${world.city.layout}: ${(r.stderr || r.stdout || "").slice(-400)}`);
        const far = path.join(ROOT, "channel", "atlas", "build", "far", world.city.layout);
        for (const ext of ["json", "bin"]) fs.copyFileSync(`${far}.${ext}`, path.join(assetsDir, "city", `${world.city.layout}.far.${ext}`));
      }
    }
    if (world.city?.layout || usesItems) needKit = true;
  }
  if (needKit) {
    const kitSrc = path.join(ROOT, "channel", "atlas", "kit");
    ensureDir(kitDst);
    for (const f of ["kit.mjs", "item-three.js", "palette.json", "wanted.json", "items.json"]) fs.copyFileSync(path.join(kitSrc, f), path.join(kitDst, f));
    copyRecursive(path.join(kitSrc, "models"), path.join(kitDst, "models"));
    copyRecursive(path.join(ROOT, "channel", "atlas", "ground"), path.join(videoDir, "atlas", "ground"));
    fs.writeFileSync(path.join(kitDst, "models", "index.json"), JSON.stringify(fs.readdirSync(path.join(kitDst, "models")).filter((f) => f.endsWith(".mjs")).map((f) => f.slice(0, -4))));
  }
}

/** sky & weather sound for one stage (world.sky, pipeline/h3/sky-audio.mjs) → outFile; null when the world has no sky. */
export async function buildSkyFor(stageDir, duration, outFile) {
  const world = readJson(path.join(stageDir, "world.json"));
  fs.rmSync(outFile, { force: true });
  if (!world.sky) return null;
  ensureDir(path.dirname(outFile));
  const { buildSkyAudio } = await import("./sky-audio.mjs");
  const r = await buildSkyAudio({ root: ROOT, world, duration, outFile });
  if (r) console.log(`[H3 BUILD] Sky sound: ${r.layers.join(", ") || "no beds"}; thunder ${r.claps.length ? r.claps.join(", ") : "none"}`);
  return r;
}

/** auto-foley for one stage (pipeline/h3/fx-foley.mjs) → outFile; null when silent or hand fx/foley already set. */
export async function buildFoleyFor(stageDir, data, duration, outFile, opts = {}) {
  const world = data?.world || readJson(path.join(stageDir, "world.json"));
  const cast = data?.cast || readJson(path.join(stageDir, "cast.json"), { actors: {} });
  const scene = data?.scene || readJson(path.join(stageDir, "scene.json"));
  if (scene.foley === false) return null;
  if ((scene.audio?.fx || scene.audio?.foley) && scene.foley !== true) return null;
  ensureDir(path.dirname(outFile));
  const { buildH3Foley } = await import("./fx-foley.mjs");
  const r = await buildH3Foley({ epDir: stageDir, world, cast, scene, duration, outFile, ...opts });
  if (r) {
    const summary = Object.entries(r.byKind || {}).map(([k, v]) => `${k} ${v}`).join(", ");
    console.log(`[H3 BUILD] Auto-foley: ${r.cues.length} cues (${summary})${r.cached ? " (cached)" : ""}`);
  }
  return r;
}

/** spatial ambience bed for one stage (pipeline/h3/audio-score.mjs) → outFile; null when disabled/silent. */
export async function buildAmbienceFor(stageDir, data, duration, outFile, opts = {}) {
  const world = data?.world || readJson(path.join(stageDir, "world.json"));
  const scene = data?.scene || readJson(path.join(stageDir, "scene.json"));
  if (scene.ambience === false || scene.silent === true) return null;
  if (scene.audio?.ambience && scene.ambience !== true) return null;
  ensureDir(path.dirname(outFile));
  const { buildStageAmbience } = await import("./audio-score.mjs");
  const r = await buildStageAmbience({ stageDir, world, scene, duration, outFile, ...opts });
  if (r) {
    console.log(`[H3 BUILD] Ambience: ${r.id}${r.secondary ? `+${r.secondary}` : ""} (${r.takes} take(s), ${r.space})${r.cached ? " (cached)" : ""}`);
  }
  return r;
}

/** music score stem for one stage (pipeline/h3/audio-score.mjs) → outFile; null when no music_cues. */
export async function buildBgmFor(stageDir, data, duration, outFile, opts = {}) {
  const scene = data?.scene || readJson(path.join(stageDir, "scene.json"));
  if (scene.bgm === false || scene.music === false || scene.silent === true) return null;
  if ((scene.audio?.bgm || scene.audio?.music) && scene.bgm !== true) return null;
  const cues = Array.isArray(scene.music_cues) ? scene.music_cues : [];
  if (!cues.length) return null;
  ensureDir(path.dirname(outFile));
  const { buildBgmStem } = await import("./audio-score.mjs");
  const narSrc = opts.voiceSource || (scene.audio?.narration ? path.join(stageDir, "audio", scene.audio.narration) : null);
  const r = await buildBgmStem({ cues, duration, outFile, voiceSource: narSrc, seed: path.basename(stageDir), ...opts });
  if (r) {
    console.log(`[H3 BUILD] Music score: ${r.cues.length} cue(s)${r.tracks.length ? ` [${r.tracks.join(", ")}]` : ""}${r.cached ? " (cached)" : ""}`);
  }
  return r;
}

export { copyRecursive };

export async function buildH3Episode(epDirInput, { skipCheck = false, soundStage = null } = {}) {
  const epDir = path.resolve(epDirInput);
  const val = await validateH3Episode(epDir);
  if (!val.ok) {
    throw new Error(`Validation failed:\n${val.errors.join("\n")}`);
  }

  // A camera-only comparison can retain the original sound perspective and score seed.
  const mixDir = soundStage ? path.resolve(soundStage) : epDir;
  const mix = soundStage ? { ...val, scene: readJson(path.join(mixDir,"scene.json")) } : val;
  if (mix.scene.duration !== val.scene.duration || mix.scene.compiled?.episode !== val.scene.compiled?.episode ||
      mix.scene.compiled?.scene !== val.scene.compiled?.scene)
    throw new Error("The sound reference must match the picture stage and duration");
  const videoDir = path.join(epDir, "video");
  const assetsDir = path.join(videoDir, "assets");
  ensureDir(assetsDir);

  // Stage standalone H3 vendor, engine, textures, audio & pure-JSON files
  stageEngine(assetsDir);
  await stageModels([epDir], assetsDir);
  copyRecursive(path.join(epDir, "textures"), path.join(assetsDir, "textures"));
  copyRecursive(path.join(epDir, "audio"), path.join(assetsDir, "audio"));
  stageAtlas([epDir], assetsDir, videoDir);

  for (const name of ["world.json", "cast.json", "scene.json"]) {
    fs.copyFileSync(path.join(epDir, name), path.join(assetsDir, name));
  }

  // sky & weather sound (world.sky, pipeline/h3/sky-audio.mjs): rain / wind beds + thunder on the picture's flashes
  let sceneForHtml = val.scene;
  {
    const r = await buildSkyFor(epDir, Number(val.scene.duration), path.join(assetsDir, "audio", "sky_weather.wav"));
    if (r) sceneForHtml = { ...sceneForHtml, audio: { ...(sceneForHtml.audio || {}), sky: r.file } };
  }
  // auto-foley (pipeline/h3/fx-foley.mjs): footsteps, impacts, gunfire, blasts, fire by screen %, steam/smoke hiss, breaks, collapses, cars
  {
    const rf = await buildFoleyFor(mixDir, mix, Number(val.scene.duration), path.join(assetsDir, "audio", "foley_auto.wav"));
    if (rf) sceneForHtml = { ...sceneForHtml, audio: { ...(sceneForHtml.audio || {}), foley: rf.file } };
  }
  // spatial ambience & music score (pipeline/h3/audio-score.mjs): multi-take room/exterior bed + beat/fight BGM, voice-ducked
  {
    const ra = await buildAmbienceFor(mixDir, mix, Number(val.scene.duration), path.join(assetsDir, "audio", "ambience_auto.wav"));
    if (ra) sceneForHtml = { ...sceneForHtml, audio: { ...(sceneForHtml.audio || {}), ambience: ra.file } };
    const rb = await buildBgmFor(mixDir, mix, Number(val.scene.duration), path.join(assetsDir, "audio", "bgm_auto.wav"));
    if (rb) sceneForHtml = { ...sceneForHtml, audio: { ...(sceneForHtml.audio || {}), bgm: rb.file } };
  }
  const ov = buildH3Overlays({
    compDir: epDir,
    videoDir,
    assetsDir,
    places: [{ id: path.basename(epDir), dir: epDir, scene: sceneForHtml, start: 0, duration: Number(val.scene.duration) }],
    rootOverlays: {
      scorecard: sceneForHtml.overlays?.scorecard || null,
      fileclosed: sceneForHtml.overlays?.fileclosed || null,
      seriesOpen: sceneForHtml.overlays?.seriesOpen || null,
    },
    compiledFrom: sceneForHtml.compiled?.from || 0,
    narrationWavPath: sceneForHtml.audio?.narration ? path.join(epDir, "audio", sceneForHtml.audio.narration) : null,
    trackBase: 4,
    audioTrackBase: 100,
    duration: Number(val.scene.duration),
  });
  fs.writeFileSync(path.join(videoDir, "index.html"), buildIndexHtml(sceneForHtml, ov), "utf8");
  fs.writeFileSync(
    path.join(videoDir, "hyperframes.json"),
    JSON.stringify({ width: 1920, height: 1080, fps: 30, duration: val.scene.duration }, null, 2) + "\n",
    "utf8"
  );
  fs.writeFileSync(
    path.join(videoDir, "package.json"),
    JSON.stringify({ name: path.basename(epDir).toLowerCase(), private: true, type: "module" }, null, 2) + "\n",
    "utf8"
  );

  if (!skipCheck) {
    console.log(`[H3 BUILD] Running ${HF_RENDER} check...`);
    const r = spawnSync("npx", ["--yes", HF_RENDER, "check", "--json"], {
      cwd: videoDir,
      shell: true,
      encoding: "utf8",
    });
    if (r.status !== 0) {
      console.error(r.stdout || "");
      console.error(r.stderr || "");
      throw new Error(`hyperframes check failed with exit ${r.status}`);
    }
    const parsed = JSON.parse((r.stdout || "{}").trim());
    if (!parsed.ok && !parsed.passed) {
      throw new Error(`hyperframes check failed:\n${r.stdout}`);
    }
    console.log(`[H3 BUILD] HyperFrames check PASSED (${videoDir})`);
  }

  return { videoDir, duration: val.scene.duration };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: node pipeline/h3/build.mjs <episodeDir> [--skip-check]");
    process.exit(1);
  }
  const skipCheck = process.argv.includes("--skip-check");
  const out = await buildH3Episode(target, { skipCheck });
  console.log(`[H3 BUILD] Ready: ${out.videoDir} (${out.duration}s)`);
}
