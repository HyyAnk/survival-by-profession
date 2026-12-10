// Thumbnails — the channel formula: the protagonist in danger from the world's threat (big, scared face on
// the right), a red hook label top-left and a big white headline ("YOU'RE A DOCTOR!") on the left.
// Text comes from the script frontmatter `thumbnail: { hook, headline, scene | scenes }`; an episode without
// it can use episodes/<ep>/thumbnail.json with the same fields (written by Claude, approved by the owner).
// Lettering is set in code (pipeline/thumb_compose.py) — never drawn by the image model.
//
//   node pipeline/thumbnail.mjs <E###> [--only A,B] [--force] [--redetect]
// The lettering goes where it covers the least of the protagonist and the threat (keep-clear boxes, 2026-10-19);
// images/thumb_<X>_keepclear.jpg shows the boxes (red = protagonist, green = threat) and the text blocks (yellow).
// → episodes/<ep>/images/thumb_bg_<X>.jpg (art) · renders/thumbnails/<EP>_thumb_<X>.jpg (1280×720) · _preview.jpg
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, episodeDir, readJson, writeJson, parseArgs, pool, ensureDir, sha, log, sheetFile } from "./lib/common.mjs";
import { generateImage, useEpisodeBackend } from "./lib/imgstudio.mjs";
import { buildShotPrompt } from "./lib/prompt.mjs";
import { BIG, heroLight } from "./lib/thumb-rules.mjs";


