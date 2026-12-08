#!/usr/bin/env node
// part-gates — every per-part QA gate in ONE call, printing only what is wrong (token pass 2026-12-01).
//
// Planners, reviewers and fight agents used to run 10–15 gates one by one (validate, threat-check, fight-tempo, fight-variety,
// fight-level, action-detail, reach-check, tired-check, fight-read, carry, director-check, the kit gates …): each call is one more
// agent turn that re-reads a 300k-token context. This runs the gates the part needs concurrently (≤ 4 workers, throttled like
// h2-merge) and prints one block per gate with problems, then one line for the clean / skipped ones.
//
//   node pipeline/h2/part-gates.mjs <ep dir> --part N                       part file h2/parts/pNN.json
//   node pipeline/h2/part-gates.mjs <ep dir> --file h2/parts/_fight_F05.json  a fragment (fight agents) or any part file
//        [--only a,b] [--skip a,b] [--max 15] [--workers N] [--all-warnings] [--list] [--fix]
//        [--strict] [--fix-all]
//   --fix: at most two fix rounds — the failing BLOCK rows' codes → the breakage fixers with --write on the same target (unpop POPIN/VANISH ·
//          unthrough THROUGH · unjig JITTER · unjump JUMP), one line each, then every active gate runs again (a fix can break a clean
//          one); a second round runs only for codes the first round brought in that no fixer has tried, then the usual output follows.
//   --fix-all: the old fixer set too (unread · unslow · unidle · untempo · unreach) — only on purpose: the blind A/B of 2026-12-08 found
//          them neutral or harmful to the picture (unreach's 0.2 s snap step, unidle's combat brace on a calm line).
//
// GATE LEAN (owner 2026-12-08, docs/gate-lean.md): the owner judged the fully gate-looped + reviewed fight only ~5–10 % better than the raw
// draft — not worth ≈ 25 % of the tokens. Two tiers now:
//   BLOCK  = picture breakage a viewer always sees: validate errors, pop-check, carry (POP/JUMP/STATE), cross-check, pose-pops, the kit gates,
//            fight-read FLIP / JITTER, any gate crash → exit 1, fix it.
//   ADVISE = taste / timing heuristics (threat-check, director-check, fight-read SLOW/SKATE/OVERLAP/RUSH/FIRE, action-detail, fight-tempo,
//            fight-level, fight-variety, reach-check, tired-check): printed as a short list with shot ids for the viewer look — NOT a fail,
//            never a fix loop. Fix one only when watching the shot shows a viewer would notice it.
//   --strict = the old behaviour (every gate blocks).
//
// Exit 1 when a BLOCK gate reports a problem or any gate crashes. A gate's own command (printed with its problems) shows the full detail.
// Gates are read-only; none writes the h2/*.json reports h2-merge keeps (no --json). text-fit, framing and foley read the merged
// shots.json, so they stay in h2-merge. Feature gates run only when the part uses the feature (gate-features.mjs, as h2-merge).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { gateFeatures } from "./gate-features.mjs";
import { castHasInjury } from "./injury-lib.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { requireVoice } from "./voice-first.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] != null ? argv[i + 1] : d; };
const flag = (k) => argv.includes(k);
const dir = argv.find((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--") && !["--list", "--all-warnings", "--fix", "--fix-all", "--strict", "--estimated-ok"].includes(argv[i - 1])));
const STRICT = flag("--strict");
const DO_FIX = flag("--fix") || flag("--fix-all");
const FIX_ALL = flag("--fix-all") || (STRICT && flag("--fix"));
// gate lean (owner 2026-12-08): advisory gates never fail the run; their listed codes still block (picture breakage, not taste)
const ADVISE = new Set(["threat-check", "director-check", "fight-read", "action-detail", "fight-tempo", "fight-level", "fight-variety", "reach-check", "tired-check"]);
const BLOCK_CODES = { "fight-read": ["FLIP", "JITTER"] };
const ADV_MAX = 4; // advice rows shown per gate (the gate's own command lists them all)
const isBlockRow = (gname, l) => (BLOCK_CODES[gname] || []).some((c) => new RegExp(`^(\\[[\\d:]+\\]\\s+)?${c}\\s`).test(l.trim()));
const PART = opt("--part");
let FILE = opt("--file");
const MAX = Math.max(3, Number(opt("--max", 15)) || 15);
const only = (opt("--only") || "").split(",").filter(Boolean);
const skip = (opt("--skip") || "").split(",").filter(Boolean);
let reachOwn = false; // set once the active gates are known

// name, script, args (rel = the part file path as given), feature switch, part-mode only, ok-regex for gates that exit 0 on problems
const GATES = [
  // validate runs reach-check itself unless --noreach: skip it there when the reach-check gate runs on its own (token pass 3, 2026-12-01)
  { name: "validate", script: "validate.mjs", args: (f) => ["--file", f, ...(reachOwn ? ["--noreach"] : [])], on: () => true },
  { name: "threat-check", script: "threat-check.mjs", args: (f) => ["--file", f], on: () => true },
  { name: "director-check", script: "director-check.mjs", args: (f) => ["--file", f], on: () => true },
  { name: "fight-read", script: "fight-read.mjs", args: (f, n) => ["--check", "--part", n, ...withFrag(f)], on: (x) => x.fight },
  { name: "action-detail", script: "action-detail.mjs", args: (f) => ["--file", f], on: (x) => x.fight },
  { name: "fight-tempo", script: "fight-tempo.mjs", args: (f) => ["--file", f], on: (x) => x.fight },
  { name: "fight-level", script: "fight-level.mjs", args: (f) => ["--file", f], on: (x) => x.fight },
  { name: "fight-variety", script: "fight-variety.mjs", args: (f) => ["--file", f], on: (x) => x.fight },
  { name: "reach-check", script: "reach-check.mjs", args: (f) => ["--file", f], on: (x) => x.fight },
  { name: "carry", script: "carry.mjs", args: (f, n) => ["--check", "--parts", n, ...withFrag(f)], on: () => true, ok: /^0 boundary problem/m },
  { name: "pop-check", script: "pop-check.mjs", args: (f, n) => ["--check", "--part", n, ...withFrag(f)], on: (x) => x.showHide },
  { name: "tired-check", script: "tired-check.mjs", args: (f) => ["--file", f], on: (x) => x.tired },
  { name: "pose-pops", script: "pose-pops.mjs", args: (f) => ["--file", f], on: (x) => x.lie },
  { name: "injury-check", script: "injury-check.mjs", args: (f) => ["--file", f], on: (x) => x.injury },
  { name: "cross-check", script: "cross-check.mjs", args: (f) => ["--file", f], on: (x) => x.cross, ok: /clean|no obstacles|no climbs/i },
  { name: "push-check", script: "push-check.mjs", args: (f) => ["--file", f], on: (x) => x.push },
  { name: "stealth-check", script: "stealth-check.mjs", args: (f) => ["--file", f], on: (x) => x.stealth },
  { name: "weather-check", script: "weather-check.mjs", args: (f) => ["--file", f], on: (x) => x.weather },
  { name: "dark-check", script: "dark-check.mjs", args: (f) => ["--file", f], on: (x) => x.dark },
  { name: "boat-check", script: "boat-check.mjs", args: (f) => ["--file", f], on: (x) => x.boat },
  { name: "board-check", script: "board-check.mjs", args: (f) => ["--file", f], on: (x) => x.board },
  { name: "saddle-check", script: "saddle-check.mjs", args: (f) => ["--file", f], on: (x) => x.saddle },
  { name: "lock-check", script: "lock-check.mjs", args: (f) => ["--file", f], on: (x) => x.lock },
  { name: "bound-check", script: "bound-check.mjs", args: (f) => ["--file", f], on: (x) => x.bound },
  { name: "fire-check", script: "fire-check.mjs", args: (f) => ["--file", f], on: (x) => x.fire },
];
// slowest first so the pool finishes sooner (fight-read ≈ 60 s, carry / pop-check / action-detail / threat-check 15–30 s)
const HEAVY = ["fight-read", "pop-check", "carry", "action-detail", "threat-check", "validate"];

if (flag("--list")) { for (const g of GATES) console.log(g.name.padEnd(15), g.partOnly ? "(--part only)" : ""); process.exit(0); }
if (!dir || (!PART && !FILE)) {
  console.error("usage: part-gates.mjs <ep dir> (--part N | --file h2/parts/<file>.json) [--only a,b] [--skip a,b] [--max 15] [--workers N] [--all-warnings] [--list] [--fix]");
  process.exit(2);
}
const pad2 = (n) => String(n).padStart(2, "0");
if (!FILE) FILE = `h2/parts/p${pad2(PART)}.json`;
const abs = path.isAbsolute(FILE) ? FILE : path.join(dir, FILE);
if (!fs.existsSync(abs)) { console.error(`part-gates: no ${FILE}`); process.exit(2); }
requireVoice(dir, "part-gates"); // voice first (owner 2026-12-03)
let doc;
try { doc = JSON.parse(fs.readFileSync(abs, "utf8")); } catch (e) { console.error(`part-gates: ${FILE} is not valid JSON — ${e.message}`); process.exit(1); }
const shots = Array.isArray(doc) ? doc : doc.shots || [];
const partNo = PART || (doc && doc.part != null ? String(doc.part) : (FILE.match(/[\\/]p(\d+)\.json$/) || [])[1]);
const isPartFile = /[\\/]p\d+\.json$/.test(FILE.replace(/\\/g, "/")) || (!opt("--file") && PART);
// a fragment without `part`: the story part of its first shot in shots.json
const partN = partNo != null ? String(Number(partNo)) : (() => { try { const ids = new Set(shots.map((s) => s && s.id)); const t = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")).shots.find((x) => ids.has(x.id)); return t && t.story_part != null ? String(t.story_part) : null; } catch { return null; } })();
// fight-read / carry / pop-check read every part file in memory: a fragment rides on top with --with (token pass 4, part-overlay.mjs) —
// before, --file skipped all three and fight agents reported clean on fights that popped hundreds of figures after the join
const withFrag = (f) => (isPartFile ? [] : ["--with", f]);

const readJson = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const cast = readJson(path.join(dir, "h2", "cast.json"), { characters: {} });
const stageBlob = shots.filter((s) => s && s.stage).map((s) => JSON.stringify(s.stage)).join("\n");
const feat = gateFeatures(stageBlob, Object.values(loadPlatesMeta(dir) || {}), castHasInjury(cast));

const skipped = [], partOnlySkipped = [];
const active = [];
for (const g of GATES) {
  if (only.length && !only.includes(g.name)) continue;
  if (skip.includes(g.name)) continue;
  if (!g.on(feat)) { skipped.push(g.name); continue; }
  if (g.partOnly && !isPartFile) { partOnlySkipped.push(g.name); continue; }
  active.push(g);
}
reachOwn = active.some((g) => g.name === "reach-check");
active.sort((a, b) => ((HEAVY.indexOf(a.name) + 1 || 99) - (HEAVY.indexOf(b.name) + 1 || 99)));

// workers: ≤ 4, 2 under < 4 GB free RAM or a live GPU lock, 1 under < 2 GB (as h2-merge)
const freeGb = os.freemem() / 1024 ** 3;
let gpuBusy = false;
try {
  const lockPath = process.env.SBP_GPU_LOCK_FILE || path.join(os.homedir(), ".cache", "sbp", "gpu.lock");
  if (fs.existsSync(lockPath)) { const lk = JSON.parse(fs.readFileSync(lockPath, "utf8")); if (lk && Number.isInteger(lk.pid)) { try { process.kill(lk.pid, 0); gpuBusy = true; } catch {} } }
} catch {}
const maxConc = freeGb < 2 ? 1 : freeGb < 4 || gpuBusy ? 2 : 4;
const CONC = Math.max(1, Math.min(4, maxConc, Number(opt("--workers")) || Number(process.env.SBP_QA_WORKERS) || maxConc));

const run = (g) => new Promise((resolve) => {
  const t0 = Date.now();
  const args = [path.join(HERE, g.script), dir, ...g.args(FILE, partN)];
  const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "", stderr = "";
  child.stdout.on("data", (d) => { stdout += d; });
  child.stderr.on("data", (d) => { stderr += d; });
  child.on("close", (status) => resolve({ g, status: status ?? 1, stdout, stderr, ms: Date.now() - t0 }));
  child.on("error", (err) => resolve({ g, status: 1, stdout, stderr: err.message, ms: Date.now() - t0 }));
});
const t0 = Date.now();
const results = [];
{
  const queue = active.slice();
  await Promise.all(Array.from({ length: Math.min(CONC, queue.length) }, async () => { while (queue.length) results.push(await run(queue.shift())); }));
}

const cmdOf = (g) => `node pipeline/h2/${g.script} <ep> ${g.args(FILE, partN).join(" ")}`;
const lines = (s) => (s || "").split(/\r?\n/).map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim());

// --fix (gate-fix pass 2026-12-03): the mechanical fixers run once, with --write, on the same target, then every active gate runs again.
// A row's code = its first ALL-CAPS token; only the codes of the gate that owns them are read.
const FIXERS = [
  // lean: true = fixes picture breakage (run by --fix); the rest invent motion to satisfy a taste gate (only --fix-all / --strict --fix)
  { name: "unpop", gate: "pop-check", codes: ["POPIN", "VANISH"], lean: true },
  { name: "unthrough", gate: "cross-check", codes: ["THROUGH"], lean: true },
  { name: "unread", gate: "fight-read", codes: ["FLIP"], passCodes: true, lean: true }, // FLIP blocks: dropping a stray turn is safe
  { name: "unread", gate: "fight-read", codes: ["OVERLAP", "SKATE", "RUSH"], passCodes: true },
  { name: "unslow", gate: "fight-read", codes: ["SLOW"] },
  { name: "unjig", gate: "fight-read", codes: ["JITTER"], lean: true },
  { name: "unidle", gate: "action-detail", codes: ["IDLE"] },
  // 2026-12-04 (step 3 of the build-cost review: the most-failed rows without a fixer in 12 days of part-gates runs)
  { name: "untempo", gate: "fight-tempo", codes: ["LATE", "START", "GAP"], passCodes: true },
  { name: "unreach", gate: "reach-check", codes: ["*"] }, // reach-check rows carry no ALL-CAPS code: runs whenever the gate fails
  { name: "unjump", gate: "carry", codes: ["JUMP"], lean: true },
].filter((F) => F.lean || FIX_ALL);
const fixLines = [];
if (DO_FIX) {
  const target = opt("--file") ? ["--file", FILE] : ["--part", partN];
  // gate name → the ALL-CAPS codes of its failing rows
  const codesNow = () => { const m = {}; for (const r of results) { if (!(r.status !== 0 || (r.g.ok && !r.g.ok.test(r.stdout)))) continue; const set = (m[r.g.name] = new Set());
    for (const l of lines(r.stdout)) {
      // summary lines name every code ("1 boundary problem(s) (POP / JUMP / …)", "[hh:mm:ss] carry …: POP 1 · SKIP 1") — never a trigger
      if (/boundary problem\(s\)|^\[\d|fight-read:|fight-tempo:/.test(l.trim()) && !/^\[[\d:]+\]\s+[A-Z_]{3,}\s/.test(l.trim())) continue;
      const c = l.trim().replace(/^\[[\d:]+\]\s+/, "").split(/\s+/).find((w) => /^[A-Z][A-Z_]{2,}$/.test(w)); if (c) set.add(c); } } return m; };
  const done = new Set(); // "fixer:CODE" already tried
  const fixRound = async (codes) => { let ran = 0;
    for (const F of FIXERS) {
      const have = codes[F.gate] || new Set(), want = F.codes[0] === "*" ? (codes[F.gate] && !done.has(`${F.name}:*`) ? ["*"] : []) : F.codes.filter((c) => have.has(c) && !done.has(`${F.name}:${c}`));
      if (!want.length) continue;
      for (const c of want) done.add(`${F.name}:${c}`);
      const script = path.join(HERE, `${F.name}.mjs`);
      if (!fs.existsSync(script)) { fixLines.push(`${F.name} · not installed yet (${want.join(", ")} left for hand)`); continue; }
      const res = await new Promise((resolve) => {
        const child = spawn(process.execPath, [script, dir, ...target, "--write", ...(F.passCodes ? ["--codes", want.join(",")] : [])], { stdio: ["ignore", "pipe", "pipe"] });
        let so = "", se = ""; child.stdout.on("data", (d) => { so += d; }); child.stderr.on("data", (d) => { se += d; });
        child.on("close", (status) => resolve({ status: status ?? 1, so, se })); child.on("error", (e) => resolve({ status: 1, so, se: e.message }));
      });
      const last = lines(res.so).pop() || ""; ran++;
      fixLines.push(res.status === 0 && last ? last : `${F.name} · CRASH (exit ${res.status}): ${lines(res.se).slice(-2).join(" | ") || last || "no output"}`);
    }
    return ran; };
  // re-run EVERY active gate once a fixer ran: a fix can break a gate that was clean (E037 F07 test: FLIP + RUSH appeared after
  // unslow / unthrough; unpop's crowd hand-off crashed drawHit) — one more gate round is cheaper than a broken file reaching h2-merge
  const rerun = async () => { const queue = results.map((r) => r.g), redo = [];
    await Promise.all(Array.from({ length: Math.min(CONC, queue.length) }, async () => { while (queue.length) redo.push(await run(queue.shift())); }));
    for (const r of redo) results.splice(results.findIndex((x) => x.g === r.g), 1, r); };
  // at most TWO rounds: the second only for codes a first-round fix brought in that a fixer has not tried yet — never a loop
  let rounds = 0;
  for (let round = 0; round < 2; round++) { if (!(await fixRound(codesNow()))) break; rounds++; await rerun(); }
  for (const l of fixLines) console.log(l);
  if (rounds) console.log(`(--fix: ${rounds} fix round(s); all ${results.length} active gate(s) re-run after each)`);
  // generator → JSON is one way (FIGHT_BRIEF step 5): re-running the fight generator rewrites the fragment and wipes these fixes
  const gm = rounds && opt("--file") ? /^_fight_(.+)\.json$/.exec(path.basename(FILE)) : null;
  if (gm && fs.existsSync(path.join(dir, "h2", "fights", `${gm[1]}_gen.mjs`)))
    console.log(`(--fix wrote ${path.basename(FILE)}: from now on edit THE JSON — fight-kit now refuses to re-run h2/fights/${gm[1]}_gen.mjs over it; a real re-block = node …_gen.mjs --reblock, then --fix again)`);
  else if (!fixLines.length) console.log("--fix: no failing row has a fixer");
}

const clean = [], bad = [];
for (const g of GATES) {
  const r = results.find((x) => x.g === g);
  if (!r) continue;
  const out = lines(r.stdout), err = lines(r.stderr);
  const crashed = r.status !== 0 && (r.status > 1 || /^s+ats/m.test(r.stderr));
  let problem = r.status !== 0 || (g.ok && !g.ok.test(r.stdout));
  let rows = out;
  if (g.name === "validate") {
    // validate: errors fail it; warnings are listed (capped) so the planner sees them without --verbose noise
    const warn = out.filter((l) => /^\s*!/.test(l));
    const sum = out.filter((l) => /\d+ errors? · \d+ warnings?/.test(l)).pop() || out[out.length - 1] || "";
    if (!problem && warn.length && !flag("--all-warnings")) { rows = [...warn.slice(0, Math.min(MAX, 10)), ...(warn.length > 10 ? [`… ${warn.length - 10} more warnings — run: %CMD% --verbose`] : []), sum]; problem = "warn"; }
    else if (problem) rows = [...out.filter((l) => /error|^\s*!/i.test(l)).slice(0, MAX - 1), sum];
    else if (warn.length) { rows = [...warn, sum]; problem = "warn"; }
  }
  if (!problem) { clean.push(`${g.name} ${(r.ms / 1000).toFixed(0)}s`); continue; }
  const isCrash = crashed || (r.status !== 0 && !out.length);
  // gate lean: an advisory gate is advice unless it crashed or a row carries one of its BLOCK codes
  let tier = problem === "warn" ? "warn" : "block";
  if (tier === "block" && !STRICT && !isCrash && ADVISE.has(g.name)) {
    const blockRows = rows.filter((l) => isBlockRow(g.name, l));
    if (blockRows.length) rows = blockRows;
    else tier = "advise";
  }
  if (isCrash) rows = [`CRASH (exit ${r.status}): ${err.slice(-3).join(" | ") || "no output"}`];
  else if (tier === "advise") { const n = rows.length; rows = rows.slice(0, ADV_MAX); if (n > ADV_MAX) rows.push(`… ${n - ADV_MAX} more — run: %CMD%`); }
  else if (g.name !== "validate" && rows.length > MAX) rows = [...rows.slice(0, MAX - 2), `… ${rows.length - MAX + 1} more lines — run: %CMD%`, rows[rows.length - 1]];
  bad.push({ g, tier, warnOnly: tier !== "block", rows: rows.map((l) => l.replace("%CMD%", cmdOf(g))), ms: r.ms });
}

const label = isPartFile ? `part ${partN}` : FILE;
const advice = bad.filter((b) => b.tier === "advise");
for (const b of bad.filter((x) => x.tier !== "advise")) {
  console.log(`${b.warnOnly ? "~" : "✗"} ${b.g.name} (${(b.ms / 1000).toFixed(0)}s)${b.warnOnly ? " — warnings only" : ""}`);
  for (const l of b.rows) console.log(`    ${l.length > 260 ? l.slice(0, 260) + " …" : l}`);
}
if (advice.length) {
  console.log(`advice — NOT a fail, never a fix loop (gate lean 2026-12-08): fix one only if watching the shot shows a viewer would notice`);
  for (const b of advice) { console.log(`  · ${b.g.name}`); for (const l of b.rows) console.log(`      ${l.length > 220 ? l.slice(0, 220) + " …" : l}`); }
}
const failing = bad.filter((b) => b.tier === "block");
if (clean.length) console.log(`clean: ${clean.join(", ")}`);
if (skipped.length) console.log(`not needed (feature absent): ${skipped.join(", ")}`);
if (partOnlySkipped.length) console.log(`part file only (run after splicing into the part, or h2-merge): ${partOnlySkipped.join(", ")}`);
// engine gaps (2026-12-03): a shot the engine cannot draw yet carries `gap: "<what is missing>"` and a closest stand-in; the gaps are
// filled in ONE batched opt-in engine pass (pipeline/h2/engine-gaps.mjs collects them), then only these shots are redone — not a fail
const gaps = shots.filter((s) => s && s.gap);
if (gaps.length) console.log(`engine gaps (stand-ins, not a fail — node pipeline/h2/engine-gaps.mjs <ep>): ${gaps.length}\n` + gaps.map((s) => `    ${s.id}: ${String(s.gap).slice(0, 160)}`).join("\n"));
console.log(`part-gates · ${label} · ${shots.length} shots · ${failing.length ? `${failing.length} gate(s) with problems: ${failing.map((b) => b.g.name).join(", ")}` : "all clean"}${advice.length ? ` · advice: ${advice.map((b) => b.g.name).join(", ")}` : ""}${STRICT ? " · STRICT" : ""} · ${((Date.now() - t0) / 1000).toFixed(0)} s, ${CONC} worker${CONC === 1 ? "" : "s"}`);
process.exit(failing.length ? 1 : 0);
