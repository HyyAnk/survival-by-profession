// H2 plate extension (owner 2026-11-01: "the camera sits too close, the people fill the frame and hide the places"). A plate
// painted close gives the camera no room: zoom 1.0 already shows all of it. This has the image API paint the world AROUND the
// plate (the plate shrunk into the middle of a 16:9 frame, a grey border to fill), puts the original back pixel-exact in the
// middle (plate_extend.py) → h2/plates/<id>__ext.jpg, and sets plates_meta[id].ext = m. The stage then lets the camera pull
// back to zoom 1 / (1 + 2m) on that plate; coordinates, occluders, doors and spots stay as measured.
//   node pipeline/h2/plate-extend.mjs <episode dir> --only a,b [--m 0.35] [--tries 3] [--force] [--paste-only] [--note "extra border instruction"]
// 2026-11-09 (owner: seams, doubled doors, "a room inside a room" at H2-E018 5:20 / 5:30 / 6:20): plate_extend.py fits the
// painting at its real scale, bends it onto the plate's lines and feathers 7 % inside the plate's edge; each side is checked and a
// failing side is cut (no margin there). Up to --tries paintings per plate, the best kept. --paste-only re-fits the kept painting
// (h2/extend/<id>__painted.jpg, its m in <id>__painted.json) without painting again.
// A twin plate (`base` in plates.json: the same camera in another light) is painted with its base's extension as a second
// reference so both show the same surroundings. Look at every h2/plates/<id>__ext.jpg (seams, a second copy of the room,
// people or text in the margin) and redraw with --only <id> --force.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, parseArgs, pool, log, ensureDir } from "../lib/common.mjs";
import { generateImage, laneCount } from "../lib/imgstudio.mjs";

const PY = path.join(path.dirname(fileURLToPath(import.meta.url)), "plate_extend.py");
const args = parseArgs();
const dir = path.resolve(args._[0]);
// 0.35 since 2026-11-09: the painter draws the middle ~15 % bigger than the canvas has it, which eats the margin; at 0.35 the
// fitted margin lands near 0.2 a side
const m = Number(args.m || 0.35);
if (!args.only) { console.error("--only <plate,…> is required (node pipeline/h2/framing.mjs <ep> --fix --dry lists the plates that are too close)"); process.exit(2); }
const only = String(args.only).split(",").filter(Boolean);
const plateDir = path.join(dir, "h2", "plates"), work = ensureDir(path.join(dir, "h2", "extend"));
const platesJ = readJson(path.join(dir, "h2", "plates.json"));
const P = platesJ.plates || platesJ;
const metaPath = path.join(dir, "h2", "plates_meta.json");
const py = (a) => spawnSync("python", [PY, ...a], { encoding: "utf8" });

const PROMPT = (twin) => [
  "Reference image 1 is a background painting for a 2D cartoon animation, shrunk into the middle of the frame with a flat grey border around it.",
  "Paint the grey border: continue the same place outward on every side as if the camera had stepped back, so the result is one seamless wider picture of the same location.",
  "Keep the middle picture exactly as it is: same position, size, perspective, colours, light and time of day; continue every wall, floor, mat, ceiling, window, street, railing and line straight across the old edge, with the same vanishing point.",
  "Keep the place's logic: a room stays closed — where the middle shows a wall or a corner, the wall carries on; never open a wall, a corner or a ceiling onto the outside, never add a new doorway, window or opening the middle does not suggest; an outdoor scene stays the same street, yard or field.",
  "Outside it add only what such a place has around it (more wall, ceiling and lights, more floor, the next door or window, more street, sky and buildings), calm and uncluttered; no second copy of anything in the middle.",
  twin ? "Reference image 2 shows the same wider view in another light: paint the border with exactly the same surroundings, in the light of the middle picture." : "",
  "Style: hand-drawn cartoon background, softly painted with smooth gradients and thin coloured outlines (a darker shade of each local colour), not photorealistic, not 3D.",
  "Absolutely no people, figures, zombies or animals; no text, letters, numbers, signs with writing, watermark, frame or border.",
  // --note "…": a plate-specific instruction for the border (H2-E016: "every wall lamp in the border is unlit" for a power-cut
  // twin whose base extension shows lit lamps)
  args.note ? String(args.note) : "",
].filter(Boolean).join(" ");

