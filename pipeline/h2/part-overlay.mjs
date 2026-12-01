// part-overlay — the part files' CURRENT stages over shots.json, in memory, for the --check gates (fight-read, carry, pop-check),
// plus an optional fragment laid on LAST (token pass 4, 2026-12-01).
//
// Fight / fix agents write h2/parts/_fight_<ID>.json (join-parts.mjs splices it into pNN.json later). part-gates --file used to skip
// fight-read, carry and pop-check on such a fragment ("part file only"), so 22 fight agents reported clean and H2-E040 then showed
// 483 POPIN + 65 VANISH after the join. `--with <fragment>` makes those three gates read the fragment as if it were already joined,
// and report only the fragment's own shots (other agents' shots in the same part are not its problem).
import fs from "node:fs";
import path from "node:path";
import { expandTakes } from "./takes.mjs";

const readDoc = (p) => { const d = JSON.parse(fs.readFileSync(p, "utf8")); return Array.isArray(d) ? { shots: d } : d; };

// the `--with <file>` argument (relative to the episode dir or absolute) → { file, doc } | null
export function withArg(dir, argv = process.argv.slice(2)) {
  const i = argv.indexOf("--with");
  if (i < 0 || argv[i + 1] == null) return null;
  const f = argv[i + 1], p = path.isAbsolute(f) ? f : path.join(dir, f);
  if (!fs.existsSync(p)) { console.error(`--with: no ${f}`); process.exit(2); }
  return { file: f, doc: readDoc(p) };
}

// the part docs in the order they are laid over shots.json: h2/parts/pNN.json, then the fragment (wins on shared ids)
export function overlayDocs(dir, frag, partsDir = path.join(dir, "h2", "parts")) {
  const docs = Object.fromEntries(fs.readdirSync(partsDir).filter((f) => /^p\d+\.json$/.test(f)).map((f) => [f, readDoc(path.join(partsDir, f))]));
  if (frag) docs[`~with:${frag.file}`] = frag.doc; // object keys keep insertion order: the fragment is applied last
  return docs;
}

// lay docs over plan (shots.json) in place; `copy` = deep-copy stages (fuse / carry below must never write into the part files)
export function applyOverlay(plan, docs, { copy = false } = {}) {
  const byId = Object.fromEntries(plan.shots.map((t) => [t.id, t]));
  for (const P of Object.values(docs)) for (const q of expandTakes(P.shots || [], byId)) {
    const t = byId[q.id]; if (!t) continue;
    if (q.stage !== undefined) t.stage = copy ? JSON.parse(JSON.stringify(q.stage)) : q.stage;
    if (q.cut !== undefined) t.cut = q.cut; else delete t.cut;
  }
  return byId;
}

// the shot ids a fragment covers (take members included) — the gates report only these when --with is given
export function fragmentIds(plan, frag) {
  if (!frag) return null;
  const byId = Object.fromEntries(plan.shots.map((t) => [t.id, t]));
  const ids = new Set();
  for (const s of frag.doc.shots || []) {
    if (!s || !s.id) continue;
    ids.add(s.id);
    if (Array.isArray(s.take)) for (const id of s.take) ids.add(id);
    if (s.takeOf) ids.add(s.takeOf);
  }
  for (const q of expandTakes(frag.doc.shots || [], byId)) if (q && q.id) ids.add(q.id);
  return ids;
}
