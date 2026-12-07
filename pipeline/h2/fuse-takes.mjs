#!/usr/bin/env node
// H2 — AUTOMATIC MASTER TAKE COMPILER (owner 2026-11-27):
// Fuses consecutive same-plate, same-scene shots (≥ 2 shots with no cut / time skip / look change) into ONE continuous
// H2Stage Master Take (`stage.take` + `stage.time = { offset, dur }` + `stage.vseed`).
//
// Why: authoring ~4 s per-sentence stages and patching cuts with carry.mjs causes stop-start runs, gait-phase resets,
// micro-skate carry walks, frozen left-out zombies (`KEPT_FROZEN`), and background crowd seed teleports every 4 s.
// Compiling a same-plate run into ONE deterministic H2Stage eliminates every cut-boundary artifact at the root, while
// `build.mjs` mounts each Master Take as ONE single `<div class="h2shot">` DOM element spanning the entire run.
//
// Hand-authored Master Takes (`stage.take` already present) are preserved untouched.
// Every candidate fused take is verified in the Node engine (mount + NaN scan); any take that fails rolls back cleanly.
// POP guard (audit 2026-11-27): a boundary where a figure or a static prop would first appear inside the view, where any other
// stage field changes (water, combat, light …) or the crowd slots change keeps its cut; the run is fused on each side of it
// (report `splits`). Rules in docs/h2-engine-passes.md "Master Take".
//
// Usage:
//   node pipeline/h2/fuse-takes.mjs <ep dir> [--dry] [--min 3] [--parts 1,2] [--preroll] [--action] [--motion N]
// Motion 54 (H2-E041 fix pass, gated on h2/cast.json `motion ≥ 54` or --motion): a walk / shamble of the dead in a fight take stays a walk
// (no dash + hold); a step's absolute times (`pinned.free`, `gassed.until`, `aim_move.until`) and a later entrant's own (`beam`, `burn`,
// `sink`) move with the take clock, a continuing figure's torch `beam.aim` keys go on; one of the dead lying ALIVE (or getting up) keeps
// its later steps (`rise` …); a restated `support` of the same target is applied once.
// Action fusing (integration pass 2026-11-29, opt-in: cast.json `fuse_action: 1` - h2-init writes it - or --action): a boundary with a moving
// road vehicle / tractor (one object per id, its moves / path legs / timed keys joined; a jump > 30 px, a 2-D face flip, a path / moves mix or a
// fixed key that changes keeps the cut) or entering a shot with blows (MELEE GUARD: each blow's attacker -> target offset at the contact in the
// fused take within max(8 px, 0.06 figure heights) of the shot's own render, else the cut stays) is fused like any other.
// Pre-roll (2026-11-28, opt-in: cast.json `fuse_preroll: 1` or --preroll): a bridge walk between two shots of a take starts in the idle
// tail of the shot before and arrives as the next line starts, instead of eating the head of that line. Try it on a short window first:
//   node pipeline/h2/take-lab.mjs <ep dir> --from <shot id> --to <shot id>
// Also invoked automatically by `merge.mjs` (before `applyCarry`) when `h2/cast.json` has `"fuse_takes": 1`.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, writeJson, log } from "../lib/common.mjs";
import { loadEngine, camRect, figureBox } from "./engine-node.mjs";
import { active, dayOfBar } from "./injury-lib.mjs";
import { stripCarry } from "./carry.mjs"; // 2026-11-30 P2-1: restore clean un-carried stages before fusing on partial merges

const TIME_SKIP = /^\W*(at (noon|dawn|dusk|sunset|sunrise|nightfall|midnight|first light|daybreak|\d)|later\b|much later|by (noon|dawn|dusk|nightfall|night|evening|morning|midday|afternoon|sunset|the time|then)|(an?|one|two|three|four|five|six|several|some|a few) (minutes?|hours?|days?)\b.*\blater|(hours?|minutes?|days?) later|that (night|evening|afternoon|morning)|the next (morning|day|night)|next (morning|day)|overnight|in the (morning|afternoon|evening|night)|after (dark|noon|midnight|an hour|two hours)|when (night|dawn|dusk) )/i;
const SKIP_SCENE = /cold\s+open|previously|recap/i;

// Object types that are NOT safe to blindly time-merge across shots (complex custom episode hooks or per-shot ride geometry)
const UNSAFE_OBJ_TYPES = new Set([
  "car_cabin", "transport_plane", "canopy_pov", "plate_scroll", "plate_tip", "plate_piece",
  "train", "cablecar", "crane_hook", "mobile_crane",
]);

// Persistent static or keyframed world props that can be deduplicated across consecutive shots
const PERSISTENT_TYPES = new Set([
  "motes", "glow", "mg_post", "tent", "smoke", "fire", "shape", "wade", "crowd_sea",
  "sink_bubbles", "wash_line", "razor_wire", "beam", "sandbags", "body_ramp", "body_pile",
  "canopy_snag", "gap_arms", "tide_flow", "dead_sea", "drain_tunnel", "tidal_gate",
  "horn_speaker", "searchlight", "precip", "embers", "current", "water", "plate_patch",
  "prop", "furniture", "cart", "scaffold_tower", "cargo_box", "oar_float", "float_debris",
  "blink_lights", "plank_bridge", "rope", "chain_line", "mooring", "sluice_wheel",
  "barrier", "fence", "shelf", "campfire", "stove", "candle", "lantern", "pot", "kettle",
  "pan", "can", "barricade", "loose_cap", "rifle_sling", "writing", "paper", "sign", "vehicle", "boat",
]);

// Text props that REPLACE each other between shots (engine pass G, owner on H2-E037 41:19: ten logbook pages of one take drew stacked):
// the same type at about the same place with other words hands over at the boundary — the earlier one ends there, the next one starts
// there, no pop cut — instead of being dropped as a duplicate (paper) or drawn over the earlier one for the rest of the take (writing).
// (Windowed types — screen, phone_ui, logbook_open, wall_notes … — are already clamped to their own shot below.)
const REPLACE_TYPES = new Set(["writing", "paper", "sign"]);
const placeOf = (o) => (Array.isArray(o.quad) && o.quad.length >= 3 ? [o.quad.reduce((a, p) => a + p[0], 0) / o.quad.length, o.quad.reduce((a, p) => a + p[1], 0) / o.quad.length] : Number.isFinite(o.x) ? [o.x, o.y || 0] : null);
const samePlace = (a, b) => { const p = placeOf(a), q = placeOf(b); return !!(p && q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 40); };
const contentKey = (o) => JSON.stringify({ ...o, at: undefined, until: undefined, id: undefined, note: undefined });

// Doors whose `open: [[t, v], ...]` keyframes merge cleanly across shots
const DOOR_TYPES = new Set(["hinge", "rolldoor", "slidedoor"]);

// Event / one-shot / time-windowed objects whose internal times shift cleanly by +off
const EVENT_TYPES = new Set([
  "gunfire", "bullet_hit", "explosion", "he_burst", "ringwaves", "sparks", "impact",
  "glass_burst", "glass_slap", "trail", "glint", "dust_puffs", "dust_billow", "splash",
  "bell_ring", "sky_flare", "pour", "tap", "flame_jet", "ext_blast", "writing", "paper",
  "sign", "fuel_gauge", "plate_fade", "fuel_sheet", "path_fire", "lane_fire", "wall_pour",
  "carry_fire", "route", "parachute", "phone_ui", "screen", "tablet_ui", "board",
  "pair_carry", "tandem_heli", "vehicle", "boat", "tractor",
]);

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;
const idOf = (a) => a.key || String(a.who || "").split("@")[0];
const baseOf = (w) => String(w || "").split("@")[0];
const poseStr = (p) => (typeof p === "string" ? p : p && typeof p.base === "string" ? p.base : null);
const numFace = (f) => (f === 1 || f === -1 ? f : null);

function resolvePct(node, dur) {
  if (Array.isArray(node)) return node.map((v) => resolvePct(v, dur));
  if (node && typeof node === "object") {
    const o = {};
    for (const k of Object.keys(node)) o[k] = resolvePct(node[k], dur);
    return o;
  }
  if (typeof node === "string" && /^-?[\d.]+%$/.test(node)) {
    return r3((parseFloat(node) / 100) * dur);
  }
  return node;
}

// A cast character decides by its own kind (a human called "zoe" / "zack" is never a zombie); ids outside the cast fall back to names.
function isZombieActor(a, castChars, worldVars) {
  const w = String(a.who || "");
  const id = baseOf(w);
  if (/zombie/.test(String(a.expr || "")) || /@dead\b/.test(w)) return true;
  if (a.turned) return true; // turn pass (motion 53): starts the shot already turned (an actor with a `turn` step is living at its start)
  const c = castChars[id];
  if (c) return c.kind === "zombie";
  if (worldVars.has(id)) return true;
  return /^W\d+|zombie|^dead|^z[_\d]/i.test(id) || /zombie|^dead|^z[_\d]/i.test(String(a.key || ""));
}

// Stage fields fuseRun merges itself (or checks explicitly in canFusePair); gate-only fields stay per shot (applyFuseTakes).
const HANDLED_KEYS = new Set(["plate", "cam", "actors", "objects", "crowd", "fx", "carry", "vseed", "cut", "transition", "time", "take"]);
const GATE_ONLY_KEYS = new Set(["framing", "nearOk", "dirOk", "dirWhy", "note"]);
const crowdSig = (st) => (st.crowd || []).map((C) => `${C.kind || ""}|${C.mix || ""}|${C.layer || ""}`).join(",");
// Frame-wide ambience a planner wrote on only some shots of the place: it runs through the whole take (no pop, no cut)
const AMBIENT_TYPES = new Set(["motes", "precip"]);
// action fusing (integration pass 2026-11-29): vehicle kinds merged into one object per take, and how their timed keys shift
const VEH_FUSE = new Set(["vehicle", "tractor"]);
const VEH_RANGES = new Set(["run", "reverse", "beacon", "lights", "brake", "smoke", "on", "siren", "horn", "hazard", "wipers"]); // [[t0, t1]] windows
const VEH_FREE = new Set(["x", "y", "moves", "path", "legs", "face", "at", "until", "z"]); // merged by position / time, not compared
const MELEE_KEYS = ["strike", "combo", "fend", "pin", "trip", "takedown", "clinch", "slam"];
// crowd keys of a LATER take member (look-fix round 2, 2026-12-03, H2-E041: its crowd look / jerk / restless were dropped — the master kept
// the first member's): phase-level keys go on that member's phase (engine crowdPhases: a phase inherits the crowd's base, not the phase
// before), timed lists replace the earlier members' entries from the boundary on, a `react` the master has none of starts on the take
// clock, a drawn-identity key that changes (or a crowd standing somewhere else than the take has it) keeps the cut
const CROWD_PHASE_KEYS = ["pose", "panic", "expr", "amp", "cycle", "restless"];
const CROWD_TIMED = ["look", "jerk", "freeze"];
const CROWD_FIXED = ["ground", "scale", "seats", "view", "who", "species"];
const tOfTimed = (e) => (typeof e === "number" ? e : Array.isArray(e) ? e[0] : (e && e.at) || 0);
function shiftTimed(e, off) {
  if (typeof e === "number") return r3(e + off);
  if (Array.isArray(e)) return e.map((v, i) => (i < 2 && typeof v === "number" ? r3(v + off) : v)); // freeze [a, b]
  return e && typeof e === "object" ? { ...e, at: r3((e.at || 0) + off) } : e;
}
// where a crowd's members stand at take time T by its own moves (area centre, then each move phase's target); null = scattered / unknown
function crowdWhere(C, T) {
  const a = C.area || [200, 700, 1700, 900];
  let p = [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2];
  const moveTo = (b, g) => { if (!/^(move|pour)$/.test(b || "") || !g) return; if (g.away || g.paths) p = null; else if (Array.isArray(g.to) && p) p = [g.to[0], g.to[1] ?? p[1]]; };
  moveTo(C.behavior, C.go);
  for (const q of [...(C.phases || [])].sort((x, y) => (x.at || 0) - (y.at || 0))) { if ((q.at || 0) > T + 1e-3) break; if (q.behavior === "swarm" || q.paths || q.heave) return null; moveTo(q.behavior, q.go); }
  return p;
}
// planned hidden at its shot's start (`hidden`, or a `hide` step at 0): the planned `show` later is its entry, never a pop
const startsHidden = (a) => !!a.hidden || (a.do || []).some((q) => q && q.hide && (q.t ?? 0) <= 0.02);
// round 3 (E040 sh_s2_041 fam_dad / mom / k1): planned `hidden` + a `show` in the shot's first 0.1 s is visible from the cut — standalone a
// cut hides that, inside a take it pops in mid-picture: the POP guard treats it as shown at the start
const earlyShow = (a) => (a.do || []).some((q) => q && q.show && (q.t ?? 0) <= 0.1);
const hiddenAtCut = (a) => startsHidden(a) && !earlyShow(a);
const hasMarks =(s) => (Array.isArray(s.marks) ? s.marks.length > 0 : !!s.marks) || !!s.motion;
// JUMP guard (round 3): poses a figure cannot walk out of — a bridge `go` would slide the body along the floor
const GROUNDED = /^(sit|lie|lying|kneel|prone|crawl|low_crawl|slump|dead|down|knocked|squat|crouch_low|bound|on_back|on_side|curl|fetal)/;
// a bad leg (cast / variant / stage.injury / the actor's own `injury`, or a `hurt` on a leg already written into the take) cannot run a gap
function hasBadLeg(M, a, m) {
  const st = m.s.stage || {};
  const day = st.day != null ? +st.day : dayOfBar(m.s.bar);
  let list = [];
  try { list = active(m.cast, a, st, day); } catch { list = []; }
  if (list.some((e) => e.part === "leg" && e.sev === "bad")) return true;
  return (M.actor.do || []).some((q) => q && q.hurt && typeof q.t === "number" && q.t <= m.off + 1e-3 && /leg|foot|ankle|knee/.test(JSON.stringify(q.hurt)) && !/"sev":"light"/.test(JSON.stringify(q.hurt)));
}

function downAt(A, T) {
  let down = null;
  for (const q of A.do || []) {
    if (typeof q.t !== "number" || q.t > T + 1e-4) continue;
    if (q.down !== undefined) down = q.down ? { ...(typeof q.down === "object" ? q.down : { style: q.down === true ? "back" : q.down }), _t: q.t } : null;
    else if (q.hit && q.hit.weight === "kill" && !down) down = { style: typeof q.hit.down === "string" ? q.hit.down : "back", _t: q.t + 0.12 };
    if (q.rise || q.getup || q.emerge) down = null;
  }
  return down;
}

