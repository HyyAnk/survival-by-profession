#!/usr/bin/env node
// H2 — ONE PLACE = ONE TAKE (owner 2026-11-23, H2-E018 2:38: "the story goes on in the same place, but it keeps jumping to a new shot,
// zooming in, jumping to the fight, jumping again while he saves the girl"). The cut step splits a scene into ~4.5 s shots by the
// narration; on ONE plate (one painted camera angle) every such cut could only re-zoom the same picture = a jump cut. With `carry`
// the shot boundaries stay (voice, SFX, patch blocks keep their ids) but they no longer show:
//   · the camera: the next shot starts on the exact frame the previous one ended on and eases into its own framing over `glide` s
//     (push-in / pull-back / pan) — engine hook `carry_take` (channel/h2/src/stage/99l_carry_take.js) reads `stage.carry.cam`;
//   · the people: every actor of the next shot who was in the previous one starts where it stood, facing the same way, in the pose it
//     had (a short walk / turn / pose blend brings it to the planned start when the planner put it elsewhere); a body that fell stays
//     where it fell; anyone visible at the end of the previous shot whom the next shot left out is kept in place (they cannot vanish
//     on a frame the viewer is still looking at).
// A real cut in one place only: another plate (another angle of the place), another scene / Situation Bar, a time skip in the line
// ("At noon, …", "Later, …", "That night, …"), a `transition`, the cold open / recap, or the planner's `cut: "<reason>"` on the shot.
// On when h2/cast.json has `carry: 1` (h2-init writes it for new episodes; older ones only on the owner's word).
// h2-merge calls applyCarry() before writing shots.json; the original actors are kept in stage.carry.was, so a re-run (or a merge of a
// subset of parts) first restores them — applying twice never moves anyone twice.
//   node pipeline/h2/carry.mjs <ep dir> [--off] [--quiet]   (re-apply on shots.json / --off: remove every carry; writes shots.json)
// Report: h2/carry_report.json; codes POP (a figure appears in the frame at the cut), DEAD_IDLE (a live dead one kept standing because
// the next shot left it out), STATE (fell in the previous shot, standing in this one), PROP (holds something else), CROWD (crowds are
// not carried — keep them consistent by hand), SKIP (why a same-plate boundary stays a cut).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, writeJson, log } from "../lib/common.mjs";
import { loadEngine, camRect, figureBox } from "./engine-node.mjs";
import { sameTake } from "./takes.mjs";

const poseStr = (p) => (typeof p === "string" ? p : p && typeof p.base === "string" ? p.base : null);

const TIME_SKIP = /^\W*(at (noon|dawn|dusk|sunset|sunrise|nightfall|midnight|first light|daybreak|\d)|later\b|much later|by (noon|dawn|dusk|nightfall|night|evening|morning|midday|afternoon|sunset|the time|then)|(an?|one|two|three|four|five|six|several|some|a few) (minutes?|hours?|days?)\b.*\blater|(hours?|minutes?|days?) later|that (night|evening|afternoon|morning)|the next (morning|day|night)|next (morning|day)|overnight|in the (morning|afternoon|evening|night)|after (dark|noon|midnight|an hour|two hours)|when (night|dawn|dusk) )/i;
const SKIP_SCENE = /cold\s+open|previously|recap/i;
const r1 = (v) => Math.round(v * 10) / 10;
const idOf = (a) => a.key || a.who;
const base = (w) => String(w || "").split("@")[0];
const numFace = (f) => (f === 1 || f === -1 ? f : null);
const hOf = (A) => { const b = A && A.F ? figureBox(A.F) : null; return b ? b.h : 400; };
// drawn at the last render (not `hidden`, not faded out before a climb / show)
const shown = (A) => !!(A && A.cur && !A.cur.hidden && !(A.F && A.F.g && A.F.g.attrs && A.F.g.attrs.opacity === "0") && (A.cur.alpha ?? 1) > 0.05);

// was the actor down (killed / knocked flat) at stage time T, by its compiled steps?
function downAt(A, T) {
  let down = null;
  for (const q of A.do || []) {
    if (typeof q.t !== "number" || q.t > T) continue;
    if (q.down !== undefined) down = q.down ? { ...(typeof q.down === "object" ? q.down : { style: q.down === true ? "back" : q.down }), _t: q.t } : null;
    else if (q.hit && q.hit.weight === "kill" && !down) down = { style: typeof q.hit.down === "string" ? q.hit.down : "back", _t: q.t + 0.12 };
    if (q.rise || q.getup || q.emerge) down = null;
  }
  return down;
}
// the down step a shot opens with for a body that fell in the shot before: still falling at the cut → the same fall, started that
// long before this shot (a negative step time: the engine plays it from mid-fall); landed → lying (dur 0)
function fallStep(D, pd) {
  const { _t, t0, ...d } = D, el = pd - (_t ?? pd), dur = d.dur ?? 0.9;
  if (d.dur !== 0 && el < dur + 0.05) return { t: -+el.toFixed(3), down: { ...d, dur }, _carry: 1 };
  return { t: 0, down: { ...d, dur: 0 }, _carry: 1 };
}

function inRect(r, x, y, h, m = 40) { return x > r[0] - m && x < r[2] + m && y > r[1] - m && y - h < r[3] + m; }

