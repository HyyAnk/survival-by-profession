// H2 — everything one planner needs about its part, compact, in one call (instead of dumping shots.json, plates.json,
// plates_meta.json, cast.json and timeline.json with node -e / sed: those dumps were ~10 % of all planning tokens).
//   node pipeline/h2/part-pack.mjs <episode dir> --part 5 [--shots sh_a,sh_b | --from sh_a --to sh_b]
//   node pipeline/h2/part-pack.mjs <episode dir> --plate id[,id] [--raw]
// The part view lists each plate in a few lines (names, no coordinates); --plate gives the staging view of the plates you
// actually stage on: spots, grounds, crowd areas, walk with coordinates and the full `measured` note, polygons shortened
// to their point count (--raw = the untouched plates_meta entry).
// Sections: scenes (bar, % CAST, location) · shots (id, dur, layout, tags, day card, the clause to draw) · plates meant for the
// part (light, base twin, painter's subject, ground/walk/spots/grounds/doors/screens/occluders + the `measured` note) · cast and
// variants valid in the part · crowd mixes. Read-only.
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, readJson, parseArgs } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { requireVoice } from "./voice-first.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || "");
if (!fs.existsSync(path.join(dir, "shots.json"))) { console.error("usage: node pipeline/h2/part-pack.mjs <episode dir> --part N"); process.exit(2); }
const meta = loadPlatesMeta(dir);

if (args.plate) {
  const short = (k, v) => (Array.isArray(v) && v.length > 4 && v.every((p) => Array.isArray(p) && p.length === 2) ? `[poly ${v.length} pts]` : v);
  for (const id of String(args.plate).split(",")) console.log(`## ${id}\n${JSON.stringify(meta[id] ?? null, args.raw ? undefined : short)}\n`);
  process.exit(0);
}
const part = Number(args.part);
if (!part) { console.error("--part N is required (or --plate id)"); process.exit(2); }
requireVoice(dir, "part-pack"); // voice first (owner 2026-12-03): no part is planned on the estimated timeline

const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
const platesFile = path.join(dir, "h2", "plates.json");
const plates = fs.existsSync(platesFile) ? readJson(platesFile).plates || {} : {};
const cast = readJson(path.join(dir, "h2", "cast.json"));
const cut = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

let shots = plan.shots.filter((s) => s.story_part === part);
if (args.shots) { const want = new Set(String(args.shots).split(",")); shots = shots.filter((s) => want.has(s.id)); }
if (args.from || args.to) {
  // ids compare in natural order, so a range from the brief still works when that exact id was split (_1/_2) or cut
  const cmp = (x, y) => x.localeCompare(y, "en", { numeric: true });
  shots = shots.filter((s) => (!args.from || cmp(s.id, String(args.from)) >= 0) && (!args.to || cmp(s.id, String(args.to)) <= 0 || s.id.startsWith(`${args.to}_`)));
  if (!shots.length) { console.error("--from/--to: no shot of this part in that range"); process.exit(2); }
}
// token pass 3 (2026-12-01): a narrowed view (--shots / --from / --to, fight + review agents) lists in full only the plates and cast
// those shots use (staged plates from the part file, names in the scenes' % CAST / STAGE lines); the rest of the part by name only
const narrow = !!(args.shots || args.from || args.to);
const info = (ep.front?.parts || []).find((p) => p.n === part) || {};
const full = shots.filter((s) => s.layout === "full").length;
console.log(`# Part ${part} · ${info.title || ""} — ${path.basename(dir)} (H2) · days ${info.days || "?"} · ${shots.length} shots (${full} full = staged by you; the rest are builder cards)`);
const partFile = path.join(dir, "h2", "parts", `p${String(part).padStart(2, "0")}.json`);
const usedPlates = new Set(), usedWho = new Set();
if (fs.existsSync(partFile)) {
  const staged = (readJson(partFile).shots || []).filter((s) => s.stage);
  const want = new Set(shots.map((s) => s.id));
  for (const s of staged) if (want.has(s.id)) {
    if (s.stage.plate) usedPlates.add(s.stage.plate);
    for (const a of s.stage.actors || []) if (a && a.who) usedWho.add(String(a.who).split("@")[0]);
  }
  const done = new Set(staged.map((s) => s.id));
  console.log(`existing ${path.relative(dir, partFile)}: ${done.size} shots staged${shots.some((s) => s.layout === "full" && !done.has(s.id)) ? `, missing: ${shots.filter((s) => s.layout === "full" && !done.has(s.id)).map((s) => s.id).join(", ")}` : ""}`);
}

