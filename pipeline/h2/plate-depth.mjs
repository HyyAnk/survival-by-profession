// motion 28 plate parallax (2026-11-21): a depth map per plate, calibrated to its measured ground scale.
//   node pipeline/h2/plate-depth.mjs <episode dir> [--only id,id] [--force] [--model <hf id>]
// For every plate with a `ground` + `walk` in plates_meta: Depth Anything V2 (Base, CPU, the Chatterbox venv's torch) on the
// DISPLAYED image (__ext.jpg when it exists) → h2/plates/<id>__kmap.png (figure height per pixel, log scale) + h2/plates/depth.json
// { <id>: { L0, L1, w, h, src, fit, sig } }. A plate whose image changed since (size + mtime in `sig`) is redone.
// The engine (stage.js "motion 28 pass: plate parallax") warps the plate by that depth as the camera moves (WebGL), and shifts
// occluders / actors / objects by the depth of their foot line — guide: pipeline/h2/guide/camera-depth.md.
// Look at a plate's map: node pipeline/h2/plate-depth.mjs <dir> --sheet → h2/grids/depth_sheet.jpg (plate | map, side by side).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, writeJson, parseArgs, log } from "../lib/common.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = parseArgs(process.argv.slice(2));
const dir = path.resolve(args._[0]);
const pdir = path.join(dir, "h2", "plates");
const meta = readJson(path.join(dir, "h2", "plates_meta.json"), {});
const dj = path.join(pdir, "depth.json"), DJ = readJson(dj, {});
const only = args.only ? new Set(String(args.only).split(",")) : null;
const cfg = readJson(path.join(here, "..", "..", "channel", "channel.config.json"), {});
const py = (cfg.voice && cfg.voice.chatterbox && cfg.voice.chatterbox.python) ? cfg.voice.chatterbox.python.replace(/^~/, os.homedir()) : path.join(os.homedir(), ".cache", "sbp", "chatterbox", "venv", "Scripts", "python.exe");

const jobs = [];
let skippedOff = 0;
for (const [id, m] of Object.entries(meta)) {
  if (only && !only.has(id)) continue;
  const base = path.join(pdir, `${id}.jpg`); if (!fs.existsSync(base)) continue;
  if (m.parallax === false && !args.force) { skippedOff++; if (only) log(`${id}: parallax: false in plates_meta — skipped (--force to map anyway)`); continue; }
  if (!Array.isArray(m.ground) || m.ground.length < 2 || !Array.isArray(m.walk)) { if (only) log(`${id}: no ground / walk in plates_meta — skipped`); continue; }
  const e0 = m.ext, e = Array.isArray(e0) ? e0 : [e0 || 0, e0 || 0, e0 || 0, e0 || 0], extP = path.join(pdir, `${id}__ext.jpg`);
  const useExt = Math.max(...e) > 0 && fs.existsSync(extP), img = useExt ? extP : base;
  const box = useExt ? [-7.5 - 1935 * e[0], -1080 * e[1], 1935 * (1 + e[0] + e[2]), 1080 * (1 + e[1] + e[3])] : [-7.5, 0, 1935, 1080];
  const st = fs.statSync(img), sig = `${path.basename(img)}:${st.size}:${Math.round(st.mtimeMs)}`;
  const out = path.join(pdir, `${id}__kmap.png`);
  if (!args.force && DJ[id] && DJ[id].sig === sig && fs.existsSync(out)) continue;
  jobs.push({ id, img, out, box, ground: m.ground, walk: m.walk, src: useExt ? "ext" : "base", sig });
}
if (!args.sheet) {
  log(`plate-depth: ${jobs.length} plate(s) to map${skippedOff ? ` (${skippedOff} skipped: parallax: false)` : ""}${jobs.length ? " (CPU, ≈ 3–6 s each; the model downloads once, ≈ 390 MB)" : ""}`);
  if (jobs.length) {
    const jf = path.join(os.tmpdir(), `sbp_depth_${process.pid}.json`); fs.writeFileSync(jf, JSON.stringify(jobs));
    const r = spawnSync(py, [path.join(here, "plate_depth.py"), jf, ...(args.model ? [String(args.model)] : [])], { encoding: "utf8", maxBuffer: 64 << 20, env: { ...process.env, CUDA_VISIBLE_DEVICES: "", HF_HUB_DISABLE_TELEMETRY: "1" } });
    fs.rmSync(jf, { force: true });
    let ok = 0, bad = 0;
    for (const line of (r.stdout || "").split(/\r?\n/)) {
      let j; try { j = JSON.parse(line); } catch { continue; }
      const job = jobs.find((x) => x.id === j.id); if (!job) continue;
      if (j.ok) { DJ[j.id] = { L0: j.L0, L1: j.L1, w: j.w, h: j.h, src: j.src, fit: j.fit, sig: job.sig }; ok++; if (j.note) log(`  ! ${j.id}: ${j.note}`); }
      else { delete DJ[j.id]; bad++; log(`  ✗ ${j.id}: ${j.note}`); }
    }
    if (r.status !== 0 && !ok) { console.error((r.stderr || "").split(/\r?\n/).slice(-15).join("\n")); process.exit(1); }
    writeJson(dj, DJ);
    log(`plate-depth: ${ok} mapped, ${bad} failed → ${dj}`);
  }
}
if (args.sheet) { // plate | map side by side for every mapped plate (or --only)
  const ids = Object.keys(DJ).filter((id) => !only || only.has(id));
  const pyS = `import sys,json\nfrom PIL import Image, ImageOps\nL=json.loads(sys.argv[1]); rows=[]\nfor img,km in L:\n  a=Image.open(img).convert('RGB'); a.thumbnail((640,400)); b=ImageOps.colorize(Image.open(km).convert('L'),'#101830','#ffe08a').resize(a.size)\n  r=Image.new('RGB',(a.width*2+8,a.height),'#222'); r.paste(a,(0,0)); r.paste(b,(a.width+8,0)); rows.append(r)\nW=max(r.width for r in rows); H=sum(r.height+8 for r in rows); s=Image.new('RGB',(W,H),'#222'); y=0\nfor r in rows: s.paste(r,(0,y)); y+=r.height+8\ns.save(sys.argv[2], quality=85)\n`;
  const L = ids.map((id) => { const e = path.join(pdir, `${id}__ext.jpg`); return [DJ[id].src === "ext" && fs.existsSync(e) ? e : path.join(pdir, `${id}.jpg`), path.join(pdir, `${id}__kmap.png`)]; });
  fs.mkdirSync(path.join(dir, "h2", "grids"), { recursive: true });
  const out = path.join(dir, "h2", "grids", "depth_sheet.jpg");
  const r = spawnSync("python", ["-c", pyS, JSON.stringify(L), out], { encoding: "utf8" });
  if (r.status) console.error(r.stderr); else log(`depth sheet → ${out}`);
}
