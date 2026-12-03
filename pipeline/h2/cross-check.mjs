#!/usr/bin/env node
// cross-check.mjs — the climb / cross gate (climb pass 2026-11-24; guide/climbing.md). Every shot whose plate has measured obstacles
// (plates_meta[plate].obstacles, stage.obstacles, engine-drawn fence / barrier / ladder / rope / site_cabin objects with an id) or that
// writes a `cross` / `climb` / `press` step, mounted and drawn by the engine (engine-node, 10 fps):
//   THROUGH  a figure walks THROUGH a measured obstacle (its feet cross the foot line inside the obstacle, not in a `gaps` span) with no
//            cross / climb at that moment — write `cross: { obstacle }` (or walk round it / through the open gap)
//   HANDS    a hand that should hold the painted top edge is > 2.5 units off it at a hold key (out of reach: a lower take-off, another how)
//   INJURY   a crossing / climb the injury state forbids (a vault on a bad leg, a pull-up / climb-over / rope with a bad arm, no boost / help)
//   HIGH     too high for the climber alone (> 140 units, an ORDINARY climber over 110 units, a bad arm) — give a boost / help / a ladder
//   LONGGUN  a long weapon in hand over an obstacle with no loadout slot to sling it (motion 21) and no pass over first
//   DEAD     a `cross` / `climb` on one of the dead (they cannot climb: `press`, a heap, crowd `climb_over`)
//   NOOB     a step names an obstacle the shot does not have
//   WARN     anything else the pass said (an obstacle measured inconsistently: its `h` vs its line / top, a crossing inside an open gap …)
// Usage: node pipeline/h2/cross-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--shots a,b] [--report] [--json <out>]
// Clean = the summary line only.
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2);
const dir = path.resolve(args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && !/\.json$/.test(a) && !/,/.test(a)) || args[0] || ".");
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = opt("--part", null), FILE = opt("--file", null), JOUT = opt("--json", null), ONLY = opt("--shots", null);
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
if (ONLY) { const want = new Set(ONLY.split(",")); shots = shots.filter((s) => want.has(s.id)); }
shots = shots.filter((s) => s.stage && Array.isArray(s.stage.actors) && s.stage.look !== "recap");

