#!/usr/bin/env node
// H2 — fixes the mechanical fight-READ rows (gate-fix loop audit 2026-12-03: fight agents ran the gates a median 21 times each,
// hand-editing JSON for OVERLAP / SLOW / FLIP / SKATE / RUSH; unslow.mjs does SLOW, unjig.mjs JITTER — this one does the other four).
// Reads fight-read's rows (--check: the part files + the file laid over them + the carry pass), measures the shot in the engine and
// writes the smallest change that keeps every contact / strike / round time and the END SPOT of the move:
//   SKATE   a held-pose go → the pose drops off the go and is taken on arrival (walking legs); a go with a gait without a cycle → walk /
//           run; a go without `dur` (speed-timed) → its measured dur; a blow's step-in slide → a short walk / run `go` to the spot
//           the step-in reached, ending as the slide began (the strike then has nothing left to slide);
//   RUSH    the go's `dur` grows to ≤ 2.6 heights / s (arrival fixed by a blow after it → it starts earlier; else it arrives later,
//           never past the actor's next move); a walk that fast becomes a run;
//   FLIP    the in-between facing is dropped: the face steps / go facings inside the window hold the facing kept after it (the one
//           the next blow needs), or the window's own facing is held on (a blow inside it needs it);
//   OVERLAP the figure with fewer blows / grips moves 0.25 × its height away from the other along the ground line (its arriving go's
//           target, else a short side step before the overlap), inside the plate's walk area; then the other figure.
// Each fix is verified on its shot (+ the next shot of the file: carry) — fight-read --check and, for a blow shot, reach-check — and
// kept only if its row is gone and no new fight-read row / reach miss appeared; else reverted and listed "left for hand".
// One fix per shot (and never two neighbour shots) per round, ≤ 8 rounds (--rounds N; each = one fight-read + one reach-check run).
//   node pipeline/h2/unread.mjs <ep dir> (--part N | --parts 3,9 | --file h2/parts/<any>.json) [--codes OVERLAP,SKATE,FLIP,RUSH]
//        [--write] [--json out.json]
// No --write = the list (verified the same way); --write applies + backup h2/parts/_bak/_bak_unread_<basename> (inside _bak/: join-parts reads every h2/parts/_*.json as a fragment). --file = a fragment
// (_fight_F##.json, measured over its part like fight-read --check --with) or any part-format file; only that file is written.
// Last line: `unread · <file or part> · fixed K / found M (left: L)`. Exit 0 unless it crashes. Then: part-gates, look at the fights.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadEngine } from "./engine-node.mjs";
import { collapseTakes } from "./takes.mjs";
import { overlayDocs, applyOverlay } from "./part-overlay.mjs";
import { applyCarry } from "./carry.mjs";
import { compactJson } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const write = args.includes("--write"), here = path.dirname(fileURLToPath(import.meta.url));
const CODES = new Set((opt("codes") || "OVERLAP,SKATE,FLIP,RUSH").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean));
const pdir = path.join(dir, "h2", "parts"), planText = fs.readFileSync(path.join(dir, "shots.json"), "utf8");
const planOrder = JSON.parse(planText).shots.map((s) => s.id);
// H2-E043 pass D: a fused take's row names the shot its moment falls in (fight-read takeIdAt) with a video time, so `I.t - start` is that
// shot's own clock; a candidate that would still write a step outside the shot (before 0 / past its end) is refused
const durById = Object.fromEntries(JSON.parse(planText).shots.map((s) => [s.id, (s.end ?? 0) - (s.start ?? 0)]));
const outside = (st, d) => (st.actors || []).reduce((n, a) => n + (a.do || []).filter((q) => typeof q.t === "number" && (q.t < -0.01 || (d > 0 && q.t > d + 0.01))).length, 0);
const r2 = (v) => Math.round(v * 100) / 100, sgn = (v) => (v < 0 ? -1 : 1);
const BLOW = /^(strike|combo|shoot|gunfire|stab|kick|shove|slam|takedown|trip|pin|clinch|fend|pole_hold)$/;
const CYC = /walk|run|sprint|shamble|sneak|limp|trot|crawl|climb|lunge|stagger|swim|wade|jump/;
const isBlow = (q) => Object.keys(q).some((k) => BLOW.test(k));
const keyOf = (a) => a.key || a.who;
const E = loadEngine(dir), ROUNDS = +(opt("rounds") || 6), PAR = Math.max(1, +(opt("par") || 3));

// ---- files to work on ------------------------------------------------------------------------------------------------------------
let files = [];
if (opt("file")) files = [opt("file")];
else {
  const want = opt("parts") ? opt("parts").split(",").map(Number) : opt("part") ? [+opt("part")] : null;
  files = fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f) && (!want || want.includes(+f.match(/\d+/)[0]))).sort().map((f) => `h2/parts/${f}`);
}

