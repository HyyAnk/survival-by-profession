// H2 — re-time shot plans to the real voice (H2-E041, 2026-12-02).
// Plans are written on the ESTIMATED timeline (`run.mjs cut`, 135 wpm); the recorded voice is faster, `run.mjs voice` re-times
// shots.json but keeps the plans. This compresses each shot's choreography onto its voiced length: every time on the shot's own
// clock × f, f = voiced / planned (per shot, capped at 1 — a shot that got longer keeps its plan and holds at the end).
// Table: h2/retime_table.json = { shots: { <id>: { planned, voiced } } }.
//
//   node pipeline/h2/retime.mjs <ep dir> --table h2/retime_table.json [--files h2/parts/_plan_p01a.json,…] [--dry] [--verbose]
//     default files = every h2/parts/_plan_*.json; rewrites them in place (compactJson); idempotent: every shot it re-timed gets a
//     top-level `retimed: <f>` (NOT stage.retimed — fuse-takes compares stage keys and would keep a cut between two factors) and is
//     skipped next time. `--verbose` lists numeric fields the rules do not know (kept as they are) — review them on a new kit.
//   import { retimeStage, retimeShot, factorFor, loadTable } from "./retime.mjs"   (fight-kit.mjs write() uses them)
//
// f is a number, or a piecewise map for a hand-authored Master Take (`take: [id0, id1, …]`: the stage clock runs over several shots,
// each with its own factor; planned offsets = the planned lengths summed (as the generators' `take()` builds them), voiced offsets =
// shots.json starts). A duration then maps as M(anchor + d) − M(anchor), anchor = its step's `t` / its object's `at`.
//
// FIELDS (T = a time on the shot clock → M(t); D = a duration → × f; K = keyframes [[t, …value]] → t only; W = windows [[t0, t1, …]]
// → t0, t1; L = a list of times [t, …] (or [{ t }]); S3 = [[t, dur, amp]]). Exact −1 (a sentinel) and "%" strings stay as written.
//   cam          keys K ([[t, [x, y, z]]]); from / to need nothing (they span the whole shot, whatever its length)
//   actors[]     enter / exit { at T, dur D }, beam { aim K, at T, until T }, breath.calm D
//   steps do[]   t T · blend, armBlend, say, chat, talk, fadeIn, fade (number) D · inside any verb object: dur, hold, blend, getup,
//                riseDur, calm, each, pace (stairs: s per tread), rise (number), delay, wait D; `at` (number) D (relative to the step:
//                sink.at); until / free (pinned.free) T · go: dur D (a go without dur but with `speed`: speed / f) · cycle with `n`
//                (a counted cycle): rate / f · strike.hit.getup: the RISE MOMENT maps on the shot clock (the engine's fixed hold +
//                fall come first: getup' = M(t + 0.12 + fall + getup) − M(t) − 0.12 − fall) + riseDur written × f (default 1.1) ·
//                `rise: true` → { dur: 1.1 × f } · turn (motion 53) without dur → { style, dur: its default (slow 5.0 / 4.1 when
//                down, fast 1.8, wake 2.6) × f }
//   crowd[]      at / until T · go { at T, dur D } · look[] { at T, dur D } · jerk L · stagger D · phases[] { at T, dur D, go { at D
//                (relative to the phase), dur D } } · react { at T, dur D } · kill { at T, dur D, fall D } · enter / exit { at T, dur D }
//   objects[]    top `at`: number T | [[t0, t1]] W | [t…] L; at / until / t / start / stop / flameout / plug / tear / rip / release /
//                pickAt / rightAt / free / panel / straps / pads / barSnap / up T (any depth, numbers); dur / hold / life / grow / pop /
//                anim / dustFor / hang / spool / every / each / step / jitter / delay / getup / riseDur / nose / gap (not holding_stack:
//                px) / out (number) / sink (number) / fade (number) D; fade [t0, t1] W
//                K: keys cruise pitch flaps alt soft open throttle bar pay level fill(array) speed(array) boil turn tilt tailgate sink
//                skid brake([[t, v]]) bulge state changes on(array; bigjet engines.*.on = W) y(rope_drop)
//                W: run reverse slide grass notes strain lights(array) spray tyre_smoke lock(array) write([t0, t1])
//                L: shock chime bolts hits(array) shots times kick brake([t…]) flip · S3: shake · moves[] { at T, dur D }
//                per type: defib open T (elsewhere a number `open` = how far open: kept) · room_smoke fill D · rope load / assault hits
//                { from T, to T } (+ hits.every D) · bigjet land.sink (m/s) kept · loupe content (write W, flip L, step D, objects[] =
//                full objects) · briefing hazards[] / nodes[] `at` = [x, y] (kept)
//   stage        slowmo { at T, dur D } (the window's rate stays) · tint.to { at T, dur D } · dark { keys K, pools[] at T } ·
//                fx.shake S3 · turbulence { from T, to T, drops [t | { t, dur }], lurch [{ t, dur }] } · weather.strikes[].t T ·
//                sfx[] { at T, dur D } · flash L
//   shot         sfx[] { at T, dur D } · fx.shake S3 (a take follower stub keeps its own clock and factor)
// KEPT (not time, or a natural frequency that would look frantic sped up): rates / periods / Hz (cycle.rate of an open loop, snap /
// struggle rate, glow pulse, sway.period, smoke period, holding_stack period), speeds (px/s, m/s), counts, positions, fractions
// (climb / cross grab.at = a fraction of the climb, hinge lock.at = a spot on the leaf, slip, value), amplitudes.
// NOT SCALED (engine constants, no field to scale): strike wind-up / contact timing (tempo tables), default fall / blend
// lengths of steps that do not write them, crowd / step `go` without dur (speed-derived), auto-steps the engine adds — so blows chain closer and a default-length fall can run
// past a shorter cut (carry keeps it falling into the next shot).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, compactJson } from "../lib/common.mjs";

