#!/usr/bin/env node
// H2 — the dead charge at a run (owner 2026-11-24, H2-E018 27:50: "the zombies move far too slowly"). Reads fight-read's SLOW lines
// (speed measured on the drawn frames, each step over the figure's own height there) and fixes the part files:
//   · a RUN / SPRINT / LUNGE / CHARGE go under 1.6 heights / s → its `dur` shrinks to reach ≈ 2.4 heights / s (same start, same
//     end spot: it arrives sooner and the steps after it keep their times);
//   · a CREEP (a shamble / walk go of ≥ 0.8 s at under 0.25 heights / s) → a short lunge (0.45 s) to the same spot, then a `struggle`
//     (it strains forward, swaying) for the rest of the old duration — the dead one keeps pressing instead of drifting in slow motion.
//   node pipeline/h2/unslow.mjs <ep dir> [--parts 1,6 | --part N | --file h2/parts/<f>.json] [--write] [--json out]
//   (no --write = the list only; backups h2/parts/_bak_unslow_pNN.json / _bak_unslow_<file>; --file: a fragment or any part-format file,
//   checked laid over the parts like fight-read --with, only that file written)
// Then: h2-merge (fight-read / carry / reach / tempo gates), look at the fights.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { compactJson } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--") && !/\.json$/.test(a) && !/^[\d,]+$/.test(a)) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const FILE = opt("file"), FKEY = "~file", fabs = FILE && (path.isAbsolute(FILE) ? FILE : path.join(dir, FILE));
const write = args.includes("--write"), only = FILE ? null : (opt("parts") || opt("part")) ? new Set((opt("parts") || opt("part")).split(",").map(Number)) : null;
const here = path.dirname(fileURLToPath(import.meta.url)), jf = path.join(dir, "h2", "_slow.json");
const r = spawnSync(process.execPath, [path.join(here, "fight-read.mjs"), dir, "--check", "--report", "--json", jf, ...(FILE ? ["--with", FILE] : only ? ["--part", [...only][0]] : [])], { encoding: "utf8", maxBuffer: 1 << 26 });
if (!fs.existsSync(jf)) { console.error(r.stderr || "fight-read failed"); process.exit(1); }
const rows = JSON.parse(fs.readFileSync(jf, "utf8")).filter((o) => o.code === "SLOW"); fs.rmSync(jf, { force: true });
const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")), start = Object.fromEntries(plan.shots.map((s) => [s.id, s.start]));
const durOf = Object.fromEntries(plan.shots.map((s) => [s.id, (s.end ?? 0) - (s.start ?? 0)])); // a row inside a fused take names its own shot: t - start = that shot's clock
const pdir = path.join(dir, "h2", "parts"), files = {}, n = { run: 0, creep: 0 };
const shotsOf = (P) => (Array.isArray(P) ? P : P.shots || []);
if (FILE) files[FKEY] = JSON.parse(fs.readFileSync(fabs, "utf8"));
const fileOf = FILE ? (id) => (shotsOf(files[FKEY]).some((s) => s && s.id === id) ? FKEY : null) : (id) => { for (const f of fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f))) { if (only && !only.has(+f.match(/\d+/)[0])) continue; const P = files[f] || (files[f] = JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8"))); if (P.shots.some((s) => s.id === id)) return f; } return null; };
for (const o of rows) {
  const f = fileOf(o.id); if (!f) continue;
  const s = shotsOf(files[f]).find((x) => x.id === o.id), A = s && s.stage && (s.stage.actors || []).find((a) => (a.key || a.who) === o.who); if (!A) continue;
  const tl = +(o.t - (start[o.id] ?? 0)).toFixed(3); if (tl < -0.02 || (durOf[o.id] > 0 && tl > durOf[o.id] + 0.02)) continue; // never past the shot (H2-E043 pass D)
  const q = (A.do || []).find((x) => x.go && typeof x.t === "number" && Math.abs(x.t - tl) < 0.02); if (!q) continue;
  const m = /at ([\d.]+) x its height/.exec(o.msg) || /\(([\d.]+) x its height/.exec(o.msg), v = m ? +m[1] : 0, du = q.go.dur || 0.6;
  if (/creeps/.test(o.msg)) {
    const lead = 0.45; q.go = { ...q.go, gait: "lunge", dur: lead };
    if (du - lead > 0.3 && !(durOf[o.id] > 0 && q.t + lead >= durOf[o.id])) A.do.push({ t: +(q.t + lead).toFixed(2), struggle: { dur: +(du - lead).toFixed(2), amp: 0, lean: 10, rate: 1.4 } });
    n.creep++; console.log(`${o.id.padEnd(14)} ${o.who.padEnd(8)} creep → lunge 0.45 s + snap`);
  } else if (v > 0.05) {
    const nd = Math.max(0.25, +(du * v / 2.4).toFixed(2)); q.go = { ...q.go, dur: nd };
    // it arrives sooner: the time saved is spent pressing in place (it strains forward, swaying), never standing idle beside the living
    if (du - nd > 0.35 && !(durOf[o.id] > 0 && q.t + nd >= durOf[o.id])) A.do.push({ t: +(q.t + nd).toFixed(2), struggle: { dur: +(du - nd).toFixed(2), amp: 0, lean: 10, rate: 1.4 } });
    n.run++; console.log(`${o.id.padEnd(14)} ${o.who.padEnd(8)} ${q.go.gait} ${du}s → ${nd}s (${v} → 2.4 x height / s)`);
  }
  A.do.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
}
if (write) for (const [f, P] of Object.entries(files)) {
  const fp = f === FKEY ? fabs : path.join(pdir, f), bak = path.join(path.dirname(fp), `_bak_unslow_${path.basename(fp)}`); if (!fs.existsSync(bak)) fs.copyFileSync(fp, bak);
  fs.writeFileSync(fp, compactJson(P) + "\n");
}
console.log(`unslow: ${n.run} slow run(s), ${n.creep} creep(s)${write ? " fixed (part files written)" : " (dry run: --write to apply)"}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify({ found: rows.length, fixed: n.run + n.creep }, null, 1));
console.log(`unslow · ${FILE || (only ? `part${only.size > 1 ? "s" : ""} ${[...only].join(",")}` : "all parts")} · fixed ${n.run + n.creep} / found ${rows.length} (left: ${rows.length - n.run - n.creep})`);
