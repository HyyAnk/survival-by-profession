#!/usr/bin/env node
// H2 — UNPOP: nobody appears or vanishes inside the picture (owner 2026-12-01, after H2-E040: 483 POPIN + 65 VANISH, "sửa triệt để").
// Reads pop-check's rows on the CURRENT part files (pop-lib.mjs checkPlan: part stages → Master Take compiler → carry, in memory) and fixes
// the part files h2/parts/pNN.json (the reviewed sources), keeping every contact / strike time and the arrival spot. Each fix is tried on
// the mounted shot / take first and kept only when pop-check no longer flags that figure there (else the next rule, else the hand list).
//   POPIN of a `hidden` + `show` actor, in this order:
//     crowd   a crowd layer of its kind near the spot → `enter: { from: "crowd" }` (engine hand-off, 99zj_unpop.js); if no member is near at
//             the show, the hand-off is tried a little later (show + first go start later, same arrival)
//     door    a painted-open plate door (plates_meta doors[].painted "open") or an open door object → it starts in the doorway and comes out
//     cover   an opaque plate cut-out (fg) that hides the whole figure → it starts behind it and comes out
//     edge    else it starts just outside the camera's frame (nearest side, its ground line) and runs in — the dead at 2.4 heights / s (up to
//             3.2), the living walking 1.3 (up to 1.8, then a run) — reaching the old go target at the old time; `show` moves earlier, off frame
//   VANISH  body (a body down stays: the hide is dropped) · crowd (`exit: { into: "crowd" }`) · fade (a body in water: a 0.4 s fade) ·
//           out (it walks / runs on out of frame, into a doorway or behind a cut-out, then hides there; past the shot's end it just goes on)
//   Draw check (2026-12-03): a candidate that clears pop-check is kept only when the figure is not hidden at a contact it was visible
//   for in the plan (a blow / round it takes — gunfire and strikes included — or throws) and every frame (30 fps) from the first edited
//   moment to the shot's end draws without an engine error; refused candidates are named on the HAND line.
//   Anything no rule fixes (an actor continuing from an earlier shot of a fused take, a show with no room before the arrival …) is LISTED.
//   node pipeline/h2/unpop.mjs <ep dir> [--parts 1,6] [--write] [--json out.json] [--only <shot id>,…]
//   (no --write = the list only; backups h2/parts/_bak_unpop_pNN.json) — then: node pipeline/h2/pop-check.mjs <ep dir> --check [--part N]
//   --part N = --parts N · --file h2/parts/<f>.json: a fragment or any part-format file laid over the parts last (pop-check --with), only
//   its shots fixed, only that file written (backup _bak_unpop_<file> beside it)
import fs from "node:fs";
import path from "node:path";
import { loadEngine, camRect } from "./engine-node.mjs";
import { collapseTakes } from "./takes.mjs";
import { popScan, checkPlan, openAt } from "./pop-lib.mjs";
import { fragmentIds } from "./part-overlay.mjs";
import { compactJson } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--") && !/\.json$/.test(a) && !/^[\d,]+$/.test(a)) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const FILE = opt("file"), fabs = FILE && (path.isAbsolute(FILE) ? FILE : path.join(dir, FILE)), FKEY = FILE && `~with:${FILE}`;
const write = args.includes("--write"), only = FILE ? null : (opt("parts") || opt("part")) ? (opt("parts") || opt("part")).split(",").map(Number) : null;
const onlyIds = opt("only") ? new Set(opt("only").split(",")) : null;
const r3 = (v) => Math.round(v * 1000) / 1000, r2 = (v) => Math.round(v * 100) / 100, R0 = Math.round;
const clone = (v) => JSON.parse(JSON.stringify(v));
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