const r3 = (v) => Math.round(v * 1000) / 1000;
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isPct = (v) => typeof v === "string" && /^-?[\d.]+%$/.test(v);
const SENT = (v) => v === -1;

// ---------------------------------------------------------------- the time map
/** a uniform factor, or a piecewise take map: pieces = [{ p0, p1, v0, f }] (planned window → voiced start, factor) */
export function timeMap(f) {
  if (f && typeof f === "object" && typeof f.t === "function") return f;   // already a map (uniform or a take's pieceMap)
  const k = Math.min(1, +f);
  return { f: k, t: (x) => x * k, d: (x) => x * k };
}
export function pieceMap(pieces) {
  const P = pieces.slice().sort((a, b) => a.p0 - b.p0);
  const t = (x) => {
    if (x <= P[0].p0) return P[0].v0 + (x - P[0].p0) * P[0].f;
    for (const q of P) if (x < q.p1) return q.v0 + (x - q.p0) * q.f;
    const L = P[P.length - 1];
    return L.v0 + (x - L.p0) * L.f;
  };
  const tot = P.reduce((s, q) => s + (q.p1 - q.p0), 0), vt = P.reduce((s, q) => s + (q.p1 - q.p0) * q.f, 0);
  return { pieces: P, f: tot ? vt / tot : 1, t, d: (x, a = 0) => t(a + x) - t(a) };
}