function startsDown(a) {
  return (a.do || []).some((q) => q.down && (q.t ?? 0) <= 0.06) || /^lie|^dead_/.test(poseStr(a.pose) || "");
}

function shown(A) {
  return !!(A && A.cur && !A.cur.hidden && !(A.F && A.F.g && A.F.g.attrs && A.F.g.attrs.opacity === "0") && (A.cur.alpha ?? 1) > 0.05);
}

function inRect(r, x, y, h, m = 45) {
  return x > r[0] - m && x < r[2] + m && y > r[1] - m && y - h < r[3] + m;
}

function findNaN(n) {
  const st = [n];
  while (st.length) {
    const e = st.pop();
    for (const [k, v] of Object.entries(e.attrs || {})) if (/NaN/.test(v)) return `<${e.tagName}> ${k}="${String(v).slice(0, 50)}"`;
    if (e.style && typeof e.style.transform === "string" && /NaN/.test(e.style.transform)) return `<${e.tagName}> transform=${e.style.transform.slice(0, 50)}`;
    st.push(...(e.children || []));
  }
  return null;
}

function remapActorRefs(node, map) {
  if (!map || !map.size || node == null || typeof node !== "object") return node;
  if (Array.isArray(node)) return node.map((v) => remapActorRefs(v, map));
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if ((k === "target" || k === "actor" || k === "follow" || k === "to" || k === "by" || k === "victim" || k === "who" || k === "writer") && typeof v === "string" && map.has(v)) {
      out[k] = map.get(v);
    } else if ((k === "targets" || k === "cleave" || k === "actors") && Array.isArray(v)) {
      out[k] = v.map((x) => (typeof x === "string" && map.has(x) ? map.get(x) : remapActorRefs(x, map)));
    } else if (k === "hits" && Array.isArray(v)) {
      out[k] = v.map((h) => (h && typeof h === "object" ? remapActorRefs(h, map) : h));
    } else {
      out[k] = remapActorRefs(v, map);
    }
  }
  return out;
}

// Shift all time-bearing fields inside an object by +off, clamping shot-local windows to [off, off + dur]
export function shiftObject(rawObj, off, dur, keyMap, clampWindow = false) {
  const o = remapActorRefs(resolvePct(clone(rawObj), dur), keyMap);
  const preStuckArrow = o.type === "arrow" && ((typeof rawObj.at === "number" && rawObj.at < 0) || (typeof rawObj.t === "number" && rawObj.t < 0));
  if (typeof o.at === "number") o.at = o.type === "arrow" && rawObj.at < 0 ? rawObj.at : r3(o.at + off);
  else if (Array.isArray(o.at)) o.at = o.at.map((v) => (typeof v === "number" ? r3(v + off) : v));
  else if (clampWindow && off > 0 && !preStuckArrow) o.at = r3(off);
  if (o.type === "arrow" && typeof o.t === "number") o.t = rawObj.t < 0 ? rawObj.t : r3(o.t + off);

  if (typeof o.until === "number") o.until = r3(o.until + off);
  else if (clampWindow) o.until = r3(off + dur);

  if (Array.isArray(o.on)) o.on = o.on.map(([a, b]) => [r3(a + off), r3(b + off)]);
  if (Array.isArray(o.shots)) o.shots = o.shots.map((x) => (typeof x === "number" ? r3(x + off) : x && typeof x === "object" && typeof x.t === "number" ? { ...x, t: r3(x.t + off) } : x));
  if (Array.isArray(o.bursts)) o.bursts = o.bursts.map((b) => (Array.isArray(b) && typeof b[0] === "number" ? [r3(b[0] + off), ...b.slice(1)] : b));
  if (Array.isArray(o.moves)) o.moves = o.moves.map((m) => (m && typeof m === "object" && typeof m.at === "number" ? { ...m, at: r3(m.at + off) } : m));
  if (Array.isArray(o.keys)) o.keys = o.keys.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [r3(k[0] + off), ...k.slice(1)] : k));
  if (Array.isArray(o.open)) o.open = o.open.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [r3(k[0] + off), ...k.slice(1)] : k));
  if (Array.isArray(o.spray)) o.spray = o.spray.map(([a, b]) => [r3(a + off), r3(b + off)]);
  if (Array.isArray(o.shake)) o.shake = o.shake.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [r3(k[0] + off), ...k.slice(1)] : k));
  if (Array.isArray(o.flicker)) o.flicker = o.flicker.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [r3(k[0] + off), ...k.slice(1)] : k));
  if (Array.isArray(o.sink)) o.sink = o.sink.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [r3(k[0] + off), ...k.slice(1)] : k));
  if (Array.isArray(o.turn)) o.turn = o.turn.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [r3(k[0] + off), ...k.slice(1)] : k));
  if (Array.isArray(o.row)) o.row = o.row.map(([a, b, ...rest]) => [r3(a + off), r3(b + off), ...rest]);
  if (o.drop && typeof o.drop === "object" && typeof o.drop.at === "number") o.drop.at = r3(o.drop.at + off);
  if (o.burn && typeof o.burn === "object" && typeof o.burn.at === "number") o.burn.at = r3(o.burn.at + off);
  if (o.fade && typeof o.fade === "object" && typeof o.fade.at === "number") o.fade.at = r3(o.fade.at + off);
  if (o.ignite && typeof o.ignite === "object" && typeof o.ignite.at === "number") o.ignite.at = r3(o.ignite.at + off);
  if (typeof o.ignite === "number") o.ignite = r3(o.ignite + off);
  if (o.from && o.to && typeof o.dur === "number" && o.at == null && off > 0) o.at = r3(off);
  if (off) shiftNested(o, off);
  // engine pass G: a loupe's content keeps its own times (page turns, write-on windows, the redrawn objects' windows)
  if (o.type === "loupe" && o.content && typeof o.content === "object" && off) {
    const C = o.content, sh = (v) => (typeof v === "number" ? r3(v + off) : v), shW = (P) => { if (P && Array.isArray(P.write)) P.write = P.write.map(sh); };
    if (Array.isArray(C.flip)) C.flip = C.flip.map(sh); else if (typeof C.flip === "number") C.flip = sh(C.flip);
    shW(C); shW(C.left); shW(C.right); for (const sp of C.spreads || C.then || []) { shW(sp.left); shW(sp.right); }
    for (const q of C.objects || []) { if (typeof q.at === "number") q.at = sh(q.at); if (typeof q.until === "number") q.until = sh(q.until); }
  }
  return o;
}

// H2-E043 pass D (2026-12-04): object keys whose times sit one level down, on the take clock too — before, a follower's lock opened /
// a face pressed / an arm grabbed at its SHOT time inside the take (sh_s5_002_1/005: a lock opened in a follower stayed locked):
//   hinge / slidedoor / rolldoor `shear.at`, `strain` windows, `lock.changes` ([[t, state]] | [t, state]) + `lock.strain`;
//   gap_arms `faces[].at / until / press`, `grab[].at / free`, `hits[].at`
const SH = (v, off) => (typeof v === "number" ? r3(v + off) : v);
const listT = (x) => (x == null ? null : Array.isArray(x) && (x.length === 0 || Array.isArray(x[0]) || (x[0] && typeof x[0] === "object")) ? x : [x]);
const shiftWin = (w, off) => (Array.isArray(w) ? w.map((v, i) => (i < 2 ? SH(v, off) : v)) : w && typeof w === "object" ? { ...w, ...["from", "to", "t0", "t1", "t", "at"].reduce((m, k) => (typeof w[k] === "number" && !(k === "to" && Array.isArray(w.to)) ? { ...m, [k]: SH(w[k], off) } : m), {}) } : SH(w, off));
function shiftNested(o, off) {
  // H2-E045 pass B: a suspension_bridge's event times (cable snaps, the fall, sway / load keys) run on the take clock
  if (o.type === "suspension_bridge") {
    const shS = (q) => (q && typeof q === "object" && typeof q.at === "number" ? { ...q, at: SH(q.at, off) } : q);
    if (Array.isArray(o.snap)) o.snap = o.snap.map(shS); else if (o.snap) o.snap = shS(o.snap);
    if (typeof o.fall === "number") o.fall = SH(o.fall, off);
    for (const k of ["sway", "load"]) if (Array.isArray(o[k])) o[k] = o[k].map((q) => (Array.isArray(q) && typeof q[0] === "number" ? [SH(q[0], off), ...q.slice(1)] : q));
  }
  // H2-E045 pass J: a pair_carry's lift / set-down times run on the take clock too (before: left on the shot clock — a later member's `put`
  // fired at take time `put`, not `off + put`)
  if (o.type === "pair_carry") { if (typeof o.lift === "number") o.lift = SH(o.lift, off); if (typeof o.put === "number") o.put = SH(o.put, off); }
  if (o.shear && typeof o.shear === "object" && typeof o.shear.at === "number") o.shear = { ...o.shear, at: SH(o.shear.at, off) };
  if (o.strain != null && o.type !== "gap_arms") o.strain = (listT(o.strain) || []).map((w) => shiftWin(w, off));
  if (o.lock && typeof o.lock === "object") {
    const L = { ...o.lock };
    if (L.changes != null) L.changes = (listT(L.changes) || []).map((c) => (Array.isArray(c) ? [SH(c[0], off), ...c.slice(1)] : c && typeof c === "object" ? { ...c, t: SH(c.t, off), ...(typeof c.at === "number" ? { at: SH(c.at, off) } : {}) } : c));
    if (L.strain != null) L.strain = (listT(L.strain) || []).map((w) => shiftWin(w, off));
    o.lock = L;
  }
  if (o.type === "gap_arms") {
    if (Array.isArray(o.faces)) o.faces = o.faces.map((f) => (f && typeof f === "object" ? { ...f, ...(typeof f.at === "number" ? { at: SH(f.at, off) } : {}), ...(typeof f.until === "number" ? { until: SH(f.until, off) } : {}), ...(Array.isArray(f.press) ? { press: f.press.map((w) => shiftWin(w, off)) } : {}) } : f));
    if (Array.isArray(o.grab)) o.grab = o.grab.map((g) => (g && typeof g === "object" ? { ...g, ...(typeof g.at === "number" ? { at: SH(g.at, off) } : {}), ...(typeof g.free === "number" ? { free: SH(g.free, off) } : {}) } : g));
    if (Array.isArray(o.hits)) o.hits = o.hits.map((h) => (h && typeof h === "object" ? { ...h, at: SH(h.at, off) } : h));
  }
  // H2-E044 pass B: shift nested take-clock times on arch_plan/sketch, blueprint_roll, roof_fold, trench_fire, bunk_gate, hand_wheel, brick_breach, horn_panel
  if (o.type === "sketch" || o.type === "arch_plan") {
    if (Array.isArray(o.draw)) o.draw = o.draw.map((v, i) => (i < 2 ? SH(v, off) : v));
    else if (typeof o.draw === "number") o.draw = SH(o.draw, off);
    if (Array.isArray(o.highlight)) o.highlight = o.highlight.map((h) => (Array.isArray(h) ? [SH(h[0], off), ...h.slice(1)] : h && typeof h === "object" && typeof h.at === "number" ? { ...h, at: SH(h.at, off) } : h));
  }
  if (o.type === "blueprint_roll") {
    if (Array.isArray(o.unroll)) o.unroll = o.unroll.map((q) => (Array.isArray(q) ? [SH(q[0], off), ...q.slice(1)] : SH(q, off)));
    if (o.passGap && typeof o.passGap === "object" && !Array.isArray(o.passGap) && typeof o.passGap.at === "number") o.passGap = { ...o.passGap, at: SH(o.passGap.at, off) };
    if (Array.isArray(o.smoke)) o.smoke = o.smoke.map((w) => shiftWin(w, off));
  }
  if (o.type === "roof_fold") {
    if (Array.isArray(o.sag)) o.sag = o.sag.map((q) => (Array.isArray(q) && typeof q[0] === "number" ? [SH(q[0], off), ...q.slice(1)] : q));
    if (o.horn && typeof o.horn === "object") {
      const H = { ...o.horn };
      if (Array.isArray(H.on)) H.on = H.on.map((w) => shiftWin(w, off));
      if (typeof H.buryAt === "number") H.buryAt = SH(H.buryAt, off);
      o.horn = H;
    }
    if (o.settle && typeof o.settle === "object" && typeof o.settle.at === "number") o.settle = { ...o.settle, at: SH(o.settle.at, off) };
  }
  if (o.type === "trench_fire" && o.twin && typeof o.twin === "object" && typeof o.twin.at === "number") {
    o.twin = { ...o.twin, at: SH(o.twin.at, off) };
  }
  if (o.type === "bunk_gate") {
    if (Array.isArray(o.lean)) o.lean = o.lean.map((q) => (Array.isArray(q) && typeof q[0] === "number" ? [SH(q[0], off), ...q.slice(1)] : q));
    if (o.tear && typeof o.tear === "object" && typeof o.tear.at === "number") o.tear = { ...o.tear, at: SH(o.tear.at, off) };
  }
  if (o.type === "hand_wheel" && o.jamBar && typeof o.jamBar === "object") {
    const J = { ...o.jamBar };
    if (typeof J.at === "number") J.at = SH(J.at, off);
    if (Array.isArray(J.creep)) J.creep = J.creep.map((q) => (Array.isArray(q) && typeof q[0] === "number" ? [SH(q[0], off), ...q.slice(1)] : q));
    o.jamBar = J;
  }
  if (o.type === "brick_breach") {
    if (Array.isArray(o.hits)) o.hits = o.hits.map((v) => SH(v, off));
    if (typeof o.firstBrick === "number") o.firstBrick = SH(o.firstBrick, off);
    if (typeof o.openAt === "number") o.openAt = SH(o.openAt, off);
  }
  if (o.type === "horn_panel" && typeof o.switchAt === "number") o.switchAt = SH(o.switchAt, off);
  // H2-E042 pass E: stalled-car V-plow shove `plow_shove.at` shifts onto the take clock (negative `at` stays pre-shoved)
  if (o.plow_shove && typeof o.plow_shove === "object" && typeof o.plow_shove.at === "number" && o.plow_shove.at >= 0) {
    o.plow_shove = { ...o.plow_shove, at: SH(o.plow_shove.at, off) };
  }
}