// ---- the gates, run as they run in part-gates (subprocess, the working doc as --with / --file) ------------------------------------
const tmpOf = (rel, v = "") => path.join(os.tmpdir(), `unread_${process.pid}${v}_${path.basename(rel)}`);
const dump = (P, tmp) => fs.writeFileSync(tmp, JSON.stringify(Array.isArray(P) ? { shots: P } : P));
const run = (script, argv) => new Promise((res) => {
  const c = spawn(process.execPath, [path.join(here, script), dir, ...argv]); let out = "", err = "";
  c.stdout.on("data", (b) => (out += b)); c.stderr.on("data", (b) => (err += b)); c.on("close", () => res({ out, err }));
});
async function fightRead(tmp, ids) {
  const jf = tmp.replace(/\.json$/, "") + "_rows.json"; fs.rmSync(jf, { force: true });
  const r = await run("fight-read.mjs", ["--check", "--report", "--json", jf, "--with", tmp, ...(ids ? ["--shots", [...ids].join(",")] : [])]);
  if (!fs.existsSync(jf)) throw new Error(`fight-read failed: ${(r.err || r.out || "").slice(-300)}`);
  const rows = JSON.parse(fs.readFileSync(jf, "utf8")); fs.rmSync(jf, { force: true }); return rows;
}
async function reachMiss(tmp, ids) {
  const out = {}; if (!ids.size) return out;
  const r = await run("reach-check.mjs", ["--file", tmp, "--shots", [...ids].join(",")]);
  let cur = null;
  for (const ln of String(r.out || "").split(/\r?\n/)) { const m = /^(\S+): \d+ blows/.exec(ln); if (m) { cur = m[1]; out[cur] = out[cur] || 0; } else if (cur && /^\s+!/.test(ln)) out[cur]++; }
  return out;
}

// carry --check (its JUMP / POP / STATE … boundary notes, by the shot after the cut) and action-detail (IDLE …, by shot): a fix must not
// add one — a moved start can turn a run-on into a hard cut, a side step can leave a figure idle
async function carryRows(tmp) {
  const r = await run("carry.mjs", ["--check", "--with", tmp]);
  return String(r.out || "").split(/\r?\n/).map((ln) => /^\[[^\]]*\]\s+(POP|JUMP|STATE|DEAD_IDLE|ERROR|POP_VEHICLE)\s+(\S+)/.exec(ln)).filter(Boolean).map((m) => ({ code: m[1], id: m[2] }));
}
// (+ injury-check: a side step / longer run on a hurt leg must limp)
async function detailRows(tmp, ids) {
  const [r, j] = await Promise.all([run("action-detail.mjs", ["--file", tmp, ...(ids ? ["--shots", [...ids].join(",")] : [])]), run("injury-check.mjs", ["--file", tmp, "--report"])]);
  return [...String(r.out || "").split(/\r?\n/).map((ln) => /^(\S+) · \S+ · ([A-Z_]+)\b/.exec(ln)).filter(Boolean).map((m) => ({ code: m[2], id: m[1] })),
    ...String(j.out || "").split(/\r?\n/).map((ln) => /^([A-Z_]+)\s+(\S+) · /.exec(ln)).filter(Boolean).map((m) => ({ code: "injury " + m[1], id: m[2] }))];
}
const more = (before, after, ids) => { const c = {}; for (const o of before) if (ids.has(o.id)) c[o.code + "|" + o.id] = (c[o.code + "|" + o.id] || 0) + 1;
  for (const o of after) if (ids.has(o.id)) c[o.code + "|" + o.id] = (c[o.code + "|" + o.id] || 0) - 1; return Object.entries(c).filter(([, v]) => v < 0).map(([k]) => k.split("|")[0]); };

