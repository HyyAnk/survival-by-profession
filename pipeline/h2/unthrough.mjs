#!/usr/bin/env node
// H2 — UNTHROUGH: nobody walks through a measured fence / wall / barrier (gate-fix pass 2026-12-03: cross-check THROUGH failed 61 % of
// its runs, 159 rows, fixed by hand). Reads cross-check's THROUGH rows for the target file(s) and rewrites the `go` that carries the figure
// across the obstacle's foot line, keeping the go's start, its arrival spot and (as near as the move allows) its arrival time:
//   gap     the obstacle has an open `gaps` span close by (detour ≤ 25 %) → the go is split in two legs through the gap's middle
//   cross   a living figure, nothing else on its timeline during the go → `cross: { obstacle, at: u }` (the engine picks vault / mantle /
//           climb_over from the height, level and injury) started early enough to land on time, then a go on to the old spot
//           (or `cross.to` = the old spot when it lands next to it)
//   gap     any gap span (a longer detour), then
//   round   round the nearer end of the obstacle's foot line (two legs) — the dead only ever get gap / round (they cannot climb)
// A leg too fast for the figure (the living ≤ 3.0 heights / s, the dead ≤ 3.2) starts earlier (never before the previous step ends), a
// living walk over 1.8 heights / s becomes a run. Every candidate is mounted and drawn at 10 fps (cross-check's own THROUGH scan + the
// climb pass's HANDS / HIGH / INJURY / LONGGUN / DEAD … rows) and kept only when that figure no longer walks through, no other row of the
// shot appears and it still reaches the old spot. Anything else is listed for a hand fix (press for the dead, a different route …).
//   node pipeline/h2/unthrough.mjs <ep dir> (--part N | --parts N,M | --file h2/parts/<f>.json) [--write] [--json out.json]
//   (no --write = the list only; backup h2/parts/_bak/_bak_unthrough_<file>) — then: node pipeline/h2/cross-check.mjs <ep dir> --file …
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadEngine } from "./engine-node.mjs";
import { takeView } from "./takes.mjs";
import { compactJson } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--") && !/\.json$/.test(a) && !/^[\d,]+$/.test(a)) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const write = args.includes("--write"), FILE = opt("file"), JOUT = opt("json");
const PARTS = (opt("parts") || opt("part") || "").split(",").filter(Boolean).map(Number);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const pad2 = (n) => String(n).padStart(2, "0");
const pdir = path.join(dir, "h2", "parts");
const targets = FILE ? [FILE] : fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f) && (!PARTS.length || PARTS.includes(+f.slice(1, 3)))).sort().map((f) => path.join("h2", "parts", f));
const label = FILE ? FILE : PARTS.length ? `part${PARTS.length > 1 ? "s" : ""} ${PARTS.join(",")}` : "all parts";
const rj = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const clone = (v) => JSON.parse(JSON.stringify(v));
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000, R0 = Math.round;
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const keyOf = (a) => a.key || String(a.who || "").split("@")[0];
const plan = rj(path.join(dir, "shots.json"), { shots: [] });
const metaObj = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));
const E = loadEngine(dir), H2S = E.H2Stage;
if (!H2S.CLIMB) { console.error("unthrough: the engine has no climb pass (node pipeline/run.mjs h2-bundle)"); process.exit(1); }

