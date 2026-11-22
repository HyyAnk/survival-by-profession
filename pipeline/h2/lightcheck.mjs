// H2 — does each plate's light match the time of its scene? (engine pass 2026-10-21, after H2-E005 played Day 1 08:00 on a
// sunset plate). Two uses:
//   node pipeline/h2/lightcheck.mjs <ep dir | ID> --scenes   → before writing plates.json: every place's times of day, so each
//                                                              location gets the light variants (base + `base` plates) it needs
//   node pipeline/h2/lightcheck.mjs <ep dir | ID>            → after planning / h2-merge: shot by shot, plate light vs scene time
// A plate's light comes from plates.json `light` ("day"|"dawn"|"dusk"|"night") or is read from its prompt (a variant's own
// prompt first; negated cues like "no sunset" are ignored). Shots with `look: "memory"` are skipped; a night `tint` ≥ 0.3 on
// a day plate counts as compensated. A shot whose line moves the time ("At dusk, a dead man wanders in", "Last night, the
// motorway was black") declares it with `stage.light: "dusk"|"night"|…` and is checked against that.
// Exit 0 always (a report): MISMATCH = clearly wrong (daylight at night, night at midday, a sunset plate before 15:00).
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, parseArgs } from "../lib/common.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const plan = readJson(path.join(dir, "shots.json"));
const plates = readJson(path.join(dir, "h2", "plates.json"), { plates: {} }).plates || {};
const scenes = plan.scenes || {};

const hourOf = (bar) => { const m = /(\d{1,2}):(\d{2})/.exec(bar || ""); return m ? +m[1] + +m[2] / 60 : null; };
function timeLight(bar) {
  const h = hourOf(bar);
  if (h == null) return null;
  return h >= 5 && h < 7.25 ? "dawn" : h >= 7.25 && h < 17.25 ? "day" : h >= 17.25 && h < 20.75 ? "dusk" : "night";
}
const CUES = {
  night: /\bnight\b|moonlight|starlight|in the dark\b|deep blue darkness|starry/g,
  dawn: /\bdawn\b|first light|sunrise|early morning|grey early|first grey/g,
  dusk: /\bdusk\b|sunset|\bevening\b|orange-purple|golden hour|lamps lit/g,
  day: /\bmorning\b|midday|\bnoon\b|daylight|by day|\bday\b|afternoon|bright|overcast|clear blue|blue sky/g,
};
function promptLight(text) {
  // drop negated cues first ("no sunset, no orange", "with no power", "not night")
  const t = String(text || "").toLowerCase().replace(/\b(no|not|without|never)\s+[a-z-]+(\s+[a-z-]+)?/g, " ");
  let best = null, n = 0;
  for (const [k, re] of Object.entries(CUES)) { const c = (t.match(re) || []).length; if (c > n) { best = k; n = c; } }
  return best;
}
function plateLight(id) {
  const p = plates[id];
  if (!p) return null;
  if (p.light) return p.light;
  return promptLight(p.prompt) || (p.base ? plateLight(p.base) : null);
}
// 0 fine, 1 soft note, 2 mismatch
function clash(want, have, h) {
  // light "interior" = a windowless room lit by its own lamps / candles (H2-E016 council chamber): any clock time fits
  if (!want || !have || want === have || have === "interior") return 0;
  if ((want === "day" && have === "night") || (want === "night" && have === "day")) return 2;
  if (have === "dusk" && h != null && h >= 5 && h < 15) return 2;
  return 1;
}

if (args.scenes) {
  const byPlace = {};
  for (const sc of Object.values(scenes)) { const place = String(sc.bar || "").split("·").pop().trim(); (byPlace[place] ||= new Set()).add(timeLight(sc.bar)); }
  console.log("scene lights (write a plate — or a `base` variant — for every light a place needs):");
  for (const [place, ls] of Object.entries(byPlace)) console.log(`  ${place.padEnd(28)} ${[...ls].filter(Boolean).join(", ")}`);
  process.exit(0);
}

const pdir = path.join(dir, "h2", "parts");
const files = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f)) : [];
const stages = [];
for (const f of files) for (const sh of readJson(path.join(pdir, f)).shots || []) if (sh.stage) stages.push(sh);
if (!stages.length) for (const sh of plan.shots) if (sh.stage) stages.push(sh);
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const groups = new Map();
for (const sh of stages) {
  const st = sh.stage, base = byId[sh.id];
  if (!base || st.look === "memory" || st.look === "recap" || st.look === "memory_glitch" || st.look === "glitch") continue; // H2-E033 R: a recap shot keeps the previous episode's light; H2-SP01 pass D: the machine's memories (glitch looks) too
  const bar = scenes[base.scene]?.bar, want = st.light || timeLight(bar), have = plateLight(st.plate);
  let c = clash(want, have, st.light ? null : hourOf(bar));
  if (c === 2 && want === "night" && (st.tint?.alpha ?? 0) >= 0.3) c = 1;
  if (!c) continue;
  const key = `${c}|${bar}|${st.plate}`;
  const g = groups.get(key) || { c, bar, plate: st.plate, have, want, ids: [] };
  g.ids.push(sh.id);
  groups.set(key, g);
}
let hard = 0, soft = 0;
for (const g of [...groups.values()].sort((a, b) => b.c - a.c)) {
  if (g.c === 2) hard++; else soft++;
  if (g.c === 2 || args.all) console.log(`${g.c === 2 ? "MISMATCH" : "soft    "} ${g.bar} (${g.want}) → plate ${g.plate} (${g.have}) · ${g.ids.length} shot(s): ${g.ids.slice(0, 4).join(", ")}${g.ids.length > 4 ? " …" : ""}`);
}
console.log(`light check: ${hard} mismatch(es), ${soft} soft note(s)${args.all ? "" : " (--all lists them)"} over ${stages.length} stage shots${hard ? " — add a light variant (`base` plate), a tint, or `stage.light` where the line moves the time" : ""}`);
