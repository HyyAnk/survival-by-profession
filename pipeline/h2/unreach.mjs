#!/usr/bin/env node
// H2 — fixes reach-check's blows out of reach (gate-fix pass 2026-12-04: reach-check failed 398 part-gates runs in 12 days, the most-failed
// gate without a fixer; fight agents hand-edited one position per gate run). Reads reach-check's own rows (`--json`, the engine's contact
// frame: the striking point, the target point, dx along the line / dy, both figures' feet and scale) and moves ONE figure along its ground
// line so the striking point lands on the struck part. The engine's strike step-in only steps IN, never back (a pole / axe tip that runs
// past a dead one standing too close stays a miss), stops short of some targets (≤ 18 units from its feet) and re-places auto / placed
// blows wherever the attacker was written — the fixer does what the engine cannot. Candidates, the smallest change first:
//   0 `vary: false` on the written strike when the engine's variant blow (`pose~u6`, a re-picked auto) is the one that misses;
//   1 the attacker's `go` that sets its spot before the blow lands dx further / nearer (its `to` only) — 2 else a short step inserted
//     before the wind-up (`go` walk / walk_back, ending 0.25 s before the contact, `face` kept) — 3 else (no room) its start `x`;
//     a target well above / below on another foot line also gets the target's foot line (y): the same ground line (owner 2026-10-31);
//   4 a held spot: `step: false` on the strike + the attacker placed by the contact frame (drawn feet + the gap, small scan both ways:
//     the engine re-picks the blow at the new distance) — 6 the dead target's `go` / start moved instead (never "you");
//   facing and every time are kept; a candidate that only brings the row ≥ 15 % nearer is taken tentatively (≤ 3 in a chain, undone
//   when the chain never clears it);
//   · never: a spot outside the plate's walk area (walk_poly / walk; a figure on a named ground / offWalk stays inside the plate), a move
//     across a measured obstacle (plates_meta obstacles), a shot of a hand-authored take, a body-on-the-floor row (STANDS ON THE BODY:
//     turn the dead by hand), gunfire / burn / drone / pole_hold rows.
// Each candidate is measured in the engine (a copy of the shot with `stage.vseed` = its id, so every seeded variant draws the same; one
// reach-check run per round for every shot) and kept only when its row is gone and no other blow of the shot misses; one fix per shot
// per round, ≤ 6 rounds (--rounds N; --verbose prints every candidate and its measured gap). Then fight-read / carry / action-detail /
// threat-check / fight-variety / fight-tempo are compared before → after: a shot (or the shot after it, carry) with a new row gets its
// fixes reverted, those edits banned and one more try; what is still bad after it is left for hand.
//   node pipeline/h2/unreach.mjs <ep dir> [--part N | --parts 1,6 | --file h2/parts/<f>.json] [--write] [--json out] [--rounds N]
//   (no --write = the list only; --write: backup _bak_unreach_<file> beside the written file, once; --file: a fragment laid over the
//   parts like the other fixers, only that file written)
// Last line: `unreach · <target> · fixed N / found M (left: K)`. Exit 0 unless it crashes.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { compactJson } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";

const args = process.argv.slice(2), VAL = /^--(file|part|parts|json|rounds)$/, dir = path.resolve(args.find((a, i) => !a.startsWith("--") && !VAL.test(args[i - 1] || "")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const write = args.includes("--write"), here = path.dirname(fileURLToPath(import.meta.url)), ROUNDS = +(opt("rounds") || 6);
const pdir = path.join(dir, "h2", "parts"), plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const PM = loadPlatesMeta(dir), MAXGAP = 6, VERB = args.includes("--verbose");
const keyOf = (a) => a.key || String(a.who).split("@")[0];
const shotsOf = (P) => (Array.isArray(P) ? P : P.shots || []);
const clone = (o) => JSON.parse(JSON.stringify(o));
const r0 = (v) => Math.round(v), r2 = (v) => Math.round(v * 100) / 100;
const pct = (v, dur) => (typeof v === "string" && v.endsWith("%") ? (parseFloat(v) / 100) * dur : Number(v));
const durOf = (s) => { const b = byId[s.id] || {}; return Math.max(0.5, ((s.end ?? b.end ?? 0) - (s.start ?? b.start ?? 0))) || 4; };

// ---- files ---------------------------------------------------------------------------------------------------------------------
let files;
const FILE = opt("file");
if (FILE) files = [FILE];
else {
  const want = opt("parts") ? opt("parts").split(",").map(Number) : opt("part") ? [+opt("part")] : null;
  files = fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f) && (!want || want.includes(+f.match(/\d+/)[0]))).sort().map((f) => `h2/parts/${f}`);
}
const label = FILE || (opt("parts") ? `parts ${opt("parts")}` : opt("part") ? `part ${opt("part")}` : "all parts");

