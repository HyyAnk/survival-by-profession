// H2 plate detail (owner 2026-10-25, H2-E013 review): a deep camera zoom into a wide plate shows soft, blown-up painting.
// For every plate this finds the regions the shots zoom into, crops each one, has the image API redraw it with fine detail
// (same framing, nothing moved), and composes a bigger plate file (1920 × the deepest zoom px wide, ≤ 4800) with the redrawn
// regions aligned and feathered in. The stage still draws the plate at 1920×1080 stage px, so coordinates, occluders, doors
// and spots stay as measured — the picture is just sharper. Originals are kept in h2/plates_src/ (the compose always starts
// from them, so a re-run is safe); crops + redraws in h2/detail/.
//   node pipeline/h2/plate-detail.mjs <episode dir> [--min-zoom 1.5] [--only plate,plate] [--regions tiles.json] [--lanes N] [--color 0.7] [--min-corr 0.22] [--dry] [--force] [--compose-only]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, parseArgs, pool, log, ensureDir } from "../lib/common.mjs";
import { generateImage, laneCount } from "../lib/imgstudio.mjs";

const PY = path.join(path.dirname(fileURLToPath(import.meta.url)), "plate_detail.py");
const args = parseArgs();
const dir = path.resolve(args._[0]);
const minZ = Number(args["min-zoom"] || 1.5);
const only = args.only ? new Set(String(args.only).split(",")) : null;
const shots = readJson(path.join(dir, "shots.json")).shots.filter((s) => s.stage && s.stage.plate);
const plateDir = path.join(dir, "h2", "plates"), srcDir = ensureDir(path.join(dir, "h2", "plates_src")), detDir = ensureDir(path.join(dir, "h2", "detail"));

// the stage rect a camera point shows: [x0, y0, x1, y1] (stage px), centre clamped like stage.js
const camRect = ([x, y, z]) => {
  z = Math.max(1, z || 1);
  const cx = Math.min(Math.max(x, 960 / z), 1920 - 960 / z), cy = Math.min(Math.max(y, 540 / z), 1080 - 540 / z);
  return [cx - 960 / z, cy - 540 / z, cx + 960 / z, cy + 540 / z];
};
const camPoints = (st) => {
  const c = st.cam || {}, pts = [];
  if (c.from) pts.push(c.from);
  if (c.to) pts.push(c.to);
  for (const k of c.keys || []) pts.push(k[1]);
  if (c.follow) { const a = (st.actors || []).find((q) => (q.key || q.who) === c.follow || q.who === c.follow); if (a) pts.push([a.x, c.fy ?? a.y - 200, c.z || 1.5]); }
  return pts;
};
const area = (r) => (r[2] - r[0]) * (r[3] - r[1]);
const union = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];