// ---------------------------------------------------------------- rules
// ("stop" only per type: a crowd phase's stop = px; the bigjet engine stop = t)
const T_KEYS = new Set(["at", "until", "t", "start", "flameout", "plug", "tear", "rip", "release", "pickAt", "rightAt", "free", "panel", "straps", "pads", "barSnap", "up"]);
const D_KEYS = new Set(["dur", "hold", "life", "grow", "pop", "anim", "dustFor", "hang", "spool", "every", "each", "step", "jitter", "delay", "getup", "riseDur", "nose", "gap", "out", "sink", "fade", "wait", "stagger", "blend", "armBlend"]);
const K_KEYS = new Set(["keys", "cruise", "pitch", "flaps", "alt", "soft", "open", "throttle", "bar", "pay", "level", "fill", "speed", "boil", "turn", "tilt", "tailgate", "sink", "skid", "brake", "bulge", "state", "changes", "on"]);
const W_KEYS = new Set(["run", "reverse", "slide", "grass", "notes", "strain", "lights", "spray", "tyre_smoke", "lock", "write"]);
const L_KEYS = new Set(["shock", "chime", "bolts", "hits", "shots", "times", "kick", "brake", "flip", "jerk"]);
const SKIP_KEYS = new Set(["art", "poly", "fg", "quad", "points", "line", "region", "area", "seats", "colors", "labels", "lines", "marks", "anchors", "ground", "shelves", "aim_pts"]);
// numbers that are not times (kept; listed so --verbose shows only the unknown rest)
const KEEP_NUM = new Set(["x", "y", "z", "x0", "x1", "y0", "y1", "cx", "cy", "rx", "ry", "dx", "dy", "w", "h", "r", "R", "s", "k", "m", "n", "face", "scale", "seed", "alpha", "amp", "rate", "period", "pulse", "flicker", "twinkle", "size", "len", "yaw", "rot", "angle", "dir", "spread", "drift", "restless", "tremble", "motion", "base", "bent", "platform", "steps", "ceil", "floor", "ceiling", "horizon", "depth", "intensity", "ppm", "rows", "per", "straps_n", "hand", "recvHand", "freeArm", "push", "lean", "arc", "spin", "dist", "jolt", "value", "from", "to", "slip", "spacing", "rampSpeed", "stairSpeed", "pack", "posts", "temp", "pads_n", "body", "nose_fold_deg", "feather", "low", "band", "sag", "wind", "puff", "rise", "glow", "into", "beats", "mesh", "hooks", "coil", "slack", "reach", "stop", "against", "foot", "d", "lat", "z0", "fill", "open", "skid", "tilt", "sink", "out", "gap", "lip", "k2", "heap", "pull", "rust", "smoke", "nose_fold", "deg", "flare", "speed", "g", "heave", "roll", "calm", "max", "jitterPx", "rank", "count", "vol", "level", "volume", "dB", "db", "gain", "pan", "pitch", "loop", "mix", "turn", "freeze", "grab_u", "tight", "loose", "throttle", "brake", "id", "row", "dustColor", "aim", "each_n", "pt", "kill", "sit", "on", "off", "end", "ring", "toward", "snap", "hop", "sway", "take", "toss"]);

/** the walker: ctx = { M, type, where: "obj"|"step"|"crowd"|"stage"|"sfx", unk: Map, anchor } */
function T(ctx, v) { return isNum(v) && !SENT(v) ? r3(ctx.M.t(v)) : v; }
function D(ctx, v, a) { return isNum(v) && !SENT(v) ? r3(ctx.M.d(v, a ?? ctx.anchor ?? 0)) : v; }
const kfr = (ctx, arr) => arr.map((k) => (Array.isArray(k) && isNum(k[0]) ? [T(ctx, k[0]), ...k.slice(1)] : k));
const win = (ctx, arr) => {
  if (arr.length && isNum(arr[0]) && arr.length >= 2 && !Array.isArray(arr[1])) return [T(ctx, arr[0]), T(ctx, arr[1]), ...arr.slice(2)]; // one [t0, t1]
  return arr.map((k) => (Array.isArray(k) && isNum(k[0]) ? [T(ctx, k[0]), isNum(k[1]) ? T(ctx, k[1]) : k[1], ...k.slice(2)] : k));
};
const lst = (ctx, arr) => arr.map((v) => (isNum(v) ? T(ctx, v) : v && typeof v === "object" && !Array.isArray(v) ? node(ctx, v, "") : v));
const s3 = (ctx, arr) => arr.map((k) => (Array.isArray(k) && isNum(k[0]) ? [T(ctx, k[0]), isNum(k[1]) ? D(ctx, k[1], k[0]) : k[1], ...k.slice(2)] : k));

