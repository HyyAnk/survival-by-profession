#!/usr/bin/env node
// board-check.mjs — the boarding gate (boarding pass 2026-11-24; guide/boarding.md). Every shot with a rider, a board / alight / get_in /
// get_out step or a vehicle `boarding` / `alighting` / `pile` key is mounted in the engine and checked (H2Stage.BOARD.check):
//   SEATPOP  a rider's ride (`rideOn` window) starts mid-shot with no board / get_in / mount / climb step there — he pops onto the seat
//   LEFT     a ride ends mid-shot with no alight / get_out / dismount there — he vanishes off the seat
//   TWIN     a second copy of a rider (same person, another key) stands on the ground while he rides — one actor, board / alight instead
//   SEAT     two riders on one seat at the same time (`inside`, cargo, bed, deck, roof, ramp hold any number)
//   NODOOR   someone goes through an entry whose door the PLAN keeps shut then (drop the key: the step opens it on screen)
//   MOVING   boarding / getting off while the vehicle moves, without how: "moving" / "jump" / "pulled" (+ by) / "hoist"
//   HALF     the vehicle drives off while he is still half in / half out (start it after the step ends, or how: "moving")
//   NOTIN    alight from a vehicle he does not ride then
//   WARN     the engine could not place a step (no such vehicle / entry, one actor riding two vehicles, a train door missing from `doors`)
// Usage: node pipeline/h2/board-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json | --demo h2/_demo/x.json] [--json <out>] [--report]
// Clean = the summary line only. Exit 1 on any problem unless --report.
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && !/\.json$/.test(a)) || args[0];
if (!dir) { console.error("usage: board-check.mjs <ep dir> [--part N | --file <part file> | --demo <demo file>] [--json <out>] [--report]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = opt("--part", null), FILE = opt("--file", null) || opt("--demo", null), JOUT = opt("--json", null), REPORT = args.includes("--report");
const rj = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const plan = rj(path.join(dir, "shots.json"), { shots: [] });
const meta = new Map((plan.shots || []).map((s) => [s.id, s]));
const fmt = (t) => (t == null ? "?" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);

let shots;
if (PART || FILE) {
  const files = FILE ? [FILE] : fs.readdirSync(path.join(dir, "h2", "parts")).filter((f) => /^p\d+\.json$/.test(f) && +f.slice(1, 3) === +PART).map((f) => path.join("h2", "parts", f));
  shots = files.flatMap((f) => (rj(path.isAbsolute(f) ? f : path.join(dir, f), { shots: [] }).shots || []).map((s) => ({ ...(meta.get(s.id) || {}), ...s })));
} else shots = (plan.shots || []).slice();
const STEP = /"(board|alight|get_in|get_out)"\s*:/;
const todo = shots.filter((s) => s.stage && s.stage.plate && s.stage.look !== "recap" && Array.isArray(s.stage.actors) &&
  ((s.stage.actors || []).some((a) => a && a.ride) || STEP.test(JSON.stringify(s.stage.actors)) || (s.stage.objects || []).some((o) => o && (o.boarding || o.alighting || o.pile))));
if (!todo.length) { console.log("board-check: no riders"); if (JOUT) fs.writeFileSync(JOUT, "[]"); process.exit(0); }

const E = loadEngine(dir);
const rows = [];
const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0)) || 4;
for (const s of todo) {
  let S;
  try { S = E.mountShot(JSON.parse(JSON.stringify(s)), durOf(s)); } catch (e) { rows.push({ code: "WARN", id: s.id, vt: fmt(s.start), obj: "-", msg: `engine error: ${String((e && e.message) || e).slice(0, 140)}` }); continue; }
  const B = E.H2Stage.BOARD; if (!B) { console.log("board-check: the engine has no boarding pass (H2Stage.BOARD)"); process.exit(1); }
  let probs = [];
  try { E.render(S, 0); probs = B.check(S, durOf(s)); } catch (e) { probs = [{ code: "WARN", obj: "-", msg: `check error: ${String((e && e.message) || e).slice(0, 140)}` }]; }
  for (const p of probs) rows.push({ code: p.code, id: s.id, vt: fmt((s.start ?? 0) + (p.t || 0)), obj: p.obj, msg: p.msg });
}
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(rows, null, 1));
const by = {}; for (const r of rows) by[r.code] = (by[r.code] || 0) + 1;
for (const r of rows) console.log(`${r.code.padEnd(8)} ${r.id} ${r.vt} ${r.obj}: ${r.msg}`);
console.log(rows.length ? `board-check: ${rows.length} problem(s) in ${todo.length} shot(s) — ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ")}` : `board-check: clean (${todo.length} shot(s))`);
process.exit(rows.length && !REPORT ? 1 : 0);
