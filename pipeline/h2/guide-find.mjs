#!/usr/bin/env node
// guide-find — print the guide text that documents an engine name or a topic, instead of grepping / sed-ing the big modules
// (token pass 2026-12-01: agents spent ~4M tokens of shell output poking in set-pieces.md 389 KB, cast-items.md 196 KB,
// fights-combat.md, H2_SHOT_GUIDE.md and ENGINE_INDEX.md).
//
//   node pipeline/h2/guide-find.mjs <name> [<name> …] [--lines 40] [--all]
//   node pipeline/h2/guide-find.mjs --topic "cold open"            a section heading (case-insensitive words)
//
// For each name: the section that mentions it most as code (`name`, "name") — its heading, file:line and the paragraphs that
// mention it (≤ --lines lines) — then "also:" the other sections that mention it (file:line heading), so a second look is one
// Read with offset/limit. --all prints the paragraphs of every section that mentions it (capped by --lines each).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] != null ? argv[i + 1] : d; };
const MAXL = Math.max(8, Number(opt("--lines", 40)) || 40);
const ALL = argv.includes("--all");
const topic = opt("--topic", null);
const names = argv.filter((a, i) => !a.startsWith("--") && !["--lines", "--topic"].includes(argv[i - 1]));
if (!names.length && !topic) {
  console.error('usage: guide-find.mjs <name> [<name> …] [--lines 40] [--all]   |   guide-find.mjs --topic "words"');
  process.exit(2);
}

const files = [path.join(HERE, "H2_SHOT_GUIDE.md"),
  ...fs.readdirSync(path.join(HERE, "guide")).filter((f) => f.endsWith(".md")).sort().map((f) => path.join(HERE, "guide", f)),
  path.join(ROOT, "docs", "fight-rules.md"), path.join(ROOT, "docs", "h2-engine-passes.md")].filter((f) => fs.existsSync(f));
const relOf = (f) => path.relative(ROOT, f).replace(/\\/g, "/");

// sections: every #..#### heading starts one; a section keeps its lines and paragraphs
const sections = [];
for (const f of files) {
  const lines = fs.readFileSync(f, "utf8").split("\n");
  let cur = { file: relOf(f), heading: "(top)", line: 1, lines: [] };
  lines.forEach((l, i) => {
    if (/^#{1,4} /.test(l)) { sections.push(cur); cur = { file: relOf(f), heading: l.replace(/^#+\s*/, ""), line: i + 1, lines: [] }; }
    cur.lines.push({ n: i + 1, t: l });
  });
  sections.push(cur);
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const paragraphs = (sec, test) => {
  // contiguous non-empty runs (a list item and its continuation lines stay together) that pass test
  const out = []; let run = [];
  const flush = () => { if (run.length && run.some((x) => test(x.t))) out.push(run); run = []; };
  for (const x of sec.lines) { if (!x.t.trim() || /^#{1,4} /.test(x.t)) flush(); else if (/^\s*[-*|] /.test(x.t) && run.length && !/^\s*\|/.test(run[run.length - 1].t)) { flush(); run.push(x); } else run.push(x); }
  flush();
  return out;
};
const printPars = (pars, budget) => {
  let used = 0;
  for (const p of pars) {
    if (used >= budget) { console.log(`    … more in this section`); break; }
    for (const x of p.slice(0, budget - used)) { console.log(`${String(x.n).padStart(5)}  ${x.t.length > 300 ? x.t.slice(0, 300) + " …" : x.t}`); used++; }
    console.log("");
  }
};

if (topic) {
  const words = topic.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = sections.filter((s) => words.every((w) => s.heading.toLowerCase().includes(w)));
  if (!hits.length) { console.log(`no section heading contains: ${words.join(" + ")}`); process.exit(1); }
  for (const s of hits) console.log(`${s.file}:${s.line}  ${s.heading}  (${s.lines.length} lines — Read offset ${s.line} limit ${s.lines.length})`);
  process.exit(0);
}

let missing = 0;
for (const name of names) {
  const code = new RegExp("(`[^`]*\\b" + esc(name) + "\\b[^`]*`|\"" + esc(name) + "\")");
  const plain = new RegExp("\\b" + esc(name) + "\\b");
  const scored = sections.map((s) => {
    let c = 0, p = 0;
    for (const x of s.lines) { if (code.test(x.t)) c++; else if (plain.test(x.t)) p++; }
    const head = plain.test(s.heading) ? 3 : 0;
    return { s, score: c * 2 + p + head, c, p };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.s.file.localeCompare(b.s.file));
  console.log(`=== ${name}`);
  if (!scored.length) { console.log("  not in the guide — the name says what it is; check it in the preview (ENGINE_INDEX \"not in the guide\")\n"); missing++; continue; }
  const shown = ALL ? scored : scored.slice(0, 1);
  for (const { s } of shown) {
    console.log(`--- ${s.file}:${s.line}  ${s.heading}`);
    let pars = paragraphs(s, (t) => plain.test(t));
    if (!pars.length) pars = [s.lines.filter((x) => !/^#{1,4} /.test(x.t))]; // named only in the heading: the section's opening
    printPars(pars, MAXL);
  }
  const rest = scored.slice(shown.length);
  if (rest.length) {
    console.log(`  also: ${rest.slice(0, 8).map(({ s }) => `${s.file}:${s.line} "${s.heading.slice(0, 60)}"`).join(" · ")}${rest.length > 8 ? ` · … ${rest.length - 8} more (--all)` : ""}`);
  }
  console.log("");
}
process.exit(missing === names.length ? 1 : 0);
