// W6 terrain map: the region's ground from channel/atlas/ground/terrain.mjs, drawn as a shaded relief map for review,
// plus a small summary (heights of the peaks and cities, river levels, lake levels) — docs/world-ground.md.
//
//   node pipeline/atlas/terrain-build.mjs [--px 0.2] [--box x0,y0,x1,y1] [--name region]
//     → channel/atlas/build/terrain/<name>.png  (+ <name>.json summary)
//
// px = km per pixel (0.2 → 800 × 600 for the whole region). --box draws a part (atlas km) at a finer px.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { urbanPolys, loadErosion } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, "channel/atlas/atlas.json"), "utf8"));
const { createTerrain } = await import(pathToFileURL(path.join(ROOT, "channel/atlas/ground/terrain.mjs")).href);
const W = atlas.world.w, H = atlas.world.h;
const T = createTerrain(atlas.terrain, { seed: atlas.terrain_seed ?? 7, W, H, urban: urbanPolys(atlas), erosion: args.includes("--no-erosion") ? null : await loadErosion() });

const box = (opt("--box", "") || `0,0,${W},${H}`).split(",").map(Number);
const px = Number(opt("--px", args.includes("--box") ? 0.02 : 0.2));
const name = opt("--name", args.includes("--box") ? "part" : "region");
const nx = Math.round((box[2] - box[0]) / px), ny = Math.round((box[3] - box[1]) / px);
const t0 = Date.now();
const hgt = new Float32Array((nx + 1) * (ny + 1));
for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) hgt[j * (nx + 1) + i] = T.heightAt(box[0] + i * px, box[1] + j * px);

const COL = { urban: [168, 164, 154], sea: [70, 120, 150], river: [80, 140, 170], lake: [80, 140, 170], beach: [222, 208, 160], marsh: [130, 140, 92], farm: [178, 186, 120], forest: [70, 112, 70], hills: [150, 160, 110], rock: [140, 132, 124], snow: [240, 242, 246], land: [160, 172, 118] };
const rgb = Buffer.alloc(nx * ny * 3);
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
  const x = box[0] + (i + 0.5) * px, y = box[1] + (j + 0.5) * px;
  const k = j * (nx + 1) + i, h = hgt[k];
  const w = T.waterAt(x, y);
  let c;
  if (w && h < w.level) { const deep = Math.min(1, (w.level - h) / 30); c = COL[w.kind].map((v, n) => v * (1 - 0.35 * deep) + [10, 30, 50][n] * 0.35 * deep); }
  else {
    c = COL[T.classAt(x, y, h)];
    // hillshade: light from the north-west
    const dx = (hgt[k + 1] - h) / (px * 1000), dy = (hgt[k + nx + 1] - h) / (px * 1000);
    const shade = Math.max(0.45, Math.min(1.35, 1 + (-dx - dy) * 2.2));
    const tint = Math.min(1, h / 2400) * 0.18;
    c = c.map((v) => v * shade * (1 - tint) + 255 * tint);
  }
  const o = (j * nx + i) * 3; rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
}
const out = path.join(ROOT, "channel/atlas/build/terrain");
fs.mkdirSync(out, { recursive: true });
const raw = path.join(out, `${name}.rgb`);
fs.writeFileSync(raw, rgb);
// labels: cities, peaks (with the height the terrain really reaches), lakes
const labels = [];
const toPx = ([x, y]) => [(x - box[0]) / px, (y - box[1]) / px];
for (const c of atlas.cities) labels.push({ at: toPx(c.label_at), text: `${c.name} ${Math.round(T.heightAt(...c.label_at))} m` });
for (const p of atlas.terrain.peaks || []) labels.push({ at: toPx(p.at), text: `${p.name} ${Math.round(T.heightAt(...p.at))} m` });
const py = `
import sys, json
from PIL import Image, ImageDraw
nx, ny = ${nx}, ${ny}
im = Image.frombytes("RGB", (nx, ny), open(sys.argv[1], "rb").read())
d = ImageDraw.Draw(im)
for l in json.loads(sys.argv[3]):
    x, y = l["at"]
    if 0 <= x < nx and 0 <= y < ny:
        d.ellipse([x-3, y-3, x+3, y+3], fill=(20, 20, 20))
        d.text((x+6, y-6), l["text"], fill=(15, 15, 15))
im.save(sys.argv[2])
`;
const png = path.join(out, `${name}.png`);
const r = spawnSync("python", ["-c", py, raw, png, JSON.stringify(labels)], { encoding: "utf8" });
fs.rmSync(raw, { force: true });
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }

const summary = {
  terrain_version: 1, seed: T.seed, box_km: box, km_per_px: px,
  cities: Object.fromEntries(atlas.cities.map((c) => [c.id, Math.round(T.heightAt(...c.label_at))])),
  peaks: Object.fromEntries((atlas.terrain.peaks || []).map((p) => [p.name, { atlas: p.m, terrain: Math.round(T.heightAt(...p.at)) }])),
  rivers: T.rivers.map((rv) => ({ name: rv.name, levels: rv.levels })),
  lakes: T.lakes.map((l) => ({ name: l.name, level: l.level })),
  range_m: [Math.round(hgt.reduce((a, b) => Math.min(a, b), Infinity)), Math.round(hgt.reduce((a, b) => Math.max(a, b), -Infinity))],
};
fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(summary, null, 1));
console.log(`[terrain] ${png} (${nx}×${ny}, ${((Date.now() - t0) / 1000).toFixed(1)} s) · heights ${summary.range_m.join(" … ")} m`);
console.log(`[terrain] cities ${JSON.stringify(summary.cities)} · peaks ${Object.entries(summary.peaks).map(([k, v]) => `${k} ${v.terrain}/${v.atlas}`).join(", ")}`);
console.log(`[terrain] lakes ${summary.lakes.map((l) => `${l.name} ${l.level} m`).join(", ")} · rivers ${summary.rivers.map((rv) => `${rv.name} ${rv.levels[0]}→${rv.levels.at(-1)} m`).join(", ")}`);