// ---- subprocess gates ----------------------------------------------------------------------------------------------------------
const run = (script, argv) => new Promise((res) => {
  const c = spawn(process.execPath, [path.join(here, script), dir, ...argv], { stdio: ["ignore", "pipe", "pipe"] }); let out = "", err = "";
  c.stdout.on("data", (b) => (out += b)); c.stderr.on("data", (b) => (err += b)); c.on("close", (code) => res({ out, err, code }));
});
const tmpOf = (rel, tag) => path.join(os.tmpdir(), `unreach_${process.pid}${tag}_${path.basename(rel)}`);
const dump = (P, tmp) => fs.writeFileSync(tmp, JSON.stringify(Array.isArray(P) ? { shots: P } : P));
async function reach(tmp) {
  const jf = tmp.replace(/\.json$/, "") + "_reach.json"; fs.rmSync(jf, { force: true });
  const r = await run("reach-check.mjs", ["--file", tmp, "--json", jf]);
  if (!fs.existsSync(jf)) throw new Error(`reach-check failed: ${(r.err || r.out || "").slice(-400)}`);
  const rows = JSON.parse(fs.readFileSync(jf, "utf8")); fs.rmSync(jf, { force: true });
  return rows.filter((o) => o.miss);
}
// the other gates a move can break, as { code, id } rows (generic: the first ALL-CAPS word and the first known shot id of each line)
async function otherRows(tmp, ids) {
  const known = new Set(Object.keys(byId)), pick = (txt, gate) => String(txt || "").split(/\r?\n/).map((ln) => {
    const w = ln.trim().split(/[\s·:,()\[\]]+/), id = w.find((x) => known.has(x)), code = w.find((x) => /^[A-Z][A-Z_]{2,}$/.test(x));
    return id && code ? { code: `${gate} ${code}`, id } : null; }).filter(Boolean);
  const jf = tmp.replace(/\.json$/, "") + "_fr.json"; fs.rmSync(jf, { force: true });
  const [fr, ca, ad, th, fv, ft] = await Promise.all([
    run("fight-read.mjs", ["--check", "--report", "--json", jf, "--with", tmp, "--shots", [...ids].join(",")]),
    run("carry.mjs", ["--check", "--with", tmp]),
    run("action-detail.mjs", ["--file", tmp, "--shots", [...ids].join(",")]),
    run("threat-check.mjs", ["--file", tmp]),
    run("fight-variety.mjs", ["--file", tmp]),
    run("fight-tempo.mjs", ["--file", tmp]),
  ]);
  let frRows = [];
  if (fs.existsSync(jf)) { frRows = JSON.parse(fs.readFileSync(jf, "utf8")).map((o) => ({ code: `fight-read ${o.code}`, id: o.id })); fs.rmSync(jf, { force: true }); }
  void fr;
  return [...frRows, ...pick(ca.out, "carry"), ...pick(ad.out, "action-detail"), ...pick(th.out, "threat-check"), ...pick(fv.out, "fight-variety"), ...pick(ft.out, "fight-tempo")];
}
const newRows = (before, after) => { const c = {}; for (const o of before) c[o.code + "|" + o.id] = (c[o.code + "|" + o.id] || 0) + 1;
  const out = []; for (const o of after) { const k = o.code + "|" + o.id; if (c[k] > 0) c[k]--; else out.push(o); } return out; };

// ---- plate: may a figure stand at (x, y) / walk from p to q? --------------------------------------------------------------------
const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
function placeOk(stage, A, p, q) {
  const pm = PM[stage.plate] || {}, W = (pm.size || [1920, 1080])[0] || 1920;
  if (!(q[0] > 10 && q[0] < W - 10)) return false;
  for (const ob of Object.values(pm.obstacles || {})) if (Array.isArray(ob.line) && ob.line.length >= 2) for (let i = 1; i < ob.line.length; i++) if (cross(p, q, ob.line[i - 1], ob.line[i])) return false;
  if (A.offWalk || A.ground) {
    const g = A.ground && (pm.grounds || []).find((x) => x.id === A.ground);
    if (g && Array.isArray(g.line)) { const xs = g.line.map((v) => v[0]); if (q[0] < Math.min(...xs) - 4 || q[0] > Math.max(...xs) + 4) return false; }
    return true;
  }
  if (Array.isArray(pm.walk_poly) && pm.walk_poly.length >= 3) return inPoly(pm.walk_poly, q[0], q[1]) || !inPoly(pm.walk_poly, p[0], p[1]); // already off it: never worse than as written
  if (Array.isArray(pm.walk) && pm.walk.length === 4) { const [x0, y0, x1, y1] = pm.walk; return q[0] >= x0 && q[0] <= x1 && q[1] >= y0 - 2 && q[1] <= y1 + 2; }
  return true;
}