let REP = null; // { unk: Map, log: Map } while a report is asked for (retimeShot / retimeStage 3rd argument)
const tag = (ctx, key, p) => `${ctx.where}${ctx.type ? ":" + ctx.type : ""} ${p}${key}`;
function audit(ctx, key, p) { if (REP && REP.log) { const q = tag(ctx, key, p); REP.log.set(q, (REP.log.get(q) || 0) + 1); } }
function unknown(ctx, key, p) { if (REP && REP.unk) { const q = tag(ctx, key, p); REP.unk.set(q, (REP.unk.get(q) || 0) + 1); } }

/** generic node: applies the key rules to every field, recursing into objects / arrays of objects */
function node(ctx, o, p, top = false) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return o;
  const own = isNum(o.at) ? o.at : isNum(o.t) ? o.t : null, save = ctx.anchor;
  if (own != null && ctx.where !== "step") ctx.anchor = own;   // a step's own sub-times are relative to its t
  for (const [k, v] of Object.entries(o)) {
    if (SKIP_KEYS.has(k) || isPct(v)) continue;
    const special = SPECIAL(ctx, o, k, v, p, top);
    if (special !== undefined) { if (special !== v) audit(ctx, k, p); o[k] = special; continue; }
    if (isNum(v)) {
      if (T_KEYS.has(k)) { o[k] = k === "at" && ctx.where === "step" ? D(ctx, v) : T(ctx, v); audit(ctx, k, p); }
      else if (D_KEYS.has(k)) { o[k] = D(ctx, v); audit(ctx, k, p); }
      else if (!KEEP_NUM.has(k)) unknown(ctx, k, p);
      continue;
    }
    if (Array.isArray(v)) {
      if (!v.length) continue;
      const aoa = Array.isArray(v[0]), aon = isNum(v[0]);
      let how = null;
      if (k === "moves" || (!aoa && !aon && v[0] && typeof v[0] === "object")) { o[k] = v.map((q) => node(ctx, q, `${p}${k}[].`)); continue; }
      if (k === "shake" && aoa) { o[k] = s3(ctx, v); how = "S3"; }
      else if (W_KEYS.has(k) && (aoa || aon)) { o[k] = win(ctx, v); how = "W"; }
      else if (K_KEYS.has(k) && aoa) { o[k] = kfr(ctx, v); how = "K"; }
      else if (L_KEYS.has(k) && aon) { o[k] = lst(ctx, v); how = "L"; }
      else if (k === "at" && top && aoa) { o[k] = win(ctx, v); how = "W"; }
      else if (k === "at" && top && aon) { o[k] = lst(ctx, v); how = "L"; }
      else if (k === "fade" && aon) { o[k] = win(ctx, v); how = "W"; }
      if (how) audit(ctx, `${k}[${how}]`, p);
      continue;
    }
    if (v && typeof v === "object") o[k] = node(ctx, v, `${p}${k}.`);
  }
  ctx.anchor = save;
  return o;
}

