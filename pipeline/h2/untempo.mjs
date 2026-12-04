#!/usr/bin/env node
// H2 — fixes fight-tempo's dead-time rows mechanically (gate-fix pass 2026-12-04: in 12 days part-gates showed fight-tempo LATE 186 rows,
// START 71, GAP 62, every one hand-fixed by fight agents, one gate run per edit). Reads fight-tempo's own rows (`--file <doc> --json`) and
// writes the smallest change — the HERO's steps (a LATE "early" fix also moves one dead one's last run); never moves a written blow / round:
//   START  the hero idle for the first N s while a threat is up → ONE `brace` (owner 2026-11-24: a waiting figure = one brace, never a
//          fidget) from max(0, first action − 4 s) to the first action; a shot without any action: a 4 s brace from 0.
//   GAP    the hero idle between two actions (or to the cut, threats left) → a `brace` over the gap (≤ 4 s = BRACE_MAX; a longer gap gets
//          4 s centred); a brace of his that ends right before / starts right after the gap is widened instead (one brace, never two
//          in a row) when the union fits 4 s.
//   LATE   the dead close in but the hero only fights in the next shot → his first action starts here, a motion-26 `fend` (the weapon
//          shoves it off at the chest, push 10 units — no kill, no knock-down, so the next shot's fight still starts on it):
//          "fend"  a closing dead one ARRIVES in reach on his ground line with ≥ 0.4 s left → the fend 0.12 s after it arrives;
//          "early" it arrives in reach only at the cut → its last run starts earlier (same spot, same dur, its later steps move along)
//                  when nothing of its own is in the way, so it arrives 0.45 s before the cut;
//          "step"  it stops short (≤ 3.2 heights, plates_meta `ground`) with ≥ 0.9 s left → he steps in (walk / run, ending as it arrives,
//                  0.55 heights off it on ITS ground line, inside the walk area) and fends.
//          A brace over the move / contact is shortened. The START / GAP rows the new fight brings are braced in the same run (the shot
//          goes back to its original when one is left). Never across named grounds (a gate / wall between them), never when the hero
//          is hidden, motion < 26, or the shot before would turn LATE in its place.
//   Breath: "hard" (a fight shot), none below motion 23 (as unidle). A hero hidden, held seated / lying / asleep / knocked down, or gripping
//   an object (`grip: { obj }` — pumping, hauling: work, not idle) is left for hand; a rider braces only in his held pose (written in).
// Each fix is VERIFIED on a temp copy: fight-tempo (the row gone, no new row in the shot), action-detail on the shot (no new code; a brace
// is reverted when the hero is still IDLE inside it — a dead one within 1.5 m: it must act, a brace does not count there), and for a
// LATE fix also reach-check, threat-check and cross-check on the shot, fight-read --check + carry --check on the shot and the next one,
// fight-variety (no new fail anywhere). A shot whose fixes together made a new row is retried one fix at a time; ≤ 10 rounds; a final
// check on the whole file reverts a shot whose kept fixes still show a new row (against the original file).
//   node pipeline/h2/untempo.mjs <ep dir> (--part N | --parts 1,6 | --file h2/parts/<any>.json) [--codes LATE,START,GAP] [--write] [--json out]
// No --write = the list only (verified the same way). --write: backup h2/parts/_bak/_bak_untempo_<basename> (once; inside _bak/ —
// join-parts reads every h2/parts/_*.json as a fragment), compact JSON. --file = a fragment laid over the parts (fight-tempo reads it as
// part-gates passes it) or any part-format file; only that file is written. Exit 0 unless it crashes.
// Last line: `untempo · <target> · fixed K / found M (left: L)`. Then part-gates (every gate re-runs), look at the fights.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BRACE_MAX, braceSpan } from "./brace.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { readJson, writeJson, CHANNEL_DIR } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--") && !/^[\d,]+$/.test(a) && !/\.json$/.test(a)) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const write = args.includes("--write"), jsonOut = opt("json");
const CODES = new Set((opt("codes") || "LATE,START,GAP").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean));
const here = path.dirname(fileURLToPath(import.meta.url)), pdir = path.join(dir, "h2", "parts");
const plan = readJson(path.join(dir, "shots.json")), planIdx = new Map(plan.shots.map((s, i) => [s.id, i]));
const castJ = readJson(path.join(dir, "h2", "cast.json"), {}), cast = castJ.characters || {}, MOTION = castJ.motion || 1;
const PM = loadPlatesMeta(dir);
const HERO = Object.entries(cast).find(([, c]) => c.role === "protagonist")?.[0] || "you";
const WVAR = (() => { try { const ep = readJson(path.join(dir, "episode.json")); return new Set(Object.entries(readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)).variants || {}).filter(([, v]) => (v && v.kind) !== "human").map(([k]) => k)); } catch { return new Set(); } })();
const isZombie = (who) => { if (!who) return false; const id = String(who).split("@")[0], c = cast[id]; return (c && c.kind === "zombie") || WVAR.has(id) || /@dead|^W\d+|zombie|^dead/.test(who); };
const keyOf = (a) => a.key || a.who;
const r2 = (v) => Math.round(v * 100) / 100;
const pct = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v);
const REST = /sit|seat|lie|lying|sleep|slump|knocked|prone|dead_|unconscious/;
const FEND_PUSH = 10, LATE_REACH = 260, LATE_DY = 45;

