#!/usr/bin/env node
// engine-gaps — every ENGINE GAP of an episode in one list, so the engine work of a build is done in ONE batched opt-in pass instead of
// one pass per gap found late (owner 2026-12-03: engine additions during a build are needed; the cost was the re-plan / re-review /
// look-fix rounds when gaps surfaced after planning — H2-E041 review_notes).
// Two sources:
//   1. h2/engine_gaps.md — the pre-plan scan (pipeline/h2/GAP_SCAN_BRIEF.md: after the voice, before any part is planned)
//   2. `gap: "<what is missing>"` on shots in h2/parts/pNN.json and the fight fragments h2/parts/_fight_*.json — a planner / fight /
//      review agent that hits a gap stages the closest stand-in, marks the shot and goes on (never stops the part for it)
//   node pipeline/h2/engine-gaps.mjs <ep dir> [--json out.json]
// Prints the pre-scan's open items and the marked shots grouped by their gap text. Read-only. After the engine pass (branch /
// worktree, opt-in fields only, regress identical — docs/engine-architecture.md §3) only the marked shots are redone: drop `gap`
// when the shot uses the new feature, and tick the item in h2/engine_gaps.md.
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const dir = argv.find((a) => !a.startsWith("--"));
if (!dir || !fs.existsSync(path.join(dir, "h2"))) { console.error("usage: node pipeline/h2/engine-gaps.mjs <ep dir> [--json out.json]"); process.exit(2); }
const pdir = path.join(dir, "h2", "parts");

// 1. pre-plan scan: markdown checklist lines "- [ ] …" open, "- [x] …" done
const md = path.join(dir, "h2", "engine_gaps.md");
const scan = { open: [], done: 0 };
if (fs.existsSync(md)) for (const l of fs.readFileSync(md, "utf8").split(/\r?\n/)) {
  const m = /^\s*[-*]\s*\[( |x|X)\]\s*(.+)$/.exec(l); if (!m) continue;
  if (m[1] === " ") scan.open.push(m[2].trim()); else scan.done++;
}

// 2. marked shots (parts + fight fragments; never the _bak* backups)
const marked = [];
const files = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter((f) => /^(p\d+|_fight_.+)\.json$/.test(f)).sort() : [];
for (const f of files) {
  let P; try { P = JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8")); } catch { continue; }
  for (const s of P.shots || []) if (s && s.gap) marked.push({ file: f, id: s.id, gap: String(s.gap) });
}
const groups = {};
for (const m of marked) (groups[m.gap.toLowerCase().replace(/\s+/g, " ").slice(0, 80)] ||= []).push(m);

console.log(`engine gaps · ${path.basename(path.resolve(dir))}`);
console.log(fs.existsSync(md) ? `pre-plan scan h2/engine_gaps.md: ${scan.open.length} open, ${scan.done} done` : "pre-plan scan: none yet (h2/engine_gaps.md — GAP_SCAN_BRIEF.md, after the voice, before planning)");
for (const o of scan.open) console.log(`  [ ] ${o.slice(0, 200)}`);
console.log(`marked shots: ${marked.length} in ${Object.keys(groups).length} gap(s)`);
for (const [g, list] of Object.entries(groups).sort((a, b) => b[1].length - a[1].length))
  console.log(`  ${list.length}× ${list[0].gap.slice(0, 160)}\n      ${list.map((m) => `${m.id} (${m.file})`).join(", ").slice(0, 400)}`);
if (!scan.open.length && !marked.length) console.log("nothing open — no engine pass needed for this episode");
const ji = argv.indexOf("--json");
if (ji >= 0 && argv[ji + 1]) fs.writeFileSync(argv[ji + 1], JSON.stringify({ scan, marked }, null, 1));
