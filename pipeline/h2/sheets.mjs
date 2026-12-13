// H2 — render the cast book (character sheets) for an episode.
//   node pipeline/h2/sheets.mjs <episode dir or E###>  →  <ep>/h2/sheets/png/NN_<page>.png
// Reads <ep>/h2/cast.json + channel/h2/worlds/<W##>.json, builds a small HyperFrames project
// (one 1 s clip per page) and snapshots every page.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { CHANNEL_DIR, ROOT, episodeDir, readJson, writeJson, ensureDir, log, HF_SNAP } from "../lib/common.mjs";

const arg = process.argv[2];
const dir = episodeDir(arg);
const ep = readJson(path.join(dir, "episode.json"));
const cast = readJson(path.join(dir, "h2", "cast.json"));
const world = readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`));
cast.episode_label = `${ep.front.profession.name} · ${ep.front.world.name}`.toUpperCase();
const P = ensureDir(path.join(dir, "h2", "sheets"));
ensureDir(path.join(P, "assets"));
fs.copyFileSync(path.join(CHANNEL_DIR, "h2", "rig.js"), path.join(P, "assets", "rig.js"));
const gsapLocal = path.join(CHANNEL_DIR, "vendor", "gsap.min.js");
const GSAP_SRC = fs.existsSync(gsapLocal) ? (fs.copyFileSync(gsapLocal, path.join(P, "assets", "gsap.min.js")), "assets/gsap.min.js") : "https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js";
fs.copyFileSync(path.join(ROOT, "pipeline", "h2", "sheet-pages.js"), path.join(P, "assets", "sheet-pages.js"));
// page list mirrors sheet-pages.js: mains, extras (12 per page), threats, crowd, poses, expressions
const ROLES = ["protagonist", "loved_one", "supporting"];
const mains = Object.keys(cast.characters).filter((k) => ROLES.includes(cast.characters[k].role)).sort((a, b) => ROLES.indexOf(cast.characters[a].role) - ROLES.indexOf(cast.characters[b].role));
const isAnimal = (c) => c.kind === "animal";
const nExtras = Object.entries(cast.characters).filter(([k, c]) => !ROLES.includes(c.role) && !isAnimal(c)).length + Object.values(cast.characters).filter((c) => !isAnimal(c)).reduce((a, c) => a + Object.keys(c.variants || {}).length, 0);
const hasAnimals = Object.values(cast.characters).some(isAnimal);
const names = [...mains, ...Array.from({ length: Math.ceil(nExtras / 12) }, (_, i) => "extras" + (i ? i + 1 : "")), ...Array.from({ length: Math.ceil(Object.values(cast.characters).filter(isAnimal).length / 4) }, (_, i) => "animals" + (i ? i + 1 : "")), "threats", "crowd", "poses", "expressions"];
const NPAGES = names.length;
fs.writeFileSync(path.join(P, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" } }, null, 2));
fs.writeFileSync(path.join(P, "package.json"), JSON.stringify({ name: "h2-sheets", private: true, type: "module" }, null, 2));
fs.writeFileSync(path.join(P, "index.html"), `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>H2 Cast Book</title>
    <script src="${GSAP_SRC}"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #ecebe6; }
      #main { position: relative; width: 100%; height: 100%; overflow: hidden; }
      .page { position: absolute; inset: 0; }
      .page svg { display: block; }
      text { font-family: "IBM Plex Mono", monospace; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${NPAGES}" data-width="1920" data-height="1080">
      <div id="pages"></div>
    </div>
    <script>window.H2_DATA = ${JSON.stringify({ cast, world })};</script>
    <script src="assets/rig.js"></script>
    <script src="assets/sheet-pages.js"></script>
    <script>
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
log(`cast book project → ${path.relative(ROOT, P)}`);
if (process.argv.includes("--no-snap")) process.exit(0);
const out = ensureDir(path.join(P, "png"));
const at = names.map((_, i) => (i + 0.5).toFixed(1)).join(",");
const res = execFileSync("npx", ["--yes", HF_SNAP, "snapshot", "--at", at, "--no-end", "-o", "png"], { cwd: P, encoding: "utf8", shell: true });
const pngs = fs.readdirSync(out).filter((f) => /^frame-\d+/.test(f)).sort();
pngs.forEach((f, i) => fs.renameSync(path.join(out, f), path.join(out, `${String(i + 1).padStart(2, "0")}_${names[i]}.png`)));
log(`${pngs.length} pages → ${path.relative(ROOT, out)}`);

// ---------- references for the image API (thumbnails): the approved puppets become thumbnail references ----------
// cast/<id>.jpg = the turnaround strip of each main page; cast.json gets name/role/look text (+ the world threat sheet)
const HEX = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return ""; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, sat = mx - mn;
  if (sat < 14) return l > 0.8 ? "white" : l > 0.55 ? "light grey" : l > 0.3 ? "grey" : "black";
  const hue = (mx === r ? ((g - b) / sat) % 6 : mx === g ? (b - r) / sat + 2 : (r - g) / sat + 4) * 60, H = (hue + 360) % 360;
  const name = H < 15 || H >= 345 ? "red" : H < 40 ? (l < 0.45 ? "brown" : "orange") : H < 65 ? "yellow" : H < 160 ? "green" : H < 200 ? "teal" : H < 255 ? "blue" : H < 290 ? "purple" : "pink";
  return (l < 0.3 ? "dark " : l > 0.7 ? "light " : "") + name; };