export function fuseArrowObj(masterObjects, rawO, m, kmap = null) {
  const preStuck = (typeof rawO.at === "number" && rawO.at < 0) || (typeof rawO.t === "number" && rawO.t < 0);
  if (m.j > 0 && preStuck) {
    const tgtAct = rawO.to && !Array.isArray(rawO.to) && rawO.to.actor ? (kmap && kmap.get ? kmap.get(rawO.to.actor) : kmap && kmap[rawO.to.actor]) || rawO.to.actor : null;
    const ex = masterObjects.find((x) => x.type === "arrow" && (
      (rawO.id && x.id === rawO.id) ||
      (Array.isArray(rawO.to) && Array.isArray(x.to) && Math.hypot(rawO.to[0] - x.to[0], rawO.to[1] - x.to[1]) < 10) ||
      (tgtAct && x.to && !Array.isArray(x.to) && x.to.actor === tgtAct && (rawO.to.pt || "head") === (x.to.pt || "head"))
    ) && (x.until == null || x.until >= m.off - 0.05));
    if (ex) {
      ex.until = typeof rawO.until === "number" ? r3(rawO.until + m.off) : r3(m.off + m.d);
      if (ex._preStuckOn && Array.isArray(ex.on) && ex.on.length === 1) ex.on[0][1] = ex.until;
      return ex;
    }
  }
  const o = shiftObject(rawO, m.off, m.d, kmap, true);
  if (m.j > 0 && preStuck && !o.on) {
    o.on = [[r3(m.off), o.until ?? r3(m.off + m.d)]];
    Object.defineProperty(o, "_preStuckOn", { value: true, enumerable: false, configurable: true });
  }
  Object.defineProperty(o, "_raw", { value: rawO, enumerable: false, configurable: true });
  masterObjects.push(o);
  return o;
}
const E44_FUSE_SETPIECES = new Set(["roof_fold", "trench_fire", "bunk_gate", "brick_breach", "horn_panel", "hand_wheel", "arch_plan", "blueprint_roll"]);
export function mergeSetPiece44(ex, o, off = 0) {
  const toKeys = (v, t0) => (Array.isArray(v) && (!v.length || Array.isArray(v[0])) ? v : typeof v === "number" ? [[t0, v]] : null);
  for (const k of ["sag", "lean", "turn"]) {
    if (o[k] == null) continue;
    const A = toKeys(ex[k], typeof ex.at === "number" ? ex.at : 0), B = toKeys(o[k], off);
    if (A && B) {
      const M = [...A, ...B].sort((a, b) => a[0] - b[0]), out = [];
      for (const q of M) { if (out.length && Math.abs(out[out.length - 1][0] - q[0]) < 0.04) out[out.length - 1] = q; else out.push(q); }
      ex[k] = out;
    } else if (ex[k] === undefined) ex[k] = o[k];
  }
  // Keep earliest real event time when restated negative (`at < off`) in a follower shot
  const keepEarly = (tA, tB) => (typeof tA === "number" ? (typeof tB === "number" && tB >= off - 1e-3 && tB < tA ? tB : tA) : tB);
  if (o.type === "roof_fold" || o.type === "trench_fire") {
    if (typeof o.at === "number") ex.at = keepEarly(ex.at, o.at);
    if (o.v_fold && !ex.v_fold) ex.v_fold = o.v_fold;
    if (o.horn) ex.horn = ex.horn ? { ...ex.horn, ...o.horn, on: Array.isArray(ex.horn.on) && Array.isArray(o.horn.on) ? [...ex.horn.on, ...o.horn.on] : (o.horn.on ?? ex.horn.on), ...(o.horn.buryAt != null ? { buryAt: keepEarly(ex.horn.buryAt, o.horn.buryAt) } : {}) } : o.horn;
  }
  if (o.type === "bunk_gate" && o.tear) {
    if (!ex.tear) ex.tear = o.tear;
    else if (typeof o.tear.at === "number") ex.tear = { ...ex.tear, ...o.tear, at: keepEarly(ex.tear.at, o.tear.at) };
  }
  if (o.type === "hand_wheel" && o.jamBar) {
    if (!ex.jamBar) ex.jamBar = o.jamBar;
    else ex.jamBar = { ...ex.jamBar, ...o.jamBar, at: keepEarly(ex.jamBar.at, o.jamBar.at) };
  }
  if (o.type === "brick_breach") {
    if (Array.isArray(o.hits)) ex.hits = [...new Set([...(ex.hits || []), ...o.hits.filter((t) => t >= off - 1e-3)])].sort((a, b) => a - b);
    if (typeof o.firstBrick === "number") ex.firstBrick = keepEarly(ex.firstBrick, o.firstBrick);
    if (typeof o.openAt === "number") ex.openAt = keepEarly(ex.openAt, o.openAt);
  }
  if (o.type === "horn_panel" && typeof o.switchAt === "number") ex.switchAt = keepEarly(ex.switchAt, o.switchAt);
  if ((o.type === "arch_plan" || o.type === "sketch") && Array.isArray(o.highlight)) {
    ex.highlight = [...(ex.highlight || []), ...o.highlight];
  }
  if (o.type === "blueprint_roll" && o.unroll !== undefined) {
    if (Array.isArray(o.unroll) && typeof o.unroll[0] === "number") ex.unroll = o.unroll;
    else if (ex.unroll === undefined) ex.unroll = o.unroll;
  }
  for (const key of Object.keys(o)) if (ex[key] === undefined && !["at", "until"].includes(key)) ex[key] = o[key];
  if (o.until == null) delete ex.until; else if (typeof ex.until === "number") ex.until = Math.max(ex.until, o.until);
  return ex;
}
// H2-E045 pass B: a suspension_bridge written again in a later shot of the take (already on the take clock) joins the first copy: per
// side the earliest snap, the earliest fall, sway / load keys appended (a plain number in a later shot = a key at its start); a later
// shot restating an earlier snap with a time before its own start (the "already snapped" convention: `snap: [{ at: -2, side: "L" }]`)
// is the same snap and keeps the earlier time
export function mergeBridge(ex, o, off = 0) {
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter((q) => q && typeof q.at === "number");
  const bySide = new Map(); for (const q of list(ex.snap)) { const k = q.side === "R" ? "R" : "L", p = bySide.get(k); if (!p || q.at < p.at) bySide.set(k, q); }
  for (const q of list(o.snap)) { const k = q.side === "R" ? "R" : "L", p = bySide.get(k); if (p && q.at < off - 1e-3) continue; if (!p || q.at < p.at) bySide.set(k, q); } // a restated (already snapped) one keeps the real time
  if (bySide.size) ex.snap = [...bySide.values()].sort((a, b) => a.at - b.at);
  if (typeof o.fall === "number" && !(typeof ex.fall === "number" && (ex.fall <= o.fall || o.fall < off - 1e-3))) ex.fall = o.fall;
  for (const k of ["sway", "load"]) {
    if (o[k] == null) continue;
    const toK = (v, t0) => (Array.isArray(v) ? v.filter((q) => Array.isArray(q)) : typeof v === "number" ? [[t0, v]] : []);
    const A = [...toK(ex[k], typeof ex.at === "number" ? ex.at : 0), ...toK(o[k], off)].sort((a, b) => a[0] - b[0]), out = [];
    for (const q of A) { if (out.length && Math.abs(out[out.length - 1][0] - q[0]) < 0.04) out[out.length - 1] = q; else out.push(q); }
    ex[k] = out;
  }
  for (const key of Object.keys(o)) if (ex[key] === undefined && !["at", "until"].includes(key)) ex[key] = o[key];
  if (o.until == null) delete ex.until; else if (typeof ex.until === "number") ex.until = Math.max(ex.until, o.until);
  return ex;
}
// a door planned again in a later shot of the take: its other per-shot keys (already on the take clock) join the take's door — a `shear`
// first written there, `strain` windows and `lock.changes` / `lock.strain` appended, any key the first copy lacks (H2-E043 sh_s2_063_2 +
// sh_s2_064: the shear of the follower was lost, so `gap_arms { shear: "door1" }` had no gap: NaN stroke widths)
export function mergeDoorKeys(ex, o, off = 0) {
  // a later shot that restates its lock in another state (written as that shot opens): the take's lock changes there
  if (ex.lock && typeof ex.lock === "object" && o.lock && typeof o.lock === "object" && o.lock.state != null) {
    let st = ex.lock.state; for (const c of listT(ex.lock.changes) || []) { const tc = Array.isArray(c) ? c[0] : c && c.t; if (typeof tc === "number" && tc <= off + 1e-3) st = Array.isArray(c) ? c[1] : c.state; }
    if (st != null && st !== o.lock.state) o = { ...o, lock: { ...o.lock, changes: [...(listT(o.lock.changes) || []), [r3(off), o.lock.state]] } };
  }
  for (const k of Object.keys(o)) {
    if (k === "open" || k === "at" || k === "until") continue;
    if (k === "strain") { ex.strain = [...(listT(ex.strain) || []), ...(o.strain || [])]; continue; }
    if (k === "lock" && ex.lock && typeof ex.lock === "object" && o.lock && typeof o.lock === "object") {
      const L = { ...ex.lock };
      for (const [f, v] of Object.entries(o.lock)) {
        if (f === "changes" || f === "strain") L[f] = [...(listT(L[f]) || []), ...(listT(v) || [])].sort((a, b) => (Array.isArray(a) ? a[0] : a.t ?? a.from ?? 0) - (Array.isArray(b) ? b[0] : b.t ?? b.from ?? 0));
        else if (L[f] === undefined) L[f] = v;
      }
      ex.lock = L; continue;
    }
    if (ex[k] === undefined) ex[k] = o[k];
  }
}

// the shot a shifted step came from (by its offset): the second remap pass touches only that shot's own steps (round 3: a time window
// of ±0.03 s around the shot could reach the previous shot's last step and rename its target with the wrong shot's key map)
const STEP_SRC = new WeakMap();
// motion 54 (H2-E041 fix pass, `abs`): a step's own absolute times ride with its `t` — `pinned.free` (cart pin release), `gassed.until`,
// `aim_move.until` are shot-clock seconds, not offsets from the step (E041 sh_s1_016 FLIP: the pin released at shot-local 2.4 s inside a take)
const ABS_STEP_TIMES = [["pinned", "free"], ["gassed", "until"], ["aim_move", "until"]];
function shiftStep(rawStep, off, dur, keyMap, abs = false) {
  const q = remapActorRefs(resolvePct(clone(rawStep), dur), keyMap);
  if (typeof q.t === "number") q.t = r3(q.t + off);
  if (abs && off) for (const [k, f] of ABS_STEP_TIMES) if (q[k] && typeof q[k] === "object" && typeof q[k][f] === "number") q[k] = { ...q[k], [f]: r3(q[k][f] + off) };
  delete q._carry;
  STEP_SRC.set(q, off);
  return q;
}
// motion 54: an actor's own stage-clock fields (torch `beam` window / aim keys, `burn`, `sink`) on the take clock — a figure first planned
// in a later shot of the take used to keep them on its own shot's clock
function shiftActorTimes(a, off) {
  if (!off) return a;
  const sh = (v) => (typeof v === "number" ? r3(v + off) : v);
  if (a.beam && typeof a.beam === "object") {
    const B = { ...a.beam };
    for (const f of ["at", "until"]) if (typeof B[f] === "number") B[f] = sh(B[f]);
    if (Array.isArray(B.aim)) B.aim = B.aim.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [sh(k[0]), ...k.slice(1)] : k));
    if (Array.isArray(B.keys)) B.keys = B.keys.map((k) => (Array.isArray(k) && typeof k[0] === "number" ? [sh(k[0]), ...k.slice(1)] : k));
    if (Array.isArray(B.on)) B.on = B.on.map((k) => (Array.isArray(k) ? k.map(sh) : k));
    a.beam = B;
  }
  if (typeof a.burn === "number") a.burn = sh(a.burn);
  else if (a.burn && typeof a.burn === "object" && typeof a.burn.at === "number") a.burn = { ...a.burn, at: sh(a.burn.at) };
  if (a.sink && typeof a.sink === "object" && typeof a.sink.at === "number") a.sink = { ...a.sink, at: sh(a.sink.at) };
  return a;
}
// motion 54: a lying-alive dead one gets up in this shot (its later steps must survive the fuse)
const wakes = (a) => (a.do || []).some((q) => q && (q.rise || q.getup || q.emerge || ((q.t ?? 0) > 0.06 && q.down === null)));

