#!/usr/bin/env node
// H2 — repair stacked auto SFX in an episode's shots.json WITHOUT a full h2-merge (2026-11-30, H2-E040 32:09).
// Before auto-sfx.mjs, every h2-merge pushed the slow-motion whoosh / notice sting again onto part shots without their own `sfx`
// (E037 / E039 / E040: 15–27 copies of one cue = one sting 20+ dB too loud, a clipped segment stem). For an episode already
// rendered, a full re-merge would also re-run fuse / carry / gates on today's code; this only swaps each shot's auto cues for the
// ones the fixed merge makes from the SAME part-file stage (same expandTakes path as merge.mjs). Planner cues are untouched.
//   node pipeline/h2/auto-sfx-repair.mjs <EP | dir>            dry run: what would change
//   node pipeline/h2/auto-sfx-repair.mjs <EP | dir> --write    write shots.json (a copy is kept as shots.json.bak-autosfx)
// Then: node pipeline/run.mjs build <EP>  →  node pipeline/run.mjs patch <EP> --audio-only (picture kept, sound re-mixed).
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log } from "../lib/common.mjs";
import { expandTakes } from "./takes.mjs";
import { isAutoSfx, stripAutoSfx, addAutoSfx, stackedSfx } from "./auto-sfx.mjs";

const args = parseArgs();
if (!args._[0]) { console.error("usage: auto-sfx-repair.mjs <EP | dir> [--write]"); process.exit(2); }
const dir = episodeDir(args._[0]);
const sp = path.join(dir, "shots.json"), pdir = path.join(dir, "h2", "parts");
const plan = readJson(sp);
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const fresh = new Map(); // shot id → the auto cues the fixed merge would make
for (const f of fs.existsSync(pdir) ? fs.readdirSync(pdir).filter((x) => /^p\d+\.json$/.test(x)).sort() : []) {
  for (const s of expandTakes(readJson(path.join(pdir, f)).shots || [], byId)) {
    const t = byId[s.id];
    if (!t) continue;
    const probe = { stage: s.stage !== undefined ? s.stage : t.stage, sfx: [] };
    addAutoSfx(probe);
    fresh.set(s.id, probe.sfx);
  }
}
let changed = 0, removed = 0, stacksLeft = 0;
for (const t of plan.shots) {
  const old = (t.sfx || []).filter(isAutoSfx);
  if (!fresh.has(t.id)) { if (old.length) log(`  ? ${t.id}: ${old.length} auto cue(s) but the shot is in no part file — left as is`); continue; }
  const now = fresh.get(t.id);
  const key = (a) => a.map((c) => `${c.name}@${c.at}`).sort().join("|");
  if (key(old) === key(now)) continue;
  changed++; removed += old.length - now.length;
  const names = [...new Set(old.map((c) => c.name))].map((nm) => `${nm} ${old.filter((c) => c.name === nm).length}→${now.filter((c) => c.name === nm).length}`).join(", ");
  log(`  ${t.id} (${Math.floor(t.start / 60)}:${String(Math.floor(t.start % 60)).padStart(2, "0")}): ${names}`);
  stripAutoSfx(t);
  if (now.length) (t.sfx ||= []).push(...now);
  else if (Array.isArray(t.sfx) && !t.sfx.length) delete t.sfx;
}
for (const t of plan.shots) for (const e of stackedSfx(t)) { stacksLeft++; log(`  ! still stacked (planner cue): ${t.id} ${e.name} ×${e.n} at ${e.at}s`); }
log(`auto-sfx-repair ${path.basename(dir)}: ${changed} shot(s) to fix, ${removed} stacked auto cue(s) to drop${stacksLeft ? `, ${stacksLeft} planner stack(s) left` : ""}${args.write ? "" : " (dry run — pass --write)"}`);
if (args.write && changed) {
  fs.copyFileSync(sp, sp + ".bak-autosfx");
  writeJson(sp, plan);
  log(`shots.json written (backup: shots.json.bak-autosfx) → node pipeline/run.mjs build ${path.basename(dir)}, then patch --dry-run --audio-only (+ --ignore-global if the engine changed since the render)`);
}
