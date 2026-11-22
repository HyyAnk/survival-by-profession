// Illustrations for the code diagrams (owner 2026-10-17: "diagrams and FILE NOTES must be drawn in detail, not overly
// simple"). The AI draws a detailed, text-free explainer illustration on the diagram's paper colour; the code then
// animates labels, leader lines, highlights, rings, charts and ticks on top of it (lib/diagram.mjs `art` element).
//
//   shots.json → diagram_art: { "<key>": "what to draw (a cutaway / cross-section / scene, objects only)" }
//   node pipeline/diagram-art.mjs <E###> [--only key,key] [--force]   → images/diagrams/<key>.jpg (16:9, #F2EEE3 paper)
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, pool, sha, log, ensureDir } from "./lib/common.mjs";
import { generateImage, laneCount, FatalApiError, useEpisodeBackend } from "./lib/imgstudio.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
useEpisodeBackend(ep);
const plan = readJson(path.join(dir, "shots.json"));
const art = plan.diagram_art || {};
const out = ensureDir(path.join(dir, "images", "diagrams"));
const manPath = path.join(out, "manifest.json");
const man = readJson(manPath, {});
const only = args.only ? new Set(String(args.only).split(",")) : null;

export const ART_STYLE =
  "Explainer illustration for an animated YouTube documentary, like a clear page of an illustrated handbook: clean cartoon technical drawing with bold dark outlines and flat colours with one soft shade. MEDIUM detail (owner 2026-10-17: not too simple, not too busy): the main shapes and the 3–5 parts that matter are clearly drawn and easy to read at a glance; leave out small clutter — no rivet rows, no wire bundles, no tiny screws, no dense textures. Cutaway or cross-section only where it shows the key part. Plain warm off-white paper background (#F2EEE3) filling the whole frame, no scenery behind the object, soft contact shadow only. Objects only: no people, no stick figures, no zombies. Absolutely no text, no letters, no numbers, no labels, no arrows, no callout lines, no logos, no frame or border — labels are added later by the editor, so leave clear empty paper around the object. Not photorealistic, not 3D render, not anime.";

const jobs = Object.entries(art).filter(([k]) => !only || only.has(k));
let spent = 0;
try {
  await pool(jobs, laneCount(), async ([key, desc]) => {
    const prompt = `${ART_STYLE}\nDraw: ${desc}`;
    const hash = sha(prompt);
    const dst = path.join(out, `${key}.jpg`);
    if (!args.force && man[key] === hash && fs.existsSync(dst)) return;
    const r = await generateImage({ prompt, refs: [], outPath: dst, aspect: "16:9", idemBase: `sbp-${ep.episode_id}-dgart-${key}-${hash.slice(0, 10)}${args.force ? "-f" + Date.now().toString(36) : ""}` });
    if (!r.ok) return log(`✗ ${key}: ${r.reasons.join(" | ")}`);
    spent += r.cost_vnd;
    man[key] = hash;
    log(`✓ diagram art ${key} (${r.cost_vnd}đ)`);
  });
} catch (e) {
  if (e instanceof FatalApiError) {
    console.error(`FATAL: ${e.message}`);
    process.exit(6);
  }
  throw e;
}
writeJson(manPath, man);
log(`diagram art: ${jobs.length} item(s), spent ${spent}đ → ${path.relative(dir, out)}`);
