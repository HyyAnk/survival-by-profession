#!/usr/bin/env node
// threat-check.mjs — owner 2026-11-16 (H2-E035 13:59 / 16:30 / 18:23): "walking among the herd makes no sense; the dead are too
// slow and the scene stalls". Runs the engine (rig.js + stage.js) in node and measures, every 0.1 s of every stage shot, where
// the hero stands against every LIVE dead one on screen (actors and crowd members: upright, not killed, not hidden), in METRES
// (a figure = 1.75 m; depth from the figure's drawn height, focal ≈ 1700 px):
//   - NEAR:   a live dead one within --near m (5) of the hero for ≥ 0.5 s while the hero neither fights, nor flees (moving away
//             ≥ 1.5 m/s), nor is in cover (a plate cut-out over him), nor is the dead one behind a cut-out between them or
//             pressing on a door / glass (crowd behavior `bang`)
//   - HERD:   ≥ 5 live dead within --herd m (20) of the hero for ≥ 1 s while he is in the open and not fleeing — he strolls / stands
//             beside a herd that ignores him. A line about dead FAR away ("far below", "behind you", "across the river") = stage them
//             far (another plate, a tiny herd in the distance) or without the hero
//   - FROZEN: the dead close in (≥ 3 within 15 m getting nearer) and the hero does nothing (no go / pose / strike / grip step)
//             for > 1.2 s — he reacts at once: grabs the companion, backs off, runs, takes cover
//   - SLOW:   the clause says the dead move fast (pour / surge / charge / rush / stream / flood / swarm / stampede / race / burst /
//             pound / chase / lunge / run / sprint) but every dead one that moves does so at a slow gait (shamble / walk) — use gait run /
//             a `pour` and short `dur`
// A shot where being close is the point (rule "in the dark, stand still; let them pass", hiding in plain sight) sets
// `stage.nearOk: "<why>"` — NEAR / HERD / FROZEN are then skipped and the reason is listed. Fight shots (the hero strikes /
// fires / is struck / swarmed) skip NEAR / HERD / FROZEN: fight-tempo.mjs gates them. Not counted: a dead one behind a painted
// door (plates_meta doors, while it stays behind the door line), the hero up high (a ground named ladder / truss / roof / gallery …),
// the hero sneaking / crouched past dead who stand still or pass by (stealth: HERD skipped, NEAR only for dead closing on him),
// the hero hard at work (push / brace / carry / climb / run: HERD skipped), the dead on another level (another ground that is not
// a stair, or the same drawn size > 2.2 m up / down the screen: a cut-away's other floor).
// Stealth pass (2026-11-24, guide/stealth.md): in a shot with AWARE dead (a stealth step / `aware`) the engine simulates what they see and
// hear — the hero hidden / playing dead / sneaking / crouched still and NOT spotted counts as in cover (NEAR / HERD skipped), and
//   - OPEN: the hero in the open (standing / walking, no hiding place) within --near m of aware dead for ≥ 0.5 s without being spotted —
//           unseen only because they look away: sneak_to / creep, hide, or let them spot him.
// Usage: node pipeline/h2/threat-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--shots a,b] [--near 5] [--herd 20] [--debug]
// Exit 1 when any issue is found. Guide: pipeline/h2/guide/threat-staging.md.
import fs from "node:fs";
import path from "node:path";
import { readJson, parseArgs } from "../lib/common.mjs";
import { loadEngine, figureBox } from "./engine-node.mjs";
import { expandTakes, collapseTakes } from "./takes.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || "");
if (!args._[0]) { console.error("usage: threat-check.mjs <ep dir> [--part N | --file …] [--shots a,b] [--near 5] [--herd 20]"); process.exit(1); }
const NEAR = +(args.near ?? 5), HERDM = +(args.herd ?? 20), HERDN = 5, FOC = 1700, FIG = 1.75, DT = 0.1;
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots;
if (args.file || args.part) {
  const f = args.file ? path.resolve(dir, args.file) : path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`);
  shots = expandTakes(readJson(f).shots, byId).map((s) => ({ ...byId[s.id], ...s }));
} else shots = plan.shots;
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
shots = collapseTakes(shots).filter((s) => s.stage && s.stage.plate && s.stage.look !== "recap" && ((s.stage.actors || []).length || (s.stage.crowd || []).length));

const cast = readJson(path.join(dir, "h2", "cast.json")).characters || {};
const HERO = Object.entries(cast).find(([, c]) => c.role === "protagonist")?.[0] || "you";
const E = loadEngine(dir);
const WVAR = new Set(Object.entries((E.ctx.H2_DATA.world || {}).variants || {}).filter(([, v]) => (v && v.kind) !== "human").map(([k]) => k)); // living world variants (E039 `zbrl_*` inmates, kind "human") are people, not the dead
const isZombie = (who) => { if (!who) return false; const id = String(who).split("@")[0]; const c = cast[id]; return (c && c.kind === "zombie") || WVAR.has(id) || /@dead|^W\d+|zombie|^dead/.test(who); };
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const URGENT = /\b(pour|pours|poured|pouring|surge|surges|charge|charges|rush|rushes|stream|streams|flood|floods|swarm|swarms|stampede|race|races|burst|bursts|pound|pounds|chase|chases|lunge|lunges|run|runs|sprint|sprints|come at|pile)\b/i;

// metres: x across, z depth (from the figure's drawn height h px at its feet)
const toM = (b) => { const z = (FOC * FIG) / Math.max(1, b.h); return { x: ((b.x - 960) * z) / FOC, z }; };
const dist = (a, b) => { const A = toM(a), B = toM(b); return Math.hypot(A.x - B.x, A.z - B.z); };
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
const upright = (F) => !F.J || !F.J.head || F.J.head.c[1] < -55; // head well above the hips (not sitting / lying)
// a crowd's behaviour at t (its base, then each phase from its `at`)
const behaviorAt = (C, t) => { let b = C.behavior; for (const p of [...(C.phases || [])].sort((x, y) => (x.at || 0) - (y.at || 0))) if (t >= (p.at || 0)) b = p.behavior ?? b; return b; };
// the gaits the dead move with in a shot (crowd go / phases / enter, zombie actors' go steps); a `pour` / `charge` / `swarm` is fast
const FASTG = /run|sprint|lunge|charge|leap|dash/;
const deadGaits = (st, isZ) => { const g = [];
  for (const C of st.crowd || []) { if (C.kind !== "zombie") continue;
    for (const p of [C, ...(C.phases || [])]) { if (p.go && (p.behavior ?? C.behavior) !== "still") g.push(p.go.gait || "walk"); if (p.behavior === "enter" || p.behavior === "pour") g.push(p.gait || (p.behavior === "pour" ? "run" : "walk")); if (p.behavior === "swarm" || p.behavior === "charge") g.push("run"); } }
  for (const a of st.actors || []) if (isZ(a.who)) for (const d of a.do || []) { if (d.go) g.push(d.go.gait || "walk"); if (d.lunge || d.charge) g.push("lunge"); }
  return g; };
const pct = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v);

let nIssues = 0;
const okList = [];
const jsonIssues = [];
for (const s of shots) {
  const st = s.stage, dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || s.dur || 4;
  const heroA = (st.actors || []).find((a) => String(a.who || "").split("@")[0] === HERO);
  if (!heroA) continue;
  const hk = heroA.key || String(heroA.who).split("@")[0];
  const clause = s.clause || s.narration || "";
  // fight shots: the fight gates own them
  // turn pass (motion 53, guide/turning.md): a living actor with a `turn` step / `turned` counts as one of the dead from its swap on (TURN53.isDead)
  const turnsZ = (a) => !isZombie(a.who) && (a.turned || (a.do || []).some((d) => d && d.turn));
  const actorsZ = (st.actors || []).filter((a) => isZombie(a.who) || turnsZ(a)).map((a) => a.key || String(a.who).split("@")[0]);
  const fight = (heroA.do || []).some((d) => d.strike || d.combo || d.throw_over || d.struggle || d.takedown || d.rope_throw) // + rope_throw (H2-E043 pass A)
    || (st.objects || []).some((o) => o.type === "gunfire" && (o.actor === hk || o.target === hk))
    || (st.actors || []).some((a) => (a.do || []).some((d) => (d.strike && d.strike.target === hk) || d.grab || d.bite))
    || (st.actors || []).some((a) => isZombie(a.who) && (a.do || []).some((d) => d.hit)) // a dead one is hit (a door slammed on it, a thrown thing)
    || (st.crowd || []).some((c) => c.behavior === "swarm" || (c.phases || []).some((p) => p.behavior === "swarm") || c.kill);
  // plate cut-outs (opaque = cover; any = a barrier between the dead and the hero)
  let pm = {}; try { pm = E.plates[st.plate] || {}; } catch {}
  const off = new Set(st.fgOff || []);
  const fgs = (pm.fg || []).filter((f) => !off.has(f.id)).concat(st.fg || []).filter((f) => Array.isArray(f.poly) && f.poly.length > 2);
  // painted doors of the plate (plates_meta doors: quad + z): a dead one behind a door line, inside its span, with the hero in
  // front of it, is held back by the door (a door the shot opens lets it through once it crosses the line)
  const doors = Object.values(pm.doors || {}).filter((d) => Array.isArray(d.quad) && d.z != null).map((d) => { const xs = d.quad.map((p) => p[0]); return { x0: Math.min(...xs) - 30, x1: Math.max(...xs) + 30, z: d.z }; });
  // the hero up a ladder / on a truss / roof / gallery: the dead on the floor can't reach him
  const HIGH = /ladder|truss|roof|gallery|catwalk|loft|balcony|crane|tree|top|upper|mezz|scaffold|deck_high|platform/i;
  // what the hero is doing at t: the go step running (its gait) and the pose he holds
  const heroDo = (heroA.do || []).map((d) => ({ ...d, t: pct(d.t, dur) })).filter((d) => Number.isFinite(d.t)).sort((a, b) => a.t - b.t);
  const modeAt = (t) => { let pose = heroA.pose, gait = null; for (const d of heroDo) { if (d.t > t) break; if (d.pose) pose = d.pose; if (d.go && t <= d.t + (d.go.dur || 0.5)) gait = d.go.gait || "walk"; }
    const pn = typeof pose === "string" ? pose : (pose && (pose.base || pose.legs)) || ""; return { pose: pn, gait }; };
  const STEALTH = /sneak|crawl|crouch|creep|tiptoe|low|prone|hide|kneel|^st_|tuck|duck|play_dead|closet/;
  // hard at work on something (a door, a rack, a load): busy surviving, not strolling — HERD does not count it
  const EXERT = /push|pull|brace|shove|carry|drag|haul|slam|hold|lift|bar_|heave|wedge|reach_up|climb|run|sprint/;
  const STAIRG = /stair|flight|landing|ramp|step|slope/;
  let S;
  try { S = E.mountShot({ id: s.id, stage: st }, dur); } catch (e) { console.log(`${s.id}: engine error ${e.message}`); continue; }
  // stealth pass (2026-11-24, guide/stealth.md): a shot with aware dead — the engine knows whether the hero is hidden / sneaking unseen
  const STL = E.H2Stage.STEALTH && E.H2Stage.STEALTH.on(S) && E.H2Stage.STEALTH.report(S) ? E.H2Stage.STEALTH : null;
  // hero action times (a step = doing something for its length)
  const act = [];
  for (const d of heroA.do || []) { const t = pct(d.t, dur); if (!Number.isFinite(t)) continue;
    if (d.go) act.push([t, t + (d.go.dur || 0.5)]);
    else if (d.pose || d.grip !== undefined || d.cycle || d.strike || d.combo || d.prop !== undefined || d.prop2 !== undefined || d.lookBack || d.jolt || d.step || d.drag || d.haul || d.rope_throw || d.arm0 !== undefined || d.arm1 !== undefined || d.hands) act.push([t, t + 0.6]); }
  if (heroA.cycle) act.push([0, dur]);
  const busy = (t) => act.some(([a, b]) => t >= a - 0.05 && t <= b + 0.05);
  const samples = [];
  let prevHero = null; const prevZ = new Map();
  for (let t = 0; t <= dur - 0.02; t += DT) {
    try { E.render(S, t, (s.start || 0) + t); } catch (e) { break; }
    const HA = S.actors[hk], hb = HA && figureBox(HA.F);
    if (!hb || !Number.isFinite(hb.h) || hb.h < 5) { samples.push(null); continue; }
    const hm = toM(hb);
    const hHead = HA.J && HA.J.head ? [hb.x + (HA.cur.face || 1) * HA.J.head.c[0] * hb.h / 100, hb.y + HA.J.head.c[1] * hb.h / 100] : [hb.x, hb.y - hb.h * 0.85];
    const hHip = [hb.x, hb.y - hb.h * 0.5];
    const cover = fgs.some((f) => (f.alpha ?? 1) >= 0.8 && f.z > hb.y && inPoly(hHead, f.poly) && inPoly(hHip, f.poly));
    const hGround = HA.cur && HA.cur.ground, high = !!(hGround && HIGH.test(hGround));
    const md = modeAt(t), stealth = STEALTH.test(md.pose) || STEALTH.test(md.gait || ""), exert = EXERT.test(md.pose) || /run|sprint|climb/.test(md.gait || "");
    const heroV = prevHero ? Math.hypot(hm.x - prevHero.x, hm.z - prevHero.z) / DT : 0;
    const dead = [];
    const take = (key, F, zl, gr) => {
      const b = figureBox(F); if (!b || b.h < 4 || b.x < -50 || b.x > 1970) return;
      if (F.g && F.g.attrs.opacity != null && +F.g.attrs.opacity < 0.3) return;
      if (!upright(F)) return;
      const behind = fgs.some((f) => f.z > b.y && f.z < hb.y + 1 && inPoly([b.x, b.y - b.h * 0.5], f.poly));
      if (behind) return;
      const bz = zl ?? b.y; // a figure layered by its own z (drawn behind a door it stands at)
      if (doors.some((d) => bz <= d.z + 4 && hb.y > d.z + 4 && b.x >= d.x0 && b.x <= d.x1)) return; // behind a painted door
      if (high && (gr ?? null) !== hGround) return; // the hero is up high, out of reach
      if (gr && gr !== hGround && !STAIRG.test(gr)) return; // on another level (below the river wall, a pit, a deck)
      // the same drawn size but feet far apart up / down the screen = another floor of a cut-away (stair well, truss over the hall)
      if (Math.abs(b.h - hb.h) / hb.h < 0.2 && Math.abs(b.y - hb.y) / hb.h * FIG > 2.2) return;
      const m = toM(b), p = prevZ.get(key); prevZ.set(key, m);
      // away: the hero's own step this sample takes him further from it (fleeing = moving away, whatever the dead do)
      const away = prevHero ? Math.hypot(hm.x - m.x, hm.z - m.z) - Math.hypot(prevHero.x - m.x, prevHero.z - m.z) : 0;
      dead.push({ key, d: dist(b, hb), v: p ? Math.hypot(m.x - p.x, m.z - p.z) / DT : 0, dd: p ? Math.hypot(hm.x - m.x, hm.z - m.z) - Math.hypot(hm.x - p.x, hm.z - p.z) : 0, away });
    };
    for (const k of actorsZ) { const A = S.actors[k]; if (A && A._tn53 && E.H2Stage.TURN53 && !E.H2Stage.TURN53.isDead(A, t)) continue; if (A && A.F) take("a:" + k, A.F, A.cur && A.cur.z != null ? A.cur.z : A.z, A.cur && A.cur.ground); }
    S.crowds.forEach((c, ci) => { if (c.C.kind !== "zombie" || behaviorAt(c.C, t) === "bang") return; c.m.forEach((m, mi) => take(`c${ci}:${mi}`, m.F, c.C.z, c.C.ground)); }); // bang = pressing on a door / glass: held back
    const sh = STL ? STL.heroAt(S, hk, t) : null;
    const st49 = !!(sh && !sh.spotted && sh.mode !== "open" && sh.mode !== "off"), open49 = !!(sh && !sh.spotted && sh.mode === "open");
    samples.push({ t, cover: cover || st49, heroV, hm, dead, stealth: stealth || st49, exert, open49, st49, sp49: !!(sh && sh.spotted) });
    prevHero = hm;
  }
  const issues = [];
  const okWhy = st.nearOk;
  if (!fight) {
    // NEAR
    let run = 0, worst = 99, t0 = null, open = false, sp = false;
    for (const q of samples) {
      const near = q && !q.cover && q.dead.filter((d) => d.d < NEAR && !(q.stealth && (d.v < 0.3 || d.dd >= -0.02)));
      const flee = q && q.heroV >= 0.8 && near && near.every((d) => d.away > 0);
      if (near && near.length && !flee) { if (!run) { t0 = q.t; open = false; sp = false; } run += DT; worst = Math.min(worst, ...near.map((d) => d.d)); open = open || q.open49; sp = sp || q.sp49; }
      else { if (run >= 0.5) break; run = 0; worst = 99; }
    }
    if (run >= 0.5 && open && !sp) issues.push({ k: "OPEN", msg: `in the open ${worst.toFixed(1)} m from AWARE dead for ${run.toFixed(1)} s from ${t0.toFixed(1)} s, unseen only by luck (they look away) — sneak_to / creep, hide, or let them spot him` });
    else if (run >= 0.5) issues.push({ k: "NEAR", msg: `a live dead one ${worst.toFixed(1)} m from the hero for ${run.toFixed(1)} s from ${t0.toFixed(1)} s — he neither fights, flees nor hides` });
    // HERD
    run = 0; let most = 0; t0 = null; let best = 0, bestT = 0, bestN = 0;
    for (const q of samples) {
      const n = q && !q.cover && !q.stealth && !q.exert && !(q.heroV >= 1.5 && q.dead.every((d) => d.away > 0 || d.d >= HERDM)) ? q.dead.filter((d) => d.d < HERDM).length : 0;
      if (n >= HERDN) { if (!run) t0 = q.t; run += DT; most = Math.max(most, n); if (run > best) { best = run; bestT = t0; bestN = most; } }
      else { run = 0; most = 0; }
    }
    if (best >= 1) issues.push({ k: "HERD", msg: `${bestN} live dead within ${HERDM} m of the hero for ${best.toFixed(1)} s from ${bestT.toFixed(1)} s — he is in the open, not fleeing` });
    // FROZEN
    let idle = 0, from = null, worstIdle = 0, worstFrom = 0;
    for (const q of samples) {
      const closing = q && q.dead.filter((d) => d.d < 15 && d.dd < -0.02).length >= 3;
      if (closing && !busy(q.t) && q.heroV < 0.4 && !q.st49 /* stealth: hidden and unseen = still on purpose */) { if (!idle) from = q.t; idle += DT; if (idle > worstIdle) { worstIdle = idle; worstFrom = from; } }
      else idle = 0;
    }
    if (worstIdle > 1.2) issues.push({ k: "FROZEN", msg: `the dead close in and the hero does nothing for ${worstIdle.toFixed(1)} s from ${worstFrom.toFixed(1)} s` });
  }
  // SLOW (always): an urgent line, and none of the dead moves at a fast gait
  // "run" / "race" / "rush" used as a NOUN ("on your last run", "the food run", "a rush of air") is no urgent verb (2026-11-22, E018 sh_s2_010)
  const clauseV = clause.replace(/\b(a|the|your|our|his|her|their|last|first|next|one|food|water|supply|bell|night|morning|dawn|that|this)\s+(runs?|race|rush|charge|stream|flood|burst)\b/gi, "$1 _");
  if (URGENT.test(clauseV) && /\b(dead|herd|horde|they|them|more|feet|zombies?|it|its|the rest|crowd)\b/i.test(clause)) { // the dead are the subject (not "the guests stampede")
    const g = deadGaits(st, isZombie);
    if (g.length && !g.some((x) => FASTG.test(x))) issues.push({ k: "SLOW", msg: `the line says "${(clause.match(URGENT) || [""])[0]}" but the dead only ${[...new Set(g)].join(" / ")} — gait run (or a fast pour / lunge), short dur` });
  }
  if (args.debug) { const near = samples.filter(Boolean).map((q) => q.dead.length ? Math.min(...q.dead.map((d) => d.d)) : 99); console.log(`  ${s.id} fight=${!!fight} min dist ${Math.min(...near, 99).toFixed(1)} m · dead max ${Math.max(0, ...samples.filter(Boolean).map((q) => q.dead.length))}`); }
  const real = okWhy ? issues.filter((i) => i.k === "SLOW") : issues;
  if (okWhy && issues.length !== real.length) okList.push(`${s.id} · ${fmt(s.start || 0)} nearOk: ${okWhy}`);
  if (real.length) {
    nIssues += real.length;
    for (const i of real) jsonIssues.push({ code: i.k, id: s.id, t: +(s.start || 0).toFixed(2), vt: fmt(s.start || 0), msg: i.msg });
    console.log(`${s.id} · ${fmt(s.start || 0)} · "${clause.slice(0, 70)}"\n  ` + real.map((i) => `${i.k} ${i.msg}`).join("\n  "));
  }
}
if (okList.length && args.verbose) console.log("\naccepted (nearOk):\n  " + okList.join("\n  "));
console.log(nIssues ? `\n${nIssues} threat-staging issue(s) in ${shots.length} shots` : `threat staging clean (${shots.length} shots)`);
if (typeof args.json === "string") fs.writeFileSync(path.resolve(args.json), JSON.stringify(jsonIssues, null, 1));
process.exit(nIssues && !args.report ? 1 : 0);