// ---------------------------------------------------------------- files
let files;
if (opt("file")) files = [path.resolve(dir, opt("file"))];
else {
  const want = opt("part") ? [+opt("part")] : opt("parts") ? opt("parts").split(",").map(Number) : null;
  files = fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f) && (!want || want.includes(+f.match(/\d+/)[0]))).sort().map((f) => path.join(pdir, f));
}
const target = opt("file") ? opt("file").replace(/\\/g, "/") : opt("parts") ? `parts ${opt("parts")}` : opt("part") ? `part ${opt("part")}` : "all parts";

// ---------------------------------------------------------------- the gates, as subprocesses on a temp copy of the working doc
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "untempo-"));
const run = (script, argv) => new Promise((res) => {
  const c = spawn(process.execPath, [path.join(here, script), dir, ...argv], { stdio: ["ignore", "pipe", "pipe"] }); let out = "", err = "";
  c.stdout.on("data", (b) => (out += b)); c.stderr.on("data", (b) => (err += b)); c.on("close", (code) => res({ out, err, code })); c.on("error", (e) => res({ out, err: e.message, code: 1 }));
});
async function tempoRows(tmp) { // fight-tempo's own rows: [{ id, dur, issues: [{ k, t, d, msg }] }]
  for (let k = 0; k < 2; k++) { const r = await run("fight-tempo.mjs", ["--file", tmp, "--json"]); try { return JSON.parse(r.out); } catch { if (k) throw new Error(`fight-tempo failed: ${(r.err || r.out).trim().split(/\r?\n/).slice(-3).join(" | ")}`); } }
}
async function detail(tmp, ids) { // action-detail per shot: { codes: { CODE: n }, idle: [{ who, from, run }] }
  const out = {}; if (!ids.length) return out;
  const jf = tmp.replace(/\.json$/, "") + "_ad.json"; fs.rmSync(jf, { force: true });
  let r; for (let k = 0; k < 2 && !fs.existsSync(jf); k++) r = await run("action-detail.mjs", ["--file", tmp, "--shots", ids.join(","), "--report", "--json", jf]);
  if (!fs.existsSync(jf)) throw new Error(`action-detail failed: ${String((r && r.err) || "").trim().split(/\r?\n/).slice(-3).join(" | ")}`);
  for (const p of JSON.parse(fs.readFileSync(jf, "utf8")).problems || []) {
    if (p.sc != null || /^scene /.test(p.msg || "")) continue; // scene-level rows depend on the selection
    const o = out[p.id] || (out[p.id] = { codes: {}, idle: [] }); o.codes[p.k] = (o.codes[p.k] || 0) + 1;
    if (p.k === "IDLE") for (const part of String(p.msg).split(" · ")) { const m = /^(\S+) ([\d.]+) s from ([\d.]+) s$/.exec(part); if (m) o.idle.push({ who: m[1], run: +m[2], from: +m[3] }); }
  }
  fs.rmSync(jf, { force: true }); return out;
}
async function reachMiss(tmp, ids) {
  const out = {}; if (!ids.length) return out;
  const r = await run("reach-check.mjs", ["--file", tmp, "--shots", ids.join(",")]); let cur = null;
  for (const ln of String(r.out || "").split(/\r?\n/)) { const m = /^(\S+): \d+ blows/.exec(ln); if (m) { cur = m[1]; out[cur] = out[cur] || 0; } else if (cur && /^\s+!/.test(ln)) out[cur]++; else if (/^(\S+): ! mount failed/.test(ln)) out[ln.split(":")[0]] = 99; }
  return out;
}
async function threatRows(tmp, ids) { // threat-check NEAR / HERD / FROZEN … by shot: [{ code, id }]
  const r = await run("threat-check.mjs", ["--file", tmp, "--shots", ids.join(",")]), out = []; let cur = null;
  for (const ln of String(r.out || "").split(/\r?\n/)) { const m = /^(\S+) · /.exec(ln); if (m) { cur = m[1]; continue; } const c = /^\s+([A-Z][A-Z_]{2,})\b/.exec(ln); if (c && cur) out.push({ code: c[1], id: cur }); }
  return out;
}
async function crossRows(tmp, ids) { // cross-check THROUGH … (a step-in through a fence / wall): [{ code, id }]
  const r = await run("cross-check.mjs", ["--file", tmp, "--shots", ids.join(","), "--report"]);
  return String(r.out || "").split(/\r?\n/).map((ln) => /^\s*([A-Z][A-Z_]{2,})\s+(\S+)\s/.exec(ln)).filter((m) => m && ids.includes(m[2])).map((m) => ({ code: m[1], id: m[2] }));
}
async function fightRead(tmp, ids) { // [{ code, id }]
  const jf = tmp.replace(/\.json$/, "") + "_fr.json"; fs.rmSync(jf, { force: true });
  const r = await run("fight-read.mjs", ["--check", "--report", "--json", jf, "--with", tmp, "--shots", ids.join(",")]);
  if (!fs.existsSync(jf)) throw new Error(`fight-read failed: ${(r.err || r.out || "").slice(-300)}`);
  const rows = JSON.parse(fs.readFileSync(jf, "utf8")).map((o) => ({ code: o.code, id: o.id })); fs.rmSync(jf, { force: true }); return rows;
}
async function carryRows(tmp, parts) {
  const r = await run("carry.mjs", ["--check", "--with", tmp, ...(parts.length ? ["--parts", parts.join(",")] : [])]);
  return String(r.out || "").split(/\r?\n/).map((ln) => /^\[[^\]]*\]\s+(POP|JUMP|STATE|DEAD_IDLE|ERROR|POP_VEHICLE)\s+(\S+)/.exec(ln)).filter(Boolean).map((m) => ({ code: m[1], id: m[2] }));
}
async function varietyFails(tmp) { const r = await run("fight-variety.mjs", ["--file", tmp, "--json", "--report"]); try { return (JSON.parse(r.out).fails || []).map((f) => f.split(":")[0]); } catch { return []; } }
const more = (before, after) => { const c = {}; for (const o of before) c[o.code + "|" + o.id] = (c[o.code + "|" + o.id] || 0) + 1;
  for (const o of after) c[o.code + "|" + o.id] = (c[o.code + "|" + o.id] || 0) - 1; return Object.entries(c).filter(([, v]) => v < 0).map(([k]) => k.replace("|", " ")); };

