#!/usr/bin/env node
// action-detail.mjs — owner 2026-11-19 (after H2-E038): "the mass-kill and fight scenes should be done in more detail, to be more
// exact. Right now they look quite sparse." A gate that MEASURES sparseness: it runs the engine (rig.js + stage.js, engine-node.mjs)
// every 0.1 s of every action shot and reads what is drawn — every actor and crowd member (feet, height, joints, upright / lying,
// opacity), the camera frame, the plate cut-outs, fog / smoke / dust in front of the figures, and the crowd kill events the engine
// schedules (C._kills), the stampede herd. Codes (guide/fights-combat.md "action-detail gate"):
//   IDLE       an upright figure that carries the action holds still (root, head, hip, hands, feet inside 2.5 % of its height)
//              > 0.8 s (an aim / guard pose 1.2 s) while a live dead one is on screen: the hero with a dead one ≤ 12 m, an ally
//              fighting hand to hand or with a dead one ≤ 3 m, a dead one killed in the shot or ≤ 3 m from a living one, a crowd
//              being killed / ≤ 6 m from the hero when ≥ 50 % of it stands still; its own blows / rounds break the run; bang / still /
//              lie / sit crowds and held poses (z_bang, reach_up, rest_*) are skipped
//   AFTER      after a mass kill (the shots after its last contact, and the next scene) the hero / allies frozen > 2 s
//   ARMED      (owner 2026-11-21: "armed supporting characters in a fight always join it, unless they flee") an ally (a human actor
//              other than the hero) who carries a weapon — in hand (any combat tier, an extinguisher, a club tool) or slung / on its
//              loadout — stays upright on screen ≥ 1.5 s while the dead are engaged in a fight shot, and lands no blow / round /
//              shove of its own in the shot, and does not flee (moves ≥ 2 m and ends ≥ 1.5 m farther from the nearest dead, or leaves
//              the frame). Fix: give it strikes / aimed gunfire / a shove, or run it away. An actor `nofight: "<reason>"` (wounded,
//              driving, carrying a child, reloading the whole shot …) is skipped — a real reason only
//   OFFSCREEN  < 60 % of the shot's kills read at the contact (it must read in ≥ 40 % of the 0.5 s from it): the victim off the
//              frame, behind an opaque cut-out, under 3 % of the frame height, under the herd, fogged (< 35 % shows), killed at the
//              cut, a trample kill with no animal on it. Across a cut: a dead actor up at the end of shot N lies dead at the start of
//              N+1 with no kill, or a shot opens on ≥ 6 more bodies than 1.5 × what the scene (and the one before) has shown —
//              and what this PLACE has shown before (E041 gate pass: bodies left on a plate — or its `base` plate in another light —
//              by an earlier scene, a mass kill, are no new off-screen kills when a later scene comes back there)
//   DENSITY    shot (≥ 3 blows / rounds / kills): beats (strike, combo hit, round, kill, dodge / roll, go under threat, grab / lunge)
//              smoothed over 0.5 s under the level's minimum (ELITE 1 / 0.6 s, SKILLED 1 / 0.8 s, ORDINARY 1 / 1.1 s) for > 1.5 s
//              while the dead are engaged (≤ 15 m of a living figure); scene: blows / rounds / kills per engaged second (≥ 10 s)
//              under 1 / (2.5 × that interval). STEALTH is exempt (sparse on purpose; E041 gate pass): a low run ≥ 40 % covered by
//              the stealth kit (stage.stealth / aware / noises / pov_mask, an actor / crowd `aware` = all of it; sneak_to / hide / peek /
//              play_dead … steps) or a living figure moving at gait sneak / creep / st_creep / st_lowrun (not crawl); the scene
//              rate leaves out shots that are ≥ 50 % stealth
//   SAMEDEATH  a scene (≥ 10 deaths) where > 40 % share one fall style, or one rest pose + one facing
//   GRID       ≥ 6 bodies at rest in a frame: ≥ 70 % head the same side AND nearest-neighbour CV < 0.3; ≥ 60 % of ≥ 12 bodies the
//              very same shape; a mass kill's ≥ 10 bodies of which < 15 % touch another at the same depth
//   HERO       a mass-kill scene (≥ 12 deaths) whose hero is in no contact shot or under 4 % of the frame height in all of them
//   PHASES     a mass-kill scene with < 2 contact shots, or no aftermath shot (bodies / the hero after the last contact)
//   FOG / DARK the main figures (hero + the shot's fighters / victims) show through fog / smoke / dust at < 40 % for ≥ 40 % of the
//              shot (≥ 1.2 s), from the drawn fog_bank layers and particles; DARK = a dark stage tint ≥ 0.6
// Selection: by default the ACTION shots (strikes, combos, gunfire, burns, crowd kills / swarms / sinks, actor down / kill / grab,
// mass-kill objects) and every shot of their scenes (+ the scene right after a mass kill); `--file` (a fight fragment
// h2/parts/_fight_*.json or a part) and `--shots` check every shot they name; `--all` every shot of the selection.
// Usage: node pipeline/h2/action-detail.mjs <ep dir> [--part N | --file <fragment or part json> | --shots a,b | --from id --to id]
//        [--all] [--verbose] [--json out.json]
// Exit 1 when any problem is found.
// H2-E018 v12 E6 (2026-11-22): a shot with `stage.slowmo` is sampled on its STAGE clock (every 0.1 stage s, rendered at the shot time the
// mounted clock reaches there — engine-node.mjs stageClock): steps, rounds and crowd kills are written on that clock, so a slowed crowd
// is no longer IDLE and nothing after the clock's end is expected; reported video times are mapped back to the shot clock.
import fs from "node:fs";
import path from "node:path";
import { readJson, parseArgs } from "../lib/common.mjs";
import { loadEngine, camRect, figureBox } from "./engine-node.mjs";
import { braceOn, BRACE_NEAR } from "./brace.mjs"; // owner 2026-11-24: a steady ready stance while the dead are still coming is not IDLE
import { isBurnStrike, burnSchedule, burnTargets, actorBurn, jetBursts, heldAt, tierOf, NOKILL, m26Shot } from "./combat-tiers.mjs";
import { expandTakes, collapseTakes } from "./takes.mjs";

const args = parseArgs();
if (!args._[0]) { console.error("usage: action-detail.mjs <ep dir> [--part N | --file <json> | --shots a,b | --from id --to id] [--all] [--verbose] [--json out.json]"); process.exit(1); }
const dir = path.resolve(args._[0]);
const VERB = !!args.verbose, DT = 0.1;
// thresholds (calibrated 2026-11-19 on H2-E038 P5 / P8 / F08 against H2-E036 / H2-E033 fights)
const TH = {
  stillR: 0.025, idle: 0.8, idleAfter: 2.0, idleAim: 1.2, idleMinH: 0.04, idleNear: 6, idleNearHero: 12, idleArm: 3, crowdStill: 0.5, // IDLE
  visMinH: 0.03, fogVis: 0.35, crowdVisShare: 0.6, // OFFSCREEN
  sigma: 0.5, lowRun: 1.5, sceneK: 2.5, sceneMinS: 10, // DENSITY
  sameShare: 0.4, sameMin: 10, // SAMEDEATH
  gridMin: 6, gridDom: 0.7, gridCV: 0.3, heapMin: 10, heapTouch: 0.15, gridSame: 0.6, gridSameN: 12, // GRID
  heroH: 0.04, // HERO
  fogMain: 0.4, fogShare: 0.4, fogMinS: 1.2, darkTint: 0.6, // FOG / DARK
  massShot: 6, // a shot drawing ≥ 6 crowd kills = a mass-kill shot
};
const INTERVAL = { SPECIAL: 0.6, ELITE: 0.6, SKILLED: 0.8, ORDINARY: 1.1 };

const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const order = Object.fromEntries(plan.shots.map((s, i) => [s.id, i]));
const scenesMeta = plan.scenes || {};
const castJ = readJson(path.join(dir, "h2", "cast.json"));
// E041 gate pass: a PLACE = a plate and its `base` chain (h2/plates.json: same camera, another light / state) — bodies left there carry
const platesJ = (() => { try { return readJson(path.join(dir, "h2", "plates.json")).plates || {}; } catch { return {}; } })();
const placeOf = (plate) => { let p = plate, n = 0; while (p && platesJ[p] && platesJ[p].base && n++ < 8) p = platesJ[p].base; return p || plate; };
const placeSeen = new Map(); // place → the most bodies a scene before has shown / killed there
const cast = castJ.characters || {};
const HERO = Object.entries(cast).find(([, c]) => c.role === "protagonist")?.[0] || "you";
const MOTION = castJ.motion || 1, LV0 = cast[HERO] && cast[HERO].combat;
const E = loadEngine(dir);
const WVAR = new Set(Object.entries((E.ctx.H2_DATA.world || {}).variants || {}).filter(([, v]) => (v && v.kind) !== "human").map(([k]) => k)); // living world variants (kind "human") are people
const isZombie = (who) => { if (!who) return false; const id = String(who).split("@")[0]; const c = cast[id]; return (c && c.kind === "zombie") || WVAR.has(id) || /@dead|^W\d+|zombie|^dead/.test(who); };
const isHero = (who) => String(who || "").split("@")[0] === HERO;
const fmt = (t) => (Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "?");
const pct = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v);
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const durOf = (s) => { const d = (s.end ?? 0) - (s.start ?? 0); return d > 0.3 ? d : s.dur || 4; };

