#!/usr/bin/env node
// H2 — fix action-detail IDLE mechanically (token audit 2026-12-03: IDLE was the most frequent gate row, 641 in 21 days, and agents
// hand-edited JSON for it, re-running the gate after every edit). Reads action-detail's IDLE rows for a part / fragment and writes:
//   · a LIVING figure (hero / ally) that waits while the dead come → a `brace` step over the still run (pipeline/h2/brace.mjs; owner
//     2026-11-24: a waiting figure = one brace, never fidget). ≤ 4 s (BRACE_MAX); a longer run gets the 4 s centred so both leftovers
//     stay under the IDLE limit (a run > ≈ 5.4 s = a wait, left for hand); a second still run of the same figure merges into its
//     brace when the union fits 4 s. breath "hard" in a fight shot (blows / rounds / grabs), "light" otherwise, none below motion 23. A brace that does not
//     clear it (a dead one within 1.5 m = it must act) → a `struggle` only when a dead one grabs / bites / clinches it in the shot;
//     else left for hand (a blow, a shove, a dodge = choreography).
//   · a DEAD actor waiting at arm's reach / for its kill → cycle `z_strain` (leaning in, arms clawing, feet scrabbling; not a beat, so
//     DENSITY / tempo do not move), back to its pose before its next step / the first blow or round aimed at it; else a `struggle`.
//   · a still CROWD (≥ 50 % of members) in an `idle` behaviour → `restless` (zombies 0.7, humans 0.5: shuffling, pushes, weight shift;
//     guide/everyday-acting.md "restless"). Seated / moving crowds, sleeping / seated / lying figures, shots without their own stage
//     and runs that are not cleared → left for hand.
// Each fix is VERIFIED: action-detail is re-run on the fixed shots (a temp copy, --shots); a fix stays only when that figure's IDLE
// entry is gone and no new action-detail row (or new IDLE figure) appeared in the shot; otherwise it is reverted (a shot with several
// fixes that made a new row is retried one fix at a time). Up to 8 rounds (a cleared run can uncover the figure's next one). Never
// shifts a step / contact / round time, never moves a spot, never touches a shot without an IDLE row.
//   node pipeline/h2/unidle.mjs <ep dir> (--part N | --parts 3,9 | --file h2/parts/<any>.json) [--write] [--json out.json]
// No --write = the list only. --write: backup h2/parts/_bak/_bak_unidle_<basename> (once), compact JSON. Exit 0 unless it crashes.
// Last line: `unidle · <file or part> · fixed K / found M (left: L)` (K / M count figure entries; a crowd = one entry).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadEngine } from "./engine-node.mjs";
import { BRACE_MAX, braceSpans } from "./brace.mjs";
import { readJson, writeJson } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const write = args.includes("--write"), jsonOut = opt("json");
const here = path.dirname(fileURLToPath(import.meta.url)), pdir = path.join(dir, "h2", "parts");
const plan = readJson(path.join(dir, "shots.json")), byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const castJ = readJson(path.join(dir, "h2", "cast.json"), {}), cast = castJ.characters || {};
let WVAR = new Set();
try { const E = loadEngine(dir); WVAR = new Set(Object.entries((E.ctx.H2_DATA.world || {}).variants || {}).filter(([, v]) => (v && v.kind) !== "human").map(([k]) => k)); } catch {}
const isZombie = (who) => { if (!who) return false; const id = String(who).split("@")[0], c = cast[id]; return (c && c.kind === "zombie") || WVAR.has(id) || /@dead|^W\d+|zombie|^dead/.test(who); };
const keyOf = (a) => a.key || String(a.who).split("@")[0];
const r2 = (v) => Math.round(v * 100) / 100;
const durOf = (s) => { const b = byId[s.id] || {}, d = (b.end ?? 0) - (b.start ?? 0); return d > 0.3 ? d : s.dur || b.dur || 4; };
const pct = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v);
const LIM = 0.8, REST = /sleep|lie|lying|dead|rest_|sit|seat|slump/;
const FIGHT = /^(strike|combo|grab|bite|clinch|struggle|slam|throw_over|fend|pin|trip|takedown|muzzle_shove)$/;
const MADE = new WeakSet(), BACK = new WeakSet(); // brace steps this run wrote (merged when the same figure needs another one)