// Master Take followers = the master's stage (look-fix round 2, 2026-12-03, H2-E041: 88 followers differed). build.mjs mounts a take's
// MASTER stage once for the whole take, but the carry into the take (its entry boundary) and the carried-state helpers write into one shot's
// copy only — a follower kept the stage as fuse-takes wrote it, so its preview / still / gate showed another picture than the build. Every
// follower gets the master's stage again; its own take window (`time`, `take`) and gate-only fields stay. (The carried camera glide runs on the
// stage clock — t < glide only at the take's start — so a follower's copy of `stage.carry` draws nothing.)
const TAKE_OWN = ["time", "take", "framing", "nearOk", "dirOk", "dirWhy", "note"];
export function syncTakeFollowers(plan, only = null) {
  const masters = new Map();
  for (const s of plan.shots) if (s.stage && s.stage.take && s.stage.take.idx === 0) masters.set(s.stage.take.master || s.id, s);
  let n = 0;
  for (const f of only || plan.shots) {
    const T = f.stage && f.stage.take, M = T && T.idx > 0 ? masters.get(T.master) : null;
    if (!M) continue;
    const st = JSON.parse(JSON.stringify(M.stage));
    for (const k of TAKE_OWN) { if (f.stage[k] !== undefined) st[k] = f.stage[k]; else delete st[k]; }
    if (JSON.stringify(st) !== JSON.stringify(f.stage)) { f.stage = st; n++; }
  }
  return n;
}

export function stripCarry(plan) {
  let n = 0;
  for (const t of plan.shots) {
    if (t.stage && Array.isArray(t.stage.aftermath) && t.stage.aftermath.some((q) => q && q.auto)) { const own = t.stage.aftermath.filter((q) => !(q && q.auto)); if (own.length) t.stage.aftermath = own; else delete t.stage.aftermath; } // motion 45: the carried aftermath is re-made each run
    if (t.stage && t.stage.lock_carry && t.stage.lock_carry._auto) delete t.stage.lock_carry; // locks pass: re-made each run
    for (const o of (t.stage && t.stage.objects) || []) if (o && o.sf_carry && o.sf_carry.auto) delete o.sf_carry; // small fires: the carried state is re-made each run
    if (t.stage && t.stage.pushDownAuto) { delete t.stage.pushDown; delete t.stage.pushDownAuto; } // motion 48: the carried pushables are re-made each run
    if (t.stage && t.stage.hide_carry && t.stage.hide_carry._auto) delete t.stage.hide_carry; // stealth pass: re-made each run
    if (t.stage && t.stage.weather_carry && t.stage.weather_carry._auto) delete t.stage.weather_carry; // weather pass: re-made each run
    if (t.stage && Array.isArray(t.stage.thunder_carry) && t.stage.thunder_carry.some((q) => q && q._auto)) delete t.stage.thunder_carry; // weather pass: thunder heard after the cut
    if (!t.stage || !t.stage.carry) continue;
    if (t.stage.carry.was) t.stage.actors = t.stage.carry.was.actors;
    delete t.stage.carry; n++;
  }
  return n;
}

// motion 45 (blast pass, 2026-11-23): what a blast / a molotov leaves on the ground (a scorch, debris lying, smoulder, a thin smoke column)
// stays in every later shot of the same place — consecutive stage shots on the same plate in the same scene — as `stage.aftermath` entries
// marked `auto` (age = seconds since it happened, so the smoke thins). Only with cast.json motion ≥ 45; a planner's own entries are kept.
function carryAftermath(E, plan, cast, durOf, isStage, rep) {
  if (!((cast.motion || 0) >= 45) || !E.H2Stage || !E.H2Stage.B45) return;
  let scars = [], plate = null, scene = null, n = 0;
  for (const s of plan.shots) {
    if (!isStage(s)) continue;
    if (s.stage.plate !== plate || s.scene !== scene) { scars = []; plate = s.stage.plate; scene = s.scene; }
    const st0 = s.start ?? 0;
    if (scars.length) { s.stage.aftermath = [...(s.stage.aftermath || []), ...scars.map((q) => ({ x: q.x, y: q.y, size: q.size, kind: q.kind, age: r1(Math.max(0, st0 - q.T)), auto: true }))]; n++; }
    if (!/"(explosion|he_burst|main_gun|grenade_roll|molotov)"|throw_molotov|throw_grenade|"gunfire"[^}]*"main"/.test(JSON.stringify(s.stage))) continue; // nothing that scars the ground: no mount
    let S; try { S = E.mountShot(s, durOf(s)); } catch (e) { continue; }
    for (const q of E.H2Stage.B45.scars(S)) scars.push({ ...q, T: st0 + q.t });
  }
  if (rep) rep.aftermath = n;
}

// locks pass (2026-11-24, guide/locks.md): a door's lock keeps its state from one shot to the next of the same place (same plate, same
// scene): the state each locked door ENDED the previous shot in is written as `stage.lock_carry: { <door>: state, _auto: true }` (the engine
// starts the door there unless the shot writes its own lock.state). Chains through the run of shots, so a door unlocked in shot 3 is open in 4, 5 …
function carryLocks(E, plan, durOf, isStage, rep) {
  const L = E.H2Stage && E.H2Stage.LOCKS; if (!L) return;
  let last = null, plate = null, scene = null, n = 0;
  for (const s of plan.shots) {
    if (!isStage(s)) continue;
    if (s.stage.plate !== plate || s.scene !== scene || s.stage.cut || s.cut) { last = null; plate = s.stage.plate; scene = s.scene; }
    if (last && Object.keys(last).length) { s.stage.lock_carry = { ...last, _auto: true }; n++; }
    const meta = (E.plates[s.stage.plate] || {}).doors || {};
    if (!/"lock"|unlock|slide_bolt|chain_up|bar_door|cut_lock|shoot_lock|"pry"|kick_in|shoulder_door|pick_lock|"keypad"|try_door/.test(JSON.stringify(s.stage)) && !Object.values(meta).some((d) => d && d.lock)) continue;
    let S; try { S = E.mountShot(s, durOf(s)); } catch (e) { continue; }
    const sum = L.summary(S); last = { ...(last || {}) }; for (const [name, d] of Object.entries(sum)) last[name] = d.end;
  }
  if (rep) rep.locks = n;
}