// ---------------------------------------------------------------- selection
let base, explicit = false;
if (args.file || args.part) {
  const f = args.file ? path.resolve(dir, args.file) : path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`);
  base = expandTakes(readJson(f).shots || [], byId).map((s) => ({ ...(byId[s.id] || {}), ...s, stage: s.stage || (byId[s.id] || {}).stage }));
  explicit = !!args.file;
} else base = plan.shots.slice();
if (args.shots) { const w = new Set(String(args.shots).split(",")); base = base.filter((s) => w.has(s.id)); explicit = true; }
base = collapseTakes(base).map(m26Shot); // motion 26 + Master Take collapse
if (args.from || args.to) { const a = args.from ? order[args.from] ?? -1 : -1, b = args.to ? order[args.to] ?? 1e9 : 1e9; base = base.filter((s) => (order[s.id] ?? -1) >= a && (order[s.id] ?? 1e9) <= b); explicit = true; }
base = base.filter((s) => s.stage && s.stage.plate && s.stage.look !== "recap" && s.stage.look !== "memory");
base.sort((a, b) => (order[a.id] ?? 1e9) - (order[b.id] ?? 1e9));

const MASSOBJ = /^(stampede|grain_funnel|fuel_sheet|path_fire|he_burst|water_surge|roof_fold|coaster_train|crush|avalanche|collapse)$/;
const actionOf = (st) => {
  const A = st.actors || [], O = st.objects || [], C = st.crowd || [];
  const fightStep = (d) => d.strike || d.combo || d.throw_over || d.struggle || d.grab || d.bite || d.haul || d.pole_hold || d.hit || (d.down && !(typeof d.down === "object" && (d.down.alive || d.down.dur === 0)) && d.t > 0.05);
  const act = A.some((a) => (a.do || []).some(fightStep) || (a.burn && isZombie(a.who)))
    || O.some((o) => o.type === "gunfire" || o.type === "flame_jet" || (o.kill && o.kill !== false) || MASSOBJ.test(o.type) && (o.kill !== false))
    || C.some((c) => c.kill || c.crush || c.blast || c.rundown || c.plow_crush || c.pour_off || c.behavior === "swarm" || (c.phases || []).some((p) => p.behavior === "swarm"));
  // 2026-12-02: a crowd run down by a moving bigjet (`rundown`), V-plow (`plow_crush`) or bridge waterfall (`pour_off`) is a kill wave of its members
  const massN = C.reduce((n, c) => { const rd = c.rundown ? Math.round((c.n || 0) * (c.rundown.frac ?? 1)) : 0; const pc = c.plow_crush ? Math.round((c.n || 0) * (c.plow_crush.frac ?? 1)) : 0; const po = c.pour_off ? Math.round((c.n || 0) * (c.pour_off.frac ?? 1)) : 0; if (!c.kill) return n + rd + pc + po; const ws = [].concat(c.kill); return n + rd + pc + po + ws.reduce((m, W) => m + (W.n ?? Math.round((c.n || 0) * (W.frac ?? 1))), 0); }, 0);
  const mass = massN >= TH.massShot || O.some((o) => MASSOBJ.test(o.type) && o.type !== "he_burst");
  return { act: !!act, mass };
};
for (const s of base) { const a = actionOf(s.stage); s._act = a.act; s._massS = a.mass; }
const sceneOf = (s) => (s.scene != null ? String(s.scene) : "?");
const fightMarked = (s) => (s.tags || []).includes("FIGHT") || !!(scenesMeta[sceneOf(s)] && scenesMeta[sceneOf(s)].stage);
const actScenes = new Set(base.filter((s) => s._act || fightMarked(s)).map(sceneOf));
const massScenesS = new Set(base.filter((s) => s._massS).map(sceneOf));
const sceneList = [...new Set(base.map(sceneOf))];
const afterScene = new Set(); for (const sc of massScenesS) { const i = sceneList.indexOf(sc); if (i >= 0 && sceneList[i + 1]) afterScene.add(sceneList[i + 1]); }
const shots = explicit || args.all ? base : base.filter((s) => s._act || actScenes.has(sceneOf(s)) || afterScene.has(sceneOf(s)));

// ---------------------------------------------------------------- level of the hero (fight-tempo.mjs heroLevel)
const levelOf = (st, s) => { let lv = null; const ov = (st.combat || {})[HERO];
  if (ov) lv = typeof ov === "string" ? ov : ov.level; else if (LV0) { lv = typeof LV0 === "string" ? LV0 : LV0.level;
    if (LV0.arc) { const d = /DAY\s+(\d+)/i.exec(s.bar || ""); if (d) for (const a of LV0.arc) if (a.day <= +d[1]) lv = a.level; } }
  return INTERVAL[lv] ? lv : "SKILLED"; };

// ---------------------------------------------------------------- static beats + actor kills (the written plan)
const FIREGAP = { rifle: 0.11, silenced: 0.4, shotgun: 0.6, pistol: 0.25, hmg: 0.085, bolt: 1.6 };
const fireKindOf = (o, actors) => { if (o.kind) return o.kind; if (o.vehicle) return "hmg";
  const A = (actors || []).find((a) => (a.key || a.who) === o.actor), pr = A && (A.prop || (A.do || []).map((d) => d.prop).find((p) => p)), ty = (pr && (pr.type || pr)) || "";
  return /belt_mg|hmg|mg/.test(ty) ? "hmg" : /pistol|revolver/.test(ty) ? "pistol" : /shotgun/.test(ty) ? "shotgun" : /crossbow/.test(ty) ? "bolt" : "rifle"; };
const roundTimes = (o, dur, actors) => { const out = (o.shots || []).map((x) => pct(typeof x === "number" || typeof x === "string" ? x : x && x.t, dur));
  const g0 = FIREGAP[fireKindOf(o, actors)] ?? 0.11;
  for (const b of o.bursts || []) { if (!Array.isArray(b)) continue; const [t0, n, gap] = b; for (let i = 0; i < (n || 1); i++) out.push(pct(t0, dur) + i * (gap ?? g0)); }
  return out.filter(Number.isFinite).sort((a, b) => a - b); };
const keyOf = (a) => a.key || String(a.who).split("@")[0];
function staticPlan(st, dur) {
  const A = st.actors || [], O = st.objects || [];
  const beats = []; // { t, who, k }
  const kills = new Map(); // actor key → { t, by, how }
  const kill = (k, t, by, how) => { if (!Number.isFinite(t)) return; const p = kills.get(k); if (!p || t < p.t) kills.set(k, { t, by, how }); };
  for (const a of A) {
    const k = keyOf(a), z = isZombie(a.who);
    for (const d of a.do || []) {
      const t = pct(d.t, dur); if (!Number.isFinite(t)) continue;
      if (d.strike) { const K = d.strike;
        if (isBurnStrike(a, K, t, dur)) { beats.push({ t, who: k, k: "burn" }); for (const b of burnSchedule(K, t)) { beats.push({ t: b.catch, who: k, k: "burn" }); kill(b.key, b.catch, k, "burn"); } }
        else { beats.push({ t, who: k, k: "strike" }); if (K.weight === "kill" && K.target) kill(K.target, t, k, "strike"); if (Array.isArray(K.cleave)) K.cleave.forEach((c, i) => kill(c, t + (i + 1) * (K.cleaveGap ?? 0.05), k, "cleave")); } }
      if (d.combo) { let tt = t; (d.combo.hits || [{}]).forEach((h, i) => { if (i) tt += (h && h.gap) ?? d.combo.gap ?? 0.3; beats.push({ t: tt, who: k, k: "combo" }); }); if ((d.combo.weight || "heavy") === "kill" && d.combo.target) kill(d.combo.target, tt, k, "combo"); }
      if (d.throw_over || d.struggle || d.haul || d.pole_hold || d.drag) beats.push({ t, who: k, k: "grab" });
      // 2026-11-22: motion 26 steps (fend / pin / trip / takedown / clinch) are blows; a motion-35 slam is a grab + the kill of a dead one
      if (d.fend || d.pin || d.trip || d.takedown || d.clinch) beats.push({ t, who: k, k: "strike" });
      // 2026-11-23 (H2-E018 v13, V04 back stair): a motion-22 `muzzle_shove` is a blow too (the engine turns it into an m22_shove strike) — ARMED / IDLE / DENSITY
      if (d.muzzle_shove) beats.push({ t, who: k, k: "strike" });
      if (d.slam && d.slam.target) { beats.push({ t: t - 0.4, who: k, k: "grab" }, { t, who: k, k: "strike" }); const T0 = A.find((x) => keyOf(x) === d.slam.target); if (d.slam.kill ?? (T0 && isZombie(T0.who))) kill(d.slam.target, t, k, "slam"); }
      // the one a blow is aimed at answers it (motion 35 `defend`): his move
      if (d.strike && d.strike.defend && d.strike.defend !== "hit" && d.strike.target) beats.push({ t: t - 0.1, who: d.strike.target, k: "move" });
      if (d.grab || d.bite || d.lunge || d.charge) beats.push({ t, who: k, k: z ? "lunge" : "grab" });
      if (d.roll || d.dodge || d.duck || d.knocked || d.getup || d.rise || d.emerge || d.wall_out || d.jolt) beats.push({ t, who: k, k: "move" });
      if (d.cycle && /roll|dodge|crawl|reload|stab|chop|kick/.test(String(d.cycle))) beats.push({ t, who: k, k: "move" });
      if (d.go) { const g = d.go.gait || "walk"; if (!z || /run|sprint|lunge|charge|jump|leap|dash/.test(g)) beats.push({ t, who: k, k: "go" }); }
      if (d.hit && z) { beats.push({ t, who: k, k: "hit" }); if (d.hit.weight === "kill") kill(k, t, "?", "hit"); }
      if (d.down && !(typeof d.down === "object" && d.down.alive)) { if (t > 0.05) kill(k, t, "?", "down"); else kill(k, -1, "?", "start"); }
    }
    const b = z && actorBurn(a, dur); if (b) kill(k, b.at, "?", "burn");
    if (z && (/^lie|dead_/.test(typeof a.pose === "string" ? a.pose : ""))) kill(k, -1, "?", "start");
  }
  for (const o of O) {
    if (o.type === "gunfire") { const ts = roundTimes(o, dur, A); let cur = o.target ?? null, last = -9;
      ts.forEach((t, i) => { if (o.targets && o.targets[i] != null) cur = o.targets[i]; if (t - last >= 0.2) { beats.push({ t, who: o.actor, k: "round" }); last = t; }
        if (typeof cur === "string" && o.kill !== false && o.hit !== false) kill(cur, t, o.actor, "round"); }); }
    if (o.type === "flame_jet") for (const [a, b] of jetBursts(o, dur)) for (let t = a; t <= b + 1e-6; t += 0.4) beats.push({ t, who: o.actor, k: "burn" });
    // 2026-11-22: an extinguisher jet (motion 32) is action at the dead — a beat every 0.4 s of each spray window
    if (o.type === "ext_blast" && o.follow) for (const [a0, b0] of o.spray || [[o.at ?? 0, (o.at ?? 0) + 1.2]]) { const a = pct(a0, dur), b = pct(b0, dur); for (let t = a; t <= b + 1e-6; t += 0.4) beats.push({ t, who: o.follow, k: "spray" }); }
  }
  return { beats, kills };
}

// ---------------------------------------------------------------- engine sampling
const fgsOf = (st) => { let pm = {}; try { pm = E.plates[st.plate] || {}; } catch {} const off = new Set(st.fgOff || []);
  return (pm.fg || []).filter((f) => !off.has(f.id)).concat(st.fg || []).filter((f) => Array.isArray(f.poly) && f.poly.length > 2 && (f.alpha ?? 1) >= 0.8); };
const TRF = /translate\(([-\d.]+),([-\d.]+)\)\s*scale\(([-\d.]+),([-\d.]+)\)/;
function figOf(F) {
  const b = figureBox(F); if (!b || !(b.h > 0.5)) return null;
  const op = F.g.attrs.opacity != null ? +F.g.attrs.opacity : 1; if (!(op >= 0.3)) return null;
  const m = TRF.exec(F.g.attrs.transform || ""), sx = m && +m[3] < 0 ? -1 : 1, s = b.h / 100, J = F.J;
  if (!J || !J.head) return { x: b.x, y: b.y, h: b.h, sx, op, hy: -85, pts: [[b.x, b.y], [b.x, b.y - b.h * 0.85]], loc: null };
  const W = (p) => [b.x + sx * p[0] * s, b.y + p[1] * s];
  const pts = [[b.x, b.y], W(J.head.c), W(J.hip)];
  for (const k of ["hand", "foot"]) for (const p of J[k] || []) if (p) pts.push(W(p));
  return { x: b.x, y: b.y, h: b.h, sx, op, hy: J.head.c[1], pts, J };
}
const toM = (f) => { const z = (1700 * 1.75) / Math.max(1, f.h); return [((f.x - 960) * z) / 1700, z]; }; // ground metres (threat-check.mjs)
const upright = (f) => f.hy < -55, lying = (f) => f.hy > -30;
const chest = (f) => [f.x, f.y - f.h * 0.6];
const behaviorAt = (C, t) => { let b = C.behavior; for (const p of [...(C.phases || [])].sort((x, y) => (x.at || 0) - (y.at || 0))) if (t >= (p.at || 0)) b = p.behavior ?? b; return b; };
const WAITPOSE = /guard|_aim|^aim|ready|brace|stance|bounce|cover/;
const poseAt = (A, t, dur) => { let p = A.pose; for (const d of [...(A.do || [])].sort((a, b) => pct(a.t, dur) - pct(b.t, dur))) { if (pct(d.t, dur) > t + 1e-6) break; if (d.pose) p = d.pose; } return typeof p === "string" ? p : (p && (p.base || p.legs)) || ""; };
const STATICP = /bang|reach_up|climb|rest_|lie|dead|sit|sleep|hang|pinned/;
const STATICB = /^(bang|still|lie|sit|seated|hide|dead|bodies|sleep)$/; // `seated` = passenger crowds (H2-E041, gate audit 2026-12-03)
const VEIL = /^(smoke|dust_wave|dust|steam|haze|mist|fog|dust_cloud|gas)$/;
const parsePoly = (d) => { const n = String(d || "").match(/-?\d+(\.\d+)?/g); if (!n) return null; const p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push([+n[i], +n[i + 1]]); return p.length > 2 ? p : null; };
function underFront(g, front) { for (let n = g; n; n = n.parentNode) if (n === front) return true; return false; }
function particles(g, acc, op = 1) { const o = op * (g.attrs && g.attrs.opacity != null ? +g.attrs.opacity : 1) * (g.attrs && g.attrs["fill-opacity"] != null ? +g.attrs["fill-opacity"] : 1);
  if (!(o > 0.02)) return;
  if (g.tagName === "circle" || g.tagName === "ellipse") { const cx = +g.attrs.cx, cy = +g.attrs.cy, rx = +(g.attrs.rx ?? g.attrs.r), ry = +(g.attrs.ry ?? g.attrs.r); if ([cx, cy, rx, ry].every(Number.isFinite) && rx > 2) acc.push({ cx, cy, rx, ry, op: Math.min(1, o * 0.8) }); return; }
  for (const c of g.children || []) particles(c, acc, o); }
function veilsOf(S) { // what lies over the figures now: fog_bank layers (sorted by z) + smoke / dust particles (front or sorted)
  const out = [];
  for (const ob of S.objs) { const ty = ob.o && ob.o.type;
    if (ty === "fog_bank" && ob.E && ob.E.L) for (const L of ob.E.L) { const op = +(L.G.attrs.opacity ?? 0); if (op > 0.02) { const poly = parsePoly(L.body.attrs.d); if (poly) out.push({ z: L.z, op, poly }); } }
    else if (VEIL.test(ty || "") && ob.g) { const front = underFront(ob.g, S.front), z = front ? 1e9 : ob.sortable ? ob.o.z ?? ob.o.y ?? 0 : -1e9; if (z < -1e8) continue; const P = []; particles(ob.g, P); for (const p of P) out.push({ z, ...p }); } }
  return out;
}
// animals in front of the figures (a stampede's herd, an animal crowd): rough body boxes, sorted by their feet
const TRS = /translate\(([-\d.]+),([-\d.]+)\)\s*scale\(([-\d.]+)(?:,([-\d.]+))?\)/;
function animalsOf(S) {
  const out = [], box = (x, y, h, hw, hh) => ({ z: y, box: [x - hw * h, y - hh * h, x + hw * h, y] });
  for (const ob of S.objs) { if (!ob.o || ob.o.type !== "stampede" || !ob.E || !ob.E.M) continue;
    for (const M of ob.E.M) { if (!M.L || !(M.L.o.z > -1e3) || (M.L.g.attrs && M.L.g.attrs.display === "none")) continue;
      const b = figureBox(M.F); if (b && M.side && (!M.side.attrs || M.side.attrs.display !== "none")) { out.push(box(b.x, b.y, b.h, 0.55, 0.75)); continue; }
      const m = M.fv && TRS.exec(M.fv.attrs.transform || ""); if (m) out.push(box(+m[1], +m[2], 100 * Math.abs(+m[3]), 0.22, 0.7)); } }
  for (const c of S.crowds) if (c.C.kind === "animal") for (const m of c.m) { const b = figureBox(m.F); if (b) out.push(box(b.x, b.y, b.h, 0.55, 0.75)); }
  return out;
}
const segDist = (p, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-9, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
const crossS = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
const segSeg = (p, q) => (crossS(p[0], p[1], q[0], q[1]) ? 0 : Math.min(segDist(p[0], q), segDist(p[1], q), segDist(q[0], p), segDist(q[1], p)));
const through = (veils, pt, z) => { let T = 1; for (const v of veils) { if (v.z <= z) continue; if (v.poly) { if (inPoly(pt, v.poly)) T *= 1 - v.op; } else { const dx = (pt[0] - v.cx) / v.rx, dy = (pt[1] - v.cy) / v.ry; if (dx * dx + dy * dy < 1) T *= 1 - v.op * (1 - 0.5 * (dx * dx + dy * dy)); } } return T; };

function sampleShot(s) {
  const st = s.stage, shotDur = durOf(s), start = s.start;
  const S = E.mountShot({ id: s.id, stage: st }, shotDur);
  // H2-E018 v12 E6: a slow-motion shot (stage.slowmo → the mounted stage.time warp, starting at 0) is sampled on its STAGE clock — the
  // clock its steps, rounds and crowd kills are written in: every DT stage seconds, rendered at the shot time that clock reaches there.
  // Before, frames were shot time and beats stage time (a slow crowd counted IDLE, blows / kills after the window off by the lag,
  // rounds after the stage clock ends expected). dur = where the stage clock ends; R.toShot maps a stage time back for the report.
  const CK = E.clock(S, shotDur), stg = CK.warped && Math.abs(CK.start) < 1e-3;
  const dur = stg ? CK.end : shotDur, toShotT = (t) => (stg ? CK.toShot(t) ?? shotDur : t);
  const fgs = fgsOf(st);
  const frames = [];
  const meta = {}; // key → { cat, crowd, who }
  for (const A of S.list) { const sp = (st.actors || []).find((a) => keyOf(a) === A.key) || {}; meta["a:" + A.key] = { spec: sp, cat: isHero(A.who) ? "hero" : isZombie(A.who) ? "zact" : "ally", who: A.who, key: A.key, pose: typeof sp.pose === "string" ? sp.pose : sp.pose && sp.pose.base }; }
  S.crowds.forEach((c, ci) => { if (c.C.kind === "animal") return; c.m.forEach((m, mi) => { meta[`c${ci}:${mi}`] = { cat: c.C.kind === "zombie" ? "crowdZ" : "crowdH", crowd: ci, mi }; }); });
  for (let i = 0; i * DT <= dur - 0.02 + 1e-9; i++) {
    const t = i * DT, ts = toShotT(t);
    try { E.render(S, ts, (start || 0) + ts); } catch (e) { if (!frames.length) throw e; break; }
    const cam = camRect(S), figs = {};
    for (const A of S.list) { if (A.cur && A.cur.hidden) continue; const f = figOf(A.F); if (f) { f.z = A.cur && A.cur.z != null ? A.cur.z : f.y; if (A.spec && A.spec.kind === "animal" && A.headPx) f.pts = [[f.x, f.y], A.headPx.slice()]; figs["a:" + A.key] = f; } } // animals pass 1 (2026-11-23): an animal's head moves (it has no rig joints)
    S.crowds.forEach((c, ci) => { if (c.C.kind === "animal") return; c.m.forEach((m, mi) => { const f = figOf(m.F); if (f) { f.z = c.C.z ?? m.cy ?? f.y; figs[`c${ci}:${mi}`] = f; } }); });
    frames.push({ t, cam, figs, veils: veilsOf(S), herd: animalsOf(S), beh: S.crowds.map((c) => behaviorAt(c.C, t)) });
  }
  // crowd kill events the engine scheduled (crowd clock → shot clock through its freeze intervals)
  const ckills = [];
  S.crowds.forEach((c, ci) => { const K = c.C._kills; if (!K) return; K.forEach((k, mi) => { if (!k || !Number.isFinite(k.t) || k.t < -0.05 || (k.t <= 0.1 && (k.dur ?? 0.8) <= 0.1)) return; /* killed before the shot / laid down at frame 0 (fall ≈ 0) = bodies */ let t = Math.max(0, k.t); for (const [a, b] of c.C.freeze || []) if (t > a) t += b - a;
    const q18 = c.m[mi] && c.m[mi]._sq18; /* 2026-11-23: a motion-18 B sink draws its own variant (clawing up / falling back) — count that, not "back" */
    ckills.push({ key: `c${ci}:${mi}`, t, style: q18 ? (q18.claw ? "sink_claw" : "sink_back") : k._r2F || k.style || (k.burn ? "burn" : "fold"), crowd: ci, trample: !!((k._b38 && k._b38.kind === "trample") || [].concat(c.C.kill || []).some((W) => W && W.trample)) }); }); });
  const tint = S.tintEl ? { a: +(S.tintEl.style.opacity ?? 0), c: S.tintEl.style.background } : null;
  // 2026-11-23: a laser cut (motion 19) leaves the victim's lower half standing / kneeling — not an idle figure after the cut
  const cuts = {}; for (const ob of S.objs) if ((ob.o.type === "lcut19_fx" || ob.o.type === "lcut19_piece") && ob.o._B && ob.o._B.key != null) { const k = "a:" + ob.o._B.key, at = ob.o.at; /* stage clock, like the frames */ cuts[k] = Math.min(cuts[k] ?? 1e9, at); }
  return { dur, frames, meta, ckills, fgs, tint, crowds: S.crowds.map((c) => c.C), toShot: toShotT, cuts };
}

// ---------------------------------------------------------------- per-shot measures
const visAt = (fr, f) => { const r = fr.cam.r, c = chest(f); return c[0] >= r[0] && c[0] <= r[2] && f.y - f.h * 0.85 <= r[3] && c[1] >= r[1] - f.h * 0.3; };
const screenH = (fr, f) => (f.h * fr.cam.z) / 1080;
const covered = (fgs, f) => fgs.some((g) => (g.z ?? 0) > f.z && inPoly(chest(f), g.poly) && inPoly([f.x, f.y - f.h * 0.85], g.poly));
const nearestIdx = (frames, t) => Math.max(0, Math.min(frames.length - 1, Math.round(t / DT)));
const underHerd = (fr, f) => { const c = chest(f), hd = f.pts[1] || c; return fr.herd.some((a) => a.z > f.z + 2 && [c, hd].every((p) => p[0] >= a.box[0] && p[0] <= a.box[2] && p[1] >= a.box[1] && p[1] <= a.box[3])); };
const readable1 = (R, fr, f) => { if (!f) return "gone"; if (!visAt(fr, f)) return "off frame"; if (screenH(fr, f) < TH.visMinH) return "tiny"; if (covered(R.fgs, f)) return "behind a cut-out"; if (underHerd(fr, f)) return "under the herd"; if (through(fr.veils, chest(f), f.z) < TH.fogVis) return "fogged"; return null; };
// readable = the victim reads at the contact or in the 0.5 s of its fall after it (the blow / hoof covers it at the instant itself)
const readable = (R, F, t, key) => { const W = {}; let n = 0, ok = 0; for (let i = nearestIdx(F, t); i < F.length && F[i].t <= t + 0.5 + 1e-6; i++) { const w = readable1(R, F[i], F[i].figs[key]); n++; if (!w) ok++; else W[w] = (W[w] || 0) + 1; }
  if (n && ok / n >= 0.4) return null; const top = Object.entries(W).sort((a, b) => b[1] - a[1])[0]; return top ? top[0] : "gone"; };
const restSig = (f) => { if (!f || !f.J) return "?"; const q = (p) => (p ? `${Math.round(p[0] / 9)},${Math.round(p[1] / 9)}` : "-"); const J = f.J; return [q(J.head.c), q(J.hip), ...(J.foot || []).map(q), ...(J.knee || []).map(q)].join(" "); };

// E041 gate pass: stealth (sneaking past / crawling past / hiding from the dead) is sparse on purpose — no DENSITY over it. The share of
// a window [t0, t1] (shot clock) that is stealth: 1 for the stealth kit's stage markers, else the time a living figure moves at a
// stealth gait (go) or holds a stealth-kit step (≈ 1 s each)
const ST_KEYS = ["sneak_to", "misstep", "distract", "peek", "play_dead", "hold_breath", "near_miss", "sniff", "search", "hide_box", "tall_grass"];
const ST_GAIT = /^(sneak|creep|st_creep|st_lowrun)$/; // not crawl: a hurt man crawling for a door (E040 sh_s1_030) is no stealth
function stealthShare(s, t0, t1) {
  const st = (s && s.stage) || {};
  if (st.stealth || st.aware || Array.isArray(st.noises) || st.pov_mask || st.hide_carry) return 1;
  if ((st.crowd || []).some((C) => C && C.aware != null && C.aware !== false)) return 1;
  const iv = [];
  for (const a of st.actors || []) {
    if (!a || isZombie(a.who)) continue;
    if (a.aware != null && a.aware !== false) return 1;
    for (const q of a.do || []) {
      if (!q || typeof q.t !== "number") continue;
      if (q.go && ST_GAIT.test(q.go.gait || "")) iv.push([q.t, q.t + (q.go.dur || 1)]);
      else if ((q.hide && typeof q.hide === "object" && q.hide.spot) || ST_KEYS.some((k) => q[k] != null && q[k] !== false)) iv.push([q.t, q.t + ((q[ST_KEYS.find((k) => q[k] != null)] || {}).dur || 1)]);
    }
  }
  iv.sort((a, b) => a[0] - b[0]);
  let cov = 0, e = t0; for (const [a, b] of iv) { const A = Math.max(a, e), B = Math.min(b, t1); if (B > A) { cov += B - A; e = B; } }
  return t1 > t0 ? cov / (t1 - t0) : 0;
}
function analyseShot(s) {
  const R = sampleShot(s), st = s.stage, dur = R.dur, F = R.frames, lv = levelOf(st, s), I = INTERVAL[lv];
  const P = staticPlan(st, dur);
  const issues = [];
  const add = (k, t, msg) => issues.push({ k, t, vt: s.start != null ? s.start + Math.max(0, R.toShot(t)) : null, msg }); // E6: t on the stage clock → video time
  // deaths: crowd kill events + actor kills (the plan's time; else the drawn fall: upright → lying for good)
  const deaths = [];
  for (const k of R.ckills) deaths.push({ key: k.key, t: k.t, style: k.style, crowd: k.crowd });
  for (const [key, M] of Object.entries(R.meta)) { if (M.cat !== "zact") continue;
    const pk = P.kills.get(M.key); if (pk && pk.t < 0) continue; // lying from the start: a body, not a death of this shot
    let lastUp = -1, firstLie = -1; F.forEach((fr, i) => { const f = fr.figs[key]; if (!f) return; if (upright(f)) { lastUp = i; firstLie = -1; } else if (lying(f) && firstLie < 0 && lastUp >= 0) firstLie = i; });
    const endLie = (() => { for (let i = F.length - 1; i >= 0; i--) { const f = F[i].figs[key]; if (f) return lying(f); } return false; })();
    if (pk && pk.t <= dur) deaths.push({ key, t: pk.t, style: null });
    else if (endLie && firstLie > 0) deaths.push({ key, t: Math.max(0, F[firstLie].t - 0.4), style: null });
  }
  deaths.sort((a, b) => a.t - b.t);
  const deathT = new Map(deaths.map((d) => [d.key, d.t]));
  // live threat on screen at each sample (an upright, not-yet-killed dead one in the frame, ≥ 1.5 % of the frame height)
  const live = F.map((fr) => Object.entries(fr.figs).some(([k, f]) => { const c = R.meta[k] && R.meta[k].cat; if (c !== "zact" && c !== "crowdZ") return false; if (!upright(f) || (deathT.get(k) ?? 1e9) <= fr.t) return false; return visAt(fr, f) && screenH(fr, f) >= 0.015; }));
  const liveAny = live.some(Boolean);
  // kills readable at contact
  // a hoof / herd kill reads only with an animal on the victim at the contact (± 0.1 s): else the dead drop with nothing touching them
  const hoofNear = (d) => { for (let i = nearestIdx(F, d.t - 0.1); i < F.length && F[i].t <= d.t + 0.1 + 1e-6; i++) { const f = F[i].figs[d.key]; if (!f) continue;
    if (F[i].herd.some((a) => Math.abs((a.box[0] + a.box[2]) / 2 - f.x) <= 1.0 * f.h && Math.abs(a.z - f.y) <= 0.35 * f.h)) return true; } return false; };
  const kv = deaths.map((d) => ({ ...d, why: d.t <= 0.1 && d.crowd != null ? "at the cut (contact before the first frame)" : d.trample && !hoofNear(d) ? "no hoof on it" : readable(R, F, d.t, d.key) }));
  const visKills = kv.filter((d) => !d.why);
  // OFFSCREEN: the share of the shot's kills whose contact reads (actors named, crowds counted)
  if (kv.length) { const bad = kv.filter((d) => d.why), ok = kv.length - bad.length;
    if (ok / kv.length < TH.crowdVisShare) { const why = {}; for (const d of bad) why[d.why] = (why[d.why] || 0) + 1;
      const names = bad.filter((d) => d.key.startsWith("a:")).slice(0, 4).map((d) => `${d.key.slice(2)} ${d.t.toFixed(1)} s`);
      add("OFFSCREEN", bad[0].t, `${ok}/${kv.length} kills readable (${Math.round((100 * ok) / kv.length)} %) — ${Object.entries(why).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${v} ${k}`).join(", ")}${names.length ? ` (${names.join(", ")}${bad.length > names.length ? ", …" : ""})` : ""}`); } }
  // beats (plan + crowd kills)
  const beats = P.beats.filter((b) => b.t >= -0.05 && b.t <= dur + 0.05).map((b) => b.t).concat(R.ckills.map((k) => k.t)).concat(deaths.filter((d) => d.key.startsWith("a:")).map((d) => d.t)).sort((a, b) => a - b);
  const nContact = P.beats.filter((b) => /strike|combo|round|burn|grab|lunge|hit|spray/.test(b.k)).length + deaths.length, contact = nContact > 0;
  // engaged: a live dead one within 15 m of a living figure on screen (a crowd being killed counts as engaged)
  const engaged = F.map((fr, i) => live[i] && (R.ckills.length > 0 || (() => { const L = Object.entries(fr.figs).filter(([k]) => /hero|ally|crowdH/.test((R.meta[k] || {}).cat)).map(([, f]) => toM(f));
    return Object.entries(fr.figs).some(([k, f]) => /zact|crowdZ/.test((R.meta[k] || {}).cat) && upright(f) && (deathT.get(k) ?? 1e9) > fr.t && visAt(fr, f) && L.some((q) => { const g = toM(f); return Math.hypot(q[0] - g[0], q[1] - g[1]) < 15; })); })()));
  // DENSITY: smoothed beat rate under the level's minimum for > 1.5 s while a live dead one is on screen
  let density = null;
  if (nContact >= 3 && engaged.some(Boolean)) {
    const i0 = engaged.indexOf(true), i1 = engaged.lastIndexOf(true), tA = Math.min(F[i0].t, beats.length ? beats[0] : 1e9), tB = Math.max(F[i1].t + DT, Math.min(dur, beats.length ? beats[beats.length - 1] : 0));
    const sg = TH.sigma, G = (x) => Math.exp((-x * x) / (2 * sg * sg)) / (sg * Math.sqrt(2 * Math.PI)), Phi = (x) => 0.5 * (1 + Math.tanh(0.7978845608 * (x + 0.044715 * x * x * x)));
    let run = 0, best = 0, bestT = 0, from = 0, minR = 99; const rates = [];
    for (let t = tA; t <= tB + 1e-6; t += 0.05) {
      const mass = Phi((tB - t) / sg) - Phi((tA - t) / sg), r = beats.reduce((a, b) => a + G(t - b), 0) / Math.max(0.3, mass);
      rates.push(r);
      const i = nearestIdx(F, t), low = r < 1 / I && (engaged[i] || t < F[i0].t + 0.3);
      if (low) { if (!run) from = t; run += 0.05; if (run > best) { best = run; bestT = from; } minR = Math.min(minR, r); } else run = 0;
    }
    density = { rate: beats.filter((b) => b >= tA && b <= tB).length / Math.max(0.3, tB - tA), win: [tA, tB], low: best };
    if (best > TH.lowRun && stealthShare(s, bestT, bestT + best) < 0.4) add("DENSITY", bestT, `${minR.toFixed(2)} beats/s for ${best.toFixed(1)} s from ${bestT.toFixed(1)} s (${lv} needs ≥ ${(1 / I).toFixed(2)}/s; ${beats.length} beats in the shot)`);
  }
  // IDLE
  const ownBeats = {}; for (const b of P.beats) (ownBeats[b.who] = ownBeats[b.who] || []).push(b.t);
  const idle = []; // { key, cat, crowd, run, from }
  const pos = F.map((fr) => { const dead = [], alive = [], hero = []; for (const [k, f] of Object.entries(fr.figs)) { const c = (R.meta[k] || {}).cat; if (!c || !visAt(fr, f)) continue;
    if ((c === "zact" || c === "crowdZ") && upright(f) && (deathT.get(k) ?? 1e9) > fr.t) dead.push(Object.assign(toM(f), { fy: f.y, fh: f.h })); else if (c === "hero" || c === "ally" || c === "crowdH") { alive.push(toM(f)); if (c === "hero") hero.push(toM(f)); } } return { dead, alive, hero }; });
  const after = s._after; // aftermath context (set by the scene pass before analysis)
  for (const [key, M] of Object.entries(R.meta)) {
    if (M.cat === "crowdZ" || M.cat === "crowdH") { const C = R.crowds[M.crowd]; if (C.freeze && C.freeze.length && false) continue; }
    const mine = M.key ? ownBeats[M.key] || [] : [];
    const zed = M.cat === "zact" || M.cat === "crowdZ", victim = deathT.has(key) || (M.cat === "crowdZ" && R.ckills.some((k) => k.crowd === M.crowd));
    const fighter = M.key && P.beats.some((b) => b.who === M.key && /strike|combo|grab|burn/.test(b.k)); // hand to hand (an ally covering with a gun may hold its aim)
    const elig = F.map((fr, i) => { const f = fr.figs[key]; if (!f || !upright(f) || f.op < 0.5) return false; if ((deathT.get(key) ?? 1e9) <= fr.t + 0.3) return false;
      if (M.crowd != null && (STATICB.test(fr.beh[M.crowd] || "") || (R.crowds[M.crowd].freeze || []).some(([a, b]) => fr.t >= a && fr.t <= b))) return false;
      if (R.cuts && (R.cuts[key] ?? 1e9) <= fr.t + 0.05) return false; // what a laser cut left standing (motion 19)
      if (M.cat === "zact" && STATICP.test(String(M.pose || ""))) return false; // a pose meant to be held (banging at a door, reaching up a wall, lying)
      if (!visAt(fr, f) || screenH(fr, f) < TH.idleMinH) return false;
      // the figures that carry the action: the hero near a live dead one; an ally who fights in the shot or has a dead one at arm's
      // reach; a dead one killed in this shot (waiting for it) or at arm's reach of a living one; a crowd being killed / near the hero
      const g = toM(f), d = (L) => Math.min(99, ...L.map((q) => Math.hypot(q[0] - g[0], q[1] - g[1])));
      // brace (owner 2026-11-24, H2-E018 13:40): a steady ready stance (or an aim held for a clear lane) while the dead are still coming is not idle —
      // until one is on the figure (BRACE_NEAR)
      // only a dead one on the figure's own floor counts as ON it: toM reads depth from the drawn height, so one on a deck below / above at
      // the same x and scale looked "near" (H2-E041 decks, gate audit 2026-12-03) — the foot lines must be within 0.35 × height (herd check)
      const sameFloor = (L) => L.filter((q) => q.fy == null || Math.abs(q.fy - f.y) <= 0.35 * Math.max(f.h, q.fh || 0));
      if (M.spec && braceOn(M.spec, fr.t, dur) && d(sameFloor(pos[i].dead)) >= BRACE_NEAR) return false;
      if (live[i]) { const near = M.cat === "hero" ? d(pos[i].dead) < TH.idleNearHero : M.cat === "ally" ? fighter || d(pos[i].dead) < TH.idleArm : M.cat === "crowdH" ? d(pos[i].dead) < TH.idleArm
          : zed ? victim || d(M.cat === "crowdZ" ? pos[i].hero : pos[i].alive) < (M.cat === "crowdZ" ? TH.idleNear : TH.idleArm) : false;
        if (near) return "t"; }
      return after && (M.cat === "hero" || M.cat === "ally") ? "a" : false; });
    let best = 0, bestFrom = 0, bestCtx = "t", bestEx = -1, bestLim = TH.idle;
    const limAt = (i) => (elig[i] === "a" ? TH.idleAfter : M.spec && WAITPOSE.test(poseAt(M.spec, F[i].t, dur)) ? TH.idleAim : TH.idle);
    for (let i = 0; i < F.length; i++) { if (!elig[i]) continue; const f0 = F[i].figs[key], R0 = TH.stillR * f0.h; let j = i;
      while (j + 1 < F.length && elig[j + 1]) { const f1 = F[j + 1].figs[key]; if (f1.pts.length !== f0.pts.length || f1.pts.some((p, k) => Math.hypot(p[0] - f0.pts[k][0], p[1] - f0.pts[k][1]) > R0)) break; if (mine.some((b) => b > F[i].t && b <= F[j + 1].t + 0.05)) break; j++; }
      const run = F[j].t - F[i].t + DT, lim = limAt(i); if (run - lim > bestEx) { bestEx = run - lim; best = run; bestFrom = F[i].t; bestCtx = elig[i]; bestLim = lim; } }
    if (bestEx > 1e-6) idle.push({ key, cat: M.cat, crowd: M.crowd, run: best, from: bestFrom, ctx: bestCtx, n: (M.key || key) });
  }
  // IDLE (under threat) and AFTER (the aftermath of a mass kill: the hero / allies frozen)
  for (const [code, L0] of [["IDLE", idle.filter((x) => x.ctx !== "a")], ["AFTER", idle.filter((x) => x.ctx === "a")]]) { if (!L0.length) continue;
    const act = L0.filter((x) => x.crowd == null), grp = {}; for (const x of L0.filter((x) => x.crowd != null)) (grp[x.crowd] = grp[x.crowd] || []).push(x);
    const parts = act.sort((a, b) => b.run - a.run).map((x) => `${x.n} ${x.run.toFixed(1)} s from ${x.from.toFixed(1)} s`);
    for (const [ci, L] of Object.entries(grp)) { const tot = Object.values(R.meta).filter((m) => m.crowd === +ci).length, w = L.sort((a, b) => b.run - a.run)[0];
      if (L.length / tot < TH.crowdStill) continue; // a few members resting in a moving crowd read as life
      parts.push(`crowd c${ci} ${L.length}/${tot} still (longest ${w.run.toFixed(1)} s from ${w.from.toFixed(1)} s)`); }
    const first = L0.reduce((a, b) => (b.run > a.run ? b : a));
    if (parts.length) add(code, first.from, (code === "AFTER" ? "after the mass kill, frozen: " : "") + parts.join(" · ")); }
  // ARMED: an armed ally that stays in the fight and never fights (owner 2026-11-21)
  if (liveAny && (contact || fightMarked(s))) {
    for (const [key, M] of Object.entries(R.meta)) {
      if (M.cat !== "ally" || !M.key || !M.spec) continue;
      const sp = M.spec; if (sp.nofight || sp.flee) continue;
      if (P.beats.some((b) => b.who === M.key && /strike|combo|round|burn|grab/.test(b.k))) continue;
      const id = String(M.who || "").split("@")[0], vr = String(M.who || "").split("@")[1], c = cast[id] || {};
      const body = [...(c.body || []), ...((vr && c.variants && c.variants[vr] && c.variants[vr].body) || []), ...(sp.body_add || [])];
      const slung = body.some((b) => b && (b.type === "rifle_slung" || b.type === "holster" || b.type === "bow_slung" || b.type === "halligan_back" || b.type === "belt_cleaver"
        || (b.type === "loadout" && (b.slots || []).some((x) => x && x.item && !x.empty && tierOf(x.item) !== "bare"))));
      const armedAt = (t) => { const h = heldAt(sp, t, dur); return [h[1], h[0]].some((p) => p && !NOKILL.test(p) && (tierOf(p) !== "bare" || /extinguisher|spade|shovel|golf|frying_?pan|bar_stool|rolling_pin|steel_bottle|riot_shield|oar|boat_hook|gaff/.test(p))); };
      const idx = []; F.forEach((fr, i) => { const f = fr.figs[key]; if (f && upright(f) && f.op >= 0.5 && visAt(fr, f) && engaged[i] && (slung || armedAt(fr.t))) idx.push(i); });
      if (idx.length * DT < 1.5) continue;
      // fleeing: moves away from the dead (≥ 2 m, ending ≥ 1.5 m farther from the nearest one) or leaves the frame while they are live
      const near = (i) => { const g = toM(F[i].figs[key]); return Math.min(99, ...pos[i].dead.map((q) => Math.hypot(q[0] - g[0], q[1] - g[1]))); };
      const g0 = toM(F[idx[0]].figs[key]), g1 = toM(F[idx[idx.length - 1]].figs[key]);
      const moved = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]), away = near(idx[idx.length - 1]) - near(idx[0]);
      const lastLive = live.lastIndexOf(true), gone = idx[idx.length - 1] < lastLive - 5 && !F.slice(idx[idx.length - 1] + 1, lastLive + 1).some((fr) => { const f = fr.figs[key]; return f && visAt(fr, f); });
      if ((moved >= 2 && away >= 1.5) || gone) continue;
      const w = (() => { for (const i of idx) { const h = heldAt(sp, F[i].t, dur); const p = [h[1], h[0]].find((x) => x); if (p) return p; } return slung ? "a slung weapon" : "a weapon"; })();
      add("ARMED", F[idx[0]].t, `${M.key} holds ${w} for ${(idx.length * DT).toFixed(1)} s in the fight and never strikes / fires / shoves — armed allies join the fight (strike, aimed gunfire, a shove) or flee (run off, leave the frame); \`nofight: "<reason>"\` only for a real reason`);
    }
  }
  // GRID: the frame with the most bodies at rest in view
  let grid = null;
  { let bi = -1, bn = 0; F.forEach((fr, i) => { const n = Object.entries(fr.figs).filter(([k, f]) => /zact|crowdZ|crowdH|ally/.test((R.meta[k] || {}).cat) && lying(f) && visAt(fr, f)).length; if (n >= bn) { bn = n; bi = i; } });
    if (bn >= TH.gridMin) {
      const fr = F[bi], B = Object.entries(fr.figs).filter(([k, f]) => /zact|crowdZ|crowdH|ally/.test((R.meta[k] || {}).cat) && lying(f) && visAt(fr, f)).map(([k, f]) => {
        const hd = f.pts[1], ft = f.pts.length >= 7 ? [(f.pts[5][0] + f.pts[6][0]) / 2, (f.pts[5][1] + f.pts[6][1]) / 2] : [f.x, f.y], dx = hd[0] - ft[0], dy = hd[1] - ft[1];
        const xs = f.pts.map((p) => p[0]), ys = f.pts.map((p) => p[1]), pad = f.h * 0.04;
        return { k, c: f.pts[2] || [f.x, f.y], h: f.h, gy: f.y, cls: Math.abs(dy) < 0.5 * Math.abs(dx) ? (dx < 0 ? "head-left" : "head-right") : "slanted", box: [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad], sig: restSig(f) + (f.sx > 0 ? " R" : " L"),
          segs: f.pts.length >= 7 ? [[f.pts[1], f.pts[2]], [f.pts[2], f.pts[5]], [f.pts[2], f.pts[6]], [f.pts[2], f.pts[3]], [f.pts[2], f.pts[4]]] : [[hd, ft]],
          straight: f.pts.length >= 7 && segDist(f.pts[2], [hd, ft]) < 0.1 * f.h && Math.hypot(f.pts[5][0] - f.pts[6][0], f.pts[5][1] - f.pts[6][1]) < 0.3 * f.h }; });
      const cnt = {}; for (const b of B) cnt[b.cls] = (cnt[b.cls] || 0) + 1; const [domC, domN] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      const nn = B.map((b) => Math.min(...B.filter((o) => o !== b).map((o) => Math.hypot(o.c[0] - b.c[0], o.c[1] - b.c[1]) / ((o.h + b.h) / 2))));
      const m = mean(nn), cv = m > 0 ? Math.sqrt(mean(nn.map((v) => (v - m) ** 2))) / m : 0;
      // touching = two bodies' limbs / trunks cross or come within 6 % of a body height (a pile), not just their boxes overlapping
      const near2 = (b, o) => Math.abs(b.gy - o.gy) < 0.15 * (b.h + o.h) / 2 && o.box[0] < b.box[2] && o.box[2] > b.box[0] && o.box[1] < b.box[3] && o.box[3] > b.box[1] && b.segs.some((p) => o.segs.some((q) => segSeg(p, q) < 0.06 * (b.h + o.h) / 2));
      const touch = B.filter((b) => B.some((o) => o !== b && near2(b, o))).length / B.length, straight = B.filter((b) => b.straight).length / B.length;
      // Clark–Evans index on the ground (metres from the drawn height): ≈ 1 random, > 1.2 evenly laid out, < 0.8 heaped
      const G = B.map((b) => { const z = (1700 * 1.75) / Math.max(1, b.h); return [((b.c[0] - 960) * z) / 1700, z]; });
      const gnn = G.map((p, i) => Math.min(...G.filter((_, j) => j !== i).map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))));
      const gx = G.map((p) => p[0]), gz = G.map((p) => p[1]), area = Math.max(1, (Math.max(...gx) - Math.min(...gx)) * (Math.max(...gz) - Math.min(...gz)));
      const ce = mean(gnn) / (0.5 * Math.sqrt(area / G.length));
      const sc = {}; for (const b of B) sc[b.sig] = (sc[b.sig] || 0) + 1; const same = Math.max(...Object.values(sc)) / B.length;
      grid = { t: fr.t, n: B.length, dom: domN / B.length, domC, horiz: (B.length - (cnt.slanted || 0)) / B.length, cv, touch, same, ce, straight };
    }
  }
  // hero size + presence
  let heroMax = 0, heroIn = false; F.forEach((fr) => { for (const [k, f] of Object.entries(fr.figs)) if ((R.meta[k] || {}).cat === "hero" && visAt(fr, f)) { heroIn = true; heroMax = Math.max(heroMax, screenH(fr, f)); } });
  const heroAtKills = visKills.length ? Math.max(0, ...visKills.map((d) => { const fr = F[nearestIdx(F, d.t)]; return Math.max(0, ...Object.entries(fr.figs).filter(([k, f]) => (R.meta[k] || {}).cat === "hero" && visAt(fr, f)).map(([, f]) => screenH(fr, f))); })) : 0;
  // FOG / DARK: the main figures (hero + the fighters / victims of the shot; else every actor; else the crowd)
  const victims = new Set(deaths.map((d) => d.key)), fighters = new Set(P.beats.map((b) => "a:" + b.who));
  let fog = null;
  { let low = 0, n = 0, minT = 1;
    F.forEach((fr) => { let keys = Object.keys(fr.figs).filter((k) => { const c = (R.meta[k] || {}).cat; return c === "hero" || ((victims.has(k) || fighters.has(k)) && (deathT.get(k) ?? 1e9) > fr.t); });
      if (!keys.length) keys = Object.keys(fr.figs).filter((k) => /hero|ally|zact/.test((R.meta[k] || {}).cat));
      if (!keys.length) keys = Object.keys(fr.figs).filter((k) => (R.meta[k] || {}).cat === "crowdZ" && upright(fr.figs[k]));
      const T = keys.map((k) => fr.figs[k]).filter((f) => visAt(fr, f)).map((f) => Math.min(through(fr.veils, chest(f), f.z), through(fr.veils, f.pts[1], f.z)));
      if (!T.length) return; n++; const m = mean(T); minT = Math.min(minT, m); if (m < TH.fogMain) low++; });
    fog = { share: n ? low / n : 0, s: low * DT, min: minT };
    if (n && fog.share >= TH.fogShare && fog.s >= TH.fogMinS) add("FOG", 0, `the main figures show through fog / smoke at ${Math.round(100 * fog.min)}–${Math.round(100 * TH.fogMain)} % for ${fog.s.toFixed(1)} s (${Math.round(100 * fog.share)} % of the shot) — thin the fog over the action (density, layers in front of them)`);
    if (R.tint && R.tint.a >= TH.darkTint && /#0|#1|rgb\(\s*\d{1,2},/.test(String(R.tint.c || "#06142a"))) add("DARK", 0, `stage tint ${R.tint.c || "#06142a"} at ${R.tint.a} over the action`);
  }
  // bodies at the first / last sample (lying dead ones in view, not killed in this shot) and dead actors' states for cut checks
  const bodiesAt = (fr) => Object.entries(fr.figs).filter(([k, f]) => /zact|crowdZ/.test((R.meta[k] || {}).cat) && lying(f) && visAt(fr, f)).length;
  const endState = {}, startState = {};
  for (const [key, M] of Object.entries(R.meta)) if (M.cat === "zact") { const f0 = F[0].figs[key], f1 = F[F.length - 1].figs[key]; startState[M.key] = f0 ? (lying(f0) ? "lying" : upright(f0) ? "up" : "low") : "none"; endState[M.key] = f1 ? (lying(f1) ? "lying" : upright(f1) ? "up" : "low") : "none"; }
  // rest shape of each death (≥ its fall, else the last frame)
  const deathRest = deaths.map((d) => { const i = Math.min(F.length - 1, nearestIdx(F, d.t + 1.3)), f = F[i].figs[d.key]; return { style: d.style, sig: f && lying(f) ? restSig(f) : null, face: f ? f.sx : 0 }; });
  return { s, lv, dur, issues, deaths: kv, visKills, contact, liveAny, density, grid, heroIn, heroMax, heroAtKills, fog, bodies0: bodiesAt(F[0]), bodies1: bodiesAt(F[F.length - 1]), startState, endState, deathRest, plateKills: P.kills,
    mass: s._massS || R.ckills.length >= TH.massShot, nBeats: beats.length, nContact, engagedS: engaged.filter(Boolean).length * DT };
}