// scenes
// combat levels (motion 10, guide/fight-levels.md): how the fighters of this part fight
if ((cast.motion || 1) >= 10) { const fl = Object.entries(cast.characters || {}).filter(([, c]) => c.combat && c.combat.level);
  if (fl.length) console.log(`combat levels (guide/fight-levels.md; fight-gen + fight-level.mjs use them): ${fl.map(([id, c]) => `${id} ${c.combat.level}${c.combat.gun ? ` (guns ${c.combat.gun})` : ""}${c.combat.arc ? ` [arc ${c.combat.arc.map((a) => `Day ${a.day}→${a.level}`).join(", ")}]` : ""}${c.combat.edge ? ` — edge: ${cut(c.combat.edge, 140)}` : ""}`).join(" · ")}`);
  else console.log("combat levels: none in cast.json (motion 10 needs characters.you.combat — guide/fight-levels.md)"); }
// cold open (owner 2026-11-18, guide/set-pieces.md "Cold open"): Part 1's first scene borrows a later day's moment
{
  const coldK = Object.keys(plan.scenes || {}).find((k) => /^\s*cold\s+open\b/i.test(String(plan.scenes[k].bar || "")));
  if (coldK) {
    const cd = Number((/\bDAY\s+(\d+)/i.exec(plan.scenes[coldK].bar) || [])[1]);
    const co = ep.story?.cold_open || ep.front?.cold_open || {};
    const coldShots = plan.shots.filter((s) => String(s.scene) === String(coldK));
    const srcScenes = Object.keys(plan.scenes).filter((k) => k !== coldK && new RegExp(`^DAY\\s+${cd}\\b`, "i").test(String(plan.scenes[k].bar || "")));
    const srcShots = plan.shots.filter((s) => srcScenes.includes(String(s.scene)));
    const mine = shots.some((s) => String(s.scene) === String(coldK)), theirs = shots.some((s) => srcScenes.includes(String(s.scene)));
    const norm = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
    const payoff = srcShots.filter((s) => coldShots.some((c) => norm(c.narration) && norm(c.narration) === norm(s.narration)));
    if (mine) console.log(`\nCOLD OPEN (scene ${coldK}): Day ${cd} told first — ${cut(co.from, 160)}; cut: ${cut(co.cut, 160)}. Its shots RE-STAGE shots of the Day ${cd} scene(s) ${srcScenes.join(", ")} (part ${[...new Set(srcShots.map((s) => s.story_part))].join(", ")}): give each cold shot \`src: "<shot id>"\` (+ window/speed/override) and run node pipeline/h2/cold-open.mjs <ep> after that part is planned and merged. Stop BEFORE the outcome (\`cut\`). The first Day-0 shot opens on the "${cd} DAYS EARLIER / DAY 0" day card.`);
    if (theirs) console.log(`\nCOLD OPEN SOURCE: Part 1's cold open (scene ${coldK}, ${coldShots.map((s) => s.id).join(", ")}) re-stages this part's Day ${cd} moment — stage it in full here (Part 1 copies your shots with cold-open.mjs).${payoff.length ? ` Payoff line(s) repeated from the cold open: ${payoff.map((s) => s.id).join(", ")} — stage them so they read as the same picture.` : ""}`);
  }
}
// opening frame F4 (README 2026-11-19, H2-E030 v06 2026-11-20): Part 1 opens on an exhibit — the insert named in exhibit.insert, full
// frame, with an "EXHIBIT 1" stamp (build.mjs adds the stamp; no Situation Bar, no day card); the SAME insert returns on exhibit.day
{
  const exK = Object.keys(plan.scenes || {}).find((k) => /^\s*exhibit\b/i.test(String(plan.scenes[k].bar || "")));
  if (exK) {
    const ex = ep.story?.exhibit || ep.front?.exhibit || {};
    const xd = Number(ex.day ?? (/\bDAY\s+(\d+)/i.exec(plan.scenes[exK].bar) || [])[1]);
    const exShots = plan.shots.filter((s) => String(s.scene) === String(exK));
    const dayScenes = Object.keys(plan.scenes).filter((k) => k !== exK && new RegExp(`^DAY\\s+${xd}\\b`, "i").test(String(plan.scenes[k].bar || "")));
    const norm = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
    const payoff = plan.shots.filter((s) => dayScenes.includes(String(s.scene)) && exShots.some((c) => norm(c.narration) && norm(c.narration) === norm(s.narration)));
    const mine = shots.some((s) => String(s.scene) === String(exK)), theirs = shots.some((s) => payoff.includes(s));
    if (mine) console.log(`\nEXHIBIT (scene ${exK}, F4): ${cut(ex.item, 160)} — insert ${ex.insert || "?"}. Its shots (${exShots.map((s) => s.id).join(", ")}) show ONLY the exhibit: the ${ex.insert || "insert"} big in frame (a close shot on a dark, plain plate, the screen/paper legible, a slow push-in, nobody acting). No Situation Bar (the "EXHIBIT 1" stamp replaces it). Payoff shot(s) on Day ${xd}: ${payoff.map((s) => s.id).join(", ") || "none found"} — re-use the SAME insert data there.`);
    if (theirs) console.log(`\nEXHIBIT PAYOFF: ${payoff.filter((s) => shots.includes(s)).map((s) => s.id).join(", ")} repeat(s) Part 1's exhibit line — show the SAME ${ex.insert || "insert"} (same data: ${cut(ex.item, 120)}) as the exhibit shots ${exShots.map((s) => s.id).join(", ")}.`);
  }
}
console.log("\n## Scenes (the % CAST line = who is there, how many, their state — the source of truth)");
for (const k of [...new Set(shots.map((s) => s.scene))]) {
  const sc = plan.scenes?.[k] || {};
  console.log(`- scene ${k} · ${sc.bar || ""}\n  ${cut(sc.cast, 600)}${sc.stage ? `\n  STAGE (fight blocking from the script): ${cut(sc.stage, 600)}` : ""}${sc.location ? `\n  location: ${cut(sc.location, 500)}` : ""}${sc.ambience ? `\n  ambience: ${sc.ambience}` : ""}`);
}