// ---- the edits -------------------------------------------------------------------------------------------------------------------
const BLOWK = /^(strike|combo|pole_hold|fend|pin|trip|takedown|clinch|shove)$/;
const isGo = (q) => q && q.go && Array.isArray(q.go.to) && q.go.to.length >= 2 && q.go.to.every(Number.isFinite);
// the spot actor A was WRITTEN to stand on at T (its last `go` before T, else its start) and that go
function written(A, T, dur) {
  const steps = (A.do || []).map((q, i) => ({ q, i, t: pct(q.t, dur) })).filter((o) => Number.isFinite(o.t));
  const gos = steps.filter((o) => isGo(o.q) && o.t <= T - 0.05).sort((a, b) => a.t - b.t), g = gos[gos.length - 1];
  return { steps, g, spot: g ? [g.q.go.to[0], g.q.go.to[1]] : [A.x, A.y] };
}
// candidate edits of actor A (stage copy) for a move (dx, dy) of its written spot at the contact T (+ `also(actor copy)`, e.g. step: false)
function edits(stage, A, T, dur, dx, dy, face, also = null, tag = "") {
  const out = [], { steps, g, spot } = written(A, T, dur);
  if (!spot.every(Number.isFinite)) return out;
  const dst = [r0(spot[0] + dx), r0(spot[1] + dy)], me = (St) => St.actors.find((a) => keyOf(a) === keyOf(A));
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return also ? [{ how: "keep", apply: (St) => also(me(St)), note: tag.replace(/^ \+ /, "") }] : out;
  if (!placeOk(stage, A, spot, dst)) return out;
  if (g) out.push({ how: "go", apply: (St) => { const B = me(St), q = B.do[g.i]; q.go = { ...q.go, to: [dst[0], dst[1], ...q.go.to.slice(2)] }; if (also) also(B); },
    note: `go @${r2(g.t)} → [${dst[0]},${dst[1]}] (was [${spot[0]},${spot[1]}])${tag}` });
  // a short step before the wind-up: ends 0.25 s before the contact, ≈ 1.6 heights / s, never over another move or a blow of its own
  const h = 100 * (A.hsGuess || 2), d = Math.min(0.5, Math.max(0.2, Math.hypot(dx, dy) / (1.6 * h))), tE = T - 0.25, t0 = tE - d;
  const busy = steps.some((o) => (isGo(o.q) && o.t < tE && o.t + (o.q.go.dur || 0.5) > t0 - 0.02) || (Object.keys(o.q).some((k) => BLOWK.test(k)) && o.t > t0 - 0.12 && o.t < T - 0.01) || ((o.q.down || o.q.rise || o.q.sit) && o.t > t0 - 0.3 && o.t < T));
  if (t0 >= 0.05 && !busy && !A.seat && !A.ride) {
    const back = Math.sign(dx) !== 0 && Math.sign(dx) !== face;
    out.push({ how: "step", apply: (St) => { const B = me(St); if (also) also(B); /* (before the insert: `also` names steps by index) */ B.do.push({ t: r2(t0), go: { to: dst, gait: back ? "walk_back" : "walk", dur: r2(d), face } }); B.do.sort((a, b) => pct(a.t, dur) - pct(b.t, dur)); },
      note: `step @${r2(t0)} ${back ? "walk_back" : "walk"} ${r2(d)} s → [${dst[0]},${dst[1]}]${tag}` });
  }
  if (!g && t0 < 0.05 && Number.isFinite(A.x)) out.push({ how: "start", apply: (St) => { const B = me(St); B.x = dst[0]; if (dy) B.y = dst[1]; if (also) also(B); },
    note: `start → [${dst[0]},${dst[1]}] (was [${A.x},${A.y}])${tag}` });
  return out;
}
// the WRITTEN strike of the row (a strike step of the attacker at T); -1 = a blow the engine added (set-up, combo hit …)
const strikeAt = (A, T, dur) => (A.do || []).findIndex((q) => q.strike && Math.abs(pct(q.t, dur) - T) < 0.02);
// every candidate for one failing row of shot s (stage = the working stage), ranked: the fewest / smallest changes first
//   0 vary: false (the engine's variant blow misses; the written / matrix pick is the placed one) · 1 the attacker's go / 2 a step /
//   3 its start · 4 a held spot (strike step: false, the attacker placed by the measured gap: the engine's step-in never steps back) ·
//   6 the target's go / start
function candidates(s, row) {
  const st = s.stage, dur = durOf(s), out = [];
  const A = (st.actors || []).find((a) => keyOf(a) === row.by), B = (st.actors || []).find((a) => keyOf(a) === row.target);
  const hs = row.hsB || row.hsA || 2, D = row.side * row.dx * hs; // + = the attacker toward the target
  if (!Number.isFinite(D)) return out;
  const set = new Set(), ds = [D, D * 0.7, D * 1.3, D + row.side * 4 * hs, D - row.side * 4 * hs].map(r0).filter((v) => Math.abs(v) >= 2 && !set.has(v) && set.add(v));
  const yGap = Math.abs((row.ay ?? 0) - (row.by_ ?? 0)), sameLine = !(A && (A.ground || A.offWalk)) && !(B && (B.ground || B.offWalk)) && Math.abs(row.dy || 0) > MAXGAP * 0.8 && yGap > 4;
  const dyA = sameLine ? r0(row.by_ - row.ay) : 0, pen = (v) => Math.abs(v - D) / (40 * hs), HOW = { keep: 0, go: 0, step: 1, start: 2 };
  if (A) {
    A.hsGuess = row.hsA;
    const si = strikeAt(A, row.T, dur), K = si >= 0 ? A.do[si].strike : null;
    if (K && K.vary !== false && (/~/.test(String(row.pose)) || K.pose === "auto" || K.pose !== row.pose))
      out.push({ who: row.by, how: "keep", apply: (St) => { St.actors.find((a) => keyOf(a) === row.by).do[si].strike.vary = false; }, note: `strike @${r2(row.T)} vary: false (was ${row.pose})`, rank: 0 });
    for (const v of ds) for (const e of edits(st, A, row.T, dur, v, 0, row.face)) out.push({ who: row.by, ...e, rank: 1 + HOW[e.how] + pen(v) });
    if (sameLine) for (const e of edits(st, A, row.T, dur, r0(D), dyA, row.face)) out.push({ who: row.by, ...e, rank: 1.5 + HOW[e.how] });
    if (K && K.step !== false) { // a held spot: placed where the contact frame says (the drawn feet at T + the gap); the engine no longer steps
      const { spot } = written(A, row.T, dur), off = Number.isFinite(row.ax) && Number.isFinite(spot[0]) ? row.ax - spot[0] : 0;
      const hold = (Bx) => { Bx.do[si].strike = { ...Bx.do[si].strike, step: false }; };
      // (a held spot can change the engine's blow pick at that distance: the gap is not linear in the move — a small scan both ways)
      const u = row.side * hs, hv = new Set();
      for (const v of [D, D * 0.8, D * 1.2, D * 0.5, 0, -D * 0.5, 3 * u, -3 * u, 6 * u, -6 * u].map(r0).filter((v) => !hv.has(v) && hv.add(v))) for (const e of edits(st, A, row.T, dur, r0(off + v), 0, row.face, hold, " + strike step: false")) out.push({ who: row.by, ...e, rank: 4 + HOW[e.how] + pen(v) });
      if (K.vary !== false) for (const e of edits(st, A, row.T, dur, r0(off + D), 0, row.face, (Bx) => { hold(Bx); Bx.do[si].strike.vary = false; }, " + strike step: false, vary: false")) out.push({ who: row.by, ...e, rank: 5 + HOW[e.how] });
    }
    delete A.hsGuess;
  }
  if (B && !/^(you)$/.test(row.target)) {
    B.hsGuess = row.hsB; const fB = Math.sign(row.ax - row.bx) || 1;
    for (const v of [D, D * 1.3, D * 1.6, D * 2].map(r0)) for (const e of edits(st, B, row.T, dur, -v, 0, fB)) if (e.how !== "step") out.push({ who: row.target, ...e, rank: 6 + HOW[e.how] + pen(v) });
    delete B.hsGuess;
  }
  return out;
}
const rowKey = (o) => `${o.by}|${o.target}|${Math.round(o.T * 20)}`;
const fixable = (o) => o.kind === "blow" && !o.onBody && Number.isFinite(o.dx) && o.side;