const pdir = path.join(dir, "h2", "parts");
const files = {};
for (const f of fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f))) files[f] = JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8"));
const fragRaw = FILE ? JSON.parse(fs.readFileSync(fabs, "utf8")) : null;
if (FILE) files[FKEY] = Array.isArray(fragRaw) ? { shots: fragRaw } : fragRaw; // laid on last: its shots win (as join-parts splices it)
const partShot = {}; // id → { f, s } (a hand-authored take's followers point at the master shot)
for (const [f, P] of Object.entries(files)) for (const s of P.shots || []) {
  partShot[s.id] = { f, s };
  if (Array.isArray(s.take) && s.stage) for (const id of s.take) if (id !== s.id) partShot[id] = { f, s, follower: true };
}
// --file: the story part(s) of its shots (the take fuser runs on those, as pop-check --part N --with)
const fragParts = FILE ? (() => { const ids = new Set((files[FKEY].shots || []).map((s) => s && s.id)); const pl = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")); return [...new Set(pl.shots.filter((t) => ids.has(t.id) && t.story_part != null).map((t) => t.story_part))]; })() : null;
const plan = await checkPlan(dir, { partFiles: files, ...(only ? { parts: only } : fragParts && fragParts.length ? { parts: fragParts } : {}) });
const E = loadEngine(dir), H2S = E.H2Stage, META = E.plates || {};
const collapsed = collapseTakes(plan.shots), byMaster = Object.fromEntries(collapsed.map((s) => [s.id, s]));
const fragIds = FILE ? fragmentIds(plan, { file: FILE, doc: files[FKEY] }) : null;
const sel = new Set(collapsed.filter((s) => (!only || only.includes(s.story_part)) && (!onlyIds || onlyIds.has(s.id) || (s.takeShots || []).some((x) => onlyIds.has(x.id))) && (!fragIds || fragIds.has(s.id) || (s.takeShots || []).some((x) => fragIds.has(x.id)))).map((s) => s.id));
const t0 = Date.now();
const { rows } = popScan(E, collapsed, { collapsed: true, only: sel });
console.log(`unpop: ${rows.length} row(s) (POPIN ${rows.filter((r) => r.code === "POPIN").length} · VANISH ${rows.filter((r) => r.code === "VANISH").length}) in ${sel.size} shot(s) · scan ${((Date.now() - t0) / 1000).toFixed(0)} s`);

const WATER = /^(splash|sink_bubbles|floodwater|water|wade|tide_flow|current|dead_sea|drain_tunnel|tidal_gate)$/;
const keyOf = (a) => a.key || String(a.who || "").split("@")[0];
const stepAt = (a, t, k, off = 0) => (a.do || []).findIndex((q) => typeof q.t === "number" && Math.abs(q.t + off - t) < 0.006 && q[k] !== undefined && q[k] !== false);
// apply one edit (times on the COLLAPSED clock) to an actor whose own clock is `off` earlier
const PLAN0 = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")), durOfShot = (id) => { const t = PLAN0.shots.find((x) => x.id === id); return t ? (t.end ?? 0) - (t.start ?? 0) : 0; };
function applyEdit(a, ed, off) {
  a.do = (a.do || []).map((q) => ({ ...q }));
  for (const r of ed.remove || []) {
    const i = stepAt(a, r.t, r.k, off); if (i < 0) continue;
    const q = a.do[i]; delete q[r.k];
    if (r.k === "go" || Object.keys(q).filter((k) => k !== "t").length === 0) a.do.splice(i, 1);
  }
  for (const s of ed.add || []) a.do.push({ ...clone(s), t: r3(s.t - off) });
  if (ed.xy) {
    const pre = a.do.some((q) => q.go && typeof q.t === "number" && q.t + off < ed.xyBefore - 0.03);
    if (!pre) { a.x = R0(ed.xy[0]); a.y = R0(ed.xy[1]); } else a.do.push({ t: r3(ed.xyBefore - 0.03 - off), go: { to: [R0(ed.xy[0]), R0(ed.xy[1])], dur: 0.01 } });
  }
  if (ed.set) for (const [k, v] of Object.entries(ed.set)) { if (v === undefined) delete a[k]; else a[k] = clone(v); }
  a.do.sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
}
// the part file's own copy of the row's actor + its clock offset (collapsed time = part time + off)
function resolve(row, cs) {
  const ps = partShot[row.id]; if (!ps) return null;
  const pa = ((ps.s.stage || {}).actors || []).find((a) => keyOf(a) === row.who); if (!pa) return null;
  const ca = (cs.stage.actors || []).find((a) => keyOf(a) === row.who); if (!ca) return null;
  const handTake = Array.isArray(ps.s.take);
  const off = handTake ? 0 : r3(row.takeT - row.lt);
  // a fused take's actor continuing from an earlier shot: its start is not this copy's — the hand fix (the brief's "previous shot" case)
  if (!handTake && off > 0 && (ca.x !== pa.x || ca.y !== pa.y)) return { pa, ca, off, ps, cont: true };
  return { pa, ca, off, ps };
}
// one mount of the shot as planned serves every row of it (camera, scale, state); a figure already edited here gets a fresh one
const BASE = new Map();
function baseMount(cs, st, key) {
  const b = BASE.get(cs.id), edited = b && b.edited.has(key);
  if (b && !edited) return b.S;
  const { S } = mountOf(cs, clone(st));
  if (!b) BASE.set(cs.id, { S, edited: new Set() }); else if (edited) return S;
  return S;
}
function mountOf(cs, stage) { const s2 = { ...cs, stage }; return { s2, S: E.mountShot(s2, cs.end - cs.start) }; }
function stateAt(S, cs, key, t) { E.render(S, t, cs.start + t); const A = S.actors[key]; return { A, c: A && A.cur, r: camRect(S).r }; }
function rowsFor(cs, stage, key) { return popScan(E, [{ ...cs, stage }], { collapsed: true, keys: new Set([key]) }).rows; }
// the contacts (a blow / round it takes — the engine's compiled `hit` steps, gunfire and strikes included — or a strike it throws) the
// figure takes part in while it is still hidden: a fix that shows it AFTER a round already hit it is no fix (2026-12-03, H2-E037 F10:
// a crowd hand-off moved q1's show past the gunfire that kills it → a puff on a figure with no body → drawHit threw)
function hiddenContacts(S, cs, key) {
  const A = S.actors[key], out = new Set(); if (!A) return out;
  for (const q of A.do || []) {
    if (typeof q.t !== "number" || !(q.hit || q.strike)) continue;
    try { E.render(S, q.t + 0.01, cs.start + q.t + 0.01); } catch { out.add(`${q.hit ? "hit" : "strike"}@${r2(q.t)}`); continue; }
    if (!A.cur || A.cur.hidden) out.add(`${q.hit ? "hit" : "strike"}@${r2(q.t)}`);
  }
  return out;
}
// every frame (30 fps) of the trial from the first edited moment to the shot's end is drawn: a hand-off the engine cannot draw is refused
function drawCheck(cs, stage, key, ed, baseS) {
  const dur = cs.end - cs.start;
  const ts = [...(ed.add || []).map((s) => s.t), ...(ed.remove || []).map((s) => s.t), ...(ed.xyBefore != null ? [ed.xyBefore] : [])].filter((t) => typeof t === "number");
  const tA = Math.max(0, Math.min(dur, ...ts) - 0.2);
  let S; try { S = E.mountShot({ ...cs, stage }, dur); } catch (e) { return `mount failed: ${e.message}`; }
  const was = hiddenContacts(baseS, cs, key), now = [...hiddenContacts(S, cs, key)].filter((c) => !was.has(c));
  if (now.length) return `contact while hidden (${now.join(", ")})`;
  for (let i = Math.ceil(tA * 30); i / 30 <= dur + 1e-6; i++) {
    const t = i / 30;
    try { E.render(S, t, cs.start + t); } catch (e) { return `draw failed at ${t.toFixed(2)} s: ${e.message}`; }
  }
  return null;
}
function fhOf(A, c) { return 100 * (A.hsNow || c.sNow || 1) * ((A.spec && A.spec.height) || 1); }

// cover points behind opaque cut-outs (feet behind the occluder's z, the whole figure inside a polygon) near p
function coverPoints(plate, st, p, fh, A) {
  const pm = META[plate] || {}, off = new Set(st.fgOff || []), out = [];
  const fgs = ((pm.fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []).filter((f) => (f.alpha ?? 1) >= 0.85 && Array.isArray(f.poly) && f.poly.length >= 3);
  const inP = (x, y) => fgs.some((f) => inPoly(x, y, f.poly) && f.z > y);
  for (const f of fgs) {
    const xs = f.poly.map((q) => q[0]), ys = f.poly.map((q) => q[1]), stp = Math.max(12, 0.12 * fh);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += stp) for (let y = Math.min(...ys); y < Math.min(f.z - 2, Math.max(...ys)); y += stp) {
      const h = 100 * (A.s || H2S.scaleAt(plate, y, x, A.ground) * (A.scale || 1)) * ((A.spec && A.spec.height) || 1), w = 0.3 * h;
      if ([[x - w, y + 2], [x + w, y + 2], [x, y - 0.5 * h], [x - w, y - 1.08 * h], [x + w, y - 1.08 * h], [x, y - 1.12 * h]].every(([px, py]) => inP(px, py)))
        out.push({ xy: [x, y], d: Math.hypot(x - p[0], y - p[1]), why: `cover:${f.id || "fg"}` });
    }
  }
  return out.filter((q) => q.d < 5 * fh).sort((a, b) => a.d - b.d).slice(0, 3);
}
function inPoly(x, y, poly) { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) ins = !ins; } return ins; }
// doorways the figure can step out of / into at t: painted open (not held shut) or a door object open there
function doorPoints(plate, st, p, fh, t) {
  const pm = META[plate] || {}, out = [];
  const objs = (st.objects || []).filter((o) => typeof o.door === "string");
  for (const [dn, D] of Object.entries(pm.doors || {})) {
    const q = Array.isArray(D.quad) && D.quad.length >= 3 ? D.quad : null; if (!q) continue;
    const ob = objs.find((o) => o.door === dn), ov = ob ? openAt(ob.open, t) : null;
    if (!((D.painted === "open" && !(ob && ov != null && ov <= 0.08)) || (ob && ov != null && ov > 0.5))) continue;
    const xy = [q.reduce((a, b) => a + b[0], 0) / q.length, Math.max(...q.map((b) => b[1])) - 4];
    const d = Math.hypot(xy[0] - p[0], xy[1] - p[1]);
    if (d < 6 * fh) out.push({ xy, d, why: `door:${dn}` });
  }
  return out.sort((a, b) => a.d - b.d);
}