// ---------------------------------------------------------------- files
let files;
if (opt("file")) files = [path.resolve(dir, opt("file"))];
else {
  const want = opt("part") ? [+opt("part")] : opt("parts") ? opt("parts").split(",").map(Number) : null;
  files = fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f) && (!want || want.includes(+f.match(/\d+/)[0]))).sort().map((f) => path.join(pdir, f));
}

// ---------------------------------------------------------------- action-detail in a child process (a CLI, it exports nothing)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "unidle-"));
const EMPTY = () => ({ codes: new Set(), idle: new Map() });
function detail(P, base, ids) {
  const tf = path.join(tmpDir, base), jf = path.join(tmpDir, base + ".out.json");
  fs.writeFileSync(tf, JSON.stringify(P)); fs.rmSync(jf, { force: true });
  let r;
  for (let k = 0; k < 2 && !fs.existsSync(jf); k++) r = spawnSync(process.execPath, [path.join(here, "action-detail.mjs"), dir, "--file", tf, ...(ids ? ["--shots", ids.join(",")] : []), "--report", "--json", jf], { encoding: "utf8", maxBuffer: 1 << 26 }); // one retry (a memory blip under parallel gates)
  if (!fs.existsSync(jf)) throw new Error(`action-detail failed on ${base}: ${String((r && r.stderr) || "").trim().split(/\r?\n/).slice(-3).join(" | ")}`);
  const out = {}; // shot → { codes: Set, idle: Map who → { run, from, crowd } }
  for (const p of JSON.parse(fs.readFileSync(jf, "utf8")).problems || []) {
    if (p.sc != null || /^scene /.test(p.msg || "")) continue; // scene-level rows depend on the selection
    const o = out[p.id] || (out[p.id] = EMPTY()); o.codes.add(p.k);
    if (p.k !== "IDLE") continue;
    for (const part of p.msg.split(" · ")) {
      let m = /^crowd c(\d+) (\d+)\/(\d+) still \(longest ([\d.]+) s from ([\d.]+) s\)$/.exec(part);
      if (m) { o.idle.set(`crowd c${m[1]}`, { crowd: +m[1], run: +m[4], from: +m[5] }); continue; }
      m = /^(\S+) ([\d.]+) s from ([\d.]+) s$/.exec(part); if (m) o.idle.set(m[1], { run: +m[2], from: +m[3] });
    }
  }
  return out;
}

// ---------------------------------------------------------------- fixes
const shotFight = (st) => (st.actors || []).some((a) => (a.do || []).some((q) => Object.keys(q).some((k) => FIGHT.test(k)))) || (st.objects || []).some((o) => o.type === "gunfire");
function aimedAt(st, key, dur) { // the first blow / round aimed at this key
  let t = 1e9;
  for (const a of st.actors || []) for (const q of a.do || []) { const K = q.strike || q.combo || q.slam; if (K && K.target === key) t = Math.min(t, pct(q.t, dur)); }
  for (const o of st.objects || []) if (o.type === "gunfire" && (o.target === key || (o.targets || []).includes(key))) for (const x of o.shots || []) t = Math.min(t, pct(typeof x === "object" && x ? x.t : x, dur));
  return t;
}
const grabbedBy = (st, key) => (st.actors || []).some((a) => (a.do || []).some((q) => ["grab", "bite", "clinch"].some((k) => q[k] && (q[k] === key || q[k].target === key || q[k].who === key))))
  || (st.actors || []).some((a) => keyOf(a) === key && (a.do || []).some((q) => q.grab || q.clinch));