// ---------------------------------------------------------------- run: scenes in order
const scenes = new Map(); for (const s of shots) { const k = sceneOf(s); if (!scenes.has(k)) scenes.set(k, []); scenes.get(k).push(s); }
const results = [], sceneIssues = [];
let lastMassScene = null, prevSeen = 0; // bodies the previous scene showed (the same field seen again after a cut of scene)
const t0 = Date.now();
for (const [sc, L] of scenes) {
  const massScene = massScenesS.has(sc);
  // aftermath context: the scene after a mass kill (whole scene); inside a mass-kill scene, the shots after the last static mass shot
  const lastMass = massScene ? Math.max(...L.map((s, i) => (s._massS || s._act ? i : -1))) : -1;
  L.forEach((s, i) => { s._after = (afterScene.has(sc) && lastMassScene !== null) || (massScene && i > lastMass); });
  const RS = [];
  for (const s of L) { let r; try { r = analyseShot(s); } catch (e) { console.log(`${s.id}: engine error ${e.message}`); continue; } RS.push(r); results.push(r); }
  // OFFSCREEN across cuts (same scene, consecutive shots)
  let killsShown = 0, seen = 0;
  for (let i = 0; i < RS.length; i++) {
    const a = RS[i - 1], b = RS[i];
    if (a && order[b.s.id] === order[a.s.id] + 1) {
      for (const [k, stB] of Object.entries(b.startState)) if (stB === "lying" && a.endState[k] === "up" && !(a.plateKills.get(k))) b.issues.push({ k: "OFFSCREEN", t: 0, vt: b.s.start, msg: `${k} is up at the end of ${a.s.id} and lies dead at the start of this shot — no kill drawn` });
      const jump = b.bodies0 - a.bodies1;
      const place = placeSeen.get(placeOf(b.s.stage && b.s.stage.plate)) || 0;
      if (jump >= 6 && b.bodies0 > 1.5 * Math.max(1, killsShown, seen, prevSeen, place)) b.issues.push({ k: "OFFSCREEN", t: 0, vt: b.s.start, msg: `opens on ${b.bodies0} bodies (${a.s.id} ended on ${a.bodies1}); the scene drew only ${killsShown} readable kills before it — show the contact` });
    }
    killsShown += b.visKills.length; seen = Math.max(seen, b.bodies0, b.bodies1);
  }
  prevSeen = Math.max(seen, killsShown);
  { const per = new Map(), kil = new Map(); // bodies seen per place this scene, and the readable kills drawn there
    for (const r of RS) { const k = placeOf(r.s.stage && r.s.stage.plate); per.set(k, Math.max(per.get(k) || 0, r.bodies0, r.bodies1)); kil.set(k, (kil.get(k) || 0) + r.visKills.length); }
    for (const [k, v] of per) placeSeen.set(k, Math.max(placeSeen.get(k) || 0, v, kil.get(k) || 0)); }
  // DENSITY over the whole fight: blows / rounds / kills per second while the dead are engaged (≥ 10 s of it)
  { const RN = RS.filter((r) => stealthShare(r.s, 0, r.dur) < 0.5), eng = RN.reduce((a, r) => a + r.engagedS, 0), nc = RN.reduce((a, r) => a + r.nContact, 0), lv = RS.length ? RS[0].lv : "SKILLED", need = 1 / (INTERVAL[lv] * TH.sceneK);
    if (VERB && eng > 0) console.log(`  scene ${sc}: ${nc} contact beats over ${eng.toFixed(1)} s engaged (${(nc / eng).toFixed(2)}/s), level ${lv}`);
    const f0 = RN.find((r) => r.engagedS > 0);
    if (actScenes.has(sc) && eng >= TH.sceneMinS && nc / eng < need) sceneIssues.push({ k: "DENSITY", sc, id: f0.s.id, vt: f0.s.start, msg: `scene ${sc}: ${nc} blows / rounds / kills in ${eng.toFixed(1)} s with the dead engaged (${(nc / eng).toFixed(2)}/s; ${lv} fights need ≥ ${need.toFixed(2)}/s) — more contact, fewer standing holds` }); }
  // SAMEDEATH
  const D = RS.flatMap((r) => r.deathRest);
  if (D.length >= TH.sameMin) {
    const cs = {}, cr = {}; for (const d of D) { const k1 = d.style || d.sig; if (k1) cs[k1] = (cs[k1] || 0) + 1; if (d.sig) { const k2 = d.sig + (d.face > 0 ? " R" : " L"); cr[k2] = (cr[k2] || 0) + 1; } }
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
    const s1 = top(cs), s2 = top(cr), first = RS.find((r) => r.deaths.length) || RS[0];
    if (s1 && s1[1] / D.length > TH.sameShare) sceneIssues.push({ k: "SAMEDEATH", sc, id: first.s.id, vt: first.s.start, msg: `scene ${sc}: ${s1[1]}/${D.length} deaths (${Math.round((100 * s1[1]) / D.length)} %) fall the same way (${/^[a-z_]+$/.test(s1[0]) ? `"${s1[0]}"` : "one rest pose"}) — vary the falls (strike down / style, crowd kill style "mix", rest "mixed")` });
    else if (s2 && s2[1] / D.length > TH.sameShare) sceneIssues.push({ k: "SAMEDEATH", sc, id: first.s.id, vt: first.s.start, msg: `scene ${sc}: ${s2[1]}/${D.length} deaths (${Math.round((100 * s2[1]) / D.length)} %) end in one rest pose with one facing` });
  }
  // GRID (per shot), mass scenes stricter on heaps
  const massNow = massScene || RS.some((r) => r.mass);
  for (const r of RS) { const g = r.grid; if (!g) continue;
    const laid = g.dom >= TH.gridDom && g.cv < TH.gridCV, flat = massNow && g.n >= TH.heapMin && g.touch < TH.heapTouch, twins = g.n >= TH.gridSameN && g.same >= TH.gridSame;
    if (laid || flat || twins) r.issues.push({ k: "GRID", t: g.t, vt: r.s.start != null ? r.s.start + g.t : null, msg: `${g.n} bodies at ${g.t.toFixed(1)} s: ${Math.round(100 * g.dom)} % ${g.domC}, spacing CV ${g.cv.toFixed(2)}, ${Math.round(100 * g.touch)} % touch another${g.same > 0.3 ? `, ${Math.round(100 * g.same)} % the same shape` : ""} — ${laid ? "laid out in rows" : twins ? "identical bodies" : "no heaps"}: scatter, overlap, pile them where the killing was densest` }); }
  // HERO / PHASES (mass-kill scenes)
  if (massNow && RS.reduce((n, r) => n + r.deaths.length, 0) >= 12) {
    const contactShots = RS.filter((r) => r.visKills.length > 0);
    const heroShots = contactShots.filter((r) => r.heroAtKills >= TH.heroH);
    const first = contactShots[0] || RS[0];
    if (!heroShots.length) sceneIssues.push({ k: "HERO", sc, id: first.s.id, vt: first.s.start, msg: `scene ${sc}: the hero is ${contactShots.some((r) => r.heroIn) ? `under ${Math.round(100 * TH.heroH)} % of the frame` : "absent"} in all ${contactShots.length} contact shots — give him one readable beat with the kills (a wide is fine if he reads)` });
    const lastC = contactShots.length ? RS.indexOf(contactShots[contactShots.length - 1]) : -1;
    const afterShots = RS.slice(lastC + 1).filter((r) => r.bodies0 + r.bodies1 > 0 || r.heroIn);
    const next = [...scenes.keys()][[...scenes.keys()].indexOf(sc) + 1];
    const nextHas = next && afterScene.has(next);
    if (contactShots.length < 2) sceneIssues.push({ k: "PHASES", sc, id: first.s.id, vt: first.s.start, msg: `scene ${sc}: only ${contactShots.length} shot(s) show kill contact — build-up → contact (≥ 2 shots) → peak → aftermath` });
    if (!afterShots.length && !nextHas) sceneIssues.push({ k: "PHASES", sc, id: RS[RS.length - 1].s.id, vt: RS[RS.length - 1].s.start, msg: `scene ${sc}: no aftermath shot after the last contact (bodies, the hero's reaction)` });
    if (VERB) { const peak = contactShots.reduce((a, r) => (!a || r.visKills.length / r.dur > a.visKills.length / a.dur ? r : a), null);
      console.log(`  scene ${sc} phases: build-up ${RS.slice(0, contactShots.length ? RS.indexOf(contactShots[0]) : RS.length).map((r) => r.s.id).join(" ") || "-"} | contact ${contactShots.map((r) => `${r.s.id}(${r.visKills.length})`).join(" ")} | peak ${peak ? peak.s.id : "-"} | aftermath ${afterShots.map((r) => r.s.id).join(" ") || (nextHas ? "(next scene)" : "-")}`); }
  }
  if (massScene) lastMassScene = sc;
}

