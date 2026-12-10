// H3 hit-stop and blow tempo (owner rules, docs/fight-rules.md: "the engine adds wind-up, a 2–3-frame swing, hit-stop (2/3/5
// frames) …"; "blows chained 0.45–0.65 s (strikes tempo: fierce)"). The H2 numbers: channel/h2/src/stage/40c_combat_strike_m14_m15.js
// (STRIKE light / heavy / kill: hold 0.067 / 0.1 / 0.167 s, catch 0.13 / 0.2 / 0.27 s; tempo fierce / firm / rough).
//
// HIT-STOP is a per-actor TIME REMAP compiled into the track (track.spec.hitStops = [{ t, hold, catch }]), not a simulation: the
// actor's own clock stops at t for `hold` seconds, then runs fast for `catch` seconds until it is back on the scene clock
// (H2's aClock). So the scene never stretches and the actor's later clips stay where they were planned — the freeze eats into the
// follow-through of the attacker and the first part of the reaction / fall of the one hit. evalTrack evaluates a track at its own
// clock; what it reads of OTHER bodies it reads at the real time again (the clock's inverse), so two actors frozen on the same
// blow see each other exactly, and a third one that is not frozen is seen where it really is. trackEvents maps clip events back
// to real time (an event inside a freeze / catch-up comes a little later; the strike itself stays on its frame).
//
// TEMPO warps one attack segment: the wind-up (clip start -> strike) plays at `pre` x its rate, the follow-through at `post` x —
// a segment field `warp: { tau, pre, post }` (tau = the strike's time inside the clip, clip seconds). segTau / segTimeAt are the
// clip clock of a segment and its inverse (motion-track.js uses them for every segment; no warp = the old `(t - t0) * rate + offset`).

const F = 1 / 30;
// every blow gets one (owner rule) — a scene opts out with `hitStop: false`, a contact with `hitStop: 0`
export const HITSTOP_DEFAULT = true;
// hold = the freeze, catch = how long the actor then runs fast to get back on the scene clock
export const STOP = { light: { hold: 2 * F, catch: 0.13 }, heavy: { hold: 3 * F, catch: 0.2 }, kill: { hold: 5 * F, catch: 0.27 } };
// fierce = ELITE (snap wind-up, 2-frame stop, short follow-through cut into the next wind-up) · firm = SKILLED · rough = ORDINARY
// (wide, the body carried on past the contact). pre / post = wind-up / follow-through speed, dt = the default chain spacing,
// fade = how fast the attack segment takes over (the next wind-up cuts into the follow-through), holdMax / catchK = the hit-stop.
export const TEMPO = {
  fierce: { pre: 1.6, post: 1.7, dt: 0.45, fade: 0.1, holdMax: 2 * F, catchK: 0.4 },
  firm: { pre: 1.25, post: 1.3, dt: 0.55, fade: 0.13, holdMax: 3 * F, catchK: 0.6 },
  rough: { pre: 1.0, post: 0.9, dt: 0.65, fade: 0.16, holdMax: 3 * F, catchK: 0.7 },
};

/** The weight of a blow: "light" (2 frames) | "heavy" (3) | "kill" (5). c = the attack contact, clip = its clip, result. */
export function blowWeight(c, clip, result) {
  if (c.weight && STOP[c.weight]) return c.weight;
  if (result === "kill") return "kill";
  if (result === "knockdown" || result === "pin" || (clip && clip.push)) return "heavy";
  if ((clip && (clip.blow === "jab" || clip.blow === "cross")) || (c.strength ?? 1.1) < 0.9) return "light";
  return "heavy";
}
/** { hold, catch } for a blow: by weight, tempo; `frames` (a number on the contact's hitStop) overrides the freeze. */
export function hitStopFor(weight, tempo, frames) {
  const b = STOP[weight] || STOP.heavy, T = TEMPO[tempo];
  let hold = b.hold, ctch = b.catch;
  if (T) {
    hold = Math.min(hold, T.holdMax);
    ctch *= T.catchK;
  }
  if (typeof frames === "number" && frames !== true) hold = Math.max(0, frames) * F;
  return { hold, catch: Math.max(0.06, ctch) };
}