// zoomed rects per plate (one per shot: the union of its zoomed camera points)
const want = {};
for (const s of shots) {
  const pl = s.stage.plate;
  if (only && !only.has(pl)) continue;
  const pts = camPoints(s.stage).filter((p) => (p[2] || 1) >= minZ);
  if (!pts.length) continue;
  const r = pts.map(camRect).reduce(union);
  const z = Math.max(...pts.map((p) => p[2] || 1));
  (want[pl] = want[pl] || []).push({ r, z, shot: s.id });
}
// merge overlapping rects of the same framing (one redraw serves several shots)
const regions = {};
for (const [pl, list] of Object.entries(want)) {
  const rs = list.map((x) => ({ r: x.r, z: x.z, shots: [x.shot] }));
  for (let merged = true; merged; ) {
    merged = false;
    outer: for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const u = union(rs[i].r, rs[j].r);
      // only near-duplicates merge: a merged region redrawn at 1920 px must still carry the detail the deepest zoom needs
      const a = area(rs[i].r), b = area(rs[j].r);
      if (area(u) <= 1.25 * Math.max(a, b) && Math.min(a, b) >= 0.6 * Math.max(a, b)) {
        rs[i] = { r: u, z: Math.max(rs[i].z, rs[j].z), shots: [...rs[i].shots, ...rs[j].shots] };
        rs.splice(j, 1); merged = true; break outer;
      }
    }
  }
  // 16:9 with a 5 % margin, kept inside the plate
  regions[pl] = rs.map((x) => {
    let [x0, y0, x1, y1] = x.r, w = (x1 - x0) * 1.05, h = (y1 - y0) * 1.05;
    if (w / h < 16 / 9) w = h * 16 / 9; else h = w * 9 / 16;
    w = Math.min(w, 1920); h = Math.min(h, 1080);
    const cx = Math.min(Math.max((x0 + x1) / 2, w / 2), 1920 - w / 2), cy = Math.min(Math.max((y0 + y1) / 2, h / 2), 1080 - h / 2);
    return { rect: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2].map((v) => Math.round(v)), z: x.z, shots: x.shots };
  }).filter((x) => x.rect[2] - x.rect[0] <= 1400); // a region close to the whole frame gains nothing from a redraw
  if (!regions[pl].length) delete regions[pl];
}
// `--regions <json>` (H2-E036 2026-11-16): extra hand-picked tiles { plate: [[x0, y0, x1, y1, z], …] } (stage px, 16:9) for fight
// areas that re-staged shots will zoom into before shots.json has those cameras; appended after the shot regions (indexes stay stable)
if (args.regions) {
  for (const [pl, list] of Object.entries(readJson(path.resolve(String(args.regions))))) {
    if (only && !only.has(pl)) continue;
    if (!fs.existsSync(path.join(plateDir, `${pl}.jpg`))) { log(`! --regions: no plate ${pl}`); continue; }
    const have = regions[pl] || (regions[pl] = []);
    for (const [x0, y0, x1, y1, z] of list) {
      const rect = [x0, y0, x1, y1].map((v) => Math.round(v));
      if (!have.some((h) => JSON.stringify(h.rect) === JSON.stringify(rect))) have.push({ rect, z: z || 3, shots: ["manual"] });
    }
  }
}
const nReg = Object.values(regions).reduce((a, r) => a + r.length, 0);
log(`plate detail: ${Object.keys(regions).length} plates · ${nReg} regions (zoom ≥ ${minZ})`);
fs.writeFileSync(path.join(detDir, "regions.json"), JSON.stringify(regions, null, 1));
if (args.dry) { for (const [pl, rs] of Object.entries(regions)) log(`  ${pl}: ${rs.map((x) => `[${x.rect}] z${x.z.toFixed(2)} (${x.shots.length})`).join(" · ")}`); process.exit(0); }

const py = (a) => spawnSync("python", [PY, ...a], { encoding: "utf8" });
const PROMPT = [
  "Reference image 1 is a soft, low-resolution crop of a background painting for a 2D cartoon animation.",
  "Redraw EXACTLY this picture at a much higher level of detail and sharpness: the same framing and camera, every building, wall, door, window, vehicle, tree, road line and object in exactly the same position, size and angle, the same colours, the same time of day and light.",
  "Add only fine detail: crisp clean outlines, small windows, bricks, tiles, leaves, cracks, fabric and metal texture, so it stays sharp when shown full screen.",
  "Do not add, remove, move or resize anything; do not change the perspective; do not crop or zoom.",
  "Style: hand-drawn cartoon background, softly painted with smooth gradients and thin coloured outlines (a darker shade of each local colour), calm and readable, not photorealistic, not 3D.",
  "Absolutely no people, figures, zombies or animals; no text, letters, numbers, signs with writing, watermark or border.",
].join(" ");