// ------------------------------------------------------------------ cross-check's THROUGH scan, in process (+ the climb pass's rows)
const segX = (p1, p2, q1, q2) => {
  const r = [p2[0] - p1[0], p2[1] - p1[1]], d = [q2[0] - q1[0], q2[1] - q1[1]], den = r[0] * d[1] - r[1] * d[0];
  if (Math.abs(den) < 1e-9) return null;
  const w = [q1[0] - p1[0], q1[1] - p1[1]], t = (w[0] * d[1] - w[1] * d[0]) / den, u = (w[0] * r[1] - w[1] * r[0]) / den;
  return t > 0 && t <= 1 && u >= 0 && u <= 1 ? u : null;
};
function pushDown(S, ob, t) {
  const P = H2S.PUSH; if (!P || !P.state) return false;
  for (const x of S._cp48items || []) { const it = x.it, o = it && it.o; if (!o || !(it.obstacle === ob.name || o.name === ob.name || o.id === ob.name)) continue; const st = P.state(o, t); if (st && st.ang > 45) return true; }
  return false;
}
const viewOf = (s) => takeView([{ ...(metaObj[s.id] || {}), ...s }], metaObj)[0];
const durOf = (v) => v.dur || ((v.end ?? 0) - (v.start ?? 0)) || 4;
function mount(s) { const v = viewOf(s), dur = durOf(v), S = E.mountShot(v, dur); return { S, dur, clk: E.clock(S, dur) }; }
function scan(s) {
  const { S, dur, clk } = mount(s), C = H2S.CLIMB, rows = [];
  for (const w of S._clwarn || []) rows.push({ code: /INJURY/.test(w) ? "INJURY" : /LONGGUN/.test(w) ? "LONGGUN" : /DEAD/.test(w) ? "DEAD" : /no obstacle/.test(w) ? "NOOB" : /too high|reads better|bad arm cannot|bad arm on a/.test(w) ? "HIGH" : "WARN", key: String(w).split(":")[0] });
  const obs = Object.values(C.obstacles(S)).filter((o) => !o.K.vert && o.kind !== "roof_edge");
  const plans = S._clPlans || [], prev = {}, said = new Set(), lineAt = new Map();
  for (let t = 0; t <= dur + 1e-6; t += 0.1) {
    try { E.render(S, t); } catch { rows.push({ code: "WARN", key: "-" }); break; }
    for (const A of S.list) {
      const c = A.cur; if (!c || c.hidden || A.ride || !Number.isFinite(c.x)) { delete prev[A.key]; continue; }
      const p = [c.x, c.y], q = prev[A.key]; prev[A.key] = p;
      if (!q || (typeof c.ground === "string" && c.ground.startsWith("ob:"))) continue;
      for (const ob of obs) {
        let line = ob.line;
        if (ob.src === "obj" && ob.obj && ob.obj.type === "furniture" && H2S.GUNRACK) { const k = ob.name + "@" + t.toFixed(1); if (!lineAt.has(k)) { const r = H2S.GUNRACK.obAt(S, ob.obj, t); lineAt.set(k, r && r.line); } line = lineAt.get(k) || ob.line; }
        const u = segX(q, p, line[0], line[1]); if (u == null) continue;
        if ((ob.gaps || []).some(([a, b]) => u >= a && u <= b)) continue;
        if (C.stands && !C.stands(ob, t)) continue;
        if (pushDown(S, ob, t)) continue;
        if (plans.some((P) => P.A === A && P.ob.name === ob.name && t >= P.tA - 0.25 && t <= P.t1 + 0.35)) continue;
        if (c.down || c.haul) continue;
        if (ob.kind === "sill" && A.spec && A.spec.kind === "zombie") continue;
        const k = A.key + "|" + ob.name; if (said.has(k)) continue; said.add(k);
        rows.push({ code: "THROUGH", key: A.key, ob: ob.name, t: r2(t), u });
      }
    }
  }
  for (const r of C.check(S)) rows.push({ code: r.code, key: r.actor });
  return { rows, S, dur, clk };
}
const figH = (A) => 100 * (A.hsNow || (A.cur && A.cur.sNow) || 1) * ((A.spec && A.spec.height) || 1);
function at(M, key, T) { // stage time T → { p, fh } of actor key
  const ts = M.clk.toShot(T); E.render(M.S, ts == null ? Math.max(0, Math.min(M.dur, T)) : ts);
  const A = M.S.list.find((x) => x.key === key), c = A && A.cur; if (!c || !Number.isFinite(c.x)) return null;
  return { p: [c.x, c.y], fh: figH(A), A };
}
const counts = (rows) => rows.reduce((o, r) => { o[r.code] = (o[r.code] || 0) + 1; return o; }, {});