// small fire / cooking (2026-11-24, guide/small-fires.md "Continuity"): a campfire / stove / candle / lantern / pot carries its state into the next
// shots of the same place (same plate, same scene) when the next shot does not write one itself: `sf_carry: { state, next?, temp?, auto: true }`
// on the object with the same id (or the same type within 80 px). After a time skip in the line ("Later, …") a fire left burning has died down
// (H2Stage.SF.decay: blaze → embers after ~20 min). Runs whenever carry runs; shots without these objects are never mounted.
const SF_RE = /"type":\s*"(campfire|stove|candle|lantern|pot|kettle|pan|can)"/;
function carrySmallFire(E, plan, durOf, isStage, rep) {
  const SF = E.H2Stage && E.H2Stage.SF; if (!SF) return;
  let prevEnd = null, plate = null, scene = null, n = 0;
  for (const s of plan.shots) {
    if (!isStage(s)) continue;
    if (s.stage.plate !== plate || s.scene !== scene) { prevEnd = null; plate = s.stage.plate; scene = s.scene; }
    const js = JSON.stringify(s.stage.objects || []);
    if (!SF_RE.test(js)) { continue; }
    if (prevEnd && prevEnd.length) {
      const skip = TIME_SKIP.test(String(s.narration || "")) ? (/hours?|night|morning|dawn|overnight|next/i.test(String(s.narration || "")) ? 7200 : 1500) : 0;
      for (const o of s.stage.objects) {
        if (!o || !SF.TYPES.includes(o.type) || o.type === "roast_stick" || o.type === "burn_item") continue;
        const own = o.type === "campfire" ? o.state != null || o.stage != null || o.lit !== undefined : o.type === "candle" ? o.lit !== undefined || o.blown != null : o.type === "lantern" ? o.state != null : o.type === "stove" ? o.lit !== undefined : o.temp != null || o.boil != null;
        if (own) continue;
        const m = prevEnd.find((q) => q.type === o.type && (o.id ? q.id === o.id : Math.hypot((q.x ?? 0) - (o.x ?? 0), (q.y ?? 0) - (o.y ?? 0)) < 80));
        if (!m) continue;
        const st = o.type === "campfire" ? SF.decay(m.state, skip) : m.state;
        o.sf_carry = { state: st, ...(m.temp != null ? { temp: skip ? 0 : m.temp } : {}), ...(o.type === "campfire" && !skip && m.next && m.next.length ? { next: m.next } : {}), auto: true }; n++;
      }
    }
    let S; try { S = E.mountShot(s, durOf(s)); } catch (e) { prevEnd = null; continue; }
    const d = durOf(s); prevEnd = SF.stateAt(S, d).map((q) => ({ ...q, next: q.type === "campfire" ? SF.nextKeys(S, q.id, d) : null }));
  }
  if (rep) rep.smallfire = n;
}