// ---------------------------------------------------------------- report
const all = [];
for (const r of results) for (const i of r.issues) all.push({ id: r.s.id, ...i });
for (const i of sceneIssues) all.push(i);
all.sort((a, b) => (order[a.id] ?? 0) - (order[b.id] ?? 0) || (a.t ?? 0) - (b.t ?? 0));
if (VERB) for (const r of results) console.log(`  ${r.s.id} · ${fmt(r.s.start)} · ${r.dur.toFixed(1)}s ${r.lv}${r.mass ? " MASS" : ""}${r.s._after ? " after" : ""} · beats ${r.nBeats}${r.density ? ` (${r.density.rate.toFixed(2)}/s, low ${r.density.low.toFixed(1)} s)` : ""} · kills ${r.deaths.length} (${r.visKills.length} readable) · hero ${r.heroIn ? Math.round(100 * r.heroMax) + " %" : "-"} · bodies ${r.bodies0}→${r.bodies1}${r.grid ? ` · grid n${r.grid.n} dom ${Math.round(100 * r.grid.dom)} % horiz ${Math.round(100 * r.grid.horiz)} % same ${Math.round(100 * r.grid.same)} % CE ${r.grid.ce.toFixed(2)} straight ${Math.round(100 * r.grid.straight)} % cv ${r.grid.cv.toFixed(2)} touch ${Math.round(100 * r.grid.touch)} %` : ""}${r.fog && r.fog.min < 0.9 ? ` · fog min ${Math.round(100 * r.fog.min)} %` : ""}`);
for (const i of all) console.log(`${i.id} · ${fmt(i.vt)} · ${i.k} ${i.msg}`);
const count = {}; for (const i of all) count[i.k] = (count[i.k] || 0) + 1;
console.log(all.length ? `\n${all.length} action-detail problem(s) in ${results.length} shots · ` + Object.entries(count).map(([k, v]) => `${k} ${v}`).join(" · ") : `action detail clean (${results.length} shots)`);
if (VERB) console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
if (args.json) fs.writeFileSync(path.resolve(String(args.json)), JSON.stringify({ counts: count, problems: all, shots: results.map((r) => ({ id: r.s.id, start: r.s.start, dur: r.dur, level: r.lv, mass: r.mass, beats: r.nBeats, density: r.density, kills: r.deaths.length, readableKills: r.visKills.length, heroMax: r.heroMax, bodies: [r.bodies0, r.bodies1], grid: r.grid, fog: r.fog })) }, null, 1));
process.exit(all.length && !args.report ? 1 : 0);