// ---------------------------------------------------------------- the hero's timeline (written steps, no engine)
const sortDo = (A, dur) => A.do.sort((a, b) => pct(a.t, dur) - pct(b.t, dur));
const heroOf = (st) => (st.actors || []).find((a) => String(a.who || "").split("@")[0] === HERO);
const poseAt = (A, t, dur) => { let p = A.pose; for (const q of [...(A.do || [])].sort((a, b) => pct(a.t, dur) - pct(b.t, dur))) { if (pct(q.t, dur) > t + 1e-6) break; if (q.pose !== undefined) p = q.pose; } return typeof p === "string" ? p : (p && (p.base || p.legs)) || ""; };
const gripAt = (A, t, dur) => { let g = null; for (const q of [...(A.do || [])].sort((a, b) => pct(a.t, dur) - pct(b.t, dur))) { if (pct(q.t, dur) > t + 1e-6) break; if (q.grip !== undefined) g = q.grip; } return g && typeof g === "object" && g.obj ? g.obj : null; };
// where an actor stands at T (its gos in order, linear) and which way it faces (face steps, a go's `face`, else the way it walks)
function posAt(A, T, dur) {
  let x = A.x, y = A.y, f = A.face ?? 1;
  for (const q of [...(A.do || [])].sort((a, b) => pct(a.t, dur) - pct(b.t, dur))) {
    const t = pct(q.t, dur); if (t > T + 1e-6) break;
    if (typeof q.face === "number") f = q.face;
    const g = q.go; if (!g || !Array.isArray(g.to)) continue;
    const d = g.dur || 0.5, u = Math.max(0, Math.min(1, (T - t) / d)), x0 = x ?? g.to[0], y0 = y ?? g.to[1];
    if (typeof g.face === "number") f = g.face; else if (!g.back && Math.abs(g.to[0] - x0) > 4) f = Math.sign(g.to[0] - x0);
    x = x0 + (g.to[0] - x0) * u; y = y0 + (g.to[1] - y0) * u;
  }
  return { x, y, f };
}
function closesIn(z, hx) { // fight-tempo's LATE test (kept in step with it)
  const gos = (z.do || []).filter((q) => q && q.go && Array.isArray(q.go.to)).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  if (!gos.length) return false;
  const x0 = z.x ?? gos[0].go.to[0], x1 = gos[gos.length - 1].go.to[0];
  if (!(Math.abs(x1 - hx) < Math.abs(x0 - hx) - 20)) return false;
  return !(Math.sign(x1 - hx) !== Math.sign(x0 - hx) && Math.abs(x1 - hx) > 80);
}
// the hero cannot take a brace / fend here (left for hand)
// (a rider may brace — aboard, gun up — but only in the pose he holds, written into the brace: a pose-less brace stands him up at motion 54)
const shownAt = (A, t, dur) => { let on = !A.hidden; for (const q of [...(A.do || [])].sort((a, b) => pct(a.t, dur) - pct(b.t, dur))) { if (pct(q.t, dur) > t + 1e-6) break;
  if (q.hide || (q.fade !== undefined && (typeof q.fade === "number" || (q.fade && (q.fade.to ?? 0) < 0.05)))) on = false; else if (q.show || q.fadeIn !== undefined) on = true; } return on; };
