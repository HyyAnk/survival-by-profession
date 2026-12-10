// Stage 1 — ingest a locked script into the local episode folder.
// The .md is fetched from Drive by Claude (Drive connector) or Google Drive for Desktop, then passed here with --file.
// Ingest itself never writes to Drive.
//
//   node pipeline/ingest.mjs --file <downloaded.md> --folder E001_doctor_zombie \
//        [--drive-file-id <id>] [--drive-modified <iso>] [--force]
import fs from "node:fs";
import path from "node:path";
import { EPISODES_DIR, parseArgs, sha, writeJson, ensureDir, log } from "./lib/common.mjs";
import { parseScript } from "./lib/script.mjs";
import { checkPlaces, writeUsage } from "./lib/atlas-sites.mjs";
import { checkContinuity } from "./lib/continuity.mjs";
import { checkLayout } from "./lib/layout.mjs";

const args = parseArgs();
if (!args.file) {
  console.error("usage: node pipeline/ingest.mjs --file <script_final.md> [--folder E###_job_world] [--drive-file-id ID] [--drive-modified ISO] [--force] [--legacy-h2]");
  process.exit(1);
}
const md = fs.readFileSync(args.file, "utf8");
const parsed = parseScript(md);
const f = parsed.front;

if (String(f.status).toLowerCase() !== "locked") {
  console.error(`STOP: frontmatter status is "${f.status}", not "locked". The script is not ready for production.`);
  process.exit(2);
}
if (String(parsed.method).startsWith("INVALID:")) {
  console.error(`STOP: production method is "${parsed.method.slice(8)}" — it must be H1, H2 or H3 and match the id prefix. Never build an H1 script with the H2 pipeline or the reverse.`);
  process.exit(2);
}
// H3 only from 2026-12-10 (owner): a new H2 (or H1) script is not built any more; --legacy-h2 re-ingests a finished H2 episode
if (parsed.method !== "H3" && !args["legacy-h2"]) {
  console.error(`STOP: production_method is ${parsed.method}. Since 2026-12-10 every new story is H3 (CLAUDE.md "H3 ONLY"): ask the owner. Re-ingesting a finished H2 episode: add --legacy-h2.`);
  process.exit(2);
}
// one-video stories (Drive README 2026-10-19) have no episode_id: the story id IS the video id (H2-E003)
const epId = String(parsed.one_video ? f.story_id : f.episode_id || "").toUpperCase();
// special episodes (H2-SP01, README 2026-11-19) carry an SP number instead of E###
if (parsed.one_video ? !(parsed.special ? /^H2-SP\d{2,3}$/ : /^H[123]-E\d{3}$/).test(epId) : !/^(H[12]-)?E\d{3}(-[12])?$/.test(epId) || /^H/.test(epId) !== /-[12]$/.test(epId)) {
  console.error(`STOP: bad episode id "${parsed.one_video ? f.story_id : f.episode_id}"`);
  process.exit(2);
}

// zombie world only (owner 2026-12-10: "hệ thống chỉ chuyển riêng cho thế giới zombie")
if (String(f.world?.id || "").toUpperCase() !== "W01") {
  console.error(`STOP: world is "${f.world?.id || "?"} ${f.world?.name || ""}". The channel has only the zombie world W01 since 2026-12-10: ask the owner.`);
  process.exit(2);
}

const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const worldShort = slug(f.world?.name).split("_")[0];
const folder = args.folder || `${epId}_${slug(f.profession?.name)}_${worldShort}`;
const dir = path.join(EPISODES_DIR, folder);
const srcDir = ensureDir(path.join(dir, "source"));
const target = path.join(srcDir, "script_final.md");
const hash = sha(md);

if (fs.existsSync(target)) {
  const old = fs.readFileSync(target, "utf8");
  if (sha(old) !== hash) {
    if (!args.force) {
      console.error(`STOP: ${folder} already has a different locked script. Re-run with --force to replace it (the old copy is kept in source/).`);
      process.exit(3);
    }
    const stamp = new Date().toISOString().slice(0, 10);
    fs.copyFileSync(target, path.join(srcDir, `script_final_${stamp}_${sha(old, 6)}.md`));
  }
}
fs.writeFileSync(target, md);
writeJson(path.join(srcDir, "meta.json"), {
  episode_id: epId,
  folder,
  locked_on: f.locked_on ?? null,
  source_doc: f.source_doc ?? null,
  drive_file_id: args["drive-file-id"] ?? null,
  drive_modified: args["drive-modified"] ?? null,
  ingested_at: new Date().toISOString(),
  sha: hash,
  ...(parsed.story ? { story_id: parsed.story.story_id, ep: parsed.story.ep, other_episode: parsed.story.other_episode, one_video: !!parsed.one_video, merged_on: f.merged_on ?? null, production_method: parsed.method } : {}),
});
// places on the World Atlas + the script's needs (docs/script-h3-bridge.md Đ2 / Đ6; only once a script uses site / new / needs)
const atlasCheck = checkPlaces(f, parsed.lines);
if (atlasCheck.used) {
  parsed.warnings.push(...atlasCheck.warnings);
  parsed.atlas = { places: atlasCheck.places, needs: atlasCheck.needs };
}
// continuity (Đ5): [BEAT] share, travel vs the atlas, long talk without % SHOW — only once a script uses them
const cont = await checkContinuity(f, parsed.lines);
parsed.warnings.push(...cont.warnings);
// layouts, % STAGE by marks, props / loadout / fortify (Đ3 / Đ4; H3 scripts that use them): unknown item ids become needs
const lay = checkLayout(f, parsed.lines);
if (lay.used) {
  parsed.warnings.push(...lay.warnings);
  cont.advice.push(...lay.advice);
  parsed.h3 = { places: lay.places, stage: lay.stage, props: lay.props, loadout: lay.loadout, fortify: lay.fortify };
  if (lay.needs.length) (parsed.atlas ||= { places: [], needs: [] }).needs.push(...lay.needs);
}
writeJson(path.join(dir, "episode.json"), { episode_id: epId, folder, ...parsed });

