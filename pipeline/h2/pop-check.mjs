#!/usr/bin/env node
// H2 — nobody pops in or vanishes in the middle of the picture (owner 2026-11-24, H2-E018 27:58: "the schoolboy and a dead one suddenly
// appear — why does the engine so often forget people or make them pop in?"). The engine draws what the plan says; a plan that SHOWS an
// actor (`show: true`, or an actor that starts `hidden`) or HIDES one (`hide: true`) mid-shot makes him appear / disappear on the spot.
// For every such step this mounts the shot and looks at the frame just after it:
//   POPIN   he shows up inside the picture (more than 6 % in from every edge) — bring him in: walk / run in from off-frame, out of a door
//           (a hinge / rolldoor), out of a vehicle (`alight` / `get_out`), up through the floor (`emerge`), out of a wall (`wall_out`), out of the
//           water (`surface`), down a rope … or start him in the shot from t 0
//   VANISH  he disappears inside the picture without leaving it — walk him out of frame / through a door, `get_in` a vehicle, or `fade`
// A show / hide at the same moment on two copies of one person (a rider ↔ his twin on foot) is the vehicle case: use `get_out` / `get_in`.
// Strict false-positive exemptions (2026-11-30 P0):
//   - Painted-open door (`plates_meta.doors[k].painted === "open"`) or already-open door object: ONLY exempted when the actor also MOVES
//     out of the doorway after POPIN (or moved into the doorway before VANISH); appearing stationary in the doorway still flags POPIN.
//   - Opaque foreground plate cut-out (`fg`, alpha >= 0.85, z > feet y): ONLY exempted when the actor's ENTIRE body (head rim, shoulders,
//     hip, hands, feet) is covered at the show/hide instant.
//   - Crowd hand-off (unpop pass, 2026-12-01): an actor with `enter: { from: "crowd" }` / `exit: { into: "crowd" }` whose crowd member the
//     engine found (H2Stage.UNPOP) takes / gives that member's place — no pop. Fixer: pipeline/h2/unpop.mjs (writes these keys, walk-ins …).
//   --check: the CURRENT part files the way h2-merge builds them (part stages, the Master Take compiler when cast.json `fuse_takes`, the
//     carry pass) — in memory, writes nothing (2026-12-01: --check used to skip the take compiler, so a fused take's entrants were checked
//     per shot). The scan itself lives in pop-lib.mjs (shared with unpop.mjs).
//   node pipeline/h2/pop-check.mjs <ep dir> [--check] [--part N] [--report] [--json out.json] [--dump-exempt out.json]
//        [--with h2/parts/_fight_F04.json]   (with --check: the fragment over the parts, only its shots reported)
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
import { popScan, checkPlan } from "./pop-lib.mjs";
import { withArg, fragmentIds } from "./part-overlay.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const part = opt("part") ? +opt("part") : null;
// --with <fragment> (token pass 4, part-overlay.mjs): with --check, a fight / fix fragment laid on last; only its shots are reported
const frag = withArg(dir, args);
const plan = args.includes("--check") ? await checkPlan(dir, { ...(part ? { scopeParts: [part] } : {}), frag, ...(frag ? { scopeFrag: true } : {}) }) : JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8"));
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const E = loadEngine(dir);
const fragIds = fragmentIds(plan, frag);
const scan = popScan(E, plan.shots, { part });
const out = fragIds ? scan.rows.filter((o) => fragIds.has(o.id)) : scan.rows, exempted = scan.exempted;
for (const o of out) console.log(`${o.code.padEnd(7)} ${o.id.padEnd(14)} ${mmss(o.t)}  ${String(o.who).padEnd(10)} ${o.msg}`);
const by = {}; for (const o of out) by[o.code] = (by[o.code] || 0) + 1;
console.log(`pop-check: ${out.length ? Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ") : "clean"}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(out.map(({ xy, h, master, takeT, lt, ...o }) => o), null, 1));
if (opt("dump-exempt")) fs.writeFileSync(opt("dump-exempt"), JSON.stringify(exempted, null, 1));
process.exit(out.length && !args.includes("--report") ? 1 : 0);