// ---------------------------------------------------------------- POPIN candidates
function popinEdits(row, cs, ctx) {
  const st = cs.stage, Ts = row.takeT, ca = ctx.ca, eds = [];
  const S = baseMount(cs, st, row.who);
  const z0 = stateAt(S, cs, row.who, Ts + 0.03); if (!z0.c) return eds;
  const A = z0.A, isZ = A.spec.kind === "zombie", fh = fhOf(A, z0.c);
  const steps = (ca.do || []).filter((q) => typeof q.t === "number").sort((a, b) => a.t - b.t);
  const g1 = steps.find((q) => q.go && Array.isArray(q.go.to) && q.t >= Ts - 0.01 && q.t <= Ts + 0.6 && typeof q.go.dur === "number");
  const P1 = g1 ? g1.go.to : [z0.c.x, z0.c.y], T1 = g1 ? g1.t + g1.go.dur : Ts;
  const showStep = steps.find((q) => q.show && Math.abs(q.t - Ts) < 0.006);
  const preT = Math.max(0, ...steps.filter((q) => q.t < Ts - 0.01 && (q.go || q.hide)).map((q) => q.t + (q.go ? q.go.dur || 0 : 0)));
  const minT = Math.max(ctx.off, preT) + 0.06;
  const rem = [...(showStep ? [{ t: Ts, k: "show" }] : []), ...(g1 ? [{ t: g1.t, k: "go" }] : [])];
  const sameKind = (st.crowd || []).some((C) => C.kind !== "animal" && (C.kind === "zombie") === isZ);
  // (a) crowd hand-off — at the show, then a little later (same arrival)
  if (sameKind) {
    eds.push({ rule: "crowd", set: { enter: { from: "crowd" } } });
    if (g1) for (const dT of [0.2, 0.4, 0.65, 0.9]) {
      const Tn = Ts + dT; if (T1 - Tn < 0.3) break;
      eds.push({ rule: `crowd+${dT}s`, remove: rem, add: [{ t: Tn, show: true }, { t: Tn + 0.01, go: { ...g1.go, dur: r2(T1 - Tn - 0.01) } }], set: { enter: { from: "crowd" } } });
    }
  }
  // (b) a doorway, (c) a cut-out, (d) the frame's edge — every start point tried at the gait's speeds
  // another move between the show and the arrival (a drop, a climb, a roll …) belongs to the entry: a run-in would fight it — hand fix
  const MOVE = /^(drop_down|drop_in|climb|cross|jump|vault|slide|roll|tumble|emerge|wall_out|fall|down|crawl|swim|board|alight|tow|haul|attach|grip|lift|set_down)$/;
  if (steps.some((q) => q !== g1 && q.t > Ts - 0.01 && q.t < T1 && Object.keys(q).some((k) => MOVE.test(k)))) return eds;
  const gaitRun = isZ || (g1 && /run|sprint/.test(g1.go.gait || ""));
  const speeds = gaitRun ? [[2.4, "run"], [2.8, "run"], [3.2, "run"]] : [[1.3, "walk"], [1.8, "walk"], [2.4, "run"], [3.2, "run"]];
  const zT = stateAt(S, cs, row.who, Math.max(minT, Math.min(T1, cs.end - cs.start - 0.05))); const rT = zT.r;
  const starts = [...doorPoints(st.plate, st, P1, fh, Ts), ...coverPoints(st.plate, st, P1, fh, A)];
  // the side it was planned to come from first (an entry from the other side turns the fighters round: fight-read FLIP), then the nearer
  const from = Math.sign(z0.c.x - P1[0]) || 0, side = (x) => (from && Math.sign(x - P1[0]) === from ? 0 : 1);
  const mg = 0.35 * fh + 24, sides = [[rT[0] - mg, P1[1], "edge:left"], [rT[2] + mg, P1[1], "edge:right"]].sort((a, b) => side(a[0]) - side(b[0]) || Math.abs(a[0] - P1[0]) - Math.abs(b[0] - P1[0]));
  for (const [x, y, why] of sides) starts.push({ xy: [x, y], d: Math.abs(x - P1[0]), why });
  // heights / s along the whole path: the figure's height where it is SMALLEST on the way (fight-read measures every step there)
  const hAt = (p) => 100 * (A.s || H2S.scaleAt(st.plate, p[1], p[0], A.ground) * (A.scale || 1)) * ((A.spec && A.spec.height) || 1);
  for (const q of starts) for (const [v, gait] of speeds) {
    const hq = Math.max(fh, hAt(q.xy), hAt(P1)) * 1.08, tau = Math.hypot(q.xy[0] - P1[0], q.xy[1] - P1[1]) / (v * hq), Tst = T1 - tau;
    if (Tst < minT) continue;
    if (!isZ && (v * hq) / Math.min(fh, hAt(q.xy), hAt(P1)) > 3.1) continue; // a living figure never faster than a sprint anywhere (RUSH)
    const go = { ...(g1 ? g1.go : {}), to: [R0(P1[0]), R0(P1[1])], dur: r2(Math.max(0.2, tau - 0.01)), gait };
    delete go.speed;
    eds.push({ rule: `${q.why} ${v}h/s`, remove: rem, add: [{ t: Tst, show: true }, { t: Tst + 0.01, go }], xy: q.xy, xyBefore: Tst });
    break; // the slowest speed that fits for this start point
  }
  return eds;
}
// ---------------------------------------------------------------- VANISH candidates
function vanishEdits(row, cs, ctx) {
  const st = cs.stage, Th = row.takeT, ca = ctx.ca, eds = [];
  const S = baseMount(cs, st, row.who);
  const z0 = stateAt(S, cs, row.who, Math.max(0, Th - 0.04)); if (!z0.c) return eds;
  const A = z0.A, c = z0.c, isZ = A.spec.kind === "zombie", fh = fhOf(A, c);
  const rem = [{ t: Th, k: "hide" }];
  // hidden for a while and shown again later in the shot (behind a door, into a vehicle …): a teleport the plan has to stage — hand fix
  if ((ca.do || []).some((q) => q.show && typeof q.t === "number" && q.t > Th + 0.05)) return eds;
  if (c.down) { eds.push({ rule: "body stays", remove: rem }); return eds; }
  if ((st.crowd || []).some((C) => C.kind !== "animal" && (C.kind === "zombie") === isZ)) eds.push({ rule: "crowd", set: { exit: { into: "crowd" } } });
  if ((st.objects || []).some((o) => WATER.test(o.type)) || (ca.do || []).some((q) => q.sink !== undefined)) eds.push({ rule: "fade", remove: rem, add: [{ t: Math.max(0.06, Th - 0.4), fade: { to: 0, dur: 0.4 } }, { t: Th, hide: true, fade: { to: 0, dur: 0.01 } }] });
  const steps = (ca.do || []).filter((q) => typeof q.t === "number" && q.go && Array.isArray(q.go.to)).sort((a, b) => a.t - b.t);
  const last = steps.filter((q) => q.t < Th).pop(), moving = last && Math.abs(last.t + (last.go.dur || 0) - Th) < 0.35;
  const v0 = moving ? Math.hypot(last.go.to[0] - (spot(ca, last.t)[0]), last.go.to[1] - spot(ca, last.t)[1]) / Math.max(0.1, last.go.dur || 1) / fh : 0;
  const gait = isZ ? "run" : moving && /run|sprint/.test(last.go.gait || "") ? "run" : "walk";
  const v = Math.max(v0, gait === "run" ? 2.4 : 1.3);
  const own = (cs.takeShots || []).find((x) => x.id === row.id), end = !Array.isArray(ctx.ps.s.take) && own && ctx.off > 0 ? own.end - cs.start : cs.end - cs.start;
  const r = z0.r, mg = 0.35 * fh + 24, p = [c.x, c.y];
  const outs = [];
  if (moving) { // straight on, out of the frame
    const d = [last.go.to[0] - spot(ca, last.t)[0], last.go.to[1] - spot(ca, last.t)[1]], L = Math.hypot(...d) || 1, u = [d[0] / L, d[1] / L];
    for (let k = 1; k <= 60; k++) { const q = [p[0] + u[0] * k * 0.25 * fh, p[1] + u[1] * k * 0.25 * fh]; if (q[0] < r[0] - mg || q[0] > r[2] + mg || q[1] > r[3] + 1.15 * fh) { outs.push({ xy: q, why: "out:on" }); break; } }
  }
  for (const q of doorPoints(st.plate, st, p, fh, Th)) outs.push(q);
  for (const q of coverPoints(st.plate, st, p, fh, A)) outs.push(q);
  for (const x of [r[0] - mg, r[2] + mg].sort((a, b) => Math.abs(a - p[0]) - Math.abs(b - p[0]))) outs.push({ xy: [x, p[1]], why: x < p[0] ? "out:left" : "out:right" });
  for (const q of outs) {
    const hq = Math.max(fh, 100 * (A.s || H2S.scaleAt(st.plate, q.xy[1], q.xy[0], A.ground) * (A.scale || 1)) * ((A.spec && A.spec.height) || 1)) * 1.08;
    const d = Math.hypot(q.xy[0] - p[0], q.xy[1] - p[1]), tau = Math.max(0.25, d / (v * hq));
    const go = { to: [R0(q.xy[0]), R0(q.xy[1])], dur: r2(tau), gait };
    if (Th + tau + 0.05 <= end) eds.push({ rule: `${q.why}`, remove: rem, add: [{ t: Th, go }, { t: Th + tau, hide: true }] });
    else if (/^out/.test(q.why)) eds.push({ rule: `${q.why} (past the end)`, remove: rem, add: [{ t: Th, go }] });
  }
  return eds;
}
function spot(a, t) { let x = a.x, y = a.y; for (const q of (a.do || []).filter((s) => s.go && Array.isArray(s.go.to) && typeof s.t === "number").sort((p, q) => p.t - q.t)) { if (q.t >= t) break; const u = Math.min(1, (t - q.t) / (q.go.dur || 1)); x += (q.go.to[0] - x) * u; y += (q.go.to[1] - y) * u; } return [x, y]; }