// ---- the engine's drawn frames of some shots (overlay + carry as fight-read --check; stages deep-copied: the doc is never touched) --
function measure(rel, P, ids) {
  const plan = JSON.parse(planText);
  applyOverlay(plan, overlayDocs(dir, { file: rel, doc: Array.isArray(P) ? { shots: P } : P }), { copy: true });
  try { applyCarry(dir, plan, { report: false, quiet: true }); } catch { /* carry is a view only */ }
  const geo = {};
  for (const s of collapseTakes(plan.shots)) {
    if (!ids.has(s.id) || !s.stage || !s.stage.plate) continue;
    const d = Math.max(0.2, s.end - s.start); let S; try { S = E.mountShot(s, d); } catch { continue; }
    const tr = {};
    for (let f = 0, n = Math.ceil(d * 30); f <= n; f++) {
      const t = Math.min(d - 1 / 60, f / 30); try { E.render(S, t, s.start + t); } catch { break; }
      for (const A of S.list) {
        const c = A.cur; if (!c || c.hidden || !Number.isFinite(c.x) || A.ride || A.seat) continue;
        const h = 100 * (A.hsNow || c.sNow || 4) * ((A.spec && A.spec.height) || 1);
        const dead = !!(c.down || (A.do || []).some((q) => q.down && q.t <= t && !(A.do || []).some((r) => r.rise && r.t > q.t && r.t <= t)));
        (tr[keyOf(A)] ||= []).push({ t, x: c.x, y: c.y, h: Number.isFinite(h) && h > 20 ? h : 400, face: c.face, dead });
      }
    }
    geo[s.id] = { start: s.start, d, tr, carried: Object.fromEntries((s.stage.actors || []).map((a) => [keyOf(a), a])), walk: (E.plates[s.stage.plate] || {}).walk, plateW: ((E.plates[s.stage.plate] || {}).size || [1920])[0] || 1920 };
  }
  return geo;
}
// movement runs of one track, the way fight-read cuts them
function runs(L) {
  const out = []; let i0 = null;
  for (let i = 1; i <= L.length; i++) {
    const mv = i < L.length && Math.hypot(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y) > 0.004 * L[i].h && !L[i].dead && !L[i - 1].dead;
    if (mv && i0 == null) i0 = i - 1;
    if (!mv && i0 != null) { const a = L[i0], b = L[i - 1]; out.push({ a, b, dist: Math.hypot(b.x - a.x, b.y - a.y), dt: Math.max(1 / 30, b.t - a.t), h: (a.h + b.h) / 2 }); i0 = null; }
  }
  return out;
}
const at = (L, t) => L.reduce((b, r) => (Math.abs(r.t - t) < Math.abs(b.t - t) ? r : b), L[0]);
// where the actor's own moves / blows before time t end (a new step may not start before it)
const prevEnd = (A, t) => (A.do || []).reduce((m, q) => (typeof q.t !== "number" || q.t >= t - 1e-3 ? m : Math.max(m, q.go ? Math.min(t, q.t + (q.go.dur || 0.6)) : isBlow(q) ? Math.min(t, q.t + 0.2) : m)), 0);
const nextStart = (A, t) => (A.do || []).reduce((m, q) => (typeof q.t === "number" && q.t > t + 1e-3 && (q.go || isBlow(q)) ? Math.min(m, q.t) : m), 1e9);
const sortDo = (A) => A.do.sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
const goAt = (A, t) => (A.do || []).find((q) => q.go && typeof q.t === "number" && q.t <= t + 1e-3 && q.t + (q.go.dur || 0.6) >= t - 1e-3);
const inWalk = (g, x) => x > 10 && x < g.plateW - 10 && (!Array.isArray(g.walk) || (x >= g.walk[0] && x <= g.walk[2]));

