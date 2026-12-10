// H2 shared data loading (build.mjs, preview.mjs, validate.mjs read the same thing).
import fs from "node:fs";
import path from "node:path";
import { readJson } from "../lib/common.mjs";

/** plates_meta.json + occluder fragments h2/fg/<plate>.json ({ fg: [...] } or [...]) merged per plate. */
export function loadPlatesMeta(dir, opts = {}) {
  const meta = readJson(path.join(dir, "h2", "plates_meta.json"), {});
  const fgDir = path.join(dir, "h2", "fg");
  if (fs.existsSync(fgDir)) {
    for (const f of fs.readdirSync(fgDir).filter((x) => x.endsWith(".json"))) {
      const plate = f.replace(/\.json$/, "");
      const j = readJson(path.join(fgDir, f));
      const list = Array.isArray(j) ? j : j.fg || [];
      meta[plate] = { ...(meta[plate] || {}) };
      const own = (meta[plate].fg || []).filter((x) => !list.some((y) => y.id === x.id));
      meta[plate].fg = own.concat(list);
    }
  }
  // motion 28 plate parallax: h2/plates/depth.json (pipeline/h2/plate-depth.mjs) → meta[plate].depth when its __kmap.png exists
  // opt-in (opts.depth): preview, and build for an episode / shot at motion ≥ 28 — older episodes' data stays byte-identical
  const dj = opts.depth ? readJson(path.join(dir, "h2", "plates", "depth.json"), null) : null;
  if (dj) for (const [plate, d] of Object.entries(dj)) if (d && fs.existsSync(path.join(dir, "h2", "plates", `${plate}__kmap.png`))) meta[plate] = { ...(meta[plate] || {}), depth: d };
  return meta;
}

/** Build method of an episode: the script's `build:` (episode.json → method), else H2 for old `_anim_` experiments, else H1. */
export function buildMethod(dir) {
  const ep = readJson(path.join(dir, "episode.json"), {});
  const m = ep.method || ep.front?.build;
  if (m && /^h[123]$/i.test(String(m))) return String(m).toUpperCase(); // H3 = the 3-D method (docs/script-h3-bridge.md S0)
  return path.basename(dir).startsWith("_anim_") ? "H2" : "H1";
}