// Can shot `b` safely fuse onto the same Master Take as shot `a`?
function canFusePair(a, b, plan, action = false) {
  if (!a || !b || !a.stage || !b.stage) return { ok: false, why: "no stage" };
  if ((a.layout && a.layout !== "full") || (b.layout && b.layout !== "full")) return { ok: false, why: "layout" };
  if (a.stage.take || b.stage.take) return { ok: false, why: "already take" };
  if (a.stage.plate !== b.stage.plate) return { ok: false, why: "plate" };
  if (a.scene !== b.scene || a.segment !== b.segment) return { ok: false, why: "scene" };
  if (Math.abs((b.start ?? 0) - (a.end ?? 0)) > 0.12) return { ok: false, why: "gap" };

  const bar = String(b.bar || (plan.scenes && plan.scenes[b.scene] && plan.scenes[b.scene].bar) || "");
  if (SKIP_SCENE.test(bar)) return { ok: false, why: "cold/recap" };
  if (b.cut || b.stage.cut || b.transition || b.stage.transition) return { ok: false, why: "explicit cut" };
  if (TIME_SKIP.test(String(b.narration || b.clause || ""))) return { ok: false, why: "time skip" };
  if (a.stage.feed || b.stage.feed) return { ok: false, why: "feed" };
  if (a.stage.look || b.stage.look) return { ok: false, why: "look" };
  if (a.stage.slowmo || b.stage.slowmo || a.stage.time || b.stage.time) return { ok: false, why: "time/slowmo" };
  if (a.stage.cam?.follow || b.stage.cam?.follow) return { ok: false, why: "cam.follow" };
  if (a.stage.flash?.length || b.stage.flash?.length) return { ok: false, why: "flash" };
  if (JSON.stringify(a.stage.tint || null) !== JSON.stringify(b.stage.tint || null)) return { ok: false, why: "tint" };
  if (JSON.stringify(a.stage.fgOff || null) !== JSON.stringify(b.stage.fgOff || null)) return { ok: false, why: "fgOff" };
  if (JSON.stringify(a.stage.grounds || null) !== JSON.stringify(b.stage.grounds || null)) return { ok: false, why: "grounds" };
  // Every other stage-level field (water, combat, light, lights, day, motion, parallax, fg, wet, nvg, stealth …) is taken from the
  // first shot only — a change across the boundary keeps the cut (2026-11-27 audit: E040 sh_s8_032 water level was dropped).
  for (const k of new Set([...Object.keys(a.stage), ...Object.keys(b.stage)])) {
    if (HANDLED_KEYS.has(k) || GATE_ONLY_KEYS.has(k)) continue;
    if (JSON.stringify(a.stage[k] ?? null) !== JSON.stringify(b.stage[k] ?? null)) return { ok: false, why: `stage.${k}` };
  }
  // Crowds are merged slot by slot: a crowd that changes kind / count across the boundary keeps the cut (E040 sh_s1_085 lost 3 crowds).
  if (crowdSig(a.stage) !== crowdSig(b.stage)) return { ok: false, why: "crowd-change" };
  // build.mjs draws only the master's motion layer over the whole take: shot-level marks / motion keep their own shot.
  if (hasMarks(a) || hasMarks(b)) return { ok: false, why: "marks" };

  // Check for unsafe object types or moving vehicle/boat rides crossing the boundary
  const movingIds = new Set();
  for (const st of [a.stage, b.stage]) {
    for (const o of st.objects || []) {
      if (UNSAFE_OBJ_TYPES.has(o.type)) return { ok: false, why: `obj:${o.type}` };
      if ((o.type === "vehicle" || o.type === "boat" || o.type === "tandem_heli") && (o.from || o.to || o.keys || o.moves || o.path || (action && o.legs))) {
        // action fusing (integration pass 2026-11-29, cast.json `fuse_action: 1`): a moving road vehicle / tractor with an id is ONE object
        // across the take (its moves / path legs / timed keys merged in fuseRun, which keeps the cut on a jump, a face flip or a key it
        // cannot merge); boats / helicopters keep the cut
        if (!(action && VEH_FUSE.has(o.type) && o.id && !o.from && !o.to && !o.keys)) return { ok: false, why: `moving:${o.type}` };
      }
      if (o.type === "phone_ui" || o.type === "screen" || o.type === "tablet_ui") {
        return { ok: false, why: `ui:${o.type}` };
      }
      if (o.id && (o.type === "vehicle" || o.type === "boat" || o.type === "tandem_heli")) movingIds.add(o.id);
    }
  }
  // Riders: static mg_post gunners or unchanged static seats fuse cleanly; block only if an actor boards/exits/changes ride or uses rideOn windows
  const rideMap = (st) => new Map((st.actors || []).filter((x) => x.ride || x.rideOn || x.seat).map((x) => [idOf(x), JSON.stringify({ r: x.ride, s: x.seat, on: x.rideOn })]));
  const rA = rideMap(a.stage), rB = rideMap(b.stage);
  for (const [k, v] of rA) if (/\"on\":/.test(v) || (rB.has(k) && rB.get(k) !== v)) return { ok: false, why: "rider-change" };
  for (const [k, v] of rB) if (/\"on\":/.test(v)) return { ok: false, why: "rider-window" };
  // Block if someone is riding a vehicle/boat/heli that only exists in one of the two shots
  for (const st of [a.stage, b.stage]) {
    for (const x of st.actors || []) {
      if (x.ride && typeof x.ride === "string" && movingIds.has(x.ride)) {
        const other = st === a.stage ? b.stage : a.stage;
        if (!(other.actors || []).some((y) => idOf(y) === idOf(x) && y.ride === x.ride)) return { ok: false, why: "rider-board" };
      }
    }
  }
  const shotHasMelee = (st) => (st.actors || []).some((x) => (x.do || []).some((q) => q.strike || q.combo || q.fend || q.pin || q.trip || q.takedown || q.clinch || q.slam));
  // Pre-computed melee strike reach assumes exact shot-start positions (no accumulated step-ins/slides from previous shots):
  // keep any boundary entering a melee strike shot clean unless hand-authored as a Master Take.
  // action fusing: the boundary is allowed and fuseRun measures every blow of the entered shot against its solo render (melee guard)
  if (shotHasMelee(b.stage) && !action) {
    return { ok: false, why: "melee-reach" };
  }
  return { ok: true };
}

function fuseRun(E, runShots, cast, worldVars, fopts = {}) {
  const preroll = !!fopts.preroll, trace = fopts.trace || null, action = !!fopts.action;
  const m54 = !!fopts.m54; // motion 54 (H2-E041 fix pass): walks kept, absolute step times shifted, risers kept, support once — older episodes fuse as before
  const castChars = cast.characters || {};
  const t0 = runShots[0].start;
  const t1 = runShots[runShots.length - 1].end;
  const totalDur = Math.max(0.5, r3(t1 - t0));
  const masterId = runShots[0].id;
  const firstSt = clone(runShots[0].stage);
  const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0));

  // 1. Mount and measure EVERY shot in the run individually first so we know exact start/end camera & actor states
  const measured = [];
  for (let j = 0; j < runShots.length; j++) {
    const s = runShots[j];
    const d = durOf(s);
    const off = r3(s.start - t0);
    const S = E.mountShot(s, d);
    E.render(S, 0, s.start);
    const cam0 = camRect(S);
    const startSnap = new Map();
    for (const A of S.list) {
      if (A.cur) { const bx = figureBox(A.F); startSnap.set(idOf(A), { x: A.cur.x, y: A.cur.y, face: numFace(A.cur.face) || 1, pose: poseStr(A.cur.pose), prop: A.cur.prop, expr: A.cur.expr, ground: A.cur.ground, hidden: !!A.cur.hidden, shown: shown(A), h: bx ? bx.h : 200 }); }
    }
    E.render(S, Math.max(0, d - 1 / 30), s.start + Math.max(0, d - 1 / 30));
    const cam1 = camRect(S);
    const endSnap = new Map();
    for (const A of S.list) {
      if (A.cur) {
        const bx = figureBox(A.F);
        endSnap.set(idOf(A), {
          x: A.cur.x, y: A.cur.y, face: numFace(A.cur.face) || 1, pose: poseStr(A.cur.pose),
          prop: A.cur.prop, expr: A.cur.expr, ground: A.cur.ground, hidden: !!A.cur.hidden,
          shown: shown(A), h: bx ? bx.h : 200, dead: downAt(A, d),
          inFrame: inRect(cam1.r, A.cur.x, A.cur.y, bx ? bx.h : 200),
        });
      }
    }
    measured.push({ s, j, d, off, S, cam0, cam1, startSnap, endSnap, cast });
  }

  // POP guard (2026-11-27 audit: 23 figures appeared out of nowhere inside E040 takes): at boundary j the viewer sees the previous
  // shot's last framing gliding into shot j's first one — anything that would first appear inside either view keeps the cut there.
  const splits = new Map(); // j -> [why]
  const addSplit = (j, why) => { if (!splits.has(j)) splits.set(j, []); splits.get(j).push(why); };
  const seenAt = (j, x, y, h) => {
    if (j <= 0 || x == null || y == null) return false;
    const rs = [measured[j - 1].cam1.r, measured[j].cam0.r];
    return rs.some((r) => x > r[0] - 0.2 * h && x < r[2] + 0.2 * h && y > r[1] + 4 && y - h < r[3] - 4);
  };
  const objSeenAt = (j, o) => {
    if (j <= 0) return false;
    if (o.x == null || o.y == null) return true; // frame-wide (smoke, precip, glow …): a new one is a visible change
    const rs = [measured[j - 1].cam1.r, measured[j].cam0.r];
    return rs.some((r) => o.x > r[0] - 60 && o.x < r[2] + 60 && o.y > r[1] - 60 && o.y < r[3] + 260);
  };

  // 2. Camera spline (`cam.keys`) — silky continuous curve across the whole run, smoothly bridging any cut delta
  const camKeys = [];
  const pushCam = (t, c) => {
    const pt = [r1(c.x), r1(c.y), +c.z.toFixed(4)];
    if (camKeys.length && Math.abs(camKeys[camKeys.length - 1][0] - t) < 0.04) {
      camKeys[camKeys.length - 1] = [r2(t), pt];
    } else {
      camKeys.push([r2(t), pt]);
    }
  };
  for (const m of measured) {
    const C = m.s.stage.cam || {};
    if (m.j === 0) {
      pushCam(0, m.cam0);
    } else {
      const prev = camKeys[camKeys.length - 1][1];
      const dist = Math.hypot(m.cam0.x - prev[0], m.cam0.y - prev[1]);
      const zr = Math.abs(Math.log((m.cam0.z || 1) / (prev[2] || 1)));
      // If shot j starts at a different framing than shot j-1 ended on, glide smoothly over 0.7s instead of jumping!
      if (dist > 6 || zr > 0.015) {
        // calm camera (SHOT_GUIDE §4): a big re-frame glides longer (0.75 s → 1.3 s) instead of whipping across the plate
        const fw = Math.max(200, (m.cam0.r && m.cam0.r[2] - m.cam0.r[0]) || 1920);
        const big = Math.min(1, dist / fw + zr / 0.6);
        const glideT = Math.min(m.off + 0.75 + 0.55 * big, m.off + m.d * 0.45);
        pushCam(glideT, m.cam0);
      }
    }
    // Preserve any internal mid-shot cam.keys
    if (Array.isArray(C.keys) && C.keys.length > 2) {
      for (let ki = 1; ki < C.keys.length - 1; ki++) {
        const kt = typeof C.keys[ki][0] === "string" ? (parseFloat(C.keys[ki][0]) / 100) * m.d : C.keys[ki][0];
        if (kt > 0.1 && kt < m.d - 0.1) {
          const kv = C.keys[ki][1];
          pushCam(m.off + kt, { x: kv[0], y: kv[1], z: kv[2] || 1 });
        }
      }
    }
    pushCam(m.off + m.d, m.cam1);
  }

  // 3. Actors — fuse persistent actors, chain adjacent `go` steps seamlessly, deduplicate corpses, rename reused zombie keys
  const masterActors = []; // [{ actor, key, who, base, isZ, dead, lastEnd, lastShotJ, lastGoEnd, hidden }]
  const byKey = new Map();
  const usedKeys = new Set();
  const keyMaps = measured.map(() => new Map()); // per-shot oldKey -> newKey

  const allocKey = (wanted, j) => {
    if (!usedKeys.has(wanted)) { usedKeys.add(wanted); return wanted; }
    let k = `${wanted}__s${j}`;
    let n = 2;
    while (usedKeys.has(k)) k = `${wanted}__s${j}_${n++}`;
    usedKeys.add(k);
    return k;
  };

  for (const m of measured) {
    const rawActors = m.s.stage.actors || [];
    const matchedThisShot = new Set();
    const kmap = keyMaps[m.j];

    for (const rawA of rawActors) {
      const a = resolvePct(clone(rawA), m.d);
      const rawKey = idOf(a);
      const isZ = isZombieActor(a, castChars, worldVars);
      const aStartsDown = startsDown(a);
      const stSnap = m.startSnap.get(rawKey);
      const enSnap = m.endSnap.get(rawKey);

      // Try matching an existing master actor
      let M = byKey.get(rawKey);
      if (M && matchedThisShot.has(M)) M = null;
      if (!M && !isZ) {
        // Non-zombie unique cast match by base `who`
        const cands = masterActors.filter((x) => !matchedThisShot.has(x) && x.base === baseOf(a.who) && !x.dead);
        if (cands.length === 1 && rawActors.filter((r) => baseOf(r.who) === baseOf(a.who)).length === 1) M = cands[0];
      }

      // Case 1: Existing master actor is ALREADY DEAD
      // motion 54: a copy lying there that gets up in this shot (`rise` / `getup` / `emerge`) is the same figure going on — its steps stay
      if (M && M.dead && m54 && aStartsDown && wakes(a)) M.dead = false;
      if (M && M.dead) {
        if (aStartsDown) {
          // Shot j just copy-pasted the dead corpse from shot j-1 — skip duplicating it!
          matchedThisShot.add(M);
          continue;
        }
        // Planner reused the key (e.g. "z1") for a BRAND NEW live zombie! Allocate a fresh key and remap refs in shot j!
        M = null;
      }

      // Also check if `aStartsDown` is a corpse copy matching ANY already-dead zombie within 95 px (even if renamed)
      if (!M && isZ && aStartsDown) {
        const nearDead = masterActors.find((x) => x.dead && x.isZ && !matchedThisShot.has(x) && x.lastEnd && Math.hypot(x.lastEnd.x - a.x, x.lastEnd.y - a.y) < 95);
        if (nearDead) {
          matchedThisShot.add(nearDead);
          if (rawKey !== nearDead.key) kmap.set(rawKey, nearDead.key);
          continue;
        }
      }

      if (!M) {
        // Brand new actor entering in shot j — inside the view it would pop in: keep the cut
        if (m.j > 0 && !hiddenAtCut(a) && stSnap && (stSnap.shown || earlyShow(a)) && seenAt(m.j, stSnap.x, stSnap.y, stSnap.h)) addSplit(m.j, `pop:${rawKey}`);
        const finalKey = allocKey(rawKey, m.j);
        if (finalKey !== rawKey) kmap.set(rawKey, finalKey);
        const actorObj = { ...a, key: finalKey };
        for (const k of ["enter", "exit"]) if (a[k] && typeof a[k].at === "number") actorObj[k] = { ...a[k], at: r3(a[k].at + m.off) }; // unpop pass: on the take clock
        if (m54) shiftActorTimes(actorObj, m.off);
        const shiftedDo = (a.do || []).map((q) => shiftStep(q, m.off, m.d, kmap, m54));
        if (m.j > 0) {
          // a later entrant stays hidden until its boundary (a planned hidden start keeps only its own `show`: no 1-frame flash)
          actorObj.hidden = true;
          if (!startsHidden(a)) shiftedDo.unshift({ t: r3(Math.max(0, m.off - 0.02)), show: true });
        }
        actorObj.do = shiftedDo.sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
        const rec = {
          actor: actorObj, key: finalKey, who: a.who, base: baseOf(a.who), isZ: isZ || (a.do || []).some((q) => q && q.turn), // turn pass (motion 53): it ends this shot one of the dead
          // NEVER mark a living human lying/wounded (e.g. tanner on a stretcher) as dead — only dead zombies!
          // motion 54: one of the dead lying ALIVE at the shot's end (`down { alive }`), or up again after a rise, is not a corpse
          dead: isZ ? !(m54 && enSnap && ((enSnap.dead && enSnap.dead.alive) || (!enSnap.dead && wakes(a)))) && (!!(enSnap && enSnap.dead && !enSnap.dead.alive) || aStartsDown) : (a.do || []).some((q) => q && q.turn) && !!(enSnap && enSnap.dead && !enSnap.dead.alive),
          lastEnd: enSnap, lastShotJ: m.j, hidden: !!(enSnap && enSnap.hidden),
          lastGoEnd: lastGoEndTime(actorObj.do),
        };
        masterActors.push(rec);
        byKey.set(finalKey, rec);
        matchedThisShot.add(rec);
        continue;
      }

      // Case 2: Continuing an EXISTING live actor M into shot j!
      matchedThisShot.add(M);
      if (rawKey !== M.key) kmap.set(rawKey, M.key);

      const prevEnd = M.lastEnd || { x: M.actor.x, y: M.actor.y, face: M.actor.face || 1, pose: poseStr(M.actor.pose), prop: M.actor.prop, expr: M.actor.expr, ground: M.actor.ground };
      const curStart = stSnap || { x: a.x, y: a.y, face: a.face || 1, pose: poseStr(a.pose), prop: a.prop, expr: a.expr, ground: a.ground };
      const newSteps = [];

      // If M was hidden at end of previous shot and now appears, show it
      if (M.hidden && !hiddenAtCut(a)) {
        if (stSnap && (stSnap.shown || earlyShow(a)) && seenAt(m.j, stSnap.x, stSnap.y, stSnap.h)) addSplit(m.j, `pop:${M.key}`);
        newSteps.push({ t: r3(m.off), show: true });
        M.hidden = false;
      }

      // Ground change
      if ((a.ground || null) !== (prevEnd.ground || null) && a.ground !== undefined) {
        newSteps.push({ t: r3(m.off), ground: a.ground });
      }
      // Prop change
      if (JSON.stringify(a.prop ?? null) !== JSON.stringify(prevEnd.prop ?? null) && a.prop !== undefined) {
        newSteps.push({ t: r3(m.off), prop: a.prop });
      }
      // Facing change — NEVER emit if actor has a go / strike / combo / gunfire / face step within 1.25 s (avoids FLIP)
      const shiftedDo = (a.do || []).map((q) => shiftStep(q, m.off, m.d, kmap, m54));
      // motion 54: a lying figure's copy restates its `down` at the shot start — it is already lying there the same way: no second fall (foley)
      if (m54 && aStartsDown) {
        const dn = downAt(M.actor, m.off);
        if (dn) for (let i = shiftedDo.length - 1; i >= 0; i--) {
          const q = shiftedDo[i];
          if (q.down && typeof q.t === "number" && q.t <= m.off + 0.06 && (typeof q.down === "object" ? q.down.style ?? "back" : q.down === true ? "back" : q.down) === (dn.style ?? "back") && !!(q.down.alive) === !!dn.alive) {
            if (Object.keys(q).every((k) => k === "t" || k === "down")) shiftedDo.splice(i, 1); else delete q.down;
          }
        }
      }
      // motion 54: the torch beam's aim keys planned on this shot's copy go on (the take kept only the first shot's aim, E041 sh_s2_047..049);
      // its window: a later `until` replaces the earlier one. A beam first written in a later shot is left alone (the earlier shots had none).
      if (m54 && a.beam && typeof a.beam === "object" && M.actor.beam && typeof M.actor.beam === "object") {
        const nb = shiftActorTimes({ beam: clone(a.beam) }, m.off).beam, ob = M.actor.beam, B = { ...ob };
        if (Array.isArray(nb.aim) && nb.aim.length) B.aim = [...(Array.isArray(ob.aim) ? ob.aim.filter((k) => !Array.isArray(k) || k[0] < m.off - 1e-3) : []), ...nb.aim];
        if (nb.until != null) B.until = nb.until;
        M.actor.beam = B;
      }
      // Expression change. Round 2 (2026-12-03, H2-E041 sh_s10_024): a `feel` step at the shot's start sets the face over the actor's
      // own `expr` (motion 28) — but an expr step at the SAME time wins over the feel's, so the take's step goes in just before it
      // A top-level `feel` on this shot's copy (H2-E041 sh_s1_152_1) is the same thing at its start: it rides on the take as a step when the
      // take's feel differs; when the take already has that feel, the feel keeps the face and the copy's `expr` is not stepped over it
      let feelSame = false;
      if (a.feel !== undefined) {
        let fv = M.actor.feel;
        for (const q of M.actor.do) if (q && typeof q.t === "number" && q.t <= m.off + 1e-3 && q.feel !== undefined) fv = q.feel;
        feelSame = JSON.stringify(fv ?? null) === JSON.stringify(a.feel ?? null) && !!a.feel && !(typeof a.feel === "object" && a.feel.expr === false); // a feel with expr: false leaves the face to `expr`
        if (!feelSame && !shiftedDo.some((q) => q && q.feel !== undefined && typeof q.t === "number" && q.t <= m.off + 1e-3)) newSteps.push({ t: r3(m.off), feel: clone(a.feel) });
      }
      if (a.expr && a.expr !== prevEnd.expr && !feelSame) {
        const feel0 = a.feel !== undefined || shiftedDo.some((q) => q && q.feel !== undefined && typeof q.t === "number" && q.t <= m.off + 1e-3);
        newSteps.push({ t: feel0 ? r3(Math.max(0, m.off - 0.001)) : r3(m.off), expr: a.expr });
      }
      // round 3 (E040 fight-read FLIP: mercer sh_s1_021 8.48 → 9.53, you sh_s3_018 2.80 → 3.69): a cut used to hide a turn back at the
      // start of the next shot; inside a take two turns within 1.2 s are a spin on the spot. Hold the planned turn until 1.25 s after the
      // last one when that still lands before the figure's next action in this shot.
      {
        const lastFace = [...M.actor.do].reverse().find((q) => q && typeof q.t === "number" && q.t <= m.off + 1e-3 && numFace(q.face));
        const ft = shiftedDo.find((q) => typeof q.t === "number" && q.t <= m.off + 1.2 && numFace(q.face));
        if (lastFace && ft && numFace(ft.face) !== numFace(lastFace.face) && ft.t - lastFace.t < 1.25) {
          const want = r3(lastFace.t + 1.25);
          const nextAct = shiftedDo.find((q) => q !== ft && typeof q.t === "number" && q.t > ft.t && (q.go || q.strike || q.combo || q.shove || q.kick || q.aim || q.fire));
          const shoots = (m.s.stage.objects || []).some((o) => o.type === "gunfire" && o.actor === rawKey && (o.shots || []).some((x) => typeof x === "number" && x + m.off < want + 0.1));
          if (want < m.off + m.d - 0.2 && (!nextAct || nextAct.t > want + 0.05) && !shoots) ft.t = want;
        }
      }
      // a dead one's first move in this shot that only nudges it back (≤ 0.4 figure heights / 12 px from where it stands) turns it round for a
      // moment (E040 sh_s4_005 z20: 13 px back, then the charge) — fold it into the next move, which then starts when it did
      if (isZ) {
        const gs = shiftedDo.filter((q) => q.go && Array.isArray(q.go.to) && typeof q.t === "number").sort((p, q) => p.t - q.t);
        const g0 = gs[0], g1 = gs[1], hh = Math.max(40, (prevEnd && prevEnd.h) || 200);
        if (g0 && g1 && g0.t <= m.off + 0.3 && Math.hypot(g0.go.to[0] - prevEnd.x, (g0.go.to[1] ?? prevEnd.y) - prevEnd.y) < Math.max(12, 0.4 * hh) && g1.t - (g0.t + (g0.go.dur || 0.6)) < 0.15) {
          g1.go = { ...g1.go, dur: r2((g1.go.dur || 0.6) + (g1.t - g0.t)) }; g1.t = g0.t;
          shiftedDo.splice(shiftedDo.indexOf(g0), 1);
        }
      }
      const firstGo = shiftedDo.find((q) => q.go && typeof q.t === "number");
      const ACT = /^(strike|fend|pin|combo|shoot|gunfire|trip|takedown|clinch|slam|grip|grab|kick|stab|shove|push|attack)$/;
      const hasEarlyTurnOrAct = shiftedDo.some((q) => typeof q.t === "number" && q.t <= m.off + 1.25 && (q.go || q.face !== undefined || Object.keys(q).some((k) => ACT.test(k))))
        || (m.s.stage.objects || []).some((o) => o.type === "gunfire" && o.actor === rawKey);
      if (numFace(a.face) && numFace(prevEnd.face) && numFace(a.face) !== numFace(prevEnd.face)) {
        if (!hasEarlyTurnOrAct) newSteps.push({ t: r3(m.off + 0.02), face: a.face });
      }

      let bridged = false;
      // Skip position-reconciliation walk for seated / riding actors (mg_post gunners, seated drivers)
      const isRider = !!(a.ride || a.seat || M.actor.ride || M.actor.seat);
      const keepY = !(a.ground || prevEnd.ground);
      const dist = Math.hypot(curStart.x - prevEnd.x, keepY ? curStart.y - prevEnd.y : 0);
      const hasMeleeInShot = shiftedDo.some((q) => q.strike || q.combo || q.fend || q.pin || q.trip || q.takedown || q.clinch || q.slam);
      // Check if any OTHER living actor in shot j starts/moves near prevEnd — if so, reconcile cleanly so allies never overlap!
      const nearOtherLiving = !isZ && rawActors.some((o) => idOf(o) !== rawKey && !isZombieActor(o, castChars, worldVars) && Math.hypot((o.x ?? 0) - prevEnd.x, (o.y ?? 0) - prevEnd.y) < 65);

      if (isRider) {
        // Keep rider steps cleanly shifted; never inject a walk
      } else if (!isZ && M.lastGoEnd != null && firstGo && Math.abs(m.off - M.lastGoEnd) <= 0.25 && firstGo.t - m.off <= 0.25) {
        // CONTINUOUS MOTION: snap living actor's next `go` right onto `M.lastGoEnd` (0.00 s gap) so `actorState` preserves speed & walk phase!
        firstGo.t = r3(Math.min(firstGo.t, M.lastGoEnd));
      } else if (isZ && firstGo && firstGo.go && Array.isArray(firstGo.go.to)) {
        // Keep zombie charge speed exact when starting from prevEnd instead of curStart (avoids fight-read SLOW)
        const origDist = Math.hypot(firstGo.go.to[0] - curStart.x, (firstGo.go.to[1] ?? curStart.y) - curStart.y);
        const actualDist = Math.hypot(firstGo.go.to[0] - prevEnd.x, (firstGo.go.to[1] ?? prevEnd.y) - prevEnd.y);
        if (origDist > 10 && actualDist > 10 && firstGo.go.dur != null) {
          firstGo.go.dur = r2(Math.max(0.25, firstGo.go.dur * (actualDist / origDist)));
        }
      } else {
        // Position reconciliation: reconcile if real drift > 24 px (or > 6 px before melee / near another ally) and no early `go` already moves them
        const minDrift = (hasMeleeInShot || nearOtherLiving) ? 6 : 24;
        if (dist > minDrift && !(firstGo && firstGo.t <= m.off + 0.6)) {
          const firstAct = shiftedDo.find((q) => typeof q.t === "number" && Object.keys(q).some((k) => ACT.test(k)));
          let dur = Math.min(1.0, Math.max(0.25, dist / (dist > 170 ? 310 : 150)));
          const lim = Math.min(firstGo ? firstGo.t - m.off - 0.06 : 99, firstAct ? firstAct.t - m.off - 0.08 : 99);
          dur = Math.min(dur, lim);
          let tStart = m.off + 0.01, pre = 0, absorb = false;
          // JUMP guard (round 3, 2026-11-27: E040 sh_s1_040..044 Tanner, a bad right leg, sat on the floor and slid 361 px in 0.56 s):
          // a bridge walk is only for someone who can walk there believably — on their feet, no bad leg, not bound, at a human pace.
          // Seated / lying / bound / bad-leg figures always keep the cut (the camera may pan onto them later in the shot); a bridge that
          // is only too fast keeps the cut when the viewer can see it, off-frame it stays an invisible walk.
          const h = Math.max(40, prevEnd.h || curStart.h || 200);
          const why = [];
          const wasHidden = !!prevEnd.hidden || prevEnd.shown === false; // nobody saw where it ended: a re-entry, not a slide
          const grounded = GROUNDED.test(prevEnd.pose || "") || GROUNDED.test(curStart.pose || "");
          const tied = !!(a.bound || M.actor.bound), badLeg = !tied && hasBadLeg(M, a, m);
          if (grounded) why.push("pose");
          if (tied || badLeg) why.push("injury");
          let idle = null;
          if (preroll && !wasHidden) {
            // BRIDGE v2 (opt-in `fuse_preroll`, 2026-11-28; take-lab on E040: most "jump" cuts were 8–45 px drifts, cut only because a
            // 0.25 s correction counted as "fast"):
            //  · a drift ≤ 0.1 figure heights is absorbed — the figure stays where it stood (nobody sees 14 px; a slide would show);
            //  · a drift ≤ 0.3 figure heights by someone on their feet is a step — a bad leg limps it, no cut;
            //  · PRE-ROLL: the walk sets off in the idle tail of the shot before (after its last step there has finished) and arrives
            //    as the next line starts, instead of eating the head of that line (the action written for the clause came late);
            //  · "fast" means fast: over 3 figure heights / s, or a long way in under 0.4 s.
            const tiny = Math.max(14, 0.1 * h), small = 0.3 * h;
            if (dist <= tiny) { absorb = true; why.length = 0; }
            else if (dist <= small && !grounded && !tied) why.length = 0;
            if (!absorb && !why.length) {
              idle = idleFrom(M, m, measured, keyMaps);
              const pace = badLeg ? 90 : dist > 170 ? 260 : 150;
              const natural = Math.min(1.6, Math.max(0.35, dist / pace));
              const earliest = Math.max(idle + 0.12, m.off - PREROLL_MAX, m.off - (m.j > 0 ? measured[m.j - 1].d : 0) + 0.3);
              // arrive as the line starts when the tail allows it, at the latest 0.3 s in (and before the shot's first action)
              const arriveBy = Math.min(Math.max(earliest + natural, m.off + 0.05), m.off + Math.max(0, Math.min(lim, 0.3)));
              const st = Math.max(earliest, arriveBy - natural);
              if (arriveBy - st > dur) { tStart = Math.min(st, m.off + 0.01); dur = arriveBy - tStart; pre = Math.max(0, m.off - tStart); }
            }
          }
          const speed = dist / Math.max(0.05, dur);
          const fast = preroll ? speed > 3.0 * h || (dur < 0.4 && dist > 0.3 * h) : dur < 0.4 || speed > 3.0 * h;
          const visible = seenAt(m.j, prevEnd.x, prevEnd.y, h) || seenAt(m.j, curStart.x, curStart.y, h);
          if (fast && visible && !absorb) why.push("speed");
          if (absorb) {
            // stays put: the next shot's steps start from where it stood
          } else if (why.length && !wasHidden) addSplit(m.j, `jump:${M.key}(${why.join("+")})`);
          else if (wasHidden) {
            // hidden at the end of the shot before: move it to its planned start while still hidden (it shows at m.off) — a walk after the
            // show would slide it across the picture
            newSteps.push({ t: r3(Math.max(0, m.off - 0.05)), go: { to: [Math.round(curStart.x), keepY ? Math.round(curStart.y) : Math.round(prevEnd.y)], gait: "walk", dur: 0.03 } });
          } else if (dur >= 0.16 && dist / dur <= 750) {
            newSteps.push({ t: r3(tStart), go: { to: [Math.round(curStart.x), keepY ? Math.round(curStart.y) : Math.round(prevEnd.y)], gait: dist / dur > 230 ? "run" : "walk", dur: r2(dur) } });
            bridged = true;
          }
          if (trace) trace.push({ at: m.s.id, key: M.key, dist: Math.round(dist), dur: r2(dur), pre: r2(pre), speedH: r2(speed / h), lim: r2(Math.min(lim, 99)), split: why.length && !wasHidden && !absorb ? why.join("+") : null, absorb, idle: idle == null ? null : r2(idle - m.off), dropped: !absorb && !why.length && !wasHidden && !(dur >= 0.16 && dist / dur <= 750) });
        }
      }

      // Pose transition (only when pose string genuinely changed and not immediately overwritten within 0.85 s — avoids JITTER)
      const np = poseStr(a.pose), pp = poseStr(prevEnd.pose);
      const hasEarlyPose = shiftedDo.some((q) => typeof q.t === "number" && q.t <= m.off + 0.85 && (q.pose || q.brace || q.cycle || q.go || Object.keys(q).some((k) => ACT.test(k))));
      if (np && np !== pp && !hasEarlyPose) {
        // pre-roll: an idle figure settles into the new pose as the line before ends, so it holds it when the next line starts
        const pt = preroll && !bridged && !M.hidden ? Math.max(m.off - 0.28, idleFrom(M, m, measured, keyMaps) + 0.05) : m.off;
        newSteps.push({ t: r3(Math.min(m.off, pt)), pose: np, blend: 0.28 });
      }

      // unpop pass (2026-12-01): a crowd hand-off written on this shot's copy rides on the take's actor, `at` on the take clock
      // (`at` = the copy's own entry show / exit hide when it has none) — never added when the shot has none (takes stay as they were)
      for (const k of ["enter", "exit"]) {
        if (!a[k]) continue;
        const ownT = typeof a[k].at === "number" ? a[k].at : (() => { const L = (a.do || []).filter((q) => q && (k === "enter" ? q.show : q.hide) && typeof q.t === "number" && q.t >= 0.02).map((q) => q.t).sort((x, y) => x - y); return L.length ? (k === "enter" ? L[0] : L[L.length - 1]) : null; })();
        if (ownT != null) M.actor[k] = { ...a[k], at: r3(ownT + m.off) };
      }
      M.actor.do.push(...newSteps, ...shiftedDo);
      M.actor.do.sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
      M.lastEnd = enSnap || M.lastEnd;
      M.lastShotJ = m.j;
      M.hidden = !!(enSnap && enSnap.hidden);
      if ((a.do || []).some((q) => q && q.turn)) M.isZ = true; // turn pass (motion 53): one of the dead from this shot on
      if ((isZ || M.isZ) && enSnap && enSnap.dead && !enSnap.dead.alive) M.dead = true;      M.lastGoEnd = lastGoEndTime(M.actor.do);
    }

    // Any live actor from an earlier shot NOT present in shot j: if off-frame, hide cleanly at off_j
    for (const M of masterActors) {
      if (matchedThisShot.has(M) || M.dead || M.hidden) continue;
      if (M.lastEnd && !M.lastEnd.inFrame) {
        M.actor.do.push({ t: r3(m.off), hide: true });
        M.hidden = true;
      }
    }
  }

  // Second pass: remap any cross-actor references inside steps that targeted an actor renamed later in the same shot
  // (already done per-shot via `kmap` for actors processed before; do a quick pass on each shot's steps if needed — handled cleanly by remapping AFTER collecting kmap!)
  // Wait: let's guarantee every shot j's steps & objects see the COMPLETE kmap[j] by building kmap[j] BEFORE shifting!
  // (Since zombie waves are usually listed AFTER heroes in actors[], let's run a lightweight remap on steps added in shot j!)
  for (const m of measured) {
    const kmap = keyMaps[m.j];
    if (!kmap.size) continue;
    for (const M of masterActors) {
      M.actor.do = M.actor.do.map((q) => (q && STEP_SRC.get(q) === m.off ? remapActorRefs(q, kmap) : q));
    }
  }
  // motion 54 (E041 sh_s5_061..064: Sam rode along under the dead): each shot restates `support: { target }` at its start; in one take every
  // copy opened ANOTHER support (the engine stacks them, a later `support: null` lets go of only the last one) — a support of the target the
  // figure already holds is dropped, so it is applied once and one `support: null` ends it
  if (m54) {
    for (const M of masterActors) {
      let open = null;
      M.actor.do = M.actor.do.filter((q) => {
        if (!q || q.support === undefined) return true;
        const tg = q.support && typeof q.support === "object" ? q.support.target : null;
        if (tg && tg === open) return false;
        open = tg;
        return true;
      });
    }
  }

  // 4. Crowds — merge matching crowds across shots into ONE continuous crowd with `phases` and shifted `kill` waves (ZERO seed teleports!)
  const masterCrowds = [];
  const notes = []; // round 2: what a later member planned that the take shows otherwise without a cut (report `notes`)
  const reactRaw = new WeakMap(); // round 2: a crowd's `react` as its shot wrote it (before the take-clock shift) — copies of it are no change
  for (const m of measured) {
    const cList = m.s.stage.crowd || [];
    for (let ci = 0; ci < cList.length; ci++) {
      const C = resolvePct(clone(cList[ci]), m.d);
      if (m.j === 0 || ci >= masterCrowds.length) {
        // First appearance of this crowd slot
        if (m.j > 0) {
          // Shift its own phases/kills by +off
          if (Array.isArray(C.phases)) C.phases = C.phases.map((p) => ({ ...p, at: r3((p.at || 0) + m.off) }));
          if (C.kill) {
            const ks = Array.isArray(C.kill) ? C.kill : [C.kill];
            C.kill = ks.map((W) => ({ ...W, at: r3((W.at || 0) + m.off) }));
          }
          if (C.at == null) C.at = r3(m.off);
          // round 2 (2026-12-03): its heads turning / jerks / freezes / reaction on the take clock too
          for (const k of CROWD_TIMED) if (Array.isArray(C[k])) C[k] = C[k].map((e) => shiftTimed(e, m.off));
          if (C.react && typeof C.react === "object" && typeof C.react.at === "number") { const raw = JSON.stringify(C.react); C.react = { ...C.react, at: r3(C.react.at + m.off) }; reactRaw.set(C, raw); }
        }
        masterCrowds.push(C);
      } else {
        const MC = masterCrowds[ci];
        if (MC.kind === C.kind && (MC.mix || "") === (C.mix || "") && (MC.layer || "") === (C.layer || "")) {
          // round 2: what the take cannot show for this member keeps the cut — another drawn identity, a reaction the master already has
          // another of (a crowd planned somewhere the take's crowd is not is only a report note, below)
          // (the cut piece after it is fused again on its own: the master adopts the value so the next members are not cut a second time)
          for (const k of CROWD_FIXED) if (C[k] !== undefined && JSON.stringify(C[k]) !== JSON.stringify(MC[k] ?? null)) { addSplit(m.j, `crowd-${k}:${ci}`); MC[k] = clone(C[k]); }
          if (C.react !== undefined && JSON.stringify(C.react) !== (reactRaw.get(MC) ?? JSON.stringify(MC.react ?? null))) {
            if (MC.react == null && C.react && typeof C.react === "object") { MC.react = typeof C.react.at === "number" ? { ...C.react, at: r3(C.react.at + m.off) } : clone(C.react); reactRaw.set(MC, JSON.stringify(C.react)); }
            else { addSplit(m.j, `crowd-react:${ci}`); MC.react = clone(C.react); reactRaw.delete(MC); }
          }
          {
            const was = crowdWhere(MC, m.off - 0.01), a = C.area;
            if (was && Array.isArray(a)) {
              const want = [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2];
              // not a cut (E040: most re-drawn areas are a wave the take's crowd already walks into): a note in the report for the planner
              if (Math.hypot(was[0] - want[0], was[1] - want[1]) > Math.max(80, 0.5 * Math.abs(a[2] - a[0]))) notes.push({ at: m.s.id, why: `crowd[${ci}] planned at ${Math.round(want[0])},${Math.round(want[1])}, the take's crowd stands at ${Math.round(was[0])},${Math.round(was[1])} (seed / members of ${runShots[0].id})` });
            }
          }
          // Merge shot j's movement into MC.phases (keeping MC's original seed & members — ZERO teleport!)
          const phase = { at: r3(m.off), behavior: C.behavior || MC.behavior || "still" };
          if (C.go) phase.go = C.go;
          if (C.face) phase.face = C.face;
          if (C.gait) phase.gait = C.gait;
          if (C.enter_water) phase.enter_water = C.enter_water;
          // round 2: the member's own pose / panic / expr / amp / cycle / restless (a phase inherits the crowd's base, not the phase before)
          const own = {};
          for (const k of CROWD_PHASE_KEYS) if (C[k] !== undefined && JSON.stringify(C[k]) !== JSON.stringify(MC[k] ?? null)) own[k] = C[k];
          Object.assign(phase, own);
          // round 2 (Part 1 fix agent, sh_s1_203_2 → sh_s1_204): a member's BASE behavior that is only the copied resting state (idle /
          // still / none, or the crowd's own base) must not stop a crowd still running a move / pour / swarm / follow / paths at the old cut
          // — the run goes on; the member's own `go` or a real behavior change (bang, seat_drop …), or its own phases, still apply
          const run = (() => {
            let P = { behavior: MC.behavior, go: MC.go, at: 0 };
            for (const q of [...(MC.phases || [])].sort((x, y) => (x.at || 0) - (y.at || 0))) if ((q.at || 0) <= m.off + 1e-3) P = q;
            if (/^(swarm|follow|paths|heave)$/.test(P.behavior || "") || P.paths || P.heave) return P;
            if (!/^(move|pour)$/.test(P.behavior || "") || !P.go) return null;
            const end = (P.at || 0) + (P.go.at || 0) + (P.go.dur || 4) * 1.15 + (MC.stagger || 0);
            return m.off < end - 0.05 ? P : null;
          })();
          const restOnly = !C.behavior || /^(idle|still)$/.test(C.behavior) || C.behavior === MC.behavior;
          const ownMoving = Object.keys(own).filter((k) => k !== "restless"); // restless only lives on idle phases
          if (run && restOnly && !C.go && !ownMoving.length) {
            notes.push({ at: m.s.id, why: `crowd[${ci}] keeps its running ${run.behavior || "move"} from ${r2(run.at || 0)} s (this shot's base "${C.behavior || "none"}" not applied at the boundary)` });
          } else (MC.phases ||= []).push(phase);
          if (Array.isArray(C.phases)) {
            MC.phases ||= [];
            for (const p of C.phases) MC.phases.push({ ...own, ...p, at: r3((p.at || 0) + m.off) });
          }
          // round 2: the member's heads turning / jerks / freezes replace the earlier members' entries from the boundary on
          for (const k of CROWD_TIMED) {
            if (!Array.isArray(C[k])) continue;
            const keep = (Array.isArray(MC[k]) ? MC[k] : []).filter((e) => tOfTimed(e) < m.off - 1e-3).map((e) => (k === "freeze" && Array.isArray(e) && e[1] > m.off ? [e[0], r3(m.off), ...e.slice(2)] : e));
            MC[k] = [...keep, ...C[k].map((e) => shiftTimed(e, m.off))];
          }
          if (C.kill) {
            const ks = Array.isArray(C.kill) ? C.kill : [C.kill];
            const prevK = MC.kill ? (Array.isArray(MC.kill) ? MC.kill : [MC.kill]) : [];
            MC.kill = [...prevK, ...ks.map((W) => ({ ...W, at: r3((W.at || 0) + m.off) }))];
          }
        }
      }
    }
  }

  // action fusing: ONE vehicle object per id across the take - moves / path legs / timed keys shifted and joined; a jump between the end of
  // one shot and the start of the next, a 2-D face flip, a path / moves mix or a fixed key that changes keeps the cut (addSplit)
  const vehStart = (q) => (q.legs && q.legs.length && q.legs[0].points ? q.legs[0].points[0] : q.path && q.path.points ? q.path.points[0] : [q.x, q.y]);
  const vehEnd = (q) => { const L = q.legs && q.legs.length ? q.legs[q.legs.length - 1] : q.path; if (L && L.points && L.points.length) return L.points[L.points.length - 1]; const mv = (q.moves || []).filter((x) => x && Array.isArray(x.to)); return mv.length ? mv[mv.length - 1].to : [q.x, q.y]; };
  const pathy = (q) => !!((q.path && q.path.points) || (q.legs && q.legs.length));
  function shiftVeh(rawO, off, dur) {
    const o = clone(rawO);
    for (const [k, v] of Object.entries(o)) {
      if (VEH_FREE.has(k) && k !== "moves") continue;
      if (VEH_RANGES.has(k) && v === true) { o[k] = [[r3(off), r3(off + dur)]]; continue; }
      if (!Array.isArray(v) || !v.length) continue;
      if (Array.isArray(v[0]) && typeof v[0][0] === "number") o[k] = v.map((e) => (VEH_RANGES.has(k) && typeof e[1] === "number" ? [r3(e[0] + off), r3(e[1] + off), ...e.slice(2)] : [r3(e[0] + off), ...e.slice(1)]));
      else if (v[0] && typeof v[0] === "object" && !Array.isArray(v[0])) o[k] = v.map((e) => (e && typeof e === "object" ? { ...e, ...(typeof e.at === "number" ? { at: r3(e.at + off) } : {}), ...(typeof e.t === "number" ? { t: r3(e.t + off) } : {}) } : e));
    }
    if (o.path && o.path.points) o.path = { ...o.path, at: r3((o.path.at ?? 0) + off) };
    if (Array.isArray(o.legs)) o.legs = o.legs.map((g) => ({ ...g, at: r3((g.at ?? 0) + off) }));
    if (o.water_crash && typeof o.water_crash === "object") {
      const wc = { ...o.water_crash };
      if (typeof wc.at === "number") wc.at = r3(wc.at + off);
      if (Array.isArray(wc.gurgle)) wc.gurgle = wc.gurgle.map((v, i) => (i < 2 && typeof v === "number" ? r3(v + off) : v));
      o.water_crash = wc;
    }
    if (o.plow_shove && typeof o.plow_shove === "object") {
      const ps = { ...o.plow_shove };
      if (typeof ps.at === "number" && ps.at >= 0) ps.at = r3(ps.at + off);
      o.plow_shove = ps;
    }
    if (typeof o.until === "number") o.until = r3(o.until + off);
    if (typeof o.at === "number") o.at = r3(o.at + off);
    return o;
  }
  function mergeVehicle(rawO, m) {
    const vk = `${rawO.type}:${rawO.id}`, o = shiftVeh(rawO, m.off, m.d), V = vehByKey.get(vk);
    if (!V) {
      if (m.j > 0) { if (o.at == null) o.at = r3(m.off); if (objSeenAt(m.j, { x: vehStart(o)[0], y: vehStart(o)[1] })) addSplit(m.j, `prop:${rawO.type}`); }
      vehByKey.set(vk, { o, end: vehEnd(o), j: m.j });
      masterObjects.push(o);
      return;
    }
    const X = V.o, why = [];
    const arr = (v) => Array.isArray(v) && (!v.length || Array.isArray(v[0]) || (v[0] && typeof v[0] === "object"));
    const tOf = (e) => (Array.isArray(e) ? e[0] : (e && (e.at ?? e.t)) ?? 0);
    for (const k of new Set([...Object.keys(X), ...Object.keys(o)])) {
      if (VEH_FREE.has(k)) continue;
      if (k === "water_crash") {
        const a = X.water_crash, b = o.water_crash;
        if (b && !a) X.water_crash = b;
        else if (a && b) {
          const at = typeof b.at === "number" && b.at >= m.off - 1e-3 && b.at < a.at ? b.at : a.at;
          const gurgle = Array.isArray(a.gurgle) && Array.isArray(b.gurgle) ? [Math.min(a.gurgle[0], b.gurgle[0]), Math.max(a.gurgle[1], b.gurgle[1])] : (b.gurgle ?? a.gurgle);
          X.water_crash = { ...a, ...b, at, ...(gurgle !== undefined ? { gurgle } : {}) };
        }
        continue;
      }
      if (k === "plow_shove") {
        const a = X.plow_shove, b = o.plow_shove;
        if (b && !a) X.plow_shove = b;
        else if (a && b) {
          if (!a.done && b.done) X.plow_shove = a;
          else if (a.done && !b.done) X.plow_shove = b;
          else if (typeof b.at === "number" && (typeof a.at !== "number" || (b.at >= m.off - 1e-3 && b.at < a.at))) X.plow_shove = { ...a, ...b };
        }
        continue;
      }
      if (k === "steer" && (X.plow_shove || o.plow_shove)) { X.steer = false; continue; }
      const a = X[k], b = o[k];
      if (k === "yaw" && o.plow_shove && o.plow_shove.done && X.plow_shove && !X.plow_shove.done && typeof b === "number" && Math.abs(b - (X.plow_shove.yawTo ?? (typeof a === "number" ? a : 0))) < 1.5) continue;
      if (arr(a) || arr(b)) {
        // timed keys: a scalar on one side is a constant key from that shot's start
        const norm = (v, off) => (v == null ? [] : arr(v) ? v : typeof v === "number" ? [[r3(off), v]] : null);
        const A = norm(a, 0), B = norm(b, m.off);
        if (!A || !B) { why.push(k); continue; }
        // one event written on both shots (a jump / skid that spans the cut, its `at` negative in the later shot) is the SAME event once
        // shifted onto the take clock — kept once, never doubled (2026-12-04, H2-E042 sh_s1_062: a 300 px jump arc drawn twice → carry JUMP)
        const seen = new Set();
        X[k] = [...A, ...B].filter((e) => { const j = JSON.stringify(e); if (seen.has(j)) return false; seen.add(j); return true; }).sort((p, q) => tOf(p) - tOf(q));
      } else if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) why.push(k);
    }
    const psDone = !!(o.plow_shove && o.plow_shove.done);
    const s0 = psDone && Array.isArray(o.plow_shove.to) ? o.plow_shove.to : vehStart(o);
    const expEnd = psDone && X.plow_shove && Array.isArray(X.plow_shove.to) ? X.plow_shove.to : (!psDone && X.plow_shove && !X.plow_shove.done ? [X.x, X.y] : V.end);
    const drift = Math.hypot(s0[0] - expEnd[0], s0[1] - expEnd[1]);
    if (pathy(X) !== pathy(o) && ((X.moves && X.moves.length) || (o.moves && o.moves.length) || pathy(X) || pathy(o))) why.push("path/moves");
    if (drift > 30) why.push(`jump ${Math.round(drift)}px`);
    if (!pathy(o) && (o.face ?? 1) !== (X.face ?? 1)) why.push("face");
    if (why.length) { addSplit(m.j, `vehicle:${rawO.id}(${why.join(",")})`); V.end = vehEnd(o); V.j = m.j; return; }
    if (pathy(o)) { X.legs = [...(X.legs || (X.path ? [X.path] : [])), ...(o.legs || [o.path])]; delete X.path; }
    else if (o.moves && o.moves.length) X.moves = [...(X.moves || []), ...(drift > 0.5 ? [{ at: r3(m.off), dur: 0.12, to: [o.x, o.y], ease: "inOut" }] : []), ...o.moves];
    if (o.until != null) X.until = o.until;
    V.end = X.plow_shove && Array.isArray(X.plow_shove.to) && (X.plow_shove.done || typeof X.plow_shove.at === "number" || psDone) ? X.plow_shove.to : vehEnd(o);
    V.j = m.j;
  }

  // 5. Objects — deduplicate static props, merge door keyframes, time-shift gunfire & events
  const masterObjects = [];
  const doorsByKey = new Map();
  const staticObjs = [];
  const bridgesById = new Map(); // H2-E045 pass B: suspension_bridge per id
  const carriesById = new Map(); // H2-E045 pass J: pair_carry per id
  const setPieces44 = new Map(); // H2-E044 pass B: stateful scene set-pieces + crowd_sea kill waves across a take
  const vehByKey = new Map(); // action fusing: "type:id" -> { o, end: [x, y], j }

  for (const m of measured) {
    const kmap = keyMaps[m.j];
    for (const rawO of m.s.stage.objects || []) {
      const t = rawO.type;
      if (action && VEH_FUSE.has(t) && rawO.id) { mergeVehicle(rawO, m); continue; }
      if (t === "pair_carry" && rawO.id) { // H2-E045 pass J: ONE carry per id across the take (same bearers + load): a later shot's lift / put /
        // onto lands on it (before: two objects with one id — the rider kept riding the first, which never set down)
        const o = shiftObject(rawO, m.off, m.d, kmap, true), ex = carriesById.get(rawO.id);
        if (ex && ex.a === o.a && ex.b === o.b && (ex.load || "crate") === (o.load || "crate")) {
          ex.until = o.until;
          if (typeof o.lift === "number" && typeof ex.lift !== "number") { ex.lift = o.lift; if (o.spot) ex.spot = o.spot; if (o.liftDur != null) ex.liftDur = o.liftDur; }
          if (typeof o.put === "number") { ex.put = o.put; if (o.onto) ex.onto = o.onto; if (o.liftDur != null) ex.liftDur = o.liftDur; }
          continue;
        }
        carriesById.set(rawO.id, o); masterObjects.push(o);
        continue;
      }
      if (t === "suspension_bridge" && rawO.id) { // H2-E045 pass B: ONE bridge per id across the take (no take cut for it)
        const o = shiftObject(rawO, m.off, m.d, kmap, false), ex = bridgesById.get(rawO.id);
        if (!ex) { bridgesById.set(rawO.id, o); masterObjects.push(o); } else mergeBridge(ex, o, m.off);
        continue;
      }
      if ((E44_FUSE_SETPIECES.has(t) || (t === "sketch" && (rawO.preset || rawO.quad || rawO.writer || rawO.highlight))) && rawO.id) {
        const spk = `${t}:${rawO.id}`, o = shiftObject(rawO, m.off, m.d, kmap, false), ex = setPieces44.get(spk);
        if (!ex) { setPieces44.set(spk, o); masterObjects.push(o); } else mergeSetPiece44(ex, o, m.off);
        continue;
      }
      if (t === "crowd_sea" && rawO.id) {
        const spk = `crowd_sea:${rawO.id}`, o = shiftObject(rawO, m.off, m.d, kmap, false);
        if (o.kill && typeof o.kill === "object") {
          const K = { ...o.kill };
          if (typeof K.at === "number") K.at = r3(K.at + m.off);
          if (K.front && typeof K.front === "object" && typeof K.front.at === "number") K.front = { ...K.front, at: r3(K.front.at + m.off) };
          o.kill = K;
        }
        const ex = setPieces44.get(spk);
        if (!ex) { setPieces44.set(spk, o); masterObjects.push(o); }
        else { if (o.kill && !ex.kill) ex.kill = o.kill; if (o.until == null) delete ex.until; else if (typeof ex.until === "number") ex.until = Math.max(ex.until, o.until); }
        continue;
      }
      if (DOOR_TYPES.has(t)) {
        const dk = `${t}:${rawO.door || rawO.id || "d"}`;
        const o = shiftObject(rawO, m.off, m.d, kmap, false);
        const existing = doorsByKey.get(dk);
        if (!existing) {
          doorsByKey.set(dk, o);
          masterObjects.push(o);
          continue;
        }
        mergeDoorKeys(existing, o, m.off);
        if (Array.isArray(o.open) && o.open.length) {
          // a door written with a static `open: <0..1>` (no keys) holds that value from the take's start (H2-E037, 2026-11-29)
          const prevOpen = Array.isArray(existing.open) ? existing.open : Number.isFinite(existing.open) ? [[0, existing.open]] : [];
          existing.open = [...prevOpen, ...o.open].sort((a, b) => a[0] - b[0]);
          // Deduplicate colliding timestamps
          const dedup = [];
          for (const k of existing.open) {
            if (dedup.length && Math.abs(dedup[dedup.length - 1][0] - k[0]) < 0.04) dedup[dedup.length - 1] = k;
            else dedup.push(k);
          }
          existing.open = dedup;
        }
        continue;
      }

      if (PERSISTENT_TYPES.has(t)) {
        // Check if this exact static prop already exists in masterObjects
        const hasAnim = !!(rawO.moves || rawO.keys || rawO.drop || rawO.open || rawO.ignite || rawO.plow_shove || rawO.at != null || rawO.until != null || (t === "writing" && rawO.dur != null));
        if (!hasAnim) {
          const rep = REPLACE_TYPES.has(t), open = (x) => x.until == null || x.until >= m.off - 0.01;
          const match = staticObjs.find((x) => x.type === t && (!rep || (open(x) && contentKey(rawO) === contentKey(x._raw))) && (
            (rawO.id && x.id === rawO.id) ||
            (t === "writing" && JSON.stringify(rawO) === JSON.stringify(x._raw)) ||
            (t !== "writing" && rawO.x != null && x.x != null && Math.hypot(rawO.x - x.x, (rawO.y || 0) - (x.y || 0)) < 8 && (rawO.kind || "") === (x.kind || "") && (rawO.prop || "") === (x.prop || "")) ||
            (rawO.x == null && x.x == null && JSON.stringify(rawO) === JSON.stringify(x._raw))
          ));
          if (match) {
            if (match.until != null) match.until = r3(m.off + m.d);
            continue;
          }
          const o = shiftObject(rawO, m.off, m.d, kmap, t === "writing" || t === "paper" || t === "sign");
          // H2-E043 pass D (motion 54): a rope / chain tied to a FIGURE (an end `{ actor }`) lives only as long as the shots name it — the
          // `match` above extends it shot by shot; before, it stayed to the end of the take (sh_s5_002 `lead_in`: the captain's hand → a
          // point off to the left, drawn as a 1000 px line through sh_s5_003-009 while he walked on). As written = as fused.
          if (m54 && o.until == null && [rawO.from, rawO.to, rawO.a, rawO.b].some((v) => v && typeof v === "object" && !Array.isArray(v) && v.actor)) o.until = r3(m.off + m.d);
          // engine pass G: a page / note / sign with other words at the same place takes over from the one still showing there
          const prev = rep && m.j > 0 ? staticObjs.find((x) => x.type === t && open(x) && samePlace(x, rawO)) : null;
          if (prev) { prev.until = r3(m.off); o.at = r3(m.off); }
          if (m.j > 0 && !AMBIENT_TYPES.has(t)) {
            // a static prop first planned in a later shot starts there (before: drawn from the take's first frame) …
            if (o.at == null) o.at = r3(m.off);
            // … and appearing in view mid-take is a pop: keep the cut (a hand-over at the same place is not)
            if (!prev && objSeenAt(m.j, o)) addSplit(m.j, `prop:${t}`);
          }
          Object.defineProperty(o, "_raw", { value: rawO, enumerable: false });
          staticObjs.push(o);
          masterObjects.push(o);
          continue;
        }
        // Animated persistent prop (e.g. rifle_sling drop, loose_cap moves, animated writing)
        masterObjects.push(shiftObject(rawO, m.off, m.d, kmap, true));
        continue;
      }

      if (t === "arrow") { fuseArrowObj(masterObjects, rawO, m, kmap); continue; }

      // Event / gunfire / FX objects: shift all times by +off
      const clampWin = !["gunfire", "bullet_hit", "explosion", "he_burst", "ringwaves", "sparks", "impact", "dust_puffs", "splash"].includes(t);
      masterObjects.push(shiftObject(rawO, m.off, m.d, kmap, clampWin));
    }
  }

  // action fusing: a vehicle planned in an earlier shot but not in a later one stays only while nobody sees it go
  for (const [vk, V] of vehByKey) {
    if (V.j >= measured.length - 1) continue;
    const mj = measured[V.j], e = V.end;
    if (objSeenAt(V.j + 1, { x: e[0], y: e[1] })) addSplit(V.j + 1, `vehicle-gone:${vk.split(":")[1]}`);
    else V.o.until = r3(mj.off + mj.d);
  }

  // 6. Stage FX (shake, hitshake, punch, flash)
  let masterFx = null;
  for (const m of measured) {
    const fx = m.s.stage.fx;
    if (!fx) continue;
    masterFx ||= {};
    for (const k of ["punch", "shake", "hitshake", "flash"]) {
      if (!Array.isArray(fx[k])) continue;
      (masterFx[k] ||= []).push(...fx[k].map((row) => [r3(row[0] + m.off), ...row.slice(1)]));
    }
  }

  // Also avoid fusing a non-fight shot with a fight shot when it would pull slow background zombies into fight-read SLOW
  const FIGHT_OBJ = (st) => (st.objects || []).some((o) => o.type === "gunfire") || (st.actors || []).some((x) => (x.do || []).some((q) => q.strike || q.combo || q.hit));
  // If any zombie in a fused fight stage has a creeping shamble/slow run, keep zombie charge pace brisk (handled below in fuseRun).
  const runHasFight = runShots.some((s) => FIGHT_OBJ(s.stage));
  if (runHasFight) {
    const pm = E.plates[firstSt.plate] || {};
    const gr = pm.ground || [[540, 120], [1080, 260]];
    const hAt = (y) => {
      const u = (y - gr[0][0]) / ((gr[1][0] - gr[0][0]) || 1);
      return Math.max(40, gr[0][1] + (gr[1][1] - gr[0][1]) * u);
    };
    for (const M of masterActors) {
      if (!M.isZ) continue;
      let cx = M.actor.x, cy = M.actor.y;
      for (const q of M.actor.do || []) {
        if (!q || !q.go || !Array.isArray(q.go.to)) continue;
        const tx = q.go.to[0], ty = q.go.to[1] ?? cy;
        const dpx = Math.hypot(tx - cx, ty - cy);
        const h = Math.max(hAt((cy + ty) / 2), (M.lastEnd && M.lastEnd.h) || 0);
        const gait = q.go.gait || "walk";
        const du = q.go.dur || 0.6;
        if (/^(run|sprint|lunge|charge)/.test(gait) && dpx > 0.4 * h && (dpx / Math.max(0.05, du)) < 2.2 * h) {
          q.go.dur = r2(Math.max(0.22, dpx / (2.55 * h)));
        } else if (!m54 && /^(shamble|walk)/.test(gait) && du >= 0.8 && dpx > 2 && (dpx / Math.max(0.05, du)) < 0.45 * h) {
          // (motion 54: no longer — a planned shamble / walk of the dead stays a walk over its whole time; the dash + hold read as IDLE, E041 P8)
          q.go.gait = "run";
          q.go.dur = r2(Math.max(0.22, dpx / (2.4 * h)));
        }
        cx = tx; cy = ty;
      }
    }
  }

  if (splits.size) {
    return { ok: false, splits: [...splits.entries()].sort((p, q) => p[0] - q[0]).map(([j, why]) => ({ j, why: why.join(" ") })), bridges: trace };
  }

  // Assemble the Master Stage
  const masterStage = {
    ...firstSt,
    vseed: firstSt.vseed || masterId,
    cam: { ease: (firstSt.cam && firstSt.cam.ease) || "inOut", keys: camKeys },
    actors: masterActors.map((x) => x.actor),
    objects: masterObjects,
  };
  if (masterCrowds.length) masterStage.crowd = masterCrowds;
  else delete masterStage.crowd;
  if (masterFx) masterStage.fx = masterFx;
  else delete masterStage.fx;
  delete masterStage.carry;
  delete masterStage.time;
  delete masterStage.take;
  // threat-check reads the collapsed take (the master's stage): every shot's own `nearOk` reason covers the whole take
  const nearWhy = [...new Set(runShots.map((s) => s.stage.nearOk).filter(Boolean))];
  if (nearWhy.length) masterStage.nearOk = nearWhy.join(" · ");

  // 7. Self-verification in Node engine: mount + sample 12 points across 0..totalDur for zero throws & zero NaNs!
  try {
    const S = E.mountShot({ id: masterId, stage: masterStage }, totalDur);
    // action fusing - MELEE GUARD: every blow of a shot entered across a boundary must meet its target where the shot's own render has it
    // (attacker -> target offset at the contact within max(8 px, 0.06 figure heights)); a drift keeps the cut at that boundary
    if (action) {
      const bad = new Map();
      for (const m of measured) {
        if (m.j === 0) continue;
        for (const a of m.s.stage.actors || []) for (const q0 of a.do || []) {
          const k = MELEE_KEYS.find((kk) => q0 && q0[kk]); if (!k) continue;
          const q = resolvePct(clone(q0), m.d), W = q[k], tgt = W && typeof W === "object" ? (W.target || W.on || W.who) : typeof W === "string" ? W : null;
          if (typeof q.t !== "number" || typeof tgt !== "string") continue;
          const tc = Math.min(m.d - 0.01, q.t + 0.0005), aKey = idOf(a), kmap = keyMaps[m.j];
          E.render(m.S, tc, m.s.start + tc);
          const sa = m.S.list.find((x) => idOf(x) === aKey), sb = m.S.list.find((x) => idOf(x) === tgt);
          if (!sa || !sb || !sa.cur || !sb.cur) continue;
          E.render(S, m.off + tc, t0 + m.off + tc);
          const fa = S.list.find((x) => idOf(x) === (kmap.get(aKey) || aKey)), fb = S.list.find((x) => idOf(x) === (kmap.get(tgt) || tgt));
          if (!fa || !fb || !fa.cur || !fb.cur) { bad.set(m.j, `melee-lost:${aKey}`); continue; }
          const d = Math.hypot((fa.cur.x - fb.cur.x) - (sa.cur.x - sb.cur.x), (fa.cur.y - fb.cur.y) - (sa.cur.y - sb.cur.y)), h = (figureBox(sa.F) || { h: 200 }).h;
          if (d > Math.max(8, 0.06 * h)) bad.set(m.j, `melee-reach:${aKey}>${tgt}(${Math.round(d)}px)`);
        }
      }
      if (bad.size) return { ok: false, splits: [...bad.entries()].sort((p, q) => p[0] - q[0]).map(([j, why]) => ({ j, why })), bridges: trace };
    }
    const nSamples = Math.min(24, Math.max(8, Math.ceil(totalDur / 2.0)));
    for (let k = 0; k <= nSamples; k++) {
      const tt = Math.min(totalDur - 0.01, (totalDur * k) / nSamples);
      E.render(S, tt, t0 + tt);
      const nan = findNaN(S.svg);
      if (nan) return { ok: false, err: `NaN at t=${tt.toFixed(2)}s: ${nan}` };
    }
  } catch (e) {
    return { ok: false, err: `engine error: ${String(e && e.message || e).slice(0, 120)}` };
  }

  return { ok: true, masterId, totalDur, masterStage, ids: runShots.map((s) => s.id), bridges: trace, notes };
}