// stealth pass (2026-11-24, guide/stealth.md "Across cuts"): someone still hiding when a shot ends (in the closet, under the table, behind the counter,
// playing dead …) is still hiding in the next shots of the same place (same plate, same scene, no `cut`) that do not start their own hiding:
// `stage.hide_carry: { <actor key>: { spot, x, y, obj?, pose?, face? }, _auto: true }` — the engine puts him there from t 0 (no walk, a closet's
// door already shut) and makes the dead aware. Only shots with stealth in them are mounted.
const ST_RE = /"(sneak_to|play_dead|hold_breath|near_miss|misstep|distract|peek|aware|hide_carry|pov_mask|noises)"|"hide":\s*\{/;
function carryHide(E, plan, durOf, isStage, rep) {
  const STL = E.H2Stage && E.H2Stage.STEALTH; if (!STL) return;
  let last = null, plate = null, scene = null, n = 0;
  for (const s of plan.shots) {
    if (!isStage(s)) continue;
    if (s.stage.plate !== plate || s.scene !== scene || s.stage.cut || s.cut) { last = null; plate = s.stage.plate; scene = s.scene; }
    if (last && Object.keys(last).length && !s.stage.hide_carry) {
      const keys = new Set((s.stage.actors || []).map((a) => a.key || String(a.who || "").split("@")[0]));
      const hc = {}; for (const [k, v] of Object.entries(last)) if (keys.has(k)) hc[k] = v;
      if (Object.keys(hc).length) { s.stage.hide_carry = { ...hc, _auto: true }; n++; }
    }
    if (!ST_RE.test(JSON.stringify(s.stage))) { last = null; continue; }
    let S; try { S = E.mountShot(s, durOf(s)); } catch (e) { last = null; continue; }
    const d = durOf(s), now = {};
    for (const w of STL.hides(S)) if (w.t1 >= d - 0.05 && w.t0 < d) now[w.key] = { spot: w.kind, x: Math.round(w.x), y: Math.round(w.y), ...(w.obj && w.obj !== "auto" && !/^(hide_box|vehicle|furniture)$/.test(w.obj) ? { obj: w.obj } : {}), ...(w.pose ? { pose: w.pose } : {}) };
    last = now;
  }
  if (rep) rep.hide = n;
}

// crowd-push pass (motion 48, guide/crowd-push.md): what a crowd / a shove / a vehicle knocked over (or rolled / shoved away) stays so in every
// later shot of the same place — consecutive stage shots on the same plate in the same scene — as `stage.pushDown: [{ key, ang, d, off, spin }]`
// (key = the object's id / the plates_meta pushable's name; the engine starts it in that state). A shot that writes its own `pushDown` keeps it.
function carryPush(E, plan, durOf, isStage, rep) {
  if (!E.H2Stage || !E.H2Stage.PUSH) return;
  let left = new Map(), plate = null, scene = null, n = 0;
  for (const s of plan.shots) {
    if (!isStage(s)) continue;
    if (s.stage.plate !== plate || s.scene !== scene) { left = new Map(); plate = s.stage.plate; scene = s.scene; }
    if (left.size && !s.stage.pushDown) { s.stage.pushDown = [...left.values()]; s.stage.pushDownAuto = true; n++; }
    const txt = JSON.stringify(s.stage);
    if (!/"(pushable|crowd_barrier|road_barrier|cone|bin|cart|street_sign|stall|shop_shelf|scaffold_tower|glass_pane|camp_tent)"|"pushable":/.test(txt) && !(s.stage.motion >= 48)) continue;
    let S; try { S = E.mountShot(s, durOf(s)); } catch (e) { continue; }
    for (const r of E.H2Stage.PUSH.report(S)) {
      const key = r.obj || r.name; if (!key || !r.end) continue;
      const e = r.end, moved = e.ang > 45 || e.burst || e.collapse || Math.hypot(e.off[0], e.off[1]) > 2 || Math.abs(e.spin) > 4;
      if (!moved) { left.delete(key); continue; }
      left.set(key, { key, ang: e.burst || e.collapse ? 90 : e.ang, d: e.d, off: e.off, spin: e.spin });
    }
  }
  if (rep) rep.pushDown = n;
}

// weather pass (2026-11-24, guide/weather.md "One weather per scene"): ONE weather state runs through a scene — every stage shot of the same scene
// that does not write its own `stage.weather` gets `stage.weather_carry` = the state the previous weather shot ENDED on (its kind, the intensity /
// wind after its ramp, the snow lying so far, lightning on / off), so the rain never stops at a cut. A shot that writes its own weather starts a new
// state (weather-check.mjs flags it as JUMP when it differs from the carried one without a ramp). Runs for every episode (cast.json `carry` not needed):
// shots without weather are never mounted. A time skip in the line keeps the weather (the gate allows a change there).
// turn pass (motion 53, guide/turning.md): once a person turned (a `turn` step), every later live shot that shows that person LIVING again
// (no `turned`, no `<id>@dead`, no turn of its own) is a STATE note — memory / recap looks and the rest of the turn's own Master Take are exempt
// (the fused timeline already shows it turned). JSON only: no engine.
function carryTurn(plan, isStage, rep) {
  const turnedIn = new Map(); // base id → the shot it turned in
  for (const s of plan.shots) {
    if (!isStage(s)) continue;
    const look = String(s.stage.look || "");
    for (const a of s.stage.actors || []) {
      const b = base(a.who); if (!b || b === "generic" || /^g\d+$/.test(b) || b.startsWith("animal:")) continue; // nameless people: no identity to keep
      const own = (a.do || []).some((q) => q && q.turn);
      // identity = the actor key (guide/turning.md: carry follows the key) — one cast entry can stand for several people
      // (H2-E041 `calder_s_men` = four men as variants @b / @c / @d: one turning must not turn the other three)
      const who = b + "|" + (a.key || ""), T = turnedIn.get(who);
      if (T && !own && !a.turned && !/@dead\b/.test(String(a.who)) && !/memory|recap|flash/.test(look) && !(T.take && s.stage.take && T.take === s.stage.take.master))
        rep.items.push({ code: "STATE", prev: T.id, next: s.id, at: r1(s.start || 0), msg: `${idOf(a)} turned in ${T.id} but stands living here — add \`turned: true\` (or use \`${b}@dead\`)` });
      if (own && !T) turnedIn.set(who, { id: s.id, take: s.stage.take ? s.stage.take.master : null });
    }
  }
}
export function carryWeather(dir, plan, E0, rep) {
  const shots = plan.shots.filter((s) => s && s.stage && s.stage.plate && (!s.layout || s.layout === "full"));
  if (!shots.some((s) => s.stage.weather != null)) return 0;
  const E = E0 || loadEngine(dir), WX = E.H2Stage && E.H2Stage.WX; if (!WX) return 0;
  const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0));
  let scene = null, cur = null, n = 0, pend = [];
  for (const s of shots) {
    if (s.scene !== scene) { scene = s.scene; cur = null; pend = []; }
    if (pend.length) { s.stage.thunder_carry = pend.map((q) => ({ ...q, _auto: true })); pend = []; }
    if (s.stage.weather === false) { cur = null; continue; }
    if (s.stage.weather == null) { if (cur) { s.stage.weather_carry = { ...cur, from_shot: cur.from_shot, _auto: true }; n++; } else continue; }
    let S; try { S = E.mountShot(s, durOf(s)); } catch (e) { continue; }
    const m = WX.summary(S); if (!m) continue;
    const dd = durOf(s); pend = (m.pending || []).filter((q) => q.T > 0).map((q) => ({ T: q.T, dist: q.dist, x: q.x })); void dd;
    const W = WX.state(S), c = W.c, d = durOf(s);
    const settle = c.settle != null || m.p === "snow" ? (() => { const st = c.settle, from = typeof st === "number" ? st : st && typeof st === "object" ? st.from ?? 0.4 : m.p === "snow" ? 0.35 : 0, rate = st && typeof st === "object" ? st.rate ?? 0 : m.p === "snow" ? 0.01 * m.intensity : 0; return +Math.min(1, from + rate * d).toFixed(3); })() : undefined;
    cur = { kind: m.kind, intensity: m.intensity, wind: { dir: m.dir, speed: m.windEnd, ...(c.wind && typeof c.wind === "object" && c.wind.gust != null && !Array.isArray(c.wind.gust) ? { gust: c.wind.gust } : {}) },
      ...(settle != null ? { settle: { from: settle, rate: c.settle && typeof c.settle === "object" ? c.settle.rate ?? 0 : undefined } } : {}),
      ...(c.lightning !== undefined && !Array.isArray(c.strikes) ? { lightning: c.lightning } : {}), ...(c.debris !== undefined ? { debris: c.debris } : {}), ...(c.night !== undefined ? { night: c.night } : {}),
      from_shot: s.stage.weather != null ? s.id : (cur && cur.from_shot) };
  }
  if (rep) rep.weather = n;
  return n;
}

