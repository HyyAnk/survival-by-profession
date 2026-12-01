#!/usr/bin/env node
// json-compact — rewrite JSON files in the compact-pretty form of writeJson (token pass 4, 2026-12-01): small objects / arrays on
// one line, big ones broken one item per line. The data is unchanged (checked before each write); only whitespace moves.
// A shot that took ~1,500 lines in H2-E040 p01.json fits in a screen, so agents Read / Edit it directly.
//
//   node pipeline/h2/json-compact.mjs <file.json | dir> …   [--width 120] [--check]
//        a dir = its h2/parts/*.json (an episode dir) or its own *.json files; --check = only report what would change
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { compactJson } from "../lib/common.mjs";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] != null ? argv[i + 1] : d; };
const width = Number(opt("--width", 120)) || 120, check = argv.includes("--check");
const targets = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--width");
if (!targets.length) { console.error("usage: json-compact.mjs <file.json | episode dir | dir> … [--width 120] [--check]"); process.exit(2); }

const files = [];
for (const t of targets) {
  if (!fs.existsSync(t)) { console.error(`no ${t}`); process.exit(2); }
  if (fs.statSync(t).isDirectory()) {
    const d = fs.existsSync(path.join(t, "h2", "parts")) ? path.join(t, "h2", "parts") : t;
    for (const f of fs.readdirSync(d).filter((f) => f.endsWith(".json")).sort()) files.push(path.join(d, f));
  } else files.push(t);
}
let changed = 0, before = 0, after = 0;
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  let data;
  try { data = JSON.parse(src); } catch (e) { console.log(`skip ${f}: not JSON (${e.message})`); continue; }
  const out = compactJson(data, { width }) + "\n";
  if (!isDeepStrictEqual(JSON.parse(out), data)) { console.log(`skip ${f}: compact form differs from the data (bug — report it)`); continue; }
  const a = src.split("\n").length, b = out.split("\n").length;
  before += a; after += b;
  if (out === src) continue;
  changed++;
  if (!check) { fs.writeFileSync(`${f}.tmp`, out); fs.renameSync(`${f}.tmp`, f); }
  console.log(`${check ? "would compact" : "compacted"} ${f}: ${a} → ${b} lines, ${(src.length / 1024).toFixed(0)} → ${(out.length / 1024).toFixed(0)} KB`);
}
console.log(`${changed} of ${files.length} file(s) ${check ? "would change" : "changed"} · ${before} → ${after} lines`);
