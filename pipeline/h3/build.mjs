import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { ROOT, HF_RENDER, ensureDir, readJson } from "../lib/common.mjs";
import { validateH3Episode } from "./validate.mjs";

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

function buildIndexHtml(sceneSpec) {
  const duration = Number(sceneSpec.duration).toFixed(3);
  const title = sceneSpec.title || "H3 Scene";
  const audioTags = Object.entries(sceneSpec.audio || {})
    .filter(([, file]) => Boolean(file))
    .map(([stem, file], idx) => {
      const vol = stem === "fx" ? "0.95" : "1";
      return `      <audio id="audio-${stem}" src="assets/audio/${file}" data-start="0" data-duration="${duration}" data-track-index="${10 + idx}" data-volume="${vol}" preload="auto"></audio>`;
    })
    .join("\n");

  const barsJson = JSON.stringify(sceneSpec.overlays?.situationBars || []);
  const firstBar = (sceneSpec.overlays?.situationBars || [])[0] || {
    t: 0.4,
    end: 5.8,
    label: "",
  };
  const fadeOutStart = Math.max(0, Number(sceneSpec.duration) - 0.75).toFixed(3);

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
      #h3-canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; z-index: 1; }
      .sitbar-wrap { position: absolute; left: 56px; top: 50px; z-index: 40; pointer-events: none; }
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
      .fade { position: absolute; inset: 0; pointer-events: none; z-index: 60; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${duration}" data-width="1920" data-height="1080" data-fps="30">
      <div id="stage-clip" class="clip" data-start="0" data-duration="${duration}" data-track-index="1" data-layout-allow-overflow>
        <canvas id="h3-canvas" width="1920" height="1080" data-layout-allow-overflow></canvas>
      </div>

      <div id="sitbar-clip" class="clip sitbar-wrap" data-start="0" data-duration="${duration}" data-track-index="2">
        <div id="sitbar-inner" class="sitbar">
          <span class="dot"></span>
          <span id="sit-text">${firstBar.label || ""}</span>
        </div>
      </div>

      <div id="fade-in-clip" class="clip fade" data-start="0" data-duration="0.6" data-track-index="9">
        <div id="fade-in-fill" style="width:100%;height:100%;background:#000;"></div>
      </div>
      <div id="fade-out-clip" class="clip fade" data-start="${fadeOutStart}" data-duration="0.750" data-track-index="9">
        <div id="fade-out-fill" style="width:100%;height:100%;background:#000;opacity:0;"></div>
      </div>

${audioTags}
    </div>

    <script type="module">
      import { mountH3Scene } from "./assets/h3/index.js";

      const DURATION = ${duration};
      const SIT_BARS = ${barsJson};

      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady["h3"] = false;
      window.__timelines = window.__timelines || {};

      function updateOverlays(t) {
        const barEl = document.getElementById("sitbar-inner");
        const txtEl = document.getElementById("sit-text");
        if (!barEl || SIT_BARS.length === 0) return;

        let active = null;
        for (const b of SIT_BARS) {
          if (t >= b.t && t <= b.end) { active = b; break; }
        }
        if (!active) {
          barEl.style.opacity = "0";
          return;
        }
        const fadeIn = Math.min(1, (t - active.t) / 0.35);
        const fadeOut = Math.min(1, (active.end - t) / 0.35);
        const op = Math.max(0, Math.min(fadeIn, fadeOut));
        barEl.style.opacity = String(op);
        barEl.style.transform = "translateX(" + ((op - 1) * 40).toFixed(2) + "px)";
        const label = active.location ? active.location + " · " + active.label : active.label;
        if (txtEl.textContent !== label) txtEl.textContent = label;
      }

      async function init() {
        const canvas = document.getElementById("h3-canvas");
        const director = await mountH3Scene(canvas, {
          baseUrl: "./assets",
          textureBase: "./assets/textures",
        });
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }

        let lastRendered = -1;
        function renderDeterministic(t) {
          const clamped = Math.max(0, Math.min(DURATION, Number(t) || 0));
          if (Math.abs(clamped - lastRendered) < 1e-5) return;
          lastRendered = clamped;
          director.renderAt(clamped);
          updateOverlays(clamped);
        }

        renderDeterministic(0);

        const clock = { t: 0 };
        const tl = gsap.timeline({ paused: true });
        tl.fromTo("#fade-in-fill", { opacity: 1 }, { opacity: 0, duration: 0.55, ease: "none" }, 0);
        tl.fromTo("#fade-out-fill", { opacity: 0 }, { opacity: 1, duration: 0.70, ease: "sine.in" }, ${fadeOutStart});
        tl.to(clock, {
          t: DURATION,
          duration: DURATION,
          ease: "none",
          onUpdate: () => renderDeterministic(clock.t),
        }, 0);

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
    if (!entries.length) continue;   // every figure is rig3 D (2026-12-10)
    const sceneFile = path.join(dir, "scene.json");
    const { rigAssetsFor } = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "assets.js")).href);
    for (const name of rigAssetsFor(entries, fs.existsSync(sceneFile) ? readJson(sceneFile) : null)) {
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
  let needKit = false;
  for (const dir of stageDirs) {
    const world = readJson(path.join(dir, "world.json"));
    const sceneFile = path.join(dir, "scene.json");
    const usesItems = castEntries(readCast(dir)).some(([, a]) => a.items?.length) || (fs.existsSync(sceneFile) && (readJson(sceneFile).vehicles || []).some((v) => v.model)); // (wave 6: City Kit vehicles)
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
    }
    if (world.city?.layout || usesItems) needKit = true;
  }
  if (needKit) {
    const kitSrc = path.join(ROOT, "channel", "atlas", "kit");
    ensureDir(kitDst);
    for (const f of ["kit.mjs", "item-three.js", "palette.json", "wanted.json", "items.json"]) fs.copyFileSync(path.join(kitSrc, f), path.join(kitDst, f));
    copyRecursive(path.join(kitSrc, "models"), path.join(kitDst, "models"));
    // W6: the terrain module + the vendored libraries it and the ground use (channel/atlas/vendor/README.md)
    for (const d of ["ground", "vendor"]) copyRecursive(path.join(ROOT, "channel", "atlas", d), path.join(videoDir, "atlas", d));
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

export { copyRecursive };

export async function buildH3Episode(epDirInput, { skipCheck = false } = {}) {
  const epDir = path.resolve(epDirInput);
  const val = await validateH3Episode(epDir);
  if (!val.ok) {
    throw new Error(`Validation failed:\n${val.errors.join("\n")}`);
  }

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
    const rf = await buildFoleyFor(epDir, val, Number(val.scene.duration), path.join(assetsDir, "audio", "foley_auto.wav"));
    if (rf) sceneForHtml = { ...sceneForHtml, audio: { ...(sceneForHtml.audio || {}), foley: rf.file } };
  }
  fs.writeFileSync(path.join(videoDir, "index.html"), buildIndexHtml(sceneForHtml), "utf8");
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
