// Text-free twin for Shorts: video_clean/ = video/ with the text layer (video/text_layer.json ids: Situation Bars,
// LESSON strips) hidden; assets hard-linked, so it costs no disk. `render.mjs --clean` renders it → <EP>_clean.mp4 and
// shorts.mjs sets the text in the 9:16 bands. build.mjs calls it for H1; run.mjs build calls it for H2 after premix.
//   node pipeline/clean-twin.mjs <episode dir>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureDir, readJson, log, isH3Episode } from "./lib/common.mjs";

export function cleanTwin(dir) {
  if (isH3Episode(dir)) return log("clean twin: skipped — H3 makes no Shorts (owner 2026-12-11)");
  const V = path.join(dir, "video");
  const textLayer = readJson(path.join(V, "text_layer.json"), { items: [] }).items || [];
  const VC = path.join(dir, "video_clean");
  const hide = textLayer.length ? `<style>${textLayer.map((x) => "#" + x.id).join(",")}{visibility:hidden!important}</style>` : "";
  // .hyperframes/ is HyperFrames' own state (history-id, video-state, lock): a hard-linked copy made video/ and
  // video_clean/ share one history id, so each check/render minted a new ~2–3 GB history in ~/.cache/hyperframes/history
  const hfOld = path.join(VC, ".hyperframes", "history-id"), hfNew = path.join(V, ".hyperframes", "history-id");
  if (fs.existsSync(hfOld) && fs.existsSync(hfNew) && fs.statSync(hfOld).ino === fs.statSync(hfNew).ino)
    fs.rmSync(path.join(VC, ".hyperframes"), { recursive: true, force: true });
  const walk = (src, dst) => {
    ensureDir(dst);
    for (const f of fs.readdirSync(src, { withFileTypes: true })) {
      if (f.name === "node_modules" || f.name === ".thumbnails" || f.name === ".hyperframes") continue;
      const a = path.join(src, f.name), b = path.join(dst, f.name);
      if (f.isDirectory()) walk(a, b);
      else if (/.html$/.test(f.name)) fs.writeFileSync(b, fs.readFileSync(a, "utf8").replace("</style>", `</style>${hide}`));
      else {
        if (fs.existsSync(b)) {
          const x = fs.statSync(a), y = fs.statSync(b);
          if (x.ino && x.ino === y.ino) continue;
          fs.unlinkSync(b);
        }
        try { fs.linkSync(a, b); } catch { fs.copyFileSync(a, b); }
      }
    }
  };
  walk(V, VC);

  log(`text-free twin → ${path.relative(dir, VC)} (${textLayer.length} text items hidden)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) cleanTwin(path.resolve(process.argv[2]));
