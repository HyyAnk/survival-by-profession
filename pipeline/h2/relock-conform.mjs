// Re-lock conform (H2-E038 v08, 2026-11-20) — run right after a fresh `plan.mjs` on a re-locked script, before h2-merge.
// plan.mjs groups lines into shots by its own timing rules; the OLD build had its own grouping (lines kept apart, lines split into
// pictures `<shot>_1`, `_2` …). This tool reshapes the fresh skeleton so every line that survived the re-lock sits in a shot of the
// same shape as before (mapped ids from h2/remap.json, written by relock-remap.mjs) — the remapped part files then find their shots.
// New lines keep plan.mjs's grouping (minus the old lines pulled out of it).
//
//   node pipeline/h2/relock-conform.mjs <ep> --old <old shots.json> [--dry]
//
// Splits happen at line starts (a shot ends where the next one's first line starts; a scene's first shot keeps the bar / day card /
// chapter); pieces of one line are cut by the old pieces' length ratios. Card / rule shots are left as plan.mjs made them.
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log } from "../lib/common.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
if (!args.old) { console.error("usage: relock-conform.mjs <ep> --old <old shots.json> [--dry]"); process.exit(1); }
const OLD = readJson(path.resolve(String(args.old)));
const P = path.join(dir, "shots.json");
const plan = readJson(P);
const remap = readJson(path.join(dir, "h2", "remap.json"));
const tl = readJson(path.join(dir, "timeline.json"));
const at = Object.fromEntries(tl.entries.map((e) => [e.id, e]));
const L = remap.lines;

// old shape per mapped line: the group key (old shot base id, mapped) + the pieces of that base
const baseOf = (id) => id.replace(/_\d+$/, "");
const oldGroups = {}; // mapped base id → { lines: [new line ids], pieces: [old durations] }
for (const s of OLD.shots) {
  if (s.layout && s.layout !== "full") continue;
  const ml = (s.lines || []).map((id) => L[id]).filter(Boolean);
  if (!ml.length) continue;
  const isPiece = /_\d+$/.test(s.id) && (s.parts > 1 || OLD.shots.some((x) => x.id !== s.id && baseOf(x.id) === baseOf(s.id) && /_\d+$/.test(x.id)));
  const b = isPiece ? baseOf(s.id) : s.id;
  const key = "sh_" + ml[0];
  const g = (oldGroups[key] ||= { lines: ml, pieces: [], oldId: b });
  if (isPiece) g.pieces.push(s.end - s.start);
}
const groupOfLine = {};
for (const [k, g] of Object.entries(oldGroups)) for (const id of g.lines) groupOfLine[id] = k;

// walk the skeleton: cut each full shot into runs of one group, then glue neighbouring runs of the same group
const runs = [];
for (const s of plan.shots) {
  if (s.layout && s.layout !== "full") { runs.push({ key: s.id, shots: [s], lines: s.lines, keep: true }); continue; }
  let cur = null;
  for (const id of s.lines) {
    const key = groupOfLine[id] || `new:${s.id}`;
    if (!cur || cur.key !== key) { cur = { key, src: s, lines: [], sk: [s] }; runs.push(cur); }
    if (!cur.lines.includes(id)) cur.lines.push(id);
  }
}
const merged = [];
for (const r of runs) { const p = merged[merged.length - 1]; if (p && !p.keep && !r.keep && p.key === r.key) { for (const id of r.lines) if (!p.lines.includes(id)) p.lines.push(id); p.sk.push(...r.sk); } else merged.push({ ...r, lines: [...r.lines], sk: [...(r.sk || [])] }); }

// rebuild the shots: start = the first line's start (a scene's first shot keeps the skeleton start), end = the next shot's start
const out = [];
const firstOfScene = new Set();
for (const s of plan.shots) if (!plan.shots.some((x) => x.scene === s.scene && x.start < s.start)) firstOfScene.add(s.id);
for (const r of merged) {
  if (r.keep) { out.push({ ...r.shots[0] }); continue; }
  const src = r.src;
  const skel = plan.shots.filter((x) => x.lines.some((id) => r.lines.includes(id)));
  const headSk = skel[0];
  const head = headSk.lines[0] === r.lines[0];
  const start = head ? headSk.start : at[r.lines[0]].start;
  const id = r.key.startsWith("new:") ? (head ? headSk.id : `sh_${r.lines[0]}`) : r.key;
  const g = oldGroups[r.key];
  const base = { ...src, id, start: +start.toFixed(3), lines: r.lines, narration: r.lines.map((x) => at[x]?.text || "").join(" "), tags: [...new Set(r.lines.flatMap((x) => at[x]?.tags || []))] };
  if (!head) { base.bar = null; delete base.day_card; base.chapter = null; }
  base.part = null; delete base.parts;
  const sk = [...new Set(r.sk || [])];
  if (sk.length > 1 || (sk[0] && sk[0].lines.length > r.lines.length)) delete base.clause; // several clause pieces glued back (or a run cut out of a shot): the whole line
  base._pieces = g && g.pieces.length > 1 ? g.pieces : null;
  // the old line was split into N pictures and plan.mjs cut it into N clause pieces too: take plan.mjs's cut points + clauses
  base._skp = base._pieces && r.lines.length === 1 && sk.length === base._pieces.length && sk.every((x) => x.clause && x.lines.length === 1) ? sk : null;
  out.push(base);
}
// ends + pieces
const final = [];
for (let i = 0; i < out.length; i++) {
  const s = out[i], nx = out[i + 1];
  const end = nx && nx.segment === s.segment ? nx.start : plan.shots.filter((x) => x.segment === s.segment).reduce((m, x) => Math.max(m, x.end), 0);
  s.end = +end.toFixed(3); s.dur = +(s.end - s.start).toFixed(2);
  const pc = s._pieces, skp = s._skp; delete s._pieces; delete s._skp;
  if (!pc) { final.push(s); continue; }
  if (skp) { skp.forEach((q, k) => final.push({ ...s, id: `${s.id}_${k + 1}`, start: k ? q.start : s.start, end: k === skp.length - 1 ? s.end : skp[k + 1].start, dur: +((k === skp.length - 1 ? s.end : skp[k + 1].start) - (k ? q.start : s.start)).toFixed(2), clause: q.clause, part: k + 1, parts: skp.length, ...(k ? { bar: null, chapter: null, day_card: undefined } : {}) })); continue; }
  delete s.clause;
  const W = pc.reduce((a, c) => a + c, 0); let t = s.start;
  pc.forEach((w, k) => { const e = k === pc.length - 1 ? s.end : +(t + ((s.end - s.start) * w) / W).toFixed(3); final.push({ ...s, id: `${s.id}_${k + 1}`, start: +t.toFixed(3), end: e, dur: +(e - t).toFixed(2), part: k + 1, parts: pc.length, ...(k ? { bar: null, chapter: null, day_card: undefined } : {}) }); t = e; });
}
const ids = new Set(), dup = [];
for (const s of final) { if (ids.has(s.id)) dup.push(s.id); ids.add(s.id); }
log(`conform: ${plan.shots.length} skeleton shots → ${final.length} (${final.filter((s) => s.parts > 1).length} pieces, ${Object.keys(oldGroups).length} old groups)${dup.length ? ` · DUPLICATE ids: ${dup.join(", ")}` : ""}`);
if (dup.length) process.exitCode = 1;
if (!args.dry && !dup.length) { plan.shots = final; writeJson(P, plan); }
