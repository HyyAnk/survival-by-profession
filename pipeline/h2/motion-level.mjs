// H2 — the motion-level registry (channel/h2/motion_levels.txt, 2026-11-24 infra pass).
// Two sessions working at once both took "max + 1" (44, 2026-11-23); this is the one place a level number comes from.
//   node pipeline/h2/motion-level.mjs                      # the current (highest) level + the last few lines
//   node pipeline/h2/motion-level.mjs reserve "<pass>" [--guide <file>] [--date YYYY-MM-DD]
//        → the next free number across THIS checkout, every local branch (git show <branch>:channel/h2/motion_levels.txt)
//          and the machine-wide reservations (~/.cache/sbp/motion_reserve.json); appends the line here + records the reservation
//   node pipeline/h2/motion-level.mjs check                # exit 1 on a number used twice here; warns when another local branch
//                                                          # uses one of these numbers for a different pass (run by h2-bundle)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const REG_REL = "channel/h2/motion_levels.txt";
export const REG = path.join(ROOT, REG_REL);
const RESERVE = path.join(os.homedir(), ".cache", "sbp", "motion_reserve.json");

export function parseRegistry(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const f = line.split("|").map((s) => s.trim());
    const n = Number(f[0]);
    if (!Number.isInteger(n)) continue;
    rows.push({ n, date: f[1] || "", what: f[2] || "", doc: f[3] || "", line });
  }
  return rows;
}

export function readRegistry(file = REG) {
  return fs.existsSync(file) ? parseRegistry(fs.readFileSync(file, "utf8")) : [];
}

// the level h2-init writes into a new cast.json
export function currentMotion(file = REG) {
  const rows = readRegistry(file);
  if (!rows.length) throw new Error(`motion-level: ${REG_REL} is missing or empty`);
  return Math.max(...rows.map((r) => r.n));
}

const git = (...a) => spawnSync("git", a, { cwd: ROOT, encoding: "utf8" });
function branchRegistries() {
  const out = [];
  const refs = git("for-each-ref", "--format=%(refname:short)", "refs/heads");
  if (refs.status !== 0) return out;
  const head = git("symbolic-ref", "--quiet", "--short", "HEAD").stdout.trim(); // this checkout's own branch = the file itself
  for (const b of refs.stdout.split(/\r?\n/).filter(Boolean)) {
    if (b === head) continue;
    const r = git("show", `${b}:${REG_REL}`);
    if (r.status === 0) out.push({ branch: b, rows: parseRegistry(r.stdout) });
  }
  return out;
}
const readReserve = () => { try { return JSON.parse(fs.readFileSync(RESERVE, "utf8")); } catch { return { levels: [] }; } };
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function check() {
  const rows = readRegistry();
  let bad = 0;
  const seen = new Map();
  for (const r of rows) {
    if (seen.has(r.n)) { console.error(`STOP motion-level: ${r.n} is used twice in ${REG_REL}:\n  ${seen.get(r.n).line}\n  ${r.line}\n  → renumber one pass (motion-level.mjs reserve) and move its S.m<n> checks + guide text with it`); bad++; }
    else seen.set(r.n, r);
  }
  for (const { branch, rows: br } of branchRegistries()) {
    for (const o of br) {
      const mine = seen.get(o.n);
      if (mine && norm(mine.what) !== norm(o.what)) console.warn(`! motion-level: ${o.n} on branch ${branch} = "${o.what}", here = "${mine.what}" — one of them must renumber before they merge`);
    }
  }
  for (const r of readReserve().levels || []) {
    const mine = seen.get(r.n);
    if (mine && norm(mine.what) !== norm(r.what)) console.warn(`! motion-level: ${r.n} is reserved on this machine for "${r.what}" (${r.at}), here = "${mine.what}"`);
  }
  if (!bad) console.log(`motion-level: OK (${rows.length} levels, current ${currentMotion()})`);
  return bad ? 1 : 0;
}

function reserve(what, guide, date) {
  if (!what) { console.error('usage: motion-level.mjs reserve "<pass name>" [--guide <file>]'); return 1; }
  const used = new Set(readRegistry().map((r) => r.n));
  for (const { rows } of branchRegistries()) rows.forEach((r) => used.add(r.n));
  const res = readReserve();
  (res.levels || []).forEach((r) => used.add(r.n));
  const n = Math.max(0, ...used) + 1;
  const day = date || new Date().toISOString().slice(0, 10);
  const line = `${n} | ${day} | ${what} | ${guide || "(guide)"}`;
  const cur = fs.readFileSync(REG, "utf8");
  fs.writeFileSync(REG, cur.replace(/\n*$/, "\n") + line + "\n", "utf8");
  res.levels = [...(res.levels || []), { n, what, at: new Date().toISOString(), checkout: ROOT }];
  fs.mkdirSync(path.dirname(RESERVE), { recursive: true });
  fs.writeFileSync(RESERVE, JSON.stringify(res, null, 2), "utf8");
  console.log(`motion ${n} reserved for "${what}" → ${REG_REL} (commit it with the pass). The engine flag S.m${n} exists already.`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...rest] = process.argv.slice(2);
  const opt = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : undefined; };
  if (cmd === "check") process.exit(check());
  else if (cmd === "reserve") process.exit(reserve(rest.find((a, i) => !a.startsWith("--") && !(i > 0 && rest[i - 1].startsWith("--"))), opt("--guide"), opt("--date")));
  else {
    const rows = readRegistry();
    console.log(`current motion level: ${currentMotion()} (h2-init writes it)`);
    rows.slice(-5).forEach((r) => console.log("  " + r.line));
  }
}
