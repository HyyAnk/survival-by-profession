#!/usr/bin/env node
// H2 — UNJUMP: the carry gate's JUMP rows, fixed in the part files (gate-fix pass, 2026-12-04; part-gates showed carry JUMP 203 times in
// 12 days, fight / planner agents moved start spots by hand, one gate run per edit). Owner rule "one place = one take" (CLAUDE.md, carry.mjs):
// consecutive same-plate shots run on — a figure starts the next shot where the previous one left it, else the boundary stays a hard cut.
// carry.mjs already moves a planned start that is merely elsewhere (it starts the figure where it stood and walks it to the planned spot), so
// what reaches a JUMP row is a seam carry cannot bridge by itself. The plan is built exactly as h2-merge does (pop-lib checkPlan: part
// stages → Master Take compiler → carry, in memory, scoped to the scene); carry now keeps the measured seam on each JUMP item (`jump`:
// moves[] = key, prev = where the previous shot's last frame draws it, seam = where this shot's first frame draws it after carry's own
// fix; late[] = it must act at < 1.2 s but starts too far from its planned spot; intr[] = left out but standing in the framing).
// Each candidate below is laid on a copy of the part files and the scene is checked again; it is kept only when that figure is gone from
// the boundary's JUMP row and no POP / JUMP / STATE / DEAD_IDLE / ERROR row of the scene is new or names a new figure. Boundaries are done in
// time order (a moved start / end changes the next one), every figure of a row in turn.
//   start  (moves) the next shot's actor `x` / `y` moved by the drawn offset (previous end − its planned first frame; on a `ground` also
//          x only) — a start written off the seam that carry did not move (same `ground` deck: carry never carries y there);
//   end    (moves: the next shot pins the figure from t 0 — a door action, a seat, a step-in; late: it must be at its spot to act) the previous
//          shot walks it there instead: its LAST go (nothing but looks / faces / poses / breath / talk after it) aims at the spot, shifted by
//          the same offset; with no such go a short walk (1.3 heights / s, a run over 2.4) is added at the end of the previous shot when
//          that tail is quiet;
//   keep   (intr: left out of the shot, standing in its medium framing) the figure is put in the shot on purpose where it stood, in the
//          pose / props it had (a living one turns its head to the nearest figure; a body stays down) — never a live dead one (it needs a
//          move: DEAD_IDLE), never in a `close` shot, never on top of one of the shot's own figures at 0.45 / 0.75 of the shot;
//   vehicle start  (a rider, the same vehicle id and seat on both sides) the vehicle object's plain `x` / `y` start in the next shot moves by
//          the rider's drawn offset (its moves keep their targets; a `path` / `legs` vehicle is a hand fix).
//   Guard: a moved spot never leaves the plates_meta walk box when the planned one was inside it (plain floor only), and the edited shot
//   draws the figure across no measured obstacle it did not cross before (cross-check THROUGH); after the carry check, reach-check,
//   fight-read (--check, the scene laid over the parts) on the edited shot and fight-variety on its file may show no row the files before
//   the edit did not have (a start a blow's reach, a facing or an auto blow depends on stays a hand fix). A row that stays a cut keeps none of its figure fixes (rolled back).
//   Cap: the seam ≤ 1.5 × the figure's height (bigger = a real blocking change). Never touched (left, with the reason): a seat swap or a
//   change of vehicle across the cut, a change of `ground` across the cut (onto a deck, up a ladder: H2_SHOT_GUIDE §3 rule 2 — inside one
//   shot), a hand-authored `take` follower, a shot outside the target (--part / --file). Shots with `cut` never reach a JUMP row (carry SKIP).
//   node pipeline/h2/unjump.mjs <ep dir> [--part N | --parts 1,6 | --file h2/parts/<f>.json] [--write] [--json out.json]
//   (no --write = the list only; backups h2/parts/_bak_unjump_<file> once, beside the file; --file = a fragment laid over the parts last,
//   only its shots edited, only that file written) — then: node pipeline/h2/part-gates.mjs <ep> --part N (every gate again)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkPlan } from "./pop-lib.mjs";
import { loadEngine, camRect, figureBox } from "./engine-node.mjs";
import { fragmentIds } from "./part-overlay.mjs";
import { compactJson } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--") && !/\.json$/.test(a) && !/^[\d,]+$/.test(a)) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const FILE = opt("file"), fabs = FILE && (path.isAbsolute(FILE) ? FILE : path.join(dir, FILE)), FKEY = FILE && `~with:${FILE}`;
const write = args.includes("--write"), only = FILE ? null : (opt("parts") || opt("part")) ? (opt("parts") || opt("part")).split(",").map(Number) : null;
const CAP = 1.5; // × the figure's height: a bigger seam is a blocking change, left for a hand fix
const PROB = ["POP", "JUMP", "STATE", "DEAD_IDLE", "ERROR"];
const R0 = Math.round, r2 = (v) => Math.round(v * 100) / 100;
const clone = (v) => JSON.parse(JSON.stringify(v));
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const base = (w) => String(w || "").split("@")[0];