// PRE-ROLL (2026-11-28): how far back into the shot before a bridge walk may start, and when a figure's last step there is over
const PREROLL_MAX = 1.2;
const STEP_BUSY = /^(strike|fend|pin|combo|shoot|trip|takedown|clinch|slam|grip|grab|kick|stab|shove|push|attack|aim|fire|reload|lift|set_down|support|carry|treat|hurt|draw|stow|swap|notice|embrace|help_up|tend|climb|cross|rise|getup|emerge|throw|pour|tap|write|use|hit)$/;
function stepEnd(q) {
  if (q.go) return q.t + (q.go.dur || 0.8);
  if (q.cycle) return q.dur != null ? q.t + q.dur : Infinity; // a running cycle (shuffle, talk …) owns the figure
  if (q.combo) return q.t + 0.5 * Math.max(2, Array.isArray(q.combo) ? q.combo.length : (q.combo.moves || []).length || 2);
  if (q.reload) return q.t + 1.6;
  const busy = Object.keys(q).find((k) => STEP_BUSY.test(k));
  if (busy) return q.t + (typeof q[busy] === "object" && q[busy] && q[busy].dur ? q[busy].dur : 0.9);
  if (q.pose) return q.t + (q.blend || 0.3);
  return q.t + 0.3;
}
function idleFrom(M, m, measured, keyMaps) {
  let end = -Infinity;
  for (const q of M.actor.do || []) if (q && typeof q.t === "number" && q.t < m.off) end = Math.max(end, stepEnd(q));
  for (let k = 0; k < m.j; k++) for (const o of measured[k].s.stage.objects || []) {
    if (o.type !== "gunfire" || (keyMaps[k].get(o.actor) || o.actor) !== M.key) continue;
    for (const x of o.shots || []) { const t = typeof x === "number" ? x : x && x.t; if (typeof t === "number") end = Math.max(end, measured[k].off + t + 0.35); }
  }
  return end;
}