const jobs = [];
for (const [pl, rs] of Object.entries(regions)) rs.forEach((x, i) => jobs.push({ pl, i, ...x }));
if (!args["compose-only"]) {
  // originals once
  for (const pl of Object.keys(regions)) { const s = path.join(srcDir, `${pl}.jpg`); if (!fs.existsSync(s)) fs.copyFileSync(path.join(plateDir, `${pl}.jpg`), s); }
  await pool(jobs, Math.max(1, Math.min(Number(args.lanes) || Infinity, laneCount())), async (j) => {
    const crop = path.join(detDir, `${j.pl}__r${j.i}_crop.jpg`), out = path.join(detDir, `${j.pl}__r${j.i}.jpg`);
    // a redraw is reused only for the SAME region: after a camera change the regions move and r0 is another crop —
    // pasting the old picture into the new rect stretched it into smeared bands (H2-E020 msgwall_day, 2026-11-01)
    const side = out.replace(/\.jpg$/, ".rect.json");
    const same = fs.existsSync(side) && JSON.stringify(JSON.parse(fs.readFileSync(side, "utf8"))) === JSON.stringify(j.rect);
    if (fs.existsSync(out) && same && !args.force) return;
    py(["crop", path.join(srcDir, `${j.pl}.jpg`), j.rect.join(","), crop]);
    const r = await generateImage({ prompt: PROMPT, refs: [crop], refRoles: ["plate"], outPath: out, idemBase: `h2_detail_${j.pl}_${j.i}_${Date.now()}`, aspect: "16:9" });
    if (r.ok) fs.writeFileSync(side, JSON.stringify(j.rect));
    log(r.ok ? `✓ ${j.pl} r${j.i} [${j.rect}]${r.fallback_used ? " (imgstudio fallback)" : ""}` : `! ${j.pl} r${j.i} failed: ${(r.reasons || []).slice(-1)}`);
  });
}
// compose every plate from its original
let ok = 0, bad = 0;
const corrs = [];
for (const [pl, rs] of Object.entries(regions)) {
  const src = path.join(srcDir, `${pl}.jpg`);
  if (!fs.existsSync(src)) fs.copyFileSync(path.join(plateDir, `${pl}.jpg`), src);
  const sameRect = (img, rect) => { const s = img.replace(/\.jpg$/, ".rect.json"); return fs.existsSync(s) && JSON.stringify(JSON.parse(fs.readFileSync(s, "utf8"))) === JSON.stringify(rect); };
  const patches = rs.map((x, i) => ({ rect: x.rect, img: path.join(detDir, `${pl}__r${i}.jpg`) })).filter((p) => fs.existsSync(p.img) && sameRect(p.img, p.rect));
  // canvas wide enough for the deepest zoom to show ≈ 1 plate px per screen px (capped: each H2 render worker decodes it)
  const width = Math.min(4800, Math.round((1920 * Math.max(...rs.map((x) => x.z))) / 16) * 16);
  const pf = path.join(detDir, `${pl}__patches.json`);
  fs.writeFileSync(pf, JSON.stringify(patches));
  const r = py(["compose", src, path.join(plateDir, `${pl}.jpg`), "--width", String(width), "--patches", pf, "--color", String(args.color ?? 0.7), "--min-corr", String(args["min-corr"] ?? 0.22)]);
  const lines = (r.stdout || "").trim().split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const good = lines.filter((l) => l.ok).length;
  for (const l of lines) if (l.ok) corrs.push([pl, path.basename(l.img), l.corr]);
  ok += good; bad += lines.length - good;
  log(`${pl}: ${width} px, ${good}/${patches.length} regions pasted${lines.filter((l) => !l.ok).map((l) => ` · skipped ${path.basename(l.img)} (${l.why}${l.corr != null ? " " + l.corr : ""})`).join("")}${r.status ? " ERROR " + (r.stderr || "").slice(-200) : ""}`);
}
fs.writeFileSync(path.join(detDir, "compose.json"), JSON.stringify(corrs.sort((a, b) => a[2] - b[2]), null, 0));
log(`plate detail done: ${ok} regions pasted, ${bad} skipped (lowest line match ${corrs.length ? corrs[0][2] : "-"})`);