// ---------------------------------------------------------------- run
const byShot = new Map(); for (const r of rows) { if (!byShot.has(r.master)) byShot.set(r.master, []); byShot.get(r.master).push(r); }
const fixed = [], hand = [], touched = new Set();
let nShot = 0;
for (const [mid, list] of byShot) {
  const cs = byMaster[mid]; if (!cs) continue; nShot++;
  const work = clone(cs.stage); // accepted edits so far (collapsed clock)
  for (const row of list.sort((a, b) => a.t - b.t)) {
    const ctx = resolve(row, { ...cs, stage: work });
    if (!ctx) { hand.push({ ...row, why: "actor not found in the part file" }); continue; }
    if (ctx.cont) { hand.push({ ...row, why: "actor continues from an earlier shot of a fused take" }); continue; }
    if (FILE && ctx.ps.f !== FKEY) { hand.push({ ...row, why: `the actor's shot is in ${ctx.ps.f}, not in ${FILE}` }); continue; }
    const before = list.filter((r) => r.who === row.who).length - fixed.filter((f) => f.master === mid && f.who === row.who).length;
    let eds = [];
    try { eds = row.code === "POPIN" ? popinEdits(row, { ...cs, stage: work }, ctx) : vanishEdits(row, { ...cs, stage: work }, ctx); } catch (e) { hand.push({ ...row, why: `rule error: ${e.message}` }); continue; }
    let ok = null, baseS = null;
    const refused = [];
    for (const ed of eds) {
      // only the steps the part file really has are removed (a step the take compiler made stays on both sides)
      const ed2 = { ...ed, remove: (ed.remove || []).filter((r) => stepAt(ctx.pa, r.t, r.k, ctx.off) >= 0) };
      // H2-E043 pass D: in a fused take the edit is written into the row's own shot (its clock = take clock − off): never before 0 / past its end
      if (!Array.isArray(ctx.ps.s.take) && ctx.off > 0) { const dM = durOfShot(ctx.ps.s.id), ts = [...(ed2.add || []).map((q) => q.t), ...(ed2.xy && ed2.xyBefore != null ? [ed2.xyBefore - 0.03] : [])];
        if (dM > 0 && ts.some((t) => t - ctx.off < -0.01 || t - ctx.off > dM + 0.01)) { refused.push(`${ed2.rule}: outside the shot's own clock`); continue; } }
      const trial = clone(work), ta = trial.actors.find((a) => keyOf(a) === row.who);
      applyEdit(ta, ed2, 0);
      let after; try { after = rowsFor(cs, trial, row.who).length; } catch { continue; }
      if (after < before) {
        if (!baseS) try { baseS = mountOf(cs, clone(work)).S; } catch { baseS = { actors: {} }; }
        const bad = drawCheck(cs, trial, row.who, ed2, baseS);
        if (bad) { refused.push(`${ed2.rule}: ${bad}`); continue; }
        ok = ed2; Object.assign(work, trial); break;
      }
    }
    if (!ok) { hand.push({ ...row, why: (eds.length ? `${eds.length} rule(s) tried, none clears it` : "no rule applies (no time before the arrival / no exit)") + (refused.length ? ` — refused by the draw check: ${refused.join("; ")}` : "") }); continue; }
    const pa = ctx.pa;
    if (!pa.__orig) Object.defineProperty(pa, "__orig", { value: clone(pa), enumerable: false });
    applyEdit(pa, ok, ctx.off);
    touched.add(ctx.ps.f);
    fixed.push({ id: row.id, master: mid, who: row.who, code: row.code, t: row.t, rule: ok.rule });
    if (BASE.get(mid)) BASE.get(mid).edited.add(row.who);
    console.log(`  ${row.code.padEnd(6)} ${row.id.padEnd(14)} ${mmss(row.t)} ${String(row.who).padEnd(12)} → ${ok.rule}`);
  }
}
console.log(`unpop: ${fixed.length} fixed (${Object.entries(fixed.reduce((o, f) => { const k = f.rule.split(/[: +]/)[0]; o[k] = (o[k] || 0) + 1; return o; }, {})).map(([k, v]) => `${k} ${v}`).join(" · ")}) · ${hand.length} left for a hand fix · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
for (const h of hand) console.log(`  HAND   ${h.code.padEnd(6)} ${h.id.padEnd(14)} ${mmss(h.t)} ${String(h.who).padEnd(12)} ${h.why}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify({ fixed, hand: hand.map(({ xy, h, ...o }) => o) }, null, 1));
if (write) for (const f of touched) {
  const fp = f === FKEY ? fabs : path.join(pdir, f), bak = path.join(path.dirname(fp), `_bak_unpop_${path.basename(fp)}`);
  if (!fs.existsSync(bak)) fs.copyFileSync(fp, bak);
  fs.writeFileSync(fp, compactJson(f === FKEY && Array.isArray(fragRaw) ? files[f].shots : files[f]) + "\n");
}
console.log(write ? `unpop: ${touched.size} part file(s) written (backups h2/parts/_bak_unpop_pNN.json) → node pipeline/h2/pop-check.mjs <ep> --check, then h2-merge` : "unpop: dry run (--write to apply)");
console.log(`unpop · ${FILE || (only ? `part${only.length > 1 ? "s" : ""} ${only.join(",")}` : "all parts")} · fixed ${fixed.length} / found ${rows.length} (left: ${rows.length - fixed.length})`);