const pdir = path.join(dir, "h2", "parts");
const raw = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8"));
const shotById = Object.fromEntries(raw.shots.map((t) => [t.id, t]));
let files = {};
for (const f of fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f))) files[f] = JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8"));
const fragRaw = FILE ? JSON.parse(fs.readFileSync(fabs, "utf8")) : null;
if (FILE) files[FKEY] = Array.isArray(fragRaw) ? { shots: fragRaw } : fragRaw; // laid on last: its shots win (as join-parts splices it)
const target = FILE || (only ? `part${only.length > 1 ? "s" : ""} ${only.join(",")}` : "all parts");

// the shots in scope (whose boundaries are reported) and the part-file copy of each shot (the last file laid on wins)
const fragIds = FILE ? fragmentIds(raw, { file: FILE, doc: files[FKEY] }) : null;
const inScope = (id) => (fragIds ? fragIds.has(id) : !only || only.includes(Number((shotById[id] || {}).story_part)));
const scope = raw.shots.filter((t) => inScope(t.id)).map((t) => t.id);
function partShotOf(F, id) {
  let hit = null;
  for (const [f, P] of Object.entries(F)) for (const s of P.shots || []) {
    if (s.id === id) hit = { f, s };
    else if (Array.isArray(s.take) && s.take.includes(id) && !(hit && hit.s.id === id && hit.f === f)) hit = { f, s, follower: true };
  }
  return hit;
}
const editable = (ps) => !!ps && !ps.follower && (FILE ? ps.f === FKEY : !only || only.includes(Number((shotById[ps.s.id] || {}).story_part)));
const actorOf = (s, key) => { const A = (s.stage && s.stage.actors) || []; return A.find((a) => (a.key || a.who) === key) || A.find((a) => !a.key && base(a.who) === base(key)) || null; };

async function check(F, ids) {
  let rep = null;
  await checkPlan(dir, { partFiles: F, scope: ids, onCarry: (r) => { rep = r; } });
  if (!rep) { console.error("unjump: carry is off (h2/cast.json has no `carry: 1`)"); process.exit(0); }
  return rep;
}
const keysOf = (it) => (it.code === "JUMP" && it.jump ? [...it.jump.moves.map((m) => m.key), ...it.jump.late.map((m) => m.key), ...it.jump.intr] : [it.msg]);
const probs = (rep) => { const m = new Map(); for (const it of rep.items) if (PROB.includes(it.code)) m.set(`${it.code}|${it.prev}|${it.next}`, new Set(keysOf(it))); return m; };
// the trial is kept when `key` left the row and nothing in the scene is new
function better(old, now, sig, key) {
  const row = now.get(sig); if (row && row.has(key)) return false;
  for (const [s, ks] of now) { const o = old.get(s); if (!o) return false; for (const k of ks) if (!o.has(k)) return false; }
  return true;
}