function heroBusy(st, A, t0, t1, dur, brace) {
  if (!shownAt(A, t0, dur) || !shownAt(A, t1, dur)) return "hero hidden then (hide / fade): nothing to fix on screen";
  const p = poseAt(A, t0, dur);
  if (A.ride && (!brace || !p)) return `hero rides ${typeof A.ride === "string" ? A.ride : "a vehicle"}${brace ? " without a held pose" : ""}`;
  if (REST.test(p) || /sleep/.test(String(A.expr || ""))) return `hero held in "${p || A.expr}" (seated / down: hand)`;
  const g = gripAt(A, t0, dur) || gripAt(A, t1, dur); if (g) return `hero works at ${g} (grip: work, not idle — choreography or a waiver)`;
  return null;
}
const motionOf = (st) => st.motion ?? MOTION;
const mkBrace = (st, t, d, A, dur) => { const breath = motionOf(st) < 23 ? false : "hard", pose = A && A.ride ? poseAt(A, t, dur) : null;
  return { t: r2(t), brace: pose ? { dur: r2(d), breath, pose } : breath ? r2(d) : { dur: r2(d), breath } }; };
const spanOf = (q, dur) => braceSpan(q, dur);
const setBrace = (q, t, d, st) => { const n = mkBrace(st, t, d); q.t = n.t; if (q.brace && typeof q.brace === "object") q.brace = { ...q.brace, dur: r2(d) }; else q.brace = n.brace; };

