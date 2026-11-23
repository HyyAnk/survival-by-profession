// Re-lock remap (H2-E038 v03 → v08, 2026-11-20): a re-locked script renumbers its lines (the parser numbers lines in order inside each
// part), so every built artefact keyed by a line / shot / scene id points at the wrong line. This tool aligns the OLD parsed script
// (a backup of episode.json) with the NEW one by text, part by part, and renames every id in the built episode so the unchanged
// work (plans, voice takes, stills) stays attached to its line.
//
//   node pipeline/h2/relock-remap.mjs <ep> --old <old episode.json> [--apply] [--min 0.45]
//
// Alignment, per part: exact text (LCS) first, then the leftover lines of each gap paired in order by word overlap (Dice ≥ --min, same
// kind) = "rewritten"; the rest are "gone" (old) / "new" (new). Cast lines follow their bar. Scenes map through their bars.
// Report (always): h2/remap.json { lines: { old: new | null }, scenes: { old: new }, rewritten: [[old, new, sim]], gone, added } and a
// per-part summary of the shots that lose / change their line.
// --apply:
//   · h2/parts/*.json, h2/inserts.d/*.json, h2/inserts.json, youtube.json, thumbnail.json, voice/direction.json: every string that IS an
//     id (s5_017, s5_017_cast, sh_s5_017, sh_s5_017_2, rule_sh_s5_017) and every object key that is one, renamed; part files also get
//     `scenes` keys and `shot.scene` numbers remapped; shots whose every line is gone are moved to `remap_dropped` (not deleted).
//     Shots on a rewritten line get `remap: "rewritten: <old text> → <new text>"` (planners: re-check the picture against the clause).
//   · voice/lines/<id>.wav + voice/voice.json entries renamed (two-phase); takes of gone lines moved to voice/lines/_gone/.
//   · images/<shot id>.jpg / .key renamed (two-phase); gone shots' stills to images/_gone/.
//   · shots.json: the old plan's line grouping rewritten with the new ids + one lock start per new line (the locked cut keeps it).
//   timeline.json / h2/env.json are NOT touched: re-run voice → cut → h2-merge after this.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log } from "../lib/common.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
if (!args.old) { console.error("usage: relock-remap.mjs <ep> --old <old episode.json> [--apply]"); process.exit(1); }
const OLD = readJson(path.resolve(String(args.old)));
const NEW = readJson(path.join(dir, "episode.json"));
const MIN = +(args.min ?? 0.45);
const APPLY = !!args.apply;
const JSON_ONLY = !!args["json-only"]; // with --from <backup dir>: re-walk the JSON files from the backup, no file renames
const FROM = args.from ? path.resolve(String(args.from)) : null;

