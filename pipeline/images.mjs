// Stage 4 — character sheets, then every shot image. 10 parallel lanes per API key (lanes = concurrency_per_key × keys in the key file), primary model with
// automatic fallback, resumable (a job is skipped when its prompt+refs hash is unchanged).
//
//   node pipeline/images.mjs <E###> [--cast-only] [--shots-only] [--only sh003,sh010] [--force] [--dry]
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, episodeDir, loadConfig, readJson, writeJson, parseArgs, pool, sha, log, ensureDir, sheetFile, shotFile } from "./lib/common.mjs";
import { generateImage, FatalApiError, laneCount, useEpisodeBackend } from "./lib/imgstudio.mjs";
import { lockToPlate } from "./lib/platelock.mjs";
import { buildShotPrompt, buildIconPrompt, buildCharacterSheetPrompt } from "./lib/prompt.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const cfg = loadConfig().image;
const ep = readJson(path.join(dir, "episode.json"));
const world = ep.front.world?.id;
useEpisodeBackend(ep);
const castMeta = readJson(path.join(dir, "cast.json"));
// character sheets only need cast.json, so --cast-only works before the shot plan exists
const plan = fs.existsSync(path.join(dir, "shots.json")) ? readJson(path.join(dir, "shots.json")) : { shots: [], scenes: {} };
const manifestPath = path.join(dir, "images", "manifest.json");
const manifest = readJson(manifestPath, { jobs: {} });
const only = args.only ? new Set(String(args.only).split(",")) : null;
ensureDir(path.join(dir, "images"));
ensureDir(path.join(dir, "cast"));

// fileopen (v5 Ep. 1 open case file): its picture is the subject portrait, drawn like the scorecard portrait
const LAYOUT_ASPECT = { full: "16:9", scorecard: "3:4", fileopen: "3:4", split2: "3:4", split3: "3:4", inset: "16:9", peephole: "16:9" };
const NEEDS_IMAGE = (s) => ["full", "inset", "scorecard", "peephole", "fileopen"].includes(s.layout || "full") && !s.image;

// ---------- validation ----------
const problems = [];
for (const [id, c] of Object.entries(castMeta)) if (!c.look && !c.sheet) problems.push(`cast.${id}.look is empty`);
// --partial: draw what is planned so far (planning in parallel); unplanned shots are skipped, not errors
const unplanned = (s) => NEEDS_IMAGE(s) && !s.prompt && !(s.layout || "").startsWith("split");
for (const s of args["cast-only"] ? [] : plan.shots.filter((x) => !(args.partial && unplanned(x)))) {
  if (NEEDS_IMAGE(s) && !s.prompt) problems.push(`${s.id}.prompt is empty`);
  if (s.image && !plan.shots.some((x) => x.id === s.image)) problems.push(`${s.id}.image → unknown shot "${s.image}"`);
  if (s.reuse && !fs.existsSync(path.join(dir, s.reuse))) problems.push(`${s.id}.reuse → missing file ${s.reuse}`);
  if (s.base && !plan.shots.some((x) => x.id === s.base && NEEDS_IMAGE(x))) problems.push(`${s.id}.base → "${s.base}" is not a shot with its own image`);
  if (s.layout === "rule" && !s.icon && !plan.diagram_art?.[`rule_${s.id}`] && !args.partial) problems.push(`${s.id}: rule card needs an illustration (diagram_art.rule_${s.id}) or an icon prompt`);
  if (s.layout?.startsWith("split") && !(s.panels || []).every((p) => p.prompt)) problems.push(`${s.id}.panels need prompts`);
  if (s.layout === "inset" && !s.inset?.prompt) problems.push(`${s.id}.inset.prompt is empty`);
  for (const c of [...(s.cast || []), ...(s.panels || []).flatMap((p) => p.cast || [])]) if (!castMeta[c]) problems.push(`${s.id}: unknown cast "${c}"`);
}
if (problems.length) {
  console.error(`Planning incomplete (${problems.length}):\n  ` + problems.slice(0, 40).join("\n  "));
  process.exit(5);
}

// ---------- helpers ----------
function sheetPath(id) {
  return sheetFile(dir, id, castMeta[id]);
}

function refsFor(castIds, extra = [], base = null) {
  const refs = base ? [{ path: path.join(dir, "images", `${base}.jpg`), role: "plate", name: base }] : [];
  refs.push(...castIds.map((id) => ({ path: sheetPath(id), role: castMeta[id].role === "creature" ? "creature" : "character", name: castMeta[id].name })));
  // refs_extra may name another episode's picture ("H1-E001-1/sh_s1_004": the same place in Ep. 1)
  for (const e of extra) refs.push({ path: shotFile(dir, e), role: "location", name: plan.scenes?.[String(plan.shots.find((s) => s.id === e)?.scene)]?.location?.split(",")[0] || e });
  return refs;
}

