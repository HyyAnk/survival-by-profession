#!/usr/bin/env node
// fight-tempo.mjs — owner 2026-11-06 (H2-E029): "fights feel hesitant: no stopping, no waiting — life-or-death fights are
// relentless and continuous". Measures dead time in every fight shot of an H2 episode:
//   - START: a fight shot whose hero does nothing for the first N s while a threat is on screen
//   - GAP:   the hero idle (no strike / move / shot / pose change) for > --gap s between actions while threats are on screen
//   - WAIT:  the hero holds a guard / aim pose (twin_guard, *_aim, ready) > 1 s before the blow lands (not inside a `brace`:
//            a steady ready stance while the dead charge, owner 2026-11-24 — pipeline/h2/brace.mjs)
//   - SITDUCK: hostile gunfire at the hero while the hero neither moves nor takes cover (stands and eats rounds); 2026-11-22: cower /
//     duck_slip / peek = cover; the living who fight him are threats; spraying, slams, motion-26 steps and his defends are action
//   - LATE:  threats close in on the hero during the shot but the hero only fights in the NEXT shot (owner: when the narration
//            brings the dead in, the hero is already fighting — the attack starts in that shot)
//   - STALL: the hero lands 3+ blows in a row on the same dead one without killing it (shoves / body blows that only push it
//            about — 2026-11-07, H2-E018 33:06: three shoves on one before the kill reads as hesitation; drive it back once, then kill)
//   - (gunfire `bursts` count as rounds at their times; a dead one is a threat only once on screen — `hidden`/`show`, wall_out /
//     emerge, entering from off the plate — 2026-11-16, H2-E036)
//   - H2-E038 A (flame weeder): a BURN strike (combat-tiers.mjs isBurnStrike) is a blow at its t and keeps the hero busy for its
//     burst; each target is finished when it CATCHES (the 1–3 s it burns on before it falls is no threat: no GAP / STALL / LATE);
//     a dead's own `burn` field ends it at `burn.at`, the hero's `flame_jet` bursts are action; a dead held in a `pole_hold`
//     loop is no live threat while held (until `until` / its kill); burns are never SLOWBLOW
//   - H2-SP01 pass C: a cleave's extra dead ones are finished at T + i × cleaveGap (no live threat after the stroke); an armed `drone`
//     firing at the hero (target / targets naming him) counts as hostile gunfire for SITDUCK
//   - H2-E018 v12 E6 (2026-11-22): a shot with `stage.slowmo` is judged on its STAGE clock (the clock the steps are written in): it
//     ends where that clock ends (slowmo.mjs stageEnd — the slow window's lag earlier than the shot), so the tail is not a GAP and
//     rounds written after it (never fired) are not counted; times inside a slow window are stage seconds (no idle from the slowing)
//   - SLOWBLOW: strike steps on the old cinematic weights (kill / heavy: 0.42 s held wind-up + 0.17 s hit-stop) — use tempo "fierce"
// Usage: node pipeline/h2/fight-tempo.mjs <ep dir> [--part N] [--gap 0.6] [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isBurnStrike, burnSchedule, burnBurst, burnTargets, actorBurn, jetBursts, m26Shot, archShot, tierOf, isGunTier } from "./combat-tiers.mjs";
import { braceSpans } from "./brace.mjs"; // owner 2026-11-24 (H2-E018 13:40): a steady ready stance while the dead come = not idle
import { stageEnd } from "./slowmo.mjs"; // H2-E018 v12 E6: a slow-motion shot is judged on its stage clock
import { expandTakes, collapseTakes } from "./takes.mjs";

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
if (!dir) { console.error("usage: fight-tempo.mjs <ep dir> [--part N] [--gap 0.6] [--json]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const jIdx = args.indexOf("--json");
const JSONFILE = jIdx >= 0 && args[jIdx + 1] && !args[jIdx + 1].startsWith("--") ? args[jIdx + 1] : null;
const JSONOUT = jIdx >= 0 && !JSONFILE;
const REPORT = args.includes("--report");
const GAP = +opt("--gap", 0.6), PART = opt("--part", null);

const rj = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const cast = rj(path.join(dir, "h2", "cast.json")).characters || {};
const shotsJ = fs.existsSync(path.join(dir, "shots.json")) ? rj(path.join(dir, "shots.json")) : { shots: [] };
const meta = new Map((shotsJ.shots || shotsJ).map((s) => [s.id, s]));
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

// W01 world variants (zlab_coat, zo_office_shirt …) are the dead too (fix 2026-11-09, H2-E032: Calder's fire at them read as SITDUCK)
const WVAR = (() => { try { return new Set(Object.entries(rj(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "channel", "h2", "worlds", "W01.json")).variants || {}).filter(([, v]) => (v && v.kind) !== "human").map(([k]) => k)); /* living variants (kind "human") are people */ } catch { return new Set(); } })();
const isZombie = (who) => { if (!who) return false; const id = who.split("@")[0]; const c = cast[id]; return (c && c.kind === "zombie") || WVAR.has(id) || /@dead|^W\d+|zombie|^dead/.test(who); };
const HERO = Object.entries(cast).find(([, c]) => c.role === "protagonist")?.[0] || "you";
// combat levels (motion 10, guide/fight-levels.md): a slower level leaves longer gaps between blows — the engine fills them (set-up
// blows, an ORDINARY fighter's back-off after each blow), so GAP allows more and STALL counts one more blow before the kill
const MOTION = rj(path.join(dir, "h2", "cast.json")).motion || 1, LV0 = cast[HERO] && cast[HERO].combat;
const LVGAP = { SPECIAL: 0, ELITE: 0, SKILLED: 0.2, ORDINARY: 0.6 }, LVSTALL = { SPECIAL: 3, ELITE: 3, SKILLED: 3, ORDINARY: 4 };
const heroLevel = (st, m) => { if (MOTION < 10) return null; const ov = (st.combat || {})[HERO]; let lv = ov ? (typeof ov === "string" ? ov : ov.level) : LV0 && (typeof LV0 === "string" ? LV0 : LV0.level);
  if (!ov && LV0 && LV0.arc) { const d = /DAY\s+(\d+)/i.exec((m && m.bar) || ""); if (d) for (const a of LV0.arc) if (a.day <= +d[1]) lv = a.level; }
  return LVGAP[lv] != null ? lv : null; };
const WAITPOSE = /guard|_aim|ready|brace|stance|bounce/;

const FILE = opt("--file", null); // a fragment (h2/parts/_refight_X.json): only its shots
const partFiles = FILE ? [FILE] : fs.readdirSync(path.join(dir, "h2", "parts")).filter((f) => /^p\d+\.json$/.test(f)).sort()
  .filter((f) => !PART || +f.slice(1, 3) === +PART).map((f) => path.join("h2", "parts", f));
const report = [];
const pct = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v);
// Rounds of a gunfire object (2026-11-16, H2-E036 F07): `shots` [t | { t }] + `bursts` [[t0, n, gap?]] expanded at the engine's
// gaps (stage.js shotTimes: rifle 0.11, hmg 0.085 …), sorted like the engine sorts them (`targets` index = this order)
const FIREGAP = { rifle: 0.11, silenced: 0.4, shotgun: 0.6, pistol: 0.25, hmg: 0.085, bolt: 1.6 };
const fireKindOf = (o, actors) => { if (o.kind) return o.kind; if (o.vehicle) return "hmg";
  const A = (actors || []).find((a) => (a.key || a.who) === o.actor), pr = A && (A.prop || (A.do || []).map((d) => d.prop).find((p) => p)), ty = (pr && (pr.type || pr)) || "";
  return /belt_mg|hmg|mg/.test(ty) ? "hmg" : /pistol|revolver/.test(ty) ? "pistol" : /shotgun/.test(ty) ? "shotgun" : /crossbow/.test(ty) ? "bolt" : "rifle"; };