// steps after which the previous shot's last go may be re-aimed / a walk added: looks, faces, poses, breath, talk — nothing that acts or moves
const BENIGN = new Set(["t", "look", "face", "expr", "feel", "say", "pose", "blend", "breath", "brace", "talk", "blink", "nod", "dur", "_carry", "struggle", "snap", "idle"]);
const quiet = (q) => Object.keys(q).every((k) => BENIGN.has(k));
function endEdits(pa, P, T, pd, h) {
  const out = [], dx = T[0] - P[0], dy = T[1] - P[1], dist = Math.hypot(dx, dy);
  if (dist < 4) return out;
  const steps = (pa.do || []).filter((q) => typeof q.t === "number");
  const gos = steps.filter((q) => q.go && Array.isArray(q.go.to)).sort((a, b) => (a.t + (a.go.dur || 0)) - (b.t + (b.go.dur || 0)));
  const last = gos[gos.length - 1];
  if (last && steps.filter((q) => q.t >= last.t - 1e-3 && q !== last).every(quiet)) {
    out.push({ rule: "end:re-aim", was: last.go.to, spot: [last.go.to[0] + dx, last.go.to[1] + dy], apply: (a) => { const q = a.do.find((x) => x.t === last.t && x.go && Array.isArray(x.go.to)); q.go = { ...q.go, to: [R0(q.go.to[0] + dx), R0(q.go.to[1] + dy)] }; } });
  }
  // a walk added in the tail: only over looks / faces / expressions / talk / poses (a brace, a strain or an idle there holds the figure)
  const walkOk = (q) => Object.keys(q).every((k) => /^(t|look|face|expr|feel|say|talk|blink|nod|pose|blend|breath|_carry)$/.test(k));
  const busyTill = Math.max(0, ...steps.filter((q) => !walkOk(q)).map((q) => q.t + (q.go ? q.go.dur || 0 : (q[Object.keys(q).find((k) => k !== "t")] || {}).dur || 0.3)));
  let tau = Math.min(1.2, Math.max(0.35, dist / (1.3 * h))), gait = "walk";
  if (dist / tau > 2.4 * h) gait = "run";
  const tS = r2(pd - tau - 0.08);
  if (tS > 0.1 && tS >= busyTill + 0.05) {
    out.push({ rule: `end:${gait}`, was: P, spot: T, apply: (a) => { a.do = [...(a.do || []), { t: tS, go: { to: [R0(T[0]), R0(T[1])], gait, dur: r2(tau) } }].sort((p, q) => (p.t ?? 0) - (q.t ?? 0)); } });
  }
  return out;
}