const describe = (c) => {
  const bits = [c.kind === "zombie" ? "an infected stick figure with a pale grey-green round head and blank white eyes" : (c.body || []).some((w) => w.type === "jacket") ? "a stick figure with a round white head and dot eyes, stick legs, wearing one plain solid-colour garment (no text, no stripes)" : "a bare stick figure with a round white head and dot eyes, one-line body, no clothes"];
  if (c.hair?.style && c.hair.style !== "bald" && c.hair.style !== "?") bits.push(`${HEX(c.hair.color)} ${c.hair.style.replace(/_/g, " ")} hair`);
  for (const w of c.headwear || []) bits.push(`a ${HEX(w.color)} ${w.type.replace(/_/g, " ")}`.replace(/ +/g, " "));
  for (const w of c.face || []) bits.push(w.type === "mask" ? "a surgical face mask" : w.type);
  for (const w of c.body || []) bits.push(`${w.color ? HEX(w.color) + " " : ""}${w.type === "jacket" ? w.length || "jacket" : w.type === "hand_can" ? "fuel can in hand" : w.type.replace(/_/g, " ")}`);
  return bits.join(", ") + ". Draw exactly this stick-figure design (see the reference sheet).";
};
if (pngs.length) {
  const castDir = ensureDir(path.join(dir, "cast"));
  const refsPath = path.join(dir, "cast.json");
  const castRefs = fs.existsSync(refsPath) ? readJson(refsPath) : {};
  for (const id of mains) {
    const src = path.join(out, `${String(names.indexOf(id) + 1).padStart(2, "0")}_${id}.png`);
    const r = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-vf", "crop=980:520:20:190", "-q:v", "3", path.join(castDir, `${id}.jpg`)]);
    const c = cast.characters[id];
    castRefs[id] = { ...(castRefs[id] || {}), name: c.name, role: c.role, look: describe(c), h2: true };
  }
  const threat = world.thumbnail_ref || `${world.world}_creature`;
  const tkey = { W01: "zombies" }[world.world] || "threat";
  castRefs[tkey] = { name: world.threat_name || "the zombies", role: "creature", sheet: `channel:${threat}`, look: "exactly as in the world design sheet" };
  writeJson(refsPath, castRefs);
  log(`cast refs → cast/{${mains.join(",")}}.jpg + cast.json (${Object.keys(castRefs).length} entries) for thumbnails`);
}

