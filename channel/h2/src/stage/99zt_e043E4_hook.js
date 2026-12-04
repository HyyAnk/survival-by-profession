  // ================================================================ H2-E043 ENGINE PASS E4 · a shorter boat hook (stage, no motion level, 2026-12-04)
  // guide/cast-items.md "boat_hook" (pass E4). OPT-IN: a prop `{ "type": "boat_hook", "len": 90 }` (units past the rear fist, 40–240;
  // default 150) is drawn that long by the rig (head at the lead end, same size; a pole pose's slide scaled with it). Here every blow
  // its bearer strikes with a pole pose reaches with the hook's own length: right before addStrikes the strike's pose becomes the
  // variant `<pose>~h<len>` (reachTip × len / 150 — the engine's step-in, the matrix placement `_sp`, pass D's fit, reach-check all
  // read it), and a `tool` / `_len` of 150 becomes len. Motion 54's pin / fend range (99zo) and pass D (99zs) read the len too.
  // Shots without `len` on a boat hook draw exactly as before.
  {
    const tyE4 = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const propAtE4 = (A, t) => { let p = A.prop ?? null; for (const q of A.do || []) { if (!q || q.t > t + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p; };
    function hookE4(S) {
      const M = H.MATRIX; if (!M || !M.hookPose || !M.hookLen) return;
      for (const A of S.list) {
        if (!A.do || !A.do.length) continue;
        if (!(M.hookLen(A.prop) || A.do.some((q) => q && q.prop && M.hookLen(q.prop)))) continue;
        let prevE4 = null; // the bearer's last blow (a re-pick never repeats it when another one meets the height)
        for (let i = 0; i < A.do.length; i++) {
          const q = A.do[i], K = q && q.strike; if (!K || typeof K !== "object" || K.hand === 0) continue;
          const p = propAtE4(A, q.t), L = M.hookLen(p); if (!L || tyE4(p) !== "boat_hook") continue;
          const W = M.WEAPON.boat_hook, full = W ? W.len : 150; const out = { ...K }; let ch = false;
          // a matrix blow (`auto` / a motion-8 varied one) was picked for the head height with the 150 hook: re-pick the pole blow
          // whose SHORT tip meets that height (varied head blows: the same kind first), unless the picked one already does (± 6 units)
          if ((K._auto || (K._varied && (K.pt || "head") === "head")) && !K.ground && typeof K.pose === "string" && M.BLOWS.pole && M.VARIANTS.pole) {
            const raw = K.pose.split("~")[0], tipY = (pz, l) => { try { return M.strikePoint(l === full ? pz : M.hookPose(pz, l), "pole", l)[1]; } catch (e) { return null; } };
            const want = K._sp ? K._sp[1] : tipY(raw, full), cur = tipY(raw, L);
            if (want != null && cur != null && Math.abs(cur - want) > 6) {
              const kind = M.blowKind ? M.blowKind(raw) : null;
              const pool = [...M.VARIANTS.pole.map((v) => [v[0], v[1], v[2]]), ...M.BLOWS.pole.filter((b) => !b[2] && !M.VARIANTS.pole.some((v) => v[0] === b[0])).map((b) => [b[0], b[1], null])];
              let best = null;
              for (const [pz, w, k] of pool) { if (!POSE[pz]) continue; const y = tipY(pz, L); if (y == null) continue;
                const d = Math.abs(y - want) + (K._varied && k !== kind ? 8 : 0) + (pz === prevE4 ? 5 : 0); if (!best || d < best.d - 1e-6) best = { pz, w, d }; }
              if (best && best.pz !== raw) { out.pose = best.pz; out.wind = best.w; ch = true; }
            }
          }
          if (typeof out.pose === "string") { const v = M.hookPose(out.pose, L); if (v !== out.pose) { out.pose = v; ch = true;
            if (K._sp) { const base = v.split("~")[0]; try { out._sp = M.strikePoint(v, M.famKind(M.FAMILY_OF[base] || "pole"), L); } catch (e) { /* keep */ } } } }
          if (K.tool === full) { out.tool = L; ch = true; }
          if (K._len === full) { out._len = L; ch = true; }
          if (ch) A.do[i] = { ...q, strike: out };
          if (typeof out.pose === "string") prevE4 = out.pose.split("~")[0];
        }
      }
    }
    if (H2_E029CQB && H2_E029CQB.pre) { const preE4 = H2_E029CQB.pre; H2_E029CQB.pre = function (S) { const r = preE4.call(this, S); hookE4(S); return r; }; }
  }
