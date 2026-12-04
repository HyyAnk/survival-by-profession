  // ================================================================ H2-E043 ENGINE PASS D · pole reach fitted to the written spot (stage, no motion level, 2026-12-04)
  // guide/fight-matrix.md "Pole reach fitted to the gap (H2-E043 pass D)". OPT-IN: a long-pole blow (pole / staff / sword / point family:
  // boat_hook, pike_pole, knife_pole, light_pole, staff …) written with `reach: "fit"` — a `pin` / `fend` key, or a `strike` key:
  //   { "t": 1, "pin": { "target": "d6", "to": [1215, 1032], "hold": 1.7, "kill": false, "reach": "fit" } }
  //   { "t": 2.3, "strike": { "target": "d6", "pose": "pole_jab", "reach": "fit", … } }
  // The bearer stays on his WRITTEN spot: no step-in (as `step: false`), no keep-range step back / walk-in (pre26 keepRange, the motion-54
  // approach) — and the pole slides through his hands instead (pose `pslide`: the rig's choked / extended grip) so its lead end lands on
  // the target's body: a variant pose `<blow>~r<n>` (n = units slid, − = choked up) for the thrust and the held pin. The slide is capped
  // (+ ≤ the butt behind the rear fist: boat hook / pike poles 10, light_pole 60; − ≤ 110: the lead end still ≥ 40 past the fist); a gap past the cap is listed in S._e43dwarn.
  // Shots without `reach: "fit"` draw exactly as before.
  {
    const hidD = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const nearD = (a, b) => Math.abs(a - b) < 1e-6;
    const LONGD = new Set(["staff", "pole", "sword", "point"]);
    const PLUS = { light_pole: 60 }; // how far the pole may slide forward (units): its butt behind the rear fist − a hand width
    const tyD = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const propAtD = (A, t) => { let p = A.prop ?? null; for (const q of A.do || []) { if (q.t > t + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p; };
    const longD = (A, t) => { const ty = tyD(propAtD(A, t)), M = H.MATRIX, w = ty && M && M.WEAPON[ty]; if (!(w && LONGD.has(w.fam) && ty !== "pitchfork")) return null; const hk = M.hookLen ? M.hookLen(propAtD(A, t)) : null; /* pass E4: a `len` boat hook */ return hk ? { ty, fam: w.fam, len: hk, k: w.len / hk } : { ty, fam: w.fam, len: w.len }; };
    // pre (runs before the motion-26 / motion-54 pre hooks): the written fits — pins / fends (expanded into strikes by pre26) and strikes
    function preD(S) {
      for (const A of S.list) for (const q of A.do || []) {
        if (!q) continue;
        for (const k of ["pin", "fend"]) if (q[k] && q[k].reach === "fit" && q[k].target) (S._fitD || hidD(S, "_fitD", [])).push({ A, t: q.t, target: q[k].target, kind: k, hold: k === "pin" ? q[k].hold ?? 0.9 : 0 });
        if (q.strike && typeof q.strike === "object" && q.strike.reach === "fit" && q.strike.target) { q.strike = { ...q.strike, step: false }; (S._fitD || hidD(S, "_fitD", [])).push({ A, t: q.t, target: q.strike.target, kind: "strike", hold: 0 }); }
      }
    }
    // post (after pre26 + post54, before addStrikes): the pin / fend thrust holds its spot; the range-keeping walks of it are dropped
    function postD(S) {
      for (const F of S._fitD || []) {
        if (F.kind === "strike") continue;
        const A = F.A, L = A.do || [], q = L.find((r) => r.strike && nearD(r.t, F.t) && r.strike.target === F.target); if (!q) continue;
        q.strike = { ...q.strike, step: false, reach: "fit" };
        A.do = L.filter((r) => !(r.go && r.t < F.t && r.t >= F.t - 1.6 && (r.go._p54 || (nearD(r.t, F.t - 0.62) && r.go.dur === 0.3 && r.go.gait === "walk" && r.go.face !== undefined))));
      }
    }
    HOOKS.onMount("e043d_pole", { pre: preD, post: postD });
    // after addStrikes: the slide that puts the lead end on the body from where he stands
    function fitD(S) {
      const warn = hidD(S, "_e43dwarn", []), M = H.MATRIX;
      for (const F of S._fitD || []) {
        const A = F.A, B = S.actors[F.target], L = A.do || [], q = L.find((r) => r.strike && nearD(r.t, F.t) && r.strike.target === F.target);
        if (!B || !q || typeof q.strike.pose !== "string" || !POSE[q.strike.pose]) continue;
        const f = longD(A, F.t); if (!f) { warn.push(`${A.key}: reach "fit" at ${F.t} wants a long pole in hand — ignored`); continue; }
        const T = F.t, K = q.strike, hs = hsStrike(S, A, T), hb = hsStrike(S, B, T);
        const ax = posBefore(A, T)[0] + slidesLive54(A, T, hs), bx = posBefore(B, T)[0] + ((knockAt(S, B, T) || {}).dx || 0);
        const gapU = (Math.abs(bx - ax) - 4 * hb) / hs; // to the body's near side
        let tip; try { tip = M.strikePoint(K.pose, M.famKind(f.fam), f.len ?? M.FLEN[f.fam])[0]; } catch (e) { continue; }
        const plus = PLUS[f.ty] ?? 10, want = gapU - tip, d = Math.round(clamp(want, f.k ? -(f.len - 40) : -110, plus));
        if (Math.abs(want - d) > 3) warn.push(`${A.key}: the ${f.ty} at ${T} needs ${Math.round(want)} units more reach than its hands can slide (${d}) — the gap to ${F.target} is ${Math.round(gapU)} units`);
        if (Math.abs(d) < 2) continue;
        const name = `${K.pose}~r${d}`;
        if (!POSE[name]) { const src = K.pose; POSE[name] = () => { const p = POSE[src](); return { ...p, pslide: (p.pslide || 0) + (f.k ? d * f.k : d), reachTip: (p.reachTip ?? f.len) + d }; }; }
        const base = K.pose, t1 = T + Math.max(0.45, F.hold + 0.3);
        q.strike = { ...K, pose: name };
        // the thrust as drawn (its lead-in pose step) and the held thrust (a pin's hold go / pose) keep the same grip
        for (let i = 0; i < L.length; i++) { const r = L[i]; if (r === q || r.t < T - 0.7 || r.t > t1) continue; // the lead-in pose addStrikes wrote (T − 0.07: the drawn thrust) too
          if (r.pose === base) L[i] = { ...r, pose: name };
          else if (r.go && r.go.pose === base) L[i] = { ...r, go: { ...r.go, pose: name } }; }
      }
    }
    const fD = FIX50.afterStrikes;
    FIX50.afterStrikes = function (S) { if (S._fitD && S._fitD.length) fitD(S); return fD.call(this, S); };
  }
