// H2 — render the 12 s cast motion reel for an episode (walk/run/sneak, zombies, faces).
//   node pipeline/h2/reel.mjs <episode dir>  →  <ep>/h2/reel/cast_reel.mp4
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { CHANNEL_DIR, ROOT, readJson, ensureDir, log } from "../lib/common.mjs";

const dir = path.resolve(process.argv[2]);
const ep = readJson(path.join(dir, "episode.json"));
const cast = readJson(path.join(dir, "h2", "cast.json"));
const world = readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`));
const DUR = 12;
const P = ensureDir(path.join(dir, "h2", "reel"));
ensureDir(path.join(P, "assets"));
fs.copyFileSync(path.join(CHANNEL_DIR, "h2", "rig.js"), path.join(P, "assets", "rig.js"));
const gsapLocal = path.join(CHANNEL_DIR, "vendor", "gsap.min.js");
const GSAP_SRC = fs.existsSync(gsapLocal) ? (fs.copyFileSync(gsapLocal, path.join(P, "assets", "gsap.min.js")), "assets/gsap.min.js") : "https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js";
fs.copyFileSync(path.join(ROOT, "pipeline", "h2", "reel-page.js"), path.join(P, "assets", "reel-page.js"));
fs.writeFileSync(path.join(P, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" } }, null, 2));
fs.writeFileSync(path.join(P, "package.json"), JSON.stringify({ name: "h2-reel", private: true, type: "module" }, null, 2));
fs.writeFileSync(path.join(P, "index.html"), `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>H2 Cast Reel</title>
    <script src="${GSAP_SRC}"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #ecebe6; }
      #main { position: relative; width: 100%; height: 100%; overflow: hidden; }
      #stage { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
      text { font-family: "IBM Plex Mono", monospace; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1920" data-height="1080" data-fps="30">
      <svg id="stage" viewBox="0 0 1920 1080"></svg>
    </div>
    <script>window.H2_DATA = ${JSON.stringify({ cast, world, duration: DUR })};</script>
    <script src="assets/rig.js"></script>
    <script src="assets/reel-page.js"></script>
  </body>
</html>
`);
log(`reel project → ${path.relative(ROOT, P)}`);
if (process.argv.includes("--no-render")) process.exit(0);
execFileSync("npx", ["--yes", "hyperframes@0.8.156", "render", "--output", "cast_reel.mp4"], { cwd: P, stdio: "inherit", shell: true });
log(`reel → ${path.relative(ROOT, path.join(P, "cast_reel.mp4"))}`);