// shots
console.log("\n## Shots (id · video time · dur · layout · scene · tags · day card · what to draw)");
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
for (const s of shots) {
  const bits = [s.id, s.start != null ? mmss(s.start) : "?", `${(s.dur ?? s.end - s.start).toFixed(1)} s`, s.layout];
  bits.push(`sc${s.scene}`);
  if (s.tags?.length) bits.push(s.tags.join(","));
  if (s.day_card) bits.push(`DAY CARD ${s.day_card.earlier ? `${s.day_card.earlier} DAYS EARLIER / ` : ""}${s.day_card.day}`);
  if (s.card) bits.push(`card: ${cut(typeof s.card === "string" ? s.card : JSON.stringify(s.card), 80)}`);
  const words = s.clause || s.narration || "";
  console.log(`${bits.join(" · ")} — ${cut(words, 240)}${s.clause && s.narration && s.clause !== s.narration ? `  [line: ${cut(s.narration, 160)}]` : ""}`);
}
const rules = shots.filter((s) => s.layout === "rule");
if (rules.length) console.log(`rule cards (give each \`diagram_art.rule_<id>\` in the part file): ${rules.map((s) => s.id).join(", ")}`);

// plates meant for this part (plates.json `parts`) + their twins
const partPlates = Object.entries(plates).filter(([, p]) => (p.parts || []).includes(part)).map(([id]) => id);
const mine = narrow && usedPlates.size ? [...usedPlates] : partPlates.slice();
for (const id of [...mine]) { const b = plates[id]?.base; if (b && !mine.includes(b)) mine.push(b); }
console.log(`\n## Plates ${narrow && usedPlates.size ? "these shots stage on" : `meant for part ${part}`} (${mine.length}) — stage px are 1920×1080`);
const names = (o) => (o ? (Array.isArray(o) ? o.map((x, i) => x?.id || x?.name || i) : Object.keys(o)) : []);
const seen = {};
const twin = (id) => (plates[id]?.base && mine.includes(plates[id].base) ? 1 : 0);
mine.sort((a, b) => twin(a) - twin(b)); // bases first, so a twin can point at its base
for (const id of mine) {
  const p = plates[id] || {}, m = meta[id];
  console.log(`- **${id}**${p.light ? ` · ${p.light}` : ""}${p.base ? ` · twin of ${p.base}` : ""}${p.reuse ? ` · reuse ${p.reuse}` : ""} — ${cut(p.prompt, 120)}`);
  if (!m) { console.log("  (no plates_meta entry yet)"); continue; }
  const line = [];
  if (m.ground) line.push(`ground ${JSON.stringify(m.ground)}`);
  if (m.ext) line.push("extended");
  for (const k of ["spots", "grounds", "crowd_areas", "doors", "screens", "paths", "climb", "quads", "murals"]) if (m[k]) line.push(`${k}: ${names(m[k]).join(", ")}`);
  if (m.fg) line.push(`occluders: ${names(m.fg).join(", ")}`);
  // a twin painted on the same camera repeats its base's layout: say so instead of printing it again
  const txt = line.join(" · ");
  seen[id] = txt;
  if (p.base && seen[p.base] === txt) console.log(`  layout as ${p.base}`);
  else if (line.length) console.log(`  ${txt}`);
  if (m.measured) console.log(`  measured: ${cut(m.measured, 200)}`);
}
console.log(`coordinates + the full measured note of the plates you stage on: node pipeline/h2/part-pack.mjs <ep dir> --plate ${mine.slice(0, 3).join(",") || "<id>"}`);
const restPart = partPlates.filter((id) => !mine.includes(id));
if (restPart.length) console.log(`other plates of part ${part}: ${restPart.join(", ")}`);
const other = Object.keys(meta).filter((id) => !mine.includes(id) && !restPart.includes(id));
if (other.length && !narrow) console.log(`other plates in the episode (not meant for this part): ${other.join(", ")}`);