/** per-type / per-place exceptions: return a new value, or undefined for the generic rule */
function SPECIAL(ctx, o, k, v, p, top) {
  const ty = ctx.type;
  if (ctx.where === "obj") {
    if (k === "open" && isNum(v)) return ty === "defib" ? T(ctx, v) : v;                          // defib: t; door / hinge: how far open
    if (k === "fill" && isNum(v)) return ty === "room_smoke" ? D(ctx, v) : v;
    if (k === "gap" && isNum(v) && ty === "holding_stack") return v;                               // px between two heights
    if ((k === "from" || k === "to") && isNum(v) && ((ty === "rope" && p === "load.") || (ty === "assault" && p === "hits."))) return T(ctx, v);
    if (k === "sink" && isNum(v) && ty === "bigjet") return v;                                     // land.sink m/s
    if (k === "on" && Array.isArray(v) && ty === "bigjet" && /^engines\./.test(p)) return win(ctx, v);
    if (k === "y" && Array.isArray(v) && Array.isArray(v[0])) return ty === "rope_drop" ? kfr(ctx, v) : v;
    if (k === "at" && !top && Array.isArray(v)) return v;                                          // hazards / nodes / lock: [x, y] / a spot
    if (k === "content" && ty === "loupe" && v && typeof v === "object") return loupeContent(ctx, v);
    if (k === "slide" && Array.isArray(v) && ty !== "bigjet") return v;
  }
  if (ctx.where === "step") {
    if (k === "at" && (p === "grab." || /grab\.$/.test(p))) return v;                              // climb / cross grab.at = a fraction of the climb
    if (k === "at" && Array.isArray(v)) return v;                                                  // cross.at / grip.at = a point
    if ((k === "rise" || k === "pace" || k === "calm") && isNum(v)) return D(ctx, v);              // thrown.rise / stairs.pace / breath.calm (s)
  }
  if (ctx.where === "crowd" && k === "fall" && isNum(v)) return D(ctx, v);                         // kill.fall (s)
  if (k === "stop" && isNum(v) && ty === "bigjet" && /^engines\./.test(p)) return T(ctx, v);       // an engine's stop t
  return undefined;
}

function loupeContent(ctx, C) {
  const sub = { ...ctx, where: "obj" };
  const shW = (P) => { if (P && Array.isArray(P.write)) P.write = win(sub, P.write); };
  shW(C); shW(C.left); shW(C.right);
  for (const sp of C.spreads || C.then || []) { shW(sp.left); shW(sp.right); }
  if (Array.isArray(C.flip)) C.flip = lst(sub, C.flip); else if (isNum(C.flip)) C.flip = T(sub, C.flip);
  if (isNum(C.step)) C.step = D(sub, C.step);
  if (Array.isArray(C.objects)) C.objects = C.objects.map((q) => retimeObject(q, ctx.M));
  return C;
}

// ---------------------------------------------------------------- parts
function retimeObject(o, M) {
  if (!o || typeof o !== "object") return o;
  return node({ M, type: o.type || "?", where: "obj", anchor: 0 }, o, "", true);
}

const STEP_D = new Set(["blend", "armBlend", "say", "chat", "talk", "fadeIn"]);
function retimeStep(q, M, who) {
  if (!q || typeof q !== "object") return q;
  const ctx = { M, type: who, where: "step", anchor: isNum(q.t) ? q.t : 0 };
  const a = ctx.anchor;
  // a body blow that knocks down and gets up (strike.hit.getup): the engine adds hold (≤ 0.1 at fierce / firm / rough) + 0.02 + the
  // fall (down.dur, 0.9) before `getup` and rises over riseDur (1.1) — fixed lengths. Scale the RISE MOMENT on the shot clock, not
  // getup alone (else the body is still down at the cut and stands in the next shot: carry STATE), and write riseDur scaled.
  let rise = null;
  const H = q.strike && q.strike.hit;
  if (H && typeof H === "object" && isNum(H.getup)) {
    const dn = H.down !== undefined ? H.down : q.strike.down, dd = dn && typeof dn === "object" && isNum(dn.dur) ? dn.dur : 0.9, lead = 0.1 + 0.02;
    const r0 = a + lead + dd + H.getup, dd2 = dn && typeof dn === "object" && isNum(dn.dur) ? M.d(dd, a + lead) : dd;
    rise = { getup: r3(Math.max(0.05, M.t(r0) - M.t(a) - lead - dd2)), riseDur: r3(M.d(isNum(H.riseDur) ? H.riseDur : 1.1, r0)) };
  }
  if (q.rise === true) q.rise = { dur: 1.1 };                                                       // the engine default, so it scales
  for (const [k, v] of Object.entries(q)) {
    if (k === "t") continue;
    if (isNum(v)) {
      if (STEP_D.has(k) || k === "fade") q[k] = D(ctx, v, a);
      else if (!KEEP_NUM.has(k) && k !== "rise" && k !== "nod" && k !== "brace") unknown(ctx, k, "");
      continue;
    }
    if (k === "go" && v && typeof v === "object") {
      if (isNum(v.dur)) v.dur = D(ctx, v.dur, a);
      else if (isNum(v.speed)) v.speed = r3(v.speed / M.f);
      else unknown(ctx, "dur(missing: go not re-timed)", "go.");
      continue;
    }
    if (k === "cycle" && v && typeof v === "object") {
      if (isNum(v.n) && isNum(v.rate)) v.rate = r3(v.rate / M.f);                                   // a counted cycle ends in its scaled window
      if (isNum(v.dur)) v.dur = D(ctx, v.dur, a);
      continue;
    }
    if (v && typeof v === "object" && !Array.isArray(v)) q[k] = node(ctx, v, `${k}.`);
  }
  if (rise) Object.assign(q.strike.hit, rise);
  if (isNum(q.t)) q.t = T(ctx, q.t);
  return q;
}