// ------------------------------------------------------------------ one THROUGH row → candidate edits, each verified
const SOFT = /^(t|look|face|expr|mouth|say|talk|blink|eyes|brow|head|pose|blend)$/; // steps that may ride over a crossing (the climb pass drives the body while it climbs; a pose lands after)
function fixRow(work, row, before) {
  const pa = (work.stage.actors || []).find((a) => keyOf(a) === row.key);
  if (!pa) return { why: "actor not in this file's stage (a take follower / crowd member?)" };
  const M0 = mount(work), ts = M0.clk.toStage(row.t);
  const steps = (pa.do || []).filter((q) => q && typeof q.t === "number");
  const g = steps.filter((q) => q.go && q.t <= ts + 0.05 && ts <= q.t + (typeof q.go.dur === "number" ? q.go.dur : 3) + 0.12).sort((a, b) => b.t - a.t)[0];
  if (!g) return { why: "no go step carries it there (moved by a chase / attach / carry / its start spot)" };
  const t0 = g.t;
  const s0 = at(M0, row.key, t0 + 0.001); if (!s0) return { why: "not drawn at the go's start" };
  let T = typeof g.go.dur === "number" ? t0 + g.go.dur : null;
  if (T == null) { let last = s0.p; for (let t = t0 + 0.1; t <= M0.dur + 1e-6; t += 0.1) { const z = at(M0, row.key, t); if (!z) break; if (dist(z.p, last) < 0.5) { T = t - 0.1; break; } last = z.p; } if (T == null) return { why: "go has no dur and never stops" }; }
  const sT = at(M0, row.key, T); if (!sT) return { why: "not drawn at the go's arrival" };
  const Q0 = s0.p, PT = Array.isArray(g.go.to) && g.go.to.length >= 2 && typeof g.go.to[0] === "number" ? g.go.to.slice(0, 2) : sT.p;
  const A = s0.A, isZ = A.spec && A.spec.kind === "zombie", fh = Math.min(s0.fh, sT.fh), d = Math.max(0.2, T - t0);
  const ob = H2S.CLIMB.obstacles(M0.S)[row.ob]; if (!ob) return { why: `obstacle ${row.ob} not found on the mounted shot` };
  const prevEnd = Math.max(0, ...steps.filter((q) => q !== g && q.t < t0 - 1e-6).map((q) => q.t + (q.go && typeof q.go.dur === "number" ? q.go.dur : 0))) + (steps.some((q) => q !== g && q.t < t0 - 1e-6) ? 0.05 : 0);
  const busy = steps.some((q) => q !== g && q.t > t0 + 1e-6 && q.t < T - 1e-6 && Object.keys(q).some((k) => !SOFT.test(k)));
  const others = (pa.do || []).filter((q) => q !== g);
  const nextT = Math.min(Infinity, ...steps.filter((q) => q !== g && q.t >= T - 1e-6 && Object.keys(q).some((k) => !SOFT.test(k))).map((q) => q.t)); // its next action: a late landing must come before it
  const lerpL = (u) => [ob.line[0][0] + (ob.line[1][0] - ob.line[0][0]) * u, ob.line[0][1] + (ob.line[1][1] - ob.line[0][1]) * u];
  const L = dist(ob.line[0], ob.line[1]) || 1, dirL = [(ob.line[1][0] - ob.line[0][0]) / L, (ob.line[1][1] - ob.line[0][1]) / L];
  const uC = row.u ?? 0.5, vmax = isZ ? 3.2 : 3.0;
  const cands = [], nulls = [];
  // a route through waypoint W in two legs (same start time if the speed allows, else earlier)
  const legs = (W, rule) => {
    const L1 = dist(Q0, W), L2 = dist(W, PT), Lt = L1 + L2; if (Lt < 1) return null;
    let tc = t0, avail = T - tc;
    if (Lt / avail / fh > vmax) { tc = Math.max(prevEnd, T - Lt / (0.95 * vmax * fh)); avail = T - tc; if (Lt / avail / fh > vmax + 1e-3) { nulls.push(`${rule}: too far for the time (${(Lt / avail / fh).toFixed(1)} heights / s)`); return null; } }
    const v = Lt / avail / fh, { to, dur, ...rest } = g.go; void to; void dur;
    let gait = rest.gait;
    if (!isZ && v > 1.8 && !/run|sprint/.test(gait || "")) gait = "run";
    if (isZ && v > 1.6 && (!gait || /shamble|walk/.test(gait))) gait = "run";
    const d1 = r2(avail * L1 / Lt), go1 = { ...rest, to: [R0(W[0]), R0(W[1])], dur: Math.max(0.1, d1) }, go2 = { ...g.go, dur: Math.max(0.1, r2(avail - d1)) };
    if (gait) { go1.gait = gait; go2.gait = gait; }
    const { go: _g, ...gRest } = g; void _g;
    return { rule, T, steps: [...others, { ...gRest, t: r3(tc), go: go1 }, { t: r3(tc + d1), go: go2 }] };
  };
  const gaps = (ob.gaps || []).map(([a, b]) => { const w = b - a, uG = Math.min(b - 0.3 * w, Math.max(a + 0.3 * w, uC)); const W = lerpL(uG); return { uG, W, len: dist(Q0, W) + dist(W, PT) }; }).sort((a, b) => a.len - b.len);
  const direct = dist(Q0, PT) || 1;
  // a tiny move (a hop in place, a shuffle) that ends just over the foot line: the same go ends 3 px short of it instead
  const nL = [-dirL[1], dirL[0]], sd = (p) => (p[0] - ob.line[0][0]) * nL[0] + (p[1] - ob.line[0][1]) * nL[1], sP = sd(PT);
  if (sd(Q0) * sP > 0) return { why: `the go starts and ends on the same side of ${row.ob} (${g.go.gait || "go"}: its arc / reach goes over the foot line — move the spot off the line or check it by eye)` };
  const PTn = [PT[0] - nL[0] * (sP + Math.sign(sP) * 3), PT[1] - nL[1] * (sP + Math.sign(sP) * 3)];
  if (direct < 0.3 * fh && sP && dist(PT, PTn) <= Math.max(6, 0.1 * fh)) cands.push(() => ({ rule: "stops short of the line", T, steps: [...others, { ...g, go: { ...g.go, to: [R0(PTn[0]), R0(PTn[1])] } }] }));
  for (const G of gaps) if (G.len <= 1.25 * direct) cands.push(() => legs(G.W, `gap ${G.uG.toFixed(2)}`));
  if (!isZ && !busy) cands.push(() => crossCand()); else if (!isZ) nulls.push(`cross: skipped (${[...new Set(steps.filter((q) => q !== g && q.t > t0 + 1e-6 && q.t < T - 1e-6).flatMap((q) => Object.keys(q).filter((k) => !SOFT.test(k))))].join("/")} during the go)`), cands.unshift(() => null);
  for (const G of gaps) if (G.len > 1.25 * direct) cands.push(() => legs(G.W, `gap ${G.uG.toFixed(2)} (detour)`));
  const m = 0.5 * fh + 12, ends = [[ob.line[0][0] - dirL[0] * m, ob.line[0][1] - dirL[1] * m], [ob.line[1][0] + dirL[0] * m, ob.line[1][1] + dirL[1] * m]].sort((a, b) => dist(Q0, a) + dist(a, PT) - dist(Q0, b) - dist(b, PT));
  for (const W of ends) cands.push(() => legs(W, `round the ${W === ends[0] ? "near" : "far"} end`));
  // the crossing: start it early enough to land, then on to the old spot
  function crossCand() {
    const mk = (tc, extra) => { const { go: _g, ...gRest } = g; void _g; return [...others, { ...gRest, t: r3(tc), cross: { obstacle: row.ob, at: r3(uC), ...(g.go.gait && /run|sprint|walk/.test(g.go.gait) ? { gait: g.go.gait } : {}), ...extra } }]; };
    const planOf = (stepsX) => { const w2 = clone(work), a2 = w2.stage.actors.find((a) => keyOf(a) === row.key); a2.do = stepsX; const M = mount(w2); return (M.S._clPlans || []).filter((P) => P.A && P.A.key === row.key && P.ob.name === row.ob).sort((a, b) => Math.abs(a.tA - t0) - Math.abs(b.tA - t0))[0]; };
    const P0 = planOf(mk(t0, {})); if (!P0) { nulls.push("cross: the climb pass made no plan"); return null; }
    const total = P0.t1 - t0, dP = dist(P0.P1, PT), vpx = Math.max(dist(Q0, PT) / d, 1.3 * fh);
    const land = dP < 0.35 * fh, goDur = land ? 0 : Math.max(0.3, dP / vpx);
    const tc = Math.min(t0 + 0.4, Math.max(prevEnd, T - total - goDur));
    const extra = land ? { to: [R0(PT[0]), R0(PT[1])] } : {};
    let stepsX = mk(tc, extra);
    const P1 = planOf(stepsX); if (!P1) { nulls.push("cross: the climb pass made no plan"); return null; }
    let arr = P1.t1;
    if (!land) {
      const gd = r2(Math.max(goDur, Math.min(T - P1.t1 - 0.02, dP / (0.9 * fh))));
      stepsX = [...stepsX, { t: r3(P1.t1 + 0.02), go: { ...g.go, dur: Math.max(0.2, gd) } }];
      arr = P1.t1 + 0.02 + gd;
    }
    return { rule: `cross (${P1.how || "auto"}${land ? ", lands on the spot" : ""})`, T: Math.max(T, arr), steps: stepsX.sort((a, b) => (a.t ?? 0) - (b.t ?? 0)) };
  }
  const bThrough = before.filter((r) => r.code === "THROUGH").length, bc = counts(before.filter((r) => r.code !== "THROUGH"));
  const tried = [];
  for (const mkC of cands) {
    let c; try { c = mkC(); } catch (e) { tried.push(`error ${e.message}`); continue; } if (!c) { tried.push(nulls.shift() || "a candidate did not fit"); continue; }
    const trial = clone(work), ta = trial.stage.actors.find((a) => keyOf(a) === row.key); ta.do = c.steps.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
    let R; try { R = scan(trial); } catch (e) { tried.push(`${c.rule}: mount ${e.message}`); continue; }
    const aT = R.rows.filter((r) => r.code === "THROUGH"), ac = counts(R.rows.filter((r) => r.code !== "THROUGH"));
    if (aT.some((r) => r.key === row.key && r.ob === row.ob) || aT.length >= bThrough) { tried.push(`${c.rule}: still through`); continue; }
    if (Object.entries(ac).some(([k, v]) => v > (bc[k] || 0))) { tried.push(`${c.rule}: new ${Object.keys(ac).filter((k) => ac[k] > (bc[k] || 0)).join("/")}`); continue; }
    if (c.T > T + 0.05 && c.T > nextT - 0.05) { tried.push(`${c.rule}: lands at ${c.T.toFixed(2)} s, after its next step (${nextT} s)`); continue; }
    const z = at(R, row.key, Math.min(R.dur, c.T + 0.05)); if (!z || dist(z.p, PT) > Math.max(8, 0.12 * fh)) { tried.push(`${c.rule}: misses the old spot`); continue; }
    return { ok: true, work: trial, rows: R.rows, rule: c.rule, late: r2(Math.max(0, c.T - T)) };
  }
  return { why: tried.length ? tried.join(" · ") : isZ ? "the dead: no gap / no way round (press at it?)" : busy ? "other actions during the go and no gap / way round" : "no candidate" };
}

