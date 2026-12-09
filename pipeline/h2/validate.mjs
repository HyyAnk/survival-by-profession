// H2 — validate stage shots without a browser: runs rig.js + stage.js on a tiny fake DOM, renders every shot
// at several times and reports errors and staging warnings.
//   node pipeline/h2/validate.mjs <episode dir> [--file h2/parts/p03.json] [--shots a,b] [--verbose]
// Prints only errors, warnings and the summary (keeps planner agents' context small); --verbose adds one "ok" line per shot.
// Shots with a strike / combo also run reach-check.mjs (misses = warnings; --noreach skips it).
// Exit 1 when any shot throws, draws NaN (checked on 5 of the renders) or has a non-polygon `region` (H2-E036, 2026-11-16). Warnings: unknown plate/meta, feet outside the plate's walk area, an actor out of
// the camera frame for most of the shot, times past the shot end.
// H2-E029 CQB kit: prop2 must be a prop and never shares hand 0 with a `prop: { hand: 0 }` (error); arm0 / arm1 name known poses;
// draw_knives / draw_pistol need the body items knife_sheaths / holster; drag / throw_over / tumble / gunfire turn:false sanity.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, readJson, parseArgs } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { slowPlan } from "./slowmo.mjs"; // motion 28 slow motion
import { expandTakes, collapseTakes } from "./takes.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots = args.file ? expandTakes(readJson(path.resolve(dir, args.file)).shots, byId).map((s) => ({ ...byId[s.id], ...s })) : plan.shots;
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
shots = collapseTakes(shots.filter((s) => s.stage));

class E {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.parentNode = null; this.style = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  removeAttribute(k) { delete this.attrs[k]; } // perspective trains (pjDraw) and the H2-E016 v04 derail use it
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); const i = this.children.indexOf(ref); c.parentNode = this; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  get firstChild() { return this.children[0] || null; }
  set textContent(v) { this._text = v; }
  get textContent() { return this._text; }
  querySelector(sel) { const cls = sel.replace(/^\./, ""); const st = [...this.children]; while (st.length) { const n = st.shift(); if ((n.attrs.class || "").split(/\s+/).includes(cls)) return n; st.push(...n.children); } return null; }
}
const roots = {};
const ctx = { window: {}, document: { createElementNS: (ns, t) => new E(t), createElement: (t) => new E(t), querySelector: (s) => roots[s] }, console, Math, JSON };
ctx.window = ctx;
vm.createContext(ctx);
ctx.H2_DATA = {
  cast: readJson(path.join(dir, "h2", "cast.json")),
  world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)),
  plates: loadPlatesMeta(dir),
  env: null,
};
for (const f of ["rig.js", "stage.js"]) vm.runInContext(fs.readFileSync(path.join(CHANNEL_DIR, "h2", f), "utf8"), ctx, { filename: f });
const { H2Stage } = ctx;
const metas = ctx.H2_DATA.plates;
let errors = 0, warns = 0;
const W = (id, m) => { warns++; console.log(`  ! ${id}: ${m}`); };
const frames = [];
const roofCollapseByScene = new Map();
const splitBase = (id) => { const m = /^(.+)_(\d+)$/.exec(String(id || "")); return m ? [m[1], +m[2]] : null; };
const isDeadKey = (st, k) => {
  const a = (st.actors || []).find((x) => (x.key || String(x.who || "").split("@")[0]) === k);
  return !!(a && (/^z_|@dead\b|zombie/.test(a.who || "") || a.turned === true || (a.do || []).some((q) => q && q.turned === true)));
};
const isZombieActor = (a, castChars, atT) => {
  if (!a) return false;
  const baseWho = String(a.who || "").split("@")[0];
  if (baseWho === "dead" || /^(zd_|z_)|@dead\b|zombie/.test(a.who || "") || (castChars[baseWho] && castChars[baseWho].kind === "zombie") || a.turned === true) return true;
  if (atT != null && typeof atT === "number") return (a.do || []).some((r) => r && r.turned === true && typeof r.t === "number" && r.t <= atT);
  return false;
};
const ZOMBIE_BAD_POSE = /^(kick|front_kick|roundhouse|side_kick|back_kick|high_kick|push_kick|sweep_kick|lie_back_kick|stomp_head|stamp|stamp_up|knee_strike|hk_.*kick.*|jab|cross|hook|uppercut|lunge_punch|elbow_strike|palm_strike|parry|guard|block_high|block_mid|block_low|sanchin_.*|salute|bow_salute|horse_stance|breakfall_.*)(_load|_wind)?$|^(pole_|staff_|bar_|bat_|sledge_|blade_|knife_|sword_|point_|spike_|stand_|butt_|gun_club|ext_|shield_bash|bayo_)/;
// first `NaN` in any drawn attribute under a node (also used by nan-scan.mjs's idea, here on validate's own renders)
function findNaN(n, t) { const st = [n]; while (st.length) { const e = st.pop(); for (const [k, v] of Object.entries(e.attrs || {})) if (/NaN/.test(v)) return `t=${t.toFixed(2)} <${e.tagName}${e.attrs.class ? ` .${e.attrs.class}` : ""}> ${k}="${String(v).slice(0, 50)}"`;
  if (e.style && typeof e.style.transform === "string" && /NaN/.test(e.style.transform)) return `t=${t.toFixed(2)} <${e.tagName}> transform ${e.style.transform.slice(0, 50)}`; st.push(...(e.children || [])); } return null; }
