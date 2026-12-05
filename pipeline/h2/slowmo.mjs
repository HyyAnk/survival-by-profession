// motion 28 (2026-11-21; 2026-12-05 speed-ramp curves): slow motion & speed-ramp on a key beat — exact match to stage.js SLOWMO28.
//   stage.slowmo = { at, curve?: "whip" | "dash" | "impact", dur? (0.6), rate? (0.3), ease? (0.15), burst? (1), burstDur? (0.5),
//     burstIn? (0.07), brake?, snap? (1), snapDur? (0.3), snapIn? (0.08), outEase?, push? (0.05), pull?, look? (true), lines?, sfx? (true) } | [ … ]
//   at / dur on the STAGE clock; the shot keeps its length, the stage clock ends `lag` s earlier (or later if burst saves more than slowmo spends).
// Used by merge.mjs (SFX re-timed from the stage clock to the shot clock + burst/slowmo whoosh / release) and validate.mjs (tail check).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const SLOWMO_CURVES = {
  whip:   { burst: 2.4, burstDur: 0.52, burstIn: 0.07, brake: 0.07, rate: 0.22, dur: 0.42, snap: 1.65, snapDur: 0.30, snapIn: 0.08, outEase: 0.10, push: 0.075, pull: 0.02, lines: true },
  dash:   { burst: 3.0, burstDur: 0.56, burstIn: 0.06, brake: 0.05, rate: 0.16, dur: 0.30, snap: 1.80, snapDur: 0.30, snapIn: 0.07, outEase: 0.10, push: 0.085, pull: 0.025, lines: true },
  blitz:  { burst: 2.8, burstDur: 1.50, startFast: true, brake: 0.06, rate: 0.22, dur: 0.48, snap: 1.85, snapDur: 0.38, snapIn: 0.07, outEase: 0.10, push: 0.085, pull: 0.025, lines: true },
  impact: { burst: 1.55, burstDur: 0.24, burstIn: 0.06, brake: 0.05, rate: 0.18, dur: 0.34, snap: 1.75, snapDur: 0.32, snapIn: 0.07, outEase: 0.10, push: 0.07, pull: 0.01, lines: false },
  launch: { burst: 2.5, burstDur: 0.65, burstIn: 0.08, brake: 0.08, rate: 0.25, dur: 0.72, snap: 1.85, snapDur: 0.45, snapIn: 0.08, outEase: 0.12, push: 0.08, pull: 0.025, lines: true },
};

export function slowWins(sm) {
  return (Array.isArray(sm) ? sm : [sm]).filter((raw) => raw && Number.isFinite(+raw.at))
    .map((raw) => {
      const q = { ...(raw.curve && SLOWMO_CURVES[raw.curve] ? SLOWMO_CURVES[raw.curve] : {}), ...raw };
      const burst = clamp(+(q.burst ?? 1), 1, 4), snap = clamp(+(q.snap ?? 1), 1, 3), r = clamp(+(q.ease ?? 0.15), 0.04, 0.6);
      const startFast = !!(q.startFast && burst > 1.001);
      const hasRamp = burst > 1.001 || snap > 1.001 || q.brake != null || q.outEase != null || startFast;
      return {
        at: +q.at, dur: Math.max(0.05, +(q.dur ?? 0.6)), rate: clamp(+(q.rate ?? 0.3), 0.08, 0.9), r,
        burst, burstDur: Math.max(0.05, +(q.burstDur ?? 0.5)), burstIn: clamp(+(q.burstIn ?? 0.07), 0.03, 0.4), startFast,
        brake: q.brake != null ? clamp(+q.brake, 0.03, 0.6) : r,
        snap, snapDur: Math.max(0.05, +(q.snapDur ?? 0.3)), snapIn: clamp(+(q.snapIn ?? 0.08), 0.03, 0.4),
        outEase: q.outEase != null ? clamp(+q.outEase, 0.03, 0.6) : r,
        sfx: q.sfx !== false, hasRamp,
      };
    })
    .sort((a, b) => a.at - b.at).slice(0, 2);
}