export function applyCarry(dir, plan, opts = {}) {
  stripCarry(plan);
  try { carryWeather(dir, plan, null, null); } catch (e) { /* weather carry must never stop the merge: weather-check reports a broken state */ }
  const cast = readJson(path.join(dir, "h2", "cast.json"), {});
  if (!cast.carry) return null;
  const E = loadEngine(dir);
  const shots = plan.shots;
  const rep = { boundaries: 0, carried: 0, cut: 0, items: [] };
  const add = (code, prev, next, msg) => rep.items.push({ code, prev: prev.id, next: next.id, at: r1(next.start || 0), msg });
  const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0));
  const isStage = (s) => s && s.stage && s.stage.plate && (!s.layout || s.layout === "full");
  const mount = (s) => { const S = E.mountShot(s, durOf(s)); return S; };
  // turn pass (motion 53): a figure that ended the shot turned (its `turn` swap passed, or `turned`) / a next-shot actor already planned dead
  const T53 = E.H2Stage.TURN53;
  const turnedEnd = (A, d) => !!(T53 && A && A._tn53 && T53.isDead(A, d - 1 / 30));
  const deadPlanned = (a) => !!(a.turned || /@dead\b/.test(String(a.who || "")) || (a.do || []).some((q) => q && q.turn));
  for (let i = 1; i < shots.length; i++) {
    const prev = shots[i - 1], next = shots[i];
    if (!isStage(prev) || !isStage(next)) continue;
    // look-fix round 2: a take's last shot ends as the build draws it — on the master's (carried) stage, not its own older copy
    if (prev.stage.take && prev.stage.take.idx > 0) syncTakeFollowers(plan, [prev]);
    if (sameTake(prev, next)) { rep.boundaries++; rep.carried++; continue; } // Master Take (owner 2026-11-27): already ONE continuous stage
    if (prev.stage.plate !== next.stage.plate || prev.scene !== next.scene || prev.segment !== next.segment) continue;
    if (Math.abs((next.start ?? 0) - (prev.end ?? 0)) > 0.12) continue;
    rep.boundaries++;
    const bar = String(next.bar || (plan.scenes && plan.scenes[next.scene] && plan.scenes[next.scene].bar) || "");
    const why = SKIP_SCENE.test(bar) ? "cold open / recap" : next.cut ? `cut: ${next.cut}` : next.stage.cut ? `cut: ${next.stage.cut}` : next.transition || next.stage.transition ? "transition" :
      TIME_SKIP.test(String(next.narration || "")) ? "time skip in the line" : next.stage.feed || prev.stage.feed ? "feed" : next.stage.timelapse || prev.stage.timelapse ? "time-lapse" : null;
    if (why) { rep.cut++; add("SKIP", prev, next, why); continue; }
    const was = JSON.parse(JSON.stringify(next.stage.actors || []));
    try {
    // the previous shot as it ends (mounted from its own, already carried, stage)
    const pd = durOf(prev);
    // a take member: its actors' steps run on the TAKE clock, so its end is offset + pd there (2026-12-03, H2-E041 sh_s1_147_2)
    const pT = (prev.stage.take && prev.stage.time ? (+prev.stage.time.offset || 0) : 0) + pd;
    const SP = mount(prev);
    E.render(SP, pd - 1 / 30, (prev.start || 0) + pd - 1 / 30);
    const pc = camRect(SP);
    // the next shot as planned, at its first frame
    const nd = durOf(next);
    const SN = mount(next);
    E.render(SN, 0, next.start || 0);
    const nc = camRect(SN);
    const acts = next.stage.actors || (next.stage.actors = []);
    const used = new Set();
    const prevList = SP.list || [];
    // a body that died in the shot before never matches a figure that STANDS at the start of this one (the planner re-used its key
    // for a new dead one): the body stays on the floor (kept below) and the standing one has to come in like anyone new
    const startsDown = (a) => (a.do || []).some((q) => q.down && (q.t ?? 0) <= 0.05);
    const ok = (P, a) => { const D = downAt(P, pT); return !(D && !D.alive && !startsDown(a)); };
    const findPrev = (a) => {
      let A = prevList.find((P) => idOf(P) === idOf(a) && !used.has(P) && ok(P, a));
      if (!A) { const c = prevList.filter((P) => base(P.who) === base(a.who) && !used.has(P) && ok(P, a)); const n2 = acts.filter((q) => base(q.who) === base(a.who)).length; if (c.length === 1 && n2 === 1) A = c[0]; }
      return A || null;
    };
    const pops = [], pairs = [], kept = [], late = [], lateDet = [], rawPos = {};
    let changed = 0;
    for (const a of acts) {
      if (a.ride || a.seat || a.rideOn || a.hidden) continue;
      const A = findPrev(a); if (!A) {
        const N = SN.actors[idOf(a)];
        if (shown(N) && inRect(pc.r, N.cur.x, N.cur.y, hOf(N))) pops.push(idOf(a));
        continue;
      }
      used.add(A); pairs.push([A, a]);
      // turn pass (motion 53, guide/turning.md): it ended the shot before turned → it starts this one turned (same key, same dead fill)
      if (turnedEnd(A, pT) && !deadPlanned(a)) { a.turned = A._tn53.bite ? { bite: A._tn53.bite } : true; changed++; add("TURNED", prev, next, `${idOf(a)} turned in ${prev.id}: \`turned\` written on this shot's actor`); }
      const P = A.cur; if (!P || P.hidden || !Number.isFinite(P.x)) continue;
      const N = SN.actors[idOf(a)], Q = N && N.cur ? N.cur : { x: a.x, y: a.y, face: a.face, pose: a.pose };
      if (Number.isFinite(Q.x) && Number.isFinite(Q.y)) rawPos[idOf(a)] = [r1(Q.x), r1(Q.y)];
      const dead = downAt(A, pT);
      const nDown = startsDown(a);
      const keepY = !(a.ground || A.ground);
      const dx = P.x - Q.x, dy = keepY ? P.y - Q.y : 0, d = Math.hypot(dx, dy);
      if (dead) {
        if (!nDown) { add("STATE", prev, next, `${idOf(a)} was knocked down in ${prev.id} but stands at the start of this shot — give it a rise`); continue; }
        if (d > 2) { a.x = Math.round(P.x); if (keepY) a.y = Math.round(P.y); }
        // still falling at the cut: the fall goes on instead of the body snapping flat
        const F = fallStep(dead, pT);
        if (F.t < 0) { a.do = [F, ...(a.do || []).filter((q) => !(q.down && (q.t ?? 0) <= 0.05))]; a.pose = P.pose || a.pose; }
        changed++;
        continue;
      }
      const pt = (A.cur.prop && (A.cur.prop.type || A.cur.prop)) || null, nt = (Q.prop && (Q.prop.type || Q.prop)) || null;
      if (pt && nt && pt !== nt) add("PROP", prev, next, `${idOf(a)} held ${pt}, now ${nt}`);
      const steps = (a.do ||= []);
      const firstGo = steps.filter((q) => q.go && typeof q.t === "number").sort((p, q) => p.t - q.t)[0];
      const plannedFace = numFace(a.face), prevFace = numFace(P.face);
      if (d > 4 && d <= 24) {
        // Tiny coordinate drift (≤ 24 px): snap cleanly to the previous shot's end position without injecting a jarring 0.25 s micro-skate
        a.x = Math.round(P.x); if (keepY) a.y = Math.round(P.y);
        changed++;
      } else if (d > 24) {
        const tx = Math.round(Q.x), ty = Math.round(Q.y);
        a.x = Math.round(P.x); if (keepY) a.y = Math.round(P.y);
        if (!(firstGo && firstGo.t <= 0.7)) {
          // a short walk / run from where it stood to the planned start, finished before its next move AND before its first blow /
          // round / grab (a blow written for the planned spot must still reach) — a sprint when time is short
          const ACT = /^(strike|fend|pin|combo|shoot|gunfire|trip|takedown|clinch|slam|grip|grab|kick|stab|shove|push|attack)$/;
          const firstAct = steps.filter((q) => typeof q.t === "number" && Object.keys(q).some((k) => ACT.test(k))).sort((p, q) => p.t - q.t)[0];
          let dur = Math.min(1.1, Math.max(0.25, d / (d > 170 ? 320 : 150)));
          const lim = Math.min(firstGo ? firstGo.t - 0.1 : 99, firstAct ? firstAct.t - 0.08 : 99);
          dur = Math.min(dur, lim);
          if (dur >= 0.15 && d / dur <= 750) {
            const run = d / dur > 230;
            steps.unshift({ t: 0.02, go: { to: [tx, keepY ? ty : a.y], gait: run ? "run" : "walk", dur: +dur.toFixed(2) }, _carry: 1 });
            if (plannedFace) steps.push({ t: +(0.04 + dur).toFixed(2), face: plannedFace, _carry: 1 });
          } else if (firstAct && firstAct.t < 1.2) {
            late.push(`${idOf(a)} must act at ${firstAct.t} s but starts ${Math.round(d)} px from its planned spot`);
            lateDet.push({ key: idOf(a), prev: [r1(P.x), r1(P.y)], planned: [tx, ty], t: firstAct.t, d: Math.round(d), h: Math.round(hOf(A)) });
          }
        }
        changed++;
      }
      if (prevFace && plannedFace && prevFace !== plannedFace) {
        a.face = prevFace;
        if (!(firstGo && firstGo.t <= 0.5) && !steps.some((q) => q._carry && q.face)) steps.push({ t: 0.18, face: plannedFace, _carry: 1 });
        changed++;
      }
      const pp = poseStr(P.pose), np = poseStr(Q.pose);
      if (pp && np && pp !== np && !A.cur.cyc) {
        const early = steps.filter((q) => q.pose && typeof q.t === "number" && q.t <= 0.35);
        a.pose = pp;
        if (early.length) for (const q of early) { if (q.blend == null || q.blend < 0.2) q.blend = 0.25; }
        else steps.unshift({ t: 0, pose: np, blend: 0.3, _carry: 1 });
        changed++;
      }
      steps.sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
    }
    // the SAME person in this shot riding / seated / hidden (2026-11-24, owner on H2-E018 24:23 "why is the woman soldier left behind
    // when everyone drives off?": Cass at the cab step in the shot before, `ride: "trk"` here — she was not matched (riders are
    // skipped above) and a standing copy `cass_c` was kept in the yard while the truck drove away). Boarding a vehicle / taking a seat /
    // being hidden on purpose is that person, never "left out": no copy is kept.
    for (const a of acts) {
      if (!(a.ride || a.seat || a.rideOn || a.hidden)) continue;
      const A = prevList.find((P) => idOf(P) === idOf(a) && !used.has(P)); if (A) used.add(A);
    }
    // visible at the end of the previous shot, left out of this one → kept where they stood
    for (const A of prevList) {
      if (used.has(A) || !shown(A) || !Number.isFinite(A.cur.x) || A.ride || A.seat || A.rideOn) continue;
      if (!inRect(pc.r, A.cur.x, A.cur.y, hOf(A))) continue;
      const raw = (prev.stage.actors || []).find((r) => idOf(r) === idOf(A)) || {};
      const dead = downAt(A, pT);
      let key = A.key || A.who; while (acts.some((q) => idOf(q) === key)) key += "_c";
      const keep = { who: A.who, key };
      for (const k of ["prop", "prop2", "loadout", "body_add", "body_hide", "body_off", "s", "scale", "dress", "head", "view", "offWalk", "ground", "sink", "z", "nofight"]) if (raw[k] !== undefined) keep[k] = JSON.parse(JSON.stringify(raw[k]));
      Object.assign(keep, { x: Math.round(A.cur.x), y: Math.round(A.cur.y), face: numFace(A.cur.face) || 1, pose: poseStr(A.cur.pose) || "stand", expr: dead && !dead.alive ? "eyes_closed" : A.cur.expr || raw.expr, do: dead ? [fallStep(dead, pT)] : [], _carry: 1 });
      if (dead) keep.idle = false;
      if (turnedEnd(A, pT)) keep.turned = A._tn53.bite ? { bite: A._tn53.bite } : true; // turn pass (motion 53): kept as the dead one it became
      acts.push(keep); kept.push(keep.key); changed++;
      const zombie = /zombie/.test(String(keep.expr || "")) || /^(dead|zombie|z_)/.test(base(A.who)) || !!keep.turned;
      if (!dead && zombie) add("DEAD_IDLE", prev, next, `${idOf(A)} (a live dead one) was in the frame at the end of ${prev.id}; kept standing — give it something to do in this shot`);
    }
    // someone would appear out of nothing on a frame the viewer is still looking at → this boundary stays a cut until the plan is fixed
    if (pops.length) {
      next.stage.actors = was; rep.cut++;
      add("POP", prev, next, `${pops.join(", ")} in the frame at the cut but not in ${prev.id} → stays a CUT: put them in ${prev.id} (where they are at this shot's start) or bring them in from off-frame / through a door`);
      continue;
    }
    // the seam itself: the carried shot's first frame against the previous shot's last — a figure still more than a step away (it
    // changed ground: onto a bridge deck, up a ladder; a blow's step-in at t = 0 …) would jump on screen → this boundary stays a cut
    {
      const S2 = mount(next); E.render(S2, 0, next.start || 0);
      const jumps = [];
      // unjump.mjs (2026-12-04): the measured seam per figure, kept on the JUMP item as `jump` (the message stays as it was)
      const det = { moves: [], late: lateDet, intr: [] };
      const all = [...pairs];
      for (const a of next.stage.actors || []) if ((a.ride || a.seat || a.rideOn) && !pairs.some((q) => q[1] === a)) { const A = prevList.find((P) => idOf(P) === idOf(a)); if (A) all.push([A, a]); }
      for (const [A, a] of all) {
        const B = S2.actors[idOf(a)]; if (!B || !B.cur || B.cur.hidden || !A.cur || A.cur.hidden) continue;
        const dd = Math.hypot(A.cur.x - B.cur.x, A.cur.y - B.cur.y);
        if (dd > 25 && inRect(pc.r, A.cur.x, A.cur.y, hOf(A))) {
          jumps.push(`${idOf(a)} ${Math.round(dd)} px`);
          const raw = rawPos[idOf(a)];
          det.moves.push({ key: idOf(a), prev: [r1(A.cur.x), r1(A.cur.y)], seam: [r1(B.cur.x), r1(B.cur.y)], ...(raw ? { raw } : {}), d: Math.round(dd), h: Math.round(hOf(A)),
            ...(a.ride || a.seat || a.rideOn || A.ride || A.seat || A.rideOn ? { ride: true } : {}), ...(a.ground || A.ground ? { ground: [A.ground ?? null, a.ground ?? null] } : {}) });
        }
      }
      // someone kept from the shot before (the planner left them out) who stands inside this shot's own framing once the camera has
      // arrived — the shot was composed without them (a close-up on a hand would be filled by a body) → a cut until the plan says
      const intr = new Set();
      if (kept.length) for (const f of [0.45, 0.75]) {
        const tt = Math.min(nd - 0.05, Math.max(0.3, f * nd)); E.render(S2, tt, (next.start || 0) + tt); const cr = camRect(S2), r = cr.r;
        // a figure in the background of a wide / full frame is just someone in the room; one that fills the frame (≥ 45 % of its
        // height, a medium or close framing) is in the way of what the shot shows
        for (const k of kept) { const B = S2.actors[k]; if (B && B.cur && !B.cur.hidden && inRect(r, B.cur.x, B.cur.y, hOf(B), -20) && hOf(B) * cr.z / 1080 >= 0.45) intr.add(k); }
      }
      jumps.push(...late);
      if (intr.size) jumps.push(`${[...intr].join(", ")} (left out of this shot, but standing in its framing)`);
      det.intr = [...intr];
      if (intr.size) det.keep = (next.stage.actors || []).filter((q) => intr.has(q.key)).map((q) => ({ ...JSON.parse(JSON.stringify(q)), _h: Math.round(hOf(S2.actors[q.key])) }));
      if (jumps.length) {
        next.stage.actors = was; rep.cut++;
        add("JUMP", prev, next, `${jumps.join(", ")} between ${prev.id}'s last frame and this shot's first → stays a CUT: start them where ${prev.id} leaves them (same ground), or move the change of ground inside one shot`);
        rep.items[rep.items.length - 1].jump = det;
        continue;
      }
    }
    if ((prev.stage.crowds || []).length && (next.stage.crowds || []).length) add("CROWD", prev, next, "crowds on both sides of the cut are not carried — check they continue");
    // POP_VEHICLE (owner 2026-11-28, H2-E040 20:06): flag heavy vehicles / machines / containers that pop into the live frame on a same-plate
    // continuation without entering in the previous shot — planners should look ahead 1–2 shots and pre-roll heavy entries smoothly.
    {
      const HEAVY = /^(vehicle|mobile_crane|tandem_heli|helicopter|boat|cargo_box|tractor|forklift|tank|apc|bulldozer)$/;
      const prevIds = new Set((prev.stage.objects || []).filter((o) => o && HEAVY.test(o.type)).map((o) => o.id || `${o.type}:${Math.round(o.x || 0)},${Math.round(o.y || 0)}`));
      const prevTypes = new Set((prev.stage.objects || []).filter((o) => o && HEAVY.test(o.type)).map((o) => o.type));
      for (const o of next.stage.objects || []) {
        if (!o || !HEAVY.test(o.type) || (o.at ?? 0) > 0.25) continue;
        const k = o.id || `${o.type}:${Math.round(o.x || 0)},${Math.round(o.y || 0)}`;
        if (prevIds.has(k) || (!o.id && prevTypes.has(o.type))) continue;
        const ox = Array.isArray(o.path?.points) ? o.path.points[0][0] : o.x;
        const oy = Array.isArray(o.path?.points) ? o.path.points[0][1] : o.y;
        if (Number.isFinite(ox) && Number.isFinite(oy) && inRect(pc.r, ox, oy, 120, -40)) {
          add("POP_VEHICLE", prev, next, `heavy object ${o.type}${o.id ? ":" + o.id : ""} appears inside frame at ${next.id} without entering in ${prev.id} — look ahead 1–2 shots and pre-roll its entry`);
        }
      }
    }
    // camera: from the frame the previous shot ended on into this shot's own
    const camOK = !(next.stage.cam && next.stage.cam.follow) && !next.stage.time; // slow motion: the glide runs on the stage clock (a touch longer on screen)
    const zr = Math.abs(Math.log((nc.z || 1) / (pc.z || 1))), dist = Math.hypot(nc.x - pc.x, nc.y - pc.y);
    let glide = Math.min(1.4, Math.max(0.6, 0.55 + 0.45 * zr + dist / 2400));
    glide = Math.max(0.3, Math.min(glide, 0.4 * nd));
    if (zr < 0.01 && dist < 3) glide = 0.05;
    next.stage.carry = { from: prev.id, ...(camOK ? { cam: [r1(pc.x), r1(pc.y), +pc.z.toFixed(4)], glide: +glide.toFixed(2) } : {}), ...(changed ? { was: { actors: was } } : {}) };
    if (!changed) delete next.stage.carry.was;
    rep.carried++;
    } catch (e) {
      // the engine could not draw one of the two shots in node: keep the cut, say so (the shot itself is checked by validate)
      next.stage.actors = was;
      delete next.stage.carry; rep.cut++;
      add("ERROR", prev, next, `engine error while carrying (${String(e && e.message || e).slice(0, 120)}) → stays a CUT`);
    }
  }
  carryAftermath(E, plan, cast, durOf, isStage, rep);
  carryLocks(E, plan, durOf, isStage, rep);
  carrySmallFire(E, plan, durOf, isStage, rep);
  carryPush(E, plan, durOf, isStage, rep);
  carryHide(E, plan, durOf, isStage, rep);
  carryTurn(plan, isStage, rep);
  rep.takeSync = syncTakeFollowers(plan);
  if (opts.report !== false) writeJson(path.join(dir, "h2", "carry_report.json"), rep);
  const by = {}; for (const it of rep.items) by[it.code] = (by[it.code] || 0) + 1;
  if (!opts.quiet) {
    log(`carry (one place = one take): ${rep.carried} of ${rep.boundaries} same-plate cuts now run on, ${rep.cut} stay cuts · ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ") || "no notes"}${opts.report === false ? "" : " → h2/carry_report.json"}`);
    for (const it of rep.items.filter((x) => x.code !== "SKIP" && (!opts.only || opts.only(x))).slice(0, opts.only ? 400 : 40)) log(`  ${it.code.padEnd(9)} ${it.next} (${Math.floor(it.at / 60)}:${String(Math.floor(it.at % 60)).padStart(2, "0")}) ${it.msg}`);
  }
  return rep;
}

