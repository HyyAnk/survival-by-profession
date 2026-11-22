// H2 — empty background plates (no people) for every location in <ep>/h2/plates.json.
//   node pipeline/h2/plates.mjs <episode dir> [--only id,id] [--force] [--lanes N]
// Wave 1 draws the base plates, wave 2 the variants ("base": same camera, new light) with the base as a plate ref.
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, ROOT, readJson, parseArgs, pool, log, ensureDir, loadConfig } from "../lib/common.mjs";
import { generateImage, FatalApiError, laneCount } from "../lib/imgstudio.mjs";
import { refPreamble, style } from "../lib/prompt.mjs";
import { lockToPlate } from "../lib/platelock.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const spec = readJson(path.join(dir, "h2", "plates.json")).plates;
const out = ensureDir(path.join(dir, "h2", "plates"));
const only = args.only ? new Set(String(args.only).split(",")) : null;
// 10 per API key (one key per line in the key file, one account each); Muse: one per account. `--lanes N` caps it
// (owner 2026-10-26: at most 12 Muse jobs at once across ALL stages — leave room for other work).
const lanes = Math.max(1, Math.min(Number(args.lanes) || Infinity, laneCount()));

const BG = "2D cartoon background painting for a YouTube animation, matching a calm hand-drawn webcomic: richly detailed, softly painted (smooth color gradients, atmospheric light, gentle shadows) with THIN COLORED outlines that are a darker shade of each local color, never pure black, low contrast so it stays calm. Clean and readable, not gritty, no heavy texture, no hatching.";
const EMPTY = "This is an EMPTY STAGE for animated characters that will be added later: absolutely no people, no figures, no zombies, no animals, no bodies anywhere in the image. Keep the walkable floor or ground clear and evenly lit. No text, no letters, no numbers, no signs with writing, no watermark, no logos, no frame or border. Not photorealistic, not 3D, not anime. No blood, no gore.";
const W = (style.worlds[ep.front.world.id]?.look || "").split(" Show zombies")[0];
const styleRef = { path: path.join(CHANNEL_DIR, "style", "anchors", `${ep.front.world.id}_world.jpg`), role: "style" };

const ids = Object.keys(spec).filter((id) => !only || only.has(id));
const failed = [];
for (const id of ids) if (spec[id].reuse) {
  const dst = path.join(out, `${id}.jpg`);
  const from = path.join(dir, spec[id].reuse);
  // an inherited plate (v5 Ep. 2) exists only once Ep. 1 has drawn it
  if (!fs.existsSync(from)) { log(`! ${id}: ${spec[id].reuse} not drawn yet — run h2-plates on ${spec[id].inherited_from || "the source episode"} first`); failed.push(id); continue; }
  if (!fs.existsSync(dst) || args.force) fs.copyFileSync(from, dst);
}
const job = async (id) => {
  const p = spec[id], dst = path.join(out, `${id}.jpg`);
  if (p.reuse || (fs.existsSync(dst) && !args.force)) return;
  // `ref` (a plate id or a list; H2-E036 2026-11-16): a CLOSER / other camera angle of a place another plate already shows —
  // that plate goes in as a "location" reference (same architecture, materials, colours; new framing), never plate-locked
  const locRefs = p.base ? [] : [].concat(p.ref || []).map((r) => ({ path: path.join(out, `${r}.jpg`), role: "location", name: p.ref_name || r }));
  // `blockout` (H2-E035 2026-11-18): a 3-D block-out image of this exact camera (pipeline/h2/blockout.py) — role "layout"
  const blkRefs = p.base || !p.blockout ? [] : [{ path: path.join(dir, p.blockout), role: "layout" }];
  const refs = p.base ? [{ path: path.join(out, `${p.base}.jpg`), role: "plate" }, styleRef] : [...blkRefs, ...locRefs, styleRef];
  const prompt = (n) => [refPreamble(refs.slice(0, n)), BG, W, `Scene: ${p.base ? (spec[p.base].prompt + " NOW: " + p.prompt) : p.prompt}`, EMPTY].filter(Boolean).join("\n");
  const r = await generateImage({ prompt, refs: refs.map((x) => x.path), outPath: dst, idemBase: `h2_plate_${ep.episode_id}_${id}_${Date.now()}`, aspect: "16:9" });
  // a variant plate (same camera, new light/state) stays pixel-identical to its base outside what changed (plate_lock.py)
  let lk = null;
  if (r.ok && p.base && p.lock !== false) lk = lockToPlate(path.join(out, `${p.base}.jpg`), dst, p.lock_opts || {});
  log(r.ok ? `ok ${id}${r.fallback_used ? " (fallback)" : ""}${lk ? ` [locked ${lk.mode}${lk.changed != null ? " " + (lk.changed * 100).toFixed(0) + "%" : ""}]` : ""}` : `FAIL ${id}: ${r.reasons.join(" | ")}`);
  if (!r.ok) failed.push(id);
};
try {
  await pool(ids.filter((id) => !spec[id].base), lanes, job);
  await pool(ids.filter((id) => spec[id].base), lanes, job);
} catch (e) {
  if (e instanceof FatalApiError) { console.error(e.message); process.exit(6); }
  throw e;
}
log(`plates: ${ids.length - failed.length}/${ids.length} ready in ${path.relative(ROOT, out)}`);
if (failed.length) process.exit(4);
