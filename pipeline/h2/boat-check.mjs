#!/usr/bin/env node
// boat-check.mjs — the boats gate (boats 3-D pass, motion 49, 2026-11-24; guide/boats.md "Boats 3-D (motion 49)"). Every shot with a boat or a
// mooring line is mounted in the engine and checked (H2Stage.B49.check):
//   OFFBOARD  a rider gets on / off a 3-D boat (its `rideOn` window opens / closes) while the boat moves, with no `board` / `ashore` jump
//             step there — stop the boat first, or write the jump
//   LAND      a 3-D boat's water footprint leaves the plate's water area (plates_meta[plate].water.area / .poly, or stage.water.area) — it sits
//             on the bank / the quay
//   WAKE      an old-drawing boat (below motion 49, no `mesh: true`) runs its engine while holding still ≥ 1 s: that drawing lays a wake with
//             no speed — raise it to motion 49 (the wake follows the speed) or drop `run` while it waits
//   MOOR      a boat drifts farther than its mooring line before `cast_off` (or the line names a boat that is not in the shot)
// Usage: node pipeline/h2/boat-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--json <out>]
// Clean = the summary line only.
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && !/\.json$/.test(a)) || args[0];
if (!dir) { console.error("usage: boat-check.mjs <ep dir> [--part N | --file <part file>] [--json <out>]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = opt("--part", null), FILE = opt("--file", null), JOUT = opt("--json", null);
const rj = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const plan = rj(path.join(dir, "shots.json"), { shots: [] });
const meta = new Map((plan.shots || []).map((s) => [s.id, s]));
const fmt = (t) => (t == null ? "?" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);

let shots;
if (PART || FILE) {
  const files = FILE ? [FILE] : fs.readdirSync(path.join(dir, "h2", "parts")).filter((f) => /^p\d+\.json$/.test(f) && +f.slice(1, 3) === +PART).map((f) => path.join("h2", "parts", f));
  shots = files.flatMap((f) => (rj(path.isAbsolute(f) ? f : path.join(dir, f), { shots: [] }).shots || []).map((s) => ({ ...(meta.get(s.id) || {}), ...s })));
} else shots = (plan.shots || []).slice();
shots = takeView(shots, Object.fromEntries(meta));
const todo = shots.filter((s) => s.stage && s.stage.plate && s.stage.look !== "recap" && (s.stage.objects || []).some((o) => o && (o.type === "boat" || o.type === "mooring")));
if (!todo.length) { console.log("boat-check: no boats"); if (JOUT) fs.writeFileSync(JOUT, "[]"); process.exit(0); }

const E = loadEngine(dir);
const rows = [];
const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0)) || 4;
for (const s of todo) {
  let S;
  try { S = E.mountShot(s, durOf(s)); } catch (e) { rows.push({ code: "WARN", id: s.id, vt: fmt(s.start), obj: "-", msg: `engine error: ${String((e && e.message) || e).slice(0, 140)}` }); continue; }
  const B = E.H2Stage.B49; if (!B) { console.log("boat-check: the engine has no boats 3-D pass (H2Stage.B49)"); process.exit(1); }
  let probs = [];
  try { E.render(S, 0); probs = B.check(S, durOf(s)); } catch (e) { probs = [{ code: "WARN", obj: "-", msg: `check error: ${String((e && e.message) || e).slice(0, 140)}` }]; }
  for (const p of probs) rows.push({ code: p.code, id: p.t != null ? takeIdAt(s, p.t) : s.id, vt: fmt((s.start ?? 0) + (p.t || 0)), obj: p.obj, msg: p.msg });
}
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(rows, null, 1));
const by = {}; for (const r of rows) by[r.code] = (by[r.code] || 0) + 1;
for (const r of rows) console.log(`${r.code.padEnd(8)} ${r.id} ${r.vt} ${r.obj}: ${r.msg}`);
console.log(rows.length ? `boat-check: ${rows.length} problem(s) in ${todo.length} shot(s) — ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ")}` : `boat-check: clean (${todo.length} shot(s))`);