// ground guard: a moved spot never leaves the plate's walk area (plates_meta walk box) when the planned one was inside it, and the figure's
// own path in the edited shot never crosses a measured obstacle it did not cross before (the cross-check THROUGH rule: feet across an
// obstacle's foot line outside its gaps, no cross / climb then) — the raw part stage, mounted alone, 10 fps
const E = loadEngine(dir), PM = E.plates || {};
const inWalk = (plate, p) => { const w = (PM[plate] || {}).walk; return !(Array.isArray(w) && w.length === 4 && w[2] > w[0]) || (p[0] >= w[0] && p[0] <= w[2] && p[1] >= w[1] && p[1] <= w[3]); };
const segX = (p1, p2, q1, q2) => { const r = [p2[0] - p1[0], p2[1] - p1[1]], d = [q2[0] - q1[0], q2[1] - q1[1]], den = r[0] * d[1] - r[1] * d[0]; if (Math.abs(den) < 1e-9) return null; const w = [q1[0] - p1[0], q1[1] - p1[1]], t = (w[0] * d[1] - w[1] * d[0]) / den, u = (w[0] * r[1] - w[1] * r[0]) / den; return t > 0 && t <= 1 && u >= 0 && u <= 1 ? u : null; };
function crossed(stage, id, key) {
  const sh = shotById[id], dur = Math.max(0.2, (sh.end ?? 0) - (sh.start ?? 0)), out = new Set();
  let S; try { S = E.mountShot({ ...sh, stage }, dur); } catch { return null; }
  const C = E.H2Stage.CLIMB; if (!C || !C.obstacles) return out;
  const obs = Object.values(C.obstacles(S)).filter((o) => !o.K.vert && o.kind !== "roof_edge"), plans = S._clPlans || [];
  if (!obs.length) return out;
  let q = null;
  for (let t = 0; t <= dur + 1e-6; t += 0.1) {
    try { E.render(S, t, (sh.start ?? 0) + t); } catch { return null; }
    const A = S.list.find((x) => x.key === key) || S.actors[key], c = A && A.cur;
    if (!c || c.hidden || A.ride || !Number.isFinite(c.x)) { q = null; continue; }
    const p = [c.x, c.y];
    if (q && !(typeof c.ground === "string" && c.ground.startsWith("ob:")) && !c.down && !c.haul) for (const ob of obs) {
      const u = segX(q, p, ob.line[0], ob.line[1]); if (u == null || (ob.gaps || []).some(([a, b]) => u >= a && u <= b)) continue;
      if (C.stands && !C.stands(ob, t)) continue;
      if (plans.some((P) => P.A === A && P.ob.name === ob.name && t >= P.tA - 0.25 && t <= P.t1 + 0.35)) continue;
      out.add(ob.name);
    }
    q = p;
  }
  return out;
}
// a figure put back in a shot never stands in front of / on top of the shot's own figures while the camera frames it (0.45 / 0.75 of the shot)
function keepGuard(s1, id, key, own) {
  const sh = shotById[id], dur = Math.max(0.2, (sh.end ?? 0) - (sh.start ?? 0));
  let S; try { S = E.mountShot({ ...sh, stage: s1.stage }, dur); } catch (e) { return `the shot does not mount (${e.message})`; }
  for (const f of [0.45, 0.75]) {
    const t = Math.min(dur - 0.05, Math.max(0.3, f * dur));
    try { E.render(S, t, (sh.start ?? 0) + t); } catch (e) { return `the shot does not draw (${e.message})`; }
    const K = S.actors[key], kb = K && K.F ? figureBox(K.F) : null; if (!kb || !K.cur || K.cur.hidden) continue;
    const r = camRect(S).r;
    for (const A of S.list) {
      if (A === K || (own && !own.has(A.key || A.who)) || !A.cur || A.cur.hidden || !Number.isFinite(A.cur.x)) continue;
      const b = A.F ? figureBox(A.F) : null; if (!b || b.x < r[0] || b.x > r[2]) continue;
      if (Math.abs(b.x - kb.x) < 0.45 * Math.max(b.h, kb.h) && Math.abs(b.y - kb.y) < 0.6 * Math.max(b.h, kb.h)) return `stands on ${A.key || A.who} at ${t.toFixed(1)} s`;
    }
  }
  return null;
}
function guard(c, s0, s1, key) {
  const plate = s1.stage && s1.stage.plate;
  if (c.spot && c.was && inWalk(plate, c.was) && !inWalk(plate, c.spot)) return "off the walk area";
  const A = crossed(s0.stage, c.id, key), B = crossed(s1.stage, c.id, key);
  if (!B) return "the edited shot does not draw";
  const nu = [...B].filter((n) => !A || !A.has(n));
  return nu.length ? `walks through ${nu.join(", ")}` : null;
}

