// Shorts covers — one 9:16 cover per script part, made from the part's most dramatic existing shot (no new images).
// Choice per part comes from youtube.json → short_covers [{ part, shot, x, y?, zoom, text }] (written by Claude after
// looking at the shots); parts without an entry get an automatic pick (danger/cliff tags, creatures, close/low shots)
// centred at x 0.5 with the part title as text.
//   node pipeline/short-covers.mjs <E###> [--parts 2,3]
// → renders/shorts/covers/E###_partNN_cover.jpg (upload as the Short's thumbnail when the channel has the option)
//   + covers.json (the frame time inside each Short, for the app's "choose a frame" picker) + _preview.jpg
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { episodeDir, readJson, writeJson, parseArgs, ensureDir, log, storyParts, noVerticalForH3 } from "./lib/common.mjs";
import { shortUnits } from "./lib/short-units.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
noVerticalForH3(dir, "short covers");
const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
const tl = readJson(path.join(dir, "timeline.json"));
const EP = ep.episode_id;
const ytPath = path.join(dir, "youtube.json");
const Y = fs.existsSync(ytPath) ? readJson(ytPath) : {};
const want = args.parts ? new Set(String(args.parts).split(",").map(Number)) : null;
const outDir = ensureDir(path.join(dir, "renders", "shorts", "covers"));
// "PART N" label numbered over the whole story (Ep. 2 = Part 6–10), same as the Short's header and title
const partOffset = storyParts(ep).offset;
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const series = (p) => String(p.short_title || "").split(/\s+·\s+(?:Ep\.\s*\d+\s+)?Part\b/i)[0].trim() || `${ep.front.profession?.name || ""} in ${ep.front.world?.name || ""}`;

const WEIGHT = { DANGER: 3, TWIST: 3, CLIFF: 2, RESCUE: 2, HOOK: 1, MYSTERY: 1 };
function autoPick(u) {
  const score = (s) =>
    (s.tags || []).reduce((a, t) => a + (WEIGHT[t] || 0), 0) +
    ((s.cast || []).some((c) => /zombie|machine|creature/.test(c)) ? 4 : 0) +
    ((s.cast || []).length ? 1 : 0) +
    (["low", "close", "wide", "over"].includes(s.shot_type) ? 1 : 0) -
    (["detail", "top"].includes(s.shot_type) ? 1 : 0);
  return plan.shots.filter((s) => s.start >= u.start - 0.01 && s.end <= u.end + 0.01 && !u.skip.some(([a]) => a === s.start) && s.layout === "full" && !s.image).sort((a, b) => score(b) - score(a))[0];
}

const jobs = [];
const meta = [];
// one cover per Short (a split part has one per piece, numbered like the Shorts: lib/short-units.mjs)
for (const u of shortUnits(ep, plan, tl, Y)) {
  const p = u.part;
  if (want && !want.has(u.n)) continue;
  const c = (Y.short_covers || []).find((x) => x.part === u.n) || {};
  const shot = c.shot ? byId[c.shot] : autoPick(u);
  if (!shot) {
    log(`✗ short ${u.n}: no usable shot`);
    continue;
  }
  const img = path.join(dir, "images", `${shot.image || shot.id}.jpg`);
  const partStart = u.start;
  const out = path.join(outDir, `${EP}_part${String(u.n).padStart(2, "0")}_cover.jpg`);
  jobs.push({ bg: img, out, x: c.x ?? 0.5, y: c.y ?? 0.5, zoom: c.zoom ?? 1, part: u.n + partOffset, series: series(p), headline: c.text || u.title });
  meta.push({ part: u.n, shot: shot.id, auto: !c.shot, frame_at_s: +((shot.start + shot.end) / 2 - partStart).toFixed(1), cover: path.relative(dir, out).replace(/\\/g, "/") });
}
const here = path.dirname(fileURLToPath(import.meta.url));
const jobFile = path.join(outDir, "_jobs.json");
writeJson(jobFile, jobs);
const r = spawnSync("python", [path.join(here, "short_cover.py"), jobFile], { encoding: "utf8", cwd: here });
fs.rmSync(jobFile, { force: true });
if (r.status !== 0) {
  console.error(r.stderr);
  process.exit(1);
}
writeJson(path.join(outDir, "covers.json"), meta);
const prev = path.join(outDir, `${EP}_covers_preview.jpg`);
spawnSync("python", [path.join(here, "short_cover.py"), "--preview", prev, ...jobs.map((j) => j.out)], { cwd: here });
for (const m of meta) log(`✓ part ${m.part} · ${m.shot}${m.auto ? " (auto)" : ""} · frame at ${m.frame_at_s}s of the Short`);
log(`covers → ${path.relative(dir, outDir)} · preview ${path.basename(prev)}`);