for (const s of shots) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
  const st = s.stage;
  // H2-E017: "6.4%3" (a % time glued to an offset) is not a number for the engine → NaN transforms in the render
  const badT = [...new Set(JSON.stringify(st).match(/"-?[\d.]+%[^"]+"/g) || [])];
  if (badT.length) { errors++; console.log(`ERROR ${s.id}: time strings ${badT.join(", ")} — a % time must be the whole value ("63.1%"); convert % + seconds to one %`); }
  if (!fs.existsSync(path.join(dir, "h2", "plates", `${st.plate}.jpg`))) W(s.id, `plate "${st.plate}" has no image yet`);
  if (st.focus) W(s.id, "stage.focus (focus pull) was removed from the engine (owner 2026-11-22) — ignored; delete it");
  if (st.slowmo) { // motion 28: slow motion — the stage clock ends `lag` s before the shot; steps written after that never play
    if (st.time) W(s.id, "slowmo is ignored on a shot that already has stage.time (cold open / recap copy)");
    else {
      for (const raw of (Array.isArray(st.slowmo) ? st.slowmo : [st.slowmo])) if (raw && raw.curve && !["whip", "dash", "blitz", "impact", "launch"].includes(raw.curve)) W(s.id, `slowmo unknown curve "${raw.curve}" (use whip / dash / blitz / impact / launch)`);
      const P = slowPlan(st.slowmo), end = dur - P.lag;
      if (P.dropped.length) W(s.id, `slowmo window at ${P.dropped.map((q) => q.at).join(", ")} overlaps the one before — dropped`);
      const late = []; (function walk(v) { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") { if (typeof v.t === "number" && v.t > end + 0.05) late.push(v.t); Object.values(v).forEach(walk); } })([st.actors, st.crowd]);
      if (late.length) W(s.id, `slowmo eats ${P.lag.toFixed(2)} s: the stage clock ends at ${end.toFixed(2)} — steps at ${[...new Set(late)].slice(0, 4).join(", ")} never play (move them earlier or shorten the slow stretch)`); } }
  const meta = metas[st.plate];
  if (!meta) W(s.id, `plate "${st.plate}" has no entry in plates_meta.json`);
  // motion 28 parallax field check (2026-11-27): accept boolean | number (0..1.5) | { gain?, focus?, force? } on shot or plate
  const chkPlx = (v, who) => {
    if (v === undefined || typeof v === "boolean") return;
    if (typeof v === "number") { if (!Number.isFinite(v) || v < 0 || v > 1.5) W(s.id, `${who}.parallax gain ${v} out of range (0..1.5)`); return; }
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const bad = Object.keys(v).filter((k) => !["gain", "focus", "force"].includes(k));
      if (bad.length) W(s.id, `${who}.parallax unknown key(s) ${bad.join(", ")} (use gain / focus / force)`);
      if (v.gain !== undefined && (!Number.isFinite(v.gain) || v.gain < 0 || v.gain > 1.5)) W(s.id, `${who}.parallax.gain ${v.gain} out of range (0..1.5)`);
      if (v.focus !== undefined && !Number.isFinite(v.focus)) W(s.id, `${who}.parallax.focus must be a y number`);
      return;
    }
    W(s.id, `${who}.parallax must be boolean, gain number, or { gain?, focus?, force? }`);
  };
  chkPlx(st.parallax, "stage");
  if (meta) chkPlx(meta.parallax, `plates_meta["${st.plate}"]`);
  // 2026-12-07 E044 polish gates: ROOF_RECOLLAPSE, ZOMBIE_DOOR_OP, SPLIT_REPLAY, EXPR_TONE
  for (const o of st.objects || []) {
    if (o.type === "roof_fold" && (o.v_fold || (o.slabs && o.slabs.length)) && !o.settled && (o.at ?? 9999) < dur) {
      const prevRoof = roofCollapseByScene.get(s.scene);
      if (prevRoof) { errors++; console.log(`ERROR ${s.id}: ROOF_RECOLLAPSE — scene ${s.scene} already collapsed a roof_fold in ${prevRoof}; set settled: true on post-collapse shots`); }
      else roofCollapseByScene.set(s.scene, s.id);
    }
    if (["hand_wheel", "hinge", "rolldoor", "slidedoor", "lock"].includes(o.type)) {
      const ops = [o.by, o.jamBar && o.jamBar.by].filter(Boolean);
      for (const op of ops) if (isDeadKey(st, op)) { errors++; console.log(`ERROR ${s.id}: ZOMBIE_DOOR_OP — dead/turned actor "${op}" cannot operate ${o.type}`); }
    }
  }
  {
    const doorIds = new Set((st.objects || []).filter((o) => ["hand_wheel", "hinge", "rolldoor", "slidedoor", "lock"].includes(o.type) && o.id).map((o) => o.id));
    for (const a of st.actors || []) {
      const ak = a.key || String(a.who || "").split("@")[0];
      if (!isDeadKey(st, ak)) continue;
      for (const q of a.do || []) {
        if (q && (q.lock || (q.grip && typeof q.grip === "object" && doorIds.has(q.grip.obj)))) {
          errors++; console.log(`ERROR ${s.id}: ZOMBIE_DOOR_OP — dead/turned actor "${ak}" cannot grip/lock door or wheel`);
        }
      }
    }
  }
  {
    const castChars = (ctx.H2_DATA.cast && ctx.H2_DATA.cast.characters) || {};
    const effMotion = Math.max((ctx.H2_DATA.cast && ctx.H2_DATA.cast.motion) || 1, st.motion || 0);
    for (const a of st.actors || []) {
      const ak = a.key || String(a.who || "").split("@")[0];
      const chkZPose = (poseVal, t, kindLabel) => {
        const p = typeof poseVal === "string" ? poseVal : poseVal && typeof poseVal.base === "string" ? poseVal.base : null;
        if (!p || !isZombieActor(a, castChars, t)) return;
        const b = p.split("~")[0];
        if (ZOMBIE_BAD_POSE.test(b)) {
          errors++;
          console.log(`ERROR ${s.id}: ZOMBIE_MARTIAL — zombie "${ak}" cannot use human martial/weapon pose "${p}" (${kindLabel}; zombies only lunge/claw/grapple/bite)`);
        } else if (kindLabel === "strike" && b === "auto" && effMotion < 57 && !st.zombieAttacks) {
          errors++;
          console.log(`ERROR ${s.id}: ZOMBIE_MARTIAL — zombie "${ak}" uses strike pose "auto" at motion ${effMotion} (< 57 falls back to boot kicks); use z_claw_high / z_claw_swipe / lunge / z_lunge_low or motion >= 57`);
        }
      };
      chkZPose(a.pose, 0, "pose");
      for (const q of a.do || []) {
        if (!q) continue;
        chkZPose(q.pose, q.t, "pose");
        if (q.strike) chkZPose(q.strike.pose, q.t, "strike");
        if (q.combo && Array.isArray(q.combo.hits)) {
          for (const h of q.combo.hits) chkZPose(typeof h === "string" ? h : h && h.pose, q.t, "strike");
        }
      }
    }
  }
  {
    const idxNow = shots.indexOf(s);
    const prev = idxNow > 0 ? shots[idxNow - 1] : null;
    const sb0 = prev && splitBase(prev.id), sb1 = splitBase(s.id);
    if (prev && sb0 && sb1 && sb0[0] === sb1[0] && sb1[1] === sb0[1] + 1 && prev.stage?.plate === st.plate && !st.cut) {
      const pMap = new Map((prev.stage.actors || []).map((a) => [a.key || String(a.who || "").split("@")[0], a]));
      for (const a of st.actors || []) {
        const ak = a.key || String(a.who || "").split("@")[0], pa = pMap.get(ak);
        if (!pa) continue;
        const g0 = (pa.do || []).find((q) => q && q.go && Array.isArray(q.go.to));
        const g1 = (a.do || []).find((q) => q && q.go && Array.isArray(q.go.to));
        if (g0 && g1 && Math.hypot(g0.go.to[0] - g1.go.to[0], g0.go.to[1] - g1.go.to[1]) < 4 && Math.hypot((a.x ?? 0) - g1.go.to[0], (a.y ?? 0) - g1.go.to[1]) > 40 && Math.abs((g0.t ?? 0) - (g1.t ?? 0)) < 0.05) {
          W(s.id, `SPLIT_REPLAY — ${ak} repeats identical go to [${g1.go.to.join(",")}] from ${prev.id}`);
        }
        const k0 = (pa.do || []).find((q) => q && q.strike && q.strike.target);
        const k1 = (a.do || []).find((q) => q && q.strike && q.strike.target);
        if (k0 && k1 && k0.strike.target === k1.strike.target && k0.strike.pose === k1.strike.pose && Math.abs((k0.t ?? 0) - (k1.t ?? 0)) < 0.05) {
          W(s.id, `SPLIT_REPLAY — ${ak} repeats identical strike on ${k1.strike.target} from ${prev.id}`);
        }
      }
    }
    if ((s.tags || []).some((t) => t === "FIGHT" || t === "DANGER") && !st.exprOk) {
      for (const a of st.actors || []) {
        const ak = a.key || String(a.who || "").split("@")[0];
        if (isDeadKey(st, ak)) continue;
        const badExpr = [a.expr, ...(a.do || []).map((q) => q && q.expr)].find((e) => /^(happy|smile|laugh)$/.test(String(e || "")));
        if (badExpr) W(s.id, `EXPR_TONE — living actor "${ak}" has expr "${badExpr}" during FIGHT/DANGER shot`);
      }
    }
  }
  // owner 2026-10-21: a door that moves is the plate's painted door, measured once in plates_meta doors (never a guessed box)
  for (const o of st.objects || []) if (o.type === "slidedoor" && !(o.door && meta && meta.doors && meta.doors[o.door] && meta.doors[o.door].kind === "slide")) W(s.id, `slidedoor needs "door" = a plates_meta["${st.plate}"].doors entry of kind "slide" (quad, dir, travel?)`);
  // H2-E022: fighter variants, the tow link, cable cars
  for (const o of st.objects || []) {
    if (o.type === "vehicle" && o.kind === "fighter" && o.variant && !["fighter", "trainer", "queen"].includes(o.variant)) W(s.id, `fighter ${o.id || ""}: variant "${o.variant}" — use fighter / trainer / queen`);
    if (o.type === "vehicle" && o.tow && !(st.objects || []).some((q) => q.id === o.tow && (q.kind === "tug" || (o.kind === "cattle_trailer" && (q.type === "tractor" || q.type === "vehicle"))))) W(s.id, `vehicle ${o.id || ""}: tow "${o.tow}" is not a tug in this shot`);
    if (o.type === "cablecar" && !(Array.isArray(o.cable) && o.cable.length === 2)) W(s.id, `cablecar ${o.id || ""}: cable = [[x0, y0], [x1, y1]]`);
    if (o.type === "missile" && !(o.from && o.to)) W(s.id, "missile needs from: [x, y] and to: [x, y]");
  }
  for (const a of st.actors || []) {
    const cc = typeof a.ride === "string" && (st.objects || []).find((q) => q.type === "cablecar" && q.id === a.ride);
    if (cc && a.seat && !["in", "in2", "door"].includes(a.seat)) W(s.id, `${a.who} rides cablecar ${a.ride}: seat "${a.seat}" — use in / in2 / door`);
    const fv = typeof a.ride === "string" && (st.objects || []).find((q) => q.type === "vehicle" && q.kind === "fighter" && q.id === a.ride);
    if (fv && a.seat) { const ok = fv.variant === "trainer" ? ["front", "back"] : ["pilot"]; if (!ok.includes(a.seat)) W(s.id, `${a.who} rides a ${fv.variant || "fighter"}: seat "${a.seat}" — use ${ok.join(" / ")}`); }
  }
  // H2-E036 (2026-11-16, sh_s4_014): every `region` the engine reads is a POLYGON [[x, y], …] (mullions, plate_fade, plate_patch,
  // twin plates, plate_motion …); a 4-number box drew NaN. Any object (or nested field) with a non-polygon region = ERROR
  { const bad = []; const walkR = (v, trail) => { if (!v || typeof v !== "object") return; if (Array.isArray(v)) { v.forEach((x, i) => walkR(x, `${trail}[${i}]`)); return; }
      for (const [k, x] of Object.entries(v)) { if (k === "region" && !(Array.isArray(x) && x.length >= 3 && x.every((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(+p[0]) && Number.isFinite(+p[1])))) bad.push(`${trail}.region = ${JSON.stringify(x).slice(0, 40)}`); else walkR(x, `${trail}.${k}`); } };
    (st.objects || []).forEach((o, i) => walkR(o, `objects[${i}]${o && o.type ? ` (${o.type})` : ""}`));
    for (const b of bad) { errors++; console.log(`ERROR ${s.id}: ${b} — region must be a polygon [[x, y], [x, y], [x, y], …] (a box [x0, y0, x1, y1] draws NaN)`); } }
  for (const o of st.objects || []) if ((o.type === "rolldoor" || o.type === "hinge") && !o.door) W(s.id, `${o.type} without "door": measure the painted door into plates_meta["${st.plate}"].doors (plate_zoom.py) and name it`);
  for (const o of st.objects || []) if (!H2Stage.OBJ[o.type]) W(s.id, `unknown object type "${o.type}"`);
  // in-car scenes (2026-11-23): car_cabin / plate_scroll fields, the cabin's seats, one rider per seat
  for (const o of st.objects || []) {
    const OB = H2Stage.OBJ[o.type];
    if (OB && OB.keys) for (const k of Object.keys(o)) if (!OB.keys.includes(k) && !k.startsWith("_")) W(s.id, `${o.type} ${o.id || ""}: unknown field "${k}" (guide/car-interior.md)`);
    if (o.type === "car_cabin" && o.view && !["side", "front", "rear"].includes(o.view)) W(s.id, `car_cabin ${o.id || ""}: view "${o.view}" — use side / front / rear`);
    if (o.type === "car_cabin") { const taken = {}, SEATS = OB.seatsFor ? OB.seatsFor(o) : OB.seats; if (o.body && o.body !== "truck") W(s.id, `car_cabin ${o.id || ""}: body "${o.body}" — use "truck" (or none = the saloon)`); for (const a of st.actors || []) if (a.ride === o.id) { const sk = a.seat || "driver"; if (!SEATS.includes(sk)) W(s.id, `${a.who} rides car_cabin ${o.id}: seat "${sk}" — use ${SEATS.join(" / ")}`); else if (taken[sk] && !(a.rideOn || taken[sk].rideOn)) W(s.id, `car_cabin ${o.id}: ${taken[sk].who} and ${a.who} both sit in "${sk}"`); taken[sk] = a; } }
  }
  // archery pass 2026-11-23: a crossbow shot needs a loaded crossbow (a `span` step between two shots; a prop with `empty` starts unloaded);
  // a bow shot needs ≈ 1.5 s from the last (the nock) unless quick / nock: false; pull_arrow names its body
  for (const a of st.actors || []) {
    const steps = (a.do || []).filter((q) => typeof q.t === "number").sort((p, q) => p.t - q.t);
    let pr = typeof a.prop === "string" ? { type: a.prop } : a.prop || null, loaded = !(pr && pr.empty), lastBow = null;
    for (const q of steps) {
      if (q.prop !== undefined) { pr = typeof q.prop === "string" ? { type: q.prop } : q.prop; if (pr && pr.type === "crossbow" && !pr.empty) loaded = true; }
      if (q.span) loaded = true;
      if (q.shoot && pr && pr.type === "crossbow") { if (!loaded) W(s.id, `${a.who} t ${q.t}: crossbow shot with no bolt on — span it first (step span, guide/archery.md)`); loaded = false; }
      else if (q.shoot && pr && /bow$/.test(pr.type)) { const K = q.shoot; if (lastBow != null && K.nock !== false && q.t - lastBow < (K.quick ? 0.9 : 1.4)) W(s.id, `${a.who} t ${q.t}: bow shot ${(q.t - lastBow).toFixed(2)} s after the last — the nock needs ≥ ${K.quick ? 0.9 : 1.4} s (quick: true / nock: false)`); lastBow = q.t; }
      if (q.pull_arrow && !(q.pull_arrow.target && (st.actors || []).some((b) => (b.key || String(b.who).split("@")[0]) === q.pull_arrow.target))) W(s.id, `${a.who} t ${q.t}: pull_arrow needs target: <the body's key>`);
    }
  }
  // animals pass 1 (2026-11-23): bite / bark_at name a figure of the shot; ride / mount name an animal of the shot
  { const keys = new Set((st.actors || []).map((b) => b.key || String(b.who).split("@")[0])), animal = (k) => (st.actors || []).some((b) => (b.key || String(b.who).split("@")[0]) === k && (/^animal:/.test(b.who || "") || (((ctx.H2_DATA.cast || {}).characters || {})[String(b.who).split("@")[0]] || {}).kind === "animal"));
    for (const a of st.actors || []) {
      for (const q of a.do || []) {
        if (q.bite && !keys.has(q.bite.target)) W(s.id, `${a.key || a.who} t ${q.t}: bite target "${q.bite.target}" is not in the shot`);
        if (q.bark_at && q.bark_at.target && !keys.has(q.bark_at.target)) W(s.id, `${a.key || a.who} t ${q.t}: bark_at target "${q.bark_at.target}" is not in the shot`);
        if (q.mount && q.mount !== true && q.mount.horse && !animal(q.mount.horse)) W(s.id, `${a.key || a.who} t ${q.t}: mount horse "${q.mount.horse}" is not an animal of the shot`);
      }
      if (typeof a.ride === "string" && keys.has(a.ride) && !animal(a.ride) && !(st.objects || []).some((o) => o.id === a.ride)) W(s.id, `${a.key || a.who}: ride "${a.ride}" is an actor that is not an animal`);
    } }
  // H2-E018: crowd go.spread is a FACTOR on the members' offsets (default 0.6), not px — 60 flings the crowd off the plate
  for (const c of st.crowd || []) for (const g of [c.go, ...(c.phases || []).map((p) => p.go)]) if (g && typeof g.spread === "number" && g.spread > 2) W(s.id, `crowd go.spread ${g.spread}: it is a factor (0.6 default, ≤ 1.5), not px — the members fly off the plate`);
  // motion 19b (crowd laser cut + remains): kill-wave `lcut` / `by`, crowd `remains` / `cut`, actor `cut` (guide/fights-combat.md "Crowds and remains (19b)")
  { const LC = ["waist", "diag", "neck", "chest", "arm0", "arm1"], KL = ["waist", "diag", "neck", "chest"], m19 = (ctx.H2_DATA.cast.motion || 1) >= 19 || (st.motion || 0) >= 19, akeys = new Set((st.actors || []).map((a) => a.key || (a.who || "").split("@")[0]));
    for (const [ci, c] of (st.crowd || []).entries()) {
      for (const Wv of c.kill ? [].concat(c.kill) : []) { if (!Wv) continue;
        if (Wv.lcut !== undefined && Wv.lcut !== true && Wv.lcut !== false && ![].concat(Wv.lcut).every((v) => KL.includes(v))) W(s.id, `crowd ${c.id ?? ci}: kill lcut "${JSON.stringify(Wv.lcut)}" is not a kill cut (true | false | waist | diag | neck | chest | [kinds])`);
        if (Wv.by != null && !akeys.has(Wv.by)) W(s.id, `crowd ${c.id ?? ci}: kill by "${Wv.by}" is not an actor in this shot`);
        if ((Wv.lcut || Wv.by != null) && !m19) W(s.id, `crowd ${c.id ?? ci}: kill lcut / by need motion 19 (cast.json motion or stage.motion) — ignored here`); }
      const rm = c.remains != null && c.remains !== false ? c.remains : c.cut != null && c.cut !== false ? c.cut : null;
      if (rm != null) {
        const ok = rm === true || rm === "laser" || rm === "mix" || LC.includes(rm) || (Array.isArray(rm) && rm.every((v) => LC.includes(v) || v === "whole")) || (rm && typeof rm === "object" && !Array.isArray(rm) && Object.keys(rm).every((k) => ["whole", "kinds", "smoulder"].includes(k)) && (!rm.kinds || rm.kinds.every((v) => LC.includes(v))));
        if (!ok) W(s.id, `crowd ${c.id ?? ci}: remains / cut ${JSON.stringify(rm)} is not valid ("laser" | true | "mix" | a cut kind | [kinds / "whole"] | { whole, kinds, smoulder })`);
        if (!m19) W(s.id, `crowd ${c.id ?? ci}: remains / cut need motion 19 — ignored here`);
        const dead = (c.behavior === "lie" && !(c.phases || []).some((p) => p.behavior && p.behavior !== "lie")) || [].concat(c.kill || []).some((k) => k && (k.at ?? 0) < 0);
        if (!dead) W(s.id, `crowd ${c.id ?? ci}: remains / cut act only on members dead from t 0 (a "lie" crowd or a kill wave at < 0)`); } }
    for (const a of st.actors || []) { const d0 = (a.do || []).find((q) => q.down && q.t <= 0.01), k0 = a.cut !== undefined ? a.cut : d0 && typeof d0.down === "object" ? d0.down.cut : undefined; if (k0 == null || k0 === false) continue;
      const who = a.key || a.who;
      if (!(LC.includes(k0) || k0 === "auto" || k0 === "mix" || k0 === true)) W(s.id, `${who}: cut "${k0}" is not a cut (waist | diag | neck | chest | arm0 | arm1 | auto)`);
      if (!d0 && !/^(rest_|lie)/.test(typeof a.pose === "string" ? a.pose : "")) W(s.id, `${who}: cut needs a body dead from t 0 (down at t 0 with dur 0, or a rest_ / lie pose) — ignored`);
      if (!m19) W(s.id, `${who}: cut needs motion 19 — ignored here`); } }
  // H2-E018 rev (owner 2026-11-03): rounds fired with the dead on stage must go AT them (gunfire target / targets / tracer point)
  const deadOn = (st.actors || []).some((a) => /^dead|zombie/.test(a.who || "")) || (st.crowd || []).some((c) => c.kind === "zombie");
  for (const o of st.objects || []) if (o.type === "gunfire" && o.actor && deadOn && o.target == null && !o.targets && !Array.isArray(o.tracer)) W(s.id, `gunfire by ${o.actor} has no target while the dead are on stage — give it target / targets (guide/fights-combat.md "Aimed gunfire") so the bore and the rounds go at them`);
  // H2-E011 trains + flood: known fields, kinds, seats (typos would silently do nothing)
  const TRAIN_KEYS = new Set(["type", "id", "kind", "view", "x", "y", "s", "face", "cars", "color", "band", "roof", "doorColor", "panel", "stripe", "lower", "moves", "head", "glare", "beam", "beamLen", "dim", "lights", "cab_lights", "dead", "deadCars", "deadFace", "seen", "doors", "tail", "run", "horn", "rails", "glass", "winY", "seed", "z", "at", "until", "on", "lead", "layer", "track", "pos", "side", "focal", "trackLen", "slices"]);
  ["plough", "chevrons", "cabDoor", "brakes", "brakeFrom", "derail"].forEach((k) => TRAIN_KEYS.add(k)); // H2-E016 v04: shunter / stone_wagons
  ["consist", "locoColor", "glass", "cabWin", "faces", "packed", "bulge", "burst", "burstCars", "poses", "tilt", "jerk", "open", "cargo", "colors", "loco", "wagon", "wrecked", "alarm", "alarmRate", "alarmR", "coupled", "seed"].forEach((k) => TRAIN_KEYS.add(k)); // H2-E025: evac / containers / wreck
  const FLOOD_KEYS = new Set(["type", "color", "alpha", "at", "dur", "off", "out", "keys", "from", "r", "edge", "front", "until", "on", "lead"]);
  const trains = {};
  for (const o of st.objects || []) {
    if (o.type === "flood") for (const k of Object.keys(o)) if (!FLOOD_KEYS.has(k)) W(s.id, `flood: unknown field "${k}"`);
    if (o.type !== "train") continue;
    if (o.id) trains[o.id] = o;
    for (const k of Object.keys(o)) if (!TRAIN_KEYS.has(k)) W(s.id, `train ${o.id || ""}: unknown field "${k}"`);
    if (o.kind && !H2Stage.TRAIN[o.kind]) W(s.id, `train ${o.id || ""}: unknown kind "${o.kind}" (${Object.keys(H2Stage.TRAIN).join(", ")})`);
    if (o.view && o.view !== "side" && o.view !== "front") W(s.id, `train ${o.id || ""}: view must be "side" or "front"`);
    if (o.track) {
      if (!Array.isArray(o.track) || o.track.length < 2 || o.track.some((p) => !Array.isArray(p) || p.length < 3 || !(p[2] > 0))) W(s.id, `train ${o.id || ""}: track = [[x, y, s], [x, y, s], …] (at least two points, s > 0)`);
      if (o.view === "front") W(s.id, `train ${o.id || ""}: "track" (perspective) ignores view "front"`);
      for (const m of o.moves || []) if (typeof m.to !== "number") W(s.id, `train ${o.id || ""}: with "track", a move's "to" is a position along the track (0 near … 1 far), not [x, y]`);
    } else {
      if (o.x == null || o.y == null) W(s.id, `train ${o.id || ""}: needs x, y (rail top) — or "track" for a perspective train`);
      for (const m of o.moves || []) if (!Array.isArray(m.to)) W(s.id, `train ${o.id || ""}: a move's "to" must be [x, y]`);
    }
    if (o.side && o.side !== "left" && o.side !== "right") W(s.id, `train ${o.id || ""}: side must be "left" or "right"`);
    const K = H2Stage.TRAIN[o.kind || "diesel"] || {}, n = Math.max(1, Math.round(o.cars ?? K.cars ?? 1));
    for (const D of o.doors || []) {
      const c = D.car ?? 1;
      const nn = K.e25 && o.kind === "evac" ? n + 1 : n; // H2-E025 evac: car 1 = the loco, then the carriages
      if (c !== "all" && (typeof c !== "number" || c === 0 || Math.abs(c) > nn)) W(s.id, `train ${o.id || ""}: doors car ${JSON.stringify(c)} — cars are 1…${nn} (−1 = last, "all")`);
      if (K.allLoco && !K.e25) W(s.id, `train ${o.id || ""}: a ${o.kind} has no passenger doors`);
      if (!Array.isArray(D.open)) W(s.id, `train ${o.id || ""}: doors need open: [[t, 0..1], …]`);
    }
  }
  for (const a of st.actors || []) {
    if (typeof a.ride !== "string" || !trains[a.ride]) continue;
    const o = trains[a.ride], e25 = (H2Stage.TRAIN[o.kind] || {}).e25, ok = e25 ? ["cab", "window", "cab_door", "door"] : o.view === "front" && !o.track ? ["cab", "cab2"] : o.track ? ["cab", "cab2", "door"] : ["cab", "rear_cab", "door"];
    if (a.seat && !ok.includes(a.seat) && !(e25 && /^door:-?\d+$/.test(a.seat))) W(s.id, `${a.who} rides train ${a.ride}: seat "${a.seat}" — use ${ok.join(" / ")}`);
  }
  // H2-E014 rev 3 (owner 2026-10-26): pours, blackouts and phone screens done the real way
  const CONT = /^(jug|teapot|kettle|bottle_water|steel_bottle|mug|cup|water_can|jerry_can|bucket)$/;
  const holders = (st.actors || []).filter((a) => a.prop && CONT.test(a.prop.type || a.prop));
  for (const o of st.objects || []) {
    if (o.type === "water" && holders.length) W(s.id, `water stream next to ${holders.map((a) => a.who).join(", ")} holding a container — use pour { actor, into | to } so the container tips and the stream leaves its spout (a tap / tarp / pipe: pour { from })`);
    if (o.type === "pour" && o.from && o.into != null) { const R = (st.objects || [])[o.into]; if (R && Math.abs((R.x ?? 0) - o.from[0]) > 14) W(s.id, `pour from a fixed source at x ${o.from[0]}: the receiver (object ${o.into}, x ${R.x}) is not under it — water falls straight down`); }
    if (o.type === "pour" && !o.from && !o.actor) W(s.id, "pour needs actor (a held container) or from (a tap)");
    if (o.type === "shape" && /^#0[0-9a-f]{5}$/i.test(o.fill || "") && [o.alpha, ...(o.keys || []).map((k) => k[1] && k[1].alpha)].some((v) => v != null && v > 0.15 && v < 0.88)) W(s.id, "a dark shape faded over the plate looks like a fake blackout — draw the lights-off twin plate and use plate_fade");
    if (o.type === "shape" && /^#1[0-9a-f]{5}$/i.test(o.fill || "") && /Q/.test(o.d || "") && (st.actors || []).some((a) => JSON.stringify(a).includes('"phone"'))) W(s.id, 'a phone drawn from shapes — use phone_ui (chat, or app: "weather" | "alarm")');
    if (o.type === "plate_fade" && !o.plate) W(s.id, "plate_fade needs plate (the lights-off twin)");
    // H2-E039 sh_s3_044 (backlog 2026-11-25): a shape without `d` draws d="undefined" (console errors, `hyperframes check` fails)
    if (o.type === "shape" && (typeof o.d !== "string" || !/^\s*[Mm]/.test(o.d))) { errors++; console.log(`ERROR ${s.id}: shape object without a path — give it \`d\` (an SVG path starting with M), e.g. "M100,100 L200,100 Z"`); }
  }
  // H2-E013: road vehicles — a known kind, and riders on a seat that kind has (a typo would put them in the default seat)
  const vehicles = {};
  for (const o of st.objects || []) if (o.type === "vehicle") { if (o.id) vehicles[o.id] = o; if (o.kind && !H2Stage.VEH[o.kind]) W(s.id, `vehicle ${o.id || ""}: unknown kind "${o.kind}" (${Object.keys(H2Stage.VEH).join(", ")})`); }
  for (const a of st.actors || []) {
    const o = typeof a.ride === "string" && vehicles[a.ride], M = o && H2Stage.VEH[o.kind || "van"];
    if (M && a.seat && !M.seats[a.seat] && !(M.m24seats || []).includes(a.seat)) W(s.id, `${a.who} rides ${o.kind || "van"} ${a.ride}: seat "${a.seat}" — use ${Object.keys(M.seats).join(" / ")}`);
  }
  // H2-E029 CQB kit: two hands, two things; arm layers; the close-quarters steps
  {
    const H2 = ctx.H2, tyOf = (p) => (p == null ? null : typeof p === "string" ? p : p.type), keyOf = (a) => a.key || String(a.who).split("@")[0];
    const keys = new Set((st.actors || []).map(keyOf));
    // motion 33 (any level): a fitted / restyled variant "<blow>~d8 / ~u6 / ~s2" (chains too) is made by the stage on first use
    const known = (n) => !!H2.POSE[n] || (typeof n === "string" && n.includes("~") && !!H2.POSE[n.split("~")[0]] && n.split("~").slice(1).every((t) => /^([du]\d+|s[1-3])$/.test(t)));
    const poseOk = (p) => { const n = typeof p === "string" ? p : p && p.pose; return !n || typeof n === "object" || known(n); };
    for (const a of st.actors || []) {
      const who = keyOf(a);
      let p1 = a.prop ?? null, p2 = a.prop2 ?? null, both = false;
      for (const q of [a, ...(a.do || [])]) {
        if (q !== a && q.prop !== undefined) p1 = q.prop;
        if (q !== a && q.prop2 !== undefined) p2 = q.prop2;
        if (q.prop2 != null && !H2.PROPS[tyOf(q.prop2)]) { errors++; console.log(`ERROR ${s.id}: ${who} prop2 "${tyOf(q.prop2)}" is not a prop`); }
        if (p2 != null && p1 && typeof p1 === "object" && p1.hand === 0 && !both) { both = true; errors++; console.log(`ERROR ${s.id}: ${who} prop { hand: 0 } and prop2 at the same time — both in hand 0 (prop2 IS hand 0; give the other one to hand 1)`); }
        for (const k of ["arm0", "arm1"]) if (q[k] && !poseOk(q[k])) W(s.id, `${who}: ${k}: unknown pose "${typeof q[k] === "string" ? q[k] : q[k].pose}"`);
        // a strike's wind / recover pose that the engine lacks THROWS at render time ("H2 stage: unknown pose …", SP01 2026-11-20:
        // knee_clinch) — the check sampler can miss it, so it is an error here
        for (const k of ["wind", "recover"]) { const v = q.strike && q.strike[k]; if (typeof v === "string" && v !== "auto" && !known(v)) { errors++; console.log(`ERROR ${s.id}: ${who} strike.${k}: unknown pose "${v}"`); } }
        if (q.drag && !keys.has(q.drag.target)) W(s.id, `${who}: drag: target "${q.drag.target}" is not an actor in this shot`);
        if (q.drag && !q.drag.to) W(s.id, `${who}: drag needs to: [x, y] (where the dragger walks backward to)`);
        if (q.throw_over && !keys.has(q.throw_over.target)) W(s.id, `${who}: throw_over: target "${q.throw_over.target}" is not an actor in this shot`);
        if (q.throw_over && q.throw_over.rail == null) W(s.id, `${who}: throw_over needs rail: y | [x, y] (the rail top, stage px)`);
        if (q.haul && !keys.has(q.haul.by)) W(s.id, `${who}: haul: by "${q.haul.by}" is not an actor in this shot (the one whose hand hauls)`); // H2-E030 E
        if (q.haul && !Array.isArray(q.haul.to) && !Array.isArray(q.haul.toRel)) W(s.id, `${who}: haul needs to: [x, y] or toRel: [dx, dy] (where it lands, px from the hauler's feet)`);
        if (q.haul && q.haul.lifter && !keys.has(q.haul.lifter)) W(s.id, `${who}: haul: lifter "${q.haul.lifter}" is not an actor in this shot`);
        if (q.tumble && !Array.isArray(q.tumble.to) && !(q.tumble.rest != null ? q.tumble.rest !== false : (ctx.H2_DATA.cast.motion || 1) >= 11)) W(s.id, `${who}: tumble needs to: [x, y] (where the body's middle comes to rest) — or rest: "style" (rolls down its flight, H2-E033 pass 2F)`);
        if (q.strike && q.strike.hand != null && q.strike.hand !== 0 && q.strike.hand !== 1) W(s.id, `${who}: strike hand must be 0 (the lead hand) or 1 (the rear hand)`);
        // H2-SP01 pass C: the cleave's dead are actors of the shot (not the stroke's own target); a strike at a non-actor must name a drone
        if (q.strike && Array.isArray(q.strike.cleave)) { for (const k of q.strike.cleave) if (!keys.has(k)) W(s.id, `${who}: strike cleave: "${k}" is not an actor in this shot`); if (q.strike.cleave.includes(q.strike.target)) W(s.id, `${who}: strike cleave repeats its own target "${q.strike.target}" (cleave = the OTHER dead the stroke passes)`); if (q.strike.cleave.length > 3) W(s.id, `${who}: strike cleave: ${q.strike.cleave.length} more dead — a stroke takes two or three in all`); }
        // motion 19 (laser cut): strike `lcut` / `cleaveLcut` = one of the cut kinds (or false); it only acts at motion >= 19 with a laser_blade in hand
        if (q.strike) { const LC = ["waist", "diag", "neck", "chest", "arm0", "arm1"]; const bad = (v) => v !== undefined && v !== false && !LC.includes(v);
          if (bad(q.strike.lcut)) W(s.id, `${who}: strike lcut "${q.strike.lcut}" is not a cut (waist | diag | neck | chest | arm0 | arm1 | false)`);
          for (const v of [].concat(q.strike.cleaveLcut ?? [])) if (bad(v) || /^arm/.test(v || "")) W(s.id, `${who}: strike cleaveLcut "${v}" is not a kill cut (waist | diag | neck | chest)`);
          if (typeof q.strike.lcut === "string" && !((ctx.H2_DATA.cast.motion || 1) >= 19 || (st.motion || 0) >= 19)) W(s.id, `${who}: strike lcut needs motion 19 (cast.json motion or stage.motion) — ignored here`); }
        if (q.strike && typeof q.strike.target === "string" && !keys.has(q.strike.target) && !(st.objects || []).some((o) => o.id === q.strike.target || (o.type === "drone_swarm" && o.id && q.strike.target.startsWith(o.id)))) W(s.id, `${who}: strike target "${q.strike.target}" is neither an actor nor an object (a drone id) in this shot`);
        // motion 20 (carry): lift / set_down / support
        if (q !== a && (q.lift || q.set_down || q.support !== undefined)) {
          const k20 = q.lift ? "lift" : q.set_down ? "set_down" : "support", D20 = q[k20];
          if (!((ctx.H2_DATA.cast.motion || 1) >= 20 || (st.motion || 0) >= 20)) W(s.id, `${who}: ${k20} needs motion 20 (h2/cast.json motion or this shot's stage.motion: 20) — ignored below it`);
          if (D20 && !keys.has(D20.target)) W(s.id, `${who}: ${k20}: target "${D20 && D20.target}" is not an actor in this shot`);
          else if (D20 && D20.target === who) W(s.id, `${who}: ${k20}: the target is the actor itself`);
          const T20 = D20 && (st.actors || []).find((b) => keyOf(b) === D20.target);
          const goEnd = Math.max(0, ...(a.do || []).filter((g) => g.go && g.t < q.t).map((g) => g.t + (g.go.dur || 0)));
          if (D20 && (k20 === "set_down" || (k20 === "lift" && D20.dur !== 0)) && goEnd > q.t + 0.05) W(s.id, `${who}: ${k20} at ${q.t} s while a walk runs to ${goEnd.toFixed(2)} s — he would set to it walking (start it after the walk)`);
          if (k20 === "lift" && D20) {
            if (D20.carry && !["shoulder", "arms", "back", "hip"].includes(D20.carry)) W(s.id, `${who}: lift carry "${D20.carry}" — use shoulder / arms / back / hip (hip: motion ≥ 54)`);
            if (T20 && D20.dur !== 0) { let p20 = T20.pose || "stand", dn = false; for (const r of T20.do || []) { if (r.t > q.t) break; if (r.pose) p20 = r.pose; if (r.down !== undefined) dn = !!r.down; if (r.rise) dn = false; } const pn = typeof p20 === "string" ? p20 : String(p20.base || p20.legs || ""); const sank = (st.actors || []).some((h) => (h.do || []).some((r) => r.t < q.t && r.support && r.support.target === D20.target && r.support.weak)); if (!dn && !sank && !/^(lie|z_lie|sleep|rest_|sit|slump|kneel|hug_knees|quail|tuck|cower|draped)/.test(pn)) W(s.id, `${who}: lift: "${D20.target}" is in "${pn}" at ${q.t} s — a lift takes a body lying / sitting / slumped (support a standing one; lift dur 0 = already carried)`); }
          }
          if (k20 === "set_down" && D20) {
            if (D20.pose && !/^(lie_back|lie_side|sit_floor|sit_wall)$/.test(D20.pose)) W(s.id, `${who}: set_down pose "${D20.pose}" — use lie_back / lie_side / sit_floor / sit_wall`);
            const carried = (a.do || []).some((r) => r.t <= q.t && r.lift && r.lift.target === D20.target) || (T20 && (T20.do || []).some((r) => r.t <= q.t && r.on && r.on.actor === who));
            if (!carried) W(s.id, `${who}: set_down "${D20.target}" before any lift of it (a lift, lift dur 0, or its own on: { actor: "${who}" })`);
          }
          if (k20 === "support" && q.support === null && !(a.do || []).some((r) => r.t < q.t && r.support)) W(s.id, `${who}: support: null with no support before it`);
        }
      }
    }
    for (const o of st.objects || []) {
      if (o.type !== "gunfire" || o.turn !== false) continue;
      const A = (st.actors || []).find((a) => keyOf(a) === o.actor);
      if (!A) { W(s.id, `gunfire turn:false: actor "${o.actor}" is not in this shot`); continue; }
      const T = Math.min(...(o.shots || []).concat((o.bursts || []).map((b) => b[0])));
      let p1 = A.prop ?? null, p2 = A.prop2 ?? null;
      for (const q of A.do || []) { if (q.t > T) break; if (q.prop !== undefined) p1 = q.prop; if (q.prop2 !== undefined) p2 = q.prop2; if (q.draw_pistol) { const i = (q.draw_pistol === true ? 1 : q.draw_pistol.hand ?? 1); if (i) p1 = "pistol"; else p2 = "pistol"; } }
      const hand = o.hand ?? (H2.isGun(tyOf(p1)) ? 1 : H2.isGun(tyOf(p2)) ? 0 : null);
      if (hand == null || !H2.isGun(tyOf(hand ? p1 : p2))) W(s.id, `gunfire turn:false by ${o.actor}: no gun in ${o.hand != null ? "hand " + o.hand : "either hand"} at the first shot`);
    }
  }
  const root = new E("div"), cam = root.appendChild(new E("div")); cam.setAttribute("class", "h2cam");
  const svg = cam.appendChild(new E("svg")); svg.setAttribute("class", "h2svg");
  const tint = cam.appendChild(new E("div")); tint.setAttribute("class", "h2tint");
  const fl = root.appendChild(new E("div")); fl.setAttribute("class", "h2flash");
  try {
    const S = H2Stage.mountShot(root, { id: s.id, stage: st }, dur);
    S.dur = dur;
    // H2-E029 CQB kit: the draws need their body items
    for (const A of S.list) {
      const body = ((A.spec && A.spec.body) || []).map((b) => b.type), steps = (st.actors || []).find((a) => (a.key || String(a.who).split("@")[0]) === A.key)?.do || [];
      if (steps.some((q) => q.draw_knives || q.sheathe_knives || q.draw_kunai) && !body.includes("knife_sheaths") && !body.includes("kunai_belt")) W(s.id, `${A.key} draws / sheathes knives but wears no body knife_sheaths (the knives would appear from nowhere)`);
      if (steps.some((q) => q.draw_pistol || q.holster_pistol) && !body.includes("holster")) W(s.id, `${A.key} draws / holsters a pistol but wears no body holster`);
    }
    for (const w of S._m19bwarn || []) W(s.id, `motion 19b remains: ${w}`); // an actor `cut` on a body not dead from t 0 / an unknown kind (stage.js "motion 19b pass")
    // E041 gate pass: a `slide_down: { slide }` step is the evac chute (OBJ evac_slide, guide/aircraft.md), not the motion-23 wall slide —
    // its "starts from …, not lean_wall" read is false
    const evacSlide = new Set((st.actors || []).flatMap((a) => ((a && a.do) || []).filter((q) => q && q.slide_down && typeof q.slide_down === "object" && q.slide_down.slide).map((q) => `${a.key || String(a.who).split("@")[0]}: slide_down at ${q.t} `)));
    for (const w of S._m23warn || []) { if ([...evacSlide].some((p) => w.startsWith(p))) continue; W(s.id, `motion 23 tired / winded: ${w}`); } // breath / tired / slide_down below motion 23, an unknown tired pose, slide_down not from lean_wall (stage.js "motion 23 pass")
    for (const w of S._m22warn || []) W(s.id, `motion 22 guns on the move / hand-overs: ${w}`); // give / grab_item / aim_move / throw_grenade / muzzle_shove / lean_on / gunfire pb fields, steps below motion 22 (stage.js "motion 22 pass")
    for (const w of S._m21warn || []) W(s.id, `motion 21 loadout: ${w}`); // draw from an empty slot, stow into a taken slot, two long guns in one slot, steps below motion 21 (stage.js "motion 21 pass: loadout")
    for (const w of S._wrwarn || []) W(s.id, `writing / sign: ${w}`); // OBJ writing / sign (stage.js "writing + signs"): letters under 16 px on screen, an unknown writer / holder (guide/writing-text.md)
    for (const w of S._b45warn || []) W(s.id, `blast / molotov / smoke (motion 45): ${w}`); // a blast throwing / knocking down an actor whose own steps fall inside it, throw_molotov without `to` (stage.js "BLAST / FIRE / SMOKE PASS", guide/blasts-smoke.md)
    for (const w of S._sfwarn || []) W(s.id, `small fire / cooking: ${w.code} ${w.msg}`); // a light without a flame, a fire catching with no light step, steam off the fire, a target not in the shot (stage.js "SMALL FIRE / COOKING PASS", guide/small-fires.md; gate fire-check.mjs)
    for (const w of S._b46warn || []) W(s.id, `barricade (motion 46): ${w}`); // gap_arms / boards / furniture / assault (stage.js "BARRICADE PASS", guide/barricades.md): an unknown door / actor / piece, a pushed piece or nailed boards without an id
    for (const w of S._cp48warn || []) W(s.id, `crowd push (motion 48): ${w}`); // pushables (stage.js "CROWD-PUSH PASS", guide/crowd-push.md): an unknown plates_meta pushable name
    for (const w of S._i47warn || []) W(s.id, `injury (motion 47): ${w}`); // hurt / treat below motion 47, an unknown place, a treat with no injury there, a kick on a hurt leg at the floor (stage.js "INJURY PASS", guide/injuries.md)
    for (const w of S._lkwarn || []) W(s.id, `lock: ${w}`); // locks pass (stage.js 99v_locks.js, guide/locks.md): an unknown kind / door, a lock step on a door without a lock, a long walk to the lock
    for (const w of S._rswarn || []) W(s.id, `restraints: ${w}`); // bound actors (stage.js "RESTRAINTS PASS", guide/restraints.md): a go past a chain, blows mapped for tied hands, a free without a binding, front ↔ back without step_through
    for (const w of S._clwarn || []) W(s.id, `climb: ${w}`); // cross / climb / press (stage.js "CLIMB / CROSS PASS", guide/climbing.md): an unknown obstacle, a climb the injury forbids, too high alone, a long gun with no sling, the dead climbing — the full gate is pipeline/h2/cross-check.mjs
    for (const w of S._dkwarn || []) W(s.id, `dark: ${w}`); // darkness pass (99zd_dark.js, guide/darkness.md)
    for (const w of S._sd52warn || []) W(s.id, `saddle combat (motion 52): ${w}`); // ride_strike / ride_shoot / shoot from a two-wheeler's seat (99zi_saddle52.js, guide/saddle-combat.md): out of reach, an unknown target
    for (const w of S._m54warn || []) W(s.id, `pole fighter (motion 54): ${w}`); // 99zo_e041F_pole.js (guide/fight-matrix.md "Pole fighters (motion 54)"): a kick from pole range drawn as the thrust, a pin wall point too far
    for (const w of S._tn53warn || []) W(s.id, `turn (motion 53): ${w}`); // turn / turned (99zk_turn53.js, guide/turning.md): below motion 53, on a dead actor, fast on a body lying down, wake on a standing figure
    for (const w of S._trwarn || []) W(s.id, `trap: ${w}`); // trap kit (99zg_traps.js, guide/traps.md)
    for (const w of S._tlwarn || []) W(s.id, `timelapse: ${w}`); // time-lapse (99zf_timelapse.js, guide/timelapse.md)
    for (const w of S._scwarn || []) W(s.id, `scav: ${w}`); // scavenge kit (99ze_scavenge.js, guide/scavenge.md)
    for (const w of S._wxwarn || []) W(s.id, `weather: ${w}`); // stage.weather / whirlwind (stage.js "WEATHER PASS", guide/weather.md): a whirlwind knocking a figure down inside its own steps, a broken field
    for (const w of S._bdwarn || []) W(s.id, `boarding: ${w}`); // board / alight (stage.js "BOARDING pass", guide/boarding.md): no such vehicle / entry, one actor riding two vehicles, a train door missing from \`doors\` — the full gate is pipeline/h2/board-check.mjs
    for (const w of S._st49warn || []) W(s.id, `stealth: ${w}`); // hide / sneak_to / misstep / distract / near_miss (stage.js "STEALTH PASS", guide/stealth.md): an unknown spot, a missing obj / target, a watcher that never looked away — the full gate is pipeline/h2/stealth-check.mjs
    const out = {};
    const N = 12;
    let nanHit = null;
    for (let k = 0; k <= N; k++) {
      const t = (dur * k) / N;
      H2Stage.renderShot(S, t, (s.start || 0) + t);
      if (k % 3 === 0 && !nanHit) nanHit = findNaN(root, t); // H2-E036: NaN in a drawn attribute (a broken field) = ERROR
      const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(S.cam.style.transform || "");
      const [tx, ty, z] = m ? [+m[1], +m[2], +m[3]] : [0, 0, 1];
      for (const A of S.list) {
        if (A.cur.hidden) continue;
        if (typeof A.ride === "string" && (st.objects || []).some((q) => q.type === "car_cabin" && q.id === A.ride && q.view === "rear") && /^back/.test(A.seat || "")) continue; // in-car rear view: the back-seat riders are over-the-shoulder foreground, not the framed subject
        const sx = A.cur.x * z + tx, sy = A.cur.y * z + ty, hy = A.headPx ? A.headPx[1] * z + ty : sy;
        const o = (out[A.key] ||= { off: 0, n: 0, walk: 0, hs: [] });
        o.n++;
        if (A.headPx && !A.isCrowd) o.hs.push((sy - hy) / 0.88 / 1080); // head centre → feet ≈ 88 % of the figure
        if (sx < -40 || sx > 1960 || hy > 1080 || sy < 0) o.off++;
        if (meta && meta.walk && meta.walk[2] > meta.walk[0]) { const [x0, y0, x1, y1] = meta.walk; if (A.cur.x < x0 - 60 || A.cur.x > x1 + 60 || A.cur.y < y0 - 25 || A.cur.y > y1 + 25) o.walk++; }
      }
    }
    for (const w of [...new Set(S._lpwarn || [])]) W(s.id, w); // OBJ loupe (engine pass G, 99z_g_loupe.js, guide/writing-text.md "Loupe"): small letters, off the frame, a face under the bubble (found while drawing)
    // framing (owner 2026-11-01, H2-E020: "too many close shots, the people fill the frame, the setting can't be seen"):
    // the biggest figure's median on-screen height. > 60 % of the frame = a close shot — only on a key beat, marked
    // stage.framing: "close" (H2_SHOT_GUIDE "Framing"); the part-level budget is summed below.
    if (nanHit) { errors++; console.log(`ERROR ${s.id}: NaN drawn at ${nanHit} — a field the engine could not read (a box for a polygon, a missing point …)`); }
    let big = 0;
    for (const o of Object.values(out)) if (o.hs.length) { const h = [...o.hs].sort((a, b) => a - b)[o.hs.length >> 1]; big = Math.max(big, h); }
    frames.push({ id: s.id, h: big, close: st.framing === "close" });
    if (big > 0.6 && st.framing !== "close") W(s.id, `close framing: a figure fills ${Math.round(big * 100)} % of the frame height — pull the camera back (figures 25–45 %, H2_SHOT_GUIDE "Framing") or mark stage.framing "close" on a key beat`);
    for (const [k, o] of Object.entries(out)) {
      if (o.off > o.n * 0.6) W(s.id, `${k} is outside the camera frame for most of the shot`);
      const spec = (st.actors || []).find((a) => (a.key || a.who.split("@")[0]) === k);
      if (o.walk > o.n * 0.5 && !spec?.offWalk && !spec?.ride && !(spec?.do || []).some((q) => q && (q.cross || q.climb))) W(s.id, `${k}'s feet leave the plate's walk area (add "offWalk": true if intended)`);
    }
    const late = JSON.stringify(S.shot.stage, (k, v) => (k === "_stage" || k === "_e25ev" || k === "_e25" ? undefined : (k === "cross" || k === "climb" || k === "press") && v && typeof v === "object" ? { ...v, at: undefined } : v)).match(/"(t|at)":(\d+(\.\d+)?)/g) || [];
    const endT = st.time ? (st.time.dur || dur) : dur; // H2-E033 R: a re-staged (time-warped) stage keeps the source shot's times
    for (const x of late) { const v = parseFloat(x.split(":")[1]); if (v > endT + 0.01) { W(s.id, `${x} is past the shot end (${endT.toFixed(2)} s)`); break; } }
    if (args.verbose) console.log(`ok ${s.id} (${dur.toFixed(1)} s, ${S.list.length} actors, ${S.crowds.reduce((a, c) => a + c.m.length, 0)} crowd, ${S.objs.length} objects)`);
  } catch (e) {
    errors++;
    console.log(`ERROR ${s.id}: ${e.message}\n${(e.stack || "").split("\n").slice(1, 3).join("\n")}`);
  }
}
if (frames.length) {
  const withFig = frames.filter((f) => f.h > 0), n = withFig.length || 1, pct = (f) => Math.round((withFig.filter(f).length * 100) / n);
  const close = withFig.filter((f) => f.h > 0.6);
  console.log(`framing: wide ≤ 25 % ${pct((f) => f.h <= 0.25)}% · full 25–45 % ${pct((f) => f.h > 0.25 && f.h <= 0.45)}% · medium 45–60 % ${pct((f) => f.h > 0.45 && f.h <= 0.6)}% · close > 60 % ${pct((f) => f.h > 0.6)}% (budget ≤ 12 %)`);
  if (close.length > Math.max(1, Math.round(n * 0.12))) { warns++; console.log(`  ! framing: ${close.length} close shots of ${n} with figures (> 12 %) — keep close-ups for the key beats`); }
  for (let i = 1; i < frames.length; i++) if (frames[i].h > 0.6 && frames[i - 1].h > 0.6) { warns++; console.log(`  ! ${frames[i].id}: two close shots in a row (${frames[i - 1].id}) — open one of them up`); }
}
// every blow must reach (owner 2026-10-31): reach-check runs on its own for the shots with a strike / combo; a miss is a warning
const fights = shots.filter((s) => /"(strike|combo)"/.test(JSON.stringify(s.stage)));
if (fights.length && !args.noreach) {
  const rc = path.join(path.dirname(fileURLToPath(import.meta.url)), "reach-check.mjs");
  const r = spawnSync(process.execPath, [rc, dir, ...(args.file ? ["--file", args.file] : []), "--shots", fights.map((s) => s.id).join(",")], { encoding: "utf8" });
  const lines = `${r.stdout || ""}`.trim().split("\n").filter(Boolean);
  for (const l of lines) console.log(/^(every blow|\d+ blow)/.test(l) ? `reach: ${l}` : `  ${l}`);
  if (r.status === 1) warns += lines.filter((l) => /^\s*!/.test(l)).length || 1;
  else if (r.status) { warns++; console.log(`  ! reach-check failed (exit ${r.status}): ${`${r.stderr || ""}`.trim().split("\n").slice(-2).join(" ")}`); }
}
console.log(`${shots.length} stage shots · ${errors} errors · ${warns} warnings`);
process.exit(errors ? 1 : 0);