// side gates on the edited shot (a start moved off a blow's spot misses: H2-E041 sh_s5_009 test; a re-aimed walk turns a figure round):
// reach-check (blows out of reach) and fight-read --check (OVERLAP / SKATE / FLIP / RUSH / SLOW / JITTER …) on the shot, laid over the parts
// as a fragment of its whole scene from the in-memory files; kept only when neither has a row the files before the edit did not have
const HERE = path.dirname(fileURLToPath(import.meta.url)), TMP = path.join(os.tmpdir(), `unjump_${process.pid}`);
fs.mkdirSync(TMP, { recursive: true });
function sceneFrag(F, id) {
  const sc = String((shotById[id] || {}).scene), by = new Map();
  for (const P of Object.values(F)) for (const s of P.shots || []) if (s && s.id && String((shotById[s.id] || {}).scene) === sc) by.set(s.id, s);
  return { shots: [...by.values()] };
}
let nTmp = 0;
function sideRows(F, id) {
  const fp = path.join(TMP, `f${nTmp++}.json`), jf = fp.replace(/\.json$/, ".fr.json");
  fs.writeFileSync(fp, JSON.stringify(sceneFrag(F, id)));
  const rc = spawnSync(process.execPath, [path.join(HERE, "reach-check.mjs"), dir, "--file", fp, "--shots", id], { encoding: "utf8", maxBuffer: 1 << 26 });
  const out = new Set(String(rc.stdout || "").split(/\r?\n/).filter((l) => /^\s+!\s/.test(l)).map((l) => "REACH|" + l.trim().replace(/\s+gap\s+[\d.]+ u.*$/, "").replace(/\s+/g, " ")));
  spawnSync(process.execPath, [path.join(HERE, "fight-read.mjs"), dir, "--check", "--with", fp, "--shots", id, "--report", "--json", jf], { encoding: "utf8", maxBuffer: 1 << 26 });
  try { for (const r of JSON.parse(fs.readFileSync(jf, "utf8"))) out.add(`${r.code}|${r.id}|${r.who}`); } catch { /* no json: fight-read found nothing to read */ }
  for (const f of [fp, jf]) fs.rmSync(f, { force: true });
  return out;
}
// fight-variety on the whole edited file (a target moved → the engine's `pose: "auto"` blow at it changes → REPEAT: H2-E041 sh_s2_076 test)
function varietyRows(doc) {
  const fp = path.join(TMP, `v${nTmp++}.json`);
  fs.writeFileSync(fp, JSON.stringify(doc));
  const r = spawnSync(process.execPath, [path.join(HERE, "fight-variety.mjs"), dir, "--file", fp], { encoding: "utf8", maxBuffer: 1 << 26 });
  fs.rmSync(fp, { force: true });
  return new Set(String(r.stdout || "").split(/\r?\n/).map((l) => /!\s+(REPEAT|TOP|RUN|FALLS)\s+([^:·]+?)\s*[:·]/.exec(l)).filter(Boolean).map((m) => `${m[1]}|${m[2]}|variety`));
}
function sideGates(Fold, Fnew, id, file) {
  const a = sideRows(Fold, id), b = sideRows(Fnew, id);
  if (/"(strike|combo|gunfire)"/.test(JSON.stringify(sceneFrag(Fnew, id)))) { for (const k of varietyRows(Fold[file])) a.add(k); for (const k of varietyRows(Fnew[file])) b.add(k); }
  const nu = [...b].filter((k) => !a.has(k));
  return nu.length ? `new ${nu.map((k) => k.split("|").slice(0, 3).join(" ")).join(", ")}` : null;
}