// ---- main ------------------------------------------------------------------------------------------------------------------------
let FOUND = 0, LEFT = 0;
const report = [];
for (const rel of files) {
  const fp = path.isAbsolute(rel) ? rel : path.join(dir, rel), orig = JSON.parse(fs.readFileSync(fp, "utf8")), P = clone(orig);
  const work = tmpOf(rel, ""), vtmp = tmpOf(rel, "v");
  dump(P, work);
  const rows0 = await reach(work); FOUND += rows0.length;
  if (!rows0.length) { console.log(`${rel}: every blow reaches`); continue; }
  const sh = Object.fromEntries(shotsOf(P).filter((s) => s && s.id).map((s) => [s.id, s]));
  const O = Object.fromEntries(shotsOf(orig).filter((s) => s && s.id).map((s) => [s.id, s]));
  const skip = (id) => !sh[id] || !sh[id].stage || Array.isArray(sh[id].take) || sh[id].takeOf || (sh[id].stage && sh[id].stage.take);
  let rows = rows0;
  const done = {}, banned = new Set(); // shot id → [notes] · `${id}|${note}` never tried again (reverted by the other gates)
  // the rounds: one fix per shot per round, all measured in one reach-check run. A candidate that does not clear its row but brings
  // it ≥ 15 % nearer (no other blow worse) is taken TENTATIVELY (≤ 3 in a chain: the engine re-picks the blow at the new distance, so
  // the gap is not linear in the move); a chain that never clears its row is undone at the end.
  async function fixRounds() {
    const snap = {}, tent = {};
    for (let round = 0; round < ROUNDS; round++) {
      const per = {};
      for (const o of rows) if (fixable(o) && !skip(o.id) && !(per[o.id] && per[o.id].T <= o.T)) per[o.id] = o;
      const tries = [];
      for (const [id, o] of Object.entries(per)) {
        if (snap[id] && snap[id].key !== rowKey(o)) { sh[id].stage = snap[id].stage; delete snap[id]; delete tent[id]; continue; } // its chain's row is gone another way: undo, retry next round
        const s = sh[id], miss0 = rows.filter((x) => x.id === id), cs = candidates(s, o).filter((c) => !banned.has(`${id}|${c.note}`));
        if (VERB && !cs.length) console.log(`   ? ${id} ${rowKey(o)}: no candidate (no safe spot / no room)`);
        for (const c of cs) tries.push({ id, o, c, miss0 });
      }
      if (!tries.length) break;
      // every candidate as its own copy of the shot (same seed: stage.vseed), + an untouched control copy per shot
      const V = [], ctl = new Set();
      tries.forEach((T, k) => {
        const s = sh[T.id], b = byId[T.id] || {};
        const mk = (vid, f) => { const st = clone(s.stage); st.vseed = st.vseed || T.id; if (f) f(st); V.push({ id: vid, start: s.start ?? b.start, end: s.end ?? b.end, stage: st }); };
        if (!ctl.has(T.id)) { ctl.add(T.id); mk(`${T.id}~u0`); }
        mk(`${T.id}~u${k + 1}`, T.c.apply);
        T.vid = `${T.id}~u${k + 1}`;
      });
      dump({ shots: V }, vtmp);
      const vr = await reach(vtmp);
      const by = {}; for (const o of vr) (by[o.id] ||= []).push(o);
      const best = {}, near = {};
      for (const T of tries) {
        const c0 = (by[`${T.id}~u0`] || []).map(rowKey).sort().join(","), m0 = T.miss0.map(rowKey).sort().join(",");
        const got = by[T.vid] || [], keys = new Set(got.map(rowKey)), before = new Set(T.miss0.map(rowKey)), mine = got.find((o) => rowKey(o) === rowKey(T.o));
        if (VERB) console.log(`   ? ${T.id} ${rowKey(T.o)} ${T.c.who} ${T.c.note} · ctl ${c0 === m0 ? "ok" : `DIFF [${c0}] vs [${m0}]`} · got ${got.map((o) => `${rowKey(o)}:${o.gap.toFixed(1)}`).join(" ")}`);
        if (c0 !== m0) continue; // the copy does not reproduce the shot's rows: unsafe to judge
        if ([...keys].some((k) => !before.has(k))) continue; // another blow of the shot misses now
        if (!mine && got.length < T.miss0.length) { const score = got.length * 10 + T.c.rank; if (!best[T.id] || score < best[T.id].score) best[T.id] = { ...T, score }; }
        else if (mine && got.length <= T.miss0.length && mine.gap <= 0.85 * T.o.gap && (tent[T.id] || []).length < 3 && (!near[T.id] || mine.gap < near[T.id].gap)) near[T.id] = { ...T, gap: mine.gap };
      }
      let progress = 0;
      const line = (T) => `${T.o.T.toFixed(2)}s ${T.o.by}→${T.o.target} ${T.o.pose} gap ${T.o.gap.toFixed(1)} u: ${T.c.who} ${T.c.note}`;
      for (const [id, T] of Object.entries(best)) {
        T.c.apply(sh[id].stage); progress++;
        (done[id] ||= []).push(...(tent[id] || []), line(T)); delete tent[id]; delete snap[id];
      }
      for (const [id, T] of Object.entries(near)) {
        if (best[id]) continue;
        if (!snap[id]) snap[id] = { stage: clone(sh[id].stage), key: rowKey(T.o) };
        T.c.apply(sh[id].stage); progress++; (tent[id] ||= []).push(line(T) + ` (→ ${T.gap.toFixed(1)} u, then)`);
      }
      if (!progress) break;
      dump(P, work); rows = await reach(work);
    }
    if (Object.keys(snap).length) { for (const id of Object.keys(snap)) sh[id].stage = snap[id].stage; dump(P, work); rows = await reach(work); }
  }
  // other gates before → after: a fix that adds a row (on its shot, or the next one: carry) is reverted; its edits are banned and the
  // shot gets one more try
  async function verify(final) {
    const ids = Object.keys(done); if (!ids.length) return 0;
    const order = plan.shots.map((s) => s.id), near = new Set(ids.flatMap((id) => { const i = order.indexOf(id); return [id, order[i + 1]].filter(Boolean); }));
    const borig = tmpOf(rel, "o"); dump(orig, borig);
    const [b, a] = await Promise.all([otherRows(borig, near), otherRows(work, near)]); fs.rmSync(borig, { force: true });
    const bad = new Set();
    for (const o of newRows(b, a).filter((x) => near.has(x.id))) { const i = order.indexOf(o.id), owner = ids.includes(o.id) ? o.id : order[i - 1]; if (ids.includes(owner)) { if (!bad.has(owner)) console.log(`  revert ${owner}: it adds ${o.code} on ${o.id}${final ? "" : " (one more try without that edit)"}`); bad.add(owner); } }
    for (const id of bad) { for (const n of done[id]) banned.add(`${id}|${n.replace(/^.*?u: \S+ /, "").replace(/ \(→ .*$/, "")}`); sh[id].stage = clone(O[id].stage); delete done[id]; }
    if (bad.size) { dump(P, work); rows = await reach(work); }
    return bad.size;
  }
  await fixRounds();
  if (await verify(false)) { await fixRounds(); await verify(true); }
  LEFT += rows.length;
  for (const [id, notes] of Object.entries(done)) for (const n of notes) { console.log(`${id.padEnd(14)} ${n}`); report.push({ file: rel, id, fix: n }); }
  for (const o of rows) console.log(`  left ${o.id} ${o.T.toFixed(2)}s ${o.by}→${o.target ?? ""} ${o.pose ?? o.kind}${o.gap != null ? ` gap ${o.gap.toFixed(1)} u` : ""}${o.onBody ? " (stands on the body)" : o.kind !== "blow" ? ` (${o.kind})` : skip(o.id) ? " (take / not in the file)" : ""}`);
  if (write && Object.keys(done).length) {
    const bak = path.join(path.dirname(fp), `_bak_unreach_${path.basename(fp)}`); if (!fs.existsSync(bak)) fs.copyFileSync(fp, bak);
    fs.writeFileSync(fp, compactJson(P) + "\n");
  }
  for (const f of [work, vtmp]) fs.rmSync(f, { force: true });
}
const fixed = Math.max(0, FOUND - LEFT);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify({ found: FOUND, fixed, left: LEFT, fixes: report }, null, 1));
console.log(`unreach: ${fixed} blow(s) brought into reach${write ? " (written)" : " (dry run: --write to apply)"}`);
console.log(`unreach · ${label} · fixed ${fixed} / found ${FOUND} (left: ${LEFT})`);