let spent = 0;
const failures = [];
const fallbacks = [];

async function runJob(job) {
  const refsPaths = job.refs.map((r) => r.path);
  // a reference that failed to draw (refusal) fails only the pictures built on it, not the whole run
  const missing = refsPaths.filter((r) => !fs.existsSync(r));
  if (missing.length && !args.dry) {
    failures.push({ id: job.id, reasons: [`missing reference ${missing.map((r) => path.basename(r)).join(", ")}`] });
    log(`✗ ${job.id}: missing reference ${missing.map((r) => path.basename(r)).join(", ")} (draw it first)`);
    return "fail";
  }
  const hash = sha(JSON.stringify([job.promptKey, refsPaths.map((p) => path.basename(p) + (fs.existsSync(p) ? fs.statSync(p).size : 0)), job.aspect, cfg.resolution]));
  const prev = manifest.jobs[job.id];
  if (!args.force && prev?.hash === hash && fs.existsSync(job.out)) return "skip";
  if (args.dry) {
    log(`[dry] ${job.id} refs=${job.refs.length} aspect=${job.aspect}`);
    return "dry";
  }
  const r = await generateImage({
    prompt: job.prompt,
    refs: refsPaths,
    refRoles: job.refs.map((r) => r.role),
    outPath: job.out,
    aspect: job.aspect,
    idemBase: `sbp-${ep.episode_id}-${job.id}-${hash.slice(0, 10)}${args.force ? "-f" + Date.now().toString(36) : ""}`,
  });
  if (!r.ok) {
    failures.push({ id: job.id, reasons: r.reasons });
    log(`✗ ${job.id}: ${r.reasons.join(" | ")}`);
    return "fail";
  }
  spent += r.cost_vnd;
  fs.appendFileSync(path.join(dir, "images", "spend.log"), [new Date().toISOString(), job.id, r.provider, r.cost_vnd].join("\t") + "\n");
  if (r.fallback_used) fallbacks.push(job.id);
  // same-camera variant: keep the base picture pixel-identical outside what changed (plate_lock.py)
  let lock = null;
  if (job.base && job.lock !== false) {
    lock = lockToPlate(path.join(dir, "images", `${job.base}.jpg`), job.out, job.lockOpts || {});
    if (lock.mode === "error") log(`! ${job.id}: plate lock failed (${lock.error}) — kept the raw redraw`);
  }
  manifest.jobs[job.id] = { hash, file: path.relative(dir, job.out).split(path.sep).join("/"), provider: r.provider, fallback_used: r.fallback_used, refs_used: r.refs_used, cost_vnd: r.cost_vnd, ...(lock ? { lock } : {}), at: new Date().toISOString() };
  writeJson(manifestPath, manifest);
  log(`✓ ${job.id} ${r.fallback_used ? "(fallback) " : ""}${lock && lock.mode !== "error" ? `[locked ${lock.mode} ${(lock.changed * 100).toFixed(0)}%] ` : ""}${r.cost_vnd}đ${r.key ? ` · key #${r.key}${r.balance_vnd != null ? ` balance ${r.balance_vnd}đ` : ""}` : ""}`);
  return "ok";
}

async function runAll(jobs, label) {
  log(`${label}: ${jobs.length} job(s), ${laneCount()} lanes`);
  try {
    await pool(jobs, laneCount(), runJob);
  } catch (e) {
    if (e instanceof FatalApiError) {
      console.error(`FATAL: ${e.message}`);
      process.exit(6);
    }
    throw e;
  }
}

// ---------- 1. character sheets ----------
if (!args["shots-only"]) {
  const jobs = Object.entries(castMeta)
    .filter(([id, c]) => !c.sheet && (!only || only.has(id)))
    .map(([id, c]) => {
      const prompt = buildCharacterSheetPrompt(c, world, false);
      return { id: `cast_${id}`, shotId: id, out: path.join(dir, "cast", `${id}.jpg`), refs: [], aspect: "16:9", prompt, promptKey: prompt };
    });
  await runAll(jobs, "character sheets");
}

// ---------- 2. shots ----------
if (!args["cast-only"]) {
  const jobs = [];
  const later = []; // shots drawn from another shot's frame (base) wait for that frame
  // data-card icons (status rows from shots.json → icons, rule cards from shot.icon); no style refs
  const iconJobs = [];
  const iconOut = (key) => path.join(dir, "images", "icons", `${key}.jpg`);
  ensureDir(path.join(dir, "images", "icons"));
  const iconSlug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  let reused = 0;
  for (const [label, desc] of Object.entries(plan.icons || {})) {
    const p = buildIconPrompt(desc);
    if (!only || only.has(`icon:${iconSlug(label)}`)) iconJobs.push({ id: `icon_${iconSlug(label)}`, shotId: label, out: iconOut(iconSlug(label)), refs: [], aspect: "1:1", prompt: p, promptKey: p });
  }
  for (const s of plan.shots) {
    if (only && !only.has(s.id)) continue;
    if (args.partial && (unplanned(s) || (s.base && unplanned(plan.shots.find((x) => x.id === s.base) || {})))) continue;
    const ctx = { world, castMeta, scenes: plan.scenes || {}, v5: ep.format === "v5" };
    const mk = (id, unit, aspect) => {
      const refs = refsFor(unit.cast || [], unit.refs_extra || [], unit === s ? s.base : null);
      const shotLike = { ...s, ...unit };
      const promptKey = buildShotPrompt(shotLike, { ...ctx, refs });
      return {
        id,
        shotId: s.id,
        base: unit === s ? s.base || null : null,
        lock: unit === s ? s.lock : false,
        lockOpts: unit === s ? s.lock_opts : undefined,
        // other pictures this one is drawn from (same-camera plate, location refs) → drawn in a later wave
        deps: [unit === s ? s.base : null, ...(unit.refs_extra || [])].filter(Boolean),
        out: path.join(dir, "images", `${id}.jpg`),
        refs,
        aspect,
        promptKey,
        // Preamble must describe only the refs the chosen model actually received.
        prompt: (n) => buildShotPrompt(shotLike, { ...ctx, refs: refs.slice(0, n) }),
      };
    };
    if (s.layout === "rule" && s.icon) {
      const p = buildIconPrompt(s.icon);
      iconJobs.push({ id: `${s.id}_icon`, shotId: s.id, out: iconOut(s.id), refs: [], aspect: "1:1", prompt: p, promptKey: p });
    }
    if (!NEEDS_IMAGE(s) && !(s.layout || "").startsWith("split")) continue;
    // re-locked script: a frame from the previous cut that still shows this moment is copied, not redrawn
    // (shot.reuse = "_v1/images/sh_s2_011.jpg"; remove the field to draw the shot again)
    if (s.reuse && ["full", "scorecard", "peephole", "fileopen"].includes(s.layout || "full")) {
      const out = path.join(dir, "images", `${s.id}.jpg`);
      if (!fs.existsSync(out) || args.force || manifest.jobs[s.id]?.hash !== `reuse:${s.reuse}`) fs.copyFileSync(path.join(dir, s.reuse), out);
      manifest.jobs[s.id] = { hash: `reuse:${s.reuse}`, file: path.relative(dir, out).split(path.sep).join("/"), provider: "reuse", fallback_used: false, cost_vnd: 0, at: new Date().toISOString() };
      reused++;
      continue;
    }
    const add = (j) => (j.deps.length ? later : jobs).push(j);
    if (s.layout === "full" || s.layout === "scorecard" || s.layout === "peephole" || s.layout === "fileopen" || !s.layout) add(mk(s.id, s, LAYOUT_ASPECT[s.layout || "full"]));
    if (s.layout === "inset") {
      add(mk(s.id, s, "16:9"));
      add(mk(`${s.id}_inset`, { ...s.inset, shot_type: s.inset.shot_type || "detail" }, "1:1"));
    }
    // tall panels: say it is ONE picture, or the models draw a stacked comic strip inside the panel
    const ONE = " One single continuous tall illustration filling the whole frame, not a comic strip: no panels, no stacked frames, no borders, no inset pictures.";
    if (s.layout?.startsWith("split")) (s.panels || []).forEach((p, k) => add(mk(`${s.id}_p${k + 1}`, { ...p, prompt: p.prompt.includes("not a comic strip") ? p.prompt : p.prompt + ONE }, LAYOUT_ASPECT[s.layout])));
  }
  if (reused) {
    writeJson(manifestPath, manifest);
    log(`reused ${reused} frame(s) from the previous cut`);
  }
  if (iconJobs.length) await runAll(iconJobs, "card icons");
  await runAll(jobs, "shots");
  // variants wait for their plate; a variant of a variant waits one more wave
  let wave = 1;
  while (later.length) {
    const ready = later.filter((j) => !j.deps.some((d) => later.some((o) => o.shotId === d)));
    if (!ready.length) throw new Error(`circular image dependencies: ${later.map((j) => j.id).join(", ")}`);
    await runAll(ready, `same-camera variants (wave ${wave++})`);
    for (const j of ready) later.splice(later.indexOf(j), 1);
  }
}

writeJson(manifestPath, manifest);
const totalSpent = Object.values(manifest.jobs).reduce((a, j) => a + (j.cost_vnd || 0), 0);
log(`spent this run ${spent}đ · episode total ${totalSpent}đ · fallbacks ${fallbacks.length}${fallbacks.length ? ` (${fallbacks.join(",")})` : ""}`);
if (failures.length) {
  log(`FAILED ${failures.length}: ${failures.map((f) => f.id).join(", ")} — fix prompts (content policy?) and re-run with --only`);
  process.exit(4);
}
