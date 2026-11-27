#!/usr/bin/env node
// H2 — locks gate (locks pass 2026-11-24, guide/locks.md): do locked doors, gates and shutters behave like locks?
//   node pipeline/h2/lock-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json | --demo <shots file>] [--json out.json] [--report] [--verbose]
// Mounts every stage shot through the engine (H2Stage.LOCKS.summary: each locked door's kind, state at the start / end, its changes and
// who made them, the opens the lock held back) and flags:
//   OPEN   a written `open` past the lock while it is locked, with no unlock / breach step and no `strain` window — the engine holds the
//          door at its limit, so the door the plan meant to open stays shut (add the step, or a strain if the dead are pushing)
//   STATE  the same door on the same plate in the next shot of the scene starts in another state than this one ended in (unlocked → locked
//          with nobody locking it, broken → whole again) — carry.mjs writes stage.lock_carry for this (cast.json carry: 1), or fix the plan
//   KIND   the same door in consecutive shots of one place with different hardware (a padlock becomes a bolt)
//   THRU   an actor walks through a locked door's doorway (his go crosses its foot line while it is locked)
//   GAP    a hand-written gap_arms slit on a locked door wider than the lock lets it open
//   STEP   a lock step that does not fit the lock (slide_bolt on a padlock, a key on a crossbar, unlock on an unlocked door, cutters on a deadbolt …)
//   WARN   the engine's own warnings (unknown kind, door not measured, a long walk to the lock)
// Exit 1 on any OPEN / STATE / KIND / THRU / GAP / STEP (WARN alone: exit 0). --report: always exit 0 (h2-merge).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { readJson, writeJson, parseArgs } from "../lib/common.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { loadEngine } = await import(pathToFileURL(path.join(HERE, "engine-node.mjs")).href);
const E = loadEngine(dir);
const plan = fs.existsSync(path.join(dir, "shots.json")) ? readJson(path.join(dir, "shots.json")) : { shots: [] };
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots;
if (args.demo) shots = readJson(path.resolve(String(args.demo))).shots;
else if (args.file) shots = readJson(path.resolve(dir, args.file)).shots.map((s) => ({ ...byId[s.id], ...s }));
else if (args.part != null) {
  const f = path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`);
  shots = fs.existsSync(f) ? readJson(f).shots.map((s) => ({ ...byId[s.id], ...s })) : plan.shots.filter((s) => +s.story_part === +args.part);
} else shots = plan.shots;
shots = takeView(shots, byId);
shots = shots.filter((s) => s && s.stage && s.stage.plate && s.stage.look !== "recap");
const L = E.H2Stage.LOCKS;
if (!L) { console.log("lock-check: the engine has no locks pass (rebuild: node pipeline/run.mjs h2-bundle)"); process.exit(args.report ? 0 : 1); }
const mmss = (t) => { const r = Math.max(0, t); return `${Math.floor(r / 60)}:${(r % 60).toFixed(1).padStart(4, "0")}`; };
const issues = [], add = (kind, s, msg) => issues.push({ kind, shot: s.id, at: mmss(s.start || 0), msg });
const segX = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
let prev = null, nDoors = 0;
for (const s of shots) {
  const dur = Math.max(0.3, (s.end ?? 0) - (s.start ?? 0));
  let S; try { S = E.mountShot(s, dur); } catch (e) { add("WARN", s, `mount failed: ${e.message}`); prev = null; continue; }
  const sum = L.summary(S), meta = (E.plates[s.stage.plate] || {}).doors || {};
  for (const w of L.warns(S)) add("WARN", s, w);
  for (const [name, d] of Object.entries(sum)) {
    nDoors++;
    if (d.over.length) add("OPEN", s, `door "${name}" (${d.kind}) is written open past its lock while locked at ${d.over.slice(0, 4).join(", ")}${d.over.length > 4 ? " …" : ""} s — unlock / breach it first, or give it a strain window (the dead pushing)`);
    for (const w of d.warn) add("STEP", s, w.msg);
    // THRU: a go across the doorway while it is locked
    const D = meta[name]; if (D && D.quad) {
      const foot = [D.quad[3], D.quad[2]], lockedAt = (t) => { let st = d.start; for (const c of d.changes) if (c.t <= t) st = c.state; return st === "locked"; };
      for (const A of S.list) {
        let at = [A.x ?? 0, A.y ?? 0];
        for (const q of (A.do || []).filter((q) => q.go && Array.isArray(q.go.to)).sort((a, b) => a.t - b.t)) {
          const to = q.go.to; if (segX(at, to, foot[0], foot[1]) && lockedAt(q.t + (q.go.dur || 1) / 2)) add("THRU", s, `${A.key} walks through locked door "${name}" at ${q.t} s`);
          at = to;
        }
      }
    }
  }
  // GAP: a hand-written slit (gap_arms with its own `gap`, no `doors`) over a locked doorway, wider than the lock lets it open
  for (const ob of S.objs) {
    const o = ob.o; if (!o || o.type !== "gap_arms" || !o.gap || (o.doors && o.doors.length) || /_lkarms$/.test(o.id || "")) continue;
    const g = o.gap, w = typeof g.w === "number" ? g.w : null, x = g.x ?? o.x, y = (g.y ?? o.y) - (g.h ?? 0) / 2; if (w == null || x == null || y == null) continue;
    for (const [name, d] of Object.entries(sum)) {
      if (d.end !== "locked" && d.start !== "locked") continue;
      const xs = d.quad.map((p) => p[0]), ys = d.quad.map((p) => p[1]);
      if (x < Math.min(...xs) - 20 || x > Math.max(...xs) + 20 || y < Math.min(...ys) || y > Math.max(...ys)) continue;
      if (w > d.gapPx * 1.5 + 3) add("GAP", s, `gap_arms ${o.id || ""} is ${w} px wide over locked door "${name}" (${d.kind} lets it open ≈ ${d.gapPx} px): use shape slit + doors: ["${name}"] and the lock's len`);
    }
  }
  // STATE / KIND across the cut, same plate + scene
  if (prev && prev.plate === s.stage.plate && prev.scene === s.scene && !s.stage.cut && !s.cut) {
    for (const [name, d] of Object.entries(sum)) {
      const p = prev.sum[name]; if (!p) continue;
      if (p.kind !== d.kind) add("KIND", s, `door "${name}": ${p.kind} in ${prev.id}, ${d.kind} here`);
      else if (p.end !== d.start && !d.carried) add("STATE", s, `door "${name}" ended ${p.end} in ${prev.id}, starts ${d.start} here`);
    }
  }
  prev = { id: s.id, plate: s.stage.plate, scene: s.scene, sum };
  if (args.verbose) for (const [name, d] of Object.entries(sum)) console.log(`  ${s.id} ${name}: ${d.kind} ${d.start} → ${d.end} lim ${d.lim} ${d.changes.map((c) => `${c.t}:${c.state}/${c.by}`).join(" ")}`);
}
const bad = issues.filter((i) => i.kind !== "WARN");
for (const i of issues) console.log(`${i.kind.padEnd(5)} ${i.shot} ${i.at}  ${i.msg}`);
console.log(`lock-check: ${shots.length} shot(s), ${nDoors} locked door(s) · ${bad.length ? `${bad.length} problem(s)` : "clean"}${issues.length - bad.length ? ` · ${issues.length - bad.length} warning(s)` : ""}`);
if (args.json) writeJson(path.resolve(String(args.json)), { issues });
process.exit(args.report ? 0 : bad.length ? 1 : 0);
