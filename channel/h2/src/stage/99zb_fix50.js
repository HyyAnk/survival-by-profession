  // ---- MOTION 50 (2026-11-28, E039 backlog fixes; guide/fight-matrix.md "Motion 50", guide/barricades.md "Motion 50"). Gate `S.m50`
  // (cast / shot motion ≥ 50): every episode below 50 draws exactly as before.
  //  1. GO BEFORE A STRIKE (E039 sh_s3_034_2: a 146 px lunge in the swing): a written `go` that ends before a blow left the attacker
  //     where the planner guessed; the step-in then closed the rest as a slide in the swing's last ~0.25 s (a skate / a jump when the
  //     guess was far off — a back-off `go` away from the dead one, then a jab at it). Now a step-in longer than FOLD50 units right
  //     after a finished go (nothing but looks / faces / expressions between them) is folded INTO that go: the go walks to the spot the
  //     blow needs at its own pace (a walk that would have to hurry turns into a run; a back-off that now ends nearer the dead one
  //     stays a back-off; one that would have to reverse becomes a plain walk facing the blow), and the slide goes. The attacker is at
  //     the same place at the contact as before. Called once from mountShot right after addStrikes / FIX18.afterStrikes.
  //  2. FURNITURE (99r_barricade46.js orient46 / furPos46): a `topple` toward `front` / `back` turned about the wrong way and sank the
  //     piece ~60 px through the floor; a piece `stack`ed on one that is already down (toppled before the shot starts) sat at the
  //     standing height. Both read `FIX50.on(o)`.
  const FIX50 = (() => {
    const FOLD50 = 14; // units: shorter step-ins stay as they are (a lean into the blow)
    const QUIET = new Set(["t", "look", "face", "expr", "say", "blink", "mouth", "breath", "_k44", "pose", "blend", "jolt"]); // (pose / jolt: the blow's own wind-up)
    const NOGAIT = /^(jump|fly|climb|climb_back|crawl|z_crawl|low_crawl|tuck_roll|slide|traverse|swim)/;
    const goDur = (g, from) => g.dur || Math.max(0.2, Math.hypot(g.to[0] - from[0], (g.to[1] ?? from[1]) - from[1]) / (g.speed || SPEED[g.gait || "walk"] || 95));
    function afterStrikes(S) {
      if (!S.m50) return;
      for (const A of S.list) {
        if (!A.do || !A.do.length || (A.spec && (A.spec.kind === "zombie" || A.spec.kind === "animal")) || A.ride) continue;
        const L = A.do; let drop = null;
        for (let i = 0; i < L.length; i++) {
          const q = L[i], sl = q.slide; if (!sl || sl._si == null || !(sl.d >= FOLD50)) continue;
          // the go before it, nothing else in between (other than quiet steps and the blow's own face turn)
          let j = i - 1; while (j >= 0 && !L[j].go && Object.keys(L[j]).every((k) => QUIET.has(k))) j--;
          const G = j >= 0 ? L[j] : null, g = G && G.go;
          if (!g || !Array.isArray(g.to) || g.arc || NOGAIT.test(g.gait || "walk") || g.ground !== undefined || g._f50) continue;
          if (L.some((r) => r !== q && r !== G && r.t > G.t && r.t <= sl._si && ((r.strike && r.t < sl._si - 1e-6) || r.slide || r.go || r.down || r.on || r.ride))) continue;
          const from = posBefore(A, G.t - 1e-4), d0 = goDur(g, from);
          if (G.t + d0 > q.t + 0.02) continue; // still walking when the step-in starts: not this case
          const hs = (A.s || scaleAt(S.plate, g.to[1] ?? from[1], g.to[0], groundBefore(A, sl._si)) * (A.scale || 1)) * (A.spec.height || 1), shift = (sl.dir ?? faceBefore(A, sl._si)) * sl.d * hs;
          const to = [g.to[0] + shift, g.to[1] ?? from[1]], d1 = Math.hypot(to[0] - from[0], to[1] - from[1]), dOld = Math.hypot(g.to[0] - from[0], (g.to[1] ?? from[1]) - from[1]);
          const v0 = dOld > 4 ? dOld / d0 : SPEED[g.gait || "walk"] || 95, deadline = q.t + (sl.dur ?? 0.25) * 0.6 - G.t;
          let dur = Math.max(0.2, d1 / v0), gait = g.gait || "walk";
          if (dur > deadline) dur = Math.max(0.2, deadline);
          const v1 = d1 / dur;
          if (v1 > SPEED.sprint * 1.15) continue; // even a sprint could not make it: keep the step-in
          if (v1 > v0 * 1.5 && /^(walk|sneak|shamble|limp|trot)$/.test(gait) && !g.back) gait = v1 > SPEED.run * 1.1 ? "sprint" : "run";
          const ng = { ...g, to, dur: +dur.toFixed(3), gait, _f50: true };
          const reversed = dOld > 4 && Math.sign(to[0] - from[0]) !== Math.sign(g.to[0] - from[0]) && Math.abs(to[0] - from[0]) > 3;
          if (reversed) { delete ng.back; ng.face = faceBefore(A, sl._si); }
          G.go = ng;
          (drop ||= new Set()).add(q);
        }
        if (drop) A.do = L.filter((r) => !drop.has(r));
      }
    }
    const on = (o) => { const S = o && o._stage; if (S && S.m50 != null) return !!S.m50; const c = (typeof H2_DATA !== "undefined" && H2_DATA.cast) || null; return !!(c && c.motion >= 50); };
    return { afterStrikes, on, FOLD50 };
  })();
