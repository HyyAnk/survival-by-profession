#!/usr/bin/env node
// stealth-check.mjs — the stealth gate (stealth pass 2026-11-24, no motion level; guide/stealth.md). Every shot with stealth in it (a hide /
// sneak_to / misstep / distract / peek / play_dead / hold_breath / near_miss / sniff / search / noise step, an `aware` actor or crowd,
// stage.aware / stealth / noises / pov_mask) is mounted in the engine, which simulates what the dead hear and see, and checked:
//   SEEN     a hider / sneaker in an aware dead one's sight cone with a clear line, well visible (≥ 0.3) and within 4 m for ≥ 0.5 s, and NOT
//            spotted (the dead one's `aware.spot: false`, a scripted near_miss / sniff over him …) — the picture says he would be seen: get him
//            lower (st_crouch / st_back_cover / prone), right against the cover, out of the cone, or let him be spotted (and react)
//   SPOTTED  a living actor spotted by the dead in a shot that does not expect it (no dead one's `aware.spot`, no stage.stealth.spot: "ok")
//            and who does not react within 1.5 s (a run / sprint go, a blow, a round) — fix the hiding (SEEN rules) or play the spotting
//   UNHEARD  a noise (misstep, thrown thing landing, shout / talk, gunshot, door, glass, blast, a noise step) that carries to a dead one who
//            cannot react: `aware: false` in a stealth shot — it would hear it; make it aware (or move it out of the radius)
//   NOSPOT   a hiding spot with nothing to hide behind: `behind` with no plate cut-out / solid obstacle / tall_grass in front of him (a counter,
//            a wall, a car …) within ≈ 1.2 m, `under_table` / `under_bed` / `under_car` / `in_vehicle` with no `obj` and no cut-out over him,
//            `tall_grass` with no tall_grass object round him
//   BODIES   play_dead with no lying figure within 2 m (a crowd behavior lie / slump, a dead actor down) — "among bodies" needs the bodies
//   WARN     the engine's own warnings (an unknown spot, a missing obj / target, a watcher that never looked away …)
// Usage: node pipeline/h2/stealth-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--report] [--json <out>] [--verbose]
// Clean = the summary line only. Exit 1 on any issue.
import fs from "node:fs";
import path from "node:path";
import { loadEngine, figureBox } from "./engine-node.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && !/\.json$/.test(a)) || args[0];
if (!dir) { console.error("usage: stealth-check.mjs <ep dir> [--part N | --file <part file>] [--report] [--json <out>]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = opt("--part", null), FILE = opt("--file", null), JOUT = opt("--json", null), VERB = args.includes("--verbose");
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
shots = shots.filter((s) => s.stage && s.stage.plate && s.stage.look !== "recap");

const KEYS = ["sneak_to", "misstep", "distract", "peek", "play_dead", "hold_breath", "near_miss", "sniff", "search"];
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const stealthy = (s) => {
  const st = s.stage;
  if (st.stealth || st.aware || Array.isArray(st.noises) || st.pov_mask || st.hide_carry) return true;
  if ((st.crowd || []).some((C) => C && C.aware != null && C.aware !== false)) return true;
  return (st.actors || []).some((a) => (a.aware != null && a.aware !== false) || (a.do || []).some((q) => (isObj(q.hide) && q.hide.spot) || isObj(q.noise) || KEYS.some((k) => q[k] != null && q[k] !== false)));
};
const todo = shots.filter(stealthy);
if (!todo.length) { console.log("stealth-check: no stealth in these shots"); if (JOUT) fs.writeFileSync(JOUT, "[]"); process.exit(0); }

const E = loadEngine(dir);
const ST = E.H2Stage.STEALTH;
const rows = [];
const add = (code, s, who, t, msg) => rows.push({ code, id: t != null ? takeIdAt(s, t) : s.id, vt: fmt((s.start ?? 0) + (t || 0)), who, t: t == null ? null : +t.toFixed(1), msg });
const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0)) || 4;
const DT = 0.1, FOC = 1700, FIG = 1.75;
const toM = (b) => { const z = (FOC * FIG) / Math.max(1, b.h); return { x: ((b.x - 960) * z) / FOC, z }; };
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
for (const s of todo) {
  const dur = durOf(s);
  let S;
  try { S = E.mountShot(s, dur); } catch (e) { add("WARN", s, "-", null, `engine error: ${String((e && e.message) || e).slice(0, 140)}`); continue; }
  const R = ST.report(S);
  for (const w of ST.warn(S)) add("WARN", s, "-", null, w);
  if (!R) continue;
  const st = s.stage, okSpot = (isObj(st.stealth) && st.stealth.spot === "ok") || (st.actors || []).some((a) => isObj(a.aware) && a.aware.spot != null) || (st.crowd || []).some((C) => isObj(C.aware) && C.aware.spot != null) || (isObj(st.aware) && st.aware.spot != null);
  // ---- SEEN / SPOTTED per living actor
  for (const key of Object.keys(R.T)) {
    const A = S.actors[key];
    let run = 0, t0 = null, worst = 0, flagged = false;
    for (let i = 0; i < R.N; i++) {
      const t = i * DT, h = ST.heroAt(S, key, t);
      const bad = h && h.mode !== "open" && h.mode !== "off" && !h.spotted && h.vis >= 0.3 && h.near != null && h.near <= 4;
      const spotSoon = R.seen[key] && R.seen[key].spotT != null && R.seen[key].spotT <= t + 1.5; // it leads to a spot: SPOTTED's business
      if (bad && !spotSoon) { if (!run) t0 = t; run += DT; worst = Math.max(worst, h.vis); if (run >= 0.5 && !flagged) { flagged = true; add("SEEN", s, key, t0, `${key} (${h.mode}${h.hide ? " " + h.hide : ""}) in an aware dead one's sight, ${h.near.toFixed(1)} m, clear line (visibility ${worst.toFixed(2)}) for ≥ 0.5 s but not spotted — lower / closer to the cover / out of the cone, or let him be spotted`); } }
      else run = 0;
    }
    const sn = R.seen[key];
    if (sn && sn.spotT != null && !okSpot) {
      const ts = sn.spotT, react = (A.do || []).some((q) => q.t >= ts - 0.1 && q.t <= ts + 1.5 && ((q.go && /run|sprint|lowrun/.test(q.go.gait || "")) || q.strike || q.combo)) || (st.objects || []).some((o) => o.type === "gunfire" && o.actor === key && (o.at ?? 0) >= ts - 0.1 && (o.at ?? 0) <= ts + 1.5);
      if (!react) add("SPOTTED", s, key, ts, `${key} spotted by ${sn.spottedBy} at ${ts.toFixed(1)} s and does nothing within 1.5 s — hide him better, or play it: the dead charge (aware.spot / stage.stealth.spot: "ok") and he runs / fights`);
    }
  }
  // ---- UNHEARD: dead in a noise's radius that are not aware
  const awareIds = new Set(ST.awareIds(S));
  const noises = R.noises.filter((n) => n.kind !== "step");
  if (noises.length) {
    const nonAware = [];
    for (const A of S.list) if (A.spec && A.spec.kind === "zombie" && !awareIds.has("a:" + A.key)) nonAware.push({ id: A.key, F: () => A.F });
    S.crowds.forEach((cw, ci) => { if (cw.C.kind !== "zombie") return; cw.m.forEach((m, mi) => { if (!awareIds.has(`c${ci}:${mi}`)) nonAware.push({ id: `crowd ${ci} #${mi}`, F: () => m.F }); }); });
    if (nonAware.length) for (const n of noises) {
      if (n.t < 0 || n.t > dur) continue;
      E.render(S, Math.min(dur - 0.01, n.t));
      for (const d of nonAware) { const b = figureBox(d.F()); if (!b || b.h < 4) continue; const dm = ST.distM(S, [b.x, b.y], [n.x, n.y]); if (dm <= n.r) { add("UNHEARD", s, d.id, n.t, `${n.kind} (${n.r.toFixed(0)} m) at ${n.t.toFixed(1)} s reaches ${d.id} (≈ ${dm.toFixed(1)} m), which is not aware (aware: false) — it would hear it`); break; } }
    }
  }
  // ---- NOSPOT / BODIES per hiding window
  const blk = ST.blockers(S);
  for (const w of ST.hides(S)) {
    const sc = ST.scale(S, w.x, w.y);
    if (w.kind === "behind") {
      const near = blk.some((B) => { const xs = B.poly.map((p) => p[0]); if (w.x < Math.min(...xs) - 20 || w.x > Math.max(...xs) + 20) return false; const k = sc || 1, dz = Math.abs(B.z - w.y) / Math.max(1, k * 100) * FIG; return dz < 1.2 || (B.z > w.y && inPoly([w.x, w.y - 30 * k], B.poly)); });
      if (!near && !w.obj) add("NOSPOT", s, w.key, w.t0, `${w.key} hides "behind" at [${Math.round(w.x)}, ${Math.round(w.y)}] with no cut-out / solid obstacle / grass within ≈ 1.2 m in front of him — a counter / wall / car in the plate (fg cut-out, plates_meta obstacle) or another spot`);
    } else if (/^(under_table|under_bed|under_car|in_vehicle)$/.test(w.kind)) {
      if (!w.obj && !ST.covered(S, w.x, w.y, 0.12, 0.06)) add("NOSPOT", s, w.key, w.t0, `${w.key} hides "${w.kind}" with no obj and no cut-out over him — name the table / bed / vehicle object (obj) or a painted one with a cut-out`);
    } else if (w.kind === "tall_grass") {
      const g = S.objs.some((ob) => ob.o.type === "tall_grass" && Math.abs(ob.o.x - w.x) <= (ob.o.w || 300) / 2 + 20 && ob.o.y >= w.y - 4 && ob.o.y - w.y < 120);
      if (!g && !/grass|reed|field|meadow/.test(S.plate)) add("NOSPOT", s, w.key, w.t0, `${w.key} hides in "tall_grass" with no tall_grass object in front of him (its y just below his feet)`);
    } else if (w.kind === "among_bodies") {
      E.render(S, Math.min(dur - 0.01, w.t0 + 0.1));
      const me = S.actors[w.key], mb = me && figureBox(me.F); if (!mb) continue;
      let bodies = 0;
      const check = (F) => { const b = figureBox(F); if (!b || !F.J || !F.J.head) return; if (F.J.head.c[1] < -40) return; const a = toM(b), c = toM(mb); if (Math.hypot(a.x - c.x, a.z - c.z) < 2) bodies++; };
      for (const A of S.list) if (A !== me && A.F) check(A.F);
      for (const cw of S.crowds) for (const m of cw.m) check(m.F);
      if (!bodies) add("BODIES", s, w.key, w.t0, `${w.key} plays dead with no lying figure within 2 m — put bodies round them (a crowd behavior "lie", dead actors down)`);
    }
  }
  if (VERB) { const ev = R.agents.flatMap((g) => g.ev.map((e) => `${e.t.toFixed(1)} ${g.id} ${e.kind}`)).sort((a, b) => parseFloat(a) - parseFloat(b)); console.log(`  ${s.id}: ${ev.join(" · ") || "no reactions"}`); }
}
const issues = rows.filter((r) => r.code !== "INFO");
for (const r of rows) console.log(`${r.code} ${r.id} · ${r.vt}${r.t != null ? ` (+${r.t}s)` : ""} · ${r.who}: ${r.msg}`);
console.log(issues.length ? `stealth-check: ${issues.length} issue(s) in ${todo.length} stealth shot(s)` : `stealth-check: clean (${todo.length} stealth shot(s))`);
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(rows, null, 1));
process.exit(issues.length && !args.includes("--report") ? 1 : 0);