// ---- candidates: each = { fix: text, apply(stage) } on the doc's stage of the shot; [] = nothing the tool can do ------------------
function candidates(I, st, g) {
  const out = [], A = (st.actors || []).find((a) => keyOf(a) === I.who);
  const tl = I.t - g.start;
  if (I.code === "SKATE" || I.code === "RUSH") {
    const L = g.tr[I.who]; if (!A || !L) return { out, why: "actor not drawn" };
    A.do = A.do || [];
    const R = runs(L).reduce((b, r) => (!b || Math.abs(r.a.t - tl) < Math.abs(b.a.t - tl) ? r : b), null); if (!R) return { out, why: "move not found" };
    const mid = (R.a.t + R.b.t) / 2, v = R.dist / R.dt / R.h, q = goAt(A, mid);
    const span = (q2) => ({ i: A.do.indexOf(q2) });
    if (I.code === "RUSH") {
      const G = q || A.do.find((x) => x.go && typeof x.t === "number" && x.t <= R.b.t && x.t + (x.go.dur || 0.6) >= R.a.t);
      if (G) {
        const { i } = span(G), du = G.go.dur || R.dt, need = r2(Math.max(du, du + Math.min(du, R.dt) * (v / 2.6 - 1))), end = G.t + du; // the rushed stretch slowed to 2.6 × height / s
        const anchored = A.do.some((x) => x !== G && isBlow(x) && x.t >= end - 0.05 && x.t <= end + 0.7) || A.do.some((x) => x !== G && x.go && Math.abs(x.t - end) < 0.06);
        const pe = prevEnd(A, G.t), ns = nextStart(A, G.t);
        let t0 = G.t, t1 = end;
        if (anchored) t0 = Math.max(pe, end - need);
        else { t1 = Math.min(ns, G.t + need, g.d - 0.05); if (t1 - t0 < need) t0 = Math.max(pe, t1 - need); }
        if (t1 - t0 > du + 0.04 && t1 <= g.d - 0.04) out.push({ fix: `go ${r2(G.t)}+${du}s → ${r2(t0)}+${r2(t1 - t0)}s (${v.toFixed(1)} → ≈ ${(v * Math.min(du, R.dt) / (Math.min(du, R.dt) + t1 - t0 - du)).toFixed(1)} × height / s${anchored ? ", same arrival" : ""})`, apply: (S) => {
          const B = S.actors.find((a) => keyOf(a) === I.who), x = B.do[i]; x.t = r2(t0); x.go = { ...x.go, dur: r2(t1 - t0) }; delete x.go.speed;
          if (/^(walk|sneak|shamble)?$/.test(x.go.gait || "") && R.dist / (t1 - t0) > 1.3 * R.h) x.go.gait = "run"; sortDo(B); } });
      }
    }
    // carry's glide-in (from where the last shot left the figure to its planned spot) is the move: write it into the shot slower, or
    // plan the figure where it already stands
    const CA = g.carried && g.carried[I.who], cgo = !q && CA && (CA.do || []).find((x) => x._carry && x.go && x.t <= R.b.t && x.t + (x.go.dur || 0.6) >= R.a.t - 0.05);
    if (cgo) {
      const lim = Math.min(nextStart(A, 0.02) - 0.08, 1.6), need = r2(Math.min(lim, Math.max(cgo.go.dur, R.dist / (2.4 * R.h))));
      if (need > cgo.go.dur + 0.04) out.push({ fix: `carry's glide-in written into the shot: ${cgo.go.gait} ${cgo.go.dur}s → run ${need}s`, apply: (S) => {
        const B = S.actors.find((a) => keyOf(a) === I.who); B.do = B.do || []; B.do.push({ t: 0.02, go: { ...cgo.go, gait: "run", dur: need } }); sortDo(B); } });
      out.push({ fix: `planned start moved to where the last shot left it [${Math.round(CA.x)},${Math.round(CA.y)}] (no glide-in)`, apply: (S) => {
        const B = S.actors.find((a) => keyOf(a) === I.who); B.x = Math.round(CA.x); B.y = Math.round(CA.y); } });
    }
    if (q && q.go.pose) { const { i } = span(q), P = q.go.pose, end = r2(q.t + (q.go.dur || 0.6));
      out.push({ fix: `go ${r2(q.t)} drops its held pose "${P}" (walking legs), takes it on arrival ${end}s`, apply: (S) => {
        const B = S.actors.find((a) => keyOf(a) === I.who), x = B.do[i]; x.go = { ...x.go }; delete x.go.pose;
        if (!CYC.test(x.go.gait || "walk")) x.go.gait = R.dist / R.dt > 1.3 * R.h ? "run" : "walk";
        if (!B.do.some((y) => y !== x && y.pose && Math.abs(y.t - end) < 0.1)) B.do.push({ t: end, pose: P, blend: 0.15 }); sortDo(B); } });
    } else if (q && !CYC.test(q.go.gait || "walk")) { const { i } = span(q), gt = /creep|sneak|crouch|^st_/.test(q.go.gait) ? "sneak" : R.dist / R.dt > 1.3 * R.h ? "run" : "walk"; // a stealth creep keeps a creep
      out.push({ fix: `go ${r2(q.t)} gait "${q.go.gait}" → ${gt}`, apply: (S) => { const x = S.actors.find((a) => keyOf(a) === I.who).do[i]; x.go = { ...x.go, gait: gt }; } });
    }
    if (!q) {
      // a go timed by speed (no dur) that is still moving after fight-read's 0.6 s: write the measured dur
      const G = A.do.find((x) => x.go && !x.go.dur && typeof x.t === "number" && x.t <= R.a.t + 0.05 && x.t >= R.a.t - 3);
      if (G && CYC.test(G.go.gait || "walk")) { const { i } = span(G), du = r2(R.b.t - G.t + 0.03);
        out.push({ fix: `go ${r2(G.t)} gets its measured dur ${du}s`, apply: (S) => { const x = S.actors.find((a) => keyOf(a) === I.who).do[i]; x.go = { ...x.go, dur: du }; delete x.go.speed; } }); }
      // a blow's step-in slide → a short step to the spot the step-in reaches, ending as the slide began
      const K = A.do.find((x) => isBlow(x) && (x.strike || x.combo) && typeof x.t === "number" && x.t >= R.a.t - 0.05 && x.t <= R.b.t + 0.6);
      if (K) {
        const end = r2(R.a.t + 0.02), pe = prevEnd(A, end), want = Math.min(0.6, Math.max(0.25, R.dist / (1.6 * R.h)));
        const C0 = at(L, K.t), t0 = r2(Math.max(pe, end - want, 0)), du = r2(end - t0), to = [Math.round(C0.x), Math.round(C0.y)];
        const face = sgn(R.b.x - R.a.x);
        if (du >= 0.14) {
          const gt = R.dist / du > 1.3 * R.h ? "run" : "walk";
          out.push({ fix: `step-in ${(R.dist / R.h).toFixed(2)} × height before the ${K.strike ? "strike" : "combo"} ${r2(K.t)}s → ${gt} go ${t0}+${du}s to [${to}]`, apply: (S) => {
            const B = S.actors.find((a) => keyOf(a) === I.who); B.do.push({ t: t0, go: { to, dur: du, gait: gt, face } }); sortDo(B); } });
          out.push({ fix: `step-in → ${gt} go ${t0}+${du}s to [${to}] + strike step: false`, apply: (S) => {
            const B = S.actors.find((a) => keyOf(a) === I.who), k = B.do.find((x) => x.t === K.t && (x.strike || x.combo)); B.do.push({ t: t0, go: { to, dur: du, gait: gt, face } });
            if (k) { const f = k.strike ? "strike" : "combo"; k[f] = { ...k[f], step: false }; } sortDo(B); } });
        }
        // no time to walk it before the wind-up (the blow opens the shot): plan the figure at the spot it strikes from
        if (end - want < 0.05 && pe < 0.05 && !A.do.some((x) => x.go && x.t < K.t)) out.push({ fix: `blow at ${r2(K.t)}s opens the shot: planned start moved to the step-in spot [${to}]`, apply: (S) => {
          const B = S.actors.find((a) => keyOf(a) === I.who); B.x = to[0]; B.y = to[1]; } });
      }
    }
    if (!out.length) return { out, why: q ? "the go already walks (the slide is something else: hit push / slide / carry)" : "no go / blow drives the move (slide, push, carry glide)" };
    return { out };
  }
  if (I.code === "FLIP") {
    const L = g.tr[I.who]; if (!A || !L) return { out, why: "actor not drawn" };
    A.do = A.do || [];
    const fl = []; for (let i = 1; i < L.length; i++) if (Math.abs(L[i].face) === 1 && Math.abs(L[i - 1].face) === 1 && L[i].face !== L[i - 1].face && !L[i].dead) fl.push({ t: L[i].t, to: L[i].face });
    const j = fl.findIndex((f, k) => k > 0 && f.t - fl[k - 1].t < 1.2 && Math.abs(fl[k - 1].t - tl) < 0.1); if (j < 1) return { out, why: "flip not found" };
    const t1 = fl[j - 1].t, t2 = fl[j].t, Fm = fl[j - 1].to, Fk = fl[j].to;
    // does a blow inside the window need the in-between facing? then hold that one on instead
    const blowIn = A.do.some((x) => isBlow(x) && x.t >= t1 - 0.05 && x.t <= t2 - 0.05), blowAfter = A.do.some((x) => isBlow(x) && x.t >= t2 - 0.05 && x.t <= t2 + 1.5);
    const hold = (F, lo, hi, what) => {
      const idx = A.do.map((x, i) => [x, i]).filter(([x]) => typeof x.t === "number" && x.t >= lo && x.t <= hi && (x.face != null || x.go || x.turn != null)).map(([, i]) => i);
      if (!idx.length) return;
      out.push({ fix: `${what}: face ${F} held ${r2(Math.max(0, lo))}–${r2(hi)}s (${idx.length} step${idx.length > 1 ? "s" : ""})`, apply: (S) => {
        const B = S.actors.find((a) => keyOf(a) === I.who), drop = new Set();
        for (const i of idx) { const x = B.do[i];
          if (x.face != null && typeof x.face === "number") { if (Object.keys(x).filter((k) => k !== "t" && k !== "face").length) x.face = F; else drop.add(x); }
          if (x.turn != null && !x.go && Object.keys(x).filter((k) => k !== "t" && k !== "turn").length === 0 && typeof x.turn !== "string") drop.add(x);
          if (x.go) x.go = { ...x.go, face: F }; }
        B.do = B.do.filter((x) => !drop.has(x)); } });
    };
    // a turn made by carry's glide-in (the figure walks from where the last shot left it to its planned spot, facing its way):
    // the glide is written into the shot with the kept facing — it backs / side-steps in, no turn (carry then adds nothing)
    const CA = g.carried && g.carried[I.who], cgo = CA && (CA.do || []).find((q) => q._carry && q.go && q.t <= t2 + 0.05 && q.t + (q.go.dur || 0.6) >= t1 - 0.1);
    if (cgo) out.push({ fix: `carry's glide-in ${cgo.t}+${cgo.go.dur}s written into the shot facing ${Fk} (no turn)`, apply: (S) => {
      const B = S.actors.find((a) => keyOf(a) === I.who); B.do = B.do || []; B.do.push({ t: cgo.t, go: { ...cgo.go, face: Fk } }); sortDo(B); } });
    if (!blowIn) hold(Fk, t1 - 0.45, t2 - 0.06, "the in-between turn dropped");
    if (!blowAfter) hold(Fm, t2 - 0.45, t2 + 0.05, "the turn back dropped");
    if (blowIn || blowAfter) hold(Fk, t1 - 0.45, t1 + 0.05, "the first turn dropped");
    if (t1 < 0.12) out.push({ fix: `starts facing ${Fm} (the turn at the cut dropped)`, apply: (S) => { S.actors.find((a) => keyOf(a) === I.who).face = Fm; } });
    if (!out.length) return { out, why: "the turns come from blows (each faces its target): re-block who stands where" };
    return { out };
  }
  if (I.code === "OVERLAP") {
    const [k1, k2] = I.who.split("+"), P1 = g.tr[k1], P2 = g.tr[k2];
    const A1 = (st.actors || []).find((a) => keyOf(a) === k1), A2 = (st.actors || []).find((a) => keyOf(a) === k2);
    if (!A1 || !A2 || !P1 || !P2) return { out, why: "a figure of the pair is not a written actor (crowd / carry)" };
    const cons = (A) => (A.do || []).filter((q) => isBlow(q) || q.grip || q.carry || q.say).length + (keyOf(A) === "you" ? 2 : 0);
    const order = cons(A1) <= cons(A2) ? [[A1, P1, P2], [A2, P2, P1]] : [[A2, P2, P1], [A1, P1, P2]];
    for (const [M, LM, LO] of order) {
      M.do = M.do || []; const k = keyOf(M), m0 = at(LM, tl), o0 = at(LO, tl), before = at(LM, Math.max(0, tl - 0.4)), h = Math.min(m0.h, o0.h);
      let dir = Math.abs(before.x - o0.x) > 2 ? sgn(before.x - o0.x) : Math.abs(m0.x - o0.x) > 1 ? sgn(m0.x - o0.x) : -(m0.face || 1);
      for (const D of [dir, -dir]) {
        const sh = Math.round(D * 0.25 * h), nx = Math.round(m0.x + sh); if (!inWalk(g, nx)) continue;
        // its arriving go: the last go that starts before the overlap and ends near the spot it overlaps at
        const G = M.do.filter((q) => q.go && Array.isArray(q.go.to) && q.t <= tl + 0.3).pop();
        const later = at(LM, Math.min(g.d - 0.02, tl + 0.2));
        if (G && Math.abs(G.go.to[0] - later.x) < 0.3 * h + 4) { const i = M.do.indexOf(G);
          out.push({ fix: `${k}'s go ${r2(G.t)} target x ${G.go.to[0]} → ${G.go.to[0] + sh} (${D > 0 ? "right" : "left"} 0.25 × height)`, apply: (S) => {
            const x = S.actors.find((a) => keyOf(a) === k).do[i]; x.go = { ...x.go, to: [x.go.to[0] + sh, ...x.go.to.slice(1)] }; } }); }
        const t0 = r2(Math.max(prevEnd(M, tl), tl - 0.35, 0)), du = 0.3, ns = nextStart(M, t0);
        if (t0 + du <= ns + 1e-3) out.push({ fix: `${k} side-steps ${D > 0 ? "right" : "left"} 0.25 × height at ${t0}s (walk 0.3 s to [${nx},${Math.round(m0.y)}])`, apply: (S) => {
          const B = S.actors.find((a) => keyOf(a) === k); B.do = B.do || []; B.do.push({ t: t0, go: { to: [nx, Math.round(m0.y)], dur: du, gait: "walk", face: m0.face === -1 ? -1 : 1 } }); sortDo(B); } });
        if (out.length >= 4) break;
      }
    }
    if (!out.length) return { out, why: "no room in the walk area / no free time to step aside" };
    return { out };
  }
  return { out, why: "code not handled" };
}