function retimeActor(A, M) {
  if (!A || typeof A !== "object") return A;
  const ctx = { M, type: "actor", where: "obj", anchor: 0 };
  for (const k of ["enter", "exit"]) if (A[k] && typeof A[k] === "object") A[k] = node(ctx, A[k], `${k}.`);
  if (A.beam && typeof A.beam === "object") {
    const B = A.beam;
    if (Array.isArray(B.aim) && Array.isArray(B.aim[0]) && isNum(B.aim[0][0]) && B.aim[0].length === 2 && Array.isArray(B.aim[0][1])) B.aim = kfr(ctx, B.aim);
    for (const k of ["at", "until"]) if (isNum(B[k])) B[k] = T(ctx, B[k]);
  }
  if (A.breath && typeof A.breath === "object" && isNum(A.breath.calm)) A.breath.calm = D(ctx, A.breath.calm);
  // turn (motion 53) without dur: write the style's default length (guide/turning.md) so the whole beat scales
  if (Array.isArray(A.do)) for (const q of A.do) {
    if (!q || !q.turn || (typeof q.turn === "object" && isNum(q.turn.dur))) continue;
    const style = typeof q.turn === "string" ? q.turn : q.turn.style || "slow";
    const down = A.do.some((s) => s !== q && s.down && isNum(s.t) && s.t <= (q.t ?? 0)) || /^lie|^dead_/.test(String(A.pose || ""));
    const base = { slow: down ? 4.1 : 5.0, fast: 1.8, wake: 2.6 }[style];
    if (base) q.turn = { ...(typeof q.turn === "object" ? q.turn : {}), style, dur: base };
  }
  if (Array.isArray(A.do)) A.do = A.do.map((q) => retimeStep(q, M, A.key || A.who));
  return A;
}

function retimeCrowd(C, M) {
  if (!C || typeof C !== "object") return C;
  const ctx = { M, type: C.kind || C.type || "crowd", where: "crowd", anchor: 0 };
  if (Array.isArray(C.phases)) C.phases = C.phases.map((P) => {
    if (!P || typeof P !== "object") return P;
    const a = isNum(P.at) ? P.at : 0;
    if (P.go && typeof P.go === "object") { // go.at is relative to the phase
      if (isNum(P.go.at)) P.go.at = D(ctx, P.go.at, a);
      if (isNum(P.go.dur)) P.go.dur = D(ctx, P.go.dur, a + (P.go.at || 0));
    }
    const { go, ...rest } = P; const out = node(ctx, rest, "phases[].");
    return go ? { ...out, go: P.go, ...{} } : out;
  });
  const { phases, ...rest } = C; const out = node(ctx, rest, "", true);
  for (const k of Object.keys(out)) C[k] = out[k];
  return C;
}