// ---------- women's hair registry (channel/h2/hair_registry.json) ----------
// One hair style per woman per STORY (both videos, every part); different stories should use different styles. The
// cast book records what this story uses and STOPs on a clash with what the story already registered (Ep. 1 ↔ Ep. 2).
{
  const WOMEN = ["pixie", "sleek_bob", "high_ponytail", "top_bun", "long_wavy", "curly_cloud", "twin_braids", "side_plait", "short_curls", "long_straight", "twin_buns", "crop", "long_braid", "swept_crop", "curly_puff", "curly_bun", "soft_crop", "blunt_bob", "tight_curls", "side_shave", "dutch_plait", "fringe_pixie", "fringe_bob", "low_bun", "curly_topknot", "tousled_pixie", "stick_bun"]; // H2-E023: curly_bun, soft_crop
  // a sequel (frontmatter series.prev, 2026-11-11) continues its first episode's story: same women, same hair → same registry entry
  let story = ep.story?.story_id || ep.front.story_id || ep.episode_id;
  for (let f = ep.front, n = 0; f?.series?.prev && n < 20; n++) {
    story = f.series.prev;
    try { f = readJson(path.join(episodeDir(f.series.prev), "episode.json"), null)?.front; } catch { f = null; }
  }
  const regP = path.join(CHANNEL_DIR, "h2", "hair_registry.json");
  const reg = readJson(regP, { note: "", stories: {} });
  reg.note = "women's hair per story (H2): one style per woman for both videos and every part; pick a style other stories have not used (node pipeline/h2/hair-catalog.mjs)";
  const mine = (reg.stories[story] ||= {});
  const clash = [];
  for (const [k, c] of Object.entries(cast.characters)) {
    if (!WOMEN.includes(c.hair?.style)) continue;
    const rec = { name: c.name, style: c.hair.style, color: c.hair.color, episode: ep.episode_id };
    // H2-E036 A: a story beat that changes a woman's hair (Rhea's braid cut off on Day 43) is declared on the character as
    // `hair_change: { variant, style, color, day, why }` and recorded with her entry; any OTHER variant hair on a named woman only warns (not an extra group: its variants are other people)
    const hc = c.hair_change && c.hair_change.style ? { variant: c.hair_change.variant, style: c.hair_change.style, color: c.hair_change.color ?? rec.color, day: c.hair_change.day } : null;
    if (hc) rec.change = hc;
    if (c.role && c.role !== "extra") for (const [vn, v] of Object.entries(c.variants || {})) if (v.hair && v.hair.style && v.hair.style !== rec.style && !(hc && v.hair.style === hc.style)) log(`! ${c.name}@${vn}: hair ${v.hair.style} ≠ her story hair ${rec.style} (declare a story hair change with hair_change)`);
    if (mine[k] && (mine[k].style !== rec.style || mine[k].color !== rec.color) && mine[k].episode !== ep.episode_id) clash.push(`${c.name}: ${rec.style} ${rec.color} here, ${mine[k].style} ${mine[k].color} in ${mine[k].episode}`);
    else mine[k] = rec;
  }
  writeJson(regP, reg);
  const others = Object.entries(reg.stories).filter(([sid]) => sid !== story).flatMap(([sid, cs]) => Object.values(cs).filter((c) => Object.values(mine).some((m) => m.style === c.style || (m.change && m.change.style === c.style))).map((c) => `${c.style} (${sid} ${c.name})`));
  if (others.length) log(`! hair also used by other stories: ${others.join(", ")} — prefer an unused style for variety`);
  if (clash.length) {
    console.error(`STOP: hair must be identical across the story's videos: ${clash.join("; ")}`);
    process.exit(2);
  }
  log(`hair registry: ${story} → ${Object.values(mine).map((m) => `${m.name} ${m.style}${m.change ? ` → ${m.change.style} (Day ${m.change.day ?? "?"}, @${m.change.variant})` : ""}`).join(", ") || "no women's styles"}`);
}
