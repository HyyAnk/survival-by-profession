  // ---- MOTION 54 · H2-E041 group F (2026-12-02): the pole fighter (knife_pole / pike_pole / boat_hook / staff / point / sword in a
  // motion-26 `pin` / `fend`, a kick written for a long-weapon holder). Gate `S.m54` (cast / shot motion ≥ 54): every shot below 54 draws
  // exactly as before. Guide: pipeline/h2/guide/fight-matrix.md "Pole fighters (motion 54)". Demo episodes/H2-E041B_Fdemo/h2/_demo/f_pole.json.
  //  1. FACING: the pin's bearer go (t + 0.04, 0.22 s) carried no `face` — a wall point a few px nearer him than the dead one's planned spot
  //     walked him BACKWARD and turned him round for the rest of the shot (E041 sh_s3_029_2 / sh_s3_034); the pinned body's go turned it
  //     its back to the pole. Now the bearer faces the dead one, the pinned body faces the bearer (driven back), and any short go of the
  //     bearer without a face inside the pin hold / a fend recoil keeps facing the dead one.
  //  2. RANGE: a pole keeps its reach. pre26's keepRange (a step back when too close) now also runs for a `fend` (a close dead one got the
  //     whole pole through its body: the placed step back is capped at 24 units), measured from the dead one's LIVE spot. A KICK written
  //     for a long-weapon holder from out of kick range (the step-in would slide him more than KICK54 units in, a 150-px skate) becomes
  //     the family's fend thrust with the same hit / down (a warning in S._m54warn).
  //  3. LIVE SPOT: an earlier blow's knock-back (hit.push) is where the dead one is: the fend's push go starts from there (it pulled the
  //     body back toward the fighter to planned + push), keepRange measures from there, and the pin hold keeps the LANDED contact
  //     distance (FIX18 kept planned − wall). The step-in's knockAt no longer counts a push a later `go` of the body has already folded
  //     in (the renderer folds slides at each go: the blow stepped in up to a push-length too far) — one gated line in
  //     40c_combat_strike_m14_m15.js (knockAt).
  //  4. WRITTEN BLOWS (E041 F18 KIT GAP "reach-check vs the step-in disagree", worked round with `step: false`): the step-in of a written
  //     (not placed) blow aimed at the target's planned spot; reach-check measures the drawn one. It now adds the knock-backs (knockAt)
  //     and the slides no later go has folded in (slidesLive54) — one gated line in 40d_combat_pistol_turn_e033_2f.js (addStrikes).
  // Mount post hook `pole54` (after the motion-26 pre hook expanded pin / fend) + FIX50.afterStrikes wrapped (the pin hold after
  // FIX18.afterStrikes, before the motion-50 fold). H2Stage.POLE54 = { LONG, KICK54 } for the gates.
  // the explicit slides of a body before T that no go of its own has folded in yet (the renderer drops the slides at each go start);
  // top level (hoisted): read by addStrikes' written-blow step-in at motion 54
  function slidesLive54(B, T, hb) {
    let g0 = -Infinity; for (const q of B.do || []) { if (q.t > T) break; if (q.go && q.go.to) g0 = q.t; }
    let dx = 0;
    for (const q of B.do || []) { if (q.t >= T) break; if (q.slide && q.t >= g0) { const u = clamp((T - q.t) / (q.slide.dur ?? 0.35), 0, 1); dx += (q.slide.dir ?? faceBefore(B, q.t)) * (q.slide.d ?? 10) * hb * (1 - (1 - u) * (1 - u)); } }
    return dx;
  }
  {
    const KICK54 = 30; // units: a longer kick step-in for a long-weapon holder = out of kick range
    const APPROACH54 = 24; // units: a pole fend / pin / kick-thrust further than its range + this walks in first (no skating step-in)
    const PINFAR54 = 45; // units: a pin wall point further than this drives the body (and the bearer, in his held thrust) in 0.22 s: warned
    const LONG54 = new Set(["staff", "pole", "sword", "point"]);
    const hid54 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const ty54 = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const propAt54 = (A, t) => { let p = A.prop ?? null; for (const q of A.do || []) { if (q.t > t + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p; };
    const famAt54 = (A, t) => { const ty = ty54(propAt54(A, t)), M = H.MATRIX, w = ty && M && M.WEAPON[ty]; const hk = w && M.hookLen ? M.hookLen(propAt54(A, t)) : null; /* pass E4: a `len` boat hook */ return hk ? { ty, fam: w.fam, len: hk, hk } : { ty, fam: w ? w.fam : null, len: w ? w.len : null }; };
    const longAt54 = (A, t) => { const f = famAt54(A, t); return f.ty !== "pitchfork" && LONG54.has(f.fam) ? f : null; };
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    const isPin = (K) => !!(K && K.hit && K.hit.pose === "z_pin_wall" && K.recover === false);
    const isFend = (K) => !!(K && K.hit && K.hit.pose === "stagger" && K.hit.push === 0 && K.down === false && K.pt === "chest" && K.recover !== false && K.vary === false && K.finisher === false);
    const KICKS = /^(front_kick|push_kick|side_kick|back_kick|roundhouse|sweep_kick|knee_strike|stomp)/;
    // where the dead one IS at T: its walks + the knock-backs no later go has folded in
    const liveX = (S, B, T) => posBefore(B, T)[0] + ((knockAt(S, B, T) || {}).dx || 0);
    const hsAt = (S, A, t) => hsStrike(S, A, t);
    const want54 = (f, pose) => { const M = H.MATRIX; try { return Math.max(40, M.strikePoint(f.hk ? M.hookPose(pose, f.hk) : pose, M.famKind(f.fam), f.len ?? M.FLEN[f.fam])[0] - 5); } catch (e) { return 60; } };
    // pre (runs before the motion-26 pre hook): each written pin's hold, and the steps the shot itself gives the pinned dead one
    function pre54(S) {
      if (!S.m54) return;
      for (const A of S.list) for (const q of A.do || []) {
        if (!q || !q.pin || !q.pin.target || !S.actors[q.pin.target]) continue;
        const B = S.actors[q.pin.target];
        (A._pins54 || hid54(A, "_pins54", [])).push({ t: q.t, target: q.pin.target, hold: q.pin.hold ?? 0.9 });
        if (!B._own54) hid54(B, "_own54", new Set(B.do || []));
      }
    }
    function post54(S) {
      if (!S.m54 || !S._m26) return;
      const warn = hid54(S, "_m54warn", []);
      for (const A of S.list) {
        if (!A.do || !A.do.length || (A.spec && (A.spec.kind === "zombie" || A.spec.kind === "animal"))) continue;
        const L = A.do; let changed = false; const drop = new Set(), add = [];
        for (const q of L) {
          const K = q.strike; if (!K || !K.target || !S.actors[K.target]) continue;
          const f = longAt54(A, q.t); if (!f) continue;
          const B = S.actors[K.target], t = q.t, pin = isPin(K), fend = !pin && isFend(K);
          const kick = !pin && !fend && typeof K.pose === "string" && KICKS.test(K.pose) && K.step !== false;
          if (!pin && !fend && !kick) continue;
          const tx = liveX(S, B, t), [ax, ay] = posBefore(A, t - 0.62), dir = Math.sign(tx - ax) || faceBefore(A, t) || 1, s = hsAt(S, A, t);
          if (kick) { // 2. a kick from pole range → the family's fend thrust (the pole keeps its reach)
            let reach = 55; try { const J = joints(poseOf(K.pose)); reach = Math.max(...J.foot.map((p) => p[0])) + 2; } catch (e) { /* keep */ }
            // the fighter's own last blow at this dead one (≤ 2 s before) left him at its range, not at his planned spot
            const prev = L.filter((r) => r !== q && r.strike && r.strike.target === K.target && r.t < t && r.t > t - 2).pop();
            const gapU = prev && longAt54(A, prev.t) && !KICKS.test(String(prev.strike.pose)) ? want54(f, (H.M26 && H.M26.FEND && (H.M26.FEND[f.fam] || [])[0]) || "pole_mid") : Math.abs(tx - posBefore(A, t)[0]) / s;
            if (gapU - reach <= KICK54) continue;
            const F0 = (H.M26 && H.M26.FEND && H.M26.FEND[f.fam]) || ["pole_mid", "pole_thrust_wind"];
            q.strike = { ...K, pose: F0[0], wind: F0[1], tool: f.len, vary: false }; changed = true;
            warn.push(`${A.key}: the ${K.pose} at ${t} is ${Math.round(gapU)} units from ${K.target} (kick range ≈ ${Math.round(reach)}) — drawn as the ${f.fam}'s ${F0[0]} (motion 54)`);
          }
          // 1. + 3. the pre26 steps of this pin / fend
          const kr = kick ? null : L.find((r) => r.go && near(r.t, t - 0.62) && r.go.dur === 0.3 && r.go.gait === "walk" && r.go.face !== undefined && !r.go._p54);
          if (kr) { drop.add(kr); changed = true; }
          const pose = q.strike.pose === "auto" ? null : q.strike.pose, want = want54(f, pose || "pole_mid");
          // where he stands before it: his walks, or (a blow of his in between) the range that blow left him at
          const lastGo = L.filter((r) => r.go && r !== kr && r.t < t - 0.62).reduce((m, r) => Math.max(m, r.t), -Infinity);
          const pb = L.filter((r) => r !== q && r.strike && r.strike.target && S.actors[r.strike.target] && r.t > lastGo && r.t < t - 0.3).pop();
          const ax0 = pb && longAt54(A, pb.t) && !KICKS.test(String(pb.strike.pose)) ? (() => { const C = S.actors[pb.strike.target], cx = liveX(S, C, pb.t), d2 = Math.sign(cx - posBefore(A, pb.t)[0]) || dir; return cx - d2 * want * hsAt(S, A, pb.t); })() : kr ? posBefore(A, t - 0.63)[0] : ax;
          const dist = Math.abs(tx - ax0) / s;
          if (dist < want - 6) { add.push({ t: t - 0.62, go: { to: [tx - dir * want * s, kr ? kr.go.to[1] : ay], dur: 0.3, gait: "walk", face: dir, _p54: 1 } }); changed = true; }
          else if (dist > want + APPROACH54) { // too far for the pole: he walks in (guard steps) to its range, the step-in only leans
            const dur = clamp((dist - want) / 170, 0.3, 1.1), t0 = t - 0.38 - dur;
            const busy = t0 < 0 || L.some((r) => r !== q && r.t >= t0 - 0.05 && r.t < t && (r.go || r.strike || r.down || r.on || r.ride || r.attach || r.cycle || r.climb || r.cross));
            if (!busy) { add.push({ t: t0, go: { to: [tx - dir * want * s, posBefore(A, t0)[1]], dur: +dur.toFixed(3), gait: "walk", face: dir, _p54: 1 } }); changed = true; }
          }
          if (kick) continue;
          if (fend) { // the push go starts from the live spot
            const g = (B.do || []).find((r) => r.go && near(r.t, t + 0.03) && r.go.dur === 0.34 && r.go.pose === "stagger");
            if (g) { const push = Math.abs(g.go.to[0] - posBefore(B, t)[0]) / Math.max(1e-6, (scaleAt(S.plate, g.go.to[1], posBefore(B, t)[0]) * (B.spec.height || 1))); const sb = scaleAt(S.plate, g.go.to[1], tx) * (B.spec.height || 1);
              const i = B.do.indexOf(g); B.do[i] = { ...g, go: { ...g.go, to: [tx + dir * push * sb, g.go.to[1]], face: -dir } }; }
          }
          if (pin) {
            const bg = (B.do || []).find((r) => r.go && near(r.t, t + 0.02) && r.go.pose === "z_pin_wall");
            if (bg && bg.go.face === undefined) { const i = B.do.indexOf(bg); B.do[i] = { ...bg, go: { ...bg.go, face: -dir } }; }
            if (bg) { const du = Math.abs(bg.go.to[0] - tx) / s; if (du > PINFAR54) warn.push(`${A.key}: the pin at ${t} drives ${K.target} ${Math.round(du)} units to its wall point in 0.22 s (a slide in the held thrust) — put \`to\` within ${PINFAR54} units of where it stands, or walk them to the wall first`); }
            const ag = L.find((r) => r.go && near(r.t, t + 0.04) && r.go.dur === 0.22);
            if (ag && ag.go.face === undefined) { const i = L.indexOf(ag); L[i] = { ...ag, go: { ...ag.go, face: dir } }; changed = true; }
            const P = (A._pins54 || []).find((p) => near(p.t, t) && p.target === K.target);
            const kq = S.list.map((C) => (C.do || []).find((r) => r.strike && r.strike.target === K.target && r.t > t && r.strike.weight === "kill")).filter(Boolean).sort((a, b) => a.t - b.t)[0];
            (S._pinl54 || hid54(S, "_pinl54", [])).push({ A, T: t, target: K.target, dir, hold: kq ? kq.t : t + (P ? P.hold : 0.9), kill: !!kq });
          }
          // a short go of his without a face in the hold / the recoil keeps facing the dead one
          const t1 = pin ? S._pinl54[S._pinl54.length - 1].hold + 0.3 : t + 0.9;
          for (let i = 0; i < L.length; i++) { const r = L[i]; if (!r.go || r.go.face !== undefined || r.t < t - 0.05 || r.t > t1 || !Array.isArray(r.go.to)) continue;
            const from = posBefore(A, r.t - 1e-4); if (Math.abs(r.go.to[0] - from[0]) / s > 40) continue;
            L[i] = { ...r, go: { ...r.go, face: dir } }; changed = true; }
        }
        if (changed) A.do = L.filter((r) => !drop.has(r)).concat(add).sort((p, q2) => p.t - q2.t);
      }
    }
    HOOKS.onMount("pole54", { pre: pre54, post: post54 });
    // 3. the pin hold keeps the LANDED contact distance (after addStrikes + FIX18.afterStrikes: the step-in slides are known)
    function hold54(S) {
      if (!S.m54) return;
      for (const A of S.list) {
        const L = A.do || [];
        for (const q of L) {
          const K = q.strike, P = (S._pinl54 || []).find((p) => p.A === A && near(p.T, q.t) && K && p.target === K.target); if (!P || !S.actors[K.target]) continue;
          const B = S.actors[K.target], T = q.t, gi = L.findIndex((r) => r.go && near(r.t, T + 0.04) && r.go.dur === 0.22); if (gi < 0) continue;
          const bg = (B.do || []).find((r) => r.go && near(r.t, T + 0.02) && r.go.pose === "z_pin_wall"); if (!bg) continue;
          // the pinned body stays pinned (z_pin_wall) until the kill / the end of the hold: the hit's own recovery (to its pose before,
          // T + 0.55) let it stand free against the wall while he still held it
          const own = B._own54 || new Set();
          const rec = (B.do || []).filter((r) => !own.has(r) && r.t > T + 0.25 && r.t < P.hold - 1e-6 && typeof r.pose === "string" && r.pose !== "z_pin_wall" && Object.keys(r).every((k) => k === "t" || k === "pose" || k === "blend"));
          if (rec.length) { B.do = B.do.filter((r) => !rec.includes(r)); if (!P.kill) B.do = B.do.concat([{ t: P.hold, pose: rec[rec.length - 1].pose, blend: 0.35 }]).sort((a, b) => a.t - b.t); }
          const g = L[gi], hs = hsAt(S, A, T);
          const lastGo = L.filter((r) => r.go && r.t < T).reduce((m, r) => Math.max(m, r.t), -Infinity);
          let sx = 0; for (const r of L) { if (r.t >= g.t) break; if (r.slide && r.t > lastGo) { const u = clamp((g.t - r.t) / (r.slide.dur ?? 0.35), 0, 1); sx += (r.slide.dir ?? faceBefore(A, r.t)) * (r.slide.d ?? 10) * hs * (1 - (1 - u) * (1 - u)); } }
          const axT = posBefore(A, T)[0] + sx, bxT = liveX(S, B, T), D = bxT - axT, wantX = bg.go.to[0] - D, sl = wantX - g.go.to[0];
          if (Math.abs(sl) <= 1) continue;
          L[gi] = { ...g, go: { ...g.go, to: [wantX, g.go.to[1]], face: P.dir } };
          // his later step-in (his own head blow) was measured from the old hold spot: take the shift off it (as FIX18 does)
          const nGo = L.findIndex((r, k) => k > gi && r.go), si = L.findIndex((r, k) => k > gi && (nGo < 0 || k < nGo) && r.slide && r.slide._si != null);
          if (si >= 0) { const s0 = L[si].slide, hs2 = hsAt(S, A, L[si].t), d0 = (s0.dir ?? faceBefore(A, L[si].t)) * (s0.d ?? 10) * hs2, d1 = d0 - sl; L[si] = { ...L[si], slide: { ...s0, d: Math.abs(d1) / hs2, dir: Math.sign(d1) || 1 } }; }
        }
      }
    }
    const f50 = FIX50.afterStrikes;
    FIX50.afterStrikes = function (S) { hold54(S); return f50.call(this, S); };
    if (window.H2Stage) window.H2Stage.POLE54 = { LONG: LONG54, KICK54, KICKS };
  }
