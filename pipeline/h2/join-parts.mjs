// H2 — join part FRAGMENTS into the part files merge.mjs reads (H2-E029, 2026-11-06).
// Several agents plan one part at once without sharing a file: planners write h2/parts/_plan_pNN.json, fight choreographers
// write h2/parts/_fight_<BLOCK>.json (fight-gen rewrites a whole file, so one writer per file). This joins every `_*.json`
// fragment into h2/parts/pNN.json: shots ordered as in shots.json, `scenes` / `diagram_art` merged, `music_cues` concatenated
// (exact duplicates dropped), `portrait` kept. It reports, per part, the full-layout shots nobody planned and any shot planned
// twice (an ERROR unless both copies are identical). The old pNN.json is kept in h2/parts/_bak/.
//   node pipeline/h2/join-parts.mjs <episode dir> [--parts 1,5] [--dry]
import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson, ensureDir, log } from "../lib/common.mjs";

const args = { _: [] };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith("--")) { const k = a.slice(2); const v = process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[++i] : true; args[k] = v; } else args._.push(a);
}
const dir = path.resolve(args._[0] || ".");
const pdir = path.join(dir, "h2", "parts");
const plan = readJson(path.join(dir, "shots.json"));
const order = new Map(plan.shots.map((s, i) => [s.id, i]));
const segMax = Math.max(...plan.shots.map((s) => s.story_part || 0));
const partOf = (s) => s.story_part || (s.segment > segMax ? segMax : s.segment);
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const only = args.parts ? new Set(String(args.parts).split(",").map(Number)) : null;

// `_bak*.json` are fixer backups (unslow / unjig / unpop / … write _bak_<fixer>_<file> beside the part), never fragments (gate-fix pass 2026-12-03)
const frags = fs.readdirSync(pdir).filter((f) => /^_.*\.json$/.test(f) && !/^_bak/.test(f)).sort();
const parts = {}; // n -> { shots: Map(id -> {shot, file}), scenes, diagram_art, music_cues, portrait, notes }
const get = (n) => (parts[n] ||= { shots: new Map(), scenes: {}, diagram_art: {}, music_cues: [], portrait: null, notes: [], files: new Set() });
let errors = 0;
for (const f of frags) {
  let P;
  try { P = readJson(path.join(pdir, f)); } catch (e) { log(`! ${f}: not JSON (${e.message})`); errors++; continue; }
  const shots = P.shots || [];
  const fileParts = new Set();
  for (const s of shots) {
    const t = byId[s.id];
    if (!t) { log(`! ${f}: unknown shot ${s.id}`); errors++; continue; }
    const n = partOf(t); fileParts.add(n);
    const G = get(n); G.files.add(f);
    const prev = G.shots.get(s.id);
    if (prev) {
      if (JSON.stringify(prev.shot) === JSON.stringify(s)) continue;
      // Master take: an explicit follower stub `{ id, takeOf }` merges cleanly over an auto-generated stub
      if (prev.shot._autoTakeStub && s.takeOf === prev.shot.takeOf && !s.stage) {
        G.shots.set(s.id, { shot: s, file: f }); continue;
      }
      log(`! part ${n}: ${s.id} planned twice (${prev.file} and ${f}) — keep one`); errors++; continue;
    }
    G.shots.set(s.id, { shot: s, file: f });
    // Master take (owner 2026-11-27): `take: [id0, id1, ...]` on the master shot automatically covers every follower id
    if (Array.isArray(s.take) && s.take.length > 1 && s.stage) {
      for (const fid of s.take.slice(1)) {
        const ft = byId[fid];
        if (!ft) { log(`! ${f}: take ${s.id} names unknown shot ${fid}`); errors++; continue; }
        const fn = partOf(ft); fileParts.add(fn);
        const FG = get(fn); FG.files.add(f);
        const fprev = FG.shots.get(fid);
        if (fprev) {
          if (fprev.shot.takeOf === s.id && !fprev.shot.stage) continue; // follower stub already kept
          log(`! part ${fn}: ${fid} covered by take ${s.id} (${f}) and also planned in ${fprev.file} — keep one`); errors++; continue;
        }
        FG.shots.set(fid, { shot: { id: fid, takeOf: s.id, _autoTakeStub: true }, file: f });
      }
    }
  }
  // part-level fields go to the fragment's own part (P.part) or the part of its first shot
  const n = Number(P.part) || [...fileParts][0];
  if (!n) continue;
  const G = get(n); G.files.add(f);
  for (const [k, v] of Object.entries(P.scenes || {})) {
    if (G.scenes[k] && JSON.stringify(G.scenes[k]) !== JSON.stringify(v)) log(`  part ${n}: scene ${k} set by two files — ${f} wins for: ${Object.keys(v).join(", ")}`);
    G.scenes[k] = { ...(G.scenes[k] || {}), ...v };
  }
  Object.assign(G.diagram_art, P.diagram_art || {});
  for (const c of P.music_cues || []) if (!G.music_cues.some((x) => JSON.stringify(x) === JSON.stringify(c))) G.music_cues.push(c);
  if (P.portrait) G.portrait = P.portrait;
  if (P.note) G.notes.push(`${f}: ${P.note}`);
}

const bak = ensureDir(path.join(pdir, "_bak"));
for (const n of Object.keys(parts).map(Number).sort((a, b) => a - b)) {
  if (only && !only.has(n)) continue;
  const G = parts[n];
  const shots = [...G.shots.values()].map((x) => { const { _autoTakeStub, ...clean } = x.shot; return clean; }).sort((a, b) => order.get(a.id) - order.get(b.id));
  const want = plan.shots.filter((s) => partOf(s) === n && (!s.layout || s.layout === "full"));
  const missing = want.filter((s) => !G.shots.has(s.id)).map((s) => s.id);
  const out = { part: n, note: `joined by join-parts.mjs from ${[...G.files].join(", ")}`, notes: G.notes, shots, scenes: G.scenes, music_cues: G.music_cues, diagram_art: G.diagram_art };
  if (G.portrait) out.portrait = G.portrait;
  const name = `p${String(n).padStart(2, "0")}.json`;
  log(`part ${n}: ${shots.length}/${want.length} full shots from ${G.files.size} file(s)${missing.length ? ` — MISSING ${missing.length}: ${missing.slice(0, 12).join(" ")}${missing.length > 12 ? " …" : ""}` : ""}`);
  if (args.dry) continue;
  const dst = path.join(pdir, name);
  if (fs.existsSync(dst)) fs.copyFileSync(dst, path.join(bak, `${name.replace(".json", "")}.${Date.now()}.json`));
  writeJson(dst, out);
}
if (errors) { log(`${errors} error(s)`); process.exit(1); }
