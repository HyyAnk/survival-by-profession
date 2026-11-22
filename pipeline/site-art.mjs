// Channel site paintings (site/ v3): one picture per entry of channel/branding/site/site_art.json (no text in any picture).
//   node pipeline/site-art.mjs [--only hero,dawn] [--force]
//   → channel/branding/site/art/<key>.jpg (imgstudio, Nano Banana Pro 4K first); web copies are made by the site build.
import fs from "node:fs";
import path from "node:path";
import { ROOT, CHANNEL_DIR, readJson, writeJson, parseArgs, pool, ensureDir, sha, log } from "./lib/common.mjs";
import { generateImage, FatalApiError } from "./lib/imgstudio.mjs";

const args = parseArgs();
const S = path.join(CHANNEL_DIR, "branding", "site");
const spec = readJson(path.join(S, "site_art.json"));
const out = ensureDir(path.join(S, "art"));
const manPath = path.join(out, "manifest.json");
const man = readJson(manPath, {});
const only = args.only ? new Set(String(args.only).split(",")) : null;
const refs = spec.refs.map((f) => path.join(ROOT, f)).filter((f) => fs.existsSync(f));
// same painters as the TV-show key art: Nano Banana Pro → GPT-Image-2.5 quality → Nano Banana 2.1
const chain = [
  { provider_id: "flow-nano-banana-pro", label: "Flow Nano Banana Pro", max_refs: 3, attempts: 3 },
  { provider_id: "4e365439-00de-46ec-ae02-9c9df3280b7a", label: "GPT-Image-2.5-Quality-Slow", max_refs: 3, attempts: 2 },
  { provider_id: "flow-nano-banana-2", label: "Flow Nano Banana 2.1", max_refs: 3, attempts: 2 },
];
const jobs = spec.art.filter((j) => !only || only.has(j.key));

let spent = 0;
try {
  await pool(jobs, 6, async (j) => {
    // edit_from: keep a picture and change one thing (`edit`) instead of redrawing it
    const src = j.edit_from && path.join(out, j.edit_from);
    const prompt = src
      ? `Edit the given picture. Keep the whole picture exactly the same: composition, framing, every character, pose, colour, lighting, background and drawing style. Absolutely no text. Only change this: ${j.edit}`
      : `${spec.style}\nMatch the drawing style of the reference images: the first is the channel style sheet (copy only its line quality and character construction, not its daylight cafe mood), the second the design of the dead; the third shows only the rendering quality and painterly finish to aim for — do not copy its scene or characters.\nSCENE: ${j.prompt}`;
    const jobRefs = src ? [src] : refs;
    const hash = sha(prompt + jobRefs.join("|") + j.aspect);
    const dst = path.join(out, `${j.key}.jpg`);
    if (!args.force && man[j.key] === hash && fs.existsSync(dst)) return;
    const r = await generateImage({
      backend: "imgstudio", chain, prompt, refs: jobRefs, outPath: dst, aspect: j.aspect || "16:9", resolution: "4K", quality: "high",
      idemBase: `sbp-site-${j.key}-${hash.slice(0, 10)}${args.force ? "-f" + Date.now().toString(36) : ""}`,
    });
    if (!r.ok) return log(`✗ ${j.key}: ${r.reasons.join(" | ")}`);
    spent += r.cost_vnd;
    man[j.key] = hash;
    writeJson(manPath, man);
    log(`✓ ${j.key} — ${r.provider} (${r.cost_vnd}đ)`);
  });
} catch (e) {
  if (e instanceof FatalApiError) {
    console.error(`FATAL: ${e.message}`);
    process.exit(6);
  }
  throw e;
}
log(`site art: ${jobs.length} job(s), spent ${spent}đ → ${path.relative(ROOT, out)}`);
