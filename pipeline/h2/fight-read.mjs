#!/usr/bin/env node
// H2 — fight READABILITY gate (owner 2026-11-23, H2-E018: "the fights look chaotic, the figures move erratically, not like a normal fight").
// Measures what the engine actually draws (30 fps, engine-node) in every shot with a fight (a blow, a round, a kill, the dead engaged):
//   FLIP    a figure turns round (facing ±1) more than once in 1.2 s — spinning on the spot (motion 44 removes the short-step cause)
//   SKATE   a figure glides more than 0.45 × its height in one move WITHOUT a walk / run cycle (blow step-ins, pushes, held-pose gos):
//           it slides across the floor in a fighting pose
//   RUSH    a living figure covers more than 3.2 × its height per second (faster than a sprint) — reads as a teleport
//   OVERLAP two living figures stand inside each other (feet < 0.12 × height apart, ≥ 0.35 s) when neither grips / carries / embraces
//           the other — a blow or a step through an ally
//   SLOW    a dead one in a fight runs slower than 1.8 x its height / s, or creeps (owner 2026-11-24, H2-E018 27:50)
//   JITTER  a living figure fidgets while it waits: short gos back and forth (3+ reversals in ≈ 3 s, no blow between) or a pose rocking
//           A-B-A-B (owner 2026-11-24, H2-E018 13:40) — write a `brace` (pipeline/h2/brace.mjs); unjig.mjs converts them
//   FIRE    a round (gunfire / shoot target) travels through a living ally's body on its way to the target
// Each line: code, shot, mm:ss, who, detail. Exit 1 when any is found (unless --report).
//   node pipeline/h2/fight-read.mjs <ep dir> [--check] [--part N] [--from s --to s] [--shots a,b] [--all] [--report] [--json out.json]
//        [--with h2/parts/_fight_F04.json]   (with --check: the fragment over the parts, only its shots reported)
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
import { jitterChains } from "./brace.mjs";
import { collapseTakes, takeIdAt } from "./takes.mjs";
import { withArg, fragmentIds } from "./part-overlay.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8"));
// --check: the part files' CURRENT stages over shots.json in memory + the carry pass (what h2-merge would make) — writes nothing,
// so several agents can check their parts at once. --with <fragment>: a fight / fix fragment (h2/parts/_fight_F04.json) laid on last,
// and only its shots are read (part-gates --file passes it; token pass 4)
const frag = withArg(dir, args);
// 2026-12-04: the Master Take compiler too (it skipped fuse-takes, so a take that h2-merge fuses was read as separate shots), and only the
// scenes of the part / fragment (pop-lib checkPlan scope: same result for those shots, ~60 s → a few s)
if (args.includes("--check")) {
  const { checkPlan } = await import("./pop-lib.mjs");
  const p0 = opt("part") ? +opt("part") : null;
  const B = await checkPlan(dir, { frag, ...(frag ? { scopeFrag: true } : p0 ? { scopeParts: [p0] } : {}) });
  plan.shots = B.shots;
}
const fragIds = fragmentIds(plan, frag);
const part = opt("part") && !fragIds ? +opt("part") : null, from = opt("from") != null ? +opt("from") : -1, to = opt("to") != null ? +opt("to") : 1e9;
const only = opt("shots") ? new Set(opt("shots").split(",")) : fragIds;
const E = loadEngine(dir);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const FIGHT = /^(strike|combo|shoot|gunfire|fend|pin|trip|takedown|clinch|slam|hit|down|kick|stab|shove|attack|bite|turn)$/;
// turn pass (motion 53, guide/turning.md): an actor that turns in the shot is a living fighter before its swap and one of the dead after it
const swap53 = (A) => (A && A._tn53 && !A._tn53.turned ? A._tn53.swap : null);
const isFight = (s) => (s.stage.actors || []).some((a) => (a.do || []).some((q) => Object.keys(q).some((k) => FIGHT.test(k)))) || (s.stage.objects || []).some((o) => o.type === "gunfire") || (s.stage.crowds || []).some((c) => c.kill || c.behavior === "swarm");
const living = (A) => A.spec && A.spec.kind !== "zombie" && A.spec.kind !== "animal" && !/zombie/.test(String(A.cur && A.cur.expr || ""));
const ROUND = /^(gunfire|shoot)$/;
const CYC = /walk|run|sprint|shamble|sneak|limp|trot|crawl|climb|lunge|stagger|swim|wade|jump/;
const out = [];
for (const s of collapseTakes(plan.shots)) {
  if (!s.stage || !s.stage.plate || (s.layout && s.layout !== "full")) continue;
  if (only && !only.has(s.id) && !(s.takeShots || []).some((x) => only.has(x.id))) continue; // a fused take: read when any of its shots is asked
  if (part && s.story_part !== part) continue;
  if (s.start < from || s.start > to) continue;
  if (!args.includes("--all") && !isFight(s)) continue;
  const d = Math.max(0.2, s.end - s.start);
  let S; try { S = E.mountShot(s, d); } catch (e) { out.push({ code: "ERROR", id: s.id, t: s.start, who: "", msg: String(e.message).slice(0, 100) }); continue; }
  const tr = {}; // key → [{t,x,y,h,face,dead,moving,cyc,grip}]
  const n = Math.ceil(d * 30);
  for (let f = 0; f <= n; f++) {
    const t = Math.min(d - 1 / 60, f / 30);
    try { E.render(S, t, s.start + t); } catch { break; }
    for (const A of S.list) {
      const c = A.cur; if (!c || c.hidden || !Number.isFinite(c.x) || A.ride || A.seat) continue;
      const k = A.key || A.who, h = 100 * (A.hsNow || c.sNow || 4) * ((A.spec && A.spec.height) || 1);
      const dead = !!(c.down || (A.do || []).some((q) => q.down && q.t <= t && !(A.do || []).some((r) => r.rise && r.t > q.t && r.t <= t)));
      (tr[k] ||= []).push({ t, x: c.x, y: c.y, h: Number.isFinite(h) && h > 20 ? h : 400, face: c.face, dead, cyc: !!(c.cyc || (A._mv && A._mv.gait)), pose: c.pose, A });
    }
  }
  // a fused take (2026-12-04, H2-E043 pass D): the row names the SHOT the moment falls in (takeIdAt), `t` stays video time — so a fixer
  // that writes into that shot maps it to the shot's own clock (t - its start); before, rows named the take's first shot with a take-clock
  // time (unread wrote a step at 28.15 s into the 3.45 s sh_s1_002_1)
  const add = (code, who, t, msg) => { const id = takeIdAt(s, t); if (!only || only.has(id) || !s.takeShots) { const m = s.takeShots && s.takeShots.length > 1 ? s.takeShots.find((x) => x.id === id) : null; out.push({ code, id, t: s.start + t, who, msg: m ? `${msg} [take clock; ${id} own clock ${(t - (m.off || 0)).toFixed(2)} s]` : msg }); } };
  for (const [k, L] of Object.entries(tr)) {
    if (L.length < 3) continue;
    const A = L[0].A;
    // FLIP: two facing changes within 1.2 s
    const flips = []; for (let i = 1; i < L.length; i++) if ((L[i].face === 1 || L[i].face === -1) && (L[i - 1].face === 1 || L[i - 1].face === -1) && L[i].face !== L[i - 1].face && !L[i].dead) flips.push(L[i].t);
    for (let i = 1; i < flips.length; i++) if (flips[i] - flips[i - 1] < 1.2) { add("FLIP", k, flips[i - 1], `turns round ${flips.length}× in the shot (${flips[i - 1].toFixed(2)} s and ${flips[i].toFixed(2)} s)`); break; }
    // JITTER (owner 2026-11-24, H2-E018 13:40): fidgeting while waiting for the dead — short gos back and forth or a pose rocking between
    // two values; a waiting figure holds a steady ready stance (step `brace`, pipeline/h2/brace.mjs; auto fix: unjig.mjs)
    const sw53 = swap53(A);
    if (sw53 != null || living(A)) for (const c of jitterChains(A, L[Math.floor(L.length / 2)].h)) if (sw53 == null || c.t0 < sw53) add("JITTER", k, c.t0, c.kind === "look" ? `head snaps left / right ${c.steps.length + 1}× in ${(c.t1 - c.t0).toFixed(1)} s — one look at what matters` : c.kind === "steps" ? c.inPlace ? `walks in place ${c.steps.length}× (gos to the spot it stands on) — hold still or step for real` : `steps back and forth ${c.steps.length}× in ${(c.t1 - c.t0).toFixed(1)} s with no blow between — hold a steady ready stance (brace)` : `rocks between two poses ${c.steps.length + 1}× in ${(c.t1 - c.t0).toFixed(1)} s — hold one pose (brace)`);
    // SLOW (owner 2026-11-24, H2-E018 27:50: "the zombies move far too slowly"): a dead one in a fight whose RUN / SPRINT / LUNGE `go`
    // covers less than 1.8 x its height per second (the legs pump, the body drifts: a slow-motion run), or that CREEPS (a shamble / walk
    // `go` of 0.8 s or more at under 0.3 x its height per second) — the dead charge at a run (CLAUDE.md "Fights are relentless")
    if ((sw53 != null || !living(A)) && A.spec && A.spec.kind !== "animal") {
      // speed in heights / s measured on the DRAWN frames (mapped to STAGE clock when a slowmo / speed-ramp warp is active)
      const TM0 = s.stage.time || (S.shot && S.shot.stage && S.shot.stage.time);
      const toSt = (u) => (TM0 && E.H2Stage.warp ? E.H2Stage.warp(TM0, u) : u);
      const dSt = toSt(d);
      const speed = (t0, t1) => { let sum = 0; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], ps = toSt(p.t), qs = toSt(q.t); if (qs <= t0 || ps >= t1 || p.dead || q.dead) continue; sum += Math.hypot(q.x - p.x, q.y - p.y) / ((p.h + q.h) / 2); } return sum / Math.max(0.05, t1 - t0); };
      let said = 0, px = Number.isFinite(A.x) ? A.x : null, py = Number.isFinite(A.y) ? A.y : null;
      for (const q of (A.do || []).slice().sort((x, y) => (x.t ?? 0) - (y.t ?? 0))) {
        const g = q.go; if (!g || !Array.isArray(g.to) || typeof q.t !== "number") continue;
        const fx = px ?? g.to[0], fy = py ?? g.to[1], dpx = Math.hypot(g.to[0] - fx, g.to[1] - fy); px = g.to[0]; py = g.to[1];
        const du = Math.max(0.05, g.dur || 0.6), gait = g.gait || "walk", t1 = Math.min(dSt, q.t + du); if (t1 - q.t < 0.3) continue;
        if (sw53 != null && q.t < sw53) continue; // still living: its own pace
        const v = speed(q.t, t1);
        if (said < 2 && /^(run|sprint|lunge|charge)/.test(gait) && v * (t1 - q.t) > 0.5 && v < 1.6) { add("SLOW", k, q.t, `${gait} at ${v.toFixed(1)} x its height / s over ${du.toFixed(2)} s — a dead one charges at ≥ 2 x: a shorter dur`); said++; }
        else if (said < 2 && /^(shamble|walk)/.test(gait) && du >= 0.8 && v < 0.25 && dpx > 2) { add("SLOW", k, q.t, `creeps (${v.toFixed(2)} x its height / s for ${du.toFixed(2)} s, ${gait}) — keep it coming: a lunge / a step in, or hold a pose`); said++; }
      }
    }
    // SKATE / RUSH: runs of movement
    let i0 = null;
    for (let i = 1; i <= L.length; i++) {
      const mv = i < L.length && Math.hypot(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y) > 0.004 * L[i].h && !L[i].dead && !L[i - 1].dead;
      if (mv && i0 == null) i0 = i - 1;
      if (!mv && i0 != null) {
        const a = L[i0], b = L[i - 1], dist = Math.hypot(b.x - a.x, b.y - a.y), dt = Math.max(1 / 30, b.t - a.t), h = (a.h + b.h) / 2;
        // a walk cycle drawn? the engine's moving state isn't exposed: a gait go active at the mid time = walking legs
        // the steps are written on the STAGE clock: a slow-motion shot maps shot time → stage time first
        const mid = (a.t + b.t) / 2, TM = s.stage.time || (S.shot && S.shot.stage && S.shot.stage.time), ms = TM && E.H2Stage.warp ? E.H2Stage.warp(TM, mid) : mid;
        const ds = TM && E.H2Stage.warp ? Math.max(1 / 30, E.H2Stage.warp(TM, b.t) - E.H2Stage.warp(TM, a.t)) : dt;
        const go = (A.do || []).find((q) => q.go && q.t <= ms + 1e-3 && q.t + (q.go.dur || 0.6) >= ms - 1e-3 && !q.go.pose);
        // moved by someone else (supported, carried, gripped, a pair carry) or sinking: not a slide of its own
        const near = (q) => typeof q.t === "number" && q.t <= ms + 0.05 && q.t >= a.t - 1.6;
        const passive = (A.do || []).some((q) => (q.sink || q.support || q.on || q.attach || q.grip || q.draped || q.lift) && typeof q.t === "number" && q.t <= ms + 0.05) || A.sink != null ||
          (A.do || []).some((q) => near(q) && (q.climb || q.emerge || q.vault || q.fall || q.tumble || q.fall_off || q.down || q.hit || q.slam || q.knocked || q.wall_out)) ||
          (S._clPlans || []).some((C) => C.A === A && ms >= C.tA - 0.15 && ms <= C.t1 + 0.8) ||
          // H2-E045 pass C: a `rise` (lying → sitting / standing) re-anchors the feet so the hip stays put — not a slide
          (A.do || []).some((q) => q.rise && typeof q.t === "number" && ms >= q.t - 0.05 && ms <= q.t + ((typeof q.rise === "object" && q.rise.dur) || 1.2) + 0.3) ||
          S.list.some((B) => B !== A && (B.do || []).some((q) => (q.support || q.lift || q.carry || q.grip || q.drag) && JSON.stringify(q).includes(`"${k}"`)));
        const legs = !!(go && CYC.test(go.go.gait || "walk")) || passive;
        if (!legs && dist > 0.45 * h) add("SKATE", k, a.t, `slides ${Math.round(dist)} px (${(dist / h).toFixed(2)} × its height) in ${dt.toFixed(2)} s without stepping (pose ${b.pose || "?"})`);
        if (!passive && living(A) && dist / Math.max(dt, ds) > 3.2 * h && dist > 0.8 * h) add("RUSH", k, a.t, `${Math.round(dist / Math.max(dt, ds))} px/s = ${(dist / Math.max(dt, ds) / h).toFixed(1)} × its height per second`);
        i0 = null;
      }
    }
  }
  // OVERLAP: living pairs standing inside each other
  const keys = Object.keys(tr).filter((k) => living(tr[k][0].A));
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const P = tr[keys[i]], Q = tr[keys[j]], A = P[0].A, B = Q[0].A;
    const close = (q) => (q.grip || q.lift || q.support || q.embrace || q.help_up || q.shoulder || q.tend || q.give || q.carry || q.on);
    if ((A.do || []).some((q) => close(q) && JSON.stringify(q).includes(`"${keys[j]}"`)) || (B.do || []).some((q) => close(q) && JSON.stringify(q).includes(`"${keys[i]}"`))) continue;
    let run = 0, t0 = null;
    for (const p of P) {
      const q = Q.find((r) => Math.abs(r.t - p.t) < 1e-3); if (!q || p.dead || q.dead) { run = 0; continue; }
      const h = Math.min(p.h, q.h), inside = Math.abs(p.x - q.x) < 0.12 * h && Math.abs(p.y - q.y) < 0.08 * h;
      if (inside) { if (!run) t0 = p.t; run += 1 / 30; if (run >= 0.35) { add("OVERLAP", `${keys[i]}+${keys[j]}`, t0, `stand inside each other for ≥ 0.35 s (feet ${Math.round(Math.abs(p.x - q.x))} px apart)`); break; } } else run = 0;
    }
  }
  // FIRE: a round's line from the shooter to its target crosses a living ally's body
  for (const A of S.list) for (const q of A.do || []) {
    const kk = Object.keys(q).find((k) => ROUND.test(k)); if (!kk || typeof q.t !== "number") continue;
    const G = q[kk], tgts = [].concat(G && (G.target || G.targets) || []).filter((x) => typeof x === "string");
    const me = tr[A.key || A.who]; if (!me) continue;
    const at = me.reduce((b, r) => (Math.abs(r.t - q.t) < Math.abs(b.t - q.t) ? r : b), me[0]);
    for (const tg of tgts) {
      const T = tr[tg]; if (!T) continue; const b = T.reduce((x, r) => (Math.abs(r.t - q.t) < Math.abs(x.t - q.t) ? r : x), T[0]);
      const ax = at.x, ay = at.y - 0.62 * at.h, bx = b.x, by = b.y - 0.62 * b.h;
      for (const k of keys) {
        if (k === (A.key || A.who)) continue;
        const R = tr[k].reduce((x, r) => (Math.abs(r.t - q.t) < Math.abs(x.t - q.t) ? r : x), tr[k][0]); if (R.dead) continue;
        const u = ((R.x - ax) * (bx - ax) + (R.y - 0.6 * R.h - ay) * (by - ay)) / Math.max(1, (bx - ax) ** 2 + (by - ay) ** 2);
        if (u <= 0.05 || u >= 0.95) continue;
        const px = ax + u * (bx - ax), py = ay + u * (by - ay);
        if (Math.abs(px - R.x) < 0.14 * R.h && py > R.y - R.h * 0.95 && py < R.y - R.h * 0.1 && !(R.A.do || []).some((z) => z.duck || z.dodge || (z.pose && /duck|crouch|dive|prone/.test(z.pose) && Math.abs(z.t - q.t) < 0.5))) { add("FIRE", `${A.key || A.who}→${tg}`, q.t, `the round passes through ${k}`); break; }
      }
    }
  }
}
out.sort((a, b) => a.t - b.t);
const by = {}; for (const o of out) by[o.code] = (by[o.code] || 0) + 1;
for (const o of out) console.log(`${o.code.padEnd(7)} ${o.id.padEnd(14)} ${mmss(o.t)}  ${o.who.padEnd(14)} ${o.msg}`);
console.log(`fight-read: ${out.length ? Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ") : "clean"}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(out, null, 1));
process.exit(out.length && !args.includes("--report") ? 1 : 0);