// cast valid in this part
console.log(`\n## Cast in part ${part} (use only these ids; variant = id@variant; two at once = id@a+b, later wins per item slot)`);
const castText = [...new Set(shots.map((s) => s.scene))].map((k) => `${plan.scenes?.[k]?.cast || ""} ${plan.scenes?.[k]?.stage || ""}`).join(" ").toLowerCase();
const esc = (x) => String(x).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const named = (id, c) => usedWho.has(id) || [id, c.name, ...(c.aliases || [])].filter(Boolean).some((w) => new RegExp(`(^|[^a-z0-9])${esc(w)}($|[^a-z0-9])`).test(castText));
const castRest = [];
for (const [id, c] of Object.entries(cast.characters || {})) {
  const vs = Object.entries(c.variants || {}).filter(([, v]) => !v.parts || v.parts.includes(part));
  const inPart = !c.parts || c.parts.includes(part);
  if (!inPart && !vs.length) continue;
  if (narrow && !named(id, c)) { castRest.push(id); continue; }
  console.log(`- **${id}** (${c.name || id}${c.role ? `, ${c.role}` : ""}${c.kind ? `, ${c.kind}` : ""})${c.aliases?.length ? ` aliases: ${c.aliases.join(", ")}` : ""}${c.carry ? " · carry" : ""}`);
  if (c.props?.length) console.log(`  props: ${c.props.map((p) => p.type || p).join(", ")}`);
  const bare = vs.filter(([, d]) => !d.note).map(([v]) => `@${v}`);
  for (const [v, d] of vs) if (d.note) console.log(`  @${v}: ${cut(d.note, 220)}`);
  if (bare.length) console.log(`  also ${bare.join(" ")}`);
}
if (castRest.length) console.log(`also valid in part ${part} (not named in these scenes — full line: run without --shots/--from/--to): ${castRest.join(", ")}`);
if (cast.generic_humans?.note) console.log(`generic humans (who: "generic"): ${cut(cast.generic_humans.note, 200)}`);
const world = ep.front?.world?.id;
const wfile = world && path.join(CHANNEL_DIR, "h2", "worlds", `${world}.json`);
const mixes = Array.isArray(cast.crowd_mixes) ? cast.crowd_mixes : Object.values(cast.crowd_mixes || {});
if (mixes.length) console.log(`crowd mixes for this story: ${mixes.join(", ")}${wfile && fs.existsSync(wfile) ? ` (defined in channel/h2/worlds/${world}.json)` : ""}`);
console.log(`\nSounds: node pipeline/sfx-find.mjs <words> [--amb | --bgm]. Engine names: pipeline/h2/ENGINE_INDEX.md. Painter's notes: h2/plates_notes.md.`);