log(`Ingested ${epId} → episodes/${folder}`);
if (parsed.one_video) log(`  story ${parsed.story.story_id} · ONE VIDEO · days ${parsed.story.days} · ${parsed.parts.length} parts${parsed.special ? " · SPECIAL episode" : ""} (Act 1 Trapped 1–${Math.floor(parsed.parts.length / 2)}, Act 2 Breakout ${Math.floor(parsed.parts.length / 2) + 1}–${parsed.parts.length}) · scorecard = segment ${parsed.roles.scorecard}`);
else if (parsed.story) log(`  story ${parsed.story.story_id} · Ep. ${parsed.story.ep} "${parsed.story.ep_title}" · days ${parsed.story.days} · other video: ${parsed.story.other_episode} · script format v5`);
log(`  title: ${f.title}`);
log(`  world: ${f.world?.id} ${f.world?.name} · profession: ${f.profession?.name}`);
log(`  build method: ${parsed.method}${parsed.method === "H2" ? " (puppet animation — runbook: CLAUDE.md → H2)" : parsed.method === "H3" ? " (3-D — docs/h3-architecture.md: run.mjs voice → compile → build → snapshot → render)" : " (AI image per shot — runbook: CLAUDE.md → H1)"}`);
log(`  ${parsed.stats.words} words · ${parsed.stats.narration_lines} narration lines · ${parsed.stats.bars} situation bars`);
if (parsed.parts?.length) log(`  ${parsed.parts.length} parts (shorts) · ${parsed.stats.cards} card line(s): ${parsed.parts.map((p) => `${p.n}:${p.words}w`).join(" ")}`);
// combat levels (owner 2026-11-08, docs/script-agent-combat-level-prompt.md): every new script names the hero's fighting level
if (["H2", "H3"].includes(parsed.method) && parsed.one_video) {
  const lv = String((f.combat && (f.combat.level || f.combat)) || "").toUpperCase().trim().split(/[\s(]/)[0]; // "SPECIAL (beyond ELITE)" → SPECIAL
  if (!f.combat) parsed.warnings.push("no `combat` field (the hero's combat level ELITE / SKILLED / ORDINARY, docs/script-agent-combat-level-prompt.md): the fights get no level until h2/cast.json characters.you.combat is set");
  else if (!["ELITE", "SKILLED", "ORDINARY", ...(parsed.special ? ["SPECIAL"] : [])].includes(lv)) parsed.warnings.push(`combat.level "${lv}" is not ELITE / SKILLED / ORDINARY${parsed.special ? " / SPECIAL" : ""}`);
  else log(`  combat level: ${lv}${f.combat.gun_level ? ` (guns ${String(f.combat.gun_level).toUpperCase()})` : ""}${f.combat.arc ? ` · arc ${[].concat(f.combat.arc).map((x) => `Day ${x.day} → ${x.level}`).join(", ")}` : ""}`);
}
// a locked H3 script's map places become canon in the atlas (usage.json featured; H2 plates are painted, never canon)
if (parsed.atlas && parsed.method === "H3") {
  const canon = writeUsage(epId, parsed.atlas.places);
  log(`  atlas canon: ${canon.length ? canon.join(", ") : "none"} → channel/atlas/usage.json (featured)`);
}
if (parsed.atlas) log(`  atlas: ${parsed.atlas.places.filter((p) => p.site).length} place(s) on the map, ${parsed.atlas.places.filter((p) => p.new).length} new · ${parsed.atlas.needs.length} need(s) — node pipeline/script-needs.mjs ${folder}`);
if (parsed.h3) log(`  layout: ${parsed.h3.places.length} place(s) with zones / marks / doors · ${parsed.h3.stage.length} % STAGE scene(s) · ${parsed.h3.props.length} prop(s) · loadout for ${Object.keys(parsed.h3.loadout).join(", ") || "nobody"} · ${parsed.h3.fortify.length} fortification(s)`);
for (const a of cont.advice) log(`  advice: ${a}`);
if (parsed.warnings.length) {
  log(`  ${parsed.warnings.length} warning(s):`);
  for (const w of parsed.warnings) log(`   - ${w}`);
}
console.log(dir);