// ------------------------------------------------------------------ run
const fixed = [], hand = [];
let found = 0, nFiles = 0;
for (const rel of targets) {
  const abs = path.isAbsolute(rel) ? rel : path.join(dir, rel);
  if (!fs.existsSync(abs)) { console.error(`unthrough: no ${rel}`); continue; }
  const jf = path.join(path.dirname(abs), `_unthrough_${process.pid}.json`);
  spawnSync(process.execPath, [path.join(HERE, "cross-check.mjs"), dir, "--file", rel, "--json", jf], { encoding: "utf8", maxBuffer: 1 << 26 });
  const rows = rj(jf, null); fs.rmSync(jf, { force: true });
  if (!rows) { console.error(`unthrough: cross-check failed on ${rel}`); continue; }
  const th = rows.filter((r) => r.code === "THROUGH").map((r) => { const m = /walks through (\S+) \(([^)]*)\) at ([\d.]+) s/.exec(r.msg) || []; return { ...r, ob: m[1], t: +m[3] }; }).filter((r) => r.ob);
  found += th.length; if (!th.length) continue;
  const doc = rj(abs, null), shots = Array.isArray(doc) ? doc : doc.shots;
  let changed = false;
  const byShot = new Map(); for (const r of th) { if (!byShot.has(r.id)) byShot.set(r.id, []); byShot.get(r.id).push(r); }
  for (const [id, list] of byShot) {
    const i = shots.findIndex((s) => s && s.id === id && s.stage);
    if (i < 0) { for (const r of list) hand.push({ ...r, why: "shot not in the file (a take follower?)" }); continue; }
    let work = clone(shots[i]), cur;
    try { cur = scan(work).rows; } catch (e) { for (const r of list) hand.push({ ...r, why: `mount failed: ${e.message}` }); continue; }
    let any = false;
    for (const r0 of list.sort((a, b) => a.t - b.t)) {
      const row = cur.find((x) => x.code === "THROUGH" && x.key === r0.key && x.ob === r0.ob);
      if (!row) { fixed.push({ id, key: r0.key, ob: r0.ob, rule: "cleared by an earlier fix" }); continue; }
      let res; try { res = fixRow(work, row, cur); } catch (e) { res = { why: `error: ${e.message}` }; }
      if (!res.ok) { hand.push({ ...r0, why: res.why }); continue; }
      work = res.work; cur = res.rows; any = true;
      fixed.push({ id, key: r0.key, ob: r0.ob, rule: res.rule, late: res.late });
      console.log(`  THROUGH ${id.padEnd(14)} ${r0.vt || mmss(0)}  ${String(r0.key).padEnd(10)} ${r0.ob} → ${res.rule}${res.late > 0.05 ? ` (arrives ${res.late} s later)` : ""}`);
    }
    if (any) { shots[i] = work; changed = true; }
  }
  if (changed) {
    nFiles++;
    if (write) {
      const bak = path.join(path.dirname(abs), "_bak", `_bak_unthrough_${path.basename(abs)}`); fs.mkdirSync(path.dirname(bak), { recursive: true }); if (!fs.existsSync(bak)) fs.copyFileSync(abs, bak);
      fs.writeFileSync(abs, compactJson(doc) + "\n");
    }
  }
}
for (const h of hand) console.log(`  HAND    ${String(h.id).padEnd(14)} ${h.vt || ""}  ${String(h.key).padEnd(10)} ${h.ob} at ${h.t} s — ${String(h.why).slice(0, 200)}`);
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify({ fixed, hand }, null, 1));
console.log(`unthrough: ${fixed.length} fixed (${Object.entries(fixed.reduce((o, f) => { const k = f.rule.split(/[ (]/)[0]; o[k] = (o[k] || 0) + 1; return o; }, {})).map(([k, v]) => `${k} ${v}`).join(" · ") || "-"}) · ${hand.length} left for a hand fix${write ? ` · ${nFiles} file(s) written (backup _bak_unthrough_<file>)` : " (dry run: --write to apply)"}`);
console.log(`unthrough · ${label} · fixed ${fixed.length} / found ${found} (left: ${found - fixed.length})`);