function retimeStageLevel(st, M) {
  const ctx = { M, type: "stage", where: "stage", anchor: 0 };
  if (st.cam && typeof st.cam === "object" && Array.isArray(st.cam.keys)) st.cam.keys = kfr(ctx, st.cam.keys);
  if (st.slowmo) st.slowmo = Array.isArray(st.slowmo) ? st.slowmo.map((w) => node(ctx, w, "slowmo.")) : node(ctx, st.slowmo, "slowmo.");
  if (st.tint && typeof st.tint === "object") st.tint = node(ctx, st.tint, "tint.");
  if (st.dark && typeof st.dark === "object") st.dark = node(ctx, st.dark, "dark.");
  if (st.fx && typeof st.fx === "object") st.fx = node(ctx, st.fx, "fx.");
  if (Array.isArray(st.flash)) st.flash = lst(ctx, st.flash);
  if (st.weather && typeof st.weather === "object") st.weather = node(ctx, st.weather, "weather.");
  if (st.turbulence && typeof st.turbulence === "object") {
    const U = st.turbulence;
    for (const k of ["from", "to"]) if (isNum(U[k])) U[k] = T(ctx, U[k]);
    if (Array.isArray(U.drops)) U.drops = U.drops.map((d) => (isNum(d) ? T(ctx, d) : node(ctx, d, "drops[].")));
    if (Array.isArray(U.lurch)) U.lurch = U.lurch.map((d) => node(ctx, d, "lurch[]."));
  }
  if (Array.isArray(st.sfx)) st.sfx = st.sfx.map((c) => (c && typeof c === "object" ? node({ ...ctx, where: "sfx" }, c, "sfx.") : c));
}

/** a re-timed deep copy of a stage; f = a factor (capped at 1) or a pieceMap */
export function retimeStage(stage, f, report = null) {
  const M = timeMap(f), st = clone(stage), prev = REP;
  if (report) REP = report;
  if (!st || typeof st !== "object") return st;
  retimeStageLevel(st, M);
  if (Array.isArray(st.actors)) st.actors = st.actors.map((A) => retimeActor(A, M));
  if (Array.isArray(st.crowd)) st.crowd = st.crowd.map((C) => retimeCrowd(C, M));
  if (Array.isArray(st.objects)) st.objects = st.objects.map((o) => retimeObject(o, M));
  REP = prev;
  return st;
}

/** a re-timed deep copy of a shot (stage + shot-level sfx / fx), marked `retimed: <f>` */
export function retimeShot(shot, f, report = null) {
  const M = timeMap(f), s = clone(shot), prev = REP;
  if (report) REP = report;
  if (s.stage) s.stage = retimeStage(s.stage, M);
  const ctx = { M, type: "shot", where: "sfx", anchor: 0 };
  if (Array.isArray(s.sfx)) s.sfx = s.sfx.map((c) => (c && typeof c === "object" ? node(ctx, c, "sfx.") : c));
  if (s.fx && typeof s.fx === "object") s.fx = node({ ...ctx, where: "stage" }, s.fx, "fx.");
  s.retimed = r3(M.f);
  REP = prev;
  return s;
}

// ---------------------------------------------------------------- factors
export function loadTable(epDir, rel = "h2/retime_table.json") {
  const p = path.resolve(epDir, rel);
  if (!fs.existsSync(p)) return null;
  const J = readJson(p);
  return J.shots || J;
}
const fOf = (e) => (e && e.planned > 0 && e.voiced > 0 ? Math.min(1, e.voiced / e.planned) : null);

/**
 * factorFor(shot, table, voicedStart?) → a number (≤ 1), a pieceMap (a take master), or null (no entry: leave it).
 * voicedStart(id) → the shot's voiced start (shots.json), for a take's voiced offsets (default: the voiced lengths summed).
 */