// ---------------------------------------------------------------- run
const t0 = Date.now();
const rep0 = await check(files, scope);
const rows = rep0.items.filter((it) => it.code === "JUMP" && (inScope(it.next) || inScope(it.prev))).sort((a, b) => a.at - b.at);
console.log(`unjump: ${rows.length} JUMP row(s) in ${target} · check ${((Date.now() - t0) / 1000).toFixed(0)} s`);
const fixedRows = [], hand = [];
let touched = new Set(), touched0 = null;
for (const row0 of rows) {
  const sig = `JUMP|${row0.prev}|${row0.next}`, ids = [row0.prev, row0.next];
  let cur = await check(files, ids), row = cur.items.find((it) => `${it.code}|${it.prev}|${it.next}` === sig);
  if (!row) { fixedRows.push({ ...row0, rule: "fixed by an earlier boundary" }); console.log(`  JUMP   ${row0.next.padEnd(14)} ${mmss(row0.at)} → gone after an earlier fix`); continue; }
  if (!row.jump) { hand.push({ ...row0, why: "no seam data (carry.mjs older than unjump)" }); continue; }
  // a row is written only when it is gone: the figure fixes of a row that stays a cut are rolled back (minimal edits)
  const files0 = files, rowLog = [];
  touched0 = new Set(touched);
  const why = [];
  // tries the candidates of one figure in order; the first that passes the guard and the scene check is kept
  const attempt = async (key, cands, label) => {
    if (why.length) { why.push(`${key}: ${label}, not tried (the row stays a cut anyway)`); return false; }
    const old = probs(cur), refused = [];
    for (const c of cands) {
      const F = { ...files, [c.file]: clone(files[c.file]) };
      const s0 = partShotOf(files, c.id).s, s = partShotOf({ [c.file]: F[c.file] }, c.id).s;
      let a = null;
      if (c.addActor) a = (s.stage.actors = [...(s.stage.actors || []), c.addActor]).at(-1);
      else if (c.applyShot) c.applyShot(s);
      else { a = actorOf(s, key); c.apply(a); }
      const bad = c.addActor ? keepGuard(s, c.id, key, c.own) : c.applyShot ? null : guard(c, s0, s, a.key || a.who);
      if (bad) { refused.push(`${c.rule}: ${bad}`); continue; }
      let now; try { now = await check(F, ids); } catch (e) { refused.push(`${c.rule}: check failed (${e.message})`); continue; }
      if (better(old, probs(now), sig, key)) {
        const side = sideGates(files, F, c.id, c.file);
        if (side) { refused.push(`${c.rule}: ${side}`); continue; }
        files = F; cur = now; touched.add(c.file);
        rowLog.push(`  JUMP   ${row.next.padEnd(14)} ${mmss(row.at)} ${String(key).padEnd(12)} ${label} → ${c.rule} (${c.id})`);
        return true;
      }
      refused.push(`${c.rule}: the seam stays or a new carry row`);
    }
    why.push(`${key}: ${refused.join("; ")}`);
    return false;
  };
  // "left out of this shot, but standing in its framing": the figure is put in the shot on purpose, where it stood, in the pose it had —
  // a living one turns its head to the nearest figure of the shot; never a live dead one standing idle (it needs a move: DEAD_IDLE) and
  // never in front of the shot's own figures (keepGuard)
  const own0 = new Set((((partShotOf(files, row.next) || {}).s || {}).stage?.actors || []).map((a) => a.key || a.who));
  for (const k of row.jump.intr) {
    const kp = (row.jump.keep || []).find((q) => q.key === k), psN = partShotOf(files, row.next);
    if (!kp) { why.push(`${k}: left out of ${row.next} but standing in its framing (no carried copy to put in)`); continue; }
    if (!editable(psN)) { why.push(`${k}: left out of ${row.next} (outside the target / a take follower)`); continue; }
    const down = (kp.do || []).some((q) => q && q.down);
    const zombie = /zombie/.test(String(kp.expr || "")) || /^(dead|zombie|z_)/.test(base(kp.who)) || !!kp.turned;
    if (zombie && !down) { why.push(`${k}: a live dead one left out of ${row.next} but standing in its framing — give it its move there`); continue; }
    if (psN.s.stage && psN.s.stage.framing === "close") { why.push(`${k}: left out of the close shot ${row.next} but standing in its framing — re-frame or put it in by hand`); continue; }
    if (/_c$/.test(k) || actorOf(psN.s, k)) { why.push(`${k}: its key is taken in ${row.next} by another figure`); continue; }
    const { _carry, _h, ...add } = kp;
    add.do = (add.do || []).map(({ _carry: _x, ...q }) => q);
    if (!down) {
      const others = (psN.s.stage.actors || []).filter((q) => Number.isFinite(q.x) && !q.hidden);
      const near = others.sort((p, q) => Math.abs(p.x - add.x) - Math.abs(q.x - add.x))[0];
      if (near && Math.abs(near.x - add.x) > 4) add.do.push({ t: 0.3, look: [Math.sign(near.x - add.x), 0] });
    }
    await attempt(k, [{ file: psN.f, id: row.next, rule: down ? "keep:body" : "keep", addActor: add, own: own0 }], "left out, in the framing");
  }
  const tasks = [...row.jump.moves.map((m) => ({ ...m, kind: "move" })), ...row.jump.late.map((m) => ({ ...m, kind: "late" }))];
  for (const m of tasks) {
    const T = m.kind === "late" ? m.planned : m.seam, d = Math.hypot(T[0] - m.prev[0], T[1] - m.prev[1]), h = Math.max(40, m.h || 100);
    if (m.ride) {
      // the same vehicle, the same seat on both sides: the vehicle's own start moves by the rider's drawn offset (a plain x / y + moves
      // object only — a path / legs vehicle or a seat change is a hand fix)
      if (Math.max(d, m.d || 0) > CAP * h) { why.push(`${m.key}: rides — ${Math.round(Math.max(d, m.d || 0))} px (> ${CAP} heights): a blocking change`); continue; }
      const pN = partShotOf(files, row.next), pP = partShotOf(files, row.prev);
      const aN = pN && actorOf(pN.s, m.key), aP = pP && actorOf(pP.s, m.key), rid = aN && (aN.ride || aN.rideOn);
      if (!aN || !aP || typeof rid !== "string" || (aP.ride || aP.rideOn) !== rid || (aN.seat || null) !== (aP.seat || null)) { why.push(`${m.key}: rides / sits in a vehicle — the seat or the vehicle changes across the cut`); continue; }
      const o = editable(pN) && (pN.s.stage.objects || []).find((q) => q && q.id === rid && Number.isFinite(q.x) && Number.isFinite(q.y) && !q.path && !q.legs);
      if (!o) { why.push(`${m.key}: rides ${rid} — ${editable(pN) ? "no plain x / y start on it to move" : "outside the target"}`); continue; }
      const dx = R0(m.prev[0] - m.seam[0]), dy = R0(m.prev[1] - m.seam[1]);
      await attempt(m.key, [{ file: pN.f, id: row.next, rule: `vehicle ${rid} start`, applyShot: (s) => { const q = s.stage.objects.find((x) => x && x.id === rid && !x.path && !x.legs); q.x += dx; q.y += dy; } }], `${Math.round(d)} px (rides ${rid})`);
      continue;
    }
    if (m.ground && m.ground[0] !== m.ground[1]) { why.push(`${m.key}: changes ground (${m.ground[0] || "floor"} → ${m.ground[1] || "floor"}) across the cut — do it inside one shot`); continue; }
    if (Math.max(d, m.d || 0) > CAP * h) { why.push(`${m.key}: ${Math.round(Math.max(d, m.d || 0))} px = ${(Math.max(d, m.d || 0) / h).toFixed(1)} heights (> ${CAP}): a blocking change`); continue; }
    const psN = partShotOf(files, row.next), psP = partShotOf(files, row.prev);
    const cands = [];
    if (m.kind === "move" && editable(psN) && actorOf(psN.s, m.key)) {
      const a0 = actorOf(psN.s, m.key);
      // the drawn offset (previous end − this shot's planned first frame) moved onto the written start: the same thing on the plain floor,
      // and right on a `ground` (deck / stair), where the written x / y is not the drawn spot
      const rw = m.raw || [a0.x, a0.y], was = [a0.x ?? rw[0], a0.y ?? rw[1]];
      const to = [was[0] + m.prev[0] - rw[0], was[1] + m.prev[1] - rw[1]];
      const flat = !(a0.ground || a0.offWalk || m.ground);
      if (Math.hypot(to[0] - was[0], to[1] - was[1]) > 4) cands.push({ file: psN.f, id: row.next, rule: "start", ...(flat ? { was, spot: to } : {}), apply: (a) => { a.x = R0(to[0]); a.y = R0(to[1]); } });
      if (m.ground && Math.abs(to[0] - was[0]) > 4) cands.push({ file: psN.f, id: row.next, rule: "start:x", apply: (a) => { a.x = R0(to[0]); } });
    }
    if (editable(psP) && actorOf(psP.s, m.key)) {
      const pd = Math.max(0.2, (shotById[row.prev].end ?? 0) - (shotById[row.prev].start ?? 0));
      const pa = actorOf(psP.s, m.key), flatP = !(pa.ground || pa.offWalk || m.ground);
      for (const e of endEdits(pa, m.prev, T, pd, h)) { if (!flatP) { delete e.was; delete e.spot; } cands.push({ file: psP.f, id: row.prev, ...e }); }
    }
    if (!cands.length) { why.push(`${m.key}: ${!editable(psN) && !editable(psP) ? "its shots are outside the target / a take follower" : m.kind === "late" ? `must act at ${m.t} s and the end of ${row.prev} is busy` : `pinned at the start of ${row.next} and the end of ${row.prev} is busy`}`); continue; }
    await attempt(m.key, cands, `${Math.round(d)} px${m.kind === "late" ? ` (acts at ${m.t} s)` : ""}`);
  }
  const still = cur.items.find((it) => `${it.code}|${it.prev}|${it.next}` === sig);
  if (!still) { fixedRows.push(row0); for (const l of rowLog) console.log(l); }
  else { files = files0; touched = touched0; hand.push({ ...row0, why: (why.join("; ") || "still a JUMP after the fixes") + (rowLog.length ? ` (${rowLog.length} figure fix(es) of this row rolled back: the row stays)` : "") }); }
}
// the final count: the target checked once more as a whole (a later fix can never re-open an earlier boundary unnoticed)
const repN = await check(files, scope);
const left = repN.items.filter((it) => it.code === "JUMP" && (inScope(it.next) || inScope(it.prev)));
for (const h of hand) console.log(`  HAND   ${h.next.padEnd(14)} ${mmss(h.at)} ${h.why}`);
for (const it of left) if (!hand.some((h) => h.next === it.next)) console.log(`  HAND   ${it.next.padEnd(14)} ${mmss(it.at)} re-opened: ${it.msg.slice(0, 120)}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify({ found: rows.length, fixed: rows.length - left.length, hand: hand.map(({ jump, ...o }) => o) }, null, 1));
if (write) for (const f of touched) {
  const fp = f === FKEY ? fabs : path.join(pdir, f), bak = path.join(path.dirname(fp), `_bak_unjump_${path.basename(fp)}`);
  if (!fs.existsSync(bak)) fs.copyFileSync(fp, bak);
  fs.writeFileSync(fp, compactJson(f === FKEY && Array.isArray(fragRaw) ? files[f].shots : files[f]) + "\n");
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log(write ? `unjump: ${touched.size} file(s) written (backups _bak_unjump_<file>) · ${((Date.now() - t0) / 1000).toFixed(0)} s` : `unjump: dry run (--write to apply) · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`unjump · ${target} · fixed ${rows.length - left.length} / found ${rows.length} (left: ${left.length})`);