// ---- one file -------------------------------------------------------------------------------------------------------------------
const report = [];
let totK = 0, totM = 0;
const rowKey = (o) => `${o.code}|${o.who}`;
// rows of `after` not matched by a row of `before` (code + who, ±0.5 s)
const newRows = (before, after) => { const pool = before.slice(); return after.filter((o) => { const i = pool.findIndex((p) => rowKey(p) === rowKey(o) && Math.abs(p.t - o.t) < 0.5); if (i >= 0) { pool.splice(i, 1); return false; } return true; }); };
const sameRow = (I) => (o) => o.code === I.code && o.who === I.who && Math.abs(o.t - I.t) < 0.5;
for (const rel of files) {
  const abs = path.isAbsolute(rel) ? rel : path.join(dir, rel), raw = JSON.parse(fs.readFileSync(abs, "utf8"));
  const P = raw, shots = Array.isArray(P) ? P : P.shots || [], byId = Object.fromEntries(shots.filter((s) => s && s.id).map((s) => [s.id, s]));
  const tmp = tmpOf(rel); dump(P, tmp);
  const label = path.basename(rel);
  let base; try { base = await fightRead(tmp, null); } catch (e) { console.log(`unread · ${label} · ${e.message}`); fs.rmSync(tmp, { force: true }); continue; }
  const rowsOf = {}; for (const o of base) (rowsOf[o.id] ||= []).push(o);
  const issues = base.filter((o) => CODES.has(o.code)).map((o) => ({ ...o, tried: 0, done: false, fix: null, why: null }));
  const fileIds = new Set(Object.keys(byId)), nextOf = (id) => { const i = planOrder.indexOf(id); return i >= 0 && fileIds.has(planOrder[i + 1]) ? planOrder[i + 1] : null; };
  const blowShot = (id) => !!(byId[id] && byId[id].stage && /"(strike|combo|pole_hold|fend|pin|trip|takedown|clinch)"/.test(JSON.stringify(byId[id].stage)));
  const [reachBase, carryBase, detailBase] = issues.length ? await Promise.all([reachMiss(tmp, new Set(issues.map((I) => I.id).filter(blowShot))), carryRows(tmp), detailRows(tmp, null)]) : [{}, [], []];
  for (let round = 0; round < ROUNDS; round++) {
    const open = issues.filter((I) => !I.done && !I.why);
    for (const I of open) { const st = byId[I.id] && byId[I.id].stage;
      if (!st || !Array.isArray(st.actors)) I.why = "shot not in this file as a stage (take member / other file)";
      else if (st.slowmo || st.time) I.why = "slow-motion clock: re-time by hand"; }
    const live = open.filter((I) => !I.why); if (!live.length) break;
    const geo = measure(rel, P, new Set(live.map((I) => I.id)));
    // one issue per shot (never two neighbour shots); its next PAR candidates are tried at once, one variant file each (in parallel)
    const pick = [], busy = new Set();
    for (const I of live) {
      const i = planOrder.indexOf(I.id); if (busy.has(I.id) || busy.has(planOrder[i - 1]) || busy.has(planOrder[i + 1])) continue;
      const g = geo[I.id]; if (!g) { I.why = "shot not measured (mount failed)"; continue; }
      const { out, why } = candidates(I, JSON.parse(JSON.stringify(byId[I.id].stage)), g);
      if (process.env.UNREAD_DEBUG && !I.tried) console.log(`  · ${I.code} ${I.id} ${I.who}: ${out.length} candidate(s)${why ? " — " + why : ""}`);
      if (I.tried >= out.length) { I.why = I.tried ? `tried "${I.lastFix}" → ${I.lastWhy}` : why; continue; }
      busy.add(I.id); pick.push({ I, C: out.slice(I.tried, I.tried + PAR) });
    }
    if (!pick.length) continue;
    const K = Math.max(...pick.map((p) => p.C.length));
    const variants = await Promise.all([...Array(K).keys()].map(async (v) => {
      const V = JSON.parse(JSON.stringify(P)), vs = Array.isArray(V) ? V : V.shots, vb = Object.fromEntries(vs.filter((s) => s && s.id).map((s) => [s.id, s]));
      const on = [];
      for (const p of pick) { const C = p.C[v]; if (!C) continue; try { const d0 = durById[p.I.id], n0 = outside(vb[p.I.id].stage, d0); C.apply(vb[p.I.id].stage); if (outside(vb[p.I.id].stage, d0) > n0) throw new Error("a step outside the shot's own clock"); on.push(p); } catch (e) { p.I.lastFix = C.fix; p.I.lastWhy = `crashed (${e.message})`; vb[p.I.id].stage = JSON.parse(JSON.stringify(byId[p.I.id].stage)); } }
      if (!on.length) return { on, after: [], reach: {}, carry: [], detail: [] };
      const tv = tmpOf(rel, `v${v}`); dump(V, tv);
      const ids = new Set(); for (const { I } of on) { ids.add(I.id); const n = nextOf(I.id); if (n) ids.add(n); }
      const [after, reach, carry, detail] = await Promise.all([fightRead(tv, ids), reachMiss(tv, new Set(on.map(({ I }) => I.id).filter(blowShot))), carryRows(tv), detailRows(tv, null)]);
      fs.rmSync(tv, { force: true });
      return { on, after, reach, carry, detail };
    }));
    for (const p of pick) {
      const I = p.I;
      for (let v = 0; v < p.C.length && !I.done; v++) {
        const R = variants[v]; if (!R.on.includes(p)) continue;
        const n = nextOf(I.id), aRows = R.after.filter((o) => o.id === I.id), nRows = n ? R.after.filter((o) => o.id === n) : [];
        const gone = !aRows.some(sameRow(I)), fresh = [...newRows(rowsOf[I.id] || [], aRows), ...(n ? newRows(rowsOf[n] || [], nRows) : [])];
        const reachOk = (R.reach[I.id] || 0) <= (reachBase[I.id] || 0), C = p.C[v], near = new Set([I.id, n].filter(Boolean));
        const other = [...more(carryBase, R.carry, near).map((c) => "carry " + c), ...more(detailBase, R.detail, near).map((c) => "action-detail " + c)];
        if (gone && !fresh.length && reachOk && !other.length) {
          C.apply(byId[I.id].stage); I.done = true; I.fix = C.fix; rowsOf[I.id] = aRows; if (n) rowsOf[n] = nRows;
          for (const J of issues) if (J !== I && !J.done && (J.id === I.id || J.id === n) && !(J.id === I.id ? aRows : nRows).some(sameRow(J))) { J.done = true; J.fix = `gone with the ${I.code} ${I.who} fix`; }
          for (const o of [...carryBase]) if (near.has(o.id)) carryBase.splice(carryBase.indexOf(o), 1); carryBase.push(...R.carry.filter((o) => near.has(o.id)));
          for (const o of [...detailBase]) if (near.has(o.id)) detailBase.splice(detailBase.indexOf(o), 1); detailBase.push(...R.detail.filter((o) => near.has(o.id)));
        } else { I.lastFix = C.fix; I.lastWhy = !gone ? "row stays" : fresh.length ? `new ${fresh.map((o) => o.code + " " + o.who).join(", ")}` : !reachOk ? "reach miss" : `new ${other.join(", ")}`; }
        if (process.env.UNREAD_DEBUG) console.log(`  · r${round}v${v} ${I.code} ${I.id} ${I.who}: ${C.fix} → ${I.done ? "kept" : I.lastWhy}`);
      }
      if (!I.done) I.tried += p.C.length;
    }
    dump(P, tmp);
  }
  for (const I of issues) if (!I.done && !I.why) I.why = I.lastFix ? `tried "${I.lastFix}" → ${I.lastWhy}` : `not reached (${ROUNDS} rounds)`;
  fs.rmSync(tmp, { force: true });
  const K = issues.filter((I) => I.done).length, M = issues.length;
  for (const I of issues) {
    console.log(`${I.code.padEnd(7)} ${I.id.padEnd(14)} ${I.who.padEnd(14)} ${I.done ? "fixed: " + I.fix : "left for hand: " + I.why}`);
    report.push({ code: I.code, shot: I.id, who: I.who, fix: I.done ? I.fix : I.lastFix || I.why, kept: I.done });
  }
  if (write && K) {
    const bak = path.join(path.dirname(abs), "_bak", `_bak_unread_${path.basename(abs)}`); fs.mkdirSync(path.dirname(bak), { recursive: true }); if (!fs.existsSync(bak)) fs.copyFileSync(abs, bak);
    fs.writeFileSync(abs, compactJson(P) + "\n");
  }
  totK += K; totM += M;
  if (files.length > 1) console.log(`unread · ${label} · fixed ${K} / found ${M} (left: ${M - K})`);
  else console.log(`unread · ${opt("file") ? rel : label} · fixed ${K} / found ${M} (left: ${M - K})${write ? "" : " (dry run: --write to apply)"}`);
}
if (opt("json")) fs.writeFileSync(path.resolve(opt("json")), JSON.stringify(report, null, 1));
if (files.length > 1) console.log(`unread · ${opt("parts") ? "parts " + opt("parts") : "all parts"} · fixed ${totK} / found ${totM} (left: ${totM - totK})${write ? "" : " (dry run: --write to apply)"}`);