const roundTimes = (o, dur, actors) => { const out = (o.shots || []).map((x) => pct(typeof x === "number" || typeof x === "string" ? x : x && x.t, dur));
  const g0 = FIREGAP[fireKindOf(o, actors)] ?? 0.11;
  for (const b of o.bursts || []) { if (!Array.isArray(b)) continue; const [t0, n, gap] = b; for (let i = 0; i < (n || 1); i++) out.push(pct(t0, dur) + i * (gap ?? g0)); }
  return out.filter((t) => Number.isFinite(t) && !(SLOWEND != null && t > SLOWEND + 0.05)).sort((a, b) => a - b); }; // E6: rounds after a slow shot's stage clock ends are never fired
let SLOWEND = null;
// When a dead one comes INTO the shot (2026-11-16, H2-E036 sh_s7_011: the dead behind a closed fire door, `hidden` until a `show`
// step): before that it is no threat on screen. Engine markers: `hidden` + `show` / `hide` / `fadeIn` / `fade` to 0 steps, a
// `wall_out` / `emerge` (no `below` cutaway) step = out of the wall / floor from its t, a start x off the 1920-px plate = enters
// when its `go` crosses the edge. Returns [[t0, t1]] windows in which it is on screen.
const visWindows = (z, dur) => { const W = []; let on = !z.hidden, from = 0;
  const steps = (z.do || []).map((d) => ({ ...d, t: pct(d.t, dur) })).filter((d) => Number.isFinite(d.t)).sort((a, b) => a.t - b.t);
  const em = steps.find((d) => d.wall_out || (d.emerge && !(typeof d.emerge === "object" && d.emerge.below != null)));
  if (em && on && em.t > 0) { on = false; steps.push({ t: em.t, show: true }); steps.sort((a, b) => a.t - b.t); }
  if (on && Number.isFinite(z.x) && (z.x < 0 || z.x > 1920)) { // off the plate: in when the walk crosses the edge
    on = false; let x = z.x, tIn = null;
    for (const d of steps) { if (!d.go || !Array.isArray(d.go.to)) continue; const x1 = d.go.to[0];
      if (x1 >= 0 && x1 <= 1920) { const edge = x < 0 ? 0 : 1920, f = (edge - x) / ((x1 - x) || 1); tIn = d.t + Math.max(0, Math.min(1, f)) * (d.go.dur || 0.5); break; }
      x = x1; }
    if (tIn != null) { steps.push({ t: tIn, show: true }); steps.sort((a, b) => a.t - b.t); } }
  for (const d of steps) {
    const fadeOut = d.fade !== undefined && (typeof d.fade === "number" || (d.fade && typeof d.fade === "object" && (d.fade.to ?? 0) < 0.05));
    if (on && (d.hide || fadeOut)) { W.push([from, d.hide ? d.t : d.t + (typeof d.fade === "number" ? d.fade : d.fade.dur ?? 0.5)]); on = false; }
    else if (!on && (d.show || d.fadeIn !== undefined)) { on = true; from = d.t; } }
  if (on) W.push([from, Infinity]);
  return W; };
