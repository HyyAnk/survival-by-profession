// Shared helpers: paths, config, JSON IO, hashing, concurrency pool, logging.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const CHANNEL_DIR = path.join(ROOT, "channel");
export const EPISODES_DIR = path.join(ROOT, "episodes");

// Pinned HyperFrames packages (2026-11-30): every CLI call imports one of these two constants — never run unpinned
// `npx hyperframes` (on 2026-11-10 unpinned npx pulled 0.9.30 which died at capture). Keep HF_SNAP on 0.8.156 until
// snapshot diffs on 0.9.28 are audited so preview / cast sheets / stills stay visually identical.
export const HF_RENDER = process.env.HF_PKG || "hyperframes@0.9.28";
export const HF_SNAP = process.env.HF_SNAP_PKG || "hyperframes@0.8.156";

export function loadConfig() {
  return readJson(path.join(CHANNEL_DIR, "channel.config.json"));
}

export function readJson(p, fallback) {
  if (!fs.existsSync(p)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing file: ${p}`);
  }
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function writeJson(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp`;
  fs.writeFileSync(tmp, compactJson(data) + "\n");
  fs.renameSync(tmp, p);
}

// Compact-pretty JSON (token pass 4, 2026-12-01): a value whose one-line form fits in `width` columns stays on ONE line
// (`{ "t": 0.4, "go": [420, 900] }`), bigger ones break one item per line with 2-space indent. Same data as
// JSON.stringify(data, null, 2) — H2-E040 p01.json went from 47.5k lines (67 % indentation) to a few thousand, so agents can
// Read / Edit a shot instead of patching it through `python << EOF`. Format existing files: pipeline/h2/json-compact.mjs.
export function compactJson(data, { width = 120, indent = 2 } = {}) {
  const norm = (v) => (v && typeof v === "object" && typeof v.toJSON === "function" ? v.toJSON() : v);
  const skip = (v) => v === undefined || typeof v === "function" || typeof v === "symbol";
  const keysOf = (o) => Object.keys(o).filter((k) => !skip(norm(o[k])));
  const one = (v) => {
    v = norm(v);
    if (v === null || typeof v !== "object") return JSON.stringify(v) ?? "null";
    if (Array.isArray(v)) return v.length ? `[${v.map((x) => (skip(norm(x)) ? "null" : one(x))).join(", ")}]` : "[]";
    const ks = keysOf(v);
    return ks.length ? `{ ${ks.map((k) => `${JSON.stringify(k)}: ${one(v[k])}`).join(", ")} }` : "{}";
  };
  // A broken object / array packs its SHORT entries (≤ PACK chars, one line: `"x": 470`, `"face": 1`, `[960, 540, 1]`) side by side
  // up to the width; bigger entries take their own line. Array items that are objects (steps, actors, shots) always get their own line.
  const PACK = 48;
  // col = column where the value starts, ind = the current indentation, tail = chars that follow on the line (a comma)
  const walk = (v, col, ind, tail) => {
    v = norm(v);
    const s = one(v);
    if (v === null || typeof v !== "object" || col + s.length + tail <= width) return s;
    const inner = ind + indent, pad = " ".repeat(inner), end = " ".repeat(ind);
    const isArr = Array.isArray(v), ks = isArr ? null : keysOf(v);
    const n = isArr ? v.length : ks.length;
    if (!n) return isArr ? "[]" : "{}";
    const rows = [];
    let line = null;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      const x = isArr ? norm(v[i]) : norm(v[ks[i]]);
      const kk = isArr ? "" : `${JSON.stringify(ks[i])}: `;
      const small = (isArr ? skip(x) ? "null" : one(x) : kk + one(x));
      const packable = small.length <= PACK && !(isArr && x && typeof x === "object" && !Array.isArray(x));
      if (packable) {
        if (line != null && inner + line.length + 2 + small.length + (last ? 0 : 1) <= width) line += ", " + small;
        else { if (line != null) rows.push(line); line = small; }
        continue;
      }
      if (line != null) { rows.push(line); line = null; }
      rows.push(isArr ? (skip(x) ? "null" : walk(x, inner, inner, last ? 0 : 1)) : kk + walk(x, inner + kk.length, inner, last ? 0 : 1));
    }
    if (line != null) rows.push(line);
    return `${isArr ? "[" : "{"}\n${rows.map((r) => pad + r).join(",\n")}\n${end}${isArr ? "]" : "}"}`;
  };
  return skip(norm(data)) ? undefined : walk(data, 0, 0, 0);
}

export function sha(text, len = 16) {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, len);
}

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
  return p;
}

/** Resolve "E001" (or a folder name / path) to the local episode directory. */
export function episodeDir(idOrPath) {
  if (fs.existsSync(idOrPath) && fs.statSync(idOrPath).isDirectory()) return path.resolve(idOrPath);
  const id = String(idOrPath).toUpperCase();
  if (fs.existsSync(EPISODES_DIR)) {
    const hit = fs.readdirSync(EPISODES_DIR).find((d) => d.toUpperCase().startsWith(id + "_") || d.toUpperCase() === id);
    if (hit) return path.join(EPISODES_DIR, hit);
  }
  throw new Error(`Episode folder for ${idOrPath} not found under ${EPISODES_DIR}. Run ingest first.`);
}

