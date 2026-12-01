// H2 — saddle combat gate (motion 52, guide/saddle-combat.md): does every blow / round from a two-wheeler's seat land?
//   node pipeline/h2/saddle-check.mjs <episode dir> [--file h2/parts/p05.json | <abs demo json>] [--part N] [--shots a,b] [--gap 7] [--all] [--json <out file>] [--report]
//   (--report: always exit 0 — h2-merge runs it that way and h2-gate reads h2/saddle_check.json)
// Runs the engine in node (rig.js + stage.js), mounts every shot with a rider (a two-wheeler's, or on horseback) who fights, and reads the engine's own plan
// (H2Stage.SADDLE.summary / events). For each blow it renders the CONTACT frame and measures how far the weapon (the segment hand → its
// end, the fist for an empty hand) passes from the target's head (or the `pt`) in rig units; for each round / bolt of a long gun or
// crossbow fired from the seat it measures how far the bore line passes from the target at the release.
//   REACH  a blow that is not a planned miss lands more than --gap units from its target (out of reach, wrong time)
//   BORE   a round / bolt whose bore passes more than --gap × 2 units from its target
//   MISS   the engine itself turned the blow into a miss (out of reach from the seat) — the line says why
//   FAST   two kills by one rider closer than its combat level × weapon takes (combat-tiers.mjs LIMITS; the REAL contact times)
//   M52    saddle steps in a shot below motion 52 (ignored by the engine: the rider would stand up on the machine)
//   WARN   the engine's own mount warnings (unknown target, bolts without a span …)
// Exit 1 on any REACH / BORE / MISS / FAST / M52. Info lines (--all): every blow with its contact time, kind and gap.
import fs from "node:fs";
import path from "node:path";
import { readJson, parseArgs } from "../lib/common.mjs";
import { loadEngine } from "./engine-node.mjs";
import { expandTakes, collapseTakes } from "./takes.mjs";
import { tierOf, limitFor } from "./combat-tiers.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const plan = readJson(path.join(dir, "shots.json"), { shots: [] });
const byId = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));
let shots;
if (args.file) shots = expandTakes(readJson(path.resolve(dir, String(args.file))).shots, byId).map((s) => ({ ...byId[s.id], ...s }));
else if (args.part) { const f = path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`); shots = fs.existsSync(f) ? expandTakes(readJson(f).shots, byId).map((s) => ({ ...byId[s.id], ...s })) : (plan.shots || []).filter((s) => String(s.part) === String(args.part)); }
else shots = plan.shots || [];
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
const SADDLE_RE = /"(ride_strike|ride_shoot|ride_kick)"/;
const TWO_W = new Set(["motorbike", "police_bike", "dirt_bike", "scooter", "bicycle"]);
const hasRider = (s) => { const st = s.stage; if (!st || !Array.isArray(st.actors)) return false; const ids = new Set((st.objects || []).filter((o) => o.type === "vehicle" && TWO_W.has(o.kind)).map((o) => o.id)); const horses = new Set(st.actors.filter((a) => /^animal:horse/.test(a.who || "") || /horse/.test(a.who || "")).map((a) => a.key || String(a.who).split("@")[0])); if (!ids.size && !horses.size) return false; return st.actors.some((a) => (typeof a.ride === "string" && (ids.has(a.ride) || horses.has(a.ride))) || (a.do || []).some((q) => q.mount && (q.mount === true || ids.has(q.mount.vehicle) || horses.has(q.mount.horse)))); };
shots = collapseTakes(shots).filter((s) => s.stage && s.stage.look !== "recap" && hasRider(s));
const GAP = Number(args.gap ?? 7);
const out = { shots: 0, blows: 0, rounds: 0, problems: [], info: [] };
const JOUT = typeof args.json === "string" ? path.resolve(args.json) : null, REPORT = !!args.report;
const fmt = (t) => (t == null ? "?" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);
if (!shots.length) { if (JOUT) fs.writeFileSync(JOUT, "[]"); console.log("saddle-check: no riders (no shot with a two-wheeler rider)"); process.exit(0); }

const E = loadEngine(dir);
const cast = E.ctx.H2_DATA.cast || {};
const segDist = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1e-9, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2)); return Math.hypot(p[0] - a[0] - u * vx, p[1] - a[1] - u * vy); };
const lineDist = (p, a, ang) => Math.abs((p[0] - a[0]) * Math.sin(ang) - (p[1] - a[1]) * Math.cos(ang));
const P = (shot, code, msg, t) => out.problems.push({ code, id: shot.id, vt: fmt((shot.start ?? 0) + (t || 0)), msg });

for (const shot of shots) {
  const dur = Math.max(0.5, (shot.end ?? 0) - (shot.start ?? 0)) || 4;
  const m52 = (cast.motion || 0) >= 52 || (shot.stage.motion || 0) >= 52;
  if (!m52) { if (SADDLE_RE.test(JSON.stringify(shot.stage)) && /"(ride_strike)"/.test(JSON.stringify(shot.stage))) P(shot, "M52", "ride_strike needs motion 52 (h2/cast.json motion, or the shot's stage.motion) — ignored below it"); continue; }
  let S;
  try { S = E.mountShot(shot, dur); } catch (e) { P(shot, "WARN", `mount failed: ${String(e.message || e).slice(0, 160)}`); continue; }
  const SD = E.H2Stage.SADDLE, sum = SD ? SD.summary(S) : { riders: [], warn: [] };
  if (!sum.riders.length) continue;
  out.shots++;
  for (const w of sum.warn) P(shot, /plays as a miss/.test(w) ? "MISS" : "WARN", w);
  const ev = SD.events(S);
  // blows: the contact frame
  for (const e of ev) {
    if (e.kind === "span" || e.kind === "round" || e.T == null) continue;
    out.blows++;
    const A = S.actors[e.by], B = e.target ? S.actors[e.target] : null, tgName = e.crowd ? `crowd ${e.crowd.c} #${e.crowd.i}` : e.target;
    if (!A) continue;
    try { E.render(S, Math.min(dur - 1e-3, Math.max(0, e.T))); } catch (er) { P(shot, "WARN", `render at ${e.T.toFixed(2)} failed: ${String(er.message || er).slice(0, 120)}`); continue; }
    const headPx = e.crowd ? SD.tgt(S, e.crowd, e.T, "head") : B && B.headPx;
    if (!A.J || !A.cur || !headPx) { out.info.push({ shot: shot.id, msg: `${e.by} ${e.kind} @${e.T.toFixed(2)} (${e.weapon})${e.miss ? " MISS" : ""}` }); continue; }
    const Z = SD.jointsAt(S, A, e.T);
    if (!Z) continue;
    const hs = Z.F.hs, h = Z.J.hand[1], el = Z.J.elbow[1], a = Math.atan2(h[1] - el[1], h[0] - el[0]);
    const b = (sum.riders.find((r) => r.key === e.by) || { blows: [] }).blows.find((x) => Math.abs(x.t - e.T) < 0.002) || {};
    const len = (A._sd52.blows.find((x) => Math.abs(x.tc - e.T) < 0.002) || {}).len || 0;
    const tip = [h[0] + Math.cos(a) * len, h[1] + Math.sin(a) * len];
    const W = (q) => SD.toWorld(Z.F, q);
    const gap = segDist(headPx, W(h), W(tip)) / hs - 9; // − the head's radius
    const line = `${e.by} ${e.kind}${b.two ? " (two hands)" : ""} @${e.T.toFixed(2)} ${e.weapon} → ${tgName}: ${Math.max(0, gap).toFixed(1)} units off the head${e.miss ? (e.level ? " (a miss: the level's)" : " (a miss)") : e.kill ? " · kill" : " · knock-down"}`;
    if (!e.miss && gap > GAP) P(shot, "REACH", line, e.T);
    else out.info.push({ shot: shot.id, msg: line });
  }
  // kill spacing by level × weapon (the hero's level from h2/cast.json characters.<id>.combat, a shot's stage.combat.<key>)
  for (const R of sum.riders) {
    const A = S.actors[R.key], who = String((A && A.who) || R.key).split("@")[0], c0 = (shot.stage.combat || {})[R.key] || ((cast.characters || {})[who] || {}).combat, lv = c0 ? (typeof c0 === "string" ? c0 : c0.level) : null;
    if (!lv) continue;
    const kills = ev.filter((e) => e.by === R.key && e.kill).sort((a, b) => a.T - b.T);
    for (let i = 1; i < kills.length; i++) { const L = limitFor(lv, tierOf(kills[i].weapon)), gap = kills[i].T - kills[i - 1].T; if (L && gap < L.gap - 0.03) P(shot, "FAST", `${R.key} kills at ${kills[i - 1].T.toFixed(2)} and ${kills[i].T.toFixed(2)} s from the seat (${gap.toFixed(2)} s apart) — ${lv} with a ${kills[i].weapon} needs ≥ ${L.gap} s (a slower machine, the dead further apart)`, kills[i].T); }
  }
  // long-gun rounds / bolts: the bore at the release
  for (const R of sum.riders) {
    const A = S.actors[R.key], Pl = A && A._sd52;
    if (!Pl) continue;
    for (const a of Pl.aims) for (const T of a.kicks || []) {
      out.rounds++;
      const g = (() => { let x = a.tg[0][1]; for (const [t0, v] of a.tg) { if (t0 > T) break; x = v; } return x; })();
      try { E.render(S, Math.min(dur - 1e-3, Math.max(0, T - 0.004))); } catch (er) { continue; }
      const B = typeof g === "string" ? S.actors[g] : null, cm = g && typeof g === "object" && !Array.isArray(g) && g.c != null, Z = SD.jointsAt(S, A, T - 0.004);
      if (!Z || Z.J.aim == null) { P(shot, "BORE", `${R.key} round @${T.toFixed(2)}: no aimed gun in hand 1`); continue; }
      const tp = B ? B.headPx : cm ? SD.tgt(S, g, T - 0.004, a.pt) : Array.isArray(g) ? g : null;
      if (!tp) continue;
      const hs = Z.F.hs, h = Z.J.hand[1], hw = SD.toWorld(Z.F, h), mz = SD.toWorld(Z.F, [h[0] + 30 * Math.cos(Z.J.aim * Math.PI / 180), h[1] + 30 * Math.sin(Z.J.aim * Math.PI / 180)]), ang = Math.atan2(mz[1] - hw[1], mz[0] - hw[0]);
      const off = lineDist(tp, hw, ang) / hs;
      const line = `${R.key} ${a.bolt ? "bolt" : "round"} @${T.toFixed(2)} (${a.two ? "both hands" : "one arm"}) → ${Array.isArray(g) ? "point" : cm ? `crowd ${g.c} #${g.i}` : g}: bore ${off.toFixed(1)} units off`;
      if (off > GAP * 2) P(shot, "BORE", line, T); else out.info.push({ shot: shot.id, msg: line });
    }
  }
}

if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(out.problems, null, 1));
console.log(`saddle-check: ${out.shots} shot(s) · ${out.blows} blow(s) · ${out.rounds} long-gun round(s) / bolt(s) from the seat`);
if (args.all || args.verbose) for (const i of out.info) console.log(`  · ${i.shot}: ${i.msg}`);
for (const p of out.problems) console.log(`${p.code.padEnd(6)} ${p.id} ${p.vt}: ${p.msg}`);
const bad = out.problems.filter((p) => p.code !== "WARN").length;
console.log(bad ? `saddle-check: ${bad} problem(s)` : `saddle-check: clean${out.problems.length ? ` (${out.problems.length} warning(s))` : ""}`);
process.exit(bad && !REPORT ? 1 : 0);