function lastGoEndTime(doList) {
  let best = null;
  for (const q of doList || []) {
    if (q && q.go && typeof q.t === "number") {
      const end = q.t + (q.go.dur || 0.8);
      if (best == null || end > best) best = end;
    }
  }
  return best;
}

export function applyFuseTakes(dir, plan, opts = {}) {
  const cast = readJson(path.join(dir, "h2", "cast.json"), {});
  if (!opts.force && !cast.fuse_takes) return null;
  // Strip any prior carry mutations (e.g. non-merged parts during a partial `h2-merge pNN.json` or direct CLI run)
  // so applyFuseTakes always sees the same clean un-carried stages and never bakes `_carry` steps into a Master Take.
  stripCarry(plan);
  const minLen = opts.minLen ?? 2;
  const onlyParts = opts.parts ? new Set(opts.parts) : null;
  const E = loadEngine(dir);
  const worldVars = new Set(Object.entries((E.ctx.H2_DATA.world || {}).variants || {}).filter(([, v]) => (v && v.kind) !== "human").map(([k]) => k)); // living variants (kind "human") are people

  const shots = plan.shots || [];
  const byIdStart = new Map(shots.map((s) => [s.id, s.start ?? 0]));
  // Strip any previously auto-fused takes first? merge.mjs starts fresh from part files, so part files' hand-authored
  // `stage.take` (with `_autoFuse` absent) are preserved automatically!
  // action fusing (integration pass 2026-11-29): moving vehicles + blows across boundaries, opt-in per episode (cast.json `fuse_action: 1`,
  // written by h2-init from motion 51) or by the caller - an episode already rendered keeps its takes
  const action = opts.action ?? !!cast.fuse_action;
  const runs = [];
  let cur = [];
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    if (!s.stage || !s.stage.plate || (s.layout && s.layout !== "full") || s.stage.take) {
      if (cur.length >= minLen) runs.push(cur);
      cur = [];
      continue;
    }
    if (onlyParts && !onlyParts.has(s.story_part)) {
      if (cur.length >= minLen) runs.push(cur);
      cur = [];
      continue;
    }
    if (!cur.length) {
      cur = [s];
    } else {
      const chk = canFusePair(cur[cur.length - 1], s, plan, action);
      if (chk.ok) cur.push(s);
      else {
        if (cur.length >= minLen) runs.push(cur);
        cur = [s];
      }
    }
  }
  if (cur.length >= minLen) runs.push(cur);

  // pre-roll bridge walks into the shot before (2026-11-28): opt-in per episode (cast.json `fuse_preroll: 1`) or by the caller
  const preroll = opts.preroll ?? !!cast.fuse_preroll;
  // motion 54 (H2-E041 fix pass): the episode's level (or the caller's `motion`) — below it every take fuses exactly as before
  const m54 = (opts.motion ?? cast.motion ?? 1) >= 54;
  const rep = { runs: runs.length, fused: 0, shotsFused: 0, failed: [], splits: [], items: [], notes: [] };
  if (opts.trace) rep.bridges = [];
  const queue = [...runs];
  while (queue.length) {
    const run = queue.shift();
    const trace = opts.trace ? [] : null;
    const res = fuseRun(E, run, cast, worldVars, { preroll, trace, action, m54 });
    if (!res.ok && res.splits) {
      // keep a real cut at every POP boundary and fuse the pieces on each side (carry.mjs handles those cuts as before)
      let from = 0;
      if (rep.bridges && res.bridges) rep.splitBridges = (rep.splitBridges || []).concat(res.bridges.filter((x) => x.split));
      for (const sp of res.splits) {
        rep.splits.push({ at: run[sp.j].id, part: run[sp.j].story_part, plate: run[0].stage.plate, why: sp.why });
        if (sp.j - from >= minLen) queue.push(run.slice(from, sp.j));
        from = sp.j;
      }
      if (run.length - from >= minLen) queue.push(run.slice(from));
      continue;
    }
    if (!res.ok) {
      rep.failed.push({ id: run[0].id, count: run.length, plate: run[0].stage.plate, err: res.err });
      continue;
    }
    const t0 = run[0].start;
    for (let k = 0; k < run.length; k++) {
      const s = run[k];
      const own = s.stage;
      const off = Math.max(0, r3(s.start - t0));
      const st = clone(res.masterStage);
      st.time = { offset: off, dur: res.totalDur };
      st.take = { master: res.masterId, idx: k, count: run.length, offset: off, dur: res.totalDur, ids: res.ids, auto: true };
      // gate-only fields stay the shot's own (framing band, director / threat notes); the master keeps the take-wide nearOk
      for (const g of GATE_ONLY_KEYS) {
        if (k === 0 && g === "nearOk") continue;
        if (own[g] !== undefined) st[g] = clone(own[g]);
        else delete st[g];
      }
      s.stage = st;
    }
    rep.fused++;
    if (rep.bridges && res.bridges) rep.bridges.push(...res.bridges);
    if (res.notes && res.notes.length) rep.notes.push(...res.notes);
    rep.shotsFused += run.length;
    rep.items.push({
      master: res.masterId,
      last: run[run.length - 1].id,
      part: run[0].story_part,
      plate: run[0].stage.plate,
      shots: run.length,
      dur: r1(res.totalDur),
      actors: res.masterStage.actors.length,
      crowds: (res.masterStage.crowd || []).length,
    });
  }

  rep.items.sort((p, q) => (byIdStart.get(p.master) ?? 0) - (byIdStart.get(q.master) ?? 0));
  if (opts.report !== false) writeJson(path.join(dir, "h2", "fuse_report.json"), rep);
  if (!opts.quiet) {
    log(`fuse-takes (Master Take compiler): ${rep.fused} takes (${rep.shotsFused} shots → ${rep.fused} continuous stages) from ${rep.runs} runs${rep.splits.length ? ` · ${rep.splits.length} cut(s) kept against pop-ins` : ""}${rep.failed.length ? ` · ${rep.failed.length} skipped` : ""}${rep.notes.length ? ` · ${rep.notes.length} crowd note(s) (report notes)` : ""}${opts.report === false ? "" : " → h2/fuse_report.json"}`);
    for (const f of rep.failed) log(`  ! SKIP ${f.id} (${f.count}sh ${f.plate}): ${f.err}`);
  }
  return rep;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
  const dry = args.includes("--dry");
  const mi = args.indexOf("--min");
  const minLen = mi >= 0 ? Number(args[mi + 1]) || 2 : 2;
  const pi = args.indexOf("--parts");
  const parts = pi >= 0 ? String(args[pi + 1]).split(",").map(Number).filter(Boolean) : null;
  const sp = path.join(dir, "shots.json");
  const plan = readJson(sp);
  const mo = args.indexOf("--motion");
  const rep = applyFuseTakes(dir, plan, { force: true, minLen, parts, report: !dry, ...(args.includes("--preroll") ? { preroll: true } : {}), ...(args.includes("--action") ? { action: true } : {}), ...(mo >= 0 && Number.isFinite(Number(args[mo + 1])) ? { motion: Number(args[mo + 1]) } : {}) });
  if (!dry) writeJson(sp, plan);
  if (dry && rep) {
    for (const it of rep.items) {
      console.log(`  P${String(it.part).padStart(2, "0")} ${it.master}..${it.last} (${it.shots}sh, ${it.dur}s, ${it.plate}) actors=${it.actors} crowds=${it.crowds}`);
    }
  }
}