export function factorFor(shot, table, voicedStart = null) {
  if (!table || !shot) return null;
  if (Array.isArray(shot.take) && shot.take.length > 1 && shot.stage) {
    const pieces = []; let p0 = 0, v0 = 0;
    const s0 = voicedStart ? voicedStart(shot.take[0]) : null;
    for (const id of shot.take) {
      const e = table[id]; if (!e) return null;
      const vs = voicedStart && s0 != null && voicedStart(id) != null ? voicedStart(id) - s0 : v0;
      pieces.push({ p0, p1: p0 + e.planned, v0: vs, f: fOf(e) });
      p0 += e.planned; v0 = vs + e.voiced;
    }
    return pieceMap(pieces);
  }
  return fOf(table[shot.id]);
}

// ---------------------------------------------------------------- CLI
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = { _: [] };
  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    if (a.startsWith("--")) { const k = a.slice(2); const v = process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[++i] : true; args[k] = v; } else args._.push(a);
  }
  const ep = path.resolve(args._[0] || ".");
  const table = loadTable(ep, typeof args.table === "string" ? args.table : "h2/retime_table.json");
  if (!table) { console.error("retime: no table (h2/retime_table.json)"); process.exit(1); }
  const plan = readJson(path.join(ep, "shots.json"));
  const START = Object.fromEntries(plan.shots.map((s) => [s.id, s.start]));
  const pdir = path.join(ep, "h2", "parts");
  const files = typeof args.files === "string"
    ? args.files.split(",").map((f) => path.resolve(ep, f.trim()))
    : fs.readdirSync(pdir).filter((f) => /^_plan_.*\.json$/.test(f)).sort().map((f) => path.join(pdir, f));
  const report = args.verbose ? { unk: new Map(), log: new Map() } : null;
  let tot = { done: 0, skip: 0, none: 0, capped: 0, stub: 0 }, fs_ = [];
  for (const file of files) {
    const P = readJson(file);
    let c = { done: 0, skip: 0, none: 0 };
    P.shots = (P.shots || []).map((s) => {
      if (s.retimed != null) { c.skip++; return s; }
      const isStub = !s.stage && s.takeOf;
      const f = factorFor(s, table, (id) => START[id] ?? null);
      if (f == null) { c.none++; if (!isStub || s.sfx) console.log(`  ! ${path.basename(file)} ${s.id}: no table entry — kept`); return s; }
      const fv = typeof f === "number" ? f : f.f;
      if (table[s.id] && table[s.id].voiced > table[s.id].planned) tot.capped++;
      if (isStub) tot.stub++;
      c.done++; fs_.push(fv);
      return retimeShot(s, f, report);
    });
    tot.done += c.done; tot.skip += c.skip; tot.none += c.none;
    console.log(`${path.basename(file)}: ${c.done} re-timed, ${c.skip} already, ${c.none} without entry${args.dry ? " (dry)" : ""}`);
    if (!args.dry && c.done) fs.writeFileSync(file, compactJson(P) + "\n");
  }
  fs_.sort((a, b) => a - b);
  const med = fs_.length ? fs_[Math.floor(fs_.length / 2)] : null;
  console.log(`retime: ${tot.done} shots re-timed (${tot.stub} take stubs), ${tot.skip} already marked, ${tot.none} without entry, ${tot.capped} capped at f = 1` +
    (fs_.length ? ` · f ${fs_[0].toFixed(3)}–${fs_[fs_.length - 1].toFixed(3)}, median ${med.toFixed(3)}` : ""));
  if (report) {
    console.log("fields re-timed (where:type path):"); for (const [k, n] of [...report.log].sort()) console.log(`  ${n}× ${k}`);
    console.log("numeric fields the rules do not know (kept):"); for (const [k, n] of [...report.unk].sort((a, b) => b[1] - a[1])) console.log(`  ${n}× ${k}`);
  }
}