// one try → { desc, win? } (the step(s) are written into A.do) | { skip } (next strategy) | { left }
const STRAT = { START: ["lead", "open"], GAP: ["gap"], LATE: ["fend", "early", "step"] };
function tryFix(s, x) {
  const st = s.stage, dur = x.dur, how = STRAT[x.k][x.si];
  if (!how) return { left: x.why || "nothing left to try" };
  const A = heroOf(st); if (!A) return { left: "no hero actor in the shot" };
  A.do = A.do || [];
  if (x.k === "START") {
    const first = x.d; // the first action's start (fight-tempo `d`), = dur when he never acts
    let t0, t1;
    if (how === "lead") { if (first >= dur - 0.05) return { skip: "no action in the shot" }; t1 = first + 0.05; t0 = Math.max(0, t1 - BRACE_MAX); }
    else { t0 = 0; t1 = Math.min(dur, BRACE_MAX); }
    const busy = heroBusy(st, A, t0, t1, dur, true); if (busy) return { left: busy };
    // his brace that starts right at / after the first action: pull its start back instead of a second one
    const nxt = A.do.find((q) => { const sp = spanOf(q, dur); return sp && sp[0] >= t1 - 0.1 && sp[0] <= t1 + 0.4 && sp[1] - t0 <= BRACE_MAX; });
    if (nxt) { const sp = spanOf(nxt, dur); setBrace(nxt, t0, sp[1] - t0, st); sortDo(A, dur); return { desc: `brace pulled back to ${r2(t0)}–${r2(sp[1])} s`, win: [t0, sp[1]] }; }
    const q = mkBrace(st, t0, t1 - t0, A, dur); A.do.push(q); sortDo(A, dur);
    return { desc: `brace ${q.t}–${r2(t1)} s${how === "open" ? " (no action in the shot)" : " → his first action"}`, win: [t0, t1] };
  }
  if (x.k === "GAP") {
    const tail = /to the cut/.test(x.msg);
    let t0 = Math.max(0, x.t - 0.05), t1 = tail ? Math.min(dur, x.t + BRACE_MAX) : x.t + x.d + 0.05;
    if (t1 - t0 > BRACE_MAX) { const c = (t0 + t1) / 2; t0 = c - BRACE_MAX / 2; t1 = c + BRACE_MAX / 2; }
    const busy = heroBusy(st, A, t0, t1, dur, true); if (busy) return { left: busy };
    // a brace of his ending right before the gap / starting right after it: one brace when the union fits 4 s
    for (const q of A.do) { const sp = spanOf(q, dur); if (!sp) continue;
      const before = sp[1] >= t0 - 0.35 && sp[1] <= t0 + 0.15, after = sp[0] >= t1 - 0.15 && sp[0] <= t1 + 0.35;
      if ((before || after) && Math.max(sp[1], t1) - Math.min(sp[0], t0) <= BRACE_MAX) { const a = Math.min(sp[0], t0), b = Math.max(sp[1], t1); setBrace(q, a, b - a, st); sortDo(A, dur); return { desc: `brace widened to ${r2(a)}–${r2(b)} s`, win: [t0, t1] }; } }
    const q = mkBrace(st, t0, t1 - t0, A, dur); A.do.push(q); sortDo(A, dur);
    return { desc: `brace ${q.t}–${r2(t1)} s${tail ? " (to the cut)" : ""}`, win: [t0, t1] };
  }
  // LATE: a fend at the first dead one that arrives within reach on his ground line
  if (motionOf(st) < 26) return { left: `motion ${motionOf(st)} < 26 (no fend step): the first blow by hand` };
  if (A.nofight) return { left: `hero nofight (${A.nofight})` };
  // "fend":  one that arrives in reach with ≥ 0.4 s left → the fend 0.12 s after it arrives;
  // "early": one that arrives in reach only at the cut → its last go starts earlier (same dur, same spot; its steps after it move along)
  //          so it arrives 0.45 s before the cut, when nothing of its own is in the way;
  // "step":  one that stops short (≤ 3.2 heights off) with ≥ 0.9 s left → the hero steps in to meet it (a walk / run go to 0.55 heights
  //          off it on ITS ground line, ending as it arrives), then the fend. Heights from plates_meta `ground` (none → not tried).
  const LATEST = dur - 0.4, cands = [], gm = (PM[st.plate] || {}).ground, walk = (PM[st.plate] || {}).walk;
  const hAt = (y) => (Array.isArray(gm) && gm.length === 2 ? gm[0][1] + ((gm[1][1] - gm[0][1]) * (y - gm[0][0])) / ((gm[1][0] - gm[0][0]) || 1) : null);
  const heroMoves = (a, b) => A.do.some((q) => { const t = pct(q.t, dur); return ((q.go && t < b && t + (q.go.dur || 0.5) > a) || ((q.strike || q.combo || q.fend || q.pin || q.trip || q.takedown || q.clinch || q.slam) && t > a - 0.3 && t < b + 0.3)); });
  for (const z of st.actors || []) {
    if (z === A || !isZombie(z.who) || (z.do || []).some((q) => q.down && pct(q.t, dur) <= 0.05) || /^lie|dead_/.test(String(z.pose || ""))) continue;
    if (!closesIn(z, A.x)) continue;
    const zd = [...(z.do || [])].sort((a, b) => pct(a.t, dur) - pct(b.t, dur)), gos = zd.filter((q) => q.go && Array.isArray(q.go.to)), g = gos[gos.length - 1];
    const tg = pct(g.t, dur), ta = tg + (g.go.dur || 0.5), name = keyOf(z);
    if ((A.ground || z.ground) && A.ground !== z.ground) { cands.push({ why: `${name} is on another ground (${z.ground || "the floor"} / his ${A.ground || "floor"}): a gate / wall between them` }); continue; }
    const h = posAt(A, ta + 0.12, dur), zp = posAt(z, ta + 0.12, dur), dx = zp.x - h.x, dy = zp.y - h.y, H = hAt(zp.y);
    const RX = H ? Math.min(LATE_REACH, 1.2 * H) : LATE_REACH, RY = H ? Math.min(LATE_DY, 0.15 * H) : LATE_DY;
    const inReach = Math.abs(dx) <= RX && Math.abs(dy) <= RY;
    if (how === "step") {
      if (inReach) continue;
      if (!H) { cands.push({ why: `${name} stops ${Math.round(Math.hypot(dx, dy))} px off (no ground measure on ${st.plate} to step in)` }); continue; }
      if (Math.hypot(dx, dy) > 3.2 * H) { cands.push({ why: `${name} stops ${Math.round(Math.hypot(dx, dy))} px off (> 3.2 heights: choreography)` }); continue; }
      const sg = Math.sign(dx || h.f || 1), R = 0.55 * H, S = [Math.round(Math.abs(dx) > R ? zp.x - sg * R : h.x), Math.round(zp.y)];
      if (Array.isArray(walk) && (S[0] < walk[0] || S[0] > walk[2] || S[1] < walk[1] - 2 || S[1] > walk[3] + 2)) { cands.push({ why: `${name}: the spot to meet it is off the walk area` }); continue; }
      const p0 = posAt(A, Math.max(0, ta - 1.2), dur), dGo = Math.hypot(S[0] - p0.x, S[1] - p0.y), gd = r2(Math.max(0.35, Math.min(1.1, dGo / (2.2 * H))));
      const ts = r2(Math.max(0.1, ta - gd + 0.05)), T = r2(Math.max(ts + gd, ta) + 0.1);
      if (T > LATEST || ta > dur - 0.9) { cands.push({ why: `${name} arrives at ${r2(ta)} s (no room to step in and strike)` }); continue; }
      if (heroMoves(ts - 0.05, T + 0.3)) { cands.push({ why: `hero busy (a go / blow) when he would step in to ${name}` }); continue; }
      if (zd.some((q) => q.down && pct(q.t, dur) < T + 0.3)) continue;
      cands.push({ z, T, ts, S, gd, gait: dGo / gd > 1.3 * H ? "run" : "walk", dist: dGo, face: Math.abs(dx) > R || Math.sign(dx || 1) === Math.sign(h.f || 1) ? null : sg });
      continue;
    }
    if (!inReach) { cands.push({ why: `${name} stops ${Math.round(Math.hypot(dx, dy))} px off (dx ${Math.round(dx)}, dy ${Math.round(dy)})`, far: true }); continue; }
    if (Math.sign(dx || 1) !== Math.sign(h.f || 1)) { cands.push({ why: `hero faces away from ${name}` }); continue; }
    let T = r2(ta + 0.12), shift = 0;
    if (T > LATEST) {
      if (how !== "early") { cands.push({ why: `${name} arrives at ${r2(ta)} s (at the cut)`, late: true }); continue; }
      shift = r2(T - (dur - 0.45));
      const prevEnd = Math.max(0, ...zd.filter((q) => pct(q.t, dur) < tg - 1e-6).map((q) => pct(q.t, dur) + (q.go ? q.go.dur || 0.5 : q.emerge || q.wall_out ? (q.emerge || q.wall_out).dur || 1.2 : q.struggle ? q.struggle.dur || 0.5 : 0)));
      if (zd.some((q) => typeof q.t !== "number" && pct(q.t, dur) >= tg - 1e-6)) { cands.push({ why: `${name} times written in %` }); continue; }
      if (tg - shift < prevEnd + 0.05) { cands.push({ why: `${name} arrives at ${r2(ta)} s and its run cannot start earlier (its own step before it)` }); continue; }
      T = r2(T - shift);
    } else if (how === "early") continue;
    if (zd.some((q) => q.down && pct(q.t, dur) < T + 0.3)) continue;
    cands.push({ z, T, shift, tg, dist: Math.abs(dx) });
  }
  const ok = cands.filter((c) => c.z).sort((a, b) => a.T - b.T || a.dist - b.dist);
  if (!ok.length) return how === "step" ? { left: [...new Set([x.why, ...cands.map((c) => c.why)].filter(Boolean).flatMap((w) => w.split("; ")))].join("; ") || "no closing dead one found" } : { skip: cands.map((c) => c.why).join("; ") || x.why || "no closing dead one in reach" };
  const { z, T, shift, tg, ts, S, gd, gait, face } = ok[0];
  const t0 = ts ?? T - 0.5, busy = heroBusy(st, A, t0, T + 0.3, dur); if (busy) return { left: busy };
  if (!S && heroMoves(T - 0.5, T + 0.3)) return { skip: "hero moving at the contact (a go): choreography" };
  // a brace over the step / contact would hold him: it ends where he starts to move (a brace that would be < 0.2 s goes)
  const cut = A.do.map((b) => [b, spanOf(b, dur)]).filter(([, sp]) => sp && sp[0] < T + 0.3 && sp[1] > t0);
  if (shift) for (const q of z.do) if (typeof q.t === "number" && q.t >= tg - 1e-6) q.t = r2(q.t - shift);
  for (const [b, sp] of cut) { if (t0 - sp[0] >= 0.2) setBrace(b, sp[0], t0 - sp[0], st); else A.do = A.do.filter((q) => q !== b); }
  if (S) A.do.push({ t: ts, go: { to: S, gait, dur: gd, ...(face ? { face } : {}) } });
  A.do.push({ t: T, fend: { target: keyOf(z), push: FEND_PUSH, tempo: "fierce" } }); sortDo(A, dur);
  return { desc: `${S ? `step in (${gait} ${ts}–${r2(ts + gd)} s to [${S}]) + ` : ""}fend ${keyOf(z)} at ${T} s${shift ? ` (its run starts ${shift} s earlier)` : ""}${cut.length ? ", brace ended where he moves" : ""}`, win: [t0, T + 0.3], late: true };
}