// bases first, so a twin can use its base's extension
const order = [...only].sort((a, b) => (only.includes(P[b]?.base) && P[a]?.base === b ? 1 : 0) - (only.includes(P[a]?.base) && P[b]?.base === a ? 1 : 0));
const bases = order.filter((id) => !(P[id]?.base && only.includes(P[id].base)));
const twins = order.filter((id) => !bases.includes(id));
const exts = {}; // id → ext; merged into a FRESH read of plates_meta.json at the end (see below)
const results = {};
async function run(id) {
  const src = path.join(plateDir, `${id}.jpg`), out = path.join(plateDir, `${id}__ext.jpg`);
  if (!fs.existsSync(src)) { log(`! ${id}: no plate`); return; }
  if (fs.existsSync(out) && !args.force && !args["paste-only"]) { results[id] = "kept"; return; }
  const canvas = path.join(work, `${id}__canvas.jpg`), painted = path.join(work, `${id}__painted.jpg`), side = painted.replace(/\.jpg$/, ".json");
  // the margin a painting was made with travels with it (--paste-only re-fits it with the same m; paintings from before
  // 2026-11-09 have no sidecar: they were made at 0.25)
  const mOf = (f) => { try { return JSON.parse(fs.readFileSync(f.replace(/\.jpg$/, ".json"), "utf8")).m; } catch { return 0.25; } };
  const paste = (pf, of) => {
    const p = py(["paste", src, pf, of, "--m", String(mOf(pf))]);
    try { return JSON.parse((p.stdout || "").trim().split("\n").pop()); } catch { return { ok: false, err: (p.stderr || "").slice(-200) }; }
  };
  // a try is better with more sides kept, then a higher worst agreement, then wider margins
  const score = (j) => (j && j.ok ? 1000 : 0) + 100 * (4 - (j?.cut || []).length) + 50 * Math.min(...(j?.agree || [0])) + 10 * (j?.ext || [0]).reduce((a, b) => a + b, 0);
  let best = null;
  if (args["paste-only"]) {
    if (!fs.existsSync(painted)) { log(`! ${id}: no painting to re-fit (${path.relative(dir, painted)})`); results[id] = "no painting"; return; }
    best = { j: paste(painted, out), f: painted };
  } else {
    // 2026-11-09: up to `--tries` paintings (default 3), stop at the first with every side kept; keep the best
    py(["canvas", src, canvas, "--m", String(m)]);
    const baseExt = P[id]?.base && path.join(plateDir, `${P[id].base}__ext.jpg`);
    const twin = baseExt && fs.existsSync(baseExt);
    const tries = Math.max(1, Number(args.tries) || 3);
    for (let n = 1; n <= tries; n++) {
      const pf = n === 1 ? painted : painted.replace(/\.jpg$/, `_${n}.jpg`), of = path.join(work, `${id}__try${n}.jpg`);
      const r = await generateImage({ prompt: PROMPT(twin), refs: twin ? [canvas, baseExt] : [canvas], refRoles: twin ? ["plate", "location"] : ["plate"], outPath: pf, idemBase: `h2_extend_${id}_${n}_${Date.now()}`, aspect: "16:9" });
      if (!r.ok) { log(`! ${id}: painting ${n} failed: ${(r.reasons || []).slice(-1)}`); continue; }
      fs.writeFileSync(pf.replace(/\.jpg$/, ".json"), JSON.stringify({ m }) + "\n");
      const j = paste(pf, of);
      log(`  ${id} try ${n}: ${j.ok ? "ok" : "not ok"} corr ${j.corr} scale ${j.scale} agree ${JSON.stringify(j.agree)} cut ${(j.cut || []).join("") || "-"}`);
      if (!best || score(j) > score(best.j)) best = { j, f: pf, of };
      if (j.ok && !(j.cut || []).length) break;
    }
    if (best && best.of) { fs.copyFileSync(best.of, out); if (best.f !== painted) { fs.copyFileSync(best.f, painted); fs.copyFileSync(best.f.replace(/\.jpg$/, ".json"), side); } }
  }
  const j = best && best.j;
  if (!j || !j.ok) { log(`! ${id}: no painting lines up with the plate (${j ? `corr ${j.corr}, cut ${(j.cut || []).join("")}` : "none painted"}) — redraw with --force`); results[id] = "misaligned"; return; }
  exts[id] = j.ext;
  results[id] = `ok (corr ${j.corr}, scale ${j.scale}${(j.cut || []).length ? `, no margin ${j.cut.join("")}` : ""})`;
  log(`✓ ${id} → ${path.relative(dir, out)} corr ${j.corr} agree ${JSON.stringify(j.agree)}${(j.cut || []).length ? ` · side(s) ${j.cut.join("")} cut` : ""}`);
}
// `--lanes N` caps concurrent jobs (owner 2026-10-26: ≤ 12 Muse jobs at once across all stages)
const lanes = Math.max(1, Math.min(Number(args.lanes) || Infinity, laneCount()));
await pool(bases, lanes, run);
await pool(twins, lanes, run);
// re-read right before writing: a run takes minutes and planners / measurers may add plates meanwhile — writing the copy
// read at the start dropped two entries added during a run (H2-E020 skywalk plates, 2026-11-01). Only `ext` is touched.
if (Object.keys(exts).length) {
  const meta = readJson(metaPath);
  for (const [id, ext] of Object.entries(exts)) meta[id] = { ...(meta[id] || {}), ext };
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 1) + "\n");
}
log(`plate extend: ${Object.entries(results).map(([k, v]) => `${k} ${v}`).join(" · ")}`);
log("look at every h2/plates/<id>__ext.jpg, then: node pipeline/h2/framing.mjs <ep dir> --fix");
