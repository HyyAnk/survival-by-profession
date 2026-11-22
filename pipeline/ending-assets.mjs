// Ending kit per WORLD — the art behind the "File closed." case-file card. Every episode of one world shares
// its world's kit; each world gets its own look (a zombie-era detective desk is wrong for an AI-run city).
//
//   node pipeline/ending-assets.mjs --world W01 [--only desk,cover,inside] [--force]
// → channel/style/ending/<world>/{desk,inside}.jpg, cover.png (cut out), stamp.png (drawn locally)
// A world without an entry in KITS stops with a message: write its art direction here first.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, parseArgs, pool, log, sha } from "./lib/common.mjs";
import { generateImage } from "./lib/imgstudio.mjs";

const args = parseArgs();
const world = String(args.world || "").toUpperCase();
const STYLE =
  "2D digital illustration in a painted cartoon style: clean black ink outlines, richly textured flat colors, soft cinematic light, gritty and atmospheric. No text, no letters, no numbers, no labels, no logos, no watermark, no people.";

// desk = top-down surface with an EMPTY centre (the file lies there), cover/inside = the file itself filling the image.
const KITS = {
  W01: {
    stamp: { text: "FILE CLOSED", rgb: [168, 16, 30] },
    desk: "Top-down view straight onto an old, scarred dark wooden detective desk at night. One weak desk lamp off the top edge casts a warm, slightly sickly yellow pool of light on the middle of the desk; everything toward the edges sinks into deep near-black shadow with a cold teal tint. At the far edges only: a chipped mug of cold coffee with rings on the wood, a heavy old flashlight, a few loose rusty paper clips, a crumpled scrap of paper, a dusty cobweb in one corner, scratches and old water stains on the wood. The large centre of the desk is completely EMPTY (bare wood) — nothing in the middle. Eerie, lonely, oppressive mood.",
    cover: "Flat top-down view of the FRONT COVER of a very old, worn manila case-file folder, the folder filling the entire image edge to edge with no background visible. Aged yellow-brown cardboard, darkened and grimy toward the edges, deep creases, frayed torn corners, coffee-ring stains, a brown water stain, a dark smudged fingerprint, a strip of old yellowed tape on one corner, faint scuffs. Completely blank — no text, no labels, no stamps.",
    inside: "Flat top-down view of the INSIDE page of a very old, worn manila case-file folder, filling the entire image edge to edge with no background visible. Aged, stained cream-yellow paper-card with a darker fold line near the left edge, creases, faint foxing spots, a coffee ring, grime at the corners. Completely blank — no text, no writing, no photos, no stamps.",
  },
  W02: {
    // AI takeover (made for E006, 2026-10-16): a human dossier the System archived, on a cold records-room table; red stamp = the Seekers' red light
    stamp: { text: "FILE CLOSED", rgb: [168, 16, 30] },
    desk: "Top-down view straight onto a cold, spotless pale-grey metal archive table in a sterile records room at night, lit by a thin cyan glow from a light strip off the top edge; the edges fade into cold blue-black shadow. At the far edges only: the corner of a dead tablet with a cracked screen, one long thin dark-grey metal robot hand lying still with its fingers slightly curled, a tiny glowing red standby light on a black device, a neat stack of identical grey folders, a single human coffee cup left behind, faint dust. The large centre of the table is completely EMPTY. Clinical, silent, unsettling mood.",
    cover: "Flat top-down view of the FRONT COVER of a pale grey institutional archive folder, filling the entire image edge to edge with no background visible. Slightly scuffed, one bent corner, a faint coffee ring and a smudged fingerprint left by a human hand, a thin cyan stripe along one edge. Completely blank — no text, no labels, no barcodes, no stamps.",
    inside: "Flat top-down view of the INSIDE page of a pale grey institutional archive folder, filling the entire image edge to edge with no background visible. Clean off-white card with a fold line near the left edge, a faint grid, one small coffee ring. Completely blank — no text, no writing, no photos.",
  },
  W03: {
    // alien invasion (draft — review before the first W03 episode): a resistance field dossier in a dim bunker under violet light
    stamp: { text: "FILE CLOSED", rgb: [168, 16, 30] },
    desk: "Top-down view straight onto a battered steel field table in an underground bunker at night, lit by a weak hanging bulb off the top edge; a faint violet glow from outside tints the far edges, which fall into deep shadow. At the far edges only: a cracked radio handset, a dented canteen, a folded paper map, a few spent batteries, sand and grit, a tangle of wire. The large centre of the table is completely EMPTY. Tense, hidden, ominous mood.",
    cover: "Flat top-down view of the FRONT COVER of a battered olive-green military field dossier, filling the entire image edge to edge with no background visible. Scuffed card, sand-dusted, water-stained, one torn corner taped, a dark fingerprint, faint violet scorch marks at an edge. Completely blank — no text, no labels, no stamps.",
    inside: "Flat top-down view of the INSIDE page of a battered olive-green military field dossier, filling the entire image edge to edge with no background visible. Grimy pale paper-card with a fold line near the left edge, creases, sand grains, a water stain. Completely blank — no text, no writing, no photos.",
  },
};

const kit = KITS[world];
if (!kit) {
  console.error(`STOP: no ending kit art direction for world "${world || "?"}". Add it to KITS in pipeline/ending-assets.mjs (desk / cover / inside / stamp), then run with --world ${world || "W##"}.`);
  process.exit(2);
}
const out = path.join(CHANNEL_DIR, "style", "ending", world);
fs.mkdirSync(out, { recursive: true });
const here = path.dirname(fileURLToPath(import.meta.url));
const ASPECT = { desk: "16:9", cover: "4:3", inside: "4:3" };
const only = args.only ? new Set(String(args.only).split(",")) : null;
const jobs = ["desk", "cover", "inside"].filter((k) => (!only || only.has(k)) && (args.force || !fs.existsSync(path.join(out, `${k}.jpg`))));
let spent = 0;
await pool(jobs, 3, async (k) => {
  const prompt = `${STYLE}\n${kit[k]}`;
  const r = await generateImage({ prompt, refs: [], outPath: path.join(out, `${k}.jpg`), aspect: ASPECT[k], idemBase: `sbp-ending-${world}-${k}-${sha(prompt, 10)}${args.force ? "-f" + Date.now().toString(36) : ""}` });
  if (r.ok) {
    spent += r.cost_vnd;
    log(`✓ ending/${world}/${k}.jpg (${r.provider}, ${r.cost_vnd}đ)`);
  } else log(`✗ ${world}/${k}: ${r.reasons.join(" | ")}`);
});
// the cover is cut off its light background (it lies on the desk)
const cov = path.join(out, "cover.jpg");
if (fs.existsSync(cov) && (args.force || jobs.includes("cover") || !fs.existsSync(path.join(out, "cover.png")))) spawnSync("python", [path.join(here, "cutout_prep.py"), cov, path.join(out, "cover.png")]);
// the rubber stamp is drawn locally (exact lettering, worn ink) — never by the image model
const stamp = path.join(out, "stamp.png");
if (args.force || !fs.existsSync(stamp)) {
  const r = spawnSync("python", [path.join(here, "stamp_prep.py"), stamp, "--text", kit.stamp.text, "--seed", "11", "--rgb", kit.stamp.rgb.join(",")], { encoding: "utf8" });
  log(r.status === 0 ? `✓ ending/${world}/stamp.png` : `✗ stamp: ${r.stderr}`);
}
log(`ending kit ${world} done · spent ${spent}đ`);