const E = loadEngine(dir);
const PM = E.plates || {};
const STEP = /"(cross|climb|press)"\s*:/;
const hasObs = (s) => {
  const st = s.stage, pm = PM[st.plate] || {};
  return (pm.obstacles && Object.keys(pm.obstacles).length) || st.obstacles || (st.objects || []).some((o) => o && o.id && /^(fence|barrier|ladder|rope|site_cabin)$/.test(o.type)) || STEP.test(JSON.stringify(st.actors));
};
const rows = [];
const add = (code, s, key, msg) => rows.push({ code, id: s.id, vt: fmt(s.start), key, msg });
const segX = (p1, p2, q1, q2) => { // proper intersection of two segments (stage px) → u along q (0..1) or null
  const r = [p2[0] - p1[0], p2[1] - p1[1]], d = [q2[0] - q1[0], q2[1] - q1[1]], den = r[0] * d[1] - r[1] * d[0];
  if (Math.abs(den) < 1e-9) return null;
  const w = [q1[0] - p1[0], q1[1] - p1[1]], t = (w[0] * d[1] - w[1] * d[0]) / den, u = (w[0] * r[1] - w[1] * r[0]) / den;
  return t > 0 && t <= 1 && u >= 0 && u <= 1 ? u : null;
};
let n = 0;
for (const s of shots) {
  if (!hasObs(s)) continue;
  const dur = s.dur || ((s.end ?? 0) - (s.start ?? 0)) || 4;
  let S;
  try { S = E.mountShot(s, dur); } catch (e) { add("WARN", s, "-", `mount failed: ${e.message}`); continue; }
  n++;
  const C = E.H2Stage.CLIMB; if (!C) { add("WARN", s, "-", "the engine has no climb pass (rebuild: node pipeline/run.mjs h2-bundle)"); break; }
  for (const w of S._clwarn || []) {
    const key = String(w).split(":")[0];
    const code = /INJURY/.test(w) ? "INJURY" : /LONGGUN/.test(w) ? "LONGGUN" : /DEAD/.test(w) ? "DEAD" : /no obstacle/.test(w) ? "NOOB" : /too high|reads better|bad arm cannot|bad arm on a/.test(w) ? "HIGH" : "WARN";
    add(code, s, key, String(w).replace(/^[^:]+:\s*/, "").replace(/^(INJURY|LONGGUN|DEAD) — /, ""));
  }
  // walking through: the feet of every actor sampled at 10 fps, against every obstacle's foot line
  const obs = Object.values(C.obstacles(S)).filter((o) => !o.K.vert && o.kind !== "roof_edge");
  const plans = S._clPlans || [];
  const prev = {}, said = new Set(), lineAt = new Map();
  for (let t = 0; t <= dur + 1e-6; t += 0.1) {
    try { E.render(S, t); } catch (e) { add("WARN", s, "-", `render failed at ${t.toFixed(1)} s: ${e.message}`); break; }
    for (const A of S.list) {
      const c = A.cur; if (!c || c.hidden || A.ride || !Number.isFinite(c.x)) { delete prev[A.key]; continue; }
      const p = [c.x, c.y], q = prev[A.key]; prev[A.key] = p;
      if (!q || (typeof c.ground === "string" && c.ground.startsWith("ob:"))) continue;
      for (const ob of obs) {
        // integration pass 2026-11-29: a furniture heap (gun_rack / `obstacle: true`) is measured at the climb step; earlier frames read its
        // foot line where the piece is at that frame (it may still stand elsewhere before it is dragged / toppled)
        let line = ob.line;
        if (ob.src === "obj" && ob.obj && ob.obj.type === "furniture" && E.H2Stage.GUNRACK) { const k = ob.name + "@" + t.toFixed(1); if (!lineAt.has(k)) { const r = E.H2Stage.GUNRACK.obAt(S, ob.obj, t); lineAt.set(k, r && r.line); } line = lineAt.get(k) || ob.line; }
        const u = segX(q, p, line[0], line[1]); if (u == null) continue;
        if ((ob.gaps || []).some(([a, b]) => u >= a && u <= b)) continue;
        if (C.stands && !C.stands(ob, t)) continue; // a drawn fence that has gone down
        if (pushDown(S, ob, t)) continue; // E039 backlog: a plates_meta pushable / pushable object of the same name pushed over earlier in the shot
        if (plans.some((P) => P.A === A && P.ob.name === ob.name && t >= P.tA - 0.25 && t <= P.t1 + 0.35)) continue;
        if (c.down || c.haul) continue;
        // H2-E041 (2026-12-02): the dead come over a low door sill on their bellies (kind "sill", a lip, not a wall) — they cannot `cross`
        if (ob.kind === "sill" && A.spec && A.spec.kind === "zombie") continue;
        const k = A.key + "|" + ob.name; if (said.has(k)) continue; said.add(k);
        add("THROUGH", s, A.key, `walks through ${ob.name} (${ob.kind}) at ${t.toFixed(1)} s — write \`cross: { obstacle: "${ob.name}" }\`, go round it or through an open gap`);
      }
    }
  }
  for (const r of C.check(S)) add(r.code, s, r.actor, r.msg.replace(/^[^:]+:\s*/, ""));
}
// the crowd-push pass's state of a pushable sharing the obstacle's name (motion 48: it can be pushed over mid-shot): down = tipped past 45°
function pushDown(S, ob, t) {
  const P = E.H2Stage.PUSH; if (!P || !P.state) return false;
  for (const x of S._cp48items || []) { const it = x.it, o = it && it.o; if (!o || !(it.obstacle === ob.name || o.name === ob.name || o.id === ob.name)) continue; const st = P.state(o, t); if (st && st.ang > 45) return true; }
  return false;
}
const report = args.includes("--report");
for (const r of rows) console.log(`${r.code.padEnd(8)} ${r.id}  ${r.vt}  ${r.key}  ${r.msg}`);
console.log(`cross-check: ${n} shot(s) with obstacles / climbs — ${rows.length ? rows.length + " problem(s)" : "clean"}${report ? "" : ""}`);
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(rows, null, 1));
process.exit(0);
