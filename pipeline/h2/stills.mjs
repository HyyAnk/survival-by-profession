// H2 — one still per stage shot → images/<shot>.jpg, plus the scorecard portrait (3:4) for the H1 cards.
//   node pipeline/h2/stills.mjs <E### | dir> [--only id,id] [--force] [--at 0.6] [--keep-preview] [--clean-only]
// Everything downstream that expects H1 pictures then just works: status-card polaroids (previous picture),
// file-card polaroids, scorecard portrait, Shorts covers (most dramatic shot of a part), review contact sheets.
// Portrait: a part file's top-level "portrait" stage (any part; the last one wins) is rendered as the scorecard shot.
// After rendering stills, temporary `h2/preview/stills_*` folders are safely deleted (junction/symlink-safe: never
// follows NTFS junctions or symlinks, verified at every directory level before removing).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { ROOT, episodeDir, readJson, writeJson, ensureDir, parseArgs, log } from "../lib/common.mjs";

const normCase = (p) => (process.platform === "win32" ? path.resolve(p).toLowerCase() : path.resolve(p));

/** Verify every entry under `rootDir` is a real file/directory strictly inside `rootReal` (zero junctions/symlinks). */
function hasReparseOrEscape(curDir, rootReal) {
  let entries;
  try { entries = fs.readdirSync(curDir); } catch { return { unsafe: true, why: `unreadable dir ${curDir}` }; }
  const prefix = normCase(rootReal) + path.sep;
  for (const name of entries) {
    const child = path.join(curDir, name);
    let lst;
    try { lst = fs.lstatSync(child); } catch (e) { return { unsafe: true, why: `lstat failed on ${child}: ${e.code}` }; }
    if (lst.isSymbolicLink()) return { unsafe: true, why: `symlink/junction found at ${child}` };
    if (lst.isDirectory()) {
      let rp;
      try { rp = fs.realpathSync(child); } catch (e) { return { unsafe: true, why: `realpath failed on ${child}: ${e.code}` }; }
      if (!normCase(rp).startsWith(prefix)) return { unsafe: true, why: `directory escapes root: ${child} -> ${rp}` };
      const sub = hasReparseOrEscape(child, rootReal);
      if (sub.unsafe) return sub;
    } else if (!lst.isFile()) {
      return { unsafe: true, why: `non-regular entry ${child}` };
    }
  }
  return { unsafe: false };
}

/** Bottom-up deletion using unlinkSync + rmdirSync ONLY (never blind rmSync recursive, never follows junctions). */
function removeRealTreeBottomUp(curDir) {
  for (const name of fs.readdirSync(curDir)) {
    const child = path.join(curDir, name);
    const lst = fs.lstatSync(child);
    if (lst.isSymbolicLink()) throw new Error(`refusing to traverse symlink/junction ${child}`);
    if (lst.isDirectory()) removeRealTreeBottomUp(child);
    else fs.unlinkSync(child);
  }
  fs.rmdirSync(curDir);
}

/** Safely remove only real `h2/preview/stills_*` directories after stills generation. Never follows junctions/symlinks. */
export function safeCleanStillsDirs(epDir, { quiet = false } = {}) {
  const previewDir = path.join(epDir, "h2", "preview");
  const removed = [], skipped = [];
  if (!fs.existsSync(previewDir)) return { removed, skipped };
  let pStat;
  try { pStat = fs.lstatSync(previewDir); } catch { return { removed, skipped }; }
  if (pStat.isSymbolicLink() || !pStat.isDirectory()) {
    skipped.push({ name: "h2/preview", why: "preview root is a symlink/junction or not a directory" });
    if (!quiet) log(`! stills cleanup skipped: h2/preview is a symlink/junction`);
    return { removed, skipped };
  }
  const previewReal = fs.realpathSync(previewDir);
  for (const name of fs.readdirSync(previewDir).sort()) {
    if (!/^stills_[A-Za-z0-9_-]+$/.test(name)) continue;
    const target = path.join(previewDir, name);
    let st;
    try { st = fs.lstatSync(target); } catch (e) { skipped.push({ name, why: e.message }); continue; }
    if (st.isSymbolicLink() || !st.isDirectory()) {
      skipped.push({ name, why: st.isSymbolicLink() ? "symlink/junction" : "not a directory" });
      if (!quiet) log(`! stills cleanup skipped ${name}: ${st.isSymbolicLink() ? "symlink/junction (refused)" : "not a directory"}`);
      continue;
    }
    let realTarget;
    try { realTarget = fs.realpathSync(target); } catch (e) { skipped.push({ name, why: e.message }); continue; }
    if (normCase(realTarget) !== normCase(path.join(previewReal, name))) {
      skipped.push({ name, why: `realpath mismatch (${realTarget})` });
      if (!quiet) log(`! stills cleanup skipped ${name}: realpath resolves outside h2/preview (${realTarget})`);
      continue;
    }
    const scan = hasReparseOrEscape(target, realTarget);
    if (scan.unsafe) {
      skipped.push({ name, why: scan.why });
      if (!quiet) log(`! stills cleanup skipped ${name}: ${scan.why}`);
      continue;
    }
    removeRealTreeBottomUp(target);
    removed.push(name);
  }
  if (!quiet && removed.length) log(`stills cleanup: removed ${removed.length} temp dir(s) in h2/preview/ (${removed.slice(0, 6).join(", ")}${removed.length > 6 ? " …" : ""})`);
  return { removed, skipped };
}