// ---- the actor's clock: windows [a, a + hold] frozen, [a + hold, a + hold + catch] fast, identity elsewhere
/** Sorted, non-overlapping windows from [{ t, hold, catch }] (a window that starts inside the one before shortens that one's catch-up). */
export function buildClock(stops) {
  const W = (stops || []).filter((s) => s && s.hold > 1e-6).map((s) => ({ a: s.t, h: s.hold, c: s.catch })).sort((x, y) => x.a - y.a);
  const out = [];
  for (const w of W) {
    const p = out[out.length - 1];
    if (p && w.a < p.a + p.h + p.c) {
      // (two blows on one actor close together: the first one's catch-up ends where the second freeze starts; one inside
      //  the first freeze is the same moment — the longer freeze wins)
      if (w.a - p.a < p.h + 0.04) {
        p.h = Math.max(p.h, w.a - p.a + w.h);
        p.c = Math.max(p.c, w.c);
        continue;
      }
      p.c = w.a - p.a - p.h;
    }
    out.push({ ...w });
  }
  return out;
}
/** Real time -> the actor's own time. */
export function clockFwd(W, t) {
  for (const w of W) {
    if (t < w.a) return t;
    if (t < w.a + w.h) return w.a;
    if (t < w.a + w.h + w.c) return w.a + catchAt(w, (t - w.a - w.h) / w.c);
  }
  return t;
}
// The catch-up's speed profile (s = 0..1 across it, own seconds gained since the freeze): it leaves the freeze at rest and
// rejoins the scene clock at speed 1 — v(s) = s + K * 6s(1-s), K = R - 1/2, R = (hold + catch) / catch — so the actor's
// speed never jumps at either end. A flat speed (the old R x) ended in an instant drop to 1 x that turned a fast step running
// through the end of the catch-up into a pop (_h3_fall_test fm kneeR 12.867 s).
const catchAt = (w, s) => {
  if (globalThis.process?.env?.H3_OFF_CATCH) return (w.h + w.c) * s; /*TMPTOGGLE*/
  const K = (w.h + w.c) / w.c - 0.5;
  return w.c * (s * s * 0.5 + K * s * s * (3 - 2 * s));
};
/** The actor's own time -> real time (on a freeze: its first frame). */
export function clockInv(W, u) {
  for (const w of W) {
    if (u <= w.a) return u;
    if (u < w.a + w.h + w.c) {
      // (catchAt is monotone in s: bisection, deterministic)
      let lo = 0, hi = 1;
      for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        if (catchAt(w, m) < u - w.a) lo = m;
        else hi = m;
      }
      return w.a + w.h + ((lo + hi) / 2) * w.c;
    }
  }
  return u;
}
/** The clock of a track (null = no hit-stop on it). */
export function trackClock(track) {
  if (!track || track._hsView === true) return null;
  if (track._hs === undefined) track._hs = track.spec && track.spec.hitStops && track.spec.hitStops.length ? buildClock(track.spec.hitStops) : null;
  return track._hs && track._hs.length ? track._hs : null;
}
/**
 * evalTrack's hook: { view, t } = the track as seen on its own clock (a view whose reads of other bodies go back to real
 * time) and the time to evaluate it at — or null (no hit-stop on this track: evaluate as always).
 */
export function hitStopView(track, t) {
  const W = trackClock(track);
  if (!W) return null;
  let view = track._hsV;
  if (!view) {
    view = Object.create(track);
    view._hsView = true;
    view._memo = {}; // (its own memo: keyed by the actor's own time)
    const inv = (x) => clockInv(W, x);
    if (track.actorJoints) view.actorJoints = (id, x, ask) => track.actorJoints(id, inv(x), ask);
    if (track.actorPos) view.actorPos = (id, x) => track.actorPos(id, inv(x));
    if (track.downOf) view.downOf = (id, x) => track.downOf(id, inv(x));
    track._hsV = view;
  }
  return { view, t: clockFwd(W, t) };
}
/** Events of a track ([{ t, … }], the actor's own time) -> real time. */
export function eventsToReal(track, list) {
  const W = trackClock(track);
  if (W) for (const e of list) e.t = clockInv(W, e.t);
  return list;
}

// ---- tempo: the clip clock of a segment
/** Clip time (seconds into the clip) of segment s at track time t. */
export function segTau(s, t) {
  const w = s.warp;
  if (!w) return (t - s.t0) * s.rate + s.offset;
  const tw = (w.tau - s.offset) / w.pre; // when the strike comes
  const dt = t - s.t0;
  return dt <= tw ? s.offset + dt * w.pre : w.tau + (dt - tw) * w.post;
}
/** Track time at which segment s reaches clip time tau (the inverse of segTau). */
export function segTimeAt(s, tau) {
  const w = s.warp;
  if (!w) return s.t0 + (tau - s.offset) / s.rate;
  const tw = (w.tau - s.offset) / w.pre;
  return tau <= w.tau ? s.t0 + (tau - s.offset) / w.pre : s.t0 + tw + (tau - w.tau) / w.post;
}
/** How an attack clip is laid out at a tempo: { pre, post, t0, t1, at(u) } around the strike at T (rate = the contact's rate). */
export function attackLayout(clip, T, rate = 1, tempo = null) {
  const P = TEMPO[tempo], pre = rate * (P ? P.pre : 1), post = rate * (P ? P.post : 1), su = clip.strike.u, d = clip.dur;
  const t0 = T - (su * d) / pre, t1 = T + ((1 - su) * d) / post;
  return { pre, post, t0, t1, at: (u) => (u <= su ? t0 + (u * d) / pre : T + ((u - su) * d) / post), warp: P ? { tau: su * d, pre, post } : null };
}