const fightsIn = (s) => { const st = s && s.stage; if (!st || !st.actors || st.look === "recap") return false; /* H2-E033 R: recap shots are the previous episode, gated there */ const h = st.actors.find((a) => (a.who || "").split("@")[0] === HERO); if (!h) return false; const k = h.key || h.who; return (h.do || []).some((d) => d.strike || d.combo) || (st.objects || []).some((o) => (o.type === "gunfire" || o.type === "flame_jet") && o.actor === k); };
const metaObj = Object.fromEntries(meta);
// LATE: does a dead one close in on the hero (x hx)? Its walk (the `go` steps in order, from its start x) must end nearer him than it
// started (by > 20 px) and on the side it came from (or within 80 px of him) — a dead that walks PAST him (its path crosses his spot and
// goes on) or comes and goes away again is a passer-by, not engaging (E041 gate pass: parts 7–9 dead shambling past the group read LATE)
function closesIn(z, hx) {
  const gos = (z.do || []).filter((q) => q && q.go && Array.isArray(q.go.to)).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  if (!gos.length) return false;
  const x0 = z.x ?? gos[0].go.to[0], x1 = gos[gos.length - 1].go.to[0];
  if (!(Math.abs(x1 - hx) < Math.abs(x0 - hx) - 20)) return false;
  return !(Math.sign(x1 - hx) !== Math.sign(x0 - hx) && Math.abs(x1 - hx) > 80);
}
for (const f of partFiles) {
  const part = rj(path.isAbsolute(f) ? f : path.join(dir, f));
  const list = collapseTakes(expandTakes(part.shots || [], metaObj)).map((s) => archShot(m26Shot(s))); // motion 26 + Master Take collapse
  for (const [si, s] of list.entries()) {
    const st = s.stage; if (!st || !st.actors || st.look === "recap") continue;
    const m = meta.get(s.id) || {}, dur = stageEnd(st, s.dur || m.dur || 4), vt = m.start ?? m.t ?? null; // E6: stage clock (slowmo ends it early)
    SLOWEND = st.slowmo && !st.time ? dur : null;
    const actors = st.actors, objs = [...(st.objects || [])]; // a copy: pass C adds a drone's rounds as hostile gunfire
    const hero = actors.find((a) => (a.who || "").split("@")[0] === HERO); if (!hero) continue;
    const lvl = heroLevel(st, m), GAPL = GAP + (lvl ? LVGAP[lvl] : 0), STALLN = lvl ? LVSTALL[lvl] : 3;
    const hk = hero.key || hero.who;
    const threats = actors.filter((a) => isZombie(a.who) && !(a.do || []).some((d) => d.t <= 0.05 && d.down) && a.pose !== "lie_back" && !/^lie|dead_/.test(a.pose || "") && !((actorBurn(a, dur) || { at: 1 }).at <= 0.05)); // H2-E038 A: burning from the start = finished
    // 2026-11-22 (motion 34 / 35): the LIVING who fight the hero — a gunman firing at him, an opponent striking him — are threats too
    const hostileLiving = actors.filter((a) => a !== hero && !isZombie(a.who) && ((a.do || []).some((d) => d.strike && d.strike.target === hk) || objs.some((o) => o.type === "gunfire" && o.actor === (a.key || a.who) && (o.target === hk || (o.targets || []).includes(hk)))));
    threats.push(...hostileLiving);
    const heroStrikes = (hero.do || []).filter((d) => d.strike || d.combo || d.throw_over || d.haul || d.struggle || d.slam || d.fend || d.pin || d.trip || d.takedown || d.clinch); // throws / hauls / grapples are blows too (2026-11-09, H2-E032 s9_006); motion 26 steps, motion 35 slam (2026-11-22)
    const fireAtHero = objs.filter((o) => o.type === "gunfire" && o.actor !== hk && (o.target === hk || (o.hit === false && (o.target || o.targets))));
    const heroFire = objs.filter((o) => o.type === "gunfire" && o.actor === hk);
    const heroJets = objs.filter((o) => o.type === "flame_jet" && o.actor === hk); // H2-E038 A: the flame weeder written by hand
    const burnOf = (a, d) => !!d.strike && isBurnStrike(a, d.strike, pct(d.t, dur), dur);
    const heroBlowN = heroStrikes.reduce((n, d) => n + (burnOf(hero, d) ? Math.max(1, burnTargets(d.strike).length) : 1), 0);
    // hostile = fire that is not the hero's and not an ally's at the dead (2026-11-07: allies shooting zombies raised SITDUCK)
    const zKeys = new Set(actors.filter((a) => isZombie(a.who)).map((a) => a.key || a.who));
    // H2-SP01 pass C: an armed drone firing at the hero is hostile fire too (its rounds: `fire` windows at `rate` + `shots`)
    for (const o of objs) if (o.type === "drone" && (o.fire || o.shots)) { const tgs = [o.target, ...(o.targets || [])].filter((x) => x != null).map((x) => (typeof x === "string" ? x : x && x.actor));
      if (!tgs.includes(hk)) continue; const rate = o.rate ?? 7, sh = []; for (const w of Array.isArray(o.fire && o.fire[0]) ? o.fire : o.fire ? [o.fire] : []) for (let t = pct(w[0], dur); t < pct(w[1], dur) - 1e-6; t += 1 / rate) sh.push(+t.toFixed(3));
      for (const t of o.shots || []) sh.push(pct(t, dur)); if (sh.length) objs.push({ type: "gunfire", actor: o.id || "drone", target: hk, shots: sh, _drone: true }); }
    const hostileGuns = objs.filter((o) => { if (o.type !== "gunfire" || o.actor === hk) return false; const all = [o.target, ...(o.targets || [])].filter((x) => x != null), tg = all.filter((x) => typeof x === "string");
      // rounds at points: hostile only when one lands within ~150 px across of where the hero stands (above his feet) (else an ally firing into the fog / at off-screen dead)
      const pts = all.filter(Array.isArray); if (pts.length && !tg.length) return pts.some((p) => Math.abs(p[0] - (hero.x ?? -1e4)) < 150 && p[1] <= (hero.y ?? 1e4) + 10);
      return !(tg.length && tg.every((x) => zKeys.has(x))); });
    // LATE: the dead close in (a go toward the hero) in a shot where the hero does not fight, and the next shot is the fight
    // 2026-11-23 (H2-E018 v13): his extinguisher cloud (an `ext_blast` following him) is his first action, and so is getting a gun
    // into his hands (`draw` / `draw_pistol` / `sling_front` / `swap`, or a `prop` step that puts a gun in hand) under an ally's cover fire
    const heroBlasts = objs.filter((o) => o.type === "ext_blast" && [o.follow, o.actor, o.by].includes(hk));
    const allyCover = objs.some((o) => o.type === "gunfire" && o.actor !== hk && !hostileGuns.includes(o));
    const heroArms = allyCover && (hero.do || []).some((d) => d.draw || d.draw_pistol || d.sling_front || d.swap || (d.prop && isGunTier(tierOf(d.prop.type || d.prop))));
    if (!heroStrikes.length && !heroFire.length && !heroJets.length && !heroBlasts.length && !heroArms && threats.some((z) => closesIn(z, hero.x)) && fightsIn(list[si + 1]))
      report.push({ part: f, id: s.id, vt: m.start != null ? fmt(m.start) : "?", dur: +(+dur).toFixed(2), issues: [{ k: "LATE", t: 0, d: 0, msg: `the dead close in but the hero only fights in the next shot (${list[si + 1].id})` }] });
    const fight = heroStrikes.length || heroFire.length || heroJets.length || (threats.length && actors.some((a) => (a.do || []).some((d) => d.strike))) || hostileGuns.length;
    if (!fight) continue;
    // H2-E033 engine pass 2F: a threat is LIVE while it is up — not once it is killed (a kill strike / round / dead `down`), and not
    // while it SITS knocked down (strike `hit.getup`, a `down { alive }` until its `rise`, a sitting start pose until it moves). The
    // idle checks below count only the time some threat is live (before: a body sitting on the floor kept the GAP clock running)
    const killT = (z) => { const k = z.key || z.who; let T = Infinity;
      for (const a of actors) for (const d of a.do || []) { const t = pct(d.t, dur);
        if (d.strike && d.strike.target === k && d.strike.weight === "kill") T = Math.min(T, t);
        if (d.strike && Array.isArray(d.strike.cleave) && d.strike.cleave.includes(k)) T = Math.min(T, t + (d.strike.cleave.indexOf(k) + 1) * (d.strike.cleaveGap ?? 0.05)); // H2-SP01 pass C: cut by the cleave's one stroke
        if (burnOf(a, d)) for (const b of burnSchedule(d.strike, t)) if (b.key === k) T = Math.min(T, b.catch); // H2-E038 A: finished when it catches
        if (d.combo && d.combo.target === k && (d.combo.weight || "heavy") === "kill") T = Math.min(T, t + (d.combo.hits || []).slice(1).reduce((s, h) => s + ((h && h.gap) ?? d.combo.gap ?? 0.3), 0)); }
      for (const o of objs) { if (o.type !== "gunfire" || o.kill === false || o.hit === false) continue; const ts = roundTimes(o, dur, actors); let cur = o.target ?? null;
        ts.forEach((t, i) => { if (o.targets && o.targets[i] != null) cur = o.targets[i]; if (cur === k) T = Math.min(T, t); }); }
      for (const d of z.do || []) if (d.down && !(typeof d.down === "object" && d.down.alive)) T = Math.min(T, pct(d.t, dur));
      for (const a of actors) for (const d of a.do || []) { if (d.strike && d.strike.target === k && d.strike.ko) T = Math.min(T, pct(d.t, dur)); if (d.slam && d.slam.target === k) T = Math.min(T, pct(d.t, dur)); } // motion 35: knocked out / slammed
      for (const d of z.do || []) if (d.pose === "hands_up") T = Math.min(T, pct(d.t, dur)); // motion 34: surrendered
      for (const o of objs) if (o.type === "gunfire" && (o.wound || o.disarm) && (o.target === k || (o.targets || []).includes(k))) { const ts = roundTimes(o, dur, actors); if (ts.length) T = Math.min(T, ts[ts.length - 1]); } // wounded / disarmed: out
      { const b = actorBurn(z, dur); if (b) T = Math.min(T, b.at); }
      return T; };
    const sitsOf = (z) => { const k = z.key || z.who, out = [], riseAfter = (t) => { const r = (z.do || []).find((q) => q.rise && pct(q.t, dur) > t); return r ? pct(r.t, dur) : Infinity; };
      for (const a of actors) for (const d of a.do || []) if (d.strike && d.strike.target === k && d.strike.down !== false && d.strike.hit && d.strike.hit.getup != null) { const t = pct(d.t, dur); out.push([t + 0.05, t + 0.05 + 0.9 + d.strike.hit.getup]); }
      for (const d of z.do || []) { const t = pct(d.t, dur);
        if (d.down && typeof d.down === "object" && d.down.alive) out.push([t, riseAfter(t)]);
        if (d.hit && d.hit.getup != null && d.hit.down !== false) out.push([t + 0.05, t + 0.05 + 0.9 + d.hit.getup]); }
      for (const a of actors) for (const d of a.do || []) if (d.pole_hold && d.pole_hold.target === k) out.push([pct(d.t, dur), d.pole_hold.until != null ? pct(d.pole_hold.until, dur) : Infinity]); // H2-E038 A: held at pole length
      if (/sit/.test(typeof z.pose === "string" ? z.pose : "")) { const r = (z.do || []).find((q) => q.rise || q.go || (typeof q.pose === "string" && !/sit/.test(q.pose))); out.push([0, r ? pct(r.t, dur) : Infinity]); }
      return out; };
    const LIVE = threats.map((z) => ({ kt: killT(z), sits: sitsOf(z), vis: visWindows(z, dur) }));
    const liveAt = (t) => !LIVE.length || LIVE.some((L) => t < L.kt && L.vis.some(([a, b]) => t >= a && t < b) && !L.sits.some(([a, b]) => t >= a && t < b)); // no dead on screen (a door held against them): as before
    const liveRun = (t0, t1) => { let best = 0, run = 0; for (let t = t0; t < t1; t += 0.05) { if (liveAt(t)) { run += 0.05; best = Math.max(best, run); } else run = 0; } return Math.min(best, t1 - t0); }; // the longest stretch of [t0, t1] with a live threat
    // hero activity intervals
    const iv = [];
    for (const d of hero.do || []) {
      if (burnOf(hero, d)) { const T = pct(d.t, dur); iv.push([T - 0.3, T + burnBurst(d.strike) + 0.1]); } // H2-E038 A: planted, firing the burst
      else if (d.strike || d.combo) { const w = d.strike?.weight || "heavy"; iv.push([d.t - (w === "light" ? 0.3 : 0.55), d.t + 0.35]); }
      if (d.pole_hold) iv.push([d.t, d.t + 0.45]);
      if (d.go) iv.push([d.t, d.t + (d.go.dur || 0.5)]);
      if (d.pose && !WAITPOSE.test(d.pose)) iv.push([d.t, d.t + Math.max(0.25, d.blend || 0.2)]);
      if (d.cycle) iv.push([d.t, d.t + (d.dur || 0.6)]);
      if (d.struggle) iv.push([d.t, d.t + (d.struggle.dur || 0.5)]);
      if (d.jolt) iv.push([d.t, d.t + (d.jolt.dur || 0.2)]);
      if (d.brace !== undefined) for (const sp of braceSpans({ do: [d] }, dur)) iv.push(sp); // brace: ready, feet planted, breathing
      if (d.step || d.draw || d.pump || d.holster || d.sheathe || d.draw_knives || d.sheathe_knives || d.holster_pistol || d.draw_pistol || d.throw_over || d.drag) iv.push([d.t, d.t + 0.45]);
      if (d.prop !== undefined || d.prop2 !== undefined) iv.push([d.t, d.t + 0.25]);
      if (d.arm1 !== undefined) iv.push([d.t, d.t + 0.25]); // raising / tracking / lowering the gun arm
      if (d.pose && WAITPOSE.test(d.pose)) iv.push([d.t, d.t + Math.max(0.2, d.blend || 0.2)]); // getting into guard is a move; holding it is not
    }
    // riding a rope / a vehicle: the object moves him (counted as action while it lasts)
    for (const o of objs) if ((o.type === "rope_drop" && (hero.ride === o.id)) ) { const ys = o.y || []; if (ys.length) iv.push([ys[0][0], ys[ys.length - 1][0]]); for (const b of o.brake || []) iv.push([b, b + 0.7]); for (const w of o.swing || []) iv.push([w.at, w.at + (w.dur || 1.6)]); }
    { // saddle combat (motion 52, guide/saddle-combat.md): on a two-wheeler that moves the rider charges / passes / flees — action while it moves
      const vo = typeof hero.ride === "string" ? objs.find((o) => o.type === "vehicle" && o.id === hero.ride && /^(motorbike|police_bike|dirt_bike|cruiser|scooter|bicycle)$/.test(o.kind || "")) : null;
      if (vo && vo.path && Array.isArray(vo.path.points)) { const a = pct(vo.path.at ?? 0, dur); iv.push([a, a + (vo.path.dur ?? dur)]); }
      if (vo) for (const m of vo.moves || []) { const a = pct(m.at ?? 0, dur); iv.push([a, a + (m.dur || 2)]); }
      const hz = typeof hero.ride === "string" ? actors.find((a) => (a.key || String(a.who || "").split("@")[0]) === hero.ride && /^animal:/.test(a.who || "")) : null; // on horseback: while the horse moves
      if (hz) for (const d of hz.do || []) if (d.go) { const a = pct(d.t, dur); iv.push([a, a + (d.go.dur || 3)]); }
    }
    for (const o of heroFire) for (const t of roundTimes(o, dur, actors)) iv.push([t - 0.25, t + 0.3]);
    // 2026-11-22: spraying an extinguisher (ext_blast following him) is action; a slam, the motion-26 steps and the loadout steps too;
    // answering a blow (a strike AT him with `defend`) is his move
    for (const o of objs) if (o.type === "ext_blast" && o.follow === hk) for (const [a, b] of (o.spray || [[o.at ?? 0, (o.at ?? 0) + 1.2]])) iv.push([pct(a, dur), pct(b, dur)]);
    for (const d of hero.do || []) { const t = pct(d.t, dur);
      if (d.slam) iv.push([t - 0.5, t + 0.3]);
      if (d.fend || d.pin || d.trip || d.takedown || d.clinch) iv.push([t - 0.45, t + 0.45]);
      if (d.drop || d.stow || d.swap || d.pick_up || d.toss || d.sling_front || d.gun_hold || d.reload) iv.push([t, t + 0.45]); }
    for (const a of actors) if (a !== hero) for (const d of a.do || []) if (d.strike && d.strike.target === hk && d.strike.defend && d.strike.defend !== "hit") { const t = pct(d.t, dur); iv.push([t - 0.2, t + 0.35]); }
    for (const o of heroJets) for (const [a, b] of jetBursts(o, dur)) iv.push([a - 0.2, b + 0.1]);
    iv.sort((a, b) => a[0] - b[0]);
    const issues = [];
    const firstThreat = hostileGuns.length ? 0 : threats.length ? (() => { for (let t = 0; t < dur; t += 0.05) if (liveAt(t)) return +t.toFixed(2); return null; })() : null; // 2F: the first moment a threat is up
    // START
    const first = iv.length ? Math.max(0, iv[0][0]) : dur;
    if (firstThreat !== null && first - firstThreat > 0.5) issues.push({ k: "START", t: 0, d: +first.toFixed(2), msg: `hero idle for the first ${first.toFixed(2)} s` });
    // GAP
    let end = 0;
    for (const [a, b] of iv) { if (a - end > GAPL && end > 0 && liveRun(end, a) > GAPL) issues.push({ k: "GAP", t: +end.toFixed(2), d: +(a - end).toFixed(2), msg: `hero idle ${end.toFixed(2)}–${a.toFixed(2)} s` }); end = Math.max(end, b); }
    if ((heroStrikes.length || heroFire.length || heroJets.length) && dur - end > Math.max(1.0, GAPL * 2) && threats.length > heroBlowN && liveRun(end, dur) > Math.max(1.0, GAPL * 2))
      issues.push({ k: "GAP", t: +end.toFixed(2), d: +(dur - end).toFixed(2), msg: `hero idle from ${end.toFixed(2)} s to the cut (threats left)` });
    // WAIT: guard pose held before a blow
    let guardT = null;
    for (const d of hero.do || []) {
      if (d.pose && WAITPOSE.test(d.pose)) guardT = d.t;
      else if (d.strike || d.combo) { if (guardT !== null && d.t - guardT > 1.0 && !braceSpans(hero, dur).some(([a, b]) => a <= guardT + 0.3 && b >= d.t - 0.6)) issues.push({ k: "WAIT", t: guardT, d: +(d.t - guardT).toFixed(2), msg: `held ${d.pose || "guard"} ${(d.t - guardT).toFixed(2)} s before the blow at ${d.t}` }); guardT = null; }
      else if (d.pose || d.go) guardT = null;
    }
    // SITDUCK: hostile fire while the hero does not move
    for (const o of hostileGuns) for (const t of roundTimes(o, dur, actors)) {
      const moving = iv.some(([a, b]) => t >= a - 0.15 && t <= b + 0.15 && b - a > 0.3);
      // the pose he holds at t (the last pose step before it, else the start pose): low = in cover
      let held = hero.pose; for (const d of hero.do || []) { if (d.t > t) break; if (d.pose) held = d.pose; }
      const heldName = typeof held === "string" ? held : (held && (held.base || held.legs)) || "";
      const covered = /crouch|prone|cover|kneel|lie|cower|duck_slip|hands_over|peek/.test(heldName) || !!hero.ride; // + motion 34 reactions (2026-11-22)
      if (!moving && !covered) { issues.push({ k: "SITDUCK", t, d: 0, msg: `${o.actor} fires at ${t} s, the hero neither moves nor is in cover` }); break; }
    }
    // STALL: 3+ blows in a row on one dead one, none of them the kill
    { let run = 0, tg = null, t0 = 0;
      for (const d of heroStrikes.filter((x) => x.strike).sort((a, b) => a.t - b.t)) { const K = d.strike;
        if (burnOf(hero, d)) { run = 0; tg = null; continue; } // a burn finishes its targets
        if (K.target !== tg) { run = 0; tg = K.target; t0 = d.t; }
        if (!zKeys.has(K.target)) { run = 0; continue; } // 2026-11-22: blows at the living (motion 35) never STALL
        if (K.weight === "kill") { run = 0; tg = null; continue; }
        if (++run === STALLN) issues.push({ k: "STALL", t: t0, d: run, msg: `${STALLN}+ blows on ${tg} from ${t0} s without the kill (drive it back once, then kill)${lvl ? ` [${lvl}]` : ""}` }); } }
    // SLOWBLOW
    const slow = heroStrikes.filter((d) => d.strike && ["kill", "heavy", undefined].includes(d.strike.weight) && !d.strike.tempo && !burnOf(hero, d));
    if (slow.length) issues.push({ k: "SLOWBLOW", t: slow[0].t, d: slow.length, msg: `${slow.length} blow(s) on the slow cinematic weights (held wind-up + hit-stop)` });
    if (issues.length) report.push({ part: f, id: s.id, vt: vt != null ? fmt(vt) : "?", dur: +(+dur).toFixed(2), issues });
  }
}
if (JSONOUT) { console.log(JSON.stringify(report, null, 1)); process.exit(0); }
if (JSONFILE) fs.writeFileSync(path.resolve(JSONFILE), JSON.stringify(report, null, 1));
const count = {};
for (const r of report) for (const i of r.issues) count[i.k] = (count[i.k] || 0) + 1;
for (const r of report) console.log(`${r.id} · ${r.vt} · ${r.dur}s  ` + r.issues.filter((i) => i.k !== "SLOWBLOW").map((i) => `${i.k} ${i.msg}`).join(" | "));
console.log(`\n${report.length} fight shots with issues · ` + Object.entries(count).map(([k, v]) => `${k} ${v}`).join(" · "));
const realBad = report.some((r) => r.issues.some((i) => i.k !== "SLOWBLOW"));
process.exit(realBad && !REPORT ? 1 : 0);
