// H2 — illustrated inserts shown INSIDE the animation: photos on a phone screen, TV/monitor pictures, the
// illustration of a FILE NOTE scene. Same painted channel look as the plates.
//   node pipeline/h2/inserts.mjs <episode dir> [--only id,id] [--force]
// Reads <ep>/h2/inserts.json → { inserts: { id: { prompt, aspect: "3:4"|"1:1"|"16:9", kind: "photo"|"diagram" } } }
// Writes <ep>/h2/inserts/<id>.jpg. A "diagram" is an explainer illustration: objects only, no letters.
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, ROOT, readJson, parseArgs, pool, log, ensureDir } from "../lib/common.mjs";
import { generateImage, FatalApiError, laneCount } from "../lib/imgstudio.mjs";
import { refPreamble, style } from "../lib/prompt.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const spec = { ...readJson(path.join(dir, "h2", "inserts.json")).inserts };
const fragDir = path.join(dir, "h2", "inserts.d");
if (fs.existsSync(fragDir)) for (const f of fs.readdirSync(fragDir).filter((x) => x.endsWith(".json"))) Object.assign(spec, readJson(path.join(fragDir, f)).inserts || {});
const out = ensureDir(path.join(dir, "h2", "inserts"));
const only = args.only ? new Set(String(args.only).split(",")) : null;
const W = (style.worlds[ep.front.world.id]?.look || "").split(" Show zombies")[0];
const styleRef = { path: path.join(CHANNEL_DIR, "style", "anchors", `${ep.front.world.id}_world.jpg`), role: "style" };
const LOOK = "2D cartoon illustration for a YouTube animation, matching a calm hand-drawn webcomic: softly painted, smooth gradients, thin colored outlines a darker shade of each local color, clean and readable.";
const KIND = {
  photo: "It is a phone photo inside the story: framed like a quick snapshot, slightly tilted, natural light. No people visible (only shadows if the scene says so).",
  diagram: "It is an educational explainer illustration on a plain warm off-white paper background: one clear central subject drawn larger, two or three small supporting objects around it, generous empty margins for labels added later, like a page of an illustrated field guide.",
};
const NOTEXT = "No text, no letters, no numbers, no labels, no captions, no logos, no watermark, no frame. No blood, no gore. Not photorealistic, not 3D.";
const ids = Object.keys(spec).filter((id) => !only || only.has(id));
const failed = [];
try {
  await pool(ids, laneCount(), async (id) => {
    const p = spec[id], dst = path.join(out, `${id}.jpg`);
    if (fs.existsSync(dst) && !args.force) return;
    // diagrams: no world-scene style ref (it bleeds a street into the paper); the LOOK text carries the style
    const refs = p.kind === "diagram" ? [] : [styleRef];
    const prompt = (n) => [refPreamble(refs.slice(0, n)), LOOK, p.kind === "photo" ? W : "", KIND[p.kind || "photo"], `Subject: ${p.prompt}`, NOTEXT].filter(Boolean).join("\n");
    const r = await generateImage({ prompt, refs: refs.map((x) => x.path), outPath: dst, idemBase: `h2_insert_${ep.episode_id}_${id}_${Date.now()}`, aspect: p.aspect || "3:4" });
    log(r.ok ? `ok ${id}` : `FAIL ${id}: ${r.reasons.join(" | ")}`);
    if (!r.ok) failed.push(id);
  });
} catch (e) {
  if (e instanceof FatalApiError) { console.error(e.message); process.exit(6); }
  throw e;
}
log(`inserts: ${ids.length - failed.length}/${ids.length} in ${path.relative(ROOT, out)}`);
if (failed.length) process.exit(4);