// ---------- alignment ----------
const norm = (s) => String(s || "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
const words = (s) => new Set(norm(s).split(" ").filter((w) => w.length > 2));
const dice = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return (2 * n) / (A.size + B.size); };
const bySeg = (ep) => { const m = new Map(); for (const l of ep.lines) { if (l.kind === "cast") continue; if (!m.has(l.segment)) m.set(l.segment, []); m.get(l.segment).push(l); } return m; };
const keyOf = (l) => `${l.kind}|${norm(l.text)}`;
function lcs(a, b) {
  const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = keyOf(a[i]) === keyOf(b[j]) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const pairs = []; let i = 0, j = 0;
  while (i < n && j < m) { if (keyOf(a[i]) === keyOf(b[j])) { pairs.push([i, j]); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  return pairs;
}
const lineMap = {}, rewritten = [], gone = [], added = [];
const oS = bySeg(OLD), nS = bySeg(NEW);
for (const seg of new Set([...oS.keys(), ...nS.keys()])) {
  const a = oS.get(seg) || [], b = nS.get(seg) || [];
  const P = lcs(a, b);
  const anchors = [[-1, -1], ...P, [a.length, b.length]];
  for (const [i, j] of P) lineMap[a[i].id] = b[j].id;
  for (let k = 0; k + 1 < anchors.length; k++) {
    const [i0, j0] = anchors[k], [i1, j1] = anchors[k + 1];
    const ga = a.slice(i0 + 1, i1), gb = b.slice(j0 + 1, j1);
    // pair the gap in order: each old line takes the best still-free new line after the last one taken
    let from = 0;
    for (const ol of ga) {
      let best = -1, bs = 0;
      for (let q = from; q < gb.length; q++) { if (gb[q].kind !== ol.kind) continue; const s = dice(ol.text, gb[q].text); if (s > bs) { bs = s; best = q; } }
      if (best >= 0 && (bs >= MIN || (ol.kind === "bar" && bs >= 0.3))) { lineMap[ol.id] = gb[best].id; rewritten.push([ol.id, gb[best].id, +bs.toFixed(2)]); gb[best]._used = true; from = best + 1; }
      else { lineMap[ol.id] = null; gone.push(ol.id); }
    }
    for (const nl of gb) if (!nl._used) added.push(nl.id);
  }
}
// moved lines (H2-E030 v06, 2026-11-20): a line the re-lock only MOVED (same words, same kind, same segment) falls out of the LCS as
// gone + new — pair those so its voice take / still / plan follow it ("moved", like a rewrite with similarity 1)
{
  const nByIdM = Object.fromEntries(NEW.lines.map((l) => [l.id, l])), oByIdM = Object.fromEntries(OLD.lines.map((l) => [l.id, l]));
  for (const g of [...gone]) {
    const ol = oByIdM[g]; if (!ol || ol.kind !== "narration") continue;
    const k = added.findIndex((a) => nByIdM[a].kind === ol.kind && nByIdM[a].segment === ol.segment && norm(nByIdM[a].text) === norm(ol.text));
    if (k < 0) continue;
    lineMap[g] = added[k]; rewritten.push([g, added[k], 1]); gone.splice(gone.indexOf(g), 1); added.splice(k, 1);
  }
}
// cast lines follow their bar (id <bar>_cast)
for (const l of OLD.lines) if (l.kind === "cast") { const bar = l.id.replace(/_cast$/, ""); lineMap[l.id] = lineMap[bar] ? `${lineMap[bar]}_cast` : null; }
// scenes through their bars
const sceneMap = {};
const nById = Object.fromEntries(NEW.lines.map((l) => [l.id, l]));
for (const l of OLD.lines) if (l.kind === "bar" && lineMap[l.id]) sceneMap[l.scene] = nById[lineMap[l.id]].scene;
const oById = Object.fromEntries(OLD.lines.map((l) => [l.id, l]));

// ---------- id renaming ----------
const ID = /^(rule_)?(sh_)?(s\d+_\d{3})((?:_cast)?)((?:_\d+)?)$/;
function mapId(s) {
  const m = ID.exec(s); if (!m) return undefined;
  const [, rule = "", sh = "", base, cast = "", piece = ""] = m;
  if (!(base in lineMap) && !((base + cast) in lineMap)) return undefined; // not a line of the old script
  const to = lineMap[base + cast] !== undefined ? lineMap[base + cast] : lineMap[base];
  if (to == null) return null;
  return `${rule}${sh}${to}${piece}`;
}
let renamed = 0;
const droppedKeys = [], staleRefs = [];
function walk(node) {
  if (Array.isArray(node)) return node.map(walk);
  if (node && typeof node === "object") {
    const o = {};
    // a key of a GONE line is dropped (SP01 2026-11-20 fix: kept under its old id it landed on the NEW line with that number —
    // e.g. a voice `say` with the old words); keys of kept lines are renamed
    for (const [k, v] of Object.entries(node)) { const nk = mapId(k); if (nk === null) { droppedKeys.push(k); continue; } if (nk) renamed++; o[nk || k] = walk(v); }
    return o;
  }
  // a string id of a GONE line keeps its text but is reported (it now names another line): fix those by hand
  if (typeof node === "string") { const n = mapId(node); if (n) { renamed++; return n; } if (n === null) staleRefs.push(node); return node; }
  return node;
}
const plan = readJson(path.join(path.dirname(path.resolve(String(args.old))), "shots.json"), null) || readJson(path.join(dir, "shots.json"), { shots: [] });
const linesOfShot = (s) => (s.lines && s.lines.length ? s.lines : (plan.shots.find((x) => x.id === s.id) || {}).lines || []);
const report = { parts: {} };
const partsDir = path.join(dir, "h2", "parts");
const partFiles = fs.readdirSync(partsDir).filter((f) => /^p\d\d\.json$/.test(f));
const out = [];
for (const f of partFiles) {
  const P = readJson(FROM ? path.join(FROM, "h2", "parts", f) : path.join(partsDir, f)), R = (report.parts[f] = { dropped: [], rewritten: [], kept: 0 });
  const keep = [], dropped = [];
  for (const s of P.shots || []) {
    const ls = linesOfShot(s);
    const mapped = ls.map((id) => lineMap[id]);
    if (ls.length && mapped.every((x) => x == null)) { dropped.push(s); R.dropped.push(`${s.id} (${ls.join(",")})`); continue; }
    const rw = ls.filter((id) => rewritten.some((r) => r[0] === id));
    if (rw.length) { const r = rw.map((id) => `${oById[id].text} → ${nById[lineMap[id]].text}`).join(" | "); R.rewritten.push(`${s.id}: ${r}`); s.remap = `rewritten: ${r}`; }
    keep.push(s); R.kept++;
  }
  const NP = walk({ ...P, shots: keep });
  if (dropped.length) NP.remap_dropped = [...(P.remap_dropped || []), ...dropped];
  if (NP.scenes) { const sc = {}; for (const [k, v] of Object.entries(NP.scenes)) sc[sceneMap[k] ?? k] = v; NP.scenes = sc; }
  for (const s of NP.shots) if (s.scene != null && sceneMap[s.scene] != null) s.scene = sceneMap[s.scene];
  out.push([path.join(partsDir, f), NP]);
}
const extra = [path.join(dir, "h2", "inserts.json"), path.join(dir, "youtube.json"), path.join(dir, "thumbnail.json"), path.join(dir, "voice", "direction.json"),
  ...(fs.existsSync(path.join(dir, "h2", "inserts.d")) ? fs.readdirSync(path.join(dir, "h2", "inserts.d")).filter((f) => f.endsWith(".json")).map((f) => path.join(dir, "h2", "inserts.d", f)) : [])];
for (const p of extra) { const src = FROM ? path.join(FROM, path.relative(dir, p)) : p; if (fs.existsSync(src)) out.push([p, walk(readJson(src))]); }

// file renames: voice takes + stills (two-phase: old → tmp → new, so swapped ids never overwrite each other)
function renames(folder, exts, goneDir) {
  if (!fs.existsSync(folder)) return [];
  const ops = [];
  for (const f of fs.readdirSync(folder)) {
    const ext = exts.find((e) => f.endsWith(e)); if (!ext) continue;
    const id = f.slice(0, -ext.length), to = mapId(id);
    if (to === undefined || to === id) continue;
    ops.push([f, to == null ? null : to + ext]);
  }
  if (APPLY) {
    for (const [f] of ops) fs.renameSync(path.join(folder, f), path.join(folder, `__rm_${f}`));
    for (const [f, t] of ops) {
      if (t == null) { fs.mkdirSync(path.join(folder, goneDir), { recursive: true }); fs.renameSync(path.join(folder, `__rm_${f}`), path.join(folder, goneDir, f)); }
      else fs.renameSync(path.join(folder, `__rm_${f}`), path.join(folder, t));
    }
  }
  return ops;
}

// ---------- report ----------
const remap = { old: path.resolve(String(args.old)), made: new Date().toISOString(), lines: lineMap, scenes: sceneMap, rewritten, gone, added: added.filter((id) => nById[id].kind !== "cast") };
const summary = [];
summary.push(`lines: ${Object.values(lineMap).filter(Boolean).length} kept (${rewritten.length} rewritten), ${gone.length} gone, ${remap.added.length} new · scenes ${Object.keys(sceneMap).length}/${OLD.lines.filter((l) => l.kind === "bar").length} mapped`);
for (const [f, R] of Object.entries(report.parts)) summary.push(`${f}: ${R.kept} shots kept, ${R.rewritten.length} on a rewritten line, ${R.dropped.length} dropped${R.dropped.length ? ` (${R.dropped.join(", ")})` : ""}`);
const byPart = {}; for (const id of remap.added) { const p = nById[id].part; (byPart[p] ||= []).push(id); }
summary.push(`new lines by part: ${Object.entries(byPart).map(([p, ids]) => `P${p}: ${ids.length}`).join(" · ")}`);
writeJson(path.join(dir, "h2", "remap.json"), { ...remap, report });
if (APPLY) {
  for (const [p, j] of out) writeJson(p, j);
  // the LOCKED cut (plan.mjs cut_rules.locked) groups lines by the first line of each shot in shots.json: rewrite the old plan's
  // shots with the new line ids (gone lines out, shots with no line left dropped) and give every NEW line its own lock start,
  // or the next voice/cut groups the renumbered lines wrongly (SP01 v13, 2026-11-20). Then run voice → cut as usual.
  {
    const order = Object.fromEntries(NEW.lines.map((l, i) => [l.id, i]));
    const shots = [];
    for (const s of plan.shots || []) { const ls = (s.lines || []).map((id) => (lineMap[id] !== undefined ? lineMap[id] : id)).filter(Boolean); if (!ls.length) continue; const nid = mapId(s.id) || `sh_${ls[0]}`; shots.push({ ...walk(s), id: nid, lines: ls }); } // the shot id too: plan.mjs copies plan fields (layout …) by id
    const covered = new Set(shots.flatMap((s) => s.lines));
    for (const id of remap.added) { const l = nById[id]; if (l.kind === "bar" || l.kind === "cast" || covered.has(id)) continue; shots.push({ id: `sh_${id}`, lines: [id] }); }
    shots.sort((a, b) => order[a.lines[0]] - order[b.lines[0]]);
    const cr = plan.cut_rules ? walk(plan.cut_rules) : undefined;
    // scenes[k] (location, ambience …) re-keyed through their bars: a renumbered scene would otherwise inherit its old neighbour's data
    const sc = {}; for (const [k, v] of Object.entries(plan.scenes || {})) if (sceneMap[k] != null) sc[String(sceneMap[k])] = walk(v);
    writeJson(path.join(dir, "shots.json"), { ...plan, ...(cr ? { cut_rules: cr } : {}), scenes: sc, shots });
    summary.push(`shots.json: locked cut rewritten with new ids (${shots.length} lock starts) — run voice / cut next`);
  }
  const V = path.join(dir, "voice", "voice.json");
  if (JSON_ONLY) { summary.push(`applied JSON only: ${out.length} files (${renamed} ids); dropped keys of gone lines: ${droppedKeys.length}; stale string refs: ${[...new Set(staleRefs)].join(", ") || "none"}`); for (const l of summary) log(l); process.exit(0); }
  const vops = renames(path.join(dir, "voice", "lines"), [".wav"], "_gone");
  if (fs.existsSync(V)) { const v = readJson(V); const L = {}; for (const [k, e] of Object.entries(v.lines || {})) { const n = mapId(k); if (n === null) continue; L[n || k] = e; } v.lines = L; writeJson(V, v); }
  const iops = renames(path.join(dir, "images"), [".jpg", ".key"], "_gone");
  // framing.mjs --fix takes h2/parts/_preframe/ as "the cameras as planned" by shot id: copies from the OLD lock would give the
  // re-staged shots their old cameras (H2-E018 v13, 2026-11-23: 255 shots). Set them aside; the next --fix makes a fresh copy.
  const pre = path.join(dir, "h2", "parts", "_preframe");
  if (fs.existsSync(pre)) { const to = `${pre}_relock_${new Date().toISOString().slice(0, 10)}`; fs.renameSync(pre, fs.existsSync(to) ? `${to}_${Date.now()}` : to); summary.push(`h2/parts/_preframe set aside → ${path.basename(to)} (framing --fix must not start from the old lock's cameras)`); }
  summary.push(`applied: ${out.length} JSON files (${renamed} ids), ${vops.length} voice takes, ${iops.length} stills renamed / set aside; dropped keys of gone lines: ${droppedKeys.length}; stale string refs: ${[...new Set(staleRefs)].join(", ") || "none"}`);
} else summary.push("dry run — nothing written but h2/remap.json; --apply to rename");
for (const l of summary) log(l);