// the CLI runs in an async function, not as top-level await: carry --check imports pop-lib → fuse-takes, which imports this module back;
// a top-level await here would leave this module unfinished and that import would hang (2026-12-04)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) (async () => {
  const dir = path.resolve(process.argv[2] || ".");
  const sp = path.join(dir, "shots.json"), plan = readJson(sp);
  // --check [--parts 3,4]: the part files' CURRENT stages (and `cut`) over shots.json, in memory; prints the notes of those parts;
  // writes nothing — for planners fixing continuity while others work (h2-merge applies it for real)
  const ai = process.argv.indexOf("--parts");
  // --with <fragment> (token pass 4): a fight / fix fragment laid on last; only the boundaries into / out of its shots are reported
  if (process.argv.includes("--check")) {
    const { withArg, fragmentIds } = await import("./part-overlay.mjs");
    const frag = withArg(dir, process.argv.slice(3));
    const want = ai > 0 && !frag ? new Set(String(process.argv[ai + 1]).split(",").map(Number)) : null;
    // 2026-12-04: as h2-merge — the Master Take compiler first (pop-lib checkPlan; a fused take has no boundary inside it), and only the
    // scenes of the part(s) / fragment (carry never crosses a scene: same notes, ~60 s → a few s)
    const { checkPlan } = await import("./pop-lib.mjs");
    const byId = Object.fromEntries(plan.shots.map((t) => [t.id, t])); // story_part comes from shots.json
    const ids = fragmentIds(plan, frag);
    const partOf = (id) => (byId[id] && byId[id].story_part) || 0;
    const mineOf = (x) => (ids ? ids.has(x.next) || ids.has(x.prev) : !want || want.has(partOf(x.next)));
    let rep = null;
    await checkPlan(dir, { frag, ...(frag ? { scopeFrag: true } : want ? { scopeParts: [...want] } : {}), carryOnly: mineOf, onCarry: (r) => { rep = r; } });
    if (!rep) { console.error("carry is off: h2/cast.json has no `carry: 1`"); process.exit(1); }
    const mine = rep.items.filter((x) => mineOf(x) && ["POP", "JUMP", "STATE", "DEAD_IDLE", "ERROR"].includes(x.code));
    console.log(`${mine.length} boundary problem(s) (POP / JUMP / STATE / DEAD_IDLE / ERROR) in ${frag ? frag.file : want ? "part(s) " + [...want].join(",") : "the episode"}`);
    process.exit(0);
  }
  if (process.argv.includes("--off")) { log(`carry removed from ${stripCarry(plan)} shot(s)`); writeJson(sp, plan); process.exit(0); }
  const rep = applyCarry(dir, plan, { quiet: process.argv.includes("--quiet") });
  if (!rep) { console.error("carry is off: h2/cast.json has no `carry: 1`"); process.exit(1); }
  writeJson(sp, plan);
})();