// → { W: [{ …win, tb0, tb1, t0, t1, t2, ts1, ts2, t3, K (shot seconds) }], K, lag, dropped }
export function slowPlan(sm) {
  const W = [], dropped = [], K = [[0, 1]]; let lag = 0, last = 0, sPrev = 0;
  const pushK = (arr, t, v) => { const p = arr[arr.length - 1]; if (!p || Math.abs(p[0] - t) > 1e-6 || Math.abs(p[1] - v) > 1e-6) arr.push([t, v]); };
  for (const q of slowWins(sm)) {
    if (!q.hasRamp) {
      const t1 = q.at + lag + (q.r * (1 - q.rate)) / 2, t0 = t1 - q.r;
      if (t0 < last - 1e-6) { dropped.push(q); continue; }
      const t2 = t1 + q.dur / q.rate, t3 = t2 + q.r, t0c = Math.max(0, t0);
      const wk = [[t0c, 1], [t1, q.rate], [t2, q.rate], [t3, 1]];
      W.push({ ...q, tb0: t0c, tb1: t0c, t0: t0c, t1, t2, ts1: t3, ts2: t3, t3, K: wk });
      K.push(...wk); last = t3;
      lag += q.r * (1 - q.rate) + q.dur * (1 / q.rate - 1);
      sPrev = t3 - lag;
      continue;
    }
    const avail = q.at - sPrev;
    if (avail < 0.02) { dropped.push(q); continue; }
    let bIn = q.burstIn, brk = q.brake, tb0, tb1, t0, t1, fast0 = false;
    if (q.startFast && sPrev === 0 && q.burst > 1.001) {
      fast0 = true;
      let sBrk = ((q.burst + q.rate) / 2) * brk, sHold = 0;
      if (sBrk > avail) { brk = avail / Math.max(1e-6, (q.burst + q.rate) / 2); sBrk = avail; }
      else sHold = avail - sBrk;
      tb0 = 0; tb1 = 0; t0 = sHold / q.burst; t1 = t0 + brk;
    } else if (q.burst > 1.001) {
      const sSpan = Math.min(q.burstDur, avail);
      let sIn = ((1 + q.burst) / 2) * bIn, sBrk = ((q.burst + q.rate) / 2) * brk, sHold = 0;
      if (sIn + sBrk > sSpan) { const f = sSpan / Math.max(1e-6, sIn + sBrk); bIn *= f; brk *= f; sIn *= f; sBrk *= f; }
      else sHold = sSpan - sIn - sBrk;
      const s0 = q.at - (sIn + sHold + sBrk);
      tb0 = Math.max(last, s0 + lag); tb1 = tb0 + bIn; t0 = tb1 + sHold / q.burst; t1 = t0 + brk;
    } else {
      let sBrk = ((1 + q.rate) / 2) * brk;
      if (sBrk > avail) { brk = avail / ((1 + q.rate) / 2); sBrk = avail; }
      const s0 = q.at - sBrk;
      t0 = Math.max(last, s0 + lag); tb0 = t0; tb1 = t0; t1 = t0 + brk;
    }
    const t2 = t1 + q.dur / q.rate;
    let ts1, ts2, t3, sEnd;
    if (q.snap > 1.001) {
      const dsIn = ((q.rate + q.snap) / 2) * q.snapIn, dsOut = ((q.snap + 1) / 2) * q.outEase;
      const sHold2 = Math.max(0, Math.max(dsIn + dsOut, q.snapDur) - dsIn - dsOut);
      ts1 = t2 + q.snapIn; ts2 = ts1 + sHold2 / q.snap; t3 = ts2 + q.outEase;
      sEnd = q.at + q.dur + dsIn + sHold2 + dsOut;
    } else {
      ts1 = t2 + q.outEase; ts2 = ts1; t3 = ts1;
      sEnd = q.at + q.dur + ((q.rate + 1) / 2) * q.outEase;
    }
    const wk = [];
    if (fast0) { K[0] = [0, q.burst]; pushK(wk, 0, q.burst); pushK(wk, t0, q.burst); }
    else { pushK(wk, tb0, 1); if (q.burst > 1.001) { pushK(wk, tb1, q.burst); pushK(wk, t0, q.burst); } }
    pushK(wk, t1, q.rate); pushK(wk, t2, q.rate);
    if (q.snap > 1.001) { pushK(wk, ts1, q.snap); pushK(wk, ts2, q.snap); }
    pushK(wk, t3, 1);
    W.push({ ...q, tb0, tb1, t0, t1, t2, ts1, ts2, t3, K: wk });
    for (const p of wk) pushK(K, p[0], p[1]);
    last = t3; sPrev = sEnd; lag = t3 - sEnd;
  }
  return { W, K, lag, dropped };
}

// stage seconds → shot seconds (the inverse of the warp; exact on each linear piece of the speed ramp)
export function stageToShot(sm, s) {
  const { K } = slowPlan(sm);
  let acc = 0;
  for (let i = 1; i < K.length; i++) {
    const [a, va] = K[i - 1], [b, vb] = K[i];
    if (b <= a) continue;
    const area = ((va + vb) / 2) * (b - a);
    if (acc + area >= s) { // solve inside [a, b]: acc + va·x + (vb − va)/(2(b − a))·x² = s
      const need = s - acc, c2 = (vb - va) / (2 * Math.max(1e-9, b - a));
      const x = Math.abs(c2) < 1e-9 ? need / va : (-va + Math.sqrt(Math.max(0, va * va + 4 * c2 * need))) / (2 * c2);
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
