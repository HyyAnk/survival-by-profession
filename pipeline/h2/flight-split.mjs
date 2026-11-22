// H2 — one car flight split over consecutive shots (H2-E027 v03 opening, 2026-11-07; guide/cars.md "H2-E027 v03 opening").
// Checks the cuts of a `flypath` flight: for each pair of consecutive shots that carry the same car id, the state at the END of
// shot A and at the START of shot B — flight time, screen position, velocity in CAR UNITS / s (px/s ÷ s: the speed a viewer reads,
// independent of the plate's scale), tilt, thrust direction / power / retro — and flags a jump. With --fix it writes `v0` of each
// later shot (its first-key slope = shot A's exit velocity in units/s × the new scale), so a flight on different plates leaves
// the cut at exactly the speed and heading it entered.
//   node pipeline/h2/flight-split.mjs <episode dir> --file h2/parts/p01.json [--shots a,b,c] [--car rd] [--fix]
// Every engine call goes through the real stage.js (engine-node), nothing is re-implemented here.
import fs from "node:fs";
import path from "node:path";
import { readJson, parseArgs } from "../lib/common.mjs";
import { loadEngine } from "./engine-node.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const file = path.resolve(dir, String(args.file || ""));
if (!args.file || !fs.existsSync(file)) { console.error("usage: flight-split.mjs <ep dir> --file <part / demo file> [--shots a,b] [--car id] [--fix]"); process.exit(1); }
const doc = readJson(file);
let shots = doc.shots.filter((s) => s.stage);
if (args.shots) { const w = String(args.shots).split(","); shots = w.map((id) => shots.find((s) => s.id === id)).filter(Boolean); }
const carId = args.car ? String(args.car) : null;
const E = loadEngine(dir);
const carOf = (s) => (s.stage.objects || []).find((o) => o.type === "vehicle" && o.flypath && (!carId || o.id === carId));
const durOf = (s) => Math.max(0.1, (s.end ?? 0) - (s.start ?? 0)) || 4;
const state = (s, t) => {
  const o0 = carOf(s); if (!o0) return null;
  const S = E.mountShot({ id: s.id, stage: JSON.parse(JSON.stringify(s.stage)) }, durOf(s));
  E.render(S, Math.min(Math.max(t, 0), durOf(s)));
  const ob = S.objs.find((q) => q.o.id === o0.id && q.o.type === "vehicle"), M = E.H2Stage.VEH[ob.o.kind];
  const st = M.flyState && M.flyState(ob.o, t);
  if (!st) return null;
  const sc = typeof ob.o.s === "number" ? ob.o.s : E.H2Stage.scaleAt(s.stage.plate, st.y);
  return { ...st, s: sc, ux: st.vx / sc, uy: st.vy / sc };
};
const f = (v, d = 1) => (v == null || !Number.isFinite(v) ? "–" : v.toFixed(d));
const line = (tag, q) => (q ? `${tag} tf ${f(q.tf, 2)} · at (${f(q.x, 0)}, ${f(q.y, 0)}) s ${f(q.s, 2)} · v ${f(q.ux, 0)}, ${f(q.uy, 0)} u/s (${f(Math.hypot(q.ux, q.uy) / 238, 2)} car/s) · tilt ${f(q.tilt)} · jets ${f(q.dir, 0)}° × ${f(q.pow, 2)}${q.retro > 0.01 ? ` · retro ${f(q.retro, 2)}` : ""}` : `${tag} — (no flypath state: the shot time is outside its keys)`);
let bad = 0, fixed = 0;
for (let i = 0; i < shots.length; i++) {
  const s = shots[i], o = carOf(s); if (!o) continue;
  console.log(`${s.id}  [${o.id}] off ${o.flypath.off ?? 0} · ${durOf(s).toFixed(2)} s`);
  const a = state(s, 0.0001), b = state(s, durOf(s) - 0.0001);
  console.log("  " + line("start", a)); console.log("  " + line("end  ", b));
  const n = shots[i + 1], on = n && carOf(n);
  if (!on || on.id !== o.id) continue;
  const offN = on.flypath.off ?? 0, tfEnd = (o.flypath.off ?? 0) + durOf(s);
  if (Math.abs(offN - tfEnd) > 0.002) { console.log(`  ! CLOCK  ${n.id} off ${offN} ≠ ${tfEnd.toFixed(3)} (this shot's off + its duration)`); bad++; }
  const c = state(n, 0.0001);
  if (b && c) {
    const dv = Math.hypot(b.ux - c.ux, b.uy - c.uy), vm = Math.max(30, Math.hypot(b.ux, b.uy)), dT = Math.abs(b.tilt - c.tilt), dJ = Math.abs((b.dir ?? 0) - (c.dir ?? 0));
    const msg = [dv / vm > 0.1 ? `speed/heading off by ${f((100 * dv) / vm, 0)} %` : "", dT > 2 ? `tilt ${f(b.tilt)} → ${f(c.tilt)}` : "", dJ > 8 ? `jets ${f(b.dir, 0)}° → ${f(c.dir, 0)}°` : ""].filter(Boolean);
    console.log(`  cut → ${n.id}: ${msg.length ? "! " + msg.join(" · ") : "ok (velocity, tilt, jets continue)"}`);
    if (msg.length) bad++;
    if (args.fix && dv / vm > 0.1) {
      const k = on.flypath.keys.slice().sort((p, q) => p[0] - q[0]), sN = typeof on.s === "number" ? on.s : k[0][4] ?? c.s;
      on.flypath.v0 = [+(b.ux * sN).toFixed(1), +(b.uy * sN).toFixed(1)]; fixed++;
      console.log(`  → ${n.id}.flypath.v0 = [${on.flypath.v0}] px/s (exit ${f(b.ux, 0)}, ${f(b.uy, 0)} u/s × s ${f(sN, 2)}; make its first key the cut frame)`);
    }
  }
}
if (args.fix && fixed) { fs.writeFileSync(file, JSON.stringify(doc, null, 1) + "\n"); console.log(`wrote ${fixed} v0 into ${path.relative(dir, file)}`); }
console.log(bad ? `${bad} cut issue(s)` : "all cuts continuous");