/** An H3 episode (the 3-D method): episode.json `method` H3, or an `H3-` id. */
export function isH3Episode(dir) {
  const ep = readJson(path.join(dir, "episode.json"), {});
  return String(ep.method || ep.front?.build || "").toUpperCase() === "H3" || /^H3-/i.test(String(ep.episode_id || ""));
}

/** Owner 2026-12-11: H3 never makes vertical 9:16 videos — no Shorts, no trailer, no text-free twin for them. A 9:16 tool
 *  calls this first: it STOPs (exit 2) on an H3 episode. H2 / H1 episodes go on as before (finished episodes only). */
export function noVerticalForH3(dir, what = "a vertical 9:16 video") {
  if (!isH3Episode(dir)) return;
  console.error(`STOP: ${what} — H3 makes no vertical 9:16 Shorts or trailers (owner 2026-12-11); an H3 story is ONE long 16:9 video.`);
  process.exit(2);
}

/** Story-wide part numbers for Shorts (owner 2026-10-19): a v5 story = two videos, Ep. 2's parts follow Ep. 1's (Part 6–10);
 *  a one-video story (README 2026-10-19) already numbers its parts 1–10 (no offset, the last part ends the story).
 *  → { offset, total, isStoryEnd(n) }; part counts from the other video's episode.json when it exists (v5: 5 each). */
export function storyParts(ep) {
  const own = (ep.parts || []).length;
  if (!ep.story?.ep) return { offset: 0, total: own, isStoryEnd: (n) => n === own };
  const otherDir = fs.existsSync(EPISODES_DIR) && fs.readdirSync(EPISODES_DIR).find((d) => d.startsWith(`${ep.story.other_episode}_`) && fs.existsSync(path.join(EPISODES_DIR, d, "episode.json")));
  const other = otherDir ? readJson(path.join(EPISODES_DIR, otherDir, "episode.json")).parts?.length || own : own;
  const offset = ep.story.ep > 1 ? other : 0;
  return { offset, total: own + other, isStoryEnd: (n) => ep.story.ep > 1 && n === own };
}

export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}

/** Run async tasks with a fixed concurrency. Returns results in input order. */
export async function pool(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function lane() {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return results;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function log(...args) {
  const t = new Date().toISOString().slice(11, 19);
  console.log(`[${t}]`, ...args);
}

export function rel(p) {
  return path.relative(ROOT, p).split(path.sep).join("/");
}

/** Character-sheet image of cast entry `id`: `sheet: "channel:<anchor>"` = a channel anchor, `sheet: "episode:<EPID>/<castId>"`
 *  = the approved sheet of another episode (v5 Ep. 2 reuses Ep. 1's characters), else this episode's cast/<id>.jpg. */
export function sheetFile(dir, id, c = {}) {
  if (c.sheet?.startsWith("channel:")) return path.join(CHANNEL_DIR, "style", "anchors", `${c.sheet.slice(8)}.jpg`);
  if (c.sheet?.startsWith("episode:")) {
    const [epId, castId] = c.sheet.slice(8).split("/");
    return path.join(episodeDir(epId), "cast", `${castId || id}.jpg`);
  }
  return path.join(dir, "cast", `${id}.jpg`);
}

/** A picture of another episode: "H1-E001-1/sh_s1_004" → that episode's images/sh_s1_004.jpg (else this episode's images/). */
export function shotFile(dir, ref) {
  const m = String(ref).match(/^([A-Z0-9]+(?:-(?:E|SP)\d+)?(?:-\d)?)\/(.+)$/i);
  return m ? path.join(episodeDir(m[1]), "images", `${m[2]}.jpg`) : path.join(dir, "images", `${ref}.jpg`);
}

/** Main YouTube title from channel.config youtube.title_templates[method][ep] (owner 2026-10-19), e.g. H1 Ep. 1 →
 *  "Pilot in Zombie Apocalypse: 30 Days Trapped - How can you survive!". Returns "" when no template applies. */
export function seriesTitle(ep, cfg) {
  // one-video stories (Drive README 2026-10-19; owner chose 2026-10-20): the main title is the script's own `title`
  if (ep.one_video || ep.story?.one_video) return String(ep.front?.title || "").trim();
  const method = String(ep.method || ep.front?.production_method || "").toUpperCase();
  const n = String(ep.story?.ep ?? ep.front?.ep ?? "");
  const tpl = cfg?.youtube?.title_templates?.[method]?.[n];
  const job = String(ep.front?.profession?.name || "").trim();
  const world = String(ep.front?.world?.name || "").trim();
  if (!tpl || !job || !world) return "";
  const a = /^[aeiou]/i.test(job) ? "an" : "a";
  return tpl.replace(/\{Job\}/g, job).replace(/\{World\}/g, world).replace(/\{a_job\}/g, `${a} ${job}`).replace(/\s{2,}/g, " ").trim();
}