const poseAt = (A, t, dur) => { let p = A.pose; for (const q of [...A.do].sort((a, b) => pct(a.t, dur) - pct(b.t, dur))) { if (pct(q.t, dur) > t + 1e-6) break; if (q.pose) p = q.pose; } return p; };
const STRAT = { crowd: ["restless"], dead: ["strain", "struggle"], live: ["brace", "struggle"] };
// one try → { desc, undo } | { skip: reason } (this strategy does not apply: the next one) | { left: reason }
function tryFix(s, x) {
  const st = s.stage, dur = durOf(s), e = x.e, kind = x.kind, how = STRAT[kind][x.si];
  if (!how) return { left: x.why || "nothing left to try" };
  if (kind === "crowd") {
    const C = (st.crowd || [])[e.crowd]; if (!C || C.kind === "animal") return { left: "crowd not in the part's stage" };
    let beh = C.behavior || "idle", ph = null; for (const p of [...(C.phases || [])].sort((a, b) => (a.at || 0) - (b.at || 0))) if ((p.at || 0) <= e.from + 0.05) { if (p.behavior) beh = p.behavior; ph = p; }
    if (beh !== "idle") return { left: `crowd behaviour "${beh}" (restless lives on idle only)` };
    if (ph && ph.restless === 0) return { left: "its phase says restless: 0" };
    const want = C.kind === "zombie" ? 0.7 : 0.5; if ((C.restless || 0) >= want) return { left: `already restless ${C.restless}` };
    const old = C.restless; C.restless = want;
    return { desc: `crowd restless ${old ?? 0} → ${want}`, undo: () => { if (old === undefined) delete C.restless; else C.restless = old; } };
  }
  const A = (st.actors || []).find((a) => keyOf(a) === x.who || a.key === x.who); if (!A) return { left: "actor not in the part's stage" };
  A.do = A.do || [];
  const p0 = poseAt(A, e.from, dur), pose = typeof p0 === "string" ? p0 : (p0 && p0.base) || "";
  if (REST.test(pose) || /sleep/.test(String(A.expr || ""))) return { left: `held rest pose "${pose || A.expr}" (seated / asleep: hand)` };
  const t0 = e.from, t1 = e.from + e.run, key = keyOf(A);
  const nextT = (t) => Math.min(dur, ...A.do.map((q) => pct(q.t, dur)).filter((v) => Number.isFinite(v) && v > t + 0.05));
  const add = (steps, desc) => { A.do.push(...steps); A.do.sort((a, b) => pct(a.t, dur) - pct(b.t, dur)); return { desc, undo: () => { A.do = A.do.filter((q) => !steps.includes(q)); } }; };
  const end = (t) => Math.min(t1, nextT(t) - 0.05, aimedAt(st, key, dur) - 0.1);
  if (how === "strain") {
    const t = r2(t0 + 0.05), u = r2(end(t)); if (u - t < 0.4) return { skip: "no room before its next step / the blow at it" };
    if (!p0) return { skip: "no pose to come back to" };
    const back = u < nextT(t) - 0.1 ? [{ t: u, pose: p0, blend: 0.3 }] : []; // its own next step (a go, a pose, a fall) ends the cycle otherwise
    back.forEach((q) => BACK.add(q));
    // the strain this run ended just before (nothing of its own between): keep straining instead of a stop-start
    const prev = A.do.find((q) => BACK.has(q) && pct(q.t, dur) <= t + 0.01 && pct(q.t, dur) >= t - 0.6 && !A.do.some((r) => r !== q && pct(r.t, dur) > pct(q.t, dur) && pct(r.t, dur) < t));
    if (prev) { A.do = A.do.filter((q) => q !== prev); const f = add(back, `z_strain carried on to ${u} s`), u0 = f.undo; return { desc: f.desc, undo: () => { u0(); A.do.push(prev); A.do.sort((p, q) => pct(p.t, dur) - pct(q.t, dur)); } }; }
    return add([{ t, cycle: { name: "z_strain", rate: 1.4 } }, ...back], `z_strain ${t}–${u} s`);
  }
  if (how === "struggle") {
    if (kind === "live" && !grabbedBy(st, key)) return { left: x.why || "a dead one within 1.5 m (a brace does not count): needs a blow / shove / dodge" };
    const t = r2(t0 + 0.1), d = r2(end(t) - t); if (d < 0.4) return { left: `no room for a struggle (${d.toFixed(2)} s)` };
    return add([{ t, struggle: { dur: d, amp: 4, lean: kind === "dead" ? 10 : -6, rate: 1.4 } }], `struggle ${t}–${r2(t + d)} s`);
  }
  // brace
  if (braceSpans(A, dur).some(([a, b]) => !A.do.some((q) => MADE.has(q) && Math.abs(pct(q.t, dur) - a) < 1e-6) && b > t0 - 0.2 && a < t1 + 0.2)) return { skip: "braced already: a dead one at arm's reach — needs an action" };
  // breath is a motion-23 step (validate warns below it): an older episode braces without it
  const breath = (st.motion ?? castJ.motion ?? 1) < 23 ? false : shotFight(st) ? "hard" : "light";
  const mk = (t, d) => ({ t: r2(t), brace: breath === "hard" ? r2(d) : { dur: r2(d), breath } });
  const mine = A.do.find((q) => MADE.has(q)); // this figure's brace from an earlier round: one brace when the union fits
  if (mine) { const [a, b] = braceSpans({ do: [mine] }, dur)[0], u0 = Math.min(a, t0 - 0.05), u1 = Math.max(b, t1 + 0.1);
    if (u1 - u0 <= BRACE_MAX) { const old = { ...mine }, n = mk(Math.max(0, u0), u1 - Math.max(0, u0)); Object.assign(mine, n); A.do.sort((p, q) => pct(p.t, dur) - pct(q.t, dur));
      return { desc: `brace widened to ${n.t}–${r2(u1)} s`, undo: () => { for (const k of Object.keys(mine)) delete mine[k]; Object.assign(mine, old); } }; } }
  let t = Math.max(0, t0 - 0.05), d = Math.min(BRACE_MAX, e.run + 0.15);
  const lim = /guard|_aim|^aim|ready|brace|stance|bounce|cover/.test(pose) ? 1.2 : LIM; // action-detail WAITPOSE: an aim / guard may hold 1.2 s
  if (e.run + 0.15 > BRACE_MAX) { if ((e.run - BRACE_MAX) / 2 > lim - 0.05) return { left: `still ${e.run.toFixed(1)} s (> one 4 s brace): a wait — needs real acting` }; t = t0 + (e.run - BRACE_MAX) / 2; d = BRACE_MAX; }
  const q = mk(t, d); MADE.add(q);
  return add([q], `brace ${q.t}–${r2(t + d)} s (${breath || "no breath: motion < 23"})`);
}

