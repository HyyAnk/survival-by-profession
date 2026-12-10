// What a script asks the video system to build (docs/script-h3-bridge.md Đ6) — and what of it already exists.
//   node pipeline/script-needs.mjs <episode dir | id | script.md>
// Reads `needs:`, every `building_map` place written as `new: { type, city, near }` and every prop / loadout / fortify / layout item
// that is not in items.json (docs/script-agent-layout-continuity-prompt.md), then looks each one up:
//   place → an atlas building type? + the atlas-fit command that finds it a lot (W9 "Episode-driven")
//   item  → close matches in the City Kit catalog channel/atlas/kit/items.json
//   move  → close rows in channel/h3/moves-roadmap.md (have / planned)
// Run it right after a script is locked, so new places / items / moves are batched BEFORE the build (owner 2026-12-03 engine-gap rule).
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, ROOT } from "./lib/common.mjs";
import { parseScript } from "./lib/script.mjs";
import { checkPlaces, loadAtlas } from "./lib/atlas-sites.mjs";
import { checkLayout } from "./lib/layout.mjs";

const arg = process.argv[2];
if (!arg) { console.error("usage: node pipeline/script-needs.mjs <episode dir | id | script.md>"); process.exit(1); }
let front, lines;
if (/\.md$/i.test(arg) && fs.existsSync(arg)) ({ front, lines } = parseScript(fs.readFileSync(arg, "utf8")));
else {
  const ep = readJson(path.join(episodeDir(arg), "episode.json"));
  if (!ep) { console.error(`no episode.json for ${arg}`); process.exit(1); }
  ({ front, lines } = ep);
}
const res = checkPlaces(front, lines);
// props / loadout / fortify / layout items that are not in items.json (Đ4) are needs too
const lay = checkLayout(front, lines);
if (lay.used) { res.used = true; res.warnings.push(...lay.warnings); res.needs.push(...lay.needs); }
if (!res.used) { console.log("This script uses no site / new / needs keys (docs/script-agent-places-needs-prompt.md) — nothing to look up."); process.exit(0); }

const STOP = new Set(["the", "a", "an", "of", "with", "and", "on", "in", "to", "for", "two", "one", "his", "her", "their"]);
const words = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, "");
const score = (q, text) => { const t = new Set(words(text).map(stem)); return words(q).map(stem).filter((w) => t.has(w)).length; };

const items = (readJson(path.join(ROOT, "channel", "atlas", "kit", "items.json"), {}).models || []);
const roadmap = fs.existsSync(path.join(ROOT, "channel", "h3", "moves-roadmap.md"))
  ? fs.readFileSync(path.join(ROOT, "channel", "h3", "moves-roadmap.md"), "utf8").split("\n").filter((l) => /^\|\s*\d+\s*\|/.test(l)) : [];
const types = Object.keys(loadAtlas().types || {});

for (const w of res.warnings) console.log(`! ${w}`);
console.log(`\n${front.story_id || ""} · ${res.places.length} place(s) (${res.places.filter((p) => p.site).length} on the atlas) · ${res.needs.length} need(s)\n`);
for (const p of res.places.filter((x) => x.site)) console.log(`  on map  ${p.place}  →  ${p.site.id} (${p.site.kind}${p.site.name ? `, ${p.site.name}` : ""}, ${p.site.city})`);
let i = 0;
for (const n of res.needs) {
  i++;
  const head = `\n${i}. [${n.kind}] ${n.what}${n.day != null ? ` · Day ${n.day}` : ""}${n.place ? ` · building_map "${n.place}"` : ""}`;
  console.log(head);
  if (n.kind === "place") {
    const t = String(n.type || n.what).toLowerCase().replace(/\s+/g, "_");
    const known = types.includes(t);
    console.log(`   ${known ? `atlas type "${t}" exists` : `no atlas type "${t}" — a new building type (types in atlas.json; model per docs/world-atlas-models.md)`}`);
    console.log(`   find it a lot: node pipeline/atlas/atlas-fit.mjs ${known ? t : "<type>"}${n.city ? ` --city ${n.city}` : ""}${n.near ? ` --near ${n.near}` : ""}`);
  } else if (n.kind === "item") {
    const hits = items.map((m) => ({ m, s: score(n.what, [m.id, m.title, ...(m.h2 || []), ...Object.keys(m.variants || {})].join(" ")) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
    console.log(hits.length ? hits.map((h) => `   maybe already: ${h.m.id} — ${h.m.title}${h.m.variants ? ` (variants: ${Object.keys(h.m.variants).join(", ")})` : ""}`).join("\n") : "   not in items.json → a new item (pipeline/atlas/ITEM_BRIEF.md)");
  } else if (n.kind === "move") {
    const hits = roadmap.map((r) => ({ r, s: score(n.what, r) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
    console.log(hits.length ? hits.map((h) => { const c = h.r.split("|").map((x) => x.trim()); return `   close: row ${c[1]} — ${c[2].slice(0, 70)} · ${c[c.length - 2].replace(/\*/g, "").slice(0, 40)}`; }).join("\n") : "   no close row in channel/h3/moves-roadmap.md → a new move");
  } else console.log("   (look at it by hand)");
}
console.log("");