if (process.argv[1] && path.basename(process.argv[1]) === "stills.mjs") {
  const args = parseArgs();
  const dir = episodeDir(args._[0]);
  if (args["clean-only"]) {
    const res = safeCleanStillsDirs(dir);
    if (!res.removed.length && !res.skipped.length) log("stills cleanup: no h2/preview/stills_* directories found");
    process.exit(0);
  }
  const plan = readJson(path.join(dir, "shots.json"));
  const imgDir = ensureDir(path.join(dir, "images"));
  const only = args.only ? new Set(String(args.only).split(",")) : null;
  const at = String(args.at || "0.6");
  // 2026-11-13 (owner: "why re-render everything for a fix in the first block?"): a still used to count as stale whenever
  // shots.json was newer (every h2-merge rewrites it), so every still was redrawn, its JPEG bytes changed, and every render block
  // showing a status-card polaroid lost its cache. Now a still is redrawn only when ITS content changed: the key = the shot's stage
  // JSON + the capture time + the plate files it uses, kept in images/<id>.key. (Engine edits do not redraw stills — like
  // render-chunks --ignore-global; pass --force after an engine change that should show in the polaroids.)
  const plateHash = (stage) => {
    const ids = [...new Set((JSON.stringify(stage).match(/"[\w-]+"/g) || []).map((x) => x.slice(1, -1)))];
    return ids.map((id) => { const f = path.join(dir, "h2", "plates", `${id}.jpg`); return fs.existsSync(f) ? `${id}:${fs.statSync(f).size}:${Math.round(fs.statSync(f).mtimeMs)}` : ""; }).filter(Boolean).join(",");
  };
  const keyOf = (stage) => crypto.createHash("sha1").update(JSON.stringify(stage, (k, v) => (k === "nearOk" ? undefined : v)) + /* gate-only field (threat-check) */ "|" + at + "|" + plateHash(stage)).digest("hex");
  const keyPath = (id) => path.join(imgDir, `${id}.key`);
  const fresh = (id, stage) => fs.existsSync(path.join(imgDir, `${id}.jpg`)) && fs.existsSync(keyPath(id)) && fs.readFileSync(keyPath(id), "utf8") === keyOf(stage);
  const todo = plan.shots.filter((s) => s.stage && (!only || only.has(s.id)) && (args.force || only || !fresh(s.id, s.stage)));
  const preview = (extra, tag) => {
    const r = spawnSync("node", [path.join(ROOT, "pipeline", "h2", "preview.mjs"), dir, ...extra, "--tag", tag, "--at", at, "--notag"], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`preview ${tag} failed: ${(r.stderr || r.stdout || "").slice(-400)}`);
    const snaps = path.join(dir, "h2", "preview", tag, "snaps");
    return fs.readdirSync(snaps).filter((f) => /^frame-\d+/.test(f)).sort().map((f) => path.join(snaps, f));
  };
  const toJpg = (src, dst, crop) => {
    const vf = crop ? ["-vf", crop] : [];
    const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src, ...vf, "-q:v", "3", dst], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`ffmpeg ${dst}: ${r.stderr}`);
  };
  const CH = 40;
  for (let k = 0; k < todo.length; k += CH) {
    const chunk = todo.slice(k, k + CH);
    const frames = preview(["--shots", chunk.map((s) => s.id).join(",")], `stills_${k / CH}`);
    if (frames.length !== chunk.length) throw new Error(`stills chunk ${k / CH}: ${frames.length} frames for ${chunk.length} shots`);
    chunk.forEach((s, i) => { toJpg(frames[i], path.join(imgDir, `${s.id}.jpg`)); fs.writeFileSync(keyPath(s.id), keyOf(s.stage)); });
    log(`stills ${Math.min(k + CH, todo.length)}/${todo.length}`);
  }
  // scorecard portrait
  // v5 Ep. 1 has no scorecard: the portrait goes on the open case file instead
  const sc = plan.shots.find((s) => s.layout === "scorecard") || plan.shots.find((s) => s.layout === "fileopen");
  const partsDir = path.join(dir, "h2", "parts");
  const partsDirOk = () => { if (!fs.existsSync(partsDir)) fs.mkdirSync(partsDir, { recursive: true }); return true; };
  let portrait = null;
  if (fs.existsSync(partsDir)) for (const f of fs.readdirSync(partsDir).filter((x) => /^p\d+\.json$/.test(x)).sort()) { const p = readJson(path.join(partsDir, f)); if (p.portrait) portrait = p.portrait; }
  if (sc && portrait && (!only || only.has(sc.id)) && (args.force || !fresh(sc.id, portrait))) {
    const tmp = path.join(partsDir, "_portrait.json");
    writeJson(tmp, { shots: [{ id: sc.id, stage: portrait }] });
    const [fr] = preview(["--file", path.relative(dir, tmp)], "portrait");
    toJpg(fr, path.join(imgDir, `${sc.id}.jpg`), "crop=810:1080:555:0");
    fs.writeFileSync(keyPath(sc.id), keyOf(portrait));
    fs.unlinkSync(tmp);
    log(`portrait → images/${sc.id}.jpg`);
  } else if (sc && !portrait && !fs.existsSync(path.join(imgDir, `${sc.id}.jpg`))) log(`! no "portrait" stage in any part file — the scorecard has no photo (add one to the last part)`);
  // H2-E033 engine pass R: a sequel's series_open card dives into a polaroid of the FIRST recap shot's first frame (its grade, no
  // letterbox / caption / tag / flicker: the card draws those) → images/<series_open id>__dive.jpg (docs/series-sequel.md)
  for (const so of plan.shots.filter((s) => s.layout === "series_open")) {
    const nx = plan.shots.slice(plan.shots.indexOf(so) + 1).find((s) => s.stage);
    const out = path.join(imgDir, `${so.id}__dive.jpg`);
    if (!nx || (only && !only.has(so.id) && !only.has(nx.id)) || (!args.force && !only && fs.existsSync(path.join(imgDir, `${so.id}__dive.jpg`)))) continue;
    if (!partsDirOk()) break;
    const tmp = path.join(partsDir, "_dive.json");
    writeJson(tmp, { shots: [{ id: nx.id, start: nx.start, end: nx.end, stage: { ...nx.stage, recap: { ...(nx.stage.recap || {}), caption: "", tag: "", bars: false, flicker: false, weave: 0 } } }] });
    const r = spawnSync("node", [path.join(ROOT, "pipeline", "h2", "preview.mjs"), dir, "--file", path.relative(dir, tmp), "--tag", "dive", "--at", "0", "--notag"], { encoding: "utf8" });
    fs.unlinkSync(tmp);
    if (r.status !== 0) { log(`! dive still for ${so.id} failed: ${(r.stderr || "").slice(-300)}`); continue; }
    const snaps = path.join(dir, "h2", "preview", "dive", "snaps"), fr = fs.readdirSync(snaps).filter((f) => /^frame-\d+/.test(f)).sort()[0];
    toJpg(path.join(snaps, fr), out);
    log(`series_open dive still → images/${so.id}__dive.jpg (from ${nx.id})`);
  }
  if (!args["keep-preview"]) safeCleanStillsDirs(dir);
  log(`stills done: ${todo.length} shot(s)`);
}