// ---------------------------------------------------------------- per file
const rowsOut = [];
let K = 0, M = 0;
const dump = (P, tmp) => fs.writeFileSync(tmp, JSON.stringify(P));
const sameRow = (a, b) => a.k === b.k && (a.k !== "GAP" || Math.abs(a.t - b.t) < 0.35);
try {
for (const fp of files) {
  const base = path.basename(fp), label = opt("file") ? path.relative(dir, fp).replace(/\\/g, "/") : base.replace(/\.json$/, "");
  const P = readJson(fp), sById = Object.fromEntries((P.shots || []).filter((s) => s && s.id).map((s) => [s.id, s]));
  const tmp = path.join(tmpDir, base); dump(P, tmp);
  const before = await tempoRows(tmp), bById = Object.fromEntries(before.map((r) => [r.id, r]));
  const ent = [];
  for (const r of before) for (const i of r.issues) if (CODES.has(i.k)) ent.push({ shot: r.id, dur: r.dur, k: i.k, t: i.t, d: i.d, msg: i.msg, si: 0 });
  M += ent.length;
  if (!ent.length) { console.log(`  ${label}: no ${[...CODES].join(" / ")} rows`); continue; }
  const heroDo = (id) => { const s = sById[id]; return s && s.stage ? JSON.stringify(s.stage) : null; }; // the whole stage (an "early" LATE fix moves a dead one too)
  const restore = (id, json) => { sById[id].stage = JSON.parse(json); };
  const ORIG = {}; for (const x of ent) if (sById[x.shot] && ORIG[x.shot] === undefined) ORIG[x.shot] = heroDo(x.shot);
  const ids0 = [...new Set(ent.map((x) => x.shot))];
  const adBefore = await detail(tmp, ids0);
  const lateIds = [...new Set(ent.filter((x) => x.k === "LATE").map((x) => x.shot))];
  const prevOf = (id) => { const i = (P.shots || []).findIndex((s) => s && s.id === id); const n = i > 0 && P.shots[i - 1]; return n && n.id; };
  const nextOf = (id) => { const i = (P.shots || []).findIndex((s) => s && s.id === id); const n = i >= 0 && P.shots[i + 1]; return n && n.id; };
  const partsOf = (ids) => [...new Set(ids.map((id) => (plan.shots[planIdx.get(id)] || {}).part).filter((v) => v != null))];
  // the LATE baselines (reach / threat / fight-read / carry / variety), measured once on the ORIGINAL (tmp holds it until round 1)
  let lb = null;
  if (lateIds.length) { const ids = [...new Set(lateIds.flatMap((id) => [id, nextOf(id)]).filter(Boolean))];
    const [reach, th, fr, cr, vf, xc] = await Promise.all([reachMiss(tmp, lateIds), threatRows(tmp, lateIds), fightRead(tmp, ids), carryRows(tmp, partsOf(ids)), varietyFails(tmp), crossRows(tmp, lateIds)]);
    lb = { ids, reach, th, fr, cr, vf, xc }; }
  for (const x of ent) if (!sById[x.shot] || !sById[x.shot].stage || !heroOf(sById[x.shot].stage)) { x.done = true; x.left = sById[x.shot] ? "no hero stage of its own in this file (take follower?)" : "shot not in this file"; }

  const bNow = {}; // shot → the rows accepted so far (a LATE fix's follow-up rows join it)
  for (let round = 0; round < 10; round++) {
    const touched = new Map(), snap = {};
    for (const x of ent) {
      if (x.done) continue;
      const L = touched.get(x.shot);
      if (L && (x.solo || L.some((y) => y.solo))) continue; // one fix at a time in a shot whose fixes together made a new row
      if (!L) snap[x.shot] = heroDo(x.shot);
      const pre = heroDo(x.shot); // a strategy that gives up half-way leaves nothing behind
      let f = tryFix(sById[x.shot], x); while (f.skip) { restore(x.shot, pre); x.why = f.skip; x.si++; f = tryFix(sById[x.shot], x); }
      if (f.left) { restore(x.shot, pre); x.done = true; x.left = f.left; if (!L) delete snap[x.shot]; continue; }
      x.cur = f; (L || touched.set(x.shot, []).get(x.shot)).push(x);
    }
    if (!touched.size) break;
    dump(P, tmp);
    const ids = [...touched.keys()], hasLate = ids.some((id) => touched.get(id).some((y) => y.cur.late));
    const [after, adAfter] = await Promise.all([tempoRows(tmp), detail(tmp, ids)]);
    const aById = Object.fromEntries(after.map((r) => [r.id, r]));
    let lateNew = {}; // shot → [new rows] from the LATE checks
    if (hasLate) {
      const B = lb, lids = ids.filter((id) => touched.get(id).some((y) => y.cur.late));
      const lset = [...new Set(lids.flatMap((id) => [id, nextOf(id)]).filter(Boolean))];
      const [reach, th, fr, cr, vf, xc] = await Promise.all([reachMiss(tmp, lids), threatRows(tmp, lids), fightRead(tmp, lset), carryRows(tmp, partsOf(lset)), varietyFails(tmp), crossRows(tmp, lids)]);
      const vNew = vf.filter((f) => !B.vf.includes(f)), frNew = more(B.fr.filter((o) => lset.includes(o.id)), fr), crNew = more(B.cr.filter((o) => lset.includes(o.id)), cr.filter((o) => lset.includes(o.id)));
      const thNew = more(B.th.filter((o) => lids.includes(o.id)), th).concat(more(B.xc.filter((o) => lids.includes(o.id)), xc));
      for (const id of lids) { const n = []; if ((reach[id] || 0) > (B.reach[id] || 0)) n.push(`reach miss`);
        n.push(...thNew.filter((k) => k.endsWith(" " + id)).map((k) => "threat-check " + k));
        n.push(...frNew.filter((k) => k.endsWith(" " + id) || k.endsWith(" " + nextOf(id))).map((k) => "fight-read " + k), ...crNew.filter((k) => k.endsWith(" " + id) || k.endsWith(" " + nextOf(id))).map((k) => "carry " + k), ...vNew.map((v) => "variety " + v));
        if (lids.length === 1) n.push(...frNew.filter((k) => !n.includes("fight-read " + k)).map((k) => "fight-read " + k)); // a take master id
        lateNew[id] = [...new Set(n)]; }
    }
    for (const [id, L] of touched) {
      const b = bNow[id] || (bById[id] || { issues: [] }).issues, a = (aById[id] || { issues: [] }).issues;
      const freshRows = a.filter((r) => !b.some((o) => sameRow(o, r))), fresh = freshRows.map((r) => r.k);
      const ab = (adBefore[id] || { codes: {} }).codes, aa = (adAfter[id] || { codes: {}, idle: [] });
      for (const [k, n] of Object.entries(aa.codes)) if (n > (ab[k] || 0)) fresh.push(`action-detail ${k}`);
      fresh.push(...(lateNew[id] || []));
      // a LATE fix makes this shot a fight: the shot before it must not turn LATE in its place
      if (L.some((y) => y.cur.late)) { const pv = prevOf(id); if (pv) { const pb = bNow[pv] || (bById[pv] || { issues: [] }).issues, pa = (aById[pv] || { issues: [] }).issues;
        for (const r of pa) if (!pb.some((o) => sameRow(o, r))) fresh.push(`${r.k} in ${pv} (the shot before)`); } }
      // a LATE fix makes the shot a fight: the START / GAP rows that come with it are filled next (braces); the shot goes back to its
      // original when one of them is left
      const y0 = L[0], follow = L.length === 1 && y0.cur.late && !a.some((r) => sameRow(y0, r)) && fresh.length && fresh.length === freshRows.length && freshRows.every((r) => (r.k === "START" || r.k === "GAP") && CODES.has(r.k));
      if (follow) { y0.done = true; y0.kept = true; y0.fix = `${y0.cur.desc} (+ ${freshRows.length} follow-up row(s))`; bNow[id] = a;
        for (const r of freshRows) ent.push({ shot: id, dur: (aById[id] || {}).dur || y0.dur, k: r.k, t: r.t, d: r.d, msg: r.msg, si: 0, child: y0 }); continue; }
      if (fresh.length) {
        restore(id, snap[id]);
        if (L.length > 1) for (const y of L) y.solo = true;
        else { L[0].why = `made new row(s): ${[...new Set(fresh)].join(", ")}`; L[0].si++; }
        continue;
      }
      // a brace with the hero still IDLE inside it: a dead one at arm's reach — the brace does not count there, he must act
      const heroKey = keyOf(heroOf(sById[id].stage)), fake = (y) => !y.cur.late && aa.idle.some((e) => (e.who === heroKey || e.who === HERO) && e.from < y.cur.win[1] - 0.1 && e.from + e.run > y.cur.win[0] + 0.1);
      const cleared = (y) => !a.some((r) => sameRow(y, r)) && !fake(y);
      if (L.every(cleared)) { for (const y of L) { y.done = true; y.kept = true; y.fix = y.cur.desc; } continue; }
      restore(id, snap[id]); // some did not clear: retry the ones that did (alone or together) next round
      for (const y of L) if (!cleared(y)) { y.why = fake(y) ? "a dead one within 1.5 m (the hero still IDLE in the brace): needs a blow / shove / dodge" : `${STRAT[y.k][y.si]} did not clear the row`; y.si++; }
    }
  }
  for (const x of ent) if (x.child && x.child.kept && !x.kept) { // a follow-up row left: the LATE fix it came with goes too (whole shot)
    restore(x.shot, ORIG[x.shot]);
    for (const y of ent.filter((q) => q.shot === x.shot && q.kept)) { y.kept = false; y.left = `reverted: the LATE fix's follow-up ${x.k} at ${x.t} s was left (${x.left || x.why || "not cleared"})`; }
  }
  // final check: every shot with kept fixes against the original (a later round can change what an earlier fix did)
  const kept = ent.filter((x) => x.kept);
  if (kept.length) {
    dump(P, tmp);
    const ids = [...new Set(kept.map((x) => x.shot))], [fin, adFin] = await Promise.all([tempoRows(tmp), detail(tmp, ids)]), fById = Object.fromEntries(fin.map((r) => [r.id, r]));
    for (const id of ids) {
      const b = (bById[id] || { issues: [] }).issues, a = (fById[id] || { issues: [] }).issues, ab = (adBefore[id] || { codes: {} }).codes, aa = (adFin[id] || { codes: {} }).codes;
      const bad = a.some((r) => !b.some((o) => sameRow(o, r))) || Object.entries(aa).some(([k, n]) => n > (ab[k] || 0)) || kept.some((x) => x.shot === id && a.some((r) => sameRow(x, r)));
      const pv = kept.some((x) => x.shot === id && x.k === "LATE") && prevOf(id), pb = pv && (bById[pv] || { issues: [] }).issues;
      const prevBad = pv && (fById[pv] || { issues: [] }).issues.some((r) => !pb.some((o) => sameRow(o, r)));
      if (bad || prevBad) { restore(id, ORIG[id]); for (const x of kept.filter((y) => y.shot === id)) { x.kept = false; x.left = "final check failed — reverted"; } }
    }
  }
  for (const x of ent) {
    const r = { shot: x.shot, code: x.k, t: x.t, follow: !!x.child, fix: x.kept ? x.fix : x.left || x.why || "not cleared", kept: !!x.kept };
    rowsOut.push(r);
    console.log(`${x.child ? "+ " : ""}${x.shot.padEnd(x.child ? 12 : 14)} ${x.k.padEnd(5)} ${String(x.t).padStart(5)} s  ${x.kept ? "→ " + r.fix : "left: " + r.fix}`);
  }
  const k = ent.filter((x) => x.kept && !x.child).length; K += k;
  if (write && k) { const bak = path.join(path.dirname(fp), "_bak", `_bak_untempo_${base}`); fs.mkdirSync(path.dirname(bak), { recursive: true }); if (!fs.existsSync(bak)) fs.copyFileSync(fp, bak); writeJson(fp, P); }
  if (files.length > 1) console.log(`  ${label}: fixed ${k} / found ${ent.filter((x) => !x.child).length}`);
}
} finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }
if (!write && K) console.log("(dry run: --write to apply)");
if (jsonOut) fs.writeFileSync(path.resolve(jsonOut), JSON.stringify({ found: M, fixed: K, rows: rowsOut }, null, 1));
console.log(`untempo · ${target} · fixed ${K} / found ${M} (left: ${M - K})`);
