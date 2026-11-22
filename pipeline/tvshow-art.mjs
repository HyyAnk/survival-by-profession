// YouTube TV-show key art: one 16:9 picture per concept (no text — the title is lettered by tvshow_brand.py).
//   node pipeline/tvshow-art.mjs [--only A,C] [--force] [--compose-only]
//   reads channel/branding/tvshow/tvshow.json → tvshow/art/<key>.jpg (imgstudio, Nano Banana Pro 4K first), then composes
//   tvshow/out/tvshow_<key>.jpg + _clean + preview with tvshow_brand.py
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT, CHANNEL_DIR, readJson, writeJson, parseArgs, pool, ensureDir, sha, log } from "./lib/common.mjs";
import { generateImage, FatalApiError } from "./lib/imgstudio.mjs";

const args = parseArgs();
const T = path.join(CHANNEL_DIR, "branding", "tvshow");
const brand = readJson(path.join(T, "tvshow.json"));
const out = ensureDir(path.join(T, "art"));
const manPath = path.join(out, "manifest.json");
const man = readJson(manPath, {});
const only = args.only ? new Set(String(args.only).split(",")) : null;
const refs = brand.refs.map((f) => path.join(ROOT, f)).filter((f) => fs.existsSync(f));
// best painters first: Nano Banana Pro → GPT-Image-2.5 quality → the channel's Nano Banana 2.1
const chain = [
  { provider_id: "flow-nano-banana-pro", label: "Flow Nano Banana Pro", max_refs: 3, attempts: 3 },
  { provider_id: "4e365439-00de-46ec-ae02-9c9df3280b7a", label: "GPT-Image-2.5-Quality-Slow", max_refs: 3, attempts: 2 },
  { provider_id: "flow-nano-banana-2", label: "Flow Nano Banana 2.1", max_refs: 3, attempts: 2 },
];
const jobs = brand.art.filter((j) => !only || only.has(j.key));

let spent = 0;
if (!args["compose-only"]) {
  try {
    await pool(jobs, 6, async (j) => {
      // edit_from: keep an art the owner/Claude liked and change one thing (`edit`) instead of redrawing it
      const src = j.edit_from && path.join(out, j.edit_from);
      const prompt = src
        ? `Edit the given picture. Keep the whole picture exactly the same: composition, framing, every character, pose, colour, lighting, background and drawing style. Absolutely no text. Only change this: ${j.edit}`
        : `${brand.style}\nMatch the drawing style of the reference images: the first is the channel style sheet, the second the zombie design; the third shows only the rendering quality, lighting and density to aim for — do not copy its scene or its characters.\n${brand.cast}\nSCENE: ${j.prompt}`;
      const jobRefs = src ? [src] : refs;
      const hash = sha(prompt + jobRefs.join("|"));
      const dst = path.join(out, `${j.key}.jpg`);
      if (!args.force && man[j.key] === hash && fs.existsSync(dst)) return;
      const r = await generateImage({
        backend: "imgstudio", chain, prompt, refs: jobRefs, outPath: dst, aspect: "16:9", resolution: "4K", quality: "high",
        idemBase: `sbp-tvshow-${j.key}-${hash.slice(0, 10)}${args.force ? "-f" + Date.now().toString(36) : ""}`,
      });
      if (!r.ok) return log(`✗ ${j.key}: ${r.reasons.join(" | ")}`);
      spent += r.cost_vnd;
      man[j.key] = hash;
      log(`✓ ${j.key} ${j.name} — ${r.provider} (${r.cost_vnd}đ)`);
    });
  } catch (e) {
    if (e instanceof FatalApiError) {
      console.error(`FATAL: ${e.message}`);
      process.exit(6);
    }
    throw e;
  }
  writeJson(manPath, man);
  log(`tv-show art: ${jobs.length} job(s), spent ${spent}đ → ${path.relative(ROOT, out)}`);
}
const r = spawnSync("python", [path.join(path.dirname(fileURLToPath(import.meta.url)), "tvshow_brand.py"), T], { stdio: "inherit" });
process.exit(r.status ?? 0);
