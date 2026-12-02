#!/usr/bin/env node
// H2 — frame-by-frame probe (H2-E014 rev 5, owner 2026-10-28): a figure lying most of a shot that pops upright for < 0.6 s
// (a pose glitch). Uses the shared Node engine harness (engine-node.mjs, with removeAttribute) and Master Take view (takes.mjs),
// preserving exact 30 fps detection parity with the original probe.
//   node pipeline/h2/pose-pops.mjs <episode dir> [--file h2/parts/p03.json] [--part N] [--shots a,b] [--report] [--json out.json]
// Exit 1 when any pose pop is found (unless --report).
import fs from "node:fs";
import path from "node:path";
import { readJson, parseArgs } from "../lib/common.mjs";
import { loadEngine, camRect, figureBox } from "./engine-node.mjs";
import { expandTakes, collapseTakes, takeIdAt } from "./takes.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));
let shots = args.file
  ? expandTakes(readJson(path.resolve(dir, args.file)).shots || [], byId).map((s) => ({ ...byId[s.id], ...s }))
  : plan.shots || [];
if (args.part) shots = shots.filter((s) => s.story_part === Number(args.part));
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
shots = collapseTakes(shots.filter((s) => s.stage && JSON.stringify(s.stage).includes("lie_")));

const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const issues = [];
if (shots.length) {
  const E = loadEngine(dir);
  for (const s of shots) {
    const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
    let S;
    try { S = E.mountShot(s, dur); }
    catch (e) { issues.push({ code: "ERR", id: s.id, t: s.start || 0, vt: mmss(s.start || 0), who: "-", msg: e.message }); continue; }
    const rec = {};
    for (let f = 0; f <= Math.round(dur * 30); f++) {
      const t = f / 30;
      E.render(S, t, (s.start || 0) + t);
      const cr = camRect(S).r;
      for (const A of S.list) {
        if (!A.J || A.cur.hidden || !A.J.head || !Array.isArray(A.J.foot) || !A.J.foot.length) continue;
        const hy = A.J.head.c[1], fy = Math.max(...A.J.foot.map((p) => p[1]));
        // E041 gate pass: is the figure in the frame at this moment (its box, standing height, overlaps the camera rect)?
        const b = figureBox(A.F), inF = !b || (b.x + 0.3 * b.h > cr[0] && b.x - 0.3 * b.h < cr[2] && b.y > cr[1] && b.y - b.h < cr[3]);
        (rec[A.key] ||= []).push([t, fy - hy, A.cur.pose, inF]);
      }
    }
    for (const [k, r] of Object.entries(rec)) {
      const low = r.filter((x) => x[1] < 45).length;
      if (low < r.length * 0.4) continue; // mostly upright: not a lying actor
      let run = null;
      r.forEach((x, i) => {
        const up = x[1] > 60;
        if (up && !run) run = { a: x[0], i };
        if ((!up || i === r.length - 1) && run) {
          const len = x[0] - run.a;
          if (len < 0.6 && r.slice(run.i, i + 1).some((y) => y[3])) { // only a pop the camera shows (off frame = nobody sees it)
            const sid = takeIdAt(s, run.a);
            const pose = r[run.i][2] && typeof r[run.i][2] === "object" ? JSON.stringify(r[run.i][2]) : String(r[run.i][2] || "?");
            issues.push({
              code: "POSEPOP",
              id: sid,
              t: +((s.start || 0) + run.a).toFixed(2),
              vt: mmss((s.start || 0) + run.a),
              who: k,
              msg: `lying figure pops upright at ${run.a.toFixed(2)} s (${(len * 30 + 1).toFixed(0)} fr, pose ${pose})`,
            });
          }
          run = null;
        }
      });
    }
  }
}
for (const i of issues) console.log(`${i.code.padEnd(8)} ${i.id.padEnd(14)} ${i.vt}  ${String(i.who).padEnd(10)} ${i.msg}`);
console.log(`pose-pops: ${issues.length ? `${issues.length} pop(s) in ${shots.length} lying shot(s)` : `clean (${shots.length} lying shot(s))`}`);
if (args.json) fs.writeFileSync(path.resolve(String(args.json)), JSON.stringify(issues, null, 1));
process.exit(issues.length && !args.report ? 1 : 0);