const args = parseArgs();
const dir = episodeDir(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
useEpisodeBackend(ep);
const EP = ep.episode_id;
const F = ep.front;
const castMeta = readJson(path.join(dir, "cast.json"));
const local = path.join(dir, "thumbnail.json");
const T = { ...(F.thumbnail || {}), ...(fs.existsSync(local) ? readJson(local) : {}) };
if (!T.hook || !T.headline) {
  console.error(`STOP: no thumbnail text. Add to the script frontmatter (or ${path.relative(dir, local)}):\n  thumbnail: { hook: "Everyone wants you", headline: "You're a doctor!", scene: "..." }`);
  process.exit(2);
}
const scenes = (Array.isArray(T.scenes) ? T.scenes : [T.scene]).filter(Boolean);
// Writing Rules v6 A6 (2026-11-22; owner 2026-11-24 on H2-E018): 3–4 hooks (`hooks`), chosen from ≥ 6 brainstormed, spread over the
// variants — a scene without its own `hook` takes the next one in turn; each hook 2–4 words, ≤ 20 characters, capitals
const HOOKS = (Array.isArray(T.hooks) && T.hooks.length ? T.hooks : [T.hook]).filter(Boolean);
for (const h of HOOKS) { const w = String(h).trim().split(/\s+/).length; if (w < 2 || w > 4 || String(h).length > 20) log(`! thumbnail hook "${h}": Writing Rules v6 wants 2–4 words, ≤ 20 characters`); }
// channel rule (owner 2026-10-25, every episode H1 + H2): always SIX variants A–F, so the owner has more to choose from (and
// can A/B test three of them on YouTube); thumbnail.json → "variants" may ask for 3–20 (letters A–T)
const VARIANTS = Math.min(20, Math.max(3, Number(T.variants) || 6)); // 2026-11-14 (H2-E034): up to 12 when the owner asks for a second set beside the first
if (scenes.length < VARIANTS) {
  console.error(`STOP: ${scenes.length}/${VARIANTS} thumbnail scenes. Every episode gets ${VARIANTS} variants — write the missing ${VARIANTS - scenes.length} in ${path.relative(dir, local)} → "scenes" (each a different danger moment / angle: e.g. the threat swarming him · a close call at a door or window · a wide shot of the danger closing in).`);
  process.exit(2);
}
scenes.length = VARIANTS;

// Text layouts vary per variant and per episode (owner: one fixed arrangement bores the channel). Each layout has
// its own art composition, so the image leaves room exactly where thumb_compose.py puts the lettering.
const LAYOUTS = ["left", "right_under", "top", "left_under", "right", "bottom"];
const FACE = "round white head with wide terrified dot eyes and raised eyebrow lines, mouth open; the threat is right next to him and clearly visible";
const CALM = "a simpler, darker area of the same scene (wall, shadow, haze, sky) with no faces and no important detail — it will hold the title text";
const LAYOUT_ART = {
  left: `The protagonist is BIG in the RIGHT half of the frame, large, seen from the waist up, ${FACE}. The LEFT 40% of the frame is ${CALM}.`,
  left_under: `The protagonist is BIG in the RIGHT half of the frame, large, seen from the waist up, ${FACE}. The LEFT 45% of the frame is ${CALM}.`,
  right: `The protagonist is BIG in the LEFT half of the frame, large, seen from the waist up, ${FACE}. The RIGHT 40% of the frame is ${CALM}.`,
  right_under: `The protagonist is BIG in the LEFT half of the frame, large, seen from the waist up, ${FACE}. The RIGHT 45% of the frame is ${CALM}.`,
  top: `The protagonist is large in the LOWER part of the frame, slightly right of centre, his head no higher than the middle of the frame, ${FACE}. The TOP 40% of the frame is ${CALM}.`,
  bottom: `The protagonist, seen from the waist up, is large in the UPPER-RIGHT part of the frame, ${FACE}. The BOTTOM 35% of the frame is ${CALM}.`,
};
const job = String(F.profession?.name || F.job || "");
const HERO = T.hero_light || heroLight(job);
// a scene may change the hero's mood (`face`, e.g. fierce and confident mid-strike — owner 2026-11-04, H2-E023) and show his
// whole body for a kick or a punch (`full_body: true`) instead of the default terrified face seen from the waist up
const LAYOUT = (name, sc = {}) => {
  let art = LAYOUT_ART[name].replace(FACE, sc.face || T.hero_face || FACE);
  let big = sc.threat_action ? BIG.replace(/ACTION, never passive[\s\S]*?nobody in the threat just stands or waits\./, `ACTION: ${sc.threat_action}`) : BIG;
  if (sc.full_body) {
    art = art.replace("seen from the waist up", "his whole body in frame from head to feet");
    big = big.replace("seen from the waist up and fills about 40–50% of the frame height", "seen whole, head to feet, mid-strike, and fills about 70–85% of the frame height");
  }
  const hero = sc.hero_light || HERO;
  // owner 2026-11-24 (H2-E018): "a chemistry teacher" made the model add a stereotype old scientist in glasses and a white coat who
  // did the hero's action — the people in the picture are exactly the cast sheets given, stick figures, nobody else
  return `YouTube thumbnail composition: dramatic, high contrast, saturated, instantly readable at small size. ${art} ${big} ${hero} The living people are ONLY the ones named, drawn exactly like their reference sheets (simple stick figures with round white heads and dot eyes) — never an extra person, never a realistic person. No text, no letters, no logos, no posters or signs with writing in the image.`;
};
// three variants = three different text sides (of left/right/top/bottom), rotating with the episode number so
// neighbouring episodes differ too; left/right alternate between "label on top" and "sticker label under"
const epNum = Number(String(EP).replace(/\D/g, "")) || 0;
const SIDES = ["left", "right", "top", "bottom"];
const layoutFor = (i, sc) => {
  if (sc.layout && LAYOUTS.includes(sc.layout)) return sc.layout;
  const side = SIDES[(epNum + i) % SIDES.length];
  return (side === "left" || side === "right") && (epNum + i) % 3 === 1 ? `${side}_under` : side;
};
const thumbDir = ensureDir(path.join(dir, "renders", "thumbnails"));
const letters = "ABCDEFGHIJKLMNOPQRST";
const want = args.only ? new Set(String(args.only).split(",")) : null;
const jobs = scenes
  .map((sc, i) => {
    const scene = typeof sc === "string" ? { prompt: sc } : { ...sc, prompt: sc.prompt || sc.scene };
    if (!scene.hook && HOOKS.length) scene.hook = HOOKS[i % HOOKS.length];
    return { key: letters[i], scene, layout: layoutFor(i, scene) };
  })
  .filter((j) => !want || want.has(j.key));

const sheet = (id) => {
  const c = castMeta[id];
  return sheetFile(dir, id, c);
};
const manifestPath = path.join(dir, "images", "thumb_manifest.json");
const manifest = fs.existsSync(manifestPath) ? readJson(manifestPath) : {};
let spent = 0;
await pool(jobs, 3, async (j) => {
  const cast = j.scene.cast || ["you", ...(castMeta.zombies ? ["zombies"] : castMeta.machines ? ["machines"] : castMeta.aliens ? ["aliens"] : [])];
  const refs = cast.filter((c) => castMeta[c]).map((id) => ({ path: sheet(id), role: castMeta[id].role === "creature" ? "creature" : "character", name: castMeta[id].name }));
  // scene.base = an earlier art the owner liked (path from the episode folder): kept as THIS picture, changed only as the
  // scene says (owner 2026-10-24, H2-E010: "old v4 B, but with far more zombies")
  if (j.scene.base) refs.unshift({ path: path.join(dir, j.scene.base), role: "plate", name: "earlier version" });
  const shot = { id: `thumb_${j.key}`, segment: j.scene.segment || 2, scene: null, cast, shot_type: "close", prompt: `${j.scene.prompt} ${LAYOUT(j.layout, j.scene)}`, location: j.scene.location ?? "" };
  const prompt = (n) => {
    let p = buildShotPrompt(shot, { world: F.world?.id, castMeta, scenes: {}, refs: refs.slice(0, n) });
    if (j.scene.allow_wall_blood) p = p.replace(/\b[Nn]o blood,\s*/g, "");
    return p;
  };
  const out = path.join(dir, "images", `thumb_bg_${j.key}.jpg`);
  const hash = sha(prompt(refs.length) + refs.map((r) => r.path).join());
  if (!args.force && manifest[j.key] === hash && fs.existsSync(out)) return;
  // existing art is never redrawn silently (2026-10-19: a prompt-code change re-drew H1-E001-1's approved art during a
  // layout-only rerun); a changed prompt only redraws with --force
  if (!args.force && fs.existsSync(out)) return log(`= thumb art ${j.key}: kept (prompt changed since it was drawn — --only ${j.key} --force to redraw)`);
  // owner 2026-11-01: thumbnails are always drawn on imgstudio, never Muse (Muse refuses threat-in-action art, ~3 min per try)
  const r = await generateImage({ backend: "imgstudio", prompt, refs: refs.map((x) => x.path), outPath: out, aspect: "16:9", idemBase: `sbp-${EP}-thumb-${j.key}-${hash.slice(0, 10)}${args.force ? "-f" + Date.now().toString(36) : ""}` });
  if (!r.ok) return log(`✗ thumb ${j.key}: ${r.reasons.join(" | ")}`);
  spent += r.cost_vnd;
  manifest[j.key] = hash;
  log(`✓ thumb art ${j.key} (${r.provider}, ${r.cost_vnd}đ${r.key ? `, key #${r.key} balance ${r.balance_vnd}đ` : ""})`);
});
writeJson(manifestPath, manifest);

// keep-clear boxes (owner 2026-10-19: the lettering must not cover the protagonist or the threat). Owner 2026-10-25: CLAUDE
// marks them itself, no outside vision model — for every new art this writes images/thumb_bg_<X>_grid.jpg (the art with a
// 0–1000 grid) and STOPs (exit 5) before lettering it. Claude looks at each grid and writes images/thumb_bg_<X>.protect.json =
// { "art": "<hash printed here>", "items": [{ "label", "box_2d": [ymin, xmin, ymax, xmax] }] } (0–1000) with labels
// protagonist_face / protagonist_body / character_face / character_body / threat_face (one per visible head) / threat_hands /
// threat_body / threat_crowd / key_object, then re-runs this command (no --force) to letter it. `--local` = use
// thumb_compose.py's weak local detector instead (only when the owner says so).
const here = path.dirname(fileURLToPath(import.meta.url));
const made = [], toMark = [];
for (const j of jobs) {
  const bg = path.join(dir, "images", `thumb_bg_${j.key}.jpg`);
  if (!fs.existsSync(bg)) continue;
  const prot = bg.replace(/\.jpg$/, ".protect.json");
  const artHash = sha(fs.readFileSync(bg));
  const protOk = fs.existsSync(prot) && readJson(prot).art === artHash && !args.redetect;
  if (!protOk && !args.local) {
    const g = bg.replace(/\.jpg$/, "_grid.jpg");
    spawnSync("python", [path.join(here, "thumb_compose.py"), "--grid", bg, g], { encoding: "utf8" });
    toMark.push(`${j.key}: ${path.relative(dir, g)} → ${path.relative(dir, prot)} (art "${artHash}")`);
    continue;
  }
  const out = path.join(thumbDir, `${EP}_thumb_${j.key}.jpg`);
  const dbg = path.join(dir, "images", `thumb_${j.key}_keepclear.jpg`);
  const r = spawnSync("python", [path.join(here, "thumb_compose.py"), bg, out, "--hook", j.scene.hook || T.hook, "--headline", j.scene.headline || T.headline, "--layout", j.layout, "--seed", String(epNum * 31 + j.key.charCodeAt(0)), ...(protOk ? ["--protect", prot] : []), "--debug", dbg], { encoding: "utf8" });
  if (r.status !== 0) {
    log(`✗ compose ${j.key}: ${r.stderr.trim().split("\n").pop()}`);
    continue;
  }
  made.push(out);
  let rep = {};
  try { rep = JSON.parse(r.stdout.trim().split("\n").pop()); } catch {}
  const pct = (v) => `${Math.round((v || 0) * 100)}%`;
  const warn = rep.protagonist_face > 0.02 || rep.threat > 0.12;
  log(`${warn ? "!" : "✓"} ${path.relative(dir, out)} · prefers ${j.layout} · covers face ${pct(rep.protagonist_face)}, protagonist ${pct(rep.protagonist)}, threat ${pct(rep.threat)} · headline ${rep.headline_px}px/${rep.lines} line(s) · label ${rep.hook_px}px/${rep.hook_lines} line(s) · ${rep.detector}${warn ? ` → redraw this art (--only ${j.key} --force)` : ""}`);
}
// preview sheet: every variant at full size and at phone-feed size (how most viewers first see it)
if (made.length) {
  const prev = path.join(thumbDir, `${EP}_thumb_preview.jpg`);
  spawnSync("python", [path.join(here, "thumb_compose.py"), "--preview", prev, ...made], { encoding: "utf8" });
  log(`preview → ${path.relative(dir, prev)}`);
}
log(`thumbnails ${EP}: ${made.length} · spent ${spent}đ`);
if (toMark.length) {
  console.error(`STOP: ${toMark.length} new thumbnail art(s) need keep-clear boxes. Claude: look at each grid, write the protect.json (format in thumbnail.mjs, coordinates 0–1000 as on the grid), then run this command again without --force:\n  ${toMark.join("\n  ")}`);
  process.exit(5);
}