// ---------------------------------------------------------------- per file
const rows = [];
try {
for (const fp of files) {
  const base = path.basename(fp), label = opt("file") ? path.relative(dir, fp).replace(/\\/g, "/") : base.replace(/\.json$/, "");
  const P = readJson(fp), sById = Object.fromEntries((P.shots || []).filter((s) => s && s.id).map((s) => [s.id, s]));
  const idsOf = (id) => { const s = sById[id]; return s && Array.isArray(s.take) ? s.take : [id]; };
  const before = detail(P, base);
  const ent = [];
  for (const [id, o] of Object.entries(before)) for (const [who, e] of o.idle) {
    const s = sById[id], A = s && s.stage && (s.stage.actors || []).find((a) => keyOf(a) === who || a.key === who);
    ent.push({ shot: id, who, t0: e.from, t1: r2(e.from + e.run), e, si: 0, undos: [], fixes: [], kind: e.crowd != null ? "crowd" : A && isZombie(A.who) ? "dead" : "live" });
  }
  for (let round = 0; round < 8; round++) {
    const touched = new Map(), soloShot = new Set(ent.filter((x) => !x.done && x.solo).map((x) => x.shot)), took = new Set();
    for (const x of ent) {
      if (x.done) continue;
      const s = sById[x.shot];
      if (!s || !s.stage || !s.stage.plate) { x.done = true; x.left = s ? "no stage of its own in this file" : "shot not in this file (take follower?)"; continue; }
      if (soloShot.has(x.shot) && took.has(x.shot)) continue; // one fix at a time in a shot whose fixes together made a new row
      let f = tryFix(s, x); while (f.skip) { x.why = f.skip; x.si++; f = tryFix(s, x); }
      if (f.left) { x.done = true; x.left = f.left; continue; }
      x.cur = f; took.add(x.shot); (touched.get(x.shot) || touched.set(x.shot, []).get(x.shot)).push(x);
    }
    if (!touched.size) break;
    const after = detail(P, base, [...new Set([...touched.keys()].flatMap(idsOf))]);
    for (const [id, L] of touched) {
      const b = before[id] || EMPTY(), a = after[id] || EMPTY();
      const fresh = [...a.codes].filter((k) => !b.codes.has(k)).concat([...a.idle.keys()].filter((w) => !b.idle.has(w)).map((w) => `IDLE ${w}`));
      for (const x of L.slice().reverse()) {
        if (fresh.length) { x.cur.undo(); x.why = `made new row(s): ${fresh.join(", ")}`; if (L.length > 1 && !x.solo) x.solo = true; else x.si++; continue; }
        const now = a.idle.get(x.who);
        if (!now) { x.undos.push(x.cur.undo); x.fixes.push(x.cur.desc); x.done = true; x.kept = true; continue; }
        if (Math.abs(now.from - x.e.from) < 0.25 && now.run >= x.e.run - 0.25) { x.cur.undo(); x.why = STRAT[x.kind][x.si] === "brace" ? "the brace does not count (a dead one within 1.5 m): needs a blow / shove / dodge" : x.why || `${STRAT[x.kind][x.si]} did not clear the run`; x.si++; continue; }
        x.undos.push(x.cur.undo); x.fixes.push(x.cur.desc); x.e = now; x.si = 0; // that run cleared, the figure's next one shows: go on
      }
    }
  }
  // kept only when the figure's IDLE entry is gone: whatever is still idle loses every fix it got
  for (const x of ent) if (!x.kept) { for (const u of x.undos.reverse()) u(); x.left = x.left || (x.fixes.length ? `partly cleared (${x.fixes.join("; ")}) — reverted` : x.why || "not cleared"); }
  const kept = ent.filter((x) => x.kept);
  if (kept.length) { // final check (an end revert can change what another figure's fix did)
    const ids = [...new Set(kept.map((x) => x.shot))], fin = detail(P, base, [...new Set(ids.flatMap(idsOf))]);
    for (const id of ids) {
      const b = before[id], a = fin[id] || EMPTY(), bad = [...a.codes].some((k) => !b.codes.has(k)) || [...a.idle.keys()].some((w) => !b.idle.has(w));
      for (const x of kept.filter((y) => y.shot === id)) if (bad || a.idle.has(x.who)) { for (const u of x.undos.reverse()) u(); x.kept = false; x.left = "final check failed — reverted"; }
    }
  }
  for (const x of ent) {
    const r = { shot: x.shot, who: x.who, t0: x.t0, t1: x.t1, fix: x.kept ? x.fixes.join("; ") : x.left, kept: !!x.kept };
    rows.push(r);
    console.log(`${x.shot.padEnd(14)} ${x.who.padEnd(10)} ${x.t0.toFixed(1)}–${x.t1.toFixed(1)} s  ${x.kept ? "→ " + r.fix : "left: " + r.fix}`);
  }
  const K = ent.filter((x) => x.kept).length;
  if (write && K) { const bak = path.join(path.dirname(fp), "_bak", `_bak_unidle_${base}`); fs.mkdirSync(path.dirname(bak), { recursive: true }); if (!fs.existsSync(bak)) fs.copyFileSync(fp, bak); writeJson(fp, P); }
  if (!write && K) console.log("(dry run: --write to apply)");
  console.log(`unidle · ${label} · fixed ${K} / found ${ent.length} (left: ${ent.length - K})`);
}
} finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }
if (jsonOut) fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(rows, null, 1));
if (files.length > 1) { const K = rows.filter((r) => r.kept).length; console.log(`unidle · ${opt("parts") ? "parts " + opt("parts") : opt("part") ? "part " + opt("part") : "all parts"} · fixed ${K} / found ${rows.length} (left: ${rows.length - K})`); }
