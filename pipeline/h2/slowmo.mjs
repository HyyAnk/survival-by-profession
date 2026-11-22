// motion 28 (2026-11-21): slow motion on a key beat — the same maths as stage.js SLOWMO28 (keep the two in step).
//   stage.slowmo = { at, dur? (0.6), rate? (0.3), ease? (0.15), push? (0.05), look? (true), sfx? (true) } | [ … ] (≤ 2, apart)
//   at / dur on the STAGE clock; the shot keeps its length, the stage clock ends `lag` s earlier.
// Used by merge.mjs (SFX re-timed from the stage clock to the shot clock + whoosh in / release out) and validate.mjs (tail check).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function slowWins(sm) {
  return (Array.isArray(sm) ? sm : [sm]).filter((q) => q && Number.isFinite(+q.at))
    .map((q) => ({ at: +q.at, dur: Math.max(0.05, +(q.dur ?? 0.6)), rate: clamp(+(q.rate ?? 0.3), 0.08, 0.9), r: clamp(+(q.ease ?? 0.15), 0.04, 0.6), sfx: q.sfx !== false }))
    .sort((a, b) => a.at - b.at).slice(0, 2);
}

// → { W: [{ …win, t0, t1, t2, t3 (shot seconds) }], lag, dropped }
export function slowPlan(sm) {
  const W = [], dropped = []; let lag = 0, last = 0;
  for (const q of slowWins(sm)) {
    const t1 = q.at + lag + (q.r * (1 - q.rate)) / 2, t0 = t1 - q.r;
    if (t0 < last - 1e-6) { dropped.push(q); continue; }
    const t2 = t1 + q.dur / q.rate, t3 = t2 + q.r;
    W.push({ ...q, t0: Math.max(0, t0), t1, t2, t3 }); last = t3;
    lag += q.r * (1 - q.rate) + q.dur * (1 / q.rate - 1);
  }
  return { W, lag, dropped };
}

// stage seconds → shot seconds (the inverse of the warp; exact on each linear piece of the speed ramp)
export function stageToShot(sm, s) {
  const { W } = slowPlan(sm);
  // walk the speed keys: speed is piecewise linear in SHOT time; integrate piece by piece until the stage clock reaches s
  const K = [[0, 1]]; for (const w of W) K.push([w.t0, 1], [w.t1, w.rate], [w.t2, w.rate], [w.t3, 1]);
  let acc = 0;
  for (let i = 1; i < K.length; i++) {
    const [a, va] = K[i - 1], [b, vb] = K[i], area = ((va + vb) / 2) * (b - a);
    if (acc + area >= s) { // solve inside [a, b]: acc + va·x + (vb − va)/(2(b − a))·x² = s
      const need = s - acc, c2 = (vb - va) / (2 * Math.max(1e-9, b - a));
      const x = Math.abs(c2) < 1e-9 ? need / va : (-va + Math.sqrt(va * va + 4 * c2 * need)) / (2 * c2);
      return a + x;
    }
    acc += area;
  }
  const [tl, vl] = K[K.length - 1];
  return tl + (s - acc) / vl;
}

// H2-E018 v12 E6 (2026-11-22): where a shot's STAGE clock ends — the clock its steps / rounds are written in (and what a "%" time is
// of, as in stage.js mountShot). A slow-motion shot (no written stage.time) ends `lag` s before the shot; else the shot length.
// The gate tools (fight-tempo, fight-level) judge a slow shot on this clock: nothing written after it ever plays.
export function stageEnd(st, dur) {
  if (!st || !st.slowmo || st.time) return dur;
  return Math.max(0.3, dur - slowPlan(st.slowmo).lag);
}
