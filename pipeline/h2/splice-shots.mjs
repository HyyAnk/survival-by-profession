#!/usr/bin/env node
// splice-shots.mjs — put re-staged shots back into the part files (H2-E029 re-fight pass, 2026-11-06).
// A fragment `{ part: N, shots: [...] }` (e.g. h2/parts/_refight_F07.json) replaces the shots with the SAME id in h2/parts/pNN.json;
// every other shot of the part stays as it is. A backup of each touched part file goes to h2/_engine/splice_<stamp>/.
// Ids not found in the part are reported (never appended), so a typo cannot add a stray shot.
//   node pipeline/h2/splice-shots.mjs <ep dir> <fragment.json> [more fragments…] [--dry]
import fs from "node:fs";
import path from "node:path";
import { compactJson } from "../lib/common.mjs";
const args = process.argv.slice(2), dry = args.includes("--dry");
const [dir, ...frags] = args.filter((a) => !a.startsWith("--"));
if (!dir || !frags.length) { console.error("usage: splice-shots.mjs <ep dir> <fragment.json>… [--dry]"); process.exit(2); }
const rj = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19), bak = path.join(dir, "h2", "_engine", `splice_${stamp}`);
const parts = new Map(); // part file → json
let bad = 0;
for (const f of frags) {
  const fp = path.isAbsolute(f) ? f : fs.existsSync(f) ? f : path.join(dir, f);
  const F = rj(fp), n = F.part;
  if (!n) { console.error(`${f}: no "part"`); bad++; continue; }
  const pf = path.join(dir, "h2", "parts", `p${String(n).padStart(2, "0")}.json`);
  if (!parts.has(pf)) parts.set(pf, rj(pf));
  const P = parts.get(pf);
  let done = 0;
  for (const s of F.shots || []) {
    const i = P.shots.findIndex((x) => x.id === s.id);
    if (i < 0) { console.error(`  ! ${path.basename(f)}: ${s.id} is not in ${path.basename(pf)} — skipped`); bad++; continue; }
    P.shots[i] = s; done++;
  }
  console.log(`${path.basename(f)} → ${path.basename(pf)}: ${done} shot(s)`);
}
if (dry) { console.log("--dry: nothing written"); process.exit(bad ? 1 : 0); }
fs.mkdirSync(bak, { recursive: true });
for (const [pf, P] of parts) { fs.copyFileSync(pf, path.join(bak, path.basename(pf))); fs.writeFileSync(pf, compactJson(P) + "\n"); }
console.log(`written ${parts.size} part file(s); backups in ${path.relative(dir, bak)}`);
process.exit(bad ? 1 : 0);
