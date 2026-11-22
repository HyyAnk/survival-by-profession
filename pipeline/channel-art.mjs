// YouTube channel art: banner + avatar backgrounds (no text — lettering is set by channel_brand.py).
//   node pipeline/channel-art.mjs [--only banner_A,avatar_B] [--force]
//   reads channel/branding/brand.json → channel/branding/art/<key>.jpg, then composes the finals with channel_brand.py
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, readJson, writeJson, parseArgs, pool, ensureDir, sha, log } from "./lib/common.mjs";
import { generateImage, FatalApiError } from "./lib/imgstudio.mjs";

const args = parseArgs();
const B = path.join(CHANNEL_DIR, "branding");
const brand = readJson(path.join(B, "brand.json"));
const out = ensureDir(path.join(B, "art"));
const manPath = path.join(out, "manifest.json");
const man = readJson(manPath, {});
const only = args.only ? new Set(String(args.only).split(",")) : null;
const refs = ["style_A.jpg", "W01_creature.jpg"].map((f) => path.join(CHANNEL_DIR, "style", "anchors", f)).filter((f) => fs.existsSync(f));
const jobs = [...brand.banner.map((j) => ({ ...j, aspect: "16:9" })), ...brand.avatar.map((j) => ({ ...j, aspect: "1:1" }))].filter((j) => !only || only.has(j.key));

let spent = 0;
try {
  await pool(jobs, 6, async (j) => {
    const prompt = `${brand.style}\nMatch the drawing style of the reference images (the style sheet and the zombie design).\n${j.prompt}`;
    const hash = sha(prompt + j.aspect);
    const dst = path.join(out, `${j.key}.jpg`);
    if (!args.force && man[j.key] === hash && fs.existsSync(dst)) return;
    const r = await generateImage({ prompt, refs, outPath: dst, aspect: j.aspect, idemBase: `sbp-brand-${j.key}-${hash.slice(0, 10)}${args.force ? "-f" + Date.now().toString(36) : ""}` });
    if (!r.ok) return log(`✗ ${j.key}: ${r.reasons.join(" | ")}`);
    spent += r.cost_vnd;
    man[j.key] = hash;
    log(`✓ ${j.key} (${r.cost_vnd}đ)`);
  });
} catch (e) {
  if (e instanceof FatalApiError) {
    console.error(`FATAL: ${e.message}`);
    process.exit(6);
  }
  throw e;
}
writeJson(manPath, man);
log(`channel art: ${jobs.length} job(s), spent ${spent}đ → ${path.relative(CHANNEL_DIR, out)}`);
const r = spawnSync("python", [path.join(path.dirname(fileURLToPath(import.meta.url)), "channel_brand.py"), B], { stdio: "inherit" });
process.exit(r.status ?? 0);
