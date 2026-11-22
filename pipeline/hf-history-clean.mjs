// HyperFrames keeps a blob of every file version per project (Studio undo) under ~/.cache/hyperframes/history and only
// prunes histories whose project folder is gone and unused for 14 days, so a live episode's history never shrinks
// (65 GB on 2026-10-20). This drops every history that has not been used for --days days (default 2, owner 2026-10-23).
//   node pipeline/hf-history-clean.mjs [--days 2] [--dry]
// "Used" = the newest modification time of the history folder's own files (log, stat, project, blobs). A history whose
// project is locked right now (`<project>/.hyperframes/lock` touched inside the window) is always kept. Runs daily from the
// Windows task "SBP HyperFrames history cleanup"; each run appends one line to history-clean.log next to the history folder.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const DAYS = Number(opt("--days", 2)), DRY = argv.includes("--dry");
const ROOT = path.resolve(process.env.HYPERFRAMES_HISTORY_ROOT || path.join(os.homedir(), ".cache", "hyperframes", "history"));
const LOG = path.join(path.dirname(ROOT), "history-clean.log");
const cutoff = Date.now() - DAYS * 86400e3;

const mtime = (p) => { try { return fs.statSync(p).mtimeMs; } catch { return 0; } };
const size = (p) => { let s = 0; for (const f of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, f.name); s += f.isDirectory() ? size(q) : fs.statSync(q).size; } return s; };
const lastUsed = (h) => Math.max(mtime(h), ...fs.readdirSync(h).map((f) => mtime(path.join(h, f))));

if (!fs.existsSync(ROOT)) { console.log(`no history folder at ${ROOT}`); process.exit(0); }
let freed = 0, n = 0, kept = 0;
const rows = [];
for (const id of fs.readdirSync(ROOT)) {
  const h = path.join(ROOT, id);
  if (!/^[0-9a-f-]{36}$/.test(id) || !fs.statSync(h).isDirectory()) continue;
  let dir = "";
  try { dir = JSON.parse(fs.readFileSync(path.join(h, "project.json"), "utf8")).dir || ""; } catch {}
  const used = lastUsed(h), locked = dir && mtime(path.join(dir, ".hyperframes", "lock")) > cutoff;
  if (used > cutoff || locked) { kept++; continue; }
  const s = size(h);
  rows.push(`${id} ${(s / 1e9).toFixed(2)} GB  unused ${((Date.now() - used) / 86400e3).toFixed(1)} d  ${dir}`);
  if (!DRY) { try { fs.rmSync(h, { recursive: true, force: true }); } catch (e) { rows.push(`  ! ${e.message}`); continue; } }
  freed += s; n++;
}
const line = `${new Date().toISOString()} ${DRY ? "DRY " : ""}removed ${n} histories unused > ${DAYS} d (${(freed / 1e9).toFixed(1)} GB), kept ${kept}`;
console.log(rows.join("\n") + (rows.length ? "\n" : "") + line);
if (!DRY) fs.appendFileSync(LOG, line + "\n");
